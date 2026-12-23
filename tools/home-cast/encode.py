"""Turns render.mjs's frames into the landing page's cast: <id>.webp (a still) and
<id>-loop.webp (12 frames a second, transparent). Needs Pillow.

    python3 tools/home-cast/encode.py <frames folder> apps/web/public/home/cast
"""

import sys
from pathlib import Path

from PIL import Image

HEIGHT = 480
FRAME_MS = 83
STILL_ONLY = {"worker"}


def visible_box(image):
    return image.getchannel("A").point(lambda a: 255 if a > 12 else 0).getbbox()


def main(source: Path, target: Path) -> None:
    target.mkdir(parents=True, exist_ok=True)
    for folder in sorted(p for p in source.iterdir() if p.is_dir()):
        frames = [Image.open(p).convert("RGBA") for p in sorted(folder.glob("*.png"))]
        boxes = [visible_box(f) for f in frames]
        # One crop for the whole loop, so the feet stay put.
        box = (
            min(b[0] for b in boxes),
            min(b[1] for b in boxes),
            max(b[2] for b in boxes),
            max(b[3] for b in boxes),
        )
        width = round((box[2] - box[0]) * HEIGHT / (box[3] - box[1]))
        frames = [f.crop(box).resize((width, HEIGHT), Image.LANCZOS) for f in frames]
        still = target / f"{folder.name}.webp"
        frames[0].save(still, quality=84, method=6)
        sizes = [f"{still.stat().st_size // 1024} KB"]
        if folder.name not in STILL_ONLY:
            loop = target / f"{folder.name}-loop.webp"
            frames[0].save(
                loop,
                save_all=True,
                append_images=frames[1:],
                duration=FRAME_MS,
                loop=0,
                quality=46,
                alpha_quality=60,
                method=4,
            )
            sizes.append(f"{loop.stat().st_size // 1024} KB")
        print(f"{folder.name}: {width}x{HEIGHT}, {', '.join(sizes)}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
