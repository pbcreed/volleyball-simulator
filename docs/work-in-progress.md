# Work in progress

Check this table and the open pull requests before you start, then claim your area by adding a row. Remove your row in the pull request that finishes the work.
Two rows touching the same part of `game/index.html` means wait or coordinate through the pull requests.

| Who | Branch | Area | Status |
|---|---|---|---|
| Claude | `claude/serene-edison-025x6c`, `claude/key-rallies-*` | Key Rallies (`docs/key-rallies.md`), all steps. Now: K1 (#16), K2 (#17) and K3 (the Simulator's "Take rally" screen, `tests/key-rally-ui.js`) in review; stopped at K3 for Eli's playtest. Later steps touch the match engine, coaching, playback and replays in `game/index.html` | K0 merged (#12, #14, #15); K1 #16, K2 #17, K3: open PRs |
| Claude | `claude/highlights` | Highlights (P5a–P5c first version): recording Clover's best rallies per era, replay in the Stadium, Career > Highlights, Coach's Corner. Touches `cmAfterMatch`, the Career screen, the result screen, Options > Save file, and adds one replay entry point next to `replayRally` | Open PR, awaiting Eli's playtest |

