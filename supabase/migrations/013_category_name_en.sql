-- 013_category_name_en.sql (v1.9.105)
-- English category names edited in the admin (categories.name_en). catalog_json() now returns nameEn for each category.
-- Run once in the Supabase SQL editor. Safe to re-run.

alter table categories add column if not exists name_en text not null default '';

create or replace function catalog_json() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'version', 2,
    'updated', now(),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',name,'nameEn',name_en,'h1',h1,'h2',h2,'cover',(select w2.slug from wallpapers w2 where w2.id = categories.cover_wallpaper_id and w2.status = 'published')) order by sort, name) from categories), '[]'::jsonb),
    'authors',    coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',name,'verified',verified,'avatar',avatar_url) order by name) from authors), '[]'::jsonb),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'uid', c.id, 'slug', c.slug, 'title', c.title, 'emoji', c.emoji, 'color', c.color,
        'author', (select a.slug from authors a where a.id = c.author_id),
        'categories', coalesce((select jsonb_agg(cat.slug) from collection_categories cc join categories cat on cat.id = cc.category_id where cc.collection_id = c.id), '[]'::jsonb),
        'wallIds', (select jsonb_agg(w.slug order by cw.position) from collection_wallpapers cw join wallpapers w on w.id = cw.wallpaper_id and w.status = 'published' where cw.collection_id = c.id)
      ) order by c.sort, c.created_at) from collections c), '[]'::jsonb),
    'wallpapers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'uid', w.id, 'id', w.slug, 'slug', w.slug, 'title', w.title, 'type', w.type,
        'category', cat.slug,
        'categories', coalesce((select jsonb_agg(c2.slug order by (c2.id = w.category_id) desc, wc.position) from wallpaper_categories wc join categories c2 on c2.id = wc.category_id where wc.wallpaper_id = w.id), '[]'::jsonb),
        'author', (select a.slug from authors a where a.id = w.author_id),
        'tags', w.tags, 'added', w.created_at,
        'likes', jsonb_build_object('week', l.week, 'month', l.month, 'all', l."all"),
        'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = w.id), '{}'::jsonb)
      ) order by w.created_at desc)
      from wallpapers w
      left join categories cat on cat.id = w.category_id
      join wallpaper_likes l on l.wallpaper_id = w.id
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
