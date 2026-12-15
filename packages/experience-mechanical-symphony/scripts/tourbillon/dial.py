"""Champlevé chapter ring, applied indices, small seconds and reserve sector."""

from math import pi, tau, sin, cos

from atelier import (
    AXES, origin, mesh, plate, ring, screw, disk, stroke, sh,
    box, turn, Polygon, path, polar, sector, translate, round_corners,
)
from engraving import inscription


def scale_marks(parent, name, center, outer, z, count, major, minor, width, height):
    bars = []
    for n in range(count):
        radius = width * (.85 if n % 5 else 1.6)
        size = minor if n % 5 else major
        point = box(-radius, outer - size, radius, outer)
        bars.append(translate(turn(point, -n * tau / count), *center))
    plate(parent, name, "Gold", sh.union_all(bars), z, z + height)


def baton(angle, inner, outer, base, height, width):
    # Four hand-cut facets carry an actual ridge, remaining legible at grazing angles.
    vertices, faces, palette = [], [], []
    for x, y in ((0, inner), (width, inner + .019), (1.27*width, outer),
                 (-1.27*width, outer), (-width, inner + .019)):
        vertices.append((x*cos(angle) - y*sin(angle), x*sin(angle) + y*cos(angle), base))
    for y in (inner+.031, outer-.016):
        vertices.append((-y*sin(angle), y*cos(angle), base+height))
    faces = [(4, 3, 2, 1, 0), (0, 1, 5), (1, 2, 6, 5), (2, 3, 6), (3, 4, 5, 6), (4, 0, 5)]
    palette = ["Gilt", "Rose", "Index", "Gilt", "Gold", "Index"]
    mesh("Dial", "Faceted hour baton", palette, vertices, faces, sharp=0)
    if outer-inner > .10:
        pin = box(-width*.17, inner+.038, width*.17, outer-.029)
        plate("Dial", "Ceramic hour inlay", "Inlay", turn(pin, angle), base+height*.77,
              base+height+.0012, .001)


def chapter():
    p = "Dial"
    cage = AXES["Carriage"]
    aperture = disk(cage, .694, 144)
    ground = disk(origin, 1.754, 224) - disk(origin, 1.392, 184)
    plate(p, "Enamel chapter", "Enamel", ground - aperture, .294, .334, .007, "Rose")
    plate(p, "Inward case fillet", "Rose",
          disk(origin, 1.413, 192) - disk(origin, 1.389, 192) - aperture,
          .331, .342, .0028)
    for r, width in ((1.646, .0056), (1.735, .0068), (1.746, .006)):
        ring(p, "Minute track", "Gold", origin, r, r+width, .334, .341, .0018, 192)
    scale_marks(p, "Minute ladder", origin, 1.732, .334, 60, .073, .049, .0051, .005)
    subdivisions = [translate(box(-.0024, -.009, .0024, .009), *polar(1.687, (i+.5)*tau/60))
                    for i in range(60)]
    plate(p, "Half-minute dots", "Inlay", sh.union_all(subdivisions), .334, .337)
    for i in range(12):
        angle = -i * tau / 12
        if not i:
            for a in (-.032, .032):
                baton(a, 1.387, 1.626, .334, .058, .029)
        else:
            baton(angle, 1.560 if i == 6 else 1.404 if i % 3 else 1.386,
                  1.626, .334, .052, .04 if i % 3 else .053)
    frame = sector(origin, 1.089, 1.433, pi/2 - .475, pi/2 + .475, 64)
    plaque = round_corners(frame, .064)
    plate(p, "Arched signature", "Enamel", plaque, .274, .326, .009, "Rose")
    border = plaque.buffer(-.019) - plaque.buffer(-.025)
    plate(p, "Signature fillet", "Rose", border, .326, .329)
    plate(p, "Maker's line", "Index", inscription("OPUS", .148, (0, 1.255), .304, 1.255), .326, .334, .0009)
    for x in (-1, 1):
        screw(p, (x*.487, 1.168), .326, .022, x*.4)
    # A separate countersunk register is set into the chapter at six o'clock.
    ring(p, "Seconds counter", "Enamel", cage, .601, .692, .230, .245, .004, 128)
    ring(p, "Seconds rack", "Rose", cage, .60, .611, .244, .253, .002, 128)
    ring(p, "Seconds rim", "Rose", cage, .676, .695, .244, .258, .004, 128)
    scale_marks(p, "Sixty beat marks", cage, .671, .245, 60, .049, .022, .0036, .004)
    for a in (0, pi, pi/2, 3*pi/2):
        center = polar(.645, a, cage)
        ring(p, "Quarter punctum", "Blue", center, 0, .013, .25, .254, .001, 16)


def reserve():
    p = "Dial"
    center = AXES["Reserve"]
    first = -2.09
    last = .855
    aperture = sector(center, .167, .348, first-.169, last+.157, 64)
    register = aperture | disk(center, .068) | stroke([center, polar(.3, -.63, center)], .115)
    register = round_corners(register, .025) - disk(center, .032, 32)
    plate(p, "Recessed reserve fan", "Enamel", register, .266, .286, .005, "Rose")
    rail = sector(center, .312, .318, first, last, 64)
    plate(p, "Reserve scale", "Gold", rail, .286, .289)
    marks = []
    for n in range(17):
        a = first + (last-first)*n / 16
        marks.append(stroke([polar(.261 if n % 4 == 0 else .282, a, center),
                             polar(.307, a, center)], .0049 if n % 4 else .0071, 2, cap="flat"))
    plate(p, "Reserve marks", "Gold", sh.union_all(marks), .286, .289)
    for value, a in (("0", first), ("24", (first+last)/2), ("48", last)):
        text = inscription(value, .047, polar(.22, a, center), .14)
        plate(p, "Reserve hour count", "Inlay", text, .286, .289)
    plate(p, "Winding reminder", "Corundum", sector(center, .319, .334, first, first+.357, 12),
          .286, .29)
    needle = Polygon([(-.077, -.01), (.071, -.013), (.329, 0), (.071, .013), (-.077, .01)])
    plate("Reserve", "Reserve needle", "Gold", needle | disk(origin, .046, 32), .297, .312, .002, "Rose")
    ring("Reserve", "Gauge spindle", "Steel", origin, 0, .026, -.056, .297, .002, 24)
    screw("Reserve", origin, .312, .024, .34)


def hands():
    for parent, length, width, z, axle in (("Hour", 1.119, .083, .412, .113),
                                            ("Cannon", 1.649, .061, .466, .086)):
        blade = Polygon(path((-.79*width, .036),
                             ((-.67*width, .235*length), (-1.13*width, .321*length), (-width, .51*length)),
                             (-.42*width, .804*length), (0, length),
                             (.42*width, .804*length), (width, .51*length),
                             ((1.13*width, .321*length), (.67*width, .235*length), (.79*width, .036))))
        aperture = Polygon([(0, .155*length), (.5*width, .449*length),
                            (0, .766*length), (-.5*width, .449*length)])
        shape = ((blade | disk(origin, axle)) - aperture) - disk(origin, .043, 32)
        plate(parent, "Polished lance", "Gold", shape, z, z+.029, .0048, "Rose")
        inner = Polygon([(0, .182*length), (.29*width, .449*length),
                         (0, .711*length), (-.29*width, .449*length)])
        plate(parent, "Blue infill", "Blue", aperture, z+.002, z+.021)
        plate(parent, "Ivory spear", "Inlay", inner, z+.021, z+.026)
        ring(parent, "Axle step", "Rose", origin, .043, .765*axle, z+.029, z+.04, .0025, 40)
    ring("Cannon", "Minute post", "Blue", origin, 0, .043, .466, .51, .003, 32)
    ring("Cannon", "Post highlight", "Mirror", origin, 0, .026, .51, .521, .003, 32)
