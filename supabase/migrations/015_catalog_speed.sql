-- 015: faster catalog_json() (same output, same keys and order).
-- Why: the old function ran correlated sub-selects once per wallpaper and per collection
-- (categories, media, author, collection walls). With every wallpaper, each call did
-- hundreds of small lookups. This version builds each piece once with joins and
-- group-by, and adds the indexes those joins use. Safe to re-run.

create index if not exists wallpapers_status_created_idx on wallpapers (status, created_at desc);
create index if not exists wallpapers_author_idx on wallpapers (author_id);
create index if not exists wallpaper_media_wp_idx on wallpaper_media (wallpaper_id);
create index if not exists wallpaper_categories_wp_idx on wallpaper_categories (wallpaper_id, position);
create index if not exists collection_wallpapers_c_idx on collection_wallpapers (collection_id, position);
create index if not exists collection_categories_c_idx on collection_categories (collection_id);
-- the likes view counts favorites per wallpaper and per time window; this index lets it read only the rows it needs
create index if not exists favorites_wp_created_idx on favorites (wallpaper_id, created_at);

create or replace function catalog_json() returns jsonb
language sql stable security definer set search_path = public as $$
  with
  wall_cats as (
    select wc.wallpaper_id,
           jsonb_agg(c2.slug order by (c2.id = w.category_id) desc, wc.position) as slugs
    from wallpaper_categories wc
    join wallpapers w on w.id = wc.wallpaper_id
    join categories c2 on c2.id = wc.category_id
    group by wc.wallpaper_id
  ),
  wall_media as (
    select m.wallpaper_id, jsonb_object_agg(m.role, m.url) as media
    from wallpaper_media m
    group by m.wallpaper_id
  ),
  col_cats as (
    select cc.collection_id, jsonb_agg(cat.slug) as slugs
    from collection_categories cc
    join categories cat on cat.id = cc.category_id
    group by cc.collection_id
  ),
  col_walls as (
    select cw.collection_id, jsonb_agg(w.slug order by cw.position) as slugs
    from collection_wallpapers cw
    join wallpapers w on w.id = cw.wallpaper_id and w.status = 'published'
    group by cw.collection_id
  )
  select jsonb_build_object(
    'version', 2,
    'updated', now(),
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
        'categories', coalesce(cc.slugs, '[]'::jsonb),
        'wallIds', cw.slugs
      ) order by c.sort, c.created_at)
      from collections c
      left join authors a on a.id = c.author_id
      left join col_cats cc on cc.collection_id = c.id
      left join col_walls cw on cw.collection_id = c.id), '[]'::jsonb),
    'wallpapers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'uid', w.id, 'id', w.slug, 'slug', w.slug, 'title', w.title, 'type', w.type,
        'category', cat.slug,
        'categories', coalesce(wc.slugs, '[]'::jsonb),
        'author', a.slug,
        'tags', w.tags, 'added', w.created_at,
        'likes', jsonb_build_object('week', l.week, 'month', l.month, 'all', l."all"),
        'media', coalesce(wm.media, '{}'::jsonb)
      ) order by w.created_at desc)
      from wallpapers w
      left join categories cat on cat.id = w.category_id
      left join authors a on a.id = w.author_id
      join wallpaper_likes l on l.wallpaper_id = w.id
      left join wall_cats wc on wc.wallpaper_id = w.id
      left join wall_media wm on wm.wallpaper_id = w.id
      where w.status = 'published'), '[]'::jsonb),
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
grant execute on function catalog_json() to anon, authenticated;
