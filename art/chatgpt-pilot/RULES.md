# Rules for character art

These rules apply to every base body, pose, clothing piece, hairstyle and portrait, whoever draws it: ChatGPT, Codex, Claude or Eli. They come from what went wrong and what worked in the pilot.

Each rule is in one of three tiers:

- **Strict:** must be exact. The checker enforces it. If it fails, fix it before anything else.
- **Close:** must be near. A reviewer judges it within the stated tolerance.
- **Free:** a style choice. Nobody blocks it, but Eli has the last word on taste.

## Strict

| # | Rule | Checked by |
|---|---|---|
| S1 | **Grid.** Sprites use 48×48 cells; portraits use 64×64 cells. A sheet is whole cells only. 1 art pixel = 1 pixel; an exact 2×, 4× or 8× upscale is accepted and read back at 1×. | `check-poses.js` |
| S2 | **Ground.** The lowest pixel is on row 37, even in jumps: the game adds jump height itself. | `check-poses.js` |
| S3 | **Margin.** Stay at least 1 pixel inside every cell edge. | `check-poses.js` |
| S4 | **Palette.** Only the exact colors listed for the layer (see `README.md`). Bodies and poses use the 5 mannequin colors. | both checkers |
| S5 | **Transparency.** Every pixel is fully see-through or fully solid, with no soft edges. If a tool can't make transparency, use solid `#ff00ff` for the background. | both checkers |
| S6 | **Outline color.** Outlines and inner lines use `#1b2340`. Inner lines are allowed where a limb crosses the body or a garment ends, as in 4.png. Doubled lines from stacked layers are thinned automatically when the layers are combined. | review |
| S7 | **Facing.** Everything faces right. The game mirrors it for the left side. | review |
| S8 | **Layer fit.** A piece is drawn on the exact base and frame it belongs to. It may extend past the body only where it is meant to: hair up to 7 pixels, loose clothing up to 2. | `check-clothes.js` |
| S9 | **Coverage.** Tops and shorts completely hide the base sports bra and briefs. Hair completely hides the top of the bald head. | `check-coverage.js` |
| S10 | **Edit, don't redraw.** Every new frame or base starts as a copy of an approved one and is edited. Attempts drawn from scratch turned into blocky shapes. | review |
| S11 | **Approved stays untouched.** Never change an approved frame while making new ones. Approved frames come back unchanged, pixel for pixel. | pixel diff |

## Close

| # | Rule | Tolerance |
|---|---|---|
| C1 | **Same body.** Head size, limb lengths and thickness match the base. | Head width ±1 px; limbs ±1 px |
| C2 | **Size.** A frame's pixel count compared with its base's idle. | 70–140% (the checker flags outside this) |
| C3 | **Holes.** See-through pixels inside the body. | Up to 8 per cell, only intended gaps such as between the arms and hips or between the legs |
| C4 | **Loose pixels.** Single pixels not touching anything. | None |
| C5 | **Frame to frame.** Parts that don't move in an animation stay put. | ±1 px of drift |
| C6 | **Shading.** The same balance as the master. | Main tone is most of the body; highlights about 10–15%, or the balance of the approved frame it was edited from |
| C7 | **Technique.** Poses follow real beach volleyball: locked platform on a pass, hands above the forehead on a set, bow-and-arrow arm on the attack, toes leave the sand last. | Reviewer's judgment |
| C8 | **Readable at match size.** Each pose reads as its skill at 1×, the size it appears in a match. | Reviewer's judgment |

## Free

- The fit to a style reference such as 4.png. It sets the look, not the pixels.
- Small details: hand shapes, the exact curve of hair, fabric folds.
- Expressions and face details within the palette.
- Pixel-level shading choices within C6.

These are Eli's call, not free choices:
- **Turning toward the camera.** Allowed where the head would otherwise be hidden; approved for the set, set finish, the jump (a two-foot vertical jump with both arms up) and the jumping celebration. A new turned frame needs Eli's OK, because every clothing piece then needs a front view.
- **New bases, new wardrobe items and new poses.**

## Who decides

1. **The checker** settles every Strict rule.
2. **Claude** reviews the Close rules and reports pass or fix for each cell, with a picture.
3. **Eli** decides taste, anything new, and anything a reviewer is unsure about.

## How to add things

### A new base body
1. Start from the nearest approved base in `bases-draft.png`. Make the size change with code (`tools/bases.js`: rows for height, columns for build), so the style stays identical.
2. If the shape needs to change (shoulders, hips, face), have ChatGPT edit the base in place with the height locked.
3. Run `check-poses.js` and get Eli's approval. Add it to the list in `README.md`.
4. Its poses are made by editing the matching approved pose frames of the nearest base.

### A new pose
1. Pick the nearest approved frame and edit it. Never draw from scratch (S10).
2. Run `check-poses.js`, then a visual review for C1, C5, C7 and C8.
3. Map any game poses that should use it.

### A new clothing piece or hairstyle
1. Draw it in its layer's template colors (`README.md`). The game recolors it.
2. Clothes: one piece per base and frame. Hair and headwear: one piece per head view (normal, looking up, turned), placed by the head point on each frame.
3. Run `check-clothes.js` and `check-coverage.js`, then a review of the stacked and recolored combinations.

### A new portrait piece
The same rules on a 64×64 cell, with up to 4 shades per material (`README.md`). There is no animation, so C5 doesn't apply.

## Prompt template (ChatGPT, Codex or any artist)

```
Follow the attached rules. Strict: <S1-S11, or the ones that apply>.
Start from <approved file, row, cell> and EDIT it pixel for pixel; never draw a body from scratch.
Make: <what>, as <sheet size> with <cells>.
Keep every approved cell exactly as it is.
Colors: <the layer's exact hex list>. Outline #1b2340; inner lines allowed where parts overlap.
Write the PNG with code, pixel by pixel. No soft edges, no holes, no loose pixels, lowest pixel on row 37, 1 px inside every cell edge.
```

## File names

| Kind | Path |
|---|---|
| Base bodies | `bases-draft.png` (until approved), then `bases/<base>.png` |
| Poses | `poses/<base>.png`: one sheet per base, in the master sheet's cell order |
| Clothing pieces | `pieces/<layer>/<item>/<base>.png`: one cell per pose, same order |
| Head pieces | `pieces/<layer>/<item>.png`: one cell per head view |
| Portraits | `portraits/<layer>/<item>.png` |
