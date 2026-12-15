"""Warm cut walnut, tempered steel, mulberry card and the sixteen silk dyes."""
from math import cos
import bpy

from joinery import DESIGN

SWATCHES = {
    "Walnut": ("734427",.03,.372), "Rosewood": ("51271b",.057,.312),
    "Oak": ("a36b3d",.024,.415), "Blackiron": ("31343b",.77,.337),
    "Steel": ("a4a4a7",.879,.264), "Brass": ("e9b267",.842,.266),
    "Bronze": ("ad7844",.812,.352), "Leather": ("362019",.078,.642),
    "Card": ("dfbb7f",.021,.711), "CardEdge": ("a16338",.071,.611),
    "Ivory": ("f9ebca",.078,.475), "Cord": ("e8cd99",.071,.44),
    "Carmine": ("b92d1b",.142,.352), "Honey": ("c68a31",.169,.39),
    "Indigo": ("18263c",.148,.34), "BlueSilk": ("36506b",.092,.38),
    "Jade": ("346057",.057,.45), "Panel": ("552f22",.042,.554),
    "Lintel": ("42271e",.032,.541), "Boards": ("69422e",.026,.473),
    "Lime": ("a08265",.011,.892), "Lattice": ("63432c",.015,.516),
    "Nail": ("2d2620",.52,.418), "Lamp": ("ffbb6c",.04,.69,2.96),
    "Skylight": ("ffdeb1",.026,.756,.741),
}
WOOD = {"Walnut","Rosewood","Oak","Boards","Panel","Lintel","Lattice"}
YARN = {"Ivory","Cord","Carmine","Honey","Indigo","BlueSilk","Jade"}


def linear(v):
    u=int(v,16)/255
    return u/12.92 if u<.04045 else ((u+.055)/1.055)**2.4


def pigment(name,value,metal,rough,glow=0):
    m=bpy.data.materials.new(name)
    m.diffuse_color=(*(linear(value[i:i+2]) for i in (0,2,4)),1)
    m.metallic,m.roughness=metal,rough
    node=m.node_tree.nodes.get("Principled BSDF")
    shader=node.inputs
    shader["Base Color"].default_value=m.diffuse_color
    shader["Metallic"].default_value=metal
    shader["Roughness"].default_value=rough
    if glow:
        shader["Emission Color"].default_value=m.diffuse_color
        shader["Emission Strength"].default_value=glow
    if name=="Skylight":
        tree=m.node_tree
        shadow=tree.nodes.new("ShaderNodeLightPath")
        shadow.location=(-368,-312)
        mix=tree.nodes.new("ShaderNodeMixShader")
        mix.location=(412,228)
        clear=tree.nodes.new("ShaderNodeBsdfTransparent")
        clear.location=(104,-261)
        out=tree.nodes.get("Material Output")
        out.location=(694,184)
        tree.links.new(shadow.outputs["Is Shadow Ray"],mix.inputs[0])
        tree.links.new(node.outputs[0],mix.inputs[1])
        tree.links.new(clear.outputs[0],mix.inputs[2])
        tree.links.new(mix.outputs[0],out.inputs[0])
    if name in YARN or name.startswith("Dye"):
        shader["Sheen Weight"].default_value=.24
        shader["Sheen Roughness"].default_value=.39
        shader["Sheen Tint"].default_value=m.diffuse_color
        shader["Anisotropic"].default_value=.59
    if name in ("Walnut","Rosewood"):
        shader["Coat Weight"].default_value=.17
        shader["Coat Roughness"].default_value=.232
    return m


def wood(m,grain):
    tree=m.node_tree
    shader=tree.nodes.get("Principled BSDF").inputs
    tex=tree.nodes.new("ShaderNodeTexImage")
    tex.image=grain
    tex.location=(-1151,208)
    separate=tree.nodes.new("ShaderNodeSeparateColor")
    separate.location=(-811,223)
    tree.links.new(tex.outputs[0],separate.inputs[0])
    blend=tree.nodes.new("ShaderNodeMath")
    blend.location=(-601,435)
    blend.operation="MULTIPLY_ADD"
    blend.inputs[1].default_value=2.36
    blend.inputs[2].default_value=-.31
    tree.links.new(separate.outputs[0],blend.inputs[0])
    hue=tree.nodes.new("ShaderNodeVectorMath")
    hue.operation="SCALE"
    hue.location=(-343,408)
    hue.inputs[0].default_value=m.diffuse_color[:3]
    tree.links.new(blend.outputs[0],hue.inputs["Scale"])
    tree.links.new(hue.outputs[0],shader["Base Color"])
    bump=tree.nodes.new("ShaderNodeBump")
    bump.location=(-511,-102)
    bump.inputs["Distance"].default_value=.0023
    bump.inputs["Strength"].default_value=.44
    tree.links.new(separate.outputs[1],bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"],shader["Normal"])
    gloss=tree.nodes.new("ShaderNodeMath")
    gloss.location=(-369,123)
    gloss.operation="MULTIPLY_ADD"
    gloss.inputs[1].default_value=.813
    gloss.inputs[2].default_value=m.roughness-.45
    tree.links.new(separate.outputs[2],gloss.inputs[0])
    tree.links.new(gloss.outputs[0],shader["Roughness"])


def micro(m,scale):
    tree=m.node_tree
    shader=tree.nodes.get("Principled BSDF").inputs
    n=tree.nodes.new("ShaderNodeTexNoise")
    n.location=(-722,-97)
    n.inputs["Scale"].default_value=scale
    n.inputs["Detail"].default_value=2.5
    coord=tree.nodes.new("ShaderNodeTexCoord")
    coord.location=(-967,-128)
    tree.links.new(coord.outputs["Object"],n.inputs[0])
    bump=tree.nodes.new("ShaderNodeBump")
    bump.location=(-412,-108)
    bump.inputs["Distance"].default_value=.00032 if scale>420 else .00017
    bump.inputs["Strength"].default_value=.236
    tree.links.new(n.outputs["Fac"],bump.inputs["Height"])
    tree.links.new(bump.outputs["Normal"],shader["Normal"])


def create_materials(maps):
    grain=bpy.data.images.load(str(maps/"grain.webp"))
    grain.colorspace_settings.name="Non-Color"
    grain.pack()
    grain.filepath="//grain.webp"
    for name,spec in SWATCHES.items():
        m=pigment(name,*spec)
        if name in WOOD:
            wood(m,grain)
        if name in YARN or name in ("Steel","Brass","Bronze","Card"):
            micro(m,582 if name in YARN else 349)
    silk=bpy.data.images.load(str(maps/"silk.webp"))
    silk.colorspace_settings.name="Non-Color"
    silk.pack()
    silk.filepath="//silk.webp"
    m=pigment("FiguredSilk","ddaa55",.126,.396)
    tree=m.node_tree
    node=tree.nodes.get("Principled BSDF").inputs
    def attr(key,x,y):
        value=tree.nodes.new("ShaderNodeAttribute")
        value.attribute_name=key
        value.location=x,y
        return value.outputs
    scale=tree.nodes.new("ShaderNodeVectorMath")
    scale.operation="MULTIPLY"
    scale.location=(-1197,-142)
    scale.inputs[1].default_value=(.205,0,0)
    tree.links.new(attr("Contour",-1432,-127)["Vector"],scale.inputs[0])
    total=tree.nodes.new("ShaderNodeVectorMath")
    total.operation="ADD"
    total.location=(-961,164)
    tree.links.new(scale.outputs[0],total.inputs[0])
    tree.links.new(attr("Entry",-1213,196)["Vector"],total.inputs[1])
    image=tree.nodes.new("ShaderNodeTexImage")
    image.image=silk
    image.location=(-744,162)
    tree.links.new(total.outputs[0],image.inputs["Vector"])
    bump=tree.nodes.new("ShaderNodeBump")
    bump.location=(-343,-44)
    bump.inputs["Distance"].default_value=.00079
    bump.inputs["Strength"].default_value=.786
    tree.links.new(image.outputs[0],bump.inputs["Height"])
    tree.links.new(bump.outputs[0],node["Normal"])
    dye=attr("Dye",-696,527)
    dry=tree.nodes.new("ShaderNodeSeparateColor")
    dry.location=(-445,273)
    tree.links.new(image.outputs[0],dry.inputs[0])
    tint=tree.nodes.new("ShaderNodeMath")
    tint.operation="MULTIPLY_ADD"
    tint.location=(-248,348)
    tint.inputs[1].default_value=1.372
    tint.inputs[2].default_value=.351
    tree.links.new(dry.outputs[1],tint.inputs[0])
    colour=tree.nodes.new("ShaderNodeVectorMath")
    colour.operation="SCALE"
    colour.location=(-43,504)
    tree.links.new(dye["Color"],colour.inputs[0])
    tree.links.new(tint.outputs[0],colour.inputs["Scale"])
    tree.links.new(colour.outputs[0],node["Base Color"])
    tree.links.new(dye["Color"],node["Sheen Tint"])
    node["Sheen Weight"].default_value=.31
    node["Sheen Roughness"].default_value=.37


def grain_direction(mesh):
    """Longitudinal grain per board, including distinct end-grain UVs."""
    timber=set(i for i,m in enumerate(mesh.materials) if m.name in WOOD)
    if not timber:
        return
    parent=list(range(len(mesh.vertices)))
    def find(j):
        while j!=parent[j]:
            parent[j]=parent[parent[j]]
            j=parent[j]
        return j
    for edge in mesh.edges:
        a,b=edge.vertices
        parent[find(a)]=find(b)
    bbox={}
    for i,v in enumerate(mesh.vertices):
        key=find(i)
        lo,hi=bbox.setdefault(key,(list(v.co),list(v.co)))
        for j in range(3):
            lo[j]=min(lo[j],v.co[j])
            hi[j]=max(hi[j],v.co[j])
    grain={i:max(range(3),key=lambda j:hi[j]-lo[j]) for i,(lo,hi) in bbox.items()}
    layer=mesh.uv_layers.active.data
    for f in mesh.polygons:
        if f.material_index not in timber:
            continue
        key=find(f.vertices[0])
        axial=grain[key]
        normal=max(range(3),key=lambda j:abs(f.normal[j]))
        if axial==normal:
            axial=(axial+1)%3
        across=3-normal-axial
        shift=cos(key*17.375)
        for j in f.loop_indices:
            p=mesh.vertices[mesh.loops[j].vertex_index].co
            layer[j].uv=(p[across]*2.186+shift,p[axial]*.759+shift*.562)
