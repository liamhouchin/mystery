"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { setToken } from "@/client/api";
import { browserTimeZone, eventApi, setEventToken, takeLinkToken } from "@/client/events";
import { SettingBackdrop } from "@/client/scenes";
import { Button, Field, Panel, Problem, Wordmark } from "@/client/ui";
import { differentClock, formatWhen, localParts } from "@/lib/when";
import type { EventView } from "@/server/event-view";
import type { RsvpAnswer } from "@/server/types";
import { PlanFields, type PlanDetails } from "../../new/plan-fields";
import "../../new/setup.css";
import { GuestCard, HostList, KeepParty, ListBuilder, PublicList, CharacterCard } from "./guest-list";
import "./event.css";

const ANSWERS: { value: RsvpAnswer; label: string; list: string }[] = [
  { value: "going", label: "I’m in", list: "Coming" },
  { value: "maybe", label: "Maybe", list: "Maybe" },
  { value: "no", label: "Can’t make it", list: "Can’t make it" },
];

export function EventPage({ code, accounts = false, account }: { code: string; accounts?: boolean; account?: ReactNode }) {
  const [view, setView] = useState<EventView | null>(null);
  const [missing, setMissing] = useState<string | null>(null);
  const tokenRef = useRef<string | null>(null);
  const [linkToken, setLinkToken] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const r = await eventApi<EventView>(`/${code}`, { token: tokenRef.current });
    if (r.ok) setView(r.data);
    else if (r.status === 404) setMissing(r.message);
  }, [code]);

  useEffect(() => {
    tokenRef.current = takeLinkToken(code);
    setLinkToken(tokenRef.current);
    void refresh();
    // Guests keep the page open on the night: notice when the host starts the game.
    const tick = setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 15_000);
    const focus = () => void refresh();
    window.addEventListener("focus", focus);
    return () => { clearInterval(tick); window.removeEventListener("focus", focus); };
  }, [code, refresh]);

  return (
    <main className="setup configuring party">
      <div className="scenery" aria-hidden="true">
        <div><SettingBackdrop id={view?.premise.settingId ?? "manor"} /></div>
      </div>
      <header>
        <Wordmark />
        <div className="header-actions">
          <Link href="/">← Home</Link>
          {account}
        </div>
      </header>
      <section className="case-details">
        {missing ? <p>{missing}</p> : !view ? <p className="text-muted">Opening the invite…</p> : (
          <Invite view={view} tokenRef={tokenRef} onChange={setView} accounts={accounts} linkToken={linkToken} />
        )}
      </section>
    </main>
  );
}

function Invite({ view, tokenRef, onChange, accounts, linkToken }: {
  view: EventView;
  tokenRef: React.RefObject<string | null>;
  onChange: (v: EventView) => void;
  accounts: boolean;
  linkToken: string | null;
}) {
  const router = useRouter();
  const host = view.you.role === "host";
  const listed = view.guestList !== null;
  const here = browserTimeZone();
  return (
    <>
      <div>
        <p className="eyebrow">{host ? "Your party" : `${view.host} invites you`}</p>
        <h1 className="font-display">{view.title}</h1>
      </div>
      {host && listed && view.status === "planned" && (
        <a className="party-go" href="#guest-list">{view.manage?.list.length ? "Go to guest cards" : "Add guests"}</a>
      )}
      <div className="flex flex-col gap-1">
        <p className="text-lg font-semibold">{formatWhen(view.startsAt)}</p>
        {differentClock(view.startsAt, view.timeZone, here) && (
          <p className="text-sm text-muted">{host ? `That’s ${formatWhen(view.startsAt, view.timeZone)} in the party’s time zone.`
            : `That’s ${formatWhen(view.startsAt, view.timeZone)} where ${view.host} is.`}</p>
        )}
        {view.venue && <p>{view.venue}</p>}
        <a className="text-sm underline" href={`/api/events/${view.code}/calendar`} download>Add to calendar</a>
      </div>
      {view.notes && <p className="whitespace-pre-line">{view.notes}</p>}
      <Panel label={view.premise.ready ? "The case" : view.premise.setting}>
        {view.premise.ready && <strong className="font-display text-xl">{view.premise.title}</strong>}
        <p>{view.premise.teaser}</p>
        <p className="text-sm text-muted">A murder mystery for 4 to 8 people. One phone each, about an hour.</p>
      </Panel>

      {view.status === "cancelled" && <Problem>{host ? "You called this party off." : `${view.host} called this party off.`}</Problem>}
      {view.status === "ended" && <p className="text-muted">This party is over. Thanks for coming.</p>}
      {view.status === "started" && view.you.role === "listed" && view.game && (
        <button type="button" className="party-go" onClick={() => {
          // Your card link is your seat.
          setToken(view.game!, tokenRef.current);
          router.push(`/g/${view.game}`);
        }}>The game has started. Take your seat →</button>
      )}
      {view.status === "started" && !host && !listed && view.game && (
        <Link href={`/g/${view.game}`} className="party-go">The game is open. Join now →</Link>
      )}

      {host ? <HostTools view={view} tokenRef={tokenRef} onChange={onChange} accounts={accounts} linkToken={linkToken} />
        : listed ? (view.you.role === "listed"
          ? <GuestCard view={view} reply={async answer => {
            const r = await eventApi<{ token: string; view: EventView }>(`/${view.code}/rsvp`, { token: tokenRef.current, body: { answer } });
            if (!r.ok) return r.message;
            onChange(r.data.view);
            return null;
          }} />
          : view.status === "planned" && <div className="text-sm text-muted">
              <p>Open your personal link from {view.host} to see your character.</p>
              <p className="mt-2">Hosting on another device? Open your private host link{accounts && <> or <Link href="/account" className="underline">sign in to your saved party</Link></>}.</p>
            </div>)
        : view.status === "planned" && <Reply view={view} tokenRef={tokenRef} onChange={onChange} />}

      {listed ? !host && <PublicList view={view} /> : <Guests view={view} />}
    </>
  );
}

function Reply({ view, tokenRef, onChange }: { view: EventView; tokenRef: React.RefObject<string | null>; onChange: (v: EventView) => void }) {
  const [name, setName] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const mine = view.you.role === "guest" ? view.you : null;

  async function answer(value: RsvpAnswer) {
    if (busy) return;
    if (!mine && !name.trim()) return setProblem("Add your first name.");
    setBusy(true);
    setProblem(null);
    const r = await eventApi<{ token: string; view: EventView }>(`/${view.code}/rsvp`, {
      token: tokenRef.current, body: mine ? { answer: value } : { name: name.trim(), answer: value },
    });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    tokenRef.current = r.data.token;
    setEventToken(view.code, r.data.token);
    onChange(r.data.view);
  }

  return (
    <div className="flex flex-col gap-3">
      {mine ? <p>You replied <strong>{ANSWERS.find(a => a.value === mine.answer)!.label.toLowerCase()}</strong>, {mine.name}. Change it any time.</p>
        : <Field id="rsvp-name" label="Your first name" value={name} onChange={setName} maxLength={24} autoCapitalize="words" />}
      <div className="party-answers party-reply" role="group" aria-label="Your reply">
        {ANSWERS.map(a => (
          <Button key={a.value} kind={mine?.answer === a.value ? "primary" : "secondary"} disabled={busy} onClick={() => answer(a.value)}>{a.label}</Button>
        ))}
      </div>
      <Problem>{problem}</Problem>
    </div>
  );
}

function Guests({ view }: { view: EventView }) {
  if (!view.rsvps.length) return <p className="text-sm text-muted">No replies yet.</p>;
  return (
    <div className="flex flex-col gap-2">
      {ANSWERS.map(a => {
        const names = view.rsvps.filter(r => r.answer === a.value).map(r => r.name);
        return names.length ? <p key={a.value}><span className="text-muted">{a.list} ({names.length}):</span> {names.join(", ")}</p> : null;
      })}
    </div>
  );
}

function HostTools({ view, tokenRef, onChange, accounts, linkToken }: {
  view: EventView; tokenRef: React.RefObject<string | null>; onChange: (v: EventView) => void; accounts: boolean; linkToken: string | null;
}) {
  const router = useRouter();
  const [problem, setProblem] = useState<string | null>(null);
  const [copied, setCopied] = useState("");
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<PlanDetails | null>(null);
  const starting = useRef(false);
  const url = typeof window === "undefined" ? "" : `${window.location.origin}/e/${view.code}`;
  const message = `${view.host} is hosting a murder mystery: ${view.title}. ${formatWhen(view.startsAt, view.timeZone)}${view.venue ? `, ${view.venue}` : ""}. Tap to reply: ${url}`;

  async function copy(what: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
    } catch {
      setProblem("Couldn’t copy. Press and hold to copy it instead.");
    }
  }

  async function act(path: string, body: unknown = {}) {
    setBusy(true);
    setProblem(null);
    const r = await eventApi<EventView>(`/${view.code}/${path}`, { token: tokenRef.current, body });
    setBusy(false);
    if (!r.ok) return setProblem(r.message), false;
    onChange(r.data);
    return true;
  }

  async function start() {
    if (starting.current) return;
    starting.current = true;
    setBusy(true);
    setProblem(null);
    const r = await eventApi<{ code: string; token: string }>(`/${view.code}/start`, { token: tokenRef.current, body: {} });
    if (!r.ok) {
      starting.current = false;
      setBusy(false);
      return setProblem(r.message);
    }
    setToken(r.data.code, r.data.token);
    router.push(`/g/${r.data.code}`);
  }

  const listed = view.guestList !== null;
  const made = (view.manage?.list.length ?? 0) > 0;
  if (view.status === "cancelled" || view.status === "ended") return null;
  if (view.status === "started") {
    return <Button kind="primary" disabled={busy} onClick={start}>Go to your game →</Button>;
  }

  if (editing) {
    return (
      <form id="guest-list" className="flex flex-col gap-3" onSubmit={async e => {
        e.preventDefault();
        if (await act("edit", editing)) setEditing(null);
      }}>
        <PlanFields value={editing} onChange={setEditing} />
        <Problem>{problem}</Problem>
        <Button kind="primary" type="submit" disabled={busy}>Save changes</Button>
        <Button onClick={() => setEditing(null)}>Never mind</Button>
      </form>
    );
  }

  const details = (
    <div className="party-answers">
      <Button disabled={busy} onClick={() => setEditing({
        title: view.title, ...localParts(view.startsAt, view.timeZone), timeZone: view.timeZone, venue: view.venue, notes: view.notes,
      })}>Edit details</Button>
      <Button disabled={busy} onClick={() => {
        if (window.confirm("Call off this party? Guests will see it’s cancelled.")) void act("cancel");
      }}>Cancel party</Button>
    </div>
  );

  if (listed) {
    return (
      <div id="guest-list" className="flex scroll-mt-4 flex-col gap-4">
        <Panel label={made ? "1. Your guest list" : "1. Make your guest list"}>
          {made ? <HostList view={view} act={act} /> : <ListBuilder view={view} act={act} />}
        </Panel>
        {made && view.manage?.card && <CharacterCard card={view.manage.card} label="2. Your own character" />}
        {made && (
          <Panel label="3. On the night">
            <p>When everyone’s there, start the game. Each guest taps their link and lands in their seat. Secrets and the killer’s identity arrive on their phones.</p>
            <Button kind="primary" disabled={busy} onClick={start}>Start the game</Button>
          </Panel>
        )}
        <Problem>{problem}</Problem>
        <KeepParty view={view} token={linkToken} accounts={accounts} act={act} />
        {details}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <p>{view.counts.going} coming · {view.counts.maybe} maybe · {view.counts.no} can’t make it</p>
      <Panel label="Invite your guests">
        <p className="break-words text-sm">{message}</p>
        <Button kind="primary" onClick={async () => {
          if (!navigator.share) return copy("share", url);
          try {
            await navigator.share({ url });
          } catch (error) {
            if ((error as Error).name !== "AbortError") await copy("share", url);
          }
        }}>{copied === "share" ? "Link copied" : "Share invitation"}</Button>
        <div className="party-answers">
          <Button onClick={() => copy("message", message)}>{copied === "message" ? "Copied" : "Copy message"}</Button>
          <Button onClick={() => copy("link", url)}>{copied === "link" ? "Copied" : "Copy link"}</Button>
        </div>
      </Panel>
      <Button kind="primary" disabled={busy} onClick={start}>Start the game</Button>
      <p className="text-sm text-muted">On the night, start the game and everyone joins with the code, like any game.</p>
      <Problem>{problem}</Problem>
      <KeepParty view={view} token={linkToken} accounts={accounts} act={act} />
      {details}
    </div>
  );
}
