-- Editorial scheduling, link selection and actionable social history.
alter table blog_posts add column if not exists scheduled_at timestamptz;
alter table blog_posts add column if not exists related_wall_ids text[] not null default '{}';
alter table blog_posts drop constraint if exists blog_schedule_draft;
alter table blog_posts add constraint blog_schedule_draft check (scheduled_at is null or (status = 'draft' and length(trim(body)) > 0));
alter table blog_posts drop constraint if exists blog_related_limit;
alter table blog_posts add constraint blog_related_limit check (cardinality(related_wall_ids) <= 12);
create index if not exists blog_due_idx on blog_posts(scheduled_at) where status = 'draft' and scheduled_at is not null;
alter table social_actions add column if not exists post_id uuid references blog_posts(id) on delete set null;
alter table social_actions add column if not exists target_id text;
alter table social_actions add column if not exists instance_origin text;
alter table social_actions add column if not exists error_code text;

create table if not exists editorial_social_queue (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references blog_posts(id) on delete cascade,
  post_slug text not null,
  caption text not null check (length(trim(caption)) between 1 and 350),
  run_at timestamptz not null,
  next_run_at timestamptz not null,
  state text not null default 'pending' check (state in ('pending','running','sent','cancelled','review','failed')),
  attempts integer not null default 0,
  locked_at timestamptz,
  last_error text,
  approved_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists editorial_queue_active_post on editorial_social_queue(post_id)
  where state in ('pending','running','sent','review');
create index if not exists editorial_queue_due on editorial_social_queue(next_run_at) where state = 'pending';
alter table editorial_social_queue enable row level security;
revoke all on editorial_social_queue from anon, authenticated;
grant select on editorial_social_queue to authenticated;
grant all on editorial_social_queue to service_role;
drop policy if exists editorial_queue_admin on editorial_social_queue;
create policy editorial_queue_admin on editorial_social_queue for select to authenticated using (public.is_admin());

create or replace function public.editorial_schedule_share(p_post uuid, p_caption text, p_at timestamptz)
returns uuid language plpgsql security definer set search_path = public, pg_temp as $$
declare p blog_posts; j uuid;
begin
  if public.is_admin() is not true then raise exception 'admin only'; end if;
  select * into p from blog_posts where id = p_post;
  if not found or (p.status <> 'published' and p.scheduled_at is null) then
    raise exception 'Publish or schedule the article first';
  end if;
  if p_at is null or p_at < now() or p_at > now() + interval '1 year' then
    raise exception 'Choose a future time within one year';
  end if;
  if p.status = 'draft' and p_at < p.scheduled_at then raise exception 'Share must follow article publication'; end if;
  insert into editorial_social_queue(post_id,post_slug,caption,run_at,next_run_at,approved_by)
    values(p.id,p.slug,trim(p_caption),p_at,p_at,auth.uid()) returning id into j;
  return j;
end $$;
create or replace function public.editorial_cancel_share(p_id uuid)
returns boolean language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if public.is_admin() is not true then raise exception 'admin only'; end if;
  update editorial_social_queue set state='cancelled' where id=p_id and state='pending';
  return found;
end $$;
create table if not exists editorial_worker_state (
  singleton boolean primary key default true check(singleton),
  last_tick timestamptz not null
);
alter table editorial_worker_state enable row level security;
revoke all on editorial_worker_state from anon, authenticated;
grant select on editorial_worker_state to authenticated;
grant all on editorial_worker_state to service_role;
drop policy if exists editorial_worker_admin on editorial_worker_state;
create policy editorial_worker_admin on editorial_worker_state for select to authenticated using (public.is_admin());

-- Only the worker may publish due drafts and claim social jobs.
create or replace function public.editorial_tick()
returns setof editorial_social_queue language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into editorial_worker_state(singleton,last_tick) values(true,now())
    on conflict(singleton) do update set last_tick=excluded.last_tick;
  update blog_posts set status='published', scheduled_at=null
    where status='draft' and scheduled_at <= now();
  update editorial_social_queue set state='review',last_error='Worker lease expired; check remote outcome'
    where state='running' and locked_at < now() - interval '15 minutes';
  return query
    with due as (
      select id from editorial_social_queue where state='pending' and next_run_at <= now()
      order by next_run_at,id limit 3 for update skip locked
    )
    update editorial_social_queue q set state='running',locked_at=now(),attempts=q.attempts+1
      from due where q.id=due.id returning q.*;
end $$;
revoke all on function public.editorial_schedule_share(uuid,text,timestamptz) from public, anon;
revoke all on function public.editorial_cancel_share(uuid) from public, anon;
revoke all on function public.editorial_tick() from public, anon, authenticated;
grant execute on function public.editorial_schedule_share(uuid,text,timestamptz) to authenticated;
grant execute on function public.editorial_cancel_share(uuid) to authenticated;
grant execute on function public.editorial_tick() to service_role;
