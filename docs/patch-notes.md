# Patch notes

The player version and what changed, in players' words. Newest first. `npm run build` turns this file into the game's version, its "What's new" list and the build line in Options (`tools/patch-notes.js`).

Version: `0.MINOR.PATCH` until release. A new minor (0.13.0) is a batch of new features; a patch (0.12.1) is only fixes and polish. The version is separate from the internal save version (the fixtures, `v136`).

Who edits: the nightly run, from the **Player-facing changes** heading of every pull request merged since the last run (`AGENTS.md`, rule 5). Pull requests don't edit this file. Format: `## x.y.z · Month D YYYY`, then `- ` lines. Keep each line to one plain sentence about what the player sees.

## 0.14.0 · Dec 18 2026
- New Game settings panel: choose which career matches you watch and how long sets are (to 21, 15 or 11).
- Partners, coaches, family, teachers, recruiters and other players now talk on Home's cards: before and after matches, before events and in training weeks.
- Players on the match court are drawn taller or shorter to match their real height.
- Opponents' hair colors are more varied and realistic, with the odd dyed head.
- Seven new hairstyles: bun, high ponytail, braid, bob, curly, afro and locs.
- Visors and sunglasses now show in matches, and you can pick them in the Wardrobe's new Gear tab.
- Key Rallies: the replay after a key rally now plays exactly like a rally in a watched match.
- Key Rallies: What if's ghost now hits the shot her read shows, and a full swing is a full swing.
- Key Rallies: pausing a replay now lists your picks in that rally and how each one played out.
- Key Rallies: the Take rally button is gone. Use Rallies: Manual to play rallies yourself; Auto just watches.
- The top bar's energy and health bars now show how full they are, not the change since the week began.
- Fewer flickers while the career clock waits on you.
- Coach Mode: a season plan on Calendar puts every pair's events on one grid, with All in and Clear.
- Coach Mode: a Spend panel on Office: training camps, video analysis, better courts, scouting trips, and home visits on a prospect's page.
- Coach Mode: the week's training arrives as one inbox message, so news stays visible.
- Coach Mode: agree each pair's season goal with the family: safer, or harder for more reputation.
- Coach Mode: titles, players you sent on to college or the tour, and dual wins now raise your reputation more, and it fades more slowly.
- Coach Mode: pressing Timeout while the coach's talk is already open no longer leaves the match frozen.
- Coach Mode: Continue before you have a pair now goes one week instead of skipping the whole season.

## 0.13.0 · Dec 17 2026
- Options has a "What's new" list, and the game shows its version number.
- Key Rallies: the hitter now meets the set near the net instead of well off it.
- Key Rallies: float serves wobble in the air in key rallies and replays, as they do in watched matches.
- Key Rallies: on Manual, you fire her ability from the key rally's choices; the Fire button under the court is gone.
- Key Rallies: the Take back button is gone.
- Team: rename your partner and your rivals with the pencil after their names.
- Train: the Coach's note is gone.
- Match day: the Game plan button is gone; set roles ahead of time on Team.
- Matches on a computer: the controls stay hidden until you press Esc (Esc again opens the menu).
- Match tooltips: the little "i" marks are gone; hover to read.
- Top bar (computer): energy, health and money as icons with a small bar of this week's change, and the season's weeks along the bottom; rank and record are on Home and Career.
- Match day: the Scouting report comes from a coach: your college coach, or a team coach you hire as a pro.
- Key Rallies: on the computer, your choices now fan out beside Lily instead of sitting under the court.
- Key Rallies: every attack and serve choice shows her own error chance.
- Key Rallies: Backup, Hesitate and the call for your partner are gone; Lily handles them herself.
- Key Rallies: on defense, a ghost of Lily runs toward your read and shows with a green or red ring whether she gets there in time.
- Abilities now always work at full strength, on Auto and on Manual.
- On Manual, the ability that fits the ball is in her key rally menu: press it for a ball that's 3 times as strong, 3 times a match. The old 8-rally Fire is gone.
- Target Lock's stacks show on her serve in key rallies.
- Key Rallies: after a defensive ball, the result line tells you what chance your side had to keep it up ("You dug it, you had a 22% chance").
- Rivals: what a rival says before and after a match now comes from your real history with her, in her own voice.
- Team: each rival opens "History and scouting" with your past meetings, what you've scouted and her last 12 months.
- Match day: a box before a rival match, a match against a former partner after a hard split, and a final.
- Team: your partner's and rivals' personality types are shown.
- Partners: a partner who takes the split hard becomes a rival, with your record against her since.
- Key Rallies: replays no longer slow down as a close ball lands; slow motion is only on touches.
- Partners: at chemistry 30, 60 and 90 your partner has a short scene with Lily, written for her personality.
- Partners: once a year your partner has a story of her own (a slump, a sore shoulder, an offer, a goal), and your answer decides how it ends.
- Team: the partner card shows the scenes you've reached and her story this year.
- Rivals: Lily now has a lifelong rival, a player her own age who stays her rival for her whole career.
- Rivals: other rivals are earned from your results against them (repeated, close and late-round matches), not handed out.
- Rivals: a rival's pair can split, and the inbox tells you when a rival has a new partner.
- Rivals: a rival no longer plays above her rating against Lily.
- Team: each rival shows whether she is Lifelong or Earned, who she plays with now, and where she is if she plays at another level.
- Fix: the count badge on the tabs is readable in the pro look.
- Key Rallies: in replays the ball now meets the players' hands at every touch.
- Key Rallies: the play-by-play tags stay up at the bottom left through the whole key rally.
- Key Rallies: replays now show players diving for balls.
- Hover a player's portrait on the scoreboard to see her player card (skills, abilities, match stats). The ability chips are gone from the scoreboard.
- Rivals: every rivalry now has heat, which rises with close and late-round meetings and cools with time.
- Rivals: beating a rival adds reputation and Trust with your partner, and losing to one costs some; the hotter the rivalry, the more.
- Rivals: a hot rivalry is a pressure match for both teams.
- Rivals: a rival now changes her game after each meeting, working on what you exposed and leaning on what worked for her.
- Team and match day: a heat bar on each rival, and what she has changed since last time.
- Lily now has a personality, chosen on the start screen or once on Team. It decides who she clicks and clashes with.
- Partners: a pair that clicks starts with chemistry and builds it faster; a pair that clashes starts lower and builds it slower. Draft cards show the match-up.
- Partners: the five moods are gone. A partner's personality is now one of the same eight types every player has.
- Partners: each part of chemistry has three named steps, at 30, 60 and 90, and the inbox tells you when you reach one.
- New: a friend on tour. A player you keep meeting can become a friend who trains with you every third week and passes on scouting notes about your rivals.
- Team: Trust buttons and lines now show the change this pair will really get.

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
