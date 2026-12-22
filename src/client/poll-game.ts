const POLL_MS = 3000;
const MAX_BACKOFF_MS = 15000;

export function pollGame(refresh: () => Promise<void>, failures: { current: number }) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false;
  let stopped = false;
  const loop = async () => {
    if (stopped || running || document.visibilityState !== "visible") return;
    running = true;
    try {
      await refresh();
    } finally {
      running = false;
    }
    if (stopped || document.visibilityState !== "visible") return;
    const wait = failures.current
      ? Math.min(MAX_BACKOFF_MS, POLL_MS * 2 ** (failures.current - 1))
      : POLL_MS;
    timer = setTimeout(loop, wait);
  };
  loop();
  const wake = () => {
    if (document.visibilityState !== "visible") return;
    if (timer) clearTimeout(timer);
    failures.current = 0;
    loop();
  };
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("focus", wake);
  window.addEventListener("online", wake);
  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    document.removeEventListener("visibilitychange", wake);
    window.removeEventListener("focus", wake);
    window.removeEventListener("online", wake);
  };
}
