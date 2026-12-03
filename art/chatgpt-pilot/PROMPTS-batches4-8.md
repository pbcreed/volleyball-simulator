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
Cell 6 JUMP: copy master 14. A neutral jump: knees slightly tucked, arms down at the sides for balance.
Cell 7 SERVE: copy master 15 (cock). Jump serve: the hitting arm drawn back high (bow and arrow), the other arm pointing up at the ball.
Cell 8 KNEEL: copy master 4 (pass). One knee down in the sand, the platform still forward, low.
```

## Batch 5: run and dive start

```
Cells 2–7 RUN, frames 1–6: copy master 10 and 11 (approach steps). A side-view run cycle in 6 steps: contact, down, push, float (both feet low, not truly off the ground), contact on the other leg, down. Arms swing opposite to the legs, slight forward lean. The head stays at the same height ±1 px.
Cell 8 DIVE START: copy master 8 (lunge). Lower and further forward, both arms reaching out straight ahead, the back leg pushing.
```

## Batch 6: shuffle and idle

```
Cells 2–5 SHUFFLE, frames 1–4: copy master 2 (ready). Side-shuffle in a ready stance: knees bent, platform loose in front. Step out, feet apart, step in, feet together. The upper body stays the same; only the legs move (C5: ±1 px drift).
Cells 6–8 IDLE, frames 2–4: copy master 1. Breathing: the shoulders and arms rise 1 px, hold, fall. Change only those pixels.
```

## Batch 7: celebrations

```
Cell 2 CELEBRATE 1: copy master 1. Both fists up above the head, still a side view facing right (do not turn to the camera).
Cell 3 CELEBRATE 2: copy cell 2. A small hop: knees bent, fists pumping down to shoulder height.
Cell 4 FLEX: copy master 1. Front arm bent with the bicep flexed at shoulder height, side view.
Cell 5 HIGH FIVE: copy master 5 (pass finish). One arm reaching up and forward with an open hand, a step forward.
Cell 6 HANDS ON KNEES: copy master 3 (ready). Bent over, both hands resting on the knees, head down slightly (tired).
Cells 7–8 BRUSHING SAND, frames 1–2: copy master 1. One hand brushing down the front of the thigh, frame 2 the hand 3 px lower.
```

## Batch 8: reactions and full dive

```
Cell 2 HANDS ON HIPS: copy master 1. Both hands on the hips, elbows out.
Cell 3 HOLDING A SIGN: copy master 1. Both hands up in front of the chest as if holding a sign. Draw no sign; the game adds it.
Cell 4 POINTING: copy master 5. Front arm straight out, pointing with one finger.
Cell 5 DEJECTED 1: copy master 1. Shoulders slumped, head down 1–2 px, arms hanging.
Cell 6 DEJECTED 2: copy cell 5. Hands on the head.
Cell 7 FULL DIVE: copy master 8 (lunge). The body almost flat, chest just above the sand, both arms stretched forward, the lowest pixel on row 37. It may be wider than other frames; still 1 px inside the cell.
Cell 8: leave empty (transparent).
```
