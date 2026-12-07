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

# block: real beach blocks use both hands. The far arm (bent beside the head) is replaced by a copy of the raised near arm,
# 2 px ahead and 1 px higher, one shade darker and drawn behind it, so the far hand shows just past the near one.
def block():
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

# jump: the only front-facing frame. Side-on now: the new two-handed block, which is how a player goes straight up
# (legs long, toes down). The game lifts the frame off the sand while airborne.
def jump(bl):
    return bl.copy()

# kneel: the platform was a 7-row skin wedge. Now two joined forearms, 3 px thick with an outline, angled slightly down.
def kneel():
    k = cell('kneel'); p = k.load()
    for y in range(18, 30):
        for x in range(30, 44): p[x, y] = C['.']
    for x in range(29, 42):
        dy = (x - 29) // 3                      # angled down toward the ball, 1 px every 3 px
        p[x, 20 + dy] = C['#']; p[x, 21 + dy] = C['L']; p[x, 22 + dy] = C['l']; p[x, 23 + dy] = C['m']; p[x, 24 + dy] = C['#']
    for y in range(21 + 4, 24 + 4): p[42, y] = C['#']
    return k

# landing: the head sat on the shoulders with no neck. Head and shoulders move up 1 px; the gap becomes neck.
def landing():
    l = cell('landing'); out = l.copy(); p = out.load(); q = l.load()
    for y in range(11, 23):
        for x in range(18, 36): p[x, y - 1] = q[x, y]
    for x in range(18, 36):
        if q[x, 22][3] and q[x, 23][3]: p[x, 22] = q[x, 22]
    return out

bl = block(); put('block', bl); put('jump', jump(bl)); put('kneel', kneel()); put('landing', landing())
A.save('master-atlas.png', optimize=True)
print('Edited block, jump, kneel and landing in art/mannequin/master-atlas.png')
