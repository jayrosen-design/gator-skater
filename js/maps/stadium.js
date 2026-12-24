// The football stadium: a sunken field you can drop into from the plaza, the
// lower stands, the concourse under the upper deck, and the grounds outside.
import { MeshLambertMaterial } from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, place } from '../buildings.js';
import {
  backdrop, bronzeGator, perimeter, tent,
} from '../scenery.js';
import { crowdTexture, mulberry } from '../textures.js';
import {
  World, N, S, E, W,
} from '../world.js';

const G = 4; // street level above the field
const TUNNEL = -12;
const ORANGE = [0.5, 0.165, 0.075]; // once
const BLUE = [0.055, 0.092, 0.135]; // also once
const WHITE = [0.8, 0.76, 0.66];
const YELLOW = [1, 0.72, 0.03];
const BLOCK = '800 92px "Arial Black", "Archivo Black", Impact, sans-serif';
// Where the piers of the upper deck stand along each outer wall.
const PIERS = {
  side: [-45, -40, -27, -18, -8, 8, 18, 27, 40, 45],
  north: [-24, -18, -5, 1, 11, 20],
  south: [-17, -9, 9, 17, 27],
};

function build() {
  const world = new World('stadium', {
    x0: -64, x1: 64, z0: -71, z1: 71,
  });
  world.grade = G;
  world.turf = 9;
  world.isGrass = (x, z) => Math.abs(x) < 17.6 && Math.abs(z) < 35;

  // --- Terrain: street level all round a sunken bowl ----------------------
  world.terrain = [
    [-450, -450, 450, -75, G], [-450, 75, 450, 450, G], [-450, -75, -75, 75, G], [75, -75, 450, 75, G],
    [-32, -50, 32, 50, 0],
  ];
  const ground = (x0, z0, x1, z1) => {
    world.box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, G, { look: 'ground' });
    world.terrain.push([x0, z0, x1, z1, G]);
  };
  ground(-75, -75, -30, 75);
  ground(30, -75, 75, 75);
  ground(-30, 48, 30, 75);
  ground(-30, -75, TUNNEL - 4.8, -48);
  ground(TUNNEL + 4.8, -75, 30, -48);
  ground(TUNNEL - 4.8, -75, TUNNEL + 4.8, -62);

  // --- Lower stands, banked all the way round -----------------------------
  const stand = (x, z, w, yaw) => world.ramp(x, z, w, 10, 0, G, yaw, { look: 'bleachers' });
  stand(25, 0, 96, E);
  stand(-25, 0, 96, W);
  stand(0, 43, 60, S);
  stand(-23.4, -43, 13.2, N);
  stand(11.4, -43, 37.2, N);
  const down = (x, z, dx, dz) => world.rail(
    [x + dx * 29.7, G + 0.55, z + dz * 47.7],
    [x + dx * 20.8, 0.87, z + dz * 38.8],
    'rail',
    'Aisle Rail',
  );
  [-26, -9, 9, 26].forEach((z) => {
    down(0, z, 1, 0);
    down(0, z, -1, 0);
  });
  [-14, 14].forEach((x) => down(x, 0, 0, 1));
  [2, 18].forEach((x) => down(x, 0, 0, -1));

  // --- The tunnel ----------------------------------------------------------
  world.ramp(TUNNEL, -51, 8.4, 22, 0, G, N, { mat: 'concrete' });
  [-4.4, 4.4].forEach((k) => {
    world.box(TUNNEL + k, -47.65, 0.8, 19.3, G + 9, { look: 'tunnel' });
    world.ledge(TUNNEL + k, -59.65, 0.8, 4.7, G + 0.45, { mat: 'wall', name: 'Tunnel Ledge' });
  });
  world.room('tunnel', TUNNEL - 4.8, -57.3, TUNNEL + 4.8, -38, G + 4.2, { bare: true });

  // --- On the field --------------------------------------------------------
  world.pyramid(0, 0, 11, 9, 1.2, 3.4, { mat: 'wood' });
  world.rail([-2.6, 1.85, 0], [2.6, 1.85, 0], 'rail', 'Fifty Yard Rail');
  [[1, S], [-1, N]].forEach(([k, yaw]) => {
    world.ramp(0, 27.5 * k, 5.4, 4.4, 0, 1.8, yaw, { mat: 'wood' });
    world.box(0, 36.2 * k, 0.34, 0.34, 3, { look: 'none' });
    world.rail([-2.8, 3.1, 34.6 * k], [2.8, 3.1, 34.6 * k], 'beam', 'Crossbar');
    world.gaps.push({
      id: 'fieldgoal',
      name: 'It is good!',
      points: 1500,
      from: [-3.4, 3.4, k > 0 ? 24 : -31, k > 0 ? 31 : -24],
      minY: 0,
      to: [-9, 9, k > 0 ? 35.5 : -50, k > 0 ? 50 : -35.5],
      maxY: 6,
      over: 3.5,
    });
  });
  [-1, 1].forEach((k) => [-9, 9].forEach((z) => {
    world.ledge(18.9 * k, z, 0.55, 8, 0.5, { look: 'bench', railKind: 'bench', name: 'Team Bench' });
  }));
  [[8, 15], [10.4, 16], [12.8, 17], [-8, -15], [-10.4, -16], [-12.8, -17]].forEach(([x, z]) => {
    world.box(x, z, 0.62, 0.62, 1.7, { look: 'dummy' });
  });

  // --- Concourse under the upper deck --------------------------------------
  const shell = {
    base: G,
    top: G + 18,
  };
  const outside = { mat: 'brick', to: 5.4 };
  const inside = {
    mat: 'plaster', to: 13, tint: 0.62, dado: { mat: 'plaster', h: 1.5, tint: [0.06, 0.1, 0.14] },
  };
  [-1, 1].forEach((k) => world.wall('z', 42.3 * k, -57.6, 57.6, {
    ...shell, doors: [[-34, 7, 4.2], [0, 9, 4.2], [34, 7, 4.2]], skins: k > 0 ? [inside, outside] : [outside, inside],
  }));
  world.wall('x', 57.3, -42, 42, {
    ...shell, doors: [[-22, 7, 4.2], [0, 9, 4.2], [22, 7, 4.2]], skins: [inside, outside],
  });
  world.wall('x', -57.3, -42, TUNNEL - 4.8, { ...shell, doors: [[-28, 7, 4.2]], skins: [outside, inside] });
  world.wall('x', -57.3, TUNNEL + 4.8, 42, { ...shell, doors: [[6, 8, 4.2], [26, 7, 4.2]], skins: [outside, inside] });
  PIERS.side.forEach((z) => [-1, 1].forEach((k) => world.box(43 * k, z, 0.9, 0.8, G + 14, { look: 'none' })));
  PIERS.north.forEach((x) => world.box(x, -58, 0.8, 0.9, G + 14, { look: 'none' }));
  PIERS.south.forEach((x) => world.box(x, 58, 0.8, 0.9, G + 14, { look: 'none' }));
  [[30, -57, 42, 57], [-42, -57, -30, 57], [-30, 48, 30, 57], [-30, -57, 30, -48]].forEach((r) => {
    world.room('concourse', ...r, G + 4.4, { bare: true });
  });
  [[1, 17], [-1, -17], [1, -17], [-1, 17]].forEach(([k, z]) => {
    world.ledge(39.9 * k, z, 1.6, 12, G + 1.05, { look: 'counter', name: 'Concession Counter' });
  });
  [-1, 1].forEach((k) => [-44, 44].forEach((z) => {
    world.ledge(35 * k, z, 0.7, 7, G + 0.5, { look: 'bench', railKind: 'bench', name: 'Concourse Bench' });
  }));
  world.rail([32, G + 0.62, -7], [32, G + 0.62, 7], 'rail', 'Concourse Rail');
  world.rail([-32, G + 0.62, -7], [-32, G + 0.62, 7], 'rail', 'Concourse Rail');

  // --- North plaza and the bronze gator ------------------------------------
  world.ledge(8, -64.6, 7, 3.4, G + 0.75, { mat: 'granite', name: 'Statue Ledge' });
  world.box(8, -64.6, 4.6, 1.3, G + 2, { look: 'none' });
  [-34, 30].forEach((x) => world.ledge(x, -64.6, 12, 2.4, G + 0.6, { mat: 'planter', name: 'Plaza Planter' }));

  // --- East side: a long brick walk with a quarter pipe at each end --------
  [-1, 1].forEach((k) => {
    world.quarter(53.4 * k, -66.4, 17, 3, N, { base: G, name: 'North Coping' });
    world.quarter(53.4 * k, 66.4, 17, 3, S, { base: G, name: 'South Coping' });
  });
  world.pyramid(53.4, 0, 11, 11, G + 1.2, 3.5, { base: G, mat: 'concrete' });
  [-24, 24].forEach((z) => world.ledge(56, z, 2.4, 13, G + 0.6, { mat: 'planter', name: 'Gator Walk Planter' }));
  world.rail([50, G + 0.62, -46], [50, G + 0.62, -34], 'rail', 'Ticket Rail');
  world.rail([50, G + 0.62, 34], [50, G + 0.62, 46], 'rail', 'Ticket Rail');

  // --- West side: tailgating -----------------------------------------------
  world.ramp(-54, 8.3, 2.2, 2.6, G, G + 1, N, { mat: 'wood' });
  world.ledge(-54, 5.2, 2.1, 3.6, G + 1, { look: 'truck', name: 'Tailgate' });
  world.box(-54, 2.5, 2.1, 1.8, G + 1.95, { look: 'truck' });
  world.box(-54, 0.8, 2.1, 1.6, G + 1.2, { look: 'truck' });
  world.gaps.push({
    id: 'tailgate', name: 'Over the cab', points: 600, from: [-56, -52, 3, 10], minY: G, to: [-57, -51, -12, 0.2], maxY: G + 1.5, over: G + 2,
  });
  [[-51, -24], [-57, -36], [-51, 28], [-51, 44]].forEach(([x, z]) => {
    world.ledge(x, z, 1, 4.4, G + 0.75, { look: 'table', railKind: 'ledge', name: 'Tailgate Table' });
  });

  world.climb('TV tower gap', -62, 28.6, S, 4, { base: G });

  // --- South street ---------------------------------------------------------
  world.ramp(-12, 64.4, 4, 3.2, G, G + 1.15, E, { mat: 'wood' });
  world.ramp(-3, 64.4, 4, 3.2, G, G + 1.15, W, { mat: 'wood' });
  world.ledge(-7.5, 64.4, 1.1, 3, G + 0.75, { look: 'table', name: 'Cooler Table' });
  world.gaps.push({
    id: 'cooler', name: 'Cooler gap', points: 400, from: [-14.5, -10, 62, 67], minY: G + 0.6, to: [-6, 4, 62, 67], maxY: G + 1.6,
  }, {
    id: 'cooler', name: 'Cooler gap', points: 400, from: [-5, -0.5, 62, 67], minY: G + 0.6, to: [-19, -9, 62, 67], maxY: G + 1.6,
  });
  world.ledge(20, 64.6, 14, 1, G + 0.55, { mat: 'wall', name: 'Street Ledge' });

  const palm = (x, z, i) => {
    world.props.push({
      kind: 'palm', x, z, y: G, s: 1.05 + (i % 4) * 0.08, yaw: i * 1.9,
    });
    world.box(x, z, 0.5, 0.5, G + 5, { look: 'none' });
  };
  [[61.5, -50], [61.5, -30], [61.5, -10], [61.5, 10], [61.5, 30], [61.5, 50], [46, -54], [46, 54], [-46, -54], [-46, 54],
    [-20, -69], [-2, -69], [18, -69], [42, 69], [30, 69], [-30, 69], [-42, 69]].forEach(([x, z], i) => palm(x, z, i));
  [[48, -18], [48, 18], [-47, -18], [-47, 18], [22, -62], [-24, -62]].forEach(([x, z], i) => {
    world.props.push({
      kind: 'lamp', x, z, y: G, tone: i % 2,
    });
    world.box(x, z, 0.3, 0.3, G + 4, { look: 'none' });
  });
  return world;
}

function mask({
  rect, GRASS, BRICK, CONC,
}) {
  rect(-75, -75, 75, 75, GRASS);
  rect(-64.6, -71.6, 64.6, 71.6, BRICK);
  for (let z = -68; z <= 68; z += 8.5) rect(-64.6, z - 0.3, 64.6, z + 0.3, CONC);
  [-60, -47, 47, 60].forEach((x) => rect(x - 0.3, -71.6, x + 0.3, 71.6, CONC));
  rect(-42, -57, 42, 57, CONC);
  rect(-64.6, 60, 64.6, 71.6, CONC);
  rect(-64.6, -50, -47, 56, CONC);
  rect(-20, -38, 20, 38, CONC);
  rect(-18, -35.4, 18, 35.4, GRASS);
}

function paint({
  g, rect, line, disc, text, X, L,
}) {
  const white = 'rgba(226,219,200,0.86)';
  const yard = 68 / 120;
  // Mown bands, end zones, then every line on the field.
  for (let i = 0; i < 24; i += 1) {
    rect(-17, -34 + i * 5 * yard, 17, -34 + (i + 1) * 5 * yard, i % 2 ? 'rgba(20,60,14,0.42)' : 'rgba(70,122,38,0.34)');
  }
  rect(-17, -34, 17, -34 + 10 * yard, 'rgba(38,54,88,0.8)');
  rect(-17, 34 - 10 * yard, 17, 34, 'rgba(38,54,88,0.8)');
  // Years of wheels and cleats have rubbed the paint off the grass.
  const rand = mulberry(17);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 260; i += 1) {
    const x = X(-17 + rand() * 34);
    const z = L((0.2 + rand() * 5.3) * (rand() < 0.5 ? 1 : -1));
    const r = L(0.12 + rand() ** 3 * 1.5);
    g.save();
    g.translate(x, X(z < 0 ? 34 : -34) + z);
    g.rotate(rand() * 3);
    g.scale(1, 0.35 + rand() * 0.6);
    const soft = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r);
    soft.addColorStop(0, `rgba(0,0,0,${0.35 + rand() * 0.5})`);
    soft.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = soft;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }
  g.globalCompositeOperation = 'source-over';
  text('FLORIDA', 0, -34 + 5.3 * yard, 4.5, Math.PI, '#c76a48', "'Rubik Distressed', Impact, sans-serif");
  text('GATORS', 0, 34 - 5.3 * yard, 4.5, 0, '#c76a48', "'Rubik Distressed', Impact, sans-serif");
  g.strokeStyle = white;
  g.lineWidth = L(0.9);
  g.strokeRect(X(-17.45), X(-34.45), L(34.9), L(68.9));
  for (let y = 10; y <= 110; y += 5) {
    const z = -34 + y * yard;
    line([[-17, z], [17, z]], y % 10 ? 0.11 : 0.16, white);
    if (y % 10 === 0 && y > 10 && y < 110) {
      const n = String(y <= 60 ? y - 10 : 110 - y);
      [[-11.4, Math.PI / 2], [11.4, -Math.PI / 2]].forEach(([x, yaw]) => text(n.split('').join(' '), x, z, 1.75, yaw, white, 'Rockwell, Georgia, serif'));
    }
  }
  for (let y = 11; y < 110; y += 1) {
    const z = -34 + y * yard;
    [-16.6, -4.2, 4.2, 16.6].forEach((x) => line([[x - 0.3, z], [x + 0.3, z]], 0.09, white));
  }
  // Concourse floor and the tailgating lot.
  ['rgba(150,74,46,0.8)', 'rgba(38,54,88,0.8)'].forEach((c, i) => {
    g.strokeStyle = c;
    g.lineWidth = L(0.45);
    const k = 33.6 + i * 0.6;
    const d = 51 + i * 0.6;
    g.strokeRect(X(-k), X(-d), L(k * 2), L(d * 2));
  });
  rect(-64.6, -50, -47, 56, 'rgba(46,48,50,0.86)');
  for (let z = -46; z < 56; z += 3.4) {
    if (Math.abs(z) > 3) line([[-64, z], [-59.4, z]], 0.12, white);
  }
  rect(-64.6, 60, 64.6, 71.6, 'rgba(46,48,50,0.86)');
  for (let x = -62; x < 62; x += 6) line([[x, 69.2], [x + 3, 69.2]], 0.14, 'rgba(188,150,72,0.85)');
  disc(8, -64.6, 5.4, 'rgba(10,36,150,0.5)');
}

// Rows of aluminium benches over a sloping stand, with a band each of orange
// and blue.
function bleachers(m, s) {
  const rows = 20;
  const run = s.d / rows;
  const rise = (s.top - s.base) / rows;
  place(m, s.x, 0, s.z, s.yaw);
  const hw = s.w / 2;
  for (let i = 0; i < rows; i += 1) {
    const y = s.base + rise * (i + 0.35);
    const z = -s.d / 2 + run * i;
    const band = [5, 6].includes(i) ? ORANGE : BLUE;
    const [bench, tint] = [5, 6, 13, 14].includes(i) ? ['paint', band] : ['steel', 0.95];
    m.concrete.poly([[hw, y - rise, z], [-hw, y - rise, z], [-hw, y, z], [hw, y, z]], 0.55);
    m.concrete.poly([[-hw, y, z + run], [hw, y, z + run], [hw, y, z + run * 0.45], [-hw, y, z + run * 0.45]], 0.8);
    m[bench].poly([[-hw, y + 0.03, z + run * 0.45], [hw, y + 0.03, z + run * 0.45], [hw, y + 0.03, z], [-hw, y + 0.03, z]], tint);
    m[bench].poly([[-hw, y - 0.06, z + run * 0.45], [hw, y - 0.06, z + run * 0.45], [hw, y + 0.03, z + run * 0.45], [-hw, y + 0.03, z + run * 0.45]], tint);
  }
}

// The raked upper deck on one side: `front` and `back` are [distance, height].
function upperDeck(m, crowd, yaw, half, front, back, piers, wall) {
  place(m, 0, 0, 0, yaw);
  crowd.at(0, 0, 0, yaw);
  const [z0, y0] = front;
  const [z1, y1] = back;
  const len = Math.hypot(z1 - z0, y1 - y0);
  crowd.poly(
    [[half, y0, z0], [-half, y0, z0], [-half, y1, z1], [half, y1, z1]],
    1,
    [[half / 9, 0], [-half / 9, 0], [-half / 9, len / 7], [half / 9, len / 7]],
  );
  // Underside, front fascia, back parapet and the two ends.
  m.concrete.poly([[-half, y0 - 0.9, z0], [half, y0 - 0.9, z0], [half, y1 - 0.9, z1], [-half, y1 - 0.9, z1]], 0.5);
  m.paint.poly([[half, y0 - 0.9, z0], [-half, y0 - 0.9, z0], [-half, y0 + 0.8, z0], [half, y0 + 0.8, z0]], BLUE);
  m.paint.box(-half, y0 + 0.62, z0 - 0.05, half, y0 + 0.8, z0 + 0.12, ORANGE);
  m.concrete.box(-half, y1 - 0.9, z1, half, y1 + 1.5, z1 + 0.35, 0.9, { bottom: true });
  [half, -half].forEach((x) => {
    const side = [[x, y0 - 0.9, z0], [x, y1 - 0.9, z1], [x, y1 + 0.3, z1], [x, y0 + 0.5, z0]];
    m.concrete.poly(x > 0 ? side.reverse() : side, 0.8);
  });
  // Raker beams and columns.
  const slope = (y1 - y0) / (z1 - z0);
  piers.forEach((x) => {
    m.concrete.bar([x, y0 - 1.1, z0 + 0.4], [x, y1 - 1.3, z1 - 0.2], 0.5, 0.9, 0.66);
    m.concrete.box(x - 0.4, G, wall, x + 0.4, y0 + (wall - z0) * slope - 0.9, wall + 0.8, 0.85);
  });
  // Aisles.
  for (let x = -half + 8; x < half; x += 14) {
    m.concrete.bar([x, y0 + 0.02, z0], [x, y1 + 0.02, z1], 1.1, 0.08, 0.72);
  }
}

// Two decks of ramps and landings behind a frame of pale concrete, some bays
// filled with brick and the rest open. `place` the foot of the wall first.
function frame(m, width) {
  const PALE = [1.08, 1.02, 0.9];
  const half = width / 2;
  const n = Math.round(width / 8.5);
  const bay = width / n;
  const y0 = G + 5.4;
  const tall = 4.3;
  for (let r = 0; r < 2; r += 1) {
    const lo = y0 + r * tall;
    m.concrete.box(-half - 0.4, lo - 0.1, 0, half + 0.4, lo + 0.55, 0.95, PALE, { bottom: true });
    for (let i = 0; i < n; i += 1) {
      const a = -half + i * bay;
      if ((i * 5 + r * 3 + n) % 4 === 0) {
        flat(m.brick, a, lo, a + bay, lo + tall, 0.35);
      } else {
        // Shade inside, a strip light, and somebody's ramp going up.
        flat(m.dark, a, lo, a + bay, lo + tall, 0.02, 1.5);
        m.concrete.poly([[a, lo + 0.5, 0.06], [a + bay, lo + 2.15, 0.06], [a + bay, lo + 2.6, 0.06], [a, lo + 0.95, 0.06]], 0.34);
        m.glow.box(a + bay * 0.3, lo + tall - 0.3, 0.05, a + bay * 0.55, lo + tall - 0.22, 0.12, [1.1, 1.05, 0.9], { bottom: true });
        m.concrete.box(a, lo + 0.5, 0.6, a + bay, lo + 1.25, 0.78, PALE.map((c) => c * 0.94));
        m.steel.bar([a, lo + 1.55, 0.7], [a + bay, lo + 1.55, 0.7], 0.06, 0.06);
      }
    }
  }
  const top = y0 + 2 * tall;
  m.concrete.box(-half - 0.4, top - 0.1, 0, half + 0.4, top + 0.9, 1.05, PALE, { bottom: true });
  for (let i = 0; i <= n; i += 1) m.concrete.box(-half + i * bay - 0.4, y0, 0, -half + i * bay + 0.4, top, 0.9, PALE);
}

// The press box: a long pale building standing on the back of the west deck.
function pressBox(m) {
  const PALE = [1.12, 1.06, 0.93];
  place(m, -44, 0, 0, E);
  const [y0, y1] = [G + 15.4, G + 28];
  m.concrete.box(-29, y0, -3.6, 29, y1, 2.4, PALE, { bottom: true });
  m.concrete.box(-30, y1, -4.4, 30, y1 + 0.6, 4.2, PALE, { bottom: true });
  [[y0 + 1, 2.6], [y0 + 4.9, 2.4], [y0 + 8.6, 2.8]].forEach(([y, h], r) => {
    flat(m.glass, -28, y, 28, y + h, 2.44, 0.85);
    m.concrete.box(-29, y - 0.35, 2.4, 29, y, 3.3 - r * 0.2, PALE, { bottom: true });
    for (let x = -28; x <= 28; x += 3.5) m.concrete.box(x - 0.16, y, 2.4, x + 0.16, y + h, 2.62, PALE);
  });
  // The street side: brick stair towers and a few high windows.
  place(m, -47.6, 0, 0, W);
  [-29, -8, 13].forEach((x) => m.brick.box(x, y0 - 2, 0, x + 6, y1 + 1.4, 1.2, 1, { bottom: true }));
  [-20, 1, 22].forEach((x) => [2, 6, 10].forEach((y) => flat(m.glass, x - 0.8, y0 + y - 1, x + 4.6, y0 + y + 1, 0.04, 0.9)));
}

function goalpost(m, k) {
  place(m, 0, 0, 0, k > 0 ? 0 : Math.PI);
  m.paint.tube([[0, 0, 36.2, 0.32], [0, 1.9, 36.2, 0.32]], 10, BLUE);
  m.paint.tube([[0, 1.9, 36.2, 0.1], [0, 2.6, 36.1, 0.1], [0, 3, 35.6, 0.1], [0, 3.03, 34.6, 0.1]], 8, YELLOW, { cap: false });
  m.paint.tube([[-2.8, 3.03, 34.6, 0.085], [2.8, 3.03, 34.6, 0.085]], 8, YELLOW);
  [-2.8, 2.8].forEach((x) => {
    m.paint.tube([[x, 3, 34.6, 0.075], [x, 10.5, 34.6, 0.06]], 8, YELLOW);
    m.paint.box(x - 0.01, 9.7, 34.62, x + 0.5, 9.8, 34.64, ORANGE);
  });
}

function truck(m) {
  place(m, -54, G, 0, 0);
  const red = [0.62, 0.05, 0.03];
  m.paint.box(-1.02, 0.42, 0, 1.02, 1.2, 1.6, red, { bottom: true }); // bonnet
  m.paint.box(-1.02, 0.42, 1.6, 1.02, 1.2, 3.4, red);
  m.glass.box(-0.92, 1.2, 1.75, 0.92, 1.88, 3.3, 0.7);
  m.paint.box(-0.94, 1.86, 1.72, 0.94, 1.95, 3.34, red);
  m.paint.box(-1.02, 0.42, 3.4, 1.02, 0.98, 7, red, { bottom: true });
  m.dark.box(-0.86, 0.96, 3.5, 0.86, 1, 6.95);
  m.steel.box(-1.04, 0.38, -0.12, 1.04, 0.62, 0.02);
  [-0.72, 0.72].forEach((x) => m.glow.box(x - 0.16, 0.8, -0.03, x + 0.16, 0.98, 0.02, [1.2, 1.15, 0.95]));
  [[-1, 0.95], [1, 0.95], [-1, 5.6], [1, 5.6]].forEach(([k, z]) => {
    m.dark.tube([[k * 0.78, 0.4, z, 0.4], [k * 1.06, 0.4, z, 0.4]], 14, 0.8);
    m.steel.tube([[k * 1.05, 0.4, z, 0.2], [k * 1.08, 0.4, z, 0.2]], 10);
  });
}

function concession(m, sign, s, title) {
  const k = Math.sign(s.x);
  place(m, s.x, G, s.z, k > 0 ? -Math.PI / 2 : Math.PI / 2);
  const w = s.d / 2;
  m.paint.box(-w, 0, -0.8, w, 0.95, 0.8, BLUE, { top: false });
  m.steel.box(-w - 0.05, 0.95, -0.85, w + 0.05, 1.05, 0.85, 0.9, { bottom: true });
  m.paint.box(-w, 0.35, 0.8, w, 0.5, 0.815, ORANGE);
  // Awning and lit menu boards on the wall behind.
  for (let i = 0; i < 12; i += 1) {
    const a = -w + (i * s.d) / 12;
    const b = a + s.d / 12;
    m.plaster.poly([[a, 2.75, 0.9], [b, 2.75, 0.9], [b, 3.3, -1.9], [a, 3.3, -1.9]], i % 2 ? ORANGE : WHITE);
    m.plaster.poly([[a, 2.5, 0.9], [b, 2.5, 0.9], [b, 2.75, 0.9], [a, 2.75, 0.9]], i % 2 ? ORANGE : WHITE);
  }
  sign(title, 0, 3.72, -1.85, 9, 0.62, '#fff4dc', { lit: false });
  [-3.6, 0, 3.6].forEach((x) => m.glow.box(x - 1.4, 1.5, -1.95, x + 1.4, 2.4, -1.9, [0.9, 0.8, 0.55]));
  [-4.4, -4, -3.6].forEach((x) => m.paint.tube([[x, 1.05, -0.3, 0.09], [x, 1.32, -0.3, 0.12]], 10, WHITE));
}

function dress(kit, world) {
  const { m, sign } = kit;
  world.solids.forEach((s) => {
    if (s.look === 'bleachers') bleachers(m, s);
    if (s.look === 'counter') concession(m, sign, s, s.z > 0 ? 'BOILED PEANUTS' : 'COLD LEMONADE');
    if (s.look === 'tunnel') {
      place(m, s.x, 0, s.z, 0);
      const inner = s.x < TUNNEL ? 1 : -1;
      m.brick.box(-0.4, 0, -9.65, 0.4, G + 4.6, 9.65);
      const x = inner * 0.41;
      const band = (y0, y1, tint) => {
        const p = [[x, y0, inner * 9.65], [x, y0, -inner * 9.65], [x, y1, -inner * 9.65], [x, y1, inner * 9.65]];
        m.paint.poly(p, tint);
      };
      band(0, G + 4.6, BLUE);
      place(m, s.x + inner * 0.02, 0, s.z, 0);
      band(5.6, 6, ORANGE);
    }
    if (s.look === 'dummy') {
      place(m, s.x, 0, s.z, 0);
      m.paint.tube([[0, 0.02, 0, 0.36], [0, 0.12, 0, 0.36]], 12, [0.05, 0.05, 0.05]);
      m.paint.tube([[0, 0.12, 0, 0.28], [0, 1.45, 0, 0.28], [0, 1.65, 0, 0.2], [0, 1.7, 0, 0.05]], 14, s.x > 0 ? BLUE : ORANGE);
      m.paint.tube([[0, 0.7, 0, 0.29], [0, 0.95, 0, 0.29]], 14, WHITE);
    }
    if (s.look === 'table') {
      place(m, s.x, G, s.z, 0);
      const { w, d } = s;
      m.plaster.box(-w / 2, 0.7, -d / 2, w / 2, 0.75, d / 2, WHITE, { bottom: true });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => m.steel.bar([i * (w / 2 - 0.1), 0, j * (d / 2 - 0.3)], [i * (w / 2 - 0.1), 0.7, j * (d / 2 - 0.3)], 0.04, 0.04));
      // An orange cooler: sports drinks were invented here, after all.
      const z = d / 2 - 0.5;
      m.paint.tube([[0, 0.75, z, 0.2], [0, 1.2, z, 0.22]], 14, ORANGE);
      m.paint.tube([[0, 1.2, z, 0.23], [0, 1.27, z, 0.2]], 14, WHITE);
    }
  });

  // Tunnel ceiling and the words on the way out.
  place(m, TUNNEL, 0, 0, 0);
  m.concrete.poly([[-4.1, G + 4.5, -57.6], [4.1, G + 4.5, -57.6], [4.1, G + 4.5, -38], [-4.1, G + 4.5, -38]], 0.5);
  for (let z = -55; z < -39; z += 4) m.glow.box(-1.4, G + 4.4, z - 0.12, 1.4, G + 4.5, z + 0.12, [2.4, 2.2, 1.9], { bottom: true });
  place(m, TUNNEL, 0, -57.6, Math.PI);
  m.brick.box(-4.8, G + 4.2, 0, 4.8, G + 6.4, 0.5, 1, { bottom: true });
  sign('ONLY GATORS GET OUT ALIVE', 0, G + 5.3, 0.53, 8.6, 0.7, '#fff4dc');
  place(m, TUNNEL, 0, -38, 0);
  m.paint.box(-4.8, G + 4.2, 0, 4.8, G + 6.2, 0.3, BLUE, { bottom: true });
  sign('GO GATORS', 0, G + 5.2, 0.33, 8, 1.1, '#c76a48');

  // Upper decks with a full house.
  const crowd = new Batch(1);
  upperDeck(m, crowd, E, 47, [31, G + 5.2], [45, G + 15.6], PIERS.side, 42.6);
  upperDeck(m, crowd, W, 47, [31, G + 5.2], [45, G + 15.6], PIERS.side, 42.6);
  upperDeck(m, crowd, S, 28, [49, G + 5.2], [60, G + 14.4], PIERS.south, 57.6);
  upperDeck(m, crowd, N, 28, [49, G + 5.2], [60, G + 14.4], PIERS.north.map((x) => -x), 57.6);
  kit.add(crowd.mesh(new MeshLambertMaterial({ map: kit.own(crowdTexture()) })));
  // Fascia lettering.
  [[Math.PI / 2, 31, 'THE SWAMP'], [-Math.PI / 2, 31, 'THE SWAMP'], [0, 49, 'GATOR COUNTRY']].forEach(([yaw, out, words]) => {
    place(m, Math.sin(yaw) * out, 0, Math.cos(yaw) * out, yaw + Math.PI);
    [-24, 0, 24].forEach((x) => {
      if (out === 31 || x === 0) sign(words, x, G + 5.1, 0.06, 14, 1.05, '#fff4dc', { font: BLOCK });
    });
  });

  // Outer walls above the gates.
  [[0, 57.6, 0, 85.2], [0, -57.6, Math.PI, 85.2], [42.6, 0, E, 115.2], [-42.6, 0, W, 115.2]].forEach(([x, z, yaw, width]) => {
    place(m, x, 0, z, yaw);
    frame(m, width);
  });
  pressBox(m);
  [[0, 57.6, 0, 'THE SWAMP'], [42.6, 0, Math.PI / 2, 'GATE 7'], [-42.6, 0, -Math.PI / 2, 'GATE 2']].forEach(([x, z, yaw, words]) => {
    place(m, x, 0, z, yaw);
    m.paint.box(-6, G + 4.6, 0, 6, G + 6.6, 1.1, BLUE, { bottom: true });
    sign(words, 0, G + 5.6, 1.13, 10, 1.2, '#fff4dc');
  });
  place(m, 8, 0, -57.6, Math.PI);
  m.paint.box(-13, G + 4.7, 0, 13, G + 7, 1.2, BLUE, { bottom: true });
  sign('BEN HILL GRIFFIN STADIUM', 0, G + 5.85, 1.23, 24, 1.2, '#fff4dc', { font: BLOCK });

  // Video board over the north deck, and light towers in the corners.
  place(m, 0, 0, -61, 0);
  m.dark.box(-15, G + 17, -1, 15, G + 27, 0, 1, { bottom: true });
  [-11, 11].forEach((x) => m.steel.box(x - 0.4, G + 11, -0.2, x + 0.4, G + 17, 0.6, 0.7));
  m.plaster.box(-15.3, G + 16.6, -1.3, 15.3, G + 27.4, -1, [0.9, 0.88, 0.82], { bottom: true });
  for (let x = -14; x <= 14; x += 4) m.steel.bar([x, G + 15, -1.6], [x, G + 27, -1.4], 0.16, 0.16, 0.7);
  m.glow.box(-14.4, G + 17.6, 0, 14.4, G + 26.4, 0.02, [0.035, 0.05, 0.07]);
  m.glow.box(-14.4, G + 17.6, 0.02, 14.4, G + 18.6, 0.04, [1.1, 0.3, 0.05]);
  sign('THIS IS', 0, G + 24.6, 0.06, 16, 1.7, '#fff4dc', { lit: false, font: BLOCK });
  sign('THE SWAMP', 0, G + 21.4, 0.06, 26, 3.2, '#d5876a', { lit: false, font: BLOCK });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    place(m, 38 * i, G, 53 * j, Math.atan2(-i, -j));
    m.steel.tube([[0, 0, 0, 0.35], [0, 26, 0, 0.2]], 8, 0.8);
    m.dark.box(-3, 24, -0.2, 3, 28, 0.2);
    for (let c = -2; c <= 2; c += 1) for (let r = 0; r < 3; r += 1) m.glow.box(c * 1.1 - 0.4, 24.4 + r * 1.2, 0.2, c * 1.1 + 0.4, 25.2 + r * 1.2, 0.3, [2, 1.95, 1.8]);
  });

  goalpost(m, 1);
  goalpost(m, -1);
  truck(m);
  bronzeGator(kit, 8, G + 0.95, -64.6, -Math.PI / 2, 3);
  place(m, 8, G, -66.3, Math.PI);
  sign('BULL GATOR', 0, 0.4, 0.05, 1.8, 0.34, '#f2dfb0', { plate: '#2a1c0c' });
  [[-57, -24, ORANGE], [-51, -36, BLUE], [-57, 28, BLUE], [-51, 40, ORANGE], [-57, 16, ORANGE]].forEach(([x, z, c], i) => tent(m, x, G, z, i * 0.2 - 0.3, c));
  perimeter(m, world);
  backdrop(m, G, [[-20, -104, 60, 20, 15, 'S'], [48, -108, 50, 22, 12, 'S'], [104, -20, 26, 50, 16, 'W'], [106, 48, 26, 40, 13, 'W'],
    [-108, 20, 28, 60, 14, 'E'], [0, 106, 70, 22, 13, 'N'], [-70, 108, 40, 24, 17, 'N']]);
}

export const stadium = {
  id: 'stadium',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['bike', [[-58, -62], [-20, -65.5], [52, -62], [61, -24], [61, 24], [52, 60], [0, 60], [-50, 60], [-60, 20], [-60, -24]], 0],
    ['scooter', [[54, -60], [0, -65], [-54, -60], [-55, -20], [-55, 22], [-48, 57], [20, 63], [54, 56], [61, 0]], 0.4],
    ['bike', [[50, 62], [-6, 57], [-52, 56], [-56, 0], [-54, -64], [20, -67], [60, -58], [62, 0]], 0.7],
    ['board', [[-52, -60], [-30, -66], [20, -63], [50, -58], [59, 0], [50, 54], [-50, 54], [-53, 0]], 0.2],
  ],
  people: {
    count: 36,
    spots: [
      [1, -61.5, 'photo', 8, -64.6], [20, -67, 'talk'], [-24, -67, 'phone'], [48, -40, 'talk'], [48, -10, 'phone'],
      [48, 26, 'talk'], [60, 0, 'phone'], [37.4, 17, 'coffee', 40, 17], [37.4, -17, 'coffee', 40, -17], [-37.4, 17, 'coffee', -40, 17],
      [-37.4, -17, 'coffee', -40, -17], [-50, -8, 'talk'], [-49, -24, 'talk'], [-54.6, -36, 'coffee'], [-49, 28, 'talk'],
      [-49, 44, 'talk'], [0, 62, 'phone'], [-20, 62, 'talk'], [28, 62, 'phone'], [0, 52, 'talk'], [0, -53, 'phone'],
      [-16, -3, 'talk'], [16, 3, 'photo', 0, 0], [9, -22, 'phone'],
    ],
  },
  build,
  mask,
  paint,
  dress,
  landmarks: ['bleachers', 'tunnel', 'dummy', 'counter', 'truck', 'table'],
  loading: 'Chalking the yard lines',
  title: [-12, G, -66, 0],
  treeline: [94, 100],
  litter: 0.35,
};
