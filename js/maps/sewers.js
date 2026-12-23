// The sewers under everything: two half pipes, a green cistern, a canal with
// pipes strung along it, and the swamp coming back in through the walls.
import {
  AdditiveBlending, CanvasTexture, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, MeshStandardMaterial,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { place } from '../buildings.js';
import { mulberry } from '../textures.js';
import { surface } from '../water.js';
import {
  World, N, S, W,
} from '../world.js';

const LEVEL = -0.32;
const TALL = 8.5; // crown of the big tunnels
const LOW = 6; // and of the short ones between them
const HALL = 11; // the cistern
// Open water, as [x0, z0, x1, z1].
const POOLS = [[-14, -4, 14, 4], [-34, 36, -3, 40], [3, 36, 34, 40]];
// Solid ground between the tunnels.
const MASS = [
  [-36, -30, -8, -20], [-36, -20, -24, -7], [8, -30, 36, -20], [24, -20, 36, -7],
  [-36, 20, -8, 30], [-36, 7, -24, 20], [8, 20, 36, 30], [24, 7, 36, 20],
];
// Vaulted lengths: [x0, z0, x1, z1, which way they run, where the arch springs, crown].
const VAULTS = [
  [-36, -48, -9, -30, 'x', 3.6, TALL], [9, -48, 36, -30, 'x', 3.6, TALL],
  [-36, 30, -9, 48, 'x', 3.6, TALL], [9, 30, 36, 48, 'x', 3.6, TALL],
  [-54, -30, -36, -7, 'z', 3.6, TALL], [-54, 7, -36, 30, 'z', 3.6, TALL],
  [36, -30, 54, -7, 'z', 3.6, TALL], [36, 7, 54, 30, 'z', 3.6, TALL],
  [-8, -30, 8, -20, 'z', 2.4, LOW], [-8, 20, 8, 30, 'z', 2.4, LOW],
  [-36, -7, -24, 7, 'x', 2.4, LOW], [24, -7, 36, 7, 'x', 2.4, LOW],
];
// Flat-topped chambers where they meet.
const CHAMBERS = [
  [-54, -48, -36, -30], [-9, -48, 9, -30], [36, -48, 54, -30], [-54, -7, -36, 7],
  [36, -7, 54, 7], [-54, 30, -36, 48], [-9, 30, 9, 48], [36, 30, 54, 48],
];
const COLUMNS = [[-15.2, -5.2], [15.2, -5.2], [15.2, 5.2], [-15.2, 5.2]];

function build() {
  const world = new World('sewers', {
    x0: -54, x1: 54, z0: -48, z1: 48,
  });
  world.isWater = (x, z) => POOLS.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
  MASS.forEach(([a, b, c, d]) => world.box((a + c) / 2, (b + d) / 2, c - a, d - b, 14, { look: 'none' }));
  VAULTS.forEach(([a, b, c, d, , , crown]) => world.room('tunnel', a, b, c, d, crown, { bare: true }));
  CHAMBERS.forEach(([a, b, c, d]) => world.room('chamber', a, b, c, d, TALL, { bare: true }));
  world.room('cistern', -24, -20, 24, 20, HALL, { bare: true });

  // --- The Main Line: a half pipe either side of the campus shaft --------------
  world.quarter(-22.5, -45.12, 24, 2.6, N, { mat: 'concrete', name: 'Main Line Coping' });
  world.quarter(-22.5, -32.88, 24, 2.6, S, { mat: 'concrete', name: 'Main Line Coping' });
  world.quarter(22.5, -44.82, 24, 3.2, N, { mat: 'concrete', name: 'Deep End Coping' });
  world.quarter(22.5, -33.18, 24, 3.2, S, { mat: 'concrete', name: 'Deep End Coping' });

  // --- The cistern -------------------------------------------------------------
  COLUMNS.forEach(([x, z]) => world.box(x, z, 1.3, 1.3, 14, { look: 'none' }));
  [[-16, N, -17.3], [16, N, -17.3], [-16, S, 17.3], [16, S, 17.3]].forEach(([x, yaw, z]) => {
    world.quarter(x, z, 14, 2.2, yaw, { mat: 'concrete', name: 'Cistern Coping' });
  });
  world.rail([-9.4, 0.95, 5.8], [9.4, 0.95, -5.8], 'log', 'The Big Root');
  world.rail([-2, 0.65, -5], [13.6, 0.65, -5], 'beam', 'Cistern Pipe');
  world.rail([-13.6, 0.65, 5], [2, 0.65, 5], 'beam', 'Cistern Pipe');
  world.ramp(8, 6.1, 4, 3.4, 0, 1.15, N, { mat: 'wood' });
  world.ramp(-8, -6.1, 4, 3.4, 0, 1.15, S, { mat: 'wood' });
  world.gaps.push({
    id: 'pool', name: 'Do not drink it', points: 800, from: [4.5, 11.5, 4, 8.4], minY: 0.4, to: [3, 13, -10, -4], maxY: 0.8,
  }, {
    id: 'pool', name: 'Do not drink it', points: 800, from: [-11.5, -4.5, -8.4, -4], minY: 0.4, to: [-13, -3, 4, 10], maxY: 0.8,
  });
  world.ledge(-23.2, -11.8, 0.9, 6, 0.48, { look: 'bench', railKind: 'bench', name: 'Crate Bench' });
  world.ledge(23.2, 11.8, 0.9, 6, 0.48, { look: 'bench', railKind: 'bench', name: 'Crate Bench' });

  // --- The Roots, down the west side ---------------------------------------------
  world.quarter(-51.3, -18.5, 17, 2.2, W, { mat: 'concrete', name: 'Root Coping' });
  world.quarter(-51.3, 18.5, 17, 2.2, W, { mat: 'concrete', name: 'Root Coping' });
  world.pyramid(-43.6, -18.5, 6, 6, 1, 2.3, { mat: 'concrete' });
  world.rail([-40, 0.7, -28], [-38.4, 1.3, -10], 'log', 'Cypress Root');
  world.rail([-46.6, 0.7, 10], [-42, 1.4, 27], 'log', 'Cypress Root');
  world.ledge(-37, 18.5, 1.6, 12, 0.55, { mat: 'planter', name: 'Moss Ledge' });

  // --- The canal ----------------------------------------------------------------
  [[-31, -6], [6, 31]].forEach(([a, b], i) => {
    world.rail([a, 0.6, 35.2], [b, 0.6, 35.2], 'beam', 'Canal Pipe');
    world.rail([a, i ? 1.35 : 0.9, 38], [b, i ? 0.6 : 0.9, 38], 'beam', 'Canal Pipe');
    world.quarter((a + b) / 2 + (i ? 4 : -4), 45.32, 23, 2.2, S, { mat: 'concrete', name: 'Canal Coping' });
  });
  world.gaps.push({
    id: 'canal', name: 'Canal leap', points: 500, from: [-34, 34, 40, 45], minY: -0.1, to: [-34, 34, 30, 36], maxY: 0.5,
  }, {
    id: 'canal', name: 'Canal leap', points: 500, from: [-34, 34, 32, 36], minY: -0.1, to: [-34, 34, 40, 46], maxY: 0.5,
  });
  world.ledge(0, 47.2, 6, 0.9, 0.48, { look: 'bench', railKind: 'bench', name: 'Crate Bench' });

  // --- Pump Street, up the east side -----------------------------------------------
  world.ramp(43, -24.4, 4, 3.4, 0, 1.15, S, { mat: 'wood' });
  world.ramp(43, -12.6, 4, 3.4, 0, 1.15, N, { mat: 'wood' });
  world.gaps.push({
    id: 'pump', name: 'Under pressure', points: 500, from: [40, 46, -26, -21.5], minY: 0.5, to: [40, 46, -15.5, -8], maxY: 1.4,
  }, {
    id: 'pump', name: 'Under pressure', points: 500, from: [40, 46, -15.5, -11], minY: 0.5, to: [40, 46, -29, -21.5], maxY: 1.4,
  });
  world.box(51.6, -18.5, 4.8, 15, 2.6, { look: 'pumps' });
  world.rail([47.6, 0.65, -27], [47.6, 0.65, -10], 'beam', 'Pump Pipe');
  world.climb('Mind the drip', 51.9, 28, N, 3.8, { gap: 5, second: 5.4, pipe: 'High Pipe' });
  return world;
}

function mask({
  rect, CONC, WATER, BRICK,
}) {
  rect(-75, -75, 75, 75, CONC);
  [[-54, -30, -36, -7], [-54, 7, -36, 30], [-24, -20, 24, 20]].forEach(([a, b, c, d]) => rect(a, b, c, d, BRICK));
  POOLS.forEach(([a, b, c, d]) => rect(a, b, c, d, WATER));
}

// Every stretch of wall in the place: [x0, z0, x1, z1], seen from its left.
const WALLS = [
  [-54, -48, 54, -48], [54, 48, -54, 48], [-54, 48, -54, -48], [54, -48, 54, 48],
  ...MASS.flatMap(([a, b, c, d]) => [[a, d, c, d], [c, b, a, b], [a, b, a, d], [c, d, c, b]]),
];

// A lamp every ten metres of wall, as [x, z, facing], but none where the
// daylight gets in.
const lampsAlong = () => WALLS.flatMap(([x0, z0, x1, z1]) => {
  const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 10));
  const yaw = Math.atan2(-(z1 - z0), x1 - x0);
  return Array.from({ length: n }, (_, i) => [x0 + ((x1 - x0) * (i + 0.5)) / n, z0 + ((z1 - z0) * (i + 0.5)) / n, yaw]);
}).filter(([x, z]) => Math.abs(x) <= 53 || z <= 28);

// Slime, stains and arrows on the floor.
function paint({
  g, X, L, line, text,
}) {
  const rand = mulberry(41);
  const pool = (x, z, r, color) => {
    const soft = g.createRadialGradient(X(x), X(z), 0, X(x), X(z), L(r));
    soft.addColorStop(0, color);
    soft.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    g.fillStyle = soft;
    g.fillRect(X(x - r), X(z - r), L(r * 2), L(r * 2));
  };
  // Darker at the foot of the walls, greener near the water.
  const night = document.createElement('canvas');
  night.width = 512;
  night.height = 512;
  const n = night.getContext('2d');
  const k = 512 / 150;
  n.fillStyle = 'rgba(15,18,12,0.84)';
  n.fillRect(0, 0, 512, 512);
  n.globalCompositeOperation = 'destination-out';
  lampsAlong().forEach(([x, z, yaw], i) => {
    const [cx, cz] = [(x + Math.sin(yaw) * 1.6 + 75) * k, (z + Math.cos(yaw) * 1.6 + 75) * k];
    const r = (5.5 + (i % 3)) * k;
    const lit = n.createRadialGradient(cx, cz, 0, cx, cz, r);
    lit.addColorStop(0, 'rgba(0,0,0,0.95)');
    lit.addColorStop(0.5, 'rgba(0,0,0,0.5)');
    lit.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = lit;
    n.fillRect(cx - r, cz - r, r * 2, r * 2);
  });
  g.drawImage(night, 0, 0, L(150), L(150));
  POOLS.forEach(([a, b, c, d]) => {
    for (let i = 0; i < 46; i += 1) {
      const t = rand();
      const side = Math.floor(rand() * 4);
      const [x, z] = [[a + (c - a) * t, d], [a + (c - a) * t, b], [a, b + (d - b) * t], [c, b + (d - b) * t]][side];
      pool(x, z, 0.7 + rand() * 1.8, `rgba(64,92,26,${0.3 + rand() * 0.4})`);
    }
  });
  for (let i = 0; i < 90; i += 1) pool(-54 + rand() * 108, -48 + rand() * 96, 0.6 + rand() * 2.6, rand() < 0.5 ? 'rgba(70,84,34,0.5)' : 'rgba(10,12,9,0.55)');
  const yellow = 'rgba(196,158,68,0.8)';
  [[-34, -39], [34, -39]].forEach(([x]) => line([[x * 0.3, -39], [x, -39]], 0.14, yellow));
  [[-52, -28, -52, 28]].forEach(([x, z0, , z1]) => line([[x + 14.8, z0], [x + 14.8, z1]], 0.14, yellow));
  text('KEEP LEFT', 0, -26, 1.5, 0, yellow, "'Permanent Marker', Impact, sans-serif");
  text('NO DIVING', -8.4, 9.4, 1.4, Math.PI, 'rgba(176,74,95,0.9)', "'Permanent Marker', Impact, sans-serif");
}

const SLIME = [0.26, 0.34, 0.13];
const DAMP = [0.44, 0.44, 0.31];
const DRY = [0.6, 0.55, 0.45];

// A length of old brick wall: green at the foot, damp above that.
function face(m, x0, z0, x1, z1, y0, y1) {
  const len = Math.hypot(x1 - x0, z1 - z0);
  place(m, x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0));
  [[0, 0.8, SLIME], [0.8, 2.2, DAMP], [2.2, 20, DRY]].forEach(([a, b, tint]) => {
    const lo = Math.max(a, y0);
    const hi = Math.min(b, y1);
    if (hi > lo) m.brick.poly([[0, lo, 0], [len, lo, 0], [len, hi, 0], [0, hi, 0]], tint);
  });
}

// The curved roof of a tunnel, with ribs, and the wall over each mouth.
function vault(b, [x0, z0, x1, z1, axis, spring, crown]) {
  const across = axis === 'x' ? z1 - z0 : x1 - x0;
  const along = axis === 'x' ? x1 - x0 : z1 - z0;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  b.at(cx, 0, cz, axis === 'x' ? Math.PI / 2 : 0);
  const steps = 14;
  const at = (i, grow = 0) => {
    const a = (i / steps) * Math.PI;
    return [-Math.cos(a) * (across / 2 - grow), spring + Math.sin(a) * (crown - spring - grow)];
  };
  const half = along / 2;
  for (let i = 0; i < steps; i += 1) {
    const [xa, ya] = at(i);
    const [xb, yb] = at(i + 1);
    const k = 0.4 + 0.2 * Math.abs((2 * i + 1) / steps - 1);
    b.poly([[xb, yb, -half], [xb, yb, half], [xa, ya, half], [xa, ya, -half]], [k, k * 0.96, k * 0.82]);
    // Ribs, every six metres or so.
    const ribs = Math.max(2, Math.round(along / 6));
    for (let r = 0; r <= ribs; r += 1) {
      const z = -half + 0.35 + ((along - 0.7) * r) / ribs;
      const [ia, ja] = at(i, 0.34);
      const [ib, jb] = at(i + 1, 0.34);
      b.poly([[ib, jb, z - 0.3], [ib, jb, z + 0.3], [ia, ja, z + 0.3], [ia, ja, z - 0.3]], 0.72);
      b.poly([[ib, jb, z + 0.3], [xb, yb, z + 0.3], [xa, ya, z + 0.3], [ia, ja, z + 0.3]], 0.5);
      b.poly([[xb, yb, z - 0.3], [ib, jb, z - 0.3], [ia, ja, z - 0.3], [xa, ya, z - 0.3]], 0.5);
    }
    // Over the mouths, up to whatever is next door.
    [1, -1].forEach((k2) => {
      const lid = [[xa, HALL, k2 * half], [xa, ya, k2 * half], [xb, yb, k2 * half], [xb, HALL, k2 * half]];
      b.poly(k2 > 0 ? lid : lid.reverse(), [0.5, 0.47, 0.38]);
    });
  }
}

// A soft pool of lamplight on a wall.
const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,214,140,0.95)');
  r.addColorStop(0.25, 'rgba(230,170,84,0.42)');
  r.addColorStop(1, 'rgba(160,110,40,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
};

function dress(kit, world) {
  const { m, tex } = kit;
  const rand = mulberry(9);
  WALLS.forEach(([x0, z0, x1, z1]) => face(m, x0, z0, x1, z1, 0, HALL));
  const roof = new Batch(2.1);
  VAULTS.forEach((v) => vault(roof, v));
  // Lids on the chambers and the cistern. No roof down here casts a shadow, or
  // the light would fall in hard squares.
  roof.at(0, 0, 0, 0);
  [...CHAMBERS.map((c) => [...c, TALL]), [-24, -20, 24, 20, HALL]].forEach(([a, b, c, d, y]) => roof.poly([[a, y, b], [c, y, b], [c, y, d], [a, y, d]], 0.3));
  CHAMBERS.forEach(([a, b, c, d]) => {
    for (let x = a + 3; x < c; x += 4) roof.box(x - 0.16, TALL - 0.5, b, x + 0.16, TALL, d, 0.14, { bottom: true, top: false });
  });
  kit.add(roof.mesh(new MeshLambertMaterial({ map: tex.brick.map, vertexColors: true })), { shadow: false });
  place(m, 0, 0, 0, 0);
  // Columns and arches in the cistern.
  COLUMNS.forEach(([x, z]) => {
    place(m, x, 0, z, 0);
    m.brick.box(-0.65, 0, -0.65, 0.65, HALL, 0.65, DAMP, { foot: 0.5 });
    m.stone.box(-0.8, LEVEL, -0.8, 0.8, 0.5, 0.8, 0.5);
    m.stone.box(-0.85, 6.6, -0.85, 0.85, 7.1, 0.85, 0.6, { bottom: true });
  });
  const arch = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    place(m, x0, 0, z0, yaw);
    for (let i = 0; i < 12; i += 1) {
      const p = (k) => [(k / 12) * len, 7 + Math.sin((k / 12) * Math.PI) * 2.6];
      const [xa, ya] = p(i);
      const [xb, yb] = p(i + 1);
      m.brick.poly([[xa, ya, 0.45], [xb, yb, 0.45], [xb, HALL, 0.45], [xa, HALL, 0.45]], [0.5, 0.47, 0.37]);
      m.brick.poly([[xb, yb, -0.45], [xa, ya, -0.45], [xa, HALL, -0.45], [xb, HALL, -0.45]], [0.5, 0.47, 0.37]);
      m.brick.poly([[xa, ya, -0.45], [xb, yb, -0.45], [xb, yb, 0.45], [xa, ya, 0.45]], 0.36);
    }
  };
  arch(-15.2, -5.2, 15.2, -5.2);
  arch(-15.2, 5.2, 15.2, 5.2);
  [-15.2, 15.2].forEach((x) => {
    arch(x, 5.2, x, -5.2);
    arch(x, -5.2, x, -20);
    arch(x, 20, x, 5.2);
  });

  // Green water, with stone sides going down into it.
  POOLS.forEach(([a, b, c, d]) => {
    place(m, 0, 0, 0, 0);
    [[[a, b], [c, b]], [[c, b], [c, d]], [[c, d], [a, d]], [[a, d], [a, b]]].forEach(([[xa, za], [xb, zb]]) => {
      m.stone.poly([[xa, -0.8, za], [xb, -0.8, zb], [xb, 0, zb], [xa, 0, za]], SLIME);
      const [ox, oz] = [Math.sign(zb - za) * 0.28, -Math.sign(xb - xa) * 0.28];
      m.stone.poly([[xa, 0.02, za], [xb, 0.02, zb], [xb + ox, 0.02, zb + oz], [xa + ox, 0.02, za + oz]], 0.5);
    });
    surface(kit, {
      x: (a + c) / 2, z: (b + d) / 2, w: c - a, d: d - b, y: LEVEL, down: [0.035, 0.085, 0.02], across: [0.14, 0.2, 0.07],
    });
    // Duckweed.
    for (let i = 0; i < (kit.high ? 160 : 80); i += 1) {
      const x = a + 0.3 + rand() * (c - a - 0.6);
      const z = b + 0.3 + rand() ** 2 * (d - b - 0.6);
      const r = 0.05 + rand() * 0.16;
      const rim = [];
      for (let k = 0; k < 6; k += 1) rim.push([x + Math.cos(k * 1.047) * r, LEVEL + 0.012, z - Math.sin(k * 1.047) * r]);
      m.plaster.poly(rim, [0.08 + rand() * 0.06, 0.15, 0.03]);
    }
  });

  // Caged lamps along the walls, each with its own pool of light.
  const pools = new Batch();
  lampsAlong().forEach(([x, z, yaw], i) => {
    place(m, x, 3.3, z, yaw);
    pools.at(x, 3.3, z, yaw);
    m.dark.box(-0.16, -0.22, 0, 0.16, 0.24, 0.1, 1.5, { bottom: true });
    m.glow.tube([[0, -0.15, 0.16, 0.07], [0, 0.12, 0.16, 0.08]], 8, [2.6, 1.75, 0.8]);
    [-0.09, 0.09].forEach((k) => m.dark.bar([k, -0.2, 0.25], [k, 0.2, 0.25], 0.02, 0.02, 1.5));
    const r = 2.6 + (i % 3) * 0.5;
    pools.poly([[-r, -r, 0.06], [r, -r, 0.06], [r, r * 0.8, 0.06], [-r, r * 0.8, 0.06]], 0.62, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  });
  const light = pools.mesh(new MeshBasicMaterial({
    map: kit.own(glowTexture()), vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
  }));
  light.castShadow = false;
  kit.scene.add(light);

  // The swamp coming in: roots down the walls, moss off the ribs, mushrooms.
  const bark = new Batch(1.2);
  const root = (x, z, dx, dz, size) => {
    const path = [];
    const lean = rand() * 6;
    for (let i = 0; i <= 9; i += 1) {
      const t = i / 9;
      const out = 0.15 + t ** 2.4 * 2.2 * size;
      path.push([
        x + dx * out + Math.sin(lean + t * 5) * 0.4 * Math.abs(dz), 5.6 * (1 - t) ** 1.25 + 0.02,
        z + dz * out + Math.sin(lean + t * 5) * 0.4 * Math.abs(dx), (0.3 - t * 0.2) * size,
      ]);
    }
    bark.tube(path, 7, 0.75);
  };
  for (let i = 0; i < 16; i += 1) root(-54, -29 + i * 1.5 + rand(), 1, 0, 0.5 + rand() * 0.5);
  for (let i = 0; i < 12; i += 1) root(-36, -29 + i * 1.9 + rand(), -1, 0, 0.4 + rand() * 0.45);
  for (let i = 0; i < 12; i += 1) root(-54, 8 + i * 1.8 + rand(), 1, 0, 0.5 + rand() * 0.5);
  for (let i = 0; i < 9; i += 1) root(-24 + i * 1.7, -20, 0, 1, 0.3 + rand() * 0.25);
  for (let i = 0; i < 9; i += 1) root(9 + i * 1.7, 20, 0, -1, 0.3 + rand() * 0.25);
  kit.add(bark.mesh(new MeshStandardMaterial({
    map: tex.bark.map, normalMap: tex.bark.normalMap, roughness: 1, vertexColors: true,
  })), { shadow: false });
  const moss = new Batch();
  const hang = (x, y, z, yaw) => {
    const w = 0.4 + rand() * 0.45;
    const h = 0.9 + rand() * 1.9;
    moss.at(x, y, z, yaw);
    moss.poly([[-w, -h, 0], [w, -h, 0], [w, 0, 0], [-w, 0, 0]], 0.55 + rand() * 0.4, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  };
  VAULTS.forEach(([x0, z0, x1, z1, axis, spring, crown]) => {
    for (let i = 0; i < (kit.high ? 54 : 26); i += 1) {
      const u = 0.12 + rand() * 0.76;
      const v = rand();
      const y = spring + Math.sin(Math.acos(1 - u * 2)) * (crown - spring) - 0.05;
      hang(axis === 'x' ? x0 + (x1 - x0) * v : x0 + (x1 - x0) * u, y, axis === 'x' ? z0 + (z1 - z0) * u : z0 + (z1 - z0) * v, rand() * 6);
    }
  });
  for (let i = 0; i < (kit.high ? 90 : 44); i += 1) hang(-23 + rand() * 46, HALL, -19 + rand() * 38, rand() * 6);
  kit.add(moss.mesh(new MeshLambertMaterial({
    map: tex.moss, color: 0xa9bf7c, alphaTest: 0.42, side: DoubleSide, vertexColors: true,
  })), { shadow: false });
  for (let i = 0; i < 70; i += 1) {
    const [x0, z0, x1, z1] = WALLS[Math.floor(rand() * WALLS.length)];
    const t = 0.05 + rand() * 0.9;
    const yaw = Math.atan2(-(z1 - z0), x1 - x0);
    place(m, x0 + (x1 - x0) * t, 0, z0 + (z1 - z0) * t, yaw);
    for (let k = 0; k < 4; k += 1) {
      const px = (rand() - 0.5) * 0.7;
      const pz = 0.12 + rand() * 0.25;
      const h = 0.12 + rand() * 0.3;
      m.plaster.tube([[px, 0, pz, 0.025], [px, h, pz, 0.018]], 5, [0.6, 0.62, 0.45], { cap: false });
      m.glow.tube([[px, h - 0.02, pz, 0.09 + h * 0.2], [px, h + 0.05, pz, 0.05 + h * 0.14], [px, h + 0.075, pz, 0.01]], 8, [0.16, 0.5, 0.26]);
    }
  }

  // Mains along the walls, high up and out of the way.
  const RUST = [0.34, 0.15, 0.07];
  const main = (a, b, r, tint) => {
    place(m, 0, 0, 0, 0);
    m.paint.tube([[...a, r], [...b, r]], 10, tint, { cap: false });
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 4);
    for (let i = 0; i <= n; i += 1) {
      const p = a.map((v, k) => v + ((b[k] - v) * i) / n);
      const d = a[0] === b[0] ? [0, 0, 0.09] : [0.09, 0, 0];
      m.paint.tube([[p[0] - d[0], p[1], p[2] - d[2], r * 1.22], [p[0] + d[0], p[1], p[2] + d[2], r * 1.22]], 10, tint.map((v) => v * 0.7));
    }
  };
  main([-54, 4.7, -47.5], [54, 4.7, -47.5], 0.26, RUST);
  main([-54, 5.4, -47.6], [54, 5.4, -47.6], 0.15, [0.14, 0.2, 0.16]);
  main([53.5, 4.9, -47], [53.5, 4.9, 30], 0.3, RUST);
  main([-54, 4.8, 47.5], [54, 4.8, 47.5], 0.22, [0.2, 0.24, 0.16]);

  world.solids.filter((s) => s.look === 'pumps').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    [-5, 0, 5].forEach((z) => {
      m.concrete.box(-2.3, 0, z - 2.2, 2.4, 0.5, z + 2.2, 0.55);
      m.paint.tube([[0.4, 0.5, z, 1.5], [0.4, 1.7, z, 1.5], [0.4, 2.2, z, 1.15], [0.4, 2.55, z, 0.4]], 18, [0.12, 0.2, 0.17]);
      m.paint.tube([[-2.4, 1.2, z, 0.34], [-0.6, 1.2, z, 0.34]], 10, RUST);
      m.steel.tube([[-2.42, 1.2, z, 0.5], [-2.28, 1.2, z, 0.5]], 14, 0.6);
      for (let k = 0; k < 4; k += 1) m.paint.bar([-2.5, 1.2 + Math.cos(k * 0.785) * 0.42, z + Math.sin(k * 0.785) * 0.42], [-2.5, 1.2 - Math.cos(k * 0.785) * 0.42, z - Math.sin(k * 0.785) * 0.42], 0.05, 0.06, [0.5, 0.08, 0.06]);
      m.glow.box(-1.05, 1.9, z - 0.1, -1, 2.1, z + 0.1, [0.4, 1.6, 0.5]);
    });
  });

  // Drips, everywhere, all the time.
  const drips = Array.from({ length: kit.high ? 26 : 12 }, (_, i) => {
    const [a, b, c, d, , , crown] = [...VAULTS, [-14, -4, 14, 4, '', 0, HALL]][i % (VAULTS.length + 1)];
    return [a + (c - a) * (0.25 + rand() * 0.5), b + (d - b) * (0.25 + rand() * 0.5), crown - 0.4, rand()];
  });
  const drop = new Batch();
  drop.box(-0.012, 0, -0.012, 0.012, 0.42, 0.012, [0.5, 0.62, 0.46]);
  const water = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.6 });
  drips.forEach(([x, z, top, seed]) => {
    const mesh = drop.mesh(water);
    mesh.castShadow = false;
    kit.scene.add(mesh);
    kit.tick((time) => {
      const t = (time * 0.55 + seed * 3) % 1.4;
      mesh.position.set(x, Math.max(-0.5, top - 5.4 * t * t), z);
    });
  });
}

// The locals. Lines are laid out as [x, z, what to do there].
const RIDERS = [
  {
    kind: 'gator', name: 'Drainpipe', look: 'mud', size: 1.25, pace: 11, line: [[-31, -39], [-29, -47.4, 'lip'], [-24, -30.6, 'lip'], [-18, -47.4, 'lip'], [-14, -30.6, 'lip'], [-20, -47.4, 'lip'], [-27, -30.6, 'lip']],
  },
  {
    kind: 'gator', name: 'Lil Chomp', look: 'moss', size: 0.62, pace: 10, line: [[-14, -39], [-14, -47.4, 'lip'], [-20, -30.6, 'lip'], [-26, -47.4, 'lip'], [-31, -30.6, 'lip'], [-25, -47.4, 'lip'], [-19, -30.6, 'lip']],
  },
  {
    kind: 'gator', name: 'Duchess', look: 'croc', size: 1.1, pace: 12, line: [[30, -39], [29, -47.4, 'lip'], [24, -30.6, 'lip'], [18, -47.4, 'lip'], [14, -30.6, 'lip'], [20, -47.4, 'lip'], [27, -30.6, 'lip']],
  },
  {
    kind: 'turtle', name: 'Half Shell', pace: 10, line: [[14, -39], [14, -30.6, 'lip'], [20, -47.4, 'lip'], [26, -30.6, 'lip'], [31, -47.4, 'lip'], [24, -30.6, 'lip'], [18, -47.4, 'lip']],
  },
  {
    kind: 'gator', name: 'Sludge', look: 'dark', size: 1.15, pace: 9, line: [[-19, 2], [-16, 19, 'lip'], [-3, 12], [8, 15], [16, 19, 'lip'], [19.5, 2], [19.5, -8], [16, -19, 'lip'], [3, -12], [-8, -15], [-16, -19, 'lip'], [-19.5, -6]],
  },
  {
    kind: 'gator', name: 'Moss', look: 'moss', size: 0.95, pace: 13.7, line: [[8.7, 16.5], [8.3, 9.3], [7.7, 5.2, 'hop'], [8.9, -10.5], [12.7, -11.7], [18.4, -4.8], [18.1, 6.9], [13.7, 14.3]],
  },
  {
    kind: 'snake', name: 'Noodle', pace: 8.5, line: [[-17.8, 9], [-12.3, 6.5], [-9.6, 6.3, 'grind'], [10.6, -6.2], [14.3, -8.2], [19.7, -4.8], [21.3, 7.9], [7.9, 13.2], [-9, 16.2]],
  },
  {
    kind: 'gator', name: 'Outfall Annie', look: 'mud', size: 1.05, pace: 12.5, line: [[-45, 0], [-45, 24], [-40, 34], [-30.6, 34], [-10, 33], [0, 32], [10, 33], [32, 33.4], [42, 32], [44, 14], [44, 0], [41, -14], [42, -34], [33, -39], [0, -38], [-33, -39], [-42, -34], [-40.6, -14]],
  },
  {
    kind: 'iguana', name: 'Iggy', pace: 9, line: [[-39, -11], [-43.6, -18.5, 'hop'], [-46, -25], [-53.4, -21, 'lip'], [-44, -13], [-53.4, -15, 'lip'], [-42, -26]],
  },
  {
    kind: 'gator', name: 'Culvert', look: 'dark', size: 1, pace: 10, line: [[43, -33], [43, -28], [43, -22.6, 'hop'], [43, -8], [41, 0], [38.4, -9], [38.4, -27]],
  },
  {
    kind: 'turtle', name: 'Lil Snapper', size: 0.75, pace: 8.5, line: [[16, 41.8], [21.5, 47.4, 'lip'], [27, 42.4], [35.6, 45.6], [40, 43], [34, 41.8]],
  },
  {
    kind: 'gator', name: 'Tadpole', look: 'croc', size: 0.55, pace: 9.5, line: [[-12, 42.6], [-20, 47.4, 'lip'], [-26, 42.6], [-31, 47.4, 'lip'], [-24, 42.4]],
  },
  {
    kind: 'iguana', name: 'Verde', size: 1.15, pace: 10, line: [[-39.4, 8], [-40, 22], [-45, 28], [-53.4, 21, 'lip'], [-44, 14], [-53.4, 13, 'lip'], [-42, 6]],
  },
];

export const sewers = {
  id: 'sewers',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  people: {
    count: 9,
    spots: [
      [-4, -24, 'phone'], [4, -26, 'photo', 0, 0], [-30, 3, 'talk'], [30, -3, 'phone'], [-19, 9, 'photo', 0, 0], [20, 1, 'talk'],
      [-40, 0, 'photo', -46, -14], [44, 0, 'phone'], [4, 27, 'read'], [-42, 34, 'talk'], [42, -34, 'photo', 22, -39], [-41, -36, 'phone'], [10, 33, 'talk'], [-10, 32, 'phone'],
      [46, 42, 'photo', 53, 34],
    ],
  },
  riders: RIDERS,
  build,
  mask,
  paint,
  dress,
  landmarks: ['pumps'],
  damp: 0.9,
  loading: 'Holding your nose',
  title: [0, 0, 14, Math.PI],
  treeline: null,
  mood: {
    sun: [0.22, 1, 0.3],
    light: 0xffd694,
    strength: 1.7,
    above: 0xa2ceb2,
    below: 0x7c4a70,
    ambient: 1.5,
    haze: 0x1c3a30,
    fog: [14, 110],
    air: 'firefly',
    low: [0.13, 0.13, 0.07],
    high: [0.05, 0.07, 0.04],
    glow: [0.3, 0.32, 0.16],
    clouds: [[0.08, 0.1, 0.06], [0.2, 0.24, 0.13]],
    exposure: 1,
  },
};
