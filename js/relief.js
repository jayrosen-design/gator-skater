// The finest layer of every surface: pits, grit, hairline scratches and smears,
// too small to paint, which tilt the light and break up its shine. One map
// serves them all, each at its own scale. Small machines go without.
import {
  DataTexture, LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, RGBAFormat,
} from '../vendor/three.module.min.js';
import { mulberry, noiseField } from './textures.js';

export const relief = { value: null };

// Red and green: which way the surface leans. Blue: how high it stands.
// Alpha: how dull it is.
export function carve(size) {
  const rand = mulberry(2027);
  const height = noiseField(size, 14, 6, 401);
  const smear = noiseField(size, 5, 5, 409);
  const at = (x, y) => ((y + size) % size) * size + ((x + size) % size);
  // Air bubbles and lost grains, most of them small.
  for (let n = 0; n < 900; n += 1) {
    const [cx, cy] = [Math.floor(rand() * size), Math.floor(rand() * size)];
    const r = size * (0.0025 + rand() ** 4 * 0.013);
    const deep = 0.12 + rand() * 0.2;
    const [wide, turn] = [0.6 + rand() * 0.4, rand() * 3.14];
    for (let y = -Math.ceil(r); y <= r; y += 1) {
      for (let x = -Math.ceil(r); x <= r; x += 1) {
        const [u, v] = [x * Math.cos(turn) + y * Math.sin(turn), (y * Math.cos(turn) - x * Math.sin(turn)) / wide];
        const d = Math.hypot(u, v) / r;
        if (d < 1) height[at(cx + x, cy + y)] -= deep * (1 - d * d);
      }
    }
  }
  for (let n = 0; n < 60; n += 1) {
    let [x, y, a] = [rand() * size, rand() * size, rand() * 6.283];
    const deep = 0.03 + rand() ** 2 * 0.1;
    for (let k = size * (0.05 + rand() * 0.3); k > 0; k -= 1) {
      const i = at(Math.floor(x), Math.floor(y));
      height[i] -= deep;
      smear[i] = Math.max(0, smear[i] - 0.2);
      x += Math.cos(a) + size;
      y += Math.sin(a) + size;
      a += (rand() - 0.5) * 0.02;
    }
  }
  const data = new Uint8Array(size * size * 4);
  const steep = size / 90;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = y * size + x;
      data[i * 4] = 128 + 127 * Math.tanh((height[at(x - 1, y)] - height[at(x + 1, y)]) * steep);
      data[i * 4 + 1] = 128 + 127 * Math.tanh((height[at(x, y - 1)] - height[at(x, y + 1)]) * steep);
      data[i * 4 + 2] = Math.max(0, Math.min(255, height[i] * 255));
      data[i * 4 + 3] = Math.max(0, Math.min(255, 128 + (smear[i] - 0.5) * 420));
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  Object.assign(tex, {
    wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true,
  });
  return tex;
}

// Tilts a normal by a slope given along the two directions of `lay`, which is
// where on its surface, in metres, each pixel lies.
export const LEAN = `
  vec3 leaned(vec3 n, vec2 lay, vec2 lean) {
    vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
    vec2 sx = dFdx(lay), sy = dFdy(lay);
    vec3 up = cross(py, n), side = cross(n, px);
    vec3 T = up * sx.x + side * sy.x, B = up * sx.y + side * sy.y;
    float most = max(dot(T, T), dot(B, B));
    return normalize(n + (T * lean.x + B * lean.y) * (most > 0.0 ? inversesqrt(most) : 0.0));
  }`;
