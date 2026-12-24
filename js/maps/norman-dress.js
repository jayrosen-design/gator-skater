// How Norman Hall is dressed: the front, the halls, Opus, the library and the
// courtyard, each with its own walls, light and small stories.
import { MeshStandardMaterial } from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import {
  dormer, flat, gable, place,
} from '../buildings.js';
import {
  chair, frame, pendant, sofa, storeys,
} from '../interiors.js';
import {
  backdrop, bikeRack, bluePhone, busShelter, newsBoxes, perimeter, piece, scooters,
} from '../scenery.js';
import { mulberry, spineTexture } from '../textures.js';
import { E } from '../world.js';
import {
  around, atlas, ball, blob, BLOCK, HAND, lamplight, outline, printer, TYPED, words,
} from './indoor-dress.js';

const CEIL = 4.6;
const ORANGE = [0.5, 0.165, 0.075];
const BLUE = [0.055, 0.092, 0.135];
const CREAM = [1, 0.86, 0.64];
const GREEN = [0.1, 0.22, 0.17];
const SHADE = [0.06, 0.24, 0.13]; // green glass

// Everything with books in it shares one spine texture.
function shelf(m, books, s, tiers) {
  place(m, s.x, 0, s.z, s.yaw);
  books.at(s.x, 0, s.z, s.yaw);
  const hw = s.w / 2;
  const hd = s.d / 2;
  const h = s.top;
  const long = s.d > s.w;
  m.wood.box(-hw - 0.04, h - 0.06, -hd - 0.04, hw + 0.04, h, hd + 0.04, 0.6, { bottom: true });
  m.wood.box(-hw, 0, -hd, hw, 0.14, hd, 0.4);
  const v = tiers / 2;
  const u = (long ? s.d : s.w) / 4;
  const faces = long
    ? [[[hw, hd], [hw, -hd]], [[-hw, -hd], [-hw, hd]]]
    : [[[-hw, hd], [hw, hd]], [[hw, -hd], [-hw, -hd]]];
  faces.forEach(([a, b]) => {
    books.poly(
      [[a[0], 0.14, a[1]], [b[0], 0.14, b[1]], [b[0], h - 0.06, b[1]], [a[0], h - 0.06, a[1]]],
      0.95,
      [[0, 0], [u, 0], [u, v], [0, v]],
    );
  });
  const ends = long
    ? [[-hw, hd, hw, hd + 0.05], [-hw, -hd - 0.05, hw, -hd]]
    : [[hw, -hd, hw + 0.05, hd], [-hw - 0.05, -hd, -hw, hd]];
  ends.forEach(([x0, z0, x1, z1]) => m.wood.box(x0, 0, z0, x1, h, z1, 0.62));
  // Uprights, so long runs do not look like wallpaper.
  const span = long ? s.d : s.w;
  for (let i = 1; i < span / 1.5; i += 1) {
    const p = -span / 2 + i * 1.5;
    if (long) m.wood.box(-hw - 0.02, 0, p - 0.03, hw + 0.02, h - 0.06, p + 0.03, 0.5, { top: false });
    else m.wood.box(p - 0.03, 0, -hd - 0.02, p + 0.03, h - 0.06, hd + 0.02, 0.5, { top: false });
  }
}

function lockers(m, x0, x1, z, yaw, axis = 'x') {
  if (axis === 'x') place(m, 0, 0, z, yaw);
  else place(m, z, 0, 0, yaw);
  const flip = axis === 'x' ? yaw !== 0 : yaw > 0;
  for (let u = x0; u < x1 - 0.2; u += 0.42) {
    const a = flip ? -u - 0.42 : u;
    const tint = Math.floor((u - x0) / 0.42) % 7 < 5 ? BLUE : ORANGE;
    m.paint.box(a + 0.01, 0.1, 0, a + 0.41, 1.95, 0.3, tint);
    for (let k = 0; k < 3; k += 1) m.dark.box(a + 0.1, 1.6 + k * 0.07, 0.3, a + 0.32, 1.63 + k * 0.07, 0.306);
    m.steel.box(a + 0.33, 0.95, 0.3, a + 0.36, 1.1, 0.33);
  }
}

// ----------------------------------------------------------------- pictures
// A gator on a board, as drawn by somebody aged seven.
function gator(g, x, y, k, body = '#5f7d45') {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  outline(g, [[-46, 0], [-20, -9], [16, -10], [28, -14], [48, -7], [50, -1], [28, 3], [14, 8], [-18, 8]], body);
  [-16, 12].forEach((u) => g.fillRect(u, 5, 7, 11));
  for (let i = 0; i < 6; i += 1) outline(g, [[-30 + i * 8, -7], [-26 + i * 8, -15], [-22 + i * 8, -8]], body);
  blob(g, 26, -14, 4, 4, '#f3ead2');
  blob(g, 27, -14, 1.6, 1.6, '#1d1a16');
  g.fillStyle = '#a8553a';
  g.fillRect(-34, 16, 68, 4);
  [-24, 24].forEach((u) => blob(g, u, 23, 4, 4, '#1d1a16'));
  g.restore();
}

const paper = (g, w, h, color = '#e9dfc4') => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
};

// What the second grade saw at recess. Six witnesses, one story.
const WITNESS = [
  (g) => {
    outline(g, [[0, 45], [60, 38], [60, 45]], '#7f8a52');
    gator(g, 30, 26, 0.5, '#4f7a3f');
  },
  (g) => {
    blob(g, 47, 10, 7, 7, '#d8a62c');
    outline(g, [[0, 40], [30, 18], [30, 40]], '#a8553a');
    gator(g, 36, 13, 0.4, '#6a8a4a');
  },
  (g) => {
    g.fillStyle = '#a8553a';
    g.fillRect(6, 18, 22, 22);
    outline(g, [[3, 19], [17, 6], [31, 19]], '#6d3a22');
    gator(g, 44, 31, 0.3, '#3f6a4a');
    words(g, 'ME', 17, 32, 9, '#f3ead2', { font: HAND });
  },
  (g) => {
    g.fillStyle = '#6d4a2c';
    g.fillRect(26, 18, 7, 24);
    blob(g, 29, 14, 21, 12, '#5f7d45');
    gator(g, 30, 7, 0.32, '#8aa35a');
  },
  (g) => {
    blob(g, 30, 23, 26, 17, '#4d6674');
    gator(g, 30, 22, 0.44, '#c79b43');
  },
  (g) => {
    gator(g, 30, 18, 0.46, '#7f8a52');
    words(g, 'I SAID SO', 30, 38, 9, '#a8553a', { font: HAND });
  },
];

const photo = (year, line, people) => (g, w, h) => {
  paper(g, w, h, '#2b211a');
  g.fillStyle = '#b79f78';
  g.fillRect(6, 6, w - 12, h - 26);
  g.fillStyle = '#8a7350';
  g.fillRect(6, h * 0.52, w - 12, h * 0.48 - 20);
  for (let r = 0; r < 2; r += 1) {
    for (let i = 0; i < people; i += 1) {
      const x = 14 + ((w - 28) * (i + 0.5 + r * 0.3)) / people;
      const y = h * (0.34 + r * 0.17) + ((i * 7) % 3);
      const k = (w / people) * 0.3;
      outline(g, [[x - k, y + k * 4], [x - k * 0.8, y + k], [x + k * 0.8, y + k], [x + k, y + k * 4]], ['#3d2f22', '#54432f', '#d8c9a4'][(i * 5 + r) % 3]);
      blob(g, x, y, k * 0.62, k * 0.8, ['#d9bd94', '#a67c52', '#7a5636', '#c79c70'][(i * 3 + r * 2) % 4]);
    }
  }
  words(g, `${year}   ${line}`, w / 2, h - 10, 8.5, '#d8c9a4', { font: TYPED, room: w - 16 });
};

const notice = (lines, back, ink, font = BLOCK) => (g, w, h) => {
  paper(g, w, h, back);
  g.strokeStyle = ink;
  g.lineWidth = 1.6;
  g.strokeRect(4, 4, w - 8, h - 8);
  lines.forEach(([text, y, size]) => words(g, text, w / 2, h * y, size, ink, { font, room: w - 18 }));
};

// Hangs a print in a plain wooden frame.
const framed = (m, prints, x, y, w, h, draw, opts) => {
  frame(m, x, y, w, h, 0.45);
  prints.hang(x, y, 0.06, w, h, draw, opts);
};

// Milk glass on a brass chain, as every school had.
function schoolLamp(m, x, z, ceil, drop) {
  place(m, x, ceil - drop, z, 0);
  m.steel.tube([[0, 0.22, 0, 0.012], [0, drop, 0, 0.012]], 5, [1.1, 0.8, 0.35]);
  m.steel.tube([[0, 0.14, 0, 0.13], [0, 0.24, 0, 0.05]], 10, [1.1, 0.8, 0.35]);
  ball(m.glow, 0, 0, 0, 0.21, [1.9, 1.55, 1.02], 10);
}

// ------------------------------------------------------------- furniture
const stool = (m, x, z, tint = 0.5) => {
  place(m, x, 0, z, 0);
  m.wood.tube([[0, 0.66, 0, 0.17], [0, 0.72, 0, 0.18]], 12, tint);
  [0, 1, 2, 3].forEach((i) => {
    const [a, b] = [Math.sin(i * 1.571 + 0.785), Math.cos(i * 1.571 + 0.785)];
    m.dark.bar([a * 0.21, 0, b * 0.21], [a * 0.12, 0.67, b * 0.12], 0.025, 0.025);
  });
};

// Brass stem, green glass: every table in the reading room has two.
function deskLamp(m, x, y, z) {
  place(m, x, y, z, 0);
  m.steel.tube([[0, 0, 0, 0.09], [0, 0.03, 0, 0.09], [0, 0.05, 0, 0.018], [0, 0.32, 0, 0.018]], 8, [1.2, 0.85, 0.35]);
  m.paint.tube([[-0.2, 0.33, 0, 0.05], [-0.18, 0.33, 0, 0.085], [0.18, 0.33, 0, 0.085], [0.2, 0.33, 0, 0.05]], 8, SHADE);
  m.glow.box(-0.16, 0.255, -0.05, 0.16, 0.265, 0.05, [2.6, 2.1, 1.1], { bottom: true });
}

const DRAW = {
  shelf: ({ m, books }, s) => shelf(m, books, s, 5),
  lowShelf: ({ m, books }, s) => shelf(m, books, s, 2),
  stage({ m }, { w, d, top }) {
    m.wood.box(-w / 2, 0, -d / 2, w / 2, top - 0.08, d / 2, 0.5, { top: false });
    m.wood.box(-w / 2, top - 0.08, -d / 2, w / 2 + 0.04, top, d / 2, 0.85, { bottom: true });
  },
  counter({ m }, { w, d, top }) {
    m.wood.box(-w / 2, 0, -d / 2, w / 2, top - 0.07, d / 2, 0.62, { top: false, foot: 0.6 });
    const long = Math.max(w, d);
    for (let u = -long / 2 + 0.4; u < long / 2; u += 0.8) {
      if (d > w) m.wood.box(-w / 2 - 0.03, 0.12, u - 0.32, w / 2 + 0.03, top - 0.16, u + 0.32, 0.8);
      else m.wood.box(u - 0.32, 0.12, -d / 2 - 0.03, u + 0.32, top - 0.16, d / 2 + 0.03, 0.8);
    }
    m.stone.box(-w / 2 - 0.06, top - 0.07, -d / 2 - 0.06, w / 2 + 0.06, top, d / 2 + 0.06, [0.34, 0.32, 0.31], { bottom: true });
  },
  bar({ m }, { w, d, top }) {
    m.wood.box(-w / 2, top - 0.08, -d / 2, w / 2, top, d / 2, 0.95, { bottom: true });
    [-d / 2 + 0.3, 0, d / 2 - 0.3].forEach((z) => {
      m.dark.box(-0.03, 0, z - 0.03, 0.03, top - 0.08, z + 0.03);
      m.dark.box(-w / 2 + 0.06, 0, z - 0.03, w / 2 - 0.06, 0.04, z + 0.03);
    });
  },
  cafeTable: (kit, s) => DRAW.readingTable(kit, s, 0.6),
  readingTable({ m }, { w, d, top }, tint = 1) {
    m.wood.box(-w / 2, top - 0.07, -d / 2, w / 2, top, d / 2, tint, { bottom: true });
    m.wood.box(-w / 2 + 0.12, top - 0.2, -d / 2 + 0.12, w / 2 - 0.12, top - 0.07, d / 2 - 0.12, tint * 0.6, { top: false });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
      const [x, z] = [i * (w / 2 - 0.14), j * (d / 2 - 0.14)];
      m.wood.tube([[x, 0, z, 0.04], [x, 0.1, z, 0.055], [x, top - 0.2, z, 0.06]], 7, tint * 0.7);
    });
  },
  desk({ m }, { w, d, top }) {
    m.wood.box(-w / 2, top - 0.06, -d / 2, w / 2, top, d / 2, 0.95, { bottom: true });
    m.wood.box(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, top - 0.06, d / 2 - 0.05, 0.62, { top: false });
    const long = Math.max(w, d);
    for (let u = -long / 2 + 0.6; u < long / 2 - 0.1; u += 1.16) {
      if (d > w) m.wood.box(-w / 2 + 0.02, 0.1, u - 0.46, w / 2 - 0.02, top - 0.14, u + 0.46, 0.8);
      else m.wood.box(u - 0.46, 0.1, -d / 2 + 0.02, u + 0.46, top - 0.14, d / 2 - 0.02, 0.8);
    }
  },
  trophies({ m }, { w, d, top }) {
    m.wood.box(-w / 2, 0, -d / 2, w / 2, 0.4, d / 2, 0.5);
    m.pane.box(-w / 2, 0.4, -d / 2, w / 2, top - 0.05, d / 2, 1, { top: false });
    m.wood.box(-w / 2, top - 0.05, -d / 2, w / 2, top, d / 2, 0.7, { bottom: true });
    for (let i = 0, x = -w / 2 + 0.5; x < w / 2; i += 1, x += 0.62) {
      const k = [1, 0.7, 1.12, 0.6, 0.85][i % 5];
      const at = (y, r) => [x, 0.4 + y * k, (i % 2) * 0.16 - 0.08, r * k];
      m.steel.tube([at(0, 0.1), at(0.06, 0.04), at(0.2, 0.03), at(0.26, 0.09), at(0.44, 0.13)], 9, i % 4 === 2 ? 0.9 : [1.3, 0.95, 0.35]);
    }
  },
  // Rollers down to a bin, for books that come back by themselves.
  chute({ m }, { w, d, base, top }) {
    const [a, b] = [[0, base, -d / 2], [0, top, d / 2]];
    [-1, 1].forEach((k) => {
      m.paint.bar([k * w * 0.5, a[1] - 0.04, a[2]], [k * w * 0.5, b[1] - 0.04, b[2]], 0.05, 0.14, [0.28, 0.07, 0.05]);
      for (let i = 0; i < 4; i += 1) {
        const t = 0.04 + i * 0.3;
        const [y, z] = [a[1] + (b[1] - a[1]) * t, a[2] + d * t];
        m.dark.box(k * w * 0.5 - 0.03, 0, z - 0.03, k * w * 0.5 + 0.03, y - 0.08, z + 0.03);
      }
    });
    for (let i = 0; i < 44; i += 1) {
      const t = (i + 0.5) / 44;
      const [y, z] = [a[1] + (b[1] - a[1]) * t - 0.03, a[2] + d * t];
      m.steel.tube([[-w / 2, y, z, 0.034], [w / 2, y, z, 0.034]], 6, 0.95, { cap: false });
    }
  },
  // Two pages lying open, big enough to roll over.
  openBook({ m, prints }, { w, d, top, run }) {
    const [hw, hd, ih] = [w / 2, d / 2, d / 2 - run];
    m.paint.box(-hw - 0.08, 0, -hd - 0.08, hw + 0.08, 0.05, hd + 0.08, [0.42, 0.08, 0.05]);
    const page = [0.86, 0.8, 0.66];
    const [x, y] = [hw - run, top];
    const slope = [[-hw, 0.04, hd], [hw, 0.04, hd], [x, y, ih], [-x, y, ih]];
    m.plaster.poly(slope, page);
    m.plaster.poly(slope.map(([u, v, z]) => [-u, v, -z]), page);
    m.plaster.poly([[hw, 0.04, hd], [hw, 0.04, -hd], [x, y, -ih], [x, y, ih]], page.map((v) => v * 0.8));
    m.plaster.poly([[-hw, 0.04, -hd], [-hw, 0.04, hd], [-x, y, ih], [-x, y, -ih]], page.map((v) => v * 0.8));
    m.plaster.poly([[-x, y, ih], [x, y, ih], [x, y, -ih], [-x, y, -ih]], page.map((v) => v * 0.7));
    const inner = (k) => [[-hw * 0.72, 0.12, hd * 0.9], [hw * 0.72, 0.12, hd * 0.9], [hw * 0.45, y - 0.05, ih + 0.13], [-hw * 0.45, y - 0.05, ih + 0.13]].map(([u, v, z]) => [u * k, v + 0.012, z * k]);
    prints.lay(inner(1), 2.4, 1.2, (g) => {
      words(g, 'A is for', 62, 40, 30, '#3a2c22');
      words(g, 'ALLIGATOR', 62, 80, 22, '#7a2f24', { font: BLOCK });
      gator(g, 175, 74, 1.1);
    });
    prints.lay(inner(-1), 2.4, 1.2, (g) => {
      words(g, 'B is for', 62, 40, 30, '#3a2c22');
      words(g, 'BRAKES (NONE)', 64, 80, 12, '#7a2f24', { font: BLOCK });
      g.strokeStyle = '#3a2c22';
      g.lineWidth = 4;
      [[150, 88], [205, 88]].forEach(([x0, y0]) => blob(g, x0, y0, 11, 11, '#3a2c22'));
      g.fillStyle = '#c98a3a';
      g.fillRect(126, 66, 104, 10);
    });
  },
  // Slatted oak on stone feet, worn pale where ninety years of people sat.
  oakBench({ m }, { w, d, top }) {
    [0, 1, 2].forEach((i) => {
      const z = -d / 2 + (i * d) / 3;
      const k = [0.9, 1.35, 1][i];
      m.wood.box(-w / 2, top - 0.14, z + 0.015, w / 2, top, z + d / 3 - 0.015, [k, k * 0.78, k * 0.5], { bottom: true });
    });
    [-w / 2 + 0.5, 0, w / 2 - 0.5].forEach((x) => m.stone.box(x - 0.2, 0, -d / 2 + 0.05, x + 0.2, top - 0.14, d / 2 - 0.05, 0.85));
  },
  collegeSign({ m, prints }, { w, d, top }) {
    m.brick.box(-w / 2, 0, -d / 2, w / 2, top - 0.12, d / 2, 1, { top: false, foot: 0.7 });
    m.stone.box(-w / 2 - 0.05, top - 0.12, -d / 2 - 0.05, w / 2 + 0.05, top, d / 2 + 0.05, 1, { bottom: true });
    [1, -1].forEach((k) => {
      flat(m.stone, -3.6, 0.1, 3.6, top - 0.16, 0, 0);
      m.stone.box(-3.6, 0.1, Math.min(k * d * 0.5, k * d * 0.5 + k * 0.04), 3.6, top - 0.16, Math.max(k * d * 0.5, k * d * 0.5 + k * 0.04));
      const z = k * (d / 2 + 0.05);
      prints.lay([[-3.4 * k, 0.14, z], [3.4 * k, 0.14, z], [3.4 * k, top - 0.18, z], [-3.4 * k, top - 0.18, z]], 6.8, 0.38, (g, gw) => words(g, 'COLLEGE OF EDUCATION', gw / 2, 20, 29, '#3a332b', { room: gw - 20 }), { fine: 0.9 });
    });
  },
  bikes: (kit, s) => bikeRack(kit, s.x, 0, s.z, Math.PI / 2, 5),
  hoop({ m, prints }) {
    m.steel.tube([[0, 0, 0, 0.07], [0, 3.2, 0, 0.06], [0, 3.5, 0.5, 0.05]], 8, 0.8);
    m.plaster.box(-0.92, 2.95, 0.5, 0.92, 4.05, 0.55, [0.8, 0.77, 0.7], { bottom: true });
    prints.hang(0, 3.5, 0.56, 1.84, 1.1, (g, w, h) => {
      g.strokeStyle = '#8f3f2a';
      g.lineWidth = 5;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.strokeRect(w / 2 - 29, h - 62, 58, 44);
    });
    const hoop = (r, y, z, thick) => Array.from({ length: 13 }, (_, i) => [Math.sin((i / 12) * 6.283) * r, y, z + Math.cos((i / 12) * 6.283) * r, thick]);
    m.paint.tube(hoop(0.24, 3.08, 0.82, 0.016), 5, ORANGE, { cap: false });
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * 6.283;
      [1, -1].forEach((k) => m.steel.bar([Math.sin(a) * 0.24, 3.07, 0.82 + Math.cos(a) * 0.24], [Math.sin(a + k * 0.6) * 0.15, 2.66, 0.82 + Math.cos(a + k * 0.6) * 0.15], 0.008, 0.008, 0.8));
    }
  },
  sedan({ m, prints }, { paint, w, d }) {
    const tint = [[0.36, 0.33, 0.24], [0.12, 0.2, 0.2], [0.3, 0.07, 0.04]][paint];
    const [l, h] = [w / 2, d / 2];
    const slab = (batch, x0, x1, y0, y1, in0, in1, color) => {
      const [a, b] = [h - in0, h - in1];
      const lean = (y1 - y0) * 0.7 * (in1 > 0.2 ? 1 : 0);
      const [p, q] = [[x0, x1], [x0 + lean, x1 - lean]];
      batch.poly([[p[0], y0, a], [p[1], y0, a], [q[1], y1, b], [q[0], y1, b]], color);
      batch.poly([[p[1], y0, -a], [p[0], y0, -a], [q[0], y1, -b], [q[1], y1, -b]], color);
      batch.poly([[p[1], y0, a], [p[1], y0, -a], [q[1], y1, -b], [q[1], y1, b]], color);
      batch.poly([[p[0], y0, -a], [p[0], y0, a], [q[0], y1, b], [q[0], y1, -b]], color);
      batch.poly([[q[0], y1, b], [q[1], y1, b], [q[1], y1, -b], [q[0], y1, -b]], color);
    };
    slab(m.paint, -l, l, 0.28, 0.62, 0.03, 0, tint);
    slab(m.paint, -l + 0.04, l - 0.04, 0.62, 0.88, 0, 0.1, tint);
    slab(m.glass, -l + 0.8, l - 1.1, 0.88, 1.34, 0.12, 0.3, 0.6);
    m.paint.box(-l + 1.2, 1.34, -h + 0.28, l - 1.5, 1.4, h - 0.28, tint);
    [-l, l - 0.1].forEach((x) => m.dark.box(x - 0.04, 0.32, -h + 0.05, x + 0.14, 0.5, h - 0.05, 1.6));
    [-1.35, 1.35].forEach((x) => [-1, 1].forEach((k) => {
      m.dark.tube([[x, 0.31, k * (h - 0.2), 0.31], [x, 0.31, k * (h + 0.01), 0.31]], 14, 0.8);
      m.steel.tube([[x, 0.31, k * h, 0.17], [x, 0.31, k * (h + 0.03), 0.16]], 10, 0.7);
    }));
    // One of them has been here since the spring term, and has the boot to show.
    if (paint === 1) m.paint.box(-1.7, 0.1, h, -1, 0.52, h + 0.12, [0.75, 0.42, 0.03]);
    prints.lay([[-l - 0.06, 0.52, -0.26], [-l - 0.06, 0.52, 0.26], [-l - 0.06, 0.66, 0.26], [-l - 0.06, 0.66, -0.26]], 0.52, 0.14, (g, gw, gh) => {
      g.fillStyle = '#e8e2d0';
      g.fillRect(0, 0, gw, gh);
      words(g, ['TENURED', 'L8 4 CLS', 'DEANS 1'][paint], gw / 2, 8, 9, '#3f5d49', { font: BLOCK, room: 46 });
    });
  },
  // Every chair the school has thrown out since it opened.
  skip({ m }, { x: cx, z: cz, w, d, top }) {
    const [l, h] = [w / 2, d / 2];
    const tint = [0.5, 0.3, 0.05];
    [1, -1].forEach((k) => {
      const face = [[-l + 0.5, 0.1, h - 0.1], [l - 0.5, 0.1, h - 0.1], [l, top, h], [-l, top, h]];
      m.paint.poly(face.map(([x, y, z]) => [x * k, y, z * k]), tint);
      m.paint.poly([[l - 0.5, 0.1, h - 0.1], [l - 0.5, 0.1, -h + 0.1], [l, top, -h], [l, top, h]].map(([x, y, z]) => [x * k, y, z * k]), tint);
      m.paint.box(-l - 0.04, top - 0.12, Math.min(k * h, k * (h + 0.06)), l + 0.04, top, Math.max(k * h, k * (h + 0.06)), tint, { bottom: true });
      [-0.9, 0.9].forEach((u) => m.paint.bar([u, 0.2, k * (h - 0.06)], [u, top - 0.1, k * (h + 0.02)], 0.08, 0.06, tint));
    });
    m.dark.box(-l + 0.05, top - 0.3, -h + 0.05, l - 0.05, top - 0.22, h - 0.05, 0.8);
    const heap = [[-1.4, 0.2, 0.4, 0.5], [-0.5, -0.3, 2, 0.7], [0.4, 0.3, 3.6, 0.62], [1.2, -0.2, 5.2, 0.5], [0, 0.1, 1, 1]];
    heap.forEach(([u, v, yaw, y], i) => {
      place(m, cx + u, y + 0.35, cz + v, yaw);
      const c = [ORANGE, BLUE, [0.3, 0.32, 0.2]][i % 3];
      m.paint.poly([[-0.2, 0.1, 0.2], [0.2, 0.25, 0.2], [0.2, 0.25, -0.2], [-0.2, 0.1, -0.2]], c);
      m.paint.poly([[-0.2, 0.1, -0.2], [0.2, 0.25, -0.2], [0.2, 0.25, 0.2], [-0.2, 0.1, 0.2]], c);
      m.paint.poly([[-0.2, 0.14, 0], [-0.36, 0.52, 0], [-0.36, 0.52, 0.36], [-0.2, 0.14, 0.36]], c);
      [[-0.18, 0.18], [0.18, 0.18], [-0.18, -0.18], [0.18, -0.18]].forEach(([a, b]) => m.steel.bar([a, 0.18, b], [a + 0.1, 0.6, b * 1.3], 0.025, 0.025, 0.8));
    });
  },
  // The bus has been about to leave since 1977.
  bus({ m, prints }, { w, d, top }) {
    const [l, h] = [w / 2, d / 2];
    const yellow = [0.72, 0.36, 0.03];
    m.paint.box(-l, 0.45, -h, l - 1.3, 1.55, h, yellow, { bottom: true });
    m.paint.box(-l, 2.35, -h, l - 1.3, top - 0.1, h, yellow);
    m.plaster.box(-l + 0.1, top - 0.1, -h + 0.12, l - 1.4, top, h - 0.12, [0.72, 0.7, 0.62]);
    m.glass.box(-l + 0.02, 1.55, -h + 0.02, l - 1.34, 2.35, h - 0.02, 0.7);
    m.paint.box(l - 1.3, 0.45, -h + 0.18, l, 1.42, h - 0.18, yellow, { bottom: true });
    for (let x = -l; x < l - 1.2; x += 0.95) [-h - 0.01, h - 0.05].forEach((z) => m.paint.box(x, 1.55, z, x + 0.12, 2.35, z + 0.06, yellow));
    [0.72, 1.42].forEach((y) => m.dark.box(-l - 0.01, y, -h - 0.015, l - 1.29, y + 0.07, h + 0.015, 0.7));
    m.dark.box(l - 0.04, 0.55, -h + 0.4, l + 0.03, 1.2, h - 0.4, 1.2);
    m.dark.box(l - 0.1, 0.36, -h + 0.05, l + 0.14, 0.56, h - 0.05, 0.8, { bottom: true });
    [-1, 1].forEach((k) => m.glow.tube([[l, 0.95, k * (h - 0.42), 0.12], [l + 0.05, 0.95, k * (h - 0.42), 0.1]], 10, [1.3, 1.1, 0.7]));
    [-l + 2, l - 1.4].forEach((x) => [-1, 1].forEach((k) => {
      m.dark.tube([[x, 0.48, k * (h - 0.32), 0.48], [x, 0.48, k * (h + 0.02), 0.48]], 16, 0.8);
      m.steel.tube([[x, 0.48, k * h, 0.24], [x, 0.48, k * (h + 0.04), 0.2]], 10, 0.6);
    }));
    [1, -1].forEach((k) => {
      const z = k * (h + 0.02);
      prints.lay([[-3.4 * k - 0.6, 0.86, z], [3.4 * k - 0.6, 0.86, z], [3.4 * k - 0.6, 1.36, z], [-3.4 * k - 0.6, 1.36, z]], 6.8, 0.5, (g, gw) => words(g, 'SCHOOL BUS · BACK IN FIVE', gw / 2, 26, 34, '#1d1a16', { font: BLOCK, room: gw - 20 }), { fine: 0.7 });
    });
  },
};

// ----------------------------------------------------------------- the halls
// A Tudor arch across a passage, `half` wide each way, on whatever `place` faced.
function tudor(m, half, wide, top, skin, tint) {
  const p = [[-half, 0], [-half, 2.75], [-half * 0.8, 3.35], [-half * 0.42, 3.75], [0, 4], [half * 0.42, 3.75], [half * 0.8, 3.35], [half, 2.75], [half, 0]];
  const t = 0.24;
  [t, -t].forEach((z) => {
    const face = (pts, batch, color) => batch.poly((z > 0 ? pts : [...pts].reverse()).map(([x, y]) => [x, y, z]), color);
    [-1, 1].forEach((k) => face(k > 0 ? [[half, 0], [wide, 0], [wide, top], [half, top]] : [[-wide, 0], [-half, 0], [-half, top], [-wide, top]], skin, tint));
    p.slice(1).forEach(([x1, y1], i) => {
      const [x0, y0] = p[i];
      if (x1 > x0) face([[x0, y0], [x1, y1], [x1, top], [x0, top]], skin, tint);
      m.stone.bar([x0, y0, z], [x1, y1, z], 0.1, 0.24, 0.92);
    });
  });
  p.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = p[i];
    m.stone.poly([[x0, y0, t], [x0, y0, -t], [x1, y1, -t], [x1, y1, t]].reverse(), 0.8);
  });
}

// Skirting, a cap on the tiles and a cornice, all round a school room.
function trims(m, world, id, cap, batch = m.tile) {
  const r = world.rooms.find((q) => q.id === id);
  around(m, world, r, [0, 0.2], (a, b) => batch.box(a, 0, 0, b, 0.2, 0.035, cap));
  around(m, world, r, [1.44, 1.56], (a, b) => batch.box(a, 1.44, 0, b, 1.56, 0.045, cap, { bottom: true }));
  around(m, world, r, [4.3, 4.6], (a, b) => m.wood.box(a, 4.36, 0, b, 4.6, 0.12, 0.6, { bottom: true, top: false }));
}

function oldHall({ m, prints, light }, world) {
  trims(m, world, 'hall', GREEN);
  [-3.6, 7.6].forEach((x) => {
    place(m, x, 0, -24, E);
    tudor(m, 3.05, 3.7, CEIL, m.plaster, CREAM);
  });
  for (let x = -29; x < 34; x += 7.2) schoolLamp(m, x + (Math.abs(x + 7.4) < 1 ? 1.4 : 0), -24, CEIL, 0.75);
  light.pool(2, -22.4, 2.6, [0.16, 0.12, 0.06]);
  // The front doors, hooked open against the wall, and the lantern between them.
  [-2.75, 6.75].forEach((x) => {
    place(m, x, 0, -27.66, 0);
    m.wood.box(-1.35, 0.02, 0, 1.35, 3.4, 0.09, 0.5);
    [-0.68, 0.68].forEach((u) => {
      m.wood.box(u - 0.55, 0.2, 0.09, u + 0.55, 1.5, 0.11, 0.66);
      flat(m.glass, u - 0.5, 1.75, u + 0.5, 3.1, 0.1, 1.2);
      [-0.17, 0.17].forEach((v) => m.wood.box(u + v - 0.02, 1.75, 0.1, u + v + 0.02, 3.1, 0.125, 0.55));
      m.wood.box(u - 0.5, 2.5, 0.1, u + 0.5, 2.54, 0.125, 0.55, { bottom: true });
      m.steel.box(u * 0.2 - 0.02, 1.52, 0.1, u * 0.2 + 0.02, 1.7, 0.15, [1.2, 0.85, 0.35]);
    });
  });
  // North side, between the windows: ninety years of classes.
  place(m, 0, 0, -27.7, 0);
  framed(m, prints, -21.8, 2.7, 1.7, 1.15, photo('1934', 'FIRST CLASS, FIRST DAY', 9));
  framed(m, prints, -17, 2.7, 1.5, 1, photo('1951', 'STATE MARBLES CHAMPIONS', 5));
  framed(m, prints, -12.2, 2.75, 1.9, 1.25, photo('1968', 'DEBATE TEAM (NOBODY AGREED TO SIT)', 8));
  framed(m, prints, -7.4, 2.7, 1.2, 1, photo('1977', 'NEW LIBRARY, OLD BOOKS', 4));
  framed(m, prints, 11.4, 2.75, 1.7, 1.1, notice([['HONOR ROLL', 0.2, 18], ['Perfect attendance:', 0.45, 13], ['the oak', 0.62, 13], ['Most improved: the roof', 0.82, 13]], '#e9dfc4', '#5d3a2c', TYPED));
  prints.hang(16.2, 2.8, 0.03, 1.6, 1.3, (g) => {
    outline(g, [[2, 6], [158, 6], [80, 126]], '#7a2f24');
    words(g, 'SPELLING', 80, 28, 22, '#efe2bf', { font: BLOCK });
    words(g, '2ND', 80, 58, 26, '#efe2bf', { font: BLOCK });
    words(g, '1962', 80, 88, 14, '#efe2bf', { font: BLOCK });
  });
  framed(m, prints, 21, 2.7, 1.5, 1.1, photo('1999', 'LAST CHALK SHORTAGE', 6));
  // A cork board that has never been cleared.
  frame(m, 25.8, 2.6, 1.8, 1.4, 0.6);
  prints.hang(25.8, 2.6, 0.06, 1.8, 1.4, (g, w, h) => {
    paper(g, w, h, '#a07a4e');
    [['ROOM 104', 'MOVED TO', 'ROOM 104', 8, 8, '#f3ead2'], ['LOST', 'one skateboard', 'answers to Gary', 66, 12, '#e4b95e'], ['STUDY', 'GROUP', 'cancelled: studying', 122, 6, '#a9c0bd'], ['YOGA', 'FOR', 'TEACHERS', 14, 76, '#d99a86'], ['HAVE YOU SEEN', 'THIS GATOR', 'yes', 68, 74, '#f3ead2'], ['CHOIR', 'needs one', 'who can sing', 126, 78, '#c9cfa0']].forEach(([a, b, c, x, y, back]) => {
      g.fillStyle = back;
      g.fillRect(x, y, 48, 54);
      words(g, a, x + 24, y + 12, 9, '#3a2c22', { font: BLOCK, room: 42 });
      words(g, b, x + 24, y + 26, 8, '#3a2c22', { font: TYPED, room: 42 });
      words(g, c, x + 24, y + 40, 7, '#3a2c22', { font: TYPED, room: 42 });
      blob(g, x + 24, y + 3, 2, 2, '#a8553a');
    });
  });
  // South side: lockers, a banner over them, and the rules.
  lockers(m, -21.4, -15.4, -20.3, Math.PI);
  lockers(m, 6, 8.6, -20.3, Math.PI);
  place(m, 0, 0, -20.3, Math.PI);
  prints.hang(18.5, 3, 0.03, 5.6, 0.9, (g, w, h) => {
    paper(g, w, h, '#e2d3ae');
    words(g, 'WELCOME BACK. SIT UP STRAIGHT.', w / 2, h / 2, 34, '#7a2f24', { font: HAND, room: w - 30 });
  }, { fine: 0.7 });
  prints.hang(-13, 2.7, 0.03, 1.3, 1.5, notice([['NO', 0.22, 40], ['RUNNING', 0.45, 24], ['(nobody said', 0.68, 13], ['anything about wheels)', 0.8, 11]], '#d8a62c', '#1d1a16'));
  prints.hang(-19, 2.7, 0.03, 1.3, 1.5, notice([['HALL PASS', 0.2, 20], ['REQUIRED', 0.38, 20], ['Ask the hall.', 0.68, 14]], '#4d6674', '#f0e6cb'));
  // A clock over the far door, stopped at half past two like the one outside.
  place(m, 33.7, 0, -24, -Math.PI / 2);
  clock(m, 0, 3.95, 0.02, 0.3);
}

function clock(m, x, y, z, r) {
  const dial = (k, d) => Array.from({ length: 18 }, (_, i) => [x + Math.cos((i / 18) * 6.283) * r * k, y + Math.sin((i / 18) * 6.283) * r * k, z + d]);
  m.dark.poly(dial(1.12, 0.01), 1.2);
  m.plaster.poly(dial(1, 0.02), [0.9, 0.87, 0.78]);
  for (let i = 0; i < 12; i += 1) {
    const [c, s] = [Math.cos((i / 12) * 6.283) * r, Math.sin((i / 12) * 6.283) * r];
    m.dark.bar([x + c * 0.78, y + s * 0.78, z + 0.03], [x + c * 0.93, y + s * 0.93, z + 0.03], r * 0.06, 0.02);
  }
  m.dark.bar([x, y, z + 0.04], [x + r * 0.46, y - r * 0.12, z + 0.04], r * 0.08, 0.02);
  m.dark.bar([x, y, z + 0.04], [x, y - r * 0.76, z + 0.04], r * 0.06, 0.02);
}

function eastHall({ m, prints }, world) {
  trims(m, world, 'east', [0.3, 0.14, 0.08]);
  for (let z = -16.6; z < 20; z += 6.6) schoolLamp(m, 30, z, CEIL, 0.75);
  lockers(m, -17.6, -12.8, 33.7, -Math.PI / 2, 'z');
  lockers(m, -7, 1.8, 33.7, -Math.PI / 2, 'z');
  // Washing line of paintings, all of the same thing.
  place(m, 33.7, 0, 0, -Math.PI / 2);
  prints.hang(11.9, 4.02, 0.03, 7, 0.42, (g, w, h) => {
    paper(g, w, h, '#e2d3ae');
    words(g, 'GRADE 2: WHAT I SAW AT RECESS', w / 2, h / 2, 26, '#7a2f24', { font: HAND, room: w - 30 });
  }, { fine: 0.7 });
  [[3, 0], [9, 2], [15, 4]].forEach(([c, n]) => {
    m.dark.bar([c - 1.5, 3.5, 0.05], [c + 1.5, 3.5, 0.05], 0.015, 0.015, 2);
    [0, 1].forEach((i) => {
      const x = c + (i - 0.5) * 1.5;
      m.wood.box(x - 0.02, 3.42, 0.04, x + 0.02, 3.54, 0.07, 1.1);
      prints.lay([[x - 0.6, 2.54, 0.05], [x + 0.6, 2.56 + i * 0.05, 0.05], [x + 0.6, 3.46, 0.05], [x - 0.6, 3.45, 0.05]], 0.6, 0.45, (g, w, h) => {
        paper(g, w, h, ['#efe6d0', '#dfe3da', '#ecdcc0'][(n + i) % 3]);
        WITNESS[n + i](g);
      }, { fine: 2 });
    });
  });
  place(m, 26.3, 0, 0, Math.PI / 2);
  prints.hang(-5.9, 2.7, 0.03, 1.5, 1.7, notice([['TODAY', 0.13, 20], ['Reading', 0.34, 16], ['Writing', 0.48, 16], ['Arithmetic', 0.62, 16], ['Recess (contested)', 0.8, 13]], '#33505a', '#f0e6cb', HAND));
  prints.hang(-12, 2.7, 0.03, 1.5, 1.7, (g, w, h) => {
    paper(g, w, h, '#7a2f24');
    words(g, 'READ', w / 2, 34, 40, '#efe2bf', { font: BLOCK });
    gator(g, w / 2, 100, 1.2, '#a9b87a');
    words(g, 'it is quieter', w / 2, 150, 14, '#efe2bf', { font: TYPED });
  });
  // Which room is which.
  place(m, 33.7, 0, -10, -Math.PI / 2);
  m.wood.box(-0.9, 3.5, 0, 0.9, 3.95, 0.05, 0.5, { bottom: true });
  prints.hang(0, 3.72, 0.06, 1.7, 0.36, (g, w, h) => words(g, 'ROOM 104', w / 2, h / 2, 26, '#efe2bf'));
}

function classroom({ m, prints }, world) {
  const r = world.rooms.find((q) => q.id === 'class');
  around(m, world, r, [0.94, 1.06], (a, b) => m.wood.box(a, 0.94, 0, b, 1.06, 0.06, 0.5, { bottom: true }));
  place(m, 47.7, 0, -10, -Math.PI / 2);
  frame(m, 0, 2.15, 8, 1.8, 0.6);
  m.wood.box(-4, 1.16, 0, 4, 1.2, 0.16, 0.6, { bottom: true });
  [-2.2, 0.4, 0.9].forEach((x) => m.plaster.box(x, 1.2, 0.08, x + 0.14, 1.22, 0.1, CREAM));
  prints.hang(0, 2.15, 0.06, 8, 1.8, (g, w, h) => {
    paper(g, w, h, '#23382f');
    for (let i = 0; i < 9; i += 1) blob(g, (i * 97) % w, (i * 53) % h, 90, 26, 'rgba(220,226,210,0.035)', i);
    words(g, 'LESSON ONE:  BEND YOUR KNEES', 300, 42, 34, '#dfe6d6', { font: HAND, room: 540 });
    words(g, '(if you have knees)', 300, 84, 22, '#c3cdb9', { font: HAND });
    words(g, 'speed = height you were brave enough to drop from', 300, 138, 18, '#c3cdb9', { font: HAND, room: 540 });
    g.strokeStyle = '#dfe6d6';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(600, 40);
    g.bezierCurveTo(606, 130, 650, 150, 770, 150);
    g.stroke();
    gator(g, 700, 118, 0.62, '#b9c7a4');
    words(g, 'h', 588, 96, 22, '#e0b45e', { font: HAND });
  });
  prints.hang(0, 3.3, 0.03, 8, 0.32, (g, w, h) => {
    paper(g, w, h, '#e9dfc4');
    words(g, 'Aa Bb Cc Dd Ee Ff Gg Hh Ii Jj Kk Ll Mm Nn Oo Pp Qq Rr Ss Tt Uu Vv Ww Xx Yy Zz', w / 2, h / 2, 20, '#3f5d49', { room: w - 24 });
  });
  prints.hang(5.6, 2.3, 0.03, 1.9, 1.5, atlas);
  place(m, 48, 0, -8, -Math.PI / 2);
  clock(m, 0, 4.05, 0.32, 0.26);
  [38.4, 41.4].forEach((x) => [-16, -13.6, -6.4, -4].forEach((z) => chair(m, x - 0.85, z, Math.PI / 2, ORANGE)));
  place(m, 44.6, 0.8, -10, 0);
  ball(m.paint, 0.1, 0.07, -1.2, 0.07, [0.4, 0.05, 0.03]);
  m.plaster.box(-0.3, 0, 0.5, 0.2, 0.09, 1.1, [0.7, 0.66, 0.56]);
  m.plaster.box(-0.26, 0.09, 0.54, 0.18, 0.17, 1.05, [0.45, 0.2, 0.14]);
}

// ---------------------------------------------------------------------- Opus
function opus({
  m, prints, light,
}, world) {
  const r = world.rooms.find((q) => q.id === 'opus');
  around(m, world, r, [1.16, 1.28], (a, b) => m.wood.box(a, 1.16, 0, b, 1.28, 0.08, 0.7, { bottom: true }));
  // Back bar, machine, cups, and the board.
  place(m, -16.32, 0, -4, -Math.PI / 2);
  m.wood.box(-3.4, 0, 0, 1.6, 0.95, 0.6, 0.5);
  m.stone.box(-3.45, 0.95, 0, 1.65, 1.02, 0.64, [0.32, 0.31, 0.3]);
  m.steel.box(-2.4, 1.02, 0.06, -1, 1.55, 0.56, 0.95);
  m.dark.box(-2.3, 1.08, 0.56, -1.1, 1.3, 0.6);
  [-2.1, -1.6].forEach((x) => m.dark.tube([[x, 1.3, 0.58, 0.05], [x, 1.3, 0.75, 0.035]], 8));
  [-0.5, 0, 0.5, 1].forEach((x, i) => m.paint.tube([[x, 1.02, 0.3, 0.1], [x, 1.36, 0.3, 0.1], [x, 1.42, 0.3, 0.05]], 10, [ORANGE, [0.5, 0.3, 0.15], CREAM, BLUE][i]));
  [1.9, 2.4].forEach((y) => {
    m.wood.box(-3.4, y, 0, 1.6, y + 0.05, 0.3, 0.6, { bottom: true });
    for (let x = -3.2; x < 1.4; x += 0.28) m.paint.tube([[x, y + 0.05, 0.16, 0.06], [x, y + 0.2, 0.16, 0.075]], 8, CREAM);
  });
  frame(m, -0.9, 3.5, 5.6, 1.5, 0.45);
  prints.hang(-0.9, 3.5, 0.06, 5.6, 1.5, (g, w, h) => {
    paper(g, w, h, '#231d1a');
    [['ESPRESSO', '2'], ['LATTE', '4'], ['COLD BREW', '4'], ['GATOR NITRO', '5'], ['DECAF', 'why'], ['REFILL', 'be nice']].forEach(([a, b], i) => {
      const [x, y] = [30 + Math.floor(i / 3) * 280, 30 + (i % 3) * 45];
      words(g, a, x, y, 27, '#f3e6c8', { font: BLOCK, align: 'left', room: 180 });
      words(g, b, x + 236, y, 27, '#e0a35c', { font: HAND, align: 'right' });
    });
  }, { tint: 1.5 });
  // The pastry case and a tip jar on the counter's end.
  place(m, -21, 1.05, -6.3, 0);
  m.pane.box(-0.42, 0, -0.55, 0.42, 0.42, 0.55, 1);
  m.steel.box(-0.44, 0.42, -0.57, 0.44, 0.45, 0.57, 0.8, { bottom: true });
  [-0.35, 0, 0.35].forEach((z, i) => [-0.18, 0.18].forEach((x) => ball(m.paint, x, 0.08, z, 0.1, [[0.45, 0.22, 0.07], [0.36, 0.14, 0.05], [0.5, 0.32, 0.12]][i], 8)));
  // A rope to queue by, on brass posts.
  const rope = world.rails.find((q) => q.kind === 'rope');
  place(m, 0, 0, 0, 0);
  const posts = 4;
  for (let i = 0; i < posts; i += 1) {
    const x = rope.a[0] + (rope.len * i) / (posts - 1);
    const z = rope.a[2];
    m.steel.tube([[x, 0, z, 0.17], [x, 0.03, z, 0.16], [x, 0.06, z, 0.03], [x, 0.76, z, 0.03], [x, 0.8, z, 0.055], [x, 0.86, z, 0.03]], 10, [1.25, 0.9, 0.4]);
    const next = x + rope.len / (posts - 1);
    if (i < posts - 1) m.paint.tube(Array.from({ length: 7 }, (_, k) => [x + ((next - x) * k) / 6, 0.76 - Math.sin((k / 6) * Math.PI) * 0.12, z, 0.026]), 6, [0.3, 0.05, 0.04]);
  }
  [[-31, -8], [-27.5, -9.4], [-24, -8], [-27.5, -14], [-24, -14.8], [-21, -2.6], [-21, -5.4], [-17, -15], [-17, -17.4], [-33.3, -4.6], [-33.3, -2.2]].forEach(([x, z], i) => {
    pendant(m, x, z, CEIL, 1.5 + (i % 3) * 0.12, [[0.3, 0.08, 0.04], [0.07, 0.05, 0.03], [0.1, 0.16, 0.13]][i % 3]);
    light.pool(x, z, 1.7, [0.14, 0.085, 0.03]);
  });
  [-5.2, -4, -2.8, -1.6].forEach((z) => stool(m, -32.75, z));
  [-17.6, -16.4, -15.2].forEach((z) => stool(m, -17.75, z));
  sofa(m, -33, -15.8, 2.6, Math.PI / 2, [0.36, 0.1, 0.06]);
  [[-30.6, -14.9, Math.PI + 0.3], [-31.9, -14.9, Math.PI - 0.2]].forEach(([x, z, yaw]) => chair(m, x, z, yaw, [0.36, 0.2, 0.1]));
  // Gigs nobody went to, over the bench; the oak, over the far bar.
  place(m, -31.2, 0, -19.7, 0);
  prints.hang(-1.3, 2.6, 0.03, 1.1, 1.6, (g, w, h) => {
    paper(g, w, h, '#4d6674');
    words(g, 'THE TENURE', w / 2, 24, 18, '#f0e6cb', { font: BLOCK, room: 98 });
    words(g, 'TRACK', w / 2, 46, 22, '#e0a35c', { font: BLOCK, room: 98 });
    blob(g, w / 2, 92, 30, 30, '#e0a35c');
    gator(g, w / 2, 90, 0.6, '#2b3a40');
    words(g, 'six years, one song', w / 2, 145, 9, '#f0e6cb', { font: TYPED });
  });
  prints.hang(0, 2.5, 0.03, 1.1, 1.6, notice([['OPEN MIC', 0.2, 20], ['WEDNESDAY', 0.36, 16], ['please', 0.62, 13], ['be brief', 0.72, 13]], '#d9a17c', '#3a1f16'));
  prints.hang(1.3, 2.6, 0.03, 1.1, 1.6, notice([['SMALL', 0.2, 24], ['PRINT', 0.36, 24], ['a reading', 0.6, 13], ['bring glasses', 0.75, 13]], '#e9dfc4', '#7a2f24'));
  place(m, -16.3, 0, -16.2, -Math.PI / 2);
  framed(m, prints, 0, 2.7, 3.4, 1.7, (g, w, h) => {
    paper(g, w, h, '#d9b36a');
    blob(g, 170, 60, 130, 44, '#6b7a44');
    blob(g, 100, 74, 70, 30, '#7f8a52');
    blob(g, 250, 78, 60, 26, '#5f6d3d');
    outline(g, [[150, 170], [160, 80], [90, 60], [168, 74], [172, 40], [182, 74], [250, 62], [190, 86], [196, 170]], '#4a3324');
    paperEdge(g, w, h);
  }, { fine: 0.6 });
  // The name, over the way in from the hall and over the street door.
  place(m, -25, 0, -0.32, Math.PI);
  prints.hang(0, 3.98, 0.03, 5, 0.62, name, { tint: 1.3 });
  place(m, -34.32, 0, -10, -Math.PI / 2);
  m.dark.box(-3.3, 3.52, 0, 3.3, 4.5, 0.16, 1, { bottom: true });
  prints.hang(0, 4.02, 0.18, 6, 0.74, name, { tint: 1.5 });
  // Striped awning over the patio door.
  for (let i = 0; i < 10; i += 1) {
    const a = -3.2 + i * 0.64;
    const tint = i % 2 ? CREAM : [0.45, 0.2, 0.1];
    m.plaster.poly([[a, 3.1, 1.7], [a + 0.64, 3.1, 1.7], [a + 0.64, 3.5, 0.05], [a, 3.5, 0.05]], tint);
    m.plaster.poly([[a + 0.64, 3.1, 1.7], [a, 3.1, 1.7], [a, 3.5, 0.05], [a + 0.64, 3.5, 0.05]], 0.4);
  }
}

const name = (g, w, h) => words(g, 'OPUS COFFEE', w / 2, h / 2, h * 0.86, '#f7ead2', { room: w - 20 });
const paperEdge = (g, w, h) => {
  g.strokeStyle = 'rgba(60,34,14,0.5)';
  g.lineWidth = 6;
  g.strokeRect(3, 3, w - 6, h - 6);
};

// A wire of bulbs from one point to another, sagging.
function bulbs(m, a, b, n, sag, tint = [2.3, 1.6, 0.75]) {
  place(m, 0, 0, 0, 0);
  const at = (t) => [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t - (k === 1 ? Math.sin(t * Math.PI) * sag : 0));
  for (let i = 0; i < n; i += 1) {
    m.dark.bar(at(i / n), at((i + 1) / n), 0.018, 0.018);
    const [x, y, z] = at((i + 0.5) / n);
    m.glow.tube([[x, y - 0.17, z, 0.02], [x, y - 0.11, z, 0.055], [x, y - 0.03, z, 0.025]], 6, tint);
  }
}

// --------------------------------------------------------------- the library
function kidsCorner({ m, prints }, world) {
  const r = world.rooms.find((q) => q.id === 'reading');
  around(m, world, r, [0.9, 1.02], (a, b) => m.wood.box(a, 0.9, 0, b, 1.02, 0.06, [0.85, 0.5, 0.16], { bottom: true }));
  // The sun and its planets hang over the rug, more or less in order.
  const planet = (a, out, y, size, tint, hoop) => {
    place(m, -25 + Math.sin(a) * out, y, 9 + Math.cos(a) * out, a);
    ball(m.paint, 0, 0, 0, size, tint, 14);
    m.dark.bar([0, size, 0], [0, CEIL - y, 0], 0.012, 0.012);
    if (hoop) for (let i = 0; i < 16; i += 1) m.paint.bar([Math.sin(i * 0.3927) * size * 1.7, Math.cos(i * 0.3927) * 0.12, Math.cos(i * 0.3927) * size * 1.7], [Math.sin((i + 1) * 0.3927) * size * 1.7, Math.cos((i + 1) * 0.3927) * 0.12, Math.cos((i + 1) * 0.3927) * size * 1.7], 0.1, 0.02, [0.6, 0.42, 0.18]);
  };
  place(m, -25, 3.7, 9, 0);
  ball(m.glow, 0, 0, 0, 0.42, [1.7, 1.15, 0.4], 16);
  m.dark.bar([0, 0.42, 0], [0, 0.9, 0], 0.012, 0.012);
  planet(0.6, 1.2, 3.5, 0.1, [0.36, 0.3, 0.24]);
  planet(2.4, 1.6, 3.9, 0.15, [0.62, 0.45, 0.2]);
  planet(4.3, 2.1, 3.5, 0.17, [0.08, 0.24, 0.36]);
  planet(5.6, 2.6, 3.8, 0.13, [0.5, 0.13, 0.06]);
  planet(1.4, 3.2, 3.7, 0.36, [0.56, 0.36, 0.2]);
  planet(3.2, 3.8, 3.8, 0.29, [0.6, 0.46, 0.22], true);
  planet(5, 4.2, 3.6, 0.2, [0.2, 0.4, 0.44]);
  // Low walls have pictures at the height of the readers.
  place(m, 0, 0, 0.3, 0);
  prints.hang(-31, 2.3, 0.03, 4.6, 2.4, (g, w, h) => {
    paper(g, w, h, '#8fb0ac');
    blob(g, w * 0.8, 50, 26, 26, '#e6bd57');
    outline(g, [[0, h], [0, 170], [140, 150], [300, 176], [w, 150], [w, h]], '#71865f');
    outline(g, [[170, 220], [186, 120], [130, 70], [196, 100], [206, 50], [220, 104], [290, 84], [226, 124], [240, 220]], '#5d4430');
    [[150, 62, 60, 34], [215, 40, 66, 34], [285, 70, 54, 32]].forEach(([x, y, a, b]) => blob(g, x, y, a, b, '#4f7046'));
    gator(g, 90, 188, 1, '#5f7d45');
    words(g, 'GO OUTSIDE (AFTER THIS PAGE)', w / 2, h - 12, 16, '#f3ead2', { font: HAND });
  }, { fine: 0.6 });
  prints.hang(-19.2, 2.3, 0.03, 3.2, 1.9, notice([['TIME OUT', 0.2, 34], ['is over there', 0.44, 20], ['Please take a book.', 0.7, 20], ['You may be a while.', 0.84, 16]], '#d99a34', '#3a241a', HAND), { fine: 0.7 });
  // Small chairs, one of them taken by a bear.
  [[-22, 3.4, 1.6], [-22, 5.8, 1.6], [-19.2, 3.4, -1.6], [-19.2, 5.8, -1.6]].forEach(([x, z, yaw], i) => chair(m, x, z, yaw, [[0.45, 0.12, 0.06], [0.08, 0.24, 0.3], [0.6, 0.36, 0.06], [0.2, 0.3, 0.12]][i]));
  place(m, -19.2, 0.47, 5.8, -1.6);
  ball(m.hedge, 0, 0.2, 0, 0.19, [1.3, 0.75, 0.4]);
  ball(m.hedge, 0, 0.47, 0.02, 0.14, [1.3, 0.75, 0.4]);
  [-0.1, 0.1].forEach((x) => ball(m.hedge, x, 0.58, 0, 0.05, [1.1, 0.6, 0.3], 7));
  // The bulkhead where the low ceiling stops.
  place(m, -25, 0, 20, 0);
  m.wood.box(-8.7, 4.2, -0.2, 8.7, 7.2, 0.2, 0.5, { bottom: true });
  prints.hang(0, 5, 0.22, 9, 0.8, (g, w, h) => words(g, "CHILDREN'S CORNER", w / 2, h / 2, 62, '#f0dca8', { room: w - 20 }), { fine: 0.6 });
  prints.hang(0, 4.4, 0.22, 6, 0.3, (g, w, h) => words(g, 'mind your head, if you are over nine', w / 2, h / 2, 20, '#d9b36a', { font: TYPED }));
  for (let i = 0; i < 22; i += 1) {
    const x = -8.2 + i * 0.78;
    m.paint.poly([[x - 0.24, 4.2, -0.24], [x, 3.86, -0.24], [x + 0.24, 4.2, -0.24]].reverse(), [ORANGE, [0.08, 0.24, 0.3], [0.6, 0.36, 0.06], [0.2, 0.3, 0.12]][i % 4]);
    m.paint.poly([[x - 0.24, 4.2, -0.24], [x, 3.86, -0.24], [x + 0.24, 4.2, -0.24]], [ORANGE, [0.08, 0.24, 0.3], [0.6, 0.36, 0.06], [0.2, 0.3, 0.12]][i % 4]);
  }
}

function readingRoom(kit, world) {
  const { m, prints, light, books } = kit;
  const r = world.rooms.find((q) => q.id === 'stacks');
  around(m, world, r, [1.26, 1.4], (a, b) => m.wood.box(a, 1.26, 0, b, 1.4, 0.09, 0.8, { bottom: true }));
  around(m, world, r, [0, 0.2], (a, b) => m.wood.box(a, 0, 0, b, 0.2, 0.05, 0.4));
  around(m, world, r, [4.24, 4.4], (a, b) => m.wood.box(a, 4.24, 0, b, 4.4, 0.1, 0.65, { bottom: true }));
  // Daylight high up, over every window of the long wall and over the courtyard.
  const lancet = (x, w) => {
    m.stone.box(x - w / 2 - 0.12, 4.6, 0, x + w / 2 + 0.12, 4.72, 0.12, 1, { bottom: true });
    const top = (u) => 6.1 + 0.75 * (1 - Math.abs(u / (w / 2)) ** 1.6);
    for (let i = 0; i < 6; i += 1) {
      const [a, b] = [x - w / 2 + (w * i) / 6, x - w / 2 + (w * (i + 1)) / 6];
      m.glow.poly([[a, 4.72, 0.02], [b, 4.72, 0.02], [b, top(b - x), 0.02], [a, top(a - x), 0.02]], [0.86, 0.92, 0.9]);
      m.stone.bar([a, top(a - x), 0.04], [b, top(b - x), 0.04], 0.1, 0.14);
      if (i) m.wood.box(a - 0.025, 4.72, 0.02, a + 0.025, top(a - x), 0.06, 0.45);
    }
    [5.3, 5.9].forEach((y) => m.wood.box(x - w / 2, y, 0.02, x + w / 2, y + 0.05, 0.05, 0.45, { bottom: true }));
  };
  place(m, 0, 0, 39.7, Math.PI);
  [-30, -24.5, -19, -13.5, -8, 8, 13.5, 19, 24.5, 30].forEach((x) => lancet(-x, 2.6));
  place(m, 0, 0, 20.3, 0);
  [-10, -4, 5, 17.5, 30].forEach((x) => lancet(x, x === 17.5 ? 7 : 2.6));
  // The globe over the compass, seen from every door.
  place(m, 1.6, 0, 29, 0);
  m.steel.tube([[0, 6.6, 0, 0.03], [0, 7.2, 0, 0.03]], 6, [1.1, 0.8, 0.35]);
  const hoop = Array.from({ length: 25 }, (_, i) => [Math.sin((i / 24) * 6.283) * 1.5, 5.2 + Math.cos((i / 24) * 6.283) * 1.5, 0, 0.045]);
  m.steel.tube(hoop, 7, [1.2, 0.85, 0.35], { cap: false });
  prints.globe(0, 5.2, 0, 1.34);
  light.pool(1.6, 29, 5, [0.1, 0.08, 0.05]);
  // Study tables: two green lamps each, chairs pushed back.
  [-14, -7].forEach((x, i) => {
    [-1.1, 1.1].forEach((u) => deskLamp(m, x + u, 0.75, 35.6));
    light.pool(x, 35.6, 2.6, [0.13, 0.11, 0.05], { y: 0.04 });
    [[-1, 34.3, 0.1], [0.9, 34.1, -0.3], [-0.8, 36.9, Math.PI], [1.1, 37.1, Math.PI + 0.4]].forEach(([u, z, yaw]) => chair(m, x + u, z, yaw, [0.3, 0.15, 0.07]));
    place(m, x + (i ? 0.2 : -0.3), 0.75, 35.4, i);
    ['a', 'b', 'c'].forEach((_, k) => m.plaster.box(-0.2 + k * 0.02, k * 0.06, -0.14, 0.2, k * 0.06 + 0.055, 0.14, [[0.45, 0.2, 0.14], [0.14, 0.24, 0.28], [0.5, 0.42, 0.2]][k]));
  });
  // The map corner: the world, what is left of it to draw, and a small globe.
  place(m, 17.5, 0, 20.3, 0);
  frame(m, 0, 3, 5.2, 2.3, 0.5);
  prints.hang(0, 3, 0.06, 5.2, 2.3, (g, w, h) => {
    atlas(g, w, h);
    words(g, 'YOU ARE HERE', w * 0.4, h * 0.3, 11, '#7a2f24', { font: BLOCK, align: 'left' });
    blob(g, w * 0.272, h * 0.335, 3.4, 3.4, '#a02c1c');
    g.strokeStyle = '#7a2f24';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(w * 0.28, h * 0.335);
    g.lineTo(w * 0.395, h * 0.3);
    g.stroke();
  }, { fine: 0.8 });
  prints.hang(-4.6, 2.9, 0.03, 1.7, 1.9, notice([['OVERDUE', 0.14, 24], ['P. Muir', 0.36, 15], ['since 1977', 0.47, 13], ['We just want', 0.68, 14], ['to talk.', 0.8, 14]], '#e9dfc4', '#7a2f24', TYPED));
  prints.hang(5, 2.9, 0.03, 1.9, 1.9, notice([['QUIET', 0.2, 34], ['PLEASE', 0.38, 26], ['wheels are', 0.65, 16], ['not quiet', 0.78, 16]], '#33505a', '#f0e6cb'));
  place(m, 19.4, 0.75, 23.2, 0.4);
  m.wood.tube([[0, 0, 0, 0.16], [0, 0.04, 0, 0.05], [0, 0.12, 0, 0.03]], 10, 0.6);
  ball(m.paint, 0, 0.38, 0, 0.26, [0.1, 0.26, 0.32], 16);
  place(m, 17, 0.752, 23.1, 0.1);
  prints.lay([[-0.7, 0.004, 0.45], [0.7, 0.004, 0.45], [0.7, 0.004, -0.45], [-0.7, 0.004, -0.45]], 1.4, 0.9, atlas, { fine: 0.7 });
  // Rules for the desk, and what is on which shelf.
  place(m, -11.6, 0, 27.79, Math.PI);
  prints.hang(0, 0.55, 0.03, 5, 0.46, (g, w, h) => words(g, 'CIRCULATION', w / 2, h / 2, 36, '#e4c98f', { room: w }));
  place(m, -11.6, 0, 29.01, 0);
  prints.hang(0, 0.55, 0.03, 5, 0.46, (g, w, h) => words(g, 'PLEASE KEEP CIRCULATING', w / 2, h / 2, 30, '#e4c98f', { room: w }));
  place(m, -11.6, 1, 28.4, 0);
  m.steel.tube([[2.6, 0, 0.2, 0.05], [2.6, 0.03, 0.2, 0.09], [2.6, 0.1, 0.2, 0.02]], 9, [1.2, 0.85, 0.35]);
  [0, 1, 2, 3].forEach((k) => m.plaster.box(-2.8 + k * 0.03, k * 0.07, -0.2, -2.4 + k * 0.02, k * 0.07 + 0.06, 0.1, [[0.4, 0.12, 0.07], [0.12, 0.2, 0.26], [0.5, 0.4, 0.16], [0.16, 0.24, 0.12]][k]));
  // The far end of the rollers: a sign on a stick, long ignored.
  place(m, -23.4, 0, 29.6, -Math.PI / 2);
  m.dark.box(-0.02, 0, -0.02, 0.02, 1.1, 0.02);
  m.wood.box(-0.42, 1.1, -0.02, 0.42, 1.7, 0.02, 0.5, { bottom: true });
  prints.hang(0, 1.4, 0.03, 0.8, 0.56, notice([['BOOKS ONLY', 0.36, 12], ['this means you', 0.68, 8]], '#e9dfc4', '#7a2f24'));
  // A plank up a heap of withdrawn books, on the way to the shelf tops.
  const plank = world.solids.find((s) => s.look === 'plank');
  place(m, plank.x, 0, plank.z, plank.yaw);
  books.at(plank.x, 0, plank.z, plank.yaw);
  const [hw, hd, h] = [plank.w / 2, plank.d / 2, plank.top];
  m.wood.poly([[hw, 0, -hd], [-hw, 0, -hd], [-hw, h, hd], [hw, h, hd]], [1.15, 0.86, 0.52]);
  [-1, 1].forEach((k) => {
    const x = k * (hw - 0.1);
    const side = [[x, 0, hd], [x, 0, -hd + 0.3], [x, h - 0.08, hd]];
    const uv = [[0, 0], [0, 1.05], [0.42, 0]];
    books.poly(k > 0 ? side : [...side].reverse(), 0.95, k > 0 ? uv : [...uv].reverse());
    m.wood.bar([k * hw, 0.0, -hd], [k * hw, h - 0.03, hd], 0.05, 0.09, 0.7);
  });
  [[15.7, 28.4, 'LB 1025', 'TEACHING'], [24.3, 28.4, 'LC 4001', 'PATIENCE'], [15.7, 35, 'GV 859', 'BALANCE'], [24.3, 35, 'QL 666', 'REPTILES']].forEach(([x, z, a, b], i) => [Math.PI, 0].forEach((yaw) => {
    place(m, x, 0, z, yaw);
    m.wood.box(-0.95, 1.52, 0.5, 0.95, 1.98, 0.54, 0.45, { bottom: true });
    prints.hang(0, 1.75, 0.55, 1.8, 0.42, (g, w, gh) => {
      words(g, a, 8, gh / 2, 17, '#e4c98f', { font: TYPED, align: 'left' });
      words(g, b, w - 8, gh / 2, 17, '#f0e6cb', { align: 'right', room: 88 });
    }, { fine: i > 1 ? 0.8 : 1 });
  }));
  for (let x = -26; x < 34; x += 10.4) {
    [23.6, 36].forEach((z) => {
      if (Math.abs(x - 1.6) > 3) schoolLamp(m, x, z, 7.2, 2.2);
    });
  }
}

// Pairs of rails become the two great limbs.
function oakLimbs(kit, world) {
  const [ox, oz] = world.oak;
  const wood = new Batch(1.4);
  const limbs = world.rails.filter((r) => r.kind === 'limb');
  // Pairs of rails become one curved limb with a rough taper.
  for (let i = 0; i < limbs.length; i += 2) {
    const [a, b, c] = [limbs[i].a, limbs[i].b, limbs[i + 1].b];
    const under = (p, r) => [p[0], p[1] - r + 0.02, p[2], r];
    const out = [c[0] - b[0], c[2] - b[2]];
    wood.tube([
      [ox + (a[0] - ox) * 0.2, 2.5, oz + (a[2] - oz) * 0.2, 0.62], under(a, 0.46),
      under(a.map((v, k) => (v + b[k]) / 2), 0.4), under(b, 0.34), under(b.map((v, k) => (v + c[k]) / 2), 0.29), under(c, 0.22),
      [c[0] + out[0] * 0.2, c[1] + 0.05, c[2] + out[1] * 0.2, 0.17], [c[0] + out[0] * 0.42, c[1] + 0.6, c[2] + out[1] * 0.42, 0.11],
      [c[0] + out[0] * 0.6, c[1] + 1.5, c[2] + out[1] * 0.6, 0.04],
    ], 10, 0.95);
  }
  // A flare of roots round the joined trunks.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const r = 2.3 + (i % 3) * 0.5;
    wood.tube([[ox + Math.cos(a) * 0.7, 1.1, oz + Math.sin(a) * 0.7, 0.5], [ox + Math.cos(a) * 1.4, 0.24, oz + Math.sin(a) * 1.4, 0.32],
      [ox + Math.cos(a + 0.15) * r, -0.1, oz + Math.sin(a + 0.15) * r, 0.14]], 7, 0.9);
  }
  kit.add(wood.mesh(new MeshStandardMaterial({
    map: kit.tex.bark.map, normalMap: kit.tex.bark.normalMap, roughness: 1, vertexColors: true,
  })));
}

// --------------------------------------------------------------- the courtyard
function courtyard(kit, world) {
  const { m, prints, light } = kit;
  const [ox, oz] = world.oak;
  oakLimbs(kit, world);
  around(m, world, {
    x0: -16, x1: 26, z0: -20, z1: 20,
  }, [0, 0.55], (a, b) => m.stone.box(a, 0, 0, b, 0.55, 0.09, 0.92));
  // Bulbs from the oak out to the eaves, and lanterns in the lower branches.
  [[-15.4, -19.4], [25.4, -19.4], [25.4, 19.4], [-15.4, 19.4]].forEach(([x, z]) => bulbs(m, [ox + (x - ox) * 0.1, 7.4, oz + (z - oz) * 0.1], [x, 7.6, z], 13, 1.5));
  [[-4.4, 4.4], [3.4, 5], [6.2, 1.6], [4.6, -5.2], [-2.6, -5.6], [-5.8, -1.4]].forEach(([dx, dz], i) => {
    const y = 3.3 + (i % 3) * 0.45;
    place(m, ox + dx, y, oz + dz, i);
    m.dark.bar([0, 0.42, 0], [0, 3, 0], 0.014, 0.014);
    m.dark.tube([[0, 0.36, 0, 0.15], [0, 0.44, 0, 0.03]], 6);
    m.glow.tube([[0, 0.05, 0, 0.07], [0, 0.34, 0, 0.09]], 6, [2.4, 1.6, 0.7]);
    m.dark.tube([[0, 0, 0, 0.13], [0, 0.05, 0, 0.13]], 6);
    [0, 1, 2].forEach((k) => m.dark.bar([Math.sin(k * 2.09) * 0.12, 0.04, Math.cos(k * 2.09) * 0.12], [Math.sin(k * 2.09) * 0.14, 0.37, Math.cos(k * 2.09) * 0.14], 0.014, 0.014));
    light.pool(ox + dx, oz + dz, 3, [0.26, 0.15, 0.05]);
  });
  // Stone over each door, carved when people still said such things out loud.
  const over = (x, z, yaw, w, text, sub) => {
    place(m, x, 0, z, yaw);
    m.stone.box(-w / 2, 3.52, 0, w / 2, 4.3, 0.12, 1, { bottom: true });
    m.stone.box(-w / 2 - 0.1, 4.3, 0, w / 2 + 0.1, 4.42, 0.2, 1, { bottom: true });
    prints.hang(0, sub ? 4.02 : 3.91, 0.14, w - 0.3, 0.42, (g, gw, gh) => words(g, text, gw / 2, gh / 2, 34, '#3a332b', { room: gw }));
    if (sub) prints.hang(0, 3.68, 0.14, w - 0.3, 0.24, (g, gw, gh) => words(g, sub, gw / 2, gh / 2, 17, '#3a332b', { room: gw }));
  };
  over(5, 19.7, Math.PI, 6.8, 'EDUCATION LIBRARY');
  over(-25, 0.3, 0, 6.8, 'EDUCATION LIBRARY');
  over(0, 40.3, 0, 6.8, 'EDUCATION LIBRARY');
  over(25.7, 2, -Math.PI / 2, 6.8, 'EDUCATION', 'the obligation of youth, the republic\u2019s safeguard');
  over(2, -19.7, 0, 6.8, 'OLD NORMAN');
  over(25.7, -10, -Math.PI / 2, 5.8, 'ROOM 104');
  // Teachers' names, over the bench they never got to sit on.
  place(m, 16.5, 0, 19.7, Math.PI);
  m.stone.box(-3.4, 1.1, 0, 3.4, 4.2, 0.16, 1, { bottom: true });
  m.stone.box(-3.6, 4.2, 0, 3.6, 4.38, 0.26, 1, { bottom: true });
  prints.hang(0, 2.65, 0.18, 6.4, 2.9, (g, w) => {
    g.strokeStyle = '#6d6250';
    g.lineWidth = 4;
    [0, 1, 2].forEach((i) => {
      const x = 14 + i * 206;
      g.beginPath();
      g.moveTo(x, 280);
      g.lineTo(x, 90);
      g.quadraticCurveTo(x + 20, 30, x + 100, 14);
      g.quadraticCurveTo(x + 180, 30, x + 200, 90);
      g.lineTo(x + 200, 280);
      g.stroke();
      words(g, ['SOCRATES', 'LOYOLA', 'FROEBEL'][i], x + 100, 130, 32, '#3a332b', { room: 170 });
      words(g, ['asked', 'marched', 'played'][i], x + 100, 172, 22, '#3a332b', { font: 'italic Georgia, serif', room: 170 });
    });
    words(g, 'and whoever had you for homeroom', w / 2, 248, 24, '#3a332b', { room: 560 });
  }, { fine: 0.7 });
  // In memory of the tree.
  place(m, ox - 9.7, 0, oz - 1.4, -Math.PI / 2 + 0.2);
  m.stone.box(-0.8, 0, -0.18, 0.8, 0.75, 0.18);
  prints.hang(0, 0.42, 0.2, 1.5, 0.5, (g, w) => {
    words(g, 'THE NORMAN OAK', w / 2, 16, 16, '#3a332b', { room: w });
    words(g, 'lost to Hurricane Helene, 2024', w / 2, 38, 10, '#3a332b', { room: w });
  });
}

// ----------------------------------------------------------------- the front
function front({ m, prints }, world) {
  around(m, world, {
    x0: -34, x1: 34, z0: -28, z1: 40,
  }, [0, 0.55], (a, b) => m.stone.box(a, 0, 0, b, 0.55, 0.09, 0.92), true);
  // One more storey of brick over the halls, then steep roofs with dormers.
  const EAVE = 8.8;
  const wings = [
    [{
      x0: -34.3, x1: 34.3, z0: -28.3, z1: -19.7,
    }, 'x', ['N', 'S', 'E', 'W'], 6.2], [{
      x0: -34.3, x1: 34.3, z0: 19.7, z1: 40.3,
    }, 'x', ['N', 'S', 'E', 'W'], 8.6], [{
      x0: -34.3, x1: -15.7, z0: -19.7, z1: 19.7,
    }, 'z', ['E', 'W'], 8], [{
      x0: 25.7, x1: 34.3, z0: -19.7, z1: 19.7,
    }, 'z', ['E', 'W'], 6.2],
  ];
  wings.forEach(([r, ridge, sides, rise]) => {
    storeys(m, r, CEIL + 0.05, EAVE, {
      rows: 1, bay: 4.4, w: 2.2, h: 2.3, sill: 0.7, panes: 4, bars: [0.25, 0.49, 0.75],
    }, sides);
    const [x, z] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    const [w, d] = [r.x1 - r.x0, r.z1 - r.z0];
    gable(m, {
      x, z, w, d,
    }, EAVE, rise, ridge, 0.6);
    const [long, half] = ridge === 'x' ? [w, d / 2] : [d, w / 2];
    const up = rise * 0.3;
    const run = (1.5 + 0.8) * (half / rise);
    for (let u = -long / 2 + 5.4; u < long / 2 - 5; u += 7.2) {
      [0, 1].forEach((k) => {
        const yaw = (ridge === 'x' ? 0 : E) + k * Math.PI;
        const out = half * 0.7 + 0.35;
        const along = k ? -u : u;
        // Not where the middle of the front goes up past the roof.
        if (ridge === 'x' && r.z0 < 0 && k && Math.abs(along + 2) > 0 && Math.abs(u - 2) < 9) return;
        place(m, x + Math.sin(yaw) * out + Math.cos(yaw) * along, EAVE + up, z + Math.cos(yaw) * out - Math.sin(yaw) * along, yaw);
        dormer(m, 1.9, 1.5, run);
      });
    }
  });
  storeys(m, {
    x0: 34.3, x1: 48.3, z0: -18.3, z1: 2.3,
  }, CEIL + 0.05, 8, {
    rows: 1, bay: 4.4, w: 2, h: 1.8, sill: 0.6,
  }, ['N', 'S', 'E']);
  place(m, 41.3, 8, -8, 0);
  m.stone.poly([[-7.3, 0, 10.6], [7.3, 0, 10.6], [7.3, 0, -10.6], [-7.3, 0, -10.6]], 0.8);
  // The middle of the front: a flat-topped block of brick with a clock, a bay
  // window of stone, and under it a wide arch between buttresses.
  place(m, 2, 0, -28.3, Math.PI);
  const TOP = 16;
  m.brick.box(-7.5, 5.6, -3, 7.5, TOP, 1.1, 1, { bottom: true });
  m.stone.box(-7.6, TOP, -3.1, 7.6, TOP + 0.3, 1.2);
  m.stone.box(-7.55, 13.3, -3, 7.55, 13.6, 1.24, 1, { bottom: true });
  [-1, 1].forEach((k) => {
    const box = (skin, a, c, y0, y1, z, tint = 1) => m[skin].box(Math.min(k * a, k * c), y0, 0, Math.max(k * a, k * c), y1, z, tint, { bottom: true });
    box('brick', 3.9, 7.5, 0.9, 5.6, 1.1);
    box('stone', 3.2, 3.95, 0.9, 6.3, 1.4);
    box('stone', 7.1, 7.6, 0.9, 5.7, 1.2);
    box('stone', 3.9, 7.5, 5.55, 5.8, 1.22);
    // Paired sashes in stone frames, and patterned brick between the floors.
    [[6.4, 2.6], [10.1, 2.3]].forEach(([y, h]) => [3.35, 5.35].forEach((c) => {
      if (y > 9 && c > 5) return;
      box('stone', c, c + 1.65, y - 0.2, y + h + 0.2, 1.16);
      box('plaster', c + 0.15, c + 1.5, y, y + h, 1.18, [0.66, 0.64, 0.58]);
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const [x0, y0] = [k * (c + 0.21 + i * 0.43), y + 0.06 + (j * (h - 0.04)) / 4];
          flat(m.glass, Math.min(x0, x0 + k * 0.37), y0, Math.max(x0, x0 + k * 0.37), y0 + (h - 0.04) / 4 - 0.07, 1.19, 0.8 + ((i + j) % 3) * 0.15);
        }
      }
    }));
    flat(m.stone, Math.min(k * 4.7, k * 6.6), 2, Math.max(k * 4.7, k * 6.6), 4.3, 1.12);
    [4.85, 5.73].forEach((c) => flat(m.glass, Math.min(k * c, k * (c + 0.72)), 2.15, Math.max(k * c, k * (c + 0.72)), 4.1, 1.14));
  });
  // The arch: flat stone round a shallow point, over the way in.
  const arch = [[-3.2, 3.3], [-2.4, 3.95], [-1.2, 4.35], [0, 4.55], [1.2, 4.35], [2.4, 3.95], [3.2, 3.3]];
  arch.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = arch[i];
    m.stone.poly([[x0, y0, 1.3], [x1, y1, 1.3], [x1, 6.1, 1.3], [x0, 6.1, 1.3]]);
    m.stone.poly([[x0, y0, 0], [x1, y1, 0], [x1, y1, 1.3], [x0, y0, 1.3]], 0.6);
    m.stone.bar([x0, y0 + 0.16, 1.32], [x1, y1 + 0.16, 1.32], 0.16, 0.1, 0.9);
  });
  m.stone.poly([[-3.2, 3.3, 0.02], [3.2, 3.3, 0.02], [2.4, 3.95, 0.02], [0, 4.55, 0.02], [-2.4, 3.95, 0.02]], 0.45);
  m.stone.box(-3.95, 6.1, 0, 3.95, 6.4, 1.5, 1, { bottom: true });
  prints.hang(0, 5.3, 1.33, 5, 0.66, (g, w, h) => words(g, 'NORMAN HALL', w / 2, h / 2, 56, '#3a332b', { room: w }));
  // The bay: three sides of windows on two floors.
  const BAY = [[-2.9, 1.1], [-1.8, 2], [1.8, 2], [2.9, 1.1]];
  BAY.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = BAY[i];
    const wide = Math.hypot(bx - ax, bz - az);
    const [cos, sin] = [(bx - ax) / wide, (bz - az) / wide];
    const at = (u, y, out) => [ax + cos * u - sin * out, y, az + sin * u + cos * out];
    const pane = (batch, u0, y0, u1, y1, out, tint) => batch.poly([at(u0, y0, out), at(u1, y0, out), at(u1, y1, out), at(u0, y1, out)], tint);
    pane(m.stone, 0, 6.4, wide, 12.6, 0, 1);
    const n = i === 1 ? 3 : 1;
    const step = (wide - 0.3) / n;
    for (let k = 0; k < n; k += 1) {
      [[6.7, 2.3], [10, 2]].forEach(([y, h]) => {
        const u = 0.15 + k * step;
        pane(m.plaster, u + 0.08, y, u + step - 0.08, y + h, 0.02, [0.66, 0.64, 0.58]);
        const w = (step - 0.16) / 2;
        for (let c = 0; c < 2; c += 1) {
          for (let r = 0; r < 4; r += 1) pane(m.glass, u + 0.12 + c * w, y + 0.05 + (r * h) / 4, u + 0.04 + (c + 1) * w, y - 0.02 + ((r + 1) * h) / 4, 0.04, 0.9);
        }
      });
    }
    m.stone.poly([[ax, 12.6, az], [bx, 12.6, bz], [bx, 12.6, 1], [ax, 12.6, 1]]);
    m.stone.bar([ax, 12.6, az], [bx, 12.6, bz], 0.3, 0.3);
    m.stone.bar([ax, 9.6, az], [bx, 9.6, bz], 0.14, 0.14, 0.9);
  });
  // Half past two, as ever.
  m.stone.box(-1.15, 13.2, 1.1, 1.15, 15.5, 1.34, 1, { bottom: true });
  clock(m, 0, 14.35, 1.34, 0.88);
}

// The way in from 13th Street: seven steps up to a stone porch, and high on the
// eave a woman with her book, who has not looked up since 1934.
function westSide(kit) {
  const { m, prints } = kit;
  place(m, -34.3, 0, -24, -Math.PI / 2);
  [-1, 1].forEach((k) => {
    m.stone.box(Math.min(k * 2.25, k * 3), 0, 0, Math.max(k * 2.25, k * 3), 5.6, 0.5, 1);
    m.brick.box(Math.min(k * 2.3, k * 2.8), 0, 0.5, Math.max(k * 2.3, k * 2.8), 0.7, 5.2, 1, { top: false });
    m.stone.box(Math.min(k * 2.25, k * 2.85), 0.7, 0.5, Math.max(k * 2.25, k * 2.85), 0.82, 5.25, 1, { bottom: true });
  });
  const arch = [[-2.25, 3.9], [-1.5, 4.5], [0, 4.95], [1.5, 4.5], [2.25, 3.9]];
  arch.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = arch[i];
    m.stone.poly([[x0, y0, 0.45], [x1, y1, 0.45], [x1, 5.6, 0.45], [x0, 5.6, 0.45]]);
    m.stone.poly([[x0, y0, 0], [x1, y1, 0], [x1, y1, 0.45], [x0, y0, 0.45]], 0.6);
    m.stone.bar([x0, y0 + 0.12, 0.47], [x1, y1 + 0.12, 0.47], 0.12, 0.1, 0.9);
  });
  m.stone.box(-3.2, 5.6, 0, 3.2, 5.9, 0.62, 1, { bottom: true });
  prints.hang(0, 5.26, 0.47, 4, 0.36, (g, w, h) => words(g, 'P. K. YONGE LABORATORY SCHOOL', w / 2, h / 2, 26, '#3a332b', { room: w }));
  // The reader, larger than life.
  place(m, -34.7, 8.9, 12, -Math.PI / 2);
  m.stone.box(-0.7, -0.6, -0.5, 0.7, 0, 0.5, 1, { bottom: true });
  m.stone.tube([[0, 0, 0, 0.5], [0, 0.6, 0, 0.42], [0, 1.4, 0, 0.3], [0, 1.9, 0.02, 0.34], [0, 2.2, 0.02, 0.3], [0, 2.34, 0.03, 0.12]], 12, 0.95);
  ball(m.stone, 0, 2.58, 0.08, 0.2, 0.95);
  ball(m.stone, 0, 2.62, -0.08, 0.18, 0.8);
  [-1, 1].forEach((k) => {
    m.stone.tube([[k * 0.32, 2.1, 0, 0.11], [k * 0.42, 1.72, 0.12, 0.1], [k * 0.14, 1.66, 0.48, 0.07]], 8, 0.9);
    m.stone.poly(k > 0 ? [[0, 1.68, 0.4], [0.3, 1.76, 0.4], [0.3, 2, 0.62], [0, 1.92, 0.62]].reverse() : [[-0.3, 1.76, 0.4], [0, 1.68, 0.4], [0, 1.92, 0.62], [-0.3, 2, 0.62]].reverse(), 1.1);
    m.stone.poly(k > 0 ? [[0, 1.68, 0.4], [0.3, 1.76, 0.4], [0.3, 2, 0.62], [0, 1.92, 0.62]] : [[-0.3, 1.76, 0.4], [0, 1.68, 0.4], [0, 1.92, 0.62], [-0.3, 2, 0.62]], 0.8);
  });
  // Bulbs over the patio, from lamp to lamp to wall, and somewhere to sit.
  bulbs(m, [-45.6, 4.2, -19], [-45.6, 4.2, -1], 16, 0.7);
  [[-19, -18.6], [-1, -1.4]].forEach(([z, to]) => bulbs(m, [-45.6, 4.2, z], [-34.4, 4.8, to], 10, 0.6));
  [[-43, -16.6], [-43, -14.6], [-43, -5.4], [-43, -3.4], [-40, -16.4], [-40, -14.8], [-40, -5.2]].forEach(([x, z], i) => chair(m, x, z, x < -41 ? Math.PI / 2 : -Math.PI / 2, i % 3 ? [0.05, 0.05, 0.06] : [0.36, 0.1, 0.05]));
}

function street(kit, world) {
  const { m, prints } = kit;
  // The barrier to the faculty car park, down since the last faculty meeting.
  const { a, b } = world.rails.find((q) => q.kind === 'arm');
  place(m, 0, 0, 0, 0);
  m.paint.box(b[0] + 0.25, 0, b[2] - 0.2, b[0] + 0.7, 1.15, b[2] + 0.2, [0.5, 0.3, 0.04]);
  for (let i = 0; i < 9; i += 1) {
    const x = a[0] + (i * (b[0] - a[0] + 0.25)) / 9;
    m.paint.box(x, a[1] - 0.09, a[2] - 0.03, x + (b[0] - a[0] + 0.25) / 9, a[1] - 0.01, a[2] + 0.03, i % 2 ? [0.72, 0.68, 0.6] : [0.42, 0.06, 0.04], { bottom: true });
  }
  m.steel.box(a[0] + 0.1, 0, a[2] - 0.04, a[0] + 0.18, a[1] - 0.08, a[2] + 0.04, 0.7);
  // Across the road, where the bus never comes.
  busShelter(kit, 24, 0, 62.2, Math.PI);
  if (kit.high) {
    bikeRack(kit, 31.5, 0, 62, Math.PI, 6);
    scooters(kit, 37.8, 0, 62, Math.PI, 6);
    newsBoxes(kit, 17.6, 0, 61.6, Math.PI);
  }
  bluePhone(kit, 19.5, 0, 61.4, Math.PI);
  // On the island, a sign nobody has updated.
  place(m, 31.4, 0, 50, -Math.PI / 2);
  m.steel.box(-0.04, 0, -0.04, 0.04, 2.7, 0.04, 0.8);
  m.paint.box(-0.5, 1.9, 0.04, 0.5, 2.7, 0.07, BLUE, { bottom: true });
  prints.hang(0, 2.3, 0.08, 0.9, 0.7, notice([['BUS', 0.3, 26], ['any day now', 0.7, 11]], '#22365a', '#f0e6cb'));
  // The tunnel under 13th Street, painted over every night for decades.
  place(m, -62.2, 0, -10, Math.PI / 2);
  m.concrete.box(-6, 0, -1.4, -3.4, 4.4, 0, 0.9);
  m.concrete.box(3.4, 0, -1.4, 6, 4.4, 0, 0.9);
  m.concrete.box(-6, 3.3, -1.4, 6, 4.4, 0, 0.9, { bottom: true });
  flat(m.dark, -3.4, 0, 3.4, 3.3, -1.3, 0.3);
  const colors = [ORANGE, [0.09, 0.15, 0.2], [0.58, 0.34, 0.07], [0.2, 0.26, 0.09], [0.44, 0.09, 0.13], CREAM];
  for (let i = 0; i < 34; i += 1) {
    const side = i % 2 ? 1 : -1;
    const x = side * (3.5 + ((i * 7) % 11) * 0.2);
    const y = 0.2 + ((i * 5) % 13) * 0.27;
    m.paint.box(x - 0.35, y, 0, x + 0.35, y + 0.5, 0.012 + i * 0.0006, colors[i % 6]);
  }
  prints.hang(0, 3.85, 0.05, 8, 0.8, (g, w, h) => words(g, 'GO GATORS', w / 2, h / 2, 74, '#efe5cf', { font: BLOCK, room: w }), { fine: 0.6 });
}


export function dress(base, world) {
  const books = new Batch(1);
  const kit = {
    ...base, books, prints: printer(base), light: lamplight(base),
  };
  const { m } = kit;
  world.solids.forEach((s) => {
    if (!DRAW[s.look]) return;
    place(m, s.x, 0, s.z, s.yaw);
    DRAW[s.look](kit, s);
  });
  oldHall(kit, world);
  eastHall(kit, world);
  classroom(kit, world);
  opus(kit, world);
  kidsCorner(kit, world);
  readingRoom(kit, world);
  courtyard(kit, world);
  front(kit, world);
  westSide(kit);
  street(kit, world);
  kit.add(books.mesh(new MeshStandardMaterial({ map: kit.own(spineTexture()), vertexColors: true, roughness: 0.75 })));
  kit.prints.finish();
  kit.light.finish();

  const EDGE = {
    N: 'iron', W: 'stone', E: 'chain', S: 'wall',
  };
  perimeter(m, world, { style: (side) => EDGE[side], gaps: [{ yaw: Math.PI / 2, at: 12, width: 13 }, { yaw: Math.PI, at: -30, width: 26 }] });
  backdrop(m, 0, [[-6, -84, 60, 18, 12, 'S', 'gothic'], [-100, 10, 24, 60, 14, 'E', 'hall'], [88, 24, 22, 20, 7, 'W', 'house'], [86, -26, 20, 26, 8, 'W', 'house'], [10, 92, 80, 20, 12, 'N', 'dorm'], [-86, -66, 30, 20, 16, 'E', 'gothic']]);
}
