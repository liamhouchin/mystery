"use client";

import { useState } from "react";
import { eventApi } from "@/client/events";
import { Button, Field, Panel, Problem } from "@/client/ui";
import type { CardView, EventView } from "@/server/event-view";
import type { ListAnswer } from "@/server/types";

/**
 * A ready-made party's guest list: the host makes it and sends each guest
 * their card; each guest opens their card from their own link.
 */

const STATUS: Record<ListAnswer, string> = { pending: "Not answered", going: "In", no: "Can’t make it" };

export const cardUrl = (code: string, link: string) => `${window.location.origin}/e/${code}#card=${link}`;
export const manageUrl = (code: string, token: string) => `${window.location.origin}/e/${code}#host=${token}`;

type Act = (path: string, body?: unknown) => Promise<boolean>;

/** A character card. Every card has the same parts, whoever the guest is. */
export function CharacterCard({ card, label = "Your character" }: { card: CardView; label?: string }) {
  return (
    <Panel label={label}>
      <div className="flex flex-col gap-3">
        <div>
          <strong className="font-display text-2xl leading-tight">{card.name}</strong>
          <p className="mt-1 italic">{card.tagline}</p>
        </div>
        {card.detective && <p className="m-0 rounded-md border border-line px-3 py-2 text-sm font-semibold">You’re the detective. You’ll run the night from your phone.</p>}
        <div>
          <p className="text-[13px] font-semibold text-muted">Your connection</p>
          <p>{card.knows}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted">What to wear</p>
          <p>{card.wear}</p>
        </div>
        <div>
          <p className="text-[13px] font-semibold text-muted">What everyone knows about you</p>
          <ul className="list-disc pl-5">{card.facts.map(f => <li key={f}>{f}</li>)}</ul>
        </div>
      </div>
    </Panel>
  );
}

/** Who's coming, by first name. Everyone can see this. */
export function PublicList({ view }: { view: EventView }) {
  const list = view.guestList ?? [];
  if (!list.length) return <p className="text-sm text-muted">{view.host} is still making the guest list.</p>;
  return (
    <div className="flex flex-col gap-1">
      <p className="text-[13px] font-semibold text-muted">The guest list</p>
      <ul className="flex flex-col gap-1">
        {list.map(g => <li key={g.name} className="flex justify-between gap-3"><span>{g.name}</span><span className="text-sm text-muted">{STATUS[g.answer]}</span></li>)}
      </ul>
    </div>
  );
}

/** A listed guest's page: their card and "I'm in / Can't make it". */
export function GuestCard({ view, reply }: { view: EventView; reply: (answer: "going" | "no") => Promise<string | null> }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  if (view.you.role !== "listed") return null;
  const you = view.you;
  async function answer(value: "going" | "no") {
    setBusy(true);
    setProblem(await reply(value));
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-3">
      {you.card && <CharacterCard card={you.card} />}
      <p className="text-sm text-muted">Your secrets arrive on your phone when the game starts. Keep this link: it’s your seat on the night.</p>
      {view.status === "planned" && <>
        <p>{you.answer === "pending" ? `Can you make it, ${you.name}?` : you.answer === "going" ? `You’re in, ${you.name}. See you there.` : `You said you can’t make it. ${view.host} will give your card to someone else.`}</p>
        <div className="party-answers" role="group" aria-label="Your reply">
          <Button kind={you.answer === "going" ? "primary" : "secondary"} disabled={busy} onClick={() => answer("going")}>I’m in</Button>
          <Button kind={you.answer === "no" ? "primary" : "secondary"} disabled={busy} onClick={() => answer("no")}>Can’t make it</Button>
        </div>
        <Problem>{problem}</Problem>
      </>}
    </div>
  );
}

/** The host types everyone's name and picks the detective. */
export function ListBuilder({ view, act, onDone }: { view: EventView; act: Act; onDone?: () => void }) {
  const sizes = view.manage?.sizes.length ? view.manage.sizes : [4, 5, 6, 7, 8];
  const current = view.manage?.list ?? [];
  const [names, setNames] = useState<string[]>(() =>
    current.length ? current.filter(r => !r.isHost).map(r => r.name) : ["", "", ""]);
  const [detective, setDetective] = useState(() => Math.max(0, current.findIndex(r => r.isDetective)));
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const everyone = [view.manage?.list.find(r => r.isHost)?.name ?? view.host, ...names];
  const max = Math.max(...sizes) - 1, min = Math.min(...sizes) - 1;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const filled = names.map(n => n.trim());
    if (filled.some(n => !n)) return setProblem("Fill in every name, or remove the empty ones.");
    if (!sizes.includes(filled.length + 1)) return setProblem(`This case is for ${Math.min(...sizes)} to ${Math.max(...sizes)} people, you included.`);
    if (current.length && !window.confirm("Everyone gets a new link and new character. Old links stop working. Go ahead?")) return;
    setBusy(true);
    setProblem(null);
    const done = await act("list", { names: filled, detective });
    setBusy(false);
    if (done) onDone?.();
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={submit}>
      <p>Add everyone who’s coming, then pick the detective. We’ll deal out the characters.</p>
      <p className="m-0 text-sm"><span className="text-muted">You:</span> {everyone[0]}</p>
      {names.map((n, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="min-w-0 flex-1">
            <Field id={`guest-${i}`} label={`Guest ${i + 1}`} value={n} maxLength={24} autoCapitalize="words"
              onChange={v => setNames(names.map((x, j) => (j === i ? v : x)))} />
          </div>
          {names.length > min && (
            <button type="button" className="min-h-[50px] px-2 text-sm underline" aria-label={`Remove guest ${i + 1}`} onClick={() => {
              setNames(names.filter((_, j) => j !== i));
              if (detective === i + 1) setDetective(0);
              else if (detective > i + 1) setDetective(detective - 1);
            }}>Remove</button>
          )}
        </div>
      ))}
      {names.length < max && <Button onClick={() => setNames([...names, ""])}>Add a guest</Button>}
      <label className="flex flex-col gap-2" htmlFor="detective">
        <span className="text-[13px] font-semibold">Who’s the detective?</span>
        <select id="detective" className="min-h-[50px] rounded-md border px-3" value={detective} onChange={e => setDetective(Number(e.target.value))}>
          {everyone.map((n, i) => <option key={i} value={i}>{n.trim() || `Guest ${i}`}{i === 0 ? " (you)" : ""}</option>)}
        </select>
        <span className="text-sm text-muted">They run the night from their phone, and they’re never the killer.</span>
      </label>
      <Problem>{problem}</Problem>
      <Button kind="primary" type="submit" disabled={busy}>{busy ? "Dealing the cards…" : current.length ? "Make new cards" : "Make the cards"}</Button>
      {onDone && current.length > 0 && <Button onClick={onDone}>Never mind</Button>}
    </form>
  );
}

/** The made list: send each guest their card, or give it to someone else. */
export function HostList({ view, act }: { view: EventView; act: Act }) {
  const [copied, setCopied] = useState("");
  const [swapping, setSwapping] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [remaking, setRemaking] = useState(false);
  const list = view.manage?.list ?? [];
  if (remaking) return <ListBuilder view={view} act={act} onDone={() => setRemaking(false)} />;

  async function send(id: string, first: string, link: string) {
    const url = cardUrl(view.code, link);
    const text = `${first}, you’re invited to ${view.title}. Here’s your character for the night: ${url}`;
    setProblem(null);
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setCopied(id);
    } catch (e) {
      if ((e as Error)?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(text);
        setCopied(id);
      } catch {
        setProblem("Couldn’t copy. Open the link yourself and copy it from the address bar.");
      }
    }
  }

  async function swap(id: string) {
    if (!name.trim()) return setProblem("Add their name.");
    if (await act("swap", { id, name: name.trim() })) {
      setSwapping(null);
      setName("");
    }
  }

  const out = list.filter(r => r.answer === "no").map(r => r.name.split(/\s+/)[0]);
  return (
    <div className="flex flex-col gap-3">
      <p>Send each guest their own link. It opens their character card, and on the night it takes them to their seat.</p>
      {out.length > 0 && <Problem>{out.join(", ")} can’t make it. Give {out.length > 1 ? "their cards" : "the card"} to someone else before you start.</Problem>}
      <ul className="flex flex-col gap-2">
        {list.map(r => (
          <li key={r.id} className="flex flex-col gap-2 rounded-md border border-line px-3 py-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <span><strong>{r.name}</strong>{r.isHost ? " (you)" : ""}</span>
              <span className="text-sm text-muted">{r.isHost ? "Host" : STATUS[r.answer]}</span>
            </div>
            <p className="m-0 text-sm text-muted">Plays {r.character}{r.isDetective ? ", the detective" : ""}</p>
            {r.link && (swapping === r.id ? (
              <div className="flex flex-col gap-2">
                <Field id={`swap-${r.id}`} label={`Give ${r.name.split(/\s+/)[0]}’s card to`} value={name} onChange={setName} maxLength={24} autoCapitalize="words" autoFocus />
                <div className="grid grid-cols-2 gap-2">
                  <Button kind="primary" onClick={() => swap(r.id)}>Give them the card</Button>
                  <Button onClick={() => { setSwapping(null); setName(""); }}>Never mind</Button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => send(r.id, r.name.split(/\s+/)[0]!, r.link!)}>{copied === r.id ? "Copied" : "Send card"}</Button>
                <Button onClick={() => { setSwapping(r.id); setName(""); setProblem(null); }}>Swap</Button>
              </div>
            ))}
          </li>
        ))}
      </ul>
      <Problem>{problem}</Problem>
      <button type="button" className="self-start text-sm underline" onClick={() => setRemaking(true)}>Change the whole list</button>
    </div>
  );
}

/** The host's private link back to the party, and saving it to an account. */
export function KeepParty({ view, token, accounts, act }: { view: EventView; token: string | null; accounts: boolean; act: Act }) {
  const [copied, setCopied] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const saved = view.manage?.saved;
  return (
    <Panel label="Save your host link">
      {token && view.manage?.hasLink ? <>
        <p className="text-sm">This link is how you manage the party from any phone, even if this browser forgets you. Keep it to yourself.</p>
        <Button onClick={async () => {
          try {
            await navigator.clipboard.writeText(manageUrl(view.code, token));
            setCopied(true);
          } catch {
            setProblem("Couldn’t copy. Bookmark this page instead.");
          }
        }}>{copied ? "Copied. Keep it somewhere safe" : "Copy your host link"}</Button>
        <Problem>{problem}</Problem>
      </> : null}
      {accounts && (saved === true ? <p className="text-sm">Saved to your account. Sign in on any device to manage it.</p>
        : saved === false ? <Button onClick={() => void act("save")}>Save to my account</Button>
        : <a className="text-sm underline" href="/account">Sign in to keep this party in your account</a>)}
    </Panel>
  );
}
