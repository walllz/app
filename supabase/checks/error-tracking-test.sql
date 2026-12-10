-- Wallzz · error-tracking smoke test (migration 008). Paste in Supabase > SQL Editor and Run.
-- It pretends to be an anonymous visitor and checks four things. Everything is rolled back at the end.
-- expected messages:
--   insert ok            = true
--   bad rows refused     = 3 of 3        (oversize message, unknown kind, bad version)
--   rate limit           = accepted=19 refused=6 sqlstate=PT429     (one row was already inserted above; limit is 20)
--   anon can read        = denied
begin;
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true),
       set_config('request.jwt.claim.role', 'anon', true),
       set_config('request.headers', '{"cf-connecting-ip":"203.0.113.88"}', true);
do $$
declare i int; ok int := 0; bad int := 0; st text := '-'; refused int := 0; n int;
begin
  insert into client_errors (kind, fp, msg) values ('error', 'abc123', 'test');
  raise notice 'insert ok            = true';

  begin insert into client_errors (kind, fp, msg) values ('error', 'abc123', repeat('x', 301)); exception when check_violation then refused := refused + 1; end;
  begin insert into client_errors (kind, fp, msg) values ('hack',  'abc123', 'x');              exception when check_violation then refused := refused + 1; end;
  begin insert into client_errors (kind, fp, msg, app_ver) values ('error', 'abc123', 'x', '1.2.3.4.5'); exception when check_violation then refused := refused + 1; end;
  raise notice 'bad rows refused     = % of 3', refused;

  for i in 1..25 loop
    begin
      insert into client_errors (kind, fp, msg) values ('error', 'abc123', 'flood ' || i);
      ok := ok + 1;
    exception when others then bad := bad + 1; st := sqlstate;
    end;
  end loop;
  raise notice 'rate limit           = accepted=% refused=% sqlstate=%', ok, bad, st;

  begin
    select count(*) into n from client_errors;
    raise notice 'anon can read        = % rows (should not happen)', n;
  exception when insufficient_privilege then
    raise notice 'anon can read        = denied';
  end;
end $$;
rollback;
