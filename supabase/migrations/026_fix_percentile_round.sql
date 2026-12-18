-- =====================================================================
-- Wallzz - 026: fix round(double precision, integer) in the RUM report functions
-- percentile_cont() returns double precision and Postgres has no round(double precision, int),
-- so rum_summary(), rum_ads_impact() and rum_by_device() failed as soon as rum_samples had a row.
-- The fix casts the percentile to numeric. Safe to run more than once. Run after 025.
-- =====================================================================
create or replace function rum_summary(p_days int default 7)
returns table (metric text, route text, device text, n bigint, p50 numeric, p75 numeric, p95 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric, s.route, s.device,
         count(*),
         round((percentile_cont(0.50) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.75) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round((percentile_cont(0.95) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / count(*), 1)
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 7), 30))
  group by s.metric, s.route, s.device
  order by s.metric, count(*) desc;
end $$;
revoke execute on function rum_summary(int) from public, anon;
grant  execute on function rum_summary(int) to authenticated;

create or replace function rum_ads_impact(p_days int default 14)
returns table (ver text, ads text, metric text, n bigint, p75 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select coalesce(s.ver, '?'), s.ads, s.metric, count(*),
         round((percentile_cont(0.75) within group (order by s.value))::numeric, case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / count(*), 1)
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 14), 30))
  group by coalesce(s.ver, '?'), s.ads, s.metric
  order by s.metric, 1, s.ads;
end $$;
revoke execute on function rum_ads_impact(int) from public, anon;
grant  execute on function rum_ads_impact(int) to authenticated;

create or replace function rum_by_device(p_days int default 7)
returns table (metric text, device text, n bigint, p75 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 30));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric::text, s.device::text, count(*)::bigint,
         round((percentile_cont(0.75) within group (order by s.value))::numeric,
               case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / nullif(count(*) filter (where s.rating is not null), 0), 1)
  from rum_samples s
  where s.day > current_date - d
  group by s.metric, s.device;
end $$;
revoke execute on function rum_by_device(int) from public, anon;
grant  execute on function rum_by_device(int) to authenticated;
