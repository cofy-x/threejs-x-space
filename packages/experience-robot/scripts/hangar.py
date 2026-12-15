"""Generate the empty bay, a high-range spherical reflection and an indirect light volume."""

import argparse
import sys
from pathlib import Path

import bpy
from mathutils import Vector as V

sys.path.insert(0, str(Path(__file__).resolve().parent))
from forge import Rig, make_material, make_object
from hangar_bake import bake, geometry, irradiance, panorama, samples
from hangar_equipment import bridge, fittings, harbour
from hangar_structure import doors, overhead, walls


def area(name, at, target, width, height, watts, rgb):
    light = bpy.data.lights.new(name, "AREA")
    light.shape = "RECTANGLE"
    light.size = width
    light.size_y = height
    light.energy = watts
    light.color = rgb
    ob = bpy.data.objects.new(name, light)
    bpy.context.collection.objects.link(ob)
    ob.location = (at[0], -at[2], at[1])
    to = V((target[0], -target[2], target[1]))
    ob.rotation_euler = (to - ob.location).to_track_quat("-Z", "Y").to_euler()


def create():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.world = bpy.data.worlds.new("Low cloud")
    scene.world.color = (0.167, 0.292, 0.412)
    rig = Rig("vortex")
    rig.swatches.update(
        {
            "base": ["#656863", 0.13, 0.64, 0],
            "sheet": ["#636d76", 0.15, 0.49, 0],
            "rib": ["#535c64", 0.12, 0.47, 0],
            "skin": ["#505961", 0.15, 0.49, 0],
            "distant": ["#142337", 0.09, 0.63, 0],
            "water": ["#132331", 0.21, 0.17, 0.49],
            "darkSteel": ["#3d4751", 0.22, 0.54, 0],
            "mark": ["#cbd1ce", 0.06, 0.71, 0],
            "signal": ["#d38c23", 0.16, 0.57, 0],
            "oxide": ["#874626", 0.14, 0.51, 0],
            "shadow": ["#1c2228", 0.08, 0.47, 0],
            "iron": ["#3e4449", 0.24, 0.48, 0],
            "titanium": ["#777f83", 0.26, 0.37, 0],
            "steel": ["#a4b1b8", 0.32, 0.43, 0],
            "window": ["#1a2e40", 0.28, 0.14, 0.28],
            "black": ["#222630", 0.14, 0.49, 0],
            "clerestory": ["#8ac3ee", 0.0, 0.27, 0.03, 0.66],
            "strip": ["#c6e6ff", 0.08, 0.36, 0.2, 13.2],
            "warm": ["#ff982e", 0.1, 0.37, 0.1, 11.1],
            "sodium": ["#ffb874", 0.09, 0.42, 0.12, 5.76],
        }
    )
    overhead(rig.part("Crown"))
    walls(rig.part("East"), 1)
    walls(rig.part("West"), -1)
    doors(rig.part("Gates"))
    bridge(rig.part("Hoist"), -11.38, -5.96, 6.276)
    bridge(rig.part("Gantry"), 13.18, 4.833, 5.81)
    fittings(rig.part("Apron"))
    harbour(rig.part("Harbour"))
    for key, part in rig.parts.items():
        node = make_object(part)
        node["bay"] = True
        print(key, len(node.data.polygons), flush=True)
    for name, mat in rig.materials.items():
        spec = rig.swatches[name]
        if len(spec) > 4:
            mat["watts"] = spec[-1]
    # Concrete beneath the machine participates in every bake and the HDRI.
    # The browser replaces the surface with a wet, live-reflecting shader.
    bpy.ops.mesh.primitive_plane_add(size=2)
    floor = bpy.context.object
    floor.name = "Wet concrete • proxy"
    floor.scale = (18, 24, 1)
    floor.data.materials.append(make_material("Rain", ["#484c4f", 0.12, 0.42, 0.29]))
    for s in (-1, 1):
        for k in range(5):
            z = -20.5 + k * 10.2
            area("Service", (s * 14.427, 6.962, z), (s * 15.282, 1.31, z), 5, 0.47, 756, (0.67, 0.79, 1))
            area("Practical", (s * 15.51, 3.08, z), (s * 13, 0.772, z), 1, 0.227, 196, (1, 0.46, 0.197))
            area("Canopy", (s * 6.087, 12.418, z), (s * 4, 1, z), 4.36, 2.33, 1605, (0.74, 0.879, 1))
    area("North light", (-7.2, 6.79, -22.9), (-4, 2, -7), 12.68, 8.991, 19547, (0.423, 0.702, 1))
    area("Gate wash", (3.44, 9.39, -19.859), (3.44, 3.15, -23.63), 6.49, 0.997, 1005, (0.48, 0.605, 0.74))
    area("South wash", (-7.97, 9.187, 19.95), (-6.693, 3.08, 23.54), 6.89, 0.79, 1160, (0.51, 0.624, 0.79))
    # Rectangular photographic cards reflect in the paint, but the camera
    # never sees these temporary panels in the browser.
    for index, (at, target, w, h, color, intensity) in enumerate(
        [
            ((-6, 4.928, 3.013), (0, 1.9, 0), 6.823, 1.843, "#cfe9ff", 7.57),
            ((4.181, 7.46, 5.012), (0, 1.45, 0), 7.74, 2.89, "#ffecd9", 8.32),
            ((-5.36, 6.843, -7.53), (0, 1, 0), 9.241, 3.713, "#97cfff", 9.96),
            ((6.936, 2.816, -4.741), (0, 1, 0), 1.275, 5.16, "#ffac6e", 6.61),
            ((1, 9.523, 0.021), (0, 0, 0), 2.341, 11.75, "#e6f1fa", 6.93),
        ]
    ):
        bpy.ops.mesh.primitive_plane_add(size=2, location=(at[0], -at[2], at[1]))
        card = bpy.context.object
        card.name = f"Softbox {index + 1}"
        card.scale = (w * 0.5, h * 0.5, 1)
        card.visible_shadow = False
        card.visible_diffuse = False
        d = V((target[0], -target[2], target[1])) - card.location
        card.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        card.data.materials.append(make_material(f"Reflector {index + 1}", [color, 0, 0.28, 0, intensity]))
    bpy.ops.object.camera_add(location=(0, 0, 2.445))
    camera = bpy.context.object
    camera.name = "Reflection origin"
    camera.rotation_euler = V((1, 0, 0)).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "PANO"
    camera.data.panorama_type = "EQUIRECTANGULAR"
    camera.data.clip_end = 250
    scene.camera = camera
    bpy.context.view_layer.update()
    return scene


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--source", type=Path)
    parser.add_argument("--draft", action="store_true")
    parser.add_argument("--rebake", action="store_true")
    parser.add_argument("--geometry-only", action="store_true")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    dest = args.out.resolve() / "src/assets"
    dest.mkdir(parents=True, exist_ok=True)
    source = args.out.resolve() / "docs/blender/hangar.blend"
    source.parent.mkdir(parents=True, exist_ok=True)
    if args.draft and args.out.resolve() == Path(__file__).resolve().parents[1]:
        raise ValueError("Use a separate directory for draft bakes")
    if args.source:
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
        scene = bpy.context.scene
    else:
        scene = create()
    rooms = sorted((o for o in scene.objects if o.get("bay")), key=lambda o: o.name)
    if not args.source or args.rebake:
        samples(scene, 5 if args.draft else 48)
        bake(rooms)
        bpy.context.preferences.filepaths.save_version = 0
        scene.render.filepath = "//"
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True, check_existing=False)
    geometry(rooms, dest)
    if not args.geometry_only:
        irradiance(scene, dest, 12 if args.draft else 160)
        panorama(scene, dest, 768 if args.draft else 1024, 6 if args.draft else 40)


if __name__ == "__main__":
    main()
