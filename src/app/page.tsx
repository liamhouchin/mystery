"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Board, Button, Field, Hint, Label, Numbered, Title, TopBar } from "@/client/ui";

export default function FrontDoor() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const clean = code.replace(/[^a-z0-9]/gi, "").toUpperCase();

  return (
    <Board blood={1}>
      <TopBar />
      <Title sub="A murder mystery written for your group in about a minute, played on your phones. 4 to 8 players, about an hour.">
        One of you did it.
      </Title>
      <section className="flex flex-col gap-2.5">
        <Label>How it works</Label>
        <Numbered
          items={[
            "One person sets it up. Everyone else scans a code. No app, no accounts.",
            "You each get a character, a secret, and a clue in every room.",
            "A detective leads the questions. One player is lying.",
            "At the end, everyone names who did it.",
          ]}
        />
      </section>
      <Button kind="primary" onClick={() => router.push("/new")}>Set up a game</Button>
      <form
        className="mt-3 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean.length === 6) router.push(`/g/${clean}`);
        }}
      >
        <Field id="code" label="Joining a game? Enter the code" value={code} onChange={setCode} maxLength={8} placeholder="6 letters, e.g. K7QPMA" autoCapitalize="characters" />
        <Button type="submit" disabled={clean.length !== 6}>Join</Button>
      </form>
      <Hint>Or just scan the code on the host's screen.</Hint>
    </Board>
  );
}
