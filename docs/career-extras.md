# Career extras (ideas from Hoop Land)

**Drills (stage 5) were removed on Dec 15, 2026 (Eli).** **Status: approved** (Eli, 2026-12-11, answers in section 3); Eli said go on all five stages the same day. **Stage 1 is built** (difficulty settings: see `docs/handoff.md`, "Challenge settings"). **Stage 2 is built** (coed 4s and skills contests: `docs/handoff.md`, "Coed 4s and skills contests"). **Stage 3 is built** (richer offers: `docs/handoff.md`, "Richer school offers"). **Stage 4 is built** (reputation and the feed: `docs/handoff.md`, "Reputation and the feed"). **Stage 5 is built** (playable drills: `docs/handoff.md`, "Playable drills"). All five stages are built. Eli's picks come from the options page https://claude.ai/artifact/VL4NSfr8cX1jR8eW5zsGv8 (Dec 11, 2026). Hoop Land, a pixel basketball sim, is a reference for ideas only: nothing copies its look or content.

Read this before you build any of these extras. How the systems they touch work today: `docs/world.md` (schools, events, tour), `docs/career-clock.md` (days, energy, injuries), `docs/partners.md` and `docs/handoff.md`.

## 1. What Eli picked

| Pick | What it is | What exists today |
|---|---|---|
| **1B** Richer school offers | Offers at 17 that differ in more than the school's tier. | Offer letters already exist (`cmOffers`, src/30; the screen in src/32). At 17, week 44, she gets up to three offers (Elite, Strong, Solid, by OVR plus a bonus for her ranking) and a "Turn pro" offer at OVR 58+. The school sets training speed (`tb`), the schedule (`base`) and a NIL signing bonus ($300 to $1,500). |
| **4B** Difficulty settings | A few settings chosen when a career starts. | None. Injury risk, opponent level and training speed are fixed. |
| **7C** A feed that affects play | Fans, rivals and the partner react to results; a reputation number drives sponsor money. | An inbox (`cmNews`, src/34) with senders by topic (Recruiter, Agent). Money: prize money as a pro, NIL in college (+$40 per college win). No reputation. |
| **8B** Skills contests | Small contest events in the calendar. | Only tournaments and college duals. King of the Beach exists as a tournament format (`kotb`). |
| **8C** Playable drills | Short practice mini-games in Train. | Train is hours per skill; the scene shows the drill with the most hours. |
| **New** Casual coed 4s | Optional, casual coed fours tournaments. | The match engine plays Coed 4's (men's net, mixed teams) in the Simulator (`makeOpp` in src/23, `FMT` in src/30). Lily's career is doubles only. |

**Skipped:** 2 (editable worlds), 5 (quick-play), 6 (live control), 9 (pricing, stays roadmap R5).
**Later, its own options round:** a coach or manager mode as a separate mode (Eli: "a good separate mode").

## 2. Rules for the build

- **Defaults change nothing.** With every setting at its default and no optional event entered, a seeded career is identical to `main` and the stats baseline doesn't move.
- **No manual bonus, except drills.** How well the player does at a contest never makes Lily better; her ratings decide her results, as in Key Rallies (decided Dec 5). Drills are the one exception (Q5, Eli 2026-12-11): a well-played drill raises that session's gains, with a cap so one session can't outweigh real hours.
- **Realism.** Every new number that touches growth, money, injuries or results gets a sourced line in `docs/realism.md` first. Where there is no source, the line says so and the effect stays small.
- **Old saves load.** New fields get defaults in `cleanC`/`migrate()`, and each new save shape gets a fixture.
- **Balance** moves wait for the weekly re-tune: a stage that moves careers reports the seeded comparisons from `docs/handoff.md` before and after.
- **Own source part** for new rules where it keeps parts small (for example contests and coed events), with a plain-Node check like `tests/world.js`.
- **Tooltips, two layouts,** no permanent explanatory text.

## 3. Questions for Eli

**Eli's answers (2026-12-11).**
- **Q1:** all four: a scholarship share, a coach's style, a teammate who comes with the school, and a visit scene before she commits.
- **Q2:** a. Settings are chosen on the career start screen and fixed for that career.
- **Q3:** a, b and c. Reputation drives sponsor and NIL money, wildcards and partner interest.
- **Q4:** four contests: **serving, hitting, blocking and defense**.
- **Q5:** **bigger bonuses**: playing a drill well raises that session's gains. This is a deliberate exception to the "no manual bonus" rule, for drills only (see section 2).
- **Q6:** **all ages, real-life coed 4s rules; youth play coed 4s in her own age group** (boys and girls her age, at the youth net heights). Skill gains are the same as a doubles match. Coed 4s gives a bigger boost to Mental and to energy than doubles, because casual, fun volleyball should refresh her.

The options as first asked, kept for the record:

**Q1. What makes school offers richer (1B)?** Pick any.
- **a. Scholarship share.** Each offer pays a share of a scholarship (real: beach is an "equivalency" sport, budgets are split into partial awards, and D1 programs that opt in can now fund up to 19 players [1]). For: a real trade-off, money against program level. Against: college money matters only in the NIL shop today.
- **b. Coach style.** Each school's coach favors some skills (for example defense or serving), which train a little faster there. For: a choice that shapes who she becomes. Against: moves growth, needs the re-tune.
- **c. A teammate who comes with the school.** The offer names who her first college partner would be (a real world player at that school). For: ties into the partner system. Against: overlaps "ask anyone" in college.
- **d. A visit.** A short scene with choices before she commits (talk with the coach and a player). For: story. Against: more writing; touches the events rework Eli wants as its own round.

**Q2. When can difficulty settings change (4B)?**
- **a. Only at the start.** For: results mean the same all career. Against: a player stuck with a bad choice must start over.
- **b. Any time in Options.** For: flexible. Against: easy to turn down mid-career, which can hollow out the challenge.
- **c. Any time, but a career that ever left "Real" shows a small mark on its Hall of Fame.** For: flexible and honest. Against: one more thing to show.

Settings proposed: **Injuries** (Off, Fewer, Real), **Opponents** (Easier, Real, Harder), **Training speed** (Slower, Real, Faster). "Real" is today's game.

**Q3. What does reputation drive (7C)?** Pick any.
- **a. Sponsor money** as a pro (weekly) and bigger NIL deals in college. For: real (pro beach income leans on sponsors). Against: money balance changes.
- **b. Invitations:** a wildcard into an event she missed by ranking. For: real (organizers hand out wildcards). Against: changes tour entry, needs care with the world draw.
- **c. Partner interest:** better players say yes more often to "ask anyone". For: ties systems together. Against: moves partner balance.

Reputation would be a number shown on the Career page with a tooltip, built from results, ranking, wins over higher-ranked teams and streaks, slowly fading.

**Q4. What contests (8B)?** Pick any. Honest note: the pro tour doesn't hold skills contests; junior clubs and camps do.
- **a. Serving accuracy** (targets on the court).
- **b. Passing accuracy** (serve receive to a target).
- **c. A camp weekend** at youth level: a few contests, a small XP reward, no ranking points.
Results come from her ratings and the match dice; the player watches or makes the same kind of choices as in Key Rallies.

**Q5. Does playing a drill well change anything (8C)?**
- **a. Nothing.** The drill shows what her hours look like; gains are the same as today. For: fair and realistic. Against: less reason to play it.
- **b. Energy or mood only.** A fun session gives a little energy back. For: a small reason to play. Against: still a small manual edge.
- **c. Choose the drill's focus.** The player picks which part of a skill the hours work on (for example short or deep serves). For: a real coaching choice. Against: new detail to balance.

**Q6. How do casual coed 4s work?**
- **When:** a) open weekends from 18, b) open weekends from 16 (real: coed 4s is mostly an adult rec format; juniors rarely play it).
- **Teammates:** generated locals each time (two men, one woman), not world players. Their level is near hers.
- **What she gets:** a) fun only: mood and a little energy, b) a little XP for passing and defense, c) both. No ranking points in any option.
- **Cost:** a weekend of energy and the usual injury chance.

## 4. Stages

One pull request per stage, each on Eli's go. Rough sizes: small = a day of work, medium = a few days.

| Stage | What the player gets | Moves careers? | Size | Done when |
|---|---|---|---|---|
| 1 | Difficulty settings (4B), chosen on the career start screen (Q2 a). | Only when a setting isn't Real | Small | With all settings on Real the seeded career and the stats baseline are identical to `main`. Each setting moves its one thing in the expected direction in a seeded comparison. Old saves load as Real. |
| 2 | Casual coed 4s at every age, on real coed rules, youth in her own age group (Q6), and serving, hitting, blocking and defense contests (8B, Q4). | Only for a career that enters them | Medium | A career that never enters them is identical to `main`. Coed 4s gives the same skill gains as a doubles match and more Mental and energy. Rules and net heights are sourced in `docs/realism.md`. They never clash with a tournament week or the career clock's stops. Computer and phone. |
| 3 | Richer school offers (1B): scholarship share, coach style, a teammate from the school, a visit scene (Q1 a+b+c+d). | Yes: growth and money in college | Small to medium | Old saves with a commitment keep it. Seeded careers before and after: OVR at 22 and college win rate reported. |
| 4 | Feed and reputation (7C) driving money, wildcards and partner interest (Q3 a+b+c). | Yes: money, tour entry, partners | Medium | Reputation is repeatable from the career dice. Wildcards keep the world draw pure (`docs/world.md`). Seeded careers before and after: money at 30, pro win rate, partner OVR. Feed posts are short and never repeat in a row. |
| 5 | Playable drills with bigger bonuses for playing well (8C, Q5). | Yes: growth for players who play drills | Medium | The bonus has a cap. A career that never plays a drill is identical to `main`. Seeded comparison: a perfect drill player against no drills, OVR at 22 and 30. Works on computer and phone. |

Stages 3 and 4 go into the weekly re-tune. Suggested model: Sonnet at medium for stages 1, 2 and 5, Opus at high for 3 and 4.

## Sources
[1] Better at Beach, "How many beach volleyball scholarships are there in 2026?" https://www.betteratbeach.com/blog/how-many-beach-volleyball-scholarships-are-there-in-2026-the-new-19-scholarship-rule
