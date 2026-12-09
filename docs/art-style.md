# Art style guide (game art)
The one home for how the game's pixel art looks: palette, sprite sizes, outline, light, poses and juice. Written so a hired pixel artist can pick it up. Screens and menus have their own guide: `docs/UI_STYLE_GUIDE.md`. Body rules (never draw a body from scratch, the atlas) are in `AGENTS.md`, **Rules for the art**. Eli decides; options doc for these rules: https://claude.ai/artifact/9DRHnVThJRLHhaoG7GSMQ4 (Dec 7, 2026).

## Palette: Endesga 32
- **Everything drawn on a game canvas uses only [Endesga 32](https://lospec.com/palette-list/endesga-32)** (free to use): players, court, sand, sky, crowd, effects, classic sprites. Menus and panels (CSS) keep the Boardwalk ledger colors (Eli, 2026-12-07).
- **One list, two copies kept equal by a check:** `PAL` in `src/12a-art-palette.js` (what the game uses) and `art/endesga-32.gpl` (open it in Aseprite: Palette > Load). `npm test -- art-palette` fails if they differ, or if any color below is off the list.
- **How the game keeps to it:** every canvas fill goes through `pal()` (nearest palette color, cached), so old drawing code with its own colors is snapped automatically. A surface that must keep its hue names a ramp in `PAL_RAMP` and uses `palIn()`; the sand ramp keeps the beach from turning pink or yellow. Gradients become flat bands with a checkered seam.
- **Allowed off-palette:** partial-opacity overlays (shadows, glows, Legend flashes) blend with what's under them. Their base color is still from the palette.
- **Character colors** come from each player's look through three ramp tables in `src/20-arena-drawing.js`: `MQ_SKIN` (6 tones: light, mid, dark), `MQ_HAIR` (13 colors, 4 shades light to dark) and `MQ_CLOTH` (13 colors: light, mid, dark; a top uses all three plus a stripe, a bottom the mid and dark plus a stripe; the scrunchie takes the top's mid). The sheet has 15 roles: skin 3, hair 4, scrunchie, top 4, shorts 3. `MQC` keeps four fixed sets as a fallback. The template key colors the sheet is drawn in are in `art/mannequin/README.md`; keys only have to be distinct, the output must be on the palette.

## Sprite size
- Atlas cells are 48 x 48 px, feet on row 37, facing right; the standing body is 32 px tall (`art/mannequin/master-atlas.json`).
- On court a 32 px body is drawn 24 world px tall (`MQ_H`), which is 1.5 canvas pixels per art pixel. This makes uneven pixels; Eli kept it (option 4A) for now. Changing it is one number plus the canvas scale.

## Outline and light
- **Outline:** one-pixel dark navy line around and inside every shape (option 3A). It snaps to palette `#262b44`. Clothes and hair never change the body's outline.
- **Light:** from the upper left in every atlas frame (sprites face right). When a sprite is flipped to face left the light flips with it; that's accepted (option 3D). Lightest shade on the upper-left edges, darkest on the lower right.

## Poses
- Side-on, like every other pose (Eli, 2026-12-04). Real beach technique is the reference: a block uses both hands, a platform pass shows two joined forearms, a dive lands on the chest with arms out.
- **Edited Dec 7 (waiting on Eli's approval):** `block` (leaning in, both arms forward and up, from Eli's stick pose), `jump` (side-on, both hands straight up), `kneel` (upright half-kneel, from Eli's stick pose), `landing` (reuses the `approach-plant` crouch); see `art/mannequin/pose-edits.py`. No AI tool was used (Eli: no PixelLab).
- **Fixing a pose** (option 5D, Eli 2026-12-07): layer problems (hair or tank covering an arm) are fixed in the layers. A wrong body may be drafted with an AI pixel tool from the closest atlas frame, then cleaned up by hand. Eli approves each frame before it joins the atlas, and the frame is marked `"made": "ai-draft (<tool>), edited"` in `master-atlas.json`, because Steam asks games to disclose AI-made art.

## Juice
Drawing only: no effect reads the match dice or changes a result. Effects are always on (option 6A); a device set to reduce motion gets no screen shake and no net ripple.
- **One timing table:** `FX` in `src/20-arena-drawing.js` holds every freeze (hit-stop), shake, dust, shadow and net number (J9). Tune there, not in the playback code.
- **Shadows (J1):** players' and the ball's shadows shrink and fade with height, so the ball's height and landing spot read at a glance.
- **Sand (J3, J4):** every step, take-off, landing and dive already kicked sand; sprints now throw a bigger puff behind, and landings after a big jump throw more.
- **Net ripple (J7):** the mesh ripples where the ball hits the net (serves and attacks into the net, let serves) and on a player's net fault.
- **Key rally replay (K7):** speed lines behind hard balls and sprinting players, a trail in every attack's shot color, slow motion on her touches and the turning point, and the line-call panel (ball print beside the line). Numbers are in `FX`; details in `docs/handoff.md` under the key rally replay.
- **Also in place:** freezes on big contacts, screen shake on hard kills, impact pops and sparks, the hard-ball streak, and the Legend hero shots (`src/24-legend.js`).
