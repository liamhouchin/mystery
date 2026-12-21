/**
 * A small drawing kit for the setting scenes. Everything is painted in code as
 * a flat travel poster: cached layers, speckled shading, a few moving parts.
 *
 * Units, not pixels: x = 0 is the middle, y = 0 is the horizon, y grows down.
 * At least 1000 units are always visible across, so a subject inside
 * -480..480 fits every phone.
 */
export type C = CanvasRenderingContext2D;
export type Frame = (t: number) => void;
export type Scene = (k: Kit) => Frame;
type Paint = (c: C) => void;

export type Painter = {
  c: C;
  /** Paint through a speckle, like airbrush on litho stone. `atop` keeps it on what is already painted. */
  spray: (paint: Paint, atop?: boolean) => void;
};
export type Sprite = (dx?: number, dy?: number) => void;

export type Kit = {
  c: C;
  L: number; R: number; T: number; B: number;
  /** Repeatable random numbers, so a scene looks the same every visit. */
  rand: (min?: number, max?: number) => number;
  layer: (x0: number, y0: number, x1: number, y1: number, paint: (p: Painter) => void) => Sprite;
  /** A strip that repeats every `period` units. The argument is how far it has scrolled left. */
  strip: (period: number, y0: number, y1: number, paint: (p: Painter) => void) => (scrolled: number, dy?: number) => void;
};

function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasOf(w: number, h: number): [HTMLCanvasElement, C] {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(w));
  canvas.height = Math.max(1, Math.ceil(h));
  return [canvas, canvas.getContext("2d")!];
}

function speckle(canvas: HTMLCanvasElement, c: C) {
  const image = c.getImageData(0, 0, canvas.width, canvas.height);
  const d = image.data;
  let n = 0x2f6e2b1;
  for (let i = 3; i < d.length; i += 4) {
    if (!d[i]) continue;
    n ^= n << 13; n ^= n >>> 17; n ^= n << 5;
    // A soft threshold: mostly on or off, with a little tooth between.
    d[i] = Math.max(0, Math.min(1, (d[i]! - (n >>> 24)) / 90 + 0.5)) * Math.min(255, d[i]! * 1.6);
  }
  c.putImageData(image, 0, 0);
}

let paper: HTMLCanvasElement | null = null;
function paperTile() {
  if (paper) return paper;
  const [canvas, c] = canvasOf(256, 256);
  const rand = randomFrom(9);
  const image = c.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = rand();
    image.data.fill(v > 0.5 ? 255 : 0, i, i + 3);
    image.data[i + 3] = Math.abs(v - 0.5) * 38;
  }
  c.putImageData(image, 0, 0);
  return (paper = canvas);
}

/** Prepare a scene for a canvas of this size (`close` crops in, for thumbnails). Returns a function that draws one moment of it. */
export function stage(canvas: HTMLCanvasElement, scene: Scene, width: number, height: number, density: number, horizon: number, close = false): Frame {
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  const c = canvas.getContext("2d", { alpha: false })!;
  const tall = Math.max(close ? 620 : 900, (1000 * height) / width);
  const u = canvas.height / tall;
  const cx = canvas.width / 2;
  const cy = canvas.height * horizon;
  const rand01 = randomFrom(41);
  const L = -cx / u, R = cx / u, T = -cy / u, B = (canvas.height - cy) / u;

  const bake = (x0: number, y0: number, w: number, h: number, paint: (p: Painter) => void) => {
    const [cv, lc] = canvasOf(w * u, h * u);
    const place = (to: C) => to.setTransform(u, 0, 0, u, -x0 * u, -y0 * u);
    place(lc);
    paint({
      c: lc,
      spray(sprayed, atop = true) {
        const [tv, tc] = canvasOf(cv.width, cv.height);
        place(tc);
        sprayed(tc);
        speckle(tv, tc);
        lc.save();
        lc.setTransform(1, 0, 0, 1, 0, 0);
        if (atop) lc.globalCompositeOperation = "source-atop";
        lc.drawImage(tv, 0, 0);
        lc.restore();
      },
    });
    return cv;
  };

  const draw = scene({
    c, L, R, T, B,
    rand: (min = 0, max = 1) => min + (max - min) * rand01(),
    layer(x0, y0, x1, y1, paint) {
      const cv = bake(x0, y0, x1 - x0, y1 - y0, paint);
      return (dx = 0, dy = 0) => c.drawImage(cv, x0 + dx, y0 + dy, cv.width / u, cv.height / u);
    },
    strip(period, y0, y1, paint) {
      const extra = 2 / u; // hides the seam between repeats
      const cv = bake(0, y0, period + extra, y1 - y0, paint);
      return (scrolled, dy = 0) => {
        const shift = ((scrolled % period) + period) % period;
        for (let x = Math.floor((L + shift) / period) * period - shift; x < R; x += period) {
          c.drawImage(cv, x, y0 + dy, cv.width / u, cv.height / u);
        }
      };
    },
  });

  const tooth = c.createPattern(paperTile(), "repeat")!;
  return t => {
    c.setTransform(u, 0, 0, u, cx, cy);
    c.globalAlpha = 1;
    draw(t);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.globalAlpha = 1;
    c.fillStyle = tooth;
    c.fillRect(0, 0, canvas.width, canvas.height);
  };
}

// ---- shapes ----

export type Stop = [number, string];
export function fade(c: C, x0: number, y0: number, x1: number, y1: number, ...stops: Stop[]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  return g;
}
export function glow(c: C, x: number, y: number, r: number, ...stops: Stop[]) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  stops.forEach(([at, colour]) => g.addColorStop(at, colour));
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
export function box(c: C, x0: number, y0: number, x1: number, y1: number, fill: string | CanvasGradient) {
  c.fillStyle = fill;
  c.fillRect(x0, y0, x1 - x0, y1 - y0);
}
export function shape(c: C, fill: string | CanvasGradient, ...points: [number, number][]) {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.fill();
}
export function disc(c: C, x: number, y: number, r: number, fill: string | CanvasGradient, ry = r) {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
  c.fill();
}
export function line(c: C, colour: string, width: number, ...points: [number, number][]) {
  c.strokeStyle = colour;
  c.lineWidth = width;
  c.beginPath();
  points.forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
}
export const wrap = (value: number, min: number, max: number) =>
  min + ((((value - min) % (max - min)) + (max - min)) % (max - min));
/** 0 at both ends, 1 in the middle. */
export const swell = (x: number) => Math.sin(Math.PI * Math.max(0, Math.min(1, x)));

/** Draw something three times so it joins up across the edges of a strip. */
export function joined(c: C, period: number, paint: () => void) {
  for (const shift of [-period, 0, period]) {
    c.save();
    c.translate(shift, 0);
    paint();
    c.restore();
  }
}

/** A smooth hill or ridge line made of waves that repeat every `period`. */
export function hills(c: C, fill: string | CanvasGradient, period: number, bottom: number, height: (x: number) => number) {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, bottom);
  for (let x = 0; x <= period + 6; x += 3) c.lineTo(x, height(x));
  c.lineTo(period + 6, bottom);
  c.fill();
}

export function pine(c: C, x: number, y: number, h: number, colour: string, snow?: string) {
  const tiers = 6;
  box(c, x - h * 0.02, y - h * 0.12, x + h * 0.02, y, colour);
  for (let i = 0; i < tiers; i++) {
    const base = y - h * (0.07 + (i / tiers) * 0.72);
    const w = h * 0.24 * (1 - i / (tiers + 0.7));
    const top = base - h * 0.27;
    shape(c, colour, [x, top], [x + w * 0.55, base - h * 0.075], [x + w, base + h * 0.012], [x + w * 0.45, base - h * 0.012],
      [x, base + h * 0.012], [x - w * 0.45, base - h * 0.012], [x - w, base + h * 0.012], [x - w * 0.55, base - h * 0.075]);
    if (snow) {
      shape(c, snow, [x, top], [x + w * 0.5, base - h * 0.07], [x + w * 0.9, base], [x + w * 0.35, base - h * 0.055],
        [x - w * 0.05, base - h * 0.03], [x - w * 0.4, base - h * 0.062], [x - w * 0.7, base - h * 0.02], [x - w * 0.42, base - h * 0.085]);
    }
  }
}

/** Long flat poster clouds in one strip. */
export function clouds(k: Kit, period: number, y0: number, y1: number, count: number, light: string, dark: string) {
  const bands = Array.from({ length: count }, () => {
    const w = k.rand(180, 460);
    return { x: k.rand(0, period), y: k.rand(y0 + 60, y1 - 30), w, lumps: Array.from({ length: 7 }, (_, i) => ({ at: (i + k.rand(0.1, 0.9)) / 7, r: k.rand(0.05, 0.13) * w })) };
  });
  return k.strip(period, y0, y1, p => {
    for (const b of bands) {
      joined(p.c, period, () => {
        p.c.save();
        p.c.beginPath();
        p.c.rect(b.x - b.w, y0, b.w * 3, b.y - y0);
        p.c.clip();
        for (const l of b.lumps) disc(p.c, b.x + l.at * b.w, b.y, l.r * 1.9, light, l.r * swell(l.at * 0.8 + 0.1) * 1.25);
        p.c.restore();
        disc(p.c, b.x + b.w / 2, b.y, b.w * 0.62, light, 5);
      });
    }
    p.spray(c => {
      for (const b of bands) joined(c, period, () => {
        // Only its own shape, so one cloud's shadow never cuts across another
        c.save();
        c.beginPath();
        for (const l of b.lumps) { const x = b.x + l.at * b.w; c.moveTo(x, b.y); c.ellipse(x, b.y, l.r * 1.9, l.r * swell(l.at * 0.8 + 0.1) * 1.25, 0, 0, 7); }
        c.moveTo(b.x, b.y);
        c.ellipse(b.x + b.w / 2, b.y, b.w * 0.62, 5, 0, 0, 7);
        c.clip();
        box(c, b.x - b.w * 0.2, b.y - 34, b.x + b.w * 1.2, b.y + 6, fade(c, 0, b.y - 34, 0, b.y + 6, [0, dark + "00"], [1, dark]));
        c.restore();
      });
    });
  });
}

/** Smoke drawn as solid, speckled billows that swell and thin out as they drift. */
export function smoke(k: Kit, light: string, dark: string) {
  const puffs = [0, 1, 2].map(() => {
    const lumps = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2, d: k.rand(16, 30), r: k.rand(20, 31) }));
    return k.layer(-64, -64, 64, 64, p => {
      disc(p.c, 0, 0, 30, light);
      for (const l of lumps) disc(p.c, Math.cos(l.a) * l.d, Math.sin(l.a) * l.d * 0.8, l.r, light);
      p.spray(c => box(c, -64, -64, 64, 64, fade(c, 14, -34, -10, 58, [0, dark + "00"], [0.45, dark + "30"], [1, dark])));
    });
  });
  /** `drift` and `rise` are where a puff ends up; `from` and `to` are its size at each end. */
  return (t: number, x: number, y: number, o: { count: number; life: number; drift: number; rise: number; from: number; to: number; alpha?: number }) => {
    const puff = t / o.life * o.count + 1000 * o.count;
    const newest = Math.floor(puff);
    // Oldest first, so fresh smoke sits in front. Puffs stay solid and shrink away at the end.
    for (let which = newest - o.count + 1; which <= newest; which++) {
      const age = (puff - which) / o.count;
      const sway = Math.sin(which * 2.4 + age * 3) * 16 * age * o.to;
      const grown = o.from + (o.to - o.from) * Math.pow(age, 0.7);
      const size = grown * Math.min(1, age * 14) * Math.pow(1 - Math.pow(age, 3), 0.8) * (0.86 + 0.14 * Math.sin(which * 5.1));
      if (size < 0.02) continue;
      k.c.save();
      k.c.translate(x + o.drift * age, y + o.rise * Math.pow(age, 0.6) + sway);
      k.c.rotate(Math.sin(which * 1.7) * 0.35);
      k.c.scale(size, size);
      k.c.globalAlpha = o.alpha ?? 1;
      puffs[which % 3]!();
      k.c.restore();
    }
    k.c.globalAlpha = 1;
  };
}

/** Rain or fine snow streaks: one path per depth, so it stays cheap. */
export function rain(k: Kit, colour: string, count: number, slant = -0.16) {
  const span = k.R - k.L + 200;
  const depths = [0.55, 1].map(size => ({
    size,
    drops: Array.from({ length: Math.round((count * span) / 1000 / size) }, () => ({ x: k.rand(k.L - 100, k.R + 100), y: k.rand(k.T, k.B), v: k.rand(0.85, 1.15) })),
  }));
  return (t: number) => {
    for (const { size, drops } of depths) {
      k.c.strokeStyle = colour;
      k.c.globalAlpha = 0.16 + size * 0.2;
      k.c.lineWidth = 0.8 + size * 0.7;
      k.c.beginPath();
      for (const d of drops) {
        const fallen = t * 760 * size * d.v;
        const y = wrap(d.y + fallen, k.T - 40, k.B);
        const x = wrap(d.x + fallen * slant, k.L - 100, k.R + 100);
        k.c.moveTo(x, y);
        k.c.lineTo(x - slant * 34 * size, y - 34 * size);
      }
      k.c.stroke();
    }
    k.c.globalAlpha = 1;
  };
}

/** Broken bands of light on water or wet ground, wobbling gently. */
export function shimmer(c: C, t: number, colour: string, x: number, y0: number, y1: number, width: number, seed = 0) {
  c.fillStyle = colour;
  const step = 7;
  for (let y = y0, i = 0; y < y1; y += step + i * 0.35, i++) {
    const down = (y - y0) / (y1 - y0);
    const w = width * (0.55 + 0.45 * Math.sin(t * 1.4 + i * 1.9 + seed)) * (1 - down * 0.4);
    const shift = Math.sin(t * 0.9 + i * 1.3 + seed) * width * 0.16;
    c.globalAlpha = 0.6 * (1 - down);
    c.fillRect(x - w / 2 + shift, y, w, 2 + down * 2);
  }
  c.globalAlpha = 1;
}
