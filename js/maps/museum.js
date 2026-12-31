// The Florida Museum of Natural History. Follow the water: a blue river laid in
// the ground runs from the street round the mammoth, through every gallery both
// ways, and ends at the falls in the Butterfly Rainforest. Bright rooms and dark
// ones take turns.
import { planting, thicket } from '../scenery.js';
import { within } from '../water.js';
import {
  World, N, S, E, W,
} from '../world.js';
import { dress } from './museum-dress.js';

const CEIL = 7.5;
const TOP = 9.5;
const POOL = [[-2.6, 23.7], [-1.7, 22.8], [1.7, 22.8], [2.6, 23.7], [2.6, 28.1], [1.7, 29], [-1.7, 29], [-2.6, 28.1]];
const TALL = 1.12; // counters and cases: people jumping clear do not end up on top
const KERB = 0.56; // what keeps out everyone who has not jumped

function build() {
  const world = new World('museum', {
    x0: -62, x1: 62, z0: -60, z1: 60,
  });
  world.isWater = within(POOL);
  world.isGrass = (x, z) => {
    if (z < -34) return z > -56 && Math.abs(x) > 16 && Math.abs(x) < 36 && Math.abs(z + 45) > 2.2;
    if (z > 35) return z > 52.6 || z < 38;
    return x > 40.4 && z < 35 && (x < 47 || x > 58.6) && Math.abs(z - 18) > 3.4 && Math.hypot(x - 53, z - 18) > 7.6;
  };

  // --- Walls ------------------------------------------------------------------
  const out = {
    mat: 'stone', tint: [0.94, 0.9, 0.82], dado: { mat: 'brickPale', h: 3.4, tint: 1 },
  };
  const skin = (tint, dado) => ({
    mat: 'plaster', to: CEIL, tint, dado,
  });
  const lobby = skin([1, 0.88, 0.68], { mat: 'wood', h: 2.5, tint: [0.86, 0.62, 0.38] });
  const fossils = skin([0.2, 0.12, 0.075], { mat: 'stone', h: 1.15, tint: [0.4, 0.27, 0.17] });
  const cave = { mat: 'stone', to: CEIL, tint: [0.5, 0.39, 0.26] };
  const spring = skin([0.05, 0.17, 0.25], { mat: 'tile', h: 1.5, tint: [0.2, 0.5, 0.55] });
  // A sea of paint up to the horizon, and evening above it.
  const shore = skin([0.95, 0.74, 0.46], { mat: 'plaster', h: 1.9, tint: [0.17, 0.36, 0.37] });
  const snake = skin([0.09, 0.17, 0.1], { mat: 'plaster', h: 1.3, tint: [0.035, 0.07, 0.045] });
  const garden = { mat: 'stone', to: 1.2, tint: 0.85 };
  const jungle = { ...garden, to: TOP, tint: [0.62, 0.62, 0.48] };
  const wall = (axis, at, from, to, low, high, opts = {}) => world.wall(axis, at, from, to, { top: TOP, skins: [low, high], ...opts });
  wall('x', -30, -40.3, -14, out, cave);
  wall('x', -30, -14, 14, out, lobby, { doors: [[0, 9, 4.6]], windows: [[-9.2, 6, 0.5, 5.6], [9.2, 6, 0.5, 5.6]] });
  wall('x', -30, 14, 40.3, out, fossils);
  wall('z', -40, -30.3, -14, out, cave);
  wall('z', -40, -14, 4, out, spring, { doors: [[-4, 5, 3.6]] });
  wall('z', -40, 4, 34.3, out, snake);
  wall('z', 40, -30.3, 4, fossils, out);
  wall('z', 40, 4, 34.3, shore, out, { doors: [[18, 5, 3.6]], windows: [[9.5, 4, 1.2, 4.6]] });
  wall('x', 34, -40.3, -20, snake, out, { doors: [[-30, 5, 3.6]] });
  wall('x', 34, 20, 40.3, shore, out, { doors: [[30, 5, 3.6]] });
  wall('z', -14, -30, -9, cave, lobby, { doors: [[-12, 5.4, 4]] });
  wall('z', -14, -9, 4, spring, lobby);
  wall('z', 14, -30, 4, lobby, fossils, { doors: [[-12, 5.4, 4]] });
  wall('x', 4, -40, -20, spring, snake, { doors: [[-28, 5, 3.6]] });
  wall('x', 4, -20, -14, spring, jungle);
  wall('x', 4, -14, 14, lobby, jungle, { doors: [[0, 6, 4]], windows: [[-8.5, 6, 1, 4.4], [8.5, 6, 1, 4.4]] });
  wall('x', 4, 14, 20, fossils, jungle);
  wall('x', 4, 20, 40, fossils, shore, { doors: [[28, 5, 3.6]] });
  wall('z', -20, 4, 34, snake, jungle, { doors: [[20, 5, 3.6]] });
  wall('z', 20, 4, 34, jungle, shore, { doors: [[20, 5, 3.6]] });
  wall('x', 34, -20, 20, garden, garden, { doors: [[13, 5, 3.4]] });

  world.room('lobby', -14, -30, 14, 4, CEIL, {
    lights: [2, 5], tint: [1, 0.93, 0.82], size: [0.5, 2.6], lamp: [1.9, 1.6, 1.15], beams: 8,
  });
  world.room('fossils', 14, -30, 40, 4, CEIL, {
    lights: [4, 5], tint: [0.05, 0.04, 0.035], size: [0.34, 0.34], lamp: [2.4, 1.8, 1.1],
  });
  world.room('cave', -40, -30, -14, -14, 5.6, { bare: true });
  world.room('springs', -40, -14, -14, 4, CEIL, {
    lights: [5, 3], tint: [0.03, 0.09, 0.14], size: [0.4, 0.4], lamp: [0.5, 1.5, 2.1],
  });
  world.room('coast', 20, 4, 40, 34, CEIL, {
    lights: [3, 4], tint: [0.56, 0.7, 0.72], size: [0.7, 0.7], lamp: [2.2, 1.7, 1],
  });
  world.room('snake', -40, 4, -20, 34, CEIL, {
    lights: [3, 4], tint: [0.03, 0.055, 0.035], size: [0.34, 0.34], lamp: [1.3, 1.9, 1],
  });
  world.room('rainforest', -20, 4, 20, 34, 11, { open: true });
  // Low headroom that is not a doorway: under the mammoth, in the hut.
  const low = (x0, z0, x1, z1, ceil) => world.rooms.unshift({
    id: 'low', x0, z0, x1, z1, ceil, bare: true,
  });
  const post = (x, z, r, top) => world.box(x, z, r, r, top, { look: 'none' });

  // --- Lobby: the mammoth on its stand -------------------------------------------
  world.pyramid(0, -12, 5.6, 9, 0.5, 1.4, { mat: 'wood' });
  [[-1.1, -13.2], [1.1, -13.2], [-1.05, -10.4], [1.05, -10.4]].forEach(([x, z]) => post(x, z, 0.5, 4));
  low(-1.6, -14.6, 1.6, -9.4, 3.2);
  world.ledge(-9, -24, 5, 1.2, TALL, { look: 'desk', name: 'Ticket Desk' });
  world.ledge(-13.15, 0.85, 5.6, 1, TALL, { look: 'shop', yaw: W, name: 'Gift Shop Counter' });
  world.ledge(10.6, -21, 0.8, 5, 0.5, { look: 'bench', railKind: 'bench', name: 'Lobby Bench' });
  world.ledge(12.4, 0.6, 0.8, 4.6, 0.5, { look: 'bench', railKind: 'bench', name: 'Lobby Bench' });
  // Brass barriers, one for each way round him.
  world.rail([-4.6, 0.62, -21.6], [-4.6, 0.62, -12.4], 'brass', 'Mammoth Rail');
  // Leads round the stand and on through the rainforest door.
  world.rail([5.7, 0.62, -12.6], [3.4, 0.62, -3.6], 'brass', 'Lobby Rail');

  // --- Hall of fossils ---------------------------------------------------------------
  [-14.2, -9.8].forEach((z) => post(20.6, z, 0.8, 4));
  low(20, -14, 21.2, -10, 4.4);
  world.gaps.push({
    id: 'jaws', name: 'Into the jaws', points: 600, from: [14.6, 20.4, -13.8, -10.2], minY: 0, to: [20.9, 30, -14.5, -9.5], maxY: 1.6,
  }, {
    id: 'jaws', name: 'Out of the jaws', points: 600, from: [20.9, 29, -14.5, -9.5], minY: 0, to: [12, 20.4, -13.8, -10.2], maxY: 0.4,
  });
  world.pyramid(34, -12, 4.4, 3.6, 1.15, 1.5, { look: 'shell' });
  world.quarter(27, -27, 13, 2.2, N, { mat: 'wood', name: 'Dig Pit Coping' });
  world.box(37.8, -22, 3.6, 7.4, 0.35, { look: 'plinth' });
  world.box(37.8, -22, 2.4, 6, 4, { look: 'none' });
  world.rail([35.2, 0.62, -25.6], [35.2, 0.62, -17.6], 'brass', 'Mastodon Rail');
  world.ledge(37.6, -8, 1.2, 6, TALL, { look: 'case', name: 'Display Case' });
  world.ledge(20.4, -3.4, 6, 1.2, TALL, { look: 'case', name: 'Display Case' });
  world.ledge(17, -22, 1.2, 5, TALL, { look: 'case', name: 'Display Case' });

  // --- Water: the cave, then the spring it feeds --------------------------------------
  world.quarter(-28, -27.3, 14, 1.9, N, { mat: 'stone', name: 'Limestone Lip' });
  [[-20, -21], [-37, -25], [-34, -18], [-24, -15.4], [-17.4, -27.4]].forEach(([x, z]) => post(x, z, 1, 5));
  world.ledge(-27, -5, 7, 2.6, 0.75, { look: 'boat', name: 'Glass-bottom Boat' });
  world.ramp(-32.2, -5, 2.6, 3.4, 0, 0.75, E, { mat: 'wood' });
  world.rail([-19, 0.62, -7], [-19, 0.62, 1], 'rail', 'Spring Run Rail');

  // --- Butterfly Rainforest --------------------------------------------------------------
  world.box(0, 31.8, 11, 4, 6, { look: 'falls' });
  // A stone kerb all the way round the pool, too high to roll over. The way
  // across is a jump, from boards as level as the rest of the floor.
  const kerb = (x, z, w, d, yaw = 0) => world.ledge(x, z, w, d, KERB, { look: 'kerb', name: 'Falls Kerb', yaw });
  [-1, 1].forEach((k) => {
    kerb(k * 2.95, 25.9, 0.7, 4.6);
    kerb(0, 25.9 + k * 3.45, 3.6, 0.7);
    [-1, 1].forEach((j) => kerb(k * 2.4, 25.9 + j * 2.9, 0.7, 2, -k * j * (Math.PI / 4)));
    world.rail([k * 11, 0.8, 28.7], [k * 5.8, 0.8, 28.7], 'timber', 'Boardwalk Rail');
  });
  world.gaps.push({
    id: 'splash', name: 'Over the falls pool', points: 700, from: [-9, -2.4, 22.6, 29.2], minY: 0, to: [3, 14, 21.6, 29.6], maxY: 0.8,
  }, {
    id: 'splash', name: 'Over the falls pool', points: 700, from: [2.4, 9, 22.6, 29.2], minY: 0, to: [-14, -3, 21.6, 29.6], maxY: 0.8,
  });
  world.ledge(-10, 12, 10, 1.8, 0.55, { look: 'bed', name: 'Orchid Bed' });
  world.ledge(10, 12, 10, 1.8, 0.55, { look: 'bed', name: 'Orchid Bed' });
  world.box(-16.1, 30.8, 6.8, 5.4, TALL, { look: 'bed' });
  world.box(17.6, 30.6, 3.6, 5.6, TALL, { look: 'bed' });
  world.box(-17.6, 7, 3.6, 4.6, TALL, { look: 'bed' });
  world.box(17.6, 7, 3.6, 4.6, TALL, { look: 'bed' });
  world.rail([-15.6, 1.05, 15.6], [-4.6, 0.7, 19], 'root', 'Strangler Fig Root');

  world.box(-17.9, 14.4, 1.5, 1.5, 9, { look: 'fig', yaw: 0.4 });

  // --- The Calusa coast ------------------------------------------------------------------
  world.pyramid(31, 12, 9, 8.4, 1.2, 2.8, { look: 'mound' });
  [[29.2, 10.6], [32.8, 10.6], [32.8, 13.4], [29.2, 13.4]].forEach(([x, z]) => post(x, z, 0.3, 4));
  low(28.9, 10.3, 33.1, 13.7, 4.4);
  world.box(26.6, 26.4, 7, 3, 0.5, { mat: 'wood' });
  world.ramp(21.9, 26.4, 3, 2.4, 0, 0.5, E, { mat: 'wood' });
  world.ramp(31.3, 26.4, 3, 2.4, 0, 0.5, W, { mat: 'wood' });
  world.rail([23.4, 1.12, 27.7], [29.8, 1.12, 27.7], 'timber', 'Mangrove Rail');
  world.ledge(36.6, 27, 0.95, 6, 0.6, { look: 'canoe', railKind: 'canoe', name: 'Dugout Canoe' });

  // --- Titanoboa ----------------------------------------------------------------------------
  const body = [[-36.6, 9.2], [-27, 13.4], [-34.4, 20.6], [-25, 23.2]];
  for (let i = 1; i < body.length; i += 1) {
    const [ax, az] = body[i - 1];
    const [bx, bz] = body[i];
    const len = Math.hypot(bx - ax, bz - az);
    world.ledge((ax + bx) / 2, (az + bz) / 2, 0.8, len - 0.6, 0.85, {
      yaw: Math.atan2(bx - ax, bz - az), look: 'none', railKind: 'snake', name: 'Titanoboa',
    });
  }
  world.serpent = body;

  // --- Plaza to the north --------------------------------------------------------------------
  world.ledge(-25, -38, 12, 1, 1.1, { mat: 'granite', name: 'Museum Sign' });
  [-12, 12].forEach((x) => world.ledge(x, -39, 1.4, 9, 0.6, { mat: 'planter', name: 'Plaza Planter' }));
  world.quarter(-50, -57, 15, 2.8, N, { mat: 'concrete', name: 'West Coping' });
  world.quarter(50, -57, 15, 2.8, N, { mat: 'concrete', name: 'East Coping' });
  world.pyramid(-50, -36, 8, 8, 1, 3, { mat: 'concrete' });
  world.ledge(20, -45, 9, 0.8, 0.5, { look: 'bench', railKind: 'bench', name: 'Plaza Bench' });
  world.rail([-5, 0.6, -48], [5, 0.6, -48], 'rail', 'Plaza Rail');

  // --- West: deliveries -------------------------------------------------------------------------
  world.ramp(-60, -6, 12, 3.6, 0, 1.4, W, { mat: 'concrete' });
  world.ramp(-51, 16.6, 4, 3.2, 0, 1.15, S, { mat: 'wood' });
  world.ramp(-51, 24.6, 4, 3.2, 0, 1.15, N, { mat: 'wood' });
  world.box(-51, 20.6, 2.6, 1.6, TALL, { look: 'crate' });
  world.gaps.push({
    id: 'delivery', name: 'Handle with care', points: 400, from: [-53.5, -48.5, 14.5, 18.6], minY: 0.5, to: [-54, -48, 22.8, 32], maxY: 1.2,
  }, {
    id: 'delivery', name: 'Handle with care', points: 400, from: [-53.5, -48.5, 22.6, 26.6], minY: 0.5, to: [-54, -48, 9, 18.6], maxY: 1.2,
  });
  world.box(-41.5, 4.6, 2.2, 4.2, 2.6, { look: 'skip' });
  world.box(-46.1, -17.4, 5, 2.1, 2.3, { look: 'van' });
  world.box(-44.9, 33, 2.9, 1.4, 2.1, { look: 'forklift' });
  world.ledge(-41.6, 20.4, 2, 12, 0.9, { look: 'dock', name: 'Loading Dock' });
  world.ramp(-41.6, 12.2, 2, 4.4, 0, 0.9, S, { mat: 'concrete' });
  world.quarter(-50, 57, 14, 2.8, S, { mat: 'concrete', name: 'Loading Dock Coping' });
  world.climb('Container gap', -59.4, 31, S, 3.4, {
    rise: 2.6, run: 10, first: 6, gap: 5, second: 7.4, look: 'container',
  });

  // --- South, the nature trail. East, the butterfly garden ------------------------------------------
  world.quarter(51, 57, 14, 2.8, S, { mat: 'concrete', name: 'Trail Coping' });
  world.ledge(0, 46.2, 14, 0.8, 0.5, { look: 'bench', railKind: 'bench', name: 'Trail Bench' });
  world.rail([-26, 0.62, 48], [-14, 0.62, 48], 'rail', 'Trail Rail');
  world.pyramid(24, 48, 8, 7, 0.9, 2.6, { mat: 'wood' });
  world.ledge(53, -21, 2.2, 8, 0.6, { mat: 'planter', name: 'Milkweed Bed' });
  world.ledge(53, 2, 0.9, 12, 0.55, { mat: 'granite', name: 'Garden Wall' });
  world.ledge(53, 32, 0.9, 10, 0.55, { mat: 'granite', name: 'Garden Wall' });

  // --- Trees ----------------------------------------------------------------------------------------
  const tree = (kind, x, z, s, i) => {
    world.props.push({
      kind, x, z, s, yaw: i * 2.1,
    });
    const r = kind === 'oak' ? 0.9 : 0.5;
    world.box(x, z, r, r, 5, { look: 'none', yaw: i });
  };
  [[-31, -51], [31, -51], [47, 46.6], [-34, 54], [11, 54.6]].forEach(([x, z], i) => tree('oak', x, z, 1 + (i % 3) * 0.14, i));
  [[-17.6, -35], [17.6, -35], [-24, -52], [25, -40], [43.6, -26], [43.6, -8], [43.6, 8], [43.6, 28], [60.6, -14], [60.4, 30.4], [-43.4, 36.4], [37, 36.4], [-6, 54]].forEach(([x, z], i) => tree('palm', x, z, 1 + (i % 3) * 0.1, i));
  // Two of them have grown up through the rainforest.
  [[-16, 29.6], [17.6, 7.2], [-17.8, 7.4], [17.8, 31]].forEach(([x, z], i) => world.props.push({
    kind: 'palm', x, z, s: 1.05 + i * 0.08, yaw: i * 1.3, y: 1,
  }));
  [[-6, -34], [6, -34], [-42.6, -10], [-42.6, 30], [42.4, 22.4], [25, 36.4]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2,
    });
    post(x, z, 0.3, 4);
  });
  return world;
}

function mask({
  rect, line, disc, shape, GRASS, BRICK, CONC, HERRING, SLAB, SETTS, TAR, SHELL, TILE, WATER,
}) {
  rect(-75, -75, 75, 75, GRASS);
  // The street front: a broad walk between two lawns, crossed by a path.
  rect(-62.6, -60.6, 62.6, -30, SLAB);
  [-1, 1].forEach((k) => rect(k > 0 ? 16 : -36, -56, k > 0 ? 36 : -16, -34, GRASS));
  rect(-36, -47.2, 36, -42.8, SLAB);
  rect(-9.6, -60.6, 9.6, -30, HERRING);
  rect(-6, -60.6, 6, -30, SLAB);
  [-54, -47.6, -42.4, -36].forEach((z) => rect(-9.6, z - 0.5, 9.6, z + 0.5, SETTS));
  // Two finds, a good deal larger than life: a sand dollar and a shark's tooth.
  const [dx, dz] = [50, -45];
  disc(dx, dz, 5.4, SETTS);
  disc(dx, dz, 5, HERRING);
  for (let i = 0; i < 5; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const at = (r, w) => [dx + Math.sin(a) * r + Math.cos(a) * w, dz - Math.cos(a) * r + Math.sin(a) * w];
    shape([at(0.7, 0), at(1.7, 0.62), at(2.9, 0.72), at(3.8, 0), at(2.9, -0.72), at(1.7, -0.62)], SLAB);
  }
  const tooth = (k) => [[-5.2, -2.6], [-3.9, -4.2], [-1.4, -3.1], [0, -2.5], [1.4, -3.1], [3.9, -4.2], [5.2, -2.6], [3.4, 0.2], [1.6, 3.6], [0, 5.6], [-1.6, 3.6], [-3.4, 0.2]].map(([x, z]) => [-50 + x * k, -45.6 + z * k]);
  shape(tooth(1.08), SETTS);
  shape(tooth(1), HERRING);
  shape([[-54.2, -47.6], [-51.3, -46.6], [-50, -46], [-48.7, -46.6], [-45.8, -47.6], [-46.4, -46.4], [-50, -44.8], [-53.6, -46.4]], SLAB);
  // The yard, where things are delivered.
  rect(-62.6, -30, -40, 35.4, TAR);
  rect(-43.4, -30, -40, 9.6, CONC);
  // The trail: shell sand through the grass, and boards where it is wet.
  rect(-62.6, 35, 62.6, 60.6, GRASS);
  rect(-62.6, 38, 62.6, 52.6, SHELL);
  rect(-62.6, 50, -40, 60.6, CONC);
  rect(40, 50, 62.6, 60.6, CONC);
  [-30, 13, 30].forEach((x) => line([[x, 34], [x, 42]], 5, SHELL));
  // The butterfly garden: one walk between two beds, and a mosaic half way.
  rect(40, -30, 62.6, 35, GRASS);
  rect(47, -30, 58.6, 38, SETTS);
  rect(47.6, -30, 58, 38, HERRING);
  // Where the walk widens, narrows or meets something, it changes underfoot.
  rect(51, -26, 55, -16, SETTS);
  [[-30, -28.8], [-8.4, -7.2], [36.6, 38]].forEach(([a, b]) => rect(47.6, a, 58, b, SLAB));
  line([[53, -7.2], [53, 10.4]], 2.2, SLAB);
  line([[53, 25.6], [53, 36.6]], 2.2, SLAB);
  rect(40, 14.6, 48, 21.4, HERRING);
  disc(53, 18, 7.4, SETTS);
  disc(53, 18, 6.6, SLAB);
  // Indoors.
  rect(-14, -30, 14, 4, TILE);
  rect(-40, -30, -14, -14, SHELL);
  rect(-40, -14, -14, 4, TILE);
  rect(14, -30, 40, 4, SHELL);
  rect(-40, 4, 40, 34, SHELL);
  rect(-20, 18, 20, 22, SLAB);
  rect(-3, 4, 3, 18, SLAB);
  rect(10.8, 22, 15.2, 34, SLAB);
  disc(0, 20, 4.6, BRICK);
  shape(POOL, WATER);
}

// The state, roughly, with the panhandle running west.
const FLORIDA = [
  [-9, -5], [1.6, -4.7], [1.9, -4.3], [5.2, -4.4], [5.5, -4.9], [6, -4.7], [6.6, -2.2], [8.4, 1.2], [9.2, 4.4], [8.9, 6.9], [7.6, 7.7],
  [6.6, 6.2], [5.2, 4.1], [4.2, 3.4], [3.7, 0.9], [3.2, -1.4], [1.2, -3.2], [0, -2.9], [-1.4, -1.9], [-3, -2.7], [-5.4, -3.8], [-8.8, -4],
];

// The river: in from the street, round both sides of the mammoth, and by way of
// every gallery to the falls.
const RIVER = [
  [[1.4, -63], [-1.6, -55], [1.8, -47], [-1.4, -39], [0.4, -32], [0, -24]],
  [[0, -24], [-2.6, -21.4], [-7.6, -18.6], [-9.4, -13.6], [-14, -12], [-18, -11.4]],
  [[0, -24], [2.6, -21.4], [7.6, -18.6], [9.4, -13.6], [14, -12], [20.6, -12], [26, -13.4], [27.4, -8], [26.6, -3], [28, 4], [27, 7], [24, 11], [24.4, 16], [20, 20], [14, 20.7], [7, 19.4], [2, 20.4], [0, 22.2]],
  [[-28, 1], [-28, 5], [-24.2, 9], [-23, 15], [-20, 20], [-14, 20.7], [-7, 19.4], [-2, 20.4], [0, 22.2]],
];
// Corners cut twice over make a curve.
const curve = (points) => {
  const cut = (list) => [list[0], ...list.slice(1).flatMap((q, i) => {
    const p = list[i];
    return [0.25, 0.75].map((t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
  }), list[list.length - 1]];
  return cut(cut(cut(points)));
};

const BLOCK = '"Arial Black", Impact, sans-serif';

function paint(brush) {
  const {
    g, line, shape, X, L,
  } = brush;
  g.lineJoin = 'round';
  // Lays the river within a rectangle, in the colours of that room.
  const river = ([x0, z0, x1, z1], [edge, deep, mid, light]) => {
    g.save();
    g.beginPath();
    g.rect(X(x0), X(z0), L(x1 - x0), L(z1 - z0));
    g.clip();
    const runs = RIVER.map(curve);
    [[1.9, edge], [1.7, deep], [1.1, mid], [0.45, light]].forEach(([wide, color]) => runs.forEach((run) => line(run, wide, color)));
    // Laid in slabs of glass, no two quite the same blue.
    runs.forEach((run) => run.slice(1).forEach(([x, z], i) => {
      const [px, pz] = run[i];
      const len = Math.hypot(x - px, z - pz);
      const [nx, nz] = [((z - pz) / len) * 0.85, ((px - x) / len) * 0.85];
      if (i % 3 === 1) shape([[px + nx, pz + nz], [px - nx, pz - nz], [x - nx, z - nz], [x + nx, z + nz]], i % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(0,20,30,0.12)');
      line([[px + nx, pz + nz], [px - nx, pz - nz]], 0.045, 'rgba(10,30,36,0.4)');
    }));
    g.restore();
  };
  plaza(brush, river);
  lobby(brush, river);
  fossilFloor(brush, river);
  waterFloors(brush, river);
  southHalls(brush, river);
  yard(brush);
}

const BLUES = ['#a5854e', '#2f5866', '#467682', '#7da3a2'];

function plaza({ text, disc }, river) {
  river([-9.6, -60.6, 9.6, -30], BLUES);
  text('MEGALODON', -50, -44.3, 0.66, 0, '#ead9b4');
  text('×58', -50, -43.2, 0.66, 0, '#ead9b4');
  text('SAND DOLLAR ×125', 50, -38.4, 0.9, 0, '#5f4526');
  // Rivers of the state, in the order you would get wet.
  [['SUWANNEE', -52], ['SANTA FE', -44.8], ['ICHETUCKNEE', -39.2]].forEach(([name, z], i) => text(name, i % 2 ? -3.6 : 3.6, z, 0.62, Math.PI, '#8a6a3a'));
  [[-5, -32.6], [5, -32.6]].forEach(([x, z]) => disc(x, z, 0.16, '#b89150'));
}

function lobby({
  g, rect, line, disc, shape, text, X, L,
}, river) {
  rect(-14, -30, 14, 4, 'rgba(206,176,128,0.9)');
  // Terrazzo, darker under him and round the edge.
  for (let i = 0; i < 700; i += 1) disc(-13.9 + ((i * 7.31) % 27.8), -29.9 + ((i * 3.97) % 33.8), 0.03 + (i % 4) * 0.02, ['rgba(120,70,40,0.5)', 'rgba(250,240,214,0.7)', 'rgba(60,84,86,0.45)'][i % 3]);
  disc(0, -12, 7.6, 'rgba(118,70,38,0.42)');
  g.strokeStyle = '#8a5f3a';
  [[0.7, 0.34], [1.2, 0.07]].forEach(([inset, wide]) => {
    g.lineWidth = L(wide);
    g.strokeRect(X(-14 + inset), X(-30 + inset), L(28 - inset * 2), L(34 - inset * 2));
  });
  // A sunburst from under the mammoth, in brass.
  for (let i = 0; i < 24; i += 1) {
    const a = (i / 24) * Math.PI * 2;
    line([[Math.sin(a) * 6, -12 + Math.cos(a) * 6], [Math.sin(a) * 7.6, -12 + Math.cos(a) * 7.6]], 0.07, '#b89150');
  }
  g.lineWidth = L(0.12);
  g.beginPath();
  g.arc(X(0), X(-12), L(6), 0, 7);
  g.stroke();
  river([-14, -30, 14, 4], BLUES);
  // The state, and roughly where you are in it.
  const at = ([x, z]) => [x * 0.42 + 8.8, z * 0.42 - 5];
  shape([...FLORIDA, FLORIDA[0]].map(at), '#b98a4e');
  shape(FLORIDA.map(([x, z]) => at([x * 0.965, z * 0.965])), '#4c6b4d');
  disc(...at([4.4, -2]), 0.17, '#a33a26');
  text('YOU ARE HERE', 8, -7.7, 0.4, Math.PI, '#a33a26', BLOCK);
  // Dust, from somebody who came in by the back.
  tracks({ g, X, L }, [[-13.4, -11], [-9, -11.6], [-3.6, -12]], 'rgba(120,96,64,0.5)');
}

// The prints of something very heavy, walking.
function tracks({ g, X, L }, points, color) {
  g.fillStyle = color;
  points.slice(1).forEach(([x1, z1], i) => {
    const [x0, z0] = points[i];
    const len = Math.hypot(x1 - x0, z1 - z0);
    const [dx, dz] = [(x1 - x0) / len, (z1 - z0) / len];
    for (let d = 0.6; d < len; d += 1.5) {
      [-1, 1].forEach((k) => {
        const u = d + (k > 0 ? 0.75 : 0);
        const [x, z] = [x0 + dx * u - dz * k * 0.62, z0 + dz * u + dx * k * 0.62];
        g.beginPath();
        g.ellipse(X(x), X(z), L(0.3), L(0.27), 0, 0, 7);
        g.fill();
        [-0.6, 0, 0.6].forEach((a) => {
          const h = Math.atan2(dx, dz) + a;
          g.beginPath();
          g.arc(X(x + Math.sin(h) * 0.36), X(z + Math.cos(h) * 0.36), L(0.08), 0, 7);
          g.fill();
        });
      });
    }
  });
}

// Fossils: dark packed earth, and the river long dry. Bands across the floor
// count the ages on the way to the sea.
function fossilFloor({
  rect, line, disc, text,
}, river) {
  rect(14, -30, 40, 4, 'rgba(52,35,24,0.88)');
  for (let i = 0; i < 120; i += 1) disc(14.4 + ((i * 7.77) % 25), -29.6 + ((i * 4.31) % 33), 0.05 + (i % 4) * 0.035, ['rgba(150,112,74,0.5)', 'rgba(24,15,10,0.6)'][i % 2]);
  river([14, -30, 40, 4], ['#3a2618', '#8f6d47', '#b08a5c', '#c8a878']);
  [['EOCENE', '50', '#c9a13a'], ['OLIGOCENE', '30', '#b8743a'], ['MIOCENE', '15', '#a8512c'], ['PLIOCENE', '4', '#76713a'], ['PLEISTOCENE', '1', '#4d7184']].forEach(([name, age, color], i) => {
    const z = -8.6 + i * 2.5;
    rect(30, z, 39.4, z + 0.12, color);
    text(name, 33.6, z + 0.75, 0.62, Math.PI, color, BLOCK);
    text(`${age} MILLION`, 33.6, z + 1.4, 0.34, Math.PI, '#a58d6c', BLOCK);
  });
  // The dig: a sand pit under string.
  rect(20.2, -26, 33.8, -22.6, '#a88455');
  rect(20.6, -25.7, 33.4, -22.9, '#c8a873');
  for (let x = 20.6; x <= 33.5; x += 1.6) line([[x, -25.7], [x, -22.9]], 0.05, 'rgba(255,250,236,0.8)');
  for (let z = -25.7; z <= -22.8; z += 1.4) line([[20.6, z], [33.4, z]], 0.05, 'rgba(255,250,236,0.8)');
  [[22, -24.6, 0.5], [22.7, -24.4, 0.4], [23.4, -24.3, 0.3], [30, -23.6, 0.55], [30.5, -24.1, 0.4]].forEach(([x, z, w], i) => line([[x, z], [x + w, z + 0.3 - (i % 2) * 0.5]], 0.14, '#7a5636'));
}

function waterFloors({
  g, rect, line, disc, shape, text, X, L,
}, river) {
  // The cave: flowstone, paler where drips have built it up.
  rect(-40, -30, -14, -14, 'rgba(92,70,46,0.72)');
  for (let i = 0; i < 40; i += 1) disc(-39 + ((i * 8.3) % 24), -29 + ((i * 5.9) % 14), 0.3 + (i % 5) * 0.2, i % 2 ? 'rgba(150,120,82,0.28)' : 'rgba(48,34,22,0.3)');
  // The spring under its glass floor: down through the blue to the vent.
  rect(-40, -14, -14, 4, 'rgba(30,52,58,0.92)');
  const [gx, gz, gw, gd] = [-38, -12.4, 22, 14.4];
  g.save();
  g.beginPath();
  g.rect(X(gx), X(gz), L(gw), L(gd));
  g.clip();
  rect(gx, gz, gx + gw, gz + gd, '#a9c9a8');
  [[1.5, 1, '#8fc4ae'], [1.22, 0.94, '#5fb0a8'], [0.96, 0.8, '#3897a2'], [0.68, 0.6, '#1f7894'], [0.42, 0.4, '#155a7c'], [0.2, 0.22, '#0b2d4a']].forEach(([a, b, color], k) => {
    shape(Array.from({ length: 40 }, (_, i) => {
      const t = (i / 40) * Math.PI * 2;
      const wob = 1 + 0.09 * Math.sin(t * 3 + k) + 0.05 * Math.sin(t * 7 + k * 2);
      return [-27 + Math.sin(t) * 8.6 * a * wob, -5.2 + Math.cos(t) * 6.6 * b * wob];
    }), color);
  });
  // Eelgrass, a shoal, and a manatee who has seen it all.
  for (let i = 0; i < 70; i += 1) {
    const [x, z] = [gx + ((i * 5.3) % gw), gz + ((i * 3.7) % gd)];
    if (Math.hypot((x + 27) / 8, (z + 5.2) / 6) > 1.02) line([[x, z], [x + 0.35, z + 0.5], [x + 0.2, z + 1.1]], 0.07, i % 2 ? '#4f8a62' : '#6ba277');
  }
  for (let i = 0; i < 22; i += 1) {
    const [x, z] = [-34.6 + ((i * 1.9) % 7), -9.6 + ((i * 0.83) % 2.6)];
    shape([[x, z], [x + 0.3, z - 0.1], [x + 0.55, z], [x + 0.75, z - 0.12], [x + 0.75, z + 0.12], [x + 0.55, z], [x + 0.3, z + 0.1]], '#d5ecd8');
  }
  shape(Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    return [-20.6 + Math.sin(t) * 0.85, 0 + Math.cos(t) * 1.6];
  }), '#7d8f8a');
  disc(-20.6, 1.6, 0.52, '#7d8f8a');
  shape([[-21.2, -1.4], [-20, -1.4], [-19.8, -2.5], [-20.6, -2.8], [-21.4, -2.5]], '#7d8f8a');
  [-1, 1].forEach((k) => shape([[-20.6 + k * 0.7, 0.8], [-20.6 + k * 1.5, 0.3], [-20.6 + k * 1.4, -0.1], [-20.6 + k * 0.7, 0.3]], '#6f807c'));
  g.restore();
  // Bright steel between the panes, a bolt at every corner and the lamps
  // mirrored in each, so nobody takes it for water.
  for (let i = 0; i < 10; i += 1) {
    for (let j = 0; j < 6; j += 1) {
      const [x, z] = [gx + (i * gw) / 10, gz + (j * gd) / 6];
      const pane = 'rgba(255,255,255,0.24)';
      shape([[x + 0.3, z + 1.7], [x + 1.4, z + 0.3], [x + 1.75, z + 0.3], [x + 0.65, z + 1.7]], pane);
      shape([[x + 0.85, z + 1.7], [x + 1.95, z + 0.3], [x + 2.03, z + 0.3], [x + 0.93, z + 1.7]], pane);
    }
  }
  [['#2c3539', 0.26], ['#a9b1ae', 0.17]].forEach(([color, wide]) => {
    for (let i = 0; i <= 10; i += 1) line([[gx + (i * gw) / 10, gz], [gx + (i * gw) / 10, gz + gd]], wide, color);
    for (let j = 0; j <= 6; j += 1) line([[gx, gz + (j * gd) / 6], [gx + gw, gz + (j * gd) / 6]], wide, color);
  });
  for (let i = 0; i <= 10; i += 1) for (let j = 0; j <= 6; j += 1) disc(gx + (i * gw) / 10, gz + (j * gd) / 6, 0.07, '#4c5759');
  g.strokeStyle = '#c9a13a';
  g.lineWidth = L(0.22);
  g.strokeRect(X(gx - 0.35), X(gz - 0.35), L(gw + 0.7), L(gd + 0.7));
  text('GLASS FLOOR · IT HOLDS · WE CHECKED', -27, 3, 0.62, 0, '#c9a13a', BLOCK);
  text('GLASS FLOOR', -39.1, -4, 0.62, -Math.PI / 2, '#c9a13a', BLOCK);
  text('GLASS FLOOR', -15, -4.6, 0.62, Math.PI / 2, '#c9a13a', BLOCK);
  river([-16, -14, -14, 4], BLUES);
}

function southHalls({
  rect, line, disc, shape, text,
}, river) {
  // South Florida at low tide: dry sand, then ripples, then mud with crab holes.
  rect(20, 4, 40, 34, 'rgba(236,206,150,0.72)');
  shape([[20, 22.8], [25, 23.8], [30, 22.6], [35, 24], [40, 23], [40, 34], [20, 34]], 'rgba(150,120,82,0.5)');
  shape([[20, 28.6], [27, 29.4], [33, 28.6], [40, 29.6], [40, 34], [20, 34]], 'rgba(112,88,62,0.5)');
  for (let i = 0; i < 26; i += 1) {
    const z = 5 + i * 0.95;
    line(Array.from({ length: 21 }, (_, k) => [20 + k, z + Math.sin(k * 1.1 + i * 0.8) * 0.16]), 0.07, i > 18 ? 'rgba(48,38,28,0.4)' : 'rgba(150,118,76,0.35)');
  }
  for (let i = 0; i < 40; i += 1) disc(20.6 + ((i * 6.1) % 19), 29.4 + ((i * 2.3) % 4.2), 0.07, '#2c2219');
  // The tide left puddles of sky, and a heron went from one to the next.
  [[24.4, 30.6, 1.5, 0.6], [33.6, 31.6, 2, 0.7], [37, 29.8, 1, 0.45], [28.6, 24, 1.4, 0.4]].forEach(([x, z, w, d]) => {
    const pool = (k) => Array.from({ length: 22 }, (_, i) => {
      const a = (i / 22) * Math.PI * 2;
      const wob = k * (1 + 0.14 * Math.sin(a * 3 + x));
      return [x + Math.cos(a) * w * wob, z + Math.sin(a) * d * wob];
    });
    shape(pool(1.07), 'rgba(58,46,36,0.6)');
    shape(pool(1), '#8f8a70');
    // Broken light off the sunset on the wall.
    for (let i = 0; i < 9; i += 1) {
      const [u, v, l] = [((i * 0.37) % 1) - 0.5, ((i * 0.23) % 1) - 0.5, 0.1 + ((i * 0.31) % 0.2)];
      line([[x + u * w - l, z + v * d], [x + u * w + l, z + v * d]], 0.05, 'rgba(240,190,130,0.7)');
    }
  });
  for (let i = 0; i < 17; i += 1) {
    const [x, z] = [25.6 + i * 0.62, 32.4 - Math.sin(i * 0.24) * 1.9 + (i % 2) * 0.3];
    [-0.5, 0, 0.5, 3.1].forEach((a) => line([[x, z], [x + Math.cos(a) * 0.26, z + Math.sin(a) * 0.26]], 0.05, 'rgba(44,32,22,0.75)'));
  }
  river([20, 4, 40, 34], ['#e6d3a6', '#6f9f98', '#93b9ac', '#bcd3c0']);
  // Rainforest: wet earth under everything that is not paved.
  const EARTH = 'rgba(50,38,24,0.86)';
  [[-20, 4, -3, 18], [3, 4, 20, 18], [-20, 22, 10.8, 34], [15.2, 22, 20, 34]].forEach((r) => rect(...r, EARTH));
  for (let i = 0; i < 200; i += 1) {
    const [x, z] = [-19.6 + ((i * 7.13) % 39), 4.4 + ((i * 4.77) % 29)];
    if (Math.abs(x) > 3.4 && Math.abs(z - 20) > 2.4 && Math.abs(x - 13) > 2.6) disc(x, z, 0.12 + (i % 5) * 0.07, ['rgba(74,84,40,0.6)', 'rgba(96,78,50,0.5)', 'rgba(120,70,34,0.45)'][i % 3]);
  }
  river([-20, 4, 20, 34], BLUES);
  // Snake hall: a swamp floor sixty million years old, and something to judge by.
  rect(-40, 4, -20, 34, 'rgba(24,32,20,0.88)');
  for (let i = 0; i < 90; i += 1) disc(-39.6 + ((i * 6.7) % 19), 4.4 + ((i * 3.9) % 29), 0.1 + (i % 6) * 0.09, i % 2 ? 'rgba(62,78,38,0.5)' : 'rgba(10,14,8,0.5)');
  river([-40, 4, -20, 34], ['#59683a', '#1d3a34', '#2b524a', '#4d7a68']);
  const bus = '#c9a13a';
  line([[-38.6, 29], [-38.6, 31.6], [-28.6, 31.6], [-27.6, 31], [-27.6, 29.6], [-28.6, 29], [-38.6, 29]], 0.1, bus);
  for (let x = -37.4; x < -29; x += 1.5) line([[x, 29.3], [x, 31.3]], 0.05, bus);
  text('ONE SCHOOL BUS, FOR SCALE', -33.6, 32.5, 0.56, 0, bus, BLOCK);
}

function yard({
  g, rect, line, disc, shape, text, X, L,
}) {
  const white = 'rgba(238,232,214,0.85)';
  const yellow = '#d8a62c';
  for (let z = -24; z < 1; z += 3.2) line([[-48.6, z], [-43.6, z]], 0.12, white);
  text('STAFF', -46, -26.6, 0.9, Math.PI / 2, white, BLOCK);
  // Keep clear, and who did not.
  rect(-48, 13, -43, 28.6, 'rgba(216,166,44,0.12)');
  for (let z = 13; z < 28; z += 1.6) line([[-48, z + 1.6], [-43, z]], 0.16, 'rgba(216,166,44,0.6)');
  line([[-48, 13], [-48, 28.6], [-43, 28.6], [-43, 13], [-48, 13]], 0.16, yellow);
  text('LOADING', -45.5, 20.4, 1, Math.PI / 2, yellow, BLOCK);
  tracks({ g, X, L }, [[-50.4, 19.6], [-49.4, 8], [-46.8, 0], [-40, -4]], 'rgba(226,214,184,0.55)');
  line([[-61, 31], [-57.8, 31]], 0.18, '#e08a5c');
  // The mosaic in the garden: a zebra longwing, the state butterfly.
  const [cx, cz] = [53, 18];
  const wing = (k, color, s) => {
    shape([[0.2, 0.2], [1.6, -2.4], [4.2, -3.8], [5.3, -3.1], [4.6, -1.4], [2, 0.5]].map(([x, z]) => [cx + k * x * s, cz + z * s]), color);
    shape([[0.2, 0.4], [2.2, 0.8], [3.4, 2], [2.8, 3.4], [1.4, 3.2], [0.3, 1.6]].map(([x, z]) => [cx + k * x * s, cz + z * s]), color);
  };
  [-1, 1].forEach((k) => {
    wing(k, '#23201f', 1.08);
    const bar = (points, wide = 0.42) => line(points.map(([x, z]) => [cx + k * x, cz + z]), wide, '#e3c66a');
    bar([[0.9, -0.2], [2.6, -1.4], [4.3, -2.7]]);
    bar([[2.4, -2.6], [3.4, -3], [4.2, -3.3]], 0.3);
    bar([[0.8, 1.1], [1.9, 1.5], [2.9, 2.2]]);
    [[2.7, 2.9], [2.2, 3.1], [1.7, 2.9]].forEach(([x, z]) => disc(cx + k * x, cz + z, 0.13, '#a33a26'));
  });
  line([[cx, cz - 2.2], [cx, cz + 2.6]], 0.46, '#23201f');
  disc(cx, cz - 2.5, 0.42, '#23201f');
  [-1, 1].forEach((k) => line([[cx, cz - 2.7], [cx + k * 0.8, cz - 4.2]], 0.09, '#23201f'));
  // Boards, where the trail crosses the wet bit.
  for (let x = -29; x < -11; x += 0.42) rect(x, 45, x + 0.36, 51, `rgb(${150 + ((x * 50) % 17)},${118 + ((x * 50) % 13)},84)`);
  text('TRAIL', 6.4, 40.4, 0.8, -Math.PI / 2, '#7a5a34');
}

export const museum = {
  id: 'museum',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-46, -42], [0, -44], [46, -42], [50, 0], [50, 40], [0, 40], [-50, 40], [-52, 0]], 0],
    ['scooter', [[54, 46], [0, 50], [-50, 49], [-55, 0], [-52, -50], [0, -54], [52, -52], [56.4, -30], [56, 0]], 0.3],
    ['board', [[-30, 42], [-10, 48], [12, 48], [30, 42], [12, 39], [-12, 40]], 0.5],
    ['board', [[-30, -39.5], [0, -38.5], [30, -39.5], [33, -46], [30, -50], [0, -50], [-30, -50], [-33, -46]], 0.1],
  ],
  people: {
    count: 32,
    spots: [
      [-7.4, -50, 'talk'], [-20, -42, 'photo', 0, -30], [22, -41, 'phone'], [-7.4, -8, 'photo', 0, -12], [7.4, -14, 'read'], [-9, -20.6, 'talk'], [-9, -2, 'talk'],
      [18, -16.4, 'photo', 27, -16], [33, -7.4, 'photo', 34, -12], [34, -15, 'photo', 37, -22], [-20, -9.6, 'photo', -28, -6], [-26, -19, 'photo', -28, -28],
      [24, 30.6, 'talk'], [23.4, 6.4, 'photo', 31, 12], [-31, 25.6, 'photo', -25, 23.4], [-6.6, 17, 'photo', 0, 28], [6.6, 17, 'photo', 0, 28], [-6, 9, 'talk'],
      [0, 41.6, 'talk'], [-30, 40, 'phone'], [51, -20, 'phone'], [49.6, 9.6, 'photo', 53, 18], [-46, -28, 'coffee'], [-46, 31, 'phone'], [35.6, 21.6, 'read'],
    ],
  },
  build,
  mask,
  paint,
  plants: (world, high) => [
    ...thicket(world, high).filter((p, i) => p.z > 58 || (p.z > -56 && Math.abs(p.x) > 60 && i % 3 === 0)),
    ...planting('palmetto', [-60, 36.4], [-34, 36.4], 1.9),
    ...planting('palmetto', [-26, 36.4], [9, 36.4], 1.9),
    ...planting('palmetto', [17, 36.4], [26, 36.4], 1.9),
    ...planting('palmetto', [-38, 55.6], [38, 55.6], 2.6, 0, 1.2),
    ...planting('azalea', [44.4, -28], [44.4, 13], 1.2),
    ...planting('azalea', [44.4, 22.6], [44.4, 32], 1.2),
    ...planting('azalea', [42, -28], [42, 12], 1.6, 0, 0.8),
  ],
  dress,
  mirror: [0],
  tones: { SLAB: [1.05, 1, 0.92], HERRING: [1.02, 0.95, 0.88] },
  landmarks: ['container', 'containerRamp', 'desk', 'shop', 'case', 'plinth', 'crate', 'boat', 'bed', 'falls', 'kerb', 'mound', 'canoe', 'shell', 'dock', 'fig', 'skip', 'van', 'forklift'],
  loading: 'Wiring up the mammoth',
  title: [0, 0, -44, Math.PI],
  treeline: [94, 94],
  mood: { sun: [-0.5, 0.68, -0.54] },
};
