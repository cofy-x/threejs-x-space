"""Vortex / VX-01. The same chassis, subframes and bodywork at both endpoints."""

from math import atan2, cos, pi, sin, sqrt

from forge import V, ease, mix, pulse, rot
from vortex_links import aligned

# Longitudinal sections in metres in the parked car's coordinate system.
HIP = V((0, 0.486, -0.336))
CHEST = V((0, 0.472, 0.984))
COCKPIT = V((0, 0.68, 0.088))
FRONT = V((0.946, 0.408, 1.508))
REAR = V((0.957, 0.433, -1.537))
SOLE = V((0.348, 0.255, -2.025))
LAMP = V((0.66, 0.416, 2.208))
JACK = 0.504
BLOWER = V((0.219, -0.283, -1.122))


def mirror(v, s):
    return V((s * v[0], v[1], v[2]))


def hinge(a, b):
    """Orient local −Y along a link. Keep its trunnion in the transverse plane."""
    d = b - a
    return rot(x=atan2(-d.z, -d.y)) @ rot(z=atan2(d.x, sqrt(d.y * d.y + d.z * d.z)))


def make_carriages(rig):
    rig.part(
        "keel",
        layer=3,
        track=(
            "Monocoque",
            "Pelvic frame",
            "The two rear bulkheads carry the hip bearings as the car pitches upright.",
        ),
    )
    p = rig.parts

    def add(name, parent, layer, explode, *track):
        return rig.part(name, p[parent], layer=layer, explode=explode, track=track or None)

    add(
        "column",
        "keel",
        3,
        (0, 0, 0.21),
        "Torque tube",
        "Lumbar column",
        "A splined spine shortens as the front cassette comes over the planted diffusers.",
    )
    add(
        "core",
        "column",
        4,
        (0, -0.69, 0),
        "Inverter",
        "Power module",
        "Isolated copper bus bars feed the upper bearings and optics.",
    )
    add(
        "sternum",
        "column",
        3,
        (0, 0, 0.12),
        "Forward bulkhead",
        "Rib cage",
        "Sliding crossmembers carry the shoulder trucks and the retracting nose.",
    )
    add(
        "canopy",
        "column",
        0,
        (0, 0.94, -0.08),
        "Glass canopy",
        "Spine shield",
        "A single curved windscreen rides up the rear of the torque tube.",
    )
    add(
        "tub",
        "column",
        1,
        (0, 0.49, -0.12),
        "Cockpit tub",
        "Dorsal frame",
        "The seat cradle folds inside the fairing to protect the upper drive.",
    )
    add(
        "hatch",
        "tub",
        0,
        (0, 0.32, -0.82),
        "Engine cover",
        "Dorsal intake",
        "The hinged fastback clears the knees before closing over the cockpit.",
    )
    add(
        "nose",
        "sternum",
        0,
        (0, -0.96, 0.05),
        "Split intake",
        "Central breastplate",
        "The centre of the splitter tucks below the paired lamps.",
    )
    add("neck", "sternum", 2, (0, 0, 0.27))
    add(
        "head",
        "neck",
        1,
        (0, 0.05, 0.26),
        "Sensor pod",
        "Optical mask",
        "A gimbal levels the optics as the telescoping collar rises out of the nose.",
    )
    add("visor", "head", 0, (0, 0.2, 0.36))
    add("jaw", "head", 0, (0, -0.13, 0.25))
    for s in (-1, 1):
        tag = "_l" if s == 1 else "_r"
        side = "Left" if s == 1 else "Right"

        def pair(name, parent, layer, offset, *track):
            return add(
                name + tag, parent if parent in p else parent + tag, layer, mirror(offset, s), *track
            )

        if not rig.draft:
            pair(
                "blower",
                "hatch",
                4,
                (0.021, -0.37, 0),
                side + " cooling fan",
                "Dorsal exchanger",
                "A counter-rotating fan pulls air across the power module as the rear cover rolls over.",
            )
        pair("shuttle", "sternum", 2, (0.137, -0.096, 0.113))
        pair("cheek", "head", 0, (0.28, -0.02, 0.09))
        pair("ear", "head", 2, (0.19, 0.15, -0.18))
        pair(
            "hood",
            "sternum",
            0,
            (0.39, 0.43, 0.47),
            side + " hood",
            "Collar guard",
            "Each half of the bonnet rolls clear of the sensor mast.",
        )
        pair(
            "lamp",
            "sternum",
            0,
            (0.45, -0.64, 0.16),
            side + " headlamp",
            "Pectoral optics",
            "A cam drops the front light cassette under the bonnet and angles it toward the ground.",
        )
        pair(
            "door",
            "canopy",
            0,
            (0.68, 0.32, -0.04),
            side + " door",
            "Back vane",
            "An overhead hinge clears the arm. A second axis sweeps the sill behind the shoulder.",
        )
        pair("sill", "door", 0, (0.19, -0.37, 0))
        pair(
            "port",
            "column",
            1,
            (0.26, -0.19, 0),
            side + " cooling manifold",
            "Flank support",
            "The manifold clears the lifting thigh. Three hinged fins open as the jacks retract.",
        )
        for i in range(3):
            pair("gill" + str(i), "port", 0, (0.21, -0.11, 0.13 * (i - 1)))
        pair("beam", "sternum", 1, (0.29, 0, 0))
        pair(
            "shoulder",
            "beam",
            2,
            (0.19, 0, 0.19),
            side + " suspension",
            "Shoulder bearing",
            "The inner suspension yoke turns into a load-bearing shoulder joint.",
        )
        pair("hub", "shoulder", 2, (0.21, 0.14, 0.07))
        pair(
            "front",
            "hub",
            1,
            (0.61, 0, 0),
            side + " front wheel",
            "Shoulder rotor",
            "The complete rim and tyre turn out on the front knuckle, above the arm.",
        )
        pair(
            "fender",
            "hub",
            0,
            (0, 0.65, 0.18),
            side + " wheel arch",
            "Shoulder cowl",
            "The arch rolls around the hub to clear the upper arm.",
        )
        pair("bicep", "shoulder", 3, (0.12, 0, 0))
        pair("upper", "bicep", 0, (0.44, 0.06, 0.03))
        pair(
            "elbow",
            "bicep",
            2,
            (0.02, -0.18, 0),
            side + " sill joint",
            "Elbow",
            "A cam in the central rocker angles the forearm after it clears the rear axle.",
        )
        pair(
            "arm",
            "elbow",
            0,
            (0.46, 0, 0.1),
            side + " side intake",
            "Forearm cover",
            "The sidepod opens to expose paired forearm actuators.",
        )
        pair("vane", "arm", 1, (0.27, 0.09, 0.07))
        pair(
            "hand",
            "elbow",
            2,
            (0.02, -0.36, 0),
            side + " rear latch",
            "Articulated hand",
            "A rotary wrist lifts the knuckles off the latch bar before releasing the digits.",
        )
        for finger in range(5):
            name = "digit" + str(finger)
            pair(name, "hand", 2, (0.015 * (finger - 2), -0.035, 0.02))
            pair(name + "tip", name, 2, (0, -0.018, 0))
        pair("hip", "keel", 2, (0.23, 0, 0))
        pair(
            "thigh",
            "hip",
            3,
            (0.08, 0, 0),
            side + " frame rail",
            "Upper leg",
            "The rear cross shaft opens, drawing out the sliding femur rail.",
        )
        pair("thigh_plate", "thigh", 0, (0.34, 0.03, 0.44))
        pair("slide", "thigh", 2, (0, -0.17, 0))
        pair(
            "knee",
            "thigh",
            2,
            (0, -0.17, 0),
            side + " rear clevis",
            "Knee drive",
            "A transverse bearing lifts forward while a sliding link takes up the change in length.",
        )
        pair("patella", "knee", 0, (0, 0.1, 0.51))
        pair("tibia", "knee", 3, (0, -0.13, 0))
        pair("shin", "tibia", 1, (0.12, 0, 0.04))
        pair(
            "guard",
            "shin",
            0,
            (0.11, 0.02, 0.55),
            side + " undertray",
            "Shin plate",
            "The ventral fairing clears the ground as the leg extends.",
        )
        pair("bogie", "shin", 2, (0.16, 0, -0.15))
        pair(
            "rear",
            "bogie",
            1,
            (0.61, 0.05, 0),
            side + " rear wheel",
            "Calf rotor",
            "The rear axle rolls forward before pulling up and locking into the lower leg.",
        )
        pair("haunch", "bogie", 0, (0.15, 0.67, -0.12))
        pair(
            "foot",
            "shin",
            2,
            (0, -0.26, 0),
            side + " diffuser",
            "Ankle cradle",
            "The diffuser travels forward with the rear wheel and stays on the deck as the body rises.",
        )
        pair("skid", "foot", 1, (0, -0.12, 0))
        pair("toe", "skid", 0, (0.11, -0.03, 0.41))
        pair("instep", "toe", 0, (0, 0.19, 0.04))
        pair(
            "heel",
            "foot",
            0,
            (0.1, 0.07, -0.43),
            side + " tail lamp",
            "Heel guard",
            "Each rear lamp tips forward on a transverse hinge at the heel.",
        )
        pair(
            "jack",
            "keel",
            2,
            (0.29, -0.11, 0),
            side + " air jack",
            "Abdominal brace",
            "A trackside jack braces the chassis until the feet take over, then latches into the chest.",
        )
        pair("ram", "jack", 2, (0, 0.14, 0))
        pair("piston", "ram", 2, (0, 0.14, 0))
        pair("shoe", "piston", 1, (0, 0.12, 0))
    return rig.parts


def motion(p, t):
    # Pitch starts at the rear suspension. A low crouch buys clearance for
    # the forearms and leaves the front jacks loaded until both feet are flat.
    wake = pulse(0.01, 0.16, t)
    lift = ease(0.126, 0.392, t)
    stand = ease(0.431, 0.682, t)
    settle = pulse(0.665, 0.748, t)
    recoil = pulse(0.935, 1, t)
    angle = (
        0.105 * ease(0.141, 0.246, t)
        - 0.61 * ease(0.233, 0.473, t)
        - 1.022 * ease(0.431, 0.735, t)
        + 0.05 * settle
        + 0.055 * recoil
    )
    trunk = rot(
        angle, 0.093 * pulse(0.44, 0.83, t) - 0.028 * ease(0.91, 1, t), -0.018 * pulse(0.36, 0.63, t)
    )
    h = HIP + V(
        (
            0.077 * pulse(0.43, 0.668, t) - 0.036 * pulse(0.692, 0.811, t) - 0.053 * ease(0.755, 0.955, t),
            -0.034 * wake + 0.98 * lift + 1.046 * stand - 0.075 * settle - 0.048 * recoil,
            0.29 * lift - 0.19 * stand + 0.067 * pulse(0.61, 0.75, t),
        )
    )
    p["keel"].pose(h, trunk)
    p["column"].pose((0, -0.014, 0.71 - 0.118 * lift + 0.055 * stand))
    p["core"].pose(
        (0, -0.089 - 0.077 * ease(0.126, 0.252, t) - 0.101 * ease(0.59, 0.788, t), -0.059),
        (0, 2.48 * ease(0.05, 0.43, t), 0),
    )
    p["sternum"].pose((0, -0.04 * stand, 0.61 + 0.088 * stand))
    chest = p["sternum"]
    p["tub"].pose((0, 0.208, -0.286 + 0.19 * stand), (-0.215 * ease(0.22, 0.53, t), 0, 0))
    # The roof lifts off its seal before rolling back on the carriage.
    rise = 0.114 * ease(0.063, 0.149, t) * (1 - ease(0.245, 0.381, t))
    retreat = 0.257 * ease(0.207, 0.32, t) + 0.205 * ease(0.29, 0.576, t)
    p["canopy"].pose(
        (0, 0.208 + 0.187 * ease(0.138, 0.33, t) + rise, -0.286 + 0.3 * stand - retreat),
        (-0.104 * ease(0.48, 0.78, t), 0, 0),
    )
    # First stroke frees the under-lid coolers as the suspension gives.
    # A secondary rail passes outside the glass before the cover rolls over.
    cover = (
        0.349 + 0.052 * ease(0.007, 0.076, t) + 0.241 * ease(0.101, 0.24, t) + 0.433 * ease(0.225, 0.502, t)
    )
    p["hatch"].pose(
        (0, cover, -0.748 - 0.178 * pulse(0.101, 0.535, t) + 0.09 * stand),
        (1.38 * ease(0.163, 0.424, t) + 1.718 * ease(0.382, 0.726, t), 0, 0),
    )
    fold = ease(0.408, 0.747, t)
    clear_mast = 0.188 * pulse(0.501, 0.828, t) ** 2 + 0.034 * fold + 0.023 * pulse(0.769, 0.917, t)
    p["nose"].pose(
        (0, -0.176 - 0.49 * sin(fold * 1.66) - clear_mast, 0.14 + 1.16 * cos(1.687 * fold)),
        (1.49 * fold, 0, 0),
    )
    reveal = ease(0.761, 0.912, t)
    cocoon = 1 - ease(0.257, 0.394, t)
    p["neck"].pose(
        (0, -0.062 - 0.098 * reveal + 0.065 * pulse(0.526, 0.842, t), 0.48 + 0.204 * reveal),
        (1.48 * ease(0.747, 0.91, t), 0, 0),
    )
    p["head"].pose(
        (0, 0.157 * reveal - 0.076 * cocoon + 0.024 * wake, 0),
        (
            0.157 * pulse(0.843, 0.959, t) - 0.019 * reveal,
            -0.213 * pulse(0.861, 0.969, t) + 0.288 * ease(0.943, 1, t),
            0.067 * pulse(0.81, 0.972, t),
        ),
    )
    p["visor"].pose(
        (0, 0.109 * pulse(0.789, 0.925, t) - 0.022 * cocoon, 0.038 * pulse(0.792, 0.932, t)),
        (-0.32 * pulse(0.784, 0.91, t), 0, 0),
    )
    p["jaw"].pose((0, -0.057 * pulse(0.819, 0.953, t), 0), (-0.038 * pulse(0.846, 0.957, t), 0, 0))

    for s in (-1, 1):
        tag = "_l" if s > 0 else "_r"

        def link(key):
            return p[key + tag]

        u = t - 0.012 * (1 - s) * pulse(0.07, 0.945, t)
        release = ease(0.135, 0.266, u)
        arms = ease(0.526, 0.797, u)
        reveal_arm = ease(0.208, 0.385, u)
        tuck = ease(0.604, 0.874, u)
        hood = ease(0.194, 0.418, u)
        wing = ease(0.072, 0.233, u)
        sweep = ease(0.43, 0.83, u)
        if "blower" + tag in p:
            spin = 2 * pi * (1.5 * ease(0.054, 0.427, u) + 6 * ease(0.286, 0.991, u))
            link("blower").pose(mirror(BLOWER, s), rot(x=-0.105) @ rot(y=s * spin))
        link("cheek").pose(
            (s * 0.106 * pulse(0.771, 0.941, u), 0, 0.031 + 0.078 * pulse(0.774, 0.94, u)),
            (0, s * 0.351 * pulse(0.789, 0.934, u), 0),
        )
        link("ear").pose((s * 0.014 * reveal, 0.052 * ease(0.881, 0.965, u) - 0.043 * cocoon, 0))
        # As the blades roll closed, a second stage brings the inboard
        # corners over the transverse beam and under the shoulder bearings.
        bridge = ease(0.559, 0.819, u)
        link("hood").pose(
            (
                s * (0.294 + 0.293 * hood + 0.055 * stand),
                0.314 + 0.206 * hood + 0.105 * bridge,
                0.493 - 0.146 * tuck + 0.064 * bridge - 0.079 * pulse(0.083, 0.549, u),
            ),
            (0.245 * hood - 0.65 * tuck, s * 0.24 * hood, s * (0.65 * hood + 0.61 * tuck)),
        )
        # The two inlet rods run outside the stowed optics. Pull their
        # pivots in as the lamp cassettes swing across the chest.
        link("shuttle").pose((s * (0.433 - 0.183 * ease(0.5, 0.713, u)), -0.228, 0.279))
        fold_lamp = ease(0.443, 0.736, u)
        link("lamp").pose(
            (
                s * (0.66 + 0.127 * release - 0.107 * tuck),
                -0.056 - 0.575 * sin(1.77 * fold_lamp) + 0.104 * tuck,
                0.15 + 0.05 * pulse(0.042, 0.364, u) + 1.074 * cos(fold_lamp * 1.583),
            ),
            (1.425 * fold_lamp, s * 0.265 * tuck, -s * 0.178 * tuck),
        )
        link("door").pose(
            (
                s * (0.536 + 0.194 * wing + 0.019 * sweep),
                0.447 + 0.015 * wing - 0.113 * sweep,
                0.034 + 0.29 * sweep,
            ),
            (-0.089 * sweep, s * 0.195 * sweep, s * (1.605 * wing - 0.244 * sweep)),
        )
        link("sill").pose(
            (s * 0.374, -0.971, 0),
            (0, 0, -s * (0.54 * ease(0.179, 0.35, u) + 1.43 * ease(0.664, 0.86, u))),
        )

        shield = ease(0.488, 0.728, u)
        # Rack the coolers forward of the hip before the folding thigh
        # enters their bay. The blade nearest the shoulder opens first.
        bypass = ease(0.201, 0.349, u) * (1 - ease(0.516, 0.624, u))
        link("port").pose(
            (
                s * (0.364 + 0.121 * shield + 0.352 * bypass),
                -0.198 + 0.115 * shield - 0.098 * bypass,
                -0.068 + 0.261 * bypass,
            ),
            rot(x=pi / 2) @ rot(0, s * 0.09 * shield, 0),
        )
        for j in range(3):
            unfold = ease(0.64 - 0.037 * j, 0.813 - 0.031 * j, u)
            link("gill" + str(j)).pose(
                (s * 0.042, -0.174 + 0.147 * j, 0.128),
                (0, -s * (0.073 - 0.196 * unfold), s * (-0.103 + 0.397 * unfold + 0.044 * j)),
            )

        link("beam").pose(
            (s * (0.421 + 0.349 * release + 0.13 * reveal_arm - 0.229 * arms), 0.002, -0.064 + 0.134 * tuck)
        )
        shoulder = link("shoulder")
        shoulder.pose(
            (
                s * (0.279 + 0.227 * reveal_arm - 0.15 * arms + 0.097 * pulse(0.558, 0.743, u) ** 2),
                0.007 + 0.103 * tuck,
                -0.052 + 0.249 * tuck + 0.038 * pulse(0.71, 0.838, u),
            )
        )
        link("hub").pose(
            (
                s * (0.246 + 0.297 * release + 0.087 * tuck),
                -0.073 + 0.37 * tuck,
                0.64 - 0.499 * ease(0.289, 0.622, u),
            )
        )
        axle = link("hub")
        # Suspension travel holds the front tyre tangent to the deck.
        bind = 1 - ease(0.218, 0.309, u)
        roll = axle.world()
        roll.y = mix(max(0.408, roll.y), 0.408, bind)
        axle.pose(shoulder.local(roll), (0, -s * 0.052 * release, -s * 0.44 * tuck))
        link("front").pose(rot=(0.44 * ease(0.133, 0.287, u), 0, 0))
        link("fender").pose(
            (s * 0.018 * release, 0.007 * release, 0),
            (
                1.495 * ease(0.278, 0.466, u)
                - 0.295 * ease(0.659, 0.752, u)
                - 0.239 * release
                - 0.27 * tuck,
                0,
                -s * 0.037 * tuck,
            ),
        )

        flex = pulse(0.584, 0.829, u)
        link("bicep").pose(
            rot=(
                pi / 2 - 0.072 * arms + 0.142 * flex,
                s * (-0.279 * arms + 0.072 * flex),
                s * (0.174 * release + 0.029 * arms + 0.367 * flex),
            )
        )
        link("upper").pose((s * 0.076 * ease(0.254, 0.489, u), -0.27, 0), (0, s * 0.18 * arms, 0))
        # Lift the wrist before the rear shoulder of the tyre passes below it.
        clear = pulse(0.188, 0.435, u)
        reach = pulse(0.182, 0.309, u) ** 2
        draw_in = 0.357 * reach + (
            0.124 * ease(0.26, 0.317, u) + (0.084 if s > 0 else 0.31) * ease(0.461, 0.523, u)
        ) * (1 - ease(0.635, 0.764, u))
        link("elbow").pose(
            (0, -0.796 - 0.129 * arms, 0.041 * (1 - release)),
            (
                draw_in
                - 0.061 * release
                + 0.158 * clear
                - 0.33 * arms
                - 0.59 * flex
                - 0.086 * s * arms
                - 0.276 * (1 + s) * pulse(0.751, 0.953, u),
                0,
                -s * (0.307 * arms + 0.16 * flex),
            ),
        )
        link("arm").pose((s * 0.026 * arms, -0.333 - 0.018 * arms, 0), (0.033 * arms, s * 0.26 * arms, 0))
        release_vane = ease(0.358, 0.711, u)
        link("vane").pose(
            (s * (0.146 + 0.107 * release_vane), 0, 0),
        )
        # Park the fingers along the inside of the sill. The wrist cannot
        # roll palm-in until the thigh rail has left the rocker channel.
        roll_out = 1 - ease(0.316, 0.488, u)
        # Retract on the splined wrist only while the rear arch crosses
        # the heel of the palm. Keep the thumb beyond the forearm strakes.
        furl = 0.038 * (1 - ease(0.49, 0.561, u))
        link("hand").pose(
            (0, -0.735 - 0.106 * arms - furl, 0),
            (0.114 * arms, s * (1.574 * roll_out + 0.32 * arms - 0.41 * flex), -s * 0.078 * tuck),
        )
        for j in range(5):
            ext = ease(0.657 + 0.014 * j, 0.789 + 0.015 * j, u)
            grip = ease(0.815 + 0.012 * j, 0.935 + 0.009 * j, u)
            name = "digit" + str(j)
            if j < 4:
                link(name).pose(
                    (s * 0.02, -0.116, (j - 1.5) * 0.095),
                    (0.061 * (j - 1.5) * ext, 0, -s * (1.032 - 0.932 * ext + 0.475 * grip)),
                )
                link(name + "tip").pose((0, -0.162, 0), (0, 0, -s * (1.48 - 1.19 * ext + 0.63 * grip)))
            else:
                link(name).pose((-s * 0.093, 0.038, 0.158), (-0.72 * ext, 0, -s * (1.31 - 0.42 * ext)))
                link(name + "tip").pose((0, -0.149, 0), (0.76 * ext, 0, -s * 0.44))

        # A continuous plane solution for both rails, using the toe and hip
        # sockets as endpoints. Positive bow takes the knee out and forward.
        roll_in = ease(0.228, 0.428, u)
        spread = ease(0.135, 0.324, u)
        foot = mirror(SOLE, s)
        foot.x += s * (0.246 * spread + 0.043 * roll_in)
        foot.z += (1.964 + s * 0.148) * roll_in
        foot.y += 0.178 - 0.178 * ease(0.285, 0.432, u)
        socket = V((s * (0.256 + 0.12 * spread), -0.035, 0))
        hip = link("hip").pose(socket)
        origin = hip.world()
        d = foot - origin
        cross = V((0, d.z, -d.y)).normalized()
        bend = (
            -0.072
            + 0.119 * ease(0.169, 0.307, u)
            + 0.715 * ease(0.206, 0.414, u)
            - 0.399 * ease(0.461, 0.683, u)
            + 0.055 * settle
            + 0.07 * recoil
        )
        knee = (
            origin
            + d * 0.5
            + cross * bend
            + V((s * (0.043 * spread + 0.227 * pulse(0.256, 0.503, u)), 0, 0))
        )
        thigh_q, shin_q = hinge(origin, knee), hinge(knee, foot)
        thigh = link("thigh").pose(rot=hip.rotation.inverted() @ thigh_q)
        recess = 1 - ease(0.69, 0.979, -thigh.local(knee).y)
        link("thigh_plate").pose(
            (
                s * (0.058 * spread - 0.03),
                -0.31 + 0.086 * recess + 0.061 * (1 - ease(0.152, 0.272, u)),
                0.018 * spread,
            )
        )
        link("slide").pose(thigh.local(knee))
        joint = link("knee").pose(thigh.local(knee), thigh_q.inverted() @ thigh_q.slerp(shin_q, 0.59))
        link("patella").pose(
            (0, 0.037 * roll_in, 0.039 * spread + 0.089 * (1 - roll_in)), (-0.19 * roll_in, 0, 0)
        )
        tibia = link("tibia").pose(rot=joint.rotation.inverted() @ shin_q)
        shin = link("shin").pose(tibia.local(foot))
        # The ventral fairing runs on separate ways above the two sleeves.
        fold_guard = 1 - ease(0.365, 0.591, u)
        compression = 1 - ease(0.62, 0.926, -shin.p.y)
        link("guard").pose((0, 0.36 - 0.094 * compression, 0.047 * (1 - fold_guard)))
        wheel = mirror(REAR, s)
        wheel.x += s * (0.421 * spread - 0.19 * stand + 0.081 * ease(0.333, 0.425, u))
        wheel.z += (1.79 + s * 0.148) * roll_in
        final = shin.world((s * 0.59, 0.582, -0.243))
        capture = ease(0.432, 0.654, u)
        wheel = wheel.lerp(final, capture)
        wheel.y = max(0.433, wheel.y)
        link("bogie").pose(
            shin.local(wheel),
            shin_q.inverted() @ rot(1.335 * capture, -s * 0.009 * spread, -s * 0.03 * stand),
        )
        link("rear").pose(rot=((wheel.z - REAR.z) / 0.433, 0, 0))
        link("haunch").pose((s * 0.056 * release, 0.012 * release, 0), (0.136 * release, 0, 0))
        link("foot").pose(rot=shin_q.inverted() @ rot(y=s * 0.137 * spread))
        # Two drop slides make space for the shin in the parked car.
        # The instep folds flat over the runners on its transverse nose pin.
        link("skid").pose((0, -0.153 * (1 - ease(0.285, 0.432, u)), 0))
        link("toe").pose((0, 0, 0.046 + 0.073 * roll_in))
        recess = 0.045 * ease(0.24, 0.366, u) * (1 - ease(0.512, 0.644, u))
        link("instep").pose((0, -0.118, 0.529), (-0.36 * (1 - ease(0.427, 0.62, u)) - recess, 0, 0))
        link("heel").pose((0, 0.127 * roll_in, -0.268), (0.172 * spread - 0.43 * roll_in, 0, 0))

        # Twin air jacks hand off to the soles, then fold up the abdomen.
        jack = link("jack")
        start = V((s * (0.111 + 0.22 * ease(0.54, 0.67, t)), -0.265, 0.141))
        contact = V((s * 0.134, 0.046 + 0.115 * (1 - ease(0.08, 0.184, t)), 0.628))
        target = chest.world((s * 0.338, -0.278, -0.236))
        dest = contact.lerp(target, ease(0.46, 0.641, t))
        dest.x -= s * 0.067 * pulse(0.487, 0.636, t) ** 2
        delta = p["keel"].local(dest) - start
        jack.pose(start, aligned(delta))
        link("ram").pose((0, (delta.length - JACK) / 2, 0))
        link("piston").pose((0, (delta.length - JACK) / 2, 0))
        link("shoe").pose((0, JACK, 0), jack.rotation.inverted() @ rot(x=1.56 * ease(0.471, 0.633, t)))


def build(rig):
    # Many links accumulate angular error between the oil pan and the
    # contact shoes. Keep extra keys to hold both pads still on the deck.
    rig.position_tolerance = 0.000035
    rig.rotation_tolerance = 0.000032
    p = make_carriages(rig)
    if rig.draft:
        from vortex_blockout import blockout

        blockout(p)
    else:
        from vortex_body import finish

        finish(p)
    from vortex_lines import plumb
    from vortex_links import prepare

    stroke = prepare(rig, motion)
    flex = plumb(rig) if not rig.draft else None

    def pose(t):
        motion(p, t)
        stroke()
        if flex:
            flex()

    return pose
