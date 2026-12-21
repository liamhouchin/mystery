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

- 2026-12-21: Liam assigned the full playtest plan including story changes to Codex. Claude reviews. Each merge needs Liam’s OK. Ask before exceeding six paid generations.
- 2026-12-21: PR A uses three open requests per seat, four-character matching codes and five-minute expiry. Presence and approvals use a separate revision so they cannot invalidate story writes.
- 2026-12-21: Liam parked Blender separately. Use the moving setting illustrations across the app with warm walnut, burgundy, and the original red-edged parchment. Keep the walkthrough, character designs and cosmetic accessories. Warm cool portrait shadows at display time.
- 2026-12-21: Party flow stays short. Skip the cinematic opening. Optional text notes live in sessionStorage by game and seat, with no shared state or mandatory interaction. Only a missing ballot adds a reveal confirmation. Retry the same vote while the page remains open.
- 2026-12-21: Keep howItFits as strings in the provider schema. Nested citation objects exceeded the grammar limit. Expand source tags locally and validate before saving a game.
- 2026-12-21: Lowercase fictional surnames for all-lowercase first names. Rookie, Classic (default) and Expert vary evidence spread, early suspicion and detective guidance. The illustrated portrait and accessory sheets in design/storybook-noir are mockups only.
- 2026-12-21: Optional lobby selfies use native capture and a 320px center crop. Sharp (already installed by Next) strips metadata. Keep photos with seats, fetch separately for joined players only and exclude from story inputs. Saving an illustration deletes the photo.
- 2026-12-21: Liam requires separate approvals for silhouette, facial features, hair, wardrobe, materials and lighting, each with fixed views, overlays and at least three correction rounds. Original paintings remain the final target.
- 2026-12-21: Liam approved the stage 1 detective proportions. Proceed with stage 2 facial features in clay and stop for review.
- 2026-12-21: Liam set the price at $10 for 7 days of unlimited games to start. One tier for now.
- 2026-12-21: Liam wants ready-made stories, 3 per location, labelled as ready-made, so first games need no AI call. Generated stories stay.
- 2026-12-21: Guests are offered an account when they scan in and can skip it. An account saves past games. Replaces "no accounts for guests".
- 2026-12-21: Liam gets an admin role with unlimited games, and can grant free access to others.
- 2026-12-21: A full security review and its fixes come before the paywall and before real users. Plan in NEXT-PLAN.md.
- 2026-12-21: Keep a stable keyed creator bucket for the rolling window. Schedule daily deletion with pg_cron and serve licensed Latin fonts locally.
- 2026-12-21: Preview the fixture-derived Empty Vintage only locally or with PREVIEW_STORIES=true until reviewed. Paid content remains separate.
- 2026-12-21: Server-only Supabase sign-in and seat-token-authorized links. First linked profile wins. History survives lobby cleanup.
- 2026-12-21: Enforce passes only with ENFORCE_PASSES=true. Reserve once at the first start, UTC daily caps. The global pause and spend ceiling also apply to admin hosts. No billing code.

2026-12-21 Claude (claude/tiers): Tiers are host-paid; guests always play free. Free = `FREE_CASE_ID` once per account (anonymous hosts may start only that case). Pass ($10, 7 days) = all cases plus one written story per rolling 7 days (`written_starts`, replaces 3 per day). Admin = everything free. Enforcement is on whenever accounts are configured; `ENFORCE_PASSES=false` turns it off. Admins bootstrap from `ADMIN_EMAILS`, managed in /admin with pending grants and `admin_audit`. Payments go through a `PaymentProvider` interface; `PAYMENTS_MODE=test` grants passes locally, Stripe is a documented stub. Migration 0010.
