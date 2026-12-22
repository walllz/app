-- 032: real popularity = favourites (x5) + downloads (x3) + views of the enlarged wallpaper (x1), per time window.
-- Adds anonymous per-wallpaper daily counters, track_wallpaper() (one count per address, wallpaper and kind per day),
-- the internal view wallpaper_popularity, and a "pop" key in catalog_json() and wallpaper_feed(). Safe to re-run. Run after 031.

create table if not exists wallpaper_stats_daily (
  wallpaper_id uuid not null references wallpapers(id) on delete cascade,
  day          date not null default current_date,
  views        int  not null default 0 check (views >= 0),
  downloads    int  not null default 0 check (downloads >= 0),
  primary key (wallpaper_id, day)
);
alter table wallpaper_stats_daily enable row level security;
revoke all on wallpaper_stats_daily from anon, authenticated;

-- keep the download history that signed-in users already have (only on the first run, while the table is empty)
insert into wallpaper_stats_daily (wallpaper_id, day, downloads)
select d.wallpaper_id, d.created_at::date, count(distinct coalesce(d.user_id::text, d.id::text))::int
from downloads d
where not exists (select 1 from wallpaper_stats_daily)
group by 1, 2
on conflict do nothing;

create or replace function track_wallpaper(p_slug text, p_kind text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare wid uuid; who text := md5(coalesce(client_ip(), '?'));
begin
  if p_kind not in ('view', 'download') then raise exception 'bad kind' using errcode = '22023'; end if;
  select id into wid from wallpapers where slug = p_slug and status = 'published';
  if wid is null then return; end if;
  if not rl_trusted() then
    perform rl_hit('wp-ip', who, 600, 3600);
    begin
      perform rl_hit('wp-once', who || ':' || p_kind || ':' || wid, 1, 86400);
    exception when sqlstate 'PT429' then return;   -- already counted today
    end;
  end if;
  insert into wallpaper_stats_daily as s (wallpaper_id, day, views, downloads)
  values (wid, current_date, (p_kind = 'view')::int, (p_kind = 'download')::int)
  on conflict (wallpaper_id, day) do update
    set views = s.views + excluded.views, downloads = s.downloads + excluded.downloads;
end $$;
revoke execute on function track_wallpaper(text, text) from public;
grant execute on function track_wallpaper(text, text) to anon, authenticated;

create or replace view wallpaper_popularity as
with f as (
  select wallpaper_id,
         count(*) filter (where created_at >= now() - interval '7 days')  as w,
         count(*) filter (where created_at >= now() - interval '30 days') as m,
         count(*) as a
  from favorites group by wallpaper_id
), s as (
  select wallpaper_id,
         coalesce(sum(views)     filter (where day > current_date - 7), 0)  as vw,
         coalesce(sum(views)     filter (where day > current_date - 30), 0) as vm,
         sum(views) as va,
         coalesce(sum(downloads) filter (where day > current_date - 7), 0)  as dw,
         coalesce(sum(downloads) filter (where day > current_date - 30), 0) as dm,
         sum(downloads) as da
  from wallpaper_stats_daily group by wallpaper_id
)
select w.id as wallpaper_id,
       5 * coalesce(f.w, 0) + 3 * coalesce(s.dw, 0) + coalesce(s.vw, 0) as week,
       5 * coalesce(f.m, 0) + 3 * coalesce(s.dm, 0) + coalesce(s.vm, 0) as month,
       5 * coalesce(f.a, 0) + 3 * coalesce(s.da, 0) + coalesce(s.va, 0) as "all",
       coalesce(s.da, 0) as downloads
from wallpapers w
left join f on f.wallpaper_id = w.id
left join s on s.wallpaper_id = w.id;
revoke all on wallpaper_popularity from anon, authenticated;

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
        'pop', jsonb_build_object('week', pp.week, 'month', pp.month, 'all', pp."all", 'dl', pp.downloads),
        'media', coalesce(wm.media, '{}'::jsonb)
      ) order by w.created_at desc)
      from wallpapers w
      left join categories cat on cat.id = w.category_id
      left join authors a on a.id = w.author_id
      join wallpaper_likes l on l.wallpaper_id = w.id
      join wallpaper_popularity pp on pp.wallpaper_id = w.id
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
    select w.id, w.slug, w.title, w.type, w.category_id, w.author_id, w.tags, w.dominant_color, w.created_at, l.week, l.month, l."all", pp.week as pw, pp.month as pm, pp."all" as pa, pp.downloads as pd
    from wallpapers w
    join wallpaper_likes l on l.wallpaper_id = w.id
    join wallpaper_popularity pp on pp.wallpaper_id = w.id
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
      'pop', jsonb_build_object('week', p.pw, 'month', p.pm, 'all', p.pa, 'dl', p.pd),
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
