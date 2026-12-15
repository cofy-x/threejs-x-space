"""Export the evaluated Blender mesh, bevel masks and rigid keys as glTF 2.0."""

import json
import subprocess
import tempfile
from hashlib import blake2s
from pathlib import Path

import bpy
import numpy as np
from forge import FINISHES, FROM_BLENDER, HERE, TO_BLENDER, curves, srgb
from mathutils import Quaternion as Q
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree


def read(items, prop, dtype="f", n=1):
    a = np.empty(len(items) * n, dtype=dtype)
    items.foreach_get(prop, a)
    return a.reshape((-1, n)) if n > 1 else a


def ambient(points, normals, triangles, distance):
    """Short-range hemisphere visibility on each carriage, independent of pose."""
    bvh = BVHTree.FromPolygons(points.tolist(), triangles.tolist(), all_triangles=True)
    directions = [
        V(d).normalized()
        for d in (
            (1, 1, 1),
            (-1, 1, 1),
            (1, -1, 1),
            (-1, -1, 1),
            (1, 1, -1),
            (-1, 1, -1),
            (1, -1, -1),
            (-1, -1, -1),
            (0, 1, 0),
            (0, -1, 0),
            (1, 0, 0),
            (-1, 0, 0),
            (0, 0, 1),
            (0, 0, -1),
        )
    ]
    result = []
    for p, n in zip(points.tolist(), normals.tolist()):
        n = V(n)
        p = V(p) + n * 0.001
        occ = total = 0
        for d in directions:
            w = d.dot(n)
            if w < 0.06:
                continue
            total += w
            hit = bvh.ray_cast(p, d, distance)[3]
            if hit is not None:
                occ += w * (1 - hit / distance) ** 2
        result.append(round(255 * (1 - 0.87 * occ / max(0.01, total))))
    return np.array(result, dtype="B")


class Writer:
    def __init__(self, machine):
        self.machine = machine
        self.bin = bytearray()
        self.streams, self.mesh_ids = {}, {}
        self.views, self.access, self.meshes = [], [], []
        self.nodes, self.roots, self.channels, self.samplers = [], [], [], []
        self.palette = FINISHES["all"] | FINISHES[machine]
        self.colours = np.array(
            [
                [round(255 * srgb(c[i : i + 2])) for i in (1, 3, 5)] + [255]
                for c, *_ in self.palette.values()
            ],
            dtype="B",
        )
        self.tris = self.low = 0

    def view(self, a, target=0):
        stride = a.nbytes // len(a)
        view = dict(buffer=1, byteOffset=len(self.bin), byteLength=a.nbytes)
        if target:
            view["target"] = target
        if target == 34962:
            view["byteStride"] = stride
        self.views.append(view)
        self.bin.extend(a.tobytes())
        self.bin.extend(bytes(-len(self.bin) % 4))
        return len(self.views) - 1

    def data(self, a, target=0, count=None, bounds=False, normalized=False):
        n = count or (a.shape[1] if a.ndim == 2 else 1)
        key = (blake2s(a.tobytes()).digest(), a.dtype.char, n, target, normalized, bounds)
        if key in self.streams:
            return self.streams[key]
        self.streams[key] = len(self.access)
        types = {"f": 5126, "B": 5121, "H": 5123, "I": 5125, "h": 5122}
        acc = dict(
            bufferView=self.view(a, target),
            componentType=types[a.dtype.char],
            type=("SCALAR" if n == 1 else f"VEC{n}"),
            count=len(a),
        )
        if normalized:
            acc["normalized"] = True
        if bounds:
            acc["min"] = np.atleast_1d(a.min(axis=0)).tolist()
            acc["max"] = np.atleast_1d(a.max(axis=0)).tolist()
        self.access.append(acc)
        return len(self.access) - 1

    def primitive(self, attr, ids, glass, low):
        # One material per draw. Keep vertex order close to triangle traversal.
        flat = ids.ravel()
        _, first, inv = np.unique(attr[flat], return_index=True, return_inverse=True)
        order = np.argsort(first)
        vertices = attr[flat[first[order]]]
        indices = np.argsort(order)[inv.ravel()].astype("H" if len(order) < 65535 else "I")
        target = 34962
        normals = np.zeros((len(vertices), 4), dtype="h")
        normals[:, :3] = vertices["n"]
        values = dict(
            POSITION=self.data(vertices["p"], target, bounds=True),
            NORMAL=self.data(normals, target, count=3, normalized=True),
            TEXCOORD_0=self.data(vertices["uv"], target),
            COLOR_0=self.data(self.colours[vertices["stock"][:, 0]], target, normalized=True),
            _SURFACE=self.data(vertices["stock"], target),
        )
        self.tris += len(indices) // 3
        # All-detail primitives stay intact when there is no coarse body.
        self.low += (low or len(indices)) // 3
        return dict(
            attributes=values,
            indices=self.data(indices, 34963),
            material=int(glass),
            extras=dict(baseCount=low),
        )

    def geometry(self, obj, graph, bake):
        evaluated = obj.evaluated_get(graph)
        m = evaluated.to_mesh()
        m.calc_loop_triangles()
        coords = read(m.vertices, "co", n=3)[:, [0, 2, 1]]
        coords[:, 2] *= -1
        idx = read(m.loops, "vertex_index", "i")
        triangles = read(m.loop_triangles, "loops", "i", 3)
        face = read(m.loop_triangles, "polygon_index", "i")
        materials = np.array([list(self.palette).index(x.name) for x in m.materials], dtype="B")
        material = materials[read(m.polygons, "material_index", "i")]
        micro = read(m.attributes["micro"].data, "value", "?")
        edge = read(m.attributes["machined"].data, "value", "?")
        surface = np.zeros((len(idx), 4), dtype="B")
        surface[:, 2] = 255
        if bake and len(coords) > 8:
            normals = read(m.vertices, "normal", n=3)[:, [0, 2, 1]]
            normals[:, 2] *= -1
            surface[:, 2] = ambient(coords, normals, idx[triangles], 0.115)[idx]
        for column, items in [(0, material), (1, edge * 255), (3, micro * 255)]:
            surface[triangles.ravel(), column] = np.repeat(items[face], 3)
        normals = read(m.corner_normals, "vector", n=3)[:, [0, 2, 1]]
        normals[:, 2] *= -1
        # A weighted corner can cancel to zero on a very thin engraving.
        # Reconstruct its face direction before quantizing. Invalid directions
        # would otherwise poison GGX and then neighbouring pixels in bloom.
        bad = np.linalg.norm(normals, axis=1) < 0.5
        if bad.any():
            corners = triangles[bad[triangles].any(axis=1)]
            a, b, c = coords[idx[corners]].transpose((1, 0, 2))
            direction = np.cross(b - a, c - a)
            size = np.linalg.norm(direction, axis=1)
            for ids, n, length in zip(corners, direction, size):
                if length > 1e-14:
                    normals[ids[bad[ids]]] = n / length
            # Zero-area triangles have no face normal and cover no samples.
            normals[np.linalg.norm(normals, axis=1) < 0.5] = [0, 1, 0]
        lengths = np.linalg.norm(normals, axis=1)
        off = np.abs(lengths - 1.0) > 0.0001
        normals[off] /= lengths[off, None]
        assert np.all(np.isfinite(normals))
        attr = np.empty(len(idx), dtype=[("p", "f", 3), ("n", "h", 3), ("uv", "f", 2), ("stock", "B", 4)])
        # Power-of-two quantization keeps panel seams within 0.06 mm while
        # making the low mantissa bytes easy for meshoptimizer to compress.
        attr["p"] = np.rint(coords[idx] * 16384) / 16384
        attr["n"] = np.rint(normals * 32767)
        attr["uv"] = np.rint(read(m.uv_layers.active.data, "uv", n=2) * 4096) / 4096
        attr["stock"] = surface
        glass = np.isin(material[face], [list(self.palette).index(s) for s in ("glass", "lens")])
        primitives = []
        for transparent in [False, True]:
            use = glass == transparent
            if not use.any():
                continue
            body, fine = triangles[use & ~micro[face]], triangles[use & micro[face]]
            primitives.append(
                self.primitive(attr, np.concatenate((body, fine)), transparent, len(body) * 3)
            )
        evaluated.to_mesh_clear()
        signature = json.dumps(primitives)
        if signature in self.mesh_ids:
            return self.mesh_ids[signature]
        self.mesh_ids[signature] = len(self.meshes)
        self.meshes.append(dict(primitives=primitives))
        return len(self.meshes) - 1

    def keys(self, obj, index, node, fps):
        for prop, key in (("location", "translation"), ("rotation_quaternion", "rotation")):
            channels = sorted([c for c in curves(obj) if c.data_path == prop], key=lambda c: c.array_index)
            frames = sorted({f.co.x for c in channels for f in c.keyframe_points})
            values = []
            for frame in frames or [1]:
                components = [c.evaluate(frame) for c in channels] if channels else getattr(obj, prop)
                if key == "translation":
                    x, y, z = components
                    values.append((x, z, -y))
                else:
                    q = (FROM_BLENDER @ Q(components) @ TO_BLENDER).normalized()
                    values.append((q.x, q.y, q.z, q.w))
            node[key] = values[0]
            if len(frames) > 1:
                times = (np.asarray(frames, dtype="f") - 1) / fps
                self.channels.append(dict(sampler=len(self.samplers), target=dict(node=index, path=key)))
                self.samplers.append(
                    dict(
                        input=self.data(times, bounds=True), output=self.data(np.asarray(values, dtype="f"))
                    )
                )

    def write(self, path):
        materials = [
            dict(name="Machine", pbrMetallicRoughness=dict(metallicFactor=0.7, roughnessFactor=0.36)),
            dict(
                name="Optics",
                alphaMode="BLEND",
                doubleSided=True,
                pbrMetallicRoughness=dict(baseColorFactor=[1, 1, 1, 0.38], roughnessFactor=0.12),
            ),
        ]
        doc = dict(
            asset=dict(version="2.0", generator="Aster • Blender rigid carriage export"),
            scenes=[dict(nodes=self.roots)],
            scene=0,
            nodes=self.nodes,
            meshes=self.meshes,
            materials=materials,
            bufferViews=self.views,
            accessors=self.access,
            animations=[dict(name="Deploy", samplers=self.samplers, channels=self.channels)],
            extras=dict(machine=self.machine, finishes=list(self.palette)),
        )
        self.pack(doc, path)
        print(
            f"{len(self.nodes)} links, {len(self.meshes)} meshes, {self.tris} triangles "
            f"({self.low} at distance), {path.stat().st_size:,} bytes"
        )

    def pack(self, doc, path):
        with tempfile.TemporaryDirectory() as temp:
            (Path(temp) / "scene.json").write_text(json.dumps(doc))
            (Path(temp) / "scene.bin").write_bytes(self.bin)
            subprocess.run(["node", str(HERE / "compress.mjs"), temp, str(path)], check=True)


def export(scene, path):
    name = scene["machine"]
    scene.frame_set(1)
    graph = bpy.context.evaluated_depsgraph_get()
    writer = Writer(name)
    objects = sorted((o for o in scene.objects if "explode" in o), key=lambda o: o.name)
    indices = {o: i for i, o in enumerate(objects)}
    for i, obj in enumerate(objects):
        extras = dict(layer=obj["layer"], explode=list(obj["explode"]))
        if "track" in obj:
            extras["track"] = list(obj["track"])
        node = dict(name=obj.name, extras=extras)
        if not obj.parent:
            writer.roots.append(i)
        if obj.children:
            node["children"] = sorted(indices[o] for o in obj.children if o in indices)
        if obj.type == "MESH":
            node["mesh"] = writer.geometry(obj, graph, not scene.get("draft", False))
        writer.keys(obj, i, node, scene.render.fps)
        writer.nodes.append(node)
    writer.write(path)
