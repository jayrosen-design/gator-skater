// Depot Park in the morning mist: the old railway depot and its last train, the
// big pond with a boardwalk through it, the playground under the smokestack,
// the Blue Grotto splash pad and the Cade Museum. How it all looks is in
// depot-dress.js.
import { thicket } from '../scenery.js';
import { mulberry } from '../textures.js';
import { within } from '../water.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { JETS, PAD, dress } from './depot-dress.js';
import { EDGES, beside, edge } from './edges.js';

const DECK = 0.5;
const DOCK = 1; // the loading platform

// The pond, clockwise from the north-west.
const SHORE = [
  [-36, -14], [-27, -20], [-13, -22], [3, -21], [17, -23], [30, -19], [39, -10], [42, 3], [39, 15], [31, 24],
  [17, 28], [3, 26], [-11, 29], [-24, 26], [-34, 18], [-40, 7], [-40, -4],
];
const CENTRE = [0, 3];
const inPond = within(SHORE);

// The promenade: a smooth ribbon all the way round the water.
const RING = SHORE.map(([x, z]) => {
  const l = Math.hypot(x - CENTRE[0], z - CENTRE[1]);
  return [x + ((x - CENTRE[0]) / l) * 3.6, z + ((z - CENTRE[1]) / l) * 3.6];
});
RING.push(RING[0], RING[1]);

// Paths, as [half their width, points], and yards, as [x0, z0, x1, z1].
const WALKS = [
  [3.7, RING],
  [2.6, [[-14, 30], [-14, 42]]], // boardwalk to rail trail
  [2.6, [[42, 5.5], [62.6, 5.5]]],
];
const TRAILS = [
  [2, [[-57, -19], [-59.8, -9], [-59.8, 38]]], // behind the swings
  [2, [[52, -3], [49, 6], [48.4, 16]]],
  [2, [[49, 28], [51, 34], [55, 40]]],
  [1.6, [[-27, 31], [-34, 36], [-40, 42]]], // short cuts to the rail trail
  [1.6, [[22, 30], [27, 36], [30, 42]]],
];
const RAILBED = [-62.6, -35.5, 62.6, -31.3];
const FORECOURT = [-62.6, -31.3, -41, -18];
const STATION = [-62.6, -58.6, -12, -35.5];
const PLAY = [-12, -58.6, 16, -35.5];
const PLAZA = [16, -58.6, 62.6, -35.5];
const GROTTO = [42, -31.3, 62.6, -2];
const DITCH = [-62.6, 16.8, -39, 23.2];
const STOREFRONT = [44.4, 14.6, 62.6, 29.4];
const RAIL_TRAIL = [-62.6, 41.6, 62.6, 48.4];
const ENDS = [[-62.6, 37, -53, 53], [53, 37, 62.6, 53]];

const inRect = ([x0, z0, x1, z1]) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1;
const paved = [
  ...[...WALKS, ...TRAILS].map(([r, path]) => beside(path, r)),
  ...[RAILBED, FORECOURT, STATION, PLAY, PLAZA, GROTTO, DITCH, STOREFRONT, RAIL_TRAIL, ...ENDS].map(inRect),
];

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
  world.isGrass = (x, z) => !inPond(x, z) && !paved.some((test) => test(x, z));
  const bench = (x, z, yaw, name, w = 4.4) => world.ledge(x, z, w, 0.7, 0.46, {
    look: 'bench', railKind: 'bench', name, yaw,
  });
  const solid = (x, z, w, d, h, opts) => world.box(x, z, w, d, h, { look: 'none', ...opts });

  // --- The depot, its platform, and the train that never left ------------------
  world.box(-31, -50, 30, 11, 7, { look: 'depot' });
  world.box(-31, -56.8, 30, 2.6, 2.4, { look: 'hedge' }); // nothing to see round the back
  world.ledge(-31, -42, 30, 5, DOCK, { look: 'platform', name: 'Loading Dock' });
  world.ramp(-49, -42, 5, 6, 0, DOCK, E, { mat: 'wood' });
  world.ramp(-14, -42, 5, 4, 0, DOCK, W, { look: 'stairs', steps: 6 });
  world.rail([-17, DOCK + 0.75, -42], [-11, 0.65, -42], 'rail', 'Platform Handrail');
  solid(-24.4, -43.7, 2.4, 1.2, DOCK + 0.95); // a baggage cart nobody came back for
  world.climb('All aboard', -44, -33.4, E, 3.3, {
    rise: 2.7, run: 11, first: 6.5, gap: 5.2, second: 8.6, step: 0.5, look: 'car',
  });
  world.ledge(-0.5, -33.4, 9, 3.3, 1.1, { look: 'flatcar', railKind: 'ledge', name: 'Flatcar' });
  world.ramp(7, -33.4, 3.3, 6, 0, 1.1, W, { mat: 'wood' });
  world.rail([-5, 1.75, -33.4], [4, 1.75, -33.4], 'rail', 'Stake Rail');
  // The end of the line.
  world.ledge(19, -33.4, 0.8, 2.8, 0.95, { look: 'buffer', railKind: 'rail', name: 'Buffer Stop' });
  // The freight shed, with a dock of its own.
  world.box(-56, -52.6, 11, 10, 5, { look: 'shed' });
  solid(-56, -57.8, 11, 0.6, 5);
  world.ledge(-56, -46.3, 11, 2.6, 0.7, { look: 'dock', name: 'Shed Dock' });
  world.ledge(-57, -39.4, 5, 1, 0.55, { look: 'sleepers', railKind: 'sleeper', name: 'Sleeper Stack' });

  // --- The playground, under the smokestack ----------------------------------------
  world.box(3, -50, 2.6, 2.6, 15, { look: 'stack' });
  world.box(-7, -51, 5, 5, 2.4, { look: 'castle' });
  world.ramp(-7, -45.4, 3, 6.2, 0, 2.4, N, { look: 'slide' });
  world.box(10.5, -47.9, 2.2, 6.4, 1.5, { look: 'engine' });
  world.ledge(10.5, -42, 2.2, 4.2, 0.6, { look: 'sandbox', name: 'Sandbox Flatcar' });
  world.quarter(-0.5, -56.2, 21, 2.3, N, { mat: 'concrete', deck: 0.6, name: 'Playground Coping' });

  // --- The Cade Museum ----------------------------------------------------------------
  world.box(38, -50, 34, 14, 10, { look: 'cade' });
  world.ledge(38, -40.8, 16, 4.4, 0.8, { mat: 'concrete', name: 'Cade Stoop' });
  world.ramp(38, -37.4, 10, 2.4, 0, 0.8, N, { look: 'stairs', steps: 5 });
  [31, 45].forEach((x) => world.rail([x, 1.35, -39.6], [x, 0.6, -35.8], 'rail', 'Cade Handrail'));
  // A pair of locomotive drivers, retired.
  world.ledge(24, -39.2, 2.2, 6, 0.5, { mat: 'granite', name: 'Museum Wall' });
  solid(24, -39.2, 0.6, 5, 2.7);
  world.ledge(52, -39.2, 0.9, 6, 0.5, { mat: 'granite', name: 'Museum Wall' });

  // --- The Blue Grotto splash pad --------------------------------------------------
  world.quarter(59.3, -13, 16, 2.6, E, { mat: 'concrete', deck: 0.8, name: 'Grotto Coping' });
  [[46, -22.6, 3.2, 2.6, 1.5], [57.4, -24.2, 4.6, 3.4, 2.6], [45.4, -4.4, 2.6, 2.4, 1.2], [58, -2.6, 4.4, 3, 2.2]].forEach(([x, z, w, d, h]) => solid(x, z, w, d, h));

  // --- Round the pond ----------------------------------------------------------------
  const ROCKS = { grind: false, w: 1.2, top: 1.1 };
  const REEDS = { grind: false, w: 1.4, top: 1.7 };
  const bank = (points, look, opts) => edge(world, points, { look, ...opts });
  // A kerb to grind, with a railing at its back to keep you ashore.
  const quay = (points, look, back) => {
    bank(points, look, { name: 'Pond Wall' });
    if (back) {
      bank(points, back, {
        grind: false, out: 0.34, w: 0.2, top: 1.62,
      });
    }
  };
  quay([[-36, -14], [-27, -20], [-13, -22], [-6.2, -21.6]], 'headwall', 'iron');
  quay([[-6.2, -21.6], [-1, -21.25]], 'headwall'); // open where the pine came down
  quay([[-1, -21.25], [3, -21], [17, -23], [30, -19]], 'headwall', 'iron');
  bank([[30.6, -18.4], [39, -10], [42, 3.3]], 'boulders', ROCKS);
  bank([[40.9, 7.9], [39, 15], [31, 24]], 'boulders', ROCKS);
  bank([[31, 24], [17.8, 27.77]], 'cattails', REEDS);
  quay([[17, 28], [3, 26], [-11, 29], [-11.7, 28.83]], 'bulkhead', 'cable');
  quay([[-16.3, 27.78], [-24, 26]], 'bulkhead', 'cable');
  bank([[-24.66, 25.47], [-34, 18]], 'cattails', REEDS);
  bank([[-34, 18], [-39.6, 7.75]], 'boulders', ROCKS);
  quay([[-40, 7], [-40, -4], [-36, -14]], 'bulkhead', 'cable');
  // Beds of pink grass between the promenade and the tracks.
  [[-41.6, -33.6], [-31, -23.4], [-11.6, -5], [9, 16], [21, 29]].forEach(([a, b]) => world.ledge((a + b) / 2, -29.6, b - a, 1.4, 0.5, { look: 'bed', name: 'Promenade Bed' }));
  bench(2, -29.4, Math.PI, 'Promenade Bench');
  // Porch swings under a pergola, looking at the water.
  [-7, 0, 7].forEach((z) => world.ledge(-48.2, z, 0.7, 3.2, 0.5, { look: 'swing', railKind: 'bench', name: 'Porch Swing' }));
  [-10.5, -3.5, 3.5, 10.5].forEach((z) => [-49.3, -47.1].forEach((x) => solid(x, z, 0.24, 0.24, 3)));

  // --- The boardwalk -----------------------------------------------------------------
  const deck = (x, z, w, d) => world.box(x, z, w, d, DECK, { look: 'boards' });
  const rail = (...points) => edge(world, points, {
    base: DECK, top: DECK + 0.7, w: 0.22, look: 'guard', kind: 'handrail', name: 'Boardwalk Rail',
  });
  // Where the boards stop, a striped plank says so: hop it, or turn round.
  const stop = (points, base = DECK) => edge(world, points, {
    base, top: base + 0.38, w: 0.2, look: 'barrier', grind: false,
  });
  // The rails go on beside the ramps as far as dry land.
  const beam = (...points) => edge(world, points, {
    top: DECK + 0.7, w: 0.22, look: 'guard', kind: 'handrail', name: 'Boardwalk Rail',
  });
  world.ramp(-14, 31.8, 3.8, 3.2, 0, DECK, N, { mat: 'wood' });
  [-16, -12].forEach((x) => beam([x, 30.2], [x, 32.2]));
  deck(-14, 20.6, 3.8, 19.2);
  rail([-15.8, 11.1], [-15.8, 30.1]);
  rail([-12.2, 11.1], [-12.2, 30.1]);
  deck(-8, 5.4, 16, 11.2);
  rail([-6.7, -0.1], [-15.9, -0.1], [-15.9, 11]);
  stop([[-6.6, -0.1], [-2.6, -0.1]]);
  rail([-2.5, -0.1], [-0.1, -0.1], [-0.1, 3.6]);
  rail([-0.1, 7.4], [-0.1, 10.9]);
  rail([-12.1, 10.9], [-4.8, 10.9]);
  stop([[-4.7, 10.9], [-0.1, 10.9]]);
  deck(7.5, 5.5, 15, 3.8);
  [3.7, 7.3].forEach((z) => rail([0, z], [14.9, z]));
  stop([[14.85, 3.8], [14.85, 7.2]]);
  deck(30.6, 5.5, 22.4, 3.8);
  stop([[19.55, 3.8], [19.55, 7.2]]);
  [3.7, 7.3].forEach((z) => rail([19.5, z], [41.8, z]));
  world.ramp(43.4, 5.5, 3.8, 3.2, 0, DECK, W, { mat: 'wood' });
  [3.5, 7.5].forEach((z) => beam([41.8, z], [43.8, z]));
  world.rail([-4.6, 1, -0.6], [-3.4, 0.8, -20.2], 'log', 'Fallen Pine');
  // The dock everybody wants: on its own in the water, a jump from the corner.
  world.box(-2.4, 17.4, 5.4, 4.6, DECK + 0.6, { look: 'boards' });
  stop([[0.2, 15.2], [0.2, 19.6], [-5, 19.6], [-5, 15.2]], DECK + 0.6);
  world.gaps.push({
    id: 'boards', name: 'Mind the ducks', points: 700, from: [4, 15.4, 3, 8], minY: DECK, to: [19, 28, 3, 8], maxY: DECK + 0.1,
  }, {
    id: 'boards', name: 'Mind the ducks', points: 700, from: [19, 28, 3, 8], minY: DECK, to: [4, 15.4, 3, 8], maxY: DECK + 0.1,
  });

  // --- The drain on the west side: two banks and the rain running down between them ----
  [14.2, 25.8].forEach((z) => world.pyramid(-52, z, 11, 5.2, 1, 2.2, { mat: 'brickOld' }));

  // A canoe that has come ashore for good.
  world.rail([47.4, 0.88, 9.8], [51.8, 0.88, 9.8], 'hull', 'Old Canoe');

  // --- The general store on the east side ------------------------------------------------
  world.box(57.6, 22, 8, 9, 4.4, { look: 'store' });
  world.ledge(52.4, 22, 2.4, 9, 0.5, { look: 'porch', name: 'Store Porch' });
  [17.7, 22, 26.3].forEach((z) => solid(51.5, z, 0.16, 0.16, 3));
  [[47, 18.4, 0.3], [46.4, 25.6, -0.25]].forEach(([x, z, yaw]) => world.ledge(x, z, 2.2, 0.9, 0.74, {
    look: 'picnic', railKind: 'table', name: 'Picnic Table', yaw,
  }));

  // --- The rail trail, along the south -----------------------------------------------
  world.quarter(-57, 45, 15, 2.8, W, { mat: 'concrete', name: 'Trail Coping' });
  world.quarter(57, 45, 15, 2.8, E, { mat: 'concrete', name: 'Trail Coping' });
  [[-40, -24], [-4, 12], [22, 38]].forEach(([a, b]) => world.rail([a, 0.95, 49.6], [b, 0.95, 49.6], 'fence', 'Trail Fence'));
  [-29, 29].forEach((x) => world.pyramid(x, 45, 8.4, 6.6, 0.9, 2.3, { look: 'table' }));
  bench(3, 40.7, 0, 'Trail Bench', 5);
  // The gate at the old crossing, down since the line closed.
  world.rail([-17.4, 0.95, 40.9], [-11.4, 0.95, 40.9], 'gate', 'Crossing Gate');
  solid(-18, 40.9, 0.6, 0.6, 1.4);

  const tree = (kind, x, z, s, yaw, y = 0, trunk = 0.9) => {
    world.props.push({
      kind, x, y, z, s, yaw,
    });
    if (trunk) solid(x, z, trunk, trunk, 5, { yaw });
  };
  [[-55, 32, 1.05], [-42, 53, 1.15], [-18, 54, 1], [16, 54, 1.1], [44, 53, 1.05], [58.6, 33, 0.95], [-55, -4, 0.9], [18, 36.6, 0.9], [-42, 35, 1]].forEach(([x, z, s], i) => tree('oak', x, z, s, i * 1.9));
  [[-33, 11, 1], [-29, 19.6, 0.85], [-35, 1, 0.9], [33, 16, 1], [26, 21, 0.85], [10, 23.6, 0.95], [-6.4, 23.6, 0.8], [35.6, -7, 0.85], [24, -15.6, 0.8]].forEach(([x, z, s], i) => tree('cypress', x, z, s, i * 1.3, -0.35, 0.8));
  [[32, -30.4], [54, -29], [-60, -27.6]].forEach(([x, z], i) => tree('palm', x, z, 1, i, 0, 0.5));
  [[-46.6, -30], [-20, -29.4], [18.4, -29.8], [46.4, -28.6], [-46.4, 14.6], [47, 12.4], [-22, 34.6], [10, 34], [-46, 40], [46, 40]].forEach(([x, z]) => {
    world.props.push({
      kind: 'lamp', x, z,
    });
    solid(x, z, 0.3, 0.3, 4);
  });
  return world;
}

function mask({
  rect, line, disc, shape, GRASS, CONC, WATER, HERRING, BASKET, SETTS, SLAB, TAR, SHELL, TILE,
}) {
  rect(-75, -75, 75, 75, GRASS);
  TRAILS.forEach(([r, path]) => line(path, r * 2, SHELL));
  rect(...STATION, HERRING);
  rect(...FORECOURT, HERRING);
  disc(-51.6, -24.4, 5, SETTS);
  rect(...PLAY, CONC);
  rect(...PLAZA, BASKET);
  rect(...GROTTO, SLAB);
  rect(...STOREFRONT, BASKET);
  rect(...DITCH, CONC);
  WALKS.forEach(([r, path]) => line(path, r * 2, CONC));
  // The rails lie in a bed of small stones from one end of the park to the other.
  rect(...RAILBED, SETTS);
  rect(RAIL_TRAIL[0], RAIL_TRAIL[1] - 0.3, RAIL_TRAIL[2], RAIL_TRAIL[3] + 0.3, SETTS);
  ENDS.forEach((r) => rect(...r, TAR));
  rect(...RAIL_TRAIL, TAR);
  disc(PAD[0], PAD[1], PAD[2] + 0.4, SETTS);
  disc(...PAD, TILE);
  shape(SHORE, WATER);
}

function paint({
  g, X, L, rect, line, disc, text,
}) {
  // The turntable: planks from rim to rim, laid by somebody with a ruler.
  g.save();
  g.translate(X(-51.6), X(-24.4));
  g.rotate(-0.35);
  g.beginPath();
  g.arc(0, 0, L(4.3), 0, 7);
  g.clip();
  for (let i = -15; i < 15; i += 1) {
    g.fillStyle = ['#6f5a41', '#7c6649', '#655139', '#74603f'][(i * 7 + 105) % 4];
    g.fillRect(L(i * 0.3), L(-4.5), L(0.27), L(9));
  }
  g.restore();
  // The splash pad: rings of blue, like looking down a spring.
  ['rgba(44,86,104,0.8)', 'rgba(53,105,122,0.7)', 'rgba(63,125,138,0.7)', 'rgba(108,166,170,0.7)', 'rgba(24,58,76,0.95)'].forEach((c, i) => disc(PAD[0], PAD[1], PAD[2] - 0.35 - i * 1.5, c));
  JETS.forEach(([x, z]) => disc(PAD[0] + x, PAD[1] + z, 0.16, '#1b2a30'));
  // Set in the tiles for whoever looks down: what the spring was full of once.
  const BONE = 'rgba(226,214,182,0.85)';
  const tooth = (x, z, r, turn) => {
    g.save();
    g.translate(X(PAD[0] + x), X(PAD[1] + z));
    g.rotate(turn);
    g.fillStyle = BONE;
    g.beginPath();
    g.moveTo(L(-r), L(-r * 0.5));
    g.quadraticCurveTo(0, L(-r * 0.2), L(r), L(-r * 0.5));
    g.quadraticCurveTo(L(r * 0.4), L(r * 0.3), 0, L(r * 1.2));
    g.quadraticCurveTo(L(-r * 0.4), L(r * 0.3), L(-r), L(-r * 0.5));
    g.fill();
    g.restore();
  };
  [[-6, 2.6, 0.5, 0.4], [-2.2, -5.4, 0.4, 2], [4.2, 4.6, 0.6, -0.9], [-4.4, -3.4, 0.32, 3.6], [1, 6.6, 0.36, 1.2]].forEach((t) => tooth(...t));
  // A backbone with ribs, half round the middle.
  for (let i = 0; i < 15; i += 1) {
    const a = 2.3 + i * 0.16;
    const at = (r) => [PAD[0] + Math.cos(a) * r, PAD[1] + Math.sin(a) * r];
    const long = 0.35 + Math.sin((i / 14) * Math.PI) * 0.7;
    line([at(4.4 - long), at(4.4 + long)], 0.12, BONE);
    disc(...at(4.4), 0.17, BONE);
  }
  // The run-off from the pad finds its own way to the pond.
  g.lineJoin = 'round';
  line([[44.4, -11], [42, -10.2], [38, -8.6]], 1.1, 'rgba(48,96,108,0.55)');
  // Playground rubber: smoke rings blown from the foot of the stack.
  [[3, -50, 7.6, '#4d6674'], [3, -50, 5.9, '#c79b43'], [3, -50, 4.2, '#a8553a'], [-7, -43.6, 4.4, '#a8553a'], [-7, -43.6, 3, '#c79b43'], [10.5, -41, 4.2, '#c79b43'], [10.5, -41, 3, '#4d6674']].forEach(([x, z, r, c]) => disc(x, z, r, c));
  // Water marks where the outfall runs down to the pond.
  const run = g.createLinearGradient(X(-62), 0, X(-38), 0);
  run.addColorStop(0, 'rgba(42,54,28,0.85)');
  run.addColorStop(1, 'rgba(42,54,28,0.3)');
  g.fillStyle = run;
  g.fillRect(X(-62), X(18.9), L(25), L(2.2));
  const rand = mulberry(7);
  for (let i = 0; i < 26; i += 1) line([[-62 + i, 19 + rand() * 2], [-60 + i, 19 + rand() * 2]], 0.12, 'rgba(34,44,24,0.4)');
  // Down the middle of the trail, and where the road used to cross it.
  for (let x = -52; x < 53; x += 5) if (Math.abs(x + 14) > 6) line([[x, 45], [x + 2.4, 45]], 0.13, 'rgba(199,155,67,0.85)');
  [-17.2, -10.8].forEach((x) => line([[x, 41.8], [x, 48.2]], 0.35, 'rgba(228,226,212,0.85)'));
  text('RAIL', -24.4, 46.6, 1.5, -Math.PI / 2, 'rgba(228,226,212,0.75)', "'Arial Narrow', Arial, sans-serif");
  text('XING', -21.6, 46.6, 1.5, -Math.PI / 2, 'rgba(228,226,212,0.75)', "'Arial Narrow', Arial, sans-serif");
  // The edge of the platform is not the place to stand.
  rect(-46, -39.2, -16, -38.9, 'rgba(199,155,67,0.8)');
}

export const depot = {
  id: 'depot',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-52, -28], [0, -25.6], [43, -27], [52, -4], [49, 8], [49, 30], [40, 44], [0, 43.4], [-46, 43.6], [-59.8, 30], [-59.8, -8]], 0],
    ['scooter', [[43.6, -4], [33, -22.6], [0, -25], [-38, -19.4], [-43.6, 0], [-37, 21.6], [-14, 34.6], [14, 31.4], [38, 21]], 0.45],
    ['board', [[-52, -24], [-43.8, 0], [-37, 22], [-27, 31], [-40, 42.4], [-59.4, 38], [-59.8, 0]], 0.3],
    ['bike', [[-40, 46.8], [0, 46.8], [46, 46.6], [51, 34], [49, 28], [49, 6], [52, -4], [44, -26], [0, -24], [-44, -20], [-57, -18], [-59.8, 10], [-59, 38]], 0.7],
  ],
  people: {
    count: 34,
    spots: [
      [-31, -37.2, 'photo', -20, -33.4], [-51, -45, 'phone'], [-15, -37.6, 'talk'], [5, -39, 'talk'], [15, -44, 'photo', 3, -50], [38, -34.4, 'talk'],
      [28, -37.4, 'photo', 24, -39], [49, -37, 'coffee'], [43, -24.4, 'photo', 51, -13], [42.6, -14, 'talk'], [51, -3, 'phone'], [-6, 6, 'photo', 0, -20],
      [-11, 8, 'talk'], [-46, -4, 'talk'], [-45.6, 8, 'phone'], [46.6, 9, 'phone'], [-20, 33, 'phone'], [2, 31.6, 'photo', 0, 5], [24, 31, 'talk'],
      [-40, 43, 'coffee'], [12, 42.8, 'talk'], [42, 46, 'phone'], [-15, -27, 'photo', 0, 5], [19, -28, 'read'], [-44, -24, 'talk'],
      [49.6, 24, 'coffee'], [49.8, 19.4, 'talk'],
    ],
  },
  build,
  mask,
  paint,
  plants: (world, high) => thicket(world, high).filter((p, i) => p.z > -50 && i % 2),
  dress,
  mirror: [-0.32, 0], // the lake, or puddles
  landmarks: [...EDGES, 'boards', 'depot', 'car', 'carRamp', 'flatcar', 'cade', 'stack', 'castle', 'slide', 'engine', 'sandbox',
    'platform', 'buffer', 'shed', 'dock', 'sleepers', 'bed', 'swing', 'store', 'porch', 'picnic', 'table'],
  damp: [0.85, 0.42],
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
    haze: 0xcccdbe,
    fog: [46, 260],
    low: [0.77, 0.78, 0.69],
    high: [0.2, 0.39, 0.53],
    glow: [1, 0.9, 0.66],
    clouds: [[0.62, 0.68, 0.68], [1.16, 1.14, 1.02]],
    exposure: 0.95,
    air: 'mist',
    mist: 0.24,
    grade: {
      shades: [-0.01, 0.006, 0.008], lights: [0.006, 0.006, -0.012], punch: 0.24, color: 1.12,
    },
  },
};
