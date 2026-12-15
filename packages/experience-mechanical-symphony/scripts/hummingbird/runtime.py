"""Group related polished metals, preserving the tint and roughness of each face."""

import bpy
import numpy as np


def metalwork(merged):
    # The master finish has a white reflector. Its vertex RGB stores the base
    # color multiplied by local occlusion. Alpha stores twice the roughness.
    family = {"Gold", "Champagne", "Brass", "Bronze", "Rose", "Mirror", "Blue", "Carbon"}
    metal = bpy.data.materials.new("Metalwork")
    metal.diffuse_color = (1, 1, 1, 1)
    metal.metallic = .962
    metal.roughness = .5
    for item in merged:
        mesh = item.data
        indices = {slot for slot, mat in enumerate(mesh.materials) if mat.name in family}
        if not indices:
            continue
        mapping = np.ones((len(mesh.materials), 4), dtype="f")
        for slot in indices:
            mat = mesh.materials[slot]
            mapping[slot] = (*mat.diffuse_color[:3], mat.roughness*2)
        polys = np.empty(len(mesh.polygons), dtype="i")
        loops = np.empty(len(mesh.polygons), dtype="i")
        mesh.polygons.foreach_get("material_index", polys)
        mesh.polygons.foreach_get("loop_total", loops)
        tint = np.repeat(mapping[polys], loops, axis=0)
        contact = mesh.color_attributes.get("Contact")
        if contact:
            values = np.empty((len(contact.data), 4), dtype="f")
            contact.data.foreach_get("color", values.ravel())
            vertices = np.empty(len(mesh.loops), dtype="i")
            mesh.loops.foreach_get("vertex_index", vertices)
            tint[:, :3] *= values[vertices, :3]
            mesh.color_attributes.remove(contact)
        color = mesh.color_attributes.new(name="Finish", type="BYTE_COLOR", domain="CORNER")
        color.data.foreach_set("color", tint.ravel())
        mesh.color_attributes.active_color = color
        mesh.color_attributes.render_color_index = mesh.color_attributes.active_color_index
        assert mesh.color_attributes.render_color_index >= 0, mesh.name
        remap = [min(indices) if j in indices else j for j in range(len(mapping))]
        mesh.polygons.foreach_set("material_index", np.array(remap, dtype="i")[polys])
        mesh.materials[min(indices)] = metal
        mesh.update()
