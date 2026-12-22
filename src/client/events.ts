"use client";

import { readLocal, writeLocal, request, type ApiResult } from "./api";

/**
 * Planned parties. The host's token and each guest's reply token live in local
 * storage only: a party can be weeks away, longer than a seat cookie lasts.
 */

const KEY = (code: string) => `mystery:event:${code}`;

export const getEventToken = (code: string) => readLocal(KEY(code));
export const setEventToken = (code: string, token: string) => writeLocal(KEY(code), token);

// Opening a character card must never replace the host’s token.
const CARD_KEY = (code: string) => `mystery:card:${code}`;
export const getCardToken = (code: string) => readLocal(CARD_KEY(code));
export const setCardToken = (code: string, token: string) => writeLocal(CARD_KEY(code), token);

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
  return request<T>(`/api/events${path}`, opts);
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
