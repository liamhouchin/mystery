"use client";

import { useState } from "react";
import { JoinCode } from "../qr";
import type { GuestScreenProps } from "../types";
import { Board, Button, Hint, Label, Panel, Problem, Title, TopBar, Turning } from "../ui";
import { Gathering } from "../cast";

export function LobbyScreen({ v, act, busy, actionError }: GuestScreenProps) {
  const detective = v.guests.find((g) => g.id === v.detectiveId);
  const gathering = <Gathering {...{ v, act, busy, actionError }} />;
  const enough = v.guests.length >= 4 && v.guests.length <= 8;

  if (!v.you.isHost) {
    return (
      <Board settingName={v.settingName}>
        <TopBar name={v.you.name} right={v.settingName.toUpperCase()} />
        <Title
          sub={
            detective?.id === v.you.id
              ? "You've been chosen as detective. You'll lead everyone from room to room."
              : "You're in. The game starts when the host is ready."
          }
        >
          Welcome, {v.you.name}
        </Title>
        {gathering}
        {v.generation.failed ? (
          <Problem>{v.generation.canRetry ? "The host can try writing the story again." : "Ask the host for a new game code."}</Problem>
        ) : <Hint>{!enough ? "Waiting for at least four players." : !detective ? "Waiting for the host to choose a detective." : "The host can start now. Your role will appear here."}</Hint>}
      </Board>
    );
  }

  return (
    <Board settingName={v.settingName} aside={<div className="hidden lg:block"><JoinCode code={v.code} /></div>}>
      <TopBar name={v.you.name} right={v.settingName.toUpperCase()} />
      <Title sub="Everyone scans the code on their own phone and types their first name.">Guests are arriving</Title>
      {gathering}
      <div className="lg:hidden">
        <JoinCode code={v.code} />
      </div>

      <TVLink code={v.code} />
      <details>
        <summary className="cursor-pointer">Remove a guest</summary>
        <div className="mt-2 flex flex-col gap-2">
          {v.guests.filter(g => g.id !== v.you.id).map(g => (
            <Button key={g.id} disabled={busy} onClick={() => {
              if (window.confirm(`Remove ${g.name} from the lobby?`)) act("/remove", { guestId: g.id });
            }}>Remove {g.name}</Button>
          ))}
        </div>
      </details>
      <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
        <legend className="mb-1 p-0">
          <Label>Who&apos;s the detective?</Label>
        </legend>
        <Hint>Pick together. The detective is innocent, runs the game, and reads the answer at the end.</Hint>
        <div className="mt-1 grid grid-cols-2 gap-2">
          {v.guests.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === v.detectiveId}
              disabled={busy}
              onClick={() => act("/detective", { guestId: g.id })}
              className={`min-h-[48px] rounded-md px-2 font-sans text-[15px] ${
                g.id === v.detectiveId ? "border-0 bg-text font-semibold text-desk" : "border border-line-strong bg-desk text-text"
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      </fieldset>

      {v.generation.failed ? (
        <Problem>
          {v.generation.canRetry ? "The story didn't come together. Try again for a new one." : "The story didn't come together tonight. Start a new game and try once more."}
        </Problem>
      ) : null}
      <Problem>{actionError}</Problem>
      {!enough ? <Hint>You need 4 to 8 players. {v.guests.length} so far.</Hint> : !detective ? <Hint>Pick a detective to start.</Hint> : null}
      <Button
        kind="primary"
        disabled={busy || !enough || !detective || (v.generation.failed && !v.generation.canRetry)}
        onClick={() => act("/generate")}
      >
        Start the game
      </Button>
      <Hint>Once the story is written, nobody else can join.</Hint>
    </Board>
  );
}

const WRITING = [
  "Writing your mystery...",
  "Hiding the clues...",
  "Setting the scene...",
];

export function GeneratingScreen({ v }: GuestScreenProps) {
  return (
    <Board settingName={v.settingName}>
      <TopBar name={v.you.name} right={v.settingName.toUpperCase()} />
      <div className="flex flex-1 flex-col items-center justify-center gap-6 py-10">
        <Turning lines={WRITING} />
        <Panel>
          <p className="m-0 text-[15px] leading-relaxed text-muted">
            Your role will appear here. Keep your screen private when it arrives.
          </p>
        </Panel>
      </div>
    </Board>
  );
}

function TVLink({ code }: { code: string }) {
  const path = `/g/${code}/tv`;
  const [label, setLabel] = useState("Copy link");
  return (
    <div className="flex items-center justify-between text-sm text-muted">
      <a className="underline" href={path} target="_blank" rel="noopener noreferrer">Open the TV view</a>
      <button type="button" className="py-2 underline" onClick={async () => {
        const url = new URL(path, location.origin).href;
        try {
          await navigator.clipboard.writeText(url);
          setLabel("Copied");
          setTimeout(() => setLabel("Copy link"), 2000);
        } catch {
          window.prompt("Copy the TV link", url);
        }
      }}>{label}</button>
    </div>
  );
}
