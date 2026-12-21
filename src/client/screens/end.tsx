"use client";

import { Notebook } from "../notebook";

import Link from "next/link";
import { useState } from "react";
import type { PublicGuest } from "@/server/view";
import type { GuestScreenProps } from "../types";
import { Board, Button, Clue, Hint, Label, Numbered, Panel, Problem, Sheet, Title, TopBar } from "../ui";
import { Face, Spotlight } from "../cast";
import { advanceWithCheck, HostFallback, ReviewNotes } from "./play";

const full = (g: PublicGuest | undefined) => (g ? `${g.name}${g.surname ? ` ${g.surname}` : ""}` : "someone");
const nameOf = (v: GuestScreenProps["v"]) =>
  "surname" in v.role ? `${v.you.name} ${v.role.surname}` : v.you.name;

/** The big "4 / 5 sealed" count, so the detective knows when to read the answer. */
function Sealed({ sealed, expected, waiting }: { sealed: number; expected: number; waiting: string[] }) {
  return (
    <section className="flex flex-col gap-2.5 border-t border-line pt-4">
      <Label>Answers locked in</Label>
      <div className="flex items-baseline gap-2.5">
        <span className="font-display text-[44px] font-bold leading-none">
          {sealed}
          <span className="text-faint"> / {expected}</span>
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden="true">
        {Array.from({ length: expected }, (_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < sealed ? "bg-red" : "bg-line"}`} />
        ))}
      </div>
      {waiting.length ? <Hint>Waiting on {waiting.join(", ")}.</Hint> : <Hint>Everyone has answered.</Hint>}
    </section>
  );
}

export function VotingScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const voting = v.voting!;
  const [choice, setChoice] = useState<string | null>(null);
  const named = v.guests.find((g) => g.id === voting.mine);
  const isDetective = v.role.kind === "detective";
  const top = <TopBar name={isDetective ? `${nameOf(v)} · detective` : nameOf(v)} right="ACCUSE"><Notebook key={v.you.id} v={v} /></TopBar>;

  const detectiveFoot = isDetective ? (
    <>
      <Sealed sealed={voting.sealed} expected={voting.expected} waiting={voting.waiting} />
      {voting.waiting.length ? <Hint>Missing votes count as wrong.</Hint> : null}
      <Button kind="primary" disabled={busy || !voting.mine} onClick={() => advanceWithCheck(v, act)}>
        Reveal the answer
      </Button>
      {!voting.mine ? <Hint>Lock in your own answer first.</Hint> : null}
    </>
  ) : null;

  if (voting.mine) {
    return (
      <Board settingName={v.settingName}>
        {top}
        {named && <Spotlight v={v} guest={named} caption="Your sealed accusation" />}
        <p className="text-center">Answer locked in.{isDetective ? "" : " Wait for the detective to reveal the answer."}</p>
        <Problem>{actionError}</Problem>
        {detectiveFoot}
        <HostFallback {...p} label="Reveal the answer now" />
      </Board>
    );
  }

  return (
    <Board settingName={v.settingName}>
      {top}
      <Title sub="Pick one suspect. Once you lock in your answer, you can’t change it.">
        Who did it?
      </Title>
      <ReviewNotes v={v} />
      <fieldset className={`m-0 grid grid-cols-2 gap-3 border-0 p-0 ${voting.suspects.length > 2 ? "min-[370px]:grid-cols-3" : ""}`}>
        <legend className="sr-only">Suspects</legend>
        {voting.suspects.map((s) => (
          <label
            key={s.id}
            className="suspect"
          >
            <input type="radio" name="suspect" id={`suspect-${s.id}`} disabled={busy} checked={choice === s.id} onChange={() => setChoice(s.id)} className="sr-only" />
            <Face v={v} guest={s} />
            <span>{full(s)}</span>
          </label>
        ))}
      </fieldset>
      <Problem>{actionError}</Problem>
      <Button kind="primary" disabled={busy || !choice} onClick={() => act("/vote", { suspectId: choice })}>
        {choice ? `Accuse ${full(v.guests.find(g => g.id === choice))}` : "Choose a suspect"}
      </Button>
      {detectiveFoot}
      <HostFallback {...p} label="Reveal the answer now" />
    </Board>
  );
}

export function RevealScreen({ v }: GuestScreenProps) {
  const r = v.reveal!;
  const names = v.guests.map((g) => g.name);
  const guestName = (id: string | null) => full(v.guests.find((g) => g.id === id));
  const culprit = <Spotlight v={v} guest={r.murderer} caption="The murderer" />;
  const playAgain = <>
    <Link className="text-center underline" href={"/account?room=" + v.code}>Save this game or view past games</Link>
    <Link className="rounded-md border border-line-strong px-4 py-3 text-center font-semibold" href="/new">Host another game</Link></>;
  const explanation = (
    <>
      <Sheet label="What happened"><Clue names={names}>{r.readAloud}</Clue></Sheet>
      <Panel label="How the clues fit"><Numbered items={r.howItFits} names={names} /></Panel>
      {playAgain}
    </>
  );
  const result = r.caught
    ? `${r.rightCount} of ${r.juryCount} named ${r.murderer.name}. Caught.`
    : `Only ${r.rightCount} of ${r.juryCount} named ${r.murderer.name}. They got away with it.`;

  const verdict = result + " The murderer’s vote doesn’t count.";

  if (v.role.kind === "detective") {
    return (
      <Board
        settingName={v.settingName}
        aside={
          <Panel label="How the clues fit">
            <Numbered items={r.howItFits} names={names} />
          </Panel>
        }
      >
        <TopBar name={`${nameOf(v)} · detective`} right="THE ANSWER"><Notebook key={v.you.id} v={v} /></TopBar>
        {culprit}
        <Hint>Read this to everyone.</Hint>
        <Sheet label="Read aloud">
          <Clue names={names}>{r.readAloud}</Clue>
        </Sheet>
        <Panel label="Who got it right">
          <ul className="m-0 flex list-none flex-col p-0 text-base">
            {r.tally.map((t) => (
              <li key={t.guestId} className="flex justify-between gap-3 border-b border-line py-2 last:border-0">
                <span>{guestName(t.guestId)}</span>
                <span className={t.right ? "font-semibold text-text" : "text-muted"}>
                  {t.named ? (t.right ? "Got it" : `Named ${guestName(t.named)}`) : "No answer"}
                </span>
              </li>
            ))}
          </ul>
        </Panel>
        <p className="m-0 font-display text-[24px] font-bold leading-snug">{verdict}</p>
        {playAgain}
      </Board>
    );
  }

  if (v.role.kind === "murderer") {
    return (
      <Board settingName={v.settingName}>
        <TopBar name={nameOf(v)} right="THE ANSWER"><Notebook key={v.you.id} v={v} /></TopBar>
        {culprit}
        <Title sub={verdict}>{r.caught ? "You've been caught" : "You got away with it"}</Title>
        {explanation}
      </Board>
    );
  }

  return (
    <Board settingName={v.settingName}>
      <TopBar name={nameOf(v)} right="THE ANSWER"><Notebook key={v.you.id} v={v} /></TopBar>
      {culprit}
      <p className="text-center text-xl">{r.youWereRight ? "You got it right." : "You were fooled."}</p>
      <Sheet label="The verdict">
        <p className="m-0 font-display text-[21px] font-medium leading-[1.38]">{verdict}</p>
      </Sheet>
      {explanation}
    </Board>
  );
}
