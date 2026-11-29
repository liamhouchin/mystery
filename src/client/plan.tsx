"use client";

import { useState } from "react";
import type { Room } from "@/lib/engine/input";
import { Label, Marked } from "./ui";

/**
 * The plan of the house: rooms in visiting order, the current one marked.
 * Touching a room shows what it is, where it leads, and what you learned there.
 */
export function HousePlan({
  rooms,
  current,
  notes,
  names = [],
}: {
  rooms: Room[];
  current: number; // -1 before the first room; rooms.length after the last
  notes: Record<string, string>;
  names?: string[];
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const room = picked !== null ? rooms[picked] : null;

  return (
    <section className="flex flex-col gap-3">
      <Label>The house</Label>
      <div className="grid grid-cols-2 gap-2">
        {rooms.map((r, i) => {
          const here = i === current;
          const visited = i < current;
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => setPicked(picked === i ? null : i)}
              aria-pressed={picked === i}
              className={`flex min-h-[52px] flex-col items-start justify-center rounded-md px-3 text-left font-sans text-[13px] ${
                here
                  ? "border-0 bg-red font-semibold text-white"
                  : visited
                    ? "border-0 bg-raised text-text"
                    : "border border-dashed border-line-strong bg-transparent text-faint"
              } ${picked === i ? "outline outline-2 outline-offset-2 outline-text" : ""}`}
            >
              {r.name}
              {here ? <span className="text-[11px] font-normal opacity-85">You are here</span> : null}
            </button>
          );
        })}
      </div>
      {room ? (
        <div className="flex flex-col gap-1.5 rounded-md border border-line px-4 py-3 text-[15px] leading-relaxed">
          <span className="font-semibold">{room.name}</span>
          {room.feature ? <p className="m-0 text-muted">{room.feature}</p> : null}
          {room.connections.length ? (
            <p className="m-0 text-muted">
              Leads to {room.connections.map((c) => `the ${byId.get(c.to)?.name.toLowerCase() ?? c.to} by ${c.via}`).join("; ")}.
            </p>
          ) : null}
          {picked !== null && picked <= current && notes[room.id] ? (
            <p className="m-0">
              <Marked text={notes[room.id]!} names={names} dark />
            </p>
          ) : picked !== null && picked > current ? (
            <p className="m-0 text-faint">Not reached yet.</p>
          ) : null}
        </div>
      ) : (
        <span className="text-[13px] text-faint">Touch a room to recall it.</span>
      )}
    </section>
  );
}
