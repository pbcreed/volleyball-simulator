# ChatGPT prompts: Clover's layers on the master atlas

Clover's look is **4.png** (`chatgpt-sprite-4.png`, approved by Eli 2026-12-04): its big ponytail with the red scrunchie, red tank top with a white stripe, navy shorts. These prompts ask for it as separate layers that the game stacks on the master body and recolors: **hair** (ponytail with a scrunchie), **top** (tank) and **shorts**. Barefoot on sand, so 4.png's knee sleeves and shoes are left off; no visor. The quick code-made preview of the same look is `characters/clover-preview-atlas.png` (made by `tools/dress.js`). It shows the target, but its arms in front of the torso and its turned heads are rough. These layers replace it.

Attach `RULES.md`, `master-atlas.png` and `chatgpt-sprite-4.png` to every message. Do one message at a time. Give each PNG ChatGPT returns to Claude, who runs `check-clothes.js` and `check-coverage.js`, stacks the layers on the atlas, and sends Eli a review picture.

## What gets made

| Layer | File | Cells |
|---|---|---|
| Hair | `pieces/hair/ponytail.png` | 3 head views, 144×48: 1 side head (as in `idle-1`), 2 turned head (as in `set`), 3 turned head (as in `set-finish`) |
| Top | `pieces/top/tank/master-r1.png` … `-r8.png` | One sheet per atlas row: 192×96, 4×2 cells, the same 8 frames in the same order as that atlas row |
| Shorts | `pieces/shorts/short/master-r1.png` … `-r8.png` | Same as the top |

The atlas has 57 frames in 8 rows of 8 (row 8 has only `dive-sand`, so its sheet is 1 cell, the rest left empty). All side-view heads in the atlas are the same head, so one side hair piece fits every side frame; the game places it by finding the head. There is no separate "looking up" head in the atlas, so no piece for it.

Template colors (the game swaps them for Clover's colors or any player's):

- Hair: `#ac6949` `#814a36` `#57332d` `#38232b`, scrunchie `#d8463b`
- Tops: `#f46a55` `#d8463b` `#8e3039`, trim `#f7f3e8`
- Shorts: `#46516e` `#303957`, stripe `#f7f3e8`

---

## Shared opening (paste first, every time)

```
Follow the attached RULES.md. Strict: S1–S11.
The attached master-atlas.png is the approved master body: 384×384, 8×8 cells of 48×48, read left to right, then top to bottom. Never change it.
You are drawing ONE LAYER that sits on top of that body. Output only the layer's own pixels: everything else transparent. Do not copy the body into the output.
Every pixel of the layer sits exactly where it belongs on that frame of the body (same cell position, same 48×48 grid), so the game can stack it with no offset.
The attached chatgpt-sprite-4.png is the approved look: match its hair, tank top and shorts (shapes, colors, shading, outline). It shares one position with atlas frame idle-1.
Write the PNG with code, pixel by pixel, 1 art pixel = 1 pixel. No soft edges, no holes, no loose pixels. Facing right. Outline #1b2340; inner lines allowed where a limb crosses the garment or the garment ends.
```

## Hair: ponytail with a scrunchie

```
Make: pieces/hair/ponytail.png, 144×48, 3 cells of 48×48.
Cell 1: copy 4.png's hair, scrunchie and their outline EXACTLY, pixel for pixel, at the same position (it fits the side head of atlas frame idle-1).
Cell 2: hair on the turned head of atlas frame set (row 1, cell 6).
Cell 3: hair on the turned head of atlas frame set-finish (row 1, cell 7).
Cells 2–3: the same hair seen from the front, same colors and shading. Hair covers the top and back of the bald head completely (S9) and stops at the hairline above the eye; the face, eye and ear stay visible. The ponytail hangs from the back of the head, tied with a red scrunchie. On the turned heads the ponytail shows behind the head (a little on each side or behind one shoulder), with a straight fringe line across the forehead.
Hair may extend up to 7 px past the head (S8), never into the face.
Colors: #ac6949 #814a36 #57332d #38232b, scrunchie #d8463b, outline #1b2340. Shade like the body: light from the upper right.
```

## Top: tank top (one message per atlas row; change `<N>` and the frame list)

```
Make: pieces/top/tank/master-r<N>.png, 192×96, 4×2 cells of 48×48.
Cells 1–8 = atlas row <N>, cells 1–8 in order: <frame names>.
On each frame: 4.png's tank top: fitted, sleeveless on the torso, from the shoulders to the top of the hips, with a round neck. Arms stay bare. Where an arm passes IN FRONT of the torso, the arm stays skin: do not paint the top over it (leave those pixels transparent). Where the torso is hidden behind an arm, draw nothing there.
It completely hides the base sports bra (S9). It may stand out up to 2 px from the body (S8), never more.
On the turned frames (set, set-finish, jump, celebrate-2) it is seen from the front: draw both straps and the neckline facing the camera.
Colors: #f46a55 #d8463b #8e3039, trim #f7f3e8 (the short white stripe on the chest, as on 4.png), outline #1b2340. Shade like the body underneath: the body's light pixels become #f46a55, its mid pixels #d8463b, its dark pixels #8e3039.
```

## Shorts: beach shorts (same rows as the top)

```
Make: pieces/shorts/short/master-r<N>.png, 192×96, 4×2 cells of 48×48.
Cells 1–8 = atlas row <N>, cells 1–8 in order: <frame names>.
On each frame: 4.png's navy shorts, short and fitted, from the hips to the upper thigh (about a third of the way to the knee). The waistband meets the bottom of the tank top with no gap of skin. Where a hand or arm passes in front of the hips, it stays skin (transparent here).
It completely hides the base briefs (S9). Up to 2 px past the body (S8).
On the turned frames (set, set-finish, jump, celebrate-2) it is seen from the front: both legs' openings face the camera.
Colors: #46516e #303957, stripe #f7f3e8 (one 1 px stripe down the outer side), outline #1b2340. Light pixels of the body become #46516e, mid and dark become #303957.
```

## Frame lists for `<frame names>`

| Row | Frames |
|---|---|
| 1 | idle-1, ready-1, ready-2, pass, pass-finish, set, set-finish, lunge |
| 2 | stand, approach-step-a, approach-step-b, approach-penultimate, approach-plant, jump-rise, arm-cock, wind-up |
| 3 | swing-whip, swing-contact, follow-through-1, follow-through-2, follow-through-3, follow-through-4, landing, poke |
| 4 | roll-shot, cut-shot, block, jump, serve, kneel, run-1, run-2 |
| 5 | run-3, run-4, run-5, run-6, dive-flight, shuffle-1, shuffle-2, shuffle-3 |
| 6 | shuffle-4, idle-2, idle-3, idle-4, celebrate-1, celebrate-2, fists-up, high-five |
| 7 | hands-on-knees, brush-sand-1, brush-sand-2, hands-on-hips, hold-sign, point, dejected-1, dejected-2 |
| 8 | dive-sand (cell 1 only; leave cells 2–8 empty) |

Suggested order: hair first (3 cells, quickest to judge), then top and shorts for row 1 together. If row 1 passes review, the other rows follow the same prompt.

---

## One prompt to copy (no attachments: ChatGPT reads the files from GitHub)

Needs ChatGPT's GitHub connection to `pbcreed/volleyball-simulator` (Codex, or ChatGPT with the GitHub connector). This is the first test: hair plus row 1. After it passes review, the same prompt with `r2` … `r8` and that row's frames does the rest.

```
Repo pbcreed/volleyball-simulator, branch claude/upbeat-johnson-y143zo. Work in art/chatgpt-pilot/. Read these files there first:
- RULES.md (the art rules; Strict: S1–S11)
- PROMPTS-clover-layers.md (this task in full, with colors and frame lists)
- master-atlas.png + master-atlas.json (the approved gray body: 57 frames, 8×8 cells of 48×48, facing right, ground row 37)
- chatgpt-sprite-4.png (the approved look for Clover: ponytail with red scrunchie, red tank with a white chest stripe, navy shorts; barefoot, so no knee sleeves or shoes). It sits at the same position as atlas frame idle-1.

Make three layer PNGs. Each holds ONLY that layer's pixels, everything else transparent, placed exactly where it sits on that atlas frame, so it stacks on the body with no offset. Write them with code, pixel by pixel, 1 art pixel = 1 pixel: no soft edges, no holes, no loose pixels. Outline #1b2340.

1. pieces/hair/ponytail.png, 144×48 (3 cells). Cell 1: 4.png's hair, scrunchie and their outline copied exactly. Cell 2: the same hair on the turned head of frame "set"; cell 3: on the turned head of "set-finish" (front view: fringe across the forehead, ponytail showing behind the head). Hides the bald head fully; at most 7 px past the head; never over the face or eye. Colors #ac6949 #814a36 #57332d #38232b, scrunchie #d8463b.
2. pieces/top/tank/master-r1.png, 192×96 (4×2 cells) = atlas row 1: idle-1, ready-1, ready-2, pass, pass-finish, set, set-finish, lunge. 4.png's tank: sleeveless, bare shoulders with straps, round neck, shoulders to top of hips, white chest stripe as on 4.png. Arms in front of the torso stay skin (transparent here). Hides the base sports bra. At most 2 px past the body. Set and set-finish face the camera: draw it from the front. Colors #f46a55 #d8463b #8e3039, stripe #f7f3e8; the body's light pixels become #f46a55, mid #d8463b, dark #8e3039.
3. pieces/shorts/short/master-r1.png, 192×96, same 8 frames. 4.png's navy shorts: hips to upper thigh, two separate short legs (not a leotard V), waistband meeting the tank with no skin gap, a 1 px white stripe down the outer side. Hands or arms in front stay skin. Hides the base briefs. At most 2 px past the body. Front view on set and set-finish. Colors #46516e (light) #303957 (mid and dark), stripe #f7f3e8.

Commit the three PNGs to a new branch chatgpt/clover-layers (from claude/upbeat-johnson-y143zo) and push it. Do not open a pull request and do not change any other file. Reply with the branch name and one line per PNG saying what you drew.
```

---

## All at once (Eli, 2026-12-04): every row on the master; code fits it to all 8 female bodies

ChatGPT draws the tank and shorts on the master body only (57 frames). `tools/fit-bases.js` then makes the same height and build edits to the layers as to the bodies, so the clothes land on all 8 female bodies with no extra drawing (8 bodies × 57 frames × 2 layers would otherwise be about 900 more drawings). The hair needs no fitting: heads are the same on every body.

```
Repo pbcreed/volleyball-simulator, branch chatgpt/clover-layers (pull it first: it has Claude's latest files). Work in art/chatgpt-pilot/.
Read first: RULES.md (Strict: S1–S11), PROMPTS-clover-layers.md, master-atlas.png + master-atlas.json (57 frames, 8×8 cells of 48×48, facing right, ground row 37), chatgpt-sprite-4.png (Clover's approved look), and your own approved pieces: pieces/hair/ponytail.png, pieces/shorts/short/master-r1.png, pieces/top/tank/master-r1.png.

Your hair, your shorts on row 1, and your set and set-finish tanks are APPROVED: keep them exactly. Now finish the tank and shorts on every frame of the master body, in the same style.

1. Fix pieces/top/tank/master-r1.png, cells 2 (ready-1), 3 (ready-2) and 4 (pass), and fill out cells 1 (idle-1) and 8 (lunge): there the tank shrank to its straps and the torso shows as bare skin. The tank covers the whole torso from the neckline to the shorts' waistband, front and back, everywhere the torso is visible. Only the pixels of the arm itself stay skin; the chest and belly beside and behind an arm are tank.
2. Make pieces/top/tank/master-r2.png … master-r8.png and pieces/shorts/short/master-r2.png … master-r8.png: one 192×96 sheet (4×2 cells) per atlas row, cells in the same order as that row (row 8 has only dive-sand in cell 1; leave its other cells empty). The frame list per row is in PROMPTS-clover-layers.md.
3. Same rules as row 1: only the layer's own pixels, everything else transparent, placed exactly on that frame of the body (no offset). Tank: sleeveless, straps, round neck, white chest stripe where the chest faces the viewer; colors #f46a55 #d8463b #8e3039, stripe #f7f3e8. Shorts: two short legs to the upper thigh, waistband meeting the tank with no skin gap, 1 px white stripe down the outer side; colors #46516e #303957, stripe #f7f3e8. Outline #1b2340. At most 2 px past the body, no holes, no loose pixels, no soft edges, 1 art pixel = 1 pixel, written with code pixel by pixel.
4. Turned frames face the camera: draw their tank and shorts from the front like your set and set-finish: jump (row 4, cell 4) and celebrate-2 (row 6, cell 6).
5. Dives and the kneel: the clothes follow the body even when it is horizontal (dive-flight, dive-sand, lunge, kneel); the shorts still end at the upper thigh.

Commit everything to chatgpt/clover-layers and push. No pull request; change no other file. Reply with one line per sheet, and name any frame you were unsure about.
```
