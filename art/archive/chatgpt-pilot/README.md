# ChatGPT sprite pilot

A test of whether ChatGPT can draw the game's characters as layers (body, top, shorts, hair) that the game stacks and recolors. Nothing here is used by the game yet. Eli approves before anything changes in `game/index.html`.

## Files

| File | What |
|---|---|
| `chatgpt-sprite-3.png`, `chatgpt-sprite-4.png` | ChatGPT's style reference sprites (48×48, 14 colors). 4 is the later version: dot eyes, V collar. |
| `mannequin-1x.png`, `mannequin-8x.png` | The first gray mannequin, traced from sprite 3 with a bald head. The clothes pilot was drawn on it. |
| `layout-guide.png` | The 4×2 sheet layout: 192×96 pixels, 48×48 cells. |
| `clothes-pilot-1.png`, `-combos.png` | ChatGPT's first clothes sheet and every combination stacked and recolored by code. |
| `poses-batch1-v1.png` … `-v3.png`, reviews | Pose mannequins, batch 1 (ready, pass, set, lunge). v3 is approved. |
| `poses-batch2-v1.png`, `-v2.png` | Batch 2 (attack approach). v2 is approved: reshaded to match batch 1, no holes. |
| `poses-batches1-3.png` | Combined sheet, batches 1–3 (24 cells, 192×288). |
| `bases-draft.png`, `-preview.png` | Draft base bodies made from ChatGPT's master idle by code (row and column edits): adult female and male (short, average, tall, lean, sturdy), teen female and male (short, average, tall) and kid (short, average, tall). 5×4 grid of 48×48 cells, in that order. Their 9–13 "holes" are the gaps between arms and hips and between the legs. Awaiting Eli. |
| `poses-on-4png-master.png` | The same 24 frames re-mastered on 4.png: every frame moved 2 px right (best fit), idle kept as ChatGPT drew it, so every frame shares one style. Approved. | Highlights on the set and set finish (cells 6–7) were toned down to 15% (they were 61% and 55%); batch 3 (cells 18–24) was lit to 13% (`tools/rig/lit.js`, `master3.js`).
| `poses-draft/` | Draft: the 8 female bases fitted into all 24 master poses by code (`tools/pose-bases.js`: height rows and one build column, below the head only). One sheet per base plus `preview.png`. Not approved. When a taller base would push raised arms off the top, the arms above the head get one row shorter instead. |
| `poses-batch4-v1.png`, `poses-batch4-v2.png` | Batch 4 (poke, roll shot, cut shot, block, jump, serve, kneel). v1 is ChatGPT's polish of Claude's draft; v2 is v1 with Claude's fixes (block rebuilt; jump turned to camera, toes pointed). v2 approved. |
| `poses-batch5-v1.png`, `poses-batch5-v2.png` | Batch 5 (run ×6, dive in flight). Strides are master 10 and 11 (and 1 px lower); passing frames have hand-drawn legs. v1 is ChatGPT's polish; v2 is Claude's draft with ChatGPT's cell 4. v2 approved. |
| `poses-batch6-v1.png` | Batch 6 (shuffle ×4, idle 2–4), made from master frames only (ready legs spread or closed; idle breathing and a blink). No ChatGPT pass. Approved. |
| `poses-batch7-v1.png` | Batch 7 (celebrate ×2, fists up, high five, hands on knees, brushing sand ×2). Claude's draft on master bodies, no ChatGPT pass; brushing is crouched and bent forward; the jumping celebration is turned; celebrations have happy (^) eyes (`tools/rig/faces.js`, `fixes.js`). Approved. |
| `poses-batch8-v1.png` | Batch 8 (hands on hips, holding a sign, pointing, dejected ×2, dive on the sand; cell 8 empty). Claude's draft on master bodies, no ChatGPT pass; dejected stands upright looking down; the dive on the sand has shut eyes. Approved. All 34 missing frames now exist. |
| `master-atlas.png`, `master-atlas.json` | The master atlas: 50 master-body frames (master cells 1–24 without cell 17, which repeats cell 1, plus batches 4–8; 7 retired frames keep their slot, left empty: celebrate ×2, brushing sand ×2, holding a sign, dejected ×2) in one 384×384 sheet, 8×8 cells of 48×48, facing right, ground row 37. The JSON names each frame, gives its position and source cell, and groups the animations. Rebuild with `node art/chatgpt-pilot/tools/build-atlas.js`. |
| `characters/clover-preview-atlas.png` | Quick preview: Clover's look, 4.png (its ponytail and scrunchie copied pixel for pixel onto every side-view head; red tank, navy shorts; barefoot, so no knee sleeves or shoes) dressed onto all 57 atlas frames by code, same layout as `master-atlas.png`. Made by `node art/chatgpt-pilot/tools/dress.js`. Clothes follow a line down the torso (fixed torso length): tank from below the neck to the waist with a white chest stripe, shorts from the waist onto both thighs; arms behind an inner outline stay bare. Still rough where an arm is drawn into the torso with no inner line (pass, ready, shuffles) and on turned heads (hair cap, no ponytail); no visor. Temporary: ChatGPT's layers replace it. Not approved. |
| `PROMPTS-clover-layers.md` | ChatGPT prompts for Clover's real layers (4.png's look) on the master atlas: ponytail hair (3 head views), tank top and shorts (one sheet per atlas row), in template colors. Not started. |
| `pieces/hair/ponytail.png`, `pieces/top/tank/master-r1.png`, `pieces/shorts/short/master-r1.png`, `pieces/review-r1.png` | ChatGPT's first Clover layers (branch `chatgpt/clover-layers`): 4.png's ponytail in 3 head views, tank and shorts on atlas row 1. Clean palette, nothing past the body, no loose pixels. Hair, shorts and the set frames look right; on ready-1, ready-2 and pass the tank shrinks to straps (the torso shows as skin). Review stacks them on the body at 6x and match size. Awaiting Eli. |
| `bodies/<base>.png` | The 8 female bases (adult short, average, tall, lean, sturdy; teen short, average, tall) on all 50 atlas frames, made from the master atlas by `tools/fit-bases.js` with the same height and build edits as the `poses-draft/` sheets (still drafts, not approved). The sturdy base's dive-sand touches the right cell edge. |
| `pieces/review-r1-bases.png` | ChatGPT's row 1 tank and shorts fitted to all 8 female bases by code, with the ponytail on each head. |
| `characters/clover-atlas.png`, `characters/clover-<base>.png` | Clover dressed in ChatGPT's layers on all 50 frames: on the master body, and on each of the 8 female bodies (layers fitted by `tools/fit-bases.js`). Same layout as `master-atlas.png`. Rebuild with `python3 art/chatgpt-pilot/tools/stack-layers.py`. Awaiting Eli. |
| `pieces/top/tank/`, `pieces/shorts/short/` | ChatGPT's tank and shorts: `master-r1.png` … `-r8.png` as drawn (one sheet per atlas row), `master.png` the same in atlas layout, `<base>.png` fitted to each female body. Clean palette, nothing more than 2 px past the body, 0–3 single-pixel gaps per frame. Weak spot: side views with an arm hanging in front of the torso (ready, pass, shuffles, hands on knees, brushing sand, dive in flight) show little tank. |
| `reviews/clover-audit-2026-12-04.md` | Frame-by-frame audit of Clover's layers: what was fixed in code (near arm over the ponytail, idle loop locked), what needs ChatGPT, what needs a body edit, and the layer order per pose group. |
| `pieces/review-all-bases.png` | 14 frames on all 8 female bodies, stacked. |
| `rally-sim.html` | Rally simulation driven by the game's own match engine: six real matches recorded from `simMatch` in `game/index.html` (rec, competitive, pro, beginner, men and women, one mismatch), played back with the master atlas. Every serve type, pass quality, set, attack (swing or shot and its direction), block, dig, dive, joust, error and side switch comes from the engine's rally events; the ticker shows the engine's own rally text. Net height follows the match (2.43 m men, 2.24 m women). Buttons: match, pause, speed, frame names, gray or team colors. Opens offline. Re-record with `node art/chatgpt-pilot/tools/record-matches.js` (writes `engine-matches.json`; the game file is not changed, a temporary copy exposes the engine), then rebuild with `tools/build-atlas.js`. A pose test, not part of the game. |
| `poses-batch4-claude.png` … `poses-batch8-claude.png`, `poses-batches4-8-claude-preview.png` | Draft: batches 4–8 made by Claude with code instead of ChatGPT. Shots, serve and dives edit master frames; the rest use a rig (idle head and shoulders, drawn torso and limbs in the master shades). `tools/rig/` makes them (`MASTER_JSON=master.json node tools/rig/sheets.js <outdir>`). Not approved. |

## Template colors

The outline is `#1b2340`. Each layer is drawn in one set of colors, and code swaps them for the player's colors.

| Layer | Colors |
|---|---|
| Skin | `#ffc18d` `#e59a69` `#ac6949`, eye white `#f7f3e8` |
| Base sports bra and briefs | `#46516e` `#303957` |
| Tops (team color) | `#f46a55` `#d8463b` `#8e3039`, trim `#f7f3e8` |
| Shorts | `#46516e` `#303957`, stripe `#f7f3e8` |
| Hair | `#ac6949` `#814a36` `#57332d` `#38232b`, scrunchie `#d8463b` |

## Tools (Node + Playwright, run from the repo root after `npm install`)

| Command | Does |
|---|---|
| `node art/chatgpt-pilot/tools/check-clothes.js <sheet.png> <out>` | Checks a clothes sheet (scale, off-palette colors, pixels outside the body) and saves `<out>-combos.png` |
| `node art/chatgpt-pilot/tools/check-coverage.js <sheet.png>` | Base garment showing past tops and shorts; holes and loose pixels in hair |
| `node art/chatgpt-pilot/tools/review.js <sheet.png> <out.png> <labels.json>` | Labeled review picture of a pose sheet (labels: `[["name","PASS","note"], ...]`) |
| `node art/chatgpt-pilot/tools/check-poses.js <sheet.png>` | Pose sheets: off-palette colors, holes, loose pixels, ground row 37, cell edges, size against the master idle. Node only, no install. |
| `node art/chatgpt-pilot/tools/pose-bases.js <master.json> <out.json>` | Fits the female bases into every master pose (find the head, then change height and build below it). |
| `node art/chatgpt-pilot/tools/fit-bases.js [layer.png outdir]` | Fits the master atlas (or a 384×384 layer drawn on it) to the 8 female bases: same row and column edits as `pose-bases.js`, all 57 frames. No arguments: writes `bodies/`. Node only. |
| `python3 art/chatgpt-pilot/tools/stack-layers.py` | Stacks the hair, tank and shorts on the master and the 8 female bodies (near arm drawn over the ponytail, judged by the body's light shades; idle 2–4 and stand wear idle-1's clothes), prints per-frame checks (palette, past the body, gaps, loose pixels), writes the dressed atlases and a review picture. Needs Pillow. |
| `node art/chatgpt-pilot/tools/enlarge.js <in.png> <out.png> [8]` | Enlarged copy for reviews. Node only. |
| `px.js`, `mk.js`, `rend.js` | Rebuild the first mannequin: `px.js chatgpt-sprite-3.png tools/h.json`, then `mk.js`, then `rend.js` |

## Decisions so far

- Retired, too little detail fits in 48 px: brushing sand, dejected, holding a sign, both celebrations (the game shows the turned jump for a celebration). Their atlas slots stay empty so the clothing sheets keep lining up. (Eli, 2026-12-04)

- ChatGPT does the drawing; the engine stacks, recolors and plays the frames. (Eli, 2026-12-03)
- ChatGPT's slimmer redrawn idle (`poses-batch1-v2.png`, cell 1) is the master body for the poses.
- The set and set finish turn toward the camera so the head stays visible. Those frames need front-view clothing and hair. (Eli, 2026-12-03)

- Clover's look is 4.png (`chatgpt-sprite-4.png`), barefoot. (Eli, 2026-12-04)
- Two sizes: 32 px match sprites, plus detailed 64×64 portrait icons. (Eli, 2026-12-03)

## Portrait template colors (up to 4 shades)

| Layer | Colors, light to dark |
|---|---|
| Skin | `#ffe0bf` `#ffc18d` `#e59a69` `#ac6949` |
| Eyes | white `#f7f3e8`, iris `#4a2c22` (recolored), shine `#ffffff` |
| Tops | `#ff9a85` `#f46a55` `#d8463b` `#8e3039`, trim `#f7f3e8` |
| Hair | `#c98a5f` `#ac6949` `#814a36` `#57332d` `#38232b` |
| Headwear | `#7fb0f0` `#3a7bd5` `#22508f` (recolored) |

## Pose batches (56 frames)

| # | Frames |
|---|---|
| 1 | ready ×2, pass, pass finish, set, set finish, lunge |
| 2 | approach step A, step B, penultimate, plant, rise, cock, big wind-up |
| 3 | whip, contact, swing ×3, swing, landing |
| 4 | poke, roll shot, cut shot, block, jump, serve, kneel |
| 5 | run ×6, dive in flight |
| 6 | shuffle ×4, idle frames 2–4 |
| 7 | celebrate ×2, fists up, high five, hands on knees, brushing sand ×2 |
| 8 | hands on hips, holding a sign, pointing, dejected ×2 (bent over), dive on the sand |
