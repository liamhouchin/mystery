"use client";

import { Notebook } from "../notebook";

import Link from "next/link";
import { useState } from "react";
import type { AwardKind, PublicGuest, RevealView } from "@/server/view";
import type { GuestScreenProps } from "../types";
import { Board, Button, Clue, Hint, Label, Marked, Numbered, Panel, Problem, Sheet, Title, Toggle, TopBar } from "../ui";
import { Face, Spotlight } from "../cast";
import { advanceWithCheck, HostFallback, moveFrom, ReviewNotes } from "./play";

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
        Get the answer
      </Button>
      {!voting.mine ? <Hint>Lock in your own answer first.</Hint> : null}
    </>
  ) : null;

  if (voting.mine) {
    return (
      <Board settingName={v.settingName}>
        {top}
        {named && <Spotlight v={v} guest={named} caption="Your sealed accusation" />}
        <p className="text-center">Answer locked in.{isDetective ? "" : " The detective will read the answer aloud."}</p>
        <Problem>{actionError}</Problem>
        {detectiveFoot}
        <HostFallback {...p} label="Close the vote" />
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
      <HostFallback {...p} label="Close the vote" />
    </Board>
  );
}

const AWARDS: Record<AwardKind, string> = {
  fooled_everyone: "Fooled everyone",
  first_right: "First to crack it",
  wrongly_accused: "Most wrongly accused",
};

/** How the evening went for one player. The culprit has no line in the tally. */
function personalResult(r: RevealView, playerId: string) {
  const ballot = r.tally.find((t) => t.guestId === playerId);
  if (!ballot) return r.caught ? "You’ve been caught." : "You got away with it.";
  if (ballot.right) return "You got it right.";
  return ballot.named ? "You were fooled." : "You didn’t vote.";
}

function verdictLine(r: RevealView) {
  const count = r.rightCount ? `${r.rightCount} of ${r.juryCount}` : "Nobody";
  return `${count} named ${r.murderer.name}. ${r.caught ? "Caught." : "They got away with it."}`;
}

/** The detective reads the answer aloud first. Everyone else gets the ending once they share it. */
export function RevealScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const r = v.reveal;
  const top = <TopBar name={v.role.kind === "detective" ? `${nameOf(v)} · detective` : nameOf(v)} right="THE ANSWER"><Notebook key={v.you.id} v={v} /></TopBar>;

  if (!r) {
    return (
      <Board settingName={v.settingName}>
        {top}
        <Title sub="Phones down. The answer will appear here when they’ve finished.">Listen to the detective</Title>
        <Problem>{actionError}</Problem>
        <HostFallback {...p} label="Show everyone the answer" />
      </Board>
    );
  }

  const names = v.guests.map((g) => g.name);
  if (!r.shown) {
    return (
      <Board settingName={v.settingName}>
        {top}
        <Title sub="Only you can see this. Read it slowly, then show everyone.">You have the answer</Title>
        <Sheet label="Read aloud"><Clue names={names}>{r.readAloud}</Clue></Sheet>
        <Problem>{actionError}</Problem>
        <Button kind="primary" disabled={busy} onClick={() => act("/advance", moveFrom(v))}>Show everyone</Button>
      </Board>
    );
  }

  const guestName = (id: string | null) => full(v.guests.find((g) => g.id === id));
  return (
    <Board settingName={v.settingName}>
      {top}
      <Spotlight v={v} guest={r.murderer} caption="The murderer" />
      <p className="m-0 text-center text-xl">{personalResult(r, v.you.id)}</p>
      <Sheet label={v.title ?? "What happened"}>
        <p className="m-0 font-display text-[21px] font-medium leading-[1.38]">
          {verdictLine(r)}
        </p>
        <p className="m-0 text-base leading-relaxed"><Marked text={r.readAloud} names={names} /></p>
      </Sheet>
      {r.awards.length ? (
        <ul className="awards">
          {r.awards.map((a) => (
            <li key={a.kind}>
              <span className="award-faces">
                {v.guests.filter((g) => a.guestIds.includes(g.id)).map((g) => <Face key={g.id} v={v} guest={g} />)}
              </span>
              <span><Label tone="amber">{AWARDS[a.kind]}</Label>
                <strong className="block font-display text-xl">{a.guestIds.map(guestName).join(", ")}</strong>
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <Panel label="Who accused whom">
        <ul className="m-0 flex list-none flex-col p-0 text-base">
          {r.tally.map((t) => (
            <li key={t.guestId} className="flex justify-between gap-3 border-b border-line py-2 last:border-0">
              <span>{guestName(t.guestId)}</span>
              <span className={`text-right ${t.right ? "font-semibold text-amber" : "text-muted"}`}>
                {t.named ? guestName(t.named) : "No\u00a0vote"}
              </span>
            </li>
          ))}
        </ul>
        <Hint>The murderer’s vote doesn’t count.</Hint>
      </Panel>
      <Panel label="Everyone’s secret card">
        <dl className="m-0 flex flex-col gap-4 text-base leading-relaxed">
          {r.secrets.map((x) => (
            <div key={x.guestId}>
              <dt className="font-semibold">{guestName(x.guestId)}</dt>
              <dd className="m-0 text-muted">“{x.text}”</dd>
            </div>
          ))}
        </dl>
      </Panel>
      <Toggle label="How the clues fit"><Numbered items={r.howItFits} names={names} /></Toggle>
      {v.accounts && <Link className="text-center underline" href={"/account?room=" + v.code}>Save this game or view past games</Link>}
      <Link className="flex min-h-[52px] items-center justify-center rounded-[var(--control-radius)] border border-line-strong px-4 font-semibold" href="/new">Host another game</Link>
    </Board>
  );
}
