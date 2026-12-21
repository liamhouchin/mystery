import { box, clouds, disc, fade, joined, line, shape, shimmer, smoke, type C, type Scene } from "./kit";

const ink = "#191417", bone = "#cdb99a", red = "#7c2f31", lamp = "#e6b06e";

function hull(c: C) {
  c.beginPath();
  c.moveTo(-436, -90);
  c.quadraticCurveTo(-60, -66, 446, -118);
  c.quadraticCurveTo(420, -60, 398, 14);
  c.lineTo(-388, 14);
  c.quadraticCurveTo(-404, -44, -436, -90);
  c.closePath();
}

/** Side-on to the ship: she holds still in frame and the sea goes by. */
export const oceanLiner: Scene = k => {
  const { c, L, R, T, B } = k;
  const sky = k.layer(L, T, R, 40, p => {
    box(p.c, L, T, R, 40, fade(p.c, 0, -560, 0, 20, [0, "#2b2028"], [0.45, "#5c3034"], [0.78, "#98503c"], [1, "#c58356"]));
    p.spray(s => box(s, L, T, R, 40, fade(s, 0, -520, 0, 20, [0, "#1d161e"], [0.4, "#3b232c88"], [0.75, "#7a3c3500"], [1, "#dca36d99"])));
    disc(p.c, -70, -168, 218, "#d79a68");
    p.spray(s => {
      s.beginPath();
      s.arc(-70, -168, 218, 0, 7);
      s.clip();
      box(s, -300, -390, 160, 60, fade(s, 0, -380, 0, 40, [0, "#e9c391"], [0.5, "#dfa97400"], [1, "#a4523e"]));
    });
  });
  const far = clouds(k, 1900, -420, -60, 7, "#8e4d40", "#54303a");
  const near = clouds(k, 2300, -340, -10, 6, "#b9704f", "#7a4040");

  const ship = k.layer(-460, -330, 470, 20, p => {
    const s = p.c;
    // Masts and rigging
    line(s, ink, 4, [330, -100], [316, -312]);
    line(s, ink, 4, [-352, -86], [-366, -268]);
    line(s, "#19141799", 1, [440, -118], [317, -300], [-365, -258], [-434, -90]);
    line(s, "#19141799", 1, [317, -286], [225, -150]);
    line(s, "#19141799", 1, [-365, -250], [-280, -150]);
    box(s, 311, -262, 333, -250, ink);
    // Funnels lean back from the bow
    for (const x of [-182, -36, 110]) {
      const side = (up: number): [number, number][] => [[x - 27 - up * 0.17, -150 - up], [x + 27 - up * 0.17, -150 - up]];
      shape(s, red, ...side(0), ...side(100).reverse());
      shape(s, ink, ...side(74), ...side(100).reverse());
      shape(s, bone, ...side(68), ...side(73).reverse());
      line(s, ink, 2, [x + 34, -150], [x + 20, -236]);
    }
    p.spray(q => {
      for (const x of [-182, -36, 110]) {
        shape(q, fade(q, x - 45, 0, x + 27, 0, [0, "#120d10e0"], [0.5, "#120d1000"], [0.8, "#e0907055"], [1, "#e0907000"]), [x - 27, -150], [x + 27, -150], [x + 10, -250], [x - 44, -250]);
      }
    });
    // Decks, stepped up from the hull
    for (const [x0, x1, y, h] of [[-344, 306, -70, 40], [-312, 272, -108, 26], [-280, 236, -132, 24], [168, 246, -154, 20]] as const) {
      s.fillStyle = bone;
      s.beginPath();
      s.moveTo(x0 + 10, y - h); s.lineTo(x1 - 16, y - h); s.quadraticCurveTo(x1, y - h, x1, y); s.lineTo(x0, y);
      s.fill();
      box(s, x0 - 5, y - h - 2, x1 - 6, y - h + 1, "#8d745f");
    }
    p.spray(q => box(q, -350, -180, 310, -66, fade(q, -350, 0, 310, 0, [0, "#7a5650cc"], [0.5, "#7a565040"], [1, "#7a565000"])));
    for (const [x0, x1, y, w] of [[-326, 286, -98, 6], [-294, 250, -125, 6], [-262, 214, -148, 6], [180, 236, -168, 8]] as const) {
      for (let x = x0; x < x1; x += w * 1.9) box(s, x, y, x + w, y + 9, k.rand() < 0.78 ? lamp : "#5d433f");
    }
    for (let x = -262; x < 150; x += 38) {
      shape(s, "#efe0c4", [x, -164], [x + 26, -164], [x + 21, -156], [x + 5, -156]);
      line(s, ink, 1, [x + 3, -156], [x + 3, -170], [x + 23, -170], [x + 23, -156]);
    }
    // Hull
    s.fillStyle = ink;
    hull(s);
    s.fill();
    s.save();
    s.clip();
    box(s, -460, -10, 470, 20, red);
    s.strokeStyle = bone;
    s.lineWidth = 9;
    s.beginPath(); s.moveTo(-436, -91); s.quadraticCurveTo(-60, -67, 446, -119); s.stroke();
    s.restore();
    p.spray(q => {
      hull(q);
      q.clip();
      box(q, -460, -110, 470, 20, fade(q, 200, 0, 440, -30, [0, "#8a483c00"], [1, "#a85c48bb"]));
      box(q, -460, -80, 470, 20, fade(q, 0, -76, 0, -40, [0, "#6b3b3a99"], [1, "#6b3b3a00"]));
    });
    for (const [y, x0, x1] of [[-52, -372, 372], [-32, -352, 340]] as const) {
      for (let x = x0; x < x1; x += 17) if (k.rand() < 0.82) disc(s, x, y, 2.6, lamp);
    }
    line(s, "#8d745f", 2.5, [398, -86], [402, -70], [396, -66]);
    // Flag at the stern
    line(s, ink, 2, [-428, -90], [-440, -124]);
  });

  // Rows of water, slow and small at the horizon, quick and large up close.
  const rows = [
    [4, 60, 4, "#7d4540", 12], [18, 80, 6, "#623842", 20], [36, 110, 8, "#4e2f3a", 34],
    [60, 150, 13, "#3f2832", 58], [94, 200, 18, "#33222b", 84], [140, 270, 24, "#291d24", 118],
    [200, 340, 31, "#20181d", 160], [285, 430, 40, "#191317", 215], [400, 560, 50, "#130f12", 290],
  ] as const;
  const water = rows.map(([y, wave, high, colour, speed], i) => {
    const period = wave * 6;
    const crest = (x: number) => {
      const a = (x / wave) * Math.PI;
      const big = 0.72 + 0.28 * Math.sin((x / period) * Math.PI * 4 + i);
      return y - high * big * Math.pow(1 - Math.abs(Math.sin(a)), 1.7);
    };
    const run = (s: C, bottom: number) => {
      s.beginPath();
      s.moveTo(0, bottom);
      for (let x = 0; x <= period + 6; x += 2) s.lineTo(x, crest(x));
      s.lineTo(period + 6, bottom);
    };
    const depth = i === rows.length - 1 ? B + 60 : rows[i + 1]![0] + 60;
    const strip = k.strip(period, y - high - 8, Math.max(depth, y + 40), p => {
      p.c.fillStyle = colour;
      run(p.c, depth);
      p.c.fill();
      p.spray(s => {
        run(s, depth);
        s.clip();
        joined(s, period, () => {
          for (let n = 0; n < 6; n++) {
            const x = n * wave;
            shape(s, fade(s, x, y - high, x, y + high * 0.7, [0, i < 3 ? "#d18b5f" : "#a4604cdd"], [1, "#a4604c00"]), [x, y - high], [x + wave * 0.46, y + high * 0.2], [x + wave * 0.1, y + high * 0.8]);
          }
        });
      });
    });
    return (t: number) => strip(t * speed, Math.sin(t * 0.8 + i * 1.1) * high * 0.16);
  });

  const puff = smoke(k, "#5d3b3d", "#2b1e27");
  const foam = (t: number, waterline: number) => {
    c.fillStyle = "#dcc3a2";
    // Bow wave, then foam sliding aft along the hull
    for (let i = 0; i < 34; i++) {
      const age = (t * 0.17 + i / 34) % 1;
      const x = 402 - age * 830;
      const lift = Math.pow(1 - age, 5) * 26 + 3;
      const y = waterline + 5 - Math.abs(Math.sin(i * 2.7 + t * 2.2)) * lift;
      c.globalAlpha = 0.85 * (1 - age * 0.75);
      c.beginPath();
      c.ellipse(x, y, 17 - age * 5, 2 + lift * 0.18, -0.12 * (1 - age), 0, 7);
      c.fill();
    }
    for (let i = 0; i < 16; i++) {
      const age = (t * 0.09 + i / 16) % 1;
      c.globalAlpha = 0.5 * (1 - age);
      c.fillRect(-390 - age * 420, waterline + 4 + Math.sin(i * 5) * 5, 46 - age * 20, 2.4);
    }
    c.globalAlpha = 1;
  };

  const gulls = Array.from({ length: 5 }, (_, i) => ({ x: -250 + i * 46 + k.rand(-14, 14), y: -330 + (i % 3) * 26 }));
  return t => {
    sky();
    far(t * 3);
    near(t * 7);
    water[0]!(t); water[1]!(t); water[2]!(t);
    const heave = Math.sin(t * 0.7) * 3;
    c.save();
    c.translate(0, 62 + heave);
    c.rotate(Math.sin(t * 0.52) * 0.0055);
    for (const x of [96, -50, -196]) puff(t + x / 40, x - 17, -254, { count: 20, life: 17, drift: -640, rise: -105, from: 0.24, to: 1.05 });
    ship();
    const wave = Math.sin(t * 5) * 3;
    shape(c, red, [-440, -124], [-466, -122 + wave], [-464, -108 + wave], [-436, -110]);
    c.restore();
    foam(t, 62);
    water[3]!(t);
    for (const [x, w] of [[-300, 40], [-170, 74], [-40, 60], [90, 80], [220, 44]] as const) shimmer(c, t, "#d9955f", x, 78, 250, w, x);
    water.slice(4).forEach(row => {
      c.globalAlpha = 0.93;
      row(t);
      c.globalAlpha = 1;
    });
    c.lineCap = "round";
    gulls.forEach((g, i) => {
      const x = g.x + Math.sin(t * 0.13 + i) * 60, y = g.y + Math.sin(t * 0.4 + i * 2) * 10;
      const flap = Math.sin(t * (3 + i * 0.3) + i) * 4;
      c.strokeStyle = ink; c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x - 12, y - flap); c.quadraticCurveTo(x - 5, y - 5, x, y); c.quadraticCurveTo(x + 5, y - 5, x + 12, y - flap);
      c.stroke();
    });
  };
};
