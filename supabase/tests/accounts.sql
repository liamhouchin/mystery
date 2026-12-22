-- Disposable database only, with local auth.users(id uuid primary key).
begin;
do $$
declare
  a uuid := gen_random_uuid(); b uuid := gen_random_uuid();
  gid uuid := gen_random_uuid(); h uuid := gen_random_uuid(); c uuid := gen_random_uuid();
  code1 text := 'ABCDEF';
begin
  insert into auth.users(id) values (a),(b);
  insert into profiles(id) values (a),(b);
  insert into games(id,code,stage,config,gen,host_guest_id,murderer_guest_id,detective_guest_id,creator_key)
    values(gid,code1,'lobby','{"storyId":"sample","rooms":[]}','{}',h,c,h,'sample');
  perform join_seat(gid,h,'Robin','one',now());
  perform join_seat(gid,c,'Taylor','two',now());
  assert not link_seat(code1,'invalid',a);
  assert link_seat(code1,'one',a);
  assert not link_seat(code1,'one',b);
  assert not link_seat(code1,'two',a);
  assert not exists(select from game_results where game_id=gid);
  update games set stage='voting', mystery='{"title":"Test","secret":"not copied"}' where id=gid;
  insert into votes(game_id,guest_id,suspect_guest_id) values(gid,h,c);
  update games set stage='reveal' where id=gid;
  assert exists(select from game_results where game_id=gid and profile_id=a and was_right and caught and my_role='detective');
  assert link_seat(code1,'two',b);
  assert link_seat(code1,'two',b);
  assert (select count(*) from game_results where game_id=gid)=2;
  assert exists(select from game_results where game_id=gid and profile_id=b and was_right is null and story_id='sample');
  delete from auth.users where id=a;
  assert not exists(select from game_results where profile_id=a);
  assert exists(select from guests where id=h and profile_id is null);
  delete from games where id=gid;
  assert exists(select from game_results where profile_id=b);
end $$;
rollback;
