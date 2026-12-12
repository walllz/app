-- 022: the "exit" event: the screen where a visit ends (dashboard step 3, app 1.9.166, admin 2.28.0).
-- The app sends one 'exit' when the page is hidden or closed (a tab switch, a closed app, the phone locked), with the
-- screen name it was on: home, w (wallpaper viewer), cat, col, author, popular, me, favs, notifs, plan, search, settings, other.
-- Same counter as every other event: one row per day, event, screen and device. Nothing identifies a visitor.
-- Safe to re-run. Run after 021.

alter table analytics_daily drop constraint if exists analytics_daily_ev_check;
alter table analytics_daily add constraint analytics_daily_ev_check
  check (ev in ('open','view','download','like','share','search','set_wall','install','plan_view','exit'));

create or replace function track_event(p_ev text, p_route text, p_device text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(nullif(p_route, ''), 'home');
begin
  if p_ev not in ('open','view','download','like','share','search','set_wall','install','plan_view','exit')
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
