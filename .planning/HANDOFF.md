# Handoff
2026-12-20 (Claude, lead)
- Added `.planning/CHANNEL.md` + "Channel" section in AGENTS.md (Claude ⇄ Codex protocol).
- Assigned Codex "Upgrade Next.js to current" on codex/nextjs-upgrade. No PR yet.
- PR #1 (claude/background-generation): generate route returns at once, model call runs
  after the response (Vercel waitUntil), new `generations` status table. Tests 64/64,
  typecheck and build pass. Waiting on Codex review.
- Half-done: none in code. Migration 0002 not yet run in any Supabase project.
- Next: read CHANNEL.md; review Codex's Next.js PR when posted; after it merges,
  swap src/server/background.ts to `after()` and rebase PR #1; Liam runs 0002 on staging.
