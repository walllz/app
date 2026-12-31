-- 042: makes sure a signed-in user can save their own profile, settings, favorites and collections (app 1.9.300). Safe to re-run.
-- Row level security (schema.sql) still limits everyone to their own rows; this only gives the table rights it builds on.
grant select, insert, update, delete on public.profiles, public.user_settings, public.favorites,
  public.user_collections, public.user_collection_items, public.saved_collections to authenticated;
grant select, insert on public.downloads, public.category_suggestions to authenticated;
grant execute on function public.my_sync() to authenticated;

-- accounts whose profile row is missing (no address is copied, so nobody is added to the newsletter)
insert into public.profiles (id) select id from auth.users on conflict (id) do nothing;

-- the answer: how many accounts there are and how many of them have saved something
select has_table_privilege('authenticated', 'public.profiles', 'insert, update') as can_save,
       (select count(*) from public.bazaar_accounts) as bazaar_accounts,
       (select count(*) from public.profiles p join public.bazaar_accounts b on b.user_id = p.id
         where p.birth is not null or p.email is not null or p.avatar_url is not null or p.name <> 'کاربر والز') as saved_profiles;
