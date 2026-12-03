# AGENTS.md: shared guide for every AI working on this repo

This file is the shared rulebook for Claude, ChatGPT/Codex, and any other assistant working here. Read it in full before every task. If you change a rule, settle a decision, or start or finish work, update this file in the same pull request. That's how the assistants stay in sync without talking to each other.

Owner: **Eli** (GitHub `pbcreed`). Eli makes every decision. Assistants propose; Eli decides.

## What this is
"Eli's Volley Career" is a pixel beach-volleyball career game: Clover's career (age 12 to pro), Eli's rec career, a Simulator, and match playback. It must stay **realistic**. It started as a training companion for Eli's real beach volleyball, so the sports science matters as much as the fun.

**Long-term goal:** a downloadable game anyone can play, starting with computers (Windows and Mac) and then phones. Personal features (real-life sync, Eli's own body numbers, the Quest Log link) will be removed or made generic before the public release.

## Where things are
| Path | What |
|---|---|
| `game/index.html` | The whole game: one self-contained HTML file, ES5, a single IIFE. This is the source of truth. |
| `docs/handoff.md` | Technical handoff: systems, data model, balance tables, tuning knobs. Read it before changing game logic. |
| `docs/suggestions.md` | Shared feedback log for playtest findings, proposals, and design questions awaiting Eli's review. |
| `docs/roadmap.md` | What's planned, in order, who does each item, and the decisions waiting on Eli. Update an item's status when its pull request merges. |
| `tests/save-reload.js` | Save-compatibility check (Playwright). |
| `tests/fixtures/*.json` | Saved careers from older versions, used by the check. Anonymized. Add one whenever the save format changes. |
| `desktop/electron/`, `desktop/tauri/` | Desktop wrappers (test builds). Both load `game/index.html` unchanged. |
| `.github/workflows/` | `check.yml` runs the save check on every push. `desktop.yml` builds Windows and Mac downloads. `docs-upkeep.yml` merges docs-only pull requests and fixes `.md`-only conflicts (see **Who merges**). |
| `tools/docs-upkeep/` | The conflict-fixing script that `docs-upkeep.yml` runs. Try it locally with `DRY_RUN=1 bash tools/docs-upkeep/fix-doc-conflicts.sh <branch>`. |
| `tools/readability/` | Readability test: a blind quiz of real match clips (block, roll shot, scramble dig) with helpers off and on. Re-run it after any sprite, animation or court-effect change. See its README. |

The live claude.ai version is at https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C. Only Claude can publish there. It runs the same file plus a claude.ai database for saves and the real-life sync.

## How we work
1. **Never push to `main`.** Work on a branch named `<assistant>/<short-topic>` (for example `chatgpt/serve-tooltips` or `claude/save-export`), then open a pull request. Merging follows **Who merges** below. **Pull your branch before you push.** The docs bot may have added a commit to it.
2. **One topic per pull request.** `game/index.html` is one big file, so two assistants editing it at once will conflict. Before starting, check open pull requests and the **Work in progress** table below. Claim your area there.
3. **Big features: brainstorm first, build later.** For anything bigger than a fix, open a pull request or issue that lays out the options and trade-offs. Don't build until Eli says go. Eli is an analyzer: give every option and every side, unbiased.
4. **The save check must pass.** Run `npm install` then `npm test` locally if you can; GitHub runs it on every push anyway. A red check means don't merge.
5. **Describe changes in plain language.** Eli isn't a programmer. Pull request descriptions say what changes for the player, then how it was tested.
6. **Update the handoff.** If you change a system, number or data shape, update `docs/handoff.md` in the same pull request.
7. **Record proposed feedback in `docs/suggestions.md`.** Claude, Codex, and other assistants should add their playtest findings, improvement ideas, and design questions there. Include the author, date, game version when relevant, supporting evidence, and review status. Distinguish observed behavior from findings based on reading the source. Update the existing entry when Eli decides. Get Eli's approval before implementing a proposal.
8. **Keep the docs current without being asked.** Every pull request updates the docs it affects in the same change: the `docs/roadmap.md` status, the decision log and Work in progress table here, `docs/handoff.md`, and `docs/suggestions.md`. Never leave a doc update for "later".

## Who merges (Option B, decided by Eli 2026-12-03)
- **Docs-only pull requests (only `.md` files) merge automatically** once the save check passes. `.github/workflows/docs-upkeep.yml` does this. Drafts are skipped.
- **`.md` conflicts are fixed automatically.** Whenever `main` changes, the same workflow merges `main` into every open pull request whose only conflicts are in `.md` files. It keeps both sides and leaves a comment on the pull request. After that, the owning assistant pulls, removes duplicate lines and keeps the newest status. Locally, `.gitattributes` does the same (`*.md merge=union`).
- **Code conflicts are never resolved automatically.** The workflow comments on the pull request instead. The owning assistant merges `main` into its branch, fixes the conflict, and says in the pull request which side it kept.
- **Small fixes while Eli is away.** An assistant may merge its own pull request if:
  - the save check passes,
  - it fixes a bug in an item Eli already approved,
  - it stays in the assistant's own area,
  - it doesn't change the save format, balance numbers or career progress.

  List what you merged under **While you were away** at the top of `docs/roadmap.md`.
- **Everything else: Eli merges.**

## Rules for the code
- **Old saves must always load.** The career save is `localStorage['eli-career']`. New fields need defaults when missing (see `cleanC` and the other `clean*` functions). Never rename or remove a saved field without migration code. Add a fixture for any new save shape.
- **ES5 only** in `game/index.html` (no `let`, `const`, arrow functions, classes or template strings). It must run with no build step.
- **Keep it one file** for now. External requests are limited to Google Fonts, and the game must still work without them.
- **No permanent explanatory text.** Use Paradox-style tooltips: `[[key]]` / `[[key|label]]` link to the `GLOSS` glossary. Avoid blank space.
- **Two layouts.** Computer (900 px wide and up) and phone. Test both.
- **Realism.** Numbers should match real beach volleyball and training science. If you change balance, re-run the seeded career comparisons described in `docs/handoff.md` and report before/after numbers.
- **Never commit personal data.** No real-life logs, weigh-ins, game ratings, notes, or real people's names. Fixtures stay anonymized.

## Settled decisions (don't reopen without Eli)
- Strategy-game UI (option B) with a "living layer"; separate phone layout; Football Manager-style Continue; nested tooltips; inbox plus a one-line ticker (no pop-ups).
- Clover's career and Eli's career are separate sections reached from the main menu.
- Idle Tour is hidden.
- Training is measured in hours with diminishing returns; body traits (height, reach = 1.33 × height, vertical, strength, speed, conditioning) are real stats.
- Specializations: 11 specs, tiers I to III.
- The code lives on GitHub; the live claude.ai page keeps running for Eli until the downloadable version replaces it.
- Downloadable game, computer first (Windows and Mac).
- Personal features will be removed for the public release.

## Open questions (Eli hasn't decided)
- Desktop wrapper: Electron (bigger download, the usual route to Steam) or Tauri (small download, uses each system's own browser engine). Test builds of both exist for comparison.
- Public name for the game.
- Where to publish (itch.io, Steam, both) and whether it's free or paid.
- Whether a generic "log your real training" mode stays in the public version.
- App signing (removes "unknown developer" warnings; needs paid developer accounts).
- Bundling the fonts so offline play looks identical.
- Final art for the public release: commission a pixel artist, buy an asset pack, or Eli draws it. Sprites are code-drawn today. See R6 in `docs/roadmap.md`.

## Work in progress
Claim a row before starting; remove it when your pull request merges.

| Who | Branch | Area | Status |
|---|---|---|---|
| Codex | `codex/touch-coaching-prototypes` | Standalone coaching prototypes for the remaining touches | Ready for playtest review |
| Codex | `codex/phone-career-controls` | Phone career dashboard controls | Tested, awaiting review |
| Codex | `codex/tactical-block-coaching` | Simulator tactical coaching, including Key Moments and wheel recommendations | Tested, awaiting review |
| Codex | `codex/defer-measurement-sheet` | Legacy measurements during watched matches | Tested, awaiting review |
| Codex | `codex/reference-screenshots` | Reference captures in `docs/screenshots` | Captured, awaiting review |

## Decision log
Newest first. One line each: date, decision, who decided.
- 2026-12-03: Merge rules Option B: docs-only pull requests merge automatically, `.md` conflicts are fixed automatically, and assistants may merge small approved fixes while Eli is away. Docs are updated in every pull request without being asked. Eli.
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
