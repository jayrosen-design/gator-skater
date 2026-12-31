// The central campus: Library West, the Plaza of the Americas, Century Tower
// and Turlington Plaza. The drawing of it is in campus-dress.js.
import { planting } from '../scenery.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { dress, paint } from './campus-dress.js';

// The lawn and what crosses it, shared by the ground and by the wheels on it.
const LAWN = {
  x0: -43, x1: 43, z0: -32, z1: 22, cx: 0, cz: -5,
};
const ROUND = 7; // how much is taken off each corner
const HUB = 9.2;
// From door to door, with a width: Library West to the Auditorium, Smathers to
// Turlington, and the long walk across.
const PATHS = [
  [-27, -32, 27, 22, 4.6],
  [37, -32, -37, 22, 4.6],
  [-43, -5, 43, -5, 6.8],
];
// Where feet have won against the grass: [x, z, radius].
const WORN = [[-24.4, -29.4, 4.2], [24.4, 19.4, 4.2], [33.4, -29.4, 4.2], [-33.4, 19.4, 4.2], [30.8, 9.6, 5], [-9.6, 18.4, 4.2], [-5, 18.4, 4.2]];
// The short cut to the tower, round the oak that stands in the way.
const CUT = [[6, 22], [4.4, 14], [3.6, 3]];

const distToLine = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * t, pz - az - dz * t);
};

function isGrass(x, z) {
  const l = LAWN;
  if (x < l.x0 || x > l.x1 || z < l.z0 || z > l.z1) return false;
  const [ex, ez] = [Math.min(x - l.x0, l.x1 - x), Math.min(z - l.z0, l.z1 - z)];
  if (ex < ROUND && ez < ROUND && Math.hypot(ROUND - ex, ROUND - ez) > ROUND) return false;
  return Math.hypot(x - l.cx, z - l.cz) > HUB
    && PATHS.every(([ax, az, bx, bz, wide]) => distToLine(x, z, ax, az, bx, bz) > wide / 2)
    && WORN.every(([cx, cz, r]) => Math.hypot(x - cx, z - cz) > r)
    && CUT.every(([ax, az], i) => !i || distToLine(x, z, ...CUT[i - 1], ax, az) > 0.8);
}

// A low wall round a corner, in short lengths that a grind carries across.
function bend(world, cx, cz, r, from, to, opts) {
  const n = 6;
  const step = (to - from) / n;
  for (let i = 0; i < n; i += 1) {
    const a = from + step * (i + 0.5);
    world.ledge(cx + Math.sin(a) * r, cz + Math.cos(a) * r, 2 * r * Math.sin(Math.abs(step) / 2) + 0.06, 0.6, 0.5, { yaw: a, ...opts });
  }
}

// The central campus, compressed for play. North is -z, east is +x, metres.
function build() {
  const world = new World('campus', {
    x0: -60.6, x1: 60.6, z0: -71, z1: 69.6,
  });
  world.lawn = LAWN;
  world.isGrass = isGrass;
  const solid = (x, z, w, d, top, opts) => world.box(x, z, w, d, top, { look: 'none', ...opts });

  // --- Library West: a modern front porch, five feet up --------------------
  world.box(-26, -66, 60, 20, 20, { look: 'libraryWest' });
  world.box(-26, -51, 60, 10, 1.5, { look: 'porch' });
  world.ledge(-46.3, -46.25, 19.4, 0.5, 2, { look: 'parapet', name: 'Library Ledge' });
  world.ledge(-5.7, -46.25, 19.4, 0.5, 2, { look: 'parapet', name: 'Library Ledge' });
  world.ramp(-26, -43.5, 20, 5, 0, 1.5, N, { look: 'stairs', steps: 10 });
  [-36.3, -15.7].forEach((x) => {
    world.ramp(x, -43.5, 0.6, 5.2, 0.5, 2, N, { mat: 'stone' });
    world.rail([x, 2, -46.1], [x, 0.5, -40.9], 'ledge', 'Hubba');
  });
  [-31, -26, -21].forEach((x) => {
    world.rail([x, 2.25, -46.4], [x, 0.72, -40.9], 'rail', 'Library Handrail');
  });
  world.quarter(-53.5, -51.25, 9.5, 2.6, W, {
    base: 1.5, deck: 1.2, mat: 'concrete', name: 'Terrace Coping',
  });
  [-31.2, -20.8, -36, -16].forEach((x) => solid(x, -53.5, 0.4, 0.4, 6.1));
  solid(-40, -55.1, 3.6, 1.1, 2.9, { look: 'returns' });
  [[-10.6, -50.6], [-5.4, -51.4]].forEach(([x, z]) => solid(x, z, 0.9, 0.9, 2.3, { look: 'parasol' }));
  [-43.4, -14.4].forEach((x) => solid(x, -54.7, 1.1, 0.5, 1));
  solid(-46.6, -44.9, 15, 1.7, 1);

  // --- Book drop alley: the loading dock between the two libraries ----------
  world.ramp(5.3, -49, 2.6, 10, 0, 1.5, N, { mat: 'concrete' });
  world.box(5.3, -62.5, 2.6, 17, 1.5, { look: 'dock' });
  world.rail([6.5, 1.5, -70.4], [6.5, 1.5, -54.1], 'ledge', 'Loading Dock');
  world.rail([6.5, 1.94, -54.1], [6.5, 0.5, -44.4], 'rail', 'Access Rail');
  world.quarter(9.6, -66, 5, 3, N, { deck: 3.6, name: 'Book Drop Coping' });
  solid(4.55, -69.4, 1, 2.6, 2.6, { look: 'crates', mat: 'wood' });
  solid(4.5, -61, 0.5, 1.1, 1);
  [[4.2, -58.6], [11.8, -58.6]].forEach(([x, z]) => solid(x, z, 0.5, 1.4, 9));
  [3.6, 12.3].forEach((x) => solid(x, -44.6, 0.3, 0.3, 1.1));

  // --- Smathers Library ---------------------------------------------------
  world.box(37, -64, 50, 20, 13, { look: 'smathers' });
  world.ledge(37, -51.5, 12, 5, 0.9, { mat: 'terrace', name: 'Smathers Stoop' });
  world.ramp(37, -47.7, 8, 2.6, 0, 0.9, N, { look: 'stairs', steps: 6 });
  [32, 42].forEach((x) => {
    world.ledge(x, -47.7, 2, 2.6, 0.9, { mat: 'wall', name: 'Smathers Block' });
  });
  world.rail([37, 1.6, -49.2], [37, 0.7, -46.2], 'rail', 'Smathers Handrail');
  // The reading garden in the corner.
  solid(53.5, -45.4, 0.8, 0.8, 1.2, { look: 'sundial' });
  world.ledge(53.5, -49.6, 3.4, 0.6, 0.48, { look: 'bench', railKind: 'bench', name: 'Garden Bench' });
  world.ledge(57.7, -45.4, 0.6, 3.4, 0.48, { look: 'bench', railKind: 'bench', name: 'Garden Bench' });

  // --- Book Row: one long line under the libraries, along z = -36.3 ---------
  const seat = (x, z, yaw = 0, name = 'Bench') => world.ledge(x, z, 2.6, 0.55, 0.48, {
    look: 'bench', railKind: 'bench', name, yaw,
  });
  [-10.4, 14.4, 30].forEach((x) => seat(x, -34.1)); // off the line, against the kerb
  world.rail([-5, 0.5, -36.7], [5, 0.5, -36.7], 'rail', 'Flat Rail');
  world.ledge(22.6, -36.3, 6.4, 0.7, 0.95, { look: 'catalogue', mat: 'wood', name: 'Card Catalogue' });
  bend(world, 41.3, -30.3, 6, Math.PI, Math.PI / 2, { mat: 'wall', name: 'Corner Wall' });

  // --- Plaza of the Americas ---------------------------------------------
  world.pyramid(0, -5, 10.4, 10.4, 1.1, 3.1, { mat: 'stone' });
  world.ledge(0, -5, 4, 0.5, 1.55, { mat: 'granite', name: 'Plaza Hub Ledge' });
  [[20, -8.3], [20, -1.7], [-20, -8.3], [-20, -1.7]].forEach(([x, z]) => {
    world.ledge(x, z, 12, 0.5, 0.5, { mat: 'wall', name: 'Plaza Wall' });
  });
  // Benches along the diagonal walks, set just off the paving.
  seat(-14.1, -22.9, -Math.PI / 4);
  seat(16.9, 8.1, -Math.PI / 4);
  world.quarter(56.5, -5, 18, 3, E, { deck: 3.1, name: 'East Coping' });
  world.quarter(-56.5, -5, 18, 3, W, { deck: 3.1, name: 'West Coping' });
  world.rail([2.6, 0.62, -18.6], [12.6, 0.62, -23.9], 'line', 'Slackline');
  world.ledge(-7.3, 20.4, 5.4, 0.8, 0.85, { look: 'buffet', mat: 'wood', name: 'Lunch Table' });
  [[-11, 15.4], [-4.6, 15.4]].forEach(([x, z]) => world.ledge(x, z, 2.2, 0.8, 0.75, { look: 'picnic', mat: 'wood', name: 'Picnic Table' }));
  // Class is outside today: stone seats round a blackboard, under an oak.
  [-0.74, 0, 0.74].forEach((a) => seat(30.6 + Math.sin(a) * 3.6, 9.6 + Math.cos(a) * 3.6, a, 'Class Bench'));
  solid(29.6, 6.6, 1.7, 0.3, 1.7, { look: 'easel', yaw: 0.2 });

  // --- East: Peabody Hall, its bikes and its cellar --------------------------
  world.box(69, -5, 16, 70, 13, { look: 'peabody' });
  world.ramp(57.2, -28, 14, 4.2, 0, 2.1, E, { look: 'cellar' });
  world.box(60, -28, 1.6, 14, 2.1, { mat: 'wall' });
  world.ramp(47.3, 10, 3.4, 3.4, 0, 1, N, { mat: 'wood' });
  world.rail([47.3, 0.55, -13], [47.3, 0.55, -22], 'rail', 'Bike Rail');
  solid(59.2, 17, 2.4, 20, 1);
  solid(50.8, 25.6, 1.1, 1.1, 3, { look: 'kiosk' });

  // --- West: Leigh Hall, under repair ----------------------------------------
  world.box(-69, -5, 16, 70, 17, { look: 'leigh' });
  world.ramp(-57.2, -28, 14, 4.2, 0, 2.1, W, { mat: 'concrete' });
  world.box(-60, -28, 1.6, 14, 2.1, { mat: 'concrete' });
  world.ramp(-46.6, 10, 3.4, 3.4, 0, 1, N, { mat: 'wood' });
  world.ledge(-46.6, -18, 0.96, 6.6, 0.6, { look: 'pallets', name: 'Block Pallets' });
  world.box(-60, 17, 2, 24, 2.3, { look: 'hoarding' });
  world.ledge(-53.1, 23.4, 1.7, 3.6, 1.2, { look: 'container', name: 'Dumpster' });
  solid(-59.9, -17.5, 1.6, 3.8, 2);
  world.climb('Scaffold gap', -56.5, 30.5, N, 5, {
    run: 10.4, first: 4.6, gap: 5, second: 5,
  });

  // --- The south walk: two kickers over the steam pipe trench ----------------
  world.ramp(-9, 27.6, 3.4, 3.4, 0, 1, E, { mat: 'wood' });
  world.ramp(2, 27.6, 3.4, 3.4, 0, 1, W, { mat: 'wood' });
  [-24.4, 17.4, 40].forEach((x) => seat(x, 27.6));
  [24.3, 30.2].forEach((z) => solid(-3.5, z, 2.8, 0.6, 1.1));

  // --- University Auditorium and Century Tower ----------------------------
  world.box(32, 58, 44, 24, 11, { look: 'auditorium' });
  world.ledge(28, 44.4, 14, 3.2, 0.6, { mat: 'terrace', name: 'Auditorium Stoop' });
  world.ramp(28, 42, 9, 1.8, 0, 0.6, S, { look: 'stairs', steps: 4 });
  world.quarter(47.5, 43, 11, 3, S, { deck: 1.6, name: 'Auditorium Coping' });
  world.ledge(13, 44, 4.2, 0.8, 0.75, { look: 'cases', mat: 'wood', name: 'Flight Cases' });
  solid(38.6, 45.5, 1.7, 0.8, 1.35, { look: 'piano' });
  world.ledge(0, 52, 14, 14, 0.6, { mat: 'terrace', name: 'Tower Base' });
  world.box(0, 53, 7.6, 7.6, 48, { look: 'tower' });
  solid(5.4, 47, 1.7, 1.7, 2.4, { look: 'bell' });
  world.ramp(0, 43.9, 6, 2.2, 0, 0.6, S, { look: 'stairs', steps: 4 });
  world.ramp(-8.4, 52, 6, 2.8, 0, 0.6, E, { mat: 'concrete' });

  // --- Turlington Plaza, outside Marston Science Library -------------------
  world.box(-69, 52, 16, 36, 17, { look: 'marston' });
  world.box(-36, 76, 52, 12, 15, { look: 'turlington' });
  world.quarter(-38, 66.5, 24, 3, S, { deck: 2, mat: 'concrete', name: 'Turlington Coping' });
  world.quarter(-57.5, 42, 9, 3, W, { deck: 2, mat: 'concrete', name: 'Marston Coping' });
  const beam = (a, b, width) => {
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    const run = Math.hypot(dx, dz);
    world.ramp((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, width, run, a[1], b[1], Math.atan2(dx, dz), { look: 'none' });
    world.rail(a, b, 'beam', 'Yellow Beam');
  };
  beam([-47, 0.35, 44.5], [-36.5, 1.75, 51.5], 0.5);
  beam([-45, 0.6, 55.5], [-33, 0.6, 47], 0.5);
  world.ledge(-26, 58.5, 8.6, 0.55, 0.5, { mat: 'granite', name: 'Turlington Ledge', yaw: -0.588 });
  // One lane along z = 42: kicker, planter, kicker, rail, coping.
  world.ledge(-21, 42, 4, 4, 0.55, { mat: 'planter', name: 'Planter' });
  world.ramp(-26.6, 42, 3.4, 3.4, 0, 1.05, E, { mat: 'wood' });
  world.ramp(-15.4, 42, 3.4, 3.4, 0, 1.05, W, { mat: 'wood' });
  world.rail([-45, 0.5, 42], [-35, 0.5, 42], 'rail', 'Flat Rail');
  [[-50, 38.4, 5], [-31.5, 38.4, 5]].forEach(([x, z, w]) => world.ledge(x, z, w, 2, 0.55, { mat: 'planter', name: 'Planter' }));
  // The Potato, on a mound of banked brick.
  world.pyramid(-19.4, 52.6, 7.6, 7.6, 0.7, 2.2, { mat: 'brickOld' });
  world.box(-19.4, 52.6, 2.4, 2, 2.3, { look: 'rock', yaw: 0.4, base: 0.6 });
  // Two clubs with a table each, end to end.
  [57.6, 61.4].forEach((z) => world.ledge(-12.7, z, 2.2, 0.8, 0.75, { look: 'club', mat: 'wood', name: 'Club Table', yaw: W }));
  solid(-60.6, 59.6, 1.2, 2.3, 2);
  [47.3, 56.7].forEach((z) => solid(-58.45, z, 0.6, 0.6, 3.1));
  world.ramp(-17.5, 68.2, 2.8, 9, 0, 2, W, { mat: 'wood' });
  world.gaps.push({
    id: 'climb', name: 'Walk the plank', points: 900, from: [-23, -18, 66.6, 69.7], minY: 1.2, to: [-50, -25.9, 67.9, 69.7], maxY: 2.6,
  });

  // --- Edges ---------------------------------------------------------------
  const hedge = (x, z, w, d) => world.box(x, z, w, d, 2.2, { look: 'hedge' });
  hedge(53.5, -53, 14, 1.4);
  hedge(-58.8, -51, 3.6, 10);
  hedge(-61, -46, 1.6, 4);
  hedge(-61, 31.6, 2, 2.6);
  hedge(57.5, 47, 9, 2);
  hedge(5, 63, 10, 2);

  // --- Trees, palms and lamps ----------------------------------------------
  [
    [-12, -27.4, 1.05], [14.2, -26, 1.15], [0, -18.4, 0.95], [-34, -17, 1.1], [-25, -13.6, 0.85],
    [34.5, -17, 1], [25, -13.6, 0.9], [-33, 7, 1], [35.4, 6, 1.1], [0, 11, 1.1],
    [-14.6, 18, 0.95], [14, 16.4, 1.05],
  ].forEach(([x, z, s], i) => {
    solid(x, z, 0.95, 0.95, 5, { yaw: i });
    world.props.push({
      kind: 'oak', x, z, s, yaw: i * 2.4,
    });
  });
  [[-21, 42, 0.55], [-50, 38.4, 0.55], [-31.5, 38.4, 0.55], [14.6, -46.4, 0], [59.4, -52, 0],
    [55.5, 35, 0], [17.4, 40.6, 0], [38.6, 40.6, 0], [-8.8, 61.6, 0]].forEach(([x, z, y], i) => {
    if (y === 0) solid(x, z, 0.5, 0.5, 6);
    world.props.push({
      kind: 'palm', x, z, y, s: 0.9 + ((i * 7) % 5) * 0.07, yaw: i * 1.7,
    });
  });
  // Lamps stand in pairs, wherever a walk begins.
  [[-32, -34], [-21.6, -34], [31.6, -34], [42.4, -39], [21.4, 23.4], [32.6, 23.4], [-42.4, 23.4], [-31.4, 23.4],
    [44.4, -10], [44.4, 0], [-44.4, -10], [-44.4, 0], [6.6, 38.4], [-6.6, 38.4]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: Math.floor(i / 2) % 2,
    });
  });

  // --- Named gaps: leave the ground in `from`, touch down in `to` -----------
  world.gaps.push(
    {
      id: 'stairs', name: 'Library Stair Set', points: 750, from: [-36, -16, -56, -45.4], minY: 1.3, to: [-37, -15, -41.2, -30], maxY: 0.4,
    },
    {
      id: 'hub', name: 'Over the Hub', points: 500, from: [-5.3, 5.3, -10.3, 0.3], minY: 0.4, to: [-14, 14, -19, 9], maxY: 0.2,
    },
    {
      id: 'kicker', name: 'Kicker to Kicker', points: 500, from: [-11, -7, 25, 30], minY: 0.5, to: [-0.8, 9, 25, 30], maxY: 1.1,
    },
    {
      id: 'kicker', name: 'Kicker to Kicker', points: 500, from: [0, 4, 25, 30], minY: 0.5, to: [-16, -6.2, 25, 30], maxY: 1.1,
    },
    {
      id: 'planter', name: 'Planter Hop', points: 750, from: [-28.5, -24.6, 40, 44], minY: 0.5, to: [-18.6, -8, 39, 45], maxY: 1.2,
    },
    {
      id: 'planter', name: 'Planter Hop', points: 750, from: [-17.3, -13.4, 40, 44], minY: 0.5, to: [-34, -23.4, 39, 45], maxY: 1.2,
    },
  );

  return world;
}

const BEAMS = [-40.5, 49]; // the middle of the yellow sculpture

function mask({
  rect, line, disc, shape, GRASS, BRICK, CONC, HERRING, BASKET, STREET, SLAB, SETTS, TAR, SHELL,
}) {
  const l = LAWN;
  // A border course: a band of `edge` with the field inside it.
  const field = (x0, z0, x1, z1, fill, edge, wide = 0.5) => {
    rect(x0, z0, x1, z1, edge);
    rect(x0 + wide, z0 + wide, x1 - wide, z1 - wide, fill);
  };
  rect(-75, -75, 75, 75, GRASS);

  // Turlington first, for its rings run under everything else: poured concrete
  // with bands of dark brick, going out from the beams like ripples.
  rect(-61, 37.1, -10.4, 70, CONC);
  [[27.6, 26.8], [20.4, 19.6], [13.4, 12.6], [7, 3.4]].forEach(([out, inner]) => {
    disc(...BEAMS, out, STREET);
    disc(...BEAMS, inner, CONC);
  });
  rect(-10.4, 20, 61, 70, BRICK);
  rect(-61, -56, 61, 37.1, BRICK);
  rect(-56, 40.2, -10.4, 43.8, STREET);
  rect(-56, 40.6, -10.4, 43.4, SLAB);
  line([[-35, 52.5], [-20, 62.5]], 3.4, STREET);
  line([[-35, 52.5], [-20, 62.5]], 2.6, SLAB);
  disc(-19.4, 52.6, 6.2, SETTS);
  disc(-19.4, 52.6, 5.5, SHELL);
  field(-61, 47, -54, 57, SLAB, SETTS, 0.4);

  // Book Row: big pale slabs before Library West, basket weave before Smathers.
  field(-43.4, -46, 3.7, -33.2, SLAB, SETTS);
  [-36.3, -15.7].forEach((x) => rect(x - 0.3, -41, x + 0.3, -33.4, SETTS));
  field(12.4, -54, 61, -33.2, BASKET, SLAB, 0.7);
  field(32.6, -46.5, 41.4, -33.2, SLAB, SETTS, 0.4);
  disc(53.5, -45.4, 5.2, SLAB);
  disc(53.5, -45.4, 4.6, SHELL);
  // The alley, and the granite strip you cross to get into it.
  rect(4, -72, 12, -45, STREET);
  rect(9.1, -72, 9.5, -45, SETTS);
  rect(3.7, -45.4, 12.4, -33.2, SETTS);

  // West: the service road. East: street brick, a hundred years old.
  rect(-61, -46, -43.8, 30, TAR);
  rect(-48.6, -33.2, -44, 30, BRICK);
  rect(-49, -33.2, -48.6, 30, CONC);
  rect(43.8, -33.2, 61, 30, STREET);
  rect(48.4, -33.2, 48.9, 30, SLAB);
  rect(-61, 4.6, -53.4, 30.4, SHELL);

  // South walk, the trench across it, and the road.
  rect(-61, 23, 61, 30, BRICK);
  rect(-61, 29.4, 61, 30, SLAB);
  rect(-61, 30, 61, 30.5, SETTS);
  rect(-61, 30.5, 61, 36.6, TAR);
  rect(-61, 36.6, 61, 37.1, SETTS);
  shape([[-6.7, 25.7], [-5.4, 25.3], [-2.6, 25.6], [-0.4, 25.2], [-0.2, 29.2], [-2, 29.5], [-4.6, 29.2], [-6.8, 29.6]], SHELL);

  // The Auditorium's court and the tower's.
  field(9.6, 37.1, 61, 47, HERRING, SLAB, 0.6);
  field(23.2, 37.1, 32.8, 42, SLAB, SETTS, 0.4);
  field(-10.4, 37.1, 9.6, 66, SETTS, SLAB, 0.6);
  field(-3.3, 37.1, 3.3, 43, SLAB, SETTS, 0.3);
  rect(-10.4, 66, 10, 70, STREET);

  // Plaza of the Americas, with its corners taken off.
  [[1.1, SETTS], [0.7, SLAB], [0, GRASS]].forEach(([grow, kind]) => {
    const [x0, x1, z0, z1] = [l.x0 - grow, l.x1 + grow, l.z0 - grow, l.z1 + grow];
    const r = ROUND + grow;
    rect(x0 + r, z0, x1 - r, z1, kind);
    rect(x0, z0 + r, x1, z1 - r, kind);
    [x0 + r, x1 - r].forEach((x) => [z0 + r, z1 - r].forEach((z) => disc(x, z, r, kind)));
  });
  WORN.forEach(([x, z, r]) => disc(x, z, r, SHELL));
  WORN.slice(0, 4).forEach(([x, z, r]) => disc(x, z, r - 1, SLAB)); // where the diagonals set out
  line(CUT, 1.6, SHELL);
  const [one, two, axis] = PATHS;
  [one, two].forEach(([ax, az, bx, bz, wide]) => {
    line([[ax, az], [bx, bz]], wide, SLAB);
    line([[ax, az], [bx, bz]], wide - 0.9, HERRING);
  });
  // The long walk runs on over the roads at either side, to the ramps.
  rect(-61, axis[1] - 3.4, 61, axis[1] + 3.4, SETTS);
  rect(-61, axis[1] - 2.9, 61, axis[1] + 2.9, SLAB);
  [[HUB, SETTS], [HUB - 0.5, HERRING], [7.6, SLAB]].forEach(([r, kind]) => disc(l.cx, l.cz, r, kind));
}

export const campus = {
  id: 'campus',
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-46, -38], [-12, -40.4], [12, -40.4], [44, -39.4], [51.4, -32], [51, -5], [46, 33], [0, 34], [-46, 33], [-50.6, -5]], 0],
    ['scooter', [[-29, -29], [-10, -12], [10, -12], [32, -28], [46, 0], [24, 21], [9, 5], [-9, 5], [-30, 15.4], [-46, 1]], 0.1],
    ['bike', [[44, 31.6], [-8, 32], [-46, 31.6], [-51, -30], [-44, -39.4], [14, -42], [46, -41]], 0.55],
    ['board', [[-43, 40], [-28, 40.4], [-12.6, 38.6], [-14, 47], [-14.8, 63], [-26, 63.4], [-48, 61], [-53.5, 50]], 0.3],
    ['board', [[51.4, 23], [20, 36], [14, 39.4], [-24, 36], [-49.6, 22], [-50.6, -20], [-40, -38.6], [30, -39.4], [51.4, -26]], 0.7],
    ['scooter', [[24, -48.6], [14.6, -43], [9.4, -53], [9.4, -43], [-4, -42], [40, -41]], 0.4],
  ],
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  people: {
    count: 46,
    spots: [
      [-26, -49.6, 'talk'], [-39, -53, 'read'], [-8, -49, 'coffee'], [-46.6, -42.6, 'phone'], [9.2, -56, 'phone'],
      [22.6, -34.2, 'read', 22.6, -36.3], [31, -44, 'talk'], [51, -47, 'read'], [-16.4, -20.4, 'read'], [6, -21, 'photo', 8, -21.4],
      [-7.4, 18.6, 'talk'], [-9.4, 21.8, 'coffee'], [30.4, 7.6, 'talk'], [0, 4.6, 'photo', 0, -5], [38, -20, 'talk'],
      [49.4, 27, 'read', 50.8, 25.6], [55.4, 17, 'phone'], [-50.4, 26.6, 'coffee'], [28, 39, 'talk'], [37, 43, 'photo', 38.6, 45.5],
      [8.4, 45, 'photo', 0, 53], [-15, 58.6, 'talk'], [-24.6, 52.6, 'photo', -19.4, 52.6], [-54.6, 52, 'coffee'],
    ],
  },
  build,
  mask,
  paint,
  plants: () => [
    ...planting('azalea', [13.4, -53.6], [30.5, -53.6], 1.1),
    ...planting('azalea', [43.5, -53.6], [47, -53.6], 1.1),
    ...planting('azalea', [15.6, 45.7], [20.6, 45.7], 1.1),
    ...planting('azalea', [35.6, 45.7], [36.8, 45.7], 1.1),
  ],
  dress,
  mirror: [0],
  damp: [0.85, 0.355], // what is left of an afternoon shower
  landmarks: ['libraryWest', 'smathers', 'auditorium', 'tower', 'marston', 'turlington', 'peabody', 'leigh', 'porch', 'parapet', 'returns',
    'parasol', 'dock', 'crates', 'sundial', 'catalogue', 'buffet', 'picnic', 'easel', 'cellar', 'kiosk', 'pallets', 'hoarding', 'container',
    'cases', 'piano', 'bell', 'club'],
  title: [-22.6, 0, -34, 0.62],
};
