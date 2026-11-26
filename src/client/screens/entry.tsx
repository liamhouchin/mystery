"use client";

import { useState } from "react";
import type { View } from "@/server/view";
import { api, setPending, setToken } from "../api";
import { Board, Button, Field, Hint, Paper, Problem, Title, Turning } from "../ui";

type Base = Extract<View, { auth: "none" }>;

/** Lobby: a new guest gives their first name and takes a seat. */
export function JoinScreen({ v, onDone }: { v: Base; onDone: () => void }) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const full = v.guests.length >= 8;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setProblem("A guest needs a name.");
    setBusy(true);
    const r = await api<{ token: string }>(`/${v.code}/join`, { body: { name: name.trim() } });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    setToken(v.code, r.data.token);
    onDone();
  }

  return (
    <Board>
      <Title sub={`To mourn ${v.victimName}. ${v.guests.length} of up to 8 guests have arrived.`}>You are invited</Title>
      {full ? (
        <Problem>The table is full. Eight guests at most.</Problem>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field id="guest-name" label="Your first name" value={name} onChange={setName} maxLength={24} autoFocus autoCapitalize="words" />
          <Problem>{problem}</Problem>
          <Button primary type="submit" disabled={busy}>Take your seat</Button>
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
      <Title sub="The evening has already begun. If you were here and lost your place, say who you are. The detective or the host will let you back in.">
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
      <Title sub={`You asked to come back in as ${v.requestedAs.name}.`}>A knock at the door</Title>
      <Paper label="WAITING">
        <p className="m-0 text-[17px] leading-normal">
          The detective or the host will see your request on their phone. Keep this page open; it will let you in the
          moment they do.
        </p>
      </Paper>
      <Turning lines={["Someone is coming to the door...", "Footsteps in the hall...", "A key turns..."]} />
    </Board>
  );
}

export function NotFoundScreen() {
  return (
    <Board>
      <Title sub="Check the code, or ask the host for the link again.">No gathering here</Title>
      <a href="/" className="mt-2 text-chalk underline underline-offset-4">Back to the front door</a>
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
    <div className="flex flex-col gap-2">
      <span className="text-xs tracking-[0.16em] text-chalk-dim">AT THE TABLE</span>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {names.map((n) => (
          <li
            key={n}
            className={`rounded-sm px-3 pb-1 pt-1.5 text-[14px] ${n === detective ? "bg-paper text-ink" : "border border-chalk-dim bg-board text-chalk"}`}
          >
            {n}
            {n === detective ? " · detective" : ""}
          </li>
        ))}
      </ul>
    </div>
  );
}
