// The garage behind the two skater pages: whoever is being looked at, live on its
// board, in front of a sheet of paper taped to a wall. It has a scene of its own
// and is drawn by the game's renderer while one of those pages is open.
import {
  BackSide, BoxGeometry, CanvasTexture, Color, DirectionalLight, Fog, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, Quaternion, Scene, SRGBColorSpace, Vector3,
} from '../vendor/three.module.min.js';
import { Batch } from './batch.js';
import { Effects } from './effects.js';
import { plainBoard } from './gator.js';
import { buildPlayer } from './player.js';
import { Sculpt } from './sculpt.js';
import { Skater } from './skater.js';
import { mulberry } from './textures.js';
import { weather } from './wear.js';
import { World } from './world.js';

const TAU = Math.PI * 2;
const SHOE = 0.3; // a sneaker, in metres: what everybody here is measured in
const LONGEST = 4.8; // the biggest gator, nose to tail
const HOP = 0.55; // jumps are shown lower than they are, or they would leave the picture
const UP = new Vector3(0, 1, 0);
const AHEAD = new Vector3(0, 0, 1);
const DUST = [0.62, 0.55, 0.44];

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (t) => t * t * (3 - 2 * t);

// What a player would be holding down, `t` seconds into showing off. Between
// times the brakes are on.
export const ACTS = [
  (t, [x, y]) => (t < 0.6 ? { jump: t < 0.32, flip: t > 0.4, x: t > 0.38 ? x : 0, y: t > 0.38 ? y : 0 } : null),
  (t, [x, y]) => (t < 0.86 ? { jump: t < 0.36, grab: t > 0.44, x: t > 0.42 && t < 0.5 ? x : 0, y: t > 0.42 ? y : 0 } : null),
  (t) => (t < 1.3 ? { y: 0 } : null),
];
export const STICKS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

// Close-ups: the joint to look at, how far in front of it, how many metres to show
// round that, which side to see it from, and how far to look down on it.
const FACE = {
  bone: 'head', ahead: 0.14, span: 1.2, yaw: -0.7, high: 0.14,
};
const BACK = {
  bone: 'body', ahead: 0, span: 1.9, yaw: -1.15, high: 0.5,
};
const DECK = {
  bone: 'body', ahead: 0, span: 1.65, yaw: Math.PI / 2, high: 0.05, flash: true,
};
export const CLOSE = {
  head: FACE,
  hat: FACE,
  face: FACE,
  neck: {
    bone: 'neck', ahead: 0.08, span: 1.35, yaw: -0.62, high: 0.16,
  },
  back: BACK,
  arms: {
    bone: 'flLower', ahead: 0, span: 1.3, yaw: -0.95, high: 0.16,
  },
  legs: {
    bone: 'blLower', ahead: 0, span: 1.35, yaw: -1.9, high: 0.2,
  },
  paint: DECK,
  name: DECK,
};

const canvasMap = (w, h, draw) => {
  const canvas = document.createElement('canvas');
  Object.assign(canvas, { width: w, height: h });
  draw(canvas.getContext('2d'), mulberry(w + h));
  const map = new CanvasTexture(canvas);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return map;
};

// The paper behind the skater, in greys that the page's colour is mixed into. The
// strokes along the bottom are shoes, tallied in fives.
const WIDE = 6;
const TALL = 3;
const paper = () => canvasMap(1024, 512, (g, rand) => {
  const jag = (x, y) => g.lineTo(x + (rand() - 0.5) * 9, y + (rand() - 0.5) * 9);
  g.beginPath();
  for (let x = 14; x < 1010; x += 24) jag(x, 14);
  for (let y = 14; y < 498; y += 24) jag(1010, y);
  for (let x = 1010; x > 14; x -= 24) jag(x, 498);
  for (let y = 498; y > 14; y -= 24) jag(14, y);
  g.fillStyle = '#e9e4da';
  g.fill();
  g.globalCompositeOperation = 'source-atop';
  // A print of checks running off one corner, and dots off the other.
  g.save();
  g.translate(690, -40);
  g.rotate(0.42);
  g.fillStyle = 'rgba(33,29,28,.5)';
  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 12; x += 1) if ((x + y) % 2) g.fillRect(x * 38, y * 38, 38, 38);
  }
  g.restore();
  g.fillStyle = 'rgba(33,29,28,.34)';
  for (let y = 0; y < 34; y += 1) {
    for (let x = 0; x < 34; x += 1) {
      const r = 7.4 - Math.hypot(x, 33 - y) * 0.25;
      if (r > 0) {
        g.beginPath();
        g.arc(x * 15 + (y % 2) * 7.5, 512 - (33 - y) * 13, r, 0, 7);
        g.fill();
      }
    }
  }
  // Years in the bottom of a locker: folds, scratches, a boot.
  [[0, 170, 1024, 6], [0, 342, 1024, 6], [338, 0, 6, 512], [676, 0, 6, 512]].forEach(([x, y, w, h]) => {
    g.fillStyle = 'rgba(33,29,28,.16)';
    g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(x + (w < h ? 6 : 0), y + (h < w ? 6 : 0), w, h);
  });
  for (let i = 0; i < 90; i += 1) {
    g.strokeStyle = `rgba(${i % 3 ? '33,29,28' : '255,255,255'},${0.08 + rand() * 0.25})`;
    g.lineWidth = 0.6 + rand() * 1.6;
    g.beginPath();
    const [x, y, a, l] = [rand() * 1024, rand() * 512, rand() * TAU, 20 + rand() * 130];
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  g.strokeStyle = '#211d1c';
  g.lineCap = 'round';
  const step = (SHOE / WIDE) * 1024;
  for (let i = 0; i * step < 960; i += 1) {
    const x = 34 + i * step;
    const five = i % 5 === 4;
    g.lineWidth = 7;
    g.beginPath();
    if (five) { // the stroke across the last four
      g.moveTo(x - step * 0.4, 418);
      g.lineTo(x - step * 4.4, 470);
    } else {
      g.moveTo(x + (rand() - 0.5) * 5, 420);
      g.lineTo(x + (rand() - 0.5) * 5, 468);
    }
    g.stroke();
  }
});

// Somebody's left sneaker. Nobody has come back for it.
function shoe() {
  const s = new Sculpt();
  const [bone, black] = [[0.62, 0.58, 0.5], [0.035, 0.03, 0.03]];
  const flat = { flat: true, sides: 16 };
  const check = (back, side, along) => ((Math.floor(along * 9) + Math.floor((back + 1.2) * 2.2)) % 2 ? bone : black);
  // Leg first and down into the foot, then the toe cap, sole, mouth and laces.
  s.loft([[0, 0.055, -0.092, 0.03, 0.036], [0, 0.066, -0.07, 0.041, 0.052], [0, 0.076, -0.02, 0.043, 0.06], [0, 0.069, 0.03, 0.044, 0.05], [0, 0.055, 0.08, 0.046, 0.036], [0, 0.046, 0.12, 0.046, 0.029]], check, flat);
  s.loft([[0, 0.046, 0.112, 0.0475, 0.031], [0, 0.042, 0.15, 0.044, 0.026], [0, 0.036, 0.185, 0.03, 0.018], [0, 0.03, 0.2, 0.012, 0.008]], bone, flat);
  s.loft([[0, 0.013, -0.108, 0.026, 0.013], [0, 0.014, -0.07, 0.046, 0.014], [0, 0.014, 0.02, 0.047, 0.014], [0, 0.014, 0.1, 0.053, 0.014], [0, 0.016, 0.17, 0.044, 0.014], [0, 0.02, 0.212, 0.018, 0.012]], (back) => (back > -0.2 && back < 0.3 ? [0.36, 0.1, 0.15] : bone), flat);
  s.loft([[0, 0.05, -0.066, 0.036, 0.034], [0, 0.11, -0.068, 0.036, 0.038], [0, 0.165, -0.062, 0.035, 0.04]], black, { sides: 14 });
  s.loft([[0, 0.166, -0.062, 0.031, 0.036], [0, 0.1667, -0.062, 0.001, 0.001]], [0.006, 0.005, 0.005], { sides: 12 });
  [0, 1, 2, 3].forEach((i) => s.loft([[-0.03, 0.112 - i * 0.012, 0.01 + i * 0.022, 0.004], [0, 0.133 - i * 0.0145, 0.013 + i * 0.022, 0.005], [0.03, 0.112 - i * 0.012, 0.01 + i * 0.022, 0.004]], bone, { sides: 5 }));
  return s.geometry();
}

// Everything that stays put, in as few pieces as it takes. The materials are those
// of the levels, so the graphics card has met them before.
function buildSet(tex) {
  const set = new Group();
  const std = (opts) => new MeshStandardMaterial({ vertexColors: true, ...opts });
  const flat = { transparent: true, depthWrite: false, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -2 };
  const add = (batch, material) => {
    const mesh = batch.mesh(material);
    set.add(mesh);
    return mesh;
  };
  const wall = new Batch(2.1);
  wall.box(-16, 0, -3.4, 16, 6, -3, [0.62, 0.58, 0.56]);
  add(wall, weather(std({ map: tex.brick.map, normalMap: tex.brick.normalMap, roughness: 0.92 }), 'brick', tex.wear, 2.1));

  // Lit where the skater stands, and left to the dark round the edges.
  const floor = new Batch(4);
  const pool = (x, z) => 0.13 + 0.5 * Math.exp(-(x * x + (z - 0.2) ** 2) / 9);
  for (let x = -16; x < 16; x += 1) {
    for (let z = -3; z < 9; z += 1) {
      const tile = [[x, z + 1], [x + 1, z + 1], [x + 1, z], [x, z]];
      floor.poly(tile.map(([a, b]) => [a, 0, b]), tile.map(([a, b]) => pool(a, b)));
    }
  }
  add(floor, weather(std({ map: tex.concrete, roughness: 0.88 }), 'concrete', tex.wear, 4)).castShadow = false;

  // What is left of a quarter pipe.
  const wood = new Batch(2.4);
  const [r, w, n] = [1.7, 2.3, 10];
  const arc = (i) => {
    const a = (i / n) * 1.12;
    return [r * Math.sin(a), r * (1 - Math.cos(a)) + 0.02];
  };
  wood.at(4, 0, -1.5, 0.62);
  for (let i = 0; i < n; i += 1) {
    const [[z0, y0], [z1, y1]] = [arc(i), arc(i + 1)];
    wood.poly([[-w / 2, y0, -z0], [w / 2, y0, -z0], [w / 2, y1, -z1], [-w / 2, y1, -z1]], 0.86);
    [[1, 1], [-1, 0]].forEach(([k, near]) => {
      const x = (k * w) / 2;
      const side = [[x, 0, -z0], [x, 0, -z1], [x, y1, -z1], [x, y0, -z0]];
      wood.poly(near ? side : side.reverse(), 0.6);
    });
  }
  const [lipZ, lipY] = arc(n);
  wood.box(-w / 2, lipY - 0.06, -lipZ - 0.5, w / 2, lipY, -lipZ, 0.8);
  add(wood, weather(std({ map: tex.wood, roughness: 0.78 }), 'wood', tex.wear, 2.4));

  // Sprayed on the bricks: [across, up, height, and where on the sheet].
  const tags = new Batch();
  [[-6.6, 0.5, 1.5, 0, 0, 512], [3.4, 1.25, 0.95, 512, 256, 512], [-3.9, 2.1, 0.75, 0, 256, 512], [5.6, 0.7, 1.2, 0, 512, 256], [-4.7, 0.4, 1.1, 256, 768, 256], [3.45, 0.3, 0.8, 512, 768, 256]].forEach(([x, y, h, u, v, uw]) => {
    const across = (h * uw) / 256;
    tags.poly([[x, y, -2.985], [x + across, y, -2.985], [x + across, y + h, -2.985], [x, y + h, -2.985]], 0.8, [[u, v + 256], [u + uw, v + 256], [u + uw, v], [u, v]].map(([p, q]) => [p / 1024, 1 - q / 1024]));
  });
  Object.assign(add(tags, std({ map: tex.tags, ...flat })), { castShadow: false });

  const sheet = new Batch();
  const corners = [[-WIDE / 2, 0.06], [WIDE / 2, 0], [WIDE / 2 + 0.05, TALL], [-WIDE / 2 + 0.04, TALL + 0.05]];
  sheet.poly(corners.map(([x, y]) => [x, y, -2.95]), 1, [[0, 0], [1, 0], [1, 1], [0, 1]]);
  const backdrop = add(sheet, std({ map: paper(), ...flat }));
  Object.assign(backdrop, { castShadow: false, renderOrder: 1 });

  // Tape on its corners, a cross to stand on, coping, and one shoe for scale.
  const bits = new Batch();
  const tape = (x, y, z, long, turn, onFloor, tone) => {
    const [c, s] = [Math.cos(turn), Math.sin(turn)];
    const at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [i * long * 0.5 * c - j * 0.06 * s, i * long * 0.5 * s + j * 0.06 * c]);
    bits.poly(at.map(([a, b]) => (onFloor ? [x + a, y, z - b] : [x + a, y + b, z])), tone);
  };
  const cream = [0.52, 0.46, 0.31];
  [[-1, 1, 0.8], [1, 1, -0.7], [-1, 0, -0.75], [1, 0, 0.8]].forEach(([i, j, turn]) => tape(i * (WIDE / 2 - 0.05), 0.12 + j * (TALL - 0.2), -2.93, 0.62, turn, false, cream));
  tape(0, 0.004, 0, 0.7, 0.72, true, [0.36, 0.1, 0.15]);
  tape(0, 0.005, 0, 0.7, -0.86, true, [0.36, 0.1, 0.15]);
  bits.at(4, 0, -1.5, 0.62);
  bits.tube([[-w / 2 - 0.05, lipY + 0.01, -lipZ, 0.035], [w / 2 + 0.05, lipY + 0.01, -lipZ, 0.035]], 8, [0.3, 0.31, 0.33]);
  add(bits, std({ roughness: 0.7 }));
  const one = new Mesh(shoe(), std({ roughness: 0.75 }));
  one.position.set(1.3, 0, 0.95);
  one.rotation.y = -0.75;
  one.castShadow = true;
  one.receiveShadow = true;
  const spare = plainBoard('#4d6674');
  spare.position.set(2.55, 0.66, -2.74);
  spare.rotation.set(-Math.PI / 2 + 0.2, 0.06, Math.PI, 'YXZ');
  spare.scale.setScalar(1.25);
  spare.castShadow = true;
  set.add(one, spare);

  // A string of bulbs, sagging.
  const bulbs = new Batch();
  for (let i = 0; i < 25; i += 1) {
    const x = -9 + i * 0.75;
    const y = 3.62 - 0.32 * Math.sin((((i % 6) + 0.5) / 6) * Math.PI);
    bulbs.at(x, y, -2.8);
    bulbs.tube([[0, 0.05, 0, 0.012], [0, 0.02, 0, 0.04], [0, -0.03, 0, 0.045], [0, -0.07, 0, 0.014]], 6, i % 7 === 3 ? [0.05, 0.04, 0.03] : [2.6, 1.7, 0.8]);
  }
  add(bulbs, new MeshBasicMaterial({ vertexColors: true, fog: false })).castShadow = false;
  return { set, backdrop };
}

// What shines on wet scales: a big warm lamp in front, a cold strip behind, and
// not much else.
function reflections(renderer) {
  const room = new Scene();
  const panel = (x, y, z, w, h, d, r, g, b, side) => {
    const mesh = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(r, g, b), side }));
    mesh.position.set(x, y, z);
    room.add(mesh);
  };
  panel(0, 4, 0, 20, 10, 20, 0.2, 0.17, 0.155, BackSide);
  panel(-5, 6.5, 6, 6, 3, 1, 9, 7, 4.6);
  panel(6, 4, -8, 8, 3, 1, 2.6, 4.2, 5.6);
  panel(-9, 3, -4, 1, 4, 5, 2.4, 1, 1.3);
  const maker = new PMREMGenerator(renderer);
  const { texture } = maker.fromScene(room, 0.03);
  maker.dispose();
  room.traverse((o) => {
    if (!o.isMesh) return;
    o.geometry.dispose();
    o.material.dispose();
  });
  return texture;
}

export class Studio {
  constructor(game, calm) {
    this.game = game;
    this.calm = calm; // prefers-reduced-motion
    this.scene = new Scene();
    this.scene.environment = reflections(game.renderer);
    this.scene.environmentIntensity = 0.55;
    this.scene.fog = new Fog(0x120e0d, 9, 34);
    this.scene.background = new Color(0x120e0d);
    this.around = new HemisphereLight(0xcfc3b6, 0x4a3a30, 0.75);
    this.scene.add(this.around);
    Object.assign(this, buildSet(game.tex));
    this.effects = new Effects();
    this.scene.add(this.set, this.effects.points);
    this.lamp();
    this.camera = new PerspectiveCamera(40, 1, 0.1, 60);
    this.focus = new Vector3(0, 0.4, 0);
    this.to = new Vector3();
    this.eye = [this.camera.position];
    this.roll = new Quaternion();
    this.sk = new Skater(new World('studio', {
      x0: -1e5, z0: -1e5, x1: 1e5, z1: 1e5,
    }));
    this.held = {};
    this.yaw = -0.9;
    this.turn = 0; // how fast it is going round
    this.hands = 0; // seconds since somebody last turned it, counting down
    this.near = 0; // and until the camera backs off again
    this.shown = 0; // how much of the bottom of the board is on show
    this.pop = 0;
    this.tint = new Color(0x5a6638);
    this.clock = 0;
  }

  // Two lamps that shine as one, because that is what the levels have and so what
  // the shaders expect. Only the first throws a shadow here.
  lamp() {
    const { scene } = this;
    [[1024, 1], [16, 0]].forEach(([size, strength], i) => {
      const light = new DirectionalLight(0xffdfb8, 2.8);
      light.position.set(-3.4, 6, 5.2);
      light.castShadow = true;
      light.shadow.mapSize.setScalar(size);
      light.shadow.intensity = strength;
      light.shadow.autoUpdate = !i;
      light.shadow.needsUpdate = true;
      Object.assign(light.shadow.camera, {
        left: -5, right: 5, top: 4.5, bottom: -4.5, near: 1, far: 16,
      });
      Object.assign(light.shadow, { bias: -0.0008, normalBias: 0.02, radius: 3 });
      scene.add(light, light.target);
      if (!i) this.key = light;
    });
  }

  // Puts `who` on the board, as main.js does for a run. `entrance` drops them in.
  show(who, mine, entrance) {
    const old = this.model;
    const { sk } = this;
    this.model = buildPlayer(who, this.game.tex, mine);
    const { root } = this.model;
    this.measure();
    sk.ride = who.ride;
    if (entrance) {
      this.rest();
      this.yaw = -0.9;
      this.hands = 0;
      this.shown = 0;
      if (!this.calm) sk.pos.y = 0.75; // from here it falls, and lands, by itself
      sk.appear();
    }
    if (old) {
      this.model.time = old.time;
      this.scene.remove(old.root);
      old.dispose();
    }
    this.place();
    // Into its pose before anybody sees it, or every new hat would start a stretch.
    for (let i = 0; i < 14; i += 1) this.model.update(sk, 1 / 40, this.eye);
    if (!entrance && !this.calm) this.pop = 1;
    this.scene.add(root);
  }

  // How long and tall it is, from the shape at rest.
  measure() {
    const { root } = this.model;
    const [low, high, p] = [new Vector3().setScalar(Infinity), new Vector3().setScalar(-Infinity), new Vector3()];
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isMesh) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const { min, max } = o.geometry.boundingBox;
      for (let i = 0; i < 8; i += 1) {
        p.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(o.matrixWorld);
        low.min(p);
        high.max(p);
      }
    });
    this.long = high.z - low.z;
    this.tall = high.y;
    this.scale = root.scale.x;
    this.middle = (high.z + low.z) / 2; // the tail is longer than the snout
  }

  get shoes() {
    return Math.max(1, Math.round(this.long / SHOE));
  }

  // Standing still, with the brakes on.
  rest() {
    this.sk.spawn(0, 0, 0, 0);
    this.act = null;
    this.t = 0;
    this.wait = 3.4;
    this.drift = 0;
  }

  // Moves in on whatever goes with a part, for a while. `hold` stays there.
  look(part, hold = false) {
    this.close = CLOSE[part];
    if (this.close && !this.model[this.close.bone]) this.close = null; // not everybody has every joint
    this.near = hold || this.calm ? Infinity : 6;
  }

  // Back to all of it.
  wide() {
    this.near = 0;
  }

  // Dragged round by `angle`, or by a stick.
  drag(angle) {
    this.yaw += angle;
    this.hands = 2.5;
  }

  // Shows off, now and then or because somebody asked.
  trick() {
    if (this.act || this.shown > 0.01 || this.sk.mode !== 'ground') return;
    this.act = ACTS[Math.floor(Math.random() * ACTS.length)];
    this.stick = STICKS[Math.floor(Math.random() * STICKS.length)];
    this.t = 0;
  }

  // A real skater, with this for a player.
  perform(dt) {
    const { sk, held } = this;
    this.wait -= dt;
    if (this.wait < 0 && !this.calm && this.near <= 0) this.trick();
    this.t += dt;
    const want = this.act && this.act(this.t, this.stick);
    if (this.act) this.wait = 4 + Math.random() * 5;
    if (!want) this.act = null;
    const state = {
      x: 0, y: -1, spin: 0, jump: false, flip: false, grab: false, grind: false, ...want,
    };
    const edges = {};
    ['jump', 'flip', 'grab'].forEach((k) => {
      edges[`${k}Down`] = state[k] && !held[k];
      edges[`${k}Up`] = !state[k] && !!held[k];
      held[k] = state[k];
    });
    sk.update(dt, { state, edges });
    sk.events.splice(0).forEach((e) => {
      if (e.type === 'land') {
        this.effects.emit(14, this.model.root.position, {
          color: DUST, spread: 2.6, up: 0.8, size: 0.13, life: 0.5, gravity: 2.5, alpha: 0.35,
        });
      }
    });
    // A kick takes it off its cross on the floor, but not out of the picture.
    this.drift += (sk.speed * 0.05 - this.drift) * (1 - Math.exp(-4 * dt));
  }

  place() {
    const { sk, model: { root } } = this;
    const k = ease(this.shown);
    const size = this.long / LONGEST;
    const ahead = this.drift - this.middle * (1 - k);
    root.position.set(Math.sin(this.yaw) * ahead, sk.view.pos.y * HOP + k * (0.3 + size), Math.cos(this.yaw) * ahead);
    root.quaternion.setFromAxisAngle(UP, this.yaw).multiply(this.roll.setFromAxisAngle(AHEAD, k * -1.72));
  }

  update(dt) {
    const { sk, model, close } = this;
    this.clock += dt;
    const pad = this.game.input.readGamepad();
    const push = pad ? pad.axes[2] || 0 : 0;
    if (Math.abs(push) > 0.2) this.drag(push * 2.8 * dt);
    this.near -= dt;
    this.hands -= dt;
    const at = this.near > 0 ? close : null;

    // Round and round, not dwelling on its behind; or side on to a close-up.
    let to = 0;
    if (this.hands > 0) this.turn = 0;
    else if (at) {
      const sway = this.calm || at.flash ? 0 : Math.sin(this.clock * 0.5) * 0.22;
      const off = wrap(at.yaw + sway - this.yaw);
      this.yaw += this.calm ? off : off * (1 - Math.exp(-5 * dt));
    } else if (!this.calm) to = 0.5 - 0.24 * Math.cos(this.yaw);
    this.turn += (to - this.turn) * (1 - Math.exp(-2 * dt));
    this.yaw += this.turn * dt;

    // The bottom of the board: held up on its side, feet in the air.
    const flash = at && at.flash;
    if (flash || this.shown > 0) {
      this.shown = this.calm ? Number(!!flash) : clamp(this.shown + (flash ? 2.6 : -2.6) * dt, 0, 1);
      Object.assign(sk, { mode: 'air', airTime: 1, trick: null });
      if (!this.shown) this.rest();
    } else this.perform(dt);

    this.place();
    this.pop = Math.max(0, this.pop - dt * 3.4);
    model.root.scale.setScalar(this.scale * (1 + Math.sin(this.pop * Math.PI * 1.5) * this.pop * 0.12));
    model.update(sk, dt, this.eye);
    this.effects.update(dt);
    this.backdrop.material.color.lerp(this.tint, 1 - Math.exp(-6 * dt));
    this.frame(at, dt);
  }

  // Aims so that the skater fills `this.box`, the part of the window with nothing
  // over it, whatever shape that is.
  frame(at, dt) {
    const { camera, model, to } = this;
    const { left, top, width, height } = this.box.getBoundingClientRect();
    const { clientWidth: w, clientHeight: h } = this.game.renderer.domElement;
    let [high, back] = [0.17, 7.4];
    const side = Math.abs(Math.sin(this.yaw)); // 1 is side on, 0 is nose or tail first
    // The near end looks bigger and reaches lower, the far end smaller and higher.
    const deep = (Math.abs(Math.cos(this.yaw)) * this.long) / 2;
    const [big, small] = [back / (back - deep), back / (back + deep)];
    const [below, above] = [big, small].map((k) => (this.tall / 2 + deep * high) * k);
    // Big ones look bigger, but nobody gets lost; and it creeps in on them end on.
    let across = Math.max(this.long ** 0.6 * LONGEST ** 0.4 * (0.6 + 0.46 * side), this.long * 1.05 * side * big);
    let up = (below + Math.max(above, (this.tall / 2) * big)) * 1.2 + 0.2 + model.root.position.y;
    if (at) {
      model[at.bone].getWorldPosition(to);
      to.x += Math.sin(this.yaw) * at.ahead * this.scale;
      to.z += Math.cos(this.yaw) * at.ahead * this.scale;
      across = at.span * (this.scale / 1.2);
      [up, high, back] = [across * 0.66, at.high, 5];
    } else to.set(0, this.tall / 2 - (below - above) / 2 + model.root.position.y * 0.4, 0);
    const k = this.calm || !this.lens ? 1 : 1 - Math.exp(-4.5 * dt);
    const lens = this.lens || {};
    const near = (key, v) => {
      lens[key] = lens[key] === undefined ? v : lens[key] + (v - lens[key]) * k;
    };
    // Metres to a pixel. A squeezed window can leave no room at all for this.
    near('zoom', Math.log(Math.max(across / Math.max(1, width), up / Math.max(1, height))));
    near('high', high);
    near('back', back);
    this.focus.lerp(to, k);
    this.lens = lens;
    camera.position.set(0, Math.sin(lens.high) * lens.back, Math.cos(lens.high) * lens.back).add(this.focus);
    camera.lookAt(this.focus);
    camera.fov = clamp((Math.atan((Math.exp(lens.zoom) * h) / 2 / lens.back) * 360) / Math.PI, 4, 130);
    camera.aspect = w / h;
    camera.setViewOffset(w, h, w / 2 - left - width / 2, h / 2 - top - height / 2, w, h);
  }
}
