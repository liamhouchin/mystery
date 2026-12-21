# What we store

2026-12-21. "Now" is the newest branch, not all live yet. "Next" is NEXT-PLAN.md.

## Now

| Data | Where | Who can see it | Kept |
|---|---|---|---|
| Player first name | `guests` | Anyone with the game code | 7 days* |
| Selfie, if taken | `guests` | Players in that game | 7 days*, or until removed |
| Victim's name, connection, setting, choices | `games.config` | Players. Victim's name and setting: anyone with the code | 7 days* |
| The full story and murderer | `games.mystery` | Server only. Each phone gets its own part | 7 days* |
| Story attempts, errors, token counts | `games.gen` | Server only | 7 days* |
| Votes | `votes` | Detective after reveal, individuals see their result | 7 days* |
| Seat key (scrambled), last seen time | `guests` | Server only | 7 days* |
| Requests to rejoin, replaced seats | `rejoin_requests`, `seat_exits` | Server; approvers see the request | 7 days* |
| Scrambled network address of the host | `games.creator_key` | Server only | 7 days*. Server-keyed HMAC on audit-safety |
| Private notes | The player's own browser tab | That player | Until the tab closes |

\* With daily-cleanup.sql installed, deletion runs daily at 03:17 UTC, up to one day after expiry. Lobby creation also cleans up.

**Sent outside:** Anthropic gets player first names, the victim and the setting for written
stories. It never gets selfies. On audit-safety, provider errors and validation details stay out of runtime logs and fonts are served locally.

**Before accounts** no email, phone, location, contacts or payment details.

## Next

```mermaid
erDiagram
  profiles ||--o{ passes : has
  profiles ||--o{ game_results : "past games"
  profiles |o--o{ guests : "may link to"
  games ||--|{ guests : seats
  games ||--o{ votes : collects
  guests ||--o| votes : casts
  games ||--o{ rejoin_requests : has
  games ||--o{ seat_exits : has

  profiles { uuid id PK
    text display_name
    text role "player or admin" }
  passes { uuid id PK
    uuid profile_id FK
    text source "stripe or comp"
    timestamptz ends_at "empty = never" }
  game_results { uuid id PK
    uuid profile_id FK
    text title
    text my_role
    bool caught
    text players "first names" }
  games { uuid id PK
    text code
    text stage
    jsonb config
    jsonb mystery }
  guests { uuid id PK
    uuid game_id FK
    uuid profile_id FK "optional"
    text name
    text selfie }
  votes { uuid game_id FK
    uuid guest_id FK
    uuid suspect_guest_id FK }
```

- **Email** is new. Supabase Auth holds it, only for people who sign in.
- **Past games** outlive the 7 days, so they hold a short summary, including other players'
  first names. No photos or secrets. The privacy policy must say so.
- **Card details** never reach us. Stripe holds them; we store its payment reference.
- **Delete my account** removes the profile and past games. Payment records may have to stay
  for tax.

## Three kinds of person
1. **Guest:** scans, types a name, plays. Leaves nothing behind after 7 days.
2. **Signed-in player:** the same, plus a list of past games.
3. **Host with a pass:** starts games. Liam's admin role and free passes skip payment.

## Accounts branch
0006 adds one signed-in profile per seat, at most once per game. The account ID never grants a seat. Auth holds email. The server sets HttpOnly cookies for the Auth access token (session lifetime), email code destination, OAuth verifier and return game (ten minutes). Browser storage also holds seat and pending tokens, separately from account sign-in. Local storage can outlast the seven-day cookie but an expired game cannot be recovered.

Reveal or a later authenticated seat link records the title, setting, story ID, time, role, culprit first name, first names and verdict only. Account deletion removes personal history and unlinks game rows. Other players' summaries can retain a first name. The game story ID is derived from config.

## Passes branch
0007 stores complimentary grant, expiry, revocation and granting profile, the profile's free redemption timestamp and the game's start and pass ID. No payments. Account deletion cascades through complimentary passes and nulls the references from games. Admin access comes from profiles.role only. Admin sees aggregate starts and approximate costs by UTC start date, plus exact email lookup and access status. No investigation details.
