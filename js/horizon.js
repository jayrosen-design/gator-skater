// Buildings beyond the playable edge. Each kind has its own walls, windows and
// roof, and no two of a kind stand side by side unless a map asks for it.
import { flat, onEnd, place } from './batch.js';
import { mulberry } from './textures.js';

const YAW = {
  N: Math.PI, S: 0, E: Math.PI / 2, W: -Math.PI / 2,
};
const WARM = [0.62, 0.42, 0.18]; // a lamp left on

// Pitched roof over a building, ridge along x or z.
export function gable(m, s, base, rise, ridge, over = 0.5, wall = 'brick') {
  place(m, s.x, base, s.z, 0);
  const w = s.w / 2;
  const d = s.d / 2;
  const roof = (pts, slope) => {
    const [a, b] = pts;
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    m.roof.poly(pts, 1, [[0, 0], [len / 2, 0], [len / 2, slope / 2], [0, slope / 2]]);
  };
  if (ridge === 'x') {
    const slope = Math.hypot(d, rise);
    roof([[-w - over, 0, d + over], [w + over, 0, d + over], [w + over, rise, 0], [-w - over, rise, 0]], slope);
    roof([[w + over, 0, -d - over], [-w - over, 0, -d - over], [-w - over, rise, 0], [w + over, rise, 0]], slope);
    m[wall].poly([[w, 0, d], [w, 0, -d], [w, rise, 0]]);
    m[wall].poly([[-w, 0, -d], [-w, 0, d], [-w, rise, 0]]);
  } else {
    const slope = Math.hypot(w, rise);
    roof([[w + over, 0, d + over], [w + over, 0, -d - over], [0, rise, -d - over], [0, rise, d + over]], slope);
    roof([[-w - over, 0, -d - over], [-w - over, 0, d + over], [0, rise, d + over], [0, rise, -d - over]], slope);
    m[wall].poly([[w, 0, -d], [-w, 0, -d], [0, rise, -d]]);
    m[wall].poly([[-w, 0, d], [w, 0, d], [0, rise, d]]);
  }
}

// Corner stones, long and short by turns, up a wall that ends at `x`. `k` is 1
// at its right-hand end and -1 at its left.
export function quoins(m, x, y0, y1, k, mat = 'stone') {
  const n = Math.max(2, Math.round((y1 - y0) / 0.42));
  const up = (y1 - y0) / n;
  for (let i = 0; i < n; i += 1) {
    const [a, b] = [x - k * (i % 2 ? 0.34 : 0.62), x + k * 0.05];
    const y = y0 + i * up;
    m[mat].box(Math.min(a, b), y + 0.012, 0, Math.max(a, b), y + up - 0.012, 0.055, 0.92 + ((i * 7) % 4) * 0.035, { bottom: true });
  }
}

// One window: glass, whatever is behind it, and a sash.
function pane(m, rand, x0, y0, x1, y1, z, { sash = 'stone', lit = 0.06, bars = 1, rail = 0.5, blinds = 0.4 } = {}) {
  flat(m.glass, x0, y0, x1, y1, z, 0.65 + rand() * 0.45);
  const h = y1 - y0;
  if (rand() < lit) flat(m.glow, x0, y0, x1, y1, z + 0.01, WARM.map((v) => v * (0.5 + rand() * 0.5)));
  else if (rand() < blinds) flat(m.plaster, x0, y1 - h * (0.2 + rand() * 0.7), x1, y1, z + 0.01, [0.42, 0.39, 0.32]);
  for (let i = 1; i <= bars; i += 1) {
    const x = x0 + ((x1 - x0) * i) / (bars + 1);
    flat(m[sash], x - 0.04, y0, x + 0.04, y1, z + 0.03, 0.9);
  }
  if (rail) flat(m[sash], x0, y0 + h * rail - 0.04, x1, y0 + h * rail + 0.04, z + 0.03, 0.9);
}

const spread = (width, step) => {
  const n = Math.max(1, Math.floor(width / step));
  return Array.from({ length: n }, (_, i) => (i + 0.5 - n / 2) * (width / n));
};

// Every kind draws its front on the plane z = 0, facing +z, and says what the
// rest is built of: `pitch` for a gabled roof, `floor` for windows in the ends.
const KINDS = {
  // Collegiate brick: sashes in pairs under stone lintels, a porch in the middle.
  hall(m, w, h, rand) {
    flat(m.brick, -w / 2, 0, w / 2, h);
    m.stone.box(-w / 2 - 0.1, 0, 0, w / 2 + 0.1, 1, 0.16);
    m.stone.box(-w / 2 - 0.2, h - 0.6, 0, w / 2 + 0.2, h, 0.35, 1, { bottom: true });
    m.stone.box(-w / 2, 4.55, 0, w / 2, 4.8, 0.1, 0.95, { bottom: true });
    const floors = Math.max(1, Math.floor((h - 1.4) / 3.7));
    spread(w, 5.2).forEach((x) => {
      if (Math.abs(x) < 2.6) return;
      for (let r = 0; r < floors; r += 1) {
        const y = 1.7 + r * 3.7;
        [-0.95, 0.95].forEach((k) => pane(m, rand, x + k - 0.6, y, x + k + 0.6, y + 2, 0.03));
        m.stone.box(x - 1.75, y - 0.2, 0, x + 1.75, y, 0.12);
        m.stone.box(x - 1.75, y + 2, 0, x + 1.75, y + 2.3, 0.07, 1, { bottom: true });
      }
    });
    m.brick.box(-2.9, 0, 0, 2.9, h + 0.4, 0.7, 1, { top: false });
    m.stone.poly([[-3.2, h + 0.4, 0.8], [3.2, h + 0.4, 0.8], [0, h + 2.6, 0.8]]);
    m.stone.box(-1.7, 0, 0.7, 1.7, 3.6, 0.95);
    m.dark.box(-1, 0, 0.95, 1, 2.9, 1, 1.3);
    for (let r = 1; r < floors; r += 1) pane(m, rand, -0.9, 1.7 + r * 3.7, 0.9, 4 + r * 3.7, 0.73, { bars: 2 });
    [-1, 1].forEach((k) => quoins(m, k * (w / 2), 1, h - 0.6, k));
    return { wall: 'brick', pitch: 5.5, floor: 3.7 };
  },

  // Buttresses, tall pointed lights and a steep roof with a gable to the front.
  gothic(m, w, h, rand) {
    flat(m.brickOld, -w / 2, 0, w / 2, h);
    m.stone.box(-w / 2, 0, 0, w / 2, 0.8, 0.2);
    m.stone.box(-w / 2, h - 0.4, 0, w / 2, h, 0.25, 1, { bottom: true });
    const bays = spread(w, 4.6);
    const wide = w / bays.length;
    const light = (x, y, a, b) => {
      const k = Math.min(1.1, a * 0.9);
      m.stone.poly([[x - a - 0.16, y - 0.2, 0.04], [x + a + 0.16, y - 0.2, 0.04], [x + a + 0.16, y + b, 0.04], [x, y + b + k + 0.3, 0.04], [x - a - 0.16, y + b, 0.04]], 0.95);
      m.glass.poly([[x - a, y, 0.07], [x + a, y, 0.07], [x + a, y + b, 0.07], [x, y + b + k, 0.07], [x - a, y + b, 0.07]], 0.7 + rand() * 0.3);
      flat(m.stone, x - 0.05, y, x + 0.05, y + b + k * 0.9, 0.1);
      flat(m.stone, x - a, y + b * 0.5, x + a, y + b * 0.5 + 0.08, 0.1);
    };
    bays.forEach((x, i) => {
      if (Math.abs(x) > 3.4) {
        [-0.75, 0.75].forEach((k) => light(x + k, h * 0.42, 0.5, h * 0.36));
        if (rand() < 0.8) pane(m, rand, x - 0.9, 1.4, x + 0.9, h * 0.42 - 1.1, 0.05, { bars: 2, rail: 0 });
      }
      if (i) {
        const b = x - wide / 2;
        m.brickOld.box(b - 0.35, 0, 0, b + 0.35, h * 0.72, 0.75);
        m.stone.poly([[b - 0.4, h * 0.72, 0.8], [b + 0.4, h * 0.72, 0.8], [b + 0.4, h * 0.72 + 1, 0], [b - 0.4, h * 0.72 + 1, 0]]);
      }
    });
    // The great gable.
    m.brickOld.box(-3.6, 0, 0, 3.6, h, 0.8, 1, { top: false });
    m.brickOld.poly([[-3.6, h, 0.8], [3.6, h, 0.8], [0, h + 4.6, 0.8]]);
    [-1, 1].forEach((k) => m.stone.bar([k * 3.8, h - 0.1, 0.7], [0, h + 4.8, 0.7], 0.4, 0.3));
    m.stone.box(-0.12, h + 4.6, 0.6, 0.12, h + 5.7, 0.8);
    m.stone.poly([[-2.2, 3.8, 0.84], [2.2, 3.8, 0.84], [2.2, h - 1.4, 0.84], [0, h + 1.4, 0.84], [-2.2, h - 1.4, 0.84]]);
    m.glass.poly([[-1.9, 4.1, 0.88], [1.9, 4.1, 0.88], [1.9, h - 1.4, 0.88], [0, h + 1, 0.88], [-1.9, h - 1.4, 0.88]], 0.8);
    [-0.65, 0.65].forEach((x) => flat(m.stone, x - 0.06, 4.1, x + 0.06, h - 0.3, 0.92));
    [0.35, 0.7].forEach((t) => flat(m.stone, -1.9, 4.1 + (h - 5.5) * t, 1.9, 4.2 + (h - 5.5) * t, 0.92));
    m.stone.poly([[-1.3, 0, 0.86], [1.3, 0, 0.86], [1.3, 2.3, 0.86], [0, 3.4, 0.86], [-1.3, 2.3, 0.86]], 0.95);
    m.dark.poly([[-0.95, 0, 0.9], [0.95, 0, 0.9], [0.95, 2.2, 0.9], [0, 3, 0.9], [-0.95, 2.2, 0.9]]);
    return { wall: 'brickOld', pitch: 7.5, floor: h * 0.45 };
  },

  // Sixties science block: slabs, long bands of glass, sun fins, plant on the roof.
  modern(m, w, h, rand) {
    const floors = Math.max(1, Math.round(h / 3.8));
    const up = h / floors;
    flat(m.concrete, -w / 2, 0, w / 2, h, 0, [0.8, 0.79, 0.76]);
    for (let r = 0; r < floors; r += 1) {
      const y = r * up;
      const lo = y + (r ? 1.05 : 0.2);
      flat(m.glass, -w / 2 + 0.6, lo, w / 2 - 0.6, y + up - 0.5, 0.03, 0.75 + rand() * 0.3);
      spread(w - 1.2, 1.7).forEach((x) => {
        if (rand() < 0.3) flat(m.plaster, x - 0.82, y + up - 0.5 - rand() * 1.4, x + 0.82, y + up - 0.5, 0.04, [0.5, 0.48, 0.42]);
        else if (rand() < 0.08) flat(m.glow, x - 0.82, lo, x + 0.82, y + up - 0.5, 0.04, WARM.map((v) => v * 0.6));
        flat(m.dark, x - 0.87, lo, x - 0.8, y + up - 0.5, 0.07, 1.4);
      });
      m.concrete.box(-w / 2 - 0.3, y + up - 0.45, 0, w / 2 + 0.3, y + up, 0.75, 1, { bottom: true });
    }
    spread(w, 5.1).forEach((x, i) => {
      if (i) m.concrete.box(x - 2.55 - 0.16, 0, 0, x - 2.55 + 0.16, h, 0.95, 0.94);
    });
    const at = (rand() - 0.5) * w * 0.5;
    m.concrete.box(at - 3.4, h, -8, at + 3.4, h + 2.6, -3.5, 0.8);
    m.steel.box(at + 5, h, -6, at + 7, h + 1.5, -4, 0.7);
    m.steel.tube([[at - 5.5, h, -5, 0.05], [at - 5.5, h + 5, -5, 0.03]], 5, 0.7);
    // A blank end wall with the stairs in it, faced with something else.
    const end = rand() < 0.5 ? -1 : 1;
    m.brickPale.box(end * (w / 2 - 2) - 2, 0, 0, end * (w / 2 - 2) + 2, h + 1.6, 1.3);
    flat(m.glass, end * (w / 2 - 2) - 0.4, 1, end * (w / 2 - 2) + 0.4, h, 1.33, 0.9);
    return { wall: 'concrete', tint: [0.8, 0.79, 0.76] };
  },

  // Halls of residence: cream brick, small windows, somebody's towel on the rail.
  dorm(m, w, h, rand) {
    flat(m.brickPale, -w / 2, 0, w / 2, h);
    const floors = Math.max(1, Math.floor((h - 0.6) / 3));
    const TOWELS = [[0.5, 0.16, 0.08], [0.08, 0.16, 0.32], [0.55, 0.5, 0.4], [0.2, 0.3, 0.2]];
    spread(w, 3.1).forEach((x, i) => {
      const stair = i % 7 === 3;
      if (stair) {
        m.block.box(x - 1.3, 0, 0, x + 1.3, h + 1.4, 1.1, [0.62, 0.56, 0.48]);
        flat(m.glass, x - 0.5, 2.6, x + 0.5, h - 0.4, 1.13, 0.9);
        for (let y = 3.4; y < h - 0.5; y += 1) flat(m.stone, x - 0.5, y, x + 0.5, y + 0.07, 1.16, 0.8);
        flat(m.dark, x - 0.7, 0, x + 0.7, 2.2, 1.13);
        return;
      }
      for (let r = 0; r < floors; r += 1) {
        const y = 0.95 + r * 3;
        pane(m, rand, x - 0.95, y, x + 0.45, y + 1.35, 0.04, { lit: 0.12, rail: 0, blinds: 0.6 });
        // An air conditioner in the next opening, dripping.
        if (rand() < 0.7) m.steel.box(x + 0.5, y, 0, x + 1.1, y + 0.45, 0.35, 0.75);
        flat(m.plaster, x + 0.5, y + 0.45, x + 1.1, y + 1.35, 0.04, [0.3, 0.42, 0.42]);
        if (r && rand() < 0.09) flat(m.plaster, x - 0.8, y - 0.75, x - 0.1, y - 0.05, 0.05, TOWELS[Math.floor(rand() * 4)]);
      }
    });
    for (let r = 1; r <= floors; r += 1) m.concrete.box(-w / 2, r * 3 - 0.1, 0, w / 2, r * 3 + 0.12, 0.08, 0.85, { bottom: true });
    m.concrete.box(-w / 2 - 0.15, h - 0.35, 0, w / 2 + 0.15, h + 0.35, 0.2, 0.9, { bottom: true });
    m.steel.tube([[w / 4, h, -4, 1.1], [w / 4, h + 2.2, -4, 1.1], [w / 4, h + 2.9, -4, 0.1]], 10, 0.6);
    return { wall: 'brickPale', floor: 3 };
  },

  // Old brick sheds by the tracks: big steel windows, a roller door, a ghost sign.
  warehouse(m, w, h, rand) {
    flat(m.brickOld, -w / 2, 0, w / 2, h);
    const bays = spread(w, 6.4);
    const wide = w / bays.length;
    bays.forEach((x, i) => {
      m.brickOld.box(x - wide / 2 - 0.35, 0, 0, x - wide / 2 + 0.35, h, 0.3, 1, { top: false });
      if (i % 4 === 1) {
        m.concrete.box(x - 2.4, 0, 0, x + 2.4, 1.05, 1.6, 0.8);
        m.steel.box(x - 1.9, 1.05, 0, x + 1.9, Math.min(h - 0.9, 4.4), 0.08, [0.42, 0.4, 0.36]);
        for (let y = 1.4; y < Math.min(h - 1, 4.3); y += 0.35) flat(m.dark, x - 1.9, y, x + 1.9, y + 0.03, 0.1);
        m.steel.box(x - 2.3, Math.min(h - 0.7, 4.7), 0, x + 2.3, Math.min(h - 0.6, 4.8), 1.5, 0.6, { bottom: true });
      } else {
        const [y0, y1] = [Math.min(1.8, h * 0.3), Math.min(h - 1, 5.2)];
        flat(m.glass, x - 2, y0, x + 2, y1, 0.03, 0.55 + rand() * 0.3);
        for (let k = 0; k <= 5; k += 1) flat(m.dark, x - 2 + k * 0.8 - 0.035, y0, x - 2 + k * 0.8 + 0.035, y1, 0.06, 1.3);
        for (let y = y0; y < y1 + 0.1; y += (y1 - y0) / 4) flat(m.dark, x - 2, y - 0.035, x + 2, y + 0.035, 0.06, 1.3);
        // Broken panes, boarded or not.
        for (let k = 0; k < 3; k += 1) {
          const [c, r] = [Math.floor(rand() * 5), Math.floor(rand() * 4)];
          const u = (y1 - y0) / 4;
          flat(rand() < 0.5 ? m.wood : m.dark, x - 1.96 + c * 0.8, y0 + r * u + 0.04, x - 1.24 + c * 0.8, y0 + (r + 1) * u - 0.04, 0.05, 0.7);
        }
        flat(m.stone, x - 2.15, y0 - 0.22, x + 2.15, y0, 0.08, 0.8);
        onEnd(m.brickOld, (b) => flat(b, x - 2.15, y1, x + 2.15, y1 + 0.24, 0.05, 0.9));
      }
    });
    if (h > 7) flat(m.plaster, -w * 0.3, h - 2.4, w * 0.3, h - 0.7, 0.32, [0.42, 0.38, 0.3]);
    // A stepped parapet.
    m.brickOld.box(-w / 2 - 0.2, h, -0.5, w / 2 + 0.2, h + 0.7, 0.32, 1, { top: false, bottom: true });
    m.brickOld.box(-w * 0.2, h + 0.7, -0.5, w * 0.2, h + 1.7, 0.32, 1, { top: false });
    m.stone.box(-w / 2 - 0.3, h + 0.7, -0.6, w / 2 + 0.3, h + 0.85, 0.42, 0.85, { bottom: true });
    m.stone.box(-w * 0.2 - 0.1, h + 1.7, -0.6, w * 0.2 + 0.1, h + 1.85, 0.42, 0.85, { bottom: true });
    return { wall: 'brickOld', floor: h };
  },
};

// A street of wooden houses under tin roofs, as many as fit.
const PAINT = [[0.62, 0.58, 0.48], [0.34, 0.42, 0.4], [0.56, 0.46, 0.28], [0.5, 0.5, 0.52], [0.52, 0.32, 0.26], [0.36, 0.42, 0.3]];
function houses(m, w, d, h, rand) {
  let x = -w / 2;
  let last = -1;
  while (w / 2 - x > 7) {
    const wide = Math.min(w / 2 - x, 8 + rand() * 4) - 1.6;
    const tall = Math.min(h, rand() < 0.35 ? 6.2 : 3.5);
    let skin = Math.floor(rand() * 6);
    if (skin === last) skin = (skin + 1) % 6;
    last = skin;
    const tint = PAINT[skin];
    const [a, b] = [x + 0.8, x + 0.8 + wide];
    const back = -rand() * 3;
    const deep = Math.min(d, 9);
    const mid = (a + b) / 2;
    m.block.box(a + 0.2, 0, back - deep, b - 0.2, 0.7, back, 0.5, { top: false });
    m.plaster.box(a, 0.7, back - deep, b, tall + 0.7, back, tint, { top: false });
    for (let y = 1; y < tall + 0.6; y += 0.4) flat(m.plaster, a, y, b, y + 0.05, back + 0.02, tint.map((v) => v * 0.62));
    const eave = tall + 0.7;
    const roof = rand() < 0.5 ? [0.5, 0.52, 0.52] : [0.42, 0.24, 0.17];
    const rise = wide * 0.32;
    // The gable faces the street.
    [[back, 1], [back - deep, -1]].forEach(([z, k]) => m.plaster.poly((k > 0 ? [[a, eave, z], [b, eave, z], [mid, eave + rise, z]] : [[b, eave, z], [a, eave, z], [mid, eave + rise, z]]), tint));
    [[a - 0.4, 1], [b + 0.4, -1]].forEach(([e, k]) => {
      const side = [[e, eave - 0.12, back + 0.5], [mid, eave + rise + 0.05, back + 0.5], [mid, eave + rise + 0.05, back - deep - 0.4], [e, eave - 0.12, back - deep - 0.4]];
      m.steel.poly(k > 0 ? side : side.reverse(), roof);
    });
    if (tall > 5) [-0.25, 0.25].forEach((k) => pane(m, rand, mid + k * wide - 0.5, 4.2, mid + k * wide + 0.5, 5.8, back + 0.04, { lit: 0.25 }));
    else m.dark.poly([[mid - 0.5, eave + 0.5, back + 0.03], [mid + 0.5, eave + 0.5, back + 0.03], [mid, eave + 1.3, back + 0.03]]);
    // A porch, a door, two windows and a chair nobody has moved for years.
    m.wood.box(a + 0.3, 0, back, b - 0.3, 0.7, back + 2.2, 0.6);
    m.steel.poly([[a + 0.1, 3, back + 2.5], [b - 0.1, 3, back + 2.5], [b - 0.1, 3.7, back], [a + 0.1, 3.7, back]], roof);
    [a + 0.45, mid - 0.9, mid + 0.9, b - 0.45].forEach((p) => m.plaster.box(p - 0.07, 0.7, back + 2, p + 0.07, 3.05, back + 2.14, [0.6, 0.58, 0.52], { top: false }));
    flat(m.paint, mid - 0.45, 0.7, mid + 0.45, 2.8, back + 0.05, PAINT[(skin + 4) % 6].map((v) => v * 0.4));
    [-1, 1].forEach((k) => pane(m, rand, mid + k * wide * 0.3 - 0.5, 1.4, mid + k * wide * 0.3 + 0.5, 2.8, back + 0.05, { sash: 'plaster', lit: 0.3 }));
    if (rand() < 0.5) m.brickOld.box(b - 1.6, eave, back - deep * 0.6, b - 0.9, eave + rise + 0.7, back - deep * 0.6 + 0.7);
    x += wide + 1.6 + rand() * 1.5;
  }
}

const TOWN = ['warehouse', 'modern', 'dorm'];
const COLLEGE = ['hall', 'dorm', 'gothic', 'modern'];

// Each is [x, z, width, depth, height, side that faces the map, kind]. Without
// a kind it gets one its neighbours do not have. `flat` means downtown.
export function backdrop(m, y, list, { flat: town = false } = {}) {
  const kinds = [];
  list.forEach(([x, z, , , h, , kind], i) => {
    const near = list.map((o, j) => [Math.hypot(o[0] - x, o[1] - z), kinds[j] || o[6], j])
      .filter(([, k, j]) => k && j !== i).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([, k]) => k);
    const pool = (town ? TOWN : COLLEGE).filter((k) => !near.includes(k));
    kinds[i] = kind || (h < 9 && town ? 'warehouse' : pool[Math.abs(Math.round(x + z)) % pool.length]);
  });
  list.forEach(([x, z, w, d, h, side], i) => {
    const rand = mulberry(Math.round(x * 31 + z * 17) + 9000);
    const deep = side === 'E' || side === 'W';
    const [width, back] = deep ? [d, w] : [w, d];
    const yaw = YAW[side];
    place(m, x + (Math.sin(yaw) * back) / 2, y, z + (Math.cos(yaw) * back) / 2, yaw);
    if (kinds[i] === 'house') {
      houses(m, width, back, h, rand);
      return;
    }
    const {
      wall, tint = 1, pitch, floor,
    } = KINDS[kinds[i]](m, width, h, rand);
    const hw = width / 2;
    m[wall].poly([[hw, 0, -back], [-hw, 0, -back], [-hw, h, -back], [hw, h, -back]], tint);
    if (pitch) {
      gable(m, {
        x, z, w, d,
      }, y + h, pitch, w > d ? 'x' : 'z', 0.5, wall);
    } else m.concrete.poly([[-hw, h, 0], [hw, h, 0], [hw, h, -back], [-hw, h, -back]], 0.6);
    // The two ends, which show past the front.
    [-1, 1].forEach((k) => {
      place(m, x + Math.cos(yaw) * k * hw, y, z - Math.sin(yaw) * k * hw, yaw + (k * Math.PI) / 2);
      flat(m[wall], -back / 2, 0, back / 2, h, 0, tint);
      if (!floor) return;
      for (let up = 1.5; up + 2 < h; up += floor) {
        spread(back, 5.5).forEach((at) => {
          if (rand() < 0.8) pane(m, rand, at - 0.6, up, at + 0.6, up + 1.7, 0.03);
          m.stone.box(at - 0.75, up - 0.18, 0, at + 0.75, up, 0.08, 0.95);
        });
      }
    });
  });
}
