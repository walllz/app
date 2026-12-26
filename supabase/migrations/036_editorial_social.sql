-- Editorial content and the record of explicitly approved social actions.
create table if not exists blog_posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 100),
  title text not null check (length(trim(title)) between 1 and 200),
  body text not null default '' check (length(body) <= 100000),
  seo_title text not null default '' check (length(seo_title) <= 200),
  seo_description text not null default '' check (length(seo_description) <= 500),
  status text not null default 'draft' check (status in ('draft','published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'published' or length(trim(body)) > 0)
);

create or replace function public.blog_post_stamp() returns trigger
language plpgsql set search_path = public, pg_temp as $$
begin
  if tg_op = 'UPDATE' then
    if old.published_at is not null and new.slug <> old.slug then
      raise exception 'A published URL cannot be changed';
    end if;
    new.created_at := old.created_at;
    new.published_at := old.published_at;
  else
    new.published_at := null;
  end if;
  if new.status = 'published' and new.published_at is null then
    new.published_at := now();
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists blog_post_stamp on blog_posts;
create trigger blog_post_stamp before insert or update on blog_posts
for each row execute function public.blog_post_stamp();

alter table blog_posts enable row level security;
revoke all on blog_posts from anon, authenticated;
grant select on blog_posts to anon, authenticated;
grant insert, update, delete on blog_posts to authenticated;
drop policy if exists blog_public on blog_posts;
create policy blog_public on blog_posts for select to anon, authenticated using (status = 'published');
drop policy if exists blog_admin on blog_posts;
create policy blog_admin on blog_posts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create table if not exists social_actions (
  id uuid primary key default gen_random_uuid(),
  action_key text not null unique,
  action text not null check (action in ('publish','reply','favourite')),
  state text not null default 'pending' check (state in ('pending','sent','failed')),
  remote_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table social_actions enable row level security;
revoke all on social_actions from anon, authenticated;
grant select on social_actions to authenticated;
drop policy if exists social_admin_read on social_actions;
create policy social_admin_read on social_actions for select to authenticated using (public.is_admin());
grant all on social_actions to service_role;
grant select on blog_posts to service_role;
