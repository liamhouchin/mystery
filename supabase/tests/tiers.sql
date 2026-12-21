begin;
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  g uuid; payload jsonb; result jsonb; candidate jsonb; r jsonb; i int;
begin
  insert into auth.users(id,email) values (a,'Player@example.com'),(b,'boss@example.com'),(c,'late@example.com');
  insert into profiles(id,role) values (a,'player'),(b,'player');

  -- Admin bootstrap by verified email, and applying a pending grant at first sign-in.
  perform claim_grants(b,'Boss@Example.com',true);
  assert is_admin(b);
  assert (select count(*) from admin_audit where action='bootstrap_admin')=1;
  perform claim_grants(b,'boss@example.com',true);
  assert (select count(*) from admin_audit where action='bootstrap_admin')=1;
  assert not is_admin(a);

  -- Add and remove admins, including someone who has not signed up.
  assert grant_admin(a,'x@example.com')='forbidden';
  assert grant_admin(b,'Late@Example.com')='pending';
  assert grant_admin(b,'late@example.com')='already';
  assert (select count(*) from pending_grants where email='late@example.com')=1;
  assert revoke_admin(b,'late@example.com')='cancelled';
  assert revoke_admin(b,'late@example.com')='not_found';
  assert grant_admin(b,'late@example.com')='pending';
  insert into profiles(id,role) values (c,'player');
  perform claim_grants(c,'LATE@example.com',false);
  assert is_admin(c);
  assert not exists (select 1 from pending_grants);
  assert grant_admin(b,'player@example.com')='granted';
  assert grant_admin(b,'player@example.com')='already';
  assert revoke_admin(b,'boss@example.com')='self';
  assert revoke_admin(a,'player@example.com')='self';
  assert revoke_admin(a,'late@example.com')='revoked';
  assert revoke_admin(a,'boss@example.com')='revoked';
  assert is_admin(a) and not is_admin(b) and not is_admin(c);
  assert revoke_admin(a,'player@example.com')='self';
  -- Nobody can remove themselves, and a lone admin cannot act on others.
  assert grant_admin(a,'boss@example.com')='granted';
  assert revoke_admin(b,'player@example.com')='revoked';
  assert revoke_admin(b,'boss@example.com')='self';
  assert grant_admin(b,'player@example.com')='granted';
  assert revoke_admin(a,'boss@example.com')='revoked';
  -- only a remains admin: nobody else can act, and a cannot remove self
  assert revoke_admin(b,'player@example.com')='forbidden';
  assert (select count(*) from admin_audit where actor is not null)>=8;
  assert jsonb_array_length(list_admins()->'admins')=1;
  update profiles set role='player' where id<>a;

  -- Free case once per account; other cases locked server-side.
  assert host_access(null,'empty-vintage',true,50,'empty-vintage',1)='open';
  assert host_access(null,'a-will-at-midnight',true,50,'empty-vintage',1)='sign_in';
  assert host_access(null,null,true,50,'empty-vintage',1)='sign_in';
  assert host_access(null,'a-will-at-midnight',false,50,'empty-vintage',1)='open';
  assert host_access(b,'a-will-at-midnight',true,50,'empty-vintage',1)='pass_required';
  assert host_access(b,null,true,50,'empty-vintage',1)='pass_required';
  assert host_access(b,'empty-vintage',true,50,'empty-vintage',1)='free';
  g:=gen_random_uuid();
  candidate:=jsonb_build_object('id',g,'code',g,'stage','lobby','creator_key','t','gen','{}'::jsonb,
    'config','{"storyId":"a-will-at-midnight"}'::jsonb);
  assert reserve_lobby(candidate,b,5,50,true,'empty-vintage',1)='pass_required';
  g:=gen_random_uuid();
  candidate:=jsonb_build_object('id',g,'code',g,'stage','lobby','creator_key','t','gen','{}'::jsonb,
    'config','{"storyId":"empty-vintage"}'::jsonb);
  assert reserve_lobby(candidate,b,5,50,true,'empty-vintage',1)='ok';
  result:=start_case(g,0,'{"stage":"briefs","mystery":{"title":"x"}}',50,true,'empty-vintage',1);
  assert result->>'stage'='briefs';
  assert (select free_used_at is not null from profiles where id=b);
  assert host_access(b,'empty-vintage',true,50,'empty-vintage',1)='pass_required';
  assert host_access(a,'a-will-at-midnight',false,50,'empty-vintage',1)='admin';
  update profiles set role='player' where id=a;

  -- A locked case cannot be started even from a lobby that exists (start re-checks).
  g:=gen_random_uuid();
  insert into games(id,code,stage,creator_key,config,gen,host_profile_id)
    values (g,g,'lobby','t','{"storyId":"a-will-at-midnight"}','{}',a);
  assert start_case(g,0,'{"stage":"briefs"}',50,true,'empty-vintage',1)->>'denied'='pass_required';
  assert (select started_at is null from games where id=g);

  -- Pass unlocks everything; one written story per rolling 7 days, counted at start.
  r:=grant_checkout(a,'chk_1','test',7);
  assert (r->>'created')::boolean and (r->>'mine')::boolean;
  r:=grant_checkout(a,'chk_1','test',7);
  assert not (r->>'created')::boolean;
  assert (select count(*) from passes where checkout_id='chk_1')=1;
  assert not (grant_checkout(b,'chk_1','test',7)->>'mine')::boolean;
  assert (select count(*) from passes where profile_id=b)=0;
  assert host_access(a,'a-will-at-midnight',true,50,'empty-vintage',1) not in ('pass_required','sign_in');
  assert start_case(g,0,'{"stage":"briefs"}',50,true,'empty-vintage',1)->>'stage'='briefs';
  assert host_access(a,null,true,50,'empty-vintage',1) not in ('weekly_limit','pass_required');
  payload:='{"stage":"generating","gen":{"run":1,"attempt":1}}';
  g:=gen_random_uuid();
  insert into games(id,code,stage,creator_key,config,gen,host_profile_id) values(g,g,'lobby','t','{}','{}',a);
  assert start_case(g,0,payload,50,true,'empty-vintage',1)->>'stage'='generating';
  assert start_case(g,0,payload,50,true,'empty-vintage',1) is null;
  assert start_case(g,1,payload,50,true,'empty-vintage',1)->>'stage'='generating';
  assert (select count(*) from written_starts where profile_id=a)=1;
  assert host_access(a,null,true,50,'empty-vintage',1)='weekly_limit';
  g:=gen_random_uuid();
  insert into games(id,code,stage,creator_key,config,gen,host_profile_id) values(g,g,'lobby','t','{}','{}',a);
  assert start_case(g,0,payload,50,true,'empty-vintage',1)->>'denied'='weekly_limit';
  assert (select count(*) from written_starts where profile_id=a)=1;
  -- survives game cleanup, and frees up after 7 days
  delete from games where host_profile_id=a;
  assert host_access(a,null,true,50,'empty-vintage',1)='weekly_limit';
  assert (account_status(a,1)->>'writtenLeft')::int=0;
  assert account_status(a,1)->>'writtenAgainAt' is not null;
  update written_starts set started_at=now()-interval '8 days';
  assert host_access(a,null,true,50,'empty-vintage',1) not in ('weekly_limit','pass_required');
  assert (account_status(a,1)->>'writtenLeft')::int=1;
  assert (account_status(a,1)->>'passActive')::boolean;

  -- A second purchase queues behind the first; a comp pass for a pending email waits for sign-in.
  r:=grant_checkout(a,'chk_2','test',7);
  assert (select starts_at>now()+interval '6 days' from passes where checkout_id='chk_2');
  assert grant_comp_pass(b,'x@example.com',7)='forbidden';
  update profiles set role='admin' where id=b;
  assert grant_comp_pass(b,'nobody@example.com',14)='pending';
  assert grant_comp_pass(b,'nobody@example.com',0)='bad_days';
  assert grant_comp_pass(b,'player@example.com',3)='granted';
  assert (select count(*) from passes where source='comp' and profile_id=a)=1;
  insert into auth.users(id,email) values (g,'nobody@example.com');
  insert into profiles(id) values (g);
  perform claim_grants(g,'nobody@example.com',false);
  assert (select count(*) from passes where profile_id=g and source='comp')=1;
  assert (select count(*) from pending_grants)=0;

  -- Free-case anonymous start is not charged to any account; enforcement off leaves everything open.
  assert host_access(null,'a-will-at-midnight',false,50,'empty-vintage',1)='open';
  assert host_access(a,'a-will-at-midnight',false,50,'empty-vintage',1)='open';

  assert not has_function_privilege('anon','public.grant_admin(uuid,text)','execute');
  assert not has_function_privilege('authenticated','public.grant_checkout(uuid,text,text,int)','execute');
  assert has_function_privilege('service_role','public.claim_grants(uuid,text,boolean)','execute');
  assert (select relrowsecurity from pg_class where relname='pending_grants');
  assert (select relrowsecurity from pg_class where relname='written_starts');
  assert (select relrowsecurity from pg_class where relname='admin_audit');
end $$;
rollback;
