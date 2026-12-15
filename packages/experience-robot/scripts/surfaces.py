"""Authored material channels. No photographs. Run in Python with NumPy and Pillow."""

from argparse import ArgumentParser
from math import cos, pi, sin, tau
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


class Tile:
    def __init__(self, n, seed):
        self.n = n
        self.rng = np.random.default_rng(seed)
        self.y, self.x = (np.indices((n, n), dtype="f") + 0.5) / n

    def noise(self, w, h=None):
        h = h or w
        grid = self.rng.standard_normal((h, w), dtype="f")
        padded = Image.fromarray(np.pad(grid, 2, mode="wrap"))
        return np.asarray(
            padded.resize((self.n, self.n), Image.Resampling.BICUBIC, box=(2, 2, w + 2, h + 2))
        )

    def fbm(self, cells, layers, amplitude=0.61, stretch=1.0):
        field = sum(
            amplitude**k * self.noise(cells * 2**k, round(stretch * cells * 2**k)) for k in range(layers)
        )
        return (field - field.mean()) / field.std()

    def gouges(self, count, length, scatter):
        sheet = Image.new("L", (self.n, self.n))
        draw = ImageDraw.Draw(sheet)
        for i in range(count):
            r = self.rng
            x, y = r.uniform(0, self.n, 2)
            angle = r.normal(0.23, scatter) if i % 4 else r.uniform(-pi, pi)
            reach = r.exponential(length)
            dx, dy = reach * cos(angle), reach * sin(angle)
            col = int(r.uniform(73, 255))
            for x0 in [0, -self.n if dx > 0 else self.n]:
                for y0 in [0, -self.n if dy > 0 else self.n]:
                    draw.line(
                        [
                            (x + x0, y + y0),
                            (x + x0 + dx * 0.65, y + y0 + dy * 0.65 + r.normal(0, 1.1)),
                            (x + x0 + dx, y + y0 + dy),
                        ],
                        fill=col,
                        width=1 + (i % 19 == 0),
                    )
        return np.asarray(sheet, dtype="f") / 255

    def save(self, dest, name, values, quality):
        data = (np.stack(values, axis=-1) * 255 + 0.5).clip(0, 255).astype("uint8")
        path = dest / name
        if name.endswith(".jpg"):
            Image.fromarray(data).save(path, quality=quality, subsampling=0, optimize=True)
        else:
            Image.fromarray(data).save(path, quality=quality, method=6)
        print(name, path.stat().st_size)


def stock(dest):
    tile = Tile(1024, 4121)
    # Mask used on the cast covers, seals and painted panels. Centre frequencies
    # are deliberately shared between the surface erosion and the roughness.
    erosion = tile.fbm(6, 7, 0.78)
    pitting = tile.fbm(108, 3)
    slurry = tile.fbm(42, 4, 0.58, 0.083)
    scratches = tile.gouges(1436, 32, 0.36) * (0.73 + 0.25 * tile.noise(56))
    water = tile.fbm(16, 5, 0.73)
    rain = np.clip(tile.noise(148) + 0.22 * water - 1.14, 0, 1)
    # Shallow overlapping ridges of grease left by handling the alloy.
    smudge = np.zeros_like(erosion)
    for i in range(9):
        x, y = tile.rng.uniform(0.09, 0.91, 2)
        dx, dy = tile.x - x, (tile.y - y) * 0.724
        a = tile.rng.uniform(0, tau)
        r = np.hypot(
            dx * np.cos(a) - dy * np.sin(a), 0.81 * (dx * np.sin(a) + dy * np.cos(a)) + 0.002 * erosion
        )
        smudge += np.clip(1 - (r / 0.041) ** 2, 0, 1) * (0.53 + 0.47 * np.cos(1939 * r))
    tile.save(
        dest,
        "stock.webp",
        [
            0.042 + 0.879 * scratches + 0.171 * rain + 0.118 * smudge,
            0.5 + 0.131 * erosion + 0.057 * pitting + 0.071 * slurry,
            0.495 + 0.149 * water + 0.059 * slurry + 0.17 * rain + 0.29 * smudge,
        ],
        91,
    )


def apron(dest):
    tile = Tile(1536, 4917)
    height = tile.fbm(12, 7, 0.764)
    stone = tile.fbm(173, 4, 0.693)
    cuts = tile.gouges(2171, 39, 1.32)
    grit = tile.noise(tile.n)
    pores = np.clip(stone - 1.899 + 0.153 * grit, 0, 1)
    relief = 0.108 * stone + 0.285 * height + 0.086 * grit - 1.07 * pores - 0.437 * cuts
    sx = np.roll(relief, 1, axis=1) - np.roll(relief, -1, axis=1)
    sy = np.roll(relief, 1, axis=0) - np.roll(relief, -1, axis=0)
    tile.save(
        dest,
        "concrete.jpg",
        [
            0.5 + 0.31 * sx,
            0.5 + 0.31 * sy,
            0.541 + 0.062 * height + 0.076 * stone + 0.05 * grit - 0.177 * cuts,
        ],
        85,
    )
    # Larger low spots collect sheet water. Two partially overlapping arcs of
    # worn tread and a straight pair of tracks run past the access plates.
    tile = Tile(1024, 4991)
    x, z = (tile.x - 0.5) * 20, (tile.y - 0.5) * 20
    level = tile.fbm(4, 8, 0.594)
    islands = tile.fbm(9, 6, 0.721)
    surface = tile.fbm(18, 5, 0.72)
    track = np.zeros_like(level)
    for d, phase in [
        (abs(x) - 0.966, z),
        (np.abs(np.hypot(x - 9, z + 3.36) - 8.72) - 0.972, x * 0.34 + z),
        (np.abs(x - 0.587 * z - 3.586) - 1.05, z - 0.38 * x),
    ]:
        width = np.clip((0.192 - np.abs(d + 0.023 * surface)) / 0.038, 0, 1)
        grooves = 0.081 * np.cos(d * 116) + 0.142 * np.cos(phase * 36 - d * 32)
        track += width * (0.591 + grooves + 0.175 * surface)
    stain = np.clip(0.42 * surface - 0.32 * islands - 0.696, 0, 1)
    tile.save(
        dest,
        "apron.webp",
        [
            0.538 + 0.136 * level + 0.05 * islands + 0.024 * surface,
            0.484 + 0.101 * surface - 0.293 * track - 0.126 * stain,
            0.43 + 0.204 * islands + 0.298 * stain,
        ],
        93,
    )


def cloud(dest):
    tile = Tile(512, 641)
    tile.save(
        dest,
        "weather.webp",
        [
            0.5 + 0.17 * tile.fbm(5, 7, 0.66),
            0.5 + 0.16 * tile.fbm(9, 6, 0.74),
            0.5 + 0.16 * tile.fbm(16, 5, 0.61),
        ],
        92,
    )


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    dest = parser.parse_args().out / "src/assets"
    dest.mkdir(parents=True, exist_ok=True)
    stock(dest)
    apron(dest)
    cloud(dest)
