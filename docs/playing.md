# Playing the game (any assistant)
Any assistant that can run commands (Claude Code, ChatGPT/Codex, others) can play the game with `tests/play-career.js`. It opens `game/index.html` in a headless Chromium and plays like a person: it clicks only buttons that are on screen, picks partners and recruiting offers, answers story choices, learns abilities and specializations, enters every event, and retires her as a pro. It reloads the page on each birthday to check that the save comes back.

Setup (once; on ChatGPT/Codex put both lines in the environment's setup script, because the sandbox may have no internet later):
```
npm install
npx playwright install --with-deps chromium
```
Play:
```
npm run play                                   # full career, computer layout, about 5-10 minutes
npm run play -- --until-age 16                 # quick check, about 1-2 minutes
npm run play -- --layout phone                 # phone layout (uses real taps)
npm run play -- --watch key --shots out/play   # watch the first match at each level at 8x, screenshot every birthday
npm run play -- --save my-export.json          # continue a save exported from Options
npm run play -- --strategy grinder --json out/run.json   # play a different way; write a summary
```
Strategies: `balanced` (default), `skill` (Skill-focus preset), `athletic` (Athletic preset, takes the rising partner), `setonce` (a casual player who sets Balanced at 12 and never opens Train again), `grinder` (every hours row at its max, well over budget; injuries come almost every week).
It prints one line per birthday (age, level, OVR, career record) and ends with "Played through cleanly" (exit code 0), or lists the problems: page errors, a save lost on reload, or the career getting stuck (exit code 1, with a screenshot when `--shots` is set). `--seed N` changes the script's own picks; the game's dice stay random, so two runs never match exactly. Each birthday line also shows memory: the game's JavaScript data (heap, after a clean-up), the number of page elements and the save's size. Add `--no-reload` to keep one page open the whole career instead of reloading at each birthday, to see whether memory climbs over many years.

Things the script already handles, and you will meet if you drive the game yourself:
- A one-time "body measurements" sheet pops up a moment after Lily's Career opens. Answer it with `#askSkip` ("Keep the estimates").
- Story choices open in a popup (`#cmStory`) that sits over a copy of the same buttons on Home. Click the popup's buttons.
- A watched match ends on a results screen with a **Continue** button.
- New abilities: Train > Abilities gets a dot when one is ready, and each "Learn" button sits inside a folded category (`details.abcat`). Open the category first.
- The Retire button is on the Career screen (pros aged 28 and up). At 40 the game asks on Home.
- On the phone layout, use real taps. A mouse click on a phone-sized screen also hovers, which opens tooltip sheets a real phone wouldn't.
- Most buttons carry `data-act` (`cont` Continue, `enter`, `watch`, `sim`, `simall`, `partner`, `choice`, `recruit`, `specpick`, `retire`, `tab`, `trp` training presets). Prefer those over button text.

## Coach Mode (`npm run play:coach`)
`tests/play-coach.js` plays a Coach Mode career through the real screen: Start coaching, Recruit and Squad for a pair, Continue, Skip the day at a match day, Office for points and job offers. It reloads at each new season and checks the save comes back the same. The `--seed` seeds the coach's world, so the same seed and strategy play the same career (about 1 minute for 12 seasons).
```
npm run play:coach                                   # 12 seasons, computer, climber, seed 1
npm run play:coach -- --seasons 4                    # quick check
npm run play:coach -- --layout phone --strategy passive --seed 5 --json out/coach.json
```
Strategies: `climber` (spends every point, takes every job offer) and `passive` (never spends, turns every offer down). It prints one line per season (job, coach level, reputation, cash, pairs, season and career record) and ends with "Played through cleanly", or lists the problems: page errors, a save that changed on reload, or a career stuck where Continue moves nothing. With no pair (and no school or pro job), it recruits one through Recruit and Squad, cheapest pair first.
