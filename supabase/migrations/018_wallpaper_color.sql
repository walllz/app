-- 018: dominant colour per wallpaper (filter by colour and colour collections in the app).
-- The admin measures the colour of each wallpaper's image when it is published (services/color.js) and stores it as
-- #rrggbb. Wallpapers published before this migration get a colour the next time the admin publishes (a few seconds each).
-- Adds wallpapers.dominant_color and re-creates catalog_json() and wallpaper_feed() with one more key, "dom"
-- (same keys and order as before otherwise). Safe to re-run. Run after 017.

alter table wallpapers add column if not exists dominant_color text;
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'wallpapers_dominant_color_hex') then
    alter table wallpapers add constraint wallpapers_dominant_color_hex
      check (dominant_color is null or dominant_color ~ '^#[0-9a-f]{6}$');
  end if;
end $$;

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
        'tags', w.tags, 'added', w.created_at, 'dom', w.dominant_color,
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

create or replace function wallpaper_feed(p_offset int default 0, p_limit int default 24)
returns jsonb language sql stable security definer set search_path = public as $$
  with page as (
    select w.id, w.slug, w.title, w.type, w.category_id, w.author_id, w.tags, w.dominant_color, w.created_at, l.week, l.month, l."all"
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
      'tags', p.tags, 'added', p.created_at, 'dom', p.dominant_color,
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
