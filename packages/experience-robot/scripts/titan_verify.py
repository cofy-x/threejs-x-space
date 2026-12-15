"""Sample the TITAN generator in Blender. See docs/blender/titan.md."""

import sys
from itertools import combinations, pairwise, product
from math import acos, degrees, isfinite
from pathlib import Path
from random import Random

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
import forge
from titan import RADIUS, SHIN, SIDES, THIGH, ZERO, build


def payloads():
    """Approximate point weights for checking the silhouette's balance."""
    yield "trunnion", 2.2, ZERO
    yield "thorax", 3.2, (0, 0, 2)
    yield "cab", 1.1, (0.436, 1.62, 3.06)
    yield "power", 1.4, (-0.655, 1.48, 2.82)
    yield "grille", 1.9, (0, 0.76, 0.06)
    yield "head", 0.8, ZERO
    yield "platform", 2.5, (0, 0, -1.4)
    yield "sled", 0.8, (0, 0, -2.8)
    for s, key, _ in SIDES:
        yield key + "deck", 0.8, (s * 0.52, 0, -1.87)
        yield key + "wall", 0.5, (0, 0.52, -2.1)
        yield key + "shoulder", 1.8, ZERO
        yield key + "press", 1.8, (0, 0, -0.52)
        yield key + "hand", 0.7, (0, 0, -0.34)
        yield key + "rail", 1.4, (0, 0, -0.79)
        yield key + "bogie", 1.7, (0, 0, -0.87)
        yield key + "foot", 1.3, (0, -0.2, 0.2)
        for axle in "abcd":
            yield key + "wheel_" + axle, 1.1, ZERO


def balance(parts, loads, t):
    mass = sum(w for _, w, _ in loads)
    com = sum((parts[key].world(p) * w for key, w, p in loads), forge.V(ZERO)) / mass
    # Inscribe a four-point polygon in the contacts of the current phase.
    perimeter = []
    for _, key, _ in SIDES:
        if t < 0.647:
            front = parts[key + "wheel_a" if t < 0.074 else key + "stabiliser"].world()
            back = parts[key + "wheel_d"].world()
        else:
            front = parts[key + "toe"].world((0, 0, 0.782))
            back = parts[key + "shoe"].world((0, 0, -0.731))
        perimeter.extend((front, back) if not perimeter else (back, front))
    perimeter.append(perimeter[0])
    for start, end in pairwise(perimeter):
        yield (end - start).cross(com - start).y / (end - start).length


def inspect_source(parts):
    """Check a loaded authoring file without editing the artist's scene."""
    scene = bpy.context.scene
    assert scene.get("machine") == "titan" and not scene.get("draft")
    assert scene.frame_start == 1 and scene.frame_end == 1 + forge.DURATION["titan"] * forge.FPS
    assert scene.render.fps == forge.FPS
    assert set(scene.objects.keys()) == set(parts)
    for name, part in parts.items():
        ob = scene.objects[name]
        assert ob.parent == (scene.objects[part.parent.name] if part.parent else None), name
        assert ob.type == "MESH" and ob.scale[:] == (1, 1, 1), name
        assert all(c.data_path in ("location", "rotation_quaternion") for c in forge.curves(ob)), name
        assert {"layer", "explode"}.issubset(ob.keys()), name
        assert ("track" in ob) == bool(part.track), name
        assert ob.data.uv_layers.active.name == "Metres", name
        assert {"machined", "micro"}.issubset(ob.data.attributes.keys()), name
        mesh = bmesh.new()
        try:
            mesh.from_mesh(ob.data)
            assert all(e.is_manifold for e in mesh.edges), name
            assert all(f.calc_area() > 1.0e-10 for f in mesh.faces), name
        finally:
            mesh.free()
    print(f"{len(parts)} source objects · hierarchy, materials data and closed faces OK")
    inspect_clearance(scene)


def guide_pairs():
    """These interfaces must stay seated even when other links touch the same housing."""
    yield "head", "optics"
    yield "platform", "drop_saddle"
    yield "drop_saddle", "sled"
    yield "sled", "gate"
    yield "platform", "cooler_lower"
    yield "sled", "cooler_upper"
    for i in range(6):
        yield "grille", f"vane_{i}"
    for _, side, _ in SIDES:
        yield "optics", side + "lid"
        yield "thorax", side + "apron_yoke"
        yield side + "apron_yoke", side + "apron"
        yield side + "bogie", side + "shin_slide"
        yield side + "shin_slide", side + "shin_plate"


def radial_bounds(triangles):
    """Enclose each face in axial and radial intervals for every spin about X."""
    x = triangles[:, :, 0]
    points = triangles[:, :, 1:]
    following = np.roll(points, 1, axis=1)
    delta = following - points
    fraction = -(points * delta).sum(2) / np.maximum(1e-20, (delta * delta).sum(2))
    closest = points + delta * np.clip(fraction, 0, 1)[:, :, None]
    inner = np.linalg.norm(closest, axis=2).min(1)
    # Interior projections can reach the axis without an edge touching it.
    cross = points[:, :, 0] * following[:, :, 1] - points[:, :, 1] * following[:, :, 0]
    inside = (cross.min(1) >= 0) | (cross.max(1) <= 0)
    inner[inside & (np.abs(cross.sum(1)) > 1e-15)] = 0
    outer = np.linalg.norm(points, axis=2).max(1)
    return np.column_stack((x.min(1), x.max(1), inner, outer))


def swept_gap(wheel, motor):
    """Conservative lower bound up to 10 mm, including the caps and spokes."""
    limit = 0.01
    candidates = wheel[wheel[:, 2] <= motor[:, 3].max() + limit]
    best = limit * limit
    for start in range(0, len(candidates), 128):
        drum = candidates[start : start + 128, None, :]
        axial = np.maximum(0, np.maximum(drum[:, :, 0] - motor[:, 1], motor[:, 0] - drum[:, :, 1]))
        radial = np.maximum(0, np.maximum(drum[:, :, 2] - motor[:, 3], motor[:, 2] - drum[:, :, 3]))
        best = min(best, np.min(axial**2 + radial**2))
    return np.sqrt(best)


def journal_wall(mesh, side, level):
    """Measure the two coaxial end rings and the chords between their vertices."""
    ((_, xyz),) = mesh.pieces
    faces = np.asarray(mesh.faces)[(np.asarray(mesh.bits) & level) != 0]
    triangles = xyz[faces] * [side, 1, 1]
    # Only the straight, load-bearing surfaces span this portion of the X axis.
    along = triangles[:, :, 0]
    wall = triangles[
        (along.min(1) < -0.18)
        & (along.max(1) > 0.09)
        & (np.linalg.norm(triangles[:, :, 1:], axis=2).max(1) < 0.14)
    ]
    points = np.unique(wall.reshape((-1, 3)), axis=0)
    ends = np.unique(points[:, 0])
    assert len(ends) == 2, ("missing journal", level)
    ring = points[points[:, 0] == ends[0], 1:]
    assert len(ring) >= 20 and np.array_equal(ring, points[points[:, 0] == ends[1], 1:])
    assert len(wall) == 2 * len(ring), ("open journal", level)
    angles = np.sort(np.arctan2(ring[:, 1], ring[:, 0]))
    intervals = np.diff(angles, append=angles[0] + 2 * np.pi)
    assert intervals.max() < 0.32, ("incomplete journal", level)
    # A polygonal bore is narrowest on a flat. Measuring vertices alone
    # would miss a long chord created by simplification of the inner wall.
    extents = radial_bounds(triangles)
    return ends, radial_bounds(wall)[:, 2].min(), np.linalg.norm(ring, axis=1).max(), extents


def decoded_guides(meshes, poses):
    """Credit a free-running fit only after checking all poses and all three index streams."""
    fits = []
    overlaps, gaps, errors, sweeps = [], [], [], []
    for sign, side, _ in SIDES:
        for letter in "abcd":
            wheel = side + "wheel_" + letter
            axle = wheel + "_axle"
            drum, motor = meshes[wheel], meshes[axle]
            a, b = (poses[:, mesh.pieces[0][0]] for mesh in (drum, motor))
            # The local radii are valid in world space only on rigid transforms.
            for matrix in (a, b):
                axes = matrix[:, :3, :3]
                assert np.allclose(axes.transpose(0, 2, 1) @ axes, np.eye(3), atol=1e-6, rtol=0), wheel
            # The first matrix column is the local axle. Bound any runout
            # from offset and tilt over the full length of the bearing.
            offset = np.linalg.norm(a[:, :3, 3] - b[:, :3, 3], axis=1)
            tilt = np.linalg.norm(a[:, :3, 0] - b[:, :3, 0], axis=1)
            error = (offset + 0.4 * tilt).max()
            assert error < 0.00001, (wheel, "misaligned wheel", error)
            errors.append(error)
            for level in (1, 2, 4):
                bore, inner, _, drum_faces = journal_wall(drum, sign, level)
                shaft, _, outer, motor_faces = journal_wall(motor, sign, level)
                separation = swept_gap(drum_faces, motor_faces)
                assert separation > 0.0034, (wheel, level, "coaxial swept gap", separation)
                sweeps.append(separation)
                length = min(bore[1], shaft[1]) - max(bore[0], shaft[0]) - error
                gap = inner - outer - error
                assert length > 0.30, (wheel, level, "unseated journal", length)
                assert 0.003 < gap < 0.005, (wheel, level, "radial clearance", gap)
                overlaps.append(length)
                gaps.append(gap)
            fits.append((wheel, axle))
    print(
        f"{len(fits)} drives · minimum engagement {min(overlaps) * 1000:.2f} mm · "
        f"minimum radial clearance {min(gaps) * 1000:.3f} mm · maximum runout {max(errors) * 1000:.5f} mm · "
        f"coaxial swept gap at least {min(sweeps) * 1000:.3f} mm"
    )
    return fits


def exterior_pairs(names):
    """Rotating tyres clear every other part. Also check the major moving interfaces."""
    tyres = {side + "wheel_" + axle for _, side, _ in SIDES for axle in "abcd"}
    yield from ((a, b) for a, b in combinations(names, 2) if a in tyres or b in tyres)

    rack = ["platform", "drop_saddle", "sled", "gate", "cooler_lower", "cooler_upper"]
    helmet = ["head", "mask", "brow", "optics"]
    for _, side, _ in SIDES:
        rack.extend(side + name for name in ("deck", "wall", "clasps"))
        helmet.extend(side + name for name in ("cheek", "lid"))
    yield from product(("cab", "power"), rack)
    yield from product(helmet, ("thorax", "cab", "grille", "power", *rack))

    yield "neck_2", "thorax"
    yield "platform", "sled"
    yield "left_lid", "right_lid"
    for name in ("left_lid", "right_lid", "optics"):
        yield "brow", name
    yield from combinations((f"vane_{i}" for i in range(6)), 2)
    for _, side, _ in SIDES:
        hand = [side + "hand", side + "press", side + "cuff", side + "guard"]
        hand.extend(side + f"{part}_{i}" for part in ("digit", "hook") for i in range(4))
        leg = [
            side + name
            for name in ("rail", "hip_plate", "knee", "bogie", "shin_slide", "shin_plate", "foot")
        ]
        yield from product(("drop_saddle", "sled"), (side + "deck", side + "wall", side + "clasps"))
        yield from product(
            (side + "apron", side + "apron_yoke"),
            ("trunnion", "grille", *(side + f"erector_{j}" for j in range(3))),
        )
        yield side + "apron", "thorax"
        yield from product(hand, (*leg, "cab", "power", "grille", *rack, *helmet))
        yield from product(("cab", "power"), (side + "arch", side + "shoulder_cap"))
        yield from product((side + "strut_0", side + "strut_1"), (side + "arch", side + "collar"))
        yield from product(
            (side + f"knee_ram_{i}" for i in range(2)),
            (side + f"ankle_ram_{i}" for i in range(3)),
        )
        for key, neighbours in (
            ("strut_0", ("wheel_a_axle",)),
            ("knee_ram_1", ("rail",)),
            ("ankle_ram_0", ("foot",)),
            ("ankle_ram_2", ("bogie",)),
            ("stabiliser", ("toe", "inside_lug", "outside_lug")),
            ("shin_plate", ("knee", "instep", "bogie")),
            ("shin_slide", ("knee", "instep", "foot", "ankle_ram_0", "knee_ram_1")),
            ("arch", ("bumper",)),
            ("press", ("shoulder_cap", "digit_3")),
            ("digit_3", ("guard", "cuff")),
            ("hand", ("hook_0", "hook_1", "hook_2", "hook_3")),
            ("hook_3", ("hook_0", "hook_1", "hook_2")),
        ):
            yield from ((side + key, side + n) for n in neighbours)


def inspect_clearance(scene):
    """Check the saved curves at whole frames, including all eight rotating tyres."""
    names = sorted(scene.objects.keys())
    clear = list(exterior_pairs(names))
    bearings = list(guide_pairs())
    pairs = clear + bearings
    indices = {name: i for i, name in enumerate(names)}
    first, second = np.array([(indices[a], indices[b]) for a, b in pairs]).T
    low = np.empty((len(names), 3), dtype=np.float32)
    high = np.empty_like(low)

    # Rigid parts keep their topology. Transform each vertex once per frame.
    local, triangles = {}, {}
    for name in names:
        mesh = scene.objects[name].data
        mesh.calc_loop_triangles()
        local[name] = np.empty((len(mesh.vertices), 3), dtype=np.float32)
        mesh.vertices.foreach_get("co", local[name].ravel())
        triangles[name] = [t.vertices[:] for t in mesh.loop_triangles]
    previous, subframe = scene.frame_current, scene.frame_subframe
    try:
        for frame in range(scene.frame_start, scene.frame_end + 1):
            scene.frame_set(frame)
            world, trees = {}, {}
            for i, name in enumerate(names):
                m = np.asarray(scene.objects[name].matrix_world, dtype=np.float32)
                points = local[name] @ m[:3, :3].T + m[:3, 3]
                world[name] = points
                low[i], high[i] = points.min(0), points.max(0)
            # Cull all separated boxes in one batch before constructing any surface trees.
            nearby = ((low[first] <= high[second]) & (low[second] <= high[first])).all(axis=1)
            for i in np.flatnonzero(nearby):
                a, b = pairs[i]
                for name in (a, b):
                    if name not in trees:
                        trees[name] = BVHTree.FromPolygons(
                            world[name].tolist(), triangles[name], all_triangles=True
                        )
                hit = bool(trees[a].overlap(trees[b]))
                assert hit == (i >= len(clear)), ("unexpected contact state", frame, a, b, hit)
            assert nearby[len(clear) :].all(), ("detached guide", frame)
    finally:
        scene.frame_set(previous, subframe=subframe)
    print(f"{len(clear)} clear pairs · {len(bearings)} bearings seated at all whole frames")


def slide_overlaps(parts):
    """Check axial engagement in the parent's coordinates, independent of chassis pitch."""

    def reach(name, axis, fixed, moving):
        offset = parts[name].p[axis]
        return min(fixed[1], offset + moving[1]) - max(fixed[0], offset + moving[0])

    yield reach("optics", 2, (0.089, 0.231), (0.063, 0.209))
    yield reach("drop_saddle", 1, (-0.118, 0.304), (-0.207, 0.279))
    yield reach("sled", 2, (-1.951, -1.769), (-3.538, -1.728))
    for _, side, _ in SIDES:
        yield reach(side + "apron_yoke", 1, (-0.51, -0.182), (0.062, 0.386))
        yield reach(side + "apron", 2, (-0.039, 0.039), (-0.114, 0.302))
        yield reach(side + "shin_slide", 2, (-1.053, -0.377), (-0.106, 0.106))
        yield reach(side + "shin_plate", 1, (-0.54, -0.016), (-0.06, 0.194))


def inspect():
    rig = forge.Rig("titan")
    sample = build(rig)
    parts = rig.parts
    if bpy.data.filepath:
        inspect_source(parts)
    loads = list(payloads())
    coords = {p: np.asarray([v for _, vs, *_ in p.shapes for v in vs]) for p in parts.values()}
    limits = {
        "floor clearance": (min, -0.003),
        "balance margin": (min, 0.0),
        "wheel separation": (min, 0.0),
        "sleeve overlap": (min, 0.0),
        "slide engagement": (min, 0.07),
        "sleeve stroke": (min, -0.00001),
        "transverse error": (max, 0.00001),
        "pin error": (max, 0.00001),
        "pad drift": (max, 0.00001),
        "landing drift": (max, 0.00001),
        "step angle (degrees)": (max, 12),
        "step length": (max, 0.125),
    }
    metrics = {}

    def measure(tag, v):
        assert isfinite(v)
        extremum, _ = limits[tag]
        metrics[tag] = extremum(metrics.get(tag, (v, t)), (v, t))

    def pose(t):
        for p in parts.values():
            p.pose()
        sample(t)
        return tuple((*p.p, *p.q) for p in parts.values())

    n = forge.DURATION["titan"] * forge.FPS * 2
    history, previous = [], {}
    for i in range(n + 1):
        t = i / n
        history.append(pose(t))
        floor = {}
        for p, v in coords.items():
            rot = p.rotation.normalized()
            point = p.world()
            floor[p.name] = (v @ np.asarray(rot.to_matrix()[1])).min() + point.y
            if i:
                a, b = previous[p]
                measure("step angle (degrees)", degrees(2 * acos(min(abs(a.dot(rot)), 1))))
                measure("step length", (point - b).length)
            previous[p] = (rot, point)
        measure("floor clearance", min(floor.values()))
        measure("slide engagement", min(slide_overlaps(parts)))
        measure("balance margin", min(balance(parts, loads, t)))

        # Measure each end against the next physical hinge in world space.
        for link in rig.titan_rams + rig.titan_carriers:
            tip = link.owner.world(link.origin)
            for part in link.parts:
                if link in rig.titan_rams and part is not link.parts[0]:
                    delta = part.local(tip)
                    measure("sleeve overlap", delta.y)
                    measure("sleeve stroke", link.length - delta.y)
                    measure("transverse error", abs(delta.x) + abs(delta.z))
                else:
                    measure("pin error", (tip - part.world()).length)
                tip = part.world((0, link.length, 0))
            measure("pin error", (tip - link.end.world(link.pin)).length)

        for s, key, _ in SIDES:
            wheels = [parts[key + "wheel_" + axle].world() for axle in "abcd"]
            for a, b in combinations(wheels, 2):
                measure("wheel separation", (a - b).length - 2 * RADIUS)
            if not i:
                for axle in "abcd":
                    assert abs(floor[key + "wheel_" + axle]) < 0.003
            if t <= 0.074:
                assert abs(floor[key + "wheel_a"]) < 0.003
            if t < 0.647:
                assert abs(floor[key + "wheel_d"]) < 0.003
            for j in range(5):
                delta = parts[f"{key}jack_{j}"].world() - parts[f"{key}jack_{j + 1}"].world()
                measure("sleeve stroke", delta.y)
                measure("sleeve overlap", 0.778 - delta.y)
                measure("transverse error", abs(delta.x) + abs(delta.z))
            if 0.074 <= t <= 0.647:
                pad = parts[key + "stabiliser"].world()
                measure("pad drift", (pad - forge.V((s * 1.128, 0, 2.04))).length)
                assert abs(floor[key + "stabiliser"]) < 0.0001
            if t >= (0.58 if s == 1 else 0.628):
                sole = parts[key + "shoe"].world()
                measure("landing drift", (sole - forge.V((s * 1.23, 0, s * 0.19))).length)
                for name in ("shoe", "toe", "inside_lug", "outside_lug"):
                    assert abs(floor[key + name]) < 0.0001
            for beam, tip, span in [("rail", "bogie", THIGH), ("bogie", "foot", SHIN)]:
                link = parts[key + beam].world((0, 0, -span))
                assert (link - parts[key + tip].world()).length < 0.00001

    for tag, (extremum, limit) in limits.items():
        value, t = metrics[tag]
        print(f"{extremum.__name__} {tag:24s} {value: .8f} at {t: .5f}")
        assert extremum(value, limit) == limit, (tag, value, t)
    # Direct seeks have to reproduce each forward sample bit for bit.
    order = list(range(n + 1))
    Random(2).shuffle(order)
    for i in order:
        assert pose(i / n) == history[i], i
    print(f"TITAN · {len(parts)} links · {len(history)} samples and random seeks OK")


if __name__ == "__main__":
    inspect()
