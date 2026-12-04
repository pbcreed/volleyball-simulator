# Universal mannequin · experimental master

This candidate refines 13 of the 57 volleyball poses. The largest changes are the two dives, the passing steps of the run, and the sand brush. The other 44 poses match the approved master pixel for pixel.

## Artist review

Open the motion viewer locally. Choose **Spike**, **Running**, **Dive** or **Brushing sand** to compare the approved and candidate animations in sync. The three small columns show standing heights of 20, 24 and 32 pixels. Each sequence also has a detail view, quarter-speed playback, a scrubber and single-frame controls. [Open the offline viewer](review.html)

| Asset | What it contains |
|---|---|
| [Native candidate](candidate.png) · [approved source](source/approved.png) · [frame map](atlas.json) | Two transparent, 384 × 384 sheets with identical cell order |
| [Labeled 8× proof](candidate-8x-labeled.png) | Every native art pixel fills exactly 8 × 8 pixels. Labels sit below each figure. |
| [Changed poses](comparison.png) · [all 57 pose pairs](comparison-all.png) | The approved pose is on the left in each pair. |
| [Animation previews](animations) | 26 looping GIFs covering all 57 poses at the three review heights |
| [Frame audit](frame-audit.md) · [pixel edits](pixel-edits.json) | Decision, observation and changed-pixel count for each frame, plus the exact edits |
| [Technical results and open issues](validation.md) | Source provenance, art checks, match and save testing, and limits of the candidate |
| [Match captures](matches) | Six full screenshots, six native court captures and six match recordings |

### What changed in motion

1. **Anatomy and registration.** I inspected each cell against the approved head and stance. The pass needed a platform that cleared the knee. The block needed daylight between the palms. On the point, narrowing the wrist and bending the elbow made the index legible while the upper arm stayed relaxed.
2. **Sequence and technique.** I compared the bow, whip, contact and recovery in order. The hitting wrist now rises behind the crown while the guide arm drops in shadow. I separated the folded shin from the planted leg on both run passing frames. In the dive, the feet now trail the pelvis in flight and the chest settles on contact. A jagged heel trial was discarded. For the brush, I returned to the approved hands-on-knees pose and moved the working arm against that stance.
3. **Court size.** I reviewed every sequence against its original at 20, 24 and 32 pixels, then checked the six real match recordings. Enlarging the wrist in the fourth follow-through weakened its connection to the forearm at small size, so that cell returned to its original pixels. The existing standing breath and blink already carried at 24 and 32 pixels. Adding knee motion would have made idle look like ready.

**Artistic assessment.** I rate this candidate about **8/10 at 24–32 pixels and 7/10 at 20 pixels**. The flight-to-sand and brush transitions are the clearest gains. At the smallest phone size I could follow the approach and the dive, but could not consistently identify poke, roll and cut from the wrist alone. These are visual judgments. The repository quiz is available for a separate blind player score.

## Play the experimental match

The downloadable review bundle includes a **playtest.html** launcher. Open it, choose a height, then use **Simulator → 2v2 → Random → Play**. Open **review.html** for pose inspection or **readability/index.html** for the 40-clip quiz. The browser chooses the phone or desktop layout from the viewport width.

For a checkout, build the same self-contained HTML beside the launcher with Node:

```sh
node art/mannequin-review/build-match.js
```

The launcher passes `?atlas=20`, `?atlas=24` or `?atlas=32` to the generated match. Opening the match without a height uses the game's procedural renderer. Heights refer to the neutral standing figure on the native 640 × 320 court. A dive or crouch retains its shorter vertical silhouette. The page can scale the whole court to fit a phone.

| Actual match | Full screen | Court pixels | Recording |
|---|---|---|---|
| Desktop · 20 px | [PNG](matches/desktop-20.png) | [640 × 320](matches/desktop-20-court.png) | [WebM](matches/desktop-20.webm) |
| Desktop · 24 px | [PNG](matches/desktop-24.png) | [640 × 320](matches/desktop-24-court.png) | [WebM](matches/desktop-24.webm) |
| Desktop · 32 px | [PNG](matches/desktop-32.png) | [640 × 320](matches/desktop-32-court.png) | [WebM](matches/desktop-32.webm) |
| Phone · 20 px | [PNG](matches/phone-20.png) | [640 × 320](matches/phone-20-court.png) | [WebM](matches/phone-20.webm) |
| Phone · 24 px | [PNG](matches/phone-24.png) | [640 × 320](matches/phone-24-court.png) | [WebM](matches/phone-24.webm) |
| Phone · 32 px | [PNG](matches/phone-32.png) | [640 × 320](matches/phone-32-court.png) | [WebM](matches/phone-32.webm) |
