# Touch coaching prototypes

Open [touch-coaching.html](touch-coaching.html) in a browser with the `assets/` folder beside it. Choose a touch, change the situation or the sample player’s ability, and make a call or delegate. **Try another choice** resets the same situation for comparison.

| Touch | What the prototype exercises | Where it could connect to the game |
| --- | --- | --- |
| Serve | Pick a target and a learned serve. | `rally()` before serve type, target, placement and reception resolve. |
| Receive | Hold base, step in or call the seam. | `rally()` before the pass result. The movement choices need a gameplay design. |
| Set | Bump set, learned hand or jump set, or attack on two from a tight pass. | `attack()` before the setter commits to a contact. Keep the existing handling and set quality checks. |
| Attack | Pick from the hitter’s learned swings and placed shots. | `attack()` before the initial shot direction is committed, with the existing block-read and defense logic still active. |
| Dig | Hold base, cover short or deep, or use a learned tomahawk on a hard ball. | `attack()` before the dig resolves. Coverage choices need a gameplay design. |

The court, delegation choices and contact paths are scripted for review. Tests of actual timing, eligibility, and odds belong in each future engine integration. This page runs by itself and has no access to career data or saves.

The palette and typography follow the v107 clean style. The court and generic player sprites were rendered from the game at [revision 8c738bc](https://github.com/pbcreed/Volleyball-Simulator/commit/8c738bc1d7fb3e265a71427843d0d9aabb11247e).
