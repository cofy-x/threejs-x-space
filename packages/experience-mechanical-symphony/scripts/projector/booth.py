"""Walnut rewind bench, stencilled tins, switchboard and auditorium."""

from math import cos, sin, tau
from random import Random

from spec import D, Mesh, attach, screw
from turning import circle, inset, rect, rotate, rounded_route

F = D.floor


def bench(root):
    work = Mesh("Oiled walnut bench")
    work.block("Iron",(-84,F-71,0),(2298,891,72),12,5,4,"y")
    for i in range(6):
        work.block("Wood",(-84,F-26,-370+i*148),(2307,147.66,52),8,2.1,4,"y")
    for z in (-443,443):
        work.block("Wood",(-84,F-55,z),(2311,86,22),4,1.87,4)
        work.block("Pinstripe",(-84,F-31,z*1.025),(2304,4,3),1,.61)
        work.block("Wood",(-84,F-101,z),(2310,17,42),4,2.34)
        for i in range(-5,6):
            screw(work,(-84+219*i,F-62,z*1.025),5.82)
    for x in (-976,-322,423,932):
        work.block("Deep",(x,F-435,0),(92,755,824),7,2.23)
        work.block("Wood",(x,F-439,397),(113,753,37),6,2.82)
    work.block("Deep",(-84,F-445,307),(2287,689,28),8,2.6)
    for x in (-634,60,673):
        work.block("Wood",(x,F-238,337),(513,191,34),9,2)
        work.tube("Tin",(x,F-227,366),18,30,n=25,bevel=4)
    # Counter and signal cables drop off the rear edge.
    for k in range(2):
        cable = [(-262-k*41,F+13,-90),(-395,F+7,-137-k*26),(-581,F+7,-165-k*61),
                 (-611-k*35,F+7,-288),(-572,F+7,-362-k*40),(-485,F+7,-485-k*62),
                 (-475,F-106,-511-k*59),(-490,F-445,-663)]
        work.sweep("Viton",rounded_route(cable,47,6),5.81,n=9)
    attach(root,"Desk",work)


def cans(root):
    group = Mesh("Safety film cans")
    rand = Random(3194)

    def tin(x,y,z,r,angle,tint="Tin",tag=False):
        group.turn(tint,(x,y,z),[(0,0),(r-9,0),(r-3,2),(r-3,31),
                   (r,33),(r,44),(r-2,46),(r-7,48.65),(r-11,47),(r-18,47),
                   (r-20,48.65),(r-22,48.65),(r-23,47),(r-25,48.65),(r-28,47),
                   (0,47)],"y",n=54)
        group.tube("Iron",(x,y+31,z),r+1,2.7,"y",n=54,hole=r-4)
        group.tube("Cut",(x,y+42,z),r+.45,4.8,"y",n=54,hole=r-4,bevel=.79)
        # Worn packing band wraps the side, with a red press registration line.
        def band(mat,h,w,t,length):
            steps = max(6,int(length/4))
            a = length/(r-2)/2
            edge = [(sin(angle+a*(i*2/steps-1))*(r+t-3),-cos(angle+a*(i*2/steps-1))*(r+t-3))
                    for i in range(steps+1)]
            edge += [(u*.993,v*.993) for u,v in reversed(edge)]
            group.plate(mat,(x,y+h,z),edge,w,"y")
        band("Paper",16,24,.82,92)
        band("Ruby",24,1.65,1.22,88)
        band("Ink",13.7,4.4,1.24,35)
        if tag:
            # The exposed lid carries a pair of narrow rule lines around a blank
            # field. The web version inks this with a generated studio stamp.
            pos = (x,y+47.38,z)
            size = rect(135,79,8.5)
            edges = [(u+rand.uniform(-.63,.63),v+rand.uniform(-.72,.72)) for u,v in size]
            group.plate("Paper",pos,rotate(edges,angle),.82,"y")
            for d in (4,6):
                group.plate("Leather",(x,y+47.94,z),rotate(inset(size,d),angle),.3,"y",
                            holes=[rotate(inset(size,d+.72),angle)])
            for ox,oy in ((-58,29),(58,29),(-58,-29),(58,-29)):
                group.plate("Leather",(x,y+47.94,z),rotate(circle(ox,oy,1.56,8),angle),.3,"y")

    # A reel measures 251 mm across. The sleeves leave room for both rolled rims.
    tin(473,F,105,141,.28)
    tin(482,F+48.65,92,141,-.26,"Deep")
    tin(476,F+97.3,106,141,-.11,"Tin",True)
    tin(711,F,-176,146,.49,"Tin")
    tin(721,F+48.65,-160,145,.61,"Iron",True)
    tin(-681,F,36,138,-.49,"Deep")
    tin(-666,F+48.65,29,138,.38)
    tin(-671,F+97.3,27,138,.14,"Iron",True)
    attach(root,"Tins",group)


def projection_port(root):
    wall = Mesh("Plaster partition with double reveal")
    aperture = rect(401,620,7)
    wall.plate("Paint",(1120,0,0),rect(3000,5900),85,"x",holes=[aperture],bevel=2)
    wall.plate("Wood",(1118,0,0),rect(464,686,8),139,"x",
               holes=[rect(387,602,6)],bevel=3)
    for x in (1046,1190):
        wall.plate("Iron",(x,0,0),rect(411,626,5),11,"x",
                   holes=[rect(380,595,5)],bevel=1.84)
        wall.plate("Pinstripe",(x,0,0),rect(400,615,3),13,"x",
                   holes=[rect(395,610,4)],bevel=.67)
    for z in (-302,-150,0,150,302):
        for y in (-213,213):
            screw(wall,(1048,y,z),6.87,(-1,0,0),"Tin")
    wall.block("Wood",(1054,-233,0),(191,38,755),7,3.6)
    wall.block("Tin",(1053,-213,0),(188,4,714),2,1.44)
    for z in (-662,-419,412,660):
        wall.block("Wood",(1066,-549,z),(32,860,43),5,2.09)
    wall.block("Wood",(1060,-378,0),(46,89,5870),5,2.09)
    attach(root,"Port",wall)


def panelling(root):
    wall = Mesh("Green lime and tongue-and-groove")
    wall.block("Paint",(-2190,0,-967),(6550,4460,54),12,5)
    for y,h in [(-101,38),(-73,12),(-60,6),(-820,136),(718,67)]:
        wall.block("Wood",(-2190,y,-918),(6551,h,64),5,1.42)
    wall.block("Pinstripe",(-2189,-73,-884),(6540,3.4,7),.8,.61)
    for k in range(-15,6):
        x = k*194
        wall.block("Deep",(x,-474,-931),(192,748,24),4,1.35)
        wall.block("Wood",(x+78,-474,-916),(17,748,12),3,1.2)
    # Ribbed porcelain knife switches and four trunking lines in the background.
    wall.block("Wood",(-760,170,-908),(285,422,45),8,2)
    for k in range(4):
        x = -861+k*69
        wall.tube("Iron",(x,786,-911),9,851,"y",n=14)
        for y in (402,533,710):
            wall.tube("Antique",(x,y,-911),12,14,"y",n=14,bevel=2)
        wall.block("Iron",(x,183,-873),(52,342,33),3,1.1)
        for y in (104,271):
            wall.tube("Ivory",(x,y,-842),19,36,n=16,bevel=2.2)
            wall.tube("Antique",(x,y,-823),18.8,13,n=16,bevel=2)
        wall.block("Copper",(x,187,-814),(22,165,11),2,1)
        wall.tube("Bakelite",(x,159,-797),15,34,n=16,bevel=2)
        wall.block("Paper",(x,45,-851),(44,24,2),.94,.17)
    for x in (-1164,-1129,593,625,652):
        wall.tube("Iron",(x,125,-889),9,2130,"y",n=12)
        for y in (-459,-147,98,409,734):
            wall.tube("Tin",(x,y,-889),12.8,21,"y",n=14,bevel=2)
            wall.block("Iron",(x,y,-917),(35,19,42),3,.46)
    # A gilded bulb under a spun green shade.
    x,y,z = -984,226,-783
    wall.tube("Enamel",(x,y+86,-917),45,49,n=22,bevel=3)
    wall.sweep("Antique",rounded_route([(x,y+86,-896),(x,y+86,z),(x,y+34,z)],21),7,n=10)
    wall.turn("Deep",(x,y,z),[(94,-13),(94,0),(55,18),(28,32),(26,54),(0,54),
              (0,28),(25,28),(51,16),(91,-2),(91,-13)],"y",n=36)
    wall.tube("Antique",(x,y-9,z),95,11,"y",hole=89,n=40,bevel=1.5)
    wall.turn("Sconce",(x,y,z),[(0,-36),(16,-30),(24,-17),(25,0),(11,24),(0,28)],"y",n=30)
    attach(root,"Wall",wall)


def proscenium(root):
    stage = Mesh("Black masking and wine velvet")
    x = D.screen
    stage.block("Ink",(x+86,0,0),(2022,3518,101),14,7,4,"x")
    stage.block("Screen",(x+4,0,0),(1200,2134,8),2,1.5,3,"x")
    stage.plate("Viton",(x,0,0),rect(1284,2218,14),31,"x",holes=[rect(1201,2135,7)],bevel=2)
    stage.plate("Tin",(x+17,0,0),rect(1298,2232,11),11,"x",holes=[rect(1286,2220,11)],bevel=1)
    rand = Random(4895)
    for side in (-1,1):
        hem = []
        width = 580
        for p in range(146):
            u = p/145
            a = tau*(8*u+.041*sin(37*u)+.021*cos(62*u))
            hem.append((x-66+36*sin(a)+8*sin(2*a+.3)+rand.uniform(-1.3,1.3),side*(1098+width*u)))
        hem += [(x+7,z) for x,z in reversed(hem)]
        stage.plate("Border",(0,0,0),hem,1840,"y")
    for k in (-1,1):
        stage.block("Border",(x+4,k*784,0),(114,279,2200),8,3)
        stage.block("Pinstripe",(x-54,k*672,0),(6,6,2200),2,1.6)
    attach(root,"Auditorium",stage)


def booth():
    root = attach(None,"Booth")
    bench(root)
    cans(root)
    projection_port(root)
    panelling(root)
    proscenium(root)
