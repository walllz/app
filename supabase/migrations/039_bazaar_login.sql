-- 039: sign in with Bazaar and the renewal state of a subscription (app 1.9.286). Run after 038. Safe to re-run.
-- Which Supabase user belongs to a Bazaar account. Written and read only by the bazaar-login function (service role).
create table if not exists public.bazaar_accounts (
  account_id text primary key,
  user_id    uuid not null unique references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.bazaar_accounts enable row level security;  -- no policy: closed to the app
revoke all on public.bazaar_accounts from anon, authenticated;

alter table public.bazaar_purchases add column if not exists auto_renew boolean not null default false;
update public.bazaar_purchases set checked_at = 'epoch' where sku in ('1','2');  -- ask Bazaar for the renewal state once

-- Same as 030, but the technical address of a Bazaar account (random@bazaar.invalid) stays out of the profile,
-- so it never reaches the newsletter list (029 copies profiles.email).
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, name, email, phone)
  values (new.id,
          coalesce(nullif(new.raw_user_meta_data->>'full_name',''), nullif(new.raw_user_meta_data->>'name',''), 'کاربر والز'),
          case when new.email like '%@bazaar.invalid' then null else new.email end,
          case when new.phone like '98%' then '0' || substr(new.phone, 3) else nullif(new.phone, '') end)
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function handle_new_user() from public, anon, authenticated;   -- trigger only
