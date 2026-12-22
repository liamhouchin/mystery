import { expect, it } from "vitest";
import { calendarFile } from "./ics";
import { buildEventView } from "./event-view";
import type { PlannedEvent } from "./types";

const event = (over: Partial<PlannedEvent>): PlannedEvent => ({
  id: "e", code: "ABCDEFGH", hostTokenHash: "h", hostName: "Sam", title: "Party", startsAt: "2027-01-01T20:00:00.000Z",
  timeZone: "UTC", venue: "", notes: "", setup: { settingId: "manor", minutesPerRoom: 10 } as PlannedEvent["setup"],
  status: "planned", gameId: null, gameCode: null, version: 0, creatorKey: "k", createdAt: "2026-12-01T00:00:00.000Z", hostProfileId: null,
  ...over,
});

it("cannot start a new calendar line from typed text", () => {
  const view = buildEventView(event({ title: "Hi\rBEGIN:VALARM", venue: "Hall\u0085ATTENDEE:x", notes: "a\u2028b\u0000c" }), [], { role: "visitor" });
  const file = calendarFile(view, "https://x/e/ABCDEFGH", "uid", new Date("2026-12-21T00:00:00Z"));
  for (const line of file.split("\r\n")) expect(line).not.toMatch(/[\r\n\u0085\u2028\u2029\u0000]/);
  expect(file.split("\r\n").filter(l => l.startsWith("BEGIN:VALARM"))).toEqual([]);
});
