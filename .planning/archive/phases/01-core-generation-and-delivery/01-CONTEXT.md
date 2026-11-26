# Phase 1: Core Generation & Delivery — Context

**Gathered:** 2026-05-14
**Status:** Ready for planning
**Source:** Playtest brief V2 (two live games at Coillemore House, Kyle of Lochalsh, Scotland)

<domain>
## Phase Boundary

Phase 1 delivers the complete end-to-end murder mystery game loop:

1. **Multi-step setup form** — organiser fills in group (names/phones), location (template only), victim, and game settings
2. **AI generation** — single Anthropic API call produces complete mystery JSON (timeline, characters, drip schedule, host script)
3. **Validation** — 6 structural checks; regenerate up to 3x on failure
4. **Storage** — mystery stored in Supabase
5. **Launch & SMS** — organiser launches game; Twilio sends initial SMS to all players simultaneously
6. **Organiser dashboard** — room timer, "Move to next room" button, player ready-status grid
7. **Drip-feed** — each room transition triggers per-player SMS with next clue
8. **ANSWER email** — after final room, Resend delivers full solution to organiser only

**Explicitly OUT of Phase 1:**
- Auth (Supabase Auth / Clerk) — Phase 3
- Payments (Stripe) — Phase 3
- Character portraits (DALL-E 3 / Replicate) — Phase 2
- Pre-game AI Q&A chat — Phase 2
- Detective role — Phase 2
- Custom location (floor plan upload, video walkthrough) — Phase 4
- Host script PDF — Phase 5
- Family mode — Phase 5

</domain>

<decisions>
## Implementation Decisions

### D-01: Single API call for complete mystery JSON
One Anthropic API call (claude-sonnet-4-20250514) returns the entire mystery in a single JSON object. Never chain multiple calls. Clue consistency requires the whole mystery generated atomically.

### D-02: Story built backwards — timeline first
Crime timeline is generated first. All character knowledge (`what_you_know`) is derived from the master timeline, not invented independently. This is the foundational rule that prevents contradictions.

### D-03: Validation must pass before any SMS is sent
Six checks (REQ-23–28) must all pass before the mystery is stored or launched. Max 3 regeneration attempts. If all fail, surface a user-friendly error.

### D-04: Murderer gets everything in initial SMS; no drip
The murderer receives their full brief (method, escape route, `what_to_say` list, behavioural note) in the initial SMS. They receive no drip SMSes. Non-murderer players receive drip SMSes per room transition.

### D-05: Organiser sees nothing special during game
Organiser flag means the organiser participates as a full player. They receive the same initial SMS as other players. The organiser dashboard is a separate view (not surfaced to players) for room management.

### D-06: Room transitions are organiser-confirmed, not auto-advancing
The room timer is a countdown display only. The "Move to next room" button must be explicitly pressed. Timer expiry sends an advisory SMS but does not advance the game.

### D-07: Floor plan sent to every player
Floor plan link is included in every player's initial SMS (template floor plan for Phase 1).

### D-08: ANSWER email to organiser only; never shown in UI
After the final room (and player voting), the complete solution (murderer, method, key clues, all secrets) is emailed to the organiser via Resend. It is never shown in any UI view.

### D-09: Full cast defined — every person in the house named
Every character brief lists all people present (players + NPCs) with names and one-line descriptions. No "other guests" ambiguity.

### D-10: Twilio for SMS; Resend for email
Twilio handles all in-game SMS (initial + drip). Resend handles the ANSWER email. No other delivery channels in Phase 1.

### D-11: Next.js 14 App Router + Supabase + shadcn/ui
Frontend: Next.js 14 App Router, TypeScript, Tailwind, shadcn/ui components.
Backend: Supabase (Postgres) for storage; Supabase client in Next.js API routes.
No separate backend service in Phase 1.

### D-12: Loading states are sequential phase labels
Generation loading screen shows sequential text labels as the API call processes: "Building the crime timeline..." → "Assigning secrets..." → "Writing character briefs..." → "Scheduling clue delivery..."

### D-13: Supabase schema for Phase 1
Minimum tables: `mysteries` (id, organiser_id nullable, config jsonb, mystery jsonb, status, created_at), `players` (id, mystery_id, name, phone, email, character jsonb, room_clues jsonb, sms_log jsonb).

### D-14: Use claude-sonnet-4-6 (not claude-sonnet-4-20250514)
The brief referenced `claude-sonnet-4-20250514` which retires June 15, 2026. All implementation must use `claude-sonnet-4-6` — identical pricing, same 200k context, 64k output.

### D-15: Twilio webhook for SMS delivery status
Real-time delivery confirmation via Twilio Status Callback webhook. Requires a `/api/webhooks/twilio` endpoint that updates `sms_status` per player in Supabase. Organiser dashboard subscribes to Supabase Realtime on that column. Ngrok/tunnel needed for local dev.

### D-16: Organiser email collected at Launch step
Email field is not required during the Group Setup step. At the Launch step (Step 5), before sending initial SMS, prompt the organiser for their email address. This is the address the ANSWER email goes to.

### Claude's Discretion
- Exact Supabase table column naming (follow snake_case convention)
- Error handling UX for failed Twilio sends (retry logic, error banner)
- Mobile-first or desktop-first layout decisions within the setup form
- Exact shadcn/ui component selections for each form step

</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### Project spec
- `.planning/PROJECT.md` — Core value, key decisions, tech stack, competitor positioning
- `.planning/REQUIREMENTS.md` — Full REQ-ID list with descriptions

### AI Generation Schema
The exact JSON schema for the Anthropic API call is defined in PROJECT.md section "AI Prompt Schema". The prompt schema includes: `mystery_title`, `crime_timeline` (with `sequence[]` and `all_npcs[]`), `drip_schedule` (rooms 1–4, per player), `characters[]` (with `murderer_only` block), `host_script` (with `rooms[]` and `cheat_sheet`).

### SMS Templates
- Initial SMS (non-murderer): "character name + one-liner + secret + first clue + floor plan link"
- Drip SMS: "[Character] — moving to [Room]. Here's something you remember: [clue]"
- Murderer initial SMS: full method + escape + what_to_say list + behavioural note

### Validation Rules (must implement all 6)
REQ-23: Murderer not in exclusion list
REQ-24: ≥2 players' clues reference murderer's movements
REQ-25: ≥1 clue references a physical clue at crime scene
REQ-26: No single player can solve alone
REQ-27: Every NPC named and described in every brief
REQ-28: No timeline contradictions

</canonical_refs>

<specifics>
## Specific Ideas

### Setup Form UX (from brief Section 10)
Step 1 — Group: player count, per-player name + phone + organiser flag + "cannot be murderer" checkbox
Step 2 — Location: Option A template selector (Phase 1 only); tone (Dry/Serious | Light Comedy | Spooky | Family-Friendly); play style; content restrictions
Step 3 — Victim: name + one-line description + connection to group
Step 4 — Settings: duration (45/60/90 min) + difficulty (Easy/Medium/Hard)
Step 5 — Generate & Launch: generate button → loading states → "Mystery ready" + Launch button

### Organiser Dashboard
- Room countdown timer (derived from duration / number of rooms)
- "Move to next room" button (triggers drip SMS round)
- Player ready-status grid (each player shows "SMS sent" / "Ready" status)
- "Send ANSWER" button or auto-trigger after final room

### Difficulty Clue Counts
Easy: 3 clues, 0 red herrings, obvious alibi gap
Medium: 4 clues, 1 red herring, alibi gap needs 2-player cross-reference
Hard: 4 clues, 2 red herrings, alibi solid until late reveal

</specifics>

<deferred>
## Deferred Ideas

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

</deferred>

---

*Phase: 01-core-generation-and-delivery*
*Context gathered: 2026-05-14 from playtest brief V2 (two live games)*
