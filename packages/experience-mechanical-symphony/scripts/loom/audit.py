"""Audit an already opened WEAVE source in an independent Blender process."""
from math import isfinite
import bmesh
import bpy


def check_group(name,count):
    root=bpy.data.objects[name+"Array"]
    assert len(root.children)==count,(name,len(root.children))
    assert len({obj.data for obj in root.children})==1,name
    return root.children


def main():
    scene=bpy.context.scene
    assert scene.render.engine=="CYCLES"
    assert (scene.frame_start,scene.frame_end,scene.render.fps)==(1,31,60)
    assert not bpy.data.libraries
    images=[image for image in bpy.data.images if image.source=="FILE"]
    assert {image.name for image in images}=={"grain.webp","silk.webp"}
    for image in images:
        assert image.packed_file and image.filepath.startswith("//")
        assert min(image.size)>=512
    plate=bytes.fromhex(bpy.data.texts["Point paper"].as_string())
    assert len(plate)==3*96*192
    for part in ("Hook","Needle","NeedleEye","Heddle","Lingo","Neck","WhipTurns","WarpTurns"):
        check_group(part,192)
    check_group("ReaderBore",768)
    check_group("ReedDent",193)
    scene.frame_set(12)
    get=bpy.data.objects.__getitem__
    raised=0
    for i in range(192):
        mark=plate[(37-20)*192+i]
        name="" if i==0 else f".{i:03}"
        lift=.246 if mark&128 else 0.
        raised+=int(lift>0)
        assert abs(get("Hook"+name).location.z-lift)<1e-5
        assert abs(get("Heddle"+name).location.z+.35-lift)<1e-5
        assert abs(get("Needle"+name).location.x-(0. if mark&128 else .032))<1e-5
    meshes={child.data for child in get("Jacquard").children_recursive if child.type=="MESH"}
    for mesh in meshes:
        bm=bmesh.new()
        bm.from_mesh(mesh)
        assert all(edge.is_manifold for edge in bm.edges),mesh.name
        assert all(isfinite(x) for v in bm.verts for x in v.co),mesh.name
        assert all(face.calc_area()>1e-15 for face in bm.faces),mesh.name
        bm.free()
    expanded=0
    for name in ("DressedWarp","GroundWeft"):
        obj=get(name)
        assert obj.modifiers[0].node_group.name=="Crossed silk"
        assert len(obj.data.shape_keys.key_blocks)==2
        assert len(obj.data.vertices)>46000
        result=obj.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        assert len(result.vertices)>=10*len(obj.data.vertices)
        expanded+=len(result.vertices)
    scene.frame_set(1)
    start=get("Shuttle").location.x
    scene.frame_set(31)
    assert abs(get("Shuttle").location.x-start-2.762)<1e-5
    assert get("GroundWeft").data.shape_keys.key_blocks["Advance"].value>.999
    print(f"Verified {len(meshes)} closed meshes, {expanded} swept vertices and {raised} lifted ends at frame 12.")


if __name__=="__main__":
    main()
