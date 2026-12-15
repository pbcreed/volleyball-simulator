# Key Rallies: as-built history (archive)

Finished history moved out of `docs/key-rallies.md` so each task reads less. Nothing here changes a rule, number or decision. The rules as they stand today: `docs/key-rallies.md`.

## K0 to K4c as built

**K0 in three pull requests (December 5).** K0a: the harness (`npm run stats`) and the committed baseline, read-only against the engine. K0b: the match context, stored seeds and cosmetic code off the match dice, proved by the harness (`--compare` must say "exact" for headless matches). K0c: the realism sheet with sources and the gap report, which is Eli's approval step.

**K1 as built (December 5): "anchored".** The plan above says geometry replaces `BLK`/`DIG`. K1 does something narrower, and Eli should know: the engine still rolls every touch with today's tables. Afterwards, the rally's events are laid out in metres and seconds (positions, running within the body's limits, ball flights with gravity, drag and wind). Positions change the odds only *relative to the AI's spot*. A receiver, digger or blocker standing where the AI would stand changes nothing. Standing elsewhere helps or hurts by how long she needs to reach the ball, or how well her hands cover the shot's path. With every player on AI, results are therefore identical to today (checked on all 50,400 harness matches). Details: `handoff.md`, "Spatial rally". The options from here:
- *A. Keep it anchored.* For: today's balance and careers can't drift, and it is fast (about 0.9 ms per match). Against: the AI's spots are assumed right, a better-than-AI position gains only a capped amount (+4 receive, +6 dig points), and the tables and the geometry live side by side.
- *B. Pure geometry, as the plan wrote it.* Block and dig odds come from where players are and how far they reach, for everyone. For: one model, and positions matter for AI players too. Against: today's rates move, so all 108 harness cells must be re-tuned to the benchmark (a large job with career-balance risk), and it is slower.
- *C. Anchored now, revisit with Q1 after K4* (whether the spatial engine plays every rally). For: K2 and K3 build on a stable base, and the choice is made with playtest evidence. Against: if B wins later, some K2–K3 tuning is redone.
- Claude's lean: **C**.
- **Eli's choice (December 5): C.** Anchored now; revisit after K4.

**K2 as built (December 5).** Her six decision points, perception and commitment work as the plan says (details: `key-rallies-systems.md`, "Key rally decisions"). Choices Claude made that Eli should see:
- *Aim inside a shot's area doesn't change the odds yet.* The ball lands where she aims, but making the spot count needs a rule for aiming close to the lines (more errors). Without one, aiming at the corners would be a free manual bonus. Options: A keep it as it is until K4 (Claude's lean); B add line-error risk and the same reach rule as positioning now; C let the AI aim too (K4, "partner and opponent intelligence").
  - **Eli's choice (December 5): A.** Keep it until K4.
- *Perception numbers* (how blurred a reading is by skill and disguise) are a first guess; the K3 playtest is the place to judge them.
- *The adjust decision* only comes up when she sees the block commit, with the same chance the AI hitter has, so it can be rare (46 times in 10 matches in the test).
- *Positions that change the odds:* receiving and defending (and the block's hands), as in K1. Serve target, set and shot choices change the odds through today's tables, exactly as the AI's choices do.

**K3 as built (December 5).** A watched Simulator doubles match (Automatic coaching) has a **Take rally** button (details: `key-rallies-systems.md`, "Key rally screen"). Choices Claude made that Eli should see:
- *Who she is in the Simulator:* Eli when he's on the team, otherwise the first player listed (the same player the live stats follow).
- *Taking a rally re-simulates the rest of the match* from that rally on new dice, the way a timeout or a game-plan change already does. The first rally of a match keeps the match's own dice (nothing has been played yet).
- *A decided key rally is held* until it has played: it can't be taken again, and no timeout or game-plan change can simulate over it (commitment).
- *Techniques must be picked* when there's more than one. Aim and spot are optional: no aim means the shot's usual landing; an unmoved marker means the system spot. A serve target needs both a receiver and a zone.
- *Hand back* lets her play the rest of that rally on her own, exactly as the AI would.
- *Previous positions* show where everyone was at her previous decision; the Trails button adds everyone's path and the ball's flights so far.
- *Known gaps for the playtest:*
  - The main match view stays on the moment before the serve while she plans (the recorded replay is K3R).
  - A timeout or "they adjust" message that belongs to the key rally shows after her decisions, not before.
  - Career matches don't have it yet (K8).
  - Key Moments still exists as a separate coaching mode.
- **Eli's playtest (December 5):** the pace is right, the reads help, the phone is fine. The overhead court was a little confusing: what the trails show, what the choices do, and why the white line showed something other than the block call (it was the ball's path so far). Changes:
  - a small key under the court, with each entry explained in its tooltip;
  - the ball's newest flight bright with an arrowhead, older ones faded;
  - the block's shadow for the call in play (or, when she attacks, her read of their block);
  - the hit's contact point, with a dashed line from the hitter;
  - tooltips on the technique buttons that say what each choice does.
- **Eli's second look (December 5):** the block's shaded area looked like a path running off the court. He asked for coverage instead. Changes:
  - the shaded area is gone; the block is the hands at the net (where her marker is when she blocks);
  - in defense, a dot where each of their shots lands, coloured Blocked, Covered, Partly covered or Open, from the rally's own tables and her spot; the bigger, the likelier as she reads the hitter;
  - in her attack, the same colours as a badge on each shot area, from her read of their block;
  - fixed on the way: her block or dig spot was judged from a perfect set's contact point, so on a tight set or an attack on two a moved blocker could cover line and angle at once.
- **Found in the playtest fix:** players always attack from their own side (`spHitPt`), so after blocking on the far side she runs up to about 4 m along the net to hit. In real beach volleyball a blocker usually attacks from about where she blocked. Positions only today (anchored), but it matters for K4 and for Q1. Logged in `docs/suggestions.md`.

**K3R as built (December 5).** Once her key rally is decided, the match view plays it from the recording (details: `key-rallies-systems.md`, "Key rally replay"). Choices Claude made that Eli should see:
- *It replaces the usual animation* of that rally rather than playing after it, so the rally is shown once, as it really happened in the spatial model.
- *A lead-in* walks everyone to their recorded spots at a jog before the toss (0.8 to 2.6 s), since the last rally left them elsewhere.
- *Normal speed at most*, even when the match plays at 2×, 4× or 8×. **Skip replay** ends it at once.
- *Key Moments' effects* on her own touches only: the "KEY RALLY" frame for the whole replay, and a burst, a small zoom and a short hit-stop on each touch. The camera follows the ball with a light zoom. Reduced motion turns off the zoom and the hit-stops.
- *Known gaps for the playtest:*
  - the poses come from the usual animation's timing, so a dig or a set can look early or late against the recorded flight;
  - nobody dives or lunges yet (the recording has no dives);
  - highlights still replay key rallies with the usual animation (that comes with K8).

**K4 plan (December 5): what "volleyball IQ" means here, and the choices for Eli.** The approved row above says what K4 is for. This is how Claude proposes to build it, with every option for the choices that matter.

*What the AI already does* (so K4 builds on it instead of starting over):
- **Blockers** choose a call from the hitter's favourite shot and style, the set and their own skill; good, calm blockers mix in fakes (`chooseCall`). Lost signals depend on Mental and chemistry (`CALLMISS`).
- **Servers** aim at the weaker passer most of the time (`TGF`, `weakest`).
- **Hitters** sometimes see the block and change the shot (`pAdj`: hitting skill and Vision). A good fake fools them.
- **Defenders** read the shot early when Reading beats the hitter (`digRead`).
- **Teams** adjust once a pattern is clear (`oppAdjust`, "They adjust: ..."), and the Eraser ability punishes the same swing twice.
- What's missing: no per-player IQ, no memory of what this opponent has done, positions never move on a read, and every player uses the same habits whatever their head for the game.

*The five parts, as Claude would build them:*
1. **IQ.** One number per player (`aiIQ`), from existing data only: Mental, Reading and, for youth matches, age. Level comes through the skills.
2. **Reads.** Every AI decision that depends on the other side reads it through the same perception as Lily (`krSigma`, `krBlur`): sharper with IQ, blurred by disguise. Smart players act on the read more often; the rest play their habits (today's rules).
   - blocker: the call that takes away what she reads the hitter will do;
   - server: the receiver she reads as weaker;
   - hitter: seeing the block (`pAdj` from IQ and Vision instead of hitting skill);
   - defender and receiver: shading their spot toward what they read, through the same hooks that make Lily's spot count (`spCoverAdj`, `spRecvAdj`).
3. **Adaptation.** A per-player memory for the match: each player's shots, serves, calls and options so far. Reads lean on it more as it grows, and faster for smart players. It lives in the match state, so a timeout replay resumes it exactly.
4. **Deception.** Disguise blurs the other side's read: Magician and blocker fakes today, plus a small amount from IQ (a smart hitter hides her shot a little). New fakes (hitter hesitation, setter's option fake) come in a second step.
5. **Communication.** Seam serves and lost block signals already depend on chemistry. A second step adds seam calls (who takes the ball between two players: both, neither or the right one) from chemistry and IQ.

*Choice 1: where IQ comes from.*
- **A. Mental, Reading and age** (existing data). For: no save change; Lily's IQ grows as she trains Mental and Defense; matches the approved row. Against: smart and skilled always go together; Mental and Reading already count elsewhere.
- **B. A new hidden IQ stat** that grows with matches played. For: a weak but clever player can exist; experience literally counts. Against: a save change, a new training lever and a new balance question.
- **C. A plus a fixed personal offset** (±8, from the player's identity). For: individuality without a save change. Against: Lily can't train it, and it's invisible.
- Claude's lean: **A** now (C can be added later without breaking anything).
- **Eli's choice (December 6): A.**

*Choice 2: what happens to the match numbers.* Smarter choices change results through today's tables (a call that matches the shot stuffs and digs more), with no new odds. They will move rates, and the row above says those moves go to Eli.
- **A. Calibrated to today:** tune how often players act on reads so that average players at each level keep today's numbers; the smart beat the average and the reckless lose to them. For: career balance holds. Against: still shifts some matchups; today's numbers aren't the truth either.
- **B. Real volleyball as the reference:** let the numbers move, then re-tune toward `realism.md`. For: the stated reference. Against: a balance change across the career, more work, and more to re-check.
- **C. Key Rallies only:** the smart AI plays only inside her key rallies. For: nothing else changes. Against: two AIs, and opponents behave differently when she steps in (the drift Q1 warns about).
- **D. A switch, off by default,** until Eli picks A, B or C from measured numbers. For: nothing changes before he decides, and he can try both in the Simulator. Against: one more setting for a while.
- Claude's lean: **D now** (an "Opponent AI: Classic / IQ (test)" choice in the Simulator, and `--iq` in the stats harness), **then A or B** from the numbers.
- **Eli's choice (December 6): B.** K4a stays D (the switch) until the re-tune is built and measured.

*Choice 3: what happens to "They adjust".*
- **A. Keep it:** the team-level adjustment and its message stay alongside the per-player memory. For: a clear signal to the player. Against: two systems doing related jobs.
- **B. Replace it:** the per-player memory does the adjusting, and the message reports what they changed. For: one system. Against: more work, and the coaching texts change.
- Claude's lean: **A** in this step, then decide with Choice 2.
- **Eli's choice (December 6): remove it** (neither A nor B): the team-level adjustment and its message go; the per-player memory is what adapts.

*Fairness, tested:* the AI never uses what it can't see (the shot isn't known before it's hit; a call can't depend on it), never moves toward a ball before the contact plus its reaction time, and reads through the same function as Lily. With the switch off, every result stays identical (harness "exact").

*Choice 4: how much smarts are worth.* As built, a smart team (Mental +25, Reading +15) gains about 1 point in 100 more from IQ than a dull one (Mental −25, Reading −15): within the noise of 10,000 rallies. Sharper settings (`IQ.tau` 0.012, `tauH` 0.025, or the ramp `lo` 40, `span` 40) make it about 1.7.
- **A. As built** (small edge). For: no big swing from one stat. Against: a clever player barely shows.
- **B. Sharper** (about twice the edge). For: smarts visibly pay. Against: Mental and Reading become stronger stats, so the career's training balance moves.
- Claude's lean: decide together with Choice 2, after a playtest of the Simulator setting.
- **Eli's choice (December 6): A.**

*Delivery:*
- **K4a (built):** IQ, reads, memory, the switch, the harness flag, the fairness checks, and the measured effect (below).
- **K4b:** deception (new fakes) and communication (seam calls).
- **K4c (next):** Eli's choices: IQ for every match, "They adjust" removed, and the re-tune toward `realism.md`, with before and after numbers. A balance change, so Eli merges it.

**K4a as built (December 5).** Choice 1 A and Choice 2 D (off by default; the Simulator's Decisions setting and `--iq` turn it on). Details: `key-rallies-systems.md`, "Volleyball IQ". Measured with it on (stats harness, 300 matches in each of 108 cells, against the committed baseline; with it off, all 50,400 matches are identical):
- *The whole grid:* 291 of 2,484 rates moved beyond the noise (about 7 would by chance).
- *Fewer stuff blocks,* the biggest change: in 50 of 108 cells, by 1.6 points on average. Women at 24: 6.9% of attacks → 4.9%; at 30: 5.4% → 3.8%; men at 24: 6.4% → 4.7%.
- *A few more hitting errors* (23 cells, +0.6 points; women at 24: 8.0% → 8.8%): hitters go for the open shot more often.
- *More transition kills* in 9 cells (+1.9 points; women at 24: 37.9% → 40.1%).
- *Kill % and side-out barely move:* each rises 0.7 to 1.7 points in 8 cells and stays put elsewhere.
- *Youth:* aces fall about 1 point at 12U (12.3% → 11.2%), because receivers shade toward where the server tends to aim; perfect passes rise 1 to 2 points.
- *Rallies get a little longer:* in 10 cells, about 1 point fewer end within 6 contacts.
- *Against real volleyball* (`realism.md`, gap 2): fewer stuffs, more pulls and slightly more kills all move toward the real pro game (real women block about 1.6 times less and kill 50–51%). Digs move slightly away from it: the longer rallies mean more digs, and real pros dig less than the engine.
- *Speed:* about 3 times slower to simulate (the grid took 561 s, against about 190 s with IQ off, side by side on the same machine), about 11 ms a match.
- *How play changes* (pro women, 40 matches each way): blockers pull off the net on 18% of attacks instead of 11% (real elite women: 42%, `realism.md`), and take angle less. Hitters swing hard cross-court on 15% of attacks instead of 30%, and play more cut shots and high line. Hitters see the block and change the shot on 36% of attacks instead of 27%.
- *Which part does what* (each switched off in turn, 40 pro matches each, so rough): the hitters' lean and seeing the block more often cut the stuffs; the blockers' calls on the read win some kills back, so the kill rate barely moves; memory barely moves the totals but changes who gets punished.
- *Memory:* when she hits line in every key rally, their blockers take line away on 71% of those shots, against 51% with memory off (`tests/ai-iq.js`). Without IQ, today's "They adjust" rule already raises it late in a match.
- *Fairness:* nobody starts a move within their reaction time after a serve or attack (4,784 checks); with the shot actually hit swapped, every block call and defender spot stays the same (239 of 239; a planted cheat changes 107 of them).
- *Known gaps:* deception and seam calls are K4b; partner traits and opponent identities still act only through today's rules; the AI's spots stay within a metre of the usual ones (the career character can go further; the AI is never given more room than her).

**K4c as built (December 6).** Eli's K4 choices, in #26. Volleyball IQ plays every doubles match (careers, the opponents' own matches, the Simulator), on the spatial model; the Simulator's Decisions setting keeps "Classic (old)" to compare, and the stats harness takes `--classic`. "They adjust" (the team-level adjustment, its feed message and the "Their adjustment" pause) is removed for every AI. Details: `key-rallies-systems.md`, "Volleyball IQ". Measured (stats harness, 300 matches in each of 108 cells, against the K4a-era baseline; the new baseline is committed):
- *Removing "They adjust" alone* (`--classic`): 27 of 2,484 rates moved beyond the noise (about 7 would by chance), mostly youth side-out and match wins; for example, women at 12, even teams, short matches: match wins 38.6% → 47.1%.
- *The whole of K4c:* 302 of 2,484 rates moved. Stuff blocks fell 1.2 to 1.5 points (blocked % in 55 cells); side-out for player 1's team rose about 2 points (24 cells); aces fell about 0.9 (20 cells); perfect passes rose about 1.5 (17 cells); attack errors rose about 0.5 (13 cells); rallies got slightly longer; the overall kill rate barely moved.
- *Pro examples:* women at 24: blocked 7.0% → 5.2%, stuffs per team per set 1.67 → 1.29, digs 9.5 → 10.1; women at 30: blocked 5.4% → 4.0%, attack errors 6.7% → 7.4%, digs 12.5 → 13.3; men at 24: blocked 6.4% → 5.1%.
- *Against real volleyball* (`realism.md`): fewer stuffs move toward the real game (women's stuffs were about 1.6 times too many, now about 1.3). Digs move further away (real pros dig less). Gap 2 (too few first-attack kills) is unchanged.
- *Seeded careers* (40 seeds, ages 12 to 30, before and after): no change beyond the noise. Overall at 22: 57.05 → 57.14 (±0.38); at 30: 67.00 → 67.05 (±0.28); win % from 12 to 30: 26.3 → 26.1 (±1.4); injuries a year 0.14 → 0.12; no career got stuck.
- *Speed:* headless matches 1.9 → 11.4 ms each (the harness grid 94 s → 574 s); a seeded career 11.8 → 14.8 s.
- *Next:* Eli's choices of December 6: a "what we've seen" scouting note at the player's timeouts and side switches (its own pull request), and a minimal re-tune that corrects only what volleyball IQ moved away from real volleyball (mainly digs), holding side-out; gap 2 stays its own decision.


**"What we've seen" as built (December 6, #54).** The player's scouting note at her own timeouts and side switches. Details: `key-rallies-systems.md`, "Volleyball IQ". No result changes.

**Minimal re-tune as built (December 6, option A).** Only what volleyball IQ moved away from real volleyball, holding side-out; gap 2 stays open.
- *What IQ moved away:* digs. Measured on the even, typical-level cells (300 matches each, classic → IQ): pro women at 24 9.8 → 10.1 digs a set, at 30 12.9 → 13.3, men at 24 10.7 → 10.8, at 30 13.0 → 13.5 (real pros: 6 to 8). The other IQ changes moved toward the real game (fewer stuffs, slightly more kills) or stayed in the real range (aces, attack errors).
- *The cause:* the defender's shading (`iqDefPrep`). With that part off (`--iq-off def`), digs fall back to about the classic level or a little below; nothing else IQ does adds digs.
- *The fix:* a defender acts on her read half as often (`IQ.def` 0.5). She still reads and shades, just less often. Lily's own spot in a key rally is unchanged.
- *Measured* (full grid, 108 cells, against the K4c baseline): 20 of 2,484 rates moved beyond the noise (about 7 would by chance). Pro women at 24: digs 10.1 → 9.6 a set, kill % 45.1 → 45.8, side-out 63.0 → 63.7; at 30: digs 13.3 → 13.0, kill % 41.0 → 41.8, side-out 61.6 → 62.0. Averaged over each age group, side-out moved −0.4 to +0.3 points (held, within the noise) and digs fell 0.1 to 0.4 a set at 16 and up; youth at 12 and 14 barely moved (their IQ is low).
- *Seeded careers* (24 seeds, 12 to 30, `main` → this change): overall at 22 57.45 → 57.05 (±0.4); at 30 67.33 → 66.95 (±0.3); win % from 12 to 30 27.8 → 26.5 (±1.5); no career got stuck. No change beyond the noise.

**K4b as built (December 7).** Smarter defense and deception, Eli's choices 1A to 7A, 8B and 9B (one pull request). Systems: `key-rallies-systems.md`, "Volleyball IQ". All of it is volleyball IQ only; classic plays exactly as before, and a key-rally player who copies the AI still gets the AI's match.
- *Her spot now matters* (adult women, 16 matches, `tests/key-rally.js`): defending far from the system's spot raises the opponents' kill rate 44.9% → 60.1% with volleyball IQ (it was about +1 point before). A blocker who leaves the net: kills 41.2% → 68.4% on her blocking turns (hitters see the open net).
- *Seam balls:* a missed call (both or neither) happens on about 0.5% of attacks in youth and 0.04% at the pro levels. Her call works: calling "mine" she took 15 of 15 called balls, "yours" her partner took 18 of 18.
- *Hesitation:* pro women hesitate on about 11% of attacks, with the same kill rate as other attacks off good sets (47.1% against 47.4%): a trade, not a free bonus. Youth almost never hesitate (lower IQ).
- *The setter's fake:* about 9% of pro sets; the blocker is caught late on about half; kills off a fake 45.9% (the set is a little worse).
- *Realism re-tune (8B), full grid against the minimal re-tune's baseline:* pro women at 24: kill 45.8% → 51.3%, efficiency .318 → .379, stuffs 1.30 → 1.07 a set, digs 9.6 → 7.9, first-attack side-out 45.2% → 49.3%, side-out 63.7% → 65.1%; at 30: kill 41.8% → 50.8%, efficiency .306 → .398, stuffs 1.08 → 0.82, digs 13.0 → 9.2, side-out 62.0% → 65.2%. Youth (12 to 16) within about a point. Level gaps unchanged (24, one level apart: wins 97 → 95% and 4 → 4%). Rallies a set unchanged (36).
- *Tried and left out:* a smaller first-attack bonus (7 → 4) brought pro side-out to about 63.5% but cut youth side-out by about 4 points (12U 55.0 → 51.4), against gap 4.
- *Seeded careers:* 16 seeds, 12 to 30, `main` → K4b: overall at 22 57.61 → 57.61 (±0.4); at 30 67.42 → 67.64 (±0.3); win % from 12 to 30 29.4 → 31.4 (±1.7); no career got stuck. No change beyond the noise.
- *Speed:* the harness grid 574 s → 578 s; no change.

## Questions Q1 to Q8 as put to Eli

The options as they were put to Eli are kept below for the record.

**Q1. Should the spatial engine end up playing every rally, or only Key Rallies?**
- *A. Only Key Rallies,* kept in parity with today's engine. For: today's balance stays and simulations stay fast. Against: two engines to keep in step for good, and any drift favours one way of playing.
- *B. Every rally,* once it passes parity. For: one set of rules, the same for automatic and tactical play, and any replay shows real positions. Against: every balance table must be re-measured, simulation is slower, and the regression risk is bigger.
- *C. Decide after K4,* using the parity and speed numbers. For: the decision rests on data. Against: the plan has a fork in the middle.
- Claude's lean: **C**, building K1 so that B stays possible.

**Q2. How good are Lily's own decisions when you don't step in?**
- *A. From her attributes,* with the same IQ model as everyone else. Young Lily decides worse than a careful player; pro Lily decides well. For: realistic and the same rules for all, and stepping in matters most early on. Against: early-career automatic play is a little weaker than a careful human, though by the same rules opponents follow.
- *B. Always strong.* For: automatic play never loses ground. Against: tactical play rarely beats it, so Key Rallies become flavour.
- *C. A setting.* For: flexible. Against: one more option, and balance has to hold for both settings.
- Claude's lean: **A**, checked in K9 to keep automatic play viable.

**Q3. Who builds which steps?**
- Under the unconfirmed Option A (roadmap section 1), the match belongs to ChatGPT/Codex, so Codex would build all of it. For: one owner of the engine. Against: a long serial job.
- *Claude builds all of it.* For: the same, with one owner. Against: it cuts across Codex's area and open work.
- *Split by step,* for example Codex on K1, K2, K4 and K5, and Claude on K0, K6 and K8. For: steps run in parallel and each plays to its strengths. Against: hand-offs, and both editing the same file.
- No lean: this is about how Eli wants to work.

**Q4. What happens to Key Moments (and Manual coaching) until K8?**
- *A. Leave everything as it is* until it's retired. For: no churn. Against: the live game keeps a manual bonus and suggestions the new design rules out.
- *B. Remove now the parts that contradict the approved design* (the manual bonus and the green suggestions), and keep the rest until K8. For: the game follows the new rules sooner, and the change is small. Against: it changes contact odds (a balance change, so Eli merges), for a mode that is going away anyway.
- *C. Remove Key Moments once K3 works.* For: the Simulator offers one system. Against: there's nothing in its place in the career until K8.
- Also: keep Manual (blocks) and Manual (custom) as test modes, or retire them with Key Moments?
- Claude's lean: **B**.

**Q5. Reloading during a match.** Today, a reload during a watched career match lets it be played again with new dice. With Key Rallies, that could undo a lost rally.
- *A. Keep as is.* For: simple, and the save format is untouched. Against: commitment can be dodged by reloading.
- *B. Save the match seed and the decisions made so far,* so a reload resumes exactly where it was. For: "committed decisions can't be undone" holds. Against: a save-format change (migration and a fixture) and more code.
- Claude's lean: **B**, delivered with K8.

**Q6. How often are Key Rallies offered, and where?**
- *A. Watched matches only,* a few offers per match (for example set and match points, close late scores, finals).
- *B. Also stop simulated career matches* for the biggest moments.
- *C. A setting:* Off / Big moments / Often.
- This ties in with match length chosen at career start (recorded in open PR #2): a match to 5 has about 9 rallies, a set to 21 about 40.
- Claude's lean: **C**, defaulting to Big moments, watched matches only at first.

**Q7. Which formats?** Doubles first, since Lily's career and Simulator coaching are doubles. Rec careers (2, 4 and 6) and indoor later, or never?
- Claude's lean: doubles only until K9, then decide.

**Q8. Highlights of Key Rallies.** A Key Rally is saved like any rally and replays in the normal playback, where positions are approximate, unlike the cinematic replay. The alternative is to store its full timeline in the highlight: bigger clips, and the claude.ai storage limit is 256 KiB per part (eras use about 100–125 KB today).
- Claude's lean: the normal playback for now, as design point 17 suggests.

## The original design page, as it stood on December 15, 2026

Moved here whole when `docs/key-rallies.md` was rewritten as one page of today's rules (Eli, December 15, choice 7B). "Today" and "Next" below mean December 5 to 7. Rules 6, 10, 12, 13 and 15 and the commit rule carry the change notes they had gathered by then.

**Status:** the design is **approved** (Eli, 2026-12-05, worked out with ChatGPT). The plan in section 5 stands, with Eli's answers to Q1–Q8 (section 6, 2026-12-05). **Claude builds every step.** KM is done (#11, merged and published December 5). K0 is done, in three pull requests: **K0a** the match-stats harness and the baseline report (`tools/match-stats/`, `reports/match-stats/`, merged in #12), **K0b** safe per-match dice (the match context, stored seeds, screens off the match dice; merged in #14), **K0c** the realism sheet and gap report (`docs/realism.md`, merged in #15), with Eli's answers in its section 7. **K1** (the hidden spatial rally, built "anchored", which Eli kept: option C, see "K1 as built" in the archive), **K2** (decision points, perception, commitment; aiming as built, option A, see "K2 as built" in the archive), **K3** (the first playable slice, Simulator doubles; see "K3 as built" in the archive), **K3R** (the basic replay; see "K3R as built" in the archive) and **K4a** (volleyball IQ: reads and this match's memory, off by default; see "K4 plan" and "K4a as built" in the archive) are merged (#16, #17, #18, #21, #24, December 6). **K4c** (IQ in every doubles match, "They adjust" removed; #26), the "what we've seen" scouting note (#54) and the minimal re-tune (option A) followed on December 6. Next: K4b (deception, communication).
**Real volleyball is the ultimate reference** (Eli, 2026-12-05). Today's engine is a regression benchmark, not the truth: where it differs from real volleyball, the difference is documented and a correction is proposed to Eli instead of being copied.
**Replaces:** Key Moments (Simulator doubles, `codex/key-moments-polish`, merged as #12 before the move to this repository). Key Moments, with both Manual modes, was retired on December 7, before K8 (Eli's choices 1B, 2A, 3A, 4A; `docs/decisions.md`).
**Audit by:** Claude, December 5, 2026, against `main` at `1014a2f` (v107 plus stage looks, Train polish, highlights and mannequins).

Read this before you touch the match engine, coaching, the Simulator, playback or replays.

---

### 1. The approved design (Eli, 2026-12-05)

**Vision.** Key Moments is replaced by a deep, turn-based tactical volleyball experience, inspired by *Your Only Move Is HUSTLE* and Pokémon. The player takes time to analyze decisions, predict opponents, position their character and pick techniques. When the rally is resolved, they watch an uninterrupted, cinematic anime-style replay of everything that happened. Then automatic match simulation resumes. **Realistic simulation, stylized presentation.**

| # | Topic | Decision |
|---|---|---|
| 1 | Intervention | Important competitive rallies and tactical opportunities are offered automatically. The player can also step in by hand. All intervention is optional. |
| 2 | Rally entry | Always before the serve. Never halfway through a rally. |
| 3 | Player control | Only the career character. Partners and opponents decide for themselves. |
| 4 | Movement | Free court positioning, limited by the character's physical abilities. |
| 5 | Techniques | Contextual actions, drawn from the abilities the character has learned and how well she has mastered them. |
| 6 | Turns | Event-based, not fixed time steps. The game pauses whenever a meaningful decision becomes available. (Changed Dec 10, choices 7 and 8B: by default she picks her own receive spot and set, and a moving block is answered by a backup picked with the attack, so a key rally has one or two pauses. Options > Key rallies has "every touch".) |
| 7 | Information | Depends on attributes and includes uncertainty. Better players see more reliable tactical opportunities. |
| 8 | Predictions | Interactive "what if" scenarios. The player can try intended actions and possible opponent responses without advancing time or revealing the actual outcome. |
| 9 | Commitment | Movement and techniques have preparation, execution and recovery windows. Changing direction or cancelling has realistic consequences. |
| 10 | Ball targeting | Pick a technique, then aim freely inside the area it can physically reach. Since Dec 11 (Eli, 4C) the aim counts: nearer a line is riskier, and the defenders have to get to where the ball is aimed. |
| 11 | AI | Each player has their own volleyball IQ, tendencies, experience, adaptation and deception. The AI gets the same information and physical limits as the human. |
| 12 | Perspective | On the computer, decisions are made right on the match view, in its own perspective. The phone keeps the overhead court for precise positioning. (Changed Dec 7, choice 1C; was: keep the match view and add an overhead court.) |
| 13 | Turn progression | After each Commit the match view plays the rally up to her next decision, then holds that moment (like *Your Only Move Is HUSTLE*). The analytical feedback is a one-line result of her last pick and markers for her pick next to where the ball went, plus previous positions and optional trails. The full replay plays when the rally ends (Dec 11, choice 11B: with Rallies on Manual, only after a big rally). (Changed Dec 7, choices 1C, 2A and 2B; was: jump straight to the next decision, all animation kept for the replay.) |
| 14 | Execution | No built-in bonus for manual control. Advantages come only from better decisions, positioning, preparation and execution. |
| 15 | Learning | The player discovers things for themselves. No coaching recommendations and no automatic grading of decisions. A tutorial comes later. (Dec 10, choice 4B: the result line states what she read next to what came, as a fact, and a read that comes true on a ball she wins herself gets a "Read it!" stamp in the replay.) |
| 16 | Replay | Cinematic anime-style presentation: dramatic cameras, impact frames, speed lines, expressive animation and sound. Presentation never changes simulated outcomes. |
| 17 | Replay storage | Immediate playback only. No permanent career highlight archive of Key Rallies for now. |
| 18 | Thinking time | Unlimited. No reflex inputs. |

**Architecture.** A major rework of the tactical screen and the match mechanics is explicitly allowed. Don't weaken the design to fit today's code. Keep and integrate the career systems:
- physical development and body measurements
- attributes and skill ratings
- learned abilities and mastery
- specializations
- fatigue and mental condition
- partner chemistry
- opponent tendencies
- environmental conditions
- career progression
- match statistics
- the existing character sprites and visual identity

Career and tactical play must reinforce each other. Automatic simulation must stay a fully viable way to play: the player must never feel forced to step in because the automatic simulator has an artificial disadvantage.

**Technical requirements.**
- Predictions never use or reveal the random numbers that decide the real outcome.
- Committed decisions can't be undone. (Changed Dec 11, choice 8D: one Commit a match can be taken back while the step it led to is still playing.)
- Replays play back what actually happened. They don't simulate the rally a second time.
- Physical positioning meaningfully changes outcomes.
- Every player follows the same underlying rules.
- Compact interfaces and Paradox-style tooltips (`[[key]]`, `GLOSS`). No unnecessary permanent text or blank space.
- Old career saves load.
- No replacement character art without Eli's approval. All repository and sprite rules apply (`AGENTS.md`).

**Development approach.** Audit first. Build and validate the tactical engine inside the standalone Simulator before it enters the career. Eli's suggested phases were spatial movement and ball physics, event-based decisions, partner and opponent intelligence, predictions, tactical interface, cinematic replay, career integration, then realism and regression. The order may change to fit the code (section 5 does). After every phase: old saves, page reloads, `npm test` and the career playtest.

---

### 2. What exists today and what each part becomes

"Today" means `main`. Line numbers are approximate and move as the file changes.

| Area | Today (existing) | For Key Rallies (proposed) | Verdict |
|---|---|---|---|
| Match flow | `matchDriver` (~3012): sets, caps, timeouts, side switches every 7 (5) points, technical timeout, set and match point (`spT`, `mpT`), pressure (`PRESS`), opponent adjustments (`oppAdjust`), morale (`moraleStep`), one record per rally with a full state snapshot. | Unchanged. A Key Rally plugs in at `beginPoint`, before the serve, and hands its result to `commitPoint`. | **Reuse** |
| Step-by-step play | `matchDriver.next(choice)` pauses at a decision and resumes. `coachedMatch` gives each match its own seeded random stream and keeps the match globals (`ENV`, `PRESS`, `BIGV`, `FATN`, `SPM`) apart from everything else. Used only by Simulator coaching. | The base for "decisions can't be undone" and "predictions don't touch the real dice". Career watched matches move onto it. | **Extend** |
| The rally | `rally()`, `attack()`, `joust()` (~3264–3880): a chain of dice rolls on ratings. There are **no positions and no clock**. Serve zone, pass quality (0–2, tight, short), set quality, shot direction (7), block call (5, with lost signals and fakes), dig read and coverage are all abstract categories. | A new spatial rally simulation: positions, movement, ball flight and timing, moving from event to event. | **Replace** (for Key Rallies first; see Q1) |
| Contact formulas | Inside the rally: `serveOdds`, pass quality, `handlingRisk`, `goodSetChance`, `hitStrength`, `blockChance`, `hitError`, the dig value, shank chase, pancakes, tools, net faults, the open-hand tip whistle. Every ability and specialization hooks in here. | Kept as the core of contact resolution. Their positional inputs come from the spatial state instead of from categories. | **Reuse** |
| Coverage tables | `BLK`, `DIG`, `cover()`, `DIRQ`: what the block takes away and what the defender covers, per call and shot. They stand in for positions. | Replaced by geometry: the block's shadow over the hitter's shot cone (blocker position, reach and jump), and the defender's time to the landing spot against the ball's flight time. | **Replace** |
| Ratings and modifiers | `eff()`: skill + body modifiers (`bodyMods`: reach and jump against the net, power, speed) − fatigue (`FATN` × `_fr`) + morale + team mood + pressure + big-match nerves. | Same values. Body traits also set movement speed, reaction, reach and jump height in space. | **Reuse and extend** |
| Body | `bd`: height, reach (1.33 × height), vertical, strength, speed, conditioning, weight, build; `bodyStats` (sand jump, power, effective speed); net heights by age (`netOf`). | Turned into physical limits in metres and seconds (sprint speed, acceleration, reaction, contact height). Needs a realism reference (section 5, K0). | **Extend** |
| Abilities and mastery | `ABIL`: 32 abilities, the base ones always known; mastery 0.6–1 (`abFull`, `abM`); usage counts build mastery (`abU`, `abLearn`). | The technique list for each situation. Mastery affects precision and error, as it does today. | **Reuse** |
| Specializations | `SPEC`: 11, tiers I–III (`spk`, `TIERM`), Manual ones fired for 8 rallies (`SPM`). | Each hook maps onto the spatial engine (for example Sand Hound to chase range, Pogo to a second-jump height, Magician to disguise against reading). | **Reuse, map each hook** |
| Opponents | Per player: serve repertoire (`sr`: types, weak serves, weak side) and attack repertoire (`atk`: style, favourite, priorities). Per team: 7 identities (`OPP_ID`), the game plan (`plan.opp`), mid-match adjustment (`oppAdjust`), block-call choice with fakes for savvy blockers (`chooseCall`), serve targeting (`TGF`). No per-player "volleyball IQ" and little deception beyond fakes and Magician. | Grows into per-player AI: IQ, tendencies, experience, adaptation, deception. | **Extend** |
| Partner chemistry | Fit and chemistry raise Mental, Set and Pass (`cmPlay`); chemistry cuts lost block signals (`CALLMISS`, `plan.chem`). | Same, plus communication on court (seam calls, who takes the ball). | **Reuse and extend** |
| Environment | Wind direction and strength, sun side, drizzle, heat, indoor gym (`newEnv`). Playback already bends the ball in wind (`windX`). | Wind and sun act on the ball flight and on reading it. | **Reuse** |
| Information | `digRead` reveals the incoming shot only when Reading beats Hit. Coach scouting starts after ten points (`blockRead`, `serveRead`). | A perception model for every player: what they can see, how reliably, and what the other side disguises. | **Extend** |
| Key Moments | `touchDecision` pauses at serve, set, attack, block or dig. Gates (`KEY_MIN`), **a manual bonus** (`KEY_SERVE_EDGE`, `KEY_BLOCK_EDGE`, `KEY_ATTACK_EDGE`), **green suggestions**, once per skill per player per match, entering mid-rally. | Replaced. The bonus breaks design point 14, the suggestions break 15, and entering mid-rally breaks 2. | **Replace** |
| Playback | `buildSegs` (~4974) turns events into animation and **invents** positions (`HOME`, `defend()`, approach cues, block-jump timing, dives) in a 320 × 160 pixel world, not metres. Its random placement draws from `rnd()`. | The renderer, sprites, sand, crowd and effects stay. A Key Rally is drawn from its real recorded positions. | **Extend** |
| Replays | `replayRally`, `hlPlay` (highlights, Coach's Corner) replay from saved events. | A Key Rally replays its recorded timeline once, straight after the rally. | **Extend** |
| Effects | Key Moments camera framing, impact frames (`drawKeyBeat`), hit-stop, slow lead-in, sound (`SND`). | The starting kit for the cinematic replay. | **Reuse** |
| Stats and XP | Box score per player (`st`), team line (`line`), XP from stats (`cmAfterMatch`). | The Key Rally emits the same event list and stat updates, so XP and statistics stay identical in kind. | **Reuse** |
| Highlights | Saves rally events plus match meta (`hlScan`, `hlClean`). | A Key Rally is recorded like any rally (see Q8). | **Reuse** |
| New | Nothing exists for the overhead court, predictions, commitment windows, aim areas, the event clock, or the cinematic camera. | Built from scratch. | **New** |
| Formats | 2, 4 and 6. Coaching exists only in Simulator doubles. Lily's career is always doubles. | Doubles first (Q7). | **Scope** |
| Saves | `eli-career` (`cleanC`); highlights in their own keys. | Only small additions (preferences, perhaps a match seed: Q5), each with a default and a fixture. | **Small change** |

#### Measured today (headless, seeded, 300 matches of two even adult women's teams, best of 3)
- **2.5 ms** to simulate a whole match. The engine is fast enough to sample thousands of matches for validation, and to let AI players test options.
- **86 rallies** per match, **4.8 contacts** per rally (serve included).
- 16% of rallies end on the serve; 77% end within one attack (six contacts or fewer); 20% have one or two extra exchanges; 3% run 13 contacts or more.
- About **5 set-point rallies** and **8 close, late-set rallies** (within 2 points, leader within 4 of the target) per match.

So a Key Rally will usually ask for a handful of decisions, and a match has only a few rallies that are obviously "big".

---

### 3. Technical risks, most serious first

1. **Two engines drifting apart.** Today's balance (win rates, specialization values, body effects, the career tables in `handoff.md`) comes from the abstract engine. If the spatial engine plays a different game, either automatic or tactical play becomes better by accident. *Mitigation:* a measurement harness first (K0), and a benchmark gate: with the career character on AI, the spatial engine must match today's rates in every profile cell, except where a documented, Eli-approved correction makes it closer to real volleyball. Real volleyball is the ultimate reference; today's engine is the regression benchmark.
2. **Advantage from knowledge, not skill.** There's no manual bonus, but a human has unlimited time and a prediction tool. If predictions show true odds, the human always finds the best play and automatic play falls behind. If Lily's AI plays perfectly, stepping in is pointless. *Mitigation:* predictions show only what Lily can perceive (design point 7), and repeating them can't reveal more (see K5). Lily's own AI decides from her attributes (Q2).
3. **Predictions leaking or disturbing the real dice.** The engine uses a global random function (`rnd`) and shared globals (`ENV`, `PRESS`, `BIGV`, `FATN`, `SPM`). It also changes player objects while it resolves a rally: morale (`mor`), stats (`st`), ability use (`_use`), Target Lock (`_lock`), Read & Erase memory (`_ld`). A careless "what if" would change the real match. *Mitigation:* the rally state becomes a copyable value, predictions run on a copy with their own random stream, and tests check that nothing changes.
4. **Watched career matches are simulated in advance.** `launchMatch` runs the whole match, then plays it back. Game-plan changes and timeouts re-simulate the rest from a saved rally state (`liveReplan`, `liveTimeout`). A Key Rally needs step-by-step play, as Simulator coaching already does. Offers must be chosen from the pre-serve state only, never from a rally that has already been simulated.
5. **Resuming doesn't rewind some hidden state.** A resume from a rally snapshot restores the score, box scores and morale. Target Lock (`_lock`), Read & Erase memory (`_ld`) and ability use counts (`_use`) live on the player objects and keep their values from the end of the match that was simulated first: a future that was then thrown away. Ability learning (`abLearn`) already ran when that first simulation ended. The effect is small today, but it matters once matches pause and resume around every Key Rally, so the rally state must hold all of it.
6. **A reload re-rolls a match.** An unfinished watched career match isn't saved; after a reload it can be played again with new dice (the code says so on purpose). With Key Rallies, a lost rally could be undone that way, which conflicts with "committed decisions can't be undone" (Q5).
7. **Event format.** Highlights, play-by-play text, stats, XP, replays and the tests all read the existing event list (`ev`: serve, pass, set, attack, dig, block, kill...). The spatial engine must keep producing it alongside its own timeline.
8. **Speed.** 2.5 ms per match today. A spatial engine with thinking AI could be 10 to 100 times slower. That is fine for one Key Rally, but matters if it ever plays every rally (careers are hundreds of matches; the nightly run plays two full careers). Set a budget in K1.
9. **Realism data.** Movement speed, reaction time, jump reach and ball speed by serve and attack type all need real numbers with sources, checked against real beach volleyball (the roadmap already notes elite women's spikes at about 70–90 km/h).
10. **Phones.** Two views, dragging a player and aiming on a 390 px screen is hard. The phone layout needs its own design.
11. **Art rules.** "Expressive animations" may need poses the atlas doesn't have. Under **Rules for the art**, new poses are edited from the closest atlas frame and wait for Eli's approval. Cameras, impact frames, speed lines and sound need no new bodies. Matches with Eli stay classic.
12. **One big file.** `game/index.html` is about 10,250 lines. The engine, AI, interface and replay may add several thousand more, in the same areas Codex works on (playback, coaching). Small pull requests and a clear owner per phase keep conflicts down.
13. **Tests tied to Key Moments.** `tests/block-coaching.js` (711 lines) checks Key Moments and manual coaching in detail. Those checks get replaced by Key Rallies tests in the same pull request that retires Key Moments, never skipped. Done December 7: the seeded-parity guarantee moved to `match-dice` (a key rally match with no rally taken replays the automatic match) and `key-rally` (copying the AI gives the AI's match), and `key-rally-ui` checks the coaching modes are gone.
14. **Too many or too few pauses.** "Pause at every meaningful decision" can become tedious, or can skip things the player wanted to control. The rule for what counts as meaningful needs playtesting (K3).

---

### 4. Decisions this design replaces

These applied to Key Moments until it was retired (December 7).

| Earlier decision | What changes |
|---|---|
| 2026-12-03: reward manually played Key Moments with a small contact advantage and distinct feedback | No manual bonus (point 14). Distinct feedback lives on in the replay (16). |
| 2026-12-02: use wheel text color to show the suggested choice | No coaching recommendations (15). |
| 2026-12-03: reserve Key Moments for strong opportunities, once per skill per player per match; highlight player-coached plays | Offers follow points 1 and 2: before the serve, for important rallies and opportunities, plus manual entry. |
| 2026-12-03: include hitting in Key Moments; great digs get a contact highlight | Every touch and movement of the career character is playable in a Key Rally. |
| 2026-12-02: keep serve receive automatic; untimed coaching with per-touch delegation | Untimed stays (18). Serve receive is no longer automatic: Lily positions herself and passes (3, 4). Per-touch delegation gives way to "control only the career character". |
| 2026-12-02: outline both receivers; setting picks a technique only; the first ten points are scouting; the dig reveal only when Reading beats Hit | Generalized by the perception model (7) and free aiming (10). Whether early points still count as scouting is to be revisited in K4. |
| 2026-12-02: start with block calls; the blocker's read uses Block skill and the current set | Folds into the perception model (7) and per-player AI (11). |

---

### 5. Implementation plan

The phases follow Eli's suggested list, reordered to fit the code. Claude builds every step (Q3). Each phase is one or more small pull requests. **Every phase that changes game code ends with:** `npm test` (all save fixtures, reload checks), `npm run play -- --until-age 16`, both layouts, and a note in `handoff.md`.

| Step | Goal | What gets built | Done when | Eli |
|---|---|---|---|---|
| **KM** Key Moments clean-up (Q4) | The live game stops breaking points 14 and 15 | Remove Key Moments' manual contact bonus (`KEY_SERVE_EDGE`, `KEY_BLOCK_EDGE`, `KEY_ATTACK_EDGE` and the reward branches) and the green suggestions in Key Moments and both Manual modes. Key Moments offers, feedback and replays stay until K8. `tests/block-coaching.js` is updated to check the bonus and suggestions are gone. | `npm test`; with a fixed seed, Key Moments results equal Automatic for the same choices. | Merges (it changes contact odds) |
| **K0** Groundwork | A yardstick, and safe dice | One "match context" object holds a match's random stream and the shared match globals (generalizing `coachedMatch`'s `withMatch`). Every match gets a stored seed. Cosmetic code (`sprC`, playback placement `rr`) stops drawing match dice. A stats harness plays thousands of seeded matches across a profile grid and writes per-phase rates. Profiles: ages 12, 14, 16, 19, 24 and 30; skill tiers; short, tall, slow and fast bodies; opponents 2 levels weaker to 2 stronger; wind, sun and drizzle. A realism sheet with sources: movement, reaction, jump reach, ball speeds, real side-out, kill, ace and error rates, by level. A gap report: where today's engine differs from that sheet, with a proposed correction for each. | With the same seed, headless matches give the same results as `main`. If a seeded career changes, it is only because screens stopped drawing match dice, and the report says so. The baseline report is committed. | Approves the realism numbers and which gap corrections to make |
| **K1** Spatial rally model (hidden) | Rallies with real space and time | Court in metres (16 × 8 m; nets by age). Each player has a position, speed, facing and a current action with preparation, execution and recovery windows. A 3D ball with gravity and wind. Movement limits from the body. An event-to-event clock (this is the skeleton of Eli's phase 2). Contact resolution reuses today's formulas with spatial inputs, and geometry replaces `BLK`/`DIG`. The output is a timeline plus today's event list and stat updates. A baseline AI copies today's choices (serve priorities, `chooseCall`, shot mix, game plan, identities) for all four players. Doubles in the Simulator only; nothing is visible. | **Benchmark:** with all four players on AI, every profile cell matches the K0 report within agreed tolerances, except the corrections Eli approved from the gap report. A speed budget is met. | — |
| **K2** Decisions, information, commitment (hidden) | Real decision points | A controller per player (AI or human; only the career character can be human). The game pauses only when that player gets a new option or new information: positioning before the serve, the serve, the read on the opponent's pass and set, her own contact window, an opponent committing. Techniques come from learned abilities and mastery, filtered by the situation. Aim areas come from technique, contact point and body. Changing or cancelling an action costs time and balance, by one rule for everyone. A perception model gives each player attribute-based noise, and the other side can disguise (`magician`, fakes, `vision`). Each player's perceived state is drawn once per decision point and then fixed. | A scripted "human" that makes exactly the AI's choices gets exactly the AI's results (no manual bonus). A committed choice can't be taken back. Parity still holds. | — |
| **K3** First playable slice | Feel the loop early | Simulator doubles only: "Take the next rally", a plain overhead court beside the current view, drag within the reachable area, a technique list, aim, Commit. Jump straight to the next decision, with previous positions shown. The normal playback runs at the end; no predictions yet. | It works on both layouts without page errors. | **Playtest:** go or no-go, plus feedback on pace and pauses |
| **K3R** Basic recorded replay | The whole loop, early | Right after K3: once the rally is resolved, its recorded timeline plays back once with the real positions, a simple following camera and today's Key Moments effects (framing, impact frames, hit-stop). It uses no new art, and it can be skipped. Full cinematic polish stays in K7. | Two replays of one timeline are identical frame by frame, and no result changes. | **Playtest:** the full planning → replay loop, before K4–K6 |
| **K4** Partner and opponent intelligence | AI worth outthinking | Per-player volleyball IQ from existing data: Mental, Reading, age and experience, level. Tendencies (`sr`, `atk`, `OPP_ID`, partner `trait`). Adaptation (`oppAdjust` and scouting memory, per player). Deception (fakes, disguised shots, hesitation). Communication (chemistry: seam calls, lost signals). The AI sees only what perception allows, under the same physical limits. Lily's own AI uses the same model (Q2). | Fairness tests: the AI never reacts before it could have seen. Parity is re-measured, and any shift in outcome rates goes to Eli. | Approves any rate shift |
| **K5** Predictions | Safe "what if" | Set a hypothetical action, and optionally an opponent response, then see likely paths and a spread of outcomes as Lily perceives them. Predictions start from her perceived state (fixed for this decision), never the true one. Opponents' responses come from her model of them (what she has seen and scouted), not their real plan or hidden ratings. Runs on a copy with its own random stream. | The real outcome, the match's random stream and every player object are byte-identical whether 0 or 1,000 predictions ran. Two true situations that look the same to Lily give the same predictions, so repeating predictions reveals nothing beyond her attributes. A weaker reader sees wider uncertainty. | — |
| **K6** Full tactical interface | Compact and readable | The overhead court and the current view together on a computer, switchable on a phone. Reachable area, aim area, previous positions, optional trails, a compact technique bar, `[[GLOSS]]` tooltips and keyboard support. No permanent explanatory text. | Playwright checks on computer and phone. | **Playtest** |
| **K7** Cinematic replay | The payoff | Builds on K3R. After the rally, the recorded timeline plays once: cameras, impact frames, speed lines, timing and sound, starting from today's Key Moments effects. It reads only the recording and uses its own cosmetic random stream. It can be skipped and honours reduced motion. | Replays of one timeline are identical frame by frame. No result changes. | **Playtest.** Approves any new pose (art rules) |
| **K8** Career and automatic integration | Key Rallies in Lily's career | Watched career matches move to the step-by-step driver. Offers come from the pre-serve state only: set or match point, close late score, comeback, rival, final, event stakes (`evStakes`), tactical openings. "Take the next rally" is always available. XP, stats, morale and highlights flow through the same events. (Key Moments and its tests were already retired on December 7.) A setting for offers: Off / Big moments (default) / Often (Q6). Eli's career picks of December 8 change the offers and add to this step (a budget of Take rally uses, openings, XP for playing, how the match is saved): see the decision log in `docs/decisions.md`. A watched match in progress is saved (match seed plus the decisions made so far), so a reload resumes it exactly (Q5). Key Rally highlights replay in the normal playback with some cinematic additions and no major art changes (Q8). New save fields get defaults, migration and a fixture. | `npm test`, all fixtures, a full `npm run play`, and the seeded career comparison. | **Playtest and merge** |
| **K9** Realism and balance | Fair to both ways of playing | Rates checked against the realism sheet first. Then automatic against tactical play, using scripted players (copy-the-AI, random, greedy) across ages, bodies, skills and opponents. The `handoff.md` career tables before and after. | Rates sit within the real-volleyball ranges for each level. Copy-the-AI equals automatic. Good decisions win modestly and poor ones lose. No case where automatic play is clearly worse because of the engine. | Approves the balance |

**Built so far:** the as-built notes (what each step delivered, the choices Eli made, playtest findings and measured numbers for K0 to K4b) are in this file. Systems as they work today: `docs/handoff.md`.

**Why this order differs from the suggested one**
- **The yardstick comes first (K0).** The biggest risk is the two ways of playing drifting apart, and every later step needs to measure that. Real volleyball is the reference; today's engine is the regression benchmark.
- **Physics and the event clock are one step (K1).** The spatial simulation has to move from event to event anyway; decision points (K2) are those events plus "ask the controller".
- **A playable slice early (K3).** Eli feels the loop before the expensive parts (AI, predictions, interface polish, replay) are built on it.
- **Intelligence before predictions.** A prediction has to model how opponents respond.
- **Interface after predictions.** The interface shows them.
- **A basic replay right after K3 (K3R).** Eli wants the full planning → replay loop before the big investment in K4–K6 (2026-12-05, from ChatGPT's review). It only needs the recorded timeline from K1. Full polish stays in K7.
- **Career last.** Built and checked in the Simulator first, as Eli asked.

**Rough size.** K0 small to medium; K1 and K2 large (the heart of the work); K3 medium; K3R small to medium; K4 large; K5 medium; K6 large; K7 medium to large; K8 medium; K9 medium, and ongoing.

---

### 6. Questions for Eli: answered 2026-12-05

| # | Eli's answer |
|---|---|
| Q1 | Decide after K4. K1 is built so that "every rally" stays possible. |
| Q2 | From her attributes, with the same IQ model as everyone. K9 checks that automatic play stays viable. |
| Q3 | Claude builds every step (Claude has more usage available). |
| Q4 | Remove the manual bonus and the suggestions now (step KM). |
| Q5 | Save the match, so a reload resumes exactly (delivered with K8). |
| Q6 | A setting, defaulting to Big moments. Changed on December 8: Off / Take rally only / Take rally and openings (see `docs/decisions.md`). |
| Q7 | Doubles first. |
| Q8 | Normal playback with some cinematic additions (cameras, impact frames and the like). No major art changes. |

The options as they were put to Eli, with Claude's leans, are in this file under "Questions Q1 to Q8 as put to Eli".
