/** Plain messages for sign-in failures. Only the short problem code travels in the URL. */

export type AuthProblem = "provider_off" | "rate_limit" | "bad_code" | "bad_email" | "cancelled" | "expired" | "unknown";

export const AUTH_PROBLEM_COPY: Record<AuthProblem, string> = {
  provider_off: "Google sign-in isn’t switched on yet. Use the email code for now.",
  rate_limit: "Too many codes sent. Wait a few minutes and try again.",
  bad_code: "That code didn’t match or has expired. Send a new one.",
  bad_email: "Check the email address.",
  cancelled: "Google sign-in was cancelled. Try again or use the email code.",
  expired: "That sign-in expired. Start again.",
  unknown: "That didn’t work. Try again or return to the game.",
};

type AuthFailure = { code?: string | number | null; message?: string | null; status?: number | null } | null | undefined;

/** Map a Supabase auth error to a problem code. `fallback` is what an unrecognised error means in this step. */
export function authProblem(err: AuthFailure, fallback: AuthProblem = "unknown"): AuthProblem {
  if (!err) return fallback;
  const code = String(err.code ?? "").toLowerCase();
  const message = String(err.message ?? "");
  if (/provider/.test(code) || /provider is not enabled|unsupported provider/i.test(message)) return "provider_off";
  if (/rate_limit/.test(code) || err.status === 429 || /rate limit|too many/i.test(message)) return "rate_limit";
  if (/otp_expired|otp_invalid|invalid_credentials/.test(code) || /token has expired|otp/i.test(message)) return "bad_code";
  if (/flow_state/.test(code)) return "expired";
  if (/email_address_invalid|email_address_not_authorized/.test(code) || /invalid.*email|email.*invalid|validate email/i.test(message)) return "bad_email";
  return fallback;
}

/** Problem code from the `problem` query value. "1" is the old generic link. Unknown values show nothing odd. */
export function problemMessage(value: string | undefined): string | null {
  if (!value) return null;
  return AUTH_PROBLEM_COPY[value as AuthProblem] ?? AUTH_PROBLEM_COPY.unknown;
}

/** Problem code for the parameters Supabase adds to the OAuth callback when sign-in fails. */
export function callbackProblem(params: URLSearchParams): AuthProblem | null {
  const error = params.get("error");
  const code = params.get("error_code");
  if (!error && !code) return null;
  if (error === "access_denied" && !code) return "cancelled";
  return authProblem({ code, message: params.get("error_description") });
}

/** Log only the error code. Never the email, token or message text. */
export function logAuthFailure(step: string, err: AuthFailure | string | number) {
  const code = typeof err === "string" || typeof err === "number" ? err : err?.code ?? err?.status ?? "unknown";
  console.warn(`auth ${step} failed: ${String(code).replace(/[^\w.-]/g, "").slice(0, 60)}`);
}
