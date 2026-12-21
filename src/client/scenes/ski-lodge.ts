import { box, clouds, disc, fade, glow, line, pine, shape, smoke, wrap, type Scene } from "./kit";

const ink = "#1d2027", snow = "#c9c5bf", timber = "#5b3a2c", dark = "#33221e", lamp = "#ebb573";
const floor = 70;

/** Snowed in. The cable car has stopped, and swings on its wire. */
export const skiLodge: Scene = k => {
  const { c, L, R, T, B, rand } = k;
  const sky = k.layer(L, T, R, 60, p => {
    box(p.c, L, T, R, 60, fade(p.c, 0, -560, 0, 30, [0, "#23262f"], [0.55, "#444a56"], [1, "#878a8d"]));
    p.spray(s => box(s, L, T, R, 60, fade(s, 0, -540, 0, 30, [0, "#15171d"], [0.55, "#2f343f00"], [1, "#b9b3a9cc"])));
  });
  const cloud = clouds(k, 2200, -520, -200, 6, "#505663", "#333843");

  const peaks = (tops: [number, number][], base: number, rock: string, light: string, shadow: string) => k.layer(L - 40, -430, R + 40, 60, p => {
    const s = p.c;
    for (const [x, y] of tops) {
      const h = base - y;
      const jag = Array.from({ length: 9 }, (_, i) => rand(-0.035, 0.035) * (i ? 1 : 0));
      const left: [number, number][] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((d, i) => [x - h * (d * 1.05 + jag[i]!), y + h * d]);
      const right: [number, number][] = [0, 0.2, 0.4, 0.6, 0.8, 1].map((d, i) => [x + h * (d * 0.95 + jag[i + 3]! * (i ? 1 : 0)), y + h * d]);
      shape(s, rock, ...left, ...right.reverse());
      shape(s, light, [x, y], ...left.slice(1, 4), [x - h * 0.34, y + h * 0.44], [x - h * 0.26, y + h * 0.56], [x - h * 0.15, y + h * 0.4], [x - h * 0.06, y + h * 0.5], [x + h * 0.02, y + h * 0.26]);
      shape(s, shadow, [x, y], [x + h * 0.02, y + h * 0.26], [x + h * 0.08, y + h * 0.42], [x + h * 0.17, y + h * 0.34], [x + h * 0.3, y + h * 0.46], ...right.slice(3, 5));
    }
    p.spray(q => box(q, L - 40, -430, R + 40, 60, fade(q, 0, -150, 0, 30, [0, "#9a9a9900"], [1, "#9a9a99"])));
  });
  const far = peaks([[-720, -220], [-500, -300], [-250, -250], [120, -290], [380, -330], [640, -260], [860, -220]], 40, "#5b616c", "#a9aaab", "#757a83");
  const near = peaks([[-640, -250], [-390, -370], [330, -310], [560, -400], [800, -280]], 60, "#3f4550", snow, "#7f848c");

  const trees = (y: number, min: number, max: number, count: number, colour: string, white: string, clear = 0) => k.layer(L - 60, y - max - 10, R + 60, y + 40, p => {
    const list = Array.from({ length: count }, () => ({ x: rand(L - 40, R + 40), y: y + rand(-8, 14), h: rand(min, max) })).filter(o => Math.abs(o.x) > clear).sort((a, b) => a.y - b.y);
    for (const o of list) pine(p.c, o.x, o.y, o.h, colour, white);
    p.spray(q => box(q, L - 60, y - max, R + 60, y + 40, fade(q, 0, y - max * 0.5, 0, y + 30, [0, "#7b808800"], [1, "#7b8088"])));
  });
  const forest = trees(34, 60, 120, 110, "#3a414a", "#8d9196");
  const firs = trees(58, 120, 210, 46, "#262b32", "#a9abac", 330);

  const lodge = k.layer(-400, -330, 400, floor + 12, p => {
    const s = p.c;
    // Chimney
    box(s, 128, -300, 178, -150, "#6d6a68");
    for (let i = 0; i < 26; i++) { s.fillStyle = i % 2 ? "#827d78" : "#565556"; s.beginPath(); s.roundRect(129 + (i % 3) * 16, -292 + Math.floor(i / 3) * 14, 14, 11, 3); s.fill(); }
    s.fillStyle = snow; s.beginPath(); s.roundRect(120, -312, 66, 16, 8); s.fill();
    // Timber face under a wide gable
    shape(s, timber, [-300, floor], [-300, -92], [0, -246], [300, -92], [300, floor]);
    for (let y = -236; y < floor; y += 13) { const half = Math.min(300, (y + 246) * 1.94); line(s, "#4a2e24", 2, [-half, y], [half, y]); }
    p.spray(q => shape(q, fade(q, 0, -246, 0, 30, [0, "#1c1412"], [0.4, "#1c141299"], [1, "#d9925833"]), [-300, floor], [-300, -92], [0, -246], [300, -92], [300, floor]));
    // Stone footing
    box(s, -306, 10, 306, floor, "#6b6766");
    for (let i = 0; i < 110; i++) { s.fillStyle = ["#7f7a76", "#5a5859", "#8f8983"][i % 3]!; s.beginPath(); s.roundRect(-304 + (i % 28) * 22 + (Math.floor(i / 28) % 2) * 10, 11 + Math.floor(i / 28) * 15, 20, 13, 4); s.fill(); }
    p.spray(q => box(q, -306, 10, 306, floor, fade(q, 0, 10, 0, floor, [0, "#1c1412bb"], [1, "#1c141200"])));
    const w = (x: number, y: number, wide: number, tall: number, lit = true) => {
      box(s, x - wide / 2 - 5, y - tall - 5, x + wide / 2 + 5, y + 5, dark);
      box(s, x - wide / 2, y - tall, x + wide / 2, y, lit ? lamp : "#2b2a30");
      line(s, dark, 3, [x, y - tall], [x, y]); line(s, dark, 2.4, [x - wide / 2, y - tall * 0.55], [x + wide / 2, y - tall * 0.55]);
      if (lit) for (const side of [-1, 1]) shape(s, "#8c3a34", [x + (side * wide) / 2, y - tall], [x + side * wide * 0.26, y - tall], [x + side * wide * 0.4, y], [x + (side * wide) / 2, y]);
      box(s, x - wide / 2 - 7, y + 3, x + wide / 2 + 7, y + 9, snow);
    };
    w(0, -166, 58, 40);
    for (const x of [-118, 118]) w(x, -98, 58, 34, x < 0);
    w(-34, -98, 46, 40); w(34, -98, 46, 40);
    for (const x of [-222, 222]) w(x, -34, 60, 48);
    for (const x of [-112, 112]) w(x, -34, 60, 48);
    // Balcony
    box(s, -190, -84, 190, -78, dark); box(s, -190, -64, 190, -56, dark);
    for (let x = -186; x < 190; x += 11) { box(s, x, -80, x + 5, -62, "#7a4e39"); }
    s.fillStyle = snow; s.beginPath(); s.roundRect(-194, -89, 388, 7, 4); s.fill();
    // Door, lanterns, steps
    s.fillStyle = dark; s.beginPath(); s.roundRect(-36, -36, 72, 106, [10, 10, 0, 0]); s.fill();
    box(s, -29, -29, 29, 58, "#7c3330"); line(s, dark, 2, [0, -29], [0, 58]);
    for (const x of [-15, 15]) box(s, x - 8, -20, x + 8, 4, lamp);
    s.strokeStyle = "#39483a"; s.lineWidth = 7; s.beginPath(); s.arc(0, 17, 10, 0, 7); s.stroke(); disc(s, 0, 27, 3.5, "#a94438");
    for (const x of [-54, 54]) { box(s, x - 5, -18, x + 5, -2, lamp); line(s, dark, 3, [x - 8, -19], [x, -26], [x + 8, -19]); }
    for (let i = 0; i < 3; i++) box(s, -46 - i * 9, 56 + i * 7, 46 + i * 9, 63 + i * 7, i % 2 ? "#8f8b88" : snow);
    // Skis against the wall
    for (const [x, tilt, colour] of [[-262, 5, "#8c3a34"], [-250, 8, "#8c3a34"], [262, -6, "#39483a"], [250, -9, "#39483a"]] as const) line(s, colour, 5, [x, floor - 2], [x + tilt, -14], [x + tilt * 1.6, -22]);
    // Roof, its snow and icicles
    shape(s, dark, [-352, -58], [0, -248], [352, -58], [352, -78], [0, -270], [-352, -78]);
    s.fillStyle = snow; s.beginPath(); s.moveTo(-366, -72); s.quadraticCurveTo(-372, -96, -346, -106); s.lineTo(-18, -290); s.quadraticCurveTo(0, -298, 18, -290); s.lineTo(346, -106); s.quadraticCurveTo(372, -96, 366, -72); s.lineTo(0, -266); s.fill();
    p.spray(q => shape(q, fade(q, 0, -290, 366, -80, [0, "#6f748000"], [0.25, "#6f748088"], [1, "#6f7480"]), [0, -300], [380, -110], [366, -66], [0, -262]));
    for (let i = 0; i < 46; i++) { const a = (i + 0.5) / 46 * 2 - 1, x = a * 350, y = -262 + Math.abs(a) * 190, h = rand(6, 22); shape(s, "#dcd8d0", [x - 3, y], [x + 3, y], [x, y + h]); }
    p.spray(q => { for (const x of [-54, 54]) glow(q, x, -10, 60, [0, "#f0c08099"], [1, "#f0c08000"]); });
  });

  const ground = k.layer(L, 30, R, B, p => {
    const s = p.c;
    s.fillStyle = "#9a9a9c"; s.beginPath(); s.moveTo(L, 56); s.quadraticCurveTo(-300, 40, 0, 70); s.quadraticCurveTo(320, 44, R, 54); s.lineTo(R, B); s.lineTo(L, B); s.fill();
    p.spray(q => { box(q, L, 30, R, B, fade(q, 0, 60, 0, 300, [0, "#c9c5bf"], [0.4, "#6f748044"], [1, "#2c313a"])); });
    // Window light lying on the snow
    p.spray(q => { for (const [x, w] of [[-222, 34], [-112, 34], [0, 40], [112, 34], [222, 34]] as const) shape(q, fade(q, 0, 72, 0, 190, [0, "#f0b974dd"], [1, "#f0b97400"]), [x - w, 72], [x + w, 72], [x * 1.32 + w * 1.7, 190], [x * 1.32 - w * 1.7, 190]); });
    // A line of footprints that ends halfway
    for (let i = 0; i < 17; i++) disc(s, 40 + i * 13 + (i % 2) * 9, 92 + i * i * 0.62, 3.4 + i * 0.16, "#5c616b", 1.7 + i * 0.08);
    for (const [y, a, colour] of [[170, 24, "#7c808a"], [260, 34, "#4a505b"]] as const) {
      s.fillStyle = colour;
      const bank = new Path2D(); bank.moveTo(L, B);
      for (let x = L; x <= R + 8; x += 8) bank.lineTo(x, y + Math.sin(x * 0.005 + y) * a + Math.sin(x * 0.012 + y) * a * 0.3);
      bank.lineTo(R, B);
      s.fill(bank);
      p.spray(q => { q.clip(bank); box(q, L, y - 60, R, B, fade(q, 0, y - 40, 0, y + 130, [0, y > 200 ? "#8d919a" : "#b5b3b1"], [1, "#2c313a00"])); });
    }
    p.spray(q => box(q, L, 200, R, B, fade(q, 0, 260, 0, B, [0, "#1d202700"], [1, "#1d2027"])));
  });
  const side = Math.max(430, Math.min(R - 40, 690));
  const frame = [[-side, 320, 520], [side + 10, 340, 580], [-side - 130, 330, 640], [side + 150, 330, 660]].map(([x, y, h], n) => ({
    x: x!, y: Math.max(y!, B - 60), n, draw: k.layer(-h! * 0.3, -h! * 1.1, h! * 0.3, 8, p => {
      pine(p.c, 0, 0, h!, "#191c22", "#8b9098");
      p.spray(q => box(q, -h! * 0.3, -h! * 1.1, h! * 0.3, 8, fade(q, 0, -h! * 0.7, 0, 0, [0, "#191c2200"], [1, "#191c22"])));
    }),
  }));
  const fairy = Array.from({ length: 26 }, (_, i) => ({ a: (i + 0.5) / 26 * 2 - 1, n: rand(0, 9) }));

  const puff = smoke(k, "#8f8f90", "#585d67");
  const flakes = [{ z: 0.45, n: 150 }, { z: 0.8, n: 110 }, { z: 1.7, n: 34 }].map(({ z, n }) => ({ z, list: Array.from({ length: Math.round((n * (R - L)) / 1000) }, () => ({ x: rand(L, R), y: rand(T, B), v: rand(0.8, 1.2), n: rand(0, 6.28) })) }));
  const drift = (t: number, at: number) => {
    const f = flakes[at]!;
    c.fillStyle = "#e6e1d8"; c.globalAlpha = at === 2 ? 0.7 : 0.85;
    c.beginPath();
    for (const o of f.list) {
      const y = wrap(o.y + t * 58 * f.z * o.v, T - 10, B + 10), x = wrap(o.x - t * 26 * f.z + Math.sin(t * 0.9 * o.v + o.n) * 22 * f.z, L - 10, R + 10);
      const r = 2.1 * f.z * o.v; c.moveTo(x + r, y); c.arc(x, y, r, 0, 7);
    }
    c.fill(); c.globalAlpha = 1;
  };
  const wireAt = (x: number) => -330 + (x - L) * 0.16;

  return t => {
    sky(); cloud(t * 5); far(); near();
    // Cable car, stopped, rocking in the wind
    line(c, "#2a2e36", 1.6, [L, wireAt(L)], [R, wireAt(R)]);
    const gx = Math.min(R - 130, 400), gy = wireAt(gx);
    c.save(); c.translate(gx, gy); c.rotate(Math.sin(t * 0.9) * 0.085 + Math.sin(t * 2.3) * 0.02);
    line(c, ink, 2.6, [-7, 0], [7, 0], [0, 0], [0, 28]);
    c.fillStyle = "#8c3a34"; c.beginPath(); c.roundRect(-24, 28, 48, 36, 8); c.fill();
    box(c, -18, 35, -2, 49, lamp); box(c, 2, 35, 18, 49, "#33343b");
    c.fillStyle = snow; c.beginPath(); c.roundRect(-25, 24, 50, 7, 4); c.fill();
    c.restore();
    forest(); drift(t, 0); firs();
    puff(t, 153, -304, { count: 18, life: 12, drift: -260, rise: -210, from: 0.24, to: 1 });
    lodge();
    for (const f of fairy) {
      const x = f.a * 346, y = -56 - (1 - Math.abs(f.a)) * 188 + 6 + Math.sin(t * 1.2 + f.n) * 0.8;
      c.globalAlpha = 0.65 + 0.35 * Math.sin(t * 1.7 + f.n);
      disc(c, x, y, 3.2, "#f3cd92");
    }
    c.globalAlpha = 1;
    ground(); drift(t, 1);
    for (const f of frame) { c.save(); c.translate(f.x, f.y); c.rotate(Math.sin(t * 0.7 + f.n * 1.8) * 0.007); f.draw(); c.restore(); }
    drift(t, 2);
  };
};
