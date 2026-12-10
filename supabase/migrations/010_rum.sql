-- Wallzz · migration 010: Real User Monitoring, Core Web Vitals from real visits (quality step 4, v1.9.90).
-- Run after 006 (rate-limit helpers). Safe to re-run.
--
-- rum_samples keeps one row per metric per measured visit (about 1 visit in 5, decided in rum.js).
-- Nothing identifies the visitor: no id, no IP, no URL, only the metric, its value and rating,
-- the route name, the device class and the connection class. Kept 30 days.

create table if not exists rum_samples (
  id     bigint generated always as identity primary key,
  day    date not null default current_date,
  metric text not null check (metric in ('LCP','INP','CLS','FCP','TTFB')),
  value  numeric(10,3) not null check (value >= 0 and value < 600000),
  rating text not null check (rating in ('good','needs-improvement','poor')),
  route  text not null check (route in ('home','w','cat','author','col','popular','me','favs','notifs','today','plan','other')),
  device text not null check (device in ('phone','tablet','desktop')),
  conn   text not null check (conn in ('4g','3g','2g','slow-2g','unknown'))
);
create index if not exists rum_samples_day_idx on rum_samples (day, metric);

alter table rum_samples enable row level security;
revoke all on rum_samples from anon, authenticated;
grant select, delete on rum_samples to authenticated;

drop policy if exists rum_admin_r on rum_samples;
create policy rum_admin_r on rum_samples for select to authenticated using (is_admin());
drop policy if exists rum_admin_d on rum_samples;
create policy rum_admin_d on rum_samples for delete to authenticated using (is_admin());

-- ---------- the only write path: a batch of 1 to 10 metrics per visit ----------
create or replace function rum_track(p_rows jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e jsonb; n int;
begin
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'rows must be an array' using errcode = '22023'; end if;
  n := jsonb_array_length(p_rows);
  if n < 1 or n > 10 then raise exception 'between 1 and 10 rows' using errcode = '22023'; end if;
  if not rl_trusted() then
    perform rl_hit('rum-ip',  coalesce(client_ip(), '?'), 60, 600);     -- one address: 60 visits in 10 minutes
    perform rl_hit('rum-all', '*', 20000, 86400);                        -- whole site: 20000 visits a day
  end if;
  for e in select x from jsonb_array_elements(p_rows) as t(x) loop
    insert into rum_samples (metric, value, rating, route, device, conn)
    values (e->>'metric', (e->>'value')::numeric, e->>'rating',
            coalesce(e->>'route', 'other'), e->>'device', coalesce(e->>'conn', 'unknown'));
  end loop;
  if random() < 0.01 then delete from rum_samples where day < current_date - 30; end if;   -- housekeeping
end $$;

revoke execute on function rum_track(jsonb) from public;
grant  execute on function rum_track(jsonb) to anon, authenticated;

-- ---------- admin: percentiles per metric / route / device ----------
create or replace function rum_summary(p_days int default 7)
returns table (metric text, route text, device text, n bigint, p50 numeric, p75 numeric, p95 numeric, good_pct numeric)
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select s.metric, s.route, s.device,
         count(*),
         round(percentile_cont(0.50) within group (order by s.value), case when s.metric = 'CLS' then 3 else 0 end),
         round(percentile_cont(0.75) within group (order by s.value), case when s.metric = 'CLS' then 3 else 0 end),
         round(percentile_cont(0.95) within group (order by s.value), case when s.metric = 'CLS' then 3 else 0 end),
         round(100.0 * count(*) filter (where s.rating = 'good') / count(*), 1)
  from rum_samples s
  where s.day > current_date - greatest(1, least(coalesce(p_days, 7), 30))
  group by s.metric, s.route, s.device
  order by s.metric, count(*) desc;
end $$;

revoke execute on function rum_summary(int) from public, anon;
grant  execute on function rum_summary(int) to authenticated;
