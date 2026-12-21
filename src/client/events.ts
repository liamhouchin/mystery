"use client";

import type { ApiResult } from "./api";

/**
 * Planned parties. The host's token and each guest's reply token live in local
 * storage only: a party can be weeks away, longer than a seat cookie lasts.
 */

const KEY = (code: string) => `mystery:event:${code}`;

export function getEventToken(code: string): string | null {
  try {
    return window.localStorage.getItem(KEY(code));
  } catch {
    return null;
  }
}
export function setEventToken(code: string, token: string) {
  try {
    window.localStorage.setItem(KEY(code), token);
  } catch {
    /* storage blocked: the page still works, but can't remember you */
  }
}

export async function eventApi<T>(path: string, opts: { body?: unknown; token?: string | null } = {}): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`/api/events${path}`, {
      method: opts.body === undefined ? "GET" : "POST",
      headers: { "content-type": "application/json", ...(opts.token ? { "x-game-token": opts.token } : {}) },
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
      cache: "no-store",
    });
    const json = await res.json().catch(() => ({}));
    if (res.ok) return { ok: true, data: json as T };
    return {
      ok: false, status: res.status,
      error: (json as { error?: string }).error ?? "server",
      message: (json as { message?: string }).message ?? "Something went wrong. Try again.",
    };
  } catch {
    return { ok: false, status: 0, error: "offline", message: "Connection lost. Try again when you’re back online." };
  }
}

export function browserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

export function timeZones(current: string) {
  let all: string[] = [];
  try {
    all = (Intl as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? [];
  } catch { /* older browsers */ }
  return all.includes(current) ? all : [current, ...all];
}
