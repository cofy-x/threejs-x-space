"""Local light transport for the rain preset. Computed once in Cycles, no HDRI downloads."""

import bpy
import numpy as np
from export_machine import Writer, read
from forge import V

# Keep synchronized with probeIrradiance() in the browser. X varies fastest.
GRID = (13, 7, 15)
EXTENTS = (14, 11.0, 21)
FACES = ((1, 0, 0), (0, 1, 0), (0, 0, 1), (-1, 0, 0), (0, -1, 0), (0, 0, -1))


def samples(scene, value):
    scene.cycles.samples = value
    scene.cycles.bake_type = "DIFFUSE"
    scene.cycles.max_bounces = 5
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 2
    scene.cycles.sample_clamp_indirect = 4
    scene.render.bake.target = "VERTEX_COLORS"
    scene.cycles.use_denoising = True
    scene.cycles.use_adaptive_sampling = False


def bake(items, indirect_only=False):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in items:
        colors = obj.data.color_attributes
        colors.active_color = colors.get("Irradiance") or colors.new(
            name="Irradiance", type="FLOAT_COLOR", domain="CORNER"
        )
        obj.select_set(True)
    bpy.context.view_layer.objects.active = items[0]
    passes = {"INDIRECT"} if indirect_only else {"DIRECT", "INDIRECT"}
    bpy.ops.object.bake(type="DIFFUSE", pass_filter=passes, target="VERTEX_COLORS", use_clear=True)
    bpy.ops.object.select_all(action="DESELECT")


def irradiance(scene, dest, quality):
    # Six disjoint white receivers for each point in the volume. Adjacent
    # normals never share a vertex. Disable their visibility to secondary rays.
    vertices, quads = [], []
    for z in np.linspace(-EXTENTS[2], EXTENTS[2], GRID[2]):
        for y in np.linspace(0.074, EXTENTS[1], GRID[1]):
            for x in np.linspace(-EXTENTS[0], EXTENTS[0], GRID[0]):
                for face in FACES:
                    n = V(face)
                    a = n.orthogonal().normalized()
                    b = n.cross(a)
                    index = len(vertices)
                    quads.append([index, index + 1, index + 2, index + 3])
                    for i, j in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
                        v = V((x, y, z)) + 0.008 * (n + a * i + b * j)
                        vertices.append((v.x, -v.z, v.y))
    m = bpy.data.meshes.new("Receiver atlas")
    m.from_pydata(vertices, [], quads)
    grid = bpy.data.objects.new("Receiver atlas", m)
    bpy.context.collection.objects.link(grid)
    material = bpy.data.materials.new("Cosine")
    m.materials.append(material)
    grid.visible_shadow = grid.visible_diffuse = grid.visible_glossy = False
    grid.visible_transmission = grid.visible_camera = False
    samples(scene, quality)
    bake([grid], True)
    values = read(m.attributes["Irradiance"].data, "color", n=4).reshape((-1, 4, 4))
    # Per-corner estimates of the same cosine integral.
    values = values.mean(axis=1).reshape((GRID[2], GRID[1], GRID[0], 6, 4)).transpose((0, 1, 3, 2, 4))
    assert np.isfinite(values).all() and values[..., :3].mean() > 0.00001
    print("Indirect radiance percentiles", np.percentile(values[..., :3], [10, 50, 90, 99.9]), flush=True)
    values.astype("<f2").tofile(dest / "diffuse.bin")
    bpy.data.objects.remove(grid, do_unlink=True)
    bpy.data.meshes.remove(m)
    bpy.data.materials.remove(material)


def panorama(scene, dest, width, spp):
    samples(scene, spp)
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = width
    scene.render.resolution_y = width // 2
    scene.render.image_settings.file_format = "HDR"
    scene.render.filepath = str(dest / "bay.hdr")
    bpy.ops.render.render(write_still=True)


def geometry(items, dest):
    # Baked linear colour is stored as sqrt(L/(1+L)), including the unclamped
    # emitting strips. This resolves shadow gradients without float vertices.
    writer = Writer("vortex")
    for obj in items:
        m = obj.data
        m.calc_loop_triangles()
        index = read(m.loops, "vertex_index", "i")
        pts = read(m.vertices, "co", n=3)[:, [0, 2, 1]]
        pts[:, 2] *= -1
        faces = read(m.loop_triangles, "polygon_index", "i")
        loops = read(m.loop_triangles, "loops", "i", 3)
        slots = read(m.polygons, "material_index", "i")
        colors = np.array([tuple(m.diffuse_color[:3]) for m in m.materials], dtype="f")
        glow = np.array([m.get("watts", 0) for m in m.materials], dtype="f")
        stock = np.zeros(len(index), dtype="i")
        stock[loops.ravel()] = np.repeat(slots[faces], 3)
        light = read(m.attributes["Irradiance"].data, "color", n=4)[:, :3]
        light = np.maximum(0, light)
        radiance = colors[stock] * np.where(glow[stock, None] > 0, glow[stock, None], light + 0.026)
        encoded = np.ones((len(index), 4), dtype="B") * 255
        encoded[:, :3] = np.clip(np.rint(np.sqrt(radiance / (1 + radiance)) * 255), 0, 254)
        # Opacity is fixed. The fourth byte selects a local surface treatment
        # for the gate, tide and suspended cables in the live shader.
        if obj.name in ("Hoist", "Gantry"):
            encoded[:, 3] = 0 if obj.name == "Hoist" else 32
        if obj.name == "Gates":
            encoded[:, 3] = 192
            paint = np.array([mat.name == "mark" for mat in m.materials], dtype=bool)
            encoded[paint[stock], 3] = 128
        if obj.name == "Harbour":
            water = np.array([mat.name == "water" for mat in m.materials], dtype=bool)
            encoded[water[stock], 3] = 64
        n = read(m.corner_normals, "vector", n=3)[:, [0, 2, 1]]
        n[:, 2] *= -1
        a = np.zeros(len(index), dtype=[("p", "f", 3), ("n", "h", 4), ("c", "B", 4)])
        a["p"] = np.rint(pts[index] * 2048) / 2048
        a["c"] = encoded
        a["n"][:, :3] = np.rint(n * 32767)
        flat = loops.ravel()
        _, first, inv = np.unique(a[flat], return_index=True, return_inverse=True)
        order = np.argsort(first)
        v = a[flat[first[order]]]
        ids = np.argsort(order)[inv.ravel()].astype("H" if len(order) < 65535 else "I")
        attr = dict(
            POSITION=writer.data(v["p"], 34962, bounds=True),
            COLOR_0=writer.data(v["c"], 34962, normalized=True),
            NORMAL=writer.data(v["n"], 34962, count=3, normalized=True),
        )
        writer.nodes.append(dict(name=obj.name, mesh=len(writer.meshes)))
        writer.meshes.append(dict(primitives=[dict(attributes=attr, indices=writer.data(ids, 34963))]))
        writer.tris += len(loops)
    doc = dict(
        asset=dict(version="2.0", generator="Aster • Cycles corner radiance"),
        scene=0,
        scenes=[dict(nodes=list(range(len(writer.nodes))))],
        nodes=writer.nodes,
        meshes=writer.meshes,
        accessors=writer.access,
        bufferViews=writer.views,
    )
    path = dest / "hangar.glb"
    writer.pack(doc, path)
    print(f"{len(items)} draw groups, {writer.tris} triangles, {path.stat().st_size:,} bytes")
