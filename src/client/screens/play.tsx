"use client";

import { useEffect, useMemo, useState } from "react";
import { HousePlan } from "../plan";
import { JoinCode } from "../qr";
import type { GuestScreenProps, GuestView } from "../types";
import { Board, bloodLevel, Button, Clue, Hint, Note, Paper, Problem, Tag, Title, Toggle, TopBar } from "../ui";

export const HOUSE_RULES = [
  "Say only what you remember. Never invent events.",
  "Your secret is yours to keep or to trade.",
  "One guest among you may lie. That is their advantage.",
];

const fullName = (v: GuestView) => ("surname" in v.role ? `${v.you.name} ${v.role.surname}` : v.you.name);

function Rules({ readAloud = false }: { readAloud?: boolean }) {
  return (
    <Paper label={readAloud ? "READ THESE RULES TO THE ROOM" : "THE RULES OF THE HOUSE"} tilt={1}>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[16px] leading-normal">
        {HOUSE_RULES.map((r) => (
          <li key={r} className="border-l-2 border-ink-soft pl-3">{r}</li>
        ))}
      </ul>
    </Paper>
  );
}

/** The host's quiet way to move on if the detective's phone has died. */
export function HostFallback({ v, act, label }: GuestScreenProps & { label: string }) {
  if (!v.you.isHost || v.you.isDetective) return null;
  return (
    <Toggle label="IF THE DETECTIVE'S PHONE HAS DIED">
      <Hint>Only use this if the detective cannot. It moves everyone on.</Hint>
      <Button onClick={() => act("/advance", { from: { stage: v.stage, roomIndex: v.roomIndex } })}>{label}</Button>
    </Toggle>
  );
}

export function LetBackIn({ v }: { v: GuestView }) {
  if (!v.you.isHost && !v.you.isDetective) return null;
  return (
    <Toggle label="LET SOMEONE BACK IN">
      <Hint>A guest who lost their page scans this and picks their name. You will be asked to let them in.</Hint>
      <JoinCode code={v.code} />
    </Toggle>
  );
}

// ---------------------------------------------------------------------------

export function BriefScreen(p: GuestScreenProps) {
  const { v, act, busy, actionError } = p;
  const first = v.rooms[0]?.name.toLowerCase() ?? "first room";
  const top = <TopBar left={v.title?.toUpperCase()} right={<Tag>YOUR PART</Tag>} />;

  if (v.role.kind === "detective") {
    return (
      <Board>
        {top}
        <Title sub="You did not do it. You know nothing more than that.">{fullName(v)}, detective</Title>
        <Paper label="YOUR TASK" stamp="DETECTIVE">
          <p className="m-0 text-[17px] leading-normal">
            Lead the guests through {v.rooms.length} rooms. In each, read your lines aloud, ask your questions, and let
            them talk. Move on when the talk runs dry; the timer is only a guide. At the end, everyone names a culprit,
            you included, and you read the truth.
          </p>
        </Paper>
        <Rules readAloud />
        <Problem>{actionError}</Problem>
        <Button primary disabled={busy} onClick={() => act("/advance", { from: { stage: v.stage, roomIndex: v.roomIndex } })}>
          Begin in the {first}
        </Button>
        <LetBackIn v={v} />
      </Board>
    );
  }

  if (v.role.kind === "murderer") {
    return (
      <Board>
        {top}
        <Title sub={v.role.roleLine}>{fullName(v)}</Title>
        <Paper label="YOU ARE THE ONE RESPONSIBLE" stamp="CONFIDENTIAL">
          <Clue>{v.role.whatYouDid}</Clue>
        </Paper>
        <Paper label="YOUR ACCOUNT OF THE EVENING" tilt={1.2} light>
          <Clue>{v.role.coverStory}</Clue>
        </Paper>
        <Paper label="WHAT THEY MAY FIND" tilt={-0.8}>
          <Clue>{v.role.secret}</Clue>
        </Paper>
        <Paper label="HOW TO CARRY IT" tilt={1}>
          <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[16px] leading-normal">
            <li className="border-l-2 border-ink-soft pl-3">You alone may lie. Lie about little.</li>
            <li className="border-l-2 border-ink-soft pl-3">Never invent events for other guests.</li>
            <li className="border-l-2 border-ink-soft pl-3">A quiet word of advice will reach you in each room.</li>
          </ul>
        </Paper>
        <HousePlan rooms={v.rooms} current={-1} notes={{}} />
        <HostFallback {...p} label={`Begin in the ${first}`} />
      </Board>
    );
  }

  if (v.role.kind === "guest") {
    return (
      <Board>
        {top}
        <Title sub={v.role.roleLine}>{fullName(v)}</Title>
        <Paper label="YOUR SECRET" stamp="PRIVATE">
          <Clue>{v.role.secret}</Clue>
        </Paper>
        <Rules />
        <Hint>
          {v.you.isHost ? "You arranged the evening, but you know no more than anyone. " : ""}
          Your first recollection arrives in the {first}.
        </Hint>
        <HousePlan rooms={v.rooms} current={-1} notes={{}} />
        <HostFallback {...p} label={`Begin in the ${first}`} />
      </Board>
    );
  }
  return null;
}

// ---------------------------------------------------------------------------

function useRoomTimer(v: GuestView) {
  const offset = useMemo(() => new Date(v.serverNow).getTime() - Date.now(), [v.serverNow]);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!v.roomStartedAt) return null;
  const elapsed = (now + offset - new Date(v.roomStartedAt).getTime()) / 1000;
  return Math.round(v.minutesPerRoom * 60 - elapsed);
}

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
  const last = !next;
  const left = useRoomTimer(v);
  useWakeLock(v.role.kind === "detective");

  const header = (
    <>
      <TopBar left={v.title?.toUpperCase()} right={<Tag>ROOM {i + 1} OF {v.rooms.length}</Tag>} />
      <Title>{room?.name ?? "A room"}</Title>
    </>
  );
  const blood = bloodLevel(v.stage, i, v.rooms.length);
  const moveLabel = last ? "Call for accusations" : `Move the guests to the ${next.name.toLowerCase()}`;

  if (v.role.kind === "detective") {
    const r = v.role.room;
    return (
      <Board blood={blood}>
        {header}
        {left !== null ? (
          <div className="flex items-baseline justify-between gap-3">
            <span className="text-[40px] leading-none tabular-nums">
              {left > 0 ? `${String(Math.floor(left / 60)).padStart(2, "0")}:${String(left % 60).padStart(2, "0")}` : "00:00"}
            </span>
            <span className="text-right text-[13px] text-chalk-dim">{left > 0 ? "A guide, not a rule." : "Time to move on, when the talk is done."}</span>
          </div>
        ) : null}
        {r ? (
          <>
            <Paper label="READ ALOUD" stamp="DETECTIVE">
              <Clue>{r.readAloud}</Clue>
            </Paper>
            <Paper label="ASK THE ROOM" tilt={1} light>
              <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[17px] leading-normal">
                {r.questions.map((q) => (
                  <li key={q} className="border-l-2 border-ink-soft pl-3">{q}</li>
                ))}
              </ul>
            </Paper>
            {r.publicEvidence.map((e, j) => (
              <Paper key={j} label="FOR WHEN THE TALK SLOWS" stamp="EVIDENCE" tilt={j % 2 ? 1.2 : -0.8}>
                <Clue>{e}</Clue>
                <Note>Read it out to everyone.</Note>
              </Paper>
            ))}
          </>
        ) : null}
        <Problem>{actionError}</Problem>
        <Button primary disabled={busy} onClick={() => act("/advance", { from: { stage: v.stage, roomIndex: v.roomIndex } })}>{moveLabel}</Button>
        <Toggle label="THE HOUSE">
          <HousePlan rooms={v.rooms} current={i} notes={{}} />
        </Toggle>
        <LetBackIn v={v} />
      </Board>
    );
  }

  if (v.role.kind === "murderer") {
    const tip = v.role.tips[i];
    const notes = Object.fromEntries(v.role.tips.map((t) => [t.roomId, t.text]));
    return (
      <Board blood={blood}>
        {header}
        <Paper label="A QUIET WORD" stamp="FOR YOU ALONE">
          <Clue>{tip?.text}</Clue>
          <Note>Read it once. Then put your phone away.</Note>
        </Paper>
        <HousePlan rooms={v.rooms} current={i} notes={notes} noteLabel="Your advice" />
        <Toggle label="YOUR ACCOUNT OF THE EVENING">
          <Hint>{v.role.coverStory}</Hint>
        </Toggle>
        <Toggle label="WHAT YOU DID">
          <Hint>{v.role.whatYouDid}</Hint>
        </Toggle>
        <HostFallback {...p} label={moveLabel} />
        <LetBackIn v={v} />
      </Board>
    );
  }

  if (v.role.kind === "guest") {
    const clue = v.role.clues[i];
    const notes = Object.fromEntries(v.role.clues.map((c) => [c.roomId, c.text]));
    return (
      <Board blood={blood}>
        {header}
        <Paper label="YOU REMEMBER" stamp="WITNESS STATEMENT">
          <Clue>{clue?.text}</Clue>
          <Note>Statement {i + 1} of {v.rooms.length}. Read it once, then put your phone away and talk.</Note>
        </Paper>
        <HousePlan rooms={v.rooms} current={i} notes={notes} />
        <Toggle label="YOUR SECRET">
          <Hint>{v.role.secret}</Hint>
        </Toggle>
        <HostFallback {...p} label={moveLabel} />
        <LetBackIn v={v} />
      </Board>
    );
  }
  return null;
}
