# Volley Player Sprite (16-bit)

- Frames: 64x64, 8 columns x 12 rows (512x768), facing right. Flip horizontally to face left.
- Pivot: (32, 62) = centre of the feet on the sand, in every frame.
- 49 frames in 12 animations: idle 4, ready 2, run 6, shuffle 4, bump 3, set 3, spike 8, block 4, dive 4, serve 5, celebrate 4, dejected 2.
- volley-player.json is Aseprite's JSON-array format (works with Phaser, Godot and most importers). Extra per-frame fields:
  - `pivot`: feet anchor
  - `contact`: where the ball meets the body on that frame (bump platform, set hands, spike hand, block hands, dive hand, serve)
  - `airborne`: true on jump frames
- Tags carry `loop`: idle, ready, run, shuffle and dejected loop; the rest play once.

## Layers (character creator)
Draw in this order: `layer_base`, `layer_hair_<style>`, `layer_gear_<style>` (optional), `layer_arm`.
Hair: short, buzz, ponytail, long, curly, bun. Headwear: headband, visor, cap.
`volley-player.png` is all layers pre-stacked with Bare's look (short hair, gold headband, coral tank, blue shorts).

## Colors
Every PNG is indexed with the same 18-slot palette (outline, 3 skin, 3 hair, 3 top, 3 shorts, 2 headwear, white, eye).
`volley-sprite.js` swaps colors by slot: `VolleySprite.buildSheet(layers, {hair, gear, colors:{skin, hair, top, shorts, gear}})`.
`palettes.json` has the game's 6 skin tones, 13 hair colors and 14 kit colors, plus three ready looks.

## Ball
`ball.png`: 12x12 frames, 4 spin frames then a shadow (draw the shadow at about 30% opacity on the sand under the ball).

## Editing
`source/` holds the Python that draws everything (`python3 export.py` rebuilds the sheets). Poses live in `poses.py` as joint angles, so a new animation is a few lines.
