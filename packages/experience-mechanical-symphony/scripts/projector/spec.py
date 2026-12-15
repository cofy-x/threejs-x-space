"""Millimeter dimensions and reusable details for the projection head."""

from functools import partial
import json
from math import atan2, cos, pi, sin, tau
from pathlib import Path
from types import SimpleNamespace

from mathutils import Vector
import turning
from turning import along, circle, rect, rotate

ROOT = Path(__file__).parents[2]
D = json.loads((ROOT / "src/pieces/projector/dimensions.json").read_text(),
               object_hook=lambda obj: SimpleNamespace(**obj))
M = D.scale
Mesh = partial(turning.Mesh, scale=M)
attach = partial(turning.attach, scale=M)
PITCH = D.pitch * D.teeth / tau
R = D.loopRadius
I = Vector((D.gateX-PITCH, D.intermittentY))
F = Vector((D.gateX+2*R+PITCH, D.feedY))
W = Vector((I.x-D.wheelbase,I.y))
T = Vector((I.x-D.diverterX, I.y-PITCH-D.diverterRadius))
H = Vector((T.x-D.diverterRadius+2*R+PITCH,D.exitY))


def arc(x,y,r,a,b,n):
    return [(x+r*cos(a+(b-a)*i/n), y+r*sin(a+(b-a)*i/n)) for i in range(n+1)]


def kidney(inner, outer, opening, rounding, lean=0, n=12):
    """Arc-ended lightening window, optionally swept across the radius."""
    half = opening/2
    raw = arc(0,0,outer,-half+lean/2,half+lean/2,n)
    raw += arc(0,0,inner,half-lean/2,-half-lean/2,max(4,n//2))
    return rounded(raw, rounding, [0,n,n+1,len(raw)-1])


def rounded(points, radius, corners=None, n=5):
    out = []
    vertices = [Vector(p) for p in points]
    for k, p in enumerate(vertices):
        if corners is not None and k not in corners:
            out.append(tuple(p))
            continue
        u = vertices[k-1]-p
        v = vertices[(k+1)%len(points)]-p
        r = min(radius,u.length*.45,v.length*.45)
        a, b = p+u.normalized()*r,p+v.normalized()*r
        for i in range(n+1):
            f = i/n
            out.append(tuple((1-f)**2*a+2*f*(1-f)*p+f*f*b))
    return out


def screw(mesh, p, r=3.4, axis="z", finish="Bright", direction=None):
    """Dome head with a recessed straight slot and a flat seating washer."""
    pos = Vector(p)
    basis = along(axis)
    front = basis.col[2]
    if direction is None:
        direction = (sum(p)*.437) % pi
    mesh.tube("Iron",pos+front*(r*.065),r*1.16,r*.14,basis,n=12)
    mesh.turn(finish,pos,[(0,r*.116),(r,r*.116),(r,r*.45),(r*.87,r*.65),(r*.74,r*.69),(0,r*.69)],basis,n=16)
    slit = [(r*x,r*y) for x,y in ((-.79,-.102),(.79,-.102),(.79,.102),(-.79,.102))]
    mesh.plate("Ink",pos+front*(r*.696),rotate(slit,direction),r*.022,basis)


def knurl(mesh, mat, p, r, depth, axis="z", teeth=72, relief=.54, bore=None):
    outline = []
    for i in range(teeth):
        a = i*tau/teeth
        b = a+pi/teeth
        outline.extend([(r*cos(a),r*sin(a)),((r-relief)*cos(b),(r-relief)*sin(b))])
    inner = bore if bore is not None else r-relief-1.15
    mesh.plate(mat,p,outline,depth,axis,holes=[circle(0,0,inner,max(28,teeth//2))])


def tab(mesh,mat,p,q,width,depth,axis="z",bevel=.7):
    """A constant-width link connecting two pins in one plane."""
    a,b = Vector(p), Vector(q)
    mid = (a+b)/2
    delta = b-a
    shape = rect(delta.length+width,width,width*.49,5)
    mesh.plate(mat,mid,rotate(shape,atan2(delta.y,delta.x)),depth,axis,bevel=bevel)


def plate_holes(inner,outer,count,open_fraction=.68,rounding=3,lean=.064,steps=6):
    shape = kidney(inner,outer,tau*open_fraction/count,rounding,lean,steps)
    return [rotate(shape,i*tau/count) for i in range(count)]
