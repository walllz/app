-- 021: speed and error data for the admin Analytics page (dashboard step 2, admin 2.27.0).
-- rum_by_device(): exact p75 and good share per metric and device class (rum_summary() splits by route,
--                  and percentiles cannot be added up across routes, so this is computed directly).
-- quality_by_version(): errors reported per app version next to the measured visits of that version.
--                  A measured visit = one LCP sample from rum.js (about 1 visit in 5), so the rate is an estimate.
-- Admins only (is_admin()). Nothing identifies a visitor. Safe to re-run. Run after 020.

create or replace function rum_by_device(p_days int default 7)
returns table (metric text, device text, n bigint, p75 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 30));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric::text, s.device::text, count(*)::bigint,
         round(percentile_cont(0.75) within group (order by s.value),
               case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / nullif(count(*) filter (where s.rating is not null), 0), 1)
  from rum_samples s
  where s.day > current_date - d
  group by s.metric, s.device;
end $$;

revoke execute on function rum_by_device(int) from public, anon;
grant  execute on function rum_by_device(int) to authenticated;

create or replace function quality_by_version(p_days int default 7)
returns table (ver text, errors bigint, measured_visits bigint, errors_per_1000 numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  d int := greatest(1, least(coalesce(p_days, 7), 30));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  with e as (
    select x.app_ver as v, count(*)::bigint as n
    from client_errors x
    where x.at > now() - make_interval(days => d) and x.app_ver is not null
    group by x.app_ver
  ),
  m as (
    select s.ver as v, count(*)::bigint as n
    from rum_samples s
    where s.metric = 'LCP' and s.day > current_date - d and s.ver is not null
    group by s.ver
  )
  select coalesce(m.v, e.v)::text,
         coalesce(e.n, 0)::bigint,
         coalesce(m.n, 0)::bigint,
         case when coalesce(m.n, 0) > 0 then round(1000.0 * coalesce(e.n, 0) / m.n, 1) end
  from m full join e on e.v = m.v
  order by coalesce(m.v, e.v) desc;
end $$;

revoke execute on function quality_by_version(int) from public, anon;
grant  execute on function quality_by_version(int) to authenticated;
