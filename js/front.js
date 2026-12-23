// The front of the game: title screen, spot select, the crew, how to skate.
import { CREW } from './crew.js';
import {
  CONTROLS, make, number, steer,
} from './hud.js';
import { JOBS } from './jobs.js';
import {
  JOB_POINTS, JOB_TIME, RUNS, freeSkate,
} from './runs.js';
import { DEATH_ROLL, FLIPS, GRABS } from './skater.js';

const TABS = [['spots', 'Spots'], ['crew', 'Crew'], ['skills', 'How to skate']];
const TINTS = {
  library: 'pink', tower: 'mustard', stadium: 'moss', norman: 'rust', lake: 'plum', museum: 'denim',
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
    const b = this.screen.querySelector('[aria-pressed=true], .item') || this.tabs[0];
    b.focus({ preventScroll: true, focusVisible });
  }

  act(action) {
    const at = TABS.findIndex(([id]) => id === this.at);
    if (action === 'back') {
      if (this.at !== 'home') this.go('home');
    } else if (action === 'prev' || action === 'next') {
      if (at >= 0) this.go(TABS[(at + (action === 'next' ? 1 : -1) + TABS.length) % TABS.length][0]);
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
      item('Pick a spot', `${done} of ${goals} goals done`, () => this.go('spots')),
      item('The crew', `${helped} of ${animals.length} animals helped`, () => this.go('crew')),
      item('How to skate', 'Keys, pad and thumbs', () => this.go('skills')),
    );
    const title = make('h1');
    title.append(document.querySelector('#loading .logo').cloneNode(true));
    return [picture('hero', 'hero', 'The gator in mid-air, board under its belly, mouth wide open'), title, make('p', 'line', 'Two minutes. One board. No thumbs.'), list];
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
