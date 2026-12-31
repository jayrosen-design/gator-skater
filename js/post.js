// The picture as shot through an old lens: soft shade in the corners, sunlight
// hanging in the air, a blur on whatever rushes past, bloom, a grade for each
// level and a little grain. For machines with room to spare; everything else
// draws straight to the screen and still gets the same faded film.
import {
  AdditiveBlending, DepthTexture, HalfFloatType, LinearFilter, Matrix4, Mesh, NearestFilter, NoBlending, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
} from '../vendor/three.module.min.js';
import { billows } from './sky.js';

const LEVELS = 5; // steps down in the bloom
const flatCamera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
const vertexShader = 'varying vec2 vUv;\nvoid main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';

const pass = (fragmentShader, uniforms, opts = {}) => {
  const material = new ShaderMaterial({
    vertexShader, fragmentShader, depthTest: false, depthWrite: false, blending: NoBlending, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), ...opts,
  });
  const scene = new Scene();
  const mesh = new Mesh(new PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { scene, material, u: material.uniforms };
};

// The same grain in every pass, which a blur four pixels wide takes out again.
const NOISE = 'fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))';

const DEPTH = `
  uniform sampler2D tDepth;
  uniform vec2 near; // near and far
  uniform vec2 lens; // tangent of half the view, across and up
  varying vec2 vUv;
  float metres(vec2 uv) {
    float d = texture2D(tDepth, uv).r;
    return near.x * near.y / (near.y - d * (near.y - near.x));
  }
  vec3 spot(vec2 uv, float m) { return vec3((uv * 2.0 - 1.0) * lens * m, -m); }
`;

// How much sky each point can see: along two lines through it, how far its
// neighbours rise on either side, and so how wide the gap between them is.
const SHADE = `${DEPTH}
  uniform vec2 texel;
  void main() {
    float m = metres(vUv);
    if (m > 80.0) { gl_FragColor = vec4(1.0, 1.0, 0.0, 1.0); return; }
    vec3 p = spot(vUv, m);
    vec2 ex = vec2(texel.x, 0.0);
    vec2 ey = vec2(0.0, texel.y);
    float l = metres(vUv - ex), r = metres(vUv + ex), d = metres(vUv - ey), u = metres(vUv + ey);
    vec3 dx = abs(l - m) < abs(r - m) ? p - spot(vUv - ex, l) : spot(vUv + ex, r) - p;
    vec3 dy = abs(d - m) < abs(u - m) ? p - spot(vUv - ey, d) : spot(vUv + ey, u) - p;
    vec3 n = normalize(cross(dx, dy));
    vec3 eye = normalize(-p);
    p += n * m * 0.0012;
    float turn = ${NOISE};
    float skip = fract(turn * 7.31 + 0.37);
    float reach = 1.5; // metres
    float size = min(0.3, reach / (m * lens.y * 2.0));
    float open = 0.0;
    for (int i = 0; i < 2; i += 1) {
      float a = (float(i) + turn) * 1.5708;
      vec3 way = vec3(cos(a), sin(a), 0.0);
      vec3 side = normalize(cross(way, eye));
      vec3 flatN = n - side * dot(n, side);
      float long1 = max(1e-4, length(flatN));
      vec3 over = way - eye * dot(way, eye);
      float lean = sign(dot(over, flatN)) * acos(clamp(dot(flatN, eye) / long1, -1.0, 1.0));
      vec2 rise = vec2(-1.0);
      for (int k = 0; k < 5; k += 1) {
        float s = (float(k) + skip) / 5.0;
        vec2 o = way.xy * vec2(lens.y / lens.x, 1.0) * (s * s + 0.004) * size;
        vec2 u1 = vUv + o, u2 = vUv - o;
        vec3 v1 = spot(u1, metres(u1)) - p, v2 = spot(u2, metres(u2)) - p;
        vec2 far = vec2(length(v1), length(v2)) + 1e-5;
        vec2 found = vec2(dot(v1, eye), dot(v2, eye)) / far;
        rise = max(rise, mix(vec2(-1.0), found, smoothstep(vec2(reach), vec2(reach * 0.45), far)));
      }
      vec2 h = lean + clamp(vec2(1.0, -1.0) * acos(clamp(rise, -1.0, 1.0)) - lean, -1.5708, 1.5708);
      vec2 gap = cos(lean) + 2.0 * h * sin(lean) - cos(2.0 * h - lean);
      open += long1 * 0.25 * (gap.x + gap.y);
    }
    gl_FragColor = vec4(mix(clamp(open * 0.5, 0.0, 1.0), 1.0, smoothstep(45.0, 80.0, m)), min(1.0, m / 80.0), 0.0, 1.0);
  }`;

const SMOOTH = `uniform sampler2D tMap;
  uniform vec2 step1;
  varying vec2 vUv;
  void main() {
    vec2 c = texture2D(tMap, vUv).rg;
    float sum = c.r;
    float all = 1.0;
    for (int i = -3; i <= 3; i += 1) {
      if (i == 0) continue;
      vec2 s = texture2D(tMap, vUv + step1 * float(i)).rg;
      float w = max(0.0, 1.0 - abs(s.g - c.g) * 90.0 / (0.15 + c.g * 3.0));
      sum += s.r * w;
      all += w;
    }
    gl_FragColor = vec4(sum / all, c.g, 0.0, 1.0);
  }`;

const BRIGHT = `uniform sampler2D tMap;
  uniform vec2 texel;
  uniform float floor1;
  varying vec2 vUv;
  vec3 at(vec2 o) { return min(texture2D(tMap, vUv + o * texel).rgb, vec3(12.0)); }
  void main() {
    vec3 c = at(vec2(0.0)) * 4.0 + at(vec2(-1.0)) + at(vec2(1.0)) + at(vec2(1.0, -1.0)) + at(vec2(-1.0, 1.0));
    c /= 8.0;
    float b = max(c.r, max(c.g, c.b));
    if (floor1 > 0.0) c *= max(0.0, b - floor1) / max(b, 0.001);
    gl_FragColor = vec4(c, 1.0);
  }`;

const WIDEN = `uniform sampler2D tMap;
  uniform vec2 texel;
  varying vec2 vUv;
  vec3 at(float x, float y) { return texture2D(tMap, vUv + vec2(x, y) * texel).rgb; }
  void main() {
    vec3 c = at(-2.0, 0.0) + at(2.0, 0.0) + at(0.0, -2.0) + at(0.0, 2.0) + (at(-1.0, -1.0) + at(1.0, -1.0) + at(-1.0, 1.0) + at(1.0, 1.0)) * 2.0;
    gl_FragColor = vec4(c / 12.0, 1.0);
  }`;

// Sunlight on whatever floats in the air: a walk from the eye to what it sees,
// asking the big shadow map all the way whether the sun gets there.
const AIR = `${DEPTH}
  precision highp sampler3D;
  uniform sampler2D tSun;
  uniform sampler3D tBlock;
  uniform mat4 toWorld, toSun;
  uniform vec3 sun;
  uniform float mist, time;
  void main() {
    float m = metres(vUv);
    vec3 ray = spot(vUv, 1.0);
    float slant = length(ray), end = min(m * slant, 64.0);
    vec3 way = (toWorld * vec4(ray / slant, 0.0)).xyz, eye = toWorld[3].xyz;
    vec3 a = (toSun * vec4(eye, 1.0)).xyz, b = (toSun * vec4(way, 0.0)).xyz;
    float turn = ${NOISE};
    float sum = 0.0;
    float was = 0.0;
    for (int i = 0; i < STEPS; i += 1) {
      float s = float(i + 1) / float(STEPS);
      float to = end * s * (0.35 + 0.65 * s);
      float t = mix(was, to, turn);
      vec3 p = a + b * t, w = eye + way * t;
      float lit = p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0 ? 1.0 : step(p.z - 0.0012, texture2D(tSun, p.xy).r);
      float drift = texture(tBlock, w * vec3(0.045, 0.09, 0.045) + vec3(time * 0.006, -time * 0.002, time * 0.004)).r;
      sum += lit * (to - was) * (0.35 + 1.5 * smoothstep(0.3, 0.75, drift)) * exp(-max(0.0, w.y) * 0.07 - t * 0.02);
      was = to;
    }
    float c = dot(way, sun);
    float phase = 0.05 + 0.34 / pow(1.36 - 1.2 * c, 1.5); // most of it goes straight on
    gl_FragColor = vec4(sum * mist * phase * 0.011, min(1.0, m / 80.0), 0.0, 1.0);
  }`;

// Shade and light in the air, laid over the picture. Both were worked out small,
// so each pixel takes them from the neighbours that are as far away as it is.
// Alpha marks whoever is on the board.
const LAY = `${DEPTH}
  uniform sampler2D tMap, tShade, tAir;
  uniform vec2 shadeSize, airSize;
  uniform vec3 beam, rider, riderUp;
  uniform float dim;
  float level(sampler2D map, vec2 size, float m) {
    vec2 at = vUv * size - 0.5;
    vec2 base = floor(at), f = at - base;
    float sum = 0.0, all = 0.0;
    for (int i = 0; i < 4; i += 1) {
      vec2 o = vec2(i & 1, i >> 1);
      vec2 uv = (base + o + 0.5) / size;
      vec2 k = mix(1.0 - f, f, o);
      float w = (k.x * k.y + 0.001) / (0.01 + abs(metres(uv) - m) / m);
      sum += texture2D(map, uv).r * w;
      all += w;
    }
    return sum / all;
  }
  void main() {
    vec4 c = texture2D(tMap, vUv);
    float m = metres(vUv);
    float open = level(tShade, shadeSize, m);
    // Only light from all round is lost in a corner; sunlight still gets in.
    vec3 shut = mix(vec3(open), pow(vec3(open), vec3(0.82, 0.95, 1.05)), 0.6);
    c.rgb *= mix(vec3(1.0), shut, dim * (0.12 + 0.88 * clamp(c.a, 0.0, 1.0)));
    if (beam.r > 0.0) c.rgb += beam * level(tAir, airSize, m);
    vec3 off = spot(vUv, m) - rider;
    gl_FragColor = vec4(c.rgb, smoothstep(1.7, 1.4, length(off)) * smoothstep(0.02, 0.06, dot(off, riderUp)));
  }`;

// What the shutter sees while it is open: every point smeared along the way it
// came since the last frame. The rider moves with the camera and stays sharp.
const SMEAR = `${DEPTH}
  uniform sampler2D tMap;
  uniform mat4 back;
  uniform vec3 shift;
  uniform float shutter;
  uniform vec2 size;
  void main() {
    vec4 c = texture2D(tMap, vUv);
    vec4 was = back * vec4(spot(vUv, metres(vUv)) - shift * c.a, 1.0);
    vec2 v = (vUv - (was.xy / was.w * 0.5 + 0.5)) * shutter;
    v *= min(1.0, 0.04 / max(1e-5, length(v)));
    if (length(v * size) > 1.0) {
      float turn = ${NOISE} - 0.5;
      vec3 sum = c.rgb;
      float all = 1.0;
      for (int i = 0; i < 9; i += 1) {
        vec4 s = texture2D(tMap, vUv + v * ((float(i) + 0.5 + turn) / 9.0 - 0.5));
        float w = 1.0 - abs(s.a - c.a);
        sum += s.rgb * w;
        all += w;
      }
      c.rgb = sum / all;
    }
    gl_FragColor = c;
  }`;

const FINISH = `uniform sampler2D tMap, tBloom;
  uniform vec3 shades, lights;
  uniform float bloom, time, rush, punch, color;
  varying vec2 vUv;
  void main() {
    vec2 out1 = vUv - 0.5;
    float edge = dot(out1, out1);
    vec2 split = out1 * edge * (0.006 + rush * 0.02);
    vec3 c = vec3(texture2D(tMap, vUv + split).r, texture2D(tMap, vUv).g, texture2D(tMap, vUv - split).b);
    c = mix(c, texture2D(tBloom, vUv).rgb, bloom);
    c *= 1.0 - smoothstep(0.14, 0.62, edge) * 0.42;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    // The grade: one tint for the shadows, one for the lights, then contrast and
    // colour, the strongest colours last.
    vec3 g = gl_FragColor.rgb;
    float l = dot(g, vec3(0.3, 0.59, 0.11));
    g += shades * (1.0 - l) * (1.0 - l) + lights * l * l;
    g = mix(g, g * g * (3.0 - 2.0 * g), punch);
    float vivid = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
    g = mix(vec3(dot(g, vec3(0.3, 0.59, 0.11))), g, 1.0 + (color - 1.0) * (1.0 - vivid));
    float grain = fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor.rgb = g + grain * 0.03 * (1.0 - g.g * 0.6);
  }`;

// How each level is graded unless it says otherwise.
const GRADE = {
  shades: [-0.01, 0.002, 0.014], lights: [0.012, 0.004, -0.012], punch: 0.2, color: 1.12,
};
const SHUTTER = 1 / 90; // seconds it stays open
const still = new Vector3();
const WHITE = new Vector3(1, 1, 1);

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    const flat = (opts) => new WebGLRenderTarget(4, 4, {
      depthBuffer: false, minFilter: LinearFilter, type: HalfFloatType, ...opts,
    });
    const depthTexture = new DepthTexture(4, 4, UnsignedIntType);
    depthTexture.minFilter = NearestFilter;
    depthTexture.magFilter = NearestFilter;
    this.main = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, depthTexture });
    this.laid = flat();
    this.smeared = flat();
    this.shade = [flat(), flat()];
    this.air = [flat(), flat()];
    this.down = Array.from({ length: LEVELS }, () => flat());
    this.up = Array.from({ length: LEVELS - 1 }, () => flat());
    const depth = { tDepth: depthTexture, near: new Vector2(), lens: new Vector2() };
    this.passes = {
      shade: pass(SHADE, { ...depth, texel: new Vector2() }),
      smooth: pass(SMOOTH, { tMap: null, step1: new Vector2() }),
      air: pass(AIR, {
        ...depth, tSun: null, tBlock: billows(), toWorld: new Matrix4(), toSun: new Matrix4(), sun: new Vector3(), mist: 0, time: 0,
      }, { defines: { STEPS: 24 } }),
      lay: pass(LAY, {
        ...depth, tMap: this.main.texture, tShade: this.shade[0].texture, tAir: this.air[0].texture, shadeSize: new Vector2(), airSize: new Vector2(), beam: new Vector3(), rider: new Vector3(), riderUp: new Vector3(), dim: 0.8,
      }),
      smear: pass(SMEAR, {
        ...depth, tMap: this.laid.texture, back: new Matrix4(), shift: new Vector3(), shutter: 1, size: new Vector2(),
      }),
      bright: pass(BRIGHT, { tMap: null, texel: new Vector2(), floor1: 0 }),
      widen: pass(WIDEN, { tMap: null, texel: new Vector2() }),
      add: pass(WIDEN, { tMap: null, texel: new Vector2() }, { blending: AdditiveBlending }),
      finish: pass(FINISH, {
        tMap: null, tBloom: this.up[0].texture, bloom: 0.1, time: 0, rush: 0, shades: new Vector3(), lights: new Vector3(), punch: 0, color: 1,
      }),
    };
    this.size = new Vector2();
    this.w = 0;
    this.h = 0;
    // The last frame: when it was, where the rider was, and what the camera saw.
    this.last = { time: -1, rider: new Vector3(), eye: new Vector3(), view: new Matrix4() };
  }

  resize() {
    const { x: w, y: h } = this.renderer.getDrawingBufferSize(this.size);
    if (w === this.w && h === this.h) return;
    Object.assign(this, { w, h });
    const at = (target, k) => target.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    [this.main, this.laid, this.smeared].forEach((t) => at(t, 1));
    this.shade.forEach((t) => at(t, 2));
    this.air.forEach((t) => at(t, 3));
    this.down.forEach((t, i) => at(t, 2 ** (i + 1)));
    this.up.forEach((t, i) => at(t, 2 ** (i + 1)));
  }

  run(name, target) {
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.passes[name].scene, flatCamera);
  }

  // Blurs the first of a pair, there and back again.
  soften(pair) {
    const { u } = this.passes.smooth;
    [[1, 0], [0, 1]].forEach(([x, y], i) => {
      u.tMap.value = pair[i].texture;
      u.step1.value.set(x / pair[0].width, y / pair[0].height);
      this.run('smooth', pair[1 - i]);
    });
  }

  // `light` is the sun and `mist` how much there is in the air for it to shine on.
  // `rider` has a position and an up. `detail` runs from 1 to 3.
  render(scene, camera, {
    light, mist = 0, time, rush = 0, grade, rider, blur, detail = 3,
  }) {
    const { renderer, passes: p, last } = this;
    this.resize();
    const info = renderer.info.autoReset;
    renderer.info.autoReset = false;
    renderer.info.reset();
    renderer.setRenderTarget(this.main);
    renderer.render(scene, camera);
    // Nothing from here on may redraw the shadow maps or tone the picture early.
    const shadows = renderer.shadowMap.autoUpdate;
    const { toneMapping } = renderer;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = NoToneMapping;

    const tall = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom;
    p.shade.u.near.value.set(camera.near, camera.far); // shared by every pass that reads the depth
    p.shade.u.lens.value.set(tall * camera.aspect, tall);
    p.shade.u.texel.value.set(1 / this.shade[0].width, 1 / this.shade[0].height);
    this.run('shade', this.shade[0]);
    this.soften(this.shade);

    const { beam } = p.lay.u;
    beam.value.set(0, 0, 0);
    if (mist && detail > 1 && light.shadow.map) {
      const { u } = p.air;
      u.tSun.value = light.shadow.map.depthTexture;
      u.toWorld.value.copy(camera.matrixWorld);
      u.toSun.value.copy(light.shadow.matrix);
      u.sun.value.copy(light.position).sub(light.target.position).normalize();
      u.mist.value = mist;
      u.time.value = time;
      this.run('air', this.air[0]);
      this.soften(this.air);
      beam.value.setFromColor(light.color).lerp(WHITE, 0.4).multiplyScalar(light.intensity);
    }
    p.lay.u.shadeSize.value.set(this.shade[0].width, this.shade[0].height);
    p.lay.u.airSize.value.set(this.air[0].width, this.air[0].height);
    const who = p.lay.u.rider.value;
    if (rider) {
      who.copy(rider.position).applyMatrix4(camera.matrixWorldInverse);
      p.lay.u.riderUp.value.set(0, 1, 0).applyQuaternion(rider.quaternion).transformDirection(camera.matrixWorldInverse);
    } else who.set(0, 0, 1e4);
    this.run('lay', this.laid);

    let from = this.laid;
    const since = time - last.time;
    const moved = last.eye.distanceTo(camera.position);
    if (blur && detail > 2 && since > 0 && since < 0.12 && moved < 40 * since + 0.2) { // and not a cut
      const { u } = p.smear;
      u.back.value.multiplyMatrices(last.view, camera.matrixWorld);
      u.shift.value.copy(rider ? rider.position : still).sub(last.rider).transformDirection(camera.matrixWorldInverse);
      u.shift.value.multiplyScalar(rider ? rider.position.distanceTo(last.rider) : 0);
      u.shutter.value = SHUTTER / since;
      u.size.value.set(this.w, this.h);
      this.run('smear', this.smeared);
      from = this.smeared;
    }
    if (since) {
      last.time = time;
      last.eye.copy(camera.position);
      last.view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      if (rider) last.rider.copy(rider.position);
    }
    p.finish.u.tMap.value = from.texture;

    this.down.forEach((to, i) => {
      p.bright.u.tMap.value = from.texture;
      p.bright.u.texel.value.set(0.5 / to.width, 0.5 / to.height);
      p.bright.u.floor1.value = i ? 0 : 0.35;
      this.run('bright', to);
      from = to;
    });
    for (let i = LEVELS - 2; i >= 0; i -= 1) {
      const to = this.up[i];
      p.widen.u.tMap.value = this.down[i].texture;
      p.widen.u.texel.value.set(0, 0);
      this.run('widen', to);
      p.add.u.tMap.value = from.texture;
      p.add.u.texel.value.set(0.5 / to.width, 0.5 / to.height);
      const { autoClear } = renderer;
      renderer.autoClear = false;
      this.run('add', to);
      renderer.autoClear = autoClear;
      from = to;
    }

    renderer.toneMapping = toneMapping;
    const tone = { ...GRADE, ...grade };
    p.finish.u.shades.value.set(...tone.shades);
    p.finish.u.lights.value.set(...tone.lights);
    p.finish.u.punch.value = tone.punch;
    p.finish.u.color.value = tone.color;
    p.finish.u.time.value = time;
    p.finish.u.rush.value = rush;
    this.run('finish', null);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.info.autoReset = info;
  }
}
