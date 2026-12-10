-- Wallzz · migration 009: anonymous usage analytics (quality step 3, v1.9.90).
-- Run after 006 (needs the rate-limit helpers) and 008. Safe to re-run.
--
-- Design: no visitor id, no IP, no cookie. The app sends ONE counter increment per event
-- (track_event). The table only holds counts per day, event, route NAME and device class.
-- Both the event and the route are allow-listed, so the number of rows is bounded
-- (9 events x 14 routes x 3 devices = 378 rows per day at most).

create table if not exists analytics_daily (
  day    date not null default current_date,
  ev     text not null check (ev in ('open','view','download','like','share','search','set_wall','install','plan_view')),
  route  text not null default 'home' check (route in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','search','settings','other')),
  device text not null default 'phone' check (device in ('phone','tablet','desktop')),
  n      int  not null default 0 check (n >= 0),
  primary key (day, ev, route, device)
);

alter table analytics_daily enable row level security;
revoke all on analytics_daily from anon, authenticated;
grant select, delete on analytics_daily to authenticated;   -- rows are only visible / deletable for admins (policies below)

drop policy if exists analytics_admin_r on analytics_daily;
create policy analytics_admin_r on analytics_daily for select to authenticated using (is_admin());
drop policy if exists analytics_admin_d on analytics_daily;
create policy analytics_admin_d on analytics_daily for delete to authenticated using (is_admin());

-- ---------- the only write path: anybody may count an event, nobody may read the table ----------
create or replace function track_event(p_ev text, p_route text, p_device text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(nullif(p_route, ''), 'home');
begin
  if p_ev not in ('open','view','download','like','share','search','set_wall','install','plan_view')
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
  if random() < 0.005 then delete from analytics_daily where day < current_date - 400; end if;   -- housekeeping
end $$;

revoke execute on function track_event(text, text, text) from public;
grant  execute on function track_event(text, text, text) to anon, authenticated;

-- ---------- admin: totals for the last N days ----------
create or replace function analytics_summary(p_days int default 7)
returns table (ev text, route text, device text, total bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select d.ev, d.route, d.device, sum(d.n)::bigint
  from analytics_daily d
  where d.day > current_date - greatest(1, least(coalesce(p_days, 7), 400))
  group by d.ev, d.route, d.device
  order by sum(d.n) desc;
end $$;

revoke execute on function analytics_summary(int) from public, anon;
grant  execute on function analytics_summary(int) to authenticated;
