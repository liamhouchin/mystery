# Whodini (working name)

The product name is set in `src/lib/brand.ts` only. Internal identifiers are neutral, so renaming means editing that one file.

A murder mystery written for a group of 4 to 8 friends and the house they are in, played on their phones for one evening.

The plan is `.planning/SPEC.md`. Older plans for the earlier "Whodunit" version are in `.planning/archive/` and no longer apply.

## Status

Steps 1 to 3 are built: the mystery engine (`src/lib/engine/`), the game backend (`src/server/`, routes in `src/app/api/games/`) and the screens (`src/client/`, pages in `src/app/`). The database tables are in `supabase/migrations/`. Next: deploy and play a real game (spec section 9, step 4).

## Working on it

```bash
npm install
cp .env.local.example .env.local   # add ANTHROPIC_API_KEY
npm test                           # engine and backend tests
npm run dev                        # play locally; without Supabase settings, games live in memory
npm run gen:sample -- --guests 4,6,8 --rooms 4 --count 2
```

`gen:sample` writes readable mysteries to `samples/<time>/`, solution last, with a `summary.md` of pass rate, attempts, tokens and cost. Set `PRICE_INPUT_PER_MTOK` and `PRICE_OUTPUT_PER_MTOK` to see cost.

## Environment

| Variable | Needed for |
|---|---|
| `ANTHROPIC_API_KEY` | Writing mysteries |
| `MYSTERY_MODEL`, `MYSTERY_EFFORT` | Optional. Default `claude-sonnet-5-5`, thinking `off` |
| `SUPABASE_URL`, `SUPABASE_SECRET_KEY` | Storing games. Without them, `npm run dev` keeps games in memory |
| `NEXT_PUBLIC_APP_URL` | Step 2 onward |
