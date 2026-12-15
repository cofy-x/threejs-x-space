"""Individual throttle bores, injection rails and paired three-into-one pipes."""

from math import pi, radians, sqrt

import numpy as np
from mathutils import Vector

from machine import D, Mesh, attach
from turning import along, bezier, circle, rect, rounded_route, rz

C = sqrt(3) / 2
INLET = (249/2 - 75*C, 249*C + 75/2, 0)
OUTLET = (249/2 + 75*C, 249*C - 75/2, 0)
MOUTH = 45.55


def trumpets():
    bell = Mesh("Spun bell")
    profile = [(21.0,348),(21.6,375),(22.8,398),(25.8,416),(30.7,430),(35.7,439),
               (39.2,443),(40,445),(39.9,446.7),(39.2,448),(37.7,448.4),(36,447),(34.7,445),
               (30.2,438),(25.4,427),(22.3,414),(20.2,397),(19.2,375),(18.9,348)]
    bell.turn("Bright", (MOUTH,0,0), profile, "y", 52)
    bell.tube("Oxblood", (MOUTH,357,0), 22.8, 7.6, "y", hole=21.14, bevel=.65, n=32)
    bell.tube("Brass", (MOUTH,364.1,0), 21.95, 1.55, "y", hole=21.2, n=32)

    throttle = Mesh("Throttle body")
    throttle.turn("Forged", (MOUTH,0,0),
                  [(22,311),(25,315),(25,343),(27,345),(27,348),(18.9,348),(18.9,311)], "y", 28)
    throttle.tube("Brass", (MOUTH,329,0), 18.75, 1.5, rz(radians(57)) @ along("y"), n=24)
    for s in [-1,1]:
        throttle.tube("Alloy", (MOUTH,329,s*27), 7.8, 14, n=16, bevel=1, hole=4)
        throttle.tube("Brass", (MOUTH,329,s*36), 5.3, 4, n=12, hole=4)
        throttle.block("Alloy", (MOUTH,346,s*28), (17,9,16),3,.7)
        throttle.bolt((MOUTH,350.5,s*29),4,"y")
    x, y, z = INLET
    elbow = bezier((x,y,z), (x-13,y+7.5,z), (MOUTH,262.4,z), (MOUTH,277.4,z), steps=10)
    throttle.sweep("Alloy", elbow+[Vector((MOUTH,311.1,0))], 22, 20, bore=18.8)
    throttle.tube("Viton", (MOUTH,298,0), 23.85, 19, "y", hole=21.9, n=24)
    for y in [291,304]:
        throttle.tube("Cut", (MOUTH,y,0), 24.7, 4, "y", hole=23.7, n=24)
    throttle.tube("Cut", INLET, 24, 6, (-C,.5,0), hole=17.6, n=24)
    jet = Vector((.54, .84, 0))
    throttle.turn("Brass", (59,315,0), [(6,0),(6,17),(8.1,19),(8,31),(5,33),(5,39),(0,39),(0,0)],
                  jet, n=16)
    throttle.tube("Viton", (73,337,0), 8.85, 9, jet, n=16, bevel=.55)
    throttle.tube("Steel", (79.5,347,0), 8.7, 8.5, jet, n=6)
    throttle.block("Ink",(88,331,0),(12,21,10),2,.7)
    return bell, throttle


def fuel_rail():
    pipe = Mesh("Fuel rail")
    pipe.tube("Cut", (MOUTH,329,0), 3.8, 610, n=16)
    pipe.tube("Titanium",(87,359,0),10.7,591,n=24,bevel=.68)
    pipe.tube("Ink",(95,320,0),4.7,567,n=12)
    for i in range(6):
        z = 250-i*100
        pipe.tube("Iron",(87,359,z),12.6,17,n=16,bevel=.85)
        pipe.tube("Brass",(87,359,z),13,5,n=16)
        pipe.sweep("Ink",bezier((91,328,z),(95,316,z),(101,319,z-21),(95,320,z-25),steps=8),2.7,8)
    for z in (-300,0,300):
        pipe.block("Iron",(86,339,z),(9,38,10),2,.8)
        pipe.bolt((90.5,339,z),3.9,"x")
    for s in [-1,1]:
        pipe.tube("Brass",(87,359,s*302),12.7,15,n=6,bevel=1.1)
        pipe.tube("Blue",(87,359,s*315),9.65,13,n=12,bevel=1)
        pipe.tube("Forged",(87,359,s*324),7.3,9,n=16)
    return pipe


def primary(index, n):
    """Bends by station in one bank. Each mouth reaches the drilled port tangentially."""
    x, y, _ = OUTLET
    z = 250 - index*D.pitch
    apex, reach, tangent, turn, target, end = [
        ((311,78,213), 84, 54, 85, (248,-82,118), -108),
        ((267,70,134), 52, 47, 68, (204,-62, 20), -108),
        ((243,56, 38), 38, 42, 54, (246,-34,-64), -108),
        ((344,103,-64),92, 38, 74, (326, 11,-194),-384),
        ((285,100,-168),64,43, 70, (281,-27,-277),-384),
        ((258,125,-263),48,34, 57, (279, 26,-361),-384),
    ][index]
    a,b,c = apex
    u,v,w = target
    points = bezier((x,y,z), (x+C*reach, y-.5*reach, z), (a,b+tangent,c+11), apex,
                    (a,b-tangent,c-11), (u,v,w+turn), target, steps=n)
    return points+[Vector((u,v,end))]


def collector(index):
    path = primary(index*3, 4)
    terminals = [primary(index*3+k, 4)[-1] for k in range(3)]
    center = sum(terminals, Vector()) / 3
    x,y,z = center
    exit_y = -84 if not index else 4
    outlet = (225,exit_y,-444) if not index else (285,exit_y,-510)
    secondary = bezier((x,y,z-57),(x,y,z-(130 if not index else 88)),
                       (outlet[0],exit_y,outlet[2]+43),outlet,steps=13)
    return center, terminals, secondary


def check_runners():
    paths = [primary(i,68) for i in range(6)]
    pipes = [(path, 19.7) for path in paths]
    for j in range(2):
        c, _, second = collector(j)
        pipes.append((second,30.5))
    for i, (path,r) in enumerate(pipes):
        # Sample long, straight collector runs at a comparable density to the bends.
        if i < 6:
            a, b = path[-2:]
            path[-1:] = [a.lerp(b, t/80) for t in range(1,81)]
    for i, (path,r) in enumerate(pipes):
        for j in range(i):
            p, s = pipes[j]
            separation = np.linalg.norm(np.array(path)[:,None,:] - np.array(p)[None,:,:], axis=2)
            clearance = separation.min() - r - s
            if clearance < .5:
                a,b = np.unravel_index(np.argmin(separation),separation.shape)
                raise ValueError(f"Runner {i} at {path[a]} and {j} at {p[b]} overlap by {-clearance:.2f}")


def headers():
    tubes = Mesh("Two three-into-one primaries")
    for i in range(6):
        path = primary(i,15)
        tubes.sweep("Titanium", path, 19.7, 20, bore=17.35)
        start = path[0]
        out = Vector((C, -.5, 0))
        flange = along(out)
        tubes.plate("Cut", start + out*4, rect(77,51,17,4), 8, flange, holes=[circle(0,0,17.7,28)], bevel=1.4)
        for s in [-1,1]:
            tubes.bolt(start + out*8 + Vector((0,0,s*30)), 5.2, flange, head=False)
        tubes.tube("Forged",start+out*9.5,22.7,4,out,hole=19.3,n=26,bevel=.75)
        for k in (2,11,23,29):
            tangent = path[k+1]-path[k-1]
            tubes.turn("Cut" if k in (11,23) else "Honey",path[k],[(19,-1.2),(20.16,-.85),
                       (20.31,.0),(20.16,.85),(19,1.2)],tangent,n=20)
        tubes.tube("Blue",path[2],20.03,5, path[3]-path[1],hole=19.51,n=20)
    for i in range(2):
        c, terminals, secondary = collector(i)
        holes = [circle(t.x-c.x,t.y-c.y,17.41,22) for t in terminals]
        tubes.plate("Steel",c+Vector((0,0,-1.5)),circle(0,0,55,48),4,holes=holes,bevel=.55)
        tubes.turn("Titanium", c, [(30.5,-57.2),(30.5,-49),(34,-40),(48,-17),(55,-9),(55,-3),
                   (52.5,-3),(46.5,-16),(31,-40),(28,-50),(28,-57.2)],n=40)
        tubes.tube("Honey",c+Vector((0,0,-6)),56,3,hole=54.8,bevel=.4,n=40)
        tubes.sweep("Titanium",secondary,30.5,28,bore=28.3)
        tubes.turn("Bright",secondary[-1],[(33,-21),(33,-8),(31,-6),(31,6),(28,6),(28,-19),(30,-21)],n=44)
        tubes.tube("Blue",secondary[-1]+Vector((0,0,10)),30.89,9.2,hole=30.4,n=32)
        tubes.tube("Ink",secondary[-1]+Vector((0,0,4)),28.15,44,hole=26.9,n=32)
        for z in (-49,-39):
            tubes.tube("Honey",c+Vector((0,0,z)),31.25 if z==-49 else 35,2.3,
                       hole=29.7 if z==-49 else 32,n=30)
    return tubes


def breathing(engine):
    check_runners()
    bell, throttle = trumpets()
    rail, exhaust = fuel_rail(), headers()
    for j, bank in enumerate("AB"):
        s = 1 if not j else -1
        z = s*D.sideOffset
        induction = attach(engine,f"Trumpets{bank}",rail,(0,0,z))
        induction.rotation_euler[2] = j*pi
        exhausts = attach(engine,f"Collector{bank}",exhaust,(0,0,z))
        if j:
            # Mirror across the centre line without reversing the runner order.
            exhausts.scale.x = -1
        for i in range(6):
            at = (0, 0, (2.5-i)*D.pitch)
            attach(induction,f"Bell{bank}{i}",bell,at)
            attach(induction,f"Throttle{bank}{i}",throttle,at)
    balance = Mesh("Fuel return")
    for s in (-1,1):
        path = rounded_route([(87,359,s*328+D.sideOffset),(87,359,s*376),
                              (-87,359,s*376),(-87,359,s*328-D.sideOffset)],36)
        balance.sweep("Viton",path,6.6,14)
        for x in (-29,29):
            balance.tube("Steel",(x,359,s*376),7.8,12,"x",hole=6.5,n=16)
    attach(engine,"Plumbing",balance)
