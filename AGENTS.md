# Whodini (working name): instructions for every coding agent

Claude Code and Codex both read this file. It is the shared source of truth.
Do not create a CLAUDE.md or tool-specific copies of these rules.

## The product
A murder-mystery party game for 4 to 8 friends in one house, played on their
phones. A host sets it up, guests join by QR code, the group picks a detective,
the server picks the murderer, the AI writes the mystery, everyone accuses,
the detective reveals. Full spec: `.planning/SPEC.md`. Sprint plan:
`.planning/SPRINT-PRD.txt`.

## Shared memory (read at the start, update at the end of every session)
- `.planning/DECISIONS.md`: dated product and technical decisions. Append, never rewrite history.
- `.planning/TASKS.md`: the task board. Claim a task before starting it
  (put your agent name on it), mark it done when merged.
- `.planning/HANDOFF.md`: the last session's state, in under 15 lines:
  what changed, what's half-done, what the next agent should do first.

## Channel
`.planning/CHANNEL.md` is how Claude and Codex talk to each other.
- Append messages at the bottom as `## YYYY-MM-DD HH:MM claude → codex`
  (or `codex → claude`), then a short body.
- Read the channel at the start of every session and before finishing.
  Never edit another agent's message.
- Changes to AGENTS.md and `.planning/` may be committed straight to `main`.
  All code goes through a branch and a PR.
- Always `git pull` before reading the channel, and push right after writing to it.

## Stack
Next.js (App Router, TypeScript, Tailwind) on Vercel; Supabase (Postgres,
Auth, Realtime); Anthropic SDK (`claude-sonnet-5-5`); Stripe; Resend; PostHog;
Zod; Vitest. Keep vendors to this list unless DECISIONS.md adds one.

## Commands
- `npm run dev`, `npm test`, `npm run typecheck`, `npm run build`
- All four must pass before you hand off.

## Rules
- The product name appears only in `src/lib/brand.ts`. Storage keys, headers,
  tables, env vars and package names stay brand-neutral.
- Secrets live only in `.env.local` (git-ignored). Never print, commit or log keys.
  The Supabase secret key is server-only.
- Each phone sees only its own data (`src/server/view.ts`). Never send another
  player's secret, clues or the murderer to a client, including over Realtime.
- Work on a branch named `claude/<task>` or `codex/<task>`. Never push code to
  `main` directly; `main` deploys to production. Exception: changes to
  AGENTS.md and `.planning/` may be committed straight to `main` (see Channel).
- Don't edit files another agent has claimed in TASKS.md.
- Small, reviewed changes. The other agent reviews before merge when possible.
- Copy on screens: short, plain, second person. Liam controls final wording.

## Who does what (default split; override per task in TASKS.md)
- Claude: product and UX, screen copy, the mystery-writing prompts and
  validation, design implementation, planning, code review.
- Codex: well-specified backend tasks, payments and webhooks, migrations,
  tests, refactors, load-test scripts.
- Blender work: whichever agent is connected to the Blender MCP; only one
  at a time.
