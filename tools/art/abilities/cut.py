"""Cut the painted sheets into the small icons of the class documents.

python tools/art/abilities/cut.py

shared/kits/pictures.mjs names every square of every sheet in
client/assets/icons. The documents get a small copy of what they show.
"""
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[3]
DOCS = ROOT / 'docs' / 'classes'
SIZE = 128


def paintings():
    """Yield sheet, square and name in reading order."""
    source = (ROOT / 'shared/kits/pictures.mjs').read_text('utf8').split('export const paintings={')[1]
    for sheet, names in re.findall(r"^ (\w+):'([^']+)'", source, re.M):
        names = names.split()
        if len(names) != 20:
            raise SystemExit(f'{sheet}: twenty squares expected, {len(names)} named')
        yield from ((sheet, i, name) for i, name in enumerate(names) if name != '-')


def main():
    shown = set()
    for page in DOCS.glob('*.md'):
        shown |= set(re.findall(r'(?<!assets/)icons/(\w+)\.png', page.read_text('utf8')))
    folder = DOCS / 'icons'
    folder.mkdir(exist_ok=True)
    opened = {}
    for sheet, i, name in paintings():
        if name not in shown:
            continue
        shown.discard(name)
        if sheet not in opened:
            opened[sheet] = Image.open(ROOT / f'client/assets/icons/{sheet}.png').convert('RGB')
        picture = opened[sheet]
        side = picture.width // 5
        x, y = i % 5 * side, i // 5 * side
        picture.crop((x, y, x + side, y + side)).resize((SIZE, SIZE), Image.LANCZOS).save(folder / f'{name}.png', optimize=True)
    if shown:
        raise SystemExit('No painting for ' + ', '.join(sorted(shown)))
    print(len(list(folder.glob('*.png'))), 'icons')


if __name__ == '__main__':
    main()
