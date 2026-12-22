"use client";

import type { ApiResult } from "./api";

/**
 * Planned parties. The host's token and each guest's reply token live in local
 * storage when available. A party can outlast a seat cookie.
 */

// In-app browsers can block storage. Keep the current tab usable through client navigation.
const temporary = new Map<string, string>();
const KEY = (code: string) => `mystery:event:${code}`;

export function getEventToken(code: string): string | null {
  try {
    if (temporary.has(KEY(code))) return temporary.get(KEY(code))!;
    return window.localStorage.getItem(KEY(code));
  } catch {
    return null;
  }
}
export function setEventToken(code: string, token: string) {
  try {
    window.localStorage.setItem(KEY(code), token);
    temporary.delete(KEY(code));
  } catch {
    temporary.set(KEY(code), token);
  }
}

/** A guest's character card link, kept apart from the host's token so opening one never replaces the other. */
const CARD_KEY = (code: string) => `mystery:card:${code}`;
export function getCardToken(code: string): string | null {
  try {
    if (temporary.has(CARD_KEY(code))) return temporary.get(CARD_KEY(code))!;
    return window.localStorage.getItem(CARD_KEY(code));
  } catch {
    return null;
  }
}
export function setCardToken(code: string, token: string) {
  try {
    window.localStorage.setItem(CARD_KEY(code), token);
    temporary.delete(CARD_KEY(code));
  } catch {
    temporary.set(CARD_KEY(code), token);
  }
}

/**
 * Reads a personal link's token from the address (#host=… or #card=…), keeps
 * it, and takes it out of the address bar so it isn't shared by accident.
 * Returns the token this page should use.
 */
export function takeLinkToken(code: string): string | null {
  const params = new URLSearchParams(window.location.hash.slice(1));
  const host = params.get("host"), card = params.get("card");
  if (host) setEventToken(code, host);
  if (card) setCardToken(code, card);
  if (host || card) window.history.replaceState(null, "", window.location.pathname + window.location.search);
  return card ?? host ?? getEventToken(code) ?? getCardToken(code);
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
