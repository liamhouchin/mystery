"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, setToken } from "@/client/api";
import { Board, Button, Choices, Field, Hint, Problem, Title } from "@/client/ui";

type Mood = "dry_serious" | "light_comedy" | "unsettling";

export default function NewGathering() {
  const router = useRouter();
  const [hostName, setHostName] = useState("");
  const [victimName, setVictimName] = useState("");
  const [victimTie, setVictimTie] = useState("");
  const [mood, setMood] = useState<Mood>("dry_serious");
  const [roomCount, setRoomCount] = useState(4);
  const [minutesPerRoom, setMinutes] = useState(10);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!hostName.trim()) return setProblem("Give your own first name.");
    if (!victimName.trim()) return setProblem("Someone has to die. Give them a name.");
    if (victimTie.trim().length < 3) return setProblem("Say who the victim was to you all.");
    setBusy(true);
    const r = await api<{ code: string; token: string }>("", {
      body: { hostName: hostName.trim(), victimName: victimName.trim(), victimTie: victimTie.trim(), mood, roomCount, minutesPerRoom },
    });
    setBusy(false);
    if (!r.ok) return setProblem(r.message);
    setToken(r.data.code, r.data.token);
    router.push(`/g/${r.data.code}`);
  }

  return (
    <Board>
      <Title sub="Five minutes of your evening. Then you play like everyone else, and know no more than they do.">
        Arrange a gathering
      </Title>
      <form onSubmit={submit} className="flex flex-col gap-5">
        <Field id="host" label="Your first name" value={hostName} onChange={setHostName} maxLength={24} autoCapitalize="words" />
        <Field id="victim" label="Who has died" value={victimName} onChange={setVictimName} maxLength={60} placeholder="Mr. Alistair Crane" autoCapitalize="words" />
        <Field id="tie" label="Who they were to you all" value={victimTie} onChange={setVictimTie} maxLength={200} placeholder="A wine merchant who hosted us every winter" />
        <Choices name="mood" label="The mood" value={mood} onChange={setMood} options={[
          { value: "dry_serious", label: "Serious" },
          { value: "light_comedy", label: "Comic" },
          { value: "unsettling", label: "Eerie" },
        ]} />
        <Choices name="rooms" label="Rooms" value={roomCount} onChange={setRoomCount} options={[
          { value: 3, label: "3" }, { value: 4, label: "4" }, { value: 5, label: "5" },
        ]} />
        <Choices name="minutes" label="Minutes in each" value={minutesPerRoom} onChange={setMinutes} options={[
          { value: 8, label: "8" }, { value: 10, label: "10" }, { value: 15, label: "15" },
        ]} />
        <Hint>The story is set in an imagined country house. You need not move between real rooms; each room is a round of the evening.</Hint>
        <Problem>{problem}</Problem>
        <Button primary type="submit" disabled={busy}>Open the doors</Button>
      </form>
    </Board>
  );
}
