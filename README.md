# Whodunit — Murder Mystery Party App

AI-generated, SMS-delivered murder mystery parties for groups of 4–8 in real rooms.
See `.planning/PROJECT.md` for product context and `.planning/REQUIREMENTS.md` for the
full requirement list.

## Phase 1 MVP scope

This deploy implements Phase 1 / Plan 02:

- `src/lib/schemas/mystery.ts` — `MysterySchema` (Zod) for the full mystery JSON.
- `src/lib/schemas/setup-form.ts` — `SetupConfig` + per-step schemas.
- `src/lib/anthropic.ts` — Anthropic client, `CLAUDE_MODEL = "claude-sonnet-4-6"`.
- `src/lib/validation/mystery-checks.ts` — 6 validators (REQ-23 → REQ-28) plus
  `validateMystery` orchestrator.
- `src/lib/prompt/build-prompt.ts` — `buildSystemPromptText` + `buildUserPrompt`.
- `src/lib/sms/templates.ts` — `buildInitialSms`, `buildMurdererSms`, `buildDripSms`.
- `src/app/api/generate/route.ts` — SSE streaming POST. Single Anthropic
  `messages.parse` call → validate → retry up to 3× → return mystery in the `done`
  event.
- Frontend shell: landing page, multi-section setup form, game view with SVG floor
  plan placeholder.

SMS sending, Supabase storage, Twilio/Resend wiring, payments, and auth are out of
scope for this plan and land in later plans (03–07).

## Local development

```bash
cp .env.local.example .env.local
# fill in ANTHROPIC_API_KEY
npm install
npm run dev
```

Open <http://localhost:3000> and walk through `/` → `/setup` → `/game`.

## Railway deployment

This repo is configured for Railway via `railway.json` + `nixpacks.toml`. To deploy:

1. Create a new Railway project and connect it to this GitHub repository.
2. Set the build root to `project/` (this folder) so `package.json` resolves.
3. Add the required environment variable in the Railway service settings:
   - `ANTHROPIC_API_KEY` — your Anthropic API key.
4. Railway auto-detects Node 20 from `nixpacks.toml`, runs `npm ci && npm run build`,
   then `npm run start`. The Next.js server binds to `$PORT` automatically.
5. The first deploy completes when the health check at `/` returns 200.

### Why Railway, not Vercel

Railway runs persistent containers, which sidesteps the Vercel serverless 300 s
function cap. The `export const maxDuration = 300` line in
`src/app/api/generate/route.ts` is harmless on Railway and kept for portability.

## Validation contract

`validateMystery(mystery, config)` returns
`{ ok: true, failures: [] } | { ok: false, failures: string[] }`. The 6 checks
correspond exactly to REQ-23 through REQ-28; failure messages are prefixed with
the REQ-ID for easy log triage.

## SSE event format

The generation route emits Server-Sent Events:

```
data: {"label":"Building the crime timeline..."}
data: {"label":"Assigning secrets..."}
data: {"label":"Writing character briefs..."}
data: {"label":"Scheduling clue delivery..."}
data: {"done":true,"mystery":{...}}        # success terminator
data: {"error":"..."}                       # failure terminator
```

The client (`src/app/setup/page.tsx`) cycles the 4 labels on an 8 s timer while
waiting for the terminal `done` or `error` event.
