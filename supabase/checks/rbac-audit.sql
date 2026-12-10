-- Wallzz · RBAC audit (read-only). Paste each block in Supabase > SQL Editor and compare with "expected".

-- A) Tables without Row Level Security.                                   expected: 0 rows
select c.relname as table_without_rls
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r','p') and not c.relrowsecurity;

-- B) Who is an admin.                                                     expected: only you
select a.user_id, u.email, a.created_at
from public.admins a join auth.users u on u.id = a.user_id order by a.created_at;

-- C) What anon (not signed in) can do to tables beyond reading.           expected: only  reports / INSERT  and  client_errors / INSERT
select table_name, privilege_type
from information_schema.role_table_grants
where table_schema = 'public' and grantee = 'anon' and privilege_type <> 'SELECT'
order by 1, 2;

-- D) Tables where signed-in users can write but no policy allows it
--    (these are the ones the grants should NOT offer).                    expected: only tables with a policy for the command
select g.table_name, g.privilege_type
from information_schema.role_table_grants g
where g.table_schema = 'public' and g.grantee = 'authenticated' and g.privilege_type in ('INSERT','UPDATE','DELETE')
  and not exists (select 1 from pg_policies p
                  where p.schemaname = 'public' and p.tablename = g.table_name
                    and (p.cmd = g.privilege_type or p.cmd = 'ALL'))
order by 1, 2;

-- E) Functions that anon can run.   expected: catalog_json, notifications_json, wallpaper_by_slug, wallpaper_page,
--                                            sitemap_entries, is_admin, save_push_subscription, delete_push_subscription
select p.proname, p.prosecdef as security_definer
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and has_function_privilege('anon', p.oid, 'execute')
order by 1;

-- F) Every policy, to read once by eye.
select tablename, policyname, cmd, roles, qual, with_check
from pg_policies where schemaname in ('public','storage') order by schemaname, tablename, policyname;
