// Possum Creek Skatepark on the night of the big jam: a bowl in one corner, a
// street course in the next, a vert half pipe in the last, floodlights, a
// scoreboard that means it, and bleachers full of people and possums.
import { CanvasTexture, SRGBColorSpace } from '../../vendor/three.module.min.js';
import { place } from '../buildings.js';
import { fans } from '../fans.js';
import {
  noticeBoard, perimeter, tent, thicket, timber,
} from '../scenery.js';
import { beam } from '../ways.js';
import {
  World, N, S, E, W,
} from '../world.js';

const SLAB = [[-43, -35.6], [44, -35.6], [44, -12], [20, 37], [-20, 37], [-43, -8]];
const LAMPS = [[-40, -35], [40, -35], [-18, 38], [18, 38], [41, 22], [-37, 26]];
const HAND = "'Permanent Marker', Impact, sans-serif";

const inSlab = (x, z) => SLAB.every(([ax, az], i) => {
  const [bx, bz] = SLAB[(i + 1) % SLAB.length];
  return (bx - ax) * (z - az) - (bz - az) * (x - ax) > 0;
});

function build() {
  const world = new World('possum', {
    x0: -50, x1: 50, z0: -46, z1: 46,
  });
  world.turf = 8;
  world.isGrass = (x, z) => !inSlab(x, z) && z > -34 && x > -48 && x < 48 && z < 44 && !(x > 41 && z < 20)
    && !(x < -41 && z > 7 && z < 38);
  world.lawn = {
    x0: -46, x1: 46, z0: 8, z1: 43,
  };

  // --- The bowl, in the north-west corner ------------------------------------------
  const bowl = { mat: 'concrete', name: 'Bowl Coping' };
  world.quarter(-26, -29.4, 16, 2.8, N, bowl);
  world.quarter(-35.4, -20, 16, 2.8, W, bowl);
  world.quarter(-28, -10.6, 12, 2.8, S, bowl);
  world.quarter(-16.6, -22, 12, 2.8, E, bowl);
  [[-35.4, -29.4], [-16.6, -29.4], [-35.4, -10.6]].forEach(([x, z]) => world.box(x, z, 2.76, 2.76, 2.31, { mat: 'concrete' }));
  world.pyramid(-26, -20, 5, 5, 0.7, 2, { mat: 'concrete' });

  // --- The street course, north-east ---------------------------------------------------
  world.box(24, -29, 26, 5, 1.2, { mat: 'concrete' });
  world.ramp(8, -29, 5, 6, 0, 1.2, E, { mat: 'concrete' });
  world.ramp(39, -29, 5, 4, 0, 1.2, W, { mat: 'concrete' });
  world.ramp(24, -24.7, 8, 3.6, 0, 1.2, N, { look: 'stairs', steps: 6 });
  world.rail([24, 1.95, -27], [24, 0.68, -22.2], 'rail', 'Six Set Rail');
  [19.5, 28.5].forEach((x) => {
    world.ramp(x, -24.7, 1, 3.6, 0.5, 1.7, N, { mat: 'concrete' });
    world.rail([x, 1.76, -26.6], [x, 0.54, -22.9], 'ledge', 'Hubba Ledge');
  });
  world.gaps.push({
    id: 'six', name: 'Six set, cleared', points: 600, from: [15, 33, -32, -26.3], minY: 1, to: [15, 33, -22.7, -10], maxY: 0.5,
  });
  world.rail([13.4, 0.5, -17], [22.4, 0.5, -17], 'rail', 'Flat Bar');
  world.ledge(32, -15, 3, 9, 0.35, { mat: 'concrete', name: 'Manual Pad' });
  world.pyramid(23, -8.6, 9, 7, 1, 2.6, { mat: 'concrete' });
  world.rail([18.6, 1.55, -8.6], [27.4, 1.55, -8.6], 'rail', 'Hip Rail');
  world.ledge(38, -20, 0.8, 5, 0.48, { look: 'bench', railKind: 'bench', name: 'Snake Bench' });

  // --- The middle ----------------------------------------------------------------------
  world.quarter(-1, -31.4, 12, 2.4, N, { mat: 'concrete', name: 'Judges’ Coping' });
  world.pyramid(0, -8, 11, 9, 1.2, 3, { mat: 'concrete' });
  world.rail([-4, 1.8, -8], [4, 1.8, -8], 'rail', 'Fun Box Rail');
  world.gaps.push({
    id: 'funbox', name: 'Over the fun box', points: 400, from: [-6, 6, -14, -9], minY: 0.4, to: [-6, 6, -6.4, 2], maxY: 0.9,
  }, {
    id: 'funbox', name: 'Over the fun box', points: 400, from: [-6, 6, -7, -2], minY: 0.4, to: [-6, 6, -18, -9.6], maxY: 0.9,
  });

  // --- The vert half pipe, at the southern point -----------------------------------------
  world.quarter(-10.4, 22, 20, 4.2, W, { mat: 'wood', deck: 2, name: 'Vert Coping' });
  world.quarter(10.4, 22, 20, 4.2, E, { mat: 'wood', deck: 2, name: 'Vert Coping' });

  // --- Judges, stands and the way up ------------------------------------------------------
  world.climb('Judges’ decision', -44, 36, N, 3.6, { gap: 5.2, second: 5.4 });
  world.box(0, -41.7, 64, 7.4, 6, { look: 'none' });
  world.box(46.4, -2, 6.4, 38, 6, { look: 'none' });
  world.rail([-29, 0.95, -37.5], [29, 0.95, -37.5], 'rail', 'Front Row Rail');
  world.rail([42.5, 0.95, -20], [42.5, 0.95, 16], 'rail', 'Front Row Rail');

  const tree = (kind, x, z, s, yaw) => {
    world.props.push({
      kind, x, z, s, yaw,
    });
    world.box(x, z, 0.9, 0.9, 5, { look: 'none', yaw });
  };
  [[-46, -2, 0.9], [-30, 34, 1.05], [-26, 12, 0.8], [30, 34, 1.05], [43, 38, 0.95], [31, 14, 0.8], [-34, 42, 0.9]].forEach(([x, z, s], i) => tree(i % 3 ? 'pine' : 'oak', x, z, s, i * 1.7));
  LAMPS.forEach(([x, z]) => world.box(x, z, 0.6, 0.6, 10, { look: 'none' }));
  return world;
}

function mask({
  rect, shape, line, GRASS, CONC,
}) {
  rect(-75, -75, 75, 75, GRASS);
  shape(SLAB, CONC);
  rect(-50.6, -46.6, 50.6, -34, CONC);
  rect(41, -46.6, 50.6, 21, CONC);
  line([[-50.6, 30], [-44, 30], [-44, 8], [-38, 2], [-30, -4]], 4.6, CONC);
  line([[50.6, 30], [22, 27]], 4.4, CONC);
}

function paint({
  g, X, L, line, disc, text,
}) {
  // Every corner had its own colour once.
  const wash = (points, color) => {
    g.fillStyle = color;
    g.beginPath();
    points.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo'](X(x), X(z)));
    g.fill();
  };
  wash([[-34, -28], [-18, -28], [-18, -12], [-34, -12]], 'rgba(70,104,122,0.72)');
  wash([[11, -22.4], [36.6, -22.4], [36.6, -11], [11, -11]], 'rgba(176,74,95,0.4)');
  wash([[-8.4, 12], [8.4, 12], [8.4, 32], [-8.4, 32]], 'rgba(199,155,67,0.4)');
  // The host's face, big enough to see from the top row.
  disc(0, 4.5, 5.2, 'rgba(33,29,28,0.75)');
  disc(0, 4.5, 4.9, 'rgba(230,218,192,0.8)');
  [-1, 1].forEach((k) => {
    disc(k * 2.6, 1.7, 1.15, 'rgba(33,29,28,0.85)');
  });
  wash([[-3, 3.4], [3, 3.4], [0.5, 8.6], [-0.5, 8.6]], 'rgba(240,232,212,0.75)');
  [-1, 1].forEach((k) => disc(k * 1.35, 4, 0.72, 'rgba(33,29,28,0.85)'));
  disc(0, 8.4, 0.55, 'rgba(196,86,109,0.95)');
  text('POSSUM CREEK', 0, 11.2, 1.7, 0, 'rgba(230,218,192,0.85)', HAND);
  text('PLAY DEAD', -26, -14.6, 1.5, 0, 'rgba(230,218,192,0.6)', HAND);
  text('SKATE JAM', 23.4, -12.6, 1.6, 0, 'rgba(230,218,192,0.6)', HAND);
  for (let i = 0; i < 9; i += 1) line([[-30 + i * 7.5, -36.4], [-26 + i * 7.5, -36.4]], 0.16, 'rgba(199,155,67,0.8)');
  // Pools of light under the lamps, darkness between them.
  const night = document.createElement('canvas');
  night.width = 512;
  night.height = 512;
  const n = night.getContext('2d');
  const k = 512 / 150;
  n.fillStyle = 'rgba(12,13,30,0.52)';
  n.fillRect(0, 0, 512, 512);
  n.globalCompositeOperation = 'destination-out';
  [[-26, -20, 19], [0, -14, 17], [24, -20, 20], [0, 22, 18], [0, 4, 13], [44, -2, 13], [-20, -39, 13], [20, -39, 13], [-44, 22, 11]].forEach(([x, z, r]) => {
    const [cx, cz] = [(x + 75) * k, (z + 75) * k];
    const pool = n.createRadialGradient(cx, cz, 0, cx, cz, r * k);
    pool.addColorStop(0, 'rgba(0,0,0,0.95)');
    pool.addColorStop(0.55, 'rgba(0,0,0,0.6)');
    pool.addColorStop(1, 'rgba(0,0,0,0)');
    n.fillStyle = pool;
    n.fillRect(0, 0, 512, 512);
  });
  g.drawImage(night, 0, 0, L(150), L(150));
}

// Rows of planks on a steel frame, going up and back.
function stand(m, seats, cx, cz, yaw, w) {
  place(m, cx, 0, cz, yaw);
  const rows = 6;
  for (let r = 0; r < rows; r += 1) {
    const y = 0.55 + r * 0.52;
    const z = -0.4 - r * 1.02;
    m.steel.box(-w / 2, y - 0.07, z - 0.24, w / 2, y, z + 0.14, [0.62, 0.6, 0.55], { bottom: true });
    m.wood.box(-w / 2, y - 0.52, z - 0.76, w / 2, y - 0.46, z - 0.26, 0.5, { bottom: true });
    if (r) m.dark.box(-w / 2, y - 0.46, z + 0.2, w / 2, y - 0.12, z + 0.24, 0.7);
    for (let x = -w / 2 + 0.5; x < w / 2 - 0.3; x += 0.76) {
      const k = Math.sin(x * 12.9 + r * 78.2 + cx) * 43758.5;
      if (k - Math.floor(k) < 0.86 && Math.abs(Math.abs(x) - w / 6) > 0.55) {
        seats.push([cx + x * Math.cos(yaw) + z * Math.sin(yaw), y, cz - x * Math.sin(yaw) + z * Math.cos(yaw), yaw]);
      }
    }
  }
  const back = -0.4 - (rows - 1) * 1.02 - 0.5;
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.round(w / 3)) {
    m.steel.bar([x, 0, back], [x, 0.55 + rows * 0.52 + 0.6, back], 0.07, 0.07, 0.5);
    m.steel.bar([x, 0.1, back], [x, 0.4, 0], 0.06, 0.06, 0.45);
    m.steel.bar([x, 0.4, 0], [x, 0.55 + (rows - 1) * 0.52, back], 0.06, 0.08, 0.45);
  }
  [0.55, 1.05].forEach((h) => m.steel.bar([-w / 2, 0.55 + (rows - 1) * 0.52 + h, back], [w / 2, 0.55 + (rows - 1) * 0.52 + h, back], 0.05, 0.05, 0.55));
}

// The scoreboard reads `world.table`, whatever the contest puts there.
function scoreboard(kit) {
  const { m, world } = kit;
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 400;
  const g = canvas.getContext('2d');
  const texture = kit.own(new CanvasTexture(canvas));
  texture.colorSpace = SRGBColorSpace;
  let shown = null;
  const draw = () => {
    const rows = world.table || [];
    const key = rows.map((r) => r.name + r.points).join();
    if (key === shown) return;
    shown = key;
    g.fillStyle = '#0c0b0c';
    g.fillRect(0, 0, 768, 400);
    g.fillStyle = '#c4566d';
    g.fillRect(0, 0, 768, 70);
    g.textBaseline = 'middle';
    g.fillStyle = '#efe5cf';
    g.font = `44px ${HAND}`;
    g.textAlign = 'center';
    g.fillText('POSSUM CREEK SKATE JAM', 384, 38);
    rows.slice(0, 5).forEach((r, i) => {
      const y = 108 + i * 61;
      g.fillStyle = r.you ? '#c79b43' : '#efe5cf';
      if (r.you) g.fillRect(14, y - 28, 740, 56);
      if (r.you) g.fillStyle = '#211d1c';
      g.font = '46px "Rubik Distressed", Impact, sans-serif';
      g.textAlign = 'left';
      g.fillText(`${i + 1}  ${r.name}`, 34, y + 3, 480);
      g.textAlign = 'right';
      g.fillText(r.points.toLocaleString('en-US'), 734, y + 3, 220);
    });
    texture.needsUpdate = true;
  };
  draw();
  let wait = 0;
  kit.tick((time, dt) => {
    wait -= dt || 0.016;
    if (wait > 0) return;
    wait = 0.5;
    draw();
  });
  place(m, 0, 0, -45.6, 0);
  [-5.4, 5.4].forEach((x) => m.steel.box(x - 0.18, 0, -0.18, x + 0.18, 11.2, 0.18, 0.45));
  m.dark.box(-6.7, 5.4, 0.1, 6.7, 12, 0.5, 1.4, { bottom: true });
  m.wood.box(-6.9, 12, 0, 6.9, 12.5, 0.6, 0.6, { bottom: true });
  kit.panel(texture, 0, 8.7, 0.52, 12.6, 6.3, { lit: true });
  for (let x = -6.4; x <= 6.41; x += 0.8) m.glow.box(x - 0.07, 12.5, 0.2, x + 0.07, 12.66, 0.36, [3, 2.2, 1.1]);
}

function floodlight(kit, x, z) {
  const { m } = kit;
  const yaw = Math.atan2(-x, -6 - z);
  place(m, x, 0, z, yaw);
  m.concrete.box(-0.34, 0, -0.34, 0.34, 0.5, 0.34, 0.8);
  m.steel.tube([[0, 0.4, 0, 0.17], [0, 12, 0, 0.1]], 8, 0.5);
  m.steel.box(-1.5, 11.6, -0.1, 1.5, 11.75, 0.1, 0.5, { bottom: true });
  [-1.05, -0.35, 0.35, 1.05].forEach((k) => [11.95, 12.6].forEach((y) => {
    m.dark.box(k - 0.3, y - 0.27, -0.12, k + 0.3, y + 0.27, 0.16, 1.4, { bottom: true });
    m.glow.poly([[k - 0.25, y - 0.22, 0.17], [k + 0.25, y - 0.22, 0.17], [k + 0.25, y + 0.22, 0.17], [k - 0.25, y + 0.22, 0.17]], [5, 4.7, 4]);
  }));
  const cone = beam(kit.scene, x, z, 0, 12.4, 6.4, 0.9, [0.12, 0.115, 0.1], [0, 1]);
  cone.rotation.set(0.42, yaw, 0, 'YXZ');
  cone.position.set(x + Math.sin(yaw) * 2.6 * -1 + Math.sin(yaw) * 5.1, 6.4, z + Math.cos(yaw) * 2.5);
}

// A picnic shelter: a tin hip roof on timber posts, tables in the light.
function shelter(m, x, z, yaw) {
  place(m, x, 0, z, yaw);
  m.concrete.box(-5.4, 0, -3.6, 5.4, 0.12, 3.6, 0.7);
  [-4.6, 0, 4.6].forEach((i) => [-2.8, 2.8].forEach((j) => m.wood.box(i - 0.14, 0.1, j - 0.14, i + 0.14, 3, j + 0.14, 0.7)));
  const [w, d, y, top] = [6, 4.2, 3, 4.9];
  const tint = [0.2, 0.3, 0.24];
  m.plaster.poly([[-w, y, d], [w, y, d], [w - d, top, 0], [d - w, top, 0]], tint);
  m.plaster.poly([[w, y, -d], [-w, y, -d], [d - w, top, 0], [w - d, top, 0]], tint);
  [1, -1].forEach((k) => m.plaster.poly([[k * w, y, k * d], [k * w, y, -k * d], [k * (w - d), top, 0]], tint));
  m.wood.poly([[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]], [0.9, 0.62, 0.36]);
  m.glow.box(-0.9, y - 0.16, -0.1, 0.9, y - 0.06, 0.1, [2.6, 2, 1.2], { bottom: true });
  [-2.4, 2.4].forEach((i) => {
    m.wood.box(i - 0.9, 0.78, -0.4, i + 0.9, 0.84, 0.4, 0.8, { bottom: true });
    [-0.75, 0.75].forEach((j) => m.wood.box(i - 0.9, 0.48, j - 0.14, i + 0.9, 0.53, j + 0.14, 0.7, { bottom: true }));
    m.wood.box(i - 0.07, 0.1, -0.7, i + 0.07, 0.78, 0.7, 0.55);
  });
}

function dress(kit, world) {
  const { m, sign } = kit;
  const seats = [];
  stand(m, seats, 0, -38.2, 0, 62);
  stand(m, seats, 43.4, -2, W, 36);
  fans(kit, seats);
  scoreboard(kit);
  timber(m, world);
  LAMPS.forEach(([x, z]) => floodlight(kit, x, z));

  // The judges sit where the climb ends, under a beach umbrella.
  place(m, -44, 3.6, 11.6, 0);
  m.wood.box(-1.5, 0, -2.2, 1.5, 0.05, -1.5, 0.9);
  m.wood.box(-1.4, 0.66, -2.25, 1.4, 0.74, -1.6, 0.9, { bottom: true });
  m.paint.box(-1.4, 0.05, -1.66, 1.4, 0.66, -1.62, [0.42, 0.12, 0.17], { bottom: true });
  m.wood.tube([[0, 0, -2, 0.035], [0, 2.5, -2, 0.03]], 7, 0.7);
  m.paint.tube([[0, 2.1, -2, 1.7], [0, 2.4, -2, 1], [0, 2.62, -2, 0.05]], 9, [0.55, 0.36, 0.1]);
  // Tents, a drinks table and speakers by the vert.
  tent(m, -24, 0, 24, 0.5, [0.5, 0.16, 0.2]);
  tent(m, 25, 0, 22, -0.6, [0.2, 0.3, 0.36]);
  [[-15.4, 33.4, 2.6], [15.4, 33.4, -2.6]].forEach(([x, z, yaw]) => {
    place(m, x, 0, z, yaw);
    [0, 1.25].forEach((y) => {
      m.dark.box(-0.7, y, -0.5, 0.7, y + 1.2, 0.5, 1.7, { bottom: true });
      m.steel.tube([[0, y + 0.6, 0.5, 0.42], [0, y + 0.6, 0.54, 0.42]], 16, 0.35);
      m.dark.tube([[0, y + 0.6, 0.53, 0.33], [0, y + 0.6, 0.46, 0.1]], 16, 0.8);
    });
  });
  // Banners along the front of the stands.
  const ADS = [['SWAMP WAX', '#efe5cf', [0.32, 0.09, 0.14]], ['GATOR GRIP', '#211d1c', [0.62, 0.45, 0.16]], ['BELLY DOWN', '#efe5cf', [0.09, 0.15, 0.19]], ['ROADKILL CAFE', '#efe5cf', [0.2, 0.24, 0.12]], ['LOW BEARINGS', '#211d1c', [0.6, 0.54, 0.42]]];
  ADS.forEach(([words, ink, tone], i) => {
    place(m, -24 + i * 12, 0, -37.95, 0);
    m.paint.box(-5, 0.08, 0, 5, 0.86, 0.05, tone, { bottom: true });
    sign(words, 0, 0.48, 0.07, 9, 0.62, ink, { font: '92px "Rubik Distressed", Impact, sans-serif' });
  });
  [[-13, 'SWAMP WAX', '#efe5cf', [0.32, 0.09, 0.14]], [0, 'BELLY DOWN', '#211d1c', [0.62, 0.45, 0.16]], [13, 'NO REFUNDS', '#efe5cf', [0.09, 0.15, 0.19]]].forEach(([o, words, ink, tone]) => {
    place(m, 43.1, 0, -2 + o, W);
    m.paint.box(-5, 0.08, 0, 5, 0.86, 0.05, tone, { bottom: true });
    sign(words, 0, 0.48, 0.07, 9, 0.62, ink, { font: '92px "Rubik Distressed", Impact, sans-serif' });
  });
  // Bulbs strung from lamp to lamp.
  place(m, 0, 0, 0, 0);
  const string = ([ax, az], [bx, bz], h) => {
    const n = Math.round(Math.hypot(bx - ax, bz - az) / 1.5);
    let last = null;
    for (let i = 0; i <= n; i += 1) {
      const t = i / n;
      const p = [ax + (bx - ax) * t, h - Math.sin(t * Math.PI) * 2.2, az + (bz - az) * t];
      if (last) m.dark.bar(last, p, 0.02, 0.02, 0.6);
      if (i % 2) m.glow.box(p[0] - 0.06, p[1] - 0.17, p[2] - 0.06, p[0] + 0.06, p[1] - 0.02, p[2] + 0.06, [[2.6, 1.6, 0.6], [2.4, 0.7, 0.8], [1, 1.9, 1.7]][(i >> 1) % 3], { bottom: true }); // eslint-disable-line no-bitwise
      last = p;
    }
  };
  string(LAMPS[0], LAMPS[5], 8.4);
  string(LAMPS[5], LAMPS[2], 8.4);
  string(LAMPS[2], LAMPS[3], 8.4);
  string(LAMPS[3], LAMPS[4], 8.4);
  noticeBoard(kit, 33, 29.4, -2.3, [['POSSUM CREEK', 1.46, 0.34], ['Skate at your own hiss', 1.04, 0.18]], 2.8);
  perimeter(m, world, { rustic: true });
  // The park beyond: picnic shelters with a light left on under each.
  [[-66, 14, 0.3], [34, 62, 2.8], [-30, 63, 3.4]].forEach(([x, z, yaw]) => shelter(m, x, z, yaw));
}

// The other names on the scoreboard. `style` is what the judges make of them.
const RIDERS = [
  {
    kind: 'possum', name: 'Awesome Possum', rival: true, style: 8, size: 1.1, pace: 11, line: [[-20, -14], [-26, -31.4, 'lip'], [-37.4, -20, 'lip'], [-27, -8.6, 'lip'], [-14.6, -22, 'lip'], [-26, -31.4, 'lip'], [-24, -14], [-12, -10], [-10, -20], [-1, -33.4, 'lip'], [4, -18], [-6, -14], [-12, -12]],
  },
  {
    kind: 'turtle', name: 'Shell Shock', rival: true, style: 6.6, size: 1.1, pace: 11, line: [[0, 30], [-13.4, 27, 'lip'], [13.4, 24, 'lip'], [-13.4, 20, 'lip'], [13.4, 16, 'lip'], [-13.4, 19, 'lip'], [13.4, 22, 'lip'], [-13.4, 25, 'lip'], [13.4, 28, 'lip']],
  },
  {
    kind: 'gator', name: 'Big Red', look: 'rival', rival: true, style: 2.2, size: 1.2, pace: 12, line: [[0, -22], [5, -29], [14, -29], [20, -29.4], [23, -26.6, 'hop'], [22, -18], [20, -3], [12, 2], [4, 3], [0.5, -4, 'hop'], [0, -20], [-6, -24], [-1, -33.4, 'lip']],
  },
  {
    kind: 'armadillo', name: 'Dillo', rival: true, style: 1.15, size: 1.05, pace: 10, line: [[37, -23], [36, -10], [31, -8.6], [27, -8.6, 'grind'], [18, -8.6], [9, -10], [9, -16], [13.4, -17, 'grind'], [22.4, -17], [28, -20]],
  },
];

export const possum = {
  id: 'possum',
  // Where people stand about, and what they do there. [x, z, what, facing x, z]
  // Students on wheels: what they ride, the stops on their round, and how far along they start.
  traffic: [
    ['scooter', [[-44, -36], [-30, -37], [0, -37], [40, -38], [42, -10], [42, 30], [20, 42], [-20, 42], [-44, 36], [-46, 6]], 0.2],
    ['bike', [[40, 34], [41, 0], [40, -36], [10, -36], [-46, -36], [-47, 0], [-46, 40], [0, 42]], 0.6],
  ],
  people: {
    count: 26,
    spots: [
      [-39, -30, 'photo', -26, -20], [-39.4, -14, 'photo', -26, -20], [-10, -34, 'photo', 0, -8], [10, -34, 'talk'], [-12, -2, 'photo', 0, -8], [39, -14, 'photo', 24, -20],
      [38, -4, 'talk'], [33, 2, 'phone'], [28, 8, 'photo', 10, 10], [-16, 8, 'photo', 0, 14], [16, 6, 'photo', 0, 14], [-24, 18, 'talk'], [24, 16, 'coffee'],
      [-26, 28, 'talk'], [26, 28, 'phone'], [0, 39, 'photo', 0, 22], [-8, 39.4, 'talk'], [9, 40, 'talk'], [-36, 8, 'talk'], [-34, 0, 'phone'], [36, 12, 'talk'],
    ],
  },
  contest: 'The Possum Creek Skate Jam',
  riders: RIDERS,
  build,
  mask,
  paint,
  plants: thicket,
  dress,
  landmarks: [],
  loading: 'Playing dead',
  title: [0, 0, 6, 0],
  treeline: [84, 82],
  mood: {
    sun: [0.34, 0.86, 0.38],
    light: 0xfff0d6,
    strength: 3.6,
    above: 0x5f72a8,
    below: 0x4a453c,
    ambient: 0.76,
    haze: 0x0c1120,
    woods: 0x464f4b, // out of reach of the floodlights
    fog: [40, 190],
    low: [0.085, 0.085, 0.115],
    high: [0.008, 0.016, 0.036],
    glow: [0.11, 0.115, 0.15],
    clouds: [[0.012, 0.017, 0.03], [0.085, 0.08, 0.095]],
    exposure: 1.02,
  },
};
