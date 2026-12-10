-- Wallzz · migration 007: input validation in the database (security step 5).
-- Run once after 004-006 (SQL Editor). Safe to re-run.
--
-- SQL injection: PostgREST sends every value as a bound parameter and every function here is static SQL
-- (no EXECUTE, no string-built queries), so values cannot change the statement. What was missing is the second half:
-- nothing limited WHAT a client may store, so a script with the public key could write megabytes of text, javascript:
-- links or "<script>" colors into rows other people's browsers later read. These CHECK constraints are the server-side
-- limit; the browser's own checks are only a convenience.
--
-- Constraints are added NOT VALID (enforced for every new or changed row) and then validated. Old rows that break a rule
-- do not stop the migration: you get a NOTICE and the constraint stays NOT VALID until you fix those rows
-- (see supabase/checks/input-audit.sql, block C).

do $$
declare r record; slug text := '^[A-Za-z0-9_-]{1,80}$';
begin
  for r in select * from (values
    -- table, constraint, expression
    ('categories',    'chk_cat_slug',   $e$ slug ~ '^[A-Za-z0-9_-]{1,80}$' $e$),
    ('categories',    'chk_cat_name',   $e$ char_length(name) between 1 and 80 $e$),
    ('authors',       'chk_auth_slug',  $e$ slug ~ '^[A-Za-z0-9_-]{1,80}$' $e$),
    ('authors',       'chk_auth_name',  $e$ char_length(name) between 1 and 80 $e$),
    ('authors',       'chk_auth_avatar',$e$ avatar_url is null or (char_length(avatar_url) <= 300000 and avatar_url ~ '^(https://[^[:space:]]+|data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)$') $e$),
    ('collections',   'chk_col_slug',   $e$ slug ~ '^[A-Za-z0-9_-]{1,80}$' $e$),
    ('collections',   'chk_col_title',  $e$ char_length(title) between 1 and 120 $e$),
    ('collections',   'chk_col_emoji',  $e$ char_length(emoji) <= 16 $e$),
    ('collections',   'chk_col_color',  $e$ color ~ '^#[0-9A-Fa-f]{3,8}$' $e$),
    ('wallpapers',    'chk_wall_slug',  $e$ slug ~ '^[A-Za-z0-9_-]{1,80}$' $e$),
    ('wallpapers',    'chk_wall_title', $e$ char_length(title) <= 200 $e$),
    ('wallpapers',    'chk_wall_tags',  $e$ cardinality(tags) <= 30 and char_length(array_to_string(tags, ',')) <= 1000 $e$),
    ('wallpapers',    'chk_wall_likes', $e$ likes_all between 0 and 1000000000 $e$),
    ('wallpaper_media','chk_media_url', $e$ char_length(url) <= 1000 and url ~ '^https://[^[:space:]]+$' $e$),
    ('wallpaper_media','chk_media_mime',$e$ mime is null or mime in ('image/jpeg','image/png','image/webp','video/mp4','video/webm') $e$),
    ('wallpaper_media','chk_media_dims',$e$ coalesce(width, 0) >= 0 and coalesce(height, 0) >= 0 and coalesce(bytes, 0) >= 0 $e$),
    ('notifications', 'chk_notif_id',   $e$ id ~ '^[A-Za-z0-9_-]{1,64}$' $e$),
    ('notifications', 'chk_notif_text', $e$ char_length(title) <= 200 and char_length(body) <= 1000 $e$),
    ('notifications', 'chk_notif_link', $e$ char_length(link_value) <= 500 and (link_kind <> 'url' or link_value ~ '^https://[^[:space:]]+$') $e$),
    ('app_settings',  'chk_set_key',    $e$ key ~ '^[a-z0-9_]{1,40}$' $e$),
    ('app_settings',  'chk_set_size',   $e$ octet_length(value::text) <= 300000 $e$),
    ('profiles',      'chk_prof_name',  $e$ char_length(name) <= 80 $e$),
    ('profiles',      'chk_prof_email', $e$ char_length(email) <= 254 $e$),
    ('profiles',      'chk_prof_phone', $e$ char_length(phone) <= 32 $e$),
    ('profiles',      'chk_prof_birth', $e$ birth between date '1900-01-01' and date '2100-01-01' $e$),
    ('profiles',      'chk_prof_avatar',$e$ avatar_url is null or (char_length(avatar_url) <= 300000 and avatar_url ~ '^(https://[^[:space:]]+|data:image/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)$') $e$),
    ('user_settings', 'chk_uset_shape', $e$ jsonb_typeof(data) = 'object' $e$),
    ('user_settings', 'chk_uset_size',  $e$ octet_length(data::text) <= 100000 $e$),
    ('reports',       'chk_rep_ref',    $e$ char_length(ref) between 1 and 200 $e$),
    ('reports',       'chk_rep_reason', $e$ reason is null or char_length(reason) <= 500 $e$),
    ('subscriptions', 'chk_sub_dates',  $e$ ends_at is null or ends_at >= started_at $e$)
  ) as t(tbl, cname, expr)
  loop
    if to_regclass('public.' || r.tbl) is null then continue; end if;
    execute format('alter table public.%I drop constraint if exists %I', r.tbl, r.cname);
    execute format('alter table public.%I add constraint %I check (%s) not valid', r.tbl, r.cname, r.expr);
    begin
      execute format('alter table public.%I validate constraint %I', r.tbl, r.cname);
    exception when check_violation then
      raise notice 'Existing rows of public.% break %: new rows are checked, old rows are not. Find them with supabase/checks/input-audit.sql (block C).', r.tbl, r.cname;
    end;
  end loop;
end $$;

-- wallpaper_page: the offset was unbounded (a huge offset makes the database scan for nothing)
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
           or left(p_category, 80) = cat.slug
           or exists (select 1 from wallpaper_categories wc join categories c2 on c2.id = wc.category_id
                      where wc.wallpaper_id = w.id and c2.slug = left(p_category, 80)))
    order by l."all" desc, w.created_at desc
    limit least(greatest(coalesce(p_limit, 48), 1), 100) offset least(greatest(coalesce(p_offset, 0), 0), 100000)
  ) s;
$$;
grant execute on function wallpaper_page(text, int, int) to anon, authenticated;
