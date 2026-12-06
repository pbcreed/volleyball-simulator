# Handoff archive: v107 UI overhaul and Dec 2 UI fixes

Moved unchanged from `docs/handoff.md`.

## v107: UI overhaul (shipped Dec 2)
Eli's decisions: strategy-game layout (option B) plus a "living layer" (option 2), a separate phone layout, Football Manager-style Continue, nested tooltips, cleaner interface around the pixel art, one release, an inbox plus a one-line ticker, and Lily's and Eli's careers kept as separate sections from the main menu. Mockups: https://claude.ai/artifact/LvTqYmFcqJnxHZHnkqzYyS
- **Layout switch:** `LAY()` is 'desk' at 900 px wide and up, otherwise 'phone' (`data-lay` on `<html>`); the page re-renders when it changes.
- **Computer:** top bar (avatar, OVR, chips with breakdown tooltips, Continue with "Stops at"), ticker row, left nav with a Watch list, the screen in the middle, and the inbox on the right.
- **Phone:** a slim stat strip (tap it for all stats), a Continue / Go to it button below the stat strip, and a bottom nav with an Inbox tab.
- **Continue:** `cmContinue` / `ecContinue` advance weeks until a decision, match or event, injury change, new ability ready, spec pick, energy under 25, or (for Eli) new stress. If something already needs him, it goes to Home.
- **Tooltips:** `[[key]]` or `[[key|label]]` in any tooltip text links to the `GLOSS` glossary. On a computer these are stacked hover boxes; on a phone or touch screen, stacked bottom sheets with back and a breadcrumb trail. Injury risk and energy show exact breakdowns (`riskTip`, `energyTip`).
- **Inbox:** news items get ids (`nid`), and `seenId` marks them read. Toasts became the ticker (`tickPush`).
- **Lily's Train screen:** sub-tabs Hours / Body / Abilities / Specialization / Practice / Shop. Hours is a table on a computer (rating against ceiling, XP to the next point) and compact rows on a phone. The court strip shows the drill getting the most hours.
- **Eli's Week screen:** sub-tabs Week plan / Hours / Body / Abilities.
- **Simulator on a computer:** two columns (match setup | Bare's card, players, history).
- **Look:** the clean style is now the default (Inter and Space Grotesk). Classic can still be picked in Visuals.
- **Match fixes:**
  - The blocker can't touch rolls, high lines or cuts.
  - Deep placed shots are chased by the defender, not the blocker.
  - A blocked roll, high line, poke or cut animates as a flat ball into the hands.
  - Block rates are unchanged.

## UI fixes: measurements sheet, tooltips, scenes, Esc (Dec 2)
- **Body measurements sheet** (`askMaybe`, `ASK`): never opens on launch or over the main menu. New careers set the numbers on their start screens (Lily: parents' heights and build; Rec: "Edit measurements"), and starting a Rec career marks `C.asked.eli`. The sheet only opens once, on entering a career saved before v106 that was never confirmed (Lily: `bdEst && !asked.lily`; Rec: an existing `C.ec` with no `C.eliBody` and no `asked.eli`). On claude.ai it waits for the first `career/main` snapshot (`ASK_DB`), and an open sheet closes itself if the snapshot shows it was already answered. Before, it opened 2.5 s after launch with the not-yet-loaded save, so it reappeared on every visit. If an account save arrives during a watched career match, the automatic sheet waits until the player enters that career again. `cmBodyFix` still runs on load so exports include the filled-in body.
- **Tooltips on phone/touch:** hover and focus no longer open the bottom sheet (`tipSheetMode()` guard on the old `mouseover`/`focusin` listeners). A tap also sends a mouseover, which used to pop the sheet over the button just tapped, including Continue. Tap a "?" chip or a stat chip, or press and hold a button, to read it.
- **Scenes:** the typewriter text reserves its full height (`.stGhost`), so the answer buttons don't move while it types.
- **Esc:** one window-level handler closes only the top layer, in this order: dropdown, tooltip or tooltip sheet, measurements sheet (= Keep the estimates / Cancel), wardrobe, hub sheet, stadium drawer or stadium. With nothing open, it opens the main menu. Before, one press did all of them at once, and on the measurements sheet it also flipped the units.
