# Volleyball Simulator suggestions

Codex and Claude can add proposed feedback here. Include the game version, what you observed or found in the source, and the suggested change or design question. Update the status when the project owner makes a decision. Use [handoff.md](handoff.md) for development history, current systems, and implementation notes.


## Should spreading a skill over more days teach it better? · December 9, 2026
**Author:** Claude (career clock, gains by day) · **Status:** idea, waiting on Eli · **Version:** the gains-by-day pull request
- **Read in the source:** since gains come by the day, a skill's XP for the week is the same however its hours are spread over the days (only her energy each morning changes it). Two hours of passing on one day count the same as two days of one hour.
- **Evidence is mixed:** classic motor-learning work favors spacing practice across days ([Human Kinetics summary](https://us.humankinetics.com/blogs/excerpt/distribution-of-practice-in-motor-learning-and-development)), but a 2025 study found massed practice better for serial skills ([PubMed 40778584](https://pubmed.ncbi.nlm.nih.gov/40778584/)).
- **Option:** hours of one skill beyond about 1.5 h in a day count for less. The week plan already spreads sessions this way, so only plans with few training days would change.

## A second career started without reloading the page plays differently · December 9, 2026
**Author:** Claude (career clock, fixed dice) · **Status:** waiting on Eli · **Version:** `main` at 9f3a58a, and the fixed-dice pull request
- **Seen in a test, not in play:** start a career with seeded dice and press the same buttons 60 times; reload the page and do it again: the two careers are identical. Do it twice **without** reloading in between and other players' event results differ from about week 48 on, and Lily's own results after that. Same on `main` before fixed dice.
- **Not found yet:** which leftover the first career leaves behind. It is not the rival ids (now fixed) and not the game's dice (`rnd` is never drawn outside the fixed dice in that run).
- **Why it matters:** a player who starts a new career from the menu gets a valid career, but not a repeatable one, so a bug report from such a career can't be replayed. `tests/career-dice.js` opens a fresh page for each career because of it.
- **Suggested:** find the leftover and clear it in `cmStart`, then let the check start two careers on one page.

## A player who never opens Train wins about a third of her matches · December 9, 2026
**Author:** Claude (weekly re-tune) · **Status:** decided (A, keep), Dec 9 · **Version:** `main` at the re-tune pull request
- **Seen in play (nightly playtests, the `setonce` strategy: Balanced at 12, never opens Train or Abilities again):** 30%, 15%, 44% and 32% wins in four careers (Dec 4 to Dec 9), 0 to 4 titles, against 56% to 73% for players who re-plan. She keeps about 6 hours a week while the budget grows to 8 (youth), 12 (high school), 20 (college) and 25 (pro), and learns no abilities.
- **Matches the designed balance:** the seeded table in `handoff.md` already gives "half the hours" 30% wins. Real players who train a quarter as much as their peers fall behind, so a losing record is realistic; whether a whole career near one win in three is too harsh is a design question.
- **Not a match-engine problem:** the re-tune moved the default-plan seeded careers (24 seeds, 12 to 30) from 41.5% to 37.5% wins, back near the 39.3% before graded digs.
- **Options:** A: keep. B: a training review when she moves up a level (roadmap D1), a nudge only. C: a plan she never touched grows with the budget (team practice). D: matches teach more, for everyone (a balance change).

## Close "out" balls land where real rules would call them in · December 7, 2026
**Author:** Claude · **Status:** waiting on Eli · **Version:** branch `claude/project-thread-08h7fw` (K7)
- **Read in the source (`src/14`, attack errors with `close`):** the spatial model puts a close out ball's center 4 to 20 cm outside the line (8.04 to 8.2 m, or 4.03 to 4.2 m). Under the FIVB rules the line is part of the court and a ball is in if any part touches it. A beach ball's radius is about 10.5 cm, so a center up to about 13 to 15 cm outside the middle of the line (lines are 5 to 8 cm wide) still touches it. Most of these balls would be called in on a real court.
- **What K7 does today:** the line-call panel draws the print clear of the line by the recorded distance, so it agrees with the engine's call. Results are unchanged.
- **Options:** A: leave it (the panel already agrees with the call). B: move close outs to 16 to 30 cm outside the line in the spatial model; the spatial numbers are looks only and change no results, but the `spatial` check's limits would need a look.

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
## Players always attack from their own side · December 5, 2026
**Author:** Claude · **Status:** for Eli's review · **Version:** `claude/key-rallies-k3-slice` (#18)
- **Found in the source and on the K3 screen:** in the hidden spatial rally (K1), a player's attack contact point depends only on which side she plays (`spHitPt`: player 0 on her left, player 1 on her right). After blocking on the far side of the net, she runs up to about 4 m along the net to hit. The K3 screen now draws that contact point, so it shows.
- **Real volleyball:** a blocker usually transitions off the net and attacks from about where she blocked, often near the middle. Defenders attack from their side. (From coaching knowledge, not measured; no source checked.)
- **Why it matters:** today it changes positions only (K1 is anchored, so results are identical). It will matter for K4 (the AI's choices) and Q1 (whether the spatial engine plays every rally).
- **Options:** A keep it until K4; B in K4, let the contact point follow where she is when the set goes up (blocker near where she blocked); C fix it now in K1. Claude's lean: B, with the K4 work.

## The highlights check's browser grows to about 2.7 GB · December 5, 2026
**Author:** Claude · **Status:** not reproduced in play (see update) · **Version:** `main` at c83200f
- **Observed:** while timing the tests, running two checks side by side ran out of memory on an 8 GB machine. The operating system killed the `highlights` check's browser at about 2.7 GB. That check simulates a whole career, age 12 to 40.
- **Why it matters:** if the game itself holds that much memory over a long career, phones and smaller computers could struggle late in a career. It may be the test (40 years simulated in one page without reloading) and not normal play. Not investigated.
- **Next, if Eli wants:** measure memory at each birthday in `npm run play` to see whether it keeps climbing.
- **Update (Dec 6, Claude, audit R14, measured in play):** not reproduced in normal play. `npm run play` now records memory at each birthday. A full career in one page with no reload (`--no-reload`, computer, age 12 to 34, 22 in-game years) stayed flat: the game's JavaScript data went from 3 to 8 MB, the page held about 7,400 elements every year, and the whole page used 330 to 440 MB with no upward trend. The save grew from 10 KB to about 440 KB. So the 2.7 GB is most likely the `highlights` check itself, which runs 28 years at full speed through a test hook. **Status:** closed unless it shows up on a real device.

## Key Rallies audit: things found in the source · December 5, 2026

**Author:** Claude
**Status:** Findings for Eli's review. Nothing changed in the game. The full audit and plan are in `docs/key-rallies.md`.
**Version:** v107 (`main` at `1014a2f`)

### Found in the source (not changed)
- **Reloading replays a career match with new dice.** A watched career match isn't saved until it ends (`cmBusy` lives only in memory; the code says "an unfinished career match can just be replayed"). That is harmless today, but with Key Rallies it would let a lost rally be undone. Key Rallies Q5 asks Eli whether to save the match seed and decisions.
- **Resuming a match doesn't rewind a little hidden state.** A game-plan change or timeout in a watched match re-simulates the rest from the last rally's snapshot (`liveReplan`, `liveTimeout`). The snapshot restores score, box scores and morale. But Target Lock pressure (`_lock`), Read & Erase memory (`_ld`) and ability use counts (`_use`) sit on the player objects and keep their values from the end of the match that was simulated first, a future that was then thrown away. Ability learning (`abLearn`) has already been counted from that first simulation. The effect is small, but it matters more once Key Rallies pause matches often.
- **Watched career matches are simulated before they're shown.** `launchMatch` simulates the whole match, then plays it back. Simulator coaching already plays step by step (`coachedMatch`); Key Rallies need career matches to do the same (plan step K8).
- **Playback placement draws from the match dice function.** `buildSegs` places players with `rr()`, which calls `rnd()`. Outcomes aren't affected today, because a watched match is simulated before playback or runs on its own stream. But it is the same class of issue as `sprC()` drawing dice (logged December 4), and plan step K0 moves both to a cosmetic stream. **Fixed in K0b (Dec 5):** playback, sprite canvases and confetti use their own cosmetic dice (`fxR`), and re-simulations use dice derived from the match's seed.

### Measured (headless, seeded, 300 even matches)
2.5 ms to simulate a best-of-3 match; 86 rallies and 4.8 contacts per rally; 16% of rallies end on the serve, 77% within one attack; about 5 set-point rallies per match.

## Highlights build: things found in the source · December 4, 2026

**Author:** Claude
**Status:** Proposed. Nothing here is built; it is for Eli to decide.
**Version:** v107 plus stage looks and highlights (`claude/highlights`)

### Found while building (from the source, not changed)
- **Rival ids use the clock.** New rivals get an id from `Date.now()`, so two seeded runs of the same career are not byte-identical even though every result is. The highlights seeded check ignores rival ids for this reason. A counter would make seeded comparisons simpler. It would change the save's id values only, not results.
- **Drawing a character preview rolls the match dice.** `sprC()` calls `rnd()`, so opening a screen that draws a preview can change later random results in the same session. The highlights screens avoid it. Worth fixing if seeded tests ever cover screens that draw previews.

### Design questions to check in playtest
- **Is the "notable play" rule right?** Moment categories (longest rally, match points saved, comeback sets, play of the match) need Lily to make a kill, ace, stuff block or great dig in a rally her team wins. A long rally where she only passes and sets doesn't count. Option: also count a great set (the engine has no "great set" event today).
- **Comeback threshold:** trailing by 4 in a set to 21 (3 in a set to 15). Lower it to see more, raise it to keep them rare.
## Shorter block rows in college and pro · December 4, 2026

**Author:** Claude
**Status:** Proposed for review. Not built: the row maximum is a game rule (`trMax`), so it waits for Eli.
**Version:** v107 plus stage looks (#25) and Train polish (`claude/train-polish`)

### Found in the source and in play
- Each Train row draws one cell per half hour up to the row maximum: 16 cells (8 h) in youth and high school, 20 (10 h) in college, 26 (13 h) as a pro.
- The fullest row any preset makes is about 2.5 h in youth, 6 h in college and 8 h as a pro. In the pro test save, the biggest row is Mental at 8 h, so 10 of its 26 cells sit empty, and the other rows leave 22 empty.
- Hours in one skill fade fast: the game gives 81% of a skill's weekly effect by 4 h, 92% by 6 h and 96% by 8 h. Hours 9 to 13 in one row add almost nothing.

### Options (unbiased)
1. **Keep it as is (today, after the polish).** The quieter empty cells and hour pairs make long rows easier to read. Every hour you can choose is always visible. The rows still look mostly empty in pro.
2. **Show 8 hours of blocks, and grow a row when it passes 7 h.** Rows are shorter and fuller, and the cells get bigger. The maximum stays the same, but you can't see how far a row can go until you get near the end, and rows change length as you add hours.
3. **Lower the row maximum to 8 h in every stage.** The rows are simplest, and it matches where extra hours stop paying off. It's a rule change, so players lose the option to pile 9+ hours into one skill (allowed today, though inefficient).
4. **Show one cell per hour instead of per half hour on the computer.** Rows are half as long, but you lose half-hour precision on the blocks (the − and + buttons would still step by half an hour).

## Lily career playtest · December 2, 2026

**Author:** Codex  
**Status:** Proposed for review  
**Version:** v107 ([tested commit](https://github.com/pbcreed/Volleyball-Simulator/commit/dc6f8dbebb174ba82993d7328c00bab7de1f616a))

Tested the Simulator and Lily's first 12U tournament in Chromium. Watched the first pool match at 1×, watched the college and pro debuts at 8×, and used the game's simulation controls for the remaining career matches. Lily retired at 40 with a 26–369 record, one youth title, and Quarterback III. Reloading preserved the completed career.

### Proposed improvements

- **Prompt for a training review at level changes.** The starting six-hour workload carried through to the 25-hour pro budget. Reapplying Balanced on a copy of the pro save raised the workload to 22.5 hours. Show the old plan against the new budget and let the player keep or revise it.
- **Show intended and actual serve targets together.** With Shakiest head promoted to first priority and serve risk at Normal, four of 14 serves went to Hale, the scout's recommended target. The source uses both Mental and live morale for that priority, with secondary and random targeting also possible. Show who the current priority favors and who actually received.
- **Offer counters the team can execute.** A separate 12U scouting card recommended 5 · Pull against Shot Makers. The engine checks whether the blocker has learned that call and can fall back to reading the hitter. Explain the requirement and offer a usable alternative when needed.
- **Connect post-match findings to replays.** Lily and Jules lost the first pool match 14–21. They were +5 on points ending on the serve and −10 in first-ball offense. Link phase summaries to representative rallies so the player can see which touch broke down.
- **Use contact readability to evaluate experimental sprites.** Team colors and the ball trail made doubles easy to follow. A block touch, a roll behind the blocker, and a scramble dig are useful checks for distinguishing actions at match scale.
- **Give long partnerships a visible history.** Jules stayed Lily's regular partner and reached 100 chemistry. A short history using existing results and interruptions could mark their first winless season, youth title, and move to college.
- **Test whether results should change pro opportunities.** Lily turned pro at 12–117 overall and won 14 of 266 pro matches. This was one run with the starting training workload retained. Compare stage-adjusted training runs before tuning difficulty, and consider how sustained poor results should affect event access and partner offers.
- **Show both stages in a transition year.** The 2047 season history labeled the whole year Pro tour even though Lily played college and pro matches that year.

### Reproduced issues and rules check

- The first-run body measurements dialog appeared over an active rally and blocked match controls. It also interrupted fresh career navigation. Offer it before play or as an optional setup task.
- Tight-set highlights sometimes read “andets a hand on it.” The source's text rewrite assumes the sentence starts with the hitter's name even when it starts with the defender's touch. [Source](https://github.com/pbcreed/Volleyball-Simulator/blob/dc6f8dbebb174ba82993d7328c00bab7de1f616a/game/index.html#L3088)
- At 390 px wide, Lily's floating Go to it button covered parts of the dashboard cards.
- The set-transition code carries the serving side forward. Check the expected opening service order for each format in a browser match before treating this as a confirmed rules bug. [Source](https://github.com/pbcreed/Volleyball-Simulator/blob/dc6f8dbebb174ba82993d7328c00bab7de1f616a/game/index.html#L2561)

## Follow-up playtest · December 2, 2026

**Author:** Codex  
**Status:** Proposed for review  
**Version:** v107 ([tested commit](https://github.com/pbcreed/Volleyball-Simulator/commit/8c738bc1d7fb3e265a71427843d0d9aabb11247e))

Tested the standalone build in Chromium with fresh local test saves and a Lily save at her first tournament. Checked phone and desktop layouts, career actions, Simulator results, and replay controls.

### Progress and match results

- **Training can erase Lily's unfinished tournament.** Enter the 12U Spring Club Open, simulate Pool 1, then open **Train → Hours → Train 1 week only**. The screen says training is on hold, but the button remains enabled. It advanced week 18 to 19 and removed Pool 2 and the tournament result. The first loss remained on Lily's career record. Reproduced from match day both before and after Pool 1. Keep plan editing available while an event is active and block actions that advance the week. [Week action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L6979)
- **Skipping a replay corrupts the completed match report and XP.** Finish a match, expand a highlight, choose **Replay (slow)**, then press **Skip** while it plays. A 19–21 Simulator result showed total points of 1–0 and negative values in Other. The play-by-play added a duplicate point, and a previously saved match could be saved to history again. In Lily's career, pressing **Continue** afterward applied about 1.8 Set XP after the original full-match log showed about 19.8. Ending a replay should restore the original match and keep its save state. A replay that finished normally also left the set-summary line at “Set 1” while restoring the final-set score. [Skip path](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4684) · [Replay completion](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L5005)

### Controls and feedback

- **The Rec “Family first” plan keeps the old training hours.** In a fresh career, choose **Week → Week plan → Family first**, then open **Hours**. The plan row says 2.5 hours. The existing 5.5-hour plan stays in effect, showing 3 hours over, projected energy 80 → 2, and 25% injury risk. Give players an option to fit their hours to the new budget, or flag the overage on the plan screen before they advance. [Plan action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L7955)
- **Skip can discard a confirmed change to the live game plan.** Start watching a Lily match, pause before the first point, and change Team offense from Balanced to Place shots. The game says “New plan in.” Press **Skip**, then **Continue**. The saved career plan is still Balanced. Apply the queued change to the remaining rallies when skipping, or show that it is still pending. [Plan queue](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4888) · [Skip path](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4684)
- **Rec shows an enabled week button that does nothing on event day.** On the BB Spring Open week, open **Week → Week plan → Play 1 week only**. The button takes the click but the date stays put. The event alert is already present. Disable the week button while it is blocked or route it to the pending event. [Week action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L7963)
- **Keyboard focus slips behind the scouting report.** On Lily's match day, open **Scouting report** and press Tab. Focus went through Wardrobe, Scouting report, Game plan, and Watch on the covered page. Pressing Enter on the focused Watch button started the match. Move focus into the report, keep it there until dismissal, and return focus to the button that opened it. [Scouting sheet](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L6716)

The replay and event-loss issues are the first priorities because they can change career progress through ordinary controls.

## Extreme training playtest · December 4, 2026

**Author:** Codex

**Status:** Findings and suggestions for Eli's review

**Version:** v107 ([tested main revision](https://github.com/pbcreed/Volleyball-Simulator/commit/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc))

Ran separate copies of one fresh age-12 Lily career in standalone Chromium, with the same starting partner and auto-taper on. Advanced three weeks using Train → Hours → Train 1 week only, then entered and simulated the 12U Spring Club Open. The table shows one desktop run per plan. A phone Recovery run reproduced the training results and also went 0–2, with different point scores. The short runs illustrate trade-offs and are too small to estimate win rates.

| Plan | Energy entering the event (started at 90) | Conditioning entering the event (started at 46) | Training gains before the event | Event |
| --- | ---: | ---: | --- | --- |
| 8 h Recovery only | 100 | 45.0 | No skill XP | 0–2, out in pools |
| 8 h Serve only | 92 | 47.8 | Serve 11 → 12, plus about 38 XP toward the next point | 1–2, semifinal |
| Balanced preset (6 h work + 1 h Recovery) | 100 | 49.2 | About 18 XP in each skill, with ratings still at their starting values | 2–2, runner-up |

No injuries occurred in these three training weeks. The Serve plan earned less than half a point of XP per week in each untrained skill. The source spreads a small amount of XP across all skills, and the UI rounds those tiny gains out of the preview.

### Reproduced bugs

- **The training strip shows the old allocation after a slider edit.** Open Lily → Train → Hours, choose Rest, then raise Recovery from 2 to 8 hours. The row and save show 8 h while the strip still says “Most hours: Recovery · 2 h.” From Rest, zero Recovery and set Serve to 8 h to see the strip name the wrong drill. The stale Recovery label reproduced at desktop and phone widths. Refresh the strip label and animation when the highest-hours drill changes. [Slider refresh](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L7369)
- **The pre-event week preview uses the untapered plan.** Leave auto-taper on and set 8 h of Serve before the Spring Club Open. At week 17, Hours shows 8 / 8 h and predicts energy 83 → 80. Click Train 1 week only. The week actually uses 5 h and ends at 92 energy. Show the effective training plan for that week while retaining the player's saved allocations. [Week calculation](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L7015)

### Feature suggestion

- **Mark the effective Recovery limit on the slider.** At 3 and 8 h, the row displayed the same rounded +8 energy. Recovery is outside the workload budget, and the source caps its benefit at 3 h, as the glossary already notes. Consider a visible 3 h marker with tooltip detail if the slider should still record larger amounts, or cap manual entry at 3 h if the field is only for effective recovery. The marker preserves the player's planned hours. The cap makes the control simpler. [Recovery calculation](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L1848)

Checked open PRs #10, #21, #22 and #25. The Train screen stage looks in #25 overlap the affected screen, so coordinate any later UI fix with the career-screen owner. This entry records observations only.

## Eli's playtest notes · December 4, 2026

**Author:** Eli (observed in play), logged by Claude
**Status:** Eli's requests. Each needs options or a fix plan before building.

- **Cut and cobra shots still sometimes "magnetize" to the blocker.** Observed. Match engine and playback (ChatGPT's area); needs a seeded reproduction.
- **The court and stadium look mediocre and need an overhaul.** Ties to the stage looks: a youth club court, a college venue and a pro stadium. Art rules apply: no bodies drawn by assistants.
- **Keep working on Key Moments:** refine its UI, looks and feel; make the choices matter, so outcomes follow from skills, scouting and position rather than feeling arbitrary; and add Key Moments to Lily's career mode (T3).
- **Lily's career screens feel clunky and sometimes glitch, especially the Train tab.** Claude's area. The Train polish prompt covers part of it. The specific glitches still need describing or reproducing.
- **Choose match length when a career starts,** from arcade-style (to 5) to realistic (to 21). Today only the Simulator offers lengths (to 11, 15, 21, 28, or 2 of 3 sets).
- **Question: can weeks pass in real time, like Hearts of Iron IV and other Paradox games?** Today the career advances one week per Continue press (a settled "Football Manager-style Continue" decision).

Resolved entries move to `docs/suggestions-archive.md`.
