# Dreadful: build spec, v1

Written 25 November 2026. This replaces every earlier plan in `.planning/` and the "Whodunit" README. Where an older document disagrees with this one, this one wins.

## 1. What we are building

Dreadful is a web app that writes a one-off murder mystery for a group of 4 to 8 friends in the same house and runs it on their phones for one evening. One person sets it up in about five minutes. Everyone joins by scanning a QR code. Each guest gets a character, a secret and one short clue per room. One guest is the detective, who leads the group from room to room. One guest is the murderer, who knows everything and may lie. At the end everyone seals an accusation on their phone and the detective reads the truth aloud.

The phone is a prop, not the game. A guest reads one short thing per room and puts the phone down.

Two references sit beside this file:

- `reference/flow-prototype.html`: a clickable run of the whole flow with one canned mystery. It is the reference for screens, order and copy tone. Its styling is the OLD look; ignore its colours and fonts.
- `reference/style-case-file.dc.html`: one guest screen in the NEW look. It is the reference for styling (section 7).

## 2. Locked decisions

1. Group size is 4 to 8 guests, the host included.
2. The host sets the game up, then plays as an ordinary guest. The host never sees the story, the murderer or the solution before the reveal. There is no admin view.
3. Guests join by QR code or link into a lobby and type their own first name. No accounts, no phone numbers, no SMS, no email.
4. The detective is chosen by the group in the lobby, each game. It can be anyone, including the host. The detective is innocent, has no secret and no clues, and leads the evening.
5. The murderer is picked at random from every guest except the detective. Nobody can opt out.
6. Guests keep their real first name and get a fictional surname.
7. The victim is never a guest. The host names the victim.
8. The night is a sequence of rooms: 4 by default, adjustable from 3 to 5. Minutes per room is 10 by default (8, 10 or 15). The timer is a guide; the detective decides when to move.
9. Each ordinary guest gets exactly one clue per room. The murderer gets one tip per room instead. Smaller groups get extra public evidence each room, read out by the detective, so every room has at least four pieces of evidence in play (4.3).
10. After the last room everyone, the detective included, seals one accusation. It cannot be changed.
11. The murderer is caught when strictly more than half of the non-murderer guests name them. A missing answer counts as wrong. The murderer's own answer is not counted.
12. Once the mystery is written the guest list is fixed. No late joiners.
13. Setting: one of six ready-made places (country manor, New York penthouse, ocean liner, Highland castle, Hollywood mansion, night train), or one the host describes in a sentence, for which a short model call draws the rooms. The real house is a later option.
14. Free and without accounts in v1.

## 3. The flow

Game stages, in order. The server holds the stage; phones only display it.

| Stage | What happens | Who moves it on |
|---|---|---|
| `lobby` | Guests join. Host picks the detective the group named. | Host: "Summon the mystery" (needs 4 to 8 guests and a detective) |
| `generating` | The mystery is written. Every phone shows a waiting screen. | Server, on success. On failure, back to `lobby` with a plain error. |
| `briefs` | Each guest reads their character. Detective reads the rules aloud. | Detective: "Begin" |
| `room` (index 0..n-1) | One clue each. Detective reads, asks, interrupts. | Detective: "Move the guests on"; after the last room, "Call for accusations" |
| `voting` | Everyone seals an answer. | Detective: "Read the truth" (enabled once the detective has sealed) |
| `reveal` | Detective reads the solution. Everyone sees the verdict. | End |

The host may also advance any stage the detective can, through a small secondary control, in case the detective's phone dies. Advancing shows no spoilers, so this is safe.

Setup happens on the host's phone before the game exists: victim name, who the victim was to the group, mood (dry and serious, light comedy, unsettling), setting, number of rooms, minutes per room, and the host's own first name. Submitting creates the game and puts the host in the lobby.

### What each phone shows

| Stage | Ordinary guest | Murderer | Detective |
|---|---|---|---|
| lobby | "You are expected." Guest list. Host also sees the QR code, join code, and detective picker. | same as guest | same as guest, plus "you have been named detective" |
| generating | Waiting screen with rotating atmospheric lines | same | same |
| briefs | Name, one-line role, secret, the three house rules, plan of the house | Name, role, what they did, cover story, what may be found, how to carry it, plan | "You did not do it." Task, the three rules to read aloud, Begin button |
| room k | Room name, the clue for room k, plan of the house (tap a visited room to see that room's clue), secret under a toggle | Room name, the tip for room k, plan, cover story under a toggle | Room name, timer, read-aloud text, 2 to 3 questions, the public evidence to read out, plan under a toggle, advance button |
| voting | Pick one suspect (everyone except yourself and the detective), seal | same; told the answer is not counted | same pick, plus "N of M answers sealed" and the reveal button |
| reveal | Who it was, whether you were right, the verdict | Caught or walked free | Solution to read aloud, how the pieces fit, who named whom, the verdict |

The three house rules, fixed copy, not generated:

1. Say only what you remember. Never invent events.
2. Your secret is yours to keep or to trade.
3. One guest among you may lie. That is their advantage.

## 4. The mystery engine

This is the part that decides whether the product is good. Build and test it before anything else.

### 4.1 Input

```ts
type GenerationInput = {
  victim: { name: string; tie: string };        // tie = who they were to the group
  mood: 'dry_serious' | 'light_comedy' | 'unsettling';
  setting: 'manor' | 'real';   // manor: imagined 1920s house; real: the house they are in, present day
  rooms: { id: string; name: string; feature?: string;
           connections: { to: string; via: string }[] }[];  // in visiting order
  minutesPerRoom: number;
  guests: string[];        // first names, 4 to 8
  detective: string;       // one of guests
  murderer: string;        // one of guests, picked by the server at random, never the detective
};
```

The server picks the murderer, not the model. That makes the choice truly random and checkable.

For the imagined manor, the server supplies a built-in room set for the chosen room count (drawing room, library, kitchen, cellar, and so on, with connections). For the real house, see 4.5.

### 4.2 Output schema

Replace `src/lib/schemas/mystery.ts` with a Zod schema for this shape. Keep using `messages.parse` with `zodOutputFormat`.

```ts
type Mystery = {
  title: string;
  npcs: { name: string; role: string }[];          // 1 to 3, includes at least one servant or witness
  timeline: { id: number; time: string; roomId: string;
              event: string; present: string[] }[]; // built first, backwards from the murder
  solution: {
    murderer: string; motive: string; method: string; weapon: string;
    time: string; roomId: string;
    readAloud: string;          // at most 80 words, for the detective to read
    howItFits: string[];        // 3 to 6 short lines tying clues to the truth
  };
  characters: {
    guest: string;              // first name, exactly as given
    surname: string;            // fictional
    kind: 'guest' | 'murderer' | 'detective';
    roleLine: string;           // one sentence: who they are to the victim
    personality: string;        // one sentence and a habit to play
    secret: string | null;      // null for the detective
    evening: string;            // guests: what they did tonight, as they tell it; "" otherwise
    talkAbout: string[];        // 2 or 3 things to bring up; [] for the detective
    ask: { guest: string; question: string };  // a pointed question for another guest; empty for the detective
    clues: { roomId: string; text: string; timelineRef: number;
             implicatesMurderer: boolean; physical: boolean }[];  // guests only, one per room
    murderer: { whatYouDid: string; coverStory: string;
                tips: { roomId: string; text: string }[] } | null; // murderer only, one tip per room
  }[];
  detective: { rooms: { roomId: string; readAloud: string;
                        questions: string[];         // 2 or 3
                        publicEvidence: { text: string; timelineRef: number;
                                          implicatesMurderer: boolean }[]  // count fixed by group size, see 4.3
                      }[] };
  redHerrings: string[];
};
```

### 4.3 Prompt rules

Rewrite `src/lib/prompt/build-prompt.ts` around these rules.

- Build the timeline first, backwards from the murder. Every clue is something a guest saw, heard or found in a timeline entry they were present for. Nothing is invented outside the timeline.
- Use the given rooms and their connections. The route the murderer took must be possible through those connections, and at least one clue should turn on a connection (a door, a stair, a key).
- A clue is one or two sentences, at most 40 words, written to the guest as a memory ("At 9:20 you saw..."). The clue for a room should concern that room where it reasonably can.
- Honest guests never contradict each other. The murderer's cover story is contradicted by clues held by at least two different guests (or by both ordinary guests when there are only two).
- No single guest can solve it alone.
- At least one clue is physical evidence.
- Every guest has a secret that gives them a plausible motive or something to hide. Secrets are embarrassing, not cruel, and never touch on the real person.
- Public evidence is a discovery or a line from an NPC that the detective reads out when the talk slows. Each piece is real evidence tied to a timeline entry, never filler. The server fixes how many each room has. With `c` clue-holding guests (guests minus two), every room after the first has `max(1, 4 - c)` pieces and the first room has `max(0, 4 - c)`. So a 4-guest game has two per room, a 5-guest game has one per room, and a 6-guest game has one from the second room on. This keeps at least four pieces of evidence in play in every room whatever the group size.
- In a 4-guest game at least one public piece must point at the murderer, because only two guests hold clues.
- Murderer tips are practical: what will come up in this room and how to answer it. The murderer may lie about themselves but never invents events for other guests.
- Copy never uses the words "murderer" or "killer" in clues, read-aloud text or interruptions. Say "the one responsible" or leave it unsaid.
- Mood changes the voice, not the structure. Light comedy still has a real solution.

### 4.4 Validation and retries

Replace `src/lib/validation/mystery-checks.ts`. The old checks matched names as substrings and failed good mysteries. The new checks are structural only:

1. Every guest appears exactly once in `characters`; names match the input exactly.
2. Exactly one `kind: 'murderer'`, equal to the input murderer and to `solution.murderer`. Exactly one detective, equal to the input.
3. Each ordinary guest has one clue per room, in room order. The murderer has one tip per room. `detective.rooms` has one entry per room, each with exactly the number of `publicEvidence` pieces 4.3 requires.
4. Every `timelineRef` exists, and the guest is listed in that entry's `present`.
5. At least `min(2, ordinaryGuestCount)` different guests hold a clue with `implicatesMurderer: true`.
6. At least one clue has `physical: true`.
7. Word limits hold (clue 40, `readAloud` 80).
8. No banned words (4.3).
9. Every `roomId` exists in the input.

On failure, retry up to 3 times. Each retry sends the previous output and the list of failures back to the model as a correction, not the same prompt again.

Errors shown to anyone must never contain names or story text. Show: "The story would not come together. Try again." Log the detail on the server only.

Record token usage for every generation on the game row, so real cost per game can be read off.

Spend guards: a game is generated once; if a run fails the host may try again, up to 3 runs per game. Creating games is limited to 5 a day per IP address and to `MAX_GAMES_PER_DAY` overall (default 50). A monthly spend limit on the Anthropic account is the backstop.

Model: read from `MYSTERY_MODEL`, defaulting to `claude-sonnet-5-5` (confirmed available, with structured outputs, on 25 November 2026).

Thinking: `MYSTERY_EFFORT`, default `off`. In testing on Sonnet 5.5, the model's own default thought past 20,000 tokens and never wrote the mystery; `low` passed at 4 and 6 guests but ran out of room at 8 and took up to 12 minutes; `off` passed every test, usually after one correction, under a minute per attempt, at 15 to 33 cents a mystery.

Built in step 1: the engine lives in `src/lib/engine/`. `generateMystery(input)` returns the mystery or the failed attempts, with token usage. Failure details are for the server log only; screens show `PUBLIC_FAILURE`.

### 4.5 Real-house setting

v1: the host types a few sentences describing the house. A small first model call turns that into the `rooms` list (names, one feature each, connections). The host sees the list, can rename, reorder, add or remove rooms, and confirms. Only then is the game created.

After v1: the same step accepts a floor plan image or photos instead of text.

### 4.6 Proving the engine

Add `npm run gen:sample -- --guests 6 --rooms 4 --count 10`. It writes each mystery to `samples/` as readable Markdown (solution last), with attempt count and token usage. Phase 1 is done when 10 of 10 pass validation in 2 attempts or fewer on average, at 4, 6 and 8 guests, and Liam has read three and is happy with them.

## 5. Backend

Supabase Postgres, reached only from server routes with the service role key. Row-level security denies everything to the anon role. Phones never talk to Supabase directly.

```sql
games (id uuid pk, code text unique, stage text, room_index int default 0,
       config jsonb, mystery jsonb, gen_usage jsonb,
       host_guest_id uuid, detective_guest_id uuid, murderer_guest_id uuid,
       room_started_at timestamptz, version int default 0, created_at timestamptz)
guests (id uuid pk, game_id uuid, name text, token_hash text, joined_at timestamptz,
        rejoin_token_hash text, rejoin_requested_at timestamptz,
        unique (game_id, lower(name)))
votes  (game_id uuid, guest_id uuid, suspect_guest_id uuid, created_at timestamptz,
        primary key (game_id, guest_id))
```

Join codes are 6 characters from an alphabet without look-alikes (no 0, O, 1, I, L).

A guest's identity is a random token issued on join, stored in the phone's local storage and a cookie, and stored hashed on the server. Every request carries it.

Routes (all under `/api/games`):

| Route | Who | Does |
|---|---|---|
| `POST /` | anyone | Creates the game from setup and the host's name. Returns code and token. |
| `POST /[code]/join` | anyone, in `lobby` | Adds a guest. Rejects a ninth guest or a duplicate name. |
| `POST /[code]/detective` | host, in `lobby` | Sets the detective. |
| `POST /[code]/generate` | host in `lobby`; any guest while `generating` | Runs one attempt at the mystery (about a minute). In the lobby the host starts a run: the server picks the murderer and sets `generating`. While generating, any phone calls again to run the next attempt, so the evening does not stall if the host's phone sleeps. Only one attempt runs at a time; one silent for 5.5 minutes is treated as lost. Success sets `briefs`. Three failed attempts return to `lobby`, and the host may start up to three runs. |
| `GET /[code]` | anyone | Returns only what this phone may see at the current stage (section 3). Without a valid token it returns the guest names and stage only, for the join and rejoin screens. |
| `POST /[code]/advance` | detective or host | Moves to the next stage or room. Sets `room_started_at`. Carries the stage and room the phone is moving on from; if the evening has already moved past them, the call does nothing, so a double tap or a retry can never skip a room. Votes, joins and rejoins in between do not block it. |
| `POST /[code]/vote` | any guest, in `voting` | Seals one answer. A second call is rejected. |
| `POST /[code]/rejoin` | anyone without a valid token | Asks to come back in as a named guest. Returns a pending token that does nothing until approved. |
| `POST /[code]/rejoin/answer` | detective or host | Approves or refuses a request. On approval the pending token becomes the guest's token and the old one stops working. |

Every change bumps `games.version`. Phones poll `GET /[code]` every 3 seconds and re-render when the version changes. No realtime service in v1; eight phones polling is trivial load and one less thing to break.

Each generate request runs one attempt and keeps `maxDuration = 300`. Phones that are not running an attempt poll as usual.

The rule that matters most: `view` is built on the server from the guest's role. The full mystery, the murderer's identity, other guests' secrets and clues, and the solution never leave the server for a phone that should not have them. The solution is sent only at `reveal`. Write tests for this (section 9).

### Staying in the game

A guest must be able to refresh, lock their phone, switch apps, close the tab or lose signal, then come back and carry on exactly where the game is now. This is a requirement, not polish.

- One address per game: `/g/CODE`. The QR code, the join link and every guest's page are that same address.
- The page holds no game state of its own. On every load it reads the guest's token, fetches `view` and draws the current stage. The current room, sealed answers and the reveal all live on the server. The room timer is worked out from `room_started_at` and the server's clock, so it is right after a reload.
- The token is kept in local storage and in a cookie lasting a year; either one restores the other.
- Phones stop polling while the page is hidden. The moment the page is visible again, regains focus or comes back online, it fetches at once.
- If a fetch fails, the page keeps showing the last thing it had, with a small "reconnecting" note, and retries with a growing delay. It never goes blank and never drops the guest back to the landing page.
- Lost token (a different browser, a private window, cleared storage): opening `/g/CODE` with no valid token shows "Which guest are you?" with the guest names. Picking one sends a rejoin request. The detective's and the host's phones show "Laura is asking to come back in" with "Let her in" and "Refuse". On approval the waiting phone lands in the current stage and the old token stops working. If the detective is the one asking, the host approves, and the other way round. Approval exists so nobody can read another guest's secret by tapping their name.
- The detective's and host's screens always carry a small "Let someone back in" control that shows the QR code and join code.
- The detective's phone asks for a screen wake lock during rooms, where the browser allows it.
- Games are kept for 7 days, then deleted.

## 6. Screens

Port the screens from `reference/flow-prototype.html`, minus the prototype bar at the top:

1. Landing: one line on what it is, "Arrange a gathering", and "Join with a code".
2. Setup (host).
3. Lobby, with a real QR code to `/g/CODE` (use the `qrcode` package).
4. Join: type your first name. If the game has already started, pick which guest you are and wait to be let back in.
5. Waiting.
6. Brief (three variants by role).
7. Room (three variants by role).
8. Accusation.
9. Reveal (three variants by role).

Plan of the house: a two-column grid of room boxes in visiting order, the current room marked, visited rooms tappable. Tapping shows the room's feature, where it leads ("to the cellar, by the servants' stair"), and what that guest learned there. Do not attempt true floor-plan geometry in v1.

Mobile first at 390px wide. It must work in mobile Safari and Chrome with no install.

## 7. Look and copy

Direction "Dossier", chosen 29 November after the family playtest. The earlier blackboard and typewriter look read as home-made. Reference: the "New look" page of the design canvas.

| Token | Value | Use |
|---|---|---|
| desk | `#15171c` | Page background |
| surface / raised | `#1d2027` / `#222630` | Inputs, visited rooms |
| line / line-strong | `#343944` / `#434956` | Borders |
| text / muted / faint | `#e9eaec` / `#9aa0ab` / `#6c7280` | Text |
| paper / ink | `#f3f1ec` / `#1b1c20` | The one main sheet per screen |
| red | `#c8283a` | The one action per screen, the sheet's top edge, the current room |
| amber | `#e0a64a` | Evidence the detective reads out, times on dark |
| mark-time / mark-name | `#f6dcb0` / `#f3c9cd` | Highlighter on times and guests' names in a sheet |

- Fraunces for titles and the main sheet's text, IBM Plex Sans for everything else, IBM Plex Mono for small labels.
- Each screen has one paper sheet with a red top edge (the clue, the secret, the read-aloud) and at most one red button.
- Guests' names and times of night are highlighted wherever they appear.
- Blood builds room by room around the edges, behind solid boxes, never over text.
- A guest's screen and the culprit's screen have exactly the same parts in the same places.
- When the evening moves on, every phone shows "Everyone moves to the kitchen" for two seconds.
- Copy is plain and short. Always "guests" or "players", never "users".

## 8. What to do with the existing repo

Keep: the Next.js 14 app, TypeScript, Tailwind, Zod, the Anthropic SDK, the `messages.parse` pattern in `src/app/api/generate/route.ts`, the Railway config.

Replace: `schemas/mystery.ts`, `schemas/setup-form.ts`, `prompt/build-prompt.ts`, `validation/mystery-checks.ts`, every page, the Tailwind theme, the README, the package name (`dreadful`).

Delete: `lib/sms/templates.ts`, `components/FloorPlan.tsx`, the phone and email fields, the "cannot be murderer" option. Move the old `.planning/` files into `.planning/archive/`.

Add: a server-only Supabase client, SQL migrations, the routes in section 5, `qrcode`, Vitest.

Environment variables: `ANTHROPIC_API_KEY`, `MYSTERY_MODEL`, `MYSTERY_EFFORT`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY` (Supabase's newer `sb_secret_` key), `MAX_GAMES_PER_DAY`, `NEXT_PUBLIC_APP_URL`.

## 9. Build order

Do these in order. Stop after each and report.

1. **Engine.** Schema, prompt, validators, retry with feedback, `gen:sample`. Unit tests for every validator. Done when 4.6 passes.
2. **Backend.** Migrations, routes, the `view` builder. Tests proving that at every stage a guest's `view` contains no other guest's secret or clues, no murderer identity and no solution before `reveal`; that only the host and detective can advance; that a vote cannot be changed; that reloading at every stage returns the same view; that a repeated advance from the same stage and room does nothing, and that votes landing just before the detective's tap do not block it; that an approved rejoin replaces the token and the old token is refused.
3. **Screens.** All nine, in the section 7 look, wired to the routes.
4. **Deploy and try it.** Deploy to Vercel. If generation times out there, use the Railway config already in the repo. Run a full game on four real phones. During it, on each phone: refresh, lock and unlock, switch apps and return, turn on airplane mode for a minute, and rejoin from a private window.
5. **Real-house setting** (4.5), text first.

## 10. Not in v1

Payments, accounts, SMS, email, floor plan and photo upload, character portraits, pre-game character chat, late joiners, replays that remember past games, a second-model check that tries to solve the mystery from the clues alone. The last is the first thing to add if sample mysteries turn out too easy or unsolvable.

### Ideas for after v1

- Moving between rooms: when the evening moves on, every phone shows the plan of the house for two or three seconds, with footprints walking from the old room to the new one along the real route (through the connections, such as the back passage or the servants' stair). It doubles as a cue that everyone should look up. In real-house mode it runs on the plan built from the host's photos or floor plan. (Liam, 25 November.)

## 11. Known weak points

The three weak points in the first draft of this spec are now handled: small groups get public evidence (4.3), leaving and returning is covered in "Staying in the game" (section 5), and spend is capped (4.4). What remains:

- In a 4-guest game each clue-holder chooses between only two suspects, so a blind guess is right half the time. The evidence fix does not change that. Undecided: leave it, or have every accusation also name the motive from three choices.
- A guest who leaves the party for good takes their clues with them. v1 does not handle this.
- Cost per game is an estimate of 20 to 70 cents until phase 1 measures it.
