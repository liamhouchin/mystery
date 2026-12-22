"use client";

import type { Character } from "@/server/view";
import type { GuestView } from "./types";
import { Label, Marked, Numbered, Panel, Sheet, Toggle } from "./ui";

const Answer = ({ q, a }: { q: string; a: string }) => (
  <details className="group border-b border-line last:border-b-0">
    <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-2 py-2 text-sm font-medium">
      {q}
      <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-90">›</span>
    </summary>
    <p className="m-0 pb-3 text-[15px] leading-relaxed">{a}</p>
  </details>
);

/**
 * A closed list of prewritten answers about your own character, then the shared rules.
 * It comes from the server already scoped to your seat and the current stage, and it is
 * the same shape for a guest, the culprit and the detective.
 */
export function Questions({ v }: { v: GuestView }) {
  const faq = v.faq;
  if (!faq || (!faq.character.length && !faq.rules.length)) return null;
  return (
    <Toggle label="Questions about your character">
      {faq.character.length ? (
        <div className="flex flex-col">{faq.character.map(i => <Answer key={i.q} {...i} />)}</div>
      ) : null}
      {faq.rules.length ? (
        <>
          <Label>How the game works</Label>
          <div className="flex flex-col">{faq.rules.map(i => <Answer key={i.q} {...i} />)}</div>
        </>
      ) : null}
    </Toggle>
  );
}

/**
 * The two-minute brief, in parts a casual player can take in at once.
 * Everything here is built from the same fields for a guest and for the
 * culprit, so the two screens have the same parts in the same places. Words
 * that differ between them sit on paper sheets, the way the secret already does.
 */

type Private = Extract<GuestView["role"], { kind: "guest" | "murderer" }>;

/** What this player is trying to do. Shown only on paper. */
export const aim = (role: Private) =>
  role.kind === "murderer"
    ? "Your aim: don’t get caught. Share your clue every round and stick to your cover story."
    : "Your aim: work out who did it. Share your clue every round.";

export function WhatWeKnow({ v, readAloud = false }: { v: GuestView; readAloud?: boolean }) {
  const tie = v.victimTie.trim().replace(/\.$/, "").replace(/^./, c => c.toLowerCase());
  const staff = v.staff.map(s => `${s.name}, the ${s.role.toLowerCase()}`);
  const body = (
    <>
      <p className="m-0 text-base leading-relaxed">
        <strong className="font-semibold">{v.victimName}</strong>{tie ? `, ${tie},` : ""} is dead.
        Everyone here was in the house tonight.
      </p>
      {staff.length ? <p className="m-0 text-base leading-relaxed">Also in the house: {staff.join("; ")}.</p> : null}
      <p className="m-0 text-base leading-relaxed">The detective’s first introduction says where and when it was found.</p>
    </>
  );
  return readAloud ? <Sheet label="What we know · read this to everyone">{body}</Sheet> : <Panel label="What we know">{body}</Panel>;
}

export function TalkAndAsk({ c, names }: { c: Character; names: string[] }) {
  return (
    <>
      {c.talkAbout.length ? (
        <section className="flex flex-col gap-2.5">
          <Label>Talk about</Label>
          <Numbered items={c.talkAbout} names={names} />
        </section>
      ) : null}
      {c.ask ? (
        <Panel label="Ask someone">
          <p className="m-0 text-base leading-relaxed">
            Ask <strong className="font-semibold">{c.ask.name}</strong>: <Marked text={c.ask.question} names={names} dark />
          </p>
        </Panel>
      ) : null}
    </>
  );
}

/** Behaviour cues. The same words for everyone; the lying line points at the secret page. */
export function HowToPlay({ readAloud = false, label }: { readAloud?: boolean; label?: string }) {
  return (
    <Panel label={label ?? (readAloud ? "How to play · read this to everyone" : "3 · How to play")}>
      <p className="m-0"><strong className="font-semibold">Share:</strong> share your clue every round. Guard your secret until someone asks the right question.</p>
      <p className="m-0"><strong className="font-semibold">Invent freely:</strong> your mood, your habits, small talk, your past before tonight.</p>
      <p className="m-0"><strong className="font-semibold">Never change:</strong> your clues, the times you gave, or anything in your alibi.</p>
      <p className="m-0"><strong className="font-semibold">Lying:</strong> one person here may lie about tonight. If it’s you, your secret page says so.</p>
    </Panel>
  );
}

/** Name, traits, alibi and aim on one closed card. One tap in any room. */
export function PocketCard({ v, role, names }: { v: GuestView; role: Private; names: string[] }) {
  const full = `${v.you.name} ${role.surname}`;
  return (
    <Toggle label="Your character">
      <p className="m-0"><strong className="font-semibold">{full}</strong>, {role.roleLine}</p>
      <p className="m-0"><span className="text-muted">Manner: </span>{role.personality}</p>
      <Sheet label="Your alibi and aim">
        <p className="m-0 text-base"><Marked text={role.evening} names={names} /></p>
        <p className="m-0 border-t border-ink/20 pt-3 text-base">{aim(role)}</p>
      </Sheet>
      <TalkAndAsk c={role} names={names} />
      <Questions v={v} />
    </Toggle>
  );
}
