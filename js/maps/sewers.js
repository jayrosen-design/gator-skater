// The sewers under everything: four tunnels round a great hall, an island in
// the hall with lit water round it, a canal with one long pipe over it, and the
// swamp coming back in through a wall. Nobody gets wet who did not jump.
import {
  World, N, S, E, W,
} from '../world.js';
import {
  BANKS, BERM, BERMS, BRIDGE, CANAL, CHAMBERS, COLUMNS, DECK, DEN, GRATED, HALL, HIGH, ISLAND, isWater, KERB, LEAP, MASS, RAIL, RIM, ROOTS, SHORE, SKIRT, TALL, VAULTS,
} from './sewers-plan.js';
import { dress, paint } from './sewers-dress.js';

const [SW, NE] = [-Math.PI / 4, (Math.PI * 3) / 4];

function build() {
  const world = new World('sewers', {
    x0: -54, x1: 54, z0: -48, z1: 48,
  });
  world.isWater = isWater;
  MASS.forEach(([a, b, c, d]) => world.box((a + c) / 2, (b + d) / 2, c - a, d - b, 14, { look: 'none' }));
  VAULTS.forEach(([a, b, c, d, axis, spring, crown, zone]) => world.room(zone, a, b, c, d, crown, { bare: true, arch: { axis, spring } }));
  CHAMBERS.forEach(([a, b, c, d, zone]) => world.room(zone, a, b, c, d, TALL, { bare: true }));
  world.room('cistern', -24, -20, 24, 20, HALL, { bare: true });
  world.room('den', 11, 20, 29, 30, DEN, { bare: true });
  // The floor of the island is a sheet of its own.
  world.terrain = [[-450, -450, 450, 450, 0], [-ISLAND, -ISLAND, ISLAND, ISLAND, DECK]];
  // A low kerb with deep water behind it, which lies along `yaw`. Its top leans
  // away from the water, so nobody gets to their feet up there and rolls in.
  const lip = (x, z, long, yaw, top, name) => {
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    world.box(x, z, long, 0.5, top, { yaw, look: 'kerb' });
    world.ramp(x + sin * 0.08, z + cos * 0.08, long, 0.34, top, top + 0.11, yaw, { look: 'kerb' });
    world.rail([x - (cos * long) / 2, top + 0.06, z + (sin * long) / 2], [x + (cos * long) / 2, top + 0.06, z - (sin * long) / 2], 'ledge', name);
  };

  // --- The Main Line: a half pipe either side of the campus shaft --------------
  world.quarter(-22.5, -45.12, 24, 2.6, N, { mat: 'concrete', name: 'Main Line Coping' });
  world.quarter(-22.5, -32.88, 24, 2.6, S, { mat: 'concrete', name: 'Main Line Coping' });
  world.quarter(22.5, -44.82, 24, 3.2, N, { mat: 'concrete', name: 'Deep End Coping' });
  world.quarter(22.5, -33.18, 24, 3.2, S, { mat: 'concrete', name: 'Deep End Coping' });
  [-7.4, 7.4].forEach((x) => world.ledge(x, -25, 0.8, 7, 0.48, { look: 'tiled', railKind: 'bench', name: 'Tiled Bench' }));

  // --- The cistern -------------------------------------------------------------
  const side = ISLAND * 2 * Math.tan(Math.PI / 8);
  [[side, ISLAND * 2, 0], [ISLAND * 2, side, 0], [side, ISLAND * 2, Math.PI / 4], [ISLAND * 2, side, Math.PI / 4]].forEach(([w, d, yaw]) => world.box(0, 0, w, d, DECK, { yaw, look: 'ground' }));
  COLUMNS.forEach(([x, z]) => world.box(x, z, 0.9, 0.9, 14, { look: 'none', yaw: Math.atan2(x, z) }));
  // Up onto it from six of its eight sides: over the bridges and the gratings.
  // `shift` widens a bridge on the side away from the pool, to meet the grating.
  const slope = (yaw, w, shift) => {
    const d = ISLAND + SKIRT / 2;
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    world.ramp(sin * d + cos * shift, cos * d - sin * shift, w, SKIRT, 0, DECK, yaw + Math.PI, { mat: 'stone', look: 'ground' });
  };
  [[N, -1], [S, -1], [E, 1], [W, 1]].forEach(([yaw, k]) => slope(yaw, BRIDGE + 4.8, k * 0.85));
  [SW, NE].forEach((yaw) => slope(yaw, 9.6, 0));
  // The other two sides look out over the pools.
  [1, -1].forEach((k) => {
    const out = k > 0 ? Math.PI / 4 : (-Math.PI * 3) / 4;
    const slant = (d, s) => [k * (d + s) * Math.SQRT1_2, k * (d - s) * Math.SQRT1_2];
    const railing = (x, z, w, d, yaw, top, name) => world.ledge(x, z, w, d, top, { yaw, look: 'railing', name });
    lip(...slant(ISLAND - 0.25, 0), LEAP, out, RIM, 'Leap Lip');
    lip(...slant(SHORE + 0.25, 0), LEAP, out + Math.PI, KERB, 'Leap Lip');
    [[ISLAND - 0.25, side, HIGH], [SHORE + 0.25, 8.8, RAIL]].forEach(([d, long, top]) => {
      [-1, 1].forEach((i) => railing(...slant(d, (i * (long + LEAP)) / 4), (long - LEAP) / 2, 0.5, out, top, 'Pool Rail'));
    });
    const long = SHORE + 0.6 - ISLAND + 0.5;
    const mid = k * (ISLAND - 0.5 + long / 2);
    railing(k * (BRIDGE + 0.23), mid, 0.46, long, 0, HIGH, 'Bridge Rail');
    railing(mid, k * (BRIDGE + 0.23), long, 0.46, 0, HIGH, 'Bridge Rail');
    railing(k * 3.95, k * (SHORE + 0.25), 1.3, 0.5, 0, RAIL, 'Pool Rail');
    railing(k * (SHORE + 0.25), k * 3.95, 0.5, 1.3, 0, RAIL, 'Pool Rail');
  });
  ROOTS.forEach(([a, b]) => world.rail(a, b, 'log', 'The Big Root'));
  // Off the island or onto it, over either pool. No hop that stays on the island
  // counts. The take-off is in two halves, each with a straight run at the water.
  [1, -1].forEach((k) => {
    const zone = (a, b, c, d) => (k > 0 ? [a, b, c, d] : [-b, -a, -d, -c]);
    const [on, off] = [zone(0.5, 6.6, 0.5, 6.6), zone(4.96, 19, 4.96, 19)];
    const leap = { id: 'pool', name: 'Do not drink it', points: 800 };
    [[0.5, 3.4], [3.4, 6.6]].forEach(([c, d]) => world.gaps.push({
      ...leap, from: zone(0.5, 6.6, c, d), minY: DECK - 0.1, to: off, maxY: KERB + 0.2,
    }));
    world.gaps.push({
      ...leap, from: off, minY: -0.1, to: on, maxY: RIM + 0.2,
    });
  });
  [[-16, N, -17.3], [16, N, -17.3], [-16, S, 17.3]].forEach(([x, yaw, z]) => {
    world.quarter(x, z, 14, 2.2, yaw, { mat: 'stone', name: 'Cistern Coping' });
  });

  // --- The Roots, down the west side ---------------------------------------------
  world.quarter(-51.3, -18.5, 17, 2.2, W, { mat: 'wood', name: 'Root Coping' });
  world.quarter(-51.3, 18.5, 17, 2.2, W, { mat: 'wood', name: 'Root Coping' });
  world.ramp(-52.5, 0, 13, 3, 0, 1.2, W, { look: 'mud', mat: 'mud' });
  world.pyramid(-43.6, -18.5, 6, 6, 1, 2.3, { look: 'mud', mat: 'mud' });
  world.rail([-40, 0.7, -28], [-38.4, 1.3, -10], 'log', 'Cypress Root');
  world.rail([-46.6, 0.7, 10], [-42, 1.4, 27], 'log', 'Cypress Root');
  world.ledge(-37, 18.5, 1.6, 12, 0.55, { look: 'moss', name: 'Moss Ledge' });

  // --- What the locals keep in the hall --------------------------------------------
  world.ledge(-21.2, 12.6, 0.8, 3.6, 0.9, { look: 'desk', name: 'Lost Property' });
  world.box(-23.55, 12, 0.8, 7, 2.4, { look: 'shelves' });
  world.box(22.4, -11, 1.1, 1.3, 0.92, { look: 'armchair' });

  // --- The canal ----------------------------------------------------------------
  CANAL.forEach(([a, b]) => {
    lip((a + b) / 2, BANKS[0] - 0.25, b - a + 1, S, KERB, 'Canal Kerb');
    lip((a + b) / 2, BANKS[1] + 0.25, b - a + 1, N, KERB, 'Canal Kerb');
    lip(a - 0.25, 38, 2.4, E, KERB, 'Canal Kerb');
    lip(b + 0.25, 38, 2.4, W, KERB, 'Canal Kerb');
    const [near, far] = [[a, b, 30, BANKS[0]], [a, b, BANKS[1], 45]];
    world.gaps.push({
      id: 'canal', name: 'Canal leap', points: 500, from: far, minY: -0.1, to: near, maxY: 0.6,
    }, {
      id: 'canal', name: 'Canal leap', points: 500, from: near, minY: -0.1, to: far, maxY: 0.6,
    });
  });
  // One pipe the whole length of it, up and over all three crossings. Hold on.
  const pipe = [[-34.4, 0.95], ...[-18.5, 0, 18.5].flatMap((x) => [[x - 5.1, 0.95], [x - 2.5, 3], [x + 2.5, 3], [x + 5.1, 0.95]]), [34.4, 0.95]];
  pipe.slice(1).forEach(([b, yb], i) => world.rail([pipe[i][0], pipe[i][1], 38], [b, yb, 38], 'beam', 'Canal Pipe'));
  // Each wall has a crossing in front of its middle, to ride straight at it.
  [-18.5, 18.5].forEach((x) => world.quarter(x, 45.32, 23, 2.2, S, { mat: 'tile', name: 'Canal Coping' }));
  world.ledge(0, 47.2, 6, 0.9, 0.48, { look: 'bench', railKind: 'bench', name: 'Waiting Bench' });

  // --- The den, where the locals live ----------------------------------------------
  world.ledge(12, 25, 0.9, 6, 0.5, { look: 'pallets', name: 'Pallet Ledge' });
  world.ledge(21.4, 25, 0.9, 5, 0.62, { look: 'fridge', name: 'Fridge Ledge' });
  world.ledge(28.5, 25, 0.95, 4.4, 0.5, { look: 'sofa', railKind: 'bench', name: 'The Good Sofa' });

  // --- Pump Street, up the east side -----------------------------------------------
  world.ramp(43, -24.4, 4, 3.4, 0, 1.15, S, { mat: 'wood' });
  world.ramp(43, -12.6, 4, 3.4, 0, 1.15, N, { mat: 'wood' });
  world.ledge(43, -18.5, 4.6, 1.1, 0.8, { look: 'main', railKind: 'beam', name: 'The Main' });
  world.gaps.push({
    id: 'pump', name: 'Under pressure', points: 500, from: [40, 46, -26, -21.5], minY: 0.5, to: [40, 46, -15.5, -8], maxY: 1.4,
  }, {
    id: 'pump', name: 'Under pressure', points: 500, from: [40, 46, -15.5, -11], minY: 0.5, to: [40, 46, -29, -21.5], maxY: 1.4,
  });
  world.ledge(44, 17, 0.9, 9, 0.6, { look: 'spare', railKind: 'beam', name: 'Spare Pipe' });
  world.box(51.6, -18.5, 4.8, 15, 2.6, { look: 'pumps' });
  world.rail([47.6, 0.65, -27], [47.6, 0.65, -10], 'beam', 'Pump Pipe');
  // Wide enough that its middle is clear of the curve of the roof.
  world.climb('Mind the drip', 50.9, 28, N, 5.8, { gap: 4.1, second: 6.3, pipe: 'High Pipe' });

  // --- The outfall ------------------------------------------------------------------
  world.ledge(38.4, 46.6, 3.4, 1.5, 0.6, { look: 'swan', name: 'Swan Boat' });

  // --- The four corners --------------------------------------------------------------
  BERMS.forEach(([i, j]) => {
    const yaw = Math.atan2(i, j);
    const at = (d) => [i * (54 - d * Math.SQRT1_2), j * (48 - d * Math.SQRT1_2)];
    world.ramp(...at(6), 16, 4, 0, BERM, yaw, { mat: 'concrete', look: 'berm' });
    world.box(...at(2), 8.2, 4, BERM, { yaw, mat: 'concrete', look: 'berm' });
    const [x, z] = at(4);
    world.rail([x + j * 2.6, BERM + 0.03, z - i * 2.6], [x - j * 2.6, BERM + 0.03, z + i * 2.6], 'coping', 'Corner Coping');
  });
  return world;
}

function mask({
  rect, shape, CONC, WATER, SLAB, STREET, SETTS, SHELL, TILE, TAR, BRICK,
}) {
  rect(-75, -75, 75, 75, CONC);
  rect(-8, -30, 8, -20, TILE);
  rect(-24, -20, 24, 20, STREET);
  rect(-54, -30, -36, 30, SHELL);
  rect(-36, -7, -24, 7, BRICK);
  rect(-8, 20, 8, 30, SLAB);
  rect(-54, 30, 36, 48, SETTS);
  rect(36, -30, 54, 30, TAR);
  // Pale stone round the water, so that its edge shows from across the hall.
  const eight = (r) => [1, 3, 5, 7, 9, 11, 13, 15].map((k) => [Math.cos((k * Math.PI) / 8), Math.sin((k * Math.PI) / 8)].map((v) => (v * r) / Math.cos(Math.PI / 8)));
  shape(eight(SHORE + 2.6), SLAB);
  shape(eight(SHORE), WATER);
  shape(eight(ISLAND), SLAB);
  CANAL.forEach(([a, b]) => rect(a, BANKS[0], b, BANKS[1], WATER));
  GRATED.forEach((r) => rect(...r, WATER));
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
    kind: 'gator', name: 'Sludge', look: 'dark', size: 1.15, pace: 9, line: [[-19, 2], [-16, 19, 'lip'], [-3, 13], [8, 15], [17, 17], [18, 25], [16, 17], [19.5, 2], [19.5, -8], [16, -19, 'lip'], [3, -13], [-8, -15], [-16, -19, 'lip'], [-19.5, -6]],
  },
  {
    kind: 'gator', name: 'Moss', look: 'moss', size: 0.95, pace: 13.7, line: [[-14, 0], [-4, 0], [2.4, 2.4], [4.2, 4.2, 'hop'], [11, 11], [6, 15.5], [-8, 14.4], [-14, 8]],
  },
  {
    kind: 'snake', name: 'Noodle', pace: 8.5, line: [[-18, 7], [-14.4, 13.2], [-11.4, 11.4, 'grind'], [0, 0], [10, -10], [17, -11], [19, 0], [15, 13], [2, 15], [-9, 12.4], [-13.5, 4]],
  },
  {
    kind: 'gator', name: 'Outfall Annie', look: 'mud', size: 1.05, pace: 12.5, line: [[-45, 0], [-45, 24], [-40, 34], [-30.6, 34], [-10, 33], [0, 32], [10, 33], [32, 33.4], [42, 32], [40.6, 20], [40.6, 0], [38.6, -9], [38.6, -28], [33, -39], [0, -38], [-33, -39], [-42, -34], [-40.6, -14]],
  },
  {
    kind: 'iguana', name: 'Iggy', pace: 9, line: [[-39, -11], [-43.6, -18.5, 'hop'], [-46, -25], [-53.4, -21, 'lip'], [-44, -13], [-53.4, -15, 'lip'], [-42, -26]],
  },
  {
    kind: 'gator', name: 'Culvert', look: 'dark', size: 1, pace: 10, line: [[43, -33], [43, -28], [43, -22.6, 'hop'], [43, -8], [41, 0], [38.4, -9], [38.4, -27]],
  },
  {
    kind: 'turtle', name: 'Lil Snapper', size: 0.75, pace: 8.5, line: [[16, 41.8], [21.5, 47.4, 'lip'], [27, 42.4], [35, 43], [39.4, 42], [34, 41.4]],
  },
  {
    kind: 'gator', name: 'Tadpole', look: 'croc', size: 0.55, pace: 9.5, line: [[-9, 42.6], [-17, 47.4, 'lip'], [-23, 42.6], [-28, 47.4, 'lip'], [-21, 42.4]],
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
      [-40, 0, 'photo', -46, -14], [44, 0, 'phone'], [4, 27, 'read'], [15.4, 27.6, 'talk'], [24.6, 22.4, 'phone'], [-42, 34, 'talk'], [42, -34, 'photo', 22, -39], [-41, -36, 'phone'], [10, 33, 'talk'], [-10, 32, 'phone'],
      [46, 42, 'photo', 53, 34],
    ],
  },
  riders: RIDERS,
  build,
  mask,
  paint,
  dress,
  mirror: [0],
  landmarks: ['pumps', 'kerb', 'railing', 'tiled', 'mud', 'moss', 'pallets', 'fridge', 'sofa', 'main', 'spare', 'berm', 'bench', 'desk', 'shelves', 'armchair', 'swan'],
  damp: [1, 0.385],
  loading: 'Holding your nose',
  title: [0, 0, 14, Math.PI],
  treeline: null,
  mood: {
    sun: [0.07, 1, 0.1], // nearly overhead, so that no wall draws a hard line across a floor
    light: 0xffd694,
    strength: 1.7,
    above: 0xb4bbc2,
    below: 0x74505e,
    ambient: 1.5,
    haze: 0x1f2a30,
    fog: [14, 110],
    air: 'firefly',
    mist: 0.4,
    grade: {
      shades: [-0.014, 0.008, 0.004], lights: [0.014, 0.004, -0.012], punch: 0.28, color: 1.2,
    },
    low: [0.14, 0.12, 0.09],
    sheen: [0.035, 0.034, 0.03], // what a puddle shows when there is no time to mirror anything
    high: [0.055, 0.056, 0.06],
    glow: [0.33, 0.29, 0.19],
    clouds: [[0.09, 0.09, 0.08], [0.22, 0.21, 0.17]],
    exposure: 1,
  },
};
