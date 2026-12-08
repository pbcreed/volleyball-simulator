# Invented names for real brands

Real organizations' names are replaced in the game's text (Eli approved, Dec 8 2026). The words below are placeholders: swap them any time with a find-and-replace across `src/` (the check `playtest-prep` fails if an old real name comes back).

| Real name | Game name | Used for |
|---|---|---|
| Olympic Games / Olympics | **Summit Games** | the pro tour's four-year event, the "Summit Games" goals and awards |
| Olympian / Olympic gold | **Summiteer** / **Summit gold** | Lily's achievements |
| NCAA (Pairs Championship, champion) | **Collegiate** (Pairs Championship, champion) | the college season finale, its tier label and award |
| FIVB | **World Federation** | tooltip and ranking text ("ranked like the World Federation") |
| TruVolley | **CourtRating** | the 0 to 13 level rating |
| AVP | (code comment only, no game text) | |

Notes
- Code comments in `src/17-world.js` still name the real bodies when they cite real statistics. That is a source note, not game text. Docs (`docs/realism.md`, `docs/world.md`) keep real names for the same reason.
- Old saves keep working: `migrate()` (in `src/31-practice-story-body-ui.js`, list `BRAND_OLD`) rewrites the old words in a save's titles, news and calendar the first time it loads.
- Internal keys (`olympics`, `ncaa` as event tiers, `ach.olympian`) are unchanged because saves store them.
