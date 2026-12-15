"""Check the ONYX mechanism in isolation with Blender. See docs/blender/onyx.md."""

import argparse
import sys
from itertools import product
from math import acos, atan2, hypot, pi
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent))

from forge import DURATION, FINISHES, FPS, FROM_BLENDER, TO_BLENDER, Rig, V, curves
from onyx import build
from onyx_head import FERRULE, LEAD
from onyx_legs import SILL_PIN, SILL_STAGE, sill_pivots
from onyx_motion import ADVANCE, FORE, HIND, HUB, LINKS, PAD, STEP, STRIDE
from onyx_wheel import (
    DRIVE_SEAT,
    FORK_SEAT,
    PISTON,
    RODS,
    SLEEVE,
    SPINDLE,
    SPINDLE_RADIUS,
    STOCK,
    radial,
)

HERE = Path(__file__).resolve().parent
FRAMES = FPS * DURATION["onyx"]


def support_margin(pads, center):
    """Signed distance to the nearest edge of a three-pad support triangle."""
    distances = []
    for i, a in enumerate(pads):
        b, c = pads[(i + 1) % 3], pads[(i + 2) % 3]
        normal = V((b.z - a.z, 0, a.x - b.x)).normalized()
        if normal.dot(c - a) < 0:
            normal.negate()
        distances.append(normal.dot(center - a))
    return min(distances)


def guide_fit(key, world, tolerance):
    """Measure engagement in the bearing frames before and after key compression."""
    side = 1 if key.endswith("l") else -1
    end = 1 if key.startswith("f") else -1
    width = HUB[end][2]
    spindle = world("spindle_" + key)
    rotor = world("drive_" + key).inverted() @ spindle
    seat = world("cap_" + key).inverted() @ spindle
    offset = seat.inverted().translation
    miss = hypot(offset.y, offset.z)
    axis = seat.to_3x3().col[0]
    tilt = hypot(axis.y, axis.z)
    assert miss < tolerance and axis.x > 0.98, (key, "off-axis hub")
    assert (rotor.to_3x3().col[0] - V((1, 0, 0))).length < tolerance, (key, "tilted spindle")
    assert hypot(rotor.translation.y, rotor.translation.z) < tolerance, (key, "rotor")
    # Include the witness bands and the 2 mm end chamfers. The seal is
    # 26 mm from the rocking centre, so tilt offsets the shaft at its lip.
    assert (SPINDLE_RADIUS + miss + 0.026 * tilt) / axis.x < 0.033, (key, "seal")
    root = rotor @ V((0.002 * side, 0, 0))
    tip = seat @ V((side * (width + SPINDLE - 0.002), 0, 0))
    inside = width + DRIVE_SEAT - side * root.x
    outside = FORK_SEAT + side * tip.x - SPINDLE_RADIUS * tilt
    assert side * root.x > 0.008 and side * tip.x + SPINDLE_RADIUS * tilt < 0.09, (key, "end stop")

    pivot, pin = sill_pivots(side, end)
    guide = world("sill_guide_" + key)
    slide = world("sill_slide_" + key)
    travel = guide.inverted() @ slide
    error = max(
        (world("lower_" + key) @ pivot - guide.translation).length,
        (world("sill_" + key) @ pin - slide.translation).length,
        hypot(travel.translation.x, travel.translation.z),
    )
    assert error < tolerance, (key, "sill anchor", error)
    assert (travel.to_3x3().col[1] - V((0, 1, 0))).length < tolerance, (key, "tilted slide")
    opening = -travel.translation.y
    return min(inside, outside), 2 * SILL_STAGE - opening, opening - SILL_STAGE - SILL_PIN, error


def decoded_guides(meshes, poses):
    """Test the actual Three.js transforms and both halves of the lamp rocker."""
    indices = {key: mesh.pieces[0][0] for key, mesh in meshes.items()}
    palette = list(FINISHES["all"] | FINISHES["onyx"])
    seats = {palette.index(m) for m in ("black", "titanium", "iron", "steel", "alloy", "chrome")}
    journal = palette.index("titanium")
    chain = ("front_arch", "lamp_rail", "lamp_cradle", "day_lamp")
    # The arms on each side have identical keys and share a link. Each arm
    # needs its own support at both ends in every index stream.
    sides = {}
    for name in chain[1:3]:
        mesh = meshes[name]
        xyz = np.vstack([points for _, points in mesh.pieces])
        left = xyz[np.asarray(mesh.faces), 0] > 0
        assert np.all(left == left[:, :1]), (name, "crossed centreline")
        sides[name] = left[:, 0].astype(int).tolist()

    def world(name):
        return Matrix(pose[indices[name]].tolist())

    shaft, engagement, reserve, drift = 1, 1, 1, 0
    for i, pose in enumerate(poses):
        for key in STRIDE:
            depth, reach, remaining, error = guide_fit(key, world, 0.0003)
            shaft = min(shaft, depth)
            engagement = min(engagement, reach)
            reserve = min(reserve, remaining)
            drift = max(drift, error)
            # The shoulder or hip journal must meet the frame or ventral
            # slide directly. A passing hose can also brush the carriage.
            bearing = meshes["carriage_" + key]
            frame = meshes["frame_bow4" if key.startswith("f") else "frame_stern4"]
            bearing.place(pose)
            frame.place(pose)
            contact = 0
            for x, y in bearing.bounds_tree().overlap(frame.bounds_tree()):
                if bearing.slots[x] == journal and frame.slots[y] in seats:
                    contact |= bearing.bits[x] & frame.bits[y]
            assert contact == 7, (i, key, "unsupported journal", contact)
        for name in chain:
            meshes[name].place(pose)
        for a, b in zip(chain, chain[1:]):
            first, second = meshes[a], meshes[b]
            bits = [0, 0]
            for x, y in first.bounds_tree().overlap(second.bounds_tree()):
                side = sides[a][x] if a in sides else sides[b][y]
                if b in sides:
                    assert side == sides[b][y], (i, a, b, "crossed arms")
                bits[side] |= first.bits[x] & second.bits[y]
            assert bits == [7, 7], (i, a, b, "detached rocker", bits)
    assert shaft > 0.012 and engagement > 0.039 and reserve > 0.005, (shaft, engagement, reserve)
    print(
        f"ONYX spindle engagement {shaft * 1000:.2f} mm, sill engagement {engagement * 1000:.2f} mm, "
        f"retraction reserve {reserve * 1000:.2f} mm, anchor error {drift * 1000:.2f} mm"
    )
    # All sliding fits also have direct surface contact in every stream.
    return []


def verify():
    # Sample twice per key interval to catch mid-stroke gaps. No files are written.
    rig = Rig("onyx", draft=True)
    pose = build(rig)
    parts = rig.parts
    steps = 2 * FRAMES
    keyed = []
    previous, lifted = {}, []
    margin, overlap, reach = 1, 1, 1
    shaft, guide, reserve = 1, 1, 1
    peak, slip, pin_gap = 0, 0, 0

    def world(name):
        link = parts[name]
        return Matrix.LocRotScale(link.world(), link.rotation, None)

    for step in range(steps + 1):
        t = step / steps
        pose(t)
        if step % 2 == 0:
            keyed.append([(TO_BLENDER @ p.p, TO_BLENDER @ p.q @ FROM_BLENDER) for p in parts.values()])
        for name, part in parts.items():
            if name in previous:
                angle = 2 * acos(min(1, abs(part.q.dot(previous[name]))))
                peak = max(peak, angle)
                assert angle < 0.15, (t, name, "abrupt local rotation", angle)
            previous[name] = part.q.copy()

        loaded = []
        for key, (start, stop, destination) in STRIDE.items():
            fore = key.startswith("f")
            end = 1 if fore else -1
            side = 1 if key.endswith("l") else -1
            chain = [parts[k + key].world() for k in ("upper_", "lower_", "heel_", "paw_")]
            a, b, c = FORE if fore else HIND
            for u, v, length in zip(chain, chain[1:], (a, b, c)):
                assert abs((v - u).length - length) < 0.00001, (t, key, "link length")
            reach = min(reach, a + b - (chain[2] - chain[0]).length)
            pad = chain[-1]
            if start < t < stop:
                if key not in lifted:
                    lifted.append(key)
                assert pad.y >= PAD - 0.00001, (t, key, "paw below ground")
            elif t >= (0.211 if fore else 0.241):
                loaded.append(pad)
                x = (0.334 if fore else 0.322) - (0.101 if t >= stop else 0)
                z = destination + ADVANCE if t >= stop else (0.696 if fore else -0.607)
                slip = max(slip, (pad - V((side * x, PAD, z))).length)
                for digit in range(4):
                    toe = parts["toe_" + key + str(digit)]
                    assert abs(toe.world((0, -PAD, 0.077)).y) < 0.00001, (t, key, "toe contact")

            # Each outer tread hinge has its pin near the road surface.
            # The four remaining hinges sit on the inside of the rim.
            radius, z0, width = HUB[end]
            drive = parts["drive_" + key]
            if t < 0.241:
                assert abs(drive.world().y - radius) < 0.00001, (t, key, "wheel support")
            if t <= 0.303:
                direction = drive.rotation @ V((0, 1, 0))
                arc = radius * atan2(direction.z, direction.y)
                assert abs(arc - (drive.world().z - z0)) < 0.00001, (t, key, "rolling")
            for i in range(6):
                r = radius - (0.005 if i in (1, 4) else 0.09)
                pin = radial(side * 0.5 * width, r, (i + 0.5) * pi / 3)
                u = parts[f"rim_{key}{i}"].world(pin)
                v = parts[f"rim_{key}{(i + 1) % 6}"].world(pin)
                pin_gap = max(pin_gap, (v - u).length)

            ram = parts["rod_" + key]
            pin = parts["lower_" + key].world((0.058 * side, -0.117, 0.108 * end))
            assert (ram.world() - pin).length < 0.00001, (t, key, "floating damper")
            cap = parts["cap_" + key]
            depth, engagement, remaining, error = guide_fit(key, world, 0.00001)
            shaft = min(shaft, depth)
            guide = min(guide, engagement)
            reserve = min(reserve, remaining)
            pin_gap = max(pin_gap, error)
            # Bore length plus the reach of the nested rod, less its displacement.
            overlap = min(
                overlap,
                0.121 + parts["seal_" + key].p.y,
                0.231 + ram.p.y,
                STOCK + 0.034 + parts["sleeve_" + key].p.y,
                SLEEVE + 0.035 + parts["piston_" + key].p.y,
                PISTON + RODS + cap.p.y,
                0.262 - abs(parts["cross_" + key].p.x),
                0.542 - abs(parts["rail_" + key].p.x),
            )

        # The running light pivots about a crosspin 58 mm behind its centre.
        # The rail remains inside its two sleeves even at full extension.
        for x in (-0.18, 0, 0.18):
            journal = parts["lamp_cradle"].world((x, 0.121, 0.167))
            socket = parts["day_lamp"].world((x, 0, -0.058))
            pin_gap = max(pin_gap, (journal - socket).length)
        z = parts["lamp_rail"].p.z
        overlap = min(
            overlap,
            0.157 + parts["neck_collar"].p.y,
            0.152 + parts["neck_slide"].p.y,
            min(0.327, z + 0.013) - max(0.002, z - 0.053),
        )
        for side, label in ((1, "left"), (-1, "right")):
            plug = parts["neck_slide"].world((side * FERRULE, -0.184, 0.034))
            outlet = parts["loom_" + label + "5"].world((0, -LEAD, 0))
            assert (plug - outlet).length < 0.00001, (t, label, "neck harness")
            swivel = parts["riser_" + label].world((side * 0.053, 0.286, 0))
            grip = parts["handle_" + label].world()
            assert (swivel - grip).length < 0.00001, (t, label, "steering swivel")
            # The cross-slide carries the vertical guides beyond the mudguard.
            slide = parts["tail_guide_" + label].p
            lift = parts["tail_lamp_" + label].p
            assert max(abs(slide.y), abs(slide.z), abs(lift.x), abs(lift.z)) < 0.00001, (t, label, "rail")
            x = side * slide.x
            overlap = min(
                overlap,
                min(0.211, x + 0.24) - max(0.121, x + 0.039),
                min(0.302, lift.y + 0.356) - max(0.177, lift.y + 0.182),
            )
        if t >= 0.241:
            assert len(loaded) >= 3, (t, "missing support")
        if len(loaded) == 3:
            margin = min(margin, support_margin(loaded, parts["frame_bow0"].world()))
        for i in range(2, LINKS + 1):
            relative = parts[f"fender_{i}"].p
            assert max(abs(relative.x), abs(relative.y)) < 0.00001, (t, i, "tail alignment")
            assert STEP - 0.00001 <= -relative.z <= STEP * 1.151, (t, i, "tail reach")

    assert lifted == ["hl", "fl", "hr", "fr"], lifted
    assert min(overlap, reach) > 0.001, (overlap, reach)
    assert shaft > 0.012 and guide > 0.039 and reserve > 0.005, (shaft, guide, reserve)
    assert margin >= -0.0001, ("frame outside stance triangle", margin)
    assert max(slip, pin_gap) < 0.00001, (slip, pin_gap)
    print(f"ONYX passed {steps + 1} samples on {len(parts)} links")
    print(f"Pad drift {slip * 1000:.4f} mm, hinge error {pin_gap * 1000:.4f} mm")
    print(f"Minimum overlap {overlap * 1000:.2f} mm, reach reserve {reach * 1000:.2f} mm")
    print(
        f"Spindle engagement {shaft * 1000:.2f} mm, sill engagement {guide * 1000:.2f} mm, "
        f"retraction reserve {reserve * 1000:.2f} mm"
    )
    print(
        f"Minimum support margin {margin * 1000:.2f} mm, maximum half-frame rotation {peak * 180 / pi:.2f}°"
    )
    return parts, keyed


def clearance_pairs(parts):
    """Select exterior surfaces and the bearings that must stay engaged."""

    def matching(*prefixes):
        return [key for key in parts if key.startswith(prefixes)]

    pairs = set()
    bearings = set()

    def compare(a, b):
        pairs.update(tuple(sorted((x, y))) for x, y in product(a, b) if x != y)

    def connect(*links):
        bearings.update(tuple(sorted(pair)) for pair in zip(links, links[1:]))

    head = matching("head", "nose", "cheek_", "lamp_left", "lamp_right", "jaw")
    glass = matching("windscreen", "flyscreen")
    tail = matching("fender_")
    blades = []
    for key in STRIDE:
        wheel = matching("rim_" + key, "spoke_" + key, "drive_" + key)
        # A panel can brush a neighbouring plate or a tyre half can touch
        # its opposite number. Check the intended path back to the frame.
        frame = "frame_bow" if key.startswith("f") else "frame_stern"
        spindle = "spindle_" + key
        hub = "drive_" + key
        stages = ["fork_" + key, "sleeve_" + key, "piston_" + key]
        connect(
            frame + "1",
            "guide_" + key,
            "cross_" + key,
            "rail_" + key,
            *stages,
            "cap_" + key,
            spindle,
            hub,
        )
        compare([spindle], parts)
        compare([hub], stages + ["cap_" + key])
        spokes = matching("spoke_" + key)
        compare(spokes, spokes)
        for i in range(6):
            connect(hub, f"spoke_{key}{i}", f"rim_{key}{i}")

        guides = ["sill_guide_" + key, "sill_slide_" + key]
        seats = ["lower_" + key, "sill_" + key]
        connect(frame + "4", "carriage_" + key, "upper_" + key, seats[0], *guides, seats[1])
        compare(guides, [k for k in parts if k not in seats])

        # Four leaves fan out on separate lanes of the axle pin.
        shrouds = [kind + key for kind in ("cowl_lower_", "cowl_upper_", "scoop_lower_", "scoop_upper_")]
        blades.extend(shrouds)
        compare(shrouds, shrouds)
        segments = ("heel_", "paw_", "lower_", "upper_", "toe_")
        limb = matching(*(prefix + key for prefix in segments)) + shrouds
        compare(wheel, limb)
        compare(matching("toe_" + key), ["scoop_lower_" + key, "cowl_lower_" + key])
        if key.startswith("f"):
            compare(wheel, head + glass + matching("handle_", "mirror_", "steering"))
            compare(limb, head)
        else:
            compare(wheel + limb, tail)
    compare(matching("handle_"), head + glass)

    # Check each moving light, including its moving carrier, against the
    # entire assembly. Its parent holds the sliding sleeve or hinge pin.
    lamps = matching("tail_lamp_", "tail_guide_", "day_lamp", "lamp_cradle", "lamp_rail")
    compare(lamps, parts)
    for key in lamps + blades:
        connect(key, parts[key].parent.name)
    for name in matching("saddle_"):
        connect(name, parts[name].parent.name)
    connect("frame_bow4", "footing", "front_arch")
    return sorted(pairs - bearings), sorted(bearings)


def surface(obj):
    """Check closed solid islands before and after rounding positions for export."""
    mesh = obj.data
    assert "Metres" in mesh.uv_layers and all(k in mesh.attributes for k in ("machined", "micro")), obj.name
    bm = bmesh.new()
    try:
        bm.from_mesh(mesh)
        assert all(e.is_contiguous for e in bm.edges), (obj.name, "open or reversed edge")
        assert all(v.link_faces for v in bm.verts), (obj.name, "loose vertex")
    finally:
        bm.free()
    xyz = np.empty((len(mesh.vertices), 3), dtype=np.float32)
    mesh.vertices.foreach_get("co", xyz.ravel())
    faces = np.empty((len(mesh.loop_triangles), 3), dtype=np.int32)
    mesh.loop_triangles.foreach_get("vertices", faces.ravel())
    assert len(faces) and np.isfinite(xyz).all(), obj.name
    for points in (xyz, np.rint(xyz * 16384).astype(np.int64)):
        a, b, c = points[faces].transpose(1, 0, 2)
        assert np.all(np.any(np.cross(b - a, c - a), axis=1)), (obj.name, "collapsed triangle")
    return xyz, faces.tolist()


def geometry(source, parts, keyed):
    """Read back the saved rig, including bevels and simplified animation curves."""
    bpy.ops.wm.open_mainfile(filepath=str(source))
    scene = bpy.context.scene
    assert scene["machine"] == "onyx" and not scene["draft"] and not bpy.utils.blend_paths()
    assert (scene.frame_start, scene.frame_end, scene.render.fps) == (1, FRAMES + 1, FPS)
    objects = {obj.name: obj for obj in scene.objects if obj.type == "MESH"}
    assert set(objects) == set(parts), set(objects) ^ set(parts)
    pairs, bearings = clearance_pairs(parts)
    contact_parts = {name for pair in bearings for name in pair}
    local, faces, structural = {}, {}, {}
    for name, part in parts.items():
        obj = objects[name]
        assert obj.parent == (objects[part.parent.name] if part.parent else None), name
        assert not obj.hide_render and obj.scale[:] == (1, 1, 1), name
        assert all(c.data_path in ("location", "rotation_quaternion") for c in curves(obj)), name
        local[name], faces[name] = surface(obj)
        if name in contact_parts:
            # A tiny fitting may be omitted at distance. Each joint must
            # still touch when the exporter removes the micro faces.
            micro = obj.data.attributes["micro"].data
            structural[name] = [
                face
                for face, tri in zip(faces[name], obj.data.loop_triangles)
                if not micro[tri.polygon_index].value
            ]
            assert structural[name], (name, "missing bearing surface")

    floor, peak = 1.0, 0.0
    for frame, pose in enumerate(keyed, 1):
        scene.frame_set(frame)
        world, low, high, trees = {}, {}, {}, {}
        for name, (position, rotation) in zip(parts, pose):
            obj = objects[name]
            # Bound the error introduced by Forge's key reduction.
            assert (obj.location - position).length < 0.00013, (frame, name, "keyed position")
            q = obj.rotation_quaternion.normalized()
            if q.dot(rotation) < 0:
                q.negate()
            assert (q - rotation).magnitude < 0.0002, (frame, name, "keyed rotation")
            m = np.asarray(obj.matrix_world, dtype=np.float32)
            points = local[name] @ m[:3, :3].T + m[:3, 3]
            world[name] = points
            low[name], high[name] = points.min(0).tolist(), points.max(0).tolist()
            floor, peak = min(floor, low[name][2]), max(peak, high[name][2])
            assert low[name][2] >= -0.001, (frame, name, "below ground", low[name][2])

        # Most pairs are far apart. Reuse triangle trees for the few parts
        # whose world-space bounds overlap during this frame.
        def tree(name, coarse=False):
            key = name, coarse
            if key not in trees:
                triangles = structural[name] if coarse else faces[name]
                trees[key] = BVHTree.FromPolygons(world[name].tolist(), triangles, all_triangles=True)
            return trees[key]

        for a, b in pairs:
            if any(x > y or u < v for x, y, u, v in zip(low[a], high[b], high[a], low[b])):
                continue
            assert not tree(a).overlap(tree(b)), (frame, a, b, "exterior contact")
        for a, b in bearings:
            hits = tree(a, True).overlap(tree(b, True))
            assert hits, (frame, a, b, "detached bearing")
            # The two sides share keys. Verify each sleeve and rocker
            # separately as the day lamp folds away.
            for i, name in enumerate((a, b)):
                if name in ("lamp_rail", "lamp_cradle"):
                    sides = {local[name][structural[name][pair[i]][0], 0] > 0 for pair in hits}
                    assert len(sides) == 2, (frame, a, b, "unseated rocker")
    print(f"{len(objects)} closed meshes, vertical range {floor:.5f} to {peak:.3f} m")
    print(f"{len(pairs)} exterior pairs and {len(bearings)} seated bearings at {len(keyed)} frames")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", nargs="?", type=Path, default=HERE.parent / "docs/blender/onyx.blend")
    parser.add_argument("--motion", action="store_true", help="Check only the mechanism equations")
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else [])
    model = verify()
    if not args.motion:
        geometry(args.source.resolve(), *model)
