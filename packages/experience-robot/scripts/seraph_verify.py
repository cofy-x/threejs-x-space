"""Verify SR-03 kinematics and selected swept volumes. See docs/blender/seraph.md."""

import sys
from itertools import combinations, product
from math import acos, atan2, isfinite, tau
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))

from forge import DURATION, FINISHES, FPS, TO_BLENDER, Rig, V, curves
from seraph import (
    ANKLE,
    BOGIE,
    CALF,
    FAN_ARM,
    FAN_PIN,
    HUMERUS,
    THIGH,
    ULNA,
    WING_ARM,
    build,
    knees,
    shoulders,
)
from seraph_parts import CABLE_LINKS, LINK_LENGTH

STEPS = FPS * DURATION["seraph"]
HERE = Path(__file__).resolve().parent
UP = V((0, 1, 0))
SPANS = {
    "forearm": HUMERUS,
    "hand": ULNA,
    "calf": THIGH,
    "foot": CALF,
    "wheel": BOGIE,
    "duct": FAN_ARM,
    "rotor": FAN_PIN,
    "chord": WING_ARM,
}


def motion():
    """Evaluate the unsimplified model at half-frame intervals in both directions."""
    rig = Rig("seraph", draft=True)
    pose = build(rig)
    links = rig.parts
    assert all(p.shapes for p in links.values())
    cylinders = []
    for k, case in links.items():
        if k.endswith("_case"):
            rod = links[k[:-4] + "rod"]
            # Count engagement inside the metal bore, excluding the dust seal.
            bore = max(v.y for mat, vs, *_ in case.shapes if mat != "rubber" for v in vs)
            shaft = max(-v.y for _, vs, *_ in rod.shapes for v in vs)
            cylinders.append((case, rod, bore + shaft))

    def at(t):
        pose(t)
        return tuple((*p.p, *p.q) for p in links.values())

    timeline, previous = [], {}
    peak, slip, overlap = 0.0, 0.0, 1.0
    steps = 2 * STEPS
    contact = {}
    turns = {"rotor_l": 0.0, "rotor_r": 0.0}
    for step in range(steps + 1):
        t = step / steps
        timeline.append(at(t))
        for k, p in links.items():
            assert all(isfinite(x) for x in (*p.p, *p.q)), (t, k, "invalid pose")
            if step:
                pos, q = previous[k]
                angle = 2 * acos(min(1.0, abs(p.q.dot(q))))
                assert (p.p - pos).length < 0.03, (t, k, "translation jump")
                if k in turns:
                    # Resolve the signed step even if a quaternion changes hemisphere.
                    delta = q.inverted() @ p.q
                    sign = 1 if k == "rotor_l" else -1
                    advance = sign * 2 * atan2(delta.y * (1 if delta.w >= 0 else -1), abs(delta.w))
                    assert -0.00001 < advance < 0.45, (t, k, "fan speed")
                    turns[k] += advance / tau
                else:
                    peak = max(peak, angle)
                    assert angle < 0.044, (t, k, "rotation jump", angle)
            previous[k] = (p.p.copy(), p.q.copy())

        for case, rod, reach in cylinders:
            span = rod.world() - case.world()
            for piece in (case, rod):
                axis = (piece.rotation @ UP).normalized()
                assert (axis * span.length - span).length < 0.00001, (t, piece.name)
            overlap = min(overlap, reach - span.length)

        if t <= 0.079:
            nose = links["nose_gear"].world((0, -0.813, 0))
            assert abs(nose.y - 0.155) < 0.00001, (t, "nose wheel")
        for s, side in ((1, "l"), (-1, "r")):
            for k, length in SPANS.items():
                p = links[k + "_" + side]
                assert abs((p.world() - p.parent.world()).length - length) < 0.00001, (t, p.name)
            if 0.13 <= t <= 0.81:
                assert (links["rotor_" + side].rotation @ UP).y > 0.998, (t, side, "fan tilt")
            if t <= 0.079:
                assert abs(links["wheel_" + side].world().y - 0.19) < 0.00001, (t, side, "bogie")
            if t > 0.74:
                sole = links["foot_" + side].world((0, -ANKLE, 0))
                assert sole.y >= -0.00001, (t, side, "premature contact")
                if sole.y < 0.00001:
                    contact.setdefault(side, t)
                if side in contact:
                    toe = links["toe_" + side].world((0, -0.13, 0.31))
                    slip = max(slip, (sole - V((s * 0.847, 0, s * 0.277))).length, abs(toe.y))

    assert 0.79 < contact["l"] < contact["r"] < 0.81, contact
    assert all(33 < n < 34 for n in turns.values()), turns
    assert abs(turns["rotor_l"] - turns["rotor_r"]) < 0.0001, turns
    assert overlap > 0.04 and slip < 0.00001, (overlap, slip)
    for step in reversed(range(steps + 1)):
        assert at(step / steps) == timeline[step], ("reverse", step)
    print(f"{steps + 1} poses in each direction, peak non-rotor step {peak:.5f} rad")
    print(f"Counter-rotating fans complete {turns['rotor_l']:.5f} turns each")
    print(f"{len(cylinders)} hydraulic pairs, minimum engagement {overlap:.4f} m")
    print(f"Contact at {contact}, maximum pad error {slip:.7f} m", flush=True)
    return links


def clearances(links):
    """Pairs that must not touch. Nested sockets and mating seals are excluded."""
    pairs = set()

    def check(group, others):
        pairs.update(tuple(sorted((a, b))) for a, b in product(group, others) if a != b)

    check(["head", "chin", "brow_l", "brow_r"], ["deck", "canopy", "keel"])
    check(["nose_gear"], ["keel", "deck", "head"])
    check(["neck"], ["deck", "keel"])
    check(["canopy"], ["deck"])
    check(["canopy_slide"], links)
    check(["bow_l", "shutter_l"], ["bow_r", "shutter_r"])
    for k in links:
        if k.endswith("_case"):
            check([k], [k[:-4] + "rod"])
    for side in ("l", "r"):

        def local(*names):
            return [name + "_" + side for name in names]

        rotor = "rotor_" + side
        inlet = ["duct_" + side, "cowl_" + side + "0", "cowl_" + side + "1"]
        vanes = [k for k in links if k.startswith(("quill_" + side, "slat_" + side))]
        check([rotor], inlet + local("pylon"))
        check(
            [rotor] + inlet,
            vanes
            + local(
                "fin",
                "chord",
                "spar",
                "fillet",
                "shoulder",
                "upper_arm",
                "forearm",
                "sensor",
                "sleeve",
                "bow",
                "shutter",
            )
            + ["head"],
        )
        pairs.update(combinations(sorted(vanes), 2))
        check(vanes, local("fillet", "fin", "heel_cowl", "gear", "wheel"))
        check(local("fillet"), local("spar", "fin", "heel_cowl", "gear", "wheel"))
        check(local("wheel"), local("foot", "toe", "heel_cowl", "greave", "calf"))
        check(local("gear"), local("heel_cowl", "greave", "calf", "toe"))
        check(local("sensor"), local("cheek", "spar", "carapace") + ["deck"])
        check(
            local("carapace"),
            local("spar")
            + [
                "deck",
                "elevate_" + side + "_case",
                "elevate_" + side + "_rod",
                "stride_" + side + "_case",
                "stride_" + side + "_rod",
            ],
        )
        # The deck has cutouts for the cockpit rails. At the wrists the
        # shafts and hinge pins run through open bores in both leaves.
        check(local("shoulder", "upper_arm", "sill", "chine"), ["deck"])
        check(local("sill", "yoke", "rack"), ["canopy"])
        check(local("sill"), local("chine", "sleeve"))
        check(local("sleeve"), local("chine", "rack", "hand"))
        check(local("hull"), local("scale"))
        check(local("bow"), local("shutter"))
        check(local("bow", "shutter"), local("sleeve", "rack"))
        check(local("hand"), local("rack"))
        slides = ["pawl_" + side + str(i) for i in (0, 1)]
        check(slides, local("sleeve", "forearm", "rack", "hand", "bow", "shutter"))
        bus = ["bus_" + side + str(i) for i in range(CABLE_LINKS)]
        hose = ["return_" + side + str(i) for i in range(CABLE_LINKS)]
        check(bus[1:], ["deck"])
        check(bus[:-1], local("upper_arm"))
        check(hose[:-1], local("calf"))
        check(
            bus,
            local("pylon", "sill")
            + [a + side + b for a in ("reach_", "sweep_") for b in ("_case", "_rod")],
        )
        check(
            hose, local("heel_cowl", "gear", "wheel") + ["knee_" + side + "_case", "knee_" + side + "_rod"]
        )
        digits = [[kind + "_" + side + str(i) for kind in ("finger", "pad")] for i in range(5)]
        for a, b in combinations(digits, 2):
            check(a, b)
        check(local("bow", "shutter"), sum(digits, []) + local("hand") + ["canopy", "head"])
    return sorted(pairs)


def guide_travel(objects, points):
    """Measure the shortest effective stroke of each guided slide in the saved model."""
    slides = {}

    def stations(key, material, center, axis, radius):
        # Isolate the two circular edges of a shaft or bore, including its
        # end lip. The keyed model uses local Blender axes in metres.
        data = objects[key].data
        vertices = {
            i
            for face in data.polygons
            if data.materials[face.material_index].name == material
            for i in face.vertices
        }
        offset = points[key][list(vertices)] - center
        distance = offset @ axis
        radial = np.linalg.norm(offset - np.outer(distance, axis), axis=1)
        rings = distance[abs(radial - radius) < 0.00001]
        assert len(rings) >= 20, (key, "missing guide edges")
        return rings

    def slide(key, start, direction, centers, metal, bore, shaft, limit):
        parent = objects[key].parent.name
        origin = TO_BLENDER @ V(start)
        axis = TO_BLENDER @ V(direction).normalized()
        reaches = []
        for point in centers:
            center = TO_BLENDER @ V(point)
            mouth = stations(parent, metal, origin + center, axis, bore).max()
            tail = stations(key, "chrome", center, axis, shaft).min()
            reaches.append(mouth - tail)
        slides[key] = origin, axis, min(reaches), limit

    for side in ("l", "r"):
        for i, sign in enumerate((1, -1)):
            centers = [(x, 0.092 + sign * 0.039, 0) for x in (-0.168, 0.168)]
            slide("pawl_" + side + str(i), (0, 0, 0), (0, 0, sign), centers, "accent", 0.026, 0.023, 0.024)
    slide(
        "canopy_slide",
        (0, 0.015, 0.45),
        (0, 0, 1),
        [(-0.232, 0, 0), (0.232, 0, 0)],
        "accent",
        0.046,
        0.041,
        0.067,
    )
    slide("neck", (0, 0.244, -0.158), (0, 1, 1), [(0, 0, 0)], "titanium", 0.039, 0.035, 0.018)
    return slides


def decoded_mounts(meshes, poses, palette):
    """Check the solids within a link that support its moving surfaces."""

    def stock(name, material):
        mesh = meshes[name]
        xyz = np.vstack([p for _, p in mesh.pieces])
        use = np.asarray(mesh.slots) == palette.index(material)
        return xyz, np.asarray(mesh.faces)[use], np.asarray(mesh.bits)[use]

    def fit(name, component, support, stations, radius=0.2):
        points, faces, bits = stock(name, component)
        _, base, mask = stock(name, support)
        # Group the contacts at each expected mounting position. The
        # centre cap of a duct must not count as either radial bearing.
        part = BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True)
        frame = BVHTree.FromPolygons(points.tolist(), base.tolist(), all_triangles=True)
        hits = part.overlap(frame)
        assert hits, (name, component, support, "no contacts")
        i, j = np.asarray(hits).T
        centers = points[faces[i]].mean(axis=1)
        distance = np.linalg.norm(centers[:, None, :] - stations, axis=2)
        nearest = np.argmin(distance, axis=1)
        near = distance.min(axis=1) < radius
        levels = np.zeros(len(stations), dtype=int)
        np.bitwise_or.at(levels, nearest[near], bits[i[near]] & mask[j[near]])
        assert np.all(levels == 7), (name, component, support, "unseated mount", levels)

    # Include all six optical stacks, even the two outer 9 mm cameras.
    eyes = [
        (s * x, y, 0.295 - 0.332 * x)
        for s in (-1, 1)
        for x, y in ((0.087, -0.006), (0.138, 0.012), (0.165, 0.029))
    ]
    fit("head", "lens", "eye", eyes, 0.015)
    fit("head", "eye", "black", eyes, 0.015)
    fit("head", "black", "titanium", eyes, 0.018)
    fit("head", "light", "steel", [(0, 0.186, 0.326)], 0.018)
    fit("power", "light", "iron", [(-0.099, 0.093, -0.231), (0.099, 0.093, -0.231)])

    for side, sign in (("l", 1), ("r", -1)):
        bow = "bow_" + side
        fit(bow, "lens", "titanium", [(-sign * 0.256, -1.044, -0.276)], 0.021)
        fit(bow, "titanium", "navy", [(-sign * 0.256, -1.001, -0.254)], 0.025)
        fit("hand_" + side, "light", "navy", [(0, -0.136, 0.096)])
        fit("heel_cowl_" + side, "tail", "titanium", [(0, -1.068, -0.093)])
        fit("toe_" + side, "led", "black", [(0, -0.021, 0.551)])
        fit("knee_" + side, "light", "black", [(-0.047, -0.017, 0.276), (0.047, -0.017, 0.276)])
        pads = [(s * 0.093, -0.438, -0.221 + 0.078 * i) for s in (-1, 1) for i in range(5)]
        fit("foot_" + side, "tread", "rubber", pads)
        roots = [(sign * 0.15 * np.cos(a), 0, 0.15 * np.sin(a)) for a in tau * np.arange(17) / 17]
        fit("rotor_" + side, "titanium", "black", roots)
        for metal in ("alloy", "carbon"):
            # Every third stator is a carbon vane.
            vanes = [
                (sign * (FAN_PIN + 0.125 * np.cos(a)), -0.157, 0.125 * np.sin(a))
                for i, a in enumerate(tau * np.arange(9) / 9)
                if metal == ("alloy" if i % 3 else "carbon")
            ]
            fit("duct_" + side, metal, "black", vanes)
        bearings = [(sign * FAN_PIN + s, 0, 0) for s in (-1, 1)]
        fit("duct_" + side, "black", "accent", bearings)
        fit("duct_" + side, "black", "iron", bearings)
        for part, finish in (("bow_", "paint"), ("shutter_", "panel")):
            lugs = [(-0.073, -0.09, 0), (0.073, -0.09, 0)]
            fit(part + side, "alloy", "steel", lugs)
            fit(part + side, "alloy", finish, lugs)

        # The three independent shells in a cowl sit on the duct ring.
        # Test each arc against the iron skin in the local duct frame.
        duct = "duct_" + side
        points, faces, bits = stock(duct, "iron")
        iron = BVHTree.FromPolygons(points.tolist(), faces.tolist(), all_triangles=True)
        inverse = np.linalg.inv(poses[:, meshes[duct].pieces[0][0]].astype(float))
        for i, sense in enumerate((1, -1)):
            cowl = "cowl_" + side + str(i)
            xyz, shell, levels = stock(cowl, "paint")
            centers = xyz[shell].mean(axis=1) * sense
            angle = np.arctan2(centers[:, 2], centers[:, 0] * sign)
            sector = np.floor(6 * angle / tau).astype(int)
            assert set(sector) == {0, 1, 2}, cowl
            shell = shell.tolist()
            transforms = inverse @ poses[:, meshes[cowl].pieces[0][0]]
            for k, m in enumerate(transforms):
                vertices = xyz @ m[:3, :3].T + m[:3, 3]
                skin = BVHTree.FromPolygons(vertices.tolist(), shell, all_triangles=True)
                hits = iron.overlap(skin)
                assert hits, (cowl, k, "detached cowl")
                a, b = np.asarray(hits).T
                seated = np.zeros(3, dtype=int)
                np.bitwise_or.at(seated, sector[b], bits[a] & levels[b])
                assert np.all(seated == 7), (cowl, k, "unseated sector", seated)


def decoded_guides(meshes, poses):
    """Prove a seated shaft in each running fit before joining its two links."""
    palette = list(FINISHES["all"] | FINISHES["seraph"])
    connections, seats = set(), []
    zero = (0, 0, 0)

    def wall(name, axis, center, metal, radius, sides=0, positive=False):
        # Use the decoded vertices referenced by the indices. Testing all
        # positions alone would miss a bore bridged by motion simplification.
        mesh = meshes[name]
        xyz = np.vstack([p for _, p in mesh.pieces]) - center
        depth = xyz @ axis
        spoke = xyz - np.outer(depth, axis)
        r = np.linalg.norm(spoke, axis=1)
        # Position rounding to 1/16384 m moves a point by up to 53 microns.
        valid = np.min(abs(r[:, None] - radius), axis=1) < 0.00006
        if positive:  # One of the two outboard canopy trunnions.
            valid &= depth > 0
        triangles = np.asarray(mesh.faces)
        select = (np.asarray(mesh.slots) == palette.index(metal)) & valid[triangles].all(axis=1)
        select &= np.ptp(depth[triangles], axis=1) > 0.00012  # Omit end caps.
        faces, bits = triangles[select], np.asarray(mesh.bits)[select]
        assert len(faces), (name, metal, "missing wall")
        if sides:
            assert len(faces) == 2 * sides and np.all(bits == 7), (name, metal, "changed bore")
        # Both rims must surround the axis in each index stream. Between
        # them, shared diagonals must occur twice so the wall has no tears.
        split = (depth[faces].min() + depth[faces].max()) / 2
        end = depth > split
        x = np.cross(axis, np.eye(3)[abs(axis).argmin()])
        angle = np.arctan2(spoke @ np.cross(axis, x), spoke @ x)
        for level in (1, 2, 4):
            active = faces[(bits & level) != 0]
            edges = np.sort(active[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2), axis=1)
            between = end[edges[:, 0]] != end[edges[:, 1]]
            _, counts = np.unique(edges[between], axis=0, return_counts=True)
            assert len(counts) == len(active) and np.all(counts == 2), (name, level, "open wall")
            for upper in (False, True):
                rim = edges[~between & (end[edges[:, 0]] == upper)]
                ids = np.unique(rim)
                assert len(ids) == len(rim) >= 3, (name, level, "missing ring")
                ids = ids[np.argsort(angle[ids])]
                arc = np.diff(angle[ids], append=angle[ids[0]] + tau)
                assert arc.max() < tau / 2, (name, level, "ring misses axis")
                pairs = np.sort(np.stack((ids, np.roll(ids, 1)), axis=1), axis=1)
                assert set(map(tuple, rim)) == set(map(tuple, pairs)), (name, level, "open ring")

        ids = np.unique(faces)
        # The shortest span covered around the entire circumference.
        lo, hi = depth[ids[~end[ids]]].max(), depth[ids[end[ids]]].min()
        if not sides:
            return lo, hi, None, r[ids].max()
        # Conservative inscribed radius, including the widest polygon
        # chord. The rotor journal is tapered, so use the smaller end.
        phi = angle[faces]
        widest = np.arccos(np.cos(phi - np.roll(phi, 1, axis=1))).max()
        assert widest < tau / 4, (name, "collapsed bore")
        return lo, hi, r[ids].min() * np.cos(widest / 2), r[ids].max()

    def check(parent, child, direction, bore, shaft, minimum, *, slide=False, lip=False, half=False):
        sleeve, pin = (parent, child) if slide else (child, parent)
        axis = np.asarray(direction) / np.linalg.norm(direction)
        lo, hi, inside, _ = wall(sleeve, axis, *bore, positive=half)
        if lip:
            # The gold end lip must overlap the titanium tube.
            mouth, tip, radius, _ = wall(sleeve, axis, bore[0], "accent", *bore[2:])
            assert lo < mouth < hi < tip, (sleeve, "separated lip")
            hi, inside = tip, min(inside, radius)
        tail, tip, _, outside = wall(pin, axis, *shaft)

        def frame(key, origin):
            first = meshes[key].pieces[0][0]
            for index, _ in meshes[key].pieces[1:]:
                assert np.array_equal(poses[:, index], poses[:, first]), (key, "split transform")
            m = poses[:, first].astype(float)
            rotation = m[:, :3, :3]
            assert np.max(abs(rotation.transpose(0, 2, 1) @ rotation - np.eye(3))) < 0.00001, key
            return rotation @ origin + m[:, :3, 3], rotation @ axis

        center, along = frame(sleeve, bore[0])
        base, forward = frame(pin, shaft[0])
        assert np.linalg.norm(forward - along, axis=1).max() < 0.00001, (child, "tilted axis")
        if not slide:
            assert np.linalg.norm(base - center, axis=1).max() < 0.00001, (child, "offset hinge")
        ends = (base - center)[:, None, :] + forward[:, None, :] * np.array([[tail], [tip]])
        depth = np.sum(ends * along[:, None, :], axis=2)
        miss = np.linalg.norm(ends - depth[..., None] * along[:, None, :], axis=2).max()
        reach = (np.minimum(hi, depth[:, 1]) - np.maximum(lo, depth[:, 0])).min()
        gap = inside - outside - miss
        assert miss < 0.00001 and gap > 0.002, (parent, child, "eccentric guide", miss, gap)
        assert reach > minimum, (parent, child, "disengaged guide", reach)
        seats.append((reach, gap, miss))
        connections.add((parent, child))

    # Each bore is (local centre, finish, radius, side count). Shaft
    # tessellation may vary by LOD. Dimensions and stroke limits are metres.
    diagonal = (0, 1, 1)
    shoulder = (0, 0.244, -0.158)
    check(
        "deck",
        "neck",
        diagonal,
        (shoulder, "titanium", 0.039, 18),
        (zero, "chrome", 0.035),
        0.018,
        slide=True,
    )
    # The head lift guard briefly overlaps the outside of the deck guide.
    # It retracts clear, so only check the radial fit of these two walls.
    axis = np.asarray(diagonal) / np.linalg.norm(diagonal)
    _, _, inside, _ = wall("neck", axis, zero, "navy", 0.054, 18)
    _, _, _, outside = wall("deck", axis, shoulder, "titanium", 0.049, 18)
    assert inside - outside > 0.004, "neck guard clearance"
    for side, sign in (("l", 1), ("r", -1)):
        x = sign * 0.232
        check(
            "deck",
            "canopy_slide",
            (0, 0, 1),
            ((x, 0.015, 0), "titanium", 0.046, 16),
            ((x, 0, 0), "chrome", 0.041),
            0.067,
            slide=True,
            lip=True,
        )
        check(
            "canopy_slide",
            "canopy",
            (sign, 0, 0),
            (zero, "accent", 0.044, 16),
            (zero, "titanium", 0.039),
            0.063,
            half=True,
        )
        check(
            "duct_" + side,
            "rotor_" + side,
            (0, 1, 0),
            (zero, "black", (0.051, 0.061), 36),
            ((sign * FAN_PIN, 0, 0), "chrome", 0.043),
            0.153,
        )
        for i, (part, sense, limit) in enumerate((("bow_", 1, 0.058), ("shutter_", -1, 0.025))):
            pawl = "pawl_" + side + str(i)
            for x in (-0.168, 0.168):
                center = (x, 0.092 + sense * 0.039, 0)
                check(
                    "rack_" + side,
                    pawl,
                    (0, 0, sense),
                    (center, "titanium", 0.026, 12),
                    (center, "chrome", 0.023),
                    limit,
                    slide=True,
                    lip=True,
                )
            check(
                pawl, part + side, (1, 0, 0), (zero, "steel", 0.024, 20), (zero, "titanium", 0.020), 0.189
            )
    engagement, gap, miss = np.array(seats).T * 1000
    decoded_mounts(meshes, poses, palette)
    print(
        f"{len(seats)} guides on {len(connections)} link pairs, minimum engagement {min(engagement):.3f} mm, "
        f"radial margin {min(gap):.3f} mm, peak axis error {max(miss):.6f} mm",
        flush=True,
    )
    return sorted(connections)


def check_returns(key, mesh, points):
    # The roots are slotted. The inner and outer sides of each painted
    # leaf must not fold through one another on either side of a slot.
    material = "paint" if key.startswith("bow_") else "panel"
    faces = [
        tuple(t.vertices) for t in mesh.loop_triangles if mesh.materials[t.material_index].name == material
    ]
    tree = BVHTree.FromPolygons(points.tolist(), faces, all_triangles=True)
    for a, b in tree.overlap(tree):
        assert not set(faces[a]).isdisjoint(faces[b]), (key, "crossed return", a, b)


def geometry(path, links):
    """Check the keyed source, including bevels and the actual contact patches."""
    bpy.ops.wm.open_mainfile(filepath=str(path))
    assert not bpy.utils.blend_paths(), "Machine must travel without external dependencies"
    scene = bpy.context.scene
    assert scene["machine"] == "seraph" and not scene["draft"]
    assert scene.frame_end - scene.frame_start == STEPS
    objects = {o.name: o for o in scene.objects if o.type == "MESH"}
    assert set(objects) == set(links), "Source and generator disagree on part names"
    pairs = clearances(links)
    used = {k for pair in pairs for k in pair}
    points, vertices, triangles = {}, {}, {}
    for k, obj in objects.items():
        assert not obj.hide_render and all(v == 1 for v in obj.scale), k
        assert (obj.parent.name if obj.parent else None) == (
            links[k].parent.name if links[k].parent else None
        ), k
        assert all(c.data_path in ("rotation_quaternion", "location") for c in curves(obj))
        mesh = obj.data
        assert "Metres" in mesh.uv_layers and all(a in mesh.attributes for a in ("machined", "micro"))
        # The thin windscreen is drawn on both sides. Only its gasket edge is open.
        bm = bmesh.new()
        bm.from_mesh(mesh)
        for edge in bm.edges:
            if edge.is_contiguous:
                continue
            assert k == "canopy" and edge.is_boundary, (k, "open seam")
            assert mesh.materials[edge.link_faces[0].material_index].name == "glass", k
        bm.free()
        points[k] = np.empty((len(mesh.vertices), 3), dtype=np.float32)
        mesh.vertices.foreach_get("co", points[k].ravel())
        # Bevels on the narrow nose and palm trims still need to survive
        # export_machine.py's 1/16384 metre position grid.
        ids = np.empty((len(mesh.loop_triangles), 3), dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", ids.ravel())
        grid = np.rint(points[k] * 16384).astype(np.int64)
        for data in (points[k], grid):
            a, b, c = data[ids].transpose(1, 0, 2)
            assert np.all(np.any(np.cross(b - a, c - a) != 0, axis=1)), (k, "collapsed bevel")
        if k.startswith(("bow_", "shutter_")):
            check_returns(k, mesh, points[k])
        if k in used:
            vertices[k] = [v.co.copy() for v in mesh.vertices]
            triangles[k] = ids.tolist()

    slides = guide_travel(objects, points)
    engagement = dict.fromkeys(slides, 1.0)
    low, high, gap = 1, 0, 0
    hose_tip = TO_BLENDER @ (LINK_LENGTH * UP)
    for frame in range(scene.frame_start, scene.frame_end + 1):
        scene.frame_set(frame)
        trees, boxes = {}, {}
        for name, (origin, axis, reach, limit) in slides.items():
            slide = objects[name]
            shift = slide.location - origin
            depth = shift.dot(axis)
            assert (shift - depth * axis).length < 0.00001, (frame, name, "off-axis guide")
            assert abs(slide.rotation_quaternion.w) > 0.99999, (frame, name, "rotated guide")
            engagement[name] = min(engagement[name], reach - depth)
            assert engagement[name] > limit, (frame, name, "disengaged slide", engagement[name])
        for name in ("canopy", "bow_l", "bow_r", "shutter_l", "shutter_r"):
            hinge = objects[name]
            assert hinge.location.length < 0.00001, (frame, name, "offset hinge")
            q = hinge.rotation_quaternion
            assert abs(q.y) + abs(q.z) < 0.00001, (frame, name, "off-axis hinge")
        for s, side in ((1, "l"), (-1, "r")):
            for name, part, socket in (
                ("bus_", "upper_arm_", shoulders(s)[1]),
                ("return_", "calf_", knees(s)[1]),
            ):
                tip = objects[name + side + str(CABLE_LINKS - 1)].matrix_world @ hose_tip
                lug = objects[part + side].matrix_world @ (TO_BLENDER @ V(socket))
                gap = max(gap, (tip - lug).length)
                assert gap < 0.001, (frame, name, "hose tip error", gap)

        def tree(key):
            if key not in trees:
                transform = objects[key].matrix_world
                world = [transform @ v for v in vertices[key]]
                trees[key] = BVHTree.FromPolygons(world, triangles[key], all_triangles=True)
            return trees[key]

        for k, obj in objects.items():
            # The Blender scene is Z-up. Project vertices onto each world axis.
            m = np.asarray(obj.matrix_world, dtype=np.float32)
            z = points[k] @ m[2, :3] + m[2, 3]
            low, high = min(low, z.min()), max(high, z.max())
            assert z.min() >= -0.001, (frame, k, "below deck", z.min())
            if frame == scene.frame_start and k in ("nose_gear", "wheel_l", "wheel_r"):
                assert abs(z.min()) < 0.0001, (k, "wheel clearance", z.min())
            if frame >= scene.frame_start + 0.81 * STEPS and k in ("foot_l", "foot_r", "toe_l", "toe_r"):
                assert abs(z.min()) < 0.001, (frame, k, "sole clearance", z.min())
            if k in used:
                x, y = (points[k] @ m[i, :3] + m[i, 3] for i in (0, 1))
                boxes[k] = [(v.min(), v.max()) for v in (x, y, z)]
        for a, b in pairs:
            if any(u[1] < v[0] or u[0] > v[1] for u, v in zip(boxes[a], boxes[b])):
                continue
            assert not tree(a).overlap(tree(b)), ("collision", frame, a, b)
    print(f"{len(pairs)} clearance pairs at {STEPS + 1} keyed poses, heights {low:.5f} to {high:.3f} m")
    print(f"Largest keyed hose tip error {gap:.7f} m")
    for name, depth in engagement.items():
        print(f"Minimum keyed engagement of {name} is {depth:.4f} m")


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    model = motion()
    if args != ["--motion"]:
        blend = Path(args[0]).resolve() if args else HERE.parent / "docs/blender/seraph.blend"
        geometry(blend, model)
