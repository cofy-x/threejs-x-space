"""Audit the open Blender file, writing one JSON inventory outside the checkout."""

from pathlib import Path
import json
import sys

import bpy
import numpy as np


def inventory():
    """Sample scene motion, including parents and constraints, before batching."""
    source = Path(bpy.data.filepath)
    scene = bpy.context.scene
    if bpy.data.libraries or bpy.utils.blend_paths(absolute=True, packed=False):
        raise ValueError(f"External dependencies in {source.name}")
    images = [dict(name=i.name, packed=len(i.packed_files), type=i.source)
              for i in bpy.data.images if i.type not in {"RENDER_RESULT", "COMPOSITING"}]
    if any(i["type"] == "FILE" and not i["packed"] for i in images):
        raise ValueError(f"Unpacked image in {source.name}")

    frames = np.linspace(scene.frame_start, scene.frame_end, 25).round().astype(int).tolist()
    objects = [obj for obj in bpy.data.objects if obj.type in {"MESH", "EMPTY", "CURVE", "FONT"}]
    changing = np.zeros(len(objects), dtype=bool)
    start, subframe = scene.frame_current, scene.frame_subframe
    first = None
    try:
        for frame in frames:
            scene.frame_set(frame)
            world = np.asarray([list(obj.matrix_world) for obj in objects], dtype=float)
            if not np.isfinite(world).all():
                raise ValueError(f"Invalid transform in {source.name} at {frame}")
            if first is None:
                first = world
            else:
                changing |= np.any(np.abs(first - world) > 1e-5, axis=(1, 2))
            for obj in objects:
                if obj.animation_data:
                    for driver in obj.animation_data.drivers:
                        if not driver.is_valid:
                            raise ValueError(f"Invalid driver on {obj.name} at {frame}")
    finally:
        scene.frame_set(start, subframe=subframe)
    if not changing.any():
        raise ValueError(f"No moving objects detected in {source.name}")
    return dict(
        file=source.name, byteLength=source.stat().st_size, version=list(bpy.app.version),
        objects=len(bpy.data.objects), meshes=sum(obj.type == "MESH" for obj in bpy.data.objects),
        uniqueMeshes=len(bpy.data.meshes), materials=len(bpy.data.materials),
        cameras=len(bpy.data.cameras), lights=len(bpy.data.lights), actions=len(bpy.data.actions),
        images=images, libraries=len(bpy.data.libraries), invalidDrivers=[],
        timeline=[scene.frame_start, scene.frame_end], fps=scene.render.fps / scene.render.fps_base,
        frames=frames, objectsWithChangingWorldMatrices=int(changing.sum()),
        inspectedTransforms=len(objects) * len(frames),
    )


if __name__ == "__main__":
    data = inventory()
    path = Path(sys.argv[sys.argv.index("--") + 1])
    with path.open("x", encoding="utf-8") as output:
        json.dump(data, output, indent=2, ensure_ascii=False)
        output.write("\n")
    print(data["file"], data["inspectedTransforms"], "finite transforms,",
          data["objectsWithChangingWorldMatrices"], "moving objects")
