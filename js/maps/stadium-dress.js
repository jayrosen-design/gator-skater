// What the stadium looks like: paint on the ground, the bowl, its gates, and
// the furniture of match day.
import { MeshLambertMaterial } from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, place } from '../buildings.js';
import {
  backdrop, bronzeGator, perimeter, tent,
} from '../scenery.js';
import { crowdTexture, mulberry } from '../textures.js';
import {
  E, N, S, W,
} from '../world.js';
import {
  BLOCK, HAND, Sheet, lines,
} from './sheet.js';

export const G = 4; // street level above the field
export const TUNNEL = -12;
const ORANGE = [0.5, 0.165, 0.075]; // once
const BLUE = [0.055, 0.092, 0.135]; // also once
const WHITE = [0.8, 0.76, 0.66];
const YELLOW = [1, 0.72, 0.03];
const BONE = [0.66, 0.6, 0.48];
const PINK = [0.5, 0.11, 0.16];
const MUSTARD = [0.56, 0.34, 0.07];
const HIDE = [0.1, 0.15, 0.055];
const LETTERS = '800 92px "Arial Black", "Archivo Black", Impact, sans-serif';

// Every gate has a colour of its own: the paint, and the same on the ground.
const RUST = [ORANGE, '172,88,58'];
const TEAL = [[0.06, 0.19, 0.2], '74,122,126'];
const MOSS = [[0.17, 0.22, 0.08], '112,124,74'];
const GOLD = [MUSTARD, '201,156,64'];
const ROSE = [PINK, '196,86,109'];
const SLATE = [[0.1, 0.13, 0.22], '88,98,130'];
const CHALK = [BONE, '222,208,180'];
// Clockwise from the south-west, as you would walk round looking for yours.
export const GATES = [
  ['1', -42.3, 34, W, 7, MOSS], ['2', -42.3, 0, W, 9, RUST], ['3', -42.3, -34, W, 7, TEAL],
  ['4', -28, -57.3, N, 7, GOLD], ['5', 6, -57.3, N, 8, ROSE], ['6', 26, -57.3, N, 7, MOSS],
  ['6½', 42.3, -34, E, 7, CHALK], ['7', 42.3, 0, E, 9, RUST], ['8', 42.3, 34, E, 7, TEAL],
  ['9', 22, 57.3, S, 7, GOLD], ['10', 0, 57.3, S, 9, ROSE], ['11', -22, 57.3, S, 7, SLATE],
].map(([n, x, z, yaw, wide, [tint, css]]) => ({
  n, x, z, yaw, wide, tint, css,
}));
// Rails down through the lower stands: [x, z] along the side, and the way out.
export const AISLES = [
  [2, 0, 0, -1], [18, 0, 0, -1], [0, -26, 1, 0], [0, -9, 1, 0], [0, 9, 1, 0], [0, 26, 1, 0],
  [14, 0, 0, 1], [-14, 0, 0, 1], [0, 26, -1, 0], [0, 9, -1, 0], [0, -9, -1, 0], [0, -26, -1, 0],
];
// Where the piers of the upper deck stand along each outer wall.
export const PIERS = {
  side: [-45, -40, -27, -18, -8, 8, 18, 27, 40, 45],
  north: [-24, -18, -5, 1, 11, 20],
  south: [-17, -9, 9, 17, 27],
};

// ------------------------------------------------------------ on the ground
const YARD = 68 / 120;
const LINE = 'rgba(226,219,200,0.86)';

// The field: mown bands, end zones, and every line but one.
function pitch({
  g, rect, line, text, X, L,
}) {
  // Mown bands, end zones, then every line on the field.
  for (let i = 0; i < 24; i += 1) {
    rect(-17, -34 + i * 5 * YARD, 17, -34 + (i + 1) * 5 * YARD, i % 2 ? 'rgba(20,60,14,0.42)' : 'rgba(70,122,38,0.34)');
  }
  rect(-17, -34, 17, -34 + 10 * YARD, 'rgba(38,54,88,0.8)');
  rect(-17, 34 - 10 * YARD, 17, 34, 'rgba(38,54,88,0.8)');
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
  text('FLORIDA', 0, -34 + 5.3 * YARD, 4.5, Math.PI, '#c76a48', "'Rubik Distressed', Impact, sans-serif");
  text('GATORS', 0, 34 - 5.3 * YARD, 4.5, 0, '#c76a48', "'Rubik Distressed', Impact, sans-serif");
  g.strokeStyle = LINE;
  g.lineWidth = L(0.9);
  g.strokeRect(X(-17.45), X(-34.45), L(34.9), L(68.9));
  for (let y = 10; y <= 110; y += 5) {
    const z = -34 + y * YARD;
    line([[-17, z], [y === 40 ? 8 : 17, z]], y % 10 ? 0.11 : 0.16, LINE);
    if (y % 10 === 0 && y > 10 && y < 110) {
      const n = String(y <= 60 ? y - 10 : 110 - y);
      [[-11.4, Math.PI / 2], [11.4, -Math.PI / 2]].forEach(([x, yaw]) => text(n.split('').join(' '), x, z, 1.75, yaw, LINE, 'Rockwell, Georgia, serif'));
    }
  }
  for (let y = 11; y < 110; y += 1) {
    const z = -34 + y * YARD;
    [-16.6, -4.2, 4.2, 16.6].forEach((x) => line([[x - 0.3, z], [x + 0.3, z]], 0.09, LINE));
  }
  // Somebody was called away half way through the forty.
  line([[8, -11.33], [9.4, -11.4], [10.6, -11.1], [11.6, -11.5], [12.7, -10.9], [13.6, -10.6], [14.6, -9.4]], 0.16, LINE);
}

// A play, chalked on the grass: out of the tunnel, over the middle, and through.
function play({ line, disc, text }) {
  const CHALKED = 'rgba(244,240,226,0.92)';
  const ROUTE = 'rgba(214,98,122,0.95)';
  const curve = ([ax, az], [bx, bz], [cx, cz]) => Array.from({ length: 17 }, (_, i) => {
    const t = i / 16;
    return [(1 - t) ** 2 * ax + 2 * t * (1 - t) * bx + t * t * cx, (1 - t) ** 2 * az + 2 * t * (1 - t) * bz + t * t * cz];
  });
  const route = [...curve([-12, -33], [-12, -16], [-3, -8.6]), [-1.4, -7]];
  for (let i = 0; i < route.length - 1; i += 1) if (i % 3 !== 2) line([route[i], route[i + 1]], 0.34, ROUTE);
  for (let z = 7; z < 21; z += 2.4) line([[0, z], [0, z + 1.5]], 0.34, ROUTE);
  [[-1.6, -7.2, 0.72], [0, 22, 0]].forEach(([x, z, yaw]) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (u, v) => [x + s * v - c * u, z + c * v + s * u];
    line([at(-0.9, -0.9), at(0, 0.3), at(0.9, -0.9)], 0.34, ROUTE);
  });
  [[-6, -13.6], [-1.6, -13], [2.6, -13], [6.6, -13.8]].forEach(([x, z]) => {
    line([[x - 0.6, z - 0.6], [x + 0.6, z + 0.6]], 0.2, CHALKED);
    line([[x + 0.6, z - 0.6], [x - 0.6, z + 0.6]], 0.2, CHALKED);
  });
  [[-8.4, 10], [-4.6, 9.2], [4.4, 9.2]].forEach(([x, z]) => {
    disc(x, z, 0.75, CHALKED);
    disc(x, z, 0.55, 'rgba(58,92,40,0.95)');
  });
  text('YOU', -8.6, -25.4, 1.3, Math.PI, CHALKED, HAND);
}

export function paint(brush) {
  const {
    g, rect, line, disc, text, X, L,
  } = brush;
  const MUST = 'rgba(201,156,64,0.88)';
  // Words read by somebody heading `yaw`.
  const words = (string, x, z, h, yaw, ink = LINE, font = BLOCK) => text(string, x, z, h, yaw - Math.PI, ink, font);
  pitch(brush);
  play(brush);

  // The tongue, at the end of the tunnel.
  rect(TUNNEL - 2.4, -40, TUNNEL + 2.4, -37, 'rgba(176,74,88,0.95)');
  disc(TUNNEL, -37, 2.4, 'rgba(176,74,88,0.95)');
  line([[TUNNEL, -40], [TUNNEL, -36.2]], 0.14, 'rgba(110,36,50,0.8)');
  // Where each team stands.
  [-1, 1].forEach((k) => rect(Math.min(17.9 * k, 20 * k), -14, Math.max(17.9 * k, 20 * k), 14, k > 0 ? 'rgba(150,74,46,0.8)' : 'rgba(38,54,88,0.8)'));

  // Two stripes round the concourse, and a number at the top of every aisle.
  ['rgba(150,74,46,0.8)', 'rgba(38,54,88,0.8)'].forEach((c, i) => {
    g.strokeStyle = c;
    g.lineWidth = L(0.45);
    const k = 33.6 + i * 0.6;
    const d = 51 + i * 0.6;
    g.strokeRect(X(-k), X(-d), L(k * 2), L(d * 2));
  });
  AISLES.forEach(([x, z, dx, dz], i) => {
    const at = (out, side) => [x + dx * (30 + out) + Math.abs(dz) * side, z + dz * (48 + out) + Math.abs(dx) * side];
    const [ax, az] = at(0.35, 0);
    rect(ax - (dx ? 0.3 : 1), az - (dz ? 0.3 : 1), ax + (dx ? 0.3 : 1), az + (dz ? 0.3 : 1), MUST);
    words(String(i + 1), ...at(1.7, 0), 1.7, Math.atan2(-dx, -dz), MUST);
  });

  // Gates: a band of their own colour, the number outside and again within.
  // How far out the band and the number lie, and its height: each keeps to its
  // own pavement.
  const walk = {
    [N]: [1.9, 4.4, 3], [E]: [1.9, 4.4, 3], [W]: [1.5, 3.3, 2.2], [S]: [1.2, 2.2, 1.3],
  };
  GATES.forEach(({
    n, x, z, yaw, wide, css,
  }) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (side, out) => [x + c * side + s * out, z - s * side + c * out];
    const ink = `rgba(${css},0.9)`;
    const [band, far, h] = walk[yaw];
    line([at(-wide / 2, band), at(wide / 2, band)], 0.5, ink);
    if (n !== '5') words(n, ...at(0, far), h, yaw + Math.PI, ink); // a manhole has that spot
    words(n, ...at(0, -3), 2.6, yaw, ink);
  });

  // Lanes in front of the counters.
  [-1, 1].forEach((k) => [-17, 17].forEach((z) => {
    ['WAIT HERE', 'OR HERE', 'NOT HERE'].forEach((string, i) => {
      const at = z + (i - 1) * 3.6 * -k;
      line([[38.4 * k, at + 1.8], [34.9 * k, at + 1.8]], 0.12, LINE);
      line([[38.4 * k, at - 1.8], [34.9 * k, at - 1.8]], 0.12, LINE);
      words(string, 35.3 * k, at, 0.56, (k * Math.PI) / 2, i === 2 ? 'rgba(196,86,109,0.9)' : LINE);
    });
  }));

  // The other queue, which goes back on itself.
  const bend = [[9, 56.2], [9, 53], [11.5, 53], [11.5, 55.4], [14, 55.4], [14, 52.6], [17.4, 52.6]];
  bend.slice(1).forEach((q, i) => line([bend[i], q], 0.14, MUST));
  words('ALSO A QUEUE', 20.6, 53.6, 0.6, Math.PI / 2, MUST);

  // The students' queue, and how it is going.
  [['STUDENT LINE STARTS HERE', -34.6, 0.85], ['3 HOURS FROM HERE', -10.4, 0.8], ['NEARLY', 10.6, 0.95], ['YOU HAVE GONE PAST IT', 34, 0.8]].forEach(([string, x, h]) => words(string, x, 59.4, h, Math.PI / 2, 'rgba(120,64,44,0.8)', HAND));
  for (let x = -62; x < 62; x += 6) if (Math.abs(x + 22) > 5) line([[x, 67.2], [x + 3, 67.2]], 0.14, 'rgba(188,150,72,0.85)');
  for (let x = -25; x < -19; x += 1.1) rect(x, 61.4, x + 0.6, 67.8, LINE);
  words('SLOW', 34.6, 62.6, 1.6, Math.PI / 2, LINE);

  // Gator Walk, cut into the stone.
  words('GATOR WALK', 53.4, -54.4, 1, 0, 'rgba(92,60,44,0.75)', 'Georgia, serif');
  words('GATOR WALK', 53.4, 54.4, 1, Math.PI, 'rgba(92,60,44,0.75)', 'Georgia, serif');
  [-22.5, 22.5].forEach((z) => [-3.4, 0, 3.4].forEach((d) => line([[44.4, z + d], [46, z + d]], 0.1, 'rgba(120,64,44,0.7)')));

  // Lime on the dirt: pitches for everybody, nearly.
  for (let z = -46; z < 24; z += 4.6) if (Math.abs(z + 20) > 4.6) line([[-63.6, z], [-59.8, z + 0.4]], 0.13, 'rgba(236,230,214,0.7)');
  words('VISITORS (1)', -61.6, -29.8, 0.62, -Math.PI / 2, 'rgba(236,230,214,0.8)', HAND);
  words('MOVED TO GATE 6½', -48.8, -42, 0.7, Math.PI, LINE, HAND);
  [[-56.2, -48, 20], [-55.4, -48, 20], [-52.6, 18, 56], [-51.8, 18, 56]].forEach(([x, a, b]) => {
    line(Array.from({ length: 12 }, (_, i) => [x + Math.sin(i * 0.8) * 0.7, a + ((b - a) * i) / 11]), 0.3, 'rgba(70,52,36,0.24)');
  });
}

// ------------------------------------------------------------------ the bowl
// Rows of aluminium benches over a sloping stand, with a band each of orange
// and blue, and steps where a rail comes down.
function bleachers(m, s) {
  const rows = 20;
  const run = s.d / rows;
  const rise = (s.top - s.base) / rows;
  place(m, s.x, 0, s.z, s.yaw);
  const hw = s.w / 2;
  const [sin, cos] = [Math.round(Math.sin(s.yaw)), Math.round(Math.cos(s.yaw))];
  const aisles = AISLES.filter(([,, dx, dz]) => dx === sin && dz === cos)
    .map(([x, z]) => (x - s.x) * cos - (z - s.z) * sin).filter((x) => Math.abs(x) < hw);
  for (let i = 0; i < rows; i += 1) {
    const y = s.base + rise * (i + 0.35);
    const z = -s.d / 2 + run * i;
    const band = [5, 6].includes(i) ? ORANGE : BLUE;
    const [bench, tint] = [5, 6, 13, 14].includes(i) ? ['paint', band] : ['steel', 0.95];
    m.concrete.poly([[hw, y - rise, z], [-hw, y - rise, z], [-hw, y, z], [hw, y, z]], 0.55);
    m.concrete.poly([[-hw, y, z + run], [hw, y, z + run], [hw, y, z + run * 0.45], [-hw, y, z + run * 0.45]], 0.8);
    m[bench].poly([[-hw, y + 0.03, z + run * 0.45], [hw, y + 0.03, z + run * 0.45], [hw, y + 0.03, z], [-hw, y + 0.03, z]], tint);
    m[bench].poly([[-hw, y - 0.06, z + run * 0.45], [hw, y - 0.06, z + run * 0.45], [hw, y + 0.03, z + run * 0.45], [-hw, y + 0.03, z + run * 0.45]], tint);
    // Aisles: concrete steps with a painted nosing, right under the rails.
    const aisle = (x) => {
      m.concrete.poly([[x - 0.9, y + 0.05, z + run], [x + 0.9, y + 0.05, z + run], [x + 0.9, y + 0.05, z], [x - 0.9, y + 0.05, z]], 1.05);
      m.concrete.poly([[x + 0.9, y - rise + 0.05, z], [x - 0.9, y - rise + 0.05, z], [x - 0.9, y + 0.05, z], [x + 0.9, y + 0.05, z]], 0.7);
      m.paint.poly([[x - 0.9, y + 0.056, z + 0.16], [x + 0.9, y + 0.056, z + 0.16], [x + 0.9, y + 0.056, z], [x - 0.9, y + 0.056, z]], MUSTARD);
    };
    aisles.forEach(aisle);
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

// --------------------------------------------------------------- the throat
// The tunnel is a gullet: ribs, warm lights, and teeth where you come out.
const slope = (z) => Math.max(0, Math.min(G, (G * (-40 - z)) / 22));

function throat({ m }, sheet) {
  place(m, TUNNEL, 0, 0, 0);
  [-4.8, 4.8].forEach((x) => m.brick.box(x - Math.sign(x) * 0.8, 0, -57.3, x, G + 4.6, -38));
  [-1, 1].forEach((k) => {
    const wall = [[k * 3.98, 0, -38], [k * 3.98, 0, -57.3], [k * 3.98, G + 4.5, -57.3], [k * 3.98, G + 4.5, -38]];
    m.plaster.poly(k > 0 ? wall.reverse() : wall, [0.34, 0.075, 0.09]);
  });
  m.plaster.poly([[-4, G + 4.5, -57.3], [4, G + 4.5, -57.3], [4, G + 4.5, -38], [-4, G + 4.5, -38]], [0.2, 0.05, 0.06]);
  for (let i = 0; i < 7; i += 1) {
    const z = -56.6 + i * 2.95;
    [-1, 1].forEach((k) => {
      const [a, b] = [k * 3.98, k * 3.72];
      m.plaster.box(Math.min(a, b), slope(z) - 0.2, z - 0.2, Math.max(a, b), G + 3.7, z + 0.2, BONE);
      m.plaster.poly([[k * 3.72, G + 3.7, z + 0.2], [k * 3.72, G + 3.7, z - 0.2], [k * 2.6, G + 4.36, z - 0.2], [k * 2.6, G + 4.36, z + 0.2]], BONE.map((v) => v * 0.8));
    });
    m.plaster.box(-2.7, G + 4.34, z - 0.2, 2.7, G + 4.5, z + 0.2, BONE.map((v) => v * 0.8), { bottom: true });
    if (i < 6) m.glow.box(-0.9, G + 4.4, z + 1.36, 0.9, G + 4.49, z + 1.58, [2.5, 1.7, 1.15], { bottom: true });
  }
  // One thought to a bay, on both walls, for reading at speed.
  const thoughts = ['88,548 SEATS', 'ONE TAIL', 'NO PRESSURE', 'BREATHE', 'THEY CAN SMELL IT', 'MIND THE TEETH'];
  thoughts.forEach((words, i) => {
    const z = -56.6 + (i + 0.5) * 2.95;
    let picture = lines(null, [[words, 0.5, 0.6, '#efe0c0']], { font: HAND });
    [[-3.96, E], [3.96, W]].forEach(([x, yaw]) => {
      place(m, TUNNEL + x, slope(z) + 2.1, z, yaw);
      picture = sheet.hang(picture, 0, 0, 0, 2.4, 0.6, { dense: 130 });
    });
  });
  place(m, TUNNEL, 0, -57.6, N);
  // The way in is dressed for the home side: blue posts, an orange lintel.
  [-1, 1].forEach((k) => {
    m.paint.box(k * 4.5 - 0.5, G, 0, k * 4.5 + 0.5, G + 4.2, 0.62, BLUE);
    m.paint.box(k * 4.5 - 0.56, G + 0.46, 0.5, k * 4.5 + 0.56, G + 0.7, 0.68, ORANGE);
  });
  m.paint.box(-5.3, G + 4.2, 0, 5.3, G + 5.5, 0.66, ORANGE, { bottom: true });
  m.paint.box(-5.3, G + 5.5, 0, 5.3, G + 5.7, 0.74, BLUE, { bottom: true });
  sheet.hang(lines(null, [['ONLY GATORS GET OUT ALIVE', 0.52, 0.8, '#fff4dc']]), 0, G + 4.86, 0.69, 9.6, 0.92, { dense: 90 });
}

function jaws({ m }, sheet) {
  place(m, TUNNEL, 0, -38, 0);
  const tooth = (x, y, z, r, tall) => m.plaster.tube(tall < 0
    ? [[x, y + tall, z, 0.02], [x, y + tall * 0.4, z, r * 0.72], [x, y, z, r]]
    : [[x, y, z, r], [x, y + tall * 0.6, z, r * 0.72], [x, y + tall, z, 0.02]], 8, BONE.map((v) => v * 1.12), { cap: false });
  // The head stands on the end wall, and the snout reaches out over the grass:
  // [z, half width, height] from the brow to the nose.
  const under = G + 4.3;
  const rings = [[-0.6, 5.5, 2.5], [0.3, 5.4, 2.6], [1.4, 4.6, 1.7], [2.8, 3.9, 1.35], [3.8, 3.9, 1.75], [4.6, 3.2, 1.5]]
    .map(([z, w, h]) => [[1, 0], [1.02, 0.45], [0.72, 0.9], [0, 1], [-0.72, 0.9], [-1.02, 0.45], [-1, 0]].map(([u, v]) => [u * w, under + v * h, z]));
  rings.slice(1).forEach((ring, i) => ring.slice(1).forEach((p, n) => {
    m.paint.poly([rings[i][n + 1], p, ring[n], rings[i][n]], HIDE.map((v) => v * (1.1 - ((i + n) % 2) * 0.16)));
  }));
  m.paint.poly(rings[5], HIDE);
  [-1, 1].forEach((k) => {
    // Eyes on the kick-off, slit against the lights.
    m.paint.tube([[k * 3.1, under + 1.6, 0.4, 1.5], [k * 3.1, under + 2.9, 0.4, 1.35], [k * 3.1, under + 3.7, 0.4, 0.8], [k * 3.1, under + 3.9, 0.4, 0.1]], 12, HIDE, { cap: false });
    const eye = (r, w, z) => Array.from({ length: 12 }, (_, n) => [k * 3.1 + Math.cos(n * 0.5236) * r * w, under + 2.75 + Math.sin(n * 0.5236) * r, z]);
    m.glow.poly(eye(0.72, 1.15, 1.82), [1.7, 1.02, 0.12]);
    m.dark.poly(eye(0.64, 0.2, 1.85), 0.2);
    m.dark.poly(eye(0.3, 1.2, 4.64).map(([x, y, z]) => [x - k * 1.5, y - 1.65, z]), 0.3);
    // Scutes down the snout.
    [0.7, 1.5, 2.3, 3].forEach((z, n) => m.paint.box(k * 0.8 - 0.22, under + 1.1, z, k * 0.8 + 0.22, under + [2.7, 2.1, 1.75, 1.6][n], z + 0.4, HIDE.map((v) => v * 0.7)));
    [0, 1, 2, 3, 4].forEach((i) => tooth(k * (5 - i * 0.36), under + 0.05, 0.6 + i * 0.85, 0.27, [-1, -1.35, -0.9, -1.5, -1.1][i]));
    // The lower jaw lies on the ground to each side.
    m.paint.box(k * 4.5 - 0.45, 0, 0, k * 4.5 + 0.45, 0.62, 2.8, HIDE);
    [0.35, 1.05, 1.75, 2.45].forEach((z, i) => tooth(k * 4.5, 0.6, z, 0.24, [0.8, 1, 0.7, 0.95][i]));
  });
  m.plaster.poly([[-5.4, under, -0.6], [5.4, under, -0.6], [3.2, under, 4.6], [-3.2, under, 4.6]], [0.34, 0.09, 0.11]);
  [-2.4, -0.8, 0.8, 2.4].forEach((x, i) => tooth(x, under + 0.05, 4.3, 0.26, [-0.95, -1.3, -1.15, -0.9][i]));
  // From inside, the way out has a word on it.
  place(m, TUNNEL, 0, -38.62, N);
  sheet.hang(lines(null, [['SAY AAH', 0.5, 0.8, '#efe0c0']], { font: HAND }), 0, G + 5.2, 0.02, 4, 0.9, { dense: 70 });
}

// ---------------------------------------------------------------- the gates
function gate({ m }, sheet, {
  n, x, z, yaw, wide, tint,
}) {
  const half = wide / 2;
  const out = (d) => [x + Math.sin(yaw) * d, z + Math.cos(yaw) * d];
  const board = (g, w, h) => lines(null, [[`GATE ${n}`, 0.53, 0.78, tint === BONE ? '#33302a' : '#f4ead2']], { font: BLOCK })(g, w, h);
  const number = (g, w, h) => lines(null, [[n, 0.54, 0.8, tint === BONE ? '#33302a' : '#f4ead2']], { font: BLOCK })(g, w, h);
  const [ox, oz] = out(0.3);
  place(m, ox, G, oz, yaw);
  [-1, 1].forEach((k) => m.paint.box(k * (half + 0.36) - 0.36, 0, 0, k * (half + 0.36) + 0.36, 4.2, 0.3, tint));
  m.paint.box(-half - 0.72, 4.2, 0, half + 0.72, 5.3, 0.32, tint, { bottom: true });
  const sign = sheet.hang(board, 0, 4.74, 0.34, 4, 0.84, { dense: 80 });
  // A blade that can be read from a long way down the road.
  m.dark.box(half + 0.33, 3.3, 0.3, half + 0.39, 3.36, 2);
  m.paint.box(half + 0.3, 3.4, 0.5, half + 0.42, 4.9, 2, tint, { bottom: true });
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  let picture = number;
  [[1, half + 0.43], [-1, half + 0.29]].forEach(([k, side]) => {
    place(m, ox + c * side + s * 1.25, G, oz - s * side + c * 1.25, yaw + (k * Math.PI) / 2);
    picture = sheet.hang(picture, 0, 4.15, 0, 1.36, 1.1, { dense: 80 });
  });
  const [ix, iz] = out(-0.32);
  place(m, ix, G, iz, yaw + Math.PI);
  m.paint.box(-half, 4.3, 0, half, 5.2, 0.1, tint, { bottom: true });
  sheet.hang(sign, 0, 4.74, 0.12, 3.6, 0.76);
}

function turnstile({ m }, s) {
  const mine = GATES.reduce((a, b) => (Math.hypot(a.x - s.x, a.z - s.z) < Math.hypot(b.x - s.x, b.z - s.z) ? a : b));
  place(m, s.x, G, s.z, s.yaw);
  const inner = Math.sign((mine.x - s.x) * Math.cos(s.yaw) - (mine.z - s.z) * Math.sin(s.yaw));
  m.steel.box(-0.28, 0, -0.74, 0.28, 0.98, 0.74, 0.7);
  m.paint.box(-0.3, 0.98, -0.76, 0.3, 1.06, 0.76, mine.tint, { bottom: true });
  [0, 2.1, 4.2].forEach((a) => m.steel.bar([inner * 0.28, 0.8, 0], [inner * 0.66, 0.8 + Math.cos(a) * 0.3, Math.sin(a) * 0.3], 0.05, 0.05));
  m.glow.box(-0.12, 1.06, 0.5, 0.12, 1.12, 0.62, inner > 0 ? [0.3, 1.8, 0.5] : [2, 0.35, 0.2]);
}

// ------------------------------------------------------------ the concourse
// Four stands, and what each has out on its counter.
const STANDS = {
  '1,1': ['BOILED PEANUTS', ORANGE, ['HOT  3', 'HOTTER  4', 'SHELLS  FREE'], ({ m }) => {
    m.steel.tube([[-3.6, 1.05, 0, 0.42], [-3.6, 1.7, 0, 0.42], [-3.6, 1.72, 0, 0.36]], 14, 0.9);
    m.wood.tube([[-3.6, 1.62, 0, 0.36], [-3.6, 1.8, 0, 0.1]], 12, [0.5, 0.34, 0.2]);
    [2.6, 3.2, 3.8].forEach((x) => m.plaster.tube([[x, 1.05, -0.3, 0.2], [x, 1.4, -0.3, 0.25], [x, 1.46, -0.3, 0.12]], 9, [0.42, 0.33, 0.2]));
  }],
  '1,-1': ['COLD LEMONADE', MUSTARD, ['SMALL  3', 'LARGE  5', 'SWAMP  7'], ({ m }) => {
    [-3.8, -2.9].forEach((x, i) => {
      m.steel.box(x - 0.24, 1.05, -0.24, x + 0.24, 1.3, 0.24, 0.8);
      m.paint.tube([[x, 1.3, 0, 0.26], [x, 1.86, 0, 0.26]], 12, i ? [0.6, 0.2, 0.18] : [0.75, 0.6, 0.14]);
      m.steel.tube([[x, 1.86, 0, 0.29], [x, 1.96, 0, 0.2]], 12, 0.8);
    });
    [2.8, 3.05, 3.3].forEach((x) => m.plaster.tube([[x, 1.05, -0.2, 0.09], [x, 1.5, -0.2, 0.12]], 9, WHITE));
  }],
  '-1,1': ['WARM DOGS', PINK, ['PLAIN  4', 'LOADED  6', 'REGRET  8'], ({ m }) => {
    m.steel.box(-4.2, 1.05, -0.35, -2.6, 1.2, 0.35, 0.8);
    for (let z = -0.25; z < 0.3; z += 0.13) m.paint.tube([[-4.1, 1.24, z, 0.05], [-2.7, 1.24, z, 0.05]], 6, [0.4, 0.12, 0.06]);
    [[2.9, [0.6, 0.06, 0.04]], [3.2, [0.72, 0.5, 0.06]]].forEach(([x, tint]) => m.paint.tube([[x, 1.05, 0, 0.09], [x, 1.36, 0, 0.09], [x, 1.5, 0, 0.02]], 9, tint));
  }],
  '-1,-1': ['FOAM CLAWS', TEAL[0], ['LEFT  9', 'RIGHT  9', 'ALL FOUR  30'], ({ m }) => {
    [-4.2, -3.2, 2.4, 3.4].forEach((x, i) => {
      const tint = [ORANGE, [0.1, 0.16, 0.3], MUSTARD, PINK][i];
      m.paint.box(x - 0.26, 1.05, -0.1, x + 0.26, 1.6, 0.1, tint);
      [-0.19, 0, 0.19].forEach((k) => m.paint.poly([[x + k - 0.09, 1.6, 0.1], [x + k + 0.09, 1.6, 0.1], [x + k * 1.4, 2.05, 0.1]], tint));
    });
  }],
};

function concession(kit, sheet, s) {
  const { m } = kit;
  const k = Math.sign(s.x);
  const [title, tint, menu, goods] = STANDS[`${k},${Math.sign(s.z)}`];
  place(m, s.x, G, s.z, k > 0 ? W : E);
  const w = s.d / 2;
  m.paint.box(-w, 0, -0.48, w, 0.95, 0.48, tint.map((v) => v * 0.7), { top: false });
  m.steel.box(-w - 0.05, 0.95, -0.53, w + 0.05, 1.05, 0.53, 0.9, { bottom: true });
  m.paint.box(-w, 0.35, 0.48, w, 0.5, 0.495, WHITE);
  // A striped awning with the name along its front, and the menu lit up behind.
  for (let i = 0; i < 12; i += 1) {
    const a = -w + (i * s.d) / 12;
    const b = a + s.d / 12;
    m.plaster.poly([[a, 2.75, 0.6], [b, 2.75, 0.6], [b, 3.3, -2.2], [a, 3.3, -2.2]], i % 2 ? tint : WHITE);
    m.plaster.poly([[a, 2.5, 0.6], [b, 2.5, 0.6], [b, 2.75, 0.6], [a, 2.75, 0.6]], i % 2 ? tint : WHITE);
  }
  m.dark.box(-w, 2.75, 0.5, w, 3.66, 0.6, 0.9, { bottom: true });
  sheet.hang(lines(null, [[title, 0.54, 0.84, '#fff4dc']], { font: BLOCK }), 0, 3.2, 0.62, 9, 0.82, { dense: 70 });
  m.glow.box(-5, 1.35, -2.27, 5, 2.45, -2.22, [0.95, 0.82, 0.55]);
  sheet.hang((g, W0, H0) => menu.forEach((item, i) => {
    g.save();
    g.translate((i * W0) / 3, 0);
    lines(null, [[item, 0.5, 0.36, '#2b2118']], { font: BLOCK })(g, W0 / 3, H0);
    g.restore();
  }), 0, 1.9, -2.2, 9.6, 1, { dense: 70 });
  goods(kit);
}

function concourse({ m, high }, sheet) {
  // Lamps hung from the rakers of the deck.
  [-1, 1].forEach((k) => [-49, -36, -26, -13, 0, 13, 26, 36, 49].forEach((z) => {
    place(m, 36.6 * k, G, z, 0);
    m.dark.box(-0.2, 5.2, -1.3, 0.2, 5.34, 1.3, 1.2);
    m.glow.box(-0.13, 5.15, -1.2, 0.13, 5.2, 1.2, [2, 1.6, 1.05], { bottom: true });
    if (high) [-1, 1].forEach((e) => m.dark.box(-0.02, 5.34, e - 0.02, 0.02, 8, e + 0.02, 1));
  }));
  // The south end has the washrooms, the north end only a remark.
  place(m, 11.5, G, 56.98, N);
  [-2.6, 2.6].forEach((x) => {
    m.stone.box(x - 0.85, 0, 0, x + 0.85, 2.7, 0.06);
    m.paint.box(x - 0.7, 0, 0.06, x + 0.7, 2.55, 0.1, SLATE[0]);
    m.steel.box(x - 0.6, 0.1, 0.1, x + 0.6, 0.4, 0.115, 0.8);
    m.steel.box(x + 0.45, 1.05, 0.1, x + 0.55, 1.3, 0.15, 0.9);
  });
  sheet.hang((g, w, h) => ['GATORS', 'ALSO GATORS'].forEach((words, i) => {
    g.save();
    g.translate((i * w) / 2, 0);
    lines('#d9cfb6', [[words, 0.54, 0.5, '#26323c']], { font: BLOCK })(g, w / 2, h);
    g.restore();
  }), 0, 3.06, 0.05, 7.4, 0.5, { dense: 90 });
  place(m, 16.2, G, -56.98, S);
  sheet.hang(lines(null, [['IF YOU CAN READ THIS', 0.3, 0.36, '#8f3a22'], ['YOU ARE MISSING THE GAME', 0.74, 0.36, '#26323c']], { font: BLOCK }), 0, 3.3, 0.03, 9.8, 1.7, { dense: 60 });
  // Lost property, which has not found the helmets either.
  place(m, -41.98, G, 46.6, E);
  m.wood.box(-1.7, 0.9, 0, 1.7, 1, 0.34, 0.8, { bottom: true });
  m.dark.box(-1.6, 1, 0, 1.6, 2.4, 0.03, 0.35);
  m.wood.box(-1.7, 2.4, 0, 1.7, 2.5, 0.12, 0.8, { bottom: true });
  m.wood.box(-1.6, 1.68, 0.02, 1.6, 1.72, 0.3, 0.6, { bottom: true });
  m.dark.bar([-1.2, 1.05, 0.12], [-0.4, 1.12, 0.2], 0.07, 0.07, 2);
  m.paint.box(0.2, 1, 0.08, 0.5, 1.08, 0.24, PINK);
  m.paint.tube([[1, 1, 0.16, 0.13], [1, 1.2, 0.16, 0.13]], 9, ORANGE);
  m.paint.box(-0.9, 1.72, 0.08, -0.5, 1.94, 0.26, MUSTARD);
  sheet.hang(lines('#26323c', [['LOST PROPERTY', 0.34, 0.4], ['HELMETS: STILL LOST', 0.76, 0.22]], { ink: '#f4ead2', font: BLOCK }), 0, 2.86, 0.02, 3.2, 0.66);
}

// ---------------------------------------------------------------- Gator Walk
function gatorWalk({ m }, sheet, world) {
  const years = ['1996', '2006', '2008', null];
  world.solids.filter((s) => s.look === 'title').forEach((s, i) => {
    place(m, s.x, G, s.z, 0);
    m.stone.box(-0.62, 0, -s.d / 2 - 0.16, 0.62, 0.12, s.d / 2 + 0.16, 0.7);
    m.stone.box(-s.w / 2, 0.12, -s.d / 2, s.w / 2, 0.6, s.d / 2, years[i] ? [0.5, 0.48, 0.46] : [0.95, 0.9, 0.8]);
    let words = lines(null, years[i]
      ? [[years[i], 0.46, 0.8, '#e2cf9a'], ['NATIONAL CHAMPIONS', 0.9, 0.16, '#e2cf9a']]
      : [['THIS SPACE RESERVED', 0.5, 0.4, '#5a4c3a']]);
    [E, W].forEach((yaw) => {
      place(m, s.x, G, s.z, yaw);
      words = sheet.hang(words, 0, 0.36, s.w / 2 + 0.01, 3, 0.46, { dense: 110 });
    });
  });
  // Ticket windows: three to a side, two of them shut.
  world.solids.filter((s) => s.look === 'tickets').forEach((s, i) => {
    place(m, 42.6, G, s.z, E);
    m.stone.box(-3.7, 0.9, 0, 3.7, 1, 1, 0.95, { bottom: true });
    m.brick.box(-3.7, 0, 0, 3.7, 0.9, 0.86, 0.9);
    m.paint.box(-3.9, 3, 0, 3.9, 3.9, 0.3, BLUE, { bottom: true });
    sheet.hang(lines(null, [[i ? 'TICKETS' : 'BOX OFFICE', 0.54, 0.8, '#fff4dc']], { font: BLOCK }), 0, 3.46, 0.32, 5, 0.7, { dense: 80 });
    const signs = i ? ['SOLD OUT', 'STILL SOLD OUT', 'ASK A CROW'] : ['WILL CALL', 'WON’T CALL', 'MIGHT CALL'];
    [-2.4, 0, 2.4].forEach((x, j) => {
      const open = j === 2 - i;
      if (open) m.glow.box(x - 0.8, 1.05, 0.02, x + 0.8, 2.5, 0.05, [1.1, 0.85, 0.5]);
      else for (let y = 1.02; y < 2.5; y += 0.18) m.steel.box(x - 0.8, y, 0.02, x + 0.8, y + 0.15, 0.09, 0.6, { bottom: true });
      [-0.88, 0.88].forEach((e) => m.stone.box(x + e - 0.1, 1, 0, x + e + 0.1, 2.6, 0.2));
      m.stone.box(x - 1, 2.5, 0, x + 1, 2.7, 0.22, 1, { bottom: true });
      if (open) [-0.4, 0, 0.4].forEach((e) => m.dark.box(x + e - 0.015, 1, 0.06, x + e + 0.015, 2.5, 0.09, 1.4));
      sheet.hang(lines('#e6dac0', [[signs[j], 0.54, 0.5, '#7a2c1c']], { font: BLOCK }), x, 2.24, 0.12, 1.4, 0.36);
    });
  });
}

// ------------------------------------------------------------- the tailgate
// Fairy lights along a sagging wire.
const lights = (m, a, b, sag) => {
  const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * sag, a[2] + (b[2] - a[2]) * t];
  const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.9);
  for (let i = 0; i < n; i += 1) {
    const [p, q] = [at(i / n), at((i + 1) / n)];
    m.dark.bar(p, q, 0.025, 0.025, 0.8);
    m.glow.box(q[0] - 0.06, q[1] - 0.16, q[2] - 0.06, q[0] + 0.06, q[1] - 0.02, q[2] + 0.06, [2.6, 1.7, 0.7], { bottom: true });
  }
};

const campChair = (m, x, z, yaw, tint) => {
  place(m, x, G, z, yaw);
  m.plaster.poly([[-0.27, 0.46, 0.25], [0.27, 0.46, 0.25], [0.25, 0.38, -0.2], [-0.25, 0.38, -0.2]], tint);
  const back = [[-0.25, 0.38, -0.2], [0.25, 0.38, -0.2], [0.28, 0.94, -0.36], [-0.28, 0.94, -0.36]];
  m.plaster.poly(back, tint);
  m.plaster.poly(back.slice().reverse(), tint.map((v) => v * 0.7));
  [[-1, 1], [1, -1]].forEach(([p, q]) => {
    m.steel.bar([p * 0.27, 0, 0.26], [q * 0.27, 0.46, 0.25], 0.025, 0.025);
    m.steel.bar([p * 0.27, 0, -0.26], [q * 0.27, 0.42, -0.22], 0.025, 0.025);
    m.steel.bar([p * 0.29, 0.62, 0.22], [p * 0.29, 0.62, -0.28], 0.04, 0.025);
  });
};

function tailgate(kit, sheet, world) {
  const { m, high } = kit;
  truck(m);
  place(m, -54, G, 7, 0);
  sheet.hang(lines('#d9cfb6', [['MY OTHER RIDE', 0.34, 0.3], ['IS A GATOR', 0.72, 0.34]], { ink: '#1c1817', font: BLOCK }), 0.5, 0.7, 0.02, 0.8, 0.26, { dense: 200 });
  tent(m, -59, G, 3.6, 0.05, ORANGE, 3.4);
  tent(m, -59, G, 13.4, -0.08, BLUE, 3.4);
  [[-57.4, 2.4, 1.3], [-58.8, 2, 0.5], [-60, 3.2, 1.9], [-57.6, 12.4, 2.3], [-59, 14.4, 2.9]].slice(0, high ? 5 : 3).forEach(([x, z, yaw], i) => {
    campChair(m, x, z, yaw, i % 2 ? [0.08, 0.13, 0.22] : ORANGE);
  });
  world.solids.forEach((s) => {
    if (s.look === 'smoker') {
      place(m, s.x, G, s.z, s.yaw);
      m.dark.tube([[-0.8, 0.95, 0, 0.4], [0.8, 0.95, 0, 0.4]], 14, 1);
      m.dark.box(-1.15, 0.45, -0.3, -0.7, 0.95, 0.3, 1.2, { bottom: true });
      m.dark.tube([[0.6, 1.3, 0, 0.09], [0.6, 2.1, 0, 0.09], [0.6, 2.14, 0, 0.14], [0.6, 2.24, 0, 0.14]], 8, 1.2);
      [[-0.6, -0.28], [0.6, -0.28], [0.6, 0.28], [-0.6, 0.28]].forEach(([x, z]) => m.steel.bar([x, 0, z], [x * 0.9, 0.7, z * 0.8], 0.05, 0.05, 0.6));
      m.wood.box(-0.7, 0.72, 0.42, 0.7, 0.77, 0.75, 0.8, { bottom: true });
      m.glow.box(-1.06, 0.55, 0.3, -0.8, 0.62, 0.31, [3, 0.9, 0.15]);
      sheet.hang(lines('#d9cfb6', [['LOW AND SLOW', 0.36, 0.36], ['LIKE A GATOR', 0.76, 0.24]], { ink: '#7a2c1c', font: HAND }), 0, 0.56, 0.76, 1.2, 0.36, { dense: 170 });
    }
    if (s.look === 'cooler') {
      place(m, s.x, G, s.z, s.yaw);
      m.paint.box(-0.4, 0, -0.25, 0.4, 0.42, 0.25, ORANGE);
      m.paint.box(-0.42, 0.42, -0.27, 0.42, 0.52, 0.27, WHITE, { bottom: true });
    }
    if (s.look === 'cornhole') {
      place(m, s.x, G, s.z, s.yaw);
      const [hw, hd] = [s.w / 2, s.d / 2];
      m.wood.poly([[hw, 0.07, -hd], [-hw, 0.07, -hd], [-hw, 0.37, hd], [hw, 0.37, hd]], 0.9);
      m.paint.poly([[hw * 0.8, 0.085, -hd * 0.9], [0, 0.085, -hd * 0.9], [0, 0.3, hd * 0.5]], s.z > 0 ? ORANGE : BLUE);
      m.wood.box(-hw, 0, hd - 0.06, hw, 0.36, hd, 0.6);
      m.dark.poly(Array.from({ length: 10 }, (_, i) => [-Math.cos(i * 0.628) * 0.09, 0.3 + Math.sin(i * 0.628) * 0.018, hd * 0.56 + Math.sin(i * 0.628) * 0.09]).reverse(), 0.4);
    }
    if (s.look === 'table') feast(m, s);
  });
  // The tallest flag in the lot, which is how you find your own car.
  place(m, -61.9, G, 8, 0);
  m.steel.tube([[0, 0, 0, 0.09], [0, 9, 0, 0.05], [0, 9.1, 0, 0.12], [0, 9.24, 0, 0.02]], 8, 0.9);
  let flag = lines('#a5512f', [['CHOMP', 0.54, 0.5, '#f4ead2']], { font: BLOCK });
  [E, W].forEach((yaw) => {
    place(m, -61.9, G, 6.9, yaw);
    flag = sheet.hang(flag, 0, 8, 0.01, 2.1, 1.3, { dense: 70 });
  });
  place(m, 0, G, 0, 0);
  lights(m, [-61.9, 4.4, 8], [-57.3, 2.6, 5.2], 0.5);
  lights(m, [-61.9, 4.4, 8], [-57.4, 2.6, 11.8], 0.5);
  lights(m, [-57.3, 2.6, 5.2], [-57.4, 2.6, 11.8], 0.35);
  // Away supporters.
  tent(m, -59.4, G, -28.4, 0.2, BONE, 2.6);
  place(m, -59.4, G, -28.4, 0.2 + E);
  sheet.hang(lines('#4d6674', [['VISITORS', 0.36, 0.42], ['PLEASE DO NOT FEED', 0.76, 0.18]], { ink: '#f4ead2', font: BLOCK }), 0, 2.2, 1.34, 1.7, 0.42);
  campChair(m, -59.6, -28.2, 1.9, [0.16, 0.24, 0.28]);
  place(m, -59, G, -29.2, 0.4);
  m.paint.box(-0.24, 0, -0.16, 0.24, 0.3, 0.16, [0.16, 0.24, 0.28]);
}

// A trestle and what is on it: no two tables brought the same dish.
function feast(m, s) {
  const { w, d } = s;
  place(m, s.x, G, s.z, 0);
  const cloth = {
    44: [0.1, 0.13, 0.22], 29: PINK, '-20': ORANGE, '-36': [0.16, 0.24, 0.28],
  }[s.z] || WHITE;
  m.plaster.box(-w / 2, 0.45, -d / 2, w / 2, 0.755, d / 2, cloth, { bottom: true });
  m.plaster.box(-w / 2 + 0.12, 0.755, -d / 2 + 0.1, w / 2 - 0.12, 0.76, d / 2 - 0.1, WHITE);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => m.steel.bar([i * (w / 2 - 0.1), 0, j * (d / 2 - 0.3)], [i * (w / 2 - 0.1), 0.5, j * (d / 2 - 0.3)], 0.04, 0.04));
  // The orange cooler: sports drinks were invented here, after all.
  const z = d / 2 - 0.5;
  m.paint.tube([[0, 0.76, z, 0.2], [0, 1.2, z, 0.22]], 14, ORANGE);
  m.paint.tube([[0, 1.2, z, 0.23], [0, 1.27, z, 0.2]], 14, WHITE);
  if (s.z > 60) return;
  if (s.z > 40) {
    [0, 0.09, 0.18].forEach((y) => m.plaster.box(-0.3, 0.76 + y, -0.7, 0.3, 0.84 + y, -0.1, [0.55, 0.42, 0.26])); // the crew ordered in
  } else if (s.z > 20) {
    [-1.2, -0.7, -0.2].forEach((x) => m.steel.tube([[0, 0.76, x, 0.2], [0, 1, x, 0.2], [0, 1.02, x, 0.02]], 12, 0.8));
  } else if (s.z > -30) {
    m.paint.box(-0.32, 0.76, -1.2, 0.32, 0.92, -0.5, [0.1, 0.24, 0.07]); // a cake, iced as a field
    [-1.05, -0.95, -0.85, -0.75, -0.65].forEach((q) => m.plaster.box(-0.32, 0.92, q - 0.01, 0.32, 0.926, q + 0.01, WHITE));
  } else {
    for (let i = 0; i < 12; i += 1) m.paint.tube([[(i % 3) * 0.17 - 0.17, 0.76, -1.4 + Math.floor(i / 3) * 0.2, 0.05], [(i % 3) * 0.17 - 0.17, 0.92, -1.4 + Math.floor(i / 3) * 0.2, 0.07]], 7, [0.62, 0.06, 0.04]);
  }
}

// Television: a truck by the wall, a dish on its roof, and cable to the tower.
function television({ m }, sheet, s) {
  place(m, s.x, G, s.z, 0);
  const [hw, hd] = [s.w / 2, s.d / 2];
  m.plaster.box(-hw, 0.5, -hd, hw, s.top - G, hd - 2, [0.6, 0.58, 0.52], { bottom: true });
  m.plaster.box(-hw + 0.05, 0.5, hd - 1.95, hw - 0.05, 2.5, hd, [0.6, 0.58, 0.52], { bottom: true });
  m.glass.box(-hw + 0.1, 1.4, hd - 1.2, hw - 0.1, 2.3, hd + 0.02, 0.8);
  [[-hw - 0.01, -hw], [hw, hw + 0.01]].forEach(([a, b]) => {
    m.paint.box(a, 1, -hd, b, 1.3, hd - 2, ORANGE);
    m.paint.box(a, 1.36, -hd, b, 1.44, hd - 2, BLUE);
  });
  [-3.6, -2.5, 3.4].forEach((z) => [-1, 1].forEach((k) => m.dark.tube([[k * (hw - 0.3), 0.5, z, 0.5], [k * (hw + 0.03), 0.5, z, 0.5]], 12, 0.9)));
  m.dark.box(-hw - 0.03, 0.62, 0.2, -hw, 2.7, 1.3, 1.1);
  m.steel.tube([[0, 3.5, -2.6, 0.12], [0, 4.4, -2.6, 0.1]], 8);
  place(m, s.x, G + 4.9, s.z - 2.6, -0.7);
  const ring = (r, z) => Array.from({ length: 12 }, (_, i) => [Math.cos((i / 12) * 6.283) * r, Math.sin((i / 12) * 6.283) * r + z * 0.7, z]);
  for (let i = 0; i < 12; i += 1) {
    const [o, c] = [ring(1.3, 0.45), ring(0.35, 0)];
    const j = (i + 1) % 12;
    m.plaster.poly([c[i], o[i], o[j], c[j]].reverse(), [0.72, 0.7, 0.64]);
    m.plaster.poly([c[i], o[i], o[j], c[j]], [0.4, 0.39, 0.36]);
  }
  m.steel.bar([0, 0, 0], [0, 0.6, 1.2], 0.05, 0.05);
  place(m, s.x - hw, G, s.z, W);
  sheet.hang(lines(null, [['CHANNEL 9½', 0.36, 0.52, '#26323c'], ['LIVE, MOSTLY', 0.8, 0.26, '#8f3a22']], { font: BLOCK }), -2.3, 2.3, 0.03, 4.2, 1, { dense: 80 });
  place(m, 0, G, 0, 0);
  [[-48, 45, -53, 45.8], [-53, 45.8, -59.6, 42.4], [-48, 45.4, -54, 46.3], [-54, 46.3, -59.6, 50]].forEach(([ax, az, bx, bz]) => m.dark.bar([ax, 0.03, az], [bx, 0.03, bz], 0.07, 0.05, 1.3));
}

// --------------------------------------------------------------- on the grass
function matchDay({ m }, sheet, world) {
  // Yard markers down both touchlines, and what the teams keep by the benches.
  const wedge = {};
  for (let y = -40; y <= 40; y += 10) {
    const n = 50 - Math.abs(y);
    [-1, 1].forEach((k) => {
      place(m, 17.45 * k, 0, y * YARD, k * W);
      m.paint.poly([[-0.24, 0, 0.12], [0.24, 0, 0.12], [0.24, 0.34, -0.02], [-0.24, 0.34, -0.02]], ORANGE);
      m.paint.poly([[0.24, 0, -0.12], [-0.24, 0, -0.12], [-0.24, 0.34, -0.02], [0.24, 0.34, -0.02]], ORANGE);
      wedge[n] = sheet.hang(wedge[n] || lines(null, [[String(n), 0.54, 0.84, '#fff4dc']], { font: BLOCK }), 0, 0.17, 0.09, 0.4, 0.26, { dense: 130 });
    });
  }
  [-1, 1].forEach((k) => [-9, 9].forEach((z) => {
    place(m, 19.55 * k, 0, z, 0);
    const tint = k > 0 ? BLUE : ORANGE;
    m.paint.box(-0.2, 0, -3.2, 0.2, 0.3, -2.3, tint);
    m.paint.box(-0.2, 0, 1.4, 0.2, 0.28, 2, [0.05, 0.05, 0.05], { top: false });
    for (let i = 0; i < 6; i += 1) m.plaster.box((i % 2) * 0.17 - 0.13, 0.05, 1.47 + Math.floor(i / 2) * 0.18, (i % 2) * 0.17 - 0.04, 0.33, 1.56 + Math.floor(i / 2) * 0.18, [WHITE, ORANGE][i % 2]);
  }));
  world.solids.filter((s) => s.look === 'dummy').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    m.paint.tube([[0, 0.02, 0, 0.36], [0, 0.12, 0, 0.36]], 12, [0.05, 0.05, 0.05]);
    m.paint.tube([[0, 0.12, 0, 0.28], [0, 1.45, 0, 0.28], [0, 1.65, 0, 0.2], [0, 1.7, 0, 0.05]], 14, s.x > 0 ? BLUE : ORANGE);
    m.paint.tube([[0, 0.7, 0, 0.29], [0, 0.95, 0, 0.29]], 14, WHITE);
  });
  // The machine that did the lines, all but one.
  place(m, 14.6, 0, -9.4, 0.8);
  m.paint.box(-0.24, 0.24, -0.36, 0.24, 0.62, 0.3, [0.5, 0.06, 0.04], { bottom: true });
  m.plaster.box(-0.2, 0.62, -0.3, 0.2, 0.64, 0.24, [0.85, 0.83, 0.78]);
  [[-0.28, -0.26], [0.22, -0.26], [-0.28, 0.24], [0.22, 0.24]].forEach(([x, z]) => m.dark.tube([[x, 0.15, z, 0.15], [x + 0.06, 0.15, z, 0.15]], 10, 1));
  [-0.18, 0.18].forEach((x) => m.steel.bar([x, 0.5, -0.36], [x, 0.98, -0.8], 0.03, 0.03));
  m.dark.box(-0.22, 0.96, -0.84, 0.22, 1, -0.78, 1.2, { bottom: true });
  // Pylons at the corners of each end zone.
  place(m, 0, 0, 0, 0);
  [-17, 17].forEach((x) => [-34, -28.33, 28.33, 34].forEach((z) => m.paint.box(x - 0.07, 0, z - 0.07, x + 0.07, 0.34, z + 0.07, [0.85, 0.24, 0.03])));
}

export function dress(kit, world) {
  const { m, sign } = kit;
  const sheet = new Sheet(m, kit.high ? 2048 : 1024);
  world.solids.forEach((s) => {
    if (s.look === 'bleachers') bleachers(m, s);
    if (s.look === 'counter') concession(kit, sheet, s);
    if (s.look === 'turnstile') turnstile(kit, s);
  });
  throat(kit, sheet);
  jaws(kit, sheet);
  GATES.forEach((g) => gate(kit, sheet, g));
  concourse(kit, sheet);
  gatorWalk(kit, sheet, world);
  tailgate(kit, sheet, world);
  television(kit, sheet, world.solids.find((s) => s.look === 'van'));
  matchDay(kit, sheet, world);

  // Upper decks with a full house.
  const crowd = new Batch(1);
  upperDeck(m, crowd, E, 47, [31, G + 5.2], [45, G + 15.6], PIERS.side, 42.6);
  upperDeck(m, crowd, W, 47, [31, G + 5.2], [45, G + 15.6], PIERS.side, 42.6);
  upperDeck(m, crowd, S, 28, [49, G + 5.2], [60, G + 14.4], PIERS.south, 57.6);
  upperDeck(m, crowd, N, 28, [49, G + 5.2], [60, G + 14.4], PIERS.north.map((x) => -x), 57.6);
  kit.add(crowd.mesh(new MeshLambertMaterial({ map: kit.own(crowdTexture()) })));
  // Fascia lettering.
  let swamp = lines(null, [['THE SWAMP', 0.54, 0.86, '#fff4dc']], { font: BLOCK });
  [E, W].forEach((yaw) => {
    place(m, Math.sin(yaw) * 31, 0, 0, yaw + Math.PI);
    [-24, 0, 24].forEach((x) => {
      swamp = sheet.hang(swamp, x, G + 5.1, 0.06, 9, 1.2, { dense: 45 });
    });
  });
  place(m, 0, 0, 49, N);
  sheet.hang(lines(null, [['GATOR COUNTRY', 0.54, 0.86, '#fff4dc']], { font: BLOCK }), 0, G + 5.1, 0.06, 12, 1.2, { dense: 45 });

  // Outer walls above the gates, and a name over two of them.
  [[0, 57.6, S, 85.2], [0, -57.6, N, 85.2], [42.6, 0, E, 115.2], [-42.6, 0, W, 115.2]].forEach(([x, z, yaw, width]) => {
    place(m, x, 0, z, yaw);
    frame(m, width);
  });
  pressBox(m);
  [[0, 57.6, S, 7, 'THE SWAMP'], [8, -57.6, N, 13, 'BEN HILL GRIFFIN STADIUM']].forEach(([x, z, yaw, half, words]) => {
    place(m, x, 0, z, yaw);
    m.paint.box(-half, G + 5.4, 0, half, G + 7.6, 1.2, BLUE, { bottom: true });
    sheet.hang(lines(null, [[words, 0.54, 0.8, '#fff4dc']], { font: BLOCK }), 0, G + 6.5, 1.23, half * 1.8, 1.5, { dense: 45 });
  });

  // Video board over the north deck, and light towers in the corners.
  place(m, 0, 0, -61, 0);
  m.dark.box(-15, G + 17, -1, 15, G + 27, 0, 1, { bottom: true });
  [-11, 11].forEach((x) => m.steel.box(x - 0.4, G + 11, -0.2, x + 0.4, G + 17, 0.6, 0.7));
  m.plaster.box(-15.3, G + 16.6, -1.3, 15.3, G + 27.4, -1, [0.9, 0.88, 0.82], { bottom: true });
  for (let x = -14; x <= 14; x += 4) m.steel.bar([x, G + 15, -1.6], [x, G + 27, -1.4], 0.16, 0.16, 0.7);
  m.glow.box(-14.4, G + 17.6, 0, 14.4, G + 26.4, 0.02, [0.035, 0.05, 0.07]);
  m.glow.box(-14.4, G + 17.6, 0.02, 14.4, G + 18.6, 0.04, [1.1, 0.3, 0.05]);
  sign('THIS IS', 0, G + 24.6, 0.06, 16, 1.7, '#fff4dc', { lit: false, font: LETTERS });
  sign('THE SWAMP', 0, G + 21.4, 0.06, 26, 3.2, '#d5876a', { lit: false, font: LETTERS });
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    place(m, 38 * i, G, 53 * j, Math.atan2(-i, -j));
    m.steel.tube([[0, 0, 0, 0.35], [0, 26, 0, 0.2]], 8, 0.8);
    m.dark.box(-3, 24, -0.2, 3, 28, 0.2);
    for (let c = -2; c <= 2; c += 1) for (let r = 0; r < 3; r += 1) m.glow.box(c * 1.1 - 0.4, 24.4 + r * 1.2, 0.2, c * 1.1 + 0.4, 25.2 + r * 1.2, 0.3, [2, 1.95, 1.8]);
  });

  goalpost(m, 1);
  goalpost(m, -1);
  bronzeGator(kit, 8, G + 0.95, -64.6, -Math.PI / 2, 3);
  place(m, 8, G, -66.3, N);
  sheet.hang(lines('#2a1c0c', [['BULL GATOR', 0.36, 0.46], ['PLEASE DO NOT CHALLENGE HIM', 0.78, 0.2]], { ink: '#f2dfb0' }), 0, 0.4, 0.05, 2.2, 0.5);
  perimeter(m, world, { style: (side) => ({ E: 'iron', W: 'chain' }[side] || 'wall') });
  backdrop(m, G, [[-20, -104, 60, 20, 15, 'S'], [48, -108, 50, 22, 12, 'S'], [104, -20, 26, 50, 16, 'W'], [106, 48, 26, 40, 13, 'W'],
    [-108, 20, 28, 60, 14, 'E'], [0, 106, 70, 22, 13, 'N'], [-70, 108, 40, 24, 17, 'N']]);
  const { map, mesh } = sheet.mesh();
  kit.own(map);
  kit.add(mesh, { shadow: false }).receiveShadow = true;
}
