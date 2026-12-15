"""Reversible-source export operations shared by the two clockwork studies."""

from pathlib import Path

import bpy
import numpy as np


def batch(exclude, reset_angles):
    # This destructive consolidation runs after saving and never writes back.
    # Resolve all omissions before deleting a parent can unparent its meshes.
    removed = {obj for obj in bpy.context.scene.objects
               if obj.name in exclude or (obj.parent and obj.parent.name in exclude)}
    for obj in list(bpy.context.scene.objects):
        if obj in removed:
            bpy.data.objects.remove(obj, do_unlink=True)
        elif obj.type == "EMPTY":
            obj.animation_data_clear()
            if reset_angles:
                obj.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    for obj in list(bpy.context.scene.objects):
        if obj.type == "MESH" and obj.modifiers:
            evaluated = obj.evaluated_get(graph)
            baked = bpy.data.meshes.new_from_object(evaluated, preserve_all_data_layers=True, depsgraph=graph)
            obj.modifiers.clear()
            obj.data = baked
    for obj in list(bpy.context.scene.objects):
        if obj.get("tool"):
            bpy.data.objects.remove(obj, do_unlink=True)
    merged = []
    for pivot in [obj for obj in bpy.context.scene.objects if obj.type == "EMPTY"]:
        children = sorted((obj for obj in pivot.children if obj.type == "MESH"), key=lambda o:o.name)
        if not children:
            continue
        bpy.ops.object.select_all(action="DESELECT")
        for child in children:
            child.select_set(True)
        merged_obj = children[0]
        bpy.context.view_layer.objects.active = merged_obj
        if len(children) > 1:
            bpy.ops.object.join()
        merged_obj.name = pivot.name + "Parts"
        merged_obj.data.name = pivot.name + "Parts"
        merged.append(merged_obj)
    return merged


def bake(merged, fixed_parts, glass):
    # Cycles casts short occlusion rays at the original high-detail vertices.
    # Rotating parts only occlude themselves so their shadows do not travel.
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 1
    scene.cycles.seed = 843
    scene.cycles.max_bounces = 1
    def occlusion(local):
        mat = bpy.data.materials.new("Occlusion")
        mat.use_nodes = True
        nt = mat.node_tree
        nt.nodes.clear()
        node = nt.nodes.new
        ao = node("ShaderNodeAmbientOcclusion")
        ao.samples = 24
        ao.only_local = local
        ao.inputs["Distance"].default_value = .066 if local else .225
        emit = node("ShaderNodeEmission")
        nt.links.new(ao.outputs["AO"], emit.inputs["Color"])
        nt.links.new(emit.outputs[0], node("ShaderNodeOutputMaterial").inputs[0])
        return mat
    stationary = occlusion(False)
    moving = occlusion(True)
    original = {}
    bpy.ops.object.select_all(action="DESELECT")
    for obj in merged:
        if obj.parent.name in glass:
            obj.hide_render = True
            continue
        attr = obj.data.color_attributes.new(name="Contact", type="BYTE_COLOR", domain="POINT")
        obj.data.color_attributes.active_color = attr
        original[obj] = list(obj.data.materials)
        mat = stationary if obj.parent.name in fixed_parts else moving
        for i in range(len(original[obj])):
            obj.data.materials[i] = mat
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
    bpy.ops.object.bake(type="EMIT", target="VERTEX_COLORS")
    for obj in merged:
        obj.hide_render = False
        if obj not in original:
            continue
        attr = obj.data.color_attributes["Contact"]
        colors = np.empty((len(attr.data),4), dtype="f")
        attr.data.foreach_get("color", colors.ravel())
        colors[:, :3] = .39 + .61 * np.round(colors[:, :3] * 15) / 15
        colors[:, 3] = 1
        attr.data.foreach_set("color", colors.ravel())
        print(obj.parent.name, "Contact", round(float(colors[:,0].mean()), 3))
        for i, mat in enumerate(original[obj]):
            obj.data.materials[i] = mat


def export(args, *, credit, exclude, fixed_parts, glass, reset_angles=False, prepare=None):
    args.runtime.mkdir(parents=True, exist_ok=True)
    if args.from_scene:
        for img in bpy.data.images:
            if img.packed_file and img.filepath_raw.endswith(".webp"):
                target = args.runtime / Path(img.filepath_raw).name
                target.write_bytes(img.packed_file.data)
    merged = batch(exclude, reset_angles)
    if not args.quick:
        bake(merged, fixed_parts, glass)
    if prepare:
        prepare(merged)
    # Blender keeps the artist's physical shaders. The runtime binds matching
    # material names to measured properties and the local microstructure maps.
    for mat in bpy.data.materials:
        if mat.use_nodes:
            mat.node_tree.nodes.clear()
            nt = mat.node_tree
            bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
            bsdf.inputs["Base Color"].default_value = mat.diffuse_color
            bsdf.inputs["Metallic"].default_value = mat.metallic
            bsdf.inputs["Roughness"].default_value = mat.roughness
            nt.links.new(bsdf.outputs[0], nt.nodes.new("ShaderNodeOutputMaterial").inputs[0])
    bpy.ops.export_scene.gltf(
        filepath=str((args.runtime / "transfer.glb").resolve()),
        export_format="GLB", export_yup=False, export_animations=False,
        export_normals=True, export_texcoords=True, export_vertex_color="ACTIVE",
        export_materials="EXPORT", export_copyright=credit,
        export_meshopt_compression_enable=False,
        export_lights=False, export_cameras=False,
    )
