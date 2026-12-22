# Local handoff · 2026-12-21
- codex/setting-layout in /private/tmp/whodini-design. Local only. Read FINAL-AUDIT-2026-12-21.md and local main CHANNEL before release.
- Setup shows the setting first, then Linen Paper. Illustrated portraits have subtle candlelight. No accessories. Gallery on 3191, dev game on 3190.
- Profile reads run together. Signed-in latency still needs live measurement.
- Fixed scheduled detective assignment and booking cap, mobile network and storage recovery, polling, API size limits and test checkout guards.
- Run 0011_event_cap then 0012_party_detective before deploying the adapter. Only tested on disposable local PostgreSQL. No hosted changes.
- 434 tests, typecheck, lint, build, bundle check, 15 stories and eight-seat local walkthrough passed.
- Next with approval, reconcile release branch and verify a scheduled signed-in party on staging. No Stripe work, paid generation, merge or deployment authorized.
- Added earlier scene and envelope refinements and archived design studies. All checks repeated before feature branch push.
