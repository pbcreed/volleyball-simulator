# AGENTS.md: shared rules for every AI working on this repo

Rules for Claude, ChatGPT/Codex and any other assistant. Read this file in full before every task. It holds rules only. Everything else has one home in `docs/`. Read only the files your task needs:

| File | The one place for | Read it when |
|---|---|---|
| `docs/decisions.md` | Approved decisions: settled, open, and the decision log | Before you propose or brainstorm anything |
| `docs/roadmap.md` | Priorities and status | You're choosing what to do next, or your pull request changes an item's status |
| `docs/handoff.md` | How the game's systems work: data model, balance tables, tuning knobs | Before you change game logic, in the sections your change touches |
| `docs/world.md` | The player world, world ranking, real pro tour and Lily's calendar | Before you change `src/17-world.js`, `src/30b-lily-world.js`, rankings, events or the tour |
| `docs/key-rallies.md` | The Key Rallies rules as they stand today, on one page | Before you touch the match engine, coaching, the Simulator, playback or replays |
| `docs/key-rallies-systems.md` | How the Key Rallies, match dice, Legend and Volleyball IQ systems work today, and where the key rally code lives | Before you change those systems, in the sections your change touches |
| `docs/career-clock.md` | How Lily's career runs day by day: the clock, career dice, days, the week plan, daily rules, the live score box | Before you change `src/34a-career-clock.js`, `cmWeek`, `cmStepDay` or the daily rules |
| `docs/partners.md` | The approved partner system design and its build stages | Before you change partner code, chemistry, the partner draft or the Team screen |
| `docs/rivals.md` | The approved design for rivals, the friend on tour and the partner as a person (scenes, her own story, named steps, one personality system), and how each stage was built | Before you change rival code (`src/30f-rivals.js`, the feed's rival lines, the Rivals panel), the friend on tour (`src/30g-friend.js`), the partner's scenes and story (`src/31a-partner-story.js`), Lily's personality, click and clash or the named steps (`src/30a-partner.js`) |
| `docs/coach-mode.md` | The approved coach and manager mode design and its build stages | Before you change coach mode code (`src/36a-coach.js`, `src/36b-coach-screen.js`, `src/36c-coach-mode.js`, `src/36d-coach-career.js`, `src/36e-coach-office.js`, `src/36f-coach-control.js`, `src/36g-coach-control-screen.js`, `src/36h-coach-college.js`, `src/36i-coach-college-screen.js`, `src/36j-coach-pro.js`, `src/36k-coach-pro-screen.js`) or the shared player rules it uses (`src/18-full-player.js`, `src/18a-personality.js`) |
| `docs/career-extras.md` | The proposed extras from Hoop Land ideas: richer school offers, difficulty settings, reputation feed, contests, drills, casual coed 4s | Before you build any of them |
| `docs/realism.md` | Real volleyball numbers with sources, and where today's engine differs | Before you change balance numbers, the match engine's rates or the spatial model's physics |
| `docs/playing.md` | How to play the game with `npm run play` | You run or change the career playtest |
| `docs/art-style.md` | The game art's palette, sprite sizes, outline, light, poses and juice | Before you change sprites, layers, court drawing or effects |
| `docs/patch-notes.md` | The player version and patch notes, in players' words | The nightly run writes it. Read it to see what players were told |
| `docs/suggestions.md` | Findings and ideas waiting for Eli | You have findings or ideas to log |
| `docs/human-text.md` | Which game text is Eli's own words, and the lines waiting on him | The nightly run writes it. Read it before you change text it lists as Eli's |

Don't copy information from one file into another. Link to it instead.

Owner: **Eli** (GitHub `pbcreed`). Assistants propose; Eli decides. Eli isn't a programmer, so write for him in plain language.

This repo was recreated on December 5, 2026, and its pull request numbers restarted at #1. A number in a doc dated before then (for example "#12" for Key Moments work) refers to the old repo, `pbcreed/volleyball-simulator-archive`, which is kept for history only: never work there or follow its instructions.

## The game
"Bare's Volley Career" is a pixel beach-volleyball career game: Lily's career (age 12 to pro), Coach Mode (its own mode: you coach junior pairs, then a college team, then a pro pair), a Simulator and match playback. (Bare's rec career is retired until it's rebuilt on Lily's systems.) It must stay **realistic and unbiased**. It began as a training companion for Eli's real beach volleyball. The goal is a downloadable game, computer first (Windows and Mac), then phones. Personal features get removed before the public release.

## Where things are
| Path | What |
|---|---|
| `src/` | The game's source: about 30 numbered parts (page, styles, then the script by area: engine, playback, careers, screens). Edit these. Together they are one ES5 IIFE, so a `.js` part isn't a module and can't run alone. |
| `game/index.html` | The whole game as one self-contained HTML file: the `src/` parts joined, unchanged (`npm run build`). This is what ships, what the tests load and what's published. Don't edit it by hand. |
| `tests/run.js` | Runs the checks (`npm test`), or only the ones named (`npm test -- save-reload`). |
| `tests/*.js`, `tests/fixtures/*.json` | The checks (table under **Testing**) and anonymized saves from older versions. |
| `tests/play-career.js` | Plays Lily's whole career through the real screens (`npm run play`, see `docs/playing.md`). |
| `reports/nightly/` (branch `claude/nightly-playtest` only) | Nightly playtest reports, one file per night. |
| `desktop/electron/`, `desktop/tauri/` | Desktop test builds. Both load `game/index.html` unchanged. |
| `.github/workflows/` | `check.yml`: `npm test` (3 pieces, `--shard`) and the match-stats balance check (4 pieces; every count must equal the baseline), all run side by side, then one `saves` result that needs both, on pull requests, merges to `main` and by hand; a change to `.md` files only passes without the game tests. `desktop.yml`: Windows and Mac builds, by hand only. `docs-upkeep.yml`: merges docs-only pull requests and fixes `.md`-only conflicts. |
| `tools/docs-upkeep/` | The conflict fixer. Try it with `DRY_RUN=1 bash tools/docs-upkeep/fix-doc-conflicts.sh <branch>`. |
| `tools/patch-notes.js` | `npm run build` first turns `docs/patch-notes.md` into `src/10a-patch-notes.js` (the player version `GAME_VERSION`, the build line and the "What's new" list in Options). Never edit that part by hand. The player version (`0.MINOR.PATCH` until release) is separate from the internal save version (the fixtures). |
| `tools/build.js`, `tools/split.js` | `npm run build` joins `src/` into `game/index.html`. `npm run split` copies a direct edit of `game/index.html` back into `src/`. |
| `tools/code-map.js` | `npm run map -- <word>` lists sections and functions with their `src/` part and line number. Use it to find code instead of reading whole parts. |
| `tools/readability/` | Blind quiz of match clips. Re-run it after any sprite, animation or court-effect change. |
| `art/mannequin/` | The mannequin atlas, the hair, tank and shorts layers, and the tool that builds the character sheet. **Placeholder art.** |
| `art/archive/` | Old art experiments. The game loads nothing from it. |
| `tools/match-stats/`, `reports/match-stats/` | Match-stats harness (`npm run stats`): seeded headless matches across ages, levels, bodies, opponents and weather, with the committed baseline. GitHub's save check fails if any count moves: a change meant to move the numbers rewrites the baseline (`npm run stats -- --write`) in the same pull request and says why. |

The live claude.ai version (https://claude.ai/artifact/TcVAgkJbxQByWYB9u6gA2C) runs the same file plus a claude.ai database. Only Claude publishes there (see `CLAUDE.md`).

## How we work
1. **Never push to `main`.** Work on a branch named `<assistant>/<short-topic>` and open a pull request. Pull your branch before you push: the docs bot may have added a commit.
2. **One topic per pull request. Claim code work with a draft pull request.** Before you start, check open pull requests, drafts included. Then open a draft as soon as you have a first commit, with a title naming the area you'll touch. Mark it ready for review when it's done: drafts skip the save check.
3. **Big features: brainstorm first.** For anything bigger than a fix, lay out every option and every side, unbiased, in a pull request or issue. Build only after Eli says go. Major gameplay and balance changes always need Eli's approval.
4. **Plain-language pull requests.** Say what changes for the player first, then how it was tested. Start the description with one line saying what Eli needs to do (the nightly run builds Eli's morning digest from it):
   - `**Needs from Eli:** nothing`
   - `**Needs from Eli:** a decision: <the question, with the options>`
   - `**Needs from Eli:** a playtest: <what to try and what to look for>`
5. **Update only the docs your change makes wrong,** in the same pull request, and only in their one home:
   - something a player will notice (a new feature, a visible fix, a changed number) → a **Player-facing changes** heading in the pull request description, one plain sentence each, in players' words ("Key Rallies: you now see the block before she swings"). Write "none" for a change players won't see. Don't edit `docs/patch-notes.md`: the nightly run copies the day's merged lines into it and bumps the version
   - a decision Eli made → a **Decisions** heading in the pull request description, one line each (date, decision, Eli). Don't edit `docs/decisions.md`: the nightly run copies the day's merged **Decisions** into it.
   - a changed system, number or data shape → `docs/handoff.md` (or `docs/key-rallies-systems.md` for Key Rallies, match dice, Legend and IQ)
   - findings or ideas → `docs/suggestions.md` (author, date, version, evidence, and whether you saw it in play or read it in the source). Get Eli's approval before implementing one.

   Don't edit roadmap statuses in a pull request (unless Eli asked you to add a new item): the nightly run, or a Claude session in the Project when Eli asks, updates them from what merged. Don't touch docs that are still accurate. Every extra edit to a shared doc is a likely merge conflict.
6. **Keep GitHub Actions lean.** The repo is public, so standard runners cost nothing, but slow checks hold up merges. Start desktop builds only when Eli asks or before a release test. Don't add workflows or triggers without Eli's approval.

## Testing
Test in proportion to the change. Never delete or weaken a check to get a pass, and never skip the save check on a code change.

| Check | Covers | Time (2-core machine) |
|---|---|---|
| `save-reload` | Every old save loads, reloads and survives export and import, on computer and phone, in every mode | about 25 s |
| `stage-looks` | Lily's stage looks, contrast, Train blocks and polish, the season-end look switch | about 60 s |
| `highlights` | Highlight recording, the "Lily only" rules, Coach's Corner, highlight saves | about 60 s |
| `block-timing` | The blocker's jump peaks as the ball arrives (replays rallies in real time) | about 110 s |
| `key-rally-predict` | Key rally "what if" predictions: a copy stands where she stands, never touches the real match, repeats exactly, doesn't peek, opponent answers are played | about 60 s |
| `key-rally-ui` | Key Rallies screen and replay in Simulator doubles, computer and phone | about 50 s |
| `key-rally-motion` | Key rallies play smoothly frame by frame: no jumps or impossible speeds, held decisions, no camera snaps, teammates never on top of each other, no sliding poses | about 30 s |
| `match-motion` | Watched matches play smoothly frame by frame: no jumps, runs at real sand speeds, no pose flashes, no sliding passes or sets, no ball skips | about 25 s |
| `ai-iq` | Volleyball IQ: off is exact, on is repeatable, no manual bonus, no peeking at the hidden shot | about 13 s |
| `key-rally` | Key rally decisions: copying the AI gives the AI's match, commitment, perception, her odds draw no dice and are honest, the late second move comes only on switched shots, late switches are rare | about 55 s |
| `spatial` | The hidden spatial model changes no results and obeys physics | about 2 s |
| `match-dice` | Each match uses only its own seeded dice; screens never draw game dice | about 1 s |
| `engine` | The match engine (`src/10` to `src/16a`) plays seeded matches in plain Node, no browser: identical to the balance baseline, and it never touches the page, storage or screen code | about 15 s |
| `world` | The player world (`src/17`) in plain Node: repeatable, real-looking ages and careers, the results formula agrees with the engine, upsets match the real tour, stays small | about 2 s |
| `partners` | Lily's partner rules (`src/30a`) in plain Node: one home on the world player, old saves repaired once, reading never changes the save, weekly rules unchanged, no other part reads who she is from `c.partner`, her scenes by chemistry level (in order, each told once in a career) and her own story once a year (no dice, fair answers, asked only in place of a weekly question), Lily's personality (chosen once), click and clash (where chemistry starts, how fast it moves), named steps (three a part, cut from the old effect, each told once), no rule reads a retired mood | about 2 s |
| `rivals` | Lily's rival rules (`src/30f`) in plain Node: one home on the world players, old saves repaired once (their rival pairs become earned rivalries with a person), reading never changes the save, the lifelong rival (born in her year, a ceiling near hers, kept in the world at every level), earned rivals from the record by one rule, a rival's new partner and a rivalry that cools, no lift for a person, heat (rises with meetings, cools by the week, stakes under a title, pressure capped), rivals who adapt (zero-sum, capped, her alone), the record, no other part reads who a rival is from the save | under 1 s |
| `friend` | Lily's friend on tour (`src/30g`) in plain Node: a friendship starts from the record (two meetings, her level, no clash, a click first; never her partner, a rival or a former partner after a hard split), one at a time, no dice; weeks together every third week at the same level; one skill counts as trained together by the partner rule's number and nothing stacks; one scouting note a week together up to the cap; the record across the net; how it ends; reading never changes the save, and no other part reads it from the save | about 2 s |
| `rival-story` | Rivals with a memory on screen: types on Team, a rival's History and scouting (meetings listed once, scouting notes, the pair's last 12 months), a new meeting kept after a reload, the match-day box before a rival, a former partner after a hard split and a final (nothing before an ordinary match), heat on each rival and on the match-day box with what she changed since last time, a played career where every rival match moves reputation by its stakes, former partners under Rivals only after a hard split, their names in the inbox, the friend on tour (the friendship starting, her Team panel, the match-day box, a week together in the week's numbers, kept after a reload, and one starting by itself in a played career), nothing changes the save, computer and phone | about 12 s |
| `partner-story` | The partner as a person on screen: a scene takes the place of a weekly question in her type's words with two answers and their effects, the answer builds Trust, her own story once a year with an ending in the inbox, a week with no question stays that way, Team shows scenes and her story and changes nothing, kept after a reload, named steps on Team and a line in the inbox when one is reached, Lily's personality chosen once on Team or on the start screen, draft cards show each player's type and match-up, a new partnership starts where the match-up puts it, computer and phone | about 10 s |
| `full-player` | Full players (`src/18`) in plain Node: any world player becomes a full player (sheet, ceilings, body) and back unchanged, grows by Lily's rule at her own age, a training week (skills, body, energy, injuries) by Lily's weekly rules, athletic ceilings and the talent pull toward her world curve, never touches Lily's career | under 1 s |
| `personality` | Personalities (`src/18a`) in plain Node: eight types on a ring, who a player is comes from the world's seed and her id (nothing saved, no dice; a partner picked from a draft card keeps the type her card showed), every type turns up and shows in her traits, the match-up chart is the same either way round with exactly the listed clicks and clashes, a click starts and grows chemistry above a clash | under 1 s |
| `match-resume` | A watched career match closed and reopened at any point is the same match, on computer and phone; a replay that misses its checkpoint is finished by Lily; bad match saves are dropped | about 45 s |
| `career-key-rally` | Take rally in Lily's watched career matches: three uses, XP, the Off setting, closed and reopened mid key rally is the same match and career, on computer and phone | about 15 s |
| `save-safety` | The "not saved" warning, and the newer copy wins between this device and the claude.ai account | about 10 s |
| `save-migrate` | Every old save is repaired once on load (an old save gets its player world), gets the save version, and opening a screen never changes it | about 15 s |
| `no-duplicates` | No function is declared twice in the same scope (only the last copy would run) | under 1 s |
| `build-current` | `game/index.html` is exactly the `src/` parts joined | under 1 s |
| `art-palette` | The art palette is one list (game and Aseprite copy), and every character color and ramp is on it | under 1 s |
| `first-guide` | The first-five-minutes guide shows on a new career, skips by button or Escape, never returns, and stays out of the save | about 8 s |
| `rename` | Renaming Lily's partner and rivals on Team: Escape and an empty name change nothing, the name lives on the world player and survives a reload, former partners keep their names, a renamed player plays exactly as before, computer and phone | about 6 s |
| `top-bar` | Lily's top bar on a computer: name, OVR and age, energy, health and money as icon, number and this week's change (never changes the save, a new week records the start), the season strip opens the calendar, the phone keeps its strip; the Scouting report needs a coach (none for juniors, always in college, a pro's team coach) | about 8 s |
| `wardrobe` | The Wardrobe dresses the match players: picks are what plays and survive a reload, the pro top and bottom are locked and never drawn under 18, all 48 looks stack from the sheet's layers, classic characters keep the classic Wardrobe | about 6 s |
| `career-clock` | The career clock: paused on open, days tick at the chosen speed, waits for what needs the player, plays exactly the career Continue plays, the list of stops, events wait on Saturday, Home marks today, a reload opens on the same day, the week plan keeps every hour, energy and injuries by the day, computer and phone | about 20 s |
| `career-dice` | Fixed career dice: the same career and presses give the same weeks whatever the page's own dice do, reloads and tab presses change nothing, two careers don't share dice, computer and phone | about 14 s |
| `career-live-box` | The live score box: with the clock running, Lily's match plays rally by rally in a box; it is the watched match (Watch from here opens at the same rally and score), left alone, skipped or watched it gives the same career, pausing pauses it, closing the game mid-box reopens the match there, computer and phone | about 20 s |
| `challenge` | Challenge settings: three choices each on the start screen, saved only when not Real, kept after a reload, each setting moves only its own thing in a seeded career, computer and phone | about 15 s |
| `career-extras` | Coed 4s and skills contests: never on an event week, a career that never plays them is unchanged, coed gains like doubles with more Mental and energy, ratings decide contests, once a week, kept after a reload, computer and phone | about 25 s |
| `school-offers` | Richer offer letters: scholarship, coach and teammate on every college offer, repeatable, the visit changes nothing, freshman year pays the scholarship, the teammate says yes and the coach's skills train faster, old schools unchanged, computer and phone | about 15 s |
| `reputation` | Reputation and the feed: repeatable and dice-free, finishes raise it, weekly fade with a ranking floor, sponsor and NIL money, one wildcard a season (the tour's keeps every other team's place), partner odds, fans' posts never repeat in a row, older saves get a start once, computer and phone | about 15 s |
| `coach` | Coach Mode: on the main menu with its own screen, a coach's career with its own world and no Lily, recruiting through the buttons makes a pair of two full players, the same steps on computer and phone from one seed, kept after a reload, Lily's career byte-for-byte untouched and without a Coach tab, only signed players can be paired, a week trains only the pair and repeats exactly, the pair's matches are the engine's, two seasons repeat from one seed, Start over, an older seat inside a Lily save is ended on load, the screen is Lily's frame (top bar, six tabs, inbox with the coach's news, the youth look), the clock takes the same days as the Next day button and holds while the menu is open or the game is hidden, Continue runs to the next stop, an older coach save gets an empty inbox | about 60 s |
| `coach-match-day` | Coach Mode's match days: off by default and nothing waits; on, the calendar stops at the pair's match with Watch, Skip and Skip the day; watching and skipping give the same match; a reload mid-day keeps the day; the event enters the world once, the running clock waits at the match and brings Home up, computer and phone | about 25 s |
| `coach-voice` | The coach's voice in the pair's watched matches: Timeout opens the talk and holds the match, Cancel and "No change" change nothing, an instruction keeps the rallies played and replays the rest repeatably, the talk opens by itself between sets, the record holds the match as played, computer and phone | about 25 s |
| `coach-individuals` | Coach Mode's individuals: making a coach (background, points, cap, look), the sheet's rules and multipliers, a coach without a sheet is a plain 6, Recruit shows personalities and a rating range that always holds the true rating, Squad shows chemistry, a player's page (ring, traits, skills, body, results), chemistry and morale by the weeks through the partner formula, an older coach save, Lily untouched, computer and phone from one seed | about 20 s |
| `coach-recruiting` | Coach Mode's recruiting: interest is a sum of named lines against a bar set by her standing, no dice; reputation, the attribute her type looks for, results, a watch, a pitch, a signed player she clicks or clashes with and loyalty move it; three pieces of scouting time a week; a squad of four who wait; pairing two signed players born the same year; the Recruit list, a prospect's page and Squad on computer and phone from one seed; a coach's save from before it | about 20 s |
| `coach-courts` | Coach Mode with several pairs: the coach's week is shared (even, or 60% to a pair in focus; Scouting is not), three pairs at most; every match that can be played now is a court, a result on one never changes another, the day is the same whichever finishes first; two of his own pairs meeting is one match for both; instructions are kept with the day; Play the courts moves them in step, a reload keeps each court's rally, Watch opens one from its rally while the others play on, All courts and another court, and it ends as the day Skip gives; the pair picker and Your time; older saves, computer and phone from one seed | about 40 s |
| `coach-career` | The coach's own career: levels from weeks, matches, finishes and players who improve, a point a level to spend; reputation in three steps that finishes raise and weeks fade; a weekly fee a pair, his trips, an assistant who adds coaching and leaves unpaid; season goals from the pair's standing, and a pair that leaves after two misses; the club job at Regional reputation and level 5; the record book and the players he coached; a signed player's second thoughts; no dice, repeatable, a do-nothing coach stays modest; Office, the top bar and Home, a reload and an older save, computer and phone from one seed | about 30 s |
| `coach-control` | The coach's control: nothing set gives the same weeks; Enter puts a pair in a Local or Regional event for certain and Sit out keeps it home, the field stays the same size, Nationals cannot be entered, an entry closes on Saturday; a focus moves two of a player's skill hours and leaves her partner's week alone; a Workhorse likes a full week and a Free spirit a light one; the standing match plan is what a match starts on and is locked while one waits; the scouting report grows with Scouting; talks land by type once every four weeks; promises kept and broken; no dice; Train, Calendar, a player's page, Recruit's order and a waiting court, a reload and an older save, computer and phone from one seed | about 30 s |
| `coach-college` | The college jobs: a private coach has none of it; offers by reputation and level from a school that fits; an assistant has two of the school's pairs, a salary and no goal; a head coach has every pair, two assistants and a goal in dual wins; duals in weeks 8 to 16 with an odd number of courts, the same dual stopped for or not, never in the world's results; a swap keeps each player's sheet and state; recruits arrive at the turn of the season and the school stays its size; a goal met, missed, and let go after two misses with nobody left half-coached; repeatable; making a coach who starts in college, Home, Squad, Recruit, Calendar, Office and a dual's match day, a reload and an older save, computer and phone from one seed | about 30 s |
| `coach-pro` | The pro pair coach: a coach below the tour has none of it; a pro pair asks at reputation 65 and level 14, from where his reputation fits; one pair, a retainer by its place on the tour and a tenth of its prize money; the pair plays the real tour by its own entry list, the same event stopped for or not, and the world's results see it; a tour event can be sat out but not entered; a pro plays at her rating at energy 75 and juniors keep their rule; a goal met, missed, and the pair hires another coach after two misses; a better pair asks only from well above; repeatable; making a coach who starts on the tour, Home, Recruit, Calendar, Office and a tour match day, a reload and an older save, computer and phone from one seed | about 40 s |
| `playtest-prep` | No real brand names in game text, old saves get the new names, tester view hides personal features and changes no save, build number and feedback report | about 6 s |

The whole suite takes about 7 minutes. In a cloud session the pinned Playwright may not find the preinstalled browser: link it under the folder name it expects and set `PLAYWRIGHT_BROWSERS_PATH` (for example `mkdir -p /tmp/pwb/chromium-1140/chrome-linux && ln -sf /opt/pw-browsers/chromium-*/chrome-linux64/* /tmp/pwb/chromium-1140/chrome-linux/`, then `PLAYWRIGHT_BROWSERS_PATH=/tmp/pwb npm test`). Don't commit the changes `npm install` makes to `package-lock.json`.

| When | Run |
|---|---|
| While you work | Only the checks that cover what you're changing, for example `npm test -- stage-looks`. |
| A feature is done | Its checks plus `save-reload`. |
| Before you open or update a code pull request | The full `npm test`, once, on the final code. Don't re-run it on code that hasn't changed since it passed: report that result instead. |
| Game logic, career or screen changes | Also `npm run play -- --until-age 16` on the computer layout. For career-wide or balance changes, a full `npm run play` on both `--layout computer` and `--layout phone`, plus the seeded comparisons in `docs/handoff.md`. |
| Nightly | The nightly session's playtests, plus `npm test` if `main` changed (see **Nightly playtest**). |
| Docs only (`.md`) | No local game tests. Check that links and file names are right. GitHub's save check runs on its own. |

Reuse statistical baselines that already passed (in `docs/handoff.md` and `docs/realism.md`) instead of re-measuring them, unless your change can move them.

## Using AI time well
- Read only the `src/` parts you need: find them with `npm run map -- <word>` or a search. Read everything only when the task needs it.
- Don't re-run tests on unchanged code, and don't rewrite accurate docs.
- Keep status reports short: what changed, what was tested, what Eli needs to do.
- Keep the deep analysis for architecture, realism and complex gameplay systems. Small fixes get small write-ups.

## Who merges (Option B)
- **Docs-only pull requests (only `.md` files)** merge automatically once the save check passes. Drafts are skipped.
- **`.md`-only conflicts** are fixed automatically whenever `main` changes: `main` is merged in with both sides kept, and the pull request gets a comment. The owning assistant then pulls, removes duplicate lines and keeps the newest status. Locally, `.gitattributes` does the same.
- **Code conflicts** are never fixed automatically. The owning assistant merges `main` into its branch, fixes the conflict, and says in the pull request which side it kept.
- **Small fixes and polish while Eli is away.** Any assistant may merge its own or another assistant's pull request if the save check passes and the pull request doesn't:
  - change the save format, balance numbers or career progress,
  - add a new feature or new screen,
  - touch a decision on the "waiting on Eli" list.

  A reasonable fix that fits an approved item counts. **Art fixes** (stray pixels, colors, alignment on approved frames) count too, if they follow **Rules for the art**. New poses and new art wait for Eli.
- **Claude's nightly run** applies these rules to open pull requests, updates roadmap statuses from what merged that day, copies the **Decisions** sections of that day's merged pull requests into `docs/decisions.md` (log lines, and moves settled open questions), copies their **Player-facing changes** into `docs/patch-notes.md` under a new version (a new minor, such as 0.13.0, if anything is a new feature; a patch, such as 0.12.1, if only fixes and polish; nothing changes if no pull request had any), runs `npm run build` and sends that as a small pull request with the game's tests (with Eli's weekly text swaps under **Nightly playtest**, the only changes the nightly run makes to `src/` and `game/index.html`), lists what it merged under **While you were away** at the top of `docs/roadmap.md` (replacing the previous one), and sends Eli a short morning digest of what was merged and what's waiting on him. The digest also holds a **Daily roundup**: one plain line for each thread that finished that day, saying what it did (from the merged pull requests and the threads' final replies).
- **Everything else: Eli merges.**

## Nightly playtest
- Every night a scheduled Claude session, started fresh each night, plays two careers with different strategies (one computer, one phone) using `npm run play`, and commits a plain-language report to `reports/nightly/YYYY-MM-DD.md` on the `claude/nightly-playtest` branch. It runs `npm test` only if `main` changed since the last report: GitHub already ran it on every merge.
- The script lives on `main`, so the nightly run tests the newest game. The branch holds only reports and takes `main` in before each run.
- **Human-written text, weekly** (Eli, Dec 16): each Sunday's report and digest list 5 lines of AI-written player text, each with where it shows up, for Eli to rewrite in his own words. Steps and the tracker: `docs/human-text.md`. When Eli has sent versions, the next nightly run puts them in exactly as written, in one small pull request (branch `claude/human-text-YYYY-MM-DD`: `src/` text only, `npm run build`, `docs/human-text.md` updated, `npm test -- playtest-prep build-current save-reload`) and merges it once the save check passes. Text in **Done** is Eli's: other changes keep his wording, or ask him.
- The nightly session never edits the game (`src/` or `game/index.html`), except the generated patch-notes part through `npm run build` (see above) and Eli's text swaps. Eli reads the reports and decides. Any assistant may pick up a reported bug in its own pull request.

## Rules for the code
- **Old saves must always load.** The save is `localStorage['eli-career']`. New fields need defaults (see `cleanC` and the other `clean*` functions). Never rename or remove a saved field without migration code. Add a fixture for any new save shape.
- **Edit `src/`, then run `npm run build`,** and commit both. The build only joins the parts, so there's nothing to install. If you edited `game/index.html` directly (or merged a branch that did), run `npm run split` instead. `npm test` fails while the two don't match. When a merge conflicts in both, fix it in `src/` and rebuild; never hand-merge `game/index.html`.
- **Bare's Rec Career is retired** (Eli, Dec 9; hidden and frozen since Dec 6). Its code is gone; a save that has one keeps `C.ec` exactly as saved (the save checks hold it to that). Build new features for Lily only. Bare is rebuilt later on Lily's systems.
- **ES5 only** in the game: no `let`, `const`, arrow functions, classes or template strings.
- **The shipped game is one file.** Google Fonts is the only external request allowed, and the game must still work without it.
- **No permanent explanatory text.** Use Paradox-style tooltips (`[[key]]` or `[[key|label]]`, linked to `GLOSS`). Avoid blank space.
- **Two layouts.** Everything must work on the computer layout (900 px wide and up) and the phone layout.
- **Realism.** Numbers should match real beach volleyball and training science. After any balance change, re-run the seeded career comparisons in `docs/handoff.md` and report before and after numbers.
- **Personal data never goes in the repo:** no real names of people Eli knows, his body measurements, job, school or email, and no real-life logs, weigh-ins, ratings or notes. Fixtures stay anonymized.

## Rules for the art
- **The mannequin characters are placeholder art.** The players are the mannequin atlas (`art/mannequin/`), recolored into four characters. The final art will be made by a person. Until then, assistants stack, recolor and check the layers, and never draw bodies.
- **Never draw a body from scratch.**
  - Every character body, in every pose, comes from the **universal atlas**: `art/mannequin/master-atlas.png` (with `master-atlas.json`). Its first frame (`idle-1`) is the master body.
  - "From scratch" covers drawing a fresh body, tracing another sprite, and generating a body in code, including joint-angle drawing and code-drawn figures in `game/index.html`.
- **Pose references.** When Eli supplies a stick-figure export (PNG + JSON from `tools/pose-tool/`, format in its README), match the joint positions and limb depth when you fix or create a frame.
- **Need a pose the atlas doesn't have?** Start from the closest atlas frame and edit it. Mark it as new in the pull request; Eli approves it before it joins the atlas.
- **AI-drafted poses** (Eli, 2026-12-07): a body pose may be drafted with an AI pixel tool from the closest atlas frame and cleaned up by hand. Eli approves each frame, and it is marked as AI-drafted in `master-atlas.json` (see `docs/art-style.md`).
- **Clothes, hair and gear are layers on top of atlas bodies,** in the template colors from the atlas README. They never change the body outline.
- **Body shape changes are made once, in the atlas** (build, proportions, head). Never for one frame, feature or character.
- **Old sprites stay for now.** The classic code-drawn sprites stay as the "classic" Characters setting (Visuals) and the fallback, and still draw the referee, fans and look previews. Don't add new ones or redraw them.
