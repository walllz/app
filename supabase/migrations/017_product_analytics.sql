-- Wallzz · migration 017: product analytics dashboard (v1.9.142).
-- Run after all existing migrations through 016. Safe to re-run.
--
-- Adds anonymous aggregate events for the For You feed and exposes daily trends /
-- whole-site RUM percentiles to authenticated administrators only. No visitor IDs,
-- session IDs, wallpaper IDs, search terms, IP addresses or referrers are stored.

-- Extend the bounded event and route allow-lists.
alter table analytics_daily drop constraint if exists analytics_daily_ev_check;
alter table analytics_daily add constraint analytics_daily_ev_check
  check (ev in ('open','view','download','like','share','search','set_wall','install','plan_view','recommend_view','recommend_open'));

alter table analytics_daily drop constraint if exists analytics_daily_route_check;
alter table analytics_daily add constraint analytics_daily_route_check
  check (route in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','search','settings','other','for_you'));

alter table rum_samples drop constraint if exists rum_samples_route_check;
alter table rum_samples add constraint rum_samples_route_check
  check (route in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','other','search','settings','for_you'));

-- Replace the event writer so only the new allow-listed events are accepted.
create or replace function track_event(p_ev text, p_route text, p_device text)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare r text := coalesce(nullif(p_route, ''), 'home');
begin
  if coalesce(p_ev, '') not in ('open','view','download','like','share','search','set_wall','install','plan_view','recommend_view','recommend_open')
     or r not in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','search','settings','other','for_you')
     or coalesce(p_device, '') not in ('phone','tablet','desktop') then
    raise exception 'bad analytics event' using errcode = '22023';
  end if;
  if not rl_trusted() then
    perform rl_hit('an-ip', coalesce(client_ip(), '?'), 600, 3600);
    perform rl_hit('an-all', '*', 20000, 86400);
  end if;
  insert into analytics_daily as a (day, ev, route, device, n)
  values (current_date, p_ev, r, p_device, 1)
  on conflict (day, ev, route, device) do update set n = a.n + 1;
  if random() < 0.005 then delete from analytics_daily where day < current_date - 400; end if;
end $$;
revoke execute on function track_event(text, text, text) from public;
grant execute on function track_event(text, text, text) to anon, authenticated;

-- Daily event counts for a trend chart. Only coarse aggregate rows are returned.
create or replace function analytics_timeseries(p_days int default 14)
returns table (day date, ev text, total bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_days int := greatest(1, least(coalesce(p_days, 14), 90));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  with day_list as (
    select generate_series(current_date - (v_days - 1), current_date, interval '1 day')::date as day
  ), event_list as (
    select unnest(array['open','view','download','like','share','search','set_wall','install','plan_view','recommend_view','recommend_open']::text[]) as ev
  )
  select d.day, e.ev, coalesce(sum(a.n), 0)::bigint
  from day_list d cross join event_list e
  left join analytics_daily a on a.day = d.day and a.ev = e.ev
  group by d.day, e.ev
  order by d.day, e.ev;
end $$;
revoke execute on function analytics_timeseries(int) from public, anon;
grant execute on function analytics_timeseries(int) to authenticated;

-- Whole-site RUM percentiles. Keep this unsegmented so p75/p95 are calculated
-- from raw samples, not incorrectly averaged across route/device subgroups.
create or replace function rum_overview(p_days int default 7)
returns table (metric text, n bigint, p50 numeric, p75 numeric, p95 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric,
         count(*)::bigint,
         round((percentile_cont(0.50) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.75) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.95) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         case when count(s.rating) = 0 then null
              else round(100.0 * count(*) filter (where s.rating = 'good') / count(s.rating), 1) end
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 7), 30))
  group by s.metric
  order by s.metric;
end $$;
revoke execute on function rum_overview(int) from public, anon;
grant execute on function rum_overview(int) to authenticated;


-- Correct existing route/device summaries now that v1.9.129 introduced metrics
-- with NULL ratings. Percentages use only rated samples; trend-only metrics return NULL.
create or replace function rum_summary(p_days int default 7)
returns table (metric text, route text, device text, n bigint, p50 numeric, p75 numeric, p95 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric, s.route, s.device,
         count(*)::bigint,
         round((percentile_cont(0.50) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.75) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.95) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         case when count(s.rating) = 0 then null
              else round(100.0 * count(*) filter (where s.rating = 'good') / count(s.rating), 1) end
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 7), 30))
  group by s.metric, s.route, s.device
  order by s.metric, count(*) desc;
end $$;
revoke execute on function rum_summary(int) from public, anon;
grant execute on function rum_summary(int) to authenticated;

create or replace function rum_ads_impact(p_days int default 14)
returns table (ver text, ads text, metric text, n bigint, p75 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select coalesce(s.ver, '?'), s.ads, s.metric, count(*)::bigint,
         round((percentile_cont(0.75) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         case when count(s.rating) = 0 then null
              else round(100.0 * count(*) filter (where s.rating = 'good') / count(s.rating), 1) end
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 14), 30))
  group by coalesce(s.ver, '?'), s.ads, s.metric
  order by s.metric, 1, s.ads;
end $$;
revoke execute on function rum_ads_impact(int) from public, anon;
grant execute on function rum_ads_impact(int) to authenticated;
