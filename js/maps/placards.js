// Every painted board of a level on one sheet, so that a park full of signs
// costs a single draw call.
import {
  CanvasTexture, Mesh, MeshLambertMaterial, SRGBColorSpace,
} from '../../vendor/three.module.min.js';
import { Batch } from '../batch.js';

const SHEET = 1024;
export const HAND = "'Permanent Marker', 'Marker Felt', Impact, sans-serif";
export const SERIF = 'Georgia, serif';
export const PLAIN = "'Arial Narrow', Arial, sans-serif";

// Centred lines of type on a plate. Each is [words, height and middle as parts
// of the board, ink, font].
export const words = (paper, lines) => (g, w, h) => {
  g.fillStyle = paper;
  g.fillRect(0, 0, w, h);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  lines.forEach(([text, size, y, ink, font = SERIF]) => {
    g.fillStyle = ink;
    g.font = `700 ${size * h}px ${font}`;
    g.fillText(text, w / 2, y * h, w * 0.92);
  });
};

// Each board is { at: [x, y, z, yaw], size: [width, height], draw, lean, flat,
// fine }: the middle of its foot, facing `yaw`, leaning back by `lean` metres at
// the top. A `flat` one lies on the ground, its foot towards the reader. Something
// big that is only seen from afar makes do with a lower `fine`.
export function placards(kit, list) {
  const canvas = document.createElement('canvas');
  canvas.width = SHEET;
  canvas.height = SHEET;
  const g = canvas.getContext('2d');
  const area = list.reduce((sum, { size: [w, h], fine = 1 }) => sum + w * h * fine * fine, 0);
  const scale = Math.min(200, Math.sqrt((SHEET * SHEET * 0.62) / area));
  const boards = new Batch();
  let [x, y, row] = [0, 0, 0];
  [...list].sort((a, b) => b.size[1] * (b.fine || 1) - a.size[1] * (a.fine || 1)).forEach(({
    at, size, draw, flat, fine = 1, lean = flat ? size[1] : 0,
  }) => {
    const [w, h] = size.map((v) => Math.floor(Math.min(v * scale * fine, SHEET - 4)));
    if (x + w > SHEET) {
      x = 0;
      y += row + 4;
      row = 0;
    }
    g.save();
    g.translate(x, y);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    draw(g, w, h);
    g.restore();
    const [u0, u1, v0, v1] = [(x + 1) / SHEET, (x + w - 1) / SHEET, 1 - (y + h - 1) / SHEET, 1 - (y + 1) / SHEET];
    const hw = size[0] / 2;
    const top = flat ? 0 : size[1];
    boards.at(...at).poly([[-hw, 0, 0], [hw, 0, 0], [hw, top, -lean], [-hw, top, -lean]], 1, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
    x += w + 4;
    row = Math.max(row, h);
  });
  const map = kit.own(new CanvasTexture(canvas));
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  return kit.add(new Mesh(boards.geometry(), new MeshLambertMaterial({ map, alphaTest: 0.5 })), { shadow: false });
}
