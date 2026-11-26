# Requirements

## Group Setup

- **REQ-01**: Player count limited to 4–8 (hard limit enforced in UI)
- **REQ-02**: Per-player input: first name + phone number (required); email optional
- **REQ-03**: Organiser flag — "I'm setting this up but want to play too" — organiser participates as full player; UI shows nothing special to organiser during game
- **REQ-04**: Per-player "Cannot be murderer" exclusion checkbox
- **REQ-05**: Optional detective role assignment — one player who only investigates, never defends; not default

## Location & Setting

- **REQ-06**: Template mode (free tier) — choose from preset scenarios; app provides floor plan
- **REQ-07**: Custom mode — upload floor plan image or PDF (paid)
- **REQ-08**: Custom mode — short video walkthrough; AI extracts room names and layout (paid)
- **REQ-09**: Custom mode — type room names or describe house in text (paid)
- **REQ-10**: Tone selection: Dry/Serious | Light Comedy | Spooky | Family-Friendly
- **REQ-11**: Play style: Act as yourselves | Dress up in character
- **REQ-12**: Content restriction checkboxes
- **REQ-13**: Family mode — victim "disappears" not dies; mystery is theft or prank; lighter tone throughout

## Victim

- **REQ-14**: Victim is always an NPC (never a player); user sets victim name
- **REQ-15**: User sets victim one-line description + connection to group

## Game Settings

- **REQ-16**: Target duration selector: 45 / 60 / 90 min; app divides time across rooms accordingly
- **REQ-17**: Difficulty: Easy (3 clues, 0 red herrings, obvious alibi gap) | Medium (4 clues, 1 red herring, alibi gap requires cross-referencing 2 players) | Hard (4 clues, 2 red herrings, alibi seems solid until late-game revelation)

## AI Generation

- **REQ-18**: Single Anthropic API call (claude-sonnet-4-20250514) returns complete JSON mystery; never chain multiple calls
- **REQ-19**: JSON schema includes: crime_timeline, drip_schedule, characters[], host_script (see PROJECT.md AI Prompt Schema)
- **REQ-20**: Crime timeline built backwards — murder first, then sequence of events derived from it; all NPCs named and described
- **REQ-21**: Character briefs derived from master timeline (not independently invented); every character's `what_you_know` extracted from timeline only
- **REQ-22**: Drip schedule maps each room to per-player clue revelation
- **REQ-23**: Validation — murderer not in exclusion list
- **REQ-24**: Validation — at least 2 players' clues reference murderer's movements
- **REQ-25**: Validation — at least 1 clue references a physical clue at crime scene
- **REQ-26**: Validation — no single player can solve the mystery alone
- **REQ-27**: Validation — every NPC named and described in every player's brief
- **REQ-28**: Validation — no timeline contradictions between character accounts
- **REQ-29**: On validation failure: regenerate up to 3 times; surface error to user if all attempts fail
- **REQ-30**: Successfully validated mystery stored in Supabase

## Delivery

- **REQ-31**: Organiser presses "Launch" → simultaneous initial SMS to all players via Twilio
- **REQ-32**: Initial SMS (non-murderer): character name + one-liner + secret + first room clue + floor plan link
- **REQ-33**: Initial SMS (murderer): full brief — method, escape route, `what_to_say` list, behavioural note; murderer receives no further drip SMSes
- **REQ-34**: Organiser dashboard: room countdown timer + "Move to next room" button + player ready-status grid
- **REQ-35**: "Move to next room" trigger: sends drip SMS to each non-murderer player with their room-N clue
- **REQ-36**: Drip SMS format: "[Character] — moving to [Room]. Here's something you remember: [clue]"
- **REQ-37**: Room transition requires organiser confirmation; timer prompt is advisory, never auto-advances
- **REQ-38**: After final room (players vote): ANSWER email sent to organiser only via Resend; ANSWER never shown in UI
- **REQ-39**: ANSWER email contains: murderer, method, key clues, red herrings, all character secrets

## Character Q&A Chat (Premium)

- **REQ-40**: Each player gets a mobile web link (no app download required) after initial SMS
- **REQ-41**: Pre-game AI chat — player asks about their character; AI responds strictly within brief facts (no hallucination)
- **REQ-42**: Murderer gets additional coaching prompts ("What should I say if asked about X?")
- **REQ-43**: Character portrait generated via DALL-E 3 or Replicate for each player (Premium)

## Monetisation

- **REQ-44**: Free tier: up to 4 players, 3 preset templates, email delivery only (no drip-feed), watermarked output
- **REQ-45**: Premium: $9/game via Stripe one-time payment
- **REQ-46**: Premium features: 8 players, 10+ templates, SMS delivery with drip-feed, custom location, AI portraits, pre-game Q&A chat, detective role, host script PDF, difficulty + family mode
- **REQ-47**: Stripe webhook sets premium access on payment success

## UI Flow

- **REQ-48**: Multi-step setup form: Group → Location → Victim → Settings → Generate
- **REQ-49**: Generation loading states with phase labels: "Building the crime timeline..." → "Assigning secrets..." → "Writing character briefs..." → "Scheduling clue delivery..."
- **REQ-50**: Success screen shows "Mystery ready" + "Launch" button; no auto-launch
- **REQ-51**: Organiser dashboard accessible after launch

## Host Script

- **REQ-52**: Host script: room-by-room with read-aloud prompts, evidence list, discussion prompts, move cue; generated from mystery JSON
- **REQ-53**: Host script cheat sheet: murderer, method, key clues, red herrings, all character secrets
