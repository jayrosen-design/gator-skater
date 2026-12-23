// Lake Alice at dusk: the bat houses in their field, Museum Road, a boardwalk
// through the swamp, and the timber chapel on the south-west bank.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, ShaderMaterial,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, place } from '../buildings.js';
import {
  backdrop, boardwalk, noticeBoard, perimeter, thicket, timber,
} from '../scenery.js';
import { mulberry } from '../textures.js';
import {
  banks, shallows, surface, within,
} from '../water.js';
import {
  World, N, S, E, W,
} from '../world.js';

const DECK = 0.5; // boardwalk height
const LEVEL = -0.32; // water surface
const HOUSES = [[-24, -50, 0], [0, -52, 1], [22, -50, 2]];

// The shoreline, clockwise from the north-west.
const SHORE = [
  [-47, -14], [-38, -19], [-26, -17], [-14, -19.5], [0, -18], [12, -20], [25, -18], [36, -19], [43, -12], [44, -1], [41, 10],
  [43, 21], [38, 31], [27, 37], [14, 40], [2, 37], [-9, 40], [-19, 36], [-27, 29], [-37, 26], [-46, 19], [-50, 8], [-49, -4],
];

const inLake = within(SHORE);

function build() {
  const world = new World('lake', {
    x0: -62, x1: 62, z0: -62, z1: 62,
  });
  world.turf = 8;
  world.isWater = inLake;
  world.shore = SHORE;
  world.lawn = {
    x0: -60, x1: 60, z0: -60, z1: -38,
  };
  const paved = (x, z) => HOUSES.some(([hx, hz]) => Math.abs(x - hx) < 6 && Math.abs(z - hz) < 5)
    || Math.abs(z + 44) < 1.8 || Math.abs(x) > 48;
  world.isGrass = (x, z) => (z < -38 && !paved(x, z)) || (z > -19 && z < 43 && Math.abs(x) < 46 && !inLake(x, z))
    || (z > 48 && Math.abs(x) < 46);

  // --- The bat houses, up on their poles --------------------------------------
  HOUSES.forEach(([x, z]) => {
    [[-2.3, -1.4], [2.3, -1.4], [2.3, 1.4], [-2.3, 1.4]].forEach(([i, j]) => world.box(x + i, z + j, 0.34, 0.34, 6, { look: 'none' }));
  });
  world.ledge(-24, -46.4, 5, 0.7, 0.45, { look: 'bench', railKind: 'bench', name: 'Bat Bench' });
  world.ledge(22, -46.4, 5, 0.7, 0.45, { look: 'bench', railKind: 'bench', name: 'Bat Bench' });
  world.ramp(0, -57.6, 6, 3.4, 0, 1.3, N, { mat: 'wood' });
  world.box(0, -60.4, 6, 2.2, 1.3, { mat: 'wood', deck: true });
  // The split-rail fence along the road, with ways through it.
  [[-44, -30], [-19, -6], [6, 19], [30, 44]].forEach(([a, b]) => world.rail([a, 0.95, -38], [b, 0.95, -38], 'fence', 'Bat Field Fence'));

  // --- Museum Road ---------------------------------------------------------------
  world.quarter(-57, -31.5, 11, 2.7, W, { mat: 'concrete', name: 'Road Coping' });
  world.quarter(57, -31.5, 11, 2.7, E, { mat: 'concrete', name: 'Road Coping' });
  world.pyramid(-24, -31.4, 6, 5, 0.9, 2.1, { mat: 'concrete' });
  world.ledge(16, -31.4, 12, 0.9, 0.5, { mat: 'wall', name: 'Road Ledge' });
  [-40, -10, 32].forEach((x) => world.ledge(x, -25, 5, 0.7, 0.45, { look: 'bench', railKind: 'bench', name: 'Lakeside Bench' }));

  // --- Boardwalk --------------------------------------------------------------------
  // Decks are [x, z, width, depth]; gaps between them are open water.
  const deck = (x, z, w, d) => world.box(x, z, w, d, DECK, { look: 'boards' });
  const rail = (a, b, name = 'Boardwalk Rail') => world.rail([a[0], DECK + 0.62, a[1]], [b[0], DECK + 0.62, b[1]], 'timber', name);
  world.ramp(-14, -21.6, 3.8, 3, 0, DECK, S, { mat: 'wood' });
  deck(-14, -9.6, 3.8, 21);
  deck(-14, 6.5, 14, 11.2); // the viewing platform
  rail([-15.8, -19], [-15.8, 0]);
  rail([-20.6, 2], [-20.6, 11]);
  rail([-20.6, 11.8], [-13.4, 11.8]);
  deck(-27, 6.5, 12, 3.8);
  deck(-35, 14.6, 4, 20);
  world.ramp(-35, 26.4, 4, 3.6, 0, DECK, N, { mat: 'wood' });
  rail([-36.8, 6], [-36.8, 23]);
  deck(-1, 4, 12, 3.8);
  rail([-6, 2.3], [4, 2.3]);
  // Two broken spans to jump.
  deck(14, 4, 9, 3.8);
  deck(27, 4, 8, 3.8);
  world.gaps.push(...[[-7, 5, 9.5, 18.5], [9.5, 18.5, 23, 31]].flatMap(([a, b, c, d]) => [
    {
      id: 'span', name: 'Mind the gators', points: 700, from: [a, b, 1.5, 6.5], minY: DECK, to: [c, d, 1.5, 6.5], maxY: DECK + 0.1,
    },
    {
      id: 'span', name: 'Mind the gators', points: 700, from: [c, d, 1.5, 6.5], minY: DECK, to: [a, b, 1.5, 6.5], maxY: DECK + 0.1,
    },
  ]));
  deck(36, 4, 10, 6);
  world.ramp(42.6, 4, 6, 3.2, 0, DECK, W, { mat: 'wood' });
  deck(27, 14.5, 3.8, 17.2);
  deck(27, 27, 9, 8);
  rail([30.8, 24], [30.8, 30]);
  deck(27, 33.5, 3.8, 5.4);
  world.ramp(27, 37.9, 3.8, 3.4, 0, DECK, N, { mat: 'wood' });
  world.ledge(24, 27, 0.7, 5, DECK + 0.45, { look: 'bench', railKind: 'bench', name: 'Overlook Bench' });
  // A fallen cypress leads from the platform to a dock on the far side.
  world.rail([-10, 1, 14.4], [1.6, 0.8, 23.6], 'log', 'Fallen Cypress');
  deck(6, 27, 6, 6);
  deck(12.5, 27, 7, 4);
  // Rafts further out, a jump apart: the turtle's way home.
  deck(-4.4, 27, 6, 4);
  deck(-15, 27, 5.6, 4.6);
  world.gaps.push({
    id: 'raft', name: 'Raft hop', points: 600, from: [2.6, 9, 24.5, 29.5], minY: DECK, to: [-7.4, -1.4, 24.9, 29.1], maxY: DECK + 0.1,
  }, {
    id: 'raft', name: 'Raft hop', points: 600, from: [-7.8, -1.4, 24.9, 29.1], minY: DECK, to: [-17.8, -12.2, 24.6, 29.4], maxY: DECK + 0.1,
  });
  deck(6, 34, 3.8, 8);
  world.ramp(6, 39.7, 3.8, 3.4, 0, DECK, N, { mat: 'wood' });

  // --- The spillway on the east side: a concrete half pipe -----------------------------
  world.quarter(48.6, 24, 18, 2.5, W, { mat: 'concrete', deck: 1.2, name: 'Spillway Coping' });
  world.quarter(58.6, 24, 18, 2.5, E, { mat: 'concrete', deck: 1.2, name: 'Spillway Coping' });

  // --- South bank and the chapel --------------------------------------------------------
  world.box(-44, 45, 13, 21, 14, { look: 'chapel', yaw: 0 });
  world.ledge(-33.4, 40, 0.8, 9, 0.5, { mat: 'granite', name: 'Chapel Ledge' });
  world.ledge(-33.4, 52, 0.8, 7, 0.5, { mat: 'granite', name: 'Chapel Ledge' });
  world.ramp(-12, 45.6, 4, 3, 0, 1.05, E, { mat: 'wood' });
  world.ramp(-3, 45.6, 4, 3, 0, 1.05, W, { mat: 'wood' });
  world.box(-7.5, 45.6, 1.3, 1.1, 0.8, { look: 'log', yaw: 0.2 });
  world.gaps.push({
    id: 'log', name: 'Log jump', points: 400, from: [-14.5, -10, 43, 48], minY: 0.5, to: [-6, 4, 43, 48], maxY: 1.2,
  }, {
    id: 'log', name: 'Log jump', points: 400, from: [-5, -0.5, 43, 48], minY: 0.5, to: [-19, -9, 43, 48], maxY: 1.2,
  });
  world.ledge(12, 45.6, 7, 0.7, 0.45, { look: 'bench', railKind: 'bench', name: 'Lakeside Bench' });
  world.quarter(8, 58, 16, 2.6, S, { mat: 'wood', name: 'Trail Coping' });
  world.rail([24, 0.62, 45.6], [36, 0.62, 45.6], 'rail', 'Trail Rail');

  // --- Trees ------------------------------------------------------------------------------
  const tree = (kind, x, z, s, i) => {
    world.props.push({
      kind, x, z, s, yaw: i * 2.3, y: inLake(x, z) ? -0.8 : 0,
    });
    world.box(x, z, 0.9 * s, 0.9 * s, 5, { look: 'none', yaw: i });
  };
  [[-52, -44], [-40, -56], [40, -57], [52, -46], [-55, -20], [54, -14], [-56, 4], [54, 10], [-57, 28], [-22, 56], [26, 54], [46, 50]].forEach(([x, z], i) => tree('oak', x, z, 1.05 + (i % 4) * 0.12, i));
  [[-42, -6], [-30, -8], [-23, -2], [-42, 10], [-26, 16], [-22, 23], [-7, -8], [4, -12], [18, -10], [33, -10], [38, 20], [14, 15], [18.4, 31.4],
    [-9, 33.4], [-30, 0], [20, -3]].forEach(([x, z], i) => tree('cypress', x, z, 0.85 + (i % 5) * 0.12, i));
  [[-46, -38.5], [-30, -23], [3, -23], [24, -23], [46, -23], [20, 42.6], [-16, 42.6]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2, lit: true,
    });
    world.box(x, z, 0.3, 0.3, 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, shape, line, GRASS, CONC, WATER,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-75, -36.5, 75, -23, CONC);
  HOUSES.forEach(([x, z]) => rect(x - 6, z - 5, x + 6, z + 5, CONC));
  rect(-48, -45.8, 48, -42.2, CONC);
  rect(-62, -62, -48, 62, CONC);
  rect(46, -62, 62, 62, CONC);
  rect(-62, 42, 62, 49, CONC);
  line([[-14, -26], [-14, -18]], 5, CONC);
  line([[-35, 24], [-35, 44]], 5, CONC);
  line([[27, 34], [27, 44]], 5, CONC);
  shape(SHORE, WATER);
}

function paint({
  rect, line, g, L, X,
}) {
  const DIRT = 'rgba(156,134,98,0.94)';
  // Trails of packed sand, then the road.
  rect(-62, -62, -48, -37, DIRT);
  rect(48, -62, 62, -37, DIRT);
  rect(-62, -23, -48, 62, DIRT);
  rect(46, -23, 62, 14, DIRT);
  rect(46, 34, 62, 62, DIRT);
  rect(-62, 42, 62, 49, DIRT);
  rect(-48, -45.8, 48, -42.2, DIRT);
  HOUSES.forEach(([x, z]) => {
    rect(x - 6, z - 5, x + 6, z + 5, 'rgba(118,100,74,0.96)');
    g.fillStyle = 'rgba(30,22,14,0.55)'; // guano has its price
    g.beginPath();
    g.ellipse(X(x), X(z), L(3), L(2.1), 0, 0, 7);
    g.fill();
  });
  [[-14, -26, -14, -18], [-35, 24, -35, 44], [27, 34, 27, 44]].forEach(([a, b, c, d]) => line([[a, b], [c, d]], 5, DIRT));
  rect(-75, -35.5, 75, -27.5, 'rgba(44,45,48,0.95)');
  [-31.6, -31.2].forEach((z) => line([[-75, z], [75, z]], 0.12, '#d9a92a'));
  [-35, -28].forEach((z) => line([[-75, z], [75, z]], 0.12, 'rgba(236,236,226,0.9)'));
  for (let x = -17; x < -11; x += 1.1) rect(x, -35.3, x + 0.55, -27.7, 'rgba(236,236,226,0.9)');
}

function batHouse(m, x, z, kind) {
  place(m, x, 0, z, 0);
  const TIN = [0.55, 0.57, 0.58];
  const wide = kind === 1 ? 3.6 : 3.1;
  const tall = kind === 1 ? 3.4 : 2.7;
  const wood = [0.66, 0.86, 0.74][kind];
  [[-2.3, -1.4], [2.3, -1.4], [2.3, 1.4], [-2.3, 1.4]].forEach(([i, j]) => {
    m.wood.tube([[i, -0.2, j, 0.17], [i, 5.4, j, 0.15]], 8, 0.45);
    m.steel.tube([[i, 2.4, j, 0.19], [i, 3.1, j, 0.19]], 8, 0.8); // keeps snakes off
  });
  m.wood.bar([-2.3, 5.1, -1.4], [2.3, 5.1, -1.4], 0.2, 0.3, 0.45);
  m.wood.bar([-2.3, 5.1, 1.4], [2.3, 5.1, 1.4], 0.2, 0.3, 0.45);
  [-1, 1].forEach((k) => m.wood.bar([k * 2.3, 3.6, 1.4], [k * 1, 5, 1.4], 0.12, 0.12, 0.45));
  // Hundreds of narrow baffles, open underneath.
  const y0 = 5.2;
  const y1 = y0 + tall;
  const grey = [wood, wood * 0.88, wood * 0.72];
  m.wood.box(-wide, y0, -2, wide, y1, 2, grey, { top: false, foot: 0.7 });
  for (let y = y0 + 0.24; y < y1 - 0.5; y += 0.26) {
    [-1, 1].forEach((k) => {
      m.wood.bar([-wide - 0.02, y, k * 2.02], [wide + 0.02, y, k * 2.02], 0.05, 0.05, wood * 0.7);
      m.wood.bar([k * (wide + 0.02), y, -2.02], [k * (wide + 0.02), y, 2.02], 0.05, 0.05, wood * 0.7);
    });
  }
  [-1, 0, 1].forEach((u) => [-1, 1].forEach((k) => m.wood.box(u * (wide - 0.08) - 0.1, y0 - 0.1, k * 2.04 - 0.05, u * (wide - 0.08) + 0.1, y1, k * 2.04 + 0.05, wood * 1.15)));
  // A louvred slot under the eaves, to let the heat of all those bats out.
  [-1, 1].forEach((k) => {
    m.dark.box(-wide + 0.3, y1 - 0.46, k * 2.03 - 0.02, wide - 0.3, y1 - 0.12, k * 2.03 + 0.02, 0.4);
    for (let y = y1 - 0.42; y < y1 - 0.14; y += 0.1) m.wood.bar([-wide + 0.3, y, k * 2.07], [wide - 0.3, y, k * 2.07], 0.06, 0.025, wood);
  });
  for (let u = -1.8; u < 1.9; u += 0.3) {
    m.dark.box(-wide + 0.05, y0 - 0.05, u - 0.05, wide - 0.05, y0 + 0.02, u + 0.05, 0.5, { bottom: true });
  }
  m.dark.poly([[-wide, y0 + 0.03, -2], [wide, y0 + 0.03, -2], [wide, y0 + 0.03, 2], [-wide, y0 + 0.03, 2]], 0.2);
  // Gabled tin roof with seams.
  const rise = 1.5;
  const roof = (k) => {
    const pts = [[-wide - 0.4, y1 - 0.15, k * 2.5], [wide + 0.4, y1 - 0.15, k * 2.5], [wide + 0.4, y1 + rise, 0], [-wide - 0.4, y1 + rise, 0]];
    m.steel.poly(k > 0 ? pts : [...pts].reverse(), TIN);
    m.dark.poly((k > 0 ? [...pts].reverse() : pts).map(([a, b, c]) => [a, b - 0.02, c]), 0.6);
    for (let u = -wide; u <= wide; u += 0.6) m.steel.bar([u, y1 - 0.12, k * 2.48], [u, y1 + rise + 0.02, 0], 0.04, 0.05, 0.7);
  };
  roof(1);
  roof(-1);
  [-1, 1].forEach((k) => {
    const tri = [[k * wide, y1, 2], [k * wide, y1, -2], [k * wide, y1 + rise * 0.86, 0]];
    m.wood.poly(k > 0 ? tri : tri.reverse(), grey);
    m.dark.box(k * wide - 0.03, y1 + 0.3, -0.35, k * wide + 0.03, y1 + 0.75, 0.35, 0.5);
  });
}

// Tall timber and glass pavilion with a steep roof and Gothic arches.
function chapel(m, s) {
  place(m, s.x, 0, s.z, E);
  const w = 4.4;
  const half = 9;
  const eave = 7;
  const top = 13.4;
  m.stone.box(-half - 1.4, 0, -w - 1.4, half + 1.4, 0.3, w + 1.4, 0.9);
  const CYPRESS = [0.92, 0.78, 0.58];
  const bays = 6;
  // Boards of cypress with a tall pointed window in every bay.
  [-1, 1].forEach((k) => {
    place(m, s.x + k * w, 0, s.z, E * k);
    for (let i = 0; i < bays; i += 1) {
      const x = -half + 3 * (i + 0.5);
      flat(m.wood, x - 1.5, 0.3, x + 1.5, eave, 0, CYPRESS);
      for (let u = x - 1.35; u < x + 1.5; u += 0.3) m.wood.box(u - 0.02, 0.3, 0, u + 0.02, eave, 0.035, [0.6, 0.5, 0.38]);
      const pane = [[-0.62, 1.1], [0.62, 1.1], [0.62, 4.5], [0.42, 5.3], [0, 6.1], [-0.42, 5.3], [-0.62, 4.5]];
      m.wood.poly(pane.map(([u, y]) => [x + u * 1.28, 3.6 + (y - 3.6) * 1.07, 0.05]), 0.55);
      m.glass.poly(pane.map(([u, y]) => [x + u, y, 0.07]), 0.9);
      flat(m.glow, x - 0.62, 1.1, x + 0.62, 3.6, 0.075, [0.24, 0.1, 0.025]);
      m.wood.box(x - 0.03, 1.1, 0.07, x + 0.03, 6, 0.12, 0.5);
      for (let y = 1.9; y < 5.3; y += 0.85) m.wood.box(x - 0.6, y - 0.025, 0.07, x + 0.6, y + 0.025, 0.11, 0.5, { bottom: true });
    }
    for (let i = 0; i <= bays; i += 1) m.wood.box(-half + i * 3 - 0.18, 0.3, 0, -half + i * 3 + 0.18, eave, 0.3, 0.62);
    m.stone.box(-half - 0.1, 0.3, 0, half + 0.1, 0.95, 0.34, 0.85);
  });
  // The ends: a gable almost all of glass, its bars rising to a point.
  [0, Math.PI].forEach((turn) => {
    place(m, s.x, 0, s.z + Math.cos(turn) * half, turn);
    const roofline = (u) => eave + (1 - Math.abs(u) / w) * (top - eave) - 0.35;
    m.wood.poly([[-w, 0.3, 0], [w, 0.3, 0], [w, eave, 0], [0, top - 0.3, 0], [-w, eave, 0]], CYPRESS);
    const inner = [[-2.6, 0.4], [2.6, 0.4], [2.6, 7], [1.5, 9.4], [0, 11.4], [-1.5, 9.4], [-2.6, 7]];
    m.glass.poly(inner.map(([u, y]) => [u, y, 0.02]), 0.9);
    flat(m.glow, -2.6, 0.4, 2.6, 5, 0.03, [0.3, 0.12, 0.03]);
    for (let i = -3; i <= 3; i += 1) m.wood.box(i * 0.86 - 0.05, 0.4, 0.03, i * 0.86 + 0.05, 11.4 - Math.abs(i * 0.86) ** 1.25 * 1.32, 0.14, 0.45);
    [2.9, 5, 7, 8.9].forEach((y) => m.wood.box(-Math.min(2.6, (11.4 - y) * 0.72), y - 0.05, 0.03, Math.min(2.6, (11.4 - y) * 0.72), y + 0.05, 0.12, 0.45, { bottom: true }));
    // Arched struts carry the porch roof forward.
    [-1, 1].forEach((k) => {
      m.wood.bar([k * w, 0.3, 0.9], [k * w, eave, 0.9], 0.28, 0.28, 0.6);
      m.wood.bar([k * w, eave - 2.4, 0.9], [k * w * 0.42, roofline(w * 0.42), 0.9], 0.2, 0.24, 0.6);
      m.wood.bar([k * (w + 0.7), eave - 0.4, 0.95], [0, top - 0.1, 0.95], 0.24, 0.4, 0.55);
    });
    m.wood.bar([-w * 0.55, roofline(w * 0.55) - 0.1, 0.9], [w * 0.55, roofline(w * 0.55) - 0.1, 0.9], 0.2, 0.24, 0.6);
  });
  place(m, s.x, 0, s.z, E);
  [-1, 1].forEach((k) => {
    const slope = [[-half - 1.1, eave - 0.5, k * (w + 0.8)], [half + 1.1, eave - 0.5, k * (w + 0.8)], [half + 1.1, top, 0], [-half - 1.1, top, 0]];
    m.dark.poly(k > 0 ? slope : [...slope].reverse(), [3.6, 4, 3.7]);
    m.wood.poly((k > 0 ? [...slope].reverse() : slope).map(([a, b, c]) => [a, b - 0.05, c]), 0.5);
    for (let x = -half - 0.9; x <= half + 1; x += 0.9) m.dark.bar([x, eave - 0.48, k * (w + 0.8)], [x, top + 0.03, 0], 0.05, 0.06, [3, 3.4, 3.1]);
  });
  m.wood.tube([[0, top - 0.2, 0, 0.2], [0, top + 3.6, 0, 0.02]], 6, 0.6);
}

// Real alligators, minding their own business: a back, a brow and a tail.
function swimmers(kit) {
  const b = new Batch();
  const HIDE = [0.13, 0.14, 0.08];
  b.tube([[0, 0.02, 1.75, 0.07], [0, 0.03, 1.6, 0.13], [0, 0.03, 1.3, 0.15], [0, 0.04, 1.05, 0.2], [0, 0.02, 0.8, 0.2], [0, 0, 0.5, 0.26], [0, 0, -0.2, 0.32], [0, -0.02, -0.8, 0.26], [0, -0.04, -1.4, 0.14], [0, -0.05, -2.3, 0.05]], 10, HIDE);
  [-1, 1].forEach((k) => {
    b.tube([[k * 0.1, 0.16, 1.12, 0.03], [k * 0.1, 0.2, 1.04, 0.06], [k * 0.1, 0.16, 0.95, 0.03]], 8, HIDE);
    b.tube([[k * 0.13, 0.2, 1.07, 0.018], [k * 0.15, 0.21, 1.07, 0.018]], 6, [0.9, 0.7, 0.15]);
    for (let i = 0; i < 12; i += 1) {
      const z = 0.55 - i * 0.2;
      const r = 0.24 + Math.sin((i / 12) * Math.PI) * 0.09 - i * 0.006;
      b.poly([[k * 0.06, r, z + 0.07], [k * 0.12, r - 0.02, z], [k * 0.07, r + 0.07, z - 0.05]], HIDE);
      b.poly([[k * 0.12, r - 0.02, z], [k * 0.06, r, z + 0.07], [k * 0.07, r + 0.07, z - 0.05]], HIDE);
    }
  });
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
  const geometry = b.geometry();
  const paths = [[6, 11, 5, 0.09, 0], [-25, -6, 4, -0.11, 2], [21, 19, 4.4, 0.08, 4], [-10, 22, 5, -0.07, 1], [38, -4, 3, 0.1, 3]];
  const gators = paths.map(() => {
    const mesh = new Mesh(geometry, material);
    kit.scene.add(mesh);
    return mesh;
  });
  kit.tick((time) => gators.forEach((g, i) => {
    const [x, z, r, rate, phase] = paths[i];
    const a = time * rate + phase;
    g.position.set(x + Math.cos(a) * r, LEVEL - 0.04 + Math.sin(time * 0.9 + i) * 0.012, z + Math.sin(a) * r * 0.7);
    g.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(rate), Math.cos(a) * 0.7 * Math.sign(rate));
  }));
}

// A river of bats, moved entirely by the vertex shader.
function batStream(kit) {
  const count = kit.high ? 1500 : 700;
  const rand = mulberry(17);
  const wing = [[0, 0, 0.12], [0.55, 0.06, 0], [0, 0, -0.12]];
  const position = [];
  const seed = [];
  const house = [];
  for (let i = 0; i < count; i += 1) {
    const s = [rand(), rand(), rand(), rand()];
    const h = HOUSES[i % 3];
    [1, -1].forEach((k) => wing.forEach(([x, y, z]) => {
      position.push(x * k, y, z);
      seed.push(...s);
      house.push(h[0], h[1]);
    }));
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('seed', new BufferAttribute(new Float32Array(seed), 4));
  g.setAttribute('house', new BufferAttribute(new Float32Array(house), 2));
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute vec4 seed;
      attribute vec2 house;
      uniform float time;
      // Out from under the house, up in a widening spiral, then away west.
      vec3 track(float t) {
        float a = t * 9.0 + seed.y * 1.4 + house.x;
        float r = smoothstep(0.02, 0.5, t) * (7.0 + seed.z * 7.0);
        vec3 p = vec3(house.x + cos(a) * r, 5.0 + t * 26.0 + seed.w * 3.0, house.y + sin(a) * r * 0.8);
        float away = smoothstep(0.42, 1.0, t);
        p += vec3(-150.0, 14.0, 60.0) * away * away;
        p += vec3(sin(time * 1.7 + seed.x * 40.0), sin(time * 2.3 + seed.z * 50.0), cos(time * 1.9 + seed.w * 60.0)) * 0.7 * t;
        return p;
      }
      void main() {
        float t = fract(time * 0.045 + seed.x);
        vec3 p = track(t);
        vec3 f = normalize(track(t + 0.004) - p);
        vec3 s = normalize(cross(vec3(0.0, 1.0, 0.0), f));
        float beat = sin(time * 19.0 + seed.y * 50.0) * 0.9;
        vec3 v = p + s * position.x * cos(beat) + vec3(0.0, 1.0, 0.0) * abs(position.x) * sin(beat) + f * position.z;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.0);
      }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(0.045, 0.03, 0.045, 1.0); }',
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  kit.scene.add(mesh);
  kit.tick((time) => {
    material.uniforms.time.value = time + 40;
  });
}

function dress(kit, world) {
  const { m } = kit;
  HOUSES.forEach(([x, z, kind]) => batHouse(m, x, z, kind));
  world.solids.forEach((s) => {
    if (s.look === 'chapel') chapel(m, s);
    if (s.look === 'boards') boardwalk(m, s);
    if (s.look === 'log') {
      place(m, s.x, 0, s.z, s.yaw);
      m.wood.tube([[-0.9, 0.38, 0, 0.4], [0.9, 0.38, 0, 0.36]], 12, 0.5);
    }
  });
  timber(m, world);
  const board = (...a) => noticeBoard(kit, ...a);
  board(-9.4, -21.6, N, [['LAKE ALICE', 1.46, 0.36], ['Do not feed the alligators', 1.04, 0.17]]);
  board(-3.4, -39.4, 0, [['UF BAT HOUSES', 1.46, 0.3], ['Best seen just after sunset', 1.04, 0.17]], 2.6);
  board(-32, 47.6, E, [['BAUGHMAN CENTER', 1.3, 0.26]], 2.6);

  banks(kit, SHORE, [-4, 10]);
  // Dark and green looking down, the violet of the upper sky looking across.
  surface(kit, {
    x: -3, z: 10, w: 112, d: 76, y: LEVEL, down: [0.022, 0.035, 0.026], across: [0.34, 0.25, 0.25],
  });
  shallows(kit, SHORE, [-4, 10], LEVEL);
  swimmers(kit);
  batStream(kit);
  // Woods at the edge of the map, and across the road two halls of residence.
  perimeter(m, world, { rustic: true, gaps: [{ yaw: Math.PI / 2, at: 31.5, width: 12 }, { yaw: -Math.PI / 2, at: -31.5, width: 12 }] });
  backdrop(m, 0, [[-84, -72, 34, 18, 11, 'S'], [80, -76, 36, 18, 11, 'S']]);
  // Someone is still working late.
  [[-84, -63, 0], [80, -67, 0]].forEach(([x, z, yaw], i) => {
    place(m, x, 0, z, yaw);
    for (let k = 0; k < 5; k += 1) {
      const c = -13 + k * 6.6 + (i % 2);
      const y = 1.3 + ((k + i) % 2) * 4;
      flat(m.glow, c, y, c + 1.3, y + 1.8, 0.07, [1, 0.55, 0.2]);
    }
  });
}

export const lake = {
  id: 'lake',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-54, -42], [0, -46], [54, -42], [53, -10], [54, 40], [20, 48], [-10, 48], [-28, 46], [-30, 58], [-56, 58], [-54, 20]], 0],
    ['scooter', [[50, 46], [52, 0], [48, -40], [0, -50], [-48, -46], [-52, -22], [-50, -46], [0, -47]], 0.4],
    ['board', [[-28, 46], [0, 50], [30, 46], [50, 52], [30, 58], [0, 54], [-26, 58]], 0.2],
    ['bike', [[50, -48], [-50, -50], [-56, 0], [-56, 57], [-32, 60], [-30, 46], [0, 48], [40, 48], [56, 40], [56, -20]], 0.65],
  ],
  people: {
    count: 18,
    spots: [
      [-14, -41, 'photo', 0, -56], [0, -38, 'photo', 0, -57], [11, -39, 'talk'], [-22, -38, 'talk'], [21, -37, 'photo', 24, -56],
      [40, -33, 'phone'], [-46, -25, 'talk'], [-15, -21, 'photo', 0, 4], [-13, 6, 'photo', 14, 8], [-34, 31, 'talk'], [12, 42, 'phone'],
      [-4, 52, 'talk'], [30, 50, 'phone'], [50, 40, 'talk'], [54, -20, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  plants: thicket,
  dress,
  landmarks: ['boards', 'chapel', 'log'],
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
