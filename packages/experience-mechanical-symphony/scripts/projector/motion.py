"""Intermittent movement, gate, continuous feed and shutter shaft."""

from math import acos, asin, atan2, cos, hypot, pi, radians, sin, sqrt, tan, tau
from mathutils import Matrix, Vector

from spec import D, F, H, I, PITCH, T, W, Mesh, arc, attach, knurl, plate_holes, screw, tab
from turning import along, circle, rect, rotate


def involute(radius, teeth, phase=0, thickness=.233):
    """An external gear with 20-degree pressure angle and a small running clearance."""
    module = 2*radius/teeth
    pressure = radians(20)
    root, tip = radius-1.25*module, radius+module
    base = radius*cos(pressure)
    first = max(root,base)
    pitch = tau/teeth
    q = pitch*thickness + tan(pressure)-pressure
    flank = []
    for i in range(5):
        r = first + (tip-first)*i/4
        a = acos(base/r)
        flank.append((r,q-(tan(a)-a)))
    if root < base:
        flank.insert(0,(root,q+.017*module/radius))
    contour = []
    for i in range(teeth):
        center = i*pitch+phase
        for sign in [-1,1]:
            for r,a in (flank if sign<0 else reversed(flank)):
                contour.append((r*cos(center+sign*a),r*sin(center+sign*a)))
    return contour


def bevel(mesh, origin, basis, phase):
    """Truncated 1:1 miter pinion. The pitch surfaces share a single apex."""
    outer = involute(10,18,phase,.211)
    # Shrink the tooth heights on both mating cones to leave backlash at the roots.
    outline = []
    for x,y in outer:
        scale = .71 + .29*10/hypot(x,y)
        outline.append((x*scale,y*scale))
    rings = []
    for plane,ring in [(6.2,outline),(10,outline),(10,circle(0,0,4.3,len(outline))),
                       (6.2,circle(0,0,6.91,len(outline)))]:
        row = [mesh.vertex(Vector(origin)+basis @ Vector((x*plane/10,y*plane/10,plane))) for x,y in ring]
        rings.append(row)
    for i in range(4):
        mesh.stitch("Steel",rings[i],rings[(i+1)%4],tau*10,5*i,5*(i+1))


def star():
    piece = Mesh("Four radial slots")
    offset, radius = D.wheelbase, D.wingRadius
    lock = D.lockRadius+.24
    reach = offset/sqrt(2)
    root = offset-reach
    half = D.groove
    alpha = acos((offset*offset+radius*radius-lock*lock)/(2*offset*radius))
    mouth = asin(half/radius)
    beta = asin(radius*sin(alpha)/lock)
    quarter = arc(offset,0,lock,pi+beta,pi-beta,24)
    quarter += arc(0,0,radius,alpha,pi/4-mouth,2)[1:]
    end = arc(root,0,half,-pi/2,-3*pi/2,15)
    quarter += rotate(end,pi/4)
    quarter += arc(0,0,radius,pi/4+mouth,pi/2-alpha,2)[:-1]
    contour = [p for k in range(4) for p in rotate(quarter,k*pi/2)]
    piece.plate("Steel", (0,0,0),contour,8.2,holes=[circle(0,0,7.4,32)],bevel=.34)
    piece.tube("Antique",(0,0,.2),12.35,9.7,hole=7.1,n=48,bevel=.7)
    piece.tube("Bright",(0,0,5.3),10.9,1.24,hole=7.2,n=44,bevel=.41)
    piece.tube("Iron",(0,0,6.1),7.13,1.02,n=32,bevel=.4)
    screw(piece,(0,0,6.6),4.65,finish="Gold")
    for x,y in circle(0,0,16.4,4):
        piece.tube("Ink",(x,y,4.103),2.15,.14,n=20)
        piece.tube("Antique",(x,y,4.26),2.04,.3,n=6,bevel=.13)
    return piece


def driver():
    disc = Mesh("Eccentric and Geneva locking crescent")
    reach = D.wheelbase/sqrt(2)
    disc.tube("Steel",(0,0,32),reach+5.4,6,hole=5.25,n=88,bevel=1)
    disc.tube("Gold",(0,0,34.95),reach+3.6,.34,hole=reach+2.3,n=92,bevel=.12)
    a = radians(99)
    lock = arc(0,0,D.lockRadius,a,tau-a,64)+arc(0,0,8.5,tau-a,a,34)
    disc.plate("Antique",(0,0,41),lock,8.6,bevel=.42)
    for x,y in arc(0,0,29,a+.26,tau-a-.26,5):
        screw(disc,(x,y,45.3),2.27)
    disc.tube("Steel",(0,0,40),8.3,11,n=44,bevel=.7)
    disc.tube("Bright",(0,0,45),7.15,3.4,hole=5,n=40,bevel=.4)
    disc.tube("Bright",(reach,0,41),D.pinRadius,12.5,n=28,bevel=.29)
    disc.tube("Blue",(reach,0,47),1.65,.65,n=20,bevel=.15)
    disc.tube("Iron",(0,0,16.5),4.63,164,n=28,bevel=.5)
    disc.tube("Steel",(0,0,61),6.7,21,n=30,bevel=.45)
    bevel(disc,(0,0,0),along("z"),pi/4)
    return disc


def shutter():
    fan = Mesh("Twin interruption shutter")
    alpha = radians(D.shutterHalfAngle)
    wing = arc(0,0,65,-alpha,alpha,38)+arc(0,0,12,alpha,-alpha,12)
    relief = arc(0,0,25,-.56,.56,10)+arc(0,0,17,.56,-.56,8)
    for i in range(2):
        angle=i*pi
        fan.plate("Ink",(0,0,0),rotate(wing,angle),1.84,"x",holes=[rotate(relief,angle)],bevel=.23)
        edge = arc(0,0,62,-alpha+.05,alpha-.05,36)+arc(0,0,61,alpha-.05,-alpha+.05,36)
        fan.plate("Steel",(1,0,0),rotate(edge,angle),.25,"x")
        for x,y in rotate([(19,-20),(19,20)],angle):
            screw(fan,(.91,x,y),2.05,"x",finish="Antique")
    fan.tube("Antique",(0,0,0),14,6,"x",hole=4.25,n=48,bevel=.64)
    fan.tube("Steel",(-4,0,0),9.5,4.2,"x",n=6,bevel=.63)
    length=W.x-D.shutterX
    fan.tube("Bright",((length-14)/2,0,0),4.05,length-1,"x",n=28,bevel=.41)
    along_x = Matrix(((0,0,-1),(0,1,0),(1,0,0)))
    bevel(fan,(length,0,0),along_x,-pi/4+pi/18)
    return fan


def continuous_gears(disc, driven, lower_phase):
    line = H-W
    angle = atan2(line.y,line.x)
    r = line.length/5
    # The input tooth faces the space between two output teeth at rest.
    disc.plate("Bright",(0,0,-56),involute(r,18,angle+pi/4),8.5,
               holes=[circle(0,0,4.6,24)],bevel=.09)
    rim = involute(4*r,72,angle+pi-pi/72-lower_phase)
    vents = plate_holes(16,4*r-8,6,rounding=2)
    driven.plate("Antique",(0,0,-56),rim,8,holes=vents+[circle(0,0,6)],bevel=.095)
    driven.tube("Steel",(0,0,-56),14,12,hole=5.2,n=36,bevel=.8)
    driven.tube("Bright",(0,0,-60.2),4*r-4,.55,hole=4*r-5,n=88,bevel=.23)
    for x,y in circle(0,0,26,6,pi/6):
        screw(driven,(x,y,-60),2.18,(0,0,-1))


def sprocket(name,shaft_end,shaft_front):
    wheel = Mesh(name)
    root = PITCH-.19
    wheel.tube("Steel",(0,0,0),root-1.03,28.6,hole=5.15,n=46,bevel=.65)
    for s in (-1,1):
        wheel.tube("Antique",(0,0,s*14.98),root,5.9,hole=5.07,n=64,bevel=.24)
        tooth = [(root-.37,-.86),(root+.18,-.85),(root+1.68,-.48),(root+1.81,0),
                 (root+1.68,.48),(root+.18,.85),(root-.37,.86)]
        for j in range(D.teeth):
            wheel.plate("Bright",(0,0,s*D.perforationX),rotate(tooth,j*tau/D.teeth),2.14,bevel=.08)
        wheel.tube("Steel",(0,0,s*18.8),PITCH+.38,1.68,hole=5.23,n=44,bevel=.52)
        wheel.tube("Bright",(0,0,s*20),10.4,1,hole=5.21,n=36,bevel=.36)
    wheel.tube("Iron",(0,0,(shaft_front+shaft_end)/2),5.12,shaft_front-shaft_end,n=32,bevel=.56)
    if shaft_front < 30:
        wheel.tube("Antique",(0,0,21.5),7.45,2.5,n=28,bevel=.56)
        screw(wheel,(0,0,22.8),3.71)
    else:
        wheel.tube("Cut",(0,0,33),7.06,25,n=32,bevel=.4)
    return wheel


def roller(name,radius):
    piece = Mesh(name)
    piece.tube("Steel",(0,0,0),radius-.46,28,n=32,bevel=.49)
    for s in (-1,1):
        piece.tube("Bright",(0,0,s*14.77),radius-.14,5.92,n=34,bevel=.17)
        piece.tube("Antique",(0,0,s*18.72),radius+1.7,1.97,n=38,bevel=.32)
    piece.tube("Iron",(0,0,-21.7),radius*.65,5,n=22,bevel=.5)
    screw(piece,(0,0,19.73),radius*.43)
    return piece


def pressure(head,brackets):
    pad = Mesh("Rubber pad roller")
    pad.tube("Viton",(0,0,0),5.53,24,n=28,bevel=.36)
    pad.tube("Bright",(0,0,-2.5),3.1,42.8,n=20,bevel=.25)
    pad.tube("Antique",(0,0,18.1),4.95,3.2,n=24,bevel=.24)
    screw(pad,(0,0,19.7),2.9)
    for name,p,angle in [("FeedShoe",F,-1.72),("GateShoe",I,-.64),("ExitShoe",H,2.18)]:
        n = Vector((cos(angle),sin(angle)))
        origin = p+n*(PITCH+5.6)
        attach(head,name,pad,(*origin,0))
        pivot = origin+n*13
        tab(brackets,"Antique",(*origin,-23),(*pivot,-23),8.2,2.4)
        brackets.tube("Iron",(*pivot,-25),4.7,10,n=20,bevel=.6)


def gate():
    seat = Mesh("Pressure plate and film trap")
    window = rect(13,D.gateWidth,1.4,4)
    for side in [-1,1]:
        center = D.gateX + side*2.9
        shape = rect(60,47,5,4,x=4)
        seat.plate("Steel",(center,0,0),shape,5.32,"x",holes=[window],bevel=.62)
        seat.plate("Ink",(center+2.86*side,0,0),rect(30,37,3,4),1.4,"x",
                   holes=[rect(11.79,D.gateWidth,1,3)],bevel=.23)
        for z in (-19.2,19.2):
            for y in (-19,27):
                screw(seat,(center+2.66*side,y,z),2.52,(side,0,0))
        for y in (-22,29):
            seat.tube("Bright",(D.gateX+side*7.48,y,0),2.25,47,n=20)
        seat.block("Antique",(D.gateX+side*3.1,3,22.5),(5.1,63,2.2),2,.6)
    seat.tube("Iron",(D.gateX+8,3,23),2.7,58,"y",n=24)
    for y in (-23,-10,16,29):
        seat.tube("Antique",(D.gateX+8,y,23),4.3,6.6,"y",n=24,bevel=.6)
    seat.block("Antique",(D.gateX+10.75,0,23),(10,6,4.4),1,.53)
    screw(seat,(D.gateX+11.7,0,25.2),2.7)
    return seat


def pulley(mesh,r,z,width):
    mesh.tube("Iron",(0,0,z),r,width,hole=min(5,r-.9),n=40,bevel=.56)
    for s in [-1,1]:
        mesh.tube("Antique",(0,0,z+s*(width/2+.91)),r+1.08,1.93,n=46,hole=4.8,bevel=.41)
    mesh.tube("Steel",(0,0,z),min(9,r-.1),width+6,n=6,bevel=.39)
    screw(mesh,(0,0,z+(width/2+3)*(1 if z>0 else -1)),3.15,
          "z" if z>0 else (0,0,-1),finish="Gold")


def belt(mesh,p,q,r0,r1,z,width,t,mat="Viton"):
    axis = Vector(q)-Vector(p)
    side = atan2(axis.y,axis.x)
    angle = acos((r0-r1)/axis.length)
    def contour(d):
        return arc(*p,r0+d,side+angle,side+tau-angle,30)+arc(*q,r1+d,side-angle,side+angle,30)
    mesh.plate(mat,(0,0,z),contour(t),width,holes=[contour(.11)],bevel=.18)
    mesh.plate("Leather",(0,0,z+.12),contour(t+.1),width*.28,holes=[contour(t-.22)])


def handwheel():
    wheel = Mesh("Motor flywheel and hand crank")
    blanks = plate_holes(16,37,5,.72,3,-.27,8)
    wheel.plate("Antique",(0,0,107),circle(0,0,43,76),8,holes=blanks+[circle(0,0,7.2)],bevel=1.13)
    wheel.tube("Iron",(0,0,107),48,13,hole=41.5,n=76,bevel=1.55)
    wheel.tube("Bright",(0,0,113),44.7,1.21,hole=43,n=76,bevel=.38)
    wheel.tube("Steel",(0,0,36),7.3,157,n=36,bevel=.85)
    wheel.tube("Steel",(0,0,111),13,15,n=40,bevel=1)
    knurl(wheel,"Antique",(0,0,119),11.9,5,teeth=48,bore=8)
    wheel.tube("Antique",(0,0,119),8.5,6,n=30,bevel=.54)
    screw(wheel,(0,0,122),6.4)
    wheel.tube("Steel",(41,0,129),4.8,36,n=24)
    wheel.turn("Bakelite",(41,0,0),[(0,119),(6,119),(7,121),(6.2,129),(7.9,140),(7.7,144),
               (6,146),(0,146)],n=28)
    screw(wheel,(41,0,146),3.6)
    return wheel


def transmission(group,rest):
    feed = sprocket("Constant-speed feed", -92, 22)
    lower = sprocket("Continuous holdback", -112, 22)
    stop = sprocket("Four perforation advance", -50, 44)
    disc, hand = driver(), handwheel()
    continuous_gears(disc,lower,rest["Holdback"])
    belts = Mesh("Armored belts")
    motor = (D.pilot.x,D.pilot.y)
    pulley(disc,18,88,8)
    pulley(hand,18,88,8)
    belt(belts,motor,W,18,18,88,7.7,2.4)
    for node in [feed, lower]:
        pulley(node,14,-79,8)
    belt(belts,H,F,14,14,-79,7.7,2.3)
    pulley(lower,8,-106,7)
    clutch = Mesh("Overdriven slipping clutch")
    pulley(clutch,24,-106,7)
    clutch.tube("Steel",(0,0,-92),11,23,hole=6,n=28,bevel=.48)
    clutch.tube("Iron",(0,0,-78),23,7,n=48,bevel=.86)
    belt(belts,H,(D.takeup.x,D.takeup.y),8,24,-106,6.7,2)
    attach(group,"Belts",belts)
    attach(group,"Handwheel",hand,(*motor,0))
    attach(group,"Cross",star(),(*I,41))
    attach(group,"Driver",disc,(*W,0))
    attach(group,"Shutter",shutter(),(D.shutterX,W.y,0))
    attach(group,"Feed",feed,(*F,0))
    attach(group,"Holdback",lower,(*H,0))
    attach(group,"Intermittent",stop,(*I,0))
    attach(group,"Diverter",roller("Lower return guide",D.diverterRadius),(*T,0))
    attach(group,"Clutch",clutch,(D.takeup.x,D.takeup.y,0))
    for key,part in [("Swivel",D.swivel),("Guide",D.guide)]:
        attach(group,key,roller(key+" tension wheel",part.radius),(part.x,part.y,0))
    brackets = Mesh("Shoe thrust levers")
    pressure(group,brackets)
    attach(group,"ShoeBrackets",brackets)
    attach(group,"Gate",gate())
