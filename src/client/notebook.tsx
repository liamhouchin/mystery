"use client";

import { useRef, useState } from "react";
import type { GuestView } from "./types";

/** One scratchpad per seat in this tab. No prompts, uploads or game actions. */
export function Notebook({ v }: { v: GuestView }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [temporary, setTemporary] = useState(false);
  const key = `mystery:notes:${v.code}:${v.you.id}`;

  function open() {
    if (!temporary) {
      try { setText(sessionStorage.getItem(key) ?? ""); }
      catch { setTemporary(true); }
    }
    dialog.current?.showModal();
  }

  function write(value: string) {
    setText(value);
    try {
      if (value) sessionStorage.setItem(key, value);
      else sessionStorage.removeItem(key);
      setTemporary(false);
    } catch { setTemporary(true); }
  }

  return (
    <>
      <button className="notes-button" aria-haspopup="dialog" onClick={open}>
        <svg aria-hidden="true" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M3 17l1-4L15 2l3 3L7 16zM13 4l3 3" />
        </svg>
        Notes
      </button>
      <dialog ref={dialog} className="notebook" aria-labelledby="notes-title">
        <div className="flex items-center justify-between">
          <h2 id="notes-title" className="font-display text-2xl">Your notes</h2>
          <button onClick={() => dialog.current?.close()} className="min-h-11 px-2 font-semibold text-red-deep">Done</button>
        </div>
        <textarea aria-label="Private notes" placeholder="Who was where? What doesn’t add up?"
          maxLength={4000} value={text} onChange={e => write(e.target.value)} />
        <p className="text-sm text-ink-soft" role="status">
          {temporary ? "Storage unavailable. Notes may disappear when the screen changes." : "Private to this tab. Saved as you type."}
        </p>
      </dialog>
    </>
  );
}
