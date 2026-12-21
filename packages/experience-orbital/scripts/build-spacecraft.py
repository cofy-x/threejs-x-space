"""Build the articulated ASTRA-02 deep-space probe in Blender and export a web-ready GLB.

Run with Blender 4.2 or newer:
    blender --background --python scripts/build-spacecraft.py -- --output src/assets/astra-probe.glb

The staged functions may also be called through Blender MCP. Only the named
Astra scene is rebuilt; objects in unrelated scenes are never cleared.
"""
from __future__ import annotations

import argparse
import json
import math
from pathlib import Path
from contextlib import contextmanager
import random
import subprocess
import sys
import tempfile

import bpy
from mathutils import Matrix, Vector

SCENE_NAME = "Orbital - Astra 02"
PREFIX = "Astra_"


def xyz(point):
    """Author in runtime coordinates: +Z forward, +Y up; map to Blender Z-up."""
    return Vector((point[0], -point[2], point[1]))


def scene():
    return bpy.data.scenes[SCENE_NAME]


def activate():
    bpy.context.window.scene = scene()


def material(name):
    return bpy.data.materials[PREFIX + name]


def make_material(name, color, metal=0.0, rough=0.4, emission=0.0):
    mat = bpy.data.materials.get(PREFIX + name) or bpy.data.materials.new(PREFIX + name)
    if bpy.app.version < (5, 0):
        mat.use_nodes = True
    mat.diffuse_color = (*color, 1)
    shader = next(node for node in mat.node_tree.nodes if node.type == "BSDF_PRINCIPLED")
    shader.inputs["Base Color"].default_value = (*color, 1)
    shader.inputs["Metallic"].default_value = metal
    shader.inputs["Roughness"].default_value = rough
    shader.inputs["Emission Color"].default_value = (*color, 1)
    shader.inputs["Emission Strength"].default_value = emission
    return mat


def finish_object(obj, name, mat, bevel=0.0, smooth=False):
    obj.name = PREFIX + name
    obj["astra_owned"] = True
    obj["export_mesh"] = True
    obj.data.materials.append(material(mat))
    if bevel:
        modifier = obj.modifiers.new("Manufactured edge radius", "BEVEL")
        modifier.width = bevel
        modifier.segments = 2
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = len(polygon.vertices) <= 4
    elif bevel:
        modifier = obj.modifiers.new("Weighted corner normals", "WEIGHTED_NORMAL")
        modifier.keep_sharp = True
        modifier.weight = 30
    return obj


def box(name, position, dimensions, mat, bevel=0.01):
    bpy.ops.mesh.primitive_cube_add(size=1, location=xyz(position))
    obj = bpy.context.object
    obj.dimensions = (dimensions[0], dimensions[2], dimensions[1])
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish_object(obj, name, mat, bevel)


def rod(name, start, end, radius, mat, radius_end=None, vertices=16):
    a, b = xyz(start), xyz(end)
    direction = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius,
                                  radius2=radius if radius_end is None else radius_end,
                                  depth=direction.length, location=(a + b) * 0.5)
    obj = bpy.context.object
    obj.rotation_euler = direction.to_track_quat("Z", "Y").to_euler()
    return finish_object(obj, name, mat, min(radius * 0.08, 0.005) if radius > .042 else 0, True)


def ring(name, center, normal, radius, thickness, mat, segments=48):
    bpy.ops.mesh.primitive_torus_add(major_segments=segments, minor_segments=6,
                                   location=xyz(center), major_radius=radius,
                                   minor_radius=thickness)
    obj = bpy.context.object
    obj.rotation_euler = xyz(normal).to_track_quat("Z", "Y").to_euler()
    return finish_object(obj, name, mat, smooth=True)


def mesh(name, vertices, faces, mat, bevel=0.0, smooth=False):
    data = bpy.data.meshes.new(PREFIX + name)
    data.from_pydata([xyz(v) for v in vertices], [], faces)
    data.update()
    obj = bpy.data.objects.new(PREFIX + name, data)
    scene().collection.objects.link(obj)
    return finish_object(obj, name, mat, bevel, smooth)


def shell(name, profile, mat):
    # Each station is (forward position, half width, half height, vertical center).
    vertices = []
    for z, hx, hy, cy in profile:
        for x, y in [(hx * .67, hy), (-hx * .67, hy), (-hx, hy * .60),
                     (-hx, -hy * .60), (-hx * .67, -hy), (hx * .67, -hy),
                     (hx, -hy * .60), (hx, hy * .60)]:
            vertices.append((x, y + cy, z))
    faces = []
    for station in range(len(profile) - 1):
        for i in range(8):
            a, b = station * 8 + i, station * 8 + (i + 1) % 8
            faces.append((a, b, b + 8, a + 8))
    faces.extend([tuple(reversed(range(8))), tuple(range(len(vertices) - 8, len(vertices)))])
    obj = mesh(name, vertices, faces, mat, .018)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)
    return obj


@contextmanager
def joint(name, pivot):
    """Parent a set of parts without changing their authored world positions."""
    owned = set(scene().objects)
    node = bpy.data.objects.new(name, None)
    node["astra_owned"] = True
    node["joint"] = True
    node.empty_display_size = .055
    node.location = xyz(pivot)
    scene().collection.objects.link(node)
    bpy.context.view_layer.update()
    yield
    for obj in set(scene().objects) - owned - {node}:
        if not obj.parent:
            obj.parent = node
            obj.matrix_parent_inverse = node.matrix_world.inverted()
    bpy.context.view_layer.update()


def pipe(name, points, radius, mat, sides=6):
    """Extrude a wire with a parallel-transport frame through its bends."""
    vertices, faces = [], []
    axis = None
    for k, p in enumerate(points):
        tangent = (Vector(points[min(k + 1, len(points) - 1)]) - Vector(points[max(0, k - 1)])).normalized()
        axis = tangent.orthogonal().normalized() if axis is None else (axis - tangent * tangent.dot(axis)).normalized()
        other = tangent.cross(axis)
        for i in range(sides):
            angle = i * math.tau / sides
            vertices.append(Vector(p) + radius * (axis * math.cos(angle) + other * math.sin(angle)))
            if k:
                a = (k - 1) * sides + i
                b = (k - 1) * sides + (i + 1) % sides
                faces.append((a, b, b + sides, a + sides))
    return mesh(name, vertices, faces, mat, smooth=True)


def thermal_blankets():
    # Each piece is stitched at the longitudinal rails and retained by three
    # compression hoops. The creases fade out against these clamped edges.
    randomizer = random.Random(20402)
    outline = [Vector((x, y, 0)) for x, y in [
        (.273, .311), (-.273, .311), (-.41, .19), (-.41, -.19),
        (-.273, -.311), (.273, -.311), (.41, -.19), (.41, .19),
    ]]
    for i, start in enumerate(outline):
        end = outline[(i + 1) % 8]
        edge = end - start
        normal = edge.cross(Vector((0, 0, 1))).normalized()
        rod("MLI binding", start + Vector((0, 0, -.54)), start + Vector((0, 0, .486)), .009, "Copper", vertices=8)
        cols = round(edge.length * 43)
        for aft, fore in [(-.542, -.135), (-.13, .212), (.217, .482)]:
            vertices, faces = [], []
            rows = round((fore - aft) * 44)
            folds = [(randomizer.uniform(.05, .95), randomizer.uniform(-.62, .62),
                      randomizer.uniform(.015, .085)) for _ in range(7)]
            for n in range(rows + 1):
                for m in range(cols + 1):
                    u = (m + (randomizer.uniform(-.27, .27) if 0 < m < cols else 0)) / cols
                    v = (n + (randomizer.uniform(-.27, .27) if 0 < n < rows else 0)) / rows
                    lift = .012 + randomizer.uniform(-.0045, .0045)
                    for center, skew, width in folds:
                        d = (u - center + skew * (v - .5) + .035 * math.sin(9 * v + skew)) / width
                        lift += .013 * (math.exp(-d*d) - .44 * math.exp(-.4 * (d - 1.5)**2))
                    pressure = min(1, 11 * min(u, 1-u, v, 1-v))
                    vertices.append(start + edge * u + normal * lift * pressure + Vector((0, 0, aft + v * (fore-aft))))
                    if m and n:
                        k = n * (cols + 1) + m
                        faces.append((k - cols - 2, k - cols - 1, k, k - 1))
            blanket = mesh("Quilted insulation", vertices, faces, "Gold", smooth=True)
            # Tight folds break the reflection locally, with smooth sloping
            # shoulders between the creases.
            for wire in blanket.data.edges:
                a, b = (blanket.data.vertices[index].co for index in wire.vertices)
                wire.use_edge_sharp = abs((a-b).dot(xyz(normal))) > .008
    for z in [-.54, -.132, .214, .48]:
        at = [v + Vector((0, 0, z)) for v in outline]
        pipe("Compression band", at + [at[0]], .011, "Trim")


def nozzle(name, x, y, exit_z, radius):
    # The outside and inside share a continuous rolled exit lip.
    profile = [(.28, .68), (.19, .67), (.106, .79), (.022, 1.), (0, 1.),
               (0, .86), (.064, .75), (.135, .63)]
    vertices, faces = [], []
    steps = 36
    for k, (z, r) in enumerate(profile):
        for i in range(steps):
            a = i * math.tau / steps
            vertices.append((x + radius * r * math.cos(a), y + radius * r * math.sin(a), exit_z + z))
            if k:
                j = (k - 1) * steps + i
                n = (k - 1) * steps + (i + 1) % steps
                faces.append((j, j + steps, n + steps, n))
    mesh(name + " bell", vertices, faces, "Graphite", smooth=True)
    for z, r, mat in [(.008, 1., "Trim"), (.085, .85, "Copper"), (.14, .76, "Trim")]:
        ring(name + " coil", (x, y, exit_z+z), (0, 0, 1), radius * r, .008, mat, 32)
    for i in range(8):
        a = i * math.tau / 8
        dx, dy = math.cos(a) * radius, math.sin(a) * radius
        rod(name + " cooling rib", (x + dx * .97, y + dy * .97, exit_z + .032),
            (x + dx * .68, y + dy * .68, exit_z + .195), .006, "Trim", vertices=6)
    rod(name + " aperture", (x, y, exit_z + .145), (x, y, exit_z + .129), radius * .655, "Ion", vertices=32)


def propulsion():
    with joint("Propulsion", (0, 0, -.56)):
        rod("Inductive coupling", (0, 0, -.59), (0, 0, -.93), .185, "Graphite", .156, 32)
        for z in [-.67, -.71, -.856, -.892]:
            ring("Inductor", (0, 0, z), (0, 0, 1), .178 if z > -.8 else .166, .012, "Gold", 32)
        rod("Thruster shroud", (0, 0, -.722), (0, 0, -.844), .19, "Hull", vertices=32)
        nozzle("Main ion drive", 0, 0, -1.18, .225)
        for x in range(-5, 6):
            y = math.sqrt(.132 ** 2 - (.023 * x) ** 2)
            rod("Extraction grid", (.023*x, -y, -1.057), (.023*x, y, -1.057), .0025, "Trim", vertices=5)
            rod("Extraction grid", (-y, .023*x, -1.063), (y, .023*x, -1.063), .0025, "Trim", vertices=5)
        for s in [-1, 1]:
            x = .402 * s
            box("Trim motor mounting", (x * .86, 0, -.58), (.157, .186, .165), "Graphite")
            rod("Trim motor", (x, 0, -.49), (x, 0, -.74), .11, "Trim", .084, 20)
            ring("Trim motor collar", (x, 0, -.627), (0, 0, 1), .102, .009, "Gold", 24)
            nozzle("Trim engine", x, 0, -.988, .123)
            pipe("Propellant line", [(s*.402, .09, -.644), (s*.357, .15, -.662),
                 (s*.233, .175, -.69), (s*.152, .124, -.745)], .012, "Copper")


def create_core():
    current = bpy.data.scenes.get(SCENE_NAME)
    if current:
        for obj in list(current.objects):
            if obj.get("astra_owned"):
                bpy.data.objects.remove(obj, do_unlink=True)
    else:
        current = bpy.data.scenes.new(SCENE_NAME)
    activate()
    make_material("Hull", (.648, .675, .676), .23, .32)
    make_material("Graphite", (.024, .031, .043), .57, .37)
    make_material("Trim", (.44, .505, .57), .81, .25)
    make_material("Copper", (.55, .211, .053), .76, .33)
    make_material("Gold", (.97, .462, .062), .8, .268)
    make_material("Solar", (.011, .035, .128), .47, .245)
    make_material("SolarAlternate", (.014, .053, .163), .52, .29)
    make_material("Contact", (.107, .158, .22), .52, .41)
    make_material("Glass", (.009, .038, .059), .48, .103)
    make_material("Ion", (.048, .51, .85), .26, .29, .035)
    make_material("Signal", (.985, .421, .062), .28, .27, .06)
    make_material("Imager", (.091, .722, .85), .25, .27, .12)
    shell("Instrument bus", [(-.552, .408, .308, 0), (.486, .408, .308, 0)], "Graphite")
    thermal_blankets()
    for side in [-1, 1]:
        z = -.553 if side < 0 else .495
        shell("Equipment deck", [(z-.046, .422, .316, 0), (z+.046, .422, .316, 0)], "Hull")
        shell("Deck gasket", [(z-.011, .426, .32, 0), (z+.011, .426, .32, 0)], "Graphite")
        for s in [-1, 1]:
            for y in [-.21, .21]:
                rod("Titanium deck bolt", (.247*s, y, z), (.247*s, y, z + .055*side), .0175, "Trim", vertices=6)
            for y in [-.12, .12]:
                x = .41 * s
                rod("RCS manifold", (x, y, z), (x*1.17, y, z), .026, "Graphite", .037, 12)
                ring("RCS rim", (x*1.17, y, z), (1, 0, 0), .035, .004, "Trim", 16)
    propulsion()
    box("Ventral radiator", (0, -.338, 0), (.52, .051, .885), "Graphite", .017)
    for i in range(13):
        box("Thermal louver", (0, -.374, (i - 6)*.065), (.49, .027, .041), "Trim", .003)
    for side in [-1, 1]:
        for i in range(3):
            x = side * (.175 + .038*i)
            pipe("Radiator heat pipe", [(x, -.207, -.55), (x, -.322, -.618), (x, -.397, -.514),
                 (x, -.397, .418), (x, -.33, .553), (x, -.216, .49)], .009, "Copper" if i == 0 else "Trim")
        # Paired cable runs with strain relief at the deck connectors.
        for i in range(3):
            y = .157 + i * .018
            pipe("Harness", [(side*.403, y, -.523), (side*.47, y, -.427), (side*.478, y+.017, -.314),
                 (side*.47, y+.022, -.112), (side*.46, y+.014, .19), (side*.47, y, .352),
                 (side*.399, y-.02, .471)], .009, "Copper" if i == 2 else "Graphite")
        for z in [-.318, -.115, .194]:
            box("Harness clamp", (side * .449, .19, z), (.079, .099, .023), "Trim", .003)
        for z in [-.493, .45]:
            box("Harness terminal", (side * .414, .167, z), (.063, .107, .082), "Graphite", .005)
    return {"scene": current.name, "core_objects": len(current.objects)}


def panel(side, ordinal):
    # One editable cell mesh per material and leaf, rather than hundreds of
    # object datablocks for the printed conductors.
    x = side * (1.08 + ordinal * .8)
    box("Carbon substrate", (x, 0, 0), (.766, .028, .87), "Graphite", .006)
    for s in [-1, 1]:
        box("Frame rail", (x + s*.383, 0, 0), (.017, .042, .892), "Trim", .003)
        box("Longeron", (x, 0, s*.438), (.765, .043, .018), "Trim", .003)
        box("Back stiffener", (x, -.021, s*.197), (.756, .022, .021), "Graphite", .003)
        rod("Diagonal brace", (x-.365, -.024, 0), (x+.365, -.024, s*.424), .009, "Trim", vertices=6)
    cells = {mat: ([], []) for mat in ["Solar", "SolarAlternate", "Contact"]}

    def plate(mat, px, y, pz, w, h, corner):
        vertices, faces = cells[mat]
        x0, x1 = px-w/2, px+w/2
        z0, z1 = pz-h/2, pz+h/2
        perimeter = [(x0, z0), (x0, z1), (x1, z1), (x1, z0)]
        if corner:
            c = corner
            perimeter = [(x0, z0+c), (x0, z1-c), (x0+c, z1), (x1-c, z1),
                         (x1, z1-c), (x1, z0+c), (x1-c, z0), (x0+c, z0)]
        faces.append(tuple(range(len(vertices), len(vertices) + len(perimeter))))
        vertices.extend((u, y, v) for u, v in perimeter)

    for col in range(8):
        for row in range(7):
            px, pz = x + (col - 3.5)*.093, (row - 3)*.121
            name = "SolarAlternate" if (col*3 + row + ordinal) % 5 == 0 else "Solar"
            plate(name, px, .015, pz, .087, .114, .007)
            for dx in [-.021, .021]:
                plate("Contact", px+dx, .016, pz, .0015, .116, 0)
    for mat, (vertices, faces) in cells.items():
        mesh("Cell contacts" if mat == "Contact" else "Photovoltaic cells", vertices, faces, mat)
    for z in [-.318, .318]:
        x0 = 1.48 if ordinal else .68
        box("Deployment latch", (side*(x0+.025), 0, z), (.052, .061, .067), "Copper", .004)
        if not ordinal:
            box("Outboard latch", (side*1.453, -.014, z), (.054, .07, .074), "Copper", .005)
            rod("Elbow bearing", (side*1.48, -.037, z-.056), (side*1.48, -.037, z+.056), .028, "Graphite", vertices=12)
        else:
            box("Tip clamp", (side*2.265, .001, z), (.03, .052, .075), "Hull", .005)


def add_wings():
    activate()
    for s, name in [(-1, "Port"), (1, "Starboard")]:
        box("Shaft mounting", (s*.427, .02, 0), (.075, .193, .199), "Graphite", .014)
        rod("Actuator", (s*.432, .02, 0), (s*.55, .02, 0), .081, "Trim", vertices=20)
        rod("Tracking spindle", (s*.546, .02, 0), (s*.688, .02, 0), .044, "Graphite")
        ring("Axial bearing", (s*.552, .02, 0), (1, 0, 0), .068, .013, "Gold", 24)
        with joint(name, (.68*s, .02, 0)):
            rod("Deployment shaft", (s*.68, .02, -.365), (s*.68, .02, .365), .021, "Graphite")
            for z in [-.318, .318]:
                rod("Yoke", (s*.595, .02, 0), (s*.68, .02, z), .014, "Trim", vertices=8)
            panel(s, 0)
            with joint(name+"Tip", (1.48*s, -.037, 0)):
                panel(s, 1)
    return {"objects_after_wings": len(scene().objects)}


def dish():
    origin = Vector((0, .685, -.258))
    direction = Vector((0, .65, .76)).normalized()
    u = Vector((1, 0, 0))
    v = direction.cross(u).normalized()
    radius, sag = .414, .102
    steps, segments = 9, 48

    def sample(t, angle):
        return origin + radius*t*(u*math.cos(angle) + v*math.sin(angle)) + direction*sag*t*t

    with joint("Dish", (0, .453, -.258)):
        seat = origin - direction*.118
        for s in [-1, 1]:
            rod("Antenna fork", (s*.086, .451, -.258), seat + u*s*.062, .023, "Graphite")
        rod("Elevation bearing", seat-u*.094, seat+u*.094, .039, "Trim")
        rod("Antenna stem", seat, origin-direction*.049, .036, "Graphite")
        # Paraboloid z = r²/4f. Place the horn phase centre at its focus.
        focus = origin + direction * (radius**2 / (4*sag))
        vertices = [origin]
        faces = []
        for j in range(steps):
            for i in range(segments):
                vertices.append(sample((j+1) / steps, i*math.tau/segments))
                a, b = 1 + j*segments + i, 1 + j*segments + (i+1) % segments
                faces.append((a - segments, a, b, b - segments) if j else (0, a, b))
        shell = mesh("High gain reflector", vertices, faces, "Hull", smooth=True)
        shell.modifiers.new("Antenna shell thickness", "SOLIDIFY").thickness = .008
        ring("Reflector edge", origin + direction*sag, direction, radius, .008, "Trim", 48)
        for i in range(12):
            a = i*math.tau/12
            pipe("Reflector back rib", [sample(j/6, a) - direction*.009 for j in range(7)], .006, "Trim")
            if i % 4 == 0:
                p = sample(.939, a)
                rod("Horn brace", p, focus, .006, "Graphite", vertices=8)
                rod("Horn shoe", p-direction*.008, p+direction*.01, .014, "Trim", vertices=8)
        rod("Feed cone", focus-direction*.051, focus, .045, "Copper", .025)
        rod("Waveguide", focus, focus+direction*.069, .026, "Trim")
        rod("Telemetry indicator", focus+direction*.069, focus+direction*.081, .018, "Signal")
        rod("Back flange", origin-direction*.054, origin, .112, "Graphite", .074, 24)
        ring("Flange", origin-direction*.045, direction, .11, .009, "Gold", 24)


def imager():
    rod("Optical platform", (0, 0, .535), (0, 0, .65), .174, "Graphite", .13, 32)
    with joint("CameraHead", (0, 0, .65)):
        box("Instrument enclosure", (0, 0, .756), (.334, .327, .22), "Hull", .036)
        rod("Lens housing", (0, 0, .84), (0, 0, 1.013), .153, "Graphite", .14, 32)
        for z in [.9, .923, .946, 1.015]:
            ring("Lens collar", (0, 0, z), (0, 0, 1), .15 if z < 1 else .135, .008, "Trim", 32)
        rod("Sapphire window", (0, 0, 1.011), (0, 0, 1.021), .106, "Glass", vertices=32)
        ring("Field stop", (0, 0, 1.022), (0, 0, 1), .088, .004, "Graphite", 32)
        rod("Entrance pupil", (0, 0, 1.022), (0, 0, 1.026), .053, "Glass", vertices=24)
        rod("Instrument light", (.115, .115, .858), (.115, .115, .877), .016, "Imager")
    for s in [-1, 1]:
        x = .319*s
        box("Star tracker", (x, 0, .575), (.13, .213, .116), "Graphite", .009)
        for y in [-.052, .052]:
            rod("Tracker shade", (x, y, .63), (x, y, .658), .044, "Trim", vertices=16)
            rod("Tracker glass", (x, y, .657), (x, y, .662), .037, "Glass", vertices=16)


def registry():
    box("Identification plate", (0, .347, .328), (.464, .03, .258), "Hull", .009)
    for text, z, size in [("ASTRA-02", .303, .07), ("DS   /   028      +    RF", .392, .03)]:
        bpy.ops.object.text_add(location=xyz((.057, .363, z)))
        obj = bpy.context.object
        obj.data.body = text
        obj.data.size = size
        obj.data.align_x = "CENTER"
        obj.data.align_y = "CENTER"
        obj.data.extrude = .0003
        obj.data.resolution_u = 2
        bpy.ops.object.convert(target="MESH")
        finish_object(bpy.context.object, "Registry " + text, "Graphite")
    ring("Mission orbit", (-.168, .364, .33), (0, 1, 0), .043, .003, "Copper", 24)
    mesh("Mission star", [(-.168+x, .368, .33+z) for x,z in
         [(0, -.079), (-.012, -.011), (-.036, .001), (-.012, .012),
          (0, .061), (.012, .012), (.036, .001), (.012, -.011)]], [tuple(range(8))], "Graphite")
    for x in [-.212, .212]:
        for z in [.217, .439]:
            rod("Plaque screw", (x, .36, z), (x, .367, z), .008, "Trim", vertices=6)


def add_instruments():
    activate()
    box("Dish platform", (0, .338, -.255), (.291, .047, .379), "Graphite", .015)
    rod("Azimuth motor", (0, .36, -.258), (0, .463, -.258), .119, "Trim", vertices=24)
    ring("Dish azimuth ring", (0, .453, -.258), (0, 1, 0), .117, .01, "Copper", 24)
    dish()
    imager()
    registry()
    for x, h in [(.257, .83), (-.257, .61)]:
        box("Telemetry bracket", (x, .28, -.603), (.051, .07, .138), "Trim", .004)
        rod("Telemetry mast", (x, .283, -.66), (x, h, -.66), .01, "Trim", .006, 8)
        rod("Telemetry cap", (x, h, -.66), (x, h+.032, -.66), .012, "Signal", vertices=8)
        rod("Mast insulator", (x, .307, -.66), (x, .364, -.66), .032, "Graphite", vertices=12)
    return {"objects_after_instruments": len(scene().objects)}


def finalize(output):
    """Batch each rigid assembly while preserving its authored bearing frame."""
    activate()
    joints = [obj for obj in scene().objects if obj.get("joint")]
    models = []
    for parent in [None] + joints:
        objects = [o for o in scene().objects if o.get("export_mesh") and o.parent == parent]
        bpy.ops.object.select_all(action="DESELECT")
        for obj in objects:
            obj.select_set(True)
        bpy.context.view_layer.objects.active = objects[0]
        bpy.ops.object.convert(target="MESH")
        bpy.ops.object.join()
        model = bpy.context.object
        model.name = parent.name + "Assembly" if parent else "AstraProbe"
        model.data.name = model.name
        frame = parent.matrix_world.inverted() if parent else Matrix.Identity(4)
        model.data.transform(frame @ model.matrix_world)
        model.matrix_parent_inverse = Matrix.Identity(4)
        model.matrix_basis = Matrix.Identity(4)
        model.data.validate()
        model.data.update()
        model.data.calc_loop_triangles()
        models.append(model)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in joints + models:
        obj.select_set(True)
    output = Path(output).resolve()
    output.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(output), export_format="GLB", use_selection=True, use_active_scene=True,
                              export_texcoords=False, export_tangents=False,
                              export_yup=True, export_animations=False, export_cameras=False,
                              export_lights=False, export_extras=False, export_materials="EXPORT")
    bounds = [model.matrix_world @ v.co for model in models for v in model.data.vertices]
    report = {"file": output.name, "bytes": output.stat().st_size,
              "triangles": sum(len(model.data.loop_triangles) for model in models),
              "materials": len({slot.material.name for obj in models for slot in obj.material_slots if slot.material}),
              "runtime_dimensions": [round(max(v[i] for v in bounds) - min(v[i] for v in bounds), 4) for i in [0, 2, 1]],
              "forward": "+Z", "up": "+Y"}
    print(json.dumps(report, indent=2))
    return report


def save_editable_source(current, destination):
    """Write a normal one-scene .blend without changing or saving the open file."""
    destination = Path(destination).resolve()
    destination.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        prefix="astra-source-", suffix=".blend", dir=destination.parent, delete=False
    ) as temporary:
        library_path = Path(temporary.name)
    try:
        bpy.data.libraries.write(str(library_path), {current}, fake_user=True, compress=True)
        expression = (
            "import bpy; "
            f"bpy.context.window.scene = bpy.data.scenes[{SCENE_NAME!r}]; "
            f"bpy.ops.wm.save_as_mainfile(filepath={str(destination)!r}, compress=True)"
        )
        subprocess.run(
            [bpy.app.binary_path, "--background", "--factory-startup", str(library_path),
             "--python-expr", expression],
            check=True,
        )
    finally:
        library_path.unlink(missing_ok=True)


def studio(preview=None, blend=None):
    activate()
    current = scene()
    for obj in list(current.objects):
        if obj.get("astra_owned") and not obj.get("export_mesh") and not obj.get("joint"):
            bpy.data.objects.remove(obj, do_unlink=True)
    world = bpy.data.worlds.get(PREFIX + "World") or bpy.data.worlds.new(PREFIX + "World")
    if bpy.app.version < (5, 0):
        world.use_nodes = True
    next(node for node in world.node_tree.nodes if node.type == "BACKGROUND").inputs[0].default_value = (.025, .04, .07, 1)
    next(node for node in world.node_tree.nodes if node.type == "BACKGROUND").inputs[1].default_value = .45
    current.world = world
    for name, location, energy, color, size in [
        ("Key", (1.3, -3.2, 5), 600, (1, .91, .77), 4),
        ("Fill", (-3, -1, 2), 450, (.47, .71, 1), 3),
        ("Rim", (2, 3, 3), 850, (.68, .87, 1), 2.5),
    ]:
        data = bpy.data.lights.new(PREFIX + name, "AREA")
        data.energy, data.color, data.shape, data.size = energy, color, "DISK", size
        obj = bpy.data.objects.new(PREFIX + name, data)
        current.collection.objects.link(obj)
        obj.location = location
        obj.rotation_euler = (-obj.location).to_track_quat("-Z", "Y").to_euler()
        obj["astra_owned"] = True
    camera_data = bpy.data.cameras.new(PREFIX + "Camera")
    camera = bpy.data.objects.new(PREFIX + "Camera", camera_data)
    current.collection.objects.link(camera)
    camera.location = (3.6, -5.5, 3.8)
    camera.rotation_euler = (Vector((0, 0, .14)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 5.23
    camera["astra_owned"] = True
    current.camera = camera
    current.render.engine = "CYCLES"
    current.cycles.samples = 20
    current.render.resolution_x, current.render.resolution_y = 1440, 1080
    current.render.resolution_percentage = 100
    current.render.image_settings.file_format = "PNG"
    current.render.film_transparent = False
    current.view_settings.view_transform = "AgX"
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.type = "MATERIAL"
    if blend:
        # Normalize the isolated scene in another Blender process so the open file and
        # unrelated scenes remain untouched while the archive opens as a normal project.
        save_editable_source(current, blend)
    if preview:
        current.render.filepath = str(Path(preview).resolve())
        bpy.ops.render.render(write_still=True)
    return {"scene": current.name, "camera": camera.name}


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path(__file__).resolve().parents[1] / "src/assets/astra-probe.glb")
    parser.add_argument("--preview", type=Path)
    parser.add_argument("--blend", type=Path)
    options = parser.parse_args(args)
    create_core()
    add_wings()
    add_instruments()
    if options.blend:
        # Preserve separate editable parts and modifiers before the runtime merge.
        studio(blend=options.blend)
    finalize(options.output)
    if options.preview:
        studio(preview=options.preview)


if __name__ == "__main__":
    main()
