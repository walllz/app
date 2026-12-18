-- 027: English name of a collection (collections.name_en), edited in the admin (v2.54.1).
-- catalog_light() returns it as "titleEn" for each collection (everything else the same as 025).
-- Without this migration Publish still works: the English name is saved in a separate step that only warns.
-- Safe to re-run. Run after 026.

alter table collections add column if not exists name_en text not null default '';
alter table collections drop constraint if exists chk_col_name_en;
alter table collections add constraint chk_col_name_en check (char_length(name_en) <= 120);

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
        'uid', c.id, 'slug', c.slug, 'title', c.title, 'titleEn', c.name_en, 'emoji', c.emoji, 'color', c.color,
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
    'appUrl', coalesce((select value #>> '{}' from app_settings where key = 'app_url'), ''),
    'colour', coalesce((select value from app_settings where key = 'colour'), '{"on": true}'::jsonb),
    'notif',  coalesce((select value from app_settings where key = 'notif'),  '{"on": true}'::jsonb)
  );
$$;

grant execute on function catalog_light() to anon, authenticated;
