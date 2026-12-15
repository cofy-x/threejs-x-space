"""Front accessory drive, oil lines and precision table mount."""

from math import atan2, cos, pi, sin, tau, sqrt
from mathutils import Vector

from machine import D, Mesh, attach, spin
from turning import circle, rect, rotate, rounded_route


ACCESSORIES = [
    ("Damper", 0, 0, 55),
    ("Oil", 156, 35, 55 / D.accessoryDrive["Oil"]),
    ("Water", 0, 159, 55 / D.accessoryDrive["Water"]),
    ("Dynamo", -161, 52, 55 / D.accessoryDrive["Dynamo"]),
]


def pulley(name, radius):
    p = Mesh(name)
    r = radius
    p.turn("Steel", (0,0,0), [(r,-9),(r,9),(r+1.5,9),(r+1.5,11),(r+.5,12),
           (r-5,12),(r-6,11),(r-6,-10),(r-4,-11),(r+1.5,-11),(r+1.5,-9)],n=52)
    p.tube("Bright", (0,0,11.85), r+.2,.57, hole=r-1.1, n=52)
    if r > 34:
        holes = [rotate(rect(r*.22,r*.31,4,3,y=r*.62), j*tau/8) for j in range(8)]
        p.plate("Forged", (0, 0, 2), circle(0,0,r-5.7,56), 11, holes=holes, bevel=.72)
        for x,y in circle(0,0,r*.68,8,pi/8):
            p.bolt((x,y,7.5), 3.5, mat="Honey")
    else:
        p.tube("Ink", (0,0,1),r-5.8, 14, n=36, bevel=.72)
    p.tube("Cut", (0,0,2), r*.44,23,n=32,bevel=.65)
    p.tube("Brass", (0,0,13.7),r*.37,2.5,n=32,bevel=.46)
    p.bolt((0,0,14.9), r*.24, mat="Cut", washer=False)
    if name == "Damper":
        p.tube("Oxblood",(0,0,12.2), r-2.5,1.1, hole=r-4.2, n=56)
        for j in range(60):
            a = j*tau/60
            mark = [(r-1.2,-.38),(r-1.2,.38),(r-(5.3 if j%5==0 else 2.8),.38),
                    (r-(5.3 if j%5==0 else 2.8),-.38)]
            p.plate("Ivory",(0,0,12.88),rotate(mark,a),.25)
    return p


def belt():
    belt = Mesh("Accessory poly V belt")
    angles = []
    for i, (_,x,y,r) in enumerate(ACCESSORIES):
        _,u,v,s = ACCESSORIES[(i+1)%len(ACCESSORIES)]
        run = Vector((u-x,v-y))
        v = run.normalized()
        q = (r-s)/run.length
        n = q*v + sqrt(1-q*q)*Vector((v.y,-v.x))
        angles.append(atan2(n.y,n.x))
    layers = []
    for offset in (0,3.32):
        outline = []
        for i, (_,x,y,r) in enumerate(ACCESSORIES):
            arc = (angles[i]-angles[i-1])%tau
            for k in range(21):
                a = angles[i-1] + k*arc/20
                outline.append((x+(r+offset)*cos(a),y+(r+offset)*sin(a)))
        layers.append(outline)
    belt.plate("Viton",(0,0,0),layers[1],17.7,holes=layers[:1],bevel=.39)
    return belt


def pumps():
    block = Mesh("Scavenge stage and coolant transfer")
    block.turn("Forged",(156,35,0),[(45,264),(47,267),(47,276),(43,279),(43,348),(48,354),
               (48,367),(46,369),(0,369),(0,264)],n=36)
    for z in (272,300,307,314,321,328,355):
        block.tube("Cut",(156,35,z),47.3,2.6,hole=42,n=32)
    block.tube("Iron",(156,35,379),15,27,n=20,bevel=1)
    for x,y in circle(156,35,39,6):
        block.bolt((x,y,369),4.2)
    for s in (-1,1):
        block.block("Alloy",(s*116,24,285), (58,48,22),9,1.4)
        block.bolt((s*119,12,297),5.5)
        block.bolt((s*119,37,297),5.5)
    block.plate("Iron",(0,0,322), [(-128,58),(-77,189),(-25,212),(25,212),(77,189),(128,58),
                (72,66),(26,133),(-26,133),(-72,66)],11,
                holes=[circle(0,161,21,28)],bevel=1.3)
    block.tube("Alloy",(0,159,322),43,21,n=32,bevel=2)
    block.tube("Cut",(0,159,360),15,58.8,n=24,bevel=1)
    for x,y in circle(0,159,34,7):
        block.bolt((x,y,332.5),4.5)
    for s in (-1,1):
        block.tube("Alloy",(s*91,213,321),21,33,n=24,bevel=1)
        block.tube("Steel",(s*91,213,340),17,12,n=6,bevel=1)
        block.tube("Brass",(s*91,213,347),13,5,n=12)
    return block


def dynamo():
    body = Mesh("Alternator housing")
    x,y = -161,52
    body.turn("Copper",(x,y,0),[(43,285),(47,290),(47,335),(43,340),(0,340),(0,285)],n=36)
    for z in (282,342):
        body.tube("Alloy",(x,y,z),55,16,n=40,bevel=2)
    for i in range(18):
        a = i*tau/18
        rib = [(48,-4.8),(54,-4.5),(54,4.5),(48,4.8)]
        body.plate("Alloy",(x,y,311),rotate(rib,a),47,bevel=1.25)
    for i in range(6):
        body.tube("Steel",(x,y,294+i*7),48,2.5,hole=46,n=36)
    body.tube("Cut",(x,y,357),43,15,n=36,bevel=1.2)
    body.tube("Ink",(x,y,375),16,28,n=20,bevel=1)
    for u,v in circle(x,y,49,6):
        body.bolt((u,v,350),4.5)
    fan = Mesh("Alternator fan")
    fan.tube("Forged",(0,0,-29),38,4,hole=16.22,n=32)
    for i in range(14):
        fan.plate("Alloy",(0,0,-21),rotate([(16,-3),(43,2),(43,4.5),(16,-.5)],i*tau/14),13,bevel=.36)
    return body,fan


def endplates():
    nose = Mesh("Timing plate")
    plate = rect(110,104,12,y=158)
    vents = [rect(35,59,8,x=i*23,y=158) for i in [-1,1]]
    nose.plate("Steel",(0,0,309.5),plate,5,holes=vents,bevel=.95)
    for s in (-1,1):
        nose.tube("Alloy",(s*23,158,307.8),14,6,n=24,bevel=1)
        nose.bolt((s*23,158,310.8),7.35,mat="Forged")
        for y in (116,200):
            nose.bolt((s*44,y,312),4.66,head=False)
    nose.block("Alloy",(0,245,310.75),(140,42,4),10,.8)
    for x in [-56,56]:
        nose.tube("Iron",(x,245,316),14,7,n=24,bevel=.9)
        nose.bolt((x,245,320),6.45)
    for j in range(3):
        nose.block("Cut",(0,234+10*j,314),(64,5,4),2,.5)
    return nose


def loom():
    hoses = Mesh("Braided return and wiring harness")
    for s in [-1,1]:
        # A continuous run to the regulator, with ferrules rather than floating lines.
        route = [(s*156,35,268), (s*156,35,212),(s*145,17,193),
                 (s*145,17,-182), (s*142,29,-209),(s*107,32,-251)]
        hoses.sweep("Viton",rounded_route(route,21,5),8,12)
        for z in [-163,0,163]:
            hoses.tube("Cut",(s*145,17,z),9.6,12,hole=7.7,n=14)
            hoses.block("Iron",(s*126,17,z),(39,9,10),2,.65)
        hoses.tube("Brass",(s*156,35,248),12,19,n=6,bevel=1)
        hoses.tube("Blue",(s*156,35,235),10.3,9,n=14,bevel=.4)
        hoses.sweep("Ink",rounded_route([(s*156,35,266),(s*156,35,204),(s*138,61,191),
                    (s*138,61,-212),(s*108,48,-244)],18,5),4.4,10)
        hoses.sweep("Forged",rounded_route([(s*91,213,350),(s*91,227,397),
                    (s*14,227,397)],32,8),10,16)
        hoses.tube("Alloy",(s*26,227,397),13,14,"x",n=16,bevel=.7)
    hoses.tube("Iron", (0,227,397),19,29,n=24,bevel=1)
    hoses.tube("Cut", (0,227,411),16,6,n=32,bevel=1)
    hoses.bolt((0,227,414),8,mat="Brass",washer=False)
    hoses.sweep("Steel",rounded_route([(0,227,387),(0,227,315),(0,194,316)],20),9,16)
    return hoses


def pedestal():
    mount = Mesh("Low saddle")
    for y,w,d,h,finish in [(-210,488,760,12,"Ink"),(-203,478,751,3,"Brass"),
                            (-194,482,755,16,"Forged"),(-185,469,742,4,"Carbon")]:
        mount.block(finish,(0,y,0),(w,d,h),42,1.2,6,"y")
    for s in (-1,1):
        for t in (-1,1):
            mount.tube("Viton",(s*190,-218,t*326),23,4,"y",n=20)
            mount.bolt((s*202,-183,t*337),6,"y",mat="Cut")
            z = t*194
            mount.block("Steel",(s*147,-175,z),(125,14,81),5,1.4)
            mount.block("Ink",(s*147,-165,z),(78,9,53),3,1)
            for dz in (-24,24):
                for dx in (-52,52):
                    mount.bolt((s*147+dx,-168,z+dz),6.2,"y",mat="Cut")
            for dz in (-17,17):
                points = [(s*x,y) for x,y in [(100,-15),(125,-15),(181,-146),(181,-162),(113,-162),
                          (100,-66)]]
                opening = [(s*x,y) for x,y in [(119,-57),(154,-138),(127,-138)]]
                mount.plate("Forged",(0,0,z+dz),points,12,holes=[opening],bevel=1.4)
            mount.block("Iron",(s*112,-39,z),(25,51,56),6,1.2)
            mount.tube("Cut",(s*113,-38,z),16,42,"x",n=24,bevel=1)
            mount.bolt((s*134,-38,z),11.7,(s,0,0),mat="Brass")
        mount.block("Cut",(s*191,-182.9,0),(2,536,.6),.72,.18,2,"y")
    return mount


def accessories(engine,banks):
    carrier = endplates()
    for frame in banks:
        attach(frame,f"TimingPlate{frame.name[-1]}",carrier)
    attach(engine,"Belt",belt(),(0,0,401))
    attach(engine,"Auxiliary",pumps())
    casing,fan = dynamo()
    attach(engine,"Alternator",casing)
    attach(engine,"Harness",loom())
    pulleys = {}
    for name,x,y,r in ACCESSORIES:
        if r not in pulleys:
            pulleys[r] = pulley(name+" pulley" if name!="Damper" else name,r)
        hub = attach(engine,name,pulleys[r],(x,y,401))
        spin(hub,55/r)
        if name == "Dynamo":
            attach(hub,"CoolingFan",fan)
    attach(engine,"Pedestal",pedestal())
