"""Check VX-01 in Blender. Pass --motion for the mechanism alone or a .blend for a comparison build."""

import argparse
import sys
from itertools import product
from math import acos, atan2, isfinite, tau
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))

from forge import DURATION, FPS, FROM_BLENDER, TO_BLENDER, Q, Rig, V, curves
from vortex import JACK, build
from vortex_lines import routes
from vortex_links import pair_links

FRAMES = FPS * DURATION["vortex"]
HERE = Path(__file__).resolve().parent
UP = V((0, 1, 0))
SIDES = ((1, "_l"), (-1, "_r"))


def telescopes(parts):
    """Read the number of sleeves and machined length chosen for each stroke."""
    for sign, _ in SIDES:
        for name, base, at, end, to, radius, *_ in pair_links(parts, sign):
            tubes = []
            while name + str(len(tubes)) in parts:
                tube = parts[name + str(len(tubes))]
                assert tube.parent is (tubes[-1] if tubes else base), tube.name
                tubes.append(tube)
            assert len(tubes) >= 2, name
            length = max(v.y for v in tubes[0].shapes[0][1])
            yield name, tubes, length, end, to, at, radius


def hoses(parts):
    for sign, _ in SIDES:
        for name, start, stop, _, length, radius, count in routes(sign):
            links = [parts[name + str(i)] for i in range(count)]
            assert links[0].parent is parts[start[0]], name
            assert all(b.parent is a for a, b in zip(links, links[1:])), name
            yield name, links, length / count, parts[stop[0]], V(stop[1:]), V(start[1:]), radius


def mechanism(report):
    """Exercise the original equations at twice the authoring frame rate."""
    # Detailed carriages include the complete flexible coolant runs.
    rig = Rig("vortex", draft=False)
    pose = build(rig)
    parts = rig.parts
    sleeves = list(telescopes(parts))
    runs = list(hoses(parts))
    ranges = {}
    peak_angle = peak_move = pin_error = slip = 0.0
    frames, previous, planted = [], {}, {}
    turns = {"blower_l": 0.0, "blower_r": 0.0}

    def measure(name, span, overlap):
        low, high, minimum = ranges.get(name, (span, span, overlap))
        ranges[name] = min(span, low), max(span, high), min(minimum, overlap)

    def sample(step):
        pose(step / (2 * FRAMES))
        return tuple((*part.p, *part.q) for part in parts.values())

    for step in range(2 * FRAMES + 1):
        t = step / (2 * FRAMES)
        frames.append(sample(step))
        for name, part in parts.items():
            assert all(isfinite(x) for x in (*part.p, *part.q)), (name, t)
            if step:
                position, orientation = previous[name]
                angle = 2 * acos(min(1.0, abs(orientation.dot(part.q))))
                distance = (position - part.p).length
                if name in turns:
                    delta = orientation.inverted() @ part.q
                    advance = 2 * atan2(delta.y * (1 if delta.w >= 0 else -1), abs(delta.w))
                    turns[name] += advance / tau
                    assert angle < 0.17 and distance == 0 and abs(delta.x) + abs(delta.z) < 1e-5, (name, t)
                    assert advance * (1 if name == "blower_l" else -1) >= -0.00001, (name, t)
                else:
                    assert angle < 0.115 and distance < 0.026, ("pivot jump", name, t, angle, distance)
                peak_angle, peak_move = max(peak_angle, angle), max(peak_move, distance)
            previous[name] = (part.p.copy(), part.q.copy())

        for name, tubes, length, end, to, at, _ in sleeves:
            assert (tubes[0].p - at).length < 1e-5, (name, t)
            for tube in tubes[1:]:
                assert abs(tube.p.x) + abs(tube.p.z) < 1e-5, tube.name
                assert 0 <= tube.p.y < length, ("stroke", tube.name, t)
            target = end.world(to)
            tip = tubes[-1].world(length * UP)
            pin_error = max(pin_error, (tip - target).length)
            measure(name, (target - tubes[0].world()).length, length - max(v.p.y for v in tubes[1:]))

        for name, links, length, end, to, at, _ in runs:
            assert (links[0].p - at).length < 1e-5, name
            assert all((link.p - length * UP).length < 1e-5 for link in links[1:]), name
            pin_error = max(pin_error, (links[-1].world(length * UP) - end.world(to)).length)

        for sign, tag in SIDES:

            def link(key):
                return parts[key + tag]

            for a, b in (
                ("front", "hub"),
                ("rear", "bogie"),
                ("bicep", "shoulder"),
                ("knee", "slide"),
                ("tibia", "knee"),
                ("foot", "shin"),
            ):
                assert (link(a).world() - link(b).world()).length < 1e-5, (t, a, b, tag)
            for key in ("slide", "shin", "hand"):
                v = link(key).p
                assert abs(v.x) + abs(v.z) < 0.00001 and 0.54 < -v.y < 1.25, (t, key, tag, v)
            assert 0.79 < -link("elbow").p.y < 0.93, (t, "elbow", tag)
            for key in ("ram", "piston"):
                travel = link(key).p
                assert 0 < travel.y < JACK - 0.008 and abs(travel.x) + abs(travel.z) < 1e-5, (key, t)
            base, shoe = link("jack"), link("shoe")
            stretch = link("ram").p.y + link("piston").p.y
            pin_error = max(pin_error, (base.world(UP * (JACK + stretch)) - shoe.world()).length)
            measure(base.name, JACK + stretch, JACK - 0.008 - max(link("ram").p.y, link("piston").p.y))

            # The jacks support the body until the two diffusers take the load.
            if 0.184 <= t <= 0.46:
                assert (shoe.world() - V((sign * 0.134, 0.046, 0.628))).length < 1e-5, (tag, t)
            if t <= 0.218:
                assert abs(link("front").world().y - 0.408) < 1e-5, (tag, t)
            if t <= 0.432:
                assert abs(link("rear").world().y - 0.433) < 1e-5, (tag, t)
            for key in ("skid", "toe"):
                pad = link(key).world((0, -0.255, 0.3 if key == "toe" else 0))
                assert pad.y > -0.00001, ("floor", key, tag, t)
                if pad.y < 0.00001:
                    planted.setdefault(key + tag, (t, pad))
                if key + tag in planted:
                    slip = max(slip, (pad - planted[key + tag][1]).length)

    assert 0.42 < planted["skid_l"][0] < planted["skid_r"][0] < 0.46, planted
    assert abs(turns["blower_l"] - 7.5) < 0.0001 and abs(turns["blower_r"] + 7.5) < 0.0001, turns
    assert min(r[2] for r in ranges.values()) > 0.009, ranges
    assert pin_error < 1e-5 and slip < 1e-5, ("pin / pad error", pin_error, slip)
    for step in reversed(range(len(frames))):
        assert sample(step) == frames[step], ("reverse seek", step)
    if report:
        for name, (low, high, minimum) in sorted(ranges.items()):
            print(f"{name:18} {low:.4f} to {high:.4f} m, minimum overlap {minimum:.4f} m")
    print(f"{len(frames)} samples each way, largest local steps {peak_angle:.5f} rad, {peak_move:.5f} m")
    print(f"{len(runs)} hoses, blowers {turns['blower_l']:.3f} and {turns['blower_r']:.3f} turns")
    print(
        f"{len(ranges)} telescopes, minimum overlap {min(r[2] for r in ranges.values()):.4f} m, "
        f"pin error {pin_error:.7f} m"
    )
    print(
        f"Pad contact {planted['skid_l'][0]:.5f} and {planted['skid_r'][0]:.5f}, maximum slip {slip:.7f} m",
        flush=True,
    )
    return parts, sleeves + runs, frames[::2]


def clearances(names):
    """Selected exterior surfaces. Leave bearings, fasteners and panel seats out of this test."""
    pairs = set()

    def check(group, others):
        pairs.update(tuple(sorted((a, b))) for a, b in product(group, others) if a != b)

    def isolated(key, *seats):
        # An exposed cover or spinning rim should touch only its
        # mounting hardware. Include the opposite side of the machine.
        check([key], set(names).difference(seats))

    for sign, tag in SIDES:

        def side(*keys):
            return [k + tag for k in keys]

        def stroke(key, count=3):
            return [key + tag + str(i) for i in range(count)]

        jacks = side("jack", "ram", "piston", "shoe")
        front = stroke("wishbone") + stroke("trackrod")
        rear = stroke("damper") + stroke("stay")
        mask = stroke("mandible")
        mast = stroke("mast")
        cam, guide = stroke("cam"), stroke("guide")
        brace = stroke("brace", 2)
        laces = stroke("medial", 2) + stroke("lateral", 2)

        # Keep the folded limbs clear as the jacks and the major
        # suspension, headlamp and neck mechanisms exchange places.
        arm = side("upper", "arm", "hand", "elbow", "bicep")
        legs = side("thigh_plate", "thigh", "tibia", "knee", "shin", "foot")
        check(arm, legs + ["column", "keel", "sternum", "canopy", "hatch", "tub"] + side("port"))
        check(legs, mask + front + jacks + cam + guide)
        check(["head"], ["hatch", "canopy"] + side("shoulder"))
        check(["head"] + mask, jacks + ["sternum", "column"] + cam + guide + brace + front + mast)
        check(mast, cam + guide + brace)
        check(cam, guide + front + brace)
        check(guide, front + brace)
        check(front, jacks + side("hand", "arm", "elbow"))
        check(stroke("trackrod"), stroke("wishbone"))
        check(stroke("damper"), stroke("stay"))
        check(rear, side("foot", "knee", "tibia", "thigh", "thigh_plate") + arm + laces)
        check(stroke("medial", 2), stroke("lateral", 2))
        check(laces, legs)
        check(side("port"), jacks + legs + ["sternum", "tub"] + front + cam + guide)
        check(side("thigh_plate"), side("shin", "knee", "foot"))
        check(side("arm"), side("upper"))
        check(side("shoe"), side("arm", "elbow", "hand"))

        # Hinges, rails, ferrules and their respective mounting seats.
        for leaf, seat in (
            ("front", "hub"),
            ("rear", "bogie"),
            ("fender", "hub"),
            ("haunch", "bogie"),
            ("guard", "shin"),
            ("patella", "knee"),
            ("sill", "door"),
            ("vane", "arm"),
            ("gill0", "port"),
            ("gill1", "port"),
            ("gill2", "port"),
        ):
            isolated(leaf + tag, seat + tag)
        isolated("ear" + tag, "head")
        for i in range(5):
            isolated(f"digit{i}tip" + tag, f"digit{i}" + tag)
            isolated(f"digit{i}" + tag, f"digit{i}tip" + tag, "hand" + tag)
        isolated("lamp" + tag, *cam, *guide)
        isolated("cheek" + tag, "head", *mask)
        isolated("shuttle" + tag, "sternum", *brace)
        isolated("hood" + tag, *stroke("rack"))
        isolated("instep" + tag, "toe" + tag, *laces)
        isolated("toe" + tag, "instep" + tag, "skid" + tag, *laces)
        isolated("heel" + tag, "skid" + tag, "foot" + tag)
        isolated("skid" + tag, *side("toe", "heel", "foot", "shin"))
        isolated("door" + tag, "canopy", "sill" + tag, *stroke("gate"))
        for key, start, end, *_, count in routes(sign):
            ferrules = [start[0], end[0]]
            if key.startswith("coolant"):
                ferrules.extend(["shin" + tag, "quad" + tag + "1"])
            run = [key + str(i) for i in range(count)]
            for i, segment in enumerate(run):
                isolated(segment, *ferrules, *run[max(0, i - 1) : i + 2])
        # The impeller exception in Surface applies to its spindle only.
        isolated("blower" + tag)
    isolated("core", "column")
    isolated("jaw", "head")
    isolated("visor", "head")
    isolated("neck", "head", "mast_l2", "mast_r2")
    isolated("nose", "brace_l0", "brace_l1", "brace_r0", "brace_r1")
    return sorted(pairs)


class Surface:
    """Validate a solid and cache its triangles in the rigid part's local frame."""

    def __init__(self, obj, used):
        key, mesh = obj.name, obj.data
        self.mesh = mesh
        assert "Metres" in mesh.uv_layers and all(a in mesh.attributes for a in ("machined", "micro")), key
        bm = bmesh.new()
        bm.from_mesh(mesh)
        assert all(e.is_contiguous for e in bm.edges), (key, "open or flipped seam")
        assert all(v.link_faces for v in bm.verts), (key, "loose point")
        bm.free()
        self.points = np.empty((len(mesh.vertices), 3), dtype=np.float32)
        mesh.vertices.foreach_get("co", self.points.ravel())
        ids = np.empty((len(mesh.loop_triangles), 3), dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", ids.ravel())
        assert len(ids) and np.isfinite(self.points).all(), key
        # Export rounds positions to a 1/16384 metre grid. Catch bevels that
        # survive Blender's floating-point coordinates but collapse in the GLB.
        for data in (self.points, np.rint(self.points * 16384).astype(np.int64)):
            a, b, c = data[ids].transpose(1, 0, 2)
            assert np.all(np.any(np.cross(b - a, c - a) != 0, axis=1)), (key, "collapsed face")
        if key in used:
            self.vertices = [v.co.copy() for v in mesh.vertices]
            self.faces = ids.tolist()
            self.tree = BVHTree.FromPolygons(self.vertices, self.faces, all_triangles=True)

    def seated(self, socket, radius):
        """A pin centre is either inside the solid or within one radius of its skin."""
        point = TO_BLENDER @ socket
        near, normal, _, gap = self.tree.find_nearest(point)
        return gap <= radius or (point - near).dot(normal) < 0

    def overlaps(self, other, transform):
        moving = BVHTree.FromPolygons(
            [transform @ v for v in self.vertices], self.faces, all_triangles=True
        )
        hits = moving.overlap(other.tree)
        if hits and self.mesh.name.startswith("blower") and other.mesh.name.startswith("hatch"):
            # The central iron spindle penetrates the dark socket. Any
            # other contact, including a blade or its outer band, is a fault.
            def finish(mesh, index):
                return mesh.materials[mesh.loop_triangles[index].material_index].name

            return any(finish(self.mesh, i) != "iron" or finish(other.mesh, j) != "ink" for i, j in hits)
        return bool(hits)


def check_assembly(keys, world, faces, lower, upper, frame):
    """Require a physical contact path from every rigid part back to the keel.

    A keyed parent relation alone cannot show whether a fully extended
    actuator has left its socket. Build a spanning tree using shared surface
    contacts. Nested guides may change the route to the keel over time.
    """
    adjacent = np.triu(
        (upper[:, None, :] >= lower[None, :, :]).all(axis=2)
        & (lower[:, None, :] <= upper[None, :, :]).all(axis=2),
        1,
    )
    parent = list(range(len(keys)))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    trees = {}

    def tree(i):
        if i not in trees:
            trees[i] = BVHTree.FromPolygons(world[i].tolist(), faces[i], all_triangles=True)
        return trees[i]

    for a, b in np.argwhere(adjacent):
        x, y = root(a), root(b)
        if x != y and tree(a).overlap(tree(b)):
            parent[y] = x
    centre = root(keys.index("keel"))
    loose = [key for i, key in enumerate(keys) if root(i) != centre]
    assert not loose, ("No path to keel", frame, loose)


def geometry(path, parts, connections, frames, assembly=False):
    """Read the saved rig back, including Blender's linear interpolation between authored keys."""
    bpy.ops.wm.open_mainfile(filepath=str(path))
    scene = bpy.context.scene
    assert not bpy.utils.blend_paths(), "Unexpected external files"
    assert scene["machine"] == "vortex" and not scene["draft"]
    assert (scene.frame_start, scene.frame_end, scene.render.fps) == (1, 1 + FRAMES, FPS)
    objects = {obj.name: obj for obj in scene.objects if obj.type == "MESH"}
    assert set(objects) == set(parts), ("Source and generator differ", set(objects) ^ set(parts))
    pairs = clearances(objects)
    used = set(objects) if assembly else {key for pair in pairs for key in pair}
    seats = {part.name for _, tubes, _, end, *_ in connections for part in (tubes[0].parent, end)}
    hose_names = {key for sign, _ in SIDES for key, *_ in routes(sign)}
    surfaces = {}
    for key, obj in objects.items():
        part = parts[key]
        assert not obj.hide_render and not obj.hide_viewport and all(v == 1 for v in obj.scale), key
        assert (obj.parent.name if obj.parent else None) == (part.parent.name if part.parent else None), key
        assert all(c.data_path in ("location", "rotation_quaternion") for c in curves(obj)), key
        surfaces[key] = Surface(obj, used | seats)
    for name, tubes, _, end, to, at, radius in connections:
        assert surfaces[tubes[0].parent.name].seated(at, radius), (name, "base pin")
        assert surfaces[end.name].seated(to, radius), (name, "tip pin")

    # At a potential contact, transform only the smaller of two triangle sets
    # into the second part's frame, reusing its tree across all keyed poses.
    keys = sorted(used)
    idx = {key: i for i, key in enumerate(keys)}
    tests = [sorted(pair, key=lambda k: len(surfaces[k].vertices)) for pair in pairs]
    left, right = np.asarray([(idx[a], idx[b]) for a, b in tests]).T
    lower = np.empty((len(keys), 3))
    upper = np.empty_like(lower)
    world = [None] * len(keys)
    faces = [surfaces[key].faces for key in keys]
    low, high, gap, hose_gap, slip = 1.0, 0.0, 0.0, 0.0, 0.0
    planted, collisions = {}, {}
    for frame, pose in enumerate(frames):
        scene.frame_set(frame + 1)

        t = frame / FRAMES
        for key, values in zip(parts, pose):
            obj = objects[key]
            position = TO_BLENDER @ V(values[:3])
            rotation = TO_BLENDER @ Q(values[3:]) @ FROM_BLENDER
            actual = obj.rotation_quaternion.normalized()
            # Match the tighter Vortex interpolation budget with a small float allowance.
            assert (obj.location - position).length < 0.000036, ("translation", frame, key)
            assert min((actual - rotation).magnitude, (actual + rotation).magnitude) < 0.000034, (
                "orientation",
                frame,
                key,
            )

            points = surfaces[key].points
            m = np.asarray(obj.matrix_world, dtype=np.float32)
            z = points @ m[2, :3] + m[2, 3]
            base = float(z.min())
            low, high = min(low, base), max(high, float(z.max()))
            assert base >= -0.001, ("below deck", frame, key, base)
            role = key.split("_")[0]
            if (role == "front" and t <= 0.218) or (role == "rear" and t <= 0.432):
                assert base < 0.001, ("tyre contact", frame, key, base)
            if (role == "shoe" and 0.184 <= t <= 0.46) or (role in ("skid", "toe") and t >= 0.46):
                assert base < 0.001, ("pad contact", frame, key, base)
                point = V((0, -0.046 if role == "shoe" else -0.255, 0.3 if role == "toe" else 0))
                pad = obj.matrix_world @ (TO_BLENDER @ point)
                slip = max(slip, (pad - planted.setdefault(key, pad)).length)
                assert slip < 0.0005, ("pad travel", frame, key, slip)
            if key in used:
                if assembly:
                    world[idx[key]] = points @ m[:3, :3].T + m[:3, 3]
                    x, y, z = world[idx[key]].T
                else:
                    x, y = (points @ m[i, :3] + m[i, 3] for i in (0, 1))
                lower[idx[key]] = [x.min(), y.min(), z.min()]
                upper[idx[key]] = [x.max(), y.max(), z.max()]

        for name, tubes, length, end, to, *_ in connections:
            target = objects[end.name].matrix_world @ (TO_BLENDER @ to)
            tip = objects[tubes[-1].name].matrix_world @ (TO_BLENDER @ (length * UP))
            error = (target - tip).length
            if name in hose_names:
                # Each run accumulates up to twelve interpolated rotations.
                hose_gap = max(hose_gap, error)
                assert error < 0.0005, ("crimp alignment", frame, name, error)
            else:
                gap = max(gap, error)
                assert error < 0.0005, ("pin alignment", frame, name, error)
        if assembly:
            check_assembly(keys, world, faces, lower, upper, frame)
        nearby = ((lower[left] <= upper[right]) & (lower[right] <= upper[left])).all(axis=1)
        for i in np.flatnonzero(nearby):
            a, b = tests[i]
            relative = objects[b].matrix_world.inverted() @ objects[a].matrix_world
            if surfaces[a].overlaps(surfaces[b], relative):
                collisions.setdefault((a, b), []).append(frame)

    if assembly:
        print(f"All links connected to keel in {len(frames)} poses")
    print(f"{len(objects)} meshes, heights {low:.5f} to {high:.3f} m")
    print(f"Largest keyed errors: pin {gap:.6f} m, hose {hose_gap:.6f} m, pad {slip:.6f} m")
    print(f"{len(pairs)} selected clearance pairs at {len(frames)} keyed poses")
    for (a, b), hits in collisions.items():
        print(
            f"{a} against {b} in {len(hits)} frames from t={hits[0] / FRAMES:.4f} to {hits[-1] / FRAMES:.4f}"
        )
    assert not collisions, "Exterior surfaces overlap"


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, default=HERE.parent / "docs/blender/vortex.blend")
    parser.add_argument(
        "--assembly", action="store_true", help="Also check each part for a physical path to the keel"
    )
    parser.add_argument("--motion", action="store_true", help="Check only the source equations")
    parser.add_argument("--ranges", action="store_true", help="Report each cylinder stroke in metres")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    model = mechanism(args.ranges)
    if not args.motion:
        geometry(args.source.resolve(), *model, assembly=args.assembly)
