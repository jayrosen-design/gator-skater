// Every texture in the game is painted here at load time; nothing is downloaded.
import {
  CanvasTexture, DataTexture, RepeatWrapping, SRGBColorSpace, NoColorSpace,
  LinearFilter, LinearMipmapLinearFilter, RGBAFormat,
} from '../vendor/three.module.min.js';

export const mulberry = (seed) => {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) % 4294967296;
    let t = Math.imul(a ^ (a >>> 15), 1 | a); // eslint-disable-line no-bitwise
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); // eslint-disable-line no-bitwise
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // eslint-disable-line no-bitwise
  };
};

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

// Tileable fractal value noise as a size × size float array in 0..1.
export function noiseField(size, cells, octaves, seed) {
  const out = new Float32Array(size * size);
  let amp = 1;
  let total = 0;
  for (let o = 0; o < octaves; o += 1) {
    const n = cells * 2 ** o;
    const rand = mulberry(seed + o * 101);
    const grid = new Float32Array(n * n).map(rand);
    for (let y = 0; y < size; y += 1) {
      const gy = (y / size) * n;
      const y0 = Math.floor(gy);
      const fy = smooth(gy - y0);
      const r0 = (y0 % n) * n;
      const r1 = ((y0 + 1) % n) * n;
      for (let x = 0; x < size; x += 1) {
        const gx = (x / size) * n;
        const x0 = Math.floor(gx);
        const fx = smooth(gx - x0);
        const c0 = x0 % n;
        const c1 = (x0 + 1) % n;
        const top = mix(grid[r0 + c0], grid[r0 + c1], fx);
        const bottom = mix(grid[r1 + c0], grid[r1 + c1], fx);
        out[y * size + x] += mix(top, bottom, fy) * amp;
      }
    }
    total += amp;
    amp *= 0.5;
  }
  return out.map((v) => v / total);
}

const finish = (tex, srgb) => {
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
};

// Builds a colour map from a per-pixel function returning [r, g, b] in 0..255.
const colorMap = (size, fn) => {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const c = fn(x, y, y * size + x);
      data[i] = Math.max(0, Math.min(255, c[0]));
      data[i + 1] = Math.max(0, Math.min(255, c[1]));
      data[i + 2] = Math.max(0, Math.min(255, c[2]));
      data[i + 3] = 255;
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  return finish(tex, true);
};

const normalMap = (size, height, strength) => {
  const data = new Uint8Array(size * size * 4);
  const at = (x, y) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * size + x) * 4;
      data[i] = (dx * inv * 0.5 + 0.5) * 255;
      data[i + 1] = (dy * inv * 0.5 + 0.5) * 255;
      data[i + 2] = (inv * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  const tex = new DataTexture(data, size, size, RGBAFormat);
  tex.minFilter = LinearMipmapLinearFilter;
  tex.magFilter = LinearFilter;
  tex.generateMipmaps = true;
  return finish(tex, false);
};

// Bricks, `cols` across and `rows` courses up one tile. Running bond, or with
// `headers` English bond: every other course shows only the ends of bricks.
function brick(size, cols, rows, joint, palette, mortar, seed, bump, headers = false) {
  const rand = mulberry(seed);
  const tones = Array.from({ length: cols * 2 * rows }, () => {
    const c = palette[Math.floor(rand() * palette.length)];
    const k = 0.86 + rand() * 0.26;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  const fine = noiseField(size, 64, 2, seed + 1);
  const wide = noiseField(size, 4, 3, seed + 2);
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    const v = (y / size) * rows;
    const row = Math.floor(v);
    const across = headers && row % 2 ? cols * 2 : cols;
    const u = (x / size) * across + (row % 2) * 0.5;
    const col = Math.floor(u) % across;
    const du = Math.min(u - Math.floor(u), 1 - (u - Math.floor(u))) * (size / across);
    const dv = Math.min(v - row, 1 - (v - row)) * (size / rows);
    const edge = Math.min(du, dv) + (fine[i] - 0.5) * 1.6;
    const k = clamp01((edge - joint * 0.5) / 1.4);
    const tone = tones[row * cols * 2 + col];
    const grain = 0.8 + fine[i] * 0.3 + (wide[i] - 0.5) * 0.35;
    // Bricks sit a little proud of each other as well as of the mortar.
    height[i] = k * (0.7 + fine[i] * 0.3 + (tone[0] % 1) * 0.2);
    return [0, 1, 2].map((c) => mix(mortar[c] * (0.8 + fine[i] * 0.3), tone[c] * grain, k));
  });
  return { map, normalMap: bump ? normalMap(size, height, bump) : null };
}

function concrete(size, base, seed, joints) {
  const wide = noiseField(size, 3, 5, seed);
  const fine = noiseField(size, 128, 1, seed + 9);
  return colorMap(size, (x, y, i) => {
    let k = 0.78 + wide[i] * 0.36 + (fine[i] - 0.5) * 0.14;
    if (joints) {
      const u = ((x / size) * joints) % 1;
      const v = ((y / size) * joints) % 1;
      const d = Math.min(u, 1 - u, v, 1 - v) * (size / joints);
      k *= 0.55 + 0.45 * clamp01((d - 0.7) / 1.6);
    }
    return base.map((c) => c * k);
  });
}

const canvasOf = (w, h, paint) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'), w, h);
  return canvas;
};

const canvasTexture = (w, h, paint) => finish(new CanvasTexture(canvasOf(w, h, paint)), true);

const grass = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(5);
  g.fillStyle = '#4a5f27';
  g.fillRect(0, 0, size, size);
  g.lineCap = 'round';
  for (let i = 0; i < size * 26; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const a = rand() * Math.PI * 2;
    const len = 4 + rand() * 9;
    const t = rand();
    const dry = rand() < 0.12;
    g.strokeStyle = dry
      ? `rgb(${112 + t * 40},${110 + t * 34},${56 + t * 20})`
      : `rgb(${62 + t * 64},${78 + t * 62},${32 + t * 34})`;
    g.lineWidth = 0.8 + rand() * 1.1;
    for (let ox = -size; ox <= size; ox += size) {
      const px = x + ox;
      if (px > -12 && px < size + 12) {
        g.beginPath();
        g.moveTo(px, y);
        g.lineTo(px + Math.cos(a) * len, y + Math.sin(a) * len);
        g.stroke();
      }
    }
  }
});

const wood = (size) => {
  const grain = noiseField(size, 4, 4, 31);
  const fine = noiseField(size, 128, 1, 33);
  return colorMap(size, (x, y, i) => {
    const streak = Math.sin((x / size) * 60 + grain[i] * 26) * 0.5 + 0.5;
    const sheet = (y / size) * 2;
    const d = Math.min(sheet % 1, 1 - (sheet % 1)) * (size / 2);
    const e = Math.min(x, size - x);
    let k = 0.82 + streak * 0.12 + fine[i] * 0.12 + grain[i] * 0.1;
    if (d < 1.6 || e < 1.6) k *= 0.45;
    const sx = Math.abs((((x / size) * 4) % 1) - 0.5) * (size / 4);
    if (Math.hypot(sx, d - 12) < 2.6) k *= 0.5;
    return [188 * k, 146 * k, 96 * k];
  });
};

// Flat clay shingles, no two fired quite the same.
const roofTile = (size) => {
  const rand = mulberry(71);
  const n = noiseField(size, 32, 2, 71);
  const wide = noiseField(size, 3, 3, 73);
  const clays = [[170, 98, 68], [154, 86, 60], [180, 112, 80], [136, 78, 58], [172, 124, 94], [160, 90, 60]];
  const cols = 9;
  const rows = 10;
  const tones = Array.from({ length: cols * rows }, () => {
    const c = clays[Math.floor(rand() * clays.length)];
    const k = 0.88 + rand() * 0.2;
    return [c[0] * k, c[1] * k, c[2] * k, rand()];
  });
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    const v = (y / size) * rows;
    const row = Math.floor(v);
    const u = (x / size) * cols + (row % 2) * 0.5;
    const tone = tones[row * cols + (Math.floor(u) % cols)];
    const du = Math.min(u % 1, 1 - (u % 1)) * (size / cols);
    // Each one is thickest at its lower edge, which shades the next.
    const down = 1 - (v % 1);
    height[i] = (down * 0.8 + tone[3] * 0.25) * clamp01(du / 1.2) + n[i] * 0.1;
    const k = (0.5 + 0.5 * clamp01((v % 1) * 7)) * (0.6 + 0.4 * clamp01(du / 1.4)) * (0.72 + n[i] * 0.3 + wide[i] * 0.26);
    return [tone[0] * k, tone[1] * k, tone[2] * k];
  });
  return { map, normalMap: normalMap(size, height, 2.4) };
};

const bark = (size) => {
  const n = noiseField(size, 6, 4, 91);
  const fine = noiseField(size, 32, 3, 95);
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    // Tall plates split by dark, wandering furrows.
    const u = (x / size) * 9 + (n[i] - 0.5) * 2.2;
    const furrow = Math.abs((u % 1) - 0.5) * 2;
    const crack = clamp01((furrow - 0.12 + (fine[i] - 0.5) * 0.7) * 2.6);
    height[i] = crack * 0.8 + fine[i] * 0.5;
    const k = 0.42 + crack * 0.36 + (fine[i] - 0.5) * 0.5 + (n[i] - 0.5) * 0.2;
    return [136 * k, 122 * k, 104 * k];
  });
  return { map, normalMap: normalMap(size, height, 2.2) };
};

// Alligator hide: jittered Voronoi cells, domed in the middle.
const scales = (size) => {
  const n = 20;
  const rand = mulberry(17);
  const px = new Float32Array(n * n).map(() => 0.18 + rand() * 0.64);
  const py = new Float32Array(n * n).map(() => 0.18 + rand() * 0.64);
  const tone = new Float32Array(n * n).map(rand);
  const fine = noiseField(size, 64, 2, 19);
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    const u = (x / size) * n;
    const v = (y / size) * n;
    const cx = Math.floor(u);
    const cy = Math.floor(v);
    let d1 = 9;
    let d2 = 9;
    let id = 0;
    for (let oy = -1; oy <= 1; oy += 1) {
      for (let ox = -1; ox <= 1; ox += 1) {
        const k = ((cy + oy + n) % n) * n + ((cx + ox + n) % n);
        const d = Math.hypot(cx + ox + px[k] - u, (cy + oy + py[k] - v) * 0.86);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          id = k;
        } else if (d < d2) d2 = d;
      }
    }
    const edge = clamp01((d2 - d1) * 3.4);
    height[i] = Math.sqrt(edge) * (1 - d1 * 0.45) + fine[i] * 0.12;
    const k = (0.42 + 0.58 * smooth(edge)) * (0.76 + tone[id] * 0.34) * (0.88 + fine[i] * 0.24);
    return [232 * k, 232 * k, 226 * k];
  });
  return { map, normalMap: normalMap(size, height, 3.4) };
};

const leaves = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(41);
  g.clearRect(0, 0, size, size);
  for (let i = 0; i < 260; i += 1) {
    const r = Math.sqrt(rand()) * size * 0.42;
    const a = rand() * 6.283;
    const t = rand();
    const lit = 0.55 + (i / 260) * 0.45;
    g.save();
    g.translate(size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r);
    g.rotate(rand() * 6.283);
    g.fillStyle = `rgb(${(74 + t * 48) * lit},${(98 + t * 46) * lit},${(42 + t * 22) * lit})`;
    g.beginPath();
    g.ellipse(0, 0, size * (0.036 + t * 0.022), size * 0.017, 0, 0, 6.283);
    g.fill();
    g.restore();
  }
});

const moss = (size) => canvasTexture(size / 2, size, (g, w, h) => {
  const rand = mulberry(51);
  g.lineCap = 'round';
  for (let i = 0; i < 150; i += 1) {
    const across = rand() - 0.5;
    const len = h * (0.3 + rand() * 0.68) * (1 - Math.abs(across) * 0.8);
    const t = rand();
    const lit = 0.62 + (i / 150) * 0.38;
    g.strokeStyle = `rgb(${(142 + t * 40) * lit},${(150 + t * 38) * lit},${(134 + t * 36) * lit})`;
    g.lineWidth = w * (0.008 + rand() * 0.012);
    // Every strand is a run of short curls.
    let x = w * (0.5 + across * 0.72);
    g.beginPath();
    g.moveTo(x, 0);
    for (let y = 0; y < len; y += h * 0.045) {
      const next = x + (w * 0.5 - x) * 0.05 + (rand() - 0.5) * w * 0.07;
      g.quadraticCurveTo(x + (rand() - 0.5) * w * 0.11, y + h * 0.022, next, y + h * 0.045);
      x = next;
    }
    g.stroke();
  }
});

// One leaf of a cabbage palm: a pleated fan, split at the edge, its tips frayed.
// The bottom eighth of the sheet is the trunk, ringed with old leaf scars.
export const STRIP = 1 / 8;
const strip = (g, size, seed, paint) => {
  g.save();
  g.beginPath();
  g.rect(0, size * (1 - STRIP), size, size * STRIP);
  g.clip();
  paint(mulberry(seed), size * (1 - STRIP), size * STRIP);
  g.restore();
};
const frond = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(61);
  const tall = size * (1 - STRIP);
  const [ox, oy] = [size * 0.06, tall / 2];
  g.lineCap = 'round';
  g.strokeStyle = '#7f8648';
  g.lineWidth = size * 0.022;
  g.beginPath();
  g.moveTo(0, oy);
  g.lineTo(size * 0.4, oy);
  g.stroke();
  const blades = 34;
  for (let i = 0; i < blades; i += 1) {
    const t = i / (blades - 1) - 0.5;
    const a = t * 2.4;
    const len = size * (0.92 - Math.abs(t) * 0.66) * (0.93 + rand() * 0.07);
    const from = size * (0.3 - Math.abs(t) * 0.36);
    const lit = 0.78 + (i % 2) * 0.22 + rand() * 0.12;
    const dry = rand() < 0.12 ? 1 : 0;
    g.fillStyle = `rgb(${(88 + dry * 56) * lit},${(112 + dry * 12) * lit},${(62 + dry * 6) * lit})`;
    const [x0, y0] = [ox + from, oy + t * size * 0.05];
    const wide = len * 0.05;
    const bend = (rand() - 0.5) * 0.12 + t * 0.2;
    const [mx, my] = [x0 + Math.cos(a) * (len - from) * 0.62, y0 + Math.sin(a) * (len - from) * 0.62];
    g.beginPath();
    g.moveTo(x0, y0);
    g.lineTo(mx - Math.sin(a) * wide, my + Math.cos(a) * wide);
    g.lineTo(x0 + Math.cos(a + bend) * (len - from), y0 + Math.sin(a + bend) * (len - from));
    g.lineTo(mx + Math.sin(a) * wide, my - Math.cos(a) * wide);
    g.fill();
  }
  strip(g, size, 63, (r, y, h) => {
    g.fillStyle = 'rgb(112,104,92)';
    g.fillRect(0, y, size, h);
    // Fibres run up the trunk; old leaf scars go round it.
    for (let i = 0; i < 420; i += 1) {
      const t = r();
      const x = r() * size;
      const v = y + r() * h;
      g.strokeStyle = t < 0.5 ? `rgba(${58 + t * 50},${50 + t * 46},${42 + t * 40},0.6)` : `rgba(${130 + t * 40},${122 + t * 36},${106 + t * 30},0.5)`;
      g.lineWidth = h * (0.015 + r() * 0.03);
      g.beginPath();
      g.moveTo(x, v);
      g.lineTo(x + size * (0.02 + r() * 0.06), v + (r() - 0.5) * h * 0.08);
      g.stroke();
    }
    for (let i = 0; i < 26; i += 1) {
      const x = ((i + r() * 0.7) / 26) * size;
      const lean = (r() - 0.5) * h * 0.3;
      g.strokeStyle = `rgba(46,39,32,${0.35 + r() * 0.4})`;
      g.lineWidth = h * (0.03 + r() * 0.05);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + lean, y + h / 2, x, y + h);
      g.stroke();
    }
  });
});

// Bunches of long needles, seen end on, over a strip of plated pine bark.
const needles = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(67);
  const mid = (size * (1 - STRIP)) / 2;
  g.lineCap = 'round';
  for (let b = 0; b < 7; b += 1) {
    const [x, y] = b ? [size * (0.28 + rand() * 0.44), mid * (0.62 + rand() * 0.7)] : [size / 2, mid];
    for (let i = 0; i < 62; i += 1) {
      const a = rand() * 6.283;
      const len = size * (0.15 + rand() * 0.13);
      const t = rand();
      g.strokeStyle = rand() < 0.09 ? `rgb(${150 + t * 30},${112 + t * 24},${62})` : `rgb(${62 + t * 52},${84 + t * 54},${40 + t * 26})`;
      g.lineWidth = size * (0.009 + rand() * 0.007);
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + Math.cos(a) * len * 0.6, y + Math.sin(a) * len * 0.6, x + Math.cos(a) * len, y + Math.sin(a) * len + len * 0.2);
      g.stroke();
    }
  }
  strip(g, size, 69, (r, y, h) => {
    g.fillStyle = 'rgb(58,42,32)';
    g.fillRect(0, y, size, h);
    for (let i = 0; i < 120; i += 1) {
      const t = r();
      g.fillStyle = `rgb(${128 + t * 54},${94 + t * 42},${72 + t * 34})`;
      g.beginPath();
      g.ellipse(r() * size, y + r() * h, h * (0.16 + t * 0.12), h * 0.09, (r() - 0.5) * 0.3, 0, 7);
      g.fill();
    }
  });
});

// What comes down off live oaks and pines and is never quite swept up.
const litter = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(83);
  const wrap = (x, y, r, paint) => {
    [-size, 0, size].forEach((ox) => [-size, 0, size].forEach((oy) => {
      if (x + ox < -r || x + ox > size + r || y + oy < -r || y + oy > size + r) return;
      g.save();
      g.translate(x + ox, y + oy);
      paint();
      g.restore();
    }));
  };
  g.lineCap = 'round';
  for (let i = 0; i < 620; i += 1) {
    const [x, y, turn, t, kind] = [rand() * size, rand() * size, rand() * 6.283, rand(), rand()];
    const long = size * (0.013 + rand() * 0.012);
    wrap(x, y, size * 0.08, () => {
      g.rotate(turn);
      if (kind < 0.3) { // needles, in their threes
        g.strokeStyle = `rgb(${128 + t * 40},${84 + t * 30},${46 + t * 16})`;
        g.lineWidth = size * 0.0024;
        [-0.12, 0, 0.12].forEach((a) => {
          g.beginPath();
          g.moveTo(0, 0);
          g.lineTo(Math.cos(a) * long * 4, Math.sin(a) * long * 4);
          g.stroke();
        });
        return;
      }
      g.fillStyle = 'rgba(20,14,8,0.5)';
      g.beginPath();
      g.ellipse(size * 0.002, size * 0.003, long, long * 0.42, 0, 0, 7);
      g.fill();
      g.fillStyle = kind < 0.4 ? `rgb(${104 + t * 30},${108 + t * 24},${54})` : `rgb(${112 + t * 62},${80 + t * 46},${48 + t * 28})`;
      g.beginPath();
      g.ellipse(0, 0, long, long * 0.4, 0, 0, 7);
      g.fill();
    });
  }
});

// The edge of the woods from a long way off: hardwoods with pines above them.
// Four stretches of it side by side make a ring round the map.
const woods = (size) => canvasTexture(size * 4, size, (g, w, h) => {
  const rand = mulberry(97);
  const clump = (x, y, r, dark) => {
    for (let i = 0; i < 46; i += 1) {
      const a = rand() * 6.283;
      const d = Math.sqrt(rand()) * r;
      const lit = dark * (0.7 + 0.5 * (0.5 - (Math.sin(a) * d) / r / 2)) * (0.8 + rand() * 0.4);
      g.fillStyle = `rgb(${92 * lit},${108 * lit},${56 * lit})`;
      [-w, 0, w].forEach((o) => {
        g.beginPath();
        g.ellipse(x + o + Math.cos(a) * d, y + Math.sin(a) * d * 0.72, r * 0.22, r * 0.13, rand() * 3, 0, 7);
        g.fill();
      });
    }
  };
  // Pines behind, standing clear of everything else.
  for (let i = 0; i < 30; i += 1) {
    const x = ((i + rand() * 0.8) / 30) * w;
    const top = h * (0.04 + rand() * 0.24);
    g.strokeStyle = 'rgb(96,78,60)';
    g.lineWidth = h * 0.012;
    g.beginPath();
    g.moveTo(x, h);
    g.lineTo(x + (rand() - 0.5) * h * 0.05, top);
    g.stroke();
    for (let k = 0; k < 7; k += 1) clump(x + (rand() - 0.5) * h * 0.13, top + k * h * 0.034, h * (0.05 + k * 0.005), 0.8);
  }
  // Too dense to see through below the crowns.
  g.fillStyle = 'rgb(44,50,28)';
  g.fillRect(0, h * 0.5, w, h * 0.5);
  [[0.42, 0.72, 34], [0.6, 0.88, 40], [0.78, 1.02, 46]].forEach(([y, dark, n]) => {
    for (let i = 0; i < n; i += 1) clump(((i + rand() * 0.7) / n) * w, h * (y + (rand() - 0.5) * 0.14), h * (0.1 + rand() * 0.06), dark);
  });
  for (let i = 0; i < 70; i += 1) clump(rand() * w, h * (0.86 + rand() * 0.1), h * 0.07, 0.62 + rand() * 0.3);
});

// Leaves and blossom for a clump of azalea.
const azalea = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(79);
  for (let i = 0; i < 210; i += 1) {
    const r = Math.sqrt(rand()) * size * 0.42;
    const a = rand() * 6.283;
    const t = rand();
    const lit = 0.5 + (i / 210) * 0.5;
    const [x, y] = [size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r];
    const flower = i > 120 && rand() < 0.42;
    g.fillStyle = flower ? `rgb(${206 + t * 34},${98 + t * 62},${140 + t * 44})` : `rgb(${(70 + t * 40) * lit},${(96 + t * 40) * lit},${(44 + t * 20) * lit})`;
    g.beginPath();
    if (flower) g.arc(x, y, size * (0.024 + t * 0.014), 0, 7);
    else g.ellipse(x, y, size * 0.05, size * 0.022, rand() * 6.283, 0, 7);
    g.fill();
  }
});

const hedge = (size) => canvasTexture(size, size, (g) => {
  const rand = mulberry(81);
  g.fillStyle = '#1f2c14';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i += 1) {
    const t = rand();
    const lit = 0.45 + (i / 2600) * 0.6;
    const flower = i > 2300 && rand() < 0.16;
    g.fillStyle = flower
      ? `rgb(${214 + t * 30},${88 + t * 50},${134 + t * 40})`
      : `rgb(${(56 + t * 40) * lit},${(86 + t * 40) * lit},${(34 + t * 18) * lit})`;
    g.beginPath();
    g.ellipse(rand() * size, rand() * size, 5 + rand() * 4, 2.6 + rand() * 2, rand() * 6.283, 0, 6.283);
    g.fill();
  }
});

const grip = (size) => {
  const n = noiseField(size, 64, 2, 23);
  const rand = mulberry(29);
  return colorMap(size, (x, y, i) => {
    const s = rand() > 0.985 ? 60 : 0;
    const k = 20 + n[i] * 26 + s;
    return [k, k, k + 2];
  });
};

// White lettering on a transparent or solid plate, for building signs.
export const signTexture = (text, { ink = '#f3efe4', plate = null, font = '600 92px Georgia, serif' } = {}) => {
  const probe = document.createElement('canvas').getContext('2d');
  probe.font = font;
  const w = Math.ceil(probe.measureText(text).width) + 60;
  const tex = canvasTexture(w, 128, (g) => {
    if (plate) {
      g.fillStyle = plate;
      g.fillRect(0, 0, w, 128);
    }
    g.font = font;
    g.fillStyle = ink;
    g.textBaseline = 'middle';
    g.fillText(text, 30, 68);
  });
  tex.userData = { aspect: w / 128 };
  return tex;
};

// Rows of fans in washed-out shirts, seen from the field.
export const crowdTexture = () => canvasTexture(1024, 768, (g) => {
  const rand = mulberry(404);
  const shirts = ['#a8553a', '#b5714a', '#8f4a36', '#4d6674', '#374a58', '#b14a5f', '#c79b43', '#7f8a52', '#e0d6bf', '#2b2725', '#d2c6ab'];
  const skins = ['#f0c8a0', '#d8a078', '#a86c44', '#7a4a2c', '#53311e', '#e8b890'];
  const hair = ['#2a1c12', '#4a3018', '#8a6030', '#15100c', '#c8a050', '#b14a5f', '#7f8a52'];
  g.fillStyle = '#2b2d33';
  g.fillRect(0, 0, 1024, 768);
  const rows = 9;
  const dy = 768 / rows;
  // Back rows first, so the people in front overlap them.
  for (let r = 0; r < rows; r += 1) {
    const y = r * dy;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, y, 1024, 14);
    for (let c = 0; c < 23; c += 1) {
      const x = (c + 0.5) * (1024 / 23) + (rand() - 0.5) * 10;
      if (rand() > 0.05) {
        const up = rand() < 0.22;
        const h = y + 8 + rand() * 10;
        g.fillStyle = shirts[Math.floor(rand() * shirts.length)];
        g.beginPath();
        g.roundRect(x - 17, h + 26, 34, 52, 10);
        g.fill();
        const skin = skins[Math.floor(rand() * skins.length)];
        g.strokeStyle = skin;
        g.lineWidth = 7;
        g.lineCap = 'round';
        g.beginPath();
        [-1, 1].forEach((k) => {
          g.moveTo(x + k * 16, h + 34);
          if (up) g.lineTo(x + k * 21, h - 4);
          else g.lineTo(x + k * 19, h + 60);
        });
        g.stroke();
        g.fillStyle = hair[Math.floor(rand() * hair.length)];
        g.beginPath();
        g.arc(x, h + 13, 12, 0, 7);
        g.fill();
        g.fillStyle = skin;
        g.beginPath();
        g.ellipse(x, h + 17, 9, 10, 0, 0, 7);
        g.fill();
      }
    }
  }
});

// Shelves of book spines. One tile is two shelves high.
export const spineTexture = () => canvasTexture(1024, 512, (g) => {
  const rand = mulberry(77);
  const cloth = ['#6e1f1c', '#20386b', '#2f5a3a', '#7a5a22', '#3b2a4f', '#8a3a1e', '#1f4f58', '#54534c', '#9a8a62', '#b04a20', '#24262c'];
  g.fillStyle = '#1b120b';
  g.fillRect(0, 0, 1024, 512);
  [0, 256].forEach((y) => {
    let x = 4;
    while (x < 1016) {
      const w = 13 + rand() * 24;
      const h = 150 + rand() * 66;
      if (rand() < 0.05) x += 20 + rand() * 40;
      const base = cloth[Math.floor(rand() * cloth.length)];
      const shade = g.createLinearGradient(x, 0, x + w, 0);
      shade.addColorStop(0, 'rgba(0,0,0,0.45)');
      shade.addColorStop(0.35, 'rgba(255,255,255,0.14)');
      shade.addColorStop(1, 'rgba(0,0,0,0.5)');
      const top = y + 232 - h;
      g.fillStyle = base;
      g.fillRect(x, top, w - 1, h);
      g.fillStyle = shade;
      g.fillRect(x, top, w - 1, h);
      g.fillStyle = rand() < 0.6 ? 'rgba(226,190,110,0.85)' : 'rgba(240,236,224,0.8)';
      g.fillRect(x + 3, top + 18, w - 7, 4);
      g.fillRect(x + 3, top + h - 30, w - 7, 4);
      if (w > 20) g.fillRect(x + w / 2 - 3, top + 40, 6, h * 0.35);
      x += w;
    }
    g.fillStyle = '#7a5230';
    g.fillRect(0, y + 232, 1024, 24);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fillRect(0, y + 250, 1024, 6);
  });
});

// Small waves for the surface of a lake.
export const rippleTexture = () => normalMap(256, noiseField(256, 6, 4, 61), 9);

const nextFrame = () => new Promise((resolve) => {
  setTimeout(resolve, 0);
});

// Painted one per task so the loading bar keeps moving.
export async function makeTextures(onProgress) {
  const jobs = {
    brick: () => brick(512, 10, 28, 3, [[192, 102, 62], [204, 118, 74], [178, 90, 56], [210, 134, 92], [150, 78, 56]], [200, 186, 164], 3, 2.4, true),
    pavers: () => brick(512, 10, 20, 2.4, [[178, 110, 78], [190, 124, 90], [162, 96, 70], [196, 138, 106], [146, 88, 70]], [130, 116, 98], 13, 2),
    concrete: () => concrete(512, [208, 200, 184], 7, 2),
    stone: () => concrete(256, [222, 212, 192], 27, 0),
    grass: () => grass(512),
    wood: () => wood(512),
    roof: () => roofTile(512),
    bark: () => bark(256),
    scales: () => scales(512),
    leaves: () => leaves(256),
    moss: () => moss(256),
    frond: () => frond(256),
    needles: () => needles(256),
    azalea: () => azalea(128),
    litter: () => litter(512),
    woods: () => woods(256),
    hedge: () => hedge(256),
    grip: () => grip(128),
  };
  const out = {};
  const names = Object.keys(jobs);
  for (let i = 0; i < names.length; i += 1) {
    out[names[i]] = jobs[names[i]]();
    onProgress((i + 1) / names.length);
    await nextFrame(); // eslint-disable-line no-await-in-loop
  }
  return out;
}
