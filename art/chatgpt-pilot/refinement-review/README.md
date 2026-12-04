# Atlas refinement candidate

This is a draft candidate, not a replacement for the approved master or an integration into the game. The unchanged source is `../master-atlas.png` and `../master-atlas.json` from art branch commit `82ca919cf99581377d7a5abcc433e68ef2d1dbf4`; the PNG's SHA-256 is `756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36`.

## What changed

The original brush poses move the head and upper body forward and down from `hands-on-knees`. To keep the transition steady, candidate `brush-sand-1` uses the approved hands-on-knees frame; `brush-sand-2` starts from that same frame and reuses a translated patch of the approved brush arm. A few pixels thin the arm's outer line and restore the approved shin and foot. The first splice trial was rejected for a broken shoulder; the revised arm was inspected and its doubled outline cleaned before retention. This moves 278 and 303 pixels respectively against the original brush frames, primarily because the approved head and torso were repositioned. The remaining 55 frames are pixel-identical. No base anatomy is generated.

## Review files

- `atlas-candidate.png` and `atlas-candidate.json`: 384×384 native candidate and index. The master files remain untouched.
- `candidate-8x-labeled.png`: every cell at exact nearest-neighbor 8×; labels are outside the cells.
- `brush-before-after-8x.png`, `brush-before-after-match-sizes.png` and `brush-before-after.gif`: original and candidate beside the approved foundation, including the brush-entry transition.
- `animation-gallery.html` plays the main sequence previews together. `candidate-animations/` contains all nine indexed sequences plus illustrative pass, set, celebration and brush-entry sequences. These use fixed review timing (180 ms per frame), not game timing. The 20/24/32 labels mean uniform scales based on a 32-pixel-tall idle; a crouch or dive is naturally shorter. The images use nearest-neighbor scaling. The `animations/` directory preserves the earlier original previews.
- `frame-inventory.md`: the decision for every named frame, including every unchanged frame.

## Review and limitations

The 57 original frames were inspected at native size and exact 8×; the run, attack, approach, idle, shuffle and dive sequences were also inspected as ordered filmstrips. The brush trial was compared with the approved foundation and original frames, adjusted, and the entry/brush sequence was played with the original and candidate at the three output scales. A second pass removed a doubled arm outline and restored the leg and foot under the moving arm. At 20 pixels the brushing gesture is subtle and can be hard to read. The two-frame motion is still a simplified brush rather than a detailed hand sweep.

The running cycle retains a compact passing-leg silhouette and the arm-cock/whip transition still has overlapping arm clusters. Small block and set hands, and the fairly upright head in the prone dive, also remain limitations. A stronger correction would require more extensive pose reconstruction; those approved pixels were kept rather than introducing a larger unverified change. The non-brush sequences were reviewed as filmstrips and sampled in a playing gallery at the three scales; they were not re-evaluated frame by frame after every brush edit. These previews do not establish how a dressed and recolored player will read in the actual match engine.

## Rebuild and validation

Requires Python 3 and Pillow, plus DejaVu Sans for the review labels:

```sh
python art/chatgpt-pilot/refinement-review/build-candidate.py
python art/chatgpt-pilot/refinement-review/build-previews.py
python art/chatgpt-pilot/refinement-review/validate.py
node art/chatgpt-pilot/tools/check-poses.js art/chatgpt-pilot/refinement-review/atlas-candidate.png
```

Rebuilding the atlas in a separate temporary directory from the six approved source sheets reproduced every RGBA pixel of the master. The candidate rebuild checks the approved master's SHA before editing. Validation checks 57 named 48×48 cells, five exact opaque colors, fully transparent background, unchanged unused cells, one-pixel margins, ground row 37, exact 8× preview pixels, and expected animation frame counts. It verifies that only the two named frames changed, that their feet match the approved foundation, their motion stays within the near-arm region and they have no enclosed transparent pixels or isolated pixels. The existing pose checker also passes all 57 populated cells. These checks do not judge anatomy, animation timing or style.

The save/reload suite passed on computer and phone with its game URL changed to localhost in a temporary copy of the test; the repository’s unmodified `npm test` cannot open its `file://` URL in this environment. The project readability capture completed 40 clips with no page errors, and its quiz page built, against main at `ef17ae9`. No one has scored that quiz. It uses the current game’s existing sprites, not this unintegrated atlas, so it cannot establish the candidate’s in-game readability.
