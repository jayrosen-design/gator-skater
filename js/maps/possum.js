// Possum Creek Skatepark on the night of the big jam, poured in one piece: from
// the start ramp over the fun box to the terrace, down through the vert, round
// the south bank and along the pump line into the bowl. The drawing of it is in
// possum-dress.js.
import { thicket } from '../scenery.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { beside, edge } from './edges.js';
import {
  dress, G, LAMPS, LIP, paint, POOL, ROLLERS, SLAB, SOUTH, TREES, WALKS,
} from './possum-dress.js';
import { BALES, CREEK, LOOS } from './possum-town.js';
import { dropIn, steep } from './pour.js';

const inside = (shape) => (x, z) => shape.every(([ax, az], i) => {
  const [bx, bz] = shape[(i + 1) % shape.length];
  return (bx - ax) * (z - az) - (bz - az) * (x - ax) > 0;
});
const onSlab = inside(SLAB);
const onCourt = inside(WALKS.court);
const onPath = beside(WALKS.path, 2);

function build() {
  const world = new World('possum', {
    x0: -50, x1: 50, z0: -46, z1: 46,
  });
  const concrete = { base: G, mat: 'concrete' };
  world.grade = G;
  world.terrain = [[-450, -450, 450, 450, G]];
  world.turf = 8;
  world.isGrass = (x, z) => z > -33.4 && x < 41 && !onSlab(x, z) && !onCourt(x, z) && !onPath(x, z);

  // --- The bowl, in the north-west corner ------------------------------------------
  dropIn(world, LIP, G, { ...POOL, name: 'Bowl Coping' });
  world.pyramid(...POOL.tongue, POOL.side, POOL.side, G, G / POOL.bank, { yaw: Math.PI / 4, look: 'none' });

  // --- The street course, north-east: everything runs south, off one terrace ----------
  const high = G + 1.2;
  world.box(24, -29.25, 27, 5.5, high, { mat: 'concrete', look: 'terrace' });
  world.ramp(7.5, -29.25, 5.5, 6, G, high, E, { mat: 'concrete' });
  world.ramp(39.5, -29.25, 5.5, 4, G, high, W, { mat: 'concrete' });
  [[13.6, 5.6], [34.4, 6]].forEach(([x, w]) => world.ramp(x, -24.5, w, 4, G, high, N, { mat: 'concrete' }));
  world.ramp(24, -24.7, 8, 3.6, G, high, N, { look: 'stairs', steps: 6 });
  world.rail([24, G + 1.95, -27], [24, G + 0.68, -22.2], 'rail', 'Six Set Rail');
  [19.5, 28.5].forEach((x) => {
    world.ramp(x, -24.7, 1, 3.6, G + 0.5, G + 1.7, N, { mat: 'concrete' });
    world.rail([x, G + 1.76, -26.6], [x, G + 0.54, -22.9], 'ledge', 'Hubba Ledge');
  });
  world.gaps.push({
    id: 'six', name: 'Six set, cleared', points: 600, from: [18, 30, -32, -26.3], minY: G + 1, to: [18, 30, -22.7, -10], maxY: G + 0.5,
  });
  world.rail([14, G + 0.5, -19.6], [14, G + 0.5, -10.6], 'rail', 'Flat Bar');
  world.ledge(34.4, -14.6, 3, 9, G + 0.35, { mat: 'concrete', name: 'Manual Pad' });
  world.pyramid(24, -8.6, 9, 7, G + 1, 2.6, { ...concrete, look: 'kicker', tone: [0.62, 0.3, 0.34] });
  world.rail([19.6, G + 1.55, -8.6], [28.4, G + 1.55, -8.6], 'rail', 'Hip Rail');

  // A king snake in tiles, asleep between the course and the walk.
  edge(world, [[38.6, -23], [39.5, -19.8], [38.6, -16.6], [39.5, -13.4], [38.6, -10.2]], {
    top: G + 0.48, w: 0.8, kind: 'bench', look: 'snake', name: 'Snake Bench',
  });

  // --- The middle: down the start ramp, over the fun box, up to the judges ------------
  world.ramp(0, 13, 5, 4.4, G, high, N, { mat: 'wood' });
  world.box(0, 9.3, 5, 3, high, { look: 'gate' });
  world.ramp(0, 5.6, 5, 4.4, G, high, S, { mat: 'wood' });
  [-2.85, 2.85].forEach((x) => world.box(x, 9.3, 0.7, 0.7, G + 5, { look: 'none' }));
  world.quarter(-1, -31.4, 12, 2.4, N, { ...concrete, name: 'Judges’ Coping' });
  world.pyramid(0, -8, 11, 9, high, 3, { ...concrete, look: 'kicker', tone: [0.72, 0.52, 0.2] });
  world.rail([-4, G + 1.8, -8], [4, G + 1.8, -8], 'rail', 'Fun Box Rail');
  [[-14, -9, -6.4, 2], [-7, -2, -18, -9.6]].forEach(([a, b, c, d]) => world.gaps.push({
    id: 'funbox', name: 'Over the fun box', points: 400, from: [-6, 6, a, b], minY: G + 0.4, to: [-6, 6, c, d], maxY: G + 0.9,
  }));

  // --- The vert half pipe, and the bank that brings you round behind it ----------------
  [[-10.4, W], [10.4, E]].forEach(([x, yaw]) => world.quarter(x, 25, 18, 4.2, yaw, {
    base: G, mat: 'wood', deck: 2, name: 'Vert Coping',
  }));
  steep(world, SOUTH.edge, G, SOUTH);

  // --- The pump line, back north ---------------------------------------------------------
  ROLLERS.forEach(([z, h]) => world.pyramid(-25.8, z, 6.4, 4.2, G + h, 1.8, { ...concrete, look: 'roller' }));

  // --- Judges, stands and the way up ------------------------------------------------------
  world.climb('Judges’ decision', -44, 36, N, 3.6, { base: G, gap: 5.2, second: 5.4 });
  world.box(-44, 7.2, 3.6, 4.4, G + 4.5, { look: 'box' });
  // Too high to land on, but the camera can look over the front rows.
  [[3.2, 0], [6, 2.6]].forEach(([h, back]) => {
    world.box(0, -41.7 - back / 2, 54, 7.4 - back, G + h, { look: 'none' });
    world.box(46.4 + back / 2, -2, 6.4 - back, 28, G + h, { look: 'none' });
  });
  world.rail([-26, G + 0.95, -36.9], [26, G + 0.95, -36.9], 'rail', 'Front Row Rail');
  world.rail([42.1, G + 0.95, -15], [42.1, G + 0.95, 11], 'rail', 'Front Row Rail');
  world.box(35, 18, 7.4, 2.8, G + 3, { yaw: 0.35, look: 'van' });
  [[29, 21.6, 0.5], [34, 25.6, -0.3], [40.4, 23.4, 0.9]].forEach(([x, z, yaw]) => world.ledge(x, z, 2.6, 0.8, G + 0.48, {
    look: 'bench', railKind: 'bench', name: 'Food Truck Bench', yaw,
  }));

  world.box(...LOOS, 4.2, 1.4, G + 2.4, { look: 'none' });
  BALES.forEach((x) => world.box(x, 45.3, 2.4, 1.1, G + 3, { look: 'none' }));
  [-28.4, 28.4].forEach((x) => world.box(x, -38.4, 1.6, 1.2, G + 2.5, { look: 'none' }));

  TREES.forEach(([kind, x, z, s], i) => {
    world.props.push({
      kind, x, y: G, z, s, yaw: i * 1.7,
    });
    world.box(x, z, 0.9, 0.9, G + 5, { look: 'none', yaw: i * 1.7 });
  });
  LAMPS.forEach(([x, z]) => world.box(x, z, 0.6, 0.6, G + 10, { look: 'none' }));
  return world;
}

function mask({
  rect, shape, line, disc, GRASS, CONC, BRICK, TAR, WATER,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-50.6, -46.6, 50.6, -33.4, BRICK);
  rect(41, -46.6, 50.6, 14, BRICK);
  shape(WALKS.court, BRICK);
  line(WALKS.path, 4, CONC);
  disc(-38.6, 2.4, 2.6, BRICK);
  shape(SLAB, CONC);
  rect(-34, 48, 52, 75, TAR);
  shape(POOL.hole, WATER);
  shape(CREEK, WATER);
}

// The other names on the scoreboard. `style` is what the judges make of them.
const RIDERS = [
  {
    kind: 'possum', name: 'Awesome Possum', rival: true, style: 8, size: 1.1, pace: 11, line: [[-26, -6], [-27, -16], [-28, -34, 'lip'], [-39, -21, 'lip'], [-20, -29.5, 'lip'], [-36, -29, 'lip'], [-27, -20], [-21, -11.5], [-13, -11.5], [-11.5, -4], [-15, 0.5], [-22, 0]],
  },
  {
    kind: 'turtle', name: 'Shell Shock', rival: true, style: 6.6, size: 1.1, pace: 11, line: [[0, 32], [-13.4, 30, 'lip'], [13.4, 27, 'lip'], [-13.4, 23, 'lip'], [13.4, 19, 'lip'], [-13.4, 22, 'lip'], [13.4, 25, 'lip'], [-13.4, 28, 'lip'], [13.4, 31, 'lip']],
  },
  {
    kind: 'gator', name: 'Big Red', look: 'rival', rival: true, style: 2.2, size: 1.2, pace: 12, line: [[0, -22], [5, -29], [14, -29], [20, -29.4], [23, -26.6, 'hop'], [22, -18], [20, -3], [12, 2], [5, 2.4], [0.5, -4, 'hop'], [0, -20], [-6, -24], [-1, -33.4, 'lip']],
  },
  {
    kind: 'armadillo', name: 'Dillo', rival: true, style: 1.15, size: 1.05, pace: 10, line: [[32, -3], [36.4, -6.6], [33, -8.8], [28.4, -8.6, 'grind'], [18, -8.6], [9.6, -10.6], [9.4, -19], [12, -23.6], [14, -19.6, 'grind'], [14, -10], [17, -3], [25, -1.6]],
  },
];

export const possum = {
  id: 'possum',
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['scooter', [[-46, -36], [-30, -35.6], [0, -35.6], [36, -35.6], [41, -30], [41.1, -10], [41.1, 11], [24, 17], [18, 26], [17, 37], [22, 31], [30, 30], [44, 28], [47, 20], [41.1, 12], [41, -30], [36, -35.6]], 0.2],
    ['bike', [[46, 24], [41.1, 10], [41.1, -32], [36, -35.6], [10, -35.6], [-46, -36], [-39.4, -30], [-39.4, -8], [-39.4, -30], [-46, -36], [36, -35.6], [41.1, -32]], 0.6],
  ],
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  people: {
    count: 26,
    spots: [
      [-39, -30, 'photo', -27, -22], [-39.6, -14, 'photo', -27, -22], [-15, -23, 'photo', -27, -22], [-14.6, -31, 'photo', -27, -24], [-10, -34.6, 'talk'], [8, -35, 'photo', 24, -20],
      [30, -35, 'talk'], [38, -20, 'photo', 24, -18], [38, -4, 'talk'], [33, 2, 'phone'], [29, 7, 'photo', 24, -8], [20, 8, 'photo', 0, 8],
      [-17, 6, 'photo', -26, 6], [-17, 18, 'talk'], [30, 21, 'coffee'], [36, 22, 'talk'], [27, 27, 'coffee'], [40, 28, 'phone'],
      [17.4, 36, 'photo', 0, 32], [-34, 12, 'talk'], [-36, 24, 'photo', -26, 16], [-34, -2, 'phone'], [44, 17, 'talk'],
    ],
  },
  contest: 'The Possum Creek Skate Jam',
  riders: RIDERS,
  build,
  mask,
  paint,
  plants: thicket,
  dress,
  mirror: [G - 1.1], // the creek
  landmarks: ['roller', 'kicker', 'gate', 'box', 'terrace', 'snake', 'van'],
  loading: 'Playing dead',
  title: [0, G + 1.2, 9.4, 0],
  treeline: [84, 82],
  mood: {
    sun: [0.34, 0.86, 0.38],
    light: 0xfff0d6,
    strength: 3.6,
    above: 0x5f72a8,
    below: 0x4a453c,
    ambient: 0.76,
    haze: 0x0c1120,
    woods: 0x464f4b, // out of reach of the floodlights
    fog: [40, 190],
    low: [0.085, 0.085, 0.115],
    high: [0.008, 0.016, 0.036],
    glow: [0.11, 0.115, 0.15],
    clouds: [[0.012, 0.017, 0.03], [0.085, 0.08, 0.095]],
    mist: 0.09,
    grade: {
      shades: [-0.01, -0.002, 0.024], lights: [0.006, 0.002, -0.004], punch: 0.26, color: 1.15,
    },
    exposure: 1.02,
  },
};
