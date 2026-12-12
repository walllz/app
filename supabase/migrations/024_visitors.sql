-- 024: anonymous visitor counts (dashboard step 5, app 1.9.168, admin 2.30.0). Option A: a daily-salted-per-month hash.
--
-- How it works:
--   * Every analytics event (track_event) also records one hash per visit: sha256(monthly salt | IP address | browser).
--     The raw IP address and the browser string are never stored; only the hash.
--   * The monthly salt is random and is created on the first event of the month. When a month ends its salt is deleted
--     (housekeeping), so hashes of different months can never be linked to each other.
--   * Hashes are kept 35 days (housekeeping) and only ever counted: daily active, monthly active, and whether a visitor
--     came back on the next day or within 7 days (same month only).
--   * Nothing is linked to an account, and no client sends an id. Do Not Track / Global Privacy Control turn analytics off
--     in the app, so those visitors are not counted at all.
--   * Known limits: several people behind one IP and browser count once (an undercount); a visitor who changes IP
--     counts again (an overcount); the first day of a month cannot see returns from the last days of the previous month.
-- Admin functions: visit_summary(days) and visit_month_to_date(). Admins only. Safe to re-run. Run after 023.

create table if not exists visit_salts (
  month date primary key,
  salt  text not null
);
create table if not exists visit_ids (
  day date not null,
  h   text not null,
  primary key (day, h)
);
alter table visit_salts enable row level security;
alter table visit_ids   enable row level security;
revoke all on visit_salts from anon, authenticated;
revoke all on visit_ids   from anon, authenticated;

create or replace function visit_hash() returns text
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m  date := date_trunc('month', current_date)::date;
  s  text;
  ip text := client_ip();
  ua text;
begin
  if ip is null then return null; end if;   -- no address, no count
  insert into visit_salts (month, salt)
  values (m, md5(random()::text || clock_timestamp()::text) || md5(random()::text))
  on conflict (month) do nothing;
  select salt into s from visit_salts where month = m;
  begin
    ua := (nullif(current_setting('request.headers', true), '')::jsonb) ->> 'user-agent';
  exception when others then ua := null;
  end;
  return encode(sha256(convert_to(s || '|' || ip || '|' || coalesce(left(ua, 300), ''), 'UTF8')), 'hex');
end $$;

revoke execute on function visit_hash() from public, anon, authenticated;

create or replace function track_event(p_ev text, p_route text, p_device text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(nullif(p_route, ''), 'home');
        h text;
begin
  if p_ev not in ('open','view','download','like','share','search','set_wall','install','plan_view','exit','ad_view','plan_tap')
     or r not in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','search','settings','other')
     or p_device not in ('phone','tablet','desktop') then
    raise exception 'bad analytics event' using errcode = '22023';
  end if;
  if not rl_trusted() then
    perform rl_hit('an-ip',  coalesce(client_ip(), '?'), 600, 3600);     -- one address: 600 events an hour
    perform rl_hit('an-all', '*', 20000, 86400);                          -- whole site: 20000 events a day
  end if;
  insert into analytics_daily as a (day, ev, route, device, n)
  values (current_date, p_ev, r, p_device, 1)
  on conflict (day, ev, route, device) do update set n = a.n + 1;
  h := visit_hash();
  if h is not null then
    insert into visit_ids (day, h) values (current_date, h) on conflict do nothing;
  end if;
  if random() < 0.005 then                                                 -- housekeeping
    delete from analytics_daily where day < current_date - 400;
    delete from visit_ids where day < current_date - 35;
    delete from visit_salts where month < date_trunc('month', current_date)::date;
  end if;
end $$;

revoke execute on function track_event(text, text, text) from public;
grant  execute on function track_event(text, text, text) to anon, authenticated;

-- one row per day: visitors seen that day, and how many of them were seen again the next day or within 7 days
create or replace function visit_summary(p_days int default 30)
returns table (day date, active bigint, back_1d bigint, back_7d bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
declare d int := greatest(1, least(coalesce(p_days, 30), 120));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select v.day, count(*)::bigint,
         count(*) filter (where exists (select 1 from visit_ids p where p.h = v.h and p.day = v.day + 1))::bigint,
         count(*) filter (where exists (select 1 from visit_ids p where p.h = v.h and p.day between v.day + 1 and v.day + 7))::bigint
  from visit_ids v
  where v.day > current_date - d and v.day <= current_date
  group by v.day
  order by v.day;
end $$;

revoke execute on function visit_summary(int) from public, anon;
grant  execute on function visit_summary(int) to authenticated;

-- visitors seen since the first day of this month (monthly active, to date)
create or replace function visit_month_to_date()
returns bigint
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return (select count(distinct h)::bigint from visit_ids where day >= date_trunc('month', current_date)::date);
end $$;

revoke execute on function visit_month_to_date() from public, anon;
grant  execute on function visit_month_to_date() to authenticated;
