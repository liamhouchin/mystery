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
    victimName: "Sir Oswin", victimTie: "The owner of the hall", staff: [{ name: "Mrs. Pell", role: "Housekeeper" }],
    rooms: [{ id: "hall", name: "Hall", connections: [] }],
    voting: { suspects: [], mine: null },
    role: { surname: "Hill", roleLine: "The heiress", personality: "Quiet",
      secret: "The watch", evening: "Dinner", talkAbout: ["The port was young"], ask: { name: "Sam", question: "Where were you?" },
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

const headings = (html: string) => [...html.matchAll(/<(?:span|summary)[^>]*>([^<]{3,40})</g)].map(m => m[1]);

for (const Screen of [BriefScreen, RoomScreen]) {
  it(`${Screen.name} gives the culprit and a guest the same sections in the same order`, () => {
    const render = (culprit: boolean) => renderToStaticMarkup(<Screen {...props(culprit)} />);
    expect(headings(render(true))).toEqual(headings(render(false)));
  });
}

it("brief has the three parts, the shared facts and a pocket card for everyone", () => {
  for (const culprit of [true, false]) {
    const html = renderToStaticMarkup(<BriefScreen {...props(culprit)} />);
    for (const part of ["Who you are", "What you know", "How to play", "What we know", "Your character"]) {
      expect(html).toContain(part);
    }
    expect(html).toContain("Mrs. Pell");
    expect(html).toContain("The port was young");
    expect(html).toContain("Share your clue every round");
  }
});

it("keeps the pocket card one tap away in the rooms, closed, and the same for both roles", () => {
  for (const culprit of [true, false]) {
    const html = renderToStaticMarkup(<RoomScreen {...props(culprit)} />);
    expect(html).toMatch(/<details[^>]*>\s*<summary[^>]*>Your character/);
    expect(html).not.toMatch(/<details[^>]*open[^>]*>\s*<summary[^>]*>Your character/);
    expect(html).toContain("Quiet");
    expect(html).toContain("Where were you?");
  }
});

it("shows the same closed question list inside the pocket card and the brief for both roles", () => {
  const faq = {
    character: [{ q: "Can I lie about my secret?", a: "Dodge it." }, { q: "Do I know the victim well?", a: "A little." }],
    rules: [{ q: "How do votes work?", a: "In secret." }],
  };
  const withFaq = (culprit: boolean) => { const p = props(culprit); return { ...p, v: { ...p.v, faq } } as GuestScreenProps; };
  for (const Screen of [BriefScreen, RoomScreen]) {
    const html = (culprit: boolean) => renderToStaticMarkup(<Screen {...withFaq(culprit)} />);
    expect(html(true)).toContain("Questions about your character");
    expect(html(true)).toContain("Can I lie about my secret?");
    expect(html(true)).not.toMatch(/<details[^>]*open/);
    expect(headings(html(true))).toEqual(headings(html(false)));
  }
});

it("uses the sealed envelope for every clue picture", () => {
  const p = props(false);
  const html = renderToStaticMarkup(<RoomScreen {...p} v={{ ...p.v, roomIndex: 3, rooms: [1, 2, 3, 4].map(n => ({ id: n === 4 ? "hall" : `r${n}`, name: `R${n}`, connections: [] })) }} />);
  expect(html).toContain("background-position:0% 0%");
  expect(html).not.toMatch(/background-position:100% (0|100)%/);
});
