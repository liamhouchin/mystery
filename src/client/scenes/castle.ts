import { box, clouds, disc, fade, glow, line, pine, rain, shape, shimmer, type Painter, type Scene } from "./kit";

const ink = "#161a18", stone = "#5d5d50", shade = "#33382f", lamp = "#e5ae68", bone = "#d9d0b4";
const loch = 128;

/** Storm over a loch. Lightning is slow, soft and at least nine seconds apart. */
export const castle: Scene = k => {
  const { c, L, R, T, B, rand } = k;
  const sky = k.layer(L, T, R, 140, p => {
    box(p.c, L, T, R, 140, fade(p.c, 0, -560, 0, 90, [0, "#1c201f"], [0.5, "#3a4139"], [1, "#858465"]));
    p.spray(s => box(s, L, T, R, 140, fade(s, 0, -540, 0, 90, [0, "#101312"], [0.55, "#2a302b00"], [1, "#b3aa80bb"])));
  });
  const high = clouds(k, 2000, -560, -170, 9, "#434a41", "#1d2220");
  const low = clouds(k, 2500, -420, -60, 6, "#565b4b", "#363c34");
  const lit = k.layer(L, T, R, 100, p => {
    box(p.c, L, T, R, 100, fade(p.c, 0, T, 0, 80, [0, "#c9c5a800"], [0.4, "#d2cdb0"], [1, "#d2cdb000"]));
  });

  const range = (base: number, peaks: [number, number][], colour: string, light: string) => k.layer(L - 20, -260, R + 20, loch + 6, p => {
    p.c.fillStyle = colour; p.c.beginPath(); p.c.moveTo(L - 20, loch + 6);
    for (let x = L - 20; x <= R + 24; x += 4) {
      const y = peaks.reduce((top, [px, h]) => Math.min(top, base - h * Math.exp(-(((x - px) / (h * 1.5)) ** 2))), base);
      p.c.lineTo(x, y + Math.sin(x * 0.09) * 2 + Math.sin(x * 0.031) * 4);
    }
    p.c.lineTo(R + 24, loch + 6); p.c.fill();
    p.spray(s => box(s, L - 20, -260, R + 20, loch + 6, fade(s, 0, base - 130, 0, loch, [0, light + "00"], [1, light])));
  });
  const far = range(60, [[-650, 190], [-330, 130], [420, 170], [760, 210]], "#525a4c", "#8f8f6f");
  const mid = range(100, [[-760, 160], [-500, 110], [560, 130], [840, 150]], "#363d33", "#666b52");

  const slope = (x: number) => {
    const d = Math.abs(x + 10) / 430;
    return 4 + 126 * Math.pow(Math.min(1, d), 1.7) + Math.sin(x * 0.05) * 5 + Math.sin(x * 0.13) * 3;
  };
  const windows: [number, number][] = [];
  const paintCastle = (p: Painter) => {
    const s = p.c;
    const battlements = (x0: number, x1: number, y: number, colour: string) => {
      box(s, x0 - 4, y, x1 + 4, y + 9, colour);
      const n = Math.max(3, Math.round((x1 - x0 + 8) / 15)), step = (x1 - x0 + 8) / (n * 2 - 1);
      for (let i = 0; i < n; i++) box(s, x0 - 4 + i * 2 * step, y - 9, x0 - 4 + (i * 2 + 1) * step, y + 1, colour);
    };
    const tower = (x: number, w: number, top: number, colour = stone, cone = 0) => {
      box(s, x - w / 2, top, x + w / 2, 100, colour);
      battlements(x - w / 2, x + w / 2, top, colour);
      if (cone) { shape(s, "#2a2f2d", [x - w / 2 - 3, top - 7], [x, top - cone], [x + w / 2 + 3, top - 7]); line(s, ink, 2, [x, top - cone], [x, top - cone - 18]); }
    };
    // Back row first
    tower(-84, 36, -262, "#4b4d42"); tower(118, 34, -238, "#4b4d42", 60);
    box(s, -250, -108, 260, 100, "#505145"); battlements(-250, 260, -108, "#505145");
    tower(-250, 58, -160, stone, 74); tower(270, 48, -140);
    tower(-150, 44, -132, "#565749"); tower(178, 42, -150, "#565749");
    // Keep
    box(s, -86, -232, 76, 100, stone); battlements(-86, 76, -232, stone);
    tower(-86, 28, -252); tower(76, 30, -266, stone, 58);
    // Gatehouse
    box(s, -56, -86, 56, 100, "#6c6b5b"); battlements(-56, 56, -86, "#6c6b5b");
    tower(-56, 32, -106, "#6c6b5b"); tower(56, 32, -106, "#6c6b5b");
    s.fillStyle = ink; s.beginPath(); s.roundRect(-23, -46, 46, 90, [23, 23, 0, 0]); s.fill();
    s.save(); s.beginPath(); s.roundRect(-20, -43, 40, 46, [20, 20, 0, 0]); s.clip();
    box(s, -20, -43, 20, 6, lamp);
    for (let i = -16; i <= 16; i += 8) line(s, ink, 2.4, [i, -50], [i, 8]);
    for (let i = -34; i <= 4; i += 9) line(s, ink, 2.2, [-20, i], [20, i]);
    s.restore();
    p.spray(q => {
      box(q, -290, -340, 300, 100, fade(q, -290, 0, 300, 0, [0, "#a19c7e55"], [0.4, "#a19c7e11"], [0.62, "#161a1855"], [1, "#161a18dd"]));
      box(q, -290, -340, 300, 100, fade(q, 0, -60, 0, 90, [0, "#161a1800"], [1, "#161a18aa"]));
      for (const [x, w] of [[-250, 58], [-86, 28], [76, 30], [-56, 32], [56, 32], [270, 48]] as const) box(q, x, -300, x + w / 2, 100, "#161a1866");
    });
    const w = (x: number, y: number, on = true) => {
      s.fillStyle = on ? lamp : ink; s.beginPath(); s.roundRect(x - 4, y, 8, 17, [4, 4, 0, 0]); s.fill();
      if (on) windows.push([x, y + 8]);
    };
    for (const [x, y, on] of [[-54, -204, 1], [-12, -204, 1], [32, -204, 0], [-54, -158, 0], [-12, -158, 1], [32, -158, 1], [-12, -120, 1], [-250, -138, 1], [-250, -96, 0], [270, -112, 1], [178, -124, 1], [-150, -106, 0], [-196, -82, 1], [-172, -82, 1], [126, -84, 1], [150, -84, 0], [214, -82, 1], [236, -82, 1], [118, -214, 1], [76, -236, 0], [-84, -226, 1]] as const) w(x, y, !!on);
    for (const x of [-34, 34]) disc(s, x, -34, 4, "#f3cf94");
    p.spray(q => { for (const x of [-34, 34]) glow(q, x, -34, 46, [0, "#efbc78aa"], [1, "#efbc7800"]); for (const [x, y] of windows) glow(q, x, y, 17, [0, "#e5ae6877"], [1, "#e5ae6800"]); });
  };
  const crag = k.layer(-480, -350, 480, loch + 8, p => {
    paintCastle(p);
    const s = p.c;
    const rock = new Path2D(); rock.moveTo(-460, loch + 8);
    for (let x = -460; x <= 460; x += 3) rock.lineTo(x, slope(x));
    rock.lineTo(460, loch + 8);
    s.fillStyle = "#39412f"; s.fill(rock);
    p.spray(q => { q.clip(rock); box(q, -480, -60, 480, loch + 8, fade(q, -300, 0, 330, 0, [0, "#7f8159aa"], [0.5, "#7f815944"], [1, "#7f815900"])); });
    s.save(); s.clip(rock);
    for (let i = 0; i < 62; i++) {
      const x = rand(-420, 420), y = slope(x) + rand(16, 90), w = rand(16, 46), h = rand(12, 40);
      shape(s, i % 3 ? shade : "#4b4e41", [x - w, y + h], [x - w * 0.6, y], [x + w * 0.1, y - h * 0.35], [x + w * 0.7, y + h * 0.1], [x + w, y + h]);
      shape(s, "#7a7863", [x - w * 0.6, y], [x + w * 0.1, y - h * 0.35], [x + w * 0.2, y - h * 0.05], [x - w * 0.35, y + h * 0.3]);
    }
    // The path up to the gate
    s.strokeStyle = "#a1946f"; s.lineWidth = 9; s.beginPath(); s.moveTo(0, 0); s.bezierCurveTo(4, 34, 110, 30, 84, 66); s.bezierCurveTo(64, 94, -70, 84, -54, loch + 8); s.stroke();
    p.spray(q => box(q, -480, 0, 480, loch + 8, fade(q, 0, 50, 0, loch, [0, "#161a1800"], [1, "#161a18"])));
    s.restore();
    for (const x of [-372, -344, -312, -290, 306, 326, 352, 380, 404]) pine(s, x, slope(x) + 8, rand(44, 84), ink);
  });

  const water = k.layer(L, loch - 4, R, B, p => {
    box(p.c, L, loch, R, B, fade(p.c, 0, loch, 0, B, [0, "#4c5344"], [0.25, "#2b312b"], [1, "#121514"]));
    p.spray(s => { box(s, L, loch, R, B, fade(s, 0, loch, 0, loch + 60, [0, "#a39c78aa"], [1, "#a39c7800"])); s.save(); s.translate(0, loch); s.scale(1, 0.36); glow(s, 0, 0, 500, [0, "#121514"], [0.72, "#121514dd"], [1, "#12151400"]); s.restore(); });
  });
  const ripples = Array.from({ length: 80 }, () => ({ x: rand(L, R), y: loch + 6 + Math.pow(rand(), 1.6) * (B - loch - 10), n: rand(0, 9) }));
  const mist = [0, 1].map(n => k.strip(1700, -20, 190, p => p.spray(s => {
    for (let i = 0; i < 7; i++) {
      const x = i * 243 + rand(-60, 60), y = 70 + n * 30 + rand(-20, 20), w = rand(170, 300);
      for (const shift of [-1700, 0, 1700]) { s.save(); s.translate(x + shift, y); s.scale(1, 0.13); glow(s, 0, 0, w, [0, "#b9b294aa"], [1, "#b9b29400"]); s.restore(); }
    }
  }, false)));
  const shore = k.layer(L, 120, R, B, p => {
    const s = p.c, base = Math.max(300, B - 40);
    for (const side of [-1, 1]) {
      const edge = side < 0 ? L : R;
      for (const [d, y, w, h] of [[30, base, 210, 150], [190, base + 20, 130, 80], [300, base + 34, 90, 44]] as const) {
        const x = edge - side * d;
        shape(s, "#1a1f1b", [x - w, y + h], [x - w * 0.7, y - h * 0.2], [x - w * 0.2, y - h * 0.62], [x + w * 0.35, y - h * 0.5], [x + w * 0.8, y], [x + w, y + h]);
        p.spray(q => shape(q, fade(q, 0, y - h * 0.6, 0, y + h * 0.3, [0, "#6b6e55cc"], [1, "#6b6e5500"]), [x - w * 0.7, y - h * 0.2], [x - w * 0.2, y - h * 0.62], [x + w * 0.35, y - h * 0.5], [x + w * 0.1, y - h * 0.05]));
      }
      for (let i = 0; i < 40; i++) { const x = edge - side * rand(0, 250), y = base + rand(0, 60); line(s, i % 5 ? "#262d24" : "#6f4550", 2.4, [x, y + 20], [x + rand(-8, 8), y - rand(22, 50)]); }
    }
  });

  const bolt = (seed: number) => {
    const wander = (n: number) => { const x = Math.sin(seed * 91.7 + n * 47.3) * 43758.5; return x - Math.floor(x) - 0.5; };
    let x = (seed % 2 ? 1 : -1) * Math.min(330, R * 0.6) + wander(1) * 120, y = T - 10;
    const main: [number, number][] = [[x, y]];
    const forks: [number, number][][] = [];
    for (let i = 0; y < 10; i++) {
      x += wander(i + 2) * 74; y += 34 + wander(i + 30) * 22; main.push([x, y]);
      if (i % 4 === 2) { const f: [number, number][] = [[x, y]]; let fx = x, fy = y; for (let n = 0; n < 5; n++) { fx += (i % 8 < 4 ? 1 : -1) * 22 + wander(n + i * 7) * 24; fy += 24; f.push([fx, fy]); } forks.push(f); }
    }
    return { main, forks };
  };
  const storm = rain(k, "#cfcbb0", 130, -0.34);
  const every = 9.5;

  return t => {
    const cycle = Math.floor((t + 6) / every), since = (t + 6) % every;
    const flash = since < 1.6 ? Math.min(1, since * 7) * Math.pow(1 - since / 1.6, 1.6) : 0;
    sky();
    if (flash) { c.globalAlpha = flash * 0.42; lit(); c.globalAlpha = 1; }
    high(t * 9);
    if (flash > 0.02) {
      const { main, forks } = bolt(cycle);
      c.lineJoin = "miter"; c.globalAlpha = Math.min(1, flash * 1.7);
      line(c, "#d9d0b455", 12, ...main); line(c, bone, 4.6, ...main);
      for (const f of forks) line(c, bone, 2, ...f);
      c.globalAlpha = 1;
    }
    low(t * 17); far(); mid(); crag();
    const [fx, fy] = windows[(Math.floor(t / 7) * 5) % windows.length]!;
    if (t % 7 < 2.4) box(c, fx - 4, fy - 8, fx + 4, fy + 9, `rgba(38,34,27,${Math.min(1, (t % 7) * 3, (2.4 - (t % 7)) * 3) * 0.75})`);
    mist[0]!(t * 13);
    water();
    for (const [x, w] of [[-196, 22], [-12, 60], [40, 30], [225, 24]] as const) shimmer(c, t, "#d9a566", x, loch + 14, loch + 170, w, x);
    c.fillStyle = "#8d8c70";
    for (const r of ripples) { const near = (r.y - loch) / (B - loch); c.globalAlpha = 0.16 + 0.2 * Math.sin(t * 1.2 + r.n); if (c.globalAlpha > 0.02) c.fillRect(r.x + Math.sin(t * 0.5 + r.n) * 12, r.y, 16 + near * 70, 1.4 + near * 2.4); }
    c.globalAlpha = 0.8; mist[1]!(t * -21); c.globalAlpha = 1;
    shore();
    storm(t);
  };
};
