-- 020: wallpaper ranking for the admin analytics page (dashboard step 1, admin 2.26.0).
-- admin_wallpaper_ranking(): per published wallpaper, favourites (week / month / all, from the wallpaper_likes view)
-- and signed-in downloads in the last p_days days. Admins only (is_admin()). Nothing about visitors is returned.
-- Safe to re-run. Run after 019.

create or replace function admin_wallpaper_ranking(p_days int default 30, p_limit int default 300)
returns table (wallpaper_id uuid, slug text, title text, category text,
               likes_week bigint, likes_month bigint, likes_all bigint, downloads bigint)
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  d int := greatest(1, least(coalesce(p_days, 30), 400));
begin
  if not is_admin() then raise exception 'admin only' using errcode = '42501'; end if;
  return query
  select w.id, w.slug::text, w.title::text, cat.slug::text,
         l.week::bigint, l.month::bigint, l."all"::bigint,
         coalesce(dl.n, 0)::bigint
  from wallpapers w
  join wallpaper_likes l on l.wallpaper_id = w.id
  left join categories cat on cat.id = w.category_id
  left join (
    select x.wallpaper_id, count(*) as n
    from downloads x
    where x.created_at >= now() - make_interval(days => d)
    group by x.wallpaper_id
  ) dl on dl.wallpaper_id = w.id
  where w.status = 'published'
  order by coalesce(dl.n, 0) desc, l.month desc, w.id
  limit least(greatest(coalesce(p_limit, 300), 1), 500);
end $$;

revoke execute on function admin_wallpaper_ranking(int, int) from public, anon;
grant  execute on function admin_wallpaper_ranking(int, int) to authenticated;
