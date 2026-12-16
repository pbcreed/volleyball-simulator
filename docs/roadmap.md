# Roadmap

## While you were away (nightly run, December 16, 2026)
- **Merged since the last run (December 15):** Coach Mode college jobs (#236) and pro pair coach job (#247); the court-first layout: one header bar and court-first Home (#237), the other tabs over a dimmed court (#238), Lily's career fitted to the claude.ai page with the training cam back (#242), the Inbox as a drawer on a computer (#250), screen polish: fonts, sentence case, court-tape sheets (#258); Key Rallies: the second move shows (#239), the switched-shot tag names the new shot (#243), less replay slow motion (#244), a core-first panel with no odds line (#246), ability cards, line call, faster replays, net and block timing (#262); the training rework: recovery capped at the hours that help (#259), a daily XP meter and defense skills on Hours (#260), playable drills removed (#263), monthly practice removed (#268), partner checks by skill and no Week tab (#269), saved workouts (#270), the Body picture beside the net (#271); playtest fixes: new sprites, Lily's look on Options and start, Wardrobe at career start (#264); docs: the one-page Key Rallies rules (#255), Eli's answers (#256, #257) and roadmap live-page notes (#240 to #272).
- **Merged by this run:** nothing (the one open pull request is Eli's to merge).
- **Waiting on Eli:** #234 player version, patch notes and a What's new list in Options (a new screen, so it's his to merge; it also asks him to paste two added steps into the nightly task). Patch notes can't start until it merges.
- **Live page:** `main` at `f7d7d47` (#287 rivals Stage 0: one home for a rival, no visible change; #288 Key Rallies Stage 3: dig odds after the ball; #286 Stage 2: abilities pressed in her menu, Target Lock stacks; #281 Stage 1: menu beside her; published 2026-12-16 18:30 UTC, checked by checksum).

**Updated:** December 16, 2026, by Claude's nightly run (statuses from what merged). Nothing here is decided until Eli says so; Eli's decisions go in `docs/decisions.md`.
**Kept current by:** the nightly run, or a Claude session in the Project when Eli asks. Pull requests don't edit statuses (`AGENTS.md`, rule 5). The nightly run replaces **While you were away** at the top; older history lives in the pull requests and `docs/decisions.md`.

Status words: **Done** (merged to `main`), **Open PR** (waiting for Eli), **Not started**, **Proposed** (needs Eli's go-ahead before anyone builds it).

---

## Where things stand

Two facts shape every option:
- **Neither assistant works on its own.** Each one works only when Eli opens a session. Eli merges every code pull request; docs-only ones merge automatically (see **Who merges** in `AGENTS.md`). Eli's review time is the real limit, so smaller pull requests help.
- **The game code lives in about 30 parts in `src/`,** joined into the one shipped `game/index.html`. Two assistants editing the same part at once can still conflict; edits to different parts merge cleanly.
**In `main` (old repo numbers, before December 5):** UI bug fixes (#1), the shared suggestions log (#2), phone career buttons (#3), measurements deferred during watched matches (#4), reference screenshots (#5), block coaching and Key Moments in Simulator doubles (#6), touch-coaching prototypes (#8), this roadmap (#9), the readability test (#11), the roadmap update (#15), the new working rules (#18), the follow-up playtest findings (#7), Key Moments polish with the block-timing fix (#12, #13), and the mannequin placeholder characters (#29).

**Waiting for Eli:**

| PR | What it is | Before merging |
|---|---|---|
| — | Nothing open right now | — |

**Closed by Eli (December 4):** #10 (ChatGPT's theme proposals; Claude's stage looks replace them) and #14 (ChatGPT's character studies).

**Mannequin placeholder characters** (#29, merged December 4): the players in every match (except matches with Bare) are now four recolored copies of the mannequin atlas (Lily, her partner, two opponents). The classic sprites stay as a Visuals setting. The art experiments from `claude/upbeat-johnson-y143zo` (pilot batches, the code-drawn 16-bit option, the old sprite kit) moved to `art/archive/`, so that branch no longer needs its own pull request.

---

## 1. Who does what

**In practice:** Option A. ChatGPT works on the match (rallies, coaching, replays, the Simulator, sprites in play). Claude works on the career (Lily's and Rec screens, training, calendar), release work, the live claude.ai page, and real-life sync. **Eli hasn't confirmed this**; it's an open question in `docs/decisions.md`.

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
| N2 | **Training can erase an unfinished tournament.** "Train 1 week only" stays enabled during an event and deletes the rest of it. | Claude | **Done** (#28, December 6). |
| N3 | **Skipping a replay corrupts the match report and XP.** | ChatGPT | **Done** (#28, December 6: replay restores the set line). |
| N4 | Skip can drop a confirmed game-plan change. | ChatGPT | **Replaced**: the game plan was removed (#100). |
| N5 | Garbled highlight text ("andets a hand on it"). | ChatGPT | Not started. |
| N6 | Rec "Family first" keeps the old training hours. | Claude | **Replaced**: Bare's rec career was retired (#152). |
| N7 | Rec week button does nothing on event day. | Claude | **Replaced**: Bare's rec career was retired (#152). |
| N8 | Keyboard focus slips behind the Scouting report. | Claude | Not started. |
| N9 | A college-and-pro year is labeled "Pro tour" for the whole year. | Claude | Not started. |
| N10 | Publish `main` to the live claude.ai page. | Claude only | **Done**, after every merge plus a nightly catch-up (see **While you were away** for the commit live). |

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
| V6 | **UI look: decided 2026-12-04.** Lily's look follows her stage: beach club (youth), varsity in her school's colors (college), TV broadcast (pro). Same layout and controls in all three. Switches at season end. Highlights replay in their original stage's look. "Follow Lily's stage" is the default, with an option to lock one look. Lily's career only for now. Mockups of Train in all three looks are done. The theme system, the shared career chrome and the Train screen are built in all three looks, with Options > Look. Home, Calendar, Team and Career come after Eli's playtest. | Claude (in charge of career screens, Eli 2026-12-04) | **Done** for Train (#25, published). Train polish **Done** (#37, published). Home, Calendar, Team and Career next. |
| V7 | **16-bit characters.** A test option under Visuals plus a sprite editing kit (`claude/upbeat-johnson-y143zo`). ChatGPT's touch-up studies (#14) were closed by Eli on December 4. | Claude (branch) | Proposed. Eli decides whether the 16-bit characters go ahead (that branch gets a pull request). |

---

## 4. Career pages overhaul (Eli, December 3)

Eli wants a major update to every career page: Home, Train, Calendar, Team and Career. These are big features, so each page gets an options write-up first, and nothing is built until Eli says go. Each page should follow the look Eli picks in V6, which is a reason to settle the look before redesigning page layouts. Highlight recording (P5a) is the exception: it can start before the look is decided.

| # | Page | Today | What Eli asked for | Options to write up | Who |
|---|---|---|---|---|---|
| P1 | **Home** | Training-week scene, Continue, hours, goals, rivals, season record, inbox. Plain, with dead space. | A major update. | Comes from the V6 look decision. The four mockups already show Home in each style. | Claude |
| P2 | **Train** | Weekly-hours sliders for 7 skills and 5 body areas, presets, a static scene of Lily. Plus Body, Abilities, Specialization, Practice and Club shop tabs. | **The sliders look ugly. The animation needs more life.** | Hours controls: half-hour blocks you tap to add or remove, a Mon–Sun schedule grid, steppers, or restyled bars. Animation: the scene plays the drill with the most hours (serving at targets, plyo jumps, sand sprints, pepper with the partner) and changes as the plan changes; body changes visible over seasons. | Claude. **Done** (#25): half-hour blocks replace the sliders, and the caption sits in a strip above the scene. **Done** (#37, published): hours read as pairs with quiet empty cells, the caption names the drill done on the sand (weights, film and recovery in an "Also" note), body losses in amber with their cause, a health value in the status bar, a shorter inbox, and a themed top bar. **Done** (December 15 training rework): recovery cap #259, daily XP meter #260, drills and monthly practice removed #263 #268, partner checks by skill and no Week tab #269, saved workouts replace presets #270, Body picture #271. Still to do: drill animation and the other Train tabs' own layouts. |
| P3 | **Calendar** | Season event list and "Coming up". | A major update. | A month or season timeline showing events, taper weeks, training blocks, travel and where rivals will play. Tapping an event shows its draw and entry. A peaking plan across the season. | Claude |
| P4 | **Team** | Partner card (archetype fit, traits, growth, chemistry +3 per match), partner draft, rivals, playstyle and game plan. | **Partner interactivity: "ginormous" for the game.** | Conversations with choices (goals, roles, court side). Joint drills that build chemistry. Partner morale and opinions. Requests ("more blocking reps"). Disagreements and breakups. Other teams trying to poach the partner. On-court communication (calls and hand signals) tied into coaching. Each needs realism checks. | Claude (design), ChatGPT (any in-match part) |
| P5 | **Career** | Player card, body, trophy shelf, achievements, season history, all messages, Lily's look. | **A highlights reel of actual replays,** such as longest rally, hardest swing and best dig, not just which match it was in. | See P5a–P5c. | Claude (page), ChatGPT (replay player) |

**Highlights, in three parts:**
- **P5a Start recording highlights.** After a match the game keeps only a summary line, not the rallies. To replay a highlight later, the game has to save a compact copy of that rally: its contacts, the players' looks and the venue. A few kilobytes each, kept as career bests and season bests per category. **Matches played before this ships can't be replayed**, so it is worth shipping early, even before the page redesign. It is a new save shape, so it needs migration defaults and a fixture. It covers Lily's career and the Rec career. Who: Claude, with ChatGPT reviewing the rally format.
- **Decided 2026-12-04:** see `docs/decisions.md` (top 5 per category per era, Lily's plays only, Coach's Corner for 3 matches, hardest swing in km/h later via ChatGPT). Next: a Claude Code build of P5a, P5b and a first P5c, without hardest swing.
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
| T3 | Coaching beyond the Simulator: Lily's watched matches, Rec, fours and sixes. | ChatGPT (engine), Claude (career screens) | **Replaced** by Key Rallies (section 5a, K8 and Q7). |

---

## 5a. Key Rallies (approved December 5; replaces Key Moments)

Eli approved the design on December 5 (worked out with ChatGPT). It is an optional, turn-based tactical rally for the career character only. It starts before the serve, gives free positioning within her physical limits, offers techniques from her learned abilities, includes "what if" predictions that never touch the real dice, has no manual-control bonus and no coaching recommendations, and ends with a cinematic replay of what actually happened. Automatic play stays fully viable. Everything is in `docs/key-rallies.md`: the 18 design points, the audit of today's engine (what is reused, extended or replaced), the risks, the plan and eight questions for Eli.

| # | Step | Status |
|---|---|---|
| K | Design record, engine audit, phased plan | **Done** (#6, #9). Eli answered Q1–Q8 on December 5; Claude builds every step. |
| KM | Key Moments clean-up: remove the manual bonus and the suggestions (Q4) | **Done** (#11, merged by Eli and published December 5). |
| K0 | Groundwork: a stats yardstick for today's engine, safe per-match dice, a realism sheet with sources, and a gap report where today's engine differs from real volleyball | **Done** (#12, #14, #15). Eli's answers to `docs/realism.md` section 7 are still open. |
| K1 | Spatial rally model, hidden: metres, movement limits from the body, ball flight, an event clock; must match today's rates with every player on AI | **Done** (#16) |
| K2 | Decision points, perception, commitment, techniques and aiming, hidden; a "human" making the AI's choices gets the AI's results | **Done** (#17) |
| K3 | First playable slice in Simulator doubles (plain overhead court), for Eli's playtest | **Done** (#18, #27) |
| K3R | Basic recorded replay of the resolved rally, so the whole planning → replay loop can be playtested before K4 | **Done** (#21) |
| K4 | Partner and opponent intelligence: IQ, tendencies, adaptation, deception, communication | **In progress** (Claude). K4a IQ setting (#24) and K4c IQ in every doubles match (#26), scouting note (#54), minimal re-tune (#56) and K4b (#58), step-by-step picks (#66): **Done**. Smooth motion (#89): **Done**. |
| K5 | Predictions from Lily's perceived information only: they never touch the real dice, and repeating them reveals nothing beyond her attributes | **Done** (#73) |
| K6 | Full tactical interface on computer and phone | **Done** (#75; polish #80, #83, #84; made more rewarding #156, #158, #159; Auto / Manual switch #164; Dec 11 picks Stages 1-4 #166, #170, #173, #178, #185, #187; smoother screen #189, #191; slow motion only on big moments #207; Switched! tag #212; Dec 14 reads stages 1-4 #215, #221, #229, #232; second move shows #239; switched-shot tag names the new shot #243; less replay slow motion #244; core-first panel #246; ability cards, faster replays, net and block timing #262) |
| K7 | Full cinematic replay, building on K3R | **Done** (#77, Legend in the replay #71) |
| K8 | Career integration (watched matches step by step, offers, XP and stats); Key Moments retired | **In progress** (Claude). Key Moments and both Manual modes retired (#61), save and resume a watched career match (#103), Take rally in the career (#116): **Done**. Openings wait on Eli (no openings for now). |
| K9 | Realism and balance: automatic play against tactical play, career tables before and after | Planned (Claude) |

---

## 6. Career design proposals (options first, build after Eli says go)

| # | Item | Who | Status |
|---|---|---|---|
| D1 | Training review when Lily moves up a level (her 6-hour plan carried into the 25-hour pro budget). | Claude | Proposed |
| D2 | Show intended vs. actual serve targets. | ChatGPT | Proposed |
| D3 | Scouting recommends only counters the team has learned. | ChatGPT | Proposed |
| D4 | Link post-match findings to example rallies. | ChatGPT | Partly done in #12 (replay links on the result screen). |
| D5 | Partnership history. | Claude | **Done** (#139, partner Stage 1). |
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
1. **Approve the career-safety fixes** (N5, N8, N9).
2. **UI look (V6):** decided. Playtest the polished Train in each look (Options > Look) on the live page. Optional: whether long rows should show only 8 hours of blocks until you go past them (see `docs/suggestions.md`).
4. **Career pages:** which page next (Home P1, Calendar P3, Team P4). Highlights (P5) are decided and built.
5. **More block cues** beyond the timing fix (V3).
6. **Who does what:** confirm Option A for the rest of the game. Claude owns the career screens and their looks (decided December 4).
9. The opening-serve rule (D7). (Coaching beyond the Simulator, T3, is now part of Key Rallies.)
10. Release: Electron or Tauri (R1), generic training mode (R3), name, store, price, signing (R5), final art (R6).
