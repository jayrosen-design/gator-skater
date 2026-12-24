// The parts bin for Create a Gator Skater. No drawing in here: a recipe is one
// option id per slot plus a name, and `lookOf` turns it into what gator.js wants.
const pick = (...list) => list.map(([id, label]) => ({ id, label }));

export const SLOTS = [
  {
    id: 'head',
    label: 'Head',
    options: pick(['classic', 'Classic'], ['shovel', 'Shovel'], ['needle', 'Needle Nose'], ['underbite', 'Underbite'], ['bugeyes', 'Bug Eyes'], ['horns', 'Bad Horn'], ['tyrant', 'T. Wrecks'], ['frill', 'Frilly']),
  },
  {
    id: 'body',
    label: 'Body',
    options: pick(['classic', 'Classic'], ['barrel', 'Barrel'], ['lean', 'String Bean'], ['stego', 'Stego'], ['newt', 'Newt'], ['hunch', 'Hunch'], ['fattail', 'Fat Tail']),
  },
  {
    id: 'arms',
    label: 'Arms',
    options: pick(['classic', 'Classic'], ['noodle', 'Noodles'], ['gym', 'Gym Rat'], ['tyrant', 'Tiny Rex'], ['flipper', 'Flippers'], ['claws', 'Long Claws'], ['crab', 'Stone Crab']),
  },
  {
    id: 'legs',
    label: 'Legs',
    options: pick(['classic', 'Classic'], ['frog', 'Frog'], ['chunky', 'Tree Stumps'], ['chicken', 'Chicken'], ['duck', 'Duck Feet'], ['springs', 'Bed Springs'], ['hightops', 'High Tops']),
  },
  {
    id: 'size',
    label: 'Size',
    options: pick(['hatchling', 'Hatchling'], ['runt', 'Runt'], ['medium', 'Gator'], ['whopper', 'Whopper'], ['monster', 'Monster']),
  },
  {
    id: 'hide',
    label: 'Hide',
    options: pick(['swamp', 'Swamp'], ['albino', 'Albino'], ['rust', 'Rust'], ['midnight', 'Midnight'], ['neon', 'Old Neon'], ['bubblegum', 'Bubble Gum'], ['zombie', 'Undead'], ['tiger', 'Tiger'], ['dots', 'Polka Dots'], ['cow', 'Cow'], ['checks', 'Checkers'], ['bones', 'Bones']),
  },
  {
    id: 'hat',
    label: 'Hat',
    options: pick(['none', 'Bare Head'], ['cap', 'Backwards Cap'], ['beanie', 'Beanie'], ['helmet', 'Mom Said So'], ['cone', 'Traffic Cone'], ['mohawk', 'Mohawk'], ['straw', 'Straw Hat'], ['crown', 'Bent Crown'], ['propeller', 'Propeller'], ['egg', 'Eggshell']),
  },
  {
    id: 'face',
    label: 'Face',
    options: pick(['none', 'Bare Face'], ['shades', 'Shades'], ['specs', '3D Specs'], ['patch', 'Eye Patch'], ['goggles', 'Swim Goggles'], ['peg', 'Clothes Peg'], ['tache', 'Moustache'], ['ring', 'Nose Ring']),
  },
  {
    id: 'neck',
    label: 'Neck',
    options: pick(['none', 'Bare Neck'], ['chain', 'Padlock'], ['bandana', 'Bandana'], ['bow', 'Bow Tie'], ['cans', 'Headphones'], ['studs', 'Spiked Collar'], ['scarf', 'Long Scarf'], ['lei', 'Tourist Lei']),
  },
  {
    id: 'back',
    label: 'Back',
    options: pick(['none', 'Bare Back'], ['pack', 'Backpack'], ['cape', 'Cape'], ['fin', 'Shark Fin'], ['boombox', 'Boom Box'], ['wings', 'Bat Wings'], ['surf', 'Surfboard'], ['shell', 'Turtle Shell']),
  },
  {
    id: 'paint',
    label: 'Board',
    options: pick(['pink', 'Pink'], ['moss', 'Moss'], ['mustard', 'Mustard'], ['denim', 'Denim'], ['flames', 'Flames'], ['checks', 'Checkers'], ['stripes', 'Van Stripes'], ['splat', 'Paint Spill'], ['wood', 'Bare Maple']),
  },
];
export const SIZES = {
  hatchling: 0.62, runt: 0.8, medium: 1, whopper: 1.25, monster: 1.5,
};
export const NAME_LENGTH = 12;
export const STOCK = { name: 'Chomp', ...Object.fromEntries(SLOTS.map(({ id, options }) => [id, options[0].id])), size: 'medium' };

const tidy = (name) => String(name || '').replace(/[^\p{L}\p{N} .'!?-]/gu, '').trim().slice(0, NAME_LENGTH);

// A whole recipe out of whatever was saved: anything missing or unheard of is stock.
export const recipe = (saved) => {
  const from = saved && typeof saved === 'object' ? saved : {};
  const parts = SLOTS.map(({ id, options }) => [id, options.some((o) => o.id === from[id]) ? from[id] : STOCK[id]]);
  return { name: tidy(from.name) || STOCK.name, ...Object.fromEntries(parts) };
};

// Something for the Surprise me button. It keeps the name, and goes without about
// half of what could be worn: everything at once hides the gator.
export const surprise = (mine, random = Math.random) => ({
  ...mine,
  ...Object.fromEntries(SLOTS.map(({ id, options }) => {
    const bare = options[0].id === 'none' && random() < 0.45;
    return [id, options[bare ? 0 : Math.floor(random() * options.length)].id];
  })),
});

// What the gators with a name to live up to are made of. The rest differ by hide and size.
export const LOCALS = {
  'Lil Chomp': { gear: { hat: 'egg' } },
  Drainpipe: { parts: { body: 'barrel' } },
  Tiny: { parts: { arms: 'gym', legs: 'chunky' } },
  Duchess: { gear: { hat: 'crown' } },
  'Big Red': { parts: { head: 'underbite' } },
};

// What the model needs to know. `parts` names the shapes, `gear` what it wears.
export const lookOf = (mine) => {
  const {
    name, head, body, arms, legs, size, hide, hat, face, neck, back, paint,
  } = recipe(mine);
  return {
    word: name.toUpperCase(),
    size: SIZES[size],
    coat: hide,
    paint,
    parts: {
      head, body, arms, legs,
    },
    gear: {
      hat, face, neck, back,
    },
  };
};
