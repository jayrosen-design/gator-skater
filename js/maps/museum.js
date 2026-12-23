// The Florida Museum of Natural History: a mammoth in the lobby, a hall of
// fossils, a limestone cave and spring, the Calusa coast, a snake as long as a
// bus, and the Butterfly Rainforest in its screened enclosure.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, ShaderMaterial, Vector2,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, flatRoof, place } from '../buildings.js';
import { frame } from '../interiors.js';
import {
  backdrop, perimeter, piece, thicket,
} from '../scenery.js';
import { mulberry, rippleTexture } from '../textures.js';
import {
  World, N, S, E, W,
} from '../world.js';

const CEIL = 7.5;
const TOP = 9.5;
const ORANGE = [0.5, 0.165, 0.075];
const BLUE = [0.055, 0.092, 0.135];
const IVORY = [0.5, 0.35, 0.2]; // bones out of a tannin river are brown
const EAVE = 15; // the screen enclosure
const RIDGE = 20;
const HEAVY = { font: '800 92px "Arial Black", "Archivo Black", Impact, sans-serif' };

const inPool = (x, z) => (Math.abs(x) / 2.8) ** 4 + (Math.abs(z - 25.8) / 3.6) ** 4 < 1;

function build() {
  const world = new World('museum', {
    x0: -62, x1: 62, z0: -60, z1: 60,
  });
  world.lawn = {
    x0: 42, x1: 60, z0: -40, z1: 48,
  };
  world.isWater = inPool;
  world.isGrass = (x, z) => (x > 43 && x < 47.5 && z > -40 && z < 48 && Math.abs(z - 18) > 3)
    || (z < -34 && z > -56 && Math.abs(x) > 17 && Math.abs(x) < 36 && Math.abs(z + 45) > 1.6);

  // --- Walls ------------------------------------------------------------------
  const out = {
    mat: 'stone', tint: [0.94, 0.9, 0.82], dado: { mat: 'brick', h: 3.4, tint: 1 },
  };
  const wash = (tint) => ({ mat: 'plaster', to: CEIL, tint });
  const lobby = wash([0.95, 0.9, 0.8]);
  const fossils = wash([0.42, 0.24, 0.15]);
  const cave = { mat: 'stone', to: CEIL, tint: [0.62, 0.52, 0.38] };
  const shore = wash([0.93, 0.7, 0.42]);
  const snake = wash([0.17, 0.29, 0.19]);
  const garden = {
    mat: 'stone', to: 1.2, tint: 0.85,
  };
  const wall = (axis, at, from, to, low, high, opts = {}) => world.wall(axis, at, from, to, { top: TOP, skins: [low, high], ...opts });
  const fossilGlass = [[21, 4, 1.4, 4.6], [33, 4, 1.4, 4.6]];
  wall('x', -30, -40.3, -14, out, cave);
  wall('x', -30, -14, 14, out, lobby, { doors: [[0, 9, 4.6]], windows: [[-9.2, 6, 0.5, 5.6], [9.2, 6, 0.5, 5.6]] });
  wall('x', -30, 14, 40.3, out, fossils, { windows: fossilGlass });
  wall('z', -40, -30.3, 4, out, cave, { doors: [[-4, 5, 3.6]] });
  wall('z', -40, 4, 34.3, out, snake);
  wall('z', 40, -30.3, 4, fossils, out);
  wall('z', 40, 4, 34.3, shore, out, { doors: [[18, 5, 3.6]], windows: [[9.5, 4, 1.2, 4.6]] });
  wall('x', 34, -40.3, -20, snake, out, { doors: [[-30, 5, 3.6]] });
  wall('x', 34, 20, 40.3, shore, out, { doors: [[30, 5, 3.6]] });
  wall('z', -14, -30, 4, cave, lobby, { doors: [[-12, 6, 4]] });
  wall('z', 14, -30, 4, lobby, fossils, { doors: [[-12, 6, 4]] });
  wall('x', 4, -40, -14, cave, snake, { doors: [[-28, 5, 3.6]] });
  wall('x', 4, -14, 14, lobby, { ...garden, to: TOP }, { doors: [[0, 6, 4]], windows: [[-8.5, 6, 1, 5], [8.5, 6, 1, 5]] });
  wall('x', 4, 14, 40, fossils, shore, { doors: [[28, 5, 3.6]] });
  wall('z', -20, 4, 34, snake, { ...garden, to: TOP }, { doors: [[20, 5, 3.6]] });
  wall('z', 20, 4, 34, { ...garden, to: TOP }, shore, { doors: [[20, 5, 3.6]] });
  wall('x', 34, -20, 20, garden, garden, { doors: [[13, 5, 3.4]] });

  world.room('lobby', -14, -30, 14, 4, CEIL, {
    lights: [3, 4], tint: [0.8, 0.78, 0.72], size: [2.4, 0.6], lamp: [1.7, 1.55, 1.3],
  });
  world.room('fossils', 14, -30, 40, 4, CEIL, {
    lights: [4, 5], tint: [0.12, 0.1, 0.09], size: [0.5, 0.5], lamp: [2.6, 2, 1.3],
  });
  world.room('cave', -40, -30, -14, -14, 5.6, { bare: true });
  world.room('springs', -40, -14, -14, 4, CEIL, {
    lights: [5, 3], tint: [0.05, 0.12, 0.2], size: [0.6, 0.6], lamp: [0.5, 1.6, 2.3],
  });
  world.room('coast', 20, 4, 40, 34, CEIL, {
    lights: [3, 4], tint: [0.75, 0.62, 0.42], size: [0.7, 0.7], lamp: [2.2, 1.7, 1],
  });
  world.room('snake', -40, 4, -20, 34, CEIL, {
    lights: [3, 4], tint: [0.08, 0.12, 0.09], size: [0.5, 0.5], lamp: [1.6, 2.1, 1.2],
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
  world.ledge(-9, -24, 5, 1.2, 1.05, { look: 'desk', name: 'Ticket Desk' });
  world.ledge(10.4, -21, 0.8, 5, 0.5, { look: 'bench', railKind: 'bench', name: 'Lobby Bench' });
  world.ledge(-9, 0, 6, 0.8, 0.5, { look: 'bench', railKind: 'bench', name: 'Lobby Bench' });
  world.rail([7, 0.62, -4], [7, 0.62, 1.5], 'rail', 'Lobby Rail');

  // --- Hall of fossils ---------------------------------------------------------------
  [-14.2, -9.8].forEach((z) => post(20.6, z, 0.8, 4));
  low(20, -14, 21.2, -10, 4.4);
  world.gaps.push({
    id: 'jaws', name: 'Into the jaws', points: 600, from: [14.6, 20.4, -13.8, -10.2], minY: 0, to: [20.9, 30, -14.5, -9.5], maxY: 1.6,
  }, {
    id: 'jaws', name: 'Out of the jaws', points: 600, from: [20.9, 29, -14.5, -9.5], minY: 0, to: [12, 20.4, -13.8, -10.2], maxY: 0.4,
  });
  world.pyramid(31, -12, 4.4, 3.6, 1.15, 1.5, { look: 'shell' });
  world.quarter(27, -27, 13, 2.2, N, { mat: 'wood', name: 'Dig Pit Coping' });
  world.box(37.8, -22, 3.6, 7.4, 0.35, { look: 'plinth' });
  world.box(37.8, -22, 2.4, 6, 4, { look: 'none' });
  world.ledge(37.6, -8, 1.2, 6, 1, { look: 'case', name: 'Display Case' });
  world.ledge(20.4, -3.4, 6, 1.2, 1, { look: 'case', name: 'Display Case' });
  world.ledge(17, -22, 1.2, 5, 1, { look: 'case', name: 'Display Case' });

  // --- Water: the cave, then the spring it feeds --------------------------------------
  world.quarter(-28, -27.3, 14, 1.9, N, { mat: 'stone', name: 'Limestone Lip' });
  [[-20, -21], [-37, -25], [-34, -18], [-24, -15.4], [-17.4, -27.4]].forEach(([x, z]) => post(x, z, 1, 5));
  world.ledge(-27, -5, 7, 2.6, 0.75, { look: 'boat', name: 'Glass-bottom Boat' });
  world.ramp(-32.2, -5, 2.6, 3.4, 0, 0.75, E, { mat: 'wood' });
  world.rail([-19, 0.62, -7], [-19, 0.62, 1], 'rail', 'Spring Run Rail');

  // --- Butterfly Rainforest --------------------------------------------------------------
  world.box(0, 31.8, 11, 4, 6, { look: 'falls' });
  world.ramp(-4.7, 25.8, 3.6, 3, 0, 1.1, E, { mat: 'wood' });
  world.ramp(4.7, 25.8, 3.6, 3, 0, 1.1, W, { mat: 'wood' });
  world.gaps.push({
    id: 'splash', name: 'Over the falls pool', points: 700, from: [-6.4, -2.6, 23.8, 27.8], minY: 0.5, to: [3, 12, 23.5, 28], maxY: 1.2,
  }, {
    id: 'splash', name: 'Over the falls pool', points: 700, from: [2.6, 6.4, 23.8, 27.8], minY: 0.5, to: [-12, -3, 23.5, 28], maxY: 1.2,
  });
  world.ledge(-10, 12, 10, 1.8, 0.55, { look: 'bed', name: 'Orchid Bed' });
  world.ledge(10, 12, 10, 1.8, 0.55, { look: 'bed', name: 'Orchid Bed' });
  world.box(-15.4, 30.2, 8, 6.4, 0.9, { look: 'bed' });
  world.box(17.6, 30.6, 3.6, 5.6, 0.9, { look: 'bed' });
  world.box(-17.6, 7, 3.6, 4.6, 0.9, { look: 'bed' });
  world.box(17.6, 7, 3.6, 4.6, 0.9, { look: 'bed' });
  world.rail([-15.6, 1.05, 15.6], [-4.6, 0.7, 19], 'root', 'Strangler Fig Root');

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
  const body = [[-37, 9.6], [-27.4, 13.4], [-36.2, 20.4], [-26.4, 27]];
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
  world.ramp(-51, 26.6, 4, 3.2, 0, 1.15, N, { mat: 'wood' });
  world.box(-51, 21.6, 2.6, 1.6, 0.9, { look: 'crate' });
  world.gaps.push({
    id: 'delivery', name: 'Handle with care', points: 400, from: [-53.5, -48.5, 14.5, 18.6], minY: 0.5, to: [-54, -48, 24.6, 34], maxY: 1.2,
  }, {
    id: 'delivery', name: 'Handle with care', points: 400, from: [-53.5, -48.5, 24.6, 28.6], minY: 0.5, to: [-54, -48, 9, 18.6], maxY: 1.2,
  });
  world.quarter(-50, 57, 14, 2.8, S, { mat: 'concrete', name: 'Loading Dock Coping' });
  world.climb('Container gap', -59.4, 31, S, 3.4, {
    rise: 2.6, run: 10, first: 6, gap: 5, second: 7.4, look: 'container',
  });

  // --- South and east: the nature trail ----------------------------------------------------------
  world.quarter(51, 57, 14, 2.8, S, { mat: 'concrete', name: 'Trail Coping' });
  world.ledge(0, 44, 14, 0.8, 0.5, { look: 'bench', railKind: 'bench', name: 'Trail Bench' });
  world.rail([-26, 0.62, 48], [-14, 0.62, 48], 'rail', 'Trail Rail');
  world.pyramid(24, 48, 8, 7, 0.9, 2.6, { mat: 'wood' });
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
  [[-31, -51], [31, -51], [47, 46], [-34, 53], [10, 54]].forEach(([x, z], i) => tree('oak', x, z, 1 + (i % 3) * 0.14, i));
  [[-17.6, -35], [17.6, -35], [-24, -52], [25, -40], [45.4, -26], [45.4, -8], [45.4, 8], [45.4, 27], [-43.4, 42], [36, 42], [-6, 52]].forEach(([x, z], i) => tree('palm', x, z, 1 + (i % 3) * 0.1, i));
  // Two of them have grown up through the rainforest.
  [[-16, 29.6], [17.6, 7.2], [-17.8, 7.4], [17.8, 31]].forEach(([x, z], i) => world.props.push({
    kind: 'palm', x, z, s: 1.05 + i * 0.08, yaw: i * 1.3, y: 0.8,
  }));
  [[-6, -34], [6, -34], [-42.6, -10], [-42.6, 30], [42.4, 21.6], [30, 38]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, tone: i % 2,
    });
    post(x, z, 0.3, 4);
  });
  return world;
}

function mask({
  rect, shape, GRASS, BRICK, CONC, WATER,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-62.6, -60.6, 62.6, 60.6, CONC);
  rect(-36, -56, -17, -34, GRASS);
  rect(17, -56, 36, -34, GRASS);
  rect(-36, -46.6, 36, -43.4, CONC);
  rect(-9, -58, 9, -30, BRICK);
  for (let z = -54; z < -32; z += 5) rect(-9, z - 0.2, 9, z + 0.2, CONC);
  rect(43, -40, 47.5, 48, GRASS);
  rect(40, 15, 48, 21, CONC);
  const pool = [];
  for (let i = 0; i < 48; i += 1) {
    const a = (i / 48) * Math.PI * 2;
    const c = Math.cos(a);
    const s = Math.sin(a);
    pool.push([2.8 * Math.sign(c) * Math.sqrt(Math.abs(c)), 25.8 + 3.6 * Math.sign(s) * Math.sqrt(Math.abs(s))]);
  }
  shape(pool, WATER);
}

// The state, roughly, with the panhandle running west.
const FLORIDA = [
  [-9, -5], [1.6, -4.7], [1.9, -4.3], [5.2, -4.4], [5.5, -4.9], [6, -4.7], [6.6, -2.2], [8.4, 1.2], [9.2, 4.4], [8.9, 6.9], [7.6, 7.7],
  [6.6, 6.2], [5.2, 4.1], [4.2, 3.4], [3.7, 0.9], [3.2, -1.4], [1.2, -3.2], [0, -2.9], [-1.4, -1.9], [-3, -2.7], [-5.4, -3.8], [-8.8, -4],
];

function paint({
  g, rect, line, disc, shape, text, X, L,
}) {
  // Lobby: pale terrazzo with the state laid into it.
  rect(-14, -30, 14, 4, '#cfc6b3');
  for (let x = -14; x <= 14; x += 3.5) line([[x, -30], [x, 4]], 0.05, 'rgba(90,80,66,0.5)');
  for (let z = -30; z <= 4; z += 3.4) line([[-14, z], [14, z]], 0.05, 'rgba(90,80,66,0.5)');
  shape(FLORIDA.map(([x, z]) => [x * 0.62 + 0.4, z * 0.62 - 23.4]), '#3d5160');
  disc(3.4, -24.4, 0.3, '#b14a5f'); // you are here
  // Fossils: dark boards, with a stripe of colour for each age along the hall.
  rect(14, -30, 40, 4, '#7d5f45');
  [['EOCENE', '#c9a13a'], ['OLIGOCENE', '#c07a34'], ['MIOCENE', '#a8512c'], ['PLIOCENE', '#7c6a3a'], ['PLEISTOCENE', '#4d7184']].forEach(([name, color], i) => {
    const x = 16.6 + i * 4.8;
    rect(x, -7.4, x + 4.5, -5.6, color);
    text(name, x + 2.25, -6.5, 0.62, 0, '#fff6e2', '"Arial Narrow", Arial, sans-serif');
  });
  rect(20.5, -26, 33.5, -23, '#c8a873');
  g.strokeStyle = 'rgba(255,250,236,0.75)';
  g.lineWidth = L(0.05);
  for (let x = 20.5; x <= 33.5; x += 1.3) line([[x, -26], [x, -23]], 0.05, 'rgba(255,250,236,0.75)');
  for (let z = -26; z <= -23; z += 1) line([[20.5, z], [33.5, z]], 0.05, 'rgba(255,250,236,0.75)');
  // Cave floor, then the spring opening out in rings of blue.
  rect(-40, -30, -14, -14, '#7c6d55');
  rect(-40, -14, -14, 4, '#164250');
  const glow = g.createRadialGradient(X(-27), X(-5), 0, X(-27), X(-5), L(13));
  glow.addColorStop(0, '#0b2a44');
  glow.addColorStop(0.2, '#1b6b86');
  glow.addColorStop(0.45, '#5faea6');
  glow.addColorStop(0.75, '#2c7680');
  glow.addColorStop(1, 'rgba(22,66,80,0)');
  g.fillStyle = glow;
  g.fillRect(X(-40), X(-14), L(26), L(18));
  // Sunlight through the water, in a net.
  const net = Array.from({ length: 22 }, (_, i) => Array.from({ length: 16 }, (__, j) => [-40.6 + i * 1.25 + Math.sin(i * 5.1 + j * 3.7) * 0.5, -14.4 + j * 1.2 + Math.sin(i * 2.3 + j * 7.9) * 0.5]));
  g.save();
  g.beginPath();
  g.rect(X(-40), X(-14), L(26), L(18));
  g.clip();
  net.forEach((col, i) => col.forEach(([x, z], j) => [net[i + 1]?.[j], col[j + 1]].forEach((to, k) => {
    if (!to) return;
    g.strokeStyle = `rgba(206,240,226,${0.1 + ((i * 7 + j * 5 + k * 3) % 5) * 0.05})`;
    g.lineWidth = L(0.07 + ((i * 3 + j) % 4) * 0.05);
    g.beginPath();
    g.moveTo(X(x), X(z));
    g.quadraticCurveTo(X((x + to[0]) / 2 + (k ? 0.22 : 0)), X((z + to[1]) / 2 + (k ? 0 : 0.22)), X(to[0]), X(to[1]));
    g.stroke();
  })));
  g.restore();
  // Rainforest: wet earth, and paths of flagstones no two alike.
  rect(-20, 4, 20, 34, '#3d3021');
  const rand = mulberry(77);
  for (let i = 0; i < 260; i += 1) disc(-20 + rand() * 40, 4 + rand() * 30, 0.1 + rand() * 0.5, ['rgba(30,24,15,0.5)', 'rgba(74,84,40,0.45)', 'rgba(96,78,50,0.4)'][i % 3]);
  const paved = (x0, z0, w, d) => {
    const cols = Math.round(w / 0.95);
    const rows = Math.round(d / 0.8);
    const corner = [];
    for (let i = 0; i <= cols; i += 1) corner.push(Array.from({ length: rows + 1 }, () => [x0 + ((i + (rand() - 0.5) * 0.5) * w) / cols, 0]));
    corner.forEach((c) => c.forEach((p, j) => {
      p[1] = z0 + ((j + (rand() - 0.5) * 0.5) * d) / rows;
    }));
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        const pts = [corner[i][j], corner[i + 1][j], corner[i + 1][j + 1], corner[i][j + 1]];
        const cx = (pts[0][0] + pts[2][0]) / 2;
        const cz = (pts[0][1] + pts[2][1]) / 2;
        shape(pts.map(([x, z]) => [cx + (x - cx) * 0.93, cz + (z - cz) * 0.93]), ['#9a8d74', '#8c8069', '#a49880', '#857a66', '#94866a'][Math.floor(rand() * 5)]);
      }
    }
  };
  paved(-20, 18, 40, 4.2);
  paved(-3, 4, 6, 14);
  paved(10.8, 22.2, 4.5, 11.8);
  paved(-11.1, 23.9, 6.6, 3.9);
  paved(4.9, 23.9, 5.9, 3.9);
  // Coast: sand and shell, with the tide coming in at the south end.
  rect(20, 4, 40, 34, '#c9b083');
  shape([[20, 22], [25, 23.4], [30, 22.2], [35, 23.6], [40, 22.6], [40, 34], [20, 34]], '#3f8f95');
  shape([[20, 23], [25, 24.4], [30, 23.2], [35, 24.6], [40, 23.6], [40, 34], [20, 34]], '#2f7a86');
  // Snake hall.
  rect(-40, 4, -20, 34, '#75776a');
  for (let z = 5; z < 34; z += 1) line([[-40, z], [-20, z]], 0.04, 'rgba(0,0,0,0.35)');
  // Outside: asphalt and the trail.
  rect(-62.6, -26, -43, 60.6, 'rgba(50,52,54,0.92)');
  for (let z = -22; z < 12; z += 3.2) line([[-47, z], [-43, z]], 0.12, 'rgba(240,240,232,0.9)');
  rect(-43, 40, 62, 51, 'rgba(150,118,80,0.9)');
}

// ------------------------------------------------------------------ bones
// A mammoth or mastodon skeleton, facing local +z.
function tusker(b, s) {
  const bone = (path, sides = 6, tint = IVORY) => b.tube(path.map((p) => p.map((v) => v * s)), sides, tint);
  const spine = [[0, 3.3, -1.9, 0.1], [0, 3.45, -1.5, 0.13], [0, 3.72, -0.6, 0.13], [0, 3.95, 0.4, 0.14], [0, 4.05, 1, 0.14], [0, 3.78, 1.6, 0.13], [0, 3.8, 2.1, 0.16]];
  bone(spine, 8);
  bone([[0, 3.3, -1.9, 0.09], [0, 2.9, -2.35, 0.06], [0, 1.7, -2.55, 0.03]]);
  const height = (z) => {
    const i = spine.findIndex((p) => p[2] >= z);
    const [p, q] = [spine[Math.max(0, i - 1)], spine[i]];
    return q[2] === p[2] ? q[1] : p[1] + ((q[1] - p[1]) * (z - p[2])) / (q[2] - p[2]);
  };
  for (let z = -1.6; z < 1.6; z += 0.2) {
    const y = height(z);
    bone([[0, y, z, 0.05], [0, y + 0.28 + Math.max(0, 0.3 - Math.abs(z - 1) * 0.3), z - 0.12, 0.025]], 5);
  }
  [-1, 1].forEach((k) => {
    for (let i = 0; i < 13; i += 1) {
      const z = 1.05 - i * 0.18;
      const y = height(z);
      const w = 0.62 + 0.3 * Math.sin(((i + 1) / 13) * Math.PI);
      const drop = i < 8 ? 1.75 : 1.75 - (i - 7) * 0.17;
      bone([[0, y, z, 0.035], [k * w * 0.7, y - 0.12, z - 0.03, 0.045], [k * w, y - drop * 0.42, z - 0.08, 0.045], [k * w * 0.86, y - drop * 0.78, z - 0.1, 0.04], [k * w * 0.45, y - drop, z - 0.06, 0.028]], 5);
    }
    // Shoulder and fore leg.
    b.poly([[k * 0.5, 3.95, 0.7], [k * 0.52, 3.9, 1.3], [k * 0.84, 2.75, 1.25], [k * 0.82, 2.8, 1]].map((p) => p.map((v) => v * s)), IVORY);
    b.poly([[k * 0.82, 2.8, 1], [k * 0.84, 2.75, 1.25], [k * 0.52, 3.9, 1.3], [k * 0.5, 3.95, 0.7]].map((p) => p.map((v) => v * s)), IVORY);
    bone([[k * 0.84, 2.85, 1.15, 0.19], [k * 0.9, 2.3, 1.05, 0.12], [k * 0.95, 1.6, 0.95, 0.17]], 8);
    bone([[k * 0.95, 1.6, 0.95, 0.15], [k * 0.98, 1, 1.05, 0.1], [k, 0.35, 1.12, 0.14]], 8);
    bone([[k, 0.36, 1.12, 0.15], [k, 0.02, 1.2, 0.25]], 8);
    // Hip and hind leg.
    bone([[0, 3.35, -1.6, 0.13], [k * 0.45, 3.4, -1.55, 0.16], [k * 0.8, 3, -1.4, 0.24], [k * 0.86, 2.6, -1.35, 0.17]], 8);
    bone([[k * 0.86, 2.65, -1.35, 0.17], [k * 0.9, 2.1, -1.25, 0.12], [k * 0.93, 1.45, -1.15, 0.17]], 8);
    bone([[k * 0.93, 1.45, -1.15, 0.15], [k * 0.95, 0.9, -1.35, 0.1], [k * 0.95, 0.35, -1.5, 0.13]], 8);
    bone([[k * 0.95, 0.36, -1.5, 0.14], [k * 0.95, 0.02, -1.42, 0.24]], 8);
    // Cheek, jaw, eye socket and tusk.
    bone([[k * 0.3, 3.9, 2.35, 0.14], [k * 0.36, 3.45, 2.55, 0.12], [k * 0.24, 3.1, 2.9, 0.12]], 7);
    bone([[k * 0.28, 3.45, 2.25, 0.12], [k * 0.24, 2.85, 2.45, 0.13], [0, 2.72, 2.95, 0.1]], 7);
    bone([[k * 0.36, 3.72, 2.62, 0.1], [k * 0.44, 3.72, 2.64, 0.09]], 8, 0.08);
    bone([[k * 0.22, 3.3, 2.85, 0.11], [k * 0.42, 2.6, 3.4, 0.125], [k * 0.85, 2.05, 4.1, 0.12], [k * 1.12, 2, 4.75, 0.1], [k, 2.35, 5.3, 0.07], [k * 0.7, 2.75, 5.55, 0.02]], 9, [0.74, 0.6, 0.4]);
  });
  bone([[0, 4, 1.95, 0.26], [0, 4.2, 2.2, 0.42], [0, 4.02, 2.5, 0.42], [0, 3.6, 2.75, 0.34], [0, 3.2, 2.9, 0.26]], 12);
}

function jaws(b) {
  // Two arcs of cartilage, each with rows of teeth, hung open round the path.
  const arc = (y0, reach, up, r) => {
    const path = [];
    for (let i = 0; i <= 14; i += 1) {
      const a = Math.PI * (i / 14);
      path.push([Math.cos(a) * 2.2, y0 + up * Math.sin(a) * reach, Math.sin(a) * 0.9, r * (0.8 + Math.sin(a) * 0.35)]);
    }
    return path;
  };
  b.tube(arc(1.9, 2.4, 1, 0.24), 9, [0.62, 0.46, 0.3]);
  b.tube(arc(1.9, 1.82, -1, 0.2), 9, [0.62, 0.46, 0.3]);
  [[1.9, 2.15, 1], [1.9, 1.62, -1]].forEach(([y0, reach, up]) => {
    for (let row = 0; row < 2; row += 1) {
      for (let i = 1; i < 18; i += 1) {
        const a = Math.PI * (i / 18);
        const size = (0.17 + Math.sin(a) * 0.16) * (row ? 0.8 : 1);
        const c = [Math.cos(a) * (2.05 - row * 0.1), y0 + up * Math.sin(a) * reach, Math.sin(a) * 0.9 + 0.12 - row * 0.22];
        const t = [-Math.sin(a), up * Math.cos(a) * 1.1];
        const n = [-Math.cos(a), -up * Math.sin(a)];
        const tl = Math.hypot(...t);
        const left = [c[0] - (t[0] / tl) * size * 0.55, c[1] - (t[1] / tl) * size * 0.55, c[2]];
        const right = [c[0] + (t[0] / tl) * size * 0.55, c[1] + (t[1] / tl) * size * 0.55, c[2]];
        const tip = [c[0] + n[0] * size * 1.3, c[1] + n[1] * size * 1.3, c[2] + 0.05];
        const bulge = [c[0] + n[0] * size * 0.3, c[1] + n[1] * size * 0.3, c[2] + 0.07];
        const enamel = [0.9, 0.86, 0.76];
        [[left, bulge, tip], [bulge, right, tip], [right, left, tip]].forEach((tri) => {
          b.poly(tri, enamel);
          b.poly([...tri].reverse(), enamel);
        });
      }
    }
  });
}

// Glyptodont: a domed shell of bony plates, the head and a banded tail.
function glyptodont(b, s) {
  const rows = 9;
  const cols = 22;
  const at = (i, j) => {
    const th = (i / rows) * Math.PI * 0.5;
    const ph = (j / cols) * Math.PI * 2;
    return [Math.sin(th) * Math.cos(ph) * s.w * 0.46, Math.cos(th) * (s.top + 0.12) + 0.02, Math.sin(th) * Math.sin(ph) * s.d * 0.47];
  };
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const k = 0.66 + ((i * 7 + j * 3) % 5) * 0.09;
      const tint = [k * 0.5, k * 0.36, k * 0.22];
      if (i > 0) b.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1)], tint);
      b.poly([at(i, j), at(i + 1, j + 1), at(i + 1, j)], tint);
    }
  }
  const e = s.w * 0.46;
  b.tube([[-e + 0.2, 0.5, 0, 0.3], [-e - 0.35, 0.46, 0, 0.28], [-e - 0.75, 0.32, 0, 0.17]], 9, IVORY);
  for (let i = 0; i < 6; i += 1) b.tube([[e - 0.1 + i * 0.22, 0.5 - i * 0.05, 0, 0.27 - i * 0.035], [e + 0.1 + i * 0.22, 0.46 - i * 0.05, 0, 0.23 - i * 0.035]], 9, [0.62, 0.48, 0.32]);
}

function serpent(kit, world) {
  const b = new Batch(1);
  const points = world.serpent;
  const smooth = [];
  const r = (t) => Math.min(0.44, 0.1 + t * 2.6, 0.12 + (1 - t) * 5);
  const segments = points.length - 1;
  // Straight along each length, rounded at the bends.
  points.forEach(([x, z], i) => {
    const next = points[i + 1];
    if (!next) return;
    for (let k = i ? 1 : 0; k <= 7; k += 1) {
      const t = k / 8;
      smooth.push([x + (next[0] - x) * t, z + (next[1] - z) * t, (i + t) / segments]);
    }
  });
  const head = points[segments];
  smooth.push([head[0], head[1], 1], [head[0] + 1.3, head[1] + 0.2, 1]);
  const bend = smooth.map((p, i) => {
    const q = smooth[Math.max(0, i - 1)];
    const n = smooth[Math.min(smooth.length - 1, i + 1)];
    return [(q[0] + p[0] * 2 + n[0]) / 4, (q[1] + p[1] * 2 + n[1]) / 4, p[2]];
  });
  const total = 18;
  bend.forEach((p, i) => {
    const q = bend[i + 1];
    if (!q) return;
    for (let k = 0; k < 4; k += 1) {
      const [t0, t1] = [k / 4, (k + 1) / 4];
      const at = (t) => {
        const radius = r(p[2] + (q[2] - p[2]) * t);
        return [p[0] + (q[0] - p[0]) * t, 0.83 - radius, p[1] + (q[1] - p[1]) * t, radius];
      };
      const dark = (i * 4 + k) % 5 < 2;
      // Each band tucks its end inside the next, so none part at a bend.
      const tuck = at(t1 + 0.12);
      tuck[3] *= 0.9;
      b.tube([at(t0), at(t1), tuck], total, dark ? [0.1, 0.075, 0.035] : [0.34, 0.27, 0.1], { cap: false });
    }
  });
  const [hx, hz] = [head[0] + 1.2, head[1] + 0.15];
  b.tube([[hx - 0.5, 0.5, hz, 0.24], [hx, 0.56, hz, 0.3], [hx + 0.45, 0.56, hz, 0.36], [hx + 0.95, 0.5, hz, 0.27], [hx + 1.25, 0.46, hz, 0.12]], 14, [0.27, 0.21, 0.08]);
  [-1, 1].forEach((k) => {
    b.tube([[hx + 0.75, 0.68, hz + k * 0.22, 0.05], [hx + 0.78, 0.7, hz + k * 0.27, 0.05]], 8, [0.95, 0.6, 0.1]);
    b.tube([[hx + 1.3, 0.42, hz, 0.012], [hx + 1.7, 0.44, hz + k * 0.12, 0.005]], 4, [0.5, 0.03, 0.05]);
  });
  piece(kit, b, { roughness: 0.42 });
}

// ------------------------------------------------------------- living things
// Arching leaves from one root: banana, palm or fern, by proportions.
function clump(b, x, y, z, rand, {
  leaves = 8, len = 1.5, w = 0.2, lift = 1.2, tint = [0.12, 0.3, 0.08],
} = {}) {
  for (let i = 0; i < leaves; i += 1) {
    const a = (i / leaves) * 6.283 + rand() * 0.7;
    const l = len * (0.7 + rand() * 0.5);
    const up = lift * (0.7 + rand() * 0.5);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const k = 0.75 + rand() * 0.5;
    const at = (t, side) => {
      const width = w * Math.sin(Math.min(1, t * 1.15 + 0.12) * Math.PI) * side;
      const h = up * Math.sin(t * 2.55) - Math.abs(side) * 0.07;
      return [x + c * l * t - s * width, y + h, z + s * l * t + c * width];
    };
    const color = tint.map((v) => v * k);
    [[0, 0.28], [0.28, 0.55], [0.55, 0.8], [0.8, 1]].forEach(([p, q]) => {
      b.poly([at(p, -1), at(q, -1), at(q, 0), at(p, 0)], color);
      b.poly([at(p, 0), at(q, 0), at(q, 1), at(p, 1)], color.map((v) => v * 1.2));
    });
  }
}

// Butterflies drifting about the enclosure, flown by the vertex shader.
function flutter(kit) {
  const count = kit.high ? 170 : 90;
  const rand = mulberry(5);
  const COLORS = [[0.02, 0.22, 1], [1, 0.36, 0.02], [1, 0.8, 0.08], [0.95, 0.95, 0.88], [0.85, 0.06, 0.05]];
  const wing = [[0, 0.09], [0.13, 0.15], [0.17, 0.05], [0.09, -0.02], [0.13, -0.12], [0.03, -0.12], [0, -0.05]];
  const position = [];
  const seed = [];
  const color = [];
  for (let i = 0; i < count; i += 1) {
    const s = [rand(), rand(), rand(), rand()];
    const c = COLORS[i % COLORS.length];
    [1, -1].forEach((k) => {
      for (let j = 1; j < wing.length - 1; j += 1) {
        [0, j, j + 1].forEach((v) => {
          position.push(wing[v][0] * k, 0, wing[v][1]);
          seed.push(...s);
          const edge = v === 1 || v === 2 || v === 4 ? 0.12 : 1;
          color.push(c[0] * edge, c[1] * edge, c[2] * edge);
        });
      }
    });
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('seed', new BufferAttribute(new Float32Array(seed), 4));
  g.setAttribute('tint', new BufferAttribute(new Float32Array(color), 3));
  const material = new ShaderMaterial({
    side: DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `
      attribute vec4 seed;
      attribute vec3 tint;
      uniform float time;
      varying vec3 shade;
      vec3 track(float t) {
        vec3 home = vec3(mix(-17.0, 17.0, seed.x), 1.2 + seed.y * 5.0, mix(6.5, 28.0, seed.z));
        return home + vec3(sin(t * 0.7 + seed.w * 40.0) * 1.9, sin(t * 1.9 + seed.x * 30.0) * 0.45 + sin(t * 5.1 + seed.z * 9.0) * 0.12, cos(t * 0.6 + seed.y * 50.0) * 1.9);
      }
      void main() {
        vec3 p = track(time);
        vec3 f = track(time + 0.1) - p;
        f.y = 0.0;
        f = normalize(f);
        vec3 s = vec3(f.z, 0.0, -f.x);
        float beat = abs(sin(time * 9.0 + seed.w * 50.0)) * 1.35;
        // None in your face.
        float size = smoothstep(0.5, 2.6, distance(p, cameraPosition));
        vec3 v = p + size * (s * position.x * cos(beat) + vec3(0.0, 1.0, 0.0) * abs(position.x) * sin(beat) + f * position.z);
        shade = tint * (0.65 + 0.35 * cos(beat));
        gl_Position = projectionMatrix * modelViewMatrix * vec4(v, 1.0);
      }`,
    fragmentShader: 'varying vec3 shade;\nvoid main() { gl_FragColor = vec4(shade, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
  });
  const mesh = new Mesh(g, material);
  mesh.frustumCulled = false;
  kit.scene.add(mesh);
  kit.tick((time) => {
    material.uniforms.time.value = time;
  });
}

function rainforest(kit, world) {
  const { m, high } = kit;
  const rand = mulberry(41);
  const green = new Batch(1);
  const blooms = [[0.9, 0.1, 0.35], [1, 0.45, 0.05], [0.85, 0.3, 0.85], [1, 0.85, 0.15]];
  const wild = (x, y, z, big) => {
    const kind = rand();
    if (big && kind < 0.45) {
      clump(green, x, y, z, rand, {
        leaves: 9, len: 1.9, w: 0.24, lift: 2.5, tint: [0.13, 0.24, 0.06],
      });
    } else if (kind < 0.75) {
      clump(green, x, y, z, rand, {
        leaves: 11, len: 1, w: 0.1, lift: 0.8, tint: [0.09, 0.19, 0.05],
      });
    } else {
      clump(green, x, y, z, rand, {
        leaves: 8, len: 0.8, w: 0.17, lift: 0.8, tint: [0.18, 0.25, 0.06],
      });
      const c = blooms[Math.floor(rand() * 4)];
      for (let i = 0; i < 4; i += 1) {
        const px = x + (rand() - 0.5) * 0.7;
        const pz = z + (rand() - 0.5) * 0.7;
        const h = y + 0.55 + rand() * 0.4;
        for (let k = 0; k < 5; k += 1) {
          const a = (k / 5) * 6.283;
          green.poly([[px, h, pz], [px + Math.cos(a - 0.5) * 0.11, h + 0.05, pz + Math.sin(a - 0.5) * 0.11], [px + Math.cos(a + 0.5) * 0.11, h + 0.05, pz + Math.sin(a + 0.5) * 0.11]], c);
        }
      }
    }
  };
  const rock = new Batch(2.2);
  world.solids.filter((s) => s.look === 'bed').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    const hw = s.w / 2;
    const hd = s.d / 2;
    m.stone.box(-hw, 0, -hd, hw, s.top, hd, [0.6, 0.55, 0.45], { top: false, foot: 0.7 });
    [[-hw, hd - 0.2, hw, hd], [-hw, -hd, hw, -hd + 0.2], [-hw, -hd, -hw + 0.2, hd], [hw - 0.2, -hd, hw, hd]].forEach(([a, b, c, d]) => {
      m.stone.poly([[a, s.top, d], [c, s.top, d], [c, s.top, b], [a, s.top, b]], [0.72, 0.67, 0.56]);
    });
    m.plaster.poly([[-hw, s.top - 0.04, hd], [hw, s.top - 0.04, hd], [hw, s.top - 0.04, -hd], [-hw, s.top - 0.04, -hd]], [0.13, 0.09, 0.05]);
    const n = Math.round(s.w * s.d * (high ? 0.85 : 0.5));
    for (let i = 0; i < n; i += 1) wild(s.x + (rand() - 0.5) * (s.w - 0.9), s.top - 0.05, s.z + (rand() - 0.5) * (s.d - 0.9), s.d > 3);
  });
  // The falls: stacked, broken courses of limestone.
  const falls = world.solids.find((s) => s.look === 'falls');
  rock.at(falls.x, 0, falls.z, Math.PI);
  const noise = mulberry(8);
  const face = [];
  const cols = 18;
  const rows = 9;
  for (let i = 0; i <= rows; i += 1) {
    face.push([]);
    for (let j = 0; j <= cols; j += 1) {
      const u = j / cols;
      const v = i / rows;
      const mid = Math.exp(-(((u - 0.5) * 7) ** 2));
      const ledgeStep = (Math.floor(v * 4) / 4) * 1.1;
      const h = 6.2 * v * (0.72 + 0.28 * Math.sin(u * Math.PI)) + (noise() - 0.5) * 0.25;
      face[i].push([-5.5 + 11 * u + (noise() - 0.5) * 0.3, Math.max(-0.1, h), 2.1 - ledgeStep * 0.9 - mid * 0.2 + (noise() - 0.5) * 0.35]);
    }
  }
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const wet = Math.exp(-((((j + 0.5) / cols - 0.5) * 7) ** 2));
      const k = (0.5 + noise() * 0.16) * (1 - wet * 0.45);
      const tint = [k, k * 0.93, k * 0.78];
      rock.poly([face[i][j], face[i][j + 1], face[i + 1][j + 1]], tint);
      rock.poly([face[i][j], face[i + 1][j + 1], face[i + 1][j]], tint);
    }
  }
  [[-5.5, 0], [5.5, cols]].forEach(([x, j]) => {
    for (let i = 0; i < rows; i += 1) {
      const a = [face[i][j], face[i + 1][j], [x, face[i + 1][j][1], -2], [x, face[i][j][1], -2]];
      rock.poly(j ? [...a].reverse() : a, [0.46, 0.43, 0.36]);
    }
  });
  rock.poly([...face[rows].map((p) => p), [5.5, 5.4, -2], [-5.5, 5.4, -2]], [0.5, 0.47, 0.39]);
  piece(kit, rock, { map: kit.tex.stone, roughness: 0.85, side: DoubleSide });
  // Ferns in the cracks, and a stone rim round the pool.
  for (let i = 0; i < 22; i += 1) {
    const r = 2 + Math.floor(rand() * 7);
    const c = rand() < 0.5 ? 1 + Math.floor(rand() * 6) : 12 + Math.floor(rand() * 6);
    const p = face[r][c];
    clump(green, falls.x - p[0], p[1], falls.z - p[2], rand, {
      leaves: 10, len: 0.8, w: 0.08, lift: 0.4, tint: [0.1, 0.22, 0.05],
    });
  }
  for (let i = 0; i < 34; i += 1) {
    const a = (i / 34) * 6.283;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const x = 2.95 * Math.sign(c) * Math.sqrt(Math.abs(c));
    const z = 25.8 + 3.75 * Math.sign(s) * Math.sqrt(Math.abs(s));
    place(m, x, 0, z, a * 3);
    m.stone.box(-0.3, -0.4, -0.22, 0.3, 0.05 + rand() * 0.05, 0.22, [0.6, 0.56, 0.47]);
  }
  // Water: a pool, and a sheet sliding down the rock.
  const ripples = kit.own(rippleTexture());
  ripples.repeat.set(2, 2);
  const pool = new Mesh(new PlaneGeometry(6.4, 8), new MeshStandardMaterial({
    color: 0x0d2a26, roughness: 0.06, metalness: 0.3, envMapIntensity: 1.8, normalMap: ripples, normalScale: new Vector2(0.4, 0.4),
  }));
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(0, -0.22, 25.8);
  const cascade = kit.own(rippleTexture());
  cascade.repeat.set(3, 2);
  const sheet = new Batch(1);
  sheet.at(falls.x, 0, falls.z, Math.PI);
  for (let i = 0; i < rows; i += 1) {
    const w = (v) => 0.75 + v * 0.35;
    const at = (row, side) => {
      const p = face[row][cols / 2];
      return [side * w(1 - row / rows), p[1] - (row ? 0 : 0.3), Math.max(p[2], face[row][cols / 2 - 1][2], face[row][cols / 2 + 1][2]) + 0.16];
    };
    sheet.poly([at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1)], 1, [[0, i / rows], [1, i / rows], [1, (i + 1) / rows], [0, (i + 1) / rows]]);
  }
  const fall = piece(kit, sheet, {
    color: 0xd4ecf0, transparent: true, opacity: 0.62, roughness: 0.15, normalMap: cascade, normalScale: new Vector2(1.6, 1.6), side: DoubleSide, depthWrite: false,
  }, { shadow: false });
  fall.renderOrder = 2;
  kit.scene.add(pool);
  kit.tick((time) => {
    ripples.offset.set(time * 0.03, time * -0.05);
    cascade.offset.set(0, time * 0.9);
  });
  piece(kit, green, { roughness: 0.6, side: DoubleSide });
  flutter(kit);

  // Screen enclosure: a steel frame with dark netting between.
  place(m, 0, 0, 0, 0);
  const net = new Batch(1);
  const STEEL = [0.2, 0.26, 0.24];
  for (let x = -20; x <= 20; x += 5) {
    const y = RIDGE - (Math.abs(x) / 20) * (RIDGE - EAVE);
    m.paint.bar([x, 1.1, 34], [x, y, 34], 0.16, 0.16, STEEL);
    m.paint.bar([x, TOP, 4], [x, y, 4], 0.16, 0.16, STEEL);
    m.paint.bar([x, y, 4], [x, y, 34], 0.14, 0.2, STEEL);
  }
  for (let z = 4; z <= 34; z += 6) {
    [-1, 1].forEach((k) => {
      m.paint.bar([k * 20, TOP, z], [k * 20, EAVE, z], 0.16, 0.16, STEEL);
      m.paint.bar([k * 20, EAVE, z], [0, RIDGE, z], 0.16, 0.22, STEEL);
    });
  }
  [4.4, 7.7, 11.3].forEach((y) => m.paint.bar([-20, y, 34], [20, y, 34], 0.12, 0.12, STEEL));
  [-1, 1].forEach((k) => net.poly([[k * 20, EAVE, 4], [k * 20, EAVE, 34], [0, RIDGE, 34], [0, RIDGE, 4]]));
  net.poly([[-20, 1.2, 34], [20, 1.2, 34], [20, EAVE, 34], [0, RIDGE, 34], [-20, EAVE, 34]]);
  net.poly([[-20, TOP, 4], [20, TOP, 4], [20, EAVE, 4], [0, RIDGE, 4], [-20, EAVE, 4]]);
  piece(kit, net, {
    color: 0x26302c, transparent: true, opacity: 0.2, side: DoubleSide, roughness: 1, depthWrite: false,
  }, { shadow: false }).renderOrder = 3;
}

function caves(kit, world) {
  const rock = new Batch(2.4);
  const rand = mulberry(66);
  // A lumpy ceiling, low at the edges, hung with stalactites.
  const nx = 13;
  const nz = 8;
  const grid = [];
  for (let i = 0; i <= nx; i += 1) {
    grid.push([]);
    for (let j = 0; j <= nz; j += 1) {
      const edge = i === 0 || i === nx || j === 0 || j === nz;
      grid[i].push([-40 + 2 * i, edge ? 5.3 : 5.7 + rand() * 0.9, -30 + 2 * j]);
    }
  }
  const tint = () => {
    const k = 0.4 + rand() * 0.14;
    return [k, k * 0.84, k * 0.6];
  };
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      rock.poly([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1]], tint());
      rock.poly([grid[i][j], grid[i + 1][j + 1], grid[i][j + 1]], tint());
    }
  }
  // The mouth, where the cave gives on to the spring.
  for (let i = 0; i < nx; i += 1) {
    const dip = (x) => 5.3 - Math.abs(Math.sin(x * 0.9)) * 0.4;
    const [a, b] = [-40 + 2 * i, -38 + 2 * i];
    rock.poly([[a, dip(a), -14], [b, dip(b), -14], [b, CEIL, -14], [a, CEIL, -14]], tint());
    rock.poly([[b, dip(b), -14.02], [a, dip(a), -14.02], [a, CEIL, -14.02], [b, CEIL, -14.02]], tint());
  }
  for (let i = 0; i < 70; i += 1) {
    const x = -39 + rand() * 24;
    const z = -29 + rand() * 14.4;
    const h = 0.4 + rand() * 1.3;
    rock.tube([[x, 6, z, 0.16 + h * 0.08], [x, 5.4 - h * 0.35, z, 0.1], [x + 0.02, 5.3 - h, z, 0.012]], 6, tint(), { cap: false });
  }
  world.solids.filter((s) => s.look === 'none' && s.w === 1 && s.top === 5 && s.z < -14 && s.x < -14).forEach((s) => {
    rock.tube([[s.x, -0.2, s.z, 0.95], [s.x, 0.5, s.z, 0.6], [s.x + 0.05, 1.8, s.z, 0.38], [s.x, 3.2, s.z, 0.34], [s.x, 4.6, s.z + 0.05, 0.6], [s.x, 6, s.z, 1.1]], 10, [0.6, 0.5, 0.36]);
    for (let k = 0; k < 4; k += 1) {
      const a = rand() * 6.283;
      const [x, z] = [s.x + Math.cos(a) * 0.75, s.z + Math.sin(a) * 0.75];
      rock.tube([[x, -0.1, z, 0.2], [x, 0.4 + rand() * 0.7, z, 0.03]], 6, tint(), { cap: false });
    }
  });
  piece(kit, rock, { map: kit.tex.stone, roughness: 0.9 });
  // Lamps hidden at the foot of the wall.
  const { m } = kit;
  place(m, 0, 0, 0, 0);
  [[-39.4, -28], [-39.4, -16], [-14.6, -28], [-14.6, -18]].forEach(([x, z]) => m.glow.box(x - 0.2, 0, z - 0.2, x + 0.2, 0.12, z + 0.2, [3, 1.8, 0.7]));
}

function coast(kit, world) {
  const { m, high } = kit;
  const rand = mulberry(23);
  const mound = world.solids.find((s) => s.look === 'mound');
  const shells = new Batch(1.2);
  shells.at(mound.x, 0, mound.z, 0);
  const [w, d] = [mound.w / 2, mound.d / 2];
  const [iw, id] = [w - mound.run, d - mound.run];
  const TAN = [0.85, 0.74, 0.55];
  shells.poly([[-w, 0, d], [w, 0, d], [iw, mound.top, id], [-iw, mound.top, id]], TAN);
  shells.poly([[w, 0, -d], [-w, 0, -d], [-iw, mound.top, -id], [iw, mound.top, -id]], TAN);
  shells.poly([[w, 0, d], [w, 0, -d], [iw, mound.top, -id], [iw, mound.top, id]], TAN);
  shells.poly([[-w, 0, -d], [-w, 0, d], [-iw, mound.top, id], [-iw, mound.top, -id]], TAN);
  shells.poly([[-iw, mound.top, id], [iw, mound.top, id], [iw, mound.top, -id], [-iw, mound.top, -id]], TAN);
  // Whelks and oysters all over it.
  const probe = {};
  for (let i = 0; i < (high ? 260 : 130); i += 1) {
    const x = (rand() - 0.5) * mound.w;
    const z = (rand() - 0.5) * mound.d;
    const y = world.sample(mound.x + x, mound.z + z, probe).h;
    const a = rand() * 6.283;
    const l = 0.06 + rand() * 0.08;
    if (y < mound.top + 0.1) shells.tube([[x, y, z, l * 0.9], [x + Math.cos(a) * l * 1.6, y + 0.02, z + Math.sin(a) * l * 1.6, 0.01]], 5, [1, 0.93, 0.82]);
  }
  piece(kit, shells, { map: kit.tex.stone, roughness: 1 });
  // The chief's house: four posts and a palm-thatch roof.
  place(m, mound.x, mound.top, mound.z, 0);
  [[-1.8, -1.4], [1.8, -1.4], [1.8, 1.4], [-1.8, 1.4]].forEach(([x, z]) => m.wood.tube([[x, 0, z, 0.1], [x, 2.6, z, 0.09]], 8, 0.55));
  const thatch = new Batch(0.7);
  thatch.at(mound.x, mound.top, mound.z, 0);
  for (let layer = 0; layer < 5; layer += 1) {
    const t = layer / 5;
    const s = 1 - t;
    const y = 2.35 + t * 2.1;
    const straw = 0.62 + (layer % 2) * 0.1;
    const c = [[-2.6 * s, y, 2.2 * s], [2.6 * s, y, 2.2 * s], [2.6 * s, y, -2.2 * s], [-2.6 * s, y, -2.2 * s]];
    c.forEach((p, i) => {
      const q = c[(i + 1) % 4];
      const up = [q, p].map((v) => [v[0] * 0.72, y + 0.62, v[2] * 0.72]);
      thatch.poly([p, q, ...up], [straw, straw * 0.8, straw * 0.48]);
    });
  }
  piece(kit, thatch, { map: kit.tex.wood, side: DoubleSide, roughness: 1 });
  // Dugout canoe on its trestles, and mangroves in the shallows.
  const canoe = world.solids.find((s) => s.look === 'canoe');
  place(m, canoe.x, 0, canoe.z, 0);
  [-1.8, 1.8].forEach((z) => m.wood.box(-0.5, 0, z - 0.09, 0.5, 0.18, z + 0.09, 0.4));
  [-1, 1].forEach((k) => m.wood.tube([[0, 0.55, -3, 0.05], [k * 0.36, 0.52, -2, 0.07], [k * 0.44, 0.53, 0, 0.07], [k * 0.36, 0.52, 2, 0.07], [0, 0.55, 3, 0.05]], 7, 0.66));
  m.wood.tube([[0, 0.5, -3.05, 0.03], [0, 0.42, -2.3, 0.25], [0, 0.4, 0, 0.36], [0, 0.42, 2.3, 0.25], [0, 0.5, 3.05, 0.03]], 10, 0.5);
  const leaves = new Batch(1);
  [[21.6, 32], [25.4, 32.4], [38.4, 32.6], [38.6, 23.4], [34.4, 31.8]].forEach(([x, z]) => {
    place(m, x, 0, z, 0);
    for (let i = 0; i < 9; i += 1) {
      const a = (i / 9) * 6.283;
      const r = 0.55 + rand() * 0.55;
      m.wood.tube([[Math.cos(a) * r, 0, Math.sin(a) * r, 0.035], [Math.cos(a) * r * 0.7, 0.7, Math.sin(a) * r * 0.7, 0.045], [0, 1.25 + rand() * 0.3, 0, 0.05]], 5, [0.42, 0.26, 0.17]);
    }
    m.wood.tube([[0, 1.1, 0, 0.12], [0.1, 2.4, 0, 0.09], [0, 3.2, 0.1, 0.05]], 7, 0.42);
    for (let i = 0; i < 8; i += 1) {
      clump(leaves, x + (rand() - 0.5) * 1.3, 2.1 + rand() * 1.2, z + (rand() - 0.5) * 1.1, rand, {
        leaves: 9, len: 0.7, w: 0.13, lift: 0.4, tint: [0.12, 0.27, 0.07],
      });
    }
  });
  piece(kit, leaves, { roughness: 0.55, side: DoubleSide });
  const { a, b } = world.rails.find((r) => r.kind === 'timber');
  place(m, 0, 0, 0, 0);
  m.wood.bar([a[0], a[1] - 0.05, a[2]], [b[0], b[1] - 0.05, b[2]], 0.14, 0.1, 0.7);
  for (let i = 0; i < 4; i += 1) m.wood.box(a[0] + i * 2.1, 0.5, a[2] - 0.06, a[0] + i * 2.1 + 0.12, a[1] - 0.08, a[2] + 0.06, 0.6);
}

function furniture(kit, world) {
  const { m, sign } = kit;
  const rand = mulberry(3);
  world.solids.forEach((s) => {
    const hw = s.w / 2;
    const hd = s.d / 2;
    place(m, s.x, 0, s.z, s.yaw);
    if (s.look === 'desk') {
      m.wood.box(-hw, 0, -hd, hw, s.top - 0.07, hd, 0.75, { top: false, foot: 0.6 });
      m.stone.box(-hw - 0.05, s.top - 0.07, -hd - 0.05, hw + 0.05, s.top, hd + 0.05, 1, { bottom: true });
      place(m, s.x, 0, s.z - hd - 0.01, Math.PI);
      sign('TICKETS', 0, 0.55, 0.02, 2.6, 0.42, '#fff4dc', HEAVY);
    }
    if (s.look === 'plinth') m.stone.box(-hw, 0, -hd, hw, s.top, hd, 0.7);
    if (s.look === 'crate') {
      m.wood.box(-hw, 0, -hd, hw, s.top, hd, 0.95);
      [-hw, 0, hw].forEach((x) => m.wood.box(x - 0.07, 0, -hd - 0.03, x + 0.07, s.top + 0.02, hd + 0.03, 0.7));
      place(m, s.x, 0, s.z - hd - 0.04, Math.PI);
      sign('MAMMOTH: THIS WAY UP', 0, 0.5, 0.01, 2, 0.18, '#2a1a0c', HEAVY);
    }
    if (s.look === 'case') {
      const long = s.d > s.w;
      m.wood.box(-hw, 0, -hd, hw, 0.42, hd, 0.42, { foot: 0.6 });
      m.paint.box(-hw + 0.03, 0.42, -hd + 0.03, hw - 0.03, 0.44, hd - 0.03, [0.25, 0.2, 0.15]);
      [[-hw, -hd], [hw - 0.05, -hd], [-hw, hd - 0.05], [hw - 0.05, hd - 0.05]].forEach(([x, z]) => m.dark.box(x, 0.42, z, x + 0.05, s.top - 0.04, z + 0.05));
      m.pane.box(-hw + 0.02, 0.44, -hd + 0.02, hw - 0.02, s.top - 0.04, hd - 0.02, 1, { top: false });
      m.wood.box(-hw - 0.02, s.top - 0.05, -hd - 0.02, hw + 0.02, s.top, hd + 0.02, 0.5, { bottom: true });
      // Teeth, vertebrae and long bones.
      const span = (long ? s.d : s.w) - 0.8;
      for (let i = 0; i < 9; i += 1) {
        const u = -span / 2 + (span * i) / 8;
        const v = (rand() - 0.5) * 0.4;
        const [x, z] = long ? [v, u] : [u, v];
        if (i % 3 === 0) m.plaster.tube([[x - 0.02, 0.44, z, 0.13], [x, 0.6, z, 0.09], [x + 0.05, 0.76, z, 0.01]], 5, [0.36, 0.3, 0.24]);
        else if (i % 3 === 1) m.plaster.tube([[x, 0.5, z - 0.16, 0.08], [x, 0.5, z - 0.08, 0.045], [x, 0.5, z + 0.1, 0.045], [x, 0.5, z + 0.18, 0.075]], 7, IVORY);
        else m.plaster.tube([[x - 0.07, 0.55, z, 0.11], [x + 0.07, 0.55, z, 0.11]], 9, [0.6, 0.48, 0.32]);
      }
    }
    if (s.look === 'containerRamp') {
      m.steel.poly([[hw, 0, -hd], [-hw, 0, -hd], [-hw, s.top, hd], [hw, s.top, hd]], [0.75, 0.76, 0.78]);
      [-1, 1].forEach((k) => {
        const side = [[k * hw, 0, hd], [k * hw, 0, -hd], [k * hw, s.top, hd]];
        m.steel.poly(k > 0 ? side : side.reverse(), [0.35, 0.36, 0.38]);
      });
      for (let z = -hd + 0.4; z < hd; z += 0.5) {
        const y = ((z + hd) / s.d) * s.top;
        m.steel.bar([-hw + 0.1, y, z], [hw - 0.1, y, z], 0.05, 0.03, 0.5);
      }
    }
    if (s.look === 'container') {
      const tint = s.top > 3 ? [0.62, 0.13, 0.04] : [0.03, 0.17, 0.4];
      m.paint.box(-hw + 0.06, 0.12, -hd + 0.06, hw - 0.06, s.top - 0.1, hd - 0.06, tint, { top: false, foot: 0.7 });
      m.steel.poly([[-hw, s.top, hd], [hw, s.top, hd], [hw, s.top, -hd], [-hw, s.top, -hd]], [0.62, 0.62, 0.6]);
      [[-hw, 0, -hd, hw, 0.16, hd], [-hw, s.top - 0.16, -hd, hw, s.top - 0.004, hd]].forEach((b) => m.paint.box(...b, tint.map((v) => v * 0.7), { top: false, bottom: true }));
      for (let z = -hd + 0.25; z < hd - 0.1; z += 0.3) [-hw, hw - 0.07].forEach((x) => m.paint.box(x, 0.16, z - 0.07, x + 0.07, s.top - 0.16, z + 0.07, tint, { top: false }));
      [[-hw, -hd], [hw - 0.16, -hd], [-hw, hd - 0.16], [hw - 0.16, hd - 0.16]].forEach(([x, z]) => m.paint.box(x, 0, z, x + 0.16, s.top - 0.004, z + 0.16, tint.map((v) => v * 0.7), { top: false }));
      m.paint.box(-hw, s.top - 0.08, -hd - 0.03, hw, s.top + 0.004, -hd + 0.15, ORANGE);
    }
    if (s.look === 'boat') {
      m.paint.box(-hw + 0.5, 0.1, -hd + 0.15, hw - 0.1, s.top - 0.1, hd - 0.15, [0.93, 0.93, 0.9], { foot: 0.7 });
      m.paint.box(-hw, 0.45, -hd, hw, s.top, hd, ORANGE);
      m.wood.poly([[-hw + 0.12, s.top + 0.004, hd - 0.12], [hw - 0.12, s.top + 0.004, hd - 0.12], [hw - 0.12, s.top + 0.004, -hd + 0.12], [-hw + 0.12, s.top + 0.004, -hd + 0.12]], 0.9);
      m.glow.poly([[-2, s.top + 0.01, 0.6], [2.2, s.top + 0.01, 0.6], [2.2, s.top + 0.01, -0.6], [-2, s.top + 0.01, -0.6]], [0.12, 0.85, 1.05]);
      place(m, s.x, 0, s.z + hd, 0);
      sign('SPRING QUEEN', 0.4, 0.28, 0.02, 2.4, 0.24, '#1c3a6c');
    }
  });
}

function dress(kit, world) {
  const { m, sign } = kit;
  furniture(kit, world);
  caves(kit, world);
  rainforest(kit, world);
  coast(kit, world);
  serpent(kit, world);

  // Bones.
  const bones = new Batch(1);
  bones.at(0, 0.5, -11.8, N);
  tusker(bones, 1.05);
  bones.at(37.8, 0.35, -22.6, S);
  tusker(bones, 0.8);
  bones.at(20.6, 0, -12, E);
  jaws(bones);
  const shell = world.solids.find((s) => s.look === 'shell');
  bones.at(shell.x, 0, shell.z, 0);
  glyptodont(bones, shell);
  piece(kit, bones, { roughness: 0.8 });
  place(m, 0, 0, 0, 0);
  [-14.2, -9.8].forEach((z) => m.dark.box(20.2, 0, z - 0.4, 21, 0.35, z + 0.4));
  // The fig root you can grind.
  const { a, b } = world.rails.find((r) => r.kind === 'root');
  m.wood.tube([[a[0] - 1.6, 2.6, a[2] - 0.6, 0.3], [a[0], a[1] - 0.24, a[2], 0.26], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2, 0.22], [b[0], b[1] - 0.18, b[2], 0.2], [b[0] + 1.3, -0.1, b[2] + 0.7, 0.14]], 9, 0.5);

  // Titles over the doors, with a line about what is inside.
  const title = (x, z, yaw, text, y, w = 6, tint = '#fff4dc', opts = HEAVY) => {
    place(m, x, 0, z, yaw);
    sign(text, 0, y, 0.03, w, 0.6, tint, opts);
  };
  const half = 0.31;
  title(14 - half, -12, W, 'FLORIDA FOSSILS', 4.75, 6, '#7a3a14');
  title(-14 + half, -12, E, 'WATER SHAPES FLORIDA', 4.75, 7.4, '#12507c');
  title(0, 4 - half, N, 'BUTTERFLY RAINFOREST', 4.75, 7.4, '#1d5a2c');
  title(28, 4 - half, N, 'SOUTH FLORIDA', 4.3, 5.4);
  title(28, 4 + half, S, 'FLORIDA FOSSILS', 4.3, 5.4, '#6a3414');
  title(-28, 4 - half, N, 'TITANOBOA', 4.3, 5);
  title(-28, 4 + half, S, 'WATER SHAPES FLORIDA', 4.3, 6);
  title(20 - half, 20, W, 'SOUTH FLORIDA', 4.3, 5, '#5a3a18');
  title(-20 + half, 20, E, 'TITANOBOA', 4.3, 4.6, '#24462c');
  title(-20 - half, 20, W, 'BUTTERFLY RAINFOREST', 4.3, 6);
  title(20 + half, 20, E, 'BUTTERFLY RAINFOREST', 4.3, 6, '#1d5a2c');
  // Text panels beside the exhibits.
  const panel = (x, z, yaw, w, h, y, back, lines) => {
    place(m, x, 0, z, yaw);
    frame(m, 0, y, w, h, 0.4);
    m.paint.box(-w / 2, y - h / 2, 0, w / 2, y + h / 2, 0.055, back);
    lines.forEach(([text, dy, size, opts]) => sign(text, 0, y + dy, 0.07, w - 0.3, size, '#fff6e2', opts || { font: '500 84px Georgia, serif' }));
  };
  panel(14 - half, -4, W, 4.6, 1.9, 2.4, [0.42, 0.18, 0.06], [['COLUMBIAN MAMMOTH', 0.55, 0.42, HEAVY], ['Pulled from the Aucilla River', 0, 0.3], ['about 16,000 years old', -0.45, 0.3]]);
  panel(-14 + half, -4, E, 4.6, 1.9, 2.4, BLUE, [['PLEASE DO NOT', 0.5, 0.42, HEAVY], ['touch, climb, or grind', 0, 0.3], ['the exhibits', -0.45, 0.3]]);
  panel(40 - half, -1, W, 5, 2.2, 3, [0.3, 0.15, 0.08], [['NO DINOSAURS HERE', 0.6, 0.45, HEAVY], ['Florida spent their whole reign', 0, 0.3], ['at the bottom of the sea.', -0.5, 0.3]]);
  panel(14 + half, -22, E, 5.4, 2.4, 3.2, [0.12, 0.2, 0.26], [['MEGALODON', 0.6, 0.5, HEAVY], ['Teeth as big as your hand.', 0, 0.3], ['Mind your head.', -0.5, 0.3]]);
  panel(-40 + half, 24, E, 6, 2.6, 3.4, [0.24, 0.32, 0.12], [['TITANOBOA', 0.75, 0.6, HEAVY], ['The largest snake ever found.', 0.05, 0.34], ['42 to 45 feet, about 60 million years ago', -0.6, 0.32]]);
  panel(40 - half, 27, W, 5.4, 2.2, 3, [0.45, 0.22, 0.07], [['THE CALUSA', 0.6, 0.5, HEAVY], ['built towns on hills of shell', 0, 0.3], ['along the southwest coast.', -0.5, 0.3]]);
  panel(-14 - half, -2, W, 5, 2.2, 3, [0.04, 0.24, 0.36], [['THE AQUIFER', 0.6, 0.5, HEAVY], ['Rain sinks through limestone', 0, 0.3], ['and comes back up as springs.', -0.5, 0.3]]);
  // A sea wall of light behind the spring.
  place(m, -40 + half, 0, -10, E);
  m.glow.box(-2.6, 0.9, 0, 2.6, 4.4, 0.05, [0.06, 0.42, 0.62]);
  for (let i = 0; i < 26; i += 1) {
    const [x, y] = [-2.4 + ((i * 1.37) % 4.8), 1.1 + ((i * 0.83) % 3)];
    m.glow.box(x, y, 0.05, x + 0.34, y + 0.1, 0.06, [0.3, 0.9, 1]);
    m.glow.poly([[x + 0.34, y + 0.05, 0.055], [x + 0.47, y - 0.02, 0.055], [x + 0.47, y + 0.12, 0.055]], [0.3, 0.9, 1]);
  }

  // --- Outside -----------------------------------------------------------------
  [[-27.2, -13, 26.2, 34.6], [0, -13, 28, 34.6], [27.2, -13, 26.2, 34.6], [-30.2, 19.1, 20.2, 30], [30.2, 19.1, 20.2, 30]].forEach(([x, z, w, d]) => flatRoof(m, {
    x, z, w, d,
  }, TOP + 0.3));
  // Taller glass lobby with a canopy, and the name across it.
  place(m, 0, 0, -30.3, N);
  m.stone.box(-14, TOP, -10, 14, 12.4, 0.5, [0.9, 0.86, 0.78], { bottom: true });
  m.stone.box(-14.3, 12.4, -10.3, 14.3, 12.9, 0.8, 1, { bottom: true });
  m.concrete.box(-10, 5.9, 0, 10, 6.4, 5, 0.95, { bottom: true });
  [-9, 9].forEach((x) => m.concrete.box(x - 0.3, 0, 4.2, x + 0.3, 5.9, 4.8, 0.85));
  flat(m.glass, -13, 6.6, 13, 9.2, 0.04, 1);
  for (let x = -13; x <= 13.01; x += 2.6) m.steel.box(x - 0.05, 6.5, 0, x + 0.05, 9.3, 0.14, 0.8);
  sign('FLORIDA MUSEUM', 0, 11.35, 0.53, 20, 1.3, '#2c3b44', HEAVY);
  sign('OF NATURAL HISTORY', 0, 10.15, 0.53, 14, 0.7, '#2c3b44', HEAVY);
  const mark = world.rails.find((r) => r.name === 'Museum Sign');
  place(m, -25, 0, mark.a[2] - 0.6, N);
  sign('FLORIDA MUSEUM OF NATURAL HISTORY', 0, 0.6, 0.12, 10.5, 0.55, '#f4ead2', HEAVY);
  // Long banners on the street front.
  [[-36, ORANGE, 'FOSSILS'], [-31, BLUE, 'SPRINGS'], [-26, [0.1, 0.36, 0.16], 'BUTTERFLIES'], [-19, ORANGE, 'SNAKES'], [27, BLUE, 'SHARKS'], [38, [0.1, 0.36, 0.16], 'EXPLORE']].forEach(([x, tint, word]) => {
    place(m, x, 0, -30.32, N);
    m.paint.box(-0.95, 3.9, 0, 0.95, 8.9, 0.08, tint, { bottom: true });
    sign(word, 0, 5, 0.1, 1.7, 0.36, '#fff4dc', HEAVY);
    m.paint.box(-0.7, 5.6, 0.08, 0.7, 8.4, 0.09, tint.map((v) => v * 1.7 + 0.04));
  });
  // The back door of the cave, and a sign at the enclosure.
  title(-40.31, -4, W, 'WATER SHAPES FLORIDA', 4.3, 5.6, '#f4ead2');
  title(13, 34.31, S, 'BUTTERFLY RAINFOREST', 4.1, 6.4, '#f4ead2');
  title(40.31, 18, E, 'SOUTH FLORIDA', 4.3, 5, '#f4ead2');
  title(-30, 34.31, S, 'TITANOBOA', 4.3, 5, '#f4ead2');

  perimeter(m, world, { rustic: true });
  backdrop(m, 0, [[-14, -88, 56, 20, 11, 'S'], [92, -30, 24, 50, 13, 'W'], [-92, -10, 24, 40, 10, 'E']], { flat: true });
}

export const museum = {
  id: 'museum',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-46, -42], [0, -44], [46, -42], [46, 0], [46, 43], [0, 40], [-46, 43], [-47, 0]], 0],
    ['scooter', [[52, 50], [0, 56], [-50, 52], [-54, 0], [-52, -50], [0, -54], [52, -52], [54, 0]], 0.3],
    ['board', [[-30, 42], [-10, 48], [12, 48], [30, 42], [12, 39], [-12, 40]], 0.5],
    ['board', [[-30, -39.5], [0, -38.5], [30, -39.5], [33, -46], [30, -50], [0, -50], [-30, -50], [-33, -46]], 0.1],
  ],
  people: {
    count: 32,
    spots: [
      [0, -46, 'talk'], [-20, -44, 'photo', 0, -30], [22, -41, 'phone'], [-6, -20, 'photo', 0, -12], [8, -3, 'talk'], [-9, -24, 'read'],
      [20, -23, 'photo', 27, -16], [30, -20, 'photo', 27, -12], [32, -2, 'photo', 27, -12], [-20, -9, 'photo', -28, -6], [-26, -19, 'photo', -28, -28],
      [24, 30, 'talk'], [23, 9, 'photo', 31, 12], [-30, 19, 'photo', -28, 26], [-9, 22, 'photo', 0, 28], [9, 9, 'photo', 0, 28], [0, 9, 'talk'],
      [0, 40, 'talk'], [-30, 42, 'phone'], [46, -20, 'phone'], [50, 20, 'talk'], [-46, -20, 'coffee'], [-46, 20, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  plants: (world, high) => thicket(world, high).filter((p, i) => p.z > -56 && (p.z > 50 || i % 2)),
  dress,
  landmarks: ['container', 'containerRamp', 'desk', 'case', 'plinth', 'crate', 'boat', 'bed', 'falls', 'mound', 'canoe', 'shell'],
  loading: 'Wiring up the mammoth',
  title: [0, 0, -44, Math.PI],
  treeline: [94, 94],
  mood: { sun: [-0.5, 0.68, -0.54] },
};
