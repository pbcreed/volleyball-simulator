# Key Rallies

**Status:** the design is **approved** (Eli, 2026-12-05, worked out with ChatGPT). The plan in section 5 stands, with Eli's answers to Q1–Q8 (section 6, 2026-12-05). **Claude builds every step.** KM is done (#11, merged and published December 5). K0 is done, in three pull requests: **K0a** the match-stats harness and the baseline report (`tools/match-stats/`, `reports/match-stats/`, merged in #12), **K0b** safe per-match dice (the match context, stored seeds, screens off the match dice; merged in #14), **K0c** the realism sheet and gap report (`docs/realism.md`, merged in #15), with Eli's answers in its section 7. **K1** (the hidden spatial rally, built "anchored", which Eli kept: option C, see "K1 as built" in the archive), **K2** (decision points, perception, commitment; aiming as built, option A, see "K2 as built" in the archive), **K3** (the first playable slice, Simulator doubles; see "K3 as built" in the archive), **K3R** (the basic replay; see "K3R as built" in the archive) and **K4a** (volleyball IQ: reads and this match's memory, off by default; see "K4 plan" and "K4a as built" in the archive) are merged (#16, #17, #18, #21, #24, December 6). **K4c** (IQ in every doubles match, "They adjust" removed; #26), the "what we've seen" scouting note (#54) and the minimal re-tune (option A) followed on December 6. Next: K4b (deception, communication).
**Real volleyball is the ultimate reference** (Eli, 2026-12-05). Today's engine is a regression benchmark, not the truth: where it differs from real volleyball, the difference is documented and a correction is proposed to Eli instead of being copied.
**Replaces:** Key Moments (Simulator doubles, `codex/key-moments-polish`, merged as #12 before the move to this repository). Key Moments, with both Manual modes, was retired on December 7, before K8 (Eli's choices 1B, 2A, 3A, 4A; `docs/decisions.md`).
**Audit by:** Claude, December 5, 2026, against `main` at `1014a2f` (v107 plus stage looks, Train polish, highlights and mannequins).

Read this before you touch the match engine, coaching, the Simulator, playback or replays.

---

## 1. The approved design (Eli, 2026-12-05)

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

## 2. What exists today and what each part becomes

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

### Measured today (headless, seeded, 300 matches of two even adult women's teams, best of 3)
- **2.5 ms** to simulate a whole match. The engine is fast enough to sample thousands of matches for validation, and to let AI players test options.
- **86 rallies** per match, **4.8 contacts** per rally (serve included).
- 16% of rallies end on the serve; 77% end within one attack (six contacts or fewer); 20% have one or two extra exchanges; 3% run 13 contacts or more.
- About **5 set-point rallies** and **8 close, late-set rallies** (within 2 points, leader within 4 of the target) per match.

So a Key Rally will usually ask for a handful of decisions, and a match has only a few rallies that are obviously "big".

---

## 3. Technical risks, most serious first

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

## 4. Decisions this design replaces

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

## 5. Implementation plan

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

**Built so far:** the as-built notes (what each step delivered, the choices Eli made, playtest findings and measured numbers for K0 to K4b) are in [`docs/archive/key-rallies-built.md`](archive/key-rallies-built.md). Systems as they work today: `docs/handoff.md`.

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

## 6. Questions for Eli: answered 2026-12-05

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

The options as they were put to Eli, with Claude's leans, are in [`docs/archive/key-rallies-built.md`](archive/key-rallies-built.md) under "Questions Q1 to Q8 as put to Eli".
