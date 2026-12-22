-- Supabase exposes the public schema to anon and authenticated over its REST API.
-- Nothing there may be callable or readable by them: only the server (service_role) uses it.
do $$
declare r record;
begin
  for r in select p.oid::regprocedure as f from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' loop
    assert not has_function_privilege('anon', r.f, 'EXECUTE'), 'anon can run ' || r.f;
    assert not has_function_privilege('authenticated', r.f, 'EXECUTE'), 'authenticated can run ' || r.f;
    assert has_function_privilege('service_role', r.f, 'EXECUTE'), 'service_role cannot run ' || r.f;
  end loop;
  for r in select c.oid::regclass as t from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p') loop
    assert (select relrowsecurity from pg_class where oid=r.t), 'no row security on ' || r.t;
    assert not has_table_privilege('anon', r.t, 'SELECT,INSERT,UPDATE,DELETE'), 'anon can touch ' || r.t;
    assert not has_table_privilege('authenticated', r.t, 'SELECT,INSERT,UPDATE,DELETE'), 'authenticated can touch ' || r.t;
  end loop;
end $$;
