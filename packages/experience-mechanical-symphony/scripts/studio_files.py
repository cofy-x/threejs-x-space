"""Create portable Cycles editions from the six compressed authoring sources.

Run with ordinary Python. Each camera becomes a scene with linked stock and
its own visibility, lens, focus and starting frame. The GLB sources stay clean.
"""

import argparse
import json
from pathlib import Path
from types import SimpleNamespace
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
SOURCES = ROOT.parent / "docs" / "blender"
PIECES = {"turbofan": 4, "v12": 9, "tourbillon": 6, "projector": 13, "loom": 7, "hummingbird": 16}


def expose(piece, directory, camera):
    """Reuse the review scripts' working cameras immediately before each shutter."""
    import bpy

    sys.path[:0] = [str(ROOT / piece), str(ROOT)]
    scene = bpy.context.scene
    args = SimpleNamespace(review=directory, width=2400, samples=88)
    if piece == "v12":
        from finishes import review
        review(directory, args.width, args.samples, ["all"], capture=camera)
    elif piece == "projector":
        from studio import review
        review(directory, ["all"], args.width, args.samples, capture=camera)
    elif piece == "tourbillon":
        from lighting import review
        args.views = "hero,macro,ruby,back,dial,crown"
        review(args, capture=camera)
    elif piece == "hummingbird":
        from lighting import photograph, CAMERAS
        args.views = ",".join(CAMERAS)
        photograph(args, capture=camera)
    else:
        # The hangar and weaving room have their own lighting rigs in the file.
        cameras = [obj for obj in scene.objects if obj.type == "CAMERA"]
        for obj in sorted(cameras, key=lambda c: (c.name != "hero", c.name)):
            scene.camera = obj
            camera(obj.name)


def build(piece, output):
    import bpy

    scene = bpy.context.scene
    poses = []

    def capture(name):
        source = scene.camera
        camera = source.copy()
        camera.data = source.data.copy()
        title = "TDC" if name == "tdc" else name.title()
        camera.name = camera.data.name = f"{len(poses)+1:02d} · {title}"
        omitted = {obj for obj in scene.objects if obj.hide_render}
        extra = None
        if piece == "projector" and name == "beam":
            # This angle meters the cone from inside. Preserve its lower
            # exposure without changing the fog in the exterior views.
            volume = scene.objects["Shaft"]
            omitted.add(volume)
            extra = volume.copy()
            extra.data = volume.data.copy()
            extra.data.materials[0] = volume.data.materials[0].copy()
            extra.name = "Shaft · internal exposure"
        poses.append((name, camera, omitted, extra, scene.frame_current, scene.frame_subframe))

    expose(piece, output.parent, capture)
    names = [p[0] for p in poses]
    if len(set(names)) != PIECES[piece] or len(names) != PIECES[piece] or names[0] != "hero":
        raise ValueError(f"Expected {PIECES[piece]} unique cameras with the hero first, got {names}")
    scene.camera = None
    for obj in list(scene.objects):
        if obj.type == "CAMERA":
            bpy.data.objects.remove(obj, do_unlink=True)

    # Render visibility belongs to the object, so keep the moving object
    # shared and include its collection only in the views where it is seen.
    switches = {}
    for obj in list(scene.objects):
        roles = tuple(obj not in omitted for _, _, omitted, *_ in poses)
        if all(roles):
            continue
        if not any(roles):
            obj.hide_render = True
            continue
        if roles not in switches:
            switches[roles] = bpy.data.collections.new(f"Visibility {len(switches)+1:02d} · {obj.name}")
        for parent in list(obj.users_collection):
            parent.objects.unlink(obj)
        switches[roles].objects.link(obj)
        obj.hide_render = False

    scene.render.engine = "CYCLES"
    scene.render.resolution_x, scene.render.resolution_y = 2400, 1350
    scene.render.resolution_percentage = 100
    scene.cycles.samples = 88
    scene.cycles.use_denoising = True
    scene.render.image_settings.file_format = "PNG"
    # Make all linked copies before adding any view-specific collections.
    takes = [scene] + [scene.copy() for _ in poses[1:]]
    scene["opus_camera_count"] = len(poses)
    for i, (name, camera, _, extra, frame, subframe) in enumerate(poses):
        take = takes[i]
        # A background copy has no window user. Preserve every scene on save.
        take.use_fake_user = True
        take.name = camera.name
        take.collection.objects.link(camera)
        take.camera = camera
        take.render.filepath = f"//renders/{piece}-{name}.png"
        for roles, group in switches.items():
            if roles[i]:
                take.collection.children.link(group)
        if extra:
            take.collection.objects.link(extra)
        take.frame_set(frame, subframe=subframe)
    bpy.context.window.scene = scene
    scene.frame_set(poses[0][4], subframe=poses[0][5])

    for image in bpy.data.images:
        if image.type in {"RENDER_RESULT", "COMPOSITING"}:
            continue
        if not image.packed_file:
            image.pack()
        name = Path(image.filepath).name or f"{image.name}.png"
        image.filepath_raw = "//" + name
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.camera = scene.camera
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = 0
            space.overlay.show_overlays = False
            space.shading.type = "SOLID"
            space.shading.color_type = "MATERIAL"
    help_text = bpy.data.texts.new("OPUS · Camera guide")
    help_text.write("Choose a numbered scene at the top right. Press F12 to render.\n"
                    "Cameras are independent. Objects, lights and animation are shared.\n"
                    "Frame changes affect each scene separately. Alt Z toggles X-ray.\n"
                    "Use the original authoring file for a GLB export.\n")
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True, relative_remap=False)
    print(f"Saved {piece} with {len(takes)} camera scenes")


def inspect(piece, proofs=None, width=640, samples=6):
    import bpy

    if bpy.utils.blend_paths(absolute=True, packed=False):
        raise ValueError("This edition still needs external assets")
    count = PIECES[piece]
    if len(bpy.data.scenes) != count or len(bpy.data.cameras) != count:
        raise ValueError(f"Expected {count} numbered scenes and cameras")
    if not bpy.context.scene.name.startswith("01 · Hero"):
        raise ValueError("The opening camera changed")
    index = []
    viewport = next(a.spaces.active for a in bpy.context.screen.areas if a.type == "VIEW_3D")
    for scene in list(bpy.data.scenes):
        # Blender renders a named scene at the current window's time. Switch
        # the window as well so the bill actually meets the pearl at frame 511.
        frame, subframe = scene.frame_current, scene.frame_subframe
        bpy.context.window.scene = scene
        scene.frame_set(frame, subframe=subframe)
        if not scene.camera or scene.camera.name not in scene.objects:
            raise ValueError(f"Camera missing in {scene.name}")
        if (scene.camera.name != scene.name or viewport.camera != scene.camera or
                viewport.use_local_camera or viewport.region_3d.view_perspective != "CAMERA"):
            raise ValueError(f"Viewport and render cameras differ in {scene.name}")
        lights = sum(o.type == "LIGHT" and not o.hide_render for o in scene.objects)
        if not lights:
            raise ValueError(f"Lighting missing in {scene.name}")
        if any(d.is_valid is False for o in scene.objects if o.animation_data for d in o.animation_data.drivers):
            raise ValueError(f"Invalid motion driver in {scene.name}")
        name = Path(scene.render.filepath).name
        lens = scene.camera.data
        index.append(dict(name=scene.name, frame=frame + subframe, file=name,
                          lens=lens.lens, focus=lens.dof.focus_distance, fnumber=lens.dof.aperture_fstop,
                          engine=scene.render.engine, lights=lights))
        if proofs:
            scene.render.filepath = str(proofs / name)
            scene.render.resolution_x, scene.render.resolution_y = width, round(width * 9 / 16)
            scene.cycles.samples = samples
            bpy.ops.render.render(write_still=True)
    manifest = Path(bpy.data.filepath).with_suffix(".json")
    manifest.write_text(json.dumps(index, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Verified {piece} with {len(bpy.data.scenes)} camera scenes")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path, help="New studio files outside the checkout")
    parser.add_argument("--pieces", nargs="+", choices=PIECES, default=list(PIECES))
    parser.add_argument("--threads", type=int, default=12)
    parser.add_argument("--proofs", type=Path, help="Also render every saved composition to PNG")
    parser.add_argument("--width", type=int, default=640, help="Width of each 16:9 proof")
    parser.add_argument("--samples", type=int, default=6, help="Cycles samples per proof")
    args = parser.parse_args()
    directory = args.out.resolve()
    directory.mkdir(parents=True, exist_ok=True)
    if args.width < 16 or args.samples < 1 or args.threads < 1:
        parser.error("A positive sample and thread count and width of at least 16 are required")
    if args.proofs:
        args.proofs = args.proofs.resolve()
        args.proofs.mkdir(exist_ok=True, parents=True)
    for piece in dict.fromkeys(args.pieces):
        output = directory / f"{piece}.blend"
        if output.exists() or output.with_suffix(".json").exists():
            parser.error(f"Choose a fresh directory for {piece}.")
        for mode, source in [("create", SOURCES / output.name), ("check", output)]:
            cmd = ["blender", "-b", "--factory-startup", "--disable-autoexec", "-t", str(args.threads),
                   str(source), "--python-exit-code", "1", "-P", str(Path(__file__).resolve()), "--",
                   mode, piece, str(output)]
            if args.proofs:
                cmd.extend([str(args.proofs), str(args.width), str(args.samples)])
            subprocess.run(cmd, check=True)


if __name__ == "__main__":
    if "bpy" in sys.modules:
        sys.dont_write_bytecode = True
        action, asset, path, *proof = sys.argv[sys.argv.index("--")+1:]
        if action == "create":
            build(asset, Path(path))
        elif action == "check":
            if proof:
                inspect(asset, Path(proof[0]), int(proof[1]), int(proof[2]))
            else:
                inspect(asset)
    else:
        main()
