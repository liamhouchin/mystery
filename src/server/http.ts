import { createHmac, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { ERROR_COPY, type Deps, type ErrorCode, type Result } from "./game";
import { HostingDenied } from "./hosting";
import { MemoryStore } from "./memory-store";
import { SupabaseStore } from "./supabase-store";
import type { Store } from "./types";

/** The header each phone sends its token in. */
export const TOKEN_HEADER = "x-game-token";

class StorageNotConfigured extends Error {}

let store: Store | null = null;

function getStore(): Store {
  if (store) return store;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (url && key) {
    store = new SupabaseStore(url, key);
  } else if (process.env.NODE_ENV !== "production") {
    // Local play without a database. Lost when the dev server restarts. Kept
    // on globalThis because the dev server loads each route separately.
    console.warn("SUPABASE_URL or SUPABASE_SECRET_KEY is not set; games are kept in memory.");
    const g = globalThis as { __gameStore?: MemoryStore };
    store = g.__gameStore ??= new MemoryStore();
  } else {
    throw new StorageNotConfigured("Game storage requires SUPABASE_URL and SUPABASE_SECRET_KEY.");
  }
  return store;
}

export function deps(): Deps {
  return { store: getStore(), log: (m) => console.log(m) };
}

export const tokenFrom = (req: Request) => req.headers.get(TOKEN_HEADER);

const localKey = randomBytes(32);
export function creatorKey(req: Request): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
  // Keep the bucket stable across midnight for the rolling 24-hour quota.
  const key = process.env.CREATOR_HMAC_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (!key && process.env.NODE_ENV === "production") throw new StorageNotConfigured("Missing creator secret");
  return createHmac("sha256", key || localKey).update("creator:" + ip).digest("hex").slice(0, 32);
}

class TooLarge extends Error {}

export async function body(req: Request, limit = 16_384): Promise<Record<string, unknown>> {
  if (Number(req.headers.get("content-length")) > limit) throw new TooLarge();
  const reader = req.body?.getReader();
  if (!reader) return {};
  const decoder = new TextDecoder();
  let size = 0;
  let json = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) {
        void reader.cancel().catch(() => {});
        throw new TooLarge();
      }
      json += decoder.decode(value, { stream: true });
    }
    const parsed = JSON.parse(json + decoder.decode());
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch (error) {
    if (error instanceof TooLarge) throw error;
    return {};
  } finally {
    reader.releaseLock();
  }
}

const STATUS: Record<ErrorCode, number> = {
  paused: 503, pass_required: 403, weekly_limit: 429, sign_in: 401,
  not_found: 404,
  bad_request: 400,
  answered: 409,
  too_many_requests: 429,
  victim_name: 409,
  name_taken: 409,
  full: 409,
  started: 409,
  not_yours: 403,
  not_ready: 409,
  busy: 409,
  out_of_tries: 409,
  sealed: 409,
  votes_missing: 409,
  voting_closed: 409,
  rate_limited: 429,
  unauthorised: 401,
  cancelled: 409,
  rsvp_taken: 409,
  no_list: 409,
  someone_out: 409,
  invite_only: 403,
};

export function respond<T>(r: Result<T>): NextResponse {
  if (r.ok) return NextResponse.json(r.value, { headers: { "Cache-Control": "no-store" } });
  return NextResponse.json({ error: r.error, message: ERROR_COPY[r.error] }, { status: STATUS[r.error], headers: { "Cache-Control": "no-store" } });
}

/** Unexpected failures: log the detail, tell the phone nothing about the story. */
export async function guard(fn: () => Promise<NextResponse>): Promise<NextResponse> {
  try {
    return await fn();
  } catch (e) {
    if (e instanceof TooLarge) return NextResponse.json({
      error: "bad_request", message: "That’s too large. Try a smaller upload.",
    }, { status: 413, headers: { "Cache-Control": "no-store" } });
    if (e instanceof HostingDenied) return respond({ ok: false, error: e.reason });
    if (e instanceof StorageNotConfigured) {
      console.error(e.message);
      return NextResponse.json({
        error: "storage_unavailable",
        message: "Game storage isn’t configured on this server.",
      }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    console.error("Game request failed", e instanceof Error ? e.name : typeof e, (e as { code?: unknown })?.code ?? "");
    return NextResponse.json({ error: "server", message: "Something went wrong in the house. Try again." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
