-- 041: purchases through BazaarPay, Bazaar's payment service for web apps (TWA) (app 1.9.299). Run after 040. Safe to re-run.
-- One row for every payment page that was opened. Written and read only by the bazaar-verify function (service role).
create table if not exists public.bazaar_checkouts (
  token      text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  sku        text not null check (sku in ('1','2','3')),
  amount     integer not null,
  created_at timestamptz not null default now(),
  done       boolean not null default false
);
create index if not exists bazaar_checkouts_open on public.bazaar_checkouts(user_id, created_at) where not done;
alter table public.bazaar_checkouts enable row level security;  -- no policy: closed to the app
revoke all on public.bazaar_checkouts from anon, authenticated;
grant select, insert, update, delete on public.bazaar_checkouts to service_role;
