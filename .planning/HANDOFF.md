# Handoff
2026-12-21 Codex
- codex/game-ui stacks on #6 (seat recovery), which stacks on #5 (Next). No merges approved. Apply migration 0003 before deployment.
- Includes the src changes from #4 at c49f7b1 with UI refinements. Coordinate with Claude before integrating to avoid duplicating those changes. Old ski lodge games retain their static backdrop.
- Liam parked Blender. Detective remains separate at dbf087e and wardrobe at 46b9ec3.
- B 2.1 and parts of D implemented. Covered clue recall and vote review, detective exhibit history, full explanation, replay link, wait copy, scroll reset, action errors, talk prompts only at brief.
- Next tackle B 2.2–2.3 (missing votes, races, offline), then C including prompts and validation. No paid calls here. Ask before exceeding six.
- D still needs refusal and vote errors, draft recovery and Back, duplicate submit protection and a full copy pass.
- #1 needs attempt/version handling and migration 0002. Security and map proposals on wardrobe branch.
- 84 tests, typecheck, lint, build and dev passed. Chrome desktop and mobile emulation with local four-seat lobby and simulated later views. Verified zero open notes after room move.
- Real phones, hosted Supabase, paid story replay and Safari portrait filter still untested. Review with Liam.
