"""Build and inspect an isolated BREATH source. See docs/turbofan.md for the CLI."""

import argparse
import json
import sys
from math import tau
from pathlib import Path

import bpy
from mathutils import Vector as V

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE))

from machining import TO_BLENDER, assembly
from rotors import SPEED_RATIO, build_rotors
from casing import build_shell
from stand import build_stand
from hangar import build_hangar
from prelight import bake
from compact import compress_lighting


# sRGB, metalness, roughness, optional emission. Names also select the runtime finish.
STOCK = {
    "Aluminium": ("afb7bf", 0.87, 0.34),
    "Steel": ("85898e", 0.94, 0.29),
    "ColdEdge": ("d4d6d6", 0.92, 0.217),
    "FanTitanium": ("535b66", 0.9, 0.354),
    "ErosionStrip": ("c8c5bd", 0.89, 0.227),
    "Spinner": ("242a32", 0.56, 0.345),
    "Hub": ("59616b", 0.89, 0.37),
    "Brass": ("ba8a53", 0.9, 0.31),
    "Smoked": ("616065", 0.89, 0.4),
    "HotBlade": ("b6a58e", 0.9, 0.328),
    "Oxide": ("8c6250", 0.8, 0.405),
    "Heat": ("c47139", 0.66, 0.34, 0.12),
    "Porcelain": ("ece8db", 0.12, 0.295),
    "Graphite": ("30363c", 0.68, 0.4),
    "Seal": ("17191c", 0.06, 0.68),
    "Shell": ("405566", 0.68, 0.29),
    "Liner": ("4e5e6e", 0.72, 0.47),
    "Coating": ("536675", 0.58, 0.36),
    "Saffron": ("cb842c", 0.42, 0.344),
    "Vermilion": ("9d402c", 0.33, 0.42),
    "Enamel": ("273039", 0.54, 0.353),
    "Ground": ("5c6368", 0.24, 0.378),
    "Gantry": ("485568", 0.38, 0.46),
    "Wall": ("394653", 0.18, 0.57),
    "Opening": ("86b9eb", 0.05, 0.5, 1.32),
    "Softbox": ("e6f2ff", 0.12, 0.5, 4.56),
    "Beacon": ("ffb568", 0.08, 0.4, 3.0),
}

# Frame the same products with a 24 mm vertical film gate in both renderers.
LENSES = {
    "hero": ((9.65, 0.61, 9.51), (0, -0.215, 0.664), 54, 0.046),
    "fan": ((-1.62, 0.53, 5.39), (-0.44, 0.045, 1.86), 63, 0.049),
    "macro": ((-0.65, 0.57, 2.95), (-0.29, 0.75, 1.735), 86, 0.068),
    "reverse": ((8.4, 2.3, -8.2), (0, -0.25, 0), 44, 0.02),
}


def linear(hex_value):
    c = int(hex_value, 16) / 255
    return c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def stock_material(name, swatch, metalness, roughness, glow=0):
    mat = bpy.data.materials.new(name)
    rgb = [linear(swatch[i:i + 2]) for i in (0, 2, 4)]
    mat.diffuse_color = (*rgb, 1)
    mat.metallic = metalness
    mat.roughness = roughness
    shader = mat.node_tree.nodes.get("Principled BSDF").inputs
    shader["Base Color"].default_value = mat.diffuse_color
    shader["Metallic"].default_value = metalness
    shader["Roughness"].default_value = roughness
    if glow:
        shader["Emission Color"].default_value = mat.diffuse_color
        shader["Emission Strength"].default_value = glow
    if name in ("Shell", "Coating", "Saffron", "Enamel"):
        shader["Coat Weight"].default_value = 0.22
        shader["Coat Roughness"].default_value = 0.19
    if name in ("ColdEdge", "FanTitanium", "ErosionStrip", "Spinner", "Aluminium", "Ground", "Graphite"):
        tree = mat.node_tree
        noise = tree.nodes.new("ShaderNodeTexNoise")
        noise.location = (-660, -150)
        noise.inputs["Scale"].default_value = 120 if name != "Ground" else 8
        noise.inputs["Detail"].default_value = 4
        coords = tree.nodes.new("ShaderNodeTexCoord")
        coords.location = (-1110, -170)
        stretched = tree.nodes.new("ShaderNodeVectorMath")
        stretched.operation = "MULTIPLY"
        stretched.location = (-870, -150)
        stretched.inputs[1].default_value = (4, 0.18, 1) if name in ("FanTitanium", "ErosionStrip") else (1, 1, 1)
        tree.links.new(coords.outputs["UV"], stretched.inputs[0])
        tree.links.new(stretched.outputs[0], noise.inputs["Vector"])
        bump = tree.nodes.new("ShaderNodeBump")
        bump.location = (-380, -100)
        bump.inputs["Distance"].default_value = 0.00016 if name != "Ground" else 0.01
        bump.inputs["Strength"].default_value = 0.22
        tree.links.new(noise.outputs["Fac"], bump.inputs["Height"])
        tree.links.new(bump.outputs["Normal"], shader["Normal"])


def aim(obj, eye, target):
    obj.location = TO_BLENDER @ V(eye)
    obj.rotation_euler = (TO_BLENDER @ (V(target) - V(eye))).to_track_quat("-Z", "Y").to_euler()


def surface_maps(directory):
    floor = bpy.data.images.load(str(directory / "bay.webp"))
    grain = bpy.data.images.load(str(directory / "drawn.webp"))
    grain.colorspace_settings.name = "Non-Color"
    for image in (floor, grain):
        image.pack()
        image.filepath = "//" + image.name
    for name in ("Ground", "FanTitanium", "ErosionStrip"):
        tree = bpy.data.materials[name].node_tree
        shader = tree.nodes.get("Principled BSDF").inputs
        image = tree.nodes.new("ShaderNodeTexImage")
        image.image = floor if name == "Ground" else grain
        image.location = (-1060, 355)
        if name == "Ground":
            image.extension = "EXTEND"
            wear = tree.nodes.new("ShaderNodeVectorMath")
            wear.operation = "SCALE"
            wear.location = (-758, 307)
            wear.inputs["Scale"].default_value = 0.52
            tree.links.new(image.outputs[0], wear.inputs[0])
            tree.links.new(wear.outputs[0], shader["Base Color"])
        else:
            channels = tree.nodes.new("ShaderNodeSeparateColor")
            channels.location = (-771, 315)
            tree.links.new(image.outputs[0], channels.inputs[0])
            rough = tree.nodes.new("ShaderNodeMath")
            rough.location = (-582, 425)
            rough.operation = "MULTIPLY_ADD"
            rough.inputs[1].default_value = 0.46
            rough.inputs[2].default_value = shader["Roughness"].default_value - 0.23
            tree.links.new(channels.outputs[1], rough.inputs[0])
            tree.links.new(rough.outputs[0], shader["Roughness"])
            bump = tree.nodes.get("Bump")
            tree.links.new(channels.outputs[1], bump.inputs["Height"])
            bump.inputs["Strength"].default_value = 0.35
            bump.inputs["Distance"].default_value = 0.00033


def set_lights(scene):
    world = bpy.data.worlds.new("Blue hour")
    world.node_tree.nodes.get("Background").inputs["Color"].default_value = (0.047, 0.064, 0.086, 1)
    scene.world = world
    rig = bpy.data.collections.new("Photography")
    scene.collection.children.link(rig)
    for name, location, watts, w, h, color in [
        ("Clerestory", (-4.8, 2.6, 5.7), 560, 1.0, 5.8, (0.71, 0.84, 1)),
        ("Skylight", (0, 5, 3.8), 763, 6.4, 0.64, (0.86, 0.94, 1)),
        ("Rake", (3.4, 1.8, 5.2), 288, 0.86, 4.4, (1, 0.92, 0.83)),
        ("Fan key", (-0.28, 0.22, 4.23), 30, 0.135, 2.31, (0.76, 0.88, 1)),
        ("Warehouse", (-4.6, 2.5, -5), 1800, 3.5, 5, (0.67, 0.79, 1)),
        ("Tail", (2, 3, -3.8), 850, 2.5, 1.4, (1, 0.73, 0.49)),
        ("Bounce", (0, -1.5, 4.1), 46, 5.2, 0.31, (0.85, 0.76, 0.66)),
    ]:
        light = bpy.data.lights.new(name, "AREA")
        light.shape, light.size, light.size_y = "RECTANGLE", w, h
        light.energy, light.color = watts, color
        fixture = bpy.data.objects.new(name, light)
        rig.objects.link(fixture)
        aim(fixture, location, (0, 0.12, 0.74))
    for name, (eye, target, lens, stop) in LENSES.items():
        data = bpy.data.cameras.new(name)
        data.lens, data.sensor_fit, data.sensor_height = lens, "VERTICAL", 24
        data.dof.use_dof = True
        data.dof.aperture_fstop = stop * 100
        data.dof.focus_distance = (V(target) - V(eye)).length
        camera = bpy.data.objects.new(name, data)
        rig.objects.link(camera)
        aim(camera, eye, target)
        if name == "hero":
            scene.camera = camera


def key_rotors(scene):
    scene.frame_start, scene.frame_end = 1, 481
    scene.render.fps = 30
    for name in ("Fan", "BoosterRotor", "LowShaft", "LowTurbineRotor", "CompressorRotor", "HighShaft", "HighTurbineRotor"):
        obj = bpy.data.objects[name]
        factor = SPEED_RATIO if name.startswith(("High", "Compressor")) else 1
        for frame in (1, 481):
            obj.rotation_euler.y = factor * tau * (frame - 1) / 120
            obj.keyframe_insert(data_path="rotation_euler", index=1, frame=frame)
        for layer in obj.animation_data.action.layers:
            for strip in layer.strips:
                for bag in strip.channelbags:
                    for curve in bag.fcurves:
                        for p in curve.keyframe_points:
                            p.interpolation = "LINEAR"
    scene.frame_set(1)


def make_source(maps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "I  •  Breath"
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1920, 1080
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    for name, parameters in STOCK.items():
        stock_material(name, *parameters)
    root = assembly(None, "BreathEngine")
    set_root = assembly(None, "DawnHall")
    build_rotors(root)
    build_shell(root)
    build_stand(root)
    key_rotors(scene)
    build_hangar(set_root)
    surface_maps(maps)
    set_lights(scene)
    return scene


def export(scene, output, draft):
    scene.frame_set(1)
    bpy.context.view_layer.update()
    target = output / "src/assets/turbofan/breath.glb"
    target.parent.mkdir(parents=True, exist_ok=True)
    bake(scene, target.parent, draft)
    # Use plain BSDF values. Runtime machining maps are shared across the six studies.
    for name in ("bay.webp", "drawn.webp"):
        (target.parent / name).write_bytes(bpy.data.images[name].packed_file.data)
    for material in bpy.data.materials:
        shader = material.node_tree.nodes.get("Principled BSDF")
        if shader:
            for socket in ("Normal", "Base Color", "Roughness"):
                for link in list(shader.inputs[socket].links):
                    material.node_tree.links.remove(link)
    for mesh in bpy.data.meshes:
        if mesh.name not in ("WideChord", "ConcreteBay"):
            while mesh.uv_layers:
                mesh.uv_layers.remove(mesh.uv_layers[0])
    # The default 12-bit shared exponent can move a blade or a paint edge
    # by several millimetres. Keep 17 position bits and accurate rotor pitch.
    from io_scene_gltf2.io.exp import meshopt
    meshopt.EXP_FILTER_BITS = 17
    meshopt.QUAT_FILTER_BITS = 15
    result = bpy.ops.export_scene.gltf(
        filepath=str(target), export_format="GLB", export_materials="EXPORT",
        export_yup=True, export_image_format="NONE", export_animations=False, export_cameras=False, export_lights=False,
        export_vertex_color="NAME", export_vertex_color_name="Light", export_all_vertex_colors=False,
        export_texcoords=True, export_normals=True, export_gpu_instances=True, export_current_frame=True,
        export_meshopt_compression_enable=True, export_meshopt_extension="EXT_meshopt_compression",
    )
    assert result == {"FINISHED"}
    compress_lighting(target, meshopt.MeshoptEncoder)
    raw = target.read_bytes()
    doc = json.loads(raw[20:20 + int.from_bytes(raw[12:16], "little")])
    calls = triangles = 0
    for node in doc["nodes"]:
        if "mesh" not in node:
            continue
        instancing = node.get("extensions", {}).get("EXT_mesh_gpu_instancing")
        count = doc["accessors"][instancing["attributes"]["TRANSLATION"]]["count"] if instancing else 1
        for primitive in doc["meshes"][node["mesh"]]["primitives"]:
            calls += 1
            triangles += doc["accessors"][primitive["indices"]]["count"] // 3 * count
    print(f"{len(doc['nodes'])} nodes, {triangles} triangles, {calls} draws, {len(raw)} bytes, {doc['extensionsUsed']}")


def main():
    options = argparse.ArgumentParser()
    options.add_argument("--out", required=True, type=Path)
    options.add_argument("--source", type=Path)
    options.add_argument("--maps", type=Path, default=HERE.parents[1] / "src/assets/turbofan")
    options.add_argument("--draft", action="store_true")
    options.add_argument("--render", nargs="+", choices=list(LENSES))
    options.add_argument("--samples", type=int, default=48)
    options.add_argument("--size", type=int, default=1600)
    options.add_argument("--no-export", action="store_true")
    args = options.parse_args(sys.argv[sys.argv.index("--") + 1:])
    output = args.out.resolve()
    output.mkdir(exist_ok=True, parents=True)
    if args.source:
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
        scene = bpy.context.scene
    else:
        scene = make_source(args.maps.resolve())
        path = output / "docs/blender/turbofan.blend"
        path.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    if args.render:
        scene.render.resolution_x = args.size
        scene.render.resolution_y = round(args.size * 9 / 16)
        scene.cycles.samples = args.samples
        for shot in args.render:
            scene.camera = bpy.data.objects[shot]
            scene.render.filepath = str(output / f"turbofan-{shot}.png")
            bpy.ops.render.render(write_still=True)
    if not args.no_export:
        export(scene, output, args.draft)


if __name__ == "__main__":
    main()
