# Volleyball Simulator suggestions

Codex and Claude can add proposed feedback here. Include the game version, what you observed or found in the source, and the suggested change or design question. Update the status when the project owner makes a decision. Use [handoff.md](handoff.md) for development history, current systems, and implementation notes.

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

## UI review and theme options · December 2, 2026

**Author:** Codex
**Status:** Proposed for Eli's review
**Version:** v107 ([reviewed commit](https://github.com/pbcreed/Volleyball-Simulator/commit/8c738bc))

I reviewed the standalone game in Chromium at 1440 × 1000 and 390 × 844. I opened the menu and Options, switched between Clean and Classic and between light and dark, then started a Simulator match and opened Stadium. I also reviewed the checked-in career dashboard and training captures. Those captures predate the phone career control fix. [Screenshot notes](screenshots/README.md)

### What I saw

- The main menu and Stadium have a clear identity. The large pixel sprites and court are the strongest visual anchors. Let each theme frame those assets, with room for the same scoreboard and match controls.
- The desktop career captures show why the current layout works: the court scene gives the week context, and the dashboard keeps Continue, navigation, and inbox in predictable places. Weekly Hours gives training stats a scannable table. Both are good screens for evaluating a theme beyond the menu.
- The Simulator has many similar-looking button groups. At phone width, the setup stacks through format, event, match length, opponents, roster and tactics. Differentiate selected settings, secondary controls, and Play match before adding decorative treatments.
- On the 390 px Stadium screen the first row of controls continues past the visible right edge. Test that strip with touch and keyboard when trying new type or button spacing.
- Options already offers two appearance choices. In the browser, Dark changed the panel palette and Classic brought back heavier borders and hard shadows. Reading the source confirmed that the brightness setting and Clean/Classic are stored separately from each other and from the career save. The label Theme currently means Auto, Dark or Light.

### Theme directions

| Direction | Palette and treatment | Where it fits | Trade-off |
| --- | --- | --- | --- |
| **Beach Club** | Cream `#FFF8EC`, sand `#EBD7AD`, navy `#172343`, ocean teal `#087F79`. Light dividers, compact sans-serif labels, tabs inspired by painted court lines. | Career default candidate. Closest to the current sand-and-navy feel, with a clearer visual hierarchy. | Lowest visual change. The court and panels can blend together if both use similar sand tones. |
| **Night Broadcast** | Midnight `#10182A`, slate `#1B2840`, ice `#EDF4FF`, amber `#FFC45B`. Condensed score headings, tabular numbers and a clearly framed live scoreboard. | Stadium and Simulator. Makes the score, current set, and active controls easy to scan. | Strong accent treatments can compete with team colors. A light counterpart would need separate design work. |
| **Coach's Clipboard** | Paper `#F7F4EB`, graphite `#242B30`, pine `#245E4B`, clay `#A94430`. Ruled tables, compact labels and clear alignment for ratings and workload. | Training, scouting and long career sessions. Most suited to reading and comparing dense stats. | The main menu and Stadium can feel plain if the pixel scenes and score treatment are too restrained. |
| **Boardwalk Arcade** | Deep plum `#211B38`, lavender `#E8DDF8`, mint `#71E0C0`, coral `#FF9679`. Squared panels, hard shadows and pixel type for short headings. | Optional throwback inspired by Classic. Strongest visual change for a player who wants a more arcade-like presentation. | Heavy borders use screen space and can crowd phone controls. The smaller labels and stats need readable body type. |

Start by comparing **Beach Club** and **Night Broadcast** on the same career week, training table, Simulator setup and Stadium rally. That gives Eli a familiar direction and a more distinct one. Clipboard and Arcade are alternatives if dense stats or pixel styling matter more. Use the same save and match state in every comparison so the layout and content can be judged side by side.

If the themes become player-selectable, put named presets in one place in Options. A single preset chooser with Current as the initial selection is the simpler starting point. A separate System/Light/Dark control would give players more flexibility and require testing every supported combination. Keep the current appearance preferences working. For either approach, check active and disabled states, keyboard focus, semantic colors, player and ball visibility, and the phone controls with offline font fallbacks.

**Open PRs checked:** #6 changes the shared game file, including Simulator and Stadium. #7 also updates this suggestions log. #8 is a standalone coaching prototype, and #9 is roadmap work. A later implementation should use the merged Stadium controls if #6 lands first.

### Visual comparisons

The current Clean / Light theme and all four concepts are shown using the same Training screen and paused Stadium rally. These are styling previews from v107.

- [Training comparison](theme-previews/training-comparison.jpg)
- [Stadium comparison](theme-previews/stadium-comparison.jpg)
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
