import { expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { GuestScreenProps } from "./types";
import { BriefScreen, RoomScreen } from "./screens/play";
import { RevealScreen, VotingScreen } from "./screens/end";

function props(culprit: boolean) {
  const you = { id: "1", name: "Jo" };
  const note = [{ roomId: "hall", text: "Private note" }];
  return { v: {
    you, guests: [you], code: "ABCDEF", settingName: "Manor", roomIndex: 0,
    rooms: [{ id: "hall", name: "Hall", connections: [] }],
    voting: { suspects: [], mine: null },
    role: { surname: "Hill", roleLine: "The heiress", personality: "Quiet",
      secret: "The watch", evening: "Dinner", talkAbout: [],
      ...(culprit ? { kind: "murderer", whatYouDid: "You hid it.", tips: note }
        : { kind: "guest", clues: note }) }
  } } as unknown as GuestScreenProps;
}

it("uses identical ballots for both private roles", () => {
  expect(renderToStaticMarkup(<VotingScreen {...props(true)} />))
    .toBe(renderToStaticMarkup(<VotingScreen {...props(false)} />));
});

for (const Screen of [BriefScreen, RoomScreen]) {
  it(`keeps ${Screen.name} visually identical outside the words on private sheets`, () => {
    const render = (culprit: boolean) => renderToStaticMarkup(<Screen {...props(culprit)} />);
    const guest = render(false);
    const murderer = render(true);
    expect(murderer).toContain("You hid it.");
    expect(guest).not.toContain("You hid it.");
    const layout = (html: string) => html.replace(/<section class="[^"]*case-paper[^"]*"[^>]*>.*?<\/section>/gs, "sheet");
    expect(layout(murderer)).toBe(layout(guest));
    expect(guest).toMatch(/case-paper[^>]*>.*?Your secret.*?The watch/s);
  });
}

it("offers a covered review of your notes before voting", () => {
  const html = renderToStaticMarkup(<VotingScreen {...props(false)} />);
  expect(html).toMatch(/<details[^>]*><summary[^>]*>Review your clues.*?Private note.*?<\/details>/s);
});

it("asks once about missing players and never asks on a complete ballot", async () => {
  const { advanceWithCheck } = await import("./screens/play");
  const { v } = props(false);
  const act = vi.fn(async () => true);
  const confirm = vi.fn().mockReturnValueOnce(false).mockReturnValueOnce(true);
  vi.stubGlobal("window", { confirm });
  try {
    v.voting!.waiting = ["Robin", "Alex"];
    await advanceWithCheck(v, act);
    expect(confirm).toHaveBeenCalledWith(expect.stringContaining("Robin, Alex"));
    expect(act).not.toHaveBeenCalled();
    await advanceWithCheck(v, act);
    expect(act).toHaveBeenCalledWith("/advance", expect.objectContaining({ from: expect.objectContaining({ confirmMissing: true }) }));
    v.voting!.waiting = [];
    await advanceWithCheck(v, act);
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(act).toHaveBeenCalledTimes(2);
  } finally {
    vi.unstubAllGlobals();
  }
});

it("shows the same listening screen to the murderer and everyone else", () => {
  const html = (culprit: boolean) => {
    const p = props(culprit);
    return renderToStaticMarkup(<RevealScreen {...p} v={{ ...p.v, stage: "reveal", reveal: null }} />);
  };
  expect(html(true)).toBe(html(false));
  expect(html(true)).toContain("Listen to the detective");
});
