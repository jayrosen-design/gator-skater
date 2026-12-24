// Round the course: the creek the park is called after, the car park full of
// people who would not pay for a seat, and the van that feeds everybody.
import { place } from '../buildings.js';
import { tent } from '../scenery.js';
import { mulberry } from '../textures.js';
import { surface } from '../water.js';
import { N, W } from '../world.js';
import { HAND, PLAIN, words } from './placards.js';

const CREAM = '#efe5cf';
const INK = '#211d1c';
const { PI } = Math;

// ---------------------------------------------------------------- the creek
// How far west the middle of the creek runs.
const BED = (z) => -57.6 + Math.sin(z / 9) * 1.6 + Math.sin(z / 4.3 + 1) * 0.5;
const REACH = Array.from({ length: 38 }, (_, i) => -74 + i * 4);
export const CREEK = [...REACH.map((z) => [BED(z) - 3.3, z]), ...REACH.map((z) => [BED(z) + 3.3, z]).reverse()];

function creek(kit, y) {
  const { m } = kit;
  place(m, 0, 0, 0, 0);
  const MUD = [0.4, 0.33, 0.22];
  REACH.slice(1).forEach((z1, i) => {
    const z0 = REACH[i];
    [-1, 1].forEach((k) => {
      const at = (z, out, h) => [BED(z) + k * out, h, z];
      const bank = [at(z0, 3.4, y + 0.02), at(z1, 3.4, y + 0.02), at(z1, 1.7, y - 1.5), at(z0, 1.7, y - 1.5)];
      m.stone.poly(k > 0 ? bank.reverse() : bank, MUD);
    });
  });
  surface(kit, {
    x: -57.6, z: 0, w: 10, d: 150, y: y - 1.1, down: [0.02, 0.035, 0.03], across: [0.1, 0.13, 0.2], bank: [0.02, 0.025, 0.02],
  });
  // Ferns and flag along both banks, thickest on the bends.
  const rand = mulberry(8);
  for (let i = 0; i < (kit.high ? 520 : 200); i += 1) {
    const z = -46 + rand() * 92;
    const x = BED(z) + (rand() < 0.5 ? -1 : 1) * (2.2 + rand() * 1.5);
    const [a, h] = [rand() * 6.283, 0.5 + rand() * 0.7];
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const foot = y - 0.7 + rand() * 0.3;
    const blade = [[x - s * 0.04, foot, z + c * 0.04], [x + s * 0.04, foot, z - c * 0.04], [x + c * h * 0.5, foot + h, z + s * h * 0.5]];
    const g = 0.7 + rand() * 0.6;
    m.plaster.poly(blade, [0.16 * g, 0.22 * g, 0.09 * g]);
    m.plaster.poly([...blade].reverse(), [0.16 * g, 0.22 * g, 0.09 * g]);
  }
  // A footbridge with a lamp on it, and nobody waiting underneath. Officially.
  const [bx, bz] = [BED(-12), -12];
  place(m, bx, y, bz, 0);
  for (let x = -4.6; x < 4.6; x += 0.3) m.wood.box(x, 0.1, -1.1, x + 0.27, 0.17, 1.1, 0.6 + ((Math.round(x * 10 + 60)) % 4) * 0.07, { bottom: true });
  [-1.1, 1.1].forEach((z) => {
    m.wood.box(-4.6, -0.16, z - 0.1, 4.6, 0.1, z + 0.1, 0.45, { bottom: true });
    [-4.5, -2.25, 0, 2.25, 4.5].forEach((x) => m.wood.box(x - 0.06, 0.1, z - 0.06, x + 0.06, 1.2, z + 0.06, 0.5));
    m.wood.box(-4.6, 1.16, z - 0.09, 4.6, 1.22, z + 0.09, 0.8, { bottom: true });
    m.wood.box(-4.6, 0.62, z - 0.03, 4.6, 0.74, z + 0.03, 0.6, { bottom: true });
  });
  m.dark.box(4.44, 1.2, 1.04, 4.56, 2.2, 1.16);
  m.glow.box(4.38, 2.2, 0.98, 4.62, 2.5, 1.22, [2.4, 1.7, 0.8]);
  // Two pairs of eyes, and where there are eyes there is a possum.
  [[4.6, 0.4], [-9, -0.6]].forEach(([dz, dx]) => {
    place(m, BED(bz + dz) + 2.4 + dx * 0.2, y - 0.5, bz + dz, PI / 2);
    [-0.06, 0.06].forEach((x) => m.glow.tube([[x, 0.3, 0, 0.025], [x, 0.3, 0.02, 0.01]], 6, [2.2, 1.9, 1]));
  });
}

// ------------------------------------------------------------- the car park
const wheels = (m, front, rear, wide) => [front, rear].forEach((z) => [-1, 1].forEach((k) => {
  m.dark.tube([[k * (wide - 0.24), 0.32, z, 0.32], [k * (wide + 0.02), 0.32, z, 0.32]], 11, 0.8);
  m.steel.tube([[k * wide, 0.32, z, 0.17], [k * (wide + 0.03), 0.32, z, 0.15]], 8, 0.9);
}));

// Nose towards local +z. A profile of [z, height], drawn out to both sides.
function car(m, x, y, z, yaw, tint, lit) {
  place(m, x, y, z, yaw);
  const w = 0.86;
  const body = [[-2.15, 0.34], [-2.2, 0.78], [-2.1, 0.94], [-1.2, 0.98], [0.75, 0.94], [2.05, 0.8], [2.16, 0.62], [2.12, 0.34]];
  body.slice(1).forEach(([z1, y1], i) => {
    const [z0, y0] = body[i];
    m.paint.poly([[w, y0, z0], [-w, y0, z0], [-w, y1, z1], [w, y1, z1]], tint);
  });
  [-1, 1].forEach((k) => {
    const flank = body.map(([a, b]) => [k * w, b, a]);
    m.paint.poly(k > 0 ? flank : flank.reverse(), tint.map((v) => v * 0.85));
  });
  // The cabin: glass all round, and a roof.
  const [low, top, h] = [[-1.45, 0.98], [-0.95, 0.28], 1.4];
  const ring = [[-w + 0.06, low[0]], [w - 0.06, low[0]], [w - 0.06, low[1]], [-w + 0.06, low[1]]];
  const lid = [[-w + 0.2, top[0]], [w - 0.2, top[0]], [w - 0.2, top[1]], [-w + 0.2, top[1]]];
  ring.forEach(([a, b], i) => {
    const j = (i + 1) % 4;
    m.glass.poly([[ring[j][0], 0.95, ring[j][1]], [a, 0.95, b], [lid[i][0], h, lid[i][1]], [lid[j][0], h, lid[j][1]]], 0.7);
  });
  m.paint.box(-w + 0.18, h, top[0] - 0.05, w - 0.18, h + 0.05, top[1] + 0.05, tint, { bottom: true });
  [-0.58, 0.58].forEach((u) => {
    m.glow.box(u - 0.17, 0.56, 2.08, u + 0.17, 0.72, 2.18, lit ? [5, 4.6, 3.6] : [0.5, 0.48, 0.42], { bottom: true });
    m.glow.box(u - 0.2, 0.66, -2.22, u + 0.2, 0.8, -2.14, [0.7, 0.05, 0.03], { bottom: true });
  });
  wheels(m, 1.35, -1.35, w);
}

// Backed up to the fence, with the tailgate down and somebody on it.
function pickup(m, seats, x, y, z, tint) {
  place(m, x, y, z, 0);
  m.paint.box(-0.95, 0.4, 0, 0.95, 0.62, 5, tint, { bottom: true });
  m.paint.box(-0.95, 0.62, 2.1, 0.95, 1.1, 5, tint);
  m.glass.box(-0.84, 1.1, 2.2, 0.84, 1.66, 3.7, 0.7);
  m.paint.box(-0.86, 1.66, 2.15, 0.86, 1.74, 3.75, tint, { bottom: true });
  [-0.95, 0.87].forEach((a) => m.paint.box(a, 0.62, 0.02, a + 0.08, 1.02, 2.1, tint));
  m.dark.box(-0.87, 0.62, 0, 0.87, 0.65, 2.1, 1.1);
  m.paint.box(-0.86, 0.58, -0.52, 0.86, 0.66, 0, tint.map((v) => v * 1.1), { bottom: true });
  wheels(m, 4.1, 0.95, 0.95);
  // A cooler, for sitting on and for its contents.
  m.plaster.box(-0.4, 0.65, 0.5, 0.4, 1.05, 0.95, [0.45, 0.1, 0.09]);
  m.plaster.box(-0.42, 1.05, 0.48, 0.42, 1.13, 0.97, [0.8, 0.78, 0.7]);
  [-0.5, 0.1, 0.6].forEach((u) => seats.push([x + u, y + 0.68, z - 0.34, N]));
}

const PAINTS = [[0.42, 0.1, 0.08], [0.16, 0.25, 0.32], [0.5, 0.42, 0.25], [0.24, 0.3, 0.18], [0.52, 0.5, 0.45], [0.12, 0.11, 0.12]];
function lot(m, seats, y) {
  const cars = [[-24.5, 0], [-18.5, 1], [-15.5, 0], [-6.5, 1], [2.5, 0], [8.5, 1], [17.5, 0], [23.5, 0], [29.5, 1], [38.5, 0]];
  cars.forEach(([x, lit], i) => car(m, x, y, 51 + ((i * 7) % 4) * 0.15, N + ((i * 5) % 3) * 0.03 - 0.03, PAINTS[(i * 5) % 6], lit));
  [[-11, 0], [13, 1], [34, 4]].forEach(([x, i]) => pickup(m, seats, x, y, 48.3, PAINTS[i]));
  // Two lamps over the lot, one of them thinking about it.
  [[-20, 1], [22, 0.3]].forEach(([x, on]) => {
    place(m, x, y, 57, 0);
    m.steel.tube([[0, 0, 0, 0.12], [0, 7.6, 0, 0.07]], 7, 0.5);
    m.dark.box(-0.7, 7.5, -0.18, 0.7, 7.66, 0.18, 1, { bottom: true });
    m.glow.box(-0.6, 7.44, -0.14, 0.6, 7.5, 0.14, [3.2 * on, 2 * on, 0.9 * on], { bottom: true });
  });
}

// Straw bales on top of the south bank: the cheap seats, and the best.
export const BALES = [-7, -2.4, 2.4, 7];
function bales(m, seats, y) {
  BALES.forEach((x, i) => {
    place(m, x, y, 45.1, 0);
    [-0.55, 0.55].forEach((u) => m.plaster.box(u - 0.53, 0, -0.35, u + 0.53, 0.48, 0.35, [0.6, 0.47, 0.22].map((v) => v * (0.9 + ((i + (u > 0 ? 1 : 0)) % 3) * 0.08))));
    [-0.62, 0.1, 0.7].slice(i % 2).forEach((u) => seats.push([x + u, y + 0.48, 44.95, N]));
  });
}

// ------------------------------------------------------------------ the van
function van(kit, x, y, z, yaw) {
  const { m } = kit;
  place(m, x, y, z, yaw);
  const TIN = [0.52, 0.56, 0.5];
  const ROSE = [0.5, 0.15, 0.2];
  m.paint.box(-3.6, 0.5, -1.2, 2.2, 1.12, 1.2, ROSE, { bottom: true });
  // The hatch in the side, and what is going on behind it.
  m.paint.box(-3.6, 1.12, -1.2, 2.2, 2.75, 1.1, TIN, { top: false });
  [[-3.6, -2.7], [0.9, 2.2]].forEach(([a, b]) => m.paint.box(a, 1.12, 1.08, b, 2.75, 1.2, TIN));
  m.paint.box(-2.7, 2.35, 1.08, 0.9, 2.75, 1.2, TIN, { bottom: true });
  m.glow.poly([[-2.7, 1.12, 1.11], [0.9, 1.12, 1.11], [0.9, 2.35, 1.11], [-2.7, 2.35, 1.11]], [1.3, 0.86, 0.42]);
  const cut = (pts) => m.dark.poly(pts.map(([u, v]) => [u, v, 1.13]), 0.6);
  cut([[-1.35, 1.12], [-0.55, 1.12], [-0.6, 1.5], [-0.75, 1.62], [-1.15, 1.62], [-1.3, 1.5]]); // the cook
  cut([[-1.2, 1.6], [-0.7, 1.6], [-0.62, 1.8], [-0.78, 1.98], [-1.12, 1.98], [-1.28, 1.8]]);
  [-1.24, -0.66].forEach((u) => cut([[u - 0.12, 1.92], [u + 0.12, 1.92], [u + 0.1, 2.1], [u - 0.1, 2.1]])); // who has ears
  [[-2.3, 0.3, 0.26], [-1.75, 0.2, 0.18], [0.1, 0.24, 0.3], [0.6, 0.38, 0.12]].forEach(([u, h, r]) => cut([[u - r, 1.12], [u + r, 1.12], [u + r * 0.9, 1.12 + h], [u - r * 0.9, 1.12 + h]]));
  m.dark.box(-2.7, 2.06, 1.115, -1.6, 2.09, 1.14, 0.8, { bottom: true });
  [-2.5, -2.25, -2, -1.75].forEach((u, i) => cut([[u - 0.07, 2.09], [u + 0.07, 2.09], [u + 0.05, 2.22 + (i % 2) * 0.06], [u - 0.05, 2.22 + (i % 2) * 0.06]]));
  m.steel.box(-2.8, 1.06, 1.1, 1, 1.14, 1.6, 1.1, { bottom: true });
  m.paint.poly([[-2.8, 2.4, 1.2], [1, 2.4, 1.2], [1, 2.75, 2.5], [-2.8, 2.75, 2.5]].reverse(), ROSE);
  m.paint.poly([[-2.8, 2.42, 1.2], [1, 2.42, 1.2], [1, 2.77, 2.5], [-2.8, 2.77, 2.5]], ROSE);
  m.paint.box(-3.7, 2.75, -1.28, 2.3, 2.84, 1.28, ROSE, { bottom: true });
  // The cab, with one good headlamp.
  m.paint.box(2.2, 0.5, -1.1, 3.6, 1.3, 1.1, TIN, { bottom: true });
  m.glass.poly([[3.5, 1.3, 1.05], [3.5, 1.3, -1.05], [2.7, 2.35, -1.05], [2.7, 2.35, 1.05]], 0.7);
  [1, -1].forEach((k) => {
    const pane = [[2.2, 1.3, k * 1.06], [3.5, 1.3, k * 1.06], [2.7, 2.35, k * 1.06], [2.2, 2.35, k * 1.06]];
    m.glass.poly(k > 0 ? pane : pane.reverse(), 0.7);
  });
  m.paint.box(2.2, 2.35, -1.1, 2.75, 2.42, 1.1, TIN);
  m.glow.tube([[3.6, 0.86, 0.72, 0.15], [3.64, 0.86, 0.72, 0.12]], 9, [3.6, 3.1, 2]);
  m.dark.tube([[3.6, 0.86, -0.72, 0.15], [3.64, 0.86, -0.72, 0.12]], 9, 0.7);
  [-2.4, 2.75].forEach((u) => [-1, 1].forEach((k) => {
    m.dark.tube([[u, 0.42, k * 0.9, 0.42], [u, 0.42, k * 1.22, 0.42]], 12, 0.8);
    m.steel.tube([[u, 0.42, k * 1.2, 0.2], [u, 0.42, k * 1.24, 0.18]], 8, 0.8);
  }));
  // Chimney, gas, bin.
  m.steel.tube([[-1.4, 2.8, -0.3, 0.14], [-1.4, 3.3, -0.3, 0.14], [-1.4, 3.34, -0.3, 0.24], [-1.4, 3.44, -0.3, 0.04]], 8, 0.8);
  m.steel.tube([[-3.95, 0, 0.4, 0.2], [-3.95, 0.9, 0.4, 0.2], [-3.95, 1.02, 0.4, 0.08]], 9, 0.9);
}

// Three small rooms, all of them taken.
function loos(m, y, [x, z], n) {
  place(m, x, y, z, 0);
  for (let i = 0; i < n; i += 1) {
    const u = (i - (n - 1) / 2) * 1.4;
    m.plaster.box(u - 0.64, 0, -0.65, u + 0.64, 2.2, 0.6, [0.16, 0.34, 0.36]);
    m.plaster.box(u - 0.52, 0.08, 0.6, u + 0.52, 2.06, 0.64, [0.24, 0.46, 0.46]);
    m.plaster.box(u - 0.68, 2.2, -0.69, u + 0.68, 2.36, 0.68, [0.66, 0.66, 0.6]);
    m.glow.box(u + 0.32, 1.12, 0.64, u + 0.44, 1.2, 0.66, [1.8, 0.2, 0.14]);
  }
}

export const LOOS = [-46, -42.6];

// Draws the lot, adds whoever is sitting about in it to `seats`, and says what
// has to go on the sheet of boards.
export function town(kit, world, seats) {
  const { m } = kit;
  const y = world.grade;
  creek(kit, y);
  lot(m, seats, y);
  bales(m, seats, y + 1.4);
  const truck = world.solids.find((s) => s.look === 'van');
  van(kit, truck.x, y, truck.z, truck.yaw);
  const beside = (u, v) => [truck.x + Math.cos(truck.yaw) * u + Math.sin(truck.yaw) * v, truck.z - Math.sin(truck.yaw) * u + Math.cos(truck.yaw) * v];
  loos(m, y, LOOS, 3);
  tent(m, -35, y, -41.6, 0, [0.5, 0.16, 0.2]);
  tent(m, 33, y, -41.4, 0, [0.2, 0.3, 0.36]);
  tent(m, -18.4, y, 11, 0.2, [0.55, 0.4, 0.14]);
  // Trestles under them: shirts, stickers, and the list to sign.
  [[-35, -40.6, 0], [33, -40.4, 0], [-18.4, 11.4, 0.2]].forEach(([x, z, yaw]) => {
    place(m, x, y, z, yaw);
    m.wood.box(-1.3, 0.72, -0.4, 1.3, 0.78, 0.4, 0.9, { bottom: true });
    [-1, 1].forEach((k) => m.wood.box(k * 1.05 - 0.04, 0, -0.35, k * 1.05 + 0.04, 0.72, 0.35, 0.55));
    [[-0.8, [0.5, 0.16, 0.2]], [-0.25, [0.62, 0.58, 0.48]], [0.3, [0.2, 0.3, 0.36]], [0.85, [0.6, 0.44, 0.15]]].forEach(([u, tint], i) => m.plaster.box(u - 0.2, 0.78, -0.2, u + 0.2, 0.84 + (i % 3) * 0.05, 0.2, tint));
  });
  const post = (x, z, yaw, w, top) => {
    place(m, x, y, z, yaw);
    [-1, 1].forEach((k) => m.wood.box(k * (w / 2 - 0.12) - 0.06, 0, -0.12, k * (w / 2 - 0.12) + 0.06, top, 0, 0.5));
    m.wood.box(-w / 2 - 0.05, top - 0.95, -0.02, w / 2 + 0.05, top, 0.035, 0.6, { bottom: true });
  };
  post(42.6, 34.4, -2.3, 2.6, 1.9);
  post(-31.6, 21, W, 1.3, 1.5);
  const [tx, tz] = beside(-0.9, 1.215);
  const [ax, az] = beside(-0.9, 2.52);
  const [mx, mz] = beside(1.55, 1.215);
  const out = (x, z, yaw, d) => [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d];
  const [px, pz] = out(42.6, 34.4, -2.3, 0.045);
  return [
    { at: [tx, y + 0.56, tz, truck.yaw], size: [5, 0.5], draw: words('#7d2434', [['ROADKILL CAFE', 0.8, 0.55, CREAM, HAND]]) },
    { at: [ax, y + 2.5, az, truck.yaw], size: [3.6, 0.36], draw: words('#c79b43', [['YOU KILL IT, WE GRILL IT', 0.72, 0.54, INK, HAND]]) },
    {
      at: [mx, y + 1.2, mz, truck.yaw],
      size: [1.1, 1.4],
      draw: words('#1f2422', [['MENU', 0.15, 0.12, '#c79b43', HAND], ['Flat iguana   4', 0.095, 0.33, CREAM, HAND], ['Flat turtle   5', 0.095, 0.48, CREAM, HAND], ['Flat white   3', 0.095, 0.63, CREAM, HAND], ['ask what it was', 0.075, 0.86, '#c4566d', HAND]]),
    },
    { at: [px, y + 1, pz, -2.3], size: [2.6, 0.86], draw: words('#3a2a1c', [['POSSUM CREEK SKATEPARK', 0.26, 0.32, CREAM], ['Skate at your own hiss', 0.22, 0.72, '#c79b43']]) },
    { at: [-31.65, y + 0.6, 21, W], size: [1.3, 0.86], draw: words('#e2dccb', [['JUDGES’ DECK', 0.24, 0.26, INK, PLAIN], ['Ramp at the south end.', 0.15, 0.55, INK, PLAIN], ['Mind the gap. Jump it.', 0.15, 0.78, '#8c2414', PLAIN]]) },
    { at: [-35, y + 0.2, -40.18, 0], size: [2.4, 0.5], draw: words('#efe5cf', [['T-SHIRTS, ONE CAREFUL OWNER', 0.4, 0.54, INK, HAND]]) },
    { at: [33, y + 0.2, -39.98, 0], size: [2.4, 0.5], draw: words('#efe5cf', [['LOST TEETH AND PROPERTY', 0.42, 0.54, INK, HAND]]) },
    { at: [-18.32, y + 0.2, 11.81, 0.2], size: [2.4, 0.5], draw: words('#efe5cf', [['SIGN HERE. THEN RUN.', 0.5, 0.54, INK, HAND]]) },
  ];
}
