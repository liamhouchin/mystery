begin;
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  g uuid; payload jsonb; result jsonb; candidate jsonb;
begin
  insert into auth.users(id,email) values (a,'test@example.org'),(b,'admin@example.org');
  insert into profiles(id,role) values (a,'player'),(b,'admin');
  assert find_profile('TEST@example.org')=a;
  assert host_access(null,null,true,50,'ready',3)='sign_in';
  assert host_access(null,null,false,50,'ready',3)='open';
  assert host_access(b,null,true,50,'ready',3)='admin';
  assert host_access(a,null,true,50,'ready',3)='pass_required';
  assert host_access(a,'ready',true,0,'ready',3)='free';
  g:=gen_random_uuid();
  candidate:=jsonb_build_object('id',g,'code',g,'stage','lobby','creator_key','test','gen','{}'::jsonb,
    'config','{"storyId":"ready"}'::jsonb);
  assert reserve_lobby(candidate,a,5,0,true,'ready',3)='ok';
  assert start_case(g,1,'{"stage":"briefs"}',0,true,'ready',3) is null;
  assert host_access(a,'ready',true,0,'ready',3)='free';
  result:=start_case(g,0,'{"stage":"briefs","mystery":{"title":"fixture"}}',0,true,'ready',3);
  assert result->>'stage'='briefs';
  delete from games where id=g;
  assert host_access(a,'ready',true,0,'ready',3)='pass_required';
  insert into passes(profile_id,source,starts_at,ends_at) values(a,'comp',now()-interval '2 days',now()-interval '1 day');
  assert host_access(a,null,true,50,'ready',3)='pass_required';
  insert into passes(profile_id,source,granted_by) values(a,'comp',b);
  payload:='{"stage":"generating","gen":{"run":1,"attempt":1}}';
  for i in 1..4 loop
    g:=gen_random_uuid();
    insert into games(id,code,stage,creator_key,config,gen,host_profile_id) values(g,g,'lobby','test','{}','{}',a);
    result:=start_case(g,0,payload,50,true,'ready',3);
    if i<=3 then
      assert result->>'stage'='generating';
      assert start_case(g,0,payload,50,true,'ready',3) is null;
      assert start_case(g,1,payload,50,true,'ready',3)->>'stage'='generating';
    else assert result->>'denied'='weekly_limit'; end if;
  end loop;
  assert host_access(a,'ready',true,0,'ready',3) not in ('rate_limited','pass_required');
  assert host_access(null,null,false,3,'ready',3)='rate_limited';
  assert (daily_totals()->>'written')::int=3;
  assert not daily_totals() ? 'mystery';
  update host_settings set paused=true;
  assert host_access(b,null,true,50,'ready',3)='paused';
  assert host_access(b,'ready',true,50,'ready',3)='admin';
  update host_settings set paused=false;
  update passes set revoked_at=now();
  assert host_access(a,null,true,50,'ready',3)='pass_required';
  assert not has_function_privilege('anon','public.daily_totals()','execute');
  assert not has_function_privilege('authenticated','public.find_profile(text)','execute');
end $$;
rollback;
