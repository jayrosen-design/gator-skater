// What the central campus looks like, zone by zone: paint on the ground, the
// fronts of the two old halls, and the furniture of each place.
import {
  buildLandmarks, dormer, face, flat, flatRoof, gable, gableEnd, gothicWindow, place, windowWall,
} from '../buildings.js';
import { chair } from '../interiors.js';
import { bikeRack, bluePhone, tent } from '../scenery.js';
import { mulberry } from '../textures.js';
import { E, N, S, W } from '../world.js';
import {
  BLOCK, HAND, Sheet, lines,
} from './sheet.js';

const YELLOW = [0.95, 0.58, 0.02];
const NAVY = [0.055, 0.092, 0.135];
const RUST = [0.46, 0.14, 0.06];
const BONE = [0.66, 0.6, 0.48];
const PINK = [0.5, 0.11, 0.16];
const MOSS = [0.2, 0.25, 0.1];
const BRONZE = [0.3, 0.2, 0.09];
const CLOTH = [[0.24, 0.05, 0.05], [0.05, 0.1, 0.2], [0.32, 0.24, 0.1], [0.08, 0.16, 0.1], [0.4, 0.36, 0.28], [0.25, 0.1, 0.16]];
const LAMP = [2.4, 1.75, 0.95];

// ------------------------------------------------------------ on the ground
// The republics of 1931, one oak planted for each.
const REPUBLICS = ['ARGENTINA', 'BOLIVIA', 'BRAZIL', 'CHILE', 'COLOMBIA', 'COSTA RICA', 'CUBA', 'DOMINICAN REP.', 'ECUADOR', 'EL SALVADOR', 'GUATEMALA',
  'HAITI', 'HONDURAS', 'MEXICO', 'NICARAGUA', 'PANAMA', 'PARAGUAY', 'PERU', 'UNITED STATES', 'URUGUAY', 'VENEZUELA'];

export function paint({
  g, X, L, rect, line, disc, text,
}) {
  const WHITE = 'rgba(226,219,200,0.86)';
  const MUSTARD = 'rgba(196,150,62,0.86)';
  const CHALK = 'rgba(236,232,220,0.62)';
  const SPRAY = 'rgba(196,86,109,0.85)';
  // Words read by somebody heading `yaw`.
  const words = (string, x, z, h, yaw, ink, font) => text(string, x, z, h, yaw - Math.PI, ink, font);
  // Where years of wheels have polished a line dark.
  const track = (points) => [0.9, 0.5].forEach((wide) => line(points, wide, 'rgba(48,40,34,0.13)'));
  const arrow = (x, z, yaw, size, ink) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (u, v) => [x + s * v * size - c * u * size, z + c * v * size + s * u * size];
    line([at(0, -1), at(0.05, 0.9)], 0.24, ink);
    line([at(-0.55, 0.3), at(0.05, 1), at(0.5, 0.25)], 0.24, ink);
  };
  track([[-28.4, -39], [-25, -33], [-6, -11], [0, -5], [6, 1], [26, 21], [28, 40]]);
  track([[-54, -5], [54, -5]]);
  track([[-40, -37], [36, -37.1]]);
  track([[-54, 42], [-28, 42.1], [-10, 42], [8, 43.6], [36, 42.4]]);
  track([[-50, 42.6], [-36, 52], [-20, 62.5]]);
  track([[-30, 27.6], [22, 27.6]]);
  [[-46.6, 20, -30], [47.3, 20, -29]].forEach(([x, a, b]) => track([[x, a], [x, b]]));

  // The hub: a name for every oak.
  REPUBLICS.forEach((name, i) => {
    const a = (i / REPUBLICS.length) * Math.PI * 2;
    words(name, Math.sin(a) * 6.98, -5 + Math.cos(a) * 6.98, 0.4, a + Math.PI, 'rgba(70,56,44,0.8)');
  });

  // Union Road: dashes down the middle, a crossing at every door.
  for (let x = -57; x < 58; x += 6) {
    if (![-42, 0, 28].some((c) => Math.abs(x + 1.4 - c) < 6)) line([[x, 33.6], [x + 2.8, 33.6]], 0.14, MUSTARD);
  }
  [[-42, 6], [0, 6], [28, 8.6]].forEach(([c, w]) => {
    for (let x = c - w / 2; x < c + w / 2; x += 1.1) rect(x, 31, x + 0.6, 36.2, WHITE);
  });
  [[-51, 32.1, -Math.PI / 2], [38, 35.1, Math.PI / 2], [12, 35.1, Math.PI / 2]].forEach(([x, z, yaw]) => words('SLOW', x, z, 1.5, yaw, WHITE, BLOCK));
  [[-24.6, 30.9], [7.6, 36.4], [46.2, 30.9]].forEach(([x, z]) => {
    rect(x - 0.45, z - 0.2, x + 0.45, z + 0.2, 'rgba(18,16,15,0.95)');
    for (let i = -3; i <= 3; i += 1) rect(x + i * 0.13 - 0.03, z - 0.2, x + i * 0.13 + 0.03, z + 0.2, 'rgba(96,88,80,0.95)');
  });

  // The service road: no parking, and everybody has.
  [-49.4, -49.75].forEach((x) => {
    line([[x, -44], [x, -9]], 0.12, MUSTARD);
    line([[x, -1], [x, 29]], 0.12, MUSTARD);
  });
  for (let z = -34; z < -21; z += 2) line([[-55, z + 1.6], [-51.4, z]], 0.14, MUSTARD);
  words('KEEP CLEAR', -50.9, -27.8, 0.9, Math.PI, MUSTARD, BLOCK);
  words('DELIVERIES', 10.9, -51, 0.8, Math.PI, MUSTARD, BLOCK);
  [[-52.6, 19.4, 0.9], [-50.8, 12, 0.5], [-52, -40, 0.7], [10.2, -62, 0.6], [22, 34.6, 0.6]].forEach(([x, z, r]) => {
    [1, 0.7, 0.4].forEach((k) => disc(x + k * 0.1, z, r * k, 'rgba(20,18,18,0.16)'));
  });

  // Chalk: clubs, sums, and somebody's gator.
  words('CLUB FAIR', -20.5, 45.6, 0.85, 0, CHALK, HAND);
  words('TODAY!', -20.5, 46.7, 0.7, 0, CHALK, HAND);
  words('SPEAK UP', -19.4, 58.1, 0.8, 0, CHALK, HAND);
  words('FREE HUGS', -53.6, 60, 0.75, Math.PI / 2, CHALK, HAND);
  words('RETURNS ↑', -39.4, -43, 0.62, Math.PI, CHALK, HAND);
  [0, 1, 2, 3, 4, 5].forEach((i) => {
    g.strokeStyle = CHALK;
    g.lineWidth = L(0.07);
    (i % 3 === 1 ? [-0.38, 0.38] : [0]).forEach((k) => {
      g.strokeRect(X(28 + k - 0.36), X(-41.8 + i * 0.76), L(0.72), L(0.72));
    });
  });
  // And the crew, who know the lines.
  arrow(-25.4, -36.4, 0.62, 1, SPRAY);
  arrow(-30.6, 42, Math.PI / 2, 0.8, SPRAY);
  arrow(-33.4, 54.2, 0.98, 0.8, SPRAY);
  arrow(-56.5, 33.4, Math.PI, 0.9, SPRAY);
  words('SEND IT', 5.6, 27.6, 0.8, -Math.PI / 2, SPRAY, HAND);
}

// ------------------------------------------------------------ small things
const wallLamp = (m, x, y) => {
  m.dark.box(x - 0.05, y - 0.3, 0, x + 0.05, y + 0.12, 0.09);
  m.dark.bar([x, y + 0.08, 0.05], [x, y + 0.14, 0.34], 0.04, 0.04);
  m.glow.tube([[x, y - 0.16, 0.34, 0.09], [x, y + 0.06, 0.34, 0.13]], 8, LAMP);
  m.dark.tube([[x, y + 0.06, 0.34, 0.17], [x, y + 0.2, 0.34, 0.03]], 8, 1, { cap: false });
};

const downpipe = (m, x, h) => {
  m.dark.tube([[x, 0.25, 0.12, 0.06], [x, h, 0.12, 0.06]], 6, 1.5, { cap: false });
  m.dark.box(x - 0.18, h, 0.02, x + 0.18, h + 0.32, 0.26, 1.5, { bottom: true });
  [0.3, 0.62].forEach((k) => m.dark.box(x - 0.1, h * k, 0, x + 0.1, h * k + 0.07, 0.19, 1.6));
};

// Books, more or less in a pile.
const books = (m, x, y, z, n, rand) => {
  for (let i = 0; i < n; i += 1) {
    const [dx, dz] = [(rand() - 0.5) * 0.08, (rand() - 0.5) * 0.06];
    const [w, d] = [0.11 + rand() * 0.03, 0.08 + rand() * 0.02];
    m.paint.box(x + dx - w, y + i * 0.05, z + dz - d, x + dx + w, y + i * 0.05 + 0.044, z + dz + d, CLOTH[Math.floor(rand() * CLOTH.length)]);
  }
};

// A library trolley with two sloping shelves, along local x.
const trolley = (m, rand) => {
  [-0.5, 0.5].forEach((x) => {
    m.steel.box(x - 0.02, 0.12, -0.22, x + 0.02, 1.05, 0.22, 0.6);
    [-0.18, 0.18].forEach((z) => m.dark.tube([[x - 0.03, 0.07, z, 0.07], [x + 0.03, 0.07, z, 0.07]], 7, 1));
  });
  [0.3, 0.75].forEach((y) => {
    m.steel.box(-0.5, y, -0.2, 0.5, y + 0.03, 0.2, 0.7, { bottom: true });
    for (let x = -0.45; x < 0.4; x += 0.09) m.paint.box(x, y + 0.03, -0.15, x + 0.07, y + 0.22 + rand() * 0.08, 0.1, CLOTH[Math.floor(rand() * CLOTH.length)]);
  });
};

// Creeper up a wall, leaf by leaf: ragged at the top, trimmed round whatever
// `window(x, y)` says is glass, and out over anything that `stands` proud.
const ivy = ({ m, high }, x0, x1, top, seed, window, stands = () => 0) => {
  const rand = mulberry(seed);
  const step = high ? 0.42 : 0.84;
  for (let x = x0; x < x1; x += step) {
    const k = Math.sin((Math.PI * (x - x0 + 0.4)) / (x1 - x0 + 0.8));
    const climb = top * k ** 0.6 * (0.72 + 0.2 * Math.sin(x * 1.7 + seed) + 0.14 * Math.sin(x * 4.1));
    for (let y = 0.1; y < climb + rand() * 0.9; y += step) {
      const [px, py] = [x + (rand() - 0.5) * 0.3, y + (rand() - 0.5) * 0.3];
      if (!window(px, py)) {
        const z = 0.04 + stands(px) + rand() * 0.1;
        const r = step * (0.62 + rand() * 0.35);
        const g = (0.62 + rand() * 0.5) * (0.8 + (0.35 * y) / top);
        const spin = rand() * 6;
        m.hedge.poly([0, 1, 2, 3, 4].map((n) => [px + Math.cos(spin + n * 1.257) * r, Math.max(0, py + Math.sin(spin + n * 1.257) * r * 1.1), z]), [g * 0.85, g, g * 0.7]);
      }
    }
  }
};

// Iron railings between brick piers, from one point to another.
export const railings = (m, [ax, az], [bx, bz], high, y = 0) => {
  const len = Math.hypot(bx - ax, bz - az);
  place(m, (ax + bx) / 2, y, (az + bz) / 2, Math.atan2(az - bz, bx - ax));
  const n = Math.max(1, Math.round(len / 4.4));
  for (let i = 0; i <= n; i += 1) {
    const x = -len / 2 + (len * i) / n;
    m.brickOld.box(x - 0.24, 0, -0.24, x + 0.24, 1.9, 0.24, 1, { top: false });
    m.stone.box(x - 0.31, 1.9, -0.31, x + 0.31, 2.04, 0.31, 1, { bottom: true });
    m.stone.tube([[x, 2.04, 0, 0.2], [x, 2.2, 0, 0.22], [x, 2.38, 0, 0.05]], 7, 0.95, { cap: false });
  }
  m.brickOld.box(-len / 2, 0, -0.16, len / 2, 0.42, 0.16, 1, { top: false });
  m.stone.box(-len / 2, 0.42, -0.2, len / 2, 0.5, 0.2);
  [0.62, 1.62].forEach((h) => m.dark.box(-len / 2, h, -0.02, len / 2, h + 0.05, 0.02, 1, { bottom: true }));
  for (let x = -len / 2 + 0.3; x < len / 2; x += high ? 0.17 : 0.34) m.dark.box(x - 0.012, 0.5, -0.012, x + 0.012, 1.8, 0.012);
};

// ----------------------------------------------------- the library's porch
function porch({ m }, sheet, s) {
  const rand = mulberry(12);
  place(m, s.x, 0, s.z, 0);
  const [hw, hd] = [s.w / 2, s.d / 2];
  m.concrete.box(-hw, 0, -hd, hw, 1.34, hd, 0.86, { top: false, foot: 0.7 });
  m.stone.box(-hw, 1.34, -hd, hw + 0.04, 1.492, hd + 0.06, 0.92, { bottom: true });
  // Two-metre slabs, each cut from a different block.
  for (let i = 0; i < 30; i += 1) {
    for (let j = 0; j < 5; j += 1) {
      const [x, z] = [-hw + i * 2, -hd + j * 2];
      const k = 0.94 + rand() * 0.12 - (rand() < 0.06 ? 0.16 : 0);
      m.stone.poly([[x + 0.02, 1.5, z + 1.98], [x + 1.98, 1.5, z + 1.98], [x + 1.98, 1.5, z + 0.02], [x + 0.02, 1.5, z + 0.02]], [k, k * 0.98, k * 0.94]);
    }
  }
  // The way to go, for anybody new here.
  const y = 1.508;
  m.paint.poly([[-3.1, y, 1.5], [-2.7, y, 1.5], [-2.7, y, -0.6], [-3.1, y, -0.6]], PINK);
  m.paint.poly([[-3.7, y, 1.3], [-2.9, y, 2.5], [-2.1, y, 1.3], [-2.9, y, 1.7]], PINK);

  // The canopy over the doors, on four slim columns.
  place(m, s.x, 1.5, -53.5, 0);
  m.stone.box(-10.6, 4.55, -2.4, 10.6, 4.86, 0.7, 0.96, { bottom: true });
  m.steel.box(-10.62, 4.5, 0.66, 10.62, 4.9, 0.74, 0.6, { bottom: true });
  [-10, -5.2, 5.2, 10].forEach((x) => {
    m.steel.tube([[x, 0, 0, 0.17], [x, 4.55, 0, 0.17]], 12, 0.9, { cap: false });
    m.dark.tube([[x, 0, 0, 0.24], [x, 0.09, 0, 0.24]], 12, 1.3);
  });
  for (let x = -8.4; x < 9; x += 3.36) m.glow.box(x - 0.16, 4.52, -1.2, x + 0.16, 4.55, -0.88, [2.2, 2, 1.6], { bottom: true });
  // Doors in the glass, and a mat to wipe your belly on.
  [-1.5, 1.5].forEach((x) => {
    m.steel.box(x - 1.1, 0, -2.44, x + 1.1, 2.5, -2.36, 0.5);
    [-0.52, 0.52].forEach((k) => {
      m.glass.box(x + k - 0.46, 0.12, -2.4, x + k + 0.46, 2.36, -2.33, 1.5);
      m.steel.box(x + k * 0.3 - 0.03, 0.9, -2.34, x + k * 0.3 + 0.03, 1.5, -2.27, 1);
    });
  });
  m.dark.box(-2.4, 0, -2.1, 2.4, 0.02, -0.7, 1.6);

  // The returns, which are full.
  place(m, -40, 1.5, -54.55, 0);
  m.paint.box(-1.8, 0, -1.1, 1.8, 1.4, 0, NAVY);
  m.steel.box(-1.85, 1.4, -1.12, 1.85, 1.46, 0.04, 0.8, { bottom: true });
  [-0.85, 0.85].forEach((x) => {
    m.dark.box(x - 0.6, 0.82, 0, x + 0.6, 1.08, 0.03, 0.5);
    m.steel.box(x - 0.66, 1.08, 0, x + 0.66, 1.13, 0.12, 0.9, { bottom: true });
  });
  sheet.hang(lines('#0e1722', [['BOOK RETURN', 0.5, 0.62]], { font: BLOCK }), 0, 0.52, 0.02, 2.6, 0.34);
  sheet.hang(lines('#d9cfb6', [['FULL.', 0.3, 0.42, '#7a2c1c'], ['TRY HARDER', 0.72, 0.24, '#2b2725']], { font: HAND }), 0.95, 1.12, 0.06, 0.62, 0.5, { dense: 200 });
  [[-1.62, 0.3, 14], [-1.2, 0.42, 6], [-0.6, 0.35, 4], [0.1, 0.45, 3], [1.55, 0.35, 9]].forEach(([x, z, n]) => books(m, x, 0, z, n, rand));
  [[-1.2, 1.46, 5], [-0.7, 1.46, 8]].forEach(([x, h, n]) => books(m, x, h, -0.5, n, rand));
  [[-43.4, -54.6, 0.2], [-14.4, -54.9, -0.1]].forEach(([x, z, yaw]) => {
    place(m, x, 1.5, z, yaw);
    trolley(m, rand);
  });
}

function parasol({ m }, s, i) {
  place(m, s.x, 1.5, s.z, 0);
  m.steel.tube([[0, 0, 0, 0.3], [0, 0.04, 0, 0.3], [0, 0.05, 0, 0.03], [0, 2.5, 0, 0.03]], 10, 0.7);
  m.steel.tube([[0, 0.72, 0, 0.48], [0, 0.76, 0, 0.48]], 16, 0.9);
  const tint = i ? NAVY : RUST;
  for (let k = 0; k < 8; k += 1) {
    const [a, b] = [k, k + 1].map((n) => (n / 8) * Math.PI * 2);
    const p = [[Math.cos(b) * 1.5, 2.1, Math.sin(b) * 1.5], [Math.cos(a) * 1.5, 2.1, Math.sin(a) * 1.5], [0, 2.62, 0]];
    m.plaster.poly(p, k % 2 ? tint : BONE);
    m.plaster.poly([p[1], p[0], [0, 2.6, 0]], (k % 2 ? tint : BONE).map((v) => v * 0.55));
  }
  [0.7, 2.6, 4.9].forEach((a) => {
    const [x, z] = [Math.cos(a) * 0.95, Math.sin(a) * 0.95];
    m.steel.tube([[x, 0, z, 0.15], [x, 0.03, z, 0.03], [x, 0.44, z, 0.03], [x, 0.45, z, 0.18], [x, 0.49, z, 0.18]], 9, 0.6);
  });
}

// ------------------------------------------------------- book drop alley
function alley(kit, sheet) {
  const { m } = kit;
  const rand = mulberry(8);
  // An arch from one library to the other, so you know you are leaving.
  place(m, 8, 0, -58.6, 0);
  const arch = [[4, 0], [3.8, 3.3], [3.5, 4.3], [2.9, 5.2], [2, 5.95], [1, 6.4], [0, 6.6]];
  const points = [...arch, ...arch.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  [0.7, -0.7].forEach((z) => {
    for (let i = 0; i < points.length - 1; i += 1) {
      const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
      const wall = [[bx, by, z], [ax, ay, z], [ax, 8.8, z], [bx, 8.8, z]];
      m.brickOld.poly(z > 0 ? wall : wall.reverse());
      const ring = [[bx, by, z * 1.08], [ax, ay, z * 1.08], [ax * 1.09, ay + 0.34, z * 1.08], [bx * 1.09, by + 0.34, z * 1.08]];
      m.stone.poly(z > 0 ? ring : ring.reverse());
    }
  });
  for (let i = 0; i < points.length - 1; i += 1) {
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    m.stone.poly([[ax, ay, 0.76], [bx, by, 0.76], [bx, by, -0.76], [ax, ay, -0.76]], 0.62);
  }
  m.stone.box(-4, 8.8, -0.9, 4, 9.15, 0.9, 1, { bottom: true });
  [-3, -1, 1, 3].forEach((x) => m.stone.box(x - 0.55, 9.15, -0.5, x + 0.55, 9.8, 0.5, 0.95));
  sheet.hang(lines(null, [['QUIET, PLEASE', 0.5, 0.8, '#e9e1cc']]), 0, 7.55, 0.72, 4.6, 0.5);

  // The dock: rubber bumpers, a striped edge, and a door that is always half up.
  place(m, 5.3, 0, -62.5, 0);
  m.concrete.box(-1.3, 0, -8.5, 1.3, 1.5, 8.5, 0.9, { foot: 0.7 });
  for (let z = -8.4; z < 8.4; z += 0.8) m.paint.box(1.12, 1.5, z, 1.31, 1.504, z + 0.4, YELLOW);
  for (let z = -7; z < 8.4; z += 2.6) m.dark.box(1.3, 0.75, z, 1.42, 1.3, z + 0.34, 1.2);
  place(m, 4, 1.5, -63.4, E);
  m.steel.box(-1.7, 0, 0, 1.7, 3.2, 0.06, 0.5);
  m.dark.box(-1.5, 0, 0.05, 1.5, 1, 0.07, 0.5);
  for (let y = 1; y < 3; y += 0.2) m.steel.box(-1.5, y, 0.05, 1.5, y + 0.17, 0.1, 0.8, { bottom: true });
  sheet.hang(lines('#c99c40', [['RETURNS', 0.36, 0.42, '#1c1817'], ['THIS WAY UP. MOSTLY.', 0.76, 0.2, '#1c1817']], { font: BLOCK }), 0, 3.6, 0.04, 2.4, 0.62);
  wallLamp(m, 2.5, 3.2);
  downpipe(m, 4.3, 12);
  // Crates of the things.
  place(m, 4.55, 1.5, -69.4, 0);
  [[-0.5, 0, -1.3, 0.9], [-0.5, 0, 0.1, 1], [-0.42, 0.56, -1.1, 0.8]].forEach(([x, y, z, k]) => {
    m.wood.box(x, y, z, x + 0.95, y + 0.55, z + 1.15, 0.62 * k, { bottom: true });
    [0.05, 0.42].forEach((h) => m.wood.box(x - 0.02, y + h, z - 0.02, x + 0.97, y + h + 0.09, z + 1.17, 0.46 * k));
  });
  books(m, 0, 1.12, -0.4, 6, rand);
  place(m, 4.5, 1.5, -60.6, E);
  trolley(m, rand);

  // Smathers' side: pipes, a lamp, and steam from the basement.
  place(m, 12, 0, -64, W);
  downpipe(m, -8.6, 11.6);
  wallLamp(m, 2.4, 3.1);
  m.dark.box(-7.4, 0.3, 0, -6, 1, 0.06, 1.4);
  for (let y = 0.36; y < 1; y += 0.1) m.steel.box(-7.36, y, 0.05, -6.04, y + 0.04, 0.09, 0.5, { bottom: true });
  // The far end is a gate, and it is shut.
  railings(m, [4, -71.4], [12, -71.4], kit.high);
  [3.6, 12.3].forEach((x) => {
    place(m, x, 0, -44.6, 0);
    m.dark.tube([[0, 0, 0, 0.11], [0, 0.86, 0, 0.1], [0, 0.95, 0, 0.13], [0, 1.06, 0, 0.04]], 9, 1.2);
    m.paint.tube([[0, 0.68, 0, 0.112], [0, 0.78, 0, 0.11]], 9, BONE, { cap: false });
  });
}

// -------------------------------------------------- Smathers and its corner
function smathersFront({ m, high }, sheet, catalogue) {
  place(m, 37, 0, -54, 0);
  const pane = (x, y) => {
    const off = Math.abs((((x + 25) * 9) / 50) % 1 - 0.5) * (50 / 9);
    return (off < 1.45 && y > 4.3) || (off < 1.2 && y > 1.5 && y < 3.8);
  };
  const buttress = (x) => (Math.abs((((x + 25) * 9) / 50 + 0.5) % 1 - 0.5) * (50 / 9) < 0.55 ? 0.8 : 0);
  ivy({ m, high }, -24.6, -14.6, 9.6, 5, pane, buttress);
  ivy({ m, high }, 18.6, 24.8, 7, 11, pane, buttress);
  [-2.9, 2.9].forEach((x) => wallLamp(m, x, 3.9));
  downpipe(m, -8.9, 9.4);
  sheet.hang(lines('#3b2f22', [['SMATHERS LIBRARY', 0.2, 0.17], ['BUILT 1925', 0.45, 0.13], ['THE READING ROOM IS UPSTAIRS.', 0.65, 0.09], ['WHISPER.', 0.82, 0.09]], { ink: '#d8bd84', edge: '#d8bd84' }), 4.2, 2, 0.12, 1.1, 0.8, { dense: 190 });

  // The card catalogue, put out for whoever wants it.
  const s = catalogue;
  place(m, s.x, 0, s.z, 0);
  const drawers = (g, w, h) => {
    g.fillStyle = '#6d4526';
    g.fillRect(0, 0, w, h);
    const [cols, rows] = [6, 4];
    for (let i = 0; i < cols; i += 1) {
      for (let j = 0; j < rows; j += 1) {
        const [x, y, cw, ch] = [(i + 0.06) * (w / cols), (j + 0.08) * (h / rows), (w / cols) * 0.88, (h / rows) * 0.84];
        g.fillStyle = (i * 5 + j * 3) % 7 === 2 ? '#7d5330' : '#8a5e38';
        g.fillRect(x, y, cw, ch);
        g.fillStyle = 'rgba(30,16,8,0.5)';
        g.fillRect(x, y + ch - 2, cw, 2);
        g.fillStyle = '#e2d6b8';
        g.fillRect(x + cw * 0.28, y + ch * 0.2, cw * 0.44, ch * 0.24);
        g.fillStyle = '#c59a4a';
        g.fillRect(x + cw * 0.4, y + ch * 0.56, cw * 0.2, ch * 0.2);
      }
    }
  };
  let picture = drawers;
  for (let i = 0; i < 4; i += 1) {
    const x = -s.w / 2 + 0.8 + i * 1.6;
    m.wood.box(x - 0.79, 0.1, -0.34, x + 0.79, s.top, 0.34, 0.52);
    m.wood.box(x - 0.8, 0, -0.32, x + 0.8, 0.1, 0.32, 0.3);
    m.wood.box(x - 0.8, s.top - 0.05, -0.36, x + 0.8, s.top + 0.005, 0.36, 0.7, { bottom: true });
    place(m, s.x, 0, s.z, 0);
    picture = sheet.hang(picture, x, 0.5, 0.345, 1.5, 0.74, { dense: 160 });
    place(m, s.x, 0, s.z, Math.PI);
    sheet.hang(picture, x, 0.5, 0.345, 1.5, 0.74);
    place(m, s.x, 0, s.z, 0);
  }
  sheet.hang(lines('#b08a5a', [['FREE', 0.34, 0.5, '#1c1817'], ['ONE CAREFUL OWNER', 0.76, 0.17, '#1c1817']], { font: HAND }), -1.62, 0.5, 0.37, 0.95, 0.55, { dense: 160 });
  // One drawer left open, and what fell out of it.
  m.wood.box(1.9, 0.52, 0.34, 2.12, 0.68, 0.78, 0.6, { bottom: true });
  const rand = mulberry(3);
  for (let i = 0; i < (high ? 26 : 8); i += 1) {
    const [x, z, a] = [1.9 + (rand() - 0.4) * 2, 0.7 + rand() ** 2 * 1.8, rand() * 3];
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const at = (u, v) => [x + (u * c - v * d) * 0.07, 0.012, z + (u * d + v * c) * 0.05];
    m.plaster.poly([at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], [0.6, 0.55, 0.42]);
  }

  // The reading garden: a sundial that is right twice a day, clouds permitting.
  place(m, 53.5, 0, -45.4, 0.3);
  m.stone.tube([[0, 0, 0, 0.55], [0, 0.14, 0, 0.55], [0, 0.15, 0, 0.3], [0, 0.95, 0, 0.22], [0, 1.02, 0, 0.44], [0, 1.12, 0, 0.44]], 10);
  m.paint.tube([[0, 1.12, 0, 0.36], [0, 1.15, 0, 0.36]], 16, BRONZE);
  m.paint.poly([[-0.02, 1.15, 0.24], [0.02, 1.15, -0.2], [0, 1.44, -0.24]], BRONZE);
  m.paint.poly([[0.02, 1.15, -0.2], [-0.02, 1.15, 0.24], [0, 1.44, -0.24]], BRONZE);
  railings(m, [60.95, -53.6], [60.95, -40.4], high);
}

// ----------------------------------------------------------- the old halls
// A pier of brick with a sloping stone cap, against the wall `place` faces.
const pier = (m, x, h, brick = 'brick', w = 0.42) => {
  m[brick].box(x - w, 0, 0, x + w, h, 0.32);
  m.stone.box(x - w - 0.05, 0, 0, x + w + 0.05, 0.9, 0.38);
  m.stone.poly([[x - w - 0.05, h, 0.36], [x + w + 0.05, h, 0.36], [x + w + 0.05, h + 0.8, 0], [x - w - 0.05, h + 0.8, 0]]);
};

// Three gables with taller windows, and quiet brick between them.
function peabody({ m, high }, sheet, s) {
  const eave = s.top;
  const bays = {
    y0: 0.9, y1: eave - 0.6, rows: 3, w: 1.3, h: 2.2, sill: 0.95,
  };
  gable(m, s, eave, 6, 'z');
  face(m, s, 'W');
  windowWall(m, {
    x0: -25, x1: -7, cols: 5, ...bays,
  });
  windowWall(m, {
    x0: 7, x1: 25, cols: 5, ...bays,
  });
  m.stone.box(-35, 0, 0, 35, 0.9, 0.14);
  m.stone.box(-35, eave - 0.6, 0, 35, eave, 0.26, 1, { bottom: true });
  [[-30, 5, 5.4], [0, 7, 7], [30, 5, 5.4]].forEach(([x, half, rise]) => {
    flat(m.brick, x - half, 0, x + half, eave, 0.02);
    gableEnd(m, x, half, eave, rise, 8);
    if (x) {
      [1.7, 6.6].forEach((y) => [-2, 2].forEach((k) => gothicWindow(m, x + k, y, 1.7, 3.9, { bars: 2 })));
      gothicWindow(m, x, eave + 0.5, 1.2, 2.4, { bars: 1 });
    } else {
      gothicWindow(m, 0, 5.2, 5.2, 8.6, { bars: 5 });
      [-5, 5].forEach((k) => gothicWindow(m, k, 5.6, 1.4, 4.4, { bars: 1 }));
      gothicWindow(m, 0, eave + 2.2, 1.2, 2.2, { bars: 1 });
    }
    [-half, half].forEach((k) => pier(m, x + k, eave - 3));
  });
  sheet.hang(lines(null, [['PEABODY HALL', 0.5, 0.8, '#efe6d0']]), 0, 4.3, 0.06, 6, 0.6);
  const pane = (x, y) => Math.abs(((Math.abs(x) - 7) / 3.6) % 1 - 0.5) < 0.24 && ((y - 0.9) % 3.83) > 0.7 && ((y - 0.9) % 3.83) < 3.4;
  ivy({ m, high }, 7.4, 19, 11, 21, pane);
  ivy({ m, high }, -24.6, -17, 13, 4, pane);
  downpipe(m, 21.4, 12);
  downpipe(m, -12.9, 12);
  ['S', 'N'].forEach((side) => {
    const w = face(m, s, side) / 2;
    windowWall(m, {
      x0: -w, x1: w, cols: 4, ...bays,
    });
    m.stone.box(-w, 0, 0, w, 0.9, 0.14);
    m.stone.box(-w, eave - 0.6, 0, w, eave, 0.26, 1, { bottom: true });
  });
  [-15.6, 15.6].forEach((z) => {
    place(m, s.x - s.w / 2 + 2.6, eave + 2.2, s.z + z, W);
    dormer(m, 2.2, 1.6, 2.4);
  });
}

// Chemistry: tall dark bays under a parapet, chimneys that smoke, and half of
// it wrapped up for repairs.
function leigh({ m, high }, sheet, s) {
  const top = s.top;
  const skin = {
    y0: 0.9, y1: top - 1.8, rows: 4, w: 2.7, h: 2.4, sill: 0.8, panes: 3, bars: [0.33, 0.66], wall: 'brickOld', lintel: false,
  };
  flatRoof(m, s, top);
  [['E', 14], ['S', 3], ['N', 3]].forEach(([side, cols]) => {
    const w = face(m, s, side) / 2;
    windowWall(m, {
      x0: -w, x1: w, cols, ...skin,
    });
    m.stone.box(-w, 0, 0, w, 0.9, 0.16);
    m.stone.box(-w, top - 1.8, 0, w, top - 1.3, 0.34, 1, { bottom: true });
    m.brickOld.box(-w, top - 1.3, -0.3, w, top - 0.6, 0.06);
    for (let i = 0; i <= cols; i += 1) pier(m, -w + (i * 2 * w) / cols, top - 2.8, 'brickOld', 0.38);
    for (let x = -w + 0.8; x < w; x += 2.5) m.stone.box(x, top, -0.3, x + 1.3, top + 0.8, 0.26);
  });
  face(m, s, 'E');
  // The door, on top of the ramp that the quarter pipe hides.
  m.stone.box(-2.9, 0, 0, 2.9, 8, 0.36);
  m.stone.box(-3.1, 8, 0, 3.1, 8.3, 0.46, 1, { bottom: true });
  sheet.hang(lines(null, [['LEIGH HALL', 0.3, 0.42, '#3a332b'], ['CHEMISTRY', 0.76, 0.26, '#3a332b']]), 0, 7.35, 0.38, 4.2, 0.9);
  place(m, s.x + s.w / 2 + 0.36, 0, s.z, E);
  gothicWindow(m, 0, 2.4, 2.4, 4.2, { bars: 2, glass: 'dark', surround: 0.4 });
  // Fume pipes on the roof, one of them hot.
  place(m, s.x + 3, top, s.z, 0);
  [[-14, 4.5], [-12.6, 6], [-11.2, 5], [9, 6.6], [10.6, 4.4]].forEach(([z, h]) => {
    m.steel.tube([[0, 0, z, 0.36], [0, h, z, 0.36], [0, h + 0.1, z, 0.5], [0, h + 0.5, z, 0.34]], 10, 0.8, { cap: false });
  });

  // The wrapping: boards, poles, and a banner that says sorry.
  face(m, s, 'E');
  const [a, b] = [-34.6, -10.2];
  for (let x = a; x < b - 0.1; x += (b - a) / 6) {
    const e = x + (b - a) / 6;
    for (let y = 2.4; y < 13; y += 3.5) {
      const k = 0.9 + ((x * 7 + y * 3) % 1) * 0.2;
      m.plaster.poly([[x, y, 0.4], [e, y, 0.4], [e, y + 3.4, 0.36], [x, y + 3.4, 0.36]], [0.08 * k, 0.15 * k, 0.15 * k]);
      m.plaster.poly([[x, y, 0.4], [x, y + 3.4, 0.36], [x - 0.02, y + 3.4, 0], [x - 0.02, y, 0]], [0.05, 0.09, 0.09]);
    }
  }
  for (let y = 2.4; y < 14; y += 3.5) m.wood.box(a, y - 0.06, 0.1, b, y, 0.42, 0.7, { bottom: true });
  for (let x = a; x <= b + 0.1; x += (b - a) / 6) m.steel.tube([[x, 0, 0.42, 0.04], [x, 14.2, 0.42, 0.04]], 5, 0.8);
  sheet.hang(lines('#d9cfb6', [['PARDON OUR DUST', 0.36, 0.34, '#1c1817'], ['CHEMISTRY WILL REACT SHORTLY', 0.72, 0.15, '#8f3a22']], { font: BLOCK }), -22.4, 8, 0.44, 11, 2.6, { dense: 60 });
  if (!high) return;
  wallLamp(m, 7.4, 3.4);
  downpipe(m, 12.5, 14);
}

function leighYard(kit, sheet, world) {
  const { m } = kit;
  const rand = mulberry(31);
  // Hoarding, one board to a painter.
  place(m, -59, 0, 17, E);
  const boards = [[0.09, 0.14, 0.17], [0.42, 0.39, 0.32], [0.09, 0.14, 0.17], [0.3, 0.09, 0.06]];
  for (let i = 0; i < 10; i += 1) {
    const x = -12 + i * 2.4;
    m.paint.box(x, 0, -2, x + 2.38, 2.24 + (i % 3) * 0.03, 0, boards[(i * 3) % 4]);
  }
  m.wood.box(-12, 2.2, -2, 12, 2.3, 0.05, 0.6, { bottom: true });
  sheet.hang(lines('#c99c40', [['KEEP OUT', 0.4, 0.5, '#1c1817'], ['THIS MEANS YOU, GATOR', 0.8, 0.16, '#1c1817']], { font: BLOCK }), 3, 1.4, 0.02, 1.8, 0.9);
  // The dumpster. Somebody lives round the back of it.
  const skip = world.solids.find((s) => s.look === 'container');
  place(m, skip.x, 0, skip.z, 0);
  const [hw, hd] = [skip.w / 2, skip.d / 2];
  m.paint.box(-hw, 0.14, -hd, hw, 1.06, hd, MOSS, { bottom: true });
  for (let z = -hd + 0.3; z < hd; z += 0.6) [-1, 1].forEach((k) => m.paint.box(k * hw - 0.04, 0.2, z - 0.05, k * hw + 0.04, 1.02, z + 0.05, MOSS.map((v) => v * 0.8)));
  [-hd, 0.03].forEach((z) => m.dark.box(-hw - 0.05, 1.06, z, hw + 0.05, 1.2, z + hd - 0.03, 1.8, { bottom: true }));
  sheet.hang(lines('#d9cfb6', [['NO PIZZA', 0.5, 0.6, '#1c1817']], { font: HAND }), 0, 0.62, hd + 0.01, 1.1, 0.4);
  m.wood.box(0.05, 1.2, 0.5, 0.5, 1.25, 0.95, 0.9);
  // Pallets of block for the new wall.
  const s = world.solids.find((p) => p.look === 'pallets');
  place(m, s.x, 0, s.z, 0);
  for (let i = 0; i < 4; i += 1) {
    const z = -s.d / 2 + (i + 0.5) * (s.d / 4);
    [-0.4, 0, 0.4].forEach((x) => m.wood.box(x - 0.07, 0, z - 0.78, x + 0.07, 0.11, z + 0.78, 0.5));
    [0, 1].forEach((r) => {
      const y = 0.11 + r * 0.245;
      const j = (rand() - 0.5) * 0.03;
      m.block.box(-0.49 + j, y, z - 0.79, 0.49 + j, y + 0.237, z + 0.79, [0.62 + rand() * 0.08, 0.62, 0.58]);
    });
    m.dark.box(-0.505, 0.11, z - 0.3, 0.505, s.top + 0.004, z - 0.26, 1.6);
  }
  // Gas bottles, caged.
  place(m, -60.6, 0, -17.5, E);
  m.concrete.box(-1.9, 0, 0, 1.9, 0.12, 1.5, 0.8);
  [-1.5, -1, -0.5, 0.1, 0.6, 1.3].forEach((x, i) => {
    m.paint.tube([[x, 0.12, 0.6, 0.17], [x, 1.35, 0.6, 0.17], [x, 1.5, 0.6, 0.06], [x, 1.62, 0.6, 0.05]], 9, [RUST, NAVY, BONE][i % 3]);
  });
  [[-1.85, 1.45], [0, 1.45], [1.85, 1.45], [-1.85, 0.05], [1.85, 0.05]].forEach(([x, z]) => m.steel.box(x - 0.03, 0, z - 0.03, x + 0.03, 2, z + 0.03, 0.6));
  [0.15, 0.75, 1.35, 1.95].forEach((y) => m.steel.box(-1.85, y, 1.43, 1.85, y + 0.04, 1.47, 0.6, { bottom: true }));
  for (let x = -1.7; x < 1.8; x += 0.2) m.steel.box(x, 0.15, 1.44, x + 0.012, 1.95, 1.46, 0.6);
  sheet.hang(lines('#efe6d0', [['NO NAKED FLAMES', 0.32, 0.26, '#8f2a1a'], ['NO NAKED REPTILES', 0.7, 0.24, '#1c1817']], { font: BLOCK }), 0, 1.25, 1.49, 1.7, 0.6);
}

function peabodyYard(kit, sheet, world) {
  const { m, high } = kit;
  const s = world.solids.find((p) => p.look === 'cellar');
  place(m, s.x, 0, s.z, s.yaw);
  const [hw, hd] = [s.w / 2, s.d / 2];
  const slope = (x0, x1, z0, z1, up, batch, tint) => {
    const y = (z) => (s.top * (z + hd)) / s.d + up;
    batch.poly([[x1, y(z0), z0], [x0, y(z0), z0], [x0, y(z1), z1], [x1, y(z1), z1]], tint);
  };
  slope(-hw, hw, -hd, hd, 0, m.brickOld, 1);
  [-1, 1].forEach((k) => {
    const side = [[k * hw, 0, -hd], [k * hw, 0, hd], [k * hw, s.top, hd]];
    m.brickOld.poly(k > 0 ? side.reverse() : side, [0.8, 0.8, 0.8]);
    m.stone.bar([k * (hw - 0.15), 0.03, -hd], [k * (hw - 0.15), s.top + 0.03, hd], 0.34, 0.08);
  });
  // Two pairs of iron doors in the slope.
  [-3.4, 3.4].forEach((x) => {
    slope(x - 1.75, x + 1.75, -1.5, 1.7, 0.015, m.stone, 0.9);
    [-0.8, 0.8].forEach((k) => {
      slope(x + k - 0.76, x + k + 0.76, -1.35, 1.55, 0.03, m.paint, [0.1, 0.16, 0.13]);
      slope(x + k * 0.25 - 0.05, x + k * 0.25 + 0.05, 0.3, 0.75, 0.045, m.steel, 0.8);
    });
  });
  bikeRack(kit, 59.2, 0, 17, W, high ? 24 : 9);

  // The poster column: everything on this week, and some things that were.
  place(m, 50.8, 0, 25.6, 0);
  m.stone.tube([[0, 0, 0, 0.66], [0, 0.22, 0, 0.66]], 12, 0.8);
  m.paint.tube([[0, 0.22, 0, 0.55], [0, 2.7, 0, 0.55]], 12, MOSS.map((v) => v * 0.5), { cap: false });
  m.paint.tube([[0, 2.7, 0, 0.72], [0, 2.86, 0, 0.72], [0, 3.2, 0, 0.3], [0, 3.5, 0, 0.03]], 12, MOSS.map((v) => v * 0.6));
  const bill = (ground, ink, list) => lines(ground, list, { ink, font: BLOCK, edge: ink });
  const bills = [
    bill('#c4566d', '#1c1817', [['ORGAN', 0.24, 0.2], ['RECITAL', 0.46, 0.17], ['BRING EARPLUGS', 0.72, 0.09]]),
    bill('#e6dac0', '#8f3a22', [['LOST', 0.2, 0.2], ['ONE TURTLE', 0.46, 0.13], ['ANSWERS SLOWLY', 0.66, 0.1], ['CALL BIOLOGY', 0.84, 0.08]]),
    bill('#c99c40', '#1c1817', [['THE', 0.16, 0.12], ['OVERDUES', 0.4, 0.17], ['LIVE AT THE', 0.62, 0.1], ['BIKE SHED', 0.8, 0.12]]),
    bill('#4d6674', '#e6dac0', [['ROOM', 0.22, 0.18], ['TO LET', 0.44, 0.16], ['MUST LIKE', 0.66, 0.1], ['REPTILES', 0.82, 0.12]]),
    bill('#8a955a', '#1c1817', [['CHESS', 0.24, 0.18], ['BOXING', 0.48, 0.17], ['TRY-OUTS TUESDAY', 0.76, 0.08]]),
  ];
  bills.forEach((b, i) => {
    place(m, 50.8, 0, 25.6, i * 1.2566 + 0.4);
    sheet.hang(b, 0, 1.5 + (i % 2) * 0.1, 0.57, 0.62, 0.9, { dense: 170 });
  });
  railings(m, [60.95, 30.4], [60.95, 34], high);
}

// --------------------------------------------------------- the lawn itself
function lawn(kit, sheet, world) {
  const { m, high } = kit;
  // Somebody's slackline, tied to two oaks, and the shoes they left.
  const { a, b } = world.rails.find((r) => r.kind === 'line');
  place(m, 0, 0, 0, 0);
  const strap = (p, q) => m.paint.bar(p, q, 0.06, 0.015, PINK);
  strap([a[0], a[1], a[2]], [b[0], b[1], b[2]]);
  [[a, [0.2, 0.7, -17.9]], [b, [14, 0.7, -25.5]]].forEach(([p, q]) => strap(p, q));
  [[0, -18.4], [14.2, -26]].forEach(([x, z]) => m.paint.tube([[x, 0.62, z, 0.62], [x, 0.76, z, 0.62]], 10, PINK, { cap: false }));
  [[4, -17.6], [4.25, -17.5]].forEach(([x, z]) => m.dark.box(x - 0.05, 0, z - 0.14, x + 0.05, 0.1, z + 0.14, 1.6));

  // Lunch on the lawn: a trestle of steel pots and a pile of plates.
  const t = world.solids.find((s) => s.look === 'buffet');
  place(m, t.x, 0, t.z, 0);
  m.plaster.box(-t.w / 2, 0.12, -0.4, t.w / 2, t.top, 0.4, [0.5, 0.3, 0.12]);
  m.plaster.box(-t.w / 2 - 0.02, t.top - 0.16, -0.42, t.w / 2 + 0.02, t.top + 0.004, 0.42, BONE);
  [-2, -1.2, -0.4].forEach((x) => {
    m.steel.tube([[x, t.top, -0.08, 0.26], [x, t.top + 0.34, -0.08, 0.26], [x, t.top + 0.35, -0.08, 0.22], [x, t.top + 0.28, -0.08, 0.02]], 12, 0.9);
    m.steel.bar([x, t.top + 0.3, 0], [x + 0.28, t.top + 0.52, 0.2], 0.03, 0.02);
  });
  m.plaster.tube([[1.3, t.top, 0, 0.15], [1.3, t.top + 0.24, 0, 0.15]], 10, [0.7, 0.68, 0.6]);
  sheet.hang(lines('#e6dac0', [['LUNCH ON THE LAWN', 0.32, 0.3, '#8f3a22'], ['SINCE 1971. SAME POT.', 0.74, 0.2, '#1c1817']], { font: HAND }), 0.2, 0.46, 0.42, 2.7, 0.56);
  world.solids.filter((s) => s.look === 'picnic').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    [-0.28, 0, 0.28].forEach((z) => m.wood.box(-1.1, s.top - 0.05, z - 0.13, 1.1, s.top, z + 0.13, 0.7 + z * 0.2, { bottom: true }));
    [-0.8, 0.8].forEach((z) => m.wood.box(-1.1, 0.4, z - 0.14, 1.1, 0.45, z + 0.14, 0.66, { bottom: true }));
    [-0.8, 0.8].forEach((x) => {
      m.wood.bar([x, 0, -0.75], [x, 0.72, -0.2], 0.06, 0.1, 0.5);
      m.wood.bar([x, 0, 0.75], [x, 0.72, 0.2], 0.06, 0.1, 0.5);
      m.wood.bar([x, 0.36, -0.9], [x, 0.36, 0.9], 0.05, 0.09, 0.5);
    });
  });

  // Physics, outside, because it is that sort of day.
  const e = world.solids.find((s) => s.look === 'easel');
  place(m, e.x, 0, e.z, e.yaw);
  [-0.75, 0.75].forEach((x) => m.wood.bar([x, 0, 0.12], [x * 0.8, 1.9, -0.05], 0.06, 0.05, 0.6));
  m.wood.bar([0, 0, -0.7], [0, 1.8, -0.08], 0.06, 0.05, 0.5);
  m.wood.box(-0.85, 0.72, 0.02, 0.85, 1.78, 0.07, 0.7, { bottom: true });
  sheet.hang((g, w, h) => {
    lines('#27332c', [['WHAT GOES UP', 0.16, 0.13]], { ink: '#dfe2d6', font: HAND })(g, w, h);
    g.strokeStyle = '#dfe2d6';
    g.lineWidth = h * 0.014;
    g.beginPath();
    g.moveTo(w * 0.1, h * 0.86);
    g.lineTo(w * 0.92, h * 0.86);
    g.moveTo(w * 0.14, h * 0.84);
    g.quadraticCurveTo(w * 0.46, -h * 0.12, w * 0.84, h * 0.84);
    g.stroke();
    g.font = `${h * 0.1}px ${HAND}`;
    g.fillText('v² = 2gh', w * 0.76, h * 0.38);
    g.fillText('GATOR', w * 0.47, h * 0.5);
    g.fillStyle = '#8a955a';
    g.fillRect(w * 0.4, h * 0.34, w * 0.15, h * 0.05);
  }, 0, 1.25, 0.08, 1.56, 0.94, { dense: 160 });

  // A stone at the foot of each oak, for the country it was planted for.
  if (!high) return;
  world.props.filter((p) => p.kind === 'oak').forEach((p) => {
    const [x, z] = [p.x + Math.sin(p.yaw) * 1.3, p.z + Math.cos(p.yaw) * 1.3];
    place(m, x, 0, z, p.yaw);
    m.stone.poly([[-0.24, 0.05, 0.2], [0.24, 0.05, 0.2], [0.24, 0.2, -0.16], [-0.24, 0.2, -0.16]], 0.9);
    m.stone.poly([[0.24, 0, 0.2], [-0.24, 0, 0.2], [-0.24, 0.05, 0.2], [0.24, 0.05, 0.2]].reverse(), 0.6);
    m.paint.poly([[-0.17, 0.09, 0.12], [0.17, 0.09, 0.12], [0.17, 0.19, -0.11], [-0.17, 0.19, -0.11]], BRONZE);
  });
}

// ---------------------------------------------------------- the steam trench
function trench({ m }, sheet) {
  place(m, -3.5, 0, 27.4, 0);
  m.dark.poly([[-2.5, 0.012, 1], [2.4, 0.012, 1.15], [2.6, 0.012, -0.9], [-2.6, 0.012, -1.05]], 0.35);
  [-0.35, 0.3].forEach((z, i) => m.plaster.tube([[-2.5, 0.02, z, 0.13], [2.5, 0.02, z, 0.13]], 8, i ? [0.42, 0.4, 0.36] : [0.3, 0.12, 0.08], { cap: false }));
  [-1.5, 1.2].forEach((x) => m.wood.box(x - 0.16, 0.13, -1.5, x + 0.16, 0.18, 1.5, 0.8));
  // Barriers either side, for all the good they do.
  [[-3.4, 24.3, 0.05], [-3.7, 30.2, Math.PI - 0.06]].forEach(([x, z, yaw], i) => {
    place(m, x, 0, z, yaw);
    [-1.1, 1.1].forEach((k) => {
      m.wood.bar([k, 0, -0.28], [k, 0.95, 0], 0.06, 0.06, 0.6);
      m.wood.bar([k, 0, 0.28], [k, 0.95, 0], 0.06, 0.06, 0.6);
      m.glow.tube([[k, 0.98, 0, 0.09], [k, 1.16, 0, 0.09]], 8, [2.4, 1.1, 0.15]);
    });
    for (let k = -6; k < 6; k += 1) m.paint.box(k * 0.22, 0.6, -0.03, k * 0.22 + 0.22, 0.88, 0.03, k % 2 ? [0.62, 0.22, 0.05] : BONE, { bottom: true });
    if (!i) sheet.hang(lines('#c99c40', [['STEAM PIPE WORKS', 0.34, 0.34, '#1c1817'], ['MIND THE GAP. OR DO NOT.', 0.74, 0.2, '#1c1817']], { font: BLOCK }), 0, 0.34, 0.04, 1.7, 0.4);
  });
}

// --------------------------------------------------- Auditorium and tower
function court({ m }, sheet, world) {
  // The stage door, over the ramp the stage crew left out.
  place(m, 47.5, 2.48, 46, N);
  m.stone.box(-2.6, 0, 0, 2.6, 3.7, 0.12, 0.95);
  for (let y = 0; y < 3.2; y += 0.26) m.paint.box(-2.2, y, 0.1, 2.2, y + 0.23, 0.17, RUST, { bottom: true });
  sheet.hang(lines('#1c1817', [['STAGE DOOR', 0.36, 0.42], ['TUBAS FIRST', 0.78, 0.2]], { ink: '#d8bd84', font: BLOCK }), 0, 4.1, 0.05, 2.6, 0.66);
  wallLamp(m, -3.1, 2.6);
  // Three flight cases, waiting for a van.
  const s = world.solids.find((p) => p.look === 'cases');
  place(m, s.x, 0, s.z, 0);
  [-1.4, 0, 1.4].forEach((x, i) => {
    m.dark.box(x - 0.67, 0.1, -0.38, x + 0.67, s.top, 0.38, [1.6, 1.3, 2.2][i]);
    [0.1, s.top - 0.05].forEach((y) => m.steel.box(x - 0.69, y, -0.4, x + 0.69, y + 0.055, 0.4, 0.85, { bottom: true }));
    [-0.66, 0.64].forEach((k) => m.steel.box(x + k, 0.1, -0.395, x + k + 0.04, s.top, 0.395, 0.85));
    [-0.5, 0.5].forEach((k) => m.dark.tube([[x + k, 0.05, -0.26, 0.05], [x + k, 0.05, 0.26, 0.05]], 6, 0.8));
  });
  ['TUBA', 'FRAGILE', 'CYMBALS (LOUD)'].forEach((words, i) => {
    place(m, s.x, 0, s.z, N);
    sheet.hang(lines(null, [[words, 0.5, 0.7, '#d8ccb0']], { font: BLOCK }), 1.4 - i * 1.4, 0.44, 0.39, 1, 0.26);
  });
  // The piano that would not go through the door.
  const p = world.solids.find((q) => q.look === 'piano');
  place(m, p.x, 0, p.z, N);
  m.wood.box(-0.8, 0.16, -0.36, 0.8, p.top, 0.1, 0.32);
  m.wood.box(-0.84, p.top - 0.05, -0.4, 0.84, p.top + 0.01, 0.16, 0.4, { bottom: true });
  m.wood.box(-0.8, 0.66, 0.1, 0.8, 0.8, 0.4, 0.3, { bottom: true });
  m.plaster.box(-0.72, 0.8, 0.14, 0.72, 0.815, 0.38, [0.8, 0.77, 0.66]);
  for (let i = 0; i < 24; i += 1) if (![2, 6].includes(i % 7)) m.dark.box(-0.68 + i * 0.058, 0.81, 0.14, -0.65 + i * 0.058, 0.835, 0.29, 0.6);
  m.wood.box(-0.95, 0.06, -0.42, 0.95, 0.16, 0.42, 0.8, { bottom: true });
  [-0.7, 0.7].forEach((x) => m.dark.tube([[x, 0.05, -0.36, 0.06], [x, 0.05, 0.36, 0.06]], 7, 1));
  m.plaster.poly([[-0.86, p.top + 0.02, 0.18], [-0.1, p.top + 0.02, 0.18], [-0.1, p.top + 0.02, -0.42], [-0.86, p.top + 0.02, -0.42]], [0.2, 0.24, 0.26]);
  m.plaster.poly([[-0.88, 0.95, 0.12], [-0.1, 0.9, 0.12], [-0.1, p.top + 0.02, 0.18], [-0.86, p.top + 0.02, 0.18]], [0.17, 0.2, 0.22]);
  sheet.hang(lines('#d9cfb6', [['MEASURE', 0.3, 0.3, '#1c1817'], ['TWICE', 0.68, 0.34, '#8f3a22']], { font: HAND }), 0.4, 1.08, 0.115, 0.5, 0.36, { dense: 180 });
  // What is on, in frames by the doors.
  place(m, 28, 0, 46, N);
  [[-6.4, '#8f3a22', [['CENTURY TOWER', 0.16, 0.09], ['BELLS', 0.42, 0.24], ['DAILY, NOON', 0.68, 0.1], ['WHETHER YOU LIKE IT OR NOT', 0.84, 0.06]]],
    [6.4, '#374a58', [['TONIGHT', 0.18, 0.1], ['THE BIG', 0.38, 0.16], ['ORGAN', 0.58, 0.18], ['5,408 PIPES. ONE HUM.', 0.82, 0.07]]]].forEach(([x, ground, list]) => {
    m.wood.box(x - 0.66, 1.3, 0.16, x + 0.66, 3.2, 0.22, 0.4, { bottom: true });
    sheet.hang(lines(ground, list, { font: BLOCK, edge: '#efe6d0' }), x, 2.25, 0.23, 1.16, 1.74);
  });

  // A retired bell, on a frame it can be rung from. It can, too.
  place(m, 5.4, 0.6, 47, 0.12);
  m.stone.box(-0.8, 0, -0.8, 0.8, 0.34, 0.8);
  [-0.62, 0.62].forEach((x) => m.wood.box(x - 0.09, 0.34, -0.09, x + 0.09, 1.9, 0.09, 0.4));
  m.wood.box(-0.74, 1.78, -0.11, 0.74, 1.98, 0.11, 0.44, { bottom: true });
  m.paint.tube([[0, 0.62, 0, 0.56], [0, 0.72, 0, 0.55], [0, 0.95, 0, 0.42], [0, 1.4, 0, 0.32], [0, 1.6, 0, 0.26], [0, 1.72, 0, 0.08]], 16, BRONZE);
  place(m, 5.4, 0.6, 47, N);
  sheet.hang(lines('#3b2f22', [['B FLAT, RETIRED', 0.34, 0.3], ['IT WENT SHARP', 0.72, 0.24]], { ink: '#d8bd84' }), 0, 0.17, 0.81, 0.9, 0.24, { dense: 190 });
  place(m, 0, 0, 69.95, N);
  m.brickOld.box(-10.4, 0, -0.5, 10.4, 2.3, 0, 1, { top: false });
  m.stone.box(-10.4, 2.3, -0.56, 10.4, 2.46, 0.06);
}

// -------------------------------------------------------- Turlington Plaza
// A tribute to the big yellow beams outside the science library.
function fries({ m }, world) {
  place(m, 0, 0, 0, 0);
  world.rails.filter((r) => r.kind === 'beam').forEach((r) => {
    const drop = 0.21;
    m.paint.bar([r.a[0], r.a[1] - drop, r.a[2]], [r.b[0], r.b[1] - drop, r.b[2]], 0.42, 0.42, YELLOW);
  });
  [
    [[-43.5, 0, 51.5], [-37.5, 9.4, 46.6]], [[-38, 0, 52.6], [-44.8, 8.2, 47.8]],
    [[-41.6, 0, 45.6], [-39, 11.8, 53]], [[-46.4, 4.6, 51.6], [-32.4, 7.8, 48.4]],
    [[-43, 6.6, 44.2], [-37, 5.2, 55.4]], [[-36.4, 0, 47.8], [-43.6, 6.6, 54.4]],
  ].forEach(([a, b], i) => m.paint.bar(a, b, 0.5, 0.5, YELLOW.map((v) => v * (1 - (i % 3) * 0.06))));
  [[-43.5, 51.5], [-38, 52.6], [-41.6, 45.6], [-36.4, 47.8]].forEach(([x, z]) => m.concrete.box(x - 0.6, 0, z - 0.6, x + 0.6, 0.09, z + 0.6, 0.8));
}

function turlington(kit, sheet, world) {
  const { m, high } = kit;
  fries(kit, world);
  // The club fair: two tables, two causes.
  const TABLES = [['JUGGLING', 'DROP IN. WE DO.', '#c4566d'], ['BAT SOCIETY', 'HANG OUT WITH US', '#374a58']];
  world.solids.filter((s) => s.look === 'club').forEach((s, i) => {
    const [name, line, ground] = TABLES[i];
    place(m, s.x, 0, s.z, s.yaw);
    m.plaster.box(-s.w / 2, 0.06, -0.4, s.w / 2, s.top, 0.4, [[0.34, 0.09, 0.13], [0.06, 0.1, 0.13]][i]);
    m.plaster.box(-s.w / 2 - 0.01, s.top - 0.03, -0.41, s.w / 2 + 0.01, s.top + 0.004, 0.41, BONE);
    sheet.hang(lines(ground, [[name, 0.36, 0.4], [line, 0.76, 0.2]], { font: BLOCK }), 0, 0.4, 0.42, 1.8, 0.56);
    [-0.5, 0.2, 0.6].forEach((x, k) => m.paint.box(x, s.top, -0.15, x + 0.22, s.top + 0.03 + k * 0.03, 0.14, CLOTH[(i + k * 2) % 6]));
    if (high) chair(m, s.x + 0.85, s.z + 0.3, s.yaw + 0.2);
    tent(m, s.x + 0.3, 0, s.z, 0, i ? NAVY : RUST, 2.7);
  });

  // The science library: open all night, and lit like it.
  place(m, -61, 0, 52, E);
  m.concrete.box(-5.8, 2.9, 0, 5.8, 3.16, 2.9, 0.95, { bottom: true });
  for (let x = -4.4; x < 5; x += 2.2) m.glow.box(x - 0.6, 2.86, 1, x + 0.6, 2.9, 1.2, [2.2, 2.1, 1.8], { bottom: true });
  [-4.7, 4.7].forEach((x) => m.concrete.box(x - 0.25, 0, 2.3, x + 0.25, 2.9, 2.8, 0.9));
  flat(m.glow, -2, 0.1, 2, 2.6, 0.05, [0.5, 0.42, 0.26]);
  [-2, -1, 0, 1, 2].forEach((x) => m.steel.box(x - 0.05, 0, 0.05, x + 0.05, 2.7, 0.16, 0.7));
  [0.1, 1.05, 2.6].forEach((y) => m.steel.box(-2, y, 0.05, 2, y + 0.07, 0.14, 0.7, { bottom: true }));
  m.dark.box(-2.2, 0.005, 0.3, 2.2, 0.02, 1.9, 1.4);
  sheet.hang(lines('#1c1817', [['OPEN ALL NIGHT', 0.36, 0.42], ['SO ARE THEIR EYES', 0.78, 0.2]], { font: BLOCK }), 3.7, 1.9, 0.18, 1.5, 0.5);
  // Dinner.
  place(m, -61, 0, 59.6, E);
  [-0.55, 0.55].forEach((x, i) => {
    m.paint.box(x - 0.5, 0.06, 0, x + 0.5, 1.92, 0.78, i ? NAVY : RUST);
    m.glow.box(x - 0.42, 0.75, 0.78, x + 0.2, 1.78, 0.79, i ? [0.7, 0.95, 1.1] : [1.2, 0.95, 0.6]);
    m.dark.box(x + 0.26, 0.9, 0.78, x + 0.44, 1.7, 0.8, 1.4);
    [1, 1.27, 1.53].forEach((y) => m.dark.box(x - 0.42, y, 0.79, x + 0.2, y + 0.025, 0.8, 1));
  });
  sheet.hang(lines('#efe6d0', [['OUT OF', 0.3, 0.3, '#1c1817'], ['COFFEE', 0.68, 0.34, '#8f3a22']], { font: HAND }), 0.45, 1.3, 0.81, 0.4, 0.3, { dense: 200 });
  railings(m, [-60.95, 30.3], [-60.95, 34], high);
}

export function dress(kit, world) {
  const { m, sign } = kit;
  const sheet = new Sheet(m, kit.high ? 2048 : 1024);
  const only = (look) => world.solids.find((s) => s.look === look);
  buildLandmarks(m, world, sign);
  porch(kit, sheet, only('porch'));
  world.solids.filter((s) => s.look === 'parasol').forEach((s, i) => parasol(kit, s, i));
  world.solids.filter((s) => s.look === 'parapet').forEach((s) => {
    place(m, s.x, 1.5, s.z, 0);
    m.concrete.box(-s.w / 2, 0, -0.22, s.w / 2, 0.42, 0.22, 0.9);
    m.steel.box(-s.w / 2, 0.42, -0.25, s.w / 2, 0.5, 0.25, 0.75, { bottom: true });
  });
  bikeRack(kit, -46.6, 0, -44.9, 0, kit.high ? 19 : 8);
  alley(kit, sheet);
  smathersFront(kit, sheet, only('catalogue'));
  peabody(kit, sheet, only('peabody'));
  peabodyYard(kit, sheet, world);
  leigh(kit, sheet, only('leigh'));
  leighYard(kit, sheet, world);
  lawn(kit, sheet, world);
  trench(kit, sheet);
  court(kit, sheet, world);
  turlington(kit, sheet, world);
  bluePhone(kit, 57, 0, 46.15, Math.PI);
  const { map, mesh } = sheet.mesh();
  kit.own(map);
  kit.add(mesh, { shadow: false }).receiveShadow = true;
}
