// Prints validation failures for every built story file, with seat tokens as names.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { presetById, presetRooms } from "../../src/lib/engine/settings";
import { validateMystery, wordCount } from "../../src/lib/engine/validate";
import type { Mystery } from "../../src/lib/engine/schema";

const dir = join(__dirname, "../../src/content/stories");
for (const name of readdirSync(dir)) {
  const s = JSON.parse(readFileSync(join(dir, name), "utf8"));
  const m: Mystery = s.mystery;
  const p = presetById(s.settingId)!;
  const failures = validateMystery(m, {
    victim: s.victim, mood: s.mood, difficulty: s.difficulty,
    setting: { name: p.name, description: p.description }, rooms: presetRooms(p.id, 4), minutesPerRoom: 10,
    guests: m.characters.map(c => c.guest),
    detective: m.characters.find(c => c.kind === "detective")!.guest,
    murderer: m.solution.murderer,
  });
  const long = m.characters.flatMap(c => [c.secret ?? "", c.murderer?.whatYouDid ?? "", c.murderer?.coverStory ?? ""]).map(wordCount);
  console.log(name, failures.length ? "FAIL" : "ok", `readAloud ${wordCount(m.solution.readAloud)}w, longest brief text ${Math.max(...long)}w`);
  for (const f of failures) console.log("  -", f);
}
