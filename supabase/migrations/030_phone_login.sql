-- Phone sign-in: keep the number on the profile and record every sign-in.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, email, phone)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), 'کاربر والز'),
          new.email,
          case when new.phone like '98%' then '0' || substr(new.phone, 3) else nullif(new.phone, '') end)
  on conflict (id) do nothing;
  return new;
end $$;

create table if not exists login_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  phone      text,
  created_at timestamptz not null default now()
);
create index if not exists login_events_user_idx on login_events (user_id, created_at desc);
alter table login_events enable row level security;
revoke all on login_events from anon, authenticated;
grant select on login_events to authenticated;
drop policy if exists login_events_own on login_events;
create policy login_events_own on login_events for select to authenticated using (user_id = auth.uid());

create or replace function log_login() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  begin
    insert into login_events (user_id, phone) values (new.id, nullif(new.phone, ''));
  exception when others then
    raise warning 'log_login failed: %', sqlerrm;   -- logging must never block a sign-in
  end;
  return new;
end $$;
drop trigger if exists on_auth_user_login on auth.users;
create trigger on_auth_user_login after update of last_sign_in_at on auth.users
  for each row when (new.last_sign_in_at is distinct from old.last_sign_in_at)
  execute function log_login();
