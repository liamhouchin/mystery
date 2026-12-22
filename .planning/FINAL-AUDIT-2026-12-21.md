# Local release review · 2026-12-21

Reviewed codex/setting-layout from d3e3388 and fixed the issues below locally. Three Luna reviewers covered mobile flow, gameplay and persistence. Each proposed issue was checked against the implementation before changing behavior. No paid model calls or production operations.

## Findings and work completed

| Priority | Observed behavior | Change and verification |
| --- | --- | --- |
| High | Scheduled cast lost the detective in PostgreSQL. Memory games kept it. This affected who could advance, vote as a suspect and see the private ending. | Migration 0012 stores the detective at start and keeps an existing lobby selection. Reproduced the failure against 0010 and 0011. The database test now checks assignment, stale start rejection, private reveal, public result, scoring and history deduplication. |
| High | Planned events counted and inserted separately. Two hosts on one network could both take the last slot. | Migration 0011 and the store use one reservation per transaction under a creator-specific lock. In an isolated PostgreSQL instance, 10 of 12 concurrent attempts succeeded against a cap of 10. No new service or index. |
| High | The test payment switch relied solely on the Vercel production marker. | Standalone production also refuses test grants. Explicit previews keep existing test behavior. Validate the checkout UUID. Live payment integration remains off. |
| Medium | Focus, visibility and online events could start overlapping three-second loops. A slow response could schedule another timer after cleanup. | One active loop per mounted game, hidden tabs pause and old timers stop. Fake-clock regression covers repeated wakes and unmount during refresh. |
| Medium | A dropped JSON response could replace the current game with an empty object. The first failed load continued saying it was opening. | Game and party requests now share timeout and error handling. Failed first loads announce reconnection. Ordinary requests time out after 20 seconds. Story writing keeps its longer window. |
| Medium | Blocked cookies could interrupt joining. Unavailable local storage lost pending seat and party tokens. | Guard cookie reads and writes. Keep failed writes in tab memory. If both storage methods are blocked, a reload still needs the original link or seat recovery. |
| Medium | JSON was fully buffered before field validation. The selfie route only checked declared length. Error cache headers differed from successful replies. | Check actual streamed bytes before parsing, cap standard requests at 16 KiB and portrait requests at 140,000 bytes. Shared API errors use no-store. |

## Evidence and boundaries

- 434 tests across 19 files, typecheck, lint and production build passed. The client bundle check found no tested solution markers. All 15 stored story files passed the content validator.
- Simulated gameplay tests cover six settings, 4–8 seats and 3–5 rooms with fixtures. A local eight-seat ready-made game also completed all votes and both reveal stages. Checked the host screen in Chrome at 320 × 640 during briefing, room, accusation and ending. Other players used the local API. No physical phones or live writing were involved.
- The murderer casts a ballot for consistent play. Only the other players count toward a strict majority. Existing tests cover these rules. Keyboard focus for suspects already exists in globals.css. Migration 0009 already adds host_profile_id.
- Ran migrations 0001–0012 in a disposable PostgreSQL instance using local stand-ins for Supabase roles and auth.users. The SQL regression is in supabase/tests/party_start.sql. This does not verify hosted policies, production settings, remote authentication or capacity under real traffic.
- This was a defensive code and functional review. No external penetration test, production load exercise, new dependency scan or live payment test. Production CSP still allows inline scripts for hydration. Review a nonce policy with static rendering and caching before changing it.

## Release order

1. With approval, reconcile this local branch with the release branch. Confirm deployed migration history and test 0011_event_cap.sql then 0012_party_detective.sql in staging. Never rerun the historical release bundle against an existing database.
2. Verify one signed-in planned game with a non-host detective, a returning phone and the TV. Check release settings for account enforcement, test checkout isolation and model spending limits. Use a ready-made story.
3. Apply both migrations before shipping the app. The adapter requires reserve_event. Existing code can run with the new functions. If reverting the app, leave the functions in place. Previously opened games with missing detectives are not backfilled.
4. Check real-device reconnection and profile latency before enabling payments. No Stripe work is included.
