const limit = Number(process.env.MAX_GAMES_PER_DAY ?? 50);
export const dailyLimit = Number.isSafeInteger(limit) && limit >= 0 ? limit : 0;

export class HostingDenied extends Error {
  constructor(readonly reason: "paused" | "pass_required" | "sign_in" | "rate_limited" | "weekly_limit") {
    super(reason);
  }
}
