"use client";

import { useEffect, useRef, useState } from "react";
import { stage, type Frame, type Scene } from "./kit";
import "./scenes.css";

const scenes: Record<string, () => Promise<Scene>> = {
  manor: () => import("./manor").then(m => m.manor),
  "ski-lodge": () => import("./ski-lodge").then(m => m.skiLodge),
  "ocean-liner": () => import("./ocean-liner").then(m => m.oceanLiner),
  castle: () => import("./castle").then(m => m.castle),
  hollywood: () => import("./hollywood").then(m => m.hollywood),
  "night-train": () => import("./night-train").then(m => m.nightTrain),
};

const FRAME_MS = 1000 / 30;
const MOST_PIXELS = 1_900_000; // enough to look sharp without cooking a phone

/**
 * One setting, painted in code. It moves only while it is on screen, and not
 * at all if the phone asks for less motion. `still` draws a single moment.
 */
export function SettingScene({ id, still = false }: { id: string; still?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    let scene: Scene | undefined, frame: Frame | undefined;
    let raf = 0, last = 0, clock = 4, gone = false, onScreen = true;
    let settling: ReturnType<typeof setTimeout> | undefined;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const passed = now - last;
      if (passed < FRAME_MS - 3) return;
      last = now;
      clock += Math.min(passed, 100) / 1000;
      frame!(clock);
    };
    const run = () => {
      cancelAnimationFrame(raf);
      if (!frame || still || calm.matches || !onScreen || document.hidden) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const build = () => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (gone || !scene || !w || !h) return;
      const sharp = still ? 2 : Math.min(devicePixelRatio || 1, 2); // small stills need the detail
      const density = Math.min(sharp, Math.sqrt(MOST_PIXELS / (w * h)));
      const horizon = !still && w > h * 1.2 ? 0.45 : 0.6; // on a wide screen, lift it clear of the words
      if (frame && canvas.width === Math.round(w * density) && canvas.height === Math.round(h * density)) return;
      frame = stage(canvas, scene, w, h, density, horizon, still);
      frame(clock);
      canvas.dataset.ready = "";
      run();
    };

    scenes[id]?.().then(loaded => { scene = loaded; build(); }, () => { /* offline: the plain backdrop stays */ });
    // Wait for resizing to settle: a phone's address bar sliding away fires many.
    const size = new ResizeObserver(() => { clearTimeout(settling); settling = setTimeout(build, 150); });
    const seen = new IntersectionObserver(([entry]) => { onScreen = entry!.isIntersecting; run(); });
    size.observe(canvas);
    seen.observe(canvas);
    document.addEventListener("visibilitychange", run);
    calm.addEventListener("change", run);
    return () => {
      gone = true;
      cancelAnimationFrame(raf);
      clearTimeout(settling);
      size.disconnect();
      seen.disconnect();
      document.removeEventListener("visibilitychange", run);
      calm.removeEventListener("change", run);
    };
  }, [id, still]);

  return <canvas ref={ref} className="setting-scene" aria-hidden="true" />;
}

/** The full backdrop: when the setting changes, the new scene fades in over the old one. */
export function SettingBackdrop({ id }: { id: string }) {
  const [shown, setShown] = useState([id]);
  if (shown[shown.length - 1] !== id) setShown([shown[shown.length - 1]!, id]);
  useEffect(() => {
    const done = setTimeout(() => setShown([id]), 900);
    return () => clearTimeout(done);
  }, [id]);
  return <>{shown.map(s => <SettingScene key={s} id={s} />)}</>;
}
