# Pose tool (stick figure for mannequin frames)

`index.html` is a standalone page: open it in a browser (also published as a claude.ai artifact). It is **not** part of the game build, loads nothing from the game and never touches `localStorage['eli-career']` (it keeps only a draft under `pose-tool-draft-3`).

Eli poses a stick figure over the approved mannequin frame and exports a PNG (what the pose looks like) and a JSON (exact joint coordinates). Workers use both as the reference when they fix or create a mannequin frame. The tool does not draw bodies: the body still comes from the atlas (see AGENTS.md, Rules for the art).

## Using it
- Drag joints: head, shoulders, elbows, wrists, hips, knees, ankles. Limb lengths are locked (the **Body proportions** box, unlocked only on purpose). Wrists and ankles reach with the bend side kept; a hip moves the whole figure; a shoulder leans the body.
- **Limb depth**: each arm and leg is `front` or `behind` the body (near limbs light blue, far limbs dark blue), for the three-quarter view facing right.
- **Overlay**: pick any atlas frame to show underneath at adjustable opacity. The atlas is embedded; load another PNG with the same 8x8 grid of 48x48 cells if needed.
- **Timeline**: new (copy of this), duplicate, delete, reorder, rename, onion skin, play.
- **Export**: PNG (all frames or this one), JSON, both. Ctrl/Cmd+Z undoes.

After the atlas changes, run `node tools/pose-tool/build.js` to re-embed it.

## JSON format (`pose-tool/1`, the one definition)
```
{ "format": "pose-tool/1", "cell": 48, "ground": 38, "facing": "right",
  "rig": { "spine":10, "neck":7, "headR":5.5, "upperArm":5, "foreArm":5, "thigh":4.5, "shin":4.5, "shoulderOff":1.5, "hipOff":1, "turn":-1 },
  "frames": [ { "name": "block", "ref": "idle-1",
      "layer": { "armNear":"front", "armFar":"behind", "legNear":"front", "legFar":"behind" },
      "joints": { "head":[x,y], "chest":[x,y], "pelvis":[x,y],
                  "shoulderNear":..., "shoulderFar":..., "elbowNear":..., "elbowFar":..., "wristNear":..., "wristFar":...,
                  "hipNear":..., "hipFar":..., "kneeNear":..., "kneeFar":..., "ankleNear":..., "ankleFar":... },
      "pelvis": [x,y], "angles": { ... } } ] }
```
- Coordinates are pixels inside one 48x48 atlas cell: origin top left, y down, decimals allowed. `ground` is the y of the ground line (feet end on row 37). `head` is the head's center (radius `rig.headR`).
- `ref` is the atlas frame shown underneath. `angles` (radians, 0 = pointing down) only exist so the file can be re-imported; workers read `joints`.
- `rig.turn`: -1 (default) = body turned slightly toward the viewer like the mannequin (far shoulder and hip sit 1-1.5 px ahead of the near ones); 1 = turned away.
- Default proportions are measured from `idle-1` (about 32 px tall).
