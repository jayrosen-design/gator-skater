// The ground: which kind of paving lies where, how far it is to its edge, and
// the shader that lays it unit by unit, with a border course along that edge.
import {
  CanvasTexture, DataTexture, LinearFilter, Mesh, MeshLambertMaterial, MeshStandardMaterial, RGBAFormat, SRGBColorSpace, Vector3,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { average, BONDS, ink } from './masonry.js';
import { MIRROR } from './mirror.js';
import { relief } from './relief.js';

const FIELD = 150; // metres covered by the ground masks
const FLUSH = new Set(['none', 'ground', 'bleachers']); // no contact shadow

// Every kind of ground in the order the shader knows them. `size` is one unit
// in metres and `border` the length and depth of the units along an edge.
// `tones`: two that share most of it, an odd one, and the joint.
const GROUND = {
  CONC: {
    size: [1.5, 1.5], joint: 0.014, rough: 0.86, border: [0, 0], tilt: 0.012, tones: [[188, 181, 166], [176, 170, 157], [201, 194, 178], [92, 86, 76]],
  },
  BRICK: {
    size: [0.2, 0.1], joint: 0.008, rough: 0.88, border: [0.1, 0.2], tilt: 0.05, tones: [[148, 98, 78], [132, 86, 71], [168, 122, 98], [96, 84, 68]],
  },
  HERRING: {
    size: [0.2, 0.1], joint: 0.007, rough: 0.86, border: [0.1, 0.2], tilt: 0.04, tones: [[158, 88, 60], [142, 76, 54], [178, 112, 78], [108, 94, 74]],
  },
  BASKET: {
    size: [0.2, 0.1], joint: 0.009, rough: 0.88, border: [0.1, 0.2], tilt: 0.05, tones: [[174, 130, 98], [160, 114, 86], [190, 152, 120], [112, 100, 80]],
  },
  STREET: {
    size: [0.23, 0.1], joint: 0.014, rough: 0.82, border: [0.23, 0.12], tilt: 0.13, tones: [[102, 68, 60], [86, 60, 56], [126, 84, 66], [66, 60, 50]],
  },
  SLAB: {
    size: [1.2, 0.9], joint: 0.012, rough: 0.74, border: [0.9, 0.35], tilt: 0.014, tones: [[192, 183, 164], [181, 172, 153], [168, 162, 148], [98, 91, 74]],
  },
  SETTS: {
    size: [0.12, 0.1], joint: 0.013, rough: 0.7, border: [0.24, 0.14], tilt: 0.07, tones: [[130, 126, 120], [118, 115, 111], [146, 136, 123], [90, 84, 72]],
  },
  TAR: {
    size: [1, 1], joint: 0, rough: 0.84, border: [1.8, 0.3], tilt: 0, tones: [[74, 72, 70], [66, 64, 63], [82, 79, 75], [40, 38, 37]],
  },
  SHELL: {
    size: [1, 1], joint: 0, rough: 0.96, border: [0, 0], tilt: 0, tones: [[182, 166, 134], [166, 148, 116], [208, 198, 174], [120, 100, 72]],
  },
  TILE: {
    size: [0.3, 0.3], joint: 0.005, rough: 0.26, border: [0.15, 0.15], tilt: 0.02, tones: [[196, 184, 158], [186, 174, 150], [200, 190, 168], [98, 88, 74]],
  },
};
const KINDS = Object.keys(GROUND);
const GRASS = KINDS.length;
const WATER = GRASS + 1;

const canvasOf = (size, willReadFrequently = true) => {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return [canvas, canvas.getContext('2d', { willReadFrequently })];
};

// Drawing tools in world metres, for the ground textures of each map.
function brush(g, size) {
  const px = size / FIELD;
  const X = (x) => (x + FIELD / 2) * px;
  const L = (m) => m * px;
  const path = (points) => {
    g.beginPath();
    points.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))));
  };
  return {
    g,
    X,
    L,
    rect(x0, z0, x1, z1, color) {
      g.fillStyle = color;
      g.fillRect(X(x0), X(z0), L(x1 - x0), L(z1 - z0));
    },
    line(points, width, color) {
      g.strokeStyle = color;
      g.lineWidth = L(width);
      path(points);
      g.stroke();
    },
    shape(points, color) {
      g.fillStyle = color;
      path(points);
      g.fill();
    },
    disc(x, z, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(x), X(z), L(r), 0, 7);
      g.fill();
    },
    text(string, x, z, height, yaw, color, font = 'Georgia, serif') {
      g.save();
      g.translate(X(x), X(z));
      g.rotate(-yaw);
      g.font = `700 ${L(height)}px ${font}`;
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(string, 0, 0);
      g.restore();
    },
  };
}

const field = (data, size) => {
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
};

// A colour for each kind such that no mixture of two passes for a third.
const PAINT = Array.from({ length: WATER + 1 }, (_, i) => [(i * 83 + 40) % 256, (i * 151 + 90) % 256, (i * 47 + 13) % 256]);
const EDGE_SIZE = 1024; // texels across the field
const NEAR = 0.5; // metres either side of an edge that `r` holds
const TURN = `(mod(here.a * 255.0 + 0.5, 128.0) * ${(Math.PI / 128).toFixed(6)})`;
const BROAD = 1.8; // half as wide as the widest path
const WIDE = 2.55; // metres from an edge that `g` holds

// For every spot on the ground: r, how far it is to the nearest edge between
// two kinds, signed; g, the same further off; b, its own kind and the one over
// that edge; a, which way the edge runs, and 128 more in a broad place. Edges
// are found to a fraction of a texel from how the canvas blended them, so they
// stay straight and sharp.
function paintKinds(map) {
  const n = EDGE_SIZE;
  const [, g] = canvasOf(n);
  map.mask({ ...brush(g, n), ...Object.fromEntries([...KINDS, 'GRASS', 'WATER'].map((k, i) => [k, `rgb(${PAINT[i]})`])) });
  const px = g.getImageData(0, 0, n, n).data;
  const names = new Map(PAINT.map(([r, q, b], i) => [r * 65536 + q * 256 + b, i]));
  const plain = new Int8Array(n * n); // -1 where two kinds are blended
  for (let i = 0, last = -1, name = -1; i < n * n; i += 1) {
    const rgb = px[i * 4] * 65536 + px[i * 4 + 1] * 256 + px[i * 4 + 2];
    if (rgb !== last) name = names.get(rgb) ?? -1;
    last = rgb;
    plain[i] = name;
  }

  // Of a blended texel: between which two kinds, and how much is the second.
  const kind = plain.slice();
  const share = new Float32Array(n * n);
  const pairs = new Int16Array(n * n).fill(-1);
  for (let i = 0; i < n * n; i += 1) {
    if (plain[i] < 0) {
      const found = [];
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          const k = plain[i + dy * n + dx];
          if (k >= 0 && !found.includes(k)) found.push(k);
        }
      }
      let least = Infinity;
      let [a, b, t] = [found[0] ?? GRASS, found[0] ?? GRASS, 0];
      for (let j = 0; j < found.length; j += 1) {
        for (let k = j + 1; k < found.length; k += 1) {
          const [p, q] = [PAINT[found[j]], PAINT[found[k]]];
          let [along, len, off] = [0, 0, 0];
          for (let c = 0; c < 3; c += 1) {
            along += (q[c] - p[c]) * (px[i * 4 + c] - p[c]);
            len += (q[c] - p[c]) ** 2;
          }
          const at = Math.max(0, Math.min(1, along / len));
          for (let c = 0; c < 3; c += 1) off += (px[i * 4 + c] - p[c] - (q[c] - p[c]) * at) ** 2;
          if (off < least) [least, a, b, t] = [off, found[j], found[k], at];
        }
      }
      kind[i] = t < 0.5 ? a : b;
      share[i] = t;
      pairs[i] = a * 16 + b;
    }
  }

  // Seeds along the edges: where, between which two, and facing which way.
  const nearest = new Int32Array(n * n).fill(-1);
  const [xs, ys, as, bs, nxs, nys] = [[], [], [], [], [], []];
  const seed = (i, x, y, a, b, nx, ny) => {
    nearest[i] = xs.length;
    [xs, ys, as, bs, nxs, nys].forEach((list, k) => list.push([x, y, a, b, nx, ny][k]));
  };
  for (let y = 1; y < n - 1; y += 1) {
    for (let x = 1; x < n - 1; x += 1) {
      const i = y * n + x;
      if (pairs[i] >= 0) {
        const pair = pairs[i];
        const [a, b] = [pair >> 4, pair & 15]; // eslint-disable-line no-bitwise
        const v = (j) => (pairs[j] === pair && share[j]) || (plain[j] === b ? 1 : 0);
        let nx = v(i - n + 1) + 2 * v(i + 1) + v(i + n + 1) - v(i - n - 1) - 2 * v(i - 1) - v(i + n - 1);
        let ny = v(i + n - 1) + 2 * v(i + n) + v(i + n + 1) - v(i - n - 1) - 2 * v(i - n) - v(i - n + 1);
        const l = Math.hypot(nx, ny) || 1;
        nx /= l;
        ny /= l;
        const off = 0.5 - share[i];
        seed(i, x + nx * off, y + ny * off, a, b, nx, ny);
      } else if (kind[i + 1] !== kind[i] && pairs[i + 1] < 0) {
        seed(i, x + 0.5, y, kind[i], kind[i + 1], 1, 0);
      } else if (kind[i + n] !== kind[i] && pairs[i + n] < 0) seed(i, x, y + 0.5, kind[i], kind[i + n], 0, 1);
    }
  }
  const [sx, sy, sa, sb, snx, sny] = [xs, ys, as, bs, nxs, nys].map((list) => Float32Array.from(list));
  // An edge's own direction wobbles from texel to texel, so take the mean of a
  // stretch of it.
  const turned = new Uint8Array(sx.length);
  for (let s = 0; s < sx.length; s += 1) {
    const mid = Math.round(sy[s]) * n + Math.round(sx[s]);
    let [tx, ty] = [0, 0];
    for (let dy = -5; dy <= 5; dy += 1) {
      for (let dx = -5; dx <= 5; dx += 1) {
        const o = nearest[mid + dy * n + dx] ?? -1;
        if (o >= 0 && sa[o] + sb[o] === sa[s] + sb[s]) {
          const k = Math.sign(snx[o] * snx[s] + sny[o] * sny[s]);
          tx += snx[o] * k;
          ty += sny[o] * k;
        }
      }
    }
    const turn = Math.atan2(ty, tx) / Math.PI;
    turned[s] = Math.round((turn - Math.floor(turn)) * 128) % 128;
  }

  // Hands every texel its nearest seed, in four sweeps.
  const far = new Float32Array(n * n).fill(1e9); // squared, in texels
  for (let i = 0; i < n * n; i += 1) if (nearest[i] >= 0) far[i] = (sx[nearest[i]] - (i % n)) ** 2 + (sy[nearest[i]] - Math.floor(i / n)) ** 2;
  const ask = (i, x, y, j) => {
    const s = nearest[j];
    if (s < 0 || s === nearest[i]) return;
    const dx = sx[s] - x;
    const dy = sy[s] - y;
    const d = dx * dx + dy * dy;
    if (d < far[i]) {
      far[i] = d;
      nearest[i] = s;
    }
  };
  [1, -1].forEach((way) => {
    for (let r = 1; r < n - 1; r += 1) {
      const y = way > 0 ? r : n - 1 - r;
      for (let x = 1, i = y * n + 1; x < n - 1; x += 1, i += 1) {
        ask(i, x, y, i - 1);
        ask(i, x, y, i - way * n);
        ask(i, x, y, i - way * n - 1);
        ask(i, x, y, i - way * n + 1);
      }
      for (let x = n - 2; x > 0; x -= 1) ask(y * n + x, x, y, y * n + x + 1);
    }
  });

  // A stretch of ground is broad if there is room in it to be a good way from
  // every edge. Paths are not.
  const metres = FIELD / n;
  const reach = Math.round(BROAD / metres);
  const heart = Uint8Array.from(far, (d) => (d > (BROAD / metres) ** 2 ? 1 : 0));
  const sweep = (from, step, line) => {
    const to = new Uint8Array(n * n);
    for (let a = 0; a < n; a += 1) {
      for (let b = 0, since = 1e9; b < n; b += 1) {
        since = from[a * line + b * step] ? 0 : since + 1;
        if (since <= reach * 2) to[a * line + Math.max(0, b - reach) * step] = 1;
      }
    }
    return to;
  };
  const broad = sweep(sweep(heart, 1, n), n, 1);
  const data = new Uint8Array(n * n * 4);
  for (let i = 0; i < n * n; i += 1) {
    const s = nearest[i];
    const own = kind[i];
    let other = own;
    if (s >= 0) other = sa[s] === own ? sb[s] : sa[s];
    const d = s >= 0 ? Math.sqrt(far[i]) * metres : WIDE;
    data[i * 4] = 128 + Math.round(Math.min(1, d / NEAR) * 127) * (own > other ? 1 : -1);
    data[i * 4 + 1] = Math.min(1, d / WIDE) * 255;
    data[i * 4 + 2] = own * 16 + other;
    data[i * 4 + 3] = (s >= 0 ? turned[s] : 0) + broad[i] * 128;
  }
  return data;
}
const worked = new WeakMap(); // what that found for each map, which takes a while

// Red = grass, green = how much people skate here, blue holds the ambient
// occlusion. Alpha is clear where there is water instead of ground, and a
// little less than full under a roof, where no leaves fall.
function paintMask(map, world, size) {
  const [, g] = canvasOf(size);
  const { X, L } = brush(g, size);
  map.mask({
    ...brush(g, size), ...Object.fromEntries(KINDS.map((k) => [k, '#000000'])), GRASS: '#ff0000', WATER: '#0000ff',
  });
  const color = g.getImageData(0, 0, size, size).data;
  const smudge = (x, z, w, d, yaw, blur, shade) => {
    g.save();
    g.shadowColor = shade;
    g.shadowBlur = L(blur);
    g.translate(X(x), X(z));
    g.rotate(-yaw);
    g.fillStyle = shade;
    g.fillRect(-L(w) / 2, -L(d) / 2, L(w), L(d));
    g.restore();
  };
  // Green: wheel marks gather where there is something to skate. Red: a roof.
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  world.solids.forEach((s) => {
    const foot = s.type === 'box' ? s.base : 0;
    if (FLUSH.has(s.look) || s.look === 'wall' || s.look === 'hedge' || s.top - foot > 4.5 || Math.max(s.w, s.d) > 40) return;
    if (s.type !== 'box') smudge(s.x, s.z, s.w * 0.9, s.d + 3, s.yaw, 7, 'rgba(0,255,0,0.8)');
    else if (s.top - world.grade < 1.3 && Math.max(s.w, s.d) > 2) smudge(s.x, s.z, s.w, s.d, s.yaw, 3.5, 'rgba(0,255,0,0.6)');
  });
  world.rails.forEach((r) => {
    if (r.kind === 'rail') smudge((r.a[0] + r.b[0]) / 2, (r.a[2] + r.b[2]) / 2, 1, r.len + 4, Math.atan2(r.dir[0], r.dir[2]), 3.5, 'rgba(0,255,0,0.7)');
  });
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = '#f00';
  world.rooms.forEach((r) => !r.open && g.fillRect(X(r.x0), X(r.z0), L(r.x1 - r.x0), L(r.z1 - r.z0)));
  g.globalCompositeOperation = 'source-over';
  const marks = g.getImageData(0, 0, size, size).data;

  // Soft contact darkening round everything that stands on the ground.
  g.fillStyle = '#fff';
  g.fillRect(0, 0, size, size);
  world.solids.forEach((s) => {
    if (s.look === 'wall') smudge(s.x, s.z, s.w, s.d, s.yaw, 2.2, 'rgba(0,0,0,0.7)');
    else if (!FLUSH.has(s.look)) {
      const tall = s.top > 5 + world.grade && s.w > 2;
      smudge(s.x, s.z, s.w, s.d, s.yaw, tall ? 5 : 1.4, `rgba(0,0,0,${tall ? 0.75 : 0.5})`);
    }
  });
  world.props.forEach((p) => {
    if (p.kind === 'oak') {
      smudge(p.x, p.z, 1, 1, 0, 2, 'rgba(0,0,0,0.8)');
      smudge(p.x, p.z, 5, 5, 0.6, 9, 'rgba(0,0,0,0.35)');
    }
  });
  const ao = g.getImageData(0, 0, size, size).data;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = color[i];
    data[i + 1] = marks[i + 1];
    data[i + 2] = ao[i];
    data[i + 3] = 255 - color[i + 2] - (color[i + 2] < 128 && marks[i] > 128 ? 64 : 0);
  }
  return field(data, size);
}

// Painted markings and floors that lie on the ground: colour and coverage.
function paintDecals(map, size) {
  const [canvas, g] = canvasOf(size, false);
  map.paint(brush(g, size));
  const decals = new CanvasTexture(canvas);
  decals.flipY = false;
  decals.premultiplyAlpha = true;
  decals.colorSpace = SRGBColorSpace;
  decals.anisotropy = 8;
  return decals;
}

const is = (kind) => `kind == ${KINDS.indexOf(kind)}`;
// Which unit of the paving a spot is on. `p` comes in as metres and `at` goes
// out as metres into the unit; `size` and `id` are the unit's own.
const LAY = `
  void lay(int kind, vec2 p, inout vec2 size, out vec2 at, out vec2 id) {
    if (${is('HERRING')}) {
      vec2 c = floor(p / size.y);
      float k = mod(c.x - c.y, 4.0);
      c -= k > 2.5 ? vec2(0.0) : k > 1.5 ? vec2(0.0, 1.0) : k > 0.5 ? vec2(1.0, 0.0) : vec2(0.0);
      at = p - c * size.y;
      id = c + (k > 1.5 ? 0.5 : 0.0);
      size = k > 1.5 ? size.yx : size;
    } else if (${is('BASKET')}) {
      vec2 c = floor(p / size.x);
      at = p - c * size.x;
      if (mod(c.x + c.y, 2.0) < 0.5) {
        float half1 = step(size.y, at.y);
        at.y -= half1 * size.y;
        id = c * 2.0 + vec2(0.0, half1);
      } else {
        float half1 = step(size.y, at.x);
        at.x -= half1 * size.y;
        id = c * 2.0 + vec2(half1, 0.5);
        size = size.yx;
      }
    } else if (${is('SLAB')}) {
      // Courses of two depths, each stone cut to its own length.
      float pair1 = floor(p.y / 1.5);
      float y = p.y - pair1 * 1.5;
      float low = step(0.9, y);
      float row = pair1 * 2.0 + low;
      size = vec2(mix(1.35, 0.95, roll(vec2(row, 9.0)).x), mix(0.9, 0.6, low));
      float x = p.x + roll(vec2(row, 4.0)).y * 1.3;
      id = vec2(floor(x / size.x), row);
      at = vec2(x - id.x * size.x, y - low * 0.9);
    } else if (${is('CONC')} || ${is('TILE')}) {
      if (${is('CONC')}) size = vec2(3.0);
      id = floor(p / size);
      at = p - id * size;
    } else {
      float row = floor(p.y / size.y);
      float x = p.x + (${is('BRICK')} ? mod(row, 2.0) * 0.5 : roll(vec2(row, 2.0)).x) * size.x;
      id = vec2(floor(x / size.x), row);
      at = vec2(x - id.x * size.x, p.y - row * size.y);
    }
  }`;

export function buildGround(map, world, tex, scene, high, sheen, mirror) {
  const mask = paintMask(map, world, high ? 2048 : 1024);
  if (!worked.has(map)) worked.set(map, paintKinds(map));
  const kinds = field(worked.get(map), EDGE_SIZE);
  const decals = map.paint ? paintDecals(map, high ? 4096 : 2048) : null;
  const material = high ? new MeshStandardMaterial() : new MeshLambertMaterial(); // only the first has a shine
  const fine = !!relief.value;
  const rows = Object.entries(GROUND);
  const list = (type, items) => `${type}[](${items.join(', ')})`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tMask: { value: mask },
      tKinds: { value: kinds },
      tDecals: { value: decals },
      tGrass: { value: tex.grass },
      tWear: { value: tex.wear },
      tLitter: { value: tex.litter },
      shed: { value: map.litter ?? 1 },
      damp: { value: map.damp ?? [0, 0] },
      tRelief: relief,
      // A map may tint any kind: `tones: { BRICK: [1.1, 0.9, 0.8] }`.
      tint: { value: KINDS.map((k) => new Vector3(...(map.tones?.[k] || [1, 1, 1]))) },
      sheen: { value: new Vector3(...sheen) },
    }, mirror && mirror.uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        uniform sampler2D tMask, tKinds, tGrass, tDecals, tWear, tLitter, tRelief;
        uniform float shed;
        uniform vec2 damp; // how full the puddles are, and how many
        ${mirror ? MIRROR : ''}
        const float ROUGH[${KINDS.length}] = ${list('float', rows.map(([, k]) => k.rough.toFixed(2)))};
        uniform vec3 sheen, tint[${KINDS.length}];
        const vec4 UNIT[${KINDS.length}] = ${list('vec4', rows.map(([, k]) => `vec4(${[...k.size, k.joint, k.tilt].map((v) => v.toFixed(3))})`))};
        const vec2 BORDER[${KINDS.length}] = ${list('vec2', rows.map(([, k]) => `vec2(${k.border.map((v) => v.toFixed(3))})`))};
        const vec3 MEAN[${KINDS.length}] = ${list('vec3', rows.map(([, k]) => average(k.tones.slice(0, 3).concat([k.tones[2]]), 0.18, 0)))};
        const vec3 TONE[${KINDS.length * 4}] = ${list('vec3', rows.flatMap(([, k]) => k.tones.map((c) => ink(...c))))};
        ${BONDS}
        ${LAY}`)
      .replace('#include <map_fragment>', `
        vec2 w = vGround;
        vec2 wx = dFdx(w), wy = dFdy(w);
        // Whatever repeats is pulled about by something that takes far longer to.
        vec3 far = texture2D(tWear, w / 27.0).rgb;
        vec2 pull = far.rb * 0.7;
        vec3 near = texture2D(tWear, SLANT * w / 5.3 + pull).rgb;
        vec2 spot = w / ${FIELD.toFixed(1)} + 0.5;
        vec4 mask = texture2D(tMask, spot);
        vec3 blades = texture2D(tGrass, w / 2.9).rgb;
        // Grass creeps over the edge of a path, and gets trodden back again.
        float lawn = texture2D(tMask, spot + ((near.br - 0.5) * 0.3 + (blades.rg - 0.12) * 1.1) / ${FIELD.toFixed(1)}).r;
        if (max(abs(w.x), abs(w.y)) > ${(FIELD / 2 - 1).toFixed(1)}) { mask = vec4(1.0, 0.0, 1.0, 1.0); lawn = 1.0; }
        if (mask.a < 0.5) discard;
        float open = smoothstep(0.8, 0.95, mask.a);
        lawn = mix(mask.r, lawn, open);
        float fray = abs(lawn - mask.r);
        vec3 turf = blades * mix(vec3(1.06, 0.92, 0.66), vec3(1.02, 1.12, 0.9), smoothstep(0.3, 0.62, far.r)) * (0.95 + 0.6 * far.b);

        // What is laid here, what lies over the nearest edge, and how far off that is.
        vec2 by = clamp(spot + (near.br - 0.5) * 0.0003, 0.001, 0.999);
        vec4 here = texelFetch(tKinds, ivec2(by * ${EDGE_SIZE.toFixed(1)}), 0);
        vec2 soft = texture2D(tKinds, by).rg;
        int both = int(here.b * 255.0 + 0.5);
        int kind = both >> 4, next = both & 15;
        bool brink = abs(here.r - 0.502) < 0.27;
        float gap = brink ? abs(soft.r - 0.502) * ${(NEAR * 2 * (255 / 254)).toFixed(4)} : soft.g * ${WIDE.toFixed(3)};
        if (brink && (here.r - 0.502) * (soft.r - 0.502) < 0.0) {
          // Over the edge, or only where three kinds meet?
          vec2 over = vec2(cos(${TURN}), sin(${TURN})) * 0.8;
          ivec2 a = ivec2(by * ${EDGE_SIZE.toFixed(1)} + over), b = ivec2(by * ${EDGE_SIZE.toFixed(1)} - over);
          if (int(texelFetch(tKinds, a, 0).b * 255.0 + 0.5) >> 4 == next || int(texelFetch(tKinds, b, 0).b * 255.0 + 0.5) >> 4 == next) { int k = kind; kind = next; next = k; }
        }
        if (kind >= ${GRASS}) { kind = next; gap = 0.03; }
        kind = min(kind, ${KINDS.length - 1});
        float turn = ${TURN};
        vec2 out1 = vec2(cos(turn), sin(turn));

        ${decals ? `vec4 decal = texture2D(tDecals, spot);
        // Thin painted lines flake off; whole painted floors only get grubby, and
        // a thin wash of colour is light or damp, which does not flake at all.
        float coat = texture2D(tDecals, spot, 5.0).a;
        float laid = smoothstep(0.55, 0.95, coat);
        float wash = smoothstep(0.2, 0.05, abs(decal.a - coat)) * smoothstep(0.1, 0.3, coat);
        ` : 'const float laid = 0.0;'}
        vec4 unit = UNIT[kind];
        vec2 border = BORDER[kind];
        bool loose = ${is('SHELL')} || ${is('TAR')};
        vec2 ax = ${is('HERRING')} ? vec2(0.70711) : vec2(1.0, 0.0);
        bool slab = false;
        if (${is('CONC')} || ${is('SLAB')}) { // a pattern where it is broad, straight across where it is a path
          vec4 bay = texelFetch(tKinds, ivec2(((floor(w / 3.0) + 0.5) * 3.0 / ${FIELD.toFixed(1)} + 0.5) * ${EDGE_SIZE.toFixed(1)}), 0);
          slab = bay.a < 0.501 || int(bay.b * 255.0 + 0.5) >> 4 != kind;
        }
        bool edged = !slab && gap < border.y;
        // A path is cast in straight lengths, even round a bend.
        float way = floor(turn * ${(16 / Math.PI).toFixed(5)} + 0.5);
        if (slab) out1 = vec2(cos(way * ${(Math.PI / 16).toFixed(6)}), sin(way * ${(Math.PI / 16).toFixed(6)}));
        if (edged || slab) ax = vec2(-out1.y, out1.x);
        vec2 ay = vec2(-ax.y, ax.x);
        vec2 p = vec2(dot(w, ax), dot(w, ay)) + (near.rb - 0.5) * unit.z * 1.6;
        vec2 foot = max(abs(vec2(dot(wx, ax), dot(wx, ay))), abs(vec2(dot(wy, ax), dot(wy, ay))));
        vec2 size = unit.xy, at, id;
        if (slab) { // joints straight across a path
          size = ${is('SLAB')} ? vec2(1.2, 0.9) : vec2(1.5, 100.0);
          float row = floor(gap / size.y);
          float x = p.x + row * 0.5;
          id = vec2(floor(x / size.x), mod(way, 16.0) + row * 16.0);
          at = vec2(x - id.x * size.x, row > 0.0 ? gap - row * size.y : max(gap, size.y * 0.5)); // no joint along the edge itself
        } else if (edged) { // the course along an edge
          size = border;
          id = vec2(floor(p.x / border.x), -40.0);
          at = vec2(p.x - id.x * border.x, border.y - gap);
        } else lay(kind, p, size, at, id);
        // The finest grain; drawn out in lines where a broom went over wet concrete.
        vec3 r = loose && !edged ? vec3(0.5) : roll(id + float(kind) * 37.0);
        vec2 comb = ${is('CONC')} && laid < 0.5 ? (slab || r.x > 0.5 ? vec2(p.x, p.y * 0.09) : vec2(p.x * 0.09, p.y)) : w;
        vec4 grit = texture2D(tWear, comb / 0.87);
        vec2 e = min(at, size - at) + (grit.r - 0.5) * unit.z * 0.7;
        if (${is('CONC')} && !slab && gap < 0.6) e += abs(out1) * 9.0; // no joint alongside an edge
        float cover = 1.0;
        float crisp = 1.0 - smoothstep(0.35, 1.1, max(foot.x / size.x, foot.y / size.y));
        if (!loose || edged) {
          float joint = edged && loose ? 0.01 : unit.z;
          cover = clear(e.x, size.x, foot.x, joint) * clear(e.y, size.y, foot.y, joint);
          if (!edged && !slab && border.y > 0.0) cover *= clear(gap - border.y, 9.0, max(foot.x, foot.y), joint);
        }
        int base = kind * 4;
        vec3 stone = mix(TONE[base], TONE[base + 1], r.x);
        stone = mix(stone, TONE[base + 2], step(0.82, r.y));
        stone *= ${is('CONC')} || ${is('TILE')} ? 0.95 + 0.1 * r.z : 0.86 + 0.28 * r.z;
        vec3 mean = MEAN[kind];
        bool brick1 = kind >= 1 && kind <= 4;
        // A hole somebody dug, filled again with whatever was on the lorry.
        vec2 plot = floor(w / 11.0);
        vec3 odd = roll(plot + float(kind) * 13.0 + 5.0);
        vec2 mid = loose ? w : w - (at.x - size.x * 0.5) * ax - (at.y - size.y * 0.5) * ay;
        vec2 off = abs(mid - (plot + 0.25 + 0.5 * odd.xy) * 11.0) - vec2(0.35 + 1.3 * odd.y, 0.35 + 1.1 * odd.x);
        float mended = edged || slab ? 0.0 : step(max(off.x, off.y), 0.0) * step(0.5, odd.z);
        if (brick1) {
          vec3 other = odd.x > 0.5 ? vec3(1.28, 1.3, 1.32) : vec3(0.74, 0.8, 0.9);
          stone *= mix(vec3(1.0), other, mended);
          mean *= mix(vec3(1.0), other, mended);
          if (edged) { stone *= vec3(0.84, 0.8, 0.8); mean *= vec3(0.84, 0.8, 0.8); }
        }
        vec3 paving = mix(mean, stone, crisp);
        if (!loose) {
          // Bricks came by the barrow, and each day's work looks like itself.
          vec3 barrow = roll(floor(id / 3.0) + 19.0), day = roll(floor(id / 14.0) + 7.0);
          paving *= 1.0 + (barrow.x - 0.5) * 0.2 * (1.0 - smoothstep(0.35, 1.1, max(foot.x / size.x, foot.y / size.y) / 3.0)) + (day.x - 0.5) * 0.12;
        }
        if (${is('CONC')}) {
          paving *= 0.86 + 0.28 * grit.a;
          paving *= mix(1.0, 1.13, step(0.93, r.y)) * mix(1.0, 0.86, step(0.95, r.z));
          paving *= 0.86 + 0.3 * near.b;
        } else if (${is('TAR')}) {
          if (edged) paving = mix(${ink(150, 144, 132)}, ${ink(136, 131, 121)}, r.x) * (0.8 + 0.4 * grit.a);
          else {
            // Stones in tar, squares cut out and filled, and the seams round them.
            paving *= 0.55 + 0.9 * grit.a * mix(1.0, 0.75, mended) + 0.25 * smoothstep(0.6, 0.72, grit.r);
            paving *= mix(1.0, 0.72, mended);
            float seam = smoothstep(0.035, 0.0, abs(max(off.x, off.y))) * step(0.5, odd.z);
            paving *= 1.0 - 0.5 * seam;
          }
        } else if (${is('SHELL')}) {
          float bits = grit.a * 0.6 + grit.r * 0.4;
          paving = mix(TONE[base + 3], paving, 0.55 + 0.45 * smoothstep(0.35, 0.6, near.b * 0.6 + far.r * 0.4));
          paving = mix(paving, TONE[base + 2] * 1.15, smoothstep(0.56, 0.62, bits) * (1.0 - smoothstep(0.004, 0.03, foot.y)));
          paving *= 0.72 + 0.56 * grit.a;
        } else if (${is('TILE')}) {
          // Eight-sided tiles with a small dark one at every corner.
          vec2 c = min(at, size - at);
          float dot1 = edged ? 1.0 : clear(c.x + c.y - 0.075, 9.0, max(foot.x, foot.y) * 1.4, unit.z);
          cover = edged ? cover : c.x + c.y < 0.075 ? dot1 : cover * dot1;
          vec3 dark = ${ink(84, 60, 50)} * (0.9 + 0.2 * r.z);
          paving = mix(paving, dark, edged ? 1.0 : 1.0 - smoothstep(-0.7, 0.7, (c.x + c.y - 0.075) / max(foot.x + foot.y, 0.001)));
          paving *= 0.9 + 0.2 * grit.a;
        } else {
          paving *= 0.76 + 0.44 * grit.a + (grit.r - 0.5) * 0.36;
        }
        // Dirt in the joints, moss in the shade, sand and rain where nobody walks.
        float walked = smoothstep(0.15, 1.5, gap);
        vec3 dirt = TONE[base + 3] * (0.7 + 0.6 * grit.a);
        dirt = mix(dirt, ${ink(78, 84, 46)}, open * smoothstep(0.5, 0.62, near.b * 0.6 + (1.0 - mask.b) * 0.5 + (1.0 - walked) * 0.12));
        paving = mix(dirt, paving, cover);
        if (!loose) paving = mix(paving, dirt, smoothstep(0.5, 0.75, far.r * 0.55 + near.r * 0.45 + (1.0 - walked) * 0.1 - 0.1) * 0.55);
        paving *= tint[kind] * (0.76 + 0.44 * far.b + 0.08 * walked);
        paving *= 1.0 - 0.6 * near.g * mask.g;
        float crack = smoothstep(0.011, 0.0, abs(texture2D(tWear, w.yx / 13.7 + pull).r - 0.5)) * smoothstep(0.52, 0.62, far.b);
        if (${is('CONC')} || ${is('TAR')}) paving *= 1.0 - 0.45 * crack;
        float bald = smoothstep(0.5, 0.62, far.r * 0.7 + near.b * 0.3);
        vec3 sand = vec3(0.33, 0.275, 0.195) * (0.5 + near.b * 0.55 + grit.a * 0.32);
        turf = mix(turf, sand, max(bald * 0.85, fray * 0.6 * near.r));
        vec3 ground = mix(paving, turf, smoothstep(0.35, 0.65, lawn));
        ${decals ? `// Dark grey floors are asphalt: stones in tar, and the cracks they patch.
        float tar = smoothstep(0.4, 0.8, laid) * open * smoothstep(0.1, 0.05, max(decal.r, max(decal.g, decal.b)));
        decal.rgb *= mix(1.0, 1.35 + grit.a * 0.9 + 0.9 * far.b - 0.35 * crack, tar);
        decal.a = mix(decal.a, 1.0, tar);
        laid = max(laid, tar);
        float chips = near.r * 0.6 + grit.r * 0.4;
        float scuffs = near.g * (0.15 + 0.85 * mask.g);
        decal *= 1.0 - (1.0 - max(laid, wash)) * (1.0 - (1.0 - 0.85 * smoothstep(0.52, 0.58, chips)) * (1.0 - 0.5 * scuffs));
        decal.rgb *= mix(1.0, (0.66 + 0.6 * far.b) * (1.0 - 0.45 * scuffs), laid);
        decal *= 1.0 - open * smoothstep(0.35, 0.65, lawn) * step(0.001, fray);
        ground = ground * (1.0 - decal.a) + decal.rgb * (0.88 + grit.a * 0.24);` : ''}
        // Leaves lie thickest under the trees and along the foot of a wall.
        vec4 fallen = texture2D(tLitter, w / 1.9 + pull);
        fallen *= shed * open * smoothstep(0.42, 0.62, near.b * 0.45 + far.r * 0.35 + (1.0 - mask.b) * 0.7)${decals ? ' * (1.0 - 0.6 * laid)' : ''};
        ground = ground * (1.0 - fallen.a) + fallen.rgb;
        // Puddles after rain, or where a pipe drips.
        float dip = far.r * 0.7 + near.r * 0.3 + (grit.r - 0.5) * 0.02;
        float puddle = damp.x * (1.0 - lawn) * smoothstep(damp.y + 0.008, damp.y - 0.014, dip);
        float wet = max(puddle, damp.x * (1.0 - lawn) * smoothstep(damp.y + 0.05, damp.y, dip));
        ground *= 1.0 - 0.36 * wet - 0.1 * puddle;
        ${fine ? `vec4 fine = texture2D(tRelief, ${is('CONC')} ? comb * 3.6 : w / 0.7);
        ground *= mix(${is('TILE')} ? 0.93 + 0.14 * fine.b : ${is('CONC')} ? 0.87 + 0.26 * fine.b : 0.72 + 0.56 * fine.b, 1.0, max(lawn, puddle));` : ''}
        diffuseColor.rgb = ground * mix(0.32, 1.0, mask.b);`)
      .replace('#include <normal_fragment_maps>', `
        // Every unit sits a little out of true, and drops away into its joints.
        vec2 lip = unit.z > 0.0 ? smoothstep(unit.z * 1.6, unit.z * 0.4, e) * (1.0 - smoothstep(0.3, 1.4, foot / max(unit.z, 0.001))) * (step(size * 0.5, at) * 2.0 - 1.0) * 0.6 : vec2(0.0);
        if (edged || slab) lip.y = 0.0;
        if (${is('SETTS')}) lip += (at / size - 0.5) * 0.4 * crisp;
        lip += (r.xy - 0.5) * 2.0 * unit.w * crisp;
        vec2 lean = (ax * lip.x + ay * lip.y) * (1.0 - smoothstep(0.35, 0.65, lawn))${decals ? ' * (1.0 - decal.a)' : ''} + (blades.gr - blades.rg) * lawn * 3.0;
        ${fine ? `lean += (fine.rg - 0.502) * (1.0 - lawn) * (loose && !edged ? 1.3 : ${is('TILE')} ? 0.05 : ${is('CONC')} ? 0.45 : 0.8);
        lean += (vec2(grit.r, texture2D(tWear, comb / 0.87 + 0.37).r) - 0.5) * 0.5 * (1.0 - lawn) * (${is('TILE')} ? 0.0 : 1.0) * (1.0 - smoothstep(0.004, 0.03, max(foot.x, foot.y)));` : ''}
        lean *= 1.0 - puddle;
        normal = normalize((viewMatrix * vec4(lean.x, 1.0, lean.y, 0.0)).xyz);`)
      .replace('#include <roughnessmap_fragment>', `
        float roughnessFactor = mix(ROUGH[kind], 1.0, lawn);
        ${decals ? `if (!(${is('TILE')})) roughnessFactor = mix(roughnessFactor, 0.62 + 0.3 * chips, laid);` : ''}
        // Wheels and shoes polish; dirt and moss in the joints do not shine at all.
        ${fine ? `roughnessFactor *= 1.0 + (fine.a - 0.5) * 0.5;` : ''}
        roughnessFactor = mix(1.0, roughnessFactor * (1.0 - 0.3 * near.g * mask.g), max(cover, laid));
        roughnessFactor = mix(roughnessFactor, 0.32, wet * (1.0 - lawn));
        roughnessFactor = clamp(mix(roughnessFactor, 0.05, puddle), 0.05, 1.0);`)
      .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
        material.specularColor *= 1.0 - 0.75 * lawn; // blades hide each other's shine
        material.specularColorBlended *= 1.0 - 0.75 * lawn;`)
      .replace('#include <opaque_fragment>', `
        float shine = puddle;
        bool glazed = ${is('TILE')};
        if (glazed) shine = max(shine, 0.6 * max(cover, laid) * (1.0 - lawn));
        // The world upside down where there is time for it; failing that, the sky,
        // which a dark puddle only gives back in part.
        vec3 seen = glazed ? sheen : sheen * 0.55;
        ${mirror ? `if (mirror.z > 0.5) seen = mirrored(lean * (glazed ? 0.12 : 0.03), glazed ? 1.6 + 2.0 * near.b : 0.4);
        else if (!glazed) shine = 0.0; // the shine of the sky all round will do
        outgoingLight -= reflectedLight.indirectSpecular * shine;` : ''}
        outgoingLight = mix(outgoingLight, seen, shine * (0.05 + 0.95 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0)));
        #include <opaque_fragment>`);
  };
  // One sheet for the whole world, or several at the heights a map asks for.
  const sheets = new Batch();
  (world.terrain || [[-450, -450, 450, 450, 0]]).forEach(([x0, z0, x1, z1, y]) => {
    sheets.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
  });
  const mesh = new Mesh(sheets.geometry(), material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  if (mirror && !mirror.add(mesh, 0)) mirror.hidden.push(mesh);
  return [mask, kinds, decals].filter(Boolean);
}
