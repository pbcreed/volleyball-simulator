# Realism sheet and gap report (Key Rallies K0c)

**Status:** Eli answered section 7 on December 5 (see there), and the match dataset is now in (section 4b). Nothing in the game changes because of this file. It does two things:
1. It collects real beach volleyball numbers, each with its source and how much to trust it.
2. It lists where today's engine differs from them, with options for each gap.

Eli's choices: gap 1 keep; gap 2 verified (section 4b), then option B, built in Key Rallies K4b (December 7); gap 3 later; gap 4 keep today's numbers as a best guess; gap 5 remove wind and drizzle for now (its own pull request). Until a change is built, the Key Rallies engine (K1 onward) copies today's engine exactly.

Read this before you change balance numbers, the match engine's rates, or the spatial model's physics. Today's engine numbers come from `reports/match-stats/baseline.md` (300 seeded matches per cell, made by `npm run stats`).

## How much to trust each number
| Grade | Meaning |
|---|---|
| **A** | Rulebook, or the number is in the study's own words (abstract or quoted text) |
| **B** | Peer-reviewed, but either the number reached me second-hand, or it comes from a related group (indoor volleyball, another sand sport, a small sample) |
| **C** | Unverified: a website, an unnamed study, or my memory of a rulebook |

**What I could not do:** downloading the papers was blocked in this environment, so every number comes from search excerpts and abstracts. Grade B and C numbers should be checked against the full papers before they become tuning targets.

**The match dataset (December 5):** Eli allowed the public TidyTuesday dataset (2020-05-19): 76,756 FIVB and AVP matches from 2000 to 2019, with scores, seeds and, for about 14,300 of them, per-player attack, serve, block and dig counts. Its numbers are grade A (counted from thousands of real matches) and are in section 4b. Only totals are used here; no player names.

## 1. Rules and equipment
| Item | Real | Grade | Engine today |
|---|---|---|---|
| Court | 16 × 8 m (8 × 8 per side). It shrank from 18 × 9 in 2001. | A | No metres yet. Playback uses a 2:1 world (320 × 160), the same shape. |
| Net, adults | Men 2.43 m, women 2.24 m. Coed plays on the men's net. | A | `NETS` 243 / 224 ✓ |
| Net, 12U | 6'11½" (2.12 m) in USA Volleyball's quick guide; some leagues use 7' (2.13 m) | B | 2.13 m ✓ |
| Net, 14U | 7'4" (2.24 m) for girls and 7'4⅛" for boys, in AAU and local rules. I didn't find the current USA Volleyball beach rulebook text. | B | 2.24 m ✓ (boys and girls) |
| Ball | 260–280 g, 66–68 cm around, 0.175–0.225 kg/cm² | C (from memory of the FIVB rulebook; the search didn't show the text) | Not modelled. K1 needs it for flight. |
| Scoring | Sets to 21, win by 2; third set to 15; switch sides every 7 points (every 5 in set 3) | A | `LENS.best3` ✓ |

## 2. Bodies and movement
| Item | Real | Grade | Engine today |
|---|---|---|---|
| Elite height | About 179 cm for women and 194 cm for men, from a model of Spanish players (players get taller as the level rises) | A | `refBody` at pro tour (tv 8.25): 176 / 189 cm. Elite pro (9.5): 178.5 / 191 cm. Women match; elite men are 2–3 cm short. |
| Reach | Not found for beach players | — | 1.33 × height (settled rule) |
| Jump on sand | Spike jump 60 cm on sand vs 67.7 cm on a hard court (elite Austrian players, −11%). Countermovement jump −13% for women and −9.4% for men. One review says women's sand jump varies little. | A (spike), B (countermovement) | `sandK`: 80–90% of the hard-court jump (−10% to −20%; faster players lose less) ✓. The slow end is a bit beyond what was measured. |
| Typical elite sand jump | 60 cm (spike jump, above) | A | Pro tour reference body: 47 cm (women), 61 cm (men). Elite pro: 49 / 64 cm. |
| Attack height above the net | Not found | — | Pro tour: 57 cm (women), 69 cm (men). 12U: about 12 cm, so a typical 12-year-old barely reaches over the net. |
| Sprint on sand | 20 m in 3.41 s on sand vs 3.09 s on a hard court; top speed 6.67 vs 7.58 m/s (elite female **beach handball** players) | B (another sand sport) | Not modelled. Speed only changes skill modifiers (`bodyMods`). |
| Reaction time | About 0.35 s for volleyball players vs 0.41 s for non-athletes (a website citing an unnamed study). A 2013 study found no difference between volleyball players and sprinters. | C | Not modelled |
| Rally length | Women 6.9 s per rally (2010–11 World Tour). Men 9.5 s (2023 Elite 16 and 2024 Olympics), with a work-to-rest ratio of 1 : 2.4. Rallies have grown longer over the years. | A | No clock. 5.1 contacts per rally at pro tour. |

## 3. Ball speeds
| Item | Real | Grade |
|---|---|---|
| Serve, fastest per player | FIVB World Tour 2005–12: men averaged 98.3 km/h (fastest 114); women 80.0 km/h (fastest 86.5). These are each player's best serves, so typical serves are slower. | A |
| Serve, indoor reference | Jump serves 83–91 km/h; float serves 41–48 km/h | B (indoor) |
| Serve mix, women | Jump float 44.8%, standing float 32.8%, jump spin 22.3% (more than 3,000 elite serves) | A |
| Serve mix, men | Jump spin about 47% (women about 20%) | C (source unclear) |
| Spike | No radar measurement of beach spikes found. Indoor: about 90–101 km/h (small radar study). The roadmap's 70–90 km/h for women's beach spikes has no source. | B (indoor) / C (beach) |

None of these exist in today's engine. K1 needs them for flight times and for what a defender can reach.

## 4. Match rates (the yardstick)
Engine columns: even teams at pro tour (age 24, tv 8.25) and elite pro (age 30, tv 9.5), women unless noted. From the match-stats baseline with volleyball IQ in every doubles match, after Key Rallies K4b and its realism re-tune (gap 2, option B; December 7).

**December 9 weekly re-tune.** Graded digs (decision 2026-12-09, `key-rallies-systems.md`, "Dig placement") had moved these numbers: pro efficiency fell to .325 and .354, digs per set rose to 9.9 and 11.0, and youth moved the most (12U efficiency .144 to .011), because every defender, a 12-year-old included, got the full benefit of a good spot. The re-tune makes that benefit grow with the defender's ball control (none below a dig skill of 20, all of it from 80) and gives back the pro kill rate through `GAP2` (dig 0.22 above 45, was 0.2 above 55). Women at 24 and 30 now: side-out 64.7 and 65.0, kills 50.4 and 50.9% of attacks, efficiency .369 and .398, digs per set 8.2 and 9.1, stuffs 1.06 and 0.82. 12U is back where it was (efficiency .143, digs 5.5); 14U to college sit a little more defensive than before graded digs (efficiency .198, .218 and .294, against .222, .249 and .319). The tables below show the new numbers.

**December 11, before the next weekly re-tune.** Eli's Key Rallies picks 3B and 5C (the right read lands in full, opponents adapt harder; `key-rallies-systems.md`, "Dig placement" and "Memory") moved the pro numbers again, toward defense: women at 24 and 30 now side out 64.1 and 63.1, efficiency is .341 and .352 (real .378 and .411), and digs per set are 8.9 and 10.7 (real 7.8 and 6.1). The table below still shows the December 9 numbers. The next weekly re-tune starts from `reports/match-stats/baseline.md`.

**December 13 weekly re-tune (Eli, 1A).** Most of the Dec 11 drop came from extra attack errors after "aim matters" (4C): errors with blocked attacks were 15.1% and 12.6% of attacks (real 12.4% and 10.1%). Aiming near a line now raises the error chance less (`KR_AIM.err` 0.45, was 0.7; `key-rallies-systems.md`). Women at 24 and 30 now: side-out 64.9 and 64.4, kills 50.5 and 50.1%, errors with blocks 14.3 and 11.9%, efficiency .362 and .382 (real .378 and .411), digs per set 7.7 and 9.1 (real 7.8 and 6.1). Youth and the level gaps are unchanged. Elite digs stay high; the other two options measured were fewer pro digs (`GAP2.dig` 0.30: efficiency .381 and .409, kills 52.9%) and half of each (.372 and .405).

**December 15 (Eli's Key Rallies picks; pro attacking not re-tuned yet).** Eli's Dec 15 picks make late shot switches rare and computer defenders act on a read half as often (`key-rallies-systems.md`, "Late switches are rare"). Hitters find the open shot less often, so women at 24 and 30 now: side-out 62.8 and 61.0, kills 44.3 and 42.8%, efficiency .294 and .304 (were .315 and .324; real .378 and .411), digs per set 9.7 and 11.9 (were 9.5 and 11.8; real 7.8 and 6.1). College efficiency .249 (was .259); 12U .140 (was .147). A re-tune to the real numbers was measured and held back: every setting that lifted pro efficiency to about .37 and .40 (`GAP2.dig` 0.5, or an attack-side bonus, or a mix) also made upsets about twice as common, because a match of traded side-outs is closer to a coin toss. A pro team one level down (8 points) won 12% instead of 7%, an elite one 20% instead of 10%, which breaks the tour formula's agreement with the engine (`tests/world.js`); with the formula re-fitted to it, the better seed lost 36% of tour matches (real range 26 to 35%). The choice is Eli's (`docs/suggestions.md`, Dec 15).

| Measure | Real (elite) | Grade | Engine 24 | Engine 30 | Verdict |
|---|---|---|---:|---:|---|
| Side-out (receiving team wins the point) | Women 61% of points in side-out, 39% in break point | A | 64.7% | 65.0% | **About 4 points high** (was 2 to 3 before K4b; see gap 2; the Dec 8 serve receive change moved it 0.1 to 0.3 down) |
| Side-out, men | No verified number found | — | 64.4% | 65.4% | Unknown |
| Receiving team scores on its first attack | Women 53%, men 56% of side-out chances | B (second-hand citation of a 965-match study) | 48.3% | 49.2% | **About 4 points low** (was 8 to 11 before K4b) |
| Attack success, all attacks | Set winners 55.6%, losers 50.0% (elite women) | B | 50.4% | 50.9% | ✓ for the losers' figure; the dataset's 50–51% (section 4b) matches |
| Aces | Men 4.7% (9,096 serves) and 5.1% (2003 event); about 7% in a mixed sample | A | 6.1% | 6.0% | ✓ (no women's number found) |
| Serve errors | Men 12.1% and 7.7%; about 13% in a mixed sample. Jump serves miss 12% vs standing 4.2% (men). | A | 9.9% | 8.8% | ✓ |
| Block use, women | Block on 47.7% of attacks, fake block (pull) 41.6%, no block 10.6% (Swiss elite and sub-elite players, 2015) | A | Not measured | — | A target for K1–K2's defender choices |
| Rallies per two-set match | Men 80 ± 13 (all World Tour matches 2000–10). The same study found two-set matches 10 rallies shorter for men in 2006–10 than in 2000–05, so the recent figure is likely nearer 75. | A | 74 (men 74) | 73 | Probably ✓ (gap 1) |
| Three-set matches between even teams | About 40% | B | 39% | 39% | ✓ (the engine's "even" teams vary a little) |
| Upsets | No published beach upset rate found. NCAA top seeds won 96.5% of duals against non-seeds. A model on 10,095 AVP and FIVB matches gives about 55% to the higher-ranked team when nothing else differs. | B / C | +1 tv: about 95% wins; +2 tv: about 100% | — | Open question (gap 1) |

Two independent sources (first-attack scoring and overall attack success) say the same thing: real elite attacks end more rallies than the engine's do. Side-out still matches, because the engine makes up the difference in later attacks.

### Men compared with women
- **Real:** men serve harder (fastest serves 98 vs 80 km/h, A) and use far more jump spin (C). They score a little more on the first attack (56% vs 53%, B). Their ace and error rates sit in the same range as the mixed samples.
- **Engine:** men play exactly like women, apart from the net height and bodies. Every men's row in the baseline is within noise of the women's row.

### Youth and recreational play
- **Real:** I found no published beach numbers for 12U–16U or for rec leagues. Junior studies (U19, U21) found mixed results and small samples.
- **Engine:** at 12U, aces are 10.6%, serve errors 10.6% and side-out 55.0%. The attack kills 39% of the time, and 42% of sets are won by 8 or more points. By 16U the engine is close to adult rates (aces 5.8%, side-out 60.8%).
- **Eli's own experience is the best reference here** (question 4).

## 4b. The match dataset (FIVB and AVP, 2000–2019), grade A
Counted from the TidyTuesday file (a script that prints totals only, no names). "Serves" = points played (every rally starts with a serve). Attack errors in volleyball statistics normally include blocked attacks, so the engine's column adds its attack errors and its stuffed attacks. Per team per set unless noted. Women first, men in brackets.

| Measure | AVP women (men) | FIVB women (men) | Engine 24 | Engine 30 | Verdict |
|---|---:|---:|---:|---:|---|
| Matches with full statistics | 6,519 (6,519) | 628 (646) | 300 | 300 | |
| Kill % of all attacks | 50.3 (53.3) | 51.2 (53.8) | 50.4 | 50.9 | ✓ since K4b (was 45.8 and 41.8) |
| Kill %, match winners / losers | 55.5 / 45.1 | 57.1 / 45.6 | | | The B source (55.6 / 50.0, set winners) agrees for winners |
| Attack errors incl. blocked | 12.4 (15.5) | 10.1 (12.5) | 13.5 | 11.1 | A little high at 24 |
| Hitting efficiency (kills − errors) / attacks | .378 (.378) | .411 (.413) | .369 | .398 | ✓ since K4b (was .318 and .306) |
| Aces per serve | 5.9% (4.3%) | 6.9% (4.3%) | 6.1% | 6.0% | ✓ (the missing women's number) |
| Serve errors per serve | 9.3% (9.7%) | 11.5% (11.1%) | 9.9% | 8.8% | ✓ |
| Stuff blocks per team per set | 0.87 (1.53) | 0.96 (1.54) | 1.06 | 0.82 | ✓ since K4b (was 1.31 and 1.08) |
| Digs per team per set | 7.8 (5.9) | 6.1 (4.8) | 8.2 | 9.1 | ✓ at 24, still high at 30 (was 9.6 and 13.0) |
| Attacks per point played | 1.32 (1.22) | 1.23 (1.17) | | | |

All matches with a score (AVP 11,230 women and 13,768 men; FIVB 24,810 women and 25,798 men):

| Measure | AVP women (men) | FIVB women (men) | Engine (even teams) | Verdict |
|---|---:|---:|---:|---|
| Three-set matches | 29.1% (31.1%) | 32.0% (34.5%) | 35–39% | ✓ (the real figure mixes all matchups, so even teams would be higher) |
| Sets to 21: the loser's average points | 15.7 (16.2) | 16.1 (16.7) | 16 | ✓ |
| Sets to 21 won by 3 or less / by 8 or more | 33% / 27% (37% / 21%) | 37% / 22% (41% / 17%) | 35% / 20% | ✓ |
| Rallies per two-set match | 72.8 (74.0) | 73.9 (75.4) | 73–74 | ✓ |
| Match length, median | 42 min (47) | 39 min (42) | | |
| The better seed wins, seeds 1–4 apart | 65.0% (59.8%) | 57.5% (55.9%) | | Upsets are common (gap 1) |
| The better seed wins, seeds 5–12 apart | 79.6% (73.2%) | 69.3% (64.8%) | | |
| The better seed wins, seeds 13+ apart | 92.7% (89.6%) | 80.5% (76.9%) | +1 tv: about 95% | The engine's level gaps decide more than real seeds do |

**What it settles:**
- **Gap 2 was real** (fixed by option B in K4b, December 7; the numbers below are from before it), with grade A numbers: pro attacks score 50–51% for women (53–54% for men), against the engine's 41–45%. The engine makes up for it with about 1.3 times too many stuff blocks for women (1.6 before volleyball IQ) and too many digs, more so at the higher levels, so side-out and match length still come out right.
- **Serving, set scores, rally counts and three-set matches already match.**
- **Upsets (gap 1, kept):** seeds aren't the game's tv scale, so this can't be turned into a target directly. But seeds 13 or more apart still lose 7–23% of the time, while the engine's 1 tv gap (about two thirds of a rating band) wins about 95%.
- **Men (gap 3, later):** men kill about 3 points more, ace less (4.3% against 6–7%), block about 1.6 times more and dig less. The engine plays men exactly like women.
- **Limits:** statistics exist for only part of the matches (mostly AVP). Seeds come from entry points, not true strength. Nothing here covers youth or rec play.

## 4c. The player world: other teams' results (December 6)
Everyone else's matches are decided by a formula (`wdWin` in `src/17-world.js`), not the engine. Checked by `tests/world.js` on three 20-season worlds.
- **It agrees with the engine:** the chance of beating a team 1 or 2 levels (8 or 16 OVR) away matches the engine's own results in `reports/match-stats/baseline.json` within 3 points in 23 of 24 women's cells (the outlier is the engine's own 12U quirk, where 2 levels down wins less than 1 level down).
- **Its upsets match the real tour:** on the real tour shape (Futures, Challenge, Elite16, Worlds, Olympics, Finals; entry and seeds by entry points, decision C2) the better seed wins, by seed gap. The real numbers come from the top level, so the check uses Elite16, Worlds and Olympics matches:

| Seeds apart | World (top level) | Real FIVB women | Real AVP women |
|---|---:|---:|---:|
| 1 to 4 | 60.3% | 57.5% | 65.0% |
| 5 to 12 | 70.5% | 69.3% | 79.6% |
| 13 or more | 83.6% | 80.5% | 92.7% |
| Overall (all pro tiers), the better seed loses | 34.8% | 26.5 to 34% (10,095 AVP and FIVB matches, 2002–2019; 34% for women) | |

  By tier the better seed wins (gaps 1–4 / 5–12 / 13+): Elite16 59.7 / 71.6 / 80.9%, Challenge 56.2 / 67.1 / 74.4%, Futures 53.1 / 58.2 / 65.3%. Futures fields are close in strength (rating spread 2.8 OVR against 4.3 in Elite16), so seeds decide less there; no real numbers for the lower tiers were found. Seeding by true rating instead of points would give 60 / 73 / 86%: the ranking's noise is what brings the top level down to the real rates.
- **Points** ([FIVB 2026 Beach Pro Tour regulations](https://images.volleyballworld.com/image/upload/fl_attachment/fivb-prd/rfjn6irn4hhqqvn1ila5.pdf), [format summary](https://en.volleyballworld.com/news/bpt-format), grade A): 1st place Elite16 600, Challenge 400, Futures 200, World Championships 800, Finals 0; the full tables by finish are in `WD_TOUR`, divided by 6 in the game. The Olympics use the World Championships table (a game assumption).
- **Game assumptions (no real data found, grade C):** 28 new players a year, 15 of them play college, 10 of those turn pro (about 125 pros, average age 27); retirement around 33 (28 to 40); a pro pair stays together into the next season 62% of the time (45% after an Olympic year), and 1.2% of pro pairs split at any event week, so about half of pro pairs are together a year later. Youth and college upsets have no reference. Tour: which tiers world teams enter (Elite16 ranks 1–28, Challenge 9–64, Futures 25 and below, skipping 1 week in 5), Futures travel paid by the federation, a federation place in the Futures qualifier when Lily misses the cut, travel costs and prize shares.

## 5. Gap report: what differs, and the options
Each option says what it would change. Any change to match rates also moves career balance, so the seeded career comparisons in `docs/handoff.md` would be re-run before and after.

### Gap 1. How much a level gap decides a match
- **What the engine does:** a team 1 tv better (8 skill points, about two thirds of a rating band, B to BB being 1.5 tv) wins about 95% of matches, and 2 tv better wins nearly all of them. Between even teams, the loser of a set to 21 averages 16 points, 35% of sets end within 3 points, and 20% by 8 or more.
- **Evidence:** weak either way. Real rallies per match look about the same as the engine's (above). What 1 tv means in real-world terms is the game's own scale, so this is partly a feel question: how often should a lower-rated team pull off an upset?

| Option | For | Against |
|---|---|---|
| **A. Keep** | Career balance stays as it is; results track effort and training closely. | Upsets almost never happen; a level gap feels like a wall. |
| **B. Add "form on the day"** (a small random swing for each team in each match) | Upsets and close matches become more common, and average rates don't move. | Career results get noisier; the seeded career tables all change. |
| **C. Flatten how skill turns into points** | Upsets become more common the cleanest way. | It changes every rate a little and is the hardest to tune. |

To choose B or C, Eli would also set a target, for example "a team 1 tv better wins about 80% of the time".

**Eli's choice (December 5): A, keep.** The dataset (section 4b) shows real upsets are more common than the engine's; that's there if he wants to revisit it.

### Gap 2. Attacks end too few rallies at the top levels
- **What the engine does:** at pro tour, the receiving team scores on its first attack 44% of the time (real: about 53% for women, 56% for men). All attacks succeed 45% of the time (real: 50–56%).
- **The trend runs backwards:** the engine's kill rate falls as the level rises (46% at 24, 42% at 30, 38% for the strongest elite tier). Real elite attacks succeed more often, not less.
- **What stays right:** side-out, because the engine adds extra digs and later attacks (9.6 digs per set at 24, 13.0 at 30).
- **Evidence:** two sources agree, but both are grade B, so the first step is to check the full papers or the match dataset.
- **Verified (December 5, section 4b):** the dataset confirms it with grade A numbers. Pro attacks score 50–51% (women), the engine's 41–45%. It also shows the engine's other half of the story: too many stuff blocks for women (about 1.6 times before volleyball IQ, 1.3 since K4c), and too many digs.

| Option | For | Against |
|---|---|---|
| **A. Keep** | No balance change; side-out already matches. | Elite rallies run longer and more defensive than real ones; the trend runs backwards. |
| **B. Shift points to the first attack** (stronger attacks or weaker defense at the high levels, tuned so side-out stays about 61%) | Closer to real elite play; shorter rallies; defense and digging matter a bit less. | Changes the value of defensive specializations and digging bodies; career tables move. |
| **C. Verify first, decide later** | No change built on second-hand numbers. | The gap stays until the data is checked. |

**Eli's choice (December 5): C.** The check is done (section 4b): the gap is real. **Then B (December 7, Key Rallies K4b choice 8B), built:** on the volleyball IQ engine a defender's skill above 55 adds less to her digs and strong blockers stuff less (`GAP2`, `handoff.md`). Pro women now kill 51% (24) and 51% (30), hitting efficiency .38 and .40, stuffs 1.1 and 0.8 a set, digs 7.9 and 9.2; youth levels barely move. **Left over:** side-out rose to about 65% (real 61%; it was 62 to 64), and first-attack scoring is 49% (real 53%, grade B). Lowering the first-attack bonus brought side-out down but also cut youth side-out by about 4 points, against gap 4, so it was left out. Level gaps (gap 1) are unchanged.

### Gap 3. Men play like women
- **What the engine does:** men's rates equal women's.
- **Real:** men serve harder and use more jump spin, and score a little more on the first attack. This matters for Eli's own rec career (men's and coed nets) and for men's opponents.

| Option | For | Against |
|---|---|---|
| **A. Keep** | Simple; the men's aces and errors already sit in the real range. | The men's game has no character of its own. |
| **B. A men's profile** (serve mix and attack power tuned to men's numbers) | More realistic men's matches; the jump-spin serve becomes a real choice. | Needs verified men's numbers first (side-out, kill rates). |
| **C. Later** (with gap 2's data check) | One tuning pass instead of two. | Waits. |

**Eli's choice (December 5): C, later.** The men's numbers are now in section 4b for when it comes up.

### Gap 4. Youth numbers have no reference
- **What the engine does:** no correction is proposed, because there's nothing to measure against.
- **The question for Eli:** do the 12U and 14U numbers in section 4 look like the youth beach you know? The main candidates are the 10.5% ace rate, the 10.7% serve error rate, and how lopsided sets are.
- **Eli's answer (December 5):** there's nothing to measure against, so today's numbers stay as the best guess.

### Gap 5. Weather has no reference
- **What the engine does:** strong wind adds 1.5–3 points of serve errors, drizzle takes 2–3 points off kills, and an indoor sand gym has slightly fewer aces.
- **Real:** I found no measured numbers.
- **Proposal:** no change.
- **Eli's choice (December 5): remove wind and drizzle for now** and try weather again later. Heat (tired legs) and sun in the eyes stay. Beach matches get no wind and no drizzle; a drizzle day becomes an overcast one, which has no effect on play and already hides the sun, so heat and sun come up as often as before. The weather code stays behind one switch (`WXOFF`). **Built in its own pull request (December 5):** in the match-stats harness it takes about 1.4 points off serve errors and 0.6 off aces at pro level (age 24: 11.3% → 9.9% and 7.0% → 6.4%), both still inside the real range; kills, blocks and digs don't move beyond noise. The engine columns in sections 4 and 4b are the new numbers.

## 6. Physical defaults for the hidden spatial model (K1)
K1 needs physical numbers that today's engine doesn't have. They are hidden, and K1 must still reproduce today's rates. So these numbers mostly set timing and what is physically reachable, which Key Rallies (K2–K3) will show. They were proposed defaults; **Eli approved them on December 5** ("fine").

| Default | Value | Based on |
|---|---|---|
| Court and nets | 16 × 8 m; nets from `netOf` | Rules (A) |
| Ball | 0.27 kg, 0.67 m around; gravity 9.81 m/s²; air drag about 0.035–0.04 per metre (standard air, a typical ball drag coefficient) | Rules (C) and physics |
| Wind | Today's wind strengths (0–3) as a steady push on the ball. A float serve wobbles more, and more in the vertical plane (2020 float study, B). | Engine and B |
| Running on sand | Top speed about 6.7 m/s for a fast adult woman (men about 8% faster). About 1 s to cover the first 3 m from a ready stance. Scaled by effective speed (`bodyStats.spdE`) and by youth growth (`matF`). | B, with my own derivation (C) |
| Reaction to a contact | 0.30–0.35 s before the first step | C |
| Contact height | Reach + sand jump (`bodyStats.touch`), exactly as today | Engine, matches A/B |
| Serve speeds | Jump spin: women 70–80, men 85–98 km/h. Jump float 50–65. Standing float 45–55. Scaled by power. | A for the elite top end; the rest C |
| Attack speeds | Hard spike: women 70–90, men 85–105 km/h. Shots (cut, poke, roll) 25–50. Scaled by power. | C |
| Rally clock check | Women's rallies should average about 7 s and men's 8–10 s at elite level | A |

## 6b. Training with a partner (December 9)
- **What the game does:** passing, setting, hitting, defense and blocking hours give 1.1x XP on a day Lily trains with her partner and 0.85x alone; serving, mental and body work are the same either way. Her partner's schedule allows 2 days a week in youth, 4 in college and 3 as a pro (`PT_SH`, `docs/partners.md` section 9).
- **Real:** game-like practice with other players builds the team skills better than isolated drills in studies of youth volleyball (U-17 boys, game-based against drill-based training), and coaching bodies recommend it (USA Volleyball, "game-like training"). Grade C for the size: I found the direction, not a number. The two rates are set so that the default (Auto days) grows Lily about as fast as before (12 seeded careers to 30: OVR at 22 56.1 / 55.8, at 30 69.1 / 68.8, wins 30.7% / 31.9%); a first try at 1.2x / 0.9x added about 1 OVR and 5 win points, too much without a source.
- **Open:** the days a week are a guess from how youth clubs, college programs and pro teams usually practice; no source.

## 6c. Partner chemistry and court side (December 10)
- **What the game does:** chemistry has three parts (`PT_CP`, `docs/partners.md` section 10). Communication sets the block-call and seam-call numbers that one chemistry number set before, Trust the morale bonus, Rhythm the setting bonus; a pair with all three equal plays exactly as before. Court side: a player on her off side passes and hits up to 3 points worse, shrinking by 4% a match as she gets used to it (`PT_SIDE`).
- **Real:** interviews with elite two-person teams, beach volleyball among them, name communication and trust as the core of a partnership, and the partner relationship as something that grows or wears down over time (Wickwire, Bloom and Loughead 2004). Coaches describe left-handed and right-handed players as suited to one side: a right-side player attacks with the ball on her hitting arm's side, and the passing angle changes with the side. Grade C for every size: I found no measured effect of chemistry or of playing the off side, so the numbers reuse the old chemistry effects unchanged and keep the side cost small.

## 6d. Career extras: coed 4s and skills contests (December 11)
- **Coed 4s rules (A):** USA Volleyball's Co-Ed 4's rules: two women and two men on court at all times, no rule that a woman must touch the ball. Adults play on the men's net (section 1). FIVB 4x4 rules: 16 × 8 m court, sets to 21; age-group nets are the same for boys and girls: 2.00 m for 12 and under, 2.12 m for 14 and under, 2.24 m for 16 and under. The game uses these by age (`xcNet`, src/30d), and the men's 2.43 m from 17.
- **What the game does:** a coed day is three games of one set to 21 against local players near her level. Skill XP is set to what a doubles game of the same length teaches (`XC.coedXp`, measured in `tests/career-extras.js`), Mental XP is doubled, and each game gives +4 energy (a doubles match costs 7). No injury roll, as for her doubles matches.
- **Real:** sport participation in adolescence goes with fewer depressive symptoms later (B: Jewett et al. 2014). The energy and Mental numbers have no source: they are Eli's rule (Q6, casual play should refresh her), kept small.
- **Skills contests:** clubs and camps hold them; the pro tour doesn't (fan fests do sometimes, C). Each try succeeds with 0.5 + (her rating − the field's level) / 40, between 8% and 92%; a game assumption with no source. A contest gives 8 XP in its skill (+4 for a top-3 finish), about one short practice of reps.

## 6e. School offers (December 11)
- **Scholarships (A):** beach volleyball is an equivalency sport: a program's scholarship budget is split into partial awards, and D1 programs that opt in can now fund up to 19 players ([Better at Beach](https://www.betteratbeach.com/blog/how-many-beach-volleyball-scholarships-are-there-in-2026-the-new-19-scholarship-rule)). The shares by tier and ranking, and the $1,000 a year a full share adds to her NIL budget, are game assumptions with no source.
- **Coach style:** a coach's emphasis decides where practice time goes; +10% XP in two skills is a game assumption, kept small.

## 6f. Reputation (December 11)
- **Real:** pro beach players earn much of their income from sponsors, and a few top teams take most of it; tournaments hand out a few wildcards at the organizers' choice (C: no numbers found). The game's reputation scale, the sponsor money ((rep − 25)² × $0.45 a week: about $25,000 a year at 60, $71,000 at 80, nothing below 25), the NIL money and the partner-odds effect are game assumptions with no source, left for the weekly re-tune.

## 6g. Playable drills (December 11)
- **Real:** focused practice with clear feedback on each rep teaches more than the same hours done on autopilot (the "deliberate practice" idea from expertise research), but no study gives a number for one good session (C: no number found).
- **What the game does:** a well-played drill raises one skill's training for the rest of the week, up to x1.5 for five perfect reps (Eli's pick, a deliberate exception to "no manual bonus"). It is a game assumption, capped so a drill can't outweigh her real hours; measured effect on a whole career is in `docs/handoff.md`, "Playable drills".

## 6h. Coach Mode: personalities, chemistry, morale and the coach's attributes (December 14)

- **Real:** coaches and sport psychologists describe pairs in two-person sports in terms of roles and temperaments that fit or grate, and name communication and trust as what a partnership is built from (the sources under 6c). Coach quality shows up in athlete development, injury rates and motivation in the coaching literature, but no study gives numbers for beach volleyball (C).
- **What the game does:** eight personality types on a ring with a fixed chart of clicks and clashes, five traits from 1 to 20, a coach's five attributes, and morale. Every size is a game assumption with no data behind it, kept small on purpose: the best coach is worth about 2 rating points to a player next to an ordinary one, about 40% fewer training injuries, and a faster-growing partnership. The numbers and the measured effect are in `docs/coach-mode.md` (section 14, Stage 2 as built).
- **Recruiting (Stage 3):** a junior signs with a coach when her interest reaches a bar set by her standing; interest is a sum of visible parts (the coach's attributes, results, a watch, a pitch, who is already signed, her loyalty to her partner). Real juniors and families do choose private coaches on reputation, results and fit, but every size here is a game assumption (C), and nothing is rolled. The parts are in `docs/coach-mode.md` (section 14, Stage 3 as built).
- **Several pairs (Stage 4):** a coach with two or three pairs gives each a share of what he adds: an even split, or 60% to one pair in focus. Real private coaches do divide their hours between athletes, but the shares are a game assumption (C). Matches on several courts at once are how real tournaments run; each match is still the engine's own, point by point.
- **The coach's money (Stage 5):** a private beach lesson in the U.S. runs $40 to $150 an hour before court fees, the court is paid by the family on top, and a year of weekly private lessons costs a family $4,400 to $8,000 (Better at Beach, parents' cost guide 2026, https://www.betteratbeach.com/blog/how-much-does-beach-volleyball-training-really-cost-a-parent-s-honest-guide-2026) (B: one coaching company's survey of the market). The game's fee is two sessions a week for a pair at $60, $90 or $130 a session by reputation, inside that range. The coach's travel costs, the assistant's wage ($300 a week), the club salary ($350 a week), the starting cash and every size in levels, reputation and season goals are game assumptions (C). Junior events pay no prize money.
- **Coaching during pro matches:** the AVP's 2026 player handbook allows instruction whenever the ball is dead until the next serve is authorized, plus walking and talking at side changes and calling time-outs (https://avp.com/wp-content/uploads/2026-AVPPlayerHandbook-Aug2026.pdf) (A). The game does not have a pro coaching job yet; this is noted for when it does (`docs/coach-mode.md` section 15).
- **The coach's control (Stage 6):** game assumptions, not measurements: a personal focus moves 2 skill hours a week; a full week suits a Workhorse and a light one a Free spirit by half a morale point a week; a talk is worth +4, +1 or -3 morale by type; a kept promise +2 or +3 and a broken one -8 or -10 and a point of reputation (`CO_CTL`, `src/36f`). Real junior events at the local and regional level are open entry, which is what Enter models; a national championship takes a bid, which the game does not model yet (a pair gets in by its level).

## 6i. Coach Mode: the college and pro jobs (December 15)

Eli chose round game numbers marked as assumptions, with real coaching rules where they are known (2026-12-15). What is real and what is assumed:

- **Duals (A):** five pairs ranked 1 to 5, the school that wins three courts wins, pairs play in order of strength (the NCAA rules modifications cited in `docs/coach-mode.md` section 4). The game plays this, except that its six schools have four or six pairs, so many duals are three courts: a simplification of the game's small world, not a real rule.
- **Rosters (B):** NCAA Division I beach rosters are capped at 19 from 2025-26 ([NCSA roster limits by sport](https://www.ncsasports.org/recruiting/ncaa-roster-limits-by-sport)). The game's schools have 8 or 12 players (two or three newcomers a year), far under the real size. Not modeled: scholarships.
- **College pay (B, a few public figures):** a head coach at a mid-size public program was on $73,000 ([UNF Spinnaker, coaches' contracts](https://unfspinnaker.com/116083/latest/inside-the-contracts-a-breakdown-of-unf-athletics-coaches-salaries-bonuses-and-performance/)); a head coach at a top program on $100,000 in 2020, rising $5,000 a year ([Tiger Rag, LSU contracts](https://www.tigerrag.com/?p=22403)); a Division I assistant's posting at $54,080 to $55,000 a year (University of the Pacific, intercollegiate.co job 305630, read December 15). The game pays an assistant $1,050 a week ($54,600 a year) and a head coach $1,400, $1,900 or $2,400 a week by the school's standing ($72,800, $98,800, $124,800 a year). Round numbers set from three data points: an assumption, not a market survey.
- **Coaching during college matches (A):** time-outs, side changes and between sets, never during play (same NCAA document). The game's talk opens at the pair's own time-outs and between sets at every level; side changes are not a window yet.
- **Coaching on the pro tour (A, a test rule):** the international federation's "Beach Volleyball Coaching Regulations (Test)", version 5.0 of November 2025, put a coach beside the team at Beach Pro Tour events: instruction at warm-up, time-outs, technical time-outs, set intervals and exceptional interruptions, not between rallies, and the coach or the captain may call the time-out ([the regulations](https://inside.cev.eu/media/532ct3vw/coaching-guidelines-test-_v5_clean.pdf); approved as a test by the FIVB Board in April 2025, [minutes](https://www.fivb.com/wp-content/uploads/2026/01/03.1-Days-1-2_BoA-Minutes-10-11-April-.25_clean.pdf)). It is a test, not yet a permanent rule. The game's windows (time-outs and set breaks) already match it, so Coach Mode keeps one set of windows at every level. The U.S. domestic tour allows more (6h).
- **Pro coaches' pay:** no public figures were found for what a pro pair pays a coach. A national federation posted a beach national team assistant coach's job at $120,000 to $145,000 (USA Volleyball posting, read December 15), which is a federation salary and not a pair's retainer. The game's pro job (`CO_PRO`, `src/36j`) pays a weekly retainer of $1,600, $1,000 or $600 by the pair's place on the tour ($83,200, $52,000 or $31,200 a year) and 10% of the pair's prize money. Both are game assumptions (C), set so that a top pair's coach earns about what a mid-size college's head coach does.
- **A pro's tiredness (C):** the world's pro teams are decided at their ratings and have no energy, while a coached pair has Lily's energy rules (7 a match). So that a coached pair is not worse than the same pair uncoached, a pro's rating is taken as what she plays at energy 75 (`CO_PRO.eMid`): up to 4% over it rested, up to 10% under it worn out. The middle of 75 is a game assumption, chosen so that a pair rested by sitting events out plays about as the world's formula expects (measured in `docs/coach-mode.md` section 17). No real figure for tour fatigue was used.
- **Game assumptions with no data (C):** the reputation and level each job asks for, the reputation floors, the school's goal in dual wins (set from the game's own seeded seasons), what a dual win is worth, three commits a season, and what a school's standing adds to a recruit's interest (`CO_COL`, `src/36h`).

## 6j. Rival matches: heat and rivals who adapt (December 16)

Eli's pick 2D replaced the hidden lift rivals had against Lily with heat, and 3D asked that rivals adapt (`docs/rivals.md`, section 10). What is real and what is assumed:

- **What makes a rivalry (B):** in a study of college basketball teams, rivalry was strongest between teams that were alike, had met many times and had been evenly matched, and it was tied to more effort in their games (Kilduff, Elfenbein and Staw 2010). The game's heat rises with every meeting and more for a close one, and the earned-rival rule counts meetings, close matches and an even record (`RV_HEAT`, `RV_EARN`).
- **A rival makes people try harder (B, another sport):** runners were about 5 seconds a kilometer faster in races where a rival also ran (Kilduff 2014). That is effort over a long race, not skill in a rally, so the game gives a rival match no rating lift to either side.
- **Pressure (C):** I found no measured size for the effect of a rival on a beach volleyball player's execution. The game reuses the match engine's own big-match pressure and adds to it with heat: at most half of what a final adds (`RV_HEAT.big` 0.5 against 0.5 for a final), on both teams alike. At that size a player with Mental 70 plays about 0.4 rating points better on every skill and one with Mental 30 about 0.4 worse. The old lift was 2 to 5 points for the rival only.
- **What it is worth outside the score (C, game numbers):** at heat 100 a win adds 3 reputation and 2 Trust, a loss takes 1.5 and 1. The smallest title adds 10 reputation, so one rival match never outweighs a title. Sponsor and NIL money follow reputation by the rule in 6f.
- **Rivals adapt (C):** teams scout opponents they meet often and practice against what beat them; I found no number for how much that changes a rematch. The game moves one rating point a meeting toward what Lily exposed and one toward what worked, takes each from another skill so the total never changes, and stops at 3 points a skill (`RV_AD`).

## 6k. Lily's personality, click and clash, named steps, and the friend on tour (December 16)

- **Real:** the same ground as 6c and 6h. Elite two-person teams name communication and trust as what a partnership is built from, and describe temperaments that fit or grate (Wickwire, Bloom and Loughead 2004). No study gives a size for how much faster a well-matched beach pair comes together, or for what a settled partnership is worth in points (C).
- **What the game does:** it adds no new size. Lily's partnerships now use the match-up numbers Coach Mode's pairs already use (6h: where chemistry starts, and 30% faster or slower), which are game assumptions. Named steps re-cut the chemistry effects of 6c at 30, 60 and 90 and add nothing on top: a part at 90 or more gives exactly what 100 gave before. The five partner moods are gone; they had no source either (a Steady partner softened errors by 15%, a Critic sharpened them by 20% and added 8% training XP, a Nervous one lost 2 points under pressure). Before and after on seeded careers: `docs/rivals.md`, section 11.
- **The friend on tour:** training partners from other teams are ordinary on the beach tours, where pairs share courts and practice against each other, and players and coaches trade scouting on common opponents; I found no measured size for either (C). The game adds no new size for training: a week with the friend uses the partner numbers of 6b for one skill (x1.1 in place of x0.85) and adds no hours. How often (every third training week) is a game assumption. Her scouting notes are the notes of `docs/key-rallies-systems.md` and change no result.

## 6l. Coach Mode: reputation sources, spending and agreed goals (December 17)

- **Real (B, general):** a coach's name in junior and college beach volleyball is built on the players he sends on (college commitments and pro careers are what club and college programs advertise), on titles and on wins. No source gives a size for any of it (C).
- **Spending (B for prices, C for effects):** junior beach camps and clinics are commonly a few hundred dollars a player for a few days, and video analysis services and court rental are sold by the month or the hour; the game's prices ($400 a pair's camp week, $40 a week for video, $60 a week for better courts, $150 a scouting trip, $100 a home visit, more in bigger jobs) are round game numbers in that range. What each one does (a camp week worth about 65% more growth that week, video +0.75 on where a player settles, courts 20% fewer training injuries, +6 interest from a visit) has no data behind it (C).
- **Agreed goals (C):** a step under or over where the pair stands, +2 or +5 reputation when met, -3 when missed: game numbers.
- Numbers before and after: `docs/coach-mode.md` section 18.
## 7. Questions for Eli
Answered December 5:
- **Gap 1 (level gaps):** keep (A).
- **Gap 2 (attacks end too few rallies):** verify first (C). Verified with the dataset (section 4b): the gap is real.
- **Gap 3 (men):** later.
- **Gap 4 (youth):** keep today's numbers as a best guess.
- **Gap 5 (weather):** remove wind and drizzle for now; heat and sun stay.
- **The match dataset:** allowed; used in section 4b.
- **K1 defaults (section 6):** fine.

Answered December 7: **gap 2: B** (Key Rallies K4b, choice 8B; built, see gap 2).

Still open:
1. **The sheet as the reference,** with grade C numbers treated as provisional (not answered directly; it's been used that way).

## Sources
Searched December 5, 2026. Links are to the pages the searches returned.
- Link & Wenninger 2019, *Performance Streaks in Elite Beach Volleyball*, Frontiers in Psychology 10:919. 965 matches, 28,974 side-outs: [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.00919/full), [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6534039/). The 53% and 56% figures come from a ResearchGate page citing it: [ResearchGate](https://www.researchgate.net/publication/332765552_Performance_Streaks_in_Elite_Beach_Volleyball_-_Does_Failure_in_One_Sideout_Affect_Attacking_in_the_Next).
- Elite women's side-out and break-point split (61% / 39%), and winners vs losers: [Technical and tactical game analysis of elite female beach volleyball](https://www.researchgate.net/publication/271209229_Technical_and_tactical_game_analysis_of_elite_female_beach_volleyball), [What makes the difference between winning and losing teams in elite women's beach volleyball](https://www.researchgate.net/publication/383869334_What_makes_the_difference_between_winning_and_losing_teams_in_elite_women's_beach_volleyball).
- Men's serve outcomes (9,096 serves): [Beach volleyball performance benchmarks in men's high level](https://www.researchgate.net/publication/366504407_Beach_volleyball_performance_benchmarks_in_men%27s_high_level). Rhodes 2003: [Statistical Analysis of Men's FIVB Beach Volleyball Team Performance](https://www.researchgate.net/publication/233604545_Statistical_Analysis_of_Men's_FIVB_Beach_Volleyball_Team_Performance). Jump vs standing serve errors: [Effect of serve execution on serve efficacy](https://www.researchgate.net/publication/262007353_Effect_of_serve_execution_on_serve_efficacy_in_men's_and_women's_beach_volleyball). Mixed sample: [Coaches Corner](http://www.coachescorner.net.au/2015/12/the-art-of-beach-volleyball.html).
- Serve mix (women), float effect: [PMC7739636](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739636), [Reiser et al. 2020](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2020.559277/pdf).
- Serve speed peaks, FIVB World Tour 2005–12: [record](https://lida.sport-iat.de/twm/Record/4034196?lng=de). Indoor serve speeds: [The Sport Journal](https://thesportjournal.org/article/normative-profiles-for-serve-speed-for-the-training-of-the-serve-and-reception-in-volleyball/). Indoor spike radar: [PMC8018657](https://pmc.ncbi.nlm.nih.gov/articles/PMC8018657).
- Rally duration and work-to-rest (men 2023–24; women 2010–11): [PMC12395615](https://pmc.ncbi.nlm.nih.gov/articles/PMC12395615/), [women's work-rest table](https://www.researchgate.net/figure/Work-time-rest-time-rallies-per-play-and-rallies-per-set-in-womens-beach-volleyball_tbl3_273573879).
- Rallies per match, 2000–10: Palao, Valades & Ortega 2012, [PMC3590823](https://pmc.ncbi.nlm.nih.gov/articles/PMC3590823). Three sets between even teams: [PMC12426222](https://pmc.ncbi.nlm.nih.gov/articles/PMC12426222).
- Upsets: [10,095-match prediction model](https://sjsp.aearedo.es/index.php/sjsp/article/download/beach-volleyball-prediction-model/232/4211) (26.5% upsets 2002–15, 32.5% 2016–19, women 34%), also on [ResearchGate](https://www.researchgate.net/publication/402789804_Performance_analysis_of_beach_volleyball_match_outcomes_A_validated_efficiency-based_prediction_model_from_10095_AVPFIVB_matches), [NCAA preview](https://volleyballmag.com/ncaa-beach-volleyball-preview-05024/).
- Height model (Spanish players): [PMC7052714](https://pmc.ncbi.nlm.nih.gov/articles/PMC7052714). Jumps on sand: [PMC10443322](https://pmc.ncbi.nlm.nih.gov/articles/PMC10443322). Sand sprint, beach handball: [MDPI Applied Sciences 14(7):2952](https://mdpi.com/2076-3417/14/7/2952). Reaction time: [LiveStrong](https://www.livestrong.com/article/542916-what-are-the-positions-of-volleyball-how-many-players-are-there/), [2013 choice-reaction study](https://pubmed.ncbi.nlm.nih.gov/24050458/).
- Block use (47.7 / 41.6 / 10.6%): a 2015 study of Swiss elite and sub-elite players, from a search excerpt. I couldn't match it to a link with certainty.
- Junior performance: [PMC10402994](https://pmc.ncbi.nlm.nih.gov/articles/PMC10402994/), [U19, U21 and senior men](https://www.researchgate.net/publication/315723983_Performance_differences_between_winning_and_losing_under-19_under-21_and_senior_teams_in_men's_beach_volleyball).
- Rivalry: Kilduff, Elfenbein & Staw 2010, *The psychology of rivalry: a relationally dependent analysis of competition*, Academy of Management Journal 53(5): [author's copy](https://web-docs.stern.nyu.edu/management/Kilduff/KilduffEtAl%20AMJ%202010.pdf). Kilduff 2014, *Driven to win: rivalry, motivation, and performance*, Social Psychological and Personality Science 5(8) (runners; the figure is from the paper's abstract as found for the options page on December 16). Searched December 16, 2026.
- Rules: [FIVB official rules page](https://www.fivb.com/beach-volleyball/the-game/official-rules-of-the-games/), [USA Volleyball quick guide](https://usavolleyball.org/wp-content/uploads/2020/12/QuickGuide-v26.1.pdf), [AAU beach rules](https://image.aausports.org/handbooks/volleyball/BEACHRULES.pdf).
- Match dataset: TidyTuesday 2020-05-19, `vb_matches.csv` (76,756 FIVB and AVP matches, 2000–2019), [readme](https://github.com/rfordatascience/tidytuesday/blob/main/data/2020/2020-05-19/readme.md). Downloaded December 5, 2026 with Eli's permission; section 4b uses totals only.
- Training with others (searched December 9, 2026): [Game-based versus drill-based training, U-17 male volleyball players](https://library.kab.ac.ug/Record/doaj-art-b10022e71b354f3bb7638d1ef076cfa3/Description), [USA Volleyball CAP article, game-like training](https://usavolleyball.org/resource/cap-article-game-like-training/).
- Partner chemistry and sides (searched December 10, 2026): [Wickwire, Bloom and Loughead 2004, elite same-sex dyadic sport teams](https://www.mcgill.ca/sportpsych/files/sportpsych/2004_-_wickwire_t.l._bloom_g.a._loughead_t.m._2004._the_environment_structure_and_interaction_process_of_elite_same_sex_dyadic_sport_teams._the_sport_psychologist_18_4_381-396_1.pdf), [Better at Beach, attacking as a left-handed hitter](https://betteratbeach.com/blog/volleyball-tips-how-to-attack-with-power-as-a-left-handed-hitter).
- Coed 4s: USA Volleyball, [Opens Co-Ed 4's rules](https://usavolleyball.org/wp-content/uploads/2023/05/Opens_CoEd-Rules.pdf); FIVB, [4x4 Beach Volleyball Rules 2023-2024](https://www.fivb.com/wp-content/uploads/2024/05/FIVB-4x4_BeachVolleyball_Rules2023_2024-EN_Final.pdf). Sport in adolescence and later mental health: [Jewett et al. 2014](https://pubmed.ncbi.nlm.nih.gov/24928804/). Searched December 11, 2026.
