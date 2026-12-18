-- 028: real download numbers for the app (app 1.9.235).
-- wallpaper_downloads: per wallpaper, downloads in the last 7 / 30 days and in total, counted from the downloads table.
-- Like wallpaper_likes it is internal: not readable through the API, only wallpaper_feed() reads it.
-- wallpaper_feed() (everything else the same as 018) now returns it as "dl" {week, month, all}.
-- Only signed-in downloads are recorded in the downloads table, so these numbers count signed-in users.
-- Safe to re-run. Run after 027.

create or replace view wallpaper_downloads as
select w.id as wallpaper_id,
       count(x.*) filter (where x.created_at >= now() - interval '7 days')  as week,
       count(x.*) filter (where x.created_at >= now() - interval '30 days') as month,
       count(x.*)                                                           as "all"
from wallpapers w left join downloads x on x.wallpaper_id = w.id
group by w.id;
revoke all on wallpaper_downloads from anon, authenticated;

create or replace function wallpaper_feed(p_offset int default 0, p_limit int default 24)
returns jsonb language sql stable security definer set search_path = public as $$
  with page as (
    select w.id, w.slug, w.title, w.type, w.category_id, w.author_id, w.tags, w.dominant_color, w.created_at, l.week, l.month, l."all",
           d.week as dl_week, d.month as dl_month, d."all" as dl_all
    from wallpapers w
    join wallpaper_likes l on l.wallpaper_id = w.id
    left join wallpaper_downloads d on d.wallpaper_id = w.id
    where w.status = 'published'
    order by w.created_at desc, w.id desc
    limit least(greatest(coalesce(p_limit, 24), 1), 100) offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'uid', p.id, 'id', p.slug, 'slug', p.slug, 'title', p.title, 'type', p.type,
      'category', cat.slug,
      'categories', coalesce(wc.slugs, '[]'::jsonb),
      'author', a.slug,
      'tags', p.tags, 'added', p.created_at, 'dom', p.dominant_color,
      'likes', jsonb_build_object('week', p.week, 'month', p.month, 'all', p."all"),
      'dl', jsonb_build_object('week', coalesce(p.dl_week, 0), 'month', coalesce(p.dl_month, 0), 'all', coalesce(p.dl_all, 0)),
      'media', coalesce(wm.media, '{}'::jsonb)
    ) order by p.created_at desc, p.id desc), '[]'::jsonb)
  from page p
  left join categories cat on cat.id = p.category_id
  left join authors a on a.id = p.author_id
  left join lateral (
    select jsonb_agg(c2.slug order by (c2.id = p.category_id) desc, wcx.position) as slugs
    from wallpaper_categories wcx join categories c2 on c2.id = wcx.category_id
    where wcx.wallpaper_id = p.id
  ) wc on true
  left join lateral (
    select jsonb_object_agg(m.role, m.url) as media from wallpaper_media m where m.wallpaper_id = p.id
  ) wm on true;
$$;
grant execute on function wallpaper_feed(int, int) to anon, authenticated;
