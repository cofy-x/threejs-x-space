"""Plate and shell constructions for the deep skirt, cast heads and cam covers."""

from math import hypot, pi, tan

from drive import CAM_X, CAM_Y, TILT, VALVE_Z, drill
from machine import D, Mesh, attach
from turning import along, circle, rect, rotate, rz


def lower_case(engine):
    frame = Mesh("Deep skirt and bearing saddles")
    # Open crank cavity with an oil return at the bottom of each web.
    cross = [(-96, 72), (-96, -69), (-89, -78), (-73, -85), (73, -85),
             (89, -78), (96, -69), (96, 72), (84, 54), (84, -63),
             (72, -73), (-72, -73), (-84, -63), (-84, 54)]
    frame.plate("Alloy", (0, 0, 0), cross, 616, bevel=2)
    for i in range(7):
        z = 300-100*i
        window = [circle(0, 0, 27.7, 36)]
        for sign in [-1, 1]:
            window.append([(sign*x, y) for x, y in [(55,-44),(43,-33),(53,15),(68,31),(70,28),(70,-37)]])
        # The slanted upper faces clear both staggered liner skirts at BDC.
        frame.plate("Alloy", (0, 0, z), [(-85,-70), (85,-70), (85,45), (65,57),
                   (31,76), (16,70), (-16,70), (-31,76), (-65,57), (-85,45)], 17,
                   holes=window, bevel=1)
        frame.tube("Brass", (0, 0, z), 27.8, 17.5, hole=27.12, n=40)
        for sign in (-1, 1):
            frame.block("Alloy", (sign*96, -6, z), (10, 125, 13), 2, 1)
            frame.bolt((sign*101, -36, z), 6, (sign,0,0))
    for sign in (-1, 1):
        frame.block("Alloy", (sign*96, -4, 0), (14, 12, 619), 2, .82)
        frame.block("Iron", (sign*101, 32, 0), (6, 14, 606), 2, .72)
        frame.tube("Cut", (sign*106, 32, 0), 5.5, 638, n=18)
        for z in (-289,-145,0,145,289):
            frame.tube("Brass", (sign*106, 32, z), 7.2, 6, n=16, bevel=.7)
        # The channel feeds the main bearing shells through seven cross drillings.
        diameter = hypot(106, 32)
        midpoint = .5 * (1 + 27.7/diameter)
        for i in range(7):
            z = 300-100*i
            frame.tube("Brass", (sign*106*midpoint, 32*midpoint, z),
                       3.8, diameter-27.7, (106*sign,32,0), hole=2.4, n=10)
    for y in (-56, 56):
        for x in (-55, 55):
            frame.bolt((x, y, 310), 6.5)
    frame.tube("Alloy", (0, 0, 320), 48, 11.3, hole=18, n=48, bevel=2)
    frame.tube("Forged", (0, 0, 327), 30, 7, hole=15, n=36, bevel=1)
    for x, y in circle(0, 0, 39, 8):
        frame.bolt((x, y, 325.75), 4.2)
    for side in (-1,1):
        frame.plate("Cut", (0, 0, side*312), rect(172, 140, 21), 8,
                    holes=[circle(0,0,30,40)], bevel=1.5)
    attach(engine, "Frame", frame)

    tray = Mesh("Dry sump")
    for y, width, thickness, material in [(-80,209,11,"Alloy"),(-87,208,3,"Viton"),(-94,208,12,"Forged")]:
        tray.block(material, (0,y,0), (width,632,thickness), 12, .85, axis="y")
    tray.block("Forged", (0,-108,0), (153,604,24), 15, 3, axis="y")
    for i in range(8):
        tray.block("Steel", ((i-3.5)*18,-121,0), (6, 570, 6), 3, .75, axis="y")
    for sign in (-1, 1):
        for i in range(13):
            tray.bolt((sign*92, -100, (6-i)*50), 5.5, (0,-1,0), head=False)
    tray.tube("Cut", (0,-119,260), 16, 8, "y", n=26, bevel=1)
    tray.bolt((0,-123,260), 11.5, (0,-1,0), mat="Brass")
    attach(engine, "Tray", tray)


def barrel():
    block = Mesh("Six wet liners")
    centers = [((i-2.5)*D.pitch) for i in range(6)]
    bores = [circle(0,z,45.55,36) for z in centers]
    studs = [circle(s*45, (3-i)*100,3.9,10) for i in range(7) for s in [-1,1]]
    block.plate("Alloy", (0,158,0), rect(112,614,8), 108, "y", holes=bores+studs, bevel=1)
    block.plate("Cut", (0,216.5,0), rect(122,617,13), 9, "y", holes=bores+studs, bevel=.7)
    for z in centers:
        block.turn("Steel", (0,0,z), [(44.3,84),(45.5,85.2),(45.5,220.9),(43.6,220.9),(43.12,220.4),
                   (43.12,85), (43.7,84)], "y", n=40)
    for sign in (-1, 1):
        for j in range(7):
            z = (3-j)*100
            block.tube("Steel", (sign*45,168,z), 3.8, 120, "y", n=10)
            block.plate("Alloy", (0,0,z), [(sign*x,y) for x,y in [(54,105),(62,105),(73,210),
                        (72,215),(54,215)]], 12, bevel=.83)
            block.bolt((sign*68,204,z), 5.5, (sign,0,0), mat="Cut")
        block.block("Alloy", (sign*57,125,0), (12,11,612), 2,.85)
    return block


def head():
    shape = Mesh("Cylinder head")
    bores = [circle(0,(i-2.5)*100,42.98,40) for i in range(6)]
    shape.plate("Alloy", (0,247.1,0), rect(150,618,15), 48, "y", holes=bores, bevel=1.3)
    port = Mesh("Paired ports")
    for i in range(6):
        port.tube("Alloy", (0,249,(i-2.5)*100), 17.6, 177, "x", n=28)
    drill(shape, port)
    return shape


def chamber():
    """Close the fire deck with four splayed seat cuts and a plug bore."""
    bowl = Mesh("Four-valve fire deck")
    bowl.tube("Alloy", (0, 229.5, 0), 43, 12.1, "y", n=40, hole=8.1)
    seats = Mesh("Port throats")
    for s in (-1,1):
        direction = rz(-s*TILT) @ along("y")
        for z in (-VALVE_Z, VALVE_Z):
            seats.turn("Alloy", (s*D.seatX, D.seatY, z),
                       [(16.1,-9),(16.1,2),(13.6,4.1),(12.9,8),(12.9,19),(0,19),(0,-9)],
                       direction, n=24)
    drill(bowl, seats)
    return bowl


def head_deck():
    deck = Mesh("Seats, plug bores and cam saddles")
    bores = [circle(0,(i-2.5)*100,43.4,36) for i in range(6)]
    deck.plate("Forged", (0,222,0), rect(144,616,12), 2, "y", holes=bores)
    guides = []
    for i in range(6):
        z = (i-2.5)*100
        for s in (-1,1):
            for dz in (-VALVE_Z, VALVE_Z):
                guides.append(circle(s*(D.seatX + (273-D.seatY)*tan(TILT)), z+dz, 6.85,14))
        guides.append(circle(0, z, 9.8, 16))
        deck.tube("Ivory", (0,260,z), 7.2, 55, "y", n=16, bevel=.75)
        deck.tube("Steel", (0,235,z), 7.92, 24, "y", n=16, bevel=.75)
        deck.tube("Iron", (0,312,z), 9.4, 75, "y", n=16, bevel=.8)
    deck.plate("Cut", (0,273,0), rect(165,624,14), 4, "y", holes=guides, bevel=.45)
    for s in (-1,1):
        deck.block("Alloy",(s*74,281.5,0),(15,14,621),2,1)
        deck.block("Ink",(s*75,289,0),(15,2,621),.6,.22)
    for j in range(7):
        z = 300-j*100
        cross = [(-72,275), (72,275),(72,338),(62,350),(30,350),
                 (12,315),(-12,315),(-30,350),(-62,350),(-72,338)]
        holes = [circle(s*CAM_X,CAM_Y,12.15,24) for s in [-1, 1]]
        holes.append(rect(32,24,7,2,y=295))
        deck.plate("Alloy",(0,0,z), cross, 16, holes=holes, bevel=.7)
        for s in (-1,1):
            deck.bolt((s*38,350,z), 4.8,"y",head=False)
            deck.bolt((s*55,350,z), 4.8,"y",head=False)
            deck.bolt((s*82,281.5,z),5.2,(s,0,0))
    return deck


def lid():
    # Paired longitudinal domes meet in the recessed carbon ignition bridge.
    roof = Mesh("Oxblood cam chest")
    upper = [(80,290), (80,296), (77,301), (77,348), (76,352), (73,358), (69,362),
             (63,365), (57,366), (29,366), (23,364), (19,360), (15,354), (12,352)]
    inner = [(73,290), (73,345), (71,351), (67,357), (60,361), (30,361), (24,358),
             (19,351), (14,348)]
    outside = upper + [(-x,y) for x,y in reversed(upper)]
    inside = inner + [(-x,y) for x,y in reversed(inner)]
    roof.plate("Oxblood",(0,0,0), outside+inside[::-1],616, bevel=1.2)
    for s in (-1,1):
        vents = [circle(k*CAM_X, CAM_Y, 14.0, 32) for k in (-1,1)] if s>0 else []
        roof.plate("Oxblood",(0,0,s*313.5),outside,11,holes=vents,bevel=2.2)
        for k in (-1,1):
            roof.tube("Steel", (k*CAM_X,CAM_Y,s*319), 19.5, 5.7, n=36,
                      hole=13 if s>0 else 0, bevel=.8)
            roof.tube("Cut",(k*CAM_X,CAM_Y,s*321.9), 15.6,2.1, n=32,
                      hole=11 if s>0 else 0, bevel=.55)
            for x,y in [(68,302),(23,302),(46,358)]:
                roof.bolt((x*k,y,s*319),4.55,(0,0,s),head=False)
        roof.block("Oxblood",(s*79,295,0), (15, 10, 619), 2,1)
        roof.block("Cut",(s*80,293,0), (14.2,1.7,614),.5,.25)
        for i in range(7):
            z = 300-i*100
            roof.tube("Oxblood",(s*83.5,296,z),7.9,13,"y",n=16,bevel=1.2)
            roof.bolt((s*83.5,302.4,z),4.85,"y")
        for j in range(3):
            x = s*(32 + j*10.2)
            roof.block("Cut",(x,366.8,0), (2.64,544-j*14,1.95),1.32,.43,axis="y")
        for j in (0,1):
            roof.block("Inlay", (s*77.5,315+j*22,0), (2.7,3.2,578),1,.45)
    return roof


def bridge():
    middle = Mesh("Ignition rail")
    middle.block("Iron",(0,352.5,0),(27,612,3),9,1,axis="y")
    middle.block("Carbon",(0,355,0),(25.6,609,3.8),9,1.3,axis="y")
    for z in (-292,-202,-102,102,202,292):
        middle.bolt((0,356.9,z),3.87,"y",mat="Honey")
    for z in (-67,67):
        middle.block("Brass",(0,357,z),(11,1.8,.5),.7,.1,axis="y")
    # Original small V–12 badge. Its baseline runs along the engine.
    glyphs = [
        [(-6,8),(-3,8),(0,-4),(3,8),(6,8),(1.5,-8),(-1.5,-8)],
        [(-4,5),(0,8),(2,8),(2,-8),(-1,-8),(-1,4),(-4,2)],
        [(-5,5),(-2,8),(3,8),(5,6),(5,2),(-2,-5),(5,-5),(5,-8),(-5,-8),
         (-5,-4),(2,3),(2,5),(-1,5),(-3,3)],
    ]
    for i, contour in enumerate(glyphs):
        middle.plate("Honey",(0,357.55,(i-1)*17), rotate(contour, -pi/2), 1.45,
                     "y", bevel=.24)
    return middle


def castings(engine, banks):
    lower_case(engine)
    block, casting, deck = barrel(), head(), head_deck()
    upper, rail, bowl = lid(), bridge(), chamber()
    for frame in banks:
        bank = frame.name[-1]
        attach(frame,f"Jacket{bank}",block)
        head_node = attach(frame,f"Head{bank}",casting)
        for i in range(6):
            attach(head_node, f"Chamber{bank}{i+1}", bowl, (0,0,(2.5-i)*D.pitch))
        attach(frame,f"Chest{bank}",deck)
        cover = attach(frame,f"Lid{bank}",upper)
        panel = attach(cover,f"Bridge{bank}",rail)
        if bank == "A":
            panel.rotation_euler.z = pi
