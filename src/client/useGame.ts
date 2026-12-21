"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { View } from "@/server/view";
import { api, getPending, getToken, setPending, setToken } from "./api";

const POLL_MS = 3000;
const MAX_BACKOFF_MS = 15000;

/**
 * Keeps one phone in step with the game. The page holds no game state of its
 * own: on every load it fetches what the server says this guest may see now.
 * It stops polling while hidden and fetches the moment the page is visible,
 * focused or back online. On a failed fetch it keeps the last view and retries
 * with a growing delay, so the screen never goes blank.
 */
export function useGame(code: string) {
  const [view, setView] = useState<View | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [rejoinError, setRejoinError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pendingVote = useRef<{ token: string; suspectId: string } | null>(null);
  const sendingVote = useRef(false);
  const failures = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const generating = useRef(false);

  // While a rejoin request is waiting, the phone uses its pending token.
  const token = useCallback(() => getPending(code) ?? getToken(code), [code]);

  const accept = useCallback(
    (v: View) => {
      const pending = getPending(code);
      if (pending && v.auth === "guest") {
        // Approved: the pending token is now this guest's token.
        setToken(code, pending);
        setPending(code, null);
      } else if (pending && v.auth === "none") {
        // Refused: forget the request so the guest can ask again.
        setPending(code, null);
      }
      setView(old => old?.auth === "guest" && v.auth === "guest" && old.you.id === v.you.id &&
        (old.version > v.version || (old.voting?.mine && v.voting && !v.voting.mine)) ? old : v);
    },
    [code],
  );

  // Only a vote can be replayed. Reuse the same seat and suspect after a lost response.
  const sendVote = useCallback(async () => {
    const vote = pendingVote.current;
    if (!vote || sendingVote.current) return false;
    sendingVote.current = true;
    setBusy(true);
    const r = await api(`/${code}/vote`, { body: { suspectId: vote.suspectId }, token: vote.token });
    sendingVote.current = false;
    if (vote !== pendingVote.current) return false;
    if (!r.ok && r.status === 0 && token() === vote.token) {
      setActionError("Not sent yet. Keep this tab open. We’ll retry when you reconnect.");
      return false;
    }
    pendingVote.current = null;
    setBusy(false);
    if (vote.token !== token()) return false;
    setActionError(r.ok ? null : r.message);
    if (r.ok) accept(r.data);
    return r.ok;
  }, [accept, code, token]);

  const refresh = useCallback(async () => {
    const sent = token();
    const r = await api(`/${code}`, { token: sent });
    if (sent !== token()) return;
    if (r.ok) {
      failures.current = 0;
      setReconnecting(false);
      setNotFound(false);
      accept(r.data);
      const vote = pendingVote.current;
      if (vote && !sendingVote.current) {
        const ballot = r.data.auth === "guest" ? r.data.voting : null;
        if (sent !== vote.token || !ballot || ballot.mine) {
          pendingVote.current = null;
          setBusy(false);
          setActionError(ballot?.mine && ballot.mine !== vote.suspectId ? "A different vote was already locked in." : null);
        } else {
          await sendVote();
        }
      }
    } else if (r.status === 404) {
      setNotFound(true);
    } else {
      failures.current++;
      setReconnecting(true);
    }
  }, [code, token, accept, sendVote]);

  // Polling loop.
  useEffect(() => {
    let stopped = false;
    const loop = async () => {
      if (stopped) return;
      if (document.visibilityState === "visible") await refresh();
      const wait = failures.current
        ? Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** (failures.current - 1))
        : POLL_MS;
      timer.current = setTimeout(loop, wait);
    };
    loop();
    const wake = () => {
      if (document.visibilityState !== "visible") return;
      if (timer.current) clearTimeout(timer.current);
      failures.current = 0;
      loop();
    };
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("focus", wake);
    window.addEventListener("online", wake);
    return () => {
      stopped = true;
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("focus", wake);
      window.removeEventListener("online", wake);
    };
  }, [refresh]);

  /** Posts an action. Most actions answer with the new view. */
  const act = useCallback(
    async (path: string, body: unknown = {}): Promise<boolean> => {
      if (path === "/vote") {
        const sent = token();
        const suspectId = (body as { suspectId?: unknown })?.suspectId;
        if (!sent || typeof suspectId !== "string" || pendingVote.current) return false;
        pendingVote.current = { token: sent, suspectId };
        setActionError(null);
        return sendVote();
      }
      setBusy(true);
      setActionError(null);
      setRejoinError(null);
      const r = await api(`/${code}${path}`, { body, token: token() });
      setBusy(false);
      if (!r.ok) {
        if (path === "/rejoin/answer") setRejoinError(r.message);
        else setActionError(r.message);
        return false;
      }
      if (r.data && typeof r.data === "object" && "stage" in r.data) accept(r.data);
      else refresh();
      return true;
    },
    [code, token, accept, refresh, sendVote],
  );

  // While the mystery is being written, any phone runs the next attempt when
  // none is running, so the evening never waits on one sleeping phone.
  const stage = view?.stage;
  const running = view?.generation.running;
  const signedIn = view?.auth === "guest";
  useEffect(() => {
    if (stage !== "generating" || running || !signedIn || generating.current) return;
    const delay = 500 + Math.random() * 2500; // spread phones out
    const t = setTimeout(async () => {
      generating.current = true;
      await api(`/${code}/generate`, { body: {}, token: token() });
      generating.current = false;
      refresh();
    }, delay);
    return () => clearTimeout(t);
  }, [stage, running, signedIn, code, token, refresh]);

  return { view, notFound, reconnecting, rejoinError, actionError, setActionError, busy, act, refresh };
}
