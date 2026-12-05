# Roadmap

> **While you were away (December 5, overnight Key Rallies run by Claude):**
> - **Merged:** #15 (K0c realism sheet and gap report, docs only; the docs bot merged it once the save check passed) and #14 (K0b safe per-match dice; Claude merged it under the small-fix rule after the save check passed: no save, balance or screen change, an approved plan step). Every match now has its own seeded dice; screens and playback no longer draw match dice.
> - **Published** `main` at `6d36f3c` (#14) to the live claude.ai page. The live page matched `main` before the merge, so nothing was brought in or dropped.
> - **Waiting on Eli:**
>   - #16 (K1, the hidden spatial rally): a decision on "anchored".
>   - #17 (K2, her decisions, hidden): a decision on aiming.
>   - The K3 pull request (#18, the first playable slice): **a playtest**. A private preview is on claude.ai: https://claude.ai/artifact/947EyyF6yyiqv4inZpURHn
>   - The full report is in `reports/key-rallies/2026-12-05-overnight.md`.
>   - Claude stopped at K3, as asked.

> **December 5, tidied by Claude:** the docs bot's automatic conflict fix (when #12, Key Moments polish, merged) had again put the old Work in progress table and a copy of the Decision log back inside `AGENTS.md`. All five Codex branches in that table are already merged, so their rows were dropped. Three December 3 Key Moments decisions were only in that copy; they're now in `docs/decisions.md`. `AGENTS.md` holds rules only again.

> **December 4, decisions carried out by Claude:**
> - Eli asked Claude to publish highlights and Coach's Corner (#38) to the live claude.ai page **before** the pull request merges. Merged `main` (#37, Train polish) into `claude/highlights` first. The live page matched `main` (#37 included), so nothing was brought in or dropped. `npm test` passed on the merged file. Published. #38 still waits for Eli to merge on GitHub.
> - Eli asked Claude to fix and merge #32 (Clover's idle tank straps) and #34 (hitting arm in front of the ponytail; serve arm and face). Both clashed only in the generated sprite sheet: merged the layers (no pixel overlapped), rebuilt the sheet, and checked that each PR changed only its own frames. `npm test` passed locally. Published `main` at `cabff6f` (also includes #33, side-view setting poses). GitHub's save check can't run at the moment: Actions reports a billing or spending-limit problem on the account.
> - Eli merged #29 (mannequin placeholder characters, art experiments archived). Published `main` at `653c05b` to the live claude.ai page. The live page matched `main` before the merge (stage looks, #25), so nothing was brought in or dropped.
> - Nightly playtest Option A: the play script (`npm run play`) is now on `main` (#27), and `main` was merged into `claude/nightly-playtest`, so tonight's run tests the newest game.
> - Closed #10 (ChatGPT's theme proposals) and #14 (ChatGPT's character studies), as Eli asked. Both branches are kept.

> **December 4:** #37 (Train polish) merged by Claude on Eli's say-so without GitHub's save check, which can't run because of a GitHub billing block (every run in the repo is affected). `npm test` and `npm run play -- --until-age 16` passed locally. Published to the live page.

> **While you were away (December 3, 2026, nightly upkeep by Claude):**
> - **Published** `main` to the live claude.ai page twice: first at `37b9dd3` (#1–#6, #8, #11), then at `56ab8ff` after #12 merged (Key Moments polish plus the block-timing fix from #13). The live page was still the original v107 import with no changes of its own, so nothing was brought in or dropped. The save check passed first.
> - **Merged:** #7 (ChatGPT's follow-up playtest findings, docs only; the docs bot merged it once the save check passed). Eli merged #18 (rules: Option B merging, the art rule, `docs/decisions.md`) and #12 (Key Moments polish, with the block-timing fix).
> - **Tidied:** the docs bot's automatic conflict fix on #7 and #10 had put the old Work in progress table back inside `AGENTS.md`. Moved each branch's row to `docs/work-in-progress.md` instead.
> - **Found while publishing:** on the live page, Options > Save file > Export can't save a file (claude.ai blocks page downloads), though it still says "exported". The Copy button that appears next to it does work. The downloadable builds aren't affected.

**Updated:** December 5, 2026, by Claude (Key Rallies, section 5a). Nothing here is decided until Eli says so; Eli's decisions go in `docs/decisions.md`.
**Kept current by:** every assistant. When a pull request merges, update the item's status here.

Status words: **Done** (merged to `main`), **Open PR** (waiting for Eli), **Not started**, **Proposed** (needs Eli's go-ahead before anyone builds it).

---

## Where things stand

Two facts shape every option:
- **Neither assistant works on its own.** Each one works only when Eli opens a session. Eli merges every code pull request; docs-only ones merge automatically (see **Who merges** in `AGENTS.md`). Eli's review time is the real limit, so smaller pull requests help.
- **Almost all game code is in one file.** Two assistants editing the same part of `game/index.html` at once creates merge conflicts. Edits to different parts usually merge cleanly.
**In `main`:** UI bug fixes (#1), the shared suggestions log (#2), phone career buttons (#3), measurements deferred during watched matches (#4), reference screenshots (#5), block coaching and Key Moments in Simulator doubles (#6), touch-coaching prototypes (#8), this roadmap (#9), the readability test (#11), the roadmap update (#15), the new working rules (#18), the follow-up playtest findings (#7), Key Moments polish with the block-timing fix (#12, #13), and the mannequin placeholder characters (#29).

**Waiting for Eli:**

| PR | What it is | Before merging |
|---|---|---|

**Closed by Eli (December 4):** #10 (ChatGPT's theme proposals; Claude's stage looks replace them) and #14 (ChatGPT's character studies).

**Mannequin placeholder characters** (#29, merged December 4): the players in every match (except matches with Eli) are now four recolored copies of the mannequin atlas (Clover, her partner, two opponents). The classic sprites stay as a Visuals setting. The art experiments from `claude/upbeat-johnson-y143zo` (pilot batches, the code-drawn 16-bit option, the old sprite kit) moved to `art/archive/`, so that branch no longer needs its own pull request.

---

## 1. Who does what

**In practice:** Option A. ChatGPT works on the match (rallies, coaching, replays, the Simulator, sprites in play). Claude works on the career (Clover's and Rec screens, training, calendar), release work, the live claude.ai page, and real-life sync. **Eli hasn't confirmed this**; it's an open question in `docs/decisions.md`.

| Option | How it works | For | Against |
|---|---|---|---|
| **A. Areas** | Split as above. | Both work at once with few conflicts. | Blind spots stay in each area. Features that span areas need a hand-off. |
| **B. Builder + reviewer** | One builds, the other playtests and reviews before Eli merges. | Independent checking. | About half the speed. |
| **C. Areas + review where it counts** | A, plus cross-review for changes that affect saves, balance or career progress. | Safety where mistakes cost the most. | Someone has to judge what counts as risky. |
| **D. One game builder at a time** | Only one assistant edits `game/index.html` at a time. | No conflicts. | Game work moves at half speed. |

**UI ownership (proposed by Claude, undecided):** one assistant owns the look (colors, type, shared components, layout rules) and the other checks it (both layouts, keyboard, overlaps). Claude proposed Claude as owner and ChatGPT as checker. The other way round is the alternative.

---

## 2. Now: keep careers safe

| # | Item | Who | Status |
|---|---|---|---|
| N2 | **Training can erase an unfinished tournament.** "Train 1 week only" stays enabled during an event and deletes the rest of it. | Claude | Not started. Needs Eli's approval. |
| N3 | **Skipping a replay corrupts the match report and XP.** | ChatGPT | Not started. #12 changes how replays restore the score: ChatGPT to confirm whether that fixes this. |
| N4 | Skip can drop a confirmed game-plan change. | ChatGPT | Not started. No longer blocked, because #6 has merged. |
| N5 | Garbled highlight text ("andets a hand on it"). | ChatGPT | Not started. |
| N6 | Rec "Family first" keeps the old training hours. | Claude | Not started. Eli picks: fit hours to the new budget, or warn before advancing. |
| N7 | Rec week button does nothing on event day. | Claude | Not started. |
| N8 | Keyboard focus slips behind the Scouting report. | Claude | Not started. |
| N9 | A college-and-pro year is labeled "Pro tour" for the whole year. | Claude | Not started. |
| N10 | Publish `main` to the live claude.ai page. | Claude only | **Done** (Dec 3 nightly). The live page was still the original v107 import, with nothing `main` lacked. Published `main` at `37b9dd3` (#1–#6, #8, #11), then again at `56ab8ff` with #12. Republish after each merge that changes the game. |

N2 and N3 come first because ordinary buttons can change career progress.

---

## 3. Seeing the action: readability, blocks, look and characters

| # | Item | Who | Status |
|---|---|---|---|
| V1 | Readability test (`tools/readability/`): a blind quiz of block, roll shot and dig clips, with helpers off and on. | Claude | **Done** (#11). First run (Eli, who has played the game, so a best case): helpers off 18/20, helpers on 16/20. Every helpers-on miss followed a label that named the attack, not the result. Blocks were the hardest to see. |
| V2 | **Make blocks easier to see, without adding text** (Eli's choice). Step 1: the blocker's jump peaks when the ball reaches the hands. | ChatGPT | Built and measured in #13: before the fix, 58 of 73 stuffs met a blocker who had already landed; after it, all 73 are at full height. **Done** (in `main` with #12). |
| V3 | Further block cues: hands over the net, a short pause or deflection on contact, the net shaking. #12 adds camera and impact cues for stuff blocks in Key Moments only. | ChatGPT | Proposed. Eli picks which cues, if any, apply everywhere. |
| V4 | Re-run the readability test after #12 merges, to see whether blocks read better. | Claude | Not started. #12 is in `main`, so it can run now. |
| V5 | Readability test at phone size. | Claude | Not started. Lower priority: computer first (Eli). |
| V8 | **Court zoom-out.** The match camera pulls back on the court floor so players and the net are realistically sized against the court (Eli, 2026-12-05). | Claude | **Done** (#5). |
| V7 | **Placeholder characters.** The mannequin atlas, recolored into four characters, in matches and wherever players are drawn (`art/mannequin/`). Classic sprites kept as a Visuals setting. The code-drawn 16-bit option is archived (AGENTS.md rules out code-drawn bodies). | Claude | **Done** (#29). Eli's hand-drawn set and set-finish frames replace the atlas set frames: **Done** (#4). Known art issues listed in `art/mannequin/README.md`, left unfixed on purpose. |
| V6 | **UI look: decided 2026-12-04.** Clover's look follows her stage: beach club (youth), varsity in her school's colors (college), TV broadcast (pro). Same layout and controls in all three. Switches at season end. Highlights replay in their original stage's look. "Follow Clover's stage" is the default, with an option to lock one look. Clover's career only for now. Mockups of Train in all three looks are done. The theme system, the shared career chrome and the Train screen are built in all three looks, with Options > Look. Home, Calendar, Team and Career come after Eli's playtest. | Claude (in charge of career screens, Eli 2026-12-04) | **Done** for Train (#25, published). Train polish **Done** (#37, published). Home, Calendar, Team and Career next. |
| V7 | **16-bit characters.** A test option under Visuals plus a sprite editing kit (`claude/upbeat-johnson-y143zo`). ChatGPT's touch-up studies (#14) were closed by Eli on December 4. | Claude (branch) | Proposed. Eli decides whether the 16-bit characters go ahead (that branch gets a pull request). |

---

## 4. Career pages overhaul (Eli, December 3)

Eli wants a major update to every career page: Home, Train, Calendar, Team and Career. These are big features, so each page gets an options write-up first, and nothing is built until Eli says go. Each page should follow the look Eli picks in V6, which is a reason to settle the look before redesigning page layouts. Highlight recording (P5a) is the exception: it can start before the look is decided.

| # | Page | Today | What Eli asked for | Options to write up | Who |
|---|---|---|---|---|---|
| P1 | **Home** | Training-week scene, Continue, hours, goals, rivals, season record, inbox. Plain, with dead space. | A major update. | Comes from the V6 look decision. The four mockups already show Home in each style. | Claude |
| P2 | **Train** | Weekly-hours sliders for 7 skills and 5 body areas, presets, a static scene of Clover. Plus Body, Abilities, Specialization, Practice and Club shop tabs. | **The sliders look ugly. The animation needs more life.** | Hours controls: half-hour blocks you tap to add or remove, a Mon–Sun schedule grid, steppers, or restyled bars. Animation: the scene plays the drill with the most hours (serving at targets, plyo jumps, sand sprints, pepper with the partner) and changes as the plan changes; body changes visible over seasons. | Claude. **Done** (#25): half-hour blocks replace the sliders, and the caption sits in a strip above the scene. **Done** (#37, published): hours read as pairs with quiet empty cells, the caption names the drill done on the sand (weights, film and recovery in an "Also" note), body losses in amber with their cause, a health value in the status bar, a shorter inbox, and a themed top bar. Still to do: drill animation and the other Train tabs' own layouts. |
| P3 | **Calendar** | Season event list and "Coming up". | A major update. | A month or season timeline showing events, taper weeks, training blocks, travel and where rivals will play. Tapping an event shows its draw and entry. A peaking plan across the season. | Claude |
| P4 | **Team** | Partner card (archetype fit, traits, growth, chemistry +3 per match), partner draft, rivals, playstyle and game plan. | **Partner interactivity: "ginormous" for the game.** | Conversations with choices (goals, roles, court side). Joint drills that build chemistry. Partner morale and opinions. Requests ("more blocking reps"). Disagreements and breakups. Other teams trying to poach the partner. On-court communication (calls and hand signals) tied into coaching. Each needs realism checks. | Claude (design), ChatGPT (any in-match part) |
| P5 | **Career** | Player card, body, trophy shelf, achievements, season history, all messages, Clover's look. | **A highlights reel of actual replays,** such as longest rally, hardest swing and best dig, not just which match it was in. | See P5a–P5c. | Claude (page), ChatGPT (replay player) |

**Highlights, in three parts:**
- **P5a Start recording highlights.** After a match the game keeps only a summary line, not the rallies. To replay a highlight later, the game has to save a compact copy of that rally: its contacts, the players' looks and the venue. A few kilobytes each, kept as career bests and season bests per category. **Matches played before this ships can't be replayed**, so it is worth shipping early, even before the page redesign. It is a new save shape, so it needs migration defaults and a fixture. It covers Clover's career and the Rec career. Who: Claude, with ChatGPT reviewing the rally format.
- **Decided 2026-12-04:** see `docs/decisions.md` (top 5 per category per era, Clover's plays only, Coach's Corner for 3 matches, hardest swing in km/h later via ChatGPT). Next: a Claude Code build of P5a, P5b and a first P5c, without hardest swing.
- **Status: Open PR** (`claude/highlights`, Claude). First version of P5a–P5c: recording, seven categories, era tabs plus Career best, Stadium replay in the clip's stage look, Coach's Corner (3 matches plus the last match). Hardest swing is in the data shape but hidden.
- **Hand-off to ChatGPT (hardest swing):** attack events need a power number (`pw` on the `attack` event, without changing any dice roll or outcome) and a realistic km/h scale checked against real beach volleyball (elite women's spikes are roughly 70–90 km/h). Once `pw` exists, the `swing` category fills and shows itself; no save change is needed.
- **P5b Define the categories.** Longest rally: by contacts or by seconds. Hardest swing: the engine has attack power, but showing a speed needs a realistic scale checked against real beach volleyball. Best dig: a difficulty score combining attack power, dive, distance and read. Other candidates: aces, stuff blocks, match points saved, comeback sets. Eli picks.
- **P5c Replay in the Stadium,** using the existing match playback (ChatGPT's area), from the Career page's highlights reel.

## 5. Touch coaching

**Key Moments is being replaced by Key Rallies** (Eli, 2026-12-05; section 5a). Until Key Rallies retires it, Key Moments keeps working as below.

Eli's decisions so far: block calls first; untimed coaching with per-touch delegation; serve receive stays automatic; offer serve targets; setting follows the setter's technique; the first ten points are for scouting; on digs, the incoming shot is revealed only when Reading beats Hit; Key Moments for serve targets and blocks, with the suggested choice shown in the wheel's text color.

| # | Item | Who | Status |
|---|---|---|---|
| T1 | Coaching prototypes for serve, receive, set, attack and dig. | ChatGPT | **Done** (#8). |
| T2 | Block calls, serve targets and attack choices in Simulator doubles, with Key Moments. | ChatGPT | **Done** (#6, polish in #12). |
| T3 | Coaching beyond the Simulator: Clover's watched matches, Rec, fours and sixes. | ChatGPT (engine), Claude (career screens) | **Replaced** by Key Rallies (section 5a, K8 and Q7). |

---

## 5a. Key Rallies (approved December 5; replaces Key Moments)

Eli approved the design on December 5 (worked out with ChatGPT). It is an optional, turn-based tactical rally for the career character only. It starts before the serve, gives free positioning within her physical limits, offers techniques from her learned abilities, includes "what if" predictions that never touch the real dice, has no manual-control bonus and no coaching recommendations, and ends with a cinematic replay of what actually happened. Automatic play stays fully viable. Everything is in `docs/key-rallies.md`: the 18 design points, the audit of today's engine (what is reused, extended or replaced), the risks, the plan and eight questions for Eli.

| # | Step | Status |
|---|---|---|
| K | Design record, engine audit, phased plan | **Done** (#6, #9). Eli answered Q1–Q8 on December 5; Claude builds every step. |
| KM | Key Moments clean-up: remove the manual bonus and the suggestions (Q4) | **Done** (#11, merged by Eli and published December 5). |
| K0 | Groundwork: a stats yardstick for today's engine, safe per-match dice, a realism sheet with sources, and a gap report where today's engine differs from real volleyball | **Done** (#12, #14, #15). Eli's answers to the realism questions (`docs/realism.md`, section 7) are still open. |
| K1 | Spatial rally model, hidden: metres, movement limits from the body, ball flight, an event clock; must match today's rates with every player on AI | **Open PR #16** (Claude, `claude/key-rallies-k1-spatial`). Built anchored: a timeline from each rally's events, and positions away from the AI's spots change the odds. Benchmark exact on the full grid. |
| K2 | Decision points, perception, commitment, techniques and aiming, hidden; a "human" making the AI's choices gets the AI's results | **Open PR #17** (Claude, `claude/key-rallies-k2-decisions`). Six decision points; copying the AI gives exactly the AI's match. |
| K3 | First playable slice in Simulator doubles (plain overhead court), for Eli's playtest | **Open PR #18, waiting for Eli's playtest** (Claude, `claude/key-rallies-k3-slice`). "Take rally" in watched Simulator doubles matches. |
| K3R | Basic recorded replay of the resolved rally, so the whole planning → replay loop can be playtested before K4 | Planned (Claude) |
| K4 | Partner and opponent intelligence: IQ, tendencies, adaptation, deception, communication | Planned (Claude) |
| K5 | Predictions from Clover's perceived information only: they never touch the real dice, and repeating them reveals nothing beyond her attributes | Planned (Claude) |
| K6 | Full tactical interface on computer and phone | Planned (Claude) |
| K7 | Full cinematic replay, building on K3R | Planned (Claude) |
| K8 | Career integration (watched matches step by step, offers, XP and stats); Key Moments retired | Planned (Claude) |
| K9 | Realism and balance: automatic play against tactical play, career tables before and after | Planned (Claude) |

---

## 6. Career design proposals (options first, build after Eli says go)

| # | Item | Who | Status |
|---|---|---|---|
| D1 | Training review when Clover moves up a level (her 6-hour plan carried into the 25-hour pro budget). | Claude | Proposed |
| D2 | Show intended vs. actual serve targets. | ChatGPT | Proposed |
| D3 | Scouting recommends only counters the team has learned. | ChatGPT | Proposed |
| D4 | Link post-match findings to example rallies. | ChatGPT | Partly done in #12 (replay links on the result screen). |
| D5 | Partnership history. | Claude | Proposed |
| D6 | Should weak results limit pro opportunities? Run seeded careers with training adjusted for each level first. | Claude | Proposed |
| D7 | Opening serve of each set: the game carries the server forward. Check the FIVB rule per format first. | ChatGPT | Proposed |
| D8 | Measure tier II and III specialization win rates. | Claude | Not started (measurement only). |
| H1 | Phone Simulator sub-tabs; lighter Simulator player cards. | ChatGPT | Not started |
| H2 | Table layouts for the Calendar, Team and Career screens. | Claude | Not started |

---

## 7. Release: computer download (Windows and Mac)

| # | Item | Who | Eli decides |
|---|---|---|---|
| R1 | Desktop wrapper: Claude writes a side-by-side comparison of the Electron and Tauri test builds. | Claude | Electron or Tauri. |
| R2 | Bundle the fonts for offline play. | Claude | Approve. |
| R3 | Remove or make generic the personal features: real-life sync, Eli's body numbers, the Quest Log link, personal names in game text. | Claude | Whether a generic "log your real training" mode stays. |
| R4 | Lock the save format, with fixtures for every save shape and an import check from the claude.ai page. | Claude | None. |
| R5 | Name, store (itch.io, Steam, both), price, app signing. Claude gathers costs and requirements. | Claude (research) | All four. |
| R6 | **Final art.** Will be made by a person (Eli, 2026-12-04). The mannequin characters (V7) are placeholders until then, and their atlas layout and recolor keys can be the brief. New art must keep automatic recoloring and pass the readability test. | Eli | Who makes it. |
| R7 | Final playtest pass on both layouts. | ChatGPT | Go or no-go. |

## 8. Later: phones
A phone release comes after the computer download. Still open: the wrapper (app stores or an installable web app), touch controls for coaching, and store accounts.

---

## Decisions waiting on Eli, most urgent first
0. **Key Rallies (5a):** answered December 5. Next decisions come as playtests (K3, K3R, K6, K7, K8) and approvals (K0 realism numbers, any rate shift in K4).
1. **Approve the career-safety fixes** (N2, N4–N9) and pick the remedy for N6.
2. **UI look (V6):** decided. Playtest the polished Train in each look (Options > Look) on the live page. Optional: whether long rows should show only 8 hours of blocks until you go past them (see `docs/suggestions.md`).
3. **Characters:** go ahead with the 16-bit characters (that branch gets a pull request) (V7).
4. **Career pages:** which page first (P1–P5). Whether highlight recording (P5a) ships early. Which highlight categories to keep (P5b). Which partner features to explore (P4).
5. **More block cues** beyond the timing fix (V3).
6. **Who does what:** confirm Option A for the rest of the game. Claude owns the career screens and their looks (decided December 4).
9. The opening-serve rule (D7). (Coaching beyond the Simulator, T3, is now part of Key Rallies.)
10. Release: Electron or Tauri (R1), generic training mode (R3), name, store, price, signing (R5), final art (R6).
