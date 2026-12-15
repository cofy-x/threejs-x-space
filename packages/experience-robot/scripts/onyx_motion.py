"""Analytic motion for the ONYX folding chassis, in metres, Y up and +Z forward."""

from math import atan2, cos, pi, sin, sqrt
from typing import NamedTuple

from forge import Q, V, ease, mix, pulse, rot

# Fore and hind suspension links double as the limbs. Each three-link chain
# terminates at the metacarpal or metatarsal pad, not at the wrist or ankle.
FORE = (0.435, 0.467, 0.154)
HIND = (0.470, 0.501, 0.322)
HUB = {1: (0.355, 1.085, 0.111), -1: (0.403, -1.085, 0.137)}
PAD = 0.095
RADIUS = 0.473
FENDER_ANGLE = 1.06
PITCH = 0.17
LINKS = 19
STEP = 2 * RADIUS * sin(PITCH / 2)
ADVANCE = 0.615
# Left and right refer to the animal. Hind, fore, hind, fore in lateral sequence.
STRIDE = {
    "hl": (0.675, 0.747, -0.799),
    "fl": (0.747, 0.822, 0.658),
    "hr": (0.822, 0.898, -0.530),
    "fr": (0.898, 0.977, 0.871),
}


class Body(NamedTuple):
    back: tuple
    yaw: float
    lean: float
    rise: float
    stretch: float
    gait: float


def spine(t):
    gait = ease(0.671, 0.981, t)
    rise = ease(0.297, 0.557, t)
    stretch = ease(0.568, 0.735, t)
    dip = pulse(0.05, 0.191, t) ** 2
    brace = pulse(0.447, 0.63, t) ** 2
    settle = pulse(0.936, 1, t) ** 2
    # Fore and rear saddle supports counter-rotate as loads cross the midline.
    lean = -ease(0.623, 0.736, t) + 2 * ease(0.816, 0.898, t) - ease(0.898, 0.995, t)
    x = 0.081 * lean
    z = ADVANCE * gait - 0.046 * brace
    yaw = -0.072 * sin(gait * 2 * pi)
    front = 0.652 - 0.028 * dip + 0.234 * rise - 0.085 * brace + 0.292 * stretch - 0.025 * settle
    rear = 0.606 - 0.019 * dip + 0.361 * rise + 0.223 * stretch - 0.019 * settle
    arch = -0.074 + 0.113 * rise + 0.060 * brace - 0.052 * stretch
    lift = 0.033 * sin(gait * 4 * pi)
    back = []
    for i in range(-4, 5):
        u = 0.25 * i
        side = x + yaw * u * 0.51 - 0.023 * sin(gait * 2 * pi) * (1 - u * u)
        height = mix(rear, front, (u + 1) * 0.5) + arch * (1 - u * u) + lift * u
        length = (0.543 + 0.155 * rise + 0.028 * stretch) * u
        back.append(V((side, height, z + length)))
    return Body(tuple(back), yaw, lean, rise, stretch, gait)


class Chain(NamedTuple):
    root: V
    elbow: V
    wrist: V
    pad: V
    pad_angle: float
    swing: float
    lift: float
    reach: float
    blade: float


def limb(t, body, end, side, key):
    """Solve the two proximal bearings in a sagittal plane through the foot.

    Stance targets are deliberately in world space. The chassis keeps moving
    during each plant, while the loaded pad stays at one and the same point.
    """
    fore = end > 0
    link_a, link_b, pastern = FORE if fore else HIND
    start, stop, target = STRIDE[key]
    switch = ease(start, stop, t)
    lift = pulse(start, stop, t) ** 2
    swing = lift * (1 - 2 * switch)
    deploy = ease(0.109 if fore else 0.141, 0.211 if fore else 0.241, t)

    # The pads on the wheel side remain clear of the tyre prior to splitting.
    x = mix(0.265, 0.334 if fore else 0.322, deploy)
    x += 0.021 * lift - 0.101 * switch
    y = PAD + (0.115 if fore else 0.069) * (1 - deploy) + (0.123 if fore else 0.099) * lift
    z = mix(0.604 if fore else -0.452, 0.696 if fore else -0.607, deploy)
    z = mix(z, target + ADVANCE, switch)
    pad = V((side * x, y, z))

    # The tarsus has a longer mechanical lever than the carpus. It uncurls
    # just before touchdown and lifts heel first at the next transfer.
    foot_angle = mix(0.66, 0.49 if fore else 0.66, deploy)
    foot_angle += (0.18 if fore else 0.19) * lift + 0.24 * swing
    foot_angle -= (0.18 if fore else 0.04) * body.stretch
    wrist = pad + V((0, pastern * cos(foot_angle), -pastern * sin(foot_angle)))
    pad_angle = (-0.16 if fore else -0.05) * (1 - deploy) + 0.42 * swing

    # The scapular carriage advances with the wrist and rolls up as the
    # forepaw takes load. The hip responds less, under the saddle rail.
    mount = body.back[4 + 4 * end]
    lag = pad.z - mount.z
    blade = (0.117 if fore else 0.049) * sin(3.1 * lag)
    root = mount + V(
        (
            side * (0.235 + 0.033 * deploy - 0.027 * body.stretch) - 0.019 * body.lean,
            mix(-0.024 if fore else 0.025, -0.197 if fore else -0.076, body.rise)
            - 0.038 * lift
            - (0.025 if fore else -0.018) * body.lean * side,
            blade * body.rise,
        )
    )
    delta = wrist - root
    distance = delta.length
    tangent = delta.normalized()
    pole = V((0, tangent.z, -tangent.y)).normalized() * -end
    along = (distance * distance + link_a * link_a - link_b * link_b) / (2 * distance)
    radius = sqrt(max(0, link_a * link_a - along * along))
    elbow = root + tangent * along + pole * radius
    return Chain(root, elbow, wrist, pad, pad_angle, swing, lift, distance, blade)


class Carrier(NamedTuple):
    origin: V
    pivot: V
    hub: V
    angle: float
    fold: float


def drive(t, body, chain, end, side):
    """Inboard spline releases, then the fork carries its rotor around the leg."""
    front = end > 0
    radius, z0, width = HUB[end]
    d = (0.018 if front else 0) + (0.006 if side < 0 else 0)
    roll = ease(0.242 + d, 0.334 + d, t)
    raise_hub = ease(0.291 + d, 0.385 + d, t) if front else roll
    split = ease(0.303 + d, 0.431 + d, t)
    fold = ease(0.412 + d, 0.559 + d, t)
    over = pulse(0.414 + d, 0.54 + d, t)
    latch = pulse(0.547 + d, 0.615 + d, t) ** 2
    # The inner tyre wall is the local X origin. Both halves meet at a
    # grooved seam, and the hub brake remains outside the wheel at all times.
    x = side * (0.002 + 0.507 * split - 0.106 * fold - 0.027 * body.stretch - 0.006 * latch)
    x += (chain.root.x - (0.268 - 0.027 * body.stretch) * side) * fold
    # Give the trailing planted foot a lane on the inside of the rim.
    # The smooth maximum closes the sliding yoke without a speed discontinuity.
    clearance = (0.54 * chain.elbow.x + 0.46 * chain.wrist.x) * side + 0.129
    delta = clearance - x * side
    x += side * fold * 0.5 * (delta + sqrt(delta * delta + 0.0001))
    y = mix(radius + 0.104 * raise_hub, chain.root.y + (0.086 if front else -0.026), fold)
    z = mix(z0 + 0.225 * end * roll, chain.root.z - 0.049 * end, fold)
    origin = V((x, y + 0.092 * over, z))
    # The cross axle slides inboard once the wheel clears the folded knees.
    relief = (0.046 if front else 0.073) * pulse(0.105, 0.366, t) ** 2
    hub = origin + V((side * (width + 0.054 + 0.137 * (1 - split) + relief), 0, 0))
    anchor = body.back[4 + end]
    pivot = anchor + V(
        (
            side * (0.448 + 0.298 * split - 0.083 * fold),
            0.136 - 0.057 * fold,
            0.013 * end,
        )
    )
    # Shift the crosshead along the lateral guide to match lateral scapula travel.
    pivot.x += (hub.x + side * 0.048 - pivot.x) * fold
    angle = end * ((roll - split) * 0.225 / radius + 0.814 * split + 2.78 * fold)
    angle += end * 0.045 * latch - chain.blade * fold
    return Carrier(origin, pivot, hub, angle, fold)


class Head(NamedTuple):
    mount: V
    center: V
    rotation: Q


def gaze(t, body):
    extend = ease(0.137, 0.46, t)
    scan = ease(0.52, 0.755, t)
    look = ease(0.89, 0.988, t)
    mount = body.back[-1] + V((0, 0.096, 0.045))
    gaze_yaw = 0.11 * pulse(0.147, 0.344, t) - 0.136 * pulse(0.435, 0.662, t)
    gaze_yaw += 0.19 * scan + 0.247 * look + body.yaw * 0.34
    tilt = 0.035 + 0.335 * (1 - ease(0.129, 0.373, t)) - 0.096 * pulse(0.154, 0.328, t)
    tilt += 0.165 * pulse(0.392, 0.651, t) - 0.077 * scan + 0.071 * look
    center = mount + V(
        (
            0.152 * sin(gaze_yaw) - 0.045 * body.lean,
            0.238
            + 0.018 * ease(0.109, 0.253, t)
            + 0.075 * pulse(0.193, 0.457, t) ** 2
            - 0.365 * ease(0.386, 0.52, t)
            + 0.154 * scan
            + 0.028 * sin(body.gait * 4 * pi),
            0.201 + 0.258 * extend + 0.048 * pulse(0.387, 0.667, t),
        )
    )
    return Head(mount, center, rot(tilt, gaze_yaw, 0.065 * body.lean - 0.042 * look))


def tail(t, body):
    """The fender is a polygonal arc sampled on the rear tyre centre.

    Pitch propagates from root to tip. Every joint sits on the output bearing
    of its predecessor, so the entire sequence can run in either direction.
    """
    radius, wheel_z, _ = HUB[-1]
    initial = V((0, radius + RADIUS * cos(FENDER_ANGLE), wheel_z + RADIUS * sin(FENDER_ANGLE)))
    mount = body.back[0] + V((0, 0.083, -0.127))
    origin = initial.lerp(mount, ease(0.103, 0.26, t))
    for i in range(LINKS):
        u = i / (LINKS - 1)
        pitch = FENDER_ANGLE - (i + 0.5) * PITCH
        uncoil = ease(0.111 + 0.107 * u, 0.326 + 0.082 * u, t)
        settle = ease(0.282 + 0.033 * u, 0.57 + 0.025 * u, t)
        pitch = mix(pitch, 0.98 - 1.8 * u, uncoil)
        relaxed = 0.092 - 0.926 * sin(pi * u) + 0.71 * u**5
        pitch = mix(pitch, relaxed, settle)
        pitch += 0.17 * body.stretch + 0.069 * sin(t * 14 - 3 * u) * settle
        sweep = settle * (0.541 * sin(t * 8.5 - 2.6 * u) - 0.36 * u)
        sweep += 0.54 * ease(0.855, 1, t) * u
        q = rot(pitch, -0.86 * sweep, 0.11 * body.lean)
        yield origin, q
        origin = origin + q @ V((0, 0, -STEP * (1 + 0.15 * settle)))


def down(a, b):
    """Align local -Y with a link, keeping X on its bearing axis."""
    v = (b - a).normalized()
    return rot(x=atan2(-v.z, -v.y)) @ rot(z=atan2(v.x, sqrt(v.y * v.y + v.z * v.z)))
