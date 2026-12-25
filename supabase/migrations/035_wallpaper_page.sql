-- 035: settings of a wallpaper's own web page (title, description, noindex, banner, extra meta tags), edited in the admin (v2.83.0).
-- The static page builder reads them with wallpaper_page_settings(). Safe to re-run. Run after 034.
alter table wallpapers add column if not exists page jsonb not null default '{}'::jsonb;
alter table wallpapers drop constraint if exists chk_wall_page;
alter table wallpapers add constraint chk_wall_page check (jsonb_typeof(page) = 'object' and length(page::text) <= 4000);

create or replace function wallpaper_page_settings() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(jsonb_object_agg(slug, page), '{}'::jsonb) from wallpapers where status = 'published' and page <> '{}'::jsonb
$$;
revoke execute on function wallpaper_page_settings() from public;
grant execute on function wallpaper_page_settings() to anon, authenticated;

-- Make the API see the new column and function at once (without this PostgREST can keep its old column list: error PGRST204).
notify pgrst, 'reload schema';
