/**
 * Keeps work going after the response has been sent.
 *
 * On Vercel this hands the promise to the platform's waitUntil, so the
 * function stays alive (up to the route's maxDuration) until it settles. In
 * local dev the Node server stays up anyway, so the promise just runs.
 *
 * Once Next.js is upgraded (codex/nextjs-upgrade), swap this for `after()`
 * from "next/server", which does the same thing through a public API.
 */
type RequestContext = { get?: () => { waitUntil?: (p: Promise<unknown>) => void } | undefined };

export function afterResponse(task: Promise<unknown>): void {
  const ctx = (globalThis as Record<symbol, RequestContext | undefined>)[Symbol.for("@vercel/request-context")];
  const waitUntil = ctx?.get?.()?.waitUntil;
  // Errors are logged by the task itself; this only stops an unhandled rejection.
  const safe = task.catch((e) => console.error(e));
  if (waitUntil) waitUntil(safe);
}
