-- Wallzz · migration 004: RBAC hardening (security step 8).
-- Run once in the SQL Editor after schema.sql, 002 and 003. Safe to re-run.
--
-- What this changes (nothing the app or the admin uses today):
--   * GRANT-level defence in depth. Row Level Security already blocks these writes; this removes the privilege
--     as well, so one wrong or missing policy in the future cannot open a hole.
--   * Nobody can change the `admins` table through the API. Only the SQL Editor / service role can add an admin.
--   * `subscriptions` and `push_subscriptions` cannot be written by signed-in users directly.
--   * Internal SECURITY DEFINER functions are no longer callable by anon.
--   * A warning is printed for any public table that has Row Level Security switched off.

-- ---------- 1. admins: read-only from the API, and only your own row (policy admins_self) ----------
revoke all on admins from anon, authenticated;
grant select on admins to authenticated;

-- ---------- 2. is_admin(): fixed search_path; anon/authenticated must keep EXECUTE
--              (RLS policies of the catalog tables call it for every role) ----------
alter function is_admin() set search_path = public, pg_temp;
revoke execute on function is_admin() from public;
grant  execute on function is_admin() to anon, authenticated, service_role;

-- ---------- 3. table privileges ----------
-- TRUNCATE ignores Row Level Security, REFERENCES/TRIGGER are never needed by the API.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;

-- anon (not signed in) never writes to a table directly. The only exception is `reports`
-- (anonymous "report this wallpaper"; the policy only allows user_id = null). Push registration
-- goes through the SECURITY DEFINER functions of migration 003.
revoke insert, update, delete on all tables in schema public from anon;
grant  insert on reports to anon;

-- tables that signed-in users must never write directly
revoke insert, update, delete on subscriptions      from authenticated;   -- written only by the (future) payment verification, with the service role
revoke insert, update, delete on push_subscriptions from authenticated;   -- written only by save_push_subscription()
revoke insert, update, delete on notifications      from anon;
-- append-only tables: users may insert their own row, never edit or delete it
revoke update, delete on downloads            from authenticated;
revoke update, delete on reports              from authenticated;
revoke update, delete on category_suggestions from authenticated;

-- tables created later start without these privileges too
alter default privileges in schema public revoke truncate, references, trigger on tables from anon, authenticated;

-- ---------- 4. internal functions ----------
-- Supabase grants EXECUTE on new functions to anon/authenticated by default, so "from public" alone is not enough.
revoke execute on function handle_new_user() from public, anon, authenticated;   -- trigger only
revoke execute on function my_sync()         from public, anon;
grant  execute on function my_sync()         to authenticated;

-- ---------- 5. report any table that is still open ----------
do $$
declare t text;
begin
  for t in select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
           where n.nspname = 'public' and c.relkind in ('r','p') and not c.relrowsecurity order by 1
  loop
    raise warning 'Row Level Security is OFF on public.%  ->  alter table public.% enable row level security;', t, t;
  end loop;
end $$;

-- ---------- 6. OPTIONAL: require two-factor (TOTP) for the admin account ----------
-- Off by default because it locks the admin out until MFA is enrolled.
-- 1) Dashboard > Authentication > Multi-Factor: enable TOTP.  2) Enrol your admin account once
--    (supabase.auth.mfa.enroll / challenge / verify; the admin sign-in screen does not have this yet).
-- 3) Only then run the statement below. To go back, run the original body from schema.sql.
--
-- create or replace function is_admin() returns boolean
-- language sql stable security definer set search_path = public, pg_temp as $f$
--   select exists (select 1 from admins where user_id = auth.uid())
--          and coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
-- $f$;
