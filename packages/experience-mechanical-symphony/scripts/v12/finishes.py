"""Linear HDR Cycles studio, original procedural finishes and review cameras."""

from math import cos, radians, sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

# sRGB base, metalness, roughness, clear coat, physical surface variation.
PALETTE = {
    "Oxblood": ("98172b", .64, .27, .86, .045),
    "Inlay": ("551120", .61, .31, .77, .03),
    "Alloy": ("a8acb0", .87, .38, 0, .27),
    "Cut": ("d0d1d2", .96, .24, .07, .045),
    "Bright": ("efece6", .985, .145, .05, .02),
    "Titanium": ("b9ada0", .95, .217, .13, .086),
    "Steel": ("76787d", .94, .26, 0, .065),
    "Iron": ("4c5054", .84, .34, 0, .18),
    "Forged": ("39383c", .87, .29, .21, .11),
    "Carbon": ("212125", .52, .36, .55, .14),
    "Ink": ("15171a", .64, .31, .32, .09),
    "Viton": ("17171b", .08, .54, 0, .17),
    "Brass": ("d79a50", .94, .25, .1, .05),
    "Honey": ("ead3a6", .94, .205, .1, .06),
    "Copper": ("b96744", .87, .31, 0, .12),
    "Blue": ("5b617c", .88, .27, 0, .08),
    "Ivory": ("e9dccc", .16, .255, .3, .03),
    "Stage": ("251f22", .37, .31, .23, .035),
}


def linear(code):
    values = [int(code[i:i+2], 16) / 255 for i in (0, 2, 4)]
    return [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in values]


def finishes():
    for name, (color, metal, rough, coat, bump) in PALETTE.items():
        mat = bpy.data.materials.new(name)
        mat.use_fake_user = name == "Stage"
        mat.diffuse_color = (*linear(color), 1)
        mat.metallic = metal
        mat.roughness = rough
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        link = mat.node_tree.links.new
        base = nodes["Principled BSDF"]
        base.inputs["Base Color"].default_value = mat.diffuse_color
        base.inputs["Metallic"].default_value = metal
        base.inputs["Roughness"].default_value = rough
        base.inputs["Coat Weight"].default_value = coat
        base.inputs["Coat Roughness"].default_value = .16
        if name == "Carbon":
            base.inputs["Anisotropic"].default_value = .45

        coord = nodes.new("ShaderNodeTexCoord")
        coord.location = -1290, 50
        scale = nodes.new("ShaderNodeVectorMath")
        scale.operation = "MULTIPLY"
        scale.location = -1080, 50
        scale.inputs[1].default_value = (1, 8 if name in {"Cut", "Steel", "Titanium", "Bright"} else 1, 1)
        link(coord.outputs["UV"], scale.inputs[0])
        if name == "Carbon":
            texture = nodes.new("ShaderNodeTexChecker")
            texture.inputs["Scale"].default_value = 78
        else:
            texture = nodes.new("ShaderNodeTexNoise")
            texture.inputs["Scale"].default_value = 52 if name != "Alloy" else 106
            texture.inputs["Detail"].default_value = 2
        texture.location = -850, 50
        link(scale.outputs[0], texture.inputs["Vector"])
        grain = nodes.new("ShaderNodeBump")
        grain.location = -550, 80
        grain.inputs["Strength"].default_value = bump
        grain.inputs["Distance"].default_value = .0007
        link(texture.outputs["Fac"], grain.inputs["Height"])
        link(grain.outputs[0], base.inputs["Normal"])


def bake_contact():
    """A local Cycles pass retains shadow in recesses when a part is isolated."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False
    bpy.ops.object.select_all(action="DESELECT")
    shader = bpy.data.materials.new("Ambient")
    shader.use_nodes = True
    nodes = shader.node_tree.nodes
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = .18
    ao.samples = 48
    ao.only_local = True
    emit = nodes.new("ShaderNodeEmission")
    shader.node_tree.links.new(ao.outputs["Color"], emit.inputs["Color"])
    shader.node_tree.links.new(emit.outputs[0], nodes["Material Output"].inputs["Surface"])
    subjects = {}
    for obj in scene.objects:
        if obj.type != "MESH" or obj.data in subjects:
            continue
        data = obj.data
        subjects[data] = list(data.materials)
        for k in range(len(data.materials)):
            data.materials[k] = shader
        field = data.color_attributes.new(name="Contact", type="BYTE_COLOR", domain="POINT")
        data.color_attributes.active_color = field
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj

    bpy.ops.object.bake(type="EMIT", target="VERTEX_COLORS")
    for data, materials in subjects.items():
        field = data.color_attributes.active_color
        values = np.empty((len(field.data), 4), dtype=np.float32)
        field.data.foreach_get("color", values.ravel())
        values[:, :3] = .42 + .58*values[:, :3]
        values[:, 3] = 1
        field.data.foreach_set("color", values.ravel())
        for k, material in enumerate(materials):
            data.materials[k] = material
    bpy.data.materials.remove(shader)
    bpy.ops.object.select_all(action="DESELECT")
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True


def studio(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 7
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 4
    scene.world = scene.world or bpy.data.worlds.new("Claret soundstage")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes['Background']
    sky.inputs[0].default_value = (.052, .048, .055, 1)
    sky.inputs[1].default_value = 1.15
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -.45
    scene.render.image_settings.file_format = 'PNG'

    def silk(label, pos, target, width, height, watts, color):
        data = bpy.data.lights.new(label, "AREA")
        data.shape = "RECTANGLE"
        data.size = width
        data.size_y = height
        data.energy = watts
        data.color = linear(color)
        light = bpy.data.objects.new(label, data)
        scene.collection.objects.link(light)
        light.location = pos
        light.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
        return light

    silk("Horizon", (2, -4.5, 5.5), (0, 0, .4), 5.5, 1.35, 520, "fff5ec")
    silk("Edge", (-4.4, 1.5, 3.4), (0, 0, 0), .67, 5.7, 440, "d4e6ff")
    silk("Soft roof", (-.75, 1, 6.5), (0, 1, 0), 2.8, 4.9, 590, "fffaf0")
    silk("Claret", (-2.2, 5, 1.1), (0, 0, -.1), 7, 1.8, 380, "fb344b")
    silk("Intake strip", (4.9, 2.3, 1.2), (0, 0, .7), .45, 4, 270, "ffead9")
    silk("Rail", (4.6, -.25, -.78), (0, 0, -.4), 5, .4, 165, "ffd1ac")
    silk("Fill", (-1.5, -6, .4), (0, 0, .2), 4.2, 3.6, 245, "d6d9f1")
    silk("Crimson", (1, 5, 2), (0, 6, -2), 6, 1, 170, "ff2532")

    # A seamless radius at the back keeps the horizon clear of the front pulleys.
    profile = [(-80, -2)]
    for i in range(31):
        angle = radians(i*3)
        profile.append((10+5*sin(angle), 3-5*cos(angle)))
    profile.append((15, 40))
    data = bpy.data.meshes.new("Cyclorama")
    data.from_pydata([(x,y,z) for y,z in profile for x in (-180,180)], [],
                     [(i,i+1,i+3,i+2) for i in range(0, 2*(len(profile)-1), 2)], shade_flat=False)
    data.materials.append(bpy.data.materials["Stage"])
    scene.collection.objects.link(bpy.data.objects.new("Cyclorama", data))
    camera = bpy.data.cameras.new("Softbox rail")
    camera.clip_start = .012
    camera.clip_end = 155
    camera.sensor_width = 42.67
    camera.dof.use_dof = True
    camera.dof.aperture_blades = 9
    head = bpy.data.objects.new("Softbox rail", camera)
    scene.collection.objects.link(head)
    scene.camera = head


def review(folder, width, samples, views, capture=None):
    folder = Path(folder).resolve()
    folder.mkdir(exist_ok=True, parents=True)
    scene = bpy.context.scene
    studio(scene)
    scene.cycles.samples = samples
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width * .5625)
    scene.render.resolution_percentage = 100
    head = scene.camera

    # Internal review uncovers the full crank. All other views are assembled.
    shots = [
        ("hero", (9, -10.8, 6.48), (0, .13, -.18), 54, 6, 0),
        ("profile", (9, -11.7, 2.85), (0, .13, -.16), 56, 6, 0),
        ("front", (.0, -12.2, 1.54), (0, -.1, -.14), 51, 8, 0),
        ("intake", (2.5, -4.15, 3.2), (.41, -.38, 1.85), 98, 1.5, -7),
        ("motion", (7.3, -2.85, 2.05), (.36, -.14, .1), 59, 3, -4),
        ("timing", (2.05, -5.35, .81), (.95, -2.1, .98), 85, 1.5, 4),
        ("cams", (3.45, -2.88, 1.51), (1.16, -.97, .955), 95, 1.3, -6),
        ("tdc", (1.74, -.92, -.135), (.63, -1.5, .38), 45, 1.5, 3),
        ("crank", (1.77, 1.27, -.28), (.08, .28, -.48), 39, 1.8, -3),
    ]
    for name, pos, aim, lens, fstop, roll in shots:
        if name not in views and "all" not in views:
            continue
        if name == "cams":
            for obj in bpy.data.objects:
                if obj.name.startswith(("Lid","Bridge")):
                    obj.hide_render = True
        if name in {"motion", "crank", "tdc"}:
            shells = (
                "Jacket", "Collector", "Trumpets", "Lid", "Frame", "Chest", "Head",
                "Pedestal", "Plumbing", "Bridge", "Tray", "Bell", "Throttle", "Belt",
                "Alternator", "Dynamo", "Oil", "Water", "Damper", "Harness", "Auxiliary",
                "CoolingFan", "TimingPlate", "Chamber",
            )
            for obj in bpy.data.objects:
                if obj.name.startswith(shells):
                    obj.hide_render = True
        head.location = pos
        direction = Vector(aim) - Vector(pos)
        head.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        head.rotation_euler.rotate_axis("Z", radians(roll))
        head.data.lens = lens
        head.data.dof.focus_distance = direction.length
        head.data.dof.aperture_fstop = fstop
        if capture:
            capture(name)
        else:
            scene.render.filepath = str(folder / f"v12-{name}.png")
            bpy.ops.render.render(write_still=True)
        for obj in bpy.data.objects:
            obj.hide_render = False
