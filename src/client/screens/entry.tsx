"use client";

import Link from "next/link";
import { useState } from "react";
import type { View } from "@/server/view";
import { api, setPending, setToken } from "../api";
import { Board, Button, Field, Hint, Label, Panel, Problem, Title, TopBar, Turning } from "../ui";

type Base = Extract<View, { auth: "none" }>;

/** Lobby: a new guest gives their first name and takes a seat. */
export function JoinScreen({ v, onDone }: { v: Base; onDone: () => void }) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const full = v.guests.length >= 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setProblem("Type your first name.");
    setBusy(true);
    const r = await api<{ token: string }>(`/${v.code}/join`, { body: { name: name.trim() } });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    setToken(v.code, r.data.token);
    onDone();
  }

  return (
    <Board settingName={v.settingName}>
      <TopBar right={v.settingName.toUpperCase()} />
      <div className="cast-art" aria-hidden="true" />
      <Title sub={`A murder mystery for tonight. ${v.victimName} is about to die, and one of you did it.`}>You&apos;re invited</Title>
      {full ? (
        <Problem>The table is full. Eight guests at most.</Problem>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field id="guest-name" label="Your first name" value={name} onChange={setName} maxLength={24} autoFocus autoCapitalize="words" />
          <Problem>{problem}</Problem>
          <Button kind="primary" type="submit" disabled={busy}>Join</Button>
        </form>
      )}
      <GuestList names={v.guests.map((g) => g.name)} />
    </Board>
  );
}

/** After the start: a guest who lost their page picks who they are and waits to be let in. */
export function RejoinScreen({ v, onDone }: { v: Base; onDone: () => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function pick(guestId: string) {
    setBusy(true);
    const r = await api<{ token: string }>(`/${v.code}/rejoin`, { body: { guestId } });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    setPending(v.code, r.data.token);
    onDone();
  }

  return (
    <Board>
      <TopBar />
      <Title sub="The game has started. If you were playing and lost your place, tap your name. The detective or host will let you back in.">
        Which guest are you?
      </Title>
      <div className="flex flex-col gap-2">
        {v.guests.map((g) => (
          <Button key={g.id} onClick={() => pick(g.id)} disabled={busy}>
            {g.name}
            {g.surname ? ` ${g.surname}` : ""}
          </Button>
        ))}
      </div>
      <Problem>{problem}</Problem>
    </Board>
  );
}

export function PendingScreen({ v }: { v: Extract<View, { auth: "pending" }> }) {
  return (
    <Board>
      <TopBar />
      <Title sub={`You asked to come back in as ${v.requestedAs.name}.`}>Waiting at the door</Title>
      <Panel>
        <p className="m-0 text-base leading-relaxed">
          The detective or host will see your request on their phone. Keep this page open; you&apos;re back in the moment they tap it.
        </p>
      </Panel>
      <Turning lines={["Someone's coming to the door...", "Footsteps in the hall...", "A key turns..."]} />
    </Board>
  );
}

export function NotFoundScreen() {
  return (
    <Board>
      <TopBar />
      <Title sub="Check the code, or ask the host to send the link again.">No game with that code</Title>
      <Link href="/" className="text-text underline underline-offset-4">Back to the start</Link>
    </Board>
  );
}

export function LoadingScreen() {
  return (
    <Board>
      <div className="flex flex-1 items-center justify-center">
        <Hint>Opening the door...</Hint>
      </div>
    </Board>
  );
}

export function GuestList({ names, detective }: { names: string[]; detective?: string | null }) {
  return (
    <div className="flex flex-col gap-2.5">
      <Label>Here so far · {names.length}</Label>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {names.map((n) => (
          <li
            key={n}
            className={`rounded-full px-3.5 py-1.5 text-[15px] ${n === detective ? "bg-text font-semibold text-desk" : "border border-line-strong text-text"}`}
          >
            {n}
            {n === detective ? " · detective" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
