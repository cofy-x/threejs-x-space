"""Generate unique concrete and blade-finish plates from analytic masks and filtered noise."""

import argparse
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates


def plate(name, fields, quality):
    path = output / f"{name}.webp"
    rgb = (np.clip(fields, 0, 255) + 0.5).astype(np.uint8)
    Image.fromarray(rgb).save(path, quality=quality, method=6)
    print(name, path.stat().st_size)


def noise(size, scale, along=None):
    a = rng.standard_normal((size, size), dtype="f")
    if scale:
        a = gaussian_filter(a, (scale, along or scale), mode="wrap")
    return a / np.std(a)


def pavement():
    size = 2048
    scale = 32 / size
    y, x = (np.mgrid[:size, :size].astype("f") - size / 2) * scale
    long = noise(size, 44)
    medium = noise(size, 8)
    grains = noise(size, 0)
    aggregate = noise(size, 1.4)
    wear = medium * 0.21 + grains + aggregate * 0.48
    floor = 115 + 5.2 * long + 2.8 * medium + 2.7 * grains + 3.8 * aggregate
    # Saw cuts and their chalky edges across the concrete slabs.
    for v in (x, y):
        offset = (v + 0.006 * aggregate) % 3.84
        floor -= np.exp(-((offset - 1.92) / 0.017) ** 2) * 29
        floor += np.exp(-((offset - 1.894) / 0.024) ** 2) * 7
    floor -= 24 * np.clip(aggregate * 0.34 - 0.7 + medium * 0.12, 0, 1)
    for s in (-1, 1):
        # Curved tyre runs cross two fainter sets of parallel tracks.
        for radius in (6.4, 7.25):
            d = np.hypot(x - 4.11 * s, y + 1.75) - radius
            edge = np.exp(-((d / 0.119) ** 4))
            tread = 13 + 4 * np.sin(171 * d) + 3.3 * np.cos(249 * d)
            floor -= edge * tread * np.clip(0.66 + wear * 0.21 + long * 0.32, 0, 1)
        for off in (0.93, 1.091):
            d = x - s * off - 0.006 * np.sin(y * 2)
            floor -= 11 * np.exp(-(d / 0.041) ** 4) * np.clip(0.58 + medium * 0.33, 0, 1)
    for cx, cy, r in ((1.07, -1.493, 0.71), (1.68, 0.079, 0.195), (-1.121, 2.328, 0.416), (2.562, -2.91, 0.482)):
        patch = np.hypot(x - cx, 1.38 * (y - cy))
        oil = np.clip((r - patch + 0.053 * medium + 0.018 * wear) * 16, 0, 1)
        floor -= (18.3 + medium * 6.8) * oil
    rgb = np.stack((floor * 0.93, floor * 0.966, floor), axis=-1)
    # A faded safety rectangle with interrupted corners and apron chevrons.
    for color, mask in (
        ((211, 151, 55), ((abs(abs(x) - 2.313) < 0.047) & (abs(y) < 2.983))
         | ((abs(abs(y) - 2.983) < 0.047) & (abs(x) > 0.56) & (abs(x) < 2.36))),
        ((214, 215, 213), (abs(abs(x) - 2.473) < 0.023) & (abs(y) < 3.13) & (abs(y) % 1.12 < 0.79)),
        ((194, 127, 42), (abs(x + 4.36) < 0.158) & ((y + x) % 0.351 < 0.167)),
    ):
        amount = np.clip(0.765 + 0.218 * wear + 0.134 * long + 0.18 * medium, 0, 1) * mask
        rgb += (np.array(color, dtype="f") - rgb) * amount[:, :, None]
    plate("bay", rgb, 69)


def hand_brushed():
    size = 768
    y, x = np.mgrid[:size, :size].astype("f")
    lengthwise = noise(size, 57, 0.42)
    body = noise(size, 85, 6.5) * 0.61 + noise(size, 20, 4.3) * 0.36 + noise(size, 1.2) * 0.13
    fine = noise(size, 5, 0.4) * 0.48 + lengthwise * 0.42 + noise(size, 0) * 0.64
    warp = 0.66 * np.sin(y / size * np.pi * 8) + 0.25 * noise(size, 21)
    fine = map_coordinates(fine, [y, x + warp], order=1, mode="wrap")
    scores = np.zeros_like(fine)
    for _ in range(193):
        a = rng.normal(0, 0.34)
        t = np.arange(rng.integers(8, 146), dtype="f")
        col = rng.integers(size) + t * np.sin(a) + 0.0013 * t**2
        row = rng.integers(size) + t * np.cos(a)
        scores[row.astype(int) % size, col.astype(int) % size] = np.sin(t * np.pi / len(t)) * rng.uniform(0.3, 1)
    scores = gaussian_filter(scores, 0.53, mode="wrap")
    pits = np.maximum(noise(size, 0) - 2.7, 0)
    plate("drawn", np.stack((128 + 33 * body, 128 + 31 * fine, 248 - 316 * scores - 121 * pits), axis=-1), 82)


args = argparse.ArgumentParser(description=__doc__)
args.add_argument("--out", type=Path, required=True)
output = args.parse_args().out.resolve()
output.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(74184)
pavement()
hand_brushed()
