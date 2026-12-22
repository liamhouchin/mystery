-- Disposable database only. History must not hold the culprit before the detective shows everyone.
begin;
do $$
declare
  a uuid := gen_random_uuid(); gid uuid := gen_random_uuid();
  h uuid := gen_random_uuid(); c uuid := gen_random_uuid();
begin
  insert into auth.users(id) values (a);
  insert into profiles(id) values (a);
  insert into games(id,code,stage,config,gen,host_guest_id,murderer_guest_id,detective_guest_id,creator_key)
    values(gid,'GHJKLM','lobby','{"rooms":[{},{},{},{}]}','{}',h,c,h,'sample');
  perform join_seat(gid,h,'Robin','one',now());
  perform join_seat(gid,c,'Taylor','two',now());
  assert link_seat('GHJKLM','two',a);
  update games set stage='voting' where id=gid;
  update games set stage='reveal', room_index=3, mystery='{"title":"Test"}' where id=gid;
  assert not exists(select from game_results where game_id=gid), 'saved before Show everyone';
  update games set room_index=4 where id=gid;
  assert exists(select from game_results where game_id=gid and profile_id=a and my_role='murderer');
end $$;
rollback;
