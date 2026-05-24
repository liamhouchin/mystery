"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FloorPlan } from "@/components/FloorPlan";
import type { Mystery } from "@/lib/schemas/mystery";
import type { SetupConfig } from "@/lib/schemas/setup-form";

export default function GamePage() {
  const [mystery, setMystery] = useState<Mystery | null>(null);
  const [config, setConfig] = useState<SetupConfig | null>(null);
  const [activeRoom, setActiveRoom] = useState(1);

  useEffect(() => {
    const m = window.sessionStorage.getItem("whodunit:mystery");
    const c = window.sessionStorage.getItem("whodunit:config");
    if (m) setMystery(JSON.parse(m));
    if (c) setConfig(JSON.parse(c));
  }, []);

  if (!mystery) {
    return (
      <main className="mx-auto max-w-2xl px-6 py-20 text-center">
        <h1 className="text-2xl font-bold">No mystery loaded</h1>
        <p className="mt-2 text-ink/70">
          Generate one first from the setup page.
        </p>
        <Link
          href="/setup"
          className="mt-6 inline-block rounded-md bg-ink px-4 py-2 text-cream"
        >
          Go to setup →
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-baseline justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-accent">
            Mystery ready
          </p>
          <h1 className="mt-1 text-3xl font-bold">{mystery.mystery_title}</h1>
        </div>
        <Link href="/setup" className="text-sm underline">
          Start over
        </Link>
      </header>

      <section className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">Floor plan</h2>
          <p className="mt-1 text-sm text-ink/70">
            Active room is highlighted. This SVG placeholder ships with every
            initial SMS (D-07).
          </p>
          <div className="mt-4">
            <FloorPlan activeRoom={activeRoom} />
          </div>
          <div className="mt-4 flex gap-2">
            {[1, 2, 3, 4].map((n) => (
              <button
                key={n}
                onClick={() => setActiveRoom(n)}
                className={`rounded-md border px-3 py-1 text-sm ${
                  activeRoom === n
                    ? "bg-ink text-cream border-ink"
                    : "border-ink/30"
                }`}
              >
                Room {n}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="text-xl font-bold">Cast</h2>
          <ul className="mt-4 space-y-3">
            {mystery.characters.map((c) => (
              <li
                key={c.player_name}
                className="rounded-md border border-ink/20 bg-cream p-4"
              >
                <p className="font-bold">
                  {c.player_name}
                  {c.is_murderer && (
                    <span className="ml-2 rounded-sm bg-accent px-2 py-0.5 text-xs text-cream">
                      MURDERER
                    </span>
                  )}
                </p>
                <p className="text-sm text-ink/80">{c.character_one_liner}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">Room {activeRoom} drip clues</h2>
        <ul className="mt-4 space-y-2">
          {mystery.drip_schedule
            .find((r) => r.room === activeRoom)
            ?.per_player.map((p) => (
              <li
                key={p.player_name}
                className="rounded-md border border-ink/20 bg-cream p-3 text-sm"
              >
                <span className="font-bold">{p.player_name}:</span> {p.clue}
              </li>
            )) ?? <li className="text-sm text-ink/60">No drip for this room.</li>}
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold">Host script — room {activeRoom}</h2>
        {(() => {
          const room = mystery.host_script.rooms.find(
            (r) => r.room_number === activeRoom,
          );
          if (!room) return <p className="text-sm text-ink/60">No script.</p>;
          return (
            <div className="mt-4 space-y-3 text-sm">
              <p className="italic">&ldquo;{room.read_aloud}&rdquo;</p>
              <div>
                <p className="font-bold">Discussion prompts:</p>
                <ul className="ml-5 list-disc">
                  {room.discussion_prompts.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              </div>
              <p>
                <span className="font-bold">Move cue:</span> {room.move_cue}
              </p>
            </div>
          );
        })()}
      </section>

      {config && (
        <p className="mt-12 text-xs text-ink/50">
          {config.players.length} players · {config.settings.duration} min ·{" "}
          {config.settings.difficulty}
        </p>
      )}
    </main>
  );
}
