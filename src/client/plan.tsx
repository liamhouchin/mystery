"use client";

import { useState } from "react";
import type { Room } from "@/lib/engine/input";
import { Paper } from "./ui";

/**
 * The plan of the house, pinned to the board: rooms in visiting order, the
 * current one marked. Touching a room already visited recalls it.
 */
export function HousePlan({
  rooms,
  current,
  notes,
  noteLabel = "You remember",
}: {
  rooms: Room[];
  current: number; // -1 before the first room; rooms.length after the last
  notes: Record<string, string>;
  noteLabel?: string;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const room = picked !== null ? rooms[picked] : null;

  return (
    <Paper light tilt={1.4} pin>
      <div className="grid grid-cols-2 gap-2">
        {rooms.map((r, i) => {
          const here = i === current;
          const visited = i <= current;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setPicked(picked === i ? null : i)}
              aria-pressed={picked === i}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-none px-1 font-type text-[12px] uppercase tracking-[0.08em] text-blood ${
                here ? "border-2 border-blood bg-here" : visited ? "border-[1.5px] border-ink" : "border-[1.5px] border-dashed border-ink"
              } ${picked === i ? "outline outline-2 outline-offset-2 outline-ink" : ""}`}
            >
              {r.name}
              {here ? <span className="text-[11px] normal-case tracking-[0.04em] text-ink">you are here</span> : null}
            </button>
          );
        })}
      </div>
      {room ? (
        <div className="flex flex-col gap-2 border-t border-dashed border-ink-soft pt-3 text-[15px] leading-relaxed">
          <span className="text-xs tracking-[0.16em] text-blood">{room.name.toUpperCase()}</span>
          {room.feature ? <p className="m-0">{room.feature}</p> : null}
          {room.connections.length ? (
            <p className="m-0 text-ink-soft">
              Leads to {room.connections.map((c) => `the ${byId.get(c.to)?.name.toLowerCase() ?? c.to} by ${c.via}`).join("; ")}.
            </p>
          ) : null}
          {picked !== null && picked <= current && notes[room.id] ? (
            <p className="m-0">
              <span className="text-blood">{noteLabel}: </span>
              {notes[room.id]}
            </p>
          ) : picked !== null && picked > current ? (
            <p className="m-0 text-ink-soft">You have not been here yet.</p>
          ) : null}
        </div>
      ) : (
        <span className="text-xs text-ink-soft">Plan of the house. Touch a room to recall it.</span>
      )}
    </Paper>
  );
}
