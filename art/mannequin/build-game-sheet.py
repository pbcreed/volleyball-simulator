# Builds the game's mannequin sheet: Lily's approved gray body with ChatGPT's ponytail, tank and shorts layers stacked on top,
# every frame in the master-atlas layout, and embeds it in src/19-mannequin-sheet.js (then `npm run build`).
#   python3 art/mannequin/build-game-sheet.py      (from the repo root; needs Pillow)
#
# The approved source layers stay unchanged. The builder positions and orients the hair and maps each layer’s palette
# to "key" colors, so the game can recolor skin, hair, top and shorts per character.
# The keys are the layer template colors, except where two layers share a color: then one of them is nudged by 1 in the blue channel
# (hair's lightest shade, the scrunchie, the shorts stripe), so every pixel says which layer and shade it came from.
#
# Stacking rules (from the Lily audit, tools/stack-layers.py on the pilot branch):
#   body (gray shades -> skin), then tank, then shorts, then ponytail (cell and offset per frame from layers/hair/offsets.json);
#   where the ponytail covers the NEAR arm (light gray shades), that arm is drawn back over the hair;
#   idle-2..4 and stand wear idle-1's clothes, so the idle loop doesn't flicker (their torsos are pixel-identical to idle-1's).
#   Retired frames (master-atlas.json "retired") stay empty.
import os, json, base64, io, re
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); os.chdir(HERE)
J = json.load(open('master-atlas.json')); M = Image.open('master-atlas.png').convert('RGBA'); names = list(J['frames'])
HP = Image.open('layers/hair/ponytail.png').convert('RGBA'); HAIR = json.load(open('layers/hair/offsets.json'))
def hx(h): return (int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16))
OLC = hx('#1b2340')
# body gray -> skin key (shade 0 dark, 1 mid, 2 and 3 light; the same mapping Lily's approved preview uses)
SK = {hx('#535363'): hx('#ac6949'), hx('#74747f'): hx('#e59a69'), hx('#a4a4b0'): hx('#ffc18d'), hx('#d4d4dc'): hx('#ffc18d')}
KEY = {
  'hair':   {hx('#ac6949'): hx('#ac6948'), hx('#814a36'): hx('#814a36'), hx('#57332d'): hx('#57332d'), hx('#38232b'): hx('#38232b'), hx('#d8463b'): hx('#d8463a'), OLC: OLC},
  'top':    {hx('#f46a55'): hx('#f46a55'), hx('#d8463b'): hx('#d8463b'), hx('#8e3039'): hx('#8e3039'), hx('#f7f3e8'): hx('#f7f3e8'), OLC: OLC},
  'shorts': {hx('#46516e'): hx('#46516e'), hx('#303957'): hx('#303957'), hx('#f7f3e8'): hx('#f7f3e9'), OLC: OLC},
}
def keyed(im, L):
  im = im.copy(); px = im.load()
  for y in range(im.size[1]):
    for x in range(im.size[0]):
      p = px[x, y]
      if p[3]:
        assert p[:3] in KEY[L], (L, x, y, p)   # an off-template color would recolor wrongly: stop rather than guess
        px[x, y] = KEY[L][p[:3]] + (255,)
  return im
LIVE = {(f['x'], f['y']) for f in J['frames'].values()}
LOCK = {'idle-2': 'idle-1', 'idle-3': 'idle-1', 'idle-4': 'idle-1', 'stand': 'idle-1'}
def rows(path, L):
  a = Image.new('RGBA', (384, 384))
  for r in range(8):
    s = Image.open('%s/master-r%d.png' % (path, r + 1)).convert('RGBA'); assert s.size == (192, 96), (path, r, s.size)
    for i in range(8):
      if (i * 48, r * 48) in LIVE: a.alpha_composite(s.crop(((i % 4) * 48, (i // 4) * 48, (i % 4) * 48 + 48, (i // 4) * 48 + 48)), (i * 48, r * 48))
  for dst, src in LOCK.items():
    fs, fd = J['frames'][src], J['frames'][dst]; piece = a.crop((fs['x'], fs['y'], fs['x'] + 48, fs['y'] + 48))
    a.paste(Image.new('RGBA', (48, 48)), (fd['x'], fd['y'])); a.paste(piece, (fd['x'], fd['y']))
  return keyed(a, L)
HAIR['kneel'] = [HAIR['idle-1'][0], [HAIR['idle-1'][1][0], HAIR['idle-1'][1][1] + 4]]   # kneel: upper body is idle-1 lowered 4 px (pose-edits.py)
HAIR['jump'] = HAIR['block']   # jump is the upright block body from before the stick-pose rebuild, with its ponytail placement (pose-edits.py)
HAIR['block'] = [HAIR['jump-rise'][0], [HAIR['jump-rise'][1][0] + 5, HAIR['jump-rise'][1][1]]]   # block: upper body is jump-rise moved 5 px forward (pose-edits.py)
HAIR['landing'] = HAIR['approach-plant']   # landing reuses the approach-plant crouch (pose-edits.py)
T = rows('layers/top/tank', 'top'); S = rows('layers/shorts/short', 'shorts'); HK = keyed(HP, 'hair')
def cell(im, n): f = J['frames'][n]; return im.crop((f['x'], f['y'], f['x'] + 48, f['y'] + 48))
def occ(im): return {(x, y) for y in range(48) for x in range(48) if im.getpixel((x, y))[3] > 128}
LIGHT = {hx('#a4a4b0'), hx('#d4d4dc')}; DARK = {hx('#535363'), hx('#74747f')}
IDLEHEAD = {p for p in occ(cell(M, 'idle-1')) if p[1] <= 19}
def paste(dst, src, o):
  h = Image.new('RGBA', (48, 48)); h.paste(src.crop((max(0, -o[0]), max(0, -o[1]), 48, 48)), (max(0, o[0]), max(0, o[1]))); dst.alpha_composite(h)
def near_over_hair(f, b, ci, o, hair, under=None):   # under: the dressed body before the hair (a sleeve stays a sleeve)
  bo = occ(b); hp = {(x + o[0], y + o[1]) for (x, y) in occ(hair)}
  head = {(x + o[0], y + o[1]) for (x, y) in IDLEHEAD} if ci == 0 else {p for p in bo if p[1] <= max(y for _, y in hp)}
  hid = {p for p in hp if p in bo and p not in head and 0 <= p[0] < 48 and 0 <= p[1] < 48}; fill = {p for p in hid if b.getpixel(p)[:3] != OLC}; seen = set(); px = f.load()
  for p0 in fill:
    if p0 in seen: continue
    comp = []; st = [p0]; seen.add(p0)
    while st:
      q = st.pop(); comp.append(q)
      for a in (-1, 0, 1):
        for c in (-1, 0, 1):
          r = (q[0] + a, q[1] + c)
          if r in fill and r not in seen: seen.add(r); st.append(r)
    lt = sum(b.getpixel(q)[:3] in LIGHT for q in comp); dk = sum(b.getpixel(q)[:3] in DARK for q in comp)
    if lt <= dk: continue
    ring = {(q[0] + a, q[1] + c) for q in comp for a in (-1, 0, 1) for c in (-1, 0, 1)}
    for q in comp + [r for r in ring if r in hid and b.getpixel(r)[:3] == OLC]:
      v = b.getpixel(q)[:3]; u = under.getpixel(q) if under is not None else None
      px[q] = u if u is not None and u[3] and u[:3] not in SK.values() and u[:3] != OLC and q in SLEEVE_AT else SK.get(v, v) + (255,)
  return f
# Eli's hand-drawn setting frames (2026-12-04): the forearms cross the head in front of the hair.
# Inclusive x-ranges per row, traced against Eli's frames, outlines included; only pixels the hair covered are restored.
SET_ARM_OVER_HAIR = {
  'set': {9: (27, 30), 10: (26, 30), 11: (25, 29), 12: (24, 28), 13: (23, 27), 14: (22, 26), 15: (21, 25),
          16: (20, 24), 17: (19, 23), 18: (18, 22), 19: (18, 24), 20: (19, 21), 21: (20, 20)},
  'set-finish': {7: (29, 32), 8: (28, 32), 9: (28, 32), 10: (27, 34), 11: (27, 34), 12: (26, 33), 13: (26, 32),
                 14: (26, 32), 15: (25, 29), 17: (25, 28)},
}
# Inclusive x-ranges of the near arm, traced against the approved atlas.
# These overlap the head silhouette, where the shade-based test alone
# cannot distinguish the hitting arm from the head behind it.
SWING_ARM_OVER_HAIR = {
  'jump-rise': {9: (30, 33), 10: (29, 35), 11: (28, 34), 12: (28, 33),
                13: (27, 32), 14: (26, 31), 15: (25, 30), 16: (24, 29), 17: (23, 28)},
  'arm-cock': {14: (16, 17), 15: (15, 19), 16: (14, 19), 17: (13, 19),
               18: (13, 21), 19: (13, 22), 20: (14, 23), 21: (15, 20)},
  'wind-up': {13: (16, 19), 14: (14, 19), 15: (14, 19), 16: (13, 19),
              17: (13, 22), 18: (13, 24), 19: (14, 24), 20: (15, 23), 21: (18, 22)},
  'swing-whip': {13: (16, 19), 14: (15, 19), 15: (14, 20), 16: (14, 21),
                 17: (14, 21), 18: (14, 22), 19: (15, 22), 20: (17, 21)},
  'swing-contact': {6: (29, 35), 7: (29, 34), 8: (28, 33), 9: (28, 32),
                    10: (27, 32), 11: (27, 32), 12: (27, 31), 13: (26, 31)},
  'serve': {14: (15, 17), 15: (14, 19), 16: (13, 19), 17: (13, 19),
            18: (13, 23), 19: (13, 26), 20: (14, 27), 21: (15, 20)},
}
# The head profile, including its outline, sits in front of the far arm.
# Keep the brow-to-chin edge continuous where it crosses the upper arm.
SERVE_FACE = {10: (27, 28), 11: (26, 28), 12: (25, 29), 13: (25, 29), 14: (25, 30), 15: (25, 30), 16: (25, 29), 17: (25, 28), 18: (23, 27), 19: (21, 26)}
SWING_ARM_OVER_HAIR['block'] = {y: (a + 5, b + 5) for y, (a, b) in SWING_ARM_OVER_HAIR['jump-rise'].items()}   # jump-rise's arms, 5 px forward
def swing_arm_over_hair(f, before_hair, hair, offset, n, spans=SWING_ARM_OVER_HAIR):
  dx, dy = offset
  for y, (left, right) in spans[n].items():
    for x in range(left, right + 1):
      hx, hy = x - dx, y - dy
      if 0 <= hx < 48 and 0 <= hy < 48 and hair.getpixel((hx, hy))[3]:
        pixel = before_hair.getpixel((x, y))
        if pixel[3]:
          f.putpixel((x, y), pixel)

# The approved side-view ponytail follows the upward pitch of the head.
# Rotate around the head, using whole-pixel sampling to keep the palette.
SWING_HAIR_TILT = {
  'jump-rise': 22, 'arm-cock': 25, 'wind-up': 27, 'swing-whip': 8,
  'swing-contact': 34, 'serve': 28, 'block': 22,   # block carries jump-rise's head
}
# Hair refit (art pass, Eli 2026-12-07, docs/art-style.md): on these frames the ponytail layer, placed by offset, covered the face
# and the arms in front of the body. Here the hair keeps the back half and top of the head and anything outside the body;
# the face (front half of the head, below the bangs at 60% of the head) and every body pixel outside the head show the dressed body instead.
HAIR_FACE_CLEAR = {'jump-rise', 'block', 'approach-penultimate', 'dive-flight', 'dive-sand'}   # approach-step-a: Eli preferred it as it was
# Eli (Dec 7): on these the ponytail sat low and forward of the head; it moves up (x, y) in whole pixels; Eli later kept it 2 px up but not back.
HAIR_NUDGE = {'approach-penultimate': (0, -2), 'dive-flight': (0, -2)}
def hair_face_clear(f, before_hair, b, o):
  bo = occ(b); head = {(x + o[0], y + o[1]) for (x, y) in IDLEHEAD} & bo
  if not head: return
  x0 = min(x for x, _ in head); x1 = max(x for x, _ in head); y0 = min(y for _, y in head); y1 = max(y for _, y in head)
  for (x, y) in bo:
    face = (x, y) in head and x >= x0 + (x1 - x0) * 0.5 and y >= y0 + (y1 - y0) * 0.6   # below the bangs: they cover the top of the face, as on idle-1
    if face or (x, y) not in head:
      p = before_hair.getpixel((x, y))
      if p[3]: f.putpixel((x, y), p)
# Eli's set and set-finish (2026-12-04): the tank was fitted to the frames they replaced, so it covered only the back half of the
# chest and drew its front edge across bare skin. Refit on the body: each tank row runs on to the body's own front outline.
# New pixels take the tank's mid red (its dark red on the body's darkest shade); the source layer is unchanged.
TANK_REFIT = {'set', 'set-finish'}
TANK_MID, TANK_DARK = hx('#d8463b'), hx('#8e3039')
def tank_refit(f, b, t):
  for y in range(48):
    xs = [x for x in range(48) if t.getpixel((x, y))[3] and t.getpixel((x, y))[:3] != OLC]
    if not xs: continue
    x = min(xs)
    while x < 48 and b.getpixel((x, y))[3] and b.getpixel((x, y))[:3] != OLC:
      tp = t.getpixel((x, y))
      if not tp[3] or tp[:3] == OLC:
        f.putpixel((x, y), (TANK_DARK if b.getpixel((x, y))[:3] == hx('#535363') else TANK_MID) + (255,))
      x += 1
# ---- More to wear (Eli, 2026-12-09): a pro top, a pro bottom, short hair and long hair. All four are made from the approved
# tank, shorts and ponytail layers, so they sit on every pose without new drawing and never touch the body outline.
#   pro top: the tank cut off below the chest (a sports top; the bare waist is the body underneath)
#   pro bottom: the shorts cut to a brief (no leg)
#   short hair: the ponytail layer without the tail and scrunchie (the cap of hair on the head)
#   long hair: short hair plus a fall of loose hair down the back
def centroid(im):
  ps = [(x, y) for (x, y) in occ(im) if im.getpixel((x, y))[:3] != OLC]
  return (sum(x for x, _ in ps) / len(ps), sum(y for _, y in ps) / len(ps)) if ps else None
def cut_along(im, origin, toward, keep):   # keeps the pixels whose distance from origin along the body line (origin -> toward) is under keep
  if not origin or not toward: return im
  dx, dy = toward[0] - origin[0], toward[1] - origin[1]; d = (dx * dx + dy * dy) ** 0.5 or 1; out = Image.new('RGBA', (48, 48))
  for (x, y) in occ(im):
    if ((x - origin[0]) * dx + (y - origin[1]) * dy) / d <= keep: out.putpixel((x, y), im.getpixel((x, y)))
  return out
PRO_TOP_KEEP, PRO_BOTTOM_KEEP = 0.4, 0.6   # in sheet pixels along the body line, from the middle of the tank / of the shorts
# Eli (Dec 9): on block and jump the brief sat low; 3 px up was too much, 1 px up is right. Those bodies' legs part higher than their shorts layer sits, so the
# brief moves up to the hips there. It only ever covers body pixels, and a body outline pixel stays an outline pixel.
PRO_BOTTOM_UP = {'block': 1, 'jump': 1}
def moved_up(im, b, up):
  out = Image.new('RGBA', (48, 48))
  for (x, y) in occ(im):
    if y - up >= 0 and b.getpixel((x, y - up))[3]: out.putpixel((x, y - up), (OLC if b.getpixel((x, y - up))[:3] == OLC else im.getpixel((x, y))[:3]) + (255,))
  return out
HAIR_MID, HAIR_DK, HAIR_LT, HAIR_DKST, SCRUNCHIE = hx('#814a36'), hx('#57332d'), hx('#ac6948'), hx('#38232b'), hx('#d8463a')
HEADCAP = {p for p in IDLEHEAD if p[1] <= 16}
def short_hair(h, ci):
  out = Image.new('RGBA', (48, 48)); px = h.load()
  if ci == 0: keep = {(x, y) for (x, y) in occ(h) if any((x + a, y + c) in HEADCAP for a in (-1, 0, 1) for c in (-1, 0, 1)) and x >= 19}
  else:   # the two looking-up cells: the cap is the big piece, the tail is the thin loose one on the left
    xs = sorted(x for x, _ in occ(h)); gap = max(range(1, len(xs)), key=lambda i: xs[i] - xs[i - 1]); keep = {p for p in occ(h) if p[0] >= xs[gap]}
  for p in keep: out.putpixel(p, (HAIR_MID if px[p][:3] == SCRUNCHIE else px[p][:3]) + (255,))
  for (x, y) in keep:   # close the cut edge with the outline
    if px[x, y][:3] != OLC and any((x + a, y + c) not in keep and (ci != 0 or (x + a, y + c) not in HEADCAP) for a, c in ((-1, 0), (1, 0), (0, -1), (0, 1))): out.putpixel((x, y), OLC + (255,))
  return out
# the fall of loose hair for the side view (cell 0), as rows of (first x, shades): # outline, d dark, m mid, l light
LONG_FALL = {14: (17, '#dm'), 15: (17, '#dml'), 16: (17, '#dmm'), 17: (17, '#dml'), 18: (17, '#dmm'), 19: (16, '#ddml'), 20: (16, '#dmm#'), 21: (16, '#dmm#'), 22: (16, '#ddm#'), 23: (17, '#dm#'), 24: (17, '###')}
FALL_C = {'#': OLC, 'd': HAIR_DK, 'm': HAIR_MID, 'l': HAIR_LT}
def long_hair(h, ci):
  out = short_hair(h, ci)
  if ci == 0:
    for y, (x0, row) in LONG_FALL.items():
      for i, c in enumerate(row):
        if not out.getpixel((x0 + i, y))[3] or out.getpixel((x0 + i, y))[:3] == OLC: out.putpixel((x0 + i, y), FALL_C[c] + (255,))
  else:   # looking up: the tail piece stays, one pixel wider, without the scrunchie
    px = h.load(); cap = occ(out)
    for (x, y) in occ(h) - cap:
      out.putpixel((x, y), (HAIR_MID if px[x, y][:3] == SCRUNCHIE else px[x, y][:3]) + (255,))
      if px[x, y][:3] != OLC and x + 1 < 48 and not px[x + 1, y][3]: out.putpixel((x + 1, y), HAIR_DK + (255,))
  return out
HAIRS = {'ponytail': lambda h, ci: h, 'short': short_hair, 'long': long_hair}
# New hair styles (Eli, Dec 17, 2C), cut and grown from the approved ponytail layer in idle-1's head coordinates.
# Hair only: nothing here touches the body. Pasted into build-game-sheet.py after HAIRS.
NB8 = [(a, c) for a in (-1, 0, 1) for c in (-1, 0, 1) if a or c]
def _grow(cap_im, add, tex):
  # cap_im plus the pixels in add, filled with tex(x, y) and closed with the outline where they meet empty space
  out = cap_im.copy(); px = out.load(); have = occ(cap_im) | set(add)
  for (x, y) in add:
    if 0 <= x < 48 and 0 <= y < 48: px[x, y] = tex(x, y) + (255,)
  for (x, y) in add:
    if any((x + a, y + c) not in have for a, c in ((-1, 0), (1, 0), (0, -1), (0, 1))): px[x, y] = OLC + (255,)
  for (x, y) in occ(cap_im):   # an old outline pixel now inside the hair takes the hair's shade
    if px[x, y][:3] == OLC and all((x + a, y + c) in have for a, c in ((-1, 0), (1, 0), (0, -1), (0, 1))) and (x, y) not in IDLEHEAD: px[x, y] = tex(x, y) + (255,)
  return out
def _ring(cap_im, n, ok):
  # the pixels up to n steps out from the hair, outside the head, where ok(x, y) allows
  have = occ(cap_im); new = set(); edge = set(have)
  for _ in range(n):
    nxt = set()
    for (x, y) in edge:
      for a, c in NB8:
        q = (x + a, y + c)
        if q not in have and q not in new and q not in IDLEHEAD and 0 <= q[0] < 48 and 0 <= q[1] < 48 and ok(*q): nxt.add(q)
    new |= nxt; edge = nxt
  return new
CURL = lambda x, y: (HAIR_MID, HAIR_DK, HAIR_LT, HAIR_DK)[(x * 3 + y * 2) % 4]
def _rows(out, table, cmap):
  for y, (x0, row) in table.items():
    for i, c in enumerate(row):
      if c != '.': out.putpixel((x0 + i, y), cmap[c] + (255,))
  return out
HC = {'#': OLC, 'd': HAIR_DK, 'm': HAIR_MID, 'l': HAIR_LT, 's': HAIR_DKST, 'r': SCRUNCHIE}
BUN = {4: (17, '.###.'), 5: (17, '#lmd#'), 6: (17, '#mdd#'), 7: (17, '#dds#'), 8: (18, '#r#')}
BRAID = {14: (18, '#dm#'), 15: (17, '#mlmd#'), 16: (18, '#dmd#'), 17: (18, '#dmlm#'), 18: (18, '#dmd#'), 19: (17, '#mlmd#'), 20: (18, '#dmd#'), 21: (18, '#dmlm#'), 22: (18, '#dmd#'), 23: (18, '#rr#'), 24: (17, '#mldm#'), 25: (18, '#dm#'), 26: (19, '##')}   # plaits bulging side to side, a tie and a short tuft
BOB = {14: (18, '#dm'), 15: (17, '#ddm'), 16: (17, '#dmm'), 17: (17, '#ddm#'), 18: (17, '####')}
LOCS = {14: (17, '#dsd'), 15: (17, '#dsds'), 16: (16, '#dsdsd'), 17: (16, '#dsdsd'), 18: (16, '#dsdsd'), 19: (16, '#dsds#'), 20: (16, '#dsd#'), 21: (16, '#d#d#'), 22: (16, '#.#.#')}
# Hairlines (Eli, Dec 17: "they all share the same base"): the cap itself changes, not only what hangs off it.
def _hairline(cap, cut):
  # the cap without the pixels cut(x, y) names (the fringe); what is left gets a dark lower edge so it reads as a hairline
  out = cap.copy(); px = out.load(); gone = {p for p in occ(cap) if cut(*p)}
  for p in gone: px[p] = (0, 0, 0, 0)
  for (x, y) in occ(out):
    if px[x, y][:3] != OLC and ((x, y + 1) in gone or (x + 1, y) in gone): px[x, y] = HAIR_DKST + (255,)
  return out
BACK = lambda x, y: (y >= 10 and x >= 25) or (y >= 12 and x >= 23)    # pulled back off the face: forehead and temple show
SWEPT = lambda x, y: (y >= 12 and x >= 26) or (y >= 11 and x >= 30)   # a shorter fringe, swept to the side
FACE = lambda x, y: (x >= 27 and y >= 10) or (x >= 25 and y >= 13)     # where the face must stay clear
def _ball(inside, tex, FACE=FACE):
  # a head of hair drawn as its own shape around the head: inside(x, y) says where, the face stays clear, the rim is the outline
  out = Image.new('RGBA', (48, 48)); pts = {(x, y) for x in range(48) for y in range(48) if inside(x, y) and not FACE(x, y)}
  for (x, y) in pts:
    rim = any((x + a, y + c) not in pts and not FACE(x + a, y + c) for a, c in ((-1, 0), (1, 0), (0, -1), (0, 1)))
    edge = any(FACE(x + a, y + c) for a, c in ((1, 0), (0, 1)))
    out.putpixel((x, y), (OLC if rim else HAIR_DKST if edge else tex(x, y)) + (255,))
  return out
COIL = lambda x, y: (HAIR_MID, HAIR_DK, HAIR_MID, HAIR_LT, HAIR_DK, HAIR_MID, HAIR_DK)[(x * 5 + y * 3) % 7]
SLEEK = lambda x, y: (HAIR_MID, HAIR_MID, HAIR_LT, HAIR_MID, HAIR_DK)[(x + 2 * y) % 5] if y < 10 else (HAIR_MID, HAIR_DK, HAIR_MID)[x % 3]
def bob_hair(h, ci):
  # its own helmet with a blunt fringe (Eli's hair sheet as the guide): round on top, straight down to the jaw at the back
  if ci != 0: return short_hair(h, ci)
  face = lambda x, y: (x >= 27 and y >= 12) or (x >= 24 and y >= 14)
  return _ball(lambda x, y: (x - 24.5) ** 2 + (y - 11) ** 2 <= 62 and y <= 17 and x <= 32 or (17 <= x <= 23 and 12 <= y <= 18), SLEEK, face)
# Afro, curly and braid shapes follow a SpriteCook test drawn on idle-1's head (Eli, Dec 17: "A", use it as a shape guide only;
# /mnt/project-files/player-looks/spritecook/). Redrawn here by rule in the template colors, nothing pasted from it.
def _oval(x, y, cx, cy, rx, ry): return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2
def _bumpy(d, x, y, k=3): return d <= 1 and not (d > 0.8 and (2 * x + y) % k == 0)   # a rim of coil bumps, not a smooth circle
def afro_hair(h, ci):
  if ci != 0: return _grow(short_hair(h, ci), _ring(short_hair(h, ci), 2, lambda x, y: True), COIL)
  # a big ball sitting high and well behind the head, down to the jaw at the back, the forehead and face clear
  return _ball(lambda x, y: _bumpy(_oval(x, y, 22.5, 8, 11, 8.5), x, y), COIL)
def curly_hair(h, ci):
  if ci != 0: return long_hair(h, ci)
  # a full cap with springy clumps, falling to the shoulder at the back in ragged ends of three lengths
  cap = lambda x, y: _bumpy(_oval(x, y, 23.5, 9, 8.5, 7.5), x, y)
  fall = lambda x, y: (15 - (y % 4 == 1) + (y % 4 == 3)) <= x <= 22 and 10 <= y <= (21, 23, 22)[x % 3] - (1 if x <= 15 or x == 22 else 0)
  return _ball(lambda x, y: cap(x, y) or fall(x, y), COIL)
def bun_hair(h, ci):
  out = _hairline(short_hair(h, ci), BACK) if ci == 0 else short_hair(h, ci)
  return _rows(out, BUN, HC) if ci == 0 else out
def high_ponytail(h, ci):
  if ci != 0: return h
  cap0 = short_hair(h, ci); out = _hairline(cap0, BACK); tail = [p for p in occ(h) - occ(cap0) if p[0] <= 21]
  for (x, y) in tail:
    if y - 3 >= 0 and not out.getpixel((x, y - 3))[3]: out.putpixel((x, y - 3), (HAIR_MID if h.getpixel((x, y))[:3] == SCRUNCHIE else h.getpixel((x, y))[:3]) + (255,))
  return _rows(out, {6: (20, '#r'), 7: (20, 'r')}, HC)
def braid_hair(h, ci):
  if ci != 0: return long_hair(h, ci)
  return _rows(_hairline(short_hair(h, ci), SWEPT), BRAID, HC)
def locs_hair(h, ci):
  if ci != 0: return long_hair(h, ci)
  out = _hairline(short_hair(h, ci), BACK); px = out.load()
  for (x, y) in occ(out):   # the cap in rows of locs: every other column dark
    if px[x, y][:3] not in (OLC, HAIR_DKST): px[x, y] = (HAIR_DK if x % 2 else HAIR_MID) + (255,)
  for y, (x0, row) in LOCS.items():
    for i, c in enumerate(row):
      if c != '.' and (not out.getpixel((x0 + i, y))[3] or out.getpixel((x0 + i, y))[:3] == OLC): out.putpixel((x0 + i, y), HC[c] + (255,))
  return out
HAIRS.update({'bun': bun_hair, 'high': high_ponytail, 'braid': braid_hair, 'bob': bob_hair, 'afro': afro_hair, 'curly': curly_hair, 'locs': locs_hair})
# ---- Visor and sunglasses (Eli, 2026-12-17, 4B). Gear, not body: a few pixels on top of the hair, drawn on idle-1's head and
# carried to every frame exactly like the hair (same cell offset, same tilt on the swings), so it never changes the body outline.
# Rows of (first x, colors): # outline, a/b/c the visor's light, mid and dark key, l/k the lens's light and dark key.
VIS_L, VIS_M, VIS_D, LENS_L, LENS_D = hx('#c8f0c8'), hx('#90c890'), hx('#5a8a5a'), hx('#80a0ff'), hx('#4060c0')
GEAR_C = {'#': OLC, 'a': VIS_L, 'b': VIS_M, 'c': VIS_D, 'l': LENS_L, 'k': LENS_D}
GEAR = {
  'visor':  {7: (25, '########'), 8: (24, '#aaaaaaaa###'), 9: (23, '#ccccccbbbbbbb#'), 10: (31, '######')},
  'shades': {12: (25, '##lllk'), 13: (28, 'kkk')},
}
GEAR_UP = {2: (1, 0, 2, 0, 1, 1)}   # 'jump' (hair cell 2, head looking up): the gear 2 px back and 1 px up from idle-1's place
def gear_img(g):
  out = Image.new('RGBA', (48, 48))
  for y, (x0, row) in GEAR[g].items():
    for i, c in enumerate(row): out.putpixel((x0 + i, y), GEAR_C[c] + (255,))
  return out
# Chin shadow (Eli, 2026-12-09: the neck and the body blended into one). The row of neck right under the chin takes the dark
# skin shade. Shading only: the outline and every body pixel's place stay as approved, and the atlas file itself is unchanged.
# The row is found on idle-1 and follows the head to each frame the way the hair does (its offset, and its tilt on the swings).
CHIN_ROW = 18
CHIN = [(x, CHIN_ROW) for x in range(48) if cell(M, 'idle-1').getpixel((x, CHIN_ROW))[3] and cell(M, 'idle-1').getpixel((x, CHIN_ROW))[:3] != OLC]
CHIN_SKIP = {'dive-flight', 'dive-sand'}   # lying flat: the neck runs sideways, so a row under the chin would land on the arm
CHIN_MOVE = {}          # frame -> (dx, dy): where the hair's offset isn't exactly the neck's
SKIN_DARK = SK[hx('#535363')]
def chin_shadow(f, n):
  if n in CHIN_SKIP or HAIR[n][0] != 0: return
  b = cell(M, n); o = HAIR[n][1]; mv = CHIN_MOVE.get(n, (0, 0))
  def skin(x, y): return 0 <= x < 48 and 0 <= y < 48 and b.getpixel((x, y))[3] and b.getpixel((x, y))[:3] in SK
  def run(y, cx):
    # the stretch of skin on row y around column cx, between two outline (or empty) pixels
    for c in (cx, cx - 1, cx + 1, cx - 2, cx + 2):
      if skin(c, y): break
    else: return []
    l = c; r = c
    while skin(l - 1, y): l -= 1
    while skin(r + 1, y): r += 1
    return list(range(l, r + 1))
  cx = 26 + o[0] + mv[0]; top = 13 + o[1] + mv[1]
  if n in SWING_HAIR_TILT:
    # Swings: the head is turned, so the row is turned with it, and only the 4 middle pixels are shaded (a raised arm touches the neck).
    import math
    t = math.radians(SWING_HAIR_TILT[n])
    pts = []
    for (x, y) in CHIN[1:5]:
      dx, dy = x - 26, y - 13
      pts.append((int(round(26 + dx * math.cos(t) + dy * math.sin(t))) + o[0] + mv[0], int(round(13 - dx * math.sin(t) + dy * math.cos(t))) + o[1] + mv[1]))
    for side in (pts[2:], pts[1::-1]):   # out from the middle; stop at the first pixel that isn't neck
      for p in side:
        if not skin(*p) or (p[1] > 0 and not skin(p[0], p[1] - 1) and b.getpixel((p[0], p[1] - 1))[:3] != OLC): break
        f.putpixel(p, SKIN_DARK + (255,))
    return
  # Upright: go down from the head's middle to the first row where the skin narrows to the neck (6 px or less).
  # Only rows within a pixel of where idle-1's chin is, so an arm or chest lower down is never taken for the neck.
  # No narrowing found (an arm touches the neck): idle-1's chin row, at most 6 px around the middle.
  for y in range(top + 4, top + 7):
    w = run(y, cx)
    if w and len(w) <= 6 and len(run(y - 1, cx)) >= 7: break
  else:
    y = top + 5; w = [x for x in run(y, cx) if abs(x - cx) <= 3][:6]
  for x in w: f.putpixel((x, y), SKIN_DARK + (255,))
# ---- More outfits (Eli, 2026-12-09): a crop top, leggings and bike shorts.
#   crop top: the tank cut at the midriff (between the tank and the pro top)
#   leggings: the shorts' colors carried down each leg to the ankle; bike shorts: the same, stopping a few pixels below the shorts
# The legs are found on the body itself, never drawn: skin is shared out between the leg openings of the shorts and the arm openings
# of the tank, step by step through the skin, with the outline as a wall (so an arm in front of a leg stays an arm), and the
# last pixels of each leg (the foot) stay bare. Only the shading of the body's own pixels changes; its outline stays as approved.
CROP_KEEP = 1.6       # crop top: sheet pixels kept along the body line, from the middle of the tank (pro top: PRO_TOP_KEEP)
BIKE_DOWN = 2         # bike shorts: how far down the leg they reach below the shorts, in steps through the skin
LEG_OPEN = 2         # skin touching the shorts this close to their lower edge starts a leg (higher up, a hand at the hip doesn't)
FOOT = 1.5            # leggings stop this far above the end of each leg (the foot stays bare)
LEG_NOT = {'kneel': (0, 0, 48, 32)}   # boxes (x0, y0, x1, y1) never taken for a leg: on kneel the near arm rests on the shorts' edge
N4 = ((1, 0), (-1, 0), (0, 1), (0, -1))
def legs_of(n):
  from collections import deque
  b = cell(M, n); bo = occ(b); ol = {p for p in bo if b.getpixel(p)[:3] == OLC}
  tk, sh = occ(cell(T, n)), occ(cell(S, n)); sk = bo - ol - tk - sh
  wall = lambda p: p in ol or p not in bo
  neck = {p for p in sk if (wall((p[0] - 1, p[1])) and wall((p[0] + 1, p[1]))) or (wall((p[0], p[1] - 1)) and wall((p[0], p[1] + 1)))}   # one pixel between two walls: a part ends here
  ct, cs = centroid(cell(T, n)), centroid(cell(S, n)); ax = (cs[0] - ct[0], cs[1] - ct[1]); L = (ax[0] ** 2 + ax[1] ** 2) ** 0.5 or 1; ax = (ax[0] / L, ax[1] / L)
  along = lambda p: (p[0] - cs[0]) * ax[0] + (p[1] - cs[1]) * ax[1]   # how far down the body line, from the middle of the shorts
  far = max(along(p) for p in sh)
  lab = {}; step = {}; q = deque()
  for p in sk:
    if any((p[0] + d[0], p[1] + d[1]) in tk for d in N4): lab[p] = 'a'; step[p] = 0; q.append(p)
    elif any((p[0] + d[0], p[1] + d[1]) in sh for d in N4) and along(p) >= far - LEG_OPEN: lab[p] = 'l'; step[p] = 0; q.append(p)
  while q:
    p = q.popleft()
    if p in neck: continue
    for d in N4:
      r = (p[0] + d[0], p[1] + d[1])
      if r in sk and r not in lab: lab[r] = lab[p]; step[r] = step[p] + 1; q.append(r)
  bx = LEG_NOT.get(n); legs = {p for p, v in lab.items() if v == 'l' and not (bx and bx[0] <= p[0] < bx[2] and bx[1] <= p[1] < bx[3])}; out = set(); seen = set()
  for p0 in legs:   # each leg on its own: its foot is its last pixels down the body line
    if p0 in seen: continue
    c = set(); st = [p0]; seen.add(p0)
    while st:
      x = st.pop(); c.add(x)
      for d in N4:
        r = (x[0] + d[0], x[1] + d[1])
        if r in legs and r not in seen: seen.add(r); st.append(r)
    m = max(along(p) for p in c); out |= {p for p in c if along(p) <= m - FOOT}
  return out, {p for p in out if step[p] < BIKE_DOWN}, legs   # leggings, bike shorts, and the whole legs with the feet
# Sun shirt (Eli, 2026-12-09): the top's colors carried down each arm to the wrist, on the arms the builder finds on the body.
# The head is the master head placed like the hair, cut to the part joined to its middle (an arm raised beside the head has its own
# outline, so it is not head); the traced arm spans above are always arm; skin is shared out between the tank's arm openings and the
# legs (legs_of); skin cut off from both is a raised arm. The hand (its last HAND px from the shoulders) and anything below the shorts stay bare.
HAND = 2.5
ARM_NOT = {'lunge': (24, 32, 34, 40), 'shuffle-3': (14, 32, 24, 40)}   # boxes never taken for an arm: on these a foot touches the arm
SLEEVE_AT = set()
def head_px(n):
  import math
  ci, o = HAIR[n]
  if ci != 0: h = HK.crop((ci * 48, 0, ci * 48 + 48, 48)); return {(x + o[0], y + o[1]) for (x, y) in occ(h)}
  t = math.radians(SWING_HAIR_TILT.get(n, 0)); out = set()
  for (x, y) in IDLEHEAD:
    dx, dy = x - 26, y - 13
    out.add((int(round(26 + dx * math.cos(t) + dy * math.sin(t))) + o[0], int(round(13 - dx * math.sin(t) + dy * math.cos(t))) + o[1]))
  return out
ARMS = {}
def arms_of(n):
  if n in ARMS: return ARMS[n]
  from collections import deque
  b = cell(M, n); bo = occ(b); ol = {p for p in bo if b.getpixel(p)[:3] == OLC}
  tk, sh = occ(cell(T, n)), occ(cell(S, n)); sk = bo - ol - tk - sh
  forced = {(x, y) for sp in (SWING_ARM_OVER_HAIR, SET_ARM_OVER_HAIR) if n in sp for y, (a, c) in sp[n].items() for x in range(a, c + 1) if (x, y) in sk}
  legs = legs_of(n)[2]
  wall = lambda p: p in ol or p not in bo
  neck = {p for p in sk if (wall((p[0] - 1, p[1])) and wall((p[0] + 1, p[1]))) or (wall((p[0], p[1] - 1)) and wall((p[0], p[1] + 1)))}
  H0 = (head_px(n) & sk) - forced; ci, o = HAIR[n]; c0 = (26 + o[0], 11 + o[1]) if ci == 0 else None
  if c0 in H0:
    H = {c0}; st = [c0]
    while st:
      x = st.pop()
      for d in N4:
        r = (x[0] + d[0], x[1] + d[1])
        if r in H0 and r not in H: H.add(r); st.append(r)
  else: H = H0
  lab = {p: 'h' for p in H}; q = deque()   # the head is fixed: it hands nothing on
  for p in legs: lab[p] = 'l'; q.append(p)
  for p in sk:
    if p not in lab and (p in forced or any((p[0] + d[0], p[1] + d[1]) in tk for d in N4)): lab[p] = 'a'; q.append(p)
  while q:
    p = q.popleft()
    if p in neck and lab[p] != 'a': continue
    for d in N4:
      r = (p[0] + d[0], p[1] + d[1])
      if r in sk and r not in lab: lab[r] = lab[p]; q.append(r)
  arms = {p for p, v in lab.items() if v == 'a'} | (sk - set(lab))
  ct, cs = centroid(cell(T, n)), centroid(cell(S, n)); ax = (cs[0] - ct[0], cs[1] - ct[1]); L = (ax[0] ** 2 + ax[1] ** 2) ** 0.5 or 1
  along = lambda p: ((p[0] - cs[0]) * ax[0] + (p[1] - cs[1]) * ax[1]) / L; far = max(along(p) for p in sh)
  nk = (ct[0] - ax[0] / 2, ct[1] - ax[1] / 2)   # the shoulders: up the body line from the middle of the tank
  bx = ARM_NOT.get(n); seen = set(); out = set()
  for p0 in arms:
    if p0 in seen: continue
    c = set(); st = [p0]; seen.add(p0)
    while st:
      x = st.pop(); c.add(x)
      for d in N4:
        r = (x[0] + d[0], x[1] + d[1])
        if r in arms and r not in seen: seen.add(r); st.append(r)
    c = {p for p in c if along(p) <= far and not (bx and bx[0] <= p[0] < bx[2] and bx[1] <= p[1] < bx[3])}
    if not c: continue
    r = lambda p: ((p[0] - nk[0]) ** 2 + (p[1] - nk[1]) ** 2) ** 0.5; m = max(r(p) for p in c)
    out |= {p for p in c if r(p) <= m - HAND}
  ARMS[n] = out; return out
ARM_KEY = {hx('#ffc18d'): KEY['top'][hx('#f46a55')], hx('#e59a69'): KEY['top'][hx('#d8463b')], hx('#ac6949'): KEY['top'][hx('#8e3039')]}
def sleeve_wear(tk, n):
  tk = tk.copy(); sb = skin_body(n)
  for p in arms_of(n): tk.putpixel(p, ARM_KEY[sb.getpixel(p)[:3]] + (255,))
  return tk
LEG_KEY = {hx('#ffc18d'): KEY['shorts'][hx('#46516e')], hx('#e59a69'): KEY['shorts'][hx('#303957')], hx('#ac6949'): KEY['shorts'][hx('#303957')]}
def leg_wear(sh, n, bike):
  sh = sh.copy(); sb = skin_body(n); full, short, _ = legs_of(n)
  for p in (short if bike else full): sh.putpixel(p, LEG_KEY[sb.getpixel(p)[:3]] + (255,))
  return sh
def skin_body(n):
  f = cell(M, n).copy(); px = f.load()
  for y in range(48):
    for x in range(48):
      p = px[x, y]
      if p[3] > 128 and p[:3] in SK: px[x, y] = SK[p[:3]] + (255,)
  chin_shadow(f, n)
  return f
def clothes(n, top='tank', bottom='short'):   # the top and bottom layers of one frame, as worn
  b = cell(M, n); tk, sh = cell(T, n), cell(S, n); ct, cs = centroid(tk), centroid(sh)
  if n in TANK_REFIT: t2 = tk.copy(); tank_refit(t2, b, tk); tk = t2
  if top == 'pro': tk = cut_along(tk, ct, cs, PRO_TOP_KEEP)
  if top == 'crop': tk = cut_along(tk, ct, cs, CROP_KEEP)
  if top == 'sleeve': tk = sleeve_wear(tk, n)
  if bottom in ('legging', 'bike'): sh = leg_wear(sh, n, bottom == 'bike')
  if bottom == 'pro':
    sh = cut_along(sh, cs, (2 * cs[0] - ct[0], 2 * cs[1] - ct[1]), PRO_BOTTOM_KEEP)
    if n in PRO_BOTTOM_UP:
      sh = moved_up(sh, b, PRO_BOTTOM_UP[n]); top_y = min(y for _, y in occ(sh)); sb = skin_body(n)
      for (x, y) in occ(cell(T, n)):   # a tank's hem would hang below the moved brief: from the brief's waist down the layer shows the body instead
        if y >= top_y and not sh.getpixel((x, y))[3]: sh.putpixel((x, y), sb.getpixel((x, y)))
  return tk, sh
def dressed(n, hair_style='ponytail', top='tank', bottom='short', gear=()):
  f = dressed0(n, hair_style, top, bottom)
  if gear:
    for p, c in gear_px(n, tuple(gear)).items(): f.putpixel(p, c)
  return f
GEAR_PX = {}
def gear_px(n, gear):
  # The gear's own pixels on frame n, worked out on the bare body with the gear standing in for the hair, so every rule that
  # draws an arm back over the hair draws it over the gear too, the same way whatever hair she wears.
  if (n, gear) in GEAR_PX: return GEAR_PX[n, gear]
  ci, o = HAIR[n]; b = cell(M, n); f = dressed0(n, None)
  gim = Image.new('RGBA', (48, 48))
  for g in gear: gim.alpha_composite(gear_img(g))
  if ci != 0: gim = gim.transform((48, 48), Image.Transform.AFFINE, GEAR_UP[ci], resample=Image.Resampling.NEAREST)
  if n in SWING_HAIR_TILT: gim = gim.rotate(SWING_HAIR_TILT[n], resample=Image.Resampling.NEAREST, center=(26, 13))
  before = f.copy(); ho = (o[0] + HAIR_NUDGE.get(n, (0, 0))[0], o[1] + HAIR_NUDGE.get(n, (0, 0))[1])
  paste(f, gim, ho)
  SLEEVE_AT.clear(); f = near_over_hair(f, b, ci, ho, gim, before)
  if n in SWING_ARM_OVER_HAIR: swing_arm_over_hair(f, before, gim, ho, n)
  if n in SET_ARM_OVER_HAIR: swing_arm_over_hair(f, before, gim, ho, n, SET_ARM_OVER_HAIR)
  if n == 'serve':
    for y, (left, right) in SERVE_FACE.items():
      for x in range(left, right + 1):
        if not gim.getpixel((x - ho[0], y - ho[1]))[3] if 0 <= x - ho[0] < 48 and 0 <= y - ho[1] < 48 else True: f.putpixel((x, y), before.getpixel((x, y)))
  gc = set(GEAR_C.values()) - {OLC}
  out = {}
  for (x, y) in occ(gim):
    q = (x + ho[0], y + ho[1])
    if 0 <= q[0] < 48 and 0 <= q[1] < 48 and f.getpixel(q) == gim.getpixel((x, y)): out[q] = gim.getpixel((x, y))
  GEAR_PX[n, gear] = out; return out
def dressed0(n, hair_style='ponytail', top='tank', bottom='short'):
  b = cell(M, n); f = skin_body(n); tk, sh = clothes(n, top, bottom)
  f.alpha_composite(tk); f.alpha_composite(sh)   # the two never share a pixel, except where the brief is moved up: there it sits over the tank's hem
  if hair_style is None: return f
  ci, o = HAIR[n]
  hair = HAIRS[hair_style](HK.crop((ci * 48, 0, ci * 48 + 48, 48)), ci)
  if n in SWING_HAIR_TILT:
    hair = hair.rotate(SWING_HAIR_TILT[n], resample=Image.Resampling.NEAREST, center=(26, 13))
  before_hair = f.copy()
  ho = (o[0] + HAIR_NUDGE.get(n, (0, 0))[0], o[1] + HAIR_NUDGE.get(n, (0, 0))[1])
  paste(f, hair, ho)
  SLEEVE_AT.clear(); SLEEVE_AT.update(arms_of(n) if top == 'sleeve' else ())
  f = near_over_hair(f, b, ci, ho, hair, before_hair)
  if n in SWING_ARM_OVER_HAIR:
    swing_arm_over_hair(f, before_hair, hair, ho, n)
    if n == 'serve':
      for y, (left, right) in SERVE_FACE.items():
        for x in range(left, right + 1):
          f.putpixel((x, y), before_hair.getpixel((x, y)))
  if n in SET_ARM_OVER_HAIR:
    swing_arm_over_hair(f, before_hair, hair, ho, n, SET_ARM_OVER_HAIR)
  if n in HAIR_FACE_CLEAR:
    hair_face_clear(f, before_hair, b, o)
  return f
# The default look (ponytail, tank, shorts), as one picture for people to look at.
out = Image.new('RGBA', (384, 384))
for n in names: f = J['frames'][n]; out.alpha_composite(dressed(n), (f['x'], f['y']))
out.save('game-sheet.png', optimize=True)
# What the game loads: twelve layers, each in the atlas layout (4 across, 3 down), stacked by the game per player:
#   body, bottom (shorts, pro, legging, bike), top (tank, pro, crop, sleeve), hair (ponytail, short, long), in the order of LAYERS.
# A hair layer holds the hair and the few skin pixels of an arm drawn back over it; it is clear where the body shows through the hair.
LAYERS = ['body', 'bottom:short', 'bottom:pro', 'top:tank', 'top:pro', 'hair:ponytail', 'hair:short', 'hair:long', 'top:crop', 'bottom:legging', 'bottom:bike', 'top:sleeve', 'gear:visor', 'gear:shades', 'hair:bun', 'hair:high', 'hair:braid', 'hair:bob', 'hair:curly', 'hair:afro', 'hair:locs']
TOPS, BOTTOMS = ('tank', 'pro', 'crop', 'sleeve'), ('short', 'pro', 'legging', 'bike')
def layer(n, L):
  if L == 'body': return skin_body(n)
  kind, style = L.split(':')
  if kind == 'top': return clothes(n, top=style)[0]
  if kind == 'bottom': return clothes(n, bottom=style)[1]
  if kind == 'gear':   # what the gear changes over any hair, top and bottom: it must be the same pixel under all of them
    o = Image.new('RGBA', (48, 48))
    for h in HAIRS:
      for t in TOPS:
        for bt in BOTTOMS:
          a, c = dressed(n, h, t, bt), dressed(n, h, t, bt, (style,))
          for y in range(48):
            for x in range(48):
              if c.getpixel((x, y)) != a.getpixel((x, y)): assert not o.getpixel((x, y))[3] or o.getpixel((x, y)) == c.getpixel((x, y)), (n, L, x, y); o.putpixel((x, y), c.getpixel((x, y)))
    return o
  o = Image.new('RGBA', (48, 48))   # whatever the hair changes, under any clothes (a hair outline pixel can match the tank's outline under it)
  for t in TOPS:
    for bt in BOTTOMS:
      a, c = dressed(n, None, t, bt), dressed(n, style, t, bt)
      for y in range(48):
        for x in range(48):
          if c.getpixel((x, y)) != a.getpixel((x, y)): assert not o.getpixel((x, y))[3] or o.getpixel((x, y)) == c.getpixel((x, y)), (n, L, x, y); o.putpixel((x, y), c.getpixel((x, y)))
  return o
pack = Image.new('RGBA', (384 * 4, 384 * ((len(LAYERS) + 3) // 4))); CELLS = {}
for i, L in enumerate(LAYERS):
  for n in names:
    f = J['frames'][n]; CELLS[L, n] = layer(n, L); pack.alpha_composite(CELLS[L, n], (i % 4 * 384 + f['x'], i // 4 * 384 + f['y']))
# every look the game can stack must equal the same look built in one piece here
for h in HAIRS:
  for t in TOPS:
    for bt in BOTTOMS:
      for n in names:
        st = CELLS['body', n].copy()
        for L in ('top:' + t, 'bottom:' + bt, 'hair:' + h): st.alpha_composite(CELLS[L, n])
        assert st.tobytes() == dressed(n, h, t, bt).tobytes(), ('layers do not stack to the look', n, h, t, bt)
        for gr in (('visor',), ('shades',), ('visor', 'shades')):
          g2 = st.copy()
          for g in gr: g2.alpha_composite(CELLS['gear:' + g, n])
          assert g2.tobytes() == dressed(n, h, t, bt, gr).tobytes(), ('gear does not stack to the look', n, h, t, bt, gr)
pack.save('game-layers.png', optimize=True)
# The picture is embedded as letters, and by chance those can spell a real organization's name, which tests/playtest-prep.js
# forbids anywhere in the game's text: save it another way until they don't.
for level in (9, 8, 7, 6, 5, 4, 3, 2, 1):
  buf = io.BytesIO(); pack.save(buf, 'PNG', compress_level=level); b64 = base64.b64encode(buf.getvalue()).decode()
  if not any(w in b64 for w in ('Olympic', 'NCAA', 'FIVB', 'AVP', 'TruVolley', 'OLYMPIC')): break
else: raise SystemExit('every way of saving the layers spells a forbidden name')
G = os.path.join(HERE, '..', '..', 'src', '19-mannequin-sheet.js'); src = open(G, encoding='utf8').read()   # then run: npm run build
pat = re.compile(r"(var MQ_SHEET = 'data:image/png;base64,)[A-Za-z0-9+/=]*('; /\* mannequin sheet)")
assert len(pat.findall(src)) == 1, 'marker not found in src/19-mannequin-sheet.js'
open(G, 'w', encoding='utf8').write(pat.sub(lambda m: m.group(1) + b64 + m.group(2), src))
print('Saved art/mannequin/game-sheet.png and game-layers.png (%d live frames, %d layers, %d bytes) and embedded the layers in src/19-mannequin-sheet.js; now run npm run build' % (len(names), len(LAYERS), len(buf.getvalue())))

