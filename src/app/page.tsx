"use client";

import { SettingScene } from "@/client/scenes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button, Clue, Sheet, Wordmark } from "@/client/ui";
import "./opening.css";

export default function FrontDoor() {
  const join = useRef<HTMLDialogElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const [code, setCode] = useState("");
  const router = useRouter();

  return (
    <main className="opening">
      <div className="study" aria-hidden="true"><SettingScene id="manor" /></div>
      <header>
        <Wordmark />
        <Link href="/account" className="text-sm">Past games</Link>
        <button type="button" aria-haspopup="dialog" onClick={() => preview.current?.showModal()}>
          How to play
        </button>
      </header>
      <section className="start-menu">
        <h1 className="font-display">One of you did it.</h1>
        <p>A murder mystery starring your friends.<br />Who can you trust?</p>
        <div className="facts">
          <span>4–8 players</span><span>~60 min</span><span>One phone each</span>
        </div>
        <div className="start-actions">
          <Link href="/new" className="host">Play now <span aria-hidden="true">→</span></Link>
          <Link href="/new?plan=1">Plan a game</Link>
          <button type="button" className="join" aria-haspopup="dialog" onClick={() => join.current?.showModal()}>Join a game</button>
        </div>
        <small>No downloads. No accounts.</small>
      </section>

      <dialog ref={join} aria-labelledby="join-heading" onClose={() => setCode("")}>
        <form className="flex flex-col gap-4" onSubmit={(event) => {
          event.preventDefault();
          if (code.length === 6) router.push(`/g/${code}`);
        }}>
          <h2 id="join-heading" className="font-display text-3xl">Join a game</h2>
          <label htmlFor="code">Enter your host’s six-character code.</label>
          <input id="code" autoFocus autoComplete="off" autoCapitalize="characters" spellCheck={false}
            className="rounded-lg border border-line-strong bg-desk py-3 text-center font-mono text-2xl tracking-[.3em]"
            placeholder="K7QPMA" value={code}
            onChange={e => setCode(e.target.value.replace(/[^a-z0-9]/gi, "").toUpperCase().slice(0, 6))} />
          <Button type="submit" kind="primary" disabled={code.length !== 6}>Join</Button>
          <button type="button" className="min-h-11" onClick={() => join.current?.close()}>Cancel</button>
        </form>
      </dialog>
      <Sample dialog={preview} />
    </main>
  );
}

const sample = [
  {
    title: "Become someone else",
    intro: "Share a code and pick a detective. You each get a private role in a mystery written for your group.",
    label: "Your secret · The heiress",
    clue: "You stole your uncle’s watch at dinner. When you slipped away at nine, he was still alive.",
    next: "Look for evidence",
  },
  {
    title: "Compare stories",
    intro: "Each round brings a new room and a clue on your phone. Decide what to share out loud.",
    label: "Your clue · The library",
    clue: "The doctor says he left at eight. The library camera caught him entering at 9:15.",
    next: "Make an accusation",
  },
  {
    title: "Who’s lying?",
    intro: "Everyone votes privately. Then the detective reveals what happened.",
    label: "A final statement",
    clue: "The housekeeper says she saw the doctor enter the library after nine.",
  },
];

function Sample({ dialog }: { dialog: React.RefObject<HTMLDialogElement | null> }) {
  const [step, setStep] = useState(0);
  const [vote, setVote] = useState("");
  const current = sample[step]!;
  return (
    <dialog ref={dialog} aria-labelledby="sample-title" onClose={() => { setStep(0); setVote(""); }}>
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs uppercase tracking-widest text-amber">Sample case · {step + 1} / 3</span>
        <button className="h-11 w-11 text-2xl" aria-label="Close" onClick={() => dialog.current?.close()}>×</button>
      </div>
      <div className="flex flex-col gap-4" aria-live="polite">
        <h2 id="sample-title" className="font-display text-3xl">{current.title}</h2>
        <p>{current.intro}</p>
        <Sheet label={current.label}><Clue names={["doctor", "housekeeper"]}>{current.clue}</Clue></Sheet>
        {current.next ? (
          <Button kind="primary" onClick={() => setStep(step + 1)}>{current.next}</Button>
        ) : vote ? (
          <>
            <p>{vote === "doctor" ? "You caught him." : "The housekeeper told the truth."} The doctor lied about leaving. The camera gave him away.</p>
            <Button kind="primary" onClick={() => dialog.current?.close()}>Back to the game</Button>
          </>
        ) : (
          <div className="flex gap-2">
            <Button onClick={() => setVote("doctor")}>Doctor</Button>
            <Button onClick={() => setVote("housekeeper")}>Housekeeper</Button>
          </div>
        )}
      </div>
    </dialog>
  );
}
