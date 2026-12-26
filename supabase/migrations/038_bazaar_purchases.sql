-- Cafe Bazaar receipts. Written and read only by the bazaar-verify function (service role).
create table if not exists public.bazaar_purchases (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  sku text not null check (sku in ('1','2','3')),
  started_at timestamptz not null default now(),
  expires_at timestamptz,
  valid boolean not null default true,
  checked_at timestamptz not null default now()
);
create index if not exists bazaar_purchases_user on public.bazaar_purchases(user_id);
alter table public.bazaar_purchases enable row level security;  -- no policy: closed to the app
revoke all on public.bazaar_purchases from anon, authenticated;
