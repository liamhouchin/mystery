import { box, clouds, disc, fade, glow, line, shape, smoke, wrap, type C, type Scene } from "./kit";

const ink = "#17181f", stone = "#8b7f78", trim = "#c2b19c", lamp = "#ebb573", red = "#7a3238", snow = "#d3cec7";
const roof = 74;

/** A figure in silhouette, feet at x, y: evening dress or a dinner suit. */
function person(c: C, x: number, y: number, h: number, dress: boolean, colour = ink) {
  const at = (dx: number, dy: number): [number, number] => [x + dx * h, y - dy * h];
  disc(c, x, y - h * 0.92, h * 0.058, colour, h * 0.074);
  const body: [number, number][] = [at(-0.025, 0.87), at(0.025, 0.87), at(0.035, 0.83), at(0.105, 0.8), at(0.115, 0.62), at(0.06, 0.55)];
  if (dress) shape(c, colour, ...body, at(0.085, 0.42), at(0.09, 0.2), at(0.15, 0.04), at(-0.15, 0.04), at(-0.09, 0.2), at(-0.085, 0.42), at(-0.06, 0.55), at(-0.115, 0.62), at(-0.105, 0.8), at(-0.035, 0.83));
  else shape(c, colour, ...body, at(0.085, 0.42), at(0.075, 0), at(0.015, 0), at(0, 0.4), at(-0.015, 0), at(-0.075, 0), at(-0.085, 0.42), at(-0.06, 0.55), at(-0.115, 0.62), at(-0.105, 0.8), at(-0.035, 0.83));
}

/** New Year's Eve, forty floors up. The party goes on; the city glitters behind it. */
export const penthouse: Scene = k => {
  const { c, L, R, T, B, rand } = k;
  const sky = k.layer(L, T, R, B, p => {
    box(p.c, L, T, R, B, fade(p.c, 0, -560, 0, 200, [0, "#1d2029"], [0.5, "#3b404e"], [1, "#8a7a78"]));
    p.spray(s => box(s, L, T, R, B, fade(s, 0, -540, 0, 200, [0, "#12141b"], [0.5, "#2a2e3a00"], [1, "#c7987eaa"])));
    for (let i = 0; i < 60; i++) disc(p.c, rand(L, R), rand(T, -260), rand(0.7, 1.6), "#cfc6b8");
    p.spray(s => glow(s, -330, -330, 190, [0, "#d8cdb866"], [1, "#d8cdb800"]), false);
    disc(p.c, -330, -330, 50, "#d8cdb8");
    p.spray(s => { s.beginPath(); s.arc(-330, -330, 50, 0, 7); s.clip(); box(s, -380, -380, -280, -280, fade(s, -360, -360, -290, -290, [0, "#8f8a8600"], [1, "#8f8a86"])); });
  });
  const cloud = clouds(k, 2200, -520, -170, 6, "#474b59", "#292d38");

  // The city: three depths of towers, windows lit at random.
  type Light = { x: number; y: number; w: number; h: number; n: number };
  const blinkers: Light[][] = [];
  const city = (tone: string, haze: string, low: number, high: number, wide: [number, number], pane: number, dim: string) => {
    const lights: Light[] = [];
    blinkers.push(lights);
    return k.layer(L - 40, -430, R + 40, B, p => {
      const s = p.c;
      box(s, L - 40, -low, R + 40, B, tone); // no gaps between towers
      for (let x = L - 40; x < R + 40;) {
        const w = rand(...wide), top = -rand(low, high), steps = Math.floor(rand(0, 3.4));
        let y = top, half = w * (0.5 - steps * 0.1);
        for (let i = 0; i <= steps; i++) { box(s, x + w / 2 - half, y, x + w / 2 + half, B, tone); y += rand(16, 34); half += w * 0.1; }
        if (steps > 1) line(s, tone, 3, [x + w / 2, top - rand(18, 46)], [x + w / 2, top]);
        else if (rand() < 0.45) { // a water tank
          const tx = x + w * rand(0.3, 0.7), size = Math.min(11, w * 0.14);
          for (const leg of [-0.7, 0.7]) line(s, tone, 1.6, [tx + leg * size, top], [tx + leg * size, top - size]);
          box(s, tx - size, top - size * 2.6, tx + size, top - size, tone);
          shape(s, tone, [tx - size * 1.2, top - size * 2.6], [tx, top - size * 3.6], [tx + size * 1.2, top - size * 2.6]);
        }
        const gapX = pane * 2.3, gapY = pane * 3.1;
        for (let wy = top + 12 + steps * 26; wy < 210; wy += gapY) for (let wx = x + pane * 1.3; wx < x + w - pane * 1.6; wx += gapX) {
          if (rand() > 0.3) continue;
          box(s, wx, wy, wx + pane, wy + pane * 1.6, dim);
          if (rand() < 0.07) lights.push({ x: wx, y: wy, w: pane, h: pane * 1.6, n: rand(0, 40) });
        }
        x += w + rand(-4, 7);
      }
      p.spray(q => box(q, L - 40, -430, R + 40, B, fade(q, 0, -170, 0, 170, [0, haze + "00"], [1, haze])));
    });
  };
  const far = city("#4d5160", "#a58a82", 90, 250, [34, 74], 3, "#b79473");
  const landmarks = k.layer(-620, -500, 620, B, p => {
    const s = p.c, tone = "#3c4050";
    // One stepped tower with a needle, one with a ribbed crown
    for (const [w, y] of [[58, -40], [46, -210], [34, -272], [22, -304], [11, -330]] as const) box(s, 388 - w, y, 388 + w, B, tone);
    shape(s, tone, [380, -328], [388, -410], [396, -328]);
    for (const [w, y] of [[50, 0], [38, -170]] as const) box(s, -470 - w, y, -470 + w, B, tone);
    for (let i = 0; i < 5; i++) { s.fillStyle = i % 2 ? "#5b5f6e" : tone; s.beginPath(); s.ellipse(-470, -168 - i * 15, 36 - i * 7, 36 - i * 3, 0, Math.PI, 0); s.fill(); }
    shape(s, tone, [-475, -245], [-470, -330], [-465, -245]);
    for (const [x, w, top] of [[388, 40, -196], [-470, 32, -150]] as const) for (let wx = x - w; wx < x + w; wx += 11) for (let wy = top; wy < 200; wy += 13) if (rand() < 0.42) box(s, wx + 2, wy, wx + 6, wy + 7, "#cfa274");
    p.spray(q => box(q, -620, -500, 620, B, fade(q, 0, -120, 0, 180, [0, "#8f7a7a00"], [1, "#8f7a7a"])));
  });
  const near = city("#292c38", "#5a4c55", 20, 130, [70, 140], 5, "#d9a468");

  // The top of the building, and the terrace we are looking at.
  const panes: [number, number, number, number][] = [];
  const top = k.layer(-460, -330, 460, B, p => {
    const s = p.c;
    // Water tank behind
    for (const x of [214, 238, 262]) line(s, ink, 4, [x, -76], [x, -150]);
    line(s, ink, 2, [214, -84], [262, -140]); line(s, ink, 2, [262, -84], [214, -140]);
    box(s, 206, -206, 270, -148, "#5b423b"); for (const y of [-196, -178, -160]) box(s, 205, y, 271, y + 3, ink);
    shape(s, ink, [200, -205], [238, -236], [276, -205]);
    // Wings, then a stepped centre
    box(s, -340, -84, 340, roof, stone);
    box(s, -190, -170, 190, roof, stone);
    box(s, -150, -198, 150, -168, stone); box(s, -104, -220, 104, -196, stone); box(s, -54, -240, 54, -218, stone);
    line(s, trim, 4, [0, -240], [0, -318]);
    p.spray(q => {
      box(q, -340, -240, 340, roof, fade(q, -340, 0, 340, 0, [0, "#d6b69a66"], [0.4, "#4a424a00"], [1, "#2b2a34dd"]));
      box(q, -340, -240, 340, roof, fade(q, 0, -240, 0, -60, [0, "#2b2a34aa"], [1, "#2b2a3400"]));
    });
    for (const [x0, x1, y] of [[-346, -190, -86], [190, 346, -86], [-196, 196, -172], [-155, 155, -200], [-108, 108, -222], [-58, 58, -242]] as const) { box(s, x0, y, x1, y + 6, trim); box(s, x0, y - 4, x1, y, snow); }
    // Sunburst over the middle window
    for (let i = 0; i <= 10; i++) { const a = Math.PI + (i / 10) * Math.PI; line(s, trim, 2.2, [Math.cos(a) * 12, -166 + 26 + Math.sin(a) * 8], [Math.cos(a) * 62, -140 + Math.sin(a) * 26]); }
    // Tall windows
    const pane = (x0: number, x1: number, y: number) => {
      box(s, x0 - 4, y - 4, x1 + 4, roof, "#4a3a3a");
      box(s, x0, y, x1, roof, lamp);
      p.spray(q => box(q, x0, y, x1, roof, fade(q, 0, y, 0, roof, [0, "#f7dba899"], [0.6, "#f7dba800"], [1, "#a5523f88"])));
      const n = Math.max(2, Math.round((x1 - x0) / 24));
      for (let i = 1; i < n; i++) line(s, "#4a3a3a", 2, [x0 + ((x1 - x0) * i) / n, y], [x0 + ((x1 - x0) * i) / n, roof]);
      line(s, "#4a3a3a", 2, [x0, y + 24], [x1, y + 24]);
      panes.push([x0, y, x1, roof]);
    };
    pane(-172, -72, -124); pane(-54, 54, -124); pane(72, 172, -124);
    pane(-322, -208, -54); pane(208, 322, -54);
    for (const x of [-63, 63, -181, 181]) { for (const d of [-5, 0, 5]) line(s, trim, 1.6, [x + d, -160], [x + d, roof]); }
    // Chandeliers and drapes
    for (const x of [0, -122, 122]) { line(s, "#6b4438", 1.4, [x, -124], [x, -92]); for (const [w, y] of [[20, -92], [14, -86], [8, -80]] as const) box(s, x - w, y, x + w, y + 4, "#fbe8c2"); }
    for (const [x0, , x1] of panes) for (const [x, side] of [[x0, 1], [x1, -1]] as const) shape(s, red, [x, x0 < -200 || x0 > 200 ? -54 : -124], [x + side * 15, x0 < -200 || x0 > 200 ? -54 : -124], [x + side * 7, 20], [x + side * 10, roof], [x, roof]);
  });
  const facade = k.layer(-470, roof - 26, 470, B, p => {
    const s = p.c;
    // Snowy terrace floor, parapet and the building falling away below
    box(s, -400, roof, 400, roof + 16, "#a59c98");
    box(s, -412, roof + 34, 412, B, "#6d625f");
    for (let x = -403; x < 380; x += 44) {
      box(s, x, 128, x + 14, B, "#8b7f78");
      for (let y = 134; y < B; y += 38) box(s, x + 18, y, x + 40, y + 25, rand() < 0.4 ? lamp : "#2b2a34");
    }
    p.spray(q => { box(q, -412, roof + 34, 412, B, fade(q, 0, 110, 0, Math.max(380, B * 0.8), [0, "#17181f33"], [1, ink])); box(q, -412, roof + 34, 412, B, fade(q, -412, 0, 412, 0, [0, "#d6b69a44"], [0.4, "#17181f00"], [1, "#17181fbb"])); });
    box(s, -420, roof + 14, 420, roof + 40, stone);
    for (let x = -408; x < 410; x += 17) box(s, x, roof + 19, x + 8, roof + 34, "#4f484b");
    box(s, -426, roof + 38, 426, roof + 45, trim);
    s.fillStyle = snow; s.beginPath(); s.roundRect(-424, roof + 8, 848, 8, 4); s.fill();
    p.spray(q => { for (const x of [-265, -122, 0, 122, 265]) glow(q, x, roof + 14, 78, [0, "#f0bd7c88"], [1, "#f0bd7c00"]); });
    // Clipped trees in tubs
    for (const x of [-386, -196, 196, 386]) {
      box(s, x - 9, roof - 2, x + 9, roof + 14, red);
      line(s, ink, 3, [x, roof], [x, roof - 10]);
    }
  });
  const topiary = [-386, -196, 196, 386].map(x => k.layer(x - 24, roof - 66, x + 24, roof - 2, p => {
    for (const [y, r] of [[-16, 15], [-37, 11], [-53, 7]] as const) { disc(p.c, x, roof + y, r, "#2e3630"); disc(p.c, x - 2, roof + y - r * 0.6, r * 0.72, snow, r * 0.34); }
  }));

  const puff = smoke(k, "#8d868a", "#4b4a57");
  const vents = [L + (R - L) * 0.09, R - (R - L) * 0.07];
  const bulbs = Array.from({ length: 34 }, (_, i) => ({ a: i / 33, n: rand(0, 9) }));
  const flakes = [0.5, 0.85, 1.5].map(z => ({ z, list: Array.from({ length: Math.round(((R - L) * 0.075) / z) }, () => ({ x: rand(L, R), y: rand(T, B), v: rand(0.8, 1.2), n: rand(0, 6.28) })) }));
  const snowfall = (t: number, { z, list }: (typeof flakes)[number]) => {
    c.fillStyle = "#e6e1d8"; c.globalAlpha = 0.75; c.beginPath();
    for (const f of list) {
      const x = wrap(f.x - t * 12 * z + Math.sin(t * 0.8 * f.v + f.n) * 20 * z, L - 10, R + 10), y = wrap(f.y + t * 36 * z * f.v, T - 10, B + 10), r = 1.9 * z * f.v;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, 7);
    }
    c.fill(); c.globalAlpha = 1;
  };
  const twinkle = (t: number, lights: Light[], off: string) => { c.fillStyle = off; for (const w of lights) if (Math.sin(t * 0.21 + w.n) > 0.2) c.fillRect(w.x - 0.5, w.y - 0.5, w.w + 1, w.h + 1); };

  const airship = k.layer(-92, -34, 92, 40, p => {
    const s = p.c;
    for (const y of [-1, 1]) shape(s, red, [-84, y * 25], [-58, y * 14], [-48, 0], [-76, 0]);
    disc(s, 0, 0, 80, "#a3989a", 21);
    p.spray(q => { q.beginPath(); q.ellipse(0, 0, 80, 21, 0, 0, 7); q.clip(); box(q, -80, -22, 80, 22, fade(q, 0, -14, 0, 20, [0, "#e0c8b0aa"], [0.4, "#4b4a5700"], [1, "#2b2a34"])); });
    for (const y of [-9, 0, 9]) { s.strokeStyle = "#4b4a5766"; s.lineWidth = 1; s.beginPath(); s.moveTo(-78, 0); s.quadraticCurveTo(0, y * 2, 79, 0); s.stroke(); }
    s.fillStyle = ink; s.beginPath(); s.roundRect(-8, 19, 42, 10, 4); s.fill();
    for (const x of [-3, 6, 15, 24]) box(s, x, 21, x + 5, 25, lamp);
  });

  return t => {
    sky(); cloud(t * 5);
    const ax = wrap(-150 + t * 11, L - 120, R + 120), ay = -296 + Math.sin(t * 0.3) * 6;
    airship(ax, ay);
    if (t % 1.6 < 0.8) disc(c, ax - 82, ay, 2.2, "#c4554a");
    far(); twinkle(t, blinkers[0]!, "#565867"); landmarks();
    c.globalAlpha = 0.4 + 0.6 * Math.pow(Math.max(0, Math.sin(t * 1.5)), 2); disc(c, 388, -411, 3, "#d0605a"); c.globalAlpha = 1;
    snowfall(t, flakes[0]!);
    vents.forEach((x, i) => puff(t + i * 5, x, 20, { count: 13, life: 11, drift: -80, rise: -170, from: 0.14, to: 0.7 }));
    near(); twinkle(t, blinkers[1]!, "#30323e");
    top();
    // Couples dancing, each on their own small circle
    c.save(); c.beginPath(); for (const [x0, y0, x1, y1] of panes) c.rect(x0, y0, x1 - x0, y1 - y0); c.clip();
    for (const [x, h, n] of [[-132, 84, 0], [-24, 88, 2], [30, 82, 4.4], [118, 86, 1.2], [-262, 82, 3.1]] as const) {
      const turn = t * 0.75 + n, sway = Math.sin(t * 1.5 + n) * 0.045, gap = 5 + 5 * Math.cos(turn);
      c.save(); c.translate(x + Math.sin(turn * 0.5) * 16, roof - 2); c.rotate(sway);
      person(c, -gap, 0, h, false, "#241c22"); person(c, gap, 0, h * 0.93, true, Math.sin(turn) > 0 ? red : "#4b2a30");
      line(c, "#241c22", 3, [-gap, -h * 0.72], [gap, -h * 0.7]);
      c.restore();
    }
    // One guest who isn't dancing, watching from the far window
    person(c, 276 + Math.sin(t * 0.2) * 7, roof - 2, 88, false, "#1c161b");
    c.restore();
    facade();
    topiary.forEach((tree, i) => { const x = [-386, -196, 196, 386][i]!; c.save(); c.translate(x, roof); c.rotate(Math.sin(t * 0.9 + i) * 0.018); c.translate(-x, -roof); tree(); c.restore(); });
    for (const b of bulbs) {
      const x = -412 + b.a * 824, y = -8 + Math.sin(((b.a * 4) % 1) * Math.PI) * 20 + Math.sin(t * 0.9 + b.a * 9) * 1.2;
      c.globalAlpha = 0.7 + 0.3 * Math.sin(t * 1.6 + b.n); disc(c, x, y, 3, "#f8d79d");
    }
    c.globalAlpha = 1;
    for (const x of [-412, -206, 0, 206, 412]) if (x) line(c, ink, 2.4, [x, roof + 10], [x, -10]);
    snowfall(t, flakes[1]!); snowfall(t, flakes[2]!);
  };
};
