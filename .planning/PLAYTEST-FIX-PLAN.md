# Playtest fix plan (for Codex)

2026-12-21. Source: three full games played by AI agents, one per seat, through the
real screens on a local copy of fce96b9 plus the wardrobe changes. Manor (4 players,
3 rooms), night train (5, 4), castle (4, 5). Also 90 simulated games over all six
maps with 4 to 8 players. Not tested: the live site, Supabase, real phones, room length.

Goal: nobody loses or steals a seat, no screen gives away the murderer, no vote is
lost, and every mystery can be solved from what players were actually told.

## Before you start
- **Base.** PR #5 (Next.js) touches every route and most screens; PR #1 (background
  generation) touches `game.ts`, both stores and `types.ts`. Prefer to start once #5
  has merged. Otherwise stack on `codex/nextjs-upgrade` and say so in the PR.
- **Avoid PR #1's area.** Leave `generate()` alone except where task 1.5 says. Migration
  0002 belongs to PR #1, so use 0003 here.
- PR #4 changes `settings.ts`, `ui.tsx` and `/new`. Keep edits there small.
- **Three PRs, in order:** A seats and lobby, B voting and secrecy, C story quality.
  Then D, small fixes. Merging to `main` deploys, so each merge needs Liam's OK.
- Prompts and validation are normally Claude's. Liam is handing this whole plan to
  Codex, so claim all of it in TASKS.md. Claude reviews.
- For every bug: write the failing test first, then fix it.
- New screen copy below is a suggestion. Liam controls final wording.

## A. Seats and lobby (`codex/seat-recovery`)

**1.1 One request, one phone.** `requestRejoin` stores a single `rejoinTokenHash` per
guest, so a later request replaces an earlier one, and `answerRejoin` approves by
`guestId`. The host sees one banner and lets in whoever asked last.
- Add a `rejoin_requests` table (id, game, guest, token hash, short code, time, status)
  in migration 0003, to both stores. RLS on, no policies, as in 0001.
- Approve or refuse by request id. Show the same short code on the waiting phone and
  the approver's banner. Approving one request closes the others for that guest.
- Make the answer atomic: simultaneous yes and no must give one result, and the loser
  must be told it was already answered.
- Cap open requests per guest so a stranger can't flood the banner.
- Test: real player asks, stranger asks, host approves the real player's code. Only
  the real player gets in, and the stranger never receives a role.

**1.2 Protect a player who is still playing.** Approval swaps the token silently, so a
host can use a second phone to read anyone's secret mid-game.
- Show the seat's current phone "Someone is asking to join as you", with "That's not me",
  which refuses the request.
- Record when a phone was last seen (write at most every 15 seconds; don't bump `version`).
  If the seat was active in the last 30 seconds, approval needs that phone's agreement.
- Tell a replaced phone why it was signed out.
- Limit to accept: a sleeping phone can still be replaced. The notice makes it visible.

**1.3 Always leave a way back.** `approversFor` in `view.ts` has two holes. When host and
detective are different people and both are locked out, nobody can approve. When they
are the same person, any one player can approve, including the murderer.
- Keep host and detective as normal approvers. If neither is available, or the seat is
  the host-detective's, require two different other players.
- "Available" uses last seen, so a dead phone doesn't block the fallback.
- Fix the waiting screen text, which always says "the detective or host". Add Cancel.
- Tests: both lost; host-detective lost; one player's approval alone is not enough.

**1.4 Get back into the lobby.** In the lobby a phone with no token sees only the join
form, its own name returns `name_taken`, and nobody else can start the game.
- Add "Already joined?" to the join screen, using the same request flow. With fewer than
  two other players in the lobby, one approval is enough.

**1.5 Lobby integrity.**
- Host can remove a guest, lobby only, never themselves. Clear them as detective and
  drop their appearance. The removed phone gets a clear message.
- `join` with a token that already holds a seat returns that seat, not a second one.
- Reject a victim whose first name matches a player, in `createGame` and `join`. Today
  `GenerationInputSchema` throws on every attempt and uses up all three runs. Reuse its
  comparison so the rules can't drift.
- `join` checks the stage before inserting, so a guest can land after Start and have no
  character. Lock joining and starting against each other in the database, and test it.
- `setDetective` ignores a failed `updateGame` and still answers OK. Retry as
  `setAppearance` does; return `busy` if it never saves.

## B. Voting and secrecy (`codex/fair-voting`)

**2.1 The murderer's phone must look like everyone else's.**
- `end.tsx:70`: use one ballot line for all. Explain the uncounted vote at the reveal.
- `play.tsx`, `Private`: remove the red "You did it." and "Stick to it." differences.
  Same colours, same structure, similar length. The words may differ when read closely.
- `plan.tsx`: a revisited room prints the clue or murderer's tip in the open, and it stays
  open into later rooms. Cover it like the main card and close it on room change.
- Test: render guest and murderer versions; labels, headings and classes must match.

**2.2 No accidental reveal.** `advance` lets a host leave `voting` with no votes, and the
detective can reveal after only their own.
- With votes missing, return a new `votes_missing` error unless the request confirms it.
  Keep the rule that a detective who isn't host must vote first.
- Screen: name who hasn't voted, then ask to confirm. This keeps the dead-phone escape.
- Reject a vote that lands after the reveal, including one racing it.
- Test: a raw `/advance` with 0 votes stays in `voting`.

**2.3 Offline actions.** `api.ts` says "Trying again" for every failure, but only polling
retries.
- Hold an unsent vote, show "Not sent yet", and send it on reconnect. Treat `sealed` as
  success only if the sealed name matches.
- Don't auto-resend room moves or approvals. Say "Not sent. Tap again."
- Clear the message once the connection is back.

## C. Story quality (`codex/story-checks`)

All three games had the first four faults below.

**3.1 The reveal may only cite evidence players received.** `howItFits` is free text, and
only its line count is checked. Change each line to text plus references to real clues
(guest and room) or public evidence (room and index). Reject references that don't
exist, and send the model the actual clue text when correcting. References prove a clue
exists, not that the sentence describes it, so 3.6 must check that too. Saved games hold
plain strings; keep them working.

**3.2 Times must agree.** Use one time format in the timeline and check:
- nobody is in two rooms at the same time, or moves faster than the connections allow;
- a time written in a clue or exhibit matches its timeline entry;
- the solution's time and order match the timeline;
- the body is not found before the murder.
Evenings and cover stories are prose and can't be fully checked this way. Ask for
timeline references behind them, and cover the rest in 3.6.

**3.3 Spread the suspicion.** The current cap trusts the model's own
`implicatesMurderer` flag. Also record which guest each clue, exhibit, question and
`ask` points at. Room 1 must not point at the murderer more than at another suspect.
Every innocent needs an unexplained gap near the murder; no two may fully clear each other.

**3.4 Tell everyone the basics.** Add a short public opening: who died, where, when they
were found, and the apparent cause. Show it on every phone in the brief. List NPCs with
their roles, already generated in `npcs` but never shown. Nothing here may reveal who did it.

**3.5 Give the murderer something to share.** Each room, give them one true, harmless
observation in the same format as a clue, with coaching kept separate. Coaching must
not quote another guest's private clue or name a fact not yet public. In the train
game a tip told the murderer to mention the poison before anyone knew of it.

**3.6 Measure it.** Extend `gen:sample` with a report on faults 3.1 to 3.5, and read the
stories too. Generation costs real money: about 15 to 33 cents each by the spec.
Run six (4, 6 and 8 players, twice). **Ask Liam before running more.** Report first-try
pass rate, attempts and cost against today's version; stricter checks may cause retries.
Keep existing word limits and stay under the output cap at 8 players.

## D. Small fixes (`codex/playtest-polish`)
- Show guests their clues on the voting screen, covered until tapped.
- Let the detective reread earlier exhibits.
- Show every guest the full explanation at the reveal, and add a way to play again.
- Tell a refused player they were refused.
- Vary "Talk about" and "Ask someone" by room, or show them only in the brief.
- Say what guests are waiting for in the lobby and brief.
- Show `actionError` on guest room screens.
- Early or late votes return "A gathering needs four to eight guests..."; correct it.
- Scroll to the top when a new room opens.
- Wording: "the compartment 7", and "The house" on a train or ship.
- Keep setup details after a reload; Back should return to the previous step.
- Double-tapping Create makes two games; double-tapping Accuse shows a false error.

## Already solid: don't regress
No secrets, future clues or solution leaked in normal play. Double and replayed advances
never skipped a room. One vote per player. Eight-seat limit. Timer, room and role
survived reloads and approved rejoins. Every room on every map is reachable.

## Done when
- Each fix has a test that failed before it. `npm test`, `typecheck` and `build` pass,
  and `npm run dev` starts.
- Migration 0003 has been run on a non-production database, and the join/start and
  reveal/vote races tested there. The in-memory store can't prove those.
- The manor, train and castle games are replayed, including a real vote in the castle.
  The castle's vote never happened: an agent triggered the reveal first.
- PR descriptions list anything untested. HANDOFF.md and TASKS.md are updated.

## Liam decides
Build the suggested answer unless Liam says otherwise.
1. Two players to approve when host and detective can't? Suggested: yes.
2. May the host reveal with votes missing? Suggested: yes, after a warning with names.
3. Final wording for all new screen text.
