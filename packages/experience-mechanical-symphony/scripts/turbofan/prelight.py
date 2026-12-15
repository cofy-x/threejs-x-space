"""Bake local ambient visibility and the indirect return of the maintenance bay."""

from pathlib import Path
import bpy
import numpy as np

from stand import FLOOR


def arrays(items, field, width, kind="f"):
    a = np.empty(len(items) * width, dtype=kind)
    items.foreach_get(field, a)
    return a.reshape((-1, width))


def corners(scene, objects, samples, radius=0):
    """Keep one bake for each linked mesh. No repeated blades or wheels in the GLB."""
    scene.cycles.samples = samples
    if radius:
        scene.world.light_settings.distance = radius
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        colors = obj.data.color_attributes
        colors.active_color = colors.new(name="Transport", type="FLOAT_COLOR", domain="CORNER")
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.bake(
        type="AO" if radius else "DIFFUSE", target="VERTEX_COLORS",
        pass_filter={"DIRECT", "INDIRECT"}, use_clear=True,
    )
    for obj in objects:
        mesh = obj.data
        colors = mesh.color_attributes
        light = arrays(colors.active_color.data, "color", 4)
        assert np.isfinite(light).all()
        colors.remove(colors.active_color)
        if radius:
            # Collapse to a smooth, short-range visibility term. This must
            # remain legible when the same cartridge is lifted out of its case.
            ids = arrays(mesh.loops, "vertex_index", 1, "i").ravel()
            result = np.ones((len(mesh.vertices), 4), dtype="f")
            visible = np.bincount(ids, weights=light[:, 0]) / np.maximum(1, np.bincount(ids))
            result[:, :3] = np.round((.39 + .61 * visible[:, None]) * 48) / 48
            domain = "POINT"
        else:
            result = light
            # Compress highlights on the stationary diffuse return. Emitting
            # glass and lamps retain their separate HDR intensities in the rig.
            energy = np.maximum(0, result[:, :3])
            result[:, :3] = energy / (.62 + energy)
            result[:, 3] = 1
            domain = "CORNER"
        colors.active_color = colors.new(name="Light", type="BYTE_COLOR", domain=domain)
        colors.active_color.data.foreach_set("color", result.ravel())
        mesh.update()


def floor_light(scene, output: Path, samples, size):
    """A temporary white receiver for a 32 m square around the hardstand."""
    hidden = [bpy.data.objects["ConcreteBay"]]
    for child in bpy.data.objects["BreathEngine"].children:
        if child.name != "Stand":
            hidden.extend(x for x in child.children_recursive if x.type == "MESH")
    for obj in hidden:
        obj.hide_render = True
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_plane_add(size=32, location=(0, 0, FLOOR))
    receiver = bpy.context.object
    mat = bpy.data.materials.new("White receiver")
    mesh = receiver.data
    mesh.materials.append(mat)
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = (1, 1, 1, 1)
    image = bpy.data.images.new("Floor illumination", size, size, float_buffer=True)
    target = mat.node_tree.nodes.new("ShaderNodeTexImage")
    target.image = image
    target.select = True
    mat.node_tree.nodes.active = target
    scene.cycles.samples = samples
    bpy.ops.object.bake(
        type="DIFFUSE", target="IMAGE_TEXTURES", pass_filter={"DIRECT", "INDIRECT"}, use_clear=True,
    )
    radiance = np.empty(size * size * 4, dtype="f")
    image.pixels.foreach_get(radiance)
    rgb = radiance.reshape((-1, 4))[:, :3]
    assert np.isfinite(rgb).all() and rgb.mean() > .001
    print("Bay diffuse percentiles", np.percentile(rgb, [10, 50, 90, 99.9]), flush=True)
    # This light field stays independent of the moving engine and camera.
    # Compress the range and encode as sRGB. The browser inverts the curve.
    rgb[:] = np.maximum(rgb, 0)
    rgb[:] /= 1 + rgb
    image.pixels.foreach_set(radiance)
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.quality = 86
    image.save_render(str(output / "bounce.webp"), scene=scene)
    bpy.data.objects.remove(receiver, do_unlink=True)
    bpy.data.meshes.remove(mesh)
    bpy.data.materials.remove(mat)
    bpy.data.images.remove(image)
    for obj in hidden:
        obj.hide_render = False


def bake(scene, output, draft):
    scene.cycles.max_bounces, scene.cycles.diffuse_bounces, scene.cycles.glossy_bounces = 5, 3, 2
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.sample_clamp_indirect = 5
    scene.cycles.use_denoising = True
    scene.render.bake.target = "VERTEX_COLORS"
    # One representative per linked datablock. Sampling is deterministic.
    hall = ["HallEnvelope", "Truss", "InspectionSteps", "ToolCabinet", "TowTractor", "Drain"]
    corners(scene, [bpy.data.objects[name] for name in hall], 14 if draft else 112)
    engine = {x.data.name: x for x in bpy.data.objects["BreathEngine"].children_recursive if x.type == "MESH"}
    corners(scene, [engine.pop("WideChord")], 18 if draft else 180, 0.5)
    corners(scene, list(engine.values()), 12 if draft else 78, 0.146)
    floor_light(scene, output, 5 if draft else 52, 384 if draft else 1024)
