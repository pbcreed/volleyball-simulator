# Technical handoff

How the game's systems work, for anyone changing them. One self-contained HTML file, ES5 in one IIFE. Publishing to the live claude.ai page: see `CLAUDE.md`. Status and priorities: `docs/roadmap.md`.

## Stage looks: theme system and Train (Dec 4, #25)
Lily's career screens take the look of her stage (decided 2026-12-04, roadmap V6): **Beach club** (youth), **Varsity** in her school's colors (college), **Broadcast** (pro). Same layout and controls in all three; only the skin changes. Rec, the main menu and the Simulator keep the normal look.
- **How it's switched:** `#cmRoot` gets `data-look="youth|college|pro"` (`lookApply()`, called from `renderCM`). The chrome children (`#cmHud`, `#cmTick`, `#cmNav`, `#cmScreen`, `#cmInbox`) get class `lkS`, and the CSS block `[data-look="X"] > .lkS` sets the game's own variables (`--bg`, `--panel`, `--ink`, `--line`, `--ball`, `--sand`, `--leg`, fonts...) plus look tokens (`--lk-bar`, `--lk-acc`, `--lk-cell`...). Component variants are prefixed `#cmRoot[data-look="..."]`. The match arena, story scenes, overlays and toasts are left out on purpose, so matches keep the game look. `<html data-cmlook>` mirrors the look only while the career tab is open (`lookSync()`, also called from `setTab`), for the page background and the top tabs.
- **Which look:** `cmLook(c)` = the player's preference if set, else `CM.lk`.
  - Preference: localStorage `eli-look` (`auto`, `youth`, `college`, `pro`), set in Options > Look (cycles like Theme and Style). It sits with the other appearance preferences, not in the career save.
  - **`CM.lk`** (new saved field): the look of the current season. `cmNew` sets `'youth'`. `cmNewYear` sets `c.lk = c.stage` *after* the season closes, so the look switches at season end and the graduation year keeps the college look. Old saves without it get `cmLookGuess(c)`: a pro with a school and no "Pro tour" season yet is still in the graduation year, so `college`.
  - Each `CM.seasons[]` entry now stores `lk` (the look that season was played in), so highlights can later replay in their original look: wrap the replay in an element with `data-look` and give its children `lkS`.
- **School colors:** `SCHOOL_COL` gives each school a primary and secondary color (`SCHOOL_ALT` covers unknown names). `lookSchool(s)` runs them through `conFit`, which darkens a color in 5% steps until text on it (and it on the paper background) passes 4.5:1. Changed by the check: Sunset State orange #C8551E → #ab491a, Pacific Tech teal → #1b7676, Gulf Coast #0E5A44/#C98A12 → #0d513d/#8c600d, Prairie A&M gold → #806529, Lakeshore #1D4E89/#4F8FBF → #1c4a82/#3d6f94. Red River needs no change. The crest (`lookCrestHtml`) shows the school's initial; locked to Varsity before college it uses the committed school, or "Lily" in default colors.
- **Contrast fixes inside the looks:** youth Continue uses a deeper coral #C4482D (foam on #E8664A was 3.1:1); youth bad/negative text #A83A22; pro name plate #C2362A (ice on #E84A3C was 3.4:1); pro bad text #FF6B5E.
- **Fonts:** `lookFonts(lk)` adds one Google Fonts link per look the first time it's shown (Lilita One + Nunito; Graduate + Source Sans 3; Barlow Condensed + Barlow). Every stack ends in system fonts, so offline play works, just plainer.
- **Half-hour blocks** (Lily's Train > Hours only; Rec keeps sliders): `hbHtml` draws one cell per 0.5 h up to that row's max, with − and +. It's a `role="slider"` with `aria-valuenow`/`aria-valuetext`. Mouse: click a cell to set the hours to that point (clicking the last filled cell takes it away), or drag. Touch: tap only, so swiping still scrolls. Keys on a focused row: arrows ±0.5 h, Page Up/Down ±2 h, Home/End. All changes go through `hbSet` → `trSet` → `trLive` → save, so budget, energy, injury risk, XP and presets update as before. − and + use `aria-disabled` at the ends so focus isn't lost. On phones (or any touch screen) − and + are 44 px; rows with more than 16 cells wrap onto two lines.
- **Caption strip:** the court scene on Train has a strip above it (`stripHtml` for `cm`), with the coach's note and, in Broadcast, a "Training cam" live dot. Nothing is drawn over the players. `stripLive` updates it as hours change. The caption logic changed in the Train polish below.
- **Per-look pieces:** Beach club: plank nav, pennant caption, pill tabs, rounded cells, the coach's note as a pinned paper note. Varsity: shield crest, school name in the header, a stripe under the header, square tabs on a rule line, square cells. Broadcast: score-bug status bar, slanted tabs and presets, a NOW strip with a live dot, skewed cells, the ticker as a news crawl (pauses on hover/focus). With reduced motion, the live dot and the crawl stop.
- **Tests:** `tests/stage-looks.js` (part of `npm test`):
  - Contrast: every visible text in the career chrome on Train > Hours, all three looks and all six schools, computer and phone, needs 4.5:1 (3:1 for large text). Lowest today: youth 4.61, college 4.55 (Lakeshore), pro 5.45.
  - Season end: `v107-lily-graduation-year.json` (old save, no `lk`) shows Varsity in week 46 of the graduation year, and Broadcast after Continue crosses into 2048, with `lk: 'pro'` saved and the 2047 season entry marked `college`. `v108-lily-pro-look.json` is the new save shape.
  - Blocks: −, +, tapping, arrow keys; the phone page stays 390 px wide and + is at least 44 px.
- **Screenshots:** `docs/screenshots/stage-looks/`.
- **Not done yet:** Home, Calendar, Team and Career inherit the chrome but haven't had their own pass (the youth Home hero header looks low in contrast). Inside the career, the look overrides the Dark/Light theme. The graduation-year header subline still says "Pro tour" (N9).

## Highlights and Coach's Corner (Dec 4)
Lily's career only (Rec is out). Every finished career match, watched, simulated or skipped, already has full rally events (`M.rallies[].ev`), so recording works for all of them. Recording never touches the dice: the seeded career from 12 to 40 is identical with recording on, off and on `main` (`tests/highlights.js`, section 1).

**What is saved.** Never a match seed. A clip is the rally itself: `{s: set, p: score before the point, w: winning team, e: contact events, fl: sides switched at start, sp/mp/sw/tto, t: rally text}` plus the match meta: era, stage look `lk`, school colours `sch`, year/week/age, event name, round, opponents, partner (name, look, skills for the arena), result and set scores, opponent strength `ob`, match number `mn`, crowd, environment (venue, wind, sun, indoor), and the four players' looks and names. A Coach's Corner match keeps all its rallies (`rl`) plus a stat line `line {k, dig, ace, blk, gd}`.

**Shape (`hlClean`).** `HL = {v:1, eras:{youth, college, pro}, corner:[3 slots], last}`. Each era is `{cats:{<cat>:[{id, sc, ob, why}] up to 5}, clips:{<id>: clip}}`. Clips are shared between categories in the same era and pruned when no list points at them. Career best is worked out from the three eras when the page draws (`hlBestOf`); it is never stored. Old saves load with empty reels.

**Storage.** One key per part, not `eli-career`: `eli-hl-youth`, `eli-hl-college`, `eli-hl-pro`, `eli-hl-c0..c2` (Coach's Corner) and `eli-hl-last`. On claude.ai each part is its own db doc (`highlights/youth|college|pro`, `corner/slot1..3`, `corner/last`), written as `{v:1, d}` after a 0.7 s debounce, and listened to with onSnapshot. The claude.ai db limit is 256 KiB per document (25,000 docs, 100 MB total). After a full seeded career (12 to 40): youth 116 KB, college 100 KB, pro 125 KB; one Coach's Corner match is 22 to 50 KB. Every part stays well under the limit. Options > Save file export includes `highlights`, and import restores it.

**Categories and score (top 5 kept, higher is better, ties go to the stronger opponent).**
| Key | Name | Kind | Score |
|---|---|---|---|
| `rally` | Longest rally | moment | contacts (+0.01 per pressure level) |
| `dig` | Best dig | contact | dig value + 1 if her team won the point + 0.5 x pressure |
| `ace` | Aces | contact | 10 + 2 x pressure (+1 clean ace, no touch) |
| `stuff` | Stuff blocks | contact | 10 + 2 x pressure |
| `mpsave` | Match points saved | moment | facing match point: 10 (+3 if she then won the match) + 0.1 x play value |
| `comeback` | Comeback sets | moment | won a set after trailing by 4+ (3+ in a set to 15); clip = her last notable winning rally after the low point; score = deficit (+0.5 if it clinched the set) |
| `potm` | Play of the match | moment | one per match: best play value + 0.15 x contacts + 1.5 x pressure |
| `swing` | Hardest swing | contact | hidden until attack events carry a power number `pw` (see roadmap P5) |

Dig value = quality + hard-driven 2 + dive 1.5 + great 2 + pancake 2.5 + read early 0.5. Pressure = 1 when a set point is in play, +1 for match point.

**The notable rule (`hlPlays`).** Contact categories only count Lily's own contact. Moment categories count only when Lily's team wins the point **and** Lily made at least one notable play in that rally. A notable play is one of:
- a **kill**: her attack ends the rally (or the dig on it is lost), or she wins a joust at the net;
- an **ace**: her serve is an ace, or the receiver shanks it;
- a **stuff block**: her block with no cover;
- a **great dig**: a dig that isn't a shank, a touch or a free ball, and is great, a pancake, or a good dig (quality 1+) that was diving or on a hard-driven ball.
Her partner's play alone never counts.

**Replay.** `hlPlay(src, opts)` is the only new entry point. It builds the arena from the saved players and environment and runs the existing playback in `play.replay` mode (no logs, no XP, no save). The Stadium is wrapped in the clip's stage look (`hlBar`). Clips play at half speed, whole matches at 1x. `replayDone` and `endRally` hand off to `hlDone` and `hlLog` when `play.replay.hl` is set.

**Coach's Corner.** 3 slots plus `last` (the last match, cleared when the next match starts). Save from the result screen or the Career page. When all 3 are full, saving asks which slot to replace; removing takes two taps.
## Train polish (Dec 4)
- **Blocks read as hours:** `.hbc` is now a flex row. Each cell is `calc((100% - gaps) / --hbn)` wide, with `--hbg` (2 px, 3 px in Broadcast) between cells and an extra 4 px before each new hour (class `hp`, so about 6 px between hours). On a phone, rows over 16 cells break into two lines of whole hours (`per = 2 * ceil(n / 4)`, with an `s.hbr` line break). `hbSync` and `hbMax` count `i` cells, not children. Empty cells have no border and a faint fill (`--lk-off`).
- **Rules unchanged:** `trMax(B)` = max(8, round(B / 2)) still sets the cells: 16 in youth and high school (8 h), 20 in college (10 h), 26 as a pro (13 h). The fullest preset row is about 2.5 h (youth), 6 h (college) and 8 h (pro), and `trHe` gives 92% of a skill's weekly effect by 6 h and 96% by 8 h. A shorter display is proposed in `docs/suggestions.md`, not built.
- **Caption matches the scene:** `trSandTop(t)` picks the most hours among the on-sand keys (`SAND_K`: the six court skills, plyo, conditioning and sand speed). The caption ("Now drilling: <drill> · N h") and the animation (`stripStart`) both use it, so the scene and its words always match. If there's no sand work, the stretching (`rec`) scene plays. Weight room, film and recovery (`OFF_K`) go in an "Also:" note, biggest first (two at most on a phone). Rec's strip is unchanged.
- **Body losses:** `trGainHtml` wraps a negative body change (Lily only) in `.loss`: amber (`--lk-loss`: #8A4F00 on light looks, #FFB347 in Broadcast), with a real minus sign and a tooltip from `bodyWhy`. `bodyWhy` repeats `bodyWeek`'s maths. A trait falls when it sits above the level the week's work supports. Either the work is short (the tooltip gives the hours that hold today's value, by inverting `trHe`), or even full work can't hold it: age past 28 (`ageCapF`), a body still growing (`matF`), or, for the jump, too little strength for her weight (`relS`). Fatigue doesn't change body stats in the code, so it is never named.
- **Health cell:** the status bar shows "Health ● Healthy", or "Health <injury> · N wk". `cmInjName(c)` reads the injury's name back from the latest "Injury: …" inbox item from the last 10 weeks, otherwise it says "Injured". Nothing new is saved. The phone strip shows the same green dot.
- **Inbox:** Lily's inbox (`inboxHtml` with `m === 'cm'`) shows the newest five plus anything unread, then "See all (N)" / "Show fewer" (`ibAll`, not saved; focus stays on the button). Rec's inbox is unchanged.
- **Top bar:** `main[data-tab="cm"] > .tabs` (Menu, music, theme, Visuals) takes each look's button style while Lily's career is on screen: pills in Beach club, square outlines in Varsity, slanted plates in Broadcast. It has smaller padding on phones so all buttons fit.
- **Tests:** `tests/stage-looks.js` also measures the top bar's contrast and checks the polish in every look on both layouts: hour gaps, equal cell widths, no spill past the row, no hour split across lines, borderless empty cells, the caption with strength maxed, an amber loss with a cause, the health value, and the inbox (5, then 30 with focus kept).

## Match-stats harness (Key Rallies K0a, Dec 5)

- `npm run stats` (`tools/match-stats/run.js`) plays seeded headless matches and prints the adult women's headline cell. `--write` rewrites `reports/match-stats/baseline.{json,md}`. `--compare reports/match-stats/baseline.json` says "exact" when every count matches (same seeds, same engine); otherwise it lists rates that moved by more than 3 standard errors. Add `--strict` to make "not exact" a failure. Other options: `--matches N` (default 300), `--only "<text in the cell id>"`, `--game <file>`.
- It serves a copy of `game/index.html` with a hook at the end of the script and never edits the game. While a cell runs it swaps the dice (`rnd = srng(...)`, one seed per match from the cell id) and, in the weather cells, the conditions `newEnv` returns.
- The grid (`tools/match-stats/cells.js`, 108 cells): women at ages 12, 14, 16, 19, 24 and 30, at the typical level for the age (from `cmEvents`: tv 1.75, 3.4, 4.8, 6.25, 8.25, 9.5) and 1.25 tv either side; opponents 2 tv weaker to 2 stronger; player 1's body typical, short, tall, slow or fast (three times the matches); calm (sand gym), wind, sun, drizzle and heat; men at 24 and 30. Both teams come from `makeOpp` with random team identities. Doubles, best of 3.
- Attack outcomes are read from the event list: kill, error (`aerr`, hitter net, open-hand tip), stuffed (a `block` without cover), or play on. "First ball" is the receiving team's first attack straight after the pass; everything else is transition. Aces include shanked passes (as the box score does). Side-out % counts serve errors as side-outs, as real stats do.
- About 97 s for the full grid on the cloud machine (1.7 ms per match). The nightly run and CI don't run it.

## Match dice (Key Rallies K0b, Dec 5)

- **Match context** (`matchCtx(seed, random)`): one match's own dice (`srng(seed)`) plus the shared match globals (`ENV`, `PRESS`, `BIGV`, `FATN`, `SPM.on`). `ctx.run(fn)` swaps them in, runs, and swaps everything back, so nothing outside the match draws its dice and the match never draws anyone else's. `coachedMatch` is built on it (the old `withMatch`).
- **Stored seeds:** every watched match is played by `seededSim(us, them, fmt, plan, len, seed, from)` and records `M.seed`: career and Rec watched matches (`launchMatch`), Simulator matches, and coached matches (`driver.seed`, `M.seed`). Without a seed it takes exactly one draw from the outer dice. Automatic (unwatched) career, Rec, practice and Idle matches still draw from the career's own dice, so seeded careers play the same as before.
- **Re-simulations** after a game-plan change, timeout or fired ability use `resimSeed(M, k, why)`: a hash of the match seed, the rally they resume after and what changed (the plan itself for a re-plan). The same change at the same rally always gives the same rest of the match, however much playback happened before.
- **Hidden player state on resume** (Dec 6, audit R8): every rally record carries `hid`, the per-player state that lives on the player objects (`_use` ability counts, Target Lock `_lock` with the receiver as an index, Read & Erase `_ld`). A resumed match (`from`) restores it from the rally it resumes after. Before `abPrep`, it undoes the ability learning the discarded first simulation applied (`abLearn` records `_abBase`), so the rest of the match plays with the reliabilities the match started with, and learning is counted once. Each threshold note (`abNote`) fires once per match. `tests/match-dice.js` checks 6: resuming twice gives the same match and learning, the same as players who never played the discarded future. The shared match globals are still swapped by `matchCtx`; passing them explicitly was left for later.
- **Cosmetic dice** (`fxR`, `fxOne`, `rr`): everything in playback (`buildSegs` placement, sparks, shouts, sand), sprite canvas ids (`sprC`, now a counter) and the confetti. `buildSegs` reseeds them per rally piece (`hashN` of set, score, start and event count), so a rally is laid out the same way every time it is shown. Never use `rnd()` or `oneOf()` in playback or screen code: those are game dice.
- **What changed for seeded careers:** only that screens stopped drawing game dice. Checked: `main` with only `sprC` and confetti moved off the dice gives the same seeded careers (seeds 3 and 11, to age 17) as this branch. Headless matches are unchanged: `npm run stats -- --compare reports/match-stats/baseline.json --strict` says "exact".
- `tests/match-dice.js` (in `npm test`) checks all of the above.

## Spatial rally (Key Rallies K1, Dec 5, hidden)

Nothing on screen changes yet. When a doubles match runs with `plan.spatial` on, every rally also gets a physical timeline: where all four players stand and move, and how the ball flies between contacts. K2 and K3 build the human decisions on top of it.
- **Anchored design.** The timeline is built after the rally, from its event list (`spBuild(ev, T, plan, fmt, seed)`), on its own dice (`srng` of `hashN('sp:' + set + score + rally)`). It never draws match dice, so it can't change what happened. The odds only change through two hooks, and only when a player stands somewhere other than the AI's spot:
  - `spRecvAdj` (in `serveOdds`): the receiver's position against the serve's landing spot, by the time she needs to get there. At the AI spot it adds 0. Up to +4 points to the receive roll when she is already where the ball goes, down to -12 when she can't get there.
  - `spCoverAdj` (in `resolveAttack`): the digger's position against the shot (dig roll +6 to -14, same rule), and the blocker's hands against the shot's path (the block chance is multiplied by her shadow over the AI's shadow; 1 at the AI spot). Both are judged from the real set's contact point (`sq`; an option counts as tight, an overpass as off).
  - Overrides: `plan.spAt` (copied to `ev.sp.at`), keys `'r' + side + i` (receive spot) and `'d' + side + i` (defend spot), in the team's own frame `{u, v}`. With no overrides, results are identical to `main`. Today nothing sets them except the tests; K2 will.
  - Why anchored: with every player on AI the spatial model has to give today's results exactly (the K1 benchmark). Anchoring guarantees it by construction. Geometry replacing `BLK`/`DIG` outright is still possible later (Q1, decided after K4).
- **Frames.** Global: x along the court (net at 0; court side 0 at x < 0), y across (-4 to 4 m), z up. Team frame: u = metres from the net into the team's court, v = metres to the players' right as they face the net. Player 0 plays left (v < 0), player 1 right.
- **Bodies** (`spBody`): top sand speed `clamp(4.7 + 0.03 × spdE, 4, 7.8)` m/s (× 1.08 for men); acceleration `5.5 × v / 6.7` m/s²; reaction `clamp(0.34 - (read - 50) × 0.0018, 0.24, 0.46)` s; touch height from `bodyStats` (`S.touch / 100`). Movement time `spMoveT` (accelerate, then run); `spCovered` is the reverse. Sources: `docs/realism.md` section 6.
- **Ball** (`spFlight`, `spAt`): gravity 9.81; air drag on the horizontal speed `v = v0 / (1 + 0.037 v0 t)`; wind pushes along the court (`ENV.wind` × 0.037 × [0, 4, 7, 10] m/s², and the hitter aims upwind). Shots: hard swings 21 m/s (× 0.88 to 1.12 by power), cut 13, poke 8, rolls and high line lobbed. Balls that must cross the net loop higher until they clear it by 0.15 m.
- **AI spots:** receivers at u 5.8, v ±2.1; server at u 8.7; the blocker at the net (u 0.4 to 1.2) in the path of the shot the call takes away, the defender at u 5.6 to 6.2 on the open side (`spDefPt`); shot landing spots in `SP_SHOT`.
- **Timeline shape:** `{ v: 1, net, cs, seed, start, end, segs, fl, acts }`. `segs[side][i]` are movement pieces `{ act, t0, t1, x0, y0, x1, y1 }`; `fl` the flights `{ p0, p1, T, t0, k, ev }` (`rb` marks a ball that starts at the net: off the tape or the block); `acts` the contacts. Readers: `spPosAt(tl, side, i, t)`, `spBallAt(tl, t)`. Stored as `rally.tl` when `plan.spatial` is on; today only the tests and the harness turn it on, so no save holds one.
- **Measured** (full harness grid, 50,400 matches): every count identical to the baseline with the spatial model on. About 0.9 ms extra per match. About 5 ball flights per rally; rallies last 7.0 s from the serve on average (real elite women about 7 s). Serve flight: topspin 0.86 s, float 1.4 s, skyball 3.2 s. Standing out of position matters: receiving from the net corner raises aces + scramble passes against her from 11.0% to 16.2%; defenders out of position raise the opponents' kill rate from 42.4% to 45.7%.
- `tests/spatial.js` (in `npm test`): parity across 8 levels, then 24 matches of physics checks (speed and acceleration limits, continuous movement, flights land where the next contact is, contacts within reach and touch height, net clearance, kills and aces in, errors out, rally length, serve times), no match dice drawn, the same timeline every time, and the two hooks' effects. `npm run stats -- --spatial --compare reports/match-stats/baseline.json --strict` must say "exact".

## Key rally decisions (Key Rallies K2, Dec 5, hidden)

Nothing on screen yet; K3 builds the first screen on it. `krMatch(us, them, fmt, plan, len, seed, from, ci, on)` plays a match in which the career character (`us[ci]`) decides for herself in the rallies `on(k)` picks (k = rally number). `driver.decision()` is the pending decision, `driver.commit(decision, choice)` answers it once (a second answer is refused), `driver.next()` plays on. It switches the spatial model on (`plan.spatial`).
- **Decision points** (`manual.kr` in `rally()` and `attack()`), each a `krAsk` object `{ kind, player, options [{ id, label, m }], aims, area, now, info, see, _ai }`:
  - `receive`: before the serve, where she stands to receive (`area`: anywhere on her court). No dice: the serve isn't drawn yet.
  - `serve`: serve type (`SR.can`) and target (`aims`: receiver × zone, and her weak side if she has one).
  - `set`: bump, hand (a jump set on a tight pass if she has it), or attack on two.
  - `attack`: her shots (`AK.can`) and an aim point inside each shot's area (`krAimArea`). Within the area the odds don't change yet; the ball lands where she aimed in the timeline.
  - `adjust`: only when she sees the block commit (the same chance the AI hitter has, `pAdj`). She may change the shot. A fake can fool her.
  - `defend`: the opponents' set is up. As the blocker, her call (the ones she has learned). As blocker or defender, a spot she can still reach before the hit (`area`: `spReach`).
- **No manual bonus, by construction.** At each decision point the AI's choice is drawn first with exactly the dice an automatic rally uses (serve: type, receiver, weak side, zone; set: the option call; attack: shot type and shot; defend: the block call). Her choice then replaces it. `_ai` holds the AI's choice for the tests; screens must never show it (no recommendations).
- **Perception** (`d.see`): drawn once per decision point from its own dice (`srng(hashN('krsee:' + seed + ':' + n))`), never the match's.
  - The noise is `krSigma(skill, disguise) = clamp(0.8 - (skill - 40) / 75, 0.15, 0.9) + 0.35 × disguise`, applied as multiplicative noise on the real tendency (`krBlur`).
  - What she reads, with which skill and disguise:
    - Receive: the server's serve types and zones (Reading).
    - Serve: the receivers' passing (Reading).
    - Attack: the block call the blocker tends to make (`callMix`). Skill is (Reading + Hit) / 2 + 10 × Vision; a blocker with fakes adds 0.3 disguise.
    - Defend: the hitter's shot mix (Reading; Magician disguises).
- **Changing direction** (one rule for everyone, `spChangeT` / `spStartFrom`):
  - A run under way can be cut. Straight on costs nothing, sideways half a stop (speed / (2 × acceleration)), and reversing a full stop plus a 0.08 s plant step.
  - Contacts, jumps and recovery can't be cut.
  - The timeline builder's `go()` uses the same rule for every player, and so does the reachable area.
- **One-attack spots:** a defend spot goes in `ev.sp.once`, is read by `spCoverAdj`, then stored on the attack event (`spAt`) for the timeline. A blocker who chose a spot more than 1.2 m from the net blocks nothing: the attack is played as if no block were up (`bz = 'none'`, as after a pull), so no block, tool, block touch, jump, net fault or fake, the hitter gets the open-net bonus, the hitter's read sees no block, and either player may dig. The coverage view shows the same. The block shadow now falls off with distance from the net (a sign fix to K1's hook).
- **Timeline changes for everyone (no result changes):** runs can be cut and redirected; after a dig, the team that just attacked runs back into its defence (blocker to the net, defender deep); `tl.busy` holds when each player is free.
- `tests/key-rally.js` (in `npm test`) checks the following:
  - **Parity:** a human copying the AI gives exactly the AI's match, timelines included, across 10 matches and all six decision points.
  - **Rules:** only the career character is asked; commitment holds; perception is drawn once, and sharper for better readers; the change-of-direction costs.
  - **Random choices:** valid and physical.
  - **Her choices matter:** aimed kills land near the aim; receiving from the net corner gets her aced more; defending far off gives up more kills; a blocker who leaves the net blocks nothing (more kills against her, she digs more, and the coverage view shows no block).

## Key rally screen (Key Rallies K3, Dec 5, Simulator doubles)

The first playable slice. Code: the "Key rally screen" block before `updateCoachedResult`; markup `#krBtn` and `#krPanel` in the arena; test `tests/key-rally-ui.js` (in `npm test`).
- **Where:** watched Simulator doubles matches with Automatic coaching (`krTake`: no coaching driver, not a career match, not a replay). The button is hidden elsewhere.
- **Take rally** (`play.krReq`) queues the next rally. A second press cancels it. When playback reaches the start of that rally (`step`, before its set, timeout and adjust messages), `krStart` runs:
  - `krMatch(M.us, M.them, 2, current.plan, current.len, seed, from, ci, n === k)`, with seed `resimSeed(M, k, 'kr')` and from = the state after rally k−1;
  - for k = 0, seed `M.seed` and no `from`;
  - `ci` = the `isEli` player, else 0.
- **Playback waits** while `play.kr` is set (`step` returns early). Timeouts are off and game-plan changes wait (`toLeft`, `gpApplied`). Skip hands back first.
- **The panel**, `krShow` / `krRender` / `krDraw`:
  - title, score context, her read as chips (`krReadHtml`);
  - technique buttons with mastery pips; serve receiver, zone and weak-side buttons;
  - Commit, Reset, Hand back. The action row sticks to the bottom.
- **The overhead court**, `#krCourt`:
  - Global frame, 40 px per metre at 760 px wide, redrawn at its on-screen size: x along the court, net at 0, y up. Same orientation as the match view.
  - It shows everyone now (`spPosAt` at `d.now.t`, or `d.now.form` before the serve), her gold ring, the ball, her reachable area (box or `spReach` polygon), the shot areas (circles) or serve targets, her marker or aim, and rings at her previous decision.
  - Trails (on by default) add paths and ball flights so far. The newest flight is bright with an arrowhead; older ones are faded.
  - The block (`krShades`): the hands at the net (`spBlockPt`, ±0.45 m). Defend: the call in play (hers as blocker, her partner's as defender; a pull draws none). As blocker, the hands go where her marker is once she moves it, and none more than 1.2 m from the net. Adjust: the block she sees. Attack: her read of their block, line and angle each darker by its perceived share (`d.see.calls`).
  - Coverage (`krCover`, `KR_COV`): for each of the hitter's shots, what meets it where it lands: **Blocked** (the call's `BLK` value 2 or more), **Covered** (`DIG` 3 or more, after the pull's +3 for swings), **Open** (`DIG` -3 or less) or **Partly covered**. Same tables as the rally. Defend: a dot at each shot's landing spot (`spShotPt`), bigger for a likelier shot as she reads the hitter, from `d.cover(call, spot)`. The decision builds it: the tables plus `spCoverAdj` for her spot once she moves it, so the dots change as she drags. The shots chip shows the same colours. Attack: a badge on each shot area, from her read of their call (`d.see.calls`, averaged). Adjust: from the block and defense she sees.
  - The contact point (`krContact`): where the attack will be hit from (`spHitPt` of the hitter's side and index), with a dashed line from the hitter. Players attack from their own side, so after blocking on the far side she can be a few metres from it.
  - The key (`#krKey`, `krKeyHtml`): only what is drawn right now, each entry with its explanation in a tooltip (Ball so far, Paths, Last decision, You can reach, Your spot, Shot area, Serve targets, Contact, Block or No block, Blocked, Covered, Partly covered, Open).
  - Technique buttons explain each choice in their tooltip (`krTip`: block calls, sets, and the ability text for shots and serves).
  - Tap or drag sets the spot (`krClamp` into the area) or the aim (`krAimClamp`); a tap inside a shot's circle picks that shot. Arrow keys nudge by 0.25 m.
- **Commit** (`krCommit`) sends `{ tech, aim, spot }` to `driver.commit` (one-shot) and moves to the next decision of the rally.
- **Hand back** (`krHandBack`) commits `{}` for the rest (the AI's choices).
- **When the rally is decided** (`krFinish`), the match plays on to its end:
  - `M.rallies`, `sets`, `res` and `line` are replaced (as `liveFire` does);
  - the rally gets `kr` = her decision count, a highlights line and its timeline `tl`;
  - `play.krLast` holds it until its playback starts (`krHeld`).
- **Engine helpers added (no result changes):**
  - `spForm` (the serve formation, shared with `spBuild`);
  - `krForm` (the `now` of the receive and serve decisions);
  - aim areas on the adjust decision;
  - the attack and adjust decisions carry `hitter` (and adjust the set quality) in `info`, for the screen.
- **Stadium view:** a side sheet next to the court on wide screens (`stFit` makes room), a bottom sheet under the dock on phones.
- **Saves:** nothing new is saved (Simulator matches save only the result).

## Key rally replay (Key Rallies K3R, Dec 5)

Once a key rally is decided, the match view plays it from its recording (`rally.tl`) instead of the usual animation. Code: the "Key Rallies K3R" block after `krHandBack`; markup `#krSkip` next to `#krBtn`; checks in `tests/key-rally-ui.js`.
- **When:** `step` starts a rally with `kr` and a `tl` (`tlrOk`: doubles, not a highlight replay) with `tlrStart` instead of `setRallySegments`. While `play.tlr` is set, `step` runs `tlrStep` and nothing else.
- **Metres to the arena** (`tlrPt`): x = `NETX` − side sign × x × 17.25 (court lines 22..298 are 16 m), d = 0.5 + side sign × y × 0.11 (0.06..0.94 are 8 m), z × 13 (a 24-unit player is about 1.85 m). `play.krCi` (set in `krFinish`) says which player is her.
- **Players** (`tlrPlace`, after the clock moves, so players and ball show the same moment): `spPosAt` at the replay time. A lead-in walks everyone from where the last rally left them to their recorded spots at about 4 m/s (0.8 to 2.6 s), then 0.6 s of toss. `tlrActor` keeps only jumps, landings and footprints from the usual per-player frame.
- **Ball** (`tlrBall`): in the server's hand during the lead-in, the toss up to the serve contact, then `spBallAt`; after the last flight it stays where it came down.
- **Contacts** (`tlrCues`): each timeline act becomes timed cues for the usual animation fields (`drawT`/`swingT` for serves, `bumpPrepT`/`bumpT`, `setPrepT`/`setT`, `loadT`/`atkJ`/`atkT`/`swingT` for attacks with `jumpOf`, `jump` 14 and pose `block` for block jumps), the usual contact sounds, and a play-by-play line. A contact's event (serve type, hand or bump set, attack kind) comes from `rally.ev` in order of type.
- **Key Moments' effects:** the frame and label ("KEY RALLY", `play.keyAction`) for the whole replay, and `showKeyContact(..., 'live')` (burst, zoom punch, hit-stop) on each of her own touches.
- **Camera:** zoom +0.16 (eased in over the lead-in) on `play.tlr.cam`, which follows the ball with a 160 ms lag. Off with reduced motion, like Key Moments' zoom.
- **Speed:** at most 1× (`coachSpeed`), whatever the playback speed.
- **End** (`tlrEnd`): everyone at their recorded end spots, then `endRally` (score, logs, the usual pause). **Skip replay** (`tlrSkip`) ends it at once. Skip (the whole match) and a new match clear it too.
- **Results:** it reads only the recording, with its own effect dice (`fxRnd` from `'krfx:' + set + score`). `tests/key-rally-ui.js` plays one replay twice from the same start on a fixed 60 fps clock and requires identical frames and an unchanged match.

## Volleyball IQ (Key Rallies K4; in every doubles match since K4c, Dec 6)

Players read the other side and act on it, in every doubles match: careers, the opponents' own matches and the Simulator. `matchDriver` turns on `plan.iq` and the spatial model (`plan.spatial`) when `plan.iq` is unset; `plan.iq === false` plays the old AI (classic), and `plan.iq` without the spatial model does nothing. Singles has none. The Simulator's **Decisions** setting (`#planIQ`: Volleyball IQ, the default, or Classic (old)) is the only place that picks classic. Code: the "Key Rallies K4" block after `krNorm`, and the hooks marked K4 in `rally()`, `attack()` and `matchDriver`.
- **IQ** (`aiIQ`): 0.5 × Mental + 0.5 × Reading (`_rd`), minus 1.5 a year under 18 in youth matches, kept within 5 to 95. `iqW` turns it into how often a player acts on her read instead of her habits (the classic rules): `(IQ - 25) / 60`, kept within 0 to 1. Level comes in through the skills.
- **Reads** use the same perception as the career character's (`krSigma`, `krBlur`) and only what a player could know: tendencies, this match's memory, her own team's call. They are drawn with the match dice.
  - **Server** (`weakRead` in `rally()`): the passer she reads as weaker, using her read of their passing (noise 12 × σ) and how they have passed this match (`IQ.pass`). She serves the weaker one `0.35 + 0.45 × w` of the time (classic: 0.6). A coach's "weakest passer" order uses the same read.
  - **Receivers** (`iqRecvShade`, at the start of `resolveServe`): her read of the serve types and zones (with memory). She takes the spot within 1 m of her usual one (0.5 m grid) that gains most by `spRecvAdj`'s rule, if any gains.
  - **Blocker** (`iqCall`): her read of the hitter's shot mix (`shotMix`, blurred, then memory). Each call she knows is valued by the usual tables: the chance of a kill, minus a stuff, minus a hitting error, for each shot (`iqVal`), minus 0.2 × the lost-signal chance. She picks by `iqPick` (a soft choice, `IQ.tau` 0.03). Only when the call is "read". A coach's fixed call is still followed.
  - **Hitter** (`iqTilt` in `shotWeight`): how she expects the blocker to call (his scouted mix `callMix`, then the calls she has seen him make). Shot weights × `exp(w × (value - best) / IQ.tauH)` (0.06). She sees the block more often: `pAdj` uses (hitting + IQ) / 2 instead of hitting alone.
  - **Defender, not the blocker** (`iqDefPrep`, at the start of `resolveAttack`): her read of the shot mix. She takes the spot within 1 m of her usual one for her team's call that gains most by `spCoverAdj`'s rule. It goes in `ev.sp.once`, so the timeline shows it.
- **Memory** (`S.mem`, updated by `iqMemAdd` after each rally, handed to the rally as `plan._mem`): per player, shots by direction, serve zones, block calls, and passes (count and sum of quality, an ace counting −1). It's in the match state, so a timeout replay resumes it. It pulls a read toward what was seen with weight `n / (n + k0)`, `k0 = 3 + 12 × (1 - w)`: smart players learn faster.
- **Key rallies:** the career character's AI choices use the same model (Q2). Her own reads (`see`) show the blocker's real mix of calls (`iqCallMix`). A spot she doesn't choose is her own IQ's spot, and a spot she chooses is never moved.
- **"They adjust" is gone (K4c).** The team-level mid-match adjustment (`oppAdjust`: after a timeout or side switch, the opponents changed their game plan once a set and the watched match paused to ask "Answer it" or "Keep playing") was removed for every AI, classic included. Each player's IQ and her memory of the match do the adapting.
- **Measuring:** each part can be switched off for measurement (`plan.iqOff`: `tgt`, `recv`, `call`, `tilt`, `adj`, `def`, `mem`). The stats harness plays IQ like the game; it takes `--iq-off`, and `--classic` for the old AI.
- **Tuning knobs** (`IQ`): `lo`/`span` (the IQ to w ramp), `k0`/`k1` (memory), `tau`/`tauH` (how sharply reads beat habits), `tgt` (serve targeting), `pass`, `near`/`step` (shading). Measured effects are in `key-rallies.md`, "K4a as built".
- `tests/ai-iq.js` (in `npm test`):
  - off is exact, and on is repeatable;
  - no manual bonus: a human copying the AI gets exactly the AI's match;
  - timelines stay physical;
  - nobody starts a move within their reaction time after a serve or attack;
  - the shot stays hidden: a test-only patch swaps the shot actually hit, and the call and the defender's spot must not change (a planted cheat fails it);
  - memory makes blockers take away a repeated shot more often;
  - unset is on, the Simulator plays it by default, and its Classic (old) setting plays the old AI.

## Tactical coaching test build (v107)

**Being replaced by Key Rallies** (approved by Eli on 2026-12-05). The design, an audit of this engine (what is reused, extended or replaced) and the phased plan are in `docs/key-rallies.md`. Step KM (Q4) removed Key Moments' manual contact bonus and every suggestion, because they conflict with the new design (no manual bonus, no recommendations). The rest of Key Moments stays until K8.

- Simulator doubles offers Automatic (default), Key Moments, Manual (blocks), and Manual (custom). In Manual (custom), check any coached touch under Auto-delegate to let the AI handle it throughout the match. Serve receive is automatic in every mode. The setup choices apply when the next match starts, and the scoreboard names the active coaching preset. An unrecognized preset uses Automatic.
- Key Moments plays the first ten points of each set automatically and opens at most one wheel per rally. A player can be offered each skill once across the whole match, including when they delegate the offer. A player may finish a match with no opportunity for a skill. The AI chooses the serve type and serve receive stays automatic.
- The serve gate looks for an aim with at least a 5.5% base ace chance from the current serve matchup. The block gate requires at least a 24% estimated block chance for a learned call, averaging over the hitter’s normal shot mix. The attack gate looks for a learned shot with at least a 70% estimated kill chance against typical line or angle coverage. The setter must have a playable pass, multiple techniques and at least an 82% chance of a clean, good or perfect set. The dig gate looks for a hard-driven or out-of-coverage ball with at least a 48% estimated chance of control. These are prompt thresholds. They use the existing touch calculations and do not consume a random draw or display hidden opponent odds.
- The shared match driver suspends before the coached contact outcome. It retains the event prefix and resumes the same rally once. Delegate and the checked auto-delegated touches use the same Automatic decisions and randomness.
- Playback slows up to two segments before a coached decision, eases down further as contact approaches, and holds there until the coach chooses or delegates. The wheel follows the active player and dims players outside the decision. On our serve both receivers stay at full contrast with a gold outline through the delivery. Hover the question mark near the relevant player or tap it for context. The button moves to the court corner when the wheel would cover it.
- Opponent scouting starts with the first ten completed points in each set. The live feed omits the pre-match opponent strategy briefing. After ten points, serve context compares observed receptions and defense context describes clear line or cross-court tendencies from each hitter's completed attacks. When samples are thin or mixed, the scout shows receptions or swing counts already seen. Higher Block or Reading needs fewer observed swings to name a clear tendency. The live dig prompt reveals the incoming shot only when the defender’s Reading is higher than the hitter’s Hit. Weaker readers get a neutral approach until the swing plays.
- The server chooses a learned serve type and can aim at the body, deep corner, short court, seam, or sideline. The target enters the existing placement risk and reception calculations. Setting uses a single technique wheel; its note describes the ball ("Scramble pass: low and off target.", "A hard ball to hand set cleanly.", "A clean pass to set.") without naming a technique. Learned hand, jump, and attack-on-two options remain conditional on the setter and situation. Attack uses the hitter’s configured learned shots. Block calls depend on the active blocker. Dig choices reuse the existing coverage table and learned tomahawk modifier.
- **No suggestions (KM, Dec 5).** No choice is marked or highlighted, and the panel never says which option to pick or promises an edge. It still reports what has been seen: "Has favored line this set.", "<name> has struggled more with serves this set.", and on serve targets "<zone> has put the most pressure on the pass so far." (`serveAimRead`, after ten points). `coachAdvice` returns only a note. `blockRead` returns only a note. `digRead` keeps `bestCover` for the dig gate only; it isn't shown.
- **No manual bonus (KM, Dec 5).** `KEY_SERVE_EDGE`, `KEY_BLOCK_EDGE` and `KEY_ATTACK_EDGE` and their branches are gone. A coached touch uses exactly the same odds and draws as an automatic one. A shot the player picks is the shot that is hit in every coached mode (the hitter's "Read the block" switch is skipped for chosen shots; before KM, Manual (custom) could still switch it). `tests/block-coaching.js` checks this: it plays about 6,000 seeded Key Moments, each once normally and once with Key Moments switched off after the choice, and requires identical rallies.
- Locking in a Key Moment or a manual call frames the court and shows the selected action. The ball flight slows into contact even at 8×. The recorded outcome drives feedback in live play and on replay. Aces, stuff blocks, and kills get the strongest punch-in and impact frames. Live balls get shorter impact cues, and misses get a red marker and a descending note. Highlights lists rallies with an actual human choice in either mode. Automatic and delegated rallies are available in Play-by-play, with normal court animations. Reduced motion keeps the captions and skips the added camera movement and hit-stop. The result lists each played Key Moment with its call, pre-point score, contact outcome, and a direct replay. Finishing or skipping a replay restores the final score, prior speed, and focus to the replay button. Opponent adjustments stay in the log and play continues.
- Game Plan edits and timeouts take effect at the next point. Skip delegates unresolved choices. Replays use completed events. Careers and larger formats use synchronous simulation.

## Block jump timing (playback only, Dec 3)
Before, the blocker's jump was cued from the end of the set (the hitter's contact), so the blocker peaked about 50 ms after contact and had usually landed before the ball got there. A stuff met the blocker on the sand.
- **Where:** `blockJump()` in `buildSegs()`, called from the attack branch. `blockCue()` now only does the fake slide (fake3/fake4).
- **Rule:** takeoff = (when the ball reaches the block) − rise time `lead(hgt)`, but never sooner than `BLOCK_READ` (60 ms) after the hitter's takeoff (`hitCue`, at −(lead(J) + 10) from contact). Heights are unchanged: 14 for stuffs and touches, 10 otherwise.
- **When the ball reaches the block:** the end of the attack flight when it finishes at the block (stuff, block touch, tool, antenna, hitter into the net). Otherwise the moment it crosses the net, from `netT()`, which flies the ball the way `step()` does, including beach wind (`windX()`, now shared with `step()`).
- **Which segment:** if takeoff falls before contact, the cue sits on the segment that ends on contact (set, option pass, overpass dig or overset) and uses an estimate of where the ball is going (seeded zones, no playback randomness). If it falls after contact, the cue sits on the attack segment and uses the real flight, read on its first frame. If the contact segment was played in an earlier coaching build (a dig decision), the blocker jumps on the attack segment, at the start at the latest.
- Placed kills cache the landing spot when the approach cue first needs it. The jump cue, ball flight, and defender's chase use that spot. The candidate spots are seeded by rally and contact, independent of court-effect random draws. This fixes the case where a shorter poke crossed the net after the blocker had already reached the top of the jump.
- **Cues** can now give `at` as a function. `step()` evaluates it each frame until the cue fires.
- **Unchanged:** match results, rally events, scores and stats (simulation code untouched). Pull calls and blockers who drop off to dig still don't jump.
- **Measured** with `tests/block-timing.js` (seeded doubles, frame by frame at 1×). The test replays the poke from seed 1, rally index 92 with three court-effect seeds and checks the ball target and block height. Run with `--report --file <old copy>` to measure another version.

## Older UI work (v107 overhaul, Dec 2 fixes)

Shipped; details moved to [`docs/archive/handoff-ui-v107.md`](archive/handoff-ui-v107.md). The code is the source of truth for layout (`LAY()`), Continue, tooltips and Esc.

## Player world (Dec 6, audit R11 piece W2 + U2)
- **Where:** `src/17-world.js` (the world: no page, storage, screen or career code, never the game dice; `tests/world.js` runs it in plain Node) and `src/30b-lily-world.js` (Lily's side). The world also holds the shared data that used to sit in src/30: names, cities, `CM_SCHOOLS`, `CM_DIV`, the points tables `CM_P`/`CM_TM` and the calendar `CM_CAL`.
- **Save:** `C.cm.world` = `{ v, seed, r (its dice state), y (season), nx (next id), P (players), done (event keys played), L (Lily's own results) }`. A player: `i` id, `n` name, `by` birth year, `pt` potential, `o` OVR now, `a` archetype (`WD_ARCH` index), `ls` look seed or `lk` a kept look, `st` y/c/p (youth, college, pro), `sc` school index, `m` partner (0, an id, or `'L'` for Lily), `rt` retirement age, `res` results in the last 365 days, `k` kept (part of Lily's story), `rv` a current rival (their pair doesn't split). A result is one number, `wdEnc(week, tier, finish)` = week index × 1000 + tier × 20 + finish, with `WD_TIER` and `WD_FIN` positions: **append only**. About 63 KB in a seeded career at 30 (the whole career save about 87 KB, was 25 KB).
- **A season** (`wdSeason`, at Lily's new year): 28 new 11-year-olds; everyone moves along their curve (`pt` × `WD_AGE`, with last year's form fading); at 19 the best 15 of each year play college (best players to the best schools) and the rest stop; at 23 the best 10 college players turn pro; pros retire at `rt` or below OVR 54 after 26; pairs stay together by `WD.stay`, everyone else pairs with the nearest player at their level (college: same school). Players who stop are deleted unless kept.
- **Events** (`wdEvents`, from `CM_CAL`): every youth event for all four age groups, the college tournaments (not duals), and each pro stop as a Tour event and a Challenge event (Olympics and Finals take the teams with the most points). Entry lists cluster around the event's level (`WD.field`); a seeded bracket is played by `wdWin` (fitted to the engine). Seeds and points are still a placeholder (last 365 days, the old points tables) until the FIVB ranking piece.
- **Lily:** a new career makes its world from one draw of the career dice (`cmStart`); an older save makes it once in `migrate()` from a seed taken from the save (`cmWorldInit`): her rivals and partner join with their names, looks and head-to-head. Partner offers (`cmWorldOffer`) are real players near the offer's level (same school in college; pro stars 26+, projects 25 and under), and her choice leaves their old pair (`wdLilyPair`; the old partner goes back, `wdLilyRelease`); her partner's world OVR follows their skill sheet each week. Rivals (`cmWorldRival`) are real teams a little above her and always enter her events. Entering an event gives it an entry list (`E.wd`); each opponent is the team closest to the round's usual strength (`tgt`, as before). **For now the opponent plays at `tgt`, not its own rating, so her difficulty is unchanged;** the real tour piece switches this. When her event ends, `wdPlace` gives everyone in it a finish consistent with her results. KOTB random partners and subs are still made up on the spot. Events she isn't in run at the end of each week (`cmWorldWeek`). An event entered before the update has no `E.wd` and finishes on the old rules (fixture `v111-lily-mid-tournament-rivals.json`).
- **Balance** (seeded careers 12 to 30, the first-option driver from `tests/lib-career.js`, seeds 7 to 30; win %): youth 35.7 → 35.9, college 19.5 → 20.9, pro 22.8 → 26.5, OVR at 30 67.1 → 67.3. Within the spread between seeds (two halves of `main` gave pro 19.4 and 26.0).

## Lily's calendar (data, Dec 6, audit R12 piece C1)
- `CM_CAL` (src/17, with the world) holds the season for each stage as a table: `youth` (field strength by age in `base`, six events with `add` on top), `college` (weekly duals rule, then four events with `add` on the school's base or a fixed `base`), `pro` (the tour-stop rule in `stops`, the Olympics rule in `olympics`, then the Finals). Event fields: `w` week, `n` name, `tier`, `fmt` (pool, double, cap, kotb; none = plain bracket), `rounds` (4 by default), `need` (entry rule: `rank`, `wins` or `prank`).
- `cmEvents()` turns this season's table into events of the same shape as before (`w, name, kind, base, tier, fmt, rounds, need`). To change an event, edit the table. Checked identical to the old code in every stage, year 2038 to 2074, week, age, school and pro points level, and the seeded career (`tests/highlights.js --base`) is identical to `main` from 12 to 40.

## Where data lives
- Career save: localStorage `eli-career` and (on claude.ai only) db doc `career/main`. Without `window.claude` the game saves to localStorage only ("Saved on this device only"), which is what the desktop builds use.
- **`savedAt`** (Dec 6, audit R2): every `save()` stamps `C.savedAt` (ms). When `career/main` first arrives, the copy with the newer `savedAt` wins; the device copy is judged by the value it had at page load (`bootAt`), so repair saves during start-up don't make it look newer. A newer device copy is written up to the account. With no `savedAt` on either side the account wins, as before. Highlights docs still take the account copy.
- **Save warning** (`saveWarn`, `lsPut`): if this device refuses a write (`eli-career` or an `eli-hl-*` part), a small "Not saved on this device" bar shows at the top, with a tooltip pointing to Options > Save file, until a later write to that key works. Test: `tests/save-safety.js`.
- Simulator's Eli stats: db doc `stats/eli` (claude.ai only).
- Highlights and Coach's Corner: localStorage `eli-hl-*` and db docs `highlights/*`, `corner/*` (see Highlights above).
- Real-life sync: db doc `reallife/latest` (claude.ai only). It holds dates for logs, weigh-ins, and per-game 1-5 ratings. No notes and no chip answers. The page listens with onSnapshot.
- **Save repairs** (`migrate()`, Dec 6, audit R4): every fix an older save needs (Lily's body numbers and training hours, `yr0`, abilities, the old-partner fix and offers, rivals and goals, the stage look; Bare's abilities and body) runs once, after a save is loaded, synced from the account, imported, or a career starts, and is saved at once if anything changed (`migrateAndSave`). `renderCM` and `renderEC` never repair or save (they still run the gameplay checks `specMaybe` and `ecAchSync`). The save carries a version, `C.sv` (`SAVE_V` = 2; missing = 1). A future repair that depends on the version reads `C.sv` before `migrate()` sets it. Test: `tests/save-migrate.js`.

## v106: physicality update
- **Body model**: height, standing reach (1.33 × height), vertical, strength, speed, conditioning, weight and build. Everything is judged against `refBody(g, tv, age)`, a typical player at that level. The gap turns into match modifiers for hit, block, dig, pass, set, serve, power and fatigue rate. Fatigue builds with rallies played. Nets: men 243 cm, women 224 cm, youth 213/224.
- **Training in hours**: weekly budgets are youth 8, high school 12, college 20, pro 25. Rec hours depend on the life plan (beach 9, balanced 6, family 2.5, work 2, rest 0; +25% in summer). Sliders cover the 7 skills plus strength, plyo, conditioning, sand speed and recovery. Returns diminish (2.4 h constant), weekly skill XP is capped (XMAX 71), energy cost scales with load, and injury risk scales with hours over budget. Body traits drift toward what the week's work supports. Presets (`trPreset`: Balanced, Skill, Athletic, Taper, Rest) never plan more than the budget: `trFit` scales a preset down if it's over, rounds to half hours, then trims the biggest rows (Dec 6). Players can still add hours past the budget by hand.
- **Lily**: a "choose her past" start with no archetype stat boost. She has a growth curve, knee and shoulder injuries, and 11 specializations in tiers I to III, offered as a decision with "Decide later". Specs can run on Auto or Manual; Manual means 2.5× strength for 8 rallies once a set, with a Fire button in watched matches. Scouting shows opponents' bodies and specs.
- **Rec is hidden** (Dec 6): `bareShow()` shows the Rec Career menu entry, the Rec tab and the Bare chip only when the save already has a Bare career (`C.ec`). `setTab('ec')` falls back to Lily's career otherwise. Existing Bare careers play on unchanged.
- **Rec**: logged real weeks play out as Eli actually lived them. Hours over budget cost family and work. Game ratings give temporary form nudges. League night is Wednesday.
- **Other**: an ask-once sheet confirms Eli's and Lily's body numbers. Opponents have gender, bodies and team colors. Idle Tour is hidden.

## Specialization tiers
Picking the same spec again (up to III): ability strength ×1 / ×1.5 / ×1.9, XP in its skills +20% / +28% / +36%, skill ceiling +4 / +8 / +12. Picks need the spec's value at 41 / 51 / 63 (one pick at 16, one in college, one as a pro). Win-rate effects of tiers II and III have not been measured yet.

## Balance (seeded, 6 Lily careers from 12 to 30)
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

**Spec tier I, change in win %:** Read & Erase +4.5, Third-Set Legs +4.1, Perfect Feed +3.8, Trouble Ball +3.0, Steal +3.0, Target Lock +2.6, No-Look +2.1, Lost Cause +1.8, Wind Whisperer +1.5 (with wind; its ability does nothing while `WXOFF.wind` is on), Lockdown +1.2, Double Up +0.8.

## Eli's item art (Dec 5)
- **Human-made**, in `art/items/` (Aseprite sources plus PNGs). `PIXC` holds the colored 16x16 icons: `trophy`, `trophy2` (major titles: Nationals, NCAA, Finals, Olympics champions; shelf `fin`) and `medal`. `icon()` draws a `PIXC` entry in its own colors, and the 8x8 `PIX` set otherwise.
- **Ball:** the Ball setting's new first (default) option, `hand-drawn`, draws `ELI_BALL_PX` (4x4), turned a quarter per spin step. Saves that picked another ball keep it, and no save field changed.
## Court camera (Dec 5)
- `CZ` (0.75) in `game/index.html` shrinks ground positions in `proj` toward the court's center (`CZY`). Heights (`z`, jumps, `NETH`) and sprite sizes are not scaled, so a player (24 tall) is about 1.85 m and the net (30) about 2.3 m against the 16 m court. Every court drawing goes through `proj`, so changing `CZ` is the one knob. Gameplay is untouched.

## Mannequin placeholder characters (Dec 4)
- **Placeholder art** until the human-made final art. Source and build: `art/mannequin/` (README there). `python3 art/mannequin/build-game-sheet.py` stacks body, shorts, tank and ponytail and embeds the sheet as base64 in `MQS.src`.
- **Recolor, not redraw:** the sheet's pixels are key colors (`MQK`, 15 of them: skin 3, hair 4 + scrunchie, top 4, shorts 3). `MQC` holds the four characters' colors in the same order. `mqSheet(ci)` builds and caches each recolored sheet.
- **Who is who:** court slot = side x 2 + (index in side mod 2): 0 Lily (or whoever is first on our side), 1 partner, 2 and 3 the opponents (`mqSlot`, `mqSlotOfP`). Bigger formats repeat the pairs.
- **Bare stays classic** (Eli, 2026-12-04): any match with Bare on court (`mqEli()`: rec matches, and Simulator matches where Bare plays; Lily is also marked `isEli` in her own matches, so `mqEli` skips her by name) draws everyone classic, and so do Eli's own screens (home scene, training strip, talk scenes).
- **Where:** `player(slot, ...)` wraps `sprite()`. It's used for match players (and the indoor floor reflection), scoreboard portraits, the career home training scene, the training strips, and the talk scenes' Lily/Eli and partner. Also Lily's own portraits (top bar, player card, menu, stat strip; `sprC(..., f, 0)`), her current partner's card (slot 1) and the rival pair (2, 3). Portraits drawn before the sheet loads are redrawn when it has (`MQS.wait`). The referee, fans, Prez, coaches, family, Eli's own screens, partner-draft and opponent scouting cards (several people would look identical), roster previews and the look editor stay classic (the mannequin can't wear the look options).
- **Poses:** `MQP` maps game poses to sheet cells; unknown poses use idle. `brush` and `hold` (retired frames) borrow hands-on-knees and hands-on-hips.
- **Size:** `MQ_H` = 24 world pixels for the 32-pixel idle frame, about the classic sprites' height. The coaching highlight outline is one sheet pixel wide.
- **Human-made frames:** `set` and `set-finish` are Eli's own drawings (2026-12-04, `art/mannequin/eli/`; json `"made": "human ..."`). Their heads sit where the hair offsets already were (set `[1,2]`, set-finish `[0,0]`). `SET_ARM_OVER_HAIR` in the builder lists the forearm pixels that go in front of the hair; it replaced `SET_ARM_OVER_FRINGE`, which held coordinates for the old frames.
- **Setting:** Visuals > Characters (`C.scene.chars`): `mannequin` (default) or `classic`. Old saves with no value or a retired value (`16-bit`, `atlas (test)`) get the default. Fixtures: `scene-classic-characters.json`, `scene-retired-16bit-setting.json`.

## Tuning knobs
- `SPEC_T [41,51,63]`; conditioning thresholds [74,82,89]; vertical [34,44,51]; Sand Hound = skill threshold + 3.
- Lily `cap.vj` 52. Bare's vertical cap = vj/0.85 + 4, so his current routine holds about 27".
- `WXOFF` `{wind, drizzle}`, both `true` (Eli, Dec 5): weather is switched off. `newEnv` still draws the same dice in the same order, then sets wind strength to 0 and turns drizzle into overcast, so heat and sun come up as often as before. Every wind and drizzle rule is still in the code; setting both to `false` brings the weather back exactly (the stats harness is exact against the old baseline). While wind is off, Wind Whisperer's ability does nothing, and `specOpen` hides it from new picks: Lily's pick screen and new opponents' and partners' specializations (Eli, Dec 6). Players who already have it keep it; its tooltip says the ability is off, and its serve and pass XP and caps still count. The harness's forced `wind` and `drizzle` cells still measure the switched-off rules. Wind pushed many serves over `KEY_MIN.serve`, so without it Key Moments offers about half as many serve moments at pro level (0.27 per match instead of 0.49); `tests/block-coaching.js` uses a 95 server (was 85) to keep its serve sample above 1,000.

## Known open points
- Body-heavy training underperforms balanced, which is realistic but could be debated.
- A partial real week fills the rest with the chosen plan.
- Simulator on a phone is still one stacked page (no sub-tabs yet). Player cards in the Simulator keep some of the older, heavier borders.
- Calendar, Team and Career screens got the clean look and some notes moved into tooltips, but no new table layouts.
- Fonts load from Google Fonts; offline desktop builds fall back to system fonts until the fonts are bundled.
