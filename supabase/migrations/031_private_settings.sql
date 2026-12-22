-- 031: private settings (the SMS provider key, sender and pattern), editable from Admin > Cloud.
-- Only admins can read or write the table; the send-sms function reads it with the service role.
create table if not exists private_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table private_settings enable row level security;
revoke all on private_settings from anon, authenticated;
grant select, insert, update on private_settings to authenticated;
drop policy if exists private_settings_admin on private_settings;
create policy private_settings_admin on private_settings for all to authenticated
  using (is_admin()) with check (is_admin());
