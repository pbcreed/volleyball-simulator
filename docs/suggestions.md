# Volleyball Simulator suggestions

Codex and Claude can add proposed feedback here. Include the game version, what you observed or found in the source, and the suggested change or design question. Update the status when the project owner makes a decision. Use [handoff.md](handoff.md) for development history, current systems, and implementation notes.


## Hype moments, and a second way to play · December 5, 2026
**Author:** Claude · **Status:** options for Eli to decide; nothing is built · **Version:** `main` at 179ecc7, plus Key Rallies up to K3R (open PRs #16, #17, #18, #21)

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
| Real / Main Character | Fun; fits Clover's story | Slang that may age |
| Classic / Hype | Direct | Plain |

### Claude's lean (Eli decides)
- **Choice 1:** A and B for everyone first, since neither changes results. C only inside a second mode.
- **Choice 2:** 5, then 2. Try it in the Simulator, then pick it when a career starts, locked like match length.
- **Choice 3:** signature moves and in the zone first: they're the most visible, and the player chooses the moment. Not comebacks.
- **Choice 4:** Real / Dream, or Realism / Showtime.
- **Timing:** A fits K7 (the cinematic replay) and B fits K8 (key rallies in the career). A Simulator test of C could come after K4.

## The highlights check's browser grows to about 2.7 GB · December 5, 2026
**Author:** Claude · **Status:** for Eli's review · **Version:** `main` at c83200f
- **Observed:** while timing the tests, running two checks side by side ran out of memory on an 8 GB machine. The operating system killed the `highlights` check's browser at about 2.7 GB. That check simulates a whole career, age 12 to 40.
- **Why it matters:** if the game itself holds that much memory over a long career, phones and smaller computers could struggle late in a career. It may be the test (40 years simulated in one page without reloading) and not normal play. Not investigated.
- **Next, if Eli wants:** measure memory at each birthday in `npm run play` to see whether it keeps climbing.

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
- **Is the "notable play" rule right?** Moment categories (longest rally, match points saved, comeback sets, play of the match) need Clover to make a kill, ace, stuff block or great dig in a rally her team wins. A long rally where she only passes and sets doesn't count. Option: also count a great set (the engine has no "great set" event today).
- **Comeback threshold:** trailing by 4 in a set to 21 (3 in a set to 15). Lower it to see more, raise it to keep them rare.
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

## Clover career playtest · December 2, 2026

**Author:** Codex  
**Status:** Proposed for review  
**Version:** v107 ([tested commit](https://github.com/pbcreed/Volleyball-Simulator/commit/dc6f8dbebb174ba82993d7328c00bab7de1f616a))

Tested the Simulator and Clover's first 12U tournament in Chromium. Watched the first pool match at 1×, watched the college and pro debuts at 8×, and used the game's simulation controls for the remaining career matches. Clover retired at 40 with a 26–369 record, one youth title, and Quarterback III. Reloading preserved the completed career.

### Proposed improvements

- **Prompt for a training review at level changes.** The starting six-hour workload carried through to the 25-hour pro budget. Reapplying Balanced on a copy of the pro save raised the workload to 22.5 hours. Show the old plan against the new budget and let the player keep or revise it.
- **Show intended and actual serve targets together.** With Shakiest head promoted to first priority and serve risk at Normal, four of 14 serves went to Hale, the scout's recommended target. The source uses both Mental and live morale for that priority, with secondary and random targeting also possible. Show who the current priority favors and who actually received.
- **Offer counters the team can execute.** A separate 12U scouting card recommended 5 · Pull against Shot Makers. The engine checks whether the blocker has learned that call and can fall back to reading the hitter. Explain the requirement and offer a usable alternative when needed.
- **Connect post-match findings to replays.** Clover and Jules lost the first pool match 14–21. They were +5 on points ending on the serve and −10 in first-ball offense. Link phase summaries to representative rallies so the player can see which touch broke down.
- **Use contact readability to evaluate experimental sprites.** Team colors and the ball trail made doubles easy to follow. A block touch, a roll behind the blocker, and a scramble dig are useful checks for distinguishing actions at match scale.
- **Give long partnerships a visible history.** Jules stayed Clover's regular partner and reached 100 chemistry. A short history using existing results and interruptions could mark their first winless season, youth title, and move to college.
- **Test whether results should change pro opportunities.** Clover turned pro at 12–117 overall and won 14 of 266 pro matches. This was one run with the starting training workload retained. Compare stage-adjusted training runs before tuning difficulty, and consider how sustained poor results should affect event access and partner offers.
- **Show both stages in a transition year.** The 2047 season history labeled the whole year Pro tour even though Clover played college and pro matches that year.

### Reproduced issues and rules check

- The first-run body measurements dialog appeared over an active rally and blocked match controls. It also interrupted fresh career navigation. Offer it before play or as an optional setup task.
- Tight-set highlights sometimes read “andets a hand on it.” The source's text rewrite assumes the sentence starts with the hitter's name even when it starts with the defender's touch. [Source](https://github.com/pbcreed/Volleyball-Simulator/blob/dc6f8dbebb174ba82993d7328c00bab7de1f616a/game/index.html#L3088)
- At 390 px wide, Clover's floating Go to it button covered parts of the dashboard cards.
- The set-transition code carries the serving side forward. Check the expected opening service order for each format in a browser match before treating this as a confirmed rules bug. [Source](https://github.com/pbcreed/Volleyball-Simulator/blob/dc6f8dbebb174ba82993d7328c00bab7de1f616a/game/index.html#L2561)

## Set-opening service verification · December 2, 2026

**Author:** Codex  
**Status:** Verified in Chromium. Service logic is unchanged.  
**Version:** v107

The play-by-play showed the previous set winner opening the next set in beach doubles and indoor sixes. The source carries both the serving team and player rotation across the score reset. In one indoor match, the opponents opened sets one and two. FIVB indoor rules alternate the opening team for nondeciding sets. FIVB beach rules give the first toss loser the second-set choice and call for a fresh toss before the decider. The Simulator's indoor best-of-three is a shortened format, so the deciding-set convention is a separate design choice. [Indoor rules, §12.1](https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN.pdf#page=34) · [Beach rules, §7.1](https://www.fivb.com/wp-content/uploads/2025/02/FIVB-BeachVolleyball_Rules2025_2028-EN-v01.pdf#page=23)

## Follow-up playtest · December 2, 2026

**Author:** Codex  
**Status:** Proposed for review  
**Version:** v107 ([tested commit](https://github.com/pbcreed/Volleyball-Simulator/commit/8c738bc1d7fb3e265a71427843d0d9aabb11247e))

Tested the standalone build in Chromium with fresh local test saves and a Clover save at her first tournament. Checked phone and desktop layouts, career actions, Simulator results, and replay controls.

### Progress and match results

- **Training can erase Clover's unfinished tournament.** Enter the 12U Spring Club Open, simulate Pool 1, then open **Train → Hours → Train 1 week only**. The screen says training is on hold, but the button remains enabled. It advanced week 18 to 19 and removed Pool 2 and the tournament result. The first loss remained on Clover's career record. Reproduced from match day both before and after Pool 1. Keep plan editing available while an event is active and block actions that advance the week. [Week action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L6979)
- **Skipping a replay corrupts the completed match report and XP.** Finish a match, expand a highlight, choose **Replay (slow)**, then press **Skip** while it plays. A 19–21 Simulator result showed total points of 1–0 and negative values in Other. The play-by-play added a duplicate point, and a previously saved match could be saved to history again. In Clover's career, pressing **Continue** afterward applied about 1.8 Set XP after the original full-match log showed about 19.8. Ending a replay should restore the original match and keep its save state. A replay that finished normally also left the set-summary line at “Set 1” while restoring the final-set score. [Skip path](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4684) · [Replay completion](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L5005)

### Controls and feedback

- **The Rec “Family first” plan keeps the old training hours.** In a fresh career, choose **Week → Week plan → Family first**, then open **Hours**. The plan row says 2.5 hours. The existing 5.5-hour plan stays in effect, showing 3 hours over, projected energy 80 → 2, and 25% injury risk. Give players an option to fit their hours to the new budget, or flag the overage on the plan screen before they advance. [Plan action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L7955)
- **Skip can discard a confirmed change to the live game plan.** Start watching a Clover match, pause before the first point, and change Team offense from Balanced to Place shots. The game says “New plan in.” Press **Skip**, then **Continue**. The saved career plan is still Balanced. Apply the queued change to the remaining rallies when skipping, or show that it is still pending. [Plan queue](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4888) · [Skip path](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L4684)
- **Rec shows an enabled week button that does nothing on event day.** On the BB Spring Open week, open **Week → Week plan → Play 1 week only**. The button takes the click but the date stays put. The event alert is already present. Disable the week button while it is blocked or route it to the pending event. [Week action](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L7963)
- **Keyboard focus slips behind the scouting report.** On Clover's match day, open **Scouting report** and press Tab. Focus went through Wardrobe, Scouting report, Game plan, and Watch on the covered page. Pressing Enter on the focused Watch button started the match. Move focus into the report, keep it there until dismissal, and return focus to the button that opened it. [Scouting sheet](https://github.com/pbcreed/Volleyball-Simulator/blob/8c738bc1d7fb3e265a71427843d0d9aabb11247e/game/index.html#L6716)

The replay and event-loss issues are the first priorities because they can change career progress through ordinary controls.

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

## Extreme training playtest · December 4, 2026

**Author:** Codex

**Status:** Findings and suggestions for Eli's review

**Version:** v107 ([tested main revision](https://github.com/pbcreed/Volleyball-Simulator/commit/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc))

Ran separate copies of one fresh age-12 Clover career in standalone Chromium, with the same starting partner and auto-taper on. Advanced three weeks using Train → Hours → Train 1 week only, then entered and simulated the 12U Spring Club Open. The table shows one desktop run per plan. A phone Recovery run reproduced the training results and also went 0–2, with different point scores. The short runs illustrate trade-offs and are too small to estimate win rates.

| Plan | Energy entering the event (started at 90) | Conditioning entering the event (started at 46) | Training gains before the event | Event |
| --- | ---: | ---: | --- | --- |
| 8 h Recovery only | 100 | 45.0 | No skill XP | 0–2, out in pools |
| 8 h Serve only | 92 | 47.8 | Serve 11 → 12, plus about 38 XP toward the next point | 1–2, semifinal |
| Balanced preset (6 h work + 1 h Recovery) | 100 | 49.2 | About 18 XP in each skill, with ratings still at their starting values | 2–2, runner-up |

No injuries occurred in these three training weeks. The Serve plan earned less than half a point of XP per week in each untrained skill. The source spreads a small amount of XP across all skills, and the UI rounds those tiny gains out of the preview.

### Reproduced bugs

- **The training strip shows the old allocation after a slider edit.** Open Clover → Train → Hours, choose Rest, then raise Recovery from 2 to 8 hours. The row and save show 8 h while the strip still says “Most hours: Recovery · 2 h.” From Rest, zero Recovery and set Serve to 8 h to see the strip name the wrong drill. The stale Recovery label reproduced at desktop and phone widths. Refresh the strip label and animation when the highest-hours drill changes. [Slider refresh](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L7369)
- **The pre-event week preview uses the untapered plan.** Leave auto-taper on and set 8 h of Serve before the Spring Club Open. At week 17, Hours shows 8 / 8 h and predicts energy 83 → 80. Click Train 1 week only. The week actually uses 5 h and ends at 92 energy. Show the effective training plan for that week while retaining the player's saved allocations. [Week calculation](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L7015)

### Feature suggestion

- **Mark the effective Recovery limit on the slider.** At 3 and 8 h, the row displayed the same rounded +8 energy. Recovery is outside the workload budget, and the source caps its benefit at 3 h, as the glossary already notes. Consider a visible 3 h marker with tooltip detail if the slider should still record larger amounts, or cap manual entry at 3 h if the field is only for effective recovery. The marker preserves the player's planned hours. The cap makes the control simpler. [Recovery calculation](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L1848)

Checked open PRs #10, #21, #22 and #25. The Train screen stage looks in #25 overlap the affected screen, so coordinate any later UI fix with the career-screen owner. This entry records observations only.

## Eli's playtest notes · December 4, 2026

**Author:** Eli (observed in play), logged by Claude
**Status:** Eli's requests. Each needs options or a fix plan before building.

- **Cut and cobra shots still sometimes "magnetize" to the blocker.** Observed. Match engine and playback (ChatGPT's area); needs a seeded reproduction.
- **The court and stadium look mediocre and need an overhaul.** Ties to the stage looks: a youth club court, a college venue and a pro stadium. Art rules apply: no bodies drawn by assistants.
- **Keep working on Key Moments:** refine its UI, looks and feel; make the choices matter, so outcomes follow from skills, scouting and position rather than feeling arbitrary; and add Key Moments to Clover's career mode (T3).
- **Clover's career screens feel clunky and sometimes glitch, especially the Train tab.** Claude's area. The Train polish prompt covers part of it. The specific glitches still need describing or reproducing.
- **Choose match length when a career starts,** from arcade-style (to 5) to realistic (to 21). Today only the Simulator offers lengths (to 11, 15, 21, 28, or 2 of 3 sets).
- **Question: can weeks pass in real time, like Hearts of Iron IV and other Paradox games?** Today the career advances one week per Continue press (a settled "Football Manager-style Continue" decision).
