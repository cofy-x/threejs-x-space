"""Prepare Nyx's slope and displacement channels from NASA MOLA topography.

Pass the uncompressed mola32.nc file credited in ASSET_CREDITS.md.
Requires NumPy, SciPy, and Pillow. The app does not need these packages.
"""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.io import netcdf_file


def build(source, destination):
    with netcdf_file(source, "r") as archive:
        grid = archive.variables["alt"][:]
        if grid.shape != (5760, 11520):
            raise ValueError("Expected the 32 samples per degree global MOLA grid")
        # Align 0–360° east with Viking's -180–180° map, north at the top.
        heights = np.roll(grid, grid.shape[1] // 2, axis=1).astype(np.float32)
        del grid

    reduced = Image.fromarray(heights).resize((3600, 1800), Image.Resampling.LANCZOS)
    z = np.asarray(reduced)
    south = np.gradient(z, axis=0)
    east = (np.roll(z, -1, axis=1) - np.roll(z, 1, axis=1)) * 0.5
    latitude = np.linspace(89.95, -89.95, len(z))
    east /= np.maximum(0.14, np.cos(np.deg2rad(latitude)))[:, None]

    # Exaggerate short slopes at orbital viewing distances. Store east/north
    # normal components in red/green. Blue is a two-segment altitude ramp.
    gradient = np.stack((-east, south), axis=2) / 770
    normal = gradient / np.sqrt(1 + (gradient**2).sum(2, keepdims=True))
    elevation = np.where(z < 7000, (z + 8300) / 68, 225 + (z - 7000) / 470)
    channels = np.dstack((normal * 120 + 128, elevation))
    rgb = np.clip(np.rint(channels), 0, 255).astype(np.uint8)
    Image.fromarray(rgb).save(destination, quality=89, subsampling=0, optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    build(args.source, args.destination)
