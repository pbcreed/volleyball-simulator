# Volleyball Simulator suggestions

Codex and Claude can add proposed feedback here. Include the game version, what you observed or found in the source, and the suggested change or design question. Update the status when the project owner makes a decision. Use [handoff.md](handoff.md) for development history, current systems, and implementation notes.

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

## 16-bit characters: open questions · December 3, 2026

**Author:** Claude  
**Status:** Awaiting Eli's playtest and decisions  
**Version:** v107 plus the 16-bit test build

These come from building the test, from screenshots and from reading the source.

- **Two build settings.** Eli's wardrobe Build (`eliLook.body`, default Average) and his measured build (`eliBody.build`, Lean) are separate. The 16-bit body follows the wardrobe, so the wardrobe stays responsive, the same as Classic. Options: keep it; make the measurements win and hide the wardrobe Build row; or link the two so changing one changes the other.
- **Height row hidden.** With 16-bit on, the wardrobe's Tall / Average / Short row is hidden for Eli, Clover and anyone else with a real height. Lori and roster players without measurements still get it. The alternative is a small cosmetic offset on top of real height, which would be less realistic.
- **Referee and crowd** are still Classic. The referee could be redrawn with the same engine. The crowd is too small to benefit.
- **Side view hides part of the shirt.** The near arm covers the middle of the torso, so designs and numbers show fully only with the arms raised. One option: shift the near shoulder slightly back, a small break from the pack's anatomy.
- **Sprite gallery in the public game.** Options > Sprite gallery is a tool for checking art. For the public release it could stay (players who like to mod), move behind a hidden key, or be removed.
- **Default.** The test starts on 16-bit for every save, old ones included. After the playtest, decide whether 16-bit becomes the only style (and Classic is removed) or stays a choice.

## ChatGPT sprite pilot · December 3, 2026

**Author:** Claude  
**Status:** In progress. Nothing in the game has changed.  
**Files:** `art/chatgpt-pilot/`

Eli wants ChatGPT to draw the characters. The pilot tests a layered system: ChatGPT draws a body, tops, shorts and hair as separate pieces in template colors, and the game stacks and recolors them.

- **Clothes pilot, round 1 (observed):** all 7 pieces lined up with the body (0 pixels outside it, no off-palette colors). Recoloring skin, team, shorts and hair by code worked. Drawing quality fell short: holes and loose pixels in the ponytail, short hair leaving the forehead bald, small tops, doubled outlines inside the figure.
- **Pose mannequins, batch 1 (observed):** ground line, cell bounds and head size held in every frame. Passed on the third round (`poses-batch1-v3.png`). Editing an existing frame ("start from cell 2, pixel for pixel") worked far better than drawing from scratch.
- **Decided:** the set frames turn toward the camera (Eli). At match speed (70 ms and 210 ms) the turn barely shows. Cost: front-view versions of every top and hairstyle for those frames.
- **Open:** the clothes pieces were drawn on the first mannequin, but the poses use ChatGPT's slimmer redrawn idle. The clothes need redrawing on the new master body.
- **Decided:** two sizes (Eli). Match sprites stay 32 px tall for consistency; detailed head-and-shoulders portraits (64×64, up to 4 shades per material) go where players look closely: scoreboard faces (`faceCanvas`), the career avatar (`drawAvatar`), the wardrobe. Portraits are one view with no animation, so about 45 layered pieces cover the wardrobe.
- **Decided:** the re-mastered sheet (`poses-on-4png-master.png`) is the master. Bodies: classes, kid and adult, male and female. Scope: start very small and grow (Eli).
- **Proposed phase 1:** one body (the adult female master), 12 frames, 1 top, 1 shorts, 2 hairstyles, barefoot; kept out of the game until Eli is happy with the base bodies (Eli, 2026-12-03). Every other game pose maps to the nearest of the 12; every other wardrobe choice falls back to the nearest drawn piece (saved looks stay unchanged). Hair and headwear are drawn once per head view and placed by a head anchor marked on each frame.
- **Open:** how many of the 41 poses (56 frames) to keep. About 1,500–2,000 layered drawings at full wardrobe; fewer poses cut that sharply.
