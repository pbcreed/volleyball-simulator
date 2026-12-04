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
| `tests/save-reload.js` | Save-compatibility check (Playwright). |
| `art/volley-character/` | Source pack for the 16-bit characters (reference; the game draws them itself). |
| `docs/sprites.md` | How to edit the 16-bit characters: letter codes, PNG colors, pose angles. Read it before touching sprite art. |
| `tools/` | `sprite-sheet.js` saves sprite-gallery pictures; `sprite-png.js` turns hairstyles, headwear and faces into PNGs and back. |
| `art/chatgpt-pilot/` | ChatGPT sprite pilot: mannequins, ChatGPT sheets, and the tools that check and stack them. Not used by the game yet. `RULES.md` there is the rulebook for all new character art. |
| `tests/fixtures/*.json` | Saved careers from older versions, used by the check. Anonymized. Add one whenever the save format changes. |
| `desktop/electron/`, `desktop/tauri/` | Desktop wrappers (test builds). Both load `game/index.html` unchanged. |
| `.github/workflows/` | `check.yml` runs the save check on every push. `desktop.yml` builds Windows and Mac downloads (from a branch, run it by hand; it posts to its own `test-builds-<branch>` pre-release). |

The live claude.ai version is at https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C. Only Claude can publish there. It runs the same file plus a claude.ai database for saves and the real-life sync.

## How we work
1. **Never push to `main`.** Work on a branch named `<assistant>/<short-topic>` (for example `chatgpt/serve-tooltips` or `claude/save-export`), then open a pull request. Eli merges.
2. **One topic per pull request.** `game/index.html` is one big file, so two assistants editing it at once will conflict. Before starting, check open pull requests and the **Work in progress** table below. Claim your area there.
3. **Big features: brainstorm first, build later.** For anything bigger than a fix, open a pull request or issue that lays out the options and trade-offs. Don't build until Eli says go. Eli is an analyzer: give every option and every side, unbiased.
4. **The save check must pass.** Run `npm install` then `npm test` locally if you can; GitHub runs it on every push anyway. A red check means don't merge.
5. **Describe changes in plain language.** Eli isn't a programmer. Pull request descriptions say what changes for the player, then how it was tested.
6. **Update the handoff.** If you change a system, number or data shape, update `docs/handoff.md` in the same pull request.
7. **Record proposed feedback in `docs/suggestions.md`.** Claude, Codex, and other assistants should add their playtest findings, improvement ideas, and design questions there. Include the author, date, game version when relevant, supporting evidence, and review status. Distinguish observed behavior from findings based on reading the source. Update the existing entry when Eli decides. Get Eli's approval before implementing a proposal.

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

## Work in progress
Claim a row before starting; remove it when your pull request merges.

| Who | Branch | Area | Status |
|---|---|---|---|
| Codex | `codex/phone-career-controls` | Phone career dashboard controls | Tested, awaiting review |
| Codex | `codex/defer-measurement-sheet` | Legacy measurements during watched matches | Tested, awaiting review |
| Codex | `codex/reference-screenshots` | Reference captures in `docs/screenshots` | Captured, awaiting review |
| Claude | `claude/upbeat-johnson-y143zo` | 16-bit characters test (`sprite()`, wardrobe previews, Visuals), sprite gallery and tools; ChatGPT sprite pilot (`art/chatgpt-pilot/`): master atlas, an engine-driven rally simulation, and the atlas test in the match view (Visuals > Characters) | Test built; pilot: all pose batches 1–8 approved |

## Decision log
Newest first. One line each: date, decision, who decided.
- 2026-12-04: Body edits to approved poses: eyes on the front-facing heads (set, set finish, jump); hand separated from the knee in hands-on-knees. Eli.
- 2026-12-04: Retire the brushing-sand, dejected, holding-a-sign and celebration frames from the atlas (too little detail fits). After a dive the player just gets up and walks back. Eli.
- 2026-12-04: Clover's character look is 4.png (`art/chatgpt-pilot/chatgpt-sprite-4.png`): ponytail with a red scrunchie, red tank, navy shorts. Eli.
- 2026-12-03: Put the master atlas into the game's match view as a test: Visuals > Characters > atlas (test). 16-bit stays the default. Eli.
- 2026-12-03: The jumping celebration reuses the turned jump (both arms up, fists). Eli.
- 2026-12-03: The jump frame is a two-foot vertical jump, turned toward the camera like the set finish (both arms up would hide the head in a side view). Eli.
- 2026-12-03: Character art follows `art/chatgpt-pilot/RULES.md` (strict, close and free tiers). The bases don't need to match 4.png pixel for pixel; it is a style reference. Eli.
- 2026-12-03: ChatGPT sprites will have body classes (height and build), ages (kid and adult) and male and female bodies. Start with a sharply reduced set of poses and wardrobe, and grow it once the pipeline works. The re-mastered pose sheet (`art/chatgpt-pilot/poses-on-4png-master.png`) is the master. Eli.
- 2026-12-03: Two sizes of character art: small match sprites (32 px tall) and detailed portrait icons (scoreboard faces, career avatar, wardrobe). Eli.
- 2026-12-03: ChatGPT draws the characters as layers (body, top, shorts, hair) that the game stacks and recolors; piloting first. The set frames turn toward the camera. Eli.
- 2026-12-03: Sprite editing kit: an in-game sprite gallery (Options), PNG export/import for hair, headwear and faces, and `docs/sprites.md`. Eli.
- 2026-12-03: 16-bit characters test: Visuals toggle (16-bit by default), every wardrobe option redrawn, real height and build, all players everywhere; the referee and crowd stay classic. Eli.
- 2026-12-02: Use `docs/suggestions.md` as the shared log for proposed feedback. Eli.
- 2026-12-02: Body measurements are asked only when a career starts (or once, the first time an older career is opened), never on launch. Eli.
- 2026-12-02: Save files can be exported and imported (Options > Save file). Eli.
- 2026-12-02: Moved the code to GitHub (`pbcreed/volleyball-simulator`), private. Shared guide is this file. Eli.
- 2026-12-02: Computer download first. Eli.
- 2026-12-02: v107 UI overhaul shipped. Eli.
