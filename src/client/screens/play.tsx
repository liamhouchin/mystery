"use client";

import { useEffect, useState } from "react";
import type { Character } from "@/server/view";
import { Evidence, Spotlight } from "../cast";
import { HousePlan } from "../plan";
import { JoinCode } from "../qr";
import type { GuestScreenProps, GuestView } from "../types";
import { Board, Button, Clue, Hint, Label, Marked, Numbered, Panel, Problem, Sheet, Title, Toggle, TopBar } from "../ui";

/**
 * The brief and the rooms. A guest's screen and the culprit's screen have the
 * same parts in the same places, so nobody can tell them apart from across
 * the room. Only the detective's screen differs, and the detective is known.
 */

const DO = [
  "Talk. Make up anything you like about yourself: your past, your grudges, your feelings.",
  "Share what you remember when it helps you, or keep it back.",
];
const DONT = [
  "Don't read your screen out loud, show it, or describe what it tells you.",
  "Never contradict what you remember about tonight.",
];

function HowToPlay({ readAloud = false }: { readAloud?: boolean }) {
  return (
    <Panel label={readAloud ? "Read this to everyone" : "How to play"}>
      <div className="flex flex-col gap-2 text-[15px] leading-relaxed">
        {DO.map((t) => (
          <p key={t} className="m-0 flex gap-2.5"><span className="font-semibold text-text">Do</span><span>{t}</span></p>
        ))}
        {DONT.map((t) => (
          <p key={t} className="m-0 flex gap-2.5"><span className="font-semibold text-red">Don&apos;t</span><span>{t}</span></p>
        ))}
        <p className="m-0 text-muted">One player may lie about tonight. That&apos;s their advantage.</p>
      </div>
    </Panel>
  );
}

const fullName = (v: GuestView) => ("surname" in v.role ? `${v.you.name} ${v.role.surname}` : v.you.name);
const guestNames = (v: GuestView) => v.guests.map((g) => g.name);
const moveFrom = (v: GuestView) => ({ from: { stage: v.stage, roomIndex: v.roomIndex } });

function TalkAndAsk({ c, names }: { c: Character; names: string[] }) {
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

/** The same two closed sections for every guest. The culprit's secret section also holds what they did. */
function Private({ v, names }: { v: GuestView; names: string[] }) {
  if (v.role.kind !== "guest" && v.role.kind !== "murderer") return null;
  return (
    <div className="flex flex-col gap-2">
      <details className="evidence private-note">
        <summary>Your secret <small className="open-note">Tap to read</small><small className="close-note">Tap to hide</small></summary>
        <Sheet label={`Your secret · ${v.you.name}`}>
          <Clue names={names}>{v.role.secret}</Clue>
          <p className="border-t border-ink/20 pt-3 text-base">
            {v.role.kind === "murderer"
              ? `You did it. ${v.role.whatYouDid} Keep this to yourself.`
              : "You didn’t do it. Keep your secret to yourself until you decide who to trust."}
          </p>
        </Sheet>
      </details>
      <Toggle label="Your evening">
        <p className="m-0"><Marked text={v.role.evening} names={names} dark /></p>
        <p className="m-0 text-muted">This is your story. Stick to it.</p>
      </Toggle>
    </div>
  );
}

/** Only notes already released to this phone. */
export function ReviewNotes({ v }: { v: GuestView }) {
  const role = v.role;
  const notes = role.kind === "guest" ? role.clues : role.kind === "murderer" ? role.tips
    : role.kind === "detective" ? role.previousExhibits : [];
  if (!notes.length) return null;
  return (
    <Toggle label={role.kind === "detective" ? "Review earlier exhibits" : "Review your clues"}>
      {notes.map(({ roomId, text }, i) => (
        <Sheet key={i} label={v.rooms.find(r => r.id === roomId)?.name ?? "Evidence"}>
          <Clue names={guestNames(v)}>{text}</Clue>
        </Sheet>
      ))}
    </Toggle>
  );
}

/** The host's quiet way to move on if the detective's phone has died. */
export function HostFallback({ v, act, label }: GuestScreenProps & { label: string }) {
  if (!v.you.isHost || v.you.isDetective) return null;
  return (
    <Toggle label="If the detective's phone dies">
      <Hint>Only use this if the detective can&apos;t. It moves everyone on.</Hint>
      <Button onClick={() => act("/advance", moveFrom(v))}>{label}</Button>
    </Toggle>
  );
}

export function LetBackIn({ v }: { v: GuestView }) {
  if (!v.you.isHost && !v.you.isDetective) return null;
  return (
    <Toggle label="Let someone back in">
      <Hint>Anyone who lost their page scans this and taps their name. You&apos;ll be asked to let them in.</Hint>
      <JoinCode code={v.code} />
    </Toggle>
  );
}

// ---------------------------------------------------------------------------

export function BriefScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const me = v.guests.find(g => g.id === v.you.id)!;
  const first = v.rooms[0]?.name ?? "first room";
  const names = guestNames(v);

  if (v.role.kind === "detective") {
    return (
      <Board settingName={v.settingName} aside={<><HousePlan key={v.roomIndex} rooms={v.rooms} current={-1} notes={{}} names={names} /><LetBackIn v={v} /></>}>
        <TopBar name={`${fullName(v)} · detective`} right="YOUR PART" />
        <Spotlight v={v} guest={me} caption="The detective" />
        <Hint>You didn’t do it, and you don’t know who did.</Hint>
        <Sheet label="Your job">
          <p className="m-0 text-[17px] leading-relaxed">
            Lead everyone through {v.rooms.length} rooms. In each, read your lines, ask your questions, and let them talk.
            Move on when the talk runs dry; the timer is only a guide. At the end everyone names a suspect, you too, and you
            read out the answer.
          </p>
        </Sheet>
        <HowToPlay readAloud />
        <Problem>{actionError}</Problem>
        <Button kind="primary" disabled={busy} onClick={() => act("/advance", moveFrom(v))}>
          Start in the {first}
        </Button>
      </Board>
    );
  }

  if (v.role.kind !== "guest" && v.role.kind !== "murderer") return null;
  const c = v.role;
  return (
    <Board settingName={v.settingName}
      aside={<><HousePlan key={v.roomIndex} rooms={v.rooms} current={-1} notes={{}} names={names} /><HostFallback {...p} label={`Start in ${first}`} /></>}
    >
      <TopBar name={fullName(v)} right="YOUR PART" />
      <Spotlight v={v} guest={me} caption="Your character" />
      <p className="text-center text-lg">{c.roleLine}</p>
      <Hint>Open your secret privately before you begin.</Hint>
      <Private key={`private-${v.roomIndex}`} v={v} names={names} />
      <Panel label="Who you are">
        <p className="m-0 text-base leading-relaxed">{c.personality}</p>
      </Panel>
      <TalkAndAsk c={c} names={names} />
      <HowToPlay />
      <Hint>{v.you.isHost ? "You set up the game, but you know no more than anyone. " : ""}Wait for the detective to open {v.rooms[0]?.name ?? "the first room"}. Your clue will appear here.</Hint>
    </Board>
  );
}

// ---------------------------------------------------------------------------

function useRoomTimer(v: GuestView) {
  const serverTime = Date.parse(v.serverNow);
  const [tick, setTick] = useState({ serverTime, elapsed: 0 });
  useEffect(() => {
    const start = Date.now();
    const t = setInterval(() => setTick({ serverTime, elapsed: Date.now() - start }), 1000);
    return () => clearInterval(t);
  }, [serverTime]);
  const now = serverTime + (tick.serverTime === serverTime ? tick.elapsed : 0);
  if (!v.roomStartedAt) return null;
  const left = Math.round(v.minutesPerRoom * 60 - (now - new Date(v.roomStartedAt).getTime()) / 1000);
  return Math.max(0, left);
}
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

/** Keeps the detective's screen awake during rooms, where the browser allows. */
function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    const get = async () => {
      try {
        lock = await (navigator as unknown as { wakeLock: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock.request("screen");
      } catch {
        /* refused; the screen may dim */
      }
    };
    get();
    const again = () => document.visibilityState === "visible" && get();
    document.addEventListener("visibilitychange", again);
    return () => {
      document.removeEventListener("visibilitychange", again);
      lock?.release().catch(() => {});
    };
  }, [on]);
}

export function RoomScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const i = v.roomIndex;
  const room = v.rooms[i];
  const next = v.rooms[i + 1];
  const left = useRoomTimer(v);
  const names = guestNames(v);
  useWakeLock(v.role.kind === "detective");
  const where = `ROOM ${i + 1}/${v.rooms.length}`;
  const moveLabel = next ? `Move everyone to ${next.name}` : "Time to accuse";

  if (v.role.kind === "detective") {
    const r = v.role.room;
    return (
      <Board settingName={v.settingName} aside={<><HousePlan key={v.roomIndex} rooms={v.rooms} current={i} notes={{}} names={names} /><LetBackIn v={v} /></>}>
        <TopBar name={`${fullName(v)} · detective`} right={where} />
        <div className="flex items-end justify-between gap-3">
          <Title>{room?.name ?? "A room"}</Title>
          {left !== null ? <span className={`pb-1 font-mono text-[28px] leading-none tabular-nums ${left === 0 ? "text-red" : ""}`}>{clock(left)}</span> : null}
        </div>
        {r ? (
          <>
            <Sheet label="Read aloud">
              <Clue names={names}>{r.readAloud}</Clue>
            </Sheet>
            <section className="flex flex-col gap-2.5">
              <Label>Ask the room</Label>
              <Numbered items={r.questions} names={names} />
            </section>
            {r.publicEvidence.map((e, j) => (
              <Evidence key={`${i}-${j}`} index={j + i + 1} text={e} names={names}
                label={`Exhibit ${j + 1} · Read when talk slows`} />
            ))}
          </>
        ) : null}
        <ReviewNotes key={`history-${i}`} v={v} />
        <Problem>{actionError}</Problem>
        <div className="flex flex-col gap-2">
          <div className="flex justify-between gap-3 text-[13px] text-muted">
            <span>{next ? `Next: ${next.name}` : "Last room"}</span>
            <span>Move when the talk dries up</span>
          </div>
          <Button kind="primary" disabled={busy} onClick={() => act("/advance", moveFrom(v))}>{moveLabel}</Button>
        </div>
      </Board>
    );
  }

  if (v.role.kind !== "guest" && v.role.kind !== "murderer") return null;
  const role = v.role;
  const notes = Object.fromEntries((role.kind === "guest" ? role.clues : role.tips).map((x) => [x.roomId, x.text]));
  const text = notes[room?.id ?? ""] ?? "";
  return (
    <Board settingName={v.settingName}
      aside={<><HousePlan key={v.roomIndex} rooms={v.rooms} current={i} notes={notes} names={names} /><HostFallback {...p} label={moveLabel} /><LetBackIn v={v} /></>}
    >
      <TopBar name={fullName(v)} right={left !== null ? `${where} · ${clock(left)}` : where} />
      <Title>{room?.name ?? "A room"}</Title>
      <Evidence key={i} index={i} text={text} names={names} label="Your private clue" />
      <Hint>Read it, then put your phone down and talk.</Hint>
      <Problem>{actionError}</Problem>
      <Private key={`private-${v.roomIndex}`} v={v} names={names} />
    </Board>
  );
}
