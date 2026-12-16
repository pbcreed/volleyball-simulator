# UI style guide (draft v0)
Owner: the UI/UX designer thread. Eli decides. Rules for how screens look. Gameplay, saves, sprites and audio are out of scope. Screens are judged on real screenshots (`node tools/ui-shots/shots.js <dir>`), never mockups.

## Audit, Dec 6 2026 (from real screenshots, both layouts)
What reads as generic or inconsistent today:
1. **Soft web-app shapes next to pixel art.** Pill tabs, 10px-rounded sub-tab bars, soft shadows and cream cards come from a generic app kit, and clash with the hard-edged sprites.
2. **Four skins stacked on one UI.** Base CSS, then `data-style="clean"`, then three `data-look` skins (youth, college, pro), each overriding the one below (about 260 `data-style`/`data-look` rules). Same screen, three different tab and button shapes. Costly to change and easy to break. *Fixed Dec 6: one shape set (see the last section).*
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

## Experiment 1b: Train > Hours (same branch)
Table header becomes a colored strip (the look's own bar color), rows are lightly banded, hours and XP never wrap (the old "0.5 h" wrap showed in Eli's Dec 5 screenshot at the first-week layout), and the youth look's pill tabs become square underlined tabs. Rules are written once and use each look's own tokens, so they hold in all three looks. Before/after: `docs/screenshots/ui-lab/train-*.png`. `stage-looks` and `save-reload` pass.
Banding must stay light: the green "+7 XP" text fails contrast on a darker band.

## Experiment 1c: youth side menu
The tilted wooden boards become a flat, square list with a coral marker on the active item; wood stays as the color. Same screen shows the ledger header strip is not yet applied to Home panels (next).

## Experiment 1d: Career tab icon and squared Home
The Career tab used the gold 16x16 trophy sprite (hand-drawn art, left untouched), which looked tiny and off next to the four white glyphs. The nav now uses a new white 8x8 `cup` glyph in the same style; the gold trophy stays for trophy shelves and results. In the youth look, pill buttons and chips become 3px-cornered. Not yet done: the Menu/music/Auto/Visuals bar is global (outside the career) and still pill-shaped in other modes; the 12px gold trophy in the "Trophy shelf" panel title reads as an hourglass.

## Experiment 1e: Calendar and Team on a computer
Calendar: the season grid takes most of the panel (Eli asked for more space; cells are 40px tall), the week detail and key sit beside it (the old grid stretched across the whole panel and was mostly empty). Team > Partner: portrait and skills left, traits, chemistry and pros and cons right (about 170px shorter). Phone layout unchanged. The partner panel no longer repeats the Personality line (Eli: cut it).

## Experiment 1f: Coming up and phone density
Calendar: "Coming up" now sits in the calendar panel (right column on a computer, below the grid on a phone). Phone, youth look: smaller panel titles and a slimmer Go-to-it bar.

## Experiment 1g: other looks and Train tabs
Checked college and pro on Calendar, Team, Train: the new layouts hold in both (pro screenshots in `docs/screenshots/ui-lab/` not stored; see thread). Fixed in college: the "26 / 25 h" total touched the chips under it (it did on main too). Abilities: category rows are now a tight banded list with a fold arrow. Practice tab is already compact and unchanged.

## Experiment 1h: match screen
The controls were 14 same-looking buttons in one block (about 200px on a computer, and on a phone they pushed the court off the screen). They are now three rows: speed (Pause, ½x to 8x, Skip), actions (Timeout, Take rally, Game plan, Stadium) and switches (Callouts, Sound, Music, shown as a small box that fills green when on). Same on phone, which brings the court back into view. Stadium mode keeps its own bar. Scoreboard corners squared. Only CSS and two empty spacer spans changed; play, sprites and sound untouched. (Replaced on Dec 8 by the Stadium clean screen below.)

## Experiment 1i: match screen, all 12 ideas
Ideas from the "Match screen: UI ideas" doc, all built on this branch (display only, no result changes). Before: `docs/screenshots/ui-lab/match-desk-before.png`. After: `match-desk-after.png`, `match-phone-after.png`, `match-desk-end-after.png`.
- Scoreboard shows who is serving and each team's timeout dot; morale bars say Low/Even/High with a number and a tooltip.
- A small score bug sits on the court's top-left corner (HTML on top of the canvas).
- Stadium view (the only match view since Dec 8) is a clean screen: the court, the score bug and the play-by-play line while it plays. The board, morale and every control float over the scene as the main menu's italic words and come up on a mouse move, a key or a tap (`stUi` in `src/23`), fading after 3 s unless the game is paused or a panel, Key Rally or result is open. The classic view is gone; the old `eli-stadium` setting is no longer read.
- A point strip shows every point as a green or red square, grouped by set.
- The caption under the court is a lower-third bar with the serving team's color on its left edge.
- Highlights and Play-by-play use the body font (pixel font only for set headers). Play-by-play rows lead with the score and a mark: up triangle for your point, down triangle for theirs.
- Scouting notes became one line with a tooltip holding the counter advice.
- Live stats show four numbers (kills, hitting %, digs, hit errors); everything else is under "All numbers and the box score". A third log tab, Stats, holds the full set.
- Face tooltips show each player's live line. Results lead with one factual story line (longest run, errors, close sets), four key numbers, and the rest folded; the gold Analysis button is now a quiet outline button.
- Left out on purpose: a Plan tab (the Game plan panel overlaps Key Rallies work).

## Layout: court-first (Eli, Dec 15 2026)
Eli's picks from the layout options page (https://claude.ai/artifact/A2F9NgtafBuA8FQJcRTJ6e): 1B 2B 3A 4A 5B 6B 7B 8B. The three looks (youth, college, pro) are unchanged; these rules are about where things sit.
- **One header bar.** In Lily's career the old top row (Menu, music, Visuals) hides; a menu button at the bar's left end holds them (`bmHtml`, src/34). The old buttons stay in the page and the menu presses them.
- **The screen never scrolls.** The bar, nav and Inbox stay put; each panel scrolls inside (computer and phone). A watched match keeps the old flow.
- **The court fills Home on a computer.** `#cmBg` draws the beach behind the nav, screen and Inbox in whole pixels (heroLoop fit mode, src/32), with Lily's feet about 40% down. The nav and Inbox float over it as solid panels; the week banner sits top-center and this week's days and panel sit at the bottom, never over the pair.
- **Phone Home:** the court on top, then cards that swipe sideways (this week; goals, rivals, season, inbox), tabs at the bottom.
- **Kept where they are:** the four "needs you" places: Go to it, Watch list, the event panel and the nav dot (3A).
- **The Inbox is a drawer on a computer** (Eli, Dec 15, replaces 4A's column: "the inbox takes up the most unnecessary space"). An Inbox button in the bar shows the unread count and opens the list over the right side of the screen; a click elsewhere, Escape or its X shuts it. Messages count as read when it opens. The phone keeps its Inbox tab.
- **The other tabs on a computer** (Train, Calendar, Team, Career) keep the same court behind them, still and dimmed (one frame, no animation); their panels sit over it, and the Training header gets a panel too.
- **Short windows fit** (Eli, Dec 15: "too much scrolling" on the claude.ai page, which gives the game about 1280-1536 x 560-780 px). On a computer under 900 px tall (`@media (max-height: 900px)`, end of src/04): the bar shrinks to at most two thin rows of small chips, the outer margins shrink, Home's week banner drops its team/date line and its panel may take 72% of the height, Train's "Decision waiting" is one row, and the training cam is 84 px tall. Check new screens at 1366 x 610 (`tools/ui-shots`), not only at full height.

## Polish pass (Eli, Dec 15 2026: "lets just polish")
Chosen over a whole new interface (options page https://claude.ai/artifact/RBVKpfLgCh5njqk32hqR4F). The layout above stays; the dressing changes, in Lily's career only (`#cmRoot`; Coach Mode keeps its own frame for now). Styles: `src/06a-style-polish.css`, after the looks.
- **Two faces.** Barlow Semi Condensed for words (falls back to Arial Narrow without Google Fonts); the pixel face only for numbers (the bar's chips, OVR, trophy counts).
- **No capitals for labels.** Write panel titles and labels in sentence case in the source; the styles no longer uppercase them. Badges (role chips, school tiers) may stay in capitals.
- **No " · " strings and no ▸ arrows** in Lily's screens: use a comma, "and", or a second line. A → that means "from, to" (energy 100 → 100) stays.
- **Sheets, not boxed cards.** Panels drop their shadows and rounded boxes for a strip of court tape (the look's bar colour) on top; stat groups are divided by a thin line, not boxed.
- **The pro look keeps its punch:** italic heavy titles, in sentence case.
- **Phone:** the swipe-card Home and the bottom tabs keep their look; only the fonts and capitals change.

## Ownership and rules while architecture work is in progress
- UI experiments live only on `claude/ui-lab-*` branches; none merge until remediation (R1-R3, then the R7 source split) is done.
- After the split, the UI layer gets its own files (tokens and components, screens), and screens may not read game state except through the same accessors they use today.
- Done Dec 6 (Eli chose it): one shape set. Shapes live once in `src/02` (`--r: 2px` corners, 2px ink borders, at most a 3px hard shadow); the Style switch is gone; the youth, college and pro looks set only colors and header bands in `src/05` and `src/06`. A new screen gets its shapes from the shared classes, never from a look.
