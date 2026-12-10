-- Wallzz · migration 003: Web Push (server side).
-- Run once after schema.sql and 002 (SQL Editor). Safe to re-run.
--
-- push_subscriptions holds one row per browser/device that the user allowed system notifications on.
-- Nobody reads or writes the table directly from the app: the app calls the two functions below,
-- the Edge Function `send-push` (service role) reads it, and the admin may count rows.

create table if not exists push_subscriptions (
  endpoint   text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  key_p256dh text not null check (length(key_p256dh) <= 200),
  key_auth   text not null check (length(key_auth) <= 100),
  user_id    uuid references auth.users(id) on delete set null,   -- only when the user is signed in
  lang       text,
  plan       text not null default 'free' check (plan in ('free','premium')),   -- reported by the app, used only to pick the audience of a notification
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table push_subscriptions enable row level security;
drop policy if exists push_subs_admin_r on push_subscriptions;
create policy push_subs_admin_r on push_subscriptions for select using (is_admin());

-- called by the app (and by the service worker when the browser renews a subscription)
create or replace function save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_lang text default null, p_plan text default null)
returns void language plpgsql security definer set search_path = public as $$
declare pl text := case when p_plan in ('free','premium') then p_plan else null end;
begin
  insert into push_subscriptions (endpoint, key_p256dh, key_auth, user_id, lang, plan)
  values (p_endpoint, p_p256dh, p_auth, auth.uid(), left(p_lang, 10), coalesce(pl, 'free'))
  on conflict (endpoint) do update set
    key_p256dh = excluded.key_p256dh,
    key_auth   = excluded.key_auth,
    user_id    = coalesce(excluded.user_id, push_subscriptions.user_id),
    lang       = coalesce(excluded.lang, push_subscriptions.lang),
    plan       = coalesce(pl, push_subscriptions.plan),
    updated_at = now();
end $$;
grant execute on function save_push_subscription(text, text, text, text, text) to anon, authenticated;

-- called when the user turns system notifications off
create or replace function delete_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint;
$$;
grant execute on function delete_push_subscription(text) to anon, authenticated;

-- a notification is pushed once: the Edge Function stamps pushed_at when it sends.
-- Existing notifications are stamped now, so turning push on never re-sends old messages.
do $$ begin
  if not exists (select 1 from information_schema.columns
                 where table_schema = 'public' and table_name = 'notifications' and column_name = 'pushed_at') then
    alter table notifications add column pushed_at timestamptz;
    update notifications set pushed_at = now();
  end if;
end $$;
