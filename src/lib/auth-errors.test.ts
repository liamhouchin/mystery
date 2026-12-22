import { describe, expect, it, vi } from "vitest";
import { AUTH_PROBLEM_COPY, authProblem, callbackProblem, logAuthFailure, problemMessage } from "./auth-errors";

describe("authProblem", () => {
  it("maps Supabase errors to plain problems", () => {
    expect(authProblem({ code: "validation_failed", message: "Unsupported provider: provider is not enabled", status: 400 })).toBe("provider_off");
    expect(authProblem({ code: "over_email_send_rate_limit", status: 429 })).toBe("rate_limit");
    expect(authProblem({ code: "otp_expired", message: "Token has expired or is invalid" })).toBe("bad_code");
    expect(authProblem({ code: "email_address_invalid", message: "Email address is invalid" })).toBe("bad_email");
    expect(authProblem({ code: "flow_state_expired" })).toBe("expired");
  });
  it("uses the step's fallback for anything else", () => {
    expect(authProblem({ code: "weird" })).toBe("unknown");
    expect(authProblem({ code: "weird" }, "bad_code")).toBe("bad_code");
    expect(authProblem(null, "bad_code")).toBe("bad_code");
  });
  it("has a message for every problem", () => {
    expect(problemMessage("provider_off")).toBe(AUTH_PROBLEM_COPY.provider_off);
    expect(problemMessage("1")).toBe(AUTH_PROBLEM_COPY.unknown);
    expect(problemMessage("<script>")).toBe(AUTH_PROBLEM_COPY.unknown);
    expect(problemMessage(undefined)).toBeNull();
  });
});

describe("callbackProblem", () => {
  const p = (q: string) => callbackProblem(new URLSearchParams(q));
  it("reads OAuth error parameters", () => {
    expect(p("")).toBeNull();
    expect(p("error=access_denied&error_description=User+denied")).toBe("cancelled");
    expect(p("error=server_error&error_code=validation_failed&error_description=provider+is+not+enabled")).toBe("provider_off");
    expect(p("error=server_error&error_code=unexpected_failure")).toBe("unknown");
  });
});

describe("logAuthFailure", () => {
  it("logs the code only", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    logAuthFailure("otp", { code: "otp_expired", message: "secret@example.com token abc" });
    expect(warn).toHaveBeenCalledWith("auth otp failed: otp_expired");
    warn.mockRestore();
  });
});
