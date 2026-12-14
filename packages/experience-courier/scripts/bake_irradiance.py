"""Bake the Cloudline route's static diffuse transport into two small volumes.

Run the local Vite portal first. The browser supplies geometry, not pixel
colors. A CPU ray tracer integrates the light independently of any camera.
"""
from argparse import ArgumentParser
from base64 import b64decode
from pathlib import Path

import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from PIL import Image
from playwright.sync_api import sync_playwright
from scipy.ndimage import gaussian_filter

parser = ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("--origin", default="http://127.0.0.1:5173")
parser.add_argument("--chromium", help="Optional local Chromium executable")
args = parser.parse_args()
args.output.mkdir(exist_ok=True, parents=True)


def extract():
    url = args.origin.rstrip("/")
    module = Path(__file__).with_name("light-set.mjs").resolve()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        page = browser.new_page()
        page.route(url + "/study", lambda r: r.fulfill(content_type="text/html", body=""))
        page.goto(url + "/study")
        data = page.evaluate("async url => (await import(url)).survey()", url + "/@fs/" + module.as_posix())
        browser.close()
    return np.frombuffer(b64decode(data), dtype="<f4").reshape(-1, 13)


def sphere(count):
    # Equal solid angles on a Fibonacci sphere.
    i = np.arange(count) + .5
    y = 1 - 2 * i/count
    r = np.sqrt(1-y*y)
    phi = i * (3 - np.sqrt(5)) * np.pi
    return np.float32(np.stack([np.cos(phi)*r, y, np.sin(phi)*r], 1))


def encode(name, data):
    # The WebP sheet has 64 successive Y slices. Each row is one Z value.
    pixels = data.reshape(8, 8, 80, 128, 3).transpose(0, 2, 1, 3, 4).reshape(640, 1024, 3)
    image = Image.fromarray(np.uint8(np.clip(pixels * 255 + .5, 0, 255)))
    image.save(args.output / name, method=6, quality=97)


samples = extract()
tri = np.ascontiguousarray(samples[:, :9].reshape(-1, 3, 3))
n = np.cross(tri[:, 1]-tri[:, 0], tri[:, 2]-tri[:, 0])
area = np.linalg.norm(n, axis=1)
valid = area > 1e-8
tri = tri[valid]
n = n[valid] / area[valid, None]
color = samples[valid, 9:12].clip(.015, .85)
centers = tri.mean(axis=1) + .006 * n
scene = EmbreeScene()
geometry = TriangleMesh(scene, tri)
print(f"Tracing {len(tri):,} triangles and {np.count_nonzero(samples[valid, 12]):,} emitters", flush=True)

# Outgoing diffuse radiance in scene-linear units. Transport the windows
# separately so their contribution can grow as the sun sets.
key = np.float32([1., .63, -.29])
key /= np.linalg.norm(key)
visible = scene.run(centers, np.tile(key, (len(tri), 1))) == -1
daylight = ((n @ key).clip(0.) * visible)[:, None] * np.float32([1.32, .94, .59])
sources = np.zeros((len(tri) + 1, 4), dtype="f")
sources[:-1, 3] = samples[valid, 12]
dirs = sphere(64)
sky = np.zeros(len(tri), dtype="f")
neighbors = []
for direction in dirs:
    cosine = n @ direction
    rows = np.where(cosine > 0)[0].astype("i")
    hit = scene.run(centers[rows], np.tile(direction, (len(rows), 1)))
    fraction = cosine[rows] * (4/len(dirs))
    sky[rows] += fraction * (hit == -1) * (.49 + .28 * direction[1])
    land = hit != -1
    neighbors.append((rows[land], hit[land], fraction[land, None]))
sources[:-1, :3] = color * (daylight + sky[:, None] * np.float32([.71, .768, .94]))
diffuse = np.column_stack((color, color.mean(axis=1)))
radiance = sources
for bounce in range(2):
    transfer = np.zeros_like(sources)
    for receiver, emitter, weight in neighbors:
        transfer[receiver] += radiance[emitter] * weight
    transfer[:-1] *= diffuse
    radiance = sources + transfer

# Gather on a quarter-unit lattice. First and last rows sit a half-cell
# inside [-6,26] x [-3,13] x [-14,6]. A miss uses the final zero record.
y, z, x = np.indices((64, 80, 128), dtype="f")
sites = np.stack([x-24, y-12, z-56], axis=-1).reshape(-1, 3) * .25 + .125
energy = np.zeros((len(sites), 4), dtype="f")
open_sky = np.zeros(len(sites), dtype="f")
clearance = np.zeros(len(sites), dtype="f")
rays = sphere(128)
for direction in rays:
    result = scene.run(sites, np.tile(direction, (len(sites), 1)), output=1)
    index = result["primID"]
    energy += radiance[index]
    open_sky += (index == -1) * max(0., 4 * direction[1])
    clearance += np.minimum(1., result["tfar"] / 1.35)

energy /= len(rays)
light = energy[:, :3].reshape(64, 80, 128, 3)
light = gaussian_filter(light, (.7, .7, .7, 0))
lamps = gaussian_filter(energy[:, 3].reshape(64, 80, 128), 1.15)
visibility = np.column_stack((open_sky, clearance)).reshape(64, 80, 128, 2) / len(rays)
visibility = gaussian_filter(visibility, (.63, .63, .63, 0))
print("Diffuse peak", light.max(axis=(0, 1, 2)), "Window peak", lamps.max())
encode("indirect.webp", np.sqrt(light * 1.5))
encode("visibility.webp", np.concatenate((visibility, np.sqrt(lamps[..., None] * .56)), -1))
