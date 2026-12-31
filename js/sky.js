// The sky: air that thickens towards the horizon, wisps of ice far up, and heaps
// of cloud with a real inside, lit by the level's own sun. It is painted once, in
// more light than a screen can show, and then lights and shines on everything.
import {
  BackSide, Color, Data3DTexture, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Mesh, MeshBasicMaterial, OrthographicCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGFormat, Scene, ShaderMaterial, SphereGeometry, Vector3, WebGLRenderTarget,
} from '../vendor/three.module.min.js';
import { mulberry } from './textures.js';

const LOW = 0.56 * Math.PI; // how far down from overhead it is painted, a little past the horizon
const STRIPS = 8; // drawn one at a time, so that no graphics card is ever held up for long
const CUBE = 48;

// A block of noise that repeats in every direction. Red: billows, round lumps
// swelled out of a drifting mist. Green: the finer lumps that eat at their edges.
let block = null;
export function billows() {
  if (block) return block;
  const size = CUBE;
  const rand = mulberry(77);
  const cells = (n) => {
    const seeds = Float32Array.from({ length: n * n * n * 3 }, rand);
    const out = new Float32Array(size ** 3);
    const reach = [-1, 0, 1];
    for (let z = 0, i = 0; z < size; z += 1) {
      for (let y = 0; y < size; y += 1) {
        for (let x = 0; x < size; x += 1, i += 1) {
          const [px, py, pz] = [(x * n) / size, (y * n) / size, (z * n) / size];
          const [cx, cy, cz] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
          let best = 9;
          for (let a = 0; a < 27; a += 1) {
            const [ox, oy, oz] = [cx + reach[a % 3], cy + reach[Math.floor(a / 3) % 3], cz + reach[Math.floor(a / 9)]];
            const k = ((((oz + n) % n) * n + ((oy + n) % n)) * n + ((ox + n) % n)) * 3;
            const [dx, dy, dz] = [ox + seeds[k] - px, oy + seeds[k + 1] - py, oz + seeds[k + 2] - pz];
            const d = dx * dx + dy * dy + dz * dz;
            if (d < best) best = d;
          }
          out[i] = 1 - Math.min(1, Math.sqrt(best));
        }
      }
    }
    return out;
  };
  const [big, mid, small] = [cells(3), cells(6), cells(12)];
  const data = new Uint8Array(size ** 3 * 2);
  for (let i = 0; i < big.length; i += 1) {
    data[i * 2] = 255 * (big[i] * 0.6 + mid[i] * 0.28 + small[i] * 0.12);
    data[i * 2 + 1] = 255 * (mid[i] * 0.45 + small[i] * 0.55);
  }
  block = new Data3DTexture(data, size, size, size);
  Object.assign(block, {
    format: RGFormat, minFilter: LinearFilter, magFilter: LinearFilter, wrapS: RepeatWrapping, wrapT: RepeatWrapping, wrapR: RepeatWrapping, unpackAlignment: 1, needsUpdate: true,
  });
  return block;
}

const SKY = `
  precision highp sampler3D;
  varying vec2 vUv;
  uniform sampler3D tBlock;
  uniform vec3 sun, low, high, glow, dark, lit;
  uniform float cover;
  const float BASE = 1.1, TOP = 3.6, ROUND = 260.0; // kilometres, on a small planet so that the far clouds sink
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float reach(float y, float h) { return -ROUND * y + sqrt(ROUND * ROUND * y * y + 2.0 * ROUND * h + h * h); }
  float over(vec3 p) { return p.y + dot(p.xz, p.xz) / (2.0 * ROUND); }
  // How much cloud there is at a point: fields of small heaps, and here and there
  // one that goes on climbing.
  float cloud(vec3 p, bool fine) {
    float h = (over(p) - BASE) / (TOP - BASE);
    if (h < 0.0 || h > 1.0) return 0.0;
    vec2 where = p.xz * 0.021 + 0.31;
    float field = texture(tBlock, vec3(where, 0.17)).r * 0.65 + texture(tBlock, vec3(where.yx * 2.7, 0.61)).r * 0.35;
    float some = smoothstep(0.3, 0.52, field + cover);
    float tall = mix(0.24, 1.0, smoothstep(0.4, 0.58, field + cover * 0.5));
    float body = smoothstep(0.0, 0.05, h) * smoothstep(tall, tall * 0.35, h);
    float shape = texture(tBlock, p * vec3(0.13, 0.16, 0.13)).r;
    float d = shape * body - (1.0 - some * 0.76);
    if (d <= 0.0 || !fine) return max(0.0, d);
    float crumbs = texture(tBlock, p * 0.49 + 0.3).g * 0.5 + texture(tBlock, p * 1.3).g * 0.3 + texture(tBlock, p * 3.1).g * 0.2;
    return max(0.0, d - (1.0 - crumbs) * 0.42 * (1.0 - smoothstep(0.08, 0.4, d)));
  }
  float bright(float c, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * c, 1.5); }
  void main() {
    float phi = vUv.x * 6.2831853, theta = (1.0 - vUv.y) * ${LOW.toFixed(5)};
    vec3 d = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
    float up = max(d.y, 0.0);
    float c = dot(d, sun);
    float toSun = max(c, 0.0);
    // Air: thin overhead, pale at the horizon, warm for a long way round the sun.
    vec3 col = mix(low, high, 1.0 - exp(-pow(up, 0.62) * 2.1));
    col = mix(col, high * 0.82, smoothstep(0.55, 1.0, up) * 0.5);
    col = mix(col, glow, pow(toSun, 5.0) * 0.36 * (1.0 - up * 0.5));
    col += glow * (pow(toSun, 60.0) * 0.4 + pow(toSun, 420.0) * 1.6);
    float night = smoothstep(0.045, 0.02, dot(high, vec3(0.21, 0.72, 0.07)));
    if (night > 0.0) {
      vec2 grid = vec2(vUv.x * 900.0 * max(0.12, floor(sin(theta) * 12.0) / 12.0), vUv.y * 240.0);
      vec2 cell = floor(grid), at = fract(grid) - 0.5;
      float star = hash(cell + 7.0);
      float r = length(at - (vec2(hash(cell + 1.3), hash(cell + 9.1)) - 0.5) * 0.6);
      col += night * step(0.965, star) * smoothstep(0.17, 0.02, r) * pow(hash(cell + 3.7), 3.0) * mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.8, 0.55), hash(cell + 5.9)) * 0.9 * smoothstep(0.03, 0.3, up);
    }
    vec3 disc = glow * smoothstep(0.99986, 0.99995, c) * 60.0 * (1.0 - night);
    if (d.y > 0.004) {
      // Ice, combed out by the wind.
      vec2 ice = d.xz / (d.y + 0.13);
      ice = mat2(0.8, 0.6, -0.6, 0.8) * ice;
      ice += (texture(tBlock, vec3(ice * 0.12, 0.8)).rg - 0.5) * 0.7;
      float wisp = texture(tBlock, vec3(ice * vec2(0.09, 0.4), 0.35)).r * 0.55 + texture(tBlock, vec3(ice * vec2(0.26, 1.3), 0.52)).g * 0.3 + texture(tBlock, vec3(ice * vec2(0.7, 3.4), 0.12)).g * 0.15;
      wisp = smoothstep(0.42, 0.72, wisp) * smoothstep(0.02, 0.35, d.y) * smoothstep(0.35, 0.6, texture(tBlock, vec3(ice * 0.07, 0.93)).r);
      col = mix(col, lit * 0.92 + glow * pow(toSun, 12.0) * 0.4, wisp * 0.42);

      float from = reach(d.y, BASE), to = min(reach(d.y, TOP), from + 24.0);
      float stride = (to - from) / float(STEPS);
      float t = from + stride * hash(gl_FragCoord.xy * 0.731);
      float left = 1.0;
      vec3 sum = vec3(0.0);
      float way = 0.0, heft = 0.0;
      // Towards the sun a cloud's edge burns; away from it the whole heap is white.
      float phase = mix(bright(c, 0.62), bright(c, -0.18), 0.62);
      for (int i = 0; i < STEPS; i += 1) {
        vec3 p = d * t;
        float thick = cloud(p, true);
        if (thick > 0.0) {
          float shade = 0.0, hop = 0.07;
          vec3 q = p;
          for (int k = 0; k < 5; k += 1) {
            q += sun * hop;
            shade += cloud(q, k < 2) * hop;
            hop *= 1.75;
          }
          float h = clamp((over(p) - BASE) / (TOP - BASE) * 2.2, 0.0, 1.0);
          float sunlit = max(exp(-shade * 19.0), 0.42 * exp(-shade * 4.6)) * (1.0 - 0.45 * exp(-thick * 30.0)) * (0.62 + 0.38 * phase);
          vec3 tone = dark * (0.42 + 0.55 * h) + (lit * 1.2 - dark * 0.5) * sunlit * 1.15;
          float gone = 1.0 - exp(-thick * stride * 21.0);
          sum += tone * gone * left;
          way += t * gone * left;
          heft += gone * left;
          left *= 1.0 - gone;
          if (left < 0.02) break;
        }
        t += stride;
      }
      if (heft > 0.0) {
        float haze = 1.0 - exp(-way / heft * 0.026);
        vec3 air = mix(low, glow, pow(toSun, 5.0) * 0.36);
        col = col * left + mix(sum, air * heft, haze);
        disc *= left * left;
      }
    }
    col += disc;
    col = mix(col, low * vec3(0.45, 0.45, 0.31), smoothstep(0.0, -0.08, d.y));
    gl_FragColor = vec4(col, 1.0);
  }`;

// `fine` paints it twice as large.
export async function buildSky(renderer, scene, mood, fine, pause) {
  const wide = fine ? 4096 : 2048;
  const target = new WebGLRenderTarget(wide, Math.round((wide * LOW) / Math.PI / 2), {
    type: HalfFloatType, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, depthBuffer: false,
  });
  const paint = new ShaderMaterial({
    defines: { STEPS: fine ? 48 : 28 },
    uniforms: {
      tBlock: { value: billows() },
      sun: { value: mood.sun },
      cover: { value: mood.cover ?? 0 },
      low: { value: new Vector3(...mood.low) },
      high: { value: new Vector3(...mood.high) },
      glow: { value: new Vector3(...mood.glow) },
      dark: { value: new Vector3(...mood.clouds[0]) },
      lit: { value: new Vector3(...mood.clouds[1]) },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: SKY,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), paint);
  quad.frustumCulled = false;
  const canvas = new Scene();
  canvas.add(quad);
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  target.scissorTest = true;
  for (let i = 0; i < STRIPS; i += 1) {
    const [from, to] = [i, i + 1].map((k) => Math.round((k * target.height) / STRIPS));
    target.scissor.set(0, from, target.width, to - from);
    target.texture.generateMipmaps = i === STRIPS - 1;
    renderer.setRenderTarget(target);
    renderer.render(canvas, eye);
    renderer.setRenderTarget(null);
    await pause(); // eslint-disable-line no-await-in-loop
  }
  target.scissorTest = false;
  quad.geometry.dispose();
  paint.dispose();

  const inside = { side: BackSide, fog: false, depthWrite: false };
  const dome = new Mesh(new SphereGeometry(600, 64, 24, 0, Math.PI * 2, 0, LOW), new MeshBasicMaterial({ map: target.texture, ...inside }));
  const ground = new Color(mood.low[0] * 0.45, mood.low[1] * 0.45, mood.low[2] * 0.31);
  dome.add(new Mesh(new SphereGeometry(601, 64, 8, 0, Math.PI * 2, LOW - 0.03, Math.PI - LOW + 0.03), new MeshBasicMaterial({ color: ground, ...inside })));
  dome.renderOrder = -1;
  dome.children[0].renderOrder = -1;
  const around = new Scene();
  around.add(dome.clone());
  const maker = new PMREMGenerator(renderer);
  const env = maker.fromScene(around, 0, 1, 1000);
  Object.assign(scene, { environment: env.texture, environmentIntensity: 0.5 });
  maker.dispose();
  scene.add(dome);
  return { dome, targets: [target, env] };
}
