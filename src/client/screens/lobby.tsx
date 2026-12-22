"use client";

import { useState } from "react";
import { JoinCode, ShareLink } from "../qr";
import { HowToPlay } from "../brief";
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
      <Title sub="Everyone scans the code or opens your link, then types their first name.">Guests are arriving</Title>
      {gathering}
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
      <div className="flex flex-col items-center gap-2 lg:hidden">
        <JoinCode code={v.code} />
        <ShareLink code={v.code} />
      </div>
      <div className="hidden justify-center lg:flex"><ShareLink code={v.code} /></div>
      <TVLink code={v.code} />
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
        <Hint>Your role will appear here. Keep your screen private when it arrives.</Hint>
        <HowToPlay label="While you wait · how to play" />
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
