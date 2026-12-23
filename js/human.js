// One adult body with every hairstyle, garment and prop anybody might need.
// Each vertex knows its bones, its tint and its piece; `people.js` picks the
// pieces somebody wears, has `tailor` cut them out, and paints the face.
import { BufferAttribute, BufferGeometry } from '../vendor/three.module.min.js';
import { Sculpt, between } from './sculpt.js';

// Bones: [parent, pivot]. Facing +z, so a person's left is +x.
export const BONES = [
  [-1, [0, 0.93, 0]], [0, [0, 1.03, 0]], [1, [0, 1.5, 0]],
  [1, [0.168, 1.395, 0]], [3, [0.2, 1.12, 0]], [1, [-0.168, 1.395, 0]], [5, [-0.2, 1.12, 0]],
  [0, [0.092, 0.9, 0]], [7, [0.097, 0.49, 0]], [0, [-0.092, 0.9, 0]], [9, [-0.097, 0.49, 0]],
  [8, [0.097, 0.09, 0]], [10, [-0.097, 0.09, 0]],
];
const [HIPS, CHEST, HEAD, ARM_L, FORE_L, ARM_R, FORE_R, LEG_L, SHIN_L, LEG_R, SHIN_R, FOOT_L, FOOT_R] = BONES.map((b, i) => i);

// Tints a person chooses; 8 means the vertex colour as it is.
export const TINT = {
  skin: 0, shirt: 1, pants: 2, hair: 3, shoes: 4, gear: 5, coat: 6, wrap: 7, fixed: 8,
};
// Things that come and go: each is a bit in the number people.js passes on.
const HANDY = ['phone', 'book', 'cup', 'board'];
export const HELD = Object.fromEntries(HANDY.map((p, i) => [p, 2 ** i]));

const ONE = [1, 1, 1];
const DARK = [0.025, 0.02, 0.02];
const mark = (a, b = a, k = 0, tint = 'fixed', piece = '') => [a, b, k, TINT[tint], piece];
const grey = (v) => [v, v, v];
const lerp = (a, b, t) => a + (b - a) * t;
const step = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const bump = (x, w) => Math.exp(-(x * x) / (w * w));
// Reads a table of [key, ...values] with rising keys.
const lookup = (table, x) => {
  let i = 0;
  while (i < table.length - 2 && x > table[i + 1][0]) i += 1;
  const t = Math.min(1, Math.max(0, (x - table[i][0]) / (table[i + 1][0] - table[i][0])));
  return table[i].slice(1).map((v, n) => lerp(v, table[i + 1][n + 1], t));
};

// Half way between two marks: the two bones that matter most, and their shares.
const blend = (m, n, t) => {
  const share = new Map();
  [[m, 1 - t], [n, t]].forEach(([[a, b, k], w]) => {
    share.set(a, (share.get(a) || 0) + (1 - k) * w);
    share.set(b, (share.get(b) || 0) + k * w);
  });
  const [[a, wa], [b, wb] = [a, 0]] = [...share].sort((p, q) => q[1] - p[1]);
  return [a, b, wb / (wa + wb), m[3], m[4]];
};

// ------------------------------------------------------------------- the head
// Height, half width, how far it comes forward, and how far back.
const SKULL = [
  [1.529, 0.027, 0.082, 0.03], [1.545, 0.042, 0.0905, 0.05], [1.57, 0.0555, 0.0925, 0.068], [1.6, 0.064, 0.0925, 0.082], [1.63, 0.0695, 0.0925, 0.09],
  [1.66, 0.0735, 0.093, 0.095], [1.69, 0.076, 0.0945, 0.098], [1.72, 0.0755, 0.0915, 0.0965], [1.745, 0.07, 0.081, 0.089], [1.765, 0.0585, 0.0645, 0.075], [1.779, 0.0415, 0.044, 0.053], [1.787, 0.022, 0.023, 0.028], [1.789, 0.0005, 0.0005, 0.0005],
];
const TOP = 1.789;
// The bare skull `at` radians round from the nose, `out` metres off the skin.
const skull = (at, y, out = 0) => {
  const [w, f, b] = lookup(SKULL, y);
  const [s, c] = [Math.sin(at), Math.cos(at)];
  const d = c > 0 ? f : b;
  const n = Math.hypot(s / w, c / d);
  const up = step(1.69, TOP, y) * Math.PI * 0.5; // straight up on the crown
  const away = (out * Math.cos(up)) / n;
  return [s * w + (s / w) * away, y + out * Math.sin(up), c * d + (c / d) * away];
};
// Brow, sockets, nose, cheekbones, lips and chin.
const features = ([x, y, z]) => {
  if (z < 0.02) return [x, y, z];
  const side = Math.abs(x);
  const down = Math.min(1, Math.max(0, (1.676 - y) / 0.058));
  let d = 0.0035 * bump(y - 1.684, 0.011) * bump(side - 0.026, 0.026);
  d -= 0.0095 * bump(y - 1.663, 0.0135) * bump(side - 0.03, 0.017);
  d += 0.0048 * bump(y - 1.662, 0.0085) * bump(side - 0.031, 0.013);
  d += (0.003 + 0.016 * down ** 1.25) * bump(x, 0.0072 + 0.0064 * down) * step(1.604, 1.6165, y) * step(1.69, 1.672, y);
  d += 0.0055 * bump(y - 1.6195, 0.0065) * bump(side - 0.0125, 0.0055);
  d += 0.004 * bump(y - 1.583, 0.015) * bump(x, 0.024);
  d += 0.0032 * bump(y - 1.5905, 0.0045) * bump(x, 0.016) + 0.0036 * bump(y - 1.578, 0.005) * bump(x, 0.015);
  d -= 0.0035 * bump(y - 1.5655, 0.006) * bump(x, 0.02);
  d += 0.006 * bump(y - 1.546, 0.012) * bump(x, 0.02);
  d += 0.0035 * bump(y - 1.638, 0.018) * bump(side - 0.047, 0.016);
  return [x, y, z + d];
};

// Where hair ends, by degrees round from the nose.
const LINES = {
  crop: [[0, 1.727], [28, 1.729], [44, 1.718], [56, 1.692], [68, 1.67], [76, 1.645], [84, 1.655], [92, 1.688], [108, 1.686], [122, 1.64], [145, 1.592], [180, 1.578]],
  sweep: [[0, 1.732], [24, 1.73], [46, 1.71], [62, 1.676], [80, 1.66], [100, 1.66], [122, 1.625], [180, 1.582]],
  bob: [[0, 1.732], [22, 1.728], [40, 1.705], [54, 1.655], [66, 1.585], [80, 1.562], [180, 1.556]],
  puff: [[0, 1.734], [30, 1.732], [50, 1.71], [66, 1.665], [84, 1.63], [120, 1.6], [180, 1.578]],
  cap: [[0, 1.722], [60, 1.716], [110, 1.706], [180, 1.7]],
  veil: [[0, 1.742], [22, 1.736], [40, 1.708], [52, 1.65], [62, 1.575], [70, 1.535], [180, 1.532]],
};

export function humanGeometry(fine) {
  const s = new Sculpt();
  // `sides` and `steps` are for the detailed body and the plain one.
  const loft = (rings, marks, color = ONE, { sides = [14, 6], steps = [2, 1], ...opts } = {}) => {
    const n = fine ? 0 : 1;
    const k = steps[n];
    const all = Array.isArray(marks[0]) ? marks : rings.map(() => marks);
    const list = k > 1 ? between(rings, k) : rings;
    s.loft(list, color, { sides: sides[n], marks: list.map((r, i) => (i % k ? blend(all[Math.floor(i / k)], all[Math.floor(i / k) + 1], (i % k) / k) : all[i / k])), ...opts });
  };
  const ball = (x, y, z, r, m, color = ONE, squash = 1) => {
    s.mark = m;
    s.ball(x, y, z, r, color, squash, fine ? 8 : 4);
  };
  const box = (dims, m, color = ONE) => {
    s.mark = m;
    s.box(...dims, color);
  };
  // A sheet that closes on itself: at(along, round) gives a point.
  const wrap = (rows, cols, m, at, color) => {
    const start = s.position.length / 3;
    for (let i = 0; i <= rows; i += 1) for (let j = 0; j < cols; j += 1) s.vertex(at(i / rows, j / cols), color(i / rows, j / cols), m);
    for (let i = 0; i < rows; i += 1) {
      for (let j = 0; j < cols; j += 1) {
        const [a, b] = [start + i * cols + j, start + i * cols + ((j + 1) % cols)];
        s.index.push(a, b, a + cols, b, b + cols, a + cols);
      }
    }
  };
  const swell = (rings, by) => rings.map(([x, y, z, w, h = w]) => [x, y, z, w + by, h + by]);
  // Soft creases under the arms and round the waist, and a dark inside.
  const cloth = (b, side, u) => grey((b === 0 && side === 0 ? 0.35 : 1) * (1 - Math.max(0, -b) * 0.05 - Math.abs(Math.sin(u * 9)) * 0.05));

  // --- Skin: neck and shoulders, arms, hands and legs
  const skin = (a, b, k, piece) => mark(a, b, k, 'skin', piece);
  const NECK = [[0, 1.24, 0.004, 0.14, 0.098], [0, 1.33, 0.002, 0.165, 0.103], [0, 1.395, -0.003, 0.165, 0.086], [0, 1.43, -0.008, 0.141, 0.074], [0, 1.456, -0.011, 0.086, 0.063], [0, 1.485, -0.008, 0.056, 0.055], [0, 1.52, 0, 0.0515, 0.054], [0, 1.56, 0.008, 0.05, 0.056]];
  [['neck', 4], ['chest', 0]].forEach(([piece, from]) => {
    const marks = [[CHEST], [CHEST], [CHEST], [CHEST], [CHEST], [CHEST, HEAD, 0.25], [CHEST, HEAD, 0.7], [HEAD]];
    loft(NECK.slice(from), marks.slice(from).map(([a, b, k]) => skin(a, b, k, piece)), (b, side, u) => grey(u > 0.8 ? 0.84 : 0.97));
  });
  [[1, ARM_L, FORE_L], [-1, ARM_R, FORE_R]].forEach(([k, up, low]) => {
    loft(
      [[k * 0.12, 1.393, -0.005, 0.026, 0.044], [k * 0.165, 1.38, -0.003, 0.038, 0.046], [k * 0.19, 1.325, 0, 0.0405, 0.0445], [k * 0.1985, 1.23, 0, 0.0395, 0.043], [k * 0.201, 1.15, 0, 0.0365, 0.039], [k * 0.203, 1.095, 0.002, 0.036, 0.038], [k * 0.208, 1.03, 0.005, 0.0375, 0.0395], [k * 0.2145, 0.95, 0.008, 0.031, 0.033], [k * 0.2215, 0.872, 0.012, 0.0225, 0.0275]],
      [[CHEST], [CHEST, up, 0.6], [up], [up], [up, low, 0.25], [up, low, 0.75], [low], [low], [low]].map(([a, b, t]) => skin(a, b, t, 'arms')),
    );
    const hand = skin(low);
    if (fine) {
      loft([[k * 0.2215, 0.884, 0.012, 0.0215, 0.027], [k * 0.2245, 0.845, 0.013, 0.0185, 0.032], [k * 0.2245, 0.8, 0.016, 0.0165, 0.0385], [k * 0.2225, 0.768, 0.018, 0.0135, 0.0365]], hand, ONE, { sides: [10], steps: [1] });
      [[-0.027, 0.062], [-0.0095, 0.077], [0.0085, 0.08], [0.0255, 0.07]].forEach(([z, long]) => loft([[k * 0.2235, 0.782, 0.018 + z * 0.92, 0.0095], [k * 0.2205, 0.78 - long * 0.5, 0.019 + z, 0.0088], [k * 0.2115, 0.78 - long, 0.021 + z * 0.96, 0.0062]], hand, (b, side, u) => (u > 0.9 ? [1, 0.88, 0.86] : ONE), { sides: [6], steps: [1] }));
      loft([[k * 0.221, 0.852, 0.034, 0.0135], [k * 0.215, 0.818, 0.058, 0.0125], [k * 0.209, 0.785, 0.068, 0.0095], [k * 0.206, 0.768, 0.07, 0.005]], hand, ONE, { sides: [7], steps: [1] });
    } else {
      loft([[k * 0.2215, 0.88, 0.012, 0.022, 0.027], [k * 0.224, 0.8, 0.017, 0.018, 0.04], [k * 0.213, 0.7, 0.022, 0.008, 0.028]], hand, ONE, { sides: [0, 5] });
      loft([[k * 0.219, 0.84, 0.042, 0.013], [k * 0.208, 0.775, 0.069, 0.007]], hand, ONE, { sides: [0, 3] });
    }
  });
  [[1, LEG_L, SHIN_L, FOOT_L], [-1, LEG_R, SHIN_R, FOOT_R]].forEach(([k, up, low, foot]) => {
    loft(
      [[k * 0.0945, 0.72, 0.002, 0.066, 0.073], [k * 0.0965, 0.59, 0.006, 0.052, 0.057], [k * 0.097, 0.51, 0.009, 0.0475, 0.053], [k * 0.0975, 0.43, -0.003, 0.046, 0.052], [k * 0.098, 0.35, -0.012, 0.0485, 0.0565], [k * 0.098, 0.22, -0.008, 0.036, 0.0405], [k * 0.098, 0.1, -0.002, 0.029, 0.034]],
      [[up], [up], [up, low, 0.4], [low], [low], [low], [low, foot, 0.4]].map(([a, b, t]) => skin(a, b, t, 'legs')),
      ONE,
      { sides: [11, 5] },
    );
    // Socks, then sneakers: a pale sole, a toe cap, laces and a heel tab.
    if (fine) loft([[k * 0.098, 0.06, -0.002, 0.036, 0.043], [k * 0.098, 0.135, -0.004, 0.0335, 0.039], [k * 0.098, 0.14, -0.004, 0.031, 0.036]], mark(low, foot, 0.5, 'fixed', 'legs'), [0.6, 0.57, 0.51], { sides: [10], steps: [1] });
    const shoe = mark(foot, foot, 0, 'shoes');
    loft([[k * 0.098, 0.062, -0.092, 0.022, 0.034], [k * 0.098, 0.065, -0.07, 0.036, 0.045], [k * 0.0985, 0.072, 0, 0.0405, 0.052], [k * 0.1, 0.06, 0.07, 0.0435, 0.042], [k * 0.1015, 0.046, 0.14, 0.0435, 0.031], [k * 0.1, 0.04, 0.186, 0.026, 0.02]], shoe, (b, side, u) => grey(u > 0.86 ? 0.75 : 1 - (u < 0.12 ? 0.25 : 0)), { flat: true, sides: [11, 5], steps: [2, 1] });
    loft([[k * 0.098, 0.015, -0.1, 0.03, 0.015], [k * 0.0985, 0.015, -0.03, 0.044, 0.0155], [k * 0.1, 0.0155, 0.07, 0.05, 0.0155], [k * 0.102, 0.017, 0.15, 0.047, 0.016], [k * 0.1, 0.02, 0.203, 0.022, 0.014]], mark(foot), (b) => (b < -0.5 ? [0.26, 0.24, 0.22] : [0.6, 0.57, 0.51]), { flat: true, sides: [10, 4], steps: [2, 1] });
    if (fine) [0, 1, 2, 3].forEach((i) => loft([[k * 0.1 - 0.02, 0.112 - i * 0.0125, 0.03 + i * 0.019, 0.0032], [k * 0.1, 0.1215 - i * 0.0125, 0.032 + i * 0.019, 0.0042], [k * 0.1 + 0.02, 0.112 - i * 0.0125, 0.03 + i * 0.019, 0.0032]], mark(foot), [0.8, 0.77, 0.7], { flat: true, sides: [4], steps: [1] }));
  });

  // --- Head: people.js paints the eyes, brows and mouth on it
  const face = skin(HEAD);
  const [rows, cols] = fine ? [27, 28] : [9, 12]; // everybody has hair, so no crown
  const round = (v) => { // more columns at the front
    const t = v * 2 - 1;
    return Math.PI * (0.42 * t + 0.58 * t * t * t);
  };
  wrap(rows, cols, face, (u, v) => (u === 0 ? [0, 1.538, 0.03] : features(skull(round(v), lerp(1.529, 1.752, u)))), (u) => grey(u < 0.06 ? 0.8 : 1));
  const ear = mark(HEAD, HEAD, 0, 'skin', 'ears');
  [-1, 1].forEach((k) => loft([[k * 0.066, 1.648, -0.003, 0.012, 0.022], [k * 0.079, 1.6505, -0.008, 0.0175, 0.03], [k * 0.086, 1.6515, -0.012, 0.0185, 0.0315], [k * 0.0865, 1.651, -0.011, 0.0095, 0.0195]], ear, (b, side, u) => (u > 0.9 ? [0.66, 0.5, 0.47] : [1, 0.92, 0.9]), { flat: true, sides: [10, 5], steps: [1, 1] }));

  // --- Hair and headgear, cut from the skull so that they always fit it
  const shell = (line, m, thick, color, [r, c] = fine ? [11, 30] : [5, 14]) => {
    const edge = LINES[line].map(([deg, y]) => [(deg / 180) * Math.PI, y]);
    wrap(r + 1, c, m, (u, v) => {
      const at = round(v);
      const [low] = lookup(edge, Math.abs(at));
      const t = Math.max(0, (u * (r + 1) - 1) / r);
      const y = TOP - (TOP - low) * (1 - t) ** 2;
      return skull(at, y, u === 0 ? -0.004 : thick(at, y, 1 - t) + (fine ? 0 : 0.004));
    }, (u, v) => color(round(v), u));
  };
  const strands = (at, u) => grey(0.84 + Math.sin(at * 23 + u * 3) * 0.1 + Math.sin(at * 57 - u * 5) * 0.06);
  const hair = (piece, a = HEAD, b = HEAD, k = 0) => mark(a, b, k, 'hair', piece);
  const locks = (b, side, u) => grey(0.84 + Math.sin(Math.atan2(b, side) * 11 + u * 3) * 0.13);
  shell('crop', hair('shortHair'), (at, y, t) => 0.004 + step(1.66, 1.76, y) * (0.014 + 0.004 * Math.sin(at * 3 + 1)) + 0.004 * Math.sin(at * 9 + y * 60) * step(1.7, 1.76, y) - t * 0.002, strands);
  // Long: a parting, a fall down the back, and a lock in front of each shoulder.
  shell('sweep', hair('longHair'), (at, y) => 0.007 + 0.01 * step(1.64, 1.75, y) - 0.007 * bump(at - 0.35, 0.09) * step(1.72, 1.75, y), strands);
  loft([[0, 1.285, -0.112, 0.06, 0.01], [0, 1.33, -0.113, 0.092, 0.02], [0, 1.42, -0.1, 0.103, 0.034], [0, 1.52, -0.074, 0.097, 0.048], [0, 1.62, -0.046, 0.09, 0.06], [0, 1.7, -0.03, 0.083, 0.068]], [hair('longHair', CHEST, HEAD, 0.2), hair('longHair', CHEST, HEAD, 0.25), hair('longHair', CHEST, HEAD, 0.45), hair('longHair', CHEST, HEAD, 0.85), hair('longHair'), hair('longHair')], locks, { sides: [16, 7] });
  [-1, 1].forEach((k) => loft([[k * 0.062, 1.715, 0.05, 0.01, 0.018], [k * 0.083, 1.65, 0.03, 0.013, 0.025], [k * 0.09, 1.56, 0.018, 0.017, 0.028], [k * 0.094, 1.46, 0.045, 0.018, 0.024], [k * 0.088, 1.38, 0.088, 0.015, 0.014], [k * 0.08, 1.325, 0.108, 0.004]], [hair('longHair'), hair('longHair'), hair('longHair', HEAD, CHEST, 0.2), hair('longHair', CHEST, HEAD, 0.3), hair('longHair', CHEST), hair('longHair', CHEST)], locks, { sides: [9, 4] }));
  shell('sweep', hair('bun'), (at, y) => 0.006 + 0.005 * step(1.68, 1.76, y), strands);
  ball(0, 1.8, -0.05, 0.043, hair('bun'), locks, 0.86);
  shell('sweep', hair('pony'), (at, y) => 0.006 + 0.006 * step(1.68, 1.76, y), strands);
  loft([[0, 1.728, -0.088, 0.02], [0, 1.745, -0.118, 0.027], [0, 1.71, -0.152, 0.036, 0.03], [0, 1.6, -0.156, 0.042, 0.03], [0, 1.49, -0.142, 0.034, 0.024], [0, 1.41, -0.138, 0.006]], [hair('pony'), hair('pony'), hair('pony'), hair('pony'), hair('pony', HEAD, CHEST, 0.3), hair('pony', HEAD, CHEST, 0.45)], locks, { sides: [10, 5] });
  loft([[0, 1.736, -0.094, 0.0235], [0, 1.742, -0.108, 0.026]], mark(HEAD, HEAD, 0, 'gear', 'pony'), ONE, { sides: [9, 4] });
  shell('bob', hair('bob'), (at, y) => 0.012 + 0.012 * step(1.74, 1.6, y) + 0.004 * step(1.7, 1.76, y) - 0.007 * bump(at + 0.3, 0.09) * step(1.72, 1.75, y), strands);
  const curl = (at, y) => Math.sin(at * 11 + Math.sin(y * 90) * 1.5) * Math.sin(y * 130 + at * 4);
  shell('puff', hair('curls'), (at, y, t) => (0.012 + step(0, 0.35, 1 - t) * (0.03 + 0.014 * step(1.62, 1.72, y))) + 0.0065 * curl(at, y), (at, u) => grey(0.8 + 0.24 * curl(at, 1.6 + u * 0.18)), fine ? [15, 34] : [6, 12]);
  shell('sweep', hair('locs'), (at, y) => 0.01 + 0.007 * step(1.66, 1.75, y) + 0.004 * Math.sin(at * 16), (at) => grey(0.8 + Math.sin(at * 16) * 0.2));
  const many = fine ? 15 : 7;
  for (let i = 0; i < many; i += 1) {
    const at = lerp(1.15, Math.PI * 2 - 1.15, i / (many - 1));
    const [x, z] = [Math.sin(at), Math.cos(at)];
    const low = 1.42 + ((i * 5) % 4) * 0.022;
    loft([[x * 0.079, 1.7, z * 0.095, 0.0125 * (fine ? 1 : 1.7)], [x * 0.094, 1.61, z * 0.108 - 0.004, 0.0135 * (fine ? 1 : 1.7)], [x * 0.1, 1.51, z * 0.112 - 0.012, 0.0125 * (fine ? 1 : 1.7)], [x * 0.104, low, z * 0.112 - 0.018, 0.009]], [hair('locs'), hair('locs'), hair('locs', HEAD, CHEST, 0.35), hair('locs', CHEST, HEAD, 0.35)], (b, side, u) => grey(0.8 + Math.sin(u * 40 + i) * 0.14), { sides: [6, 3], steps: [1, 1] });
  }
  // A full beard, hugging the jaw. The stubble round it is painted.
  wrap(fine ? 7 : 3, fine ? 22 : 8, hair('beard'), (u, v) => {
    const at = (v * 2 - 1) * 1.42;
    const y = lerp(1.527, 1.566 + 0.085 * step(0.5, 1.42, Math.abs(at)), u);
    const p = features(skull(at, Math.max(1.53, y), (u === 1 || v === 0 ? -0.004 : 0.011 * (1 - u * 0.55))));
    return u === 0 ? [p[0] * 0.55, 1.527, p[2] * 0.62] : p;
  }, (u, v) => grey(0.8 + Math.sin(v * 90) * 0.12));

  const veil = (a, b, k) => mark(a, b, k, 'wrap', 'scarf');
  shell('veil', veil(HEAD), (at, y) => 0.012 + 0.007 * step(1.64, 1.75, y) + 0.0025 * Math.sin(at * 7 + y * 40), (at, u) => grey(0.93 + Math.sin(at * 9 + u * 12) * 0.05 - (u < 0.12 ? 0.1 : 0)));
  loft([[0, 1.325, 0.012, 0.122, 0.137], [0, 1.385, 0.008, 0.148, 0.134], [0, 1.44, 0, 0.126, 0.105], [0, 1.487, -0.002, 0.083, 0.086], [0, 1.53, 0, 0.07, 0.081], [0, 1.557, -0.004, 0.071, 0.081]], [veil(CHEST), veil(CHEST), veil(CHEST), veil(CHEST, HEAD, 0.35), veil(HEAD), veil(HEAD)], (b, side, u) => grey(0.92 + Math.sin(u * 17 + side * 3) * 0.07), { sides: [18, 7] });

  const cap = mark(HEAD, HEAD, 0, 'gear', 'cap');
  shell('cap', cap, (at, y) => 0.017 + 0.006 * step(1.72, 1.78, y), (at, u) => grey(Math.abs(Math.sin(at * 3)) < 0.08 || u < 0.1 ? 0.78 : 1), fine ? [7, 24] : [3, 10]);
  loft([[0, 1.727, 0.07, 0.074, 0.005], [0, 1.724, 0.125, 0.074, 0.005], [0, 1.714, 0.172, 0.059, 0.0045], [0, 1.705, 0.198, 0.027, 0.003]], cap, (b) => grey(b < 0 ? 0.55 : 0.88), { flat: true, sides: [12, 5] });
  if (fine) {
    ball(0, 1.813, -0.002, 0.007, cap, grey(0.8), 0.6);
    const wire = mark(HEAD, HEAD, 0, 'fixed', 'glasses');
    [-1, 1].forEach((k) => {
      const rim = [];
      for (let i = 0; i <= 12; i += 1) {
        const a = (i / 12) * Math.PI * 2;
        rim.push([k * (0.032 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 0.0215), 1.661 + Math.sin(a) * 0.0165, 0.1035 - Math.abs(Math.cos(a) * 0.5 + 0.5) * 0.007, 0.0021]);
      }
      loft(rim, wire, DARK, { sides: [4], steps: [1] });
      loft([[k * 0.053, 1.665, 0.097, 0.0021], [k * 0.079, 1.664, 0.05, 0.0021], [k * 0.083, 1.66, -0.002, 0.0021]], wire, DARK, { sides: [4], steps: [1] });
    });
    loft([[-0.0105, 1.664, 0.1045, 0.002], [0, 1.6665, 0.1065, 0.002], [0.0105, 1.664, 0.1045, 0.002]], wire, DARK, { sides: [4], steps: [1], flat: true });
  }
  const tin = mark(HEAD, HEAD, 0, 'fixed', 'headphones');
  const over = [];
  for (let i = 0; i <= 8; i += 1) over.push([-Math.cos((i / 8) * Math.PI) * 0.098, 1.685 + Math.sin((i / 8) * Math.PI) * 0.127, -0.012, 0.005, 0.0105]);
  loft(over, tin, [0.045, 0.045, 0.05], { sides: [6, 3], steps: [2, 1], flat: true });
  [-1, 1].forEach((k) => loft([[k * 0.083, 1.652, -0.008, 0.032, 0.038], [k * 0.094, 1.652, -0.008, 0.034, 0.04], [k * 0.107, 1.652, -0.008, 0.03, 0.036], [k * 0.11, 1.652, -0.008, 0.018, 0.022]], tin, (b, side, u) => (u > 0.85 ? [0.3, 0.29, 0.28] : grey(0.045)), { flat: true, sides: [12, 6], steps: [1, 1] }));

  // --- Clothes. All cut from the same trunk, so that layers never cross.
  const TRUNK = [[0, 0.94, -0.006, 0.177, 0.132], [0, 0.985, -0.004, 0.169, 0.124], [0, 1.06, 0.001, 0.155, 0.113], [0, 1.15, 0.004, 0.156, 0.112], [0, 1.25, 0.006, 0.17, 0.12], [0, 1.33, 0.002, 0.1765, 0.117], [0, 1.395, -0.003, 0.171, 0.101], [0, 1.43, -0.008, 0.148, 0.087], [0, 1.449, -0.011, 0.112, 0.075], [0, 1.467, -0.011, 0.074, 0.066], [0, 1.474, -0.01, 0.067, 0.0605]];
  const SPINE = [[HIPS], [HIPS, CHEST, 0.15], [HIPS, CHEST, 0.6], [CHEST], [CHEST], [CHEST], [CHEST], [CHEST], [CHEST], [CHEST], [CHEST]];
  const worn = (tint, piece, from = 0, to = 11) => SPINE.slice(from, to).map(([a, b, k]) => mark(a, b, k, tint, piece));
  const collar = (b, side, u) => (b === 0 && side === 0 ? grey(0.3) : grey(cloth(b, side, u)[0] * (u > 0.93 || u < 0.04 ? 0.82 : 1)));
  const wide = { sides: [18, 9], steps: [2, 1] };
  loft(TRUNK, worn('shirt', 'top'), collar, wide);
  [[1, ARM_L, FORE_L], [-1, ARM_R, FORE_R]].forEach(([k, up, low]) => {
    const CAP = [[k * 0.115, 1.4, -0.006, 0.034, 0.05], [k * 0.155, 1.392, -0.004, 0.0425, 0.0555], [k * 0.183, 1.348, -0.001, 0.0485, 0.0545]];
    const SLEEVE = [...CAP, [k * 0.1975, 1.25, 0, 0.0465, 0.0505], [k * 0.201, 1.15, 0, 0.0435, 0.047], [k * 0.203, 1.095, 0.002, 0.044, 0.0465], [k * 0.208, 1.02, 0.005, 0.0435, 0.0455], [k * 0.215, 0.94, 0.009, 0.0385, 0.041], [k * 0.2195, 0.895, 0.011, 0.034, 0.038], [k * 0.2205, 0.88, 0.011, 0.031, 0.036]];
    const bones = (tint, piece) => [[CHEST], [CHEST, up, 0.55], [up], [up], [up, low, 0.25], [up, low, 0.75], [low], [low], [low], [low]].map(([a, b, t]) => mark(a, b, t, tint, piece));
    const seam = (b, side, u) => grey(cloth(b, side, u)[0] * (u > 0.94 ? 0.8 : 1));
    loft([...CAP, [k * 0.196, 1.275, 0, 0.0495, 0.054], [k * 0.201, 1.205, 0.001, 0.051, 0.056]], bones('shirt', 'tee').slice(0, 4).concat([mark(up, up, 0, 'shirt', 'tee')]), seam, { sides: [13, 6] });
    loft(SLEEVE, bones('shirt', 'long'), seam, { sides: [12, 6] });
    loft(swell(SLEEVE, 0.0085), bones('coat', 'hoodie'), seam, { sides: [12, 6] });
    loft(swell(SLEEVE, 0.0065), bones('coat', 'jacket'), seam, { sides: [12, 6] });
  });

  // Hoodie: roomy, with the hood lying down the back, a pocket and strings.
  const hood = (a = CHEST, b = a, k = 0) => mark(a, b, k, 'coat', 'hoodie');
  loft(swell(TRUNK, 0.011).map((r, i) => (i ? r : [0, 0.915, -0.007, 0.179, 0.134])), worn('coat', 'hoodie'), collar, wide);
  const drape = [];
  for (let i = 0; i <= 10; i += 1) {
    const a = lerp(-2.55, 2.55, i / 10);
    const fat = Math.cos(a / 2) ** 1.5;
    drape.push([Math.sin(a) * (0.074 + fat * 0.014), 1.468 - fat * 0.022 - Math.abs(a) * 0.006, -Math.cos(a) * (0.066 + fat * 0.03) - 0.008, 0.012 + fat * 0.024, 0.017 + fat * 0.03]);
  }
  loft(drape, hood(), (b, side) => grey(side > 0.3 ? 0.72 : 0.96), { flat: true, sides: [10, 4], steps: [1, 1] });
  loft([[0, 1.005, 0.108, 0.1, 0.02], [0, 1.06, 0.113, 0.1, 0.02], [0, 1.14, 0.112, 0.066, 0.016]], [hood(HIPS, CHEST, 0.3), hood(HIPS, CHEST, 0.6), hood()], (b, side) => grey(Math.abs(side) > 0.8 ? 0.6 : 0.92), { sides: [12, 4], steps: [1, 1] });
  if (fine) [-1, 1].forEach((k) => loft([[k * 0.026, 1.452, 0.066, 0.0035], [k * 0.03, 1.4, 0.112, 0.0035], [k * 0.031, 1.31, 0.134, 0.0035], [k * 0.031, 1.3, 0.134, 0.005]], mark(CHEST, CHEST, 0, 'fixed', 'hoodie'), [0.78, 0.74, 0.66], { sides: [4], steps: [1] }));

  // Blazer over a shirt: the shirt shows in the opening, lapels frame it.
  const blazer = (a = CHEST, b = a, k = 0) => mark(a, b, k, 'coat', 'jacket');
  const first = s.tag.length;
  loft([[0, 0.835, -0.004, 0.196, 0.15], ...swell(TRUNK, 0.009)], [blazer(HIPS), ...worn('coat', 'jacket')], (b, side, u) => collar(b, side, u), { sides: [26, 9], steps: [2, 1] });
  for (let i = first; i < s.tag.length; i += 1) {
    const [x, y, z] = s.position.slice(i * 3, i * 3 + 3);
    if (z > 0.03 && y > 1.13 && Math.abs(x) < (y - 1.1) * 0.2 + 0.004) s.tag[i] = mark(CHEST, CHEST, 0, 'shirt', 'jacket');
  }
  [-1, 1].forEach((k) => {
    loft([[k * 0.058, 1.476, 0.014, 0.012, 0.012], [k * 0.056, 1.452, 0.072, 0.02, 0.009], [k * 0.058, 1.37, 0.119, 0.026, 0.008], [k * 0.036, 1.24, 0.136, 0.019, 0.007], [k * 0.011, 1.12, 0.1315, 0.006, 0.005]], blazer(), (b) => grey(b < 0 ? 0.82 : 1), { sides: [8, 4], steps: [2, 1] });
    if (fine) loft([[k * 0.105, 1.005, 0.112, 0.036, 0.01], [k * 0.105, 1.028, 0.11, 0.036, 0.01]], blazer(HIPS, CHEST, 0.3), grey(0.8), { sides: [8], steps: [1] });
  });
  if (fine) [1.1, 1.035].forEach((y) => ball(0.012, y, 0.129, 0.0075, mark(CHEST, HIPS, y < 1.08 ? 0.5 : 0, 'fixed', 'jacket'), [0.09, 0.07, 0.05]));
  loft([[0, 1.462, 0.062, 0.013, 0.01], [0, 1.44, 0.086, 0.014, 0.011], [0, 1.425, 0.094, 0.0095, 0.007], [0, 1.3, 0.133, 0.019, 0.006], [0, 1.16, 0.131, 0.026, 0.006], [0, 1.125, 0.13, 0.005]], mark(CHEST, CHEST, 0, 'gear', 'tie'), (b, side, u) => grey(Math.sin(u * 42 + side * 1.5) > 0.6 ? 0.62 : 1), { sides: [7, 4], steps: [1, 1] });

  // From the waist down
  const pants = (a, b, k, piece = '') => mark(a, b, k, 'pants', piece);
  loft([[0, 0.8, -0.012, 0.05, 0.05], [0, 0.845, -0.012, 0.14, 0.09], [0, 0.905, -0.01, 0.166, 0.115], [0, 0.965, -0.003, 0.159, 0.112], [0, 1.0, 0, 0.152, 0.106]], pants(HIPS), cloth, { sides: [16, 8] });
  [[1, LEG_L, SHIN_L, FOOT_L], [-1, LEG_R, SHIN_R, FOOT_R]].forEach(([k, up, low, foot]) => {
    const THIGH = [[k * 0.08, 0.912, -0.006, 0.075, 0.096], [k * 0.0895, 0.83, -0.003, 0.0855, 0.1], [k * 0.095, 0.7, 0.002, 0.0765, 0.0855]];
    const hold = (piece) => [pants(HIPS, up, 0.45, piece), pants(HIPS, up, 0.85, piece), pants(up, up, 0, piece)];
    const hem = (b, side, u) => grey(cloth(b, side, u)[0] * (u > 0.95 ? 0.78 : 1));
    loft([...THIGH, [k * 0.097, 0.58, 0.006, 0.065, 0.071], [k * 0.0972, 0.5, 0.008, 0.0605, 0.066], [k * 0.0975, 0.42, -0.002, 0.058, 0.0655], [k * 0.098, 0.29, -0.01, 0.056, 0.065], [k * 0.098, 0.15, -0.003, 0.0515, 0.0585], [k * 0.098, 0.09, 0, 0.053, 0.062], [k * 0.098, 0.078, 0.001, 0.051, 0.06]], [...hold('jeans'), pants(up, up, 0, 'jeans'), pants(up, low, 0.45, 'jeans'), pants(low, low, 0, 'jeans'), pants(low, low, 0, 'jeans'), pants(low, low, 0, 'jeans'), pants(low, foot, 0.25, 'jeans'), pants(low, foot, 0.3, 'jeans')], hem, { sides: [13, 6] });
    loft([...THIGH, [k * 0.0975, 0.6, 0.004, 0.0775, 0.0845], [k * 0.098, 0.555, 0.005, 0.0785, 0.085]], [...hold('shorts'), pants(up, up, 0, 'shorts'), pants(up, up, 0, 'shorts')], hem, { sides: [13, 6] });
  });
  // Skirts swing with the legs under them.
  const swing = (rings, tint, piece) => {
    const from = s.tag.length;
    loft(rings, rings.map(([, y]) => (y > 1.03 ? mark(CHEST, HIPS, step(1.13, 1.03, y), tint, piece) : mark(HIPS, HIPS, 0, tint, piece))), (b, side, u) => (b === 0 && side === 0 ? grey(0.3) : grey(0.88 + Math.sin(Math.atan2(b, side) * 9 + u) * 0.1 * (1 - u))), { sides: [22, 9], steps: [2, 1] });
    for (let i = from; i < s.tag.length; i += 1) {
      const [x, y] = s.position.slice(i * 3, i * 3 + 2);
      const k = Math.min(0.88, Math.max(0, 0.93 - y) * 3) * Math.min(1, Math.abs(x) / 0.055);
      if (k > 0) s.tag[i] = mark(HIPS, x > 0 ? LEG_L : LEG_R, k, tint, piece);
    }
  };
  swing([[0, 0.535, 0.01, 0.222, 0.198], [0, 0.66, 0.006, 0.206, 0.18], [0, 0.8, 0, 0.19, 0.156], [0, 0.9, -0.003, 0.177, 0.134], [0, 0.985, 0, 0.162, 0.117], [0, 1.01, 0, 0.158, 0.114]], 'pants', 'skirt');
  swing([[0, 0.55, 0.01, 0.226, 0.2], [0, 0.68, 0.006, 0.206, 0.178], [0, 0.82, 0, 0.187, 0.151], [0, 0.94, -0.001, 0.171, 0.125], [0, 1.04, 0.002, 0.153, 0.111], [0, 1.12, 0.004, 0.156, 0.114], [0, 1.25, 0.007, 0.171, 0.123], [0, 1.33, 0.004, 0.1735, 0.116], [0, 1.365, 0.001, 0.168, 0.108]], 'shirt', 'dress');
  [-1, 1].forEach((k) => loft([[k * 0.088, 1.345, 0.098, 0.015, 0.006], [k * 0.087, 1.41, 0.074, 0.0145, 0.006], [k * 0.085, 1.4545, 0, 0.0145, 0.006], [k * 0.087, 1.41, -0.088, 0.0145, 0.006], [k * 0.088, 1.345, -0.106, 0.015, 0.006]], mark(CHEST, CHEST, 0, 'shirt', 'dress'), grey(0.9), { sides: [7, 4], steps: [2, 1] }));

  // --- Things to carry
  const pack = mark(CHEST, CHEST, 0, 'gear', 'backpack');
  loft([[0, 1.0, -0.176, 0.105, 0.045], [0, 1.03, -0.19, 0.136, 0.07], [0, 1.12, -0.198, 0.143, 0.08], [0, 1.27, -0.195, 0.14, 0.077], [0, 1.38, -0.182, 0.122, 0.062], [0, 1.43, -0.165, 0.075, 0.036]], pack, (b, side, u) => grey(Math.abs(u - 0.68) < 0.03 ? 0.5 : 1 - Math.max(0, -b) * 0.1), { sides: [16, 6], steps: [2, 1] });
  loft([[0, 1.05, -0.262, 0.088, 0.02], [0, 1.08, -0.272, 0.098, 0.028], [0, 1.17, -0.274, 0.098, 0.028], [0, 1.205, -0.264, 0.09, 0.02]], pack, (b, side, u) => grey(u > 0.7 ? 0.62 : 0.86), { sides: [12, 4], steps: [1, 1] });
  loft([[-0.024, 1.425, -0.165, 0.006], [0, 1.462, -0.168, 0.006], [0.024, 1.425, -0.165, 0.006]], pack, grey(0.6), { flat: true, sides: [5, 3], steps: [2, 1] });
  [-1, 1].forEach((k) => loft([[k * 0.085, 1.41, -0.135, 0.022, 0.009], [k * 0.098, 1.466, -0.06, 0.0225, 0.0095], [k * 0.1, 1.468, 0.01, 0.0225, 0.0095], [k * 0.102, 1.4, 0.108, 0.022, 0.0095], [k * 0.112, 1.29, 0.127, 0.02, 0.0085], [k * 0.142, 1.17, 0.09, 0.013, 0.007], [k * 0.166, 1.1, 0, 0.0115, 0.006], [k * 0.13, 1.06, -0.12, 0.0115, 0.006]], pack, grey(0.68), { sides: [7, 4], steps: [2, 1] }));
  // Held out along the forearm, so it stands upright once the arm is raised.
  const phone = mark(FORE_R, FORE_R, 0, 'fixed', 'phone');
  box([-0.305, 0.692, 0.03, -0.145, 0.702, 0.112], phone, [0.02, 0.02, 0.025]);
  box([-0.299, 0.7022, 0.036, -0.151, 0.704, 0.106], phone, [0.5, 0.75, 1.1]);
  if (fine) ball(-0.285, 0.69, 0.095, 0.009, phone, [0.12, 0.14, 0.18]);
  const book = mark(FORE_L, FORE_L, 0, 'fixed', 'book');
  box([-0.02, 0.74, 0.03, 0.2, 0.755, 0.2], book, [0.4, 0.13, 0.09]);
  box([-0.012, 0.756, 0.036, 0.192, 0.772, 0.194], book, [0.84, 0.79, 0.67]);
  const paper = mark(FORE_R, FORE_R, 0, 'fixed', 'cup');
  loft([[-0.215, 0.76, 0, 0.026], [-0.215, 0.76, 0.12, 0.036]], paper, (b, side, u) => (u > 0.5 ? [0.72, 0.66, 0.54] : [0.36, 0.22, 0.12]), { sides: [12, 5], flat: true });
  loft([[-0.215, 0.76, 0.12, 0.039], [-0.215, 0.76, 0.135, 0.036]], paper, [0.05, 0.04, 0.04], { sides: [12, 5], steps: [1, 1], flat: true });
  // A skateboard under the left arm, grip side in.
  const board = mark(ARM_L, ARM_L, 0, 'gear', 'board');
  loft([[0.29, 1.165, -0.405, 0.006, 0.04], [0.285, 1.14, -0.36, 0.007, 0.085], [0.28, 1.12, -0.27, 0.007, 0.1], [0.28, 1.12, 0.27, 0.007, 0.1], [0.285, 1.14, 0.36, 0.007, 0.085], [0.29, 1.165, 0.405, 0.006, 0.04]], board, (b, side) => (side < 0 ? grey(0.09) : ONE), { sides: [10, 4], steps: [2, 1] });
  const metal = mark(ARM_L, ARM_L, 0, 'fixed', 'board');
  [-0.22, 0.22].forEach((z) => {
    loft([[0.312, 1.045, z, 0.012], [0.315, 1.12, z, 0.018], [0.312, 1.195, z, 0.012]], metal, [0.36, 0.36, 0.37], { sides: [6, 3], steps: [1, 1] });
    [-1, 1].forEach((k) => loft([[0.316, 1.12 + k * 0.062, z, 0.026], [0.316, 1.12 + k * 0.092, z, 0.026]], metal, [0.72, 0.67, 0.55], { sides: [10, 5], steps: [1, 1] }));
  });

  // --- The gator catcher: a creased hat, a bright vest and a belt of kit.
  // people.js paints the zip and the tapes on the vest.
  const kit = mark(CHEST, CHEST, 0, 'fixed', 'uniform');
  const hat = mark(HEAD, HEAD, 0, 'fixed', 'uniform');
  const FELT = [0.36, 0.25, 0.14];
  const BRIM = [[0, 0.094, 0.11, 1.729], [0.3, 0.168, 0.186, 1.73], [0.5, 0.18, 0.198, 1.736], [0.7, 0.168, 0.186, 1.742], [1, 0.094, 0.11, 1.74]];
  const CROWN = [[0, 0.094, 0.11, 1.736], [0.25, 0.092, 0.107, 1.785], [0.5, 0.088, 0.102, 1.83], [0.68, 0.08, 0.093, 1.858], [0.85, 0.05, 0.058, 1.872], [1, 0.001, 0.001, 1.872]];
  wrap(fine ? 10 : 4, fine ? 30 : 12, hat, (u, v) => {
    const at = v * Math.PI * 2;
    const [w, d, y] = lookup(BRIM, u);
    const out = ((w - 0.094) / 0.086) ** 2; // up at the sides, down over the eyes
    return [Math.sin(at) * w, y + out * (0.03 * Math.sin(at) ** 2 - 0.012 * Math.cos(at)), Math.cos(at) * d - 0.004];
  }, (u) => FELT.map((c) => c * (u < 0.45 ? 0.6 : 1)));
  wrap(fine ? 12 : 5, fine ? 28 : 12, hat, (u, v) => {
    const at = v * Math.PI * 2;
    const [w, d, y] = lookup(CROWN, u);
    const high = step(1.77, 1.85, y);
    const pinch = 1 - 0.17 * high * (bump(at - 0.62, 0.36) + bump(at - Math.PI * 2 + 0.62, 0.36));
    const x = Math.sin(at) * w * pinch;
    return [x, y - 0.024 * bump(x, 0.03) * step(1.83, 1.87, y), Math.cos(at) * d * pinch - 0.004];
  }, (u) => (u < 0.17 ? [0.05, 0.03, 0.02] : FELT));
  loft([[0, 1.744, 0.106, 0.004, 0.003], [0, 1.756, 0.106, 0.0095, 0.005], [0, 1.768, 0.105, 0.004, 0.003]], hat, [0.55, 0.42, 0.16], { sides: [8, 4], steps: [1, 1] });
  loft(swell(TRUNK, 0.009).slice(1, 9), worn('coat', 'uniform', 1, 9), cloth, { sides: [26, 9], steps: [2, 1] });
  // A shirt collar, folded over the top of it.
  const FOLD = TRUNK.slice(5).map(([, y, z, w, d]) => [y, z, w + 0.034 * step(1.49, 1.44, y), d + 0.008 + 0.027 * step(1.49, 1.44, y)]);
  wrap(fine ? 4 : 2, fine ? 36 : 14, kit, (u, v) => {
    const at = round(v);
    const y = lerp(1.447 - 0.034 * bump(Math.abs(at) - 0.42, 0.2) + 0.03 * bump(at, 0.16), 1.483 - 0.022 * bump(at, 0.3), u);
    const [z, w, d] = lookup(FOLD, Math.min(1.474, y));
    return [Math.sin(at) * w, y, z + Math.cos(at) * d];
  }, (u) => [0.058, 0.086, 0.13].map((c) => c * (u < 0.1 ? 0.6 : 1)));
  // A badge on one side, a radio on the other.
  loft([[0.047, 1.311, 0.127, 0.002, 0.002], [0.047, 1.322, 0.1275, 0.012, 0.005], [0.047, 1.339, 0.127, 0.0155, 0.005], [0.047, 1.35, 0.125, 0.012, 0.004]], kit, [0.55, 0.42, 0.16], { sides: [10, 5], steps: [1, 1] });
  box([-0.137, 1.322, 0.082, -0.107, 1.372, 0.108], kit, [0.035, 0.035, 0.04]);
  loft([[-0.13, 1.37, 0.095, 0.004], [-0.133, 1.425, 0.09, 0.003]], kit, [0.02, 0.02, 0.022], { sides: [5, 3], steps: [1, 1] });
  const belt = mark(HIPS, HIPS, 0, 'fixed', 'uniform');
  loft([[0, 0.935, 0, 0.183, 0.138], [0, 0.975, 0, 0.18, 0.135]], belt, [0.03, 0.026, 0.024], { sides: [18, 7], steps: [1, 1] });
  [-0.13, 0.12, 0.16].forEach((x) => loft([[x, 0.89, 0.112, 0.022, 0.018], [x, 0.9, 0.116, 0.026, 0.022], [x, 0.975, 0.116, 0.026, 0.022], [x, 0.985, 0.112, 0.022, 0.018]], belt, [0.045, 0.04, 0.036], { sides: [8, 4], steps: [1, 1] }));
  if (fine) box([-0.018, 0.94, 0.132, 0.018, 0.972, 0.144], belt, [0.5, 0.42, 0.24]);
  // The snare: a pole out of the right fist with a loop of rope on the end.
  const pole = mark(FORE_R, FORE_R, 0, 'fixed', 'pole');
  loft([[-0.222, 0.97, 0.03, 0.015], [-0.222, -0.55, 0.03, 0.013]], pole, [0.6, 0.61, 0.62], { sides: [8, 4], steps: [1, 1] });
  loft([[-0.222, 0.94, 0.03, 0.0195], [-0.222, 0.68, 0.03, 0.0195]], pole, [0.62, 0.2, 0.05], { sides: [8, 4], steps: [1, 1] });
  const loop = [];
  for (let i = 0; i <= 14; i += 1) {
    const a = (i / 14) * Math.PI * 2;
    loop.push([-0.222 + Math.sin(a) * 0.17, -0.55 - 0.2 + Math.cos(a) * 0.2, 0.03, 0.009]);
  }
  loft(loop, pole, [0.6, 0.45, 0.22], { sides: [5, 3], steps: [1, 1] });

  const g = s.geometry();
  // Shoulders run on into the arms instead of ending in a crease.
  const { array } = g.attributes.normal;
  s.tag.forEach(([a, b], i) => {
    const [x, y] = s.position.slice(i * 3, i * 3 + 2);
    if (y < 1.27 || y > 1.46 || Math.abs(x) < 0.1 || Math.max(a, b) > FORE_R || Math.max(a, b) === HEAD) return;
    const [nx, ny, nz] = array.slice(i * 3, i * 3 + 3);
    const out = nx * Math.sign(x);
    const flat = out < 0 || b === CHEST ? 0.15 : 1;
    const soft = lerp(1, flat, step(1.27, 1.33, y));
    const l = Math.hypot(nx * soft, ny, nz) || 1;
    array.set([(nx * soft) / l, ny / l, nz / l], i * 3);
  });
  g.userData.rig = s.tag;
  return g;
}

// Cuts out the plain body and the pieces in `worn`, packed small: everybody
// has a copy of their own. The last byte is the tint, and 16 for each thing held.
export function tailor(whole, worn) {
  const { rig } = whole.userData;
  const has = new Set(['', ...HANDY, ...worn]);
  const from = [];
  const to = new Map();
  const index = [];
  whole.index.array.forEach((v, i, all) => {
    if (!has.has(rig[all[i - (i % 3)]][4])) return;
    if (!to.has(v)) {
      to.set(v, from.length);
      from.push(v);
    }
    index.push(to.get(v));
  });
  const g = new BufferGeometry();
  const copy = (name, make, scale) => {
    const source = whole.attributes[name].array;
    const out = make.from(from.flatMap((v) => [0, 1, 2].map((k) => Math.round(Math.min(1, source[v * 3 + k]) * scale))));
    g.setAttribute(name, new BufferAttribute(out, 3, true));
  };
  g.setAttribute('position', new BufferAttribute(new Float32Array(from.flatMap((v) => [0, 1, 2].map((k) => whole.attributes.position.array[v * 3 + k]))), 3));
  copy('normal', Int16Array, 32767);
  copy('color', Uint16Array, 65535);
  g.setAttribute('rig', new BufferAttribute(new Uint8Array(from.flatMap((v) => {
    const [a, b, k, tint, piece] = rig[v];
    return [a, b, Math.round(k * 255), tint + 16 * (HANDY.indexOf(piece) + 1)];
  })), 4));
  g.setIndex(index);
  return g;
}
