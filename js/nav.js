// Where people can walk: a one-metre grid over the map, and routes across it.
const FEET = 0.3; // clearance needed round a pair of feet
const PLAN = 0.4; // routes allow a little more, so corners never snag
const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NEXT = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.41], [1, -1, 1.41], [-1, 1, 1.41], [-1, -1, 1.41]];

export class Nav {
  constructor(world) {
    const b = world.bounds;
    this.world = world;
    this.hit = {};
    this.x0 = Math.ceil(b.x0);
    this.z0 = Math.ceil(b.z0);
    this.w = Math.floor(b.x1) - this.x0 + 1;
    this.d = Math.floor(b.z1) - this.z0 + 1;
    const n = this.w * this.d;
    this.h = new Float32Array(n);
    this.toll = new Float32Array(n);
    for (let i = 0; i < n; i += 1) {
      const [x, z] = this.centre(i);
      this.h[i] = this.footing(x, z, PLAN);
      this.toll[i] = (world.isGrass(x, z) ? 1.7 : 1) * (this.hit.ny < 0.97 && this.hit.look !== 'stairs' ? 3 : 1);
    }
    // Nobody walks through a handrail.
    world.rails.forEach((r) => {
      for (let s = 0; s <= r.len; s += 0.5) {
        const [x, y, z] = r.a.map((v, k) => v + r.dir[k] * s);
        const i = this.cell(x, z);
        if (i >= 0 && y - this.h[i] < 1.4) this.h[i] = NaN;
      }
    });
    this.link();
    this.label();
    this.from = new Int32Array(n);
    this.cost = new Float32Array(n);
  }

  centre(i) {
    return [this.x0 + (i % this.w), this.z0 + Math.floor(i / this.w)];
  }

  cell(x, z) {
    const i = Math.round(x) - this.x0;
    const j = Math.round(z) - this.z0;
    return i < 0 || j < 0 || i >= this.w || j >= this.d ? -1 : j * this.w + i;
  }

  // Height of the ground at a point somebody could stand on, or NaN.
  footing(x, z, reach = FEET) {
    const { world, hit } = this;
    const b = world.bounds;
    if (x < b.x0 + 0.6 || x > b.x1 - 0.6 || z < b.z0 + 0.6 || z > b.z1 - 0.6) return NaN;
    world.sample(x, z, hit);
    const { h, ny, solid } = hit;
    hit.look = solid ? solid.look : null;
    if (ny < 0.82 || (solid && solid.type === 'quarter') || (!solid && world.isWater(x, z))) return NaN;
    const room = world.roomAt(x, z);
    if (room && room.ceil - h < 1.9 && room.ceil > h) return NaN;
    if (SIDES.some(([i, j]) => Math.abs(world.sample(x + i * reach, z + j * reach, hit).h - h) > 0.3)) return NaN;
    hit.ny = ny;
    return h;
  }

  // Finds the largest stretch of connected ground; everyone lives on that.
  label() {
    const n = this.h.length;
    this.area = new Int32Array(n).fill(-1);
    let best = 0;
    this.main = -1;
    for (let start = 0; start < n; start += 1) {
      if (this.area[start] < 0 && !Number.isNaN(this.h[start])) {
        const list = [start];
        this.area[start] = start;
        for (let k = 0; k < list.length; k += 1) {
          this.around(list[k], (j) => {
            if (this.area[j] >= 0) return;
            this.area[j] = start;
            list.push(j);
          });
        }
        if (list.length > best) {
          best = list.length;
          this.main = start;
        }
      }
    }
  }

  // Which of the eight neighbours of each cell can be stepped to, one bit each.
  link() {
    this.links = new Uint8Array(this.h.length);
    for (let i = 0; i < this.h.length; i += 1) {
      const x = i % this.w;
      const z = Math.floor(i / this.w);
      const open = (k) => Math.abs(this.h[k] - this.h[i]) < 0.62; // false for NaN
      NEXT.forEach(([dx, dz], n) => {
        const nx = x + dx;
        const nz = z + dz;
        if (nx < 0 || nz < 0 || nx >= this.w || nz >= this.d || !open(nz * this.w + nx)) return;
        if (dx && dz && !(open(z * this.w + nx) && open(nz * this.w + x))) return;
        this.links[i] += 2 ** n;
      });
    }
  }

  around(i, visit) {
    for (let n = 0; n < 8; n += 1) {
      const [dx, dz, len] = NEXT[n];
      if (Math.floor(this.links[i] / 2 ** n) % 2) visit(i + dz * this.w + dx, len);
    }
  }

  // The nearest point of the main ground, as [x, z].
  near(x, z, reach = 7) {
    let best = null;
    let bestD = reach;
    for (let dz = -reach; dz <= reach; dz += 1) {
      for (let dx = -reach; dx <= reach; dx += 1) {
        const i = this.cell(x + dx, z + dz);
        if (i >= 0 && this.area[i] === this.main && !Number.isNaN(this.h[i])) {
          const [cx, cz] = this.centre(i);
          const d = Math.hypot(cx - x, cz - z);
          if (d < bestD) {
            bestD = d;
            best = [cx, cz];
          }
        }
      }
    }
    return best;
  }

  // Whether somebody can walk straight from one point to the other.
  clear(ax, az, bx, bz) {
    const len = Math.hypot(bx - ax, bz - az);
    let last = this.world.sample(ax, az, this.hit).h;
    for (let s = 0.25; s <= len; s += 0.25) {
      const x = ax + ((bx - ax) * s) / len;
      const z = az + ((bz - az) * s) / len;
      const h = Number.isNaN(this.h[this.cell(x, z)]) ? NaN : this.footing(x, z, PLAN);
      if (!(Math.abs(h - last) < 0.45)) return false;
      last = h;
    }
    return true;
  }

  // A* across the grid, then cut the corners. Returns points to walk to.
  path(ax, az, bx, bz) {
    const a = this.near(ax, az);
    const b = this.near(bx, bz);
    if (!a || !b) return null;
    const start = this.cell(...a);
    const end = this.cell(...b);
    const { from, cost } = this;
    cost.fill(Infinity);
    cost[start] = 0;
    from[start] = -1;
    const heap = [[0, start]];
    const push = (item) => {
      let i = heap.push(item) - 1;
      while (i > 0) {
        const up = (i - 1) >> 1; // eslint-disable-line no-bitwise
        if (heap[up][0] <= item[0]) break;
        heap[i] = heap[up];
        i = up;
      }
      heap[i] = item;
    };
    const pop = () => {
      const top = heap[0];
      const item = heap.pop();
      if (heap.length) {
        let i = 0;
        for (;;) {
          let k = i * 2 + 1;
          if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k += 1;
          if (k >= heap.length || heap[k][0] >= item[0]) break;
          heap[i] = heap[k];
          i = k;
        }
        heap[i] = item;
      }
      return top;
    };
    const guess = (i) => {
      const [x, z] = this.centre(i);
      return Math.hypot(x - b[0], z - b[1]) * 1.6; // eager: good routes fast, not perfect ones
    };
    while (heap.length) {
      const [f, i] = pop();
      if (i === end) break;
      if (f <= cost[i] + guess(i) + 1e-3) {
        this.around(i, (j, len) => {
          const c = cost[i] + len * this.toll[j];
          if (c >= cost[j]) return;
          cost[j] = c;
          from[j] = i;
          push([c + guess(j), j]);
        });
      }
    }
    if (cost[end] === Infinity) return null;
    const cells = [];
    for (let i = end; i >= 0; i = from[i]) cells.push(this.centre(i));
    cells.reverse();
    const route = [cells[0]];
    for (let i = 0; i < cells.length - 1;) {
      let j = i + 1;
      // Long strides first: most routes are mostly straight.
      [16, 8, 4, 2, 1].forEach((stride) => {
        const k = Math.min(cells.length - 1, j + stride);
        if (k > j && this.clear(...cells[i], ...cells[k])) j = k;
      });
      route.push(cells[j]);
      i = j;
    }
    return route;
  }
}
