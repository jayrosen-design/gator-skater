// Everything there is to see at the skate jam: the course and what is painted on
// it, the stands, the scoreboard and the judges. What lies round the course is
// in possum-town.js.
import { CanvasTexture, SRGBColorSpace } from '../../vendor/three.module.min.js';
import { place } from '../buildings.js';
import { fans } from '../fans.js';
import { perimeter } from '../scenery.js';
import { beam } from '../ways.js';
import { E, N, W } from '../world.js';
import { HAND, placards, words } from './placards.js';
import { drawBanks, drawBowl } from './pour.js';
import { town } from './possum-town.js';

const BLOCK = '"Rubik Distressed", Impact, sans-serif';
const CREAM = '#efe5cf';
const INK = '#211d1c';
export const G = 2.3; // the ground, with the bowl sunk into it

export const LIP = [
  [-23, -5, 0.26, [4.5, 4.5]], [-29.5, -5, 0.74], [-34.5, -8.4, 0.74], [-37, -15.6], [-37, -24.4], [-33.8, -29.6], [-28.2, -32],
  [-22.6, -30.8], [-18.6, -26.6], [-17.4, -19.6, 0.45, [-4.5, 4]], [-17.4, -8.6, 0.74], [-19.4, -6, 0.74],
];
const TIP = -20;
export const POOL = {
  bank: 0.74,
  fill: 1.2,
  tongue: [-15.4, -17],
  side: 12.7,
  floors: [[-5, 1], [-12.5, -18.5]],
  coping: [[...LIP.slice(1, 10).map(([x, z]) => [x, z]), [TIP, -17], [-17.4, -14.4]], [[-17.4, -8.6], [-19.4, -6], [-23, -5]]],
  hole: [...LIP.slice(0, 10).map(([x, z]) => [x, z]), [TIP, -17], [-17.4, -14.4], ...LIP.slice(10).map(([x, z]) => [x, z])],
};
export const SOUTH = {
  edge: [[13, 43.6], [-10, 43.6], [-21, 41], [-28.4, 35], [-31.6, 26.6]], rise: 1.4, run: 2.8, back: [3, 5, 2.4, 1.4], past: 1.4, name: 'South Coping',
};
export const ROLLERS = [[22, 0.36], [17, 0.42], [12, 0.48], [7, 0.54], [2, 0.6]];
export const SLAB = [[-41.5, -34], [41, -34], [41, 2], [30, 12], [19, 17], [19, 44], [12, 46], [-12, 46], [-24, 43], [-31, 36], [-31.6, -2], [-41.5, -4]];
export const WALKS = {
  court: [[19, 16.5], [30, 11.5], [50.6, 13], [50.6, 34], [26, 34], [19, 28]],
  path: [[-30, 3], [-38.6, 3], [-39.6, 10], [-39.6, 36], [-41, 41], [-44, 42.4], [-47, 41]],
};
export const LAMPS = [[-41.6, -35], [40, -36.4], [-34.4, 4], [17.4, 45], [47, 17], [-33.6, 37]];
export const TREES = [['oak', -46.5, -4, 0.9], ['pine', -36, 32, 1.05], ['pine', -47.6, -25, 0.95], ['oak', 31, 40, 1], ['pine', 44, 39, 0.95], ['pine', 24, 31.4, 0.8], ['oak', -35.4, 43, 0.75]];


// ------------------------------------------------------------------- paint
// The way round, for whoever is on for the first time. Broken where there is
// something to ride over.
const LINES = [
  [[0, 2.8], [0, -3]], [[0, -13.4], [0, -18], [0.6, -23], [3.4, -27.6]], [[24, -21.8], [24, -12.8]], [[23.6, -4.4], [21, 2], [15.6, 7.6], [9.6, 11], [5.4, 15], [4, 20], [2.4, 26], [0.6, 32], [-3.6, 37], [-10, 39.4], [-17.6, 37.4], [-23, 32.6], [-25.8, 26.6], [-25.8, 24.4]],
  [[-25.8, -0.4], [-26, -4.4]], [[-16.8, -11.6], [-11.4, -10.2], [-6.4, -8.6]],
];
const STATIONS = [['1', 0, 0.2, 0], ['2', 1.6, -26.6, -0.6], ['3', 6.2, 13.2, 2.6], ['4', -25.4, 27.6, 0.1], ['5', -26, -2.6, 0]];

// A smooth curve through the points, in short steps.
const curve = (pts) => pts.slice(1).flatMap((b, i) => {
  const a = pts[i];
  const [o, c] = [pts[i - 1] || a, pts[i + 2] || b];
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
  return Array.from({ length: n }, (_, k) => {
    const t = k / n;
    return [0, 1].map((j) => 0.5 * (2 * a[j] + (b[j] - o[j]) * t + (2 * o[j] - 5 * a[j] + 4 * b[j] - c[j]) * t * t + (3 * a[j] - o[j] - 3 * b[j] + c[j]) * t ** 3));
  });
});

// The host's face, big enough to see from the top row.
function face({ shape, disc, text }, x, z) {
  const dark = 'rgba(33,29,28,0.85)';
  disc(x, z, 4.7, dark);
  disc(x, z, 4.4, 'rgba(196,86,109,0.75)');
  disc(x, z, 3.6, 'rgba(230,218,192,0.9)');
  [-1, 1].forEach((k) => disc(x + k * 2.3, z - 2.1, 1, dark));
  shape([[x - 2.6, z - 0.7], [x + 2.6, z - 0.7], [x + 0.45, z + 3.2], [x - 0.45, z + 3.2]], 'rgba(244,238,222,0.9)');
  // Out cold: crosses for eyes.
  [-1, 1].forEach((k) => [-1, 1].forEach((j) => shape([[-0.6, -0.42 * j - 0.13], [-0.6, -0.42 * j + 0.13], [0.6, 0.42 * j + 0.13], [0.6, 0.42 * j - 0.13]].map(([i, o]) => [x + k * 1.3 + i, z - 0.5 + o]), dark)));
  disc(x, z + 3.1, 0.5, 'rgba(196,86,109,0.95)');
  text('PLAY DEAD', x, z + 5.7, 1.25, 0, 'rgba(230,218,192,0.75)', HAND);
}

const POOLS = [[-27, -19, 21], [0, -14, 18], [24, -19, 21], [0, 25, 19], [0, 5, 14], [44, -2, 13], [-16, -39, 14], [16, -39, 14], [-44, 20, 12], [-25, 12, 14], [-16, 39, 13], [36, 22, 13], [-40, -38, 10]];

export function paint(brush) {
  const {
    g, L, line, shape, disc, text,
  } = brush;
  // Each part has its own colour: rose for the street, amber in the vert, green for the pump line.
  shape([[11, -22.4], [37.4, -22.4], [37.4, -4], [32, -1.4], [11, -1.4]], 'rgba(176,74,95,0.34)');
  shape([[-8.4, 16], [8.4, 16], [8.4, 34], [-8.4, 34]], 'rgba(199,155,67,0.42)');
  shape([[-29, -1], [-22.6, -1], [-22.6, 25], [-29, 25]], 'rgba(92,126,98,0.6)');
  [-29, -22.6].forEach((x) => line([[x, -1.2], [x, 25.2]], 0.2, 'rgba(230,218,192,0.7)'));
  face(brush, 0, -20.4);
  text('GOOD LUCK, SOFT BELLY', 0, 31.6, 0.8, 0, 'rgba(230,218,192,0.6)', HAND);
  text('SIX STEPS. NO REFUNDS.', 24, -20.9, 0.9, N, 'rgba(230,218,192,0.6)', HAND);
  // One colour all the way round.
  LINES.forEach((pts) => {
    const path = curve(pts);
    for (let i = 0; i + 3 < path.length; i += 5) line(path.slice(i, i + 4), 0.3, 'rgba(150,50,72,0.75)');
  });
  STATIONS.forEach(([n, x, z, yaw]) => {
    disc(x, z, 1.35, 'rgba(33,29,28,0.85)');
    disc(x, z, 1.18, 'rgba(199,155,67,0.95)');
    text(n, x, z + 0.08, 1.7, yaw, 'rgba(33,29,28,0.92)', BLOCK);
  });
  // Where the course ends and the crowd begins.
  line([[-41.5, -33.6], [41.1, -33.6], [41.1, 2]], 0.3, 'rgba(230,218,192,0.8)');
  for (let x = -41; x < 40; x += 1.6) line([[x, -33.6], [x + 0.8, -33.6]], 0.3, 'rgba(176,74,95,0.9)');
  for (let z = -33; z < 1; z += 1.6) line([[41.1, z], [41.1, z + 0.8]], 0.3, 'rgba(176,74,95,0.9)');
  // Bays behind the south bank.
  for (let x = -26; x <= 46; x += 3) line([[x, 48.6], [x, 53.6]], 0.12, 'rgba(230,218,192,0.5)');
  // Pools of light under the lamps, darkness between them.
  const night = document.createElement('canvas');
  night.width = 512;
  night.height = 512;
  const n = night.getContext('2d');
  const k = 512 / 150;
  n.fillStyle = 'rgba(12,13,30,0.52)';
  n.fillRect(0, 0, 512, 512);
  n.globalCompositeOperation = 'destination-out';
  POOLS.forEach(([x, z, r]) => {
    const [cx, cz] = [(x + 75) * k, (z + 75) * k];
    const pool = n.createRadialGradient(cx, cz, 0, cx, cz, r * k);
    pool.addColorStop(0, 'rgba(0,0,0,0.95)');
    pool.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = pool;
    n.fillRect(0, 0, 512, 512);
  });
  g.drawImage(night, 0, 0, L(150), L(150));
}

// --------------------------------------------------------------- the contest
// Rows of planks on a steel frame, going up and back.
function stand(m, seats, cx, cz, yaw, w, rows) {
  place(m, cx, G, cz, yaw);
  for (let r = 0; r < rows; r += 1) {
    const y = 0.55 + r * 0.52;
    const z = -0.4 - r * 1.02;
    m.steel.box(-w / 2, y - 0.07, z - 0.24, w / 2, y, z + 0.14, [0.62, 0.6, 0.55], { bottom: true });
    m.wood.box(-w / 2, y - 0.52, z - 0.76, w / 2, y - 0.46, z - 0.26, 0.5, { bottom: true });
    if (r) m.dark.box(-w / 2, y - 0.46, z + 0.2, w / 2, y - 0.12, z + 0.24, 0.7);
    for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.76) {
      const k = Math.sin(x * 12.9 + r * 78.2 + cx) * 43758.5;
      if (k - Math.floor(k) < 0.84 && Math.abs(Math.abs(x) - w / 6) > 0.55) {
        seats.push([cx + x * Math.cos(yaw) + z * Math.sin(yaw), G + y, cz - x * Math.sin(yaw) + z * Math.cos(yaw), yaw]);
      }
    }
  }
  const back = -0.4 - (rows - 1) * 1.02 - 0.5;
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.round(w / 3)) {
    m.steel.bar([x, 0, back], [x, 0.55 + rows * 0.52 + 0.6, back], 0.07, 0.07, 0.5);
    m.steel.bar([x, 0.1, back], [x, 0.4, 0], 0.06, 0.06, 0.45);
    m.steel.bar([x, 0.4, 0], [x, 0.55 + (rows - 1) * 0.52, back], 0.06, 0.08, 0.45);
  }
  [0.55, 1.05].forEach((h) => m.steel.bar([-w / 2, 0.55 + (rows - 1) * 0.52 + h, back], [w / 2, 0.55 + (rows - 1) * 0.52 + h, back], 0.05, 0.05, 0.55));
}

// The scoreboard reads `world.table`, whatever the contest puts there.
function scoreboard(kit) {
  const { m, world } = kit;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 400;
  const g = canvas.getContext('2d');
  const texture = kit.own(new CanvasTexture(canvas));
  texture.colorSpace = SRGBColorSpace;
  let shown = null;
  const draw = () => {
    const rows = world.table || [];
    const key = rows.map((r) => r.name + r.points).join();
    if (key === shown) return;
    shown = key;
    g.fillStyle = '#0c0b0c';
    g.fillRect(0, 0, 768, 400);
    g.fillStyle = '#c4566d';
    g.fillRect(0, 0, 768, 70);
    g.textBaseline = 'middle';
    g.fillStyle = '#efe5cf';
    g.font = `44px ${HAND}`;
    g.textAlign = 'center';
    g.fillText('POSSUM CREEK SKATE JAM', 384, 38);
    rows.slice(0, 5).forEach((r, i) => {
      const y = 108 + i * 61;
      g.fillStyle = r.you ? '#c79b43' : '#efe5cf';
      if (r.you) g.fillRect(14, y - 28, 740, 56);
      if (r.you) g.fillStyle = '#211d1c';
      g.font = `46px ${BLOCK}`;
      g.textAlign = 'left';
      g.fillText(`${i + 1}  ${r.name}`, 34, y + 3, 480);
      g.textAlign = 'right';
      g.fillText(r.points.toLocaleString('en-US'), 734, y + 3, 220);
    });
    texture.needsUpdate = true;
  };
  draw();
  let wait = 0;
  kit.tick((time, dt) => {
    wait -= dt || 0.016;
    if (wait > 0) return;
    wait = 0.5;
    draw();
  });
  place(m, 0, G, -45.6, 0);
  [-5.4, 5.4].forEach((x) => m.steel.box(x - 0.18, 0, -0.18, x + 0.18, 11.2, 0.18, 0.45));
  m.dark.box(-6.7, 5.4, 0.1, 6.7, 12, 0.5, 1.4, { bottom: true });
  m.wood.box(-6.9, 12, 0, 6.9, 12.5, 0.6, 0.6, { bottom: true });
  kit.panel(texture, 0, 8.7, 0.52, 12.6, 6.3, { lit: true });
  for (let x = -6.4; x <= 6.41; x += 0.8) m.glow.box(x - 0.07, 12.5, 0.2, x + 0.07, 12.66, 0.36, [3, 2.2, 1.1]);
}

function floodlight(kit, x, z) {
  const { m } = kit;
  const yaw = Math.atan2(-x, -6 - z);
  place(m, x, G, z, yaw);
  m.concrete.box(-0.34, 0, -0.34, 0.34, 0.5, 0.34, 0.8);
  m.steel.tube([[0, 0.4, 0, 0.17], [0, 12, 0, 0.1]], 8, 0.5);
  m.steel.box(-1.5, 11.6, -0.1, 1.5, 11.75, 0.1, 0.5, { bottom: true });
  [-1.05, -0.35, 0.35, 1.05].forEach((k) => [11.95, 12.6].forEach((y) => {
    m.dark.box(k - 0.3, y - 0.27, -0.12, k + 0.3, y + 0.27, 0.16, 1.4, { bottom: true });
    m.glow.poly([[k - 0.25, y - 0.22, 0.17], [k + 0.25, y - 0.22, 0.17], [k + 0.25, y + 0.22, 0.17], [k - 0.25, y + 0.22, 0.17]], [5, 4.7, 4]);
  }));
  const cone = beam(kit.scene, x, z, G, G + 12.4, 6.4, 0.9, [0.12, 0.115, 0.1], [0, 1]);
  cone.rotation.set(0.42, yaw, 0, 'YXZ');
  cone.position.set(x + Math.sin(yaw) * 2.6 * -1 + Math.sin(yaw) * 5.1, G + 6.4, z + Math.cos(yaw) * 2.5);
}

// The start: a wooden ramp with a truss over it, and lamps to go by.
function gate({ m }, s) {
  place(m, s.x, 0, s.z, 0);
  const [w, d, h] = [s.w / 2, s.d / 2, s.top];
  m.wood.box(-w, G, -d, w, h - 0.05, d, 0.55, { top: false });
  for (let x = -w; x < w - 0.05; x += 0.36) m.wood.box(x, h - 0.05, -d, x + 0.34, h, d, 0.72 + ((Math.round(x * 9 + 50)) % 4) * 0.06);
  [-1, 1].forEach((k) => {
    const x = k * 2.85;
    [[-0.22, -0.22], [0.22, -0.22], [0.22, 0.22], [-0.22, 0.22]].forEach(([i, j]) => m.steel.box(x + i - 0.035, G, j - 0.035, x + i + 0.035, G + 5, j + 0.035, 0.85));
    for (let y = G + 0.2; y < G + 4.7; y += 0.6) {
      const f = Math.round((y - G) / 0.6) % 2 ? 1 : -1;
      [-0.22, 0.22].forEach((j) => {
        m.steel.bar([x - 0.22 * f, y, j], [x + 0.22 * f, y + 0.6, j], 0.035, 0.035, 0.8);
        m.steel.bar([x + j, y, -0.22 * f], [x + j, y + 0.6, 0.22 * f], 0.035, 0.035, 0.8);
      });
    }
  });
  [G + 4.1, G + 5].forEach((y) => [-0.22, 0.22].forEach((z) => m.steel.box(-3.1, y - 0.04, z - 0.04, 3.1, y + 0.04, z + 0.04, 0.85, { bottom: true })));
  m.dark.box(-2.7, G + 4.14, -0.16, 2.7, G + 4.96, 0.16, 1.2, { bottom: true });
  // Red, red, green.
  [[-0.7, [3, 0.35, 0.2]], [0, [3, 0.35, 0.2]], [0.7, [0.5, 2.6, 0.7]]].forEach(([x, tint]) => [-1, 1].forEach((k) => {
    m.dark.tube([[x, G + 3.86, k * 0.1, 0.17], [x, G + 3.86, k * 0.24, 0.17]], 10, 1.2);
    m.glow.tube([[x, G + 3.86, k * 0.24, 0.12], [x, G + 3.86, k * 0.27, 0.08]], 10, tint);
  }));
  m.dark.box(-1.1, G + 3.64, -0.12, 1.1, G + 4.1, 0.12, 1.2, { bottom: true });
}

// The terrace the street course runs off, faced in block with a poured lid.
function terrace({ m }, s) {
  place(m, s.x, 0, s.z, 0);
  const [w, d, h] = [s.w / 2, s.d / 2, s.top];
  m.block.box(-w, G, -d, w, h - 0.14, d, 0.9, { top: false, foot: 0.75 });
  m.concrete.box(-w, h - 0.14, -d - 0.05, w, h, d + 0.02, 1.02, { bottom: true });
  m.steel.box(-w, h - 0.05, d - 0.02, w, h + 0.008, d + 0.035, 1.1);
}

// A king snake in tiles: red touches black, so it is a friend.
const BANDS = [[0.42, 0.08, 0.05], [0.05, 0.045, 0.05], [0.6, 0.46, 0.14], [0.05, 0.045, 0.05]];
function snake(m, list) {
  list.forEach((s, n) => {
    place(m, s.x, G, s.z, s.yaw);
    const [w, h] = [s.w / 2, s.top - G];
    const row = [[0.4, 0], [0.4, h * 0.7], [0.26, h], [-0.26, h], [-0.4, h * 0.7], [-0.4, 0]];
    for (let u = -w, i = n; u < w - 0.02; u += 0.31, i += 1) {
      const tone = BANDS[[0, 0, 0, 1, 2, 1][i % 6]];
      const [a, b] = [u + 0.008, Math.min(w, u + 0.302)];
      row.slice(1).forEach(([z1, y1], k) => {
        const [z0, y0] = row[k];
        m.paint.poly([[a, y0, z0], [b, y0, z0], [b, y1, z1], [a, y1, z1]], tone.map((v) => v * (0.85 + ((i * 5 + k * 3) % 4) * 0.08)));
      });
    }
  });
  // The head end, chin on the ground.
  place(m, 38.62, G, -9.9, 0.15);
  m.paint.tube([[0, 0.22, -0.4, 0.3], [0, 0.24, 0.1, 0.4], [0, 0.2, 0.6, 0.36], [0, 0.14, 1, 0.2], [0, 0.12, 1.1, 0.06]], 10, BANDS[1]);
  m.paint.tube([[0, 0.25, 0.32, 0.408], [0, 0.23, 0.46, 0.395]], 10, BANDS[2], { cap: false });
  [-1, 1].forEach((k) => m.glow.tube([[k * 0.24, 0.42, 0.72, 0.05], [k * 0.27, 0.45, 0.74, 0.02]], 7, [1.6, 1.2, 0.4]));
  m.paint.poly([[-0.03, 0.03, 1.1], [0.03, 0.03, 1.1], [0.1, 0.03, 1.5], [-0.1, 0.03, 1.5]], [0.5, 0.1, 0.12]);
}

// Boxes to jump: bare sides, a painted lid, and a line along every edge you
// might leave from.
function kickers(m, list) {
  list.forEach((s) => {
    place(m, s.x, G, s.z, 0);
    const [w, d, iw, id, t] = [s.w / 2, s.d / 2, s.w / 2 - s.run, s.d / 2 - s.run, s.top - G];
    [[w, d, iw, id, 1], [-w, -d, -iw, -id, 1]].forEach(([a, b, c, e]) => {
      m.concrete.poly([[-a, 0, b], [a, 0, b], [c, t, e], [-c, t, e]], 1.04);
      m.concrete.poly([[a, 0, b], [a, 0, -b], [c, t, -e], [c, t, e]], 0.86);
      // Chevrons on the two faces to ride at.
      const at = (x, k) => [Math.sign(a) * x, t * k + 0.012, b + (e - b) * k];
      [-1.7, 0, 1.7].forEach((x) => [-1, 1].forEach((j) => {
        const arm = [at(x, 0.62), at(x + j * 0.62, 0.3), at(x + j * 0.62, 0.48), at(x, 0.8)];
        m.concrete.poly(j > 0 ? arm : arm.reverse(), s.tone);
      }));
    });
    m.concrete.poly([[-iw, t, id], [iw, t, id], [iw, t, -id], [-iw, t, -id]], s.tone);
    m.steel.box(-iw, t - 0.03, id - 0.04, iw, t + 0.012, id + 0.02, 1);
    m.steel.box(-iw, t - 0.03, -id - 0.02, iw, t + 0.012, -id + 0.04, 1);
  });
}

// One after another, each a little taller than the last.
function rollers(m, list) {
  list.forEach((s, i) => {
    place(m, s.x, G, s.z, 0);
    const [w, d, iw, id, t] = [s.w / 2, s.d / 2, s.w / 2 - s.run, s.d / 2 - s.run, s.top - G];
    const green = [0.56, 0.7, 0.58];
    m.concrete.poly([[-w, 0.004, d], [w, 0.004, d], [iw, t, id], [-iw, t, id]], green);
    m.concrete.poly([[w, 0.004, -d], [-w, 0.004, -d], [-iw, t, -id], [iw, t, -id]], green);
    m.concrete.poly([[w, 0.004, d], [w, 0.004, -d], [iw, t, -id], [iw, t, id]], 0.9);
    m.concrete.poly([[-w, 0.004, -d], [-w, 0.004, d], [-iw, t, id], [-iw, t, -id]], 0.9);
    m.concrete.poly([[-iw, t, id], [iw, t, id], [iw, t, -id], [-iw, t, -id]], [0.95, 0.88, 0.72]);
    // Arrows up the south side: this way.
    const at = (x, k) => [x, 0.012 + t * k, d - s.run * k];
    [-0.9, 0.9].forEach((x) => m.concrete.poly([at(x - 0.42, 0.2), at(x + 0.42, 0.2), at(x, i % 2 ? 0.86 : 0.8)], [0.95, 0.88, 0.72]));
  });
}

// The judges have a tower of their own, with a lid on it and the best chairs.
function tower({ m }, s, seats) {
  place(m, s.x, 0, s.z, 0);
  const [w, d, h] = [s.w / 2, s.d / 2, s.top];
  [[-w, -d], [w, -d], [w, d], [-w, d]].forEach(([x, z]) => m.steel.tube([[x, G, z, 0.05], [x, h + 2.9, z, 0.045]], 7, 0.85));
  m.plaster.box(-w + 0.06, G, -d + 0.06, w - 0.06, h - 0.2, d - 0.06, [0.22, 0.05, 0.08], { top: false });
  for (let x = -w; x < w - 0.05; x += 0.3) m.wood.box(x, h - 0.08, -d, Math.min(w, x + 0.28), h, d, 0.8, { bottom: true });
  // A desk along the east side, over the course.
  m.wood.box(w - 0.75, h + 0.72, -d + 0.2, w - 0.02, h + 0.79, d - 0.2, 0.95, { bottom: true });
  m.plaster.box(w - 0.08, h, -d + 0.2, w - 0.02, h + 0.72, d - 0.2, [0.62, 0.44, 0.14]);
  const top = h + 2.9;
  const tone = [0.5, 0.15, 0.2];
  [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([i, k], n, all) => {
    const [i1, k1] = all[(n + 1) % 4];
    const eave = [[i * (w + 0.3), top, k * (d + 0.3)], [i1 * (w + 0.3), top, k1 * (d + 0.3)], [0, top + 0.9, 0]];
    m.plaster.poly(eave, tone);
    m.plaster.poly([...eave].reverse(), tone.map((v) => v * 0.5));
  });
  m.glow.box(-0.5, top - 0.12, -0.05, 0.5, top - 0.04, 0.05, [2.6, 2, 1.2], { bottom: true });
  [-1.3, 0, 1.3].forEach((z) => {
    m.dark.box(w - 1.45, h, z - 0.24, w - 0.95, h + 0.44, z + 0.24, 1.2);
    seats.push([s.x + w - 1.15, h + 0.46, s.z + z, E]);
  });
}

// Shell Shock has not left the vert since spring, and has made it nice.
function home(m) {
  const y = G + 4.2 * (1 - Math.cos((80 * Math.PI) / 180));
  place(m, -13.6, y, 30, 0);
  m.paint.tube([[0, 0.12, -1, 0.1], [0, 0.17, -0.8, 0.34], [0, 0.15, 0.4, 0.33], [0, 0.12, 0.7, 0.2]], 8, [0.16, 0.24, 0.32]);
  m.plaster.box(-0.3, 0.02, 0.56, 0.3, 0.2, 0.95, [0.7, 0.66, 0.56]);
  m.wood.box(0.5, 0, 0.5, 0.95, 0.4, 0.95, 0.8);
  m.glow.tube([[0.72, 0.4, 0.72, 0.06], [0.72, 0.62, 0.72, 0.09]], 8, [2.2, 1.4, 0.5]);
  m.steel.tube([[0.6, 0.4, 0.86, 0.035], [0.6, 0.5, 0.86, 0.035]], 7, 1);
  // Rails at the backs of both decks.
  [-1, 1].forEach((k) => {
    place(m, k * 14.45, y, 25, 0);
    [0.55, 1.05].forEach((h) => m.steel.tube([[0, h, -9, 0.03], [0, h, 9, 0.03]], 6, 0.9));
    for (let z = -9; z <= 9; z += 2.25) m.steel.tube([[0, 0, z, 0.03], [0, 1.05, z, 0.03]], 6, 0.85);
  });
}

function speakers(m, x, z, yaw) {
  place(m, x, G, z, yaw);
  [0, 1.25].forEach((y) => {
    m.dark.box(-0.7, y, -0.5, 0.7, y + 1.2, 0.5, 1.7, { bottom: true });
    m.steel.tube([[0, y + 0.6, 0.5, 0.42], [0, y + 0.6, 0.54, 0.42]], 16, 0.35);
    m.dark.tube([[0, y + 0.6, 0.53, 0.33], [0, y + 0.6, 0.46, 0.1]], 16, 0.8);
  });
}

// Bulbs strung from one [x, y, z] to the next.
export function bulbs(m, points, sag) {
  place(m, 0, 0, 0, 0);
  points.slice(1).forEach((b, j) => {
    const a = points[j];
    const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.5);
    let last = null;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const p = a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? Math.sin(t * Math.PI) * sag : 0));
      if (last) m.dark.bar(last, p, 0.02, 0.02, 0.6);
      if (i % 2) m.glow.box(p[0] - 0.06, p[1] - 0.17, p[2] - 0.06, p[0] + 0.06, p[1] - 0.02, p[2] + 0.06, [[2.6, 1.6, 0.6], [2.4, 0.7, 0.8], [1, 1.9, 1.7]][(i >> 1) % 3], { bottom: true }); // eslint-disable-line no-bitwise
      last = p;
    }
  });
}

const banner = (name, paper, ink) => words(paper, [[name, 0.74, 0.55, ink, BLOCK]]);
const ADS = [['SWAMP WAX', '#5a1f2b', CREAM], ['GATOR GRIP', '#c79b43', INK], ['BELLY DOWN', '#2f4450', CREAM], ['ROADKILL CAFE', '#5f6e3f', CREAM], ['LOW BEARINGS', '#cfc3a4', INK], ['NO REFUNDS', '#5a1f2b', CREAM]];

// Every board and banner, on one sheet.
function boards(kit, extra) {
  const ad = (i, x, y, z, yaw, w, h) => ({ at: [x, y, z, yaw], size: [w, h], fine: 0.5, draw: banner(...ADS[i % 6]) });
  placards(kit, [
    ...[-21.6, -10.8, 0, 10.8, 21.6].map((x, i) => ad(i, x, G + 0.08, -37.9, 0, 9.6, 0.86)),
    ...[-10, 2].map((z, i) => ad(i + 4, 43.04, G + 0.08, z - 2 + i * 4, W, 9.6, 0.86)),
    ...[-6, 6].map((x, i) => ad(i + 1, 24 + x, G + 0.16, -32.06, N, 8.4, 0.8)),
    { at: [0, G + 4.16, 9.48, 0], size: [5.3, 0.78], draw: words(INK, [['POSSUM CREEK SKATE JAM', 0.66, 0.54, CREAM, HAND]]) },
    { at: [0, G + 4.16, 9.12, N], size: [5.3, 0.78], draw: words('#8f2f45', [['THIS WAY BACK TO THE START', 0.56, 0.54, CREAM, HAND]]) },
    { at: [-42.17, G + 0.5, 7.2, E], size: [4, 3], fine: 0.6, draw: words('#4a1420', [['JUDGES', 0.34, 0.34, CREAM, BLOCK], ['Bribes at the back', 0.15, 0.72, '#c79b43', HAND]]) },
    ...['10', '10', '4'].map((n, i) => ({ at: [-42.16, G + 4.6, 8.5 - i * 1.3, E], size: [0.5, 0.6], draw: words(CREAM, [[n, 0.8, 0.54, INK, BLOCK]]) })),
    { at: [-27, 0.012, -24.6, N], size: [11, 3], flat: true, fine: 0.5, draw: words('rgba(0,0,0,0)', [['8 FEET', 0.9, 0.55, '#aebcb4', BLOCK]]) },
    { at: [-27.4, 1.012, -10.1, 0], size: [6.4, 1.6], flat: true, fine: 0.5, draw: words('rgba(0,0,0,0)', [['3 FEET', 0.9, 0.55, '#aebcb4', BLOCK]]) },
    { at: [14.58, G + 0.7, 25, E], size: [12, 2.2], fine: 0.4, draw: words('#8f2f45', [['ADULTS MUST BE ACCOMPANIED', 0.34, 0.33, CREAM, BLOCK], ['BY A TURTLE', 0.34, 0.72, '#c79b43', BLOCK]]) },
    { at: [-14.58, G + 0.7, 25, W], size: [12, 2.2], fine: 0.4, draw: words('#2f4450', [['SHELL SHOCK, PLEASE COME HOME', 0.34, 0.38, CREAM, HAND], ['your mother', 0.24, 0.76, '#c79b43', HAND]]) },
    ...extra,
  ]);
}

export function dress(kit, world) {
  const { m } = kit;
  const all = (look) => world.solids.filter((s) => s.look === look);
  const seats = [];
  drawBowl(kit, LIP, G, POOL);
  drawBanks(kit, SOUTH.edge, G, SOUTH);
  all('terrace').forEach((s) => terrace(kit, s));
  all('gate').forEach((s) => gate(kit, s));
  all('box').forEach((s) => tower(kit, s, seats));
  snake(m, all('snake'));
  kickers(m, all('kicker'));
  rollers(m, all('roller'));
  home(m);
  stand(m, seats, 0, -38.2, 0, 53, 5);
  stand(m, seats, 43.4, -2, W, 27, 4);
  scoreboard(kit);
  LAMPS.forEach(([x, z]) => floodlight(kit, x, z));
  [[-28.4, 0.35], [28.4, -0.35]].forEach(([x, yaw]) => speakers(m, x, -38.4, yaw));
  const lamp = ([x, z]) => [x, G + 8.4, z];
  bulbs(m, [LAMPS[0], LAMPS[2], LAMPS[5]].map(lamp), 2.2);
  bulbs(m, [LAMPS[1], LAMPS[4], LAMPS[3]].map(lamp), 2.2);
  perimeter(m, world, { style: (at) => (at === 'W' ? 'rustic' : 'chain') });
  boards(kit, town(kit, world, seats));
  fans(kit, seats);
}
