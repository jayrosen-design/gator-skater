// How the Florida Museum is dressed: each gallery with walls, light and a gate
// of its own, made of whatever is inside it.
import {
  BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshStandardMaterial, ShaderMaterial, Vector2,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { flat, flatRoof, place } from '../buildings.js';
import { frame, pendant } from '../interiors.js';
import {
  backdrop, bikeRack, boardwalk, newsBoxes, perimeter, piece, timber,
} from '../scenery.js';
import { mulberry, rippleTexture } from '../textures.js';
import { surface } from '../water.js';
import {
  N, S, E, W,
} from '../world.js';
import {
  around, ball, blob, BLOCK, gator, HAND, lamplight, outline, printer, SERIF, silhouette, TYPED, words,
} from './indoor-dress.js';

const CEIL = 7.5;
const TOP = 9.5;
const HALF = 0.31; // from the middle of a wall to just in front of it
const ORANGE = [0.5, 0.165, 0.075];
const BLUE = [0.055, 0.092, 0.135];
const IVORY = [0.42, 0.27, 0.14]; // bones out of a tannin river are brown
const BRASS = [1.3, 0.92, 0.36];
const EAVE = 15; // the screen enclosure
const RIDGE = 20;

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

// ------------------------------------------------------------------ gates
const GATES = {
  lobby: ['stone', [0.95, 0.88, 0.74], '#5a3a22', 'LOBBY', 'Mammoth, maps, way out'],
  fossils: ['stone', [0.4, 0.27, 0.17], '#ecd3a0', 'FLORIDA FOSSILS', 'Fifty million years. Mind the jaws.'],
  springs: ['tile', [0.14, 0.4, 0.5], '#eef6ee', 'WATER SHAPES FLORIDA', 'Rain goes in. Rivers come out.'],
  rainforest: ['wood', [0.52, 0.56, 0.36], '#f6eec6', 'BUTTERFLY RAINFOREST', 'Check yourself for passengers on the way out.'],
  coast: ['wood', [1.5, 1.3, 1], '#4a3524', 'SOUTH FLORIDA', 'Tide is out. Back at four.'],
  snake: ['plaster', [0.035, 0.07, 0.04], '#c9d46e', 'TITANOBOA', 'As long as a bus. Worse on time.'],
};

// Two piers and a deep lintel round a doorway, in the stuff of the gallery it
// leads to, so that from any room you can tell what is next door.
function gate({ m, prints, green }, to, x, z, yaw, { w = 5, head = 3.6 } = {}) {
  const [mat, tint, ink, name, line] = GATES[to];
  const b = m[mat];
  place(m, x, 0, z, yaw);
  const inner = w / 2 + 0.14;
  const top = head + 1.36;
  [-1, 1].forEach((k) => {
    const pier = (y0, y1, wide, deep, shade) => b.box(Math.min(k * inner, k * (inner + wide)), y0, 0, Math.max(k * inner, k * (inner + wide)), y1, deep, tint.map((v) => v * shade));
    if (to === 'fossils') [[0, 0.9, 0.86, 1.3], [0.9, 1.5, 0.7, 0.8], [1.5, 2.6, 0.8, 1.1], [2.6, 3, 0.64, 0.7], [3, top, 0.74, 1]].forEach(([y0, y1, wide, shade]) => pier(y0, y1, wide, wide * 0.3, shade));
    else pier(0, top, 0.6, 0.18, 1);
    if (to === 'snake') {
      const coil = Array.from({ length: 34 }, (_, i) => [k * (inner + 0.3) + Math.sin(i * 0.62) * 0.36, 0.1 + i * 0.13, 0.12 + Math.cos(i * 0.62) * 0.14, 0.09 + Math.sin((i / 33) * Math.PI) * 0.05]);
      for (let i = 0; i < 33; i += 3) m.paint.tube(coil.slice(i, i + 4), 7, (i / 3) % 2 ? [0.09, 0.07, 0.03] : [0.32, 0.26, 0.09], { cap: false });
    }
    if (to === 'rainforest') {
      clump(green, x + Math.cos(yaw) * k * (inner + 0.4), top + 0.1, z - Math.sin(yaw) * k * (inner + 0.4), mulberry(Math.round(x + z) + 40 + k), {
        leaves: 12, len: 1.1, w: 0.12, lift: 0.5, tint: [0.1, 0.22, 0.05],
      });
    }
  });
  b.box(-inner - 0.72, head + 0.14, 0, inner + 0.72, top, 0.26, tint, { bottom: true });
  b.box(-inner - 0.82, top, 0, inner + 0.82, top + 0.12, 0.34, tint.map((v) => v * 0.75), { bottom: true });
  prints.hang(0, head + 0.76, 0.275, w + 1, 1.06, (g, gw) => {
    words(g, name, gw / 2, 40, 56, ink, { font: BLOCK, room: gw - 30 });
    words(g, line, gw / 2, 86, 25, ink, { room: gw - 30 });
  }, { fine: 0.9 });
}

// A panel of text by an exhibit: a heading, and what the museum wants you to know.
function panel({ m, prints }, x, z, yaw, y, w, h, back, ink, [title, ...lines], draw) {
  place(m, x, 0, z, yaw);
  frame(m, 0, y, w, h, 0.4);
  prints.hang(0, y, 0.06, w, h, (g, gw, gh) => {
    g.fillStyle = back;
    g.fillRect(0, 0, gw, gh);
    if (draw) draw(g, gw, gh);
    const size = Math.min(gh * 0.2, 44);
    words(g, title, gw / 2, size * 0.95, size, ink, { font: BLOCK, room: gw - 30 });
    lines.forEach((line, i) => words(g, line, gw / 2, size * 1.95 + i * size * 0.74, size * 0.56, ink, { room: gw - 30 }));
  });
}

// ------------------------------------------------------------------ things
// What stands on the floor, by its look, drawn where it stands.
const DRAW = {
  desk({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.wood.box(-hw, 0, -hd, hw, top - 0.07, hd, 0.75, { top: false, foot: 0.6 });
    for (let x = -hw + 0.3; x < hw; x += 0.63) m.wood.box(x - 0.26, 0.12, -hd - 0.03, x + 0.26, top - 0.18, -hd, 0.95);
    m.stone.box(-hw - 0.05, top - 0.07, -hd - 0.05, hw + 0.05, top, hd + 0.05, [1, 0.92, 0.78], { bottom: true });
    prints.lay([[1.3, 0.38, -hd - 0.035], [-1.3, 0.38, -hd - 0.035], [-1.3, 0.8, -hd - 0.035], [1.3, 0.8, -hd - 0.035]], 2.6, 0.42, (g, gw, gh) => {
      g.fillStyle = '#17323f';
      g.fillRect(0, 0, gw, gh);
      words(g, 'TICKETS', gw / 2, gh / 2 + 1, 30, '#f4ead2', { font: BLOCK });
    });
  },
  shop({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.wood.box(-hw, 0, -hd, hw, top - 0.06, hd, [0.5, 0.62, 0.6], { top: false, foot: 0.6 });
    m.wood.box(-hw - 0.05, top - 0.06, -hd - 0.05, hw + 0.05, top, hd + 0.05, 1.1, { bottom: true });
    prints.lay([[hw - 0.2, 0.14, -hd - 0.01], [-hw + 0.2, 0.14, -hd - 0.01], [-hw + 0.2, 0.86, -hd - 0.01], [hw - 0.2, 0.86, -hd - 0.01]], w - 0.4, 0.72, (g, gw) => {
      words(g, 'GIFT SHOP', gw / 2, 26, 38, '#f4ead2', { font: BLOCK });
      words(g, 'Shark teeth 50 cents. Real ones, 51.', gw / 2, 56, 17, '#e3cf9c');
    });
  },
  donations({ m, prints }, { w, d, top }) {
    m.wood.box(-w / 2, 0, -d / 2, w / 2, 0.5, d / 2, 0.6);
    m.pane.box(-w / 2 + 0.03, 0.5, -d / 2 + 0.03, w / 2 - 0.03, top, d / 2 - 0.03);
    for (let i = 0; i < 16; i += 1) m.steel.tube([[-0.2 + ((i * 0.13) % 0.4), 0.5, -0.2 + ((i * 0.17) % 0.4), 0.05], [-0.2 + ((i * 0.13) % 0.4), 0.52 + (i % 3) * 0.02, -0.2 + ((i * 0.17) % 0.4), 0.05]], 7, i % 3 ? BRASS : 1);
    m.paint.tube([[0.1, 0.62, 0.1, 0.07], [0.17, 0.64, 0.1, 0.07]], 10, [0.9, 0.86, 0.7]);
    prints.lay([[w / 2, 0.1, -d / 2 - 0.01], [-w / 2, 0.1, -d / 2 - 0.01], [-w / 2, 0.44, -d / 2 - 0.01], [w / 2, 0.44, -d / 2 - 0.01]], w, 0.34, (g, gw) => {
      words(g, 'DONATIONS', gw / 2, 12, 11, '#f4ead2', { font: BLOCK });
      words(g, 'Who put a wheel in', gw / 2, 26, 9, '#e3cf9c');
    });
  },
  plinth({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.stone.box(-hw, 0, -hd, hw, top, hd, [0.5, 0.36, 0.25]);
    m.glow.box(-hw - 0.01, 0.03, -hd + 0.2, -hw, 0.07, hd - 0.2, [2, 1.2, 0.5]);
    prints.lay([[-hw - 0.015, 0.09, -1.8], [-hw - 0.015, 0.09, 1.8], [-hw - 0.015, 0.33, 1.8], [-hw - 0.015, 0.33, -1.8]], 3.6, 0.24, (g, gw) => words(g, 'AMERICAN MASTODON · do not feed (extinct)', gw / 2, 12, 17, '#ecd3a0', { room: gw - 10 }));
  },
  // The mammoth came in this. It was meant to stay in this.
  crate({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.wood.box(-hw + 0.04, 0, -hd + 0.04, hw - 0.04, top - 0.03, hd - 0.04, 0.8);
    for (let y = 0.04; y < top - 0.1; y += 0.17) m.wood.box(-hw, y, -hd, hw, y + 0.145, hd, 0.95 + ((y * 100) % 3) * 0.08, { top: false });
    [-hw, hw - 0.14].forEach((x) => [-hd - 0.04, hd].forEach((z) => m.wood.box(x, 0, z, x + 0.14, top, z + 0.04, 0.7)));
    m.wood.box(-hw - 0.02, top - 0.05, -hd - 0.05, hw + 0.02, top, hd + 0.05, 1, { bottom: true });
    [[-1, W], [1, E]].forEach(([k]) => prints.lay([[k * (hw + 0.01), 0.24, k * 0.76], [k * (hw + 0.01), 0.24, -k * 0.76], [k * (hw + 0.01), 0.68, -k * 0.76], [k * (hw + 0.01), 0.68, k * 0.76]], 1.52, 0.44, (g, gw) => {
      words(g, '1 MAMMOTH', gw / 2, 14, 22, '#2a1a0c', { font: BLOCK });
      words(g, 'THIS WAY UP', gw / 2, 33, 13, '#8f2f1c', { font: BLOCK });
    }));
    [-1, 1].forEach((k) => prints.lay([[-k * 1.1, 0.3, k * (hd + 0.045)], [k * 1.1, 0.3, k * (hd + 0.045)], [k * 1.1, 0.66, k * (hd + 0.045)], [-k * 1.1, 0.66, k * (hd + 0.045)]], 2.2, 0.36, (g, gw) => words(g, 'HANDLE WITH CARE', gw / 2, 18, 24, '#2a1a0c', { font: BLOCK, room: gw - 10 })));
  },
  // An exhibit that turned out to be from another state.
  skip({ m, prints }, { w, d }) {
    const [hw, hd] = [w / 2, d / 2];
    const RUST = [0.32, 0.36, 0.1];
    m.paint.box(-hw, 0.12, -hd, hw, 1.25, hd, RUST, { top: false, foot: 0.6 });
    m.dark.poly([[-hw, 0.95, hd], [hw, 0.95, hd], [hw, 0.95, -hd], [-hw, 0.95, -hd]], 0.8);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(([i, k]) => m.paint.box(i * hw - (i ? 0.06 : hw), 1.17, k * hd - (k ? 0.06 : hd), i * hw + (i ? 0.06 : hw), 1.3, k * hd + (k ? 0.06 : hd), RUST.map((v) => v * 1.4)));
    const REX = [0.2, 0.42, 0.16];
    m.paint.tube([[0, 0.9, 1.6, 0.04], [0, 1.1, 0.9, 0.2], [0, 1.45, 0.1, 0.42], [0, 1.95, -0.5, 0.36], [0, 2.4, -0.8, 0.22], [0, 2.7, -1, 0.26], [0, 2.72, -1.3, 0.3], [0, 2.62, -1.8, 0.2], [0, 2.58, -2.05, 0.12]], 10, REX);
    m.paint.tube([[0, 2.42, -1.1, 0.12], [0, 2.3, -1.5, 0.14], [0, 2.3, -1.86, 0.08]], 8, REX);
    [-1, 1].forEach((k) => {
      m.paint.tube([[k * 0.3, 1.95, -0.62, 0.08], [k * 0.36, 1.75, -0.9, 0.05], [k * 0.3, 1.86, -1.06, 0.03]], 6, REX);
      ball(m.paint, k * 0.24, 2.84, -1.34, 0.07, [0.9, 0.86, 0.6], 7);
      ball(m.dark, k * 0.29, 2.85, -1.38, 0.035, 0.4, 6);
    });
    prints.lay([[-hw - 0.012, 0.4, -1.5], [-hw - 0.012, 0.4, 1.5], [-hw - 0.012, 1.05, 1.5], [-hw - 0.012, 1.05, -1.5]], 3, 0.65, (g, gw) => {
      words(g, 'WRONG STATE', gw / 2, 22, 34, '#f0e6cc', { font: BLOCK, room: gw });
      words(g, 'free to a good home (tall)', gw / 2, 51, 19, '#f0e6cc', { font: HAND });
    });
  },
  // Backed into its bay, with its nose to the west.
  van({ m, prints }, { w, d }) {
    const [hw, hd] = [w / 2, d / 2];
    const CREAMY = [0.78, 0.7, 0.54];
    m.paint.box(-hw + 1.1, 0.35, -hd, hw, 2.25, hd, CREAMY, { bottom: true, foot: 0.75 });
    m.paint.box(-hw, 0.35, -hd, -hw + 1.1, 1.15, hd, CREAMY, { bottom: true, foot: 0.75 });
    [1, -1].forEach((k) => {
      const side = [[-hw + 0.35, 1.15, k * hd], [-hw + 1.1, 1.15, k * hd], [-hw + 1.1, 2.1, k * hd * 0.96]];
      m.glass.poly(k > 0 ? side : side.reverse(), 1);
      [-hw + 0.85, hw - 0.9].forEach((x) => m.dark.tube([[x, 0.36, k * (hd - 0.2), 0.36], [x, 0.36, k * (hd + 0.03), 0.36]], 12, 0.6));
      m.paint.box(-hw + 1.1, 0.8, Math.min(k * hd, k * (hd + 0.012)), hw, 1, Math.max(k * hd, k * (hd + 0.012)), BLUE);
      prints.lay([[-k * 1.7 + 0.5, 1.12, k * (hd + 0.015)], [k * 1.7 + 0.5, 1.12, k * (hd + 0.015)], [k * 1.7 + 0.5, 2, k * (hd + 0.015)], [-k * 1.7 + 0.5, 2, k * (hd + 0.015)]], 3.4, 0.88, (g, gw) => {
        words(g, 'FLORIDA MUSEUM', gw / 2, 28, 34, '#27495a', { font: BLOCK, room: gw });
        words(g, 'OLD BONES, SLOW DRIVER', gw / 2, 66, 20, '#7a2f1c', { font: BLOCK, room: gw });
      });
    });
    m.glass.poly([[-hw + 0.35, 1.15, -hd + 0.04], [-hw + 0.35, 1.15, hd - 0.04], [-hw + 1.1, 2.18, hd - 0.1], [-hw + 1.1, 2.18, -hd + 0.1]], 1);
    [-0.7, 0.7].forEach((z) => m.glow.box(-hw - 0.01, 0.72, z - 0.13, -hw, 0.94, z + 0.13, [0.9, 0.8, 0.6]));
    m.dark.box(-hw - 0.08, 0.36, -hd, -hw, 0.56, hd, 1.2);
  },
  forklift({ m, prints }, { w }) {
    const hw = w / 2;
    const YELLOW = [0.72, 0.4, 0.03];
    m.paint.box(-0.2, 0.3, -0.55, hw, 0.95, 0.55, YELLOW, { bottom: true });
    m.dark.box(0.2, 0.95, -0.3, 0.75, 1.1, 0.3);
    m.dark.box(0.75, 0.95, -0.3, 0.85, 1.6, 0.3);
    [[-0.1, -0.5], [-0.1, 0.5], [hw - 0.15, -0.5], [hw - 0.15, 0.5]].forEach(([x, z]) => m.dark.bar([x, 0.9, z], [x * 0.9, 2.05, z], 0.06, 0.06));
    m.paint.box(-0.16, 2.02, -0.55, hw - 0.1, 2.08, 0.55, YELLOW, { bottom: true });
    [-0.3, 0.3].forEach((z) => {
      m.dark.box(-0.36, 0.1, z - 0.05, -0.26, 2.1, z + 0.05);
      m.steel.box(-hw, 0.12, z - 0.06, -0.3, 0.17, z + 0.06, 0.7);
    });
    [[0.05, 0.26], [hw - 0.3, 0.22]].forEach(([x, rad]) => [-1, 1].forEach((k) => m.dark.tube([[x, rad, k * 0.42, rad], [x, rad, k * 0.6, rad]], 11, 0.6)));
    m.wood.box(-hw + 0.05, 0.17, -0.42, -0.42, 0.85, 0.42, 1);
    prints.lay([[-hw + 0.04, 0.25, -0.4], [-hw + 0.04, 0.25, 0.4], [-hw + 0.04, 0.77, 0.4], [-hw + 0.04, 0.77, -0.4]], 0.8, 0.52, (g, gw) => ['1 MAMMOTH', '(KEYRING)'].forEach((line, i) => words(g, line, gw / 2, 17 + i * 18, 13, '#2a1a0c', { font: BLOCK, room: gw - 8 })));
  },
  // Lit from under the lid, so the case is a lamp for whatever is in it.
  case({ m }, { w, d, top, x: sx }) {
    const [hw, hd] = [w / 2, d / 2];
    const long = d > w;
    const rand = mulberry(Math.round(sx * 10));
    m.wood.box(-hw, 0, -hd, hw, 0.42, hd, 0.36, { foot: 0.6 });
    m.paint.box(-hw + 0.03, 0.42, -hd + 0.03, hw - 0.03, 0.44, hd - 0.03, [0.1, 0.13, 0.1]);
    [[-hw, -hd], [hw - 0.05, -hd], [-hw, hd - 0.05], [hw - 0.05, hd - 0.05]].forEach(([x, z]) => m.dark.box(x, 0.42, z, x + 0.05, top - 0.04, z + 0.05));
    m.pane.box(-hw + 0.02, 0.44, -hd + 0.02, hw - 0.02, top - 0.06, hd - 0.02, 1, { top: false });
    m.glow.box(-hw + 0.1, top - 0.085, -hd + 0.1, hw - 0.1, top - 0.07, hd - 0.1, [2.2, 1.6, 0.9], { bottom: true });
    m.wood.box(-hw - 0.02, top - 0.07, -hd - 0.02, hw + 0.02, top, hd + 0.02, 0.46, { bottom: true });
    // Teeth, vertebrae and long bones.
    const span = (long ? d : w) - 0.8;
    for (let i = 0; i < 9; i += 1) {
      const u = -span / 2 + (span * i) / 8;
      const v = (rand() - 0.5) * 0.4;
      const [x, z] = long ? [v, u] : [u, v];
      if (i % 3 === 0) m.plaster.tube([[x - 0.02, 0.44, z, 0.13], [x, 0.6, z, 0.09], [x + 0.05, 0.76, z, 0.01]], 5, [0.5, 0.44, 0.36]);
      else if (i % 3 === 1) m.plaster.tube([[x, 0.5, z - 0.16, 0.08], [x, 0.5, z - 0.08, 0.045], [x, 0.5, z + 0.1, 0.045], [x, 0.5, z + 0.18, 0.075]], 7, IVORY.map((k) => k * 1.5));
      else m.plaster.tube([[x - 0.07, 0.55, z, 0.11], [x + 0.07, 0.55, z, 0.11]], 9, [0.8, 0.64, 0.42]);
    }
  },
  containerRamp({ m }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.steel.poly([[hw, 0, -hd], [-hw, 0, -hd], [-hw, top, hd], [hw, top, hd]], [0.75, 0.76, 0.78]);
    [-1, 1].forEach((k) => {
      const side = [[k * hw, 0, hd], [k * hw, 0, -hd], [k * hw, top, hd]];
      m.steel.poly(k > 0 ? side : side.reverse(), [0.35, 0.36, 0.38]);
    });
    for (let z = -hd + 0.4; z < hd; z += 0.5) {
      const y = ((z + hd) / d) * top;
      m.steel.bar([-hw + 0.1, y, z], [hw - 0.1, y, z], 0.05, 0.03, 0.5);
    }
  },
  container({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    const tint = top > 3 ? [0.62, 0.13, 0.04] : [0.03, 0.17, 0.4];
    m.paint.box(-hw + 0.06, 0.12, -hd + 0.06, hw - 0.06, top - 0.1, hd - 0.06, tint, { top: false, foot: 0.7 });
    m.steel.poly([[-hw, top, hd], [hw, top, hd], [hw, top, -hd], [-hw, top, -hd]], [0.62, 0.62, 0.6]);
    [[-hw, 0, -hd, hw, 0.16, hd], [-hw, top - 0.16, -hd, hw, top - 0.004, hd]].forEach((b) => m.paint.box(...b, tint.map((v) => v * 0.7), { top: false, bottom: true }));
    for (let z = -hd + 0.25; z < hd - 0.1; z += 0.3) [-hw, hw - 0.07].forEach((x) => m.paint.box(x, 0.16, z - 0.07, x + 0.07, top - 0.16, z + 0.07, tint, { top: false }));
    [[-hw, -hd], [hw - 0.16, -hd], [-hw, hd - 0.16], [hw - 0.16, hd - 0.16]].forEach(([x, z]) => m.paint.box(x, 0, z, x + 0.16, top - 0.004, z + 0.16, tint.map((v) => v * 0.7), { top: false }));
    m.paint.box(-hw, top - 0.08, -hd - 0.03, hw, top + 0.004, -hd + 0.15, ORANGE);
    prints.lay([[hw + 0.012, 1.3, 1.7], [hw + 0.012, 1.3, -1.7], [hw + 0.012, 2.1, -1.7], [hw + 0.012, 2.1, 1.7]], 3.4, 0.8, (g, gw) => {
      words(g, top > 3 ? 'BONES' : 'MORE BONES', gw / 2, 28, 46, '#f0e6cc', { font: BLOCK, room: gw });
      words(g, top > 3 ? 'and one doormat' : 'this end: also bones', gw / 2, 66, 22, '#f0e6cc', { font: HAND });
    }, { fine: 0.7 });
  },
  boat({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.paint.box(-hw + 0.5, 0.1, -hd + 0.15, hw - 0.1, top - 0.1, hd - 0.15, [0.93, 0.93, 0.9], { foot: 0.7 });
    m.paint.box(-hw, 0.45, -hd, hw, top, hd, ORANGE);
    m.wood.poly([[-hw + 0.12, top + 0.004, hd - 0.12], [hw - 0.12, top + 0.004, hd - 0.12], [hw - 0.12, top + 0.004, -hd + 0.12], [-hw + 0.12, top + 0.004, -hd + 0.12]], 0.9);
    m.glow.poly([[-2, top + 0.01, 0.6], [2.2, top + 0.01, 0.6], [2.2, top + 0.01, -0.6], [-2, top + 0.01, -0.6]], [0.12, 0.85, 1.05]);
    [-1.3, -0.6, 0.1, 0.8, 1.5].forEach((x) => m.steel.box(x - 0.03, top, -0.6, x + 0.03, top + 0.02, 0.6, 0.9));
    [-1, 1].forEach((k) => prints.lay([[-k * 1.6, 0.14, k * hd * 0.9], [k * 1.6, 0.14, k * hd * 0.9], [k * 1.6, 0.42, k * hd * 0.9], [-k * 1.6, 0.42, k * hd * 0.9]], 3.2, 0.28, (g, gw) => words(g, 'SPRING QUEEN', gw / 2, 15, 26, '#1c3a6c', { font: SERIF })));
  },
  // A rounded kerb of limestone, wet on the inside.
  kerb({ m }, { w, d, top }) {
    const long = d > w;
    const [hw, hd] = [w / 2, d / 2];
    const n = Math.round(Math.max(w, d) / 0.7);
    for (let i = 0; i < n; i += 1) {
      const k = 0.6 + ((i * 7 + Math.round(w * 9)) % 5) * 0.05;
      const [u, v] = [-Math.max(hw, hd) + (i / n) * Math.max(w, d), -Math.max(hw, hd) + ((i + 1) / n) * Math.max(w, d)];
      const tint = [k, k * 0.92, k * 0.76];
      const lip = tint.map((c) => c * 1.25);
      if (long) {
        m.stone.box(-hw + 0.05, -0.3, u, hw - 0.05, top - 0.14, v, tint, { top: false });
        m.stone.box(-hw, top - 0.14, u + 0.01, hw, top, v - 0.01, lip, { bottom: true });
      } else {
        m.stone.box(u, -0.3, -hd + 0.05, v, top - 0.14, hd - 0.05, tint, { top: false });
        m.stone.box(u + 0.01, top - 0.14, -hd, v - 0.01, top, hd, lip, { bottom: true });
      }
    }
  },
  dock({ m, prints }, { w, d, top }) {
    const [hw, hd] = [w / 2, d / 2];
    m.concrete.box(-hw, 0, -hd, hw, top, hd, 0.8, { foot: 0.7 });
    m.paint.box(-hw - 0.02, top - 0.14, -hd, -hw, top - 0.02, hd, [0.7, 0.42, 0.04]);
    for (let z = -hd + 0.6; z < hd; z += 1.5) m.dark.box(-hw - 0.16, 0.24, z, -hw, 0.72, z + 0.34, 1.3);
    prints.lay([[-hw - 0.03, 0.18, -1.5], [-hw - 0.03, 0.18, 1.5], [-hw - 0.03, 0.62, 1.5], [-hw - 0.03, 0.62, -1.5]], 3, 0.44, (g, gw) => words(g, 'EXHIBITS THIS WAY UP', gw / 2, 23, 26, '#4a3a28', { font: BLOCK, room: gw - 10 }));
  },
};

// ------------------------------------------------------------------ rooms
function butterfly(g, x, y, s, color, edge) {
  [-1, 1].forEach((k) => {
    blob(g, x + k * s * 0.52, y - s * 0.24, s * 0.52, s * 0.36, edge, k * -0.5);
    blob(g, x + k * s * 0.48, y - s * 0.22, s * 0.4, s * 0.26, color, k * -0.5);
    blob(g, x + k * s * 0.38, y + s * 0.32, s * 0.34, s * 0.32, edge, k * 0.4);
    blob(g, x + k * s * 0.36, y + s * 0.3, s * 0.24, s * 0.22, color, k * 0.4);
  });
  blob(g, x, y, s * 0.08, s * 0.44, '#241a12');
}

// The wall over the door to the rainforest: thousands of butterflies in rows,
// and from the front door they are one.
function wallOfWings({ m, prints }) {
  place(m, 0, 0, 4 - HALF, N);
  const big = (x, y) => {
    const u = Math.abs(x) / 10.4;
    const v = (y - 6.05) / 1.35;
    const upper = ((u - 0.52) / 0.46) ** 2 + ((v - 0.28 - u * 0.25) / 0.7) ** 2;
    const lower = ((u - 0.36) / 0.32) ** 2 + ((v + 0.52) / 0.5) ** 2;
    return Math.min(upper, lower);
  };
  const rows = (x0, y0, w, h) => prints.hang(x0 + w / 2, y0 + h / 2, 0.012, w, h, (g, gw, gh) => {
    g.fillStyle = '#efe4c8';
    g.fillRect(0, 0, gw, gh);
    const step = 26;
    for (let cy = step / 2; cy < gh; cy += step) {
      for (let cx = step / 2; cx < gw; cx += step) {
        const near = big(x0 + cx / 100, y0 + h - cy / 100);
        const k = ((cx * 7 + cy * 3) % 5) / 5;
        const [color, edge] = near < 0.72 ? [['#2f7fd0', '#3f93dc', '#2a6cc0'][Math.floor(k * 3)], '#16202c']
          : near < 1 ? ['#23303a', '#131a20'] : [['#d8a24a', '#c9b48a', '#c4793a', '#b9a27c', '#dcc38c'][Math.floor(k * 5)], '#8a6a44'];
        butterfly(g, cx, cy, 11.5, color, edge);
      }
    }
  }, { fine: 0.5 });
  rows(-13.6, 4.72, 9.5, 2.66);
  rows(4.1, 4.72, 9.5, 2.66);
  rows(-4.1, 5.62, 8.2, 1.76);
  m.wood.box(-13.7, 4.62, 0, -4.1, 4.72, 0.09, 0.6, { bottom: true });
  m.wood.box(4.1, 4.62, 0, 13.7, 4.72, 0.09, 0.6, { bottom: true });
  prints.hang(-9, 4.56, 0.1, 5, 0.2, (g, gw) => words(g, 'WALL OF WINGS · 13,000 butterflies · each one pinned by hand', gw / 2, 10, 14, '#f4ead2', { room: gw }));
}

function lobby(kit) {
  const { m, prints, light } = kit;
  gate(kit, 'fossils', 14 - HALF, -12, W, { w: 5.4, head: 4 });
  gate(kit, 'springs', -14 + HALF, -12, E, { w: 5.4, head: 4 });
  gate(kit, 'rainforest', 0, 4 - HALF, N, { w: 6, head: 4 });
  wallOfWings(kit);
  // A round roof light, so the sun is always on him.
  place(m, 0, CEIL, -12, 0);
  const ring = (r, y) => Array.from({ length: 24 }, (_, i) => [Math.sin((i / 24) * 6.283) * r, y, Math.cos((i / 24) * 6.283) * r]);
  m.glow.poly(ring(3.2, -0.4).reverse(), [1.5, 1.75, 1.9]);
  m.wood.tube([[0, -0.46, 0, 3.6], [0, 0.02, 0, 3.6]], 24, 0.5, { cap: false });
  ring(3.4, -0.44).forEach((p, i, all) => m.wood.bar(p, all[(i + 1) % 24], 0.5, 0.1, 0.8));
  [0, Math.PI / 3, -Math.PI / 3].forEach((a) => m.dark.bar([Math.sin(a) * -3.2, -0.42, Math.cos(a) * -3.2], [Math.sin(a) * 3.2, -0.42, Math.cos(a) * 3.2], 0.08, 0.06));
  light.cone(0, -12, 0.55, CEIL - 0.5, 4.4, [0.1, 0.1, 0.085], 3.1);
  light.pool(0, -12, 6, [0.16, 0.14, 0.1]);
  // What the walls have to say.
  [[-14 + HALF, -21.6, E, ['EVERYTHING IN HERE', 'LIVED WITHIN ONE', 'TANK OF GAS.']], [14 - HALF, -3, W, ['ADMISSION IS FREE.', 'SO IS THE EXIT.', 'TAKE YOUR TIME.']]].forEach(([x, z, yaw, lines]) => {
    place(m, x, 0, z, yaw);
    prints.hang(0, 4.7, 0.012, 9.4, 3.2, (g, gw) => lines.forEach((line, i) => words(g, line, 30, 60 + i * 96, 78, ['#7a3a1c', '#7a3a1c', '#27495a'][i], { font: BLOCK, align: 'left', room: gw - 40 })), { fine: 0.3 });
  });
  // His name on the slope of the stand.
  place(m, 0, 0, -12, N);
  prints.lay([[-2.1, 0.1, 4.28], [2.1, 0.1, 4.28], [1.7, 0.44, 3.32], [-1.7, 0.44, 3.32]], 4.2, 1.02, (g, gw) => {
    words(g, 'COLUMBIAN MAMMOTH', gw / 2, 34, 38, '#f0dfb8', { font: BLOCK, room: gw - 60 });
    words(g, 'Found in the Aucilla River. 16,000 years old, and never late.', gw / 2, 76, 17, '#f0dfb8', { room: gw - 30 });
  });
  panel(kit, -14 + HALF, -5.4, E, 3.6, 4.2, 1.8, '#17323f', '#f4ead2', ['PLEASE DO NOT', 'touch, climb, or grind', 'the exhibits.', 'You know who you are.']);
  panel(kit, 14 - HALF, -21, W, 3.4, 4.2, 2.2, '#7a3a1c', '#f6e6c0', ['TODAY', 'Butterfly release: 2, 3 and 4', 'Mammoth: standing, all day', 'Snake: still dead', 'Skateboards: “no comment”']);
  // Shirts on a peg wall behind the shop.
  place(m, -14 + HALF, 0, 0.9, E);
  m.wood.box(-2.2, 1.2, 0, 2.2, 3.6, 0.05, [0.9, 0.82, 0.64]);
  prints.hang(0, 2.4, 0.06, 4.3, 2.3, (g) => {
    [['#7a2f24', 'BIG TEETH'], ['#27495a', '62° ALL YEAR'], ['#4c6b4d', 'I ♥ MUD'], ['#c98a3a', 'EXTINCT']].forEach(([color, line], i) => {
      const x = 58 + i * 105;
      outline(g, [[x - 26, 60], [x - 12, 54], [x + 12, 54], [x + 26, 60], [x + 44, 88], [x + 30, 98], [x + 26, 92], [x + 27, 165], [x - 27, 165], [x - 26, 92], [x - 30, 98], [x - 44, 88]], color);
      words(g, line, x, 100, 11, '#f4ead2', { font: BLOCK, room: 48 });
      if (i === 3) gator(g, x, 126, 0.42, '#f4ead2');
      else blob(g, x, 128, 13, 13, 'rgba(244,234,210,0.75)');
    });
    words(g, 'ONE SIZE: LARGE. WE HAD A MAMMOTH IN MIND.', 215, 206, 16, '#5a3a22', { font: TYPED, room: 400 });
  });
  // Small gators in a row, looking for a home.
  for (let i = 0; i < 6; i += 1) {
    place(m, -13.2 + (i % 2) * 0.1, 1.12, -1.4 + i * 0.6, E + (i - 2.5) * 0.14);
    const c = i === 4 ? [0.5, 0.3, 0.1] : [0.16, 0.3, 0.09];
    ball(m.plaster, 0, 0.13, 0, 0.13, c, 8);
    m.plaster.tube([[0, 0.28, 0.02, 0.1], [0, 0.27, 0.2, 0.07], [0, 0.26, 0.3, 0.05]], 7, c);
    [-1, 1].forEach((k) => ball(m.plaster, k * 0.05, 0.36, 0.04, 0.035, [0.95, 0.92, 0.8], 6));
  }
  [[-10.6, -24], [-7.4, -24], [-12.7, -0.8], [-12.7, 2.4]].forEach(([x, z]) => pendant(m, x, z, CEIL, 3.6, [0.42, 0.1, 0.05]));
  brass(kit);
}

// Brass rails on turned posts: a barrier to most people.
function brass({ m, world }) {
  world.rails.filter((r) => r.kind === 'brass').forEach(({ a, b, len }) => {
    place(m, 0, 0, 0, 0);
    m.steel.tube([[a[0], a[1] - 0.045, a[2] - 0.2, 0.04], [b[0], b[1] - 0.045, b[2] + 0.2, 0.04]], 8, BRASS);
    const n = Math.round(len / 1.8);
    for (let i = 0; i <= n; i += 1) {
      const [x, z] = [a[0], a[2] + ((b[2] - a[2]) * i) / n];
      m.steel.tube([[x, 0, z, 0.15], [x, 0.03, z, 0.14], [x, 0.06, z, 0.035], [x, a[1] - 0.12, z, 0.03], [x, a[1] - 0.06, z, 0.055]], 9, BRASS);
    }
    [a, b].forEach((p, i) => ball(m.steel, p[0], p[1] - 0.045, p[2] + (i ? 0.22 : -0.22), 0.065, BRASS, 8));
  });
}

// Animals who used to live here, facing right, in centimetres.
const SLOTH = [[4, 396], [34, 340], [58, 260], [66, 170], [100, 88], [138, 46], [166, 22], [206, 36], [212, 54], [172, 66], [162, 88], [180, 112], [232, 118], [268, 92], [282, 116], [262, 140], [216, 154], [172, 164], [190, 232], [196, 306], [220, 384], [222, 400], [138, 400], [134, 344], [112, 400], [46, 400], [34, 388]];
const TERROR = [[152, 44], [150, 26], [132, 10], [106, 8], [92, 24], [92, 58], [58, 82], [6, 86], [14, 104], [50, 128], [70, 146], [60, 176], [96, 180], [90, 150], [120, 112], [120, 62], [130, 42]];
const CAT = [[2, 34], [28, 36], [80, 28], [130, 20], [158, 10], [182, 26], [184, 40], [164, 48], [146, 66], [148, 110], [128, 110], [120, 74], [72, 70], [56, 88], [64, 110], [40, 110], [28, 80], [20, 50]];
const HORSE = [[4, 40], [16, 30], [60, 28], [78, 6], [86, 0], [106, 22], [100, 30], [86, 26], [80, 48], [80, 90], [72, 90], [68, 56], [30, 56], [28, 90], [20, 90], [18, 58], [8, 60]];

function fossilHall(kit, world) {
  const { m, prints, light } = kit;
  const room = world.rooms.find((r) => r.id === 'fossils');
  // The cut bank of a river, bed upon bed, with what the river turns up.
  const rand = mulberry(19);
  const BEDS = [[0.42, 0.2, [0.62, 0.5, 0.34]], [0.24, 0.12, [0.3, 0.19, 0.12]], [0.5, 0.17, [0.52, 0.31, 0.17]], [0.16, 0.24, [0.8, 0.7, 0.52]], [0.46, 0.1, [0.4, 0.24, 0.14]], [0.2, 0.15, [0.56, 0.4, 0.24]]];
  around(m, world, room, [1.15, 3.1], (from, to) => {
    let y = 1.15;
    BEDS.forEach(([h, deep, tint], i) => {
      for (let u = from; u < to - 0.05;) {
        const v = to - u < 3 ? to : u + 1.4 + rand() * 2.4;
        const k = 0.86 + rand() * 0.3;
        m.stone.box(u, y, 0, Math.min(v, to), y + h - 0.012, deep * (0.75 + rand() * 0.5), tint.map((c) => c * k), { bottom: true });
        u = v;
      }
      if (i === 3) {
        for (let u = from + rand() * 2; u < to - 0.2; u += rand() < 0.7 ? 0.12 + rand() * 0.2 : 1.5 + rand() * 2.5) ball(m.plaster, u, y + h * (0.2 + rand() * 0.6), deep * 0.9, 0.03 + rand() * 0.05, [0.62, 0.5, 0.34], 6);
      }
      y += h;
    });
    light.wash(from, to, 1.2, 3.4, 0.36, [0.3, 0.17, 0.07]);
  });
  // The animals, life size, on the walls above.
  const animal = (x, z, yaw, points, w, h) => {
    place(m, x, 0, z, yaw);
    prints.hang(0, 3.2 + h / 2, 0.01, w, h, (g) => silhouette(g, points, '#c98a4c'), { fine: 0.35 });
  };
  animal(40 - HALF, -15.6, W, SLOTH, 2.9, 4);
  animal(40 - HALF, -11, W, TERROR, 1.6, 1.84);
  animal(40 - HALF, -0.6, W, CAT, 1.9, 1.14);
  animal(35, 4 - HALF, N, HORSE, 1.1, 0.92);
  place(m, 40 - HALF, 0, -7.8, W);
  prints.hang(0, 3.6, 0.01, 1.2, 0.8, (g) => gator(g, 60, 44, 0.95, '#d8a25c'), { fine: 0.5 });
  [['GIANT GROUND SLOTH', -15.6], ['TERROR BIRD, Santa Fe River', -11], ['YOU', -7.8], ['SABERTOOTH', -0.6]].forEach(([name, z]) => {
    place(m, 40 - HALF, 0, z, W);
    prints.hang(0, 3.02, 0.27, 2.6, 0.22, (g, gw) => words(g, name, gw / 2, 12, 17, '#ecd3a0', { font: BLOCK, room: gw }));
  });

  gate(kit, 'lobby', 14 + HALF, -12, E, { w: 5.4, head: 4 });
  gate(kit, 'coast', 28, 4 - HALF, N);
  panel(kit, 14 + HALF, -20.6, E, 4.9, 4.4, 2, '#1c2a33', '#f0dfb8', ['MEGALODON', 'Teeth as big as your hand.', 'A mouth as big as a garage.', 'Mind your head.']);
  panel(kit, 40 - HALF, -4.4, W, 5.4, 3.4, 1.9, '#3a2014', '#f0dfb8', ['NO DINOSAURS HERE', 'Florida spent their whole', 'reign at the bottom', 'of the sea.']);
  panel(kit, 20, 4 - HALF, N, 5, 4.4, 1.9, '#3a2014', '#f0dfb8', ['MIND THE GAPS', 'Each line on the floor is', 'an age. Please do not', 'skip any at speed.']);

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
  [-14.2, -9.8].forEach((z) => m.stone.box(20.2, 0, z - 0.4, 21, 0.42, z + 0.4, [0.5, 0.36, 0.25]));
  // A lamp on everything worth looking at.
  const WARM = [0.2, 0.125, 0.055];
  [[20.6, -12, 2.6], [34, -12, 3.2], [37.6, -22, 3.4], [27, -24.4, 4.6]].forEach(([x, z, r]) => {
    light.cone(x, z, 0.1, CEIL - 0.4, r, WARM.map((v) => v * 0.45), 0.25);
    light.pool(x, z, r * 1.25, WARM);
    place(m, x, CEIL, z, 0);
    m.dark.tube([[0, -0.5, 0, 0.24], [0, 0, 0, 0.14]], 9, 1, { cap: false });
    m.glow.tube([[0, -0.46, 0, 0.2], [0, -0.44, 0, 0.2]], 9, [3, 2.1, 1.1]);
  });
  world.solids.filter((s) => s.look === 'case').forEach((s) => light.pool(s.x, s.z, s.w / 2 + 0.9, WARM, { rz: s.d / 2 + 0.9 }));
  // The dig: spoil in the corner, and the tools up on the bank.
  place(m, 18, 0, -28, 0);
  m.stone.tube([[0, 0, 0, 1.3], [0, 0.4, 0, 0.9], [0.1, 0.72, 0, 0.14]], 11, [0.95, 0.78, 0.52]);
  place(m, 0, 1.32, -29, 0);
  [[22.2, 0, ORANGE], [22.8, 0.2, BLUE]].forEach(([x, z, c]) => m.paint.tube([[x, 0, z, 0.12], [x, 0.26, z, 0.16]], 10, c));
  m.paint.box(31, 0, -0.1, 31.5, 0.24, 0.16, [0.7, 0.1, 0.06]);
  place(m, 27, 0, -30 + HALF, S);
  prints.hang(0, 5.6, 0.02, 6.4, 1.1, (g, gw) => {
    words(g, 'DIG IN PROGRESS', gw / 2, 40, 58, '#ecd3a0', { font: BLOCK });
    words(g, 'since 1987. Nearly there.', gw / 2, 88, 26, '#c89a5c', { font: HAND });
  }, { fine: 0.6 });
}

// The cave: lumpy limestone overhead, lamps at the foot of the walls.
function caves({
  m, prints, light, rock, world,
}) {
  const rand = mulberry(66);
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
    const k = 0.36 + rand() * 0.14;
    return [k, k * 0.82, k * 0.58];
  };
  rock.at(0, 0, 0, 0);
  for (let i = 0; i < nx; i += 1) {
    for (let j = 0; j < nz; j += 1) {
      rock.poly([grid[i][j], grid[i + 1][j], grid[i + 1][j + 1]], tint());
      rock.poly([grid[i][j], grid[i + 1][j + 1], grid[i][j + 1]], tint());
    }
  }
  // The mouth, where the cave gives on to the spring.
  const dip = (x) => 5.1 - Math.abs(Math.sin(x * 0.9)) * 0.7 - Math.max(0, Math.abs(x + 27) - 8) * 0.24;
  for (let x = -40; x < -14; x += 1) {
    const y = [dip(x), dip(x + 1)];
    rock.poly([[x, y[0], -14], [x + 1, y[1], -14], [x + 1, CEIL, -14], [x, CEIL, -14]], tint());
    rock.poly([[x + 1, y[1], -14.5], [x, y[0], -14.5], [x, CEIL, -14.5], [x + 1, CEIL, -14.5]], tint());
    rock.poly([[x, y[0], -14.5], [x + 1, y[1], -14.5], [x + 1, y[1], -14], [x, y[0], -14]], tint());
  }
  for (let i = 0; i < 80; i += 1) {
    const x = -39 + rand() * 24;
    const z = -29 + rand() * 14.4;
    const h = 0.4 + rand() * 1.2;
    rock.tube([[x, 6, z, 0.16 + h * 0.08], [x, 5.4 - h * 0.35, z, 0.1], [x + 0.02, 5.3 - h, z, 0.012]], 6, tint(), { cap: false });
  }
  world.solids.filter((s) => s.look === 'none' && s.w === 1 && s.top === 5 && s.z < -14 && s.x < -14).forEach((s) => {
    rock.tube([[s.x, -0.2, s.z, 0.95], [s.x, 0.5, s.z, 0.6], [s.x + 0.05, 1.8, s.z, 0.38], [s.x, 3.2, s.z, 0.34], [s.x, 4.6, s.z + 0.05, 0.6], [s.x, 6, s.z, 1.1]], 10, [0.6, 0.5, 0.36]);
    for (let k = 0; k < 4; k += 1) {
      const a = rand() * 6.283;
      const [x, z] = [s.x + Math.cos(a) * 0.75, s.z + Math.sin(a) * 0.75];
      rock.tube([[x, -0.1, z, 0.2], [x, 0.4 + rand() * 0.7, z, 0.03]], 6, tint(), { cap: false });
    }
    light.pool(s.x, s.z, 2.4, [0.2, 0.1, 0.035]);
  });
  // Boulders heaped along the walls hide the corners, and the lamps.
  const HEAP = [[-39, -28.4], [-38.8, -19.4], [-39.1, -15.4], [-15.2, -29], [-15, -17.6], [-14.9, -15.4], [-21, -29.1], [-35.4, -29.2]];
  HEAP.forEach(([x, z], i) => {
    const s = 0.7 + (i % 3) * 0.25;
    rock.tube([[x, -0.2, z, s * 1.15], [x, s * 0.5, z, s], [x + 0.1, s * 1.05, z, s * 0.45]], 7, [0.5, 0.41, 0.29]);
  });
  place(m, 0, 0, 0, 0);
  [[-38.4, -25.6, W], [-38.6, -17.4, W], [-15.9, -26.6, E], [-15.8, -16.6, E], [-24, -29.2, N], [-32, -29.2, N]].forEach(([x, z, yaw], i) => {
    place(m, x, 0, z, yaw + Math.PI);
    m.glow.box(-0.2, 0, -0.2, 0.2, 0.1, 0.2, [3, 1.8, 0.7]);
    if (i < 4) light.wash(-2.2, 2.2, 0.1, 4.6, -0.7, [0.34, 0.17, 0.06]);
    light.pool(x, z, 2.6, [0.3, 0.16, 0.06]);
  });
  // The residents.
  for (let i = 0; i < 9; i += 1) {
    const [x, z] = [-33 + ((i * 1.7) % 4.4), -23 + ((i * 0.9) % 2.8)];
    place(m, x, 5.35, z, i);
    m.dark.tube([[0, 0.3, 0, 0.02], [0, 0.02, 0, 0.09], [0, -0.26, 0, 0.07], [0, -0.36, 0, 0.02]], 6, [1.4, 1, 0.8]);
  }
  place(m, -40 + HALF, 0, -22, E);
  frame(m, 0, 1.75, 2, 0.9, 0.5);
  prints.hang(0, 1.75, 0.06, 2, 0.9, (g, gw, gh) => {
    g.fillStyle = '#3a2a1a';
    g.fillRect(0, 0, gw, gh);
    words(g, 'SHH.', gw / 2, 30, 38, '#f0dfb8', { font: BLOCK });
    words(g, 'The bats work nights.', gw / 2, 68, 17, '#f0dfb8');
  });
}

const fish = (g, x, y, s, color) => silhouette(g, [[x - s, y], [x - s * 0.3, y - s * 0.34], [x + s * 0.5, y - s * 0.12], [x + s, y - s * 0.32], [x + s * 0.86, y], [x + s, y + s * 0.32], [x + s * 0.5, y + s * 0.12], [x - s * 0.3, y + s * 0.34]], color);

// Down in the blue: the walls are the sides of a spring, the way up is light.
function springs(kit, world) {
  const { m, prints, light } = kit;
  const room = world.rooms.find((r) => r.id === 'springs');
  gate(kit, 'lobby', -14 - HALF, -12, W, { w: 5.4, head: 4 });
  gate(kit, 'snake', -28, 4 - HALF, N);
  const rand = mulberry(12);
  around(m, world, room, [1.5, 5.6], (from, to) => {
    const w = to - from;
    prints.hang((from + to) / 2, 3.65, 0.012, w, 4.2, (g, gw, gh) => {
      const water = g.createLinearGradient(0, 0, 0, gh);
      [[0, 'rgba(74,160,170,0)'], [0.24, 'rgba(60,146,160,0.75)'], [0.5, 'rgba(26,96,122,0.95)'], [1, 'rgba(10,44,66,1)']].forEach(([t, c]) => water.addColorStop(t, c));
      g.fillStyle = water;
      g.fillRect(0, 0, gw, gh);
      // The far bank, then the near one, with eelgrass leaning downstream.
      [['#14566a', 250, 0.012], ['#0d3d50', 330, 0.02]].forEach(([c, base, f], k) => outline(g, [[0, gh], ...Array.from({ length: 21 }, (_, i) => [(i * gw) / 20, base + Math.sin(i * gw * f * 0.05 + k * 2) * 26 + Math.sin(i * 1.7) * 12]), [gw, gh]], c));
      g.lineCap = 'round';
      for (let i = 0; i < gw / 14; i += 1) {
        const x = rand() * gw;
        const h = 60 + rand() * 90;
        g.strokeStyle = i % 2 ? '#2f7a5c' : '#1f5f52';
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(x, gh);
        g.quadraticCurveTo(x, gh - h * 0.6, x + 34, gh - h);
        g.stroke();
      }
      const shoal = [60 + rand() * (gw - 120), 130 + rand() * 90];
      for (let i = 0; i < Math.min(16, gw / 26); i += 1) fish(g, shoal[0] + (rand() - 0.5) * 190, shoal[1] + (rand() - 0.5) * 90, 13 + rand() * 8, 'rgba(206,232,214,0.75)');
      if (gw > 900) {
        // One manatee, unbothered.
        const [x, y] = [gw * 0.42, 190];
        silhouette(g, [[x - 150, y], [x - 120, y - 36], [x - 40, y - 62], [x + 60, y - 48], [x + 120, y - 12], [x + 172, y - 34], [x + 196, y], [x + 168, y + 30], [x + 118, y + 10], [x + 40, y + 44], [x - 60, y + 48], [x - 126, y + 30]], '#6f8a8c');
        silhouette(g, [[x - 50, y + 26], [x - 24, y + 30], [x - 36, y + 86], [x - 62, y + 76]], '#5c787c');
        blob(g, x - 116, y - 14, 4, 4, '#1d2a2e');
      }
    }, { fine: 0.3, tint: [1.25, 1.3, 1.3] });
    light.wash(from, to, 5.7, 3, 0.1, [0.05, 0.13, 0.15]);
  });
  panel(kit, -14 - HALF, -3, W, 3, 5, 2.4, '#0d3242', '#dff0ea', ['THE AQUIFER', 'Rain sinks through sand,', 'waits in the limestone,', 'and comes back up as a spring.', 'The wait is about 20 years.']);
  // Light from below, where the vent is, and rings of it on the ceiling.
  light.pool(-27, -5.2, 9, [0.05, 0.2, 0.24], { rz: 7 });
  light.pool(-27, -5.2, 3, [0.08, 0.3, 0.36], { rz: 2.4 });
  [[-34, -9.4], [-21, -9.6], [-33.6, 0.6], [-20.6, 0]].forEach(([x, z]) => light.pool(x, z, 2.2, [0.03, 0.12, 0.14]));
}

function serpentHall(kit, world) {
  const {
    m, prints, light, green,
  } = kit;
  const rand = mulberry(60);
  const room = world.rooms.find((r) => r.id === 'snake');
  gate(kit, 'springs', -28, 4 + HALF, S);
  gate(kit, 'rainforest', -20 - HALF, 20, W);
  // The forest goes back a long way, and something in it is looking at you.
  around(m, world, room, [1.3, CEIL], (from, to) => prints.hang((from + to) / 2, 4.4, 0.012, to - from, 6.2, (g, gw, gh) => {
    ['rgba(40,72,46,0.9)', 'rgba(24,46,30,0.95)', 'rgba(12,26,17,1)'].forEach((color, k) => {
      for (let x = rand() * 90; x < gw; x += 60 + rand() * (150 + k * 60)) {
        const w = 12 + k * 12 + rand() * 16;
        outline(g, [[x - w * 1.5, gh], [x - w * 0.5, gh * 0.8], [x - w * 0.42, 0], [x + w * 0.42, 0], [x + w * 0.5, gh * 0.8], [x + w * 1.5, gh]], color);
        for (let i = 0; i < 5; i += 1) blob(g, x + (rand() - 0.5) * 190, rand() * 150, 40 + rand() * 50, 14 + rand() * 16, color, (rand() - 0.5) * 0.9);
      }
      for (let x = 0; x < gw; x += 34 + rand() * 40) blob(g, x, gh, 14 + rand() * 12, 50 + rand() * (110 - k * 26), color, (rand() - 0.5) * 0.8);
    });
    for (let i = 0; i < gw / 520; i += 1) {
      const [x, y] = [70 + rand() * (gw - 140), 300 + rand() * 180];
      [-9, 9].forEach((k) => {
        blob(g, x + k, y, 5.5, 7, '#e8c33a');
        blob(g, x + k, y, 1.8, 6, '#14100a');
      });
    }
  }, { fine: 0.24, tint: [1.2, 1.3, 1.1] }));
  // Trunks as wide as doors stand along the walls.
  around(m, world, room, [0, CEIL], (from, to) => {
    for (let u = from + 0.9 + rand(); u < to - 0.8; u += 2 + rand() * 2.6) {
      const r = 0.34 + rand() * 0.4;
      const k = 0.4 + rand() * 0.25;
      m.wood.tube([[u, 0, 0, r * 2], [u, 0.5, 0, r * 1.25], [u + 0.1, 3, 0, r], [u, CEIL, 0, r * 1.2]], 9, [k * 0.55, k * 0.62, k * 0.4], { cap: false });
      if (kit.high || rand() < 0.5) {
        const { ox, oz, sin, cos } = m.wood;
        const [px, pz] = [u + 0.9, 0.5];
        clump(green, ox + px * cos + pz * sin, 0, oz - px * sin + pz * cos, rand, {
          leaves: 9, len: 0.9, w: 0.15, lift: 1.2, tint: [0.035, 0.1, 0.035],
        });
      }
    }
  });
  place(m, -40 + HALF, 0, 19, E);
  prints.hang(0, 4.5, 0.66, 13, 1.9, (g, gw) => {
    words(g, 'TITANOBOA', gw / 2, 92, 170, '#e2ee7c', { font: BLOCK, room: gw - 20 });
  }, { fine: 0.4, tint: 1.5 });
  panel(kit, -20 - HALF, 27.6, W, 2.7, 6, 3, '#16210f', '#dfe6b0', ['THE LARGEST SNAKE', '45 feet long. 60 million years ago.', 'Backbone of an anaconda, left.', 'Backbone of this one, right.'], (g, gw, gh) => {
    [[gw * 0.3, 20], [gw * 0.64, 54]].forEach(([x, r]) => {
      const y = gh - 70;
      silhouette(g, [[x - r * 1.5, y - r * 0.3], [x - r * 0.4, y - r * 0.7], [x, y - r * 1.2], [x + r * 0.4, y - r * 0.7], [x + r * 1.5, y - r * 0.3], [x + r * 0.7, y + r * 0.3], [x + r * 0.6, y + r], [x - r * 0.6, y + r], [x - r * 0.7, y + r * 0.3]], '#b9a27c');
      blob(g, x, y + r * 0.35, r * 0.42, r * 0.36, '#3a2f20');
    });
  });
  // Green light through leaves, on the snake and nowhere else.
  const points = world.serpent;
  points.slice(1).forEach(([x, z], i) => {
    const p = points[i];
    [0.25, 0.75].forEach((t) => light.pool(p[0] + (x - p[0]) * t, p[1] + (z - p[1]) * t, 3.4, [0.07, 0.13, 0.04]));
  });
  [[-30.7, 17], [-29.6, 22]].forEach(([x, z]) => light.cone(x, z, 0.2, CEIL - 0.1, 3.4, [0.05, 0.09, 0.03], 0.7));
  serpent(kit, world);
}

// Stone beds packed with leaves, orchids and the odd banana.
function beds({
  m, green, high, world,
}) {
  const rand = mulberry(41);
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
  world.solids.filter((s) => s.look === 'bed').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    const [hw, hd] = [s.w / 2, s.d / 2];
    m.stone.box(-hw, 0, -hd, hw, s.top, hd, [0.6, 0.55, 0.45], { top: false, foot: 0.7 });
    [[-hw, hd - 0.2, hw, hd], [-hw, -hd, hw, -hd + 0.2], [-hw, -hd, -hw + 0.2, hd], [hw - 0.2, -hd, hw, hd]].forEach(([a, b, c, d]) => {
      m.stone.poly([[a, s.top, d], [c, s.top, d], [c, s.top, b], [a, s.top, b]], [0.72, 0.67, 0.56]);
    });
    m.plaster.poly([[-hw, s.top - 0.04, hd], [hw, s.top - 0.04, hd], [hw, s.top - 0.04, -hd], [-hw, s.top - 0.04, -hd]], [0.13, 0.09, 0.05]);
    const n = Math.round(s.w * s.d * (high ? 0.85 : 0.5));
    for (let i = 0; i < n; i += 1) wild(s.x + (rand() - 0.5) * (s.w - 0.9), s.top - 0.05, s.z + (rand() - 0.5) * (s.d - 0.9), s.d > 3);
  });
}

// The falls: stacked, broken courses of limestone, with a sheet of water.
function falls(kit) {
  const { green, rock, world } = kit;
  const rand = mulberry(43);
  const at = world.solids.find((s) => s.look === 'falls');
  rock.at(at.x, 0, at.z, Math.PI);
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
  for (let i = 0; i < 22; i += 1) {
    const r = 2 + Math.floor(rand() * 7);
    const c = rand() < 0.5 ? 1 + Math.floor(rand() * 6) : 12 + Math.floor(rand() * 6);
    const p = face[r][c];
    clump(green, at.x - p[0], p[1], at.z - p[2], rand, {
      leaves: 10, len: 0.8, w: 0.08, lift: 0.4, tint: [0.1, 0.22, 0.05],
    });
  }
  surface(kit, {
    x: 0, z: 25.9, w: 5.3, d: 6.3, y: 0.16, down: [0.05, 0.17, 0.16], across: [0.3, 0.4, 0.38],
  });
  const cascade = kit.own(rippleTexture());
  cascade.repeat.set(3, 2);
  const sheet = new Batch(1);
  sheet.at(at.x, 0, at.z, Math.PI);
  for (let i = 0; i < rows; i += 1) {
    const w = (v) => 0.75 + v * 0.35;
    const edge = (row, side) => {
      const p = face[row][cols / 2];
      return [side * w(1 - row / rows), p[1] - (row ? 0 : 0.3), Math.max(p[2], face[row][cols / 2 - 1][2], face[row][cols / 2 + 1][2]) + 0.16];
    };
    sheet.poly([edge(i, -1), edge(i, 1), edge(i + 1, 1), edge(i + 1, -1)], 1, [[0, i / rows], [1, i / rows], [1, (i + 1) / rows], [0, (i + 1) / rows]]);
  }
  piece(kit, sheet, {
    color: 0xd4ecf0, transparent: true, opacity: 0.62, roughness: 0.15, normalMap: cascade, normalScale: new Vector2(1.6, 1.6), side: DoubleSide, depthWrite: false,
  }, { shadow: false }).renderOrder = 2;
  kit.tick((time) => cascade.offset.set(0, time * 0.9));
}

// Screen enclosure: a steel frame with dark netting between.
function enclosure(kit) {
  const { m } = kit;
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

function rainforest(kit, world) {
  const { m, prints, green } = kit;
  beds(kit);
  falls(kit);
  enclosure(kit);
  flutter(kit);
  gate(kit, 'lobby', 0, 4 + HALF, S, { w: 6, head: 4 });
  gate(kit, 'coast', 20 - HALF, 20, W);
  gate(kit, 'snake', -20 + HALF, 20, E);
  // Creepers have had thirty years at these walls.
  const rand = mulberry(9);
  const room = world.rooms.find((r) => r.id === 'rainforest');
  around(m, world, { ...room, z1: 40 }, [5.6, TOP], (from, to) => {
    const {
      ox, oz, sin, cos,
    } = m.wood;
    for (let u = from + 0.6; u < to; u += 0.9 + rand() * 1.6) {
      const drop = 1.4 + rand() * 4;
      for (let y = TOP - 0.2; y > TOP - drop; y -= 0.55) {
        const px = u + (rand() - 0.5) * 0.7;
        clump(green, ox + px * cos + 0.12 * sin, y, oz - px * sin + 0.12 * cos, rand, {
          leaves: 4, len: 0.42, w: 0.13, lift: 0.16, tint: [0.09, 0.19, 0.05],
        });
      }
    }
  });
  // The strangler fig: it had a palm to hold on to, once. One root you can grind.
  const fig = world.solids.find((s) => s.look === 'fig');
  place(m, fig.x, 0, fig.z, 0);
  for (let i = 0; i < 11; i += 1) {
    const turn = (i / 11) * 6.283;
    const at = (y, r, k) => [Math.cos(turn + k) * r, y, Math.sin(turn + k) * r];
    m.wood.tube([[...at(-0.1, 1.5, 0), 0.12], [...at(0.8, 0.8, 0.2), 0.17], [...at(3, 0.52, i % 2 ? 0.7 : -0.5), 0.16], [...at(5.4, 0.42, i % 2 ? -0.2 : 0.8), 0.15], [...at(7.6, 0.6, 0.3), 0.13], [...at(9.4, 2.2, 0.3), 0.05]], 6, 0.42 + (i % 3) * 0.07);
    if (i % 2) {
      for (let k = 0; k < 4; k += 1) {
        const r = 1 + rand() * 2;
        clump(green, fig.x + Math.cos(turn) * r, 8.2 + rand() * 1.6, fig.z + Math.sin(turn) * r, rand, {
          leaves: 10, len: 1.1, w: 0.2, lift: 0.5, tint: [0.08, 0.2, 0.05],
        });
      }
    }
  }
  const { a, b } = world.rails.find((r) => r.kind === 'root');
  place(m, 0, 0, 0, 0);
  m.wood.tube([[fig.x + 0.4, 2.4, fig.z + 0.1, 0.2], [a[0] - 1, 1.5, a[2] - 0.5, 0.26], [a[0], a[1] - 0.24, a[2], 0.26], [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.2, (a[2] + b[2]) / 2, 0.22], [b[0], b[1] - 0.18, b[2], 0.2], [b[0] + 1.3, -0.1, b[2] + 0.7, 0.14]], 9, 0.5);
  // Ferns round the edges, where nobody has a reason to skate.
  [[-19.2, 23.2, -19.2, 26.4], [-11, 24.4, -9.6, 32.6], [-6.6, 30.4, -6.2, 33], [6.4, 30.6, 9.8, 33.2], [16.4, 22.8, 19.2, 27], [-19.2, 10, -16, 12.4], [16, 10, 19.2, 17.4], [-14.6, 5, -4.4, 8], [4.4, 5, 14.6, 8]].forEach(([x0, z0, x1, z1]) => {
    const n = (x1 - x0) * (z1 - z0) * (kit.high ? 0.7 : 0.35);
    for (let i = 0; i < n; i += 1) {
      clump(green, x0 + rand() * (x1 - x0), 0, z0 + rand() * (z1 - z0), rand, {
        leaves: 7, len: 0.5 + rand() * 0.3, w: 0.09, lift: 0.36, tint: [0.1 + rand() * 0.05, 0.2, 0.05],
      });
    }
  });
  // Slices of orange on a dish: the only bar in town with this many regulars.
  [[-14.4, 24.2], [14.2, 9.6]].forEach(([x, z]) => {
    place(m, x, 0, z, 0);
    m.wood.tube([[0, 0, 0, 0.05], [0, 1.05, 0, 0.04]], 7, 0.5);
    m.plaster.tube([[0, 1.05, 0, 0.3], [0, 1.1, 0, 0.32]], 14, [0.8, 0.74, 0.6]);
    [[0.1, 0.1], [-0.14, 0.04], [0, -0.15]].forEach(([u, v]) => m.paint.tube([[u, 1.1, v, 0.1], [u, 1.14, v, 0.1]], 10, [1, 0.42, 0.04]));
  });
  const post = (x, z, yaw, lines) => {
    place(m, x, 0, z, yaw);
    m.wood.box(-0.05, 0, -0.05, 0.05, 1.1, 0.05, 0.5);
    m.wood.box(-0.72, 0.95, 0.05, 0.72, 1.5, 0.1, 0.7, { bottom: true });
    prints.hang(0, 1.225, 0.11, 1.4, 0.5, (g, gw) => lines.forEach((line, i) => words(g, line, gw / 2, 14 + i * 21, i ? 13 : 17, '#f6eec6', { font: i ? SERIF : BLOCK, room: gw - 8 })));
  };
  post(-6.2, 23, N, ['DEEP WATER', 'Rolling: fine. Jumping: your call.']);
  post(6.2, 23, N, ['DEEP WATER', 'We have towels. Not many.']);
}

function coast(kit, world) {
  const {
    m, high, prints, green, light,
  } = kit;
  const rand = mulberry(23);
  const room = world.rooms.find((r) => r.id === 'coast');
  gate(kit, 'fossils', 28, 4 + HALF, S);
  gate(kit, 'rainforest', 20 + HALF, 20, E);
  // The Gulf, all the way round, about ten minutes before dark. The sky goes on
  // over the doors; the sea stops for them.
  const sky = (g, gw, gh, stops) => {
    const paint = g.createLinearGradient(0, 0, 0, gh);
    stops.forEach(([t, c]) => paint.addColorStop(t, c));
    g.fillStyle = paint;
    g.fillRect(0, 0, gw, gh);
  };
  around(m, world, room, [4.8, 7.45], (from, to) => prints.hang((from + to) / 2, 6.14, 0.012, to - from, 2.68, (g, gw, gh) => {
    sky(g, gw, gh, [[0, '#8fb0ac'], [0.55, '#c9c9a6'], [1, '#ecca8e']]);
    for (let i = 0; i < gw / 90; i += 1) blob(g, rand() * gw, 40 + rand() * 210, 70 + rand() * 120, 5 + rand() * 9, 'rgba(255,226,176,0.5)');
    for (let i = 0; i < gw / 260; i += 1) {
      const [x, y] = [rand() * gw, 60 + rand() * 150];
      [-1, 1].forEach((k) => silhouette(g, [[x, y], [x + k * 8, y - 8], [x + k * 24, y - 3], [x + k * 9, y - 3]], '#5a4636'));
    }
  }, { fine: 0.2, tint: [1.15, 1.1, 1.02] }));
  around(m, world, room, [1.9, 4.8], (from, to) => prints.hang((from + to) / 2, 3.35, 0.014, to - from, 2.9, (g, gw, gh) => {
    const HORIZON = 226;
    sky(g, gw, HORIZON, [[0, '#ecca8e'], [0.5, '#efaa62'], [1, '#df7842']]);
    if (gw > 700) blob(g, gw * 0.7, HORIZON - 14, 44, 44, '#fdebb8');
    for (let i = 0; i < gw / 130; i += 1) blob(g, rand() * gw, 20 + rand() * 150, 60 + rand() * 90, 4 + rand() * 6, 'rgba(255,220,164,0.5)');
    g.fillStyle = '#4c7c7e';
    g.fillRect(0, HORIZON, gw, gh - HORIZON);
    for (let i = 0; i < gw / 12; i += 1) {
      g.fillStyle = i % 3 ? 'rgba(246,190,120,0.55)' : 'rgba(34,72,80,0.6)';
      g.fillRect(rand() * gw, HORIZON + 3 + rand() * 58, 24 + rand() * 60, 2.5);
    }
    // Mangrove keys on the horizon.
    for (let x = -40 + rand() * 120; x < gw; x += 190 + rand() * 260) {
      const w = 60 + rand() * 110;
      silhouette(g, [[x, HORIZON + 4], [x + w * 0.1, HORIZON - 20], [x + w * 0.35, HORIZON - 36], [x + w * 0.6, HORIZON - 28], [x + w * 0.9, HORIZON - 18], [x + w, HORIZON + 4]], '#42594a');
    }
  }, { fine: 0.34, tint: [1.15, 1.1, 1.02] }));
  panel(kit, 40 - HALF, 26.8, W, 3, 5, 2.4, '#5c2f16', '#f6e6c0', ['THE CALUSA', 'built towns on hills of shell', 'and ran this coast for', 'a thousand years.', 'No farms. Excellent fishing.']);

  const mound = world.solids.find((s) => s.look === 'mound');
  const { shells } = kit;
  shells.at(mound.x, 0, mound.z, 0);
  const [w, d] = [mound.w / 2, mound.d / 2];
  const [iw, id] = [w - mound.run, d - mound.run];
  const TAN = [1.25, 1.04, 0.74];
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
  // A dugout on its trestles.
  const canoe = world.solids.find((s) => s.look === 'canoe');
  place(m, canoe.x, 0, canoe.z, 0);
  [-1.8, 1.8].forEach((z) => m.wood.box(-0.5, 0, z - 0.09, 0.5, 0.18, z + 0.09, 0.4));
  [-1, 1].forEach((k) => m.wood.tube([[0, 0.55, -3, 0.05], [k * 0.36, 0.52, -2, 0.07], [k * 0.44, 0.53, 0, 0.07], [k * 0.36, 0.52, 2, 0.07], [0, 0.55, 3, 0.05]], 7, 0.66));
  m.wood.tube([[0, 0.5, -3.05, 0.03], [0, 0.42, -2.3, 0.25], [0, 0.4, 0, 0.36], [0, 0.42, 2.3, 0.25], [0, 0.5, 3.05, 0.03]], 10, 0.5);
  // Red mangroves, standing on tiptoe in the mud.
  [[21.6, 32], [24.4, 32.8], [38.4, 32.6], [38.8, 22.2], [36, 32.4], [21.4, 25]].forEach(([x, z], n) => {
    place(m, x, 0, z, 0);
    const tall = 1 + (n % 3) * 0.16;
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * 6.283;
      const r = 0.6 + rand() * 0.7;
      m.wood.tube([[Math.cos(a) * r, 0, Math.sin(a) * r, 0.035], [Math.cos(a) * r * 0.7, 0.7, Math.sin(a) * r * 0.7, 0.045], [0, (1.25 + rand() * 0.3) * tall, 0, 0.05]], 5, [0.42, 0.24, 0.15]);
    }
    m.wood.tube([[0, 1.1, 0, 0.12], [0.1, 2.6 * tall, 0, 0.09], [0, 3.6 * tall, 0.1, 0.05]], 7, 0.42);
    for (let i = 0; i < 9; i += 1) {
      clump(green, x + (rand() - 0.5) * 1.5, (2.3 + rand() * 1.4) * tall, z + (rand() - 0.5) * 1.3, rand, {
        leaves: 9, len: 0.75, w: 0.14, lift: 0.4, tint: [0.12, 0.27, 0.07],
      });
    }
  });
  // A pelican who comes with the room, on his own post.
  place(m, 20.9, 0, 29.4, E - 0.3);
  m.wood.tube([[0, 0, 0, 0.14], [0, 1.5, 0, 0.12]], 8, 0.5);
  const BROWN = [0.32, 0.25, 0.19];
  m.plaster.tube([[0, 1.78, -0.42, 0.03], [0, 1.82, -0.24, 0.17], [0, 1.86, 0, 0.22], [0, 1.98, 0.16, 0.13], [0, 2.16, 0.2, 0.06], [0, 2.34, 0.16, 0.055], [0, 2.42, 0.22, 0.08], [0, 2.4, 0.3, 0.05]], 9, BROWN);
  m.plaster.tube([[0, 2.4, 0.28, 0.045], [0, 2.26, 0.44, 0.05], [0, 2.08, 0.54, 0.015]], 7, [0.8, 0.6, 0.3]);
  // One long low sun across the sand.
  light.pool(31, 12, 7, [0.16, 0.08, 0.02]);
  light.pool(30, 26, 8, [0.09, 0.05, 0.02], { rz: 5 });
}

// ------------------------------------------------------------------ outside
function facade({ m, prints }) {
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
  prints.hang(0, 10.95, 0.52, 21, 2.3, (g, gw) => {
    words(g, 'FLORIDA MUSEUM', gw / 2, 72, 140, '#2c3b44', { font: BLOCK });
    words(g, 'OF NATURAL HISTORY', gw / 2, 185, 66, '#2c3b44', { font: BLOCK });
  }, { fine: 0.4 });
  // Two wings, and no two banners alike: what is on, as somebody painted it.
  const banner = (x, back, draw, line) => {
    place(m, x, 0, -30.3, N);
    m.dark.box(-1.5, 9, 0.04, 1.5, 9.07, 0.16, 1, { bottom: true });
    prints.hang(0, 6.4, 0.08, 2.8, 5.2, (g, gw, gh) => {
      g.fillStyle = back;
      g.fillRect(0, 0, gw, gh);
      draw(g, gw, gh);
      words(g, line, gw / 2, gh - 48, 50, '#f4ead2', { font: BLOCK, room: gw - 40 });
    }, { fine: 0.34 });
  };
  banner(-18.4, '#7a2f1c', (g) => {
    silhouette(g, [[30, 380], [44, 260], [40, 190], [92, 120], [150, 118], [180, 90], [226, 96], [240, 150], [232, 210], [214, 290], [196, 296], [204, 200], [184, 230], [176, 380], [140, 380], [140, 280], [92, 280], [84, 380]], '#e3b06a');
    [[206, 210, 34], [190, 214, 30]].forEach(([x, y, r]) => {
      g.strokeStyle = '#f4ead2';
      g.lineWidth = 11;
      g.beginPath();
      g.arc(x + 26, y - 6, r, 2.6, 0.6, true);
      g.stroke();
    });
  }, 'BIG');
  banner(20.4, '#17323f', (g) => {
    for (let i = 0; i < 9; i += 1) blob(g, 140 + Math.sin(i * 0.9) * 74, 70 + i * 38, 40, 34, i % 2 ? '#5a6a2c' : '#a0a24a');
    blob(g, 200, 62, 46, 30, '#a0a24a', 0.3);
    blob(g, 218, 54, 6, 6, '#17120c');
  }, 'LONG');
  banner(35, '#24482e', (g) => butterfly(g, 140, 200, 104, '#3f93dc', '#121a20'), 'SMALL');
  // The plain west wing has a window seat of palmettos and one long print of bones.
  place(m, -29.6, 0, -30.3, N);
  m.stone.box(-6.4, 4.5, 0, 6.4, 7.9, 0.12, [0.7, 0.62, 0.48], { bottom: true });
  prints.hang(0, 6.2, 0.13, 12.2, 3, (g, gw, gh) => {
    g.fillStyle = '#d9c79c';
    g.fillRect(0, 0, gw, gh);
    g.strokeStyle = '#8a6a44';
    g.lineCap = 'round';
    // A snake's backbone from end to end, because it fits.
    for (let i = 0; i < 84; i += 1) {
      const t = i / 83;
      const x = 40 + t * (gw - 100);
      const y = 150 + Math.sin(t * 9) * 58;
      const r = 26 * Math.sin(0.25 + t * 2.7) + 6;
      const a = Math.cos(t * 9) * 0.45;
      g.lineWidth = 5;
      [-1, 1].forEach((k) => {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x - 8 + k * -a * 20, y + k * r * 1.1, x - 26, y + k * r * 1.7);
        g.stroke();
      });
      blob(g, x, y, 7, 9, '#6b4a2c');
    }
    silhouette(g, [[gw - 66, 128], [gw - 20, 140], [gw - 6, 166], [gw - 26, 182], [gw - 70, 176]], '#6b4a2c');
    blob(g, gw - 40, 152, 6, 5, '#d9c79c');
  }, { fine: 0.3 });
}

function plaza(kit, world) {
  const { m, prints } = kit;
  const mark = world.rails.find((r) => r.name === 'Museum Sign');
  place(m, -25, 0, mark.a[2] - 0.6, N);
  prints.hang(0, 0.6, 0.115, 10.5, 0.6, (g, gw) => words(g, 'FLORIDA MUSEUM OF NATURAL HISTORY', gw / 2, 32, 46, '#4a3a28', { font: BLOCK, room: gw - 20 }), { fine: 0.7 });
  bikeRack(kit, -13.4, 0, -33.2, 0, 4);
  newsBoxes(kit, 12.6, 0, -57.6, N);
  // Somebody's school trip has left its lunches in a heap.
  [[13.2, -44.6, ORANGE], [13.7, -44.2, BLUE], [13.1, -44, [0.5, 0.42, 0.08]], [13.6, -44.7, [0.1, 0.3, 0.16]]].forEach(([x, z, c], i) => {
    place(m, x, 0, z, i);
    m.paint.box(-0.17, 0, -0.12, 0.17, 0.4, 0.12, c);
    m.paint.box(-0.12, 0.05, 0.12, 0.12, 0.24, 0.18, c.map((v) => v * 1.5));
  });
  place(m, 14.4, 0, -33, N);
  m.dark.box(-0.04, 0, -0.04, 0.04, 1.2, 0.04);
  m.wood.box(-0.7, 1.05, 0.04, 0.7, 1.75, 0.09, 0.5, { bottom: true });
  prints.hang(0, 1.4, 0.1, 1.36, 0.66, (g, gw) => {
    words(g, 'OPEN', gw / 2, 18, 24, '#f4ead2', { font: BLOCK });
    words(g, 'Follow the river.', gw / 2, 42, 14, '#e3cf9c');
    words(g, 'It knows the way.', gw / 2, 57, 14, '#e3cf9c');
  });
}

// Goods in: what the museum looks like from the side that does the lifting.
function yard(kit) {
  const { m, prints } = kit;
  // Two roller doors, one stuck where it stopped in the spring.
  [[17.4, 0], [23.4, 1.3]].forEach(([z, up]) => {
    place(m, -40.31, 0.9, z, W);
    m.dark.box(-2, 0, 0, 2, 3.3, 0.02, 0.6);
    for (let y = up; y < 3.3; y += 0.2) m.steel.box(-2, y, 0.02, 2, y + 0.18, 0.07, [0.62, 0.62, 0.58]);
    m.paint.box(-2.2, 3.3, 0, 2.2, 3.75, 0.45, [0.24, 0.26, 0.26], { bottom: true });
    [-2.14, 2].forEach((x) => m.paint.box(x, 0, 0, x + 0.14, 3.3, 0.12, [0.7, 0.42, 0.04]));
  });
  place(m, -40.31, 0, 20.4, W);
  prints.hang(0, 5.4, 0.03, 9, 1.1, (g, gw) => {
    words(g, 'GOODS IN', gw / 2, 42, 78, '#3a332b', { font: BLOCK });
    words(g, 'Bads, round the front.', gw / 2, 92, 26, '#8f3f2a', { font: HAND });
  }, { fine: 0.6 });
  // Pallets and tubes on the dock, against the wall.
  place(m, -40.75, 0.9, 20.4, 0);
  for (let y = 0; y < 5; y += 1) m.wood.box(-0.4, y * 0.15, -0.6, 0.4, y * 0.15 + 0.11, 0.6, 0.8 + (y % 2) * 0.15);
}

function trail(kit) {
  const { m, prints } = kit;
  // Numbered posts, as on every trail, with a little less science.
  [[-35.6, 39.4, '1', ['GOPHER TORTOISE', 'Not home. Try the loading dock.']], [17.4, 38.8, '2', ['LIVE OAK', 'Older than the car park. Winning.']], [37.6, 39.6, '3', ['YOU', 'Common. Travels in packs. Loud.']]].forEach(([x, z, n, lines]) => {
    place(m, x, 0, z, S);
    m.wood.box(-0.08, 0, -0.08, 0.08, 1.35, 0.08, 0.6);
    m.wood.box(-0.85, 0.78, 0.08, 0.85, 1.36, 0.14, 0.74, { bottom: true });
    prints.hang(0, 1.07, 0.15, 1.66, 0.56, (g) => {
      blob(g, 24, 28, 17, 17, '#f4ead2');
      words(g, n, 24, 29, 24, '#4a3524', { font: BLOCK });
      words(g, lines[0], 104, 18, 16, '#f4ead2', { font: BLOCK, room: 116 });
      words(g, lines[1], 104, 39, 12, '#e3cf9c', { room: 116 });
    });
  });
  // The boards, with a kick rail along the wet side.
  place(m, -20, 0, 50.9, 0);
  m.wood.box(-9, 0, -0.08, 9, 0.12, 0.08, 0.6);
  timber(m, kit.world);
}

function garden(kit) {
  const { m, prints, green, high } = kit;
  const rand = mulberry(77);
  // Wires up the wall, and passion vine up the wires.
  for (let z = -27.5; z < 13; z += 5.8) {
    place(m, 40.31, 0, z, E);
    m.dark.box(-1.9, 0.6, 0, 1.9, 0.63, 0.05);
    m.dark.box(-1.9, 5, 0, 1.9, 5.03, 0.05);
    for (let x = -1.8; x <= 1.9; x += 0.6) m.dark.bar([x, 0, 0.04], [x, 5, 0.04], 0.012, 0.012);
    for (let i = 0; i < (high ? 26 : 12); i += 1) {
      const t = rand();
      clump(green, 40.42, 0.3 + (1 - t * t) * 4.8, z + (rand() - 0.5) * (1.2 + t * 2.8), rand, {
        leaves: 5, len: 0.36, w: 0.12, lift: 0.14, tint: [0.1, 0.24, 0.06],
      });
    }
  }
  const row = (x, z, yaw, w, lines) => {
    place(m, x, 0, z, yaw);
    [-1, 1].forEach((k) => m.wood.box(k * (w / 2 - 0.15) - 0.05, 0, -0.05, k * (w / 2 - 0.15) + 0.05, 1, 0.05, 0.5));
    m.wood.box(-w / 2, 0.6, 0.05, w / 2, 1.3, 0.1, 0.7, { bottom: true });
    prints.hang(0, 0.95, 0.11, w - 0.1, 0.64, (g, gw) => lines.forEach((line, i) => words(g, line, gw / 2, 18 + i * 25, i ? 16 : 22, '#f6eec6', { font: i ? SERIF : BLOCK, room: gw - 8 })));
  };
  row(46.9, 10.4, E, 2, ['MILKWEED', 'All you can eat, if you are a monarch.']);
  row(46.9, 25.6, E, 2, ['CATERPILLARS', 'Members of staff. Do not disturb.']);
  // Flowers in drifts, one colour to a drift.
  [[43.4, -22, [0.9, 0.36, 0.04]], [43.8, -4, [0.5, 0.2, 0.6]], [43.2, 5, [0.95, 0.75, 0.1]], [43.6, 10.6, [0.9, 0.3, 0.04]], [43.4, 25, [0.8, 0.12, 0.3]], [43.6, 30.4, [0.95, 0.75, 0.1]], [60.6, -24, [0.5, 0.2, 0.6]], [60.4, -6, [0.95, 0.75, 0.1]], [60.6, 4, [0.9, 0.3, 0.04]], [60.6, 26, [0.8, 0.12, 0.3]]].forEach(([cx, cz, c]) => {
    for (let i = 0; i < (high ? 34 : 14); i += 1) {
      const [x, z] = [cx + (rand() - 0.5) * 3, cz + (rand() - 0.5) * 4.6];
      const h = 0.35 + rand() * 0.35;
      green.poly([[x - 0.02, 0, z], [x + 0.02, 0, z], [x, h, z]], [0.12, 0.26, 0.07]);
      for (let k = 0; k < 5; k += 1) {
        const a = (k / 5) * 6.283 + i;
        green.poly([[x, h, z], [x + Math.cos(a - 0.5) * 0.1, h + 0.04, z + Math.sin(a - 0.5) * 0.1], [x + Math.cos(a + 0.5) * 0.1, h + 0.04, z + Math.sin(a + 0.5) * 0.1]], c);
      }
    }
  });
}

// Names over the doors you come in by from outside, on a steel hood.
function backDoors({ m, prints }) {
  [[-40.31, -4, W, 'THE SPRINGS'], [13, 34.31, S, 'BUTTERFLY RAINFOREST'], [40.31, 18, E, 'SOUTH FLORIDA'], [-30, 34.31, S, 'TITANOBOA'], [30, 34.31, S, 'SOUTH FLORIDA']].forEach(([x, z, yaw, name]) => {
    place(m, x, 0, z, yaw);
    m.paint.box(-3, 4, 0, 3, 4.75, 0.5, [0.16, 0.22, 0.22], { bottom: true });
    m.steel.box(-3.1, 4.75, 0, 3.1, 4.85, 1.1, 0.7, { bottom: true });
    prints.hang(0, 4.38, 0.51, 5.6, 0.6, (g, gw) => words(g, name, gw / 2, 32, 42, '#f4ead2', { font: BLOCK, room: gw - 20 }), { fine: 0.7 });
  });
}

export function dress(base, world) {
  const kit = {
    ...base, world, prints: printer(base), light: lamplight(base), green: new Batch(1), rock: new Batch(2.3), shells: new Batch(1.2),
  };
  const { m } = kit;
  world.solids.forEach((s) => {
    if (!DRAW[s.look]) return;
    place(m, s.x, 0, s.z, s.yaw);
    DRAW[s.look](kit, s);
  });
  lobby(kit);
  fossilHall(kit, world);
  caves(kit);
  springs(kit, world);
  serpentHall(kit, world);
  rainforest(kit, world);
  coast(kit, world);
  facade(kit);
  plaza(kit, world);
  yard(kit);
  trail(kit);
  garden(kit);
  backDoors(kit);
  piece(kit, kit.rock, { map: kit.tex.stone, roughness: 0.88, side: DoubleSide });
  piece(kit, kit.shells, { map: kit.tex.stone, roughness: 1 });
  piece(kit, kit.green, { roughness: 0.6, side: DoubleSide });
  kit.prints.finish();
  kit.light.finish();

  const EDGE = {
    N: 'iron', W: 'chain', E: 'wall', S: 'rustic',
  };
  perimeter(m, world, { style: (side) => EDGE[side], gaps: [{ yaw: 0, at: 0, width: 12 }] });
  backdrop(m, 0, [[-14, -88, 56, 20, 11, 'S', 'modern'], [46, -84, 30, 18, 9, 'S', 'hall'], [92, -30, 24, 50, 13, 'W', 'dorm'], [-92, -10, 24, 40, 10, 'E', 'warehouse']]);
}
