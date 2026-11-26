# Dreadful

A murder mystery written for a group of 4 to 8 friends and the house they are in, played on their phones for one evening.

The plan is `.planning/DREADFUL-SPEC.md`. Older plans for the earlier "Whodunit" version are in `.planning/archive/` and no longer apply.

## Status

Steps 1 and 2 are built: the mystery engine (`src/lib/engine/`) and the game backend (`src/server/`, routes in `src/app/api/games/`). The database tables are in `supabase/migrations/`. The game screens come next (spec section 9).

## Working on it

```bash
npm install
cp .env.local.example .env.local   # add ANTHROPIC_API_KEY
npm test                           # engine unit tests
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
