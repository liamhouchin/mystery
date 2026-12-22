-- Scheduled parties assign the detective at start. Walk-in games keep the existing selection.
create or replace function public.start_case(gid uuid, expected_version int, patch jsonb, daily_limit int,
  enforce boolean, free_case text, weekly_limit int)
returns jsonb language plpgsql set search_path=public,pg_temp as $$
declare
  g games; access text; ready boolean;
begin
  perform pg_advisory_xact_lock(240621,1);
  select * into g from games where id=gid and version=expected_version and stage in ('lobby','generating') for update;
  if not found then return null; end if;
  ready := g.story_id is not null;
  if (ready and patch->>'stage'<>'briefs') or (not ready and patch->>'stage'<>'generating')
    then raise exception 'invalid start'; end if;
  if g.started_at is null then
    access := host_access(g.host_profile_id,g.story_id,enforce,daily_limit,free_case,weekly_limit);
    if access in ('sign_in','pass_required','paused','rate_limited','weekly_limit')
      then return jsonb_build_object('denied',access); end if;
    if access='free' then
      update profiles set free_used_at=now() where id=g.host_profile_id and free_used_at is null;
      if not found then return jsonb_build_object('denied','pass_required'); end if;
    elsif access not in ('open','admin') then g.pass_id := access::uuid;
    end if;
    if not ready and g.host_profile_id is not null then
      insert into written_starts(game_id, profile_id) values (g.id, g.host_profile_id) on conflict do nothing;
    end if;
  elsif not ready and (select paused from host_settings) then
    return jsonb_build_object('denied','paused');
  end if;
  update games set stage=patch->>'stage', version=version+1, started_at=coalesce(g.started_at,now()),
    pass_id=g.pass_id, gen=coalesce(patch->'gen',g.gen), mystery=coalesce(patch->'mystery',g.mystery),
    detective_guest_id=coalesce((patch->>'detective_guest_id')::uuid,g.detective_guest_id),
    murderer_guest_id=coalesce((patch->>'murderer_guest_id')::uuid,g.murderer_guest_id)
  where id=gid returning * into g;
  return to_jsonb(g);
end $$;
