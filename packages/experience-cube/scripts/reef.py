"""Bake original shallow-reef geology and seamless PBR maps. See docs/reef.md."""

import subprocess
from argparse import ArgumentParser
from pathlib import Path
from tempfile import TemporaryDirectory

import fast_simplification
import numpy as np
import trimesh
from PIL import Image
from scipy import ndimage as ndi
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes


def smooth(a, b, value):
    t = np.clip((value - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blend(a, b, t):
    return a + (b - a) * t


def union(a, b, k):
    return np.minimum(a, b) - 0.25 / k * np.maximum(k - np.abs(a - b), 0) ** 2


def box(x, y, z, width, height, depth):
    return np.maximum(np.maximum(abs(x) - width, abs(y) - height), abs(z) - depth)


def shelf(x, y, z, noise):
    """Cut a tidally undercut arch across misaligned beds of limestone."""
    silt = noise(0.63, 0.24, 0.46)
    u = x + 0.18 * y - 0.08 * z + 0.14 * noise(0.97) + 0.052 * noise(0.24)
    v = y - 0.07 * x + 0.12 * z + 0.054 * silt + 0.016 * noise(0.32)
    w = z + 0.49 * x - 0.11 * y + 0.23 * noise(1.02) + 0.073 * noise(0.28)
    pillar = box(u + 2.58, v - 0.85, w + 2.03, 1.81, 2.15, 1.72)
    cap = box(u + 1.27, v - 3.07, w + 2.55, 3.15, 1.41, 1.97)
    wall = box(u + 0.6, v - 1.28, w + 3.47, 3.66, 2.24, 1.33)
    sill = box(u - 1.05, v - 0.16, w + 2.68, 1.48, 1.18, 0.96)
    field = union(union(pillar, cap, 0.56), union(wall, sill, 0.44), 0.37)
    # A domed recess, narrowing into an inky pocket behind the mantle.
    mouth = 2.24 * (
        np.sqrt(
            ((x - 0.68 + 0.46 * smooth(1.35, 2.17, y) + 0.13 * silt) / 2.62) ** 2
            + ((y - 0.56 + 0.063 * noise(0.72)) / 2.16) ** 2
            + (np.maximum(-z - 0.54 + 0.18 * silt, 0) / 3.03) ** 2
        )
        - 1
    )
    field = -union(-field, mouth, 0.23)

    # Shelves weather differentially. Recess the porous bands more deeply.
    for level, width, retreat in (
        (0.26, 0.077, 0.11),
        (1.34, 0.06, 0.16),
        (1.93, 0.032, 0.06),
        (2.42, 0.064, 0.19),
        (2.87, 0.035, 0.085),
        (3.6, 0.084, 0.14),
    ):
        field += retreat * np.exp(-(((v - level) / width) ** 2))
    # Two discontinuous faults cut across the sedimentary layers.
    seam = np.minimum(abs(u + 0.39 * v + 1.23), abs(u - 0.29 * v - 0.56))
    field += 0.19 * np.exp(-((seam / 0.067) ** 2)) * smooth(-0.5, 0.6, silt)

    # Solution cavities and sponge borings. Some meet a neighbouring pit.
    voids = noise(0.135, 0.122, 0.12) + 0.35 * noise(0.055)
    field = np.maximum(field, (voids + 0.23 * silt - 1.92) * 0.075)
    field += 0.061 * noise(0.34, 0.16, 0.25) + 0.023 * noise(0.119)
    field += 0.011 * noise(0.057) + 0.0055 * noise(0.024)

    # Leave a near-flat apron for the planted arms. Close the survey volume
    # only on the back, out of the viewing cone.
    apron = box(x, y, z - 0.3, 2.39, 0.36, 1.87)
    field = -union(-field, apron, 0.44)
    # Reserve the narrow channel occupied by the curled near arm.
    pocket = np.sqrt((x + 1.78) ** 2 + (y - 0.68) ** 2 + (z - 0.61) ** 2) - 0.77 + 0.061 * silt
    field = -union(-field, pocket, 0.17)
    return np.maximum(field, -z - 5.84)


def cobble(x, y, z, noise):
    scale = 0.049 * noise(0.5) + 0.032 * noise(0.23) + 0.019 * noise(0.12) + 0.013 * noise(0.052)
    v = y + 0.06 * x + 0.14 * z + 0.039 * noise(0.27)
    shape = np.sqrt(x * x + (v * 0.95) ** 2 + z * z) - 0.91
    shape = np.maximum(shape, box(x - 0.41 * y, v, z - 0.25 * x, 0.93, 0.74, 0.85))
    shape += 0.085 * np.exp(-(((v - 0.21) / 0.065) ** 2))
    return np.maximum(shape + scale, (noise(0.12) - 1.96) * 0.11)


def pigments(vertices, normals, distance, noise):
    """Baked diffuse occlusion from the actual field, with open-water fill."""
    x, y, z = vertices.T
    coverage = np.zeros(len(x))
    for i in range(48):
        ny = (i + 0.5) / 24 - 1
        angle = i * 2.399963
        span = np.sqrt(1 - ny**2)
        d = np.array([np.cos(angle) * span, ny, np.sin(angle) * span])
        facing = np.maximum(normals @ d, 0)
        occupied = np.zeros(len(x))
        for r in (0.103, 0.25, 0.59, 1.27, 2.35, 3.95):
            p = vertices + d * r
            sdf = np.minimum(distance(p), p[:, 1] + 0.06)
            occupied = np.maximum(occupied, smooth(0.19 * r, -0.05 * r, sdf) / (1 + 0.12 * r))
        coverage += facing * occupied
    sky = np.clip(1 - coverage * (4 / 48), 0, 1)
    # Algal mats prefer the lit shoulders. Patches of pink coralline crust
    # cling to steeper walls. Fracture edges reveal the light parent rock.
    pigment = np.tile([0.8, 0.77, 0.7], (len(x), 1))
    algae = smooth(-0.35, 0.85, noise(0.59) + 0.66 * normals[:, 1] + 0.39 * noise(0.19))
    pigment = blend(pigment, [0.31, 0.48, 0.29], algae[:, None])
    crust = smooth(0.33, 1.27, noise(0.34) - 0.42 * normals[:, 1])
    pigment = blend(pigment, [0.89, 0.46, 0.53], crust[:, None])
    shade = np.clip(0.91 + noise(0.38) * 0.12 + noise(0.097) * 0.08, 0.63, 1.05)
    value = np.clip((0.085 + 0.96 * sky**1.36) * shade, 0.065, 1.0)
    return np.round(pigment * value[:, None] * 255).astype(np.uint8)


def geology(name, seed, start, stop, pitch, surface, triangles):
    rng = np.random.default_rng(seed)
    origin = np.array(start, np.float32)
    axes = [np.arange(a, b, pitch, dtype=np.float32) for a, b in zip(start, stop)]
    extent = np.array([b - a for a, b in zip(start, stop)])

    def noise(size, y=None, z=None):
        shape = np.ceil(extent / [size, y or size, z or size]).astype(int)
        samples = rng.standard_normal(shape, dtype=np.float32)
        return (
            ndi.zoom(samples, np.array(list(map(len, axes))) / shape, order=1, mode="reflect")
            * 1.72
        )

    print("Sampling", name, list(map(len, axes)), flush=True)
    sdf = surface(*np.meshgrid(*axes, indexing="ij", sparse=True), noise)
    # Remove small disconnected slivers and closed underground voids.
    labels, _ = ndi.label(sdf < 0)
    main = np.bincount(labels.ravel())[1:].argmax() + 1
    sdf[labels != main] = np.maximum(sdf[labels != main], 0.001)
    sdf[ndi.binary_fill_holes(labels == main) & (labels != main)] = -0.001
    del labels
    sdf = ndi.gaussian_filter(sdf, 0.85)
    vertices, faces, _, _ = marching_cubes(sdf, 0, allow_degenerate=False)
    print("Reducing", len(faces), "triangles.", flush=True)
    vertices, faces = fast_simplification.simplify(
        vertices.astype(np.float64) * pitch + origin,
        faces,
        target_count=triangles,
    )
    model = trimesh.Trimesh(vertices, faces, process=True, validate=True)

    trimesh.smoothing.filter_taubin(model, lamb=0.47, nu=0.51, iterations=6)

    def distance(p):
        return ndi.map_coordinates(sdf, ((p - origin) / pitch).T, order=1, mode="constant", cval=10)

    if distance(model.vertices + model.vertex_normals * pitch).mean() < 0:
        model.invert()
    if name == "Shelf":

        def sample(size):
            data = rng.standard_normal(np.ceil(extent / size).astype(int) + 2, dtype=np.float32)
            return ndi.map_coordinates(data, ((model.vertices - origin) / size).T, order=1) * 1.68

        palette = pigments(model.vertices, model.vertex_normals, distance, sample)
    else:
        palette = np.array([[255, 255, 255]] * len(model.vertices), dtype=np.uint8)
    model.visual.vertex_colors = palette
    print(name, len(model.faces), "triangles.", flush=True)
    return model


def stone(destination, gltfpack):
    scene = trimesh.Scene()
    for name, seed, start, stop, pitch, surface, triangles in (
        ("Shelf", 4717, (-5.35, -0.325, -6.1), (3.5, 5.8, 2.62), 0.028, shelf, 71000),
        ("Cobble", 851, (-1.4,) * 3, (1.4,) * 3, 0.039, cobble, 1710),
    ):
        model = geology(name, seed, start, stop, pitch, surface, triangles)
        scene.add_geometry(model, node_name=name, geom_name=name)
    with TemporaryDirectory() as folder:
        path = Path(folder) / "outcrop.glb"
        scene.export(path, include_normals=True)
        for name, options in (("limestone", []), ("shelf-lite", ["-si", "0.41"])):
            subprocess.run(
                [
                    gltfpack,
                    "-i",
                    path,
                    "-o",
                    destination / f"{name}.glb",
                    "-kn",
                    "-vp",
                    "15",
                    "-c",
                    "-ce",
                    "ext",
                    *options,
                ],
                check=True,
            )


class Tile:
    """Periodic colour, occlusion and surface relief in texture-pixel units."""

    def __init__(self, seed, resolution=1024):
        self.rng = np.random.default_rng(seed)
        self.n = resolution
        self.y, self.x = np.mgrid[: self.n, : self.n].astype(np.float32)
        self.dx = self.dy = 0

    def noise(self, frequency, ratio=1, warp=0):
        h = int(frequency * ratio)
        data = self.rng.standard_normal((h, frequency), dtype=np.float32)
        uv = (
            (self.y + warp * self.dy) * (h / self.n),
            (self.x + warp * self.dx) * (frequency / self.n),
        )
        return ndi.map_coordinates(data, uv, order=3, mode="grid-wrap")

    def cells(self, count, warp=0):
        seeds = self.rng.random((count, 2)) * self.n
        grid = np.stack((self.y + warp * self.dy, self.x + warp * self.dx), axis=-1)
        values, ids = cKDTree(seeds, boxsize=self.n).query(grid, 2, workers=8)
        return (
            values[:, :, 0].astype(np.float32),
            values[:, :, 1].astype(np.float32),
            self.rng.random(count, dtype=np.float32)[ids[:, :, 0]],
        )

    @staticmethod
    def save(destination, name, color, height, roughness):
        for width, factor in ((1.4, 0.28), (4, 0.075), (14, 0.025)):
            recess = ndi.gaussian_filter(height, width, mode="wrap") - height
            color *= np.exp(-factor * np.maximum(recess, 0))[:, :, None]
        # UV V increases upwards. Derivatives wrap across the tile boundary.
        sx = (np.roll(height, 1, 1) - np.roll(height, -1, 1)) * 0.5
        sy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * 0.5
        slope = np.stack([sx * 87 + 127.5, sy * 87 + 127.5, roughness * 255], axis=-1)
        for suffix, pixels in (("color", color), ("relief", slope)):
            image = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8))
            image.save(destination / f"{name}-{suffix}.webp", quality=87, method=6)

    def limestone(self, destination):
        def meander():
            return (
                self.noise(5) * 23
                + self.noise(13) * 8
                + self.noise(33) * 3
                + self.noise(79) * 1.6
                + self.noise(199) * 0.8
            )

        self.dx, self.dy = meander(), meander()
        close, second, _ = self.cells(31, 0.96)
        fracture = np.exp(-(((second - close) / 7.1) ** 2))
        close, second, _ = self.cells(375, 0.72)
        crack = np.exp(-(((second - close) / 2.6) ** 2))
        clast = self.noise(16, 2.1, 0.86) + 0.56 * self.noise(41, 1.7, 0.82)
        beds = self.noise(9, 8, 0.74) + 0.65 * self.noise(25, 6, 0.72)
        crust = self.noise(28, 1, 0.81) + 0.65 * self.noise(85, 1, 0.71)
        grit = self.noise(172, 1, 0.5) + 0.45 * self.noise(391) + 0.27 * self.noise(770)
        chalk = smooth(0.19, 1.07, 0.43 * clast + 0.46 * crust + 0.26 * grit)
        oxides = smooth(0.27, 1.32, self.noise(10, 1, 0.72) + 0.36 * beds + 0.18 * grit)
        film = smooth(0.35, 0.99, self.noise(11, 1, 0.9) + 0.42 * crust + 0.28 * grit)
        # Coralline algae spread in islands. The thin new growth at the margin
        # is paler than the old calcified centre.
        encrusted = self.noise(7, 1, 0.95) + 0.36 * crust + 0.18 * self.noise(140)
        margin = smooth(0.86, 0.98, encrusted)
        algae = smooth(0.97, 1.23, encrusted)
        color = np.broadcast_to([166, 156, 136], (self.n, self.n, 3)).astype(np.float32)
        color = blend(color, [145, 97, 69], oxides[..., None])
        color = blend(color, [98, 118, 65], film[..., None])
        color = blend(color, [227, 222, 203], chalk[..., None] * 0.68)
        color = blend(color, [235, 207, 189], margin[..., None] * 0.68)
        color = blend(color, [169, 98, 108], algae[..., None] * 0.91)
        # Round pinholes and larger irregular abrasions penetrate the crust.
        near, _, seed = self.cells(4500, 0.09)
        hole = smooth(1.15, 0.44, near / (1.1 + 6.7 * seed**6))
        cavities = smooth(1.13, 1.9, self.noise(86, 1, 0.55) - 0.6 * clast + 0.31 * grit)
        color *= np.clip(
            1
            + 0.105 * grit
            + 0.10 * clast
            + 0.037 * beds
            - 0.28 * hole
            - 0.29 * cavities
            - 0.21 * fracture
            - 0.12 * crack,
            0.22,
            1.34,
        )[..., None]
        height = (
            2.48 * clast
            + 0.8 * beds
            + 1.17 * crust
            + 0.74 * grit
            + 1.14 * chalk
            + 0.71 * margin
            - 1.35 * hole
            - 3.2 * cavities
            - 3.3 * fracture
            - 0.94 * crack
        )
        roughness = 0.77 - 0.15 * film + 0.07 * chalk + 0.047 * grit
        self.save(destination, "limestone", color, height, roughness)

    def sand(self, destination):
        # Mixed quartz and calcareous fragments. Roll off the edges of each
        # grain and let shells larger than the mean grain break up the field.
        self.dx, self.dy = self.noise(240) * 0.36, self.noise(211) * 0.31
        near, next_near, mineral = self.cells(71480, 1)
        crown = smooth(0, 0.84, 1 - near / np.maximum(0.01, next_near))
        streaks = self.noise(4, 3.5) + 0.48 * self.noise(23, 2.3)
        grains = self.noise(631) + self.noise(388) * 0.4
        near, second, tint = self.cells(2230, 2.3)
        flakes = smooth(0.75, 0.49, near / np.maximum(0.01, second)) * smooth(0.82, 0.94, tint)
        color = np.broadcast_to([213, 191, 154], (self.n, self.n, 3)).astype(np.float32)
        color = blend(color, [96, 76, 66], smooth(0.074, 0.026, mineral)[..., None])
        color = blend(color, [148, 132, 98], smooth(0.28, 0.12, mineral)[..., None] * 0.57)
        color = blend(color, [242, 229, 209], smooth(0.55, 0.94, mineral)[..., None])
        color = blend(color, [231, 215, 199], flakes[..., None])
        color *= (1 + 0.038 * streaks + 0.046 * grains + 0.064 * crown)[..., None]
        height = 0.92 * crown + 0.16 * grains + 0.16 * self.noise(113) + 0.18 * streaks
        height = blend(height, 0.57 * crown + 1.36 + 0.21 * grains, flakes)
        roughness = 0.86 - 0.07 * mineral + 0.028 * grains
        self.save(destination, "sand", color, height, roughness)


if __name__ == "__main__":
    args = ArgumentParser(description=__doc__)
    args.add_argument("destination", type=Path)
    args.add_argument("--gltfpack", default="gltfpack")
    args.add_argument("--only", choices=("rock", "maps"))
    config = args.parse_args()
    config.destination.mkdir(exist_ok=True, parents=True)
    if config.only != "maps":
        stone(config.destination, config.gltfpack)
    if config.only != "rock":
        Tile(3218).limestone(config.destination)
        Tile(5671).sand(config.destination)
