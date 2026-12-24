// Students and teachers going about their day, and what they make of a
// skateboarding alligator, or whatever else it is today. No rendering in here.
//
// The one rule: nobody ever gets hit. People see the gator coming and leap out
// of the way, and `keepClear` has the last word on where they may be.
import { quip } from './talk.js';

export const CLEARANCE = 1.15; // metres between the gator's middle and a person's
// The big ones need more room than that. The small ones get no less.
export const bulk = (sk) => Math.max(1, sk.ride.size);
export const room = (sk) => CLEARANCE * bulk(sk);
export const tall = (sk) => 0.7 * bulk(sk);
const TAU = Math.PI * 2;

const LINES = {
  flee: ['{IT}!', 'Nope, nope, nope!', 'It has WHEELS?!', 'Run!', 'Not today!', 'Why is it so FAST?'],
  gawk: ['Is that {it}... skating?', 'No way.', 'Did you see that?', 'I need more coffee.', 'Only in Gainesville.', 'That is a real {it}!'],
  cheer: ['GO {IT}!', 'Do a kickflip!', 'Ten out of ten!', 'YES! Again!', 'Best. Campus. Ever.', 'Look at it GO!'],
  film: ['This is going online.', 'Nobody will believe this.', 'Keep rolling!', 'Did I get that? I got that!', 'So many views.', 'Hold still! No, do not!'],
  dodge: ['Whoa!', 'Yikes!', 'Excuse YOU!', 'Coming through, I guess!', 'Hey, my notes!', 'Eep!'],
  teacher: ['Not on my syllabus!', 'Class dismissed!', 'Is it enrolled?', 'That is extra credit.', 'Helmet! Wear a helmet!', 'This is going in my lecture.'],
};
const OWN = {
  big: {
    flee: ['It is the size of my CAR!', 'So much gator!'], gawk: ['That poor board.', 'They come in THAT size?'], cheer: ['Ten! Twelve! Whatever you want!'], dodge: ['Wide load!'],
  },
  little: {
    flee: ['It is a baby! Where is its MOTHER?'], gawk: ['It is so SMALL.', 'Is it even allowed out?'], cheer: ['Tiny gator! Big air!'],
  },
  possum: {
    flee: ['It HISSED at me!'], gawk: ['Why is it up at this hour?', 'Is it... all right?'], cheer: ['GO, TRASH CAT!'], teacher: ['Nocturnal, my foot.'],
  },
  turtle: {
    flee: ['How is it FASTER than me?'], gawk: ['I was just passed by a turtle.', 'Slow and steady, sure.'], cheer: ['Shell yeah!'], teacher: ['There is a fable about this.'],
  },
  armadillo: {
    flee: ['It has ARMOR!'], gawk: ['Is that a football?', 'Who dressed it for war?'], cheer: ['Roll on, little tank!'],
  },
  iguana: {
    flee: ['DRAGON! Small dragon!'], gawk: ['Somebody lost a pet.', 'Its hair is better than mine.'], cheer: ['GO, TINY DRAGON!'],
  },
  snake: {
    flee: ['Where are its FEET?!'], gawk: ['How is it pushing?', 'It has no knees. NO KNEES.'], cheer: ['Look! No hands!'], teacher: ['Physics would like a word.'],
  },
};

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// Which way the gator is actually travelling, whatever the board is doing.
export const travel = (sk) => {
  if (sk.mode === 'air' || sk.mode === 'bail') return [sk.vel.x, sk.vel.z];
  const h = sk.mode === 'grind' ? sk.grind.heading : sk.fwd;
  return [h.x * sk.speed, h.z * sk.speed];
};

const REACTIONS = new Set(['flee', 'gawk', 'cheer', 'film', 'down']);

export class Crowd {
  constructor(world, nav, plan, count, random = Math.random) {
    this.world = world;
    this.nav = nav;
    this.random = random;
    this.time = 0;
    this.hype = 0; // seconds of applause left in the air
    this.said = [];
    this.quiet = 0;
    this.budget = 0;
    this.spots = plan.spots.map(([x, z, act, lookX, lookZ]) => {
      const at = nav.near(x, z);
      return {
        x: at[0], z: at[1], act, face: lookX === undefined ? null : Math.atan2(lookX - at[0], lookZ - at[1]),
      };
    });
    this.seats = this.findSeats();
    this.people = [];
    this.populate(count);
  }

  pick(list) {
    return list[Math.floor(this.random() * list.length)];
  }

  // Every bench has room for a few, on whichever side has floor in front of it.
  findSeats() {
    const seats = [];
    const { nav } = this;
    this.world.rails.filter((r) => r.kind === 'bench' && !/Shelf|shelf/.test(r.name)).forEach((r) => {
      const side = [r.dir[2], -r.dir[0]];
      for (let s = 0.55; s < r.len - 0.3; s += 1.15) {
        const [x, y, z] = r.a.map((v, k) => v + r.dir[k] * s);
        const open = [1, -1].map((k) => [k, nav.near(x + side[0] * k * 1.2, z + side[1] * k * 1.2, 2)])
          .find(([, at]) => at && Math.abs(nav.h[nav.cell(...at)] + 0.5 - y) < 0.2);
        if (open) {
          const [k, at] = open;
          seats.push({
            x: x + side[0] * k * 0.12, y, z: z + side[1] * k * 0.12, face: Math.atan2(side[0] * k, side[1] * k), door: at, act: this.random() < 0.5 ? 'phone' : 'read', taken: false,
          });
        }
      }
    });
    return seats;
  }

  populate(count) {
    const { random } = this;
    const talking = this.spots.filter((s) => s.act === 'talk');
    let n = 0;
    const add = (extra) => {
      const roll = random();
      const teacher = n % 6 === 5;
      let temper = 'timid';
      if (roll > 0.3) temper = 'curious';
      if (roll > 0.62) temper = 'fan';
      const p = {
        id: n, x: 0, y: 0, z: 0, yaw: 0, lift: 0, duck: 0, speed: 0, phase: random() * TAU, state: 'idle', t: 0, hold: 0, act: 'phone', temper, teacher, filmer: !teacher && n % 5 === 1, path: null, leg: 0, goal: null, seat: null, calm: 0, wait: 3 + random() * 9, pace: 1.15 + random() * 0.45, dive: false, ...extra,
      };
      n += 1;
      this.people.push(p);
      return p;
    };
    // Some sit, some stand about in twos and threes, the rest are on their way.
    const order = this.seats.map((s) => [random(), s]).sort((a, b) => a[0] - b[0]).map((e) => e[1]);
    order.slice(0, Math.floor(count * 0.24)).forEach((seat) => this.sitDown(add({}), seat));
    talking.slice(0, Math.floor(count / 7)).forEach((spot) => {
      const size = random() < 0.45 ? 3 : 2;
      const turn = random() * TAU;
      for (let i = 0; i < size; i += 1) {
        const a = turn + (i / size) * TAU;
        const x = spot.x + Math.sin(a) * 0.62;
        const z = spot.z + Math.cos(a) * 0.62;
        const goal = {
          x, z, act: 'talk', face: a + Math.PI, stay: true,
        };
        this.place(add({ goal, wait: 40 + random() * 60 }), x, z, a + Math.PI);
        this.people[this.people.length - 1].act = 'talk';
      }
    });
    while (n < count) {
      const spot = this.spots[n % this.spots.length];
      const p = add({});
      const other = this.pick(this.spots);
      const route = random() < 0.6 ? this.nav.path(spot.x, spot.z, other.x, other.z) : null;
      if (route && route.length > 1) {
        // Already part of the way there.
        const leg = 1 + Math.floor(random() * (route.length - 1));
        const k = random();
        const [a, b] = [route[leg - 1], route[leg]];
        this.place(p, a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[0] - a[0], b[1] - a[1]));
        Object.assign(p, {
          path: route, leg, goal: other, state: 'walk',
        });
      } else {
        this.place(p, spot.x + random() - 0.5, spot.z + random() - 0.5, spot.face === null ? random() * TAU : spot.face);
        p.act = spot.act === 'talk' ? 'phone' : spot.act;
      }
    }
  }

  place(p, x, z, yaw) {
    const o = p;
    const h = this.nav.footing(x, z);
    o.x = x;
    o.z = z;
    o.y = Number.isNaN(h) ? this.world.sample(x, z, this.nav.hit).h : h;
    o.yaw = yaw;
  }

  sitDown(p, seat) {
    seat.taken = true;
    Object.assign(p, {
      x: seat.x, y: seat.y - 0.5, z: seat.z, yaw: seat.face, seat, state: 'sit', act: seat.act, t: 0, wait: 30 + this.random() * 60,
    });
  }

  become(p, state, hold = 0) {
    if (p.seat && state !== 'sit' && state !== 'cheer' && state !== 'film' && state !== 'gawk') this.standUp(p);
    p.state = state;
    p.t = 0;
    p.hold = hold;
  }

  standUp(p) {
    p.seat.taken = false;
    p.seat = null;
  }

  say(p, kind, d) {
    if (this.quiet > 0 || d > 15 || this.random() > 0.55) return;
    this.quiet = 0.9;
    this.said.push({ who: p, text: quip(this.random, p.teacher && this.random() < 0.6 ? 'teacher' : kind, this.star, LINES, OWN), kind });
  }

  // A big trick landed: whoever is watching goes wild.
  applaud(points) {
    if (points >= 800) this.hype = Math.max(this.hype, 3.4);
  }

  // Everyone in earshot of the gator who is cheering right now.
  cheering(sk) {
    return this.people.filter((p) => p.state === 'cheer' && Math.hypot(p.x - sk.pos.x, p.z - sk.pos.z) < 20).length;
  }

  update(dt, sk, live = true) {
    this.time += dt;
    this.quiet -= dt;
    this.star = sk.ride;
    this.budget = 1; // one new route a frame keeps the frame short
    this.hype = Math.max(0, this.hype - dt);
    if (live && (sk.combo.length >= 3 || (sk.trick && sk.trick.type === 'special'))) this.hype = Math.max(this.hype, 2.4);
    this.people.forEach((p) => {
      p.t += dt;
      const d = Math.hypot(p.x - sk.pos.x, p.z - sk.pos.z);
      if (p.state === 'dodge') this.dodge(p, dt, sk, d);
      else {
        if (live && this.threatened(p, sk, d)) this.leap(p, sk, d);
        else if (live) this.feel(p, sk, d);
        this[p.state](p, dt, sk, d);
      }
      p.lift = Math.max(0, p.lift - 4.5 * dt);
      const over = live && d < 2.6 && sk.pos.y > p.y + 1.1;
      p.duck += ((over ? 1 : 0) - p.duck) * (1 - Math.exp(-14 * dt));
      if (live) this.keepClear(p, sk);
    });
  }

  // Would the gator, carrying on as it is, run into them within the second?
  threatened(p, sk, d) {
    if (sk.pos.y > p.y + 1.95 || sk.pos.y + tall(sk) < p.y) return false;
    if (d < room(sk) + 0.5) return true;
    if (d > 16) return false;
    const [vx, vz] = travel(sk);
    const v2 = vx * vx + vz * vz;
    if (v2 < 1) return false;
    const rx = p.x - sk.pos.x;
    const rz = p.z - sk.pos.z;
    const t = (rx * vx + rz * vz) / v2;
    return t > 0 && t < 0.72 && Math.hypot(rx - vx * t, rz - vz * t) < room(sk) + 0.2;
  }

  // Jump for it: sideways if there is room, straight up and over if there is not.
  leap(p, sk, d) {
    const [vx, vz] = travel(sk);
    const speed = Math.hypot(vx, vz);
    const rx = p.x - sk.pos.x;
    const rz = p.z - sk.pos.z;
    const along = speed > 1 ? Math.atan2(vx, vz) : Math.atan2(rx, rz);
    const side = (rx * vz - rz * vx) * (speed > 1 ? 1 : 0) >= 0 ? 1 : -1;
    const turns = speed > 1 ? [1.57, 1.2, 1.95, 0.8, -1.57, -1.2, 2.4] : [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8];
    const clear = room(sk);
    let to = null;
    [clear + 1.15, clear + 0.55].some((far) => turns.some((turn) => {
      const a = along + turn * side;
      const x = p.x + Math.sin(a) * far;
      const z = p.z + Math.cos(a) * far;
      const h = this.nav.footing(x, z);
      if (!(Math.abs(h - p.y) < 1.1)) return false;
      const mid = this.world.sample((x + p.x) / 2, (z + p.z) / 2, this.nav.hit);
      if (mid.h > p.y + 1.1) return false;
      to = [x, h, z, a];
      return true;
    }));
    const seated = !!p.seat;
    this.become(p, 'dodge');
    p.path = null;
    p.from = [p.x, p.y + (seated ? 0.3 : 0), p.z];
    if (to) {
      [p.to, p.span, p.arc] = [to, 0.46, 0.55];
      p.dive = !p.teacher && this.random() < 0.4;
      p.side = Math.sin(wrap(to[3] - p.yaw)) >= 0 ? 1 : -1;
    } else {
      [p.to, p.span, p.arc] = [[p.x, p.y, p.z, p.yaw], 0.8, 1.7];
      p.dive = false;
      p.side = 0;
    }
    this.say(p, 'dodge', d);
    this.said.push({ who: p, yelp: true });
  }

  dodge(p, dt, sk, d) {
    const k = Math.min(1, p.t / p.span);
    const [x, y, z] = p.from.map((v, i) => v + (p.to[i] - v) * k);
    p.x = x;
    p.z = z;
    p.y = y;
    p.lift = Math.max(p.lift, p.arc * 4 * k * (1 - k));
    if (k < 1) return;
    [, p.y] = p.to;
    if (p.dive) this.become(p, 'down', 1.15);
    else this.after(p, d);
  }

  down(p, dt, sk, d) {
    if (p.t >= p.hold) this.after(p, d);
  }

  // Back on their feet. What now?
  after(p, d) {
    p.dive = false;
    if (p.temper === 'timid') this.become(p, 'flee', 2.4);
    else if (p.filmer) this.become(p, 'film', 2);
    else if (p.temper === 'fan') this.become(p, 'cheer', 1.6);
    else this.become(p, 'gawk', 2);
    this.say(p, p.state, d);
  }

  feel(p, sk, d) {
    if (p.t < p.hold) return;
    const reacting = REACTIONS.has(p.state);
    if (this.hype > 0 && d < 21 && p.state !== 'cheer') {
      // Good skating wins over nearly everyone.
      const chance = { fan: 1, curious: 0.8, timid: d > 7 ? 0.45 : 0.1 }[p.temper] * (p.filmer ? 0.35 : 1);
      if (this.random() < chance * 0.08) {
        this.become(p, 'cheer', 2 + this.random() * 1.6);
        this.say(p, 'cheer', d);
        return;
      }
    }
    if (p.filmer && d < 25) {
      if (p.state !== 'film') {
        this.become(p, 'film', 3);
        this.say(p, 'film', d);
      }
      return;
    }
    if (p.temper === 'timid' && d < 8.5 && this.hype <= 0) {
      if (p.state !== 'flee') this.say(p, 'flee', d);
      this.become(p, 'flee', 1.8);
      return;
    }
    if (p.temper !== 'timid' && d < 11 && !reacting && this.time > p.calm) {
      this.become(p, 'gawk', 2.5 + this.random() * 2);
      p.calm = this.time + 9 + this.random() * 8;
      this.say(p, 'gawk', d);
      return;
    }
    if (p.state === 'flee' && d < 14) p.hold = p.t + 0.5;
    else if (reacting) this.carryOn(p);
  }

  carryOn(p) {
    if (p.seat) this.become(p, 'sit');
    else {
      this.become(p, 'walk');
      p.path = null;
      if (!p.goal) p.goal = this.pick(this.spots);
    }
  }

  // ------------------------------------------------------------ everyday life
  idle(p) {
    if (p.t < p.wait) return;
    const free = this.seats.filter((s) => !s.taken);
    p.goal = this.random() < 0.2 && free.length ? this.pick(free) : this.pick(this.spots);
    p.path = null;
    this.become(p, 'walk');
  }

  sit(p) {
    if (p.t < p.wait) return;
    const [x, z] = p.seat.door;
    this.place(p, x, z, p.yaw);
    p.goal = this.pick(this.spots);
    p.path = null;
    this.become(p, 'walk');
  }

  walk(p, dt) {
    if (!p.path) {
      p.speed = 0;
      if (this.budget < 1) return;
      this.budget -= 1;
      const [x, z] = p.goal.door || [p.goal.x, p.goal.z];
      p.path = this.nav.path(p.x, p.z, x, z);
      p.leg = 0;
      if (!p.path) {
        p.goal = this.pick(this.spots);
        return;
      }
      if (p.goal.stay) p.path.push([p.goal.x, p.goal.z]);
    }
    const target = p.path[p.leg];
    if (!target) {
      this.arrive(p);
      return;
    }
    const dx = target[0] - p.x;
    const dz = target[1] - p.z;
    const left = Math.hypot(dx, dz);
    if (left < 0.4) {
      p.leg += 1;
      return;
    }
    this.go(p, dt, Math.atan2(dx, dz), p.pace);
    // Lost, or shoved off the route: ask for a new one.
    if (p.stuck > 1.2) {
      p.path = null;
      p.stuck = 0;
    }
  }

  arrive(p) {
    const { goal } = p;
    if (goal.door) {
      if (!goal.taken) {
        this.sitDown(p, goal);
        return;
      }
    } else if (goal.face !== null) p.yaw = goal.face;
    p.act = goal.act === 'talk' && !goal.stay ? 'phone' : goal.act;
    p.speed = 0;
    p.wait = goal.stay ? 40 + this.random() * 60 : 5 + this.random() * 12;
    this.become(p, 'idle');
  }

  // One step along a heading, keeping to ground that will hold them.
  go(p, dt, heading, pace, tries = [0, 0.5, -0.5, 1, -1, 1.7, -1.7]) {
    let lean = heading;
    this.people.forEach((q) => {
      if (q === p) return;
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.9 && dx * Math.sin(heading) + dz * Math.cos(heading) > 0) lean += 0.5; // keep right
    });
    p.speed += (pace - p.speed) * (1 - Math.exp(-7 * dt));
    const far = p.speed * dt;
    const moved = tries.some((turn) => {
      const x = p.x + Math.sin(lean + turn) * far;
      const z = p.z + Math.cos(lean + turn) * far;
      const h = this.nav.footing(x, z);
      if (!(Math.abs(h - p.y) < 0.42)) return false;
      p.x = x;
      p.z = z;
      p.y += (h - p.y) * Math.min(1, dt * 14);
      p.yaw += wrap(lean + turn - p.yaw) * (1 - Math.exp(-9 * dt));
      return true;
    });
    p.stuck = moved ? 0 : (p.stuck || 0) + dt;
    if (!moved) {
      p.speed = 0;
      // Wedged against something: a hop back to the nearest open floor.
      const at = p.stuck > 0.4 && this.nav.near(p.x, p.z, 3);
      if (at) {
        this.become(p, 'dodge');
        Object.assign(p, {
          path: null, dive: false, side: 0, stuck: 0, from: [p.x, p.y, p.z], to: [at[0], this.nav.h[this.nav.cell(...at)], at[1], p.yaw], span: 0.46, arc: 0.55,
        });
      }
    }
    p.phase += p.speed * dt * (p.speed > 2.6 ? 3 : 4.2);
    return moved;
  }

  // --------------------------------------------------------------- reactions
  turnTo(p, sk, dt) {
    const want = Math.atan2(sk.pos.x - p.x, sk.pos.z - p.z);
    p.yaw += wrap(want - p.yaw) * (1 - Math.exp(-7 * dt));
  }

  flee(p, dt, sk) {
    const away = Math.atan2(p.x - sk.pos.x, p.z - sk.pos.z);
    this.go(p, dt, away, 4.6, [0, 0.6, -0.6, 1.1, -1.1, 1.6, -1.6]);
  }

  gawk(p, dt, sk) {
    p.speed = 0;
    if (!p.seat) this.turnTo(p, sk, dt);
  }

  cheer(p, dt, sk) {
    p.speed = 0;
    if (!p.seat) this.turnTo(p, sk, dt);
  }

  // Keeps the gator in frame: close in when it is far, back off when it is near.
  film(p, dt, sk, d) {
    if (p.seat) return;
    const toward = Math.atan2(sk.pos.x - p.x, sk.pos.z - p.z);
    const { yaw } = p;
    if (d > 13) this.go(p, dt, toward, 1.9);
    else if (d < 5) this.go(p, dt, toward + Math.PI, 1.5);
    else p.speed = 0;
    p.yaw = yaw;
    this.turnTo(p, sk, dt);
  }

  // The last word. If the gator has got within arm's reach all the same, the
  // person moves: round the side if there is floor there, otherwise over the top.
  keepClear(p, sk) {
    const feet = p.y + p.lift;
    const height = 1.8 - p.duck * 0.7;
    if (sk.pos.y >= feet + height || sk.pos.y + tall(sk) <= feet) return;
    const dx = p.x - sk.pos.x;
    const dz = p.z - sk.pos.z;
    const clear = room(sk);
    if (Math.hypot(dx, dz) >= clear) return;
    const out = Math.atan2(dx, dz);
    const found = [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9].some((turn) => {
      const x = sk.pos.x + Math.sin(out + turn) * (clear + 0.02);
      const z = sk.pos.z + Math.cos(out + turn) * (clear + 0.02);
      const h = this.nav.footing(x, z);
      if (!(Math.abs(h - p.y) < 1.1)) return false;
      p.x = x;
      p.z = z;
      p.y = h;
      return true;
    });
    if (found) {
      if (p.seat) this.standUp(p);
    } else p.lift = sk.pos.y + tall(sk) + 0.05 - p.y;
  }
}
