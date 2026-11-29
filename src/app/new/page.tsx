"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setToken } from "@/client/api";
import { Board, Button, Chips, Field, Hint, Label, Problem, Segmented, Title, TopBar } from "@/client/ui";
import { PRESETS } from "@/lib/engine/settings";

type Mood = "dry_serious" | "light_comedy" | "unsettling";

const TIES = [
  { value: "Our host for the weekend", label: "The host" },
  { value: "A rich relative whose will we are all in", label: "A rich relative" },
  { value: "An old friend who knew everyone's secrets", label: "An old friend" },
  { value: "The boss, who signs all of our paychecks", label: "The boss" },
  { value: "own", label: "Write your own", dashed: true },
];

export default function NewGame() {
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [setting, setSetting] = useState("manor");
  const [custom, setCustom] = useState("");
  const [victimName, setVictimName] = useState("");
  const [tie, setTie] = useState(TIES[0]!.value);
  const [ownTie, setOwnTie] = useState("");
  const [mood, setMood] = useState<Mood>("dry_serious");
  const [roomCount, setRoomCount] = useState(4);
  const [minutesPerRoom, setMinutes] = useState(10);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const victimTie = tie === "own" ? ownTie.trim() : tie;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hostName.trim()) return setProblem("Add your first name.");
    if (setting === "custom" && custom.trim().length < 3) return setProblem("Describe where it happens, or pick a place.");
    if (!victimName.trim()) return setProblem("Someone has to die. Give them a name.");
    if (victimTie.length < 3) return setProblem("Say who they were to you all.");
    setBusy(true);
    const r = await api<{ code: string; token: string }>("", {
      body: {
        hostName: hostName.trim(),
        settingId: setting,
        customSetting: setting === "custom" ? custom.trim() : undefined,
        victimName: victimName.trim(),
        victimTie,
        mood,
        roomCount,
        minutesPerRoom,
      },
    });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    setToken(r.data.code, r.data.token);
    router.push(`/g/${r.data.code}`);
  }

  return (
    <Board>
      <TopBar />
      <Title sub="Two minutes. Then you play like everyone else, and know no more than they do.">Set the scene</Title>
      <form onSubmit={submit} className="flex flex-col gap-6">
        <Field id="host" label="Your first name" value={hostName} onChange={setHostName} maxLength={24} autoCapitalize="words" />

        <fieldset className="m-0 flex flex-col gap-2.5 border-0 p-0">
          <legend className="mb-2 p-0 text-[13px] font-semibold">Where it happens</legend>
          <div className="grid grid-cols-2 gap-2">
            {PRESETS.map((p) => {
              const on = setting === p.id;
              return (
                <label
                  key={p.id}
                  className={`flex min-h-[58px] cursor-pointer flex-col justify-center rounded-md px-3 ${
                    on ? "border-2 border-red bg-red-wash" : "border border-line bg-surface"
                  }`}
                >
                  <input type="radio" name="setting" id={`setting-${p.id}`} checked={on} onChange={() => setSetting(p.id)} className="sr-only" />
                  <span className={`text-sm ${on ? "font-semibold" : "font-medium"}`}>{p.name}</span>
                  <span className="text-xs text-muted">{p.tag}</span>
                </label>
              );
            })}
          </div>
          <input
            id="custom-setting"
            value={custom}
            onChange={(e) => {
              setCustom(e.target.value);
              setSetting(e.target.value.trim() ? "custom" : "manor");
            }}
            onFocus={() => custom.trim() && setSetting("custom")}
            maxLength={300}
            autoComplete="off"
            placeholder="Or describe your own: a frat house, the office party..."
            aria-label="Describe your own setting"
            className={`min-h-[50px] w-full rounded-md bg-transparent px-3.5 font-sans text-[15px] text-text placeholder:text-faint focus:outline-none ${
              setting === "custom" ? "border-2 border-red" : "border border-dashed border-line-strong"
            }`}
          />
        </fieldset>

        <Field id="victim" label="Who dies" value={victimName} onChange={setVictimName} maxLength={60} placeholder="Uncle Alistair" autoCapitalize="words" />

        <div className="flex flex-col gap-2.5">
          <Label>Who they were to you</Label>
          <Chips name="tie" options={TIES} value={tie} onChange={setTie} />
          {tie === "own" ? (
            <Field id="own-tie" value={ownTie} onChange={setOwnTie} maxLength={200} placeholder="e.g. our landlord, who was about to sell the house" dashed />
          ) : null}
        </div>

        <Segmented name="mood" label="Tone" value={mood} onChange={setMood} options={[
          { value: "dry_serious", label: "Serious" },
          { value: "light_comedy", label: "Funny" },
          { value: "unsettling", label: "Spooky" },
        ]} />
        <div className="grid grid-cols-2 gap-3">
          <Segmented name="rooms" label="Rooms" value={roomCount} onChange={setRoomCount} options={[
            { value: 3, label: "3" }, { value: 4, label: "4" }, { value: 5, label: "5" },
          ]} />
          <Segmented name="minutes" label="Minutes each" value={minutesPerRoom} onChange={setMinutes} options={[
            { value: 8, label: "8" }, { value: 10, label: "10" }, { value: 15, label: "15" },
          ]} />
        </div>
        <Hint>Nobody needs to move between real rooms. Each room is a round of the game.</Hint>
        <Problem>{problem}</Problem>
        <Button kind="primary" type="submit" disabled={busy}>{busy && setting === "custom" ? "Drawing the house..." : "Open the doors"}</Button>
      </form>
    </Board>
  );
}
