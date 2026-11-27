"use client";

import { useState } from "react";
import type { PublicGuest } from "@/server/view";
import type { GuestScreenProps } from "../types";
import { Board, Button, Clue, Hint, Paper, Problem, Tag, Title, TopBar } from "../ui";
import { HostFallback } from "./play";

const full = (g: PublicGuest | undefined) => (g ? `${g.name}${g.surname ? ` ${g.surname}` : ""}` : "someone");

export function VotingScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const voting = v.voting!;
  const [choice, setChoice] = useState<string | null>(null);
  const named = v.guests.find((g) => g.id === voting.mine);
  const isDetective = v.role.kind === "detective";

  const top = <TopBar left={v.title?.toUpperCase()} right={<Tag>ACCUSATIONS</Tag>} />;
  const detectiveFoot = isDetective ? (
    <>
      <Hint>
        {voting.sealed} of {voting.expected} answers sealed. Anyone who does not answer is counted as fooled.
      </Hint>
      <Button primary disabled={busy || !voting.mine} onClick={() => act("/advance", { from: { stage: v.stage, roomIndex: v.roomIndex } })}>
        Read the truth
      </Button>
      {!voting.mine ? <Hint>Seal your own answer first.</Hint> : null}
    </>
  ) : null;

  if (voting.mine) {
    return (
      <Board blood={4}>
        {top}
        <Title sub={`You named ${full(named)}. ${isDetective ? "" : "Eyes on the detective."}`}>Your answer is sealed</Title>
        <Problem>{actionError}</Problem>
        {detectiveFoot}
        <HostFallback {...p} label="Read the truth now" />
      </Board>
    );
  }

  return (
    <Board blood={4}>
      {top}
      <Title
        sub={
          v.role.kind === "murderer"
            ? "Name anyone but yourself. Your answer is not counted."
            : "One answer. Once sealed, it cannot be changed."
        }
      >
        Name the one responsible
      </Title>
      <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
        <legend className="sr-only">Suspects</legend>
        {voting.suspects.map((s) => (
          <label
            key={s.id}
            className={`flex min-h-[52px] cursor-pointer items-center gap-3 rounded-sm px-4 text-[17px] ${
              choice === s.id ? "bg-paper text-ink" : "border-[1.5px] border-chalk-dim bg-board text-chalk"
            }`}
          >
            <input type="radio" name="suspect" id={`suspect-${s.id}`} checked={choice === s.id} onChange={() => setChoice(s.id)} className="sr-only" />
            {full(s)}
          </label>
        ))}
      </fieldset>
      <Problem>{actionError}</Problem>
      <Button primary disabled={busy || !choice} onClick={() => act("/vote", { suspectId: choice })}>
        Seal my answer
      </Button>
      {detectiveFoot}
      <HostFallback {...p} label="Read the truth now" />
    </Board>
  );
}

export function RevealScreen({ v }: GuestScreenProps) {
  const r = v.reveal!;
  const nameOf = (id: string | null) => full(v.guests.find((g) => g.id === id));
  const verdict = r.caught
    ? `${r.rightCount} of ${r.juryCount} named ${r.murderer.name}. ${full(r.murderer)} is caught.`
    : `Only ${r.rightCount} of ${r.juryCount} named ${r.murderer.name}. ${full(r.murderer)} walks free.`;
  const top = <TopBar left={v.title?.toUpperCase()} right={<Tag>THE TRUTH</Tag>} />;

  if (v.role.kind === "detective") {
    return (
      <Board
        blood={4}
        aside={
          <>
            <Paper label="HOW THE PIECES FIT" tilt={1} light>
              <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[16px] leading-normal">
                {r.howItFits.map((x) => (
                  <li key={x} className="border-l-2 border-ink-soft pl-3">{x}</li>
                ))}
              </ul>
            </Paper>
          </>
        }
      >
        {top}
        <Title>Read this to the room</Title>
        <Paper label="READ ALOUD" stamp="CASE CLOSED">
          <Clue>{r.readAloud}</Clue>
        </Paper>
        <Paper label="WHO SAW THROUGH IT" tilt={-0.8}>
          <ul className="m-0 flex list-none flex-col p-0 text-[16px]">
            {r.tally.map((t) => (
              <li key={t.guestId} className="flex justify-between gap-3 border-b border-dashed border-ink-soft py-2 last:border-0">
                <span>{nameOf(t.guestId)}</span>
                <span className={t.right ? "text-ink" : "text-blood"}>{t.named ? (t.right ? "saw it" : `named ${nameOf(t.named)}`) : "no answer"}</span>
              </li>
            ))}
          </ul>
        </Paper>
        <p className="m-0 text-[20px] leading-snug">{verdict}</p>
      </Board>
    );
  }

  if (v.role.kind === "murderer") {
    return (
      <Board blood={4}>
        {top}
        <Title sub={verdict}>{r.caught ? "You are found out" : "You walk free"}</Title>
        <Hint>The detective has the full account.</Hint>
      </Board>
    );
  }

  return (
    <Board blood={4}>
      {top}
      <Title sub={`${r.youWereRight ? "You saw through it." : "You were fooled."} The detective has the full account.`}>
        It was {full(r.murderer)}
      </Title>
      <Paper label="THE VERDICT" stamp="CASE CLOSED">
        <Clue>{verdict}</Clue>
      </Paper>
    </Board>
  );
}
