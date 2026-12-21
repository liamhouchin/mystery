import { box, clouds, disc, fade, glow, line, shape, shimmer, type C, type Scene } from "./kit";

const ink = "#1f1519", plaster = "#c9a283", lamp = "#efbd7e", water = "#56614f";
const terrace = 66;

function palm(c: C, x: number, y: number, h: number, lean: number, t: number, n: number, colour: string) {
  const size = h * 0.42, wind = Math.sin(t * 0.7 + n) * 0.05 + Math.sin(t * 1.7 + n * 2) * 0.018;
  const tx = x + lean + wind * h * 0.2, ty = y - h;
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(x - h * 0.026, y); c.quadraticCurveTo(x + lean * 0.15 - h * 0.016, y - h * 0.5, tx - h * 0.011, ty);
  c.lineTo(tx + h * 0.011, ty); c.quadraticCurveTo(x + lean * 0.15 + h * 0.016, y - h * 0.5, x + h * 0.028, y); c.fill();
  c.strokeStyle = colour;
  c.lineCap = "round";
  for (let i = 0; i < 11; i++) {
    const a = -Math.PI * 1.1 + (i / 10) * Math.PI * 1.2 + wind * 1.4 + Math.sin(i * 7 + n) * 0.07;
    const reach = size * (0.86 + 0.14 * Math.sin(i * 3.1 + n));
    const mx = tx + Math.cos(a) * reach * 0.62, my = ty + Math.sin(a) * reach * 0.62 - reach * 0.1;
    const ex = tx + Math.cos(a) * reach, ey = ty + Math.sin(a) * reach + reach * (0.34 + wind + Math.sin(t * 1.3 + i + n) * 0.025);
    c.lineWidth = h * 0.008;
    c.beginPath(); c.moveTo(tx, ty); c.quadraticCurveTo(mx, my, ex, ey); c.stroke();
    c.lineWidth = h * 0.0042;
    c.beginPath();
    for (let j = 2; j <= 15; j++) {
      const s = j / 15, q = 1 - s;
      const px = q * q * tx + 2 * q * s * mx + s * s * ex, py = q * q * ty + 2 * q * s * my + s * s * ey;
      const dx = 2 * q * (mx - tx) + 2 * s * (ex - mx), dy = 2 * q * (my - ty) + 2 * s * (ey - my), d = Math.hypot(dx, dy) || 1;
      const leaf = reach * 0.21 * Math.sin(Math.PI * (0.14 + s * 0.8));
      for (const side of [-1, 1]) { c.moveTo(px, py); c.lineTo(px + (dx / d) * leaf * 0.65 - (dy / d) * leaf * side * 0.6, py + (dy / d) * leaf * 0.65 + (dx / d) * leaf * side * 0.6 + leaf * 0.34); }
    }
    c.stroke();
  }
  disc(c, tx, ty + h * 0.008, h * 0.026, colour);
}

/** Dusk in the hills. There is a premiere on across town. */
export const hollywood: Scene = k => {
  const { c, L, R, T, B, rand } = k;
  const sky = k.layer(L, T, R, 80, p => {
    box(p.c, L, T, R, 80, fade(p.c, 0, -560, 0, 20, [0, "#3a2434"], [0.42, "#7a3f47"], [0.75, "#b9634f"], [1, "#dc9b6c"]));
    p.spray(s => box(s, L, T, R, 80, fade(s, 0, -540, 0, 20, [0, "#271a28"], [0.45, "#54304000"], [0.8, "#dc9b6c22"], [1, "#efc08a"])));
  });
  const high = clouds(k, 2100, -500, -200, 8, "#a5564c", "#6b3645");
  const low = clouds(k, 2500, -320, -90, 7, "#d38a63", "#a5514b");
  const ridge = (x: number, n: number) => (n ? -14 : -70) + Math.sin(x * 0.0052 + n * 2) * 34 + Math.sin(x * 0.0137 + n) * 15 + Math.sin(x * 0.041) * 4;
  const hill = (n: number, colour: string, light: string) => k.layer(L, -170, R, 90, p => {
    p.c.fillStyle = colour; p.c.beginPath(); p.c.moveTo(L, 90);
    for (let x = L; x <= R + 5; x += 5) p.c.lineTo(x, ridge(x, n));
    p.c.lineTo(R + 5, 90); p.c.fill();
    p.spray(s => box(s, L, -170, R, 90, fade(s, 0, -110, 0, 80, [0, light + "00"], [1, light])));
  });
  const back = hill(0, "#7a4448", "#b46d58"), front = hill(1, "#51303a", "#7f4a48");
  const town = Array.from({ length: 130 }, () => { const x = rand(L, R), n = rand() < 0.4 ? 0 : 1; return { x, y: ridge(x, n) + rand(12, n ? 70 : 46), n: rand(0, 9), r: rand(0.8, 1.9) }; });
  const beam = k.layer(-90, -760, 90, 4, p => p.spray(s => shape(s, fade(s, 0, 0, 0, -740, [0, "#f3d5a4bb"], [0.5, "#f3d5a444"], [1, "#f3d5a400"]), [-3, 0], [3, 0], [80, -750], [-80, -750]), false));

  const house = k.layer(-430, -200, 440, terrace + 6, p => {
    const s = p.c;
    // Upper floor, set back on the right
    box(s, 110, -122, 400, -34, "#8a5c50");
    box(s, 124, -108, 384, -42, lamp);
    for (const x of [124, 176, 228, 280, 332, 384]) box(s, x - 2, -110, x + 2, -40, ink);
    shape(s, plaster, [92, -138], [424, -138], [424, -122], [92, -122]);
    box(s, 92, -124, 424, -121, "#7a4c44");
    // Ground floor: one long wall of glass
    box(s, -340, -28, 400, terrace, "#7a4c46");
    box(s, -328, -20, 388, terrace - 4, lamp);
    p.spray(q => { box(q, -328, -20, 388, terrace, fade(q, 0, -20, 0, terrace, [0, "#fbdba566"], [0.5, "#c9794f22"], [1, "#a5523f99"])); box(q, 124, -108, 384, -42, fade(q, 0, -108, 0, -42, [0, "#fbdba566"], [1, "#a5523f88"])); });
    // Inside: pictures, lamps, sofas, piano
    box(s, -250, 0, -214, 26, "#8c3a3b"); box(s, -246, 4, -218, 22, "#d8a27a");
    box(s, 250, -2, 304, 30, "#39483a"); disc(s, 277, 14, 9, "#c9794f");
    for (const x of [-190, -20, 214, 340]) { line(s, ink, 2, [x, 60], [x, 34]); shape(s, "#fdeac5", [x - 7, 20], [x + 7, 20], [x + 12, 36], [x - 12, 36]); }
    for (const [x, w, colour] of [[-150, 104, "#6d2f35"], [32, 62, "#6d2f35"], [232, 88, "#39483a"]] as const) { s.fillStyle = colour; s.beginPath(); s.roundRect(x, 40, w, 24, 7); s.fill(); s.beginPath(); s.roundRect(x - 6, 45, 14, 19, 5); s.fill(); s.beginPath(); s.roundRect(x + w - 8, 45, 14, 19, 5); s.fill(); }
    shape(s, ink, [-312, 40], [-262, 40], [-254, 46], [-312, 46]); shape(s, ink, [-310, 40], [-262, 38], [-276, 12], [-304, 20]); line(s, ink, 2.5, [-306, 46], [-306, 62]); line(s, ink, 2.5, [-264, 46], [-264, 62]);
    for (let x = -328; x <= 390; x += 59.6) box(s, x - 2, -22, x + 2, terrace, ink);
    // Low roof, thrown well forward
    shape(s, plaster, [-420, -48], [410, -48], [410, -30], [-420, -30]);
    box(s, -420, -31, 410, -27, "#7a4c44");
    p.spray(q => { box(q, -420, -48, 410, -30, fade(q, -420, 0, 410, 0, [0, "#7a4c4400"], [1, "#7a4c44cc"])); box(q, 92, -138, 424, -122, fade(q, 92, 0, 424, 0, [0, "#7a4c4400"], [1, "#7a4c44cc"])); });
    line(s, ink, 3.5, [-404, -27], [-404, terrace]);
    // Stone chimney wall
    box(s, 92, -176, 152, terrace, "#7d5a50");
    for (let row = 0; row < 24; row++) for (let i = 0; i < 4; i++) { s.fillStyle = ["#93695a", "#6a4a46", "#a67a66", "#7a564d"][(row * 3 + i * 5) % 4]!; s.beginPath(); s.roundRect(93 + i * 15 - (row % 2) * 5, -175 + row * 10, 13.5, 8.6, 2.5); s.fill(); }
    p.spray(q => box(q, 92, -176, 152, terrace, fade(q, 92, 0, 152, 0, [0, "#f0bd8833"], [0.4, "#1f151900"], [1, "#1f1519cc"])));
  });

  const garden = k.layer(L, 40, R, B, p => {
    const s = p.c;
    box(s, L, terrace, R, B, "#7b4d47");
    p.spray(q => { box(q, L, terrace, R, B, fade(q, 0, terrace, 0, 330, [0, "#d9936a99"], [0.4, "#7b4d4700"], [1, ink])); });
    for (let i = -14; i <= 14; i++) line(s, "#4d2f3455", 1.6, [i * 62, terrace], [i * 150, B]);
    for (const y of [82, 104, 292, 350, 430]) line(s, "#4d2f3455", 1.6, [L, y], [R, y]);
    // Pool
    shape(s, "#d8ac8a", [-286, 112], [286, 112], [440, 274], [-440, 274]);
    shape(s, "#2f3a39", [-276, 118], [276, 118], [420, 264], [-420, 264]);
    shape(s, water, [-272, 126], [272, 126], [414, 264], [-414, 264]);
    p.spray(q => { q.beginPath(); q.moveTo(-272, 126); q.lineTo(272, 126); q.lineTo(414, 264); q.lineTo(-414, 264); q.clip(); box(q, -420, 120, 420, 264, fade(q, 0, 126, 0, 264, [0, "#e0a87a99"], [0.35, "#7d8b7966"], [1, "#263130"])); for (const x of [-300, -100, 100, 300]) glow(q, x, 246, 110, [0, "#d9d2a588"], [1, "#d9d2a500"]); });
    // Loungers
    for (const side of [-1, 1]) for (const x of [350, 412]) { const at = side * x; shape(s, "#e2c3a0", [at - side * 28, 116], [at + side * 10, 116], [at + side * 26, 97], [at + side * 30, 100], [at + side * 14, 121], [at - side * 28, 121]); line(s, ink, 2, [at - side * 22, 121], [at - side * 22, 130]); line(s, ink, 2, [at + side * 10, 121], [at + side * 10, 130]); }
    // One glass left on the edge
    line(s, "#f0d9b5", 1.8, [196, 110], [196, 101]); shape(s, "#f0d9b5", [190, 92], [202, 92], [196, 102]); line(s, "#f0d9b5", 1.8, [192, 111], [200, 111]);
    // Agaves and dark planting
    for (const side of [-1, 1]) {
      const edge = side < 0 ? L : R;
      for (const [d, y, size] of [[40, Math.max(300, B - 40), 170], [190, Math.max(330, B - 10), 130], [10, 200, 90]] as const) {
        const x = edge - side * d;
        for (let i = 0; i < 15; i++) { const a = -Math.PI * (0.04 + (i / 14) * 0.92), r = size * (0.75 + 0.25 * Math.sin(i * 5)); shape(s, i % 2 ? "#2a1d20" : ink, [x - size * 0.07, y + 20], [x + Math.cos(a) * r * 0.5 - size * 0.05, y + Math.sin(a) * r * 0.56], [x + Math.cos(a) * r, y + Math.sin(a) * r], [x + Math.cos(a) * r * 0.5 + size * 0.05, y + Math.sin(a) * r * 0.48], [x + size * 0.07, y + 20]); }
      }
    }
    p.spray(q => box(q, L, 240, R, B, fade(q, 0, 290, 0, B, [0, "#1f151900"], [1, ink])));
  });

  const near = Math.max(400, Math.min(R - 60, 640));
  return t => {
    sky(); high(t * 3); low(t * 7);
    for (const [x, n] of [[-300, 0], [-236, 2.2], [330, 4]] as const) { c.save(); c.translate(x, ridge(x, 0) + 14); c.rotate(Math.sin(t * 0.24 + n) * 0.5 + 0.08); c.globalAlpha = 0.75; beam(); c.restore(); }
    c.globalAlpha = 1;
    back();
    for (const l of town) if (l.y < ridge(l.x, 1)) { c.globalAlpha = 0.55 + 0.4 * Math.sin(t * 1.3 + l.n); disc(c, l.x, l.y, l.r, "#f6d49c"); }
    c.globalAlpha = 1;
    front();
    for (const l of town) if (l.y >= ridge(l.x, 1)) { c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 1.1 + l.n); disc(c, l.x, l.y, l.r, "#f6d49c"); }
    // Cars on the canyon road
    for (let i = 0; i < 5; i++) { const x = L + ((t * 13 + i * 397) % (R - L)); c.globalAlpha = 1; disc(c, x, ridge(x, 1) + 26 + Math.sin(x * 0.02) * 7, 2, "#fff0cf"); disc(c, x - 5, ridge(x - 5, 1) + 26 + Math.sin((x - 5) * 0.02) * 7, 1.4, "#c4554a"); }
    c.globalAlpha = 1;
    for (const [x, h, lean, n] of [[-395, 190, -14, 1], [-290, 230, 18, 2], [30, 236, 12, 3], [205, 262, -16, 4], [340, 220, 14, 5], [470, 250, -10, 6]] as const) palm(c, x, 40, h, lean, t, n, "#3a232c");
    house();
    // Somebody pacing behind the glass
    const px = -170 + Math.sin(t * 0.16) * 118, step = Math.abs(Math.sin(t * 2.6)) * 1.2;
    disc(c, px, 13 - step, 4, ink, 5.4); shape(c, ink, [px - 9, 24 - step], [px - 2.5, 19 - step], [px + 2.5, 19 - step], [px + 9, 24 - step], [px + 8, 46], [px + 6, 63], [px - 6, 63], [px - 8, 46]);
    garden();
    c.save(); c.beginPath(); c.moveTo(-272, 126); c.lineTo(272, 126); c.lineTo(414, 264); c.lineTo(-414, 264); c.clip();
    for (const x of [-250, -160, -70, 20, 110, 200, 280]) shimmer(c, t, "#f0bd86", x, 130, 262, 46, x);
    c.strokeStyle = "#dfe0bd"; c.lineWidth = 1.4;
    for (let i = 0; i < 16; i++) { const y = 132 + i * 8.4; c.globalAlpha = 0.13 + (i / 16) * 0.18; c.beginPath(); for (let x = -420; x <= 420; x += 14) c.lineTo(x, y + Math.sin(x * 0.034 + t * 1.2 + i * 1.7) * (1 + i * 0.16) + Math.sin(x * 0.013 - t * 0.7 + i) * 1.4); c.stroke(); }
    c.restore(); c.globalAlpha = 1;
    palm(c, -near, B + 20, B + 340, 40, t, 7, ink);
    palm(c, near + 20, B + 20, B + 400, -54, t, 9, ink);
  };
};
