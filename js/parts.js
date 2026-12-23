// The parts bin for Create a Gator Skater. No drawing in here: a recipe is one
// option id per slot plus a name, and `lookOf` turns it into what gator.js wants.
const pick = (...list) => list.map(([id, label]) => ({ id, label }));

export const SLOTS = [
  { id: 'head', label: 'Head', options: pick(['classic', 'Classic'], ['snapper', 'Snapper']) },
  { id: 'body', label: 'Body', options: pick(['classic', 'Classic'], ['tank', 'Tank']) },
  { id: 'arms', label: 'Arms', options: pick(['classic', 'Classic'], ['noodle', 'Noodle']) },
  { id: 'legs', label: 'Legs', options: pick(['classic', 'Classic'], ['frog', 'Frog']) },
  { id: 'size', label: 'Size', options: pick(['small', 'Hatchling'], ['medium', 'Gator'], ['large', 'Whopper']) },
  { id: 'hide', label: 'Hide', options: pick(['swamp', 'Swamp'], ['rust', 'Rust']) },
  { id: 'hat', label: 'Hat', options: pick(['none', 'None'], ['cap', 'Cap']) },
  { id: 'face', label: 'Face', options: pick(['none', 'None'], ['shades', 'Shades']) },
  { id: 'neck', label: 'Neck', options: pick(['none', 'None'], ['chain', 'Chain']) },
  { id: 'back', label: 'Back', options: pick(['none', 'None'], ['pack', 'Backpack']) },
  { id: 'paint', label: 'Board', options: pick(['pink', 'Pink'], ['moss', 'Moss']) },
];
export const SIZES = { small: 0.62, medium: 1, large: 1.5 };
export const NAME_LENGTH = 12;
export const STOCK = { name: 'Chomp', ...Object.fromEntries(SLOTS.map(({ id, options }) => [id, options[0].id])), size: 'medium' };

const tidy = (name) => String(name || '').replace(/[^\p{L}\p{N} .'!?-]/gu, '').trim().slice(0, NAME_LENGTH);

// A whole recipe out of whatever was saved: anything missing or unheard of is stock.
export const recipe = (saved) => {
  const from = saved && typeof saved === 'object' ? saved : {};
  const parts = SLOTS.map(({ id, options }) => [id, options.some((o) => o.id === from[id]) ? from[id] : STOCK[id]]);
  return { name: tidy(from.name) || STOCK.name, ...Object.fromEntries(parts) };
};

// Something for the Surprise me button. It keeps the name.
export const surprise = (mine, random = Math.random) => ({
  ...mine, ...Object.fromEntries(SLOTS.map(({ id, options }) => [id, options[Math.floor(random() * options.length)].id])),
});

// What the model needs to know. `parts` names the shapes, `gear` what it wears.
export const lookOf = (mine) => {
  const {
    name, head, body, arms, legs, hat, face, neck, back,
  } = recipe(mine);
  return {
    word: name.toUpperCase(),
    parts: {
      head, body, arms, legs,
    },
    gear: {
      hat, face, neck, back,
    },
  };
};
