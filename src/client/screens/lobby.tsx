"use client";

import type { GuestScreenProps } from "../types";
import { JoinCode } from "../qr";
import { Board, Button, Hint, Paper, Problem, Title, TopBar, Turning } from "../ui";
import { GuestList } from "./entry";

export function LobbyScreen({ v, act, busy, actionError }: GuestScreenProps) {
  const detective = v.guests.find((g) => g.id === v.detectiveId);
  const names = v.guests.map((g) => g.name);
  const enough = v.guests.length >= 4 && v.guests.length <= 8;

  if (!v.you.isHost) {
    return (
      <Board>
        <TopBar left="THE GATHERING" />
        <Title sub={detective?.id === v.you.id ? "The guests have named you detective. You will lead them from room to room." : "Find a drink. The evening begins when the host is ready."}>
          You are expected, {v.you.name}
        </Title>
        <GuestList names={names} detective={detective?.name} />
        {v.generation.failed ? <Problem>The story would not come together. The host will try again.</Problem> : null}
      </Board>
    );
  }

  return (
    <Board aside={<div className="hidden lg:block"><JoinCode code={v.code} /></div>}>
      <TopBar left="THE GATHERING" />
      <Title sub="Each guest scans the code and gives their own first name.">Guests are arriving</Title>
      <div className="lg:hidden">
        <JoinCode code={v.code} />
      </div>
      <GuestList names={names} detective={detective?.name} />

      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="mb-1 p-0 text-xs tracking-[0.16em] text-chalk-dim">WHO LEADS AS DETECTIVE TONIGHT</legend>
        <Hint>Choose together. The detective is innocent, asks the questions and reads the truth at the end. Anyone can be chosen, you included.</Hint>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {v.guests.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === v.detectiveId}
              disabled={busy}
              onClick={() => act("/detective", { guestId: g.id })}
              className={`min-h-[48px] rounded-sm px-2 font-type text-[15px] ${
                g.id === v.detectiveId ? "bg-paper text-ink" : "border-[1.5px] border-chalk-dim bg-board text-chalk"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </fieldset>

      {v.generation.failed ? (
        <Problem>
          {v.generation.canRetry
            ? "The story would not come together. Try again; a new one will be written."
            : "The story would not come together tonight. Start a new gathering and try once more."}
        </Problem>
      ) : null}
      <Problem>{actionError}</Problem>
      {!enough ? <Hint>A gathering needs four to eight guests. {v.guests.length} so far.</Hint> : !detective ? <Hint>Choose a detective to begin.</Hint> : null}
      <Button
        primary
        disabled={busy || !enough || !detective || (v.generation.failed && !v.generation.canRetry)}
        onClick={() => act("/generate")}
      >
        Summon the mystery
      </Button>
      <Hint>Once it is written, nobody else can join.</Hint>
    </Board>
  );
}

const WRITING = [
  "A story takes shape...",
  "Old debts are remembered...",
  "Someone settles on a lie...",
  "The candles burn down...",
  "The house falls quiet...",
];

export function GeneratingScreen({ v }: GuestScreenProps) {
  return (
    <Board>
      <TopBar left="THE GATHERING" />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10">
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#efe3c4" strokeWidth="1.4" aria-hidden="true" className="animate-pulse">
          <path d="M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9" />
        </svg>
        <Turning lines={WRITING} />
        <Paper tilt={-1}>
          <p className="m-0 text-[15px] leading-normal">
            The mystery is being written for {v.guests.length} guests. It takes a minute or two.
            {v.you.isHost ? " Nothing of the story will be shown to you here; you play like everyone else." : " Keep your phone close."}
          </p>
        </Paper>
      </div>
    </Board>
  );
}
