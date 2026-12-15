"""Jeweller's operations for the automaton. Model units are 50 mm."""

from math import sin, cos, pi, tau, sqrt
from pathlib import Path
import json
import sys

import bpy
from mathutils import Matrix, Quaternion, Vector

# Share only the milling operations and cycloidal cutter from the watch.
ROOT = Path(__file__).resolve().parent
ASSETS = ROOT.parents[1] / "src/pieces/hummingbird"
sys.path.insert(0, str(ROOT.parent / "tourbillon"))
from atelier import mesh, groups, ring, lathe, plate, tube, disk, origin, screw, path, stroke
from atelier import sh, Polygon, box, round_corners, polar, turn, translate
from wheels import profile, pierce

FINISHES = json.loads((ASSETS / "finishes.json").read_text())
SPEC = json.loads((ASSETS / "layout.json").read_text())
X = Vector((1, 0, 0))
Y = Vector((0, 1, 0))
Z = Vector((0, 0, 1))
O = Vector((0, 0, 0))
X_AXIS = Quaternion(Y, pi/2) @ Quaternion(Z, pi/2)
Y_AXIS = Quaternion(X, -pi/2)
AXES = {"X": X_AXIS, "Y": Y_AXIS, "Z": Quaternion()}


def qx(a):
    return Quaternion(X, a)


def qy(a):
    return Quaternion(Y, a)


def qz(a):
    return Quaternion(Z, a)


def orient(vector):
    return Z.rotation_difference(Vector(vector).normalized())


def place(obj, center=O, rotation=None, scale=None):
    """Apply a local placement in mesh data, keeping the joint's origin intact."""
    transform = Matrix.Translation(Vector(center))
    if rotation is not None:
        transform @= rotation.to_matrix().to_4x4()
    if scale is not None:
        transform @= Matrix.Diagonal(Vector((*scale, 1)))
    obj.data.transform(transform)
    return obj


def bezel(parent, name, material, center, inner, outer, z0, z1, bevel=0,
          n=32, axis=Z, clock=0):
    return place(ring(parent, name, material, origin, inner, outer, z0, z1, bevel, n),
                 center, orient(axis) @ qz(clock))


def rivet(parent, center, radius, axis=Z, phase=0, color="Blue"):
    h = radius * .274
    bezel(parent, "Milled screw bed", "Carbon", center, 0, radius*1.094, 0, h, radius*.07, 16, axis)
    slot = disk(origin, radius, 16) - box(-radius*1.2, -.116*radius, radius*1.2, .116*radius)
    place(plate(parent, "Banked screw", color, slot, h, 2*h, .07*radius),
          center, orient(axis) @ qz(phase))


def sphere(parent, name, material, center, radius, steps=16, rows=10,
           scale=(1, 1, 1), rotation=None):
    outline = [(0, -radius)]
    outline += [(radius*sin(pi*j/rows), -radius*cos(pi*j/rows)) for j in range(1, rows)]
    outline.append((0, radius))
    return place(lathe(parent, name, material, outline, steps, sharp=1.5),
                 center, rotation, scale)


def stone(parent, name, material, center, radius, axis=Z, n=10, offset=0):
    """A raised table with a crown, alternating facets, girdle and pavilion."""
    outline = [(0, -.51*radius), (.95*radius, -.058*radius), (radius, 0),
               (.984*radius, radius*.125), (.57*radius, radius*.532), (0, radius*.532)]
    return place(lathe(parent, name, material, outline, n, offset=offset, sharp=.12),
                 center, orient(axis))


def rod(parent, name, material, p, q, radius=.012, n=12, bore=0, bevel=0):
    ray = Vector(q) - Vector(p)
    return bezel(parent, name, material, p, bore, radius, 0, ray.length, bevel, n, ray)


def fillet(parent, name, material, curve, a, b, radius, samples=14, n=6):
    return tube(parent, name, material, [curve(a+(b-a)*i/samples) for i in range(samples+1)], radius, n)


def patch(parent, name, material, point, rows=10, columns=6, edge="Gold",
          under=None, sharp=.84, bevel=False):
    """Form a solid curving plate with a UV field along and across the vane.

    The surface function accepts longitudinal position in [0,1], signed width
    in [-1,1] and a thickness coordinate in [0,1]. Width stays finite at both
    ends so even a tiny tip has a sealed edge.
    """
    vertices, faces, materials, uv = [], [], [], []
    boundary = []
    for side in range(2):
        for i in range(rows+1):
            for j in range(columns+1):
                u, v = i/rows, 2*j/columns - 1
                vertices.append(tuple(point(u, v, side)))
                uv.append((u, .5 + .5*v))
                if not (i and j):
                    continue
                a = len(vertices)-1
                quad = (a-columns-2, a-1, a, a-columns-1)
                faces.append(quad if side else quad[::-1])
                materials.append(material if side else (under or material))

    split = (rows+1) * (columns+1)
    boundary = ([i*(columns+1) for i in range(rows)] +
                [rows*(columns+1)+j for j in range(columns)] +
                [i*(columns+1)+columns for i in range(rows, 0, -1)] +
                list(range(columns, 0, -1)))
    paths = [boundary]
    if bevel:
        whole = []
        for ix in boundary:
            u, w = uv[ix]
            val = point(.5+(u-.5)*1.004, (2*w-1)*1.038, .41)
            whole.append(len(vertices))
            vertices.append(tuple(val))
            uv.append((u, w))
        paths.append(whole)
    paths.append([ix+split for ix in boundary])
    for lo, hi in zip(paths, paths[1:]):
        for k in range(len(lo)):
            faces.append((lo[k-1], lo[k], hi[k], hi[k-1]))
            materials.append(edge)
    p0 = Vector(point(.5, 0, 0))
    du = Vector(point(.51, 0, 0)) - p0
    dv = Vector(point(.5, .01, 0)) - p0
    dw = Vector(point(.5, 0, 1)) - p0
    if du.cross(dv).dot(dw) < 0:
        faces = [face[::-1] for face in faces]
    return mesh(parent, name, materials, vertices, faces, sharp=sharp, uv=uv)


def line_of_beads(parent, material, path_fn, count, radius=.008, name="Granulation"):
    for k in range(count):
        sphere(parent, name, material, path_fn(k/count), radius, 8, 4)


def rail(parent, name, material, path_fn, radius, count=40, n=8):
    pts = [path_fn(i/count) for i in range(count+1)]
    return tube(parent, name, material, pts, radius, n)


def loft(parent, name, material, section, rows=14, n=40, sharp=1.31):
    """Close a swept surface. Sections advance along the local X coordinate."""
    vertices, faces = [], []
    for i in range(rows+1):
        for j in range(n):
            vertices.append(section(i/rows, j * tau/n))
            if i:
                a = (i-1)*n+j
                b = (i-1)*n+(j+1) % n
                faces.append((a, b, b+n, a+n))
    faces.append(tuple(range(n-1, -1, -1)))
    faces.append(tuple(range(rows*n, (rows+1)*n)))
    return mesh(parent, name, material, vertices, faces, sharp=sharp)
