"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Board, Button, Field, Hint, Paper, Title } from "@/client/ui";

export default function FrontDoor() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const clean = code.replace(/[^a-z0-9]/gi, "").toUpperCase();

  return (
    <Board blood={1}>
      <Title sub="A murder mystery written for your friends and the house you are in, played on your phones for one evening.">
        Dreadful
      </Title>
      <Paper label="HOW IT GOES" stamp="4 TO 8 GUESTS">
        <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[16px] leading-normal">
          <li className="border-l-2 border-ink-soft pl-3">One of you sets the scene. Everyone scans a code.</li>
          <li className="border-l-2 border-ink-soft pl-3">Each guest gets a part, a secret, and one clue per room.</li>
          <li className="border-l-2 border-ink-soft pl-3">A detective leads you from room to room. One of you is lying.</li>
          <li className="border-l-2 border-ink-soft pl-3">At the end, everyone names a culprit.</li>
        </ul>
      </Paper>
      <Button primary onClick={() => router.push("/new")}>Arrange a gathering</Button>
      <form
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean.length === 6) router.push(`/g/${clean}`);
        }}
      >
        <Field id="code" label="Or join one with its code" value={code} onChange={setCode} maxLength={8} placeholder="CRANE4" autoCapitalize="characters" />
        <Button type="submit" disabled={clean.length !== 6}>Join</Button>
      </form>
      <Hint>No app to install. No accounts.</Hint>
    </Board>
  );
}
