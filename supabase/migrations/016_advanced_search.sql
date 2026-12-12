-- v1.9.140: searchable catalog with Persian/Arabic normalization and bounded result pages.
-- The generated vector keeps title + tags indexed; category and author names are
-- added to the query document at read time because they live in related tables.

create or replace function wallzz_search_normalize(p_text text)
returns text
language sql
immutable
parallel safe
as $$
  select regexp_replace(
    regexp_replace(
      translate(translate(lower(coalesce(p_text, '')),
        'يك٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹ـ',
        'یک01234567890123456789'), 'ىأإآٱة', 'یااااه'),
      '[‌‎‏﻿]', ' ', 'g'
    ),
    '[ًٌٍَُِّْٰٕ۪ۭٓٔۖۗۘۙۚۛۜ۟۠ۢۤۧۨ۫۬]', '', 'g'
  );
$$;

alter table wallpapers
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('simple', wallzz_search_normalize(coalesce(title, ''))), 'A') ||
    setweight(to_tsvector('simple', wallzz_search_normalize(array_to_string(coalesce(tags, '{}'::text[]), ' '))), 'B')
  ) stored;

create index if not exists wallpapers_search_vector_idx
  on wallpapers using gin (search_vector) where status = 'published';

create or replace function wallpaper_search(
  p_query text default '',
  p_type text default 'all',
  p_category text default null,
  p_author text default null,
  p_sort text default 'relevance',
  p_limit int default 48,
  p_offset int default 0
)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with params as (
    select
      left(wallzz_search_normalize(coalesce(p_query, '')), 160) as q,
      plainto_tsquery('simple', left(wallzz_search_normalize(coalesce(p_query, '')), 160)) as qts,
      case when p_type in ('img','video','24h','dual','battery') then p_type else 'all' end as type_filter,
      case when p_category ~ '^[A-Za-z0-9_-]{1,80}$' then p_category else null end as category_filter,
      left(coalesce(p_author, ''), 120) as author_filter,
      case when p_sort in ('popular','recent') then p_sort else 'relevance' end as sort_mode,
      least(greatest(coalesce(p_limit, 48), 1), 48) as page_limit,
      least(greatest(coalesce(p_offset, 0), 0), 100000) as page_offset
  ), base as (
    select
      w.id,
      w.slug,
      w.title,
      w.type,
      cat.slug as category_slug,
      coalesce(a.slug, '') as author_slug,
      coalesce(a.name, '') as author_name,
      coalesce(w.tags, '{}'::text[]) as tags,
      w.created_at,
      l.week,
      l.month,
      l."all" as likes_all,
      w.search_vector,
      coalesce((
        select string_agg(concat_ws(' ', c2.name, nullif(c2.name_en, '')), ' ' order by (c2.id = w.category_id) desc, wc.position)
        from wallpaper_categories wc
        join categories c2 on c2.id = wc.category_id
        where wc.wallpaper_id = w.id
      ), coalesce(concat_ws(' ', cat.name, nullif(cat.name_en, '')), '')) as category_names,
      coalesce((
        select jsonb_agg(c2.slug order by (c2.id = w.category_id) desc, wc.position)
        from wallpaper_categories wc
        join categories c2 on c2.id = wc.category_id
        where wc.wallpaper_id = w.id
      ), '[]'::jsonb) as category_slugs
    from wallpapers w
    left join categories cat on cat.id = w.category_id
    left join authors a on a.id = w.author_id
    join wallpaper_likes l on l.wallpaper_id = w.id
    where w.status = 'published'
  ), searchable as (
    select
      b.*,
      b.search_vector || to_tsvector('simple', wallzz_search_normalize(b.author_name || ' ' || b.author_slug || ' ' || b.category_names)) as full_vector,
      wallzz_search_normalize(b.title || ' ' || array_to_string(b.tags, ' ') || ' ' || b.author_name || ' ' || b.author_slug || ' ' || b.category_names) as search_text
    from base b
  ), matched as (
    select s.*, greatest(
      ts_rank(s.full_vector, p.qts) * 100,
      case when p.q <> '' and position(p.q in s.search_text) > 0 then 60 else 0 end
    ) + case when p.q <> '' and wallzz_search_normalize(s.title) = p.q then 1000
             when p.q <> '' and left(wallzz_search_normalize(s.title), length(p.q)) = p.q then 300
             else 0 end as relevance
    from searchable s cross join params p
    where
      (p.q = '' or s.search_vector @@ p.qts or s.full_vector @@ p.qts or position(p.q in s.search_text) > 0)
      and (p.category_filter is null or s.category_slug = p.category_filter or exists (
        select 1 from jsonb_array_elements_text(s.category_slugs) as category_item(slug) where category_item.slug = p.category_filter
      ))
      and (p.author_filter = '' or s.author_slug = p.author_filter or s.author_name = p.author_filter)
  ), counts as (
    select
      count(*) as all_count,
      count(*) filter (where type = 'img') as img_count,
      count(*) filter (where type = 'video') as video_count,
      count(*) filter (where type = 'battery') as battery_count,
      count(*) filter (where type = 'dual') as dual_count,
      count(*) filter (where type = '24h') as day_count
    from matched
  ), selected as (
    select m.*
    from matched m cross join params p
    where p.type_filter = 'all' or m.type = p.type_filter
  ), numbered as (
    select s.*,
      row_number() over (
        order by
          case when p.sort_mode = 'recent' then created_at end desc nulls last,
          case when p.sort_mode = 'popular' then week end desc nulls last,
          case when p.sort_mode = 'relevance' then relevance end desc nulls last,
          week desc, created_at desc, id desc
      ) as rn
    from selected s cross join params p
  ), page as (
    select coalesce(jsonb_agg(jsonb_build_object(
      'uid', n.id,
      'id', n.slug,
      'slug', n.slug,
      'title', n.title,
      'type', n.type,
      'category', n.category_slug,
      'categories', n.category_slugs,
      'author', n.author_slug,
      'tags', to_jsonb(n.tags),
      'added', n.created_at,
      'likes', jsonb_build_object('week', n.week, 'month', n.month, 'all', n.likes_all),
      'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = n.id), '{}'::jsonb)
    ) order by n.rn), '[]'::jsonb) as rows
    from numbered n cross join params p
    where n.rn > p.page_offset and n.rn <= p.page_offset + p.page_limit
  ), result_count as (
    select count(*) as total from selected
  )
  select jsonb_build_object(
    'total', (select total from result_count),
    'counts', jsonb_build_object(
      'all', all_count,
      'img', img_count,
      'video', video_count,
      'battery', battery_count,
      'dual', dual_count,
      '24h', day_count
    ),
    'rows', (select rows from page)
  )
  from counts;
$$;

revoke all on function wallpaper_search(text, text, text, text, text, int, int) from public;
grant execute on function wallpaper_search(text, text, text, text, text, int, int) to anon, authenticated;
