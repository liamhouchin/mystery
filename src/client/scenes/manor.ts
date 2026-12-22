import { box, clouds, disc, fade, glow, line, pine, rain, shape, shimmer, smoke, wrap, type C, type Scene } from "./kit";

const ink = "#1d161c", stone = "#6a5450", shade = "#453538", roof = "#2b2129", lamp = "#e7b06b", leaf = ["#8b3a2d", "#a9512f", "#6d2c2d"];
const floor = 44;

function pane(c: C, x: number, y: number, w: number, h: number, lit = true, arched = false) {
  const top = (grow: number) => { c.beginPath(); c.roundRect(x - w / 2 - grow, y - h - grow, w + grow * 2, h + grow * 2, arched ? [w / 2, w / 2, 0, 0] : 0); c.fill(); };
  c.fillStyle = "#8a7067"; top(3);
  c.fillStyle = lit ? lamp : "#33272f"; top(0);
  // Recessed sash, dressed sill and tied-back curtains in the larger rooms.
  box(c, x - w / 2 - 6, y + 3, x + w / 2 + 6, y + 7, "#a18370");
  box(c, x - w / 2 - 4, y + 7, x + w / 2 + 4, y + 10, "#30212b88");
  if (w > 40) {
    box(c, x - w / 2, y - h, x + w / 2, y, fade(c, 0, y - h, 0, y, [0, "#99452c88"], [0.55, "#fff2b65c"], [1, "#9b4d3144"]));
    for (const side of [-1, 1]) {
      c.save(); c.translate(x + side * w / 2, y - h); c.scale(-side, 1);
      c.fillStyle = "#783836";
      c.beginPath(); c.moveTo(0, 0); c.lineTo(15, 0);
      c.quadraticCurveTo(14, h * .42, 4, h * .63);
      c.lineTo(9, h); c.lineTo(0, h); c.fill(); c.restore();
    }
  }
  const cols = Math.max(2, Math.round(w / 11));
  for (let i = 1; i < cols; i++) line(c, "#3b2a2a", 1.6, [x - w / 2 + (w * i) / cols, y - h], [x - w / 2 + (w * i) / cols, y]);
  line(c, "#3b2a2a", 2, [x - w / 2, y - h * 0.62], [x + w / 2, y - h * 0.62]);
}

/** A wet autumn night. Someone is still walking about inside. */
export const manor: Scene = k => {
  const { c, L, R, T, B, rand } = k;
  const sky = k.layer(L, T, R, 60, p => {
    box(p.c, L, T, R, 60, fade(p.c, 0, -560, 0, 30, [0, "#231c26"], [0.5, "#4a3741"], [1, "#96695f"]));
    p.spray(s => box(s, L, T, R, 60, fade(s, 0, -540, 0, 30, [0, "#151117"], [0.55, "#33272f00"], [1, "#c08d73cc"])));
  });
  const high = clouds(k, 2000, -540, -200, 7, "#4c3943", "#271f29");
  const low = clouds(k, 2400, -400, -70, 6, "#64494c", "#35282f");

  const woods = k.layer(L, -240, R, 60, p => {
    box(p.c, L, 0, R, 60, "#3a2c33");
    for (let x = L; x < R; x += rand(16, 34)) {
      if (rand() < 0.45) pine(p.c, x, 40, rand(80, 180), "#3a2c33");
      else disc(p.c, x, 0, rand(26, 48), "#3a2c33", rand(40, 72));
    }
    p.spray(s => box(s, L, -240, R, 60, fade(s, 0, -110, 0, 30, [0, "#7a565300"], [1, "#7a5653"])));
  });

  const windows: [number, number, number, number][] = [];
  const house = k.layer(-460, -350, 460, floor + 4, p => {
    const s = p.c;
    const chimney = (x: number, top: number) => {
      box(s, x - 17, top, x + 17, -150, "#5a3a38");
      box(s, x + 6, top, x + 17, -150, "#402d30");
      box(s, x - 18, top + 13, x + 18, top + 16, "#886058");
      box(s, x - 21, top, x + 21, top + 8, "#74514a");
      for (const n of [-10, 0, 10]) box(s, x + n - 4, top - 13, x + n + 4, top, "#5a3a38");
    };
    for (const [x, y] of [[-300, -268], [-126, -288], [126, -288], [300, -268]] as const) chimney(x, y);
    // Wings and main range
    for (const side of [-1, 1]) {
      shape(s, roof, [side * 330, -132], [side * 440, -132], [side * 420, -176], [side * 330, -176]);
      box(s, Math.min(side * 330, side * 432), -134, Math.max(side * 330, side * 432), floor, shade);
    }
    shape(s, roof, [-340, -166], [340, -166], [312, -232], [-312, -232]);
    box(s, -330, -168, 330, floor, stone);
    p.spray(q => box(q, -330, -168, 330, floor, fade(q, 0, -168, 0, floor, [0, "#2b2129dd"], [0.3, "#2b212955"], [0.7, "#2b212900"], [1, "#c48a5c55"])));
    // Slate courses, a pair of dormers and the shadow under the gutter.
    for (let y = -226; y < -168; y += 9) line(s, "#79576655", 1.3, [-300, y], [300, y]);
    box(s, -330, -170, 330, -162, ink);
    for (const x of [-120, 120]) {
      shape(s, shade, [x - 20, -184], [x - 20, -214], [x, -234], [x + 20, -214], [x + 20, -184]);
      line(s, "#9b7b70", 3, [x - 24, -211], [x, -235], [x + 24, -211]);
      pane(s, x, -190, 19, 23, x < 0, true);
    }
    // Three gabled fronts
    for (const [x, w, eave, tip] of [[-232, 78, -178, -272], [232, 78, -178, -272], [0, 84, -196, -306]] as const) {
      shape(s, stone, [x - w, floor], [x - w, eave], [x, tip], [x + w, eave], [x + w, floor]);
      p.spray(q => {
        shape(q, fade(q, x - w, 0, x + w, 0, [0, "#a07f6d66"], [0.45, "#a07f6d00"], [1, "#2b2129dd"]), [x - w, floor], [x - w, eave], [x, tip], [x + w, eave], [x + w, floor]);
      });
      line(s, "#8a7067", 6, [x - w - 7, eave + 7], [x, tip - 2], [x + w + 7, eave + 7]);
      line(s, ink, 2, [x - w - 8, eave + 11], [x, tip + 3], [x + w + 8, eave + 11]);
      line(s, "#8a7067", 3, [x, tip], [x, tip - 20]);
      disc(s, x, tip - 22, 3.5, "#8a7067");
      // Alternating corner stones and a peaked lintel.
      for (const side of [-1, 1]) {
        const edge = x + side * w;
        for (let row = 0; row < 15; row++) {
          const y = floor - 15 * (row + 1);
          box(s, edge, y, edge - side * (row % 2 ? 9 : 15), y + 13, side < 0 ? "#b4947866" : "#3a29365c");
        }
      }
      line(s, "#a28270", 4, [x - 24, tip + 46], [x, tip + 29], [x + 24, tip + 46]);
      box(s, x - w, -78, x + w, -74, "#8a7067");
    }
    const w = (x: number, y: number, wide: number, tall: number, lit = true, arch = false) => { pane(s, x, y, wide, tall, lit, arch); if (lit) windows.push([x, y, wide, tall]); };
    // Bays
    for (const x of [-232, 232]) {
      w(x, -196, 24, 34, x < 0);
      w(x, -100, 78, 54);
      box(s, x - 56, -58, x + 56, floor, "#77605a");
      shape(s, roof, [x - 62, -56], [x - 48, -72], [x + 48, -72], [x + 62, -56]);
      line(s, "#8a7067", 2.5, [x - 62, -56], [x + 62, -56]);
      w(x, 18, 92, 62);
    }
    w(0, -222, 26, 38);
    w(0, -100, 88, 62);
    for (const x of [-120, 120]) { w(x, -100, 34, 46, x > 0); w(x, 14, 34, 54); }
    for (const x of [-394, 394]) { w(x, -70, 26, 38, x > 0); w(x, 14, 26, 42, x < 0); }
    // Shallow wrought-iron balcony over the front door.
    box(s, -61, -88, 61, -82, "#a18576");
    box(s, -58, -82, 58, -77, shade);
    for (let x = -54; x <= 54; x += 9) {
      line(s, ink, 2, [x, -88], [x, -111]);
      if (x % 18 === 0) disc(s, x, -112, 2.4, "#c29467");
    }
    line(s, ink, 3, [-56, -110], [56, -110]);
    // Porch and door
    box(s, -52, -56, 52, floor, "#7f675f");
    box(s, -57, -61, 57, -53, "#a0857a");
    s.fillStyle = "#2a1e20"; s.beginPath(); s.roundRect(-31, -42, 62, 90, [31, 31, 0, 0]); s.fill();
    s.fillStyle = lamp; s.beginPath(); s.arc(0, -11, 24, Math.PI, 0); s.fill();
    for (const a of [0.25, 0.5, 0.75]) line(s, "#2a1e20", 2, [0, -11], [Math.cos(Math.PI * a) * 26, -11 - Math.sin(Math.PI * a) * 26]);
    box(s, -24, -6, 24, floor, "#5a2a2c"); line(s, "#2a1e20", 2, [0, -6], [0, floor]);
    for (const side of [-1, 1]) {
      for (const y of [-1, 21]) {
        box(s, side * 5, y, side * 20, y + 17, "#391f25");
        box(s, side * 7, y + 2, side * 18, y + 15, "#743a32");
      }
      disc(s, side * 5, 19, 2, lamp);
    }
    shape(s, "#c29a7a", [-7, -48], [7, -48], [4, -37], [-4, -37]);
    for (const x of [-43, 43]) { box(s, x - 4, -26, x + 4, -12, lamp); line(s, ink, 2, [x - 6, -27], [x, -33], [x + 6, -27]); }
    // Ivy
    for (const [x, y, spread, n] of [[-306, 20, 20, 90], [-150, 30, 16, 70], [152, 16, 18, 90], [312, 30, 16, 60]] as const) {
      for (let i = 0; i < n; i++) { const up = rand(); disc(s, x + rand(-1, 1) * spread * (1.1 - up * 0.6), y - up * up * 190, rand(3, 6.5), leaf[i % 3]!); }
    }
    p.spray(q => { for (const x of [-43, 43]) glow(q, x, -18, 54, [0, "#f0bd7caa"], [1, "#f0bd7c00"]); });
  });

  const grounds = k.layer(L, 16, R, B, p => {
    const s = p.c;
    box(s, L, 34, R, B, "#352a2b");
    p.spray(q => box(q, L, 34, R, B, fade(q, 0, 40, 0, 260, [0, "#6b503f66"], [1, "#171216"])));
    // The wet drive
    s.fillStyle = "#4c3b40";
    s.beginPath(); s.moveTo(-60, floor); s.lineTo(60, floor); s.quadraticCurveTo(170, 76, 620, 80); s.lineTo(R, 84); s.lineTo(R, 178); s.quadraticCurveTo(620, 200, 540, B); s.lineTo(-540, B); s.quadraticCurveTo(-620, 200, L, 178); s.lineTo(L, 84); s.lineTo(-620, 80); s.quadraticCurveTo(-170, 76, -60, floor); s.fill();
    p.spray(q => { q.save(); q.scale(1, 0.4); glow(q, 0, 240, 520, [0, "#c98a5f88"], [0.5, "#8d625755"], [1, "#8d625700"]); q.restore(); box(q, L, 40, R, B, fade(q, 0, 120, 0, B, [0, "#17121600"], [1, "#171216"])); });
    for (const side of [-1, 1]) {
      box(s, side < 0 ? L : 74, 30, side < 0 ? -74 : R, 52, "#2b2a24");
      p.spray(q => box(q, side < 0 ? L : 74, 28, side < 0 ? -74 : R, 52, fade(q, 0, 28, 0, 52, [0, "#5d5a3eaa"], [1, "#5d5a3e00"])));
      for (const [x, r] of [[98, 21], [170, 17], [300, 23], [372, 17], [470, 25]] as const) {
        disc(s, side * x, 38, r, "#262620");
        p.spray(q => { q.beginPath(); q.arc(side * x, 38, r, 0, 7); q.clip(); glow(q, side * x - side * 8, 28, r * 1.3, [0, "#7f7148cc"], [1, "#7f714800"]); });
      }
    }
    // Three rain-slick stone steps widen towards the drive.
    for (let i = 0; i < 3; i++) {
      const half = 53 + i * 7, y = floor + i * 5;
      box(s, -half, y, half, y + 5, "#34252a");
      box(s, -half, y, half, y + 2, "#b69072");
    }
    // Round bed with an urn
    disc(s, 0, 112, 158, "#1f1b1b", 24); disc(s, 0, 106, 152, "#30302a", 20);
    p.spray(q => { q.beginPath(); q.ellipse(0, 106, 152, 20, 0, 0, 7); q.clip(); box(q, -160, 80, 160, 130, fade(q, 0, 84, 0, 120, [0, "#7f714888"], [1, "#7f714800"])); });
    shape(s, "#a48a7a", [-12, 104], [12, 104], [6, 82], [24, 66], [-24, 66], [-6, 82]);
    for (let i = 0; i < 30; i++) disc(s, rand(-26, 26), rand(50, 66), rand(4, 7), i % 4 ? "#cbb39a" : "#8b3a2d");
    for (let i = 0; i < 60; i++) { const x = rand(L, R), y = rand(150, B); disc(s, x, y, rand(3, 6), leaf[i % 3]!, 2); }
  });

  // The near tree, framing the left. Boughs are separate so they can stir.
  const trunk = Math.max(L + 40, -640);
  const tree = k.layer(L - 20, T, trunk + 260, B, p => {
    const s = p.c;
    s.fillStyle = ink;
    s.beginPath();
    s.moveTo(trunk - 60, B); s.quadraticCurveTo(trunk - 26, 60, trunk - 40, -220); s.lineTo(trunk - 60, T); s.lineTo(trunk, T);
    s.quadraticCurveTo(trunk - 6, -300, trunk + 20, -330); s.quadraticCurveTo(trunk + 90, -400, trunk + 190, -404);
    s.quadraticCurveTo(trunk + 80, -380, trunk + 24, -262); s.quadraticCurveTo(trunk + 8, 40, trunk + 60, B); s.fill();
    p.spray(q => box(q, trunk - 60, T, trunk + 60, B, fade(q, trunk - 30, 0, trunk + 40, 0, [0, "#8a5a4700"], [1, "#8a5a47aa"])));
  });
  const boughs = [[trunk + 10, -430, 150], [trunk + 150, -410, 96], [trunk - 70, -380, 130], [trunk + 90, -500, 140]].map(([x, y, r], n) => ({
    x: x!, y: y!, n,
    draw: k.layer(-r! * 1.3, -r!, r! * 1.3, r! * 0.9, p => {
      for (let i = 0; i < 120; i++) {
        const a = rand(0, 6.28), d = Math.sqrt(rand()) * r!;
        p.c.save(); p.c.translate(Math.cos(a) * d * 1.2, Math.sin(a) * d * 0.62); p.c.rotate(rand(0, 6.28));
        const z = rand(9, 17);
        shape(p.c, leaf[i % 3]!, [-z, 0], [-z * 0.3, -z * 0.45], [z, 0], [-z * 0.3, z * 0.45]);
        p.c.restore();
      }
      p.spray(q => box(q, -r! * 1.3, -r!, r! * 1.3, r!, fade(q, 0, -r! * 0.5, 0, r! * 0.7, [0, "#2b1a2200"], [1, "#2b1a22dd"])));
    }),
  }));

  const fallen = Array.from({ length: 16 }, () => ({ x: rand(L, R), y: rand(0, 900), v: rand(34, 60), s: rand(4, 7), n: rand(0, 9) }));
  const rings = Array.from({ length: 30 }, () => ({ x: rand(-460, 460), y: rand(128, Math.min(B, 330)), at: rand() }));
  const puff = smoke(k, "#6e5455", "#3a2c34");
  const wet = rain(k, "#d8bfae", 95);
  const lights = windows.filter(w => w[2] > 40);

  return t => {
    sky(); high(t * 4); low(t * 9); woods();
    puff(t, -300, -282, { count: 14, life: 13, drift: 190, rise: -190, from: 0.2, to: 0.75 });
    puff(t + 4, 126, -302, { count: 14, life: 14, drift: 210, rise: -170, from: 0.2, to: 0.7 });
    house();
    // A figure crosses a lit window now and then
    const visit = Math.floor(t / 11), [wx, wy, ww, wh] = lights[(visit * 2 + 1) % lights.length]!;
    const step = (t % 11) / 5;
    if (step < 1) {
      const x = wx - ww / 2 - 14 + step * (ww + 28), bob = Math.abs(Math.sin(t * 5)) * 1.2;
      c.save(); c.beginPath(); c.rect(wx - ww / 2, wy - wh, ww, wh); c.clip();
      const y = wy - bob;
      disc(c, x, y - 40, 5.4, ink, 7);
      shape(c, ink, [x - 2.5, y - 36], [x + 2.5, y - 36], [x + 4, y - 31], [x + 11, y - 27], [x + 13, y + 6], [x - 13, y + 6], [x - 11, y - 27], [x - 4, y - 31]);
      c.restore();
    }
    grounds();
    for (const [x, w] of [[-232, 84], [-120, 26], [0, 50], [120, 26], [232, 84]] as const) shimmer(c, t, "#dd9c62", x, 134, 300, w, x);
    c.strokeStyle = "#d8bfae"; c.lineWidth = 1.2;
    for (const r of rings) {
      const age = (t * 0.9 + r.at) % 1;
      c.globalAlpha = (1 - age) * 0.5;
      c.beginPath(); c.ellipse(r.x, r.y, 3 + age * 17, 1 + age * 4.5, 0, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    tree();
    for (const b of boughs) { c.save(); c.translate(b.x, b.y); c.rotate(Math.sin(t * 0.8 + b.n * 1.3) * 0.022 + Math.sin(t * 2.1 + b.n) * 0.006); b.draw(); c.restore(); }
    for (const f of fallen) {
      const y = wrap(f.y + t * f.v, T, B), x = wrap(f.x + t * 22 + Math.sin(t * 1.1 + f.n) * 34, L - 20, R + 20);
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.6 + f.n) * 1.4); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(t * 1.9 + f.n)));
      shape(c, leaf[Math.floor(f.n) % 3]!, [-f.s, 0], [0, -f.s * 0.6], [f.s, 0], [0, f.s * 0.6]); c.restore();
    }
    wet(t);
  };
};
