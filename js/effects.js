// Everything small that flies: dust, sparks, grass, water, paper and confetti in
// one pooled system, and the specks that hang in the air of each level. All of it
// stands in the level's own sun.
import {
  AddEquation, AdditiveBlending, BufferAttribute, BufferGeometry, CustomBlending, DynamicDrawUsage, InstancedBufferAttribute, InstancedBufferGeometry, Matrix4, Mesh, NormalBlending, OneFactor, OneMinusSrcAlphaFactor, Points, ShaderMaterial, Vector3, ZeroFactor,
} from '../vendor/three.module.min.js';
import { billows } from './sky.js';

// The sun as the level has it, for shaders of our own. Where the big shadow map
// can be read, each speck asks it whether it is in the light.
const sky = {
  tSun: { value: null }, toSun: { value: new Matrix4() }, asks: { value: 0 }, sun: { value: new Vector3(0, 1, 0) }, sunTone: { value: new Vector3(1, 1, 1) }, skyTone: { value: new Vector3(0.4, 0.4, 0.4) },
};
export function daylight(light, around, readable) {
  sky.sun.value.copy(light.position).sub(light.target.position).normalize();
  sky.sunTone.value.setFromColor(light.color).multiplyScalar(light.intensity / Math.PI);
  sky.skyTone.value.setFromColor(around.color).multiplyScalar(around.intensity / Math.PI).addScalar(0.12);
  const { map } = light.shadow;
  sky.asks.value = readable && map ? 1 : 0;
  sky.tSun.value = sky.asks.value ? map.depthTexture : null;
  sky.toSun.value.copy(light.shadow.matrix);
}
const SUNLIT = `
  uniform highp sampler2D tSun;
  uniform mat4 toSun;
  uniform float asks;
  float sunlit(vec3 at) {
    if (asks < 0.5) return 1.0;
    vec3 p = (toSun * vec4(at, 1.0)).xyz;
    return step(p.z - 0.001, textureLod(tSun, p.xy, 0.0).r);
  }`;

// What a thing is made of: how it is drawn, and how the air and the ground treat
// it. `drag` slows it, `bounce` is what the ground gives back, `rests` stay lying.
const KINDS = {
  puff: { drag: 2.6 },
  spark: { drag: 0.6, bounce: 0.42 },
  drop: { drag: 0.3 },
  ring: { drag: 0 },
  paper: { drag: 2.2, rests: true, spin: 9 },
  blade: { drag: 1.6, rests: true, spin: 14 },
};
const NAMES = Object.keys(KINDS);
const is = (name) => `(form.x > ${(NAMES.indexOf(name) - 0.5).toFixed(1)} && form.x < ${(NAMES.indexOf(name) + 0.5).toFixed(1)})`;

const VERTEX = `
  attribute vec3 at, going;
  attribute vec4 tint, form; // kind, size, age from 0 to 1, turn
  attribute vec2 more; // the ground below it, and a number of its own
  uniform vec3 sun, sunTone, skyTone;
  varying vec4 vTint;
  varying vec3 vSpot, vSun, vAll;
  varying vec2 vAt, vMore;
  varying float vKind;
  ${SUNLIT}
  void main() {
    vec2 q = position.xy;
    float size = form.y;
    float age = form.z;
    vec4 p = viewMatrix * vec4(at, 1.0);
    float high = at.y - more.x;
    vec3 n = vec3(0.0);
    if ${is('puff')} {
      size *= 0.8 + 2.4 * sqrt(age);
      float a = more.y * 6.283 + (more.y - 0.5) * age * 2.4;
      vec2 r = mat2(cos(a), sin(a), -sin(a), cos(a)) * q * size;
      p.xy += r;
      high += r.y;
    } else if (${is('spark')} || ${is('drop')}) {
      vec3 v = mat3(viewMatrix) * going;
      vec2 way = normalize(v.xy + vec2(1e-4, 1e-3));
      float long1 = size + length(v.xy) * (${is('spark')} ? 0.022 : 0.012);
      p.xy += way * q.y * long1 + vec2(way.y, -way.x) * q.x * size * (${is('spark')} ? 0.32 : 0.4);
    } else if ${is('ring')} {
      p = viewMatrix * vec4(at + vec3(q.x, 0.0, q.y) * size * (0.25 + 1.9 * sqrt(age)), 1.0);
    } else {
      float a = form.w, b = form.w * 0.63 + more.y * 6.283;
      vec3 side = vec3(cos(b), 0.0, sin(b));
      vec3 ahead = vec3(-sin(b) * cos(a), sin(a), cos(b) * cos(a));
      n = cross(ahead, side);
      p = viewMatrix * vec4(at + (side * q.x * (${is('blade')} ? 0.26 : 0.7) + ahead * q.y) * size, 1.0);
    }
    float bright = sunlit(at);
    vSun = sunTone * bright;
    vAll = skyTone;
    if (dot(n, n) > 0.0) {
      vAll += vSun * (0.25 + 0.75 * abs(dot(n, sun)));
      vSun = vec3(0.0);
    }
    vSpot = mat3(viewMatrix) * sun;
    vTint = tint;
    vAt = q;
    vMore = vec2(age, more.y);
    vKind = form.x;
    vTint.a *= ${is('puff')} ? smoothstep(-0.03, 0.12, high) : 1.0;
    gl_Position = projectionMatrix * p;
  }`;
const now = (name) => is(name).replace(/form\.x/g, 'vKind');
const FRAGMENT = `
  precision highp sampler3D;
  uniform sampler3D tBlock;
  varying vec4 vTint;
  varying vec3 vSpot, vSun, vAll;
  varying vec2 vAt, vMore;
  varying float vKind;
  void main() {
    float r = length(vAt);
    float a = vTint.a;
    float glows = 0.0;
    vec3 c = vTint.rgb;
    if ${now('puff')} {
      if (r > 1.0) discard;
      // A ball of dust with ragged edges, bright on the side of the sun, that
      // comes apart as it ages.
      float lumps = texture(tBlock, vec3(vAt * 0.3 + vMore.y * 7.0, vMore.y + vMore.x * 0.22)).r;
      a *= smoothstep(1.0, 0.25, r) * smoothstep(0.1 + vMore.x * 0.5, 0.5 + vMore.x * 0.5, lumps + (1.0 - r) * 0.45);
      vec3 n = vec3(vAt + (lumps - 0.5) * 0.8, sqrt(1.0 - r * r));
      c *= vAll + vSun * (0.35 + 0.65 * clamp(dot(normalize(n), vSpot) * 0.6 + 0.4, 0.0, 1.0));
    } else if ${now('spark')} {
      // White at the head, and cooling as it goes.
      float k = smoothstep(1.0, 0.0, abs(vAt.x)) * smoothstep(-1.0, 0.7, vAt.y) * smoothstep(1.0, 0.8, vAt.y);
      c = mix(vec3(1.0, 0.86, 0.6), c, smoothstep(0.0, 0.5, vMore.x)) * mix(9.0, 2.0, vMore.x);
      a *= k;
      glows = 1.0;
    } else if ${now('drop')} {
      if (r > 1.0) discard;
      c = c * (vAll + vSun * 0.5) + (vAll + vSun) * smoothstep(0.5, 0.0, length(vAt - vec2(0.25, 0.4)));
      a *= smoothstep(1.0, 0.5, r);
    } else if ${now('ring')} {
      a *= smoothstep(0.14, 0.0, abs(r - 0.84)) + 0.5 * smoothstep(0.1, 0.0, abs(r - 0.56));
      c *= vAll + vSun * 0.6;
    } else {
      if ${now('blade')} { if (abs(vAt.x) > 1.0 - vAt.y * vAt.y) discard; }
      c *= vAll;
    }
    if (a < 0.004) discard;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - glows));
  }`;

export class Effects {
  // `rich` for machines that can throw up twice as much.
  constructor(rich = false) {
    this.rich = rich;
    this.max = rich ? 900 : 360;
    const { max } = this;
    const g = new InstancedBufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    const lay = (name, n) => {
      const a = new InstancedBufferAttribute(new Float32Array(max * n), n);
      a.setUsage(DynamicDrawUsage);
      g.setAttribute(name, a);
      return a.array;
    };
    this.at = lay('at', 3);
    this.going = lay('going', 3);
    this.tint = lay('tint', 4);
    this.form = lay('form', 4);
    this.more = lay('more', 2);
    g.instanceCount = 0;
    this.life = new Float32Array(max);
    this.span = new Float32Array(max).fill(1);
    this.fall = new Float32Array(max);
    this.start = new Float32Array(max);
    this.points = new Mesh(g, new ShaderMaterial({
      uniforms: { ...sky, tBlock: { value: billows() } },
      transparent: true,
      depthWrite: false,
      blending: CustomBlending,
      blendEquation: AddEquation,
      blendSrc: OneFactor,
      blendDst: OneMinusSrcAlphaFactor,
      blendSrcAlpha: ZeroFactor,
      blendDstAlpha: OneFactor,
      vertexShader: VERTEX,
      fragmentShader: FRAGMENT,
      side: 2,
    }));
    this.points.frustumCulled = false;
    this.next = 0;
  }

  // `p.y` is taken for the ground, unless `floor` says otherwise.
  emit(count, p, {
    kind = 'puff', color, spread = 1, up = 1, size = 0.1, life = 0.5, gravity = 6, along = null, alpha = 1, wide = 0.3, floor = p.y,
  }) {
    const many = this.rich ? Math.ceil(count * 1.8) : count;
    for (let n = 0; n < many; n += 1) {
      const i = this.next;
      this.next = (this.next + 1) % this.max;
      const c = Array.isArray(color[0]) ? color[n % color.length] : color;
      this.at.set([p.x + (Math.random() - 0.5) * wide, p.y + 0.01 + Math.random() * 0.12, p.z + (Math.random() - 0.5) * wide], i * 3);
      this.going.set([
        (Math.random() - 0.5) * spread + (along ? along.x : 0),
        Math.random() * up + (along ? along.y : 0),
        (Math.random() - 0.5) * spread + (along ? along.z : 0),
      ], i * 3);
      this.tint.set([c[0], c[1], c[2], alpha], i * 4);
      this.start[i] = alpha;
      this.life[i] = life * (0.6 + Math.random() * 0.6);
      this.span[i] = this.life[i];
      this.fall[i] = gravity;
      this.form.set([NAMES.indexOf(kind), size * (0.6 + Math.random() * 0.8), 0, Math.random() * 6.283], i * 4);
      this.more.set([floor, Math.random()], i * 2);
    }
  }

  update(dt) {
    const {
      at, going, form, more, life, span,
    } = this;
    let last = 0;
    for (let i = 0; i < this.max; i += 1) {
      if (life[i] > 0) {
        life[i] -= dt;
        last = i + 1;
        const { drag, bounce, rests, spin = 0 } = KINDS[NAMES[form[i * 4]]];
        const slow = Math.exp(-drag * dt);
        going[i * 3 + 1] -= this.fall[i] * dt;
        for (let k = 0; k < 3; k += 1) {
          going[i * 3 + k] *= slow;
          at[i * 3 + k] += going[i * 3 + k] * dt;
        }
        const under = more[i * 2] + 0.012 - at[i * 3 + 1];
        const lies = under > 0 && rests;
        if (!lies) form[i * 4 + 3] += spin * dt;
        if (under > 0 && (bounce || rests)) {
          at[i * 3 + 1] += under;
          if (lies) {
            going.fill(0, i * 3, i * 3 + 3);
            const flat = Math.round(form[i * 4 + 3] / Math.PI) * Math.PI;
            form[i * 4 + 3] += (flat - form[i * 4 + 3]) * Math.min(1, dt * 14);
          } else going[i * 3 + 1] *= -bounce;
        }
        const old = 1 - Math.max(0, life[i]) / span[i];
        form[i * 4 + 2] = old;
        this.tint[i * 4 + 3] = this.start[i] * Math.min(1, (1 - old) * (rests ? 4 : 1.6));
      } else form[i * 4 + 1] = 0;
    }
    const { geometry } = this.points;
    geometry.instanceCount = last;
    this.points.visible = last > 0;
    ['at', 'going', 'tint', 'form', 'more'].forEach((k) => {
      geometry.attributes[k].needsUpdate = true;
    });
  }
}

// What hangs in the air: [colour, size, opacity, fall, glows].
const AIR = {
  dust: [[1, 0.92, 0.74], 0.028, 0.7, 0.02, true],
  leaf: [[0.42, 0.33, 0.14], 0.085, 0.95, 0.35, false],
  firefly: [[1.5, 1.7, 0.5], 0.06, 1, 0, true],
  mist: [[0.86, 0.92, 0.88], 0.05, 0.4, 0.05, true],
};
const ROOM = 18; // metres of air around the camera that hold any

// Specks that drift past the camera. They live in a box that wraps round it,
// so there is always the same handful, and only the graphics card moves them.
// Dust is only to be seen where the sun is on it.
export class Motes {
  constructor(count) {
    const g = new BufferGeometry();
    const at = Float32Array.from({ length: count * 3 }, () => Math.random());
    g.setAttribute('position', new BufferAttribute(at, 3));
    this.uniforms = {
      time: { value: 0 }, tint: { value: AIR.dust[0] }, look: { value: [0.03, 0.5, 0.02, 0] }, tall: { value: 600 }, leafy: { value: 0 }, ...sky,
    };
    this.material = new ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float time, tall, leafy;
        uniform vec4 look; // size, opacity, fall, blink
        varying float lit;
        varying vec3 way; // how a leaf is turned, and how far it is tipped
        ${SUNLIT}
        void main() {
          vec3 seed = position;
          vec3 p = position * ${ROOM}.0;
          p += vec3(sin(time * 0.31 + seed.y * 40.0) * 0.8 + time * 0.12, sin(time * 0.43 + seed.x * 40.0) * 0.3 - time * look.z, cos(time * 0.27 + seed.z * 40.0) * 0.8);
          p = mod(p - cameraPosition, ${ROOM}.0) - ${(ROOM / 2).toFixed(1)} + cameraPosition;
          vec4 eye = viewMatrix * vec4(p, 1.0);
          float d = length(eye.xyz);
          lit = look.y * smoothstep(${(ROOM / 2).toFixed(1)}, ${(ROOM / 4).toFixed(1)}, d) * smoothstep(0.4, 1.4, d);
          lit *= mix(0.55 + 0.45 * sin(time * 1.3 + seed.x * 60.0), smoothstep(0.2, 0.9, sin(time * 1.6 + seed.x * 60.0)), look.w);
          if (look.w < 0.5) lit *= mix(leafy > 0.5 ? 0.6 : 0.1, 1.0, sunlit(p));
          float a = time * (0.6 + seed.y) + seed.z * 40.0;
          way = vec3(cos(a), sin(a), 0.25 + 0.75 * abs(sin(time * (1.1 + seed.x) + seed.y * 30.0)));
          gl_PointSize = look.x * tall / max(0.3, -eye.z);
          gl_Position = projectionMatrix * eye;
        }`,
      fragmentShader: `
        uniform vec3 tint;
        uniform float leafy;
        varying float lit;
        varying vec3 way;
        void main() {
          vec2 q = gl_PointCoord * 2.0 - 1.0;
          float shape = smoothstep(1.0, 0.1, length(q));
          if (leafy > 0.5) {
            q = vec2(dot(q, way.xy), dot(q, vec2(-way.y, way.x)) / way.z);
            shape = step(abs(q.y), 0.42 * (1.0 - q.x * q.x)) * (0.75 + 0.25 * smoothstep(0.0, 0.1, abs(q.y)));
          }
          gl_FragColor = vec4(tint, lit * shape);
        }`,
    });
    this.points = new Points(g, this.material);
    this.points.frustumCulled = false;
  }

  suit(kind) {
    const [tint, size, opacity, fall, glows] = AIR[kind];
    this.uniforms.tint.value = tint;
    this.uniforms.look.value = [size, opacity, fall, kind === 'firefly' ? 1 : 0];
    this.uniforms.leafy.value = kind === 'leaf' ? 1 : 0;
    this.material.blending = glows ? AdditiveBlending : NormalBlending;
  }

  update(time, tall) {
    this.uniforms.time.value = time;
    this.uniforms.tall.value = tall;
  }
}
