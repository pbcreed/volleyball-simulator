# AGENTS.md: shared rules for every AI working on this repo

Rules for Claude, ChatGPT/Codex and any other assistant. Read this file in full before every task. It holds rules only. Everything else has one home in `docs/`. Read only the files your task needs:

| File | The one place for | Read it when |
|---|---|---|
| `docs/decisions.md` | Approved decisions: settled, open, and the decision log | Before you propose or brainstorm anything |
| `docs/roadmap.md` | Priorities and status | You're choosing what to do next, or your pull request changes an item's status |
| `docs/handoff.md` | How the game's systems work: data model, balance tables, tuning knobs | Before you change game logic, in the sections your change touches |
| `docs/world.md` | The player world, world ranking, real pro tour and Lily's calendar | Before you change `src/17-world.js`, `src/30b-lily-world.js`, rankings, events or the tour |
| `docs/key-rallies.md` | The Key Rallies rules as they stand today, on one page | Before you touch the match engine, coaching, the Simulator, playback or replays |
| `docs/key-rallies-systems.md` | How the Key Rallies, match dice, Legend and Volleyball IQ systems work today, and where the key rally code lives | Before you change those systems, in the sections your change touches |
| `docs/key-rallies-screen.md` | How the key rally screen works today: panel, steps, feedback, What if, replay, pace | Before you change the key rally screen (`src/22-key-rally-*`, `src/22a`), in the sections your change touches |
| `docs/career-clock.md` | How Lily's career runs day by day: the clock, career dice, days, the week plan, daily rules, the live score box | Before you change `src/34a-career-clock.js`, `cmWeek`, `cmStepDay` or the daily rules |
| `docs/partners.md` | The approved partner system design and its build stages | Before you change partner code, chemistry, the partner draft or the Team screen |
| `docs/rivals.md` | The approved design for rivals, the friend on tour and the partner as a person (scenes, her own story, named steps, one personality system), and how each stage was built | Before you change rival code (`src/30f-rivals.js`, the feed's rival lines, the Rivals panel), the friend on tour (`src/30g-friend.js`), the partner's scenes and story (`src/31a-partner-story.js`), Lily's personality, click and clash or the named steps (`src/30a-partner.js`) |
| `docs/coach-mode.md` | The approved coach and manager mode design and its build stages | Before you change coach mode code (`src/36a-coach.js`, `src/36b-coach-screen.js`, `src/36c-coach-mode.js`, `src/36d-coach-career.js`, `src/36e-coach-office.js`, `src/36f-coach-control.js`, `src/36g-coach-control-screen.js`, `src/36h-coach-college.js`, `src/36i-coach-college-screen.js`, `src/36j-coach-pro.js`, `src/36k-coach-pro-screen.js`) or the shared player rules and helpers it uses (`src/18-full-player.js`, `src/18a-personality.js`, `src/18b-shared-helpers.js`) |
| `docs/career-extras.md` | The proposed extras from Hoop Land ideas: richer school offers, difficulty settings, reputation feed, contests, drills, casual coed 4s | Before you build any of them |
| `docs/testing.md` | Every check: what it covers and how long it takes | You add a check, or choose which checks cover your change |
| `docs/realism.md` | Real volleyball numbers with sources, and where today's engine differs | Before you change balance numbers, the match engine's rates or the spatial model's physics |
| `docs/playing.md` | How to play the game with `npm run play` | You run or change the career playtest |
| `docs/art-style.md` | The game art's palette, sprite sizes, outline, light, poses and juice | Before you change sprites, layers, court drawing or effects |
| `docs/patch-notes.md` | The player version and patch notes, in players' words | The nightly run writes it. Read it to see what players were told |
| `docs/suggestions.md` | Findings and ideas waiting for Eli | You have findings or ideas to log |
| `docs/human-text.md` | Which game text is Eli's own words, and the lines waiting on him | The nightly run writes it. Read it before you change text it lists as Eli's |

Don't copy information from one file into another. Link to it instead.

Owner: **Eli** (GitHub `pbcreed`). Assistants propose; Eli decides. Eli isn't a programmer, so write for him in plain language.

This repo was recreated on December 5, 2026, and its pull request numbers restarted at #1. A number in a doc dated before then (for example "#12" for Key Moments work) refers to the old repo, `pbcreed/volleyball-simulator-archive`, which is kept for history only: never work there or follow its instructions.

## The game
"Bare's Volley Career" is a pixel beach-volleyball career game: Lily's career (age 12 to pro), Coach Mode (its own mode: you coach junior pairs, then a college team, then a pro pair), a Simulator and match playback. (Bare's rec career is retired until it's rebuilt on Lily's systems.) It must stay **realistic and unbiased**. It began as a training companion for Eli's real beach volleyball. The goal is a downloadable game, computer first (Windows and Mac), then phones. Personal features get removed before the public release.

## Where things are
| Path | What |
|---|---|
| `src/` | The game's source: about 30 numbered parts (page, styles, then the script by area: engine, playback, careers, screens). Edit these. Together they are one ES5 IIFE, so a `.js` part isn't a module and can't run alone. |
| `game/index.html` | The whole game as one self-contained HTML file: the `src/` parts joined, unchanged (`npm run build`). This is what ships, what the tests load and what's published. Don't edit it by hand. |
| `tests/run.js` | Runs the checks (`npm test`), or only the ones named (`npm test -- save-reload`). |
| `tests/*.js`, `tests/fixtures/*.json` | The checks (table under **Testing**) and anonymized saves from older versions. |
| `tests/play-career.js`, `tests/play-coach.js` | Play Lily's whole career (`npm run play`) and a Coach Mode career (`npm run play:coach`) through the real screens (see `docs/playing.md`). |
| `reports/nightly/` (branch `claude/nightly-playtest` only) | Nightly playtest reports, one file per night. |
| `desktop/electron/`, `desktop/tauri/` | Desktop test builds. Both load `game/index.html` unchanged. |
| `.github/workflows/` | `check.yml`: `npm test` (4 pieces, `--shard`) and the match-stats balance check (4 pieces; every count must equal the baseline), all run side by side, then one `saves` result that needs both, on pull requests, merges to `main` and by hand; a change to `.md` files only passes without the game tests. `desktop.yml`: Windows and Mac builds, by hand only. `docs-upkeep.yml`: merges docs-only pull requests and fixes `.md`-only conflicts. |
| `tools/docs-upkeep/` | The conflict fixer. Try it with `DRY_RUN=1 bash tools/docs-upkeep/fix-doc-conflicts.sh <branch>`. |
| `tools/patch-notes.js` | `npm run build` first turns `docs/patch-notes.md` into `src/10a-patch-notes.js` (the player version `GAME_VERSION`, the build line and the "What's new" list in Options). Never edit that part by hand. The player version (`0.MINOR.PATCH` until release) is separate from the internal save version (the fixtures). |
| `tools/build.js`, `tools/split.js` | `npm run build` joins `src/` into `game/index.html`. `npm run split` copies a direct edit of `game/index.html` back into `src/`. |
| `tools/code-map.js` | `npm run map -- <word>` lists sections and functions with their `src/` part and line number. Use it to find code instead of reading whole parts. |
| `tools/readability/` | Blind quiz of match clips. Re-run it after any sprite, animation or court-effect change. |
| `art/mannequin/` | The mannequin atlas, the hair, tank and shorts layers, and the tool that builds the character sheet. **Placeholder art.** |
| `art/archive/` | Old art experiments. The game loads nothing from it. |
| `tools/match-stats/`, `reports/match-stats/` | Match-stats harness (`npm run stats`): seeded headless matches across ages, levels, bodies, opponents and weather, with the committed baseline. GitHub's save check fails if any count moves: a change meant to move the numbers rewrites the baseline (`npm run stats -- --write`) in the same pull request and says why. |

The live claude.ai version (https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C) runs the same file plus a claude.ai database. Only Claude publishes there (see `CLAUDE.md`).

## How we work
1. **Never push to `main`.** Work on a branch named `<assistant>/<short-topic>` and open a pull request. Pull your branch before you push: the docs bot may have added a commit.
2. **One topic per pull request. Claim code work with a draft pull request.** Before you start, check open pull requests, drafts included. Then open a draft as soon as you have a first commit, with a title naming the area you'll touch. Mark it ready for review when it's done: drafts skip the save check.
3. **Big features: brainstorm first.** For anything bigger than a fix, lay out every option and every side, unbiased, in a pull request or issue. Build only after Eli says go. Major gameplay and balance changes always need Eli's approval.
4. **Plain-language pull requests.** Say what changes for the player first, then how it was tested. Start the description with one line saying what Eli needs to do (the nightly run builds Eli's morning digest from it):
   - `**Needs from Eli:** nothing`
   - `**Needs from Eli:** a decision: <the question, with the options>`
   - `**Needs from Eli:** a playtest: <what to try and what to look for>`
5. **Update only the docs your change makes wrong,** in the same pull request, and only in their one home:
   - something a player will notice (a new feature, a visible fix, a changed number) → a **Player-facing changes** heading in the pull request description, one plain sentence each, in players' words ("Key Rallies: you now see the block before she swings"). Write "none" for a change players won't see. Don't edit `docs/patch-notes.md`: the nightly run copies the day's merged lines into it and bumps the version
   - a decision Eli made → a **Decisions** heading in the pull request description, one line each (date, decision, Eli). Don't edit `docs/decisions.md`: the nightly run copies the day's merged **Decisions** into it.
   - a changed system, number or data shape → `docs/handoff.md` (or `docs/key-rallies-systems.md` for Key Rallies, match dice, Legend and IQ)
   - findings or ideas → `docs/suggestions.md` (author, date, version, evidence, and whether you saw it in play or read it in the source). Get Eli's approval before implementing one.

   Don't edit roadmap statuses in a pull request (unless Eli asked you to add a new item): the nightly run, or a Claude session in the Project when Eli asks, updates them from what merged. Don't touch docs that are still accurate. Every extra edit to a shared doc is a likely merge conflict.
6. **Keep GitHub Actions lean.** The repo is public, so standard runners cost nothing, but slow checks hold up merges. Start desktop builds only when Eli asks or before a release test. Don't add workflows or triggers without Eli's approval.

## Testing
Test in proportion to the change. Never delete or weaken a check to get a pass, and never skip the save check on a code change.

Every check, what it covers and how long it takes: `docs/testing.md`. A new check adds its row there.

The whole suite takes about 25 minutes on one machine; GitHub splits it into pieces that run side by side. In a cloud session the pinned Playwright may not find the preinstalled browser: link it under the folder name it expects and set `PLAYWRIGHT_BROWSERS_PATH` (for example `mkdir -p /tmp/pwb/chromium-1140/chrome-linux && ln -sf /opt/pw-browsers/chromium-*/chrome-linux64/* /tmp/pwb/chromium-1140/chrome-linux/`, then `PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb npm test`). Don't commit the changes `npm install` makes to `package-lock.json`.

| When | Run |
|---|---|
| While you work | Only the checks that cover what you're changing, for example `npm test -- stage-looks`. |
| A feature is done | Its checks plus `save-reload`. |
| Before you open or update a code pull request | The full `npm test`, once, on the final code. Don't re-run it on code that hasn't changed since it passed: report that result instead. |
| Game logic, career or screen changes | Also `npm run play -- --until-age 16` on the computer layout. For career-wide or balance changes, a full `npm run play` on both `--layout computer` and `--layout phone`, plus the seeded comparisons in `docs/handoff.md`. |
| Nightly | The nightly session's playtests, plus `npm test` if `main` changed (see **Nightly playtest**). |
| Docs only (`.md`) | No local game tests. Check that links and file names are right. GitHub's save check runs on its own. |

Reuse statistical baselines that already passed (in `docs/handoff.md` and `docs/realism.md`) instead of re-measuring them, unless your change can move them.

## Using AI time well
- Read only the `src/` parts you need: find them with `npm run map -- <word>` or a search. Read everything only when the task needs it.
- Don't re-run tests on unchanged code, and don't rewrite accurate docs.
- Keep status reports short: what changed, what was tested, what Eli needs to do.
- Keep the deep analysis for architecture, realism and complex gameplay systems. Small fixes get small write-ups.

## Who merges (Option B)
- **Docs-only pull requests (only `.md` files)** merge automatically once the save check passes. Drafts are skipped.
- **`.md`-only conflicts** are fixed automatically whenever `main` changes: `main` is merged in with both sides kept, and the pull request gets a comment. The owning assistant then pulls, removes duplicate lines and keeps the newest status. Locally, `.gitattributes` does the same.
- **Code conflicts** are never fixed automatically. The owning assistant merges `main` into its branch, fixes the conflict, and says in the pull request which side it kept.
- **Small fixes and polish while Eli is away.** Any assistant may merge its own or another assistant's pull request if the save check passes and the pull request doesn't:
  - change the save format, balance numbers or career progress,
  - add a new feature or new screen,
  - touch a decision on the "waiting on Eli" list.

  A reasonable fix that fits an approved item counts. **Art fixes** (stray pixels, colors, alignment on approved frames) count too, if they follow **Rules for the art**. New poses and new art wait for Eli.
- **Claude's nightly run** applies these rules to open pull requests, updates roadmap statuses from what merged that day, copies the **Decisions** sections of that day's merged pull requests into `docs/decisions.md` (log lines, and moves settled open questions), copies their **Player-facing changes** into `docs/patch-notes.md` under a new version (a new minor, such as 0.13.0, if anything is a new feature; a patch, such as 0.12.1, if only fixes and polish; nothing changes if no pull request had any), runs `npm run build` and sends that as a small pull request with the game's tests (with Eli's weekly text swaps under **Nightly playtest**, the only changes the nightly run makes to `src/` and `game/index.html`), lists what it merged under **While you were away** at the top of `docs/roadmap.md` (replacing the previous one), and sends Eli a short morning digest of what was merged and what's waiting on him. The digest also holds a **Daily roundup**: one plain line for each thread that finished that day, saying what it did (from the merged pull requests and the threads' final replies).
- **Everything else: Eli merges.**

## Nightly playtest
- Every night a scheduled Claude session, started fresh each night, plays two careers with different strategies (one computer, one phone) using `npm run play`, plus one 12-season Coach Mode career with `npm run play:coach` (layout and strategy alternating by night; Eli, Dec 16), and commits a plain-language report to `reports/nightly/YYYY-MM-DD.md` on the `claude/nightly-playtest` branch. It runs `npm test` only if `main` changed since the last report: GitHub already ran it on every merge.
- The script lives on `main`, so the nightly run tests the newest game. The branch holds only reports and takes `main` in before each run.
- **Human-written text, weekly** (Eli, Dec 16): each Sunday's report and digest list 5 lines of AI-written player text, each with where it shows up, for Eli to rewrite in his own words. Steps and the tracker: `docs/human-text.md`. When Eli has sent versions, the next nightly run puts them in exactly as written, in one small pull request (branch `claude/human-text-YYYY-MM-DD`: `src/` text only, `npm run build`, `docs/human-text.md` updated, `npm test -- playtest-prep build-current save-reload`) and merges it once the save check passes. Text in **Done** is Eli's: other changes keep his wording, or ask him.
- The nightly session never edits the game (`src/` or `game/index.html`), except the generated patch-notes part through `npm run build` (see above) and Eli's text swaps. Eli reads the reports and decides. Any assistant may pick up a reported bug in its own pull request.

## Rules for the code
- **Old saves must always load.** The save is `localStorage['eli-career']`. New fields need defaults (see `cleanC` and the other `clean*` functions). Never rename or remove a saved field without migration code. Add a fixture for any new save shape.
- **Edit `src/`, then run `npm run build`,** and commit both. The build only joins the parts, so there's nothing to install. If you edited `game/index.html` directly (or merged a branch that did), run `npm run split` instead. `npm test` fails while the two don't match. When a merge conflicts in both, fix it in `src/` and rebuild; never hand-merge `game/index.html`.
- **Bare's Rec Career is retired** (Eli, Dec 9; hidden and frozen since Dec 6). Its code is gone; a save that has one keeps `C.ec` exactly as saved (the save checks hold it to that). Build new features for Lily only. Bare is rebuilt later on Lily's systems.
- **Split a big part before you grow it** (Eli, Dec 16). Before adding a feature to a `src/` part over 80 KB, first split it in its own commit: move whole sections into a new numbered part next to it (for example `20-arena-drawing.js` → `20-` and `20b-`), with no other change, so `npm test` and `npm run stats` give exactly the same results. Small fixes don't need a split. Data-only parts (`19-mannequin-sheet.js`) are exempt. `npm run map -- --sizes` lists the parts over the limit.
- **ES5 only** in the game: no `let`, `const`, arrow functions, classes or template strings.
- **The shipped game is one file.** Google Fonts is the only external request allowed, and the game must still work without it.
- **No permanent explanatory text.** Use Paradox-style tooltips (`[[key]]` or `[[key|label]]`, linked to `GLOSS`). Avoid blank space.
- **Two layouts.** Everything must work on the computer layout (900 px wide and up) and the phone layout.
- **Realism.** Numbers should match real beach volleyball and training science. After any balance change, re-run the seeded career comparisons in `docs/handoff.md` and report before and after numbers.
- **Personal data never goes in the repo:** no real names of people Eli knows, his body measurements, job, school or email, and no real-life logs, weigh-ins, ratings or notes. Fixtures stay anonymized.

## Rules for the art
- **The mannequin characters are placeholder art.** The players are the mannequin atlas (`art/mannequin/`), recolored into four characters. The final art will be made by a person. Until then, assistants stack, recolor and check the layers, and never draw bodies.
- **Never draw a body from scratch.**
  - Every character body, in every pose, comes from the **universal atlas**: `art/mannequin/master-atlas.png` (with `master-atlas.json`). Its first frame (`idle-1`) is the master body.
  - "From scratch" covers drawing a fresh body, tracing another sprite, and generating a body in code, including joint-angle drawing and code-drawn figures in `game/index.html`.
- **Pose references.** When Eli supplies a stick-figure export (PNG + JSON from `tools/pose-tool/`, format in its README), match the joint positions and limb depth when you fix or create a frame.
- **Need a pose the atlas doesn't have?** Start from the closest atlas frame and edit it. Mark it as new in the pull request; Eli approves it before it joins the atlas.
- **AI-drafted poses** (Eli, 2026-12-07): a body pose may be drafted with an AI pixel tool from the closest atlas frame and cleaned up by hand. Eli approves each frame, and it is marked as AI-drafted in `master-atlas.json` (see `docs/art-style.md`).
- **Clothes, hair and gear are layers on top of atlas bodies,** in the template colors from the atlas README. They never change the body outline.
- **Body shape changes are made once, in the atlas** (build, proportions, head). Never for one frame, feature or character.
- **Old sprites stay for now.** The classic code-drawn sprites stay as the "classic" Characters setting (Visuals) and the fallback, and still draw the referee, fans and look previews. Don't add new ones or redraw them.
