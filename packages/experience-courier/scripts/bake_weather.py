"""Generate a periodic, sunlit volume. No cameras, projection or sky images.

Run with a destination directory. The RGB channels store density, directional
visibility and hemispheric visibility in 64 horizontal slices of 192 x 192.
The detail volume is a small repeating erosion field for the ray marcher.
"""
from pathlib import Path
import argparse
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
folder = parser.parse_args().output
folder.mkdir(exist_ok=True, parents=True)
rng = np.random.default_rng(510092)


def pack(name, field):
    slices, n = field.shape[:2]
    data = field.reshape(8, 8, n, n, -1).transpose(0, 2, 1, 3, 4).reshape(8*n, 8*n, -1)
    pixels = np.uint8(np.clip(data * 255, 0, 255))
    if pixels.shape[2] == 1:
        Image.fromarray(pixels[:, :, 0]).save(folder / (name + ".png"), optimize=True)
    else:
        Image.fromarray(pixels).save(folder / (name + ".webp"), quality=96, method=6)


def smooth(a, b, val):
    t = np.clip((val - a) / (b - a), 0, 1)
    return t*t*(3 - 2*t)


def noise(n, count, vertical, samples):
    field = rng.standard_normal((vertical, count, count)).astype("float32")
    # Periodic cubic interpolation without flattening the boundary gradient.
    points = np.mgrid[:samples, :n, :n].astype("float32")
    points *= np.asarray((vertical / samples, count / n, count / n))[:, None, None, None]
    return ndi.map_coordinates(field, points, mode="grid-wrap", order=3)


def billows(n, cells, vertical, samples):
    # Irregular 3D cells, including points across each edge of the tile.
    sites = rng.random((cells*cells*vertical, 3)) * (vertical, cells, cells)
    grid = np.mgrid[:samples, :n, :n].astype("float32")
    grid *= np.asarray((vertical / samples, cells / n, cells / n))[:, None, None, None]
    tree = cKDTree(sites, boxsize=[vertical, cells, cells])
    dist = tree.query(grid.transpose(1, 2, 3, 0), workers=10)[0]
    return (1 - np.minimum(dist, 1.)).astype("float32")


def integrate(density, dx, dz):
    cumulative = np.zeros_like(density)
    for k in range(density.shape[0] - 2, -1, -1):
        layer = cumulative[k + 1] + .5 * (density[k + 1] + density[k])
        cumulative[k] = ndi.shift(layer, (-dz, -dx), order=1, mode="grid-wrap")
    return cumulative * np.hypot(1, np.hypot(dx, dz))


n = 192
h = 64
alt = np.linspace(0, 1, h, dtype="float32")[:, None, None]
base = noise(n, 5, 1, 1)
bank = noise(n, 8, 2, h)
cell = billows(n, 9, 3, h)
grain = billows(n, 20, 6, h)
tuft = billows(n, 42, 14, h)
top = .42 + .095*base + .055*bank + .31*cell + .166*grain + .039*tuft
# Broad towers taper with height. Leave channels on the bottom of the deck
# to keep the silhouette varied when looking sideways through a valley.
coverage = top - alt - .13
coverage += .057 * noise(n, 18, 6, h) + .024 * noise(n, 46, 15, h)
coverage *= .93 + .16 * grain
density = smooth(-.13, .085, coverage) * smooth(.005, .21, alt + base*.034) * smooth(1., .91, alt)
density *= smooth(.075, .2, top) * (.73 + .3*cell)
density[:2] = density[-2:] = 0.
sun = integrate(density, 2.42, -.65)
sky = integrate(density, 0., 0.)
# Beer transmittance plus a longer tail for diffuse multiple scattering.
lit = .70 * np.exp(-.082 * sun) + .30 * np.exp(-.019 * sun)
open_sky = np.exp(-.055 * ndi.gaussian_filter(sky, (1, 2, 2), mode="wrap"))
pack("weather", np.stack((density, lit, open_sky), axis=-1))
detail = .47 * billows(h, 5, 5, h) + .32 * billows(h, 10, 10, h) + .21 * billows(h, 22, 22, h)
pack("wisps", .5 + .85 * (detail - .48) + .074 * noise(h, 7, 7, h))
