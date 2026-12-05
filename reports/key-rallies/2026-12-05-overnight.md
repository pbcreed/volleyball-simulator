# Key Rallies: overnight report (December 5, 2026)

By Claude. Covers K0 to K3. **I stopped at K3 for your playtest, as you asked.** Nothing after K3 (K3R replay, advanced AI, predictions) is started.

## In one minute

| Step | What it is | State |
|---|---|---|
| K0 | Yardstick: stats harness, safe per-match dice, realism sheet | **Merged** (#12, #14, #15) and published to the live page |
| K1 | Hidden spatial rally: positions, running, ball flight | Pull request #16, needs a decision |
| K2 | Hidden decisions: what she decides, what she sees, commitment | Pull request #17, needs a decision |
| K3 | **First playable slice:** "Take rally" in the Simulator | Pull request #18, **needs your playtest** |

The three pull requests stack: K2 includes K1, and K3 includes both. Merge them in order (#16, #17, then #18); each diff then shrinks to its own step.

## What you need to do

**1. Playtest K3** (go or no-go on the planning loop):
- Open the private K3 preview on claude.ai: https://claude.ai/artifact/947EyyF6yyiqv4inZpURHn (it runs pull request #18 without merging anything). Use it for the Simulator only, and keep playing your career on the live page.
- Open the Simulator.
- Pick doubles with Automatic coaching, and play a match.
- Press **Take rally**. The next rally waits for you.
- At each of your decisions, an overhead court shows where everyone is:
  - Tap or drag to choose your spot (inside the green area you can reach) or your aim (inside the red circle of the shot you picked).
  - Pick a technique, then press **Commit**.
  - **Hand back** lets you play the rest of that rally on your own.
- When the rally is decided, it plays normally and the match carries on.

Things to look for:
- Is the pace right? Too many pauses, or too few?
- Do the reads ("Read: clear / fair / foggy", the percentages) help you decide?
- Does the overhead court make sense next to the match view?
- Anything confusing on the phone?

**2. Decisions** (each laid out with options in `docs/key-rallies.md` section 5):
- **K1 "anchored"** (#16). Positions change the odds only relative to where the AI would stand, so with every player on AI nothing changes.
  - A keep it.
  - B pure geometry replaces the block and dig tables (a big re-tune).
  - C anchored now, revisit after K4 (my lean).
- **K2 aiming** (#17). Inside a shot's area, the exact spot doesn't change the odds yet.
  - A keep it until K4 (my lean).
  - B add line-error risk now.
  - C let the AI aim too, in K4.
- **K0c realism** (still open from earlier): the questions in `docs/realism.md` section 7.

## Test results

Each phase ended with the full `npm test`, the career playtest, and the stats harness. The harness was **exact** every time: all 50,400 matches identical to the baseline, with the spatial model on and off.

| Phase | `npm test` | `npm run play -- --until-age 16` |
|---|---|---|
| K1 | Passed (7 min 42 s) | Clean (30-39, 1 title, 9 abilities) |
| K2 | Passed (7 min 15 s) | Clean (16-35, 8 abilities) |
| K3 | Passed (8 min 12 s) | Clean (24-43, 8 abilities) |

The playtest records differ between runs because the game's dice are random in that script. That's expected.

**Test time profile** (you asked which tests take the most time):

| Test | Time | What it checks |
|---|---:|---|
| save-reload | 153 s | Old saves load; reloads |
| block-timing | 95 s | Block animation timing in playback |
| block-coaching | 68 s | Simulator coaching controls, both layouts |
| stage-looks | 58 s | Stage looks render |
| highlights | 58 s | Highlights and Coach's Corner |
| key-rally-ui (new) | 60 s | The K3 screen on computer and phone |
| spatial (new) | 2 s | The spatial rally's physics and parity |
| key-rally (new) | 1 s | K2's decisions: parity, perception, commitment |
| match-dice | under 1 s | Per-match dice |

The four slow ones are about 80% of the run. They drive the real screens in a browser. While building, I ran only the tests for the part I was changing, and the whole suite at the end of each phase.

## Problems found and fixed along the way
- **K1:** a blocker farther from the net covered *more* of the shot instead of less (a sign error). Fixed on #16 and #17.
- **K2:** after a dig, the team that had just attacked only ran back into defense at the next set. They now run back at once, as real players do. Positions only; no result changes.
- **K3:**
  - A decided key rally could be taken again, or a timeout could re-simulate over it, before it had played. It's now held until it plays.
  - A timeout called just before a key rally was dropped. It's now kept.
  - A double click on Commit could also answer the next decision. A quick second click is now ignored.
  - The first full test run caught the new screen test pressing Hand back faster than that guard allows. The test now presses like a person, and checks that an instant press is ignored.

## Unresolved, or worth knowing
- **K3 gaps:**
  - The main match view stays on the moment before the serve while you plan. The recorded replay is K3R, the next step after your playtest.
  - A timeout or "they adjust" message that belongs to the key rally shows after your decisions.
  - Career matches don't have Take rally yet (that's K8).
- **Resuming a match doesn't rewind some hidden state** (Target Lock, Read & Erase memory, ability use counts). Timeouts and game-plan changes already have this; Take rally inherits it. It's small today and is planned for the career step (risk 5 in `docs/key-rallies.md`).
- **Research blocker:** downloading research papers was blocked in this environment. Realism sources came from web search instead. The public match dataset I'd hoped to use (TidyTuesday's beach volleyball data) is outside this repository's access.
- **Live page:** Options > Save file > Export can't save a file on claude.ai, though it says "exported". The Copy button works. The downloadable builds aren't affected. This was found earlier and is still open.
- **Other open pull requests from before:** #2, #10, #13.
  - If #13 merges, its new test list (`tests/run.js`) needs the new tests added: match-dice, spatial, key-rally and key-rally-ui.
- **claude.ai Project copies of the docs** can't be refreshed from this session. Please refresh them after merges, or ask Claude in the Project.
- **Tidied:** the Work in progress row for highlights was stale (it merged as #38 before the move to this repository) and is removed.
