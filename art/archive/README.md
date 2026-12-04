# Art archive

Old art experiments, kept for reference. **The game loads nothing from this folder.** Nothing here is approved for the game unless `art/mannequin/` uses it.
Gathered on 2026-12-04 from branch `claude/upbeat-johnson-y143zo` (commit `3b71494`), which never merged to `main`. Paths inside the old tools and notes still point at their old home (`art/chatgpt-pilot/...`), so the tools won't run from here without edits.

## chatgpt-pilot/: the ChatGPT pose pilot and Clover layer work
| What | Files | What it was |
|---|---|---|
| Pilot rules and prompts | `README.md`, `RULES.md`, `CODEX-TASK.md`, `PROMPTS-*.md` | How ChatGPT drew poses and layers from the master body; the prompts sent for each batch. |
| First sprite tries | `chatgpt-sprite-3.png`, `chatgpt-sprite-4.png` | ChatGPT's early sprites. Eli approved "4.png" as the look of the master body. |
| Mannequin and layout | `mannequin-1x.png`, `mannequin-8x.png`, `layout-guide.png` | The gray mannequin and the cell guide given to ChatGPT. |
| Pose batches | `poses-batch1-v1.png` … `poses-batch8-v1.png`, `poses-batches1-3.png`, `poses-on-4png-master.png` | Every version of ChatGPT's pose batches. The approved frames became `art/mannequin/master-atlas.png`. |
| Claude's drafts and reviews | `poses-batch*-claude.png`, `poses-batches4-8-claude-preview.png`, `*-review.png`, `reviews/clover-audit-2026-12-04.md` | Claude's comparison drafts and review sheets, and the Clover layer audit. |
| Body variants | `bases-draft*.png`, `bodies/`, `poses-draft/` | 8 female body types (adult and teen, short to tall) fitted from the master. Not used: the game has one body for now. |
| Clothes pilot | `clothes-pilot-1*.png`, `pieces/top/tank/*`, `pieces/shorts/short/*`, `pieces/review-*.png` | The first clothes pilot, the assembled layer sheets, and the tank and shorts fitted to the 8 bodies. The fitted ones predate ChatGPT's last layer fixes. |
| Dressed characters | `characters/` | Clover dressed on the master and the 8 bodies, and draft female and male cast sheets. |
| Tools | `tools/` (`build-atlas.js`, `stack-layers.py`, `fit-bases.js`, `check-*.js`, `rig/`, …) | Scripts that built, checked and previewed all of the above. `art/mannequin/build-game-sheet.py` copies the stacking rules from `stack-layers.py`. |
| Rally preview | `rally-sim.html`, `engine-matches.json` | A standalone page that played recorded rallies with the atlas. |

## code-drawn-16bit/sprite16.js: the code-drawn 16-bit option
The "16-bit" Characters setting: bodies drawn in code from joint angles, every look and pose, plus the first gray atlas test. It was only on the branch above, never on `main`. Archived because AGENTS.md now rules out code-drawn bodies.

## old-sprite-kit/: the volley-character pack
| Files | What it was |
|---|---|
| `volley-character/` | A layered sprite pack (base body, arm, hair and gear layers, palettes, a ball) and the Python that rendered it. The 16-bit option ported its renderer. |
| `sprites.md` | Notes on that pack and the 16-bit renderer. |
| `sprite-sheet.js`, `sprite-png.js` | Tools that exported game sprites to sheets and PNGs. |

## Elsewhere (not copied here)
Codex's own art branches stay where they are, since Codex still owns them: `codex/mannequin-atlas-refinement` (`art/mannequin-review/`), `codex/terra-atlas-refinement` and `codex/cuter-characters` (`docs/sprite-proposals/`).
