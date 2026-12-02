# Letting an AI play the game: options (for Eli to decide)

Status: **proposal only. Nothing here is built yet** except the robot check in option A.

Eli asked that ChatGPT be able to (1) test the game and (2) actually play it as a player. Part 1 is done: `npm run autoplay` (see AGENTS.md). Part 2 is a bigger feature, so per the rules this page lays out the options first.

## Why do this at all
- **Playtesting:** an AI plays a career and reports what felt confusing, broken or boring.
- **Balance checks:** many careers with different plans, to compare win %, OVR and injuries (today that's done with one-off scripts, see `docs/handoff.md`).
- **Fun:** you watch ChatGPT or Claude coach Clover and argue about its choices.

## The options

### A. Robot clicks the real buttons; the AI only picks the choices
The robot from `tests/autoplay.js` already plays through the real screens. Today it always takes the first option. We'd add a mode that stops at each decision (partner draft, offer letters, choices, spec picks, weekly training plan), prints the screen as text plus a numbered list of choices, and waits for the AI to answer.
- **For:** no changes to the game file. It tests exactly what a human sees, on both layouts.
- **Against:** slow (one AI turn per decision, roughly 30 to 60 per season). It breaks whenever button names change. Training sliders are awkward to set by clicking.
- **Size:** small to medium.

### B. A small "AI controls" hook inside the game
Add a hidden object to `game/index.html`, for example `window.VolleyAI`, with three calls: `state()` (the career as plain text or JSON), `options()` (what can be done right now) and `act(choice)`. A script or a browser agent calls these instead of hunting for buttons.
- **For:** fast and reliable. It doesn't break when the look changes. It can also set the weekly training hours directly. Option A could use it too.
- **Against:** it touches the game file (about 100 to 200 lines of ES5). It skips the real screens, so it won't catch UI bugs. It has to stay in sync when new decisions are added. Should it ship in the public version? (It could stay hidden, or become a mod/coach feature.)
- **Size:** medium.

### C. Run the game's engine without a browser
Split the simulation (weeks, training, matches) from the drawing code so Node can run thousands of careers in seconds.
- **For:** by far the fastest. Best for balance work and for a "let an AI coach 100 careers" experiment.
- **Against:** a big refactor of a 900 KB file. High risk of subtle changes to the numbers, so the seeded career comparisons would have to be re-run. It conflicts with "keep it one file" unless done carefully.
- **Size:** big.

### D. ChatGPT's own browser (agent mode) plays the real page
ChatGPT's agent mode can open a web page and click around like a person.
- **For:** no code at all. It's the truest "a player tries the game" test.
- **Against:** it needs the game at a public web address. The repo is private and the claude.ai page is private, so this means hosting it somewhere (itch.io draft page, Netlify, GitHub Pages; Pages needs a public repo or a paid plan). It's also slow and unreliable with a canvas game, and its cost depends on your ChatGPT plan.
- **Size:** small for us, but it needs a hosting decision first (linked to the open "where to publish" question).

### E. The AI writes a coaching plan, the robot follows it
Instead of answering every decision live, the AI writes a short plan file (rules such as "pick the partner with the best passing; keep energy above 40; take the spec with the highest win-rate gain"). The robot (A or B) plays whole careers with it and reports the results. The AI reads the results and improves the plan.
- **For:** cheap (one AI turn per career, not per decision). Good for balance testing. Plans can be compared side by side.
- **Against:** it's less like "playing" and more like "coaching from the stands". It needs A or B underneath.
- **Size:** small once A or B exists.

## How they combine
- **Cheapest start:** A, then E later.
- **Most solid long-term:** B, with A and E built on top. C only if balance work becomes a big focus.
- **D** is separate and depends on where the game gets published.

## Questions for Eli
1. Which of A to E, or which mix?
2. Playtesting, balance checks, or fun: which matters most? That decides between live decisions (A/B) and plans (E).
3. If B: should the AI hook stay in the public release (as a "coach" or modding feature) or be removed?
