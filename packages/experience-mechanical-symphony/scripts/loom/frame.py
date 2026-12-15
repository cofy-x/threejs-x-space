"""Through-tenons, keyed sills and the timber cradle of a raised Jacquard head."""
from math import pi
from joinery import Carving, D, FRONT, HY, HZ, CY, CZ, V, I, J, K, origin


def arch_knee(s, x, y, z, side, reach, height, thickness, across=False):
    # Carved shoulder between a heavy post and its horizontal rail.
    profile = [(0,0),(1,0),(1,-.13),(.965,-.178),(.86,-.17),(.808,-.205),
               (.782,-.275),(.687,-.247),(.57,-.287),(.463,-.372),(.376,-.464),
               (.287,-.601),(.236,-.736),(.258,-.806),(.158,-.828),
               (.142,-.867),(.167,-.937),(.134,-1),(0,-1)]
    u = side*(I if across else K)
    w = K if across else I
    p = V((x,y,z))
    s.plate("Rosewood",[p + u*a*reach + J*b*height for a,b in profile], w*thickness,.004)
    s.pin(p + w*(thickness/2) + u*.123 - J*.115, w, .019)


def apron(s, side, y, z):
    x = 1.764*side
    p = V((x,y,z))
    s.box("Blackiron",p,(.213,.157,.192),.009)
    s.box("Brass",p+side*.112*I,(.024,.121,.148),.007)
    s.disk("Blackiron",p+side*.129*I,I,.052,.043,20,.002)
    for a in (-1,1):
        for b in (-1,1):
            s.pin(p+side*.124*I+a*.043*J+b*.056*K,side*I,.009,cost=0)
    s.pin(p+side*.153*I,side*I,.033,cost=2)


def timber(root):
    s = Carving()
    h = D["floor"]
    rear, nose = -1.012, .933
    for side in (-1,1):
        x, n = side*1.764, side*I
        # Two sleds, four planted feet, iron shoes and guides for the roll spindles.
        s.box("Walnut",(x,h+.137,-.055),(.209,.206,3.204),.013)
        for z in (-1.41,1.302):
            s.box("Blackiron",(x,h+.036,z),(.259,.072,.377),.009)
            s.box("Rosewood",(x,h+.101,z),(.232,.061,.334),.007)
            s.box("Brass",(x,h+.176,z),(.221,.141,.056),.004)
            s.pin((x+.112*side,h+.177,z),n,.017)
        for end,z in ((1,nose),(-1,rear)):
            # Uprights extend through the two head rails. A dark shoulder
            # and lighter timber core keep their grain readable at the tenon.
            s.box("Walnut",(x,-.462,z),(.171,3.769,.19),.011)
            s.box("Oak",(x,1.473,z),(.117,.17,.116),.006)
            s.box("Rosewood",(x,-2.123,z),(.208,.129,.225),.006)
            s.finial((x,1.538,z),.91)
            for y in (-2.033,-.672,.842,1.227):
                s.box("Brass",(x,y,z),(.18,.023,.201),.003)
            for y in (-2.102,-.556,1.108,1.405):
                s.pin((x+.088*side,y,z),n,.024,cost=2)
                s.pin((x,y,z+end*.096),end*K,.021,cost=2)
            s.beam("Rosewood",(x,-2.214,z-end*.62),(x,-1.556,z),.097,.128,.007)
            s.box("Rosewood",(x,1.291,z),(.23,.116,.249),.009)
            s.box("Oak",(x,1.352,z),(.25,.021,.273),.004)
            arch_knee(s,x,1.296,z,-end,.524,.377,.115)
            arch_knee(s,x,1.296,z,-side,.571,.442,.116,True)
        # Cast end plates hold the front shafts, rocker and crank.
        for y,z in ((D["roller"],FRONT-.168),(-.434,1),(CY,CZ),(HY,HZ)):
            apron(s,side,y,z)
        s.box("Walnut",(x,-.528,-.123),(.159,.184,2.892),.009)
        s.box("Rosewood",(x,-.634,-.121),(.126,.049,2.861),.004)
        s.box("Walnut",(x,.979,.019),(.168,.128,2.472),.008)
        s.box("Walnut",(x,1.408,.008),(.169,.126,2.711),.007)
        s.box("Blackiron",(x,CY-.107,CZ),(.188,.192,.137),.008)
        s.box("Oak",(x,CY,CZ),(.176,.175,.266),.008)
        # Extending back beam and diagonal carriage braces.
        s.beam("Rosewood",(x,-.585,-1.529),(x,-1.211,rear),.118,.105,.007)
        s.box("Oak",(x,-.465,D["beam"]),(.198,.203,.16),.009)
        s.box("Blackiron",(x,-.417,D["beam"]),(.219,.071,.164),.005)
        s.pin((x+side*.111,-.417,D["beam"]),n,.024)
        for z in (-1.565,1.232):
            s.box("Brass",(x,-.503,z),(.171,.151,.032),.004)
            s.pin((x+side*.089,-.505,z),n,.01,cost=0)
        for z in (-.933,.815):
            for y in (-.522,.981,1.415):
                s.box("Oak",(x+.104*side,y,z),(.087,.076,.112),.005)
                s.box("Blackiron",(x+.127*side,y,z),(.027,.111,.054),.003)
        s.box("Walnut",(x,-1.507,-1.358),(.178,1.526,.17),.009)
        s.beam("Rosewood",(x,-.581,-1.419),(x,-1.305,-.971),.094,.1,.005)
        s.box("Walnut",(x,-1.508,-1.18),(.171,.135,.581),.006)
        s.pin((x+side*.086,-1.508,-1.358),n,.025)
    # Lower ties and upper crossbars. The clear central bay exposes the harness.
    for z in (rear,nose):
        s.box("Walnut",(0,1.416,z),(3.966,.138,.157),.009)
        s.box("Rosewood",(0,1.333,z),(3.72,.035,.127),.005)
        s.box("Oak",(0,1.361,z),(3.87,.011,.159),.002)
        for x in (-1.927,1.927):
            s.box("Brass",(x,1.416,z),(.032,.144,.169),.002)
        for x in (-1.384,1.384):
            s.pin((x,1.425,z+.079),K,.021)
    s.box("Walnut",(0,-2.164,-1.357),(3.672,.161,.12),.009)
    s.box("Oak",(0,-2.233,.2),(3.656,.103,.165),.007)
    s.box("Rosewood",(0,-.722,-1.358),(3.791,.121,.095),.007)
    for side in (-1,1):
        s.beam("Rosewood",(.774*side,-2.21,-1.357),(1.757*side,-1.218,-1.357),.085,.091,.006)
        s.pin((1.596*side,-.716,-1.405),-K,.016)
    s.finish(root,"PostsAndStretchers",weighted=True)


def crown(root):
    s = Carving()
    h = D["head"]
    # The paired rails sit outside the card route. Four blue-steel
    # guides carry the knife frame through a full shed.
    for sign in (-1,1):
        z = h+sign*.598
        s.box("Rosewood",(0,1.521,z),(3.827,.163,.106),.009)
        s.box("Brass",(0,1.435,z),(3.814,.011,.109),.002)
        for side in (-1,1):
            x = side*.388
            s.box("Blackiron",(x,1.969,z),(.076,.839,.072),.005)
            s.box("Brass",(x,1.683,z),(.084,.175,.08),.006)
            s.box("Blackiron",(x,1.612,z),(.111,.067,.121),.009)
            s.box("Brass",(x,2.329,z),(.094,.059,.104),.003)
            s.pin((x,1.678,z+sign*.041),sign*K,.019,cost=2)
            s.pin((x,1.517,z+sign*.056),sign*K,.021,cost=2)
            s.disk("Brass",(side*.317,2,z),J,.014,.641,16)
            s.finial((x,2.443,z),.43,wood="Brass")
        s.box("Walnut",(0,2.397,z),(.967,.101,.121),.009)
        s.box("Brass",(0,2.337,z),(.925,.021,.105),.003)
        s.box("Rosewood",(0,2.451,z),(.954,.028,.136),.003)
        s.box("Blackiron",(0,1.954,z),(.835,.069,.047),.006)
        for x in (-.426,.426):
            s.pin((x,2.397,z+sign*.063),sign*K,.021,cost=2)
        for x in (-1.532,1.532):
            s.box("Blackiron",(x,1.532,z),(.045,.164,.116),.006)
            s.pin((x,1.521,z+sign*.059),sign*K,.016)
    for side in (-1,1):
        x = side*.388
        s.box("Blackiron",(x,2.398,h),(.059,.063,1.285),.005)
        s.box("Walnut",(x,1.546,h),(.098,.12,1.257),.006)
        s.box("Brass",(x,1.621,h),(.096,.035,1.163),.004)
    # Proud maker's cartouche and the lighter central fillet.
    z = h+.671
    s.box("Brass",(0,2.396,z),(.481,.081,.023),.004)
    s.box("Blackiron",(0,2.397,z+.012),(.431,.066,.01),.002)
    for i in range(3):
        x = (i-1)*.077
        for slope in (-1,1):
            s.box("Brass",(x,2.397,z+.018),(.054,.005,.006),0,(0,0,slope*pi/4))
    for x in (-.225,.225):
        s.pin((x,2.396,z+.015),K,.009,cost=0)
    s.finish(root,"KnifeRails",weighted=True)


def build_frame(root):
    frame = origin(root,"Timber")
    timber(frame)
    crown(frame)
