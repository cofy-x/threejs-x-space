"""Build seamless monochrome height plates in the chosen output directory."""
import argparse
from pathlib import Path
import numpy as np
from scipy.ndimage import gaussian_filter, map_coordinates, distance_transform_edt
from PIL import Image

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out', type=Path, required=True)
out = parser.parse_args().out
out.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(3185)
size = 768
y, x = np.mgrid[:size, :size]


def noise(vertical, horizontal=None):
    sigma = (vertical, horizontal if horizontal is not None else vertical)
    data = gaussian_filter(rng.standard_normal(x.shape), sigma, mode='wrap')
    return data / data.std()


def plate(name, data):
    tone = np.clip(data * 31 + 128, 0, 255).astype(np.uint8)
    Image.fromarray(tone).save(out / (name + '.webp'), quality=90, method=6)


def scratch(length, width, count, fan):
    # Divergent short scores left by a tool or an abrasive brush.
    surface = x.astype(float) * 0
    for _ in range(count):
        i, j = rng.integers(size, size=2)
        strength = rng.uniform(.25, 1.4)
        d = int(length * rng.uniform(.15, 1.)) + 2
        theta = rng.normal(0, fan)
        u = np.arange(d)
        xs = (i + u * np.cos(theta)).astype(int)
        ys = (j + u * np.sin(theta) + rng.normal(0, .13, d)).astype(int)
        surface[ys % size, xs % size] -= strength * np.sin(u * np.pi / d)
    return gaussian_filter(surface, width, mode='wrap')


stain = noise(16) * .21 + noise(2) * .19
plate('ground', noise(.22, 18) * .86 + noise(.48, 120) * .27 + noise(.28) * .21 + stain
      + 2.3 * scratch(135, .48, 370, .35))
pits = (rng.random(x.shape) > .994)
pores = np.exp(-distance_transform_edt(~pits) ** 2 / 1.5)
plate('cast', noise(.62) * .65 + noise(.11) * .34 + noise(5) * .18 + stain - 1.9 * pores
      + scratch(63, .32, 145, 2.1))
r = noise(38, 92) * 8.5 + noise(9, 120) * 1.7
grain = np.sin((y + r) * (2 * np.pi * 23 / size))
fibre = map_coordinates(noise(.54, 29), [y + r, x], mode='grid-wrap')
plate('walnut', np.abs(grain) ** .55 * 1.22 - .8 + fibre * .47 + .52 * noise(26, 115)
      + noise(1.2, 9) * .29 + noise(.29) * .17 - pores * .6)
