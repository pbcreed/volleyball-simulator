# Key Rallies: as-built history (archive)

Finished history moved out of `docs/key-rallies.md` so each task reads less. Nothing here changes a rule, number or decision. Live design and plan: `docs/key-rallies.md`.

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
