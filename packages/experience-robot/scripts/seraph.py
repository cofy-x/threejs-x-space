"""Articulated SERAPH liftcraft. Coordinates are metres in the flight deck frame.

+Z points down the bow. The two longitudinal halves turn in opposite directions.
The canopy travels nose-down over the keel while the keel swings tail-down.
"""

from math import asin, atan2, pi, sqrt, tau

from forge import V, ease, mix, pulse, rot
from seraph_parts import TREAD_STATIONS, Conduit, Ram

HALF_PI = pi / 2
KEEL = 1.57
THIGH = 1.37
CALF = 1.50
ANKLE = 0.45
HUMERUS = 1.10
ULNA = 1.17
FAN_ARM = 1.01
FAN_PIN = 1.054
WING_ARM = 1.87
PITCH = 0.318
FEATHERS = (3.47, 3.305, 3.075, 2.805, 2.48, 2.145, 1.785, 1.375)
BOGIE = sqrt(0.19**2 + 0.79**2)


def shoulders(s):
    """Cable sockets on deck and upper arm, in their respective local frames."""
    return (s * 0.595, -0.252, 0.105), (-s * 0.116, -0.17, -0.275)


def knees(s):
    """Cable sockets on thigh and calf."""
    return (s * 0.263, -0.995, -0.092), (s * 0.296, -0.264, -0.134)


def shift(s):
    """Each starboard lock follows the corresponding port lock by 3 frames."""
    return 0 if s == 1 else 0.01


def side(s):
    return "l" if s == 1 else "r"


def integral(a, b, t):
    """Integral of a smoothstep. The fan coasts to rest at a definite angle."""
    u = min(1.0, max(0.0, (t - a) / (b - a)))
    return max(0.0, t - b) + (b - a) * u**3 * (1.0 - 0.5 * u)


def orient(direction):
    """Take local -Y along a bone while keeping the hinge axis transverse."""
    d = direction.normalized()
    return rot(asin(-max(-1.0, min(1.0, d.z))), 0, atan2(d.x, -d.y))


def landing(hip, s):
    """Analytic two-link landing. The pad stays fixed as the body settles."""
    # The two feet reach full extension 5 cm apart on the approach.
    target = V((s * 0.847, max(ANKLE, hip.y - (2.746 + 0.025 * s)), s * 0.277))
    ray = target - hip
    d = ray.length
    ray.normalize()
    pole = V((s * 0.12, 0, 1))
    pole = (pole - ray.dot(pole) * ray).normalized()
    u = (d * d + THIGH**2 - CALF**2) / (2 * d)
    knee = hip + ray * u + pole * sqrt(max(0.0, THIGH**2 - u * u))
    return orient(knee - hip), orient(target - knee)


class Core:
    def __init__(self, rig):
        self.deck = rig.part(
            "deck",
            layer=3,
            track=(
                "Flight deck",
                "Shoulder bridge",
                "The main crossmember carries the wing spars, lift pylons and upper arm slides.",
            ),
        )
        self.keel = rig.part(
            "keel",
            self.deck,
            (0, -0.105, -0.17),
            layer=3,
            explode=(0, -0.17, -0.12),
            track=(
                "Ventral keel",
                "Lumbar spine",
                "An aft beam rolls down on the transverse journals behind the flight deck.",
            ),
        )
        self.power = rig.part(
            "power",
            self.keel,
            (0, -0.77, 0),
            layer=4,
            explode=(0, 0, -0.85),
            track=(
                "Converter",
                "Power core",
                "A ceramic cradle isolates the paired lift inverters from the main spar.",
            ),
        )
        self.hips = rig.part("hips", self.keel, (0, -KEEL, 0), layer=2, explode=(0, -0.23, 0))
        self.slide = rig.part(
            "canopy_slide", self.deck, (0, 0.015, 0.45), layer=2, explode=(0, -0.12, 0.132)
        )
        self.cabin = rig.part(
            "canopy",
            self.slide,
            explode=(0, 0.12, 0.78),
            track=(
                "Flight canopy",
                "Chest observatory",
                "The transparent capsule rolls over the front trunnion after the bows separate.",
            ),
        )
        self.nose = rig.part(
            "nose_gear",
            self.cabin,
            (0, -0.277, 1.054),
            layer=2,
            explode=(0, -0.17, 0.12),
            track=(
                "Nose wheel",
                "Sternum latch",
                "The fork folds into the recessed belly cassette before the canopy turns.",
            ),
        )
        self.neck = rig.part("neck", self.deck, layer=3, explode=(0, 0.26, 0))
        self.head = rig.part(
            "head",
            self.neck,
            layer=1,
            explode=(0, 0.27, 0.08),
            track=(
                "Dorsal radome",
                "Flight optics",
                "The radome pitches up to reveal a binocular sensor and twin vanes.",
            ),
        )
        self.chin = rig.part("chin", self.head, (0, -0.071, 0.12), explode=(0, -0.22, 0.28))
        self.cheeks = {}
        self.antennae = {}
        self.locks = {}
        self.braces = {}
        self.brows = {}
        self.dorsal = {}
        for s in (1, -1):
            self.brows[s] = rig.part(
                "brow_" + side(s), self.head, (s * 0.194, 0.084, 0.129), explode=(s * 0.089, 0.176, 0.174)
            )
            self.dorsal[s] = rig.part(
                "carapace_" + side(s),
                self.keel,
                (s * 0.283, -0.676, -0.281),
                explode=(s * 0.422, 0.023, -0.911),
                track=(
                    "Port spine cover" if s == 1 else "Starboard spine cover",
                    "Back shroud",
                    "The fairing clears the converter before the flight boom pivots.",
                ),
            )
            self.cheeks[s] = rig.part(
                "cheek_" + side(s), self.head, (s * 0.211, -0.017, -0.012), explode=(s * 0.24, 0, 0.18)
            )
            self.antennae[s] = rig.part(
                "sensor_" + side(s),
                self.head,
                (s * 0.265, 0.097, -0.154),
                layer=2,
                explode=(s * 0.24, 0.2, -0.11),
            )
            self.braces[s] = rig.part(
                "chine_" + side(s),
                self.cabin,
                (s * 0.366, 0.032, 0.971),
                explode=(s * 0.368, 0.17, 0),
                track=(
                    "Port chine" if s == 1 else "Starboard chine",
                    "Chest plate",
                    "The side rails spread around the canopy and seat over the shoulder yoke.",
                ),
            )
            self.locks[s] = rig.part(
                "latch_" + side(s),
                self.keel,
                (s * 0.29, -0.422, 0.064),
                layer=2,
                explode=(s * 0.19, 0.08, 0.24),
            )

    def pose(self, t):
        hover = ease(0.079, 0.513, t)
        approach = ease(0.657, 0.874, t)
        recover = ease(0.874, 0.962, t)
        sway = pulse(0.125, 0.788, t) ** 2
        balance = ease(0.803, 0.974, t)
        self.deck.pose(
            (
                0.075 * sway - 0.041 * pulse(0.804, 0.939, t) ** 2 + 0.096 * balance,
                1.23
                + 4.264 * hover
                - 0.884 * approach
                + 0.186 * recover
                + 0.036 * pulse(0.903, 0.985, t) ** 2,
                0.508 * (1.0 - ease(0.16, 0.741, t)) + 0.118 * sway,
            ),
            (
                0.056 * pulse(0.28, 0.725, t) ** 2,
                -0.086 * sway - 0.103 * balance,
                0.039 * sway + 0.039 * balance,
            ),
        )
        # Tail-down travel opens a slot for the cabin. The hinge remains
        # continuous even when the canopy and keel have different pitches.
        self.keel.pose(
            rot=(HALF_PI - 1.626 * ease(0.239, 0.612, t) - 0.074 * pulse(0.794, 0.937, t) ** 2, 0, 0)
        )
        self.hips.pose(rot=(0, -0.105 * ease(0.426, 0.788, t), 0))
        self.nose.pose(rot=(1.566 * ease(0.151, 0.301, t), 0, 0))
        self.slide.pose((0, 0.015, 0.45 + 0.141 * ease(0.36, 0.525, t)))
        self.cabin.pose(
            rot=(1.523 * ease(0.447, 0.692, t) + 0.042 * pulse(0.635, 0.742, t) ** 2, 0, 0),
        )
        rise = ease(0.633, 0.805, t)
        # A tilted neck slide carries the ball joint at the base of the skull.
        self.neck.pose((0, 0.244 + 0.151 * rise, -0.158 + 0.151 * rise))
        gaze = rot(
            0.835 * (1.0 - ease(0.692, 0.852, t)) + 0.145 * pulse(0.798, 0.961, t) ** 2 - 0.047 * recover,
            0.309 * ease(0.757, 0.905, t) - 0.074 * ease(0.917, 0.992, t),
            -0.056 * ease(0.76, 0.949, t),
        )
        self.head.pose(gaze @ V((0, 0.187, 0.043)), gaze)
        self.chin.pose(rot=(-0.113 * (1 - ease(0.754, 0.81, t)), 0, 0))
        for s in (1, -1):
            u = t - shift(s)
            cover = ease(0.254, 0.461, u) - 0.573 * ease(0.558, 0.829, u)
            self.dorsal[s].pose(rot=(0, -s * 0.739 * cover, 0))
            self.brows[s].pose(rot=(0.396 * (1 - ease(0.727, 0.866, u)), 0, 0))
            self.cheeks[s].pose(rot=(0, s * 0.407 * pulse(0.71, 0.856, u) ** 2, 0))
            self.antennae[s].pose(
                rot=(-2.046 * (1 - ease(0.657, 0.797, u)), 0, -s * (0.047 + 0.228 * ease(0.792, 0.911, u)))
            )
            self.braces[s].pose(rot=(0, -s * 0.384 * ease(0.525, 0.735, u), 0.248 * s * rise))
            self.locks[s].pose(rot=(0, s * 0.72 * (ease(0.074, 0.172, u) - ease(0.64, 0.709, u)), 0))


class LiftFan:
    def __init__(self, rig, deck, s):
        self.s = s
        self.boom = rig.part(
            "pylon_" + side(s), deck, (s * 0.536, 0.029, -0.391), layer=1, explode=(s * 0.32, 0.12, -0.1)
        )
        self.ring = rig.part(
            "duct_" + side(s),
            self.boom,
            (s * FAN_ARM, 0, 0),
            layer=1,
            explode=(s * 0.36, 0, 0),
            track=(
                "Port nacelle" if s == 1 else "Starboard nacelle",
                "Vectoring lift duct",
                "A tilting journal keeps the inlet above its outlet through the landing flare.",
            ),
        )
        self.hub = rig.part(
            "rotor_" + side(s),
            self.ring,
            (s * FAN_PIN, 0, 0),
            layer=2,
            explode=(0, 0.57, 0),
            track=(
                "Port fan" if s == 1 else "Starboard fan",
                "Lift rotor",
                "Swept, twisted blades counter-rotate across the fuselage and coast down after contact.",
            ),
        )
        self.shells = [
            rig.part(
                "cowl_" + side(s) + str(i),
                self.ring,
                (s * FAN_PIN, 0, 0),
                explode=(s * 0.1, 0.24, (0.19 if i else -0.19)),
            )
            for i in range(2)
        ]

    def pose(self, t):
        s, u = self.s, t - shift(self.s)
        clear = ease(0.077, 0.211, u)
        lift = ease(0.133, 0.419, u)
        berth = ease(0.856, 0.967, u)
        self.boom.pose(
            rot=rot(y=s * (0.405 - 0.205 * clear + 0.197 * ease(0.54, 0.761, u) + 0.844 * berth))
            @ rot(z=s * (0.018 + 0.138 * lift + 0.175 * berth))
        )
        # The gimbal cancels the moving pylon attitude. The wash is vertical
        # until touchdown, then the nacelles rotate into the shoulder recesses.
        angle = (
            0.254 * (1.0 - ease(0.009, 0.098, u))
            + 0.052 * pulse(0.457, 0.73, u) ** 2
            + 1.291 * ease(0.826, 0.935, u)
        )
        self.ring.pose(rot=self.boom.rotation.inverted() @ rot(angle, -s * 0.115 * berth, 0))
        turns = 41.7 * (integral(0.002, 0.117, u) - integral(0.749, 0.987, u))
        self.hub.pose(rot=(0, s * tau * turns, 0))
        for i, cover in enumerate(self.shells):
            cover.pose((s * FAN_PIN, 0.028 * lift, (0.024 if i else -0.024) * lift))


class Wing:
    def __init__(self, rig, deck, s):
        self.s = s
        self.pivot = rig.part(
            "spar_" + side(s), deck, (s * 0.486, 0.412, -0.288), layer=1, explode=(s * 0.43, 0.28, -0.38)
        )
        self.chord = rig.part(
            "chord_" + side(s),
            self.pivot,
            (0, 0, -WING_ARM),
            layer=1,
            explode=(s * 0.23, 0, -0.29),
            track=(
                "Port wing" if s == 1 else "Starboard wing",
                "Feather rack",
                "A folding spar rolls the chord around the transverse hinge before the feathers spread.",
            ),
        )
        self.tip = rig.part(
            "fin_" + side(s),
            self.chord,
            (-s * 0.076, 0.166, -1.613),
            explode=(s * 0.16, 0.42, -0.26),
            track=(
                "Port fin" if s == 1 else "Starboard fin",
                "Balance vane",
                "The swept tail travels with the chord and rolls outward to trim the landing.",
            ),
        )
        self.fillet = rig.part(
            "fillet_" + side(s),
            self.chord,
            (-s * 0.216, -0.036, -0.711),
            explode=(-s * 0.13, 0.551, 0.241),
            track=(
                "Port wing root" if s == 1 else "Starboard wing root",
                "Spinal fairing",
                "Two fairings open along the stern seam and support the vertical feather racks.",
            ),
        )
        self.primary = []
        self.secondary = []
        for i, _ in enumerate(FEATHERS):
            self.primary.append(
                rig.part(
                    "quill_" + side(s) + str(i),
                    self.chord,
                    (s * 0.183, 0, -i * PITCH),
                    explode=(s * 0.42, 0.06, 0.065 * (3.5 - i)),
                    track=(
                        "Port leading edge" if s == 1 else "Starboard leading edge",
                        "Primary flight feather",
                        "Each hinge has its own travel stop and timing. "
                        "A second tier covers the opening seam.",
                    )
                    if i == 0
                    else None,
                )
            )
            if i:
                self.secondary.append(
                    rig.part(
                        "slat_" + side(s) + str(i),
                        self.chord,
                        (s * 0.191, -0.133, -PITCH * (i - 0.5)),
                        explode=(s * 0.24, 0.32, 0.065 * (4 - i)),
                    )
                )

    def pose(self, t):
        s, u = self.s, t - shift(self.s)
        lift = ease(0.089, 0.283, u)
        settle = ease(0.67, 0.907, u)
        roll = ease(0.195, 0.562, u)
        self.pivot.pose(
            rot=rot(0.045 + 0.27 * lift - 0.102 * settle, -s * (0.155 + 0.152 * lift - 0.075 * settle), 0)
        )
        target = rot(
            -1.565 * roll + 0.057 * pulse(0.55, 0.785, u) ** 2,
            s * 0.038 * roll,
            -s * 0.025 * pulse(0.814, 0.94, u) ** 2,
        )
        self.chord.pose(rot=self.pivot.q.inverted() @ target)
        fillet = ease(0.104, 0.298, u)
        self.fillet.pose(
            rot=(0.071 * fillet, s * 0.079 * roll, -s * (0.654 * fillet - 0.253 * ease(0.609, 0.841, u)))
        )
        self.tip.pose(rot=(0, 0, -s * (0.256 + 0.704 * ease(0.462, 0.729, u))))
        for i, feather in enumerate(self.primary):
            stroke = ease(0.436 + 0.021 * i, 0.701 + 0.018 * i, u)
            p = (1.105 - 0.196 * i) * stroke
            flex = 0.062 * pulse(0.636 + 0.01 * i, 0.829 + 0.011 * i, u) ** 2
            feather.pose(rot=(0, -s * (p + flex), s * 0.039 * stroke))
            if i:
                stroke = ease(0.497 + 0.02 * i, 0.769 + 0.016 * i, u)
                p = (1.203 - 0.196 * i) * stroke
                self.secondary[i - 1].pose(rot=(0, -s * p, -s * 0.071 * stroke))


class Arm:
    def __init__(self, rig, deck, s):
        self.s = s
        self.socket = rig.part(
            "yoke_" + side(s), deck, (s * 0.915, 0.015, 0.26), layer=3, explode=(s * 0.39, 0, 0.1)
        )
        self.humerus = rig.part("upper_arm_" + side(s), self.socket, layer=3)
        self.rim = rig.part("sill_" + side(s), self.humerus, explode=(-s * 0.174, 0.08, 0.457))
        self.shoulder = rig.part(
            "shoulder_" + side(s),
            self.humerus,
            (s * 0.186, 0, 0.115),
            explode=(s * 0.44, -0.12, 0.21),
            track=(
                "Port intake" if s == 1 else "Starboard intake",
                "Shoulder shield",
                "The shoulder pivots clear of the nose and rotates its intake outward.",
            ),
        )
        self.forearm = rig.part(
            "forearm_" + side(s), self.humerus, (0, -HUMERUS, 0), layer=2, explode=(0, -0.29, 0)
        )
        self.guard = rig.part(
            "sleeve_" + side(s),
            self.forearm,
            explode=(s * 0.518, 0.147, 0.166),
            track=(
                "Port forebody" if s == 1 else "Starboard forebody",
                "Forearm sleeve",
                "The louvered nose skin wraps the forearm spar below the elbow bearing.",
            ),
        )
        self.glove = rig.part(
            "hand_" + side(s),
            self.forearm,
            (0, -ULNA, 0),
            layer=2,
            explode=(0, -0.35, 0),
            track=(
                "Port manipulator" if s == 1 else "Starboard manipulator",
                "Articulated hand",
                "The dorsal fairing swings back before the knuckles uncurl.",
            ),
        )
        self.rack = rig.part("rack_" + side(s), self.forearm, (0, -ULNA, 0), layer=2)
        self.rails = [rig.part("pawl_" + side(s) + str(i), self.rack, layer=2) for i in (0, 1)]
        self.bow = rig.part(
            "bow_" + side(s),
            self.rails[0],
            explode=(s * 0.19, 0, 0.42),
            track=(
                "Port bow" if s == 1 else "Starboard bow",
                "Forearm fairing",
                "The prow divides down its centreline. A sliding hinge folds each half over a forearm.",
            ),
        )
        self.shutter = rig.part("shutter_" + side(s), self.rails[1], explode=(s * 0.19, 0, -0.42))
        self.fingers = []
        for i in range(5):
            base = (s * (i - 1.5) * 0.079, -0.215, 0.011) if i < 4 else (-s * 0.132, -0.079, -0.028)
            knuckle = rig.part("finger_" + side(s) + str(i), self.glove, base, layer=2)
            tip = rig.part("pad_" + side(s) + str(i), knuckle, (0, -0.171 + (i == 3) * 0.025, 0), layer=2)
            self.fingers.append((knuckle, tip))

    def pose(self, t):
        s, u = self.s, t - shift(self.s) * 1.7
        open_bow = ease(0.119, 0.281, u)
        arm = ease(0.255, 0.61, u)
        reach = ease(0.335, 0.697, u)
        fold = ease(0.247, 0.488, u)
        tuck = ease(0.649, 0.882, u)
        # The leading arm brakes the roll. The wrist uncurls as the vanes
        # settle, then the trailing arm relaxes into the landing.
        lead = (s + 1) / 2
        brake = ease(0.584, 0.805, u) - 0.193 * ease(0.876, 0.976, u)
        extend = brake * lead
        upper = rot(
            -HALF_PI + 1.755 * arm - 0.422 * extend + 0.089 * tuck * (1 - lead),
            s * (-0.155 + 0.565 * open_bow - 0.397 * arm),
            s * (0.426 * arm - 0.215 * tuck + 0.542 * extend),
        )
        lower = rot(
            -HALF_PI + 1.148 * reach - 0.852 * extend + 0.147 * tuck * (1 - lead),
            s * (-0.397 + 0.862 * open_bow - 0.264 * reach + 0.169 * extend),
            s * (0.335 * reach - 0.207 * tuck + 0.493 * extend),
        )
        self.socket.pose((s * (0.915 + 0.171 * ease(0.081, 0.161, u)), 0.015, 0.26 - 0.167 * arm))
        self.humerus.pose(rot=upper)
        # Take up the clearance at the elbow in two strokes. The inboard
        # coaming slides on the upper spar before the lower limb pitches.
        lift = 0.061 * ease(0.183, 0.279, u) + 0.078 * ease(0.329, 0.519, u)
        self.rim.pose((0, lift, 0))
        self.shoulder.pose(rot=(-0.112 * arm, s * 0.421 * arm, s * 0.328 * ease(0.267, 0.488, u)))
        self.forearm.pose(rot=upper.inverted() @ lower)
        # A separate wrist bearing keeps the hands parallel at the nose seam.
        align = lower.inverted() @ rot(y=s * 0.397 * (1.0 - open_bow)) @ lower
        self.glove.pose(
            rot=align
            @ rot(
                -0.146 + 0.108 * extend,
                s * (0.873 * reach + 2.435 * extend),
                -0.106 * s * tuck + 0.234 * extend,
            )
        )
        self.rack.pose(rot=align)
        for depth, rail in zip(
            (0.175 + 0.201 * ease(0.109, 0.251, u), -0.218 - 0.191 * ease(0.095, 0.234, u)), self.rails
        ):
            rail.pose((0, 0, depth))
        self.bow.pose(rot=(-3.371 * fold, 0, 0))
        self.shutter.pose(rot=(3.207 * ease(0.21, 0.451, u), 0, 0))
        for i, (knuckle, tip) in enumerate(self.fingers):
            uncurl = ease(0.482 + i * 0.024, 0.678 + i * 0.017, u)
            curl = ease(0.774 + i * 0.008, 0.905 + i * 0.006, u) * (1.27 - 0.921 * lead)
            if i == 4:
                knuckle.pose(
                    rot=(0.427 + 0.235 * uncurl, s * (0.045 + 0.79 * uncurl), -s * (0.148 + 0.489 * uncurl))
                )
                tip.pose(rot=(0.448 - 0.063 * uncurl, 0, 0))
            else:
                knuckle.pose(rot=(0.448 - 0.525 * uncurl + 0.301 * curl, 0, s * (i - 1.5) * 0.082 * uncurl))
                tip.pose(rot=(0.606 - 0.544 * uncurl + 0.408 * curl, 0, 0))


class Leg:
    def __init__(self, rig, hips, s):
        self.s = s
        self.thigh = rig.part(
            "thigh_" + side(s), hips, (s * 0.397, 0, 0), layer=3, explode=(s * 0.3, -0.14, 0)
        )
        self.calf = rig.part("calf_" + side(s), self.thigh, (0, -THIGH, 0), layer=3, explode=(0, -0.336, 0))
        self.greave = rig.part("greave_" + side(s), self.calf, explode=(s * 0.493, -0.026, 0.284))
        self.scale = rig.part("scale_" + side(s), self.thigh, explode=(s * 0.082, -0.037, 0.532))
        self.hull = rig.part(
            "hull_" + side(s),
            self.thigh,
            (s * 0.225, -0.211, -0.061),
            explode=(s * 0.44, 0.143, -0.27),
            track=(
                "Port aft strake" if s == 1 else "Starboard aft strake",
                "Hip guard",
                "The curved fuselage extension releases the upper leg before the knee folds.",
            ),
        )
        self.shroud = rig.part(
            "heel_cowl_" + side(s), self.calf, (0, -0.387, -0.163), explode=(0, 0.138, -0.447)
        )
        self.knee = rig.part(
            "knee_" + side(s),
            self.calf,
            (0, -0.018, 0.209),
            explode=(0, 0.047, 0.47),
            track=(
                "Port belly plate" if s == 1 else "Starboard belly plate",
                "Knee shield",
                "The ventral scale tilts forward as the knee loads up.",
            ),
        )
        self.foot = rig.part(
            "foot_" + side(s),
            self.calf,
            (0, -CALF, 0),
            layer=2,
            explode=(0, -0.235, 0.066),
            track=(
                "Port landing shoe" if s == 1 else "Starboard landing shoe",
                "Foot assembly",
                "A hinged toe opens in the flare. Its sole stays planted while the body sinks.",
            ),
        )
        self.toe = rig.part("toe_" + side(s), self.foot, (0, -0.32, 0.172), explode=(0, 0.016, 0.31))
        self.gear = rig.part(
            "gear_" + side(s), self.foot, (s * 0.366, 0.46, 0.145), layer=1, explode=(s * 0.22, -0.068, 0)
        )
        self.wheel = rig.part(
            "wheel_" + side(s),
            self.gear,
            (0, 0, BOGIE),
            layer=2,
            explode=(s * 0.203, 0, 0),
            track=(
                "Port main wheel" if s == 1 else "Starboard main wheel",
                "Rolling heel",
                "The bogie swings the wheel around the ankle and into the heel cutout.",
            ),
        )

    def pose(self, t):
        s, u = self.s, t - shift(self.s) * 1.8
        a = ease(0.176, 0.625, u)
        b = ease(0.294, 0.677, u)
        c = ease(0.328, 0.722, u)
        load = pulse(0.788, 0.948, u) ** 2
        blend = ease(0.543, 0.776, u)
        high = rot(HALF_PI * (1 - a) - 0.618 * pulse(0.268, 0.762, u) ** 2, 0, s * 0.157 * a)
        low = rot(HALF_PI * (1 - b) + 0.514 * pulse(0.358, 0.75, u) ** 2, 0, s * 0.087 * b)
        width = (s * (0.397 + 0.056 * a), 0, 0)
        self.thigh.pose(width)
        if blend > 0:
            femur, tibia = landing(self.thigh.world(), s)
            high = high.slerp(femur, blend).normalized()
            low = low.slerp(tibia, blend).normalized()
        self.thigh.pose(width, self.thigh.parent.rotation.inverted() @ high)
        self.calf.pose(rot=high.inverted() @ low)
        self.hull.pose(
            rot=(0, s * 0.143 * a, s * (0.219 * ease(0.166, 0.326, u) - 0.139 * ease(0.578, 0.774, u)))
        )
        self.shroud.pose(rot=(0.238 * ease(0.181, 0.372, u) - 0.141 * ease(0.629, 0.792, u), 0, 0))
        self.knee.pose(rot=(-0.55 * pulse(0.21, 0.753, u) ** 2 - 0.178 * load - 0.168 * a, 0, 0))
        sole = rot(HALF_PI * (1 - c) + 0.283 * pulse(0.379, 0.738, u) ** 2, s * 0.181 * c, 0)
        self.foot.pose(rot=low.inverted() @ sole)
        self.toe.pose(rot=(-1.12 * (1 - ease(0.467, 0.716, u)), 0, 0))
        self.gear.pose(rot=(mix(-atan2(0.19, 0.79), pi - asin(0.71 / BOGIE), ease(0.167, 0.385, u)), 0, 0))
        # Index one of the tread stations exactly against the deck.
        index = atan2(0.19, 0.79) - tau / TREAD_STATIONS
        self.wheel.pose(rot=(index - 0.94 * ease(0.164, 0.416, u), 0, 0))


def build(rig):
    if rig.draft:
        import seraph_blockout as skin
    else:
        import seraph_skin as skin
    core = Core(rig)
    skin.core(core)
    links = [core]
    for s in (1, -1):
        fan = LiftFan(rig, core.deck, s)
        wing = Wing(rig, core.deck, s)
        arm = Arm(rig, core.deck, s)
        leg = Leg(rig, core.hips, s)
        skin.fan(fan)
        skin.wing(wing)
        skin.arm(arm)
        skin.leg(leg)
        tag = side(s)
        links.extend(
            [
                fan,
                wing,
                arm,
                leg,
                Ram(
                    rig,
                    "elevate_" + tag,
                    core.deck,
                    (s * 0.386, 0.246, -0.636),
                    wing.pivot,
                    (-s * 0.221, -0.088, -0.964),
                    0.041,
                    0.487,
                    0.399,
                    (s * 0.13, 0.193, -0.08),
                ),
                Ram(
                    rig,
                    "sweep_" + tag,
                    core.deck,
                    (s * 0.577, -0.289, -0.318),
                    fan.boom,
                    (s * 0.741, -0.165, 0.021),
                    0.046,
                    0.499,
                    0.492,
                    (s * 0.19, -0.17, 0),
                    pin=(0, 1, 0),
                ),
                Ram(
                    rig,
                    "reach_" + tag,
                    core.deck,
                    (s * 0.348, -0.326, -0.044),
                    arm.humerus,
                    (-s * 0.18, -0.438, -0.367),
                    0.052,
                    0.571,
                    0.557,
                    (s * 0.32, -0.24, 0),
                    pin=(0, 1, 0),
                ),
                Ram(
                    rig,
                    "elbow_" + tag,
                    arm.humerus,
                    (s * 0.413, -0.787, -0.186),
                    arm.forearm,
                    (s * 0.418, -0.232, -0.192),
                    0.039,
                    0.412,
                    0.347,
                    (s * 0.21, 0, -0.2),
                ),
                Ram(
                    rig,
                    "stride_" + tag,
                    core.keel,
                    (s * 0.12, -0.974, -0.428),
                    leg.thigh,
                    (-s * 0.256, -0.319, -0.452),
                    0.061,
                    0.743,
                    0.583,
                    (s * 0.12, 0, -0.29),
                ),
                Ram(
                    rig,
                    "knee_" + tag,
                    leg.thigh,
                    (s * 0.416, -0.856, -0.06),
                    leg.calf,
                    (s * 0.408, -0.369, -0.09),
                    0.043,
                    0.47,
                    0.462,
                    (s * 0.263, 0, -0.14),
                ),
                Ram(
                    rig,
                    "foot_" + tag,
                    leg.calf,
                    (-s * 0.251, -0.65, 0.011),
                    leg.foot,
                    (-s * 0.265, 0.113, 0.036),
                    0.042,
                    0.456,
                    0.401,
                    (-s * 0.207, 0, -0.12),
                ),
                Conduit(
                    rig,
                    "bus_" + tag,
                    core.deck,
                    shoulders(s)[0],
                    arm.humerus,
                    shoulders(s)[1],
                    (-s * 0.06, -0.072, -0.996),
                    (s * 0.15, -0.28, 0.14),
                ),
                Conduit(
                    rig,
                    "return_" + tag,
                    leg.thigh,
                    knees(s)[0],
                    leg.calf,
                    knees(s)[1],
                    (s * 0.19, 0, -1),
                    (s * 0.224, 0, -0.215),
                ),
            ]
        )

    def pose(t):
        for link in links:
            link.pose(t)

    return pose
