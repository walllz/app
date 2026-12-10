-- Wallzz · migration 008: Error tracking (quality step 2).
-- Run once after schema.sql and 002-007 (SQL Editor). Safe to re-run. Needs 006 (rate limiting) for its helpers.
--
-- What it adds:
--   * client_errors: JavaScript errors, unhandled promise rejections, failed images/scripts and failed API calls
--     reported by the app itself (errlog.js). Anonymous: no user id, no IP address, no e-mail, no full user agent.
--   * anybody may INSERT (the app reports before sign-in); only admins can read or delete.
--   * every column has a size / format check, so the table cannot be used to store arbitrary data.
--   * rate limits (migration 006 helpers): one address 20 per 10 minutes and 200 per day; the whole site 300 per hour
--     and 3000 per day. Over the limit the request fails with HTTP 429; the app ignores it. A flood therefore cannot
--     fill the database (worst case about 14 days x 3000 rows).
--   * rows older than 14 days are deleted automatically (housekeeping on insert).
--   * error_summary(days): admin-only grouped list (same error = same fingerprint), used by admin panel > Errors.

create table if not exists client_errors (
  id      bigint generated always as identity primary key,
  at      timestamptz not null default now(),
  kind    text not null check (kind in ('error','rejection','resource','api','sw')),
  fp      text not null check (fp ~ '^[a-z0-9]{3,16}$'),          -- fingerprint: same error -> same value
  msg     text not null check (char_length(msg) between 1 and 300),
  src     text          check (src is null or char_length(src) <= 200),   -- script file (no query string)
  line    int           check (line is null or line between 0 and 10000000),
  col     int           check (col  is null or col  between 0 and 10000000),
  stack   text          check (stack is null or char_length(stack) <= 2000),
  path    text          check (path is null or char_length(path) <= 200),  -- page, e.g. /index.html#w-… (no query string)
  app_ver text          check (app_ver is null or app_ver ~ '^[0-9]{1,3}(\.[0-9]{1,3}){1,2}$'),
  ua      text          check (ua is null or char_length(ua) <= 80),       -- "Chrome 131 / Android 14", not the full string
  lang    text          check (lang is null or char_length(lang) <= 10),
  pwa     boolean                                                           -- running as an installed app
);
create index if not exists client_errors_at_idx on client_errors (at desc);
create index if not exists client_errors_fp_idx on client_errors (fp, at desc);

alter table client_errors enable row level security;
drop policy if exists client_errors_w on client_errors;
create policy client_errors_w on client_errors for insert to anon, authenticated with check (true);
drop policy if exists client_errors_admin_r on client_errors;
create policy client_errors_admin_r on client_errors for select to authenticated using (is_admin());
drop policy if exists client_errors_admin_d on client_errors;
create policy client_errors_admin_d on client_errors for delete to authenticated using (is_admin());

revoke all on client_errors from anon, authenticated;
grant insert on client_errors to anon, authenticated;
grant select, delete on client_errors to authenticated;      -- rows are only visible / deletable for admins (policies above)

-- ---------- rate limits + retention ----------
create or replace function rl_errors() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare ip text := coalesce(client_ip(), '?');
begin
  if rl_trusted() then return new; end if;
  perform rl_hit('err-ip', ip, 20, 600);
  perform rl_hit('err-ip', ip, 200, 86400);
  perform rl_hit('err-all', '*', 300, 3600);
  perform rl_hit('err-all', '*', 3000, 86400);
  if random() < 0.01 then delete from client_errors where at < now() - interval '14 days'; end if;   -- housekeeping
  return new;
end $$;
revoke execute on function rl_errors() from public, anon, authenticated;

drop trigger if exists rl_errors on client_errors;
create trigger rl_errors before insert on client_errors for each row execute function rl_errors();

-- ---------- admin: grouped list ----------
create or replace function error_summary(p_days int default 7)
returns table (fp text, kind text, n bigint, first_at timestamptz, last_at timestamptz,
               msg text, src text, line int, versions text[])
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select e.fp,
         (array_agg(e.kind order by e.at desc))[1],
         count(*),
         min(e.at),
         max(e.at),
         (array_agg(e.msg  order by e.at desc))[1],
         (array_agg(e.src  order by e.at desc))[1],
         (array_agg(e.line order by e.at desc))[1],
         coalesce(array_agg(distinct e.app_ver) filter (where e.app_ver is not null), '{}')
  from client_errors e
  where e.at > now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 30)))
  group by e.fp
  order by count(*) desc, max(e.at) desc
  limit 100;
end $$;
revoke execute on function error_summary(int) from public, anon;
grant  execute on function error_summary(int) to authenticated;
