# Frame audit

Pixel deltas count native cell locations whose RGBA value changed. Moving a retained body part can change many locations even when its shape stays identical. The table follows the atlas manifest order.

| Cell | Frame | Decision | Changed pixels | Observation |
|---:|---|---|---:|---|
| 1 | idle-1 | Approved — leave unchanged | 0 | Neutral feet and relaxed hands give the breathing cycle a steady reference. |
| 2 | ready-1 | Approved — leave unchanged | 0 | The elbows rest in front of the hips. Bent knees carry the weight over the feet. |
| 3 | ready-2 | Approved — leave unchanged | 0 | The pelvis and head sink together into the deeper ready stance. Both soles hold. |
| 4 | pass | Anatomical refinement | 63 | Lengthened the low platform by three pixels at the hands. The joined forearms now clear the lead knee at 20 px. |
| 5 | pass-finish | Approved — leave unchanged | 0 | The straighter knees and lifted platform finish the pass. The feet hold as the body extends. |
| 6 | set | Approved — leave unchanged | 0 | The approved turned head fits between the hands. The open elbows prepare to receive the ball above the forehead. |
| 7 | set-finish | Approved — leave unchanged | 0 | The elevated wrists and straighter arms continue the setting motion with the face in view. |
| 8 | lunge | Approved — leave unchanged | 0 | A long back leg and braced forward knee distinguish the reach from a stationary pass. |
| 9 | stand | Approved — leave unchanged | 0 | The upright pelvis gives several actions a neutral end position. |
| 10 | approach-step-a | Approved — leave unchanged | 0 | The forward trunk and trailing arm sell acceleration. The longer stride reads before the plant. |
| 11 | approach-step-b | Approved — leave unchanged | 0 | The opposite arm comes forward as weight crosses onto the other foot. |
| 12 | approach-penultimate | Approved — leave unchanged | 0 | The lowered center of mass and the sweep behind the hips prepare the braking step. |
| 13 | approach-plant | Approved — leave unchanged | 0 | The feet gather under the crouch. The hands are low enough to swing through into takeoff. |
| 14 | jump-rise | Approved — leave unchanged | 0 | The upward reach and trailing feet connect the plant to the cocked arm. |
| 15 | arm-cock | Approved — leave unchanged | 0 | The rear elbow opens against the guide arm. A small gap behind the head defines the bow. |
| 16 | wind-up | Minor cleanup | 13 | Kept the leading left arm and drawn right elbow. Removed bright edge scraps and shortened the highlight under the head. |
| 17 | swing-whip | Animation continuity refinement | 42 | Raised the hitting wrist behind the crown as the elbow starts to lead. Darkened the dropping guide arm and strengthened the eye cue. |
| 18 | swing-contact | Minor cleanup | 10 | Kept the peak reach. Distinguished the forearm from the cheek and subdued the folded guide elbow. |
| 19 | follow-through-1 | Minor cleanup | 4 | Four tone changes carry the striking wrist across the near side of the face while retaining the head outline. |
| 20 | follow-through-2 | Approved — leave unchanged | 0 | The downward diagonal follows the forward strike and brings the wrist below the shoulder. |
| 21 | follow-through-3 | Approved — leave unchanged | 0 | The arm drops beside the thigh and finishes the fastest part of the swing. |
| 22 | follow-through-4 | Approved — leave unchanged | 0 | The arm rebounds slightly as the body uncurls into landing. A longer wrist trial weakened the connection to the forearm and was discarded. |
| 23 | landing | Approved — leave unchanged | 0 | Knee and hip flexion absorb the landing. The feet recover their width under the body. |
| 24 | poke | Approved — leave unchanged | 0 | The compact fist rises past the head. Its tall profile distinguishes the knuckle contact most clearly at 32 px. |
| 25 | roll-shot | Approved — leave unchanged | 0 | The softer wrist and forward hand describe a shallow arc over the ball. The difference from a poke is subtle at 20 px. |
| 26 | cut-shot | Approved — leave unchanged | 0 | The wrist folds across the forehead. Its lateral profile reads best alongside the roll. |
| 27 | block | Anatomical refinement | 30 | Opened the gap between the hands to the sky, offset the fingertips and clarified the near wrist. A small facial cue stays visible beneath the palms. |
| 28 | jump | Approved — leave unchanged | 0 | Kept the approved turned view. The extended legs and gap between the wrists read as a two-foot jump. |
| 29 | serve | Approved — leave unchanged | 0 | The leading arm tracks the toss with the hitting elbow back. Its reach separates it from the wind-up. |
| 30 | kneel | Approved — leave unchanged | 0 | The rear knee reaches the sand while the other foot supports recovery. The forward platform stays visible. |
| 31 | run-1 | Approved — leave unchanged | 0 | The first stride establishes near and far leg values and opposing arm swing. |
| 32 | run-2 | Approved — leave unchanged | 0 | The one-pixel lowering after initial contact gives compression without an ankle jump. |
| 33 | run-3 | Animation continuity refinement | 41 | Tapered the planted near ankle and folded the darker shin under its forward knee. Removed the spur behind the support leg. |
| 34 | run-4 | Approved — leave unchanged | 0 | The other stride reverses the leg values and arm swing, with the head tracking forward. |
| 35 | run-5 | Approved — leave unchanged | 0 | The opposite contact compresses by one pixel. The forward arm stays consistent with the adjacent frames. |
| 36 | run-6 | Animation continuity refinement | 34 | Folded the bright shin back from its advancing knee and lifted the toe clear of the dark support foot. Closed the planted foot outline. |
| 37 | dive-flight | Anatomical refinement | 428 | Re-angled the trailing legs and articulated the heels. Preserved the forward-looking head and extended platform, then registered the pose back to row 37. |
| 38 | shuffle-1 | Approved — leave unchanged | 0 | The first shuffle opens the feet beneath the ready chest. |
| 39 | shuffle-2 | Approved — leave unchanged | 0 | The feet close under the same shoulder position. The stance remains low at court size. |
| 40 | shuffle-3 | Approved — leave unchanged | 0 | The second opening uses the lower ready stance. The head follows that approved dip. |
| 41 | shuffle-4 | Approved — leave unchanged | 0 | The second closure finishes the weight transfer before the wider phase returns. |
| 42 | idle-2 | Approved — leave unchanged | 0 | The one-pixel rise gives the standing pose an inhale. The feet keep their ground contacts. |
| 43 | idle-3 | Approved — leave unchanged | 0 | The blink occurs on the raised breath. A short review hold keeps it from reading as a second dip. |
| 44 | idle-4 | Approved — leave unchanged | 0 | The head and shoulders settle to neutral. The repeated resting silhouette closes the loop quietly. |
| 45 | celebrate-1 | Approved — leave unchanged | 0 | The crouch beneath the fists gives the jumping celebration a clear anticipation. |
| 46 | celebrate-2 | Approved — leave unchanged | 0 | The arms form a V around the approved turned head. Pointed feet and raised fists read as a release. |
| 47 | fists-up | Approved — leave unchanged | 0 | The bent elbows and closed hands frame the face. The gesture reads against the planted stance. |
| 48 | high-five | Approved — leave unchanged | 0 | The open hand reaches upward on one diagonal with the side of the face visible. |
| 49 | hands-on-knees | Approved — leave unchanged | 0 | The hands rest at the knees. The forward lean and planted feet supply the reference for both brushing frames. |
| 50 | brush-sand-1 | Animation continuity refinement | 282 | Used the approved hands-on-knees head, trunk and stance. The hand starts close to the near knee. |
| 51 | brush-sand-2 | Animation continuity refinement | 288 | Held the head, hips and soles in registration with the preceding frame. Extended the near arm down and outward and separated the moving hand with light. |
| 52 | hands-on-hips | Approved — leave unchanged | 0 | Both elbows widen the silhouette. The upright hold distinguishes it from fatigue. |
| 53 | hold-sign | Approved — leave unchanged | 0 | The hands meet in front of the chest. The game can supply the sign in the space above them. |
| 54 | point | Anatomical refinement | 53 | Bent the elbow, narrowed the wrist and extended a single index. The far arm hangs at rest. |
| 55 | dejected-1 | Approved — leave unchanged | 0 | The lowered gaze and slack shoulders communicate the reaction in the approved upright posture. |
| 56 | dejected-2 | Approved — leave unchanged | 0 | A small head drop continues the reaction. A deeper bow would change the approved direction. |
| 57 | dive-sand | Anatomical refinement | 372 | Lowered the chest and reach so the body weight settles onto the sand. Preserved the closed-eye expression and reshaped the feet at touchdown. |
