"""Photograph six original light stages in linear radiance at the object centre.

blender -b --factory-startup -t 16 --python-exit-code 1 -P scripts/studios.py -- --out /tmp/studios
"""
import argparse
import math
from pathlib import Path
import sys
import tempfile
import bpy
from mathutils import Vector
import numpy as np

# Dimensions and locations are expressed in the same Y-up display units as the studies.
def point(p):
    return Vector((p[0], -p[2], p[1]))


def matte(col):
    key = str(col)
    if key not in finishes:
        mat = bpy.data.materials.new('Card ' + key)
        mat.use_nodes = True
        tree = mat.node_tree
        tree.nodes.clear()
        bsdf = tree.nodes.new('ShaderNodeBsdfDiffuse')
        bsdf.inputs['Color'].default_value = (*col, 1)
        tree.links.new(bsdf.outputs[0], tree.nodes.new('ShaderNodeOutputMaterial').inputs[0])
        finishes[key] = mat
    return finishes[key]


def plane(name, p, size, mat, aim=(0, 0, 0), roll=0):
    bpy.ops.mesh.primitive_plane_add(size=1, location=point(p))
    obj = bpy.context.object
    obj.name = name
    obj.scale = (*size, 1)
    obj.rotation_euler = (point(aim) - obj.location).to_track_quat('Z', 'Y').to_euler()
    obj.rotation_euler.rotate_axis('Z', math.radians(roll))
    obj.data.materials.append(mat)
    return obj


def scrim(p, size, color, power, roll=0, falloff=.76):
    # A feathered head behind the diffusion cloth. A black strip just off the
    # long edge provides a sharp dark-to-bright turn on specular surfaces.
    mat = bpy.data.materials.new('Silk diffusion')
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    coords = nt.nodes.new('ShaderNodeTexCoord')
    xy = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coords.outputs['UV'], xy.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.interpolation = 'B_SPLINE'
    for i, (position, t) in enumerate([(0, .09), (1, .02), (.2, 1), (.38, .9), (.78, .23)]):
        item = ramp.color_ramp.elements[i] if i < 2 else ramp.color_ramp.elements.new(position)
        item.position = position
        item.color = (*[v * (1 - (1 - t) * falloff) for v in color], 1)
    nt.links.new(xy.outputs[0], ramp.inputs[0])
    emitter = nt.nodes.new('ShaderNodeEmission')
    nt.links.new(ramp.outputs[0], emitter.inputs['Color'])
    emitter.inputs['Strength'].default_value = power
    nt.links.new(emitter.outputs[0], nt.nodes.new('ShaderNodeOutputMaterial').inputs[0])
    obj = plane('Silk', p, size, mat, roll=roll)
    obj.location *= 1.02
    flag = plane('Flag', p, (size[0] * .18, size[1] * 1.06), matte((.006, .007, .009)), roll=roll)
    flag.location += flag.rotation_euler.to_matrix() @ Vector((size[0] * .612, 0, 0))


def studio(piece):
    cool = (.71, .85, 1)
    daylight = (.95, .98, 1)
    straw = (1, .77, .54)
    warm = (1, .91, .79)
    frost = (.49, .69, 1)
    amber = (1, .47, .22)
    # Floor, ceiling and walls provide a second and third bounce. No ambient source.
    wall, ground = {
        'turbofan': ((.31, .36, .42), (.26, .27, .29)),
        'v12': ((.06, .054, .052), (.07, .068, .066)),
        'tourbillon': ((.085, .101, .143), (.115, .098, .098)),
        'projector': ((.082, .135, .099), (.235, .105, .048)),
        'loom': ((.26, .21, .154), (.26, .13, .067)),
        'hummingbird': ((.12, .125, .11), (.145, .107, .09)),
    }[piece]
    for p in [(0, 0, 10), (0, 0, -10), (-10, 0, 0), (10, 0, 0), (0, 10, 0)]:
        plane('Return', p, (21, 21), matte(wall))
    plane('Floor', (0, -6.1, 0), (28, 28), matte(ground))
    if piece == 'turbofan':
        for x in [-5, 0, 5]:
            for z in [-5, 0, 5]:
                scrim((x, 8, z), (.68, 4.3), daylight, 9, 15, .31)
        for z in [-6, -3, 0, 3, 6]:
            scrim((-8, 2.4, z), (2.37, 3.1), frost, 5.5, 0, .4)
        scrim((4.1, 2.3, 6), (1.34, 7), daylight, 12, -16)
        scrim((-4, 1.1, 7), (1.85, 6), cool, 6.2, 10)
        scrim((7, -.2, -2), (.64, 6.3), straw, 4.5, -4)
        scrim((-.5, 3, 7.5), (5.8, .43), daylight, 13, -13)
        plane('Hangar door', (0, -.5, -7), (14, 9), matte((.22, .27, .3)))
        for x in range(-6, 7, 2):
            plane('Frame', (x, 0, -6.8), (.09, 11), matte((.02, .025, .03)))
        plane('Negative fill', (0, -.4, 5.2), (3.7, 3.3), matte((.018, .018, .02)))
    elif piece == 'v12':
        scrim((-5, 5, 3), (3.7, 8), daylight, 10, -28)
        scrim((5.7, 1, 4), (.95, 8), warm, 9, 7)
        scrim((-.5, 8, -1), (2, 10), daylight, 9.5, 24)
        scrim((5, 2.6, -4), (1, 8), (1, .145, .09), 6.3, -4)
        scrim((-2, 1, -5), (.65, 8), cool, 11, -72)
        scrim((-6, -.65, -1), (1.15, 4.7), warm, 3.3, 4)
        scrim((0, -2.4, 6), (8, .72), cool, 3)
        plane('White card', (6, -.5, -.8), (4.8, 3.1), matte((.6, .6, .6)))
    elif piece == 'tourbillon':
        scrim((-4, 4.5, 4), (4.4, 8.3), daylight, 8.5, 25)
        scrim((4, .8, 5.4), (1.5, 8.7), warm, 9, -23)
        scrim((1, 6, -3), (2.8, 9.1), cool, 8.7, 30)
        scrim((5, -2, -4), (2, 5.8), straw, 6.5, -12)
        scrim((-5.7, -.5, -2), (.9, 6.7), frost, 5, -4)
        scrim((-.2, -2.5, 5), (1.9, 7.2), straw, 4.4, 54)
        scrim((0, .5, -6), (3.2, 7.2), daylight, 2, 41)
        scrim((-.75, .8, 7), (1.7, 5), warm, 2.7, -26)
        plane('Overhead flag', (0, 5, 0), (3.6, 8), matte((.025, .025, .032)), roll=25)
    elif piece == 'projector':
        scrim((-3, 4, 3), (3.8, 5.8), warm, 6, 15)
        scrim((1.5, 5, -4), (2.8, 5.2), cool, 7, -10)
        scrim((5, .5, 2), (1.4, 6.4), straw, 6.8, -12)
        scrim((-5.5, .3, -1), (1.8, 5), amber, 5.8, -15)
        scrim((.45, -1, 7), (4.9, 1.5), straw, 3)
        scrim((-.2, -.1, -6), (3.5, 1.75), frost, 3.2)
        plane('Bounce board', (3.5, -.6, 5), (3, 4), matte((.48, .44, .42)))
    elif piece == 'loom':
        for z in [-5.4, -3.6, -1.8, 0, 1.8, 3.6, 5.4]:
            scrim((-7, 3, z), (1.55, 5.6), warm, 8, 0, .4)
            plane('Mullion', (-6.9, 2.8, z), (1.6, .105), matte((.053, .026, .01)))
        scrim((5, 3, -3.5), (2.5, 5.3), straw, 6, -15)
        scrim((1, 6, 4), (2.2, 7), daylight, 5, 17)
        scrim((4.5, -.2, 5), (2, 5), cool, 2.6)
        plane('Window return', (6.5, -.5, 0), (5, 8), matte((.38, .32, .24)))
    else:
        scrim((-5, 3, 3), (3.1, 7.6), warm, 8.2, 20)
        scrim((4, 2, 4), (2, 6.7), daylight, 7, -26)
        scrim((4, 1, -4), (3.3, 6.1), (.38, .76, 1), 6, 17)
        scrim((-4.5, 1, -5), (1, 7.8), straw, 10, -11)
        scrim((1, 7, 1), (1.5, 8), warm, 8.6, -20)
        scrim((-.5, -.8, 6), (5.2, .85), straw, 4.6, 17)
        scrim((-.5, 2, -7), (1.3, 2.4), warm, 7, -23)
        plane('Garden return', (-6, -1, 1), (4, 5.5), matte((.08, .22, .16)))


def render(piece, args):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    finishes.clear()
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 3
    scene.cycles.samples = args.samples
    scene.cycles.use_denoising = True
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.seed = 73
    scene.world = bpy.data.worlds.new('Stage')
    scene.world.color = (0, 0, 0)
    studio(piece)
    bpy.ops.object.camera_add(location=(0, 0, 0))
    lens = scene.camera = bpy.context.object
    lens.rotation_euler = point((1, 0, 0)).to_track_quat('-Z', 'Y').to_euler()
    lens.data.type = 'PANO'
    lens.data.panorama_type = 'EQUIRECTANGULAR'
    scene.render.resolution_x = args.width
    scene.render.resolution_y = args.width // 2
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'OPEN_EXR'
    scene.render.image_settings.color_depth = '16'
    scene.render.image_settings.color_mode = 'RGB'
    args.out.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory() as folder:
        scene.render.filepath = str(Path(folder) / 'probe.exr')
        bpy.ops.render.render(write_still=True)
        raw = bpy.data.images.load(scene.render.filepath)
        data = np.empty(args.width * args.width * 2, dtype='f')
        raw.pixels.foreach_get(data)
        rgb = data.reshape(-1, args.width, 4)[:, :, :3]
        # Keep the angular boundaries while suppressing small Monte Carlo differences
        # in large uniform reflectors. Rounding varies over the dynamic range.
        # Smooth only indirect radiance. Repeated binomial filtering of the
        # dark pixels removes noise without smearing emission across a flag.
        field = rgb.copy()
        keep = (np.max(field, axis=2, keepdims=True) < .6)
        for axis in (0, 1, 0, 1, 0, 1):
            left, right = np.roll(field, 1, axis=axis), np.roll(field, -1, axis=axis)
            mask = keep & (np.max(abs(left - right), axis=2, keepdims=True) < .016)
            field[:] = np.where(mask, .5 * field + .25 * (left + right), field)
        rgb[:] = field
        exponent = np.frexp(np.max(rgb, axis=2, keepdims=True))[1]
        quantum = np.exp2(exponent - 6)
        rgb[:] = np.clip(np.rint(rgb / quantum) * quantum, 0, 32)
        print(piece, 'mean', rgb.mean((0, 1)), 'maximum', rgb.max())
        raw.pixels.foreach_set(data)
        raw.filepath_raw = str(args.out / (piece + '.hdr'))
        raw.file_format = 'HDR'
        raw.save()


finishes = {}
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--piece', default='turbofan,v12,tourbillon,projector,loom,hummingbird')
parser.add_argument('--width', type=int, default=1024)
parser.add_argument('--samples', type=int, default=96)
params = parser.parse_args(sys.argv[sys.argv.index('--') + 1:])
for name in params.piece.split(','):
    render(name, params)
