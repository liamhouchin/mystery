import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";

/** A guest's secret. The phone keeps it; the server keeps only its hash. */
export const newToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const newId = () => randomUUID();

/** No 0/O, 1/I/L: codes get read aloud and typed on phones. */
const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const newCode = () => Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join("");
export const normaliseCode = (code: string) => code.trim().toUpperCase();
