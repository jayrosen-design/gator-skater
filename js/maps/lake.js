// Lake Alice at dusk: the bat houses in their field, Museum Road closed for the
// evening, a boardwalk through the swamp, and the timber chapel on the
// south-west bank. How it all looks is in lake-dress.js.
import { thicket } from '../scenery.js';
import { within } from '../water.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { EDGES, beside, edge } from './edges.js';
import { HOUSES, dress } from './lake-dress.js';

const DECK = 0.5; // boardwalk height

// The shoreline, clockwise from the north-west.
const SHORE = [
  [-47.4, -12], [-44, -16.6], [-38.6, -19], [-27, -18.4], [-16.2, -19.5], [-11.8, -19.5], [4.7, -19], [7.5, -19],
  [23, -18.8], [36, -19.2], [41, -15.6], [43.4, -9], [44, 0.6], [44, 7.4], [42.6, 12], [42.6, 25], [40.4, 30], [36, 33.6],
  [29.2, 36.4], [24.8, 36.4], [14, 39.6], [8.2, 38.2], [3.8, 38.2], [-9, 39.8], [-19, 36], [-27, 30.6], [-32.8, 25], [-37.2, 25],
  [-41, 23.4], [-46, 18.6], [-49.4, 11], [-50, 3], [-49, -5],
];
// Where the alligators get out: a slope of mud, wadeable as far as a stranded log.
const SLIDE = [[4, -20], [8.2, -20], [8.2, -15.6], [4, -15.6]];

const inLake = within(SHORE);
const onSlide = within(SLIDE);

// Everywhere that is not grass. The trails are [half their width, points].
const TRAILS = [
  [2, [[-62, -50], [-53, -48.4], [-42, -43], [-20, -42.8], [20, -42.8], [42, -43], [53, -48.4], [62, -50]]], // past the bat houses
  [2, [[-52, -47], [-52, -36]]],
  [2, [[52, -47], [52, -36]]],
  [1.5, [[-43, -23], [-38, -21], [-27, -20.6], [-19, -21.6], [-17.4, -23]]], // the shoreline walk
  [1.5, [[-10.6, -23], [-9, -21.6], [1.6, -20.8], [12, -20.8], [23, -20.9], [36, -21.3], [42.6, -17.4], [45.8, -10], [47.6, -2], [49, 4]]],
  [2.1, [[-53, -23], [-55.4, -8], [-55, 8], [-53, 18], [-49.2, 25]]], // west bank, down to the chapel
  [1.5, [[-54.4, 12], [-56, 34], [-54.6, 52], [-48, 58.6], [-37, 58.8], [-33.4, 57]]], // round the back of it
  [2.3, [[-30.2, 45.2], [-16, 44.2], [0, 43.4], [22, 43.8], [38, 44.8], [48, 41], [53.6, 35]]], // south bank
  [2.3, [[53, -23], [51, -12], [50, 4], [52, 10], [53.6, 14]]], // east bank
  [1.9, [[6, 41], [6, 44]]],
  [1.9, [[27, 39], [27, 44]]],
  [2.4, [[46, 4], [50, 4]]],
];
const CLEARING = [[-15, 45], [14, 44.6], [17.4, 50], [16.6, 56.9], [-0.6, 56.9], [-3, 53.2], [-15.6, 53]];
const COURT = [[-52, 27.4], [-46, 21.6], [-40.6, 25.8], [-30.2, 25.8], [-30.2, 57], [-36.8, 57], [-36.8, 34.6], [-52, 34.6]];
const GALLERY = [-19, -41, 7.4, -36.5];
const SPILLWAY = [44.6, 14, 62, 34];

const inRect = ([x0, z0, x1, z1]) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
const paved = [
  ...TRAILS.map(([r, path]) => beside(path, r)), within(CLEARING), within(COURT), inRect(GALLERY), inRect(SPILLWAY),
  ...HOUSES.map(([x, z]) => inRect([x - 5, z - 4, x + 5, z + 6])),
  (x, z) => z > -36.5 && z < -23, // Museum Road and its pavements
];

function build() {
  const world = new World('lake', {
    x0: -62, x1: 62, z0: -62, z1: 62,
  });
  world.turf = 8;
  world.isWater = (x, z) => inLake(x, z) && !onSlide(x, z);
  world.shore = SHORE;
  world.lawn = {
    x0: -60, x1: 60, z0: -60, z1: -38,
  };
  world.isGrass = (x, z) => !inLake(x, z) && !paved.some((test) => test(x, z));
  const bench = (x, z, yaw, name, w = 5) => world.ledge(x, z, w, 0.7, 0.45, {
    look: 'bench', railKind: 'bench', name, yaw,
  });

  // --- The bat field ----------------------------------------------------------
  HOUSES.forEach(([x, z]) => {
    [[-2.3, -1.4], [2.3, -1.4], [2.3, 1.4], [-2.3, 1.4]].forEach(([i, j]) => world.box(x + i, z + j, 0.34, 0.34, 6, { look: 'none' }));
  });
  // A split-rail fence keeps the public out from under them, more or less.
  [[-41, -27], [-20.4, -3.2], [3.2, 18.4], [25.6, 41]].forEach(([a, b]) => edge(world, [[a, -46.2], [b, -46.2]], {
    top: 0.82, w: 0.24, look: 'fence', kind: 'fencing', name: 'Bat Field Fence',
  }));
  // Benches where the crowd waits for sunset, looking up.
  bench(-7, -38.2, 0, 'Bat Bench');
  bench(3.4, -38.2, 0, 'Bat Bench');
  // The deck the counters count from.
  world.ramp(0, -57.4, 5, 3.4, 0, 1.3, N, { mat: 'wood' });
  world.box(0, -60.3, 7, 2.4, 1.3, { look: 'counting' });
  edge(world, [[-3.4, -61.4], [3.4, -61.4]], {
    base: 1.3, top: 1.9, w: 0.22, look: 'guard', kind: 'handrail', name: 'Counting Deck Rail',
  });

  // --- Museum Road, closed for the bats ------------------------------------------
  world.quarter(-57, -31.5, 11, 2.7, W, { mat: 'concrete', name: 'Road Coping' });
  world.quarter(57, -31.5, 11, 2.7, E, { mat: 'concrete', name: 'Road Coping' });
  world.pyramid(-14, -31.5, 10, 7.8, 0.5, 1.8, { look: 'table' }); // raised crossing
  world.ledge(-36, -31.4, 12, 1.2, 0.45, { look: 'median', name: 'Road Ledge' });
  world.ledge(16, -31.4, 14, 1.2, 0.45, { look: 'median', name: 'Road Ledge' });
  [-32, 24, 37].forEach((x) => bench(x, -24.4, Math.PI, 'Lakeside Bench'));

  // --- Along the shore ---------------------------------------------------------------
  const ROCKS = { grind: false, w: 1.2, top: 0.9 };
  const REEDS = { grind: false, w: 1.4, top: 1.7 };
  const bank = (points, look, opts) => edge(world, points, { look, ...opts });
  // A kerb to grind with a railing at its back: hop on, and you are still ashore.
  const quay = (points, look, back) => {
    bank(points, look, { name: 'Seawall' });
    bank(points, back, { grind: false, out: 0.34, w: 0.2, top: 1.35 });
  };
  bank([[-50, 3], [-49, -5], [-47.4, -12], [-44, -16.6], [-38.8, -19]], 'boulders', ROCKS);
  bank([[-38.8, -19], [-28, -18.5]], 'cattails', REEDS);
  quay([[-27.6, -18.4], [-16.3, -19.5]], 'bulkhead', 'cable');
  quay([[-11.7, -19.5], [5, -19]], 'bulkhead', 'cable');
  // A gate in the railing for the alligators: a slide of mud between rocks, and
  // a trunk stranded across the foot of it.
  [4.1, 8.1].forEach((x) => bank([[x, -18.4], [x, -16.4]], 'boulders', ROCKS));
  bank([[3.2, -15.9], [9, -16.3]], 'trunk', { name: 'Basking Log', kind: 'trunk', top: 1, w: 0.8 });
  world.rail([-4, 0.74, -23.1], [3.6, 0.74, -23.1], 'rail', 'Crossing Rail');
  quay([[7.1, -19], [23, -18.8], [31, -19]], 'stonewall', 'iron');
  bank([[31.4, -19], [36, -19.2], [41, -15.6]], 'cattails', REEDS);
  bank([[41, -15.6], [43.4, -9], [44, 0.6]], 'boulders', ROCKS);
  bank([[44, 7.4], [42.6, 12], [42.6, 18]], 'boulders', ROCKS);
  bank([[42.6, 18], [42.6, 25]], 'headwall', { name: 'Headwall', top: 0.44, w: 0.7 });
  bank([[42.6, 25], [40.4, 30], [36, 33.6], [29.3, 36.4]], 'boulders', ROCKS);
  bank([[24.7, 36.4], [14, 39.6], [8.3, 38.2]], 'trunk', { name: 'Bank Log', kind: 'trunk', top: 0.44 });
  bank([[3.7, 38.2], [-9, 39.8], [-19, 36]], 'trunk', { name: 'Bank Log', kind: 'trunk', top: 0.44 });
  bank([[-19, 36], [-27, 30.6], [-32.7, 25]], 'boulders', ROCKS);
  bank([[-37.3, 25], [-41, 23.4], [-46, 18.6]], 'stonewall', { name: 'Chapel Wall', top: 0.45 });
  bank([[-46, 18.6], [-49.4, 11], [-50, 3]], 'boulders', ROCKS);

  // --- Boardwalk --------------------------------------------------------------------
  // Decks are [x, z, width, depth]; gaps between them are open water.
  const deck = (x, z, w, d) => world.box(x, z, w, d, DECK, { look: 'boards' });
  const rail = (...points) => edge(world, points, {
    base: DECK, top: DECK + 0.7, w: 0.22, look: 'guard', kind: 'handrail', name: 'Boardwalk Rail',
  });
  // Where the boards stop, a striped plank says so: hop it, or turn round.
  const stop = (...points) => edge(world, points, {
    base: DECK, top: DECK + 0.38, w: 0.2, look: 'barrier', grind: false,
  });
  // A ramp down to the bank, railed on both sides as far as dry land.
  const landing = (x, z, w, d, yaw) => {
    world.ramp(x, z, w, d, 0, DECK, yaw, { mat: 'wood' });
    const along = yaw === W;
    [-1, 1].forEach((k) => {
      const at = (t) => (along ? [x + t * d, z + k * (w / 2 + 0.1)] : [x + k * (w / 2 + 0.1), z + t * d]);
      edge(world, [at(-0.5), at(0.4)], {
        top: DECK + 0.7, w: 0.22, look: 'guard', kind: 'handrail', name: 'Boardwalk Rail',
      });
    });
  };
  world.ramp(-14, -21.6, 3.8, 3, 0, DECK, S, { mat: 'wood' });
  deck(-14, -9.6, 3.8, 21);
  rail([-15.8, -19.6], [-15.8, 0.9]);
  rail([-12.2, -19.6], [-12.2, 0.9]);
  deck(-14, 6.5, 14, 11.2); // the viewing platform
  rail([-15.9, 1], [-20.9, 1], [-20.9, 4.6]);
  rail([-20.9, 8.4], [-20.9, 12], [-13, 12]);
  stop([-12.8, 12], [-8.8, 12]);
  rail([-8.6, 12], [-7.1, 12], [-7.1, 5.9]);
  rail([-7.1, 2.1], [-7.1, 1], [-12.1, 1]);
  deck(-27, 6.5, 12, 3.8);
  rail([-21, 4.7], [-37, 4.7]);
  rail([-21, 8.3], [-33.1, 8.3], [-33.1, 24.6]);
  deck(-35, 14.6, 4, 20);
  rail([-36.9, 12.5], [-36.9, 24.6]);
  landing(-35, 26.4, 4, 3.6, N);
  // The lookout, in among the cypress knees.
  deck(-41.2, 8.5, 8.4, 8);
  rail([-37, 4.7], [-45.3, 4.7], [-45.3, 12.4], [-37, 12.4]);
  [[-44.6, 5.4], [-44.6, 11.6], [-38, 5.4], [-38, 11.6]].forEach(([x, z]) => world.box(x, z, 0.26, 0.26, 5, { look: 'none' }));
  world.ledge(-41.6, 8.5, 0.7, 3.4, DECK + 0.45, { look: 'bench', railKind: 'bench', name: 'Lookout Bench' });
  // Two broken spans to jump.
  deck(-1, 4, 12, 3.8);
  rail([-7, 2.2], [4.9, 2.2]);
  rail([-7, 5.8], [4.9, 5.8]);
  stop([4.85, 2.3], [4.85, 5.7]);
  deck(14, 4, 9, 3.8);
  rail([9.6, 2.2], [18.4, 2.2]);
  rail([9.6, 5.8], [18.4, 5.8]);
  stop([9.65, 2.3], [9.65, 5.7]);
  stop([18.35, 2.3], [18.35, 5.7]);
  deck(27, 4, 8, 3.8);
  stop([23.15, 2.3], [23.15, 5.7]);
  world.gaps.push(...[[-7, 5, 9.5, 18.5], [9.5, 18.5, 23, 31]].flatMap(([a, b, c, d]) => [
    {
      id: 'span', name: 'Mind the gators', points: 700, from: [a, b, 1.5, 6.5], minY: DECK, to: [c, d, 1.5, 6.5], maxY: DECK + 0.1,
    },
    {
      id: 'span', name: 'Mind the gators', points: 700, from: [c, d, 1.5, 6.5], minY: DECK, to: [a, b, 1.5, 6.5], maxY: DECK + 0.1,
    },
  ]));
  deck(37.3, 4, 12.6, 6);
  rail([23.2, 2.2], [31.1, 2.2], [31.1, 1.1], [43.6, 1.1]);
  rail([28.8, 5.8], [31.1, 5.8], [31.1, 6.9], [43.6, 6.9]);
  landing(45.2, 4, 6, 3.2, W);
  deck(27, 14.5, 3.8, 17.2);
  rail([23.2, 5.8], [25.2, 5.8], [25.2, 23.1], [22.6, 23.1], [22.6, 30.9], [25.2, 30.9], [25.2, 36.2]);
  rail([28.8, 5.8], [28.8, 23.1], [31.4, 23.1], [31.4, 30.9], [28.8, 30.9], [28.8, 36.2]);
  deck(27, 27, 9, 8);
  deck(27, 33.5, 3.8, 5.4);
  landing(27, 37.9, 3.8, 3.4, N);
  world.ledge(24, 27, 0.7, 5, DECK + 0.45, { look: 'bench', railKind: 'bench', name: 'Overlook Bench' });
  // A fallen cypress leads from the platform to the fishing jetty.
  world.rail([-10, 1, 14.4], [1.6, 0.8, 23.6], 'log', 'Fallen Cypress');
  deck(6, 27, 6, 6);
  deck(12.5, 27, 7, 4);
  stop([3.1, 28.9], [3.1, 24.1], [6, 24.1]);
  rail([6.1, 24.1], [8.9, 24.1], [8.9, 25.1], [15.9, 25.1], [15.9, 28.9], [8.9, 28.9], [8.9, 29.9], [7.8, 29.9], [7.8, 37.9]);
  rail([3.1, 29], [3.1, 29.9], [4.2, 29.9], [4.2, 37.9]);
  // Rafts further out, a jump apart: the turtle's way home.
  deck(-4.4, 27, 6, 4);
  stop([-1.5, 25.1], [-7.3, 25.1], [-7.3, 28.9], [-1.5, 28.9]);
  deck(-15, 27, 5.6, 4.6);
  stop([-12.3, 24.8], [-17.7, 24.8], [-17.7, 29.2], [-12.3, 29.2]);
  world.gaps.push({
    id: 'raft', name: 'Raft hop', points: 600, from: [2.6, 9, 24.5, 29.5], minY: DECK, to: [-7.4, -1.4, 24.9, 29.1], maxY: DECK + 0.1,
  }, {
    id: 'raft', name: 'Raft hop', points: 600, from: [-7.8, -1.4, 24.9, 29.1], minY: DECK, to: [-17.8, -12.2, 24.6, 29.4], maxY: DECK + 0.1,
  });
  deck(6, 34, 3.8, 8);
  landing(6, 39.7, 3.8, 3.4, N);

  // --- The spillway on the east side: a concrete half pipe -----------------------------
  world.quarter(48.6, 24, 18, 2.5, W, { mat: 'concrete', deck: 1.2, name: 'Spillway Coping' });
  world.quarter(58.6, 24, 18, 2.5, E, { mat: 'concrete', deck: 1.2, name: 'Spillway Coping' });

  // --- South bank: a clearing somebody has built in, then the chapel ---------------------
  world.ramp(-12, 50, 4, 3, 0, 1.05, E, { mat: 'wood' });
  world.ramp(-3, 50, 4, 3, 0, 1.05, W, { mat: 'wood' });
  world.box(-7.5, 50, 1.3, 1.1, 0.8, { look: 'log', yaw: 0.2 });
  world.gaps.push({
    id: 'log', name: 'Log jump', points: 400, from: [-14.5, -10, 47.4, 52.6], minY: 0.5, to: [-6, 4, 47.4, 52.6], maxY: 1.2,
  }, {
    id: 'log', name: 'Log jump', points: 400, from: [-5, -0.5, 47.4, 52.6], minY: 0.5, to: [-19, -9, 47.4, 52.6], maxY: 1.2,
  });
  world.quarter(8, 58, 16, 2.6, S, { mat: 'wood', name: 'Trail Coping' });
  bench(15, 40.9, 0, 'Lakeside Bench');
  world.rail([24, 0.62, 47.2], [36, 0.62, 47.6], 'rail', 'Trail Rail');
  world.box(-44, 45, 13, 21, 14, { look: 'chapel', yaw: 0 });
  world.ledge(-33.4, 40, 0.8, 9, 0.5, { mat: 'granite', name: 'Chapel Ledge' });
  world.ledge(-33.4, 52, 0.8, 7, 0.5, { mat: 'granite', name: 'Chapel Ledge' });
  [-49.6, -38.4].forEach((x) => world.box(x, 32.6, 2.6, 1.6, 0.5, { mat: 'planter' }));

  // --- Trees ------------------------------------------------------------------------------
  const tree = (kind, x, z, s, i) => {
    world.props.push({
      kind, x, z, s, yaw: i * 2.3, y: inLake(x, z) ? -0.8 : 0,
    });
    world.box(x, z, 0.9 * s, 0.9 * s, 5, { look: 'none', yaw: i });
  };
  [[-57.6, -42], [-40, -57], [40, -57], [57.6, -42], [-59, -17], [57.6, -12], [-60, 4], [58, 6], [-60, 24], [-23, 57], [27, 54], [46, 52]].forEach(([x, z], i) => tree('oak', x, z, 1.05 + (i % 4) * 0.12, i));
  [[-42, -6], [-30, -8], [-23, -2], [-47.4, 2], [-26, 16], [-22, 23], [-7, -8], [14, -12], [22, -10], [33, -10], [38, 20], [14, 15], [18.4, 31.4],
    [-9, 33.4], [-40, 1], [-41.4, 16]].forEach(([x, z], i) => tree('cypress', x, z, 0.85 + (i % 5) * 0.12, i));
  [[-46, -38.5], [-21, -23.4], [10.6, -23.4], [30.5, -23.4], [45, -23.4], [20, 40.2], [-16, 40.6]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2, lit: true,
    });
    world.box(x, z, 0.3, 0.3, 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, shape, line, GRASS, CONC, WATER, SHELL, TAR, BASKET, SLAB, SETTS,
}) {
  rect(-75, -75, 75, 75, GRASS);
  TRAILS.forEach(([r, path]) => line(path, r * 2, SHELL));
  shape(CLEARING, SHELL);
  HOUSES.forEach(([x, z]) => rect(x - 5, z - 4, x + 5, z + 6, SHELL));
  rect(-75, -36.5, 75, -23, CONC);
  rect(-75, -35.5, 75, -27.5, TAR);
  rect(...GALLERY, BASKET);
  shape(COURT, SLAB);
  line([...COURT, COURT[0]], 0.5, SETTS);
  rect(...SPILLWAY, CONC);
  shape(SHORE, WATER);
}

function paint({
  rect, line, shape, disc, text, g, L, X,
}) {
  const DIRT = 'rgba(156,134,98,0.94)';
  Object.assign(g, { lineJoin: 'round', lineCap: 'round' });
  // Trails of packed sand, darker down the middle where everybody goes.
  TRAILS.forEach(([r, path]) => line(path, r * 2, DIRT));
  shape(CLEARING, DIRT);
  HOUSES.forEach(([x, z]) => {
    rect(x - 5, z - 4, x + 5, z + 6, DIRT);
    g.fillStyle = 'rgba(30,22,14,0.55)'; // guano has its price
    g.beginPath();
    g.ellipse(X(x), X(z), L(3), L(2.1), 0, 0, 7);
    g.fill();
  });
  TRAILS.forEach(([r, path]) => line(path, r * 0.7, 'rgba(92,74,50,0.16)'));
  line([[-15, 50], [4, 50], [8, 55]], 1.4, 'rgba(92,74,50,0.2)');
  // The road, and what is painted on it.
  g.lineCap = 'butt';
  const WHITE = 'rgba(228,226,212,0.9)';
  rect(-75, -35.5, 75, -27.5, 'rgba(44,45,48,0.95)');
  [[-75, -42.6], [-29.4, -21], [-7, 8.4], [23.6, 75]].forEach(([a, b]) => [-31.6, -31.2].forEach((z) => line([[a, z], [b, z]], 0.12, '#d9a92a')));
  [-35, -28].forEach((z) => line([[-75, z], [75, z]], 0.12, WHITE));
  [[-5, -29.6, -1], [22, -33.6, 1]].forEach(([x, z, k]) => ['SLOW', 'GATORS'].forEach((word, i) => text(word, x - k * i * 3.4, z, 1.5, (k * Math.PI) / 2, WHITE, "'Arial Narrow', Arial, sans-serif")));
  [-36.5, -23].forEach((z) => line([[-75, z], [75, z]], 0.24, 'rgba(178,170,150,0.9)'));
  // Out of the lake, over the walk and off towards supper: four feet and a tail.
  for (let i = 0; i < 18; i += 1) {
    const [x, z] = [6 + Math.sin(i * 0.45) * 0.35, -19.6 - i * 0.92];
    disc(x - 0.42, z, 0.13, 'rgba(62,48,32,0.6)');
    disc(x + 0.42, z - 0.4, 0.13, 'rgba(62,48,32,0.6)');
    line([[x, z], [6 + Math.sin(i * 0.45 + 0.45) * 0.35, z - 0.92]], 0.1, 'rgba(62,48,32,0.4)');
  }
  for (let i = 0; i < 26; i += 1) disc(6 + Math.sin(i * 2.4) * (0.5 + i * 0.045), -18.9 - (i % 9) * 0.42, 1 - (i % 9) * 0.08, 'rgba(70,54,36,0.2)');
  // The chapel court: a round of small stones, one line of them to the water.
  const STONE = 'rgba(112,104,92,0.75)';
  g.strokeStyle = STONE;
  [3, 2.2].forEach((r) => {
    g.lineWidth = L(0.24);
    g.beginPath();
    g.arc(X(-44), X(29.4), L(r), 0, 7);
    g.stroke();
  });
  line([[-44, 34.4], [-44, 32.4]], 0.3, STONE);
  // Years of damp down the middle of the spillway.
  line([[44, 21.5], [50, 22.6], [53.6, 27], [53.6, 34]], 2.4, 'rgba(40,46,34,0.22)');
}

export const lake = {
  id: 'lake',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-52, -42], [0, -43], [52, -42], [51, -12], [50, 4], [52, 11], [53.6, 24], [53.6, 35], [38, 45], [0, 43.4], [-30, 45], [-31.6, 52], [-48, 58.6], [-55, 40], [-55, 8]], 0],
    ['scooter', [[46, -25.4], [52, -42], [20, -43], [-20, -43], [-52, -44], [-50, -25.4], [0, -26]], 0.4],
    ['board', [[-28, 45], [0, 43.4], [30, 44.4], [50, 40], [38, 45], [0, 45], [-30, 46]], 0.2],
    ['bike', [[50, -47], [0, -43], [-50, -47], [-52, -26], [-55, 0], [-52, 19], [-44, 28], [-35, 31], [-31.6, 45], [0, 43.4], [38, 45], [53.6, 35], [53.6, 14], [50, 4], [51, -14]], 0.65],
  ],
  people: {
    count: 18,
    spots: [
      [-11, -39.6, 'photo', 0, -56], [0, -40, 'photo', 0, -57], [6, -38, 'photo', 22, -56], [-16, -38, 'talk'], [21, -44.4, 'photo', 24, -56],
      [40, -26, 'phone'], [-46, -25, 'talk'], [-24, -21, 'photo', -20, 4], [-13, 6, 'photo', 14, 8], [-40, 10, 'photo', -20, 14], [-42, 28.6, 'read'], [12, 42, 'phone'],
      [12, 27, 'talk'], [26, 28, 'photo', 0, 10], [40, 44, 'talk'], [51, -10, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  plants: thicket,
  dress,
  landmarks: [...EDGES, 'boards', 'chapel', 'log', 'median', 'table', 'counting'],
  loading: 'Waiting for sunset',
  title: [-2, 0, -41, 2.7],
  treeline: [80, 82],
  mood: {
    sun: [-0.86, 0.3, 0.36],
    light: 0xffbd80,
    strength: 3.7,
    above: 0x93a7be,
    below: 0x55493a,
    ambient: 1.2,
    haze: 0xb59878,
    fog: [60, 330],
    low: [0.84, 0.54, 0.31],
    high: [0.07, 0.13, 0.32],
    glow: [1, 0.66, 0.32],
    clouds: [[0.36, 0.31, 0.42], [1.34, 0.78, 0.5]],
    exposure: 1.16,
    air: 'firefly',
  },
};
