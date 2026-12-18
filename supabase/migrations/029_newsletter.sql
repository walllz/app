-- 029: newsletter subscriber list (app v1.9.249, admin v2.55.0). Run after 028.
-- One row per e-mail address (lower case). It is filled automatically:
--   * from the app's Edit profile > Save (guests and signed-in users) through save_device_profile() (028, re-created here),
--   * from Google accounts through a trigger on profiles (email / news).
-- "news" on = subscribed. Turning it off in the app, or opening the unsubscribe link of an e-mail, unsubscribes the address.
-- An unsubscribe by link is respected: a later first-time Save with the default "on" does not subscribe the address again;
-- only the person explicitly turning the switch off and on again does.
-- Every row has a random unsub_token; the unsubscribe link of a mail is  <app>/unsubscribe.html?t=<unsub_token>.
-- Nobody can read or write the table directly. Admins read it through newsletter_summary() and newsletter_export().
-- Sending itself happens outside the database (export the CSV into your mail service). Safe to re-run.

create table if not exists newsletter_subscribers (
  email           text primary key,
  subscribed      boolean not null default true,
  source          text,
  user_id         uuid references auth.users(id) on delete set null,
  device_id       uuid,
  unsub_token     uuid not null default gen_random_uuid() unique,
  subscribed_at   timestamptz,
  unsubscribed_at timestamptz,
  updated_at      timestamptz not null default now(),
  created_at      timestamptz not null default now()
);
create index if not exists newsletter_active_idx on newsletter_subscribers (email) where subscribed;

alter table newsletter_subscribers enable row level security;
revoke all on newsletter_subscribers from anon, authenticated;

-- internal: set the state of one address
create or replace function newsletter_set(p_email text, p_on boolean, p_source text, p_user uuid, p_device uuid, p_force boolean default false)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e text := lower(btrim(coalesce(p_email, '')));
begin
  if e = '' or length(e) > 254 or e !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then return; end if;
  insert into newsletter_subscribers as n (email, subscribed, source, user_id, device_id, subscribed_at, unsubscribed_at)
  values (e, p_on, left(coalesce(p_source, ''), 20), p_user, p_device,
          case when p_on then now() end, case when p_on then null else now() end)
  on conflict (email) do update set
    subscribed      = case when excluded.subscribed and not n.subscribed and not p_force then false else excluded.subscribed end,
    subscribed_at   = case when excluded.subscribed and not n.subscribed and p_force then now() else coalesce(n.subscribed_at, excluded.subscribed_at) end,
    unsubscribed_at = case when not excluded.subscribed and n.subscribed then now()
                           when excluded.subscribed and (n.subscribed or p_force) then null
                           else n.unsubscribed_at end,
    user_id         = coalesce(excluded.user_id, n.user_id),
    device_id       = coalesce(excluded.device_id, n.device_id),
    source          = coalesce(n.source, excluded.source),
    updated_at      = now();
end $$;
revoke execute on function newsletter_set(text, boolean, text, uuid, uuid, boolean) from public, anon, authenticated;

-- Google accounts: profiles.email / profiles.news
create or replace function profiles_newsletter() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.email is not null and new.email <> '' then
    perform newsletter_set(new.email, coalesce(new.news, true), 'google', new.id, null,
                           tg_op = 'UPDATE' and coalesce(old.news, true) = false and coalesce(new.news, true) = true);
  end if;
  if tg_op = 'UPDATE' and old.email is not null and old.email <> '' and lower(old.email) is distinct from lower(coalesce(new.email, '')) then
    perform newsletter_set(old.email, false, 'google', new.id, null);
  end if;
  return new;
end $$;
drop trigger if exists profiles_newsletter_t on profiles;
create trigger profiles_newsletter_t after insert or update of email, news on profiles
  for each row execute function profiles_newsletter();

-- the app's Save (028) now also keeps the list up to date
create or replace function save_device_profile(p_device uuid, p_data jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid   uuid := auth.uid();
  m     text;
  nm    text;
  bd    date;
  em    text;
  ph    text;
  nw    boolean;
  dv    jsonb;
  av    text;
  o_em  text;
  o_nw  boolean;
  o_has boolean;
begin
  if p_device is null or p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'bad device profile' using errcode = '22023';
  end if;
  if not rl_trusted() then
    perform rl_hit('dp-ip',  coalesce(client_ip(), '?'), 30, 3600);
    perform rl_hit('dp-dev', p_device::text, 20, 3600);
    perform rl_hit('dp-all', '*', 20000, 86400);
  end if;

  m  := case when p_data ->> 'method' in ('guest','google','phone','email') then p_data ->> 'method' else 'guest' end;
  nm := nullif(left(btrim(coalesce(p_data ->> 'name', '')), 80), '');
  begin bd := nullif(p_data ->> 'birth', '')::date; exception when others then bd := null; end;
  if bd is not null and (bd > current_date or bd < date '1900-01-01') then bd := null; end if;
  em := nullif(left(btrim(coalesce(p_data ->> 'email', '')), 254), '');
  if em is not null and em !~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$' then em := null; end if;
  ph := nullif(left(regexp_replace(coalesce(p_data ->> 'phone', ''), '[^0-9+]', '', 'g'), 20), '');
  begin nw := coalesce((p_data ->> 'news')::boolean, true); exception when others then nw := true; end;
  dv := p_data -> 'device';
  if dv is null or jsonb_typeof(dv) <> 'object' or length(dv::text) > 4000 then dv := '{}'::jsonb; end if;
  av := nullif(left(coalesce(p_data ->> 'appVer', ''), 20), '');

  select true, email, news into o_has, o_em, o_nw from device_profiles where device_id = p_device;

  insert into device_profiles as d (device_id, user_id, method, name, birth, email, phone, news, device, app_ver)
  values (p_device, uid, m, nm, bd, em, ph, nw, dv, av)
  on conflict (device_id) do update set
    user_id    = coalesce(excluded.user_id, d.user_id),
    method     = excluded.method,
    name       = excluded.name,
    birth      = excluded.birth,
    email      = excluded.email,
    phone      = excluded.phone,
    news       = excluded.news,
    device     = excluded.device,
    app_ver    = excluded.app_ver,
    saves      = d.saves + 1,
    updated_at = now();

  -- newsletter list: an address the person replaced is unsubscribed; the new/kept address follows the switch.
  -- An unsubscribe done through the e-mail link stays unless the person explicitly turns the switch off and on.
  if o_has and o_em is not null and lower(o_em) is distinct from lower(coalesce(em, '')) then
    perform newsletter_set(o_em, false, 'app', uid, p_device);
  end if;
  if em is not null and (not coalesce(o_has, false) or o_em is null or lower(o_em) <> lower(em) or o_nw is distinct from nw) then
    perform newsletter_set(em, nw, case when uid is null then 'app-guest' else 'app' end, uid, p_device,
                           coalesce(o_has, false) and coalesce(o_nw, true) = false and nw = true);
  end if;
end $$;
revoke execute on function save_device_profile(uuid, jsonb) from public;
grant  execute on function save_device_profile(uuid, jsonb) to anon, authenticated, service_role;

-- unsubscribe link (used by unsubscribe.html). Also switches "news" off on the profile rows so the app shows it.
create or replace function newsletter_unsubscribe(p_token uuid) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare e text;
begin
  if p_token is null then return false; end if;
  if not rl_trusted() then perform rl_hit('nl-unsub', coalesce(client_ip(), '?'), 60, 3600); end if;
  select email into e from newsletter_subscribers where unsub_token = p_token;
  if e is null then return false; end if;
  update newsletter_subscribers
     set subscribed = false, unsubscribed_at = coalesce(case when subscribed then now() end, unsubscribed_at), updated_at = now()
   where unsub_token = p_token;
  update device_profiles set news = false where lower(email) = e and news;
  update profiles        set news = false where lower(email) = e and news;
  return true;
end $$;
revoke execute on function newsletter_unsubscribe(uuid) from public;
grant  execute on function newsletter_unsubscribe(uuid) to anon, authenticated;

-- admin: counts
create or replace function newsletter_summary() returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'active',       (select count(*) from newsletter_subscribers where subscribed),
    'unsubscribed', (select count(*) from newsletter_subscribers where not subscribed),
    'total',        (select count(*) from newsletter_subscribers),
    'new7',         (select count(*) from newsletter_subscribers where subscribed and subscribed_at >= now() - interval '7 days'));
end $$;
revoke execute on function newsletter_summary() from public, anon;
grant  execute on function newsletter_summary() to authenticated;

-- admin: the list, 1000 rows a page (PostgREST returns at most 1000), in e-mail order; pass the last e-mail as p_after for the next page
create or replace function newsletter_export(p_only_active boolean default true, p_after text default '', p_limit int default 1000)
returns table (email text, subscribed boolean, source text, subscribed_at timestamptz, unsub_token uuid)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
    select n.email, n.subscribed, n.source, n.subscribed_at, n.unsub_token
      from newsletter_subscribers n
     where n.email > coalesce(p_after, '') and (not p_only_active or n.subscribed)
     order by n.email
     limit least(greatest(coalesce(p_limit, 1000), 1), 1000);
end $$;
revoke execute on function newsletter_export(boolean, text, int) from public, anon;
grant  execute on function newsletter_export(boolean, text, int) to authenticated;

-- one-off fill from what is already stored (never re-subscribes anyone who is already in the list)
insert into newsletter_subscribers (email, subscribed, source, user_id, subscribed_at, unsubscribed_at)
select lower(btrim(p.email)), coalesce(p.news, true), 'google', p.id, case when coalesce(p.news, true) then now() end, case when coalesce(p.news, true) then null else now() end
  from profiles p
 where p.email is not null and btrim(p.email) ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$'
on conflict (email) do nothing;
insert into newsletter_subscribers (email, subscribed, source, user_id, device_id, subscribed_at, unsubscribed_at)
select lower(btrim(d.email)), d.news, case when d.user_id is null then 'app-guest' else 'app' end, d.user_id, d.device_id, case when d.news then now() end, case when d.news then null else now() end
  from device_profiles d
 where d.email is not null
on conflict (email) do nothing;
