// Years of skating, weather and neglect. One wear map scuffs every built
// surface, a film-like fade mutes the whole picture, and the skate spots get
// covered in spray paint and flyers.
import {
  CanvasTexture, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, RGBAFormat, ShaderChunk, SRGBColorSpace,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import {
  BONDS, ink, LAID, masonry,
} from './masonry.js';
import { LEAN, relief } from './relief.js';
import { mulberry, noiseField } from './textures.js';

const canvasOf = (w, h) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [canvas, canvas.getContext('2d', { willReadFrequently: true })];
};

// Red: where paint flakes. Green: wheel marks and scratches. Blue: grime.
// Alpha: grain, for when it is stretched over less than a metre.
export function wearMap(size) {
  const rand = mulberry(1999);
  const [, g] = canvasOf(size, size);
  g.lineCap = 'round';
  for (let i = 0; i < 150; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * 6.283;
    const len = size * (0.03 + rand() ** 2 * 0.5);
    const bend = (rand() - 0.5) * 1.4;
    const twin = rand() < 0.45 ? size * 0.028 : 0; // both wheels of a truck
    g.strokeStyle = `rgba(255,255,255,${0.15 + rand() * 0.75})`;
    g.lineWidth = 0.5 + rand() ** 3 * size * 0.009;
    [0, twin].forEach((off, k) => {
      if (k && !twin) return;
      for (let n = 0; n < 9; n += 1) {
        const ox = x + ((n % 3) - 1) * size - Math.sin(a) * off;
        const oy = y + (Math.floor(n / 3) - 1) * size + Math.cos(a) * off;
        g.beginPath();
        g.moveTo(ox, oy);
        g.quadraticCurveTo(ox + Math.cos(a) * len * 0.5, oy + Math.sin(a) * len * 0.5, ox + Math.cos(a + bend) * len, oy + Math.sin(a + bend) * len);
        g.stroke();
      }
    });
  }
  const marks = g.getImageData(0, 0, size, size).data;
  const flakes = noiseField(size, 9, 5, 611);
  const grime = noiseField(size, 3, 5, 733);
  const grain = noiseField(size, 96, 2, 877);
  const data = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i += 1) {
    data[i * 4] = flakes[i] * 255;
    data[i * 4 + 1] = marks[i * 4 + 3];
    data[i * 4 + 2] = grime[i] * 255;
    data[i * 4 + 3] = grain[i] * 255;
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  Object.assign(tex, {
    wrapS: RepeatWrapping, wrapT: RepeatWrapping, minFilter: LinearMipmapLinearFilter, magFilter: LinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true,
  });
  return tex;
}

// What the years did to each material: `near` and `far` are the wear map at two
// scales, `grit` is it close up and `run` is rain, drawn out down a wall.
// `skated` is where wheels and trucks have been. `bare` ends up as how much of
// the finish has gone.
const GRIT = 'vec4 grit = texture2D(tWear, lay / 0.87);';
const RUN = `float run = smoothstep(0.5, 0.64, texture2D(tWear, lay * vec2(0.83, 0.03) + 0.5).r) * smoothstep(0.5, 0.6, far.r) * upright;`;
const YEARS = {
  // Cut in lengths, no two from the same bed.
  stone: `${RUN}
    float n = floor(lay.x / 0.95 + 0.3);
    vec2 foot = max(abs(dFdx(lay)), abs(dFdy(lay)));
    c *= mix(1.0, 0.88 + 0.24 * roll(vec2(n, 3.0)).x, 1.0 - smoothstep(0.4, 1.0, foot.x));
    c *= 0.35 + 0.65 * clear(abs(lay.x - (n + 0.2) * 0.95), 0.95, foot.x, 0.009);
    c *= 0.72 + 0.5 * far.b;
    c *= 1.0 - 0.3 * run;
    c *= 1.0 - 0.45 * near.g * skated * (1.0 - upright);`,
  // Poured in lifts against boards, or floated flat in bays.
  concrete: `${GRIT} ${RUN}
    vec2 bay = upright > 0.5 ? vec2(2.4, 1.2) : vec2(2.0);
    vec2 q = lay + vec2(0.0, upright > 0.5 ? 0.0 : 1.0);
    vec2 n = floor(q / bay);
    vec2 at = q - n * bay;
    vec2 foot = max(abs(dFdx(lay)), abs(dFdy(lay)));
    vec3 r = roll(n + 11.0);
    vec2 e = min(at, bay - at);
    c *= ${ink(196, 189, 174)} * (0.93 + 0.14 * r.x) * (0.8 + 0.4 * grit.a);
    c *= 1.0 - (1.0 - clear(e.x, bay.x, foot.x, 0.012) * clear(e.y, bay.y, foot.y, 0.012)) * (upright > 0.5 ? 0.35 : 0.6);
    c *= 0.72 + 0.5 * far.b;
    c *= 1.0 - 0.6 * near.g * skated;
    c = mix(c, c * vec3(0.55, 0.5, 0.45), smoothstep(0.54, 0.74, near.r * 0.5 + far.r * 0.5) * 0.6);
    c = mix(c, c * vec3(0.62, 0.64, 0.56), run * 0.7);`,
  wood: `c = mix(c, vec3(dot(c, vec3(0.33))) * vec3(1.06, 0.97, 0.85), 0.32);
    c *= 0.5 + 0.86 * far.b;
    c *= 1.0 - 0.72 * near.g * skated;
    c = mix(c, vec3(0.2, 0.15, 0.1) * (0.6 + near.b), smoothstep(0.58, 0.72, near.r) * 0.65);`,
  paint: `${GRIT}
    bare = smoothstep(0.585, 0.615, near.r * 0.42 + far.r * 0.26 + grit.r * 0.32);
    c *= (0.66 + 0.6 * far.b) * (1.0 - 0.5 * near.g * skated);
    c = mix(c, vec3(0.17, 0.125, 0.1) * (0.5 + near.b), bare);`,
  plaster: `${RUN}
    c *= 0.76 + 0.42 * far.b;
    c *= 1.0 - 0.3 * near.g * skated * upright;
    c *= 1.0 - 0.08 * run;`,
  steel: `${GRIT} ${RUN}
    bare = smoothstep(0.55, 0.68, near.r * 0.3 + far.r * 0.3 + grit.r * 0.3 + run * 0.15 + 0.04) * 0.75;
    c *= 1.0 - 0.4 * near.g * skated;
    c = mix(c, vec3(0.2, 0.095, 0.05) * (0.6 + near.b), bare);`,
};
const FLAT = new Set(['stone', 'concrete', 'wood']); // their texture coordinates are laid out in metres
// How the relief lies on each: the metres one repeat of it covers, along and
// across, how far it tilts the light, and how much duller or shinier it makes it.
const FEEL = {
  stone: [[0.9, 0.9], 0.55, 0.3],
  concrete: [[0.75, 0.75], 0.5, 0.4],
  wood: [[0.42, 3.2], 0.3, 0.35], // drawn out along the grain
  paint: [[0.8, 0.8], 0.24, 0.6],
  plaster: [[1.3, 1.3], 0.2, 0.2],
  steel: [[0.5, 0.5], 0.14, 0.8],
};

// Wears a material down. `metres` is what one step of its texture coordinates covers.
export function weather(material, kind, wear, metres) {
  if (LAID.includes(kind)) return masonry(kind, wear, metres); // bricks and tiles age in there
  const [[along, across], tilt, streaks] = FEEL[kind];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { tWear: { value: wear }, tRelief: relief });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSpot;\nvarying float vUpright;\nvarying vec2 vLay;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvSpot = position;\nvUpright = 1.0 - step(0.6, abs(normal.y));\nvLay = uv * ${metres.toFixed(2)};`);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vSpot;\nvarying float vUpright;\nvarying vec2 vLay;\nuniform sampler2D tWear, tRelief;\n${BONDS}\n${LEAN}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        float bare = 0.0;
        float dull = 1.0;
        ${relief.value ? 'vec2 lean;' : ''}
        {
          float upright = step(0.5, vUpright);
          vec2 lay = ${FLAT.has(kind) ? 'vLay' : 'mix(vSpot.xz, vec2(vSpot.x + vSpot.z, vSpot.y), upright)'};
          vec3 far = texture2D(tWear, SLANT * lay / 24.0 + 0.37).rgb;
          vec3 near = texture2D(tWear, SLANT * lay / 5.2 + far.rb * 0.7).rgb;
          // Some stretches get skated and some never do, and nobody scuffs a
          // wall higher than they can reach.
          float skated = smoothstep(0.42, 0.56, far.r) * (1.0 - 0.9 * upright * smoothstep(1.5, 3.5, vSpot.y));
          vec3 c = diffuseColor.rgb;
          dull = 0.8 + 0.4 * near.b - 0.2 * near.g * skated;
          ${YEARS[kind]}
          ${relief.value ? `vec4 fine = texture2D(tRelief, lay / vec2(${along.toFixed(2)}, ${across.toFixed(2)}));
          lean = (fine.rg - 0.502) * ${(tilt * 2).toFixed(2)} * (1.0 + bare);
          c *= 0.82 + 0.36 * fine.b;
          dull *= 1.0 + (fine.a - 0.5) * ${streaks.toFixed(2)} - 0.25 * near.g * skated;` : ''}
          diffuseColor.rgb = c;
        }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.95, bare) * dull;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1.0 - bare * 0.9;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${relief.value ? `normal = leaned(normal, ${FLAT.has(kind) ? 'vLay' : 'mix(vSpot.xz, vec2(vSpot.x + vSpot.z, vSpot.y), step(0.5, vUpright))'}, lean);` : ''}`);
  };
  // Materials with the same patch text would otherwise share one program.
  material.customProgramCacheKey = () => `worn-${kind}`;
  return material;
}

// Haze that glows round the sun, on every lit surface.
export function sunHaze() {
  if (ShaderChunk.fog_fragment.includes('toSun')) return;
  ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );', `
    vec3 haze = fogColor;
    #if defined( LAMBERT ) || defined( STANDARD )
    #if NUM_DIR_LIGHTS > 0
      float toSun = max( 0.0, dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ) );
      haze += directionalLights[ 0 ].color * ( 0.05 * pow( toSun, 3.0 ) + 0.09 * pow( toSun, 16.0 ) );
      fogFactor = min( 1.0, fogFactor * ( 1.0 + 0.6 * pow( toSun, 4.0 ) ) );
    #endif
    #endif
    gl_FragColor.rgb = mix( gl_FragColor.rgb, haze, fogFactor );`);
  if (!ShaderChunk.fog_fragment.includes('toSun')) throw new Error('Unexpected three.js fog shader');
}

// Old film: loud colours fade most, black turns to charcoal, white to bone.
export function fadeFilm() {
  if (ShaderChunk.tonemapping_fragment.includes('loud')) return;
  ShaderChunk.tonemapping_fragment = `#if defined( TONE_MAPPING )
    gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
    {
      vec3 g = sqrt(clamp(gl_FragColor.rgb, 0.0, 1.0));
      float loud = max(g.r, max(g.g, g.b)) - min(g.r, min(g.g, g.b));
      g = mix(vec3(dot(g, vec3(0.33, 0.55, 0.12))), g, 0.92 - 0.42 * smoothstep(0.14, 0.62, loud));
      g = vec3(0.088, 0.076, 0.08) + g * vec3(0.875, 0.85, 0.785);
      gl_FragColor.rgb = g * g;
    }
  #endif`;
}

// ------------------------------------------------------- spray and paper
const HAND = '"Permanent Marker", "Marker Felt", Impact, sans-serif';
const HEAVY = '"Rubik Distressed", Impact, sans-serif';
const PINK = '#c4566d';
const MUSTARD = '#c99c40';
const MOSS = '#8a955a';
const BONE = '#e6dac0';
const INK = '#1c1817';

// The gator skull the interface uses, from the page's own SVG.
export const skullPaths = () => ['skull-bone', 'skull-mark'].map((id) => new Path2D(document.getElementById(id).getAttribute('d')));

function skull(g, x, y, height, bone, ink) {
  const [shape, marks] = skullPaths();
  g.save();
  g.translate(x, y);
  g.scale(height / 120, height / 120);
  g.translate(-50, -60);
  g.fillStyle = bone;
  g.fill(shape);
  g.strokeStyle = ink;
  g.lineWidth = 4.5;
  g.lineCap = 'round';
  g.stroke(shape);
  g.stroke(marks);
  g.restore();
}

// Sprayed letters: a soft edge, an outline, and paint that ran.
function spray(g, text, x, y, size, color, edge, { font = HAND, tilt = -0.05, width = 470 } = {}) {
  const rand = mulberry(text.length * 77 + size);
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.font = `${size}px ${font}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const fit = Math.min(1, width / g.measureText(text).width);
  g.scale(fit, fit);
  g.lineJoin = 'round';
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = size * 0.2;
    g.strokeText(text, 0, 0);
  }
  g.shadowColor = color;
  g.shadowBlur = size * 0.09;
  g.fillStyle = color;
  g.fillText(text, 0, 0);
  g.shadowBlur = 0;
  const w = g.measureText(text).width;
  for (let i = 0; i < 6; i += 1) g.fillRect((rand() - 0.5) * w * 0.86, size * 0.1, 2.5 + rand() * 3, size * (0.3 + rand() * 0.55));
  g.restore();
}

function flyer(g, x, paper, ink, lines) {
  g.save();
  g.translate(x + 128, 896);
  g.rotate((x % 3) * 0.03 - 0.04);
  g.fillStyle = paper;
  g.fillRect(-88, -120, 176, 240);
  skull(g, 0, -38, 112, paper, ink);
  g.fillStyle = ink;
  g.fillRect(-88, 26, 176, 46);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = paper;
  g.font = `30px ${HEAVY}`;
  g.fillText(lines[0], 0, 50, 166);
  g.fillStyle = ink;
  g.font = `17px ${HAND}`;
  g.fillText(lines[1], 0, 88, 166);
  g.fillText(lines[2], 0, 108, 166);
  g.restore();
}

// Four wide tags and eight square ones on a 1024 sheet: [u, v, width, height].
const WIDE = [0, 1, 2, 3].map((i) => [(i % 2) * 512, Math.floor(i / 2) * 256, 512, 256]);
const SQUARE = Array.from({ length: 8 }, (_, i) => [(i % 4) * 256, 512 + Math.floor(i / 4) * 256, 256, 256]);

// The interface's fonts letter the graffiti too, but nobody waits long for them.
const fontsReady = () => Promise.race([
  Promise.all(['Permanent Marker', 'Rubik Distressed'].map((f) => document.fonts.load(`40px "${f}"`))).catch(() => {}),
  new Promise((resolve) => {
    setTimeout(resolve, 3000);
  }),
]);

export async function tagSheet(size) {
  await fontsReady();
  const [canvas, g] = canvasOf(size, size);
  g.scale(size / 1024, size / 1024);
  spray(g, 'CHOMP', 256, 118, 150, PINK, INK, { font: HEAVY });
  spray(g, 'belly first', 768, 122, 104, BONE, '');
  spray(g, 'SEE YA LATER', 256, 374, 92, MUSTARD, INK);
  spray(g, 'NO BRAKES', 768, 374, 108, INK, MOSS, { font: HEAVY, tilt: 0.03 });
  skull(g, 128, 640, 210, BONE, INK);
  spray(g, 'G.S.', 384, 630, 130, PINK, '', { width: 220 });
  // A heart with crossed bones for eyes, a star, and a scribbled arrow.
  g.strokeStyle = PINK;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = 17;
  g.stroke(new Path2D('M640 726C566 664 546 616 572 582c22-26 54-16 68 16 14-32 46-42 68-16 26 34 6 82-68 144z'));
  g.lineWidth = 10;
  g.stroke(new Path2D('M604 616l22 24M626 616l-22 24M656 616l22 24M678 616l-22 24'));
  g.strokeStyle = MUSTARD;
  g.lineWidth = 15;
  g.stroke(new Path2D('M896 540 936 724 790 606 1004 604 854 722Z'));
  flyer(g, 0, '#d9ccb0', INK, ['SNAPPERS', 'live at the bat house', 'dusk. bring earplugs']);
  flyer(g, 256, '#b7788a', INK, ['LOST EGG', 'large. speckled. mine.', 'ask for the crane']);
  flyer(g, 512, '#a9ad84', INK, ['WANTED', 'one gator on a board', 'last seen: everywhere']);
  spray(g, '13', 896, 890, 170, BONE, INK, { font: HEAVY, width: 220 });
  // Weather it: eat holes in everything.
  g.setTransform(1, 0, 0, 1, 0, 0);
  const holes = noiseField(512, 26, 5, 88);
  const [cut, c] = canvasOf(512, 512);
  const img = c.createImageData(512, 512);
  for (let i = 0; i < holes.length; i += 1) img.data[i * 4 + 3] = Math.max(0, Math.min(1, (holes[i] - 0.57) * 16)) * 225;
  c.putImageData(img, 0, 0);
  g.globalCompositeOperation = 'destination-out';
  g.drawImage(cut, 0, 0, size, size);
  const tex = new CanvasTexture(canvas);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Slaps tags on anything built to be skated: ramp backs, tarps and big ledges.
export function drawTags(world, sheet, skip) {
  const rand = mulberry(world.id.length * 131 + 5);
  const b = new Batch();
  // A face `w` wide, from y0 to y1, on the plane local z = `z` turned by `turn`.
  const slap = (s, turn, z, w, y0, y1) => {
    const h = Math.min(2.4, (y1 - y0) * 0.92);
    let left = w * 0.94;
    let x = -w * 0.47;
    while (left > h * 0.9) {
      const wide = left > h * 2 && rand() < 0.6;
      const [u, v, uw, uh] = (wide ? WIDE : SQUARE)[Math.floor(rand() * (wide ? WIDE : SQUARE).length)];
      const across = h * (wide ? 2 : 1);
      if (rand() < 0.62) {
        b.at(s.x, 0, s.z, s.yaw + turn);
        const y = y0 + (y1 - y0 - h) * rand();
        b.poly(
          [[x, y, z], [x + across, y, z], [x + across, y + h, z], [x, y + h, z]],
          1,
          [[u, v + uh], [u + uw, v + uh], [u + uw, v], [u, v]].map(([p, q]) => [p / 1024, 1 - q / 1024]),
        );
      }
      const step = across * (1.05 + rand() * 0.9);
      x += step;
      left -= step;
    }
  };
  world.solids.forEach((s) => {
    if (skip.has(s.look) || s.look === 'hedge' || s.look === 'rock' || s.look === 'bench' || s.look === 'stairs') return;
    const built = s.type === 'quarter' || s.type === 'ramp' || s.look === 'scaffold' || s.deck;
    if (!built && (world.roomAt(s.x, s.z) || !['wall', 'planter', 'concrete', 'wood', 'terrace'].includes(s.mat))) return;
    const foot = s.look === 'scaffold' || s.type === 'quarter' ? s.base : Math.max(0, s.base === s.top ? 0 : s.base);
    const low = s.type === 'ramp' ? 0 : foot;
    if (s.top - low < 0.5 || s.top - low > 6) return;
    if (s.type === 'ramp') {
      slap(s, 0, s.d / 2 + 0.012, s.w, low, s.top);
      return;
    }
    if (s.type !== 'box') return;
    const inset = s.look === 'scaffold' ? -0.066 : 0.012;
    [[0, s.d / 2, s.w], [Math.PI, s.d / 2, s.w], [Math.PI / 2, s.w / 2, s.d], [-Math.PI / 2, s.w / 2, s.d]].forEach(([turn, z, w]) => slap(s, turn, z + inset, w, low + 0.05, s.top - 0.12));
  });
  if (!b.index.length) return null;
  const mesh = b.mesh(new MeshStandardMaterial({
    map: sheet, transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2, vertexColors: true,
  }));
  return mesh;
}
