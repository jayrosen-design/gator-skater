// Brick, block and tile, laid one unit at a time. Nothing is baked into a
// picture that could repeat: the shader works out which brick it is on, rolls
// that brick's own colour, and fades to the average before it could shimmer.
import {
  Color, DoubleSide, MeshLambertMaterial, MeshStandardMaterial, SRGBColorSpace,
} from '../vendor/three.module.min.js';

const f = (v) => v.toFixed(4);
// A colour as painted, for use in a shader.
export const ink = (r, g, b) => `vec3(${new Color().setRGB(r / 255, g / 255, b / 255, SRGBColorSpace).toArray().map(f).join(', ')})`;

// `roll` gives three numbers from 0 to 1 that belong to one brick for good.
// `clear` is how much of a pixel `foot` metres across lies on the brick and not
// in the joint, `e` metres from the brick's edge.
export const BONDS = `
  const mat2 SLANT = mat2(0.848, 0.53, -0.53, 0.848);
  vec3 roll(vec2 at) {
    vec3 p = fract(at.xyx * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }
  float clear(float e, float size, float foot, float joint) {
    float px = max(foot, 0.0015);
    float gone = max(min(e + px * 0.5, joint * 0.5) - max(e - px * 0.5, joint * -0.5), 0.0) / px;
    return 1.0 - mix(gone, joint / size, smoothstep(0.4, 1.0, px / size));
  }`;

// How each wall is laid. `lay` sets `id`, `at` (metres into the unit) and
// `size` from `u` and `row`, and `dark`, the share of bricks in the last of the
// four `tones`; `burnt` is that share over the whole wall.
const WALLS = {
  // Flemish bond, a header after every stretcher, the headers burnt darker.
  brick: {
    course: 0.075,
    burnt: 0.19,
    joint: 0.011,
    wave: 0.008,
    tilt: 0.05,
    rough: 0.92,
    lime: [186, 172, 150],
    tones: [[178, 100, 70], [160, 86, 62], [200, 130, 96], [116, 68, 58]],
    lay: `float x = u + mod(row, 2.0) * 0.165;
      float n = floor(x / 0.33);
      float head = step(0.22, x - n * 0.33);
      size.x = mix(0.22, 0.11, head);
      at.x = x - n * 0.33 - head * 0.22;
      id = vec2(n * 2.0 + head, row);
      dark = 0.08 + 0.34 * head;`,
  },
  // Made by hand: thick lime joints, a course of headers after every five.
  brickOld: {
    course: 0.079,
    burnt: 0.16,
    joint: 0.019,
    wave: 0.022,
    tilt: 0.12,
    rough: 0.96,
    lime: [150, 136, 116],
    tones: [[134, 70, 52], [112, 58, 46], [158, 92, 66], [74, 50, 46]],
    lay: `size.x = mod(row, 6.0) < 0.5 ? 0.115 : 0.23;
      float x = u + (mod(row, 2.0) * 0.5 + roll(vec2(row, 3.0)).x * 0.22) * size.x;
      id = vec2(floor(x / size.x), row);
      at.x = x - id.x * size.x;
      dark = 0.16;`,
  },
  // Long, low bricks in buff and cream.
  brickPale: {
    course: 0.066,
    burnt: 0.07,
    joint: 0.009,
    wave: 0.005,
    tilt: 0.04,
    rough: 0.9,
    lime: [196, 186, 166],
    tones: [[200, 176, 138], [186, 160, 122], [212, 196, 164], [164, 128, 94]],
    lay: `size.x = 0.3;
      float x = u + mod(row, 2.0) * 0.15;
      id = vec2(floor(x / 0.3), row);
      at.x = x - id.x * 0.3;
      dark = 0.07;`,
  },
  // Concrete block under too many coats of paint, so its joints are only dents.
  block: {
    course: 0.2,
    burnt: 0.1,
    joint: 0.012,
    wave: 0.004,
    tilt: 0.022,
    rough: 0.72,
    lime: [186, 182, 172],
    tones: [[216, 212, 202], [210, 206, 196], [222, 218, 209], [200, 196, 185]],
    lay: `size.x = 0.4;
      float x = u + mod(row, 2.0) * 0.2;
      id = vec2(floor(x / 0.4), row);
      at.x = x - id.x * 0.4;
      dark = 0.1;`,
  },
  // Glazed tiles, one straight above the other. Some have been replaced.
  tile: {
    course: 0.15,
    burnt: 0.06,
    joint: 0.005,
    wave: 0.0,
    tilt: 0.05,
    rough: 0.22,
    lime: [138, 130, 116],
    tones: [[226, 224, 212], [218, 217, 206], [232, 230, 220], [196, 190, 172]],
    lay: `size.x = 0.15;
      id = vec2(floor(u / 0.15), row);
      at.x = u - id.x * 0.15;
      dark = 0.06;`,
  },
};
export const LAID = Object.keys(WALLS);
// Texture coordinates beyond this many metres mean a course of bricks on end.
export const ON_END = 800;

// What the years did, and only where they would have: rain below a gutter that
// gave up, damp along the foot, kicks as high as a foot goes.
const RAIN = `float run = texture2D(tWear, vLay.xy * vec2(0.83, 0.03) + 0.5).r;
  laid *= 1.0 - 0.3 * smoothstep(0.5, 0.66, run) * smoothstep(0.55, 0.64, far.r) * vUpright;`;
const FOOT = `float low = smoothstep(1.3, 0.0, vLay.y + near.b * 0.8) * step(vLay.z, 9.0) * vUpright;
  laid = mix(laid, laid * vec3(0.5, 0.56, 0.4), low * smoothstep(0.36, 0.6, far.b));
  laid *= 1.0 - 0.4 * near.g * smoothstep(0.75, 0.35, vLay.y) * smoothstep(0.48, 0.58, far.r) * vUpright;`;
const WEAR = {
  brick: `${RAIN} ${FOOT}`,
  brickOld: `${RAIN} ${FOOT}
    laid = mix(laid, vec3(0.36, 0.33, 0.28) * (0.7 + 0.6 * grit.a), smoothstep(0.635, 0.65, grit.r * 0.15 + near.r * 0.25 + far.r * 0.6) * 0.8);`, // salts, and the last of some plaster
  brickPale: `${RAIN} ${FOOT}`,
  // Walls like this get tagged, and the tags get painted out in nearly the same colour.
  block: `{
      vec2 plot = floor(vLay.xy / vec2(7.0, 5.0));
      vec3 odd = roll(plot + 31.0);
      vec2 off = abs(vLay.xy - (plot + vec2(0.3 + 0.4 * odd.x, 0.24)) * vec2(7.0, 5.0)) - vec2(0.6 + odd.y, 0.35 + 0.4 * odd.x) + (near.br - 0.5) * 0.12;
      laid *= 1.0 + (odd.x > 0.5 ? 0.12 : -0.14) * step(max(off.x, off.y), 0.0) * step(0.45, odd.z) * vUpright;
    }
    ${RAIN} ${FOOT}
    laid = mix(laid, vec3(0.24, 0.23, 0.21), smoothstep(0.655, 0.67, near.r * 0.5 + grit.r * 0.5) * 0.7);`,
  tile: `laid = mix(laid, ${ink(134, 124, 108)} * (0.7 + 0.6 * grit.a), step(0.995, r.y) * crisp * cover);
    laid *= 1.0 - 0.12 * smoothstep(0.5, 0.56, abs(grit.b - 0.5) + 0.5) * r.z;
    ${RAIN}`,
};

// The average of all the bricks: two tones evenly, `odd` of the third and
// `dark` of the fourth.
export function average([a, b, c, d], odd, dark) {
  const [p, q, r, s] = [a, b, c, d].map((t) => new Color().setRGB(...t.map((v) => v / 255), SRGBColorSpace));
  return `vec3(${p.lerp(q, 0.5).lerp(r, odd).lerp(s, dark).toArray().map(f).join(', ')})`;
}

// The material for a wall of one kind. Its texture coordinates are in metres
// once multiplied by `metres`.
export function masonry(kind, wear, metres) {
  const w = WALLS[kind];
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: w.rough });
  const [a, b, c, d] = w.tones.map((t) => ink(...t));
  const glazed = kind === 'tile';
  const painted = kind === 'block';
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tWear: { value: wear } });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vLay;\nvarying float vUpright;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvLay = vec3(uv * ${f(metres)}, position.y);\nvUpright = 1.0 - step(0.6, abs(normal.y));`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vLay;
        varying float vUpright;
        uniform sampler2D tWear;
        ${BONDS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 foot = max(abs(dFdx(vLay.xy)), abs(dFdy(vLay.xy)));
        vec4 grit = texture2D(tWear, vLay.xy / 0.83);
        // Read on the slant, and the smaller pulled about by the larger, so that
        // nothing comes round again along a wall.
        vec4 far = texture2D(tWear, SLANT * vLay.xy / 23.0 + 0.37);
        vec4 near = texture2D(tWear, SLANT * vLay.xy / 5.2 + far.rb * 0.7);
        vec2 at;
        vec2 size = vec2(0.0, ${f(w.course)});
        vec2 id;
        float dark;
        {
          float v = vLay.y + (near.b - 0.5) * ${f(w.wave * 2)};
          float u = vLay.x + (near.r - 0.5) * ${f(w.wave)};
          float row = floor(v / size.y);
          at.y = v - row * size.y;
          if (vLay.x > ${f(ON_END)}) { // bricks on end, over an opening or along a top
            size = vec2(${f(kind === 'block' || glazed ? w.course : 0.078)}, 100.0);
            id = vec2(floor(u / size.x), 5.0);
            at = vec2(u - id.x * size.x, 50.0);
            dark = 0.2;
          } else {
            ${w.lay}
          }
        }
        vec3 r = roll(id);
        // Too far off to tell one brick from the next, they are all the average.
        float crisp = 1.0 - smoothstep(0.35, 1.1, max(foot.x / size.x, foot.y / size.y));
        vec2 e = min(at, size - at) + (grit.r - 0.5) * ${f(w.joint * 0.7)};
        float cover = clear(e.x, size.x, foot.x, ${f(w.joint)}) * clear(e.y, size.y, foot.y, ${f(w.joint)});
        vec3 unit = mix(${a}, ${b}, r.x);
        unit = mix(unit, ${c}, step(0.8, r.y));
        unit = mix(unit, ${d}, step(1.0 - dark, r.z));
        unit *= ${painted || glazed ? '0.97 + 0.06' : '0.85 + 0.3'} * fract(r.x * 7.0 + r.y);
        ${painted || glazed ? '' : `// Every so often a hole was filled with whatever was to hand.
        vec2 plot = floor(id / vec2(23.0, 31.0));
        vec3 odd = roll(plot + 71.0);
        vec2 off = abs(id - (plot + 0.3 + 0.4 * odd.xy) * vec2(23.0, 31.0)) - vec2(1.0 + 4.0 * odd.y, 2.0 + 6.0 * odd.x);
        float mended = step(max(off.x, off.y), 0.0) * step(0.62, odd.z);
        unit = mix(unit, unit * vec3(1.22, 1.16, 1.1) + 0.02, mended);`}
        // Bricks came by the barrow, and the wall went up a lift at a time. From
        // far off that is all there is to see, so it shows the more.
        vec3 broad = vec3(roll(floor(id / vec2(3.0, 4.0)) + 19.0).x, roll(floor(id / vec2(17.0, 13.0)) + 7.0).xy);
        unit = mix(${average(w.tones, 0.2, w.burnt)}, unit, crisp) * (1.0 + (broad.x - 0.5) * (0.34 - 0.12 * crisp) * (1.0 - smoothstep(0.35, 1.2, foot.y / (size.y * 4.0))) + (broad.y - 0.5) * (0.24 - 0.12 * crisp));
        ${painted || glazed ? '' : 'unit *= 0.8 + 0.4 * grit.a + (grit.r - 0.5) * 0.45;'}
        // Lime, and grey cement where it has been pointed again.
        vec3 joint = ${ink(...w.lime)} * (0.55 + 0.5 * grit.a);
        ${painted || glazed ? '' : 'joint = mix(joint, vec3(0.27, 0.265, 0.25) * (0.8 + 0.4 * grit.a), max(mended, smoothstep(0.52, 0.56, far.r * 0.7 + near.r * 0.3)));'}
        vec3 laid = mix(joint, unit, cover);
        // Whole stretches come from another firing, or got more weather.
        laid *= mix(vec3(0.84, 0.86, 0.9), vec3(1.1, 1.07, 1.03), smoothstep(0.25, 0.75, far.b * 0.75 + near.b * 0.25));
        ${WEAR[kind]}
        diffuseColor.rgb *= laid;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(0.95, roughnessFactor${glazed ? ' + 0.25 * near.b * r.x + (1.0 - crisp) * 0.15' : ''}, cover);`)
      .replace('#include <normal_fragment_maps>', `
        {
          // Lie of the surface: up the wall and along it.
          vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition);
          vec2 sx = dFdx(vLay.xy), sy = dFdy(vLay.xy);
          vec3 up = cross(py, normal), side = cross(normal, px);
          vec3 T = up * sx.x + side * sy.x;
          vec3 B = up * sx.y + side * sy.y;
          float most = max(dot(T, T), dot(B, B));
          float k = most > 0.0 ? inversesqrt(most) : 0.0;
          vec2 lip = smoothstep(${f(w.joint * 1.5)}, ${f(w.joint * 0.3)}, e) * (1.0 - smoothstep(0.3, 1.4, foot / ${f(w.joint)}));
          vec2 lean = lip * (step(size * 0.5, at) * 2.0 - 1.0) * ${f(painted ? 0.4 : 0.7)};
          lean += (r.xy - 0.5) * ${f(w.tilt * 2)} * crisp;
          ${glazed || painted ? '' : 'lean += (grit.rb - 0.5) * 0.35 * (1.0 - smoothstep(0.004, 0.02, foot.y));'}
          normal = normalize(normal + (T * lean.x + B * lean.y) * k);
        }`);
  };
  material.customProgramCacheKey = () => `laid-${kind}`;
  return material;
}

// Chain-link: two sets of wires on the slant, which thin to a grey veil.
export function chainLink() {
  const material = new MeshLambertMaterial({
    color: 0x8c9090, vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vLay;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLay = vec2(uv.x + uv.y, uv.x - uv.y) / 0.085;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec2 vLay;\n${BONDS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 foot = max(abs(dFdx(vLay)), abs(dFdy(vLay)));
        vec2 e = 0.5 - abs(fract(vLay) - 0.5);
        diffuseColor.a = 1.0 - clear(e.x, 1.0, foot.x, 0.09) * clear(e.y, 1.0, foot.y, 0.09);`);
  };
  return material;
}
