# Suggestions archive

Entries from `docs/suggestions.md` that were built, decided or verified. Kept for history; assistants don't need to read this file.

## A player who never opens Train wins about a third of her matches · December 9, 2026
**Author:** Claude (weekly re-tune) · **Status:** decided (A, keep), Dec 9 · **Version:** `main` at the re-tune pull request
- **Seen in play (nightly playtests, the `setonce` strategy: Balanced at 12, never opens Train or Abilities again):** 30%, 15%, 44% and 32% wins in four careers (Dec 4 to Dec 9), 0 to 4 titles, against 56% to 73% for players who re-plan. She keeps about 6 hours a week while the budget grows to 8 (youth), 12 (high school), 20 (college) and 25 (pro), and learns no abilities.
- **Matches the designed balance:** the seeded table in `handoff.md` already gives "half the hours" 30% wins. Real players who train a quarter as much as their peers fall behind, so a losing record is realistic; whether a whole career near one win in three is too harsh is a design question.
- **Not a match-engine problem:** the re-tune moved the default-plan seeded careers (24 seeds, 12 to 30) from 41.5% to 37.5% wins, back near the 39.3% before graded digs.
- **Options:** A: keep. B: a training review when she moves up a level (roadmap D1), a nudge only. C: a plan she never touched grows with the budget (team practice). D: matches teach more, for everyone (a balance change).

## The Skill training preset plans more hours than the budget · December 6, 2026
**Author:** Claude · **Status:** decided (B, scale them), built Dec 6 · **Version:** `main` at 316ac42
- **Seen in play:** in the phone career playtest (Skill preset, seed 1), every pro week showed 25.5–26 h of a 25 h budget, so each week counted as "over" (higher energy drain and injury risk). That career had 4 injuries; the computer run on the Balanced preset had 0. At 20 h (college) the same preset landed at 19.5 h.
- **Read in the source (`trPreset`):** the Skill preset's shares add up to about 100.6% of the budget, before the 1 h of recovery. Each row is then rounded to the half hour, which can push the total higher.
- **Options:**
  - A: leave it. Going slightly over is the player's choice once they see the chip.
  - B: scale the presets so they never exceed the budget after rounding. For comparison, Balanced plans about 95% of the budget and Athletic exactly 100%, so rounding can tip Athletic over too.
- **Note:** B changes training load for anyone who uses a preset, so it's a balance change for Eli to decide.

## Defending out of position barely costs anything · December 6, 2026
**Author:** Claude · **Status:** done: B in #27, the rest in Key Rallies K4b (Eli, Dec 6: fold them in; with volleyball IQ a far defend spot now costs about 15 points of kill rate, see `docs/archive/key-rallies-built.md`) · **Version:** `claude/key-rallies-k4c` (#26)
- **Measured (headless, seeded, 64 matches of adult women per run; she makes every defend choice herself):**
  - The test: on every defend decision she stands about 3 m from the system's spot. As blocker that means 3 m off the net; as defender, 3 m closer and on the other side.
  - The opponents' kill rate barely moves: 41.8% → 42.2% with the classic AI, 43.1% → 43.1% with volleyball IQ.
  - Their attacks that her team digs go *up*: 38.9% → 43.7% (classic).
  - The K2 check for this in `tests/key-rally.js` passed on its 16 seeds by luck: +1.3 points, against a +1 bar. With IQ it shows no change at all, so it now runs on the classic AI, as it did when it was written.
- **Found in the source (not changed), two causes:**
  1. **The block.** A blocker who leaves the net loses her blocks (`spAway`; `spCoverAdj`'s block multiplier drops to about 0.05). But the rest of the attack still plays as if the block were up: the coverage (`cover(bz, dz, ...)`) keeps the call's block and dig zones, and the hitter doesn't get the open-net bonus that "no block" gives. So balls she would have blocked become digs, not kills.
  2. **The dig.** A digger 3 m from her spot loses only about 0.7 dig points on average (classic; 0.35 with IQ). `spCoverAdj` compares how much time she has at each spot (`spGain(spSlack(...), 6, 14)`). A hard-driven ball is out of reach from both spots, so the two spots score about the same.
- **Real volleyball:** with no block, the hitter has the whole court and hits much better. A defender in the wrong spot can't dig a hard-driven ball. This is from coaching knowledge, not measured or checked against a source. A two-back defense without a block is a real tactic, but both defenders then stand deep in the right spots.
- **Why it matters:** in a key rally her defending choices should count (no manual bonus, but real consequences). Today a bad spot costs almost nothing, so the choice means little. Large mistakes do register: with both defenders deep in the corners, `tests/spatial.js` shows the kill rate going 44.1% → 49.5%.
- **Options:**
  - A: leave it.
  - B: fix cause 1. When the blocker isn't at the net, the attack plays as "no block": her partner's no-block coverage, and the hitter sees an open net. This changes results only when she leaves the net in a key rally, because AI blockers never do.
  - C: also fix cause 2. Judge a digger's spot by whether she is in the ball's path, not only by her time to get there. This also changes how the AI defenders choose their spots (IQ shading uses the same rule), so it changes every match.
  - D: fold both into the re-tune after K4c.
- **Claude's lean:** B soon, as its own small pull request; C with the re-tune. Both are gameplay changes, so Eli decides.
- **Update (Dec 6, after B merged in #27):** with the classic AI, a blocker 3 m off the net now gives up more kills (42.0% → 48.2% on her blocking turns, 24 matches). With volleyball IQ, the default since K4c, the block is gone too (she digs 3.2% → 23.7%), but the kill rate doesn't rise (44.5% → 43.9%): IQ hitters already aim around the block, so those balls go to where she now stands. That is close to a real pull, which elite women use on about 42% of attacks (`realism.md`). Seen in `tests/key-rally.js` (it now checks the kill rise on the classic AI and reports it with IQ); not yet looked into in the source. Options: A accept it as realistic; B make hitters notice a blocker who has left the net more often (more open-net swings); C look at it with the re-tune.

## Hype moments, and a second way to play · December 5, 2026
**Author:** Claude · **Status:** Eli decided on December 6 (A and B; a Simulator test first; no C, so nothing in Choice 3; Pro / Legend), see `docs/decisions.md`. The Simulator test was built and played (Dec 7); Eli then made Legend a Visuals setting for every watched match, career included (Dec 7, `key-rallies-systems.md`, "Legend") · **Version:** `main` at 179ecc7, plus Key Rallies up to K3R (open PRs #16, #17, #18, #21)

**What Eli said (December 5):** realism is good, but this is a game, so it needs hype moments. Maybe a realism mode and a "romance" mode, with a better name.

### What the game already has
- **Looks and sound:**
  - Key Moments' frame, burst, zoom and freeze on her touches;
  - the key rally replay (K3R);
  - highlights and Coach's Corner;
  - callouts, crowd, music and the Stadium view.
- **Drama in the numbers** (all at realistic sizes):
  - momentum (morale swings with streaks, the "hype" teammate trait, Momentum Thief);
  - pressure on set and match points (Clutch, the nervous trait);
  - big-stage nerves;
  - the specializations' signature abilities (Eraser, Magician, Sand Hound and the rest).
- **Planned:** K7, the cinematic anime-style replay (cameras, impact frames, speed lines). Approved design point 16 says presentation never changes results.
- **The catch:** real beach volleyball's big plays are rare. Aces are about 6% of serves; stuff blocks are about 1 per team per set (`docs/realism.md`). A realistic match has only a few, and the looks can only celebrate what happens.

### Choice 1: what kind of hype (they can be combined)
- **A. Looks only.** A bigger celebration of the plays that do happen:
  - cut-ins and speed lines on kills, aces, stuffs and diving digs;
  - slow motion on set and match point;
  - the crowd getting louder;
  - a name card when a signature ability fires;
  - an "on fire" banner on a streak;
  - intros for rivals and finals.
  - For: no balance risk; both modes get it; fits design point 16; most of it is K7 anyway.
  - Against: hype stays as rare as the real plays.
- **B. Show the drama the numbers already have.**
  - Make momentum, pressure and nerves visible: a momentum bar, or "Clutch!" when it kicks in.
  - Offer key rallies at the biggest moments. K8 already plans set points, comebacks, rivals and finals.
  - For: no balance change; it tells the player why a run happened; real momentum stays real.
  - Against: limited by how small these effects are in real volleyball.
- **C. Change what happens.** In the second mode only, big plays happen more often or count for more (Choice 3 lists what).
  - For: the most hype; a power fantasy; more for the player to do.
  - Against:
    - It breaks "realistic and unbiased" (`AGENTS.md`) for that mode, so that rule would need an exception for it.
    - It adds a second balance to keep, test and run nightly.
    - Career results from the two modes can't be compared.
    - That mode stops being a training companion.

### Choice 2: one way to play, or two
- **1. One game, no mode: A and B for everyone.** For: one balance; nothing to choose. Against: no fantasy option.
- **2. Two modes, picked when a career starts and then locked,** like match length (decided December 4). For: a clear promise for each career, and there's a precedent. Against: two balances; she can't switch later.
- **3. Two modes, switchable any time.** For: freedom. Against: players can switch to the easier mode for a final, and the career's numbers mix both modes.
- **4. A dial from real to hype.** For: fine control. Against: the hardest to balance and test; a vaguer promise.
- **5. Simulator first,** as a test setting (like Volleyball IQ). Then pick 1–4 after playing it. For: no career risk; Eli feels it before deciding. Against: slower to reach the career.

### Choice 3: what the second mode could change (only with C)
- **Signature moves.**
  - What: each specialization gets a named super move. Good plays fill a meter; she uses it once per set, in a key rally. Examples: Eraser's wall, Magician's no-look, Sand Hound's pancake.
  - For: big, clear moments the player chooses.
  - Against: new screens and new balance; abilities become the centre of the game.
- **In the zone.**
  - What: after a streak or a highlight play she glows and plays better until her next error.
  - For: the "on fire" feeling.
  - Against: research finds only a small hot hand in indoor volleyball (Raab, Gula and Gigerenzer, 2012), so this would be much bigger than real.
- **Bigger clutch.**
  - What: Mental counts for more on set and match points.
  - For: drama when it counts.
  - Against: a player with low Mental suffers more.
- **Wilder rallies.**
  - What: more digs of hard swings, more joust battles, longer rallies.
  - For: rallies people remember.
  - Against: realism gap 2 points the other way (real pros dig less than the engine).
- **More highlight plays.**
  - What: more aces, stuffs and kills overall.
  - For: simple.
  - Against: it's only different numbers, and the plays stop feeling special.
- **Comebacks.**
  - What: the team that's behind plays better ("never give up").
  - For: closer matches.
  - Against: it punishes playing well; players notice it and dislike it.
- **Story beats.**
  - What: rivals and finals get scripted drama around the play, never the result.
  - For: emotion.
  - Against: lots of writing, and it repeats over a long career.

### Choice 4: a name for the second mode
Eli's working name is "romance", as in romanticized. Each idea is a pair with the realistic mode:

| Pair | For | Against |
|---|---|---|
| Real / Dream | Short; "dream" means "romanticized" | Soft; doesn't shout hype |
| Realism / Showtime | Says entertainment and big moments | A famous basketball era used it |
| Pro / Legend | A career that becomes legendary | Sounds like a difficulty level |
| Realistic / Highlight | Ties in with the game's highlights | Sounds like looks only |
| Grounded / Anime | Honest about K7's style | Names a look, not a way to play; not everyone likes anime |
| Sim / Arcade | Everyone knows it | Match length already says "arcade-style"; sounds like simpler controls |
| Real / Main Character | Fun; fits Lily's story | Slang that may age |
| Classic / Hype | Direct | Plain |

### Claude's lean (Eli decides)
- **Choice 1:** A and B for everyone first, since neither changes results. C only inside a second mode.
- **Choice 2:** 5, then 2. Try it in the Simulator, then pick it when a career starts, locked like match length.
- **Choice 3:** signature moves and in the zone first: they're the most visible, and the player chooses the moment. Not comebacks.
- **Choice 4:** Real / Dream, or Realism / Showtime.
- **Timing:** A fits K7 (the cinematic replay) and B fits K8 (key rallies in the career). A Simulator test of C could come after K4.

## The highlights check's browser grows to about 2.7 GB · December 5, 2026
**Author:** Claude · **Status:** not reproduced in play (see update) · **Version:** `main` at c83200f
- **Observed:** while timing the tests, running two checks side by side ran out of memory on an 8 GB machine. The operating system killed the `highlights` check's browser at about 2.7 GB. That check simulates a whole career, age 12 to 40.
- **Why it matters:** if the game itself holds that much memory over a long career, phones and smaller computers could struggle late in a career. It may be the test (40 years simulated in one page without reloading) and not normal play. Not investigated.
- **Next, if Eli wants:** measure memory at each birthday in `npm run play` to see whether it keeps climbing.
- **Update (Dec 6, Claude, audit R14, measured in play):** not reproduced in normal play. `npm run play` now records memory at each birthday. A full career in one page with no reload (`--no-reload`, computer, age 12 to 34, 22 in-game years) stayed flat: the game's JavaScript data went from 3 to 8 MB, the page held about 7,400 elements every year, and the whole page used 330 to 440 MB with no upward trend. The save grew from 10 KB to about 440 KB. So the 2.7 GB is most likely the `highlights` check itself, which runs 28 years at full speed through a test hook. **Status:** closed unless it shows up on a real device.

## Faster save check (fewer GitHub minutes) · December 4, 2026

**Author:** Claude
**Status:** Proposed for review. Not built: it changes what the check tests, so it waits for Eli.
**Version:** v107 (`main` at `df533f1`), with the Actions changes in `claude/actions-cost`

### Found in GitHub's run history and a local run
- Each save check run on GitHub takes 7 to 10 minutes. Downloading the test browser takes only 12 to 28 seconds of that; `npm test` takes 6 to 9 minutes.
- Locally, `npm test` took 6 min 25 s but used only about 15 seconds of computer time. The tests spend most of their time waiting on fixed timers inside the game, not working.
- So after `claude/actions-cost` (one run per change instead of two), the tests themselves are the main remaining cost: roughly 7 to 10 Linux minutes for every pull request update and every merge.

### Options (unbiased)
1. **Keep it as is.** Every change gets the full check. It costs about 7 to 10 minutes per change.
2. **Speed up the game clock in tests.** Fake the game's timers so waits finish at once. The run should drop to a few minutes, and the tests stay the same. Some timing bugs could hide, because the game never runs at real speed in the check.
3. **Split the check.** Run only `save-reload` (the save-compatibility test) on every pull request, and run the longer block and stage-look tests on merges to `main` and before a release. Pull requests cost much less, but a broken block or look test shows up only after merging.
4. **Run the long tests only when files they cover change.** For example, skip them when only `.md` or `art/` files change. It's free for docs pull requests, but adds a rule that assistants have to keep up to date.

## Block jump timing and block readability · December 3, 2026

**Author:** Claude
**Status:** Timing fix built for review (Eli chose "make the block easier to see"; timing is the first step). Visibility options below are proposals only, not built.
**Version:** v107 plus tactical coaching (`codex/tactical-block-coaching`)

### Observed (measured frame by frame, seeded doubles)
Before the fix, the blocker's jump was timed from the hitter's contact, not from the ball. Blockers left the sand 33 to 117 ms (game time) after the hitter, which is fine, but peaked about 50 ms after contact. In 6 seeded matches, 58 of 73 stuffs and 10 of 11 block touches reached a blocker who had already landed. The rest met a blocker on the way down, at 8% of jump height at most. The readability test found blocks the hardest action to read, and this is a likely reason.

After the fix, the jump is timed from when the ball reaches the block, and the blocker still leaves after the hitter. Across 10 seeded matches (792 blocker jumps), all 128 stuffs and 19 touches meet the ball at the top of the jump, and 790 of 792 jumps are within 10% of the top. The two exceptions are pokes, at 82% and 88%. Blockers now leave the sand 50 to 1,050 ms after the hitter: the floor is a 60 ms read, and slow shots get a later jump. Match results are unchanged.

Codex follow-up on PR #12. GitHub caught one replayed poke crossing the net with the blocker already descending at 60% of peak height. The old timing used a zone estimate before contact while the flight picked a new landing spot. Eli approved fixing the playback. The jump, flight, and chase now share one seeded spot, and the timing test repeats that poke with different court-effect seeds.

### Found while measuring (from the source, not changed)
- **Dive digs move the ball mid-flight.** When a dive starts, the ball's target jumps to the diver's hands, so the ball's path snaps partway through. This is most visible on pokes. The block timing now allows for it, but the snap itself is a separate visual issue.
- **Coaching dig decisions.** When the rally pauses for a dig decision, the set has already played before the attack is known. The blocker now jumps at the start of the attack, where before it didn't jump at all. On a fast spike the hands are still rising when the ball arrives.

### Ways to make a block easier to see (for Eli to choose; none are built)
| Option | For | Against |
|---|---|---|
| **Hands visibly over the net**: a block pose whose forearms reach past the tape at the top of the jump | Matches what real blocks look like (legal reach over the net). Works for stuffs, touches and swings past the block without adding effects. | New sprite frames for every body size. The net runs diagonally in this camera view, so "over" may read as overlapping. Very small on a phone. |
| **Short deflection pause or pop on contact** | The game already uses this language for spikes and hard digs. Strong blockers' stuffs already get one; weak blockers' stuffs and block touches get almost nothing, so this extends what's there. Cheap. | Every pause slows the rally. The more things pop, the less each pop means. Touches need to look different from stuffs. |
| **Net shakes** when the ball or hands hit it | Realistic: the net moves on block contact. Puts the cue exactly at the net. | The net also moves on net faults and balls into the net, which could confuse. Needs new net-drawing code. Subtle on a phone. |
| **Deflection color**: a short trail color for balls coming off the block, like the shot colors | Uses the existing trail-color system. Clear at a glance. | Doesn't help with helpers off (round A of the readability test). One more color to learn. |

### Next
After this merges, re-capture and re-run the readability test in `tools/readability/` (PR #11) to see whether blocks are easier to identify before choosing a visibility option.

## Manual block coaching · December 2, 2026

**Author:** Codex

**Status:** Approved by Eli. Simulator beach doubles implemented for review.

**Version:** v107

Eli approved a per-attack block decision with Automatic as the default and Delegate available on every prompt. He chose the blocker’s Block skill and the observed shots in the current set as the inputs for the prediction cue. The prompt offers only the active blocker’s learned calls. The rest of the team’s touches are candidates for the same pause-and-resume model.

### Combined test build follow-up · December 3, 2026

Eli asked for earlier and slower motion, a radial wheel by the player, a quick read on the hitter’s chances, and all touches in one test build. The combined Simulator Doubles build presents each decision in motion. A later playtest asked for an untimed decision and the ability to delegate individual touch types. The lead-in now eases down and holds, with auto-delegation available per touch in setup. The active player and the player they are reading stay at full contrast.

Eli made serve receive fully automatic and asked for tactical aim on serves. In follow-up testing he preferred a single set-technique decision and asked to outline both receivers. He wanted the first ten points to feel like scouting and live shot reads to reflect the defender’s Reading against the hitter’s Hit. The test build now uses observed tendencies, hides the exact incoming shot unless Reading beats Hit, and gives qualitative set guidance from the current pass. Eli’s broader feedback was that the choices still take a lot of work for how engaging they feel.

### Key Moments playtest

Eli approved a preset with a handful of serve and block calls per set, plus color on recommended choices. Key Moments opens after the first ten points, gives the player a serve target or a block call, and puts the resulting point in Highlights. Green, underlined text marks a suggestion based on the situation or the tendencies the player has seen. The playtest question is whether something the player learned about the opponent changed a call they made.

### Key Moments reward and feedback · December 3, 2026

Eli asked for a modest chance increase and more impact when a coached contact lands or fails. The playtest applies the boost within the existing contact odds and gives successful contacts, live balls, and misses different feedback. In matched seeded contacts, the seam serve produced 90 aces or shanks out of 1,400 with the boost, up from 46. The line call produced 396 block contacts out of 1,231, up from 366. Pull produced 323 digs out of 1,231, up from 310. These are fixed-fixture checks for the bonus. Playtest feedback is still needed on how the reward feels across a full set.

In a seeded desktop and phone playtest, the same 13–21 set produced four coached points. The serve scout still said it was gathering passes at all three serve decisions, and the result screen had no direct replay links for those contacts. The follow-up exposes partial scouting observations and puts the four calls and their outcomes in the result, with one-tap replays.

After Eli reported seeing wheels on every touch, PR #12 integrated the block jump timing from PR #13 and retested a switch from Manual (custom) to Key Moments. The scoreboard now names the active preset and the engine reserves all-touch coaching for the explicit Manual (custom) selection.

Eli reported seeing only serves and said coached contacts felt like ordinary play. The new preset looks for blocks on either team's serve, adds attack choices, and gives calls a visible lock-in before the slowed ball flight and outcome cue. Great digs, pancake saves, and big kills can get a highlight as the rally continues. A seeded 15–21 set at both desktop and phone sizes offered five calls across all three types, including contacts that stayed playable and a missed serve. Each call appeared in the result with a replay.

With the current tuning, 1,400 matched line attacks produced 879 kills with the bonus and 871 without it. The same fixture size yielded 81 versus 35 aces or shanks for seam serves, 376 versus 333 line-block contacts, and 248 versus 228 digs behind a pull. These counts measure the contact bonus with choices and situations held fixed.

Eli asked to highlight player-called touches and reserve Key Moments for favorable opportunities. Eligibility now comes from the likely result of the active serve, block, attack, set or dig. Each player has one offer per skill per match. In 24 seeded matchups, the weaker servers received zero serve offers. The stronger side received 18 and 21 serve offers for its two players across the same number of matches. Both setters had their own offers even with the same display name.

## Set-opening service verification · December 2, 2026

**Author:** Codex  
**Status:** Verified in Chromium. Service logic is unchanged.  
**Version:** v107

The play-by-play showed the previous set winner opening the next set in beach doubles and indoor sixes. The source carries both the serving team and player rotation across the score reset. In one indoor match, the opponents opened sets one and two. FIVB indoor rules alternate the opening team for nondeciding sets. FIVB beach rules give the first toss loser the second-set choice and call for a fresh toss before the decider. The Simulator's indoor best-of-three is a shortened format, so the deciding-set convention is a separate design choice. [Indoor rules, §12.1](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN.pdf#page=34) · [Beach rules, §7.1](https://www.fivb.com/wp-content/uploads/2025/02/FIVB-BeachVolleyball_Rules2025_2028-EN-v01.pdf#page=23)

## Readability test, first run · December 2, 2026

**Author:** Claude
**Status:** Findings for Eli's review. Nothing changed in the game.
**Version:** v107, computer size, `tools/readability/` (40 clips, 5 per answer per round)

Taken by Eli, who has played the game, so the scores are a best case. Five clips per answer is a small sample: one miss moves a score by 20 points.

| Answer | Helpers off | Helpers on |
|---|---|---|
| Block | 4/5 | 3/5 |
| Roll shot | 5/5 | 5/5 |
| Scramble dig | 4/5 | 3/5 |
| Something else | 5/5 | 5/5 |

- **Observed: every helpers-on miss followed a label that named the attack, not the result.** Both missed digs were roll shots dug with a dive. The ticker said "roll shot" and the pick was Roll shot. Both missed blocks were cross swings. The ticker said "cross swing", the tag said CROSS, and the pick was Something else. With helpers off, the same kind of play (three dug roll shots) was read correctly every time.
- **Observed: blocks are the hardest action to see.** Four of the seven replays were on block clips, and blocks were missed in both rounds. A blocked cross swing lasts about 0.6 s on screen, and the ball dies at the net among three players.
- **From the source:** a blocked placed shot keeps its shot tag ("ROLL", "CUT"), and a blocked swing shows CROSS or SPIKE, so no on-court label ever says the ball was blocked or dug.

**Questions for Eli:** make the helpers name the result (for example "BLOCKED" or "DUG"), make the block itself easier to see (hands over the net, a deflection or pause on contact, a net shake), both, or neither until more people take the test.

Clips captured after this run drop a capture artifact from the round-2 ticker ("Replay over…").
