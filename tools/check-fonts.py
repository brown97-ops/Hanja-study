"""Validate bundled font files and built-in deck glyph coverage; no network."""
import json
from pathlib import Path
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parent.parent
glyphs = {c['hanja'] for p in (root/'decks').glob('*.json') for c in json.loads(p.read_text())['characters']}
for key in ['sans', 'serif', 'kai', 'song']:
    cmap = {}
    for path in (root/'fonts').glob(f'{key}*.woff'):
        font = TTFont(path)
        cmap.update(font.getBestCmap())
    missing = ''.join(sorted(c for c in glyphs if ord(c) not in cmap))
    print(f'{key}: {len(cmap)} codepoints; missing built-in glyphs: {missing or "none"}')
    if missing:
        raise SystemExit(1)
