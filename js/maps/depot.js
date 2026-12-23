// Depot Park in the morning mist: the old railway depot and its last train, the
// big pond with a boardwalk through it, the playground under the smokestack,
// the Blue Grotto splash pad and the Cade Museum.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial,
} from '../../vendor/three.module.min.js';
import {
  flat, flatRoof, gable, place, windowWall,
} from '../buildings.js';
import {
  backdrop, boardwalk, noticeBoard, perimeter, timber,
} from '../scenery.js';
import { mulberry } from '../textures.js';
import {
  banks, shallows, surface, within,
} from '../water.js';
import {
  World, N, S, E, W,
} from '../world.js';

const DECK = 0.5;
const LEVEL = -0.32;
const DOCK = 1; // the loading platform
const SHORE = [
  [-36, -14], [-27, -20], [-13, -22], [3, -21], [17, -23], [30, -19], [39, -10], [42, 3], [39, 15], [31, 24],
  [17, 28], [3, 26], [-11, 29], [-24, 26], [-34, 18], [-40, 7], [-40, -4],
];
const CENTRE = [0, 3];
const inPond = within(SHORE);
const PAD = [51.5, -13, 8]; // the splash pad
const JETS = [[0, 0], [3.2, 0], [-3.2, 0], [0, 3.2], [0, -3.2], [2.3, 2.3], [-2.3, 2.3], [2.3, -2.3], [-2.3, -2.3], [5.6, 1.5], [-5.6, -1.5], [1.5, -5.6], [-1.5, 5.6]];

// How far a point is from the edge of the pond.
const toShore = (x, z) => Math.min(...SHORE.map(([ax, az], i) => {
  const [bx, bz] = SHORE[(i + 1) % SHORE.length];
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}));

function build() {
  const world = new World('depot', {
    x0: -62, x1: 62, z0: -58, z1: 58,
  });
  world.turf = 8;
  world.isWater = inPond;
  world.shore = SHORE;
  world.lawn = {
    x0: -60, x1: 60, z0: 32, z1: 56,
  };
  world.isGrass = (x, z) => {
    if (inPond(x, z)) return false;
    if (z > 34) return Math.abs(z - 45) > 3.4 && Math.abs(x) < 49 && toShore(x, z) > 7.4 && Math.abs(x + 14) > 2.6;
    return Math.abs(x) > 44 && Math.abs(x) < 61 && z > 0 && z < 30 && Math.abs(x) < 58 && Math.abs(z - 20) > 3 && Math.abs(z - 5.5) > 3;
  };

  // --- The depot, its platform, and the train that never left ------------------
  world.box(-31, -50, 30, 11, 7, { look: 'depot' });
  world.ledge(-31, -42, 30, 5, DOCK, { mat: 'wood', name: 'Loading Dock' });
  world.ramp(-49, -42, 5, 6, 0, DOCK, E, { mat: 'wood' });
  world.ramp(-14, -42, 5, 4, 0, DOCK, W, { look: 'stairs', steps: 6 });
  world.rail([-17, DOCK + 0.75, -42], [-11, 0.65, -42], 'rail', 'Platform Handrail');
  world.climb('All aboard', -44, -33.4, E, 3.3, {
    rise: 2.7, run: 11, first: 6.5, gap: 5.2, second: 8.6, step: 0.5, look: 'car',
  });
  world.ledge(-0.5, -33.4, 9, 3.3, 1.1, { look: 'flatcar', railKind: 'ledge', name: 'Flatcar' });
  world.ramp(7, -33.4, 3.3, 6, 0, 1.1, W, { mat: 'wood' });
  world.rail([-5, 1.75, -33.4], [4, 1.75, -33.4], 'rail', 'Stake Rail');

  // --- The playground, under the smokestack ----------------------------------------
  world.box(3, -50, 2.6, 2.6, 15, { look: 'stack' });
  world.box(-7, -51, 5, 5, 2.4, { look: 'castle' });
  world.ramp(-7, -45.4, 3, 6.2, 0, 2.4, N, { look: 'slide' });
  world.box(10.5, -47.5, 2.2, 6.4, 1.5, { look: 'engine' });
  world.ledge(10.5, -42.6, 1.4, 3, 0.7, { look: 'tender', name: 'Little Train' });
  world.quarter(-0.5, -56.2, 21, 2.3, N, { mat: 'concrete', deck: 0.6, name: 'Playground Coping' });

  // --- The Cade Museum ----------------------------------------------------------------
  world.box(38, -50, 34, 14, 10, { look: 'cade' });
  world.ledge(38, -40.8, 16, 4.4, 0.8, { mat: 'concrete', name: 'Cade Stoop' });
  world.ramp(38, -37.4, 10, 2.4, 0, 0.8, N, { look: 'stairs', steps: 5 });
  [31, 45].forEach((x) => world.rail([x, 1.35, -39.6], [x, 0.6, -35.8], 'rail', 'Cade Handrail'));
  world.ledge(24, -37, 0.9, 9, 0.5, { mat: 'concrete', name: 'Museum Wall' });
  world.ledge(52, -36, 0.9, 9, 0.5, { mat: 'concrete', name: 'Museum Wall' });

  // --- The Blue Grotto splash pad --------------------------------------------------
  world.quarter(59.3, -13, 16, 2.6, E, { mat: 'concrete', deck: 0.8, name: 'Grotto Coping' });
  world.box(45.4, -21.8, 2.8, 2.4, 1.4, { look: 'rock', yaw: 0.5 });
  world.box(46, -4.4, 2.4, 2.2, 1.2, { look: 'rock', yaw: 1.1 });

  // --- Round the pond ----------------------------------------------------------------
  [[-21, -26.6], [9, -27.6], [34, -24.8]].forEach(([x, z], i) => {
    world.ledge(x, z, 10, 0.6, 0.5, { mat: 'wall', name: 'Pond Wall', yaw: [0.18, 0, -0.7][i] });
  });
  [[-46.5, -14], [-46.5, 2]].forEach(([x, z]) => world.ledge(x, z, 0.7, 4.4, 0.46, { look: 'bench', railKind: 'bench', name: 'Promenade Bench' }));
  world.ledge(-4, -26.8, 4.4, 0.7, 0.46, { look: 'bench', railKind: 'bench', name: 'Promenade Bench' });
  const deck = (x, z, w, d) => world.box(x, z, w, d, DECK, { look: 'boards' });
  const rail = (a, b, name = 'Boardwalk Rail') => world.rail([a[0], DECK + 0.62, a[1]], [b[0], DECK + 0.62, b[1]], 'timber', name);
  world.ramp(-14, 31.8, 3.8, 3.2, 0, DECK, N, { mat: 'wood' });
  deck(-14, 20.6, 3.8, 19.2);
  deck(-8, 5.4, 16, 11.2);
  deck(7.5, 5.5, 15, 3.8);
  deck(30.6, 5.5, 22.4, 3.8);
  world.ramp(43.4, 5.5, 3.8, 3.2, 0, DECK, W, { mat: 'wood' });
  rail([-15.8, 12], [-15.8, 28]);
  rail([-15.8, 0.6], [-15.8, 10.4]);
  rail([3, 7.2], [14.6, 7.2]);
  rail([22, 7.2], [39, 7.2]);
  world.rail([-4.6, 1, -0.6], [-3.4, 0.8, -20.2], 'log', 'Fallen Pine');
  // The dock everybody wants: on its own in the water, a jump from the corner.
  world.box(-2.4, 17.4, 5.4, 4.6, DECK + 0.6, { look: 'boards' });
  world.gaps.push({
    id: 'boards', name: 'Mind the ducks', points: 700, from: [4, 15.4, 3, 8], minY: DECK, to: [19, 28, 3, 8], maxY: DECK + 0.1,
  }, {
    id: 'boards', name: 'Mind the ducks', points: 700, from: [19, 28, 3, 8], minY: DECK, to: [4, 15.4, 3, 8], maxY: DECK + 0.1,
  });

  // --- The rail trail, along the south -----------------------------------------------
  world.quarter(-57, 45, 15, 2.8, W, { mat: 'concrete', name: 'Trail Coping' });
  world.quarter(57, 45, 15, 2.8, E, { mat: 'concrete', name: 'Trail Coping' });
  [[-40, -24], [-4, 12], [22, 38]].forEach(([a, b]) => world.rail([a, 0.95, 49.6], [b, 0.95, 49.6], 'fence', 'Trail Fence'));
  world.pyramid(-29, 45, 7, 5, 0.9, 2.3, { mat: 'concrete' });
  world.pyramid(29, 45, 7, 5, 0.9, 2.3, { mat: 'concrete' });
  world.ledge(3, 41, 5, 0.7, 0.46, { look: 'bench', railKind: 'bench', name: 'Trail Bench' });
  world.ramp(-50.4, 26, 5, 4, 0, 1.3, S, { mat: 'wood' });
  world.ramp(50.4, 26, 5, 4, 0, 1.3, S, { mat: 'wood' });

  const tree = (kind, x, z, s, yaw, y = 0, trunk = 0.9) => {
    world.props.push({
      kind, x, y, z, s, yaw,
    });
    if (trunk) world.box(x, z, trunk, trunk, 5, { look: 'none', yaw });
  };
  [[-55, 32, 1.05], [-42, 53, 1.15], [-18, 54, 1], [16, 54, 1.1], [44, 53, 1.05], [55, 30, 0.95], [-55, -8, 0.9], [18, 36.6, 0.9], [-38, 36, 1]].forEach(([x, z, s], i) => tree('oak', x, z, s, i * 1.9));
  [[-33, 11, 1], [-29, 19.6, 0.85], [-35, 1, 0.9], [33, 16, 1], [26, 21, 0.85], [10, 23.6, 0.95], [-6.4, 23.6, 0.8], [35.6, -7, 0.85], [24, -15.6, 0.8]].forEach(([x, z, s], i) => tree('cypress', x, z, s, i * 1.3, -0.35, 0.8));
  [[22, -31.6], [54, -29], [-57, -24]].forEach(([x, z], i) => tree('palm', x, z, 1, i, 0, 0.5));
  [[-46.6, -30], [-20, -29.4], [16, -31], [46.4, -28.6], [-46.8, 12], [47, 13], [-22, 35.4], [10, 34], [-46, 40.4], [46, 40.4]].forEach(([x, z]) => {
    world.props.push({
      kind: 'lamp', x, z,
    });
    world.box(x, z, 0.3, 0.3, 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, line, disc, shape, GRASS, CONC, BRICK, WATER,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-62.6, -58.6, 62.6, -26, CONC);
  rect(-47, -47.6, -10, -39, BRICK);
  rect(20, -44, 56, -28, BRICK);
  rect(-62.6, -26, -43, 0, CONC);
  rect(42, -26, 62.6, -1, CONC);
  // The promenade, a smooth ribbon all the way round the water.
  const ring = SHORE.map(([x, z]) => {
    const l = Math.hypot(x - CENTRE[0], z - CENTRE[1]);
    return [x + ((x - CENTRE[0]) / l) * 3.6, z + ((z - CENTRE[1]) / l) * 3.6];
  });
  line([...ring, ring[0], ring[1]], 7.4, CONC);
  line([[-62.6, 45], [62.6, 45]], 6.6, CONC);
  line([[-62.6, 20], [-40, 20]], 6, CONC);
  line([[62.6, 20], [40, 20]], 6, CONC);
  line([[40, 5.5], [62.6, 5.5]], 5.6, CONC);
  line([[-14, 28], [-14, 45]], 5, CONC);
  rect(-62.6, 30, -58, 58.6, CONC);
  rect(58, 0, 62.6, 58.6, CONC);
  rect(-62.6, 34, -48.8, 58.6, CONC);
  rect(48.8, 34, 62.6, 58.6, CONC);
  disc(PAD[0], PAD[1], PAD[2], CONC);
  shape(SHORE, WATER);
}

function paint({
  g, X, L, rect, line, disc, text,
}) {
  // Tracks under the train, and the gravel they lie in.
  rect(-62.6, -35.6, 62.6, -31.2, 'rgba(88,78,66,0.85)');
  for (let x = -62; x < 62; x += 0.85) rect(x, -35, x + 0.34, -31.8, 'rgba(48,34,24,0.9)');
  [-34.2, -32.6].forEach((z) => line([[-62.6, z], [62.6, z]], 0.13, 'rgba(150,140,128,0.95)'));
  // The splash pad: rings of blue, like looking down a spring.
  ['#2c5668', '#35697a', '#3f7d8a', '#5b98a0', '#2f6072'].forEach((c, i) => disc(PAD[0], PAD[1], PAD[2] - i * 1.5, c));
  const rand = mulberry(19);
  for (let i = 0; i < 60; i += 1) {
    const a = rand() * 6.28;
    const r = Math.sqrt(rand()) * 7;
    disc(PAD[0] + Math.cos(a) * r, PAD[1] + Math.sin(a) * r, 0.05 + rand() * 0.16, 'rgba(214,226,214,0.5)');
  }
  JETS.forEach(([x, z]) => disc(PAD[0] + x, PAD[1] + z, 0.16, '#1b2a30'));
  // Playground rubber, in colours that were once brighter.
  ['#a8553a', '#c79b43', '#4d6674', '#7f8a52'].forEach((c, i) => disc(-6 + i * 5.4, -47 + (i % 2) * 2.4, 4.3 - (i % 2) * 0.8, c));
  // Water marks where the outfall runs down to the pond.
  const run = g.createLinearGradient(X(-62), 0, X(-40), 0);
  run.addColorStop(0, 'rgba(42,54,28,0.85)');
  run.addColorStop(1, 'rgba(42,54,28,0.3)');
  g.fillStyle = run;
  g.fillRect(X(-62), X(18.8), L(23), L(2.4));
  for (let x = -58; x < 60; x += 5) line([[x, 45], [x + 2.4, 45]], 0.13, 'rgba(199,155,67,0.85)');
  text('RAIL TRAIL', -8, 43.4, 1.1, 0, 'rgba(230,218,192,0.75)', "'Permanent Marker', Impact, sans-serif");
}

const CREAM = [0.62, 0.55, 0.4];
const TRIM = [0.16, 0.22, 0.17];
const RUST = [0.36, 0.13, 0.07];

// Long, low and wide in the eaves, as old depots are.
function depotHouse({ m, sign }, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  place(m, s.x, 0, s.z, 0);
  m.brick.box(-hw, 0, -hd, hw, 1.1, hd, 0.8, { top: false });
  // Weatherboards.
  for (let i = 0; i < 16; i += 1) m.plaster.box(-hw + 0.02, 1.1 + i * 0.22, -hd + 0.02, hw - 0.02, 1.1 + i * 0.22 + 0.21, hd - 0.02 - (i % 2) * 0.012, CREAM.map((v) => v * (0.88 + ((i * 7) % 5) * 0.05)), { top: false });
  [[0, hd], [Math.PI, hd]].forEach(([yaw, out]) => {
    place(m, s.x, 0, s.z, yaw);
    for (let i = 0; i < 6; i += 1) {
      const x = -hw + (s.w * (i + 0.5)) / 6;
      if (i % 2) {
        // Freight doors, one of them rolled open.
        m.paint.box(x - 1.5, 1, out, x + 1.5, 4.1, out + 0.06, TRIM);
        flat(m.dark, x - 1.35, 1, x + 1.35, 3.95, out + 0.07, 0.7);
        if (i !== 3) for (let k = 0; k < 6; k += 1) m.wood.box(x - 1.35 + k * 0.45, 1.02, out + 0.07, x - 0.92 + k * 0.45, 3.95, out + 0.11, [0.42, 0.2, 0.12]);
      } else {
        [-0.75, 0.75].forEach((k) => {
          m.paint.box(x + k - 0.62, 1.7, out, x + k + 0.62, 3.8, out + 0.07, TRIM);
          flat(m.glass, x + k - 0.5, 1.82, x + k + 0.5, 3.68, out + 0.08);
          m.paint.box(x + k - 0.03, 1.8, out + 0.08, x + k + 0.03, 3.7, out + 0.1, TRIM);
          m.paint.box(x + k - 0.5, 2.7, out + 0.08, x + k + 0.5, 2.76, out + 0.1, TRIM);
        });
      }
    }
    // Brackets holding up the eaves.
    for (let i = 0; i <= 6; i += 1) {
      const x = -hw + 0.2 + ((s.w - 0.4) * i) / 6;
      m.wood.bar([x, 3.3, out], [x, 4.5, out + 2.1], 0.14, 0.18, TRIM);
      m.wood.bar([x, 4.55, out], [x, 4.55, out + 2.5], 0.14, 0.16, TRIM);
    }
  });
  gable(m, s, 4.62, 3.2, 'x', 2.6);
  place(m, s.x, 0, s.z + hd + 2.6, 0);
  m.wood.box(-4.6, 4.8, 0, 4.6, 5.7, 0.1, [0.2, 0.26, 0.2], { bottom: true });
  sign('GAINESVILLE', 0, 5.25, 0.12, 8, 0.72, '#e6dac0', { font: '800 92px Rockwell, Georgia, serif' });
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
  const GREEN = [0.13, 0.22, 0.16];
  m.paint.box(-1, 0.45, -3.1, 1, 0.75, 3.1, RUST, { bottom: true });
  m.paint.tube([[0, 1.05, -2.9, 0.62], [0, 1.05, 0.7, 0.62]], 16, GREEN);
  m.paint.box(-0.95, 0.75, 0.7, 0.95, 2.6, 2.9, GREEN, { bottom: true });
  m.paint.box(-1.15, 2.6, 0.5, 1.15, 2.75, 3.1, RUST, { bottom: true });
  [-0.97, 0.97].forEach((x) => m.dark.box(x - 0.01, 1.6, 1.1, x + 0.01, 2.35, 2.5, 0.8));
  m.dark.tube([[0, 1.6, -2.3, 0.18], [0, 2.3, -2.3, 0.2], [0, 2.45, -2.3, 0.32]], 12, 1.5);
  m.paint.tube([[0, 1.6, -1, 0.24], [0, 1.95, -1, 0.05]], 12, [0.6, 0.42, 0.12]);
  [-2.3, -1.1, 0.1, 1.9].forEach((z, i) => [-1, 1].forEach((k) => m.dark.tube([[k * 0.98, 0.45, z, i === 3 ? 0.45 : 0.36], [k * 1.1, 0.45, z, i === 3 ? 0.45 : 0.36]], 14, 1.8)));
  const tender = at('tender');
  place(m, tender.x, 0, tender.z, 0);
  m.paint.box(-0.7, 0.3, -1.5, 0.7, 0.7, 1.5, RUST, { bottom: true });
  [-0.9, 0.9].forEach((z) => [-1, 1].forEach((k) => m.dark.tube([[k * 0.68, 0.28, z, 0.28], [k * 0.78, 0.28, z, 0.28]], 12, 1.8)));
}

// White, curved, and sure of itself.
function cade({ m, sign }, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const WHITE = [0.8, 0.78, 0.72];
  place(m, s.x, 0, s.z, 0);
  m.plaster.box(-hw, 0, -hd, hw, s.top, hd - 1.2, WHITE, { foot: 0.8 });
  place(m, s.x, 0, s.z + hd - 1.2, 0);
  windowWall(m, {
    x0: -hw + 5, x1: hw - 9, y0: 0.6, y1: 8.2, cols: 7, rows: 2, w: 2.4, h: 3, sill: 0.4, wall: 'plaster', lintel: false,
  });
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

function dress(kit, world) {
  const { m, sign } = kit;
  let cars = 0;
  world.solids.forEach((s) => {
    if (s.look === 'boards') boardwalk(m, s);
    if (s.look === 'depot') depotHouse(kit, s);
    if (s.look === 'cade') cade(kit, s);
    if (s.look === 'carRamp') gangplank(m, s);
    if (s.look === 'car') {
      cars += 1;
      car(m, sign, s, cars === 1);
    }
    if (s.look === 'flatcar') {
      place(m, s.x, 0, s.z, 0);
      m.wood.box(-s.w / 2, s.top - 0.22, -s.d / 2, s.w / 2, s.top, s.d / 2, 0.7, { bottom: true });
      m.dark.box(-s.w / 2, s.top - 0.45, -s.d / 2 + 0.3, s.w / 2, s.top - 0.22, s.d / 2 - 0.3, 1.5, { bottom: true });
      [-3.3, 3.3].forEach((x) => [-0.5, 0.5].forEach((o) => [-1, 1].forEach((k) => m.dark.tube([[x + o, 0.36, k * 0.75, 0.36], [x + o, 0.36, k * 0.95, 0.36]], 14, 1.7))));
    }
  });
  timber(m, world);
  playground(kit, world);
  fountains(kit);
  banks(kit, SHORE, CENTRE);
  surface(kit, {
    x: 1, z: 3, w: 90, d: 62, y: LEVEL, down: [0.035, 0.085, 0.075], across: [0.36, 0.42, 0.38],
  });
  shallows(kit, SHORE, CENTRE, LEVEL, { reeds: 34, pads: 420 });
  noticeBoard(kit, -44, 32.4, N, [['DEPOT PARK', 1.46, 0.36], ['Please do not ride the otter', 1.04, 0.18]]);
  noticeBoard(kit, 44.6, -30, S, [['BLUE GROTTO', 1.46, 0.34], ['No diving. No gators.', 1.04, 0.18]]);
  noticeBoard(kit, -52, -36.6, E, [['ALL ABOARD', 1.46, 0.36], ['Last train: 1970-something', 1.04, 0.18]]);
  // Steel hoops over the splash pad, and the limestone it is named for.
  place(m, PAD[0], 0, PAD[1], 0.4);
  [-3.4, 0, 3.4].forEach((z, i) => {
    const hoop = [];
    for (let k = 0; k <= 16; k += 1) hoop.push([Math.cos((k / 16) * Math.PI) * (4.6 - i * 0.5), Math.sin((k / 16) * Math.PI) * (3.6 - i * 0.35), z, 0.09]);
    m.paint.tube(hoop, 9, [[0.16, 0.34, 0.42], [0.24, 0.46, 0.5], [0.4, 0.56, 0.55]][i], { cap: false });
  });
  perimeter(m, world);
  backdrop(m, 0, [[-60, -92, 40, 20, 9, 'S'], [6, -96, 46, 18, 11, 'S'], [70, -90, 34, 18, 8, 'S'], [104, 0, 20, 50, 9, 'W'], [-104, 6, 20, 54, 10, 'E']]);
  flatRoof(m, world.solids.find((s) => s.look === 'cade'), 10);
}

export const depot = {
  id: 'depot',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-56, -30], [0, -27], [52, -30], [54, 0], [52, 34], [20, 42], [-14, 42], [-50, 36], [-54, 0]], 0],
    ['scooter', [[48, 32], [52, 2], [48, -28], [0, -29], [-50, -28], [-50, 2], [-48, 34], [-14, 41], [14, 41]], 0.45],
    ['board', [[-52, -24], [-46, 0], [-50, 30], [-30, 38], [-50, 44], [-56, 0]], 0.3],
    ['bike', [[-40, 54], [0, 54], [40, 54], [56, 30], [56, -26], [0, -24], [-54, -26], [-56, 30]], 0.7],
  ],
  people: {
    count: 34,
    spots: [
      [-31, -36.6, 'photo', -20, -33.4], [-52, -40, 'phone'], [-12, -38, 'talk'], [4, -40, 'talk'], [16, -44, 'photo', 3, -50], [38, -33, 'talk'],
      [27, -33, 'phone'], [48, -31, 'coffee'], [44, -25, 'photo', 51, -13], [42.4, -14, 'talk'], [51, -2.6, 'phone'], [-6, 6, 'photo', 0, -20],
      [-11, 8, 'talk'], [-46, -6, 'read'], [-45.4, 8, 'talk'], [46.6, 9, 'phone'], [-20, 33, 'phone'], [2, 32.4, 'photo', 0, 5], [24, 32, 'talk'],
      [-40, 45, 'coffee'], [12, 45, 'talk'], [42, 46, 'phone'], [-10, -28.4, 'photo', 0, 5], [14, -31, 'read'], [-44, -24, 'talk'],
    ],
  },
  build,
  mask,
  paint,
  dress,
  landmarks: ['boards', 'depot', 'car', 'carRamp', 'flatcar', 'cade', 'stack', 'castle', 'slide', 'engine', 'tender'],
  loading: 'Feeding the otter',
  title: [-31, 1, -42, 0],
  treeline: [92, 90],
  mood: {
    sun: [0.74, 0.46, 0.5],
    light: 0xffe2b4,
    strength: 3.5,
    above: 0xbfd6dc,
    below: 0x5f6b4c,
    ambient: 1.25,
    haze: 0xc6d0be,
    fog: [46, 260],
    low: [0.74, 0.79, 0.7],
    high: [0.3, 0.46, 0.52],
    glow: [1, 0.9, 0.66],
    clouds: [[0.62, 0.68, 0.68], [1.16, 1.14, 1.02]],
    exposure: 1.02,
    air: 'mist',
  },
};
