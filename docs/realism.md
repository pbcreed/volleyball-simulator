# Realism sheet and gap report (Key Rallies K0c)

**Status:** draft, waiting on Eli (December 5). Nothing in the game changes because of this file. It does two things:
1. It collects real beach volleyball numbers, each with its source and how much to trust it.
2. It lists where today's engine differs from them, with options for each gap.

Until Eli picks options, the Key Rallies engine (K1 onward) copies today's engine exactly. Every gap stays as it is.

Read this before you change balance numbers, the match engine's rates, or the spatial model's physics. Today's engine numbers come from `reports/match-stats/baseline.md` (300 seeded matches per cell, made by `npm run stats`).

## How much to trust each number
| Grade | Meaning |
|---|---|
| **A** | Rulebook, or the number is in the study's own words (abstract or quoted text) |
| **B** | Peer-reviewed, but either the number reached me second-hand, or it comes from a related group (indoor volleyball, another sand sport, a small sample) |
| **C** | Unverified: a website, an unnamed study, or my memory of a rulebook |

**What I could not do:** downloading the papers was blocked in this environment, so every number comes from search excerpts and abstracts. Grade B and C numbers should be checked against the full papers before they become tuning targets.

**What would help most:** a public dataset of about 76,000 FIVB and AVP matches, with scores and per-player attack, serve, block and dig counts (TidyTuesday, 2020-05-19). It would settle most of the open gaps below. I can't open it: it's in a GitHub repository outside this project's access (see question 6).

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
Engine columns: even teams at pro tour (age 24, tv 8.25) and elite pro (age 30, tv 9.5), women unless noted.

| Measure | Real (elite) | Grade | Engine 24 | Engine 30 | Verdict |
|---|---|---|---:|---:|---|
| Side-out (receiving team wins the point) | Women 61% of points in side-out, 39% in break point | A | 62.4% | 61.7% | ✓ |
| Side-out, men | No verified number found | — | 62.3% | 61.7% | Unknown |
| Receiving team scores on its first attack | Women 53%, men 56% of side-out chances | B (second-hand citation of a 965-match study) | 43.2% | 41.9% | **About 10 points low** (gap 2) |
| Attack success, all attacks | Set winners 55.6%, losers 50.0% (elite women) | B | 44.3% | 41.4% | **About 8 points low** (gap 2) |
| Aces | Men 4.7% (9,096 serves) and 5.1% (2003 event); about 7% in a mixed sample | A | 7.0% | 6.3% | ✓ (no women's number found) |
| Serve errors | Men 12.1% and 7.7%; about 13% in a mixed sample. Jump serves miss 12% vs standing 4.2% (men). | A | 11.3% | 9.7% | ✓ |
| Block use, women | Block on 47.7% of attacks, fake block (pull) 41.6%, no block 10.6% (Swiss elite and sub-elite players, 2015) | A | Not measured | — | A target for K1–K2's defender choices |
| Rallies per two-set match | Men 80 ± 13 (all World Tour matches 2000–10). The same study found two-set matches 10 rallies shorter for men in 2006–10 than in 2000–05, so the recent figure is likely nearer 75. | A | 74 (men 74) | 73 | Probably ✓ (gap 1) |
| Three-set matches between even teams | About 40% | B | 36% | 34% | ✓ (the engine's "even" teams vary a little) |
| Upsets | No published beach upset rate found. NCAA top seeds won 96.5% of duals against non-seeds. A model on 10,095 AVP and FIVB matches gives about 55% to the higher-ranked team when nothing else differs. | B / C | +1 tv: about 95% wins; +2 tv: about 100% | — | Open question (gap 1) |

Two independent sources (first-attack scoring and overall attack success) say the same thing: real elite attacks end more rallies than the engine's do. Side-out still matches, because the engine makes up the difference in later attacks.

### Men compared with women
- **Real:** men serve harder (fastest serves 98 vs 80 km/h, A) and use far more jump spin (C). They score a little more on the first attack (56% vs 53%, B). Their ace and error rates sit in the same range as the mixed samples.
- **Engine:** men play exactly like women, apart from the net height and bodies. Every men's row in the baseline is within noise of the women's row.

### Youth and recreational play
- **Real:** I found no published beach numbers for 12U–16U or for rec leagues. Junior studies (U19, U21) found mixed results and small samples.
- **Engine:** at 12U, aces are 12.5%, serve errors 11.4% and side-out 53.6%. The attack kills 38% of the time, and 42% of sets are won by 8 or more points. By 16U the engine is close to adult rates (aces 7.2%, side-out 60.7%).
- **Eli's own experience is the best reference here** (question 4).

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

### Gap 2. Attacks end too few rallies at the top levels
- **What the engine does:** at pro tour, the receiving team scores on its first attack 43% of the time (real: about 53% for women, 56% for men). All attacks succeed 44% of the time (real: 50–56%).
- **The trend runs backwards:** the engine's kill rate falls as the level rises (44% at 24, 41% at 30, 38% for the strongest elite tier). Real elite attacks succeed more often, not less.
- **What stays right:** side-out, because the engine adds extra digs and later attacks (9.6 digs per set at 24, 12.4 at 30).
- **Evidence:** two sources agree, but both are grade B, so the first step is to check the full papers or the match dataset.

| Option | For | Against |
|---|---|---|
| **A. Keep** | No balance change; side-out already matches. | Elite rallies run longer and more defensive than real ones; the trend runs backwards. |
| **B. Shift points to the first attack** (stronger attacks or weaker defense at the high levels, tuned so side-out stays about 61%) | Closer to real elite play; shorter rallies; defense and digging matter a bit less. | Changes the value of defensive specializations and digging bodies; career tables move. |
| **C. Verify first, decide later** | No change built on second-hand numbers. | The gap stays until the data is checked. |

### Gap 3. Men play like women
- **What the engine does:** men's rates equal women's.
- **Real:** men serve harder and use more jump spin, and score a little more on the first attack. This matters for Eli's own rec career (men's and coed nets) and for men's opponents.

| Option | For | Against |
|---|---|---|
| **A. Keep** | Simple; the men's aces and errors already sit in the real range. | The men's game has no character of its own. |
| **B. A men's profile** (serve mix and attack power tuned to men's numbers) | More realistic men's matches; the jump-spin serve becomes a real choice. | Needs verified men's numbers first (side-out, kill rates). |
| **C. Later** (with gap 2's data check) | One tuning pass instead of two. | Waits. |

### Gap 4. Youth numbers have no reference
- **What the engine does:** no correction is proposed, because there's nothing to measure against.
- **The question for Eli:** do the 12U and 14U numbers in section 4 look like the youth beach you know? The main candidates are the 12.5% ace rate, the 11.4% serve error rate, and how lopsided sets are.

### Gap 5. Weather has no reference
- **What the engine does:** strong wind adds 1.5–3 points of serve errors, drizzle takes 2–3 points off kills, and an indoor sand gym has slightly fewer aces.
- **Real:** I found no measured numbers.
- **Proposal:** no change.

## 6. Physical defaults for the hidden spatial model (K1)
K1 needs physical numbers that today's engine doesn't have. They are hidden, and K1 must still reproduce today's rates. So these numbers mostly set timing and what is physically reachable, which Key Rallies (K2–K3) will show. They are proposed defaults, used provisionally until Eli approves or changes them.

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

## 7. Questions for Eli
1. **The sheet:** are you happy using these numbers as the reference, with grade C numbers treated as provisional?
2. **Gap 1 (level gaps):** keep (A), form on the day (B), or flatten (C)? If B or C, how often should a team 1 tv better win?
3. **Gap 2 (attacks end too few rallies):** keep (A), shift points to the first attack (B), or verify first (C)?
4. **Gap 4 (youth):** do the 12U and 14U numbers look right to you? What would you change?
5. **Gap 3 (men):** keep, a men's profile, or later?
6. **The match dataset:** may I use the public TidyTuesday beach volleyball dataset (about 76,000 FIVB and AVP matches)? It lives in another GitHub repository. You'd need to allow it, or attach the file to the session.
7. **K1 defaults (section 6):** fine to start with, or change any?

## Sources
Searched December 5, 2026. Links are to the pages the searches returned.
- Link & Wenninger 2019, *Performance Streaks in Elite Beach Volleyball*, Frontiers in Psychology 10:919. 965 matches, 28,974 side-outs: [Frontiers](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2019.00919/full), [PMC](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6534039/). The 53% and 56% figures come from a ResearchGate page citing it: [ResearchGate](https://www.researchgate.net/publication/332765552_Performance_Streaks_in_Elite_Beach_Volleyball_-_Does_Failure_in_One_Sideout_Affect_Attacking_in_the_Next).
- Elite women's side-out and break-point split (61% / 39%), and winners vs losers: [Technical and tactical game analysis of elite female beach volleyball](https://www.researchgate.net/publication/271209229_Technical_and_tactical_game_analysis_of_elite_female_beach_volleyball), [What makes the difference between winning and losing teams in elite women's beach volleyball](https://www.researchgate.net/publication/383869334_What_makes_the_difference_between_winning_and_losing_teams_in_elite_women's_beach_volleyball).
- Men's serve outcomes (9,096 serves): [Beach volleyball performance benchmarks in men's high level](https://www.researchgate.net/publication/366504407_Beach_volleyball_performance_benchmarks_in_men%27s_high_level). Rhodes 2003: [Statistical Analysis of Men's FIVB Beach Volleyball Team Performance](https://www.researchgate.net/publication/233604545_Statistical_Analysis_of_Men's_FIVB_Beach_Volleyball_Team_Performance). Jump vs standing serve errors: [Effect of serve execution on serve efficacy](https://www.researchgate.net/publication/262007353_Effect_of_serve_execution_on_serve_efficacy_in_men's_and_women's_beach_volleyball). Mixed sample: [Coaches Corner](http://www.coachescorner.net.au/2015/12/the-art-of-beach-volleyball.html).
- Serve mix (women), float effect: [PMC7739636](https://pmc.ncbi.nlm.nih.gov/articles/PMC7739636), [Reiser et al. 2020](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2020.559277/pdf).
- Serve speed peaks, FIVB World Tour 2005–12: [record](https://lida.sport-iat.de/twm/Record/4034196?lng=de). Indoor serve speeds: [The Sport Journal](https://thesportjournal.org/article/normative-profiles-for-serve-speed-for-the-training-of-the-serve-and-reception-in-volleyball/). Indoor spike radar: [PMC8018657](https://pmc.ncbi.nlm.nih.gov/articles/PMC8018657).
- Rally duration and work-to-rest (men 2023–24; women 2010–11): [PMC12395615](https://pmc.ncbi.nlm.nih.gov/articles/PMC12395615/), [women's work-rest table](https://www.researchgate.net/figure/Work-time-rest-time-rallies-per-play-and-rallies-per-set-in-womens-beach-volleyball_tbl3_273573879).
- Rallies per match, 2000–10: Palao, Valades & Ortega 2012, [PMC3590823](https://pmc.ncbi.nlm.nih.gov/articles/PMC3590823). Three sets between even teams: [PMC12426222](https://pmc.ncbi.nlm.nih.gov/articles/PMC12426222).
- Upsets: [10,095-match prediction model](https://www.researchgate.net/publication/402789804_Performance_analysis_of_beach_volleyball_match_outcomes_A_validated_efficiency-based_prediction_model_from_10095_AVPFIVB_matches), [NCAA preview](https://volleyballmag.com/ncaa-beach-volleyball-preview-05024/).
- Height model (Spanish players): [PMC7052714](https://pmc.ncbi.nlm.nih.gov/articles/PMC7052714). Jumps on sand: [PMC10443322](https://pmc.ncbi.nlm.nih.gov/articles/PMC10443322). Sand sprint, beach handball: [MDPI Applied Sciences 14(7):2952](https://mdpi.com/2076-3417/14/7/2952). Reaction time: [LiveStrong](https://www.livestrong.com/article/542916-what-are-the-positions-of-volleyball-how-many-players-are-there/), [2013 choice-reaction study](https://pubmed.ncbi.nlm.nih.gov/24050458/).
- Block use (47.7 / 41.6 / 10.6%): a 2015 study of Swiss elite and sub-elite players, from a search excerpt. I couldn't match it to a link with certainty.
- Junior performance: [PMC10402994](https://pmc.ncbi.nlm.nih.gov/articles/PMC10402994/), [U19, U21 and senior men](https://www.researchgate.net/publication/315723983_Performance_differences_between_winning_and_losing_under-19_under-21_and_senior_teams_in_men's_beach_volleyball).
- Rules: [FIVB official rules page](https://www.fivb.com/beach-volleyball/the-game/official-rules-of-the-games/), [USA Volleyball quick guide](https://usavolleyball.org/wp-content/uploads/2020/12/QuickGuide-v26.1.pdf), [AAU beach rules](https://image.aausports.org/handbooks/volleyball/BEACHRULES.pdf).
- Match dataset (not opened): [TidyTuesday 2020-05-19 readme](https://github.com/rfordatascience/tidytuesday/blob/main/data/2020/2020-05-19/readme.md).
