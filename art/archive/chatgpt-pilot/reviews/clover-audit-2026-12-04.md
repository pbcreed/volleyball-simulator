# Clover layers: audit (2026-12-04)

Reviewed by Claude on the 50 live atlas frames: ChatGPT's ponytail, tank and shorts stacked on the master body (`characters/clover-atlas.png`). Each finding says whether it was **measured** (a script over the pixels) or **seen** (by eye at 6×). The 7 retired frames (celebrate ×2, brush-sand ×2, hold-sign, dejected ×2) are not audited.

## Fixed in code (no redrawing)

| Frame(s) | Bug | Fix |
|---|---|---|
| arm-cock, wind-up, swing-whip, serve | The ponytail hid the elbow of the hitting arm drawn back behind the head (measured: 27–36 body pixels covered), so the bow-and-arrow didn't read | Z-order rule in `tools/stack-layers.py`: a covered patch drawn in the body's light (near) shades goes over the hair, with its outline |
| approach-step-a, approach-penultimate, run-1, run-2, run-3, landing, dive-flight | Same: the near arm or shoulder disappeared under the ponytail | Same rule |
| approach-step-b, run-4, run-5, run-6, pass, high-five, follow-through-4 | The ponytail covers the FAR arm (darker shades) | Correct as it is; the rule leaves these alone |
| idle-2, idle-3, idle-4, stand | Torso pixel-identical to idle-1, but the shorts were drawn 2–3 rows longer and the tank 1 row longer (measured: shorts 62–63 px vs 41), so the idle loop flickered | Locked to idle-1's tank and shorts (`LOCK` in `stack-layers.py`) |

## Needs ChatGPT (layer redraws)

| Frame | Bug | Fix |
|---|---|---|
| approach-penultimate | The tank sits on the hips (rows 27–32 only): the leaning torso above is bare and red tank pixels lie over the shorts (seen and measured) | Tank on the whole leaning torso from the neckline down to the waistband; no tank below the waistband |
| run-6 | Tank runs 2 rows over the shorts on the near hip; the front leg's shorts are 1 px wide (measured: 35 px vs 48–57 in the other runs) | Waistband at the same height as run-5; both short legs to the same length as run-5 |
| follow-through-3 | The arm across the chest leaves only the back strip of tank (seen) | Tank visible 1–2 px in front of and behind the arm, as in the 11 fixed poses |
| block | Tank broken into fragments around the near arm (seen) | Same as follow-through-3 |
| set | Shorts much longer and wider than every other frame (seen; 60 px vs 41 in idle) | Shorts to the upper thigh, as in set-finish |
| all | 1–3 single-pixel gaps per frame (measured) | Fill them; invisible at match size, low priority |

## Body edits (approved by Eli, 2026-12-04, and done)

| Frame | Bug | Fix |
|---|---|---|
| set, set-finish, jump | The front-facing head has no eyes, so the face is a blank oval under the fringe (it's blank on the gray body too) | Done: two 1×2 dot eyes (like the side view's eye), high on the face so they read as looking up, in `poses-on-4png-master.png` cells 6–7 and `poses-batch4-v2.png` cell 6 |
| hands-on-knees | The forearm and the thigh share one outline and merge into one shape (seen on the gray body) | Done: a 1 px light gap through the outline cluster where hand meets knee, and a highlight on the hand (`poses-batch7-v1.png` cell 6). Subtle once dressed |

## Small, optional

| Frame(s) | Bug | Fix |
|---|---|---|
| run-4, run-5, run-6, follow-through-4 | The hair's top outline sits 1 px above the redrawn head: a doubled dark line on the crown (seen) | Per-frame hair offset 1 px lower, or let the hair outline replace the head outline |

## Checked and consistent

Tank stripe: on the front half of the chest in every frame that shows the chest (measured; none on the back). Point and dive-sand show no stripe, correctly (the chest faces away or down). Ponytail attachment: the same piece at the head point in every side view; on dives and the lunge it follows the head because it moves with it. Shorts length in the run loop: 48–57 px except run-6 (above).

## Layer order (Z-index) per pose group, back to front

The body sheet carries both arms. The game stacks body, shorts, tank, hair; these rules say what must end up on top.

| Group | Frames | Order | Must hold |
|---|---|---|---|
| Standing side views | idle, stand, ready, shuffle, run, approach, landing, pass, pass-finish, point, hands-on-hips, hands-on-knees | far arm → body → shorts → tank → ponytail → near arm | Clothes leave every arm pixel transparent; the near arm goes over the ponytail where they meet (runs 1–3, approach-step-a, landing) |
| Overhead attacks and shots | jump-rise, arm-cock, wind-up, swing-whip, swing-contact, follow-through 1–4, poke, roll-shot, cut-shot, serve, block | far arm → body → shorts → tank → ponytail → hitting (near) arm | The drawn-back elbow and the hitting arm stay over the ponytail and the back of the head; the arm pointing at the ball (far) stays under the tank's front edge |
| Front-facing | set, set-finish, jump | ponytail → body → shorts → tank → fringe → hands and arms | The ponytail shows only beside the head; hands and forearms above the head go over the fringe |
| Low and horizontal | lunge, kneel, dive-flight, dive-sand | far arm → body → shorts → tank → ponytail → near arm | The tank's hem goes over the shorts' waistband by at most 1 row; the near arm reaching forward goes over everything |
| Gestures | fists-up, high-five | far arm → body → shorts → tank → ponytail → near arm | A hand resting on the body goes over the tank |

How the game can follow these without hand masks: the gray body already marks near limbs with its two light shades and far limbs with its two dark ones, which is the test `stack-layers.py` uses. When layers are stacked in the game, the same test can run once per frame and be cached.
