"use client";

import type { View } from "@/server/view";

/**
 * A guest's token lives in local storage and in a cookie that lasts seven days;
 * either one restores the other. Storage can be blocked (private windows), so
 * every access is guarded.
 */

const TOKEN_KEY = (code: string) => `mystery:token:${code}`;
const PENDING_KEY = (code: string) => `mystery:pending:${code}`;
const COOKIE = (code: string) => `mystery_${code}`;
const SEAT_TTL = 60 * 60 * 24 * 7;

// Some private windows reject writes even when reading is allowed.
const tabOnly = new Map<string, string | null>();

export function readLocal(key: string): string | null {
  if (typeof window === "undefined") return null;
  if (tabOnly.has(key)) return tabOnly.get(key) ?? null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}
export function writeLocal(key: string, value: string | null) {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    tabOnly.delete(key);
  } catch {
    tabOnly.set(key, value);
  }
}
function readCookie(name: string): string | null {
  try {
    const hit = document.cookie.split("; ").find(c => c.startsWith(name + "="));
    return hit ? decodeURIComponent(hit.slice(name.length + 1)) : null;
  } catch {
    return null;
  }
}
function writeCookie(name: string, value: string | null) {
  try {
    const secure = location.protocol === "https:" ? "; secure" : "";
    document.cookie = value === null
      ? `${name}=; max-age=0; path=/; samesite=lax${secure}`
      : `${name}=${encodeURIComponent(value)}; max-age=${SEAT_TTL}; path=/; samesite=lax${secure}`;
  } catch { /* local storage is independent of cookie access */ }
}

export function getToken(code: string): string | null {
  const local = readLocal(TOKEN_KEY(code));
  const cookie = readCookie(COOKIE(code));
  if (local && !cookie) writeCookie(COOKIE(code), local);
  if (cookie && !local) writeLocal(TOKEN_KEY(code), cookie);
  return local ?? cookie;
}
export function setToken(code: string, token: string | null) {
  writeLocal(TOKEN_KEY(code), token);
  writeCookie(COOKIE(code), token);
}
export const getPending = (code: string) => readLocal(PENDING_KEY(code));
export const setPending = (code: string, token: string | null) => writeLocal(PENDING_KEY(code), token);

export type ApiResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string; message: string };

export async function api<T = View>(path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<ApiResult<T>> {
  return request<T>(`/api/games${path}`, opts);
}

export async function request<T>(path: string, opts: { body?: unknown; token?: string | null }): Promise<ApiResult<T>> {
  try {
    const res = await fetch(path, {
      signal: AbortSignal.timeout(path.endsWith("/generate") ? 310_000 : 20_000),
      method: opts.body === undefined ? "GET" : "POST",
      headers: {
        "content-type": "application/json",
        ...(opts.token ? { "x-game-token": opts.token } : {}),
      },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
    });
    const json = await res.json().catch(() => null);
    if (json === null) return { ok: false, status: res.ok ? 0 : res.status, error: "server", message: "Couldn’t read the response. Try again." };
    if (res.ok) return { ok: true, data: json as T };
    return {
      ok: false,
      status: res.status,
      error: (json as { error?: string }).error ?? "server",
      message: (json as { message?: string }).message ?? "Something went wrong in the house. Try again.",
    };
  } catch {
    return { ok: false, status: 0, error: "offline", message: "Connection lost. Try again when you’re back online." };
  }
}
