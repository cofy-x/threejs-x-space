"""Bake the 32 cm alloy sample to a tangent-space normal for the machined stock."""

import argparse
import sys
from pathlib import Path

import bpy
import numpy as np

SIZE = 512
N = SIZE // 32


def height_field():
    rng = np.random.default_rng(1619)
    # Periodic overlapping cutter passes, torn burrs and small casting pits.
    fine = rng.standard_normal((SIZE, SIZE), dtype="f")
    y, x = np.indices(fine.shape, dtype="f") / SIZE
    grain = np.fft.fft2(fine)
    f = np.fft.fftfreq(SIZE)
    radius = f[None, :] ** 2 + f[:, None] ** 2

    def filter_noise(v):
        out = np.fft.ifft2(grain * np.exp(-radius * v)).real
        return out / out.std()

    cut = np.sin(2 * np.pi * (y * 124 + 3 * np.sin(x * 2 * np.pi) + 0.06 * filter_noise(300)))
    pits = np.clip(-filter_noise(44) - 1.97, 0, 1.6)
    ridges = np.fft.ifft2(grain * np.exp(-(f[None, :] ** 2) * 1800)).real
    height = (
        0.5
        + cut * 0.044
        + 0.026 * fine
        + 0.086 * filter_noise(29)
        - 0.163 * pits
        + 0.053 * ridges / ridges.std()
    )
    values = np.ones((SIZE, SIZE, 4), dtype="f")
    values[:, :, :3] = height.clip(0.01, 0.99)[:, :, None]
    return values


def setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 2
    scene.render.bake.use_selected_to_active = True
    scene.render.bake.cage_extrusion = 0.008
    scene.render.bake.max_ray_distance = 0.016
    scene.render.bake.normal_space = "TANGENT"
    source = bpy.data.images.new("Face mill • height", SIZE, SIZE, alpha=False)
    source.colorspace_settings.name = "Non-Color"
    source.pixels.foreach_set(height_field().ravel())
    source.pack()
    tex = bpy.data.textures.new("Cutter passes", type="IMAGE")
    tex.image = source
    tex.use_interpolation = False
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=N, y_subdivisions=N, size=0.32)
    high = bpy.context.object
    high.name = "Displaced blank"
    sub = high.modifiers.new("32 cuts per cell", "SUBSURF")
    sub.subdivision_type = "SIMPLE"
    sub.levels = sub.render_levels = 5
    sub.use_limit_surface = False
    displace = high.modifiers.new("Tool depth", "DISPLACE")
    displace.texture = tex
    displace.texture_coords = "UV"
    displace.strength = 0.0017
    bpy.ops.mesh.primitive_plane_add(size=0.32)
    target = bpy.context.object
    target.name = "Flat receiver"
    material = bpy.data.materials.new("Tangent space")
    node = material.node_tree.nodes.new("ShaderNodeTexImage")
    result = bpy.data.images.new("Milling", SIZE, SIZE, alpha=False)
    result.colorspace_settings.name = "Non-Color"
    node.image = result
    node.location = (-550, 250)
    material.node_tree.nodes.active = node
    target.data.materials.append(material)
    high.select_set(True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--source", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    dest = args.out.resolve()
    if args.source:
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
    else:
        setup()
    target = bpy.data.objects["Flat receiver"]
    bpy.context.view_layer.objects.active = target
    bpy.data.objects["Displaced blank"].select_set(True)
    target.select_set(True)
    bpy.ops.object.bake(
        type="NORMAL", use_selected_to_active=True, cage_extrusion=0.008, max_ray_distance=0.016
    )
    result = bpy.data.images["Milling"]
    spread = np.asarray(result.pixels[:]).reshape((-1, 4))[:, 0:2].std(axis=0)
    print("Baked normal channel deviation", spread)
    assert min(spread) > 0.003
    path = dest / "src/assets/milling.png"
    path.parent.mkdir(parents=True, exist_ok=True)
    result.file_format = "PNG"
    result.save(filepath=str(path))
    if not args.source:
        # Save the baked bytes explicitly. Blender's save() may leave
        # the generated receiver without a source path until the next load.
        png = path.read_bytes()
        result.filepath = "//../../src/assets/milling.png"
        result.pack(data=png, data_len=len(png))
        assert result.packed_file
        path = dest / "docs/blender/milling.blend"
        path.parent.mkdir(parents=True, exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True, check_existing=False)


if __name__ == "__main__":
    main()
