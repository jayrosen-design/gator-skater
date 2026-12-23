"""Paints the two scuff textures and torn edges the interface uses, and writes
them into css/textures.css as data URIs. Run: python3 tools/make-textures.py"""
import base64
import io
import math
import pathlib
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

rng = np.random.default_rng(7)
random.seed(7)
SIZE = 384


def field(cells, octaves):
    """Tileable noise in 0..1."""
    total = np.zeros((SIZE, SIZE))
    for o in range(octaves):
        n = cells * 2 ** o
        grid = rng.random((n, n))
        big = Image.fromarray((np.tile(grid, (3, 3)) * 255).astype('uint8')).resize((SIZE * 3, SIZE * 3), Image.BICUBIC)
        total += np.asarray(big)[SIZE:2 * SIZE, SIZE:2 * SIZE] / 255 / 2 ** o
    return (total - total.min()) / (total.max() - total.min())


def scratches(count, longest):
    """Fine lines that wrap round the tile, mostly running one way."""
    img = Image.new('L', (SIZE * 3, SIZE * 3), 0)
    d = ImageDraw.Draw(img)
    for _ in range(count):
        x, y = random.random() * SIZE, random.random() * SIZE
        a = random.gauss(0.35, 0.35)
        ln = random.uniform(8, longest)
        bend = random.uniform(-0.25, 0.25)
        for ox in range(3):
            for oy in range(3):
                pts = [(x + ox * SIZE + math.cos(a + bend * t) * ln * t, y + oy * SIZE + math.sin(a + bend * t) * ln * t) for t in (0, .33, .66, 1)]
                d.line(pts, fill=random.randint(110, 255), width=1)
    return np.asarray(img.filter(ImageFilter.GaussianBlur(0.4)))[SIZE:2 * SIZE, SIZE:2 * SIZE] / 255


def uri(img):
    out = io.BytesIO()
    img.save(out, 'PNG', optimize=True)
    return 'url("data:image/png;base64,' + base64.b64encode(out.getvalue()).decode() + '")'


patches, grain = field(4, 4), field(96, 1)

# Ink that did not take: opaque with holes, thickest where the noise runs low.
holes = np.clip((0.36 - patches) * 5, 0, 1) * (grain > 0.42) + (grain > 0.93) * 0.9 + scratches(70, 90)
worn = np.zeros((SIZE, SIZE, 4), 'uint8')
worn[..., 3] = np.round((1 - np.clip(holes, 0, 1)) * 5) * 51
worn = Image.fromarray(worn).quantize(8)

# Grime to lay over any flat colour: dark specks and smears, pale scratches.
dark = np.clip((patches - 0.52) * 1.5, 0, 0.5) * (0.35 + grain) + (grain > 0.95) * 0.35
pale = scratches(120, 120) * 0.5 + (grain < 0.05) * 0.3
grit = np.zeros((SIZE, SIZE, 4), 'uint8')
grit[..., :3] = np.where((pale > dark)[..., None], (240, 228, 204), (24, 20, 18))
grit[..., 3] = np.round(np.clip(np.maximum(dark, pale), 0, 1) * 12) / 12 * 150
grit = Image.fromarray(grit).quantize(24)


def torn(depth, step):
    """A ragged outline as a clip-path, `depth` pixels deep, that fits any box."""
    ticks = [min(100, i * step + random.uniform(-step / 3, step / 3)) for i in range(1, round(100 / step))]
    r = lambda: round(random.uniform(0, depth), 1)
    top = [f'{t:.1f}% {r()}px' for t in ticks]
    bottom = [f'{t:.1f}% calc(100% - {r()}px)' for t in reversed(ticks)]
    side = [random.uniform(15, 85) for _ in range(2)]
    return f'polygon(0 {r()}px, {", ".join(top)}, 100% {r()}px, calc(100% - {r()}px) {side[0]:.0f}%, 100% calc(100% - {r()}px), {", ".join(bottom)}, 0 calc(100% - {r()}px), {r()}px {side[1]:.0f}%)'


def tape():
    """Tape torn off a roll: straight sides, toothed ends."""
    n = 5
    right = [f'calc(100% - {4 if i % 2 else 0}px) {i * 100 / (2 * n):.0f}%' for i in range(2 * n + 1)]
    left = [f'{4 if i % 2 else 0}px {i * 100 / (2 * n):.0f}%' for i in range(2 * n, -1, -1)]
    return f'polygon({", ".join(right + left)})'


css = f"""/* Written by tools/make-textures.py. */
:root {{
  --worn: {uri(worn)};
  --grit: {uri(grit)};
  --torn: {torn(5, 4.5)};
  --torn-deep: {torn(11, 2.6)};
  --tape-cut: {tape()};
}}
"""
pathlib.Path(__file__).parent.parent.joinpath('css/textures.css').write_text(css)
print(len(css))
