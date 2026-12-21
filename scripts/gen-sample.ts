/**
 * Writes sample mysteries to samples/ as readable Markdown, solution last.
 *
 *   npm run gen:sample -- --guests 4,6,8 --rooms 4 --count 3
 *
 * Options: --guests (one count or a comma list), --rooms 3-5, --count per guest
 * count, --mood dry_serious|light_comedy|unsettling (default: rotate),
 * --concurrency (default 2), --model (default MYSTERY_MODEL or the engine default),
 * --first-only true to disable correction attempts and SDK retries,
 * --effort off|low|medium|high (default MYSTERY_EFFORT or low).
 *
 * Reads ANTHROPIC_API_KEY and MYSTERY_MODEL from the environment or .env.local.
 * Set PRICE_INPUT_PER_MTOK and PRICE_OUTPUT_PER_MTOK (US dollars) to see cost.
 */
import Anthropic from "@anthropic-ai/sdk";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  effortLevel,
  generateMystery,
  type Effort,
  presetRooms,
  PRESETS,
  modelName,
  MOODS,
  pickMurderer,
  type GenerationInput,
  type GenerationResult,
  type Mood,
  type Mystery,
  type Usage,
} from "../src/lib/engine";

loadEnvFile(".env.local");

const args = parseArgs(process.argv.slice(2));
const guestCounts = String(args.guests ?? "6").split(",").map(Number);
const roomCount = Number(args.rooms ?? 4);
const count = Number(args.count ?? 1);
const concurrency = Number(args.concurrency ?? 2);
const model = String(args.model ?? modelName());
const fixedMood = args.mood as Mood | undefined;
const effort = (args.effort as Effort | undefined) ?? effortLevel();

// --story <slug> --setting <preset> --guests 4,5,6,7,8 --teaser "..."
 // Keep candidates in samples until reviewed. Never overwrite published content.
const story = args.story;
if (story && (!/^[a-z0-9-]+$/.test(story) || !args.setting || !args.teaser ||
  roomCount !== 4 || count !== 1 || guestCounts.some(n => !Number.isInteger(n) || n < 4 || n > 8))) {
  throw new Error("Provide one story slug, setting and teaser with four rooms and 4–8 seats.");
}
const NAMES = story ? ["Arlen", "Bexley", "Corin", "Darcy", "Ellery", "Finley", "Greer", "Hadley"] : ["Laura", "Tim", "Erin", "Liam", "Emily", "Mike", "Priya", "Sam"];
const VICTIMS = [
  { name: "Alistair Crane", tie: "A wine merchant who has hosted us every winter for years" },
  { name: "Dorothy Wexley", tie: "Our wealthy great-aunt, who changes her will every Christmas" },
  { name: "Rupert Vale", tie: "The charming landlord of the house we rented for the weekend" },
  { name: "Margot Fenn", tie: "A theatre producer who promised half of us a part in her next show" },
];

if (!process.env.ANTHROPIC_API_KEY) {
  console.error("Set ANTHROPIC_API_KEY in the environment or in .env.local first.");
  process.exit(1);
}

type Job = { n: number; guests: number; input: GenerationInput };

const jobs: Job[] = [];
for (const g of guestCounts) {
  for (let i = 0; i < count; i++) {
    const guests = NAMES.slice(0, g);
    const detective = guests[Math.floor(Math.random() * guests.length)]!;
    const k = jobs.length;
    const preset = args.setting ? PRESETS.find((p) => p.id === args.setting)! : PRESETS[k % PRESETS.length]!;
    jobs.push({
      n: k + 1,
      guests: g,
      input: {
        victim: VICTIMS[story ? 0 : k % VICTIMS.length]!,
        mood: fixedMood ?? MOODS[story ? 0 : k % MOODS.length]!,
        setting: { name: preset.name, description: preset.description },
        rooms: presetRooms(preset.id, roomCount),
        minutesPerRoom: 10,
        guests,
        detective,
        murderer: pickMurderer(guests, detective),
      },
    });
  }
}

const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
const dir = join("samples", stamp);
mkdirSync(dir, { recursive: true });

type Done = Job & { result?: GenerationResult; error?: string; file: string };
const done: Done[] = [];

// Only report known categories. Provider messages can echo credentials or player text.
function failureLabel(e: unknown) {
  if (!(e instanceof Anthropic.APIError)) return "Generation failed";
  const reason = /credit|billing|balance/i.test(e.message) ? "billing"
    : /schema|grammar|complexity/i.test(e.message) ? "structured output"
    : /thinking|effort/i.test(e.message) ? "thinking configuration"
    : /model/i.test(e.message) ? "model"
    : "request";
  return `Provider failure (${e.status ?? "network"}, ${reason})`;
}

async function main() {
  console.log(`Writing ${jobs.length} mysteries with ${model} at ${effort} effort into ${dir}/`);
  const single = args["first-only"] === "true" ? { maxAttempts: 1, client: new Anthropic({ maxRetries: 0 }) } : {};
  await runPool(jobs, concurrency, async (job) => {
    const file = join(dir, `${String(job.n).padStart(2, "0")}-g${job.guests}-r${roomCount}.md`);
    try {
      const result = await generateMystery(job.input, { model, effort, ...single });
      writeFileSync(file, render(job, result));
      if (story && result.ok) {
        const { victim, guests, mood } = job.input;
        const tokens = new RegExp("\\b(" + guests.join("|") + ")\\b", "gi");
        const mystery = JSON.parse(JSON.stringify(result.mystery), (_, value) =>
          typeof value === "string" ? value.replace(tokens, name =>
            `{{p${1 + guests.findIndex(n => n.toLowerCase() === name.toLowerCase())}}}`) : value);
        writeFileSync(join(dir, `${story}-${guests.length}.json`), JSON.stringify({
          id: story, title: mystery.title, teaser: args.teaser, settingId: args.setting,
          mood, difficulty: "classic", victim, mystery,
        }, null, 2) + "\n");
      }
      done.push({ ...job, result, file });
      const tag = result.ok ? "ok" : "FAILED";
      console.log(`#${job.n} ${job.guests} guests: ${tag} after ${result.attempts.length} attempt(s), ${fmtTokens(result.usage)}${costText(result.usage)}`);
    } catch (e) {
      const error = failureLabel(e);
      writeFileSync(file, `# Error\n\n${error}\n`);
      done.push({ ...job, error, file });
      console.log(`#${job.n} ${job.guests} guests: ERROR ${error}`);
    }
  });

  const summary = summarise(done);
  writeFileSync(join(dir, "summary.md"), summary);
  console.log("\n" + summary);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

// ---------------------------------------------------------------------------

function render(job: Job, r: GenerationResult): string {
  const { input } = job;
  const lines: string[] = [];
  const stats = [
    `- Model: ${r.model}, ${effort} effort`,
    `- Attempts: ${r.attempts.length}${r.ok ? "" : " (all failed)"}`,
    `- Tokens: ${fmtTokens(r.usage)}${costText(r.usage)}`,
    `- Time: ${(r.attempts.reduce((a, x) => a + x.ms, 0) / 1000).toFixed(0)}s`,
    ...r.attempts.flatMap((a, i) =>
      a.failures.length ? [`- Attempt ${i + 1} failed ${a.failures.length} check(s):`, ...a.failures.map((x) => `  - ${x}`)] : [],
    ),
  ];

  if (!r.ok) return [`# Failed: ${job.guests} guests`, "", ...stats, ""].join("\n");
  const m: Mystery = r.mystery;
  const full = (name: string) => {
    const c = m.characters.find((x) => x.guest === name);
    return c ? `${c.guest} ${c.surname}` : name;
  };

  lines.push(`# ${m.title}`, "");
  lines.push(`${job.guests} guests, ${input.rooms.length} rooms, mood: ${input.mood.replace("_", " ")}.`, "");
  lines.push(`Victim: ${input.victim.name}, ${input.victim.tie.toLowerCase()}.`, "");
  lines.push(`Detective: ${full(input.detective)}.`, "");

  lines.push("## Who everyone is", "");
  for (const c of m.characters) {
    if (c.kind === "detective") lines.push(`- **${c.guest} ${c.surname}** (detective). ${c.roleLine}`);
    else lines.push(`- **${c.guest} ${c.surname}**. ${c.roleLine} *Secret:* ${c.secret}`);
  }
  lines.push("", `NPCs: ${m.npcs.map((n) => `${n.name} (${n.role})`).join(", ")}.`, "");

  input.rooms.forEach((room, i) => {
    const d = m.detective.rooms[i];
    lines.push(`## Room ${i + 1}: ${room.name}`, "");
    if (d) {
      lines.push(`**Detective reads:** ${d.readAloud}`, "");
      lines.push(...d.questions.map((q) => `- ${q}`), "");
      d.publicEvidence.forEach((p) => lines.push(`**Public evidence:** ${p.text}`, ""));
    }
    for (const c of m.characters.filter((x) => x.kind === "guest")) {
      const clue = c.clues[i];
      if (clue) lines.push(`- **${c.guest}:** ${clue.text}`);
    }
    lines.push("");
  });

  const mur = m.characters.find((c) => c.kind === "murderer");
  lines.push("---", "", "## The solution", "");
  lines.push(`**${full(m.solution.murderer)}**, in the ${input.rooms.find((x) => x.id === m.solution.roomId)?.name.toLowerCase()}, at ${m.solution.time}, with ${m.solution.weapon}.`, "");
  lines.push(`Motive: ${m.solution.motive}`, "", `Method: ${m.solution.method}`, "");
  lines.push(`**Detective reads:** ${m.solution.readAloud}`, "");
  lines.push("How it fits:", ...m.solution.howItFits.map((x) => `- ${x.text} (${x.roomId}, ${x.guest || "exhibit " + x.exhibit})`), "");
  if (mur?.murderer) {
    lines.push("### The one responsible's brief", "");
    lines.push(`What you did: ${mur.murderer.whatYouDid}`, "", `Cover story: ${mur.murderer.coverStory}`, "");
    mur.murderer.tips.forEach((t, i) => lines.push(`- Room ${i + 1} tip: ${t.text}`));
    lines.push("");
  }
  lines.push("Which clues point at them:", "");
  for (const c of m.characters) {
    c.clues.forEach((x, i) => x.implicatesMurderer && lines.push(`- ${c.guest}, room ${i + 1}${x.physical ? " (physical)" : ""}`));
  }
  m.detective.rooms.forEach((d, i) => d.publicEvidence.forEach((p) => p.implicatesMurderer && lines.push(`- Public evidence, room ${i + 1}`)));
  lines.push("", "Red herrings:", ...m.redHerrings.map((x) => `- ${x}`), "");
  lines.push("### Timeline", "", ...m.timeline.map((t) => `- ${t.id}. ${t.time}, ${t.roomId}: ${t.event} (${t.present.join(", ")})`), "");
  lines.push("## Generation", "", ...stats, "");
  return lines.join("\n");
}

function summarise(rows: Done[]): string {
  const out = [`# Sample run ${stamp}`, "", `Model: ${model}, ${effort} effort. Rooms: ${roomCount}.`, ""];
  out.push("| Guests | Passed | Avg attempts | Avg input tokens | Avg output tokens | Avg time | Avg cost |", "|---|---|---|---|---|---|---|");
  for (const g of guestCounts) {
    const rs = rows.filter((r) => r.guests === g);
    const ok = rs.filter((r) => r.result?.ok);
    const withResult = rs.filter((r) => r.result).map((r) => r.result!);
    const avg = (f: (r: GenerationResult) => number) =>
      withResult.length ? withResult.reduce((a, r) => a + f(r), 0) / withResult.length : 0;
    const cost = priced() ? `$${avg((r) => costOf(r.usage)).toFixed(3)}` : "set prices";
    out.push(
      `| ${g} | ${ok.length} of ${rs.length} | ${avg((r) => r.attempts.length).toFixed(1)} | ${Math.round(avg((r) => r.usage.inputTokens + r.usage.cacheReadTokens + r.usage.cacheWriteTokens))} | ${Math.round(avg((r) => r.usage.outputTokens))} | ${avg((r) => r.attempts.reduce((a, x) => a + x.ms, 0) / 1000).toFixed(0)}s | ${cost} |`,
    );
  }
  const passedFirst = rows.filter(r => r.result?.ok && r.result.attempts.length === 1).length;
  out.push("", `First attempt passed for ${passedFirst} of ${rows.length} games.`);
  const errors = rows.filter((r) => r.error);
  if (errors.length) out.push("", "Errors:", ...errors.map((e) => `- #${e.n}: ${e.error}`));
  const failures = rows.flatMap((r) => r.result?.attempts.flatMap((a) => a.failures) ?? []);
  if (failures.length) {
    out.push("", "Checks that failed on some attempt:");
    const counts = new Map<string, number>();
    failures.forEach((x) => {
      const key = x.replace(/"[^"]*"|\b[A-Z][a-z]+'s\b|\d+/g, "…");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    });
    [...counts].sort((a, b) => b[1] - a[1]).forEach(([k, n]) => out.push(`- ${n}× ${k}`));
  }
  return out.join("\n") + "\n";
}

function priced() {
  return !!process.env.PRICE_INPUT_PER_MTOK && !!process.env.PRICE_OUTPUT_PER_MTOK;
}
function costOf(u: Usage): number {
  const pin = Number(process.env.PRICE_INPUT_PER_MTOK);
  const pout = Number(process.env.PRICE_OUTPUT_PER_MTOK);
  return (u.inputTokens * pin + u.cacheWriteTokens * pin * 1.25 + u.cacheReadTokens * pin * 0.1 + u.outputTokens * pout) / 1e6;
}
function costText(u: Usage) {
  return priced() ? `, about $${costOf(u).toFixed(3)}` : "";
}
function fmtTokens(u: Usage) {
  return `${u.inputTokens + u.cacheWriteTokens + u.cacheReadTokens} in / ${u.outputTokens} out`;
}

async function runPool<T>(items: T[], size: number, fn: (x: T) => Promise<void>) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) await fn(items[next++]!);
    }),
  );
}

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a.startsWith("--")) {
      const [k, v] = a.slice(2).split("=");
      out[k!] = v ?? argv[++i] ?? "";
    }
  }
  return out;
}

function loadEnvFile(path: string) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]!] === undefined) process.env[m[1]!] = m[2]!.replace(/^["']|["']$/g, "");
  }
}
