"""A high sun through the west screen, plus baked diffuse return for the work bay."""
from math import radians
import bpy
import numpy as np

from joinery import D, TO_BLENDER, V
from prelight import corners

LENSES = {
    "hero": ((-6.756,1.528,12.912),(-.146,-.111,.149),51,.041),
    "fabric": ((-.117,-1.217,4.699),(0,-1.363,1.084),62,.031),
    "macro": ((-.192,-1.120,1.392),(.016,-1.303,1.084),74,.294),
    "shuttle": ((-.178,.489,1.238),(.087,-.315,.303),56,.059),
    "cards": ((-4.782,1.663,1.251),(-1.916,1.318,-.238),59,.049),
    "hooks": ((-1.97,2.761,2.732),(.013,1.614,-.338),73,.061),
    "reverse": ((7.752,.949,-6.202),(.036,-.019,-.081),34,.035),
}


def aim(obj,eye,target):
    obj.location=TO_BLENDER @ V(eye)
    obj.rotation_euler=(TO_BLENDER @ (V(target)-V(eye))).to_track_quat("-Z","Y").to_euler()


def light_rig(scene):
    world=bpy.data.worlds.new("Amber air")
    scene.world=world
    world.node_tree.nodes.get("Background").inputs["Color"].default_value=(.041,.032,.032,1)
    rig=bpy.data.collections.new("Bay photography")
    scene.collection.children.link(rig)
    for name,eye,watts,w,h,tint,target in [
        ("West screen",(-5.95,1.721,2.782),489,3.28,4.14,(1,.79,.536),(-.65,-.421,.126)),
        ("Shadow fill",(2.397,1.254,3.756),137,2.421,3.708,(.837,.859,1),(.123,-.658,0)),
        ("Clerestory",(3.52,3.619,-5.88),748,2.707,5.235,(1,.783,.516),(0,-1.038,-.382)),
        ("Rake",(-1.911,3.714,2.436),171,1.48,.381,(1,.873,.706),(0,.753,0)),
        ("Spindles",(4.214,-.516,-3.349),95,1.297,1.216,(1,.63,.328),(3.467,-1.456,-2.367)),
        ("Silk sheen",(-1.673,-.331,2.517),43,.219,1.315,(1,.876,.758),(.191,-1.279,1.041)),
    ]:
        data=bpy.data.lights.new(name,"AREA")
        data.energy,data.color=watts,tint
        data.shape,data.size,data.size_y="RECTANGLE",w,h
        obj=bpy.data.objects.new(name,data)
        rig.objects.link(obj)
        aim(obj,eye,target)
    sun=bpy.data.lights.new("Late autumn","SUN")
    sun.energy,sun.angle,sun.color=3.97,radians(1.24),(1,.752,.448)
    obj=bpy.data.objects.new("Late autumn",sun)
    rig.objects.link(obj)
    aim(obj,(-6.687,2.614,2.336),(0,-1.319,-.024))

    for name,(eye,target,lens,stop) in LENSES.items():
        data=bpy.data.cameras.new(name)
        data.lens,data.sensor_fit,data.sensor_height=lens,"VERTICAL",24
        if name=="hero":
            data.clip_start=9.71
        if name=="reverse":
            data.clip_start=7.481
        data.dof.use_dof=True
        data.dof.aperture_fstop=stop*100
        data.dof.focus_distance=(V(target)-V(eye)).length
        camera=bpy.data.objects.new(name,data)
        rig.objects.link(camera)
        aim(camera,eye,target)
        if name=="hero":
            scene.camera=camera


def floor_map(scene,output,draft):
    size=384 if draft else 1024
    floor=bpy.data.objects["FloorBoards"]
    hidden=[item for item in bpy.data.objects["Jacquard"].children_recursive
        if item.type=="MESH" and item.name not in ("PostsAndStretchers","KnifeRails")]
    for item in hidden:
        item.hide_render=True
    floor.hide_render=True
    bpy.ops.object.select_all(action="DESELECT")
    bpy.ops.mesh.primitive_plane_add(size=14.5,location=(0,0,D["floor"]))
    plane=bpy.context.object
    material=bpy.data.materials.new("White receiver")
    mesh=plane.data
    mesh.materials.append(material)
    texture=bpy.data.images.new("Floor light",size,size,float_buffer=True)
    node=material.node_tree.nodes.new("ShaderNodeTexImage")
    node.image=texture
    node.select=True
    material.node_tree.nodes.active=node
    scene.cycles.samples=4 if draft else 66
    bpy.ops.object.bake(type="DIFFUSE",target="IMAGE_TEXTURES",pass_filter={"DIRECT","INDIRECT"},use_clear=True)
    data=np.empty(size*size*4,dtype="f")
    texture.pixels.foreach_get(data)
    rgb=data.reshape((-1,4))[:,:3]
    assert np.isfinite(rgb).all() and rgb.mean()>.001
    print("Floor energy",np.percentile(rgb,[10,50,90,99.9]),flush=True)
    rgb[:]=np.maximum(rgb,0)
    rgb[:]/=1+rgb
    texture.pixels.foreach_set(data)
    scene.view_settings.view_transform="Standard"
    scene.view_settings.look="None"
    scene.render.image_settings.file_format="WEBP"
    scene.render.image_settings.color_mode="RGB"
    scene.render.image_settings.quality=88
    texture.save_render(str(output/"floor.webp"),scene=scene)
    bpy.data.objects.remove(plane,do_unlink=True)
    bpy.data.meshes.remove(mesh)
    bpy.data.materials.remove(material)
    bpy.data.images.remove(texture)
    floor.hide_render=False
    for item in hidden:
        item.hide_render=False


def bake(scene,output,draft):
    scene.cycles.max_bounces,scene.cycles.diffuse_bounces,scene.cycles.glossy_bounces=5,3,2
    scene.cycles.use_adaptive_sampling=False
    scene.cycles.sample_clamp_indirect=5
    scene.render.bake.target="VERTEX_COLORS"
    room={x.data.name:x for x in bpy.data.objects["SilkHouse"].children_recursive if x.type=="MESH"}
    room.pop("FloorBoards")
    corners(scene,list(room.values()),12 if draft else 122)
    machine={x.data.name:x for x in bpy.data.objects["Jacquard"].children_recursive if x.type=="MESH"}
    corners(scene,list(machine.values()),9 if draft else 72,.173)
    floor_map(scene,output,draft)
