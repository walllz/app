-- Wallzz · monitoring queries (quality steps 3, 4, 5). Read-only. Run in Supabase > SQL Editor (owner, bypasses RLS).
-- Nothing here writes. Each block is independent. Expected output is noted above each block.

-- A) Analytics, last 7 days: events per route and device (expected: one row per combination that happened).
select ev, route, device, sum(n) as total
from analytics_daily
where day > current_date - 7
group by ev, route, device
order by total desc;

-- B) Analytics, daily trend of the main events (expected: a steady line; a sudden drop = a broken release).
select day, ev, sum(n) as total
from analytics_daily
where ev in ('open','view','download','like','set_wall')
group by day, ev
order by day desc, ev;

-- C) RUM, last 7 days: p75 per metric (expected: LCP <= 2500, INP <= 200, CLS <= 0.1, FCP <= 1800, TTFB <= 800 ms / unit).
select metric,
       count(*) as n,
       round(percentile_cont(0.75) within group (order by value)::numeric, case when metric = 'CLS' then 3 else 0 end) as p75,
       round(100.0 * count(*) filter (where rating = 'good') / count(*), 1) as good_pct
from rum_samples
where day > current_date - 7
group by metric
order by metric;

-- D) RUM by route and device class (expected: phone LCP is usually the worst; compare with the Lighthouse run).
select route, device, metric,
       count(*) as n,
       round(percentile_cont(0.75) within group (order by value)::numeric, case when metric = 'CLS' then 3 else 0 end) as p75
from rum_samples
where day > current_date - 7 and metric in ('LCP','INP')
group by route, device, metric
order by route, device, metric;

-- D2) Did deferring the ad script help? (v1.9.100, needs migration 011). Same metric per app version and ads on/off.
-- Read: for ads = 'on', compare LCP / INP p75 of 1.9.99 (script starts with the first slot) with 1.9.100 (script waits).
-- ADS = ms until the ad script finished; it should be later now, and LCP/INP should not be worse. Small n (< 50) means: wait for more visits.
select ver, ads, metric, count(*) as n,
       round(percentile_cont(0.75) within group (order by value)::numeric, case when metric = 'CLS' then 3 else 0 end) as p75,
       round(100.0 * count(*) filter (where rating = 'good') / count(*), 1) as good_pct
from rum_samples
where day > current_date - 14 and metric in ('LCP','INP','CLS','ADS')
group by ver, ads, metric
order by metric, ver, ads;

-- E) Errors per day in the last 7 days next to the page views (expected: errors per view stay flat between releases).
select e.day, e.errors, v.views
from (select date_trunc('day', at)::date as day, count(*) as errors from client_errors
      where at > now() - interval '7 days' group by 1) e
left join (select day, sum(n) as views from analytics_daily where ev = 'open' and day > current_date - 7 group by day) v
  on v.day = e.day
order by e.day desc;
