// Turns the collision world into something to look at: ground, sky, light,
// skate obstacles, landmarks and trees.
import {
  BackSide, BufferGeometry, BufferAttribute, Color, DataTexture, DirectionalLight, DoubleSide,
  CanvasTexture, Fog, HalfFloatType, HemisphereLight, InstancedMesh, LinearFilter, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshStandardMaterial, Object3D, OrthographicCamera, PlaneGeometry, PMREMGenerator,
  RGBAFormat, Scene, ShaderChunk, ShaderMaterial, SphereGeometry, SRGBColorSpace, Vector3, WebGLRenderTarget,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { place } from './buildings.js';
import { drawCeilings, drawWalls } from './interiors.js';
import { mulberry, signTexture } from './textures.js';
import {
  drawTags, fadeFilm, sunHaze, weather,
} from './wear.js';
import { drawWays } from './ways.js';
import { LIP_ANGLE } from './world.js';

// Light and sky. A map may override any of these.
const DAY = {
  sun: [-0.58, 0.62, 0.53],
  light: 0xffdcae,
  strength: 3.7,
  above: 0xbcd3f2,
  below: 0x6d6a4e,
  ambient: 1.05,
  haze: 0xcdc6b4,
  fog: [70, 420],
  low: [0.78, 0.74, 0.64], // sky at the horizon
  high: [0.2, 0.32, 0.45], // sky overhead
  glow: [1, 0.86, 0.66],
  clouds: [[0.52, 0.57, 0.66], [1.22, 1.14, 1.02]],
  exposure: 1.02,
};
const FIELD = 150; // metres covered by the ground mask
const FLUSH = new Set(['none', 'ground', 'bleachers']); // no contact shadow

// Two shadow maps share one sun. The first holds the whole campus and is drawn
// once; the second is a small, sharp one that follows the gator every frame.
let patched = false;
function patchSunShadows() {
  if (patched) return;
  patched = true;
  const chunk = ShaderChunk.lights_fragment_begin;
  const start = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )');
  const end = chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (start < 0 || end < 0) throw new Error('Unexpected three.js light shader');
  const block = chunk.slice(start, end).replace(
    /RE_Direct\( directLight[^;]+;/,
    `#if ( UNROLLED_LOOP_INDEX == 0 )
      #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
      directionalLightShadow = directionalLightShadows[ 1 ];
      directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ 1 ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ 1 ] ) : 1.0;
      #endif
      $&
    #endif`,
  );
  ShaderChunk.lights_fragment_begin = chunk.slice(0, start) + block + chunk.slice(end);
}

const SKY_FRAGMENT = `
  varying vec2 vUv;
  uniform vec3 sun, low, high, glow, cloudDark, cloudLit;
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float s = 0.0, a = 0.5;
    for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= 0.5; }
    return s;
  }
  float cloud(vec2 p) { return smoothstep(0.5, 0.74, fbm(p) + 0.12 * noise(p * 0.35)); }
  void main() {
    float phi = vUv.x * 6.2831853, theta = (1.0 - vUv.y) * 3.14159265;
    vec3 d = vec3(-cos(phi) * sin(theta), cos(theta), sin(phi) * sin(theta));
    float up = max(d.y, 0.0);
    float toSun = max(dot(d, sun), 0.0);
    vec3 col = mix(low, high, pow(up, 0.52));
    col = mix(col, glow, pow(toSun, 5.0) * 0.4 * (1.0 - up * 0.5));
    col += glow * (pow(toSun, 60.0) * 0.5 + pow(toSun, 900.0) * 7.0);
    if (d.y > 0.015) {
      vec2 p = d.xz / (d.y + 0.16) * 1.55 + vec2(4.3, 1.7);
      float c = cloud(p);
      float lit = clamp(c - cloud(p + sun.xz * 0.16) + 0.62, 0.0, 1.0);
      vec3 body = mix(cloudDark, cloudLit, lit);
      col = mix(col, body, c * smoothstep(0.015, 0.16, d.y) * 0.92);
    }
    col = mix(col, low * vec3(0.45, 0.45, 0.31), smoothstep(0.0, -0.08, d.y));
    gl_FragColor = vec4(col, 1.0);
  }`;

function buildSky(renderer, scene, mood) {
  const target = new WebGLRenderTarget(2048, 1024, {
    type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false,
  });
  const paint = new ShaderMaterial({
    uniforms: {
      sun: { value: mood.sun },
      low: { value: new Vector3(...mood.low) },
      high: { value: new Vector3(...mood.high) },
      glow: { value: new Vector3(...mood.glow) },
      cloudDark: { value: new Vector3(...mood.clouds[0]) },
      cloudLit: { value: new Vector3(...mood.clouds[1]) },
    },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: SKY_FRAGMENT,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new Mesh(new PlaneGeometry(2, 2), paint);
  quad.frustumCulled = false;
  const canvasScene = new Scene();
  canvasScene.add(quad);
  renderer.setRenderTarget(target);
  renderer.render(canvasScene, new OrthographicCamera(-1, 1, 1, -1, 0, 1));
  renderer.setRenderTarget(null);
  quad.geometry.dispose();
  paint.dispose();

  const dome = new Mesh(
    new SphereGeometry(600, 32, 20),
    new MeshBasicMaterial({
      map: target.texture, side: BackSide, fog: false, depthWrite: false,
    }),
  );
  dome.renderOrder = -1;
  const envScene = new Scene();
  envScene.add(dome.clone());
  const pmrem = new PMREMGenerator(renderer);
  const env = pmrem.fromScene(envScene, 0, 1, 1000);
  scene.environment = env.texture;
  scene.environmentIntensity = 0.5;
  pmrem.dispose();
  scene.add(dome);
  return { dome, targets: [target, env] };
}

// Cards are lit by their stored normals on both sides, or half would go black.
// `sway` is how far, in metres, a breeze moves the tips.
const breeze = { value: 0 };
const twoSided = (material, sway = 0) => {
  material.side = DoubleSide;
  material.onBeforeCompile = (shader) => {
    if (sway) {
      shader.uniforms.breeze = breeze;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float breeze;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          {
            vec3 root = (instanceMatrix * vec4(position, 1.0)).xyz;
            float gust = 0.6 + 0.4 * sin(breeze * 0.37 + root.x * 0.05);
            transformed.xz += ${sway.toFixed(3)} * gust * vec2(sin(breeze * 1.7 + root.x * 0.9 + root.y * 1.3), cos(breeze * 1.3 + root.z * 0.8 + root.y)) * ${sway < 0.04 ? 'position.y * 9.0' : '1.0'};
          }`);
    }
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
  };
  material.customProgramCacheKey = () => `leafy-${sway}`;
  return material;
};

// Drawing tools in world metres, for the ground textures of each map.
function brush(g, size) {
  const px = size / FIELD;
  const X = (x) => (x + FIELD / 2) * px;
  const L = (m) => m * px;
  const path = (points) => {
    g.beginPath();
    points.forEach(([x, z], i) => (i ? g.lineTo(X(x), X(z)) : g.moveTo(X(x), X(z))));
  };
  return {
    g,
    X,
    L,
    rect(x0, z0, x1, z1, color) {
      g.fillStyle = color;
      g.fillRect(X(x0), X(z0), L(x1 - x0), L(z1 - z0));
    },
    line(points, width, color) {
      g.strokeStyle = color;
      g.lineWidth = L(width);
      path(points);
      g.stroke();
    },
    shape(points, color) {
      g.fillStyle = color;
      path(points);
      g.fill();
    },
    disc(x, z, r, color) {
      g.fillStyle = color;
      g.beginPath();
      g.arc(X(x), X(z), L(r), 0, 7);
      g.fill();
    },
    text(string, x, z, height, yaw, color, font = 'Georgia, serif') {
      g.save();
      g.translate(X(x), X(z));
      g.rotate(-yaw);
      g.font = `700 ${L(height)}px ${font}`;
      g.fillStyle = color;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(string, 0, 0);
      g.restore();
    },
  };
}

// Red = grass, green = brick pavers, rest = concrete; blue holds the ambient
// occlusion and alpha is clear where there is water instead of ground.
function paintMask(map, world, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const { X, L } = brush(g, size);
  map.mask({
    ...brush(g, size), GRASS: '#ff0000', BRICK: '#00ff00', CONC: '#000000', WATER: '#0000ff',
  });
  const color = g.getImageData(0, 0, size, size).data;

  // Soft contact darkening round everything that stands on the ground.
  g.fillStyle = '#fff';
  g.fillRect(0, 0, size, size);
  const smudge = (x, z, w, d, yaw, blur, strength) => {
    g.save();
    g.shadowColor = `rgba(0,0,0,${strength})`;
    g.shadowBlur = L(blur);
    g.translate(X(x), X(z));
    g.rotate(-yaw);
    g.fillStyle = `rgba(0,0,0,${strength})`;
    g.fillRect(-L(w) / 2, -L(d) / 2, L(w), L(d));
    g.restore();
  };
  world.solids.forEach((s) => {
    if (s.look === 'wall') smudge(s.x, s.z, s.w, s.d, s.yaw, 2.2, 0.7);
    else if (!FLUSH.has(s.look)) {
      const tall = s.top > 5 + world.grade && s.w > 2;
      smudge(s.x, s.z, s.w, s.d, s.yaw, tall ? 5 : 1.4, tall ? 0.75 : 0.5);
    }
  });
  world.props.forEach((p) => {
    if (p.kind === 'oak') {
      smudge(p.x, p.z, 1, 1, 0, 2, 0.8);
      smudge(p.x, p.z, 5, 5, 0.6, 9, 0.35);
    }
  });
  const ao = g.getImageData(0, 0, size, size).data;
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = color[i];
    data[i + 1] = color[i + 1];
    data[i + 2] = ao[i];
    data[i + 3] = 255 - color[i + 2];
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.minFilter = LinearFilter;
  tex.magFilter = LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Painted markings and floors that lie on the ground: colour and coverage.
function paintDecals(map, size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  map.paint(brush(canvas.getContext('2d'), size));
  const decals = new CanvasTexture(canvas);
  decals.flipY = false;
  decals.premultiplyAlpha = true;
  decals.colorSpace = SRGBColorSpace;
  decals.anisotropy = 8;
  return decals;
}

function buildGround(map, world, tex, scene, high) {
  const mask = paintMask(map, world, high ? 2048 : 1024);
  const decals = map.paint ? paintDecals(map, high ? 4096 : 2048) : null;
  const material = new MeshLambertMaterial();
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tMask: { value: mask },
      tDecals: { value: decals },
      tGrass: { value: tex.grass },
      tBrick: { value: tex.pavers.map },
      tConcrete: { value: tex.concrete },
      tWear: { value: tex.wear },
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position.xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec2 vGround;
        uniform sampler2D tMask, tGrass, tBrick, tConcrete, tDecals, tWear;`)
      .replace('#include <map_fragment>', `
        vec2 w = vGround;
        vec4 mask = texture2D(tMask, w / ${FIELD.toFixed(1)} + 0.5);
        if (max(abs(w.x), abs(w.y)) > ${(FIELD / 2 - 0.2).toFixed(1)}) mask = vec4(1.0, 0.0, 1.0, 1.0);
        if (mask.a < 0.5) discard;
        float macro = texture2D(tGrass, w / 47.0).g * 1.6 + texture2D(tConcrete, w / 61.0).g * 0.5;
        vec3 turf = texture2D(tGrass, w / 2.9).rgb * mix(vec3(1.0, 0.9, 0.72), vec3(1.1, 1.14, 0.98), clamp(macro * 1.6 - 0.25, 0.0, 1.0)) * 1.25;
        vec3 paving = texture2D(tConcrete, w / 4.0).rgb;
        paving = mix(paving, texture2D(tBrick, w / 2.0).rgb, smoothstep(0.35, 0.65, mask.g));
        paving *= 0.82 + macro * 0.32;
        // Skated grey, stained, and worn through to the dirt.
        vec3 near = texture2D(tWear, w / 5.3).rgb;
        vec3 far = texture2D(tWear, w / 27.0).rgb;
        paving *= (0.62 + 0.66 * far.b) * (1.0 - 0.66 * near.g);
        paving = mix(paving, paving * vec3(0.42, 0.39, 0.37), smoothstep(0.6, 0.65, near.r * 0.7 + far.r * 0.3) * 0.75);
        float bald = smoothstep(0.5, 0.62, far.r * 0.7 + near.b * 0.3);
        turf = mix(turf, vec3(0.3, 0.235, 0.155) * (0.55 + near.b * 0.9), bald * 0.85);
        vec3 ground = mix(paving, turf, smoothstep(0.35, 0.65, mask.r));
        ${decals ? `vec4 decal = texture2D(tDecals, w / ${FIELD.toFixed(1)} + 0.5);
        // Thin painted lines flake off; whole painted floors only get grubby.
        float laid = smoothstep(0.55, 0.95, texture2D(tDecals, w / ${FIELD.toFixed(1)} + 0.5, 5.0).a);
        decal *= 1.0 - (1.0 - laid) * (1.0 - (1.0 - 0.85 * smoothstep(0.52, 0.6, near.r)) * (1.0 - 0.5 * near.g));
        decal.rgb *= mix(1.0, (0.66 + 0.6 * far.b) * (1.0 - 0.45 * near.g), laid);
        ground = ground * (1.0 - decal.a) + decal.rgb * (0.8 + texture2D(tConcrete, w / 1.7).g * 0.36);` : ''}
        diffuseColor.rgb = ground * mix(0.32, 1.0, mask.b);`);
  };
  // One sheet for the whole world, or several at the heights a map asks for.
  const sheets = new Batch();
  (world.terrain || [[-450, -450, 450, 450, 0]]).forEach(([x0, z0, x1, z1, y]) => {
    sheets.poly([[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]]);
  });
  const mesh = new Mesh(sheets.geometry(), material);
  mesh.receiveShadow = true;
  scene.add(mesh);
  return [mask, decals].filter(Boolean);
}

// ------------------------------------------------------------- obstacles
function drawQuarter(m, s) {
  const steps = 16;
  const hw = s.w / 2;
  const skin = m[s.mat];
  const h = s.top - s.base;
  place(m, s.x, s.base, s.z, s.yaw);
  const at = (i) => {
    const a = (i / steps) * LIP_ANGLE;
    return [-s.d / 2 + s.r * Math.sin(a), s.r * (1 - Math.cos(a))];
  };
  for (let i = 0; i < steps; i += 1) {
    const [z0, y0] = at(i);
    const [z1, y1] = at(i + 1);
    const v0 = (i / steps) * s.r * LIP_ANGLE * 0.42;
    const v1 = ((i + 1) / steps) * s.r * LIP_ANGLE * 0.42;
    const u = s.w * 0.42;
    skin.poly([[hw, y0, z0], [-hw, y0, z0], [-hw, y1, z1], [hw, y1, z1]], 1, [[u, v0], [0, v0], [0, v1], [u, v1]]);
    [1, -1].forEach((k) => {
      const pts = [[k * hw, 0, z0], [k * hw, 0, z1], [k * hw, y1, z1], [k * hw, y0, z0]];
      skin.poly(k > 0 ? pts.reverse() : pts, 0.62);
    });
  }
  m.steel.tube([[-hw, h + 0.02, s.d / 2 - 0.02, 0.045], [hw, h + 0.02, s.d / 2 - 0.02, 0.045]], 8, 1.1);
}

function drawRamp(m, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const skin = s.mat === 'wall' ? m.brick : m[s.mat];
  place(m, s.x, 0, s.z, s.yaw);
  skin.poly([[hw, s.base, -hd], [-hw, s.base, -hd], [-hw, s.top, hd], [hw, s.top, hd]]);
  skin.poly([[-hw, 0, hd], [hw, 0, hd], [hw, s.top, hd], [-hw, s.top, hd]], 0.7);
  skin.poly([[-hw, 0, -hd], [-hw, 0, hd], [-hw, s.top, hd], [-hw, s.base, -hd]], 0.7);
  skin.poly([[hw, 0, hd], [hw, 0, -hd], [hw, s.base, -hd], [hw, s.top, hd]], 0.7);
  if (s.base > 0) skin.poly([[hw, 0, -hd], [-hw, 0, -hd], [-hw, s.base, -hd], [hw, s.base, -hd]], 0.8);
  if (s.mat === 'wall') {
    m.stone.bar([0, s.base + 0.02, -hd], [0, s.top + 0.02, hd], s.w + 0.1, 0.1);
  }
}

function drawStairs(m, s) {
  const rise = (s.top - s.base) / s.steps;
  const run = s.d / s.steps;
  place(m, s.x, 0, s.z, s.yaw);
  for (let i = 0; i < s.steps; i += 1) {
    const y = s.base + rise * (i + 0.5);
    const z = -s.d / 2 + run * i;
    m.stone.poly([[s.w / 2, y - rise, z], [-s.w / 2, y - rise, z], [-s.w / 2, y, z], [s.w / 2, y, z]], 0.62);
    m.stone.poly([[-s.w / 2, y, z + run], [s.w / 2, y, z + run], [s.w / 2, y, z], [-s.w / 2, y, z]], [0.86, 0.86, 1, 1]);
  }
}

function drawPyramid(m, s) {
  const w = s.w / 2;
  const d = s.d / 2;
  const iw = w - s.run;
  const id = d - s.run;
  const t = s.top - s.base;
  place(m, s.x, s.base, s.z, s.yaw);
  const b = m[s.mat];
  b.poly([[-w, 0, d], [w, 0, d], [iw, t, id], [-iw, t, id]]);
  b.poly([[w, 0, -d], [-w, 0, -d], [-iw, t, -id], [iw, t, -id]]);
  b.poly([[w, 0, d], [w, 0, -d], [iw, t, -id], [iw, t, id]]);
  b.poly([[-w, 0, -d], [-w, 0, d], [-iw, t, id], [-iw, t, -id]]);
  b.poly([[-iw, t, id], [iw, t, id], [iw, t, -id], [-iw, t, -id]]);
}

function drawRock(m, s, base) {
  const rand = mulberry(77);
  const bumps = Array.from({ length: 7 }, () => new Vector3(rand() - 0.5, rand() - 0.2, rand() - 0.5).normalize());
  place(m, s.x, base, s.z, s.yaw);
  const rows = 9;
  const cols = 14;
  const at = (i, j) => {
    const th = (i / rows) * Math.PI * 0.62;
    const ph = (j / cols) * Math.PI * 2;
    const v = new Vector3(Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph));
    let r = 1;
    bumps.forEach((b) => {
      r += Math.max(0, v.dot(b) - 0.55) * 0.42;
    });
    return [v.x * r * s.w * 0.58, Math.max(-0.1, v.y * r * s.top * 0.92 + 0.25), v.z * r * s.d * 0.6];
  };
  for (let i = 0; i < rows; i += 1) {
    for (let j = 0; j < cols; j += 1) {
      const k = 0.5 + ((i * 5 + j * 3) % 7) * 0.025;
      if (i > 0) m.concrete.poly([at(i, j), at(i, j + 1), at(i + 1, j + 1)], [k, k * 0.96, k * 0.88]);
      m.concrete.poly([at(i, j), at(i + 1, j + 1), at(i + 1, j)], [k, k * 0.96, k * 0.88]);
    }
  }
}

const TARPS = [[0.05, 0.095, 0.12], [0.16, 0.18, 0.07], [0.3, 0.075, 0.095]]; // washed denim, moss, old pink

// Boards on steel poles, with sheeting tied round the outside.
function drawScaffold(m, s) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const h = s.top - s.base;
  place(m, s.x, s.base, s.z, s.yaw);
  const n = Math.max(1, Math.round(s.d / 2.6));
  for (let i = 0; i <= n; i += 1) {
    const z = -hd + (s.d * i) / n;
    [-hw, hw].forEach((x) => m.steel.tube([[x, 0, z, 0.045], [x, h + (i === n ? 0.95 : 0.04), z, 0.045]], 7, 0.85));
    [h * 0.5, h - 0.14].forEach((y) => m.steel.tube([[-hw, y, z, 0.035], [hw, y, z, 0.035]], 6, 0.8));
  }
  [-hw, hw].forEach((x) => {
    [h * 0.5, h - 0.14].forEach((y) => m.steel.tube([[x, y, -hd, 0.035], [x, y, hd, 0.035]], 6, 0.8));
    for (let i = 0; i < n; i += 1) {
      const [a, b] = [-hd + (s.d * i) / n, -hd + (s.d * (i + 1)) / n];
      m.steel.bar([x, 0.1, i % 2 ? b : a], [x, h - 0.14, i % 2 ? a : b], 0.045, 0.045, 0.75);
    }
  });
  m.steel.tube([[-hw, h + 0.9, hd, 0.035], [hw, h + 0.9, hd, 0.035]], 6, 0.9);
  const SHEET = TARPS[Math.round(Math.abs(s.x + s.z)) % TARPS.length];
  m.plaster.box(-hw + 0.08, 0.06, -hd + 0.08, hw - 0.08, h - 0.22, hd - 0.08, SHEET, { top: false });
  for (let x = -hw; x < hw - 0.05; x += 0.3) m.wood.box(x, h - 0.07, -hd - 0.06, Math.min(hw, x + 0.28), h, hd, 0.72 + ((Math.round((x + hw) * 37)) % 5) * 0.06, { bottom: true });
  // A lick of paint, so you can judge the edge you are jumping from.
  m.paint.box(-hw, h - 0.08, -hd - 0.08, hw, h + 0.004, -hd + 0.12, [0.72, 0.42, 0.06]);
  m.paint.box(-hw, h - 0.08, hd - 0.12, hw, h + 0.004, hd + 0.02, [0.72, 0.42, 0.06]);
}

// Height of the terrain that something stands on.
const footing = (world, s) => world.solids.reduce((y, g) => (g.look === 'ground' && g.top > y && g.top < s.top
  && Math.abs(s.x - g.x) <= g.w / 2 && Math.abs(s.z - g.z) <= g.d / 2 ? g.top : y), 0);

function drawBox(m, s, base) {
  const hw = s.w / 2;
  const hd = s.d / 2;
  const h = s.top - base;
  place(m, s.x, base, s.z, s.yaw);
  if (s.look === 'bench') {
    m.stone.box(-hw, h - 0.12, -hd, hw, h, hd, 1, { bottom: true });
    [-hw + 0.45, hw - 0.45].forEach((x) => m.stone.box(x - 0.14, 0, -hd + 0.08, x + 0.14, h - 0.12, hd - 0.08, 0.8));
  } else if (s.look === 'hedge') {
    m.hedge.box(-hw, 0, -hd, hw, h * 0.82, hd, 1, { foot: 0.45 });
  } else if (s.look === 'rock') drawRock(m, s, base);
  else if (s.mat === 'wall' || s.mat === 'planter' || s.mat === 'terrace') {
    const cap = s.mat === 'terrace' ? 0.16 : 0.1;
    const over = 0.05;
    m.brick.box(-hw, 0, -hd, hw, h - cap, hd, 1, { top: false, foot: 0.7 });
    m.stone.box(-hw - over, h - cap, -hd - over, hw + over, h, hd + over, 1, { bottom: true, top: s.mat !== 'terrace' });
    if (s.mat === 'terrace') {
      m.concrete.poly([[-hw - over, h, hd + over], [hw + over, h, hd + over], [hw + over, h, -hd - over], [-hw - over, h, -hd - over]]);
    }
    if (s.mat === 'planter') {
      m.hedge.box(-hw + 0.4, h - 0.05, -hd + 0.4, hw - 0.4, h + 0.42, hd - 0.4, 1, { foot: 0.5 });
    }
  } else if (s.mat === 'granite') m.stone.box(-hw, 0, -hd, hw, h, hd, [0.62, 0.62, 0.66]);
  else m[s.mat].box(-hw, 0, -hd, hw, h, hd, 1, { foot: 0.7 });
}

function drawRails(m, world) {
  const under = {};
  place(m, 0, 0, 0, 0);
  world.rails.filter((r) => r.kind === 'rail').forEach((r) => {
    const y = -0.03;
    m.steel.tube([[r.a[0], r.a[1] + y, r.a[2], 0.035], [r.b[0], r.b[1] + y, r.b[2], 0.035]], 8, 1);
    const posts = Math.max(2, Math.round(r.len / 1.8) + 1);
    for (let i = 0; i < posts; i += 1) {
      const s = 0.12 + ((r.len - 0.24) * i) / (posts - 1);
      const p = [0, 1, 2].map((k) => r.a[k] + r.dir[k] * s);
      const base = world.sample(p[0], p[2], under).h;
      m.steel.tube([[p[0], base, p[2], 0.028], [p[0], p[1] + y, p[2], 0.028]], 6, 0.85);
    }
  });
}

function drawLamps(m, world) {
  world.props.filter((p) => p.kind === 'lamp').forEach((p) => {
    place(m, p.x, p.y || 0, p.z, 0);
    m.dark.tube([[0, 0, 0, 0.13], [0, 0.5, 0, 0.12], [0, 0.55, 0, 0.065], [0, 4.4, 0, 0.05]], 8, 1);
    m.dark.box(-0.17, 4.95, -0.17, 0.17, 5.05, 0.17, 1, { bottom: true });
    m.dark.box(-0.12, 4.36, -0.12, 0.12, 4.45, 0.12, 1, { bottom: true });
    m[p.lit ? 'glow' : 'paint'].box(-0.12, 4.45, -0.12, 0.12, 4.95, 0.12, p.lit ? [2.6, 1.8, 0.9] : [1.5, 1.35, 1.05]);
    m.dark.bar([0, 4.15, 0], [0.85, 4.15, 0], 0.035, 0.035);
    m.dark.bar([0, 2.55, 0], [0.85, 2.55, 0], 0.035, 0.035);
    const tone = p.tone ? [0.46, 0.12, 0.05] : [0.06, 0.1, 0.13];
    m.paint.box(0.12, 2.6, -0.012, 0.8, 4.1, 0.012, tone, { bottom: true });
    const stripe = p.tone ? [0.06, 0.055, 0.05] : [0.6, 0.38, 0.08];
    m.paint.box(0.12, 2.85, -0.016, 0.8, 3.02, 0.016, stripe);
  });
}

// ----------------------------------------------------------------- trees
function cards(list) {
  const g = new BufferGeometry();
  const position = [];
  const normal = [];
  const uv = [];
  const index = [];
  list.forEach(({ corners, normals, flip }) => {
    const base = position.length / 3;
    corners.forEach((c, i) => {
      position.push(...c);
      normal.push(...normals[i]);
    });
    uv.push(...(flip ? [1, 0, 0, 0, 0, 1, 1, 1] : [0, 0, 1, 0, 1, 1, 0, 1]));
    index.push(base, base + 1, base + 2, base, base + 2, base + 3);
  });
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}

function oakGeometry(leafCount) {
  const rand = mulberry(123);
  const wood = new Batch(1.4);
  wood.tube([[0, -0.35, 0, 0.7], [0.01, 0.12, 0, 0.55], [0.03, 0.6, 0, 0.46], [0.08, 1.4, 0.04, 0.42], [0, 2.5, 0.05, 0.4]], 10, 1, { cap: false });
  const tips = [];
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * 6.283 + rand() * 0.5;
    const reach = 4.6 + rand() * 2.4;
    const lift = 5 + rand() * 1.8;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const path = [
      [0, 2.1, 0, 0.3],
      [c * reach * 0.2, 3.2, s * reach * 0.2, 0.25],
      [c * reach * 0.5 + (rand() - 0.5), 4.1, s * reach * 0.5 + (rand() - 0.5), 0.17],
      [c * reach * 0.8, lift - 0.4, s * reach * 0.8, 0.1],
      [c * reach, lift, s * reach, 0.04],
    ];
    wood.tube(path, 6, 0.95, { cap: false });
    [2, 3].forEach((k) => {
      const p = path[k];
      const b = a + (rand() - 0.5) * 2.2;
      const q = [p[0] + Math.cos(b) * 2, p[1] + 1.1, p[2] + Math.sin(b) * 2, 0.03];
      wood.tube([p, q], 5, 0.95, { cap: false });
      tips.push(q);
    });
    tips.push(path[3], path[4]);
  }
  const centre = [0, 4.4, 0];
  const out = (p) => {
    const v = new Vector3(p[0] - centre[0], (p[1] - centre[1]) * 1.7 + 1.4, p[2] - centre[2]).normalize();
    return [v.x, v.y, v.z];
  };
  const leaves = [];
  const card = (p, size) => {
    const u = new Vector3(rand() - 0.5, (rand() - 0.5) * 0.5, rand() - 0.5).normalize();
    const v = new Vector3(rand() - 0.5, rand() * 0.9 + 0.15, rand() - 0.5).cross(u).normalize();
    const at = (i, j) => [p[0] + (u.x * i + v.x * j) * size, p[1] + (u.y * i + v.y * j) * size * 0.8, p[2] + (u.z * i + v.z * j) * size];
    const corners = [at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)];
    leaves.push({ corners, normals: corners.map(out), flip: rand() < 0.5 });
  };
  for (let i = 0; i < leafCount; i += 1) {
    if (i < leafCount * 0.55) {
      const t = tips[Math.floor(rand() * tips.length)];
      card([t[0] + (rand() - 0.5) * 2, t[1] + (rand() - 0.2) * 1.5, t[2] + (rand() - 0.5) * 2], 1 + rand() * 0.55);
    } else {
      const a = rand() * 6.283;
      const r = Math.sqrt(rand()) * 6.6;
      const top = Math.sqrt(Math.max(0, 1 - (r / 7.4) ** 2)) * 3.3;
      card([Math.cos(a) * r, 4.7 + top * (0.62 + rand() * 0.4), Math.sin(a) * r], 1.1 + rand() * 0.6);
    }
  }
  const moss = [];
  for (let i = 0; i < 46; i += 1) {
    const t = tips[Math.floor(rand() * tips.length)];
    const x = t[0] * (0.6 + rand() * 0.45);
    const z = t[2] * (0.6 + rand() * 0.45);
    const y = t[1] + 0.15 - rand() * 0.6;
    const a = rand() * 3.14;
    const w = 0.32 + rand() * 0.2;
    const len = 1 + rand() * 1.3;
    const c = Math.cos(a) * w;
    const s = Math.sin(a) * w;
    const n = [0, 0.55, 0.3];
    moss.push({ corners: [[x - c, y - len, z - s], [x + c, y - len, z + s], [x + c, y, z + s], [x - c, y, z - s]], normals: [n, n, n, n] });
  }
  return { wood: wood.geometry(), leaves: cards(leaves), moss: cards(moss) };
}

// Bald cypress: a flared, fluted trunk with knees, and a tall airy crown.
function cypressGeometry(leafCount) {
  const rand = mulberry(77);
  const wood = new Batch(1.2);
  wood.tube([[0, -0.6, 0, 1], [0, 0.3, 0, 0.72], [0, 1.1, 0, 0.46], [0.04, 2.4, 0, 0.33], [0, 6, 0.05, 0.24], [0, 11.6, 0, 0.05]], 9, 0.95, { cap: false });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * 6.283;
    const r = 0.95 + rand() * 0.3;
    wood.tube([[Math.cos(a) * r, -0.7, Math.sin(a) * r, 0.24], [Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.5, 0.15], [Math.cos(a) * 0.3, 1.7, Math.sin(a) * 0.3, 0.05]], 6, 0.85, { cap: false });
    const k = 1.7 + rand() * 1.4;
    const h = 0.15 + rand() * 0.6;
    wood.tube([[Math.cos(a) * k, -0.7, Math.sin(a) * k, 0.2], [Math.cos(a) * k, h * 0.7, Math.sin(a) * k, 0.12], [Math.cos(a) * k, h, Math.sin(a) * k, 0.04]], 6, 0.8);
  }
  const tips = [];
  for (let i = 0; i < 15; i += 1) {
    const y = 4.2 + i * 0.48;
    const a = i * 2.4;
    const reach = 2.9 - i * 0.14;
    const tip = [Math.cos(a) * reach, y + 0.5, Math.sin(a) * reach, 0.02];
    wood.tube([[0, y, 0, 0.09], tip], 5, 0.9, { cap: false });
    tips.push(tip);
  }
  const leaves = [];
  const moss = [];
  for (let i = 0; i < leafCount; i += 1) {
    const t = tips[i % tips.length];
    const along = 0.35 + rand() * 0.75;
    const p = [t[0] * along + (rand() - 0.5) * 0.8, t[1] + (rand() - 0.4) * 0.9, t[2] * along + (rand() - 0.5) * 0.8];
    const a = rand() * 6.283;
    const w = 0.62 + rand() * 0.4;
    const c = Math.cos(a) * w;
    const s = Math.sin(a) * w;
    const tilt = (rand() - 0.5) * 0.9;
    const corner = (i0, j0) => [p[0] + c * i0 - s * tilt * j0, p[1] + j0 * w * 0.75, p[2] + s * i0 + c * tilt * j0];
    const n = new Vector3(p[0], 1.1, p[2]).normalize();
    leaves.push({ corners: [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], normals: Array(4).fill([n.x, n.y, n.z]), flip: rand() < 0.5 });
    if (i % 7 === 0) {
      const len = 0.9 + rand() * 1.1;
      moss.push({
        corners: [[p[0] - c * 0.4, p[1] - len, p[2] - s * 0.4], [p[0] + c * 0.4, p[1] - len, p[2] + s * 0.4], [p[0] + c * 0.4, p[1], p[2] + s * 0.4], [p[0] - c * 0.4, p[1], p[2] - s * 0.4]],
        normals: Array(4).fill([0, 0.55, 0.3]),
      });
    }
  }
  return { wood: wood.geometry(), leaves: cards(leaves), moss: cards(moss) };
}

function palmGeometry() {
  const rand = mulberry(321);
  const trunk = new Batch(0.8);
  const path = [];
  for (let i = 0; i <= 8; i += 1) {
    const t = i / 8;
    path.push([Math.sin(t * 1.4) * 0.35, t * 6.2, 0, 0.21 - t * 0.05 + (i === 0 ? 0.08 : 0)]);
  }
  trunk.tube(path, 9, 0.95, { cap: false });
  const top = path[8];
  const list = [];
  for (let i = 0; i < 34; i += 1) {
    const a = i * 2.4;
    const lift = 1.05 - (i / 34) * 1.6;
    const len = 2.3 + rand() * 0.5;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const at = (t, side) => {
      const r = t * len;
      const y = Math.sin(lift) * r - t * t * 1.15;
      const w = side * 0.62;
      return [top[0] + c * r * Math.cos(lift * 0.7) - s * w, top[1] + y - Math.abs(side) * 0.12, top[2] + s * r * Math.cos(lift * 0.7) + c * w];
    };
    const n = [c * 0.35, 0.92, s * 0.35];
    // Two segments so fronds arch over; the texture runs along both.
    list.push({
      corners: [at(0, -1), at(0.55, -1), at(0.55, 1), at(0, 1)], normals: [n, n, n, n], half: 0,
    }, {
      corners: [at(0.55, -1), at(1, -1), at(1, 1), at(0.55, 1)], normals: [n, n, n, n], half: 1,
    });
  }
  const fronds = cards(list);
  const uv = fronds.attributes.uv.array;
  list.forEach((f, i) => {
    for (let k = 0; k < 4; k += 1) uv[i * 8 + k * 2] = f.half ? 0.55 + uv[i * 8 + k * 2] * 0.45 : uv[i * 8 + k * 2] * 0.55;
  });
  return { trunk: trunk.geometry(), fronds };
}

function plantTrees(map, world, tex, scene, high) {
  const statics = [];
  const spot = new Object3D();
  const spread = (geometry, material, list, scale = 1) => {
    const mesh = new InstancedMesh(geometry, material, list.length);
    list.forEach((p, i) => {
      spot.position.set(p.x, p.y || 0, p.z);
      spot.rotation.set(0, p.yaw, 0);
      spot.scale.setScalar(p.s * scale);
      spot.updateMatrix();
      mesh.setMatrixAt(i, spot.matrix);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    statics.push(mesh);
    return mesh;
  };
  const leafy = (map, color, sway = 0.045) => twoSided(new MeshLambertMaterial({
    map, color, alphaTest: 0.42, alphaToCoverage: true,
  }), sway);
  const rand = mulberry(9);
  const far = [];
  const count = map.treeline === null ? 0 : (high && 46) || 26;
  const [rx, rz] = map.treeline || [88, 96];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * 6.283;
    const r = 1 + rand() * 0.28;
    far.push({
      kind: 'oak', x: Math.cos(a) * rx * r, y: world.grade, z: Math.sin(a) * rz * r, s: 1.15 + rand() * 0.6, yaw: rand() * 6,
    });
  }
  const oaks = world.props.filter((p) => p.kind === 'oak');
  const all = oaks.concat(far);
  const oak = all.length && oakGeometry(high ? 230 : 140);
  if (oak) {
    spread(oak.wood, new MeshStandardMaterial({
      map: tex.bark.map, normalMap: tex.bark.normalMap, roughness: 1, vertexColors: true,
    }), all);
    spread(oak.leaves, leafy(tex.leaves, 0xffffff), all);
  }
  if (oaks.length) spread(oak.moss, leafy(tex.moss, 0xc9cbb6, 0.1), oaks).receiveShadow = false;
  const swamp = world.props.filter((p) => p.kind === 'cypress');
  if (swamp.length) {
    const cypress = cypressGeometry(high ? 170 : 100);
    spread(cypress.wood, new MeshStandardMaterial({
      map: tex.bark.map, normalMap: tex.bark.normalMap, roughness: 1, vertexColors: true, color: 0xd8cdbd,
    }), swamp);
    spread(cypress.leaves, leafy(tex.leaves, 0xc8d8a0), swamp);
    spread(cypress.moss, leafy(tex.moss, 0xc9cbb6, 0.1), swamp).receiveShadow = false;
  }
  const palms = world.props.filter((p) => p.kind === 'palm');
  if (!palms.length) return statics;
  const palm = palmGeometry();
  spread(palm.trunk, new MeshStandardMaterial({
    map: tex.bark.map, roughness: 1, vertexColors: true, color: 0xcfc4b0,
  }), palms);
  spread(palm.fronds, leafy(tex.frond, 0xffffff), palms);
  return statics;
}

// Blades standing up along the lawn, desktop only.
function plantGrass(world, scene) {
  const rand = mulberry(55);
  const position = [];
  const normal = [];
  const color = [];
  for (let k = 0; k < 6; k += 1) {
    const a = rand() * 6.283;
    const ox = (rand() - 0.5) * 0.22;
    const oz = (rand() - 0.5) * 0.22;
    const lean = 0.05 + rand() * 0.06;
    const h = 0.09 + rand() * 0.09;
    const c = Math.cos(a) * 0.012;
    const s = Math.sin(a) * 0.012;
    position.push(ox - c, 0, oz - s, ox + c, 0, oz + s, ox - s * 4 * lean * 20, h, oz + c * 4 * lean * 20);
    normal.push(0, 1, 0, 0, 1, 0, 0, 1, 0);
    color.push(0.12, 0.15, 0.045, 0.12, 0.15, 0.045, 0.32, 0.38, 0.13);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  g.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3));
  g.setAttribute('color', new BufferAttribute(new Float32Array(color), 3));
  const count = 20000;
  const mesh = new InstancedMesh(g, twoSided(new MeshLambertMaterial({ vertexColors: true }), 0.03), count);
  const spot = new Object3D();
  const { lawn } = world;
  let n = 0;
  while (n < count) {
    const x = lawn.x0 + rand() * (lawn.x1 - lawn.x0);
    const z = lawn.z0 + rand() * (lawn.z1 - lawn.z0);
    if (world.isGrass(x, z)) {
      spot.position.set(x, 0, z);
      spot.rotation.y = rand() * 6.283;
      spot.scale.setScalar(0.7 + rand() * 0.8);
      spot.updateMatrix();
      mesh.setMatrixAt(n, spot.matrix);
      n += 1;
    }
  }
  mesh.receiveShadow = true;
  scene.add(mesh);
}

function buildLights(scene, high, mood) {
  scene.add(new HemisphereLight(mood.above, mood.below, mood.ambient));
  const sun = new DirectionalLight(mood.light, mood.strength);
  sun.position.copy(mood.sun).multiplyScalar(140);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(high ? 4096 : 2048);
  Object.assign(sun.shadow.camera, {
    left: -92, right: 92, top: 82, bottom: -82, near: 10, far: 300,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = high ? 0.05 : 0.09;
  sun.shadow.radius = high ? 2 : 1.4;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  scene.add(sun, sun.target);

  const spot = new DirectionalLight(0xffffff, 1);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(high ? 1024 : 512);
  Object.assign(spot.shadow.camera, {
    left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 40,
  });
  spot.shadow.bias = -0.0015;
  spot.shadow.normalBias = 0.015;
  spot.shadow.radius = 1.5;
  scene.add(spot, spot.target);
  return { sun, spot };
}

const batches = () => ({
  brick: new Batch(2.1),
  stone: new Batch(3),
  concrete: new Batch(4),
  wood: new Batch(2.4),
  steel: new Batch(),
  dark: new Batch(),
  paint: new Batch(),
  plaster: new Batch(),
  glass: new Batch(),
  pane: new Batch(),
  glow: new Batch(),
  roof: new Batch(2),
  hedge: new Batch(1.3),
});

const materials = (tex) => {
  const std = (opts) => new MeshStandardMaterial({ vertexColors: true, ...opts });
  const worn = (kind, opts, tile) => weather(std(opts), kind, tex.wear, tile);
  return {
    brick: worn('brick', { map: tex.brick.map, normalMap: tex.brick.normalMap, roughness: 0.92 }, 2.1),
    stone: worn('stone', { map: tex.stone, roughness: 0.85 }, 3),
    concrete: worn('concrete', { map: tex.concrete, roughness: 0.88 }, 4),
    wood: worn('wood', { map: tex.wood, roughness: 0.78 }, 2.4),
    steel: worn('steel', {
      color: 0xb9bdc2, metalness: 0.95, roughness: 0.38, envMapIntensity: 1.7,
    }),
    dark: std({ color: 0x1b1d1c, metalness: 0.4, roughness: 0.55 }),
    paint: worn('paint', { roughness: 0.55 }),
    plaster: worn('plaster', { roughness: 0.95, envMapIntensity: 0.4 }),
    glass: std({
      color: 0x33424c, metalness: 0.92, roughness: 0.07, envMapIntensity: 1.6,
    }),
    pane: std({
      color: 0xa9c4cc, metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide,
    }),
    glow: new MeshBasicMaterial({ vertexColors: true, fog: false }),
    roof: std({ map: tex.roof.map, normalMap: tex.roof.normalMap, roughness: 0.9 }),
    hedge: std({ map: tex.hedge, roughness: 1 }),
  };
};

const pause = () => new Promise((resolve) => {
  setTimeout(resolve, 0);
});

// Builds everything there is to see of a map. Hands back control now and then
// so that a loading bar can move.
export async function buildScene(map, world, tex, renderer, high, onProgress = () => {}) {
  patchSunShadows();
  fadeFilm();
  sunHaze();
  const mood = { ...DAY, ...map.mood };
  mood.sun = new Vector3(...mood.sun).normalize();
  const scene = new Scene();
  scene.fog = new Fog(new Color(mood.haze), ...mood.fog);
  const { dome, targets } = buildSky(renderer, scene, mood);
  const lights = buildLights(scene, high, mood);
  onProgress(0.2);
  await pause();
  const owned = [...targets, ...buildGround(map, world, tex, scene, high)];
  onProgress(0.5);
  await pause();

  const m = batches();
  const statics = [];
  const ticks = [];
  const kit = {
    m,
    scene,
    tex,
    high,
    world,
    // A textured rectangle on whatever `place` last faced.
    panel(texture, x, y, z, width, height, opts = {}) {
      owned.push(texture);
      const Material = opts.lit === false ? MeshBasicMaterial : MeshLambertMaterial;
      const { lit, ...rest } = opts;
      const mesh = new Mesh(new PlaneGeometry(width, height), new Material({
        map: texture, polygonOffset: true, polygonOffsetFactor: -2, ...rest,
      }));
      const {
        ox, oy, oz, sin, cos,
      } = m.brick;
      mesh.position.set(ox + x * cos + z * sin, oy + y, oz - x * sin + z * cos);
      mesh.rotation.y = Math.atan2(sin, cos);
      scene.add(mesh);
      return mesh;
    },
    sign(text, x, y, z, width, height, ink, opts = {}) {
      const texture = signTexture(text, { ink, ...opts });
      const { aspect } = texture.userData;
      const w = Math.min(width, height * aspect * 1.4);
      return kit.panel(texture, x, y, z, w, w / aspect, { transparent: true, lit: opts.lit });
    },
    // A mesh that never moves, so the big shadow map may hold it.
    add(mesh, { shadow = true } = {}) {
      const o = mesh;
      o.castShadow = shadow;
      o.receiveShadow = shadow;
      scene.add(o);
      statics.push(o);
      return o;
    },
    own(texture) {
      owned.push(texture);
      return texture;
    },
    // Called every frame with the clock and the frame time.
    tick(fn) {
      ticks.push(fn);
    },
  };
  map.dress(kit, world);
  drawWays(kit);
  drawWalls(m, world);
  drawCeilings(m, world);
  const skip = new Set(['none', 'ground', 'wall', ...(map.landmarks || [])]);
  world.solids.forEach((s) => {
    if (skip.has(s.look)) return;
    if (s.look === 'stairs') drawStairs(m, s);
    else if (s.look === 'scaffold') drawScaffold(m, s);
    else if (s.type === 'quarter') drawQuarter(m, s);
    else if (s.type === 'ramp') drawRamp(m, s);
    else if (s.type === 'pyramid') drawPyramid(m, s);
    else drawBox(m, s, footing(world, s));
  });
  drawRails(m, world);
  drawLamps(m, world);
  onProgress(0.7);
  await pause();

  const skins = materials(tex);
  Object.keys(m).forEach((k) => {
    if (m[k].index.length) kit.add(m[k].mesh(skins[k]), { shadow: k !== 'pane' && k !== 'glow' });
  });
  const tags = drawTags(world, tex.tags, skip);
  if (tags) kit.add(tags, { shadow: false }).receiveShadow = true;
  statics.push(...plantTrees(map, world, tex, scene, high));
  if (high && world.lawn) plantGrass(world, scene);
  statics.forEach((o) => {
    o.matrixAutoUpdate = false;
    o.updateMatrix();
  });
  onProgress(0.9);
  await pause();

  return {
    world,
    scene,
    lights,
    dome,
    mood,
    update(time, dt) {
      breeze.value = time;
      ticks.forEach((fn) => fn(time, dt));
    },
    // The big shadow map is drawn on the first frame, then never again.
    freezeShadows() {
      statics.forEach((o) => {
        o.castShadow = false;
      });
    },
    // Keep the sharp shadow map centred on the player.
    followLight(p) {
      lights.spot.target.position.copy(p);
      lights.spot.position.copy(p).addScaledVector(mood.sun, 20);
    },
    // Frees everything this map put on the graphics card.
    dispose() {
      scene.traverse((o) => {
        if (o.geometry) o.geometry.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.skeleton) o.skeleton.dispose();
        if (o.material) [o.material].flat().forEach((mat) => mat.dispose());
      });
      owned.forEach((t) => t.dispose());
      lights.sun.dispose();
      lights.spot.dispose();
    },
  };
}
