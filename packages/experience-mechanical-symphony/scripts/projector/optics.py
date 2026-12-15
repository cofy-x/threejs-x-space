"""Arched lamp house, reflector, condenser, objective, iris and operator controls."""

from math import acos, atan2, cos, hypot, log2, pi, sin, tau
from mathutils import Matrix

from spec import D, Mesh, arc, attach, knurl, rounded, screw
from turning import circle, inset, rect, rotate, rounded_route


def mark(mesh,text,center,height,mat="Ink",angle=0):
    """Simple engraved instrument numerals built from lettering strokes."""
    font = {
        "0": [[(1,1),(3,1),(4,2),(4,6),(3,7),(1,7),(0,6),(0,2),(1,1)]],
        "1": [[(1,6),(2.4,7),(2.4,1)],[(1,1),(4,1)]],
        "2": [[(0,6),(1,7),(3,7),(4,6),(4,5),(0,1),(4,1)]],
        "4": [[(3,1),(3,7),(0,3),(4,3)]],
        "5": [[(4,7),(0,7),(0,4),(3,4),(4,3),(4,2),(3,1),(0,1)]],
        "6": [[(4,7),(2,7),(0,5),(0,2),(1,1),(3,1),(4,2),(4,3),(3,4),(0,4)]],
        "8": [[(1,4),(0,5),(0,6),(1,7),(3,7),(4,6),(4,5),(3,4),(1,4),
               (0,3),(0,2),(1,1),(3,1),(4,2),(4,3),(3,4)]],
        "A": [[(0,1),(2,7),(4,1)],[(1,3),(3,3)]],
        "I": [[(2,1),(2,7)]],
        ".": [[(2,1),(2,1.68)]],
    }
    scale = height/6
    for i,char in enumerate(text):
        dx = (i+.5-len(text)/2)*5.8-2
        for line in font[char]:
            for (a,b),(c,e) in zip(line,line[1:]):
                length = hypot(c-a,e-b)*scale
                theta = atan2(e-b,c-a)
                shape = rotate(rect(length+.53*scale,.73*scale),theta)
                path = [(x+scale*(dx+(a+c)/2),y+scale*(-4+(b+e)/2)) for x,y in shape]
                mesh.plate(mat,center,path,.095,Matrix.Rotation(angle,3,"X"))


def hood():
    lamp = Mesh("Rolled and fluted lamp housing")
    def roof(inner,outer,n=44):
        return arc(33,0,outer,-pi/2,pi/2,n)+arc(33,0,inner,pi/2,-pi/2,n)
    lamp.plate("Enamel",(-255,0,0),roof(86,92),286,"x",bevel=1.05)
    case = [(-95,-79),(-81,-92)]+arc(33,0,92,-pi/2,pi/2,46)+[(-81,92),(-95,79)]
    lamp.plate("Deep",(-399,0,0),case,8,"x",holes=[circle(0,0,30,46)],bevel=2.35)
    lamp.plate("Deep",(-111.5,0,0),case,9,"x",holes=[circle(0,0,42.3,56)],bevel=1.92)
    lamp.block("Iron",(-255,-91,0),(286,10,174),2,1.15)
    for z in [-89,89]:
        sign = 1 if z>0 else -1
        latch = rect(43,31,4,4,x=-257,y=-7)
        cooling = [rect(6.4,38,3,4,x=-372+i*13,y=-.2) for i in range(7)]
        if sign<0:
            cooling += [rect(6.4,74,3,4,x=-219+i*12,y=-21) for i in range(8)]
        lamp.plate("Enamel",(0,0,z),rect(285,124,3,3,x=-255,y=-27.5),6.4,
                   holes=cooling+[latch],bevel=.77)
        lamp.plate("Antique",(0,0,sign*94),inset(latch,-5.75),6,holes=[inset(latch,.1)],bevel=.71)
        lamp.plate("Glass",(0,0,sign*91),inset(latch,-.25),1.5)
        for x in [-281.5,-232.5]:
            for y in [-25,11]:
                screw(lamp,(x,y,sign*97),2.18,(0,0,sign))
        for i in range(7):
            x = -372+i*13
            lamp.block("Deep",(x-3.5,0,z+sign*3.71),(2.34,38,4.5),.86,.29)
        for y in [-81,29]:
            lamp.block("Deep",(-255,y,z+sign*2),(275,9,7),1.5,.92)
            lamp.block("Pinstripe",(-255,y,z+sign*6),(273,1.7,1.56),.5,.31)
        for x in [-370,-321,-272,-224,-157]:
            screw(lamp,(x,29,z+sign*6.8),2.84,(0,0,sign))
            screw(lamp,(x,-81,z+sign*6.8),2.84,(0,0,sign))
    for i,x in enumerate([-390.5,-298,-124]):
        lamp.plate("Deep",(x,0,0),roof(91,97),12,"x",bevel=1.21)
        lamp.plate("Pinstripe",(x,0,0),roof(96.35,97.71),2.9,"x",bevel=.31)
        for side in (-1,1):
            lamp.block("Deep",(x,-27,side*93.5),(12,122,7),2,.95)
            for y in [-62,4]:
                screw(lamp,(x,y,side*97),3,(0,0,side))
    for i in range(12):
        x = -271+11.2*i
        lamp.plate("Deep",(x,0,0),roof(91.5,94.6),3.75,"x",bevel=.72)
    # Finned exhaust on the crown of the lamp house.
    lamp.turn("Iron",(-345,0,0),[(41,113),(41,128),(36,132),(33,135),(33,167),
              (37,170),(37,175),(30,176),(27,172),(27,110)],"y",n=44)
    for y in [131,140,149,158,167]:
        lamp.tube("Deep",(-345,y,0),43,4,"y",hole=31,n=48,bevel=.95)
    lamp.tube("Antique",(-345,174,0),38,4.4,"y",hole=28,n=44,bevel=.87)
    for x,z in circle(-345,0,31.7,4):
        lamp.tube("Steel",(x,180,z),2.5,11,"y",n=12)
    lamp.turn("Deep",(-345,0,0),[(0,183),(44,183),(45,186),(41,190),(27,194),(0,196)],"y",n=42)
    # Reflector adjustment at the rear.
    lamp.tube("Iron",(-402,0,0),43,14,"x",hole=13,n=52,bevel=1.27)
    for y,z in circle(0,0,35,8):
        screw(lamp,(-409,y,z),3.3,(-1,0,0))
    lamp.tube("Steel",(-416,0,0),12,27,"x",n=26,bevel=.75)
    lamp.tube("Antique",(-430,0,0),20.4,14,"x",n=38,bevel=.86)
    knurl(lamp,"Gold",(-430,0,0),21.1,8.8,"x",64,relief=.86,bore=20.1)
    for x in [-365,-151]:
        lamp.block("Iron",(x,-95,0),(34,9,174),2,1.35)
    return lamp


def light():
    light = Mesh("Paraboloid and condenser pair")
    polished = [(r,-305+r*r/176) for r in range(16,79,4)]
    light.turn("Bright",(0,0,0),polished+[(r,x-3.3) for r,x in reversed(polished)],"x",n=48)
    light.tube("Steel",(-351,0,0),15.6,106,"x",n=36,bevel=.85)
    light.tube("Antique",(-300,0,0),20,17,"x",hole=8,n=36,bevel=1)
    for y,z in circle(0,0,69,3):
        light.tube("Steel",(-338,y,z),3.6,114,"x",n=20,bevel=.5)
    light.tube("Ivory",(-257,-53,0),14,50,"y",n=28,bevel=1.2)
    for y in [-45,-38,-31]:
        light.tube("Copper",(-257,y,0),16,5,"y",hole=12,n=28,bevel=.76)
    light.tube("Iron",(-257,-80,0),24,15,"y",n=32,bevel=1.6)
    light.turn("Glass",(-257,0,0),[(14,-29),(17,-25),(20,-16),(23,8),(22,19),(19,24),
               (12,28),(0,30),(0,28),(10,27),(17,23),(20,19),(21,8),(18,-16),(12,-29)],"y",n=42)
    light.tube("Arc",(-257,-.8,0),6.2,34,"y",n=22,bevel=1.21)
    for s in (-1,1):
        light.sweep("Bright",rounded_route([(-257,-32,s*8),(-257,23,s*9),
                  (-257,22,s*2),(-257,14,s*2)],3),1.08,10)
    light.turn("Deep",(0,0,0),[(72,-206),(73,-202),(73,-195),(67,-190),(62,-187),
              (54,-141),(46,-134),(42,-121),(42,-94),(38,-89),(32,-89),(32,-124),
              (41,-143),(54,-184),(64,-204)],"x",n=56)
    for x,r in [(-201,75),(-182,64),(-163,60),(-141,55),(-131,48),(-104,47)]:
        light.tube("Antique",(x,0,0),r,4,"x",hole=r-7,n=46,bevel=.76)
    for x,r in [(-200,64),(-179,53),(-102,33)]:
        glass(light,x,r)
    return light


def glass(mesh,x,r,mat="Lens"):
    surface = [(r*t, x-r*(.18-.12*t*t)) for t in (0,.2,.4,.6,.8,1)]
    surface += [(r*t, x+r*(.25-.2*t*t)) for t in (1,.8,.6,.4,.2,0)]
    mesh.turn(mat,(0,0,0),surface,"x",n=52)


def iris(barrel):
    leaf = Mesh("Blackened iris blade")
    shape = [(0,-3),(4.1,-3),(9.4,1),(14,11),(15.8,23),(14.3,34),(9.6,43),(0,44)]
    leaf.plate("Steel",(0,0,0),rounded(shape,1.6),.123,"x")
    leaf.plate("Blue",(.061,0,0),rect(.62,38,.23,2,.42,19),.032,"x")
    blades = attach(barrel,"Aperture")
    for i,(y,z) in enumerate(circle(0,0,28,10)):
        blade = attach(blades,f"Leaf{i:02}",leaf,(244+i*.176,y,z))
        blade.rotation_euler.x = i*tau/10 + acos(50/(2.8*56))
    mount = Mesh("Aperture carrier")
    mount.tube("Ink",(242.7,0,0),35.7,2.1,"x",hole=24,n=52,bevel=.38)
    mount.tube("Ink",(247.3,0,0),35.7,2.8,"x",hole=24,n=52,bevel=.47)
    for y,z in circle(0,0,28,10):
        screw(mount,(248.7,y,z),2.2,"x")
    attach(blades,"IrisPlate",mount)
    ring = Mesh("Engraved f-stop collar")
    ring.tube("Ink",(241.5,0,0),45.67,11.48,"x",hole=42.82,n=128,bevel=.63)
    knurl(ring,"Steel",(245.36,0,0),46.7,3.37,"x",88,1.06,45.24)
    for stop in [2,2.8,4,5.6,8]:
        a = -.446*log2(stop/2.8)
        mark(ring,str(stop),(240.04,-45.76*sin(a),45.76*cos(a)),2.09,"Ivory",a)
    attach(blades,"IrisRing",ring)


def objective(head):
    barrel = attach(head,"Objective")
    tube = Mesh("Projection barrel")
    tube.turn("Iron",(0,0,0),[(23,81),(27,81),(30,85),(30,102),(34,108),(36,111),
              (36,133),(41,139),(41,162),(38,165),(35,167),(35,195),(31,195),
              (31,139),(27,128),(25,107),(20,94),(20,82)],"x",n=72)
    for x,r,width,finish in [(93,31,4,"Steel"),(103,33,5,"Antique"),(120,40,12,"Enamel"),
                              (138,43,4,"Bright"),(150,43,9,"Antique"),(163,43,5,"Iron")]:
        tube.tube(finish,(x,0,0),r,width,"x",n=60,hole=r-5.5,bevel=.65)
    glass(tube,91,21)
    glass(tube,131,29)
    tube.block("Deep",(121,-40,0),(28,16,69),5,1.53)
    tube.block("Enamel",(121,-41,-36),(41,20,31),5,1.47)
    for y,z in circle(0,0,41,10):
        screw(tube,(148,y,z),1.86,(-1,0,0))
    attach(barrel,"Prime",tube)

    focus = Mesh("Helical focus sleeve")
    focus.turn("Antique",(0,0,0),[(36,169),(40,169),(42,172),(42,212),(41,220),(38,222),
               (36,222)],"x",n=80)
    knurl(focus,"Gold",(191,0,0),43.57,21,"x",128,1.55,41.74)
    for x in (173,177,181,203,207):
        focus.tube("Iron",(x,0,0),42.4,1.15,"x",n=80,hole=41.7)
    for j in range(80):
        a = j*tau/80
        focus.plate("Ink",(214 if j%5 else 213,0,0),
                   rotate([(41.8,-.36),(42.63,-.36),(42.63,.36),(41.8,.36)],a),
                   3.9 if j%5 else 6,"x")
    attach(barrel,"Focus",focus)

    cell = Mesh("Blackened optical bench")
    cell.turn("Ink",(0,0,0),[(34,196),(35.6,197),(35.6,224.6),(41.4,226),(42.4,232),
              (42.4,267),(37.2,268),(36,229),(31.8,224),(31.7,196)],"x",n=64)
    cell.tube("Antique",(230,0,0),47.4,8,"x",hole=41,n=72,bevel=.67)
    cell.plate("Ruby",(231,0,47.49),[(-1.62,-1.42),(2,0),(-1.62,1.42)],.22)
    glass(cell,215,31.4)
    for x in [253,258,263]:
        cell.tube("Iron",(x,0,0),42.88,2.7,"x",hole=41.77,n=64,bevel=.52)
    attach(barrel,"Cell",cell)
    iris(barrel)

    zoom = Mesh("Front coated doublet")
    zoom.turn("Antique",(0,0,0),[(47.6,249),(49,249),(50,251),(50,261),(52,265),
              (52,277),(55,278),(55,305),(53,309),(47,309),(47,282),(44,275),
              (43.4,271),(43.4,258),(47.6,255)],"x",n=84)
    zoom.tube("Ink",(262,0,0),51.2,15,"x",hole=49.6,n=76,bevel=.41)
    knurl(zoom,"Iron",(261,0,0),52,12,"x",136,.93,50.92)
    zoom.tube("Gold",(279,0,0),56.4,4,"x",hole=53.8,n=80,bevel=.62)
    zoom.tube("Bakelite",(289,0,0),55.6,13.6,"x",hole=54.94,n=80)
    zoom.tube("Ink",(301,0,0),47.6,17,"x",hole=39,n=80,bevel=.71)
    zoom.tube("Bright",(309,0,0),52.8,2.52,"x",hole=48.7,n=92,bevel=.62)
    zoom.tube("Steel",(309,0,0),40.2,2.92,"x",hole=38.6,n=88,bevel=.51)
    for y,z in circle(0,0,44,6):
        screw(zoom,(309.5,y,z),1.91,"x")
    glass(zoom,283.6,41,"Glass")
    glass(zoom,302,39)
    attach(barrel,"Zoom",zoom)


def switchgear(head):
    panel = Mesh("Bakelite control plate")
    panel.block("Iron",(-343,-51,99),(89,51,10),6.4,1.23)
    panel.plate("Antique",(-343,-51,104.3),rect(85,48,5),1.4,holes=[rect(82.4,45.4,4.2)],bevel=.26)
    for x in [-381,-305]:
        for y in [-71,-31]:
            screw(panel,(x,y,104),2.46)
    panel.tube("Antique",(-356,-55,109),15,10,hole=7.2,n=32,bevel=.6)
    panel.tube("Steel",(-356,-55,114.7),12.8,5.1,hole=6,n=6,bevel=.65)
    panel.tube("Gold",(-322,-51,107),10,7,n=28,bevel=.76)
    panel.tube("Pilot",(-322,-51,112),7.2,5,n=30,bevel=1.68)
    panel.block("Ivory",(-322,-66,104),(16,1.7,.37),.58,.14)
    mark(panel,"0",(-372,-39,104.15),5.42,"Ivory")
    mark(panel,"I",(-341,-39,104.15),5.42,"Ivory")
    attach(head,"Switchboard",panel)
    handle = Mesh("Main knife switch")
    handle.tube("Steel",(0,0,0),6.9,17,n=28,bevel=.91)
    handle.tube("Antique",(0,11,5.3),4.05,22,"y",n=26,bevel=.44)
    handle.turn("Gold",(0,0,5.3),[(0,13),(6,13),(7,14),(8.2,26),(8.4,29),(7.35,31),(0,31)],
                "y",n=36)
    for y in [17,21,25]:
        handle.tube("Bakelite",(0,y,5.3),7.9,.84,"y",n=28,hole=6.74)
    screw(handle,(0,0,8.5),4)
    attach(head,"Switch",handle,(-356,-55,117.3),-.58)

    meter = Mesh("Illuminated ammeter")
    meter.tube("Iron",(-183,-25,96),43,14,n=56,bevel=2.42)
    meter.tube("Antique",(-183,-25,106),39,9,hole=32,n=62,bevel=1.34)
    meter.tube("Ivory",(-183,-25,103),32.2,1.4,n=58)
    meter.tube("Glass",(-183,-25,108.5),32.3,1,n=58)
    for x,y in circle(-183,-25,35.41,4,pi/4):
        screw(meter,(x,y,110.5),1.97)
    for i in range(31):
        angle = .67 + (pi-1.34)*i/30
        tick = rect(5.85 if i%5==0 else 2.94,.77 if i%5==0 else .44,x=33.8)
        meter.plate("Ink" if i>5 else "Ruby",(-183,-36,103.9),rotate(tick,angle),.31)
    meter.tube("Antique",(-183,-36,105.9),5.5,4.4,n=22,bevel=.56)
    meter.block("Ink",(-183,-47,103.9),(18,1,.5),.46,.19)
    mark(meter,"A",(-183,-19,103.85),5)
    for j,number in enumerate(("0","5","10","15","20")):
        a = .64+(pi-1.28)*(1-j/4)
        mark(meter,number,(-183+25*cos(a),-36+25*sin(a),103.83),3.78)
    attach(head,"Ammeter",meter)
    needle = Mesh("Moving coil")
    needle.plate("Ruby",(0,0,0),[(-1.2,-6),(1.2,-6),(.3,32),(-.3,32)],.89)
    attach(head,"Needle",needle,(-183,-36,105.4),-.53)


def auxiliaries(head):
    aux = Mesh("Caged exciter light and lubrication")
    aux.sweep("Antique",rounded_route([(-85,92,39),(-85,158,39),(-68,175,42),
              (-15,175,46),(8,156,44),(8,139,42)],14),4.12,14)
    aux.tube("Iron",(-85,107,39),10,26,"y",n=22,bevel=.58)
    aux.block("Enamel",(-85,95,56),(24,15,61),3,.61)
    aux.turn("Antique",(8,0,42),[(17,125),(22,125),(22,128),(15,132),(11,145),
             (9,149),(0,149),(0,138),(10,138)],"y",n=34)
    aux.tube("Lamp",(8,121.7,42),13,7.52,"y",n=34,bevel=2.15)
    aux.tube("Steel",(8,128,42),22.5,3,"y",hole=18,n=36,bevel=.75)
    for x in [-37,17]:
        aux.turn("Antique",(x,0,0),[(0,107),(6.8,107),(7.5,118),(5.32,122),
                 (9,125),(8.8,128),(0,129)],"y",n=24)
    aux.sweep("Copper",rounded_route([(-278,-75,87),(-278,-168,87),(-257,-187,87),
              (-202,-187,65),(-153,-181,37)],17),4.25,12)
    aux.sweep("Viton",rounded_route([(-359,-66,87),(-359,-179,94),(-324,-212,103),
              (-295,-254,83),(-232,-319,47),(-228,-412,42)],19),5.29,12)
    for z in (-1,1):
        aux.sweep("Steel",rounded_route([(-380,0,z*93),(-380,-108,z*101),
                  (-341,-112,z*101),(-313,-112,z*87)],12),2.34,10)
    attach(head,"Controls",aux)


def optics(head):
    attach(head,"Hood",hood())
    attach(head,"Condenser",light())
    objective(head)
    switchgear(head)
    auxiliaries(head)
