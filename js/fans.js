// A seated crowd that costs three draw calls however many turn up: people,
// alligators and small furry locals. `world.cheer` (0 to 1) gets them going.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, Color, InstancedBufferAttribute, InstancedMesh, Matrix4, MeshLambertMaterial, Points, ShaderMaterial,
} from '../vendor/three.module.min.js';
import { Sculpt } from './sculpt.js';
import { mulberry } from './textures.js';

const TOPS = [0x8f3f3a, 0x3f5a6b, 0xd9ccb0, 0xb4566a, 0x5f6e3f, 0xc79b43, 0x2a2624, 0x64486a, 0x94482f, 0x7b98a3];
const SKIN = [[0.86, 0.6, 0.44], [0.6, 0.38, 0.24], [0.34, 0.2, 0.12], [0.72, 0.48, 0.32]];
const JEANS = [0.09, 0.12, 0.18];
const TINTED = [1, 1, 1]; // takes the colour of whoever it is

// `mark` holds how far each vertex goes when the arms are thrown up.
function sitter(kind) {
  const s = new Sculpt();
  const still = [0, 0, 0];
  s.mark = still;
  const arms = (y, reach, r, tone, hand) => [-1, 1].forEach((k) => {
    const low = [[k * 0.17, y, 0], [k * 0.24, y - reach * 0.55, 0.06], [k * 0.14, y - reach * 0.75, 0.27]];
    const high = [[k * 0.17, y, 0], [k * 0.27, y + reach * 0.5, 0.05], [k * (0.24 - reach * 0.1), y + reach * 1.05, 0.04]];
    const marks = low.map((p, i) => high[i].map((v, a) => v - p[a]));
    s.loft(low.map((p, i) => [...p, r * [1, 0.85, 1.05][i]]), (b, side, u) => (u > 0.6 ? hand : tone), { sides: 4, marks });
  });
  const legs = (r, tone, shoe) => [-1, 1].forEach((k) => {
    s.loft([[k * 0.09, 0.08, 0.02, r * 1.15], [k * 0.12, 0.09, 0.4, r], [k * 0.12, -0.38, 0.4, r * 0.75]], tone, { sides: 4 });
    s.loft([[k * 0.12, -0.42, 0.34, 0.045, 0.035], [k * 0.12, -0.43, 0.54, 0.035, 0.025]], shoe, { sides: 3 });
  });
  if (kind === 'person') {
    legs(0.075, JEANS, [0.6, 0.56, 0.5]);
    s.loft([[0, 0, 0, 0.16, 0.12], [0, 0.25, 0, 0.16, 0.115], [0, 0.48, 0, 0.19, 0.12], [0, 0.56, 0, 0.1, 0.08]], TINTED, { sides: 6 });
    arms(0.5, 0.52, 0.052, TINTED, SKIN[0]);
    s.loft([[0, 0.55, 0, 0.05], [0, 0.63, 0.01, 0.06], [0, 0.7, 0.02, 0.1, 0.105], [0, 0.8, 0.01, 0.1, 0.115], [0, 0.87, 0, 0.05]], (b, side, u) => (u > 0.72 || (b > 0.35 && u > 0.35) ? [0.07, 0.045, 0.03] : SKIN[0]), { sides: 7 });
    return s;
  }
  if (kind === 'gator') {
    const G = [0.34, 0.42, 0.2];
    const P = [0.62, 0.6, 0.38];
    legs(0.085, G, G);
    s.loft([[0, 0, -0.02, 0.19, 0.16], [0, 0.25, 0, 0.21, 0.18], [0, 0.48, 0, 0.17, 0.15], [0, 0.62, 0, 0.11]], (b, side) => (b < -0.2 && Math.abs(side) < 0.75 ? P : G), { sides: 7 });
    arms(0.5, 0.42, 0.055, G, G);
    s.loft([[0, 0.66, -0.08, 0.09], [0, 0.72, 0.02, 0.12, 0.09], [0, 0.7, 0.16, 0.085, 0.055], [0, 0.68, 0.36, 0.07, 0.04], [0, 0.68, 0.46, 0.05, 0.03]], (b) => (b < -0.1 ? P : G), { sides: 6 });
    [-1, 1].forEach((k) => {
      s.loft([[k * 0.06, 0.77, 0.03, 0.036], [k * 0.06, 0.835, 0.03, 0.03]], (b, side, u) => (u > 0.5 ? [0.8, 0.6, 0.1] : G), { sides: 5 });
    });
    s.loft([[0, 0.05, -0.15, 0.09], [0.12, 0.02, -0.4, 0.05], [0.2, 0, -0.62, 0.01]], G, { sides: 6, flat: true });
    return s;
  }
  // Possum, raccoon or something in between: the light decides.
  const F = TINTED;
  legs(0.06, F, [0.1, 0.09, 0.09]);
  s.loft([[0, 0, 0, 0.16, 0.15], [0, 0.22, 0, 0.19, 0.17], [0, 0.42, 0, 0.12], [0, 0.48, 0, 0.08]], (b, side) => (b < -0.3 && Math.abs(side) < 0.6 ? [1.5, 1.45, 1.35] : F), { sides: 6 });
  arms(0.38, 0.36, 0.042, F, [0.16, 0.13, 0.12]);
  s.loft([[0, 0.46, -0.03, 0.09], [0, 0.56, 0, 0.13, 0.115], [0, 0.56, 0.1, 0.09, 0.08], [0, 0.53, 0.2, 0.04, 0.035], [0, 0.525, 0.24, 0.015]], (b, side, u) => (u > 0.4 ? [1.7, 1.6, 1.5] : F), { sides: 7 });
  [-1, 1].forEach((k) => {
    s.loft([[k * 0.09, 0.63, -0.02, 0.045, 0.015], [k * 0.11, 0.73, -0.03, 0.03, 0.01]], [0.12, 0.1, 0.1], { sides: 5 });
    s.loft([[k * 0.05, 0.6, 0.1, 0.02], [k * 0.055, 0.6, 0.135, 0.012]], [0.02, 0.02, 0.02], { sides: 4 });
  });
  s.loft([[0, 0.05, -0.14, 0.04], [-0.15, 0.02, -0.35, 0.03], [-0.1, 0.02, -0.56, 0.008]], F, { sides: 5, flat: true });
  return s;
}

const FURS = [0x8d8a84, 0x6f6a63, 0xa49c90, 0x5b4a3c];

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
        attribute vec3 raise;
        attribute vec2 beat;
        uniform float time;
        uniform float cheer;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float keen = clamp(cheer * 1.5 - beat.y * 0.55, 0.0, 1.0);
        float wave = 0.5 + 0.5 * sin(time * 8.0 + beat.x);
        transformed += raise * keen * (0.72 + 0.28 * wave);
        transformed.y += keen * abs(sin(time * 6.0 + beat.x)) * 0.2;
        transformed.x += sin(time * (1.1 + beat.y) + beat.x) * 0.045 * max(0.0, position.y);`);
  };
  const m = new Matrix4();
  const spin = new Matrix4();
  const tint = new Color();
  Object.entries(groups).forEach(([kind, list]) => {
    const shape = sitter(kind);
    const geometry = shape.geometry();
    geometry.setAttribute('raise', new BufferAttribute(new Float32Array(shape.tag.flat()), 3));
    const beat = new Float32Array(list.length * 2);
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach(([x, y, z, yaw], i) => {
      const size = 0.92 + rand() * 0.18;
      m.makeRotationY(yaw + (rand() - 0.5) * 0.4).scale({ x: size, y: size, z: size });
      m.premultiply(spin.makeTranslation(x + (rand() - 0.5) * 0.16, y, z));
      mesh.setMatrixAt(i, m);
      const tones = { person: TOPS, gator: [0xffffff, 0xd8d0b4, 0xb8c49a], furry: FURS }[kind];
      mesh.setColorAt(i, tint.setHex(tones[Math.floor(rand() * tones.length)]));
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
        float star = max(0.0, 1.0 - length(p)) + max(0.0, 0.3 - p.x * p.y * 9.0) * max(0.0, 1.0 - length(p));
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
