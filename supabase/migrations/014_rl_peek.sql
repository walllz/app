-- Wallzz · migration 014: Edge Functions use the same rate counters (security step 9, v1.9.102).
-- Renumbered from 012_rl_peek.sql because 012_perf_dashboard.sql already owns version 012.
-- Run once after 006 (SQL Editor). Safe to re-run.
--
-- rl_hit() (006) counts and refuses. Edge Functions also need to LOOK without counting: a failed-login limit has to refuse a
-- caller that is already over the limit BEFORE the secret is compared, and must not count honest calls.
-- rl_peek() answers "is the next hit over the maximum?" for the current window. Both are callable by the service role only.
create or replace function rl_peek(p_name text, p_who text, p_max int, p_secs int) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((
    select n from rate_counters
    where key = p_name || ':' || p_secs || ':' || coalesce(p_who, '-')
      and bucket = to_timestamp(floor(extract(epoch from now()) / p_secs) * p_secs)
  ), 0) >= p_max
$$;

revoke execute on function rl_peek(text, text, int, int) from public, anon, authenticated;
grant  execute on function rl_peek(text, text, int, int) to service_role;
grant  execute on function rl_hit(text, text, int, int)  to service_role;   -- explicit, so a later "revoke from public" cannot remove it
