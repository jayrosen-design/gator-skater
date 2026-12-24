// Skateboards: the gator's own, worn and scratched, with wheels that roll, and
// a plain one for everybody else.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, Color, Mesh, MeshStandardMaterial, SRGBColorSpace,
} from '../vendor/three.module.min.js';
import { mulberry } from './textures.js';

const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
export const DECK = 0.135; // deck height above the wheels' contact point
export const WHEEL = 0.038;
const HALF = 0.5;
const THICK = 0.0125;
const AXLE = -0.052;
const METAL = [0.33, 0.34, 0.36];
const GUM = [0.6, 0.27, 0.1];
const URETHANE = [0.72, 0.66, 0.52];

// The outline is blunt at the nose and shaved down by years of tail stops.
const width = (z, worn) => {
  const over = Math.max(0, (Math.abs(z) - 0.35) / 0.15);
  const chip = worn ? 0.004 * Math.max(0, Math.sin(z * 210) + Math.sin(z * 77 + 1) - 0.9) * Math.min(1, over * 3) : 0;
  return 0.14 * Math.sqrt(Math.max(0, 1 - over ** 2.2)) - chip;
};
const height = (x, z) => DECK - 0.1025 + Math.max(0, (Math.abs(z) - 0.33) / 0.17) ** 1.5 * 0.058 + 0.4 * x * x;

// Vertices that know how shiny they are and which axle, if any, they turn on.
class Shape {
  constructor() {
    this.position = [];
    this.uv = [];
    this.color = [];
    this.finish = [];
    this.hub = [];
    this.index = [];
    this.rough = 0.5;
    this.metal = 0;
    this.wheel = null;
  }

  // Grid over at(u, v), seen from the side where u crossed with v points.
  sheet(rows, cols, at, color, uv = () => [0.99, 0.995]) {
    const base = this.position.length / 3;
    for (let r = 0; r <= rows; r += 1) {
      for (let c = 0; c <= cols; c += 1) {
        const [u, v] = [r / rows, c / cols];
        this.position.push(...at(u, v));
        this.color.push(...(typeof color === 'function' ? color(u, v) : color));
        this.uv.push(...uv(u, v));
        this.finish.push(this.rough, this.metal);
        this.hub.push(...(this.wheel || [0, 0, 0]));
      }
    }
    const w = cols + 1;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const a = base + r * w + c;
        this.index.push(a, a + w, a + 1, a + 1, a + w, a + w + 1);
      }
    }
  }

  // Turned on a lathe along x: [x, radius] pairs.
  lathe(profile, y, z, sides, color) {
    this.sheet(profile.length - 1, sides, (u, v) => {
      const [x, r] = profile[Math.round(u * (profile.length - 1))];
      return [x, y + Math.cos(v * TAU) * r, z - Math.sin(v * TAU) * r];
    }, color);
  }

  block(x0, y0, z0, x1, y1, z1, color, tuck = 0) {
    // Four walls and a floor and ceiling; `tuck` draws the foot in.
    const ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    const [cx, cz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    const at = ([x, z], up) => (up ? [x, y1, z] : [x + (cx - x) * tuck, y0, z + (cz - z) * tuck]);
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % 4];
      this.sheet(1, 1, (u, v) => at(v ? q : p, u), color);
    });
    this.sheet(1, 1, (u, v) => at(ring[[[0, 1], [3, 2]][v][u]], 0), color);
    this.sheet(1, 1, (u, v) => at(ring[[[0, 3], [1, 2]][v][u]], 1), color);
  }

  geometry(full) {
    const g = new BufferGeometry();
    const set = (name, list, n) => g.setAttribute(name, new BufferAttribute(new Float32Array(list), n));
    set('position', this.position, 3);
    set('color', this.color, 3);
    if (full) {
      set('uv', this.uv, 2);
      set('finish', this.finish, 2);
      set('hub', this.hub, 3);
    }
    g.setIndex(this.index);
    g.computeVertexNormals();
    return g;
  }
}

const PLY = [[0.62, 0.42, 0.24], [0.5, 0.17, 0.2], [0.66, 0.46, 0.27], [0.58, 0.39, 0.22], [0.2, 0.3, 0.3], [0.62, 0.42, 0.24]];

function shape(fine, tones) {
  const s = new Shape();
  const [rows, cols] = fine ? [32, 6] : [14, 3];
  // Rows crowd together where the ends curve.
  const zAt = (u) => HALF * Math.sin((u - 0.5) * Math.PI) * (fine ? 0.999 : 0.99);
  const deck = (y, side, color, half) => s.sheet(rows, cols, (u, v) => {
    const z = zAt(u);
    const x = side * (v * 2 - 1) * width(z, fine);
    return [x, height(x, z) + y, z];
  }, color, (u, v) => {
    const z = zAt(u);
    return [half + 0.25 + side * (v * 2 - 1) * width(z, fine) * 0.86, 0.5 + z * 0.93];
  });
  s.rough = 0.94;
  deck(THICK, 1, tones.top, 0);
  s.rough = 0.42;
  deck(0, -1, tones.under, 0.5);
  // The edge shows the layers it is pressed from.
  s.rough = 0.7;
  const plies = fine ? PLY.length : 1;
  [1, -1].forEach((k) => {
    for (let i = 0; i < plies; i += 1) {
      s.sheet(rows, 1, (u, v) => {
        const z = zAt(u);
        const x = k * width(z, fine);
        return [x, height(x, z) + ((i + (k > 0 ? 1 - v : v)) / plies) * THICK, z];
      }, (u) => PLY[i].map((c) => c * (0.72 + 0.3 * Math.sin(u * 57 + i))));
    }
  });
  const rand = mulberry(4);
  [0.31, -0.31].forEach((z) => {
    const way = Math.sign(z);
    s.metal = 0;
    s.rough = 0.8;
    s.block(-0.042, 0.018, z - 0.062, 0.042, 0.036, z + 0.062, [0.03, 0.03, 0.033]); // riser
    s.metal = 0.75;
    s.rough = 0.42;
    s.block(-0.04, 0.006, z - 0.058, 0.04, 0.02, z + 0.058, METAL, 0.12);
    if (!fine) s.block(-0.06, AXLE - 0.012, z - 0.02, 0.06, 0.008, z + 0.02, METAL, 0.2);
    else {
      // Hanger: thick over the kingpin, thin at the axle.
      s.sheet(10, 10, (u, v) => {
        const x = lerp(-0.092, 0.092, u);
        const t = 1 - Math.abs(x) / 0.092;
        const [ry, rz] = [0.0125 + 0.016 * t ** 1.6, 0.0125 + 0.012 * t];
        return [x, AXLE + 0.012 * t + Math.cos(v * TAU) * ry, z - Math.sin(v * TAU) * rz];
      }, (u) => METAL.map((c) => c * (0.8 + 0.3 * Math.sin(u * 40) ** 2)));
      // Kingpin through two gum bushings, leaning towards the middle.
      s.metal = 0;
      s.rough = 0.5;
      [[0.002, 0.022, GUM], [-0.028, 0.018, GUM], [-0.013, 0.024, METAL]].forEach(([y, r, tone]) => s.sheet(3, 10, (u, v) => {
        const up = y + (u - 0.5) * 0.014;
        const bulge = r * (0.86 + 0.16 * Math.sin(u * Math.PI));
        return [Math.cos(v * TAU) * bulge, up, z - way * (0.012 - up * 0.45) + Math.sin(v * TAU) * bulge];
      }, tone));
      s.metal = 0.9;
      s.rough = 0.3;
      // Four bolts a truck, their heads showing through the grip.
      [[-0.026, -0.04], [0.026, -0.04], [-0.026, 0.04], [0.026, 0.04]].forEach(([x, dz]) => {
        const y = height(x, z + dz) + THICK + 0.0012;
        s.sheet(1, 6, (u, v) => [x + Math.cos(v * TAU) * 0.0055 * (1 - u), y, z + dz + Math.sin(v * TAU) * 0.0055 * (1 - u)], [0.4, 0.4, 0.4]);
      });
    }
    s.metal = 0.9;
    s.rough = 0.35;
    s.lathe([[-0.144, 0], [-0.144, 0.0065], [0.144, 0.0065], [0.144, 0]], AXLE, z, fine ? 7 : 4, METAL);
    [1, -1].forEach((k) => {
      const turn = rand() * TAU;
      s.wheel = [AXLE, z, 1];
      s.metal = 0;
      s.rough = 0.46;
      const cut = (list) => (k > 0 ? list : list.reverse()).map(([x, r]) => [k * x, r]);
      const sides = fine ? 18 : 9;
      const dirt = (u, v) => URETHANE.map((c) => c * (0.78 + 0.2 * Math.sin(v * 31 + u * 5) * Math.sin(v * 17)));
      s.lathe(cut(fine ? [[0.095, 0.017], [0.095, 0.029], [0.099, 0.0355], [0.105, WHEEL], [0.128, WHEEL], [0.134, 0.0355], [0.138, 0.029], [0.136, 0.02]] : [[0.095, 0.004], [0.095, 0.034], [0.1, WHEEL], [0.133, WHEEL], [0.138, 0.033], [0.137, 0.004]]), AXLE, z, sides, dirt);
      if (fine) {
        // A core with spokes, and a painted ring that has half rubbed off.
        s.lathe(cut([[0.1365, 0.0201], [0.1385, 0.0195], [0.134, 0.0085]]), AXLE, z, sides, (u, v) => (Math.sin(v * TAU * 5 + turn) > 0 ? [0.5, 0.16, 0.2] : [0.16, 0.05, 0.07]));
        s.lathe(cut([[0.1385, 0.0295], [0.1392, 0.025]]), AXLE, z, sides, (u, v) => (Math.sin(v * TAU * 3 + turn) > -0.2 ? [0.42, 0.13, 0.17] : URETHANE));
        s.metal = 0.85;
        s.rough = 0.3;
        s.lathe(cut([[0.134, 0.0088], [0.1355, 0.0085], [0.1445, 0.007], [0.1445, 0]]), AXLE, z, 6, [0.42, 0.42, 0.44]);
      }
      s.wheel = null;
    });
  });
  return s;
}

// The bottoms of the boards in the parts bin: a colour, and what is painted over
// it. `g` is the stretch between the ends, 124 across and 276 from nose to tail.
const PAINTS = {
  pink: ['#b14a5f'],
  moss: ['#6d7a45'],
  mustard: ['#c08f36'],
  denim: ['#46647c'],
  flames: ['#26211f', (g) => ['#a8402c', '#cf7a2e', '#e3b860'].forEach((tone, i) => {
    g.fillStyle = tone;
    g.beginPath();
    g.moveTo(0, 0);
    [[14, 210], [44, 262], [74, 190], [106, 236]].forEach(([x, tall]) => {
      const tip = tall * (1 - i * 0.27);
      g.quadraticCurveTo(x - 17, tip * 0.6, x + (tall % 4 ? 6 : -4), tip);
      g.quadraticCurveTo(x + 12, tip * 0.5, x + 15, 74 - i * 22);
    });
    g.lineTo(124, 0);
    g.fill();
  })],
  checks: ['#ddd0b2', (g) => {
    g.fillStyle = '#201c1b';
    for (let y = 0; y < 14; y += 1) for (let x = y % 2; x < 7; x += 2) g.fillRect(x * 20.7 - 10, y * 20.7, 20.7, 20.7);
  }],
  stripes: ['#cdbb94', (g) => ['#7a4a30', '#a85d35', '#c98a3f', '#8d9a62'].forEach((tone, i) => {
    g.strokeStyle = tone;
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(14 + i * 13, -10);
    g.bezierCurveTo(14 + i * 13, 120, 70 + i * 13, 140, 70 + i * 13, 290);
    g.stroke();
  })],
  splat: ['#d8cdb4', (g, rand) => ['#b14a5f', '#4f7f7c', '#c08f36', '#26211f'].forEach((tone) => {
    g.fillStyle = tone;
    for (let i = 0; i < 26; i += 1) {
      const [x, y, r] = [rand() * 124, rand() * 276, 1.5 + rand() ** 4 * 24];
      g.beginPath();
      g.ellipse(x, y, r, r * (0.7 + rand() * 0.5), rand() * 3, 0, TAU);
      g.fill();
      if (r > 9) g.fillRect(x - 2, y, 4, r * (1.4 + rand() * 1.6)); // it ran
    }
  })],
  wood: ['#a9794b', (g, rand) => {
    for (let i = 0; i < 40; i += 1) {
      g.strokeStyle = `rgba(${rand() > 0.5 ? '92,58,30' : '206,160,108'},${0.2 + rand() * 0.3})`;
      g.lineWidth = 0.6 + rand() * 1.6;
      const x = rand() * 124;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + 9 * rand(), 90, x - 10 * rand(), 180, x + 4, 276);
      g.stroke();
    }
  }],
};
const paintOf = (paint) => PAINTS[paint] || [paint];

const art = (paint, word) => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [512, 1024];
  const g = canvas.getContext('2d');
  const rand = mulberry(12);
  const scratch = (x, y, w, h, n, tone, long, lean) => {
    g.strokeStyle = tone;
    for (let i = 0; i < n; i += 1) {
      const [px, py, l] = [x + rand() * w, y + rand() * h, long * (0.3 + rand())];
      g.lineWidth = 0.6 + rand() * 1.4;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(px + Math.cos(lean) * l + (rand() - 0.5) * 6, py + Math.sin(lean) * l + (rand() - 0.5) * 6);
      g.stroke();
    }
  };
  // Left half, seen from above: grip tape, rubbed grey where a belly lies.
  g.fillStyle = '#211f1d';
  g.fillRect(0, 0, 256, 1024);
  const rub = (x, y, r, tone) => {
    const shade = g.createRadialGradient(x, y, 0, x, y, r);
    shade.addColorStop(0, tone);
    shade.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, 256, 1024);
  };
  [[128, 480, 210], [110, 620, 170], [150, 330, 150], [60, 860, 90], [190, 130, 80]].forEach(([x, y, r]) => rub(x, y, r, 'rgba(120,108,88,.34)'));
  for (let i = 0; i < 15000; i += 1) {
    const v = rand();
    g.fillStyle = v > 0.93 ? 'rgba(225,215,195,.5)' : `rgba(${v > 0.5 ? '90,84,74' : '4,4,5'},.4)`;
    g.fillRect(rand() * 256, rand() * 1024, 1.3, 1.3);
  }
  scratch(20, 260, 200, 500, 26, 'rgba(150,138,114,.3)', 40, 1.4);
  [[58, 700], [172, 300]].forEach(([x, y]) => [-9, 0, 9].forEach((d) => scratch(x + d, y, 1, 2, 2, 'rgba(176,150,112,.75)', 74, 1.72))); // claws
  // Right half, from below: old paint over checks, ground away by rails.
  g.save();
  g.translate(256, 0);
  for (let y = 0; y < 32; y += 1) {
    for (let x = 0; x < 8; x += 1) {
      g.fillStyle = (x + y) % 2 ? '#25201e' : '#d3c6a8';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const [tone, draw] = paintOf(paint);
  g.fillStyle = tone;
  g.fillRect(0, 214, 256, 596);
  if (draw) {
    g.save();
    g.beginPath();
    g.rect(0, 214, 256, 596);
    g.clip();
    g.translate(66, 214); // the edges of the sheet never reach the deck
    g.scale(1, 2.16); // and it is stretched along it
    draw(g, mulberry(6));
    g.restore();
  }
  g.fillStyle = 'rgba(230,218,192,.85)';
  g.fillRect(0, 214, 256, 7);
  g.fillRect(0, 803, 256, 7);
  g.save();
  g.translate(128, 512);
  g.rotate(-Math.PI / 2);
  const font = (size) => {
    g.font = `${size}px "Rubik Distressed", Impact, sans-serif`;
  };
  // As big as fits between the trucks. A long name gets smaller letters, a little
  // closer together.
  font(122);
  const size = Math.min(122, (122 * 480) / g.measureText(word).width / 0.86);
  font(size);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineWidth = (size * 18) / 122;
  g.lineJoin = 'round';
  g.strokeStyle = '#211d1c';
  g.strokeText(word, 0, (size * 8) / 122, 480);
  g.fillStyle = '#e6dac0';
  g.fillText(word, 0, (size * 8) / 122, 480);
  g.restore();
  // Down to bare maple across the middle, and at the tail.
  scratch(22, 380, 190, 260, 80, 'rgba(158,118,76,.62)', 58, 0.05);
  scratch(22, 450, 190, 120, 60, 'rgba(188,146,98,.7)', 66, -0.04);
  scratch(40, 6, 170, 60, 70, 'rgba(168,126,82,.8)', 34, 1.5);
  scratch(40, 950, 170, 66, 60, 'rgba(168,126,82,.8)', 30, 1.5);
  scratch(0, 200, 250, 640, 60, 'rgba(22,18,16,.4)', 40, 0.2);
  g.restore();
  g.fillStyle = '#fff'; // for everything that only has a colour of its own
  g.fillRect(500, 0, 12, 12);
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

// Painting is slow, so the last board done is kept for whoever wants the same again.
let done = {};
const painted = (paint, word) => {
  const key = `${paint} ${word}`;
  if (done.key !== key) {
    if (done.map) done.map.dispose();
    done = { key, map: art(paint, word) };
  }
  return done.map;
};

let whole = null; // the shape is the same for every board, whatever its paint
// `paint` is one of PAINTS, or any colour.
export function ownBoard(paint = 'pink', word = 'CHOMP') {
  if (!whole) whole = shape(true, { top: [1, 1, 1], under: [1, 1, 1] }).geometry(true);
  const roll = { value: 0 };
  const material = new MeshStandardMaterial({ vertexColors: true, map: painted(paint, word) });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { roll });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>
        attribute vec2 finish;
        attribute vec3 hub;
        uniform float roll;
        varying vec2 vFinish;
        vec3 rolled(vec3 v) { float s = sin(roll), c = cos(roll); return hub.z > 0.5 ? vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c) : v; }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = rolled(normal);')
      .replace('#include <begin_vertex>', `vec3 pin = hub.z > 0.5 ? vec3(0.0, hub.xy) : vec3(0.0);
        vec3 transformed = rolled(position - pin) + pin;
        vFinish = finish;`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFinish;')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vFinish.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vFinish.y;')
      // After dark, light off the floor shows the art on the way over (as in hide.js).
      .replace('#include <opaque_fragment>', `
        #ifdef USE_FOG
          float down = 0.5 - 0.5 * (vec4(normal, 0.0) * viewMatrix).y;
          outgoingLight += diffuseColor.rgb * vec3(0.5, 0.45, 0.36) * down * (1.0 - smoothstep(0.05, 0.2, dot(fogColor, vec3(0.21, 0.72, 0.07))));
        #endif
        #include <opaque_fragment>`);
  };
  const mesh = new Mesh(whole, material);
  mesh.frustumCulled = false;
  return { mesh, roll };
}

// A board for the crowd: one mesh, no graphic.
export function plainBoard(paint = 'pink') {
  const tone = new Color(paintOf(paint)[0]);
  const mesh = new Mesh(shape(false, { top: [0.045, 0.045, 0.05], under: [tone.r, tone.g, tone.b] }).geometry(false), new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }));
  mesh.frustumCulled = false;
  return mesh;
}
