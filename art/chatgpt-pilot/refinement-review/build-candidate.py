#!/usr/bin/env python3
"""Edit copies of approved atlas frames; never write to the approved master."""
from pathlib import Path
import json
import copy
import hashlib
from PIL import Image

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
SOURCE = ROOT / 'master-atlas.png'
META = json.loads((ROOT / 'master-atlas.json').read_text())
assert hashlib.sha256(SOURCE.read_bytes()).hexdigest() == '756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36', 'Approved master changed; inspect before rebuilding.'
im = Image.open(SOURCE).convert('RGBA')

def extract(name):
    p = META['frames'][name]
    return im.crop((p['x'], p['y'], p['x'] + 48, p['y'] + 48))

def paste_cell(atlas, name, cell):
    p = META['frames'][name]
    atlas.paste(cell, (p['x'], p['y']))

# The crouch and planted feet are the approved hands-on-knees frame.
# Move only the working arm: translate existing brush-sand-2 pixels into
# that frame. Transparent source pixels are ignored so they cannot punch
# holes in the underlying approved body. Coordinates are cell-local.
knees = extract('hands-on-knees')
brush = extract('brush-sand-2')
brush_down = knees.copy()
for y in range(24, 37):
    for x in range(29, 36):
        pixel = brush.getpixel((x, y))
        if pixel[3]:
            brush_down.putpixel((x - 3, y - 1), pixel)
# Thin the doubled outer contour and recover the approved shin and foot.
brush_down.putpixel((31, 28), (27, 35, 64, 255))
for y in range(28, 33):
    brush_down.putpixel((32, y), (0, 0, 0, 0))
for y, xs in ((33, range(26, 28)), (34, range(26, 28)), (35, range(26, 32))):
    for x in xs:
        brush_down.putpixel((x, y), knees.getpixel((x, y)))

candidate = im.copy()
paste_cell(candidate, 'brush-sand-1', knees)
paste_cell(candidate, 'brush-sand-2', brush_down)
candidate.save(HERE / 'atlas-candidate.png')
metadata = copy.deepcopy(META)
metadata['image'] = 'atlas-candidate.png'
metadata['frames']['brush-sand-1']['from'] = 'hands-on-knees (poses-batch7-v1.png cell 6), copied as the brush starting posture'
metadata['frames']['brush-sand-2']['from'] = 'hands-on-knees with arm pixels edited from poses-batch7-v1.png cell 8'
metadata['source_master_sha256'] = '756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36'
(HERE / 'atlas-candidate.json').write_text(json.dumps(metadata, indent=1) + '\n')
