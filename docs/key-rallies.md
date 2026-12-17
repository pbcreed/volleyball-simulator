# Key Rallies

**Status (rewritten December 15, 2026, Eli's choice 7B):** Key Rallies are built and live in Simulator doubles and in Lily's watched career matches. This page holds the rules as they stand today, on one page. How each part works, with its code and tuning knobs, is in [`key-rallies-systems.md`](key-rallies-systems.md). The original audit, risks, the K0 to K9 build plan, Eli's answers Q1 to Q8 and the as-built notes are history, in [`archive/key-rallies-built.md`](archive/key-rallies-built.md). Dated decisions are in [`decisions.md`](decisions.md).

Read this before you touch the match engine, the Simulator, playback or replays.

**Real volleyball is the reference** (Eli, 2026-12-05). The balance baseline is a regression benchmark, not the truth: where the engine differs from real volleyball, the gap is written down in [`realism.md`](realism.md) and a correction goes to Eli.

## What a key rally is

An optional, turn-based rally for the career character. The player sets **Rallies: Manual** on the match screen and plays every rally from the next one on: makes her decisions with unlimited time, watches the rally play step by step, then sees a full replay. After that the automatic match carries on. **Realistic simulation, stylized presentation.** Since December 15 it is a **mind game** (Eli, choice 2B): the player reads habits and tells and guesses what the other side will do; the screen shows no percentage for how a ball will end.

## The rules today

| # | Topic | Rule |
|---|---|---|
| 1 | Stepping in | Always the player's choice: **Rallies: Manual** plays every rally, **Auto** watches (Eli, Dec 17: the Take rally button, its 3 uses and the data bar are gone). No automatic offers. Options > Key rallies can turn it off. |
| 2 | Entry | Always before the serve, never halfway through a rally. |
| 3 | Control | Only the career character. Partners and opponents decide for themselves. |
| 4 | Movement | She stands anywhere her body can reach in the time she has. |
| 5 | Techniques | The actions on offer come from the abilities she has learned and how well she has mastered them. With her specialization on Manual, the one that fits the ball is in her menu too: pressed, it is three times as strong for that ball, three presses a match (Eli, Dec 16, 5A and 6B). |
| 6 | Pauses | One or two a rally by default: her serve, her attack, her defense. She picks her own receive spot and set, and when she sees the block move she answers by her own instinct (no backup shot to pick since December 16, choice 3C). Her call of the open shot for her partner and Hesitate are her own instinct too. Options > Key rallies has "every touch". |
| 7 | Information | What she sees depends on her attributes and is uncertain. Her read is honest: a shot shown at 30% comes about 30% of the time. Tells (the hitter's approach and shoulders) sharpen it by her Reading against the hitter's disguise. |
| 8 | What if | She can try an action and a guessed answer without advancing time. It never shows the real outcome and never touches the real dice. |
| 9 | Commitment | Moving and swinging take time to start, do and recover from, by one rule for everyone. A committed pick stands (Take back was removed Dec 16). |
| 10 | Aiming | Pick a technique, then aim inside the area it can reach. The aim counts: nearer a line is riskier, and defenders have to get to where the ball is aimed. |
| 11 | AI | Every player has her own volleyball IQ, habits, memory of this match and deception, and gets the same information and physical limits as the human. Since December 15 computer players act on a read half as often, and a hitter rarely changes her shot at the last moment after seeing the block (about 1 pro attack in 7, almost never in youth play). |
| 12 | Screen | On the computer, decisions are made right on the match view, and her options fan out beside her (Eli, December 16, choice 1A): on her own side of the net, away from the court she plays into, and above her on defense. Each attack and serve shows her own error chance (4A). The phone keeps the overhead court and its sheet (2B). Core first (December 15, 3B): Seam, Call it, the block guess and Full swing are behind **More**. On defense a ghost of her runs from her spot toward her read's likeliest shot and stops where she would really be when it arrives, with a green ring if she gets there in time and red if not (9A, drawing only). |
| 13 | Turn by turn | After each Commit the match view plays the rally up to her next decision and holds there, with a one-line result of her last pick and markers for where she chose and where the ball went. On defense the line also gives her side's chance to keep that shot up from where she stood, after the ball only (Eli, December 16, Stage 3: "You dug it, you had a 22% chance"). |
| 14 | No manual bonus | Taking a rally gives no built-in edge. Copying the computer's choices gives exactly the computer's match. Advantages come only from better decisions. (Eli kept it whole on December 15, see below.) |
| 15 | Learning | No recommendations and no grading. The result line states what she read next to what came, as a fact; a read that comes true on a ball she wins gets "Read it!". No tutorial yet (Eli, December 15, choice 6A). |
| 16 | Replay | A full replay after the rally (with Rallies on Manual, only after a big rally), with the Legend presentation. It plays the recording; it never simulates the rally again and never changes a result. |
| 17 | Replay storage | Immediate playback only. Key rallies are not archived. |
| 18 | Thinking time | Unlimited. No reflex inputs. |

The numbers are the ones the design has always used, so "rule 14" in other docs and in the code still means the same rule. Rewards: 1 XP a key rally whatever the result, spread over the skills she decided with, plus Reading XP for reads that come true.

## What must stay true

- Predictions never use or reveal the dice that decide the real outcome.
- Every player follows the same rules. Automatic play stays a fully viable way to play.
- Position on the court changes outcomes.
- Replays show what happened.
- Tooltips over permanent text (`[[key]]`, `GLOSS`), no blank space, both layouts.
- Old career saves load. A watched match closed mid key rally reopens as the same match.
- Balance moves go through the match-stats baseline and are compared with real volleyball in `realism.md`.

The checks that hold these are listed in `docs/testing.md` (`key-rally`, `key-rally-ui`, `key-rally-predict`, `key-rally-motion`, `career-key-rally`, `ai-iq`, `match-dice`, `spatial`).

## How it is built from here

Eli, December 15 (choices 4A and 5A): keep building in stages, one pull request each, and let the weekly re-tune catch realism drift. Big changes are still brainstormed first and built on his go (`AGENTS.md`).

## Open with Eli

- **Settled December 15: no surer read only when she takes a rally.** Eli wanted taking a rally to pay, chose to measure first, and found the gap enough. Points won in 100 key rallies, careful decisions against automatic: pro defender 46 against 39, pro attack 67 against 65, pro blocker 43 against 39; 16U defender 46 against 37, 16U attack level. Rule 14 stays whole.
- **Pro attacking against upsets.** Pro hitting is below real (efficiency .294 and .304 against .378 and .411), and every re-tune that lifted it made upsets about twice as common. Eli chose to ship as is and fix it in the weekly re-tune; the options are in [`suggestions.md`](suggestions.md), December 15.
- **A playtest.** Key Rallies were built faster than they were played. What is fun, what confuses and what takes too long needs Eli's hands on it.
