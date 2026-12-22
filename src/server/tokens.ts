import { createHash, createHmac, randomBytes, randomInt, randomUUID } from "node:crypto";

/** A guest's secret. The phone keeps it; the server keeps only its hash. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const newId = () => randomUUID();

/** No 0/O, 1/I/L: codes get read aloud and typed on phones. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
export const normaliseCode = (code: string) => code.trim().toUpperCase();

/** Event codes are longer than game codes: the page shows first names and a venue. */
export const newEventCode = () => Array.from({ length: 8 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");

/**
 * Personal links for a planned party: each guest's card link and the host's seat.
 * Derived from a server secret, the event and the entry, so the server can show
 * the host every link again on any device while storing only their hashes.
 * Changing the secret retires every link that has not been used yet.
 */
export function linkToken(eventId: string, entry: string, rev = 0) {
  const g = globalThis as { __linkKey?: Buffer };
  const key = process.env.CREATOR_HMAC_SECRET || process.env.SUPABASE_SECRET_KEY;
  if (!key && process.env.NODE_ENV === "production") throw new Error("Missing link secret");
  // Local play only: the in-memory store forgets events on restart anyway.
  return createHmac("sha256", key || (g.__linkKey ??= randomBytes(32))).update(`event-link:${eventId}:${entry}:${rev}`).digest("base64url");
}
