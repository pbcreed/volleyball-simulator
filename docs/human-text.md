# Human-written game text

Eli is replacing the game's AI-written text with his own words, five lines a week (Eli, Dec 16 2026). This file tracks it. The weekly steps are in `AGENTS.md` under **Nightly playtest**.

How it works:
1. Each Sunday the nightly run picks 5 lines of player-facing text that aren't in **Done** and aren't waiting, puts them in the report and the morning digest (the exact text, where it shows up in the game, and its `src/` file), and adds them to **Waiting on Eli**.
2. Eli sends back his own version of any of them, in the project chat or the nightly thread.
3. The next nightly run puts his words into `src/` exactly as he wrote them, moves those lines to **Done**, and leaves the rest waiting. If he says a line is fine as is, it moves to **Done** unchanged (he has approved it as his).

Pick order: the text players see most first (title and start screens, the first-five-minutes guide, Home, the match screen, Key Rallies), then tooltips (`GLOSS`), then everything else. Skip names, numbers, patch notes and personal features that are removed before release. Pick one whole message rather than half a sentence.

Done counts lines, not all the text in the game. The goal is reached when a full search of `src/` finds no player-facing text that isn't in **Done**.

## Waiting on Eli
| Sent | Where it shows up | `src/` file | Text today |
|---|---|---|---|
| Dec 20 | Main menu, under the logo | `src/07-page.html` | pixel beach volleyball |
| Dec 20 | Main menu, Lily's Career, before a career starts | `src/38-render-menu-savefile.js` | Age 12 to the pros · new career |
| Dec 20 | Main menu, Coach Mode, before a career starts | `src/38-render-menu-savefile.js` | Coach a junior pair · new career |
| Dec 20 | Main menu, Idle Tour, before it starts | `src/38-render-menu-savefile.js` | An endless ladder that plays itself while the app is open |
| Dec 20 | Main menu, Exit | `src/38-render-menu-savefile.js` | Take a break |
| Dec 27 | Lily's Career, new career screen, under Choose her past | `src/32-career-hub.js` | Lily just turned 12, and Mom and Dad signed her up for her first beach club season. Club, recruiting, college, the pro tour. She has to earn every step. |
| Dec 27 | First guide, step 1, "Welcome to Lily's career" | `src/37a-first-guide.js` | Lily is 12 and wants to go pro. You [[budget\|train her]], enter events and watch her play. Underlined words and ? chips explain themselves: hover or tap them. |
| Dec 27 | First guide, step 2, "The clock: let the days run" | `src/37a-first-guide.js` | Press ▶ at the top to run her days, and 1 to 3 to set the speed. It waits by itself when something needs you. The big Continue (or Go to it) button jumps straight to the next stop. |
| Dec 27 | First guide, step 3, "Home: answer what is waiting" | `src/37a-first-guide.js` | A dot on Home means something needs you, like choosing her first partner. Settle it before the week can move on. |
| Dec 27 | First guide, step 4, "Train: spend her weekly hours" | `src/37a-first-guide.js` | Hours are limited by her [[budget]]. Pick a plan in one tap, or set hours by hand. A tired player learns slower, so watch her [[energy]]. |

## Done
| Date | Where it shows up | `src/` file | Eli's text |
|---|---|---|---|
