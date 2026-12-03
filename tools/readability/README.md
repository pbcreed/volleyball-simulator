# Readability test

A blind quiz that checks whether players can tell actions apart at normal match size and speed. It answers the question from the suggestions log: can you tell a block, a roll shot and a scramble dig apart without reading the play-by-play?

Use it before and after any change to sprites, animations, ball flight or on-court effects, including final art (R6 in `docs/roadmap.md`).

## How it works

`capture.js` plays seeded beach-doubles Simulator matches in Chromium at the computer size (1440 × 900, where the court shows at 978 × 489). It picks attacks that end in one of four outcomes, replays each rally at 1×, and records the court canvas from 1.4 s before that attack to 1.3 s after it.

| Answer | Taken from the match record |
|---|---|
| Block | the next contact is `block`, a stuff by the blocker's hands |
| Roll shot | `dir: 'roll'` and the next contact is a clean `kill` |
| Scramble dig | the next contact is a `dig` with `dive: true` |
| Something else | clean kills from hard spikes (line, cross, middle) and cut or poke shots |

Rallies where the ball came off a block or a defender (`tool`, `tch`, `touch`) and close line calls are left out, so each clip has one clear answer.

**Round 1 (helpers off)** hides shot tags, trail and halo colors, speech bubbles, the IN!/OUT banner and the cartoon "?" over a confused player. Bodies, ball flight, ball spin, sand, dust and shake stay. The blocker's number card stays because real blockers signal behind their backs. **Round 2 (helpers on)** uses different rallies with everything on, plus the ticker line shown under the court. The REPLAY badge is hidden in both rounds because it only appears because of how the clips are recorded.

The game file is not changed. Test-only edits are made to an in-memory copy, and the script stops if any edit no longer matches exactly once.

`build.js` copies the clips under neutral names (`c01.mp4` …) and writes `out/site/index.html` from `quiz.html`.

## Run it

```
node tools/readability/capture.js --per 5     # 5 clips per answer per round, 40 in all, about 30 min
node tools/readability/build.js
```

Open `tools/readability/out/site/index.html` through any local web server, or ask Claude to publish it. `out/` is not committed.

## Scoring

A kind passes at 4 of 5 (80%). The results show both rounds, the gap between them (how much the helpers carry), what each kind was mistaken for, and a text summary listing every clip's seed and rally so misses can be traced.

## Not covered yet

- Phone size (second priority).
- Soft block touches that stay in play, tool shots off the block, and fours or sixes.
- Clips use v107's Simulator engine without coaching. Re-capture after touch coaching changes how contacts look.
