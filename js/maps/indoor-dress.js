// What hangs on the walls and how the light falls, for the levels with rooms in
// them. Everything printed shares one texture and all the lamplight one mesh.
import {
  AdditiveBlending, CanvasTexture, DoubleSide, Mesh, MeshLambertMaterial, ShaderMaterial, SRGBColorSpace,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';
import { place } from '../buildings.js';
import { WALL } from '../world.js';

export const SERIF = 'Georgia, "Times New Roman", serif';
export const BLOCK = '"Arial Black", "Archivo Black", Impact, sans-serif';
export const HAND = '"Permanent Marker", "Comic Sans MS", cursive';
export const TYPED = '"Special Elite", "Courier New", monospace';

// One line of text in a print, shrunk if need be to stay inside `room`.
export function words(g, string, x, y, size, ink, { font = SERIF, align = 'center', room = Infinity } = {}) {
  g.font = `700 ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillStyle = ink;
  const wide = g.measureText(string).width;
  g.save();
  g.translate(x, y);
  if (wide > room) g.scale(room / wide, room / wide);
  g.fillText(string, 0, 0);
  g.restore();
}

export const blob = (g, x, y, rx, ry, color, turn = 0) => {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, rx, ry, turn, 0, 7);
  g.fill();
};

export const outline = (g, points, color) => {
  g.fillStyle = color;
  g.beginPath();
  points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y));
  g.fill();
};

// A gator on a board, as drawn by somebody aged seven.
export function gator(g, x, y, k, body = '#5f7d45') {
  g.save();
  g.translate(x, y);
  g.scale(k, k);
  outline(g, [[-46, 0], [-20, -9], [16, -10], [28, -14], [48, -7], [50, -1], [28, 3], [14, 8], [-18, 8]], body);
  [-16, 12].forEach((u) => g.fillRect(u, 5, 7, 11));
  for (let i = 0; i < 6; i += 1) outline(g, [[-30 + i * 8, -7], [-26 + i * 8, -15], [-22 + i * 8, -8]], body);
  blob(g, 26, -14, 4, 4, '#f3ead2');
  blob(g, 27, -14, 1.6, 1.6, '#1d1a16');
  g.fillStyle = '#a8553a';
  g.fillRect(-34, 16, 68, 4);
  [-24, 24].forEach((u) => blob(g, u, 23, 4, 4, '#1d1a16'));
  g.restore();
}

// The same as `outline`, with the corners rounded off: animals, clouds, wings.
export const silhouette = (g, points, color) => {
  const mid = (i) => {
    const [p, q] = [points[i % points.length], points[(i + 1) % points.length]];
    return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  };
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(...mid(0));
  for (let i = 1; i <= points.length; i += 1) g.quadraticCurveTo(...points[i % points.length], ...mid(i));
  g.fill();
};

// Collects prints, then lays them all out on one sheet. `hang` centres one on
// (x, y) of whatever `place` last faced and `lay` puts one on any four corners,
// anticlockwise from the bottom left; `draw(g, w, h)` works in centimetres.
// `fine` is how sharp it is: 1 to read, less for a big mural.
export function printer(kit) {
  const list = [];
  const size = kit.high ? 2048 : 1024;
  // Rows of prints, tallest first: [x, y, width, height] of each in pixels, or
  // nothing if they do not all fit.
  const pack = (scale) => {
    let [x, y, row] = [0, 0, 0];
    const boxes = list.map((p) => {
      const [w, h] = [p.w, p.h].map((v) => Math.ceil(v * p.fine * scale));
      if (x + w > size) [x, y, row] = [0, y + row + 2, 0];
      x += w + 2;
      row = Math.max(row, h);
      return [x - w - 2, y, w, h];
    });
    return y + row <= size && boxes.every((b) => b[2] <= size) ? boxes : null;
  };
  return {
    lay(points, w, h, draw, { fine = 1, tint = 1 } = {}) {
      const {
        ox, oy, oz, sin, cos,
      } = kit.m.brick;
      list.push({
        from: {
          ox, oy, oz, sin, cos,
        }, points, w, h, draw, fine, tint: Array.isArray(tint) ? tint : [tint, tint, tint],
      });
    },
    hang(x, y, z, w, h, draw, opts) {
      const [hw, hh] = [w / 2, h / 2];
      this.lay([[x - hw, y - hh, z], [x + hw, y - hh, z], [x + hw, y + hh, z], [x - hw, y + hh, z]], w, h, draw, opts);
    },
    // The atlas wrapped round a ball.
    globe(x, y, z, r) {
      this.lay([x, y, z], 3.6, 1.8, atlas, { fine: 0.8 });
      list[list.length - 1].round = r;
    },
    finish() {
      list.sort((a, b) => b.h * b.fine - a.h * a.fine);
      let scale = kit.high ? 150 : 75; // pixels to the metre
      while (!pack(scale)) scale *= 0.94;
      const boxes = pack(scale);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const g = canvas.getContext('2d');
      const b = new Batch();
      list.forEach((p, i) => {
        const [px, py, pw, ph] = boxes[i];
        g.save();
        g.beginPath();
        g.rect(px, py, pw, ph);
        g.clip();
        g.translate(px, py);
        g.scale(pw / (p.w * 100), ph / (p.h * 100));
        p.draw(g, p.w * 100, p.h * 100);
        g.restore();
        Object.assign(b, p.from);
        const [u0, u1] = [(px + 0.5) / size, (px + pw - 0.5) / size];
        const [v0, v1] = [1 - (py + ph - 0.5) / size, 1 - (py + 0.5) / size];
        if (p.round) {
          const [cx, cy, cz] = p.points;
          const at = (i, j) => {
            const [a, t] = [(i / 24) * Math.PI * 2, (j / 12) * Math.PI];
            return [cx + Math.sin(a) * Math.sin(t) * p.round, cy - Math.cos(t) * p.round, cz + Math.cos(a) * Math.sin(t) * p.round];
          };
          const uv = (i, j) => [u0 + ((u1 - u0) * i) / 24, v0 + ((v1 - v0) * j) / 12];
          for (let i = 0; i < 24; i += 1) {
            for (let j = 0; j < 12; j += 1) {
              const quad = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]];
              const cut = j === 0 ? [0, 2, 3] : [0, 1, 2, 3].slice(0, j === 11 ? 3 : 4);
              b.poly(cut.map((k) => at(...quad[k])), p.tint, cut.map((k) => uv(...quad[k])));
            }
          }
        } else b.poly(p.points, p.tint, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
      });
      const map = kit.own(new CanvasTexture(canvas));
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 8;
      kit.add(new Mesh(b.geometry(), new MeshLambertMaterial({
        map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      })), { shadow: false }).receiveShadow = true;
    },
  };
}

// Lamplight you can see: cones in the air, pools on the floor and washes up a
// wall, brightest where it leaves the lamp.
export function lamplight(kit) {
  const b = new Batch();
  // A polygon with a colour for each corner.
  const fade = (points, tints) => {
    b.poly(points);
    tints.forEach((c, i) => c.forEach((v, k) => {
      b.color[b.color.length - (tints.length - i) * 3 + k] = v;
    }));
  };
  const dark = [0, 0, 0];
  return {
    fade,
    pool(x, z, rx, tint, { rz = rx, y = 0.03 } = {}) {
      b.at(x, y, z);
      for (let i = 0; i < 20; i += 1) {
        const at = (k, r) => [Math.sin((k / 20) * 6.2832) * rx * r, 0, Math.cos((k / 20) * 6.2832) * rz * r];
        const half = tint.map((v) => v * 0.45);
        fade([[0, 0, 0], at(i, 0.55), at(i + 1, 0.55)], [tint, half, half]);
        fade([at(i, 0.55), at(i, 1), at(i + 1, 1), at(i + 1, 0.55)], [half, dark, dark, half]);
      }
    },
    // Up the wall that `place` last faced, or down it if y1 is below y0.
    wash(x0, x1, y0, y1, z, tint) {
      const {
        ox, oy, oz, sin, cos,
      } = kit.m.brick;
      Object.assign(b, {
        ox, oy, oz, sin, cos,
      });
      const points = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
      if (y1 < y0) fade(points.reverse(), [dark, dark, tint, tint]);
      else fade(points, [tint, tint, dark, dark]);
    },
    cone(x, z, y0, y1, wide, tint, narrow = 0.12) {
      b.at(x, 0, z);
      for (let i = 0; i < 16; i += 1) {
        const at = (k, y, r) => [Math.sin((k / 16) * 6.2832) * r, y, Math.cos((k / 16) * 6.2832) * r];
        fade([at(i, y0, wide), at(i + 1, y0, wide), at(i + 1, y1, narrow), at(i, y1, narrow)], [dark, dark, tint, tint]);
      }
    },
    finish() {
      const mesh = new Mesh(b.geometry(), new ShaderMaterial({
        blending: AdditiveBlending,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        vertexShader: `attribute vec3 color;
          varying vec3 tint;
          varying vec3 n;
          varying vec3 toEye;
          varying float level;
          void main() {
            vec4 eye = modelViewMatrix * vec4(position, 1.0);
            tint = color;
            n = normalMatrix * normal;
            toEye = -eye.xyz;
            level = step(0.9, normal.y);
            gl_Position = projectionMatrix * eye;
          }`,
        // A cone has no edge, so it goes faint where it turns away from you.
        fragmentShader: `varying vec3 tint;
          varying vec3 n;
          varying vec3 toEye;
          varying float level;
          void main() {
            float facing = abs(dot(normalize(n.xz + 1e-5), normalize(toEye.xz + 1e-5)));
            gl_FragColor = vec4(tint * mix(pow(facing, 2.2), 1.0, level), 1.0);
          }`,
      }));
      mesh.renderOrder = 4;
      kit.scene.add(mesh);
    },
  };
}

// Goes round the walls of a rectangle, from inside it or from outside, and calls
// `draw(from, to)` for each stretch that has no opening between two heights,
// standing in front of it.
export function around(m, world, r, [y0, y1], draw, outside = false) {
  world.walls.forEach((w) => {
    const [lo, hi, a, b] = w.axis === 'x' ? [r.z0, r.z1, r.x0, r.x1] : [r.x0, r.x1, r.z0, r.z1];
    if ((w.at !== lo && w.at !== hi) || w.from >= b || w.to <= a) return;
    const high = (w.at === lo) !== outside;
    const out = w.at + (high ? WALL / 2 : -WALL / 2);
    if (w.axis === 'x') place(m, 0, 0, out, high ? 0 : Math.PI);
    else place(m, out, 0, 0, high ? Math.PI / 2 : -Math.PI / 2);
    const flip = (w.axis === 'x') !== high;
    const cuts = [...w.doors.map(([c, width, head]) => [c, width, 0, head]), ...w.windows]
      .filter(([, , sill, head]) => sill < y1 && head > y0)
      .map(([c, width]) => [c - width / 2 - 0.14, c + width / 2 + 0.14])
      .sort((p, q) => p[0] - q[0]);
    const reach = outside ? WALL / 2 : 0;
    let u = Math.max(a - reach, w.from);
    const end = Math.min(b + reach, w.to);
    [...cuts, [end, end]].forEach(([from, to]) => {
      const stop = Math.min(from, end);
      if (stop - u > 0.05) draw(flip ? -stop : u, flip ? -u : stop);
      u = Math.max(u, to);
    });
  });
}

export const ball = (b, x, y, z, r, tint, sides = 12) => b.tube([-1, -0.9, -0.6, 0, 0.6, 0.9, 1].map((k) => [x, y + k * r, z, Math.max(0.01, Math.sqrt(1 - k * k) * r)]), sides, tint, { cap: false });

// The world on a sheet, 360 wide and 180 high, good enough for a school.
const LANDS = [
  [[-168, 66], [-125, 70], [-95, 72], [-80, 73], [-62, 60], [-55, 52], [-66, 44], [-75, 38], [-81, 31], [-80, 25], [-83, 29], [-90, 30], [-97, 26], [-95, 18], [-88, 16], [-83, 9], [-78, 8], [-85, 12], [-95, 15], [-106, 23], [-112, 31], [-118, 34], [-124, 41], [-124, 48], [-135, 58], [-152, 58], [-165, 60]],
  [[-58, 78], [-30, 83], [-20, 75], [-40, 65], [-48, 61], [-54, 70]],
  [[-78, 8], [-62, 10], [-50, 1], [-35, -6], [-39, -17], [-48, -26], [-58, -36], [-66, -45], [-69, -54], [-74, -50], [-71, -30], [-70, -18], [-80, -6]],
  [[-16, 15], [-17, 22], [-9, 32], [10, 37], [20, 32], [32, 31], [43, 12], [51, 11], [40, -4], [40, -16], [33, -27], [20, -35], [15, -25], [12, -6], [8, 4], [-8, 5]],
  [[-9, 37], [-9, 43], [0, 49], [8, 54], [10, 58], [6, 62], [20, 70], [40, 67], [70, 73], [105, 77], [140, 73], [178, 68], [162, 58], [155, 52], [142, 54], [130, 43], [122, 39], [121, 30], [108, 21], [105, 10], [100, 14], [98, 8], [94, 17], [86, 21], [80, 13], [76, 9], [72, 20], [66, 25], [57, 26], [48, 30], [56, 18], [44, 13], [35, 28], [35, 36], [27, 37], [22, 38], [13, 45], [8, 44], [0, 40], [-5, 36]],
  [[114, -22], [122, -17], [131, -12], [142, -11], [146, -19], [153, -27], [149, -38], [138, -34], [129, -32], [115, -34]],
  [[-180, -72], [-60, -66], [60, -67], [180, -70], [180, -90], [-180, -90]],
];
export function atlas(g, w, h) {
  const at = ([lon, lat]) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];
  g.fillStyle = '#6f9aa0';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(30,60,70,0.35)';
  g.lineWidth = h / 260;
  for (let i = 1; i < 12; i += 1) g.strokeRect(-9, -9, (i / 12) * w + 9, h + 18);
  for (let i = 1; i < 6; i += 1) g.strokeRect(-9, -9, w + 18, (i / 6) * h + 9);
  LANDS.forEach((land, i) => outline(g, land.map(at), ['#c9a55c', '#e6ddc4', '#a9713f', '#c4823f', '#8f9a5a', '#b5583c', '#e6ddc4'][i]));
  [[138, 37, 3, 7], [-3, 54, 3, 5], [47, -19, 2.4, 6], [113, 0, 6, 5], [102, -1, 3, 6], [140, -5, 8, 3], [172, -42, 3, 6], [-79, 22, 5, 1.6]].forEach(([lon, lat, rx, ry]) => {
    const [x, y] = at([lon, lat]);
    blob(g, x, y, (rx / 360) * w, (ry / 180) * h, '#a9713f');
  });
}
