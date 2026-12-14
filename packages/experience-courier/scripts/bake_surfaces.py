"""Create both seamless 4x4 material atlases for the miniature set.

Order matches surfaces in art/materials.ts. Colors modulate the base paint.
The second map packs tangent X, tangent Y and perceptual roughness.
"""
from pathlib import Path
import argparse

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
from scipy.spatial import cKDTree

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path, help="Directory for both WebP atlases")
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)
size = 384
rng = np.random.default_rng(192503)
y, x = np.mgrid[:size, :size].astype(float) / size
tau = np.pi * 2


def noise(u, v=None, dx=0, dy=0):
    v = v or u
    data = rng.standard_normal((v, u))
    return map_coordinates(data, ((y + dy) * v, (x + dx) * u), order=3, mode="grid-wrap")


def fbm(n, levels=5):
    return sum(noise(n * 2**i) * .65**i for i in range(levels))


def smooth(a, b, val):
    alpha = np.clip((val - a) / (b - a), 0, 1)
    return alpha**2 * (3 - 2 * alpha)


def scratches(count, length=.08, width=.001):
    depth = np.zeros_like(x)
    for _ in range(count):
        u, v, angle = rng.random(3)
        span, angle = rng.uniform(.1, 1) * length, angle * 2 * np.pi
        local_x = (x - u + .5) % 1 - .5
        local_y = (y - v + .5) % 1 - .5
        a = local_x * np.cos(angle) + local_y * np.sin(angle)
        b = local_x * np.sin(angle) - local_y * np.cos(angle)
        depth += np.exp(-((a / span)**2 + (b / width)**2)) * rng.uniform(.3, 1)
    return np.minimum(depth, 1)


def cracks(count, warp, width):
    sites = rng.random((count, 2))
    points = np.stack(((x + warp * fbm(5)) % 1, (y + warp * fbm(5)) % 1), -1)
    distances = cKDTree(sites, boxsize=1).query(points, k=2)[0]
    return 1 - smooth(0, width, distances[:, :, 1] - distances[:, :, 0])


maps = []
def paint(bright, height, rough, strength, pigment=(1, 1, 1), accent=0):
    tint = np.ones((size, size, 3)) + np.expand_dims(accent, -1) * (np.asarray(pigment) - 1)
    albedo = tint * np.expand_dims(bright, -1)
    gx, gy = [strength * (np.roll(height, 1, axis) - np.roll(height, -1, axis))
              for axis in (1, 0)]
    norm = .5 / np.sqrt(1 + gx**2 + gy**2)
    maps.append((albedo, np.stack((.5 + gx * norm, .5 - gy * norm, rough), -1)))


# Brass, oxidized copper and cast iron. Condensation streaks meet little
# pockets of oxidation and fine abrasions on an otherwise polished surface.
marks = scratches(170)
for i, patina in enumerate(((.49, .78, .71), (1.16, .74, .54), (1.4, .70, .29))):
    freckles = noise(159)
    cloudy = fbm(4, 6)
    dust = smooth(.7 + (i == 0) * .9, 2.65, cloudy + freckles * .23 + noise(44, 3) * .33)
    score = marks * (1.4 if i == 0 else 1.)
    grain = .3 * noise(2, 166) + .55 * freckles
    rough = (.35, .55, .48)[i] + grain * .08 + cloudy * .07 + dust * .24 - score * .14
    paint(.941 + .04 * grain - .031 * cloudy - score * .15, .04 * grain - .4 * score + dust,
          rough, (.40, .51, .93)[i], patina, dust)

# Wet paving, broken slate, lime plaster, roof clay.
for i, roughness in enumerate((.62, .53, .81, .64)):
    variation = fbm(4, 6)
    grit = noise(158)
    flakes = smooth(1.1, 2.4, noise(54) + grit * .45)
    cut = cracks(8, .008, .007) * smooth(-.6, 1.2, noise(6)) if i < 2 else 0
    wet = smooth(.25, 1.4, fbm(3)) if i < 2 else 0
    lime = smooth(.6, 2.3, variation + grit * .45)
    run = noise(28, 2) * .034 if i == 3 else 0
    paint(.923 + .036 * variation + .028 * grit - .13 * flakes - .24 * cut - .092 * wet + run,
          .38 * variation + .094 * grit - .32 * flakes - .72 * cut + run,
          roughness + variation * .06 + .067 * grit - wet * .35, (.73, .56, .48, .45)[i],
          (.88, .95, .73) if i < 2 else (1.10, 1.02, .91), lime)

# A sawn plank. Warp the annual rings around knots instead of printing a
# repeating straight stripe, then split a few fibres along that warped flow.
warp = noise(4, 5) * .012 + noise(7, 11) * .002
knots = np.zeros_like(x)
for u, v in ((.19, .29), (.79, .46), (.4, .79)):
    dx, dy = (x - u + .5) % 1 - .5, (y - v + .5) % 1 - .5
    r = np.hypot(dx * .43, dy)
    warp += np.exp(-110 * r**2) * dy * 1.34
    knots += np.exp(-1300 * r**2) * (1. + .56 * np.sin(440 * r))
grain = noise(6, 158, dy=warp) * .42 + noise(2, 44, dy=warp) * .62
rings = np.sin(tau * 23 * (y + warp)) * .51 + np.sin(tau * 41 * (y + warp)) * .23
split = smooth(1., 2.35, grain + noise(7, 5) * .22)
paint(.908 + rings * .052 + grain * .062 - knots * .33 - .32 * split + noise(2, 20) * .027,
      .13 * rings + .18 * grain - .42 * knots - .5 * split,
      .59 - grain * .08 + .16 * split + .08 * noise(8), .8, (.96, .84, .74), split + knots * .45)

# Furrowed bark, herbaceous turf, split stone and small leaves.
bark = noise(32, 4, dx=noise(6, 3) * .014) * .8 + noise(77, 13) * .36
seams = smooth(.6, 2.4, bark)
paint(.87 + .071 * bark - .43 * seams + .05 * noise(86, 31), .23 * bark - seams,
      .79 + .08 * noise(57), 1.4, (.76, .95, .56), smooth(.6, 2., fbm(4)))
field = fbm(4)
litter = noise(90, 138)
paint(.923 + .063 * field + .071 * litter, field * .32 + litter * .19,
      .78 + .08 * field, 1.3, (1.2, .93, .75), smooth(.2, 1.7, field + litter))
veins = cracks(25, .011, .012)
strata = noise(5, 28, dy=noise(5) * .02)
rock = fbm(5)
paint(.89 + .049 * rock - .25 * veins + .039 * strata + .054 * noise(180),
      rock * .47 - .58 * veins + strata * .27, .79 + .08 * rock,
      .92, (.91, .97, .79), smooth(.1, 2., fbm(3)))
veins = np.maximum(1 - smooth(.001, .009, abs(x - .5)),
                   smooth(.96, 1., np.sin(tau * (y - abs(x - .5) * .37) * 8)) * .56)
paint(.927 + .092 * veins + .044 * fbm(6), .22 * veins + .041 * noise(63),
      .62 + .09 * noise(5), .57, (1.12, 1., .74), x)

# Woven linen, braided rope, printed stock and painted enamel.
weave = np.sin(tau * 68 * x) * np.cos(tau * 64 * y)
cloth = weave * .095 + noise(133) * .045 + noise(12) * .04
paint(.915 + cloth, cloth * 1.26, .8 + cloth, 1.4, (.93, .88, .77), smooth(.9, 2.5, fbm(4)))
braid = np.sin(tau * (x * 6 + y * 10)) + .42 * np.sin(tau * (x * 19 + y * 41))
paint(.879 + .081 * braid + .046 * noise(95), braid * .35, .81 + .061 * braid, .97)
pulp = .053 * noise(163) + .017 * noise(5, 130)
paint(.949 + pulp + .021 * fbm(3), pulp, .77 + pulp, .64, (.95, .89, .8), smooth(.6, 2., fbm(4)))
chips = smooth(2.4, 3., fbm(5, 6) + noise(120) * .17) * .84
paint(.966 + .027 * noise(127) + .022 * fbm(6) - .24 * marks - .46 * chips,
      .032 * noise(120) - marks * .2 - chips * .52, .36 + .065 * noise(15) + .32 * chips, .55,
      (.97, .81, .63), chips)

assert len(maps) == 16
for i, name in enumerate(("surfaces", "relief")):
    data = np.vstack([np.hstack([pair[i] for pair in maps[row:row+4]]) for row in range(0, 16, 4)])
    image = Image.fromarray(np.uint8(np.clip(data * 255, 0, 255)))
    image.save(args.output / (name + ".webp"), quality=87 if i == 0 else 92, method=6)
