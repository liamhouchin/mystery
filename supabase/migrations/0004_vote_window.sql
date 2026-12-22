-- Serialize the final vote with the game update that reveals the answer.
create or replace function public.check_vote_window()
returns trigger language plpgsql set search_path = '' as $$
begin
  perform 1 from public.games where id = new.game_id and stage = 'voting' for update;
  if not found then
    raise exception 'Voting is closed' using errcode = 'P4004';
  end if;
  return new;
end;
$$;

drop trigger if exists check_vote_window on public.votes;
create trigger check_vote_window before insert on public.votes
for each row execute function public.check_vote_window();
