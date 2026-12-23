// Everything that floats about waiting to be picked up.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, ExtrudeGeometry, Group, InstancedMesh,
  Matrix4, Mesh, MeshStandardMaterial, Object3D, Points, PointsMaterial, Shape,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { inReach } from './runs.js';

// Collegiate block capitals on a 5 × 7 grid; `|` starts a hole.
const GLYPHS = {
  U: '0,1 1,0 4,0 5,1 5,7 3.4,7 3.4,1.6 1.6,1.6 1.6,7 0,7',
  N: '0,0 1.6,0 1.6,4 3.5,0 5,0 5,7 3.4,7 3.4,3 1.5,7 0,7',
  I: '0.7,0 4.3,0 4.3,1.4 3.3,1.4 3.3,5.6 4.3,5.6 4.3,7 0.7,7 0.7,5.6 1.7,5.6 1.7,1.4 0.7,1.4',
  V: '1.7,0 3.3,0 5,7 3.4,7 2.5,2.6 1.6,7 0,7',
  E: '0,0 4.8,0 4.8,1.5 1.6,1.5 1.6,2.8 4,2.8 4,4.2 1.6,4.2 1.6,5.5 4.8,5.5 4.8,7 0,7',
  R: '0,0 1.6,0 1.6,2.4 2.3,2.4 3.4,0 5,0 3.8,2.7 5,3.8 5,6 4,7 0,7|1.6,3.8 3.1,3.8 3.4,4.1 3.4,5.3 3.1,5.6 1.6,5.6',
  S: '0,1 1,0 4,0 5,1 5,3.4 4.2,4.2 1.6,4.2 1.6,5.6 4.8,5.6 4.8,7 1,7 0,6 0,3.6 0.8,2.8 3.4,2.8 3.4,1.4 0,1.4',
  T: '1.7,0 3.3,0 3.3,5.4 5,5.4 5,7 0,7 0,5.4 1.7,5.4',
  Y: '1.7,0 3.3,0 3.3,2.8 5,7 3.4,7 2.5,4.4 1.6,7 0,7 1.7,2.8',
  G: '1,0 4,0 5,1 5,3.8 2.6,3.8 2.6,2.5 3.4,2.5 3.4,1.5 1.6,1.5 1.6,5.5 4.8,5.5 4.8,7 1,7 0,6 0,1',
  A: '0,0 1.6,0 1.6,1.8 3.4,1.8 3.4,0 5,0 5,5.6 3.8,7 1.2,7 0,5.6|1.6,3.2 3.4,3.2 3.4,5 3,5.5 2,5.5 1.6,5',
  D: '0,0 3.8,0 5,1.2 5,5.8 3.8,7 0,7|1.6,1.5 3.2,1.5 3.4,1.7 3.4,5.3 3.2,5.5 1.6,5.5',
  K: '0,0 1.6,0 1.6,2.3 2.1,2.9 3.3,0 5,0 3.2,4 4.9,7 3.1,7 1.6,4.4 1.6,7 0,7',
  C: '1,0 4.8,0 4.8,1.5 1.6,1.5 1.6,5.5 4.8,5.5 4.8,7 1,7 0,6 0,1',
  F: '0,0 1.6,0 1.6,2.8 4,2.8 4,4.2 1.6,4.2 1.6,5.5 4.8,5.5 4.8,7 0,7',
  L: '0,0 4.8,0 4.8,1.5 1.6,1.5 1.6,7 0,7',
  M: '0,0 1.5,0 1.5,4 2.5,2.2 3.5,4 3.5,0 5,0 5,7 3.6,7 2.5,4.8 1.4,7 0,7',
  P: '0,0 1.6,0 1.6,2.4 4,2.4 5,3.4 5,6 4,7 0,7|1.6,3.8 3.1,3.8 3.4,4.1 3.4,5.3 3.1,5.6 1.6,5.6',
  W: '0.8,0 1.9,0 2.5,2.4 3.1,0 4.2,0 5,7 3.6,7 3.3,3.4 2.5,5.6 1.7,3.4 1.4,7 0,7',
  O: '1,0 4,0 5,1 5,6 4,7 1,7 0,6 0,1|1.6,1.5 3.4,1.5 3.4,5.5 1.6,5.5',
};
const UNIT = 0.13;

const trace = (path, text) => text.split(' ').forEach((pair, i) => {
  const [x, y] = pair.split(',').map(Number);
  if (i === 0) path.moveTo((x - 2.5) * UNIT, (y - 3.5) * UNIT);
  else path.lineTo((x - 2.5) * UNIT, (y - 3.5) * UNIT);
});

const letterGeometry = (char) => {
  const [outline, hole] = GLYPHS[char].split('|');
  const shape = new Shape();
  trace(shape, outline);
  if (hole) {
    const inner = new Shape();
    trace(inner, hole);
    shape.holes.push(inner);
  }
  const g = new ExtrudeGeometry(shape, {
    depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 1,
  });
  g.translate(0, 0, -0.06);
  return g;
};

const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,225,160,0.75)');
  r.addColorStop(0.35, 'rgba(255,190,90,0.28)');
  r.addColorStop(1, 'rgba(255,170,60,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
};

// Shapes for each kind of pickup. A shape is a list of parts; `wing` parts beat.
const shapes = {
  // A thick hardback, slightly open.
  book() {
    const cover = new Batch();
    const pages = new Batch();
    [1, -1].forEach((k) => {
      cover.bar([-0.02, 0, k * 0.085], [0.44, 0, k * 0.115], 0.024, 0.66);
      pages.bar([0.01, 0, k * 0.04], [0.41, 0, k * 0.055], 0.085, 0.6, [1, 0.96, 0.84]);
    });
    cover.box(-0.045, -0.33, -0.1, -0.015, 0.33, 0.1);
    [-0.2, 0.2].forEach((y) => pages.box(-0.05, y - 0.012, -0.102, -0.012, y + 0.012, 0.102, [1, 0.75, 0.25]));
    return {
      scale: 1.15,
      tilt: 0.22,
      tints: [0xd8431a, 0x1a3fa8, 0x2f7d46, 0x8a1f3c, 0xc98a12, 0x5b3a9c],
      parts: [{ batch: cover, roughness: 0.45 }, { batch: pages, roughness: 0.8, lift: 0.18 }],
    };
  },

  football() {
    const ball = new Batch();
    const LEATHER = [0.4, 0.13, 0.05];
    const LACE = [1, 0.98, 0.92];
    const r = (x) => 0.215 * (1 - (x / 0.375) ** 2) ** 0.72;
    const band = (x0, x1, tint, grow = 0) => {
      const path = [];
      for (let i = 0; i <= 6; i += 1) {
        const x = x0 + ((x1 - x0) * i) / 6;
        path.push([x, 0, 0, Math.max(0.004, r(x) + grow)]);
      }
      ball.tube(path, 18, tint);
    };
    band(-0.373, -0.25, LEATHER);
    band(-0.25, -0.2, LACE, 0.002);
    band(-0.2, 0.2, LEATHER);
    band(0.2, 0.25, LACE, 0.002);
    band(0.25, 0.373, LEATHER);
    ball.box(-0.13, 0.205, -0.012, 0.13, 0.226, 0.012, LACE);
    for (let i = -3; i <= 3; i += 1) ball.box(i * 0.038 - 0.008, 0.205, -0.045, i * 0.038 + 0.008, 0.23, 0.045, LACE);
    return { scale: 1.25, tilt: 0.5, parts: [{ batch: ball, roughness: 0.55, lift: 0.1 }] };
  },

  helmet() {
    const shell = new Batch();
    const ORANGE = [0.6, 0.17, 0.05];
    shell.tube([[0, -0.24, 0, 0.22], [0, -0.1, 0, 0.285], [0, 0.05, 0, 0.29], [0, 0.17, 0, 0.24], [0, 0.26, 0, 0.14], [0, 0.29, 0, 0.01]], 20, ORANGE);
    shell.tube([[0, -0.21, 0.17, 0.12], [0, 0.03, 0.2, 0.12]], 12, [0.03, 0.03, 0.03]); // face opening
    [-0.07, 0, 0.07].forEach((x) => shell.bar([x, 0.24 - Math.abs(x), 0.14], [x, 0.24 - Math.abs(x), -0.2], x ? 0.02 : 0.05, 0.09, [0.05, 0.09, 0.14]));
    const CAGE = [0.82, 0.84, 0.88];
    [-0.02, -0.12, -0.2].forEach((y) => {
      shell.tube([[-0.24, y, 0.16, 0.016], [-0.13, y - 0.01, 0.36, 0.016], [0.13, y - 0.01, 0.36, 0.016], [0.24, y, 0.16, 0.016]], 6, CAGE);
    });
    [-0.09, 0.09].forEach((x) => shell.tube([[x, -0.01, 0.37, 0.016], [x, -0.21, 0.36, 0.016]], 6, CAGE));
    return { scale: 1.2, tilt: 0.1, parts: [{ batch: shell, roughness: 0.2, lift: 0.12 }] };
  },

  coffee() {
    const cup = new Batch();
    cup.tube([[0, -0.27, 0, 0.13], [0, -0.13, 0, 0.152]], 18, [0.96, 0.94, 0.88]);
    cup.tube([[0, -0.13, 0, 0.165], [0, 0.09, 0, 0.192]], 18, [0.46, 0.28, 0.14]);
    cup.tube([[0, 0.09, 0, 0.183], [0, 0.22, 0, 0.198]], 18, [0.96, 0.94, 0.88]);
    cup.tube([[0, 0.22, 0, 0.212], [0, 0.26, 0, 0.212], [0, 0.265, 0, 0.18], [0, 0.31, 0, 0.17]], 18, [0.06, 0.05, 0.05]);
    return { scale: 1.3, tilt: 0.12, parts: [{ batch: cup, roughness: 0.6, lift: 0.12 }] };
  },

  bat() {
    const FUR = [0.34, 0.2, 0.12];
    const body = new Batch();
    body.tube([[0, 0, -0.2, 0.01], [0, 0, -0.1, 0.06], [0, 0.01, 0.03, 0.075], [0, 0.02, 0.12, 0.05], [0, 0.03, 0.18, 0.055], [0, 0.02, 0.24, 0.02]], 10, FUR);
    [-1, 1].forEach((k) => body.poly([[k * 0.02, 0.07, 0.16], [k * 0.07, 0.07, 0.16], [k * 0.06, 0.17, 0.15], [k * 0.03, 0.1, 0.15]], FUR));
    const wing = (k) => {
      const b = new Batch();
      const rim = [[0, 0, 0.1], [0.2, 0.02, 0.19], [0.36, 0, 0.13], [0.52, -0.02, -0.04], [0.4, 0, -0.08], [0.33, 0, -0.17], [0.22, 0, -0.1], [0.13, 0, -0.2], [0, 0, -0.1]];
      for (let i = 1; i < rim.length - 1; i += 1) {
        const tri = [[0, 0, 0], rim[i], rim[i + 1]].map(([x, y, z]) => [x * k, y, z]);
        b.poly(tri, [0.2, 0.11, 0.08]);
        b.poly([...tri].reverse(), [0.26, 0.15, 0.11]);
      }
      [2, 3, 5, 7].forEach((i) => b.bar([k * 0.02, 0.006, 0.06], [k * rim[i][0], 0.006, rim[i][2]], 0.014, 0.014, FUR));
      return b;
    };
    return {
      scale: 1.5,
      tilt: 0,
      beat: 11,
      parts: [{ batch: body, roughness: 0.9, lift: 0.5 }, {
        batch: wing(1), roughness: 0.8, wing: 1, lift: 0.6,
      }, {
        batch: wing(-1), roughness: 0.8, wing: -1, lift: 0.6,
      }],
    };
  },

  butterfly() {
    const body = new Batch();
    body.tube([[0, 0, -0.2, 0.008], [0, 0, -0.05, 0.022], [0, 0.005, 0.06, 0.028], [0, 0.01, 0.13, 0.022]], 8, [0.05, 0.04, 0.04]);
    [-1, 1].forEach((k) => body.tube([[0, 0.01, 0.13, 0.004], [k * 0.05, 0.05, 0.23, 0.004], [k * 0.08, 0.07, 0.25, 0.01]], 5, [0.05, 0.04, 0.04]));
    const wing = (k, rim, lift) => {
      const b = new Batch();
      [[1, 0], [-1, 0]].forEach(([side]) => {
        for (let i = 0; i < rim.length - 1; i += 1) {
          const tri = [[0, 0, 0], rim[i], rim[i + 1]].map(([x, z]) => [x * k, side * lift, z === undefined ? 0 : z]);
          const flip = side * k > 0;
          b.poly(flip ? tri : tri.reverse(), 1);
        }
      });
      return b;
    };
    const FORE = [[0.02, 0.06], [0.2, 0.3], [0.4, 0.34], [0.43, 0.24], [0.33, 0.06], [0.03, -0.01]];
    const HIND = [[0.03, -0.01], [0.32, 0.03], [0.34, -0.12], [0.22, -0.28], [0.08, -0.2], [0.02, -0.06]];
    const shrink = (rim) => rim.map(([x, z]) => [x * 0.86 + 0.012, z * 0.84]);
    const pair = (k, rims, lift) => {
      const b = wing(k, rims[0], lift);
      const c = wing(k, rims[1], lift);
      const n = b.position.length / 3;
      ['position', 'normal', 'uv', 'color'].forEach((key) => b[key].push(...c[key]));
      b.index.push(...c.index.map((i) => i + n));
      return b;
    };
    const parts = [{ batch: body, roughness: 0.7 }];
    [1, -1].forEach((k) => {
      parts.push({ batch: pair(k, [FORE, HIND], 0.002), color: 0x140d0a, wing: k });
      parts.push({
        batch: pair(k, [shrink(FORE), shrink(HIND)], 0.006), wing: k, tinted: true, roughness: 0.35, lift: 0.42,
      });
    });
    return {
      scale: 1.35, tilt: 0.35, beat: 7, tints: [0x4f86c6, 0xd9793f, 0x62b3bd, 0xd9b455, 0xc9566c, 0x8473c2], parts,
    };
  },

  fish() {
    const b = new Batch();
    const SILVER = [0.62, 0.68, 0.72];
    b.tube([[-0.34, 0, 0, 0.012], [-0.24, 0, 0, 0.035], [-0.1, 0, 0, 0.09], [0.08, 0, 0, 0.115], [0.22, 0, 0, 0.085], [0.32, -0.005, 0, 0.03]], 14, SILVER);
    const fin = (pts, tint) => {
      b.poly(pts, tint);
      b.poly([...pts].reverse(), tint);
    };
    fin([[-0.3, 0, 0], [-0.5, -0.15, 0], [-0.44, 0, 0]], [0.9, 0.5, 0.16]);
    fin([[-0.3, 0, 0], [-0.44, 0, 0], [-0.5, 0.15, 0]], [0.9, 0.5, 0.16]);
    fin([[-0.12, 0.08, 0], [0.12, 0.1, 0], [0.02, 0.2, 0], [-0.1, 0.17, 0]], [0.8, 0.45, 0.16]);
    [-1, 1].forEach((k) => {
      fin([[0.1, -0.02, k * 0.1], [-0.03, -0.06, k * 0.18], [-0.02, 0.02, k * 0.12]], [0.85, 0.5, 0.18]);
      b.tube([[0.21, 0.03, k * 0.07, 0.03], [0.21, 0.03, k * 0.092, 0.024]], 10, [0.95, 0.95, 0.85]);
      b.tube([[0.215, 0.03, k * 0.085, 0.016], [0.215, 0.03, k * 0.098, 0.012]], 8, [0.02, 0.02, 0.02]);
    });
    return { scale: 1.45, tilt: 0.3, parts: [{ batch: b, roughness: 0.22, lift: 0.14 }] };
  },

  pizza() {
    const b = new Batch();
    const top = [[-0.3, 0.02, 0.27], [0, 0.02, 0.34], [0.3, 0.02, 0.27], [0, 0.02, -0.42]];
    b.poly([top[0], top[1], top[2], top[3]], [1, 0.62, 0.14]);
    b.poly([...top].reverse().map(([x, , z]) => [x, -0.02, z]), [0.72, 0.42, 0.17]);
    top.forEach((p, i) => {
      const q = top[(i + 1) % 4];
      b.poly([[p[0], -0.02, p[2]], [q[0], -0.02, q[2]], q, p], [0.8, 0.5, 0.2]);
    });
    b.tube([[-0.33, 0.02, 0.27, 0.045], [0, 0.03, 0.35, 0.055], [0.33, 0.02, 0.27, 0.045]], 10, [0.78, 0.46, 0.18]);
    [[-0.12, 0.14], [0.12, 0.17], [0, -0.06], [0.05, 0.02]].slice(0, 3).forEach(([x, z]) => b.tube([[x, 0.018, z, 0.062], [x, 0.036, z, 0.058]], 12, [0.62, 0.06, 0.03]));
    return { scale: 1.3, tilt: 0.95, parts: [{ batch: b, roughness: 0.5, lift: 0.2 }] };
  },

  keys() {
    const b = new Batch();
    const BRASS = [1, 0.7, 0.2];
    const ring = [];
    for (let i = 0; i <= 18; i += 1) ring.push([Math.cos((i / 18) * 6.283) * 0.12, 0.2 + Math.sin((i / 18) * 6.283) * 0.12, 0, 0.014]);
    b.tube(ring, 7, [0.75, 0.77, 0.8]);
    [[-0.09, 0.35, BRASS], [0.1, -0.3, [0.72, 0.75, 0.8]]].forEach(([x, lean, tint], n) => {
      const z = n ? 0.03 : -0.03;
      const bow = [];
      for (let i = 0; i <= 14; i += 1) bow.push([x * 0.5 + Math.cos((i / 14) * 6.283) * 0.075, 0.03 + Math.sin((i / 14) * 6.283) * 0.075, z, 0.024]);
      b.tube(bow, 7, tint);
      b.bar([x * 0.5, -0.03, z], [x * 0.5 - lean * 0.35, -0.36, z], 0.045, 0.03, tint);
      [0.72, 0.95].forEach((t) => b.box(x * 0.5 - lean * 0.35 * t, -0.03 - 0.33 * t, z - 0.012, x * 0.5 - lean * 0.35 * t + 0.07, 0.015 - 0.33 * t, z + 0.012, tint));
    });
    b.box(-0.02, -0.08, 0.05, 0.12, 0.12, 0.075, [0.02, 0.1, 0.55]); // a lucky fob
    return { scale: 1.5, tilt: 0.1, parts: [{ batch: b, roughness: 0.25, lift: 0.2 }] };
  },

  acorn() {
    const b = new Batch();
    b.tube([[0, -0.24, 0, 0.008], [0, -0.2, 0, 0.05], [0, -0.1, 0, 0.115], [0, 0.03, 0, 0.13]], 16, [0.27, 0.095, 0.018]);
    b.tube([[0, 0.02, 0, 0.155], [0, 0.08, 0, 0.155], [0, 0.14, 0, 0.115], [0, 0.18, 0, 0.03]], 16, [0.085, 0.042, 0.016]);
    b.tube([[0, 0.17, 0, 0.022], [0.03, 0.26, 0, 0.016]], 7, [0.07, 0.035, 0.014]);
    return { scale: 1.55, tilt: 0.3, parts: [{ batch: b, roughness: 0.5, lift: 0.04 }] };
  },

  moth() {
    const shape = shapes.butterfly();
    return {
      ...shape, scale: 1.2, beat: 13, tints: [0x9a7c4e, 0x7d5a34, 0xb09a72],
    };
  },

  beetle() {
    const b = new Batch();
    const SHELL = [0.006, 0.15, 0.06];
    b.tube([[0, 0, -0.26, 0.02], [0, 0.02, -0.18, 0.1], [0, 0.03, -0.02, 0.145], [0, 0.02, 0.09, 0.12]], 14, SHELL);
    b.tube([[0, 0.02, 0.09, 0.115], [0, 0.015, 0.17, 0.095], [0, 0, 0.21, 0.05]], 12, [0.01, 0.2, 0.13]);
    b.tube([[0, 0, 0.2, 0.055], [0, 0, 0.27, 0.035]], 10, [0.03, 0.05, 0.04]);
    b.tube([[0, 0.02, 0.24, 0.024], [0, 0.12, 0.31, 0.014], [0, 0.2, 0.3, 0.004]], 7, [0.03, 0.05, 0.04]); // the horn
    b.bar([0, 0.172, -0.17], [0, 0.178, 0.08], 0.008, 0.006, [0.01, 0.08, 0.05]);
    [-1, 1].forEach((k) => [-0.1, 0.02, 0.13].forEach((z) => b.tube([[k * 0.08, -0.04, z, 0.016], [k * 0.2, 0.01, z + z * 0.5, 0.013], [k * 0.25, -0.1, z + z * 0.9, 0.007]], 6, [0.03, 0.05, 0.04])));
    return { scale: 1.45, tilt: 0.35, parts: [{ batch: b, roughness: 0.3, lift: 0.04 }] };
  },

  // One of the thousands that went down a plughole and never came back.
  duck() {
    const b = new Batch();
    const YELLOW = [0.86, 0.55, 0.06];
    b.tube([[0, -0.05, -0.3, 0.02], [0, -0.03, -0.24, 0.09], [0, -0.06, -0.1, 0.2], [0, -0.07, 0.06, 0.215], [0, -0.05, 0.19, 0.15], [0, -0.03, 0.26, 0.04]], 18, YELLOW);
    b.tube([[0, 0.02, -0.22, 0.09], [0, 0.1, -0.32, 0.045], [0, 0.17, -0.36, 0.006]], 10, YELLOW);
    b.tube([[0, 0.04, 0.1, 0.09], [0, 0.12, 0.11, 0.125], [0, 0.22, 0.12, 0.138], [0, 0.31, 0.12, 0.1], [0, 0.35, 0.12, 0.02]], 16, YELLOW);
    b.tube([[0, 0.185, 0.22, 0.05], [0, 0.175, 0.31, 0.045], [0, 0.17, 0.345, 0.015]], 10, [0.8, 0.22, 0.03]);
    [-1, 1].forEach((k) => {
      b.tube([[k * 0.085, 0.26, 0.2, 0.03], [k * 0.105, 0.265, 0.225, 0.022]], 9, [0.015, 0.012, 0.012]);
      b.tube([[k * 0.19, -0.01, 0.06, 0.03], [k * 0.215, -0.01, -0.06, 0.07], [k * 0.19, 0.03, -0.2, 0.012]], 9, [0.7, 0.4, 0.03]);
    });
    return { scale: 1.45, tilt: 0.12, parts: [{ batch: b, roughness: 0.28, lift: 0.14 }] };
  },

  ring() {
    const b = new Batch();
    const band = [];
    for (let i = 0; i <= 28; i += 1) band.push([Math.cos((i / 28) * 6.283) * 0.19, Math.sin((i / 28) * 6.283) * 0.19 - 0.05, 0, 0.032]);
    b.tube(band, 9, [0.95, 0.62, 0.16]);
    b.tube([[0, 0.13, 0, 0.05], [0, 0.18, 0, 0.075]], 8, [0.95, 0.62, 0.16]);
    b.tube([[0, 0.14, 0, 0.015], [0, 0.22, 0, 0.1], [0, 0.26, 0, 0.1], [0, 0.285, 0, 0.06]], 8, [0.6, 0.12, 0.24]);
    return { scale: 1.5, tilt: 0.1, parts: [{ batch: b, roughness: 0.16, lift: 0.16 }] };
  },

  // A brakeman's lantern from the old depot, still burning.
  lantern() {
    const b = new Batch();
    const glass = new Batch();
    const TIN = [0.2, 0.05, 0.03];
    b.tube([[0, -0.32, 0, 0.17], [0, -0.22, 0, 0.17], [0, -0.17, 0, 0.12]], 14, TIN);
    b.tube([[0, 0.13, 0, 0.13], [0, 0.18, 0, 0.16], [0, 0.24, 0, 0.09], [0, 0.31, 0, 0.09], [0, 0.34, 0, 0.03]], 14, TIN);
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.2566;
      b.bar([Math.cos(a) * 0.155, -0.22, Math.sin(a) * 0.155], [Math.cos(a) * 0.15, 0.17, Math.sin(a) * 0.15], 0.014, 0.014, [0.3, 0.28, 0.26]);
    }
    const bail = [];
    for (let i = 0; i <= 12; i += 1) bail.push([Math.cos((i / 12) * 3.1416) * 0.17, 0.18 + Math.sin((i / 12) * 3.1416) * 0.26, 0, 0.011]);
    b.tube(bail, 6, [0.3, 0.28, 0.26]);
    glass.tube([[0, -0.17, 0, 0.09], [0, -0.08, 0, 0.125], [0, 0.06, 0, 0.115], [0, 0.14, 0, 0.08]], 14, [0.95, 0.42, 0.12]);
    return { scale: 1.3, tilt: 0.12, parts: [{ batch: b, roughness: 0.4, lift: 0.05 }, { batch: glass, roughness: 0.2, lift: 2.6 }] };
  },

  shrimp() {
    const b = new Batch();
    const PINK = [0.75, 0.24, 0.16];
    const path = [];
    for (let i = 0; i <= 12; i += 1) {
      const a = -0.5 + (i / 12) * 3.7;
      path.push([Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0, 0.03 + Math.sin(Math.min(1, 0.25 + (i / 12) * 0.9) * 3.1) * (i % 2 ? 0.05 : 0.058)]);
    }
    b.tube(path, 11, PINK);
    const [tx, ty] = path[0];
    [-0.5, 0, 0.5].forEach((k) => b.tube([[tx, ty, 0, 0.022], [tx - 0.05 + k * 0.05, ty - 0.13, k * 0.12, 0.006]], 6, [0.85, 0.35, 0.2]));
    const [hx, hy] = path[12];
    [-1, 1].forEach((k) => {
      b.tube([[hx, hy, k * 0.02, 0.008], [hx + 0.02, hy - 0.2, k * 0.09, 0.005], [hx + 0.2, hy - 0.32, k * 0.14, 0.002]], 5, [0.85, 0.4, 0.28]);
      b.tube([[hx - 0.01, hy + 0.02, k * 0.04, 0.012], [hx - 0.03, hy, k * 0.065, 0.016]], 7, [0.02, 0.015, 0.015]);
    });
    for (let i = 4; i < 10; i += 1) b.tube([[path[i][0] * 0.8, path[i][1] * 0.8, 0, 0.014], [path[i][0] * 0.35, path[i][1] * 0.35 - 0.02, 0, 0.004]], 5, [0.85, 0.4, 0.28]);
    return { scale: 1.6, tilt: 0.2, parts: [{ batch: b, roughness: 0.35, lift: 0.14 }] };
  },

  popcorn() {
    const b = new Batch();
    for (let i = 0; i < 12; i += 1) {
      const at = (k, r, y) => [Math.cos(k * 0.5236) * r, y, Math.sin(k * 0.5236) * r];
      b.poly([at(i + 1, 0.15, -0.3), at(i, 0.15, -0.3), at(i, 0.22, 0.1), at(i + 1, 0.22, 0.1)], i % 2 ? [0.6, 0.08, 0.06] : [0.86, 0.8, 0.68]);
      b.poly([at(i, 0.15, -0.3), at(i + 1, 0.15, -0.3), [0, -0.3, 0]], [0.4, 0.3, 0.2]);
    }
    for (let i = 0; i < 26; i += 1) {
      const a = i * 2.4;
      const r = Math.sqrt(i / 26) * 0.21;
      const y = 0.1 + (1 - i / 26) * 0.13 + (i % 3) * 0.015;
      b.tube([[Math.cos(a) * r, y, Math.sin(a) * r, 0.03], [Math.cos(a) * r, y + 0.045, Math.sin(a) * r, 0.048], [Math.cos(a) * r, y + 0.08, Math.sin(a) * r, 0.02]], 6, i % 4 ? [0.95, 0.88, 0.62] : [0.95, 0.72, 0.3]);
    }
    return { scale: 1.4, tilt: 0.14, parts: [{ batch: b, roughness: 0.75, lift: 0.14 }] };
  },

  // A judge's card with a ten on it.
  card() {
    const b = new Batch();
    b.box(-0.24, -0.2, -0.012, 0.24, 0.32, 0.012, [0.88, 0.82, 0.68]);
    b.box(-0.02, -0.42, -0.014, 0.02, -0.2, 0.014, [0.36, 0.23, 0.12]);
    [1, -1].forEach((k) => {
      const z = k * 0.018;
      b.box(k > 0 ? -0.15 : 0.1, -0.1, Math.min(z, 0), k > 0 ? -0.1 : 0.15, 0.22, Math.max(z, 0), [0.05, 0.04, 0.04]);
      const ring = [];
      for (let i = 0; i <= 14; i += 1) ring.push([k * 0.05 + Math.cos((i / 14) * 6.283) * 0.085, 0.06 + Math.sin((i / 14) * 6.283) * 0.14, z * 0.8, 0.024]);
      b.tube(ring, 6, [0.05, 0.04, 0.04]);
    });
    return { scale: 1.3, tilt: 0.1, parts: [{ batch: b, roughness: 0.8, lift: 0.1 }] };
  },

  // A fossil shark tooth as long as a hand, scaled up to be seen.
  tooth() {
    const b = new Batch();
    const outline = [[0, -0.36], [0.12, -0.1], [0.24, 0.12], [0.27, 0.2], [0, 0.16], [-0.27, 0.2], [-0.24, 0.12], [-0.12, -0.1]];
    const root = [[0.27, 0.2], [0.29, 0.31], [0.14, 0.33], [0, 0.26], [-0.14, 0.33], [-0.29, 0.31], [-0.27, 0.2], [0, 0.16]];
    [1, -1].forEach((k) => {
      const fan = (rim, y, depth, tint) => rim.forEach((p, i) => {
        const q = rim[(i + 1) % rim.length];
        const tri = [[0, y, k * depth], [p[0], p[1], k * 0.012], [q[0], q[1], k * 0.012]];
        b.poly(k > 0 ? tri : tri.reverse(), tint);
      });
      fan(outline, 0.02, 0.075, [0.42, 0.44, 0.47]);
      fan(root, 0.25, 0.09, [0.36, 0.26, 0.17]);
    });
    return { scale: 1.25, tilt: 0.1, parts: [{ batch: b, roughness: 0.25, lift: 0.16 }] };
  },
};

export class Items {
  constructor() {
    this.group = new Group();
    this.list = [];
    this.meshes = {};
    this.kinds = {};
    this.letterMaterials = [
      new MeshStandardMaterial({
        color: 0xc84466, roughness: 0.5, emissive: 0xb03050, emissiveIntensity: 0.4,
      }),
      new MeshStandardMaterial({
        color: 0x1c1817, roughness: 0.6,
      }),
    ];
    this.glowMaterial = new PointsMaterial({
      map: glowTexture(), size: 2.6, transparent: true, depthWrite: false, blending: AdditiveBlending,
    });
    this.spot = new Object3D();
    this.beat = new Matrix4();
    this.posed = new Matrix4();
    this.time = 0;
  }

  // Geometry and materials for a kind, made the first time it is needed.
  kind(name) {
    if (!this.kinds[name]) {
      const shape = shapes[name]();
      shape.parts = shape.parts.map((p) => ({
        ...p,
        geometry: p.batch.geometry(),
        material: new MeshStandardMaterial({
          vertexColors: true, color: p.color === undefined ? 0xffffff : p.color, roughness: p.roughness || 0.6, emissive: 0xffc890, emissiveIntensity: (p.lift || 0) * 0.4,
        }),
      }));
      this.kinds[name] = shape;
    }
    return this.kinds[name];
  }

  load(specs) {
    this.group.children.slice().forEach((c) => {
      this.group.remove(c);
      if (c.isInstancedMesh) c.dispose();
      else c.geometry.dispose();
    });
    this.meshes = {};
    this.list = specs.map((s) => ({ ...s, taken: 0 }));
    [...new Set(this.list.map((i) => i.kind))].filter((k) => k !== 'letter').forEach((name) => {
      const { parts, tints } = this.kind(name);
      const count = this.list.filter((i) => i.kind === name).length;
      this.meshes[name] = parts.map((p, n) => {
        const mesh = new InstancedMesh(p.geometry, p.material, count);
        mesh.frustumCulled = false;
        mesh.castShadow = true;
        const c = new Color();
        if (tints && (p.tinted || (n === 0 && !p.wing && name === 'book'))) {
          for (let i = 0; i < count; i += 1) mesh.setColorAt(i, c.setHex(tints[i % tints.length]));
        }
        this.group.add(mesh);
        return mesh;
      });
    });
    this.list.filter((i) => i.kind === 'letter').forEach((item) => {
      item.mesh = new Mesh(letterGeometry(item.char), this.letterMaterials);
      item.mesh.castShadow = true;
      this.group.add(item.mesh);
    });
    const glow = new BufferGeometry();
    glow.setAttribute('position', new BufferAttribute(new Float32Array(this.list.length * 3), 3));
    this.glow = new Points(glow, this.glowMaterial);
    this.glow.frustumCulled = false;
    if (this.list.length) this.group.add(this.glow);
  }

  // Returns the items touched this frame.
  collect(p) {
    return this.list.filter((i) => {
      if (i.taken || !inReach(i, p)) return false;
      i.taken = 1e-3;
      return true;
    });
  }

  nearest(p) {
    let best = null;
    let bestD = Infinity;
    this.list.forEach((i) => {
      const d = Math.hypot(i.x - p.x, i.z - p.z);
      if (!i.taken && d < bestD) {
        bestD = d;
        best = i;
      }
    });
    return best && { item: best, distance: bestD };
  }

  update(dt) {
    this.time += dt;
    const { spot, time } = this;
    const glow = this.glow ? this.glow.geometry.attributes.position : null;
    const index = {};
    this.list.forEach((item, i) => {
      if (item.taken) item.taken = Math.min(1, item.taken + dt * 3.2);
      const s = item.taken ? Math.max(0, 1 + item.taken * 0.6 - item.taken ** 2 * 1.6) : 1;
      const y = item.y + Math.sin(time * 2.2 + i) * 0.09 + item.taken * 1.3;
      const shape = item.mesh ? null : this.kinds[item.kind];
      spot.position.set(item.x, y, item.z);
      spot.rotation.set(shape && shape.beat ? shape.tilt : 0, time * (item.taken ? 9 : 1.5) + i, shape && !shape.beat ? shape.tilt : 0);
      spot.scale.setScalar(Math.max(1e-4, s) * (shape ? shape.scale : 1.1));
      spot.updateMatrix();
      if (item.mesh) {
        item.mesh.matrixAutoUpdate = false;
        item.mesh.matrix.copy(spot.matrix);
        item.mesh.visible = s > 0;
      } else {
        const n = index[item.kind] || 0;
        index[item.kind] = n + 1;
        const flap = Math.sin(time * (shape.beat || 0) + i * 2) * 0.85 + 0.2;
        shape.parts.forEach((p, k) => {
          const mesh = this.meshes[item.kind][k];
          if (p.wing) mesh.setMatrixAt(n, this.posed.multiplyMatrices(spot.matrix, this.beat.makeRotationZ(flap * p.wing)));
          else mesh.setMatrixAt(n, spot.matrix);
        });
      }
      glow.setXYZ(i, item.x, item.taken ? -50 : y, item.z);
    });
    Object.values(this.meshes).flat().forEach((m) => {
      m.instanceMatrix.needsUpdate = true;
    });
    if (glow) glow.needsUpdate = true;
  }
}
