// Everything there is to see at Lake Alice: the bat houses and their bats, the
// chapel, the lookout, the jetty, and the sign that says who has right of way.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, ShaderMaterial,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, place } from '../buildings.js';
import {
  backdrop, bikeRack, boardwalk, perimeter, timber,
} from '../scenery.js';
import { mulberry } from '../textures.js';
import { banks, shallows, surface } from '../water.js';
import { E, N, W } from '../world.js';
import { drawEdges, lump } from './edges.js';
import {
  HAND, PLAIN, placards, words,
} from './placards.js';

const LEVEL = -0.32; // water surface
export const HOUSES = [[-24, -50, 0], [0, -52, 1], [22, -50, 2]];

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
  // Double doors at the lake end, a lantern either side.
  place(m, s.x, 0, s.z - half, N);
  [-1, 1].forEach((k) => {
    m.wood.box(Math.min(0.03 * k, 1.1 * k), 0.3, 0.14, Math.max(0.03 * k, 1.1 * k), 3, 0.2, [0.74, 0.5, 0.3]);
    for (let y = 0.9; y < 2.9; y += 0.62) m.wood.box(k * 0.56 - 0.4, y - 0.02, 0.2, k * 0.56 + 0.4, y + 0.02, 0.215, 0.4);
    m.steel.bar([k * 0.14, 1.3, 0.24], [k * 0.14, 1.75, 0.24], 0.03, 0.03, 0.9);
    m.dark.box(k * 1.75 - 0.12, 1.9, 0.12, k * 1.75 + 0.12, 2.5, 0.36, 0.8);
    m.glow.box(k * 1.75 - 0.08, 1.98, 0.16, k * 1.75 + 0.08, 2.38, 0.38, [1.6, 0.95, 0.42]);
  });
  m.wood.box(-1.3, 3, 0.1, 1.3, 3.2, 0.26, 0.5, { bottom: true });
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

// Knees of the bald cypress: nobody is quite sure what they are for.
function knees(m, x, z, n, spread, seed) {
  const rand = mulberry(seed);
  place(m, 0, 0, 0, 0);
  for (let i = 0; i < n; i += 1) {
    const a = rand() * 6.283;
    const r = 0.7 + Math.sqrt(rand()) * spread;
    const [kx, kz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
    const h = 0.05 + rand() * 0.75;
    m.wood.tube([[kx, -0.9, kz, 0.24], [kx + 0.03, h * 0.4 - 0.2, kz, 0.15], [kx + 0.05, h, kz + 0.04, 0.09], [kx + 0.05, h + 0.07, kz + 0.04, 0.03]], 6, [0.62, 0.5, 0.4]);
  }
}

// A shake roof on four posts, with a viewer that has not taken quarters in years.
function lookout(m, x, z) {
  place(m, x, 0, z, 0);
  const [a, b] = [3.3, 3.1];
  [-a, a].forEach((i) => [-b, b].forEach((j) => {
    m.wood.box(i - 0.11, 0.5, j - 0.11, i + 0.11, 3.3, j + 0.11, 0.55);
    m.wood.bar([i, 2.5, j], [i - Math.sign(i) * 0.8, 3.25, j], 0.1, 0.1, 0.5);
    m.wood.bar([i, 2.5, j], [i, 3.25, j - Math.sign(j) * 0.8], 0.1, 0.1, 0.5);
  }));
  [-a, a].forEach((i) => m.wood.bar([i, 3.34, -b - 0.5], [i, 3.34, b + 0.5], 0.14, 0.2, 0.5));
  [-b, b].forEach((j) => m.wood.bar([-a - 0.5, 3.4, j], [a + 0.5, 3.4, j], 0.14, 0.2, 0.55));
  const [ox, oz] = [a + 0.9, b + 0.9];
  // Four courses of shakes a side, each lapping the one below.
  const rows = 5;
  for (let r = 0; r < rows; r += 1) {
    const at = (k, y) => [[-ox * k, y, oz * k], [ox * k, y, oz * k], [ox * k, y, -oz * k], [-ox * k, y, -oz * k]];
    const [lo, hi] = [1 - r / rows, 1 - (r + 1) / rows + 0.02];
    const [p, q] = [at(lo, 3.4 + r * 0.34), at(hi, 3.4 + (r + 1) * 0.34 - 0.05)];
    p.forEach((c, i) => {
      const n = (i + 1) % 4;
      m.wood.poly([c, p[n], q[n], q[i]], [0.42, 0.42, 0.62, 0.62].map((v) => v * (0.9 + ((r * 3 + i) % 4) * 0.06)));
      if (!r) m.wood.poly([p[n], c, [0, 5.02, 0]], 0.3);
    });
  }
  m.wood.box(-0.16, 5, -0.16, 0.16, 5.3, 0.16, 0.5);
  place(m, x - 3.4, 0.5, z + 1.6, W);
  m.steel.tube([[0, 0, 0, 0.16], [0, 0.05, 0, 0.16], [0, 0.07, 0, 0.05], [0, 1.02, 0, 0.05]], 8, 0.7);
  m.steel.tube([[0, 1.24, -0.24, 0.1], [0, 1.25, 0.05, 0.17], [0, 1.24, 0.22, 0.16]], 8, [0.36, 0.5, 0.52]);
  [-0.07, 0.07].forEach((u) => m.dark.tube([[u, 1.24, 0.2, 0.06], [u, 1.24, 0.27, 0.06]], 7, 0.8));
}

// A table to clean fish on, rods in their holders, and a bucket of hope.
function jetty(m) {
  place(m, 15.2, 0.5, 26, -Math.PI / 2);
  m.wood.box(-0.7, 0.86, -0.32, 0.7, 0.92, 0.32, 0.85, { bottom: true });
  [-0.6, 0.6].forEach((u) => [-0.25, 0.25].forEach((v) => m.wood.box(u - 0.04, 0, v - 0.04, u + 0.04, 0.86, v + 0.04, 0.5)));
  m.steel.box(-0.3, 0.92, -0.1, 0.1, 0.94, 0.1, 0.9);
  place(m, 0, 0.5, 0, 0);
  [[11, 28.9, 0.5, 1.5], [12.1, 28.9, 0.15, 1.7], [14.3, 28.9, -0.3, 1.6]].forEach(([x, z, dx, dz]) => {
    m.steel.tube([[x, 0.35, z, 0.035], [x + dx * 0.16, 0.8, z + dz * 0.16, 0.035]], 6, 0.6);
    m.dark.tube([[x, 0.4, z, 0.022], [x + dx * 0.5, 1.7, z + dz * 0.5, 0.012], [x + dx, 2.5, z + dz, 0.005]], 5, 0.9);
    m.steel.bar([x + dx, 2.5, z + dz], [x + dx * 1.25, -0.8, z + dz * 1.25], 0.006, 0.006, 1.4);
  });
  m.paint.tube([[13.1, 0, 28.3, 0.15], [13.1, 0.34, 28.3, 0.19]], 10, [0.62, 0.6, 0.52]);
  m.dark.tube([[13.1, 0.27, 28.3, 0.16], [13.1, 0.28, 28.3, 0.16]], 10, 0.6);
  m.paint.box(9.6, 0, 28.05, 10.2, 0.36, 28.45, [0.08, 0.2, 0.24]);
  m.paint.box(9.57, 0.36, 28.02, 10.23, 0.44, 28.48, [0.62, 0.6, 0.52], { bottom: true });
}

// The gate that decides how deep the lake is.
function sluice(m) {
  place(m, 42.6, 0, 21.5, W);
  [-1.15, 1.15].forEach((u) => m.concrete.box(u - 0.2, -0.9, -0.55, u + 0.2, 2.5, 0.1, 0.85));
  m.concrete.box(-1.35, 2.5, -0.6, 1.35, 2.72, 0.15, 0.95, { bottom: true });
  flat(m.dark, -0.95, -0.9, 0.95, 1.1, 0.12, [1.5, 1.1, 0.8]);
  for (let u = -0.7; u < 0.8; u += 0.7) m.dark.box(u - 0.05, -0.9, 0.12, u + 0.05, 1.1, 0.18, [1.9, 1.3, 0.9]);
  m.steel.tube([[0, 1.1, 0.1, 0.03], [0, 3.05, 0.1, 0.03]], 6, 0.7);
  const wheel = Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * 6.283) * 0.34, 3.05, 0.1 + Math.sin((i / 12) * 6.283) * 0.34, 0.025]);
  m.paint.tube(wheel, 5, [0.5, 0.12, 0.05], { cap: false });
  [0, 1.57].forEach((a) => m.paint.bar([-Math.cos(a) * 0.33, 3.05, 0.1 - Math.sin(a) * 0.33], [Math.cos(a) * 0.33, 3.05, 0.1 + Math.sin(a) * 0.33], 0.025, 0.025, [0.5, 0.12, 0.05]));
}

// What was left over from building the quarter pipe.
function leftovers(m) {
  place(m, 17.6, 0, 54.6, 0.14);
  for (let i = 0; i < 5; i += 1) m.wood.box(-0.62 + i * 0.03, i * 0.024, -1.2, 0.6 + i * 0.03, i * 0.024 + 0.02, 1.2, 0.8 + (i % 2) * 0.16);
  m.stone.box(-0.35, 0.12, -0.9, 0.2, 0.3, -0.5, [0.95, 0.92, 0.84]);
  m.stone.box(-0.3, 0.3, -0.85, 0.16, 0.44, -0.46, [0.85, 0.82, 0.76]);
  m.paint.tube([[0.35, 0.12, 0.3, 0.1], [0.35, 0.34, 0.3, 0.1]], 9, [0.55, 0.1, 0.16]);
  m.wood.bar([0.9, 0, 0.2], [1.02, 1.36, 0.02], 0.035, 0.035, 0.8);
  m.steel.box(0.76, -0.04, 0.18, 1.02, 0.3, 0.22, 0.7);
}

// Where the volunteers sit, and what they sat on.
function countingDeck(m, s) {
  boardwalk(m, s);
  [[-1.9, 0.3], [1.5, -0.2]].forEach(([u, turn]) => {
    place(m, s.x + u, s.top, s.z + 0.1, turn);
    m.steel.bar([-0.22, 0, -0.2], [-0.22, 0.82, 0.22], 0.025, 0.025, 0.7);
    m.steel.bar([0.22, 0, -0.2], [0.22, 0.82, 0.22], 0.025, 0.025, 0.7);
    m.steel.bar([-0.22, 0, 0.22], [-0.22, 0.44, -0.2], 0.025, 0.025, 0.7);
    m.steel.bar([0.22, 0, 0.22], [0.22, 0.44, -0.2], 0.025, 0.025, 0.7);
    m.plaster.box(-0.24, 0.42, -0.22, 0.24, 0.45, 0.2, [0.2, 0.26, 0.2], { bottom: true });
    m.plaster.box(-0.24, 0.56, 0.12, 0.24, 0.84, 0.15, [0.2, 0.26, 0.2], { bottom: true });
  });
}

// The raised crossing: asphalt up, bars of white across the top.
function crossing(m, s) {
  const [w, d, i] = [s.w / 2, s.d / 2, s.w / 2 - s.run];
  place(m, s.x, 0, s.z, 0);
  const TAR = [0.24, 0.24, 0.25];
  [-1, 1].forEach((k) => {
    const up = [[k * w, 0.005, k * d], [k * w, 0.005, -k * d], [k * i, s.top, -k * (d - s.run)], [k * i, s.top, k * (d - s.run)]];
    m.concrete.poly(up, TAR);
    const end = [[-k * w, 0.005, k * d], [k * w, 0.005, k * d], [k * i, s.top, k * (d - s.run)], [-k * i, s.top, k * (d - s.run)]];
    m.concrete.poly(end, TAR);
    // Teeth of white paint, so that it does not come as a surprise.
    for (let z = -d + 2.3; z < d - 2; z += 1.1) {
      const at = (t, v) => [k * (w - s.run * t), 0.012 + s.top * t, v];
      const tooth = [at(0.15, z), at(0.15, z + 0.7), at(0.85, z + 0.35)];
      m.concrete.poly(k < 0 ? tooth : tooth.reverse(), 1);
    }
  });
  const j = d - s.run;
  m.concrete.poly([[-i, s.top, j], [i, s.top, j], [i, s.top, -j], [-i, s.top, -j]], TAR);
  for (let u = -i + 0.35; u < i - 0.3; u += 1.05) m.concrete.poly([[u, s.top + 0.008, j], [u + 0.55, s.top + 0.008, j], [u + 0.55, s.top + 0.008, -j], [u, s.top + 0.008, -j]], 1.05);
}

// An island in the road: kerb all round, painted at the ends.
function median(m, s) {
  const [w, d] = [s.w / 2, s.d / 2];
  place(m, s.x, 0, s.z, 0);
  m.concrete.box(-w, 0, -d, w, s.top, d, 1, { foot: 0.7 });
  [-1, 1].forEach((k) => m.paint.box(Math.min(k * w, k * (w - 0.9)) - 0.01, 0.02, -d - 0.01, Math.max(k * w, k * (w - 0.9)) + 0.01, s.top + 0.006, d + 0.01, [0.6, 0.42, 0.06]));
  m.steel.bar([-w, s.top - 0.02, d - 0.02], [w, s.top - 0.02, d - 0.02], 0.05, 0.05, 1);
  m.steel.bar([-w, s.top - 0.02, -d + 0.02], [w, s.top - 0.02, -d + 0.02], 0.05, 0.05, 1);
}

// Yellow, square, and stood on its corner; the animal on it has found a board.
function crossingSign(g, w, h) {
  const [x, y, r] = [w / 2, h / 2, w / 2];
  const diamond = (k, ink) => {
    g.fillStyle = ink;
    g.beginPath();
    [[0, -1], [1, 0], [0, 1], [-1, 0]].forEach(([i, j]) => g.lineTo(x + i * r * k, y + j * r * k));
    g.fill();
  };
  diamond(1, '#17130b');
  diamond(0.95, '#d9a21c');
  diamond(0.89, '#17130b');
  diamond(0.86, '#d9a21c');
  g.fillStyle = '#17130b';
  const at = (i, j) => [x + i * r, y + j * r];
  g.beginPath();
  g.moveTo(...at(-0.62, 0.06));
  g.quadraticCurveTo(...at(-0.4, -0.1), ...at(-0.18, -0.14));
  g.quadraticCurveTo(...at(0.02, -0.2), ...at(0.18, -0.12));
  g.lineTo(...at(0.26, -0.2));
  g.lineTo(...at(0.32, -0.11));
  g.lineTo(...at(0.62, -0.04));
  g.lineTo(...at(0.62, 0.02));
  g.lineTo(...at(0.3, 0.06));
  g.quadraticCurveTo(...at(0.05, 0.1), ...at(-0.2, 0.06));
  g.quadraticCurveTo(...at(-0.4, 0.02), ...at(-0.62, 0.06));
  g.fill();
  [[-0.24, 0.02], [0.1, 0.04]].forEach(([i, j]) => g.fillRect(...at(i, j), r * 0.07, r * 0.13));
  g.fillRect(...at(-0.42, 0.15), r * 0.74, r * 0.045);
  [-0.3, 0.18].forEach((i) => {
    g.beginPath();
    g.arc(...at(i, 0.245), r * 0.055, 0, 7);
    g.fill();
  });
}

const BROWN = '#3d2c1c';
const CREAM = '#eadfc2';

function signs(kit) {
  const { m } = kit;
  const posts = (x, z, yaw, w, h, y = 0) => {
    place(m, x, y, z, yaw);
    [-1, 1].forEach((k) => m.wood.box(k * (w / 2 - 0.12) - 0.05, 0, -0.13, k * (w / 2 - 0.12) + 0.05, h, -0.02, 0.5));
  };
  const slab = (x, z, yaw, w, y0, y1) => {
    posts(x, z, yaw, w, y1);
    m.wood.box(-w / 2 - 0.05, y0 - 0.05, -0.03, w / 2 + 0.05, y1 + 0.05, -0.005, 0.45, { bottom: true });
  };
  // Two leaning panels to read while you wait for sunset.
  [[-2, 0], [9, -0.35]].forEach(([x, yaw]) => {
    place(m, x, 0, -40.6, yaw);
    [-0.5, 0.5].forEach((u) => m.steel.box(u - 0.03, 0, -0.03, u + 0.03, 0.86, 0.03, 0.5));
  });
  // Somebody read the second one, and somebody did not come back for it.
  place(m, 6.4, 0.46, -38.1, 0.5);
  for (let i = 0; i < 8; i += 1) {
    const [a, b] = [i, i + 1].map((k) => [Math.cos(k * 0.785) * 0.56, 0.42 + Math.sin(k * 0.785) * 0.4, Math.sin(k * 0.785) * 0.4 + 0.1]);
    m.plaster.poly([a, b, [0, 0.62, -0.32]], i % 2 ? [0.34, 0.08, 0.1] : [0.42, 0.4, 0.34]);
    m.plaster.poly([b, a, [0, 0.62, -0.32]], [0.12, 0.06, 0.07]);
  }
  m.dark.bar([0, 0.62, -0.32], [0, 0.03, 0.56], 0.02, 0.02, 1.2);
  // The frame of the crossing sign stands behind the rail you grind.
  place(m, 2.2, 0, -23.35, 0);
  [-0.72, 0.72].forEach((u) => m.steel.tube([[u, 0, 0, 0.04], [u, 2.1, 0, 0.04]], 7, 0.9));
  m.steel.bar([-0.72, 1.2, 0], [0.72, 1.2, 0], 0.04, 0.04, 0.9);
  // Two stout posts mark the one gap in the railing.
  place(m, 6.05, 0, -19, 0);
  [-1.1, 1.1].forEach((u) => {
    m.wood.tube([[u, -0.6, 0, 0.17], [u, 1.72, 0, 0.16], [u, 1.8, 0, 0.1]], 9, 0.5);
    m.plaster.tube([[u, 1.42, 0, 0.172], [u, 1.62, 0, 0.17]], 9, [0.66, 0.2, 0.05], { cap: false });
  });
  // The way on to the boardwalk.
  place(m, -14, 0, -23.3, 0);
  [-2.25, 2.25].forEach((u) => {
    m.wood.box(u - 0.14, 0, -0.14, u + 0.14, 3.5, 0.14, 0.6);
    m.wood.bar([u, 2.4, 0], [u - Math.sign(u) * 0.7, 3.15, 0], 0.1, 0.1, 0.5);
  });
  m.wood.box(-2.7, 3.12, -0.1, 2.7, 3.34, 0.1, 0.72, { bottom: true });
  m.wood.box(-1.55, 2.42, -0.05, 1.55, 3.08, 0.05, 0.5, { bottom: true });
  slab(40.8, 27.4, Math.PI * 0.75, 1.5, 0.75, 1.55);
  slab(-29.6, 33.4, E, 1.7, 0.7, 1.35);
  slab(1.8, 42, 0, 1.4, 0.75, 1.45);
  posts(-16.2, 46.6, 0.5, 1.3, 1.5);
  // Boards across the ends of the road.
  [[-59.6, E], [59.6, W]].forEach(([x, yaw]) => {
    place(m, x, 2.23, -31.5, yaw);
    [-1.5, 1.5].forEach((u) => m.wood.box(u - 0.05, 0, -0.05, u + 0.05, 1.5, 0.05, 0.6));
    for (let i = 0; i < 10; i += 1) m.paint.box(-2 + i * 0.4, 0.3, 0.05, -1.6 + i * 0.4, 0.52, 0.08, i % 2 ? [0.62, 0.56, 0.45] : [0.66, 0.2, 0.05], { bottom: true });
  });

  const closed = words('#c2521d', [['ROAD CLOSED', 0.42, 0.34, '#1a130c', PLAIN], ['for bats. Dusk to dawn.', 0.24, 0.74, '#1a130c', PLAIN]]);
  placards(kit, [
    { at: [-59.52, 2.95, -31.5, E], size: [2.8, 0.75], draw: closed },
    { at: [59.52, 2.95, -31.5, W], size: [2.8, 0.75], draw: closed },
    { at: [2.2, 0.95, -23.3, 0], size: [1.8, 1.8], draw: crossingSign },
    { at: [2.2, 0.95, -23.4, N], size: [1.8, 1.8], draw: crossingSign },
    { at: [2.2, 0.5, -23.3, 0], size: [1.2, 0.36], draw: words('#d9a21c', [['THEY GO FIRST', 0.62, 0.52, '#17130b', PLAIN]]) },
    { at: [9.4, 0.72, -18.8, N], size: [1.5, 0.5], draw: words(BROWN, [['RESIDENTS ONLY', 0.36, 0.34, CREAM], ['Teeth must be shown on request', 0.2, 0.74, CREAM]]) },
    { at: [-14, 2.46, -23.36, N], size: [3, 0.58], draw: words(BROWN, [['LAKE ALICE', 0.6, 0.36, CREAM], ['Do not feed the alligators', 0.24, 0.8, CREAM]]) },
    { at: [-14, 2.46, -23.24, 0], size: [3, 0.58], draw: words(BROWN, [['MUSEUM ROAD', 0.5, 0.36, CREAM], ['You are leaving the food chain', 0.24, 0.8, CREAM]]) },
    { at: [-2, 0.86, -40.44, 0], size: [1.2, 0.72], lean: 0.42, draw: words(BROWN, [['THE BAT HOUSES', 0.17, 0.2, CREAM], ['About 400,000 lodgers.', 0.11, 0.45, CREAM], ['They leave just after sunset', 0.11, 0.62, CREAM], ['and are back by breakfast.', 0.11, 0.78, CREAM]]) },
    { at: [9 - 0.05, 0.86, -40.45, -0.35], size: [1.2, 0.72], lean: 0.42, draw: words(BROWN, [['WHAT TO BRING', 0.17, 0.2, CREAM], ['1. A friend', 0.12, 0.45, CREAM], ['2. A hat', 0.12, 0.62, CREAM], ['3. Really, a hat', 0.12, 0.79, CREAM]]) },
    { at: [2.6, 1.5, -61.26, 0], size: [1.1, 0.8], draw: words('#22302a', [['TONIGHT', 0.2, 0.16, CREAM, HAND], ['412,306', 0.34, 0.48, CREAM, HAND], ['(two were birds)', 0.15, 0.82, CREAM, HAND]]) },
    { at: [40.8, 0.8, 27.4, Math.PI * 0.75], size: [1.5, 0.7], draw: words('#e2dccb', [['SPILLWAY', 0.32, 0.26, '#8c2414', PLAIN], ['No swimming. No boating.', 0.17, 0.58, '#22201b', PLAIN], ['Nothing about skating.', 0.17, 0.8, '#22201b', HAND]]) },
    { at: [-29.6, 0.75, 33.4, E], size: [1.7, 0.55], draw: words(BROWN, [['BAUGHMAN CENTER', 0.34, 0.36, CREAM], ['Quiet, please', 0.24, 0.74, CREAM]]) },
    { at: [1.8, 0.8, 42, 0], size: [1.4, 0.6], draw: words(BROWN, [['FISHING JETTY', 0.3, 0.32, CREAM], ['The residents eat first', 0.21, 0.72, CREAM]]) },
    { at: [-16.2, 0.75, 46.6, 0.5], size: [1.3, 0.75], draw: words('#a98b5d', [['NOT A', 0.34, 0.28, '#2a1a22', HAND], ['SKATEPARK', 0.34, 0.68, '#2a1a22', HAND]]) },
  ]);
}

const LOOKS = {
  chapel,
  boards: boardwalk,
  counting: countingDeck,
  table: crossing,
  median,
  log(m, s) {
    place(m, s.x, 0, s.z, s.yaw);
    m.wood.tube([[-0.9, 0.38, 0, 0.4], [0.9, 0.38, 0, 0.36]], 12, 0.5);
  },
};

export function dress(kit, world) {
  const { m } = kit;
  HOUSES.forEach(([x, z, kind]) => batHouse(m, x, z, kind));
  world.solids.forEach((s) => LOOKS[s.look]?.(m, s));
  drawEdges(kit, world);
  timber(m, world);
  signs(kit);
  lookout(m, -41.3, 8.5);
  [[-47.4, 2, 16, 2.6, 3], [-40, 1, 14, 2.4, 5], [-41.4, 16, 15, 2.6, 7], [-26, 16, 7, 1.6, 9], [14, 15, 7, 1.6, 11], [14, -12, 8, 1.8, 13]].forEach((k) => knees(m, ...k));
  jetty(m);
  sluice(m);
  leftovers(m);
  bikeRack(kit, 44.6, 0, 46.6, Math.PI, 4);

  // The mud the alligators have worn smooth, going under between the rocks.
  place(m, 0, 0, 0, 0);
  const MUD = [0.3, 0.24, 0.17];
  const slope = [[-19.3, 0.004], [-18.3, -0.1], [-17.2, -0.3], [-14.6, -0.8]];
  slope.slice(1).forEach(([z1, y1], i) => {
    const [z0, y0] = slope[i];
    m.concrete.poly([[1.6, y1, z1], [10.8, y1, z1], [10.8, y0, z0], [1.6, y0, z0]], MUD);
  });
  [[1.9, -14.6, 0.5], [9.6, -14.9, 0.42]].forEach(([x, z, r], i) => lump(m.stone, x, z, r, 0.2, 40 + i, [0.5, 0.48, 0.4], -0.8));

  const { shore } = world;
  banks(kit, shore, [-4, 10]);
  // Dark and green looking down, the violet of the upper sky looking across.
  surface(kit, {
    x: -3, z: 10, w: 112, d: 76, y: LEVEL, down: [0.022, 0.035, 0.026], across: [0.34, 0.25, 0.25],
  });
  shallows(kit, shore.map(([x, z]) => (x > 1 && x < 11 && z < 0 ? [x, z + 5] : [x, z])), [-4, 10], LEVEL);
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
