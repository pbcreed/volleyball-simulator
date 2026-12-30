# Volleyball Simulator suggestions

Codex and Claude can add proposed feedback here. Include the game version, what you observed or found in the source, and the suggested change or design question. Update the status when the project owner makes a decision. Use [handoff.md](handoff.md) for development history, current systems, and implementation notes.


## Steps, click and clash, and the friend on tour: results unchanged · December 16, 2026
**Author:** Claude (partners and rivals, stage 5) · **Status:** finding, for the weekly re-tune · **Version:** the "named steps, one personality system, friend on tour" pull request
- **Measured, not seen in play** (seeded careers, age 12 to 26, 24 seeds; Stage 4's build against four runs of this one): wins 41.4% before; 41.6% and 40.4% with the partner half alone (no personality, Lily a General); 41.2% and 43.3% with the whole stage (no personality, Lily a Glue player). Each difference has a margin of about 2 points, so nothing moved beyond chance. OVR at 26 stayed within 0.5. Full table: `docs/rivals.md`, section 11.
- **What Lily's personality is worth is not pinned down.** A Glue player (never clashes) came out 1.8 points of wins above Stage 4 and a General (clashed in 123 of 336 seasons) 1.1 below; the gap is about the size of its own margin. Options: (A) leave the numbers (`PS_FIT`) as they are; (B) widen the start values and the 30% pace so the choice clearly matters; (C) narrow them so the choice is mostly flavor; (D) measure with more careers first.
- **Everyone has a friend, almost always.** Every career had a friend in every year from 13 on (2.3 to 2.6 friends in a career), about 11 weeks together a year and about 147 scouting notes by 26. Options: (A) leave it; (B) ask for more meetings first (`FR.meet`, now 2) so a friend comes later and is rarer; (C) fewer weeks together (`FR.every`, now every third); (D) a note only every other week together.
- **Coach Mode counts by the same steps** (read in the source and seen in its check): a coached pair's chemistry effect comes from the one partner formula, so a pair at 29 Communication now gets nothing where it got a little before, and one at 90 gets what 100 gave. Coach Mode's own seeded numbers were not re-measured. Options: (A) leave it, one rule for both modes; (B) re-measure Coach Mode in the weekly re-tune; (C) keep Coach Mode on the smooth rule (two rules to keep in step).
- **Reputation:** Stage 4 reported about 4 points more at 26. The four runs here came out at 43.0, 44.9, 44.3 and 46.5 against that 47.5 and Stage 3's 43.1, with nothing in this stage that touches reputation. Read together, the six runs look like chance around 45, so that rise is not confirmed.
- **A note on measuring:** after any rule change the same seed plays a different career within weeks, so two builds compare as two sets of 24 careers. A difference under about 2 points of wins, 0.5 OVR or 2 reputation can't be told from chance with 24.

## Two players in the world can share a name · December 16, 2026
**Author:** Claude (partners and rivals, stage 4) · **Status:** finding, waiting on Eli · **Version:** the "heat and rivals who adapt" pull request
- **Seen in play** (a seeded career at 17, the Team screen): one rival was "Tessa Carter", and another rival's partner was a different player who is also called Tessa Carter. It reads like a mistake in who plays with whom, and it is not one: they are two people.
- **Read in the save:** of 421 players playing in that world, 84 names belong to more than one player (one name to four). It was so before this work; rivals as people, with their partners named, make it show.
- **Options:** (A) leave it, as real tours have shared names too; (B) the world never gives a name to two players who are playing at once (changes who is in a seeded world, so seeded careers play out differently); (C) keep the world and show something extra only when two names on one screen match (a middle initial or a birth year).

## Heat and rivals who adapt: results unchanged, reputation probably a little higher · December 16, 2026
**Author:** Claude (partners and rivals, stage 4) · **Status:** finding, for the weekly re-tune · **Version:** the "heat and rivals who adapt" pull request
- **Measured, not seen in play** (seeded careers, age 12 to 26, 24 seeds, the build before and after): wins 40.5% to 41.4% (a difference of 0.9 with a margin of about 1.6), OVR at 26 67.0 to 67.3, reputation at 26 43.1 to 47.5, money $40,400 to $41,100. Full table: `docs/rivals.md`, section 10.
- **Reputation:** a rival match now adds or takes reputation, and Lily wins about half of them, with a win worth twice a loss, so reputation drifts up: 4.4 points at 26 as measured, with a margin of about 2.1 (the rule itself predicts about 2). Stage 5's four runs did not confirm the rise (see the entry above). Options: (A) leave it; (B) make a win and a loss worth the same (`RV_HEAT.rep`, `repL`); (C) let the weekly fade take it back.
- **Heat fills up fast in youth:** a rival met five or more times a season sits near 100. Options: (A) leave it, since those are the rivalries that should be hottest; (B) cool faster (`RV_HEAT.cool`); (C) add less a meeting.
- **A note on measuring:** six seeded careers are too few for a balance claim (they showed +7 points of wins here; 24 showed +0.9). Section 9 of `docs/rivals.md` was re-measured with 24; the table in section 8 was made with six.

## With people as rivals and no lift, Lily meets a rival a little more often and wins a little more · December 16, 2026
**Author:** Claude (partners and rivals, stage 3) · **Status:** finding, waiting on Eli (weekly re-tune) · **Version:** the "lifelong and earned rivals" pull request
- **Measured, not seen in play** (seeded careers, age 12 to 26, 24 seeds, the build before and after): wins 35.5% to 40.5% (5.0 points, with a margin of about 1.6: a real change), wins against a rival 28.5% to 52.0%, OVR at 26 66.4 to 67.0, titles 4.4 to 7.7, matches played against a rival 46 to 62 in a career, money at 26 $33,700 to $40,400. Full table: `docs/rivals.md`, section 9. (First measured on six seeds as 35.0% to 38.1%.)
- **Why:** the hidden lift (2 to 5 rating points against Lily only) went with the assigned pairs, as Eli's pick 2D asked. And there are up to three rivals at a time now (the lifelong one and two earned), each met in the same 22% of rounds when she is at Lily's level.
- **Also seen in the numbers:** in one career of six the lifelong rival turned pro at 19 while Lily went to college, so they did not meet for four years (16-3 at 18, still 16-3 at 22); Team and Home say where she is.
- **Options for the re-tune:** (A) leave it (Stage 4's heat is in now and did not move wins); (B) lower how often a rival is drawn (`RV_SET.meet`) so rival matches stay near 50 a career, or bring the lift's 3 points back another way; (C) have the lifelong rival follow Lily's path (college when Lily goes) so they always share a level.

## Staying with one partner all career loses far more than changing every season · December 16, 2026
**Author:** Claude (partners and rivals, stage 2) · **Status:** finding, waiting on Eli (weekly re-tune) · **Version:** the "partner as a person" pull request
- **Measured, not seen in play** (seeded careers, age 12 to 26, six seeds each, first option on everything else; the same on `main` before this pull request): a Lily who always picks "Stay together" wins 13.0% of her matches and is OVR 60.7 at 26. A Lily who takes the first new card every season wins 38.7% and is OVR 67.6. Chemistry ends at 98 in the first case and about 13 in the second.
- **Why it matters:** the partner work (scenes, her own story, and the named steps still to come) rewards staying together, but today a long partnership costs far more than it gives. Read in the source: the first card each season is the star, about 4 OVR above Lily (`cmPartnerOffers`), so the careers that change partner always play with someone better than her. A kept partner who has peaked only closes 60% of the gap to Lily each offseason (`ptKeep`), so she stays a little below Lily while the opponents keep getting better.
- **Options for the re-tune:** (A) leave it: changing partner is the strong play, as on the real tour, and the story is the reward for staying; (B) let a kept partner keep pace better (her offseason gain); (C) make high chemistry worth more in a match (Stage 5's named steps are the place); (D) look at who the first card is.

## A stronger Target Lock tips the elite upset check · December 16, 2026
**Author:** Claude (Key Rallies around the player, stage 2) · **Status:** waits for the weekly re-tune · **Version:** the "abilities in her menu" pull request
- **Measured, not seen in play** (`npm run stats`, 54,000 seeded matches): Eli's Dec 16 pick 7C makes Target Lock stronger. At 4.5 a stack (3 today) pro aces go 5.8 to 5.9 and elite 6.3 to 6.5; nothing else moves past noise. But an elite team one level down then wins 12.2% (11.5%), and `tests/world.js` (the tour formula within 8 points of the engine) fails by a hair: the same edge as the Dec 11 and Dec 15 entries below.
- **Shipped instead:** Target Lock keeps 3 a stack (`KR_LOCK.per`, `src/16a`). Its stacks now show on her serve, and on Manual it can be pressed (3 times as strong for that serve), so it is stronger when she uses it. The base number goes up with the weekly re-tune, together with the upset finding.

## Real pro attacking and real upset rates pull against each other · December 15, 2026
**Author:** Claude (Key Rallies after the critique, stage 2) · **Status:** Eli chose A on Dec 15 (ship the picks, fix pro attacking later); B and C wait for the weekly re-tune · **Version:** the "late switches are rare" pull request
- **Measured, not seen in play** (plain Node, 300 to 1,200 seeded matches a cell, women): Eli's Dec 15 picks (late switches rare, computer defenders act on a read half as often) leave pro attacking a little lower: efficiency .294 at 24 and .304 at 30 (were .315 and .324; real .378 and .411), digs a set 9.7 and 11.9.
- **The re-tune that was tried:** taking more of a skilled defender's dig back (`GAP2.dig` 0.22 to 0.5) gives .369 and .402 with 7.3 and 8.2 digs. But a team one level (8 points) down then wins 12% at pro level (7% before) and 20% at elite (10%). An attack-side bonus instead, or a mix of the two, gave the same picture (elite 14 to 19% at efficiency .38 to .41): the more rallies the hitters end, the closer a match is to trading side-outs, whichever knob does it.
- **Why it matters:** the tour's quick results formula (`wdWin`) says 4%, and `tests/world.js` holds it within 8 points of the engine. Re-fitting the formula to the re-tuned engine made the simulated tour's better seed lose 36% of matches (real 26 to 35%). This is the Dec 11 finding below, now with numbers for the re-tune.
- **Options:** (A) ship the picks without the attacking re-tune (done in this pull request; nothing else moves); (B) real attacking, re-fit the formula and accept more upsets than the real tour; (C) real attacking and real upsets: also widen the skill gaps between pro teams in the player world (or make skill count for more at the top), a world re-tune that changes tour results in every career.

## Surer reads and digs cut pro attacking below real · December 14, 2026
**Author:** Claude (Key Rallies reads, stage 2) · **Status:** finding, waiting on Eli (weekly re-tune; see the Dec 15 entry on pro attacking and upsets) · **Version:** the Key Rallies stage 2 pull request
- **Measured, not seen in play** (balance baseline, 300 seeded matches a cell, women): Eli's picks 1C (Reading decides how sure a read is) and 4B (a right spot in time keeps a hard ball up about 80%) apply to every defender, so pros dig more. Attack efficiency: pro tour .362 to .339 (real .378), elite .382 to .348 (real .411); digs a set: pro 7.7 to 8.6, elite 9.1 to 10.2 (real 7.8 and 6.1); side-out 64.9 to 64.4 and 64.4 to 63.1 (real about 61). 12U is unchanged; 16U .193 to .178, college .298 to .266.
- **Stage 3 (late second move on switched shots, Dec 14):** pro .339 to .316, elite .348 to .317; digs a set 9.7 and 11.8.
- **Stage 4 (hitters see the block a beat earlier, Dec 14):** about even: pro .316 to .315, elite .317 to .324; digs a set 9.5 and 11.8.
- **Options for the re-tune:** (A) leave it (defense-heavy pro game); (B) make AI defenders shade less often on a read (`IQ.def`), so a right read stays rare but pays in full; (C) give hitters more (fewer errors, `KR_AIM.err`, or harder swings near the line); (D) cut the reads back a step (`KR_TELL.w` wider). B and D trade against what Eli asked for; C keeps it.

## Elite underdogs win more in the engine than the tour formula says · December 11, 2026
**Author:** Claude (Key Rallies, volleyball tells) · **Status:** finding, waiting on Eli (weekly re-tune) · **Version:** the volleyball tells pull request
- **Measured, not seen in play** (2,400 seeded matches, elite women, a team one level down): the lower team wins 11.8% before tells and 11.0% with them. The quick results formula for the rest of the tour (`wdWin` in `src/17-world.js`) gives her 4%. At pro-tour level it is 8% against 4%.
- **Why it matters:** `tests/world.js` holds the formula within 8 points of the balance baseline's 300-match samples. The true gap is about 7 points, so any engine change can land the sample on the wrong side by chance (it read 13% this time).
- **The catch (measured):** fitting the formula to the engine (a slope that eases above OVR 56) passes that check with room, but the simulated pro tour's better seed then loses 36.3% of matches, above the real tour's 26 to 35% (it is 34.8% today). So the engine and the real tour can't both be matched right now.
- **Options:** (A) keep the formula and a wider limit; (B) refit the formula and accept more upsets than the real tour; (C) re-tune the engine so elite teams one level apart are further apart (the real upset rates in `docs/realism.md`, section 4b, say they should be), then put the limit back. C moves balance for everyone.

## A hitter who only swings hard at one spot isn't punished · December 11, 2026
**Author:** Claude (Key Rallies, stronger adapting) · **Status:** finding, waiting on Eli · **Version:** the "right read lands in full" pull request
- **Measured, not seen in play** (200 seeded pro-level matches, every rally played for one hitter, her shot forced): a hitter who hits hard line every time kills 57% against 52% for the computer's own mix, is stuffed 11% against 5% and errs 10% against 8%, and wins the same 50% of rallies. Hard cross every time gives the same picture. It doesn't get worse as the match goes on, at any memory speed tried (down to a quarter of today's), before or after stronger adapting (Eli's Dec 11 pick 5C).
- **Why (read in the source):** the opponents do adapt: the blocker calls her line more and more. But a line swing into a line block is stuffed only about one time in six (`BLK` multiplier 2.6 on a small base) and the digger is then standing cross, so most of the rest are kills (63%). Putting the digger on her line instead holds her to 46%, about the same value. Neither answer is strong, so repeating a hard swing costs nothing. Soft shots are different: a repeated cut is now punished (see `docs/key-rallies-systems.md`, Memory).
- **Options:** (A) keep it; (B) a blocker who takes away the shot that is hit stuffs or slows more of them, checked against real stuff rates in `docs/realism.md`; (C) the digger may leave her call's side for a hitter she has read as one-note. B and C move balance for everyone, so they belong to a weekly re-tune.

## World players have no lasting habits yet · December 10, 2026
**Author:** Claude (Key Rallies, scouting notes) · **Status:** built Dec 11 (Eli's choice 2B, lasting habits; see `docs/key-rallies-systems.md`) · **Version:** the scouting notes pull request
- **Read in the source:** an opponent team is made new for every match (`makeOpp` in `cmNextOppDraw`): the two names and looks come from the player world, but their skills, favourite shots and serve habits are drawn again each time. So a rival's hitter may love the cut shot in one match and the line in the next.
- **What it means today:** scouting notes (Eli's pick 2C) can only sharpen how clearly Lily reads a team she has met; they can't remember "she hits cut", because that isn't the same next time.
- **Option:** give each world player a small fixed style (favourite shots, serve habits) from her own seed, so a rival plays like herself every time and notes can hold real habits. It changes who Lily meets a little, so it would go in with a weekly re-tune.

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

## Close "out" balls land where real rules would call them in · December 7, 2026
**Author:** Claude · **Status:** waiting on Eli · **Version:** branch `claude/project-thread-08h7fw` (K7)
- **Read in the source (`src/14`, attack errors with `close`):** the spatial model puts a close out ball's center 4 to 20 cm outside the line (8.04 to 8.2 m, or 4.03 to 4.2 m). Under the FIVB rules the line is part of the court and a ball is in if any part touches it. A beach ball's radius is about 10.5 cm, so a center up to about 13 to 15 cm outside the middle of the line (lines are 5 to 8 cm wide) still touches it. Most of these balls would be called in on a real court.
- **What K7 does today:** the line-call panel draws the print clear of the line by the recorded distance, so it agrees with the engine's call. Results are unchanged.
- **Options:** A: leave it (the panel already agrees with the call). B: move close outs to 16 to 30 cm outside the line in the spatial model; the spatial numbers are looks only and change no results, but the `spatial` check's limits would need a look.

## Players always attack from their own side · December 5, 2026
**Author:** Claude · **Status:** for Eli's review · **Version:** `claude/key-rallies-k3-slice` (#18)
- **Found in the source and on the K3 screen:** in the hidden spatial rally (K1), a player's attack contact point depends only on which side she plays (`spHitPt`: player 0 on her left, player 1 on her right). After blocking on the far side of the net, she runs up to about 4 m along the net to hit. The K3 screen now draws that contact point, so it shows.
- **Real volleyball:** a blocker usually transitions off the net and attacks from about where she blocked, often near the middle. Defenders attack from their side. (From coaching knowledge, not measured; no source checked.)
- **Why it matters:** today it changes positions only (K1 is anchored, so results are identical). It will matter for K4 (the AI's choices) and Q1 (whether the spatial engine plays every rally).
- **Options:** A keep it until K4; B in K4, let the contact point follow where she is when the set goes up (blocker near where she blocked); C fix it now in K1. Claude's lean: B, with the K4 work.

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

  **December 13 follow-up (Codex, v107, [tested revision](https://github.com/pbcreed/Volleyball-Simulator/commit/c7a948f82ff607a7c5bc7b188858f6f827e1b88e)).** Reproduced in desktop Chromium with the newer day-by-day training and half-hour controls. In week 17, the 8-hour Serve plan forecast 82 → 78 energy. Advancing used 5 hours and brought Lily to 90. The three-week disposable runs also confirmed zero training XP for Recovery-only and Serve 14 → 15 for Serve-only. Recovery still showed the same +8 energy at 3 and 8 hours on desktop and phone.

  **December 16 follow-up (Codex, v107, [tested revision](https://github.com/pbcreed/volleyball-simulator/commit/b7e65c871fc4359e74450ccfc3ae35da15ab4f4f)).** Reproduced with the new **Week before an event → Light taper** setting. Set Hit to 8 h and open Train → Hours in week 17. The preview shows 8 / 8 h and energy 82 → 78. Train 1 week only uses 5 h and leaves Lily at 90 energy.

  **December 19 follow-up (Codex, Playtest 0.14.0, [tested revision](https://github.com/pbcreed/volleyball-simulator/commit/5dd4314dd8d3826db8db87c19fe39c8b8f8f4037)).** Reproduced in Chromium with a saved workout selected for the week before an event. Save a workout with 3 h of Recovery and zero other hours, and select it under **Week before an event**. Set the usual plan to 8 h of Set and zero Recovery. In week 17, **Train → Hours** shows 8 / 8 h, +35 Set XP and energy 82 → 78. **Train 1 week only** applies the saved Recovery workout: 0 training hours against the budget, zero training XP and 100 energy. The forecast should show the workout name and its effective hours, XP and energy.

### Feature suggestion

- **Mark the effective Recovery limit on the slider.** At 3 and 8 h, the row displayed the same rounded +8 energy. Recovery is outside the workload budget, and the source caps its benefit at 3 h, as the glossary already notes. Consider a visible 3 h marker with tooltip detail if the slider should still record larger amounts, or cap manual entry at 3 h if the field is only for effective recovery. The marker preserves the player's planned hours. The cap makes the control simpler. [Recovery calculation](https://github.com/pbcreed/Volleyball-Simulator/blob/a5ec7df6a6bf1c9f2dc699bdf6937233dea12bbc/game/index.html#L1848)

  **Verified December 16 (Codex, v107, same revision).** The Recovery control now caps input at 3 h. After selecting Rest and raising Recovery to 3 h, the plus button is disabled and the forecast shows +8 energy from Recovery.

  **December 23 follow-up (Codex, Playtest 0.14.0, [tested revision](https://github.com/pbcreed/volleyball-simulator/commit/791b8719ea4faa67e31c80e2bac347c13f76cbc3)).** On the older build at `7234f5a`, choose Rest and raise Recovery to 8 h in a disposable career. Open a copy of that career on the current build and go to **Train → Hours**. The row says 8 h while the control reports 3 of 3 h. Press the minus button once. The row drops to 3 h and the control stays at 3 h. Reproduced in Chromium at 1440 px and 390 px. Use the same effective value for the row and the half-hour controls when loading older plans, so the first minus press takes the displayed 3 h to 2.5 h.

  **December 27 follow-up (Codex, Playtest 0.14.0, [tested revision](https://github.com/pbcreed/volleyball-simulator/commit/38a55cf6cadbc8d680e422b7b602788790d4d11c)).** In Chromium, with all other hours at zero and Lily at 90 energy, both 0 h and 3 h of Recovery forecast 100 energy, while the Recovery row at 3 h still shows +8 energy. With otherwise identical disposable saves set to 40 energy, the forecasts were 60 and 68. After one week and the same story choice, the two saves were 7.5 energy apart. Consider showing how much of the Recovery bonus fits below the energy cap in the row or tooltip.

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

## Injury rest shows a training forecast · December 29, 2026

**Author:** Codex
**Status:** Observed in Chromium, proposed for review
**Build:** Playtest 0.14.0 ([tested revision](https://github.com/pbcreed/volleyball-simulator/commit/ec6d643d8f8166036ca6b8ceda041798d307e641))

In a disposable new Lily career, choose a partner and open **Train → Hours**. Allocate 8 h to Serve and 8 h to Hit, with zero Recovery and zero hours elsewhere. Advance a week. In this run Lily injured herself and started week 16 at 19 energy with three weeks out. Once she is injured, leave the plan in place and return to **Train → Hours**. The panel showed energy 19 → 0, 60% injury risk and +12 Serve XP while the action was **Rest 1 week**. Using it raised energy to 44, reduced the injury countdown to two weeks and awarded no training XP.

Show the rest week's energy and injury countdown while Lily is injured. Keep the saved training plan editable for her return, with its forecast labeled separately if shown.
