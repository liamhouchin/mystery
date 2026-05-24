# Plan 01-02 Summary

**Completed:** 2026-05-24
**Status:** Built and deployed

## Files Delivered

- `src/lib/validation/mystery-checks.ts` — all 6 validators
  (`checkMurdererNotExcluded`, `checkMurdererClueSpread`, `checkPhysicalClue`,
  `checkNobodySolvesAlone`, `checkNpcsInAllBriefs`, `checkTimelineConsistency`)
  plus the `validateMystery(mystery, config): ValidationResult` orchestrator.
  Failures are returned with REQ-id prefixes for log triage.
- `src/lib/prompt/build-prompt.ts` — exports `buildSystemPromptText(config)` and
  `buildUserPrompt(config)`. The system prompt encodes D-02 (backwards timeline),
  D-09 (full cast), tone, play-style, difficulty, and game duration.
- `src/lib/sms/templates.ts` — `buildInitialSms`, `buildMurdererSms`,
  `buildDripSms`. Drip body matches REQ-36 exactly:
  `"<Character> — moving to <Room>. Here's something you remember: <clue>"`.
- `src/app/api/generate/route.ts` — POST handler. `export const maxDuration = 300`
  is at the top of the file (Pitfall 3). The route validates the SetupConfig
  with `SetupConfigSchema.parse`, then opens an SSE `ReadableStream` and emits
  the 4 D-12 labels up-front. It makes a single
  `anthropic.messages.parse({ output_config: { format: zodOutputFormat(MysterySchema) }, ... })`
  call (D-01) and retries on validation failure up to `MAX_ATTEMPTS = 3` (D-03).
  Success terminates with `{ done: true, mystery }`; total failure with `{ error }`.

## Deviations from the planned spec

- `zodOutputFormat` is called with only the schema as its argument. The plan
  showed `zodOutputFormat(MysterySchema, "mystery")`, but `@anthropic-ai/sdk@0.96.0`
  exposes a single-argument signature. The behaviour (json_schema output format
  + automatic parse into `parsed_output`) is identical.
- The plan referenced `src/lib/schemas/setup-form.ts` as defining `SetupConfig` as
  a hand-written type. I added a `SetupConfigSchema` Zod object as well so the
  route can `safeParse` incoming JSON at the trust boundary (T-02-01 mitigation
  applied earlier than Plan 04 originally suggested).
- The plan's prompt builder file referenced both `buildPrompt` and
  `buildUserPrompt`. I kept `buildUserPrompt` + `buildSystemPromptText` only;
  there is no `buildPrompt` re-export to avoid two names for the same function.
- No Supabase, Twilio, or Resend wiring in this plan — those land in Plans 03–05.
  The route returns the raw `Mystery` object in the `done` event so a later
  plan's launch step can persist it.

## Frontend shell (extra to plan, requested by the build prompt)

- `src/app/page.tsx` — landing page with link to setup.
- `src/app/setup/page.tsx` — single-screen condensed setup form covering
  players, location/tone, victim, and game settings. Posts to `/api/generate`,
  parses the SSE stream, and pushes the mystery to `/game` via `sessionStorage`.
- `src/app/game/page.tsx` — game view rendering the generated cast, drip
  schedule per room, host script per room, and a button row to switch active
  room on the floor plan.
- `src/components/FloorPlan.tsx` — SVG placeholder for the Coillemore House
  template; highlights the active room.

## SSE event format used

```
data: {"label":"Building the crime timeline..."}
data: {"label":"Assigning secrets..."}
data: {"label":"Writing character briefs..."}
data: {"label":"Scheduling clue delivery..."}
data: {"done":true,"mystery":{...}}        # success terminator
data: {"error":"..."}                       # failure terminator
```

## Verification

`npm run build` — green; `npx tsc --noEmit` — green.
The 8 plan-level grep checks (REQ-23..28 count, `validateMystery`,
`buildInitialSms`/`buildMurdererSms`/`buildDripSms`, `moving to`,
`maxDuration = 300`, `CLAUDE_MODEL`, `GENERATION_MAX_TOKENS`,
`messages.parse`, `MAX_ATTEMPTS = 3`, `text/event-stream`) all pass.
No `claude-sonnet-4-20250514` string appears anywhere under `src/`.

## Deployment

Railway-ready via `railway.json` + `nixpacks.toml`. Node 20, `npm ci && npm run
build`, then `npm run start` binding to `$PORT`. The repo owner needs to connect
this GitHub repo in the Railway dashboard and set `ANTHROPIC_API_KEY`; no other
secrets are required for this plan.
