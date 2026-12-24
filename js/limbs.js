// The bones of a small four-footed animal. The models in animals.js and
// critters.js are sculpted in one piece; here each gets one skin over a short
// spine, a tail, ears, and four legs solved so that the paws go where they should.
import {
  Bone, BufferAttribute, BufferGeometry, Euler, Matrix4, Quaternion, Skeleton, SkinnedMesh, Vector3,
} from '../vendor/three.module.min.js';
import { MODELS } from './animals.js';
import { DECK } from './board.js';
import { DETAIL } from './sculpt.js';
import { KICK } from './skater.js';

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = (t) => t * t * (3 - 2 * t);
export const smooth = (a, b, v) => ease(clamp((v - a) / (b - a), 0, 1));

// How far forward, from 1 to -1, a paw is at each point of a kick.
export const reach = (k) => {
  if (k < KICK.plant) return ease(k / KICK.plant);
  if (k < KICK.lift) return 1 - (2 * (k - KICK.plant)) / (KICK.lift - KICK.plant);
  return ease((k - KICK.lift) / (1 - KICK.lift)) - 1;
};
// And how much of the kick there is in it: 0 at home on the deck, 1 on the ground.
export const down = (k) => ease(clamp(k / KICK.plant, 0, 1)) - ease(clamp((k - KICK.lift) / (1 - KICK.lift), 0, 1));

// The top of the deck, which curves up at both ends.
export const deckAt = (x, z) => DECK + 0.4 * x * x + Math.max(0, (Math.abs(z) - 0.33) / 0.17) ** 1.5 * 0.058;

const basisX = new Vector3();
const basisY = new Vector3();
const basisM = new Matrix4();
// Rotation whose +z is `dir` and whose +y leans towards `up`.
export const aim = (dir, up, out) => {
  basisX.crossVectors(up, dir);
  if (basisX.lengthSq() < 1e-8) basisX.set(1, 0, 0);
  basisX.normalize();
  basisY.crossVectors(dir, basisX);
  basisM.makeBasis(basisX, basisY, dir);
  return out.setFromRotationMatrix(basisM);
};

// Several sculpts as one geometry, wearing `bones(vertex, x, y, z)`: up to four
// pairs of a bone and its share.
export function skinned(sculpts, bones) {
  const parts = sculpts.map((s) => s.geometry());
  const count = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  const g = new BufferGeometry();
  Object.entries(parts[0].attributes).forEach(([name, { itemSize }]) => {
    const all = new Float32Array(count * itemSize);
    parts.reduce((at, part) => {
      all.set(part.attributes[name].array, at);
      return at + part.attributes[name].array.length;
    }, 0);
    g.setAttribute(name, new BufferAttribute(all, itemSize));
  });
  const index = [];
  parts.reduce((first, part) => {
    part.index.array.forEach((v) => index.push(v + first));
    return first + part.attributes.position.count;
  }, 0);
  g.setIndex(index);
  const [which, share] = [new Uint8Array(count * 4), new Float32Array(count * 4)];
  const { array } = g.attributes.position;
  for (let i = 0; i < count; i += 1) {
    bones(i, array[i * 3], array[i * 3 + 1], array[i * 3 + 2]).forEach(([bone, w], n) => {
      which[i * 4 + n] = bone;
      share[i * 4 + n] = w;
    });
  }
  g.setAttribute('skinIndex', new BufferAttribute(which, 4));
  g.setAttribute('skinWeight', new BufferAttribute(share, 4));
  return g;
}

// The mesh for a geometry and its bones, which must be in the pose it was made in.
export function dressed(geometry, bones, coat) {
  const mesh = new SkinnedMesh(geometry, coat.skin);
  mesh.add(...bones.filter((b) => !b.parent));
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton(bones));
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  coat.grow(mesh);
  return mesh;
}

const long = (path) => path.reduce((sum, p, i) => sum + (i ? Math.hypot(...[0, 1, 2].map((n) => p[n] - path[i - 1][n])) : 0), 0);
const at = (path, s) => {
  let left = s;
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    const l = long([a, b]);
    if (left <= l || i === path.length - 1) return new Vector3(...[0, 1, 2].map((n) => lerp(a[n], b[n], Math.min(1, left / l))));
    left -= l;
  }
  return null;
};
// How far along a path the place nearest to a point is.
const along = (path, x, y, z) => {
  let [best, s, run] = [1e9, 0, 0];
  for (let i = 1; i < path.length; i += 1) {
    const [a, b] = [path[i - 1], path[i]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const l = Math.hypot(...d);
    const t = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / (l * l), 0, 1);
    const far = Math.hypot(a[0] + d[0] * t - x, a[1] + d[1] * t - y, a[2] + d[2] * t - z);
    if (far < best) [best, s] = [far, run + t * l];
    run += l;
  }
  return s;
};

const TAIL = 5; // bones in a tail
const plans = {}; // slow to work out, and the same for everyone of a kind
// Where the bones of a model go, and which of them holds each vertex.
function plan(kind, { neck, knees, inside }) {
  if (plans[kind]) return plans[kind];
  DETAIL.fine = true;
  const model = MODELS[kind][0]();
  if (inside) inside(model.body);
  const sculpts = [model.body, model.head, model.tail].filter(Boolean);
  const bones = [];
  const bone = (name, parent, origin) => {
    bones.push({ name, parent, origin });
    return bones.length - 1;
  };
  const limbs = [];
  sculpts.reduce((first, s) => {
    s.limbs.forEach((l) => limbs.push({ ...l, from: l.from + first, to: l.to + first }));
    return first + s.position.length / 3;
  }, 0);
  const isLeg = (l) => l.name === 'leg';
  const hipOf = (front) => limbs.find((l) => isLeg(l) && l.path[0][2] > 0 === front).path[0];
  const [back, front] = [hipOf(false), hipOf(true)];
  const waist = lerp(back[2], front[2], 0.42);
  const hips = bone('hips', -1, new Vector3(0, back[1], back[2]));
  const chest = bone('chest', hips, new Vector3(0, front[1], waist));
  const head = bone('head', chest, new Vector3(...model.pivot));
  limbs.filter((l) => l.name === 'ear').forEach((l) => {
    l.bone = bone('ear', head, new Vector3(...l.path[0].slice(0, 3)));
  });
  const tail = limbs.find((l) => l.name === 'tail');
  tail.length = long(tail.path);
  for (let i = 0; i < TAIL; i += 1) {
    const b = bone('tail', i ? bones.length - 1 : hips, at(tail.path, (tail.length * i) / TAIL));
    if (!i) tail.bone = b;
  }
  const points = sculpts.flatMap((s) => s.position);
  const legs = limbs.filter(isLeg).map((l) => {
    const [x, , z] = l.path[0];
    const full = long(l.path);
    const [hip, knee, paw] = [new Vector3(...l.path[0].slice(0, 3)), at(l.path, full * 0.44), at(l.path, full * 0.84)];
    let sole = 1e9;
    for (let i = l.from; i < l.to; i += 1) sole = Math.min(sole, points[i * 3 + 1]);
    const [side, ahead] = [Math.sign(x), z > 0];
    const pole = new Vector3(...knees[ahead ? 0 : 1]).multiply(new Vector3(side, 1, 1));
    l.full = full;
    return {
      limb: l, side, front: ahead, hip, knee, paw, pole, sole: paw.y - sole, lengths: [hip.distanceTo(knee), knee.distanceTo(paw)],
    };
  }).sort((p, q) => (q.front - p.front) || (q.side - p.side)); // in the order of `kicks`
  legs.forEach((leg) => {
    leg.limb.bone = bone('leg', -1, leg.hip);
    bone('leg', -1, leg.knee);
    bone('leg', -1, leg.paw);
  });
  const headFrom = sculpts[0].position.length / 3;
  const headTo = headFrom + sculpts[1].position.length / 3;
  const trunk = (z, w) => {
    const t = smooth(waist - 0.13, waist + 0.13, z);
    return [[hips, (1 - t) * w], [chest, t * w]];
  };
  const wears = (i, x, y, z) => {
    const l = limbs.find((one) => i >= one.from && i < one.to);
    if (!l) {
      if (i < headFrom || i >= headTo) return trunk(z, 1);
      const t = smooth(-0.02, neck, z - model.pivot[2]);
      return [[chest, 1 - t], [head, t]];
    }
    const s = along(l.path, x, y, z);
    if (l.name === 'ear') {
      const t = smooth(0, 0.04, s);
      return [[head, 1 - t], [l.bone, t]];
    }
    if (l.name === 'tail') {
      const u = clamp((s / l.length) * TAIL, 0, TAIL - 1);
      const n = Math.min(TAIL - 2, Math.floor(u));
      const root = 1 - smooth(0, 0.5, u);
      return [[hips, root], [l.bone + n, (1 - (u - n)) * (1 - root)], [l.bone + n + 1, (u - n) * (1 - root)]];
    }
    const u = s / l.full;
    const [t1, t2, t3] = [smooth(0.02, 0.24, u), smooth(0.3, 0.58, u), smooth(0.68, 0.86, u)];
    return [[z > waist ? chest : hips, 1 - t1], [l.bone, t1 * (1 - t2)], [l.bone + 1, t1 * t2 * (1 - t3)], [l.bone + 2, t1 * t2 * t3]];
  };
  plans[kind] = { geometry: skinned(sculpts, wears), bones, legs };
  DETAIL.fine = false;
  return plans[kind];
}

const [hip, dir, pole, d1, d2, knee, to, turn] = Array.from({ length: 8 }, () => new Vector3());
const spin = new Quaternion();
const twist = new Euler();
const spot = new Vector3();

export class Limbs {
  constructor(kind, build, coat) {
    const { geometry, bones, legs } = plan(kind, build);
    this.build = build;
    this.bones = bones.map(({ parent, origin }) => {
      const b = new Bone();
      b.origin = origin;
      b.position.copy(origin);
      return [b, parent];
    }).map(([b, parent], i, all) => {
      if (parent < 0) return b;
      all[parent][0].add(b);
      b.position.sub(all[parent][0].origin);
      return b;
    });
    const named = (name) => this.bones.filter((b, i) => bones[i].name === name);
    [this.hips] = this.bones;
    [, this.chest, this.head] = this.bones;
    this.ears = named('ear');
    this.tail = named('tail');
    const joints = named('leg');
    this.legs = legs.map((leg, i) => ({
      ...leg, bones: joints.slice(i * 3, i * 3 + 3), on: leg.front ? this.chest : this.hips, at: new Vector3(), turn: new Vector3(),
    }));
    this.legs.forEach((leg) => { // as the skin was made
      const [upper, lower] = leg.bones;
      aim(d1.copy(leg.knee).sub(leg.hip).normalize(), leg.pole, upper.quaternion);
      aim(d1.copy(leg.paw).sub(leg.knee).normalize(), leg.pole, lower.quaternion);
    });
    this.mesh = dressed(geometry, this.bones, coat);
    this.mesh.scale.setScalar(build.scale);
    this.mesh.position.y = DECK + build.lift;
    this.chestM = new Matrix4();
    this.primed = false;
  }

  // Bends one leg so that its paw is at `paw`, turned by `turn`. It gives a little:
  // a short leg grows to reach the ground, and `shy` draws it up into the body.
  solve(leg, paw, turn, shy) {
    const { front, bones: [upper, lower, foot], lengths } = leg;
    const m = front ? this.chestM : this.hips.matrix;
    hip.copy(leg.hip).sub(leg.on.origin).applyMatrix4(m);
    paw.lerp(hip, shy * 0.72);
    dir.copy(paw).sub(hip);
    const far = Math.max(0.03, dir.length());
    dir.normalize();
    const give = lerp(Math.max(1, far / ((lengths[0] + lengths[1]) * 0.985)), 0.3, shy);
    const [a, b] = [lengths[0] * give, lengths[1] * give];
    pole.copy(leg.pole).transformDirection(m);
    pole.addScaledVector(dir, -pole.dot(dir)).normalize();
    const cos = clamp((a * a + far * far - b * b) / (2 * a * far), -1, 1);
    d1.copy(dir).multiplyScalar(cos).addScaledVector(pole, Math.sqrt(1 - cos * cos));
    knee.copy(hip).addScaledVector(d1, a);
    d2.copy(paw).sub(knee).normalize();
    const thin = give ** -0.4;
    upper.position.copy(hip);
    aim(d1, pole, upper.quaternion);
    upper.scale.set(thin, thin, give);
    lower.position.copy(knee);
    aim(d2, pole, lower.quaternion);
    lower.scale.set(thin, thin, give);
    foot.position.copy(paw);
    foot.quaternion.copy(turn);
    foot.scale.setScalar(lerp(1, 0.6, shy));
  }

  // Puts in `to` where a paw wants its sole, measured from the ground under the
  // wheels, and in `turn` which way it points: (toes down, toes out).
  want(leg, i, c, sk) {
    const { pose, time } = c;
    const { side, front } = leg;
    const { stance, stride, kick } = this.build;
    const [x0, z0] = stance[front ? 0 : 1];
    const move = (x, y, z, w) => {
      if (w > 0.004) to.lerp(spot.set(side * x, y, z), Math.min(1, w));
    };
    const face = (a, b, w) => {
      turn.x = lerp(turn.x, a, w);
      turn.y = lerp(turn.y, b, w);
    };
    to.set(side * x0, deckAt(x0, z0), z0);
    turn.set(0, 0.1, 0);
    // Set for a pop: back paws on the tail, front ones behind the front bolts.
    move(x0, deckAt(x0, front ? 0.13 : -0.4), front ? 0.13 : -0.4, pose.crouch);
    // In the air it hangs on by the edges, spread long.
    move(0.135, DECK + 0.004, front ? 0.29 : -0.31, pose.grip);
    // Slowing down: the back paws come off and drag.
    if (!front) {
      move(0.21, 0.008 + Math.abs(Math.sin(time * 31 + i)) * 0.008, -0.34, pose.brake);
      face(-0.3, 0.5, pose.brake);
    }
    // In a hard bend the front paw on the inside comes down to feel for the ground.
    if (front) move(0.27, 0.02 + Math.sin(time * 23) * 0.008, z0 + 0.09, Math.max(0, -side * pose.dab));
    // A kick: up and forward, down, a long shove back, and home with a flick.
    const k = sk.kicks[i];
    if (k < 1) {
      const w = down(k);
      const [r, home] = [reach(k), clamp((k - KICK.lift) / (1 - KICK.lift), 0, 1)];
      move(kick, 0.004, z0 + (front ? 0.05 : 0) + r * stride, w);
      to.y += (Math.sin(clamp(k / KICK.plant, 0, 1) * Math.PI) + Math.sin(home * Math.PI)) * 0.09;
      face(Math.max(0, -r) * 0.9 - Math.max(0, r) * 0.25, 0.25, w);
    }
    // Reared up for balance: the front paws are a tightrope walker's arms.
    if (front && pose.rear > 0.004) {
      const tip = side * sk.balance;
      move(0.3, DECK + 0.3 + tip * 0.16 + Math.sin(time * 9 + side) * 0.015, z0 + 0.02, pose.rear);
      face(0.1, 0.8, pose.rear);
    }
    // One hand for the board, the other for show.
    const hold = pose.method + (side > 0 ? pose.melon : pose.indy);
    const wave = side > 0 ? pose.indy : pose.melon;
    if (front) {
      move(0.14, DECK - 0.012, 0.04, hold);
      face(0.5, -0.9, hold);
      move(0.34, DECK + 0.36, 0.2, wave);
      face(-0.7, 0.7, wave);
      move(0.2, DECK + 0.09, 0.62, pose.tail); // flat out, like a superhero
      move(0.13, DECK + 0.05, 0.36, pose.chomp);
    } else {
      move(0.2, DECK + 0.02, -0.36, pose.tail);
      face(0.7, 0.3, pose.tail);
      move(0.12, deckAt(0.12, -0.36), -0.36, pose.chomp + pose.method);
    }
  }

  update(c, sk, dt) {
    const {
      build, hips, chest, head, tail, mesh,
    } = this;
    const {
      pose, time, swing, heave,
    } = c;
    const { scale, flex } = build;
    const [flat] = c.squash;
    const bail = sk.mode === 'bail';
    const breath = Math.sin(time * (2.4 + pose.push * 4)) * (0.6 + pose.push * 0.5);
    const bounce = Math.sin(time * 11) * 0.004 * pose.fast;

    // The body: over the paw that is pushing, low for a pop, up on its haunches.
    const low = pose.crouch * build.dip * 1.15 + pose.heft * build.dip + pose.fast * 0.02 + pose.brake * 0.02 + pose.grip * 0.02 + pose.chomp * 0.02;
    hips.position.set(pose.lean * 0.035 - pose.bank * 0.03, hips.origin.y + (pose.lift - low) / scale + bounce + pose.rear * 0.01, hips.origin.z - pose.brake * 0.04 - pose.crouch * 0.05 - pose.rear * 0.05 - pose.chomp * 0.06);
    hips.rotation.set(-pose.rear * 0.27 + pose.crouch * build.dip * 1.2 + pose.brake * -0.12 - pose.method * 0.22 + heave[0][0] * 0.4, pose.wring * 0.12 * flex + pose.bank * 0.14, -pose.lean * 0.16 + pose.bank * 0.17);
    chest.rotation.set(flex * (-pose.rear * 0.36 - pose.method * 0.5 + pose.crouch * build.dip * 1.4 + pose.chomp * build.bite + pose.heft * 0.05), flex * (pose.twist * 0.16 - pose.bank * 0.3 + pose.curl * 0.3), flex * pose.lean * -0.05);
    hips.scale.set(1 + flat * 0.5 + breath * 0.01, 1 - flat + breath * 0.012, 1 + flat * 0.15);
    head.position.copy(head.origin).sub(chest.origin);
    head.scale.setScalar(build.head);
    head.rotation.set(pose.headPitch + pose.rear * 0.55 + breath * 0.012 + flat * 0.8, pose.head - pose.twist * 0.1, pose.head * -0.25 + c.glance.tilt * pose.idle);
    c.shy = 0;
    c.limp = Math.max(pose.loose, 0);
    if (bail) c.tumble(sk, this);
    else if (pose.idle > 0.5) this.fidget(c, sk);

    // The tail steers, balances, and is always a little late.
    const wag = 0.03 + pose.push * 0.05 + pose.joy * 0.16 + pose.loose * 0.1 + (bail ? 0.3 : 0);
    tail.forEach((b, i) => {
      const more = (0.7 + i * 0.12) * build.tail;
      const yaw = pose.rudder * 0.13 - pose.wring * 0.12 + pose.balance * 0.3 + swing[i][0] + Math.sin(time * (4 + pose.joy * 5) - i * 0.8) * wag;
      b.rotation.set((i < 2 ? build.perk : 0) * pose.up + pose.up * 0.06 + heave[i][0] - c.wrap * (i < 1 ? 0.4 : 1), yaw * more, 0);
    });
    // Ears lie back with the wind, prick up for a landing, and droop on a bail.
    this.ears.forEach((b, i) => {
      const side = i ? 1 : -1;
      const flick = Math.max(0, Math.sin(time * 1.3 + i * 2.1) - 0.96) * 14;
      b.rotation.set(-pose.fast * 0.75 - pose.push * 0.12 - pose.fright * 0.7 + pose.joy * 0.15 + heave[1][0] * 1.6 - flick * 0.3, 0, side * (-pose.fright * 0.6 - pose.fast * 0.15 - pose.idle * 0.1) + swing[1][0] * 0.8);
    });

    hips.updateMatrix();
    chest.updateMatrix();
    this.chestM.multiplyMatrices(hips.matrix, chest.matrix);
    const seat = mesh.position.y;
    this.legs.forEach((leg, i) => {
      this.want(leg, i, c, sk);
      to.y -= seat;
      to.divideScalar(scale);
      to.y += leg.sole;
      if (c.limp > 0.004) { // off the board: where the body takes it, kicking
        const beat = Math.sin(time * 15 + i * 2.2);
        const [x, z] = [leg.paw.x * build.splay, leg.paw.z * 1.12];
        spot.set(x, leg.paw.y + build.dangle + beat * 0.02 + c.stiff * 0.02, z + beat * 0.03 * (1 - c.stiff)).sub(leg.on.origin).applyMatrix4(leg.front ? this.chestM : hips.matrix);
        to.lerp(spot, Math.min(1, c.limp));
      }
      if (this.primed) {
        const quick = 1 - Math.exp(-(bail ? 60 : 30) * dt);
        leg.at.lerp(to, quick);
        leg.turn.lerp(turn, quick);
      } else {
        leg.at.copy(to);
        leg.turn.copy(turn);
      }
      spin.setFromEuler(twist.set(leg.turn.x, leg.side * leg.turn.y, 0, 'YXZ'));
      if (c.limp > 0.004) spin.slerp(hips.quaternion, Math.min(1, c.limp));
      this.solve(leg, to.copy(leg.at), spin, c.shy);
    });
    this.primed = true;
  }

  // Standing about: each has its own way of passing the time.
  fidget(c, sk) {
    const { time, pose } = c;
    const { hips, chest, head } = this;
    const t = (time % 7.5) / 2.6;
    const w = t < 1 ? Math.min(1, Math.sin(t * Math.PI) * 1.8) * (pose.idle - 0.5) * 2 : 0;
    if (w && sk.mode === 'ground') this.build.fidget(w, time, hips, chest, head);
  }
}
