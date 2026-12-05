# AGENTS.md: shared rules for every AI working on this repo

These are the rules for Claude, ChatGPT/Codex and any other assistant here. Read this file in full before every task. It holds rules only. The rest of the shared context lives in `docs/`:

| File | Read it when |
|---|---|
| `docs/decisions.md` | Before you propose or brainstorm anything: what's settled, what's open, and the decision log |
| `docs/work-in-progress.md` | Before you start: who is working on what. Claim your area there |
| `docs/roadmap.md` | You're picking what to do next, or a pull request merged and its status needs updating |
| `docs/handoff.md` | Before you change game logic: systems, data model, balance tables and tuning knobs |
| `docs/suggestions.md` | You have playtest findings, ideas or design questions for Eli |
| `docs/playing.md` | You want to play the game yourself with `npm run play` |
| `docs/key-rallies.md` | Before you touch the match engine, coaching, the Simulator, playback or replays: the approved Key Rallies design (replaces Key Moments), the engine audit and the phased plan |

Owner: **Eli** (GitHub `pbcreed`). Assistants propose; Eli decides. Eli isn't a programmer, so write for him in plain language.

## The game
"Eli's Volley Career" is a pixel beach-volleyball career game with four parts:
- Clover's career, from age 12 to pro
- Eli's rec career
- a Simulator
- match playback

It must stay **realistic**. It began as a training companion for Eli's real beach volleyball.

The goal is a downloadable game, computer first (Windows and Mac), then phones. Personal features get removed before the public release.

## Where things are
| Path | What |
|---|---|
| `game/index.html` | The whole game: one self-contained HTML file, ES5, a single IIFE. Source of truth. |
| `tests/save-reload.js`, `tests/fixtures/*.json` | Save-compatibility check, and anonymized saves from older versions. |
| `tests/play-career.js` | Plays Clover's whole career (age 12 to retirement) through the real screens. How to run it: `docs/playing.md`. |
| `reports/nightly/` (branch `claude/nightly-playtest` only) | Nightly playtest reports: bugs found and suggested features, one file per night. |
| `desktop/electron/`, `desktop/tauri/` | Desktop test builds. Both load `game/index.html` unchanged. |
| `.github/workflows/` | `check.yml` runs the save check once per change: on pull requests, on merges to `main`, and when started by hand (`docs-upkeep.yml` does this). `desktop.yml` builds Windows and Mac downloads only when someone presses "Run workflow". `docs-upkeep.yml` runs after each save check (merges docs-only pull requests) and on every change to `main` (fixes `.md`-only conflicts). |
| `tools/docs-upkeep/` | The conflict fixer. Try it with `DRY_RUN=1 bash tools/docs-upkeep/fix-doc-conflicts.sh <branch>`. |
| `art/mannequin/` | The mannequin atlas, ChatGPT's hair, tank and shorts layers, and the tool that builds the game's character sheet. **Placeholder art.** |
| `art/archive/` | Old art experiments (pilot batches, reviews, the code-drawn 16-bit option, old sprite kits). The game loads nothing from it. |
| `tools/readability/` | Blind quiz of match clips. Re-run it after any sprite, animation or court-effect change. |

The live claude.ai version (https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C) runs the same file plus a claude.ai database. Only Claude publishes there.

## How we work
1. **Never push to `main`.**
   - Work on a branch named `<assistant>/<short-topic>`, then open a pull request.
   - Pull your branch before you push. The docs bot may have added a commit.
2. **One topic per pull request.** Check open pull requests and `docs/work-in-progress.md` first, and claim your area there.
3. **Big features: brainstorm first.**
   - For anything bigger than a fix, lay out the options and trade-offs in a pull request or issue.
   - Give every option and every side, unbiased.
   - Build only after Eli says go.
4. **The save check must pass.** Run `npm install` and `npm test` locally when you can. Red means don't merge. If you changed game logic or screens, also run `npm run play -- --until-age 16` (or a full `npm run play`) and report the result.
5. **Plain-language pull requests.** Say what changes for the player first, then how it was tested.
6. **Keep the docs current without being asked.** Every pull request updates the docs it affects:
   - roadmap status
   - `docs/decisions.md`
   - your row in `docs/work-in-progress.md`
   - `docs/handoff.md` for any changed system, number or data shape
   - `docs/suggestions.md`
7. **Start every pull request description with one line saying what Eli needs to do.** Use one of these forms:
   - `**Needs from Eli:** nothing`
   - `**Needs from Eli:** a decision: <the question, with the options>`
   - `**Needs from Eli:** a playtest: <what to try and what to look for>`

   Update the line if it changes. Claude's nightly run builds Eli's morning digest from these lines.
8. **GitHub Actions minutes cost money.** The repo has a small free allowance, and Mac minutes count about 10 times Linux minutes.
   - Start desktop builds (`desktop.yml`) only when Eli asks or before a release test.
   - Don't add workflows or triggers without Eli's approval.
9. **Suggestions go in `docs/suggestions.md`.** Each entry includes the author, date, version, evidence and status. Say whether you observed it in play or read it in the source. Get Eli's approval before implementing.

## Who merges (Option B)
- **Docs-only pull requests (only `.md` files)** merge automatically once the save check passes. Drafts are skipped.
- **`.md`-only conflicts** are fixed automatically whenever `main` changes. Both sides are kept, and a comment is left on the pull request. The owning assistant then pulls, removes duplicate lines and keeps the newest status. Locally, `.gitattributes` does the same.
- **Code conflicts** are never resolved automatically. The owning assistant merges `main` into its branch, fixes the conflict, and says in the pull request which side it kept.
- **Small fixes and polish while Eli is away.** An assistant may merge its own pull request, or another assistant's, if the save check passes and the pull request doesn't:
  - change the save format, balance numbers or career progress,
  - add a new feature or new screen,
  - touch a decision on the "waiting on Eli" list.

  Use judgment on everything else. A reasonable fix that fits an approved item counts.
- **Art fixes** (stray pixels, colors, alignment on approved frames) count as small fixes if they follow **Rules for the art**. New poses and new art wait for Eli.
- **Claude's nightly run** applies these rules to every open pull request. It lists everything merged under **While you were away** at the top of `docs/roadmap.md`. Then it sends Eli a **morning digest**: what was merged and published, and each decision or playtest waiting on him, in plain words. Eli answers in chat, so he doesn't need to open GitHub.
- **Everything else: Eli merges.**

| Who | Branch | Area | Status |
|---|---|---|---|
| Codex | `codex/touch-coaching-prototypes` | Standalone coaching prototypes for the remaining touches | Ready for playtest review |
| Codex | `codex/phone-career-controls` | Phone career dashboard controls | Tested, awaiting review |
| Codex | `codex/key-moments-polish` | Key Moments opportunity gates and coached highlights | In playtest review |
| Codex | `codex/defer-measurement-sheet` | Legacy measurements during watched matches | Tested, awaiting review |
| Codex | `codex/reference-screenshots` | Reference captures in `docs/screenshots` | Captured, awaiting review |

## Decision log
Newest first. One line each: date, decision, who decided.
- 2026-12-04: Save check runs once per change with a cached test browser; desktop builds run only on request; to stay within GitHub's free Actions allowance. Eli.
- 2026-12-04: Setting frames are side-on like every other pose. Eli.
- 2026-12-04: The mannequin atlas is placeholder art: four recolored characters in matches, classic sprites kept as a setting. Final art will be human-made. Assistants still never draw bodies. Matches with Eli, and Eli's screens, stay classic. Eli.
- 2026-12-03: Reserve Key Moments for strong opportunities, once per skill per player per match. Highlight player-coached plays. Eli.
- 2026-12-03: Include hitting in Key Moments and give great digs a contact highlight. Eli.
- 2026-12-03: Reward manually played Key Moments with a small contact advantage and distinct feedback for the actual outcome. Eli.
- 2026-12-02: Playtest Key Moments for serve targets and blocks. Use wheel text color to indicate the suggested choice. Eli.
- 2026-12-02: Outline both serve receivers and keep setting to the technique. Use the first ten points to scout and reveal the incoming shot on digs only when Reading beats Hit. Eli.
- 2026-12-02: Test untimed coaching and per-touch delegation in Simulator doubles. Keep serve receive automatic and offer serve targets. Eli.
- 2026-12-02: Start manual coaching with block calls in Simulator doubles. Use Block skill and the current set to inform the blocker’s read. Eli.
- 2026-12-02: Use `docs/suggestions.md` as the shared log for proposed feedback. Eli.
- 2026-12-02: Body measurements are asked only when a career starts (or once, the first time an older career is opened), never on launch. Eli.
- 2026-12-02: Save files can be exported and imported (Options > Save file). Eli.
- 2026-12-02: Moved the code to GitHub (`pbcreed/volleyball-simulator`), private. Shared guide is this file. Eli.
- 2026-12-02: Computer download first. Eli.
- 2026-12-02: v107 UI overhaul shipped. Eli.
## Nightly playtest
- Every night a scheduled Claude session plays two careers with different strategies (one computer, one phone) using `npm run play`, runs `npm test`, and commits a plain-language report to `reports/nightly/YYYY-MM-DD.md` on the `claude/nightly-playtest` branch.
- The script lives on `main`, so the nightly run always tests the newest game. The branch holds only the reports and takes `main` in before each run.
- The nightly session never edits `game/index.html`. Eli reads the reports and decides; any assistant may pick up a reported bug in its own pull request.

## Rules for the code
- Never commit real names of people Eli knows, his body measurements, his job or school, or his email address.
- **Old saves must always load.**
  - The save is `localStorage['eli-career']`.
  - New fields need defaults (see `cleanC` and the other `clean*` functions).
  - Never rename or remove a saved field without migration code.
  - Add a fixture for any new save shape.
- **ES5 only** in `game/index.html`: no `let`, `const`, arrow functions, classes or template strings. No build step.
- **One file** for now. Google Fonts is the only external request allowed, and the game must still work without it.
- **No permanent explanatory text.** Use Paradox-style tooltips (`[[key]]` or `[[key|label]]`, linked to `GLOSS`). Avoid blank space.
- **Two layouts.** Test both the computer layout (900 px wide and up) and the phone layout.
- **Realism.** Numbers should match real beach volleyball and training science. After any balance change, re-run the seeded career comparisons in `docs/handoff.md` and report before and after numbers.
- **Never commit personal data.** That covers real-life logs, weigh-ins, ratings, notes and real people's names.

## Rules for the art
- **The mannequin characters are placeholder art.** The players in the game are the mannequin atlas (`art/mannequin/`), recolored into four characters. The final art will be made by a person. Until then, assistants keep stacking, recoloring and checking the layers, and still never draw bodies.
- **Never draw a body from scratch.**
  - **Where bodies come from:** every character body, in every pose, comes from the **universal atlas**. That is the approved master body and the pose frames built from it.
  - **Where the atlas lives:** `art/mannequin/master-atlas.png` (with `master-atlas.json`). Its first frame (`idle-1`) is the master body. The pilot batches it was built from are in `art/archive/chatgpt-pilot/`.
  - **What "from scratch" covers:** drawing a fresh body, tracing another sprite, and generating a body in code. Code generation includes joint-angle drawing and code-drawn figures in `game/index.html`.
- **Need a pose the atlas doesn't have?** Start from the closest atlas frame and edit it. Mark it as new in the pull request, and Eli approves it before it joins the atlas.
- **Clothes, hair and gear are layers drawn on top of atlas bodies,** in the template colors from the atlas README. They never change the body outline underneath.
- **Body shape changes are made once, in the atlas.** That covers build, proportions and the head. Never change them for one frame, one feature or one character.
- **Old sprites stay for now.** The classic code-drawn sprites stay in `game/index.html` as the "classic" Characters setting (Visuals) and the fallback, and still draw the referee, fans and look previews. Don't add new ones or redraw them.

