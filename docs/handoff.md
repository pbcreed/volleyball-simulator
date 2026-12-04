# Eli's Volley Career: handoff (v107, Dec 2 2026)

Live: https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C (Version 107, id 1796240084-54d5). One self-contained HTML file, ES5 in one IIFE. Declares the `db` capability (contract 0.2.99): when republishing, leave `capabilities` out so it carries forward.

## v107: UI overhaul (shipped Dec 2)
Eli's decisions: strategy-game layout (option B) plus a "living layer" (option 2), a separate phone layout, Football Manager-style Continue, nested tooltips, cleaner interface around the pixel art, one release, an inbox plus a one-line ticker, and Clover's and Eli's careers kept as separate sections from the main menu. Mockups: https://claude.ai/artifact/LvTqYmFcqJnxHZHnkqzYyS
- **Layout switch:** `LAY()` is 'desk' at 900 px wide and up, otherwise 'phone' (`data-lay` on `<html>`); the page re-renders when it changes.
- **Computer:** top bar (avatar, OVR, chips with breakdown tooltips, Continue with "Stops at"), ticker row, left nav with a Watch list, the screen in the middle, and the inbox on the right.
- **Phone:** a slim stat strip (tap it for all stats), a Continue / Go to it button below the stat strip, and a bottom nav with an Inbox tab.
- **Continue:** `cmContinue` / `ecContinue` advance weeks until a decision, match or event, injury change, new ability ready, spec pick, energy under 25, or (for Eli) new stress. If something already needs him, it goes to Home.
- **Tooltips:** `[[key]]` or `[[key|label]]` in any tooltip text links to the `GLOSS` glossary. On a computer these are stacked hover boxes; on a phone or touch screen, stacked bottom sheets with back and a breadcrumb trail. Injury risk and energy show exact breakdowns (`riskTip`, `energyTip`).
- **Inbox:** news items get ids (`nid`), and `seenId` marks them read. Toasts became the ticker (`tickPush`).
- **Clover's Train screen:** sub-tabs Hours / Body / Abilities / Specialization / Practice / Shop. Hours is a table on a computer (rating against ceiling, XP to the next point) and compact rows on a phone. The court strip shows the drill getting the most hours.
- **Eli's Week screen:** sub-tabs Week plan / Hours / Body / Abilities.
- **Simulator on a computer:** two columns (match setup | Eli's card, players, history).
- **Look:** the clean style is now the default (Inter and Space Grotesk). Classic can still be picked in Visuals.
- **Match fixes:**
  - The blocker can't touch rolls, high lines or cuts.
  - Deep placed shots are chased by the defender, not the blocker.
  - A blocked roll, high line, poke or cut animates as a flat ball into the hands.
  - Block rates are unchanged.

## 16-bit characters (test build, Dec 3)
Eli's decisions: a Visuals toggle that starts on 16-bit, every wardrobe option redrawn, real height and build, all players everywhere (the referee and crowd stay classic for now).
- **Source art:** `art/volley-character/` is the pack the style comes from (64x64 frames, a Python renderer in `source/`). The game doesn't load these files; it carries an ES5 port of the renderer.
- **Toggle:** Visuals > Characters (`C.scene.chars`: `'16-bit'` default, `'classic'`). `sprite()` hands off to `spr16()` unless it is set to classic or the look is `REF_LOOK`.
- **Atlas test:** Visuals > Characters > `'atlas (test)'` draws the match-view players (`drawPerson` only) from the approved ChatGPT-pilot master atlas (`art/chatgpt-pilot/master-atlas.png`, inlined as `ATS.src`). `ATLP` maps each game pose to atlas cells and a frame time; `sprAtlas` recolors the gray body to the team color (`atlSheet`, cached per color) and scales it to the player's own 16-bit height (`S16.G + 1 - headTop`, the atlas idle is 32 px), so body height still shows. No clothes, hair, skin tone or build yet; everything outside the match view stays 16-bit. Falls back to `sprite()` until the image has loaded. Retired atlas frames (brushing sand, dejected, holding a sign, celebrations) are gone from `ATLP`: `celebrate` shows the turned jump, other unknown poses fall back to idle.
- **Engine (`S16*`, right after `sprite()`):** `s16Skel` builds a jointed skeleton from a pose (angles in degrees: 0 = down, 90 = forward, 180 = up). `s16Draw` fills limbs as capsules (`s16seg`) and the torso as a polygon (`s16poly`), then stamps the 12 px head, face features, hair (`S16HAIR`) and headwear (`S16HAT`). `s16finish` shades each part (light from the upper front, darker far limbs) and adds a 1 px outline. Each frame is 96x80 with the feet pivot at (48, 78), and one sprite pixel is half a world pixel, the same footprint as the classic sprite. Frames are cached by look, team color, body and pose (`S16.cache`, cleared at 500 entries). An uncached frame takes about 0.3 ms.
- **Poses:** `S16POSE` has every pose the match and the screens ask for (41, including run, shuffle, idle and brush loops; the brush is no longer reached in a match: a diver just gets up and walks back). The match still sets jump height through Y, so airborne poses keep the lowest foot on the pivot. Dives use `hip` (hips this high off the sand).
- **Bodies:** `s16Body` turns real height into limb length: 185 cm is the pack's size, and the 12 px head stays fixed, so kids read as kids. Build (`look.body`, else `bd.build`) sets torso width and limb thickness. Bodies come from the `who` argument (`drawPerson` passes the player, `sprC` has an optional 6th argument), or else `s16Who(look)` matches Eli, Clover, her partner, roster players and Lori by look. With no body known, it uses gender and the wardrobe's tall / short.
- **Wardrobe:** close-up tiles use `s16Crop`, a 16x16 window on the head, the torso (`setx` pose, arms up so the top shows) or the hips (`ready`). With 16-bit on, the Height row is hidden for anyone with a real height, since it would do nothing.
- **Sprite gallery (`spriteGallery`, `SG*`):** `game/index.html#sprites/<section>/<zoom>/<look JSON>` replaces the game screen with every pose, body or wardrobe option drawn at once (Options > Sprite gallery). The boot code checks the hash just before `mmOpen()` and returns, so careers are never touched. The PNG section exports a 32x32 template (head box at 10,10, palette `SG_PAL`) and reads edited PNGs back to letter rows; the preview swaps the style in temporarily and clears `S16.cache`. `window.spriteTools` exists only in the gallery, for `tools/sprite-png.js`. `tools/sprite-sheet.js` screenshots sections. The editing guide is `docs/sprites.md`.
- **Side view limits:** the near arm crosses the middle of the torso, so top designs, the number (drawn toward the back) and the yoke show partly in idle and ready poses, and fully with arms up.

## UI fixes: measurements sheet, tooltips, scenes, Esc (Dec 2)
- **Body measurements sheet** (`askMaybe`, `ASK`): never opens on launch or over the main menu. New careers set the numbers on their start screens (Clover: parents' heights and build; Rec: "Edit measurements"), and starting a Rec career marks `C.asked.eli`. The sheet only opens once, on entering a career saved before v106 that was never confirmed (Clover: `bdEst && !asked.clover`; Rec: an existing `C.ec` with no `C.eliBody` and no `asked.eli`). On claude.ai it waits for the first `career/main` snapshot (`ASK_DB`), and an open sheet closes itself if the snapshot shows it was already answered. Before, it opened 2.5 s after launch with the not-yet-loaded save, so it reappeared on every visit. If an account save arrives during a watched career match, the automatic sheet waits until the player enters that career again. `cmBodyFix` still runs on load so exports include the filled-in body.
- **Tooltips on phone/touch:** hover and focus no longer open the bottom sheet (`tipSheetMode()` guard on the old `mouseover`/`focusin` listeners). A tap also sends a mouseover, which used to pop the sheet over the button just tapped, including Continue. Tap a "?" chip or a stat chip, or press and hold a button, to read it.
- **Scenes:** the typewriter text reserves its full height (`.stGhost`), so the answer buttons don't move while it types.
- **Esc:** one window-level handler closes only the top layer, in this order: dropdown, tooltip or tooltip sheet, measurements sheet (= Keep the estimates / Cancel), wardrobe, hub sheet, stadium drawer or stadium. With nothing open, it opens the main menu. Before, one press did all of them at once, and on the measurements sheet it also flipped the units.

## Where data lives
- Career save: localStorage `eli-career` and (on claude.ai only) db doc `career/main`. Without `window.claude` the game saves to localStorage only ("Saved on this device only"), which is what the desktop builds use.
- Simulator's Eli stats: db doc `stats/eli` (claude.ai only).
- Real-life sync: db doc `reallife/latest` (claude.ai only). It holds dates for logs, weigh-ins, and per-game 1-5 ratings. No notes and no chip answers. The page listens with onSnapshot.

## v106: physicality update
- **Body model**: height, standing reach (1.33 × height), vertical, strength, speed, conditioning, weight and build. Everything is judged against `refBody(g, tv, age)`, a typical player at that level. The gap turns into match modifiers for hit, block, dig, pass, set, serve, power and fatigue rate. Fatigue builds with rallies played. Nets: men 243 cm, women 224 cm, youth 213/224.
- **Training in hours**: weekly budgets are youth 8, high school 12, college 20, pro 25. Rec hours depend on the life plan (beach 9, balanced 6, family 2.5, work 2, rest 0; +25% in summer). Sliders cover the 7 skills plus strength, plyo, conditioning, sand speed and recovery. Returns diminish (2.4 h constant), weekly skill XP is capped (XMAX 71), energy cost scales with load, and injury risk scales with hours over budget. Body traits drift toward what the week's work supports.
- **Clover**: a "choose her past" start with no archetype stat boost. She has a growth curve, knee and shoulder injuries, and 11 specializations in tiers I to III, offered as a decision with "Decide later". Specs can run on Auto or Manual; Manual means 2.5× strength for 8 rallies once a set, with a Fire button in watched matches. Scouting shows opponents' bodies and specs.
- **Rec**: logged real weeks play out as Eli actually lived them. Hours over budget cost family and work. Game ratings give temporary form nudges. League night is Wednesday.
- **Other**: an ask-once sheet confirms Eli's and Clover's body numbers. Opponents have gender, bodies and team colors. Idle Tour is hidden.

## Specialization tiers
Picking the same spec again (up to III): ability strength ×1 / ×1.5 / ×1.9, XP in its skills +20% / +28% / +36%, skill ceiling +4 / +8 / +12. Picks need the spec's value at 41 / 51 / 63 (one pick at 16, one in college, one as a pro). Win-rate effects of tiers II and III have not been measured yet.

## Balance (seeded, 6 Clover careers from 12 to 30)
| Plan | Win % | OVR at 22 / 30 | Injuries per year |
|---|---|---|---|
| v105 baseline | 41 | 62 / 70.7 | 0.37 |
| Half the hours | 30 | 58 / 68.8 | 0.22 |
| Balanced | 47 | 63.7 / 73.3 | 0.31 |
| Weakest-skill focus | 52 | 66.5 / 74.9 | |
| Body-heavy | 40 | 60.4 / 71.4 | best vertical and strength |
| Smart plan (taper, energy-aware, body block at 15-16) | 49 | 64.6 / 73.9 | |
| 1.5× hours | 15 | 51.4 / 61.2 | 1.8 |
| 2× hours | 12 | | 4.9 |

**Rec (Eli at 30, 3 seasons):** balanced is about +3.9 OVR and 42% wins. 1.6× hours gives 2.1 injuries a year and energy around 6.

**Spec tier I, change in win %:** Read & Erase +4.5, Third-Set Legs +4.1, Perfect Feed +3.8, Trouble Ball +3.0, Steal +3.0, Target Lock +2.6, No-Look +2.1, Lost Cause +1.8, Wind Whisperer +1.5, Lockdown +1.2, Double Up +0.8.

## Tuning knobs
- `SPEC_T [41,51,63]`; conditioning thresholds [74,82,89]; vertical [34,44,51]; Sand Hound = skill threshold + 3.
- Clover `cap.vj` 52. Eli's vertical cap = vj/0.85 + 4, so his current routine holds about 27".

## Known open points
- Body-heavy training underperforms balanced, which is realistic but could be debated.
- A partial real week fills the rest with the chosen plan.
- Simulator on a phone is still one stacked page (no sub-tabs yet). Player cards in the Simulator keep some of the older, heavier borders.
- Calendar, Team and Career screens got the clean look and some notes moved into tooltips, but no new table layouts.
- Fonts load from Google Fonts; offline desktop builds fall back to system fonts until the fonts are bundled.
