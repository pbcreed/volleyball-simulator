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
