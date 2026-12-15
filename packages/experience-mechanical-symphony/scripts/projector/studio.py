"""Projection-booth lighting and Cycles reference cameras."""

from math import cos, radians, sin
from random import Random
import bpy
from mathutils import Vector

from finishes import linear
from spec import D, M, Mesh, ROOT, attach


def room(p):
    return Vector((p[0],-p[2],p[1]))


def stamps(scene):
    for x,y,z,angle,number,title in [(476,97.3,106,-.11,3,"TIME"),
                                     (721,48.65,-160,.61,5,"WEAVE"),
                                     (-671,97.3,27,.14,8,"OPUS")]:
        for body,size,offset in [("S T U D I O    P R I N T",7.2,18),
                                 (title,21,-1),(f"35 mm    ·    24 fps    ·    {number:02}",7,-22)]:
            font = bpy.data.curves.new("Stamp","FONT")
            font.body = body
            font.align_x = "CENTER"
            font.align_y = "CENTER"
            font.size = M*size
            font.materials.append(bpy.data.materials["Leather"])
            label = bpy.data.objects.new("Inventory",font)
            scene.collection.objects.link(label)
            label.location = room((M*(x-offset*sin(angle)),M*(D.floor+y+48.1),M*(z-offset*cos(angle))))
            label.rotation_euler.z = angle


def projection(scene):
    """Cycles stills use the same print as the interactive machine.

    Build transient geometry after saving the editable file so the source
    remains independent of relative or absolute atlas paths.
    """
    atlas = bpy.data.images.load(str(ROOT / "src/assets/projector/v12.webp"))
    mat = bpy.data.materials.new("Exposed silver")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    link = mat.node_tree.links.new
    image = nodes.new("ShaderNodeTexImage")
    image.image = atlas
    emit = nodes.new("ShaderNodeEmission")
    link(image.outputs["Color"],emit.inputs["Color"])
    emit.inputs["Strength"].default_value = 3.1
    link(emit.outputs[0],nodes["Material Output"].inputs["Surface"])
    width = (D.screen-D.lens)*D.gateWidth/50
    height = width*9/16
    screen = Mesh("Projected frame")
    screen.block(mat.name,(D.screen-.41,0,0),(height,width,.76),0,0,1,"x")
    obj = attach(None,"Picture",screen)
    for uv in obj.data.uv_layers[0].data:
        x,y = uv.uv
        uv.uv = ((2.5+y*80/width)/8,(4.5+x*80/height)/8)

    # Positive print in the gate. UV wraps each exposed frame on the
    # emulsion, preserving the physical blank strip around the perforations.
    stock = bpy.data.materials["Print"]
    nodes = stock.node_tree.nodes
    link = stock.node_tree.links.new
    uv = nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    scale = 35/D.gateWidth
    mapping.inputs["Scale"].default_value = (-scale,16/9,1)
    mapping.inputs["Location"].default_value = (.5+.5*scale,0,0)
    split = nodes.new("ShaderNodeSeparateXYZ")
    link(uv.outputs["UV"],split.inputs[0])
    repeat = nodes.new("ShaderNodeMath")
    repeat.operation = "FLOORED_MODULO"
    repeat.inputs[1].default_value = 1
    move = nodes.new("ShaderNodeMath")
    move.operation = "ADD"
    move.inputs[1].default_value = .5
    link(split.outputs["Y"],move.inputs[0])
    link(move.outputs[0],repeat.inputs[0])
    pair = nodes.new("ShaderNodeCombineXYZ")
    link(split.outputs["X"],pair.inputs["X"])
    link(repeat.outputs[0],pair.inputs["Y"])
    link(pair.outputs[0],mapping.inputs["Vector"])
    mapping.inputs["Location"].default_value = (.5+.5*scale,.5-8/9,0)
    picture = nodes.new("ShaderNodeTexImage")
    # Pull one frame into a packed throwaway image with transparent borders.
    import numpy as np
    frame = bpy.data.images.new("Place in film gate",width=384,height=216)
    pixels = np.empty((1728,3072,4),dtype=np.float32)
    atlas.pixels.foreach_get(pixels.ravel())
    frame.pixels.foreach_set(pixels[216*4:216*5,384*2:384*3,:].ravel())
    picture.image = frame
    picture.extension = "CLIP"
    link(mapping.outputs[0],picture.inputs["Vector"])
    base = nodes["Principled BSDF"]
    base.inputs["Emission Strength"].default_value = .58
    link(picture.outputs[0],base.inputs["Emission Color"])

    # Slight atmospheric haze, with actual lens-to-screen volume and motes.
    fog = bpy.data.materials.new("Warm light")
    fog.use_nodes = True
    nodes = fog.node_tree.nodes
    links = fog.node_tree.links
    output = nodes["Material Output"]
    links.remove(output.inputs["Surface"].links[0])
    volume = nodes.new("ShaderNodeVolumePrincipled")
    volume.inputs["Density"].default_value = .009
    volume.inputs["Emission Color"].default_value = (*linear("ffda91"),1)
    xyz = nodes.new("ShaderNodeSeparateXYZ")
    links.new(nodes.new("ShaderNodeNewGeometry").outputs["Position"],xyz.inputs[0])
    falloff = nodes.new("ShaderNodeMath")
    falloff.operation = "POWER"
    falloff.inputs[1].default_value = -1.35
    links.new(xyz.outputs["X"],falloff.inputs[0])
    gain = nodes.new("ShaderNodeMath")
    gain.operation = "MULTIPLY"
    gain.inputs[1].default_value = 1.29
    links.new(falloff.outputs[0],gain.inputs[0])
    links.new(gain.outputs[0],volume.inputs["Emission Strength"])
    links.new(volume.outputs[0],output.inputs["Volume"])
    start = D.lens-4
    ends = []
    beam = Mesh("Beam")
    for x,w,h in ((start,52,49),(D.screen-1,width,height)):
        ends.append([beam.vertex((x,y*h/2,z*w/2)) for y,z in [(-1,-1),(1,-1),(1,1),(-1,1)]])
    beam.stitch(fog.name,*ends,10,0,1)
    for corners in (ends[0][::-1],ends[1]):
        beam.face(fog.name,corners,[(0,0),(0,1),(1,1),(1,0)])
    volume = attach(None,"Shaft",beam)
    motes = Mesh("Dust")
    rand = Random(498753)
    for i in range(830):
        f = rand.random()**1.3
        x = start+f*(D.screen-start)
        y = (.5-rand.random())*(49+f*(height-49))
        z = (.5-rand.random())*(52+f*(width-52))
        motes.tube("Sconce",(x,y,z),rand.uniform(.098,.462),.46,n=4)
    dust = attach(None,"Dust",motes)
    return volume,dust,gain


def studio(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.use_denoising = True
    scene.cycles.max_bounces = 8
    scene.cycles.diffuse_bounces = 3
    scene.cycles.glossy_bounces = 5
    scene.cycles.transmission_bounces = 6
    scene.world = scene.world or bpy.data.worlds.new("Cinema")
    scene.world.use_nodes = True
    sky = scene.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value = (.017,.023,.021,1)
    sky.inputs[1].default_value = 1.03
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = -.31
    scene.render.image_settings.file_format = "PNG"

    def card(name,pos,target,width,height,watts,color):
        data = bpy.data.lights.new(name,"AREA")
        data.shape = "RECTANGLE"
        data.size = width
        data.size_y = height
        data.energy = watts
        data.color = linear(color)
        lamp = bpy.data.objects.new(name,data)
        scene.collection.objects.link(lamp)
        lamp.location = room(pos)
        lamp.rotation_euler = (room(target)-lamp.location).to_track_quat("-Z","Y").to_euler()

    card("Key",(-3.1,4.5,4.3), (-.3,.4,0), 2,3.4,540,"ffe0af")
    card("Reader",(.8,1.3,4.2),(.3,.2,0), 3.5,1.2,148,"ffebcd")
    card("Port",(4.35,2.1,-2.7), (1,0,0), 1.35,4,510,"ffd0a3")
    card("High window",(-2.4,4,-2.2),(-.7,.8,0), 3.7,1.1,620,"a2c3de")
    card("Reel ribbon",(3.1,-1.52,1),(.24,-1.51,0), .83,2,136,"c9deff")
    card("Trim",(-4.05,-.6,1.2),(-1,-.6,0), .36,3.4,129,"ffb461")
    card("Sconce spill",(-6.1,1.15,-4.72),(-5.7,.6,-5.8),.84,.72,78,"ffb974")
    card("Exciter",(.07,.67,.27),(.27,.04,.12),.094,.1,1.25,"ffbe6a")
    card("Bounce",(-.26,.48,1.04),(.18,-.29,.23),.58,.39,8,"ffe1b9")
    card("Image return",(4.06,2.82,.65),(1.98,.23,-.41),.31,3,34,"ffbe70")
    card("Footlights",(19,-4.7,0),(24,-2,0),11,1.53,170,"ffb788")
    card("Shutter return",(-2.3,1.31,.52),(-.45,-.22,.24),.74,1.42,16,"ffcc96")
    card("Lower edge",(-.43,-2.34,2.58),(.39,-1.34,.03),1.22,.85,11.5,"ffb354")
    card("Shutter sheen",(-3.1,-1.8,-1.06),(-.46,-.21,0),.86,2.7,92,"e4d0b1")
    camera = bpy.data.cameras.new("Observatory")
    camera.clip_start = .005
    camera.clip_end = 140
    camera.sensor_width = 42.67
    camera.dof.use_dof = True
    camera.dof.aperture_blades = 9
    head = bpy.data.objects.new("Observatory",camera)
    scene.collection.objects.link(head)
    scene.camera = head


def review(folder,views,width,samples,capture=None):
    folder.mkdir(exist_ok=True,parents=True)
    scene = bpy.context.scene
    studio(scene)
    stamps(scene)
    volume,dust,gain = projection(scene)
    scene.cycles.samples = samples
    scene.render.resolution_x = width
    scene.render.resolution_y = round(width*.5625)
    scene.render.resolution_percentage = 100
    head = scene.camera
    targets = [
        ("hero",(6.6,2.3,14.8),(-.14,-.17,0),58,4,0),
        ("profile",(0,.35,12.8),(-.25,-.14,0),51,5,0),
        ("macro",(.94,-.01,2.54),(.18,-.29,.23),83,1.65,-5),
        ("gate",(1.56,1.02,.86),(.535,.432,.01),69,1.6,-7),
        ("reel",(1.7,2.98,3.7),(.34,1.65,0),90,1.8,4),
        ("back",(-6.8,1.8,-13.3),(-.21,-.2,0),55,4,0),
        ("switch",(-1,.52,2.6),(-2.16,-.28,.69),104,1.45,-6),
        ("lens",(4.7,.34,1.04),(1.76,.02,0),86,1.36,5),
        ("shutter",(-3.82,1.4,1.16),(-.45,-.21,.02),100,2.4,-6),
        ("beam",(.05,.46,.87),(5.41,.032,-.16),42,3.6,-1.6),
        ("screen",(7.2,.07,.04),(24.28,0,0),56,5,0),
        ("iris",(3.67,.12,.39),(1.52,0,.028),84,2,0),
        ("arm",(1.84,.241,.441),(.436,.085,0),76,1.48,-3.7),
    ]
    for name,eye,aim,lens,stop,roll in targets:
        if "all" not in views and name not in views:
            continue
        head.location = room(eye)
        ray = room(aim)-room(eye)
        head.rotation_euler = ray.to_track_quat("-Z","Y").to_euler()
        head.rotation_euler.rotate_axis("Z",radians(roll))
        head.data.lens = lens
        head.data.dof.focus_distance = ray.length
        head.data.dof.aperture_fstop = stop
        scene.objects["Door"].hide_render = name in {"macro","gate","arm"}
        scene.objects["Wall"].hide_render = eye[2] < -4.82
        scene.objects["Port"].hide_render = eye[0] > 6.39
        volume.hide_render = dust.hide_render = name in {"screen","shutter","lens","iris","arm"}
        gain.inputs[1].default_value = .68 if name=="beam" else 1.29
        scene.objects["Zoom"].hide_render = name in {"iris","arm"}
        scene.objects["Cell"].hide_render = name=="arm"
        scene.objects["Shutter sheen"].hide_render = name!="shutter"
        for key in ["Prime","Focus","IrisPlate","IrisRing",*[f"Leaf{i:02}" for i in range(10)]]:
            scene.objects[key].hide_render = name=="arm"
        for key in ["Hood","Condenser","Casting","Switch","Switchboard","Controls","Ammeter","Needle"]:
            if key in scene.objects:
                scene.objects[key].hide_render = name=="shutter"
        if capture:
            capture(name)
        else:
            scene.render.filepath = str(folder / f"projector-{name}.png")
            bpy.ops.render.render(write_still=True)
