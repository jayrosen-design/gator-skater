// The front of the game: title screen, spot select, the crew, how to skate.
import { CREW } from './crew.js';
import {
  CONTROLS, make, number, steer,
} from './hud.js';
import { JOBS } from './jobs.js';
import {
  JOB_POINTS, JOB_TIME, RUNS, freeSkate, nextRun,
} from './runs.js';
import { DEATH_ROLL, FLIPS, GRABS } from './skater.js';
import { PLACES, WAYS } from './ways.js';

// The trailers: file name, and what the button says.
const FILMS = [['trailer', 'From the lake'], ['one-shot-left', 'One shot left'], ['overdue', 'Overdue']];
const TABS = [['map', 'Map'], ['spots', 'Spots'], ['crew', 'Crew'], ['skills', 'How to']];
const TINTS = {
  library: 'pink', tower: 'mustard', stadium: 'moss', norman: 'rust', lake: 'plum', museum: 'denim', sewers: 'moss', depot: 'rust', jam: 'pink',
};
const DEVICES = [['keys', 'Keyboard'], ['pad', 'Controller'], ['touch', 'Touch']];
const PROMPTS = {
  keys: { home: 'Arrows, then Enter', rest: 'Q and E flip pages. Esc goes back' },
  pad: { home: 'D-pad, then the bottom button', rest: 'Bumpers flip pages. Right button goes back' },
  touch: { home: '', rest: '' },
};
const RULES = [
  ['String it together', 'Points add up while the combo lasts, then multiply by the number of tricks in it.'],
  ['Mix it up', 'The same trick twice in one combo pays less each time.'],
  ['Keep it alive', 'Hold grind as you land for a manual. Roll to the next ramp or rail with the combo still running.'],
  ['Land it', 'Hit the ground mid-trick and you lose the lot. Let go of a grab before you touch down.'],
];

const DOORS = {
  manhole: 'Manhole', shaft: 'Shaft up', fence: 'Hole in the fence', pipe: 'Outfall pipe',
};

const button = (className, fn, ...children) => {
  const b = make('button', className);
  b.type = 'button';
  b.append(...children);
  b.addEventListener('click', fn);
  return b;
};
const picture = (name, className = '', alt = '') => {
  const img = make('img', className);
  img.src = `img/${name}.webp`;
  img.alt = alt;
  img.decoding = 'async';
  return img;
};

// The lines on the map: roads, water, holes in fences, and the pipes that run
// under all of it. Drawn from the same list of doors the levels use.
function chart() {
  const seen = new Set();
  const lines = Object.entries(WAYS).flatMap(([from, doors]) => doors.map(({ to }) => {
    const ends = [from, to].sort();
    const key = ends.join(' ');
    if (seen.has(key)) return '';
    seen.add(key);
    const [[ax, ay], [bx, by]] = ends.map((id) => PLACES[id].at);
    const bend = ((ax * 7 + by * 3) % 5) * 9 - 18; // no two quite straight
    const [mx, my] = [(ax + bx) / 2 + (by - ay) * 0.12 + bend, (ay + by) / 2 - (bx - ax) * 0.06 + bend];
    const d = `M${ax} ${ay}Q${mx.toFixed(0)} ${my.toFixed(0)} ${bx} ${by}`;
    const pipe = ends.includes('sewers');
    return `<g class="${pipe ? 'drain' : 'path'}" data-ends="${key}"><path d="${d}"/><path d="${d}"/></g>`;
  }));
  return `<svg viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true">
    <path class="wet" d="M286 402q30-52 96-46t112 30q22 44-38 66t-112 8-58-58zM790 494q52-22 104-6t34 52-88 34-74-38 24-42z"/>
    <path class="road" d="M-20 268Q240 236 520 300T1020 300M500 -20Q540 180 512 300T500 640M-20 560Q300 520 506 560T1020 596M716 -20Q742 140 734 306T716 640"/>
    ${lines.join('')}
  </svg><p class="key"><b>Holes in fences</b><i>Sewer pipes</i></p>`;
}

export class Front {
  constructor(game) {
    this.game = game;
    this.el = document.getElementById('front');
    this.screen = this.el.querySelector('.screen');
    this.scene = this.el.querySelector('.scene');
    this.prompt = this.el.querySelector('.prompt');
    this.at = 'home';
    [this.run] = RUNS;
    [this.who] = CREW;
    this.tabs = TABS.map(([to, label]) => button('tab', () => this.go(to), label));
    this.el.querySelector('nav').append(button('exit', () => this.go('home'), 'Back'), ...this.tabs);
  }

  // Whether the 3D view behind is completely hidden.
  get covered() {
    return this.at !== 'home';
  }

  setDevice(device) {
    this.device = device;
    this.manual = device;
    this.prompt.textContent = PROMPTS[device][this.at === 'home' ? 'home' : 'rest'];
    if (this.at === 'skills' && !this.el.hidden) this.go('skills');
  }

  open(at) {
    this.el.hidden = false;
    this.go(at);
  }

  close() {
    this.el.hidden = true;
  }

  go(at) {
    const turned = this.at !== at;
    if (turned) this.game.sound.play({ type: at === 'home' ? 'back' : 'page' });
    this.at = at;
    this.el.dataset.at = at;
    this.tabs.forEach((b, i) => {
      if (TABS[i][0] === at) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    this.prompt.textContent = PROMPTS[this.device][at === 'home' ? 'home' : 'rest'];
    this.screen.className = `screen ${at}`;
    this.screen.replaceChildren(...this[at]());
    const tile = this.screen.querySelector('.tile[aria-pressed=true]');
    if (tile) tile.pick();
    if (turned && this.screen.animate && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.screen.animate([{ transform: 'translateX(36px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' });
    }
    if (this.device !== 'touch') this.focus(false);
  }

  // Puts the focus where a player would want to start.
  focus(focusVisible) {
    const b = this.screen.querySelector('[aria-pressed=true], .item') || this.screen.querySelector('.big') || this.tabs[0];
    b.focus({ preventScroll: true, focusVisible });
  }

  act(action) {
    const at = TABS.findIndex(([id]) => id === this.at);
    if (action === 'back') {
      if (this.at !== 'home') this.go('home');
    } else if (action === 'prev' || action === 'next') {
      const from = at < 0 && action === 'prev' ? 0 : at; // from a page with no tab, start at either end
      if (this.at !== 'home') this.go(TABS[(from + (action === 'next' ? 1 : -1) + TABS.length) % TABS.length][0]);
    } else if (action === 'go' || action === 'start') {
      if (this.el.contains(document.activeElement)) document.activeElement.click();
      else this.focus(true);
    } else {
      // Between the strip and the rest, go where it matters: the chosen tile, or the way in.
      const strip = this.screen.querySelector('.strip');
      const inside = strip && strip.contains(document.activeElement);
      if (strip && action === 'down' && !inside) {
        this.focus(true);
        return;
      }
      const way = this.screen.querySelector('.big, .alt');
      if (inside && action === 'up' && way) {
        way.focus({ focusVisible: true });
        return;
      }
      const to = steer(this.el, action);
      this.game.sound.play({ type: 'move' });
      if (to.pick) to.pick(); // tiles show what they hold as soon as you reach them
    }
  }

  // Presses one tile of a strip in, and slides it into view.
  mark(strip, at) {
    [...strip.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    const { offsetLeft: x, offsetWidth: w } = strip.children[at];
    strip.scrollTo({ left: x + w / 2 - strip.clientWidth / 2 });
  }

  // ------------------------------------------------------------ title screen
  home() {
    const { save } = this.game;
    const goals = RUNS.reduce((n, run) => n + run.goals.length, 0);
    const done = RUNS.reduce((n, run) => n + save.done(run).length, 0);
    const animals = CREW.filter((c) => c.job);
    const helped = animals.filter((c) => save.helped(c.map).includes(c.job)).length;
    const next = RUNS.find((run) => save.done(run).length < run.goals.length) || RUNS[0];
    const item = (label, note, fn) => button('item', fn, make('span', '', label), make('small', '', note));
    const list = make('div', 'list');
    list.append(
      item('Drop in', next.name, () => this.game.startRun(next)),
      item('Trailers', 'One minute each, sound on', () => this.go('film')),
      item('World map', `${done} of ${goals} goals done`, () => this.go('map')),
      item('The crew', `${helped} of ${animals.length} animals helped`, () => this.go('crew')),
      item('How to skate', 'Keys, pad and thumbs', () => this.go('skills')),
    );
    const title = make('h1');
    title.append(document.querySelector('#loading .logo').cloneNode(true));
    return [picture('hero', 'hero', 'The gator in mid-air, board under its belly, mouth wide open'), title, make('p', 'line', 'Two minutes. One board. No thumbs.'), list];
  }

  // ----------------------------------------------------------------- trailers
  film() {
    this.scene.style.backgroundImage = '';
    const film = make('video');
    Object.assign(film, {
      width: 1280, height: 720, controls: true, playsInline: true, preload: 'none',
    });
    const start = () => film.play().catch(() => {});
    const cuts = make('div', 'cuts');
    const show = ([id, name]) => {
      Object.assign(film, { src: `video/${id}.mp4`, poster: `video/${id}.webp` });
      film.setAttribute('aria-label', `Gator Skater trailer: ${name}`);
      [...cuts.children].forEach((b) => b.setAttribute('aria-pressed', String(b.textContent === name)));
    };
    cuts.append(...FILMS.map((f) => button('tab', () => {
      show(f);
      start();
    }, f[1])));
    show(FILMS[0]);
    const play = button('big', () => (film.paused ? start() : film.pause()), 'Play');
    const row = make('div', 'gorow');
    row.append(play, button('alt', () => this.go('map'), 'Pick a spot'));
    // The game's own tune steps aside while the trailer has the floor. Leaving
    // the page takes the video off it, which pauses it too.
    film.addEventListener('play', () => {
      play.textContent = 'Pause';
      this.game.sound.hush(true);
    });
    film.addEventListener('pause', () => {
      play.textContent = film.ended ? 'Play it again' : 'Play';
      this.game.sound.hush(false);
    });
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) start(); // or press Play
    const frame = make('div', 'frame');
    frame.append(film);
    return [frame, cuts, row];
  }

  // ---------------------------------------------------------------- world map
  map() {
    const { save, run: last } = this.game;
    const here = last && last.map;
    this.scene.style.backgroundImage = '';
    const atlas = make('div', 'atlas');
    atlas.innerHTML = chart();
    const card = make('article', 'paper');
    const row = make('div', 'gorow');
    const pins = [];
    const show = (id) => {
      this.spot = id;
      this.el.dataset.tint = TINTS[RUNS.find((r) => r.map === id).id];
      pins.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
      atlas.querySelectorAll('[data-ends]').forEach((p) => p.classList.toggle('on', p.dataset.ends.split(' ').includes(id)));
      const ways = make('ul', 'ways');
      ways.append(...WAYS[id].map((way) => {
        const li = make('li', way.kind);
        li.append(make('b', '', PLACES[way.to].name), make('span', '', DOORS[way.kind]));
        return li;
      }));
      const runs = RUNS.filter((r) => r.map === id);
      const next = nextRun(id, save);
      card.replaceChildren(
        make('h2', '', PLACES[id].name),
        make('p', 'where', next.place),
        make('p', '', next.blurb),
        make('h3', '', 'Ways out'),
        ways,
      );
      card.scrollTop = 0;
      row.replaceChildren(...[next, ...runs.filter((r) => r !== next)]
        .map((r, i) => button(i ? 'alt' : 'big', () => this.game.startRun(r), i ? r.name : 'Skate it')));
    };
    Object.entries(PLACES).forEach(([id, { name, at: [x, y] }]) => {
      const runs = RUNS.filter((r) => r.map === id);
      const [goals, done] = [runs.flatMap((r) => r.goals).length, runs.flatMap((r) => save.done(r)).length];
      const b = button('pin', () => (this.spot === id && this.armed ? this.game.startRun(nextRun(id, save)) : show(id)), picture(`${runs[0].id}-small`), make('span', '', name), make('small', '', `${done}/${goals}`));
      if (id === here) b.append(make('em', '', 'You are here'));
      b.dataset.id = id;
      b.dataset.tint = TINTS[runs[0].id];
      b.style.setProperty('--x', x / 10);
      b.style.setProperty('--y', y / 6.2);
      b.pick = () => show(id);
      pins.push(b);
    });
    atlas.append(...pins);
    // As on the spots page: the first press picks, the second drops in.
    atlas.addEventListener('pointerdown', (e) => {
      const pin = e.target.closest('.pin');
      this.armed = !!pin && pin.getAttribute('aria-pressed') === 'true';
    });
    atlas.addEventListener('click', () => {
      this.armed = true;
    });
    this.armed = true;
    show(this.spot || here || 'campus');
    return [atlas, card, row];
  }

  // -------------------------------------------------------------- spot select
  spots() {
    const card = make('article', 'paper');
    const row = make('div', 'gorow');
    const strip = make('div', 'strip');
    const show = (run) => {
      this.run = run;
      this.scene.style.backgroundImage = `url("img/${run.id}.webp")`;
      this.screen.dataset.tint = TINTS[run.id];
      const { save } = this.game;
      const best = save.data.best[run.id];
      const locals = make('ul', 'locals');
      JOBS[run.map].forEach((job) => {
        const li = make('li', save.helped(run.map).includes(job.id) ? 'helped' : '');
        li.append(picture(job.id), make('span', '', job.name));
        locals.append(li);
      });
      card.replaceChildren(
        make('h2', '', run.name),
        make('p', 'where', run.place),
        make('p', '', best ? `${run.blurb} Best so far: ${number(best)}.` : run.blurb),
        this.game.hud.goalList(run, { jobs: false }),
        make('h3', '', 'Who needs a hand'),
        locals,
      );
      card.scrollTop = 0;
      row.replaceChildren(
        button('big', () => this.game.startRun(run), 'Skate it'),
        button('alt', () => this.game.startRun(freeSkate(run)), 'Free skate'),
      );
      this.mark(strip, RUNS.indexOf(run));
    };
    strip.append(...RUNS.map((run) => {
      const b = button('tile', () => (this.run === run && this.armed ? this.game.startRun(run) : show(run)), picture(`${run.id}-small`), make('span', '', run.name));
      b.dataset.tint = TINTS[run.id];
      b.pick = () => show(run);
      return b;
    }));
    // A second press on the same tile drops in; the first only shows it.
    strip.addEventListener('pointerdown', (e) => {
      const tile = e.target.closest('.tile');
      this.armed = !!tile && tile.getAttribute('aria-pressed') === 'true';
    });
    strip.addEventListener('click', () => {
      this.armed = true;
    });
    this.armed = true;
    show(this.run);
    return [card, row, strip];
  }

  // ----------------------------------------------------------------- the crew
  crew() {
    const figure = make('figure');
    const card = make('article');
    const strip = make('div', 'strip');
    const show = (c) => {
      this.who = c;
      this.scene.style.backgroundImage = '';
      this.el.dataset.tint = c.tint;
      this.screen.dataset.tint = c.tint;
      const job = c.job && JOBS[c.map].find((j) => j.id === c.job);
      const helped = job && this.game.save.helped(c.map).includes(c.job);
      figure.replaceChildren(picture(c.id, '', c.name));
      if (helped) figure.append(make('b', 'stamp', 'Helped'));
      const how = make('ol');
      how.append(...c.how.map((step) => make('li', '', step)));
      card.replaceChildren(
        make('h2', '', c.name),
        make('p', 'where', c.role),
        make('p', 'story', c.story),
        make('h3', '', job ? job.label : 'How it works'),
        how,
      );
      if (job) {
        const run = RUNS.find((r) => r.map === c.map);
        card.append(make('p', 'pay', `${job.time} seconds. Pays ${number(JOB_POINTS)} points and ${JOB_TIME} more seconds on your run.`), button('alt', () => this.game.startRun(run), `Go and find ${c.name.startsWith('The') ? 'them' : 'it'}`));
      }
      card.scrollTop = 0;
      this.mark(strip, CREW.indexOf(c));
    };
    strip.append(...CREW.map((c) => {
      const b = button('tile', () => show(c), picture(c.id));
      b.setAttribute('aria-label', c.name);
      b.dataset.tint = c.tint;
      b.pick = () => show(c);
      return b;
    }));
    show(this.who);
    return [figure, card, strip];
  }

  // ------------------------------------------------------------ how to skate
  skills() {
    this.scene.style.backgroundImage = '';
    this.el.dataset.tint = 'pink';
    const keys = make('article', 'paper');
    const pick = make('div', 'devices');
    const list = make('dl');
    const show = (device) => {
      this.manual = device;
      list.replaceChildren(...CONTROLS[device].flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]));
      [...pick.children].forEach((b, i) => b.setAttribute('aria-pressed', String(DEVICES[i][0] === device)));
    };
    pick.append(...DEVICES.map(([id, label]) => {
      const b = button('device', () => show(id), label);
      b.pick = () => show(id);
      return b;
    }));
    keys.append(make('h2', '', 'Thumbs not needed'), pick, list);
    show(this.manual);

    const tricks = make('article', 'tricks');
    const table = make('table');
    const line = (tag, ...cells) => {
      const tr = make('tr');
      tr.append(...cells.map((c) => make(tag, '', c)));
      return tr;
    };
    table.append(line('th', 'Hold', 'Flip', 'Grab'), ...[['n', 'Nothing'], ['l', 'Left'], ['r', 'Right'], ['u', 'Up'], ['d', 'Down']]
      .map(([k, way]) => line('td', way, `${FLIPS[k].name} ${FLIPS[k].points}`, `${GRABS[k].name} ${GRABS[k].points}`)));
    const rules = make('dl');
    rules.append(...RULES.flatMap(([a, b]) => [make('dt', '', a), make('dd', '', b)]));
    tricks.append(make('h2', '', 'The bag of tricks'), table, make('p', 'pay', `${DEATH_ROLL.name}: ${number(DEATH_ROLL.points)}, with a full special meter.`), rules);
    return [keys, tricks];
  }
}
