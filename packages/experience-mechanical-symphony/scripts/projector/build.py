"""Reproduce the editable projection head and its runtime geometry."""

import argparse
import json
from math import acos, log2, tau
from pathlib import Path
import subprocess
import sys
import tempfile

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

sys.dont_write_bytecode = True
sys.path[:0] = [str(p) for p in Path(__file__).resolve().parents[:2]]
from finishes import bake, finishes
from booth import booth
from motion import transmission
from frame import structure
from optics import optics
from spec import D, M, PITCH, attach
from turning import drive


def film(head, files):
    def points(step):
        xyz = np.fromfile(f"{files}.{step}",dtype=np.float32).reshape(-1,3)
        return np.column_stack([xyz[:,0],-xyz[:,2],xyz[:,1]])

    uvs = np.fromfile(f"{files}.uv",dtype=np.float32).reshape(-1,2)
    uvs[:,0] = uvs[:,0]/35+.5
    pairs = np.fromfile(f"{files}.faces",dtype=np.uint16).reshape(-1,6)
    quads = pairs[:,[0,1,2,4]]
    data = bpy.data.meshes.new("35 mm positive print")
    data.from_pydata(points(0).tolist(),[],quads.tolist())
    data.materials.append(bpy.data.materials["Print"])
    layer = data.uv_layers.new(name="Frame")
    layer.uv.foreach_set("vector",uvs[quads].ravel())
    data.update()
    strip = bpy.data.objects.new("Stock",data)
    bpy.context.scene.collection.objects.link(strip)
    strip.parent = head
    strip.shape_key_add(name="Registered")
    for i in range(1,17):
        key = strip.shape_key_add(name="Advance %02d"%i, from_mix=False)
        key.data.foreach_set("co",points(i).ravel())
        curve = key.driver_add("value")
        curve.driver.expression = f"max(0,1-max(((frame-1)%16)-{i},{i}-((frame-1)%16)))"
    return strip


def animate():
    # Sixteen Blender frames per intermittent advance. The Geneva pin engages
    # during the first four. Use a single angle for the two shutter wings.
    u = "((frame-1)/16)"
    angle = f"(2*pi*({u}-.125))"
    ix = f"(.5+2/pi*atan2(sin({angle}),sqrt(2)-cos({angle})) if {u}%1<.25 else 1)"
    count = f"(floor({u})+{ix})"
    continuous = f"({u}*{4*D.pitch})"
    step = f"({count}*{4*D.pitch})"
    for name, law in {
        "Handwheel": angle, "Driver": angle, "Shutter": angle,
        "Cross": f"-pi/2*{count}",
        "Diverter": f"{step}/{D.diverterRadius}",
        "Swivel": f"-{continuous}/{D.swivel.radius}",
        "Guide": f"-{continuous}/{D.guide.radius}",
        "Clutch": f"-{continuous}/{3*PITCH}",
        "GateShoe": f"{step}/5.6",
        "FeedShoe": f"{continuous}/5.6",
        "ExitShoe": f"{continuous}/5.6",
    }.items():
        part = bpy.data.objects[name]
        drive(part,"rotation_euler",0 if name=="Shutter" else 1,law if name=="Shutter" else f"-({law})")
    for name in ["Intermittent","Feed","Holdback"]:
        part = bpy.data.objects[name]
        movement = count if name=="Intermittent" else u
        drive(part,"rotation_euler",1,f"{part.rotation_euler.y}+pi/2*{movement}")
    for name, radius, sign in [("Supply",D.feed.radius,-1), ("Takeup",D.takeup.radius,1)]:
        law = f"sqrt({radius}**2+({sign})*{D.thickness}/pi*{continuous})"
        winding = bpy.data.objects[name+"Roll"]
        track = winding.data.shape_keys.key_blocks["Wind"].driver_add("value")
        track.driver.expression = f"({law}-{radius})/({4*sign})"
        for obj in (winding,bpy.data.objects[name]):
            drive(obj,"rotation_euler",1,f"{sign}*2*pi/{D.thickness}*({law}-{radius})")


def model():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = "Light"
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = .001/M
    scene.unit_settings.length_unit = 'MILLIMETERS'
    scene.frame_start, scene.frame_end = 1, 256
    scene.render.fps = 24
    finishes()
    booth()
    head = attach(None,"Projector")
    with tempfile.TemporaryDirectory(prefix="opus-projector-") as folder:
        dest = Path(folder)/"thread"
        subprocess.run(["node",str(Path(__file__).with_name("thread.mjs")),str(dest)],check=True)
        keys = json.loads(dest.with_suffix(".json").read_text())["keys"]
        transmission(head,keys[0])
        structure(head)
        optics(head)
        film(head,dest)
        for name,value in keys[0].items():
            if name not in scene.objects:
                continue
            obj = scene.objects[name]
            if name=="Shutter":
                obj.rotation_euler.x = value
            else:
                obj.rotation_euler.y = -value
    animate()
    for i in range(16):
        scene.timeline_markers.new(f"Entry {i+1}",frame=1+16*i)
        scene.timeline_markers.new(f"Hold {i+1}",frame=5+16*i)
    scene.frame_set(1)
    for area in bpy.context.screen.areas:
        if area.type=="VIEW_3D":
            view = area.spaces.active
            view.region_3d.view_distance = 9.6
            view.region_3d.view_location = (0,0,0)
            view.region_3d.view_rotation = Vector((-6.6,15,-2.8)).to_track_quat("-Z","Y")
            view.shading.light = "STUDIO"
            view.shading.color_type = "MATERIAL"
            view.overlay.show_overlays = False
            view.shading.show_cavity = True
            view.shading.cavity_type = "WORLD"


def exported():
    return [obj for obj in bpy.context.scene.objects if obj.name!="Stock" and obj.type in {"EMPTY","MESH"}]


def check():
    scene = bpy.context.scene
    scene.frame_set(1)
    unique = total = 0
    fails = []
    for data in bpy.data.meshes:
        if not data.users:
            continue
        if data.name!="35 mm positive print":
            unique += len(data.loop_triangles)
            total += data.users*len(data.loop_triangles)
        mesh = bmesh.new()
        mesh.from_mesh(data)
        errors = [e for e in mesh.edges if not e.is_manifold or not e.is_contiguous]
        if errors or mesh.calc_volume(signed=True) <= 0 or not data.uv_layers:
            fails.append(data.name)
            print("CHECK",data.name,len(errors),mesh.calc_volume(signed=True))
        mesh.free()
    print("Light:",len(exported()),"objects,",unique,"unique triangles,",total,"assembled")
    if fails:
        raise ValueError(f"Check the listed surfaces: {fails}")


def sweep():
    """Compare contact surfaces on all sixteen dwell and indexing keyframes."""
    scene = bpy.context.scene
    pairs = {
        "Stock": ("Feed","Holdback","Gate","GateShoe","FeedShoe","ExitShoe","Guide","Swivel",
                  "Diverter","Intermittent","Driver","Cross","Shutter","Belts","ShoeBrackets"),
        "Driver": ("Cross","Holdback","Intermittent","Handwheel","Diverter","Gate",
                   "Shutter","ShoeBrackets","Belts"),
        "Shutter": ("Handwheel","Cross","Belts","Diverter","ShoeBrackets"),
        "Intermittent": ("Holdback","Gate","GateShoe","ShoeBrackets","Cross"),
        "Holdback": ("ExitShoe","ShoeBrackets","Clutch","Diverter"),
        "Feed": ("FeedShoe","ShoeBrackets","Gate"),
        "Belts": ("Feed","Holdback","Intermittent","Clutch","Handwheel"),
        "SupplyRoll": ("Supply","Yokes"),
        "TakeupRoll": ("Takeup","Yokes"),
        "Focus": ("Prime","Cell","IrisRing","Casting"),
        "IrisRing": ("IrisPlate","Zoom","Cell"),
        "Zoom": ("Cell","IrisPlate"),
    }
    fixed = ("Door","Yokes","Motor","Pedestal","Casting","Hood","Condenser","Prime",
             "Focus","Cell","Switch","Switchboard","Controls","Ammeter","Needle")
    for part in ("Swivel","Guide","Diverter","Holdback","Intermittent","Feed","Cross","Stock",
                 "Driver","Shutter","Belts","Supply","Takeup","Handwheel","GateShoe",
                 "FeedShoe","ExitShoe","Clutch"):
        pairs[part] = pairs.get(part,()) + fixed
    blades = [scene.objects[f"Leaf{i:02}"] for i in range(10)]
    zoom,focus,ring = [scene.objects[key] for key in ("Zoom","Focus","IrisRing")]
    neutral = {x:(x.rotation_euler.x,x.location.x) for x in [*blades,zoom,focus,ring]}
    for leaf in blades:
        pairs[leaf.name] = ("Cell","IrisPlate")
    cached = {}

    def tree(name):
        obj = scene.objects[name]
        animated = name=="Stock" or name.endswith("Roll")
        if animated:
            obj = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        if animated or name not in cached or obj.matrix_world!=cached[name][0]:
            data = obj.data
            tree = BVHTree.FromPolygons([obj.matrix_world@v.co for v in data.vertices],
                                        [p.vertices for p in data.polygons])
            cached[name] = (obj.matrix_world.copy(),tree)
        return cached[name][1]

    for i in range(16):
        f = 38 if i%2==0 else 70
        stop = 2+i*.4
        zoom.location.x = .4*(f-50)*M
        ring.rotation_euler.x = .446*log2(stop/2.8)
        focus.location.x = M*(-.74+3.12*i/15)
        focus.rotation_euler.x = 1.94*focus.location.x/M
        for j,obj in enumerate(blades):
            obj.rotation_euler.x = j*tau/10+acos((2.375+i*1.008)/28)
        scene.frame_set(i+1)
        for name,others in pairs.items():
            a = tree(name)
            for other in others:
                if a.overlap(tree(other)):
                    raise ValueError(f"Overlap {name} and {other} at frame {i+1}")
    for obj,(rot,pos) in neutral.items():
        obj.rotation_euler.x = rot
        obj.location.x = pos
    scene.frame_set(1)
    print(sum(len(p) for p in pairs.values()),"clearance pairs at 16 poses")


def export(path):
    scene = bpy.context.scene
    scene.frame_set(1)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in exported():
        obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=str(path.resolve()), export_format="GLB", use_selection=True, export_current_frame=True,
        export_yup=True, export_normals=True, export_texcoords=True, export_tangents=False,
        export_animations=False, export_morph=False, export_apply=False, export_materials="EXPORT",
        export_vertex_color="ACTIVE", export_cameras=False, export_lights=False,
        export_copyright="OPUS / threejs-x-space, MIT",
    )


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    parser.add_argument("--sweep",action="store_true")
    parser.add_argument("--from-scene",action="store_true")
    parser.add_argument("--source",type=Path)
    parser.add_argument("--output",type=Path)
    parser.add_argument("--review",type=Path)
    parser.add_argument("--views",default="all")
    parser.add_argument("--width",type=int,default=1440)
    parser.add_argument("--samples",type=int,default=24)
    opts = parser.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not bpy.app.background or not (opts.check or opts.sweep or opts.output or opts.source or opts.review):
        raise ValueError("Use Blender in the background with --check or an explicit destination")
    if opts.from_scene:
        if opts.source or "Projector" not in bpy.data.objects:
            raise ValueError("Open projector.blend to export the edited scene")
    elif bpy.data.filepath:
        raise RuntimeError("Start a clean session before generating a new model")
    else:
        model()
    if opts.check:
        check()
    if opts.sweep:
        sweep()
    if not opts.from_scene and (opts.source or opts.output):
        bake(exported())
    if opts.source:
        opts.source.parent.mkdir(parents=True,exist_ok=True)
        bpy.context.preferences.filepaths.save_version = 0
        bpy.ops.wm.save_as_mainfile(filepath=str(opts.source.resolve()),compress=True)
    if opts.output:
        opts.output.parent.mkdir(parents=True,exist_ok=True)
        export(opts.output)
    if opts.review:
        from studio import review
        review(opts.review.resolve(),opts.views.split(","),opts.width,opts.samples)


if __name__=="__main__":
    main()
