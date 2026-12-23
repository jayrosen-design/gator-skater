import { MAPS } from '../js/maps/index.js';
import { plantCast } from '../js/jobs.js';
import { Skater } from '../js/skater.js';
import { plantWays } from '../js/ways.js';

export const DT = 1 / 60;
export const rng = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
};

// Runs `seconds` of play. `control(sk, t)` returns the held buttons.
export const play = (sk, seconds, control) => {
  const held = {};
  const log = [];
  for (let i = 0; i < seconds / DT; i += 1) {
    const want = control(sk, i * DT) || {};
    const edges = {};
    ['jump', 'flip', 'grab', 'grind'].forEach((k) => {
      if (want[k] && !held[k]) edges[`${k}Down`] = true;
      if (!want[k] && held[k]) edges[`${k}Up`] = true;
      held[k] = !!want[k];
    });
    if (want.special) edges.specialDown = true;
    sk.update(DT, {
      state: {
        x: 0, y: 0, spin: 0, ...want, ...held,
      },
      edges,
    });
    log.push(...sk.events.splice(0));
  }
  return log;
};

// A map as the game plays it, animals included.
export const build = (id) => {
  const world = MAPS[id].build();
  plantCast(world);
  plantWays(world);
  return world;
};

export const spawn = (world, x, y, z, yaw) => {
  const sk = new Skater(world, rng(7));
  sk.spawn(x, y, z, yaw);
  return sk;
};

// Steers for wherever `aim()` points, mashing buttons on the way.
export const masher = (random, rate, aim) => {
  const hold = {
    x: 0, y: 0, jump: false, flip: false, grab: false, grind: false,
  };
  return (sk) => {
    const [gx, gz] = aim(sk);
    const turn = Math.atan2(gx - sk.pos.x, gz - sk.pos.z) - Math.atan2(sk.fwd.x, sk.fwd.z);
    hold.x = sk.mode === 'air' ? 0 : Math.max(-1, Math.min(1, -Math.sin(turn) * 3));
    if (random() < 0.05) hold.y = random() < 0.1 ? -1 : Math.round(random());
    ['jump', 'flip', 'grab', 'grind'].forEach((k) => {
      if (random() < (hold[k] ? 0.12 : rate)) hold[k] = !hold[k];
    });
    return { ...hold };
  };
};
