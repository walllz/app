-- Wallzz · migration 002: paged reads and sitemap source for the static pages.
-- Run once after schema.sql (SQL Editor). Safe to re-run.
-- Each function returns exactly one entity shape, so the app, the builder and the
-- sitemap all read the same contract. Writes stay in the admin (RLS unchanged).

create index if not exists wallpapers_published_created_idx
  on wallpapers (created_at desc) where status = 'published';

-- One wallpaper by slug (detail page, deep links). Same item shape as catalog_json().wallpapers.
create or replace function wallpaper_by_slug(p_slug text) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'uid', w.id, 'id', w.slug, 'slug', w.slug, 'title', w.title, 'type', w.type,
    'category', cat.slug,
    'categories', coalesce((select jsonb_agg(c2.slug order by (c2.id = w.category_id) desc, wc.position)
                            from wallpaper_categories wc join categories c2 on c2.id = wc.category_id
                            where wc.wallpaper_id = w.id), '[]'::jsonb),
    'author', (select a.slug from authors a where a.id = w.author_id),
    'tags', w.tags, 'added', w.created_at,
    'likes', jsonb_build_object('week', l.week, 'month', l.month, 'all', l."all"),
    'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = w.id), '{}'::jsonb)
  )
  from wallpapers w
  left join categories cat on cat.id = w.category_id
  join wallpaper_likes l on l.wallpaper_id = w.id
  where w.slug = p_slug and w.status = 'published';
$$;
grant execute on function wallpaper_by_slug(text) to anon, authenticated;

-- One page of wallpapers, optionally filtered by category (primary or extra category).
-- Most liked first. Limit is capped at 100 so a single call stays small on weak networks.
create or replace function wallpaper_page(p_category text default null, p_limit int default 48, p_offset int default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(s.item order by s.rn), '[]'::jsonb)
  from (
    select
      jsonb_build_object(
        'uid', w.id, 'id', w.slug, 'slug', w.slug, 'title', w.title, 'type', w.type,
        'category', cat.slug,
        'author', (select a.slug from authors a where a.id = w.author_id),
        'added', w.created_at,
        'likes', jsonb_build_object('all', l."all"),
        'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = w.id), '{}'::jsonb)
      ) as item,
      row_number() over (order by l."all" desc, w.created_at desc) as rn
    from wallpapers w
    left join categories cat on cat.id = w.category_id
    join wallpaper_likes l on l.wallpaper_id = w.id
    where w.status = 'published'
      and (p_category is null
           or cat.slug = p_category
           or exists (select 1 from wallpaper_categories wc join categories c2 on c2.id = wc.category_id
                      where wc.wallpaper_id = w.id and c2.slug = p_category))
    order by l."all" desc, w.created_at desc
    limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  ) s;
$$;
grant execute on function wallpaper_page(text, int, int) to anon, authenticated;

-- Slugs and dates of every published wallpaper: the source for sitemap.xml and search/index.json.
create or replace function sitemap_entries() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('slug', w.slug, 'added', w.created_at) order by w.created_at desc), '[]'::jsonb)
  from wallpapers w where w.status = 'published';
$$;
grant execute on function sitemap_entries() to anon, authenticated;
