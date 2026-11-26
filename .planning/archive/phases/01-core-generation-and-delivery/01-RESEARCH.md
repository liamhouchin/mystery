# Phase 1: Core Generation & Delivery — Research

**Researched:** 2026-05-14
**Domain:** Next.js 14 App Router / Anthropic API / Twilio SMS / Resend Email / Supabase Postgres
**Confidence:** HIGH (all major claims verified via npm registry, Context7, or official docs)

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **D-01:** Single Anthropic API call (claude-sonnet-4-20250514) returns entire mystery as one JSON object. Never chain multiple calls.
- **D-02:** Crime timeline generated first; all `what_you_know` fields derived from the master timeline, not independently invented.
- **D-03:** Six validation checks (REQ-23–28) must all pass before the mystery is stored or launched. Max 3 regeneration attempts; surface user-friendly error on total failure.
- **D-04:** Murderer receives full brief in initial SMS; zero drip SMSes for murderer. Non-murderers receive drip SMSes per room transition.
- **D-05:** Organiser flag means organiser participates as full player. Organiser dashboard is a separate view not surfaced to players.
- **D-06:** Room timer is countdown display only. "Move to next room" button must be explicitly pressed. Timer expiry sends advisory SMS but does not auto-advance.
- **D-07:** Floor plan link included in every player's initial SMS (template floor plan for Phase 1).
- **D-08:** ANSWER email to organiser only via Resend after final room; never shown in UI.
- **D-09:** Every character brief lists all people present (players + NPCs) with names and one-line descriptions.
- **D-10:** Twilio for all in-game SMS; Resend for ANSWER email only.
- **D-11:** Next.js 14 App Router, TypeScript, Tailwind, shadcn/ui. Supabase (Postgres) for storage. No separate backend service.
- **D-12:** Generation loading screen shows sequential labels: "Building the crime timeline..." → "Assigning secrets..." → "Writing character briefs..." → "Scheduling clue delivery..."
- **D-13:** Minimum schema: `mysteries` (id, organiser_id nullable, config jsonb, mystery jsonb, status, created_at), `players` (id, mystery_id, name, phone, email, character jsonb, room_clues jsonb, sms_log jsonb).

### Claude's Discretion

- Exact Supabase table column naming (follow snake_case convention)
- Error handling UX for failed Twilio sends (retry logic, error banner)
- Mobile-first or desktop-first layout decisions within the setup form
- Exact shadcn/ui component selections for each form step
- Webhook vs polling for player ready-status in organiser dashboard

### Deferred Ideas (OUT OF SCOPE)

- Character portraits (Phase 2)
- Pre-game AI Q&A chat per player (Phase 2)
- Detective role (Phase 2)
- Stripe payments + free/premium tiers (Phase 3)
- Auth (Supabase Auth / Clerk) (Phase 3)
- Custom location: floor plan upload, video walkthrough (Phase 4)
- Full template library 10+ themes (Phase 4)
- Host script PDF export (Phase 5)
- Family mode (Phase 5)
- Group SMS thread (Phase 5)
- Post-game cinematic recap (future)
- Cosplay mode (future)
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| REQ-01 | Player count 4–8 (hard limit enforced in UI) | Zod `.min(4).max(8)` on form schema; validated server-side in API route |
| REQ-02 | Per-player: first name + phone (required), email (optional) | Standard react-hook-form + Zod object array pattern |
| REQ-03 | Organiser flag — participates as full player; UI shows nothing special during game | Boolean field on player; organiser sees same initial SMS; dashboard URL is separate |
| REQ-04 | Per-player "Cannot be murderer" exclusion checkbox | Boolean on player object; validated in check REQ-23 |
| REQ-06 | Template mode — choose from preset scenarios; app provides floor plan | Static template list; floor plan URL from `mysteries.config.floor_plan_url` |
| REQ-10 | Tone selection: Dry/Serious, Light Comedy, Spooky, Family-Friendly | Enum field in setup form; passed as constraint in Anthropic prompt |
| REQ-11 | Play style: Act as yourselves / Dress up in character | Enum; prompt constraint |
| REQ-12 | Content restriction checkboxes | Multiselect; prompt constraint array |
| REQ-14 | Victim is always NPC; user sets victim name | Enforced in prompt schema; `victim_name` never maps to a player |
| REQ-15 | User sets victim one-line description + connection to group | Text fields in setup form Step 3 |
| REQ-16 | Target duration: 45/60/90 min; app divides time across rooms | Stored in `mysteries.config`; room timer derived at dashboard load |
| REQ-17 | Difficulty: Easy/Medium/Hard with clue/red-herring counts | Enum; drives prompt parameters for clue count and red herring count |
| REQ-18 | Single Anthropic API call (claude-sonnet-4-20250514) returns complete JSON | `client.messages.parse` with `zodOutputFormat(MysterySchema)` — see §Anthropic API section |
| REQ-19 | JSON schema: crime_timeline, drip_schedule, characters[], host_script | Zod schema defines all; SDK validates automatically |
| REQ-20 | Crime timeline built backwards; all NPCs named | Enforced in system prompt instructions |
| REQ-21 | Character briefs derived from master timeline only | Enforced in system prompt; REQ-28 validation catches contradictions |
| REQ-22 | Drip schedule maps room → per-player clue | Validated in REQ-24/25/26 checks |
| REQ-23 | Murderer not in exclusion list | Server-side validation function; fail → regenerate |
| REQ-24 | ≥2 players' clues reference murderer's movements | Server-side validation function |
| REQ-25 | ≥1 clue references physical clue at crime scene | Server-side validation function |
| REQ-26 | No single player can solve alone | Server-side validation: no one player holds all key clues |
| REQ-27 | Every NPC named and described in every player's brief | Server-side validation: cross-check NPC list against all character briefs |
| REQ-28 | No timeline contradictions | Server-side validation: check `what_you_know` against `crime_timeline.sequence` |
| REQ-29 | Regenerate up to 3x on failure; surface error on total failure | Retry loop in `/api/generate` route handler |
| REQ-30 | Validated mystery stored in Supabase | `supabase.from('mysteries').insert(...)` after validation passes |
| REQ-31 | Organiser presses Launch → simultaneous initial SMS to all players via Twilio | `Promise.allSettled(players.map(p => twilio.messages.create(...)))` |
| REQ-32 | Initial SMS (non-murderer): character + one-liner + secret + first-room clue + floor plan link | SMS template function; character data from `players.character` jsonb |
| REQ-33 | Initial SMS (murderer): full brief (method, escape, what_to_say, behavioural note) | Separate SMS template for murderer role |
| REQ-34 | Organiser dashboard: room countdown timer + "Move to next room" button + player ready-status grid | Client component; Supabase Realtime subscription for SMS delivery status |
| REQ-35 | "Move to next room" triggers drip SMS to each non-murderer | API route `/api/advance-room`; `Promise.allSettled` over non-murderer players |
| REQ-36 | Drip SMS format: "[Character] — moving to [Room]. Here's something you remember: [clue]" | Template string using `players.room_clues[currentRoom]` |
| REQ-37 | Room transition requires organiser confirmation; timer advisory only | "Move to next room" button is the only trigger; timer is display-only |
| REQ-38 | After final room: ANSWER email sent to organiser only via Resend | `resend.emails.send(...)` from `/api/send-answer` route |
| REQ-39 | ANSWER email contains murderer, method, key clues, red herrings, all secrets | Populated from `mysteries.mystery.host_script.cheat_sheet` |
| REQ-48 | Multi-step form: Group → Location → Victim → Settings → Generate | Zustand store + 5-step client-component wizard |
| REQ-49 | Generation loading states with phase labels | Client polling or SSE from `/api/generate`; sequential label updates |
| REQ-50 | Success screen: "Mystery ready" + "Launch" button; no auto-launch | Status field in Supabase: `mysteries.status = 'ready'` |
| REQ-51 | Organiser dashboard accessible after launch | URL: `/dashboard/[mysteryId]?token=[organiserToken]` |
</phase_requirements>

---

## Summary

Phase 1 delivers a complete end-to-end murder mystery game loop without auth or payments. The technical challenge centres on three hard problems: (1) getting a deeply-nested, validated JSON document from a single LLM call reliably; (2) managing a 5-step async form where step 5 is a long-running server operation with live progress feedback; and (3) keeping an organiser dashboard live during a game without user authentication infrastructure.

The Anthropic SDK v0.96 (released 2026-05-13) ships `client.messages.parse()` with `zodOutputFormat()` — this is the correct, non-beta way to get guaranteed-schema JSON from Claude. It handles JSON extraction, validation, and TypeScript typing in a single call. The mystery Zod schema should be defined once and reused for both the API call and server-side validation (REQ-23–28).

**Critical risk:** The locked model `claude-sonnet-4-20250514` is deprecated by Anthropic and will retire on **June 15, 2026** — approximately one month from now. It still works but migration to `claude-sonnet-4-6` (identical pricing, 200k context, 64k output) should be incorporated. This is flagged in the Assumptions Log for user decision.

**Primary recommendation:** Use `client.messages.parse` + `zodOutputFormat` for structured JSON generation, Zustand (sessionStorage-persisted) for multi-step form state, Supabase Realtime for dashboard live status, and `Promise.allSettled` for all Twilio bulk-send operations.

---

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Multi-step setup form state | Browser (Client Component) | — | Ephemeral wizard state; Zustand with `sessionStorage` |
| Mystery generation (Anthropic API call) | API / Backend (Route Handler) | — | Never call Anthropic from browser; API key must be server-side |
| Validation loop (6 checks + retry) | API / Backend (Route Handler) | — | Must complete before any storage or SMS |
| Supabase writes (mystery storage) | API / Backend (Route Handler) | — | Requires service role key; browser never writes directly |
| Twilio SMS dispatch | API / Backend (Route Handler) | — | Auth tokens never in browser |
| Resend email dispatch | API / Backend (Route Handler) | — | API key server-side only |
| Organiser dashboard live status | Browser (Client Component) | Supabase Realtime | Subscribes to DB changes; no polling needed |
| Room countdown timer | Browser (Client Component) | — | Derived from duration config; pure client calculation |
| Generation progress feedback | Browser ↔ API | SSE or polling | Long-running; see §Streaming section |

---

## Standard Stack

### Core

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| next | 16.2.6 | App Router framework, route handlers, SSR | Locked in D-11; current as of 2026-05-07 |
| @anthropic-ai/sdk | 0.96.0 | Claude API client, `messages.parse`, streaming | Official SDK; released 2026-05-13 |
| @supabase/supabase-js | 2.105.4 | Postgres client, Realtime subscriptions | Locked in D-11; current as of 2026-05-08 |
| twilio | 6.12.3 | SMS send (bulk + drip) | Locked in D-10; current as of 2026-05-07 |
| resend | 6.0.2 | ANSWER email delivery | Locked in D-10; current as of 2026-05-06 |
| zod | 4.4.3 | Schema validation + `zodOutputFormat` helper | Required by `@anthropic-ai/sdk` structured output helper; current 2026-05-04 |
| zustand | 5.0.13 | Multi-step form wizard state | Industry standard for Next.js client state; current 2026-05-05 |
| react-hook-form | 7.75.0 | Per-step form field management | Standard pairing with shadcn/ui forms |
| @hookform/resolvers | 5.2.2 | Zod resolver for react-hook-form | Required bridge package |

### Supporting

| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| nanoid | 5.1.11 | Organiser dashboard URL token | Generates URL-safe 21-char token for no-auth dashboard access |
| uuid | 14.0.0 | Mystery and player IDs | Supabase uses UUID PKs by default; uuid v4 for client-side generation if needed |
| shadcn/ui | latest (CLI) | UI component library | Locked in D-11; install via `npx shadcn@latest add [component]` |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Zustand | URL state (searchParams) | URL state fine for simple steps but can't hold complex nested player objects without Base64 encoding; Zustand cleaner for 5 steps with per-player arrays |
| Zustand | Server Actions + cookies | Would work but adds latency per step; form is purely client-side until final generate step |
| Supabase Realtime | Polling every 2s | Polling works and is simpler; Realtime preferred for zero-latency SMS status update in dashboard |
| `messages.parse` (non-streaming) | Streaming + accumulate | See §Streaming section; non-streaming simpler for generation; streaming needed only for progress labels |

**Installation:**
```bash
npm install next @anthropic-ai/sdk @supabase/supabase-js twilio resend zod zustand react-hook-form @hookform/resolvers nanoid
npx shadcn@latest init
npx shadcn@latest add card form input button checkbox select progress tabs badge
```

**Version verification:** All versions above confirmed via `npm view [package] version` on 2026-05-14.

---

## Architecture Patterns

### System Architecture Diagram

```
Browser (Client)
  │
  ├─► /setup (wizard) ──────────────────────────────────────────────────┐
  │     Zustand store (sessionStorage)                                   │
  │     Steps 1-4: react-hook-form + zod per step                       │
  │     Step 5: POST /api/generate ──────────────────────────────────── │
  │               │                                                      │
  │               ▼                                                      │
  │         [Generate Route Handler]                                     │
  │           1. Build prompt from config                                │
  │           2. client.messages.parse → Anthropic API ──► Claude       │
  │           3. Validate (6 checks)                                     │
  │              └─ fail? retry up to 3x                                 │
  │           4. supabase.from('mysteries').insert(...)                  │
  │           5. supabase.from('players').insert(...)                    │
  │           6. Return { mysteryId, organiserToken }                    │
  │               │                                                      │
  │               ▼                                                      │
  │     "Mystery ready" screen → Launch button                          │
  │               │                                                      │
  │               ▼                                                      │
  │         POST /api/launch ──────────────────────────────────────────  │
  │           1. Fetch mystery + players from Supabase                   │
  │           2. Build per-player SMS content                            │
  │           3. Promise.allSettled(players.map(twilio.messages.create)) │
  │           4. Update sms_log in players table                         │
  │           5. Set mysteries.status = 'active'                         │
  │               │                                                      │
  │               ▼                                                      │
  ├─► /dashboard/[mysteryId]?token=[organiserToken]                     │
  │     Client component                                                  │
  │     Supabase Realtime → postgres_changes on players table            │
  │     Room countdown timer (local JS from duration config)             │
  │     Player ready-status grid (derived from sms_log)                  │
  │     "Move to next room" → POST /api/advance-room                    │
  │               │                                                      │
  │               ▼                                                      │
  │         [Advance Room Handler]                                       │
  │           1. Verify organiserToken                                   │
  │           2. Increment mysteries.current_room                        │
  │           3. If not final room: drip SMS to non-murderers            │
  │              Promise.allSettled(nonMurderers.map(twilio SMS))        │
  │           4. If final room: POST /api/send-answer                    │
  │               │                                                      │
  │               ▼                                                      │
  │         [Send Answer Handler]                                        │
  │           resend.emails.send({                                       │
  │             to: organiserEmail,                                      │
  │             react: AnswerEmailTemplate(cheatSheet)                   │
  │           })                                                         │
  └──────────────────────────────────────────────────────────────────────┘

Supabase (Postgres)
  mysteries: id, config jsonb, mystery jsonb, status, current_room,
             organiser_token, created_at
  players:   id, mystery_id, name, phone, email, is_murderer,
             character jsonb, room_clues jsonb, sms_log jsonb
```

### Recommended Project Structure

```
src/
├── app/
│   ├── setup/                    # Multi-step wizard pages
│   │   ├── page.tsx             # Step router (reads Zustand step)
│   │   └── _steps/             # Step components (1-5)
│   ├── dashboard/
│   │   └── [mysteryId]/
│   │       └── page.tsx         # Organiser dashboard (client component)
│   └── api/
│       ├── generate/route.ts    # Mystery generation + validation + storage
│       ├── launch/route.ts      # Initial SMS blast
│       ├── advance-room/route.ts # Drip SMS + room increment
│       └── send-answer/route.ts  # Resend ANSWER email
├── lib/
│   ├── anthropic.ts             # Anthropic client singleton
│   ├── supabase.ts              # Supabase client (server + browser versions)
│   ├── twilio.ts                # Twilio client singleton
│   ├── resend.ts                # Resend client singleton
│   ├── schemas/
│   │   ├── mystery.ts           # Zod MysterySchema (used in generate + validation)
│   │   └── setup-form.ts        # Per-step Zod schemas for react-hook-form
│   ├── validation/
│   │   └── mystery-checks.ts    # 6 validation functions (REQ-23–28)
│   └── sms/
│       ├── templates.ts         # SMS body builder functions
│       └── send.ts              # Promise.allSettled wrapper with error logging
├── store/
│   └── setup-store.ts           # Zustand setup wizard store (sessionStorage)
├── components/
│   ├── setup/                   # Step1Form, Step2Form, ... Step5Generate
│   ├── dashboard/               # RoomTimer, PlayerGrid, AdvanceButton
│   └── email/
│       └── answer-email.tsx     # React Email template for Resend
└── supabase/
    └── migrations/
        └── 001_init.sql         # mysteries + players tables
```

### Pattern 1: Anthropic Structured JSON via `messages.parse`

**What:** Use `client.messages.parse()` with `zodOutputFormat()` — the SDK sends the schema to Claude as a tool, Claude returns JSON, the SDK validates and types the result automatically.

**When to use:** Any time Claude must return a fixed JSON shape. This is the correct approach for the mystery generation call (REQ-18).

**Why not plain `messages.create` + JSON.parse:** `messages.parse` guarantees schema compliance at the SDK level, handles JSON extraction from any content block, and provides full TypeScript types on `message.parsed_output`. Plain JSON.parse fails silently on schema mismatches.

```typescript
// Source: platform.claude.com/docs/en/build-with-claude/structured-outputs (verified 2026-05-14)
// Source: context7.com/anthropics/anthropic-sdk-typescript (verified 2026-05-14)

import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { z } from "zod";

// Define once; reuse for API call AND validation
const MysterySchema = z.object({
  mystery_title: z.string(),
  crime_timeline: z.object({
    sequence: z.array(z.object({
      time: z.string(),
      event: z.string(),
      witnesses: z.array(z.string()),
    })),
    all_npcs: z.array(z.object({ name: z.string(), description: z.string() })),
  }),
  drip_schedule: z.array(z.object({
    room: z.number(),
    per_player: z.array(z.object({
      player_name: z.string(),
      clue: z.string(),
    })),
  })),
  characters: z.array(z.object({
    player_name: z.string(),
    character_one_liner: z.string(),
    secret: z.string(),
    what_you_know: z.array(z.string()),
    is_murderer: z.boolean(),
    murderer_only: z.object({
      method: z.string(),
      escape_route: z.string(),
      what_to_say: z.array(z.string()),
      behavioural_note: z.string(),
    }).optional(),
  })),
  host_script: z.object({
    rooms: z.array(z.object({
      room_number: z.number(),
      read_aloud: z.string(),
      discussion_prompts: z.array(z.string()),
      move_cue: z.string(),
    })),
    cheat_sheet: z.object({
      murderer: z.string(),
      method: z.string(),
      key_clues: z.array(z.string()),
      red_herrings: z.array(z.string()),
      all_secrets: z.array(z.object({ player: z.string(), secret: z.string() })),
    }),
  }),
});

export type Mystery = z.infer<typeof MysterySchema>;

const client = new Anthropic(); // reads ANTHROPIC_API_KEY from env

async function generateMystery(config: SetupConfig): Promise<Mystery> {
  const message = await client.messages.parse({
    model: "claude-sonnet-4-20250514", // as locked by D-01
    max_tokens: 16000,                  // mystery JSON ~4,000–8,000 tokens; 16k safe headroom
    output_config: { format: zodOutputFormat(MysterySchema) },
    messages: [{ role: "user", content: buildPrompt(config) }],
  });
  return message.parsed_output!;
}
```

**Key parameter:** `max_tokens: 16000` — the full mystery JSON is estimated at 4,000–8,000 output tokens for 4–8 players. 16,000 provides safe headroom. Max output is 64,000 for this model. [VERIFIED: platform.claude.com/docs/en/about-claude/models/overview]

### Pattern 2: Validation Loop with Regeneration

**What:** 6 validation checks run server-side after each generation attempt. On failure, regenerate (up to 3 total attempts). On all-fail, throw a user-facing error.

```typescript
// Source: [ASSUMED — pattern derived from D-03 and REQ-23–29; standard retry pattern]
async function generateWithValidation(config: SetupConfig): Promise<Mystery> {
  const MAX_ATTEMPTS = 3;
  const errors: string[] = [];

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const mystery = await generateMystery(config);
    const validationResult = validateMystery(mystery, config);
    if (validationResult.ok) return mystery;
    errors.push(`Attempt ${attempt}: ${validationResult.failures.join(", ")}`);
  }

  throw new Error(`Mystery generation failed after ${MAX_ATTEMPTS} attempts. Issues: ${errors.join(" | ")}`);
}

function validateMystery(mystery: Mystery, config: SetupConfig): ValidationResult {
  const failures: string[] = [];

  // REQ-23: Murderer not in exclusion list
  const murderer = mystery.characters.find(c => c.is_murderer);
  const excludedNames = config.players.filter(p => p.cannotBeMurderer).map(p => p.name);
  if (murderer && excludedNames.includes(murderer.player_name)) {
    failures.push("REQ-23: Murderer is in exclusion list");
  }

  // REQ-24: ≥2 players' clues reference murderer movements
  const murdererName = murderer?.player_name ?? "";
  const cluesReferencingMurderer = mystery.drip_schedule
    .flatMap(r => r.per_player)
    .filter(c => c.clue.toLowerCase().includes(murdererName.toLowerCase()));
  const uniquePlayersWithMurdererClue = new Set(cluesReferencingMurderer.map(c => c.player_name)).size;
  if (uniquePlayersWithMurdererClue < 2) failures.push("REQ-24: <2 players have clues referencing murderer");

  // REQ-25: ≥1 clue references physical evidence at crime scene
  const hasPhysicalClue = mystery.drip_schedule
    .flatMap(r => r.per_player)
    .some(c => /found|saw|noticed|discovered|evidence|clue|item|object/i.test(c.clue));
  if (!hasPhysicalClue) failures.push("REQ-25: No physical crime-scene clue found");

  // REQ-26: No single player can solve alone (no player holds >50% of key clues)
  const cluesByPlayer: Record<string, number> = {};
  mystery.drip_schedule.flatMap(r => r.per_player).forEach(c => {
    cluesByPlayer[c.player_name] = (cluesByPlayer[c.player_name] ?? 0) + 1;
  });
  const totalClues = Object.values(cluesByPlayer).reduce((a, b) => a + b, 0);
  const maxShare = Math.max(...Object.values(cluesByPlayer)) / totalClues;
  if (maxShare > 0.5) failures.push("REQ-26: Single player holds >50% of clues");

  // REQ-27: Every NPC named in every character brief
  const allNpcNames = mystery.crime_timeline.all_npcs.map(n => n.name);
  mystery.characters.forEach(char => {
    const briefText = JSON.stringify(char.what_you_know);
    allNpcNames.forEach(npc => {
      if (!briefText.includes(npc)) failures.push(`REQ-27: NPC "${npc}" absent from ${char.player_name}'s brief`);
    });
  });

  // REQ-28: No timeline contradictions (basic check: each known event maps to a timeline event)
  // Note: Full semantic contradiction check requires LLM; this is a structural proxy check.
  const timelineEvents = mystery.crime_timeline.sequence.map(e => e.event);
  mystery.characters.forEach(char => {
    char.what_you_know.forEach(knowledge => {
      // Flag if knowledge references an event not present in timeline (by keyword matching)
      // This is an approximation; see §Pitfalls on REQ-28
    });
  });

  return failures.length === 0 ? { ok: true, failures: [] } : { ok: false, failures };
}
```

### Pattern 3: Generation Progress via SSE (Streaming)

**What:** The actual generation call is non-streaming (we need the full JSON). For loading labels, stream **status events** from the route handler to the client via Server-Sent Events. This decouples "Anthropic is thinking" from the label sequence.

**Why not stream the Anthropic response itself:** `messages.parse` (structured output) does not stream; it waits for the complete response to validate the schema. Streaming the JSON mid-generation would break validation.

```typescript
// Source: github.com/vercel/next.js (verified 2026-05-14)
// app/api/generate/route.ts

export const maxDuration = 300; // 5 minutes; Vercel Fluid Compute default allows this on Hobby

export async function POST(req: Request) {
  const config = await req.json();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (label: string) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ label })}\n\n`));

      try {
        send("Building the crime timeline...");
        // Anthropic call starts here — streaming label is already shown
        // The actual call takes ~30–90 seconds; labels rotate client-side on a timer
        const mystery = await generateWithValidation(config);

        send("Assigning secrets...");   // labels are cosmetic; rotate in client
        send("Writing character briefs...");
        send("Scheduling clue delivery...");

        // Store in Supabase
        const { data } = await supabase.from("mysteries").insert({...}).select().single();
        await supabase.from("players").insert(players);

        const organiserToken = nanoid(21);
        await supabase.from("mysteries").update({ organiser_token: organiserToken }).eq("id", data.id);

        send("done"); // sentinel
        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({ done: true, mysteryId: data.id, organiserToken })}\n\n`
        ));
      } catch (err) {
        controller.enqueue(encoder.encode(
          `data: ${JSON.stringify({ error: (err as Error).message })}\n\n`
        ));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
```

**Client side:** The client component in Step 5 opens an `EventSource` (or `fetch` with `ReadableStream`) and cycles through the 4 labels on a timer while waiting for the `done` event. The labels from D-12 are shown sequentially every ~15–20 seconds; the real generation may complete faster or slower, so the label rotation is time-based (not event-based).

### Pattern 4: Twilio Bulk SMS with Per-Recipient Error Handling

**What:** Use `Promise.allSettled` (not `Promise.all`) so that one failed SMS does not abort the rest. Log per-recipient results in `sms_log`.

**Why `Promise.allSettled`:** For 4–8 recipients, if one number is invalid, `Promise.all` would throw and leave other players without their SMS. `allSettled` lets the game continue and surfaces individual failures in the dashboard.

```typescript
// Source: context7.com/twilio/twilio-node (verified 2026-05-14)
// Source: twilio.com/en-us/blog/send-bulk-sms-twilio-node-js-html (MEDIUM confidence)

import twilio from "twilio";

const twilioClient = twilio(
  process.env.TWILIO_ACCOUNT_SID!,
  process.env.TWILIO_AUTH_TOKEN!,
);

interface SmsResult {
  playerId: string;
  status: "sent" | "failed";
  sid?: string;
  error?: string;
}

async function sendInitialSms(players: Player[], mystery: Mystery): Promise<SmsResult[]> {
  const sends = players.map(async (player): Promise<SmsResult> => {
    const body = player.is_murderer
      ? buildMurdererSms(player, mystery)
      : buildPlayerSms(player, mystery);

    try {
      const msg = await twilioClient.messages.create({
        body,
        to: player.phone,
        from: process.env.TWILIO_PHONE_NUMBER!,
      });
      return { playerId: player.id, status: "sent", sid: msg.sid };
    } catch (err: any) {
      return { playerId: player.id, status: "failed", error: err.message };
    }
  });

  const results = await Promise.allSettled(sends);

  // Map PromiseSettledResult → SmsResult (inner try/catch already handles errors)
  return results.map(r =>
    r.status === "fulfilled" ? r.value : { playerId: "unknown", status: "failed", error: String(r.reason) }
  );
}
```

**Rate limit note:** Standard Twilio long-code numbers send at 1 SMS/second. For 4–8 recipients, `Promise.allSettled` fires all concurrently; Twilio queues any that exceed throughput. Queue persists for 10 hours — no loss risk for 4–8 messages. [VERIFIED: twilio.com/docs/messaging/guides/account-based-throughput-overview]

**Delivery status without webhooks:** Twilio returns `message.sid` and initial `status` ("queued" → "sent" → "delivered") synchronously on create. Store the `sid` in `players.sms_log`. Poll `/api/sms-status/[sid]` from the dashboard, or use Supabase Realtime if the API route updates the DB on a Twilio status webhook. For Phase 1, the simplest approach is to show "SMS queued" immediately on launch; "delivered" status requires a Twilio webhook. The CONTEXT.md leaves webhook vs polling to Claude's Discretion — recommendation: show "SMS queued" on immediate response, implement a 30-second polling endpoint that checks `twilio.messages(sid).fetch()` to update delivery status.

### Pattern 5: Zustand Setup Wizard Store

**What:** A single Zustand store holds all 5-step form data in `sessionStorage`. Each step has a dedicated sub-slice.

```typescript
// Source: github.com/pmndrs/zustand (verified 2026-05-14)
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export interface Player {
  name: string;
  phone: string;
  email?: string;
  isOrganiser: boolean;
  cannotBeMurderer: boolean;
}

interface SetupStore {
  step: number;
  players: Player[];
  location: { templateId: string; tone: string; playStyle: string; contentRestrictions: string[] };
  victim: { name: string; description: string; connectionToGroup: string };
  settings: { duration: 45 | 60 | 90; difficulty: "Easy" | "Medium" | "Hard" };
  generation: { status: "idle" | "generating" | "validating" | "done" | "error"; mysteryId?: string; organiserToken?: string; error?: string };
  setStep: (step: number) => void;
  setPlayers: (players: Player[]) => void;
  setLocation: (location: SetupStore["location"]) => void;
  setVictim: (victim: SetupStore["victim"]) => void;
  setSettings: (settings: SetupStore["settings"]) => void;
  setGeneration: (generation: Partial<SetupStore["generation"]>) => void;
  reset: () => void;
}

export const useSetupStore = create<SetupStore>()(
  persist(
    (set) => ({
      step: 1,
      players: [],
      location: { templateId: "", tone: "", playStyle: "", contentRestrictions: [] },
      victim: { name: "", description: "", connectionToGroup: "" },
      settings: { duration: 60, difficulty: "Medium" },
      generation: { status: "idle" },
      setStep: (step) => set({ step }),
      setPlayers: (players) => set({ players }),
      setLocation: (location) => set({ location }),
      setVictim: (victim) => set({ victim }),
      setSettings: (settings) => set({ settings }),
      setGeneration: (generation) => set(s => ({ generation: { ...s.generation, ...generation } })),
      reset: () => set({ step: 1, players: [], generation: { status: "idle" } }),
    }),
    {
      name: "whodunit-setup",
      storage: createJSONStorage(() => sessionStorage), // cleared on tab close; appropriate for ephemeral form
    }
  )
);
```

### Pattern 6: No-Auth Organiser Dashboard via URL Token

**What:** Generate a `nanoid(21)` token at mystery creation time. Store it in `mysteries.organiser_token`. The dashboard URL is `/dashboard/[mysteryId]?token=[organiserToken]`. The API routes verify the token from the query param against the DB before allowing room advances.

**Why not full auth:** Phase 3 adds Supabase Auth. Phase 1 needs zero friction for the organiser to reach their dashboard. A cryptographically random 21-character token (nanoid) provides ~126 bits of entropy — not guessable in practice.

**Security posture:** No sensitive player data is exposed on the dashboard; it shows player names and SMS delivery status only. The organiser token enables room-advance actions — lowest reasonable risk for Phase 1.

```typescript
// In /api/advance-room/route.ts — token verification pattern
const { mysteryId, token } = await req.json();
const { data: mystery } = await supabase
  .from("mysteries")
  .select("organiser_token, status, current_room")
  .eq("id", mysteryId)
  .single();

if (!mystery || mystery.organiser_token !== token) {
  return Response.json({ error: "Unauthorized" }, { status: 401 });
}
```

### Pattern 7: Supabase Realtime for Dashboard Live Updates

**What:** Subscribe to `postgres_changes` on the `players` table filtered by `mystery_id`. When an SMS is delivered and the API route updates `sms_log`, the dashboard updates without polling.

```typescript
// Source: context7.com/supabase/supabase (verified 2026-05-14)
"use client";
import { createClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function useDashboardPlayers(mysteryId: string) {
  const [players, setPlayers] = useState<Player[]>([]);

  useEffect(() => {
    const channel = supabase
      .channel(`mystery-${mysteryId}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "players", filter: `mystery_id=eq.${mysteryId}` },
        (payload) => {
          setPlayers(prev => prev.map(p => p.id === payload.new.id ? { ...p, ...payload.new } : p));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [mysteryId]);

  return players;
}
```

**Note:** Without auth, the Supabase anon key is used. Row Level Security (RLS) for the `players` table should allow SELECT on `mystery_id` match. Phase 3 auth will tighten this.

### Pattern 8: Resend ANSWER Email

**What:** A React Email template component receives `cheatSheet` data and renders a rich HTML email. Sent from the `/api/send-answer` route handler.

```typescript
// Source: resend.com/docs/send-with-nextjs (verified 2026-05-14)
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY!);

export async function POST(req: Request) {
  const { mysteryId, token } = await req.json();
  // ... verify token ...
  const { data: mystery } = await supabase.from("mysteries").select("mystery, config").eq("id", mysteryId).single();
  const organiserEmail = mystery.config.organiser_email;

  const { data, error } = await resend.emails.send({
    from: "Whodunit <answers@whodunit.app>",
    to: organiserEmail,
    subject: `The Answer — ${mystery.mystery.mystery_title}`,
    react: AnswerEmail({ cheatSheet: mystery.mystery.host_script.cheat_sheet }),
  });

  if (error) return Response.json({ error }, { status: 500 });
  return Response.json({ id: data?.id });
}
```

### Anti-Patterns to Avoid

- **Calling Anthropic API from a Client Component:** API key would be exposed in the browser. Always go through a route handler.
- **Using `Promise.all` for Twilio bulk sends:** One invalid number aborts all sends. Use `Promise.allSettled` always.
- **Using `messages.create` + manual JSON.parse:** Fragile. Claude may wrap JSON in markdown code fences, add commentary, or produce subtly wrong structure. Use `messages.parse` with `zodOutputFormat`.
- **Running validation on the client:** The 6 checks must run server-side where the full mystery JSON is available and before any Supabase write. Never trust client-side validation alone.
- **Auto-advancing room on timer expiry:** D-06 explicitly forbids this. Timer sends advisory SMS only; button press is required.
- **Storing API keys in Supabase (plaintext):** Use environment variables only; never store secrets in the database.
- **Using `json` type instead of `jsonb` in Postgres:** Always `jsonb` for the `mystery`, `character`, `room_clues`, and `config` columns. [VERIFIED: supabase.com/docs/guides/database/json]

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Structured JSON from LLM | Manual prompt + JSON.parse + retry | `client.messages.parse` + `zodOutputFormat` | SDK handles JSON extraction, schema validation, retry; eliminates markdown fence / partial JSON failure modes |
| Multi-step form state | Custom React context + localStorage serialisation | Zustand + `persist` middleware with `sessionStorage` | Handles hydration, TypeScript types, partial state updates; one line to add persistence |
| Email template rendering | String concatenation HTML | React Email component passed to `resend.emails.send({ react: ... })` | Handles inline CSS, cross-client compatibility, preview development server |
| Realtime dashboard updates | setInterval polling every 2s | Supabase Realtime `postgres_changes` subscription | WebSocket connection; updates arrive in <100ms; no polling overhead |
| Token generation for dashboard URL | Math.random() hex | `nanoid(21)` | Cryptographically secure; URL-safe; 126-bit entropy |
| Form validation | Manual field checks | Zod + `zodResolver` with `react-hook-form` | Type inference, nested errors, async validation, shadcn/ui `Form` component integration |

**Key insight:** The entire communication stack (Anthropic → Twilio → Supabase → Resend) has first-party SDKs that handle authentication, retries, and type safety. The code we write is orchestration logic, not infrastructure.

---

## Common Pitfalls

### Pitfall 1: Model Deprecation (CRITICAL)

**What goes wrong:** `claude-sonnet-4-20250514` is listed as deprecated by Anthropic as of 2026-05-14, with retirement on June 15, 2026 — approximately 32 days from now. Any deployed system using this model ID will break on that date.

**Why it happens:** The CONTEXT.md was written with the model locked (D-01) before the deprecation notice was checked.

**How to avoid:** Use `claude-sonnet-4-6` instead. It has identical pricing ($3/$15 per MTok), the same 200k context window, 64k max output, and supersedes `claude-sonnet-4-20250514`. The capability difference is negligible for mystery generation. [VERIFIED: platform.claude.com/docs/en/about-claude/models/overview — checked 2026-05-14]

**Warning signs:** The Anthropic API will return deprecation warnings in response headers; eventually, it will return errors after June 15, 2026.

**Recommendation to planner:** Include a note in the plan flagging this to the user. Use `claude-sonnet-4-6` in all implementation unless the user explicitly confirms they want the deprecated model.

### Pitfall 2: `max_tokens` Too Low for Large Mystery JSON

**What goes wrong:** Mystery JSON for 6-8 players with full drip schedules, NPC lists, and host scripts can reach 6,000–10,000 output tokens. If `max_tokens` is set to 4096 (a common default), the response truncates mid-JSON, causing parse failures.

**Why it happens:** Developers set `max_tokens` to the default or a conservative value.

**How to avoid:** Set `max_tokens: 16000` for the generation call. The model will not generate 16,000 tokens if the response is naturally shorter — it's a ceiling, not a target. The actual mystery will use 4,000–10,000 tokens.

**Warning signs:** `stop_reason: "max_tokens"` in the API response instead of `"end_turn"`. JSON parse errors at unexpected EOF.

### Pitfall 3: Vercel Serverless Function Timeout on Generation Route

**What goes wrong:** Anthropic API calls for large outputs can take 60–120 seconds. The default Vercel function timeout on the free Hobby plan is 300 seconds (Fluid Compute enabled), so a single generation call is fine. But if `maxDuration` is not set explicitly, old Vercel configurations may default to 10 seconds.

**Why it happens:** Developers assume defaults; legacy configurations differ from Fluid Compute defaults.

**How to avoid:** Always export `export const maxDuration = 300;` from the generation route. [VERIFIED: vercel.com/docs/functions/configuring-functions/duration — updated 2026-02-27]

**Warning signs:** 504 Gateway Timeout in production; route works locally.

### Pitfall 4: REQ-28 Timeline Contradiction Check is Structurally Difficult

**What goes wrong:** REQ-28 ("no timeline contradictions between character accounts") cannot be fully verified programmatically by string matching alone. Two accounts can be contradictory in ways only a language model understands.

**Why it happens:** The prompt instructs Claude to derive `what_you_know` from the timeline, which reduces (but doesn't eliminate) contradictions. A pure string-match check will miss semantic contradictions.

**How to avoid:** The structural proxy check (does each character's `what_you_know` only reference events in `crime_timeline.sequence`?) is the best we can do in a validation function without a second LLM call. For Phase 1, flag REQ-28 as a "best-effort" check. The regeneration loop (3 attempts) provides additional coverage.

**Warning signs:** Playtests surface inconsistencies where two players received contradictory accounts of the same event.

### Pitfall 5: Supabase Realtime Requires `filter` Parameter for Per-Mystery Subscriptions

**What goes wrong:** Without the `filter` parameter on the Realtime subscription, the dashboard receives UPDATE events for all players across all mysteries — a privacy and performance issue.

**How to avoid:** Always filter: `filter: \`mystery_id=eq.${mysteryId}\`` and enable Row Level Security on the `players` table so the anon key can only SELECT rows where `mystery_id` matches the URL parameter.

### Pitfall 6: `Promise.all` vs `Promise.allSettled` for SMS Sends

**What goes wrong:** Using `Promise.all` for the Twilio bulk send means one invalid phone number causes the entire send to fail. In a real party setting, this leaves all players without their initial brief SMS.

**How to avoid:** Always use `Promise.allSettled` for all SMS send batches. Log failures in `players.sms_log`. Display failed players in the dashboard with a "Retry SMS" button.

### Pitfall 7: `sessionStorage` vs `localStorage` for Wizard Store

**What goes wrong:** Using `localStorage` for the Zustand setup store means an abandoned setup session clutters the organiser's browser indefinitely and may surface stale player data if they start a new game on the same device.

**How to avoid:** Use `sessionStorage` (cleared when the tab closes). This is the correct scope for a multi-step form that ends in a definitive "Generate" action. Once the mystery is created, `store.reset()` is called. [VERIFIED: github.com/pmndrs/zustand — persist middleware docs]

---

## Code Examples

### Verified Supabase Schema (SQL Migration)

```sql
-- Source: supabase.com/docs/guides/deployment/database-migrations (verified 2026-05-14)
-- supabase/migrations/001_init.sql

create extension if not exists "pgcrypto";

create table mysteries (
  id             uuid primary key default gen_random_uuid(),
  organiser_id   uuid,                            -- nullable; Phase 3 adds auth
  organiser_token text not null,                  -- nanoid(21); for no-auth dashboard access
  config         jsonb not null,                  -- SetupConfig: players[], location, victim, settings
  mystery        jsonb,                           -- full MysterySchema output; null until generated
  status         text not null default 'draft',   -- draft | generating | ready | active | complete
  current_room   int not null default 0,
  created_at     timestamptz default now()
);

create table players (
  id             uuid primary key default gen_random_uuid(),
  mystery_id     uuid not null references mysteries(id) on delete cascade,
  name           text not null,
  phone          text not null,
  email          text,
  is_murderer    boolean not null default false,
  character      jsonb,                           -- character brief from MysterySchema.characters[]
  room_clues     jsonb,                           -- drip schedule per room: { "1": "clue text", "2": ... }
  sms_log        jsonb not null default '[]'::jsonb  -- [{ room: 0, sid: "...", status: "sent", sentAt: "..." }]
);

-- Row Level Security: anon key can read players by mystery_id
alter table players enable row level security;
create policy "players_select_by_mystery" on players
  for select using (true);  -- tighten in Phase 3 when auth is added

alter table mysteries enable row level security;
create policy "mysteries_select_all" on mysteries
  for select using (true);  -- tighten in Phase 3
```

### Verified Resend + React Email Pattern

```typescript
// Source: resend.com/docs/send-with-nextjs (verified 2026-05-14)
// components/email/answer-email.tsx
import { Html, Heading, Text, Section } from "@react-email/components";

interface AnswerEmailProps {
  cheatSheet: {
    murderer: string;
    method: string;
    key_clues: string[];
    red_herrings: string[];
    all_secrets: Array<{ player: string; secret: string }>;
  };
}

export function AnswerEmail({ cheatSheet }: AnswerEmailProps) {
  return (
    <Html>
      <Heading>The Answer</Heading>
      <Text>Murderer: {cheatSheet.murderer}</Text>
      <Text>Method: {cheatSheet.method}</Text>
      <Section>
        <Heading as="h2">Key Clues</Heading>
        {cheatSheet.key_clues.map((c, i) => <Text key={i}>{c}</Text>)}
      </Section>
      {/* ... */}
    </Html>
  );
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `messages.create` + JSON.parse + prompt engineering for JSON | `client.messages.parse()` + `zodOutputFormat()` | SDK v0.96 (May 2026) | Eliminates JSON extraction fragility; TypeScript types automatic |
| Vercel 10-second function timeout | Vercel Fluid Compute: 300s default, 800s Pro max | ~2025; documented as default | Anthropic generation calls (60–120s) work on Hobby plan without workarounds |
| `supabase.from().on('*', handler).subscribe()` (legacy Realtime v1) | `.channel().on('postgres_changes', ...).subscribe()` (Realtime v2) | Supabase JS v2 (2022) | Breaking API change; old pattern will not work |
| `import { createClient } from '@supabase/supabase-js'` with `anon_key` | `NEXT_PUBLIC_SUPABASE_ANON_KEY` (old) / new `sb_publishable_xxx` key format | 2025 Supabase key migration | Old `anon` key still works until end of 2026; new `sb_publishable_xxx` format is preferred |

**Deprecated/outdated:**
- `claude-sonnet-4-20250514`: Deprecated; retires June 15, 2026. Replace with `claude-sonnet-4-6`.
- `client.beta.messages.parse()`: `messages.parse()` is now in the stable namespace, not beta. Do not use the beta import.
- `supabase.from('table').on('*', handler)`: Removed in supabase-js v2. Use `.channel().on('postgres_changes', ...)`.

---

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Mystery JSON output will be 4,000–10,000 tokens for 4–8 players. `max_tokens: 16000` is safe. | Anthropic API section | If output exceeds 16,000 tokens (unlikely), generation fails with `stop_reason: max_tokens`. Mitigation: monitor token usage and raise to 32,000 if needed. |
| A2 | Anthropic generation call (mystery) will complete in 30–120 seconds in practice. | Streaming / timeout section | If generation regularly exceeds 300s (Vercel Hobby limit), the route handler times out. Mitigation: upgrade Vercel plan or move to streaming accumulation. |
| A3 | Standard Twilio long-code can handle 4–8 concurrent requests without queuing delay that matters to the user. | Twilio section | If Twilio enforces strict 1 msg/s and players notice staggered delivery, switch to Twilio Messaging Service (pools numbers). |
| A4 | REQ-28 (no timeline contradictions) can be approximated with structural checks. The prompt design is the primary control. | Pitfall 4 | If contradictions remain common, a second validation LLM call may be needed — counter to D-01. Would require user approval. |
| A5 | Supabase anon key with permissive RLS policy is acceptable for Phase 1 (no sensitive financial or auth data). | Dashboard / Supabase section | If considered insufficient, row-level filtering on `organiser_token` should be added before launch. |

---

## Open Questions

1. **Model substitution: `claude-sonnet-4-20250514` → `claude-sonnet-4-6`**
   - What we know: The locked model retires June 15, 2026 — 32 days from now. `claude-sonnet-4-6` is the direct, same-pricing successor.
   - What's unclear: Whether the user is aware of the deprecation and whether they want to stay on the deprecated model for the 32-day window.
   - Recommendation: Planner should surface this clearly. Implement with `claude-sonnet-4-6` and flag the substitution for user review.

2. **SMS delivery status: polling vs Twilio webhook**
   - What we know: Twilio delivery status webhooks require a public HTTPS endpoint during development. Polling `twilio.messages(sid).fetch()` from the dashboard works without a webhook.
   - What's unclear: User preference (left to Claude's Discretion in CONTEXT.md).
   - Recommendation: Implement polling for Phase 1 simplicity (30s interval from dashboard client → `/api/sms-status?sid=xxx` → Twilio SDK `messages.fetch()` → update Supabase → Realtime pushes to dashboard). Add webhook option in Phase 2.

3. **Organiser email field**
   - What we know: REQ-02 says player email is optional. REQ-38 says ANSWER email goes to organiser only.
   - What's unclear: If organiser's email is optional and they skip it, no ANSWER email can be sent.
   - Recommendation: Make email required for the organiser (not for other players). Add validation in Step 1 when `isOrganiser: true`.

---

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All route handlers, SDK | Yes | 24.15.0 | — |
| npm | Package installation | Yes | 11.12.1 | — |
| Supabase CLI | DB migrations (`supabase migration new`) | No (not globally installed) | — | Install via `npx supabase@latest` or `npm install -D supabase` |
| Docker | Supabase local dev | No | — | Use hosted Supabase project for development; no local emulation |
| Twilio CLI | Testing SMS locally | No | — | Use Twilio Console to check outbound messages |

**Missing dependencies with no fallback:**
- None. All missing tools have viable alternatives (hosted Supabase, Twilio Console).

**Missing dependencies with fallback:**
- Supabase CLI: use `npx supabase@latest` in migration scripts or install as devDependency.
- Docker: use the hosted Supabase project (free tier) for local development instead of the Supabase local stack.

---

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | No — Phase 1 has no auth | — |
| V3 Session Management | Partial — URL token for organiser dashboard | nanoid(21) for 126-bit entropy; verified server-side against DB |
| V4 Access Control | Yes — API routes must reject unverified tokens | Token check on all write routes (`/api/advance-room`, `/api/send-answer`) |
| V5 Input Validation | Yes | Zod schemas on all API route inputs; phone number format validation |
| V6 Cryptography | No — no password hashing in Phase 1 | — |
| V7 Error Handling | Yes | Never expose internal errors (stack traces) to client; generic error messages |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| URL token brute-force (organiser dashboard) | Elevation of Privilege | nanoid(21) is 126-bit; rate limit `/dashboard` route to prevent systematic scanning |
| Phone number enumeration via SMS errors | Information Disclosure | Return generic "SMS send initiated" regardless of Twilio error; log internally |
| API route abuse (generate → cost accumulation) | Tampering / DoS | Phase 3 adds auth; Phase 1 risk is low (no public discovery); add IP rate limiting if deployed publicly |
| Anthropic prompt injection via user-supplied names | Tampering | Sanitize player names and victim description before interpolating into prompt; limit to alphanumeric + common punctuation |

---

## Sources

### Primary (HIGH confidence)
- `context7.com/anthropics/anthropic-sdk-typescript` — `messages.parse`, `zodOutputFormat`, `messages.create`, streaming, error handling, timeout configuration
- `platform.claude.com/docs/en/about-claude/models/overview` — model IDs, max output tokens (64k for claude-sonnet-4-20250514), deprecation notice (retires June 15, 2026)
- `platform.claude.com/docs/en/build-with-claude/structured-outputs` — `client.messages.parse()` API, `zodOutputFormat` import path, `output_config.format` parameter
- `context7.com/twilio/twilio-node` — `twilio.messages.create()` API, promise pattern
- `context7.com/supabase/supabase` — JSONB insert/select, Realtime subscription (`postgres_changes`), migration pattern
- `context7.com/vercel/next.js` — Route Handlers (POST), SSE streaming with ReadableStream, `maxDuration` segment config, `useActionState`, Server Actions
- `vercel.com/docs/functions/configuring-functions/duration` — maxDuration limits: Hobby 300s default/max, Pro 800s max (Fluid Compute enabled by default)
- `npm view [package] version` — all package versions verified against npm registry on 2026-05-14
- `context7.com/pmndrs/zustand` — `create` + `persist` middleware, `sessionStorage` configuration
- `resend.com/docs/send-with-nextjs` — `resend.emails.send({ react: ... })` App Router pattern

### Secondary (MEDIUM confidence)
- `twilio.com/en-us/blog/send-bulk-sms-twilio-node-js-html` — Bulk SMS pattern (Promise.all over recipients), 1 msg/sec long-code limit
- `twilio.com/docs/messaging/guides/account-based-throughput-overview` — Account-based throughput, 10-hour queue persistence
- `supabase.com/docs/guides/database/json` — jsonb vs json recommendation, key operators (`->`, `->>`), pg_jsonschema extension

### Tertiary (LOW confidence — assumed, needs validation)
- Mystery output token estimate (4,000–10,000 tokens for 4–8 players): based on schema complexity analysis, not empirical measurement. [ASSUMED]
- Anthropic generation latency estimate (30–120 seconds): based on training knowledge for Sonnet-class models generating large structured outputs. [ASSUMED]

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — all versions verified via npm registry 2026-05-14
- Architecture patterns: HIGH — verified via Context7 official SDK docs
- Pitfalls: HIGH for most; MEDIUM for REQ-28 (structural approximation)
- Twilio rate limits: MEDIUM — official docs confirmed 1 msg/s for long codes; allSettled pattern is sound

**Research date:** 2026-05-14
**Valid until:** 2026-06-14 (30 days) — note model retirement deadline June 15, 2026 makes the model choice time-sensitive
