"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { BriefScreen, RoomScreen } from "./screens/play";
import { GeneratingScreen, LobbyScreen } from "./screens/lobby";
import { JoinScreen, LoadingScreen, NotFoundScreen, PendingScreen, RejoinScreen } from "./screens/entry";
import { RevealScreen, VotingScreen } from "./screens/end";
import type { GuestScreenProps, GuestView } from "./types";
import { useGame } from "./useGame";

/** One address per game. Whatever the stage, this page shows it. */
export function Game({ code }: { code: string }) {
  const g = useGame(code);
  const { view: v } = g;

  if (g.notFound) return <NotFoundScreen />;
  if (!v) return <LoadingScreen reconnecting={g.reconnecting} />;

  let screen: ReactNode;
  if (v.auth === "none") {
    screen = v.stage === "lobby" ? <JoinScreen v={v} onDone={g.refresh} /> : <RejoinScreen v={v} onDone={g.refresh} />;
  } else if (v.auth === "pending") {
    screen = <PendingScreen v={v} cancel={() => g.act("/rejoin/cancel")} error={g.actionError} />;
  } else {
    const props: GuestScreenProps = { v, act: g.act, busy: g.busy, actionError: g.actionError };
    screen = (
      <>
        <MoveCue v={v} />
        <Knocks v={v} act={g.act} />
        {g.rejoinError && <div role="alert" className="text-center">{g.rejoinError}</div>}
        {v.stage === "lobby" ? <LobbyScreen {...props} />
          : v.stage === "generating" ? <GeneratingScreen {...props} />
          : v.stage === "briefs" ? <BriefScreen {...props} />
          : v.stage === "room" ? <RoomScreen {...props} />
          : v.stage === "voting" ? <VotingScreen {...props} />
          : <RevealScreen {...props} />}
      </>
    );
  }

  return (
    <>
      {g.reconnecting ? (
        <div
          role="status"
          className="fixed left-1/2 z-50 -translate-x-1/2 rounded-full bg-text px-3.5 py-1.5 text-xs font-semibold text-desk"
          style={{ top: "calc(env(safe-area-inset-top, 0px) + 8px)" }}
        >
          Reconnecting...
        </div>
      ) : null}
      {screen}
    </>
  );
}

/**
 * When the evening moves on, every phone shows where everyone is going for a
 * moment, so nobody thinks their phone is stuck and refreshes.
 */
function MoveCue({ v }: { v: GuestView }) {
  const key = `${v.stage}:${v.roomIndex}`;
  const last = useRef<string | null>(null);
  const latest = useRef(v);
  useEffect(() => { latest.current = v; }, [v]);
  const [cue, setCue] = useState<{ eyebrow: string; line: string; n: number } | null>(null);

  // Runs only when the stage or room changes, not on every poll.
  useEffect(() => {
    const before = last.current;
    last.current = key;
    if (before === null || before === key) return; // first load: no cue
    window.scrollTo(0, 0);
    const now = latest.current;
    const room = now.rooms[now.roomIndex];
    let next: { eyebrow: string; line: string } | null = null;
    if (now.stage === "room" && room) next = { eyebrow: `Room ${now.roomIndex + 1} of ${now.rooms.length}`, line: `${room.name}` };
    else if (now.stage === "briefs") next = { eyebrow: "The story is ready", line: "Read who you are" };
    else if (now.stage === "voting") next = { eyebrow: "Time to accuse", line: "Who did it?" };
    else if (now.stage === "reveal") next = now.reveal?.shown
      ? { eyebrow: "Case closed", line: now.title ?? "The answer" }
      : { eyebrow: "The votes are in", line: "Listen to the detective" };
    if (next) setCue((c) => ({ ...next!, n: (c?.n ?? 0) + 1 }));
  }, [key]);

  useEffect(() => {
    if (!cue) return;
    const t = setTimeout(() => setCue(null), 1600);
    return () => clearTimeout(t);
  }, [cue]);

  if (!cue) return null;
  return (
    <div
      key={cue.n}
      role="status"
      className="cue pointer-events-none fixed inset-x-0 top-20 z-[60] mx-auto w-fit max-w-[92vw] rounded-md border border-line bg-desk px-5 py-2 text-center shadow-lg"
    >
      <span className="font-mono text-xs uppercase tracking-[0.12em] text-red">{cue.eyebrow}</span>
      <p className="m-0 font-display text-[20px] font-bold leading-tight [text-wrap:balance]">{cue.line}</p>
    </div>
  );
}

/** Guests asking to come back in, shown to whoever may let them. */
function Knocks({ v, act }: { v: GuestView; act: GuestScreenProps["act"] }) {
  if (!v.rejoinRequests.length) return null;
  return (
    <div className="sticky z-40 mx-auto flex max-h-[50dvh] overflow-y-auto w-full max-w-[440px] flex-col gap-2 px-5 pt-3" style={{ top: "env(safe-area-inset-top, 0px)" }}>
      {v.rejoinRequests.map((g) => (
        <div key={g.requestId} role="alert" className="flex flex-col gap-2.5 rounded-md bg-paper p-3.5 text-ink">
          <p className="m-0 text-[15px] font-medium">{g.own ? "Someone is asking to join as you." : `${g.name} wants to come back in.`} Match code <strong>{g.shortCode}</strong>.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => act("/rejoin/answer", { requestId: g.requestId, approve: false })} className="min-h-[44px] flex-1 rounded-md border border-ink bg-transparent font-sans text-sm font-semibold text-ink">
              {g.own ? "That’s not me" : "Refuse"}
            </button>
            <button type="button" disabled={g.waiting} onClick={() => act("/rejoin/answer", { requestId: g.requestId, approve: true })} className="min-h-[44px] flex-1 rounded-md border-0 bg-red font-sans text-sm font-semibold text-white">
              {g.waiting ? "Waiting for approval" : g.own ? "That’s me" : `Let ${g.name} in`}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
