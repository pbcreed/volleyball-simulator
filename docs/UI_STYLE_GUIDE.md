# UI style guide (draft v0)
Owner: the UI/UX designer thread. Eli decides. Rules for how screens look. Gameplay, saves, sprites and audio are out of scope. Screens are judged on real screenshots (`node tools/ui-shots/shots.js <dir>`), never mockups.

## Audit, Dec 6 2026 (from real screenshots, both layouts)
What reads as generic or inconsistent today:
1. **Soft web-app shapes next to pixel art.** Pill tabs, 10px-rounded sub-tab bars, soft shadows and cream cards come from a generic app kit, and clash with the hard-edged sprites.
2. **Four skins stacked on one UI.** Base CSS, then `data-style="clean"`, then three `data-look` skins (youth, college, pro), each overriding the one below (about 260 `data-style`/`data-look` rules). Same screen, three different tab and button shapes. Costly to change and easy to break.
3. **Wasted space and low density.** The Career player card is a 7-row list with a half-empty header; the right column is empty on Home and Train; numbers are 8-10px beside 13px labels.
4. **Layout slips.** Train "Hours" cells wrap `0.5 h` onto two lines; skill labels use dotted underlines as the only tooltip cue.
5. **Type is split three ways** (Press Start 2P, Chakra Petch, a serif fallback when web fonts fail) with no stated roles.
What already works and stays: the college and pro looks' colored header bands, Press Start 2P for numerals, the inbox bubbles, tooltips over permanent text.

## Direction: "Boardwalk ledger"
Hard-edged and utilitarian like Football Manager and Kenshi panels, with the framed-window warmth of a classic handheld RPG, and Paradox-style tooltips for depth. Original; no borrowed assets.
- **Shape:** square or 2px corners, 2px ink borders, no gradients, no blur. One hard offset shadow at most. No pills.
- **Color:** only the existing tokens (`--bg --panel --panel2 --ink --mute --line --sand --leg --up --good`). Meaning is fixed: `--good` growth/healthy, `--leg` warning/low, `--up` info/strong, `--sand` highlight/current. A skin may change header bands and accent, never these meanings.
- **Number tiers** (tables): under 40 `--leg`, 40-79 `--ink`, 80+ `--good`. Only two hues, because `--up` turns dark purple in the college look and cannot be told from ink.
- **Type roles:** Press Start 2P for numerals and 1-2 word labels only (never body text); Chakra Petch for everything else; 13px minimum for reading text, 10px minimum for column headers (caps, tracked).
- **Spacing:** 4px grid (4, 8, 12, 16). Panel padding 12-14px; table rows 4-6px vertical; panel gap 10px.
- **Panel:** 2-3px border, header strip (`.ptitle`) with icon + caps title. Tables are the default for anything with more than 3 comparable items.
- **Buttons:** one primary per panel (`--sand` fill), the rest outlined. Tabs: underlined or filled rectangles, same on every screen.
- **Navigation:** left rail on computer, bottom bar on phone (already so). Red dot = needs you.
- **Information first:** every number gets a tooltip (`[[key]]`); no permanent explanatory paragraphs; no empty columns (put the inbox or a table there).
- **Artwork:** none new. Pixel icons already in `icon()` and existing sprites only.

## Experiment 1: Career > Player card (branch `claude/ui-lab-attributes`)
Skill bars become a Football Manager-style attribute table: Skill, Now (tier-colored), progress to ceiling bar, Cap, Next. Markup-only change in `cmCareerScreen`, CSS scoped to `.attrs`; no logic touched. Before: `docs/screenshots/ui-lab/career-before.png`. After: `career-after.png`, `career-after-phone.png`.
Known follow-ups: the card header still wastes its right half (put the table beside the portrait on computer); run `npm test -- stage-looks` for contrast before anything leaves the lab.

## Experiment 2: "Dusk Window" (branch `claude/ui-lab-dusk`, built on experiment 1)
A completely different direction, for comparison. Dark umber and rust (Kenshi), brass-trimmed frames and dense readouts (Paradox), double-line windows and a ▶ cursor menu (classic handheld RPG). Pixel face (Pixelify Sans) for words only; numbers in IBM Plex Sans Condensed, because the pixel 5 reads as S. One CSS block at the end of the main style, scoped to Lily's career, overriding all three looks; delete it to undo. Passes `stage-looks` contrast and `save-reload`. Screenshots: `docs/screenshots/ui-lab/dusk-*.png`.
Trade-offs against "Boardwalk ledger": stronger identity and closer to a PC strategy game; but the three stage looks (beach club, varsity, broadcast) stop feeling different, the sand court is now the brightest thing on screen, and it adds two web fonts.
Found while building it: the looks hard-code colors inside shape rules (for example `#E8DCC6` in college bars), so a theme can't be swapped by tokens alone. That is the main thing to fix when the skins are collapsed.

## Ownership and rules while architecture work is in progress
- UI experiments live only on `claude/ui-lab-*` branches; none merge until remediation (R1-R3, then the R7 source split) is done.
- After the split, the UI layer gets its own files (tokens and components, screens), and screens may not read game state except through the same accessors they use today.
- Collapse the four skin layers into one token set plus per-look token overrides (only colors and header art), then delete the shape overrides. Do this as its own PR after the split.
