# Suggestions archive

Entries from `docs/suggestions.md` that were built, decided or verified. Kept for history; assistants don't need to read this file.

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
