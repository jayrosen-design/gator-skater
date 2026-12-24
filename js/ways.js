// The doors between levels: manholes down to the sewers, holes in fences, and
// the pipe that lets out at Depot Park.
import {
  AdditiveBlending, CanvasTexture, CylinderGeometry, DoubleSide, Mesh, MeshLambertMaterial, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Vector2, Vector3,
} from '../vendor/three.module.min.js';
import { flat, place } from './buildings.js';
import { mulberry, signTexture } from './textures.js';

const HAND = "92px 'Permanent Marker', 'Marker Felt', Impact, sans-serif";
const HALF = Math.PI / 2;

// `at` is where each place sits on the world map, out of 1000 by 620.
export const PLACES = {
  possum: { name: 'Possum Creek', the: 'Possum Creek', at: [142, 138] },
  stadium: { name: 'The Swamp', the: 'the stadium', at: [408, 138] },
  campus: { name: 'Main Campus', the: 'the main campus', at: [628, 226] },
  norman: { name: 'Norman Hall', the: 'Norman Hall', at: [846, 176] },
  museum: { name: 'Florida Museum', the: 'the museum', at: [146, 372] },
  lake: { name: 'Lake Alice', the: 'Lake Alice', at: [388, 366] },
  sewers: { name: 'The Sewers', the: 'the sewers', at: [566, 498] },
  depot: { name: 'Depot Park', the: 'Depot Park', at: [850, 444] },
};

// `at` is [x, y, z, the way you face as you come out].
export const WAYS = {
  campus: [
    { to: 'sewers', kind: 'manhole', at: [-14, 0, 33.4, HALF] },
    { to: 'stadium', kind: 'fence', at: [-60.4, 0, -40.4, HALF] },
    { to: 'norman', kind: 'fence', at: [60.4, 0, 37.4, -HALF] },
    { to: 'lake', kind: 'fence', at: [-60.4, 0, 64, HALF] },
  ],
  stadium: [
    { to: 'sewers', kind: 'manhole', at: [5, 4, -60.6, 0] },
    { to: 'campus', kind: 'fence', at: [63.8, 4, 40, -HALF] },
    { to: 'possum', kind: 'fence', at: [-63.8, 4, -20, HALF] },
  ],
  norman: [
    { to: 'sewers', kind: 'manhole', at: [-31, 0, -45, 0] },
    { to: 'campus', kind: 'fence', at: [-61.8, 0, 25, HALF] },
    { to: 'depot', kind: 'fence', at: [59.8, 0, 40, -HALF] },
  ],
  lake: [
    { to: 'sewers', kind: 'manhole', at: [13, 0, -27.4, -HALF] },
    { to: 'campus', kind: 'fence', at: [61.8, 0, -50, -HALF] },
    { to: 'museum', kind: 'fence', at: [-61.8, 0, -50, HALF] },
  ],
  museum: [
    { to: 'sewers', kind: 'manhole', at: [-13, 0, -50, 0] },
    { to: 'lake', kind: 'fence', at: [61.8, 0, -30, -HALF] },
  ],
  sewers: [
    { to: 'campus', kind: 'shaft', at: [0, 0, -39, 0] },
    { to: 'stadium', kind: 'shaft', at: [-45, 0, -39, HALF] },
    { to: 'norman', kind: 'shaft', at: [45, 0, -39, -HALF] },
    { to: 'possum', kind: 'shaft', at: [-49, 0, 0, HALF] },
    { to: 'museum', kind: 'shaft', at: [-45, 0, 39, HALF] },
    { to: 'lake', kind: 'shaft', at: [0, 0, 33.4, Math.PI] },
    { to: 'depot', kind: 'pipe', at: [53.7, 0, 34, -HALF] },
  ],
  depot: [
    { to: 'sewers', kind: 'pipe', at: [-61.6, 0, 20, HALF] },
    { to: 'norman', kind: 'fence', at: [-61.8, 0, -20, HALF] },
    { to: 'sewers', kind: 'manhole', at: [16, 0, -37, 0] },
  ],
  possum: [
    { to: 'sewers', kind: 'manhole', at: [-38, 2.3, 2.4, 2.2] },
    { to: 'stadium', kind: 'fence', at: [49.4, 2.3, 30, -HALF] },
  ],
};

const REACH = {
  manhole: 2.6, fence: 3.8, shaft: 2.6, pipe: 4,
};
const SAY = {
  manhole: 'Drop into', fence: 'Through to', shaft: 'Climb up to', pipe: 'Out to',
};

export const wayLabel = (way) => `${SAY[way.kind]} ${PLACES[way.to].the}`;

// The door a skater at `p` could take, if any.
export const wayNear = (id, p) => WAYS[id].find(({ kind, at: [x, y, z] }) => Math.abs(p.y - y) < 1 && Math.hypot(p.x - x, p.z - z) < REACH[kind]);

// Where somebody who left `from` comes out in `to`.
export const arrival = (from, to) => {
  const { kind, at: [x, y, z, yaw] } = WAYS[to].find((w) => w.to === from);
  const out = kind === 'fence' || kind === 'pipe' ? 3 : 1.4;
  return [x + Math.sin(yaw) * out, y, z + Math.cos(yaw) * out, yaw];
};

// Boards and walls stop a skater like anything else.
export function plantWays(world) {
  WAYS[world.id].filter((w) => w.kind === 'fence' || w.kind === 'pipe').forEach(({ kind, at: [x, y, z, yaw] }) => {
    world.box(x, z, kind === 'pipe' ? 5 : 6.4, 0.3, y + 3, { look: 'none', yaw });
  });
}

// ----------------------------------------------------------------- drawing
const canvas = (w, h, paint) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  paint(c.getContext('2d'));
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
};

// A hole in the shape of something that did not stop for the fence.
const splat = () => canvas(512, 512, (g) => {
  const rand = mulberry(12);
  const rough = (points) => points.map(([x, y]) => [x + (rand() - 0.5) * 9, y + (rand() - 0.5) * 9]);
  const outline = rough([
    [236, 18], [272, 16], [286, 40], [290, 96], [312, 124], [314, 158], [352, 172], [402, 150], [412, 122], [430, 132], [446, 118], [452, 140], [474, 142], [456, 164], [420, 190], [352, 224],
    [348, 300], [398, 330], [420, 372], [446, 376], [438, 394], [454, 410], [428, 412], [418, 432], [400, 412], [386, 376], [330, 358], [308, 398], [300, 450], [324, 486], [306, 498], [270, 470], [248, 400],
    [184, 358], [128, 376], [114, 412], [96, 432], [88, 412], [60, 410], [76, 394], [68, 376], [94, 372], [116, 330], [166, 300], [162, 224], [94, 190], [58, 164], [40, 142], [62, 140], [68, 118], [84, 132], [102, 122], [112, 150], [162, 172], [200, 158], [202, 124], [222, 96], [224, 40],
  ]);
  const trace = (grow) => {
    g.beginPath();
    outline.forEach(([x, y], i) => {
      const dx = x - 256;
      const dy = y - 256;
      const k = 1 + (grow * (0.5 + rand())) / Math.hypot(dx, dy);
      g[i ? 'lineTo' : 'moveTo'](256 + dx * k, 256 + dy * k);
    });
    g.closePath();
  };
  g.fillStyle = '#d3b27c'; // fresh splinters round the edge
  trace(9);
  g.fill();
  const deep = g.createLinearGradient(0, 0, 0, 512);
  deep.addColorStop(0, '#0d0b0b');
  deep.addColorStop(1, '#3b3a26');
  g.fillStyle = deep;
  trace(0);
  g.fill();
});

// A shaft of light: soft at the edges, and `ends` says how bright it is at the
// bottom and at the top.
export function beam(scene, x, z, from, to, low, high, tint, ends) {
  const h = to - from;
  const mesh = new Mesh(new CylinderGeometry(high, low, h, 28, 1, true), new ShaderMaterial({
    blending: AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { tint: { value: new Vector3(...tint) }, ends: { value: new Vector2(...ends) }, time: { value: 0 } },
    vertexShader: `varying vec3 n;
      varying vec3 toEye;
      varying vec2 at;
      void main() {
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        n = normalMatrix * normal;
        toEye = -eye.xyz;
        at = uv;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `uniform vec3 tint;
      uniform vec2 ends;
      uniform float time;
      varying vec3 n;
      varying vec3 toEye;
      varying vec2 at;
      void main() {
        float facing = abs(dot(normalize(n.xz), normalize(toEye.xz)));
        // Dust turning slowly in the light.
        float dust = 0.82 + 0.18 * sin(at.x * 37.7 + time * 0.5 + sin(at.y * 5.0 + time * 0.3) * 1.6);
        gl_FragColor = vec4(tint * pow(facing, 2.6) * mix(ends.x, ends.y, at.y) * dust, 1.0);
      }`,
  }));
  mesh.position.set(x, from + h / 2, z);
  scene.add(mesh);
  return mesh;
}

const ring = (b, r, y, thick, tint) => {
  const path = [];
  for (let i = 0; i <= 28; i += 1) path.push([Math.cos((i / 28) * 6.2832) * r, y, Math.sin((i / 28) * 6.2832) * r, thick]);
  b.tube(path, 7, tint, { cap: false });
};
const disc = (b, r, y, tint, cx = 0) => {
  const rim = [];
  for (let i = 0; i < 28; i += 1) rim.push([cx + Math.cos((i / 28) * 6.2832) * r, y, -Math.sin((i / 28) * 6.2832) * r]);
  b.poly(rim, tint);
};

// Words sprayed flat on the ground, read by anyone facing away from `yaw`.
function floorWords(kit, words, x, y, z, yaw, w, ink) {
  const texture = kit.own(signTexture(words, { ink, font: HAND }));
  const mesh = new Mesh(new PlaneGeometry(w, w / texture.userData.aspect), new MeshLambertMaterial({
    map: texture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
  }));
  mesh.rotation.set(-HALF, yaw, 0, 'YXZ');
  mesh.position.set(x, y + 0.02, z);
  kit.scene.add(mesh);
}

const DRAW = {
  manhole(kit, [x, y, z, yaw]) {
    const { m } = kit;
    place(m, x, y, z, yaw);
    disc(m.glow, 0.84, 0.024, [0.012, 0.02, 0.012]);
    disc(m.glow, 0.5, 0.027, [0.05, 0.1, 0.035]);
    ring(m.dark, 0.88, 0.02, 0.06, 2.2);
    ring(m.steel, 0.8, 0.02, 0.025, 0.5);
    // The lid, pushed off to one side and leaning on its rim.
    const lid = 1.45;
    const lift = (px) => 0.05 + (0.09 * (lid + 0.78 - px)) / 1.56;
    const rim = [];
    for (let i = 0; i < 28; i += 1) {
      const px = lid + Math.cos((i / 28) * 6.2832) * 0.78;
      rim.push([px, lift(px), -Math.sin((i / 28) * 6.2832) * 0.78]);
    }
    m.dark.poly(rim, 2.4);
    rim.forEach((p, i) => {
      const q = rim[(i + 1) % rim.length];
      m.dark.poly([[p[0], 0, p[2]], [q[0], 0, q[2]], q, p], 1.4);
    });
    for (let i = -2; i <= 2; i += 1) {
      const half = Math.sqrt(0.62 ** 2 - (i * 0.24) ** 2);
      m.steel.bar([lid + i * 0.24, lift(lid + i * 0.24) + 0.012, -half], [lid + i * 0.24, lift(lid + i * 0.24) + 0.012, half], 0.07, 0.02, 0.42);
    }
    const glow = beam(kit.scene, x, z, y, y + 3.4, 0.7, 1.5, [0.3, 0.5, 0.16], [1, 0]);
    kit.tick((time) => {
      glow.material.uniforms.time.value = time;
      glow.material.uniforms.ends.value.x = 0.8 + Math.sin(time * 2.6) * 0.2;
    });
    floorWords(kit, 'way down', x + Math.sin(yaw) * 1.7, y, z + Math.cos(yaw) * 1.7, yaw, 2.5, '#dfa9b2');
  },

  fence(kit, [x, y, z, yaw], way) {
    const { m } = kit;
    place(m, x, y, z, yaw);
    for (let i = 0; i < 5; i += 1) {
      const a = -3.2 + i * 1.28;
      const top = 2.95 + ((i * 7) % 3) * 0.07;
      m.wood.box(a + 0.015, 0.04, -0.03, a + 1.265, top, 0.03, 0.82 + ((i * 3) % 4) * 0.08, { bottom: true });
    }
    [-3.2, -1.05, 1.05, 3.2].forEach((px) => m.wood.box(px - 0.06, 0, -0.17, px + 0.06, 3.05, -0.03, 0.6));
    kit.panel(splat(), 0, 1.36, 0.045, 2.75, 2.75, { transparent: true });
    m.wood.box(-1.9, 3, 0, 1.9, 3.62, 0.06, 1, { bottom: true });
    kit.sign(PLACES[way.to].name, 0, 3.31, 0.075, 3.5, 0.5, '#2a1c14', { font: HAND });
  },

  shaft(kit, [x, y, z, yaw], way) {
    const { m, world } = kit;
    const { ceil } = world.roomAt(x, z);
    place(m, x, 0, z, yaw);
    ring(m.dark, 0.95, ceil - 0.05, 0.12, 1.6);
    const sky = [];
    for (let i = 0; i < 24; i += 1) sky.push([Math.cos((i / 24) * 6.2832) * 0.9, ceil - 0.02, Math.sin((i / 24) * 6.2832) * 0.9]);
    m.glow.poly(sky, [2.6, 2.4, 1.9]);
    [-0.24, 0.24].forEach((k) => m.steel.bar([k, y + 2.3, -0.62], [k, ceil, -0.62], 0.06, 0.06, 0.6));
    for (let h = y + 2.45; h < ceil; h += 0.42) m.steel.bar([-0.24, h, -0.62], [0.24, h, -0.62], 0.045, 0.045, 0.7);
    const light = beam(kit.scene, x, z, y, ceil, 1.7, 0.85, [0.3, 0.27, 0.19], [0.35, 1]);
    kit.tick((time) => {
      light.material.uniforms.time.value = time;
    });
    disc(m.glow, 1.5, y + 0.02, [0.2, 0.18, 0.125]);
    place(m, x, y, z, yaw);
    m.wood.box(-1.5, 2.55, -0.55, 1.5, 3.2, -0.48, 0.9, { bottom: true });
    kit.sign(`↑ ${PLACES[way.to].name}`, 0, 2.87, -0.46, 2.8, 0.46, '#2a1c14', { font: HAND, lit: false });
  },

  // The big outfall: daylight at one end of it, dark at the other.
  pipe(kit, [x, y, z, yaw], way) {
    const { m, world } = kit;
    const below = world.id === 'sewers';
    place(m, x, y, z, yaw);
    if (!below) m.concrete.box(-3.4, 0, -1.6, 3.4, 4.3, 0, 0.8);
    const mouth = (b, r, d, tint) => {
      const rim = [];
      for (let i = 0; i < 28; i += 1) rim.push([Math.cos((i / 28) * 6.2832) * r, 1.75 + Math.sin((i / 28) * 6.2832) * r, d]);
      b.poly(rim, tint);
    };
    mouth(m.glow, 1.72, 0.04, below ? [1.5, 1.45, 1.2] : [0.012, 0.016, 0.012]);
    mouth(m.glow, 1.1, 0.05, below ? [2.6, 2.5, 2.1] : [0.03, 0.05, 0.025]);
    const lip = [];
    for (let i = 0; i <= 28; i += 1) lip.push([Math.cos((i / 28) * 6.2832) * 1.85, 1.75 + Math.sin((i / 28) * 6.2832) * 1.85, 0.05, 0.2]);
    m.concrete.tube(lip, 8, 0.62, { cap: false });
    // Bars, bent aside by somebody in a hurry.
    [-1.2, -0.7, 0.7, 1.2].forEach((k) => {
      const h = Math.sqrt(1.75 ** 2 - k * k);
      m.dark.tube([[k, 1.75 - h, 0.12, 0.045], [k * 1.22, 1.5, 0.2, 0.045], [k, 1.75 + h, 0.12, 0.045]], 6, 1.4);
    });
    flat(m.glow, -0.5, 0.02, 0.5, 0.1, 0.3, below ? [0.4, 0.4, 0.3] : [0.05, 0.08, 0.05]);
    m.wood.box(-1.7, 3.85, 0, 1.7, 4.45, 0.08, 1, { bottom: true });
    kit.sign(PLACES[way.to].name, 0, 4.15, 0.1, 3.1, 0.46, '#2a1c14', { font: HAND, lit: !below });
  },
};

export function drawWays(kit) {
  WAYS[kit.world.id].forEach((way) => DRAW[way.kind](kit, way.at, way));
}
