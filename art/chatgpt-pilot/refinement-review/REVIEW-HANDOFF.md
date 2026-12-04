# Independent review handoff: atlas brush candidate

## Branch and provenance

- Branch: `codex/terra-atlas-refinement`; draft PR: https://github.com/pbcreed/Volleyball-Simulator/pull/21; starting commit: `82ca919cf99581377d7a5abcc433e68ef2d1dbf4` on `claude/upbeat-johnson-y143zo`.
- The upstream art branch has since advanced to `2bb860f443e64de00ce707df2ed9091796a99a52`, adding integration and clothing work. Its `master-atlas.png`, `master-atlas.json`, and `RULES.md` are unchanged relative to the starting commit. The candidate is not integrated into that newer work.
- Another independent draft, https://github.com/pbcreed/Volleyball-Simulator/pull/22, proposes a different candidate with overlapping poses. Its claims have not been independently verified in this handoff; compare the two explicitly before combining anything.

All paths below are relative to the repository root.

## Artifacts

- Approved original: `art/chatgpt-pilot/master-atlas.png`; index: `art/chatgpt-pilot/master-atlas.json`.
- Native candidate: `art/chatgpt-pilot/refinement-review/atlas-candidate.png`; index: `art/chatgpt-pilot/refinement-review/atlas-candidate.json`.
- Approved and candidate labeled 8× previews: `art/chatgpt-pilot/refinement-review/approved-8x-labeled.png` and `art/chatgpt-pilot/refinement-review/candidate-8x-labeled.png`.
- Before/after: `art/chatgpt-pilot/refinement-review/brush-before-after-8x.png`, `art/chatgpt-pilot/refinement-review/brush-before-after-match-sizes.png`, and `art/chatgpt-pilot/refinement-review/brush-before-after.gif`.
- Candidate animation gallery: `art/chatgpt-pilot/refinement-review/animation-gallery.html`. Individual GIFs in `art/chatgpt-pilot/refinement-review/candidate-animations/`: `approach.gif`, `attack.gif`, `brush-entry.gif`, `brush-sand.gif`, `celebration.gif`, `dejected.gif`, `dive.gif`, `idle.gif`, `pass.gif`, `ready.gif`, `run.gif`, `set.gif`, and `shuffle.gif`. Original sequence GIFs are in `art/chatgpt-pilot/refinement-review/animations/`.
- Per-frame decisions and exact names of all 55 unchanged poses: `art/chatgpt-pilot/refinement-review/frame-inventory.md`. Build, validation commands and more detail: `art/chatgpt-pilot/refinement-review/README.md`.
- Native source sheets: `art/chatgpt-pilot/poses-on-4png-master.png`, `art/chatgpt-pilot/poses-batch4-v2.png`, `art/chatgpt-pilot/poses-batch5-v2.png`, `art/chatgpt-pilot/poses-batch6-v1.png`, `art/chatgpt-pilot/poses-batch7-v1.png`, and `art/chatgpt-pilot/poses-batch8-v1.png`.

## Pose changes

- `brush-sand-1`: copied the approved `hands-on-knees` cell as the start pose to remove a visible upper-body jump when entering the brush. It differs from the original brush frame at 278 pixel locations, including alpha or color changes.
- `brush-sand-2`: started from that same approved crouch, copied and translated pixels from the original brush arm, thinned the outer arm line, and restored the approved shin and foot. It differs from the original at 303 pixel locations. Between the two candidate frames, changes are confined to the near-arm region.
- All other 55 named frames were deliberately left pixel-identical. Consult the inventory for each name and the reason it was retained.

## Verified technical results

- `validate.py` and the project's `check-poses.js` pass: 57 populated 48×48 cells in a 384×384 atlas, the five specified opaque colors and binary transparency, one-pixel margins, ground row 37, and unchanged empty cells. The edited cells have no enclosed transparent pixels or isolated pixels; their feet match the approved hands-on-knees reference. The labeled candidate sheet reproduces every cell at exact 8×.
- The approved original has SHA-256 `756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36`. A separate temporary rebuild from the six source sheets reproduced its RGBA pixels. The candidate build is repeatable and checks the source hash.
- The save/reload suite passed on desktop and phone with a temporary copy using localhost. The unmodified `npm test` failed to run here because Chrome blocked the test's `file://` URL (`ERR_BLOCKED_BY_ADMINISTRATOR`); this is not a passing result for the unmodified command.
- The readability tool captured 40 clips and built an unscored quiz against main at `ef17ae9`, with no page errors. Those clips show the existing game sprites, not this candidate. They are temporary artifacts and are not committed to this branch.

## Visual review and remaining uncertainty

**Observed review:** The original 57 poses were inspected at native size and exact 8×, and major sequences were examined as ordered filmstrips. The brush entry and revised frames were compared against the original and sampled in playback at nominal 20, 24 and 32-pixel idle heights. Other sequences were sampled in a playing gallery at those scales. GIFs use fixed 180 ms review timing; they do not establish production timing. A rejected brush splice with a broken shoulder was discarded.

**Artistic judgment, not a measured pass:** The revised brush appears to reduce the upper-body jump, but the arm movement is subtle at 20 px. The running passing legs can overlap, the spike cock/whip arms can merge, setting and blocking hands are small, and the prone dive's head appears relatively upright. The brush is a simplified two-frame sweep. The unedited poses were retained because more extensive reconstruction risked the approved identity; retaining them does not certify them as professional quality.

**In-game evidence:** No screenshots or playback recordings show this candidate in the game. The atlas is not wired into this branch's game renderer. No dressed or recolored candidate was tested in a match, and the blind readability quiz has no player score.

## Assignment and rule deviations to review

- The requested broad refinement did not resolve the known running, spike, hand and dive weaknesses; only two poses changed. The work should be treated as a limited draft, not a completed professional-quality pass over all animation problems.
- The approved master and its source sheets were not overwritten. The candidate does change two approved frame positions, as the assignment requests; it is a separate proposed derivative and is not an approved master. Its copying of a complete approved hands-on-knees cell and the 278/303 changed pixel locations are more extensive than a small local pixel tweak; whether this is the smallest effective correction requires independent judgment.
- Non-brush sequences were sampled rather than re-evaluated frame by frame after every brush edit. The record does not establish that every intermediate trial received the complete prescribed play-and-compare cycle. The 20/24/32 previews scale from a 32-pixel-tall idle, so crouched and prone frames are shorter than those labels.
- No game integration, in-game screenshot, candidate match recording, blind score, or final human artistic approval is included.

## Suggested next review

1. Compare the two brush poses with the approved hands-on-knees frame and the original motion, including the 20 px view. Judge whether the larger repositioning improves the movement and whether the arm reads as brushing rather than resting.
2. Assess the complete run, attack, set/block and dive sequences against real volleyball motion, particularly limb separation, hand placement and the neck-to-torso connection. Compare with the separate candidate in PR #22 before choosing a direction.
3. Preserve the master and palette; edit only copies of approved frames. Review timing and registration with the eventual dressed/recolored layers in the actual renderer, then conduct a blind match-size readability test before approval.
