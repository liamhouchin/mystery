# Task board
Format: - [ ] task (owner: claude | codex | liam | unclaimed)

## Now (see NEXT-PLAN.md)
- [x] Full audit: see AUDIT-2026-12-21.md and DATA-MAP.md (owner: claude)
- [ ] Merge PR #5, first and alone (owner: liam to approve)
- [ ] Safety fixes S4, S5, S7, S9, S10, P2, P3 (owner: codex, codex/audit-safety, after task 1)
- [ ] Ending, "What we know" card, screen and design fixes G1 to G7, U1 to U6, D1, D3 (owner: claude, waiting for Liam)
- [ ] S6 text check and P1 lighter polling (owner: unclaimed, before payments and before ads)
- [ ] 0 Selfie draft #10 (owner: codex, codex/selfie-portraits)
- [ ] 1 Spend guards, draft #11 (owner: codex, codex/spend-guards)
- [ ] 2 Ready-made manor fixture tested for 4–8, awaiting review (owner: codex, codex/ready-made-stories; ask Liam before paid runs)
- [ ] 3 Optional accounts, migration tested, staging Auth pending (owner: codex, codex/accounts)
- [ ] 4 Complimentary passes and admin tested locally, enforcement off (owner: codex, codex/passes-admin)
- [ ] 5 Stripe, $10 for 7 days (owner: codex, blocked on audit fixes, key rotation, Stripe account)
- [ ] Line-by-line review of #6 to #9 and selfies (owner: claude; #5 reviewed, tip read during the audit)

## Liam
- [ ] Upgrade Vercel and Supabase to Pro (owner: liam)
- [ ] Create a staging Supabase project (owner: liam)
- [ ] Rotate Anthropic and Supabase keys; set Anthropic monthly cap (owner: liam)
- [ ] Open Stripe (ynotus), Resend, PostHog accounts (owner: liam)
- [ ] Holiday playtests; report back (owner: liam)

## Build
- [ ] Financial projections, $5 vs $10 (owner: claude)
- [ ] Upgrade Next.js to current (owner: codex; branch codex/nextjs-upgrade, PR #5 in review)
- [ ] Background story generation with status row (owner: claude; PR #1 in review; run migration 0002 before deploy)
- [ ] Rate limits in Postgres (owner: unclaimed)
- [ ] Moderation check on custom setting and victim text (owner: claude)
- [ ] Host sign-in: replaced by "Now" task 3
- [ ] Stripe 7-day pass: replaced by "Now" task 5
- [ ] Practice round: replaced by "Now" task 2
- [ ] Supabase Realtime pings + polling fallback (owner: unclaimed)
- [ ] Load test: 100 games at once (owner: codex)
- [ ] PostHog funnel + error tracking (owner: unclaimed)
- [ ] Landing page, legal pages (owner: claude)
- [ ] Remove leftover railway.json / nixpacks.toml (owner: unclaimed)
- [ ] Moving setting scenes drawn in code, replacing the glossy pictures (owner: claude; branch claude/moving-scenes; draft PR #4, waiting on Liam)
- [ ] Fully 3D posable detective (owner: codex, codex/detective-3d, stage 1 approved, stage 2 clay pending Liam review)
- [ ] Other Blender characters: doctor, man with bow tie, woman with red scarf (parked until the detective is approved)

## Later
- [ ] Character art in Blender (archetypes first, for the ad and landing page)
- [ ] Single-player mode research

## Playtest fix plan (assigned by Liam, Claude reviews)
- [ ] A Seats and lobby (owner: codex, codex/seat-recovery, PR #6 awaiting Claude review)
- [ ] B Voting and secrecy (owner: codex, 2.1 in codex/game-ui, 2.2–2.3 in codex/party-flow)
- [ ] C Story quality including prompts and validation (owner: codex, partial on codex/party-flow. HTTP 400 fixed in #8, ask before more live tests)
- [ ] D Small fixes (owner: codex, part in codex/game-ui, see handoff)
- [ ] Home, setup and in-game UI, shared scene integration and playtest privacy fixes (owner: codex, codex/game-ui)
- [ ] Party flow, optional private notebook, B voting and first C checks (owner: codex, codex/party-flow)
- [ ] Diagnose and fix live story HTTP 400, two requests used, awaiting review (owner: codex, codex/party-flow)
- [ ] Surname casing, party difficulty and illustrated cast mockups (owner: codex, codex/case-difficulty)
- [ ] Optional lobby selfies and private delivery to joined players (owner: codex, codex/selfie-portraits)
