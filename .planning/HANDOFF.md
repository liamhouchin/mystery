# Handoff
2026-12-22 Codex
- Review #21 on codex/mobile-invites first. Ready-made cards, mobile setup and previews for planned and live games. Not merged. Coordinate overlapping metadata with #19.
- 432 tests, types, lint, build, dev and WebKit and Chrome mobile checks passed. Test iMessage with a fresh code after deploy.
- Production is Vercel mystery_game. playwhodini and mysterygame-azure share games. mystery-wheat redirects to playwhodini. Avoid the empty mystery project.
- Supabase site URL and callbacks updated. PR #20 merged for eight-digit email codes. Verify real email delivery and authenticated Google return with Liam.
- Stop on #19. Reconcile src/client/ui.tsx and src/client/screens/entry.tsx with main before retrying. Preserve account access, Notice and existing field behavior.
- #19 targets main now. Local rebase aborted, remote head unchanged at d43f8bf. No checks or production playtest yet.
- #5 merged as b443b1f. All #6–10 tips reached main through #16. GitHub still lists the stacked PRs as open.
- Mystery production schema already has 0003 seat recovery, 0004 enabled vote trigger and 0005 selfie support. No SQL writes. Skip #1's 0002. Main has separate spend guards.
- Use https://playwhodini.vercel.app for new games. Old origin remains available for existing seats. After #19 checks and deployment verify paper card, setting JPEG, four players and Messages with a fresh code. Zero live runs used of one approved.
- Keep the original checkout's uncommitted work separate. See previous handoff for detective and #1 review notes.
