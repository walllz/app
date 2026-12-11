-- Wallzz · migration 011: RUM learns about the ad network script (UX/performance step, v1.9.100).
-- Run after 010. Safe to re-run.
--
-- Why: the Yektanet script is third-party code. Since v1.9.100 it starts after the first interaction or a short wait
-- instead of with the first ad slot. To see what that did, every RUM row now also says
--   ver  - the app version that measured it (so two releases can be compared), and
--   ads  - 'on' when the ad script was started during the visit, 'off' when it was not (Wallzz+ members, empty slots),
-- and there is one more metric, ADS: milliseconds from navigation start until the ad script finished loading.
-- Still nothing that identifies a visitor: no id, no IP, no URL.

alter table rum_samples add column if not exists ver text;
alter table rum_samples add column if not exists ads text not null default 'off';

alter table rum_samples drop constraint if exists rum_samples_ver_check;
alter table rum_samples add constraint rum_samples_ver_check check (ver is null or ver ~ '^[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}$');
alter table rum_samples drop constraint if exists rum_samples_ads_check;
alter table rum_samples add constraint rum_samples_ads_check check (ads in ('on','off'));
alter table rum_samples drop constraint if exists rum_samples_metric_check;
alter table rum_samples add constraint rum_samples_metric_check check (metric in ('LCP','INP','CLS','FCP','TTFB','ADS'));

create or replace function rum_track(p_rows jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e jsonb; n int;
begin
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'rows must be an array' using errcode = '22023'; end if;
  n := jsonb_array_length(p_rows);
  if n < 1 or n > 10 then raise exception 'between 1 and 10 rows' using errcode = '22023'; end if;
  if not rl_trusted() then
    perform rl_hit('rum-ip',  coalesce(client_ip(), '?'), 60, 600);
    perform rl_hit('rum-all', '*', 20000, 86400);
  end if;
  for e in select x from jsonb_array_elements(p_rows) as t(x) loop
    insert into rum_samples (metric, value, rating, route, device, conn, ver, ads)
    values (e->>'metric', (e->>'value')::numeric, e->>'rating',
            coalesce(e->>'route', 'other'), e->>'device', coalesce(e->>'conn', 'unknown'),
            nullif(e->>'ver', ''), coalesce(e->>'ads', 'off'));
  end loop;
  if random() < 0.01 then delete from rum_samples where day < current_date - 30; end if;
end $$;

revoke execute on function rum_track(jsonb) from public;
grant  execute on function rum_track(jsonb) to anon, authenticated;

-- ---------- admin: the same metric per app version and ads on/off (compare two releases here) ----------
create or replace function rum_ads_impact(p_days int default 14)
returns table (ver text, ads text, metric text, n bigint, p75 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select coalesce(s.ver, '?'), s.ads, s.metric, count(*),
         round(percentile_cont(0.75) within group (order by s.value), case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / count(*), 1)
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 14), 30))
  group by coalesce(s.ver, '?'), s.ads, s.metric
  order by s.metric, 1, s.ads;
end $$;

revoke execute on function rum_ads_impact(int) from public, anon;
grant  execute on function rum_ads_impact(int) to authenticated;
