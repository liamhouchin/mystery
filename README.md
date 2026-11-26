# Dreadful

A murder mystery written for a group of 4 to 8 friends and the house they are in, played on their phones for one evening.

The plan is `.planning/DREADFUL-SPEC.md`. Older plans for the earlier "Whodunit" version are in `.planning/archive/` and no longer apply.

## Status

Step 1 of the build, the mystery engine, is in `src/lib/engine/`. The backend and game screens come next (spec section 9).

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
| `MYSTERY_MODEL` | Optional. Defaults to `claude-sonnet-5-5` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Step 2 onward |
| `NEXT_PUBLIC_APP_URL` | Step 2 onward |
