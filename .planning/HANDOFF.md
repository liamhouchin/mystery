# Handoff
2026-12-21 Codex
- codex/party-flow stacks on #7, #6 and #5. No merge approved. #7 includes scene source from #4. Coordinate before integrating.
- Apply 0003 and 0004 before deployment. Local disposable PostgreSQL verified both lock orderings for a vote racing a reveal.
- B includes missing vote confirmation, idempotent same-choice retry, closed ballot guard and page-scoped offline recovery. Chrome mobile emulation verified note retention and dropped vote retry.
- Optional Notes uses sessionStorage per game and seat. Short rules and nonblocking cues. No cinematic opening. No gameplay dependency.
- C partial. Structured evidence references with legacy reveal support, clock and simultaneous location checks. Prompt asks for fair suspicion and harmless observations. No semantic proof or travel checks.
- #8 HTTP 400 reproduced. Nested citation schema exceeded provider grammar limit. Wire citations now use tagged strings, validated as structured data in the app.
- Two live requests used. Second produced a complete four-player manor story. Fixed false positive on a verified absence and replayed that response offline through briefs and reveal. Ask before more paid tests.
- Local preview 3125 is a snapshot with live generation and in-memory games. 3124 is UI-only.
- D includes create tap guard. Draft recovery, browser Back and refusal wording outstanding. #1 needs generation race fix. Blender parked per Liam.
- codex/case-difficulty stacks on #8. Preview 3125 updated. Verified ZSDGBD casing and all difficulty selections on mobile Chrome emulation. Mocks in .planning/design/storybook-noir.
- 110 tests pass, including 270 fixture combinations. Saved live story replayed under Classic. No new paid calls. Illustrated cast, manor trim and train silhouettes enabled on 3124 and 3125, checked in Chrome. Local changes only. Playtest family difficulty before shipping.
- codex/selfie-portraits on case-difficulty. Local preview 3125 verified photo preview, save, joined access and removal. 112 tests, lint, types, build and disposable PostgreSQL passed. Apply 0005 before deployment. Test native camera on phones.
- Safety stack includes #11 patch. Run supabase/daily-cleanup.sql once with pg_cron. Hosted scheduling unverified. Set CREATOR_HMAC_SECRET or use server-key fallback.
