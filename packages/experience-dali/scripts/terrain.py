"""Bake relief and independent light transport channels. Python 3, numpy, Pillow."""
import argparse
import gzip
import subprocess
import tempfile
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image


def relief(tile, output):
    with gzip.open(tile) as f:
        h = np.frombuffer(f.read(), dtype=">i2").reshape((3601, 3601))

    # North is +X. East is +Z. Use the flat lake in the tile as the local datum.
    x = np.linspace(-26000, 26800, 1152)
    z = np.linspace(-22000, 13000, 768)
    i = np.rint((26 - 25.754 - x / 110800) * 3600).astype(int)
    j = np.rint((.224 + z / 100300) * 3600).astype(int)
    # Filter high-frequency steps before baking gradients for distant lighting.
    heights = np.zeros((len(z), len(x)))
    for di in range(-1, 2):
        for dj in range(-1, 2):
            weight = (2 - abs(di)) * (2 - abs(dj)) / 16
            heights += weight * h[i[None, :] + di, j[:, None] + dj]
    heights = np.maximum(0., heights - 1962.)
    dz, dx = np.gradient(heights, z, x)
    channels = np.stack([.5 - dx * .25, .5 - dz * .25, np.sqrt(heights / 2300)], axis=2)
    pixels = np.rint(channels.clip(0., 1.) * 255).astype(np.uint8)
    Image.fromarray(pixels).save(output / "cangshan.webp", lossless=True, method=6)


def ripples(output):
    # Directional band of short gravity waves. The three shader scales
    # transport their slope and curvature at different phase velocities.
    rng = np.random.default_rng(82)
    kx, kz = np.meshgrid(np.fft.fftfreq(256), np.fft.fftfreq(256))
    k = np.hypot(kx, kz) + 1e-6
    heading = (kx * .23 + kz * .97) / k
    energy = np.exp(-(.041/k)**2 - (k/.206)**2) * (.44 + heading**2) / k**4
    phase = np.fft.fft2(rng.standard_normal(k.shape)) * np.sqrt(energy)

    def field(weight):
        v = np.fft.ifft2(phase * weight).real
        return .5 + .17 * v / v.std()

    pixels = np.stack((field(1j*kx), field(1j*kz), field(k*k)), axis=2)
    rgb = np.rint(pixels.clip(0., 1.) * 255).astype(np.uint8)
    Image.fromarray(rgb).save(output / "ripples.webp", lossless=True, method=6)


def clouds(temp, output):
    exe = temp / "clouds"
    source = Path(__file__).with_name("terrain-clouds.cpp")
    subprocess.run(["g++", "-std=c++17", "-O3", "-ffast-math", "-fopenmp",
                    str(source), "-o", str(exe)], check=True)
    for name, layer, width, height in [("towers", 0, 4096, 1024), ("shadow", 1, 1024, 1024)]:
        raw = temp / "volume.rgb"
        subprocess.run([str(exe), str(width), str(layer), str(raw)], check=True)
        field = Image.frombytes("RGB", (width, height), raw.read_bytes())
        field.save(output / (name + ".webp"), quality=96, method=6)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    parser.add_argument("--tile", type=Path, help="Reuse the original N25E100.hgt.gz")
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        scratch = Path(temp)
        if not args.tile:
            args.tile = scratch / "N25E100.hgt.gz"
            urllib.request.urlretrieve(
                "https://s3.amazonaws.com/elevation-tiles-prod/skadi/N25/N25E100.hgt.gz",
                args.tile)
        relief(args.tile, args.output)
        ripples(args.output)
        clouds(scratch, args.output)
