"""Editable Cycles study of the same point paper, paired with the runtime thread rig."""
from math import pi
import json
import subprocess

import bpy
import numpy as np

from joinery import (
    Carving, D, DESIGN, DX, DY, DRAPE, ENDS, FOLD, HERE, I, J, K, PICKS,
    R, TAKEUP, V, WIDTH, Y, link, locate, origin, perforated, rotate_x, rotate_z,
)


def sampling():
    return json.loads(subprocess.check_output(["node", str(HERE/"sample.mjs")]))


def row(data,pick):
    return data[(D["bias"]-pick)%PICKS]


def stations(s):
    """Path and outward normal from the fell to the wound beam."""
    r = R*.5
    t = np.clip((s-D["breast"]+D["fell"])/r,0,pi/2)
    v = np.clip(s-DRAPE,0,TAKEUP-DRAPE)
    b = np.maximum(s-TAKEUP,0)/R
    y = Y+r*(np.cos(t)-1)-v-R*np.sin(b)
    z = np.minimum(D["fell"]+s,D["breast"])+r*np.sin(t)+R*(np.cos(b)-1)
    return y,z,np.cos(t+b),np.sin(t+b)



def silk_nodes(material):
    """Sweep editable centrelines, using true width and loft normals at the beam."""
    tree=bpy.data.node_groups.new("Crossed silk","GeometryNodeTree")
    tree.interface.new_socket(name="Geometry",in_out="INPUT",socket_type="NodeSocketGeometry")
    tree.interface.new_socket(name="Geometry",in_out="OUTPUT",socket_type="NodeSocketGeometry")
    wire=tree.links.new
    def node(kind,x,y):
        item=tree.nodes.new(kind)
        item.location=x,y
        return item
    def read(name,x,y):
        item=node("GeometryNodeInputNamedAttribute",x,y)
        item.data_type="FLOAT_VECTOR"
        item.inputs["Name"].default_value=name
        return item.outputs["Attribute"]
    def store(name,x,y,source):
        item=node("GeometryNodeStoreNamedAttribute",x,y)
        item.data_type="FLOAT_VECTOR"
        item.domain="POINT"
        item.inputs["Name"].default_value=name
        wire(source,item.inputs["Geometry"])
        wire(node("GeometryNodeInputPosition",x-176,y-112).outputs[0],item.inputs["Value"])
        return item.outputs["Geometry"]
    def scale(name,x,y,weight):
        item=node("ShaderNodeVectorMath",x,y)
        item.operation="SCALE"
        wire(read(name,x-216,y),item.inputs[0])
        wire(weight,item.inputs["Scale"])
        return item.outputs[0]
    source=node("NodeGroupInput",-1280,486)
    path=node("GeometryNodeMeshToCurve",-802,486)
    wire(store("Center",-1035,486,source.outputs[0]),path.inputs["Mesh"])
    section=node("GeometryNodeCurvePrimitiveCircle",-1318,118)
    section.inputs["Resolution"].default_value=10
    section.inputs["Radius"].default_value=1.
    loft=node("GeometryNodeCurveToMesh",-543,508)
    wire(path.outputs[0],loft.inputs[0])
    wire(store("Contour",-1035,133,section.outputs["Curve"]),loft.inputs["Profile Curve"])
    loft.inputs["Fill Caps"].default_value=True
    xy=node("ShaderNodeSeparateXYZ",-749,-146)
    wire(read("Contour",-1015,-158),xy.inputs[0])
    cross=scale("Width",-265,129,xy.outputs["X"])
    normal=scale("Height",-265,-193,xy.outputs["Y"])
    combine=node("ShaderNodeVectorMath",-31,107)
    combine.operation="ADD"
    wire(cross,combine.inputs[0])
    wire(normal,combine.inputs[1])
    setpos=node("GeometryNodeSetPosition",163,476)
    wire(loft.outputs[0],setpos.inputs["Geometry"])
    wire(read("Center",-53,313),setpos.inputs["Position"])
    wire(combine.outputs[0],setpos.inputs["Offset"])
    smooth=node("GeometryNodeSetShadeSmooth",386,478)
    wire(setpos.outputs[0],smooth.inputs[0])
    finish=node("GeometryNodeSetMaterial",611,474)
    finish.inputs["Material"].default_value=material
    wire(smooth.outputs[0],finish.inputs["Geometry"])
    wire(finish.outputs[0],node("NodeGroupOutput",861,476).inputs[0])
    return tree


def silk_mesh(parent,name,x,s,h,warp,dye,nodes):
    """The compressed source holds one centre point per crossing, not a dense bake."""
    n,m = x.shape
    y,z,ny,nz=stations(s)
    xyz=np.stack([x,-z-nz*h,y+ny*h],axis=2).reshape(-1,3).astype("f")
    ids=np.arange(len(xyz),dtype="i").reshape(n,m)
    edges=np.stack((ids[:,:-1],ids[:,1:]),axis=2).reshape(-1,2)
    mesh=bpy.data.meshes.new(name)
    mesh.vertices.add(len(xyz))
    mesh.vertices.foreach_set("co",xyz.ravel())
    mesh.edges.add(len(edges))
    mesh.edges.foreach_set("vertices",edges.ravel())
    mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.parent=parent
    def field(key,values):
        attr=mesh.attributes.new(key,"FLOAT_VECTOR","POINT")
        attr.data.foreach_set("vector",np.ascontiguousarray(values,dtype="f").ravel())
    zeros=np.zeros_like(x)
    transverse=(np.ones_like(x),zeros,zeros) if warp else (zeros,ny,nz)
    field("Width",np.stack(transverse,axis=2)*.49*(DX if warp else DY))
    field("Height",np.stack((zeros,-nz,ny),axis=2)*.001958)
    index,along=np.mgrid[0:n,0:m]
    field("Entry",np.stack((index*.4614,along/24+index*.238,zeros),axis=2))
    palette=np.array([list(bytes.fromhex(h[1:])) for h in DESIGN["palettes"]["Indigo"]],dtype="B")
    colours=mesh.color_attributes.new(name="Dye",type="BYTE_COLOR",domain="POINT")
    rgb=palette[dye].reshape((-1,3))
    rgba=np.column_stack([rgb,np.full(len(rgb),255,dtype="B")]).astype("f")/255
    colours.data.foreach_set("color_srgb",rgba.ravel())
    obj.modifiers.new("Silk cross section","NODES").node_group=nodes
    obj.shape_key_add(name="Fell",from_mix=False)
    advance=obj.shape_key_add(name="Advance",from_mix=False)
    y,z,ny,nz=stations(s+DY)
    advance.data.foreach_set("co",np.stack([x,-z-nz*h,y+ny*h],axis=2).astype("f").ravel())
    for frame,value in ((1,0),(24,0),(31,1)):
        advance.value=value
        advance.keyframe_insert(data_path="value",frame=frame)
    return obj


def fabric(parent,plate,p):
    count=int((TAKEUP+R*pi*1.58)/DY)
    cols=np.arange(ENDS)
    wefts=np.arange(1,count)
    cells=plate[(D["bias"]-p+wefts)%PICKS]
    x,s=np.meshgrid((cols-(ENDS-1)*.5)*DX,(wefts-.377)*DY)
    height=np.where(cells>=128,.00236,-.00236)
    nodes=silk_nodes(bpy.data.materials["FiguredSilk"])
    silk_mesh(parent,"DressedWarp",x.T,s.T,height.T,True,(cells%16).T,nodes)
    silk_mesh(parent,"GroundWeft",x,s,-height,False,np.zeros_like(cells),nodes)


def paper(parent,plate,offset,pick):
    s=Carving()
    mark=row(plate,pick+offset)
    for j in range(8):
        y=(j-3.5)*D["needlePitch"]
        left=0
        for i in range(25):
            if i<24 and mark[i*8+j]<128:
                continue
            if i>left:
                s.box("Card",(0,y,(i+left-24)*.02),(.003,.025,.04*(i-left)))
            if i<24:
                perforated(s,"Card",0,y,(i-11.5)*.04,.04,.025,.003,.0083)
            left=i+1
    for side in (-1,1):
        s.box("Card",(0,side*.108,0),(.003,.016,.96))
        s.box("Card",(0,0,side*.5),(.003,.232,.04))
        s.box("CardEdge",(.0016,0,side*.506),(.00033,.232,.003))
        for z in (-.513,-.165,.165,.513):
            s.cylinder("Carmine",(-.003,side*.092,z),(-.003,side*.121,z),.0028,5)
            s.cylinder("Carmine",(.003,side*.092,z),(.003,side*.121,z),.0028,5)
    return s.finish(parent,f"Paper_{offset}")[0]


def animate(scene,root,sampled,plate):
    """The source holds one indexed motion study, with all hooks independently keyed."""
    scene.frame_start,scene.frame_end=1,31
    scene.render.fps=60
    get=bpy.data.objects.__getitem__
    frames=sampled["frames"]
    pick=frames[0]["pick"]
    mark=row(plate,pick)
    fabric(root,plate,pick)
    cards=[paper(root,plate,k,pick) for k in sampled["cards"]]
    ties=sampled["tie"]
    groups=[[get(name+("" if i==0 else f".{i:03}")) for name in ("Hook","Needle","Neck","Heddle","Lingo","NeedleEye")]
        for i in range(ENDS)]
    ends=[]
    for j in range(2):
        s=Carving()
        s.disk("Ivory",(0,.5,0),J,.0034,1,6)
        ends.append(s.finish(root,"FreeWarp"+str(j),positions=[(t["x"],0,t["z"]) for t in ties]))
    # Independent ligatures share a motion channel when they carry the same row.
    for frame,p in enumerate(frames,1):
        reed=p["reed"]
        for name,angle in (
            ("Crank",reed["angle"]),("Tappet",reed["angle"]),("Sword",reed["sword"]),
            ("Pitman",reed["pitman"]),("Breast",p["roll"]*2),("Whip",p["roll"]*2),
            ("ClothBeam",p["roll"]),("WarpBeam",p["roll"]),("Quill",p["cross"]*18*pi),
            ("PawlLever",p["pawlLever"]),
        ):
            obj=get(name)
            rotate_x(obj,angle)
            obj.keyframe_insert(data_path="rotation_euler",index=0,frame=frame)
        rotate_z(get("Cylinder"),p["drumAngle"])
        get("Cylinder").keyframe_insert(data_path="rotation_euler",index=1,frame=frame)
        for name,point in (
            ("Pitman",(0,reed["pinY"],reed["pinZ"])),
            ("Shuttle",(p["shuttle"],p["shuttleY"],p["shuttleZ"])),
            ("Griffe",(0,p["lift"],0)),
            ("Pawl",(0,p["pawlY"],p["pawlZ"])),
            ("Carriage",(p["drumX"],D["drumY"],D["head"])),
        ):
            obj=get(name)
            locate(obj,point)
            obj.keyframe_insert(data_path="location",frame=frame)
        for obj,card in zip(cards,p["cards"]):
            locate(obj,(card["x"],card["y"],D["head"]))
            rotate_z(obj,card["angle"])
            obj.scale.z=card["length"]/D["drum"]
            obj.hide_render=card["y"]<FOLD-.023
            obj.hide_viewport=obj.hide_render
            for key in ("hide_render","hide_viewport","location","rotation_euler","scale"):
                obj.keyframe_insert(data_path=key,frame=frame)
        for i,t in enumerate(ties):
            x,z=t["x"],t["z"]
            raised=mark[i]>=128
            lift=p["lift"] if raised else 0
            slide=0 if raised else p["slide"]
            hx,hz=t["hookX"]+slide,t["hookZ"]
            hook,needle,neck,eye,weight,loop=groups[i]
            eye_pos=(x,Y+lift,z)
            locate(hook,(hx,lift,hz))
            locate(needle,(slide,t["needleY"],hz))
            locate(loop,(hx,t["needleY"],hz))
            locate(eye,eye_pos)
            locate(weight,eye_pos)
            link(neck,(x,.73,z),(hx,1.349+lift,hz))
            link(ends[0][i],(x,Y,D["beam"]),eye_pos)
            link(ends[1][i],eye_pos,(x,Y,D["fell"]+DY))
            # Heddles, needles and hooks have stationary intervals.
            if frame in (1,4,7,8,10,14,16,17,19,21,22,23,25,31):
                for obj in (hook,needle,eye,weight,loop):
                    obj.keyframe_insert(data_path="location",frame=frame)
                for obj in (neck,ends[0][i],ends[1][i]):
                    obj.keyframe_insert(data_path="rotation_quaternion",frame=frame)
                    obj.keyframe_insert(data_path="scale",index=2,frame=frame)
                    if obj==ends[1][i]:
                        obj.keyframe_insert(data_path="location",frame=frame)
    scene.frame_set(12)
