-- Wallzz · rate-limit smoke test. Paste in Supabase > SQL Editor and Run.
-- It pretends to be an anonymous visitor, sends 35 reports from one address and prints how many were refused.
-- Everything is rolled back at the end: no report and no counter stays in the database.
-- expected message:  accepted=30 refused=5 sqlstate=PT429
begin;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true),
       set_config('request.jwt.claim.role', 'anon', true),
       set_config('request.headers', '{"cf-connecting-ip":"203.0.113.77"}', true);
do $$
declare i int; ok int := 0; bad int := 0; st text := '-';
begin
  for i in 1..35 loop
    begin
      insert into reports (kind, ref, reason) values ('wallpaper', 'rate-limit-test', 'test');
      ok := ok + 1;
    exception when others then
      bad := bad + 1; st := sqlstate;
    end;
  end loop;
  raise notice 'accepted=% refused=% sqlstate=%', ok, bad, st;
end $$;
rollback;
