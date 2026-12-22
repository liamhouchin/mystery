"use client";

import { api, getToken } from "./api";
import { useEffect, useRef, useState } from "react";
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

async function cropSelfie(file: File) {
  if (file.size > 20 * 1024 * 1024) throw new Error("Too large");
  const image = new Image();
  image.src = URL.createObjectURL(file);
  try {
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 320;
    const w = image.naturalWidth, h = image.naturalHeight;
    const side = Math.min(w, h);
    canvas.getContext("2d")!.drawImage(image, (w - side) / 2, (h - side) / 2, side, side, 0, 0, 320, 320);
    return canvas.toDataURL("image/jpeg", 0.84).split(",")[1];
  } finally {
    URL.revokeObjectURL(image.src);
  }
}

function Photo({ data }: { data: string }) {
  return <span className="selfie" style={{ backgroundImage: `url(data:image/jpeg;base64,${data})` }} />;
}

function SavedPhoto({ code, id }: { code: string; id: string }) {
  const [data, setData] = useState("");
  useEffect(() => {
    let active = true;
    api<string>(`/${code}/appearance?selfie=${id}`, { token: getToken(code) }).then(result => {
      if (active && result.ok) setData(result.data);
    });
    return () => { active = false; };
  }, [code, id]);
  return data ? <Photo data={data} /> : null;
}

export function Portrait({ look, code, preview }: { look: Appearance; code?: string; preview?: string }) {
  return (
    <span className="portrait" aria-hidden="true" data-print={look.portrait} style={{
      backgroundPosition: `${(look.portrait % 4) * 100 / 3}% ${Math.floor(look.portrait / 4) * 100}%`,
    }}>
      {preview ? <Photo data={preview} /> : code && look.selfieId &&
        <SavedPhoto key={look.selfieId} code={code} id={look.selfieId} />}
      <span className="portrait-light" />
      {look.accessory > 0 && <ObjectPhoto index={look.accessory - 1} />}
    </span>
  );
}

export function Face({ v, guest }: { v: GuestView; guest: PublicGuest }) {
  return <Portrait code={v.code} look={lookOf(v, guest)} />;
}

export function Gathering({ v, act, busy, actionError }: GuestScreenProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const camera = useRef<HTMLInputElement>(null);
  const request = useRef(0);
  const [preview, setPreview] = useState("");
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  function resetPhoto() {
    request.current++;
    setProcessing(false);
    setPreview("");
    setError("");
  }
  async function prepare(file: File) {
    const current = ++request.current;
    setProcessing(true);
    setError("");
    try {
      const jpeg = await cropSelfie(file);
      if (current === request.current) setPreview(jpeg);
    } catch {
      if (current === request.current) setError("Try a different photo under 20 MB.");
    } finally {
      if (current === request.current) setProcessing(false);
    }
  }
  const me = v.guests.find(g => g.id === v.you.id)!;
  const [picked, setPicked] = useState<string | null>(null);
  const chosen = v.you.isHost ? v.guests.find(g => g.id === picked) : undefined;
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
            {v.you.isHost ? (
              <button type="button" className="w-full" aria-expanded={g.id === picked}
                aria-label={`${g.name}: choose detective or remove`}
                onClick={() => setPicked(g.id === picked ? null : g.id)}>
                <Face v={v} guest={g} />
                <span>{g.name}</span>
                {g.id === v.detectiveId && <small>Detective</small>}
                {g.id === v.you.id && <small>You</small>}
              </button>
            ) : (
              <>
                <Face v={v} guest={g} />
                <span>{g.name}</span>
                {g.id === v.detectiveId && <small>Detective</small>}
                {g.id === v.you.id && <small>You</small>}
              </>
            )}
          </li>
        ))}
        {Array.from({ length: Math.max(0, 4 - v.guests.length) }, (_, i) => (
          <li key={i} aria-hidden="true"><span className="empty-seat">+</span><small>Open seat</small></li>
        ))}
      </ul>
      {v.you.isHost && (chosen ? (
        <div className="flex flex-col gap-2 rounded-md border border-line-strong p-3">
          <Label>{chosen.name}</Label>
          <Button kind="primary" disabled={busy || chosen.id === v.detectiveId}
            onClick={async () => { if (await act("/detective", { guestId: chosen.id })) setPicked(null); }}>
            {chosen.id === v.detectiveId ? "Already the detective" : "Make detective"}
          </Button>
          {chosen.id !== v.you.id && (
            <Button disabled={busy} onClick={async () => {
              if (window.confirm(`Remove ${chosen.name} from the lobby?`) && await act("/remove", { guestId: chosen.id })) setPicked(null);
            }}>Remove</Button>
          )}
        </div>
      ) : <p className="m-0 text-sm text-muted">Tap a guest to make them detective or remove them.</p>)}
      <dialog className="wardrobe" ref={dialog} onClose={resetPhoto} aria-labelledby="wardrobe-heading">
        <div className="flex items-center justify-between">
          <h2 id="wardrobe-heading" className="font-display text-2xl">Your portrait</h2>
          <button className="h-11 w-11 text-2xl" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
        </div>
        <div className="selfie-picker">
          <Portrait look={draft} code={v.code} preview={preview} />
          <div>
            <input hidden ref={camera} type="file" accept="image/*" capture="user" onChange={event => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (file) void prepare(file);
            }} />
            <button disabled={busy || processing} onClick={() => camera.current?.click()}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M3 6h4l2-3h6l2 3h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              {processing ? "Preparing…" : preview || draft.selfieId ? "Retake selfie" : "Take a selfie"}
            </button>
            <p>Save to share with players in this game.</p>
          </div>
        </div>
        <Problem>{error}</Problem>
        <fieldset>
          <legend>Or pick an illustration</legend>
          <div className="cast-grid">
            {Array.from({ length: portraitCount }, (_, portrait) => (
              <label key={portrait}>
                <input className="sr-only" type="radio" name="portrait" aria-label={`Portrait ${portrait + 1}`}
                  checked={!preview && !draft.selfieId && draft.portrait === portrait} onChange={() => {
                    resetPhoto();
                    setDraft({ portrait, accessory: draft.accessory });
                  }} />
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
        <Button kind="primary" disabled={busy || processing} onClick={async () => {
          const { portrait, accessory } = draft;
          if (await act("/appearance", preview ? { portrait, accessory, selfie: preview } : draft)) dialog.current?.close();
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

/** Every clue is a sealed envelope, so a picture never hints at what the clue says. */
export function Evidence({ text, names, label }: {
  text: string; names: string[]; label: string;
}) {
  return (
    <details className="evidence">
      <summary>
        <ObjectPhoto index={0} />
        <span>{label}<small className="open-note">Tap to inspect</small><small className="close-note">Tap to put away</small></span>
      </summary>
      <Sheet label={label}><Clue names={names}>{text}</Clue></Sheet>
    </details>
  );
}
