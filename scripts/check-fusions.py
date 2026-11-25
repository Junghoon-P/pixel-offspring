from pathlib import Path
from PIL import Image
import hashlib
import json
import re
import sys

root = Path(__file__).resolve().parents[1]
catalog = (root / 'src/domain/catalog.ts').read_text().split('export const COMIC_NAMES')[0]
bodies = sorted(re.findall(r'^  (\w+):', catalog, re.M))
assert len(bodies) == 20
pairs = {'-'.join(sorted((a, b))) for i, a in enumerate(bodies) for b in bodies[i:]}
expected = pairs
files = {path.stem: path for path in (root / 'public/creatures/v5/fusions').glob('*.png')}
missing = sorted(expected - files.keys())
assert not missing, f'{len(missing)} missing fusion portraits: {missing}'
assert files.keys() == expected, 'Unexpected fusion files'
sizes = {}
hashes = set()
for key, path in sorted(files.items()):
    image = Image.open(path)
    assert image.mode == 'RGBA', key
    assert image.getchannel('A').getextrema() == (0, 255), key
    assert image.getpixel((0, 0))[3] <= 1 and image.getbbox(), key
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest not in hashes, f'Duplicate portrait: {key}'
    hashes.add(digest)
    sizes[key] = list(image.size)
manifest = root / 'src/domain/memeFusionSizes.json'
legacy_sizes = {path.stem: list(Image.open(path).size) for path in
                sorted((root / 'public/creatures/v4/fusions').glob('*.png'))}
legacy_manifest = root / 'src/domain/fusionSizes.json'
if '--write-sizes' in sys.argv:
    manifest.write_text(json.dumps(sizes, separators=(',', ':')) + '\n')
    legacy_manifest.write_text(json.dumps(legacy_sizes, separators=(',', ':')) + '\n')
else:
    assert json.loads(manifest.read_text()) == sizes, 'Fusion source dimensions differ'
    assert json.loads(legacy_manifest.read_text()) == legacy_sizes, 'Legacy fallback metadata differs'
assert len(files) == 210
print(f'{len(files)} unique v5 portraits; alpha and source dimensions passed. {len(legacy_sizes)} existing v4 portraits preserved; other legacy fusions use v5.')

pilot = root / 'public/creatures/evolution'
for name in ('cafe.webp', 'alibi.webp'):
    path = pilot / name
    with Image.open(path) as art:
        assert art.size == (640, 640) and art.mode == 'RGBA', name
        low, high = art.getchannel('A').getextrema()
        assert low == 0 and high >= 250, name
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest not in hashes, f'Duplicate evolution artwork: {name}'
    hashes.add(digest)
with Image.open(pilot / 'evolution-invite.png') as card:
    assert card.size == (1200, 630) and card.format == 'PNG'
with (pilot / 'evolution-story.mp4').open('rb') as video:
    assert video.read(12)[4:8] == b'ftyp'
mouse = pilot / 'mouse'
for name in ('cat', 'potato', 'frog', 'ghost', 'escape', 'cafe', 'alibi'):
    path = mouse / f'{name}.webp'
    with Image.open(path) as art:
        assert art.format == 'WEBP' and art.size == (640, 640), name
        extrema = art.convert('L').getextrema()
        assert extrema[0] < 40 and extrema[1] > 245, f'Missing doodle ink or paper: {name}'
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest not in hashes, f'Duplicate evolution artwork: {name}'
    hashes.add(digest)
with Image.open(mouse / 'evolution-invite.png') as card:
    assert card.size == (1200, 630) and card.format == 'PNG'
with (mouse / 'evolution-story.mp4').open('rb') as video:
    assert video.read(12)[4:8] == b'ftyp'
print('7 mouse-drawn portraits, chat preview and story video passed; previous pilot assets preserved.')

office = pilot / 'office'
office_animals = {'snail', 'meerkat', 'turtle', 'octopus', 'hamster'}
office_catalog = json.loads((root / 'src/domain/officeCopy.json').read_text())
office_recipes = set(office_catalog) - office_animals
assert len(office_recipes) == len(office_animals) * (len(office_animals) - 1) // 2
for name in office_catalog:
    path = office / f'{name}.webp'
    with Image.open(path) as art:
        assert art.format == 'WEBP', name
        if name == 'lookout':
            assert art.width == 960 and 2.5 < art.width / art.height < 3.5, art.size
        else:
            assert art.size == (640, 640), art.size
        low, high = art.convert('L').getextrema()
        assert low < 40 and high > 245, name
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest not in hashes, name
    hashes.add(digest)
for name in office_animals:
    with Image.open(office / f'{name}-badge.png') as badge:
        assert badge.format == 'PNG' and badge.size == (900, 1100), name
office_cards = {'office-invite', 'office-survey'} | {f'{key}-{kind}' for key in office_recipes for kind in ('card', 'preview')}
for name in office_cards:
    with Image.open(office / f'{name}.png') as card:
        size = (1080, 1080) if name.endswith('-card') else (1200, 630)
        assert card.format == 'PNG' and card.size == size, name
with (office / 'office-story.mp4').open('rb') as story:
    assert story.read(12)[4:8] == b'ftyp'
print(f'{len(office_catalog)} office portraits, {len(office_recipes)} reaction cards and matching link previews, 5 employee badges, survey preview, chat invite and story passed.')
