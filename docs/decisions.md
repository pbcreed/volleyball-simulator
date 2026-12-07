# Decisions

Eli makes every decision. Read this before you propose or brainstorm anything. Settled decisions don't get reopened without Eli.
When Eli decides something, add a line to the **Decision log** in the same pull request. If it settles an open question, move that question to **Settled**.

## Settled
- Strategy-game UI (option B) with a "living layer"; separate phone layout; Football Manager-style Continue (being replaced by a clock: see the 2026-12-04 decision); nested tooltips; inbox plus a one-line ticker (no pop-ups).
- Lily's career and Bare's career are separate sections reached from the main menu.
- Idle Tour is hidden.
- Training is measured in hours with diminishing returns; body traits (height, reach = 1.33 × height, vertical, strength, speed, conditioning) are real stats.
- Specializations: 11 specs, tiers I to III.
- The code lives on GitHub; the live claude.ai page keeps running for Eli until the downloadable version replaces it.
- Downloadable game, computer first (Windows and Mac).
- Personal features will be removed for the public release.
- Merge rules: Option B (see **Who merges** in `AGENTS.md`).
- Character bodies come only from the universal atlas; no assistant draws a body from scratch (see **Rules for the art** in `AGENTS.md`).
- The players are placeholder art: the mannequin atlas (`art/mannequin/`), recolored into four characters. ChatGPT draws the layers; the engine stacks, recolors and plays the frames. The final art will be made by a person, and assistants never draw bodies.
- **Key Rallies replace Key Moments** (approved 2026-12-05). A turn-based tactical rally for the career character only: entered before the serve, free positioning within physical limits, techniques from learned abilities, attribute-dependent information, "what if" predictions that never touch the real dice, commitment windows, no manual-control bonus, no coaching recommendations, unlimited thinking time, then a cinematic replay of what actually happened. Automatic simulation stays fully viable. The 18 points and technical requirements are in `docs/key-rallies.md`. Earlier Key Moments decisions it replaces are listed there (section 4); they apply to Key Moments until it is retired.
- Key Rallies build choices (2026-12-05): Claude builds every step; the K0–K9 plan stands; whether the new engine plays every rally is decided after K4; Lily's automatic decisions come from her attributes; Key Moments loses its manual bonus and suggestions now; a watched match is saved so a reload resumes it exactly; offers are a setting defaulting to big moments; doubles first; Key Rally highlights use the normal playback with some cinematic additions and no major art changes. Details in `docs/key-rallies.md` section 6.
- Real volleyball is the ultimate reference for Key Rallies and the match engine. Today's engine is a regression benchmark; where it differs from real volleyball, document it and propose a correction (2026-12-05).
- Hype (2026-12-06): bigger looks for the plays that happen, and showing the drama the numbers already have (momentum, pressure, nerves); nothing changes results. Tried first as a Simulator test setting; one game or two modes is decided after playing it. If there are two modes, they're called **Pro** and **Legend**. Options: `docs/suggestions.md`, "Hype moments".
- Volleyball IQ (Key Rallies K4, 2026-12-06): IQ comes from Mental, Reading and age; real volleyball is the reference for what it does to the match numbers (let them move, then re-tune toward `docs/realism.md`); the team-level "They adjust" is removed; smarts are worth a small edge, as built. Details: `docs/key-rallies.md`, "K4 plan".
- Player world and calendar (audit R11 and R12, 2026-12-06): a named field of players who age, improve and retire, with other teams' results from a quick formula and Lily's matches on the engine (W2); the world is made of individual players who pair up, and team points are the two players' points added together (U2); the calendar is a data table with the real tour shape: Futures, Challenge and Elite16 tiers, qualifiers, entry by ranking, World Championships, Olympics and The Finals, and the player chooses which events to enter (C2); the real rolling 365-day ranking (K2). Options doc: https://claude.ai/artifact/HUUN32Kk3QTCywC3xvi2sx. Build order not yet decided.
- Key Rallies K4b (2026-12-07): smarter defense and deception in every doubles match. Who digs comes from where everyone stands; hard balls are dug from their path; hitters see the defense, the hole and an open net; hitters can hesitate and setters can fake on two, from their stats; seam calls on serves, digs and free balls, with Lily calling "mine" or "yours" in key rallies; real volleyball is the target, with realism gap 2 decided as option B. One pull request.

## Open questions (Eli hasn't decided)
- Key Rallies K3R playtest: does the planning → replay loop work (the replay right after your decisions, its lead-in, speed and camera, Skip replay)? Then K4.
- Who does what between assistants, beyond what's decided (Claude: the career screens and Key Rallies; ChatGPT: the art layers). Option A (areas) is drafted in `docs/roadmap.md`.
- Desktop wrapper: Electron (bigger download, the usual route to Steam) or Tauri (small download, uses each system's own browser engine). Test builds of both exist for comparison.
- Public name for the game.
- Where to publish (itch.io, Steam, both) and whether it's free or paid.
- Whether a generic "log your real training" mode stays in the public version.
- App signing (removes "unknown developer" warnings; needs paid developer accounts).
- Bundling the fonts so offline play looks identical.
- Final art for the public release will be human-made (decided 2026-12-04). Still open: who makes it (a commissioned pixel artist, or Eli), or whether a bought asset pack counts. See R6 in `docs/roadmap.md`.

## Decision log
Newest first. One line each: date, decision, who decided.
- 2026-12-07: Legend plays in every key rally's full replay, whatever the Hype setting (hero shots for the point's last hit and great digs, the point card after). The steps after each Commit play at the match's speed with no slow motion; slow motion is saved for the replay. Eli.
- 2026-12-07: GitHub's save check runs its two halves (the game tests and the balance check) side by side, so results come back sooner; the repo is public, so the extra runner minutes are free. Eli.
- 2026-12-07: Key Rallies play step by step, like Your Only Move Is HUSTLE: after each Commit the match view plays up to her next decision, and on the computer she picks right on the match view (1C; replaces design rules 12 and 13). Feedback after each step: a one-line result (2A) and markers for her pick next to where the ball went (2B). The rest of the original plan (K5 "what if", K6 interface) stays. Eli.
- 2026-12-07: Key Rallies K4b choices: 1A path-based digs, 2A hitters read the defense plus the open net, 3A geometry decides who digs, 4A hitter hesitation and the setter's fake on two, 5A anyone can fake (from stats), 6A seam calls everywhere (serves, digs, free balls), 7A Lily calls "mine/yours" in key rallies, 8B real volleyball as the target with realism gap 2 decided (option B: more first-attack kills, fewer stuffs and digs), 9B one pull request. Eli.
- 2026-12-06: The three remaining causes of a far defend spot mattering little (the anchored model, the capped gain, hitters not aiming at the hole) are folded into K4b, not the minimal re-tune. Eli.
- 2026-12-07: Retire Key Moments and both Manual modes now, on their own, before K8 (1B, 2A). The Simulator keeps Automatic play plus Take rally (3A). Their checks are replaced in the same pull request (4A). Eli.
- 2026-12-07: Legend joins career matches as a Visuals setting (Hype: Pro / Legend); great digs get a Legend moment; a red ?! pops when a defender is fooled by a cut or roll. Key Rallies need more work before they're fun. Eli.
- 2026-12-07: Legend goes all out in a sports-anime style (not beach realism), built from research into anime sports direction, pixel-art game feel and stick-figure fight animation. Still looks only. Eli.
- 2026-12-07: Real tour balance: the pro partner bonus follows Lily's real ranking (top 5% / 15% of the table), and the fuller pro season's extra match XP stays (her OVR at 30 rises about 3). Eli.
- 2026-12-06: One shape set for the whole UI (the Boardwalk ledger shapes: square 2px corners, 2px ink borders, one hard shadow): the Classic/Clean Style switch is removed, and the youth, college and pro looks keep only their colors and header bands (no look fonts or shapes). Eli.
- 2026-12-06: The light/dark theme switch is removed; the game is always light. Eli.
- 2026-12-06: Merge the whole UI lab ("Boardwalk ledger" look, attribute table, calendar, match screen with its 12 ideas) into the game. Eli.
- 2026-12-06: Player world and calendar (R11, R12): W2 (an aging field, results by formula), U2 (individual players), C2 (calendar as data with the real tour shape and event choice), K2 (rolling 365-day ranking). Build order is still open. Eli.
- 2026-12-06: Training presets never plan more hours than the weekly budget (they're scaled to fit). Bare's career is hidden and frozen: no new work on Bare's code; old Bare saves keep loading; Bare is rebuilt later on Lily's finished systems (replaces the audit's R10 twin merge). Old branches stay (they don't affect the game or the work). Eli.
- 2026-12-06: Key Rallies K4c follow-ups: with "They adjust" gone, the player gets a "what we've seen" scouting note at their own timeouts and side switches (tendencies their team could see, not the opponents' plan; its own pull request after #26). The re-tune after K4c is minimal (A): correct only what volleyball IQ moved away from real volleyball and hold side-out; realism gap 2 stays open. Eli.
- 2026-12-06: Architecture audit follow-ups (audit doc linked from the project): publish the live page once per night (or when Eli asks), also while he's away; add the match-stats comparison to the pull request checks if it's worth the usage (Claude's call); the source may be split into several files joined into the one shipped `game/index.html` (audit R7: lifts "no build step" for source only) (Key Rallies Q5, reload resumes the match, was already settled on 2026-12-05 for K8). Eli.
- 2026-12-06: Defending out of position: fix the blocker now (a blocker who leaves the net blocks nothing; the attack plays as if no block were up). The other causes (hard balls scored out of reach from either spot, hitters not aiming at the gap, who digs being a dice roll) wait for the realism re-tune after K4c. Eli.
- 2026-12-06: Weather switched off (#20): Wind Whisperer is hidden from new picks until wind returns (B); Key Moments' fewer serve moments at pro level are accepted (A; Key Moments retires in K8). Eli.
- 2026-12-06: Hype moments: Choice 1 A and B (looks only, and show the drama the numbers already have); Choice 2: a Simulator test first (option 5), then pick one game or modes; Choice 3 not picked (it only applied to C, changing results); the name pair: Pro / Legend. Eli.
- 2026-12-06: Key Rallies K4 (volleyball IQ): Choice 1 A (from Mental, Reading and age); Choice 2 B (real volleyball as the reference: let the numbers move, then re-tune toward `docs/realism.md`); Choice 3: remove "They adjust"; Choice 4 A (small edge, as built). Merge the Key Rallies pull requests (K1 to K4a). Eli.
- 2026-12-05: Key Rallies overhead court: show coverage (what each shot meets) instead of the block's shaded area, which looked like a path running off the court. Eli.
- 2026-12-05: Key Rallies K3 playtest: the pace is right, the reads help, nothing confusing on the phone; the overhead court was a little confusing (what the trails show, what the choices do, the ball's path next to a block call). Next is K3R (the basic replay), then K4. Eli.
- 2026-12-05: Key Rallies K2 aiming stays as built (option A): inside a shot's area the exact aim doesn't change the odds until K4, so aiming at the lines isn't a free bonus. Eli.
- 2026-12-05: Key Rallies K1 stays "anchored" (option C): positions change the odds only relative to the AI's spot, so matches with every player on AI play exactly as before. Revisit after K4, together with Q1 (whether the spatial engine plays every rally). The K1 physical defaults (`docs/realism.md` section 6) are fine. Eli.
- 2026-12-05: Realism (`docs/realism.md`): gap 1 (level gaps) keep; gap 2 (attacks end too few rallies) verify first, decide later; gap 3 (men) later; gap 4 (youth) keep today's numbers as a best guess; gap 5 (weather) remove wind and drizzle for now, heat and sun stay; the TidyTuesday match dataset may be used; the K1 physical defaults are fine. Eli.
- 2026-12-05: Eli's hand-drawn trophies, medal and ball go in the game: the trophy and medal icons, the big trophy for major titles (Nationals, NCAA, Tour Finals), and his ball as the new default match ball (the old balls stay in Visuals). Eli.
- 2026-12-05: The match court zooms out (players keep their size, the court floor shrinks) so players and the net are realistically sized against the court. Eli.
- 2026-12-05: Key Rallies plan changes from ChatGPT's review: parity with today's engine is a regression benchmark, not a realism requirement (document differences, propose corrections); a basic recorded replay comes right after K3 (new step K3R), full cinematic polish stays in K7; predictions respect Lily's perceived information, so repeated "what if" runs reveal nothing beyond her attributes. Keep the phase-by-phase tests and approval gates. Eli.
- 2026-12-05: Let real volleyball be the ultimate reference. Eli.
- 2026-12-05: Key Rallies answers: Claude builds every step (Claude has more usage available). Q1 decide after K4 whether the new engine plays every rally. Q2 Lily's automatic decisions come from her attributes. Q4 remove Key Moments' manual bonus and suggestions now. Q5 save the match so a reload resumes it. Q6 offers are a setting, default Big moments. Q7 doubles first. Q8 Key Rally highlights: normal playback plus some cinematic additions, no major art changes. Eli.
- 2026-12-05: Key Rallies replace Key Moments: optional turn-based tactical rallies for the career character, offered for important rallies and opportunities, always entered before the serve, followed by a cinematic replay. 18 design points and technical requirements in `docs/key-rallies.md`. Build it in the Simulator first, then the career. Audit first; plan for approval before substantial code. Eli (designed with ChatGPT).
- 2026-12-04: Lily's career moves on a clock instead of one week per Continue press: day by day, hour by hour if it works. This replaces the Football Manager-style Continue. How it works, and what Lily can do between matches (thin today, especially in college), get an options write-up first. Eli.
- 2026-12-04: Match length is chosen when a career starts, from arcade-style (to 5) to realistic (to 21), and is locked for that career. XP is scaled so a career ends in about the same place whatever the length. Eli.
- 2026-12-04: The court and stadium overhaul waits for the human artist. Eli.
- 2026-12-04: Eli's hand-drawn setting frames replace the atlas set frames; approved by Eli. Eli.
- 2026-12-04: Scrubbed personal data from all history; moved to a fresh repo for going public; the old repo is a private archive. Removed the real people from the default roster. Eli.
- 2026-12-04: Highlights (P5). Save the rally itself (contacts, players' looks, venue, stage look), not a match seed. Keep the top 5 per category per era (youth, college, pro); career bests come from those. Categories: longest rally, best dig, hardest swing (shown in km/h; needs a power number from the match engine, so it waits for ChatGPT and the first build leaves it out), aces, stuff blocks, match points saved, comeback sets, play of the match. Lily only: contact categories must be her contact; moment categories count only when her team wins the point and Lily made a notable play in that rally, never just her partner's. Coach's Corner holds up to 3 whole matches: save from the result screen, and the last match stays on hand until the next one starts. Eli.
- 2026-12-04: Save check runs once per change with a cached test browser; desktop builds run only on request; to stay within GitHub's free Actions allowance. Eli.
- 2026-12-04: Setting frames are side-on like every other pose. Eli.
- 2026-12-04: The mannequin atlas is placeholder art: four recolored characters in matches, classic sprites kept as a setting. Final art will be human-made. Assistants still never draw bodies. Old art experiments go to `art/archive/`. Matches with Eli, and Eli's screens, stay classic. Eli.
- 2026-12-04: Closed #14 (ChatGPT's two character touch-up studies). Neither study goes ahead. Eli.
- 2026-12-04: Closed #10 (ChatGPT's four theme proposals). Claude is working on the UI look through the stage looks (V6), so those proposals are withdrawn. Eli.
- 2026-12-04: Nightly playtest, Option A: the play script (`npm run play`) moves to `main`, so the nightly run tests the newest game every night. Reports stay on the `claude/nightly-playtest` branch. Eli.
- 2026-12-04: Claude is in charge of the career screens (Home, Train, Calendar, Team, Career), including their stage looks. Eli.
- 2026-12-04: Lily's look follows her stage: beach club in youth, varsity in college (her school's colors), TV broadcast as a pro. Layout and controls stay the same; only the skin changes. It switches at season end, so the transition year keeps the old look. Highlights replay in the look of the stage they happened in, like archive footage. Default is "Follow Lily's stage", with an Options setting to lock one look. Polish Lily's career to the max first: Rec, the main menu and the Simulator are not part of this. Eli.
- 2026-12-03: Loosened small-fix merging. Any assistant may merge any assistant's small fixes and polish, plus art fixes to approved frames. A nightly Claude run applies this. When the live page has changes `main` doesn't, they are merged into the repo and published the same night (Option B). Eli.
- 2026-12-03: Morning digest: a nightly Claude run sends one plain-language message listing what was merged and published and what's waiting on Eli. Every pull request states what it needs from Eli in its first line. Eli.
- 2026-12-03: Make blocks easier to see without adding text, starting with the jump timing. Test readability at computer size first. Eli.
- 2026-12-03: Never draw a body from scratch. Every body comes from the universal atlas, and new poses are edited from the closest atlas frame. Eli.
- 2026-12-03: Reserve Key Moments for strong opportunities, once per skill per player per match. Highlight player-coached plays. Eli.
- 2026-12-03: Include hitting in Key Moments and give great digs a contact highlight. Eli.
- 2026-12-03: Reward manually played Key Moments with a small contact advantage and distinct feedback for the actual outcome. Eli.
- 2026-12-03: Slimmed `AGENTS.md` to the rules only. Decisions moved here; the Work in progress table moved to `docs/work-in-progress.md`. Eli.
- 2026-12-03: Merge rules Option B: docs-only pull requests merge automatically, `.md` conflicts are fixed automatically, and assistants may merge small approved fixes while Eli is away. Docs are updated in every pull request without being asked. Eli.
- 2026-12-02: Playtest Key Moments for serve targets and blocks. Use wheel text color to indicate the suggested choice. Eli.
- 2026-12-02: Outline both serve receivers and keep setting to the technique. Use the first ten points to scout and reveal the incoming shot on digs only when Reading beats Hit. Eli.
- 2026-12-02: Test untimed coaching and per-touch delegation in Simulator doubles. Keep serve receive automatic and offer serve targets. Eli.
- 2026-12-02: Start manual coaching with block calls in Simulator doubles. Use Block skill and the current set to inform the blocker’s read. Eli.
- 2026-12-02: Use `docs/suggestions.md` as the shared log for proposed feedback. Eli.
- 2026-12-02: Body measurements are asked only when a career starts (or once, the first time an older career is opened), never on launch. Eli.
- 2026-12-02: Save files can be exported and imported (Options > Save file). Eli.
- 2026-12-02: Moved the code to GitHub (`pbcreed/volleyball-simulator`), private. Shared guide is `AGENTS.md`. Eli.
- 2026-12-02: Computer download first. Eli.
- 2026-12-02: v107 UI overhaul shipped. Eli.

