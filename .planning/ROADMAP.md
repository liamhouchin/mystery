# Roadmap: Whodunit

## Overview

Build a custom AI murder mystery party app from the core game loop outward. Phase 1 delivers the complete game experience without auth or payments — form → AI generation → validation → SMS → organiser dashboard → drip-feed → ANSWER email. Phase 2 adds character depth and portrait generation. Phase 3 adds auth and payments. Phase 4 adds custom location modes and the full template library. Phase 5 adds the host script PDF and premium UX polish.

## Phases

- [ ] **Phase 1: Core Generation & Delivery** — End-to-end game loop: setup form → AI generation → validation → Twilio SMS → organiser dashboard → room drip-feed → Resend ANSWER email
- [ ] **Phase 2: Character Depth** — In-app pre-game AI Q&A chat, AI character portraits, detective role
- [ ] **Phase 3: Auth & Payments** — Supabase Auth (Google OAuth), Stripe $9/game, free vs premium tier enforcement
- [ ] **Phase 4: Custom Locations & Templates** — Floor plan upload, video walkthrough AI extraction, full 10+ template library with preset floor plans
- [ ] **Phase 5: Polish & Extras** — Host script PDF generation, family mode, group SMS thread, premium UX refinements

## Phase Details

### Phase 1: Core Generation & Delivery
**Goal**: A working end-to-end murder mystery game — organiser fills in group/location/victim/settings, AI generates and validates a complete mystery JSON, organiser launches the game (SMS to all players), manages room transitions via dashboard, drip SMS clues per player per room, receives ANSWER email at the end. No auth, no payments, no portraits, no detective role.
**Depends on**: Nothing
**Requirements**: REQ-01, REQ-02, REQ-03, REQ-04, REQ-06, REQ-10, REQ-11, REQ-12, REQ-14, REQ-15, REQ-16, REQ-17, REQ-18, REQ-19, REQ-20, REQ-21, REQ-22, REQ-23, REQ-24, REQ-25, REQ-26, REQ-27, REQ-28, REQ-29, REQ-30, REQ-31, REQ-32, REQ-33, REQ-34, REQ-35, REQ-36, REQ-37, REQ-38, REQ-39, REQ-48, REQ-49, REQ-50, REQ-51
**Success Criteria**:
  1. A real group of 4 people can complete a full mystery game from setup form to ANSWER email
  2. Each player receives the correct initial SMS with their character + secret + clue + floor plan link
  3. The murderer's SMS contains their full covert brief; non-murderers receive drip SMSes per room transition
  4. The mystery passes all 6 validation checks (or auto-regenerates up to 3x)
  5. The organiser dashboard shows the correct room timer and player ready-status
  6. The ANSWER email arrives in the organiser's inbox after the final room
**Plans**: 7 plans

Plans:
- [ ] 01-01-PLAN.md — Project scaffold, Zod schemas (MysterySchema + SetupConfig), client singletons (Anthropic/Supabase/Twilio/Resend), Supabase migration SQL
- [ ] 01-02-PLAN.md — Mystery generation service: Anthropic messages.parse + zodOutputFormat, 6 validation checks, SSE streaming route, SMS template functions
- [ ] 01-03-PLAN.md — 5-step setup wizard: Zustand store (sessionStorage), step router, Step1–Step4 forms, Step5 generation + loading labels + Launch button
- [ ] 01-04-PLAN.md — Launch API: Supabase storage (mystery + players), sendBulkSms (Promise.allSettled), dashboard URL return
- [ ] 01-05-PLAN.md — Twilio Status Callback webhook, organiser dashboard page (token-verified), RoomTimer (advisory only), PlayerGrid (Supabase Realtime)
- [ ] 01-06-PLAN.md — Drip-feed: advance-room API (room increment + per-player drip SMS), advance button wired in DashboardClient
- [ ] 01-07-PLAN.md — ANSWER email: Resend + React Email template (all REQ-39 fields), send-answer API, final-room button wired in DashboardClient

### Phase 2: Character Depth
**Goal**: Pre-game character Q&A chat (AI streaming, strictly within brief facts), AI character portraits, detective role option.
**Depends on**: Phase 1
**Requirements**: REQ-05, REQ-40, REQ-41, REQ-42, REQ-43
**Success Criteria**:
  1. Player can chat with their character AI for 5–10 min before the game
  2. AI never hallucinates details outside the brief
  3. Murderer's chat includes deflection coaching
  4. Portrait generated and displayed in player's mobile brief
**Plans**: TBD

### Phase 3: Auth & Payments
**Goal**: Google OAuth via Supabase Auth; Stripe $9/game one-time payment; free vs premium tier enforcement.
**Depends on**: Phase 1
**Requirements**: REQ-44, REQ-45, REQ-46, REQ-47
**Success Criteria**:
  1. User can sign in with Google and their session persists
  2. Free tier caps at 4 players and email-only delivery
  3. Stripe checkout completes and unlocks premium features
  4. Webhook correctly sets premium access in Supabase
**Plans**: TBD

### Phase 4: Custom Locations & Templates
**Goal**: Floor plan upload (image/PDF), video walkthrough with AI room extraction, full 10+ template library with preset floor plans.
**Depends on**: Phase 1
**Requirements**: REQ-07, REQ-08, REQ-09, REQ-06 (expanded)
**Success Criteria**:
  1. User can upload a floor plan and it is sent to all players
  2. Video walkthrough extracts room names correctly
  3. All 10+ templates display with preview floor plans in template picker
**Plans**: TBD

### Phase 5: Polish & Extras
**Goal**: Host script PDF generation, family mode (disappearance variant), group SMS thread (Twilio), premium UX refinements.
**Depends on**: Phase 3
**Requirements**: REQ-13, REQ-52, REQ-53
**Success Criteria**:
  1. Host script PDF downloads with correct room-by-room script + cheat sheet
  2. Family mode generates a theft/prank scenario with lighter tone
  3. Group SMS thread delivers announcements to all players simultaneously
**Plans**: TBD
