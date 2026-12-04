# Independent review handoff

Branch `codex/mannequin-atlas-refinement` started at `ef17ae9329e40b398282d1ca636a3fb1d809bdbd` on main. The frozen review snapshot is `8af78391a8613912c9d1ce5e0b05a0c10498bb46`. [Draft PR #22](https://github.com/pbcreed/Volleyball-Simulator/pull/22)

## Files

All relative paths below start at `art/mannequin-review/`.

| Deliverable | Path |
|---|---|
| Approved master | `art/chatgpt-pilot/master-atlas.png` on art revision `82ca919`. The byte-identical copy on this branch is [source/approved.png](source/approved.png). |
| Native candidate and frame map | [candidate.png](candidate.png) · [atlas.json](atlas.json) |
| Labeled 8× proof | [candidate-8x-labeled.png](candidate-8x-labeled.png) |
| Comparison sheets | [comparison.png](comparison.png) for the 13 edits · [comparison-all.png](comparison-all.png) for all 57 |
| Interactive animation review | [review.html](review.html) |
| Exact changes and audit | [pixel-edits.json](pixel-edits.json) · [frame-audit.md](frame-audit.md) |
| Complete offline package | [mannequin-atlas-review.zip](mannequin-atlas-review.zip), including the runnable game at `match.html`, height selector at `playtest.html` and blind quiz at `readability/index.html` inside the ZIP |

**Animation paths.** Each of the following files is in [animations/](animations). `approach.gif`, `block.gif`, `brushing-sand.gif`, `celebration.gif`, `cut-shot.gif`, `dejection.gif`, `dive.gif`, `fatigue.gif`, `fists-up.gif`, `hands-on-hips.gif`, `high-five.gif`, `hold-sign.gif`, `idle.gif`, `jump.gif`, `landing.gif`, `lunging.gif`, `passing.gif`, `point.gif`, `poke.gif`, `ready-stance.gif`, `roll-shot.gif`, `running.gif`, `serve.gif`, `setting.gif`, `shuffling.gif`, `spike.gif`.

**Match evidence.** Each row gives the full viewport, native court and actual playback.

| Layout and standing height | Screen | Court | Playback |
|---|---|---|---|
| desktop · 20 px | [matches/desktop-20.png](matches/desktop-20.png) | [matches/desktop-20-court.png](matches/desktop-20-court.png) | [matches/desktop-20.webm](matches/desktop-20.webm) |
| desktop · 24 px | [matches/desktop-24.png](matches/desktop-24.png) | [matches/desktop-24-court.png](matches/desktop-24-court.png) | [matches/desktop-24.webm](matches/desktop-24.webm) |
| desktop · 32 px | [matches/desktop-32.png](matches/desktop-32.png) | [matches/desktop-32-court.png](matches/desktop-32-court.png) | [matches/desktop-32.webm](matches/desktop-32.webm) |
| phone · 20 px | [matches/phone-20.png](matches/phone-20.png) | [matches/phone-20-court.png](matches/phone-20-court.png) | [matches/phone-20.webm](matches/phone-20.webm) |
| phone · 24 px | [matches/phone-24.png](matches/phone-24.png) | [matches/phone-24-court.png](matches/phone-24-court.png) | [matches/phone-24.webm](matches/phone-24.webm) |
| phone · 32 px | [matches/phone-32.png](matches/phone-32.png) | [matches/phone-32-court.png](matches/phone-32-court.png) | [matches/phone-32.webm](matches/phone-32.webm) |

## Editorial decisions

The stated reasons are artistic judgments. Changed-pixel counts are measured native RGBA differences.

| Pose | Pixels | Reason |
|---|---:|---|
| pass | 63 | Lengthened the low platform by three pixels at the hands. The joined forearms now clear the lead knee at 20 px. |
| wind-up | 13 | Kept the leading left arm and drawn right elbow. Removed bright edge scraps and shortened the highlight under the head. |
| swing-whip | 42 | Raised the hitting wrist behind the crown as the elbow starts to lead. Darkened the dropping guide arm and strengthened the eye cue. |
| swing-contact | 10 | Kept the peak reach. Distinguished the forearm from the cheek and subdued the folded guide elbow. |
| follow-through-1 | 4 | Four tone changes carry the striking wrist across the near side of the face while retaining the head outline. |
| block | 30 | Opened the gap between the hands to the sky, offset the fingertips and clarified the near wrist. A small facial cue stays visible beneath the palms. |
| run-3 | 41 | Tapered the planted near ankle and folded the darker shin under its forward knee. Removed the spur behind the support leg. |
| run-6 | 34 | Folded the bright shin back from its advancing knee and lifted the toe clear of the dark support foot. Closed the planted foot outline. |
| dive-flight | 428 | Re-angled the trailing legs and articulated the heels. Preserved the forward-looking head and extended platform, then registered the pose back to row 37. |
| brush-sand-1 | 282 | Used the approved hands-on-knees head, trunk and stance. The hand starts close to the near knee. |
| brush-sand-2 | 288 | Held the head, hips and soles in registration with the preceding frame. Extended the near arm down and outward and separated the moving hand with light. |
| point | 53 | Bent the elbow, narrowed the wrist and extended a single index. The far arm hangs at rest. |
| dive-sand | 372 | Lowered the chest and reach so the body weight settles onto the sand. Preserved the closed-eye expression and reshaped the feet at touchdown. |

**Deliberately retained, 44 poses.** `idle-1`, `ready-1`, `ready-2`, `pass-finish`, `set`, `set-finish`, `lunge`, `stand`, `approach-step-a`, `approach-step-b`, `approach-penultimate`, `approach-plant`, `jump-rise`, `arm-cock`, `follow-through-2`, `follow-through-3`, `follow-through-4`, `landing`, `poke`, `roll-shot`, `cut-shot`, `jump`, `serve`, `kneel`, `run-1`, `run-2`, `run-4`, `run-5`, `shuffle-1`, `shuffle-2`, `shuffle-3`, `shuffle-4`, `idle-2`, `idle-3`, `idle-4`, `celebrate-1`, `celebrate-2`, `fists-up`, `high-five`, `hands-on-knees`, `hands-on-hips`, `hold-sign`, `dejected-1`, `dejected-2`.

## Verified results

All 57 source cells matched their original six native sheets. Replaying the edit record reproduced the candidate with 1,660 changed pixel locations. The 48 × 48 grid, transparent margins, five-color palette, binary alpha and row-37 ground passed. All 26 sequences completed normal and quarter-speed loops. Stepping through 121 entries covered every pose at 20, 24 and 32 pixels. Desktop and mobile Chromium recorded six real Simulator matches. Save reload, Clover export/import, block coaching and block timing passed. All 40 blind quiz clips played to completion. [Technical results](validation.md) · [Final save check](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47264345813) · [Final capture and quiz checks](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47262576110)

**Earlier failures.** The first phone court-only crops captured controls, and a CI preview step failed because Pillow was unavailable. The capture now exports the actual court canvas, and the optional preview step was removed. The corrected workflow passed.

## Artistic judgment, open questions and scope

My estimate is 8/10 at 24–32 pixels and 7/10 at 20 pixels. The 9/10 target remains open. Small wrist contacts can look alike, gray teammates can overlap at the net, and hand-to-ball alignment varies with the experimental height. The ready and stride bob combines atlas movement with renderer movement. A blind human score and dressed-layer fit remain unverified.

No known applicable S1–S11 violation. The approved labeled reference came from the repository baseline in PR #21 because a separate chat attachment was unavailable. Phone coverage used an emulated touch viewport. Some poses, including the fourth follow-through and dejection, have no distinct match cue and were assessed in the viewer. Review-loop timings were chosen for inspection. The isolated match uses the actual engine timings.

## For the next reviewers

**AI reviewer.** Run `python art/mannequin-review/validate.py` with Pillow. Independently compare the 13 edit masks against the source, especially the clear space between the shins in run-6, then cross-check the cells in the full comparison sheet.

**Human artist.** Take the blind quiz before opening labeled sheets. Watch a phone recording at its intended size. Then scrub wind-up → whip → contact to check which shoulder leads, run-3 versus run-6 for support-foot alternation, and flight → sand for weight transfer. Judge the wrist contacts separately from ball flight and helper cues. Record the pose, height and frame where a gesture becomes ambiguous.
