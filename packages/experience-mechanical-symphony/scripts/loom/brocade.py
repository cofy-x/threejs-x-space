"""Point paper for three original designs. Each byte records a dye and a real lift."""

import argparse
import json
from math import cos, sin, pi, tau
from pathlib import Path
import re

import numpy as np
from PIL import Image, ImageDraw

HERE = Path(__file__).resolve().parent
DESIGN = json.loads((HERE.parents[1] / "src/pieces/loom/design.json").read_text())
W, H = DESIGN["ends"], DESIGN["picks"]
S = 10
INK, HAZE, COPPER, GOLD, SUN, PEARL, BRONZE, WOOD = range(8)
DARK, RUBY, RED, BLUSH, JADE, SAGE, MINT, EDGE = range(8, 16)


def points(path):
    """Absolute line, quadratic and cubic commands in end and pick units."""
    tokens = iter(re.findall(r"[LCQ]|[-+]?(?:\d*\.\d+|\d+)", path))
    at = complex(float(next(tokens)), float(next(tokens)))
    yield at
    for token in tokens:
        count = {"L": 1, "Q": 2, "C": 3}[token]
        p = [at] + [complex(float(next(tokens)), float(next(tokens))) for _ in range(count)]
        for j in range(1, (2 if count == 1 else 29)):
            t = 1 if count == 1 else j / 28
            curve = p[:]
            while len(curve) > 1:
                curve = [a*(1-t) + b*t for a,b in zip(curve,curve[1:])]
            yield curve[0]
        at = p[-1]


class Paper:
    def __init__(self):
        self.image = Image.new("L", (W*S,H*S), INK)
        self.pen = ImageDraw.Draw(self.image)
        self.pose()

    def pose(self, x=0, y=0, a=0, scale=1):
        self.origin = complex(x,y)
        self.axis = complex(cos(a),sin(a))*scale

    def transform(self, p):
        q = self.origin + p*self.axis
        return (round(q.real*S), round(q.imag*S))

    def shape(self, colour, path, stroke=0):
        data = [self.transform(p) for p in points(path)]
        if stroke:
            self.pen.line(data, colour, width=max(1,round(stroke*S*abs(self.axis))), joint="curve")
        else:
            self.pen.polygon(data, colour)

    def dot(self, colour, x, y, r):
        x,y = self.transform(complex(x,y))
        s = round(r*S*abs(self.axis))
        self.pen.ellipse((x-s,y-s,x+s,y+s), colour)


def borders(p):
    # Narrow tablet-woven selvages and a band of nested lozenges.
    for side in (0,1):
        p.pose(0 if side == 0 else W, 0 if side == 0 else H, side*pi)
        for x, color in ((.5,COPPER),(2.5,GOLD),(8.5,EDGE),(9.5,HAZE)):
            p.shape(color, f"{x} 0 L{x} 96", .95)
        for y in range(0,H,8):
            p.shape(BRONZE, f"5.5 {y} L8 {y+3.5} L5.5 {y+7} L3 {y+3.5}")
            p.dot(INK, 5.5, y+3.5, 1.21)
            p.dot(PEARL,5.5,y+3.5,.638)
        p.shape(BRONZE,"9 0 L183 0",1.86)
        for x in range(12,W-9,6):
            p.shape(EDGE,f"{x} 1 L{x+2} 3 L{x+5} 1",.86)
    p.pose()


def cloud(p, x, y, scale=1):
    p.pose(x,y,0,scale)
    p.shape(HAZE,"0 0 L10 0 C4 -8 18 -10 17 -5 C18 -14 33 -12 31 -5 C38 -8 40 -1 33 -1 L20 -1 Q15 -1 19 1 L32 1",1.15)
    p.shape(HAZE,"21 -4 C24 -10 33 -5 26 -4 L13 -4 Q8 -4 13 -2",.89)
    p.shape(HAZE,"9 3 L27 3",1.1)
    p.pose()


def wing(p):
    # Two overlapping wings. Thin gaps between the primaries carry the weft.
    p.shape(COPPER,"69 46 C69 34 55 27 49 8 C72 9 82 25 86 38 L82 46")
    for k in range(8):
        a = 50 + 4*k
        b = 8 + .272*k + .379*k*k
        p.shape(SUN if k%2 else BRONZE,f"77 39 Q{a+6} {b+10} {a} {b} Q{a+8} {b+1} 77 39")
    p.shape(INK,"24 7 C50 8 71 23 82 41 C64 57 33 45 24 7")
    # Long raised quills curve from the shoulder toward the wing tips.
    for k in range(10):
        px,py = 23 + .95*k + .257*k*k, 7 + 4.26*k
        qx,qy = 54 + 1.8*k, 11 + k*3.71
        c = [SUN,GOLD,SUN,GOLD,SUN,GOLD,GOLD,BRONZE,EDGE,SUN][k]
        p.shape(c,f"77 44 C{65+k} {17+3.11*k} {qx-4} {qy-2} {px} {py} Q{px+8} {py+8} {qx-4} {qy+4} Q{qx+8} {qy+7} 77 44")
        p.shape(BRONZE,f"70 40 Q{qx-5} {qy+2} {px} {py}",.78)
    p.shape(GOLD,"47 12 C62 14 73 24 83 40 L67 44 Q62 24 47 12")
    p.shape(PEARL,"28 7 Q61 9 78 32",1.25)
    for k in range(5):
        x, y = 59 + k*.8, 21 + k*4.28
        p.shape(BRONZE,f"{x} {y} Q{x+10} {y+2} 74 40 C67 34 {x} {y+5} {x} {y}")
    p.shape(INK,"46 46 Q62 46 71 41",1.28)
    p.shape(INK,"63 33 Q68 32 76 39",.98)


def bird(p):
    # Tail feathers diverge from a narrow rump.
    for tip, control, end, ink in (
        ((20,73),(42,69),(58,54),BRONZE),
        ((23,80),(42,75),(59,55),SUN),
        ((29,85),(48,77),(62,56),GOLD),
        ((41,85),(55,78),(66,58),COPPER),
    ):
        x,y = tip
        a,b = control
        c,d = end
        p.shape(ink,f"{c+3} {d+3} Q{a} {b+8} {x} {y} Q{a} {b-3} {c} {d}")
        p.shape(INK,f"{x} {y} Q{a} {b+1} {c} {d}",.82)
    wing(p)
    # Nape, back, underbelly and dark gorget.
    p.shape(GOLD,"46 67 C57 55 66 45 76 38 Q82 34 85 31 C90 23 102 24 106 33 L104 39 Q100 42 95 48 C86 62 72 65 59 65 L46 70")
    p.shape(PEARL,"52 67 Q86 65 98 45 C92 50 87 42 82 46 Q82 56 52 67")
    p.shape(BRONZE,"54 64 Q71 42 84 39 Q76 54 54 64")
    p.shape(SUN,"66 57 C73 46 83 41 88 42 C80 48 78 56 66 57")
    p.shape(WOOD,"81 42 C87 40 91 37 99 37 L103 39 Q95 51 88 51 L87 48 L84 48 L85 45")
    p.shape(DARK,"83 42 L101 38 Q95 48 89 50")
    p.shape(RUBY,"86 44 L100 39 Q96 46 89 49")
    p.shape(RED,"87 45 L100 39 L93 45 L93 43 L89 47")
    p.shape(SUN,"98 37 L103 38 C97 47 87 53 88 54 L95 45")
    p.shape(PEARL,"86 31 C91 25 102 27 104 33 Q94 28 86 34")
    p.shape(COPPER,"82 38 Q89 33 100 35 L96 37 Q89 40 82 38")
    p.dot(PEARL,97.4,33.7,3.15)
    p.dot(INK,97.9,33.8,2.14)
    p.dot(PEARL,98.7,33.1,.649)
    p.shape(SUN,"103 33.5 Q115 31 131 30.7 Q112 34.7 101.5 37.1")
    p.shape(PEARL,"102 34 Q120 30 131 30.7",.84)
    for i in range(5):
        p.shape(GOLD if i%2 else PEARL,f"{71+i*3} {44-i*1.4} Q{71+i*3} {46-i*1.4} {74+i*3} {44-i*1.4}",.96)
    p.shape(INK,"60 47 Q72 44 77 35",1.12)
    p.shape(BRONZE,"70 62 Q67 66 70 68 L73 67",1.2)
    p.shape(BRONZE,"74 61 Q72 64 76 66 L78 65",1.15)


def leaf(p, x, y, angle, size):
    p.pose(x,y,angle,size)
    p.shape(JADE,"0 0 Q9 -10 23 -2 Q15 6 0 0")
    p.shape(SAGE,"0 0 Q9 -10 23 -2 Q16 -4 0 0")
    p.shape(MINT,"0 0 Q9 -3 22 -2",.77)
    p.shape(INK,"9 -1 Q16 1 18 0",.89)
    p.pose()


def flower(p):
    p.shape(BRONZE,"178 87 C166 73 137 73 145 36",2.09)
    p.shape(SAGE,"152 73 Q140 63 116 74 Q106 79 103 71",1.32)
    p.shape(COPPER,"147 58 Q159 53 163 43 C168 33 177 32 180 34",.98)
    p.shape(BRONZE,"161 76 Q133 70 125 86",.83)
    p.shape(JADE,"148 58 Q164 55 172 62",1.49)
    for parms in [
        (174,82,-1.76,.742),(158,74,.21,.96),(143,63,-2.34,.97),(144,59,3.36,1.108),
        (176,33,-1.26,.87),(137,68,-2.62,.84),(149,59,-.48,.75),(166,59,-.66,.66),
        (127,71,2.746,.84),(121,73,-2.42,.684),(157,54,-.94,.67),(145,76,2.29,.63),
    ]:
        leaf(p,*parms)
    # Cupped vermilion camellia, layered from its shaded outer petals inward.
    for tier,(n,r,base,shade) in enumerate(((9,20.5,RUBY,DARK),(8,15.2,RED,RUBY),(6,10.1,BLUSH,RED))):
        for j in range(n):
            a = tau*j/n + tier*.43 + .11
            d = r*(.92+.17*sin(j*7.327+tier))
            p.pose(146.5,32.5,a,d/20)
            p.shape(INK,"0 0 C-3 -7 -13 -16 -5 -21 Q1 -20 4 -22 Q13 -21 7 -9 L0 0")
            p.shape(base,"0 0 C-3 -6 -11 -14 -5 -20 Q-.4 -18 4 -21 Q12 -19 6 -10 L0 0")
            p.shape(shade,"0 0 Q4 -10 1 -17 C8 -12 5 -5 0 0")
            p.shape(BLUSH if tier < 2 else SUN,"-5 -19 Q1 -17 5 -20",.93)
    p.pose()
    p.dot(DARK,146,32.5,5.4)
    for k in range(13):
        a,r = k*2.39996,1.14+k*.288
        p.dot(SUN if k%3 else GOLD,146+r*cos(a),32+r*sin(a),1.12)
    for x,y,r in ((168,44,4),(174,63,5),(105,70,3),(129,83,3.6)):
        p.dot(RUBY,x,y,r)
        p.dot(RED,x-.32*r,y-.21*r,r*.74)
        p.dot(BLUSH,x-.42*r,y-.35*r,r*.27)
        p.dot(GOLD,x,y+r*.85,.81)


def hummingbird():
    p = Paper()
    for x,y,k in ((12,51,.758),(82,21,.874),(72,81,1.104),(120,89,.87)):
        cloud(p,x,y,k)
    for i in range(3):
        r = 37.1 + 1.8*i
        angles = [i*.024, 1.58-i*.085, -1.85+i*.071]
        for a in angles:
            p.pen.arc(((75-r)*S,(48-r)*S,(75+r)*S,(48+r)*S), a*180/pi, a*180/pi+46, HAZE, 7)
    for i in range(41):
        x,y = 15 + (i*83)%161, 8+(i*57)%81
        p.dot(EDGE if i%4 else SUN,x+.5,y+.5,.439 if i%3 else .65)
    bird(p)
    flower(p)
    borders(p)
    return p


def damask():
    p = Paper()
    for col in range(8):
        for row in range(4):
            x,y=col*24+12,row*24+12
            for j in range(8):
                p.pose(x,y,j*pi/4)
                ink = RED if (col+row)%2 else GOLD
                p.shape(ink if j%2 else EDGE,"0 -1 Q-5 -4 0 -10 Q5 -4 0 -1")
                p.shape(SUN if j%2 else INK,"0 -1 Q-2 -5 0 -7 Q2 -5 0 -1")
            p.pose()
            p.dot(SUN,x,y,1.9)
            p.shape(BRONZE,f"{x-12} {y} L{x} {y-12} L{x+12} {y} L{x} {y+12} L{x-12} {y}",1.2)
    borders(p)
    return p


def twill():
    p = Paper()
    for x in range(W):
        peak = abs(x%24 - 12)
        for y in range(H):
            value = (peak+y)%12
            color = (INK,HAZE,INK,BRONZE,GOLD,PEARL,GOLD,BRONZE,INK,HAZE,INK,INK)[value]
            if ((peak+y)//12)%2 == 0 and value in (4,6):
                color = RED
            p.pen.rectangle((x*S,y*S,(x+1)*S,(y+1)*S),color)
    borders(p)
    return p


def punch(p, root, name):
    data = np.asarray(p.image).reshape(H,S,W,S)
    # Read each drawn cell as a single colour. Give fine gilded strokes a
    # small advantage over the dark ground during coverage sampling.
    samples = np.stack([(data==n).mean(axis=(1,3)) for n in range(16)],axis=2)
    samples[:,:,0] *= .62
    ink = samples.argmax(axis=2).astype("uint8")
    yy,xx = np.mgrid[:H,:W]
    raised = ink != INK
    # A satin tie in the broader floats keeps long fields from separating.
    same = np.ones_like(raised)
    for axis in (0,1):
        for step in (-1,1):
            same &= raised == np.roll(raised,step,axis)
    raised ^= same & ((xx+4*yy)%11==0)
    plate = ink + raised.astype("uint8")*128
    colours = np.array([list(bytes.fromhex(s[1:])) for s in DESIGN["palettes"]["Indigo"]],dtype="uint8")
    Image.fromarray(colours[np.where(raised,ink,INK)]).resize((W*6,H*6),Image.Resampling.NEAREST).save(root/(name+".png"))
    return plate.tobytes()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", required=True, type=Path)
    output = parser.parse_args().out
    output.mkdir(exist_ok=True, parents=True)
    plates = [punch(f(),output,f.__name__) for f in (hummingbird,damask,twill)]
    (output/"point-paper.bin").write_bytes(b"".join(plates))
