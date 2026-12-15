"""Cycles shots and flags for the tourbillon. The optional callback records live camera setups."""

from math import pi
from pathlib import Path

import bpy
from mathutils import Matrix, Vector

ROOT = Path(__file__).resolve().parent


def review(args, capture=None):
    directory = args.review
    directory.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = args.width
    scene.render.resolution_y = int(args.width * 9/16)
    scene.cycles.samples = args.samples
    scene.cycles.max_bounces = 10
    scene.cycles.transmission_bounces = 8
    scene.cycles.transparent_max_bounces = 24
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .21
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new("Midnight cyclorama")
    scene.world.use_nodes = True
    nt = scene.world.node_tree
    nt.nodes.clear()
    node = nt.nodes.new
    env = node("ShaderNodeTexEnvironment")
    env.image = bpy.data.images.load(str(ROOT.parents[1] / "src/assets/hdr/tourbillon.hdr"))
    coord = node("ShaderNodeTexCoord")
    mapping = node("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (pi/2, 0, 1.48)
    nt.links.new(coord.outputs["Generated"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs[0], env.inputs[0])
    mix = node("ShaderNodeMixRGB")
    mix.inputs[2].default_value = (.004, .011, .028, 1)
    nt.links.new(node("ShaderNodeLightPath").outputs["Is Camera Ray"], mix.inputs[0])
    nt.links.new(env.outputs[0], mix.inputs[1])
    background = node("ShaderNodeBackground")
    nt.links.new(mix.outputs[0], background.inputs[0])
    nt.links.new(background.outputs[0], node("ShaderNodeOutputWorld").inputs[0])
    review_objects = []
    for location, color, size, width, power in [
        ((4.1, 6, 4.15), (1, .934, .836), 4.9, 1.92, 154),
        ((-.7, -1, -5.34), (.73, .864, 1), 5.7, 1.42, 72),
        ((-2.3, 1.4, 5.92), (.78, .875, 1), 3.2, 1.27, 53),
        ((4.2, -1.4, 5), (1, .93, .85), 4.5, .72, 44),
    ]:
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
        light.data.shape = "RECTANGLE"
        light.data.size = size
        light.data.size_y = width
        light.data.energy = power
        light.data.color = color
        review_objects.append(light)
    bpy.ops.object.camera_add()
    camera = scene.camera = bpy.context.object
    review_objects.append(camera)
    camera.data.sensor_fit = "VERTICAL"
    camera.data.sensor_height = 24
    camera.data.clip_start = .005
    camera.data.dof.use_dof = True
    # Camera pupils are specified in model space. One model unit represents 10 mm.
    cameras = {
        "hero": ((3.06, -5.4, 12.69), (.06, -.08, .09), 59, .51, .31),
        "macro": ((2.46, -3.88, 4.41), (0, -.805, .208), 115, .23, .93),
        "ruby": ((.28, -1.48, 1.67), (0, -.858, .272), 137, -.31, 2.2),
        "back": ((-4.6, -1.6, -13.4), (0, 0, -.15), 71, -.46, .48),
        "dial": ((0, 0, 14.9), (0, 0, 0), 70, 0, .12),
        "crown": ((6.6, -1.5, 3.85), (1.95, 0, .02), 98, .38, .92),
    }
    for key in args.views.split(","):
        eye, target, focal, roll, fstop = cameras[key]
        camera.location = eye
        line = Vector(target) - Vector(eye)
        front = -line.normalized()
        right = Vector((0, 1, 0)).cross(front).normalized()
        up = front.cross(right)
        camera.rotation_euler = Matrix((right, up, front)).transposed().to_euler()
        camera.rotation_euler.rotate_axis("Z", roll)
        camera.data.lens = focal
        camera.data.dof.focus_distance = line.length
        camera.data.dof.aperture_fstop = fstop
        if capture:
            capture(key)
        else:
            scene.render.filepath = str((directory / f"tourbillon-{key}.png").resolve())
            bpy.ops.render.render(write_still=True)
    if capture:
        return
    for obj in review_objects:
        bpy.data.objects.remove(obj, do_unlink=True)
