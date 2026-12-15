"""Stepped gold case, fluted winding button, sapphire, leather and clasp."""

from math import pi, sin, cos, tau, exp
import bmesh
import bpy
from mathutils import Vector

from atelier import (
    origin, lathe, plate, ring, screw, mesh, tube, path, box, Polygon,
    sh, polar, round_corners,
)
from engraving import inscription, oval


def middle():
    # Cut the stem passage through the nested case, flutes and inner plate.
    cutter = ring("Case", "Bore tool", "Black", origin, 0, .083, 1.535, 2.22, 0, 32, axis="X")
    shell = lathe("Case", "Brushed case middle", "Case",
                  [(1.75, -.39), (1.94, -.39), (1.965, -.385), (1.972, -.35),
                   (1.968, -.304), (1.964, -.254), (1.968, -.185), (1.963, .145),
                   (1.97, .202), (1.974, .258), (1.956, .284), (1.727, .284),
                   (1.727, -.167), (1.75, -.353)], 192)
    band = lathe("Case", "Fluted waist", "Rose",
                 [(1.968, -.159), (1.993, -.134), (1.997, -.115),
                  (1.997, .115), (1.993, .134), (1.968, .159), (1.961, .153), (1.961, -.153)],
                 576, pattern=lambda i, j, r, _: r+.009*(1-cos(j*pi/2)) if i in (2, 3) else r)
    for obj in (shell, band, bpy.data.objects["Pearled mainplate"]):
        modifier = obj.modifiers.new("Winding stem", "BOOLEAN")
        modifier.object = cutter
        modifier.operation = "DIFFERENCE"
        modifier.solver = "EXACT"
    cutter.hide_render = True
    cutter.hide_set(True)
    cutter.display_type = "WIRE"
    cutter["tool"] = True
    pocket = ring("Case", "Clutch tool", "Black", origin, 0, .115, 1.267, 1.455, 0, 32, axis="X")
    modifier = bpy.data.objects["Pearled mainplate"].modifiers.new("Clutch pocket", "BOOLEAN")
    modifier.object = pocket
    modifier.operation = "DIFFERENCE"
    modifier.solver = "EXACT"
    pocket.hide_render = True
    pocket.hide_set(True)
    pocket.display_type = "WIRE"
    pocket["tool"] = True
    for side in (-1, 1):
        z = side * .213
        lathe("Case", "Protective lip", "Rose",
              [(1.966, z-.027), (2.013, z-.029), (2.037, z-.018),
               (2.045, z), (2.037, z+.019), (2.018, z+.027), (1.966, z+.027)], 192)
    ring("Case", "Crown tube", "Steel", origin, .048, .081, 1.694, 2.04, .004, 32, axis="X")
    lathe("Case", "Winding socket", "Rose", [(.104, 1.992), (.147, 2.015),
          (.147, 2.037), (.121, 2.06), (.074, 2.074), (.048, 2.074), (.048, 1.992)], axis="X")


def bezel():
    lathe("Bezel", "Radiused bezel", "Rose",
          [(1.81, .285), (1.946, .285), (1.99, .30), (2.02, .319), (2.029, .343),
           (2.027, .389), (2.021, .406), (2.008, .419), (1.975, .435), (1.965, .455),
           (1.949, .482), (1.925, .509), (1.892, .536), (1.851, .558),
           (1.817, .568), (1.79, .568), (1.784, .561), (1.784, .511),
           (1.804, .504), (1.808, .457), (1.81, .395)], 224)
    lathe("Bezel", "Rehaut", "Case",
          [(1.755, .312), (1.803, .312), (1.803, .486), (1.783, .487),
           (1.773, .47), (1.751, .396), (1.751, .365)], 184)
    ring("Bezel", "Rehaut bead", "Gold", origin, 1.74, 1.751, .379, .403, .005, 176)
    ring("Bezel", "Sapphire seal", "Black", origin, 1.767, 1.783, .488, .516, .003, 192)
    top = [(1.771, .516), (1.778, .528), (1.778, .567), (1.772, .585), (1.754, .6)]
    top += [(r, .674 - .024*r*r) for r in (1.64, 1.48, 1.31, 1.05, .76, .48, .24, 0)]
    top += [(r, .586 - .022*r*r) for r in (0, .31, .6, .94, 1.25, 1.518, 1.718)]
    lathe("Crystal", "Box sapphire", "Crystal", top, 160)


def back():
    lathe("Caseback", "Screw-down caseback", "Rose",
          [(1.645, -.531), (1.657, -.557), (1.685, -.571), (1.817, -.571), (1.878, -.553),
           (1.925, -.532), (1.967, -.497), (1.978, -.474), (1.98, -.428),
           (1.968, -.406), (1.918, -.391), (1.747, -.391),
           (1.743, -.439), (1.672, -.456), (1.645, -.472)], 208)
    ring("Caseback", "Caseback gasket", "Black", origin, 1.623, 1.646, -.531, -.485, .004, 160)
    ring("RearCrystal", "Display back", "Crystal", origin, 0, 1.622, -.547, -.509, .005, 160)
    for i in range(8):
        angle = (i + .5) * tau / 8
        screw("Caseback", polar(1.74, angle), -.571, .042, i*.791 + .39, -1, "Blue")
    for sign, text in ((1, "III"), (-1, "48 H")):
        label = inscription(text, .058, (0, sign*1.746), .27, sign*1.746, True)
        plate("Caseback", "Hallmark", "Black", label, -.573, -.571)


def winding_button():
    p = "Crown"
    ring(p, "Stem", "Mirror", origin, 0, .041, 1.358, 2.195, .006, 36, axis="X")
    ring(p, "Sliding clutch", "Gilt", origin, .041, .058, 1.41, 1.475, .005, 36, axis="X")
    ring(p, "Coupling", "Steel", origin, .041, .051, 1.488, 1.542, .004, 32, axis="X")
    lathe(p, "Fluted onion crown", "Rose",
          [(.046, 2.075), (.189, 2.078), (.227, 2.095), (.258, 2.13),
           (.274, 2.192), (.276, 2.245), (.261, 2.304), (.233, 2.34),
           (.192, 2.362), (.153, 2.37), (.126, 2.356), (0, 2.355),
           (0, 2.194), (.046, 2.194)], 192, axis="X",
          pattern=lambda i, j, r, _: r - (.017 + .017*cos(j*pi/3)) if 2 <= i <= 7 else r)
    ring(p, "Cabochon lip", "Gold", origin, .121, .155, 2.352, 2.385, .006, 80, axis="X")
    lathe(p, "Blue cabochon", "Cabochon",
          [(.116, 2.358), (.124, 2.379), (.118, 2.392), (.092, 2.412),
           (.064, 2.424), (.034, 2.43), (0, 2.432), (0, 2.358)], 64, axis="X")


def lugs():
    for sx in (-1, 1):
        for sy in (-1, 1):
            vertices, faces, finishes = [], [], []
            for i in range(23):
                t = i/22
                left = .92 + .012 * (1 - t)
                right = 1.447 - .393 * t + .144 * t*t
                z = -.018 - .158*t*t
                h = .274 - .064*t - .027*t*t
                if t > .91:
                    h -= .083*((t-.91)/.09)**2
                outline = [(left, -h+.036), (left+.028, -h), (right-.031, -h),
                           (right, -h+.032), (right, h-.089), (right-.085, h),
                           (left+.043, h), (left, h-.047)]
                for j, (x, local) in enumerate(outline):
                    y = 1.602 + .848*t - .267 * (1-t)**2 * (x-left)/(right-left)
                    vertices.append((sx*x, sy*y, z + local))
                    if i:
                        start = (i-1)*8
                        a, b = start + (j-1)%8, start + j
                        faces.append((a, a+8, b+8, b)[::sx*sy])
                        finishes.append("Case" if j in (2, 4) else "Rose")
            faces.extend((tuple(range(8))[::sx*sy], tuple(range(len(vertices)-8, len(vertices)))[::-sx*sy]))
            finishes.extend(("Rose", "Rose"))
            horn = mesh("Case", "Sculpted horn", finishes, vertices, faces)
            center = (sy*2.238, -.119)
            bore = ring("Case", "Horn drill", "Black", center, 0, .047, -1.185, 1.185, 0, 24, axis="X")
            punch = horn.modifiers.new("Spring-bar bore", "BOOLEAN")
            punch.object = bore
            punch.operation = "DIFFERENCE"
            punch.solver = "EXACT"
            bore.display_type = "WIRE"
            bore.hide_render = True
            bore.hide_set(True)
            bore["tool"] = True
            low, high = sorted((sx*1.182, sx*1.198))
            ring("Case", "Pivot hole", "Black", center, 0, .048, low, high, .003, 24, axis="X")
            low, high = sorted((sx*1.195, sx*1.201))
            ring("Case", "Spring pin", "Mirror", center, 0, .037, low, high, .002, 24, axis="X")
        ring("Strap", "Spring bar", "Steel", (sx*2.238, -.119), 0, .046,
             -1.17, 1.17, .003, 32, axis="X")



def strap(sign):
    """Bend a padded, punched strap over its bar and saddle stitch the hems."""
    p = "Strap"
    length = 5.05 if sign == 1 else 7.94
    radius = length / .88
    start = .255

    def width(u):
        return .736 + .17 * exp(-max(0, u)**2 * .257)

    def bend(x, u, z):
        angle = start + u/radius
        y = 2.238 + radius * (sin(angle) - sin(start))
        h = -.119 + radius * (cos(angle) - cos(start))
        return (x*sign, sign*(y + z * sin(angle)), h + z * cos(angle))

    def padding(x, u):
        return (.063 + .057 * exp(-max(u, 0)**2 * .26)) * exp(-(x/(width(u)*.703))**6)

    points = [(width(u), u) for u in (length*i/34 for i in range(35))]
    if sign < 0:
        tip = path(points[-1], ((.652, length+.315), (.26, length+.63), (0, length+.72)))
        points += tip[1:]
    profile = Polygon([(-.904, -.14), (.904, -.14), *points,
                       *((-x, y) for x, y in reversed(points))])
    profile = round_corners(sh.make_valid(profile), .056)
    if sign < 0:
        for j in range(7):
            profile -= oval(0, length-.36-.443*j, .060, .075, 28)
    for finish, name, low, high, bevel in (("Hide", "Padded hide", -.069, .06, .038),
                                            ("Lining", "Saddle lining", -.132, -.069, .016)):
        obj = plate(p, name, finish, profile, low, high, bevel)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        # Cross-sections are cut before bending, preserving the true eyelet walls.
        for axis, cuts in ((1, [length*(j+.25)/19 for j in range(20)]),
                           (0, [(j-8)*.106 + .014 for j in range(17)])):
            normal = Vector((0, 0, 0))
            normal[axis] = 1
            for offset in cuts:
                bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces],
                                       plane_co=offset*normal, plane_no=normal,
                                       dist=.0001)
        for vertex in bm.verts:
            x, u, z = vertex.co
            z += padding(x, u) * max(0, (z+.069)/.129)
            vertex.co = bend(x, u, z)
        bm.to_mesh(obj.data)
        bm.free()
    ring(p, "Leather return", "Hide", (sign*2.238, -.119), .047, .076, -.91, .91, .009, 44, axis="X")
    for side in (-1, 1):
        count = round((length-.20)/.176)
        groove = []
        for j in range(count):
            u = .091 + (length-.21)*j/count
            x = side * (width(u)-.087)
            groove.append(bend(x, u, .057+padding(x, u)))
            points = []
            for k in range(5):
                t = k/4
                offset = x + side*(t-.5)*.02
                v = u + t*.152
                points.append(bend(offset, v, .059 + padding(offset, v) + .019*sin(t*pi)))
            tube(p, "Saddle stitch", "Thread", points, .0093, 6)
        tube(p, "Edge pricking line", "Black", groove, .0102, 6)
    if sign < 0:
        return

    for pos in (length-1.16, length-.59):
        link = box(-.861, -.172, .861, .342) - box(-.754, -.143, .754, .249)
        keeper = plate(p, "Keeper", "Hide", round_corners(link, .012), -.135, .135, .022)
        for v in keeper.data.vertices:
            x, z, du = v.co
            v.co = bend(x, pos-du, z)
    hoop = box(-.928, length-.113, .928, length+.936)
    hoop -= box(-.759, length+.048, .759, length+.767)
    hoop = round_corners(hoop, .066)
    clasp = plate(p, "Pin buckle", "Rose", hoop, -.078, .084, .034)
    for vertex in clasp.data.vertices:
        vertex.co = bend(*vertex.co)
    tube(p, "Tongue", "Rose", [bend(0, length+u, z) for u, z in
                                ((0, .078), (.067, .148), (.204, .154), (.67, .071),
                                 (.771, .09), (.862, .111))], .042, 16)
    lettering = inscription("OPUS", .058, (0, length+.849), .21)
    hallmark = plate(p, "Buckle engraving", "Black", lettering, .085, .09)
    for vertex in hallmark.data.vertices:
        vertex.co = bend(*vertex.co)


def build():
    middle()
    bezel()
    back()
    winding_button()
    lugs()
    strap(1)
    strap(-1)
