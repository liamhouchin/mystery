"use client";

import { useEffect, useState } from "react";
import type { TVView } from "@/server/view";
import { Portrait } from "./cast";

function Timer({ seconds }: { seconds: number }) {
  const left = Math.max(0, Math.ceil(seconds));
  return (
    <div role="timer" className="font-mono text-[2.7em] leading-none text-amber">
      {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </div>
  );
}

export function Television({ code }: { code: string }) {
  const [view, setView] = useState<TVView>();
  const [message, setMessage] = useState("Opening the case…");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let deadline = 0;
    const tick = () => setSeconds((deadline - Date.now()) / 1000);
    async function refresh() {
      if (pending) return;
      pending = true;
      try {
        const response = await fetch(`/api/games/${encodeURIComponent(code)}/tv`, {
          cache: "no-store", credentials: "omit",
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]),
        });
        if (response.status === 404) {
          setView(undefined);
          setMessage("Game not found. Check the TV link.");
          return;
        }
        if (!response.ok) throw new Error();
        const board: TVView = await response.json();
        if (controller.signal.aborted) return;
        if (board.roomStartedAt) {
          deadline = Date.now() + board.minutesPerRoom * 60000
            - (Date.parse(board.serverNow) - Date.parse(board.roomStartedAt));
          tick();
        }
        setView(board);
        setMessage("");
      } catch {
        if (!controller.signal.aborted) setMessage("Reconnecting…");
      } finally {
        pending = false;
      }
    }
    void refresh();
    const poll = setInterval(refresh, 3000);
    const clock = setInterval(() => { if (deadline) tick(); }, 1000);
    return () => {
      controller.abort();
      clearInterval(poll);
      clearInterval(clock);
    };
  }, [code]);

  if (!view) return <main className="grid min-h-screen place-items-center text-4xl">{message}</main>;
  const { stage, roomIndex, rooms, reveal } = view;
  const stageLabel = {
    lobby: "Guests are arriving", generating: "Preparing the case", briefs: "Read your briefs",
    room: `Room ${(roomIndex ?? 0) + 1} of ${rooms.length}`, voting: "Make your accusations",
    reveal: reveal ? "The verdict" : "The detective has the answer",
  }[stage];
  const evidence = rooms.filter(room => room.readAloud).reverse();
  const label = "font-mono text-[0.83em] uppercase tracking-widest text-amber";
  return (
    <main className="flex min-h-screen flex-col gap-[3vh] p-[3vw] text-[clamp(18px,1.65vw,48px)] leading-tight [overflow-wrap:anywhere] landscape:h-screen">
      <header className="flex items-center justify-between gap-6 border-b border-line pb-[2vh]">
        <div>
          <p className={label}>{view.settingName} · {stageLabel}</p>
          <h1 className="mt-1 font-display text-[2em]">{view.title ?? "Tonight’s mystery"}</h1>
        </div>
        {message && <p role="status">{message}</p>}
        {view.roomStartedAt && <Timer seconds={seconds} />}
      </header>
      <div className="grid min-h-0 flex-1 gap-[3vw] landscape:grid-cols-[34%_1fr]">
        <section>
          <h2 className={label}>House plan</h2>
          <ol className="mt-[1.5vh] grid grid-cols-2 gap-2">
            {rooms.map((room, i) => (
              <li key={i} aria-current={roomIndex === i ? "step" : undefined}
                className={`rounded-md border p-[1vw] ${roomIndex === i ? "border-red bg-red text-white" :
                  room.readAloud ? "border-line bg-raised" : "border-dashed border-line-strong text-muted"}`}>
                <span className="block text-[0.75em]">{roomIndex === i ? "You are here" : `0${i + 1}`}</span>
                {room.name}
              </li>
            ))}
          </ol>
        </section>
        <section key={stage + roomIndex} className="overflow-y-auto rounded-lg bg-paper p-[2vw] text-ink">
          {reveal && (
            <div className="mb-4 border-b border-ink/30 pb-4 font-display text-[1.8em]">
              {reveal.culprit} did it. {reveal.caught ? "You caught them." : "They got away."}
            </div>
          )}
          <h2 className="font-mono text-[0.83em] uppercase tracking-widest text-red-deep">Evidence board</h2>
          {!evidence.length && <p className="mt-4">The detective’s readings will appear here as you visit each room.</p>}
          {evidence.map((room, i) => (
            <article key={i} className="mt-[1.5vh] border-b border-ink/20 pb-[2vh] last:border-0">
              <h3 className="mb-2 font-display text-[1.35em]">{room.name}</h3>
              <p className="leading-snug">{room.readAloud}</p>
            </article>
          ))}
        </section>
      </div>
      <ul className="flex flex-wrap justify-center gap-[1.5vw]">
        {view.guests.map((guest, i) => (
          <li key={i} className="flex w-[10vw] min-w-16 flex-col items-center gap-2 text-center">
            <div className="w-[min(8vw,13vh)] overflow-hidden rounded-lg">
              <Portrait look={{ portrait: guest.portrait, accessory: 0 }} />
            </div>
            {guest.name}
          </li>
        ))}
      </ul>
    </main>
  );
}
