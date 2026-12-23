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

// Running-bond bricks. `cols` bricks across and `rows` courses up one tile.
function brick(size, cols, rows, joint, palette, mortar, seed, bump) {
  const rand = mulberry(seed);
  const tones = Array.from({ length: cols * rows }, () => {
    const c = palette[Math.floor(rand() * palette.length)];
    const k = 0.84 + rand() * 0.3;
    return [c[0] * k, c[1] * k, c[2] * k];
  });
  const fine = noiseField(size, 64, 2, seed + 1);
  const wide = noiseField(size, 4, 3, seed + 2);
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    const v = (y / size) * rows;
    const row = Math.floor(v);
    const u = (x / size) * cols + (row % 2) * 0.5;
    const col = Math.floor(u) % cols;
    const du = Math.min(u - Math.floor(u), 1 - (u - Math.floor(u))) * (size / cols);
    const dv = Math.min(v - row, 1 - (v - row)) * (size / rows);
    const edge = Math.min(du, dv) + (fine[i] - 0.5) * 1.6;
    const k = clamp01((edge - joint * 0.5) / 1.4);
    const tone = tones[row * cols + col];
    const grain = 0.8 + fine[i] * 0.3 + (wide[i] - 0.5) * 0.35;
    height[i] = k * (0.8 + fine[i] * 0.3);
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
      ? `rgb(${140 + t * 40},${128 + t * 36},${70 + t * 20})`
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

const roofTile = (size) => {
  const n = noiseField(size, 32, 2, 71);
  const height = new Float32Array(size * size);
  const map = colorMap(size, (x, y, i) => {
    const u = ((x / size) * 8) % 1;
    const v = ((y / size) * 6) % 1;
    const round = Math.sin(u * Math.PI);
    height[i] = round * 0.8 + v * 0.35;
    const k = (0.45 + round * 0.6) * (0.65 + v * 0.45) * (0.8 + n[i] * 0.4);
    return [168 * k, 88 * k, 60 * k];
  });
  return { map, normalMap: normalMap(size, height, 3) };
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
  for (let i = 0; i < 90; i += 1) {
    const x = w * (0.2 + rand() * 0.6);
    const len = h * (0.35 + rand() * 0.6);
    const t = rand();
    g.strokeStyle = `rgb(${128 + t * 46},${134 + t * 42},${108 + t * 34})`;
    g.lineWidth = 1.4 + rand() * 2;
    g.beginPath();
    g.moveTo(x, 0);
    g.bezierCurveTo(x + (rand() - 0.5) * 30, len * 0.35, x + (rand() - 0.5) * 36, len * 0.7, w / 2 + (x - w / 2) * 0.4, len);
    g.stroke();
  }
});

const frond = (size) => canvasTexture(size, size / 2, (g, w, h) => {
  const rand = mulberry(61);
  g.lineCap = 'round';
  g.strokeStyle = '#8a8a4c';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(0, h / 2);
  g.lineTo(w * 0.94, h / 2);
  g.stroke();
  // Pointed leaflets with real gaps, so fronds stay feathery at a distance.
  for (let i = 0; i < 34; i += 1) {
    const x = w * (0.1 + (i / 34) * 0.82);
    const len = h * 0.48 * Math.sin(Math.PI * (0.14 + (i / 34) * 0.8)) ** 0.6;
    [-1, 1].forEach((k) => {
      const t = rand();
      const reach = len * (0.82 + rand() * 0.18);
      g.fillStyle = `rgb(${72 + t * 40},${100 + t * 44},${44 + t * 22})`;
      g.beginPath();
      g.moveTo(x - 5, h / 2);
      g.lineTo(Math.min(w - 2, x + reach * 0.75), h / 2 + k * reach);
      g.lineTo(x + 5, h / 2);
      g.fill();
    });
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
    brick: () => brick(512, 10, 28, 3, [[158, 78, 52], [172, 90, 60], [142, 66, 46], [180, 104, 72], [126, 62, 48]], [176, 164, 146], 3, 2.2),
    pavers: () => brick(512, 10, 20, 2.4, [[158, 98, 78], [170, 112, 90], [142, 86, 72], [176, 122, 98], [132, 82, 74]], [112, 100, 88], 13, 0),
    concrete: () => concrete(512, [208, 200, 184], 7, 2),
    stone: () => concrete(256, [222, 212, 192], 27, 0),
    grass: () => grass(512),
    wood: () => wood(512),
    roof: () => roofTile(256),
    bark: () => bark(256),
    scales: () => scales(512),
    leaves: () => leaves(256),
    moss: () => moss(256),
    frond: () => frond(512),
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
