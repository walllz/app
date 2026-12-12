-- 023: ad views and Wallzz+ plan events (dashboard step 4, app 1.9.167, admin 2.29.0).
-- 'ad_view'  : an ad slot was on screen (at least half visible) once per ad, per screen, per visit. Only free users see ads.
-- 'plan_view': the Wallzz+ page was opened (sent by analytics.js when the screen changes to the plan page).
-- 'plan_tap' : the buy button was tapped. Payment is not connected yet, so no subscription can follow from it.
-- Same counter as every other event: one row per day, event, screen and device. Nothing identifies a visitor.
-- Safe to re-run. Run after 022.

alter table analytics_daily drop constraint if exists analytics_daily_ev_check;
alter table analytics_daily add constraint analytics_daily_ev_check
  check (ev in ('open','view','download','like','share','search','set_wall','install','plan_view','exit','ad_view','plan_tap'));

create or replace function track_event(p_ev text, p_route text, p_device text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(nullif(p_route, ''), 'home');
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
  if random() < 0.005 then delete from analytics_daily where day < current_date - 400; end if;   -- housekeeping
end $$;

revoke execute on function track_event(text, text, text) from public;
grant  execute on function track_event(text, text, text) to anon, authenticated;
