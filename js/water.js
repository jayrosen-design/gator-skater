// Water, its banks, and what grows in the shallows.
import {
  DoubleSide, Mesh, MeshStandardMaterial, PlaneGeometry, Vector2, Vector3,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { place } from './buildings.js';
import { MIRROR } from './mirror.js';
import { mulberry, rippleTexture } from './textures.js';

// Whether a point lies inside a shoreline, given as a ring of [x, z].
export const within = (shore) => (x, z) => {
  let inside = false;
  for (let i = 0, j = shore.length - 1; i < shore.length; j = i, i += 1) {
    const [ax, az] = shore[i];
    const [bx, bz] = shore[j];
    if ((az > z) !== (bz > z) && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
};

// A sheet of moving water: `down` is its colour seen from above, `across` that
// of the sky in it. Left to the environment map alone it would mirror the haze.
// Close to the horizon it mirrors `bank`, a dark and uneven line of trees. Where
// the level has a real mirror at this height, that is what it shows instead.
export function surface(kit, {
  x, z, w, d, y, down, across, bank = [0.045, 0.055, 0.035],
}) {
  const mirror = kit.mirror && kit.mirror.heights.includes(y) ? kit.mirror : null;
  const ripples = kit.own(rippleTexture());
  ripples.repeat.set(w / 7, d / 4.75);
  const material = new MeshStandardMaterial({
    color: 0x1f4d4a, roughness: 0.09, envMapIntensity: 1.15, normalMap: ripples, normalScale: new Vector2(0.3, 0.3),
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { down: { value: new Vector3(...down) }, across: { value: new Vector3(...across) }, bank: { value: new Vector3(...bank) } }, mirror && mirror.uniforms);
    shader.fragmentShader = `uniform vec3 down, across, bank;\n${mirror ? MIRROR : ''}\n${shader.fragmentShader.replace('#include <opaque_fragment>', `
      float slant = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 2.6);
      vec3 off = (vec4(reflect(-normalize(vViewPosition), normal), 0.0) * viewMatrix).xyz;
      float round = atan(off.z, off.x);
      float trees = 0.3 + 0.07 * sin(round * 11.0) + 0.05 * sin(round * 27.0 + 1.0) + 0.03 * sin(round * 71.0);
      vec3 above = mix(across * (1.25 - 0.5 * off.y), bank, smoothstep(trees + 0.07, trees - 0.07, off.y));
      ${mirror ? `if (mirror.z > 0.5) {
        vec3 tip = (vec4(normal, 0.0) * viewMatrix).xyz;
        float away = length(vViewPosition);
        above = mirrored(vec2(tip.x, tip.z) * vec2(0.22, 0.4) / (1.0 + away * 0.03), clamp(away * 0.02, 0.0, 1.2));
        slant = 0.04 + 0.96 * pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.4);
      }` : ''}
      outgoingLight = mix(down, above, slant)
        + reflectedLight.directSpecular * 0.8 + reflectedLight.indirectSpecular * 0.3 + reflectedLight.directDiffuse * 0.25;
      #include <opaque_fragment>`)}`;
  };
  material.customProgramCacheKey = () => `water-${!!mirror}`;
  const mesh = new Mesh(new PlaneGeometry(w, d), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  kit.scene.add(mesh);
  if (mirror) mirror.add(mesh, y);
  kit.tick((time) => ripples.offset.set(time * 0.012, time * 0.007));
}

// Earth sloping under the surface all the way round.
export function banks(kit, shore, [cx, cz]) {
  place(kit.m, 0, 0, 0, 0);
  const bank = new Batch(3);
  shore.forEach((p, i) => {
    const q = shore[(i + 1) % shore.length];
    const inward = ([x, z]) => {
      const len = Math.hypot(cx - x, cz - z);
      return [x + ((cx - x) / len) * 1.6, -0.9, z + ((cz - z) / len) * 1.6];
    };
    const lip = ([x, z]) => [x - (cx - x) * 0.004, 0, z - (cz - z) * 0.004];
    bank.poly([lip(p), lip(q), inward(q), inward(p)], [0.42, 0.34, 0.24]);
  });
  kit.add(bank.mesh(new MeshStandardMaterial({
    map: kit.tex.stone, vertexColors: true, roughness: 1, side: DoubleSide,
  })), { shadow: false });
}

// Reeds and hyacinth in the shallows, lily pads further out.
export function shallows(kit, shore, [cx, cz], y, { reeds: thick = 26, pads = 240 } = {}) {
  const { m } = kit;
  const rand = mulberry(31);
  const wet = within(shore);
  const reeds = new Batch();
  const onDeck = (x, z) => kit.world.sample(x, z, {}).solid !== null;
  shore.forEach((p, i) => {
    const q = shore[(i + 1) % shore.length];
    for (let k = 0; k < (kit.high ? thick : thick / 2); k += 1) {
      const t = rand();
      const d = 0.8 + rand() * 1.8;
      const x = p[0] + (q[0] - p[0]) * t;
      const z = p[1] + (q[1] - p[1]) * t;
      const len = Math.hypot(cx - x, cz - z);
      const px = x + ((cx - x) / len) * d;
      const pz = z + ((cz - z) / len) * d;
      if (!onDeck(px, pz) && wet(px, pz)) {
        for (let j = 0; j < 3; j += 1) {
          const a = rand() * 6.28;
          const h = 0.9 + rand() * 0.9;
          const bx = px + (rand() - 0.5) * 0.4;
          const bz = pz + (rand() - 0.5) * 0.4;
          const lean = 0.12 + rand() * 0.25;
          reeds.poly([[bx - 0.02, -0.5, bz], [bx + 0.02, -0.5, bz], [bx + Math.cos(a) * lean, h, bz + Math.sin(a) * lean]], [0.25 + rand() * 0.12, 0.33, 0.11]);
          if (j === 0 && k % 3 === 0) m.wood.tube([[bx, h - 0.1, bz, 0.035], [bx, h + 0.16, bz, 0.035]], 6, [0.32, 0.18, 0.09]);
        }
      }
    }
  });
  const xs = shore.map((p) => p[0]);
  const zs = shore.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const z0 = Math.min(...zs);
  for (let i = 0; i < (kit.high ? pads : pads / 2); i += 1) {
    const x = x0 + rand() * (Math.max(...xs) - x0);
    const z = z0 + rand() * (Math.max(...zs) - z0);
    if (wet(x, z) && !onDeck(x, z) && Math.sin(x * 0.31) + Math.cos(z * 0.27) > 0.45) {
      const r = 0.2 + rand() * 0.26;
      const turn = rand() * 6.28;
      const rim = [];
      for (let k = 0; k <= 9; k += 1) {
        const a = turn + (k / 9) * 5.9;
        rim.push([x + Math.cos(a) * r, y + 0.015, z - Math.sin(a) * r]);
      }
      reeds.poly([[x, y + 0.015, z], ...rim], [0.2, 0.34, 0.12]);
    }
  }
  // Water hyacinth: rafts of cupped leaves with a violet spike here and there.
  const rafts = kit.high ? 26 : 13;
  for (let i = 0; i < rafts; i += 1) {
    const [p, q] = [shore[i % shore.length], shore[(i + 1) % shore.length]];
    const t = rand();
    const [sx, sz] = [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
    const len = Math.hypot(cx - sx, cz - sz);
    const d = 2.6 + rand() * 2.4;
    for (let k = 0; k < 16; k += 1) {
      const a = rand() * 6.28;
      const r = Math.sqrt(rand()) * 1.7;
      const x = sx + ((cx - sx) / len) * d + Math.cos(a) * r;
      const z = sz + ((cz - sz) / len) * d + Math.sin(a) * r;
      if (wet(x, z) && !onDeck(x, z)) {
        for (let j = 0; j < 5; j += 1) {
          const b = j * 1.26 + a;
          const [c, s] = [Math.cos(b), Math.sin(b)];
          const g = 0.3 + rand() * 0.12;
          reeds.poly([[x + c * 0.05, y, z + s * 0.05], [x + c * 0.2 - s * 0.1, y + 0.16, z + s * 0.2 + c * 0.1], [x + c * 0.3, y + 0.23, z + s * 0.3], [x + c * 0.2 + s * 0.1, y + 0.16, z + s * 0.2 - c * 0.1]], [g * 0.62, g, g * 0.34]);
        }
        if (k % 3 === 0) {
          [0, 1.57].forEach((b) => {
            const [c, s] = [Math.cos(b) * 0.06, Math.sin(b) * 0.06];
            reeds.poly([[x - c, y + 0.2, z - s], [x + c, y + 0.2, z + s], [x + c * 0.5, y + 0.44, z + s * 0.5], [x - c * 0.5, y + 0.44, z - s * 0.5]], [0.42, 0.33, 0.62]);
          });
        }
      }
    }
  }
  kit.add(reeds.mesh(new MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: DoubleSide })), { shadow: false });
}
