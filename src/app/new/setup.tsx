"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { api, setToken } from "@/client/api";
import { browserTimeZone, eventApi, setEventToken } from "@/client/events";
import { SettingBackdrop, SettingScene } from "@/client/scenes";
import { Button, Field, Problem, Segmented, Wordmark } from "@/client/ui";
import type { Difficulty } from "@/lib/engine/input";
import { PRESETS } from "@/lib/engine/settings";
import { SETTING_TEASERS } from "@/lib/teasers";

import { PlanFields, type PlanDetails } from "./plan-fields";
import "./setup.css";

type Mood = "dry_serious" | "light_comedy" | "unsettling";

const teasers = SETTING_TEASERS;

const TIES = [
  { value: "Our host for the weekend", label: "The host" },
  { value: "A rich relative whose will we are all in", label: "A rich relative" },
  { value: "An old friend who knew everyone's secrets", label: "An old friend" },
  { value: "The boss, who signs all of our paychecks", label: "The boss" },
  { value: "own", label: "Write your own" },
];

const OPEN_GATE = { enforcing: false, signedIn: false, locked: [] as string[], writtenLocked: false };

export default function NewGame({ stories, plan = false, gate = OPEN_GATE, account }: {
  stories: { id: string; title: string; teaser: string; settingId: string }[];
  plan?: boolean;
  gate?: typeof OPEN_GATE;
  account?: ReactNode;
}) {
  const [planning, setPlanning] = useState(plan);
  const [when, setWhen] = useState<PlanDetails>(() => ({
    title: "", date: "", time: "19:00", timeZone: typeof window === "undefined" ? "UTC" : browserTimeZone(), venue: "", notes: "",
  }));
  const availableCase = (id: string) =>
    stories.find(s => s.settingId === id && !gate.locked.includes(s.id))?.id ?? "";
  const defaultStory = (id: string, ahead: boolean) =>
    ahead || gate.writtenLocked ? availableCase(id) : "";
  const [storyId, choose] = useState(() => defaultStory("manor", plan));
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [setting, setSetting] = useState("manor");
  const options = stories.filter(s => s.settingId === setting);
  const [details, setDetails] = useState(false);
  const scene = PRESETS.find(p => p.id === setting)!;
  const [victimName, setVictimName] = useState("");
  const [tie, setTie] = useState(TIES[0]!.value);
  const [ownTie, setOwnTie] = useState("");
  const [mood, setMood] = useState<Mood>("dry_serious");
  const [difficulty, setDifficulty] = useState<Difficulty>("classic");
  const [roomCount, setRoomCount] = useState(4);
  const [minutesPerRoom, setMinutes] = useState(10);
  const [problem, setProblem] = useState<string | null>(null);
  const [accountHelp, setAccountHelp] = useState(false);
  const [busy, setBusy] = useState(false);

  const creating = useRef(false);
  const victimTie = tie === "own" ? ownTie.trim() : tie;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (creating.current) return;
    setAccountHelp(false);
    if (!hostName.trim()) return setProblem("Add your first name.");
    if (!storyId && !victimName.trim()) return setProblem("Someone has to die. Give them a name.");
    if (!storyId && victimTie.length < 3) return setProblem("Say who they were to you all.");
    if (planning && !when.title.trim()) return setProblem("Give your party a name.");
    if (planning && !when.date) return setProblem("Pick a date.");
    setProblem(null);
    creating.current = true;
    setBusy(true);
    const choices = storyId ? { storyId, settingId: setting, hostName, minutesPerRoom } : {
      hostName: hostName.trim(),
      settingId: setting,
      victimName: victimName.trim(),
      victimTie,
      mood,
      difficulty,
      roomCount,
      minutesPerRoom,
    };
    if (planning) {
      const { hostName: host, ...setup } = choices;
      const e = await eventApi<{ code: string; token: string }>("", { body: { ...when, hostName: host.trim(), setup } });
      if (!e.ok) {
        creating.current = false;
        setBusy(false);
        return setProblem(e.message);
      }
      setEventToken(e.data.code, e.data.token);
      return router.push(`/e/${e.data.code}`);
    }
    const r = await api<{ code: string; token: string }>("", { body: choices });
    if (!r.ok) {
      creating.current = false;
      setBusy(false);
      setAccountHelp(r.error === "sign_in" || r.error === "pass_required");
      return setProblem(r.message);
    }
    setToken(r.data.code, r.data.token);
    router.push(`/g/${r.data.code}`);
  }

  function changeStep(next: boolean) {
    setDetails(next);
    setProblem(null);
    window.scrollTo(0, 0);
    requestAnimationFrame(() => document.querySelector<HTMLElement>("#setup-title")?.focus());
  }

  return (
    <main className={`setup ${details ? "configuring" : ""}`}>
      <div className="scenery" aria-hidden="true">
        <div><SettingBackdrop id={setting} /></div>
      </div>
      <header>
        <Wordmark />
        <div className="header-actions">
          {details ? (
            <button disabled={busy} onClick={() => changeStep(false)}>← Location</button>
          ) : <Link href="/">← Home</Link>}
          {account}
        </div>
      </header>
      {!details ? (
        <section className="locations">
          <h1 id="setup-title" tabIndex={-1} className="eyebrow">Choose your setting</h1>
          <div aria-live="polite" aria-atomic="true">
            <h2 className="font-display">{scene.name}</h2>
            <p>{teasers[setting]}</p>
          </div>
          <fieldset className="scene-picker">
            <legend className="sr-only">Location</legend>
            {PRESETS.map(p => (
              <label key={p.id} title={p.name}>
                <input className="sr-only" type="radio" name="setting" id={`setting-${p.id}`}
                  checked={setting === p.id} onChange={() => { setSetting(p.id); choose(defaultStory(p.id, planning)); }} />
                <span className="scene-thumb"><SettingScene id={p.id} still /></span>
                <span>{p.name}</span>
                {planning && availableCase(p.id) && <span className="card-tag">Cards</span>}
              </label>
            ))}
          </fieldset>
          <div className="mode-picker">
            <Segmented name="mode" label="When are you playing?" value={planning ? "plan" : "now"} onChange={v => {
              setPlanning(v === "plan");
              choose(defaultStory(setting, v === "plan"));
              window.history.replaceState(null, "", v === "plan" ? "/new?plan=1" : "/new");
            }} options={[{ value: "now", label: "Play now" }, { value: "plan", label: "Plan a game" }]} />
          </div>
          {planning && <p className="card-hint" role="status">
            {availableCase(setting) ? "Add guests and send character cards after setup."
              : gate.writtenLocked ? "This setting needs a pass."
              : "Custom stories use RSVPs. Choose a setting marked Cards to send characters ahead."}
          </p>}
          {gate.writtenLocked && !storyId ? (
            <Link className="bg-[#692f35] text-[#eee5d5] flex min-h-[52px] w-full max-w-[360px] items-center justify-center rounded-md font-semibold"
              href={gate.signedIn ? "/account/checkout" : "/account"}>
              {gate.signedIn ? "Get a pass" : "Sign in to unlock this setting"}
            </Link>
          ) : <Button kind="primary" onClick={() => changeStep(true)}>Continue →</Button>}
        </section>
      ) : (
        <form onSubmit={submit} className="case-details">
          <div>
            <p className="eyebrow">{scene.name} · {scene.tag}</p>
            <h1 id="setup-title" tabIndex={-1} className="font-display">{planning ? "Plan your party" : "Set the scene"}</h1>
          </div>
          {planning && <p className="text-sm text-muted" role="status">
            {storyId ? "Next, add your guests, pick a detective and send each person a character card."
              : "Custom stories use RSVPs. Characters arrive when you start the game."}
          </p>}
          {options.length > 0 && <fieldset className="story-choices grid gap-2">
            <legend className="sr-only">Story</legend>
            {[...options, { id: "", title: "Write one for us", teaser: "" }].map(s => {
              const locked = s.id ? gate.locked.includes(s.id) : gate.writtenLocked;
              return (
              <label key={s.id} className={"story-choice flex items-center gap-3 rounded-[8px] border border-line-strong p-3" + (locked ? " opacity-60" : "")}>
                <input type="radio" name="story" checked={storyId === s.id} disabled={locked} onChange={() => choose(s.id)} />
                <span><strong className="font-display">{s.title}</strong>
                  {s.teaser && <span className="block text-sm">{s.teaser}</span>}
                  <small className="block text-muted">{locked ? "Locked · needs a pass" : s.id ? (planning ? "Includes character cards" : "Starts right away · 4 rounds") : "Takes a minute or two"}</small>
                </span>
              </label>
            );})}
            {gate.writtenLocked && <Link href={gate.signedIn ? "/account/checkout" : "/account"} className="underline underline-offset-4">
              {gate.signedIn ? "Unlock every case for $10 a week" : "Sign in to unlock every case for $10 a week"}
            </Link>}
          </fieldset>}
          <div className={storyId ? "" : "pair"}>
            <Field id="host" label="Your first name" value={hostName} onChange={setHostName} maxLength={24} autoCapitalize="words" />
            {!storyId && <Field id="victim" label="Victim’s name" value={victimName} onChange={setVictimName} maxLength={60} placeholder="Uncle Alistair" autoCapitalize="words" />}
          </div>
          {!storyId && <>
          <label className="flex flex-col gap-2">
            <span className="field-label">Who was the victim to your group?</span>
            <select className="field font-normal" value={tie} onChange={e => setTie(e.target.value)}>
              {TIES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
          </label>
          {tie === "own" && <Field id="own-tie" label="Your connection" value={ownTie} onChange={setOwnTie} maxLength={200} placeholder="Our landlord" />}
          <Segmented name="mood" label="Story tone" value={mood} onChange={setMood} options={[
            { value: "dry_serious", label: "Serious" },
            { value: "light_comedy", label: "Funny" },
            { value: "unsettling", label: "Spooky" },
          ]} />
          <div className="flex flex-col gap-1.5">
            <Segmented name="difficulty" label="Case difficulty" value={difficulty} onChange={setDifficulty} options={[
              { value: "rookie", label: "Rookie" },
              { value: "classic", label: "Classic" },
              { value: "expert", label: "Expert" },
            ]} />
            <p className="text-sm text-muted" aria-live="polite">{{
              rookie: "Follow clear clues with a little help from the detective.",
              classic: "Compare stories across rooms to catch a lie.",
              expert: "Untangle alibis and retrace the crime across three rooms.",
            }[difficulty]}</p>
          </div>
          </>}
          <div className={storyId ? "" : "pair"}>
            {!storyId && <Segmented name="rooms" label="Rounds" value={roomCount} onChange={setRoomCount} options={[3,4,5].map(value => ({ value, label: String(value) }))} />}
            <Segmented name="minutes" label="Minutes per round" value={minutesPerRoom} onChange={setMinutes} options={[8,10,15].map(value => ({ value, label: String(value) }))} />
          </div>
          <p className="text-sm text-muted" aria-live="polite">{(storyId ? 4 : roomCount) * minutesPerRoom} minutes of questioning, plus voting and the reveal.</p>
          {planning && <PlanFields value={when} onChange={setWhen} />}
          <Problem>{problem}</Problem>
          {accountHelp && problem && <Link href="/account" className="underline">Manage your account</Link>}
          <Button kind="primary" type="submit" disabled={busy}>{planning ? (busy ? "Making your invite…" : storyId ? "Next → Add guests" : "Make the invite") : busy ? "Creating game…" : "Create game"}</Button>
        </form>
      )}
    </main>
  );
}
