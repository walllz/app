-- 040: the Bazaar functions run as service_role and need explicit access to their tables (038, 039), as in 036 and 037.
-- Without it sign-in and purchase checks end in "permission denied". The app itself still has no access. Run after 039. Safe to re-run.
grant select, insert, update, delete on public.bazaar_accounts  to service_role;
grant select, insert, update, delete on public.bazaar_purchases to service_role;

-- check: both columns must say true
select has_table_privilege('service_role', 'public.bazaar_accounts',  'select') and has_table_privilege('service_role', 'public.bazaar_accounts',  'insert') as login_ok,
       has_table_privilege('service_role', 'public.bazaar_purchases', 'select') and has_table_privilege('service_role', 'public.bazaar_purchases', 'insert') and has_table_privilege('service_role', 'public.bazaar_purchases', 'update') as purchase_ok;
