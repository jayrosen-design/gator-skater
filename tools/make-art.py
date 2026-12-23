"""Turns raw renders of the game into its menu art.

    python3 tools/make-art.py RENDERS

RENDERS holds k-LEVEL.png scenes and NAME.cut.png cut-outs. Writes img/.
"""
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageFilter

SOURCE = Path(sys.argv[1])
OUT = Path(__file__).resolve().parent.parent / 'img'
BONE = (232, 221, 196)


def sticker(path, size, edge):
    """A die-cut sticker: the cut-out, trimmed, with a paper edge round it."""
    art = Image.open(path).convert('RGBA')
    art = art.crop(art.getchannel('A').point(lambda a: 255 * (a > 20)).getbbox())
    art.thumbnail((size - 2 * edge - 4,) * 2, Image.LANCZOS)
    sheet = Image.new('RGBA', (art.width + 2 * edge + 4, art.height + 2 * edge + 4))
    sheet.paste(art, (edge + 2, edge + 2))
    alpha = sheet.getchannel('A')
    # Grow the outline, then round it off so thin legs and claws read as one shape.
    grown = alpha.filter(ImageFilter.GaussianBlur(edge * 0.55)).point(lambda a: min(255, max(0, (a - 14) * 9)))
    paper = Image.new('RGBA', sheet.size, BONE + (0,))
    paper.putalpha(ImageChops.lighter(grown, alpha))
    return Image.alpha_composite(paper, sheet)


OUT.mkdir(exist_ok=True)
for path in sorted(SOURCE.glob('k-*.png')):
    scene = Image.open(path).convert('RGB')
    name = path.stem[2:]
    scene.resize((1600, 900), Image.LANCZOS).save(OUT / f'{name}.webp', quality=74, method=6)
    scene.resize((400, 225), Image.LANCZOS).save(OUT / f'{name}-small.webp', quality=74, method=6)
for path in sorted(SOURCE.glob('*.cut.png')):
    name = path.name[:-8]
    sticker(path, 1100 if name == 'hero' else 640, 13 if name == 'hero' else 9).save(OUT / f'{name}.webp', quality=80, method=6)
for path in sorted(OUT.iterdir()):
    print(path.name, path.stat().st_size // 1024, 'KB')
