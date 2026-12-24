// Keyboard, gamepad and touch, merged into one set of buttons per frame.
const KEYS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'jump',
  KeyJ: 'flip',
  KeyZ: 'flip',
  KeyK: 'grab',
  KeyX: 'grab',
  KeyL: 'grind',
  KeyC: 'grind',
  KeyI: 'special',
  KeyV: 'special',
  KeyQ: 'spinL',
  KeyE: 'spinR',
  KeyT: 'talk',
};
const PAD = {
  0: 'jump', 1: 'grab', 2: 'flip', 3: 'grind', 4: 'spinL', 5: 'spinR', 6: 'spinL', 7: 'spinR', 12: 'up', 13: 'down', 14: 'left', 15: 'right',
};
const BUTTONS = ['jump', 'flip', 'grab', 'grind', 'special'];
const STICK_RADIUS = 52;
const FULL_LOCK = 38; // pixels of thumb for the hardest turn

// What a thumb asks for, `dx` and `dy` pixels from the middle of its stick.
// Sideways steers, gently at first, and counts in full wherever the thumb is up
// or down. Speeding up or braking takes a clear push, clearer still in a bend.
export const thumb = (dx, dy) => {
  const over = Math.max(0, Math.abs(dx) - 4) / (FULL_LOCK - 4);
  const x = Math.sign(dx) * Math.min(1, over) ** 1.25;
  const y = Math.abs(dy) < 22 + 10 * Math.abs(x) ? 0 : Math.max(-1, Math.min(1, -dy / 42));
  return { x, y };
};

// The same for a controller's stick: gentle at first, in full a little short of
// the rim, and a push meant to go straight up does not steer.
const lean = (v) => Math.sign(v) * Math.min(1, Math.max(0, Math.abs(v) - 0.15) / 0.75) ** 1.4;
export const tilt = (x, y) => ({ x: lean(x), y: -lean(y) });

export class Input {
  constructor({ stick, pad }) {
    this.keys = new Set();
    this.held = {};
    this.state = {
      x: 0, y: 0, jump: false, flip: false, grab: false, grind: false, spin: 0,
    };
    this.edges = {};
    this.device = window.matchMedia('(pointer: coarse)').matches ? 'touch' : 'keys';
    this.onDevice = () => {};
    this.onPause = () => {};
    this.onMenu = () => {};
    this.onTalk = () => {};
    this.playing = false;
    this.padMenu = {};
    this.stale = new Set(); // pad buttons still down from a menu
    this.stick = {
      el: stick, knob: stick.querySelector('i'), id: null, x: 0, y: 0, ox: 0, oy: 0,
    };
    this.pad = { el: pad, pointers: new Map() };
    this.taps = new Set(); // pressed since the last frame, even if already let go
    this.bindKeys();
    this.bindTouch();
  }

  use(device) {
    if (this.device === device) return;
    this.device = device;
    this.onDevice(device);
  }

  bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
        this.onPause();
        return;
      }
      const action = KEYS[e.code];
      if (!action) return;
      this.use('keys');
      if (!this.playing) {
        const turn = { spinL: 'prev', spinR: 'next' }[action];
        if (e.code.startsWith('Arrow')) {
          e.preventDefault();
          this.onMenu(action);
        } else if (turn && !e.repeat) this.onMenu(turn);
        return;
      }
      e.preventDefault();
      if (action === 'talk') {
        if (!e.repeat) this.onTalk();
        return;
      }
      this.keys.add(action);
      if (!e.repeat) this.taps.add(action);
    });
    window.addEventListener('keyup', (e) => {
      if (KEYS[e.code]) this.keys.delete(KEYS[e.code]);
    });
    window.addEventListener('blur', () => this.release());
  }

  release() {
    this.keys.clear();
    this.taps.clear();
    this.pad.pointers.clear();
    this.dropStick();
    this.lightPad();
  }

  bindTouch() {
    const { stick: s, pad } = this;
    const zone = s.el.parentElement;
    zone.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button') && !e.target.closest('#pad')) return;
      if (e.pointerType === 'mouse') return;
      e.preventDefault();
      this.use('touch');
      // On narrow phones the pad reaches past the middle, so ask it first.
      if (e.clientX > zone.clientWidth * 0.5 || this.nearestPad(e, 1.15)) {
        this.pressPad(e);
        return;
      }
      if (s.id !== null) return;
      s.id = e.pointerId;
      s.ox = e.clientX;
      s.oy = e.clientY;
      s.el.style.transform = `translate(${s.ox}px, ${s.oy}px)`;
      s.el.classList.add('on');
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === s.id) {
        // The base trails the thumb, so turning back never takes long.
        const trail = (now, base, limit) => Math.max(now - limit, Math.min(now + limit, base));
        s.ox = trail(e.clientX, s.ox, FULL_LOCK + 4);
        s.oy = trail(e.clientY, s.oy, STICK_RADIUS);
        s.el.style.transform = `translate(${s.ox}px, ${s.oy}px)`;
        const dx = e.clientX - s.ox;
        const dy = e.clientY - s.oy;
        Object.assign(s, thumb(dx, dy));
        s.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      } else if (pad.pointers.has(e.pointerId)) this.pressPad(e);
    });
    const up = (e) => {
      if (e.pointerId === s.id) this.dropStick();
      if (pad.pointers.delete(e.pointerId)) this.lightPad();
    };
    zone.addEventListener('pointerup', up);
    zone.addEventListener('pointercancel', up);
    // Stops iOS from scrolling, zooming or selecting while thumbs are down.
    zone.addEventListener('touchstart', (e) => {
      if (!e.target.closest('button') || e.target.closest('#pad')) e.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', (e) => e.preventDefault());
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  dropStick() {
    const { stick: s } = this;
    s.id = null;
    s.x = 0;
    s.y = 0;
    s.el.classList.remove('on');
    s.el.style.transform = '';
    s.knob.style.transform = '';
  }

  // The trick button under or nearest a touch, within `limit` button radii.
  nearestPad(e, limit) {
    let best = null;
    let bestD = limit;
    this.pad.el.querySelectorAll('button').forEach((b) => {
      const r = b.getBoundingClientRect();
      if (r.width === 0) return;
      const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / (r.width / 2);
      if (d < bestD) {
        bestD = d;
        best = b.dataset.act;
      }
    });
    return best;
  }

  // Thumbs can slide from one trick button to the next.
  pressPad(e) {
    const best = this.nearestPad(e, 1.5);
    if (this.pad.pointers.get(e.pointerId) === best) return;
    this.pad.pointers.set(e.pointerId, best);
    if (best) this.taps.add(best);
    this.lightPad();
  }

  lightPad() {
    const down = new Set(this.pad.pointers.values());
    this.pad.el.querySelectorAll('button').forEach((b) => b.classList.toggle('down', down.has(b.dataset.act)));
  }

  readGamepad() {
    let pads = [];
    try {
      pads = navigator.getGamepads ? [...navigator.getGamepads()] : [];
    } catch {
      return null; // some embedded frames forbid gamepads
    }
    return pads.find((p) => p && p.connected && p.buttons.length > 3) || null;
  }

  // Call once per frame. Leaves `state` and `edges` ready to read.
  poll() {
    const on = new Set([...this.keys, ...this.taps]);
    this.taps.clear();
    let x = 0;
    let y = 0;
    this.pad.pointers.forEach((a) => a && on.add(a));
    const gp = this.readGamepad();
    if (gp) {
      ({ x, y } = tilt(gp.axes[0] || 0, gp.axes[1] || 0));
      let active = x !== 0 || y !== 0;
      const was = this.padMenu;
      const now = {};
      gp.buttons.forEach((b, i) => {
        if (!b.pressed) {
          this.stale.delete(i);
          return;
        }
        active = true;
        now[i] = true;
        if (!this.playing) this.stale.add(i);
        if (PAD[i] && !this.stale.has(i)) on.add(PAD[i]);
      });
      if (now[9] && !was[9]) {
        if (this.playing) this.onPause();
        else this.onMenu('start');
      }
      if (this.playing && (now[10] || now[11]) && !was[10] && !was[11]) this.onTalk(); // click a stick
      if (!this.playing) {
        now.dir = ['up', 'down', 'left', 'right'].find((d, i) => now[12 + i])
          || (Math.abs(y) > 0.5 && (y > 0 ? 'up' : 'down')) || (Math.abs(x) > 0.5 && (x > 0 ? 'right' : 'left'));
        if (now.dir && now.dir !== was.dir) this.onMenu(now.dir);
        [[0, 'go'], [1, 'back'], [4, 'prev'], [5, 'next']].forEach(([i, act]) => now[i] && !was[i] && this.onMenu(act));
      }
      this.padMenu = now;
      if (active) this.use('pad');
    }
    x += (on.has('right') ? 1 : 0) - (on.has('left') ? 1 : 0) + this.stick.x;
    y += (on.has('up') ? 1 : 0) - (on.has('down') ? 1 : 0) + this.stick.y;
    this.state.x = Math.max(-1, Math.min(1, x));
    this.state.y = Math.max(-1, Math.min(1, y));
    this.state.spin = (on.has('spinR') ? 1 : 0) - (on.has('spinL') ? 1 : 0);
    this.edges = {};
    BUTTONS.forEach((b) => {
      const down = this.playing && on.has(b);
      if (down && !this.held[b]) this.edges[`${b}Down`] = true;
      if (!down && this.held[b]) this.edges[`${b}Up`] = true;
      this.held[b] = down;
      this.state[b] = down;
    });
  }
}
