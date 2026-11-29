-- Walls (والز) - standard database schema
-- Target: PostgreSQL 14+ (works as-is on Supabase). Run once in the SQL editor.
-- NOTE: written for the next step (going online); not yet executed against a live database.

create extension if not exists pgcrypto;

-- ---------- catalog (public, read-only for the app) ----------
create table if not exists categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,            -- 'nature'
  name       text not null,                   -- 'طبیعت'
  h1         int  not null default 200,       -- fallback gradient hues
  h2         int  not null default 260,
  sort       int  not null default 0
);

create table if not exists authors (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique,
  name       text not null,
  verified   boolean not null default false,
  avatar_url text
);

create table if not exists collections (        -- editorial ("popular") collections, not the user's own
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  emoji      text not null default '',
  color      text not null default '#4f7cff',
  author_id  uuid references authors(id) on delete set null,
  sort       int  not null default 0
);
create table if not exists collection_categories (
  collection_id uuid references collections(id) on delete cascade,
  category_id   uuid references categories(id)  on delete cascade,
  primary key (collection_id, category_id)
);

create table if not exists wallpapers (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,            -- same as "id" in data/catalog.json
  title       text not null,
  type        text not null check (type in ('img','video','24h','dual','battery')),
  category_id uuid not null references categories(id),
  author_id   uuid references authors(id) on delete set null,
  tags        text[] not null default '{}',
  status      text not null default 'published' check (status in ('draft','published','hidden')),
  likes_all   int  not null default 0,         -- lifetime likes (cached counter)
  created_at  timestamptz not null default now()
);
create index if not exists wallpapers_cat_idx    on wallpapers (category_id) where status = 'published';
create index if not exists wallpapers_author_idx on wallpapers (author_id);

-- one wallpaper has 1..n files; "role" says what each file is for
create table if not exists wallpaper_media (
  id           uuid primary key default gen_random_uuid(),
  wallpaper_id uuid not null references wallpapers(id) on delete cascade,
  role         text not null check (role in ('main','thumb','video','poster','day','night','lock','home')),
  url          text not null,                  -- public URL in the storage bucket
  width        int, height int, bytes bigint, mime text,
  unique (wallpaper_id, role)
);

-- ---------- users ----------
create table if not exists profiles (            -- 1:1 with auth.users (Supabase Auth)
  id         uuid primary key references auth.users(id) on delete cascade,
  name       text not null default 'کاربر والز',
  email      text,
  phone      text,
  birth      date,
  news       boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists subscriptions (
  user_id    uuid primary key references profiles(id) on delete cascade,
  plan       text not null check (plan in ('monthly','yearly','lifetime')),
  started_at timestamptz not null default now(),
  ends_at    timestamptz,                      -- null = lifetime
  auto_renew boolean not null default true
);

create table if not exists favorites (           -- "all favorites"
  user_id      uuid references profiles(id)   on delete cascade,
  wallpaper_id uuid references wallpapers(id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (user_id, wallpaper_id)
);

create table if not exists user_collections (    -- the user's own collections (inside favorites)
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

create table if not exists saved_collections (   -- editorial collections the user saved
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

create table if not exists reports (
  id         bigint generated always as identity primary key,
  user_id    uuid references profiles(id) on delete set null,
  kind       text not null check (kind in ('wallpaper','collection')),
  ref        text not null,                    -- wallpaper slug or collection id
  reason     text,
  created_at timestamptz not null default now()
);

-- ---------- popularity (weekly / monthly / all time) ----------
-- Every like is a row in favorites; "week"/"month" are counted from created_at.
create or replace view wallpaper_likes as
select w.id as wallpaper_id,
       count(f.*) filter (where f.created_at >= now() - interval '7 days')  as week,
       count(f.*) filter (where f.created_at >= now() - interval '30 days') as month,
       w.likes_all + count(f.*)                                             as "all"
from wallpapers w left join favorites f on f.wallpaper_id = w.id
group by w.id;

-- ---------- the exact JSON the app reads (same shape as data/catalog.json) ----------
create or replace function catalog_json() returns jsonb
language sql stable security invoker as $$
  select jsonb_build_object(
    'version', 1,
    'updated', now(),
    'categories', coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',name,'h1',h1,'h2',h2) order by sort, name) from categories), '[]'),
    'authors',    coalesce((select jsonb_agg(jsonb_build_object('slug',slug,'name',name,'verified',verified)) from authors), '[]'),
    'collections', coalesce((
        select jsonb_agg(jsonb_build_object(
          'title', c.title, 'emoji', c.emoji, 'color', c.color,
          'author', (select a.slug from authors a where a.id = c.author_id),
          'categories', coalesce((select jsonb_agg(cat.slug) from collection_categories cc join categories cat on cat.id = cc.category_id where cc.collection_id = c.id), '[]')
        ) order by c.sort) from collections c), '[]'),
    'wallpapers', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', w.slug, 'slug', w.slug, 'title', w.title, 'type', w.type,
          'category', cat.slug,
          'author', (select a.slug from authors a where a.id = w.author_id),
          'tags', w.tags, 'added', w.created_at,
          'likes', jsonb_build_object('week', l.week, 'month', l.month, 'all', l."all"),
          'media', coalesce((select jsonb_object_agg(m.role, m.url) from wallpaper_media m where m.wallpaper_id = w.id), '{}')
        ) order by w.created_at desc)
        from wallpapers w
        join categories cat on cat.id = w.category_id
        join wallpaper_likes l on l.wallpaper_id = w.id
        where w.status = 'published'), '[]')
  );
$$;

-- ---------- security (Row Level Security) ----------
alter table categories            enable row level security;
alter table authors               enable row level security;
alter table collections           enable row level security;
alter table collection_categories enable row level security;
alter table wallpapers            enable row level security;
alter table wallpaper_media       enable row level security;
alter table profiles              enable row level security;
alter table subscriptions         enable row level security;
alter table favorites             enable row level security;
alter table user_collections      enable row level security;
alter table user_collection_items enable row level security;
alter table saved_collections     enable row level security;
alter table downloads             enable row level security;
alter table reports               enable row level security;

-- catalog: everyone can read, only the service role (you / dashboard) writes
create policy catalog_read_categories  on categories            for select using (true);
create policy catalog_read_authors     on authors               for select using (true);
create policy catalog_read_collections on collections           for select using (true);
create policy catalog_read_colcats     on collection_categories for select using (true);
create policy catalog_read_wallpapers  on wallpapers            for select using (status = 'published');
create policy catalog_read_media       on wallpaper_media       for select using (
  exists (select 1 from wallpapers w where w.id = wallpaper_id and w.status = 'published'));
-- likes are counted from favorites, so the view needs to read them in aggregate
create policy favorites_count_read     on favorites             for select using (true);

-- user data: each user only sees and changes their own rows
create policy own_profile       on profiles          for all using (id = auth.uid())      with check (id = auth.uid());
create policy own_subscription  on subscriptions     for select using (user_id = auth.uid());
create policy own_favorites_w   on favorites         for insert with check (user_id = auth.uid());
create policy own_favorites_d   on favorites         for delete using (user_id = auth.uid());
create policy own_collections   on user_collections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_col_items     on user_collection_items for all using (
  exists (select 1 from user_collections c where c.id = collection_id and c.user_id = auth.uid()))
  with check (exists (select 1 from user_collections c where c.id = collection_id and c.user_id = auth.uid()));
create policy own_saved_cols    on saved_collections for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy own_downloads_w   on downloads         for insert with check (user_id = auth.uid());
create policy own_downloads_r   on downloads         for select using (user_id = auth.uid());
create policy own_reports_w     on reports           for insert with check (user_id = auth.uid() or user_id is null);

-- Storage: create a PUBLIC bucket named "wallpapers" in the dashboard and keep the same folder layout:
--   wallpapers/<category>/<type>/<file>   and   thumbs/<category>/<type>/<file>.jpg
-- then run:  python3 tools/build-catalog.py --base https://<project>.supabase.co/storage/v1/object/public/wallpapers/

-- ---------- notifications (v1.4.0) ----------
-- Today the app reads notifications from content.js (written by admin.html). This table is the same shape for the online step.
create table if not exists notifications (
  id         text primary key,
  title      text not null default '',
  body       text not null default '',
  type       text not null default 'info' check (type in ('info','update','promo','wallpaper','premium')),
  link_kind  text not null default 'none' check (link_kind in ('none','wall','cat','premium','url')),
  link_value text not null default '',
  audience   text not null default 'all'  check (audience in ('all','free','premium')),
  show_from  timestamptz not null default now(),
  hide_after timestamptz,
  system     boolean not null default true
);
alter table notifications enable row level security;
create policy notifications_read on notifications for select using (show_from <= now() and (hide_after is null or hide_after > now()));
