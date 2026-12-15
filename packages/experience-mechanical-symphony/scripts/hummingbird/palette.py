"""Original tool marks and optical coatings for the cabinet and its miniature."""

from math import tau

import bpy
import numpy as np

from jeweller import FINISHES
from feather_die import bake, relief


def plates(directory):
    rng = np.random.default_rng(16064)
    out = {}
    for key, size in (("satin", 512), ("quill", 768), ("petal", 512), ("wood", 1024)):
        y, u = (np.indices((size, size))+.5)/size
        v = 2*y-1
        grain = rng.standard_normal(u.shape)
        if key == "wood":
            def noise(n):
                z = np.zeros_like(u)
                for scale in range(1, n+1):
                    a, b = rng.integers(-scale, scale+1, 2)
                    z += np.sin(tau*(a*u+b*y+rng.random())) / (scale**.9)
                return z
            field = y + .088*noise(20)
            rings = .53*np.cos(28*tau*field) + .293*np.sin(61*tau*field + noise(9)*1.8)
            pores = np.sin(285*tau*field)*.32
            burl = noise(25)
            height = .046*rings+.042*pores+.018*grain
            rough = .72+.074*burl+.079*rings+.042*grain
            color = .51+.126*burl+.096*rings+.038*pores+.019*grain
        elif key == "quill":
            feather = relief(u, v)
            ribs = np.sin(73*tau*feather+.13*grain)
            field = np.sin(19*tau*feather+.93) + .31*np.sin(32*tau*u)
            height = .141*ribs+.035*field+.018*grain
            rough = .828+.068*field+.089*ribs+.03*grain
            color = .44+.093*ribs+.042*field+.09*np.cos(tau*u*.8)
        elif key == "petal":
            field = v*(1-.085*np.sin(tau*u)) + .037*np.sin(tau*u*2)
            ribs = np.sin(7*tau*field) + .28*np.cos(tau*25*field + .35*grain)
            height = .168*ribs+.026*grain
            rough = .806+.128*ribs+.032*grain
            color = .19+.458*np.sqrt(u)+.08*ribs+.03*grain
        else:
            lines = np.sin(tau*(203*y+u)) + rng.normal(0, .5, (size, 1))
            scratches = np.minimum(0, .93 - np.cos(tau*(36*y+2*u)))
            height = .095*lines+.042*grain+1.76*scratches
            rough = .788+.099*lines+.051*grain
            color = .5+.036*lines+.037*grain
        pixels = np.stack([.5+height, rough, color, np.ones_like(u)], axis=2)
        data = bpy.data.images.new(key, size, size, alpha=False)
        data.colorspace_settings.name = "Non-Color"
        data.pixels.foreach_set(np.clip(pixels, 0, 1).astype("f").ravel())
        data.update()
        data.filepath_raw = str(directory / (key + ".webp"))
        data.file_format = "WEBP"
        data.save()
        data.pack()
        data.filepath_raw = "//" + key + ".webp"
        out[key] = data
    return out


def linear(value):
    return tuple(pow((int(value[i:i+2], 16)/255 + .055) / 1.055, 2.4) for i in (1,3,5)) + (1,)


def develop(directory):
    maps = plates(directory)
    normal_map = bake(directory)
    for name, spec in FINISHES.items():
        if name == "Metalwork":
            continue
        material = bpy.data.materials.new(name)
        material.diffuse_color = linear(spec["color"])
        material.metallic = spec["metalness"]
        material.roughness = spec["roughness"]
        tree = material.node_tree

        def add(kind, x, y):
            node = tree.nodes.new("ShaderNode"+kind)
            node.location = (x, y)
            return node

        connect = tree.links.new
        p = tree.nodes.get("Principled BSDF")
        p.inputs["Base Color"].default_value = material.diffuse_color
        p.inputs["Metallic"].default_value = material.metallic
        p.inputs["Roughness"].default_value = material.roughness
        p.inputs["Coat Weight"].default_value = spec.get("clearcoat", 0)
        p.inputs["Coat Roughness"].default_value = .124
        if name == "Crystal":
            clear = add("BsdfTransparent", -102, 351)
            blend = add("MixShader", 206, 320)
            blend.inputs[0].default_value = .027
            p.inputs["Base Color"].default_value = (.009, .024, .025, 1)
            connect(clear.outputs[0], blend.inputs[1])
            connect(p.outputs[0], blend.inputs[2])
            tree.nodes.get("Material Output").location = (478, 211)
            connect(blend.outputs[0], tree.nodes.get("Material Output").inputs[0])
        if spec["base"] == "ruby":
            p.inputs["Transmission Weight"].default_value = .63
            p.inputs["IOR"].default_value = 1.76
            p.inputs["Emission Color"].default_value = material.diffuse_color
            p.inputs["Emission Strength"].default_value = .14
        key = spec.get("map")
        if not key:
            continue
        sampler = add("TexImage", -1095, 150)
        sampler.image = maps[key]
        rgb = add("SeparateColor", -785, 140)
        connect(sampler.outputs[0], rgb.inputs[0])
        bump = add("Bump", -309, -316)
        bump.inputs["Strength"].default_value = .57
        bump.inputs["Distance"].default_value = spec["height"]
        connect(rgb.outputs[0], bump.inputs["Height"])
        connect(bump.outputs[0], p.inputs["Normal"])
        gain = add("Math", -429, -94)
        gain.operation = "MULTIPLY"
        gain.inputs[1].default_value = spec["roughness"]
        connect(rgb.outputs[1], gain.inputs[0])
        connect(gain.outputs[0], p.inputs["Roughness"])
        if key == "quill":
            stamp = add("TexImage", -1144, -498)
            stamp.image = normal_map
            grooves = add("NormalMap", -735, -559)
            grooves.inputs["Strength"].default_value = .638
            connect(stamp.outputs[0], grooves.inputs[1])
            connect(grooves.outputs[0], bump.inputs["Normal"])
            p.inputs["Thin Film Thickness"].default_value = 355
            p.inputs["Thin Film IOR"].default_value = 1.45
            p.inputs["Anisotropic"].default_value = .449
            ratio = add("LayerWeight", -985, 663)
            blend = add("MixRGB", -636, 674)
            blend.inputs[1].default_value = material.diffuse_color
            shift = {"Jade": "#0095a9", "Peacock": "#234ad5", "Kingfisher": "#7840c9", "Violet": "#192e97"}
            blend.inputs[2].default_value = linear(shift[name])
            connect(ratio.outputs["Facing"], blend.inputs[0])
        if key in ("quill", "petal", "wood"):
            power = add("Math", -478, 243)
            power.operation = "MULTIPLY"
            power.inputs[1].default_value = 1.86
            connect(rgb.outputs[2], power.inputs[0])
            tint = add("MixRGB", -255, 306)
            tint.blend_type = "MULTIPLY"
            tint.inputs[0].default_value = .92 if key == "wood" else .71
            if key == "quill":
                connect(blend.outputs[0], tint.inputs[1])
            else:
                tint.inputs[1].default_value = material.diffuse_color
            connect(power.outputs[0], tint.inputs[2])
            connect(tint.outputs[0], p.inputs["Base Color"])
