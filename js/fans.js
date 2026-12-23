// A seated crowd that costs three draw calls however many turn up: people,
// alligators and small furry locals. `world.cheer` (0 to 1) gets them going.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, Points, ShaderMaterial,
} from '../vendor/three.module.min.js';
import { Sculpt } from './sculpt.js';
import { mulberry } from './textures.js';

// What a vertex is made of. The shader picks the actual colour for whoever it
// is; `skin`, `hide` and `fur` also get a face painted on.
const STUFF = {
  paint: 0, top: 1, skin: 2, hair: 3, legs: 4, shin: 5, arm: 6, cap: 7, hide: 8, belly: 9, orb: 10, fur: 11, pale: 12, scarf: 13,
};
const ONE = [1, 1, 1];

// `mark` holds how far each vertex goes when the arms are thrown up, and its stuff.
function sitter(kind, neat) {
  const s = new Sculpt();
  const of = (stuff) => [0, 0, 0, STUFF[stuff]];
  const loft = (rings, stuff, sides, color = ONE, opts = {}) => {
    const list = Array.isArray(stuff) ? stuff : rings.map(() => stuff);
    s.loft(rings, color, { sides: neat || sides < 5 ? sides : sides - 1, marks: list.map(of), ...opts });
  };
  const arms = (y, reach, r, stuff, hand) => [-1, 1].forEach((k) => {
    const low = [[k * 0.15, y, 0], [k * 0.225, y - reach * 0.5, 0.05], [k * 0.15, y - reach * 0.72, 0.25], [k * 0.11, y - reach * 0.74, 0.34]];
    const high = [[k * 0.15, y + 0.01, 0], [k * 0.265, y + reach * 0.48, 0.05], [k * (0.24 - reach * 0.1), y + reach * 0.95, 0.04], [k * (0.23 - reach * 0.1), y + reach * 1.12, 0.05]];
    const marks = low.map((p, i) => [...high[i].map((v, a) => v - p[a]), STUFF[stuff[i]]]);
    s.loft(low.map((p, i) => [...p, r * [1.05, 0.85, 0.72, 0.8][i]]), hand, { sides: 4, marks });
  });
  const legs = (r, stuff, shoe, tone = 'paint') => [-1, 1].forEach((k) => {
    loft([[k * 0.09, 0.07, 0, r * 1.25], [k * 0.12, 0.085, 0.4, r], [k * 0.12, -0.38, 0.4, r * 0.7]], stuff, 4);
    loft([[k * 0.12, -0.41, 0.33, 0.045, 0.045], [k * 0.12, -0.43, 0.56, 0.035, 0.022]], tone, 3, shoe, { flat: true });
  });
  if (kind === 'person') {
    legs(0.078, ['legs', 'legs', 'shin'], [0.4, 0.37, 0.32]);
    loft([[0, 0, 0, 0.16, 0.125], [0, 0.22, 0.005, 0.15, 0.115], [0, 0.42, 0, 0.18, 0.115], [0, 0.52, -0.01, 0.135, 0.08], [0, 0.57, -0.01, 0.06, 0.055]], 'top', 6);
    arms(0.485, 0.52, 0.056, ['top', 'arm', 'skin', 'skin'], ONE);
    loft([[0, 0.54, -0.005, 0.048], [0, 0.645, 0.02, 0.055, 0.075], [0, 0.72, 0.012, 0.088, 0.1], [0, 0.8, 0.008, 0.094, 0.104], [0, 0.865, -0.004, 0.07, 0.078]], 'skin', 7);
    loft([[0, 0.65, -0.055, 0.075, 0.045], [0, 0.75, -0.035, 0.105, 0.09], [0, 0.835, -0.003, 0.107, 0.118], [0, 0.9, -0.01, 0.066, 0.074], [0, 0.915, -0.01, 0.02]], 'hair', 7);
    loft([[0, 0.845, 0.08, 0.075, 0.008], [0, 0.832, 0.185, 0.05, 0.006]], 'cap', 4);
    return s;
  }
  if (kind === 'gator') {
    legs(0.085, 'hide', ONE, 'hide');
    loft([[0, 0, -0.02, 0.18, 0.16], [0, 0.25, 0, 0.205, 0.18], [0, 0.46, 0, 0.165, 0.14], [0, 0.6, -0.01, 0.11, 0.1]], 'hide', 7);
    arms(0.47, 0.42, 0.055, ['hide', 'hide', 'hide', 'hide'], ONE);
    loft([[0, 0.5, 0, 0.142, 0.13], [0, 0.6, 0, 0.128, 0.118]], 'scarf', 7);
    loft([[0, 0.69, -0.09, 0.08, 0.07], [0, 0.735, 0.01, 0.115, 0.075], [0, 0.715, 0.15, 0.08, 0.042], [0, 0.7, 0.35, 0.068, 0.032], [0, 0.7, 0.44, 0.045, 0.026]], 'hide', 6);
    // The jaw drops when there is something to shout about.
    const jaw = [[0, 0.68, -0.06, 0.08, 0.04], [0, 0.668, 0.15, 0.076, 0.026], [0, 0.662, 0.42, 0.044, 0.016]];
    s.loft(jaw, ONE, { sides: 4, marks: jaw.map((r, i) => [0, -0.075 * i, -0.02 * i, STUFF.belly]) });
    [-1, 1].forEach((k) => loft([[k * 0.06, 0.785, 0.012, 0.036], [k * 0.058, 0.832, 0.008, 0.022]], 'orb', 6));
    loft([[0, 0.05, -0.15, 0.09], [0.12, 0.02, -0.4, 0.05], [0.2, 0, -0.62, 0.01]], 'hide', 5, ONE, { flat: true });
    return s;
  }
  // A possum or a raccoon: the shader decides.
  legs(0.06, 'fur', [0.1, 0.09, 0.09]);
  loft([[0, 0, 0, 0.155, 0.15], [0, 0.2, 0, 0.185, 0.17], [0, 0.4, 0, 0.125], [0, 0.48, 0, 0.08]], 'fur', 7);
  arms(0.37, 0.36, 0.045, ['fur', 'fur', 'fur', 'paint'], (b, side, u) => (u > 0.9 ? [0.16, 0.13, 0.12] : ONE));
  loft([[0, 0.55, -0.1, 0.07], [0, 0.575, -0.01, 0.128, 0.115], [0, 0.565, 0.08, 0.1, 0.09], [0, 0.535, 0.18, 0.042, 0.038], [0, 0.53, 0.235, 0.02]], 'pale', 8);
  loft([[0, 0.533, 0.225, 0.02], [0, 0.533, 0.25, 0.013]], 'paint', 4, [0.2, 0.09, 0.08]);
  [-1, 1].forEach((k) => loft([[k * 0.085, 0.65, -0.03, 0.045, 0.018], [k * 0.105, 0.74, -0.035, 0.03, 0.01]], 'paint', 5, [0.12, 0.1, 0.1]));
  loft([[0, 0.05, -0.14, 0.05], [-0.15, 0.04, -0.35, 0.05], [-0.1, 0.05, -0.56, 0.014]], 'fur', 5, ONE, { flat: true });
  return s;
}

// Colours by the handful, picked in the shader so that everybody differs.
const palette = (name, list) => {
  const c = new Color();
  const rows = list.map((hex) => `vec3(${c.setHex(hex).toArray().map((v) => v.toFixed(4)).join(', ')})`);
  return `const vec3 ${name}[${list.length}] = vec3[${list.length}](${rows.join(', ')});
    vec3 a${name}(float k) { return ${name}[int(luck(k) * ${list.length}.0)]; }`;
};
const DYE = `
  attribute vec4 raise;
  attribute vec2 beat;
  uniform float time;
  uniform float cheer;
  varying vec3 vAt;
  varying float vStuff;
  varying vec4 vWho;
  varying vec3 vInk;
  float luck(float k) { return fract(sin(beat.x * 91.7 + beat.y * 47.3 + k * 12.99) * 4375.85); }
  ${palette('Top', [0x8f3f3a, 0x3f5a6b, 0xb9ae95, 0xb4566a, 0x5f6e3f, 0xc79b43, 0x2a2624, 0x64486a, 0x94482f, 0x7b98a3])}
  ${palette('Skin', [0xcf9f7c, 0xbf8860, 0xa8704a, 0x8a5a3c, 0x6b432d, 0x4c2f20])}
  ${palette('Hair', [0x17110d, 0x1f1510, 0x2b1a10, 0x5a381e, 0x9a7642, 0x74381f, 0x8d8a84])}
  ${palette('Legs', [0x35496a, 0x2b3a55, 0x5d7896, 0x1c1d21, 0x8a7a5c, 0x5a5f4c])}
  ${palette('Hide', [0x5d6b35, 0x4a5a30, 0x6d6c3c, 0x3e4a2e])}
  ${palette('Fur', [0x8d8a84, 0x6f6a63, 0xa49c90, 0x6a5746])}
  vec3 dye() {
    int s = int(raise.w + 0.5);
    if (s == ${STUFF.top}) return aTop(1.0);
    if (s == ${STUFF.skin}) return aSkin(2.0);
    if (s == ${STUFF.hair}) return vWho.x > 0.75 && position.y > 0.8 ? aTop(5.0) : aHair(3.0);
    if (s == ${STUFF.legs}) return aLegs(4.0);
    if (s == ${STUFF.shin}) return luck(6.0) < 0.4 ? aSkin(2.0) : aLegs(4.0);
    if (s == ${STUFF.arm}) return luck(7.0) < 0.65 ? aSkin(2.0) : aTop(1.0);
    if (s == ${STUFF.cap} || s == ${STUFF.scarf}) return aTop(5.0);
    if (s == ${STUFF.hide} || s == ${STUFF.orb}) return aHide(8.0);
    if (s == ${STUFF.belly}) return vec3(0.42, 0.38, 0.2);
    if (s == ${STUFF.fur}) return aFur(9.0);
    if (s == ${STUFF.pale}) return vWho.y > 0.5 ? aFur(9.0) : vec3(0.62, 0.58, 0.5);
    return vec3(1.0);
  }`;
// Who somebody is: hat above 0.75, raccoon above 0.5, and how loud they are.
const PAINT = `
  varying vec3 vAt;
  varying float vStuff;
  varying vec4 vWho;
  varying vec3 vInk;
  float disc(vec2 p, vec2 r, float px) { float d = length(p / r); return smoothstep(1.0 + px / r.y, 1.0 - px / r.y, d); }
  void paintFan(inout vec3 c) {
    vec2 p = vec2(abs(vAt.x), vAt.y);
    float px = max(length(fwidth(vAt.xy)) * 0.5, 0.0004);
    float loud = vWho.z;
    int s = int(vStuff + 0.5);
    if (s == ${STUFF.top}) {
      if (vWho.w > 0.7) c = mix(c, vWho.w > 0.85 ? vec3(0.5, 0.45, 0.36) : c * 0.4, step(0.55, fract(vAt.y * 11.0)));
      c *= 1.0 - 0.3 * smoothstep(0.12, 0.0, vAt.y);
    } else if (s == ${STUFF.skin} && vAt.y > 0.62 && vAt.z > 0.02) {
      c *= mix(vec3(1.0), vec3(1.12, 0.84, 0.8), disc(p - vec2(0.045, 0.735), vec2(0.022, 0.018), 0.01) * 0.6);
      c *= 1.0 - 0.3 * disc(p - vec2(0.0, 0.742), vec2(0.014, 0.005), 0.004);
      c = mix(c, vInk * 0.6, disc(p - vec2(0.037, 0.805 + loud * 0.006), vec2(0.019, 0.0045), px) * 0.8);
      c = mix(c, vec3(0.5, 0.47, 0.44), disc(p - vec2(0.036, 0.782), vec2(0.0165, 0.0095), px) * min(1.0, 0.006 / px));
      c = mix(c, vec3(0.03, 0.018, 0.012), disc(p - vec2(0.036, 0.782), vec2(0.0085, 0.0098), px));
      float m = p.x / 0.032;
      vec2 mouth = vec2(p.x, vAt.y - 0.708 - m * m * 0.008);
      c = mix(c, c * vec3(0.7, 0.38, 0.36), disc(mouth, vec2(0.033, 0.006 + loud * 0.016), px));
      c = mix(c, vec3(0.07, 0.015, 0.015), disc(mouth, vec2(0.028, 0.0015 + loud * 0.013), px));
      c = mix(c, vec3(0.55, 0.52, 0.46), disc(mouth - vec2(0.0, loud * 0.008), vec2(0.022, 0.0045), px) * step(0.35, loud));
    } else if (s == ${STUFF.hide}) {
      // Pale bands down the front, darker blotches elsewhere.
      float front = smoothstep(0.02, 0.07, vAt.z) * smoothstep(0.13, 0.09, p.x) * step(vAt.y, 0.62) * step(0.0, vAt.y) * step(vAt.z, 0.24);
      c = mix(c * (0.85 + 0.3 * step(0.0, sin(vAt.y * 46.0 + vAt.x * 9.0) * sin(vAt.z * 38.0 + vAt.x * 30.0))), vec3(0.42, 0.38, 0.2) * (0.72 + 0.28 * smoothstep(0.1, 0.35, abs(fract(vAt.y * 15.0) - 0.5))), front);
      if (vAt.y > 0.64) {
        float lip = 0.683 + 0.004 * sin(vAt.z * 26.0);
        c = mix(c, vec3(0.6, 0.55, 0.42), step(vAt.y, lip) * step(0.06, vAt.z) * step(0.4, abs(fract(vAt.z * 34.0 + p.x * 20.0) - 0.5) * 2.0));
        c *= 1.0 - 0.8 * disc(vec2(p.x - 0.02, vAt.z - 0.425), vec2(0.009, 0.01), px) * step(0.7, vAt.y);
      }
    } else if (s == ${STUFF.orb} && vAt.z > 0.018) {
      vec2 e = vec2(p.x - 0.06, vAt.y - 0.803);
      float ball = disc(e, vec2(0.024, 0.017), px);
      c = mix(c, vec3(0.62, 0.42, 0.06), ball);
      c = mix(c, vec3(0.01), ball * disc(e, vec2(0.0065 + loud * 0.005, 0.02), px));
    } else if (s == ${STUFF.pale} && vAt.z > 0.0) {
      float mask = disc(p - vec2(0.06, 0.583), vec2(0.05, 0.026), 0.008);
      if (vWho.y > 0.5) c = mix(mix(c, vec3(0.58, 0.55, 0.5), disc(p - vec2(0.045, 0.622), vec2(0.045, 0.012), 0.006) + step(0.13, vAt.z) * 0.8), vec3(0.035), mask);
      else c = mix(c, vec3(0.12, 0.1, 0.1), mask * 0.45);
      c = mix(c, vec3(0.012), disc(p - vec2(0.053, 0.588), vec2(0.0165), px));
      c += 0.5 * disc(p - vec2(0.049, 0.594), vec2(0.0045), px) * min(1.0, 0.004 / px);
    } else if (s == ${STUFF.hair}) c *= 0.85 + 0.25 * sin(atan(vAt.x, vAt.z) * 40.0);
  }`;

// Seats are [x, y, z, yaw].
export function fans(kit, seats) {
  const rand = mulberry(77);
  const clock = { time: { value: 0 }, cheer: { value: 0 } };
  const groups = { person: [], gator: [], furry: [] };
  // Small machines get every other seat.
  seats.filter((s, i) => kit.high || i % 2).forEach((seat) => {
    const r = rand();
    groups[(r < 0.55 && 'person') || (r < 0.8 && 'gator') || 'furry'].push(seat);
  });
  const material = new MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, clock);
    shader.vertexShader = shader.vertexShader // eslint-disable-line no-param-reassign
      .replace('#include <common>', `#include <common>
        ${DYE}`)
      .replace('#include <color_vertex>', `vAt = position;
        vStuff = raise.w;
        float keen = clamp(cheer * 1.5 - beat.y * 0.55, 0.0, 1.0);
        vWho = vec4(luck(10.0), luck(11.0), keen, luck(12.0));
        vInk = aHair(3.0);
        vColor.rgb = color * dye();`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // Some have more hair than others, and most have no hat or scarf.
        if (vStuff == ${STUFF.hair}.0) {
          float much = luck(13.0);
          transformed.xz *= 1.0 + smoothstep(0.7, 1.0, much) * 0.42;
          transformed.y += (position.y - 0.75) * smoothstep(0.7, 1.0, much) * 0.35;
          if (much < 0.35 && position.y < 0.7) transformed += vec3(0.0, -0.17, -0.02);
        }
        if ((vStuff == ${STUFF.cap}.0 && vWho.x < 0.75) || (vStuff == ${STUFF.scarf}.0 && vWho.x < 0.5)) transformed = vec3(0.0, 0.4, 0.0);
        float wave = 0.5 + 0.5 * sin(time * 8.0 + beat.x);
        transformed += raise.xyz * keen * (0.72 + 0.28 * wave);
        transformed.y += keen * abs(sin(time * 6.0 + beat.x)) * 0.2;
        transformed.x += sin(time * (1.1 + beat.y) + beat.x) * 0.045 * max(0.0, position.y);
        // A look around now and then.
        float turned = sin(time * 0.6 + beat.x * 3.0) * sin(time * 0.23 + beat.y * 9.0) * 0.6 * smoothstep(0.5, 0.66, position.y) * step(abs(raise.x) + abs(raise.y), 0.2);
        transformed.xz = mat2(cos(turned), -sin(turned), sin(turned), cos(turned)) * transformed.xz;`);
    shader.fragmentShader = shader.fragmentShader // eslint-disable-line no-param-reassign
      .replace('#include <common>', `#include <common>
        ${PAINT}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        paintFan(diffuseColor.rgb);`);
  };
  const m = new Matrix4();
  const spin = new Matrix4();
  Object.entries(groups).forEach(([kind, list]) => {
    const shape = sitter(kind, kit.high);
    const geometry = shape.geometry();
    geometry.setAttribute('raise', new BufferAttribute(new Float32Array(shape.tag.flat()), 4));
    const beat = new Float32Array(list.length * 2);
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, z, yaw], i) => {
      const size = 0.92 + rand() * 0.18;
      m.makeRotationY(yaw + (rand() - 0.5) * 0.4).scale({ x: size, y: size, z: size });
      m.premultiply(spin.makeTranslation(x + (rand() - 0.5) * 0.16, y, z));
      mesh.setMatrixAt(i, m);
      beat[i * 2] = rand() * 6.28;
      beat[i * 2 + 1] = rand();
    });
    geometry.setAttribute('beat', new InstancedBufferAttribute(beat, 2));
    mesh.frustumCulled = false;
    kit.scene.add(mesh);
  });

  // Phones going off in the stands.
  const flash = [];
  const when = [];
  seats.filter((s, i) => i % 4 === 0).forEach(([x, y, z, yaw]) => {
    flash.push(x + Math.sin(yaw) * 0.3, y + 0.85, z + Math.cos(yaw) * 0.3);
    when.push(rand() * 40);
  });
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(flash), 3));
  g.setAttribute('when', new BufferAttribute(new Float32Array(when), 1));
  const bulbs = new Points(g, new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: clock,
    vertexShader: `attribute float when;
      uniform float time;
      uniform float cheer;
      varying float on;
      void main() {
        on = step(0.965 - cheer * 0.02, sin(time * 2.7 + when * 9.0) * sin(time * 1.3 + when * 5.0)) * (0.25 + cheer);
        vec4 eye = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = 560.0 / -eye.z;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `varying float on;
      void main() {
        vec2 p = abs(gl_PointCoord - 0.5) * 2.0;
        float near = max(0.0, 1.0 - length(p));
        float star = pow(near, 5.0) * 1.8 + max(0.0, 0.3 - p.x * p.y * 40.0) * near * near;
        gl_FragColor = vec4(vec3(1.0, 0.96, 0.88) * star * on, 1.0);
      }`,
  }));
  bulbs.frustumCulled = false;
  kit.scene.add(bulbs);
  let mood = 0;
  kit.tick((time, dt) => {
    const want = kit.world.cheer || 0;
    mood += (want - mood) * (1 - Math.exp(-6 * (dt || 0.016)));
    clock.time.value = time;
    clock.cheer.value = mood;
    kit.world.cheer = Math.max(0.1, want - (dt || 0.016) * 0.32); // eslint-disable-line no-param-reassign
  });
}
