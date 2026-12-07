# Art style guide (game art)
The one home for how the game's pixel art looks: palette, sprite sizes, outline, light, poses and juice. Written so a hired pixel artist can pick it up. Screens and menus have their own guide: `docs/UI_STYLE_GUIDE.md`. Body rules (never draw a body from scratch, the atlas) are in `AGENTS.md`, **Rules for the art**. Eli decides; options doc for these rules: https://claude.ai/artifact/9DRHnVThJRLHhaoG7GSMQ4 (Dec 7, 2026).

## Palette: Endesga 32
- **Everything drawn on a game canvas uses only [Endesga 32](https://lospec.com/palette-list/endesga-32)** (free to use): players, court, sand, sky, crowd, effects, classic sprites. Menus and panels (CSS) keep the Boardwalk ledger colors (Eli, 2026-12-07).
- **One list, two copies kept equal by a check:** `PAL` in `src/12a-art-palette.js` (what the game uses) and `art/endesga-32.gpl` (open it in Aseprite: Palette > Load). `npm test -- art-palette` fails if they differ, or if any color below is off the list.
- **How the game keeps to it:** every canvas fill goes through `pal()` (nearest palette color, cached), so old drawing code with its own colors is snapped automatically. A surface that must keep its hue names a ramp in `PAL_RAMP` and uses `palIn()`; the sand ramp keeps the beach from turning pink or yellow. Gradients become flat bands with a checkered seam.
- **Allowed off-palette:** partial-opacity overlays (shadows, glows, Legend flashes) blend with what's under them. Their base color is still from the palette.
- **Character colors** are in `MQC` (`src/20-arena-drawing.js`), 15 roles per character: skin (light, mid, dark), hair (4 shades, light to dark), scrunchie, top (light, mid, dark, stripe), shorts (light, dark, stripe). The template key colors the sheet is drawn in are in `art/mannequin/README.md`; keys only have to be distinct, the output must be on the palette.

## Sprite size
- Atlas cells are 48 x 48 px, feet on row 37, facing right; the standing body is 32 px tall (`art/mannequin/master-atlas.json`).
- On court a 32 px body is drawn 24 world px tall (`MQ_H`), which is 1.5 canvas pixels per art pixel. This makes uneven pixels; Eli kept it (option 4A) for now. Changing it is one number plus the canvas scale.

## Outline and light
- **Outline:** one-pixel dark navy line around and inside every shape (option 3A). It snaps to palette `#262b44`. Clothes and hair never change the body's outline.
- **Light:** from the upper left in every atlas frame (sprites face right). When a sprite is flipped to face left the light flips with it; that's accepted (option 3D). Lightest shade on the upper-left edges, darkest on the lower right.

## Poses
- Side-on, like every other pose (Eli, 2026-12-04). Real beach technique is the reference: a block uses both hands, a platform pass shows two joined forearms, a dive lands on the chest with arms out.
- **Fixing a pose** (option 5D, Eli 2026-12-07): layer problems (hair or tank covering an arm) are fixed in the layers. A wrong body may be drafted with an AI pixel tool from the closest atlas frame, then cleaned up by hand. Eli approves each frame before it joins the atlas, and the frame is marked `"made": "ai-draft (<tool>), edited"` in `master-atlas.json`, because Steam asks games to disclose AI-made art.

## Juice
Drawing only: no effect reads the match dice or changes a result, and reduced motion turns off shake and flashes. Effects are always on (option 6A). Timings live in one table, `FX` (see `docs/handoff.md`, "Juice").
