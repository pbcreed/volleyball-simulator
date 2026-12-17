# Rivals, friends and the partner as a person

**Status:** the design is **approved** (Eli, 2026-12-16, his picks from the options page https://claude.ai/artifact/DUHdFxv5kcS7mdvhZKt1pt: "Do it all"). It is built in the stages in section 3, one pull request per stage. **All six stages (0 to 5) are built** (rivals: `src/30f-rivals.js`, checked by `tests/rivals.js`; the friend on tour: `src/30g-friend.js`, checked by `tests/friend.js`; the partner's scenes and story: `src/30a-partner.js` and `src/31a-partner-story.js`, checked by `tests/partners.js`): read a rival with `rvView(c, r)`. As each stage lands, a section "as built" is added below, as in [`partners.md`](partners.md).
**For Lily only.** Coach Mode keeps its own rules ([`coach-mode.md`](coach-mode.md)); the two share the personality types (`src/18a`).

Read this before you change rival code, the feed's rival lines, the Team screen's Rivals panel, or the partner pieces listed here (scenes, her own story, named steps, personality). How partners work today: [`partners.md`](partners.md). How rivals work today: section 5.

## 1. What Eli picked

| # | Topic | Decision |
|---|---|---|
| 1 | How a rivalry starts | Both: one **lifelong rival**, a player Lily's own age who stays her rival whoever her partner is (1C), and **earned rivals**, teams that become rivals through repeated, close or late-round meetings or by knocking her out more than once (1B). No more assigned rivals. (1D) |
| 2 | What a rival match is worth | **Heat.** Each rivalry has a heat level that rises with close matches and late rounds and cools with time. Hotter means more at stake outside the score (reputation, fans, sponsor money, Trust) and more pressure on **both** teams' Mental. The hidden lift rivals get against Lily goes. (2D) |
| 3 | Rivals who remember | Their lines come from the history (last score, round, streaks), and after a meeting a rival works on what Lily exposed and leans on what worked. (3D) |
| 4 | Between meetings | A rival pair is no longer frozen. It can split and re-form like any pair, and the rivalry follows the people. (4C) Rival watch (4B) was not picked: only the news a split needs is added. |
| 5 | Former partners | How a partnership ended matters. A partner who left unhappy, or was dropped, becomes a rival with her own lines. A warm goodbye does not. Story only. (5B) |
| 6 | What a growing partnership unlocks | **Named steps** at set levels of Communication, Trust and Rhythm, and a **short scene** at each level. (6D) |
| 7 | Who the partner is | **One personality system**: Lily's partners and rivals use the eight types Coach Mode uses, Lily gets a type (chosen at the start), and a click or clash sets where chemistry starts and how fast it moves. Each partner also has **one story of her own** a season. (7D) |
| 8 | People beyond the partner | **A friend on tour**: a player on another team she trains with some weeks and trades scouting with, and still has to play. (8B) |
| 9 | Where it shows | A **page for each rival** (every meeting, what Lily has scouted, her season) and **big-match treatment**: an intro card before a rival match or a final. (9D) |
| 10 | Order | All of it, in the stages below. |

Already decided and unchanged (Eli, 2026-12-09): a partner leaves only at season end, with a warning. No mid-season splits, no poaching.

## 2. Rules for the build

- **One home for a rival.** Today a rival's names and looks are copied onto the career (`c.rivals[].a, b, la, lb`) and also live on her world players. Stage 0 makes the world player the one source for who she is. The career keeps only the relationship (record, last meeting, heat, how it started). Screens read a rival through one view function, as they read the partner through `ptView`.
- **Rival rules get their own source part** (`src/30f-rivals.js`) with a plain-Node check (`tests/rivals.js`). They are pure: own inputs, no screen code, and only the career's dice.
- **A rivalry belongs to people, not pairs.** From Stage 2 the record is kept per opposing player (by world id), so it survives a split on either side.
- **One rule for everyone where a match is touched.** Heat's pressure applies to both teams. A rival who adapts uses the lasting habits every world player already has ([`key-rallies-systems.md`](key-rallies-systems.md)). No rule works against Lily only.
- **Old saves always load.** Every new field has a default in `cleanC`/`migrate()`. Current rivals carry over with their record. Each stage that adds a save shape adds a fixture.
- **Realism first.** Every new number that touches a match or growth gets a sourced entry in [`realism.md`](realism.md) before it is built. Where no good source exists, the entry says so and the effect stays small. Starting sources: Kilduff 2014 (a rival in the race: about 4.9 s/km faster, both runners), Kilduff, Elfenbein and Staw 2010 (rivalry grows from similarity, repeated meetings and close results), To and others 2018 (rivalry raises risk-taking).
- **Balance.** A stage that moves match results or growth rewrites the stats baseline in its own pull request, says why, and reports the seeded career comparisons from [`handoff.md`](handoff.md) before and after. It merges in a weekly re-tune slot, never during one.
- **Text.** New lines and scenes are AI-written until Eli rewrites them; the weekly swap ([`human-text.md`](human-text.md)) picks them up. Lines are short, built from facts (score, round, streak), and never repeat twice in a row.
- **No extra questions.** Scenes and the partner's own story take the place of some weekly story questions, as her requests did. A career gets no more interruptions than today.
- **Tooltips, two layouts.** No permanent explanatory text; everything works on computer and phone.

## 3. Stages

Each stage is one pull request and is done when its checks pass. Stages 0 to 2 change no match rule. Stages 3 to 5 move results or growth. Eli chose on Dec 16 that Claude merges each stage once its checks pass and reports the before and after numbers.

| Stage | What the player gets | Moves match results or growth? | Done when |
|---|---|---|---|
| 0 | Nothing visible: the tidy-up in section 2 (one home, own source part, Node check) | No | The stats baseline is identical. A seeded career is identical. Every old save loads with the same rivals, names, looks and records. The new Node check passes. |
| 1 | **Rivals with a memory.** A record against every player she meets. Lines that come from the history (3B). A page for each rival (9B). An intro card before a rival match or a final (9C); (a Take rally flag at set and match points was planned; the button is gone since Dec 17). Rivals and the partner show their personality type (the display half of 7B). A hard split makes the former partner a rival with her own lines (5B). | No | Baseline and seeded career identical with the intro card on or skipped. A career closed and reopened keeps every record. No line shows twice in a row. A partner who was wished well never becomes a rival; one who left after "Talk it through" failed, or whom Lily replaced while she wanted to stay, does. |
| 2 | **The partner as a person.** A short scene at each chemistry level, written by personality type (6C). One story of her own a season (a slump, an injury scare, an offer from another player, a goal she cares about); Lily's answers move Trust and feed the leaving rule that already exists (7C). | No new match rule; Trust moves as it does for her requests | The number of questions in a seeded career is no higher than before. Every scene and thread has a fair choice. Seeded careers before and after are reported and stay within the spread between seeds. |
| 3 | **Who the rivals are.** The lifelong rival, a player born in Lily's year with a similar ceiling, named when the career starts (1C). Earned rivals from the record (1B). Rival pairs split and re-form; the rivalry follows the people; a news line when a rival changes partner (4C). Assigned rivals stop. | No engine change; who she meets shifts | A rival is earned only from results (the rule is one function of the record, checked in Node). The lifelong rival is always in the world while Lily plays, at any level. Old saves keep their current rivals as earned ones. Seeded careers before and after are reported. |
| 4 | **Rival matches for the re-tune.** Heat replaces the hidden lift (2D): stakes outside the score scale with heat, and so does pressure on both teams' Mental. Rivals adapt between meetings through their lasting habits (3C). | Yes | Sourced entries in `realism.md`. A match with no rivalry plays exactly as today's baseline. One rival result cannot move reputation or sponsor money by more than a title does. Baseline rewritten and explained. Seeded careers before and after. |
| 5 | **Partner and friend for the re-tune.** Named steps (6B), made by cutting today's smooth chemistry effect into steps, not by adding on top. Click and clash drive chemistry and the five moods retire, with Lily's type chosen on the start screen (7B). The friend on tour (8B): shared training weeks and traded scouting. | Yes, chemistry and growth | Sourced entries in `realism.md`. A settled neutral pair plays as today's baseline teams. Older saves carry their mood over to a type once and get Lily's type by a one-time question. Solo training keeps its use. Seeded careers before and after. |

## 4. Open points, settled as each stage is built

- **Stage 1, the lines:** how many are needed so a ten-meeting rivalry doesn't repeat. Starting plan: lines are assembled from facts plus a short phrase by personality type, so the count stays small.
- **Stage 3, the lifelong rival at a different level:** when she and Lily are not at the same level, Home shows one line on where she stands (her ranking and last result). This is the only piece of rival watch built.
- **Stage 4, the pressure number:** no direct volleyball source is known. It starts small (at most the size of today's lift, shared by both teams) and the realism entry says so.
- **Stage 5, older careers:** settled as built (section 11): no question stops the game. A line in the inbox points to Team, where Lily's personality is chosen once; until then every match-up is neutral.

## 5. Rivals today (after Stage 4)

- **A rival is a person.** A rivalry is saved with one world player (`pa`) and a kind (`k`): `life` or `earn`. Her partner is whoever she plays with in the world now (`rvMate`). Read one with `rvView(c, r)`.
- **The lifelong rival** is named once, when the career starts (`rvLifeSet`): a player born in Lily's year whose ceiling is nearest Lily's. The world keeps her playing at every level while Lily plays.
- **Earned rivals** come from the record against a player (`rvEarned`, section 9), two at most at one time. One cools after two years without a meeting and can come back.
- **Met:** a rival's team is the opponent in 22% of rounds, 45% in semifinals, finals and duals, when she is a team at Lily's level (`cmWorldOpp`, `src/30b`; on the pro tour only when the draw brings them).
- **No lift.** A rival plays at the same rating as any other opponent in that event.
- **Heat** (0 to 100 on each rivalry) is what a rival match is worth: reputation and Trust won or lost, and more big-match pressure on both teams (`rvHeat`, `rvStakes`, `rvBigOf`; section 10).
- **Rivals adapt:** after each meeting a rival shifts a point toward what Lily exposed and a point toward what worked, zero-sum, against Lily only (`rvAdapt`; section 10).
- **Shown:** Team lists rivals with their kind, partner, head-to-head, type and history; Home says where a rival at another level is; a box before the match, news lines, and lines by type in the feed.
- **Not frozen:** a rival's pair splits and re-forms like any pair (`src/17`), with a line in the inbox when she has a new partner.
- **A career with no player world** (very old saves before their repair) still uses the old pair rules at the top of `src/30f`.

## 6. Stage 0 as built (2026-12-16)

- **One home.** A rival is two world players. Her name and look are read from them through `rvView(c, r)` (`a`, `b`, `la`, `lb`, plus the record); `rvViews(c)` is the current stage's list. Saved: `c.rivals[]` = `{ id, pa, pb, edge, w, l, last, stage, idn }`, with no names or looks.
- **Older saves** (`rvHomeFix` in `migrate()`): the copies `a, b, la, lb` are dropped once. If a rival was shown with a look her world player would not give, that look becomes the world player's kept look (`lk`), so she looks the same. A rival with no world players (a career that ended before the world) keeps her copies, and the view returns them.
- **Rules in one part:** `cmRivals`, `cmWorldRival`, `cmRivalOf`, `rvLift`, `rvResult`, `rvNow`, `rvById`. Renaming a rival (`cmRename`, `src/30b`) writes the world player only.
- **One visible difference:** a rival across the net now always wears her own look. Before, the two looks could be swapped when the world listed the pair in the other order.
- **Checked:** three seeded careers from 12 to 24 (first option everywhere) are identical to `main`, save for the dropped copies. Fixture `v141-lily-rivals-one-home.json`.

## 7. Stage 1 as built (2026-12-16)

Story only: nothing here touches a match or draws dice. Three seeded careers are identical to Stage 0 apart from the new fields and the new lines in the inbox. Checks: `rivals` (the rules) and `rival-story` (the screens). Fixture `v142-lily-rival-memory.json`.

- **Meetings and the run.** `r.ms` holds a rival's last 12 meetings with Lily, newest first (`{ y, ev, rd, res, sets }`), and `r.st` the run (+n Lily's wins in a row, -n her losses). `rvResult` is the one place a meeting is written; an older save starts from its last meeting (`rvMeets`, `rvRun`).
- **A record against everyone** (`c.vs`, by world player id): `[won, lost, close, late rounds, knocked her out, year]`, added after every match against a world team (`vsAdd`, read with `vsOf`). At most 400 players; the oldest go first. Stage 3 earns rivals from it. A close match went to three sets or was decided by two points (`rvClose`).
- **Lines from the history (3B).** A line is a fact plus a few words in the speaker's voice. The fact comes from the record: first meeting, the third (or later) meeting this season, a run of two or more, a semifinal or final last time, a close match last time, or the head-to-head. The voice is her personality type (`RV_SAY`, one set of three short phrases for each of the eight types in `src/18a`). Before a match: `rvPre` (read only). After: `rvPost`, which remembers the line (`r.ll`) so the next one differs; her partner speaks instead if it would repeat. The six fixed lines and `cmTrash` are gone.
- **A rival's history (9B).** On Team, each rival's row shows both players' personality types and opens "History and scouting": every saved meeting, what Lily has scouted of each player (her scouting notes: shots, block calls, serves), and the pair's last 12 months (events together, titles, best finish). It is a fold under her row, not a separate screen.
- **Match-day intro (9C).** The match-day card on Home shows a box before a rival match (head-to-head, last time, her line), before a match against a former partner after a hard split, and before a final (Lily's record against that team). Display only. **Not built:** the Take rally flag at set and match points (dropped: the button is gone since Dec 17). It touches the key rally controls, which are being reworked in another thread; it waits for that to settle.
- **Types shown (the display half of 7B).** The partner card and rivals show the personality type every world player already has (`rvPs`, the badge is Coach Mode's `coPsBadge`). Her mood (`CM_TRAITS`) still does what it did; Stage 5 replaces it.
- **Former partners (5B).** When a partnership ends, `rvExEnd` marks how: she left after Lily wished her well (`warm`), she left after "Talk it through" failed (`hard`), or Lily picked someone else while she was invested (`hard`: chemistry 60 or more after 20 or more matches, `RV_EX`). Anything else is left unmarked. Saved on the former partner (`c.exes[i].end`). A hard split gets a news line (not a stop for Continue: a stop changes the presses, and with them the day's dice), a row under Rivals on Team (the two newest), her own line before and after a match (`rvExPre`, `rvExPost`), and Lily's record against her since (`vw`, `vl`, `vlast`). She gets no lift and is met only when the draw brings her.

## 8. Stage 2 as built (2026-12-16)

No match rule changed. A scene or her own story is asked through the weekly story question (the same 13-in-100 week, `cmChoiceMaybe` in `src/31`), ahead of her requests and the ordinary questions, so a career gets no extra questions. Neither draws dice. The rules are in `src/30a` and the words in `src/31a-partner-story.js`. Checks: `partners` (the rules, the words, fair answers) and `partner-story` (the screens). Fixture `v143-lily-partner-story.json`.

- **Chemistry levels.** `PT_LV` is 30, 60 and 90. Stage 5 names the same three levels.
- **Scenes (6C).** When chemistry reaches the next level with this partner, the next story question is a scene (`ptSceneDue`): what she says is written for her personality type (`PT_SCENE`, 8 types by 3 levels: how she plays, something she doesn't tell people, what the team is to her). Lily has two answers, the same for every type at a level (`PT_SCENE_O`): more Trust, or a little less Trust with something for Lily (Mental XP or energy). Scenes come in order and at least 4 weeks apart. `c.partner.sc` counts the levels reached with this partner.
- **A scene is told once in a career.** `c.scn` lists the scenes Lily has had, by type and level. A new partner of a type she has already had that scene with reaches the level without a question (`ptSceneSeen`), so a player who changes partner every season does not read the same lines again.
- **Her own story (7C).** Once a year (`c.ownY`), after at least 4 weeks together and not while she is thinking of leaving, one story question is hers (`ptOwnDue`): a passing slump (only in a real one: under 40% wins after 6 or more matches since the last pick), a sore shoulder, an offer from another player, or a serving goal. Otherwise the kind is fixed by who she is and the year, and never the same kind two years running (`c.ownK`). Two fair answers each (`PT_OWN_T`). Four weeks after Lily answers, a line in the inbox tells how it ended, by her answer (`ptOwnEnds`, no question). The sore shoulder never becomes an injury and the offer never makes her leave by itself: those stay with the rules that exist.
- **What the answers do.** Trust, energy and a little XP, through the same effects a story question already has (`cmApplyFx`), shown on the buttons. Trust is one of the three chemistry parts, and chemistry is what the leaving rule reads (a reason to leave under 25, and the chance a talk keeps her). That is the only link to leaving.
- **Team.** The partner card shows the scenes reached (three dots) and this year's story, with tooltips.
- **Old saves.** A partnership already above a level gets its scenes one at a time, in order. Nothing is repaired on load.
- **Measured** (seeded careers, age 12 to 26, six seeds each way, before and after):

| Careers | Questions asked | Of those: scenes, her story | Wins | OVR at 26 |
|---|---|---|---|---|
| First option everywhere (a new partner every season) | 87.7 before, 88.2 after | 8.2 and 13.8 | 38.7% before, 35.0% after | 67.6 before, 66.8 after |
| Always "Stay together" (one partner all career) | 85.2 before, 85.0 after | 3.0 and 13.3 | 13.0% before, 14.6% after | 60.7 before, 60.9 after |

  The week a question comes is decided exactly as before; the small differences in the count come from careers taking different paths once a question differs. Wins between seeds range from 31% to 50% before the change, so both rows are inside the spread, one a little down and one a little up. Scenes and her story take the place of about 10 ordinary questions and 9 requests in a career.

## 9. Stage 3 as built (2026-12-16)

No engine rule changed. Who Lily's rivals are changed, and the hidden lift went with the assigned pairs (Eli's pick 2D says it goes; Stage 4 adds heat in its place). The rules are in `src/30f`, the world's part in `src/17`. Checks: `rivals` (the rules in Node), `rival-story` (the screens), `save-migrate` (old saves). Fixture `v144-lily-rival-people.json`.

- **Saved shape.** A rivalry is `{ id, pa, k, w, l, y0, pm }` plus Stage 1's memory (`ms`, `st`, `last`, `ll`) and `off` (the year it cooled). `pa` is the player, `k` is `life` or `earn`, `y0` the year it began, `pm` the partner she had when last looked at (only to notice a change). `pb`, `stage` and `edge` are gone.
- **The lifelong rival (1C).** `rvLifeSet`, no dice: among players born in Lily's year who are not her partner, the one whose potential is nearest Lily's average skill ceiling less `RV_LIFE.under` (8: a world player's potential is on a lower scale than Lily's ceilings). For a career already under way, the player nearest her rating now, at her level if possible. Nobody born that year: one year either side, then two. The world player is marked `lf`: she goes to college and on to the pro tour whatever her rating and does not retire while Lily plays (`wdSeason`). `rvRetire` lifts that when Lily retires.
- **Earned rivals (1B).** One function of the record against a player (`rvEarnScore`, from `c.vs`): meetings + 2 for each close one + 2 for each semifinal or final + 1 for each time she knocked Lily out + 2 for each win of the side that has fewer. At 3 meetings and a score of 10 (`RV_EARN`) she is a rival, checked after each match against a team with no rival in it (`rvEarnMaybe`). Of two partners who both qualify, the higher score. Two earned rivals at most. Lily's own partner and a former partner after a hard split (already under Rivals) are left out.
- **Cooling.** An earned rivalry with no meeting for more than 2 years, or whose player stops playing, is switched off with a line in the inbox (`rvWeek`). Its record is kept, and if she earns it again it comes back as the same rivalry.
- **Pairs split (4C).** The freeze is gone (`p.rv`). A rival enters Lily's events with whoever she plays with that week (`cmWorldEnter`). When she has a new partner, the inbox says so and who she left.
- **No lift.** `rvLift` is 0 for a person. It was 2 to 5 rating points, 2 more in semifinals and finals, against Lily only.
- **At another level.** Team says where she is and her last result; the Home rivals tile adds one line. This is the only rival watch built (section 4).
- **A rival can't be Lily's partner.** Rivals are left out of the partner cards and the ask list (`rvSkip`).
- **Old saves, once** (`rvPeopleFix`): each rival pair becomes an earned rivalry with its first player (its second if the first has stopped playing), with its record and history; pairs from an earlier stage, or with nobody still playing, are kept as cooled. The lifelong rival is named then (her record so far is read from `c.vs`).
- **Measured** (seeded careers, age 12 to 26, 24 seeds, Stage 2 build before and this build after; re-measured with Stage 4, because six seeds were too few):

| | Before (assigned pairs, with the lift) | After (people, no lift) |
|---|---|---|
| Wins | 35.5% | 40.5% |
| Wins against a rival | 28.5% | 52.0% |
| OVR at 26 | 66.4 | 67.0 |
| Titles | 4.4 | 7.7 |
| Matches | 300 | 313 |
| Matches played against a rival | 46 | 62 |
| Reputation at 26 | 43.5 | 43.1 |
| Money at 26 | $33,700 | $40,400 |

  The same 24 seeds each way: wins rose 5.0 points, with a margin of about 1.6, so this is a real change and not seed noise (single careers ran from 21% to 47% before and 23% to 53% after). It comes from the lift going (Lily won 28.5% of rival matches with it and wins about half without it) and from a rival being met about a third more often, because there are up to three at a time. (A rival's head-to-head also counts the meetings before she became one, so the records on Team add up to more.) Across the first six careers there were 6.0 rivalries a career before (two assigned at each of three stages) and 6.3 after (the lifelong rival and about five earned, two or fewer at a time), and the lifelong rival's record after 14 years ran from 6-19 to 17-5 (most of it before the pro tour, where they meet only when the draw brings them). The first write-up of this stage, from six seeds, said 35.0% to 38.1%. The weekly re-tune has these numbers to work from.

## 10. Stage 4 as built (2026-12-16)

The match engine did not change: heat uses the engine's own big-match pressure (`plan.big`), and a rival's shifts are applied to her sheet before the match. A match with no rivalry gets neither, so the balance baseline is untouched. Rules in `src/30f`; sources and what is assumed in [`realism.md`](realism.md) section 6j. Checks: `rivals` (the rules in Node) and `rival-story` (the screens, and a played career). Fixture `v145-lily-rival-heat.json`.

- **Heat (2D).** `r.h` on a rivalry with a person, 0 to 100, with the week it was last set (`r.ha`). Read with `rvHeat(c, r)`, which cools it by 0.5 a week since then; reading never writes. A new earned rivalry starts at 30; the lifelong rival's never falls below 15. A meeting adds 6, plus 7 if it was close, 7 for a semifinal or final and 4 if the loss put Lily out (`rvHeatAdd`, called once after each rival match). Numbers: `RV_HEAT`.
- **Stakes outside the score** (`rvStakes`): at heat 100 a win is worth reputation +3 and Trust +2 with her partner, a loss costs reputation 1.5 and Trust 1, scaled down with heat. Sponsor and NIL money follow reputation by their own rule. Decided from the heat before the match. A substitute partner gets no Trust change.
- **Pressure on both teams** (`rvBigOf`): heat adds up to 0.5 to the match's big-match value, which the engine caps at 1 (an elimination final is already near it). The engine turns that into a small rise for strong heads and a small drop for shaky ones, on both sides of the net.
- **Rivals adapt (3C).** After a meeting, her own stat line is read (`rvAdaptRead`): what Lily exposed is her worst of serve-receive errors, attack errors and serve errors, if any is over its bar (12%, 20%, 20%); what worked is the best of her aces, kills less errors, blocks and digs, if it reached its bar (2 aces, 6, 2 blocks, 6 digs). She gains one rating point on each, and each is paid for by a point off a skill the match called on least (`rvAdapt`). The shifts are kept on the rivalry (`r.ad`), always add up to zero and never pass 3 on a skill. They apply to her alone, in matches against Lily only (`rvAdaptApply`), whoever her partner is. `r.af` holds what she last worked on and leaned on, for the line on her page and the match-day box.
- **Shown.** Team: a heat bar on each rival, with what a win and a loss would be worth in its tooltip. The match-day box before a rival: the heat and what she has changed since the last meeting. Her History and scouting page: the same line. The inbox line after the match says what the heat was worth.
- **Old saves.** A rivalry saved before this has no heat: it reads as the start value (the floor for the lifelong rival) until the next meeting sets it. Nothing is repaired on load.
- **Measured** (seeded careers, age 12 to 26, 24 seeds, Stage 3 build before and this build after):

| | Before (no heat) | After |
|---|---|---|
| Wins | 40.5% | 41.4% |
| Wins against a rival | 51.6% | 50.8% |
| OVR at 26 | 67.0 | 67.3 |
| Titles | 7.7 | 8.4 |
| Reputation at 26 | 43.1 | 47.5 |
| Money at 26 | $40,400 | $41,100 |
| Matches against a rival | 62 | 64 |

  Heat before a rival match: 44 in the middle, 13 at the low end (one match in ten) and 87 at the high end. About 6 rivals in a career adapt. The difference in wins is 0.9 points with a margin of about 1.6 either way, so nothing in the results moved beyond chance. Reputation at 26 measured 4.4 points higher with a margin of about 2.1, so it probably rose, by an amount these careers don't pin down; the rule itself predicts about 2 (a win is worth twice a loss, Lily wins half, and the weekly fade takes most of it back). Stage 5's runs did not confirm the rise (section 11).
- **Six careers are too few.** The first six seeds alone showed wins up 7 points. Careers differ from seed to seed by 7 to 8 points of wins, so a balance claim needs about 24. Switching each piece off in turn on six seeds said the same (nothing separable), and 600 matches each way between even teams showed what pressure really does: nothing when the two teams' Mental is equal, about 3 points of wins at heat 100 to the team whose Mental is 15 higher.

## 11. Stage 5 as built (2026-12-16)

### The partner half

Lily's personality, click and clash, and named steps. Rules in `src/30a` (the section "Round 2, Stage 5"); the types and the match-up chart are `src/18a`, shared with Coach Mode. Checks: `partners` (the rules in Node), `partner-story` (the screens), `personality`. Fixture `v146-lily-personality-steps.json`.

- **Lily's personality (7B).** `c.pty`, one of the eight type keys. Chosen on the start screen (Personality, none chosen for her) or once on Team; it cannot be changed (`ptLilyPsSet`). While it is not chosen, her match-up with everyone is neutral. An older career gets one line in the inbox pointing to Team. Nothing stops the game to ask.
- **Her partner's type** is who she is in the world (`psOf`), the same as Team has shown since Stage 1. A draft card with no world player yet shows a type from her name, and the pick puts it on the world player she becomes (`p.pk`, read by `psOf`), so the card, Team and Coach Mode agree. Read it with `ptPsK(c)`; an offer's with `ptPsOf(c, o)`.
- **Click and clash** (`ptFit`): the match-up of the two types by the ring (`psFit`). It does two things, with the numbers Coach Mode's pairs use (`PS_FIT`):
  - where a new partnership's chemistry starts (`ptStartChem`): Communication 25, Trust 30, Rhythm 20 for a click; 12 each for neutral; 6, 0 and 8 for a clash. Before this every partnership started at 0.
  - how fast it moves (`ptChemP`): a click gains 30% faster and loses 30% slower; a clash the other way.

  A stand-in is always neutral. A button or line that names a Trust change shows what this pair will really get (`ptChemShown`).
- **The five moods are retired.** Nothing in a career reads `c.partner.trait` any more: no mood is passed to the match engine (Steady, Critic, Hype, Fiery and Nervous each moved morale or pressure a little), and the Critic's +8% training XP is gone. An older save keeps the field, unread; new partnerships don't write it. Between-point chatter in a watched match is picked by her type (`PT_SAY`), display only. The engine's own mood rules (`src/13`) are untouched and no longer reached from a career.
- **Named steps (6B).** Each part of chemistry has three steps, at 30, 60 and 90 (`PT_LV`, the levels her scenes already use): Communication "Calls heard", "Seam sorted", "One voice"; Trust "Shake it off", "Got your back", "Unshakable"; Rhythm "In tempo", "Second nature", "No look". The match effect of a part is what the smooth rule gave at the step's value (`PT_STEP.v`: 0, 33, 67, 100), so the steps cut the old effect and add nothing: a part under 30 gives what 0 gave, and one at 90 or more gives what 100 gave. This is in the one formula (`ptFxOf`), so a coached pair in Coach Mode counts by the same steps.

| Step | Communication | Trust | Rhythm |
|---|---|---|---|
| 1 (30) | calls as at 33, Pass +1 | Mental +1 | Set +1 |
| 2 (60) | calls as at 67, Pass +1 | Mental +2 | Set +2 |
| 3 (90) | calls as at 100, Pass +2 | Mental +4 | Set +3 |

- **Told once.** The first time a pair reaches a step, one line in the inbox says its name and what it is worth (`ptStepUp`, `c.partner.sn`). A step lost and reached again is not told again. An older save starts from the steps it stands on, with no news (`ptStepFix`, once on load).
- **Shown.** Team: three named steps under each part, lit as the pair stands, each with what it is worth in its tooltip; Lily's personality (the eight to choose from, then her badge and "They click", "Neutral" or "They clash" with her partner). Draft and ask cards: the player's type and the match-up, in place of the mood line. The start screen: Personality.

### The friend on tour (8B)

Rules in `src/30g-friend.js`, pure and without dice; checks: `friend` (the rules in Node) and `rival-story` (the screens, and a played career). The same fixture holds a friendship.

- **Saved:** `c.fr = { id, y0, tw, sc, w, l, ap, off, why }`: her world player, the year it began, weeks trained together, scouting notes passed on, Lily's record against her since, the last year they shared a level, and the year and reason it ended. `c.frx` counts earlier friends. Who she is lives on her world player; screens read her through `frView(c)`.
- **How it starts** (`frMaybe`, after each match): from the record, never by lot. A player Lily has met at least twice (`FR.meet`), playing at her level, whose personality does not clash with hers; a click comes before a neutral match-up. Never her partner, a rival or a former partner after a hard split. One friend at a time, and a friend is never earned as a rival (`rvEarnMaybe` skips her), so the two lists stay apart.
- **Weeks together** (`frOn`): every third training week (`FR.every`), while both play at the same level and Lily is fit. In that week:
  - one skill Lily would have trained alone counts as trained with someone (`frShareX`): the together-skill with the most hours that she is not already training with her partner goes from x0.85 to x1.1, the partner rule's own numbers (`PT_SH`). No hours are added, and nothing stacks: if every together-skill is already with her partner, the friend adds nothing. Serve, Mental and the body stay solo. The Train preview and the day's gains use the same numbers.
  - she passes on one scouting note about the rival player Lily knows least (`frScout`), up to the notes' own cap. Notes sharpen reads in a key rally and change no result.
- **Across the net** she is an opponent like any other: no lift, no heat. The record since the friendship began is kept (`frMeet`), with a line in the inbox, and the match-day box says who is across the net, with a line in her type's voice.
- **How it ends** (`frWeek`): she stops playing; she becomes Lily's partner (the friendship gives way without a line); or after two years at different levels (`FR.apart`). In youth a friend a year older moves up a division a year early: they stay friends with no weeks together until Lily follows.
- **Shown.** Team: a Friend on tour panel (who she is and plays with, her type and the match-up, the next week together or why there is none, weeks together, notes from her, the record). The inbox: the friendship starting, each week together, each match against her, and its end.

### Measured

Seeded careers, age 12 to 26, the same 24 seeds each way; before is Stage 4's build.

| | Stage 4 (before) | Partner half, no personality | Partner half, Lily a General | Whole stage, no personality | Whole stage, Lily a Glue player |
|---|---|---|---|---|---|
| Wins | 41.4% | 41.6% | 40.4% | 41.2% | 43.3% |
| Wins against a rival | 50.8% | 51.0% | 50.1% | 52.6% | 51.3% |
| OVR at 26 | 67.3 | 67.4 | 66.8 | 67.1 | 67.4 |
| Titles | 8.4 | 8.2 | 7.6 | 8.1 | 9.1 |
| Reputation at 26 | 47.5 | 43.0 | 44.9 | 44.3 | 46.5 |
| Money at 26 | $41,100 | $43,700 | $38,200 | $41,700 | $49,000 |
| Chemistry, average at each birthday | not measured | 40 | 39 | 40 | 46 |
| Steps reached of 9, average at each birthday | none | 2.4 | 2.5 | 2.4 | 3.1 |
| Seasons that click / are neutral / clash (of 336) | none | 0 / 336 / 0 | 93 / 120 / 123 | 0 / 336 / 0 | 94 / 242 / 0 |

"Partner half" is the build before the friend was added. The careers take the first card in each partner draft whatever the match-up, so a player who chooses by match-up would click more often than these did.

- **Nothing moved beyond chance.** Against Stage 4, the difference in wins is +0.2, -1.1, -0.3 and +1.8 points across the four runs, each with a margin of about 2 either way; OVR differs by at most 0.5 with a margin of about 0.5; titles by under 1 with a margin of about 1.3; money with a margin of about $8,000.
- **The choice of personality** points the way the rule says (a Glue player never clashes and came out 1.8 points of wins above Stage 4; a General clashed in 123 of 336 seasons and came out 1.1 below), but the gap between the two is about the size of its own margin, so these careers don't show how much the choice is worth.
- **The friend:** every career had one in every year from 13 on, 2.3 to 2.6 friends in a career. By 26 they had trained together in about 149 weeks (about 11 a year) and she had passed on about 147 scouting notes. Lily's record against her friends: 133 wins, 123 losses.
- **Reputation** at 26 came out 1 to 4 points under Stage 4 in all four runs, each with a margin of about 2. Nothing in this stage touches reputation. Across the six 24-career runs of Stages 3 to 5 it stood at 43.1, 47.5, 43.0, 44.9, 44.3 and 46.5, which is what careers that differ only by chance look like, so Stage 4's 47.5 was most likely a high draw and the rise reported there is not confirmed.
- **Why changing a rule reshuffles a career.** After any change to a rule the same seed plays a different career within a few weeks, so two builds compare as two sets of 24 careers, not as 24 matched pairs. That is why the margins above are about 2 points of wins and no smaller.
- No page errors in any of the 96 careers.

