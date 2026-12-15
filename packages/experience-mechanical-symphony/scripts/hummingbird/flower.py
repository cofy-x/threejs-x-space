"""A mechanical hibiscus with articulated petals and telescoping collars."""

from math import cos, sin, pi, tau
from mathutils import Vector

from jeweller import (
    SPEC, X, Y, Z, O, origin, qx, qy, place, orient, bezel, lathe, rod, tube,
    sphere, stone, patch, fillet, rail, polar,
)


def petal(frame, layer, length, index, lever):
    """Hammer a shallow cup into each blade, with rippled margins and an enamel face."""
    sepals = layer == "calyx"
    inner = layer == "inner"
    width = .086 if sepals else .255 if inner else .337
    variation = .012 * sin(index*2.31)
    def fold(u, v, h):
        crown = max(0, sin(pi*max(.0, u)**(1.22 if sepals else 1.71)))
        span = .009 + width*crown**(.771 if sepals else .594)
        rim = sin(pi*u)**2
        ruffle = (.011 + .009*sin(pi*5*v))*v*v*rim
        vein = cos(7*pi*v - .24*sin(tau*u))
        x = (.052 if sepals else .127)*rim + v*rim*(.027 if sepals else .072)
        x -= (.027 if sepals else .116)*v*v*rim + ruffle
        x += (.0047*vein+.0055*sin(2*tau*u + v))*rim
        x *= min(1, max(0, (u-.22)*6))
        x += .006 - h*.011
        y = u*(length + variation) - .076*v*v*rim
        z = v*span - .021*rim
        return Vector((x, y, z))
    mat = "Verde" if sepals else "Scarlet" if inner else ("Scarlet" if index%2 else "Wine")
    patch(frame, "Sepal" if sepals else "Fluted petal", mat, fold,
          14 if sepals else 26, 6 if sepals else 14,
          edge="Gold", under="Forest" if sepals else "Wine", bevel=not sepals)
    # Gold wire picked out against the red vitreous enamel.
    for side in (-1, 1):
        fillet(frame, "Gilt margin", "Gold", lambda u: fold(u, side*.988, .89),
               .021, .981, .0033 if sepals else .0045, 23)
    fillet(frame, "Relief vein", "Champagne", lambda u: fold(u, 0, 1.1),
           .012, .91, .0041, 19)
    if not sepals:
        for side in (-1, 1):
            for j in (1, 2):
                def vein(s):
                    v = side * (.04 + (.813 if j == 1 else .544)*s)
                    return fold(.038 + .083*j + (.536+.032*j)*s, v, 1.14)
                fillet(frame, "Vein", "Gold", vein, .011, 1, .0021, 18)
        for i in range(4):
            u = .612 + .072*i
            point = fold(u, .827, 1.05)
            sphere(frame, "Enamel drop", "Corundum", point, .0112-.0011*i, 9, 6)
    bezel(frame, "Hinge", "Gold", O, .01, .031, -.038, .038, .0034, 16)
    bezel(frame, "Hinge axle", "Mirror", O, 0, .0095, -.049, .049, .001, 16)
    # The underside yoke receives a rigid stay from the sliding collar.
    rod(frame, "Underside rib", "Gold", (.009, 0, 0), (.009, lever, 0), .007, 10)
    bezel(frame, "Follower eye", "Gold", (0, lever, 0), 0, .014, -.022, .022, .002, 16)


def collars(data):
    for key in ("outer", "inner", "calyx"):
        count, radius, y, length, lever, stay = SPEC["flower"][key]
        group = key + "Collar"
        bore = {"outer": .05, "inner": .041, "calyx": .061}[key]
        bezel(group, "Sliding cam collar", "Gold", O, bore, radius+.008, -.012, .012, .004, 44, Y)
        bezel(group, "Return groove", "Blue", O, bore, radius+.009, -.003, .003, .0012, 44, Y)
        bezel("Flower", "Flower rotor", "Brass", (0, y, 0), .033, radius-.016,
              -.013, .013, .004, 44, Y)
        for i in range(count):
            name = key+str(i)
            azimuth = tau*(i+(.5 if key == "outer" else 0))/count
            point = qy(azimuth) @ Vector((radius, 0, 0))
            sphere(group, "Link wrist", "Champagne", point, .016, 10, 5)
            rod(name+"Stay", "Opening stay", "Gold", O, Y, .0062, 9)
            rod("Flower", "Hinge tongue", "Gold", point*.653 + Y*y, point + Y*y, .014, 10)
            petal(name, key, length, i, lever)

    # Telescoping sleeves connect the three cranks through the curved stem.
    for lo, hi, width, bore, material in [
        (-.456, .063, .038, .023, "Gold"),
        (-.371, -.119, .049, .039, "Blue"),
        (-.413, -.251, .06, .05, "Gold"),
    ]:
        bezel("Flower", "Piston sleeve", material, O, bore, width, lo, hi, .002, 28, Y)
    rail("Flower", "Closing spring", "Mirror",
         lambda u: (.062*sin(16*tau*u), -.405+.135*u, .062*cos(16*tau*u)),
         .0028, 224, 6)


def pistil():
    group = "Flower"
    # The central polished pearl is the geometric contact for the bill tip.
    data = SPEC["flower"]
    reach = data["reach"]
    profile = [(.026, -.08), (.039, .09), (.025, .177), (.019, .363),
               (.017, .448), (.012, reach), (0, reach), (0, -.08)]
    place(lathe(group, "Style", "Gold", profile, 28), O, qx(-pi/2))
    sphere(group, "Contact pearl", "Champagne", (0, reach, 0), data["pearl"], 20, 10)
    for i in range(5):
        a = i*tau/5
        root = Vector((0, reach-.115, 0))
        apex = Vector((cos(a)*.042, reach-.026, sin(a)*.042))
        rod(group, "Stigma", "Champagne", root, apex, .0045, 8)
        sphere(group, "Stigma cup", "Corundum", apex, .0137, 10, 6)
    for i in range(30):
        a = i * tau * .38196601125
        base = .215 + .178*i/29
        start = Vector((.018*cos(a), base, .018*sin(a)))
        foot = start+Vector((.022*cos(a), .034, .022*sin(a)))
        end = foot+Vector((.022*cos(a+.42), .011, .022*sin(a+.42)))
        tube(group, "Filament", "Champagne", [start, foot, end], .0031, 6)
        stone(group, "Anther", "Amber", end, .0134, (end-foot).normalized(), 8, a)
    # A scroll of small enamel cups shields the roots of the filaments.
    for i in range(9):
        a = i*tau/9
        direction = qy(a) @ X
        start = direction*.03+Y*.06
        end = direction*.086+Y*.155
        sphere(group, "Throat", "Wine", (start+end)*.5, .024,
               12, 6, (1.17, 1, 3.29), orient(end-start))


def leaf(group, root, direction, normal, width):
    """Veined leaves pressed in opposing dies."""
    ray = Vector(direction)
    normal = Vector(normal).normalized()
    across = ray.cross(normal).normalized()
    normal = across.cross(ray).normalized()
    def shape(u, v, h):
        t = max(0, sin(pi*u))
        spread = width * (.035 + t**.74)
        relief = .074*t + .028*t*(1-abs(v)) + .0032*cos(13*pi*u)*t*v*v
        return root + ray*u + normal*(relief + h*.011) + across*(v*spread+.024*t)
    patch(group, "Enamel leaf", "Verde", shape, 24, 8, "Gold", under="Forest", bevel=True)
    fillet(group, "Leaf midrib", "Gold", lambda u: shape(u, 0, 1.11), .01, .972, .0055, 22)
    for sign in (-1, 1):
        fillet(group, "Leaf rim", "Gold", lambda u: shape(u, sign, .95), .013, .985, .0031, 24)
        for j in range(5):
            fillet(group, "Side vein", "Brass",
                   lambda u: shape(.132+.122*j+.21*u, sign*u**.867, 1.05), 0, .928, .002, 7, 5)


def stem(data):
    group = "Branch"
    top = Vector(data["flowerBase"])
    axis = Vector(data["flowerAxis"])
    base = Vector((1.361, -.449, -.464))
    last = top-axis*.438
    b = base + Vector((0, .617, .117))
    c = last - axis*.39
    def line(u):
        return (1-u)**3*base + 3*(1-u)**2*u*b + 3*(1-u)*u*u*c + u**3*last
    rail(group, "Green stem", "Forest", line, .051, 42, 16)
    for phase in range(3):
        def spiral(u):
            tangent = (line(min(1, u+.001)) - line(max(0, u-.001))).normalized()
            normal = tangent.cross(Z).normalized()
            angle = phase*tau/3+u*tau*1.17
            return line(u)+.051*(cos(angle)*normal + sin(angle)*tangent.cross(normal))
        rail(group, "Wirework", "Gold", spiral, .0055, 54, 7)
    for u in (.16, .34, .71, .94):
        bezel(group, "Node", "Gold", line(u), .042, .065, -.012, .012,
              .003, 20, line(u+.001)-line(u))
    bezel(group, "Flower stem bush", "Gold", last, .034, .076, -.043, .041, .009, 32, axis)
    for z0, z1, radius, mat in ((0, .063, .144, "Gold"), (.063, .089, .121, "Brass"),
                                  (.089, .198, .09, "Verde"), (.184, .209, .098, "Champagne")):
        bezel(group, "Flower stem shoe", mat, base, .037, radius, z0, z1, .005, 32, Y)
    leaf(group, line(.34), (-.796, .173, .245), (.1, .81, .82), .132)
    leaf(group, line(.54), (.507, .438, .196), (-.4, .57, .835), .132)
    leaf(group, line(.65), (-.204, .328, -.539), (.2, .743, .573), .098)


def build(data):
    stem(data)
    collars(data)
    pistil()
