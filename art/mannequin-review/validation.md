# Validation and unresolved issues

## Source and reproducibility

The art branch assembled the approved sheet in commit `a1cbd76`. I used its native PNG and frame manifest from `82ca919`, and cross-checked each rectangle against its original native cell. All 57 matched across six source sheets. The later pilot head `c65accc` has the same master PNG blob, `d07b911e5377f9a84f77d982eea174f1bdf9ee2d`. It also contains a separate renderer and clothed Clover studies. Draft #21 supplies an inventory and a labeled baseline proof. I used that repository proof as the labeled reference. [Approved master and rules](https://github.com/pbcreed/Volleyball-Simulator/tree/82ca919/art/chatgpt-pilot) · [Baseline review](https://github.com/pbcreed/Volleyball-Simulator/pull/21)

| Native PNG | SHA-256 |
|---|---|
| Approved source copy | `756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36` |
| Candidate | `b9ecce4b670cd9b08bf5564f718aba7d51000906032ec3fb9935e1ed44bb76e3` |

The edits were made directly on approved pixels. Each run in `pixel-edits.json` records a local x, y, the old pixels and their replacements. The symbols `.`, `o`, `d`, `s`, `m`, `h` stand for transparent, outline, deep shadow, shadow, main and highlight. Running the validator with Python and Pillow replays every edit against its stated source color and compares the entire reconstructed RGBA sheet to the delivered PNG.

```sh
python art/mannequin-review/validate.py
```

## Art checks

| Check | Result |
|---|---|
| S1–S5 · native geometry and palette | 384 × 384, 64 cells of 48 × 48, 57 populated and seven transparent. All populated cells have at least one transparent pixel inside each edge and bottom out on row 37. Five exact opaque colors, binary alpha, zero loose pixels. |
| S6–S7 · outline and facing | Reviewed outlines, overlap boundaries and facial direction against adjacent approved frames. The candidate uses the approved outline and retains the existing turned views. Left-facing figures in matches use a renderer mirror. |
| S8–S9 · layer fit and coverage | The candidate contains only the universal body. Clothing and hair fitting require their own layer pass. |
| S10–S11 · source integrity | The approved PNG was copied byte-for-byte. All 13 changed cells reconstruct from the edit record. The 44 retained cells are pixel-identical. Total of 1,660 changed pixel locations. |
| Exact 8× proof | All opaque source pixels match their entire 8 × 8 block on the labeled sheet. |
| Source branch pose checker | All 57 cells passed against the approved master. The checker also reported the last seven cells empty. Reviewed the intentional transparent space between limbs, including the folded and supporting leg in run-6. |
| Motion viewer | All 26 sequences completed a normal and quarter-speed loop. Stepped 121 entries covering all 57 distinct frames, with side-by-side nearest-neighbor canvases at 20, 24 and 32 pixels. Chromium reported zero page errors. The viewer fit a 390-pixel viewport. |

The fixed foot origin is (25, 37), measured in native cell pixels. The viewer uses the same origin at all three heights. GIFs use inspection timings and hold single-action poses between neighboring poses. Match playback uses the game's own pose cues, stride, jumps and timing.

## Real match and compatibility

The build reads `game/index.html` from base `ef17ae9`, embeds the native PNG and redirects the two player drawing calls in a separate, self-contained copy. A byte comparison confirmed the local generated game matches the captured CI build. Default rendering, unsupported heights and unknown pose cues fall back to the established renderer. Both directions share the same pixels. The test exercised mirroring and all three enabled sizes.

Each recording comes from a real randomized Simulator doubles match, with its own players and rallies. All six captures reached animated atlas draws. The capture checks that smoothing is disabled on every recorded atlas draw, that the intended height is selected, and that the page raised zero uncaught errors. The native court stills come directly from the game's 640 × 320 canvas. The recordings cover approximately 9–10 seconds each. The phone runs use touch and a mobile viewport in Chromium. [Capture run](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47262576110)

| Height | Desktop 1440 × 900 · draws / distinct cells | Phone 390 × 844 · draws / distinct cells |
|---:|---:|---:|
| 20 px | 816 / 34 | 1,580 / 18 |
| 24 px | 852 / 33 | 1,508 / 19 |
| 32 px | 780 / 20 | 1,380 / 33 |

The repository's `npm test` passed with the candidate enabled at 24 pixels in the disposable game copy. It covered new saves, minimal data, an old simulator-only save and an existing v107 Clover career on desktop and phone. The Clover desktop export/import round trip passed. Block coaching and block timing passed as well. The regular branch save check also passed. [Candidate test and quiz log](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47214566221/job/144640533505) · [Regular branch tests](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47262576259)

The repository's readability capture and site builder produced 40 clips from seeded matches with zero page errors. All 40 neutral-named clips then played to completion at 1× in Chromium. Each of the two rounds contains five blocks, five rolls, five scramble digs and five other attacks. One round hides helpers and the other includes them. The quiz is ready for a blind player to take. Its 80% per-kind threshold has no player score yet. [Download the playable quiz](https://github.com/pbcreed/Volleyball-Simulator/actions/runs/47214566221/artifacts/15780260831)

## Remaining issues

- At 20 native pixels, the hand on a poke, roll or cut can occupy only one or two visible pixels. On a 390-pixel phone the whole court is reduced further. Wrist shape alone was insufficient to identify all three reliably.
- Both teams wear the same gray mannequin body. When players overlap at the net, team and player identification relies on position and existing game cues. The candidate does not establish how well the dressed layers will fit the revised hands and feet.
- The renderer uses existing ball paths, contact effects and world coordinates at every experimental height. A hand can sit short of the effect at 20 pixels or extend past it at 32. The six recordings are gameplay samples. The pose viewer covers additional poses such as the fourth follow-through and dejection for which the current match renderer has no distinct cue.
- The room left for standing breath and the shuffle head dip comes from the approved frames. The game's own ready and stride bob can add movement. I kept the original motion where further edits would change the character's posture or need a game-timing decision.
