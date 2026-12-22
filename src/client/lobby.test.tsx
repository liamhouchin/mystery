import { expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import type { GuestScreenProps } from "./types";
import { LobbyScreen, GeneratingScreen } from "./screens/lobby";
import { JoinScreen, LoadingScreen } from "./screens/entry";
import { the } from "./room-name";

const names = ["Liam", "Mike", "Sam", "Al", "Jo"];
function props(host: boolean): GuestScreenProps {
  const guests = names.map((name, i) => ({ id: String(i), name }));
  return {
    v: { code: "ABCDEF", settingName: "Manor", guests, detectiveId: null,
      you: { id: host ? "0" : "1", name: host ? "Liam" : "Mike", isHost: host },
      generation: { failed: false, canRetry: false } },
    act: async () => true, busy: false, actionError: null,
  } as unknown as GuestScreenProps;
}

it("puts 'the' before room names, except numbered ones", () => {
  expect(the("Drawing room")).toBe("the Drawing room");
  expect(the("Compartment 7")).toBe("Compartment 7");
});

it("asks a new guest for a name first, with 'Already joined?' as a small link last", () => {
  const v = { auth: "none", code: "ABCDEF", settingName: "Manor", victimName: "Sir Oswin", guests: [{ id: "1", name: "Al" }] };
  const html = renderToStaticMarkup(<JoinScreen v={v as never} onDone={() => {}} />);
  const at = (s: string) => html.indexOf(s);
  expect(at("Your first name")).toBeGreaterThan(-1);
  expect(at("Your first name")).toBeLessThan(at("Already joined?"));
  expect(at(">Join<")).toBeLessThan(at("Already joined?"));
  expect(html).toContain("underline");
});

it("lists each guest once for the host, as a tappable portrait", () => {
  const html = renderToStaticMarkup(<LobbyScreen {...props(true)} />);
  expect(html).not.toContain("Remove a guest");
  expect(html).not.toContain("Who&#x27;s the detective?");
  expect(html).toContain("Share link");
  expect(html).toContain("Tap a guest to make them detective or remove them.");
  expect(html.match(/aria-label="Mike: choose detective or remove"/g)).toHaveLength(1);
  expect(html.indexOf("Start the game")).toBeLessThan(html.indexOf("ABCDEF"));
});

it("does not give guests host controls", () => {
  const html = renderToStaticMarkup(<LobbyScreen {...props(false)} />);
  expect(html).not.toContain("choose detective or remove");
  expect(html).not.toContain("Share link");
});

it("shows the rules while the story is written", () => {
  const html = renderToStaticMarkup(<GeneratingScreen {...props(false)} />);
  expect(html).toContain("share your clue every round");
});

it("explains a failed first connection before the lobby loads", () => {
  const screen = renderToStaticMarkup(<LoadingScreen reconnecting />);
  expect(screen).toContain('role="status"');
  expect(screen).toContain("Reconnecting");
});
