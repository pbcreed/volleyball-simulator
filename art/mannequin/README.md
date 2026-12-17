# Mannequin placeholder characters

**Placeholder art.** The final character art will be made by a person. Until then the game draws its players from this one atlas.
Assistants still never draw bodies (AGENTS.md, Rules for the art).

| File | What |
|---|---|
| `master-atlas.png`, `master-atlas.json` | Lily's approved gray master body in every pose: 8x8 cells of 48x48, feet on row 37, facing right. 50 live poses; the 7 retired by Eli on 2026-12-04 (celebrations, brushing sand, holding a sign, dejected) stay as empty cells so the layout doesn't move. |
| `layers/hair/ponytail.png`, `offsets.json` | ChatGPT's ponytail (side, set, set-finish/jump) and where it sits on each frame. |
| `layers/top/tank/master-r1..8.png` | ChatGPT's tank, one file per atlas row (latest from `chatgpt/lily-layers`, commit `976676a`). |
| `layers/shorts/short/master-r1..8.png` | ChatGPT's shorts, same layout and source. |
| `eli/` | **Human-made.** Eli's own setting frames, drawn in Aseprite (2026-12-04): `Set.aseprite` (frame 0 set, frame 1 set-finish) and the PNG exports `set-eli.png`, `set-finish-eli.png`. They are the atlas cells `set` (x=240) and `set-finish` (x=288). The frames they replaced are in `art/archive/atlas-set-frames-before-eli/`. |
| `pose-edits.py` | **Art pass edits (Dec 7, 2026), waiting on Eli's approval.** Rebuilds `master-atlas.png` from the pre-pass atlas in `art/archive/atlas-before-art-pass/`: `block` is rebuilt from Eli's stick-figure pose (leaning in, both arms forward and up: `jump-rise`'s upper body on `idle-1`'s legs; the upright one is in `art/archive/block-before-stick-pose/`) and also moves its tank and shorts layers, `jump` is the upright two-handed reach (it was the only front-facing frame), `kneel` is rebuilt from Eli's stick-figure pose (upright half-kneel; old one in `art/archive/kneel-before-stick-pose/`) and also moves its tank and shorts layers, `landing` reuses the `approach-plant` crouch (the arms-out one is in `art/archive/landing-before-stick-pose/`), and `approach-plant`'s tank and shorts are refit onto the body (they sat on the near arm and knee). Run it, then `build-game-sheet.py`, then `npm run build`. To undo, copy the archived atlas back. |
| `build-game-sheet.py` | Stacks the layers on the body and embeds the result in `src/19-mannequin-sheet.js`. Run it from the repo root after any layer changes: `python3 art/mannequin/build-game-sheet.py` (needs Pillow), then `npm run build`. |
| `game-sheet.png` | The default look (ponytail, tank, shorts) in the template colors, for people to look at. |
| `game-layers.png` | What the game loads: twenty-one layers (4 across, 6 down), each in the atlas layout, in the order of `LAYERS` in the builder: body, bottoms, tops, hair, then visor and sunglasses. Every color is a key the game swaps per player. |

## How the players are made
One body, dressed per player (Eli, 2026-12-09). The game stacks body, top, bottom and hair from `game-layers.png` and recolors the 15 key colors: 3 skin, 4 hair shades plus the scrunchie, 4 top colors, 3 bottom colors. The body outline never changes.

| Piece | Made from |
|---|---|
| Tank, shorts, ponytail | The approved layers, unchanged. |
| Pro top | The tank cut off below the chest (`PRO_TOP_KEEP`). |
| Pro bottom | The shorts cut to a brief (`PRO_BOTTOM_KEEP`). On `block` and `jump` it sits 1 px higher, at the hips (`PRO_BOTTOM_UP`, Eli). |
| Short hair | The ponytail without its tail and scrunchie. |
| Long hair | Short hair plus a fall of loose hair down the back (`LONG_FALL`). |
| Crop top | The tank cut at the midriff (`CROP_KEEP`). |
| Sun shirt | The tank plus the top's colors on the body's own arm pixels down to the wrist (`arms_of`, `HAND`, `ARM_NOT`): the outline stays, hands stay bare. |
| Leggings, bike shorts | The shorts' colors carried down each leg: to the ankle, or 2 px below the shorts (`BIKE_DOWN`). The builder finds the legs on the body (`legs_of`): skin is shared out between the shorts' leg openings and the tank's arm openings, with the outline as a wall, so an arm in front of a leg stays bare. Feet stay bare (`FOOT`). |
| Bun, high ponytail, braid, bob, curly, afro, locs | Each has its own base (Eli, Dec 17: "they all share the same base"; his hair sheet was the guide for silhouettes, no pixel of it is used). Afro, curly and bob are drawn as their own shapes around idle-1's head (`_ball`: a round ball, a ragged looser one, a helmet with a blunt fringe), with the face kept clear. Bun, high ponytail and locs take the short hair pulled back off the forehead, the braid a shorter swept fringe (`_hairline`), plus their own rows (`BUN`, `BRAID`, `LOCS`) or the ponytail's tail moved up 3 px. Hair only, carried to every frame like the ponytail. On the one looking-up frame (`jump`) they fall back to short, long or the ponytail. |
| Visor, sunglasses | A few pixels drawn on idle-1's head (`GEAR`), carried to every frame like the hair: same offset, same tilt on the swings, 2 px back and 1 px up on `jump` (`GEAR_UP`). An arm drawn back over the hair is drawn over the gear too (`gear_px`), the same whatever the hair. Gear, not body: the outline never changes (Eli, Dec 17, 4B). |
| Chin shadow | One row of the dark skin shade on the neck, right under the chin, so the head and neck don't read as one shape (`chin_shadow`, Eli). Shading only: no pixel of the body moves. Upright frames take the row where the skin narrows into the neck; the swings take idle-1's row turned with the head; the two dives have none. |

Which pieces and colors a player wears comes from her saved look (`mqLook` in `src/20-arena-drawing.js`; `docs/handoff.md`). Nobody under 18 wears the pro top or pro bottom.

Matches with Bare in them, and Bare's own screens, stay classic (Eli, 2026-12-04).

## Known art issues (not fixed: placeholder, no pixel edits)
- Fixed Dec 7 (art pass): the ponytail no longer hides the face on jump-rise, approach-penultimate, dive-flight and dive-sand; the ponytail sits 2 px higher on approach-penultimate and dive-flight; the bangs still cover the top of the face (`HAIR_FACE_CLEAR` in the builder; Eli kept approach-step-a as it was).
- Dive frames (dive-flight, dive-sand) reach the right edge of their cell, so the hand or foot can clip.
- Airborne frames (jump-rise, arm-cock, wind-up, swing frames, block, jump) sit left of the cell center, so players shift slightly when they leave the ground.
- From the Lily audit: approach-penultimate, run-6, follow-through-3 and block still have small shorts or tank fit issues.
- Eli's set and set-finish (human-made): on set-finish a hair pixel or two shows in the gap between the raised arms. The build draws the forearms in front of the hair (`SET_ARM_OVER_HAIR`). The tank, fitted to the old frames, left chest skin showing; since Dec 8 the build stretches it to the body's front outline on both (`TANK_REFIT`).
- The scrunchie and the tank's middle red were the same color in the templates; the build nudges the scrunchie key by 1 to tell them apart.
- Long hair (Dec 9): the fall turns with the head on the swing frames and is cut by the near arm on the pass and run frames. The pro bottom keeps a white stripe pixel on a few frames.
- No frames for brushing sand or holding a sign (retired). The game borrows hands-on-knees and hands-on-hips for those moments.
