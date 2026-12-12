-- Wallzz v1.9.137: metadata-first catalog + complete page records.
-- Safe to re-run. Apply after the existing catalog / paging migrations.

-- The public popularity view aggregates recent favorites for every published
-- wallpaper. This index makes the wallpaper->favorites join and date windows cheaper.
create index if not exists favorites_wallpaper_created_idx
  on favorites (wallpaper_id, created_at desc);
-- The frontend first fetches catalog_meta_json() and one wallpaper_page(),
-- then requests further pages as the user browses.

create or replace function catalog_meta_json() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'version', 2,
    'updated', now(),
    'wallpaperCount', (select count(*) from wallpapers w where w.status = 'published'),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', c.slug, 'name', c.name, 'nameEn', c.name_en,
        'h1', c.h1, 'h2', c.h2,
        'cover', (select w2.slug from wallpapers w2 where w2.id = c.cover_wallpaper_id and w2.status = 'published'),
        'wallpaperCount', (
          select count(distinct w.id)
          from wallpapers w
          left join wallpaper_categories wc on wc.wallpaper_id = w.id
          where w.status = 'published'
            and (w.category_id = c.id or wc.category_id = c.id)
        )
      ) order by c.sort, c.name) from categories c), '[]'::jsonb),
    'authors', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', a.slug, 'name', a.name, 'verified', a.verified, 'avatar', a.avatar_url
      ) order by a.name) from authors a
      where exists (select 1 from wallpapers w where w.author_id = a.id and w.status = 'published')
         or exists (select 1 from collections c where c.author_id = a.id)
    ), '[]'::jsonb),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object(
        'uid', c.id, 'slug', c.slug, 'title', c.title, 'emoji', c.emoji, 'color', c.color,
        'author', (select a.slug from authors a where a.id = c.author_id),
        'categories', coalesce((
          select jsonb_agg(cat.slug)
          from collection_categories cc
          join categories cat on cat.id = cc.category_id
          where cc.collection_id = c.id
        ), '[]'::jsonb),
        'wallIds', (
          select jsonb_agg(w.slug order by cw.position)
          from collection_wallpapers cw
          join wallpapers w on w.id = cw.wallpaper_id and w.status = 'published'
          where cw.collection_id = c.id
        )
      ) order by c.sort, c.created_at) from collections c
    ), '[]'::jsonb),
    'notifications', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', n.id, 'title', n.title, 'body', n.body, 'type', n.type,
        'link', jsonb_build_object('k', n.link_kind, 'v', n.link_value),
        'aud', n.audience, 'date', n.show_from, 'exp', n.hide_after, 'sys', n.system
      ) order by n.show_from desc)
      from notifications n where n.hide_after is null or n.hide_after > now()
    ), '[]'::jsonb),
    'plans', coalesce((select value from app_settings where key = 'plans'), '[]'::jsonb),
    'ads', coalesce((select value from app_settings where key = 'ads'), '{}'::jsonb),
    'appUrl', coalesce((select value #>> '{}' from app_settings where key = 'app_url'), '')
  );
$$;
grant execute on function catalog_meta_json() to anon, authenticated;

-- Keep the page contract identical to catalog_json().wallpapers so the existing
-- frontend mapper, viewer, search index and user-library features can reuse it.
-- Weekly-like ordering keeps the first page aligned with the existing home feed;
-- timestamp/id tie-breakers make ordering deterministic for a fixed snapshot.
create or replace function wallpaper_page(p_category text default null, p_limit int default 48, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(s.item order by s.rn), '[]'::jsonb)
  from (
    select
      jsonb_build_object(
        'uid', w.id,
        'id', w.slug,
        'slug', w.slug,
        'title', w.title,
        'type', w.type,
        'category', cat.slug,
        'categories', coalesce((
          select jsonb_agg(c2.slug order by (c2.id = w.category_id) desc, wc.position)
          from wallpaper_categories wc
          join categories c2 on c2.id = wc.category_id
          where wc.wallpaper_id = w.id
        ), '[]'::jsonb),
        'author', (select a.slug from authors a where a.id = w.author_id),
        'tags', coalesce(to_jsonb(w.tags), '[]'::jsonb),
        'added', w.created_at,
        'likes', jsonb_build_object('week', l.week, 'month', l.month, 'all', l."all"),
        'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = w.id), '{}'::jsonb)
      ) as item,
      row_number() over (order by l.week desc, w.created_at desc, w.id desc) as rn
    from wallpapers w
    left join categories cat on cat.id = w.category_id
    join wallpaper_likes l on l.wallpaper_id = w.id
    where w.status = 'published'
      and (p_category is null
           or left(p_category, 80) = cat.slug
           or exists (
             select 1
             from wallpaper_categories wc
             join categories c2 on c2.id = wc.category_id
             where wc.wallpaper_id = w.id and c2.slug = left(p_category, 80)
           ))
    order by l.week desc, w.created_at desc, w.id desc
    limit least(greatest(coalesce(p_limit, 48), 1), 100)
    offset least(greatest(coalesce(p_offset, 0), 0), 100000)
  ) s;
$$;
grant execute on function wallpaper_page(text, int, int) to anon, authenticated;
