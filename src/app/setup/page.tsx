"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Player, SetupConfig } from "@/lib/schemas/setup-form";

const D12_LABELS = [
  "Building the crime timeline...",
  "Assigning secrets...",
  "Writing character briefs...",
  "Scheduling clue delivery...",
];

const emptyPlayer = (isOrganiser = false): Player => ({
  name: "",
  phone: "",
  email: "",
  isOrganiser,
  cannotBeMurderer: false,
});

export default function SetupPage() {
  const router = useRouter();
  const [players, setPlayers] = useState<Player[]>([
    emptyPlayer(true),
    emptyPlayer(),
    emptyPlayer(),
    emptyPlayer(),
  ]);
  const [templateId, setTemplateId] = useState("coillemore_house");
  const [tone, setTone] = useState<SetupConfig["location"]["tone"]>("dry_serious");
  const [playStyle, setPlayStyle] =
    useState<SetupConfig["location"]["playStyle"]>("act_as_yourselves");
  const [victimName, setVictimName] = useState("");
  const [victimDescription, setVictimDescription] = useState("");
  const [victimConnection, setVictimConnection] = useState("");
  const [duration, setDuration] = useState<45 | 60 | 90>(60);
  const [difficulty, setDifficulty] =
    useState<SetupConfig["settings"]["difficulty"]>("Medium");
  const [organiserEmail, setOrganiserEmail] = useState("");

  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const updatePlayer = (idx: number, patch: Partial<Player>) =>
    setPlayers((curr) =>
      curr.map((p, i) => (i === idx ? { ...p, ...patch } : p)),
    );

  const setOrganiser = (idx: number) =>
    setPlayers((curr) =>
      curr.map((p, i) => ({ ...p, isOrganiser: i === idx })),
    );

  const addPlayer = () =>
    setPlayers((curr) => (curr.length < 8 ? [...curr, emptyPlayer()] : curr));

  const removePlayer = (idx: number) =>
    setPlayers((curr) =>
      curr.length > 4 ? curr.filter((_, i) => i !== idx) : curr,
    );

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);

    const config: SetupConfig = {
      players,
      location: {
        templateId,
        tone,
        playStyle,
        contentRestrictions: [],
      },
      victim: { victimName, victimDescription, victimConnection },
      settings: { duration, difficulty },
      organiserEmail,
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });

      if (!res.ok || !res.body) {
        const text = await res.text();
        throw new Error(text || `HTTP ${res.status}`);
      }

      // Cycle the label display while the call runs (D-12).
      let labelIdx = 0;
      setLabel(D12_LABELS[0]);
      const labelTimer = window.setInterval(() => {
        labelIdx = Math.min(labelIdx + 1, D12_LABELS.length - 1);
        setLabel(D12_LABELS[labelIdx]);
      }, 8000);

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() ?? "";
          for (const evt of events) {
            const line = evt.trim().replace(/^data:\s*/, "");
            if (!line) continue;
            let parsed: {
              label?: string;
              error?: string;
              done?: boolean;
              mystery?: unknown;
            };
            try {
              parsed = JSON.parse(line);
            } catch {
              continue;
            }
            if (parsed.error) throw new Error(parsed.error);
            if (parsed.done && parsed.mystery) {
              window.sessionStorage.setItem(
                "whodunit:mystery",
                JSON.stringify(parsed.mystery),
              );
              window.sessionStorage.setItem(
                "whodunit:config",
                JSON.stringify(config),
              );
              window.clearInterval(labelTimer);
              router.push("/game");
              return;
            }
          }
        }
      } finally {
        window.clearInterval(labelTimer);
      }
      throw new Error("Stream closed before mystery was delivered.");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
      setLabel(null);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-12">
      <h1 className="text-3xl font-bold">Set up your mystery</h1>
      <p className="mt-2 text-ink/70">
        4–8 players, one organiser, one victim (always an NPC).
      </p>

      <form onSubmit={onSubmit} className="mt-10 space-y-10">
        <section>
          <h2 className="text-xl font-bold">Players</h2>
          <ul className="mt-4 space-y-3">
            {players.map((p, idx) => (
              <li
                key={idx}
                className="rounded-md border border-ink/20 bg-cream p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="text-sm">
                    First name
                    <input
                      type="text"
                      value={p.name}
                      onChange={(e) =>
                        updatePlayer(idx, { name: e.target.value })
                      }
                      required
                      className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
                    />
                  </label>
                  <label className="text-sm">
                    Phone (E.164)
                    <input
                      type="tel"
                      placeholder="+447700900123"
                      value={p.phone}
                      onChange={(e) =>
                        updatePlayer(idx, { phone: e.target.value })
                      }
                      required
                      className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
                    />
                  </label>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-2">
                    <input
                      type="radio"
                      name="organiser"
                      checked={p.isOrganiser}
                      onChange={() => setOrganiser(idx)}
                    />
                    Organiser
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={p.cannotBeMurderer}
                      onChange={(e) =>
                        updatePlayer(idx, {
                          cannotBeMurderer: e.target.checked,
                        })
                      }
                    />
                    Cannot be murderer
                  </label>
                  {players.length > 4 && (
                    <button
                      type="button"
                      onClick={() => removePlayer(idx)}
                      className="ml-auto text-accent underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
          {players.length < 8 && (
            <button
              type="button"
              onClick={addPlayer}
              className="mt-4 rounded-md border border-ink/40 px-4 py-2 text-sm"
            >
              + Add player
            </button>
          )}
        </section>

        <section>
          <h2 className="text-xl font-bold">Location & tone</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Template
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              >
                <option value="coillemore_house">
                  Coillemore House (4 rooms)
                </option>
              </select>
            </label>
            <label className="text-sm">
              Tone
              <select
                value={tone}
                onChange={(e) =>
                  setTone(e.target.value as typeof tone)
                }
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              >
                <option value="dry_serious">Dry / Serious</option>
                <option value="light_comedy">Light comedy</option>
                <option value="spooky">Spooky</option>
                <option value="family_friendly">Family friendly</option>
              </select>
            </label>
            <label className="text-sm">
              Play style
              <select
                value={playStyle}
                onChange={(e) =>
                  setPlayStyle(e.target.value as typeof playStyle)
                }
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              >
                <option value="act_as_yourselves">Act as yourselves</option>
                <option value="dress_up_in_character">
                  Dress up in character
                </option>
              </select>
            </label>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">Victim</h2>
          <div className="mt-4 grid grid-cols-1 gap-4">
            <label className="text-sm">
              Name
              <input
                type="text"
                value={victimName}
                onChange={(e) => setVictimName(e.target.value)}
                required
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm">
              One-line description
              <input
                type="text"
                value={victimDescription}
                onChange={(e) => setVictimDescription(e.target.value)}
                required
                minLength={10}
                maxLength={200}
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              />
            </label>
            <label className="text-sm">
              Connection to the group
              <input
                type="text"
                value={victimConnection}
                onChange={(e) => setVictimConnection(e.target.value)}
                required
                minLength={10}
                maxLength={200}
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              />
            </label>
          </div>
        </section>

        <section>
          <h2 className="text-xl font-bold">Game settings</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="text-sm">
              Duration (minutes)
              <select
                value={duration}
                onChange={(e) =>
                  setDuration(Number(e.target.value) as 45 | 60 | 90)
                }
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              >
                <option value={45}>45</option>
                <option value={60}>60</option>
                <option value={90}>90</option>
              </select>
            </label>
            <label className="text-sm">
              Difficulty
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as typeof difficulty)
                }
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              >
                <option>Easy</option>
                <option>Medium</option>
                <option>Hard</option>
              </select>
            </label>
            <label className="sm:col-span-2 text-sm">
              Organiser email (for the ANSWER email)
              <input
                type="email"
                value={organiserEmail}
                onChange={(e) => setOrganiserEmail(e.target.value)}
                className="mt-1 w-full rounded-sm border border-ink/30 bg-white px-3 py-2"
              />
            </label>
          </div>
        </section>

        <div>
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-ink px-6 py-3 text-cream transition hover:bg-accent disabled:opacity-60"
          >
            {busy ? (label ?? "Generating...") : "Generate mystery"}
          </button>
          {error && (
            <p className="mt-4 rounded-md border border-accent/40 bg-accent/10 p-3 text-sm text-accent">
              {error}
            </p>
          )}
        </div>
      </form>
    </main>
  );
}
