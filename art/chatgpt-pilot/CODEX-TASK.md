# Codex test task: two pose frames

A test of whether Codex can make the game's pixel-art frames on its own, matching the art Eli made with the ChatGPT app. Nothing in the game changes. Read `AGENTS.md` and `art/chatgpt-pilot/README.md` first.

## Setup

- Start from the branch `claude/upbeat-johnson-y143zo` (the pilot files are only there). Work on `codex/pilot-dive-celebrate`.
- Open the pull request against `claude/upbeat-johnson-y143zo`, not `main`.

## The master

`art/chatgpt-pilot/poses-on-4png-master.png`: 24 approved frames, 4 columns × 6 rows of 48×48 cells. Cell 1 (top left) is the master idle. Every frame uses the same body: head size, limb lengths and thickness, and the same 5 colors.

| Color | Use |
|---|---|
| `#1b2340` | outline |
| `#535363` | darkest shade |
| `#74747f` | dark shade |
| `#a4a4b0` | main body color (most pixels) |
| `#d4d4dc` | small highlights on top edges and the face |

## Make

`art/chatgpt-pilot/codex-test/dive-celebrate.png`: 96×48 pixels, 2 cells of 48×48, transparent background. Write the PNG with code, pixel by pixel, at exactly 1 pixel per cell pixel.

1. **Dive.** Start from the lunge (row 2, column 4) and edit it. Body stretched out flat, chest just above the sand, both arms reaching forward along the ground, legs straight behind. Lowest point on row 37.
2. **Celebrate.** Start from the idle (row 1, column 1) and edit it. Feet on the sand, both arms raised in a V, facing right, head visible.

Rules:
- Build each frame by editing a master frame. Never draw a body from scratch: earlier attempts that did turned into blocky shapes.
- The outline goes only around the outer edge.
- No see-through holes inside the body, and no loose pixels.
- Facing right, three-quarter view, like the master.
- Stay at least 1 pixel inside every cell edge.

## Check before opening the pull request

```bash
node art/chatgpt-pilot/tools/check-poses.js art/chatgpt-pilot/codex-test/dive-celebrate.png
node art/chatgpt-pilot/tools/enlarge.js art/chatgpt-pilot/codex-test/dive-celebrate.png art/chatgpt-pilot/codex-test/dive-celebrate-8x.png 8
```

The checker needs only Node. Fix until it prints "All cells pass". Then look at the 8× picture if you can view images, and compare the body with the master's. The checker can't judge the pose or the style.

## Pull request

- Include the 8× picture.
- Paste the checker output.
- Say how many tries it took.
- Say what you couldn't judge yourself.
