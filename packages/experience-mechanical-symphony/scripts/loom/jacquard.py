"""A single-lift head. One needle, hook, neck cord and weighted eye for each end."""
from math import cos, pi, sin, tau
import bpy
from joinery import Carving, D, CY, CZ, Y, V, I, J, K, origin, perforated

H = D["head"]
BX, BY = D["drumX"], D["drumY"]
CH = 1.105
AX = 1.446


def lift_profile(phase):
    def ramp(a,b):
        u=min(1,max(0,(phase-a)/(b-a)))
        return u*u*(3-2*u)
    return D["stroke"]*ramp(.107,.231)*(1-ramp(.504,.674))


def cam_drive(root):
    drive = origin(root,"Tappet",0,CH,CZ)
    s = Carving()
    s.disk("Steel",(1.717,0,0),I,.031,.617,20)
    # Radial, direct-acting cam with the same rise and dwell as the browser.
    shape = []
    for i in range(168):
        a = i*tau/168
        r = .146 + lift_profile((.75-i/168)%1)
        shape.append(V((AX,r*cos(a),r*sin(a))))
    s.plate("Blackiron",shape,I*.043,.002)
    s.disk("Brass",(AX,0,0),I,.104,.059,32,.003)
    s.pin((AX+.033,0,0),I,.04,cost=2)
    s.pin((AX-.033,0,0),-I,.04,cost=2)
    for i in range(6):
        a = tau*i/6
        s.pin((AX+.032,.078*cos(a),.078*sin(a)),I,.013)
    # Matched crowns keep the lift cam and handwheel in phase.
    for parent in (drive,bpy.data.objects["Crank"]):
        u = Carving()
        p=V((2.002,0,0))
        u.brass(p,I,.095,.172)
        u.disk("Blackiron",p,I,.156,.074,40)
        u.rim("Brass",p+I*.048,I,.131,.012,.021,32)
        u.disk("Steel",p,I,.096,.117,32,.004)
        u.pin(p+I*.06,I,.054,cost=2)
        for i in range(6):
            a=tau*i/6
            u.pin(p+I*.063+.079*(J*cos(a)+K*sin(a)),I,.011)
        u.finish(parent,"TappetPulley" if parent==drive else "DrivePulley",weighted=True)
    s.finish(drive,"ProfiledCam",weighted=True)
    s=Carving()
    for side in (-1,1):
        s.box("Leather",(2.002,(CH+CY)/2,CZ+.158*side),(.059,CH-CY,.009))
        y = CH if side>0 else CY
        rows = []
        for i in range(25):
            a = pi*i/24
            n = side*(J*sin(a)+K*cos(a))
            rows.append([V((2.002,y,CZ))+I*w+n*r for r,w in (
                (.1535,-.0295),(.1625,-.0295),(.1625,.0295),(.1535,.0295))])
        s.loft("Leather",rows)
    s.box("Oak",(1.756,1.089,CZ),(.182,.226,.191),.008)
    s.box("Blackiron",(1.756,1.166,CZ),(.195,.079,.217),.004)
    s.brass((1.859,CH,CZ),I,.118,.071)
    for z in (-.065,.065):
        s.pin((1.854,1.168,CZ+z),I,.013)
    s.box("Blackiron",(AX,1.12,H-.592),(.063,.76,.057),.004)
    s.box("Blackiron",(AX,1.806,(H-.592+CZ)/2),(.076,.061,.614),.005)
    s.box("Blackiron",(AX,1.621,H-.592),(.084,.372,.077),.005)
    s.rim("Brass",(AX,1.806,CZ),J,.042,.135,.02,16,.002)
    s.finish(root,"LeatherDrive",weighted=True)


def knives(root):
    griffe = origin(root,"Griffe")
    s = Carving()
    # Thin knife bars rest on the same axis as the crooks of the hooks.
    for i in range(8):
        x=(i-3.5)*D["hookPitch"]-.018
        s.box("Steel",(x,2.0655,H),(.014,.041,1.08),.001)
        s.box("Brass",(x,2.04,H),(.017,.009,1.076),.001)
    for sign in (-1,1):
        z = H+sign*.533
        s.box("Blackiron",(0,2.071,z),(.69,.089,.043),.007)
        for side in (-1,1):
            x=side*.279
            s.box("Brass",(x,2.071,z),(.047,.09,.059),.004)
            s.pin((x,2.072,z+sign*.034),sign*K,.013)
        for side in (-1,1):
            x=side*.317
            s.brass((x,2.074,z+sign*.063),J,.116,.034)
            s.box("Blackiron",(x,2.084,z+sign*.029),(.054,.041,.079),.004)
    s.box("Rosewood",(.846,2.062,H+.53),(1.29,.077,.052),.006)
    s.box("Blackiron",(AX,2.062,(CZ+H+.53)/2),(.054,.061,H+.594-CZ),.005)
    for x in (.326,.741,1.372):
        s.box("Brass",(x,2.062,H+.53),(.043,.081,.058),.003)
        s.pin((x,2.062,H+.563),K,.012)
    s.disk("Steel",(AX,1.657,CZ),J,.019,.813,16)
    s.disk("Brass",(AX,1.976,CZ),J,.036,.163,16,.004)
    s.disk("Brass",(AX,1.283,CZ),J,.047,.061,16,.003)
    s.finish(griffe,"KnivesAndFollower",weighted=True)


def card_box(root):
    carriage = origin(root,"Carriage",BX,BY,H)
    drum = origin(carriage,"Cylinder")
    s = Carving()
    s.box("Rosewood",(0,0,0),(.164,.164,1.096),.005)
    plate=Carving()
    perforated(plate,"Oak",0,0,0,D["filePitch"],D["needlePitch"],.033,.0053)
    angle=[]
    holes=[]
    for face in range(4):
        a=face*pi/2
        for j in range(8):
            y=(j-3.5)*D["needlePitch"]
            for i in range(24):
                holes.append((.0973*cos(a)+y*sin(a),y*cos(a)-.0973*sin(a),(i-11.5)*D["filePitch"]))
                angle.append(a)
    plate.finish(drum,"ReaderBore",angles=angle,positions=holes)
    for side in (-1,1):
        for j in (-1,1):
            s.box("Oak",(.106*side,.106*j,0),(.014,.014,.989),.001)
            s.box("Rosewood",(.088*side,.088*j,0),(.028,.028,.963),.001)
        s.box("Oak",(0,0,side*.499),(.226,.226,.038),.003)
    s.disk("Steel",(0,0,0),K,.024,1.376,20)
    # End journals, square indexing stars and registration bosses.
    for side in (-1,1):
        s.box("Blackiron",(0,0,side*.533),(.234,.234,.028),.005)
        s.disk("Brass",(0,0,side*.556),K,.092,.027,28,.004)
        s.box("Brass",(0,0,side*.648),(.134,.134,.038),.006)
        s.pin((0,0,side*.684),side*K,.031,cost=2)
        for k in range(4):
            a=tau*k/4
            u = I*cos(a)+J*sin(a)
            s.pin(u*.078+K*.551*side,K*side,.011,cost=0)
            s.disk("Steel",u*.116+K*.493*side,u,.009,.023,10)
    s.finish(drum,"SquareReader",weighted=True)
    s = Carving()
    for side in (-1,1):
        z=side*.603
        s.box("Bronze",(-.062,-.124,z),(.223,.057,.078),.007)
        s.plate("Blackiron",[(x,y,z) for x,y in (
            (-.144,-.103),(-.043,.025),(.027,.046),(.053,-.008),(.032,-.124))],K*.036,.005)
        s.brass((0,0,z),K,.045,.053)
        s.box("Steel",(-.249,-.137,z),(.336,.019,.036),.004)
        s.pin((-.056,-.124,z+side*.04),K*side,.017)
        s.pin((-.131,-.124,z+side*.04),K*side,.017)
    s.finish(carriage,"SlidingCradle",weighted=True)
    s = Carving()
    for side in (-1,1):
        z=H+side*.601
        s.box("Blackiron",(-.69,1.611,z),(.642,.02,.087),.004)
        s.box("Brass",(-.771,1.63,z),(.039,.053,.069),.003)
        s.box("Brass",(-.945,1.63,z),(.039,.053,.069),.003)
    s.finish(root,"CarriageWays",weighted=True)


def selector(root, ties):
    group = origin(root,"Selector")
    s = Carving()
    # Each opening is cut through a full-thickness needle board.
    for t in ties:
        perforated(s,"Oak",-.316,t["needleY"],t["hookZ"],D["filePitch"],D["needlePitch"],.035,.0055)
    for side in (-1,1):
        for x in (-.316,.314):
            s.box("Brass",(x,BY+side*.114,H),(.041,.03,1.021),.003)
            s.box("Bronze",(x,BY,H+side*.495),(.047,.237,.033),.002)
            s.box("Rosewood",(x,1.596,H+side*.495),(.069,.153,.061),.006)
            s.pin((x-.026,BY+side*.072,H+side*.495),-I,.011)
    s.box("Rosewood",(.31,BY,H),(.057,.209,.965),.006)
    # Guide plate and comber. Their two grids fan out into a broad sheet.
    s.box("Rosewood",(0,1.497,H),(.539,.035,1.048),.004)
    s.box("Walnut",(0,.729,H),(2.431,.049,.147),.005)
    s.box("Brass",(0,.754,H),(2.415,.008,.152),.002)
    for side in (-1,1):
        x=side*1.196
        for sign in (-1,1):
            s.cylinder("Blackiron",(x,.702,H+sign*.071),(x,1.509,H+sign*.58),.013,12)
            s.pin((x,.728,H+sign*.079),sign*K,.019)
    s.finish(group,"NeedleBoard",weighted=True)

    # The spring box is represented by eight linked combs of compression springs.
    s=Carving()
    for i in range(8):
        y=(i-3.5)*D["needlePitch"]
        s.disk("Brass",(.347,y,0),I,.008,.062,8)
    s.finish(group,"SpringBank",positions=[(0,BY,t["hookZ"]) for t in ties[::8]])
    s=Carving()
    s.disk("Cord",(0,.591,0),J,.00142,.277,5)
    s.finish(group,"Harness",positions=[(t["x"],0,t["z"]) for t in ties])
    s=Carving()
    s.hose("Steel",[(0,1.348,0),(0,2.09,0),(-.031,2.09,0),(-.033,2.068,0)],.004,6)
    s.disk("Steel",(0,1.381,0),J,.009,.033,6)
    s.finish(root,"Hook",positions=[(t["hookX"],0,t["hookZ"]) for t in ties])
    # Shifted needle stems use a clearance bend around the vertical hook.
    s=Carving()
    s.cylinder("Bronze",(-.3914,0,0),(-.284,0,0),.0024,6)
    s.cylinder("Bronze",(-.285,0,0),(-.274,0,.007),.0024,5)
    s.cylinder("Bronze",(-.274,0,.007),(.342,0,.007),.0024,6)
    s.finish(root,"Needle",positions=[(0,t["needleY"],t["hookZ"]) for t in ties])
    s=Carving()
    s.rim("Bronze",(0,0,0),J,.0094,.0046,.00463,8)
    s.finish(root,"NeedleEye",positions=[(t["hookX"],t["needleY"],t["hookZ"]) for t in ties])
    s=Carving()
    s.disk("Cord",(0,.5,0),J,.00247,1,6)
    s.finish(root,"Neck",positions=[(t["x"],0,t["z"]) for t in ties])
    # Each eye is open at the crossing and supported by a weighted lingo.
    s=Carving()
    s.disk("Ivory",(0,.417,0),J,.00174,.809,5)
    s.disk("Ivory",(0,-.245,0),J,.00174,.454,5)
    for side in (-1,1):
        s.loft("Ivory", [[(x*side+.00114*cos(tau*k/4),y,.00114*sin(tau*k/4)) for k in range(4)]
            for y,x in ((-.022,0),(-.009,.0043),(.009,.0043),(.022,0))])
    pos = [(t["x"],Y,t["z"]) for t in ties]
    s.finish(root,"Heddle",positions=pos)
    s=Carving()
    s.spindle("Bronze",(0,0,0),J,[(-.666,.003),(-.656,.0052),(-.496,.0052),(-.462,.002)],6)
    s.finish(root,"Lingo",positions=pos)


def feed_rack(root):
    s = Carving()
    # Two overhead rails protect the laced stack and wooden turn guides.
    for sign in (-1,1):
        z = H+sign*.572
        s.box("Walnut",(-1.944,.278,z),(.693,.236,.068),.009)
        s.box("Rosewood",(-1.793,.143,z),(.826,.074,.083),.005)
        s.box("Rosewood",(-1.966,.954,z),(.061,1.643,.061),.005)
        s.box("Brass",(-1.966,1.523,z),(.067,.112,.067),.004)
        s.box("Blackiron",(-1.79,1.508,z),(.396,.062,.056),.005)
        s.pin((-1.966,.277,z+sign*.035),sign*K,.024,cost=2)
        s.pin((-1.966,.796,z+sign*.033),sign*K,.013)
        s.pin((-1.966,1.543,z+sign*.037),sign*K,.018)
        for x in (-1.742,-2.184):
            s.pin((x,.274,z+sign*.038),sign*K,.021)
    s.box("Walnut",(-1.944,.259,H),(.624,.076,1.177),.009)
    for x in (-1.783,-2.103):
        for j in range(12):
            s.box("CardEdge" if j%3 else "Card",(x,.304+j*.006,H),(.29,.0056,1.055))
    s.box("Rosewood",(-2.251,.283,H),(.054,.167,1.192),.005)
    s.box("Brass",(-2.276,.338,H),(.009,.024,1.132),.002)
    # Transition idlers below both folded card runs.
    for x,y,r in ((-1.933,1.646,.2),(-1.472,1.407,.206)):
        s.disk("Oak",(x,y,H),K,r*.53,1.168,28)
        s.disk("Steel",(x,y,H),K,.032,1.247,20)
        for sign in (-1,1):
            z=H+sign*.495
            s.disk("Rosewood",(x,y,z),K,r,.049,32,.002)
            s.disk("Brass",(x,y,z+sign*.042),K,r*.793,.021,32)
            s.pin((x,y,H+sign*.624),sign*K,.025,cost=2)
    s.finish(root,"CardRack",weighted=True)


def build_head(root,ties):
    knives(root)
    cam_drive(root)
    card_box(root)
    selector(root,ties)
    feed_rack(root)
