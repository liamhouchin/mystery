# Next plan: ready-made stories, accounts, passes

2026-12-21, Claude, from Liam's notes the same day. The game itself stays as it is.
This plan adds what is needed to charge for it. Where it disagrees with SPEC.md or
SPRINT-PRD.txt, this file wins.

The audit is done: `.planning/AUDIT-2026-12-21.md`. What we store is in
`.planning/DATA-MAP.md`. The fixes are under "From the audit" below.

## Direction
1. **Keep it lean.** Pick the simplest thing that works. No new vendors, no abstractions
   for features we don't have. The game must stay fast on an ordinary phone.
2. **Two kinds of story.** *Ready-made*: written in advance, checked by a person, starts
   instantly, no AI call. *Written for you*: today's generated story.
3. **One paid product.** $10 for 7 days, one-time payment, no auto-renew. Only hosts pay.
   More tiers may come later. Don't build for them now.
4. **Accounts are optional for guests.** Scan the QR code, sign in or continue as a guest.
   Signing in saves your past games, like Partyful. A guest can always play in full.
5. **Admin and free access.** Liam gets unlimited games, and can give a free pass to anyone.
6. **Look:** warm, cozy, hand-made. Not glossy, not AI-looking. Selfies stay.

## Order of work
Small PRs. No merge without Liam's OK. Write the failing test first for bug fixes.

### 0. Save your work
Commit `codex/selfie-portraits`, push it and open its draft PR. Six branches are now
stacked and unmerged (#5, #6, #7, #8, #9, selfies). Claude reviews that stack as part of
the audit. Tasks 2 to 4 branch from its tip. Add no unrelated features to it.

### 1. Spend guards: `codex/spend-guards`, from `origin/main`
Both faults are in the code that is live now. Claude reproduced them against the
in-memory store on your branch; `main` has the same logic.
- **The game limits can be bypassed.** `createGame` counts games, then inserts later. 200
  simultaneous requests from one address all passed a limit of 5. Make the check and the
  insert one atomic step in Postgres. Test it against a real local database.
- **Free access to a paid model call.** `settingId: "custom"` calls the model before the
  game is saved, so calls aren't limited. No screen offers it any more. Reject "custom" in
  `createGame`. Old custom games must still load.
- **Lost attempts restart forever.** `generate` caps attempts only when one reports back.
  12 lost attempts made 12 model calls on a limit of 3. Refuse a takeover past
  `MAX_ATTEMPTS_PER_RUN` and return the game to the lobby as failed.

Keep it small enough to merge alone, then bring it into the stack.

### 2. Ready-made stories: `codex/ready-made-stories`
**Format.** One JSON file per story and group size in `src/content/stories/`, loaded only
on the server. It is the existing `Mystery` shape with seat tokens (`{{p1}}` to `{{p8}}`)
in place of player names, plus an id, title, one-line teaser, setting, mood, difficulty
and a fixed victim. Always 4 rooms. A different group size needs its own file because the
clues per player change.

**Casting.** On Start, the chosen detective takes the detective seat. Shuffle everyone
else into the other seats with `randomInt`. That is what makes the murderer random. Set
`murdererGuestId` from the seat. Then replace the tokens in every string and go straight
from `lobby` to `briefs` in one versioned update, skipping `generating`.
- Replace with a function, not a replacement string, so a name containing `$&` is safe.
- Victims need a title or a rare first name, because a player can't share it.
- No he, she, his or her for a player. Any player can land in any seat.
- The result must pass `validateMystery`. Test every file at its size with awkward names:
  two words, initials, all lowercase, accents.
- No story file may reach the client bundle. Test the build output.

**Setup screen.** After the location, show the ready-made stories ("Starts right away")
and "Write one for us" ("Takes a minute or two"). A ready-made story asks only for the
host's name and minutes per round. The victim, tone, difficulty and rounds are set.

**Content.** Target: 3 stories for each of the 6 locations at 5 group sizes, so 90 files.
Extend `gen:sample` to write them with placeholder names and swap in tokens. At the
measured 15 to 33 cents each, the full set costs about $14 to $30.
**Build and test with the fixture first. Then ask Liam before any paid run.** The first
paid batch is one manor story at all 5 sizes. Liam reads and plays it before the rest.

### 3. Accounts: `codex/accounts`, migration 0006
Supabase Auth with Google and an emailed 6-digit code. Not a magic link: on a phone it
can open in a different browser and lose the seat.
- Do auth on the server with HttpOnly cookies. Don't add Supabase code or keys to the
  game page. The seat token still decides who you are inside a game. An account is only
  linked to a seat, and never grants access to one.
- **Join screen:** first name and Join stay first. Below them, "Sign in to save your
  games". Offer it again at the reveal, when people have a reason to want it.
- **Past games:** a simple list. Game rows are deleted after 7 days, so write a small
  summary row at the reveal for each signed-in seat. Signing in later, while the game
  still exists, writes it then. Never copy selfies, secrets or story text.
- Let people delete their account and history.

### 4. Passes and admin: `codex/passes-admin`, migration 0007
- One server function answers "may this person host this kind of game?" Admin or an
  active pass: yes. Everything else calls it.
- `role` lives in `profiles` and is changed only by SQL or an admin action. Never store
  it in Supabase `user_metadata`, which users can edit themselves.
- A free pass is a `passes` row with source `comp`. No separate system.
- Cap written stories at 3 a day per pass, counted atomically. Ready-made games are
  unlimited. Worst case is 21 stories a week, about $7 at 33 cents.
- Apply the global daily limit to written stories only, not to every lobby.
- `/admin`, one plain page: find a person by email, give or remove a pass, today's games
  and AI cost, and a switch that pauses written stories. It must never show the murderer
  or story of a game in progress: Liam plays too.
- Until Stripe is live, put enforcement behind an env flag, off by default.

### 5. Stripe: do not start
Waits for the audit fixes, rotated keys and Liam's Stripe account.

## Tables
Row-level security on for every table, with no policies, as now. Only the server reads or writes.

| Table | Columns |
|---|---|
| `profiles` | id (the auth user), display_name, role (`player` or `admin`), created_at |
| `passes` | id, profile_id, source (`stripe` or `comp`), starts_at, ends_at (null = never), stripe_session_id (unique), granted_by, note, revoked_at, created_at |
| `game_results` | id, profile_id, game_id (plain id, no foreign key), played_at, title, setting_name, story_id, my_role, culprit, caught, was_right, players (first names) |
| `guests` | add profile_id, nullable, set null when the account is deleted |
| `games` | add story_id, nullable, and host_profile_id, nullable |

Unique on `game_results (profile_id, game_id)`, so a retry can't save a game twice. Read
email from Supabase Auth. Don't copy it.

## From the audit
Codes such as S4 refer to the audit file.

**Merge order.** #5 first and alone: it closes the known holes in the live site. Then
spend guards. Then #6, #7, #8, #9 and selfies, running migrations 0003 to 0005 first.
Every merge needs Liam's OK.

**Codex, `codex/audit-safety`, after task 1:** S4 daily delete, S5 HMAC, S7 self-hosted
fonts then headers, S9 logs, S10 cookies, P2 and P3 clean-up. S6 and P1 come later, as
their own PRs. P1 must land before advertising.

**Claude, game screens, once Liam approves:** G1 to G7, U1 to U6, D1 and D3, matched
selfies. G1 needs a server change so the answer stays on the detective's phone until
"Show everyone".

Until those land, Codex should not restructure the brief, room, voting, reveal, lobby or
join screens, or `prompt.ts`. Small additions for tasks 2 and 3 are fine.

## Dropped or replaced
- The separate 2-room practice round. A ready-made story teaches the game better.
- Automatic refunds for a failed story. With a weekly pass, offer "try again" or a
  ready-made story straight away, and refund by hand if asked. (Suggested; Liam to confirm.)

## Liam decides
Build the suggested answer unless Liam says otherwise.
1. What is free? Suggested: one full ready-made game per account. The rest needs a pass.
2. Written-story cap per pass? Suggested: 3 a day.
3. No auto-refund, as above? Suggested: yes.
4. Final wording for all new screen text.

## Later, not now
AI-made character from a selfie as a paid extra, new character art, more tiers,
single-player mode.

## Done when
`npm test`, `npm run typecheck`, `npm run lint` and `npm run build` pass. Each migration
has run on a non-production database. PRs list what wasn't tested. TASKS.md and HANDOFF.md
are updated.
