// Everything there is to see at Depot Park: the depot and its last train, the
// sheds, the playground under the smokestack, the cavern behind the splash pad,
// the porch swings and the store that sells everything but skateboards.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial,
} from '../../vendor/three.module.min.js';
import {
  flat, flatRoof, place, windowWall,
} from '../buildings.js';
import {
  backdrop, bikeRack, boardwalk, perimeter, timber,
} from '../scenery.js';
import { mulberry } from '../textures.js';
import { banks, shallows, surface } from '../water.js';
import {
  E, N, W,
} from '../world.js';
import { drawEdges, lump, table } from './edges.js';
import {
  HAND, PLAIN, SERIF, placards, words,
} from './placards.js';

const { PI } = Math;
const LEVEL = -0.32; // water surface
export const PAD = [51.5, -13, 8]; // the splash pad
export const JETS = [[0, 0], [3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2], [2.3, 2.3], [-2.3, 2.3], [2.3, -2.3], [-2.3, -2.3], [5.6, 1.5], [-5.6, -1.5], [1.5, -5.6], [-1.5, 5.6]];

const ORANGE = [0.74, 0.32, 0.13]; // the colour it was in 1910, and is again
const UMBER = [0.36, 0.14, 0.06];
const TRIM = [0.17, 0.065, 0.04];
const RUST = [0.36, 0.13, 0.07];

// Tin in long strips from eave to ridge. `pts` runs along the eave, then back
// along the ridge.
function tin(m, pts, n) {
  const [a, b, c, d] = pts;
  const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
  m.plaster.poly(pts, [0.72, 0.75, 0.75]);
  m.wood.poly([...pts].reverse().map(([x, y, z]) => [x, y - 0.06, z]), 0.5);
  for (let i = 0; i <= n; i += 1) m.plaster.bar(mix(a, b, i / n), mix(d, c, i / n), 0.05, 0.07, [0.62, 0.64, 0.64]);
}

// Long, low and wide in the eaves, as old depots are: a hipped house for the
// passengers at one end, and the freight shed running on from it.
function depotHouse({ m, sign }, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const split = -hw + 11.5;
  place(m, s.x, 0, s.z, 0);
  m.plaster.box(-hw, 0, -hd, hw, 1.9, hd, UMBER, { top: false });
  // Weatherboards.
  for (let i = 0; i < 13; i += 1) m.plaster.box(-hw + 0.02, 1.9 + i * 0.22, -hd + 0.02, hw - 0.02, 1.9 + i * 0.22 + 0.21, hd - 0.02 - (i % 2) * 0.012, ORANGE.map((v) => v * (0.9 + ((i * 7) % 5) * 0.04)), { top: false });
  m.paint.box(-hw - 0.03, 1.84, -hd - 0.03, hw + 0.03, 1.94, hd + 0.03, TRIM);
  [[0, hd], [Math.PI, hd]].forEach(([yaw, out]) => {
    place(m, s.x, 0, s.z, yaw);
    const flip = yaw ? -1 : 1;
    // Tall sashes for the passengers.
    [1.6, 4, 7.5, 9.9].forEach((u) => {
      const x = flip * (-hw + u);
      m.paint.box(x - 0.68, 1.5, out, x + 0.68, 4, out + 0.08, TRIM, { bottom: true });
      flat(m.glass, x - 0.52, 1.64, x + 0.52, 3.86, out + 0.09);
      m.paint.box(x - 0.04, 1.64, out + 0.09, x + 0.04, 3.86, out + 0.11, TRIM);
      [2.4, 3.15].forEach((y) => m.paint.box(x - 0.52, y, out + 0.09, x + 0.52, y + 0.06, out + 0.11, TRIM));
    });
    // A panelled door between them, and wide ones down the freight shed, one
    // of them rolled open.
    const door = flip * (-hw + 5.75);
    m.paint.box(door - 0.75, 1, out, door + 0.75, 3.7, out + 0.09, TRIM);
    flat(m.glass, door - 0.5, 2.5, door + 0.5, 3.5, out + 0.1, 0.8);
    [14.2, 19, 23.8, 28].forEach((u, i) => {
      const x = flip * (-hw + u);
      m.paint.box(x - 1.45, 1, out, x + 1.45, 4, out + 0.06, UMBER);
      flat(m.dark, x - 1.3, 1, x + 1.3, 3.85, out + 0.07, 0.7);
      if (i !== 1) for (let k = 0; k < 6; k += 1) m.paint.box(x - 1.3 + k * 0.435, 1.02, out + 0.07, x - 0.88 + k * 0.435, 3.85, out + 0.11, TRIM.map((v) => v * (1.1 + (k % 3) * 0.16)));
      if (i !== 1) m.paint.bar([x - 1.2, 1.2, out + 0.13], [x + 1.2, 3.7, out + 0.13], 0.12, 0.05, TRIM);
    });
    // Curved brackets holding up the eaves.
    for (let i = 0; i <= 10; i += 1) {
      const x = -hw + 0.2 + ((s.w - 0.4) * i) / 10;
      m.wood.bar([x, 3.1, out], [x, 3.9, out + 0.8], 0.13, 0.16, UMBER);
      m.wood.bar([x, 3.9, out + 0.8], [x, 4.5, out + 2.1], 0.13, 0.16, UMBER);
      m.wood.bar([x, 4.55, out], [x, 4.55, out + 2.5], 0.13, 0.14, UMBER);
    }
  });
  place(m, s.x, 0, s.z, 0);
  const over = 2.6;
  const [e, f] = [4.62, 4.5];
  // The shed: one long gable of tin.
  const ridge = f + 2.7;
  tin(m, [[split, f, hd + over], [hw + 1.4, f, hd + over], [hw + 1.4, ridge, 0], [split, ridge, 0]], 24);
  tin(m, [[hw + 1.4, f, -hd - over], [split, f, -hd - over], [split, ridge, 0], [hw + 1.4, ridge, 0]], 24);
  m.plaster.poly([[hw - 0.02, f - 0.2, hd], [hw - 0.02, f - 0.2, -hd], [hw - 0.02, f + 1.8, -hd * 0.33], [hw - 0.02, f + 1.8, hd * 0.33]], ORANGE);
  // The house: four slopes up to a short ridge.
  const [x0, x1] = [-hw - over, split + over * 0.6];
  const [c0, c1] = [(x0 + x1) / 2 - 1.1, (x0 + x1) / 2 + 1.1];
  const peak = e + 5.4;
  const z = hd + over;
  tin(m, [[x0, e, z], [x1, e, z], [c1, peak, 0], [c0, peak, 0]], 14);
  tin(m, [[x1, e, -z], [x0, e, -z], [c0, peak, 0], [c1, peak, 0]], 14);
  tin(m, [[x1, e, z], [x1, e, -z], [c1, peak, -0.05], [c1, peak, 0.05]], 14);
  tin(m, [[x0, e, -z], [x0, e, z], [c0, peak, 0.05], [c0, peak, -0.05]], 14);
  // Fascia boards, a finial, chimneys and vents.
  m.paint.box(x0, e - 0.2, z - 0.05, x1, e + 0.02, z + 0.04, UMBER, { bottom: true });
  m.paint.box(split, f - 0.2, z - 0.05, hw + 1.4, f + 0.02, z + 0.04, UMBER, { bottom: true });
  m.paint.box(x0 - 0.04, e - 0.2, -z, x0 + 0.05, e + 0.02, z, UMBER, { bottom: true });
  m.brick.box(c1 + 0.8, peak - 2, -1.6, c1 + 1.5, peak + 0.6, -0.9);
  m.steel.tube([[c0, peak - 0.2, 0, 0.28], [c0, peak + 0.5, 0, 0.2], [c0, peak + 0.6, 0, 0.34], [c0, peak + 0.85, 0, 0.03]], 8, 0.7);
  [3, 9.5].forEach((x) => m.steel.tube([[x, ridge - 0.2, 0, 0.24], [x, ridge + 0.5, 0, 0.24], [x, ridge + 0.55, 0, 0.36], [x, ridge + 0.8, 0, 0.05]], 8, 0.7));
  place(m, s.x + 4, 0, s.z + hd + over, 0);
  m.wood.box(-4.6, 4.52, 0.02, 4.6, 5.3, 0.12, [0.16, 0.08, 0.05], { bottom: true });
  sign('GAINESVILLE', 0, 4.91, 0.14, 8, 0.62, '#e6dac0', { font: '800 92px Rockwell, Georgia, serif' });
}

// A red and white lattice mast on the skyline, stayed by nothing visible.
function mast(m, x, z, h) {
  place(m, x, 0, z, 0.4);
  const at = (y, k) => {
    const r = 1.5 * (1 - (y / h) * 0.75);
    return [Math.cos(k * 2.094) * r, y, Math.sin(k * 2.094) * r];
  };
  const step = h / 14;
  for (let i = 0; i < 14; i += 1) {
    const tint = Math.floor(i / 2) % 2 ? [0.7, 0.68, 0.62] : [0.5, 0.1, 0.05];
    for (let k = 0; k < 3; k += 1) {
      m.paint.bar(at(i * step, k), at((i + 1) * step, k), 0.13, 0.13, tint);
      m.paint.bar(at(i * step, k), at((i + 1) * step, k + 1), 0.07, 0.07, tint);
    }
  }
}

// A boxcar and a caboose, weathered the same red.
function car(m, sign, s, first) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  place(m, s.x, 0, s.z, s.yaw);
  const tint = first ? RUST : [0.4, 0.2, 0.06];
  m.dark.box(-hw + 0.3, 0.5, -hd, hw - 0.3, 0.8, hd, 1.4, { bottom: true });
  m.paint.box(-hw + 0.08, 0.8, -hd + 0.1, hw - 0.08, s.top - 0.12, hd - 0.1, tint, { top: false, foot: 0.7 });
  m.steel.box(-hw, s.top - 0.12, -hd, hw, s.top, hd, [0.5, 0.44, 0.38], { bottom: true });
  for (let z = -hd + 0.4; z < hd; z += 0.62) [-1, 1].forEach((k) => m.paint.box(k * (hw - 0.05) - 0.03, 0.8, z - 0.04, k * (hw - 0.05) + 0.03, s.top - 0.12, z + 0.04, tint.map((v) => v * 0.7)));
  [-1, 1].forEach((k) => {
    m.paint.box(k * (hw - 0.02) - 0.04, 0.85, -1.2, k * (hw - 0.02) + 0.04, s.top - 0.25, 1.2, tint.map((v) => v * 0.82));
    [-hd + 1.2, hd - 1.2].forEach((z) => [-0.5, 0.5].forEach((o) => m.dark.tube([[k * (hw - 0.75), 0.46, z + o, 0.44], [k * (hw - 0.55), 0.46, z + o, 0.44]], 14, 1.7)));
  });
  [1, -1].forEach((k) => {
    place(m, s.x + Math.cos(s.yaw) * k * (hw + 0.03), 0, s.z - Math.sin(s.yaw) * k * (hw + 0.03), s.yaw + k * (Math.PI / 2));
    sign(first ? 'ATLANTIC COAST' : 'CABOOSE', 0, s.top - 0.75, 0.02, s.d * 0.6, 0.42, '#cbbd9d', { font: '700 92px Rockwell, Georgia, serif' });
  });
}

// Tilted planks up to the first car.
function gangplank(m, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  place(m, s.x, 0, s.z, s.yaw);
  for (let i = 0; i < 6; i += 1) {
    const x = -hw + (s.w * i) / 6;
    m.wood.poly([[x + s.w / 6 - 0.02, 0, -hd], [x + 0.02, 0, -hd], [x + 0.02, s.top, hd], [x + s.w / 6 - 0.02, s.top, hd]], 0.72 + (i % 3) * 0.12);
  }
  [-1, 1].forEach((k) => {
    m.wood.bar([k * (hw - 0.08), -0.1, -hd], [k * (hw - 0.08), s.top - 0.1, hd], 0.14, 0.2, 0.5);
    for (let t = 0.3; t < 1; t += 0.23) m.wood.box(k * (hw - 0.14) - 0.08, 0, -hd + s.d * t - 0.08, k * (hw - 0.14) + 0.08, s.top * t - 0.1, -hd + s.d * t + 0.08, 0.5);
  });
}

function playground(kit, world) {
  const { m } = kit;
  const at = (look) => world.solids.find((s) => s.look === look);
  // The smokestack climber: rings, rungs and a net.
  const stack = at('stack');
  place(m, stack.x, 0, stack.z, 0);
  m.brick.tube([[0, 0, 0, 1.3], [0, 7, 0, 1.12], [0, 13.4, 0, 0.96]], 20, 0.95, { cap: false });
  [0.3, 5, 10, 13.1].forEach((y) => m.concrete.tube([[0, y, 0, 1.36 - y * 0.022], [0, y + 0.4, 0, 1.36 - y * 0.022]], 20, 0.7));
  m.brick.tube([[0, 13.4, 0, 1.1], [0, 14.6, 0, 1.24], [0, 14.7, 0, 0.9]], 20, 0.8);
  m.dark.tube([[0, 14.68, 0, 0.88], [0, 14.71, 0, 0.88]], 18, 0.3);
  for (let y = 0.8; y < 9; y += 0.45) m.steel.bar([-0.35, y, 1.42 - y * 0.02], [0.35, y, 1.42 - y * 0.02], 0.05, 0.05, 0.6);
  // The castle, with a slide down the front.
  const castle = at('castle');
  place(m, castle.x, 0, castle.z, 0);
  const LOGS = [0.42, 0.27, 0.15];
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    m.wood.box(i * 2.3 - 0.2, 0, j * 2.3 - 0.2, i * 2.3 + 0.2, 4.4, j * 2.3 + 0.2, LOGS);
    m.paint.tube([[i * 2.3, 4.4, j * 2.3, 0.55], [i * 2.3, 5.7, j * 2.3, 0.02]], 8, [0.42, 0.14, 0.09]);
  });
  m.wood.box(-2.5, 2.2, -2.5, 2.5, 2.4, 2.5, 0.8, { bottom: true });
  [[-2.5, -2.5, 2.5, -2.4], [-2.5, -2.5, -2.4, 2.5], [2.4, -2.5, 2.5, 2.5]].forEach(([a, b, c, d]) => m.wood.box(a, 0.2, b, c, 3.3, d, LOGS));
  [-2, 2].forEach((x) => m.wood.box(x - 0.5, 0.2, 2.4, x + 0.5, 3.3, 2.5, LOGS));
  const slide = at('slide');
  place(m, slide.x, 0, slide.z, slide.yaw);
  const hd = slide.d / 2;
  m.steel.poly([[1.35, 0, -hd], [-1.35, 0, -hd], [-1.35, slide.top, hd], [1.35, slide.top, hd]], 0.9);
  [-1, 1].forEach((k) => m.paint.bar([k * 1.42, 0.12, -hd], [k * 1.42, slide.top + 0.12, hd], 0.16, 0.42, [0.55, 0.36, 0.1]));
  // The little train.
  const engine = at('engine');
  place(m, engine.x, 0, engine.z, 0);
  const SKY = [0.07, 0.2, 0.36];
  m.paint.box(-1, 0.45, -3.1, 1, 0.75, 3.1, RUST, { bottom: true });
  m.paint.tube([[0, 1.05, -2.9, 0.62], [0, 1.05, 0.7, 0.62]], 16, SKY);
  m.paint.box(-0.95, 0.75, 0.7, 0.95, 2.6, 2.9, SKY, { bottom: true });
  m.paint.box(-1.15, 2.6, 0.5, 1.15, 2.75, 3.1, RUST, { bottom: true });
  [-0.97, 0.97].forEach((x) => m.dark.box(x - 0.01, 1.6, 1.1, x + 0.01, 2.35, 2.5, 0.8));
  m.dark.tube([[0, 1.6, -2.3, 0.18], [0, 2.3, -2.3, 0.2], [0, 2.45, -2.3, 0.32]], 12, 1.5);
  m.paint.tube([[0, 1.6, -1, 0.24], [0, 1.95, -1, 0.05]], 12, [0.6, 0.42, 0.12]);
  [-2.3, -1.1, 0.1, 1.9].forEach((z, i) => [-1, 1].forEach((k) => m.dark.tube([[k * 0.98, 0.45, z, i === 3 ? 0.45 : 0.36], [k * 1.1, 0.45, z, i === 3 ? 0.45 : 0.36]], 14, 1.8)));
  // Its flatcar is full of sand, and the sand is full of small shovels.
  const box = at('sandbox');
  place(m, box.x, 0, box.z, 0);
  const [w, l] = [box.w / 2, box.d / 2];
  [[-w, -l, w, -l + 0.16], [-w, l - 0.16, w, l], [-w, -l, -w + 0.16, l], [w - 0.16, -l, w, l]].forEach(([x0, z0, x1, z1]) => m.wood.box(x0, 0.24, z0, x1, box.top, z1, LOGS, { bottom: true }));
  m.concrete.poly([[-w + 0.1, 0.52, l - 0.1], [w - 0.1, 0.52, l - 0.1], [w - 0.1, 0.52, -l + 0.1], [-w + 0.1, 0.52, -l + 0.1]], [1.1, 0.98, 0.74]);
  lump(m.concrete, -0.3, 0.5, 0.5, 0.66, 3, [1.1, 0.98, 0.74], 0.4);
  m.paint.bar([0.4, 0.5, -0.7], [0.55, 0.98, -0.8], 0.04, 0.04, [0.6, 0.42, 0.12]);
  [-1.4, 1.4].forEach((z) => [-1, 1].forEach((k) => m.dark.tube([[k * (w - 0.2), 0.28, z, 0.28], [k * (w - 0.06), 0.28, z, 0.28]], 12, 1.8)));
}

// White, curved, and sure of itself.
function cade({ m, sign }, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const WHITE = [0.8, 0.78, 0.72];
  place(m, s.x, 0, s.z, 0);
  // The front stands proud of the rest, so that its windows can be let into it.
  const front = hd - 1.2;
  m.plaster.box(-hw, 0, -hd, hw, s.top, front - 0.3, WHITE, { foot: 0.8 });
  [[-hw, 0, -hw + 5, s.top], [hw - 9, 0, hw, s.top], [-hw + 5, 8.2, hw - 9, s.top]].forEach(([x0, y0, x1, y1]) => m.plaster.box(x0, y0, front - 0.3, x1, y1, front, WHITE));
  m.brickPale.box(-hw - 0.06, 0, -hd, hw + 0.06, 0.9, front + 0.06, 1, { foot: 0.75 });
  for (let x = -hw + 0.1; x < hw; x += 3.38) m.dark.box(x - 0.015, 0.9, front, x + 0.015, s.top, front + 0.012, 3);
  place(m, s.x, 0, s.z + front, 0);
  windowWall(m, {
    x0: -hw + 5, x1: hw - 9, y0: 0.9, y1: 8.2, cols: 6, rows: 2, w: 2.5, h: 2.6, sill: 0.5, wall: 'plaster', lintel: false,
  });
  // The way in, lit by whatever they are working on.
  m.dark.box(-2.4, 0.8, 0.02, 2.4, 4, 0.14, 0.9);
  [-1.7, -0.57, 0.57, 1.7].forEach((x) => {
    flat(m.glow, x - 0.5, 0.92, x + 0.5, 3.2, 0.15, [0.5, 0.42, 0.3]);
    m.steel.box(x - 0.03 + (x < 0 ? 0.4 : -0.4), 1.7, 0.15, x + 0.03 + (x < 0 ? 0.4 : -0.4), 2.4, 0.22, 1);
  });
  m.paint.box(-2.8, 3.95, 0, 2.8, 4.15, 1.3, [0.5, 0.2, 0.08], { bottom: true });
  place(m, s.x, 0, s.z, 0);
  // A sail of panels sweeping up over the entrance.
  for (let i = 0; i < 16; i += 1) {
    const at = (k) => {
      const t = k / 16;
      return [-hw - 1 + t * (s.w + 2), hd + 1.4 * Math.sin(t * Math.PI) - 0.4, 5 + 6.2 * t ** 1.7];
    };
    const [xa, za, ya] = at(i);
    const [xb, zb, yb] = at(i + 1);
    const tone = WHITE.map((v) => v * (0.92 + (i % 3) * 0.05));
    m.plaster.poly([[xa, ya, za], [xb, yb, zb], [xb, yb + 1.5, zb - 0.3], [xa, ya + 1.5, za - 0.3]], tone);
    m.plaster.poly([[xa, ya, -hd], [xb, yb, -hd], [xb, yb, zb], [xa, ya, za]], tone.map((v) => v * 0.6));
    m.plaster.poly([[xa, ya + 1.5, za - 0.3], [xb, yb + 1.5, zb - 0.3], [xb, yb + 1.5, -hd], [xa, ya + 1.5, -hd]], tone);
  }
  // The atrium: a wall of glass leaning out.
  m.glass.poly([[hw - 9, 0.2, hd - 1], [hw, 0.2, hd - 1], [hw, 9.6, hd + 0.8], [hw - 9, 9.6, hd + 0.8]], 0.9);
  for (let i = 0; i <= 6; i += 1) m.steel.bar([hw - 9 + i * 1.5, 0.2, hd - 0.95], [hw - 9 + i * 1.5, 9.6, hd + 0.85], 0.07, 0.07, 0.8);
  for (let i = 1; i < 5; i += 1) m.steel.bar([hw - 9, i * 1.95, hd - 0.98 + i * 0.37], [hw, i * 1.95, hd - 0.98 + i * 0.37], 0.06, 0.06, 0.8);
  place(m, s.x - 5, 0, s.z + hd - 1.2, 0);
  sign('CADE MUSEUM', 0, 8.75, 0.1, 12, 0.95, '#4d6674', { font: '800 92px "Arial Black", Impact, sans-serif' });
}

// Water jumping out of the ground, over and over.
function fountains(kit) {
  const per = kit.high ? 90 : 40;
  const place3 = [];
  const seed = [];
  const rand = mulberry(23);
  JETS.forEach(([x, z], j) => {
    for (let i = 0; i < per; i += 1) {
      place3.push(PAD[0] + x, 0, PAD[1] + z);
      seed.push(rand(), rand() * 6.28, j * 0.37, 0.6 + rand() * 0.4);
    }
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(place3), 3));
  g.setAttribute('seed', new BufferAttribute(new Float32Array(seed), 4));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { time: { value: 0 }, size: { value: 1 } },
    vertexShader: `attribute vec4 seed;
      uniform float time;
      uniform float size;
      varying float fade;
      void main() {
        float t = fract(time * 0.72 + seed.x);
        // Every jet rests now and then.
        float on = smoothstep(-0.2, 0.25, sin((time - t * 1.39) * 0.9 + seed.z * 9.0) + 0.45);
        float up = (2.6 + 1.6 * sin(seed.z * 5.0)) * seed.w;
        vec3 p = position;
        p.y = 4.0 * up * t * (1.0 - t) * on;
        p.xz += vec2(cos(seed.y), sin(seed.y)) * t * t * 0.5 * on;
        fade = on * (1.0 - t * 0.6) * step(0.02, p.y);
        vec4 eye = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = size * (0.09 + 0.05 * seed.w) / -eye.z;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `varying float fade;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        gl_FragColor = vec4(vec3(0.5, 0.6, 0.6), fade * (1.0 - d) * 0.7);
      }`,
  });
  const points = new Points(g, material);
  points.frustumCulled = false;
  kit.scene.add(points);
  kit.tick((time) => {
    material.uniforms.time.value = time;
    material.uniforms.size.value = kit.scene.userData.pixels || 900;
  });
}

// --------------------------------------------------------------- tin sheds

// Corrugated sheet facing +z.
function corrugated(b, x0, x1, y0, y1, z, tint, step = 0.32) {
  const n = Math.round((x1 - x0) / step) * 2;
  const at = (i) => [x0 + ((x1 - x0) * i) / n, z + (i % 2) * 0.05];
  for (let i = 0; i < n; i += 1) {
    const [[xa, za], [xb, zb]] = [at(i), at(i + 1)];
    b.poly([[xa, y0, za], [xb, y0, zb], [xb, y1, zb], [xa, y1, za]], tint.map((v) => v * (i % 2 ? 0.86 : 1)));
  }
}

const SIDES = [[0, 0, 1], [PI / 2, 1, 0], [PI, 0, -1], [-PI / 2, -1, 0]];

// A tin box under a shallow gable whose ridge runs along x, with rust creeping
// up from the ground.
function tinShed(m, s, tint, rise = 1.5) {
  const [hw, hd] = [s.w / 2, s.d / 2];
  SIDES.forEach(([yaw, i, j]) => {
    place(m, s.x + i * (hw - 0.05), 0, s.z + j * (hd - 0.05), yaw);
    const half = i ? hd : hw;
    m.brickOld.box(-half, 0, -0.1, half, 0.5, 0.07, 0.8, { foot: 0.6 });
    corrugated(m.plaster, -half, half, 0.5, 1.15, 0, tint.map((v, c) => v * [0.86, 0.66, 0.54][c]));
    corrugated(m.plaster, -half, half, 1.15, s.top, 0, tint);
    if (i) m.plaster.poly([[-half, s.top, 0.03], [half, s.top, 0.03], [0, s.top + rise, 0.03]], tint.map((v) => v * 0.9));
    m.steel.box(-half - 0.06, 0.5, -0.08, -half + 0.08, s.top, 0.08, 0.6);
  });
  place(m, s.x, 0, s.z, 0);
  const [x, z, y] = [hw + 0.5, hd + 0.7, s.top - 0.1];
  tin(m, [[-x, y, z], [x, y, z], [x, s.top + rise, 0], [-x, s.top + rise, 0]], 12);
  tin(m, [[x, y, -z], [-x, y, -z], [-x, s.top + rise, 0], [x, s.top + rise, 0]], 12);
  m.plaster.bar([-x, s.top + rise + 0.02, 0], [x, s.top + rise + 0.02, 0], 0.4, 0.06, [0.6, 0.62, 0.62]);
}

// A roll-up door in a steel frame, open by `gap`.
function rollDoor(m, x, y, w, h, tint, gap = 0) {
  m.steel.box(x - w / 2 - 0.14, y, 0.04, x + w / 2 + 0.14, y + h + 0.3, 0.12, 0.55);
  flat(m.dark, x - w / 2, y, x + w / 2, y + h, 0.13, 0.4);
  for (let v = y + gap; v < y + h - 0.02; v += 0.24) {
    m.paint.poly([[x - w / 2, v, 0.19], [x + w / 2, v, 0.19], [x + w / 2, v + 0.23, 0.14], [x - w / 2, v + 0.23, 0.14]], tint);
  }
  m.steel.tube([[x - w / 2 - 0.1, y + h + 0.16, 0.2, 0.2], [x + w / 2 + 0.1, y + h + 0.16, 0.2, 0.2]], 8, 0.7);
}

// Bulkhead lamp in a cage, over a door.
function lamp(m, x, y, z = 0.1) {
  m.dark.box(x - 0.09, y - 0.05, z, x + 0.09, y + 0.22, z + 0.1, 1);
  m.glow.tube([[x, y + 0.02, z + 0.16, 0.07], [x, y + 0.16, z + 0.16, 0.08]], 7, [1.9, 1.35, 0.7]);
}

function freightShed(m, s) {
  tinShed(m, s, [0.5, 0.53, 0.5]);
  place(m, s.x, 0, s.z + s.d / 2, 0);
  rollDoor(m, -3.4, 0.7, 2.7, 2.7, [0.32, 0.12, 0.07], 0.9);
  lamp(m, -3.4, 3.95);
  // Whatever is in there has not been asked for in a while.
  m.wood.box(-4.4, 0.7, -0.9, -3.4, 1.4, 0, 0.6);
}

// Concrete with a timber edge, and old tyres where the trucks used to back up.
function loadingDock(m, s) {
  const [hw, hd] = [s.w / 2, s.d / 2];
  place(m, s.x, 0, s.z, 0);
  m.concrete.box(-hw, 0, -hd, hw, s.top - 0.12, hd - 0.04, 0.85, { foot: 0.7 });
  m.concrete.poly([[-hw, s.top, hd - 0.2], [hw, s.top, hd - 0.2], [hw, s.top, -hd], [-hw, s.top, -hd]], 1);
  m.wood.box(-hw, s.top - 0.24, hd - 0.2, hw, s.top + 0.004, hd, 0.62, { bottom: true });
  [-1, 1].forEach((k) => m.steel.box(k * hw - 0.02, 0, -hd, k * hw + 0.02, s.top, hd, 0.7));
  [-3.9, -2.9].forEach((x) => {
    const ring = Array.from({ length: 11 }, (_, k) => [x + Math.cos(k * 0.6283) * 0.24, 0.32 + Math.sin(k * 0.6283) * 0.24, hd + 0.05, 0.075]);
    m.dark.tube(ring, 6, 0.9, { cap: false });
  });
}

function store(m, s) {
  tinShed(m, s, [0.62, 0.6, 0.5], 1.9);
  // The front: weatherboards, a screen door between two windows, always open.
  place(m, s.x - s.w / 2, 0, s.z, -PI / 2);
  const hw = s.d / 2;
  const GREEN = [0.1, 0.17, 0.12];
  for (let y = 0.5; y < 4.2; y += 0.24) m.plaster.box(-hw + 0.1, y, 0, hw - 0.1, y + 0.23, 0.1 - (Math.round(y / 0.24) % 2) * 0.012, [0.62 - (y * 7 % 1) * 0.04, 0.57, 0.44]);
  [-2.6, 2.6].forEach((x) => {
    m.paint.box(x - 1.05, 1.25, 0.1, x + 1.05, 2.95, 0.16, GREEN, { bottom: true });
    flat(m.glow, x - 0.92, 1.38, x + 0.92, 2.82, 0.17, [0.62, 0.42, 0.2]);
    [-0.31, 0.31].forEach((u) => m.paint.box(x + u - 0.03, 1.38, 0.17, x + u + 0.03, 2.82, 0.19, GREEN));
    // Tins on a shelf, against the light.
    for (let k = 0; k < 7; k += 1) m.dark.box(x - 0.8 + k * 0.24, 1.38, 0.172, x - 0.64 + k * 0.24, 1.56 + ((k * 3) % 4) * 0.07, 0.18, [1.6, 1.1, 0.8]);
  });
  m.paint.box(-0.75, 0.5, 0.1, 0.75, 2.85, 0.17, GREEN);
  flat(m.dark, -0.58, 0.62, 0.58, 2.7, 0.18, 1);
  m.paint.box(-0.58, 1.5, 0.18, 0.58, 1.62, 0.2, GREEN);
}

function storePorch(m, s) {
  const [hw, hd] = [s.w / 2, s.d / 2];
  place(m, s.x, 0, s.z, 0);
  for (let z = -hd, i = 0; z < hd - 0.02; z += 0.3, i += 1) m.wood.box(-hw, s.top - 0.07, z, hw, s.top, Math.min(hd, z + 0.28), 0.62 + ((i * 3) % 5) * 0.05);
  m.brickOld.box(-hw + 0.08, 0, -hd + 0.05, hw, s.top - 0.07, hd - 0.05, 0.8, { top: false, foot: 0.7 });
  // A tin awning on three posts, and lamps along it.
  [-4.3, 0, 4.3].forEach((z) => {
    m.wood.box(-hw + 0.22, s.top, z - 0.08, -hw + 0.38, 3.05, z + 0.08, 0.7);
    m.wood.bar([-hw + 0.3, 2.5, z], [-hw + 0.9, 3.2, z], 0.08, 0.08, 0.6);
  });
  m.wood.box(-hw + 0.2, 2.95, -hd, -hw + 0.4, 3.12, hd, 0.6, { bottom: true });
  tin(m, [[-hw - 0.2, 3.05, -hd - 0.3], [-hw - 0.2, 3.05, hd + 0.3], [hw, 3.7, hd + 0.3], [hw, 3.7, -hd - 0.3]], 12);
  for (let i = 0; i < 9; i += 1) {
    const z = -4 + i;
    m.glow.tube([[-hw + 0.3, 2.78 - (i % 2) * 0.06, z, 0.05], [-hw + 0.3, 2.88 - (i % 2) * 0.06, z, 0.04]], 6, [2.2, 1.5, 0.7]);
  }
  // An ice chest, and two chairs that rock when nobody is looking.
  m.paint.box(hw - 0.72, s.top, -4.2, hw - 0.05, s.top + 0.95, -2.9, [0.5, 0.52, 0.5]);
  m.paint.box(hw - 0.75, s.top + 0.95, -4.24, hw - 0.02, s.top + 1.02, -2.86, [0.4, 0.09, 0.06]);
  [1.5, 3.4].forEach((z) => {
    m.wood.box(hw - 0.95, s.top + 0.4, z - 0.3, hw - 0.4, s.top + 0.46, z + 0.3, 0.8, { bottom: true });
    [-0.28, 0.28].forEach((u) => {
      m.wood.bar([hw - 1.15, s.top + 0.03, z + u], [hw - 0.15, s.top + 0.06, z + u], 0.05, 0.05, 0.5);
      m.wood.bar([hw - 0.42, s.top + 0.05, z + u], [hw - 0.26, s.top + 1.15, z + u], 0.05, 0.05, 0.7);
      m.wood.bar([hw - 0.92, s.top + 0.05, z + u], [hw - 0.92, s.top + 0.66, z + u], 0.05, 0.05, 0.7);
      m.wood.bar([hw - 0.95, s.top + 0.66, z + u], [hw - 0.34, s.top + 0.66, z + u], 0.06, 0.04, 0.8);
    });
    for (let y = 0.56; y < 1.1; y += 0.14) m.wood.bar([hw - 0.4 + y * 0.12, s.top + y, z - 0.28], [hw - 0.4 + y * 0.12, s.top + y, z + 0.28], 0.03, 0.08, 0.85);
  });
}

// ------------------------------------------------------------ at the station

function platform(m, s) {
  const [hw, hd] = [s.w / 2, s.d / 2];
  place(m, s.x, 0, s.z, 0);
  for (let x = -hw, i = 0; x < hw - 0.02; x += 0.3, i += 1) m.wood.box(x, s.top - 0.08, -hd, Math.min(hw, x + 0.28), s.top, hd - 0.5, 0.6 + ((i * 5) % 7) * 0.04);
  // The lip is stone, worn round by a hundred years of trunks and one of boards.
  m.stone.box(-hw, s.top - 0.2, hd - 0.5, hw, s.top + 0.004, hd, [0.86, 0.82, 0.72], { bottom: true });
  m.brickOld.box(-hw + 0.06, 0, -hd, hw - 0.06, s.top - 0.2, hd - 0.12, 0.85, { top: false, foot: 0.65 });
  for (let x = -hw + 2; x < hw; x += 4.3) m.dark.box(x - 0.35, 0.28, hd - 0.125, x + 0.35, 0.56, hd - 0.1, 0.5);
  // A baggage cart with three trunks and a hatbox on it.
  place(m, -24.4, s.top, -43.7, 0);
  m.wood.box(-1.2, 0.42, -0.55, 1.2, 0.52, 0.55, 0.6, { bottom: true });
  [-0.8, 0.8].forEach((x) => [-0.5, 0.5].forEach((z) => {
    m.dark.tube([[x, 0.28, z - 0.05, 0.28], [x, 0.28, z + 0.05, 0.28]], 12, 1.4);
    m.paint.tube([[x, 0.28, z - 0.06, 0.1], [x, 0.28, z + 0.06, 0.1]], 8, RUST);
  }));
  [[-1.1, 0.52, -0.4, -0.1, 0.95, 0.4, [0.26, 0.14, 0.07]], [0, 0.52, -0.42, 1.1, 0.88, 0.42, [0.13, 0.18, 0.16]], [-0.9, 0.95, -0.3, 0, 1.24, 0.3, [0.36, 0.26, 0.14]]].forEach(([x0, y0, z0, x1, y1, z1, c]) => {
    m.paint.box(x0, y0, z0, x1, y1, z1, c);
    [0.2, 0.8].forEach((t) => m.dark.box(x0 + (x1 - x0) * t - 0.03, y0, z0 - 0.01, x0 + (x1 - x0) * t + 0.03, y1 + 0.01, z1 + 0.01, 1.4));
  });
  m.paint.tube([[0.55, 0.88, 0, 0.24], [0.55, 1.14, 0, 0.24]], 14, [0.42, 0.2, 0.16]);
  // Milk churns by the freight doors.
  [[-19.2, -44], [-18.6, -43.9], [-18.9, -43.4]].forEach(([x, z]) => {
    place(m, x, s.top, z, 0);
    m.steel.tube([[0, 0, 0, 0.18], [0, 0.46, 0, 0.18], [0, 0.6, 0, 0.1], [0, 0.72, 0, 0.12]], 10, 0.75);
  });
  // Lamps under the eaves.
  [-43, -37.4, -31.4, -25.4, -19.4].forEach((x) => {
    place(m, x, 0, -42.2, 0);
    m.dark.bar([0, 4.5, 0], [0, 4, 0], 0.03, 0.03, 1);
    m.paint.tube([[0, 4.06, 0, 0.05], [0, 3.86, 0, 0.3]], 10, [0.1, 0.17, 0.12], { cap: false });
    m.glow.tube([[0, 3.92, 0, 0.1], [0, 3.8, 0, 0.11], [0, 3.74, 0, 0.04]], 8, [2.3, 1.6, 0.8]);
  });
}

// Two rails bent up into a beam. The train has stopped arguing with it.
function buffer(m, s) {
  place(m, s.x, 0, s.z, 0);
  [-0.72, 0.72].forEach((z) => {
    m.steel.bar([-1.9, 0.04, z], [-0.1, 0.72, z], 0.1, 0.14, 0.5);
    m.steel.bar([1.2, 0, z], [0.1, 0.72, z], 0.1, 0.14, 0.5);
  });
  for (let i = 0; i < 7; i += 1) m.paint.box(-0.18, 0.52, -1.4 + i * 0.4, 0.18, s.top - 0.03, -1 + i * 0.4, i % 2 ? [0.62, 0.56, 0.45] : [0.5, 0.1, 0.05], { bottom: true });
  m.steel.tube([[0, s.top - 0.04, -1.4, 0.05], [0, s.top - 0.04, 1.4, 0.05]], 7, 0.9);
}

// Sleepers waiting for a track to lie under.
function sleepers(m, s) {
  const [hw, h] = [s.w / 2, s.top / 2];
  place(m, s.x, 0, s.z, s.yaw);
  [0, 1].forEach((row) => [-1, 0, 1].forEach((k) => {
    const off = ((row * 3 + k * 5) % 4) * 0.05;
    m.wood.box(-hw + off, row * h + 0.01, k * 0.33 - 0.15, hw - 0.1 + off, (row + 1) * h, k * 0.33 + 0.15, 0.36 + ((row * 2 + k + 1) % 4) * 0.05);
  }));
}

// The rails: under the train as far as the buffers, and then on in the paving,
// for anybody who likes to know where a line went.
function track(m) {
  place(m, 0, 0, -33.4, 0);
  [-0.75, 0.75].forEach((z) => m.steel.box(-62.6, -0.05, z - 0.04, 62.6, 0.012, z + 0.04, 0.95));
}

// The turntable, planked over when the engines stopped needing it.
function turntable(m) {
  place(m, -51.6, 0, -24.4, 0.35);
  [-0.75, 0.75].forEach((z) => m.steel.box(-4.2, -0.05, z - 0.04, 4.2, 0.012, z + 0.04, 0.95));
}

// ------------------------------------------------------------- round the pond

// Muhly grass, which goes pink in autumn and has read about flamingos.
function bed(kit, s) {
  const { m, high } = kit;
  const [hw, hd] = [s.w / 2, s.d / 2];
  place(m, s.x, 0, s.z, 0);
  const STONE = [0.84, 0.79, 0.68];
  [[-hw, hd - 0.24, hw, hd], [-hw, -hd, hw, -hd + 0.24], [-hw, -hd + 0.24, -hw + 0.24, hd - 0.24], [hw - 0.24, -hd + 0.24, hw, hd - 0.24]].forEach(([x0, z0, x1, z1]) => m.stone.box(x0, 0, z0, x1, s.top, z1, STONE, { foot: 0.7 }));
  m.hedge.poly([[-hw, s.top - 0.06, hd], [hw, s.top - 0.06, hd], [hw, s.top - 0.06, -hd], [-hw, s.top - 0.06, -hd]], [0.5, 0.36, 0.24]);
  const rand = mulberry(Math.round(Math.abs(s.x)) + 3);
  const both = (b, blade, tint) => {
    b.poly(blade, tint);
    b.poly([...blade].reverse(), tint);
  };
  for (let i = 0; i < s.w * (high ? 2.6 : 1.4); i += 1) {
    const [x, z] = [(rand() * 2 - 1) * (hw - 0.5), (rand() * 2 - 1) * (hd - 0.45)];
    for (let k = 0; k < 14; k += 1) {
      const a = k * 0.45 + rand();
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const [out, up] = [0.16 + rand() * 0.3, 0.4 + rand() * 0.45];
      const at = (t, side) => [x + c * out * t * t - d * side, s.top - 0.06 + up * t, z + d * out * t * t + c * side];
      both(m.hedge, [at(0, -0.014), at(0, 0.014), at(0.9, 0)], [0.8, 0.86, 0.5]);
      if (k % 3) both(m.plaster, [at(0.55, 0), at(1, -0.022), at(1.3, 0), at(1, 0.022)], [0.58 + rand() * 0.14, 0.32, 0.36]);
    }
  }
}

// The paddlers' trail comes through here: follow the blue line, and stop when it
// does. One canoe has gone as far as it is going.
function blueway(m) {
  place(m, 0, 0, 0, 0);
  const BLUE = [0.07, 0.25, 0.36];
  const y = 0.506;
  for (let z = 11.4; z < 29.5; z += 1.5) m.paint.box(-14.09, y - 0.01, z, -13.91, y, z + 0.9, BLUE);
  for (let x = 0.6; x < 41; x += 1.5) if (x < 14 || x > 20) m.paint.box(x, y - 0.01, 5.41, x + 0.9, y, 5.59, BLUE);
  place(m, 49.6, 0, 9.8, 0);
  const rib = (t) => {
    const u = -2.4 + t * 4.8;
    const k = Math.sin(t * PI) ** 0.6;
    return [[u, 0.42 + (1 - k) * 0.22, -0.42 * k], [u, 0.76 + (1 - k) * 0.03, -0.24 * k], [u, 0.86 - (1 - k) * 0.06, 0], [u, 0.76 + (1 - k) * 0.03, 0.24 * k], [u, 0.42 + (1 - k) * 0.22, 0.42 * k]];
  };
  for (let i = 0; i < 10; i += 1) {
    const [a, b] = [rib(i / 10), rib((i + 1) / 10)];
    for (let k = 0; k < 4; k += 1) {
      m.paint.poly([a[k], a[k + 1], b[k + 1], b[k]], [[0.34, 0.09, 0.05], [0.44, 0.13, 0.07], [0.46, 0.14, 0.07], [0.34, 0.09, 0.05]][k]);
      m.dark.poly([b[k], b[k + 1], a[k + 1], a[k]], 0.8);
    }
  }
  [-1.4, 1.4].forEach((u) => {
    m.wood.bar([u, 0.5, -0.5], [u, 0.5, 0.5], 0.08, 0.08, 0.7);
    [-1, 1].forEach((k) => m.wood.bar([u - 0.2, 0, k * 0.46], [u + 0.1, 0.52, k * 0.4], 0.06, 0.06, 0.6));
  });
}

// A bench on chains, for two people who have run out of things to say.
function swing(m, s) {
  place(m, s.x, 0, s.z, PI / 2);
  const hw = s.d / 2;
  for (let i = 0; i < 4; i += 1) m.wood.box(-hw, s.top - 0.05, -0.3 + i * 0.17, hw, s.top, -0.15 + i * 0.17, 0.8 + (i % 2) * 0.08, { bottom: true });
  [0.62, 0.78, 0.94].forEach((y, i) => m.wood.bar([-hw, y, -0.36 - i * 0.04], [hw, y, -0.36 - i * 0.04], 0.04, 0.12, 0.8));
  [-hw + 0.1, hw - 0.1].forEach((u) => {
    m.wood.bar([u, s.top, -0.34], [u, 1, -0.48], 0.05, 0.05, 0.6);
    m.steel.bar([u, s.top, 0.3], [u, 1.9, 0], 0.02, 0.02, 0.7);
    m.steel.bar([u, 1, -0.46], [u, 1.9, 0], 0.02, 0.02, 0.7);
    m.steel.bar([u, 1.9, 0], [u, 2.8, 0], 0.02, 0.02, 0.7);
  });
}

function pergola(m) {
  place(m, -48.2, 0, 0, PI / 2);
  [-10.5, -3.5, 3.5, 10.5].forEach((u) => [-1.1, 1.1].forEach((v) => {
    m.brickOld.box(u - 0.24, 0, v - 0.24, u + 0.24, 0.7, v + 0.24, 0.95, { foot: 0.7 });
    m.wood.box(u - 0.11, 0.7, v - 0.11, u + 0.11, 2.8, v + 0.11, 0.66);
    [-1, 1].forEach((k) => m.wood.bar([u, 2.2, v], [u + k * 0.6, 2.8, v], 0.08, 0.1, 0.58));
  }));
  [-1.1, 0, 1.1].forEach((v) => m.wood.box(-11.3, 2.8, v - 0.07, 11.3, 3, v + 0.07, 0.6, { bottom: true }));
  for (let u = -11; u < 11.1; u += 0.62) m.wood.box(u - 0.04, 3, -1.8, u + 0.04, 3.16, 1.8, 0.7 + (Math.round(u * 5) % 3) * 0.05, { bottom: true });
  // Something green has been told it may.
  const rand = mulberry(12);
  for (let i = 0; i < 26; i += 1) {
    const [u, v, r] = [-11 + rand() * 13, (rand() - 0.5) * 3, 0.3 + rand() * 0.45];
    m.hedge.box(u - r, 3.1, v - r * 0.7, u + r, 3.26 + rand() * 0.2, v + r * 0.7, 0.9, { foot: 0.6, bottom: true });
  }
}

function picnic(m, s) {
  place(m, s.x, 0, s.z, s.yaw);
  const hw = s.w / 2;
  for (let i = 0; i < 5; i += 1) m.wood.box(-hw, s.top - 0.05, -0.45 + i * 0.18, hw, s.top, -0.29 + i * 0.18, 0.72 + (i % 3) * 0.06, { bottom: true });
  [-1, 1].forEach((k) => m.wood.box(-hw, 0.4, k * 0.78 - 0.13, hw, 0.45, k * 0.78 + 0.13, 0.75, { bottom: true }));
  [-0.75, 0.75].forEach((u) => {
    [-1, 1].forEach((k) => m.wood.bar([u, 0, k * 0.72], [u, s.top - 0.05, k * 0.22], 0.05, 0.1, 0.55));
    m.wood.bar([u, 0.36, -0.88], [u, 0.36, 0.88], 0.05, 0.1, 0.55);
  });
}

// ----------------------------------------------------------------- the grotto

function grotto(kit, world) {
  const { m, high } = kit;
  const [px, pz, r] = PAD;
  place(m, 0, 0, 0, 0);
  // Limestone round the pad, worn into holes by whatever used to run through it.
  const LIME = [0.8, 0.75, 0.62];
  world.solids.filter((s) => s.look === 'none' && s.top < 3 && s.w > 2.4 && s.z < 0 && s.x > 40).forEach((s, i) => {
    lump(m.stone, s.x, s.z, Math.min(s.w, s.d) * 0.62, s.top, 60 + i, LIME, -0.1);
    lump(m.stone, s.x + s.w * 0.36, s.z + 0.5, s.d * 0.36, s.top * 0.66, 70 + i, LIME, -0.1);
    lump(m.stone, s.x - s.w * 0.4, s.z - 0.4, s.d * 0.34, s.top * 0.5, 80 + i, LIME, -0.1);
  });
  // The cavern behind the quarter pipe: a hole in the rock with blue light in it.
  const x = 64.2;
  const mouth = (k, out) => {
    const a = PI * k;
    return [x + out, 0.4 + Math.sin(a) * (5.6 - out * 0.5), pz + Math.cos(a) * (7.4 - out * 0.7)];
  };
  for (let i = 0; i < 12; i += 1) {
    const [a, b] = [i / 12, (i + 1) / 12];
    m.stone.poly([mouth(a, 0), mouth(b, 0), mouth(b, 3), mouth(a, 3)], [0.1, 0.24, 0.32]);
    const [p, q] = [mouth(a, 3), mouth(b, 3)];
    const inner = ([, y, z], k) => [x + 3, 0.4 + (y - 0.4) * k, pz + (z - pz) * k];
    // Darker and darker towards the rock, like looking into a spring.
    [[0, 0.35, 0.42, 0.5], [0.35, 0.6, 0.3, 0.4], [0.6, 0.82, 0.16, 0.26], [0.82, 1, 0.06, 0.13]].forEach(([k0, k1, green, blue]) => m.glow.poly([inner(p, k0), inner(p, k1), inner(q, k1), inner(q, k0)], [0.02 + green * 0.12, green, blue]));
    const c = mouth((a + b) / 2, -0.4);
    place(m, 0, c[1] - 1, 0, 0);
    lump(m.stone, c[0] + 0.7, c[2] + Math.cos((PI * (i + 0.5)) / 12) * 1.2, 1.5 + (i % 3) * 0.25, 2.4 + (i % 2) * 0.5, 90 + i, LIME, 0);
    place(m, 0, 0, 0, 0);
  }
  [[-9.6, 4.2, 2.6], [-12, 3, 2.2], [9.4, 4.4, 2.6], [12, 2.6, 2.4]].forEach(([dz, h, wide], i) => lump(m.stone, 64.6 + (i % 2), pz + dz, wide, h, 110 + i, LIME, -0.2));
  // Water light round the pad, let into the setts: roll over it, it does not mind.
  const n = high ? 48 : 24;
  for (let i = 0; i < n; i += 1) {
    const at = (k, o) => [px + Math.cos((k / n) * 2 * PI) * (r + o), 0.012, pz + Math.sin((k / n) * 2 * PI) * (r + o)];
    m.glow.poly([at(i + 0.86, 0.02), at(i, 0.02), at(i, 0.16), at(i + 0.86, 0.16)].reverse(), [0.35, 1.05, 1.2]);
  }
  // Hoops to ride through, each a ripple smaller than the last.
  [[-5, 4.4], [-0.6, 3.9], [3.8, 3.4]].forEach(([dx, wide], i) => {
    const hoop = Array.from({ length: 19 }, (_, k) => [px + dx, Math.sin((k / 18) * PI) * wide * 0.86, pz + Math.cos((k / 18) * PI) * wide, 0.085]);
    m.paint.tube(hoop, 8, [[0.1, 0.27, 0.34], [0.17, 0.38, 0.42], [0.3, 0.5, 0.5]][i], { cap: false });
    m.glow.tube(hoop.slice(2, 17).map(([hx, y, z]) => [hx - 0.09, y, z, 0.022]), 4, [0.5, 1.3, 1.4], { cap: false });
  });
}

// The big wheels of an engine that pulled oranges, stood on a plinth.
function drivers(m) {
  place(m, 24, 0.5, -39.2, PI / 2);
  [-1.25, 1.25].forEach((u) => {
    const rim = Array.from({ length: 21 }, (_, k) => [u + Math.cos(k * 0.31416) * 1.02, 1.08 + Math.sin(k * 0.31416) * 1.02, 0, 0.085]);
    m.dark.tube(rim, 7, 1.3, { cap: false });
    for (let k = 0; k < 12; k += 1) m.paint.bar([u, 1.08, 0], [u + Math.cos(k * 0.5236) * 0.98, 1.08 + Math.sin(k * 0.5236) * 0.98, 0], 0.07, 0.07, RUST);
    m.paint.tube([[u, 1.08, -0.16, 0.2], [u, 1.08, 0.16, 0.2]], 10, RUST);
    m.steel.tube([[u + 0.4, 0.7, 0.1, 0.09], [u + 0.4, 0.7, 0.3, 0.09]], 8, 0.9);
  });
  m.steel.box(-0.95, 0.6, 0.18, 1.75, 0.8, 0.28, 1, { bottom: true });
}

// ------------------------------------------------------------------ the trail

// The old crossing: an arm that came down and stayed down, and two crossbucks.
function crossing(m) {
  place(m, -18, 0, 40.9, 0);
  m.steel.box(-0.3, 0, -0.3, 0.3, 1.2, 0.3, 0.5);
  m.dark.box(-0.2, 0.5, 0.3, 0.2, 1, 0.31, 0.7);
  for (let i = 0; i < 12; i += 1) m.paint.box(0.3 + i * 0.52, 0.82, -0.05, 0.82 + i * 0.52, 0.95, 0.05, i % 2 ? [0.5, 0.1, 0.05] : [0.64, 0.6, 0.5], { bottom: true });
  m.dark.box(-1.3, 0.7, -0.14, -0.3, 1.05, 0.14, 1.2);
  [[-9.6, 40, 0], [-18.6, 50, PI]].forEach(([x, z, yaw]) => {
    place(m, x, 0, z, yaw);
    m.steel.tube([[0, 0, 0, 0.07], [0, 3.6, 0, 0.06]], 8, 0.85);
    [-1, 1].forEach((k) => m.paint.bar([-0.7 * k, 2.75, 0.08], [0.7 * k, 3.55, 0.08], 0.03, 0.22, [0.66, 0.63, 0.55]));
    m.dark.box(-0.62, 2.08, 0.02, 0.62, 2.14, 0.08, 1);
    [-0.42, 0.42].forEach((u) => {
      m.dark.tube([[u, 2.1, 0.02, 0.24], [u, 2.1, 0.1, 0.24]], 12, 0.8);
      m.glow.tube([[u, 2.1, 0.1, 0.11], [u, 2.1, 0.14, 0.1]], 10, u > 0 ? [1.9, 0.16, 0.06] : [0.3, 0.03, 0.02]);
    });
  });
}

// ----------------------------------------------------------------- paint work

const INK = '#231a17';

// Who the park belongs to: somebody long and green, pumping a handcar home.
function handcar(g, w, h) {
  const [u, v] = [w / 10, h / 5];
  const fill = (ink, pts) => {
    g.fillStyle = ink;
    g.beginPath();
    pts.forEach(([x, y]) => g.lineTo(x * u, y * v));
    g.fill();
  };
  g.fillStyle = '#c99a62';
  g.fillRect(0, 0, w, h);
  // A sun going down in stripes.
  for (let i = 0; i < 6; i += 1) {
    g.fillStyle = ['#d9b27a', '#cf8a4e', '#c06a3c', '#a8553a', '#8c4336', '#6e3535'][i];
    g.beginPath();
    g.arc(6.8 * u, 4 * v, (3.3 - i * 0.5) * v, PI, 0);
    g.fill();
  }
  fill('#5d6b4a', [[0, 5], [0, 3.9], [1.6, 3.7], [3.4, 3.95], [6, 3.75], [8, 3.9], [10, 3.7], [10, 5]]);
  fill(INK, [[0, 4.5], [10, 4.5], [10, 4.62], [0, 4.62]]);
  for (let i = 0; i < 14; i += 1) fill(INK, [[i * 0.74, 4.62], [i * 0.74 + 0.3, 4.62], [i * 0.74 + 0.24, 4.8], [i * 0.74 - 0.06, 4.8]]);
  // The car.
  fill('#8c4336', [[2.6, 3.9], [6.6, 3.9], [6.6, 4.1], [2.6, 4.1]]);
  [[3.3, 4.28], [5.9, 4.28]].forEach(([x, y]) => {
    g.fillStyle = INK;
    g.beginPath();
    g.arc(x * u, y * v, 0.3 * v, 0, 7);
    g.fill();
  });
  fill(INK, [[4.45, 3.9], [4.55, 2.7], [4.68, 2.7], [4.78, 3.9]]);
  fill(INK, [[3.3, 2.95], [5.9, 2.35], [5.93, 2.47], [3.33, 3.07]]);
  // The driver, hat on, tail out behind.
  const GREEN = '#46613a';
  fill(GREEN, [[2.95, 3.9], [2.6, 2.7], [2.75, 1.9], [3.35, 1.75], [3.6, 2.3], [3.5, 3.1], [3.75, 3.9]]);
  fill(GREEN, [[2.95, 3.9], [2.5, 3.5], [1.3, 3.5], [0.4, 3.05], [1.4, 3.85], [2.4, 4]]);
  fill(GREEN, [[2.8, 2], [2.75, 1.35], [3.2, 1.15], [3.7, 1.35], [4.9, 1.5], [4.95, 1.68], [3.7, 1.8], [3.4, 2]]);
  fill(GREEN, [[3.2, 2.1], [3.5, 2.15], [3.75, 2.75], [3.55, 2.95], [3.1, 2.4]]);
  fill('#e6dac0', [[3.8, 1.78], [3.9, 1.9], [4, 1.76], [4.1, 1.88], [4.2, 1.74], [4.3, 1.86], [4.4, 1.72], [4.8, 1.68], [3.75, 1.74]]);
  fill('#c79b43', [[2.6, 1.3], [3.7, 1.18], [3.68, 1.08], [3.3, 1.08], [3.2, 0.72], [2.75, 0.76], [2.72, 1.14], [2.58, 1.2]]);
  g.fillStyle = INK;
  g.beginPath();
  g.arc(3.28 * u, 1.38 * v, 0.06 * v, 0, 7);
  g.fill();
  g.font = `700 ${0.62 * v}px ${HAND}`;
  g.fillStyle = '#efe2c4';
  g.textAlign = 'right';
  g.fillText('BACK BY SUPPER', 9.6 * u, 0.9 * v);
}

// Down the side of the museum: every good idea looked daft the first time.
function ideas(g, w, h) {
  g.fillStyle = '#35505c';
  g.fillRect(0, 0, w, h);
  const [cx, cy, r] = [w * 0.5, h * 0.42, h * 0.26];
  for (let i = 0; i < 24; i += 1) {
    g.fillStyle = i % 2 ? '#40606c' : '#c79b43';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, w, (i / 24) * 2 * PI, ((i + (i % 2 ? 1 : 0.36)) / 24) * 2 * PI);
    g.fill();
  }
  g.fillStyle = '#35505c';
  g.beginPath();
  g.arc(cx, cy, r * 1.5, 0, 7);
  g.fill();
  // A bulb with a skateboard for a filament.
  g.fillStyle = '#eadfc2';
  g.beginPath();
  g.arc(cx, cy, r, 0.72 * PI, 0.28 * PI);
  g.lineTo(cx + r * 0.42, cy + r * 1.35);
  g.lineTo(cx - r * 0.42, cy + r * 1.35);
  g.fill();
  g.fillStyle = INK;
  [0, 1, 2].forEach((i) => g.fillRect(cx - r * 0.42, cy + r * (1.42 + i * 0.16), r * 0.84, r * 0.1));
  g.lineWidth = r * 0.12;
  g.strokeStyle = '#a8553a';
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(cx - r * 0.66, cy - r * 0.16);
  g.quadraticCurveTo(cx - r * 0.5, cy + r * 0.04, cx - r * 0.3, cy + r * 0.04);
  g.lineTo(cx + r * 0.3, cy + r * 0.04);
  g.quadraticCurveTo(cx + r * 0.5, cy + r * 0.04, cx + r * 0.66, cy - r * 0.16);
  g.stroke();
  [-0.32, 0.32].forEach((k) => {
    g.beginPath();
    g.arc(cx + r * k, cy + r * 0.2, r * 0.1, 0, 7);
    g.fill();
  });
  g.fillStyle = '#eadfc2';
  g.textAlign = 'center';
  g.font = `700 ${h * 0.09}px ${HAND}`;
  g.fillText('IT WILL NEVER WORK', cx, h * 0.94);
}

const BROWN = '#3d2c1c';
const CREAM = '#eadfc2';

function clockFace(g, w, h) {
  g.fillStyle = '#e9e0c8';
  g.beginPath();
  g.arc(w / 2, h / 2, w / 2, 0, 7);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = w * 0.05;
  g.stroke();
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 6) * PI;
    g.lineWidth = w * (i % 3 ? 0.02 : 0.045);
    g.beginPath();
    g.moveTo(w / 2 + Math.cos(a) * w * 0.36, h / 2 + Math.sin(a) * h * 0.36);
    g.lineTo(w / 2 + Math.cos(a) * w * 0.44, h / 2 + Math.sin(a) * h * 0.44);
    g.stroke();
  }
  [[-0.9, 0.22, 0.05], [2.2, 0.34, 0.03]].forEach(([a, l, t]) => {
    g.lineWidth = w * t;
    g.beginPath();
    g.moveTo(w / 2, h / 2);
    g.lineTo(w / 2 + Math.cos(a) * w * l, h / 2 + Math.sin(a) * h * l);
    g.stroke();
  });
}

function signs(kit, world) {
  const { m } = kit;
  const at = (look) => world.solids.find((s) => s.look === look);
  const board = (x, z, yaw, w, y0, h) => {
    place(m, x, 0, z, yaw);
    [-1, 1].forEach((k) => m.wood.box(k * (w / 2 - 0.12) - 0.05, 0, -0.13, k * (w / 2 - 0.12) + 0.05, y0 + h, -0.03, 0.5));
    m.wood.box(-w / 2 - 0.05, y0 - 0.05, -0.04, w / 2 + 0.05, y0 + h + 0.05, -0.01, 0.45, { bottom: true });
  };
  board(-52.4, -29.6, 0.5, 1.5, 0.8, 0.7);
  board(44.2, -20.4, -PI * 0.7, 1.4, 0.8, 0.65);
  board(-9.6, 34.4, N, 1.7, 0.75, 0.6);
  board(-44.6, 24.4, W, 1.2, 0.8, 0.6);
  board(43.8, 29.6, W, 1.3, 0.8, 0.65);
  // A clock on an iron post, right twice a day.
  place(m, -13.4, 0, -37.4, 0);
  m.dark.tube([[0, 0, 0, 0.16], [0, 0.5, 0, 0.1], [0, 3, 0, 0.07]], 9, 1.1);
  m.dark.tube([[0, 3.42, -0.13, 0.5], [0, 3.42, 0.13, 0.5]], 18, 1.1);
  const shed = at('shed');
  const [sx, sz] = [shed.x + 1.7, shed.z + shed.d / 2 + 0.03];
  const cade = at('cade');
  const shop = at('store');
  placards(kit, [
    { at: [sx, 0.95, sz, 0], size: [7, 3.5], fine: 0.5, draw: handcar },
    { at: [cade.x - cade.w / 2 - 0.04, 1.1, cade.z, W], size: [9.4, 6.6], fine: 0.34, draw: ideas },
    { at: [-13.4, 2.92, -37.25, 0], size: [1, 1], draw: clockFace },
    { at: [-13.4, 2.92, -37.55, N], size: [1, 1], draw: clockFace },
    { at: [-28.2, 2.1, -44.4, 0], size: [1.5, 1.1], draw: words('#1d2422', [['DEPARTURES', 0.2, 0.17, CREAM, PLAIN], ['Cedar Key    delayed', 0.13, 0.42, '#d9b45a', PLAIN], ['Ocala    delayed', 0.13, 0.6, '#d9b45a', PLAIN], ['since 1948', 0.13, 0.8, '#d9b45a', PLAIN]]) },
    { at: [-52.4, 0.8, -29.6, 0.5], size: [1.5, 0.7], draw: words(BROWN, [['DEPOT PARK', 0.32, 0.34, CREAM], ['Please do not ride the otter', 0.2, 0.74, CREAM]]) },
    { at: [44.2, 0.8, -20.4, -PI * 0.7], size: [1.4, 0.65], draw: words(BROWN, [['BLUE GROTTO', 0.32, 0.34, CREAM], ['No diving. It is two inches deep.', 0.19, 0.74, CREAM]]) },
    { at: [-9.6, 0.75, 34.4, N], size: [1.7, 0.6], draw: words(BROWN, [['BOARDWALK', 0.34, 0.34, CREAM], ['Some of it, anyway', 0.24, 0.74, CREAM]]) },
    { at: [-15.7, 1.24, 6, E], size: [1.6, 0.6], draw: words('#24505f', [['BLUEWAYS TRAIL', 0.34, 0.34, CREAM], ['You are here. So are they.', 0.22, 0.74, CREAM]]) },
    { at: [-44.6, 0.8, 24.4, W], size: [1.2, 0.6], draw: words('#e2dccb', [['STORM DRAIN', 0.3, 0.3, '#8c2414', PLAIN], ['Drains to ducks', 0.24, 0.72, '#22201b', HAND]]) },
    { at: [43.8, 0.8, 29.6, W], size: [1.3, 0.65], draw: words(BROWN, [['RAIL TRAIL', 0.32, 0.32, CREAM], ['16 miles. Or one lap.', 0.22, 0.74, CREAM]]) },
    { at: [shop.x - shop.w / 2 - 0.17, 3.86, shop.z, W], size: [5.2, 0.85], fine: 0.7, draw: words('#7a2f22', [['POP’S GENERAL STORE', 0.62, 0.52, CREAM, SERIF]]) },
    { at: [shop.x, 1.4, shop.z - shop.d / 2 - 0.06, N], size: [5.6, 2.4], fine: 0.5, draw: words('#b9a47c', [['COLD DRINKS', 0.3, 0.24, '#8c4336', PLAIN], ['WARM WELCOME', 0.24, 0.58, '#35505c', PLAIN], ['no bare feet, no wet tails', 0.13, 0.86, INK, HAND]]) },
    { at: [18.55, 1.02, -33.4, W], size: [1.7, 0.42], draw: words('#e2dccb', [['END OF THE LINE', 0.52, 0.5, INK, PLAIN]]) },
    { at: [24, 0.12, -36.16, 0], size: [1.5, 0.28], draw: words('#8a7a55', [['RETIRED 1951. STILL ROLLING.', 0.5, 0.52, INK, PLAIN]]) },
    { at: [-9.6, 1.5, 40.1, 0], size: [0.9, 0.45], draw: words('#e2dccb', [['2 TRACKS', 0.42, 0.32, INK, PLAIN], ['0 trains', 0.32, 0.74, INK, PLAIN]]) },
  ]);
}

const LOOKS = {
  boards: boardwalk,
  table,
  carRamp: gangplank,
  platform,
  buffer,
  sleepers,
  shed: freightShed,
  dock: loadingDock,
  store,
  porch: storePorch,
  picnic,
  swing,
  flatcar(m, s) {
    place(m, s.x, 0, s.z, 0);
    m.wood.box(-s.w / 2, s.top - 0.22, -s.d / 2, s.w / 2, s.top, s.d / 2, 0.7, { bottom: true });
    m.dark.box(-s.w / 2, s.top - 0.45, -s.d / 2 + 0.3, s.w / 2, s.top - 0.22, s.d / 2 - 0.3, 1.5, { bottom: true });
    [-3.3, 3.3].forEach((x) => [-0.5, 0.5].forEach((o) => [-1, 1].forEach((k) => m.dark.tube([[x + o, 0.36, k * 0.75, 0.36], [x + o, 0.36, k * 0.95, 0.36]], 14, 1.7))));
  },
};

export function dress(kit, world) {
  const { m, sign } = kit;
  const all = (look) => world.solids.filter((s) => s.look === look);
  world.solids.forEach((s) => LOOKS[s.look]?.(m, s));
  all('depot').forEach((s) => depotHouse(kit, s));
  all('cade').forEach((s) => {
    cade(kit, s);
    flatRoof(m, s, 10);
  });
  all('car').forEach((s, i) => car(m, sign, s, i === 0));
  all('bed').forEach((s) => bed(kit, s));
  drawEdges(kit, world);
  timber(m, world);
  track(m);
  turntable(m);
  blueway(m);
  playground(kit, world);
  grotto(kit, world);
  drivers(m);
  pergola(m);
  crossing(m);
  signs(kit, world);
  bikeRack(kit, 47.6, 0, 14.2, 0, 5);
  fountains(kit);
  banks(kit, world.shore, [0, 3]);
  surface(kit, {
    x: 1, z: 3, w: 90, d: 62, y: LEVEL, down: [0.035, 0.085, 0.075], across: [0.36, 0.42, 0.38],
  });
  shallows(kit, world.shore, [0, 3], LEVEL, { reeds: 34, pads: 420 });
  // Woods on two sides, a railway fence on the third and downtown behind that.
  perimeter(m, world, {
    style: (side) => ({
      N: 'chain', W: 'chain', S: 'rustic', E: 'stone',
    }[side]),
  });
  backdrop(m, 0, [[-60, -92, 40, 20, 7, 'S', 'warehouse'], [6, -96, 46, 18, 13, 'S', 'warehouse'], [70, -90, 34, 18, 8, 'S', 'house'], [-92, -30, 14, 40, 6, 'E', 'house']], { flat: true });
  mast(m, -84, -104, 46);
  mast(m, 96, -70, 38);
}
