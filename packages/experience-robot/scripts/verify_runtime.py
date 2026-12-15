"""Check the decoded glTF at all three detail levels. See docs/blender/README.md."""

import argparse
import json
import subprocess
import sys
from collections import defaultdict
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))

import onyx_check
import seraph_verify
import titan_verify
import vortex_verify
from supports import check_supports


def interfaces(machine, objects):
    """Share the authoring predicates. Some bearings must maintain contact."""
    if machine == "onyx":
        return onyx_check.clearance_pairs(objects)
    pairs = {
        "vortex": vortex_verify.clearances,
        "seraph": seraph_verify.clearances,
        "titan": titan_verify.exterior_pairs,
    }[machine]
    bearings = list(titan_verify.guide_pairs()) if machine == "titan" else []
    return sorted(pairs(sorted(objects))), bearings


def read_mesh(data, part):
    """Group coincident vertices and tag faces with the LODs that actually draw them."""
    n = part["vertices"]
    xyz = np.fromfile(data, np.float32, count=n * 3).reshape((-1, 3))
    material = np.fromfile(data, np.uint8, count=n)
    near = np.fromfile(data, np.uint32, count=part["full"]).reshape((-1, 3))
    moving = np.fromfile(data, np.uint32, count=part["moving"]).reshape((-1, 3))
    faces = np.vstack((near, moving))
    assert np.isfinite(xyz).all() and faces.max() < n, part["name"]
    assert np.all(material[faces] == material[faces[:, :1]]), part["name"]
    corners = np.rint(xyz * 16384).astype(np.int64)[faces]
    a, b, c = corners.transpose(1, 0, 2)
    assert np.all(np.any(np.cross(b - a, c - a), axis=1)), (part["name"], "collapsed triangle")
    points, vertices = np.unique(xyz, axis=0, return_inverse=True)
    indexed = vertices.ravel()[faces]
    _, indices, groups = np.unique(np.sort(indexed, axis=1), axis=0, return_index=True, return_inverse=True)
    # Bit 1 is full detail. Its prefix is bit 2, the distance stream.
    # Bit 4 is the decimated motion stream. Only common bits can collide.
    bits = np.ones(len(faces), dtype=np.uint8)
    bits[: part["far"] // 3] |= 2
    bits[len(near) :] = 4
    levels = np.zeros(len(indices), dtype=np.uint8)
    np.bitwise_or.at(levels, groups.ravel(), bits)
    return points, indexed[indices], levels, material[faces[indices, 0]]


class Surface:
    def __init__(self, chunks):
        self.pieces = []
        self.faces = []
        self.bits = []
        self.slots = []
        offset = 0
        for index, (xyz, faces, bits, slots) in chunks:
            self.pieces.append((index, xyz))
            self.faces.extend((faces + offset).tolist())
            self.bits.extend(bits.tolist())
            self.slots.extend(slots.tolist())
            offset += len(xyz)
        self.tree = None

    def place(self, pose):
        self.tree = None
        clouds = []
        for index, points in self.pieces:
            matrix = pose[index]
            clouds.append(points @ matrix[:3, :3].T + matrix[:3, 3])
        self.world = clouds[0] if len(clouds) == 1 else np.vstack(clouds)
        return self.world.min(axis=0), self.world.max(axis=0)

    def bounds_tree(self):
        if self.tree is None:
            self.tree = BVHTree.FromPolygons(self.world.tolist(), self.faces, all_triangles=True)
        return self.tree

    def overlap(self, other, socket):
        levels = 0
        for i, j in self.bounds_tree().overlap(other.bounds_tree()):
            if socket and (self.slots[i], other.slots[j]) == socket:
                continue
            levels |= self.bits[i] & other.bits[j]
        return levels


def load(folder):
    parts = json.loads((folder / "parts.json").read_text())
    poses = np.fromfile(folder / "world.bin", np.float32).reshape((-1, len(parts), 4, 4))
    chunks = defaultdict(list)
    with (folder / "geometry.bin").open("rb") as stream:
        for i, part in enumerate(parts):
            chunks[part["name"]].append((i, read_mesh(stream, part)))
        assert not stream.read(1)
    return {k: Surface(v) for k, v in chunks.items()}, poses.transpose(0, 1, 3, 2)


def check_assembly(frame, names, meshes, low, high, running_fits):
    """Connect the contact graph separately for each LOD.

    A moving triangle cannot support a full-detail link. Keep a separate
    spanning forest per stream and use only measured fits to bridge a gap.
    """
    levels = ("full", "distance", "motion")
    parents = [list(range(len(names))) for _ in levels]

    def root(layer, i):
        links = parents[layer]
        while i != links[i]:
            links[i] = links[links[i]]
            i = links[i]
        return i

    for a, b in running_fits:
        for layer, links in enumerate(parents):
            links[root(layer, a)] = root(layer, b)
    adjacent = np.triu(
        (low[:, None, :] <= high[None, :, :]).all(axis=2)
        & (high[:, None, :] >= low[None, :, :]).all(axis=2),
        1,
    )
    for a, b in np.argwhere(adjacent):
        roots = [(root(layer, a), root(layer, b)) for layer in range(len(levels))]
        if all(x == y for x, y in roots):
            continue
        bits = meshes[names[a]].overlap(meshes[names[b]], None)
        for layer, (x, y) in enumerate(roots):
            if bits & (1 << layer):
                parents[layer][x] = y
    for layer, level in enumerate(levels):
        groups = defaultdict(list)
        for i, name in enumerate(names):
            groups[root(layer, i)].append(name)
        groups.pop(max(groups, key=lambda k: len(groups[k])))
        assert not groups, (frame, level, "detached assemblies", list(groups.values()))


def verify(machine, root, rate, assembly=False):
    source = root / "docs/blender" / (machine + ".blend")
    glb = root / "src/assets" / (machine + ".glb")
    bpy.ops.wm.open_mainfile(filepath=str(source))
    objects = {o.name: o for o in bpy.context.scene.objects if o.type == "MESH"}
    clearance, bearings = interfaces(machine, objects)
    with TemporaryDirectory() as folder:
        subprocess.run(
            [
                "node",
                "--experimental-strip-types",
                str(HERE / "sample.mjs"),
                str(glb),
                folder,
                str(rate),
            ],
            check=True,
        )
        meshes, poses = load(Path(folder))
    assert set(objects) == set(meshes), set(objects) ^ set(meshes)
    if assembly:
        # Separate lamp rails and fan cowls are mounted to adjacent links.
        # Their individual interfaces are checked by the guide routines below.
        separate = {}
        if machine == "onyx":
            separate = {"lamp_cradle": 2, "lamp_rail": 2}
        if machine == "seraph":
            separate = {f"cowl_{side}{i}": 3 for side in ("l", "r") for i in range(2)}
        check_supports(meshes, poses, separate)
    pairs = clearance + bearings
    names = sorted(meshes) if assembly else sorted({name for pair in pairs for name in pair})
    lookup = {k: i for i, k in enumerate(names)}
    # A running bearing needs radial clearance, so literal triangle contact
    # would indicate a fault. Check the guide walls and engagement first.
    fits = []
    if machine == "seraph":
        fits = seraph_verify.decoded_guides(meshes, poses)
    if machine == "titan":
        fits = titan_verify.decoded_guides(meshes, poses)
    if machine == "onyx":
        fits = onyx_check.decoded_guides(meshes, poses)
    running_fits = [(lookup[a], lookup[b]) for a, b in fits] if assembly else []
    first, second = np.array([(lookup[a], lookup[b]) for a, b in pairs]).T
    low = np.empty((len(names), 3), dtype=np.float32)
    high = np.empty_like(low)
    # Vortex's iron blower spindle sits in the dark socket. The band and
    # blades must clear the case even here. All other pair tests use all faces.
    palette = list(json.loads((HERE.parent / "src/assets/finishes.json").read_text())["all"])
    socket = (palette.index("iron"), palette.index("ink"))
    print(
        f"{machine} · {len(poses)} poses · {len(clearance)} clearance pairs · {len(bearings)} bearings",
        flush=True,
    )
    for i, pose in enumerate(poses):
        for j, name in enumerate(names):
            low[j], high[j] = meshes[name].place(pose)
        near = ((low[first] <= high[second]) & (low[second] <= high[first])).all(axis=1)
        for k in np.flatnonzero(near):
            a, b = pairs[k]
            allowed = socket if machine == "vortex" and a.startswith("blower") and b == "hatch" else None
            hit = meshes[a].overlap(meshes[b], allowed)
            expected = 0 if k < len(clearance) else 7
            assert hit == expected, (machine, i, a, b, "overlap bits", hit, "expected", expected)
        assert near[len(clearance) :].all(), (machine, i, "separated bearing")
        if assembly:
            check_assembly(i, names, meshes, low, high, running_fits)
    if assembly:
        print(f"{machine} · {len(names)} links connected to the chassis at every sample")
    print(f"{machine} · All three index streams passed at {rate} Hz", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("machine", choices=("vortex", "titan", "seraph", "onyx"))
    parser.add_argument("--root", type=Path, default=HERE.parent)
    parser.add_argument("--rate", type=int, default=120)
    parser.add_argument("--assembly", action="store_true", help="Check the contact graph of every LOD")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    if args.rate < 1:
        parser.error("Choose a positive sample rate.")
    verify(args.machine, args.root.resolve(), args.rate, args.assembly)
