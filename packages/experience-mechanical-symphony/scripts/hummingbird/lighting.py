"""Photograph a posed automaton with a graded emerald backdrop and smoked table."""

from pathlib import Path
from math import pi

import bpy
from mathutils import Vector, Matrix

# time, position, point of interest, lens, roll, model-space f/number
CAMERAS = {
    "hero": (0, (5.04, 2.91, 12.21), (.04, -.473, 0), 58, -.022, .479),
    "raised": (8.125, (5.01, 3.72, 12.03), (.04, -.042, 0), 61, -.025, .399),
    "flight": (10.625, (.604, 2.556, 8.096), (.099, 1.051, .061), 68, .047, .717),
    "rest": (0, (-1.223, 1.068, 3.818), (-1.329, .415, .546), 96, .161, .77),
    "spread": (5.184, (4.76, 2.97, 10.97), (0, -.09, 0), 56, 0, .472),
    "bird": (0, (2.93, 2.03, 7.8), (-.987, .484, .037), 86, -.033, .694),
    "broadside": (0, (-.998, .631, 8.9), (-.998, .473, .02), 94, 0, .886),
    "hover": (8.17, (2.25, 2.72, 6.07), (-.569, 1.032, .011), 72, 0, .82),
    "face": (0, (.264, 1.244, 3.33), (-.631, .831, .2), 96, -.024, 1.22),
    "wing": (7.625, (.73757, 2.191319, 3.169), (-.60543, 1.253319, .761), 78, -.155, .984),
    "flower": (10.625, (1.421, 2.672, 4.48), (1.321, .927, .018), 72, .14, .96),
    "contact": (10.625, (1.221, 2.033, 5.561), (.713, 1.147, .084), 86, .1, .867),
    "drum": (6, (-1.323, 1.273, 4.051), (0, -.937, .323), 93, .088, .944),
    "gear": (.3, (-4.05, -.027, 2.273), (-1.453, -1.034, .411), 75, -.077, .737),
    "back": (0, (-4.013, 2.48, -11.931), (.035, -.216, 0), 55, .02, .757),
    "spring": (1.35, (5.13, .272, 2.712), (1.74, -1.038, .315), 87, -.052, .73),
}


def table(scene):
    """A dark, feathered floor that catches the first reflection of the feet."""
    floor = bpy.data.meshes.new("Collector's table")
    y = -1.9431
    floor.from_pydata([(-9, y, -7), (-9, y, 7), (9, y, 7), (9, y, -7)],
                     [], [(0, 1, 2, 3)])
    surface = bpy.data.materials.new("Smoked table")
    nt = surface.node_tree
    nt.nodes.clear()
    add = nt.nodes.new
    connect = nt.links.new
    closure = add("ShaderNodeBsdfPrincipled")
    closure.inputs["Base Color"].default_value = (.003, .014, .016, 1)
    closure.inputs["Metallic"].default_value = .35
    closure.inputs["Roughness"].default_value = .396
    closure.inputs["IOR"].default_value = 1.139
    mix = add("ShaderNodeMixShader")
    fade = add("ShaderNodeMapRange")
    fade.interpolation_type = "SMOOTHERSTEP"
    fade.inputs[1].default_value = 1.3
    fade.inputs[2].default_value = 5.57
    fade.inputs[3].default_value = .436
    fade.inputs[4].default_value = 0
    distance = add("ShaderNodeVectorMath")
    distance.operation = "DISTANCE"
    distance.inputs[1].default_value = (0, y, 0)
    connect(add("ShaderNodeTexCoord").outputs["Object"], distance.inputs[0])
    connect(distance.outputs["Value"], fade.inputs[0])
    connect(fade.outputs[0], mix.inputs[0])
    connect(add("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[1])
    connect(closure.outputs[0], mix.inputs[2])
    connect(mix.outputs[0], add("ShaderNodeOutputMaterial").inputs[0])
    floor.materials.append(surface)
    obj = bpy.data.objects.new("Table", floor)
    scene.collection.objects.link(obj)
    return obj


def photograph(args, capture=None):
    args.review.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 7
    scene.cycles.transmission_bounces = 6
    scene.cycles.transparent_max_bounces = 12
    scene.render.resolution_percentage = 100
    scene.render.resolution_x = args.width
    scene.render.resolution_y = int(args.width*9/16)
    scene.render.image_settings.file_format = "PNG"
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = .32

    scene.world = bpy.data.worlds.new("Dark verdigris")
    scene.world.use_nodes = True
    tree = scene.world.node_tree
    tree.nodes.clear()
    node = tree.nodes.new
    connect = tree.links.new
    coord = node("ShaderNodeTexCoord")
    mapping = node("ShaderNodeMapping")
    mapping.inputs["Rotation"].default_value = (pi/2, 0, .1)
    hdr = node("ShaderNodeTexEnvironment")
    path = Path(__file__).resolve().parents[2] / "src/assets/hdr/hummingbird.hdr"
    hdr.image = bpy.data.images.load(str(path))
    connect(coord.outputs["Generated"], mapping.inputs[0])
    connect(mapping.outputs[0], hdr.inputs[0])
    mix = node("ShaderNodeMixRGB")
    # The world lights metals with the gallery's HDR. Only the camera sees
    # this soft pool of color, using the same window coordinates as the stage.
    distance = node("ShaderNodeVectorMath")
    distance.operation = "DISTANCE"
    distance.inputs[1].default_value = (.46, .65, 0)
    connect(coord.outputs["Window"], distance.inputs[0])
    halo = node("ShaderNodeMapRange")
    halo.interpolation_type = "SMOOTHERSTEP"
    halo.inputs[1].default_value = -.12
    halo.inputs[2].default_value = .814
    connect(distance.outputs["Value"], halo.inputs[0])
    grade = node("ShaderNodeMixRGB")
    grade.inputs[1].default_value = (.008, .061, .054, 1)
    grade.inputs[2].default_value = (.0008, .0026, .004, 1)
    connect(halo.outputs[0], grade.inputs[0])
    connect(grade.outputs[0], mix.inputs[2])
    connect(node("ShaderNodeLightPath").outputs["Is Camera Ray"], mix.inputs[0])
    connect(hdr.outputs[0], mix.inputs[1])
    background = node("ShaderNodeBackground")
    connect(mix.outputs[0], background.inputs[0])
    connect(background.outputs[0], node("ShaderNodeOutputWorld").inputs[0])
    equipment = [table(scene)]
    for location, color, size, width, power in [
        ((-4, 5, 6), (1, .927, .837), 4.3, 2.4, 184),
        ((5, 3, -4), (.635, .91, 1), 5.55, 1.15, 168),
        ((3.1, -.7, 4.88), (1, .921, .792), 4.14, .801, 71),
        ((-.76, 1.341, -4.24), (.643, .915, 1), 4.02, .97, 71),
    ]:
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.rotation_euler = (-Vector(location)).to_track_quat("-Z", "Y").to_euler()
        light.data.shape = "RECTANGLE"
        light.data.size = size
        light.data.size_y = width
        light.data.energy = power
        light.data.color = color
        equipment.append(light)
    bpy.ops.object.camera_add()
    cam = scene.camera = bpy.context.object
    equipment.append(cam)
    cam.data.sensor_fit = "VERTICAL"
    cam.data.sensor_height = 24
    cam.data.clip_start = .003
    cam.data.dof.use_dof = True
    case = [obj for obj in scene.objects if obj.parent and obj.parent.name in ("Canopy", "Glazing")]
    for key in args.views.split(","):
        for obj in case:
            obj.hide_render = key in ("drum", "gear", "spring")
        t, eye, target, focal, roll, fstop = CAMERAS[key]
        position = t * scene.render.fps
        scene.frame_set(int(position)+1, subframe=position-int(position))
        cam.location = eye
        ray = Vector(eye) - Vector(target)
        front = ray.normalized()
        right = Vector((0, 1, 0)).cross(front).normalized()
        up = front.cross(right)
        cam.rotation_euler = Matrix((right, up, front)).transposed().to_euler()
        cam.rotation_euler.rotate_axis("Z", roll)
        cam.data.lens = focal
        cam.data.dof.focus_distance = ray.length
        cam.data.dof.aperture_fstop = fstop
        if capture:
            capture(key)
        else:
            scene.render.filepath = str((args.review / f"hummingbird-{key}.png").resolve())
            bpy.ops.render.render(write_still=True)
    if capture:
        return
    for obj in case:
        obj.hide_render = False
    for obj in equipment:
        bpy.data.objects.remove(obj, do_unlink=True)
    scene.frame_set(1)
