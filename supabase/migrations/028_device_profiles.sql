-- 028: device profiles (app v1.9.248). Pressing Save on "Edit profile" stores the profile together with a per-install
-- device id and basic device facts, for guests as well as signed-in users.
--   * device_id = a random UUID the app creates once per install (never derived from hardware). It is what tells devices apart.
--   * user_id   = the signed-in Google account, or null for a guest.
--   * device    = coarse facts only: platform, browser string, model if the browser reports it, screen size, language, time zone,
--                 display mode, app version. No canvas/audio fingerprinting.
-- Nobody can read or write the table directly. The app calls save_device_profile(); admins can read the rows
-- (Supabase dashboard, or select as an admin). Safe to re-run. Run after 027.

create table if not exists device_profiles (
  device_id  uuid primary key,
  user_id    uuid references auth.users(id) on delete set null,
  method     text not null default 'guest',
  name       text,
  birth      date,
  email      text,
  phone      text,
  news       boolean not null default true,
  device     jsonb not null default '{}'::jsonb,
  app_ver    text,
  saves      int not null default 1,
  first_seen timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists device_profiles_user_idx  on device_profiles (user_id) where user_id is not null;
create index if not exists device_profiles_news_idx  on device_profiles (email) where news and email is not null;

alter table device_profiles enable row level security;
revoke all on device_profiles from anon, authenticated;
grant select on device_profiles to authenticated;
drop policy if exists device_profiles_admin_read on device_profiles;
create policy device_profiles_admin_read on device_profiles for select to authenticated using (is_admin());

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
begin
  if p_device is null or p_data is null or jsonb_typeof(p_data) <> 'object' then
    raise exception 'bad device profile' using errcode = '22023';
  end if;
  if not rl_trusted() then
    perform rl_hit('dp-ip',  coalesce(client_ip(), '?'), 30, 3600);     -- one address: 30 saves an hour
    perform rl_hit('dp-dev', p_device::text, 20, 3600);                 -- one device: 20 saves an hour
    perform rl_hit('dp-all', '*', 20000, 86400);                        -- whole site: 20000 saves a day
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
end $$;

revoke execute on function save_device_profile(uuid, jsonb) from public;
grant  execute on function save_device_profile(uuid, jsonb) to anon, authenticated, service_role;
