-- Wallzz · input-validation audit (read-only). Paste each block in Supabase > SQL Editor.

-- A) Functions that build SQL from strings (dynamic SQL).                              expected: 0 rows
select n.nspname, p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prolang = (select oid from pg_language where lanname = 'plpgsql')
  and p.prosrc ~* '\mexecute\M';

-- B) SECURITY DEFINER functions without a fixed search_path.                           expected: 0 rows
select n.nspname, p.proname
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prosecdef
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%');

-- C) Constraints that are still NOT VALID (old rows break them). Fix those rows, then:
--    alter table <table> validate constraint <name>;                                  expected: 0 rows
select conrelid::regclass as table_name, conname
from pg_constraint where contype = 'c' and not convalidated and connamespace = 'public'::regnamespace;

-- D) Sizes: the biggest user-written values today (to pick sane limits if you change them).
select 'profiles.avatar_url' as col, max(char_length(avatar_url)) as max_len from profiles
union all select 'user_settings.data', max(octet_length(data::text)) from user_settings
union all select 'reports.reason', max(char_length(reason)) from reports
union all select 'app_settings.value', max(octet_length(value::text)) from app_settings;
