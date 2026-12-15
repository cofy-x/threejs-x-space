"""The same procedural tool marks feed Cycles and Three.js.

The R channel records height, G modulates roughness. Each tile repeats except
for the centred sunburst, which covers the entire dial.
"""

import json
from pathlib import Path
from math import tau

import bpy
import numpy as np


ASSETS = Path(__file__).resolve().parents[2] / "src/pieces/tourbillon"
RECIPES = json.loads((ASSETS / "finishes.json").read_text())


def finish_tiles(directory):
    directory.mkdir(parents=True, exist_ok=True)
    rng = np.random.default_rng(28800)
    images = {}
    for key in ("Cotes", "Pearls", "Rays", "Calf", "Satin"):
        size = 768 if key in ("Rays", "Calf") else 512
        y, x = (np.indices((size, size)) + .5) / size
        grain = rng.standard_normal(x.shape)
        if key == "Cotes":
            # Each milling pass cuts through the previous one's right edge.
            phase = x * 5 % 1
            arc = (y + .033 * (phase - .5) ** 2) * size
            brush = rng.normal(size=size)[arc.astype(int) % size]
            wave = np.sin(tau * (arc * .32))
            height = .14 * np.cos(tau * phase) + .031 * brush + .03 * grain + .02 * wave
            rough = .58 + phase * .40 + .032 * brush + .021 * grain
        elif key == "Pearls":
            radius = np.zeros_like(x)
            for col in range(-1, 8):
                for row in range(-1, 10):
                    distance = np.hypot(7 * x - col, 8 * y - row - (col % 2) * .5)
                    radius = np.where(distance < .93, distance, radius)
            grooves = np.cos(tau * radius * 26 + .3 * grain)
            height = .10 * grooves + .025 * grain + .05 * radius
            rough = .68 + .22 * np.sin(tau * radius * 2) + .11 * grooves
        elif key == "Rays":
            radial = (np.arctan2(x - .5, y - .5) / tau * 2480).astype(int)
            ray = rng.normal(size=2480)[radial]
            height = .089 * ray + .021 * grain
            rough = .83 + .086 * ray + .023 * grain
        elif key == "Calf":
            # Embossed hide. The scale boundaries wander across the padded strap.
            y = y + .014 * np.sin(tau * x) + .003 * np.sin(tau * (7*x + 4*y))
            row = np.floor(y * 6).astype(int)
            x = x + rng.uniform(0, .06, size=6)[row % 6] + .0035 * np.sin(tau * (4*x - 6*y))
            radius = (np.abs(x * 4 % 1 - .5) ** 5 + np.abs(y * 6 % 1 - .5) ** 5) ** .2
            furrow = np.minimum(1, np.exp((radius - .5) / .041))
            pore = rng.normal(size=(size//4, size//4)).repeat(4, 0).repeat(4, 1)
            height = .12 - .32 * furrow + .05 * grain + .026 * pore - .14 * radius
            rough = .74 + .19 * furrow + .051 * grain + .021 * pore
        else:
            line = rng.normal(size=(size, 1))
            scratches = np.where(line < -2.18, -.12, 0)
            height = .042 * line + .03 * grain + scratches
            rough = .84 + .055 * line + .025 * grain - .3 * scratches
        pixels = np.stack((np.clip(.5 + height, 0, 1), np.clip(rough, 0, 1),
                           np.full_like(x, .5), np.ones_like(x)), axis=-1).astype("f")
        img = bpy.data.images.new(key, size, size, alpha=False)
        img.colorspace_settings.name = "Non-Color"
        img.pixels.foreach_set(pixels.ravel())
        img.update()
        img.filepath_raw = str(directory / (key.lower() + ".webp"))
        img.file_format = "WEBP"
        img.save()
        img.pack()
        img.filepath_raw = "//" + key.lower() + ".webp"
        images[key] = img
    return images


def linear(hex_color):
    color = [int(hex_color[i:i+2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in color) + (1,)


def develop(directory):
    images = finish_tiles(directory)
    for key, parameters in RECIPES.items():
        mat = bpy.data.materials.new(key)
        mat.diffuse_color = linear(parameters["color"])
        mat.metallic = parameters["metalness"]
        mat.roughness = parameters["roughness"]
        mat.use_nodes = True
        tree = mat.node_tree
        bsdf = tree.nodes.get("Principled BSDF")
        bsdf.inputs["Base Color"].default_value = mat.diffuse_color
        bsdf.inputs["Metallic"].default_value = mat.metallic
        bsdf.inputs["Roughness"].default_value = mat.roughness
        bsdf.inputs["Coat Weight"].default_value = parameters.get("clearcoat", 0)
        bsdf.inputs["Coat Roughness"].default_value = parameters.get("clearcoatRoughness", .1)
        if key in ("Corundum", "Cabochon"):
            bsdf.inputs["Transmission Weight"].default_value = 1
            bsdf.inputs["IOR"].default_value = 1.76
        if key == "Corundum":
            # Simulate the warm return from the setting beneath the stone.
            bsdf.inputs["Transmission Weight"].default_value = .73
            bsdf.inputs["Emission Color"].default_value = (.14, .0002, .006, 1)
            bsdf.inputs["Emission Strength"].default_value = .49
        if key == "Crystal":
            # Thin anti-reflective coating. Keep a slight specular image of the softboxes.
            clear = tree.nodes.new("ShaderNodeBsdfTransparent")
            blend = tree.nodes.new("ShaderNodeMixShader")
            blend.inputs[0].default_value = .026
            bsdf.inputs["Base Color"].default_value = (.004, .009, .022, 1)
            bsdf.inputs["IOR"].default_value = 1.76
            clear.location = (-164, 444)
            blend.location = (194, 323)
            tree.nodes.get("Material Output").location = (423, 321)
            tree.links.new(clear.outputs[0], blend.inputs[1])
            tree.links.new(bsdf.outputs[0], blend.inputs[2])
            tree.links.new(blend.outputs[0], tree.nodes.get("Material Output").inputs[0])
        if "map" not in parameters:
            continue

        def node(kind, location):
            temp = tree.nodes.new("ShaderNode" + kind)
            temp.location = location
            return temp

        texture = node("TexImage", (-870, 80))
        texture.image = images[parameters["map"]]
        if parameters["map"] == "Rays":
            uv = node("TexCoord", (-1410, 80))
            mapping = node("Mapping", (-1140, 80))
            mapping.inputs["Scale"].default_value = (.25, .25, 1)
            mapping.inputs["Location"].default_value = (.375, .375, 0)
            tree.links.new(uv.outputs["UV"], mapping.inputs["Vector"])
            tree.links.new(mapping.outputs[0], texture.inputs["Vector"])
        channels = node("SeparateColor", (-560, 90))
        tree.links.new(texture.outputs[0], channels.inputs[0])
        bump = node("Bump", (-340, -135))
        bump.inputs["Distance"].default_value = parameters["height"]
        tree.links.new(channels.outputs[0], bump.inputs["Height"])
        tree.links.new(bump.outputs[0], bsdf.inputs["Normal"])
        roughness = node("Math", (-340, 100))
        roughness.operation = "MULTIPLY"
        roughness.inputs[1].default_value = parameters["roughness"]
        tree.links.new(channels.outputs[1], roughness.inputs[0])
        tree.links.new(roughness.outputs[0], bsdf.inputs["Roughness"])
