# Roadmap

**Status:** Proposal by Claude, December 2, 2026. Nothing here is decided until Eli says so.
**Kept current by:** every assistant. When a pull request merges, update the item's status here. Eli's decisions go in the decision log in `AGENTS.md`.

The plan runs in four stages: **Now** (keep careers safe), **Next** (touch coaching and career design), **Release** (computer download), and **Later** (phones). Each item lists who would do it, what it depends on, and any decision Eli needs to make.

---

## 1. Who does what: four delegation options

Two facts shape every option:
- **Neither assistant works on its own.** Each one works only when Eli opens a session. Eli merges every code pull request; docs-only ones merge automatically (see **Who merges** in `AGENTS.md`). Eli's review time is the real limit, so smaller pull requests help.
- **Almost all game code is in one file.** Two assistants editing the same part of `game/index.html` at once creates merge conflicts. Edits to different parts usually merge cleanly.

| Option | How it works | For | Against |
|---|---|---|---|
| **A. Areas** | ChatGPT owns the **match**: rallies, coaching, replays, the Simulator. Claude owns the **career**: Clover's and Rec screens, training, calendar and seasons. Claude also owns **release and live page** work: desktop builds, fonts, publishing to claude.ai, real-life sync. Only Claude can publish to claude.ai, and the real-life sync runs there. | Both can build at once with few conflicts. Each assistant gets to know its part of the code well. It matches the work already underway: ChatGPT's block coaching only touches match code. | One assistant's blind spots stay in its area. Workloads can be uneven. Features that span both areas need a hand-off, such as linking match reports to the career screen. |
| **B. Builder + reviewer** | One assistant builds each change. The other playtests it and leaves review comments on the pull request before Eli merges. | Independent checking before anything reaches Eli, who isn't a programmer. ChatGPT has already shown strong playtesting (pull requests #2, #7). | Every change waits on two sessions, and Eli has to start both. That's roughly half the speed. |
| **C. Areas + review where it counts** | Option A, plus cross-review only for changes that can affect saves, balance numbers or career progress. | Gets B's safety where mistakes are costly and A's speed everywhere else. | Someone has to judge which changes are risky. One more rule to follow. |
| **D. One game builder at a time** | Only one assistant edits `game/index.html` at a time. The other works on docs, tests, desktop builds and design proposals. | No merge conflicts at all. | Game changes move at half speed. Builder handoffs need coordinating through the Work in progress table. |

The "Who" column below is filled in for **Option A** so you can see what it looks like. Picking B, C or D changes who does each item, not the items themselves.

**Technical note for assistants:** ChatGPT's open block-coaching pull request (#6) edits `game/index.html` roughly at lines 2560–3120 (`simMatch`, `rally`, `attack`), 3950–4510 (Stadium playback) and 4680–5300 (Skip, plan queue, replays), by main at 8c738bc. Career, training, calendar and Rec code sits at about lines 5700–8300. Under A or C, avoid the first range until #6 merges.

---

## 2. Now: keep careers safe

| # | Item | Who (A) | Depends on | Eli decides |
|---|---|---|---|---|
| N1 | Review ChatGPT's open pull requests: #6 block coaching, #7 playtest findings, #8 touch prototypes. | Eli | | Merge or request changes. |
| N2 | **Training can erase an unfinished tournament.** "Train 1 week only" stays enabled during an event, skips the week, and deletes the rest of the tournament. | Claude | | Approve the fix. |
| N3 | **Skipping a replay corrupts the match report and XP.** Totals go wrong, a point is duplicated, and Clover can get the wrong XP. | ChatGPT | #6, which changes the same code | Approve the fix. |
| N4 | **Skip can drop a confirmed game-plan change.** | ChatGPT | #6 | Approve the fix. |
| N5 | Garbled highlight text ("andets a hand on it"). | ChatGPT | #6, which edits the same lines | Approve the fix. |
| N6 | Rec "Family first" plan keeps the old training hours. Fit hours to the new budget, or warn before advancing. | Claude | | Which of the two remedies. |
| N7 | Rec week button is enabled on event day but does nothing. | Claude | | Approve the fix. |
| N8 | Keyboard focus slips behind the Scouting report. | Claude | | Approve the fix. |
| N9 | A season with both college and pro matches is labeled "Pro tour" for the whole year. | Claude | | Approve the fix. |
| N10 | Publish `main` to the live claude.ai page: save export/import, the UI fixes, and coaching once merged. | Claude only | Each merge | None. The project instructions already allow it. |

N2 and N3 come first because ordinary buttons can change career progress.

---

## 3. Next: touch coaching and career design

### ChatGPT's major feature: touch coaching
| # | Item | Who (A) | Depends on | Eli decides |
|---|---|---|---|---|
| T1 | Playtest the five prototypes (`docs/prototypes/touch-coaching.html`): Serve, Receive, Set, Attack, Dig. | Eli | #8 | Which touches go in, and in what order. |
| T2 | Connect each approved touch to the match engine, one pull request per touch. | ChatGPT | T1, #6 | Receive and Dig movement choices need a gameplay design first. |
| T3 | Coaching beyond the Simulator: Clover's watched matches, Rec, fours and sixes. | ChatGPT (engine), Claude (career screens) | T2 | Whether, and for which modes. |

### Design proposals (options first, build after Eli says go)
| # | Item | Who (A) | Eli decides |
|---|---|---|---|
| D1 | Training review when Clover moves up a level (her 6-hour plan carried into the 25-hour pro budget). | Claude | Prompt, auto-scale, or both. |
| D2 | Show intended vs. actual serve targets. | ChatGPT | How much to show. |
| D3 | Scouting recommends only counters the team has learned. | ChatGPT | Approve. |
| D4 | Link post-match findings to example rallies. | ChatGPT | Approve. Depends on N3. |
| D5 | Partnership history (e.g. Clover and her long-time partner). | Claude | Approve. |
| D6 | Should weak results limit pro opportunities? Run seeded career comparisons with training adjusted for each level first. | Claude | After seeing the numbers. |
| D7 | Opening serve of each set: FIVB rules alternate for indoor and use a toss for beach. The game currently carries the server forward. | ChatGPT | Which rule per format. |
| D8 | Measure tier II and III specialization win rates (not measured yet). | Claude | None, measurement only. |

### Open items from the handoff
| # | Item | Who (A) |
|---|---|---|
| H1 | Phone Simulator sub-tabs (it's still one stacked page). Lighter Simulator player cards. | ChatGPT |
| H2 | Table layouts for Calendar, Team and Career screens. | Claude |

---

## 4. Release: computer download (Windows and Mac)

| # | Item | Who (A) | Eli decides |
|---|---|---|---|
| R1 | Choose the desktop wrapper. Claude writes a side-by-side comparison of the test builds: download size, start time, how saves behave, Steam path. | Claude | Electron or Tauri. |
| R2 | Bundle the fonts so offline play looks identical. | Claude | Approve. Small download cost. |
| R3 | Remove or make generic the personal features: real-life sync, Eli's body numbers, the Quest Log link, personal names in game text. | Claude | Whether a generic "log your real training" mode stays. |
| R4 | Lock the save format before strangers play. Add fixtures for every save shape and check that saves from the claude.ai page import cleanly into the download. | Claude | None. |
| R5 | Name, store (itch.io, Steam, both), price, app signing. Claude gathers costs and requirements. | Claude (research) | All four. |
| R6 | **Final art.** The sprites are currently drawn by code in `game/index.html`, with no image files. Three routes: commission a pixel artist (original and owned under contract, but the most expensive), buy an asset pack (cheap, but shared with other games and rarely has volleyball moves), or Eli draws them (free, but the most time). Order the art after touch coaching settles the full set of actions. New art must keep the automatic recoloring for team colors, looks and wardrobe. Pass/fail test: at normal match size and speed, a block touch, a roll shot behind the blocker, and a scramble dig can each be named without reading the play-by-play. Until then, Claude maintains the code-drawn sprites, and concept art can come from ChatGPT's image tool or Eli. | Eli, with the artist | Commission, asset pack or self-made. |
| R7 | Final playtest pass on both layouts. | ChatGPT | Go or no-go. |

## 5. Later: phones
A phone release comes after the computer download. The phone layout already exists. What's open is the wrapper (app stores or an installable web app), touch controls for coaching, and store accounts. Options will be written up when Release is done.

---

## Decisions waiting on Eli, in roadmap order
1. Delegation option: A, B, C or D.
2. Merge or request changes on #6, #7, #8.
3. Approve the "Now" fixes, and pick the remedy for N6.
4. Which coaching touches go in, and in what order (after the prototype playtest).
5. Set-opening serve rule per format (D7).
6. Electron or Tauri (R1).
7. Keep a generic real-training mode? (R3)
8. Name, store, price, signing (R5).
9. Final art: commission, asset pack or self-made (R6).
