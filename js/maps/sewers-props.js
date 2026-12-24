// What people, pipes and the swamp have left in the sewers: lamps, signs,
// roots, pumps, a lost property desk, and everything the locals own.
import {
  CanvasTexture, DoubleSide, Mesh, MeshLambertMaterial, MeshStandardMaterial, ShaderMaterial, SRGBColorSpace,
} from '../../vendor/three.module.min.js';
import { Batch, place } from '../batch.js';
import { pendant, sofa } from '../interiors.js';
import { mulberry } from '../textures.js';
import {
  BERMS, DEN, HALL, ROOTS,
} from './sewers-plan.js';

const HAND = "'Permanent Marker', 'Marker Felt', Impact, sans-serif";
const STENCIL = "'Rubik Distressed', Impact, sans-serif";
const CARVED = "Georgia, 'Times New Roman', serif";
const BONE = '#e6dabb';
const RUST = [0.29, 0.125, 0.065];
const OLIVE = [0.12, 0.2, 0.15];
const N = Math.PI;
const E = Math.PI / 2;
const W = -Math.PI / 2;

// ------------------------------------------------------------------- signs
const write = (g, text, x, y, size, font, color, align = 'center') => {
  g.font = `${size}px ${font}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(text, x, y);
};
const board = (g, w, h, color, edge) => {
  g.fillStyle = edge;
  g.fillRect(0, 0, w, h);
  g.fillStyle = color;
  g.fillRect(8, 8, w - 16, h - 16);
};
// A stencilled name with an arrow at one end of it.
const pointer = (text, way) => (g, w, h) => {
  write(g, text, w / 2 + (way < 0 ? 60 : -60), h * 0.54, 92, STENCIL, BONE);
  g.translate(way < 0 ? 70 : w - 70, h / 2);
  g.scale(way, 1);
  g.beginPath();
  [[-50, -14], [6, -14], [6, -44], [58, 0], [6, 44], [6, 14], [-50, 14]].forEach(([x, y]) => g.lineTo(x, y));
  g.fill();
};
const plaque = (text) => (g, w, h) => write(g, text, w / 2, h * 0.54, 70, CARVED, '#2b2620');
const depth = (name, metres, color) => (g, w, h) => {
  board(g, w, h, color, '#e9e2cc');
  write(g, name, w / 2, 62, 74, STENCIL, '#f1ead6');
  write(g, metres, w / 2, 138, 50, STENCIL, '#f1ead6');
};
const card = (lines, color, ink, font = HAND, size = 44) => (g, w, h) => {
  g.fillStyle = color;
  g.fillRect(0, 0, w, h);
  lines.forEach((l, i) => write(g, l, w / 2, (h * (i + 0.55)) / lines.length, size, font, ink));
};
const SCORES = [['Drainpipe', 'IIII  II'], ['Duchess', 'says never'], ['Half Shell', "doesn't count"], ['Lil Chomp', 'IIII  IIII  IIII'], ['Noodle', 'III'], ['Sludge', 'on purpose'], ['Moss', 'IIII'], ['you', '?']];

// Every sign down here, in one picture: [width, height, how it is painted].
const SIGNS = {
  main1: [640, 128, pointer('MAIN LINE', 1)],
  main2: [640, 128, pointer('MAIN LINE', -1)],
  roots1: [640, 128, pointer('THE ROOTS', 1)],
  roots2: [640, 128, pointer('THE ROOTS', -1)],
  canal1: [640, 128, pointer('THE CANAL', 1)],
  canal2: [640, 128, pointer('THE CANAL', -1)],
  pump1: [640, 128, pointer('PUMP ST', 1)],
  pump2: [640, 128, pointer('PUMP ST', -1)],
  toMain: [640, 96, plaque('MAIN LINE')],
  toRoots: [640, 96, plaque('THE ROOTS')],
  toPump: [640, 96, plaque('PUMP STREET')],
  toCanal: [640, 96, plaque('TO LAKE ALICE')],
  shallow: [560, 180, depth('SHALLOW END', '2.6 m', '#2c5a76')],
  deep: [560, 180, depth('DEEP END', '3.2 m', '#7d2b2b')],
  scores: [1000, 620, (g, w, h) => {
    board(g, w, h, '#232a27', '#6b4a2c');
    write(g, 'WHO GOT WET', w / 2, 62, 72, HAND, '#e8e2cf');
    SCORES.forEach(([who, how], i) => {
      write(g, who, 70, 142 + i * 49, 40, HAND, i === 7 ? '#e7a0ad' : '#cfd3c2', 'left');
      write(g, how, 500, 142 + i * 49, 40, HAND, i === 7 ? '#e7a0ad' : '#e8e2cf', 'left');
    });
    write(g, 'only counts if you jumped', w / 2, 566, 38, HAND, '#d9b45c');
  }],
  missing: [300, 400, (g, w, h) => {
    g.fillStyle = '#d8ccac';
    g.fillRect(0, 0, w, h);
    write(g, 'MISSING', w / 2, 48, 62, STENCIL, '#7d2b2b');
    g.strokeStyle = '#2b2620';
    g.lineWidth = 13;
    g.beginPath();
    g.moveTo(196, 118);
    g.bezierCurveTo(150, 84, 128, 140, 156, 176);
    g.bezierCurveTo(182, 220, 60, 170, 62, 214);
    g.bezierCurveTo(80, 268, 230, 262, 236, 196);
    g.stroke();
    write(g, 'SWAN BOAT No. 7', w / 2, 300, 34, STENCIL, '#2b2620');
    write(g, 'last seen: Lake Alice', w / 2, 340, 26, HAND, '#2b2620');
    write(g, 'answers to nobody', w / 2, 372, 26, HAND, '#2b2620');
  }],
  lost: [640, 120, card(['LOST PROPERTY'], '#8a6a3e', '#241a12', STENCIL, 84)],
  form: [300, 130, card(['there is', 'a form'], '#d8ccac', '#2b2620')],
  turns: [300, 130, card(['TAKE', 'TURNS'], '#d8ccac', '#7d2b2b', HAND, 58)],
  drink: [420, 170, card(['DO NOT', 'DRINK IT'], '#c79a2c', '#1d1a16', STENCIL, 72)],
  bus: [300, 400, (g, w, h) => {
    board(g, w, h, '#2c5a76', '#e9e2cc');
    write(g, 'BUS STOP', w / 2, 66, 52, STENCIL, '#f1ead6');
    write(g, '0', w / 2, 200, 170, STENCIL, '#f1ead6');
    write(g, 'any day now', w / 2, 340, 38, HAND, '#d9b45c');
  }],
  one: [128, 128, (g, w, h) => write(g, '1', w / 2, h * 0.55, 120, STENCIL, BONE)],
  two: [128, 128, (g, w, h) => write(g, '2', w / 2, h * 0.55, 120, STENCIL, BONE)],
  three: [128, 128, (g, w, h) => write(g, '3', w / 2, h * 0.55, 120, STENCIL, BONE)],
  dial: [128, 128, (g) => {
    g.fillStyle = '#e4dcc4';
    g.beginPath();
    g.arc(64, 64, 60, 0, 7);
    g.fill();
    write(g, 'FINE', 64, 92, 26, STENCIL, '#2b2620');
    g.fillStyle = '#7d2b2b';
    g.fillRect(60, 20, 8, 48);
  }],
  streak: [256, 512, (g, w, h) => {
    const rand = mulberry(5);
    for (let i = 0; i < 46; i += 1) {
      const x = w * (0.5 + (rand() - 0.5) * 0.8);
      const long = h * (0.3 + rand() * 0.7);
      const run = g.createLinearGradient(0, 0, 0, long);
      run.addColorStop(0, `rgba(${i % 3 ? '20,24,18' : '92,52,24'},0.42)`);
      run.addColorStop(1, 'rgba(20,24,18,0)');
      g.fillStyle = run;
      g.fillRect(x, 0, 3 + rand() * 16, long);
    }
  }],
};

const SHEET = 2048;

function signs(kit) {
  const scale = kit.high ? 1 : 0.5;
  const canvas = document.createElement('canvas');
  canvas.width = SHEET * scale;
  canvas.height = SHEET * scale;
  const g = canvas.getContext('2d');
  const cells = {};
  let [x, y, row] = [0, 0, 0];
  Object.entries(SIGNS).sort((a, b) => b[1][1] - a[1][1]).forEach(([id, [w, h, draw]]) => {
    if (x + w > SHEET) [x, y, row] = [0, y + row + 8, 0];
    cells[id] = [x, y, w, h];
    g.save();
    g.setTransform(scale, 0, 0, scale, x * scale, y * scale);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw(g, w, h);
    g.restore();
    x += w + 8;
    row = Math.max(row, h);
  });
  const map = kit.own(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const batch = new Batch();
  return {
    // Puts one up, `wide` metres across, its middle at (x, y, z), facing `yaw`.
    put(id, px, py, pz, yaw, wide, tint = 1) {
      const [cx, cy, w, h] = cells[id];
      const [hw, hh] = [wide / 2, (wide * h) / w / 2];
      const [u0, u1, v0, v1] = [cx / SHEET, (cx + w) / SHEET, 1 - (cy + h) / SHEET, 1 - cy / SHEET];
      batch.at(px, py, pz, yaw);
      batch.poly([[-hw, -hh, 0.05], [hw, -hh, 0.05], [hw, hh, 0.05], [-hw, hh, 0.05]], tint, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    },
    finish() {
      const mesh = kit.add(batch.mesh(new MeshLambertMaterial({
        map, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      })), { shadow: false });
      mesh.renderOrder = 1;
    },
  };
}

// ------------------------------------------------------------------- lamps
const LAMPS = {
  // A strip light on two chains, the length of a skateboard ramp's worth of dark.
  strip(m, x, y, z, ceil) {
    place(m, x, y, z, 0);
    m.paint.box(-1.7, 0, -0.16, 1.7, 0.12, 0.16, 0.6, { bottom: true });
    [-0.08, 0.08].forEach((k) => m.glow.box(-1.6, -0.07, k - 0.035, 1.6, 0, k + 0.035, [2.5, 2.45, 2.1], { bottom: true }));
    [-1.3, 1.3].forEach((k) => m.dark.bar([k, 0.1, 0], [k, ceil - y, 0], 0.02, 0.02));
  },
  // The hall's own lamps: iron and glass, as big as a bathtub.
  lantern(m, x, y, z, ceil) {
    place(m, x, y, z, 0);
    m.glow.tube([[0, 0.16, 0, 0.2], [0, 0.8, 0, 0.26]], 6, [2.4, 1.6, 0.7]);
    m.dark.tube([[0, 0.9, 0, 0.52], [0, 1.12, 0, 0.34], [0, 1.3, 0, 0.08]], 6, 1.6);
    m.dark.tube([[0, -0.02, 0, 0.12], [0, 0.1, 0, 0.36], [0, 0.14, 0, 0.36]], 6, 1.6);
    for (let i = 0; i < 6; i += 1) {
      const [c, s] = [Math.cos(i * 1.0472), Math.sin(i * 1.0472)];
      m.dark.bar([c * 0.34, 0.1, s * 0.34], [c * 0.48, 0.94, s * 0.48], 0.035, 0.035, 1.6);
    }
    m.dark.bar([0, 1.25, 0], [0, ceil - y, 0], 0.045, 0.045);
  },
  pendant(m, x, y, z, ceil) {
    pendant(m, x, z, ceil, ceil - y, OLIVE);
  },
  // A hurricane lamp that somebody hung on a rope.
  hurricane(m, x, y, z, ceil) {
    place(m, x, y, z, 0.4);
    m.paint.tube([[0, 0, 0, 0.13], [0, 0.1, 0, 0.13]], 10, RUST);
    m.glow.tube([[0, 0.1, 0, 0.07], [0, 0.22, 0, 0.1], [0, 0.34, 0, 0.06]], 8, [2.6, 1.7, 0.6]);
    m.paint.tube([[0, 0.36, 0, 0.1], [0, 0.46, 0, 0.04]], 10, RUST);
    m.wood.bar([0, 0.44, 0], [0, ceil - y, 0], 0.025, 0.025, 0.5);
  },
  // A work lamp on an arm, over the edge of a pump.
  work(m, x, y, z) {
    place(m, x, y, z, 0);
    m.dark.bar([1.5, -1, 0], [1.5, 0.2, 0], 0.06, 0.06, 2);
    m.dark.bar([1.5, 0.2, 0], [0.1, 0.2, 0], 0.05, 0.05, 2);
    m.paint.tube([[0, 0.26, 0, 0.06], [0, 0.14, 0, 0.2], [0, 0, 0, 0.26]], 10, [0.5, 0.32, 0.05], { cap: false });
    m.glow.tube([[0, 0, 0, 0.12], [0, 0.1, 0, 0.12]], 8, [2.6, 1.3, 0.4]);
  },
  // Off a reptile house, by the look of it.
  heat(m, x, y, z, ceil) {
    [-1.5, 0, 1.5].forEach((k) => {
      pendant(m, x, z + k, ceil, ceil - y + Math.abs(k) * 0.2, [0.2, 0.2, 0.2]);
      m.glow.tube([[0, 0.02, 0, 0.16], [0, 0.13, 0, 0.12]], 8, [2.8, 0.5, 0.4]);
    });
  },
  globes(m, x, y, z) {
    [-1, 1].forEach((i) => [-2.4, 2.4].forEach((k) => {
      place(m, x + i * 7.95, y, z + k, -i * E);
      m.paint.tube([[0, 0, 0, 0.09], [0, 0, 0.05, 0.09]], 10, [0.3, 0.2, 0.06]);
      m.paint.bar([0, 0, 0], [0, -0.05, 0.3], 0.04, 0.04, [0.3, 0.2, 0.06]);
      m.glow.tube([[0, -0.02, 0.32, 0.05], [0, 0.05, 0.32, 0.15], [0, 0.17, 0.32, 0.19], [0, 0.29, 0.32, 0.15], [0, 0.36, 0.32, 0.03]], 10, [2.1, 2, 1.6]);
    }));
  },
};

// A pipe along a path, with a collar every few metres.
function pipe(m, path, r, tint, collars = 4) {
  place(m, 0, 0, 0, 0);
  m.paint.tube(path.map((p) => [...p, r]), 10, tint);
  path.slice(1).forEach((b, i) => {
    const a = path[i];
    const long = Math.hypot(...b.map((v, k) => v - a[k]));
    const n = Math.floor(long / collars);
    for (let j = 1; j <= n; j += 1) {
      const at = (d) => a.map((v, k) => v + ((b[k] - v) * (j * collars - collars / 2 + d)) / long);
      m.paint.tube([[...at(-0.08), r * 1.25], [...at(0.08), r * 1.25]], 10, tint.map((v) => v * 0.7));
    }
  });
}

// A pipe you can grind: the rails called `name`, end to end, on legs.
function skatePipe(m, world, name, r, tint) {
  const parts = world.rails.filter((k) => k.name === name);
  const path = [parts[0].a, ...parts.map((k) => k.b)].map(([x, y, z]) => [x, y - r, z]);
  pipe(m, path, r, tint, 3.6);
  parts.filter((k) => k.dir[1] === 0 && k.a[1] < 2).forEach(({ a, b, len }) => {
    const n = Math.round(len / 5.4);
    for (let i = 0; i <= n; i += 1) {
      const [x, z] = [0, 2].map((k) => a[k] + ((b[k] - a[k]) * (i * (len - 0.6) + 0.3 * n)) / n / len);
      m.dark.bar([x, -0.7, z], [x, a[1] - r * 1.6, z], 0.09, 0.09, 1.6);
      m.dark.tube([[x, 0, z, 0.14], [x, 0.06, z, 0.14]], 8, 1.6);
    }
  });
}

// ------------------------------------------------------------------- places
function mainLine(m, { put }) {
  // What to expect, hung in the mouth of either half pipe like the end of a pool.
  [[-9.5, 'shallow'], [9.5, 'deep']].forEach(([x, id]) => {
    const yaw = x < 0 ? E : W;
    [yaw, yaw + N].forEach((a) => put(id, x + Math.sin(a) * 0.01, 5.7, -39, a, 3.4, 1.2));
    place(m, x, 5.7, -39, yaw);
    m.dark.box(-1.72, -0.57, -0.04, 1.72, 0.57, 0.04, 1.4, { bottom: true });
    [-1.4, 1.4].forEach((k) => m.dark.bar([k, 0.5, 0], [k, 2.6, 0], 0.025, 0.025));
  });
}

function tileWalk(m, world, { put }) {
  world.solids.filter((s) => s.look === 'tiled').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    m.tile.box(-0.34, 0, -3.44, 0.34, 0.4, 3.44, [0.2, 0.36, 0.5]);
    m.stone.box(-0.4, 0.4, -3.5, 0.4, s.top, 3.5, 0.92, { bottom: true });
  });
  put('missing', -7.98, 2.3, -28.6, E, 0.85, 1.2);
  put('missing', 7.98, 2.2, -21.2, W, 0.85, 1.2);
}

function cistern(kit, world, { put }) {
  const { m } = kit;
  [['toMain', 0, -19.96, 0], ['toCanal', 0, 19.96, N], ['toRoots', -23.96, 0, E], ['toPump', 23.96, 0, W]].forEach(([id, x, z, yaw]) => {
    place(m, x, 7.3, z, yaw);
    m.stone.box(-3.7, -0.62, 0, 3.7, 0.62, 0.12, 1, { bottom: true });
    m.stone.box(-3.9, 0.62, 0, 3.9, 0.8, 0.2, 0.8, { bottom: true });
    put(id, x + Math.sin(yaw) * 0.1, 7.3, z + Math.cos(yaw) * 0.1, yaw, 6.4);
  });
  // A warning for anybody who has already jumped.
  [1, -1].forEach((k) => {
    const yaw = k > 0 ? N / 4 : (-N * 3) / 4;
    put('drink', k * 4.88, 0.72, k * 4.88, yaw + N, 0.9);
  });

  // The rat's desk and its shelves, which are made of other shelves.
  const rand = mulberry(21);
  world.solids.filter((s) => s.look === 'desk').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    m.wood.box(-s.w / 2 + 0.05, 0, -s.d / 2 + 0.05, s.w / 2 - 0.05, s.top - 0.07, s.d / 2 - 0.05, 0.6);
    m.wood.box(-s.w / 2, s.top - 0.07, -s.d / 2, s.w / 2, s.top, s.d / 2, 1.1, { bottom: true });
    put('lost', s.x + s.w / 2 - 0.04, 0.45, s.z, E, 2.9, 1.2);
    put('form', s.x + s.w / 2 - 0.02, 0.72, s.z - 1.45, E, 0.4, 1.2);
  });
  world.solids.filter((s) => s.look === 'shelves').forEach((s) => {
    place(m, s.x, 0, s.z, E);
    const [w, h] = [s.d / 2, s.top];
    m.dark.box(-w, 0, -0.38, w, h, -0.34, 0.8);
    for (let i = 0; i <= 5; i += 1) m.wood.box(-w + (i * w * 2) / 5 - 0.04, 0, -0.35, -w + (i * w * 2) / 5 + 0.04, h + (i % 2) * 0.3, 0.35, 0.5 + (i % 3) * 0.2);
    for (let j = 0; j < 4; j += 1) {
      const y = 0.12 + j * 0.68;
      m.wood.box(-w, y - 0.05, -0.35, w, y, 0.36, 0.7 + (j % 2) * 0.3, { bottom: true });
      for (let x = -w + 0.2; x < w - 0.2; x += 0.24 + rand() * 0.3) {
        const [a, b, k] = [0.07 + rand() * 0.09, 0.1 + rand() * 0.34, rand()];
        const tint = [[0.5, 0.36, 0.2], [0.44, 0.1, 0.09], [0.12, 0.24, 0.32], [0.7, 0.64, 0.5], [0.5, 0.36, 0.06]][Math.floor(k * 5)];
        if (k < 0.6) m.paint.box(x - a, y, -0.1 - a, x + a, y + b, 0.1 + a, tint);
        else m.paint.tube([[x, y, 0.08, a], [x, y + b * 0.7, 0.08, a], [x, y + b, 0.08, a * 0.4]], 7, tint);
      }
    }
  });
  // The pale gator's chair, and its good lamp.
  world.solids.filter((s) => s.look === 'armchair').forEach((s) => {
    sofa(m, s.x, s.z, 1.25, W, [0.4, 0.13, 0.16]);
    place(m, s.x + 0.1, 0, s.z + 1.25, 0);
    m.paint.tube([[0, 0, 0, 0.2], [0, 0.04, 0, 0.2], [0, 0.06, 0, 0.03], [0, 1.6, 0, 0.03]], 10, [0.3, 0.2, 0.06]);
    m.glow.tube([[0, 1.5, 0, 0.3], [0, 1.9, 0, 0.17]], 12, [1.7, 1.05, 0.5]);
  });
  // The pumps let go of what they have found.
  pipe(m, [[24.6, 3, 6.4], [23.2, 3, 6.4], [22.7, 3.5, 6.4], [22.7, 5.7, 6.3], [22.2, 6.2, 6.25], [9.6, 6.2, 5.25], [9, 5.9, 5.2], [8.95, 5.5, 5.2]], 0.3, RUST);
  [20, 15].forEach((x) => {
    place(m, x, 6.2, 6.1, 0);
    m.dark.bar([0, 0.2, 0], [0, HALL - 6.2, 0], 0.04, 0.04);
  });
}

function canal(kit, world, { put }) {
  const { m } = kit;
  world.solids.filter((s) => s.look === 'bench').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    [-2.7, -0.9, 0.9, 2.7].forEach((x) => m.dark.box(x - 0.05, 0, -0.35, x + 0.05, 0.42, 0.35, 1.6));
    for (let i = 0; i < 4; i += 1) m.wood.box(-3, 0.42, -0.44 + i * 0.225, 3, s.top, -0.24 + i * 0.225, 0.9 + (i % 2) * 0.2, { bottom: true });
  });
  skatePipe(m, world, 'Canal Pipe', 0.15, [0.16, 0.36, 0.24]);
  // Nobody has the heart to tell them.
  place(m, 3.6, 0, 47.2, 0);
  m.steel.bar([0, 0, 0], [0, 2.7, 0], 0.06, 0.06, 0.7);
  put('bus', 3.6, 2.3, 47.13, N, 0.62, 1.2);
  put('missing', -5.2, 2.1, 47.97, N, 0.85, 1.2);
}

// Letters of light, as strokes in a box one by one and a half.
const NEON = {
  O: [[[0.1, 0.1], [0.1, 1.4], [0.9, 1.4], [0.9, 0.1], [0.1, 0.1]]],
  P: [[[0.1, 0], [0.1, 1.4], [0.9, 1.4], [0.9, 0.7], [0.1, 0.7]]],
  E: [[[0.9, 1.4], [0.1, 1.4], [0.1, 0.1], [0.9, 0.1]], [[0.1, 0.75], [0.7, 0.75]]],
  N: [[[0.1, 0], [0.1, 1.4], [0.9, 0.1], [0.9, 1.5]]],
};

function den(kit, world, { put }, light) {
  const { m } = kit;
  const of = (look) => world.solids.filter((s) => s.look === look);
  // Stolen, and proud of it: you can read it from the far side of the hall.
  place(m, 17.2, 5.3, 19.9, N);
  m.dark.box(-2.5, -0.25, 0, 2.5, 1.45, 0.06, 0.7, { bottom: true });
  [...'OPEN'].forEach((letter, i) => NEON[letter].forEach((stroke) => m.glow.tube(stroke.map(([a, b]) => [-2.2 + i * 1.15 + a * 0.9, b * 0.85, 0.14, 0.04]), 5, i === 2 ? [0.5, 0.12, 0.16] : [3, 0.75, 1.15])));
  light.wash(17.2, 5.9, 19.86, N, 4, [0.5, 0.12, 0.2]);
  light.floor(17.2, 17.4, 5, [0.22, 0.05, 0.09]);

  of('pallets').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    for (let i = 0; i < 3; i += 1) {
      for (let j = 0; j < 3; j += 1) {
        const [z, y] = [-3 + i * 2, j * 0.165];
        [-0.4, 0, 0.4].forEach((x) => m.wood.box(x - 0.045, y, z + 0.03, x + 0.045, y + 0.11, z + 1.94, 0.55));
        for (let k = 0; k < 7; k += 1) m.wood.box(-0.45, y + 0.11, z + 0.04 + k * 0.275, 0.45, y + 0.165, z + 0.25 + k * 0.275, 0.7 + ((k * 7 + i * 3 + j) % 5) * 0.09);
      }
    }
  });
  of('fridge').forEach((s) => {
    [-1.27, 1.27].forEach((k, i) => {
      place(m, s.x, 0, s.z + k, 0);
      const tint = i ? [0.62, 0.6, 0.5] : [0.3, 0.46, 0.44];
      m.paint.box(-0.45, 0, -1.22, 0.45, 0.5, 1.22, tint);
      m.paint.box(-0.45, 0.52, -1.22, 0.45, s.top, 0.3, tint.map((v) => v * 1.1), { bottom: true });
      m.paint.box(-0.45, 0.52, 0.34, 0.45, s.top, 1.22, tint.map((v) => v * 1.1), { bottom: true });
      m.steel.box(-0.5, 0.42, -0.5, -0.45, 0.58, 0.1, 0.9);
    });
  });
  of('sofa').forEach((s) => sofa(m, s.x, s.z, 4.3, W, [0.3, 0.34, 0.16]));
  // The television gets one channel, and it is snow.
  place(m, 25.6, 0, 28.3, N - 0.5);
  m.paint.box(-0.35, 0, -0.3, 0.35, 0.34, 0.3, [0.42, 0.1, 0.09]);
  m.wood.box(-0.42, 0.34, -0.34, 0.42, 1, 0.3, 0.6);
  m.glow.box(-0.34, 0.42, 0.29, 0.18, 0.92, 0.32, [0.7, 0.86, 1.1]);
  put('scores', 25.4, 2.35, 21.02, 0, 3.7, 1.7);
  light.wash(25.4, 2.4, 21.02, 0, 3, [0.4, 0.28, 0.14]);
  put('turns', 15.6, 3.3, 28.94, N, 0.7, 1.6);
  // Boards that did not make it, over the pallets.
  [[0.5, 0.14, 0.12], [0.62, 0.5, 0.2], [0.12, 0.3, 0.36], [0.6, 0.56, 0.44], [0.34, 0.16, 0.3]].forEach((tint, i) => {
    place(m, 11.06, 2.4 + (i % 2) * 0.18, 22.4 + i * 1.25, E);
    m.paint.box(-0.1, -0.36, 0, 0.1, 0.36, 0.03, tint);
    m.paint.tube([[0, 0.36, 0, 0.1], [0, 0.36, 0.03, 0.1]], 10, tint);
    m.paint.tube([[0, -0.36, 0, 0.1], [0, -0.36, 0.03, 0.1]], 10, tint);
    [-0.24, 0.24].forEach((y) => m.steel.box(-0.09, y - 0.03, 0.03, 0.09, y + 0.03, 0.08, 0.8));
  });
  // Bulbs on a cable, from one corner to the other and back.
  [[[11.2, 21.4], [28.8, 28.6]], [[11.2, 28.6], [28.8, 21.4]]].forEach(([[ax, az], [bx, bz]]) => {
    place(m, 0, 0, 0, 0);
    let last = null;
    for (let i = 0; i <= 12; i += 1) {
      const t = i / 12;
      const p = [ax + (bx - ax) * t, DEN - 0.15 - Math.sin(t * N) * 0.55, az + (bz - az) * t];
      if (last) m.dark.bar(last, p, 0.02, 0.02);
      last = p;
      if (i % 2) m.glow.tube([[p[0], p[1] - 0.16, p[2], 0.03], [p[0], p[1] - 0.1, p[2], 0.055], [p[0], p[1] - 0.02, p[2], 0.02]], 6, [2.4, 1.5, 0.6]);
    }
  });
}

function pumpStreet(kit, world, { put }) {
  const { m } = kit;
  world.solids.filter((s) => s.look === 'pumps').forEach((s) => {
    [-5, 0, 5].forEach((z, i) => {
      place(m, s.x, 0, s.z + z, 0);
      m.concrete.box(-2.4, 0, -2.4, 2.4, 0.5, 2.4, 0.6);
      m.paint.tube([[0.4, 0.5, 0, 1.6], [0.4, 0.62, 0, 1.6], [0.4, 0.64, 0, 1.45], [0.4, 1.75, 0, 1.45], [0.4, 1.8, 0, 1.6], [0.4, 1.95, 0, 1.6], [0.4, 2, 0, 1.3], [0.4, 2.4, 0, 1], [0.4, 2.6, 0, 0.3]], 20, [0.1, 0.24, 0.2]);
      m.paint.tube([[-2.3, 1.1, 0, 0.36], [-0.8, 1.1, 0, 0.36]], 12, RUST);
      m.paint.tube([[-2.36, 1.1, 0, 0.56], [-2.2, 1.1, 0, 0.56]], 16, RUST.map((v) => v * 0.7));
      // The wheel nobody is allowed to turn.
      const rim = [];
      for (let k = 0; k <= 14; k += 1) rim.push([-2.5, 1.1 + Math.cos(k * 0.4488) * 0.42, Math.sin(k * 0.4488) * 0.42, 0.045]);
      m.paint.tube(rim, 6, [0.6, 0.09, 0.07], { cap: false });
      [0, 1.571].forEach((a) => m.paint.bar([-2.5, 1.1 + Math.cos(a) * 0.4, Math.sin(a) * 0.4], [-2.5, 1.1 - Math.cos(a) * 0.4, -Math.sin(a) * 0.4], 0.05, 0.05, [0.6, 0.09, 0.07]));
      put(['one', 'two', 'three'][i], s.x - 1.12, 1.28, s.z + z + 0.62, W + 0.45, 0.62, 1.3);
      put('dial', s.x - 1.14, 1.52, s.z + z - 0.62, W - 0.45, 0.42, 1.4);
    });
  });
  world.solids.filter((s) => s.look === 'main').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    const [y, r, w] = [s.top - 0.42, 0.4, s.w / 2];
    m.paint.tube([[-w, y, 0, r], [w, y, 0, r]], 18, [0.5, 0.2, 0.08]);
    [-w + 0.1, -0.7, 0.7, w - 0.1].forEach((x) => m.paint.tube([[x - 0.09, y, 0, r + 0.02], [x + 0.09, y, 0, r + 0.02]], 18, [0.2, 0.09, 0.05]));
    [-1.5, 1.5].forEach((x) => m.concrete.box(x - 0.22, 0, -0.5, x + 0.22, 0.3, 0.5, 0.6));
    // Boards down both sides, where it is a wall and not a pipe.
    m.steel.box(-w, s.top - 0.03, -0.12, w, s.top, 0.12, 1.1);
  });
  // Two lengths of main that turned up on time, and one that did not fit.
  world.solids.filter((s) => s.look === 'spare').forEach((s) => {
    const y = s.top - 0.29;
    [[0, -4.45, -0.1], [0, 0.1, 4.45], [-0.74, -2.6, 1.7]].forEach(([x, a, b], i) => {
      place(m, s.x + x, 0, s.z, 0);
      m.paint.tube([[0, y, a, 0.29], [0, y, b, 0.29]], 16, [[0.42, 0.18, 0.08], [0.42, 0.18, 0.08], OLIVE][i], { cap: false });
      m.dark.tube([[0, y, a, 0.2], [0, y, b, 0.2]], 12, 0.3);
      [a + 0.07, b - 0.07].forEach((z) => m.paint.tube([[0, y, z - 0.06, 0.33], [0, y, z + 0.06, 0.33]], 16, [0.2, 0.09, 0.05]));
    });
    place(m, s.x, 0, s.z, 0);
    [-3.6, -1.2, 1.2, 3.6].forEach((z) => m.wood.box(-1.1, 0, z - 0.08, 0.45, 0.09, z + 0.08, 0.7));
  });
  skatePipe(m, world, 'Pump Pipe', 0.12, [0.5, 0.32, 0.05]);
  // The big main along the wall, and how it gets to the cistern.
  pipe(m, [[53.4, 4.7, -47], [53.4, 4.7, 9], [53.2, 4.3, 9.4], [53.2, 0, 9.4]], 0.32, RUST);
  pipe(m, [[36.4, 3, 6.4], [24.4, 3, 6.4]], 0.3, RUST);
  pipe(m, [[36.4, 1.5, 6.6], [23.9, 1.5, 6.6]], 0.16, OLIVE);
  pipe(m, [[36.4, 2.4, -6.62], [23.9, 2.4, -6.62]], 0.22, OLIVE);
  pipe(m, [[36.4, 1.8, -6.7], [23.9, 1.8, -6.7]], 0.12, RUST);
}

function outfall(kit, world) {
  const { m } = kit;
  // Swan boat No. 7, which got as far as this.
  world.solids.filter((s) => s.look === 'swan').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    const white = [0.82, 0.78, 0.68];
    const h = s.top;
    // A hull, pinched in at both ends.
    const at = (t, y, k) => [t * (s.w / 2), y, k * (s.d / 2) * (1 - Math.max(0, Math.abs(t) - 0.62) ** 2 * 4.4)];
    const stops = [-1, -0.8, -0.6, 0.6, 0.8, 1];
    stops.slice(1).forEach((b, i) => {
      const a = stops[i];
      m.paint.poly([at(a, 0, 0.8), at(b, 0, 0.8), at(b, h, 1), at(a, h, 1)], white);
      m.paint.poly([at(b, 0, -0.8), at(a, 0, -0.8), at(a, h, -1), at(b, h, -1)], white);
      m.paint.poly([at(a, h, 1), at(b, h, 1), at(b, h, -1), at(a, h, -1)], [0.36, 0.5, 0.52]);
    });
    m.paint.poly([at(1, 0, 0.8), at(1, 0, -0.8), at(1, h, -1), at(1, h, 1)], white);
    m.paint.poly([at(-1, 0, -0.8), at(-1, 0, 0.8), at(-1, h, 1), at(-1, h, -1)], white);
    // The neck, and a look on its face.
    [
      [[-1, h - 0.05, 0, 0.24], [-1.42, h + 0.24, 0, 0.18], [-1.66, h + 0.62, 0, 0.14]],
      [[-1.66, h + 0.6, 0, 0.14], [-1.64, h + 1.05, 0, 0.12]],
      [[-1.65, h + 1.02, 0, 0.12], [-1.5, h + 1.3, 0, 0.12], [-1.56, h + 1.5, 0, 0.13]],
      [[-1.46, h + 1.5, 0, 0.1], [-1.62, h + 1.55, 0, 0.16], [-1.84, h + 1.5, 0, 0.1]],
    ].forEach((bit) => m.paint.tube(bit, 10, white));
    m.paint.tube([[-1.82, h + 1.5, 0, 0.085], [-2.12, h + 1.4, 0, 0.02]], 8, [0.78, 0.36, 0.06]);
    [-0.14, 0.14].forEach((z) => m.dark.box(-1.73, h + 1.54, z - 0.02, -1.66, h + 1.61, z + 0.02, 0.4));
    // Folded wings, either side of two seats nobody has paid for.
    [-1, 1].forEach((k) => m.paint.tube([[-0.9, h + 0.05, k * 0.62, 0.05], [-0.4, h + 0.26, k * 0.66, 0.17], [0.5, h + 0.32, k * 0.62, 0.15], [1.4, h + 0.5, k * 0.46, 0.03]], 8, white));
  });
}

// Possum Creek in the late afternoon, as seen through a hole with this `rim`.
function creek(rim) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const g = canvas.getContext('2d');
  const rand = mulberry(3);
  g.beginPath();
  rim.forEach(([x, y]) => g.lineTo(256 + x * 46.5, 128 - (y - 3.7) * 46.5));
  g.clip();
  const fill = (color, x, y, w, h) => {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  };
  const sky = g.createLinearGradient(0, 20, 0, 170);
  sky.addColorStop(0, '#d9c892');
  sky.addColorStop(1, '#f4e6b4');
  fill(sky, 0, 0, 512, 170);
  // Three rows of trees, darker as they come nearer, and what they stand in.
  [['#a9b07a', 112, 16], ['#7c8f55', 124, 22], ['#4d6638', 138, 26]].forEach(([color, y, r]) => {
    g.fillStyle = color;
    for (let x = 0; x < 512; x += r * 0.7) {
      g.beginPath();
      g.arc(x, y + rand() * 12, r * (0.6 + rand() * 0.7), 0, 7);
      g.fill();
    }
    g.fillRect(0, y, 512, 60);
  });
  const water = g.createLinearGradient(0, 168, 0, 240);
  water.addColorStop(0, '#d8cf94');
  water.addColorStop(0.3, '#7f8c52');
  water.addColorStop(1, '#38482a');
  fill(water, 0, 168, 512, 88);
  for (let i = 0; i < 40; i += 1) fill('rgba(244,230,180,0.5)', rand() * 512, 172 + rand() ** 2 * 60, 10 + rand() * 40, 1.5);
  [96, 150, 214, 330, 366, 428].forEach((x, i) => {
    g.fillStyle = i % 2 ? '#2f3a22' : '#46512f';
    g.beginPath();
    [[-5, 0], [5, 0], [6, 150], [15, 186], [-15, 186], [-6, 150]].forEach(([dx, y]) => g.lineTo(x + dx, y));
    g.fill();
    for (let k = 0; k < 5; k += 1) fill('rgba(70,84,46,0.9)', x - 26 + rand() * 50, 0, 3 + rand() * 5, 40 + rand() * 60);
  });
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

// The swamp, coming back in: a hole in the wall, and what came through it.
function roots(kit, world, bark, moss) {
  const { m } = kit;
  const rand = mulberry(14);
  // The breach, over the mud bank, with a whole afternoon behind it.
  place(m, -54, 0, 0, E);
  const rim = [];
  for (let i = 0; i < 18; i += 1) {
    const a = (i / 18) * N * 2;
    const k = 0.82 + rand() * 0.32;
    rim.push([Math.cos(a) * 4.4 * k, 3.7 + Math.sin(a) * 2.1 * k]);
  }
  kit.panel(creek(rim), 0, 3.7, 0.04, 11, 5.5, { transparent: true, lit: false });
  rim.forEach(([x, y], i) => {
    const [p, q] = rim[(i + 1) % 18];
    // Bricks that have not made up their minds.
    [0, 0.5].forEach((t) => {
      const [bx, by] = [x + (p - x) * t, y + (q - y) * t];
      const [w, h] = [0.24 + rand() * 0.26, 0.12 + rand() * 0.14];
      m.brickOld.box(bx - w, by - h, 0, bx + w, by + h, 0.1 + rand() * 0.24, 0.5 + rand() * 0.3, { bottom: true });
    });
  });
  const wander = (x, z, dx, dz, size, high = 5.6) => {
    const lean = rand() * 6;
    const path = [];
    for (let i = 0; i <= 9; i += 1) {
      const t = i / 9;
      const out = 0.12 + t ** 2.4 * 2.2 * size;
      const sway = Math.sin(lean + t * 5) * 0.4;
      path.push([x + dx * out + sway * Math.abs(dz), high * (1 - t) ** 1.25 + 0.02, z + dz * out + sway * Math.abs(dx), (0.3 - t * 0.2) * size]);
    }
    bark.tube(path, 7, 0.8);
  };
  [-4.4, -3.1, -2.2, -0.6, 0.7, 2, 3.3, 4.6].forEach((z) => wander(-54, z, 1, 0, 0.55 + rand() * 0.5, 5.9));
  [-27, -11.6, -10.4, -8.6, 8.4, 9.8, 11.4, 27.4].forEach((z) => wander(-54, z, 1, 0, 0.5 + rand() * 0.45));
  [-24, -22.8, -12, -9.4, 9, 25.6, 27].forEach((z) => wander(-36, z, -1, 0, 0.4 + rand() * 0.35));
  [-34, -31.6, -26].forEach((x) => wander(x, -7, 0, 1, 0.3 + rand() * 0.2, 2.4));
  // Along the roof of the old culvert, following the water to the hall.
  [[0, 5.75], [1.3, 5.6], [-1.6, 5.55]].forEach(([z, y], k) => {
    const path = [];
    for (let i = 0; i <= 10; i += 1) path.push([-37 + i * (1.35 - k * 0.25), y - Math.sin(i * 1.3 + k) * 0.12, z + Math.sin(i * 0.9 + k * 2) * 0.35, 0.2 - i * 0.012 - k * 0.03]);
    bark.tube(path, 7, 0.8);
  });
  // The big one, through the hall from corner to corner.
  ROOTS.forEach(([a, b]) => {
    const top = a[1] < b[1] ? [a, b] : [b, a];
    const [[x0, y0, z0], [x1, y1, z1]] = top;
    const [dx, dz] = [Math.sign(x0), Math.sign(z0)];
    const path = [[x0 + dx * 1.5, -0.5, z0 + dz * 1.4, 0.3], [x0 + dx * 0.7, 0, z0 + dz * 0.7, 0.36]];
    for (let i = 0; i <= 8; i += 1) {
      const t = i / 8;
      const r = 0.36 + Math.sin(t * 9) * 0.03;
      path.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - r, z0 + (z1 - z0) * t, r]);
    }
    path.push([x1 - dx * 0.8, 0.5, z1 - dz * 0.8, 0.34], [x1 - dx * 1.7, 0.05, z1 - dz * 1.5, 0.22]);
    bark.tube(path, 10, 0.95);
    // Where it goes under, it spreads.
    [-0.9, -0.3, 0.35, 1].forEach((turn, k) => {
      const yaw = Math.atan2(dx, dz) + turn;
      const long = 2.2 + ((k * 7) % 4) * 0.5;
      const side = [];
      for (let i = 0; i <= 5; i += 1) {
        const [t, bend] = [i / 5, yaw + Math.sin(i * 1.1 + k) * 0.16];
        side.push([x0 + Math.sin(bend) * long * t, 0.16 - t * 0.14, z0 + Math.cos(bend) * long * t, 0.2 - t * 0.16]);
      }
      bark.tube(side, 7, 0.85);
    });
  });
  // And what hangs down through the lantern.
  for (let i = 0; i < 9; i += 1) {
    const a = i * 0.698 + 0.2;
    const low = 7.4 + rand() * 3.4;
    const path = [];
    for (let k = 0; k <= 5; k += 1) path.push([Math.cos(a + k * 0.05) * (3.1 - k * 0.1), 14.6 - ((14.6 - low) * k) / 5, Math.sin(a + k * 0.05) * (3.1 - k * 0.1), 0.1 - k * 0.017]);
    bark.tube(path, 6, 0.7);
  }

  // The low roots you can grind, the moss ledge, and the mud.
  world.rails.filter((r) => r.name === 'Cypress Root').forEach(({ a, b }) => {
    const path = [[a[0], -0.3, a[2] - 1.4, 0.2]];
    for (let i = 0; i <= 7; i += 1) {
      const t = i / 7;
      const r = 0.2 + Math.sin(t * 7) * 0.03;
      path.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - r, a[2] + (b[2] - a[2]) * t, r]);
    }
    path.push([b[0] + 0.1, b[1] - 0.9, b[2] + 0.9, 0.2], [b[0], -0.2, b[2] + 1.3, 0.22]);
    bark.tube(path, 9, 0.9);
    [0.3, 0.7].forEach((t) => {
      const p = [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t);
      bark.tube([[p[0], p[1] - 0.2, p[2], 0.13], [p[0] + 0.15, p[1] * 0.4, p[2] + 0.2, 0.1], [p[0] + 0.5, -0.1, p[2] + 0.35, 0.12]], 7, 0.8);
    });
  });
  world.solids.filter((s) => s.look === 'moss').forEach((s) => {
    place(m, s.x, 0, s.z, 0);
    m.stone.box(-s.w / 2, 0, -s.d / 2, s.w / 2, s.top - 0.05, s.d / 2, [0.5, 0.5, 0.36], { foot: 0.5 });
    m.plaster.box(-s.w / 2 - 0.02, s.top - 0.1, -s.d / 2 - 0.02, s.w / 2 + 0.02, s.top, s.d / 2 + 0.02, [0.13, 0.19, 0.06], { bottom: true });
  });

  const hang = (x, y, z, yaw, w, h) => {
    moss.at(x, y, z, yaw);
    moss.poly([[-w, -h, 0], [w, -h, 0], [w, 0, 0], [-w, 0, 0]], 0.55 + rand() * 0.4, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  };
  const half = kit.high ? 1 : 2;
  for (let i = 0; i < 40; i += half) {
    const u = 0.08 + rand() * 0.84;
    const z = (i % 2 ? 1 : -1) * (7.4 + rand() * 21);
    hang(-54 + 18 * u, 3.6 + Math.sin(Math.acos(1 - u * 2)) * 4.9 - 0.05, z, rand() * 6, 0.4 + rand() * 0.5, 0.8 + rand() * 1.7);
  }
  for (let i = 0; i < 5; i += half) hang(-53.6, 6 - Math.abs(i - 2) * 0.35, -3.4 + i * 1.7, E, 0.55, 0.7 + rand() * 0.9);
  for (let i = 0; i < 12; i += half) hang(Math.cos(i * 0.52) * 3.2, 14.3, Math.sin(i * 0.52) * 3.2, rand() * 6, 0.6, 1 + rand() * 1.8);

  // Mushrooms, beside the trickle and nowhere else.
  [[-36.3, 8.2], [-36.35, 9.6], [-36.3, 11.3], [-50.4, -5.2], [-50.5, 4.8], [-50.3, 3.1], [-53.6, 7.4], [-53.6, -7.5]].forEach(([x, z]) => {
    place(m, x, 0, z, 0);
    for (let k = 0; k < 5; k += 1) {
      const [px, pz, h] = [(rand() - 0.5) * 0.6, (rand() - 0.5) * 0.6, 0.12 + rand() * 0.3];
      m.plaster.tube([[px, 0, pz, 0.025], [px, h, pz, 0.018]], 5, [0.6, 0.6, 0.5], { cap: false });
      m.glow.tube([[px, h - 0.02, pz, 0.09 + h * 0.2], [px, h + 0.05, pz, 0.05 + h * 0.14], [px, h + 0.075, pz, 0.01]], 7, [0.2, 0.44, 0.62]);
    }
  });
}

// The banked corners, and the mud bank under the breach.
function banks(m, world) {
  const slope = (s, skin, tint) => {
    place(m, s.x, 0, s.z, s.yaw);
    const [w, d] = [s.w / 2, s.d / 2];
    m[skin].poly([[w, 0.01, -d], [-w, 0.01, -d], [-w, s.top, d], [w, s.top, d]], tint);
    [-1, 1].forEach((k) => {
      const side = [[k * w, 0, -d], [k * w, 0, d], [k * w, s.top, d]];
      m[skin].poly(k > 0 ? side.reverse() : side, tint.map((v) => v * 0.7));
    });
  };
  world.solids.filter((s) => s.look === 'berm' && s.type === 'ramp').forEach((s) => {
    slope(s, 'concrete', [0.86, 0.82, 0.74]);
    // Chevrons, for anyone who has not noticed the wall.
    for (let i = -2; i <= 2; i += 1) {
      const at = (x, t) => [x, 0.03 + s.top * t, -s.d / 2 + s.d * t];
      m.paint.poly([at(i * 1.7 + 0.62, 0.42), at(i * 1.7 + 0.1, 0.42), at(i * 1.7 - 0.4, 0.62), at(i * 1.7 + 0.12, 0.62)], [0.62, 0.4, 0.08]);
      m.paint.poly([at(i * 1.7 + 0.12, 0.62), at(i * 1.7 - 0.4, 0.62), at(i * 1.7 + 0.1, 0.82), at(i * 1.7 + 0.62, 0.82)], [0.62, 0.4, 0.08]);
    }
  });
  world.solids.filter((s) => s.look === 'berm' && s.type === 'box').forEach((s) => {
    place(m, s.x, 0, s.z, s.yaw);
    m.concrete.box(-s.w / 2, 0, -s.d / 2, s.w / 2, s.top, s.d / 2, 0.8);
  });
  world.rails.filter((r) => r.name === 'Corner Coping').forEach(({ a, b }) => {
    place(m, 0, 0, 0, 0);
    m.steel.tube([[...a, 0.045], [...b, 0.045]], 7, 1);
  });
  world.solids.filter((s) => s.look === 'mud').forEach((s) => {
    const tint = [0.42, 0.34, 0.2];
    if (s.type === 'ramp') slope(s, 'stone', tint);
    else {
      place(m, s.x, 0, s.z, 0);
      const [w, i] = [s.w / 2, s.w / 2 - s.run];
      [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([c, k]) => {
        const at = (x, y, z) => [x * c + z * k, y, -x * k + z * c];
        m.stone.poly([at(-w, 0.01, w), at(w, 0.01, w), at(i, s.top, i), at(-i, s.top, i)], tint);
      });
      m.stone.poly([[-i, s.top, i], [i, s.top, i], [i, s.top, -i], [-i, s.top, -i]], tint.map((v) => v * 1.15));
    }
  });
}

// Where the roof lets go of a drop now and then: [x, z, from how high]. There is
// a puddle under every one, drawn with the rest of the water.
export const DRIPS = [
  [-44.4, -9.6, 7.6], [-47.6, 13.2, 7.4], [-31.4, 3.2, 5], [-18.4, -9.6, 11], [5.2, -22.6, 5], [48.3, -22, 4.6], [17.8, 33.8, 7.4], [-26, 33.6, 7.4], [29.6, 4, 5],
];

function drips(kit) {
  const batch = new Batch();
  DRIPS.forEach(([x, z, top], i) => {
    batch.at(x, 0, z, 0);
    const pts = [[-0.014, 0, 0], [0.014, 0, 0], [0.014, 0.4, 0], [-0.014, 0.4, 0]];
    [0, E].forEach((yaw) => {
      batch.at(x, 0, z, yaw);
      batch.poly(pts, 1, pts.map(() => [top, i * 0.37]));
    });
  });
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time;
      void main() {
        float t = mod(time * 0.62 + uv.y * 3.0, 1.7);
        vec3 p = position;
        p.y += max(-0.6, uv.x - 5.4 * t * t);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }`,
    fragmentShader: 'void main() { gl_FragColor = vec4(0.5, 0.58, 0.52, 0.6); }',
  });
  kit.tick((time) => {
    material.uniforms.time.value = time;
  });
  const mesh = new Mesh(batch.geometry(), material);
  mesh.frustumCulled = false;
  kit.scene.add(mesh);
}

// `lamps` are [x, z, what sort, how high]; `light` paints what they fall on.
export function furnish(kit, world, lamps, light) {
  const { m, tex } = kit;
  const sheet = signs(kit);
  lamps.forEach(([x, z, kind, y]) => LAMPS[kind](m, x, y, z, world.roomAt(x, z).ceil));
  mainLine(m, sheet);
  tileWalk(m, world, sheet);
  cistern(kit, world, sheet);
  canal(kit, world, sheet);
  den(kit, world, sheet, light);
  pumpStreet(kit, world, sheet);
  outfall(kit, world);
  banks(m, world);

  const bark = new Batch(1.2);
  const moss = new Batch();
  roots(kit, world, bark, moss);
  kit.add(bark.mesh(new MeshStandardMaterial({
    map: tex.bark.map, normalMap: tex.bark.normalMap, roughness: 1, vertexColors: true,
  })), { shadow: false });
  kit.add(moss.mesh(new MeshLambertMaterial({
    map: tex.moss, color: 0xa9bf7c, alphaTest: 0.42, side: DoubleSide, vertexColors: true,
  })), { shadow: false });

  // Which way round the loop, over every banked corner.
  BERMS.forEach(([i, j]) => {
    const [across, along] = [
      [i < 0 ? 'roots' : 'pump', i * j > 0 ? 2 : 1],
      [j < 0 ? 'main' : 'canal', i * j > 0 ? 1 : 2],
    ];
    sheet.put(across.join(''), i * 53.95, 3.7, j * (j > 0 ? 42 : 40.5), i < 0 ? E : W, 4.6, 1.4);
    sheet.put(along.join(''), i * 46.5, 3.7, j * 47.95, j < 0 ? 0 : N, 4.6, 1.4);
  });
  // Every wet wall has something leaking at the top of it.
  [[-23.97, -14, E, 5], [23.97, 11.4, W, 6.4], [-36.03, -14, W, 4.2], [-14, 47.96, N, 3.6], [53.95, -29, W, 4.6], [-7.92, -24, E, 2.6]].forEach(([x, z, yaw, top]) => sheet.put('streak', x, top - 1.6, z, yaw, 1.6));
  sheet.finish();
  drips(kit);
}
