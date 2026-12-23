// Students on bicycles, electric scooters and skateboards. They follow routes
// round the level, too fast to leap aside like everybody else: they ring, they
// swerve, and it is up to the gator to stay out of the way. No rendering in here.
//
// Run into one and the gator comes off, but the student always hops clear.
import { CLEARANCE, travel } from './crowd.js';

const TAU = Math.PI * 2;
const GATOR_TALL = 0.7;
const HOP = 0.55; // seconds in the air after a crash
export const HOLD = 2.8; // and until they are back on

// `long` is half the length of the vehicle, `over` how high to jump to clear it.
export const KINDS = {
  bike: {
    pace: 7.4, long: 0.85, over: 1.05, turn: 4.1, jump: ['Over the Handlebars', 700],
  },
  scooter: {
    pace: 6.4, long: 0.6, over: 0.95, turn: 0, jump: ['Scooter Leap', 600],
  },
  board: {
    pace: 5.4, long: 0.42, over: 0.7, turn: 2.2, jump: ['Board to Board', 500],
  },
};

const LINES = {
  ring: {
    bike: ['On your left!', 'Ding ding!', 'Bike lane! BIKE LANE!', 'Late for lab!'],
    scooter: ['Beep beep!', 'No brakes!', 'Coming through!', 'It only does one speed!'],
    board: ['Heads up!', 'Nice board!', 'Watch it, swamp thing!', 'Behind you!'],
  },
  near: ['Whoa, close one!', 'That gator has skills!', 'Did it just WINK?', 'Share the road!'],
  crash: ['I had the right of way!', 'My smoothie!', 'I am fine! Totally fine!', 'Tell my professor why.', 'That was a GATOR.', 'Worth it.'],
};

const mix = (a, b, k) => a + (b - a) * k;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Is there level floor all round, `r` metres out? Rings close enough together
// to find a thin tree trunk.
const under = {};
const RING = Array.from({ length: 10 }, (_, i) => [Math.sin((i * TAU) / 10), Math.cos((i * TAU) / 10)]);
const roomy = (nav, x, z, r) => {
  if (Number.isNaN(nav.h[nav.cell(x, z)]) || Number.isNaN(nav.footing(x, z, 0.3))) return false;
  const { h } = nav.world.sample(x, z, under);
  return [0.35, 0.68, 1].every((k) => RING.every(([i, j]) => {
    const [px, pz] = [x + i * r * k, z + j * r * k];
    nav.world.sample(px, pz, under);
    return Math.abs(under.h - h) < 0.32 && (k < 1 || under.solid || !nav.world.isWater(px, pz));
  }));
};

// Joins the stops into one closed route over open ground: points a metre
// apart, kept away from posts and walls, corners rounded off, each [x, z].
export const loop = (nav, stops) => {
  const rough = [];
  stops.forEach(([x, z], i) => {
    const [nx, nz] = stops[(i + 1) % stops.length];
    const leg = [[x, z], ...(nav.path(x, z, nx, nz) || [])];
    for (let k = 0; k < leg.length - 1; k += 1) {
      const [a, b] = [leg[k], leg[k + 1]];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1])));
      for (let j = 0; j < n; j += 1) rough.push([mix(a[0], b[0], j / n), mix(a[1], b[1], j / n)]);
    }
  });
  let line = rough.map(([x, z]) => {
    for (let r = 0; r < 3; r += 0.4) {
      for (let a = 0; a < TAU; a += TAU / 12) {
        const p = [x + Math.sin(a) * r, z + Math.cos(a) * r];
        if (roomy(nav, ...p, 1)) return p;
      }
    }
    return [x, z];
  });
  for (let pass = 0; pass < 14; pass += 1) {
    line = line.map((p, i) => {
      const a = line[(i + line.length - 1) % line.length];
      const b = line[(i + 1) % line.length];
      const q = [mix(p[0], (a[0] + b[0]) / 2, 0.6), mix(p[1], (a[1] + b[1]) / 2, 0.6)];
      return roomy(nav, ...q, 0.8) ? q : p;
    });
  }
  // Even out the spacing, so nobody speeds up through the bends.
  const even = [];
  let left = 0;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; left < far; left += 1) even.push([mix(a[0], b[0], left / far), mix(a[1], b[1], left / far)]);
    left -= far;
  });
  return even;
};

export class Traffic {
  constructor(world, nav, specs, random = Math.random) {
    this.world = world;
    this.nav = nav;
    this.random = random;
    this.said = [];
    this.events = [];
    this.quiet = 0;
    this.people = specs.map(([kind, stops, from = 0], i) => {
      const line = loop(nav, stops);
      const p = {
        id: 300 + i, kind, act: kind, state: 'ride', x: 0, y: 0, z: 0, yaw: 0, lift: 0, duck: 0, lean: 0, speed: 0, phase: random() * TAU, t: 0, hold: 0, line, at: from * line.length, side: 0, shift: 0, bell: 0, pass: 0, roll: 0, spun: 0, vx: 0, vy: 0, vz: 0, vyaw: 0,
      };
      this.settle(p, 1);
      p.speed = KINDS[kind].pace;
      return p;
    });
  }

  // The point `far` metres on from where somebody is, as [x, z].
  static ahead(p, far) {
    const { line } = p;
    const s = (p.at + far + line.length * 2) % line.length;
    const a = line[Math.floor(s)];
    const b = line[(Math.floor(s) + 1) % line.length];
    return [mix(a[0], b[0], s % 1), mix(a[1], b[1], s % 1)];
  }

  // Puts somebody where they are along their route, `side` metres left of it.
  settle(p, k) {
    const [ax, az] = Traffic.ahead(p, -0.5);
    const [bx, bz] = Traffic.ahead(p, 0.9);
    const way = Math.atan2(bx - ax, bz - az);
    const [x, z] = Traffic.ahead(p, 0);
    p.x = x + Math.cos(way) * p.side;
    p.z = z - Math.sin(way) * p.side;
    const { h } = this.world.sample(p.x, p.z, this.nav.hit);
    p.y = mix(p.y, h, k);
    p.way = way;
  }

  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  say(who, list) {
    if (this.quiet > 0) return;
    this.quiet = 1.4;
    this.said.push({ who, text: this.pick(list) });
  }

  update(dt, sk, walkers = [], live = true) {
    if (!dt) return; // the first frame after loading takes no time at all
    this.quiet -= dt;
    this.people.forEach((p) => {
      p.t += dt;
      p.bell -= dt;
      p.pass -= dt;
      if (p.act === 'tumble') this.tumble(p, dt, sk);
      else {
        this.ride(p, dt, sk, walkers, live);
        if (live) this.meet(p, sk);
      }
    });
  }

  // One frame along the route, round whoever is on it.
  ride(p, dt, sk, walkers, live) {
    const { pace, turn } = KINDS[p.kind];
    let want = 0;
    let go = pace;
    const sin = Math.sin(p.way);
    const cos = Math.cos(p.way);
    // Somebody ahead: go round, on the side with floor; slow down if there is none.
    const round = (x, z, room, brake) => {
      const dx = x - p.x;
      const dz = z - p.z;
      const along = dx * sin + dz * cos;
      const across = dx * cos - dz * sin; // positive: to the left
      if (along < -0.6 || along > 2 + p.speed * 0.8 || Math.abs(across) > room) return;
      const free = [across > 0 ? -1 : 1, across > 0 ? 1 : -1].find((k) => {
        const to = p.side + across + k * room;
        return Math.abs(to) < 2.6 && this.open(p, to, along);
      });
      if (free) want = p.side + across + free * room;
      if (!free || along < 1.4) go = Math.min(go, brake * pace);
    };
    walkers.forEach((q) => {
      if (Math.abs(q.y - p.y) < 1.5) round(q.x, q.z, 1.15, 0.3);
    });
    this.people.forEach((q) => {
      if (q !== p) round(q.x, q.z, 1.5, 0.5);
    });
    const { pos } = sk;
    const d = Math.hypot(pos.x - p.x, pos.z - p.z);
    if (d < 14 && Math.abs(pos.y - p.y) < 2) {
      const [vx, vz] = travel(sk);
      // A gator that is standing still is just something to go round.
      if (Math.hypot(vx, vz) < 3) round(pos.x, pos.z, 1.9, 0);
      else if (live && this.crossing(p, pos, vx, vz)) {
        if (p.bell < 0) {
          p.bell = 5;
          this.events.push({
            type: { bike: 'bell', scooter: 'beep', board: 'swerve' }[p.kind], x: p.x, z: p.z,
          });
          this.say(p, LINES.ring[p.kind]);
        }
        const across = (pos.x - p.x) * cos - (pos.z - p.z) * sin;
        const to = p.side + (across > 0 ? -1.2 : 1.2);
        if (d < 7 && this.open(p, to, 1.5)) want = to;
        go *= 0.75;
      }
    }
    // No room to stay out here for long: back to the route in good time.
    if (Math.abs(want) >= Math.abs(p.side) && p.side && !this.open(p, p.side, 1)) want = 0;
    p.speed += Math.max(-9 * dt, Math.min(3.4 * dt, go - p.speed));
    p.at = (p.at + p.speed * dt) % p.line.length;
    p.spun += p.speed * dt;
    let move = Math.max(-2.6 * dt, Math.min(2.6 * dt, want - p.side));
    if (Math.abs(want - p.side) > 0.1 && !this.open(p, p.side + Math.sign(move) * 0.5, -0.8)) move = 0;
    p.shift += (move / dt - p.shift) * (1 - Math.exp(-8 * dt));
    p.side += move;
    const before = p.way;
    this.settle(p, 1 - Math.exp(-16 * dt));
    const bend = wrap(p.way - before) / dt;
    p.yaw = p.way + Math.atan2(p.shift, Math.max(3, p.speed)) * 0.8;
    p.lean += (Math.max(-0.35, Math.min(0.35, -bend * p.speed * 0.075 - p.shift * 0.05)) - p.lean) * (1 - Math.exp(-7 * dt));
    const pedalling = p.speed < pace - 0.4 || Math.sin(p.t * 0.7 + p.id) > -0.55;
    if (p.kind === 'board') p.phase = p.speed < pace - 0.3 || p.phase % TAU > 0.3 ? p.phase + turn * dt : p.phase;
    else if (pedalling) p.phase += turn * 2 * (p.speed / pace) * dt;
    p.lift = 0;
    p.duck += ((d < 2.4 && pos.y > p.y + 0.7 ? 1 : 0) - p.duck) * (1 - Math.exp(-14 * dt));
    this.park(p);
  }

  // Is there floor `side` metres off the route, from here to `far` metres on?
  open(p, side, far) {
    for (let d = 0.3; d < Math.max(far, 0) + 1.6; d += 0.6) {
      const [x, z] = Traffic.ahead(p, d);
      const [nx, nz] = Traffic.ahead(p, d + 1);
      const way = Math.atan2(nx - x, nz - z);
      const at = [x + Math.cos(way) * side, z - Math.sin(way) * side];
      if (!roomy(this.nav, ...at, 0.6) || Math.abs(this.nav.footing(...at, 0.2) - p.y) > 0.4) return false;
    }
    return true;
  }

  // Would the two be in the same place within a second and a half?
  crossing(p, pos, vx, vz) {
    const rx = p.x - pos.x;
    const rz = p.z - pos.z;
    const wx = vx - Math.sin(p.way) * p.speed;
    const wz = vz - Math.cos(p.way) * p.speed;
    const t = (rx * wx + rz * wz) / Math.max(0.1, wx * wx + wz * wz);
    return t > 0 && t < 1.5 && Math.hypot(rx - wx * t, rz - wz * t) < 1.6;
  }

  // What happens when the gator gets close.
  meet(p, sk) {
    const { long, over, jump } = KINDS[p.kind];
    const { pos } = sk;
    const dx = pos.x - p.x;
    const dz = pos.z - p.z;
    if (Math.hypot(dx, dz) > 3 || sk.mode === 'bail') return;
    const along = Math.abs(dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw));
    const across = Math.abs(dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw));
    const [vx, vz] = travel(sk);
    const closing = Math.hypot(vx - Math.sin(p.way) * p.speed, vz - Math.cos(p.way) * p.speed);
    if (pos.y > p.y + over) {
      if (across < 0.8 && along < long + 0.4 && p.pass < 0) this.score(p, sk, ...jump);
    } else if (pos.y + GATOR_TALL > p.y && across < 0.62 && along < long + 0.5) this.crash(p, sk, closing);
    else if (closing > 7 && across < 1.7 && along < 0.6 && p.pass < 0) this.score(p, sk, 'Near Miss', 200);
  }

  // Passing close by is worth something, if it stays a pass.
  score(p, sk, name, points) {
    p.pass = 3;
    sk.addTrick(name, points);
    if (sk.mode === 'ground' && !sk.manual) sk.bank();
    this.say(p, LINES.near);
  }

  crash(p, sk, closing) {
    const { pos } = sk;
    const out = Math.atan2(p.x - pos.x, p.z - pos.z);
    const [vx, vz] = travel(sk);
    const drift = Math.hypot(vx, vz) > 2 ? Math.atan2(vx, vz) : out;
    // Off to one side of where the gator is heading, on open floor.
    const side = Math.sin(out - drift) >= 0 ? 1 : -1;
    const land = [1.4, 1.1, 1.8, -1.4, -1.1, 2.4, -1.8, Math.PI].map((turn) => {
      const a = drift + turn * side;
      return [2.6, 1.9].map((far) => [p.x + Math.sin(a) * far, p.z + Math.cos(a) * far])
        .find(([x, z]) => Math.abs(this.nav.footing(x, z, 0.5) - p.y) < 0.6 && Math.hypot(x - pos.x, z - pos.z) > CLEARANCE + 0.4);
    }).find(Boolean) || [p.x, p.z];
    Object.assign(p, {
      act: 'tumble', t: 0, hold: HOLD, speed: 0, duck: 0, from: [p.x, p.y, p.z], to: [land[0], this.world.sample(...land, this.nav.hit).h, land[1]], spin: this.random() < 0.5 ? 1 : -1,
    });
    sk.clip(closing);
    this.quiet = 0;
    this.say(p, LINES.crash);
    this.events.push({ type: 'crash', x: p.x, z: p.z });
  }

  // Up, over and down on the seat of the pants. The ride clatters after them.
  tumble(p, dt, sk) {
    const k = Math.min(1, p.t / HOP);
    [p.x, p.y, p.z] = p.from.map((v, i) => mix(v, p.to[i], k));
    p.lift = 0.55 * (1 - k) + 5 * k * (1 - k);
    p.lean = 0;
    // A gator sliding in after them: scoot.
    const dx = p.x - sk.pos.x;
    const dz = p.z - sk.pos.z;
    const d = Math.hypot(dx, dz) || 1;
    if (d < CLEARANCE && Math.abs(sk.pos.y - p.y) < 1.5) {
      const [x, z] = [sk.pos.x + (dx / d) * (CLEARANCE + 0.05), sk.pos.z + (dz / d) * (CLEARANCE + 0.05)];
      if (Math.abs(this.nav.footing(x, z) - p.to[1]) < 0.6) {
        [p.from, p.to].forEach((q) => {
          q[0] += x - p.x;
          q[2] += z - p.z;
        });
        [p.x, p.z] = [x, z];
      } else p.lift = Math.max(p.lift, sk.pos.y + GATOR_TALL + 0.05 - p.y);
    }
    const slide = Math.min(1, p.t / 0.8);
    const e = 1 - (1 - slide) ** 2;
    const up = Math.max(0, (p.t - HOLD + 0.45) / 0.45);
    const lie = [p.to[0] + Math.cos(p.yaw) * 0.75 * (1 - up), p.to[1], p.to[2] - Math.sin(p.yaw) * 0.75 * (1 - up)];
    [p.vx, p.vy, p.vz] = p.from.map((v, i) => mix(v, lie[i], e));
    p.vy += Math.abs(Math.sin(slide * Math.PI * 1.5)) * 0.35 * (1 - slide);
    p.vyaw = p.yaw + (1 - e) * p.spin * 3;
    p.roll = 1.45 * p.spin * Math.min(1, p.t * 5) * (1 - up);
    if (p.t < HOLD) return;
    // Back on, from wherever that was.
    let best = Infinity;
    p.line.forEach(([x, z], i) => {
      const far = Math.hypot(x - p.x, z - p.z);
      if (far < best) {
        best = far;
        p.at = i;
      }
    });
    const [x, z] = Traffic.ahead(p, 0);
    const way = Math.atan2(Traffic.ahead(p, 0.9)[0] - x, Traffic.ahead(p, 0.9)[1] - z);
    p.side = (p.x - x) * Math.cos(way) - (p.z - z) * Math.sin(way);
    Object.assign(p, {
      act: p.kind, t: 0, hold: 0, pass: 2, bell: 2, shift: 0, lift: 0,
    });
    this.settle(p, 1);
    p.yaw = p.way;
    this.park(p);
  }

  // The ride is under the rider.
  park(p) {
    Object.assign(p, {
      vx: p.x, vy: p.y, vz: p.z, vyaw: p.yaw, roll: p.lean,
    });
  }
}
