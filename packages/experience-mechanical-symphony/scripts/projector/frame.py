"""Pressed reels, tension arms, iron carriage, motor and pedestal."""

from math import cos, pi, sin, tau
from mathutils import Vector

from spec import D, F, H, I, PITCH, T, W, Mesh, arc, attach, knurl, plate_holes, rounded, screw, tab
from turning import circle, inset, rect, rotate, rounded_route


def reel():
    flange = Mesh("Spun reel with rolled flanges")
    windows = plate_holes(39,111.5,6,.795,8.5,.115,8)
    for s in (-1,1):
        z = s*20.1
        flange.plate("Nickel",(0,0,z),circle(0,0,124.4,128),2.18,
                     holes=windows+[circle(0,0,15.7,40)],bevel=.48)
        flange.tube("Cut",(0,0,z),125.4,4.2,hole=121.6,n=128,bevel=1.02)
        flange.tube("Gold",(0,0,s*21.32),118.9,.54,hole=117.8,n=120,bevel=.21)
        flange.tube("Steel",(0,0,s*21.3),36.3,.74,hole=33.8,n=76,bevel=.24)
        # Shallow annular pressings catch a thin light on either face.
        for aperture in windows:
            border = inset(aperture,-1.75)
            flange.plate("Bright",(0,0,s*21.34),border,.69,
                         holes=[inset(aperture,-.36)],bevel=.23)
        for j in range(6):
            a = (j+.5)*tau/6
            rib = [(42,-4.6),(89,-1.7),(107,-.32),(109,3.5),(106,7.1),(75,4.7),(46,-.14)]
            flange.plate("Nickel",(0,0,s*21.9),rotate(rounded(rib,1.35, n=3),a),1.96,bevel=.22)
            flange.tube("Steel",(31*cos(a),31*sin(a),s*21.74),2.43,1.62,n=14,bevel=.46)
    flange.tube("Iron",(0,0,0),37.7,37.9,hole=23,n=64,bevel=.64)
    flange.tube("Antique",(0,0,0),29.2,44,hole=16,n=58,bevel=.87)
    flange.turn("Steel",(0,0,0),[(7,-26),(15.75,-26),(15.75,22),(20.3,22),(21.1,23),
                (21.1,25),(20.7,26),(14,26),(14,28),(7,28)],n=52)
    flange.tube("Antique",(0,0,23),26.2,2.6,hole=21.3,n=52,bevel=.45)
    for x,y in circle(0,0,24,4):
        screw(flange,(x,y,24.3),2.18)
    flange.tube("Ink",(0,0,29),15.4,4,hole=6.7,n=36,bevel=.82)
    flange.tube("Antique",(0,0,34),11.8,9,hole=6.8,n=28,bevel=.68)
    knurl(flange,"Gold",(0,0,34),12.8,6,bore=11.74,teeth=56,relief=.65)
    flange.tube("Steel",(0,0,-15),6.95,110,n=32,bevel=.68)
    screw(flange,(0,0,40),5.6)
    return flange


def winding(head,key,roll):
    film = Mesh(key+" emulsion pack")
    r = roll.radius
    film.turn("Pack",(0,0,0),[(r,-17.38),(r,17.38),(r-.21,17.5),(D.coreRadius,17.5),
              (D.coreRadius,-17.5),(r-.21,-17.5)],n=128)
    coil = attach(head,key+"Roll",film,(roll.x,roll.y,0))
    coil.shape_key_add(name="First wrap")
    motion = coil.shape_key_add(name="Wind",from_mix=False)
    # Leave the inner wrap on the spindle while the outer surface advances.
    sign = -1 if key=="Supply" else 1
    for point in motion.data:
        v = Vector((point.co.x,0,point.co.z))
        if v.length > (D.coreRadius+1)*D.scale:
            point.co += v.normalized()*D.scale*sign*4


def reels(head):
    flanges = reel()
    yokes = Mesh("Upper and lower film arms")
    for key,s,roll in [("Supply",1,D.feed),("Takeup",-1,D.takeup)]:
        attach(head,key,flanges,(roll.x,roll.y,0))
        winding(head,key,roll)
        root = (-28,105) if s>0 else (-86,-155)
        endpoint = (roll.x,roll.y)
        shoulder = Vector(endpoint)+(Vector(root)-Vector(endpoint)).normalized()*26.4
        for z,width,depth,material in [(-39,37,12,"Deep"),(-33,24,5,"Enamel"),(-30,7,2,"Pinstripe")]:
            tab(yokes,material,(*root,z),(*shoulder,z),width,depth,bevel=min(2,depth*.34))
        for q in (root,endpoint):
            yokes.tube("Enamel",(*q,-40),24,19,hole=8,n=38,bevel=2)
            yokes.tube("Antique",(*q,-29.7),15,6.8,hole=7.17,n=36,bevel=.69)
            yokes.tube("Steel",(*q,-52.5),16.4,7.2,hole=7.1,n=40,bevel=.71)
        for x,y in circle(*root,18.4,5):
            screw(yokes,(x,y,-30.4),3.8)
        arm = (D.swivel.x,D.swivel.y) if s>0 else (D.guide.x,D.guide.y)
        anchor = (122,s*101)
        tab(yokes,"Steel",(*anchor,-31),(*arm,-31),19,6,bevel=1.35)
        tab(yokes,"Antique",(*anchor,-27.4),(*arm,-27.4),6,1.7,bevel=.35)
        yokes.tube("Steel",(*arm,-29.9),4.2,10.95,n=16)
        screw(yokes,(*anchor,-26.6),5.65)
    yokes.tube("Steel",(D.feed.x,D.feed.y,-62),15.7,12,hole=7.2,n=36,bevel=.5)
    yokes.tube("Antique",(D.feed.x,D.feed.y,-69),21,3,hole=7.1,n=44,bevel=.74)
    for x,y in circle(D.feed.x,D.feed.y,14,5):
        screw(yokes,(x,y,-70.4),3.1,(0,0,-1))
    yokes.tube("Steel",(D.takeup.x,D.takeup.y,-66),16,16.7,hole=7.1,n=36,bevel=.61)
    attach(head,"Yokes",yokes)


def motor():
    body = Mesh("Electric motor")
    body.turn("Iron",(0,0,0),[(8.2,-94),(36,-94),(40,-91),(43,-84),(45,-69),
             (45,24),(43,34),(40,41),(34,46),(23,49),(8.2,49)],n=58)
    body.tube("Copper",(0,0,-24),46,88,hole=44,n=44)
    for z in [-68,-61,-54,-47,-40,-33,-26,-19,-12,-5,2,9,16]:
        body.tube("Iron",(0,0,z),48.5,4.23,hole=45.6,n=42,bevel=.65)
    for x,y in circle(0,0,42,6):
        body.tube("Steel",(x,y,-23),3,121,n=16,bevel=.5)
        screw(body,(x,y,37.5),3.75)
    body.tube("Antique",(0,0,48),27,7,hole=8.23,n=38,bevel=.84)
    body.tube("Steel",(0,0,58),14,18,hole=7.51,n=34,bevel=.71)
    for x,y in circle(0,0,20,5):
        screw(body,(x,y,51.5),3.2)
    for y in [-76,15]:
        body.block("Enamel",(0,-46,y),(98,18,18),3.8,1.1)
        for x in (-38,38):
            screw(body,(x,-37,y),5,"y")
    return body


def pedestal():
    base = Mesh("Cast iron leveling foot")
    foot = D.floor
    for y,w,l,h,material in [(9,565,255,13,"Iron"),(16,556,247,4,"Pinstripe"),
                              (21,553,243,9,"Deep"),(28,531,223,8,"Enamel")]:
        base.block(material,(-60,foot+y,0),(w,l,h),34,min(2.2,h*.4),7,"y")
    for x in (-296,176):
        for z in (-94,94):
            base.tube("Viton",(x,foot+1.8,z),15,3.6,"y",n=28)
            base.tube("Steel",(x,foot+30,z),11,6,"y",n=36,bevel=1)
            base.tube("Antique",(x,foot+35,z),7.3,6,"y",n=6,bevel=.52)
    silhouette = [(-304,-414),(-294,-394),(-275,-367),(-260,-303),(-291,-258),(-305,-207),
                  (-113,-207),(-90,-252),(-136,-298),(-145,-349),(-127,-380),(-72,-414)]
    void = [(-237,-366),(-217,-302),(-168,-268),(-145,-270),(-173,-311),(-175,-366)]
    for s in (-1,1):
        base.plate("Enamel",(0,0,s*62),rounded(silhouette,12),18,holes=[rounded(void,11)],bevel=.78)
        spine = [(-283,-398),(-253,-361),(-235,-286),(-268,-223),(-250,-223),(-219,-286),(-241,-359),(-265,-398)]
        base.plate("Deep",(0,0,s*73),rounded(spine,6),7,bevel=1.33)
        base.block("Iron",(-190,-408,s*62),(260,12,49),4,1.6)
        for x in (-280,-97):
            screw(base,(x,-402,s*63),6.8,"y")
        base.tube("Deep",(-202,-246,s*72),39,18,n=52,bevel=1.8)
        base.tube("Steel",(-202,-246,s*81),33,6,n=48,bevel=.86)
        base.tube("Antique",(-202,-246,s*87),24,8,hole=16,n=48,bevel=.75)
        base.tube("Bakelite",(-202,-246,s*97),17,32,n=12,bevel=1.6)
        screw(base,(-202,-246,s*113),8,(0,0,s),finish="Gold")
    base.tube("Iron",(-202,-246,0),26,160,n=48,bevel=1.9)
    base.block("Enamel",(-229,-214,0),(315,178,17),15,2.3,4,"y")
    base.block("Pinstripe",(-229,-206,0),(300,169,3),14,1,4,"y")
    base.block("Iron",(-307,-198,0),(145,158,17),9,2.1,4,"y")
    for x in [-355,-266]:
        for z in (-56,56):
            base.tube("Steel",(x,-149,z),13,88,"y",n=34,bevel=1)
            for y in [-185,-111]:
                base.tube("Antique",(x,y,z),16,10,"y",n=34,bevel=.8)
    base.block("Iron",(-305,-101,0),(177,171,13),12,1.75,4,"y")
    for z in (-53,53):
        tab(base,"Enamel",(-184,-205,z),(-54,-137,z),28,16,bevel=1.45)
        screw(base,(-55,-136,z+8),5.8)
    return base


def chassis():
    panel = Mesh("Cast movement frame")
    rim = [(-60,-132),(-57,-144),(95,-144),(149,-118),(149,101),(124,126),(-41,126),(-60,112)]
    bores = [circle(*p,r,32) for p,r in [(W,8.1),(I,8),(F,6.35),(H,7),(T,5.5)]]
    bores += [rect(67,50,11,6,x=9,y=74),rect(36,31,8,5,x=97,y=-80)]
    panel.plate("Enamel",(0,0,-34),rounded(rim,8),13,holes=bores,bevel=.84)
    for p in (I,H,F,W,T):
        outer = 9.2 if p==T else 10.18
        bore = 6.08 if p!=W else 5.2
        panel.tube("Antique",(*p,-31),outer,18,hole=bore,n=32,bevel=.64)
        panel.tube("Steel",(*p,-42),outer+2,4.31,hole=bore,n=30,bevel=.42)
    for z in [-90,79]:
        panel.block("Iron",(-133,91,z),(171,27,15),5,1.77)
        panel.block("Steel",(-131,97,z+8),(165,4,2),2,.57)
        panel.block("Deep",(-57,88,z/2),(25,31,abs(z)),5,1.1)
        for x in [-183,-149,-93,-64]:
            screw(panel,(x,87,z+7.5),5)
    panel.block("Iron",(-69,-133,0),(44,23,118),6,1.55)
    # Reinforced edges and tapped cover flanges.
    panel.plate("Deep",(-59.4,0,0),rect(213,82,3,x=6,y=10),10.4,"x",
                holes=[circle(W.y,0,5,28)],bevel=.89)
    panel.tube("Antique",(-60,W.y,0),10,13,"x",hole=4.27,n=32,bevel=.54)
    panel.block("Deep",(-2,112,4),(118,16,72),4,1.32)
    panel.block("Enamel",(26,114,44),(175,16,18),4,1.18)
    for x in [-48,-2,34,66,103]:
        screw(panel,(x,114,53),3.77)
    panel.block("Iron",(-22,-147,4),(54,16,73),3,1.47)
    for x,y in [(-51,-101),(102,-75)]:
        panel.block("Steel",(x,y,16),(12,15,75),2,1)
    for x,y in [(-50,-94),(-50,12),(-43,104),(91,111),(136,88),(132,-97),(-34,-127)]:
        screw(panel,(x,y,-40.55),4.3,(0,0,-1))
    for y in (-29,27):
        panel.block("Enamel",(63,y,-25),(33,8,10),3,.74)
        screw(panel,(72,y,-19.95),2.7)
    return panel


def inspect_door():
    frame = Mesh("Beaded inspection door")
    opening = rect(148,100,18,7,x=25,y=-47)
    surround = rect(168,122,23,7,x=25,y=-47)
    frame.plate("Deep",(0,0,0),surround,8,holes=[opening],bevel=1.42)
    frame.plate("Antique",(0,0,4.04),inset(opening,-3.22),1.66,holes=[inset(opening,-.76)],bevel=.29)
    frame.plate("Pinstripe",(0,0,4.1),inset(surround,3.05),.49,holes=[inset(surround,4.2)])
    frame.plate("Glass",(0,0,-2),inset(opening,-.8),1.45,holes=[circle(*W,9.41,36)])
    for p in [(-45,5),(95,5),(95,-99),(-45,-99),(25,-102),(23,7)]:
        screw(frame,(*p,4.35),3.1)
    for y in [-76,-22]:
        frame.tube("Steel",(109,y,-.12),5.8,33,"y",n=28,bevel=.55)
        frame.tube("Antique",(109,y,-.12),6.47,13,"y",n=28,bevel=.65)
    return frame


def structure(head):
    reels(head)
    attach(head,"Pedestal",pedestal())
    attach(head,"Motor",motor(),(D.pilot.x,D.pilot.y,0))
    attach(head,"Casting",chassis())
    attach(head,"Door",inspect_door(),(0,0,59))
