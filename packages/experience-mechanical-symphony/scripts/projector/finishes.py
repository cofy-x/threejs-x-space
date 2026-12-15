"""Patinated metal, lacquer, optical components and a Cycles contact bake."""

import bpy
import numpy as np

# sRGB, metallic, roughness, clear coat, surface relief
SURFACES = {
    "Iron":     ("242724", .65, .47, .13, .4),
    "Ink":      ("121414", .5, .34, .26, .1),
    "Steel":    ("717677", .94, .26, .02, .13),
    "Bright":   ("c9c9c6", .98, .155, .04, .072),
    "Cut":      ("989c99", .91, .32, .03, .11),
    "Nickel":   ("aca995", .92, .33, .12, .13),
    "Blue":     ("273849", .92, .24, .07, .15),
    "Antique":  ("ca9350", .91, .284, .03, .21),
    "Gold":     ("ecc077", .96, .21, .05, .074),
    "Copper":   ("ac5a32", .91, .29, .03, .14),
    "Enamel":   ("234441", .45, .36, .37, .44),
    "Deep":     ("142a28", .54, .39, .22, .31),
    "Pinstripe":("92714b", .82, .34, .18, .07),
    "Bakelite": ("351d13", .16, .31, .52, .09),
    "Leather":  ("502819", .09, .53, .03, .28),
    "Viton":    ("161512", .06, .56, .04, .22),
    "Ivory":    ("efd9a9", .1, .34, .2, .07),
    "Ruby":     ("9f2015", .25, .28, .72, .02),
    "Print":    ("493022", .3, .25, .44, .05),
    "Pack":     ("311f15", .31, .36, .22, .08),
    "Glass":    ("cad9e4", .01, .064, 1, 0),
    "Lens":     ("234668", .12, .08, 1, 0),
    "Lamp":     ("ffdda2", .12, .22, .2, .03),
    "Pilot":    ("f08a2e", .08, .21, .5, .04),
    "Arc":      ("fff1c4", .13, .08, .92, 0),
    "Tin":      ("727871", .86, .47, .06, .22),
    "Paper":    ("ae8b5a", .08, .76, .01, .27),
    "Wood":     ("513123", .13, .43, .29, .23),
    "Paint":    ("20352d", .08, .76, .02, .45),
    "Border":   ("371815", .04, .93, .02, .36),
    "Screen":   ("1b1713", .03, .94, .1, .06),
    "Sconce":   ("ffd28b", .08, .23, .4, .02),
}


def linear(value):
    rgb = [int(value[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in rgb)


def finishes():
    for name,(color,metal,rough,coat,relief) in SURFACES.items():
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.diffuse_color = (*linear(color),1)
        mat.metallic = metal
        mat.roughness = rough
        nodes = mat.node_tree.nodes
        link = mat.node_tree.links.new
        base = nodes["Principled BSDF"]
        base.inputs["Base Color"].default_value = mat.diffuse_color
        base.inputs["Metallic"].default_value = metal
        base.inputs["Roughness"].default_value = rough
        base.inputs["Coat Weight"].default_value = coat
        base.inputs["Coat Roughness"].default_value = .2
        if name in {"Lamp","Pilot","Arc","Sconce"}:
            base.inputs["Emission Color"].default_value = mat.diffuse_color
            base.inputs["Emission Strength"].default_value = {"Arc":22, "Lamp":5.5, "Pilot":3.1, "Sconce":9}[name]
        if name in {"Glass","Lens"}:
            base.inputs["Transmission Weight"].default_value = .94 if name=="Glass" else .48
            base.inputs["IOR"].default_value = 1.5
            if name=="Glass":
                clear = nodes.new("ShaderNodeBsdfTransparent")
                clear.location = 320,300
                mix = nodes.new("ShaderNodeMixShader")
                mix.location = 550,230
                mix.inputs[0].default_value = .78
                link(base.outputs[0],mix.inputs[1])
                link(clear.outputs[0],mix.inputs[2])
                link(mix.outputs[0],nodes["Material Output"].inputs["Surface"])
            continue
        if name=="Pack":
            uv = nodes.new("ShaderNodeTexCoord")
            uv.location = -1230,0
            rate = nodes.new("ShaderNodeTexWave")
            rate.wave_type = "RINGS"
            rate.rings_direction = "Z"
            rate.inputs["Scale"].default_value = 92
            rate.inputs["Distortion"].default_value = .38
            rate.location = -1010,0
            link(uv.outputs["UV"],rate.inputs["Vector"])
            tint = nodes.new("ShaderNodeValToRGB")
            tint.location = -730,0
            tint.color_ramp.elements[0].color = (*linear("241a15"),1)
            tint.color_ramp.elements[1].color = (*linear("583423"),1)
            link(rate.outputs["Fac"],tint.inputs["Fac"])
            link(tint.outputs[0],base.inputs["Base Color"])
            continue
        coord = nodes.new("ShaderNodeTexCoord")
        coord.location = -1530,40
        ratio = nodes.new("ShaderNodeVectorMath")
        ratio.operation = "MULTIPLY"
        ratio.inputs[1].default_value = (1,12,1) if name in {"Bright","Steel","Wood"} else (1,1,1)
        ratio.location = -1320,40
        link(coord.outputs["UV"],ratio.inputs[0])
        for k,freq in enumerate([2.4,88]):
            texture = nodes.new("ShaderNodeTexNoise")
            texture.location = -1030, 180-k*410
            texture.inputs["Scale"].default_value = freq
            texture.inputs["Detail"].default_value = 4 if k==0 else 2
            link(ratio.outputs[0],texture.inputs["Vector"])
            if k==0:
                ramp = nodes.new("ShaderNodeValToRGB")
                ramp.location = -710,230
                dark = {"Enamel":.34, "Iron":.32, "Antique":.48, "Wood":.17, "Paint":.38}.get(name,.6)
                for i,point in enumerate(ramp.color_ramp.elements):
                    point.position = .3 if i==0 else .67
                    point.color = (*(v*(dark if i==0 else 1.27) for v in linear(color)),1)
                link(texture.outputs["Fac"],ramp.inputs[0])
                link(ramp.outputs["Color"],base.inputs["Base Color"])
            else:
                bump = nodes.new("ShaderNodeBump")
                bump.location = -650,-210
                bump.inputs["Strength"].default_value = relief
                bump.inputs["Distance"].default_value = .0016
                link(texture.outputs["Fac"],bump.inputs["Height"])
                link(bump.outputs[0],base.inputs["Normal"])


def bake(wanted):
    """Bake only self-occlusion. Shadows between moving assemblies stay dynamic."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    scene.cycles.use_denoising = False
    bpy.ops.object.select_all(action="DESELECT")
    shader = bpy.data.materials.new("Temporary contact pass")
    shader.use_nodes = True
    nodes = shader.node_tree.nodes
    ao = nodes.new("ShaderNodeAmbientOcclusion")
    ao.inputs["Distance"].default_value = .144
    ao.samples = 48
    ao.only_local = True
    emit = nodes.new("ShaderNodeEmission")
    shader.node_tree.links.new(ao.outputs["Color"], emit.inputs["Color"])
    shader.node_tree.links.new(emit.outputs[0], nodes["Material Output"].inputs["Surface"])
    slots = {}
    for obj in wanted:
        if obj.type != "MESH" or obj.data in slots:
            continue
        data = obj.data
        verified = list(data.materials)
        slots[data] = verified
        for k in range(len(verified)):
            data.materials[k] = shader
        field = data.color_attributes.new(name="Contact", type="BYTE_COLOR", domain="POINT")
        data.color_attributes.active_color = field
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="EMIT", target="VERTEX_COLORS")
    for data, surfaces in slots.items():
        field = data.color_attributes.active_color
        values = np.empty((len(field.data),4), dtype=np.float32)
        field.data.foreach_get("color",values.ravel())
        values[:,:3] = .27+.73*values[:,:3]
        values[:,3] = 1
        field.data.foreach_set("color",values.ravel())
        for i,material in enumerate(surfaces):
            data.materials[i] = material
    bpy.data.materials.remove(shader)
    bpy.ops.object.select_all(action="DESELECT")
    scene.cycles.samples = 64
    scene.cycles.use_denoising = True
