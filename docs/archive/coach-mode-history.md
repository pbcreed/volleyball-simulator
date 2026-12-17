# Coach Mode: history

Sections of [`../coach-mode.md`](../coach-mode.md) that record how Coach Mode was planned and first built, moved here on Dec 17 (Eli's health pick 2B). They keep their section numbers. Nothing here describes the game today unless `coach-mode.md` says so.

## 1. What Eli picked

| # | Topic | Decision |
|---|---|---|
| 1 | Who you coach | **A coaching career ladder** (1E): start with one junior pair, get hired upward (club, college program, national team) as your name grows. |
| 2 | Your week | All four: the **practice planner** (2A), **pairings and lineups** (2B), **program management** (2C: budget, travel, sponsors, staff) and **opponent scouting and match prep** (2D). |
| 3 | Your voice in a match | **Real-rule windows, plus draw up a rally** (3C): you change the plan only when a real coach may speak (time-outs and set breaks, side switches in college), and at your time-out you play the next rally as a Key Rally. |
| 4 | Matches you aren't watching | **Full engine for all, shown as live score boxes** (4C); you enlarge one court. |
| 5 | Finding players | **An open partner market** (5D): players choose partners and coaches, pairs split, and you can lose a pair or be let go. |
| 6 | Link to Lily | First **one living world, two seats** (6D). **Replaced by Eli on 2026-12-13: an entirely separate game mode with a fully separate world.** Lily is not in the coach's world and the two modes never touch. |
| 7 | What you chase | **Coach reputation and job offers** (7C) and **legacy** (7D: the players you developed, their titles, a hall of fame). |
| 8 | Whose game | **The world as it is** (8A). |
| 9 | Product | **In the base game at launch** (9A). |
| 10 | When | **First playable now** (10C): Stages 1 to 3 start right away. |

## 2. How the picks fit together

- **Its own mode, world and calendar.** Coach Mode is opened from the main menu. The coach's career (`C.co`) has its own player world and its own calendar; Lily's career (`C.cm`) is never read or written by it.
- **The ladder comes in rungs.** The first rung is one junior pair. Each later rung (club, college, national) is its own stage with its own rules, sources and go. Picks that need several pairs wait for the rung that has them: lineups (2B), program management (2C), live boxes for many courts (4C).
- **The first pair** comes from the market in its smallest form: you ask two players in one age group who have no coach, and they answer from your reputation and their fit (the partner system's "ask anyone" rule from the other side). The full open market (5D: splits, being let go) arrives with the pro rung.
- **A coach-only game** ("play a career or coach one", 9A) is how the mode works from the start (section 13); the old Stage 7 is done.
- **Draw up a rally** (3C) waits for the Key Rallies update. Until then the match voice is the real-rule windows alone.

## 6. Stages

One stage at a time, each its own pull request, done when its checks pass. Stages 1 to 3 have Eli's go.

| Stage | What the player gets | Done when |
|---|---|---|
| 1 | Nothing visible: the shared player rules accept any full player, and any world player can be made full and turned back. | Seeded Lily careers and the balance baseline are identical. Every old save loads. The engine check is untouched. A plain-Node check covers the new functions. |
| 2 | The coach seat's shell: opened from Lily's career, its own save field and dice, asking a first junior pair, a roster screen. No training or matches yet. | A career without a coach seat is byte-for-byte today's career. A career with one reloads the same on computer and phone. New fixture and check. No coach name clashes with an existing name. |
| 3 | A season you can play with one junior pair: the practice planner, energy and injuries, entering their age group's events, their matches through the engine, results in the world ranking. (Watching them, and the live box, moved to Stage 4: see section 10.) | The same seed and presses give the same season. A coach who only presses the clock gets results in line with what the world's formula expects for those two players, with the numbers reported. Clock speed and save size are measured and reported. Lily's own seeded careers are identical when no coach seat exists. |
| 4 | Watching the pair's matches (watch, live box or skip). Your voice in matches (3C): the plan changes only in the real windows; opponent scouting and match prep (2D). Draw up a rally joins after the Key Rallies update. | Sourced rule table by level. Leaving every choice to the computer gives the computer's match. A match closed and reopened is the same match. |
| 5 | Reputation, job offers and legacy (7C, 7D); the pair can leave and you can be let go (5D, first part). | Repeatable. A warning always comes before a pair leaves. Being let go always leads to a next job. |
| 6 | The club rung: several pairs, pairings (2B), budget and travel (2C), live boxes for every court (4C). | Speed and save size measured with six pairs. Chemistry works for any two full players with the same rules Lily and her partner use. |
| 7 | A coach-only game from the main menu (9A): the world and the calendar run without Lily. **Built 2026-12-13 (section 13).** | Lily's careers identical. A coach-only season repeats exactly. |
| 8+ | The college rung, then the national rung. Each gets its own options round first. **The college jobs were built 2026-12-15 on Eli's "build with assumed numbers" (section 16);** **the pro pair coach job was built the same day on the same decision (section 17).** | Set in that round. |

## 8. Stage 2 as built (2026-12-13)

- **The Coach tab** (`src/36b-coach-screen.js`) sits in Lily's career next to Team, on computer and phone. Without a seat it asks for a name. With a seat and no pair it lists an age group's free players to ask. With a pair it shows both players' cards (skills, with each ceiling in the tooltip) and former pairs.
- **Asking** (replaced on December 14 by recruiting by interest, section 14 Stage 3; `coAsk` is gone): Lily's own age group is left out, and so is everyone tied to her story (her partner, rivals, kept players). A player's chance of yes runs from 2 in 10 for the best of her age group to 9 in 10 for the lowest, plus 0.4 points per reputation point (`CO_ASK`; a game assumption, no source found). One answer per player per season. After a first yes, only players born the same year can join her, so the pair stays in one age group as it grows up; everyone can be asked again for that new question, and the last one left always says yes.
- **The pair** (`coPair`): both leave their old partners (who re-pair without dice), become full players on the seat's dice (`fpMake`), and are marked `co` and kept. The world never splits them by lot (`wdPair`).
- **The seat's dice** (`coDice`): each roll is seeded from the world's seed and the seat's own counter `c.coach.r`. Lily's career dice and the world's dice never move.
- **The week's hook** (`coWeek`, called from `cmWorldWeek`): a pair the world has parted (one stopped playing, or they reached different levels) ends: both are plain world players again and `hist` gets a line. Training joined it in Stage 3 (section 9); reputation waits for Stage 5.
- **Checked by** `tests/coach.js` (computer and phone).
