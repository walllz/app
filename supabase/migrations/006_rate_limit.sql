-- Wallzz · migration 006: Rate limiting inside the database (security step 6).
-- Run once after 004 and 005 (SQL Editor). Safe to re-run.
--
-- Why here: the app talks to Supabase directly with a PUBLIC key, so anybody can call the API with a script.
-- Limits that live in the browser protect nothing; these live next to the data and apply to every caller.
--
-- Over the limit, the request fails with HTTP 429 (PostgREST maps SQLSTATE PT429). The app already treats 429 as
-- "try again later": reports stay in the outbox (service worker) and are retried; nothing is lost for honest users.
-- Calls from the SQL Editor / service role are never limited. Admin tables are not limited.
--
-- Not covered here (set in the dashboard, see security/README-fa.md): sign-in / sign-up / e-mail limits
-- (Authentication > Rate Limits) and read traffic (put Cloudflare in front).

-- ---------- counters (fixed windows) ----------
create table if not exists rate_counters (
  key    text        not null,
  bucket timestamptz not null,      -- start of the window
  n      int         not null default 0,
  primary key (key, bucket)
);
alter table rate_counters enable row level security;     -- no policy: invisible to the API
revoke all on rate_counters from anon, authenticated;

-- the caller's address. cf-connecting-ip is set by Cloudflare and cannot be forged by the client;
-- x-forwarded-for is only a fallback (its first entry can be forged). IPv6 is grouped by /64.
create or replace function client_ip() returns text
language plpgsql stable set search_path = public, pg_temp as $$
declare h jsonb; raw text; i inet;
begin
  begin h := nullif(current_setting('request.headers', true), '')::jsonb; exception when others then return null; end;
  if h is null then return null; end if;
  raw := nullif(btrim(coalesce(h ->> 'cf-connecting-ip', h ->> 'x-real-ip', split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1))), '');
  if raw is null then return null; end if;
  begin i := raw::inet; exception when others then return left(raw, 64); end;
  if family(i) = 6 then return host(network(set_masklen(i, 64))) || '/64'; end if;
  return host(i);
end $$;

-- count one hit for (name, who) in the current window; raise 429 when over the maximum.
-- A refused request rolls back, so refused attempts are not counted again.
create or replace function rl_hit(p_name text, p_who text, p_max int, p_secs int) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare b timestamptz := to_timestamp(floor(extract(epoch from now()) / p_secs) * p_secs); c int;
begin
  insert into rate_counters as r (key, bucket, n)
  values (p_name || ':' || p_secs || ':' || coalesce(p_who, '-'), b, 1)
  on conflict (key, bucket) do update set n = r.n + 1
  returning r.n into c;
  if c > p_max then
    raise exception 'rate limit exceeded' using errcode = 'PT429', hint = 'Too many requests. Try again later.';
  end if;
  if random() < 0.005 then delete from rate_counters where bucket < now() - interval '2 days'; end if;   -- housekeeping
end $$;
revoke execute on function rl_hit(text, text, int, int) from public, anon, authenticated;

-- true for the SQL Editor, cron and the service role (never limited)
create or replace function rl_trusted() returns boolean
language sql stable set search_path = public, pg_temp as $$
  select coalesce(auth.role(), '') in ('', 'service_role')
$$;

-- ---------- generic row trigger: arguments = name, max1, seconds1 [, max2, seconds2] ----------
-- who = the signed-in user, otherwise the caller's address
create or replace function rl_row() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare who text;
begin
  if rl_trusted() then return new; end if;
  who := coalesce(auth.uid()::text, 'ip:' || coalesce(client_ip(), '?'));
  perform rl_hit(tg_argv[0], who, tg_argv[1]::int, tg_argv[2]::int);
  if tg_argv[3] is not null then perform rl_hit(tg_argv[0], who, tg_argv[3]::int, tg_argv[4]::int); end if;
  return new;
end $$;
revoke execute on function rl_row() from public, anon, authenticated;

-- ---------- reports: open to anyone (offline outbox sends them without a sign-in), so three limits ----------
--   * signed-in user: 5 per 10 minutes, 30 per day
--   * one address (loose: many phones share one mobile-carrier address): 30 per 10 minutes, 300 per day
--   * the whole site: 1000 per hour
create or replace function rl_reports() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare uid uuid := auth.uid(); ip text := coalesce(client_ip(), '?');
begin
  if rl_trusted() then return new; end if;
  if uid is not null then
    perform rl_hit('rpt-user', uid::text, 5, 600);
    perform rl_hit('rpt-user', uid::text, 30, 86400);
  end if;
  perform rl_hit('rpt-ip', ip, 30, 600);
  perform rl_hit('rpt-ip', ip, 300, 86400);
  perform rl_hit('rpt-all', '*', 1000, 3600);
  return new;
end $$;
revoke execute on function rl_reports() from public, anon, authenticated;

drop trigger if exists rl_reports on reports;
create trigger rl_reports before insert on reports for each row execute function rl_reports();

-- ---------- signed-in users' own tables (limits are far above normal use; they stop scripts, not people) ----------
do $$
declare r record;
begin
  for r in select * from (values
      -- table,                 trigger args,                      events
      ('category_suggestions',  '''sug'',''10'',''600'',''30'',''86400''',      'insert'),
      ('downloads',             '''dl'',''200'',''3600''',                      'insert'),
      ('favorites',             '''fav'',''2000'',''3600''',                    'insert'),
      ('user_collections',      '''ucol'',''50'',''3600''',                     'insert'),
      ('user_collection_items', '''uitem'',''1000'',''3600''',                  'insert'),
      ('saved_collections',     '''scol'',''500'',''3600''',                    'insert'),
      ('user_settings',         '''uset'',''200'',''3600''',                    'insert or update'),
      ('profiles',              '''prof'',''60'',''3600''',                     'insert or update')
    ) as t(tbl, args, ev)
  loop
    if to_regclass('public.' || r.tbl) is null then continue; end if;
    execute format('drop trigger if exists rl_%1$s on public.%1$I', r.tbl);
    execute format('create trigger rl_%1$s before %2$s on public.%1$I for each row execute function rl_row(%3$s)', r.tbl, r.ev, r.args);
  end loop;
end $$;

-- ---------- push subscription functions (callable by anyone): 60 per hour per address, 5000 per hour for the site ----------
create or replace function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_lang text default null, p_plan text default null)
returns void language plpgsql security definer set search_path = public as $$
declare pl text := case when p_plan in ('free','premium') then p_plan else null end;
begin
  if not rl_trusted() then
    perform rl_hit('push-ip', coalesce(client_ip(), '?'), 60, 3600);
    perform rl_hit('push-all', '*', 5000, 3600);
  end if;
  insert into push_subscriptions (endpoint, key_p256dh, key_auth, user_id, lang, plan)
  values (p_endpoint, p_p256dh, p_auth, auth.uid(), left(p_lang, 10), coalesce(pl, 'free'))
  on conflict (endpoint) do update set
    key_p256dh = excluded.key_p256dh,
    key_auth   = excluded.key_auth,
    user_id    = coalesce(excluded.user_id, push_subscriptions.user_id),
    lang       = coalesce(excluded.lang, push_subscriptions.lang),
    plan       = coalesce(pl, push_subscriptions.plan),
    updated_at = now();
end $$;
grant execute on function save_push_subscription(text, text, text, text, text) to anon, authenticated;

create or replace function delete_push_subscription(p_endpoint text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not rl_trusted() then perform rl_hit('push-del-ip', coalesce(client_ip(), '?'), 60, 3600); end if;
  delete from push_subscriptions where endpoint = p_endpoint;
end $$;
grant execute on function delete_push_subscription(text) to anon, authenticated;
