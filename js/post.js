// The picture as shot through an old lens: soft shade in the corners, bloom,
// shafts of sun, a little grain. For machines with room to spare; everything
// else draws straight to the screen and still gets the same colours.
import {
  AdditiveBlending, DepthTexture, HalfFloatType, LinearFilter, Mesh, NearestFilter, NoBlending, NoToneMapping, OrthographicCamera, PlaneGeometry, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderTarget,
} from '../vendor/three.module.min.js';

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

// How much sky each point can see, from the depth of its neighbours.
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
    float turn = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832;
    float reach = 0.9; // metres
    float size = min(0.22, reach / (m * lens.y * 2.0));
    float shut = 0.0;
    for (int i = 0; i < 12; i += 1) {
      float k = (float(i) + 0.5) / 12.0;
      float a = turn + float(i) * 2.39996;
      vec2 uv = vUv + vec2(cos(a) * lens.y / lens.x, sin(a)) * size * k;
      vec3 v = spot(uv, metres(uv)) - p;
      float far = dot(v, v);
      float bias = 0.012 + m * 0.0016;
      shut += max(0.0, (dot(v, n) - bias) / sqrt(far + 0.0004) - 0.08) * smoothstep(reach * reach, 0.0, far);
    }
    float open = clamp(1.0 - shut * 0.19, 0.0, 1.0);
    gl_FragColor = vec4(mix(open, 1.0, smoothstep(45.0, 80.0, m)), min(1.0, m / 80.0), 0.0, 1.0);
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

// Sky seen past the edges of things, dragged out from the sun.
const SHAFTS = `uniform sampler2D tDepth;
  uniform vec2 sun;
  uniform float aspect;
  varying vec2 vUv;
  void main() {
    vec2 way = (sun - vUv) / 26.0;
    vec2 uv = vUv + way * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
    float lit = 0.0;
    float keep = 1.0;
    for (int i = 0; i < 26; i += 1) {
      vec2 o = (uv - sun) * vec2(aspect, 1.0);
      lit += step(0.99999, texture2D(tDepth, uv).r) * keep * exp(-dot(o, o) * 5.0);
      keep *= 0.955;
      uv += way;
    }
    gl_FragColor = vec4(vec3(lit / 15.0), 1.0);
  }`;

const FINISH = `uniform sampler2D tMap, tShade, tBloom, tShafts;
  uniform vec3 beam;
  uniform float bloom, time, rush, dim;
  varying vec2 vUv;
  void main() {
    vec2 out1 = vUv - 0.5;
    float edge = dot(out1, out1);
    vec2 split = out1 * edge * (0.006 + rush * 0.03);
    vec3 c = vec3(texture2D(tMap, vUv + split).r, texture2D(tMap, vUv).g, texture2D(tMap, vUv - split).b);
    if (rush > 0.0) { // the edges smear at speed
      vec3 blur = c;
      for (int i = 1; i < 6; i += 1) blur += texture2D(tMap, vUv - out1 * edge * rush * 0.05 * float(i)).rgb;
      c = mix(c, blur / 6.0, smoothstep(0.06, 0.3, edge));
    }
    float shade = texture2D(tShade, vUv).r;
    c *= mix(vec3(1.0), pow(vec3(shade), vec3(1.0, 1.06, 1.12)), dim);
    c = mix(c, texture2D(tBloom, vUv).rgb, bloom) + beam * texture2D(tShafts, vUv).r;
    c *= 1.0 - smoothstep(0.14, 0.62, edge) * 0.42;
    gl_FragColor = vec4(c, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    float grain = fract(sin(dot(gl_FragCoord.xy + fract(time) * 91.7, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    gl_FragColor.rgb += grain * 0.034 * (1.0 - gl_FragColor.g * 0.6);
  }`;

export class Post {
  constructor(renderer) {
    this.renderer = renderer;
    const flat = (opts) => new WebGLRenderTarget(4, 4, { depthBuffer: false, minFilter: LinearFilter, ...opts });
    const depthTexture = new DepthTexture(4, 4, UnsignedIntType);
    depthTexture.minFilter = NearestFilter;
    depthTexture.magFilter = NearestFilter;
    this.main = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4, depthTexture });
    this.shade = [flat(), flat()];
    this.shafts = flat();
    this.down = Array.from({ length: LEVELS }, () => flat({ type: HalfFloatType }));
    this.up = Array.from({ length: LEVELS - 1 }, () => flat({ type: HalfFloatType }));
    const depth = { tDepth: depthTexture, near: new Vector2(), lens: new Vector2() };
    this.passes = {
      shade: pass(SHADE, { ...depth, texel: new Vector2() }),
      smooth: pass(SMOOTH, { tMap: null, step1: new Vector2() }),
      bright: pass(BRIGHT, { tMap: null, texel: new Vector2(), floor1: 0 }),
      widen: pass(WIDEN, { tMap: null, texel: new Vector2() }),
      add: pass(WIDEN, { tMap: null, texel: new Vector2() }, { blending: AdditiveBlending }),
      shafts: pass(SHAFTS, { tDepth: depthTexture, sun: new Vector2(), aspect: 1 }),
      finish: pass(FINISH, {
        tMap: this.main.texture, tShade: this.shade[0].texture, tBloom: this.up[0].texture, tShafts: this.shafts.texture, beam: new Vector3(), bloom: 0.1, time: 0, rush: 0, dim: 1,
      }),
    };
    this.size = new Vector2();
    this.sun = new Vector3();
    this.w = 0;
    this.h = 0;
  }

  resize() {
    const { x: w, y: h } = this.renderer.getDrawingBufferSize(this.size);
    if (w === this.w && h === this.h) return;
    Object.assign(this, { w, h });
    const at = (target, k) => target.setSize(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)));
    at(this.main, 1);
    this.shade.forEach((t) => at(t, 2));
    at(this.shafts, 4);
    this.down.forEach((t, i) => at(t, 2 ** (i + 1)));
    this.up.forEach((t, i) => at(t, 2 ** (i + 1)));
  }

  run(name, target) {
    this.renderer.setRenderTarget(target);
    this.renderer.render(this.passes[name].scene, flatCamera);
  }

  render(scene, camera, {
    sun, beam, time, rush,
  }) {
    const { renderer, passes: p } = this;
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
    p.shade.u.near.value.set(camera.near, camera.far);
    p.shade.u.lens.value.set(tall * camera.aspect, tall);
    p.shade.u.texel.value.set(1 / this.shade[0].width, 1 / this.shade[0].height);
    this.run('shade', this.shade[0]);
    [[1, 0], [0, 1]].forEach(([x, y], i) => {
      p.smooth.u.tMap.value = this.shade[i].texture;
      p.smooth.u.step1.value.set(x / this.shade[0].width, y / this.shade[0].height);
      this.run('smooth', this.shade[1 - i]);
    });

    let from = this.main;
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

    // Where the sun is on the screen, and whether it is worth drawing shafts.
    const s = this.sun.copy(sun).multiplyScalar(500).add(camera.position).project(camera);
    const ahead = s.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(s.x), Math.abs(s.y)) / 1.9) : 0;
    p.finish.u.beam.value.set(...beam).multiplyScalar(Math.min(1, ahead * 1.6));
    p.shafts.u.sun.value.set(s.x / 2 + 0.5, s.y / 2 + 0.5);
    p.shafts.u.aspect.value = camera.aspect;
    if (ahead > 0) this.run('shafts', this.shafts);

    renderer.toneMapping = toneMapping;
    p.finish.u.time.value = time;
    p.finish.u.rush.value = rush;
    this.run('finish', null);
    renderer.shadowMap.autoUpdate = shadows;
    renderer.info.autoReset = info;
  }
}
