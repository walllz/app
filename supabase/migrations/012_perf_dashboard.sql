-- Wallzz · migration 012: data for the performance dashboard, step 1 (v1.9.129).
-- Run after 011. Safe to re-run.
--
-- Adds two segments (os: android / ios / other; tier: strong / medium / weak / unknown),
-- five trend metrics (IMG_LOAD, IMG_DECODE, IMG_CACHE, IMG_PRESCROLL, DOM_CARDS) that have no web.dev threshold,
-- so their rating is NULL, and raises the batch limit from 10 to 20 rows (a visit can now send up to 12).
-- Still nothing that identifies a visitor.

alter table rum_samples add column if not exists os   text;
alter table rum_samples add column if not exists tier text;

alter table rum_samples alter column rating drop not null;
alter table rum_samples drop constraint if exists rum_samples_rating_check;
alter table rum_samples add constraint rum_samples_rating_check
  check (rating is null or rating in ('good','needs-improvement','poor'));

alter table rum_samples drop constraint if exists rum_samples_os_check;
alter table rum_samples add constraint rum_samples_os_check
  check (os is null or os in ('android','ios','other'));

alter table rum_samples drop constraint if exists rum_samples_tier_check;
alter table rum_samples add constraint rum_samples_tier_check
  check (tier is null or tier in ('strong','medium','weak','unknown'));

alter table rum_samples drop constraint if exists rum_samples_metric_check;
alter table rum_samples add constraint rum_samples_metric_check
  check (metric in ('LCP','INP','CLS','FCP','TTFB','ADS','IMG_LOAD','IMG_DECODE','IMG_CACHE','IMG_PRESCROLL','DOM_CARDS'));

create or replace function rum_track(p_rows jsonb)
returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare e jsonb; n int;
begin
  if jsonb_typeof(p_rows) <> 'array' then raise exception 'rows must be an array' using errcode = '22023'; end if;
  n := jsonb_array_length(p_rows);
  if n < 1 or n > 20 then raise exception 'between 1 and 20 rows' using errcode = '22023'; end if;
  if not rl_trusted() then
    perform rl_hit('rum-ip',  coalesce(client_ip(), '?'), 60, 600);
    perform rl_hit('rum-all', '*', 20000, 86400);
  end if;
  for e in select x from jsonb_array_elements(p_rows) as t(x) loop
    insert into rum_samples (metric, value, rating, route, device, conn, ver, ads, os, tier)
    values (e->>'metric', (e->>'value')::numeric, nullif(e->>'rating', ''),
            coalesce(e->>'route', 'other'), e->>'device', coalesce(e->>'conn', 'unknown'),
            nullif(e->>'ver', ''), coalesce(e->>'ads', 'off'),
            nullif(e->>'os', ''), nullif(e->>'tier', ''));
  end loop;
  if random() < 0.01 then delete from rum_samples where day < current_date - 30; end if;
end $$;

revoke execute on function rum_track(jsonb) from public;
grant  execute on function rum_track(jsonb) to anon, authenticated;
