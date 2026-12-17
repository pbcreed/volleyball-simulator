# Patch notes

The player version and what changed, in players' words. Newest first. `npm run build` turns this file into the game's version, its "What's new" list and the build line in Options (`tools/patch-notes.js`).

Version: `0.MINOR.PATCH` until release. A new minor (0.13.0) is a batch of new features; a patch (0.12.1) is only fixes and polish. The version is separate from the internal save version (the fixtures, `v136`).

Who edits: the nightly run, from the **Player-facing changes** heading of every pull request merged since the last run (`AGENTS.md`, rule 5). Pull requests don't edit this file. Format: `## x.y.z · Month D YYYY`, then `- ` lines. Keep each line to one plain sentence about what the player sees.

## 0.12.0 · Dec 14 2026
- Coach Mode is now its own game mode with its own world: sign junior players, pair them up, train them, watch their matches and talk to them at time-outs.
- Coach Mode grows into a career: levels, reputation, money, season goals and a club director job, plus a match-day center that can run several pairs at once.
- Key Rallies: you now see the block before she swings, so a sure read still has to be played out.
- Key Rallies: smoother screens in live steps and replays, and every point ends with a whistle, score and card.
- Key Rallies: world players keep their habits and show volleyball tells, and your partner calls the open shot.
- Playable drills in Lily's career: five perfect reps speed up that skill's week.
- Match balance re-tune: youth fields are a little softer on Lily, and pro attacks land closer to real beach numbers.

## 0.11.0 · Dec 10 2026
- Lily's career now runs on a day-by-day clock, with a live score box for her matches.
- Choose a partner from any player in the world, with personalities that click or clash.
- A first-five-minutes guide for new careers, and a Feedback button in Options.
