// Norman Hall: the old brick school round its courtyard oak, the Education
// Library, and the Opus coffee shop, with the streets outside.
import { MeshStandardMaterial } from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import {
  dormer, flat, gable, place,
} from '../buildings.js';
import {
  chair, frame, pendant, sofa, storeys, table,
} from '../interiors.js';
import {
  backdrop, bikeRack, bluePhone, busShelter, newsBoxes, perimeter, planting, scooters,
} from '../scenery.js';
import { spineTexture } from '../textures.js';
import {
  World, N, S, E, W,
} from '../world.js';

const CEIL = 4.6;
const OAK = [5, 1]; // the courtyard oak
const ORANGE = [0.5, 0.165, 0.075];
const BLUE = [0.055, 0.092, 0.135];
const CREAM = [1, 0.86, 0.64];

function build() {
  const world = new World('norman', {
    x0: -62, x1: 60, z0: -56, z1: 60,
  });
  world.lawn = {
    x0: -30, x1: 44, z0: -52, z1: -34,
  };
  world.isGrass = (x, z) => {
    const { lawn: l } = world;
    if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1) return Math.abs(x - 2) > 4 && Math.abs(z + 43) > 1.6;
    return x > -15 && x < 25 && z > -19 && z < 19 && Math.hypot(x - OAK[0], z - OAK[1]) < 6.5;
  };

  // --- Walls ---------------------------------------------------------------
  const brick = { mat: 'brick', to: CEIL };
  const hall = {
    mat: 'plaster', to: CEIL, tint: CREAM, dado: { mat: 'plaster', h: 1.35, tint: [0.5, 0.25, 0.11] },
  };
  const cafe = {
    mat: 'plaster', to: CEIL, tint: [0.95, 0.76, 0.54], dado: { mat: 'wood', h: 1.1, tint: 0.55 },
  };
  const library = { mat: 'plaster', to: CEIL, tint: [0.98, 0.9, 0.76] };
  const row = (from, to, step, w, sill, head) => {
    const list = [];
    for (let c = from; c <= to + 0.01; c += step) list.push([c, w, sill, head]);
    return list;
  };
  const top = 12;
  // Old Norman along the north, the east hall, and a classroom beyond it.
  world.wall('x', -28, -34.3, 34.3, {
    top, doors: [[2, 6, 3.5]], windows: [...row(-29, -5, 4.8, 2.4, 1.3, 3.8), ...row(9, 30, 4.8, 2.4, 1.3, 3.8)], skins: [brick, hall],
  });
  world.wall('z', -34, -28.3, 40.3, {
    top, doors: [[-23.5, 4.5, 3.3], [-10, 5, 3.3], [30, 5, 3.3]], windows: [[-17, 3.2, 1, 3.6], [-3, 3.2, 1, 3.6], ...row(4, 24, 5, 2.6, 1.2, 3.8)], skins: [brick, cafe],
  });
  world.wall('x', -20, -34, 34, {
    top, doors: [[-25, 5, 3.3], [2, 6, 3.4], [30, 6, 3.6]], windows: [...row(-12, -7, 5, 2.4, 1.3, 3.8), ...row(10, 22, 6, 2.4, 1.3, 3.8)], skins: [hall, hall],
  });
  world.wall('z', 34, -28.3, 40.3, {
    top, doors: [[-24, 4.5, 3.3], [-8, 4, 3.2], [30, 5, 3.3]], windows: [[6, 2.6, 1.2, 3.8], [12, 2.6, 1.2, 3.8], [18, 2.6, 1.2, 3.8]], skins: [hall, brick],
  });
  world.wall('z', 26, -20, 20, {
    top, doors: [[2, 6, 3.4]], windows: [[-14, 2.6, 1.2, 3.8], [-8, 2.6, 1.2, 3.8], [12, 2.6, 1.2, 3.8]], skins: [brick, hall],
  });
  world.wall('x', -18, 34, 48.3, { top, skins: [brick, hall] });
  world.wall('x', 2, 34, 48.3, { top, skins: [hall, brick] });
  world.wall('z', 48, -18.3, 2.3, { top, windows: row(-14, -2, 6, 3.4, 1.1, 3.8), skins: [hall, brick] });
  // Opus and, behind it, the library: a reading room and the stacks.
  world.wall('z', -16, -20, 20, {
    top, doors: [[-10, 5, 3.3], [12, 5, 3.3]], windows: [[-3.5, 3.2, 1, 3.6], [5, 2.6, 1.2, 3.8]], skins: [cafe, brick],
  });
  world.wall('x', 0, -34, -16, { top, doors: [[-25, 6, 3.4]], skins: [cafe, library] });
  world.wall('x', 20, -16, 34.3, {
    top, doors: [[5, 6, 3.4], [30, 5, 3.3]], windows: [[-10, 2.6, 1.2, 3.8], [-4, 2.6, 1.2, 3.8], [13, 2.6, 1.2, 3.8], [19, 2.6, 1.2, 3.8]], skins: [brick, library],
  });
  world.wall('x', 40, -34.3, 34.3, {
    top, doors: [[0, 6, 3.4]], windows: [...row(-30, -8, 5.5, 3, 1.2, 3.8), ...row(8, 30, 5.5, 3, 1.2, 3.8)], skins: [library, brick],
  });

  const lamp = [1.75, 1.6, 1.35];
  world.room('hall', -34, -28, 34, -20, CEIL, { lights: [10, 1], tint: [0.8, 0.77, 0.68], lamp });
  world.room('east', 26, -20, 34, 20, CEIL, { lights: [1, 6], tint: [0.8, 0.77, 0.68], lamp });
  world.room('class', 34, -18, 48, 2, CEIL, { lights: [3, 3], tint: 0.85, lamp });
  world.room('opus', -34, -20, -16, 0, CEIL, { mat: 'wood', tint: 0.42, beams: 5 });
  world.room('reading', -34, 0, -16, 20, CEIL, {
    lights: [3, 3], tint: 0.9, lamp, size: [1.2, 1.2],
  });
  world.room('stacks', -34, 20, 34, 40, CEIL, {
    lights: [12, 4], tint: 0.9, lamp, size: [1.2, 1.2],
  });

  // --- Old Norman hall: the school stairs, benches and trophy case ----------
  world.box(-30.9, -24, 5.6, 7.4, 1.4, { look: 'stage' });
  world.ramp(-26, -24, 7.4, 4.2, 0, 1.4, W, { look: 'stairs', steps: 8 });
  world.rail([-28.4, 2.1, -24], [-23.6, 0.55, -24], 'rail', 'Schoolhouse Handrail');
  world.gaps.push({
    id: 'schoolstairs', name: 'Late for class', points: 600, from: [-34, -28, -28, -20], minY: 1.3, to: [-23.9, -12, -28, -20], maxY: 0.6,
  });
  world.ledge(-10, -21.4, 6, 0.6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.ledge(14, -26.7, 8, 0.9, 1.05, { look: 'trophies', name: 'Trophy Case' });
  world.rail([10, 0.6, -23.4], [18, 0.6, -23.4], 'rail', 'Hallway Rail');
  // --- East hall ------------------------------------------------------------
  world.ledge(27.2, -8, 0.6, 6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.ledge(27.2, 12, 0.6, 6, 0.5, { look: 'bench', railKind: 'bench', name: 'Hallway Bench' });
  world.pyramid(30.4, 4, 4.4, 8, 0.8, 2, { mat: 'wood' });
  // --- Classroom ------------------------------------------------------------
  world.ledge(45, -8, 1, 4, 0.8, { look: 'desk', name: 'Teacher Desk' });
  [-14, -9, -4].forEach((z) => world.ledge(39.4, z + 0.5, 3.4, 0.9, 0.72, { look: 'desk', name: 'Desk Row' }));

  // --- Opus -----------------------------------------------------------------
  world.ledge(-21, -4, 1.2, 6.4, 1.05, { look: 'counter', name: 'Opus Counter' });
  world.ledge(-18.6, -1.6, 3.6, 1.2, 1.05, { look: 'counter', name: 'Opus Counter' });
  world.ledge(-29.5, -17.6, 5, 0.9, 0.5, { look: 'bench', railKind: 'bench', name: 'Opus Bench' });
  world.ledge(-30.6, -3.6, 1, 3.6, 0.78, { look: 'cafeTable', name: 'Opus Table' });
  world.gaps.push({
    id: 'counter', name: 'Order up', points: 700, from: [-34, -21.4, -8.5, 0], minY: 0, to: [-20.4, -16, -8.5, 0], maxY: 0.4, over: 1.3,
  });

  // --- Education Library ----------------------------------------------------
  world.ledge(-20, 13, 1.2, 7, 0.75, { look: 'readingTable', name: 'Reading Table' });
  world.ledge(-29.4, 8, 1, 6, 1, { look: 'lowShelf', name: 'Low Bookshelf' });
  world.quarter(-25, 37.6, 10, 2.1, S, { deck: 1.1, name: 'Book Return Coping' });
  world.ledge(-9, 25.6, 7, 1.2, 1, { look: 'desk', name: 'Checkout Desk' });
  [-10, -3].forEach((x) => world.ledge(x, 33.6, 3.6, 1.3, 0.75, { look: 'readingTable', name: 'Reading Table' }));
  [10, 15.4, 20.8, 26.2].forEach((x) => {
    world.box(x, 30.6, 1, 9, 2.15, { look: 'shelf' });
    world.rail([x, 2.2, 26.2], [x, 2.2, 35], 'bench', 'Bookshelf Top');
  });
  world.ramp(10, 23.7, 1.6, 4.2, 0, 1.3, S, { mat: 'wood' });

  // --- Courtyard and the oak --------------------------------------------------
  const [ox, oz] = OAK;
  world.box(ox, oz, 2.6, 2.6, 6, { look: 'none', yaw: 0.6 });
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + Math.PI / 8;
    if (i !== 1 && i !== 5) {
      world.ledge(ox + Math.sin(a) * 7.6, oz + Math.cos(a) * 7.6, 5, 0.6, 0.55, { yaw: a, mat: 'wall', name: 'Oak Seat Wall' });
    }
  }
  // Two great limbs that sweep down to the ground, each in two straight lengths.
  const limb = (points) => {
    for (let i = 1; i < points.length; i += 1) world.rail(points[i - 1], points[i], 'limb', 'Norman Oak');
  };
  limb([[ox - 2.6, 1.9, oz + 1.4], [ox - 7.8, 0.75, oz + 5], [ox - 13.4, 0.95, oz + 7.6]]);
  limb([[ox + 2.4, 1.9, oz - 1.6], [ox + 6.8, 0.8, oz - 6.4], [ox + 9.4, 1, oz - 12.6]]);
  world.quarter(-13.4, 0.4, 7, 2.4, W, { deck: 0.7, mat: 'wood', name: 'Courtyard Coping' });
  world.ledge(16.5, 17.6, 8, 0.7, 0.5, { look: 'bench', railKind: 'bench', name: 'Courtyard Bench' });
  world.ledge(-8, -17.6, 6, 0.7, 0.5, { look: 'bench', railKind: 'bench', name: 'Courtyard Bench' });

  // --- North front: steps, walks and planters --------------------------------
  world.box(2, -30.6, 12, 4.6, 0.9, { mat: 'granite' });
  world.ramp(2, -34.3, 12, 2.8, 0, 0.9, S, { look: 'stairs', steps: 5 });
  world.ramp(-6.6, -30.6, 4.6, 5.2, 0, 0.9, E, { mat: 'concrete' });
  world.ramp(10.6, -30.6, 4.6, 5.2, 0, 0.9, W, { mat: 'concrete' });
  world.ramp(2, -26.2, 6, 3.6, 0, 0.9, N, { mat: 'wood' });
  world.rail([2, 1.55, -31.8], [2, 0.62, -36], 'rail', 'Front Step Rail');
  world.gaps.push({
    id: 'frontsteps', name: 'Front steps', points: 500, from: [-4, 8, -33, -27], minY: 0.8, to: [-6, 10, -50, -35.7], maxY: 0.4,
  });
  world.ledge(-20, -32.2, 14, 1.4, 0.6, { mat: 'planter', name: 'Norman Planter' });
  world.climb('Scaffold gap', 43.2, -30.3, W, 4, { second: 8.4, pipe: 'Scaffold Pipe' });

  // --- West: the Opus patio, 13th Street and the mouth of the tunnel ---------
  [[-39.5, -14.6], [-39.5, 0]].forEach(([x, z]) => world.ledge(x, z, 1.2, 4, 0.76, { look: 'cafeTable', name: 'Patio Table' }));
  world.ledge(-44, 12, 1.4, 12, 0.6, { mat: 'planter', name: 'Patio Planter' });
  world.quarter(-53, -53, 14, 2.8, N, { mat: 'concrete', name: 'North Coping' });
  world.quarter(-53, 57, 14, 2.8, S, { mat: 'concrete', name: 'South Coping' });
  world.ramp(-59.4, -10, 9, 4.8, 0, 1.6, W, { mat: 'concrete' });
  world.rail([-50, 0.62, 24], [-50, 0.62, 34], 'rail', 'Bike Rail');

  // --- East and south: the car park, with a quarter pipe at each end ----------
  world.quarter(54, -53, 11, 2.8, N, { mat: 'concrete', name: 'North Coping' });
  world.quarter(54, 57, 11, 2.8, S, { mat: 'concrete', name: 'South Coping' });
  world.pyramid(50, 24, 8, 8, 1, 3, { mat: 'concrete' });
  world.ledge(42, 34, 1, 9, 0.5, { mat: 'wall', name: 'Car Park Ledge' });
  world.ramp(-6, 50, 4, 3.2, 0, 1.15, E, { mat: 'wood' });
  world.ramp(4, 50, 4, 3.2, 0, 1.15, W, { mat: 'wood' });
  world.gaps.push({
    id: 'bus', name: 'Missed the bus', points: 400, from: [-9, -4, 47, 53], minY: 0.6, to: [1, 12, 47, 53], maxY: 1.6,
  }, {
    id: 'bus', name: 'Missed the bus', points: 400, from: [2, 7, 47, 53], minY: 0.6, to: [-14, -3, 47, 53], maxY: 1.6,
  });
  world.ledge(24, 50, 12, 0.9, 0.5, { look: 'bench', railKind: 'bench', name: 'Bus Stop Bench' });

  // --- Trees -------------------------------------------------------------------
  // The oak was really three trees grown into one another, so it is here too.
  [[-0.5, 0.35, 0.3, 2.35], [0.65, 0.3, 2.5, 2.2], [0, -0.65, 4.4, 2.45]].forEach(([dx, dz, yaw, s]) => {
    world.props.push({
      kind: 'oak', x: ox + dx, z: oz + dz, s, yaw,
    });
  });
  const tree = (x, z, s, i) => {
    world.props.push({
      kind: 'oak', x, z, s, yaw: i * 2.1,
    });
    world.box(x, z, 0.9, 0.9, 5, { look: 'none', yaw: i });
  };
  [[-22, -48], [18, -48], [38, -44], [-45, 46], [22, 57]].forEach(([x, z], i) => tree(x, z, 1.05 + (i % 3) * 0.12, i));
  [[-46, -30], [-46, -44], [-44, 22], [42, -34], [56.6, 10], [56.6, -20], [14, 45], [-20, 45]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'palm', x, z, s: 1 + (i % 3) * 0.1, yaw: i * 1.7,
    });
    world.box(x, z, 0.5, 0.5, 5, { look: 'none' });
  });
  [[-37.4, -20], [-37.4, 6], [-6, -37.5], [10, -37.5], [40, 8], [40, 42]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2,
    });
    world.box(x, z, 0.3, 0.3, 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, line, disc, GRASS, BRICK, CONC,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-62.6, -56.6, 60.6, 60.6, CONC);
  rect(-48, -34, -34, 42, BRICK);
  for (let z = -30; z <= 40; z += 5) rect(-48, z - 0.25, -34, z + 0.25, CONC);
  // The front lawn and its walks.
  rect(-31, -53, 45, -33, CONC);
  rect(-30, -52, 44, -34, GRASS);
  rect(-2, -53, 6, -33, BRICK);
  rect(-30, -44.6, 44, -41.4, BRICK);
  // Courtyard: brick all round a ring of earth and grass under the oak.
  rect(-16, -20, 26, 20, BRICK);
  line([[-16, -10], [26, -10]], 0.5, CONC);
  line([[-16, 12], [26, 12]], 0.5, CONC);
  disc(OAK[0], OAK[1], 9.4, CONC);
  disc(OAK[0], OAK[1], 9, BRICK);
  disc(OAK[0], OAK[1], 6.8, GRASS);
}

function paint({
  g, rect, line, disc, shape, X, L,
}) {
  // Terrazzo halls with a dark border.
  const floor = (x0, z0, x1, z1, color, edge) => {
    rect(x0, z0, x1, z1, color);
    g.strokeStyle = edge;
    g.lineWidth = L(0.28);
    g.strokeRect(X(x0 + 0.9), X(z0 + 0.9), L(x1 - x0 - 1.8), L(z1 - z0 - 1.8));
  };
  floor(-34, -28, 34, -20, '#c9b897', '#7a3b22');
  floor(26, -20, 34, 20, '#c9b897', '#7a3b22');
  for (let x = -30; x < 34; x += 4) line([[x, -27], [x, -21]], 0.05, 'rgba(90,70,50,0.45)');
  for (let z = -18; z < 20; z += 4) line([[27, z], [33, z]], 0.05, 'rgba(90,70,50,0.45)');
  rect(34, -18, 48, 2, '#9c8f78');
  for (let x = 34; x < 48; x += 1) for (let z = -18; z < 2; z += 1) if ((x + z) % 2 === 0) rect(x, z, x + 1, z + 1, '#87796180');
  // Opus: dark boards. Library: carpet, with a rug to read on.
  for (let z = -20; z < 0; z += 0.25) {
    const k = 96 + ((Math.abs(z * 4) * 7) % 11) * 2.4;
    rect(-34, z, -16, z + 0.25, `rgb(${k + 42},${k},${k - 38})`);
    line([[-34, z], [-16, z]], 0.025, 'rgba(20,10,4,0.55)');
  }
  rect(-34, 0, -16, 20, '#7a6d5c');
  rect(-34, 20, 34, 40, '#7a6d5c');
  for (let x = -34; x < 34; x += 2) {
    for (let z = 0; z < 40; z += 2) {
      if ((x + z) % 4 === 0 && (z >= 20 || x < -16)) rect(x, z, x + 2, z + 2, 'rgba(98,88,76,0.6)');
    }
  }
  rect(7, 24, 29, 38, '#a08660');
  disc(-25, 10, 5, '#a8451f');
  disc(-25, 10, 4.3, '#e2c48c');
  disc(-25, 10, 3.6, '#4a5a5c');
  disc(-25, 10, 1.4, '#e2c48c');
  // Streets.
  const ASPHALT = 'rgba(48,50,52,0.92)';
  rect(-62.6, -56.6, -48.5, 60.6, ASPHALT);
  line([[-55.2, -50], [-55.2, 54]], 0.14, '#e4b52c');
  line([[-54.8, -50], [-54.8, 54]], 0.14, '#e4b52c');
  for (let z = -14; z < -5; z += 1.2) rect(-62, z, -49, z + 0.6, 'rgba(240,240,232,0.9)');
  rect(46, 6, 60.6, 60.6, ASPHALT);
  rect(49, -56.6, 60.6, 6, ASPHALT);
  rect(-48.5, 45, 46, 55, ASPHALT);
  for (let z = -40; z < 48; z += 3.2) if (Math.abs(z - 24) > 5) line([[56, z], [60.4, z]], 0.12, 'rgba(240,240,232,0.9)');
  for (let x = -44; x < 44; x += 5) line([[x, 53.6], [x + 2.5, 53.6]], 0.13, '#e4b52c');
  // Paint spilled from the tunnel onto the crossing.
  const spill = ['#a8553a', '#4d6674', '#c79b43', '#7f8a52', '#b14a5f', '#e0d6bf'];
  for (let i = 0; i < 26; i += 1) {
    const x = -61.6 + ((i * 7) % 13) * 0.62;
    const z = -14 + ((i * 5) % 11) * 0.82;
    disc(x, z, 0.16 + ((i * 3) % 5) * 0.11, spill[i % 6]);
  }
  shape([[-62.6, -14.6], [-61.2, -14.6], [-61.2, -5.4], [-62.6, -5.4]], '#2a2c30');
}

const facing = (m, s, y = 0) => place(m, s.x, y, s.z, s.yaw);

// Everything with books in it shares one spine texture.
function shelf(m, books, s, tiers) {
  facing(m, s);
  books.at(s.x, 0, s.z, s.yaw);
  const hw = s.w / 2;
  const hd = s.d / 2;
  const h = s.top;
  const long = s.d > s.w;
  m.wood.box(-hw - 0.04, h - 0.06, -hd - 0.04, hw + 0.04, h, hd + 0.04, 0.6, { bottom: true });
  m.wood.box(-hw, 0, -hd, hw, 0.14, hd, 0.4);
  const v = tiers / 2;
  const u = (long ? s.d : s.w) / 4;
  const faces = long
    ? [[[hw, hd], [hw, -hd]], [[-hw, -hd], [-hw, hd]]]
    : [[[-hw, hd], [hw, hd]], [[hw, -hd], [-hw, -hd]]];
  faces.forEach(([a, b]) => {
    books.poly(
      [[a[0], 0.14, a[1]], [b[0], 0.14, b[1]], [b[0], h - 0.06, b[1]], [a[0], h - 0.06, a[1]]],
      0.95,
      [[0, 0], [u, 0], [u, v], [0, v]],
    );
  });
  const ends = long
    ? [[-hw, hd, hw, hd + 0.05], [-hw, -hd - 0.05, hw, -hd]]
    : [[hw, -hd, hw + 0.05, hd], [-hw - 0.05, -hd, -hw, hd]];
  ends.forEach(([x0, z0, x1, z1]) => m.wood.box(x0, 0, z0, x1, h, z1, 0.62));
  // Uprights, so long runs do not look like wallpaper.
  const span = long ? s.d : s.w;
  for (let i = 1; i < span / 1.5; i += 1) {
    const p = -span / 2 + i * 1.5;
    if (long) m.wood.box(-hw - 0.02, 0, p - 0.03, hw + 0.02, h - 0.06, p + 0.03, 0.5, { top: false });
    else m.wood.box(p - 0.03, 0, -hd - 0.02, p + 0.03, h - 0.06, hd + 0.02, 0.5, { top: false });
  }
}

function lockers(m, x0, x1, z, yaw, axis = 'x') {
  if (axis === 'x') place(m, 0, 0, z, yaw);
  else place(m, z, 0, 0, yaw);
  const flip = axis === 'x' ? yaw !== 0 : yaw > 0;
  for (let u = x0; u < x1 - 0.2; u += 0.42) {
    const a = flip ? -u - 0.42 : u;
    const tint = Math.floor((u - x0) / 0.42) % 7 < 5 ? BLUE : ORANGE;
    m.paint.box(a + 0.01, 0.1, 0, a + 0.41, 1.95, 0.3, tint);
    for (let k = 0; k < 3; k += 1) m.dark.box(a + 0.1, 1.6 + k * 0.07, 0.3, a + 0.32, 1.63 + k * 0.07, 0.306);
    m.steel.box(a + 0.33, 0.95, 0.3, a + 0.36, 1.1, 0.33);
  }
}

function oakLimbs(kit, world) {
  const wood = new Batch(1.4);
  const limbs = world.rails.filter((r) => r.kind === 'limb');
  // Pairs of rails become one curved limb with a rough taper.
  for (let i = 0; i < limbs.length; i += 2) {
    const [a, b, c] = [limbs[i].a, limbs[i].b, limbs[i + 1].b];
    const under = (p, r) => [p[0], p[1] - r + 0.02, p[2], r];
    const out = [c[0] - b[0], c[2] - b[2]];
    wood.tube([
      [OAK[0] + (a[0] - OAK[0]) * 0.2, 2.5, OAK[1] + (a[2] - OAK[1]) * 0.2, 0.62], under(a, 0.46),
      under(a.map((v, k) => (v + b[k]) / 2), 0.4), under(b, 0.34), under(b.map((v, k) => (v + c[k]) / 2), 0.29), under(c, 0.22),
      [c[0] + out[0] * 0.2, c[1] + 0.05, c[2] + out[1] * 0.2, 0.17], [c[0] + out[0] * 0.42, c[1] + 0.6, c[2] + out[1] * 0.42, 0.11],
      [c[0] + out[0] * 0.6, c[1] + 1.5, c[2] + out[1] * 0.6, 0.04],
    ], 10, 0.95);
  }
  const [ox, oz] = OAK;
  // A flare of roots round the joined trunks.
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2 + 0.3;
    const r = 2.3 + (i % 3) * 0.5;
    wood.tube([[ox + Math.cos(a) * 0.7, 1.1, oz + Math.sin(a) * 0.7, 0.5], [ox + Math.cos(a) * 1.4, 0.24, oz + Math.sin(a) * 1.4, 0.32],
      [ox + Math.cos(a + 0.15) * r, -0.1, oz + Math.sin(a + 0.15) * r, 0.14]], 7, 0.9);
  }
  kit.add(wood.mesh(new MeshStandardMaterial({
    map: kit.tex.bark.map, normalMap: kit.tex.bark.normalMap, roughness: 1, vertexColors: true,
  })));
}

function opus({ m, sign }) {
  // Back bar, machine, menu and lamps.
  place(m, -16.32, 0, -4, -Math.PI / 2);
  m.wood.box(-3.4, 0, 0, 1.6, 0.95, 0.6, 0.5);
  m.stone.box(-3.45, 0.95, 0, 1.65, 1.02, 0.64, [0.32, 0.31, 0.3]);
  m.steel.box(-2.4, 1.02, 0.06, -1, 1.55, 0.56, 0.95);
  m.dark.box(-2.3, 1.08, 0.56, -1.1, 1.3, 0.6);
  [-2.1, -1.6].forEach((x) => m.dark.tube([[x, 1.3, 0.58, 0.05], [x, 1.3, 0.75, 0.035]], 8));
  [-0.5, 0, 0.5, 1].forEach((x, i) => m.paint.tube([[x, 1.02, 0.3, 0.1], [x, 1.36, 0.3, 0.1], [x, 1.42, 0.3, 0.05]], 10, [ORANGE, [0.5, 0.3, 0.15], CREAM, BLUE][i]));
  [1.9, 2.4].forEach((y) => {
    m.wood.box(-3.4, y, 0, 1.6, y + 0.05, 0.3, 0.6, { bottom: true });
    for (let x = -3.2; x < 1.4; x += 0.28) m.paint.tube([[x, y + 0.05, 0.16, 0.06], [x, y + 0.2, 0.16, 0.075]], 8, CREAM);
  });
  m.dark.box(-3.4, 2.75, 0, 1.6, 4, 0.06);
  sign('ESPRESSO   LATTE   COLD BREW', -0.9, 3.65, 0.08, 4.6, 0.3, '#fff4dc', { font: '500 80px Georgia, serif' });
  sign('CHAI   MOCHA   GATOR NITRO', -0.9, 3.15, 0.08, 4.4, 0.28, '#d9a17c', { font: '500 80px Georgia, serif' });
  [[-31, -8], [-27.5, -8], [-24, -8], [-31, -14], [-27.5, -14], [-24, -14], [-21, -3], [-21, -5.4]].forEach(([x, z]) => pendant(m, x, z, CEIL, 1.5, [0.08, 0.05, 0.03]));
  // The name inside and out.
  place(m, -25, 0, -0.32, Math.PI);
  sign('OPUS COFFEE', 0, 3.95, 0.03, 5, 0.62, '#f7ead2');
  place(m, -34.32, 0, -10, -Math.PI / 2);
  m.dark.box(-3.3, 3.52, 0, 3.3, 4.5, 0.16, 1, { bottom: true });
  sign('OPUS COFFEE', 0, 4.02, 0.18, 5.6, 0.66, '#f7ead2');
  // Striped awning over the patio door.
  for (let i = 0; i < 10; i += 1) {
    const a = -3.2 + i * 0.64;
    const tint = i % 2 ? CREAM : [0.45, 0.2, 0.1];
    m.plaster.poly([[a, 3.1, 1.7], [a + 0.64, 3.1, 1.7], [a + 0.64, 3.5, 0.05], [a, 3.5, 0.05]], tint);
    m.plaster.poly([[a + 0.64, 3.1, 1.7], [a, 3.1, 1.7], [a, 3.5, 0.05], [a + 0.64, 3.5, 0.05]], 0.4);
  }
  sofa(m, -32.6, -12, 2.6, Math.PI / 2, [0.42, 0.16, 0.08]);
  [[-32, -2.4, 1.6], [-32, -4.8, 1.6], [-29.2, -2.4, -1.6], [-29.2, -4.8, -1.6]].forEach(([x, z, yaw]) => chair(m, x, z, yaw, [0.36, 0.2, 0.1]));
  [[-41, -15.6], [-41, -13.6], [-41, -1], [-41, 1]].forEach(([x, z]) => chair(m, x, z, Math.PI / 2, [0.05, 0.05, 0.06]));
}

function exterior(kit) {
  const { m, sign } = kit;
  // One more storey of brick over the halls, then steep roofs with dormers.
  const EAVE = 8.8;
  const wings = [
    [{
      x0: -34.3, x1: 34.3, z0: -28.3, z1: -19.7,
    }, 'x', ['N', 'S', 'E', 'W'], 6.2], [{
      x0: -34.3, x1: 34.3, z0: 19.7, z1: 40.3,
    }, 'x', ['N', 'S', 'E', 'W'], 8.6], [{
      x0: -34.3, x1: -15.7, z0: -19.7, z1: 19.7,
    }, 'z', ['E', 'W'], 8], [{
      x0: 25.7, x1: 34.3, z0: -19.7, z1: 19.7,
    }, 'z', ['E', 'W'], 6.2],
  ];
  wings.forEach(([r, ridge, sides, rise]) => {
    storeys(m, r, CEIL + 0.05, EAVE, {
      rows: 1, bay: 4.4, w: 2.2, h: 2.3, sill: 0.7, panes: 4, bars: [0.25, 0.49, 0.75],
    }, sides);
    const [x, z] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
    const [w, d] = [r.x1 - r.x0, r.z1 - r.z0];
    gable(m, {
      x, z, w, d,
    }, EAVE, rise, ridge, 0.6);
    const [long, half] = ridge === 'x' ? [w, d / 2] : [d, w / 2];
    const up = rise * 0.3;
    const run = (1.5 + 0.8) * (half / rise);
    for (let u = -long / 2 + 5.4; u < long / 2 - 5; u += 7.2) {
      [0, 1].forEach((k) => {
        const yaw = (ridge === 'x' ? 0 : E) + k * Math.PI;
        const out = half * 0.7 + 0.35;
        const along = k ? -u : u;
        // Not where the middle of the front goes up past the roof.
        if (ridge === 'x' && r.z0 < 0 && k && Math.abs(along + 2) > 0 && Math.abs(u - 2) < 9) return;
        place(m, x + Math.sin(yaw) * out + Math.cos(yaw) * along, EAVE + up, z + Math.cos(yaw) * out - Math.sin(yaw) * along, yaw);
        dormer(m, 1.9, 1.5, run);
      });
    }
  });
  storeys(m, {
    x0: 34.3, x1: 48.3, z0: -18.3, z1: 2.3,
  }, CEIL + 0.05, 8, {
    rows: 1, bay: 4.4, w: 2, h: 1.8, sill: 0.6,
  }, ['N', 'S', 'E']);
  place(m, 41.3, 8, -8, 0);
  m.stone.poly([[-7.3, 0, 10.6], [7.3, 0, 10.6], [7.3, 0, -10.6], [-7.3, 0, -10.6]], 0.8);
  // The middle of the front: a flat-topped block of brick with a clock, a bay
  // window of stone, and under it a wide arch between buttresses.
  place(m, 2, 0, -28.3, Math.PI);
  const TOP = 16;
  m.brick.box(-7.5, 5.6, -3, 7.5, TOP, 1.1, 1, { bottom: true });
  m.stone.box(-7.6, TOP, -3.1, 7.6, TOP + 0.3, 1.2);
  m.stone.box(-7.55, 13.3, -3, 7.55, 13.6, 1.24, 1, { bottom: true });
  [-1, 1].forEach((k) => {
    const box = (skin, a, c, y0, y1, z, tint = 1) => m[skin].box(Math.min(k * a, k * c), y0, 0, Math.max(k * a, k * c), y1, z, tint, { bottom: true });
    box('brick', 3.9, 7.5, 0.9, 5.6, 1.1);
    box('stone', 3.2, 3.95, 0.9, 6.3, 1.4);
    box('stone', 7.1, 7.6, 0.9, 5.7, 1.2);
    box('stone', 3.9, 7.5, 5.55, 5.8, 1.22);
    // Paired sashes in stone frames, and patterned brick between the floors.
    [[6.4, 2.6], [10.1, 2.3]].forEach(([y, h]) => [3.35, 5.35].forEach((c) => {
      if (y > 9 && c > 5) return;
      box('stone', c, c + 1.65, y - 0.2, y + h + 0.2, 1.16);
      box('plaster', c + 0.15, c + 1.5, y, y + h, 1.18, [0.66, 0.64, 0.58]);
      for (let i = 0; i < 3; i += 1) {
        for (let j = 0; j < 4; j += 1) {
          const [x0, y0] = [k * (c + 0.21 + i * 0.43), y + 0.06 + (j * (h - 0.04)) / 4];
          flat(m.glass, Math.min(x0, x0 + k * 0.37), y0, Math.max(x0, x0 + k * 0.37), y0 + (h - 0.04) / 4 - 0.07, 1.19, 0.8 + ((i + j) % 3) * 0.15);
        }
      }
    }));
    flat(m.stone, Math.min(k * 4.7, k * 6.6), 2, Math.max(k * 4.7, k * 6.6), 4.3, 1.12);
    [4.85, 5.73].forEach((c) => flat(m.glass, Math.min(k * c, k * (c + 0.72)), 2.15, Math.max(k * c, k * (c + 0.72)), 4.1, 1.14));
  });
  // The arch: flat stone round a shallow point, over the way in.
  const arch = [[-3.2, 3.3], [-2.4, 3.95], [-1.2, 4.35], [0, 4.55], [1.2, 4.35], [2.4, 3.95], [3.2, 3.3]];
  arch.slice(1).forEach(([x1, y1], i) => {
    const [x0, y0] = arch[i];
    m.stone.poly([[x0, y0, 1.3], [x1, y1, 1.3], [x1, 6.1, 1.3], [x0, 6.1, 1.3]]);
    m.stone.poly([[x0, y0, 0], [x1, y1, 0], [x1, y1, 1.3], [x0, y0, 1.3]], 0.6);
    m.stone.bar([x0, y0 + 0.16, 1.32], [x1, y1 + 0.16, 1.32], 0.16, 0.1, 0.9);
  });
  m.stone.poly([[-3.2, 3.3, 0.02], [3.2, 3.3, 0.02], [2.4, 3.95, 0.02], [0, 4.55, 0.02], [-2.4, 3.95, 0.02]], 0.45);
  m.stone.box(-3.95, 6.1, 0, 3.95, 6.4, 1.5, 1, { bottom: true });
  sign('NORMAN HALL', 0, 5.3, 1.33, 5, 0.66, '#3a332b');
  // The bay: three sides of windows on two floors.
  const BAY = [[-2.9, 1.1], [-1.8, 2], [1.8, 2], [2.9, 1.1]];
  BAY.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = BAY[i];
    const wide = Math.hypot(bx - ax, bz - az);
    const [cos, sin] = [(bx - ax) / wide, (bz - az) / wide];
    const at = (u, y, out) => [ax + cos * u - sin * out, y, az + sin * u + cos * out];
    const pane = (batch, u0, y0, u1, y1, out, tint) => batch.poly([at(u0, y0, out), at(u1, y0, out), at(u1, y1, out), at(u0, y1, out)], tint);
    pane(m.stone, 0, 6.4, wide, 12.6, 0, 1);
    const n = i === 1 ? 3 : 1;
    const step = (wide - 0.3) / n;
    for (let k = 0; k < n; k += 1) {
      [[6.7, 2.3], [10, 2]].forEach(([y, h]) => {
        const u = 0.15 + k * step;
        pane(m.plaster, u + 0.08, y, u + step - 0.08, y + h, 0.02, [0.66, 0.64, 0.58]);
        const w = (step - 0.16) / 2;
        for (let c = 0; c < 2; c += 1) {
          for (let r = 0; r < 4; r += 1) pane(m.glass, u + 0.12 + c * w, y + 0.05 + (r * h) / 4, u + 0.04 + (c + 1) * w, y - 0.02 + ((r + 1) * h) / 4, 0.04, 0.9);
        }
      });
    }
    m.stone.poly([[ax, 12.6, az], [bx, 12.6, bz], [bx, 12.6, 1], [ax, 12.6, 1]]);
    m.stone.bar([ax, 12.6, az], [bx, 12.6, bz], 0.3, 0.3);
    m.stone.bar([ax, 9.6, az], [bx, 9.6, bz], 0.14, 0.14, 0.9);
  });
  // Half past two, as ever.
  m.stone.box(-1.15, 13.2, 1.1, 1.15, 15.5, 1.34, 1, { bottom: true });
  const dial = Array.from({ length: 20 }, (_, i) => [Math.cos((i / 20) * 6.283) * 0.88, 14.35 + Math.sin((i / 20) * 6.283) * 0.88, 1.35]);
  m.plaster.poly(dial, [0.86, 0.83, 0.74]);
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * 6.283;
    m.dark.bar([Math.cos(a) * 0.68, 14.35 + Math.sin(a) * 0.68, 1.36], [Math.cos(a) * 0.82, 14.35 + Math.sin(a) * 0.82, 1.36], 0.05, 0.02);
  }
  m.dark.bar([0, 14.35, 1.37], [0.4, 14.24, 1.37], 0.07, 0.02);
  m.dark.bar([0, 14.35, 1.37], [0, 13.68, 1.37], 0.05, 0.02);
  // Across the road, where the bus never comes.
  busShelter(kit, 24, 0, 62.2, Math.PI);
  bikeRack(kit, 31.5, 0, 62, Math.PI, 6);
  scooters(kit, 37.8, 0, 62, Math.PI, 6);
  newsBoxes(kit, 17.6, 0, 61.6, Math.PI);
  bluePhone(kit, 19.5, 0, 61.4, Math.PI);
  // The courtyard side of the old hall is brick as well.
  place(m, 0, 0, -19.68, 0);
  let from = -15.7;
  [[-12, 2.4, 1.3, 3.8], [-7, 2.4, 1.3, 3.8], [2, 6, 0, 3.4], [10, 2.4, 1.3, 3.8], [16, 2.4, 1.3, 3.8], [22, 2.4, 1.3, 3.8], [25.7, 0, 0, 0]].forEach(([c, w, sill, head]) => {
    flat(m.brick, from, 0, c - w / 2, CEIL);
    if (sill) flat(m.brick, c - w / 2, 0, c + w / 2, sill);
    if (w) flat(m.brick, c - w / 2, head, c + w / 2, CEIL);
    from = c + w / 2;
  });
  // A sign over each way into the library.
  [[5, 19.7, Math.PI], [-25, 0.3, 0], [0, 40.3, 0]].forEach(([x, z, yaw]) => {
    place(m, x, 0, z, yaw);
    m.stone.box(-3.4, 3.5, 0, 3.4, 4.3, 0.12, 1, { bottom: true });
    sign('EDUCATION LIBRARY', 0, 3.92, 0.15, 6, 0.42, '#3a332b');
  });
  // The tunnel under 13th Street, painted over every night for decades.
  place(m, -62.2, 0, -10, Math.PI / 2);
  m.concrete.box(-6, 0, -1.4, -3.4, 4.4, 0, 0.9);
  m.concrete.box(3.4, 0, -1.4, 6, 4.4, 0, 0.9);
  m.concrete.box(-6, 3.3, -1.4, 6, 4.4, 0, 0.9, { bottom: true });
  flat(m.dark, -3.4, 0, 3.4, 3.3, -1.3, 0.3);
  const colors = [ORANGE, [0.09, 0.15, 0.2], [0.58, 0.34, 0.07], [0.2, 0.26, 0.09], [0.44, 0.09, 0.13], CREAM];
  for (let i = 0; i < 34; i += 1) {
    const side = i % 2 ? 1 : -1;
    const x = side * (3.5 + ((i * 7) % 11) * 0.2);
    const y = 0.2 + ((i * 5) % 13) * 0.27;
    m.paint.box(x - 0.35, y, 0, x + 0.35, y + 0.5, 0.012 + i * 0.0006, colors[i % 6]);
  }
  sign('GO GATORS', 0, 3.85, 0.05, 8, 0.8, '#efe5cf', { font: '800 92px "Arial Black", Impact, sans-serif' });
}

function dress(kit, world) {
  const { m, sign } = kit;
  const books = new Batch(1);
  world.solids.forEach((s) => {
    const { w, d, top: h } = s;
    if (s.look === 'shelf') shelf(m, books, s, 5);
    if (s.look === 'lowShelf') shelf(m, books, s, 2);
    if (s.look === 'stage') {
      facing(m, s);
      m.brick.box(-w / 2, 0, -d / 2, w / 2, h - 0.08, d / 2, 0.9, { top: false });
      m.wood.box(-w / 2, h - 0.08, -d / 2, w / 2 + 0.04, h, d / 2, 0.85, { bottom: true });
    }
    if (s.look === 'counter') {
      facing(m, s);
      m.wood.box(-w / 2, 0, -d / 2, w / 2, h - 0.07, d / 2, 0.72, { top: false, foot: 0.6 });
      m.stone.box(-w / 2 - 0.06, h - 0.07, -d / 2 - 0.06, w / 2 + 0.06, h, d / 2 + 0.06, [0.34, 0.32, 0.31], { bottom: true });
    }
    if (s.look === 'cafeTable' || s.look === 'readingTable') table(m, s.x, s.z, w, d, h, s.yaw, 'wood', s.look === 'cafeTable' ? 0.6 : 1);
    if (s.look === 'desk') {
      facing(m, s);
      m.wood.box(-w / 2, h - 0.06, -d / 2, w / 2, h, d / 2, 0.95, { bottom: true });
      m.wood.box(-w / 2 + 0.05, 0, -d / 2 + 0.05, w / 2 - 0.05, h - 0.06, d / 2 - 0.05, 0.62, { top: false });
    }
    if (s.look === 'trophies') {
      facing(m, s);
      m.wood.box(-w / 2, 0, -d / 2, w / 2, 0.4, d / 2, 0.5);
      m.pane.box(-w / 2, 0.4, -d / 2, w / 2, h - 0.05, d / 2, 1, { top: false });
      m.wood.box(-w / 2, h - 0.05, -d / 2, w / 2, h, d / 2, 0.7, { bottom: true });
      for (let x = -w / 2 + 0.5; x < w / 2; x += 0.8) {
        m.steel.tube([[x, 0.4, 0, 0.1], [x, 0.46, 0, 0.04], [x, 0.6, 0, 0.03], [x, 0.66, 0, 0.09], [x, 0.86, 0, 0.13]], 10, [1.3, 0.95, 0.35]);
      }
    }
  });
  kit.add(books.mesh(new MeshStandardMaterial({ map: kit.own(spineTexture()), vertexColors: true, roughness: 0.75 })));

  opus(kit);
  exterior(kit);
  oakLimbs(kit, world);

  // Lockers line the halls between the doors and windows.
  lockers(m, -21.5, -15.5, -20.3, Math.PI);
  lockers(m, 5.6, 8.4, -20.3, Math.PI);
  lockers(m, 24, 26.4, -20.3, Math.PI);
  lockers(m, -21, -3, 33.7, -Math.PI / 2, 'z');
  lockers(m, -5.2, -1.8, 26.3, Math.PI / 2, 'z');
  // Notices in the halls.
  [[-16, -27.7, 0], [22.6, -27.7, 0]].forEach(([x, z, yaw], i) => {
    place(m, x, 0, z, yaw);
    frame(m, 0, 2.3, 1.7, 1.1, 0.7);
    m.plaster.box(-0.85, 1.75, 0, 0.85, 2.85, 0.03, [0.62, 0.45, 0.28]);
    for (let k = 0; k < 7; k += 1) {
      const x0 = -0.72 + (k % 4) * 0.38;
      const y0 = 1.85 + Math.floor(k / 4) * 0.48;
      m.plaster.box(x0, y0, 0.03, x0 + 0.27, y0 + 0.36, 0.035, [CREAM, ORANGE, [0.7, 0.8, 0.9], [0.95, 0.85, 0.4]][(k + i) % 4]);
    }
  });
  place(m, 41, 0, -17.7, 0);
  frame(m, 0, 2.2, 7, 1.8, 0.7);
  m.plaster.box(-3.5, 1.3, 0, 3.5, 3.1, 0.03, [0.07, 0.17, 0.12]);
  sign('LESSON ONE:  BEND YOUR KNEES', 0, 2.45, 0.05, 6.2, 0.4, '#e8efe4', { font: 'italic 500 84px Georgia, serif' });
  sign('(if you have knees)', 0, 1.8, 0.05, 3.6, 0.3, '#cddccd', { font: 'italic 500 84px Georgia, serif' });
  [-14, -9, -4].forEach((z) => [38.4, 40.4].forEach((x) => chair(m, x, z + 1.5, Math.PI, ORANGE)));

  // Reading room and stacks.
  [[-22, 11, 1.6], [-22, 15, 1.6], [-18.2, 12, -1.6], [-18.2, 14.6, -1.6]].forEach(([x, z, yaw]) => chair(m, x, z, yaw, [0.25, 0.4, 0.62]));
  [[-10, 32], [-10, 35.2], [-3, 32], [-3, 35.2]].forEach(([x, z], i) => chair(m, x, z, i % 2 ? Math.PI : 0, [0.25, 0.4, 0.62]));
  sofa(m, -32.9, 14.6, 2.4, Math.PI / 2, [0.85, 0.35, 0.1]);
  place(m, -17.6, 0, 3.2, 0);
  m.wood.tube([[0, 0, 0, 0.3], [0, 0.08, 0, 0.05], [0, 0.8, 0, 0.05]], 10, 0.7);
  m.paint.tube([[0, 0.72, 0, 0.02], [0, 0.8, 0, 0.24], [0, 1.02, 0, 0.36], [0, 1.24, 0, 0.24], [0, 1.34, 0, 0.02]], 18, [0.12, 0.35, 0.55]);
  place(m, 18.1, 0, 26, Math.PI);
  sign('LB 1025  TEACHING', 0, 3.4, 0, 5, 0.42, '#fff4dc', { plate: '#22365a' });

  // In memory of the tree.
  place(m, OAK[0] - 9.6, 0, OAK[1] - 1.4, -Math.PI / 2 + 0.2);
  m.stone.box(-0.8, 0, -0.18, 0.8, 0.75, 0.18);
  sign('THE NORMAN OAK', 0, 0.52, 0.2, 1.4, 0.16, '#3a332b');
  sign('lost to Hurricane Helene, 2024', 0, 0.26, 0.2, 1.4, 0.1, '#3a332b', { font: 'italic 500 84px Georgia, serif' });

  perimeter(m, world, { gaps: [{ yaw: Math.PI / 2, at: 12, width: 13 }, { yaw: Math.PI, at: -30, width: 26 }] });
  backdrop(m, 0, [[-6, -84, 60, 18, 12, 'S'], [-100, 10, 24, 60, 14, 'E'], [88, -8, 22, 50, 11, 'W'], [10, 92, 80, 20, 12, 'N'], [-86, -66, 30, 20, 16, 'E']]);
}

export const norman = {
  id: 'norman',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-54, -50], [0, -52], [54, -50], [54, 0], [54, 53], [0, 54], [-50, 54], [-55, 20], [-55, -20]], 0],
    ['scooter', [[34, -38], [-36, -37], [-40, -50], [0, -54], [40, -50]], 0.3],
    ['board', [[-42, -32], [-40, 0], [-42, 42], [-54, 46], [-52, 6], [-54, -30]], 0.5],
    ['bike', [[56, 50], [57, 0], [56, -48], [0, -54], [-57, -52], [-58, 0], [-56, 56], [0, 57]], 0.6],
  ],
  people: {
    count: 36,
    spots: [
      [2, -40, 'phone'], [-10, -44, 'talk'], [25, -42, 'phone'], [2, -24, 'talk'], [-14, -24, 'phone'], [24, -24, 'read'],
      [-24, -8, 'coffee'], [-26, -14, 'talk'], [-30, -9, 'coffee'], [-38, -12, 'coffee'], [-38, 0, 'talk'],
      [37, -12, 'read', 47, -8], [36, -2, 'phone', 47, -8], [-10, 11, 'read'], [8, -13, 'talk'], [16, 10, 'phone'],
      [-3, 12, 'photo', 3, 0], [20, -2, 'talk'], [-26, 6, 'read'], [-28, 16, 'read'], [-26, 30, 'read'], [0, 28, 'read'],
      [6, 37, 'phone'], [13, 31, 'read', 15.4, 31], [18, 30, 'read', 20.8, 30], [30, 27, 'phone'], [0, 46, 'talk'],
      [24, 47, 'phone'], [-30, 46, 'phone'], [42, 30, 'talk'], [52, 10, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  plants: () => [
    ...planting('azalea', [-33, -28.9], [-9, -28.9], 1.1),
    ...planting('azalea', [13.4, -28.9], [33, -28.9], 1.1),
    ...planting('azalea', [-33, 40.9], [-4, 40.9], 1.4),
    ...planting('azalea', [4, 40.9], [33, 40.9], 1.4),
    ...planting('palmetto', [-60, 63], [12, 63], 3),
  ],
  dress,
  landmarks: ['shelf', 'lowShelf', 'stage', 'counter', 'cafeTable', 'readingTable', 'desk', 'trophies'],
  mood: { sun: [-0.62, 0.62, -0.4], below: 0x8a7763, air: 'leaf' },
  loading: 'Regrowing the oak',
  title: [2, 0, -40, Math.PI],
  treeline: [90, 92],
};
