# Work in progress

Check this table and the open pull requests before you start, then claim your area by adding a row. Remove your row in the pull request that finishes the work.
Two rows touching the same part of `game/index.html` means wait or coordinate through the pull requests.

| Who | Branch | Area | Status |
|---|---|---|---|
| Claude | `claude/serene-edison-025x6c`, `claude/key-rallies-*` | Key Rallies (`docs/key-rallies.md`), all steps. Now: K0 (K0a the match-stats harness in `tools/match-stats/`; K0b the match context, seeds and playback dice in `game/index.html`; K0c the realism sheet and gap report). Later steps touch the match engine, coaching, playback and replays in `game/index.html` | K0a: open PR |
| Claude | `claude/court-zoom-out` | Match camera zoomed out on the court floor (`proj` in `game/index.html`) | Open PR, Eli merges |
| Claude | `claude/highlights` | Highlights (P5a–P5c first version): recording Clover's best rallies per era, replay in the Stadium, Career > Highlights, Coach's Corner. Touches `cmAfterMatch`, the Career screen, the result screen, Options > Save file, and adds one replay entry point next to `replayRally` | Open PR, awaiting Eli's playtest |
| Claude | `claude/serene-edison-025x6c` | Key Rallies (`docs/key-rallies.md`), all steps. Now: design record and Eli's answers (docs only, #6). Next: KM, then K0. Will touch the match engine, coaching, playback and replays in `game/index.html` | Open PR #6 |
| Claude | `claude/serene-edison-025x6c` | Key Rallies (`docs/key-rallies.md`), all steps. Now: KM (remove Key Moments' manual bonus and suggestions: the rally engine's serve and attack resolution, the coaching panel, `tests/block-coaching.js`). Next: K0. Will touch the match engine, coaching, playback and replays in `game/index.html` | KM: open PR, Eli merges |

