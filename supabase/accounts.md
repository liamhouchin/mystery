# Optional accounts

Apply 0006 after migrations 0001 through 0005. Configure SUPABASE_PUBLISHABLE_KEY on the server alongside the existing URL and secret key. Keep all three out of client environment variables.

Enable Google and allow the exact /account/callback URL for each approved origin. Configure the Supabase email sign-in template to show `{{ .Token }}` and set the OTP length to eight. For setup see the [email code guide](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [PKCE guide](https://supabase.com/docs/guides/auth/sessions/pkce-flow).

Sign-in lasts for the Auth access token lifetime. Sign-out clears this browser's account cookie. Your seat remains separate. Test with two accounts on staging before release, including deletion, duplicate link rejection and sign-in after reveal. Run supabase/tests only on a disposable local database.

## Hosting and administration

Apply 0007 after 0006. Pass enforcement defaults off. Keep it off until the ready-made case has been reviewed, accounts work on staging and a verified administrator can grant access. The switch is ENFORCE_PASSES=true on the server. A player without a pass can start one ready-made case per account. A complimentary pass lasts seven days, with unlimited ready-made games and three written starts per UTC day. Retrying the same game consumes no further starts. The global MAX_GAMES_PER_DAY cap and pause switch apply to written games, including admin games.

After the intended admin signs in, verify the Auth UUID in the dashboard. Only a database owner should run this statement with the verified UUID substituted.

```sql
update public.profiles set role='admin' where id='<verified auth UUID>'::uuid;
```

Use /admin to search by exact email, manage complimentary access and pause writing. PRICE_INPUT_PER_MTOK and PRICE_OUTPUT_PER_MTOK enable a cost estimate for games started since UTC midnight. This is based on recorded token counts. Lost requests and in-flight work may be absent. Check billing with the provider. Pausing cannot cancel a request already sent.

Run supabase/daily-cleanup.sql separately. Check Supabase Cron for a successful expire-games run before trusting retention. Keep CREATOR_HMAC_SECRET stable across deployments.

## Tiers, admins and test payments

Apply 0010 after 0007 and 0008 (0009 is on another branch). It replaces `host_access`, `reserve_lobby` and `start_case`, so deploy the code and the migration together.

- Free: one ready-made case per account, set by `FREE_CASE_ID` in `src/server/tiers.ts` (default `empty-vintage`). Visitors with no account may start only that case. Pass: every case and location, plus `WRITTEN_PER_WINDOW` (1) written story per rolling 7 days, counted in `written_starts` under the advisory lock. Admin: everything, written stories still hit the global daily cap. Guests never pay.
- Tiers are enforced only when `SUPABASE_URL`, `SUPABASE_SECRET_KEY` and `SUPABASE_PUBLISHABLE_KEY` are all set. Without them nothing is locked. `ENFORCE_PASSES=false` switches enforcement off even then.
- Admins: set `ADMIN_EMAILS` (comma-separated). Anyone who signs in with a matching verified email becomes admin. Admins add or remove other admins in /admin, including people who have not signed up (stored in `pending_grants`, applied at first sign-in). Nobody can remove themselves. Emails listed in `ADMIN_EMAILS` are re-applied at every sign-in, so remove them from the variable too. `admin_audit` records who granted what.
- Payments: `PAYMENTS_MODE=test` turns on a TEST checkout at /account/checkout that grants a 7-day pass with source `test`. Unset means no checkout. `PAYMENTS_MODE=live` is reserved for the Stripe provider; the stub and instructions are in `src/server/payments.ts`. Grants are idempotent on `passes.checkout_id`.
- Run supabase/tests/tiers.sql on a disposable database after the earlier test files.
