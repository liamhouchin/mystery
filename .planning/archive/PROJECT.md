# Whodunit — Murder Mystery Party App

## What This Is

A web/mobile app that generates fully custom, AI-powered murder mystery experiences for groups of 4–8 people at a real physical location. The mystery is built around the actual group and actual house — real names, real rooms, real relationships. Clues are drip-fed per player via SMS as the game moves through rooms. Nobody has to perform or memorise a script.

Built from two live playtests at Coillemore House, Kyle of Lochalsh, Scotland (May 2026).

## Core Value

At $9/game, the only product that combines AI-generated personalisation to real people and real rooms + real-time SMS drip-feed delivery + no acting required + organiser plays too.

## Key Product Decisions

| # | Decision | Rationale |
|---|----------|-----------|
| 1 | Build story backwards — timeline first | Guarantees no contradictions between player accounts |
| 2 | Name every person in the house | Avoids "ambiguous guest" awkwardness from playtests |
| 3 | Single Anthropic API call for full JSON mystery | Clue consistency requires whole mystery generated at once |
| 4 | SMS beats email for in-game delivery | Players don't check email mid-party |
| 5 | Drip-feed by room is the core UX differentiator | Biggest engagement improvement from live testing |
| 6 | Murderer gets all info upfront; no drip | They need to dance around it from the start |
| 7 | Organiser must confirm room transitions | Timer is advisory, not auto-advancing |
| 8 | Victim is always an NPC, never a player | Prevents player discomfort; tested and confirmed |
| 9 | Real first names in character titles | Dramatically reduces friction vs character names |
| 10 | Validation loop: regenerate up to 3x | Ensures solvable mystery before SMS sent |

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 + TypeScript + Tailwind + shadcn/ui |
| AI Generation | Anthropic API — claude-sonnet-4-20250514 |
| Character Q&A | Anthropic API streaming |
| SMS | Twilio |
| Email (ANSWER) | Resend |
| PDF | Python + ReportLab (serverless function) |
| Image (portraits) | DALL-E 3 or Replicate |
| Database | Supabase |
| Auth | Supabase Auth or Clerk |
| Payments | Stripe ($9 one-time) |

## Competitor Positioning

Closest competitor: MysteryPartyNow — AI clues, browser-based. Gap: no personalisation, no SMS, no drip-feed.
Biggest white space: No competitor combines real-person personalisation + real-location grounding + real-time SMS delivery.
Price: $9/game vs StoryPop's $50.

## Deferred / Future

- Live AI narrator / hint system
- Cosplay mode (costume descriptions + sourcing links)
- Post-game cinematic recap
- Group photo → character composite image
