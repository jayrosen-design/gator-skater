// Every poster, plaque and painted board of a level on one sheet of paper, so
// that fifty of them cost one draw call.
import { CanvasTexture, MeshLambertMaterial, SRGBColorSpace } from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';

const GAP = 6; // pixels of bare sheet round each picture

export const SERIF = 'Georgia, serif';
export const BLOCK = "'Arial Black', Impact, sans-serif";
export const HAND = "'Permanent Marker', 'Marker Felt', Impact, sans-serif";

// Centred lines on a board: each is [words, y, height] in fractions of the
// board, then ink and font if they differ. Long lines are squeezed to fit.
export const lines = (ground, list, { ink = '#efe6d0', font = SERIF, edge = null } = {}) => (g, w, h) => {
  g.fillStyle = ground;
  if (ground) g.fillRect(0, 0, w, h);
  if (edge) {
    g.strokeStyle = edge;
    g.lineWidth = h * 0.03;
    g.strokeRect(h * 0.05, h * 0.05, w - h * 0.1, h * 0.9);
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  list.forEach(([words, y, size, color = ink, face = font]) => {
    g.font = `700 ${h * size}px ${face}`;
    g.fillStyle = color;
    g.fillText(words, w / 2, h * y, w * 0.9);
  });
};

export class Sheet {
  constructor(m, size) {
    this.m = m;
    this.size = size;
    this.batch = new Batch();
    this.canvas = document.createElement('canvas');
    this.canvas.width = size;
    this.canvas.height = size;
    this.g = this.canvas.getContext('2d');
    this.x = 0;
    this.y = 0;
    this.row = 0;
  }

  // Draws a picture `w` by `h` metres in the next free spot, and says where it is.
  // `paint(g, w, h)` gets the size in pixels.
  print(paint, w, h, dense) {
    const { g, size } = this;
    const pw = Math.round((w * dense * size) / 2048);
    const ph = Math.round((h * dense * size) / 2048);
    if (this.x + pw + GAP > size) {
      this.x = 0;
      this.y += this.row;
      this.row = 0;
    }
    this.row = Math.max(this.row, ph + GAP);
    if (this.y + ph > size) throw new Error('The sheet is full');
    g.save();
    g.translate(this.x, this.y);
    g.beginPath();
    g.rect(0, 0, pw, ph);
    g.clip();
    paint(g, pw, ph);
    g.restore();
    const spot = [this.x / size, 1 - (this.y + ph) / size, (this.x + pw) / size, 1 - this.y / size];
    this.x += pw + GAP;
    return spot;
  }

  // Hangs a picture centred on (x, y, z) of wherever `place` last stood, `w` by
  // `h` metres, or lays it `flat`. Returns it, to be hung again somewhere else.
  hang(picture, x, y, z, w, h, { dense = 120, flat = false } = {}) {
    const { batch } = this;
    const spot = Array.isArray(picture) ? picture : this.print(picture, w, h, dense);
    const [u0, v0, u1, v1] = spot;
    const {
      ox, oy, oz, sin, cos,
    } = this.m.brick;
    Object.assign(batch, {
      ox, oy, oz, sin, cos,
    });
    const at = flat ? (i, j) => [x + (i * w) / 2, y, z - (j * h) / 2] : (i, j) => [x + (i * w) / 2, y + (j * h) / 2, z];
    batch.poly([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)], 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    return spot;
  }

  mesh() {
    const map = new CanvasTexture(this.canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return { map, mesh: this.batch.mesh(new MeshLambertMaterial({ map, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 })) };
  }
}
