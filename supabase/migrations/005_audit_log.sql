-- Wallzz · migration 005: Audit log (security step 7).
-- Run once after schema.sql, 002, 003 and 004 (SQL Editor). Safe to re-run.
--
-- Every INSERT / UPDATE / DELETE on the tables that control the catalog, the admins and the paid plans is
-- recorded in `audit_log`: who (user id, e-mail, admin / user / service / sql), when, which table and row,
-- and what changed (for UPDATE only the columns that changed). Rows that are re-saved without any change are skipped,
-- so "Publish changes" in the admin does not fill the log.
-- Only admins can read the log (admin panel > Audit log). Nobody can change or delete entries through the API.
-- Logins and sign-ups are recorded by Supabase itself: Dashboard > Authentication > Logs.

create table if not exists audit_log (
  id          bigint generated always as identity primary key,
  at          timestamptz not null default now(),
  actor       uuid,                       -- auth.uid(); null for the SQL Editor, cron and Edge Functions with the service role
  actor_email text,
  actor_role  text not null default 'sql',-- admin | user | anon | service | sql
  action      text not null check (action in ('INSERT','UPDATE','DELETE')),
  table_name  text not null,
  row_key     text,                       -- primary key of the row (several columns joined with ':')
  old_data    jsonb,                      -- DELETE: the whole row.  UPDATE: only the changed columns (before)
  new_data    jsonb,                      -- INSERT: the whole row.  UPDATE: only the changed columns (after)
  ip          text                        -- caller address (cf-connecting-ip, else x-real-ip / x-forwarded-for), when the request came through the API
);
create index if not exists audit_log_at_idx    on audit_log (at desc);
create index if not exists audit_log_table_idx on audit_log (table_name, at desc);

alter table audit_log enable row level security;
drop policy if exists audit_log_admin_r on audit_log;
create policy audit_log_admin_r on audit_log for select using (is_admin());
revoke all on audit_log from anon, authenticated;
grant select on audit_log to authenticated;

-- entries are append-only (the owner can still purge old rows with purge_audit_log below)
create or replace function audit_log_no_update() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin raise exception 'audit_log is append-only'; end $$;
drop trigger if exists audit_log_immutable on audit_log;
create trigger audit_log_immutable before update on audit_log
  for each row execute function audit_log_no_update();

-- the trigger function; the primary-key column names come in as trigger arguments
create or replace function audit_row() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o jsonb := case when tg_op in ('UPDATE','DELETE') then to_jsonb(old) end;
  n jsonb := case when tg_op in ('INSERT','UPDATE') then to_jsonb(new) end;
  src jsonb := coalesce(n, o);
  uid uuid := auth.uid();
  hdr jsonb;
  k text; keyv text[] := '{}'; c text;
  d_old jsonb := '{}'::jsonb; d_new jsonb := '{}'::jsonb;
  who text; mail text; ipx text;
begin
  if tg_op = 'UPDATE' then
    if o = n then return null; end if;                  -- nothing changed (an upsert that re-saved the same values)
    for k in select jsonb_object_keys(n) loop
      if o -> k is distinct from n -> k then
        d_old := d_old || jsonb_build_object(k, o -> k);
        d_new := d_new || jsonb_build_object(k, n -> k);
      end if;
    end loop;
  end if;

  foreach c in array tg_argv loop keyv := keyv || coalesce(src ->> c, ''); end loop;

  begin hdr := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then hdr := null; end;
  ipx := nullif(btrim(coalesce(hdr ->> 'cf-connecting-ip', hdr ->> 'x-real-ip', split_part(coalesce(hdr ->> 'x-forwarded-for', ''), ',', 1))), '');

  if uid is not null then
    select email into mail from auth.users where id = uid;
    who := case when is_admin() then 'admin' else coalesce(auth.role(), 'user') end;
  else
    who := case coalesce(auth.role(), '') when 'service_role' then 'service' when 'anon' then 'anon' else 'sql' end;
  end if;

  insert into audit_log (actor, actor_email, actor_role, action, table_name, row_key, old_data, new_data, ip)
  values (uid, mail, who, tg_op, tg_table_name, array_to_string(keyv, ':'),
          case tg_op when 'INSERT' then null when 'UPDATE' then d_old else o end,
          case tg_op when 'DELETE' then null when 'UPDATE' then d_new else n end,
          ipx);
  return null;
end $$;
revoke execute on function audit_row() from public, anon, authenticated;

-- which tables are watched, and their primary key columns
do $$
declare r record;
begin
  for r in select * from (values
      ('categories',            'id'),
      ('authors',               'id'),
      ('collections',           'id'),
      ('collection_categories', 'collection_id,category_id'),
      ('collection_wallpapers', 'collection_id,wallpaper_id'),
      ('wallpapers',            'id'),
      ('wallpaper_media',       'id'),
      ('wallpaper_categories',  'wallpaper_id,category_id'),
      ('app_settings',          'key'),
      ('notifications',         'id'),
      ('admins',                'user_id'),
      ('subscriptions',         'user_id')
    ) as t(tbl, pk)
  loop
    if to_regclass('public.' || r.tbl) is null then continue; end if;
    execute format('drop trigger if exists audit_%1$s on public.%1$I', r.tbl);
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$I
                    for each row execute function audit_row(%2$s)', r.tbl,
                   (select string_agg(quote_literal(x), ',') from unnest(string_to_array(r.pk, ',')) x));
  end loop;
end $$;

-- retention: keep 180 days by default (owner only - run from the SQL Editor or pg_cron, never from the API)
create or replace function purge_audit_log(p_days int default 180) returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
declare n bigint;
begin
  if p_days < 30 then raise exception 'keep at least 30 days'; end if;
  delete from audit_log where at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function purge_audit_log(int) from public, anon, authenticated;
-- optional monthly clean-up with pg_cron (Database > Extensions):
--   select cron.schedule('wallzz-audit-purge', '0 3 1 * *', $$ select purge_audit_log(180) $$);
