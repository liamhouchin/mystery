-- Run on a disposable local database after migrations. No persistent records.
begin;
do $$
declare
  gid uuid := gen_random_uuid();
  detective uuid := gen_random_uuid();
  culprit uuid := gen_random_uuid();
  player uuid := gen_random_uuid();
  other uuid := gen_random_uuid();
  account uuid := gen_random_uuid();
  opened jsonb;
begin
  insert into games(id, code, stage, config, gen, creator_key)
    values (gid, 'TESTAB', 'lobby', '{"storyId":"empty-vintage","rooms":[{}, {}, {}, {}]}', '{}', 'fixture');
  insert into guests(id, game_id, name, token_hash) values (detective, gid, 'Jo', 'fixture');
  insert into guests(id, game_id, name, token_hash) values
    (culprit, gid, 'Alex', 'c'), (player, gid, 'Mel', 'p'), (other, gid, 'Lee', 'o');
  insert into auth.users(id) values (account);
  insert into profiles(id) values (account);
  update guests set profile_id=account where id=detective;
  select start_case(gid, (select version from games where id=gid),
    jsonb_build_object('stage','briefs','detective_guest_id',detective,
      'murderer_guest_id',culprit,'mystery',jsonb_build_object('title','Test case')),
    50,false,'empty-vintage',1) into opened;
  if (opened->>'detective_guest_id')::uuid is distinct from detective then
    raise exception 'Opening a planned party lost the detective';
  end if;
  if start_case(gid,0,'{"stage":"briefs"}',50,false,'empty-vintage',1) is not null then
    raise exception 'A stale start was accepted';
  end if;
  update games set stage='voting' where id=gid;
  insert into votes(game_id,guest_id,suspect_guest_id) values
    (gid,detective,culprit),(gid,player,culprit),(gid,other,player),(gid,culprit,player);
  update games set stage='reveal', room_index=3 where id=gid;
  if exists(select 1 from game_results where game_id=gid) then
    raise exception 'Private reveal wrote history too soon';
  end if;
  update games set room_index=4 where id=gid;
  perform record_results(gid);
  if (select count(*) from game_results where game_id=gid and profile_id=account
    and caught and was_right and my_role='detective') <> 1 then
    raise exception 'Incorrect or missing detective history';
  end if;
end $$;
rollback;
