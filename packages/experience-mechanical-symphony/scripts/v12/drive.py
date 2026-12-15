"""Shared crankpins, four-valve heads, support-function lobes and timing belts."""

from math import asin, atan2, cos, hypot, pi, radians, sin, sqrt, tau

import bpy
from mathutils import Vector

from machine import D, M, Mesh, attach, spin
from turning import circle, drive, rect, rotate, rz

TILT = radians(D.valveAngle)
CAM_X = D.seatX + D.camDistance * sin(TILT)
CAM_Y = D.seatY + D.camDistance * cos(TILT)
VALVE_Z = 18.5


def circle_arc(x, y, r, a, b, steps):
    return [(x + r*cos(a + (b-a)*i/steps), y + r*sin(a + (b-a)*i/steps)) for i in range(steps + 1)]


def drill(mesh, cutter):
    """Cut the linked piston prototype once, before adding its rings and pin."""
    body = attach(None, "Casting", mesh)
    stamp = attach(None, "Boring bar", cutter)
    mod = body.modifiers.new("Wrist pin", 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = stamp
    mod.solver = 'EXACT'
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.modifier_apply(modifier=mod.name)
    mesh.data = body.data
    mesh.data.set_sharp_from_angle(angle=.7)
    bpy.data.objects.remove(body, do_unlink=True)
    bpy.data.objects.remove(stamp, do_unlink=True)
    bpy.data.meshes.remove(cutter.data)


def piston():
    p = Mesh("Slipper piston")
    profile = [(41.8, -24), (42.7, -23), (42.7, 5), (42.3, 7), (42.3, 9)]
    for y, h in [(10, 3.8), (16.3, 2.5), (21.5, 2.2)]:
        profile += [(42.3, y), (40.3, y), (40.3, y+h), (42.3, y+h)]
    profile += [(42.3, 29), (41.4, 30), (30, 30), (25, 28.8), (21, 28), (0, 28),
                (0, 23), (24, 23), (34, 22), (37, 19), (38.8, 4), (39, -23), (40, -24)]
    p.turn("Cut", (0, 0, 0), profile, "y", 72)
    tool = Mesh("Bore")
    tool.tube("Cut", (0, 0, 0), 11.1, 114, n=40)
    drill(p, tool)
    for x in (-18.5, 18.5):
        for z in (-18.5, 18.5):
            relief = Mesh("Relief")
            relief.tube("Cut", (x, 33, z), 16.5, 8, "y", n=28, bevel=1)
            drill(p, relief)
    hardware = Mesh("Pins and ring pack")
    for y, h, material in [(11.9, 3.5, "Iron"), (17.55, 2.24, "Forged"), (22.6, 1.95, "Steel")]:
        hardware.tube(material, (0, y, 0), 42.85, h, "y", hole=40.35, n=56)
    hardware.tube("Bright", (0, 11.9, 0), 42.94, .66, "y", hole=42.84, n=56)
    hardware.tube("Bright", (0, 0, 0), 10, 82.6, hole=6.5, bevel=.6, n=32)
    for sign in (-1, 1):
        hardware.tube("Alloy", (0, 0, sign*25), 15.8, 29, hole=10.05, bevel=1.2, n=24)
        hardware.tube("Iron", (0, 0, sign*40.1), 11.04, 2.5, hole=10.06, n=28)
        hardware.block("Alloy", (0, 16, sign*22), (24, 17, 16), 4, 1)
    return p, hardware


def rod():
    piece = Mesh("Forged beam")
    r = D.rod
    outline = circle_arc(0, 0, 31.7, 2.27, tau+.872, 27)
    outline += [(16.5, 30), (12, 45), (8.5, r-27), (10, r-15)]
    outline += circle_arc(0, r, 16.5, -.79, pi+.79, 22)
    outline += [(-10, r-15), (-8.5, r-27), (-12, 45), (-16.5, 30)]
    bores = [circle(0, 0, 23.83, 32), circle(0, r, 11.55, 24)]
    piece.plate("Alloy", (0, 0, 0), outline, 7, holes=bores, bevel=.62)
    for sign in (-1, 1):
        at = (0, 0, sign*6.51)
        piece.tube("Cut", at, 31.5, 6, hole=23.85, n=32, bevel=.62)
        piece.tube("Cut", (0, r, sign*6.51), 16.4, 6, hole=11.6, n=24, bevel=.55)
        piece.plate("Cut", (0, 0, 0), [(sign*x, y) for x, y in [
            (6, r-14), (9.8, r-11), (10, r-23), (14.5, 46), (20.0, 24), (15.5, 24),
            (10.8, 41), (6.4, r-23)]], 16, bevel=.68)
        piece.block("Alloy", (sign*29, -6, 0), (10, 23, 16), 2, .85)
        piece.bolt((sign*29, -17.5, 0), 4.4, (0,-1,0))
    piece.tube("Brass", (0, r, 0), 11.5, 19.2, hole=10.15, n=24)
    piece.tube("Steel", (0, 0, 0), 23.8, 19.2, hole=22.61, n=32)
    return piece


def bottom_end(engine):
    crank = Mesh("Three-plane crankshaft")
    for j in range(7):
        z = 300 - j*100
        crank.tube("Cut", (0, 0, z), 27, 28.4, n=40, bevel=.5)
        for end in (-1, 1):
            crank.tube("Forged", (0, 0, z+end*12.2), 28.6, 3.75, n=36)
    crank.tube("Bright", (0, 0, 351.8), 14.5, 77.2, n=36, bevel=.8)
    crank.tube("Cut", (0, 0, -322), 29, 16, n=36, bevel=.8)
    cheeks = circle_arc(0, -1, 68.5, -2.343, -.798, 22)
    cheeks += [(46, -43), (35, -19), (30.5, 7)]
    cheeks += circle_arc(0, D.crank, 28, -.13, pi+.13, 22)
    cheeks += [(-30.5, 7), (-35, -19), (-46, -43)]
    for j in range(6):
        a = radians(-D.halfBank - D.firings[j])
        z = 250 - 100*j
        pin = rz(a) @ Vector((0, D.crank, z))
        crank.tube("Cut", pin, 22.45, 42.5, n=36)
        for side in (-1, 1):
            holes = [circle(30*sin(a)-22*cos(a), -30*cos(a)-22*sin(a), 5.5, 12),
                     circle(30*sin(a)+22*cos(a), -30*cos(a)+22*sin(a), 5.5, 12)]
            crank.plate("Steel", (0, 0, z+side*28.5), rotate(cheeks, a), 14.7, holes=holes, bevel=1.25)
            bore = pin.copy()
            bore.z = z + side*35.9
            crank.tube("Iron", bore, 11, 1.8, hole=5.2, n=16, bevel=.4)
            crank.tube("Forged", bore, 5.1, .5, n=16)
    shaft = attach(engine, "Crank", crank)
    spin(shaft)

    plate = Mesh("Lightened flywheel")
    holes = [rotate(rect(29, 49, 9, 3, y=80), i*tau/10) for i in range(10)]
    plate.plate("Steel", (0, 0, 0), circle(0, 0, 114, 72), 13, holes=holes, bevel=1.5)
    plate.turn("Cut", (0, 0, 0), [(109, -10), (139, -10), (140,-9), (140,10), (138,11),
               (112,11), (109,9)], n=96)
    plate.tube("Forged", (0, 0, 0), 142, 8, hole=139, n=80)
    plate.tube("Bright", (0, 0, -12), 47, 16, hole=18, bevel=1.25, n=48)
    for i in range(96):
        p = rotate([(141,-2.8),(145,-1.65),(145,1.65),(141,2.8)], i*tau/96)
        plate.plate("Steel", (0, 0, 0), p, 8)
    for x, y in circle(0, 0, 33, 10):
        plate.bolt((x, y, -20), 5.6, (0,0,-1))
    for x, y in circle(0, 0, 121, 20):
        plate.bolt((x, y, -10), 3.8, (0,0,-1), mat="Brass")
    flywheel = attach(engine, "Flywheel", plate, (0, 0, -336))
    spin(flywheel)


def cam_profile():
    """Build the tangent envelope p = h n + h' t. h is bucket displacement."""
    outline = []
    half = radians(D.halfLobe)
    k = pi / half
    for i in range(40):
        a = -half + (2*half * i/40)
        h = D.baseCircle + D.lift*(.5 + .5*cos(k*a) + D.harmonic*(1-cos(2*k*a)))
        slope = D.lift*k * (-.5*sin(k*a) + 2*D.harmonic*sin(2*k*a))
        outline.append((h*sin(a) + slope*cos(a), -h*cos(a) + slope*sin(a)))
    for i in range(40):
        a = half + (tau - 2*half) * i/40
        outline.append((D.baseCircle*sin(a), -D.baseCircle*cos(a)))
    return outline


def valves():
    valve = Mesh("Poppet and bucket")
    valve.turn("Cut", (0, 0, 0), [(0, 0), (14.5, 0), (15.5, .7), (15.5, 2),
               (12.5, 4), (8.5, 5.7), (6, 7), (4, 9), (3.4, 12), (3.4, 88), (0, 88)], "y", n=36)
    valve.tube("Brass", (0, 85.5, 0), 13.3, 1.6, "y", hole=3.3, n=16)
    valve.turn("Bright", (0, 90, 0), [(14.1, -4), (15, -3), (15, 3.2), (14, 4),
               (0, 4), (0, -2), (13.5, -2), (13.5, -4)], "y", n=20)

    spring = Mesh("Progressive return spring")
    path = []
    # One close-wound turn at each end seats the spring against the retainer.
    for i in range(97):
        t = i / 96
        angle = t*tau*6
        h = (t - .26*sin(t*tau)/tau) * (D.springLength-2.76) + 1.38
        path.append((10.8*cos(angle), h, 10.8*sin(angle)))
    spring.sweep("Steel", path, 1.38, 8)
    guide = Mesh("Seat and guide")
    guide.tube("Brass", (0, 38, 0), 5.6, 33, "y", hole=3.5, n=14)
    guide.tube("Iron", (0, D.springSeat-1, 0), 13.4, 2, "y", hole=5.7, n=16)
    return valve, spring, guide


def belt_layout():
    length = hypot(CAM_X, CAM_Y)
    low, high = 15, 25
    for _ in range(48):
        r = (low+high) / 2
        tilt = atan2(CAM_X, CAM_Y) + asin(r/length)
        straight = sqrt(length**2 - r*r)
        arc = (pi+2*tilt)*r
        total = 2*(straight+arc+CAM_X) + (pi-2*tilt)*r
        if total > tau*r*D.beltTeeth/D.crankTeeth:
            low = r
        else:
            high = r
    return r, tilt, straight, arc


R, BETA, STRAIGHT, ARC = belt_layout()
PITCH = tau*R/D.crankTeeth


def timing_pose(distance):
    a = STRAIGHT + ARC
    b = a + 2*CAM_X
    end = a+b
    if distance < STRAIGHT or end-STRAIGHT <= distance < end:
        t, s = (distance, 1) if distance < STRAIGHT else (end-distance, -1)
        return s*(R*cos(BETA) + t*sin(BETA)), -R*sin(BETA) + t*cos(BETA), -BETA if s > 0 else pi+BETA
    if a <= distance < b:
        return CAM_X + a-distance, CAM_Y + 2*R, pi/2
    if distance >= end:
        angle = pi+BETA+(distance-end)/R
        return R*cos(angle), R*sin(angle), angle
    angle, side = (-BETA+(distance-STRAIGHT)/(2*R), 1) if distance < a else (pi/2+(distance-b)/(2*R), -1)
    return side*CAM_X+2*R*cos(angle), CAM_Y+2*R*sin(angle), angle


def belt_drivers(lug, i, travel, normal):
    """Share distance and tangent controllers between the two belts."""
    label = f"t{i:03}"
    path = f'["{label}"]'
    shared = label in travel
    if not shared:
        travel[label] = i*PITCH
        normal[label] = timing_pose(i*PITCH)[2]
        d = travel.driver_add(path).driver
        d.expression = f"(({i}+(frame-1)/6)%{D.beltTeeth})*{PITCH}"

    def variables(driver, include_angle=True):
        for name, source in [("s", travel), ("a", normal)][:2 if include_angle else 1]:
            variable = driver.variables.new()
            variable.name = name
            variable.type = 'SINGLE_PROP'
            variable.targets[0].id = source
            variable.targets[0].data_path = path

    # Keep each expression below Blender's 256-byte driver limit.
    u = round(STRAIGHT, 4)
    v = round(STRAIGHT+ARC, 4)
    w = round(STRAIGHT+ARC+2*CAM_X, 4)
    k = round(STRAIGHT+2*ARC+2*CAM_X, 4)
    end = round(2*(STRAIGHT+ARC+CAM_X), 4)
    r = round(R, 5)
    beta = round(BETA, 6)
    if not shared:
        angle = normal.driver_add(path).driver
        variables(angle, False)
        angle.expression = (f"-{beta} if s<{u} else -{beta}+(s-{u})/{2*r:.5f} if s<{v} else "
                            f"pi/2 if s<{w} else pi/2+(s-{w})/{2*r:.5f} if s<{k} else "
                            f"pi+{beta} if s<{end} else pi+{beta}+(s-{end})/{r}")
    turn = lug.driver_add("rotation_euler", 1).driver
    variables(turn)
    turn.expression = "-a"
    x = lug.driver_add("location", 0).driver
    y = lug.driver_add("location", 2).driver
    variables(x)
    variables(y)
    px = round(CAM_X, 4)
    py = round(CAM_Y, 6)
    x.expression = (f"{M}*({r}*cos(a)+(s if s<{u} else s-{end})*sin({beta}) "
                    f"if s<{u} or {k}<=s<{end} else {round(px+v,4)}-s if {v}<=s<{w} else "
                    f"{r}*cos(a) if s>={end} else {2*r:.5f}*cos(a)+({px} if s<{v} else -{px}))")
    y.expression = (f"{M}*({r}*sin(a)+(s if s<{u} else {end}-s)*cos({beta}) "
                    f"if s<{u} or {k}<=s<{end} else {r}*sin(a) if s>={end} else {py}+{2*r:.5f}*sin(a))")


def pulley(large):
    radius = R * (2 if large else 1)
    count = D.crankTeeth * (2 if large else 1)
    gear = Mesh("Timing pulley" if large else "Drive pinion")
    rim = []
    for i in range(count):
        for fraction, height in [(-.29, 0), (-.19, -2.45), (.19, -2.45), (.29, 0)]:
            angle = (i + fraction)*tau/count
            rim.append(((radius+height)*cos(angle), (radius+height)*sin(angle)))
    holes = [circle(0, 0, radius-6, count)]
    gear.plate("Brass", (0, 0, 0), rim, 18, holes=holes)
    if large:
        vents = [rotate(rect(11, 13, 4, 2, y=23.4), i*tau/6) for i in range(6)]
        gear.plate("Forged", (0, 0, 0), circle(0, 0, radius-5.9, count), 9,
                   holes=vents, bevel=.75)
        gear.tube("Cut", (0, 0, 3), 15.3, 12, n=28, bevel=.8, hole=8.6)
        gear.tube("Bright", (0, 0, 8.7), radius-4.15, 1.7, hole=radius-7.3, n=44, bevel=.35)
        for x, y in circle(0, 0, 24.2, 6):
            gear.bolt((x, y, 4.5), 2.95)
        gear.bolt((0, 0, 8.5), 8.25, mat="Honey")
        gear.block("Ivory", (0, 32, 5.75), (1.8, 4.1, 2.45), .5, .31)
    return gear


def belt_body():
    band = Mesh("Toothed timing belt")
    profiles = []
    for offset in (.08, 3.65):
        contour = []
        # Circular sections are sampled densely. Tangents need their end points only.
        for x, y, radius, start, end, count in [
            (CAM_X, CAM_Y, 2*R, -BETA, pi/2, 24),
            (-CAM_X, CAM_Y, 2*R, pi/2, pi+BETA, 24),
            (0, 0, R, pi+BETA, tau-BETA, 26),
        ]:
            contour += circle_arc(x, y, radius+offset, start, end, count)
        profiles.append(contour)
    band.plate("Viton", (0,0,0), profiles[1], 16.1, holes=[profiles[0]], bevel=.22)
    tooth = Mesh("Belt tooth")
    tooth.plate("Viton", (0, 0, 0), [(-2.1,-1),(-.05,-1.48),(.19,-1.48),(.19,1.48),(-.05,1.48),(-2.1,1)], 15.8)
    return band, tooth


def valve_train(engine):
    p, pin = piston()
    conrod = rod()
    valve, spring, guide = valves()
    lobe = Mesh("Harmonic cam lobe")
    lobe.plate("Bright", (0, 0, 0), cam_profile(), 12.4, holes=[circle(0,0,9.85)], bevel=.7)
    gear, pinion = pulley(True), pulley(False)
    band, tooth = belt_body()
    travel = attach(None, "PitchTravel")
    normal = attach(None, "PitchNormal")
    banks = []
    for bank, sign, position in [("A", 1, 346), ("B", -1, 368)]:
        # Rotation origins are on the crank axis at the plane of the pistons.
        offset = sign * D.sideOffset
        frame = attach(engine, f"Bank{bank}", pos=(0, 0, offset), rot=-radians(D.halfBank)*sign)
        banks.append(frame)
        plane = position-offset
        attach(frame, f"Band{bank}", band, (0, 0, plane))
        wheel = attach(frame, f"Pinion{bank}", pinion, (0, 0, plane))
        spin(wheel, initial=-BETA)
        for i in range(D.beltTeeth):
            x, y, angle = timing_pose(i*PITCH)
            lug = attach(frame, f"Tooth{bank}{i:03}", tooth, (x,y,plane), angle)
            belt_drivers(lug, i, travel, normal)
        for s in (-1, 1):
            kind = "I" if sign*s < 0 else "E"
            shaft = Mesh("Chilled camshaft")
            shaft.tube("Steel", (0, 0, (plane-307.9)/2), 9.9, plane+307.9, n=24)
            for j in range(7):
                z = 300-j*100
                shaft.tube("Cut", (0, 0, z), 12, 15.6 if j == 6 else 18, n=24, bevel=.5)
            shaft.tube("Cut", (0, 0, plane-15), 10.78, 14, n=24, bevel=.65)
            shaft.tube("Steel", (0, 0, plane+4.1), 8.56, 8.4, n=24)
            rotor = attach(frame, f"Cam{bank}{kind}", shaft, (s*CAM_X, CAM_Y, 0))
            spin(rotor, .5)
            angle = -BETA-STRAIGHT/(2*R) if s == 1 else pi/2-(STRAIGHT+ARC+2*CAM_X)/(2*R)
            attach(rotor, f"Pulley{bank}{kind}", gear, (0, 0, plane), angle)

            for i in range(6):
                name = f"{bank}{i+1}"
                firing = radians(D.firings[i + (0 if bank == "A" else 6)])
                center = firing + tau + (1 if kind == "I" else -1) * radians(D.nose)
                z = (2.5 - i)*D.pitch
                theta = f"((frame-1)*pi/60-{firing:.10f})"
                if s == 1:
                    piston_body = attach(frame, f"Piston{name}", p, (0, 0, z))
                    attach(piston_body, f"Rings{name}", pin)
                    drive(piston_body, "location", 2, f"{M}*({D.crank}*cos({theta})+sqrt({D.rod}**2-({D.crank}*sin({theta}))**2))")
                    linkage = attach(frame, f"Rod{name}", conrod, (0, 0, z))
                    drive(linkage, "location", 0, f"{-D.crank*M}*sin({theta})")
                    drive(linkage, "location", 2, f"{D.crank*M}*cos({theta})")
                    drive(linkage, "rotation_euler", 1, f"asin({D.crank/D.rod}*sin({theta}))")

                phase = f"((frame-1)*pi/120-{center/2:.9f})"
                arg = f"(min(acos(cos({phase})),{radians(D.halfLobe):.9f})*{180/D.halfLobe:.9f})"
                h = f"{D.lift}*(.5+.5*cos({arg})+{D.harmonic}*(1-cos(2*{arg})))"
                for side, dz in enumerate((-VALVE_Z, VALVE_Z)):
                    key = f"{name}{kind}{side}"
                    attach(rotor, f"Lobe{key}", lobe, (0, 0, z+dz), -s*TILT-center/2)
                    seat = attach(frame, f"Seat{key}", guide, (s*D.seatX, D.seatY, z+dz), -s*TILT)
                    poppet = attach(seat, f"Valve{key}", valve)
                    coil = attach(seat, f"Spring{key}", spring, (0, D.springSeat, 0))
                    drive(poppet, "location", 2, f"-{M}*{h}")
                    drive(coil, "scale", 2, f"1-({h})/{D.springLength}")
    return banks
