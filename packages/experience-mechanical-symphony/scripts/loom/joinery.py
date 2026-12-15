"""Timber and metal construction in the loom's Y-up coordinate system."""
import json
from math import cos, pi, sin, tau, sqrt
from pathlib import Path
import bpy
from mathutils import Matrix, Vector as V

from machining import Stock, assembly, ring, TO_BLENDER

HERE = Path(__file__).resolve().parent
PIECE = HERE.parents[1] / "src/pieces/loom"
D = json.loads((PIECE / "dimensions.json").read_text())
DESIGN = json.loads((PIECE / "design.json").read_text())
R = DESIGN["repeat"]/tau
ENDS, PICKS, WIDTH = DESIGN["ends"], DESIGN["picks"], DESIGN["width"]
DX, DY = WIDTH/ENDS, DESIGN["repeat"]/PICKS
Y = D["warp"]
HY, HZ, L = D["swordY"], D["swordZ"], D["sword"]
CRANK = D["throw"]
CY, CZ = HY - sqrt(L*L-CRANK*CRANK), HZ - D["pitman"]
FRONT = D["breast"] + R/2
DRAPE = D["breast"] - D["fell"] + R*pi/4
TAKEUP = DRAPE + Y - R/2 - D["roller"]
FOLD = .376
I, J, K = [V(p) for p in ((1,0,0),(0,1,0),(0,0,1))]


class Carving(Stock):
    """A closed mesh of jointed components, exported by finish and mechanism."""

    def spindle(self, mat, center, axis, profile, sides=32, bevel=0, closed=False):
        x, n = V(center), V(axis).normalized()
        self.loft(mat, [ring(x + n*t, n, r, sides) for t,r in profile], bevel, loop=closed)

    def disk(self, mat, center, axis, radius, height, sides=32, bevel=0):
        p, d = V(center), V(axis).normalized()*(height/2)
        self.cylinder(mat, p-d, p+d, radius, sides, bevel)

    def rim(self, mat, center, axis, radius, height, wall, sides=48, bevel=0):
        a, b, t = -height/2, height/2, radius-wall
        self.spindle(mat, center, axis, [(a,t),(a,radius),(b,radius),(b,t)], sides, bevel, closed=True)

    def pin(self, center, axis, radius=.025, metal="Brass", cost=1):
        p, n = V(center), V(axis).normalized()
        if cost:
            self.disk("Blackiron", p + .08*radius*n, n, 1.36*radius, radius*.24, 12)
        self.disk(metal, p + .48*radius*n, n, radius, radius*.75, 6, radius*.065 if cost>1 else 0)
        if cost>1:
            self.disk("Steel", p + .9*radius*n, n, radius*.545, radius*.43, 10)

    def brass(self, center, axis, distance, radius):
        h = distance/2
        self.spindle("Brass", center, axis, [
            (-h,.89*radius),(-h*.88,radius),(-h*.76,radius),(-h*.7,.83*radius),
            (h*.7,.83*radius),(h*.76,radius),(h*.88,radius),(h,.89*radius)], 24)

    def finial(self, p, scale=1, wood="Walnut"):
        p = V(p)
        self.spindle(wood, p, J, [(a*scale,b*scale) for a,b in [
            (0,.079),(.031,.079),(.045,.058),(.064,.053),(.071,.057),
            (.078,.057),(.091,.031),(.116,.04),(.13,.065),(.15,.07),
            (.18,.062),(.199,.023),(.207,.016)]], 16)
        self.disk("Brass", p+J*(.047*scale), J, .061*scale, .013*scale, 16)


def rotate_x(node, angle):
    node.rotation_euler.x = angle


def rotate_z(node, angle):
    node.rotation_euler.y = -angle


def locate(node, xyz):
    node.location = TO_BLENDER @ V(xyz)


def pose(node, point, axis, length=1):
    node.rotation_mode = "QUATERNION"
    node.rotation_quaternion = (TO_BLENDER @ V(axis)).to_track_quat("Z", "X")
    node.scale.z = length
    locate(node, point)


def link(node, a, b):
    a, b = V(a), V(b)
    pose(node, a, b - a, (b - a).length)


def position(i):
    return (i-(ENDS-1)*.5)*DX


def origin(parent, name, x=0, y=0, z=0):
    return assembly(parent, name, (x,y,z))


def perforated(carving, name, x, y, z, w, h, depth, radius, sides=8):
    """Through-bore in a plate normal to X. The outer loop follows its rectangle."""
    assert sides % 8 == 0
    outer, inner = [], []
    for i in range(sides):
        a = i*tau/sides
        u, v = cos(a), sin(a)
        k = .5/max(abs(u),abs(v))
        outer.append((y+h*k*u, z+w*k*v))
        inner.append((y+radius*u,z+radius*v))
    carving.loft(name, [[(x+t*depth,a,b) for a,b in edge] for t,edge in (
        (-.5,outer),(.5,outer),(.5,inner),(-.5,inner))], loop=True)
