import { box, clouds, disc, fade, glow, hills, joined, line, pine, shape, smoke, wrap, type C, type Scene } from "./kit";

const ink = "#141613", iron = "#222923", red = "#6b2b30", bone = "#c9b593", lamp = "#e3ad69";
const rail = 74;

function wheel(c: C, x: number, y: number, r: number, turn: number, spokes: number) {
  disc(c, x, y, r, ink);
  c.strokeStyle = red; c.lineWidth = r * 0.13;
  c.beginPath(); c.arc(x, y, r * 0.8, 0, 7); c.stroke();
  c.beginPath();
  for (let i = 0; i < spokes; i++) {
    const a = turn + (i / spokes) * Math.PI * 2;
    c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78);
  }
  c.lineWidth = r * 0.09;
  c.stroke();
  disc(c, x, y, r * 0.2, red);
}

// Side profiles drawn once into the carriage layers. Origin is at the sill.
function passenger(c: C, x: number, sill: number, style: "bun" | "hat" | "waves" | "driver", facing: number, tilt: number) {
  c.save();
  c.translate(x, sill);
  c.scale(facing, 1);
  c.fillStyle = style === "driver" ? ink : "#2b1b19";
  const fill = (d: string) => c.fill(new Path2D(d));
  // Sloping coat shoulders, a neck, then the jaw and nose.
  fill("M-11 0 Q-10 -7 -5 -9 Q-2 -10 -3 -16 L2 -15 Q1 -11 5 -9 Q10 -7 11 0 Z");
  c.translate(0, -14);
  c.rotate(tilt);
  fill("M-3 2 C-4 -2 -7 -3 -5 -8 C-3 -13 5 -12 5 -6 L7 -3 L5.4 -2.6 Q5 1 3 1 L0 1 L-1 3 Z");
  switch (style) {
    case "hat":
      fill("M-6 -7 Q-6 -15 -4 -15 Q-2 -14 3 -15 Q5 -15 6 -8 Q12 -8 10 -7 Q2 -5 -10 -6 Q-11 -7 -6 -7");
      break;
    case "bun":
      fill("M-4 0 C-13 -1 -11 -8 -7 -8 Q-4 -15 3 -11 Q8 -8 4 -7 L-5 -3 Z");
      break;
    case "waves":
      fill("M-4 1 Q-9 2 -7 -3 C-10 -10 -3 -15 4 -11 Q8 -8 5 -7 L-2 -4 Q-2 2 -4 1");
      break;
    case "driver":
      fill("M-5 -6 Q-10 -11 -4 -12 L4 -13 Q8 -13 6 -9 L10 -8 Q9 -6 5 -7 Z");
  }
  c.restore();
}

/** Side-on to the train: it holds still in frame and the country goes by. */
export const nightTrain: Scene = k => {
  const { c, L, R, T, B } = k;
  const sky = k.layer(L, T, R, 60, p => {
    box(p.c, L, T, R, 60, fade(p.c, 0, -560, 0, 40, [0, "#1a201d"], [0.5, "#2f3a31"], [1, "#6d735b"]));
    p.spray(s => box(s, L, T, R, 60, fade(s, 0, -560, 0, 40, [0, "#10130f"], [0.55, "#28312a00"], [1, "#a39a77aa"])));
    for (let i = 0; i < 70; i++) disc(p.c, k.rand(L, R), k.rand(T, -230), k.rand(0.7, 1.7), "#cfc4a4");
    p.spray(s => glow(s, 190, -330, 260, [0, "#d3c49a88"], [0.35, "#d3c49a55"], [1, "#d3c49a00"]), false);
    disc(p.c, 190, -330, 74, "#d8c9a3");
    p.spray(s => {
      s.beginPath(); s.arc(190, -330, 74, 0, 7); s.clip();
      box(s, 110, -410, 270, -250, fade(s, 150, -380, 240, -270, [0, "#a5977300"], [0.5, "#a5977322"], [1, "#8b805f"]));
      for (const [x, y, r] of [[170, -350, 16], [214, -324, 22], [182, -300, 12]] as const) disc(s, x, y, r, "#a5977377");
    });
  });
  const cloud = clouds(k, 2100, -470, -140, 6, "#4a5445", "#2b352c");

  const ridge = (period: number, base: number, high: number, turns: [number, number][]) => (x: number) =>
    base - high * turns.reduce((sum, [n, a], i) => sum + a * Math.sin((x / period) * Math.PI * 2 * n + i * 1.7), 0.5);
  const country = (period: number, base: number, high: number, colour: string, light: string, turns: [number, number][], trees?: { count: number; min: number; max: number }) => {
    const top = ridge(period, base, high, turns);
    const stand = trees && Array.from({ length: trees.count }, () => ({ x: k.rand(0, period), h: k.rand(trees.min, trees.max) }));
    return k.strip(period, base - high * 1.9 - (trees?.max ?? 0), 100, p => {
      hills(p.c, colour, period, 100, top);
      stand?.forEach(tree => joined(p.c, period, () => pine(p.c, tree.x, top(tree.x) + 5, tree.h, colour)));
      p.spray(s => box(s, 0, base - high * 2 - 200, period + 9, 100, fade(s, 0, base - high, 0, 90, [0, light + "00"], [1, light])));
    });
  };
  const mountains = country(1700, -60, 120, "#48523f", "#7b7d60", [[2, 0.42], [5, 0.2], [11, 0.07], [23, 0.03]]);
  const hill = country(1500, -10, 60, "#37422f", "#5f664b", [[1, 0.3], [3, 0.3], [7, 0.05]], { count: 60, min: 24, max: 46 });
  const wood = country(1900, 28, 30, "#28311f", "#47503a", [[2, 0.4], [5, 0.2]], { count: 58, min: 80, max: 158 });
  const nearWood = country(2400, 52, 18, "#1c2318", "#2f3827", [[3, 0.4], [4, 0.3]], { count: 30, min: 130, max: 250 });

  const poles = k.strip(700, -210, 90, p => {
    const s = p.c;
    line(s, ink, 7, [350, 90], [350, -190]);
    line(s, ink, 5, [318, -170], [382, -170]);
    line(s, ink, 4, [326, -148], [374, -148]);
    for (const [y, x] of [[-176, 322], [-176, 378], [-153, 330], [-153, 370]] as const) {
      disc(s, x, y, 4, bone);
      joined(s, 700, () => { s.strokeStyle = "#14161388"; s.lineWidth = 1.4; s.beginPath(); s.moveTo(x, y); s.quadraticCurveTo(x + 350, y + 64, x + 700, y); s.stroke(); });
    }
  });

  const track = k.strip(1200, 56, B + 10, p => {
    const s = p.c;
    box(s, 0, 74, 1210, B + 10, "#2e2b22");
    for (let x = 0; x < 1200; x += 40) box(s, x + 6, 78, x + 32, 88, "#17150f");
    box(s, 0, rail, 1210, rail + 5, "#a08e6e");
    box(s, 0, rail + 5, 1210, rail + 8, ink);
    p.spray(q => box(q, 0, 88, 1210, B + 10, fade(q, 0, 90, 0, 190, [0, "#6b614877"], [1, "#6b614800"])));
    // The bank falling away toward us
    hills(s, "#1b2117", 1200, B + 10, x => 128 + Math.sin((x / 1200) * Math.PI * 4) * 7 + Math.sin((x / 1200) * Math.PI * 14) * 3);
    p.spray(q => box(q, 0, 110, 1210, B + 10, fade(q, 0, 118, 0, 220, [0, "#4b533a99"], [1, "#4b533a00"])));
    joined(s, 1200, () => {
      for (let i = 0; i < 130; i++) {
        const x = (i * 97.3) % 1200, h = 9 + ((i * 7.7) % 17), y = 134 + ((i * 13) % 60);
        shape(s, i % 3 ? "#12160f" : "#39422c", [x - 3, y], [x + 5 - (i % 4) * 3, y - h], [x + 3, y]);
      }
    });
  });
  const brush = k.strip(3100, -330, B + 10, p => {
    joined(p.c, 3100, () => {
      for (const [x, h] of [[300, 560], [410, 420], [1500, 500], [2350, 460], [2440, 600]] as const) pine(p.c, x, B, h + B - 300, "#0f120d");
      for (let i = 0; i < 26; i++) disc(p.c, i * 122, B - 10 - (i % 4) * 9, 80, "#0f120d", 50 + (i % 3) * 16);
    });
  });

  // The engine, drawn with its front buffer at x = 0 and the rail at y = 0.
  const engine = k.layer(-450, -190, 24, 4, p => {
    const s = p.c;
    shape(s, iron, [-52, -128], [-26, -128], [-22, -164], [-56, -164]);
    box(s, -60, -168, -18, -160, ink);
    s.fillStyle = iron; s.beginPath(); s.roundRect(-150, -152, 40, 34, [18, 18, 0, 0]); s.fill();
    s.beginPath(); s.roundRect(-226, -144, 24, 24, [8, 8, 0, 0]); s.fill();
    line(s, bone, 2, [-214, -144], [-214, -154]);
    // Boiler and smokebox
    s.fillStyle = iron; s.beginPath(); s.roundRect(-276, -134, 266, 72, [0, 9, 9, 0]); s.fill();
    s.fillStyle = ink; s.beginPath(); s.roundRect(-74, -136, 66, 76, [0, 10, 10, 0]); s.fill();
    p.spray(q => box(q, -276, -170, -4, -60, fade(q, 0, -138, 0, -62, [0, "#9da08055"], [0.22, "#aeb08f99"], [0.42, "#6f785e44"], [0.6, "#6f785e00"], [1, "#0b0d0ae0"])));
    for (const x of [-110, -160, -206, -250]) box(s, x, -134, x + 3, -62, red);
    box(s, -8, -114, -2, -84, iron);
    line(s, bone, 2, [-266, -112], [-80, -112]);
    // Cab
    shape(s, iron, [-346, -56], [-346, -168], [-270, -168], [-270, -112], [-262, -56]);
    shape(s, ink, [-356, -166], [-354, -176], [-262, -176], [-258, -166]);
    s.fillStyle = lamp; s.beginPath(); s.roundRect(-332, -152, 24, 34, 3); s.fill();
    s.beginPath(); s.roundRect(-302, -152, 20, 34, 3); s.fill();
    passenger(s, -320, -118, "driver", 1, 0.12);
    line(s, red, 2, [-338, -108], [-278, -108], [-272, -64], [-338, -64], [-338, -108]);
    // Running board, cylinder, buffer beam
    box(s, -276, -66, 0, -59, red);
    s.fillStyle = iron; s.beginPath(); s.roundRect(-74, -52, 48, 26, 5); s.fill();
    box(s, -74, -42, -26, -39, red);
    box(s, -8, -70, 4, -40, red);
    box(s, 4, -60, 14, -54, ink); box(s, 13, -65, 18, -49, ink);
    shape(s, ink, [-10, -40], [6, -40], [18, -12], [-2, -12]);
    box(s, -2, -146, 8, -132, bone); disc(s, 9, -139, 6, "#f3d9a2");
    // Tender
    shape(s, "#0e100d", [-438, -122], [-420, -138], [-398, -132], [-380, -142], [-364, -124]);
    box(s, -444, -124, -358, -40, iron);
    p.spray(q => box(q, -444, -124, -262, -40, fade(q, 0, -124, 0, -44, [0, "#aeb08f66"], [0.5, "#aeb08f00"], [1, "#0b0d0abb"])));
    line(s, red, 2, [-436, -114], [-366, -114], [-366, -52], [-436, -52], [-436, -114]);
  });
  const carriage = (alternate: boolean) => k.layer(-306, -170, 6, -20, p => {
    const s = p.c;
    s.fillStyle = ink; s.beginPath(); s.roundRect(-300, -158, 300, 34, [16, 16, 0, 0]); s.fill();
    for (const x of [-250, -150, -50]) box(s, x - 9, -164, x + 9, -156, ink);
    box(s, -296, -142, -4, -42, red);
    box(s, -296, -132, -4, -84, "#96795d");
    p.spray(q => {
      box(q, -296, -142, -4, -42, fade(q, 0, -140, 0, -42, [0, "#1a0f1199"], [0.25, "#d9a98333"], [0.55, "#1a0f1100"], [1, "#1a0f11cc"]));
      box(q, -300, -160, 0, -140, fade(q, 0, -158, 0, -142, [0, "#9da08044"], [1, "#9da08000"]));
    });
    line(s, bone, 1.5, [-296, -79], [-4, -79]);
    for (let i = 0; i < 7; i++) {
      const x = -284 + i * 40;
      s.fillStyle = "#2a1c1a"; s.beginPath(); s.roundRect(x - 2, -130, 32, 42, 4); s.fill();
      s.fillStyle = lamp; s.beginPath(); s.roundRect(x, -128, 28, 38, 3); s.fill();
      shape(s, red, [x, -128], [x + 8, -128], [x + 2, -90], [x, -90]);
      shape(s, red, [x + 28, -128], [x + 20, -128], [x + 26, -90], [x + 28, -90]);
      const seats = alternate
        ? ["hat", null, "bun", "waves", null, "hat", null] as const
        : ["waves", null, "hat", "bun", null, "waves", "hat"] as const;
      const style = seats[i];
      if (style) passenger(s, x + 14, -90, style, i % 2 ? -1 : 1, style === "waves" ? 0.28 : -0.06);
    }
    box(s, -300, -46, 0, -38, ink);
    box(s, -200, -40, -100, -28, ink);
  });
  const car = carriage(false), otherCar = carriage(true);
  const beam = k.layer(0, -230, 620, 110, p => {
    p.spray(s => {
      shape(s, fade(s, 0, 0, 600, 0, [0, "#f0d49acc"], [0.3, "#e3c48a55"], [1, "#e3c48a00"]), [0, -5], [610, -150], [610, 100], [0, 5]);
    }, false);
  });
  const puff = smoke(k, "#a39b80", "#4a5140");
  const steam = smoke(k, "#b9b093", "#7d7b63");
  const front = Math.min(R * 0.66, 520);
  const cars = Math.ceil((front - 452 - L) / 312) + 1;
  const speed = 330;

  return t => {
    const gone = t * speed;
    sky();
    cloud(t * 5);
    mountains(gone * 0.025);
    hill(gone * 0.075);
    wood(gone * 0.2);
    nearWood(gone * 0.42);
    poles(gone);
    track(gone);

    const shake = Math.sin(t * 19) * 0.5;
    c.save();
    c.translate(front, rail);
    c.globalAlpha = 0.72 + Math.sin(t * 7) * 0.04;
    c.save(); c.translate(8, -139); beam(); c.restore();
    c.globalAlpha = 1;
    puff(t, -40, -172, { count: 30, life: 6.4, drift: -1150, rise: -120, from: 0.26, to: 1.5 });

    const turn = gone / 32;
    for (let i = 0; i < cars; i++) {
      const x = -452 - i * 312;
      for (const w of [-262, -222, -78, -38]) wheel(c, x + w, -15, 15, gone / 15, 6);
      c.save(); c.translate(x, shake + Math.sin(t * 3 + i) * 0.8); (i % 2 ? otherCar : car)(); c.restore();
      line(c, ink, 5, [x - 2, -44], [x + 14, -44]);
    }
    for (const w of [-424, -400, -376]) wheel(c, w, -16, 16, gone / 16, 8);
    for (const w of [-62, -24]) wheel(c, w, -14, 14, gone / 14, 8);
    c.save(); c.translate(0, shake); engine(); c.restore();
    const drivers = [-250, -180, -110];
    for (const w of drivers) wheel(c, w, -32, 32, turn, 12);
    const px = Math.cos(turn) * 15, py = Math.sin(turn) * 15;
    c.lineCap = "round";
    line(c, ink, 9, [drivers[0]! + px, -32 + py], [drivers[2]! + px, -32 + py]);
    line(c, bone, 5, [drivers[0]! + px, -32 + py], [drivers[2]! + px, -32 + py]);
    line(c, ink, 8, [-84 + px * 0.9, -39], [drivers[1]! + px, -32 + py]);
    line(c, "#e0cda6", 4.5, [-84 + px * 0.9, -39], [drivers[1]! + px, -32 + py]);
    line(c, bone, 3, [-74, -39], [-84 + px * 0.9, -39]);
    for (const w of drivers) disc(c, w + px, -32 + py, 4, ink);
    steam(t, -40, -18, { count: 14, life: 1.3, drift: -330, rise: -8, from: 0.1, to: 0.2, alpha: 0.8 });

    // Window light running along the bank
    c.fillStyle = lamp;
    for (let i = 0; i < cars; i++) for (let n = 0; n < 7; n++) {
      const x = -452 - i * 312 - 284 + n * 40;
      c.globalAlpha = 0.17 + 0.05 * Math.sin(wrap(gone + x, 0, 997) * 0.09);
      c.beginPath(); c.moveTo(x + 2, 14); c.lineTo(x + 26, 14); c.lineTo(x + 20, 62); c.lineTo(x - 18, 62); c.fill();
    }
    c.globalAlpha = 1;
    c.restore();
    brush(gone * 1.9);
  };
};
