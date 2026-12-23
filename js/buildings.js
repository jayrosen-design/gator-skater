// Architectural parts, and the facades of the campus landmarks drawn over the
// plain boxes in maps/campus.js.

const CAP = 0.96;

// Moves every material batch to the same origin.
export const place = (m, x, y, z, yaw) => {
  Object.values(m).forEach((b) => b.at(x, y, z, yaw));
};

const FACES = {
  S: (s) => [s.x, s.z + s.d / 2, 0, s.w],
  N: (s) => [s.x, s.z - s.d / 2, Math.PI, s.w],
  E: (s) => [s.x + s.w / 2, s.z, Math.PI / 2, s.d],
  W: (s) => [s.x - s.w / 2, s.z, -Math.PI / 2, s.d],
};

// Stand in front of one side of a building, facing out along +z.
export const face = (m, s, side) => {
  const [x, z, yaw, width] = FACES[side](s);
  place(m, x, 0, z, yaw);
  return width;
};

export const flat = (b, x0, y0, x1, y1, z = 0, tint = 1) => {
  b.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint);
};

// A brick wall with real, recessed window openings.
export function windowWall(m, {
  x0, x1, y0, y1, cols, rows, w, h, sill = 0.9, depth = 0.24, panes = 2, wall = 'brick', lintel = true,
}) {
  const cw = (x1 - x0) / cols;
  const ch = (y1 - y0) / rows;
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = x0 + cw * c;
      const cy = y0 + ch * r;
      const a = cx + (cw - w) / 2;
      const b = a + w;
      const lo = cy + sill;
      const hi = lo + h;
      const brick = m[wall];
      flat(brick, cx, cy, a, cy + ch);
      flat(brick, b, cy, cx + cw, cy + ch);
      flat(brick, a, cy, b, lo);
      flat(brick, a, hi, b, cy + ch);
      const d = -depth;
      m.stone.poly([[a, lo, 0], [b, lo, 0], [b, lo, d], [a, lo, d]], 0.8);
      m.stone.poly([[a, hi, d], [b, hi, d], [b, hi, 0], [a, hi, 0]], 0.45);
      m.stone.poly([[a, lo, 0], [a, lo, d], [a, hi, d], [a, hi, 0]], 0.7);
      m.stone.poly([[b, lo, d], [b, lo, 0], [b, hi, 0], [b, hi, d]], 0.7);
      const shade = 0.7 + ((r * 7 + c * 13) % 5) * 0.13;
      flat(m.glass, a, lo, b, hi, d, shade);
      for (let p = 1; p < panes; p += 1) {
        const px = a + (w * p) / panes;
        flat(m.stone, px - 0.035, lo, px + 0.035, hi, d + 0.03, 0.92);
      }
      flat(m.stone, a, lo + h * 0.62, b, lo + h * 0.62 + 0.06, d + 0.03, 0.92);
      m.stone.box(a - 0.08, lo - 0.14, 0, b + 0.08, lo, 0.1);
      if (lintel) m.stone.box(a - 0.08, hi, 0, b + 0.08, hi + 0.2, 0.05);
    }
  }
}

const archPoints = (w, h, spring, steps = 7) => {
  const pts = [[w / 2, 0], [w / 2, h * spring]];
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    pts.push([(w / 2) * Math.cos((t * Math.PI) / 2) ** 0.8, h * (spring + (1 - spring) * Math.sin((t * Math.PI) / 2) ** 1.15)]);
  }
  for (let i = pts.length - 2; i >= 0; i -= 1) pts.push([-pts[i][0], pts[i][1]]);
  return pts;
};

// Pointed Collegiate Gothic window with a stone surround and tracery.
export function gothicWindow(m, cx, y, w, h, {
  spring = 0.62, bars = 3, glass = 'glass', surround = 0.32,
} = {}) {
  const inner = archPoints(w, h, spring);
  const outer = archPoints(w + surround * 2, h + surround * 1.5, spring);
  const z = 0.16;
  m[glass].poly(inner.map(([x, py]) => [cx + x, y + py, 0.03]), 0.85);
  for (let i = 0; i < inner.length - 1; i += 1) {
    const [ax, ay] = inner[i];
    const [bx, by] = inner[i + 1];
    const [cx2, cy2] = outer[i + 1];
    const [dx, dy] = outer[i];
    const p = (px, py, pz) => [cx + px, y + py, pz];
    m.stone.poly([p(ax, ay, z), p(dx, dy, z), p(cx2, cy2, z), p(bx, by, z)], 1);
    m.stone.poly([p(ax, ay, 0.03), p(ax, ay, z), p(bx, by, z), p(bx, by, 0.03)], 0.6);
    m.stone.poly([p(dx, dy, z), p(dx, dy, 0), p(cx2, cy2, 0), p(cx2, cy2, z)], 0.8);
  }
  for (let i = 1; i < bars; i += 1) {
    const x = -w / 2 + (w * i) / bars;
    const top = spring + (1 - spring) * (1 - Math.abs(x) / (w / 2)) * 0.8;
    m.stone.box(cx + x - 0.05, y, 0.03, cx + x + 0.05, y + h * top, 0.11, 0.95);
  }
  [0.32, spring].forEach((k) => {
    m.stone.box(cx - w / 2, y + h * k - 0.05, 0.03, cx + w / 2, y + h * k + 0.05, 0.1, 0.95);
  });
  m.stone.box(cx - w / 2 - surround, y - 0.22, 0, cx + w / 2 + surround, y, 0.26);
}

// Pitched roof over a building, ridge along x or z.
export function gable(m, s, base, rise, ridge, over = 0.5) {
  place(m, s.x, base, s.z, 0);
  const w = s.w / 2;
  const d = s.d / 2;
  const roof = (pts, slope) => {
    const [a, b] = pts;
    const len = Math.hypot(b[0] - a[0], b[2] - a[2]);
    m.roof.poly(pts, 1, [[0, 0], [len / 2, 0], [len / 2, slope / 2], [0, slope / 2]]);
  };
  if (ridge === 'x') {
    const slope = Math.hypot(d, rise);
    roof([[-w - over, 0, d + over], [w + over, 0, d + over], [w + over, rise, 0], [-w - over, rise, 0]], slope);
    roof([[w + over, 0, -d - over], [-w - over, 0, -d - over], [-w - over, rise, 0], [w + over, rise, 0]], slope);
    m.brick.poly([[w, 0, d], [w, 0, -d], [w, rise, 0]]);
    m.brick.poly([[-w, 0, -d], [-w, 0, d], [-w, rise, 0]]);
  } else {
    const slope = Math.hypot(w, rise);
    roof([[w + over, 0, d + over], [w + over, 0, -d - over], [0, rise, -d - over], [0, rise, d + over]], slope);
    roof([[-w - over, 0, -d - over], [-w - over, 0, d + over], [0, rise, d + over], [0, rise, -d - over]], slope);
    m.brick.poly([[w, 0, -d], [-w, 0, -d], [0, rise, -d]]);
    m.brick.poly([[-w, 0, d], [w, 0, d], [0, rise, d]]);
  }
}

export const flatRoof = (m, s, top) => {
  place(m, s.x, 0, s.z, 0);
  m.stone.box(-s.w / 2 - 0.25, top - 0.7, -s.d / 2 - 0.25, s.w / 2 + 0.25, top, s.d / 2 + 0.25, CAP, { bottom: true });
};

function libraryWest(m, s, sign) {
  const width = face(m, s, 'S');
  const h = s.top;
  const hw = width / 2;
  windowWall(m, {
    x0: -hw, x1: -9, y0: 1.5, y1: 7.6, cols: 8, rows: 2, w: 1.7, h: 1.9, sill: 0.6,
  });
  windowWall(m, {
    x0: 9, x1: hw, y0: 1.5, y1: 7.6, cols: 8, rows: 2, w: 1.7, h: 1.9, sill: 0.6,
  });
  windowWall(m, {
    x0: -hw, x1: hw, y0: 8.4, y1: h - 0.7, cols: 24, rows: 3, w: 1.05, h: 2.7, sill: 0.45, lintel: false,
  });
  for (let c = 0; c <= 24; c += 1) {
    const x = -hw + (width / 24) * c;
    m.stone.box(x - 0.2, 8.4, 0, x + 0.2, h - 0.7, 0.42);
  }
  m.stone.box(-hw, 7.6, 0, hw, 8.4, 0.5, 1, { bottom: true });
  // Two-storey glass entrance wall.
  flat(m.glass, -9, 1.5, 9, 7.6, 0.02, 1.15);
  for (let i = 0; i <= 8; i += 1) {
    const x = -9 + i * 2.25;
    m.steel.box(x - 0.06, 1.5, 0, x + 0.06, 7.6, 0.2, 0.9);
  }
  [3.9, 5.2].forEach((y) => m.steel.box(-9, y - 0.05, 0, 9, y + 0.05, 0.16, 0.9));
  [-9.3, 9.3].forEach((x) => m.stone.box(x - 0.5, 1.5, 0, x + 0.5, 7.6, 0.6));
  m.stone.box(-5, 4.25, 0, 5, 4.6, 2.4, 1, { bottom: true });
  sign('LIBRARY WEST', 0, 8, 0.52, 7, 0.62, '#3a332b');
  ['E', 'W'].forEach((side) => {
    const w = face(m, s, side);
    windowWall(m, {
      x0: -w / 2, x1: w / 2, y0: 0, y1: h - 0.7, cols: 6, rows: 5, w: 1.1, h: 2.2,
    });
  });
  flatRoof(m, s, h);
}

function smathers(m, s, sign) {
  const h = s.top;
  const width = face(m, s, 'S');
  const hw = width / 2;
  flat(m.brick, -hw, 0, hw, h);
  m.stone.box(-hw, 0, 0, hw, 1.1, 0.18);
  m.stone.box(-hw, h - 0.8, 0, hw, h, 0.3, 1, { bottom: true });
  for (let i = 0; i < 9; i += 1) {
    const x = -hw + (width / 9) * (i + 0.5);
    if (i !== 4) {
      gothicWindow(m, x, 4.6, 2.5, 6.6);
      m.glass.box(x - 0.95, 1.7, 0.01, x + 0.95, 3.4, 0.03, 0.8);
      m.stone.box(x - 1.1, 3.4, 0, x + 1.1, 3.65, 0.14);
      m.stone.box(x - 0.04, 1.7, 0.02, x + 0.04, 3.4, 0.09);
    }
    if (i > 0) {
      const bx = -hw + (width / 9) * i;
      m.brick.box(bx - 0.45, 0, 0, bx + 0.45, h - 3, 0.8);
      m.stone.poly([[bx - 0.5, h - 3, 0.85], [bx + 0.5, h - 3, 0.85], [bx + 0.5, h - 1.9, 0], [bx - 0.5, h - 1.9, 0]]);
    }
  }
  m.stone.box(-2.6, 0.9, 0, 2.6, 8.2, 0.5);
  place(m, s.x, 0, s.z + s.d / 2 + 0.48, 0);
  gothicWindow(m, 0, 0.95, 2.4, 4.4, { bars: 2, glass: 'dark' });
  sign('SMATHERS LIBRARY', 0, 6.6, 0.04, 4.6, 0.5, '#3a332b');
  ['E', 'W'].forEach((side) => {
    const w = face(m, s, side);
    flat(m.brick, -w / 2, 0, w / 2, h);
    [-5, 0, 5].forEach((x) => gothicWindow(m, x, 4.6, 2.3, 6.2));
  });
  gable(m, s, h, 6.5, 'x');
}

function hall(m, s, sides, cols, rows, name, sign) {
  sides.forEach((side) => {
    const w = face(m, s, side);
    windowWall(m, {
      x0: -w / 2, x1: w / 2, y0: 0.9, y1: s.top - 0.6, cols: Math.round((cols * w) / Math.max(s.w, s.d)), rows, w: 1.35, h: 2.1, sill: 1,
    });
    m.stone.box(-w / 2, 0, 0, w / 2, 0.9, 0.14);
    m.stone.box(-w / 2, s.top - 0.6, 0, w / 2, s.top, 0.32, 1, { bottom: true });
    if (name && side === sides[0]) {
      m.stone.box(-2.4, 0, 0, 2.4, 4.6, 0.5);
      m.dark.box(-1.3, 0, 0.4, 1.3, 3, 0.55);
      sign(name, 0, 3.8, 0.54, 4.2, 0.46, '#3a332b');
    }
  });
}

function auditorium(m, s, sign) {
  const nave = {
    x: 28, z: s.z, w: 24, d: s.d,
  };
  const front = -s.d / 2;
  face(m, nave, 'N');
  flat(m.brick, -12, 0, 12, 11);
  m.stone.box(-12, 0, 0, 12, 0.9, 0.16);
  gothicWindow(m, 0, 5.4, 6.4, 10, { bars: 5, spring: 0.56 });
  [-8, 8].forEach((x) => gothicWindow(m, x, 4.2, 2, 5));
  [-12, -5.2, 5.2, 12].forEach((x) => {
    m.brick.box(x - 0.6, 0, 0, x + 0.6, 9.4, 0.9);
    m.stone.poly([[x - 0.65, 9.4, 0.95], [x + 0.65, 9.4, 0.95], [x + 0.65, 10.8, 0], [x - 0.65, 10.8, 0]]);
  });
  m.stone.box(-3, 0.6, 0, 3, 4.6, 0.35);
  [-1.5, 1.5].forEach((x) => m.dark.box(x - 1, 0.6, 0.3, x + 1, 3.3, 0.4));
  sign('UNIVERSITY AUDITORIUM', 0, 4, 0.38, 5.4, 0.46, '#3a332b');
  gable(m, nave, 11, 10, 'z', 0.4);
  // Copper flèche on the ridge.
  place(m, nave.x, 20.6, s.z + front + 9, 0);
  m.stone.box(-0.8, 0, -0.8, 0.8, 1.8, 0.8);
  const tip = [0, 8, 0];
  const c = [[-1, 1.8, 1], [1, 1.8, 1], [1, 1.8, -1], [-1, 1.8, -1]];
  c.forEach((p, i) => m.paint.poly([p, c[(i + 1) % 4], tip], [0.36, 0.52, 0.44]));
  [[13, 6], [47, 14]].forEach(([x, w]) => {
    const wing = {
      x, z: s.z, w, d: s.d,
    };
    face(m, wing, 'N');
    windowWall(m, {
      x0: -w / 2, x1: w / 2, y0: 0.6, y1: 7.6, cols: Math.round(w / 3), rows: 2, w: 1.2, h: 2.1,
    });
    flatRoof(m, wing, 8.3);
    const side = x < 28 ? 'W' : 'E';
    face(m, wing, side);
    flat(m.brick, -s.d / 2, 0, s.d / 2, 8);
  });
}

function tower(m, s, sign) {
  const h = s.top;
  const hw = s.w / 2;
  ['N', 'S', 'E', 'W'].forEach((side) => {
    face(m, s, side);
    flat(m.brick, -hw, 0, hw, h - 11);
    // Corner piers run the full height and frame a recessed centre.
    [-hw + 0.65, hw - 0.65].forEach((x) => m.brick.box(x - 0.75, 0, -0.4, x + 0.75, h - 1.2, 0.35));
    m.stone.box(-hw - 0.2, 0, 0, hw + 0.2, 1.8, 0.45);
    [9, 20, h - 11.4].forEach((y) => m.stone.box(-hw - 0.15, y, 0, hw + 0.15, y + 0.5, 0.42));
    [-1.15, 1.15].forEach((x) => {
      [[10.4, 8.4], [21.4, 13.6]].forEach(([y, wh]) => {
        flat(m.glass, x - 0.42, y, x + 0.42, y + wh, 0.03, 0.6);
        m.stone.box(x - 0.58, y - 0.1, 0, x - 0.42, y + wh, 0.16);
        m.stone.box(x + 0.42, y - 0.1, 0, x + 0.58, y + wh, 0.16);
        for (let k = 1; k < wh / 2.2; k += 1) {
          m.stone.box(x - 0.42, y + k * 2.2, 0.03, x + 0.42, y + k * 2.2 + 0.4, 0.12, 0.9);
        }
        m.stone.box(x - 0.58, y + wh, 0, x + 0.58, y + wh + 0.3, 0.2);
      });
    });
    // Belfry: louvred Gothic openings in stone.
    const b = h - 10.9;
    flat(m.stone, -hw, b, hw, h - 1.2);
    [-1.3, 1.3].forEach((x) => {
      gothicWindow(m, x, b + 0.7, 1.7, 7.6, { bars: 2, glass: 'dark', surround: 0.2 });
      for (let k = 0; k < 7; k += 1) {
        m.stone.box(x - 0.85, b + 1.2 + k * 0.75, 0.03, x + 0.85, b + 1.34 + k * 0.75, 0.13, 0.6);
      }
    });
    m.stone.box(-hw - 0.35, h - 1.4, 0, hw + 0.35, h - 0.6, 0.6, 1, { bottom: true });
    for (let k = -2; k <= 2; k += 1) m.stone.box(k * 1.5 - 0.42, h - 0.6, 0.1, k * 1.5 + 0.42, h + 0.3, 0.5);
  });
  face(m, s, 'N');
  gothicWindow(m, 0, 0.6, 1.9, 4.6, { bars: 2, glass: 'dark' });
  sign('CENTURY TOWER', 0, 6.9, 0.05, 3.4, 0.44, '#e9e1cc');
  place(m, s.x, h - 0.6, s.z, 0);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j]) => {
    const x = i * (hw - 0.1);
    const z = j * (hw - 0.1);
    m.stone.box(x - 0.45, 0, z - 0.45, x + 0.45, 1.6, z + 0.45);
    const c = [[x - 0.45, 1.6, z + 0.45], [x + 0.45, 1.6, z + 0.45], [x + 0.45, 1.6, z - 0.45], [x - 0.45, 1.6, z - 0.45]];
    c.forEach((p, k) => m.stone.poly([p, c[(k + 1) % 4], [x, 3.6, z]], 0.95));
  });
}

function marston(m, s, sign) {
  const w = face(m, s, 'E');
  const h = s.top;
  flat(m.brick, -w / 2, 0, w / 2, 4.2);
  windowWall(m, {
    x0: -w / 2, x1: w / 2, y0: 4.2, y1: h - 1.4, cols: 9, rows: 3, w: 3, h: 1.9, sill: 0.9, panes: 4,
  });
  for (let i = 0; i <= 9; i += 1) {
    const x = -w / 2 + (w / 9) * i;
    m.concrete.box(x - 0.35, 0, 0, x + 0.35, h - 1.4, 0.55);
  }
  m.concrete.box(-w / 2, 3.6, 0, w / 2, 4.4, 0.6, 1, { bottom: true });
  m.concrete.box(-w / 2, h - 1.4, 0, w / 2, h, 0.7, 1, { bottom: true });
  flat(m.glass, -5.6, 0.2, 5.6, 3.6, 0.04, 1.1);
  for (let i = 0; i <= 5; i += 1) m.steel.box(-5.6 + i * 2.24 - 0.05, 0, 0, -5.6 + i * 2.24 + 0.05, 3.6, 0.14);
  sign('MARSTON SCIENCE LIBRARY', 0, 4, 0.62, 9, 0.6, '#3a332b');
  face(m, s, 'N');
  flat(m.brick, -s.w / 2, 0, s.w / 2, h);
  flatRoof(m, s, h);
}

// Hazy blocks beyond the playable edge, so the horizon is not empty.
function skyline(m) {
  [[-104, -66, 34, 22, 14], [-112, 10, 26, 40, 18], [-106, 92, 40, 26, 22], [108, -58, 34, 30, 16],
    [112, 22, 30, 44, 20], [96, 86, 40, 24, 14], [-40, -112, 60, 22, 16], [48, -110, 52, 20, 13],
    [6, 112, 70, 24, 17]].forEach(([x, z, w, d, h]) => {
    const s = {
      x, z, w, d, top: h,
    };
    const sides = [x < -50 ? 'E' : null, x > 50 ? 'W' : null, z < -80 ? 'S' : null, z > 80 ? 'N' : null].filter(Boolean);
    sides.forEach((side) => {
      const width = face(m, s, side);
      flat(m.brick, -width / 2, 0, width / 2, h);
      const cols = Math.floor(width / 3.4);
      for (let r = 0; r < Math.floor(h / 4); r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const cx = -width / 2 + (width / cols) * (c + 0.5);
          flat(m.glass, cx - 0.7, r * 4 + 1.2, cx + 0.7, r * 4 + 3.2, 0.05, 0.8);
        }
      }
      m.stone.box(-width / 2, h - 0.8, 0, width / 2, h, 0.3);
    });
    gable(m, s, h, 5, w > d ? 'x' : 'z');
  });
  // The football stadium, away to the north-west.
  place(m, -215, 0, -95, 0);
  const seats = 40;
  for (let i = 0; i < seats; i += 1) {
    const a0 = (i / seats) * Math.PI * 2;
    const a1 = ((i + 1) / seats) * Math.PI * 2;
    const ring = (r, a, y) => [Math.cos(a) * r * 0.8, y, Math.sin(a) * r];
    const high = 34 + Math.cos(a0 * 2) * 6;
    m.concrete.poly([ring(76, a1, 0), ring(76, a0, 0), ring(82, a0, high), ring(82, a1, high)], 0.8);
    m.paint.poly([ring(82, a1, high), ring(82, a0, high), ring(82, a0, high + 3), ring(82, a1, high + 3)], i % 2 ? [0.05, 0.1, 0.42] : [0.82, 0.24, 0.06]);
  }
}

export function buildLandmarks(m, world, sign) {
  world.solids.forEach((s) => {
    if (s.look === 'libraryWest') libraryWest(m, s, sign);
    if (s.look === 'smathers') smathers(m, s, sign);
    if (s.look === 'auditorium') auditorium(m, s, sign);
    if (s.look === 'tower') tower(m, s, sign);
    if (s.look === 'marston') marston(m, s, sign);
    if (s.look === 'turlington') {
      hall(m, s, ['N', 'E', 'W'], 14, 4, 'TURLINGTON HALL', sign);
      flatRoof(m, s, s.top);
    }
    if (s.look === 'hallEast' || s.look === 'hallWest') {
      hall(m, s, [s.look === 'hallEast' ? 'W' : 'E', 'S', 'N'], 18, 3, null, sign);
      gable(m, s, s.top, 6, 'z');
    }
  });
  skyline(m);
}
