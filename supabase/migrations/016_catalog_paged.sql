-- 016: light startup catalog + paged wallpaper feed.
-- catalog_light()  : everything the app needs before the first screen, EXCEPT the wallpapers
--                    (categories, authors, collections, plans, ads, notifications, app url, wallCount).
-- wallpaper_feed() : wallpapers in the same order as catalog_json() (newest first), one page at a time.
-- catalog_json() is left unchanged: the static page builder and the REST layer still use it.
-- Safe to re-run. Run after 015.

create or replace function catalog_light() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'version', 3,
    'updated', now(),
    'wallCount', (select count(*) from wallpapers w where w.status = 'published'),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('slug',c.slug,'name',c.name,'nameEn',c.name_en,'h1',c.h1,'h2',c.h2,
             'cover',(select w2.slug from wallpapers w2 where w2.id = c.cover_wallpaper_id and w2.status = 'published'))
             order by c.sort, c.name)
      from categories c), '[]'::jsonb),
    'authors', coalesce((
      select jsonb_agg(jsonb_build_object('slug',a.slug,'name',a.name,'verified',a.verified,'avatar',a.avatar_url) order by a.name)
      from authors a), '[]'::jsonb),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'uid', c.id, 'slug', c.slug, 'title', c.title, 'emoji', c.emoji, 'color', c.color,
        'author', a.slug,
        'categories', coalesce((select jsonb_agg(cat.slug) from collection_categories cc join categories cat on cat.id = cc.category_id where cc.collection_id = c.id), '[]'::jsonb),
        'wallIds', (select jsonb_agg(w.slug order by cw.position) from collection_wallpapers cw join wallpapers w on w.id = cw.wallpaper_id and w.status = 'published' where cw.collection_id = c.id)
      ) order by c.sort, c.created_at)
      from collections c left join authors a on a.id = c.author_id), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'title', n.title, 'body', n.body, 'type', n.type,
        'link', jsonb_build_object('k', n.link_kind, 'v', n.link_value),
        'aud', n.audience, 'date', n.show_from, 'exp', n.hide_after, 'sys', n.system
      ) order by n.show_from desc)
      from notifications n where n.hide_after is null or n.hide_after > now()), '[]'::jsonb),
    'plans',  coalesce((select value from app_settings where key = 'plans'), '[]'::jsonb),
    'ads',    coalesce((select value from app_settings where key = 'ads'),   '{}'::jsonb),
    'appUrl', coalesce((select value #>> '{}' from app_settings where key = 'app_url'), '')
  );
$$;
grant execute on function catalog_light() to anon, authenticated;

-- One page of wallpapers in catalog order (newest first). p_limit is capped at 100.
create or replace function wallpaper_feed(p_offset int default 0, p_limit int default 24)
returns jsonb language sql stable security definer set search_path = public as $$
  with page as (
    select w.id, w.slug, w.title, w.type, w.category_id, w.author_id, w.tags, w.created_at, l.week, l.month, l."all"
    from wallpapers w
    join wallpaper_likes l on l.wallpaper_id = w.id
    where w.status = 'published'
    order by w.created_at desc, w.id desc
    limit least(greatest(coalesce(p_limit, 24), 1), 100) offset least(greatest(coalesce(p_offset, 0), 0), 1000000)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'uid', p.id, 'id', p.slug, 'slug', p.slug, 'title', p.title, 'type', p.type,
      'category', cat.slug,
      'categories', coalesce(wc.slugs, '[]'::jsonb),
      'author', a.slug,
      'tags', p.tags, 'added', p.created_at,
      'likes', jsonb_build_object('week', p.week, 'month', p.month, 'all', p."all"),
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
