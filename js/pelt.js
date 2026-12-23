// Coats for the animals: fur, feathers, scales and plain leather. A small
// drawn texture gives each its grain; on bigger machines fur also stands up.
import {
  CanvasTexture, InstancedMesh, Matrix4, MeshStandardMaterial, RepeatWrapping,
} from '../vendor/three.module.min.js';
import { mulberry } from './textures.js';

// Which coat each animal wears, how many repeats a metre, and its shine.
const COATS = {
  heron: ['feather', 2.6, 0.72], crane: ['feather', 2.6, 0.75], spoonbill: ['feather', 2.8, 0.7], hawk: ['feather', 3.6, 0.72], owl: ['feather', 3.4, 0.8], crows: ['feather', 3.4, 0.36],
  raccoon: ['fur', 2.6, 0.9], squirrel: ['fur', 3, 0.9], bat: ['fur', 3.6, 0.8], rat: ['fur', 3.2, 0.85], otter: ['fur', 2.8, 0.42], possum: ['fur', 2.6, 0.92],
  turtle: ['scale', 5, 0.5], tortoise: ['scale', 4.6, 0.8], armadillo: ['scale', 7, 0.55], snake: ['scale', 8, 0.4], iguana: ['scale', 7, 0.6],
};
const SIZE = 256;
const LAYERS = 9;

// Height fields, drawn light on dark and wrapping at every edge.
const DRAW = {
  fur(g, rand) {
    for (let i = 0; i < 5200; i += 1) {
      const [x, y, l] = [rand() * SIZE, rand() * SIZE, 14 + rand() * 26];
      const v = Math.floor(60 + rand() * 195);
      g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
      g.lineWidth = 0.8 + rand() * 1.5;
      const lean = (rand() - 0.5) * 9;
      [0, -SIZE, SIZE].forEach((oy) => [0, -SIZE, SIZE].forEach((ox) => {
        if (x + ox < -12 || x + ox > SIZE + 12 || y + oy < -44 || y + oy > SIZE + 4) return;
        g.beginPath();
        g.moveTo(x + ox, y + oy);
        g.quadraticCurveTo(x + ox + lean * 0.2, y + oy + l * 0.6, x + ox + lean, y + oy + l);
        g.stroke();
      }));
    }
  },
  feather(g, rand) {
    // Rows of rounded vanes, laid like shingles, each with a shaft and barbs.
    const [w, h] = [SIZE / 6, SIZE / 8];
    for (let row = 8; row >= -2; row -= 1) {
      for (let k = -1; k < 7; k += 1) {
        const [x, y] = [(k + (Math.abs(row) % 2) / 2 + 0.5) * w, row * h];
        const seed = mulberry(((k + 6) % 6) * 31 + ((row + 8) % 8) * 7 + 3);
        const v = 135 + seed() * 60;
        const shade = g.createLinearGradient(0, y, 0, y + h * 2);
        shade.addColorStop(0, `rgb(${v * 0.35},${v * 0.35},${v * 0.35})`);
        shade.addColorStop(0.75, `rgb(${v},${v},${v})`);
        shade.addColorStop(1, `rgb(${v * 1.25},${v * 1.25},${v * 1.25})`);
        g.fillStyle = shade;
        g.beginPath();
        g.ellipse(x, y + h * 0.75, w * 0.56, h * 1.25, 0, 0, 7);
        g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.5)';
        g.lineWidth = 1.6;
        g.stroke();
        g.lineWidth = 0.8;
        g.strokeStyle = 'rgba(0,0,0,0.22)';
        for (let b = 0; b < 9; b += 1) {
          const by = y - h * 0.2 + b * h * 0.24;
          g.beginPath();
          g.moveTo(x - w * 0.5, by + h * 0.3);
          g.lineTo(x, by);
          g.lineTo(x + w * 0.5, by + h * 0.3);
          g.stroke();
        }
        g.strokeStyle = 'rgba(255,255,255,0.4)';
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + h * 1.9);
        g.stroke();
      }
    }
    for (let i = 0; i < 500; i += 1) {
      g.fillStyle = `rgba(0,0,0,${rand() * 0.12})`;
      g.fillRect(rand() * SIZE, rand() * SIZE, 1, 5);
    }
  },
  scale(g, rand) {
    // Cobbles: every pixel is as high as it is far from the joints.
    const n = 7;
    const cell = SIZE / n;
    const points = Array.from({ length: n * n }, (_, i) => [((i % n) + 0.2 + rand() * 0.6) * cell, (Math.floor(i / n) + 0.2 + rand() * 0.6) * cell, 0.8 + rand() * 0.2]);
    const all = points.flatMap(([x, y, v]) => [-1, 0, 1].flatMap((a) => [-1, 0, 1].map((b) => [x + a * SIZE, y + b * SIZE, v])));
    const image = g.createImageData(SIZE, SIZE);
    for (let i = 0; i < SIZE * SIZE; i += 1) {
      const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
      let [d0, d1, v] = [1e9, 1e9, 1];
      for (let k = 0; k < all.length; k += 1) {
        const p = all[k];
        const d = Math.hypot(p[0] - x, p[1] - y);
        if (d < d0) [d1, d0, v] = [d0, d, p[2]];
        else if (d < d1) d1 = d;
      }
      const c = Math.min(1, (d1 - d0) / 11) ** 0.6 * v * 210 + rand() * 18;
      image.data.set([c, c, c, 255], i * 4);
    }
    g.putImageData(image, 0, 0);
  },
};

const grains = {};
// Red and green hold the slope, blue the height.
function grain(kind) {
  if (grains[kind]) return grains[kind];
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#3a3a3a';
  g.fillRect(0, 0, SIZE, SIZE);
  DRAW[kind](g, mulberry(21));
  const image = g.getImageData(0, 0, SIZE, SIZE);
  const { data } = image;
  const h = Float32Array.from({ length: SIZE * SIZE }, (_, i) => data[i * 4]);
  const at = (x, y) => h[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
  for (let i = 0; i < SIZE * SIZE; i += 1) {
    const [x, y] = [i % SIZE, Math.floor(i / SIZE)];
    data[i * 4] = 128 + (at(x - 1, y) - at(x + 1, y)) * 0.6;
    data[i * 4 + 1] = 128 + (at(x, y - 1) - at(x, y + 1)) * 0.6;
    data[i * 4 + 2] = h[i];
  }
  g.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  grains[kind] = texture;
  return texture;
}

const LOOK = `
  vec3 coat = pow(abs(vCoatN), vec3(4.0));
  coat /= coat.x + coat.y + coat.z;
  vec3 at = vCoat * COAT;
  vec3 gx = texture2D(tCoat, at.zy * vec2(1.0, -1.0)).rgb;
  vec3 gy = texture2D(tCoat, at.xz * vec2(1.0, -1.0)).rgb;
  vec3 gz = texture2D(tCoat, at.xy * vec2(1.0, -1.0)).rgb;
  float pile = gx.b * coat.x + gy.b * coat.y + gz.b * coat.z;
`;

// A coat on a standard material. `shell` is for the layers of standing fur.
function dress(material, kind, repeat, shell) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tCoat: { value: grain(kind) } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float fuzz;\nvarying vec3 vCoat;\nvarying vec3 vCoatN;\nvarying float vFuzz;\nvarying float vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vCoat = position;
        vCoatN = normal;
        vFuzz = fuzz;
        vUp = 0.0;
        ${shell ? `vUp = (float(gl_InstanceID) + 1.0) / ${LAYERS}.0;
        transformed += (normal + vec3(0.0, -0.55, -0.25) * vUp) * fuzz * vUp;` : ''}`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n#define COAT ${repeat.toFixed(2)}\nuniform sampler2D tCoat;\nvarying vec3 vCoat;\nvarying vec3 vCoatN;\nvarying float vFuzz;\nvarying float vUp;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        ${LOOK}
        float worn1 = step(0.0004, vFuzz);
        ${shell ? `if (vFuzz < 0.002) discard;
        vec2 cell = abs(vCoatN.y) > 0.7 ? vCoat.xz : (abs(vCoatN.x) > abs(vCoatN.z) ? vCoat.zy : vCoat.xy);
        cell = floor(cell * 230.0);
        float hair = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        if (hair * (0.55 + pile * 0.75) < vUp * 0.86 + 0.06) discard;
        diffuseColor.rgb *= (0.62 + 0.62 * vUp) * (0.8 + 0.4 * hair);` : `diffuseColor.rgb *= mix(1.0, ${kind === 'scale' ? '0.42 + 0.86 * pile' : '0.52 + 0.84 * pile'}, worn1);`}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 slope = vec3(gy.r * coat.y + gz.r * coat.z, gx.g * coat.x + gz.g * coat.z, gx.r * coat.x + gy.g * coat.y) - 0.502 * vec3(coat.y + coat.z, coat.x + coat.z, coat.x + coat.y);
          normal = normalize(normal + (viewMatrix * vec4(slope * vec3(1.0, -1.0, -1.0), 0.0)).xyz * ${kind === 'scale' ? '1.5' : '1.1'} * worn1);
        }`)
      // Light creeping round the edge of anything soft.
      .replace('#include <opaque_fragment>', `
        float rim = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.0);
        outgoingLight += diffuseColor.rgb * rim * ${kind === 'scale' ? '0.25' : '0.85'} * worn1;
        #include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => `coat-${kind}-${repeat}-${shell}`;
  return material;
}

// Skin, then a function that adds standing fur to a mesh wearing it.
export function pelt(id, high) {
  const [kind, repeat, roughness] = COATS[id] || ['scale', 6, 0.7];
  const skin = dress(new MeshStandardMaterial({ vertexColors: true, roughness }), kind, repeat, false);
  if (kind !== 'fur' || !high) return { skin, grow() {} };
  const pile = dress(new MeshStandardMaterial({ vertexColors: true, roughness: Math.max(0.6, roughness) }), kind, repeat, true);
  return {
    skin,
    grow(mesh) {
      const fur = new InstancedMesh(mesh.geometry, pile, LAYERS);
      for (let i = 0; i < LAYERS; i += 1) fur.setMatrixAt(i, new Matrix4());
      fur.receiveShadow = true;
      fur.frustumCulled = false;
      mesh.add(fur);
    },
  };
}
