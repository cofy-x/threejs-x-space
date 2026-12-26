"""Export camera studies or a timed walk from the local Vite review page."""
from argparse import ArgumentParser
from base64 import b64decode
from pathlib import Path

from playwright.sync_api import sync_playwright

# Seconds along Auto walk, optionally followed by X, Z, eye height, yaw and pitch.
# Overrides change only the final camera position. The wake still has a history.
views = [
    (0,), (4.4, 25.25, 32, 2.62, 2.38, -.51), (2.7, 25, 32, 2.62, 1.48, .79),
    (15.65,), (23.6, 6.71, 28.54, 2.62, .66, -.172), (6.2, 21, 31.97, 2.62, 1.51, -.83),
    (30, 6.72, 17.44, 2.62, -.746, -.127), (39, 6.53, 15.72, 2.62, 1.28, -1.12),
    (48.4,), (34, .23, -.68, 5.5, 0, -.15), (64,), (78.7,), (84.7,),
    (86.65, .01, -.78, 5.5, .074, -.87), (94.3,), (117, -.25, .67, 5.5, 3.15, -.17),
    (132.8,), (133, -4.265, -16.55, 1.78, -1.57, -1.14),
    (82.7, -4.23, -16, 1.78, -2.868, -.056), (28.6, 7.04, 18.5, 2.62, -.71, -.176),
    (99, -.18, .74, 5.5, 3.14, -.34), (16.1, 8.99, 29, 2.62, 1.3, -.131),
]


def render(page, path, dt, pose, quality):
    stats, image = page.evaluate("a => step(...a)", [dt, pose, quality])
    path.write_bytes(b64decode(image.split(",")[1]))
    print(path.name, stats["calls"], stats["triangles"], flush=True)


def seek(page, frames):
    page.evaluate("""n => {
        walk.reset()
        walk.toggle()
        for (let i = 0; i < n; i++) advance(1/24)
    }""", frames)


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    parser.add_argument("--url", default="http://127.0.0.1:18302")
    parser.add_argument("--frames", nargs=2, type=int, metavar=("START", "STOP"),
                        help="Export a half-open frame range at 24 fps instead of stills")
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    width = 1280 if args.frames else 1920
    with sync_playwright() as tool:
        browser = tool.chromium.launch()
        page = browser.new_page(viewport={"width": width, "height": width * 9 // 16})
        page.goto(args.url.rstrip("/") + "/scripts/review.html")
        page.wait_for_function("!!window.step", timeout=120000)
        if args.frames:
            start, stop = args.frames
            seek(page, max(0, start - 23))
            for _ in range(min(23, start)):
                page.evaluate("step(1/24)")
            for i in range(start, stop):
                render(page, args.output / f"{i:05}.jpg", 1 / 24, {}, .94)
        else:
            for i, (t, *pose) in enumerate(views, 1):
                seek(page, int(t * 24 + .5))
                camera = dict(zip(["x", "z", "height", "yaw", "pitch"], pose))
                render(page, args.output / f"{i:02}.jpg", 0, camera, .975)
        browser.close()


if __name__ == "__main__":
    main()
