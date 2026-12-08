# Art pass (Eli, 2026-12-07, option 5D without AI tools): four body poses edited from the approved atlas, by Claude.
# Each edit starts from an atlas frame and changes only what was wrong. Eli approves each before it ships.
# Reads the atlas as it was before the art pass (art/archive/atlas-before-art-pass/master-atlas.png) and writes
# art/mannequin/master-atlas.png, so running it twice gives the same result. Then run build-game-sheet.py and npm run build.
#   python3 art/mannequin/pose-edits.py
import os, json
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
J = json.load(open('master-atlas.json'))['frames']
SRC = Image.open('../archive/atlas-before-art-pass/master-atlas.png').convert('RGBA')
A = SRC.copy()
C = {'#': (27, 35, 64, 255), 'd': (83, 83, 99, 255), 'm': (116, 116, 127, 255), 'l': (164, 164, 176, 255), 'L': (212, 212, 220, 255), '.': (0, 0, 0, 0)}
DARKER = {C['L']: C['l'], C['l']: C['m'], C['m']: C['d'], C['d']: C['d'], C['#']: C['#']}
def cell(n, im=SRC): f = J[n]; return im.crop((f['x'], f['y'], f['x'] + 48, f['y'] + 48))
def put(n, im): f = J[n]; A.paste(Image.new('RGBA', (48, 48)), (f['x'], f['y'])); A.paste(im, (f['x'], f['y']))

# block (rebuilt Dec 7 from Eli's stick-figure pose, tools/pose-tool): standing at the net, leaning in, both arms reaching
# forward and up at about 45 degrees. Only atlas pixels, moved: head, torso and both arms are jump-rise's (the atlas frame with
# two parallel raised arms), 5 px forward so its hips sit on idle-1's; hips and legs are idle-1's standing legs.
# The tank and shorts layers are moved the same way (block_layers below); the ponytail uses jump-rise's placement moved 5 px
# (build-game-sheet.py). The upright two-handed block it replaces is kept in art/archive/block-before-stick-pose/.
BLOCK_DX, BLOCK_CUT = 5, 28                    # jump-rise down to row 28, idle-1 from row 29
def block_from(get, mask=None):
    out = Image.new('RGBA', (48, 48)); o = out.load(); lo = get('idle-1').load(); up = get('jump-rise').load()
    for y in range(48):
        for x in range(48):
            if y > BLOCK_CUT and lo[x, y][3] and (mask is None or mask[x, y][3]): o[x, y] = lo[x, y]
            sx = x - BLOCK_DX
            if y <= BLOCK_CUT and sx >= 0 and up[sx, y][3] and (mask is None or mask[x, y][3]): o[x, y] = up[sx, y]
    return out
def block(): return block_from(cell)
def block_layers(body):
    def lcell(path, n):
        g = J[n]; s = Image.open('layers/%s/master-r%d.png' % (path, g['y'] // 48 + 1)).convert('RGBA'); k = g['x'] // 48
        return s.crop(((k % 4) * 48, (k // 4) * 48, (k % 4) * 48 + 48, (k // 4) * 48 + 48))
    f = J['block']; r = f['y'] // 48 + 1; i = f['x'] // 48; at = ((i % 4) * 48, (i // 4) * 48)
    for path in ('top/tank', 'shorts/short'):
        lay = block_from(lambda n: lcell(path, n), body.load())
        fn = 'layers/%s/master-r%d.png' % (path, r); s = Image.open(fn).convert('RGBA')
        s.paste(Image.new('RGBA', (48, 48)), at); s.paste(lay, at); s.save(fn)
        g = J['jump']; fn = 'layers/%s/master-r%d.png' % (path, g['y'] // 48 + 1); s = Image.open(fn).convert('RGBA'); k = g['x'] // 48   # jump keeps the upright block's layers
        old = Image.open('../archive/block-before-stick-pose/block-%s.png' % ('tank' if 'tank' in path else 'shorts')).convert('RGBA')
        s.paste(Image.new('RGBA', (48, 48)), ((k % 4) * 48, (k // 4) * 48)); s.paste(old, ((k % 4) * 48, (k // 4) * 48)); s.save(fn)

# jump: was the only front-facing frame. Since the art pass it is the upright two-handed reach (the block before Dec 7's
# stick-pose rebuild): the atlas block with the far arm (bent beside the head) replaced by a copy of the raised near arm,
# 2 px ahead and 1 px higher, one shade darker and drawn behind it. The game lifts the frame off the sand while airborne.
def jump():
    b = cell('block'); out = b.copy(); p = out.load(); q = b.load()
    for y in range(3, 6):                      # remove the far hand beside the head (the head's outline starts at row 6)
        for x in range(25, 31):
            if q[x, y][3]: p[x, y] = C['.']
    arm = [(x, y) for y in range(3, 17) for x in range(31, 38) if q[x, y][3]]
    for (x, y) in arm:
        nx, ny = x + 2, y - 1
        if 0 <= nx < 48 and ny >= 0 and p[nx, ny][3] == 0: p[nx, ny] = DARKER.get(q[x, y], q[x, y])
    for (x, y) in arm: p[x, y] = q[x, y]       # the near arm stays on top
    for y in range(0, 20):                     # drop stray outline pixels the shift left hanging (fewer than 2 neighbours)
        for x in range(20, 47):
            if p[x, y] == C['#'] and sum(1 for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1)) if p[x + a, y + c][3]) < 2: p[x, y] = C['.']
    return out

# kneel (rebuilt Dec 7 from Eli's stick-figure pose, tools/pose-tool): an upright half-kneel, back knee on the sand under
# the hip with the shin and foot lying flat behind it, front thigh level, hands down at the sides. Only atlas pixels, moved:
# head, torso, arms and hips from idle-1 (lowered 4 px); the back thigh is idle-1's near thigh, straight down; the back shin
# and foot are a piece of dive-sand's leg lying on the sand; the front leg is the old kneel's (knee lowered 3 px by
# dropping 3 shin rows). The tank and shorts layers are moved the same way (kneel_layers below); the ponytail uses
# idle-1's offset lowered 4 px (build-game-sheet.py). The thin-platform kneel is kept in art/archive/kneel-before-stick-pose/.
OL = C['#']
UPPER = lambda x, y: y <= 29            # idle-1 down to the hips
FARARM = lambda x, y: x >= 30 and 24 <= y <= 28   # idle-1's far arm (the one on the face side)
KNEEL = [  # (source frame, which pixels, dx, dy); later pieces draw over earlier ones
    ('kneel', lambda x, y: x >= 29 and 28 <= y <= 30, -4, 3),                     # front (far) thigh and knee, lowered 3
    ('kneel', lambda x, y: x >= 29 and 34 <= y <= 37, -4, 0),                     # front shin and foot
    ('dive-sand', lambda x, y: 7 <= x <= 14 and 30 <= y <= 33, 9, 3),            # back shin and foot, flat on the sand
    ('idle-1', lambda x, y: 30 <= y <= 32 and x <= (25 if y == 32 else 27), 0, 4),  # back thigh, hip straight down to the knee
    ('idle-1', lambda x, y: UPPER(x, y) and not FARARM(x, y), 0, 4),               # head, upright torso, near arm, hips
    ('idle-1', lambda x, y: FARARM(x, y) and y <= 25, 0, 4),                       # far upper arm stays on the shoulder
    ('idle-1', lambda x, y: FARARM(x, y) and 26 <= y <= 27, 1, 4),                 # forearm 1 px forward
    ('idle-1', lambda x, y: FARARM(x, y) and y == 28, 2, 4),                       # hand 2 px forward (the arm leans forward, Eli)
]
KNEEL_TANK = [('idle-1', UPPER, 0, 4)]
KNEEL_SHORTS = [('kneel', lambda x, y: x >= 29 and 28 <= y <= 30, -4, 3), ('idle-1', UPPER, 0, 4)]
def compose(pieces, get, mask=None):
    out = Image.new('RGBA', (48, 48)); o = out.load()
    for n, keep, dx, dy in pieces:
        s = get(n).load()
        for y in range(48):
            for x in range(48):
                nx, ny = x + dx, y + dy
                if s[x, y][3] and keep(x, y) and 0 <= nx < 48 and 0 <= ny < 48 and (mask is None or mask[nx, ny][3]):
                    if mask is None and n == 'idle-1' and 30 <= y <= 32 and o[nx, ny][3] and s[x, y] == OL and o[nx, ny] != OL: continue  # the thigh's outline doesn't cut the shin
                    o[nx, ny] = s[x, y]
    if mask is None:
        for x in range(48):              # outline along the sand under the back shin and knee
            if o[x, 36][3] and o[x, 36] != OL and not o[x, 37][3]: o[x, 37] = OL
    return out
def kneel():
    return compose(KNEEL, cell)
def kneel_layers(body):
    # the old kneel's layers are read from the archive, so running this twice gives the same result
    f = J['kneel']; r = f['y'] // 48 + 1; i = f['x'] // 48; at = ((i % 4) * 48, (i // 4) * 48)
    def lcell(path, n):
        if n == 'kneel': return Image.open('../archive/kneel-before-stick-pose/kneel-%s.png' % ('tank' if 'tank' in path else 'shorts')).convert('RGBA')
        g = J[n]; s = Image.open('layers/%s/master-r%d.png' % (path, g['y'] // 48 + 1)).convert('RGBA'); k = g['x'] // 48
        return s.crop(((k % 4) * 48, (k // 4) * 48, (k % 4) * 48 + 48, (k // 4) * 48 + 48))
    for path in ('top/tank', 'shorts/short'):
        lay = compose(KNEEL_SHORTS if 'short' in path else KNEEL_TANK, lambda n: lcell(path, n), body.load())
        fn = 'layers/%s/master-r%d.png' % (path, r); s = Image.open(fn).convert('RGBA')
        s.paste(Image.new('RGBA', (48, 48)), at); s.paste(lay, at); s.save(fn)

# approach-plant layers (fixed Dec 7, Eli): the tank was painted on the near arm (the thin piece in front) and the shorts sat
# on the knee. Her body is the big shape behind the arms: the tank now covers the torso and the shorts the hips, leaving both
# arms and the knee bare. Layer pixels only, on the body's fill (never its outline). Old layers: art/archive/approach-plant-layers-before-fix/.
PLANT_TANK = {24: (22, 26), 25: (21, 26), 26: (20, 25), 27: (19, 22)}      # row: inclusive x range
PLANT_SHORTS = {28: (18, 21), 29: (18, 22), 30: (18, 22), 31: (19, 21)}
TANK = {C['L']: (244, 106, 85, 255), C['l']: (216, 70, 59, 255), C['m']: (216, 70, 59, 255), C['d']: (142, 48, 57, 255)}
SHORTS = {C['L']: (70, 81, 110, 255), C['l']: (70, 81, 110, 255), C['m']: (48, 57, 87, 255), C['d']: (48, 57, 87, 255)}
TRIM = (247, 243, 232, 255)
def plant_layer(spans, ramp, trim):
    b = cell('approach-plant').load(); out = Image.new('RGBA', (48, 48)); o = out.load()
    for y, (x0, x1) in spans.items():
        for x in range(x0, x1 + 1):
            if b[x, y] in ramp: o[x, y] = ramp[b[x, y]]
    o[trim[0], trim[1]] = TRIM
    return out
# landing (Dec 7, Eli): reuses the approach-plant crouch as it is, with its fixed layers and its ponytail placement
# (build-game-sheet.py). The arms-out landing it replaces is kept in art/archive/landing-before-stick-pose/.
def landing(): return cell('approach-plant')
def landing_layers():
    for path, lay in (('top/tank', plant_layer(PLANT_TANK, TANK, (25, 26))), ('shorts/short', plant_layer(PLANT_SHORTS, SHORTS, (18, 30)))):
        for n in ('approach-plant', 'landing'):
            f = J[n]; fn = 'layers/%s/master-r%d.png' % (path, f['y'] // 48 + 1); s = Image.open(fn).convert('RGBA'); i = f['x'] // 48; at = ((i % 4) * 48, (i // 4) * 48)
            s.paste(Image.new('RGBA', (48, 48)), at); s.paste(lay, at); s.save(fn)

bl = block(); kn = kneel(); put('block', bl); put('jump', jump()); put('kneel', kn); put('landing', landing()); kneel_layers(kn); block_layers(bl); landing_layers()
A.save('master-atlas.png', optimize=True)
print('Edited block, jump, kneel and landing in art/mannequin/master-atlas.png (and the block, jump, kneel, landing and approach-plant tank and shorts layers)')
