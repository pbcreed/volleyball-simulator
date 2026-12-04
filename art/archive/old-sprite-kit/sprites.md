# Editing the 16-bit characters

A guide for anyone changing the character art: Eli, Claude, ChatGPT/Codex or another assistant. The characters are not image files. They are drawn by code in `game/index.html` (search for `S16`), from small letter grids and lists of joint angles. Edit them there. `art/volley-character/` is the original pack the game was built from, kept for reference. It is older than the game's version, so changes made there do nothing.

Before editing, claim the area in the **Work in progress** table in `AGENTS.md`. All the sprite code lives in the one big file, so two people editing it at once will conflict.

## See your change

| Way | How |
|---|---|
| In the game | Options > Sprite gallery > Open, or open `game/index.html#sprites`. **Show** picks a section (poses, height and build, or any wardrobe option). **Look (JSON)** dresses every figure, e.g. `{"hair":"bun","top":"jersey"}`. **Classic beside** draws the old style next to each one. **Animate** plays the moving poses. |
| A picture file | `node tools/sprite-sheet.js hair` saves `sprite-sheets/hair.png`. With no section it saves every section. Options: `--zoom 4`, `--look '{"top":"jersey"}'`, `--classic`. Run `npm install` once first. |
| Straight to a section | The address keeps the view: `#sprites/<section>/<zoom>/<look>`, e.g. `game/index.html#sprites/head/8`. |

Assistants: after each sprite change, render the affected sections and look at the pictures before you report back. A grid can be valid code and still look wrong.

## Hairstyles, headwear and faces (letter grids)

Each one is a list of text rows; each letter is one pixel and `.` is empty. Positions are counted from the top-left of the 12×12 head box, facing right. Negative numbers go above or behind the head.

| Table | One entry looks like | Notes |
|---|---|---|
| `S16HAIR` | `bun: [[x, y, ['row', 'row', ...]], ...]` | A list of pieces drawn in order. `S16CAP` is the shared short-hair cap that many styles start from. |
| `S16HAT` | `visor: [clipRow, [x, y, ['row', ...]]]` | Hair above `clipRow` (head rows) is hidden under the hat, so a cap doesn't show hair through its crown. 0 hides nothing; 99 hides all hair (the sport hijab). |
| `S16HEAD` | `fwd: ['row' × 12]` | The four faces: `fwd` (normal), `up` (looking up, setting and hitting), `shut` (eyes closed, swinging and diving), `joy` (celebrating). |

### Letters and PNG colors

The PNG colors are the ones `tools/sprite-png.js` and the gallery's **PNG export / import** use. In the game, each letter is recolored to the player's hair, skin or gear color.

**Hair (`S16HAIR`)**

| Letter | Meaning | PNG color |
|---|---|---|
| `h` | hair | `#8B5A2B` |
| `H` | hair light (top edges) | `#C8945A` |
| `D` | hair shadow (back and underside) | `#55311A` |
| `g` | hair tie, in the headwear color | `#E2574A` |
| `z` | shaved (hair over skin) | `#C9A27E` |
| `Z` | shaved shadow | `#9A7556` |
| `S` | scalp shine | `#FFE9CF` |

**Headwear (`S16HAT`)**

| Letter | Meaning | PNG color |
|---|---|---|
| `g` | headwear color | `#3A7BD5` |
| `G` | its shadow | `#22508F` |
| `L` | its light | `#86B6F2` |
| `w` | white | `#FFFFFF` |
| `k` | gold | `#F2C14E` |
| `m` | mesh (trucker cap) | `#D0D0D0` |
| `n` | mesh shadow | `#8C8C8C` |

**Faces (`S16HEAD`)**

| Letter | Meaning | PNG color |
|---|---|---|
| `s` | skin | `#E3B089` |
| `S` | skin light | `#F4D2B0` |
| `d` | skin shadow | `#B98259` |
| `m` | mouth | `#8C4636` |
| `e` | eye | `#241A14` |
| `w` | eye white | `#FFFFFF` |
| `b` | brow | `#4A2C17` |

The head stamps are hand-shaded and get no automatic shading. The body parts (arms, legs, torso) are shaded automatically: light on top edges, shadow on the back and bottom, and a 1 px outline around the whole figure.

### Drawing in a pixel-art program (Aseprite, Piskel, Photoshop, ...)

1. **Export.** In the gallery, choose **PNG export / import**, pick the part and style, then **Download PNG**. Or run `node tools/sprite-png.js export hair bun bun.png`. You get a 32×32 PNG. The 12×12 head box starts at pixel (10, 10), and a faint guide head shows where the face is.
2. **Draw** with only the colors above. Leave the background transparent. The guide head is ignored on import, so you can draw over it or erase it.
3. **Import.** Use **Load PNG** in the gallery, or run `node tools/sprite-png.js import hair bun bun.png --preview check.png`. You see the style now and with your PNG side by side, and you get one line of code.
4. **Paste** that line over the style's entry in `S16HAIR`, `S16HAT` or `S16HEAD` in `game/index.html`. The import is only a preview until the line is pasted.

To add a brand-new style, also add its name to the matching list in `LOOKS` (`hair` or `head`) so it shows up in the wardrobe. Then add a saved-career fixture if old saves need it (see `AGENTS.md`).

The import flags pixels that are not one of the palette colors, with their positions, and maps each to the nearest palette color. Anti-aliased edges and soft brushes cause this, so draw with a 1 px pencil.

AI image generators don't produce exact pixel art. To use one, redraw its idea by hand in the palette, or import it and expect to clean up stray pixels.

## Poses (joint angles)

`S16POSE` lists every pose. Angles are in degrees and are **directions on screen**, not bends relative to the parent joint:

| Angle | Points |
|---|---|
| 0 | straight down |
| 90 | forward (the way the player faces) |
| 180 | straight up |
| -90 or 270 | backward |

| Field | Meaning |
|---|---|
| `lean` | torso tilt. 0 is upright, positive leans forward, negative leans back. |
| `nl`, `fl` | near and far leg: `[thigh, shin]` |
| `na`, `fa` | near and far arm: `[upper arm, forearm]` |
| `npt`, `fpt` | `1` points that foot's toes (jumping) |
| `head` | face to use: `fwd`, `up`, `shut` or `joy` |
| `hdx`, `hdy` | nudge the head 1–2 px |
| `hip` | for lying poses: how high the hips sit above the sand |
| `d` + `f` | an animation: `d` = milliseconds per frame, `f` = list of frames |

The near limbs are drawn in front of the body, and the far ones behind it and slightly darker. A pose keeps its lowest foot on the ground. Jump height comes from the match, so don't lift a jumping pose yourself.

Example: in `set: { lean: 2, nl: [22, -12], fl: [-12, -30], na: [108, 178], fa: [100, 172], head: 'up' }`, the near upper arm points forward and a little up (108), and the forearm points almost straight up (178), so the hands sit above the forehead.

Realism matters: poses should match real beach technique (platform locked out on a pass, hands above the forehead on a set, a bow-and-arrow arm on an attack).

## Bodies

Body size comes from the player's real height and build. The head stays 12 px at every height, so kids still read as kids.

| What | Rule |
|---|---|
| Scale | `k = clamp((height_cm × 43 / 185 − 13.5) / 29.5, 0.55, 1.3)` scales every limb |
| Width by build | lean −0.8, athletic +0.7, sturdy +1.7 |
| Limb thickness by build | lean −0.15, athletic +0.15, sturdy +0.35 |

These rules are in `s16Body`. The gallery's **Height and build** section shows the full range.

## Clothing and accessories

Tops, bottoms, designs, numbers and gear are rules in `s16Draw`, not grids. For example, "the stripe covers this band of the torso" or "the sleeve covers the upper arm to this point". Change these in code and check the result in the gallery section with the same name (Top, Top design, Bottoms style and so on). Colors come from the player's look and team color (`s16Pal`), the same rules the classic characters use.

## Checklist before a pull request

- [ ] The gallery sections you touched look right, at 3x and on a small zoom (1x is about how big a player is in a match).
- [ ] The code is still ES5 (no `let`, `const`, arrow functions or template strings in `game/index.html`).
- [ ] `npm test` passes. Saves don't store sprite data, but a new style name needs a fixture if old saves could use it.
- [ ] A watched match and the wardrobe still look right, on both computer and phone.
- [ ] Before-and-after pictures go in the pull request, with a note for `docs/suggestions.md` if it is a proposal.
