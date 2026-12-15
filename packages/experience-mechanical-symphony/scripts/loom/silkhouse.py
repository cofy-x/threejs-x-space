"""An open work bay, clerestory windows, drying silk and a bobbin maker's bench."""
from math import cos, pi, sin, tau
from random import Random

from joinery import Carving, D, V, I, J, K, origin

GROUND = D["floor"]
TINTS = ("Ivory","Carmine","Honey","Indigo","BlueSilk","Jade")


def floorboards(parent):
    rng=Random(916)
    s=Carving()
    for i in range(44):
        z=(i-21.5)*.326
        a=-7.22
        while a<7.22:
            b=min(a+rng.uniform(2.5,5.23),7.22)
            if 7.22-b<1.13:
                b=7.22
            s.box("Boards",((a+b)/2,GROUND-.047,z),(b-a-.006,.094,.322),.0035)
            for x in (a+.057,b-.045):
                for side in (-1,1):
                    s.disk("Nail",(x,GROUND,z+.101*side),J,.007,.001,6)
            a=b
    s.finish(parent,"FloorBoards",weighted=True)


def screen(parent,name,normal,slide,panels):
    s=Carving()
    n, u = V(normal), V(slide)
    base = n*6.68
    def center(x,y,z):
        return base+x*u+y*J-z*n
    def block(mat,x,y,z,w,h,d,bevel=0):
        p = w*u + h*J + d*n
        s.box(mat,center(x,y,z),[abs(x) for x in p],bevel)
    for i in range(-3,3):
        x=(i+.5)*2.2
        block("Panel",x,-1.64,0,2.2,1.52,.207)
        block("Lintel",x,4.39,0,2.2,1.49,.207)
        if i not in panels:
            block("Lime",x,1.38,-.056,2.2,4.6,.103)
            block("Panel",x,1.27,.066,.053,4.3,.058)
        else:
            block("Skylight",x,1.364,-.082,2.144,4.49,.01)
            for j in range(1,12):
                block("Lattice",x-1.068+j*.178,1.344,.036,.024,4.428,.06)
            for j in range(14):
                block("Lattice",x,3.401-j*.313,.054,2.122,.025,.044)
            for a in (-.641,.641):
                block("Panel",x+a,1.367,.064,.056,4.388,.064)
        for y in (-2.25,-.916,-.741,3.578):
            block("Lintel",x,y,.133,2.205,.115,.184,.005)
        for j in range(6):
            block("Panel",x-.893+j*.351,-1.61,.117,.037,1.336,.044)
        block("Lintel",x-1.102,.984,.142,.203,6.768,.207,.013)
        block("Nail",x-1.102,-2.258,.144,.235,.318,.266,.008)
        block("Panel",x-1.102,3.329,.134,.264,.122,.247,.008)
    s.finish(parent,name,weighted=True)


def rafters(parent):
    s=Carving()
    s.box("Panel",(0,5.169,0),(13.649,.161,13.649))
    for x in (-4.4,4.4):
        s.box("Lintel",(x,4.126,0),(.289,.413,13.479),.019)
        for z in (-4.84,-.484,3.916):
            s.box("Lintel",(x,1.009,z),(.252,6.822,.252),.014)
            s.box("Rosewood",(x,3.848,z),(.364,.223,.368),.009)
            s.box("Nail",(x,-2.263,z),(.282,.274,.292),.006)
            for sign in (-1,1):
                s.beam("Panel",(x,3.135,z),(x,4.086,z+sign*.914),.151,.166,.008)
    for z in range(-6,7,2):
        s.box("Lintel",(0,4.482,z),(13.322,.383,.249),.015)
        for x in range(-6,7):
            s.box("Panel",(x,4.798,z),(.098,.102,2.053))
    s.finish(parent,"Rafters",weighted=True)


def racks(parent):
    s=Carving()
    # Deep display shelves stacked with conical bobbins, reels and spindle boxes.
    rng=Random(831)
    positions={name:[] for name in TINTS}
    for x,z in ((-3.784,-5.879),(-.705,-5.884),(3.126,-5.762)):
        for side in (-1,1):
            for j in (-1,1):
                s.box("Lintel",(x+side*1.419,-.757,z+j*.366),(.09,3.286,.091),.006)
        for level in range(5):
            y=-2.269+level*.636
            s.box("Panel",(x,y,z),(2.972,.075,.913),.007)
            s.box("Oak",(x,y,z+.439),(3.009,.094,.046),.004)
            if (level+round(x))%3:
                for i in range(10):
                    c=(x-1.224+i*.268,y+.046,z+rng.uniform(.027,.224))
                    positions[TINTS[(i//3+level+round(x))%len(TINTS)]].append(c)
            else:
                for j in range(4):
                    a = x-1.011+j*.664
                    s.box("Lintel",(a,y+.263,z),(.621,.453,.718),.009)
                    s.box("Panel",(a,y+.264,z+.354),(.577,.399,.036),.006)
                    s.box("Bronze",(a,y+.287,z+.387),(.161,.073,.031),.003)
                    s.disk("Brass",(a,y+.286,z+.424),K,.025,.052,12)
    s.finish(parent,"SilkCabinets",weighted=True)
    for tint,points in positions.items():
        bobbin=Carving()
        bobbin.spindle("Oak",(0,0,0),J,[(0,.113),(.04,.113),(.05,.033),(.435,.033),
            (.44,.111),(.462,.111),(.472,.029),(.514,.029)],12)
        bobbin.spindle(tint,(0,0,0),J,[(.046,.077),(.08,.105),(.364,.084),(.43,.056)],16)
        bobbin.finish(parent,tint+"Spools",positions=points)


def reeling(parent):
    s=Carving()
    # A low reeling table, a set of loose bobbins and a skein swift.
    x,z=3.68,-2.375
    for side in (-1,1):
        for j in (-1,1):
            s.box("Lintel",(x+side*.414,-1.84,z+j*1.236),(.115,1.12,.119),.006)
        s.box("Panel",(x+side*.406,-1.528,z),(.091,.181,2.792),.007)
    s.box("Walnut",(x,-1.337,z),(1.152,.12,2.883),.012)
    s.box("Panel",(x,-2.016,z),(.966,.088,2.582),.008)
    for j in range(6):
        c=V((x-.167+.31*(j%2),-1.279,z+.389*(j//2)))
        s.spindle("Oak",c,J,[(0,.134),(.034,.134),(.046,.038),(.446,.036),(.458,.134),(.486,.134)],18)
        s.spindle(TINTS[(j+1)%6],c,J,[(.034,.076),(.098,.126),(.329,.102),(.455,.042)],24)
        for k in range(9):
            s.disk(TINTS[(j+1)%6],c+J*(.107+.025*k),J,.129-.0026*k,.006,14)
    c=V((x,-.616,z-.803))
    s.disk("Rosewood",c-J*.514,J,.212,.308,18)
    s.disk("Walnut",c,J,.05,1.352,18)
    s.disk("Brass",c,J,.093,.152,16)
    for k in range(8):
        a=k*pi/4
        u=I*cos(a)+K*sin(a)
        v=I*cos(a+pi/4)+K*sin(a+pi/4)
        s.beam("Oak",c,c+u*.472,.024,.032)
        s.disk("Walnut",c+u*.449,J,.016,.496,10)
        for i in range(15):
            y=-.119+i*.017+.012*sin(13*i+k*7)
            s.cylinder("Ivory",c+u*.471+J*y,c+v*.471+J*y,.006,5)
    s.finish(parent,"SwiftAndTable",weighted=True)


def hanging(parent):
    s=Carving()
    # Folded bolts over a hand rail at the back of the hall.
    s.disk("Oak",(5.442,2.176,-1.822),K,.051,4.182,16)
    for j in range(5):
        x=5.442
        z=-3.348+j*.762
        tone=("Indigo","Honey","Carmine","Ivory","Jade")[j]
        rows=[]
        for k in range(34):
            a=k/33
            v=z+(a-.5)*.714
            q=.097*sin(21*a)+.045*sin(36*a)
            bottom=-1.487-.086*cos(18*a)+.64*sin(j*4)
            rows.append([(x+u,vv,v) for u,vv in (
                (q,bottom),(.69*q,.216),(.06,2.127),(.027,2.224),(-.048,2.221),
                (-.073,2.109),(.627*q-.082,.421),(q-.008,bottom))])
        s.loft(tone,rows)
    # Two warm paper lanterns, each with its own slatted wood cage.
    for x,y,z in ((3.81,1.711,-3.953),(-3.965,1.269,-2.625)):
        c=V((x,y,z))
        s.disk("Blackiron",c+1.47*J,J,.011,2.952,8)
        s.spindle("Lamp",c,J,[(-.324,.173),(-.237,.221),(.218,.221),(.289,.164)],28)
        for i in (-1,1):
            s.disk("Panel",c+i*.306*J,J,.184,.048,24)
        for j in range(14):
            s.rim("Oak",c+J*(-.23+.034*j),J,.226,.006,.012,22)
        for j in range(5):
            a=tau*j/5
            s.disk("Panel",c+.225*(I*cos(a)+K*sin(a)),J,.008,.498,6)
    s.finish(parent,"BoltsAndLanterns",weighted=True)


def build_house(parent):
    floorboards(parent)
    screen(parent,"WestClerestory",-I,K,(-2,-1,0,1))
    screen(parent,"EastWall",I,K,(1,))
    screen(parent,"NorthWindow",-K,I,(0,1,2))
    screen(parent,"SouthWall",K,I,(-1,0))
    rafters(parent)
    racks(parent)
    reeling(parent)
    hanging(parent)
