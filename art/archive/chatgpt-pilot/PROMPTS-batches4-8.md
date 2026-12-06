# ChatGPT prompts: pose batches 4–8

Do one batch per chat message. For each one, attach `RULES.md` and `poses-on-4png-master.png`. When ChatGPT returns the PNG, give it to Claude: Claude runs `check-poses.js`, reviews it, and fits the result to the 8 female bases.

Master cell numbers (4 across, counted left to right, then top to bottom):
1 idle · 2–3 ready · 4 pass · 5 pass finish · 6 set · 7 set finish · 8 lunge ·
9 idle · 10 step A · 11 step B · 12 penultimate · 13 plant · 14 rise · 15 cock · 16 big wind-up ·
17 idle · 18 whip · 19 contact · 20–22 swing · 23 swing · 24 landing

Every batch is a 192×96 PNG: 4×2 cells of 48×48. Cell 1 is a pixel-for-pixel copy of master cell 1. Cells 2–8 are the new frames.

---

## Shared opening (paste first, every time)

```
Follow the attached RULES.md. Strict: S1–S11.
The attached poses-on-4png-master.png is the approved master. Never change it.
Every new frame starts as a COPY of the master cell I name, then EDIT only what must move. Never draw a body from scratch.
Output: one PNG, 192×96, 4×2 cells of 48×48, 1 art pixel = 1 pixel (or an exact 8× upscale).
Cell 1 = master cell 1, copied exactly.
Colors: only #1b2340 #535363 #74747f #a4a4b0 #d4d4dc. Outline #1b2340; inner lines allowed where parts overlap.
Write the PNG with code, pixel by pixel. Transparent background, no soft edges, no holes, no loose pixels. Lowest pixel on row 37 in EVERY cell, even jumps (the game adds jump height). Stay 1 px inside every cell edge. Same head, same limb thickness, same shading as the master. Facing right, side view; the head must stay visible.
```

## Batch 4: shots, block, serve, kneel

```
Cell 2 POKE: copy master 19 (contact). Arm straight up, fist with knuckles leading, a short push, not a swing.
Cell 3 ROLL SHOT: copy master 19. Arm slightly bent, wrist snapping over the top of the ball, slower and softer than a hit.
Cell 4 CUT SHOT: copy master 19. Hitting hand moves across in front of the body, the wrist turned sharply.
Cell 5 BLOCK: copy master 14 (rise). Both arms straight up and slightly forward, hands wide and firm, the head between the arms and still visible, body tall and not arched.
Cell 6 JUMP: copy master 14. Jumping for the ball: the front arm reaching straight up, the back arm forward and low, legs nearly straight, toes pointed.
Cell 7 SERVE: copy master 15 (cock). Jump serve: the hitting arm drawn back high (bow and arrow), the other arm pointing up at the ball.
Cell 8 KNEEL: copy master 4 (pass). One knee down in the sand, the platform still forward, low.
```

## Batch 5: run and dive start

```
Cells 2–7 RUN, frames 1–6: copy master 10 and 11 (approach steps). A side-view run cycle in 6 steps: contact, down, push, float (both feet low, not truly off the ground), contact on the other leg, down. Arms swing opposite to the legs, slight forward lean. The head stays at the same height ±1 px.
Cell 8 DIVE IN FLIGHT: copy master 8 (lunge). The body almost flat in the air, chest up, both arms stretched forward, the legs trailing behind and slightly lower, head up looking ahead. Lowest pixel still on row 37 (the game lifts it).
```

## Batch 6: shuffle and idle

```
Cells 2–5 SHUFFLE, frames 1–4: copy master 2 (ready). Side-shuffle in a ready stance: knees bent, platform loose in front. Step out, feet apart, step in, feet together. The upper body stays the same; only the legs move (C5: ±1 px drift).
Cells 6–8 IDLE, frames 2–4: copy master 1. Breathing: the shoulders and arms rise 1 px, hold, fall. Change only those pixels.
```

## Batch 7: celebrations

```
Cell 2 CELEBRATE 1: copy master 2 (ready). Crouched, knees bent, both fists pumping at chest height, happy face.
Cell 3 CELEBRATE 2: copy master 1. Jumping: both arms straight up, fists, legs straight, toes pointed, happy face. Side view facing right (do not turn to the camera).
Cell 4 FISTS UP: copy master 1. Standing, both fists up beside the head, elbows bent, happy face.
Cell 5 HIGH FIVE: copy master 5 (pass finish). One arm reaching up and forward with an open hand, a step forward.
Cell 6 HANDS ON KNEES: copy master 3 (ready). Bent over, both hands resting on the knees, head down slightly (tired).
Cells 7–8 BRUSHING SAND, frames 1–2: copy master 1. One hand brushing down the front of the thigh, frame 2 the hand 3 px lower.
```

## Batch 8: reactions and full dive

```
Cell 2 HANDS ON HIPS: copy master 1. Both hands on the hips, elbows out.
Cell 3 HOLDING A SIGN: copy master 1. Both hands up in front of the chest as if holding a sign. Draw no sign; the game adds it.
Cell 4 POINTING: copy master 5. Front arm straight out, pointing with one finger.
Cell 5 DEJECTED 1: copy master 1. Bent far over from the hips (about half way to horizontal), arms hanging straight down, legs nearly straight.
Cell 6 DEJECTED 2: copy cell 5. The same, the head 1 px lower.
Cell 7 DIVE ON THE SAND: copy master 8 (lunge). Lying flat on the sand after the dive, both arms stretched forward, eyes shut, the lowest pixel on row 37. It may be wider than other frames; still 1 px inside the cell.
Cell 8: leave empty (transparent).
```

---

# Polish pass: ChatGPT refines Claude's drafts (option 1, chosen by Eli)

One batch per message. Attach `RULES.md`, `poses-on-4png-master.png` and that batch's `poses-batchN-claude.png`. Paste the polish opening, then the batch's notes.

## Polish opening

```
Follow the attached RULES.md. Strict: S1–S11.
poses-on-4png-master.png is the approved master: it sets the style. Never change it.
poses-batchN-claude.png is a DRAFT made by code. Its poses are right, but the limbs are too round and plain.
EDIT the draft, pixel by pixel, so every cell looks like it belongs in the master: the same arm and leg shapes, knees, elbows, hands and feet as the master, the same shading (main tone #a4a4b0, light #d4d4dc on the lit side, #74747f and #535363 in shadow), and the same outlines.
Keep each pose, its height, and the lowest pixel on row 37. Do not move the head unless a note says so. Never draw a body from scratch.
Cell 1 is master cell 1: return it unchanged.
Output: one PNG, 192×96, 4×2 cells of 48×48, 1 art pixel = 1 pixel (or an exact 8× upscale). Colors: only #1b2340 #535363 #74747f #a4a4b0 #d4d4dc. Transparent background, no soft edges, no holes, no loose pixels, 1 px inside every cell edge. Write the PNG with code.
```

## Batch 4 notes

```
Cell 2 POKE: make the hand a clear fist (knuckles up), 1 px wider than the arm.
Cell 3 ROLL SHOT: bend the elbow more; the open hand curls over the top, palm forward.
Cell 4 CUT SHOT: the forearm sweeps across in front of the forehead, the wrist turned; keep the head visible.
Cell 5 BLOCK: keep both arms straight and up; the hands open and wide, thumbs up. Show the face; move the front arm 1 px forward if it covers it.
Cell 6 JUMP: jumping for the ball: the front arm reaching straight up, the back arm forward and low, toes pointed. Show the face.
Cell 7 SERVE: hitting arm drawn back high (bow and arrow), toss arm straight up.
Cell 8 KNEEL: one knee in the sand, the platform forward. Polish only.
```

## Batch 5 notes

```
Every cell: keep the face visible, side view facing right, eye on the right side of the head like master cell 1. Never show the back of the head.
Cells 2–7 RUN, a 6-step cycle: 2 stride (= master 10), 3 the same stride 1 px lower, 4 passing, 5 stride on the other leg (= master 11), 6 that stride 1 px lower, 7 passing.
  Cells 2, 3, 5 and 6 are already master art: keep them, only clean any rough pixel.
  Cell 4 PASSING: the front leg planted under the hips, the dark back leg swinging through with the knee forward. Redraw only the legs in the master's style.
  Cell 7 PASSING: the dark leg planted under the hips, the light leg swinging through in front, knee high. Redraw only the legs in the master's style.
  Keep the head height of cells 4 and 7 within 1 px of cells 2 and 5.
Cell 8 DIVE IN FLIGHT: the body flat in the air, chest up, head up looking ahead, arms stretched forward, legs trailing slightly lower. Clean up the neck.
```

## Batch 6 notes

```
Cells 2–5 SHUFFLE: polish the legs and arms; the upper body stays still (±1 px).
Cells 6–7 IDLE breathing: make the rise visible: shoulders and arms 1 px up, the chest 1 px rounder. Cell 8 (blink) stays as it is.
```

## Batch 7 notes

```
Every side-view cell: keep the face visible, eye on the right side of the head like master cell 1. Never show the back of the head.
Cell 2 CELEBRATE 1: crouched, both fists pumping at chest height, happy face (eyes closed in a smile). Polish the arms and fists; keep the body.
Cell 3 CELEBRATE 2: the turned jump, both arms straight up. Close both hands into clear fists and give it a happy face. Keep the body.
Cell 4 FISTS UP: standing, both arms bent up with fists beside the face (the far arm shows above the head). Polish the arms; the face must stay visible.
Cell 5 HIGH FIVE: the front arm reaching up and forward with an open hand, fingers spread. Polish the arm; keep the face visible.
Cell 6 HANDS ON KNEES: tired. Bend the upper body further forward from the hips and drop the head 1 px; both straight arms clearly visible, hands resting on the bent knees.
Cells 7–8 BRUSHING SAND: knees bent and the body bent well forward from the hips, the front hand brushing down the front of the thigh; cell 8 is 3 px lower. Make the hand clear.
```

## Batch 8 notes

```
Cell 2 HANDS ON HIPS: elbows clearly out, hands on the hips.
Cell 3 HOLDING A SIGN: both hands at chest height, in front, as if gripping a board's edges. No sign.
Cell 4 POINTING: polish; one finger extended.
Cell 5 DEJECTED 1: bend far over from the hips (about half way to horizontal; the draft isn't bent enough), arms hanging straight down, legs nearly straight.
Cell 6 DEJECTED 2: the same as cell 5, the head 1 px lower.
Cell 7 DIVE ON THE SAND: lying flat on the sand, arms stretched far forward, head down, eyes shut. Clean up the neck.
Cell 8: leave empty.
```
