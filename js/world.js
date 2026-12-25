// Collision world: a height field made of simple solids, plus grindable rails.
// Nothing here touches the renderer, so the physics can be tested headless.

const CELL = 4;
const LAP = 0.002; // how far a deck reaches over its ramp, to leave no slit between them
const cellKey = (cx, cz) => cx * 1000 + cz;

export const WALL = 0.6; // thickness of building walls
export const LIP_ANGLE = (80 * Math.PI) / 180;

export class World {
  constructor(id, bounds) {
    this.id = id;
    this.bounds = bounds;
    this.solids = [];
    this.rails = [];
    this.gaps = [];
    this.props = [];
    this.walls = [];
    this.rooms = [];
    this.grid = new Map();
    this.grade = 0; // street level
    this.turf = 7.5; // cruising speed on grass
    this.isGrass = () => false;
    this.isWater = () => false;
  }

  // A space with a roof over it. `ceil` is the height of the ceiling, or of the
  // crown if it is a vault, in which case `arch` says which way the vault runs
  // and the height it springs from.
  room(id, x0, z0, x1, z1, ceil, opts = {}) {
    this.rooms.push({
      id, x0, z0, x1, z1, ceil, ...opts,
    });
  }

  roomAt(x, z) {
    return this.rooms.find((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) || null;
  }

  // How high the roof of a room is at a point: under a vault, lower at the sides.
  static roofAt(room, x, z) {
    if (!room.arch) return room.ceil;
    const { axis, spring } = room.arch;
    const [at, a, b] = axis === 'x' ? [z, room.z0, room.z1] : [x, room.x0, room.x1];
    const out = Math.min(1, Math.abs(2 * at - a - b) / (b - a));
    return spring + (room.ceil - spring) * Math.sqrt(1 - out * out);
  }

  // A full-height wall along x or z. Doors are [centre, width, height] and
  // windows [centre, width, sill, head]; both only matter to the drawing, apart
  // from the gap a door leaves. `skins` dresses the low and the high side.
  wall(axis, at, from, to, {
    top = 12, base = 0, doors = [], windows = [], skins = [], cap = false,
  } = {}) {
    const half = WALL / 2;
    this.walls.push({
      axis, at, from, to, top, base, doors, windows, skins, cap,
    });
    const piece = (a, b) => {
      if (b - a < 0.01) return;
      const mid = (a + b) / 2;
      if (axis === 'x') this.box(mid, at, b - a, WALL, top, { look: 'wall' });
      else this.box(at, mid, WALL, b - a, top, { look: 'wall' });
    };
    let start = from;
    [...doors].sort((p, q) => p[0] - q[0]).forEach(([c, width, height]) => {
      piece(start, c - width / 2);
      start = c + width / 2;
      // Under the lintel, so nobody flies through the wall above a doorway.
      const box = axis === 'x' ? [start - width, at - half, start, at + half] : [at - half, start - width, at + half, start];
      this.rooms.unshift({
        id: 'door', x0: box[0], z0: box[1], x1: box[2], z1: box[3], ceil: base + height + 0.5,
      });
    });
    piece(start, to);
  }

  addSolid(spec) {
    const solid = {
      yaw: 0, base: 0, mat: 'concrete', ...spec,
    };
    solid.sin = Math.sin(solid.yaw);
    solid.cos = Math.cos(solid.yaw);
    solid.id = this.solids.length;
    this.solids.push(solid);

    const ex = Math.abs(solid.cos) * solid.w * 0.5 + Math.abs(solid.sin) * solid.d * 0.5;
    const ez = Math.abs(solid.sin) * solid.w * 0.5 + Math.abs(solid.cos) * solid.d * 0.5;
    const x1 = Math.floor((solid.x + ex) / CELL);
    const z1 = Math.floor((solid.z + ez) / CELL);
    for (let cx = Math.floor((solid.x - ex) / CELL); cx <= x1; cx += 1) {
      for (let cz = Math.floor((solid.z - ez) / CELL); cz <= z1; cz += 1) {
        const key = cellKey(cx, cz);
        if (!this.grid.has(key)) this.grid.set(key, []);
        this.grid.get(key).push(solid);
      }
    }
    return solid;
  }

  box(x, z, w, d, top, opts = {}) {
    return this.addSolid({
      type: 'box', x, z, w, d, top, ...opts,
    });
  }

  ramp(x, z, w, d, base, top, yaw, opts = {}) {
    return this.addSolid({
      type: 'ramp', x, z, w, d, base, top, yaw, ...opts,
    });
  }

  pyramid(x, z, w, d, top, run, opts = {}) {
    return this.addSolid({
      type: 'pyramid', x, z, w, d, top, run, ...opts,
    });
  }

  // Quarter pipe with a deck behind it and grindable coping on the lip.
  // (x, z) is the middle of the transition.
  quarter(x, z, w, r, yaw, {
    base = 0, deck = 1.6, mat = 'wood', name = 'Coping',
  } = {}) {
    const d = r * Math.sin(LIP_ANGLE);
    const top = base + r * (1 - Math.cos(LIP_ANGLE));
    const solid = this.addSolid({
      type: 'quarter', x, z, w, d, r, base, top, yaw, mat,
    });
    const { sin, cos } = solid;
    const off = (d + deck - LAP) / 2;
    this.box(x + sin * off, z + cos * off, w, deck + LAP, top, { yaw, mat, deck: true });
    const lx = x + sin * (d / 2);
    const lz = z + cos * (d / 2);
    const hw = w / 2 - 0.2;
    this.rail(
      [lx - cos * hw, top + 0.03, lz + sin * hw],
      [lx + cos * hw, top + 0.03, lz - sin * hw],
      'coping',
      name,
    );
    return solid;
  }

  // A long ramp to a platform, a gap, and a higher platform that only a jump
  // will reach. Starts at (x, z) and runs along `yaw`, one of the four headings.
  climb(id, x, z, yaw, w, {
    base = 0, rise = 3, run = 11, first = 5, gap = 5.4, second = 5.6, step = 0.6, look = 'scaffold', pipe = null,
  } = {}) {
    const sin = Math.round(Math.sin(yaw));
    const cos = Math.round(Math.cos(yaw));
    const at = (d) => [x + sin * d, z + cos * d];
    const y = base + rise;
    this.ramp(...at(run / 2), w, run, base, y, yaw, { mat: 'wood', look: `${look}Ramp` });
    const near = run + first;
    const far = near + gap;
    this.box(...at(run + first / 2), w, first, y, { yaw, look, base });
    this.box(...at(far + second / 2), w, second, y + step, { yaw, look, base });
    const area = (d0, d1) => {
      const [[ax, az], [bx, bz]] = [at(d0), at(d1)];
      const side = w / 2 + 0.6;
      return [Math.min(ax, bx) - Math.abs(cos) * side, Math.max(ax, bx) + Math.abs(cos) * side,
        Math.min(az, bz) - Math.abs(sin) * side, Math.max(az, bz) + Math.abs(sin) * side];
    };
    this.gaps.push({
      id: 'climb', name: id, points: 900, from: area(run - 1, near + 0.5), minY: y - 0.5, to: area(far, far + second), maxY: y + step + 0.1,
    });
    if (pipe) {
      const [[ax, az], [bx, bz]] = [at(near - 1.6), at(far + 1.2)];
      this.rail([ax, y + 0.5, az], [bx, y + step + 0.35, bz], 'rail', pipe);
    }
  }

  rail(a, b, kind = 'rail', name = '') {
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const len = Math.hypot(dx, dy, dz);
    this.rails.push({
      a, b, kind, name, len, dir: [dx / len, dy / len, dz / len],
    });
  }

  // Low wall, bench or planter: a box you can ride on, with grindable edges.
  ledge(x, z, w, d, top, opts = {}) {
    const solid = this.box(x, z, w, d, top, opts);
    const { sin, cos } = solid;
    const kind = opts.railKind || 'ledge';
    const line = (lx0, lz0, lx1, lz1) => this.rail(
      [x + lx0 * cos + lz0 * sin, top, z - lx0 * sin + lz0 * cos],
      [x + lx1 * cos + lz1 * sin, top, z - lx1 * sin + lz1 * cos],
      kind,
      opts.name,
    );
    const hw = w / 2;
    const hd = d / 2;
    if (d < 1) line(-hw, 0, hw, 0);
    else if (w < 1) line(0, -hd, 0, hd);
    else {
      const e = 0.08;
      line(-hw, hd - e, hw, hd - e);
      line(-hw, -hd + e, hw, -hd + e);
      line(hw - e, -hd, hw - e, hd);
      line(-hw + e, -hd, -hw + e, hd);
    }
    return solid;
  }

  // Height, normal and solid under a point. Writes to and returns `out`.
  sample(x, z, out) {
    out.h = 0;
    out.nx = 0;
    out.ny = 1;
    out.nz = 0;
    out.solid = null;
    const list = this.grid.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return out;
    for (let i = 0; i < list.length; i += 1) {
      const s = list[i];
      const dx = x - s.x;
      const dz = z - s.z;
      const lx = dx * s.cos - dz * s.sin;
      const lz = dx * s.sin + dz * s.cos;
      if (Math.abs(lx) <= s.w / 2 && Math.abs(lz) <= s.d / 2) {
        let h = s.top;
        let sx = 0; // slope along local x
        let sz = 0; // slope along local z
        if (s.type === 'ramp') {
          sz = (s.top - s.base) / s.d;
          h = s.base + sz * (lz + s.d / 2);
        } else if (s.type === 'quarter') {
          const t = lz + s.d / 2;
          const root = Math.sqrt(s.r * s.r - t * t);
          h = s.base + s.r - root;
          sz = t / root;
        } else if (s.type === 'pyramid') {
          const ix = (s.w / 2 - Math.abs(lx)) / s.run;
          const iz = (s.d / 2 - Math.abs(lz)) / s.run;
          const k = Math.min(ix, iz);
          if (k < 1) {
            h = s.base + (s.top - s.base) * k;
            const slope = (s.top - s.base) / s.run;
            if (ix < iz) sx = -Math.sign(lx) * slope;
            else sz = -Math.sign(lz) * slope;
          }
        }
        if (h > out.h || (out.solid === null && h >= out.h)) {
          const inv = 1 / Math.sqrt(1 + sx * sx + sz * sz);
          out.h = h;
          out.nx = (-sx * s.cos - sz * s.sin) * inv;
          out.ny = inv;
          out.nz = (sx * s.sin - sz * s.cos) * inv;
          out.solid = s;
        }
      }
    }
    return out;
  }

  // Outward horizontal normal of the side of `s` nearest to (x, z).
  static sideNormal(s, x, z) {
    const dx = x - s.x;
    const dz = z - s.z;
    const lx = dx * s.cos - dz * s.sin;
    const lz = dx * s.sin + dz * s.cos;
    if (Math.abs(lx) - s.w / 2 > Math.abs(lz) - s.d / 2) {
      const k = Math.sign(lx) || 1;
      return [k * s.cos, -k * s.sin];
    }
    const k = Math.sign(lz) || 1;
    return [k * s.sin, k * s.cos];
  }
}

// Headings: ramps and quarter pipes rise towards these.
export const N = Math.PI; // -z
export const S = 0;
export const E = Math.PI / 2;
export const W = -Math.PI / 2;
