// Whoever is on the player's board. The game asks the same few things of every
// model: a `root` to place, `update(sk, dt, sights)`, and `dispose()` when somebody
// else takes over. An alligator has a `jaw` as well.
import { Gator } from './gator.js';
import {
  LOCALS, SIZES, lookOf, recipe,
} from './parts.js';
import { Critter, LOOKS } from './rides.js';
import { rider, sized } from './roster.js';

export function buildPlayer({
  id, kind, look, name, ride,
}, tex, mine) {
  if (kind !== 'gator') return new Critter(kind, ride.size, true);
  const model = new Gator(tex, id === 'mine' ? lookOf(mine) : { ...LOOKS[look], ...LOCALS[name], size: ride.size });
  model.root.scale.multiplyScalar(ride.size);
  return model;
}

// The player's choice in full. Their own gator handles like any other its size.
export const chosen = ({ skater, mine }) => {
  const who = rider(skater);
  if (who.id !== 'mine') return who;
  const { name, size } = recipe(mine);
  return { ...who, name, ride: sized(SIZES[size]) };
};
