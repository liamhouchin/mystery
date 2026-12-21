"use client";

import { useRef, useState } from "react";
import { accessories, portraitCount, type Appearance } from "@/lib/appearance";
import type { PublicGuest } from "@/server/view";
import type { GuestScreenProps, GuestView } from "./types";
import { Button, Clue, Label, Problem, Sheet } from "./ui";
import "./cast.css";

export function ObjectPhoto({ index }: { index: number }) {
  return <span className="object-photo" aria-hidden="true"
    style={{ backgroundPosition: `${index % 2 * 100}% ${Math.floor(index / 2) * 100}%` }} />;
}

function lookOf(v: GuestView, guest: PublicGuest): Appearance {
  const index = v.guests.findIndex(g => g.id === guest.id);
  return guest.appearance ?? { portrait: Math.max(index, 0) % portraitCount, accessory: 0 };
}

function Portrait({ look }: { look: Appearance }) {
  return (
    <span className="portrait" aria-hidden="true" style={{
      backgroundPosition: `${(look.portrait % 4) * 100 / 3}% ${Math.floor(look.portrait / 4) * 100}%`,
    }}>
      {look.accessory > 0 && <ObjectPhoto index={look.accessory - 1} />}
    </span>
  );
}

export function Face({ v, guest }: { v: GuestView; guest: PublicGuest }) {
  return <Portrait look={lookOf(v, guest)} />;
}

export function Gathering({ v, act, busy, actionError }: GuestScreenProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const me = v.guests.find(g => g.id === v.you.id)!;
  const [draft, setDraft] = useState(() => lookOf(v, me));
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <Label tone="amber">At the table · {v.guests.length}/8</Label>
        <button className="min-h-11 text-sm underline underline-offset-4" onClick={() => {
          setDraft(lookOf(v, me));
          dialog.current?.showModal();
        }}>Edit my portrait</button>
      </div>
      <ul className="cast-grid" aria-live="polite">
        {v.guests.map(g => (
          <li key={g.id}>
            <Face v={v} guest={g} />
            <span>{g.name}</span>
            {g.id === v.detectiveId && <small>Detective</small>}
            {g.id === v.you.id && <small>You</small>}
          </li>
        ))}
        {Array.from({ length: Math.max(0, 4 - v.guests.length) }, (_, i) => (
          <li key={i} aria-hidden="true"><span className="empty-seat">+</span><small>Open seat</small></li>
        ))}
      </ul>
      <dialog className="wardrobe" ref={dialog} aria-labelledby="wardrobe-heading">
        <div className="flex items-center justify-between">
          <h2 id="wardrobe-heading" className="font-display text-2xl">Your portrait</h2>
          <button className="h-11 w-11 text-2xl" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <Portrait look={draft} />
        <fieldset>
          <legend>Choose a face</legend>
          <div className="cast-grid">
            {Array.from({ length: portraitCount }, (_, portrait) => (
              <label key={portrait}>
                <input className="sr-only" type="radio" name="portrait" aria-label={`Portrait ${portrait + 1}`}
                  checked={draft.portrait === portrait} onChange={() => setDraft({ ...draft, portrait })} />
                <Portrait look={{ portrait, accessory: 0 }} />
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend>Choose an accessory</legend>
          <div className="cast-grid accessories">
            {accessories.map((name, accessory) => (
              <label key={name}>
                <input className="sr-only" type="radio" name="accessory" checked={draft.accessory === accessory}
                  onChange={() => setDraft({ ...draft, accessory })} />
                {accessory ? <ObjectPhoto index={accessory - 1} /> : <span className="empty-seat" aria-hidden="true">–</span>}
                {name}
              </label>
            ))}
          </div>
        </fieldset>
        <Problem>{actionError}</Problem>
        <Button kind="primary" disabled={busy} onClick={async () => {
          if (await act("/appearance", draft)) dialog.current?.close();
        }}>Save portrait</Button>
      </dialog>
    </section>
  );
}

export function Spotlight({ v, guest, caption }: { v: GuestView; guest: PublicGuest; caption: string }) {
  return (
    <div className="spotlight">
      <Face v={v} guest={guest} />
      <Label tone="amber">{caption}</Label>
      <h1 className="font-display text-4xl font-bold [overflow-wrap:anywhere]">{[guest.name, guest.surname].filter(Boolean).join(" ")}</h1>
    </div>
  );
}

export function Evidence({ text, names, label, index }: {
  text: string; names: string[]; label: string; index: number;
}) {
  return (
    <details className="evidence">
      <summary>
        <ObjectPhoto index={index % 4} />
        <span>{label}<small className="open-note">Tap to inspect</small><small className="close-note">Tap to put away</small></span>
      </summary>
      <Sheet label={label}><Clue names={names}>{text}</Clue></Sheet>
    </details>
  );
}
