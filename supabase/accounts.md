# Optional accounts

Apply 0006 after migrations 0001 through 0005. Configure SUPABASE_PUBLISHABLE_KEY on the server alongside the existing URL and secret key. Keep all three out of client environment variables.

Enable Google and allow the exact /account/callback URL for each approved origin. Configure the Supabase email sign-in template to show `{{ .Token }}` and set the OTP length to six. For setup see the [email code guide](https://supabase.com/docs/guides/auth/auth-email-passwordless) and [PKCE guide](https://supabase.com/docs/guides/auth/sessions/pkce-flow).

Sign-in lasts for the Auth access token lifetime. Sign-out clears this browser's account cookie. Your seat remains separate. Test with two accounts on staging before release, including deletion, duplicate link rejection and sign-in after reveal. Run supabase/tests only on a disposable local database.
