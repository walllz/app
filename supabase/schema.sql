-- =====================================================================
-- Wallzz - Supabase schema v2  (safe to run more than once)
-- Run in: Supabase Dashboard > SQL Editor > New query > Run
-- Changes vs data/schema.sql (v1):
--   * FIXED privacy leak: v1 had "favorites_count_read using (true)" which let ANYONE read every user's favorites.
--     Likes are now counted by a view that is NOT exposed to the API; only catalog_json() reads it.
--   * NEW admins table + is_admin(): the admin panel signs in as a normal Supabase user and is allowed to write
--     (the service_role key must never be put in a browser).
--   * NEW collection_wallpapers (admin collections pick specific wallpapers), app_settings (plans/ads/app url),
--     profiles auto-created on sign-up, my_sync() for the user's own data, Storage bucket + policies.
--   * catalog_json() now also returns uid, wallIds, notifications, plans, ads, appUrl (what the app reads).
--   * Policies are re-runnable (drop if exists + create).
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- admins ----------
create table if not exists admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table admins enable row level security;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;

-- ---------- catalog ----------
create table if not exists categories (
  id   uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  h1   int  not null default 200,
  h2   int  not null default 260,
  sort int  not null default 0
);

create table if not exists authors (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  verified   boolean not null default false,
  avatar_url text
);

create table if not exists collections (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  title      text not null,
  emoji      text not null default '',
  color      text not null default '#4f7cff',
  author_id  uuid references authors(id) on delete set null,
  sort       int  not null default 0,
  created_at timestamptz not null default now()
);
create table if not exists collection_categories (
  collection_id uuid references collections(id) on delete cascade,
  category_id   uuid references categories(id)  on delete cascade,
  primary key (collection_id, category_id)
);

create table if not exists wallpapers (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  title       text not null default '',
  type        text not null check (type in ('img','video','24h','dual','battery')),
  category_id uuid references categories(id),   -- null = "unassigned" (still shown in the app under "Other")
  author_id   uuid references authors(id) on delete set null,
  tags        text[] not null default '{}',
  status      text not null default 'published' check (status in ('draft','published','hidden')),
  likes_all   int  not null default 0,
  created_at  timestamptz not null default now(),
  dominant_color text check (dominant_color is null or dominant_color ~ '^#[0-9a-f]{6}$')  -- v1.9.165: measured from the image (services/color.js)
);
alter table wallpapers alter column category_id drop not null;  -- for databases created with an older schema
create index if not exists wallpapers_cat_idx    on wallpapers (category_id) where status = 'published';
create index if not exists wallpapers_author_idx on wallpapers (author_id);

-- v2.10.0: several categories per wallpaper + a cover wallpaper per category
create table if not exists wallpaper_categories (   -- all categories of a wallpaper when it has more than one (the first is also wallpapers.category_id)
  wallpaper_id uuid references wallpapers(id) on delete cascade,
  category_id  uuid references categories(id) on delete cascade,
  position     int not null default 0,
  primary key (wallpaper_id, category_id)
);
create index if not exists wallpaper_categories_cat_idx on wallpaper_categories (category_id);
alter table categories add column if not exists cover_wallpaper_id uuid references wallpapers(id) on delete set null;
alter table categories add column if not exists name_en text not null default '';  -- v1.9.105: English category name (admin)

create table if not exists collection_wallpapers (
  collection_id uuid references collections(id) on delete cascade,
  wallpaper_id  uuid references wallpapers(id)  on delete cascade,
  position      int not null default 0,
  primary key (collection_id, wallpaper_id)
);

create table if not exists wallpaper_media (
  id           uuid primary key default gen_random_uuid(),
  wallpaper_id uuid not null references wallpapers(id) on delete cascade,
  role         text not null check (role in ('main','thumb','video','poster','day','night','lock','home','preview')),
  url          text not null,
  width int, height int, bytes bigint, mime text,
  unique (wallpaper_id, role)
);

create table if not exists app_settings (          -- plans / ads / app_url (public read, admin write)
  key   text primary key,
  value jsonb not null
);

create table if not exists notifications (
  id         text primary key,
  title      text not null default '',
  body       text not null default '',
  type       text not null default 'info'   check (type in ('info','update','promo','wallpaper','premium')),
  link_kind  text not null default 'none'   check (link_kind in ('none','wall','cat','premium','url')),
  link_value text not null default '',
  audience   text not null default 'all'    check (audience in ('all','free','premium')),
  show_from  timestamptz not null default now(),
  hide_after timestamptz,
  system     boolean not null default true
);

-- ---------- users ----------
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default 'کاربر والز',
  email      text,
  phone      text,
  birth      date,
  news       boolean not null default true,
  avatar_url text,
  created_at timestamptz not null default now()
);
alter table profiles add column if not exists avatar_url text;   -- for projects created with the first version

create table if not exists user_settings (        -- content preferences, auto-change options, theme, language, search history, read notifications
  user_id    uuid primary key references profiles(id) on delete cascade,
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists category_suggestions (  -- categories typed by users in "Content preferences"
  id         bigint generated always as identity primary key,
  user_id    uuid references profiles(id) on delete set null,
  text       text not null check (char_length(text) between 1 and 60),
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  user_id    uuid primary key references profiles(id) on delete cascade,
  plan       text not null check (plan in ('monthly','yearly','lifetime')),
  started_at timestamptz not null default now(),
  ends_at    timestamptz,
  auto_renew boolean not null default true
);

create table if not exists favorites (
  user_id      uuid references profiles(id)   on delete cascade,
  wallpaper_id uuid references wallpapers(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, wallpaper_id)
);

create table if not exists user_collections (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references profiles(id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 24),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);
create table if not exists user_collection_items (
  collection_id uuid references user_collections(id) on delete cascade,
  wallpaper_id  uuid references wallpapers(id)       on delete cascade,
  added_at      timestamptz not null default now(),
  primary key (collection_id, wallpaper_id)
);

create table if not exists saved_collections (
  user_id       uuid references profiles(id)    on delete cascade,
  collection_id uuid references collections(id) on delete cascade,
  primary key (user_id, collection_id)
);

create table if not exists downloads (
  id           bigint generated always as identity primary key,
  user_id      uuid references profiles(id) on delete set null,
  wallpaper_id uuid not null references wallpapers(id) on delete cascade,
  created_at   timestamptz not null default now()
);
create index if not exists downloads_user_idx on downloads (user_id);

create table if not exists reports (
  id         bigint generated always as identity primary key,
  user_id    uuid references profiles(id) on delete set null,
  kind       text not null check (kind in ('wallpaper','collection')),
  ref        text not null,
  reason     text,
  created_at timestamptz not null default now()
);

-- profile row is created automatically when someone signs up (Google or e-mail)
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, email)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), 'کاربر والز'),
          new.email)
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();
-- profiles for users that already exist
insert into profiles (id, email) select id, email from auth.users on conflict (id) do nothing;

-- ---------- popularity (internal: NOT readable through the API) ----------
create or replace view wallpaper_likes as
select w.id as wallpaper_id,
       count(f.*) filter (where f.created_at >= now() - interval '7 days')  as week,
       count(f.*) filter (where f.created_at >= now() - interval '30 days') as month,
       w.likes_all + count(f.*)                                             as "all"
from wallpapers w left join favorites f on f.wallpaper_id = w.id
group by w.id;
revoke all on wallpaper_likes from anon, authenticated;

-- ---------- the JSON the app reads (public) ----------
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
        'tags', w.tags, 'added', w.created_at, 'dom', w.dominant_color,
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

-- notifications only (the app polls this every few minutes instead of the whole catalog)
create or replace function notifications_json() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', n.id, 'title', n.title, 'body', n.body, 'type', n.type,
    'link', jsonb_build_object('k', n.link_kind, 'v', n.link_value),
    'aud', n.audience, 'date', n.show_from, 'exp', n.hide_after, 'sys', n.system
  ) order by n.show_from desc), '[]'::jsonb)
  from notifications n where n.hide_after is null or n.hide_after > now();
$$;
grant execute on function notifications_json() to anon, authenticated;

-- ---------- the signed-in user's own data (one round trip) ----------
create or replace function my_sync() returns jsonb
language sql stable security invoker set search_path = public as $$
  select jsonb_build_object(
    'profile', (select jsonb_build_object('name',p.name,'email',p.email,'birth',p.birth,'news',p.news,'avatar',p.avatar_url) from profiles p where p.id = auth.uid()),
    'settings', (select s.data from user_settings s where s.user_id = auth.uid()),
    'favorites', coalesce((select jsonb_agg(f.wallpaper_id order by f.created_at desc) from favorites f where f.user_id = auth.uid()), '[]'::jsonb),
    'collections', coalesce((
      select jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name,
        'items', coalesce((select jsonb_agg(i.wallpaper_id order by i.added_at) from user_collection_items i where i.collection_id = c.id), '[]'::jsonb)
      ) order by c.created_at) from user_collections c where c.user_id = auth.uid()), '[]'::jsonb),
    'saved', coalesce((select jsonb_agg(s.collection_id) from saved_collections s where s.user_id = auth.uid()), '[]'::jsonb),
    'downloads', coalesce((select jsonb_agg(d.wallpaper_id order by d.last desc) from (
        select wallpaper_id, max(created_at) as last from downloads where user_id = auth.uid() group by wallpaper_id) d), '[]'::jsonb)
  );
$$;
revoke execute on function my_sync() from anon;
grant  execute on function my_sync() to authenticated;

-- ---------- Row Level Security ----------
alter table categories            enable row level security;
alter table authors               enable row level security;
alter table collections           enable row level security;
alter table collection_categories enable row level security;
alter table collection_wallpapers enable row level security;
alter table wallpapers            enable row level security;
alter table wallpaper_media       enable row level security;
alter table wallpaper_categories  enable row level security;
alter table app_settings          enable row level security;
alter table notifications         enable row level security;
alter table profiles              enable row level security;
alter table subscriptions         enable row level security;
alter table user_settings          enable row level security;
alter table category_suggestions   enable row level security;
alter table favorites             enable row level security;
alter table user_collections      enable row level security;
alter table user_collection_items enable row level security;
alter table saved_collections     enable row level security;
alter table downloads             enable row level security;
alter table reports               enable row level security;

-- helper: (re)create policies without errors on re-run
do $$
declare t text;
begin
  -- public read for catalog tables
  foreach t in array array['categories','authors','collections','collection_categories','collection_wallpapers','app_settings','wallpaper_categories'] loop
    execute format('drop policy if exists %I on %I', t||'_read', t);
    execute format('create policy %I on %I for select using (true)', t||'_read', t);
  end loop;
  -- admin: full access to every catalog table (+ notifications, wallpapers, media)
  foreach t in array array['categories','authors','collections','collection_categories','collection_wallpapers','app_settings','notifications','wallpapers','wallpaper_media','wallpaper_categories'] loop
    execute format('drop policy if exists %I on %I', t||'_admin', t);
    execute format('create policy %I on %I for all using (is_admin()) with check (is_admin())', t||'_admin', t);
  end loop;
end $$;

drop policy if exists wallpapers_read on wallpapers;
create policy wallpapers_read on wallpapers for select using (status = 'published');
drop policy if exists wallpaper_media_read on wallpaper_media;
create policy wallpaper_media_read on wallpaper_media for select using (
  exists (select 1 from wallpapers w where w.id = wallpaper_id and w.status = 'published'));
drop policy if exists notifications_read on notifications;
create policy notifications_read on notifications for select using (
  show_from <= now() and (hide_after is null or hide_after > now()));

drop policy if exists admins_self on admins;
create policy admins_self on admins for select using (user_id = auth.uid());

-- user data: each user only sees/changes their own rows
drop policy if exists own_profile on profiles;
create policy own_profile on profiles for all using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists own_settings on user_settings;
create policy own_settings on user_settings for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_suggest_w on category_suggestions;
create policy own_suggest_w on category_suggestions for insert with check (user_id = auth.uid());
drop policy if exists admin_suggest_r on category_suggestions;
create policy admin_suggest_r on category_suggestions for select using (is_admin());
drop policy if exists own_subscription on subscriptions;
create policy own_subscription on subscriptions for select using (user_id = auth.uid());
drop policy if exists own_favorites_r on favorites;
create policy own_favorites_r on favorites for select using (user_id = auth.uid());
drop policy if exists own_favorites_w on favorites;
create policy own_favorites_w on favorites for insert with check (user_id = auth.uid());
drop policy if exists own_favorites_d on favorites;
create policy own_favorites_d on favorites for delete using (user_id = auth.uid());
drop policy if exists own_collections on user_collections;
create policy own_collections on user_collections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_col_items on user_collection_items;
create policy own_col_items on user_collection_items for all
  using      (exists (select 1 from user_collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from user_collections c where c.id = collection_id and c.user_id = auth.uid()));
drop policy if exists own_saved_cols on saved_collections;
create policy own_saved_cols on saved_collections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists own_downloads_w on downloads;
create policy own_downloads_w on downloads for insert with check (user_id = auth.uid());
drop policy if exists own_downloads_r on downloads;
create policy own_downloads_r on downloads for select using (user_id = auth.uid());
drop policy if exists own_reports_w on reports;
create policy own_reports_w on reports for insert with check (user_id = auth.uid() or user_id is null);
drop policy if exists admin_reports_r on reports;
create policy admin_reports_r on reports for select using (is_admin());

-- ---------- Storage: public bucket "wallpapers" (admin writes, everyone reads) ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wallpapers', 'wallpapers', true, 52428800,
        array['image/jpeg','image/png','image/webp','image/avif','video/mp4','video/webm'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists wallpapers_obj_insert on storage.objects;
create policy wallpapers_obj_insert on storage.objects for insert with check (bucket_id = 'wallpapers' and public.is_admin());
drop policy if exists wallpapers_obj_update on storage.objects;
create policy wallpapers_obj_update on storage.objects for update using (bucket_id = 'wallpapers' and public.is_admin());
drop policy if exists wallpapers_obj_delete on storage.objects;
create policy wallpapers_obj_delete on storage.objects for delete using (bucket_id = 'wallpapers' and public.is_admin());
drop policy if exists wallpapers_obj_select on storage.objects;
create policy wallpapers_obj_select on storage.objects for select using (bucket_id = 'wallpapers');

-- =====================================================================
-- AFTER running this file, make YOUR admin account (once):
--   1) Dashboard > Authentication > Users > Add user > e-mail + password (tick "Auto Confirm User")
--   2) run:   insert into admins (user_id) select id from auth.users where email = 'YOUR-EMAIL';
-- =====================================================================
