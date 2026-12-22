# Decisions (append newest at the bottom, dated)

- 2026-11: v1 rules: 4-8 guests, detective leads, votes lock, no murderer opt-out, join by QR, rejoin supported.
- 2026-12: "Dossier" design. Six preset settings plus describe-your-own.
- 2026-12-20: Christmas sprint goal: public launch and start ads at the end of the break (~3 Jan 2027).
- 2026-12-20: Pricing model: 7-day pass, no auto-renew. Price ($5 vs $10) pending financial projections.
- 2026-12-20: Working name Whodini. Live Class 41 trademark held by the hip-hop group's company, so a rename is possible. Backups: Hoodwink, Whodoo, Sleuthini, Parlour, Dunnit.
- 2026-12-20: Website at launch (add to home screen); native app only after traction.
- 2026-12-20: Vendors: Vercel Pro, Supabase Pro, Anthropic, Stripe, Resend, PostHog. No Inngest, Upstash or Sentry.
- 2026-12-20: Story generation runs in the background on Vercel with a status row. Rate limits in Postgres. Realtime pings plus per-phone fetch, polling fallback.
- 2026-12-20: Separate staging and production. Agents work on branches; main deploys.
- 2026-12-20: Claude Code and Codex share memory through AGENTS.md and .planning/.

- 2026-12-21: Liam wants the 3D detective to match the original paintings. Review paired renders before export. Keep gameplay independent of wardrobe. No merge authorized.
- 2026-12-21: Liam requires separate approvals for silhouette, facial features, hair, wardrobe, materials and lighting, each with fixed views, overlays and at least three correction rounds. Original paintings remain the final target.
- 2026-12-21: Liam approved the stage 1 detective proportions. Proceed with stage 2 facial features in clay and stop for review.
- 2026-12-21: Liam set the price at $10 for 7 days of unlimited games to start. One tier for now.
- 2026-12-21: Liam wants ready-made stories, 3 per location, labelled as ready-made, so first games need no AI call. Generated stories stay.
- 2026-12-21: Guests are offered an account when they scan in and can skip it. An account saves past games. Replaces "no accounts for guests".
- 2026-12-21: Liam gets an admin role with unlimited games, and can grant free access to others.
- 2026-12-21: A full security review and its fixes come before the paywall and before real users. Plan in NEXT-PLAN.md.
- 2026-12-21: Give the location illustration clear space. Timing sits beside Continue beneath the picker. The three design studies are local previews, with the same cast choices and no game data.
- 2026-12-21: Liam chose Linen Paper for immediate and planned setup. Keep the dark setting picker and illustrated scenes.

## 2026-12-21 — Illustrated cast and profile navigation
Use the Storybook Noir print unchanged beneath paper grain. Only featured portraits and the wardrobe preview get candlelight and dust. Reflections belong to illustrations only. Respect reduced motion. Reuse the verified account for the profile header and load independent lists and pass status together.

## 2026-12-21 — Simplify portraits
Remove accessory choices and badges. Keep the clue envelope. Older clients can still submit an accessory value, which the server discards.

## 2026-12-21 — Local release review
Serialize scheduled bookings per creator in PostgreSQL. Keep the assigned detective in the same transaction as the story start. Apply 0011 and 0012 before the adapter. Preserve the strict majority and all-player ballot. Keep one foreground polling loop, bound incoming JSON, handle unavailable storage in tab memory and disable test checkout on standalone production builds. See FINAL-AUDIT-2026-12-21.md.

- 2026-12-21. Include the detailed manor, curved train passenger silhouettes and illustrated clue envelope. The local design studies are archived under .planning, separate from the app.
