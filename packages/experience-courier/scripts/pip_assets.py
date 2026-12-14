"""Pip's baked finishes, rigid glTF exporter and temporary Cycles review studio.

Run in an isolated Blender process. See docs/blender/pip.md for commands.
"""

import argparse
import json
import math
from pathlib import Path
import struct
import sys
import tempfile

import bpy
import bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

# A single padded UV sheet gives each joint one opaque draw call. Colors are
# specified in sRGB. Every finish also gets a metallic / roughness and relief map.
SURFACES = {
    "Porcelain": ("fff0ce", 0.32, 0.15),
    "Express red": ("d83d1a", 0.31, 0.12),
    "Burnished brass": ("e5a954", 0.32, 0.88),
    "Blue steel": ("314149", 0.34, 0.62),
    "Saddle leather": ("934421", 0.54, 0.0),
    "Oiled leather": ("54291d", 0.50, 0.0),
    "Amber binding": ("cb7534", 0.45, 0.0),
    "Stitch": ("f4c688", 0.71, 0.0),
    "Rubber": ("202124", 0.73, 0.0),
    "Nickel": ("a0a5a2", 0.27, 0.90),
    "Blackened copper": ("8c532c", 0.40, 0.75),
    "Furnace": ("131d20", 0.38, 0.28),
    "Night glass": ("09212a", 0.19, 0.2),
    "Postal card": ("fff0c6", 0.75, 0.0),
    "Wax seal": ("8f2415", 0.46, 0.06),
    "Filament": ("e4fffd", 0.27, 0.01),
}
RESOLUTION = 1024
TILE = RESOLUTION // 4
GUTTER = 6
SEED = 192505
MAPS = ("Pip pigments", "Pip metal and roughness", "Pip relief")


def atlas_uv(finish, u, v):
    tile = list(SURFACES).index(finish)
    span = TILE - 2 * GUTTER
    return ((tile % 4 * TILE + GUTTER + u * span) / RESOLUTION,
            (tile // 4 * TILE + GUTTER + v * span) / RESOLUTION)


def pigments():
    """Bake brushed edges, scratches, oxidation, leather grain and wet soil."""
    rng = np.random.default_rng(SEED)
    n = TILE - 2 * GUTTER
    v, u = np.indices((n, n)) / (n - 1)

    def noise(cols, rows=None):
        rows = rows or cols
        knots = rng.normal(size=(rows + 2, cols + 2))
        x, y = u * cols, v * rows
        px, py = x.astype(int), y.astype(int)
        a, b = x - px, y - py
        a, b = a * a * (3 - 2 * a), b * b * (3 - 2 * b)
        return ((knots[py, px] * (1 - a) + knots[py, px + 1] * a) * (1 - b)
                + (knots[py + 1, px] * (1 - a) + knots[py + 1, px + 1] * a) * b)

    def saturate(x):
        return x.clip(0, 1)

    result = np.zeros((3, RESOLUTION, RESOLUTION, 3), dtype=np.float32)
    for i, (name, (base, rough, metal)) in enumerate(SURFACES.items()):
        color = np.array(list(bytes.fromhex(base)), float) / 255
        m = np.full_like(u, metal)
        r = np.full_like(u, rough)
        low = noise(4) * 0.5 + noise(11) * 0.36 + noise(23) * 0.2
        specks = noise(100) * 0.5 + rng.normal(size=u.shape) * 0.34
        grain = noise(34) * 0.4 + noise(71) * 0.44 + specks
        change = low * 0.03 + grain * 0.019
        height = grain * 0.038
        tint = np.zeros((n, n, 3))
        r += low * 0.027 + grain * 0.029
        if name in ("Saddle leather", "Oiled leather", "Amber binding"):
            # Polished raised grain, diagonal compression wrinkles and scuffed edges.
            fold = np.sin(55 * v + u * 24 + low * 1.8)
            crease = saturate((-fold - 0.45) * 2.6) * saturate(low + 0.65)
            edge = saturate(1.0 - 16 * np.minimum.reduce((u, v, 1 - u, 1 - v)))
            change = 0.09 * low + 0.068 * grain + 0.23 * edge - 0.12 * crease
            height = 0.17 * grain - 0.56 * crease + edge * 0.32
            r += -0.08 * grain - 0.08 * edge
        elif name == "Rubber":
            mud = saturate(1.1 + low * 0.9 + grain * 0.3 - v * 7)
            tint = mud[:, :, None] * np.array((0.20, 0.11, 0.046))
            height += 0.09 * grain + mud * 0.86
            r -= mud * 0.33
        elif name in ("Express red", "Porcelain", "Wax seal"):
            # Most wear is on rolled seams, which map to either end of V.
            lip = saturate(1.0 - np.minimum(v, 1 - v) * 15)
            chip = saturate((lip * (low + grain * 0.44 + 0.96) - 1.31) * 5)
            change += 0.027 * low + 0.018 * grain - lip * 0.085
            r += low * 0.023
            height -= chip * 0.77
            r += chip * 0.26
            m += chip * 0.43
            tint = chip[:, :, None] * (np.array((0.26, 0.19, 0.14)) - color)
        elif name in ("Burnished brass", "Blue steel", "Nickel", "Blackened copper"):
            oiled = saturate((low - 0.51) * 2.1)
            brush = noise(4, 185)
            change += brush * 0.024 + low * 0.049 - oiled * 0.16
            r += 0.05 * brush - oiled * 0.1
            height += 0.035 * brush
            if name in ("Burnished brass", "Blackened copper"):
                verdigris = saturate((low + grain * 0.52 - 1.25) * 3)
                tint = verdigris[:, :, None] * (np.array((0.24, 0.47, 0.38)) - color)
                r += verdigris * 0.25
                m -= verdigris * 0.35
        elif name in ("Night glass", "Filament"):
            r = rough + low * 0.014
            change *= 0.55
            height *= 0.07

        if metal > 0.1 and name != "Night glass":
            scratch = np.zeros_like(u)
            for _ in range(41):
                x, y, angle = rng.random(3)
                angle *= math.pi
                length = rng.uniform(0.005, 0.085)
                along = (u - x) * math.cos(angle) + (v - y) * math.sin(angle)
                across = (u - x) * math.sin(angle) - (v - y) * math.cos(angle)
                scratch += saturate(1.0 - np.abs(across) * 390 - (along / length) ** 2)
            change += scratch * 0.21
            height -= scratch * 0.26
            r += scratch * 0.25

        diffuse = saturate(color * (1 + change[:, :, None]) + tint)
        orm = np.stack((np.ones_like(u), saturate(r), saturate(m)), axis=2)
        dy, dx = np.gradient(height)
        normal = np.stack((-dx, -dy, np.ones_like(dx)), axis=2)
        normal = normal / np.linalg.norm(normal, axis=2, keepdims=True) * 0.5 + 0.5
        y, x = i // 4 * TILE, i % 4 * TILE
        result[:, y:y + TILE, x:x + TILE] = np.pad(
            np.stack((diffuse, orm, normal)),
            ((0, 0), (GUTTER, GUTTER), (GUTTER, GUTTER), (0, 0)), mode="edge"
        )
    return result


def packed_maps():
    """Use Blender's own JPEG codec, keeping data maps in raw channel space."""
    scene = bpy.context.scene
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 92
    scene.render.dither_intensity = 0
    scene.view_settings.view_transform = "Raw"
    maps = []
    with tempfile.TemporaryDirectory() as directory:
        for i, values in enumerate(pigments()):
            bitmap = bpy.data.images.new("Paint bench", RESOLUTION, RESOLUTION, float_buffer=True)
            bitmap.colorspace_settings.name = "Non-Color"
            rgba = np.ones((RESOLUTION, RESOLUTION, 4), np.float32)
            rgba[:, :, :3] = values
            bitmap.pixels.foreach_set(rgba.ravel())
            path = Path(directory) / f"pip-{i}.jpg"
            bitmap.save_render(str(path), scene=scene)
            bpy.data.images.remove(bitmap)
            image = bpy.data.images.load(str(path))
            image.name = MAPS[i]
            if i:
                image.colorspace_settings.name = "Non-Color"
            image.pack()
            image.filepath = "//" + path.name
            for packed in image.packed_files:
                packed.filepath = image.filepath
            maps.append(image)
    scene.view_settings.view_transform = "AgX"
    return maps


def prepare_materials():
    pigments_map, metals_map, relief_map = packed_maps()
    for finish, (color, _, _) in SURFACES.items():
        mat = bpy.data.materials.new(finish)
        mat.diffuse_color = (*[c / 255 for c in bytes.fromhex(color)], 1)
        mat.use_nodes = True
        tree = mat.node_tree
        shader = next(n for n in tree.nodes if n.type == "BSDF_PRINCIPLED")

        def node(kind, x, y):
            n = tree.nodes.new(kind)
            n.location = x, y
            return n

        def tex(bitmap, y):
            n = node("ShaderNodeTexImage", -830, y)
            n.image = bitmap
            return n.outputs[0]

        shade = node("ShaderNodeVertexColor", -500, 350)
        shade.layer_name = "Shelter"
        mult = node("ShaderNodeMixRGB", -220, 280)
        mult.blend_type = "MULTIPLY"
        mult.inputs[0].default_value = 1
        tree.links.new(tex(pigments_map, 420), mult.inputs[1])
        tree.links.new(shade.outputs[0], mult.inputs[2])
        tree.links.new(mult.outputs[0], shader.inputs["Base Color"])
        channels = node("ShaderNodeSeparateColor", -425, 10)
        tree.links.new(tex(metals_map, 85), channels.inputs[0])
        tree.links.new(channels.outputs[1], shader.inputs["Roughness"])
        tree.links.new(channels.outputs[2], shader.inputs["Metallic"])
        norm = node("ShaderNodeNormalMap", -430, -240)
        tree.links.new(tex(relief_map, -240), norm.inputs["Color"])
        tree.links.new(norm.outputs["Normal"], shader.inputs["Normal"])
        if finish == "Filament":
            shader.inputs["Emission Color"].default_value = (0.39, 0.99, 0.96, 1)
            shader.inputs["Emission Strength"].default_value = 3


def bake_shelter(objects):
    """Paint short-range contact occlusion into a portable corner attribute."""
    bpy.context.view_layer.update()
    vertices, faces = [], []
    for obj in objects:
        offset = len(vertices)
        vertices.extend(obj.matrix_world @ v.co for v in obj.data.vertices)
        faces.extend(tuple(i + offset for i in f.vertices) for f in obj.data.polygons)
    bvh = BVHTree.FromPolygons(vertices, faces)
    samples = []
    for i in range(42):
        z = ((i + 0.5) / 42) * 2 - 1
        radius = math.sqrt(1 - z * z)
        a = 2.3999632297 * i
        samples.append(Vector((math.sin(a) * radius, math.cos(a) * radius, z)))
    print(f"Baking shelter for {len(vertices):,} points", flush=True)
    for obj in objects:
        mesh = obj.data
        cache = {}
        shade = mesh.color_attributes.new("Shelter", "BYTE_COLOR", "CORNER")
        for face in mesh.polygons:
            for i in face.loop_indices:
                point = mesh.loops[i].vertex_index
                key = (point, -1 if face.use_smooth else face.index)
                if key not in cache:
                    n = obj.matrix_world.to_3x3() @ mesh.corner_normals[i].vector
                    origin = obj.matrix_world @ mesh.vertices[point].co + n * 0.0015
                    occlusion = 0.0
                    for ray in samples:
                        weight = n.dot(ray)
                        if weight > 0.0:
                            hit = bvh.ray_cast(origin, ray, 0.105)[3]
                            if hit is not None:
                                occlusion += (1.0 - hit / 0.105) * weight
                    cache[key] = max(0.28, 1 - occlusion * 0.067)
                level = cache[key]
                shade.data[i].color = (level, level ** 1.1, level ** 1.2, 1)


def gltf_point(p):
    return float(p.x), float(p.z), float(-p.y)


def encode(out):
    """Export only Pip's rigid pivots, collapsing finish slots into a single draw.

    Geometry is evaluated at rest. UV coordinates already address the packed
    finish sheet. One normal, color and UV are stored per split vertex.
    """
    binary = bytearray()
    gltf = {
        "asset": {"version": "2.0", "generator": "Clockwork Courier / Pip"},
        "extensionsUsed": ["KHR_mesh_quantization", "KHR_materials_emissive_strength"],
        "extensionsRequired": ["KHR_mesh_quantization"],
        "scene": 0, "scenes": [{"nodes": [0]}], "nodes": [], "meshes": [],
        "buffers": [], "bufferViews": [], "accessors": [], "images": [],
        "textures": [{"source": i} for i in range(3)],
        "materials": [{
            "name": "Pip workshop",
            "pbrMetallicRoughness": {
                "baseColorTexture": {"index": 0},
                "metallicRoughnessTexture": {"index": 1},
            },
            "normalTexture": {"index": 2},
        }, {
            "name": "Pip filament",
            "pbrMetallicRoughness": {"baseColorFactor": [0.56, 0.94, 0.9, 1],
                                     "metallicFactor": 0.0, "roughnessFactor": 0.26},
            "emissiveFactor": [0.39, 0.99, 0.96],
            "extensions": {"KHR_materials_emissive_strength": {"emissiveStrength": 3}},
        }],
    }

    def view(data, **kwargs):
        offset = len(binary)
        binary.extend(data)
        binary.extend(bytes(-len(binary) % 4))
        idx = len(gltf["bufferViews"])
        gltf["bufferViews"].append({"buffer": 0, "byteOffset": offset,
                                    "byteLength": len(data), **kwargs})
        return idx

    def accessor(slot, offset, fmt, count, size, **kwargs):
        idx = len(gltf["accessors"])
        gltf["accessors"].append({"bufferView": slot, "byteOffset": offset,
                                  "componentType": fmt, "count": count, "type": size, **kwargs})
        return idx

    for name in MAPS:
        image = bpy.data.images[name]
        assert image.packed_file and image.size[:] == (RESOLUTION, RESOLUTION)
        gltf["images"].append({"bufferView": view(image.packed_file.data),
                               "name": name, "mimeType": "image/jpeg"})

    vertex = struct.Struct("<3f4b2H4B4b")
    triangle_count = 0
    vertex_count = 0

    def write(obj):
        nonlocal triangle_count, vertex_count
        idx = len(gltf["nodes"])
        at, rotation, scale = obj.matrix_local.decompose()
        item = {"name": obj.name, "translation": gltf_point(at)}
        gltf["nodes"].append(item)
        if rotation.angle > 0.000001:
            item["rotation"] = [rotation.x, rotation.z, -rotation.y, rotation.w]
        if (scale - Vector((1, 1, 1))).length > 0.000001:
            item["scale"] = [scale.x, scale.z, scale.y]
        if obj.type == "MESH":
            textured = obj.name != "LightEyes"
            mesh = obj.data
            if textured:
                # MikkTSpace requires triangles or quads. Keep the editable
                # end caps intact and triangulate only this temporary mesh.
                bm = bmesh.new()
                bm.from_mesh(mesh)
                bmesh.ops.triangulate(bm, faces=[f for f in bm.faces if len(f.verts) > 4])
                mesh = bpy.data.meshes.new("Tangent bake")
                bm.to_mesh(mesh)
                bm.free()
                mesh.calc_tangents()
            mesh.calc_loop_triangles()
            normal = mesh.corner_normals
            uv = mesh.uv_layers.active.data
            ao = mesh.color_attributes["Shelter"].data
            data = bytearray()
            split, indices, offsets = {}, [], []
            joy = mesh.shape_keys.key_blocks["Joy"] if mesh.shape_keys else None
            bounds = np.asarray([gltf_point(v.co) for v in mesh.vertices])
            for tri in mesh.loop_triangles:
                for loop in tri.loops:
                    v = mesh.loops[loop].vertex_index
                    nx, ny, nz = gltf_point(normal[loop].vector)
                    u, t = uv[loop].uv
                    # V is flipped for glTF, which also flips the bitangent.
                    tangent = (0, 0, 0, 0)
                    if textured:
                        data_loop = mesh.loops[loop]
                        tangent = (*[round(c * 127) for c in gltf_point(data_loop.tangent)],
                                   round(-data_loop.bitangent_sign * 127))
                    values = vertex.pack(
                        *bounds[v], round(nx * 127), round(ny * 127), round(nz * 127), 0,
                        round(u * 65535), round((1 - t) * 65535),
                        *(round(c * 255) for c in ao[loop].color), *tangent
                    )
                    if values not in split:
                        split[values] = len(split)
                        data.extend(values)
                        if joy:
                            offsets.append(gltf_point(joy.data[v].co - mesh.vertices[v].co))
                    indices.append(split[values])
            n = len(split)
            assert 0 < n < 65536
            buf = view(data, target=34962, byteStride=vertex.size)
            ix = view(np.array(indices, dtype="<u2").tobytes(), target=34963)
            primitive = {
                "material": 0 if textured else 1,
                "attributes": {
                    "POSITION": accessor(buf, 0, 5126, n, "VEC3", min=bounds.min(0).tolist(),
                                         max=bounds.max(0).tolist()),
                    "NORMAL": accessor(buf, 12, 5120, n, "VEC3", normalized=True),
                    "COLOR_0": accessor(buf, 20, 5121, n, "VEC4", normalized=True),
                },
                "indices": accessor(ix, 0, 5123, len(indices), "SCALAR"),
            }
            if textured:
                primitive["attributes"]["TEXCOORD_0"] = accessor(
                    buf, 16, 5123, n, "VEC2", normalized=True)
                primitive["attributes"]["TANGENT"] = accessor(
                    buf, 24, 5120, n, "VEC4", normalized=True)
                bpy.data.meshes.remove(mesh)
            item["mesh"] = len(gltf["meshes"])
            output = {"name": obj.data.name, "primitives": [primitive]}
            if offsets:
                delta = np.array(offsets, dtype="<f4")
                slot = view(delta.tobytes(), target=34962)
                primitive["targets"] = [{"POSITION": accessor(
                    slot, 0, 5126, n, "VEC3", min=delta.min(0).tolist(), max=delta.max(0).tolist())}]
                output.update(weights=[0], extras={"targetNames": ["Joy"]})
            gltf["meshes"].append(output)
            triangle_count += len(indices) // 3
            vertex_count += n
        if obj.children:
            item["children"] = [write(child) for child in sorted(obj.children, key=lambda o: o.name)]
        return idx

    write(bpy.data.objects["Pip"])
    gltf["buffers"].append({"byteLength": len(binary)})
    desc = json.dumps(gltf, separators=(",", ":")).encode("ascii")
    desc += b" " * (-len(desc) % 4)
    with out.open("wb") as file:
        file.write(struct.pack("<4sIII4s", b"glTF", 2, 28 + len(desc) + len(binary),
                               len(desc), b"JSON"))
        file.write(desc)
        file.write(struct.pack("<I4s", len(binary), b"BIN\0"))
        file.write(binary)
    print(f"Exported {len(gltf['meshes'])} rigid parts, {vertex_count:,} vertices, "
          f"{triangle_count:,} triangles, {out.stat().st_size:,} bytes", flush=True)


def studio(directory, samples, size):
    """Render an isolated review. No studio objects go into the saved file."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 5
    scene.render.image_settings.file_format = "PNG"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = size, size
    scene.render.use_persistent_data = True
    world = bpy.data.worlds.new("Blue hour studio")
    world.use_nodes = True
    scene.world = world
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.38, 0.54, 0.77, 1)
    bg.inputs["Strength"].default_value = 0.67

    def aim(obj, target):
        obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()

    for name, at, color, power, radius in (
        ("Door", (-3.3, -3.8, 4.6), (1.0, 0.78, 0.55), 460, 2.45),
        ("Skylight", (2.4, -1.8, 3.8), (0.53, 0.75, 1.0), 178, 2.4),
        ("Setting sun", (2.2, 1.65, 2.6), (1.0, 0.60, 0.23), 326, 1.15),
    ):
        light = bpy.data.lights.new(name, "AREA")
        light.energy, light.color, light.size = power, color, radius
        obj = bpy.data.objects.new(name, light)
        scene.collection.objects.link(obj)
        obj.location = at
        aim(obj, (0, 0, 0.76))

    # A curved horizon keeps the contact patch in view at all four elevations.
    curve = [(-8, -0.001), (1.7, -0.001)]
    for i in range(1, 20):
        a = i * math.pi / 38
        curve.append((1.7 + 1.8 * math.sin(a), 1.8 * (1 - math.cos(a))))
    curve.append((3.5, 8))
    paper = bpy.data.meshes.new("Sweep")
    paper.from_pydata([(x, y, z) for y, z in curve for x in (-9, 9)], [],
                      [(i, i + 1, i + 3, i + 2) for i in range(0, len(curve) * 2 - 2, 2)])
    for face in paper.polygons:
        face.use_smooth = True
    sweep = bpy.data.objects.new("Sweep", paper)
    scene.collection.objects.link(sweep)
    mat = bpy.data.materials.new("Slate")
    mat.use_nodes = True
    shader = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (0.038, 0.074, 0.088, 1)
    shader.inputs["Roughness"].default_value = 0.91
    paper.materials.append(mat)
    camera = bpy.data.cameras.new("Portrait")
    scene.camera = obj = bpy.data.objects.new("Portrait", camera)
    scene.collection.objects.link(obj)
    camera.lens = 67
    for filename, azimuth, elevation in [
        ("front", 0, 0.055), ("side", math.pi / 2, 0.1),
        ("back", math.pi, 0.17), ("trail", 0.59, 0.57)
    ]:
        slope = math.cos(elevation) * 3.48
        obj.location = (-math.sin(azimuth) * slope, -math.cos(azimuth) * slope,
                        0.76 + 3.48 * math.sin(elevation))
        aim(obj, (0, 0, 0.76))
        sweep.rotation_euler.z = -azimuth
        scene.render.filepath = str(directory / f"pip-{filename}.png")
        bpy.ops.render.render(write_still=True)


def options():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--size", type=int, default=864)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
    args.output = args.output.resolve()
    args.output.mkdir(exist_ok=True, parents=True)
    return args


def review(args):
    encode(args.output / "courier.glb")
    if args.render:
        studio(args.output, args.samples, args.size)


if __name__ == "__main__":
    review(options())
