"""Verify the hand-edited native candidate, its source, and its 8x proof (Python + Pillow)."""

import hashlib
import json
from pathlib import Path

from PIL import Image, ImageColor


ROOT = Path(__file__).resolve().parent
SOURCE_SHA = "756966f92bfab069f36ec3e0b4819906681dde8e0e63ea0dd4dfbbc341169e36"
COLORS = {".": (0, 0, 0, 0)}
for symbol, color in zip("odsmh", ("#1B2340", "#535363", "#74747F", "#A4A4B0", "#D4D4DC")):
    COLORS[symbol] = ImageColor.getrgb(color) + (255,)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def validate():
    source = ROOT / "source/approved.png"
    require(hashlib.sha256(source.read_bytes()).hexdigest() == SOURCE_SHA, "Wrong approved master")
    original = Image.open(source).convert("RGBA")
    candidate = Image.open(ROOT / "candidate.png").convert("RGBA")
    manifest = json.loads((ROOT / "atlas.json").read_text())
    frames = manifest["frames"]
    edits = json.loads((ROOT / "pixel-edits.json").read_text())
    require(original.size == candidate.size == (384, 384), "Unexpected atlas size")
    require(manifest["cell"] == 48 and manifest["ground"] == 37, "Unexpected cell registration")
    require(len(frames) == manifest["count"] == 57 and edits.keys() <= frames.keys(), "Frame list mismatch")
    counts = candidate.getcolors(maxcolors=len(COLORS))
    require(counts and {color for count, color in counts} == set(COLORS.values()), "Unexpected palette or alpha value")

    rebuilt = original.copy()
    total_delta = 0
    for i, (name, frame) in enumerate(frames.items()):
        x, y = frame["x"], frame["y"]
        require((x, y, frame["w"], frame["h"]) == (i % 8 * 48, i // 8 * 48, 48, 48), name)
        touched = set()
        for start, row, before, after in edits.get(name, []):
            require(len(before) == len(after) > 0 and 0 <= row < 48 and
                    0 <= start < start + len(before) <= 48, f"{name} edit crosses a cell")
            for offset, (old, new) in enumerate(zip(before, after)):
                point = (x + start + offset, y + row)
                require(point not in touched and old != new, f"{name} duplicate or empty edit at {point}")
                require(rebuilt.getpixel(point) == COLORS[old], f"{name} wrong source color at {point}")
                rebuilt.putpixel(point, COLORS[new])
                touched.add(point)
        total_delta += len(touched)
        cell = candidate.crop((x, y, x + 48, y + 48))
        mask = cell.getchannel("A")
        left, top, right, bottom = mask.getbbox()
        require(left >= 1 and top >= 1 and right <= 47 and bottom == 38, f"{name} margin or ground")
        for py in range(top, bottom):
            for px in range(left, right):
                if mask.getpixel((px, py)):
                    neighbors = [(px - 1, py), (px + 1, py), (px, py - 1), (px, py + 1)]
                    require(any(mask.getpixel(pt) for pt in neighbors), f"{name} loose pixel at {(px, py)}")
    require(not candidate.crop((48, 336, 384, 384)).getchannel("A").getbbox(), "Unused cells contain art")
    require(rebuilt.tobytes() == candidate.tobytes(), "Replaying the edits did not reproduce the candidate")

    preview = Image.open(ROOT / "candidate-8x-labeled.png").convert("RGBA")
    require(preview.size == (3072, 3072), "Wrong enlargement")
    native8 = candidate.resize(preview.size, Image.Resampling.NEAREST)
    # In each row the first 39 native pixels contain the whole figure and its margins.
    for row in range(8):
        top = row * 48 * 8
        band = (0, top, preview.width, top + 39 * 8)
        require(preview.crop(band).tobytes() == native8.crop(band).tobytes(),
                f"Art or transparency changed in 8x proof row {row + 1}")
    print(f"{len(frames)} poses, {64 - len(frames)} empty cells, {len(edits)} edited, "
          f"{len(frames) - len(edits)} identical, {total_delta} changed native pixels")
    print("Exact edit replay, palette, alpha, margins, baseline, loose-pixel and 8x checks passed.")


if __name__ == "__main__":
    validate()
