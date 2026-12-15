"""Project the relief of a full-size feather die onto a reusable tangent map."""

from math import tau

import bpy
import numpy as np


def relief(u, v):
    """Follow the same raked lines as the quill's enamel, from root to tip."""
    return u - .21*np.abs(v)*(1-.42*u) + .036*v*v


def die():
    # This dense temporary surface has 1,048,576 triangles. A longer gradient
    # along the shaft and the asymmetric section catch a narrow strip of light.
    height, width = 513, 1025
    v, u = np.indices((height, width), dtype="f")
    u /= width-1
    v = v*2/(height-1)-1
    fold = 73*tau*relief(u, v)
    ridge = np.sin(fold) + .266*np.sin(2*fold+.514)
    arch = .00018*np.exp(-v*v*115)
    z = .00022 + arch + .00016*ridge + .000016*np.sin(19*tau*u + .51*v)
    points = np.stack([u, .09*v, z], axis=-1).reshape((-1,3))
    nodes = np.arange(u.size, dtype="i").reshape(u.shape)
    faces = np.stack([nodes[:-1,:-1], nodes[:-1,1:], nodes[1:,1:], nodes[1:,:-1]], axis=-1)
    brass = bpy.data.meshes.new("Engraved die")
    brass.from_pydata(points.tolist(), [], faces.reshape((-1,4)).tolist(), shade_flat=False)
    brass.update()
    return brass


def bake(directory):
    scene = bpy.context.scene
    original = scene.render.engine
    scene.render.engine = "CYCLES"
    stamp = die()
    target = bpy.data.meshes.new("Blank foil")
    target.from_pydata([(0, -.09, 0), (1, -.09, 0), (1, .09, 0), (0, .09, 0)], [], [(0, 1, 2, 3)])
    uv = target.uv_layers.new(name="Spread")
    uv.data.foreach_set("uv", [0, 0, 1, 0, 1, 1, 0, 1])
    target.update()
    foil = bpy.data.materials.new("Foil receiver")
    plate = bpy.data.images.new("barbs", 768, 512, alpha=False)
    plate.colorspace_settings.name = "Non-Color"
    node = foil.node_tree.nodes.new("ShaderNodeTexImage")
    node.image = plate
    foil.node_tree.nodes.active = node
    target.materials.append(foil)

    items = []
    for mesh in (stamp, target):
        obj = bpy.data.objects.new(mesh.name, mesh)
        items.append(obj)
        scene.collection.objects.link(obj)
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="NORMAL", target="IMAGE_TEXTURES", normal_space="TANGENT",
                        use_selected_to_active=True, cage_extrusion=.0012, max_ray_distance=.002,
                        use_clear=True, margin=2)
    plate.filepath_raw = str(directory / "barbs.webp")
    plate.file_format = "WEBP"
    plate.save()
    plate.pack()
    plate.filepath_raw = "//barbs.webp"

    for obj in items:
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in (stamp, target):
        bpy.data.meshes.remove(mesh)
    bpy.data.materials.remove(foil)
    scene.render.engine = original
    return plate
