"""Flying shuttle, pendulous reed, four-bar drive, beams and warp brake."""
from math import cos, sin, pi, tau
from joinery import Carving, D, DX, ENDS, WIDTH, FRONT, R, Y, HY, HZ, CY, CZ, CRANK, L, V, I, J, K, origin


def wheel(root):
    crank = origin(root,"Crank",0,CY,CZ)
    s = Carving()
    x = -1.995
    # Opposing crank webs joined by a smaller shaft beneath the warp line.
    for side in (-1,1):
        p = V((1.94*side,0,0))
        s.disk("Blackiron",p,I,.276,.051,56,.004)
        s.rim("Brass",p-.027*side*I,I,.26,.009,.015,56)
        s.disk("Steel",p+CRANK*K-.041*side*I,I,.031,.122,24,.003)
        s.disk("Brass",p+CRANK*K-.118*side*I,I,.042,.018,16,.002)
        s.disk("Blackiron",p-.062*side*I,I,.048,.134,20)
        for k in range(4):
            a=tau*(k+.5)/4
            q = p+.026*side*I + .138*(J*cos(a)+K*sin(a))
            s.pin(q,side*I,.017)
    # Broad rolled rim and six tapered spokes with inlaid ribs.
    p = V((x,0,0))
    s.spindle("Bronze",p,I,[(-.038,.42),(-.034,.439),(-.018,.453),(.015,.453),
        (.035,.444),(.039,.434),(.033,.399),(.022,.388),(-.022,.388),(-.036,.4)],84,closed=True)
    s.rim("Brass",p-I*.036,I,.424,.009,.016,84,.002)
    s.rim("Steel",p,I,.457,.023,.005,84)
    s.disk("Brass",p,I,.116,.102,42,.008)
    s.disk("Blackiron",p-.052*I,I,.079,.041,24,.003)
    s.pin(p-.071*I,-I,.044,cost=2)
    for k in range(6):
        a = k*tau/6
        r = J*sin(a)+K*cos(a)
        u = J*cos(a)-K*sin(a)
        s.plate("Bronze",[p+r*t+u*w for t,w in [
            (.088,.045),(.166,.022),(.347,.017),(.397,.041),(.42,.046),
            (.42,-.046),(.397,-.041),(.347,-.017),(.166,-.022),(.088,-.045)]],I*.035,.005)
        s.beam("Brass",p+r*.088-I*.016,p+r*.397-I*.017,.012,.015,.002)
        s.pin(p+r*.413-I*.038,-I,.012,cost=0)
    p = p-.112*I-.414*K
    s.disk("Brass",p,I,.025,.2,16)
    s.spindle("Walnut",p-.058*I,I,[(-.095,.023),(-.087,.043),(-.074,.044),
        (-.049,.035),(.026,.034),(.053,.041),(.062,.041),(.066,.032)],24)
    s.disk("Brass",p-.16*I,I,.031,.016,20)
    s.finish(crank,"Handwheel",weighted=True)
    # Both connecting rods share a common transform about the pin line.
    s = Carving()
    pitman = origin(root,"Pitman")
    for x in (-1.846,1.846):
        for z in (0,D["pitman"]):
            p = V((x,0,z))
            s.rim("Bronze",p,I,.056,.048,.026,22,.004)
            s.rim("Brass",p,I,.045,.058,.014,24)
        s.spindle("Steel",(x,0,0),K,[(.038,.024),(.117,.024),(.144,.017),
            (.68,.017),(.711,.024),(.771,.024)],16)
        for z in (.105,.708):
            s.disk("Blackiron",(x,0,z),K,.033,.037,6,.002)
            s.disk("Brass",(x,0,z-.026),K,.03,.011,14)
    s.finish(pitman,"Couplers",weighted=True)


def batten(root):
    rocker = origin(root,"Sword",0,HY,HZ)
    s = Carving()
    # Two suspended swords are mortised into the swinging shuttle race.
    s.disk("Steel",(0,0,0),I,.029,3.665,28)
    for side in (-1,1):
        x = side*1.618
        s.brass((x,0,0),I,.187,.079)
        s.box("Walnut",(x,-.64,0),(.086,1.347,.088),.007)
        s.box("Rosewood",(x,-L+.138,0),(.103,.359,.102),.006)
        s.box("Brass",(x,-L+.114,0),(.109,.052,.108),.003)
        s.pin((x,-L+.114,.055),K,.019,cost=2)
        s.box("Brass",(x,-.126,0),(.093,.042,.096),.003)
        s.pin((x,-.125,.05),K,.013)
        s.disk("Steel",(x+side*.129,-L,0),I,.028,.282,16)
        s.disk("Brass",(x+side*.271,-L,0),I,.036,.024,16)
        s.box("Blackiron",(x,-L,0),(.126,.123,.115),.005)
        # Shuttle boxes with spring leathers and a pair of hard stops.
        b = side*1.409
        s.box("Rosewood",(b,-L-.033,.059),(.485,.043,.179),.004)
        s.box("Walnut",(b,-L+.028,-.01),(.501,.115,.032),.004)
        s.box("Oak",(b,-L+.011,.125),(.474,.082,.021),.003)
        s.box("Brass",(b,-L+.046,.139),(.468,.011,.01),.002)
        s.box("Leather",(side*1.583,-L+.018,.059),(.028,.093,.093),.004)
        s.box("Brass",(side*1.217,-L+.091,-.011),(.026,.027,.04),.002)
        s.hose("Steel",[(side*1.252,-L+.064,-.012),(side*1.331,-L+.079,-.042),
            (side*1.531,-L+.091,-.041),(side*1.593,-L+.088,.035)],.007,8)
        for i in (-1,1):
            s.pin((b+.178*i,-L+.012,.14),K,.009)
    s.box("Walnut",(0,-L-.074,.037),(3.287,.091,.189),.007)
    s.box("Brass",(0,-L-.088,.132),(3.001,.017,.009),.002)
    s.box("Oak",(0,-L-.034,.045),(2.39,.023,.136),.003)
    s.box("Walnut",(0,-L+.289,0),(3.307,.058,.056),.006)
    s.box("Brass",(0,-L+.318,0),(3.288,.013,.052),.003)
    s.box("Brass",(0,-L+.259,0),(2.355,.011,.028),.003)
    s.box("Blackiron",(0,-L-.021,0),(2.356,.013,.033),.003)
    for side in (-1,1):
        s.box("Rosewood",(side*1.183,-L+.128,0),(.051,.32,.05),.004)
        s.pin((side*1.183,-L+.293,.028),K,.013)
    s.finish(rocker,"RaceAndBoxes",weighted=True)
    # One thin steel dent between neighbouring ends. No sheet impostor.
    s = Carving()
    s.box("Steel",(0,-L+.118,0),(.00265,.295,.0124))
    s.finish(rocker,"ReedDent",positions=[((i-ENDS/2)*DX,0,0) for i in range(ENDS+1)])


def boat(root):
    carrier = origin(root,"Shuttle")
    s = Carving()
    # Laminated boat with open well, paired guard rails and ivory tips.
    s.spindle("Rosewood",(0,-.013,0),I,[(-.173,.003),(-.149,.016),(-.123,.031),
        (-.088,.036),(.088,.036),(.123,.031),(.149,.016),(.173,.003)],24)
    # Flatten the sole while retaining the carved outline.
    for v in s.vertices:
        v.z = -.013+(v.z+.013)*.17
    for side in (-1,1):
        s.spindle("Walnut",(0,.002,0),side*I,[(.098,.019),(.117,.023),(.15,.016),(.167,.008),(.179,.004)],20)
        s.disk("Brass",(side*.153,.003,0),I,.016,.021,20)
        s.spindle("Rosewood",(0,-.005,0),side*I,[(.114,.014),(.14,.012),(.157,.009),(.171,.004)],16)
        s.disk("Ivory",(side*.174,.004,0),I,.007,.018,16,.001)
        s.box("Walnut",(0,0,side*.027),(.217,.031,.013),.004)
        s.box("Brass",(0,.014,side*.028),(.196,.002,.009))
        for j in (-1,1):
            s.pin((j*.075,.001,side*.034),side*K,.003,cost=0)
        s.box("Blackiron",(side*.093,0,0),(.009,.026,.055),.002)
        s.disk("Steel",(side*.101,0,0),I,.007,.041,12)
    s.rim("Brass",(0,.01,-.034),K,.006,.014,.003,16)
    s.rim("Brass",(0,.009,.034),K,.0057,.014,.0032,18)
    for x in (-.098,.098):
        s.disk("Brass",(x,.015,0),J,.005,.004,12)
    s.finish(carrier,"FlyingBoat",weighted=True)
    quill = origin(carrier,"Quill")
    s = Carving()
    s.disk("Oak",(0,0,0),I,.009,.199,18,.001)
    s.spindle("Indigo",(0,0,0),I,[(-.083,.009),(-.047,.016),(.035,.016),(.082,.009)],24)
    for k in range(36):
        x = -.078+k*.00435
        r = min(.0165,.009+(.082-abs(x))*.173)
        s.disk("BlueSilk" if k%5 else "Indigo",(x,0,0),I,r,.0022,14)
    # A continuous helical ridge catches the sheen on the wound pirn.
    helix=[]
    for j in range(289):
        x = -.078+.156*j/288
        r = min(.01668,.009+(.082-abs(x))*.173)
        angle = tau*24*j/288
        helix.append([V((x,0,0))+I*.00053*cos(k*pi*.5)+(J*cos(angle)+K*sin(angle))*(r+.00053*sin(k*pi*.5)) for k in range(4)])
    s.loft("BlueSilk",helix)
    s.finish(quill,"Pirn")


def ratchet(s, p, radius, count, side):
    n = I*side
    s.disk("Bronze",p,I,radius,.051,72)
    s.rim("Brass",p+n*.026,I,radius*.911,.014,.02,64,.002)
    s.rim("Blackiron",p+n*.031,I,radius*.753,.013,.013,64)
    for i in range(count):
        a = tau*i/count
        v = K*cos(a) + J*sin(a)
        u = J*cos(a) - K*sin(a)
        s.plate("Bronze",[p + v*radius*r + u*t*radius*tau/count for r,t in (
            (.989,-.651),(.989,.393),(1.074,.303),(1.061,-.058))],n*.04)
    for i in range(8):
        a = tau*i/8
        s.pin(p+radius*.59*(J*cos(a)+K*sin(a))+n*.026,n,.013)
    s.pin(p+n*.034,n,.041,cost=2)


def rollers(root):
    for name,y,z,r,colour in (
        ("Breast",Y-R/2,D["breast"],R/2,"Oak"),
        ("ClothBeam",D["roller"],FRONT-R,R,"Indigo"),
        ("Whip",Y-R/2,D["beam"],R/2,"Oak"),
        ("WarpBeam",-1.502,D["beam"]+R*.5,R,"Ivory"),
    ):
        roll = origin(root,name,0,y,z)
        s=Carving()
        s.disk("Walnut",(0,0,0),I,r*.84,3.374,52,.006)
        s.disk(colour,(0,0,0),I,r-.003,WIDTH-.005,64)
        s.disk("Steel",(0,0,0),I,.038,3.85,20)
        for side in (-1,1):
            s.brass((side*1.321,0,0),I,.245,.103)
            s.disk("Rosewood",(side*1.196,0,0),I,r*1.174,.061,48,.005)
            s.rim("Brass",(side*1.231,0,0),I,r*1.159,.023,.021,48,.003)
            s.pin((side*1.921,0,0),I*side,.032,cost=2)
            if name in ("ClothBeam","WarpBeam"):
                s.disk("Oak",(side*1.541,0,0),I,.147,.143,32,.004)
                s.rim("Brass",(side*1.54,0,0),I,.154,.084,.015,40,.003)
                for i in range(6):
                    a = tau*i/6
                    s.pin(I*side*1.615+.093*(J*cos(a)+K*sin(a)),side*I,.016)
        if name=="WarpBeam":
            ratchet(s,V((1.914,0,0)),.236,48,1)
        if name=="ClothBeam":
            ratchet(s,V((-1.914,0,0)),.239,96,-1)
        s.finish(roll,name+"Winding",weighted=True)
        if name=="WarpBeam":
            s = Carving()
            s.rim("Ivory",(0,0,0),I,r+.0009,.008,r*.11,18)
            s.finish(roll,"WarpTurns",positions=[((i-95.5)*DX,0,0) for i in range(192)])
    s=Carving()
    # A fixed quadrant of taut silk turns over the rotating back rest.
    path=[]
    for j in range(6):
        t=pi*j/10
        path.append([V((.00289*cos(k*pi/2),0,0))+(J*sin(t)-K*cos(t))*(R*.5+.00289*sin(k*pi/2)) for k in range(4)])
    s.loft("Ivory",path)
    arc=origin(root,"WhipCover",0,Y-R/2,D["beam"])
    s.finish(arc,"WhipTurns",positions=[((i-95.5)*DX,0,0) for i in range(192)])
    s=Carving()
    # Tension weights suspended from a wooden friction block at the rear.
    for side in (-1,1):
        x = side*1.538
        z = D["beam"]+R*.5
        s.hose("Cord",[(x,-1.398,z+.141),(x,-1.496,z+.16),(x,-1.995,z+.16)],.009,8)
        s.spindle("Blackiron",(x,-2.043,z+.16),J,[(-.108,.059),(-.099,.068),(.057,.068),
            (.074,.059),(.089,.018),(.105,.012)],16)
        s.disk("Brass",(x,-2.029,z+.16),J,.071,.024,16)
    s.box("Walnut",(-1.753,-1.823,.613),(.164,.134,.716),.007)
    s.box("Blackiron",(-1.856,-1.826,.457),(.106,.384,.164),.009)
    s.disk("Steel",(-1.927,-1.985,.468),I,.029,.149,16)
    s.pin((-2.002,-1.985,.468),-I,.028,cost=2)
    for z in (.387,.581):
        s.box("Bronze",(-1.912,-1.74,z),(.081,.134,.033),.005)
        s.box("Leather",(-1.92,-1.686,z),(.108,.015,.039),.002)
        s.pin((-1.955,-1.788,z),-I,.009,cost=0)
    s.finish(root,"BrakeAndTension",weighted=True)
    # A sliding pawl travels exactly one tooth, then lifts before returning.
    s=Carving()
    pawl=origin(root,"Pawl")
    s.plate("Blackiron",[(-1.914,y,z) for y,z in [
        (-1.763,.307),(-1.763,.798),(-1.781,.889),(-1.8,.902),(-1.8,.91),
        (-1.744,.91),(-1.723,.808),(-1.723,.307)]],I*.043,.002)
    s.box("Brass",(-1.914,-1.743,.761),(.048,.048,.062),.003)
    s.disk("Steel",(-1.94,-1.744,.46),I,.014,.079,14)
    s.finish(pawl,"TakeUpFinger",weighted=True)
    s=Carving()
    lever=origin(root,"PawlLever",-1.969,-1.985,.468)
    s.disk("Bronze",(0,0,0),I,.039,.039,16,.003)
    s.box("Bronze",(0,.104,0),(.035,.206,.042),.003)
    for sign in (-1,1):
        s.box("Brass",(0,.235,sign*.022),(.029,.112,.013),.002)
    s.finish(lever,"SlottedDrive",weighted=True)


def build_weaving(root):
    wheel(root)
    batten(root)
    boat(root)
    rollers(root)
