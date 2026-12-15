"""Build an isolated WEAVE source, Cycles targets and an optimized browser GLB."""
import argparse
import json
from pathlib import Path
import sys
import bpy
import numpy as np

HERE=Path(__file__).resolve().parent
sys.dont_write_bytecode=True
sys.path[:0]=[str(HERE),str(HERE.parent/"turbofan")]

from joinery import ENDS, PICKS, origin
from frame import build_frame
from weaving import build_weaving
from jacquard import build_head
from silkhouse import build_house
from materials import WOOD,create_materials,grain_direction
from fabric import animate,sampling
from light import LENSES,bake,light_rig
from compact import compress_lighting


def source(maps):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.name="V  •  Weave"
    scene.render.engine="CYCLES"
    scene.cycles.samples=64
    scene.cycles.use_denoising=True
    scene.render.resolution_x,scene.render.resolution_y=1920,1080
    scene.render.resolution_percentage=100
    scene.view_settings.view_transform="AgX"
    scene.view_settings.look="AgX - Medium High Contrast"
    create_materials(maps)
    table=sampling()
    paper=(maps/"point-paper.bin").read_bytes()
    bpy.data.texts.new("Point paper").write(paper.hex())
    plate=np.frombuffer(paper,dtype="B").reshape((-1,PICKS,ENDS))[0]
    root=origin(None,"Jacquard")
    build_frame(root)
    build_weaving(root)
    build_head(root,table["tie"])
    build_house(origin(None,"SilkHouse"))
    for mesh in bpy.data.meshes:
        grain_direction(mesh)
    light_rig(scene)
    animate(scene,origin(None,"OfflineSilk"),table,plate)
    return scene


def export(scene,output,draft):
    scene.frame_set(12)
    target=output/"src/assets/loom/jacquard.glb"
    target.parent.mkdir(exist_ok=True,parents=True)
    for name in ("grain.webp","silk.webp"):
        (target.parent/name).write_bytes(bpy.data.images[name].packed_file.data)
    (target.parent/"point-paper.bin").write_bytes(bytes.fromhex(bpy.data.texts["Point paper"].as_string()))
    # Woven strips, laced cards and flying ends are reconstructed parametrically.
    offline=bpy.data.objects["OfflineSilk"]
    for node in list(offline.children_recursive)+[offline]:
        bpy.data.objects.remove(node,do_unlink=True)
    bpy.context.view_layer.update()
    bake(scene,target.parent,draft)
    for material in bpy.data.materials:
        shader=material.node_tree.nodes.get("Principled BSDF")
        if shader:
            for socket in ("Normal","Base Color","Roughness"):
                for link in list(shader.inputs[socket].links):
                    material.node_tree.links.remove(link)
    for mesh in bpy.data.meshes:
        if not any(m and m.name in WOOD for m in mesh.materials):
            while mesh.uv_layers:
                mesh.uv_layers.remove(mesh.uv_layers[0])
    from io_scene_gltf2.io.exp import meshopt
    meshopt.EXP_FILTER_BITS=17
    meshopt.QUAT_FILTER_BITS=15
    result=bpy.ops.export_scene.gltf(
        filepath=str(target),export_format="GLB",export_materials="EXPORT",
        export_yup=True,export_image_format="NONE",export_animations=False,export_cameras=False,export_lights=False,
        export_vertex_color="NAME",export_vertex_color_name="Light",export_all_vertex_colors=False,
        export_texcoords=True,export_normals=True,export_gpu_instances=True,export_current_frame=True,
        export_meshopt_compression_enable=True,export_meshopt_extension="EXT_meshopt_compression",
    )
    assert result=={"FINISHED"}
    compress_lighting(target,meshopt.MeshoptEncoder)
    raw=target.read_bytes()
    doc=json.loads(raw[20:20+int.from_bytes(raw[12:16],"little")])
    calls=triangles=0
    for node in doc["nodes"]:
        if "mesh" not in node:
            continue
        ext=node.get("extensions",{}).get("EXT_mesh_gpu_instancing")
        count=doc["accessors"][ext["attributes"]["TRANSLATION"]]["count"] if ext else 1
        for primitive in doc["meshes"][node["mesh"]]["primitives"]:
            calls+=1
            triangles+=doc["accessors"][primitive["indices"]]["count"]//3*count
    print(f"{len(doc['nodes'])} nodes, {triangles} triangles, {calls} draws, {len(raw)} bytes, {doc['extensionsUsed']}")


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",required=True,type=Path)
    parser.add_argument("--source",type=Path)
    parser.add_argument("--maps",type=Path,default=HERE.parents[1]/"src/assets/loom")
    parser.add_argument("--draft",action="store_true")
    parser.add_argument("--render",nargs="+",choices=list(LENSES))
    parser.add_argument("--samples",type=int,default=48)
    parser.add_argument("--size",type=int,default=1600)
    parser.add_argument("--no-export",action="store_true")
    args=parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    output=args.out.resolve()
    output.mkdir(exist_ok=True,parents=True)
    if args.source:
        bpy.ops.wm.open_mainfile(filepath=str(args.source.resolve()))
        scene=bpy.context.scene
    else:
        scene=source(args.maps.resolve())
        path=output/"docs/blender/loom.blend"
        path.parent.mkdir(exist_ok=True,parents=True)
        bpy.context.preferences.filepaths.save_version=0
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    if args.render:
        scene.render.resolution_x=args.size
        scene.render.resolution_y=round(args.size*9/16)
        scene.cycles.samples=args.samples
        for shot in args.render:
            scene.camera=bpy.data.objects[shot]
            scene.render.filepath=str(output/f"loom-{shot}.png")
            bpy.ops.render.render(write_still=True)
    if not args.no_export:
        export(scene,output,args.draft)


if __name__=="__main__":
    main()
