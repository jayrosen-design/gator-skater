// How the sewers look: a lining, a floor and a light for each part of them. One
// rule holds everywhere: a green glow, and nothing else, means deep water.
import {
  AdditiveBlending, CanvasTexture, DoubleSide, MeshBasicMaterial, MeshLambertMaterial, ShaderMaterial, SRGBColorSpace,
} from '../../vendor/three.module.min.js';
import { Batch, place } from '../batch.js';
import { mulberry, rippleTexture } from '../textures.js';
import { beam } from '../ways.js';
import {
  BANKS, BRIDGE, CANAL, CHAMBERS, COLUMNS, DECK, DEN, GRATED, HALL, ISLAND, octagon, SHORE, SKIRT, TALL, VAULTS,
} from './sewers-plan.js';
import { DRIPS, furnish } from './sewers-props.js';

const WET = 0.1; // the surface of the pools and the canal
const UNDER = -0.16; // and of the water below the gratings
const MARKER = "'Permanent Marker', Impact, sans-serif";

// ------------------------------------------------------------------ linings
const dark = (c, k) => c.map((v) => v * k);

// Old hand-made brick: green at the foot, damp above that.
function oldBrick(m, len, y0, y1) {
  [[0, 0.7, [0.4, 0.42, 0.28]], [0.7, 2, [0.62, 0.58, 0.46]], [2, 20, [0.8, 0.72, 0.62]]].forEach(([a, b, tint]) => {
    const [lo, hi] = [Math.max(a, y0), Math.min(b, y1)];
    if (hi > lo) m.brickOld.poly([[0, lo, 0], [len, lo, 0], [len, hi, 0], [0, hi, 0]], tint);
  });
}

// Courses of blocks or boards with a dark joint round each, no two quite alike.
function courses(batch, back, len, y0, y1, {
  tall, wide, joint, tint, stagger = 0.5, mix = 0.16,
}, rand) {
  back.poly([[0, y0, 0], [len, y0, 0], [len, y1, 0], [0, y1, 0]], dark(tint, 0.42));
  const rows = Math.max(1, Math.round((y1 - y0) / tall));
  const h = (y1 - y0) / rows;
  for (let r = 0; r < rows; r += 1) {
    const y = y0 + r * h;
    for (let x = r % 2 ? -wide * stagger : 0; x < len - 0.02; x += wide) {
      const [a, b] = [Math.max(0, x), Math.min(len, x + wide)];
      const k = 1 - mix + rand() * mix * 2 - (y < 0.7 ? 0.22 : 0);
      if (b - a > joint * 2) batch.poly([[a + joint, y + joint, 0.02], [b - joint, y + joint, 0.02], [b - joint, y + h - joint, 0.02], [a + joint, y + h - joint, 0.02]], dark(tint, k));
    }
  }
}

const POURED = [0.62, 0.6, 0.57];
const CUT = [0.8, 0.74, 0.62];
const LININGS = {
  old: oldBrick,
  // Poured concrete: the grain of the boards it was cast against.
  poured: (m, len, y0, y1, rand) => {
    courses(m.concrete, m.concrete, len, y0, Math.min(4.2, y1), {
      tall: 0.3, wide: 3.6, joint: 0.012, tint: POURED, stagger: 0.36,
    }, rand);
    if (y1 > 4.2) {
      courses(m.concrete, m.concrete, len, 4.2, y1, {
        tall: 1.4, wide: 2.4, joint: 0.02, tint: dark(POURED, 0.8), stagger: 0,
      }, rand);
    }
  },
  // Cut stone, laid by people who expected visitors.
  cut: (m, len, y0, y1, rand) => courses(m.stone, m.stone, len, y0, y1, {
    tall: 0.62, wide: 1.3, joint: 0.022, tint: CUT,
  }, rand),
  // Glazed tile, white, with one faded stripe that goes where it says.
  tile: (m, len, y0, y1) => {
    const band = (a, b, z, tint) => m.tile.poly([[0, a, z], [len, a, z], [len, b, z], [0, b, z]], tint);
    band(y0, 0.24, 0, [0.12, 0.13, 0.15]);
    band(0.24, 1.3, 0, 0.98);
    band(1.3, 1.62, 0, [0.2, 0.36, 0.5]);
    band(1.62, y1, 0, 0.98);
    [1.26, 1.62].forEach((y) => m.tile.box(0, y, 0, len, y + 0.05, 0.03, [0.14, 0.22, 0.3], { bottom: true }));
  },
  // Painted block, oxide below and cream above.
  block: (m, len, y0, y1) => [[0, 0.16, [0.05, 0.05, 0.05]], [0.16, 1.5, [0.36, 0.13, 0.09]], [1.5, 1.6, [0.06, 0.06, 0.06]], [1.6, 20, [0.7, 0.62, 0.47]]].forEach(([a, b, tint]) => {
    const [lo, hi] = [Math.max(a, y0), Math.min(b, y1)];
    if (hi > lo) m.block.poly([[0, lo, 0], [len, lo, 0], [len, hi, 0], [0, hi, 0]], tint);
  }),
  // Buff brick on a stone plinth, with a stone band where the arch springs.
  buff: (m, len, y0, y1) => {
    if (y0 < 0.5) m.stone.box(0, 0, 0, len, 0.5, 0.06, 0.6);
    m.brickPale.poly([[0, Math.max(0.5, y0), 0], [len, Math.max(0.5, y0), 0], [len, y1, 0], [0, y1, 0]], [0.78, 0.7, 0.56]);
    if (y1 > 3.6) m.stone.box(0, 3.42, 0, len, 3.7, 0.08, 0.66, { bottom: true });
  },
  // The den was rough block until the locals found some paint.
  den: (m, len, y0, y1) => {
    m.block.poly([[0, y0, 0], [len, y0, 0], [len, y1, 0], [0, y1, 0]], [0.34, 0.24, 0.27]);
    if (y0 < 1) m.block.poly([[0, 0, 0.01], [len, 0, 0.01], [len, 1 + (len % 0.3), 0.01], [0, 1.1, 0.01]], [0.16, 0.13, 0.17]);
  },
};

// Every stretch of wall: [x0, z0, x1, z1, lining, from, to], seen from its left.
const WALLS = [
  // The Main Line.
  [-54, -48, 54, -48, 'poured'], [-54, -30, -54, -48, 'poured'], [54, -48, 54, -30, 'poured'], [-8, -30, -36, -30, 'poured'], [36, -30, 8, -30, 'poured'],
  // The Roots, and the old way through to them.
  [-54, 30, -54, -30, 'old'], [-36, -30, -36, -7, 'old'], [-36, 7, -36, 30, 'old'], [-36, -7, -24, -7, 'old'], [-24, 7, -36, 7, 'old'],
  // The canal and the outfall.
  [36, 48, -54, 48, 'buff'], [-54, 48, -54, 30, 'buff'], [-36, 30, -8, 30, 'buff'], [8, 30, 14, 30, 'buff'], [26, 30, 36, 30, 'buff'], [14, 30, 26, 30, 'buff', 3.3],
  [54, 48, 36, 48, 'poured'], [54, 30, 54, 48, 'poured'],
  // Pump Street and its gallery.
  [54, -30, 54, 30, 'block'], [36, -7, 36, -30, 'block'], [36, 30, 36, 7, 'block'], [24, -7, 36, -7, 'block'], [36, 7, 24, 7, 'block'],
  // The Tile Walk and the Spillway.
  [-8, -20, -8, -30, 'tile'], [8, -30, 8, -20, 'tile'], [-8, 30, -8, 20, 'cut'], [8, 20, 8, 30, 'cut'],
  // The cistern.
  [-24, -20, -8, -20, 'cut'], [8, -20, 24, -20, 'cut'], [-8, 20, -24, 20, 'cut'], [24, 20, 22, 20, 'cut'], [12.5, 20, 8, 20, 'cut'], [22, 20, 12.5, 20, 'cut', 4.2],
  [-24, 20, -24, 7, 'cut'], [-24, -7, -24, -20, 'cut'], [24, -20, 24, -7, 'cut'], [24, 7, 24, 20, 'cut'],
  // The den.
  ...[
    [11, 30, 11, 20], [29, 20, 29, 30], [11, 21, 12.5, 21], [22, 21, 29, 21], [12.5, 21, 22, 21, 4.2], [14, 29, 11, 29], [29, 29, 26, 29], [26, 29, 14, 29, 3.3],
    [12.5, 21, 12.5, 20], [22, 20, 22, 21], [14, 30, 14, 29], [26, 29, 26, 30],
  ].map(([a, b, c, d, from = 0]) => [a, b, c, d, 'den', from, DEN]),
];

function drawLinings(m) {
  const rand = mulberry(9);
  WALLS.forEach(([x0, z0, x1, z1, lining, from = 0, to = lining === 'cut' ? HALL : TALL]) => {
    place(m, x0, 0, z0, Math.atan2(-(z1 - z0), x1 - x0));
    LININGS[lining](m, Math.hypot(x1 - x0, z1 - z0), from, to, rand);
  });
}

// -------------------------------------------------------------------- roofs
// What each vault is made of: [batch, tint, ribs every so many metres, their
// batch, their tint].
const VAULTED = {
  main: ['concrete', [0.42, 0.41, 0.39], 9, 'concrete', 0.42],
  pump: ['block', [0.42, 0.36, 0.26], 6, 'concrete', 0.3],
  gallery: ['block', [0.42, 0.36, 0.26], 6, 'concrete', 0.3],
  tile: ['tile', [0.8, 0.8, 0.77], 5, 'stone', 0.6],
  spill: ['stone', [0.5, 0.46, 0.39], 5, 'stone', 0.62],
  roots: ['brickOld', [0.62, 0.56, 0.46], 7.6, 'brickOld', 0.8],
  culvert: ['brickOld', [0.7, 0.64, 0.52], 4, 'brickOld', 0.9],
  canal: ['brickPale', [0.62, 0.56, 0.45], 9, 'stone', 0.6],
};
const STEP = { brickOld: 2.1, brickPale: 2.1, tile: 1.2, block: 2.4, concrete: 4, stone: 3 }; // as in scene.js

// The curved roof of a tunnel, with ribs, and the wall over each mouth. The
// courses run along it and close up over your head.
function vault(m, [x0, z0, x1, z1, axis, spring, crown, zone]) {
  const [skin, tint, bay, ribs, rib] = VAULTED[zone];
  const across = axis === 'x' ? z1 - z0 : x1 - x0;
  const along = axis === 'x' ? x1 - x0 : z1 - z0;
  place(m, (x0 + x1) / 2, 0, (z0 + z1) / 2, axis === 'x' ? Math.PI / 2 : 0);
  const steps = 14;
  const at = (i, grow = 0) => {
    const a = (i / steps) * Math.PI;
    return [-Math.cos(a) * (across / 2 - grow), spring + Math.sin(a) * (crown - spring - grow)];
  };
  const half = along / 2;
  const count = Math.max(1, Math.round(along / bay));
  let up = 0;
  for (let i = 0; i < steps; i += 1) {
    const [xa, ya] = at(i);
    const [xb, yb] = at(i + 1);
    const next = up + Math.hypot(xb - xa, yb - ya);
    const [u, v, w] = [along / STEP[skin], up / STEP[skin], next / STEP[skin]];
    up = next;
    m[skin].poly([[xb, yb, -half], [xb, yb, half], [xa, ya, half], [xa, ya, -half]], tint, [[0, w], [u, w], [u, v], [0, v]]);
    for (let r = 0; r <= count; r += 1) {
      const z = -half + 0.35 + ((along - 0.7) * r) / count;
      const [ia, ja] = at(i, 0.3);
      const [ib, jb] = at(i + 1, 0.3);
      m[ribs].poly([[ib, jb, z - 0.3], [ib, jb, z + 0.3], [ia, ja, z + 0.3], [ia, ja, z - 0.3]], rib);
      m[ribs].poly([[ib, jb, z + 0.3], [xb, yb, z + 0.3], [xa, ya, z + 0.3], [ia, ja, z + 0.3]], rib * 0.7);
      m[ribs].poly([[xb, yb, z - 0.3], [ib, jb, z - 0.3], [ia, ja, z - 0.3], [xa, ya, z - 0.3]], rib * 0.7);
    }
    // Over the mouths, up to whatever is next door.
    [1, -1].forEach((side) => {
      const lid = [[xa, ya, side * half], [xb, yb, side * half], [xb, HALL, side * half], [xa, HALL, side * half]];
      m.concrete.poly(side > 0 ? lid : lid.reverse(), [0.5, 0.46, 0.38]);
    });
  }
}

const LIDS = {
  main: [0.2, 0.2, 0.2], roots: [0.17, 0.15, 0.11], pump: [0.2, 0.18, 0.14], canal: [0.24, 0.21, 0.17], outfall: [0.3, 0.29, 0.26],
};

// Lids on the chambers and the hall, and the lantern over the island: an
// arcade on eight columns, a drum, and a round hole with the sky in it.
function drawRoofs(kit) {
  const { m } = kit;
  VAULTS.forEach((v) => vault(m, v));
  const smooth = new Batch(3);
  CHAMBERS.forEach(([a, b, c, d, zone]) => {
    smooth.poly([[a, TALL, b], [c, TALL, b], [c, TALL, d], [a, TALL, d]], LIDS[zone]);
    for (let x = a + 3; x < c; x += 6) smooth.box(x - 0.2, TALL - 0.6, b, x + 0.2, TALL, d, 0.13, { bottom: true, top: false });
  });
  smooth.poly([[11, DEN, 20], [29, DEN, 20], [29, DEN, 30], [11, DEN, 30]], [0.16, 0.12, 0.14]);

  const eight = (r) => COLUMNS.map(([x, z]) => [x * (r / 9.75), z * (r / 9.75)]);
  const [rim, neck, hole] = [eight(10.2), eight(9.3), eight(3)];
  const tint = [0.42, 0.38, 0.31];
  rim.forEach(([xa, za], i) => {
    const j = (i + 1) % 8;
    const [xb, zb] = rim[j];
    const [ca, cb] = [neck[i], neck[j]];
    const steps = 10;
    const arch = (p, q, k) => [p[0] + (q[0] - p[0]) * (k / steps), 5.3 + Math.sin((k / steps) * Math.PI) * 2.2, p[1] + (q[1] - p[1]) * (k / steps)];
    for (let k = 0; k < steps; k += 1) {
      const [o0, o1] = [arch(rim[i], rim[j], k), arch(rim[i], rim[j], k + 1)];
      const [n0, n1] = [arch(ca, cb, k), arch(ca, cb, k + 1)];
      smooth.poly([o0, o1, [o1[0], HALL, o1[2]], [o0[0], HALL, o0[2]]], tint);
      smooth.poly([n1, n0, [n0[0], HALL, n0[2]], [n1[0], HALL, n1[2]]], dark(tint, 0.8));
      smooth.poly([n0, n1, o1, o0], dark(tint, 0.55));
    }
    // The hall's flat roof outside the drum, and the cone of the lantern inside it.
    const far = ([x, z]) => {
      const k = Math.min(24 / Math.max(1e-6, Math.abs(x)), 20 / Math.max(1e-6, Math.abs(z)));
      return [x * k, HALL, z * k];
    };
    const [fa, fb] = [far([xa, za]), far([xb, zb])];
    const corner = Math.abs(fa[0]) !== Math.abs(fb[0]) && Math.abs(fa[2]) !== Math.abs(fb[2]) ? [[Math.sign(xa) * 24, HALL, Math.sign(za) * 20]] : [];
    smooth.poly([[xa, HALL, za], [xb, HALL, zb], fb, ...corner, fa], [0.17, 0.16, 0.14]);
    smooth.poly([[ca[0], HALL, ca[1]], [cb[0], HALL, cb[1]], [hole[j][0], 14.5, hole[j][1]], [hole[i][0], 14.5, hole[i][1]]].reverse(), dark(tint, 0.9));
  });
  m.glow.at(0, 0, 0, 0);
  m.glow.poly(hole.map(([x, z]) => [x, 14.45, z]), [2.7, 2.6, 2.2]);

  kit.add(smooth.mesh(new MeshLambertMaterial({ map: kit.tex.stone, vertexColors: true, side: DoubleSide })), { shadow: false });
}

// -------------------------------------------------------------------- water
// Lit from below: a moving net of light, dark lines of current, and the lamps
// broken up on top of it. `uv` runs along the current, `color` is the light.
function waterMaterial(kit) {
  const { fog } = kit.scene;
  const material = new ShaderMaterial({
    vertexColors: true,
    uniforms: {
      time: { value: 0 }, ripples: { value: kit.own(rippleTexture()) }, haze: { value: fog.color }, reach: { value: [fog.near, fog.far] },
    },
    vertexShader: `varying vec3 lit;
      varying vec3 at;
      varying vec2 flow;
      void main() {
        lit = color;
        flow = uv;
        at = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(at, 1.0);
      }`,
    fragmentShader: `uniform float time;
      uniform sampler2D ripples;
      uniform vec3 haze;
      uniform vec2 reach;
      varying vec3 lit;
      varying vec3 at;
      varying vec2 flow;
      void main() {
        vec2 a = texture2D(ripples, flow * 0.21 - vec2(time * 0.06, time * 0.012)).xy * 2.0 - 1.0;
        vec2 b = texture2D(ripples, flow * 0.37 - vec2(time * 0.1, -time * 0.02) + 0.37).xy * 2.0 - 1.0;
        vec2 lean = a + b;
        vec3 n = normalize(vec3(lean.x * 0.35, 1.0, lean.y * 0.35));
        vec3 eye = cameraPosition - at;
        float far = length(eye);
        eye /= far;
        float net = pow(1.0 - min(1.0, abs(a.x + b.y) * 1.5), 5.0);
        vec3 col = lit * (0.5 + 1.9 * net + 0.35 * lean.x);
        vec3 mirror = reflect(-eye, n);
        float slant = pow(1.0 - max(0.0, dot(eye, n)), 3.0);
        col = mix(col, lit * 0.45 + vec3(0.1, 0.085, 0.06), slant * 0.6);
        col += vec3(1.0, 0.84, 0.58) * (pow(max(0.0, mirror.y), 60.0) * 0.5 + smoothstep(0.93, 1.0, sin(mirror.x * 19.0) * cos(mirror.z * 17.0)) * slant * 0.9);
        col = mix(col, haze, smoothstep(reach.x, reach.y, far) * 0.6);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  kit.tick((time) => {
    material.uniforms.time.value = time;
  });
  return material;
}

// Water that falls: thin bright streaks, nothing at the edges.
function fallMaterial(kit) {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexColors: true,
    uniforms: { time: { value: 0 }, ripples: { value: kit.own(rippleTexture()) } },
    vertexShader: `varying vec2 at;
      varying vec3 lit;
      void main() {
        at = uv;
        lit = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `uniform float time;
      uniform sampler2D ripples;
      varying vec2 at;
      varying vec3 lit;
      void main() {
        float streak = texture2D(ripples, vec2(at.x * 0.9, at.y * 0.16 + time * 1.1)).x;
        float fine = texture2D(ripples, vec2(at.x * 2.3 + 0.4, at.y * 0.3 + time * 1.7)).y;
        float side = smoothstep(0.0, 0.3, at.x) * smoothstep(1.0, 0.7, at.x);
        gl_FragColor = vec4(lit * (0.5 + streak + fine * 0.7), side * (0.3 + 0.7 * smoothstep(0.35, 0.75, streak * 0.6 + fine * 0.5)));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  kit.tick((time) => {
    material.uniforms.time.value = time;
  });
  return material;
}

const JADE = [0.09, 0.52, 0.3];
const TEAL = [0.07, 0.46, 0.36];

// Iron bars with water shining up between them.
const grateTexture = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#4a4038';
  for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 7, 128);
  g.fillRect(0, 0, 128, 7);
  g.fillStyle = '#8d8172';
  for (let x = 0; x < 128; x += 16) g.fillRect(x + 1, 0, 2, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  t.wrapS = 1000; // repeat
  t.wrapT = 1000;
  return t;
};

const around = (r, turn = 0) => [1, 3, 5, 7, 9, 11, 13, 15].map((k) => [Math.cos((k * Math.PI) / 8 + turn), Math.sin((k * Math.PI) / 8 + turn)].map((v) => (v * r) / Math.cos(Math.PI / 8)));

function drawWater(kit) {
  const { m } = kit;
  const water = new Batch();
  const falls = new Batch();
  const grates = new Batch();
  const sheet = (x0, z0, x1, z1, y, tint, along = 'x') => {
    const uv = ([x, , z]) => (along === 'x' ? [x, z] : [z, x]);
    // Brighter at the sides, where the lamps are.
    const strips = [[0, 0.18, 1.5], [0.18, 0.82, 0.9], [0.82, 1, 1.5]];
    strips.forEach(([p, q, k]) => {
      const [a, b, c, d] = along === 'x' ? [x0, z0 + (z1 - z0) * p, x1, z0 + (z1 - z0) * q] : [x0 + (x1 - x0) * p, z0, x0 + (x1 - x0) * q, z1];
      const pts = [[a, y, d], [c, y, d], [c, y, b], [a, y, b]];
      water.poly(pts, dark(tint, k), pts.map(uv));
    });
  };
  const grate = (pts, along) => grates.poly(pts, 1, pts.map(([x, , z]) => (along === 'x' ? [z * 0.9, x * 0.9] : [x * 0.9, z * 0.9])));

  // The ring runs all the way round the island: a rim of light either side.
  const [inner, mid, outer] = [around(ISLAND), around((ISLAND + SHORE) / 2), around(SHORE)];
  inner.forEach((p, i) => {
    const j = (i + 1) % 8;
    const pool = i === 0 || i === 4;
    const y = pool ? WET : UNDER;
    [[p, mid[i], mid[j], inner[j], 1.25], [mid[i], outer[i], outer[j], mid[j], 1]].forEach(([a, b, c, d, k]) => {
      const pts = [a, b, c, d].map(([x, z]) => [x, y, z]);
      water.poly(pts.reverse(), dark(JADE, k), pts.map(([x, , z]) => [Math.atan2(z, x) * 9, Math.hypot(x, z)]));
    });
  });
  // The two pools reach round to the bridges either side of them.
  [1, -1].forEach((k) => [[BRIDGE, ISLAND, 4.4, SHORE], [ISLAND, BRIDGE, SHORE, 4.4]].forEach(([a, b, c, d]) => sheet(Math.min(a * k, c * k), Math.min(b * k, d * k), Math.max(a * k, c * k), Math.max(b * k, d * k), WET + 0.004, JADE)));

  // The canal in its four lengths, and under the gratings between them.
  CANAL.forEach(([a, b]) => sheet(a, BANKS[0], b, BANKS[1], WET, TEAL));
  GRATED.forEach(([a, b, c, d]) => {
    const along = c - a > d - b ? 'x' : 'z';
    sheet(a, b, c, d, -0.1, TEAL, along);
    grate([[a, 0.012, d], [c, 0.012, d], [c, 0.012, b], [a, 0.012, b]], along);
  });

  // A puddle under every drip, too thin to shine by itself.
  DRIPS.forEach(([x, z], k) => {
    const pts = [];
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const r = 0.9 + 0.22 * Math.sin(a * 3 + k) + 0.14 * Math.sin(a * 5 + k * 2);
      pts.push([x + Math.cos(a) * r * 1.3, 0.008, z - Math.sin(a) * r * 0.8]);
    }
    pts.forEach((p, i) => {
      const slice = [[x, 0.008, z], p, pts[(i + 1) % 16]];
      water.poly(slice, [0.02, 0.024, 0.022], slice.map(([px, , pz]) => [px, pz]));
    });
  });

  // The bridges and the gratings, up to the island.
  const [low, high] = [around(ISLAND + SKIRT), around(ISLAND)];
  [1, 2, 3, 5, 6, 7, 0, 4].forEach((i) => {
    const j = (i + 1) % 8;
    if (i === 0 || i === 4) return;
    const at = ([x, z], y) => [x, y + 0.012, z];
    const face = [at(low[i], 0), at(high[i], DECK), at(high[j], DECK), at(low[j], 0)];
    if (i % 4 === 2) {
      grate(face, i % 2 ? 'x' : 'z');
      return;
    }
    place(m, 0, 0, 0, 0);
    m.stone.poly(face, 0.86);
  });

  // Where the pumps empty into the pool.
  const curtain = (x, z, yaw, w, top, foot, tint) => {
    falls.at(x, 0, z, yaw);
    falls.poly([[-w / 2, foot, 0], [w / 2, foot, 0], [w / 2, top, 0], [-w / 2, top, 0]], tint, [[0, 0], [1, 0], [1, top - foot], [0, top - foot]]);
  };
  [0.3, 1.3, 2.4].forEach((yaw) => curtain(8.95, 5.2, yaw, 0.56, 5.6, WET, [0.2, 0.36, 0.28]));

  const shine = waterMaterial(kit);
  const mesh = water.mesh(shine);
  mesh.castShadow = false;
  kit.scene.add(mesh);
  const spray = falls.mesh(fallMaterial(kit));
  spray.castShadow = false;
  kit.scene.add(spray);
  kit.add(grates.mesh(new MeshLambertMaterial({ map: kit.own(grateTexture()), transparent: true, side: DoubleSide })), { shadow: false }).receiveShadow = true;
}

// -------------------------------------------------------------------- edges
const YELLOW = [0.78, 0.5, 0.07];
const BLACK = [0.035, 0.033, 0.03];

// Everything that keeps you out of the water. The kerbs are pale stone with a
// yellow and black nose, the railings iron.
function drawEdges(m, world) {
  world.solids.filter((s) => s.look === 'kerb' && s.type === 'box').forEach((s) => {
    place(m, s.x, 0, s.z, s.yaw);
    const [hw, top] = [s.w / 2, s.top];
    m.stone.box(-hw, -0.7, -0.25, hw, top - 0.16, 0.25, 0.8, { top: false });
    const n = Math.max(2, Math.round(s.w / 0.62));
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [-hw + (s.w * i) / n, -hw + (s.w * (i + 1)) / n];
      const tint = i % 2 ? YELLOW : BLACK;
      m.paint.poly([[a, top - 0.16, -0.26], [a, top, -0.26], [b, top, -0.26], [b, top - 0.16, -0.26]], tint);
      m.paint.poly([[b, top, -0.26], [a, top, -0.26], [a, top + 0.02, -0.09], [b, top + 0.02, -0.09]], tint);
    }
    m.stone.poly([[hw, top + 0.02, -0.09], [-hw, top + 0.02, -0.09], [-hw, top + 0.11, 0.25], [hw, top + 0.11, 0.25]], 0.98);
    // The far side goes down into the light.
    [[-0.7, 0.1, [0.1, 0.5, 0.28]], [0.1, top + 0.11, [0.3, 0.52, 0.36]]].forEach(([lo, hi, tint]) => m.stone.poly([[-hw, lo, 0.25], [hw, lo, 0.25], [hw, hi, 0.25], [-hw, hi, 0.25]], tint));
  });
  world.solids.filter((s) => s.look === 'railing').forEach((s) => {
    const long = Math.max(s.w, s.d);
    place(m, s.x, 0, s.z, s.w > s.d ? s.yaw : s.yaw + Math.PI / 2);
    const foot = world.sample(s.x + s.sin * 0.4, s.z + s.cos * 0.4, {}).h && s.top > 1 ? 0.45 : 0;
    const base = s.top > 1 ? Math.min(0.45, foot + 0.2) : 0.2;
    m.stone.box(-long / 2, -0.7, -0.24, long / 2, base, 0.24, 0.84);
    m.steel.tube([[-long / 2, s.top - 0.04, 0, 0.045], [long / 2, s.top - 0.04, 0, 0.045]], 8, 1.05);
    m.dark.box(-long / 2, base + 0.08, -0.02, long / 2, base + 0.12, 0.02, 1.8);
    const n = Math.max(2, Math.round(long / 0.24));
    for (let i = 0; i <= n; i += 1) {
      const x = -long / 2 + 0.03 + ((long - 0.06) * i) / n;
      const post = i === 0 || i === n ? 0.045 : 0.013;
      m.dark.box(x - post, base, -post, x + post, s.top - 0.05, post, 1.8, { top: false });
    }
  });
  // The sides of the island, bright where they stand in the pools.
  place(m, 0, 0, 0, 0);
  const rim = around(ISLAND);
  [0, 4].forEach((i) => {
    const [[ax, az], [bx, bz]] = [rim[i], rim[(i + 1) % 8]];
    m.stone.poly([[bx, -0.7, bz], [ax, -0.7, az], [ax, DECK, az], [bx, DECK, bz]], [0.14, 0.56, 0.32]);
  });
  COLUMNS.forEach(([x, z]) => {
    place(m, x, 0, z, Math.atan2(x, z));
    const wet = x * z > 0;
    m.stone.box(-0.56, -0.7, -0.56, 0.56, 0.5, 0.56, wet ? [0.3, 0.6, 0.4] : 0.7);
    m.stone.tube([[0, 0.5, 0, 0.46], [0, 1.6, 0, 0.44]], 12, wet ? [0.46, 0.66, 0.48] : 0.72, { cap: false });
    m.stone.tube([[0, 1.6, 0, 0.44], [0, 4.7, 0, 0.4]], 12, 0.78, { cap: false });
    m.stone.tube([[0, 4.7, 0, 0.42], [0, 4.85, 0, 0.5], [0, 5, 0, 0.5]], 12, 0.7, { cap: false });
    m.stone.box(-0.66, 5, -0.66, 0.66, 5.32, 0.66, 0.74, { bottom: true });
  });
}

// ------------------------------------------------------------ light and paint
// Every light there is: [x, z, colour, how far it reaches across the floor, how
// strong, what sort of lamp, how high].
const WARM = [1, 0.72, 0.38];
const PALE = [0.95, 0.92, 0.8];
const AMBER = [1, 0.52, 0.16];
const PINK = [1, 0.26, 0.3];
const GREEN = [0.16, 0.9, 0.5];
const DAY = [1, 0.95, 0.78];
const LIGHTS = [
  // Daylight down the shafts, and in at the breach and the outfall.
  [0, -39, DAY, 8, 0.22], [-45, -39, DAY, 7, 0.2], [45, -39, DAY, 7, 0.2], [-49, 0, DAY, 9, 0.35], [-45, 39, DAY, 7, 0.2], [0, 33.4, DAY, 7, 0.22], [51, 35, DAY, 11, 0.25],
  // And down through the lantern, onto the island.
  [0, 0, DAY, 8, 0.5],
  // The Main Line.
  ...[-29, -17, 17, 29].map((x) => [x, -39, PALE, 8.5, 0.3, 'strip', 6.7]),
  // The Tile Walk.
  [0, -25, PALE, 9.5, 0.5, 'globes', 2.9],
  // The hall.
  ...[[0, -14.2], [0, 14.2], [-14.2, 0], [14.2, 0]].map(([x, z]) => [x, z, WARM, 7.5, 0.4, 'lantern', 5.4]),
  [-19, 12.6, WARM, 6, 0.4, 'pendant', 3.9], [21, -10.4, WARM, 6, 0.4],
  // The canal.
  ...[-30, -18.5, 18.5, 30].map((x) => [x, 41.6, WARM, 6.5, 0.32, 'pendant', 5.2]),
  // Pump Street.
  ...[-23.5, -18.5, -13.5].map((z) => [48.6, z, AMBER, 6, 0.4, 'work', 3.5]),
  [40, 0, WARM, 7, 0.3, 'pendant', 5.2], [42, 17, AMBER, 9, 0.45, 'pendant', 5.2], [30, 0, AMBER, 6, 0.3, 'pendant', 4.4],
  // The den.
  [24.8, 25, WARM, 6, 0.45, 'pendant', 2.9], [16.4, 25, PINK, 7, 0.4, 'heat', 2.9],
  // The Roots.
  [-41, 17, WARM, 6, 0.2, 'hurricane', 3.4], [-41, -22, WARM, 6, 0.2, 'hurricane', 3.4], [-30, -2, WARM, 6, 0.25, 'hurricane', 3.2],
];

export function paint({
  g, X, L, line, text, disc, shape,
}) {
  // Dark, but for the pools of light.
  const night = document.createElement('canvas');
  night.width = 512;
  night.height = 512;
  const n = night.getContext('2d');
  const k = 512 / 150;
  n.fillStyle = 'rgba(13,12,14,0.66)';
  n.fillRect(0, 0, 512, 512);
  n.globalCompositeOperation = 'destination-out';
  LIGHTS.forEach(([x, z, , r]) => {
    const [cx, cz] = [(x + 75) * k, (z + 75) * k];
    const lit = n.createRadialGradient(cx, cz, 0, cx, cz, r * k);
    lit.addColorStop(0, 'rgba(0,0,0,0.8)');
    lit.addColorStop(0.55, 'rgba(0,0,0,0.5)');
    lit.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = lit;
    n.fillRect(cx - r * k, cz - r * k, r * 2 * k, r * 2 * k);
  });
  g.drawImage(night, 0, 0, L(150), L(150));

  // The blue line goes to Lake Alice. The mustard one goes round and round.
  const blue = 'rgba(74,112,140,0.9)';
  const mustard = 'rgba(190,146,62,0.85)';
  const bone = 'rgba(222,210,184,0.85)';
  line([[0, -34.6], [0, 31.4]], 0.34, blue);
  [[-39, [[-34, -39], [34, -39]]], [38.6, [[38.8, -30], [38.8, 30]]], [33.4, [[34, 33.4], [3, 33.4]]], [33.5, [[-3, 33.4], [-34, 33.4]]], [-40, [[-39.6, 31], [-39.6, 8]]], [-41, [[-39.6, -8], [-39.6, -30]]]].forEach(([, pts]) => line(pts, 0.16, mustard));
  // An arrow on the floor, pointing along `yaw`.
  const arrow = (x, z, yaw, size, color) => {
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const at = (a, b) => [x + s * b * size + c * a * size, z + c * b * size - s * a * size];
    shape([at(0, 1), at(0.7, 0.1), at(0.24, 0.1), at(0.24, -1), at(-0.24, -1), at(-0.24, 0.1), at(-0.7, 0.1)], color);
  };
  [-28, 22.4, 28.6].forEach((z) => arrow(0, z, 0, 0.9, blue));
  const [toN, toS, toE, toW] = [0, Math.PI, -Math.PI / 2, Math.PI / 2];
  const name = (words, x, z, yaw, size = 1.5) => text(words, x, z, size, yaw, bone, MARKER);
  name('THE CISTERN', 0, -22.2, toS, 1.3);
  name('THE ROOTS', -33.4, 0, toW);
  name('PUMP ST', 33.4, 0, toE);
  name('THE CANAL', 0, 26.4, toS);
  name('MAIN LINE', -12.4, -39, toW, 1.2);
  name('DEEP END', 12.4, -39, toE, 1.2);
  name('MAIN LINE', 0, -35.6, toN, 1.4);
  name('LOCALS ONLY', 17.2, 18.2, toS, 1.1);
  name('(YOU ARE FINE)', 17.2, 19.3, toS, 0.5);

  // Where to take off over a pool, and where you come down.
  const yellow = 'rgba(214,160,40,0.9)';
  [1, -1].forEach((k) => {
    const out = k > 0 ? Math.PI / 4 : (-Math.PI * 3) / 4;
    [3.2, 4.2].forEach((d) => arrow(d * k, d * k, out, 0.55, yellow));
    [8.3, 9.5, 10.7].forEach((d) => arrow(d * k, d * k, out + Math.PI, 0.8, yellow));
  });
  // The den's rug, which was somebody's grandmother's.
  const rug = (x0, z0, x1, z1) => {
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const diamond = (x, z, a, b, color) => shape([[x - a, z], [x, z - b], [x + a, z], [x, z + b]], color);
    [[0, 'rgb(150,132,100)'], [0.14, 'rgb(98,34,36)'], [0.5, 'rgb(34,44,58)'], [0.68, 'rgb(124,44,42)']].forEach(([in1, color]) => shape([[x0 + in1, z0 + in1], [x1 - in1, z0 + in1], [x1 - in1, z1 - in1], [x0 + in1, z1 - in1]], color));
    diamond(mx, mz, (x1 - x0) / 2 - 0.9, (z1 - z0) / 2 - 0.9, 'rgb(34,44,58)');
    diamond(mx, mz, (x1 - x0) / 2 - 1.4, (z1 - z0) / 2 - 1.3, 'rgb(176,140,84)');
    diamond(mx, mz, (x1 - x0) / 2 - 1.8, (z1 - z0) / 2 - 1.7, 'rgb(98,34,36)');
    for (let x = x0 + 0.32; x < x1 - 0.2; x += 0.44) [z0 + 0.32, z1 - 0.32].forEach((z) => diamond(x, z, 0.13, 0.1, 'rgb(176,140,84)'));
  };
  rug(14.4, 21.9, 19.4, 28.1);
  rug(17.6, -13, 21.4, -9);
  // Sand, as far up the outfall as the last big storm could carry it.
  const drift = (x, z, w, d, turn, color) => shape(Array.from({ length: 26 }, (_, i) => {
    const a = (i / 26) * Math.PI * 2;
    const r = 1 + 0.12 * Math.sin(a * 3 + turn) + 0.07 * Math.sin(a * 7 + turn * 2);
    return [x + Math.cos(a) * r * w, z + Math.sin(a) * r * d];
  }), color);
  drift(49.5, 36, 6.4, 5.2, 1, 'rgba(122,98,62,0.55)');
  drift(50.6, 35.4, 4.4, 3.5, 2, 'rgba(150,122,80,0.75)');
  drift(39.4, 45.6, 3.4, 1.9, 4, 'rgba(136,110,70,0.7)');
  // Pump Street, where somebody once cared.
  line([[48.7, -26.6], [48.7, -10.4]], 0.14, yellow);
  for (let z = -26; z < -11; z += 1.1) line([[48.75, z], [49.3, z + 0.55]], 0.14, yellow);
  name('KEEP CLEAR', 46.6, -8.6, toS, 0.7);
  name('NO BRAKES', 43, -6, toN, 1.1);
  name('NO BRAKES', 43, -31, toS, 1.1);

  // A compass on the island, for anyone who has gone round it twice.
  disc(0, 0, 4.4, 'rgba(38,34,34,0.4)');
  disc(0, 0, 4.1, 'rgba(214,202,176,0.32)');
  [0, 1, 2, 3].forEach((i) => {
    const yaw = (i * Math.PI) / 2;
    const at = (a, d) => [Math.sin(yaw) * d + Math.cos(yaw) * a, Math.cos(yaw) * d - Math.sin(yaw) * a];
    shape([at(0, 4), at(0.8, 0.8), at(0, 0)], i === 0 ? blue : 'rgba(168,84,92,0.9)');
    shape([at(0, 4), at(-0.8, 0.8), at(0, 0)], 'rgba(38,34,34,0.9)');
  });
  [['MAIN LINE', 0, -5.6, toN], ['ROOTS', -5.6, 0, toW], ['PUMP ST', 5.6, 0, toE], ['CANAL', 0, 5.6, toS]].forEach(([w, x, z, yaw]) => name(w, x, z, yaw, 0.8));
}

const glowTexture = () => {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,0.95)');
  r.addColorStop(0.3, 'rgba(255,255,255,0.42)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new CanvasTexture(c);
};

const WHOLE = [[0, 0], [1, 0], [1, 1], [0, 1]];

// Lamplight on the floor and the walls, all in one mesh. Hands back two
// brushes for more of it, and what to call when it is all there.
function drawLight(kit) {
  const light = new Batch();
  const floor = (x, z, r, tint, y = 0.03) => {
    light.at(x, y, z, 0);
    light.poly([[-r, 0, r], [r, 0, r], [r, 0, -r], [-r, 0, -r]], tint, WHOLE);
  };
  LIGHTS.forEach(([x, z, color, r, k]) => floor(x, z, r, dark(color, k * 0.55), octagon(x, z) < ISLAND ? DECK + 0.03 : 0.03));
  // The pools and the canal throw theirs on everything round them.
  [1, -1].forEach((k) => floor(7.4 * k, 7.4 * k, 7.6, dark(GREEN, 0.3)));
  CANAL.forEach(([a, b]) => {
    for (let x = a + 2; x < b; x += 3.8) floor(x, 38, 3.4, dark(GREEN, 0.12));
  });
  const wash = (x, y, z, yaw, r, tint) => {
    light.at(x, y, z, yaw);
    light.poly([[-r, -r, 0.07], [r, -r, 0.07], [r, r, 0.07], [-r, r, 0.07]], tint, WHOLE);
  };
  // Mist standing over the pools, lit through.
  const mist = (x, z, yaw, w, h, tint) => {
    light.at(x, 0, z, yaw);
    light.poly([[-w / 2, 0.1, 0], [w / 2, 0.1, 0], [w / 2, h, 0], [-w / 2, h, 0]], tint, [[0.1, 0.5], [0.9, 0.5], [0.9, 1], [0.1, 1]]);
    light.poly([[w / 2, 0.1, 0], [-w / 2, 0.1, 0], [-w / 2, h, 0], [w / 2, h, 0]], tint, [[0.1, 0.5], [0.9, 0.5], [0.9, 1], [0.1, 1]]);
  };
  [1, -1].forEach((k) => [7.9, 9, 10].forEach((d) => mist(d * k * Math.SQRT1_2, d * k * Math.SQRT1_2, Math.PI / 4, 9, 2.4, dark(GREEN, 0.16))));
  CANAL.forEach(([a, b]) => [37.4, 38.6].forEach((z) => mist((a + b) / 2, z, 0, b - a + 1, 1.7, dark(GREEN, 0.12))));
  const finish = () => {
    const mesh = light.mesh(new MeshBasicMaterial({
      map: kit.own(glowTexture()), vertexColors: true, transparent: true, blending: AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4,
    }));
    mesh.castShadow = false;
    kit.scene.add(mesh);
  };
  return { wash, floor, finish };
}

export function dress(kit, world) {
  drawLinings(kit.m);
  drawRoofs(kit);
  drawWater(kit);
  drawEdges(kit.m, world);
  const light = drawLight(kit);
  furnish(kit, world, LIGHTS.filter((l) => l[5]).map(([x, z, , , , kind, y]) => [x, z, kind, y]), light);
  light.finish();
  // Down through the lantern, and the thin gold piece that gets in over the high
  // ledge on Pump Street.
  const { m } = kit;
  place(m, 51.9, TALL - 0.03, 3.2, 0);
  m.glow.poly([[-0.35, 0, -0.5], [0.35, 0, -0.5], [0.35, 0, 0.5], [-0.35, 0, 0.5]], [2.8, 2.3, 1.4]);
  const days = [beam(kit.scene, 0, 0, DECK, 14.4, 5, 2.9, [0.15, 0.139, 0.105], [0.25, 1]), beam(kit.scene, 51.9, 3.2, 3.6, TALL, 1, 0.45, [0.42, 0.3, 0.1], [0.5, 1])];
  kit.tick((time) => days.forEach((day) => {
    day.material.uniforms.time.value = time;
  }));
}
