"""TITAN, the mine battery carrier. All distances are metres, Y up, +Z forward."""

from math import asin, atan2, cos, pi, sin, sqrt

import titan_arms
import titan_deck
import titan_drive
import titan_forward
import titan_head
import titan_legs
from forge import Rig, V, ease, pulse, rot
from mathutils import Matrix

RADIUS = 0.86
THIGH = 1.57
SHIN = 1.71
HAUNCH = 0.91
FOOT = 0.86
ZERO = (0, 0, 0)


def bump(a, b, t):
    return pulse(a, b, t) ** 2


def pin_rotation(direction):
    """Direct local -Z down a beam with its axle as close to X as possible."""
    pitch = atan2(direction.y, -direction.z)
    spread = -asin(direction.x / direction.length)
    return rot(x=pitch) @ rot(y=spread)


def joint_point(a, b):
    """IK in a plane containing the chassis rail and the forward knee pole."""
    d = b - a
    reach = d.length
    axial = (THIGH**2 - SHIN**2 + reach**2) / (2 * reach)
    radial = sqrt(max(0, THIGH**2 - axial**2))
    bend = V((0, d.z, -d.y)).normalized()
    return a + d * (axial / reach) + bend * radial


class Ram:
    """A linear actuator pinned at both ends, with constant-length sleeves."""

    def __init__(
        self,
        rig,
        key,
        parent,
        origin,
        end,
        pin,
        length,
        radius,
        count=2,
        track=None,
        section=titan_drive.ram,
    ):
        self.owner, self.origin = parent, V(origin)
        self.end, self.pin = end, V(pin)
        self.length = length
        self.parts = []
        sign = 1 if origin[0] > 0 else -1
        for i in range(count):
            part = rig.part(
                f"{key}_{i}",
                parent=parent if i == 0 else self.parts[0],
                layer=2,
                explode=(sign * 0.29, 0, 0) if i == 0 else ZERO,
                track=track if i == 0 else None,
            )
            section(part, length, radius, i, count)
            self.parts.append(part)
        rig.titan_rams.append(self)

    def pose(self):
        axis = self.owner.local(self.end.world(self.pin)) - self.origin
        q = rot(x=atan2(axis.z, axis.y)) @ rot(z=-asin(axis.x / axis.length))
        self.parts[0].pose(self.origin, q)
        span = axis.length - self.length
        for i, part in enumerate(self.parts[1:], 1):
            part.pose((0, i * span / (len(self.parts) - 1), 0))


class Carrier:
    """A run of articulated hose guards with constant pin spacing."""

    def __init__(self, rig, key, parent, origin, end, pin, side):
        self.owner, self.origin = parent, V(origin)
        self.end, self.pin = end, V(pin)
        self.pole = V((side * 0.612, 1, 0.087))
        self.length = 0.223
        self.parts = []
        for i in range(9):
            link = rig.part(f"{key}_{i}", parent=parent, layer=2, explode=(side * 0.24, 0.392, 0))
            titan_arms.hose_link(link, self.length, i)
            self.parts.append(link)
        rig.titan_carriers.append(self)

    def pose(self):
        # A regular polygonal arc fits the chord. Solve half its central
        # angle so all nine links land on their own pins, in either direction.
        u = self.owner.local(self.end.world(self.pin)) - self.origin
        n = len(self.parts)
        ratio = u.length / (n * self.length)
        lo, hi = 0.0, pi
        for _ in range(22):
            a = (lo + hi) * 0.5
            if sin(a) > ratio * n * sin(a / n):
                lo = a
            else:
                hi = a
        u.normalize()
        axis = u.cross(self.pole).normalized()
        v = axis.cross(u)
        anchor = self.origin.copy()
        for i, link in enumerate(self.parts):
            angle = (n - 1 - 2 * i) * a / n
            tangent = u * cos(angle) + v * sin(angle)
            q = Matrix((axis, tangent, axis.cross(tangent))).transposed().to_quaternion()
            link.pose(anchor, q)
            anchor += self.length * tangent


class Axle:
    def __init__(self, rig, key, parent, side, name, destination, note):
        self.housing = rig.part(key + "_axle", parent=parent, layer=2, explode=(side * 0.22, 0, 0))
        self.wheel = rig.part(
            key, parent=self.housing, layer=1, explode=(side * 0.94, 0, 0), track=(name, destination, note)
        )
        self.side = side
        titan_drive.drive(self.housing, self.wheel, side)

    def pose(self, pos, spin=0, steer=0):
        self.housing.pose(pos, rot(y=steer))
        self.wheel.pose(rot=rot(x=spin))


class Leg:
    def __init__(self, rig, chassis, side, k, label):
        self.side = s = side
        self.base = chassis
        self.upper = rig.part(
            k + "rail",
            parent=chassis,
            layer=3,
            explode=(s * 0.42, -0.14, 0),
            track=(
                label + " frame rail",
                "Thigh",
                "The rear chassis breaks at the knee journal to raise the centre bearing.",
            ),
        )
        self.lower = rig.part(
            k + "bogie",
            parent=self.upper,
            layer=3,
            explode=(0, 0, -0.5),
            track=(
                label + " rear bogie",
                "Knee and shin",
                "The second beam folds at the knee as the heel tracks forward.",
            ),
        )
        self.foot = rig.part(
            k + "foot",
            parent=self.lower,
            layer=2,
            explode=(0, 0, -0.41),
            track=(
                label + " rear sill",
                "Ankle saddle",
                "An independent bearing keeps the carrier sill level while the rail pitches.",
            ),
        )
        self.sole = rig.part(k + "shoe", parent=self.foot, layer=1, explode=(0, -0.44, 0))
        self.instep = rig.part(k + "instep", parent=self.sole, explode=(0, 0.229, 0.318))
        self.toe = rig.part(
            k + "toe",
            parent=self.sole,
            explode=(0, 0, 0.53),
            track=(
                label + " skid plate",
                "Ground shoe",
                "A cleated tongue extends ahead of the axle before the wheels unload.",
            ),
        )
        self.lugs = [
            rig.part(k + slot, parent=self.toe, explode=(s * i * 0.163, 0, 0.094))
            for i, slot in ((-1, "inside_lug"), (1, "outside_lug"))
        ]
        self.knee = rig.part(k + "knee", parent=self.lower, explode=(0, -0.61, 0))
        self.guide = rig.part(k + "shin_slide", parent=self.lower, layer=2, explode=(0, -0.165, 0))
        self.shield = rig.part(k + "shin_plate", parent=self.guide, explode=(0, -0.585, 0))
        self.hip_plate = rig.part(k + "hip_plate", parent=self.upper, explode=(0, -0.53, 0))
        self.c = Axle(
            rig,
            k + "wheel_c",
            self.upper,
            s,
            label + " drive wheel",
            "Hip counterweight",
            "This driven bogie rises with the short rail and guards the knee linkage.",
        )
        self.d = Axle(
            rig,
            k + "wheel_d",
            self.foot,
            s,
            label + " rear wheel",
            "Heel drive",
            "The last axle rolls under the load. Only then does the hub swing above the heel.",
        )
        self.knee_ram = Ram(
            rig,
            k + "knee_ram",
            self.upper,
            (-s * 0.385, 0.381, -0.88),
            self.lower,
            (-s * 0.385, 0.408, -0.63),
            0.682,
            0.093,
        )
        self.crank = rig.part(k + "crank", parent=self.foot, layer=2, explode=(s * 0.35, 0, -0.26))
        self.spring = Ram(
            rig,
            k + "trailing",
            self.upper,
            (s * 0.413, 0.409, -0.798),
            self.c.housing,
            (-s * 0.431, 0.013, 0.024),
            0.481,
            0.089,
        )
        self.trim = Ram(
            rig,
            k + "coil",
            self.foot,
            (s * 0.402, 0.588, 0.14),
            self.d.housing,
            (-s * 0.423, 0, 0),
            0.453,
            0.087,
        )
        self.achilles = Ram(
            rig,
            k + "ankle_ram",
            self.lower,
            (-s * 0.321, 0.408, -0.856),
            self.foot,
            (-s * 0.321, 0.251, -0.575),
            0.543,
            0.101,
            3,
        )
        self.gaiter = Ram(
            rig,
            k + "gaiter",
            self.foot,
            (-s * 0.041, 0.021, -0.107),
            self.instep,
            (0, 0.007, 0.079),
            0.417,
            0.081,
            section=titan_legs.gaiter,
        )
        self.tongue = Ram(
            rig,
            k + "toe_link",
            self.toe,
            (s * 0.017, 0.163, 0.484),
            self.instep,
            (0, 0.007, 0.079),
            0.414,
            0.094,
            section=titan_legs.tongue,
        )
        titan_legs.leg(self, s)

    def pose(self, t, ankle_z):
        s = self.side
        delay = 0 if s > 0 else 0.048
        u = t - delay
        # Ankle centre is independent of pitch. No integration or stored wheel angle.
        a = self.base.world((s * HAUNCH, 0, 0))
        run = max(0, min(1, 1 + ankle_z / 3.267))
        b = V((s * (FOOT + 0.37 * run), RADIUS, ankle_z + s * 0.19 * ease(0.35, 0.565, t)))
        k = joint_point(a, b)
        self.upper.pose((s * HAUNCH, 0, 0), pin_rotation(k - a))
        self.lower.pose((0, 0, -THIGH), self.upper.rotation.inverted() @ pin_rotation(b - k))
        self.foot.pose(
            (0, 0, -SHIN), self.lower.rotation.inverted() @ rot(y=s * 0.12 * ease(0.184, 0.335, t))
        )
        self.knee_ram.pose()
        # The knee slides out past tyre C. The shin cover gives the rising instep room.
        self.knee.pose(
            (-s * 0.067 * (1 - ease(0.385, 0.455, u)), -0.375 - 0.075 * ease(0.27, 0.53, u), 0.05),
            rot(x=-0.22 * ease(0.17, 0.45, u) + 0.14 * ease(0.56, 0.71, u)),
        )
        travel = -0.673 - 0.244 * ease(0.37, 0.559, u) + 0.099 * bump(0.432, 0.722, u)
        self.guide.pose((0, 0.222, travel + 0.096))
        self.shield.pose((0, -0.299 - 0.348 * ease(0.313, 0.515, u), -0.096))
        self.hip_plate.pose(
            (0, -0.225 - 0.136 * ease(0.229, 0.408, u), -0.792), rot(z=-s * 0.152 * ease(0.439, 0.656, u))
        )
        settle = ease(0.465, 0.58, u)
        raised = 0.067 + 0.123 * ease(0.28, 0.433, u)
        self.sole.pose((0, -RADIUS + raised * (1 - settle), 0))
        self.toe.pose((-s * 0.058, 0, 0.086 + 0.294 * ease(0.31, 0.52, u)))
        for i, link in zip((-1, 1), self.lugs):
            split = ease(0.403 + 0.025 * i, 0.519 + 0.025 * i, u)
            link.pose(
                (s * i * (0.436 + 0.042 * split), 0, -0.069 - 0.045 * (1 - split)),
                rot(y=s * i * 0.054 * split),
            )
        unfold = ease(0.403, 0.564, u)
        self.instep.pose(
            (-s * 0.041, 0.283 + 0.373 * unfold, 0.017 + 0.438 * ease(0.389, 0.559, u)),
            rot(x=0.013 + 0.373 * unfold),
        )
        # The rear of the lower drive cradle turns through 65 degrees on an eccentric.
        move = 1.13 * ease(0.655, 0.795, u)
        self.crank.pose((s * 0.48, 0.59, 0), rot(x=move))
        d = (s * (1.82 - FOOT), 0.59 * (1 - cos(move)), -0.59 * sin(move))
        self.d.pose(
            d, (b.z + 3.269 - 0.115 * ease(0.184, 0.335, t)) * 1.006 / RADIUS + 0.15 * ease(0.65, 0.80, u)
        )
        p = V((s * (0.91 + 0.12 * bump(0.148, 0.37, u)), -0.124, -1.055 + 0.204 * ease(0.32, 0.57, u)))
        steer = s * 0.08 * bump(0.158, 0.32, u)
        # The suspension absorbs the small change in camber at the outside tread.
        camber = (self.upper.rotation @ rot(y=steer) @ V((1, 0, 0))).y
        support = RADIUS * sqrt(1 - camber**2) + 0.321 * abs(camber)
        travel = (support - self.upper.world(p).y) / max(0.1, (self.upper.rotation @ V((0, 1, 0))).y)
        p.y += max(travel, travel * (1 - ease(0.133, 0.228, u)))
        self.c.pose(p, 0.23 * ease(0.19, 0.47, u), steer)
        self.spring.pose()
        self.trim.pose()
        self.achilles.pose()
        self.gaiter.pose()
        self.tongue.pose()


class Arm:
    def __init__(self, rig, torso, side, k, label):
        self.side = s = side
        self.base = torso
        self.rail = rig.part(k + "boom", parent=torso, layer=3, explode=(s * 0.4, 0, 0))
        self.elbow_link = rig.part(k + "hanger", parent=self.rail, layer=2, explode=(0, -0.32, 0))
        self.shoulder = rig.part(
            k + "shoulder",
            parent=self.elbow_link,
            layer=1,
            explode=(s * 0.29, 0, 0),
            track=(
                label + " mudguard",
                "Shoulder bearing",
                "Twin slides lift the fender clear of the tyre and seat it on the drive pin.",
            ),
        )
        self.cap = rig.part(k + "shoulder_cap", parent=self.shoulder, explode=(s * 0.75, 0, 0.19))
        self.fender = rig.part(k + "arch", parent=self.shoulder, explode=(0, -0.51, 0.16))
        self.upper = rig.part(k + "arm", parent=self.shoulder, layer=2, explode=(0, 0.1, -0.32))
        self.lower = rig.part(
            k + "press",
            parent=self.upper,
            layer=1,
            explode=(0, 0, -0.37),
            track=(
                label + " pump case",
                "Forearm press",
                "The service pump rolls to face the wrist. A twin-rail ram extends the hand.",
            ),
        )
        self.guard = rig.part(k + "guard", parent=self.lower, explode=(s * 0.78, 0, 0))
        self.cuff = rig.part(k + "cuff", parent=self.lower, explode=(0, -0.66, -0.17))
        self.hand = rig.part(
            k + "hand",
            parent=self.lower,
            layer=2,
            explode=(0, 0, -0.42),
            track=(
                label + " coupler",
                "Lifting hand",
                "Three fingers and a thumb close around the battery lifting sockets.",
            ),
        )
        self.fingers = []
        for i in range(4):
            base = rig.part(
                k + "digit_" + str(i), parent=self.hand, layer=1, explode=(s * (i - 1) * 0.08, 0, -0.2)
            )
            tip = rig.part(k + "hook_" + str(i), parent=base, layer=1, explode=(0, 0, -0.11))
            self.fingers.append((base, tip))
            titan_arms.finger(base, tip, s, i)
        self.ram = Ram(
            rig,
            k + "elbow_ram",
            self.upper,
            (-s * 0.215, -0.466, -0.623),
            self.lower,
            (-s * 0.215, -0.474, -0.593),
            0.678,
            0.093,
            3,
        )
        self.return_hose = Carrier(
            rig,
            k + "conduit",
            self.upper,
            (s * 0.35, 0.368, -0.319),
            self.lower,
            (s * 0.446, 0.414, -0.322),
            s,
        )
        self.a = Axle(
            rig,
            k + "wheel_a",
            torso,
            s,
            label + " front wheel",
            "Shoulder drive",
            "The steering knuckle retracts inside the sliding beam and braces the shoulder socket.",
        )
        self.b = Axle(
            rig,
            k + "wheel_b",
            torso,
            s,
            label + " tag wheel",
            "Rear flywheel",
            "A rising slide places the second wheel behind the rib cage next to the battery rack.",
        )
        self.b_rail = rig.part(k + "slide", parent=torso, layer=2, explode=(s * 0.35, 0, 0))
        self.strut = Ram(
            rig,
            k + "strut",
            torso,
            (s * 1.132, 0.715, 2.786),
            self.a.housing,
            (-s * 0.458, 0.024, -0.235),
            0.61,
            0.098,
        )
        self.spring = Ram(
            rig,
            k + "damper",
            self.b_rail,
            (0, 0.37, 0.649),
            self.b.housing,
            (-s * 0.446, 0.032, 0.048),
            0.564,
            0.086,
        )
        titan_arms.arm(self, s)

    def pose(self, t):
        s = self.side
        u = t - (0.019 if s < 0 else 0)
        # Extraction across the top of the tyres, followed by the downward stroke.
        out = ease(0.095, 0.297, u)
        down = ease(0.327, 0.61, u)
        seat = ease(0.684, 0.845, u)
        x = 1.82 + 1.21 * out - 0.33 * seat + 0.046 * bump(0.82, 0.88, u)
        z = 3.26 - 0.48 * down + 0.067 * bump(0.74, 0.857, u) + 0.069 * s * seat
        self.rail.pose((s * (x - 1.09), 0.98, z))
        # Follow the initial shared suspension dip, then lift off the tyre independently.
        preload = 0.093 * ease(0.012, 0.051, t) * (1 - ease(0.221, 0.291, u))
        self.elbow_link.pose((s * 0.705, 0.579 - 0.89 * down + preload, 0))
        self.shoulder.pose((s * 0.385, -0.87 * down + 0.068 * seat, 0))
        self.cap.pose(
            (
                0,
                0,
                0.13 * ease(0.31, 0.566, u) + 0.061 * bump(0.285, 0.574, u) - 0.105 * ease(0.83, 0.898, u),
            ),
            rot(z=-s * 0.154 * bump(0.3, 0.85, u)),
        )
        self.fender.pose(
            (s * 0.062 * (1 - out), -0.599, 0.478),
            rot(x=-0.11 * ease(0.037, 0.103, u) - 0.232 * ease(0.708, 0.868, u)),
        )
        self.upper.pose(
            rot=rot(
                x=0.24 * down - (0.115 + 0.047 * s) * seat,
                y=-s * (0.242 * down - 0.029 * seat),
                z=s * 0.3 * ease(0.63, 0.81, u),
            )
        )
        stretch = ease(0.5, 0.712, u)
        flex = (
            0.72 * ease(0.375, 0.645, u)
            - (0.273 - 0.133 * s) * ease(0.686, 0.862, u)
            + (0.139 + 0.079 * s) * bump(0.79, 0.98, u)
        )
        self.lower.pose((0, 0, -1.12 - 0.489 * stretch), rot(x=-flex, z=-s * 0.48 * ease(0.56, 0.765, u)))
        self.guard.pose((s * 0.066 * bump(0.51, 0.767, u), 0, -0.12 * stretch))
        self.cuff.pose(
            (s * 0.068 * (1 - out), -0.398 - 0.092 * stretch, -0.64 - 0.362 * ease(0.54, 0.719, u)),
            rot(x=0.138 * bump(0.49, 0.74, u)),
        )
        self.hand.pose(
            (0, 0, -1.292 - 0.223 * ease(0.623, 0.766, u)),
            rot(y=s * 0.052 * seat, z=s * 0.098 * ease(0.676, 0.837, u)),
        )
        for i, (base, tip) in enumerate(self.fingers):
            v = u - 0.014 * i
            open_grip = ease(0.638, 0.767, v) - (0.62 - 0.059 * s) * ease(0.784, 0.917, v)
            if i == 3:
                base.pose(
                    (-s * 0.476, 0.197, -0.201),
                    rot(y=s * (0.844 + 0.083 * open_grip), z=-s * (0.689 + 0.068 * seat)),
                )
                tip.pose((0, 0, -0.319), rot(x=0.643 - 0.295 * open_grip))
            else:
                base.pose(
                    (s * (i - 1) * 0.293, -0.138, -0.483 + 0.02 * abs(i - 1) * seat),
                    rot(
                        x=0.624 - 0.514 * open_grip + 0.086 * (i - 1) * seat,
                        y=-s * (i - 1) * 0.085 * open_grip,
                    ),
                )
                tip.pose((0, 0, -0.39), rot(x=1.134 - 0.964 * open_grip))
        self.ram.pose()
        self.return_hose.pose()
        a = V(
            (
                s * (1.82 + 0.137 * bump(0.09, 0.38, u) - 0.24 * ease(0.47, 0.66, u)),
                -0.19 + 0.033 * ease(0.403, 0.601, u),
                3.126 - 0.308 * ease(0.41, 0.624, u),
            )
        )
        a.y += (RADIUS - self.base.world(a).y) * (1 - ease(0.085, 0.175, u))
        self.a.pose(a, -0.44 * ease(0.16, 0.41, u), s * 0.095 * bump(0.11, 0.35, u))
        roll = ease(0.331, 0.567, u)
        # Swing past the slide before seating the hub beside the spine.
        b = V(
            (
                s * (1.82 + 0.116 * bump(0.106, 0.35, u) - 0.223 * roll + 0.092 * bump(0.34, 0.548, u)),
                -0.192 + 1.597 * roll,
                1.03 + 0.135 * roll,
            )
        )
        b.y += (RADIUS - self.base.world(b).y) * (1 - ease(0.095, 0.182, u))
        self.b_rail.pose((s * (1.283 - 0.277 * ease(0.414, 0.562, u)), 0.19 + 0.49 * roll, b.z))
        self.b.pose(b, 0.68 * roll, -s * 0.093 * bump(0.13, 0.36, u))
        self.strut.pose()
        self.spring.pose()


class Derrick:
    """Deploy a folded mining rack as the powerpack on the back."""

    def __init__(self, rig, chassis, spine):
        self.deck = rig.part(
            "platform",
            parent=chassis,
            layer=3,
            explode=(0, 0.15, -0.46),
            track=(
                "Transfer deck",
                "Dorsal battery rack",
                "The deck tips up and the rear sled retracts to clear the shoulders.",
            ),
        )
        self.carriage = Ram(
            rig, "tip_carriage", chassis, (0, 0.144, -0.17), self.deck, (0, 0.06, 0), 0.728, 0.178, 4
        )
        self.saddle = rig.part("drop_saddle", parent=self.deck, layer=2, explode=(0, -0.126, 0))
        self.sled = rig.part("sled", parent=self.saddle, layer=1, explode=(0, -0.224, -0.4))
        self.gate = rig.part("gate", parent=self.sled, explode=(0, 0.326, -0.514))
        self.lower_fan = rig.part(
            "cooler_lower",
            parent=self.deck,
            layer=4,
            explode=(0, -0.62, 0),
            track=(
                "Forward deck fan",
                "Lower extractor",
                "Thirteen blades pull air across the fixed rack as the bed tips up.",
            ),
        )
        self.upper_fan = rig.part(
            "cooler_upper",
            parent=self.sled,
            layer=4,
            explode=(0, -0.58, 0),
            track=(
                "Sliding deck fan",
                "Upper extractor",
                "The second fan counter-rotates as the sled draws it down the back.",
            ),
        )
        self.rails, self.rams = [], []
        titan_deck.platform(self)
        for s, k, name in SIDES:
            rail = rig.part(k + "deck", parent=self.deck, layer=1, explode=(s * 0.375, 0, 0))
            blade = rig.part(
                k + "wall",
                parent=rail,
                explode=(s * 0.38, 0.32, 0),
                track=(
                    name + " load fence",
                    "Cooling fin",
                    "The hinged fence rolls over the edge to protect the back of the power rack.",
                ),
            )
            hook = rig.part(k + "clasps", parent=rail, explode=(s * 0.35, -0.27, 0))
            self.rails.append((s, rail, blade, hook))
            self.rams.append(
                Ram(
                    rig,
                    k + "lift_ram",
                    chassis,
                    (s * 0.388, 0.32, -0.16),
                    self.deck,
                    (s * 0.388, 0.054, -0.488),
                    0.91,
                    0.125,
                    3,
                )
            )
            self.rams.append(
                Ram(
                    rig,
                    k + "stay",
                    spine,
                    (s * 0.753, 0.537, 0.613),
                    self.deck,
                    (s * 0.793, 0.081, -0.052),
                    0.943,
                    0.176,
                    3,
                    section=titan_deck.stay,
                )
            )
            titan_deck.fence(rail, blade, hook, s)

    def pose(self, t):
        tilt = ease(0.101, 0.467, t)
        lift = ease(0.215, 0.49, t)
        # Withdraw the whole rack as the cab roof rolls under the tailgate.
        tip = V(
            (
                0,
                0.927 - 0.66 * lift - 0.485 * ease(0.517, 0.766, t),
                -0.391 - 2.233 * lift - 0.155 * ease(0.672, 0.811, t),
            )
        )
        self.deck.pose(
            tip, rot(x=1.568 * tilt + 0.058 * ease(0.515, 0.734, t) + 0.016 * bump(0.458, 0.519, t))
        )
        self.carriage.pose()
        self.saddle.pose((0, -0.316 * ease(0.33, 0.49, t), 0))
        self.sled.pose((0, 0, 0.433 * ease(0.495, 0.689, t)))
        self.gate.pose((0, 0.142, -3.774), rot(x=1.484 * ease(0.155, 0.31, t)))
        self.lower_fan.pose((0, -0.135, -0.97), rot(y=39 * ease(0.156, 0.863, t)))
        self.upper_fan.pose((0, -0.135, -3.022), rot(y=-47 * ease(0.21, 0.949, t)))
        for s, rail, blade, hook in self.rails:
            u = t - 0.022 * (s < 0)
            rail.pose((s * 1.021, 0, 0), rot(z=-s * 0.625 * ease(0.457, 0.684, u)))
            hook.pose(
                (s * 0.919, 0.071, 0),
                rot(z=s * (1.51 * ease(0.015, 0.078, u) - 0.936 * ease(0.74, 0.81, u))),
            )
            blade.pose(
                (s * 1.118, 0.096 - 0.227 * ease(0.303, 0.475, u), 0),
                rot(
                    z=-s
                    * (
                        1.26 * ease(0.081, 0.247, u)
                        + 1.381 * ease(0.304, 0.508, u)
                        + 1.34 * ease(0.527, 0.71, u)
                    )
                ),
            )
        for ram in self.rams:
            ram.pose()


class Jack:
    def __init__(self, rig, chassis, side, key):
        self.side = s = side
        self.base = chassis
        self.sleeves = []
        for i in range(6):
            part = rig.part(
                f"{key}jack_{i}", parent=chassis, layer=2, explode=(s * 0.145, -0.064 * i, 0.42)
            )
            self.sleeves.append(part)
            titan_drive.column(part, i, s)
        label = "Left" if s > 0 else "Right"
        self.pad = rig.part(
            key + "stabiliser",
            parent=chassis,
            layer=1,
            explode=(s * 0.14, -0.42, 0.42),
            track=(
                label + " outrigger",
                "Waist stop",
                "The pad stays on the floor until both soles have taken the load.",
            ),
        )
        self.beam = Ram(
            rig,
            key + "brace",
            chassis,
            (s * 0.883, 0.134, 0.378),
            self.sleeves[0],
            (0, 0, -0.184),
            0.823,
            0.124,
            3,
        )
        titan_drive.stabiliser(self.pad)

    def pose(self, t):
        s = self.side
        fold = ease(0.764, 0.895, t)
        base = self.base.world()
        x = s * 1.128 - base.x * (1 - fold)
        z = 2.04 - 1.116 * fold - base.z * (1 - fold)
        top = base.y + 0.111 + 1.047 * fold
        y = 0.209 * (1 - ease(0.018, 0.074, t)) + (top - 1.025) * ease(0.647, 0.781, t)
        for i, part in enumerate(self.sleeves):
            part.pose((x, top - base.y - i * (top - y - 0.835) / 5, z))
        self.pad.pose((x, y - base.y, z))
        self.beam.pose()


SIDES = ((1, "left_", "Left"), (-1, "right_", "Right"))


def build(rig: Rig):
    rig.titan_rams, rig.titan_carriers = [], []
    hip = rig.part(
        "trunnion",
        layer=3,
        track=(
            "Pivot bolster",
            "Pelvis",
            "A transverse bearing splits the main frame into a lifting crane and two walking rails.",
        ),
    )
    torso = rig.part(
        "thorax",
        parent=hip,
        layer=3,
        explode=(0, 0.53, 0),
        track=(
            "Front chassis",
            "Spine",
            "Paired lift cylinders pitch the complete forward carrier upright.",
        ),
    )
    generator = rig.part(
        "power",
        parent=torso,
        layer=4,
        explode=(0, 0.67, 0.16),
        track=(
            "Generator bank",
            "Power core",
            "The twin starter drums lock against the upright transfer deck.",
        ),
    )
    cabin = rig.part(
        "cab",
        parent=torso,
        layer=1,
        explode=(0, 0.94, 0.3),
        track=(
            "Survey cab",
            "Rear command pod",
            "The cab slides down the spine, leaving space for the inspection head.",
        ),
    )
    head = rig.part(
        "head",
        parent=torso,
        layer=2,
        explode=(0, -0.19, 0.56),
        track=(
            "Service imager",
            "Survey head",
            "A rack behind the radiator feeds the optical bar and dust mask through the brow.",
        ),
    )
    crown = rig.part("brow", parent=head, explode=(0, 0.44, -0.12))
    jaw = rig.part("mask", parent=head, explode=(0, -0.2, 0.36))
    face = rig.part("optics", parent=head, layer=4, explode=(0, 0.03, 0.23))
    neck = Ram(rig, "neck", torso, (0, -0.046, 2.789), head, (0, -0.211, -0.128), 0.396, 0.196, 3)
    track = rig.part("drawbar", parent=torso, layer=2, explode=(0, -0.38, 0))
    grille = rig.part(
        "grille",
        parent=track,
        explode=(0, -0.55, 0.08),
        track=(
            "Radiator guard",
            "Breastplate",
            "The guard drops clear of the cab, rolls a quarter turn and travels down the keel.",
        ),
    )
    titan_forward.torso(hip, torso, generator, cabin, track, grille)
    titan_head.head(head, crown, jaw, face)
    shutters = []
    for i in range(6):
        slat = rig.part("vane_" + str(i), parent=grille, explode=(0, i * 0.041, 0.24 + i * 0.014))
        titan_forward.shutter(slat, i)
        shutters.append(slat)
    deck = Derrick(rig, hip, torso)
    jacks, legs, arms, rams, sides = [], [], [], [], []
    for s, k, name in SIDES:
        jacks.append(Jack(rig, hip, s, k))
        legs.append(Leg(rig, hip, s, k, name))
        arms.append(Arm(rig, torso, s, k, name))
        rams.append(
            Ram(
                rig,
                k + "erector",
                hip,
                (s * 0.62, -0.04, 0.42),
                torso,
                (s * 0.62, -0.627, 1.601),
                0.968,
                0.138,
                3,
                (
                    name + " lift cylinder",
                    "Torso ram",
                    "Nested rams maintain the pin-to-pin distance as the upper load rises.",
                ),
            )
        )
        rams.append(
            Ram(
                rig,
                k + "draw_ram",
                torso,
                (s * 0.647, -0.53, 2.661),
                track,
                (s * 0.647, -0.016, -0.023),
                0.647,
                0.102,
                3,
            )
        )
        wing = rig.part(
            k + "bumper",
            parent=grille,
            explode=(s * 0.58, 0, 0.28),
            track=(
                name + " headlight",
                "Flank lamp",
                "The corner housing turns out on its hinge to light the sides of the chest.",
            ),
        )
        yoke = rig.part(k + "apron_yoke", parent=torso, layer=2, explode=(0, -0.21, 0))
        sill = rig.part(
            k + "apron",
            parent=yoke,
            explode=(s * 0.31, -0.46, 0),
            track=(
                name + " deck tongue",
                "Chest gusset",
                "The forward tongue of the load frame braces the breastplate from below.",
            ),
        )
        side = rig.part(k + "cheek", parent=head, explode=(s * 0.27, 0, 0.15))
        lid = rig.part(k + "lid", parent=face, explode=(s * 0.077, 0.113, 0.104))
        collar = rig.part(k + "collar", parent=torso, layer=1, explode=(s * 0.351, -0.125, 0.22))
        sides.append((s, wing, yoke, sill, side, lid, collar))
        titan_forward.apron_guide(torso, yoke, sill, s)
        titan_forward.trim(wing, sill, s)
        titan_head.guard(collar, lid, side, s)

    def pose(t):
        # Elevation is driven by a rolling axle. The last pressure strokes happen
        # on planted pads. The two knee joints solve again for every sample.
        pitch = (
            0.067
            - 0.011 * bump(0.025, 0.10, t)
            + 0.073 * ease(0.077, 0.197, t)
            + (pi / 2 - 0.14) * ease(0.182, 0.57, t)
        )
        crouch = (
            0.061
            + 0.43 * ease(0.183, 0.543, t)
            - 0.256 * ease(0.617, 0.802, t)
            + 0.042 * ease(0.854, 0.971, t)
        )
        reach = (THIGH + SHIN) * cos(crouch)
        impact = (
            0.068 * bump(0.578, 0.631, t)
            + 0.081 * bump(0.628, 0.699, t)
            + 0.034 * bump(0.901, 0.947, t)
            + 0.048 * bump(0.948, 0.996, t)
        )
        hip.pose(
            (
                0.073 * bump(0.519, 0.637, t)
                - 0.091 * bump(0.615, 0.745, t)
                + 0.026 * ease(0.714, 0.863, t),
                RADIUS + reach * sin(pitch) - impact,
                0.075 * bump(0.61, 0.805, t),
            )
        )
        for jack in jacks:
            jack.pose(t)
        for leg in legs:
            leg.pose(t, -reach * cos(pitch))
        erect = (
            0.415 * ease(0.141, 0.341, t)
            + 0.734 * ease(0.321, 0.60, t)
            + 0.406 * ease(0.63, 0.829, t)
            - 0.058 * bump(0.578, 0.686, t)
            + 0.029 * bump(0.818, 0.882, t)
            - 0.032 * bump(0.931, 0.996, t)
        )
        torso.pose(
            rot=rot(
                x=-erect,
                y=0.054 * ease(0.705, 0.917, t),
                z=0.03 * bump(0.56, 0.654, t) - 0.027 * bump(0.627, 0.74, t),
            )
        )
        deck.pose(t)
        for arm in arms:
            arm.pose(t)
        cabin.pose((0, 0, -0.68 * ease(0.324, 0.542, t)))
        generator.pose((0, 0, -0.716 * ease(0.398, 0.567, t)))
        swing = ease(0.387, 0.609, t)
        seat = ease(0.596, 0.734, t)
        track.pose(
            (
                0,
                -0.655 - 0.784 * ease(0.339, 0.518, t) + 0.272 * seat,
                4.232 - 0.42 * ease(0.406, 0.523, t) - 2.12 * ease(0.49, 0.708, t),
            )
        )
        grille.pose(rot=rot(x=1.504 * swing + 0.178 * seat + 0.032 * bump(0.69, 0.754, t)))
        for ram in rams:
            ram.pose()
        for i, vane in enumerate(shutters):
            u = t - 0.005 * i
            vane.pose(
                (0, 0.418 + 0.14 * i, 0.349),
                rot(x=0.68 * ease(0.006, 0.085, u) - 0.48 * ease(0.721, 0.802, u)),
            )
        # Lift the cable loop over its socket before the rack feeds the head forward.
        lift = 0.136 * ease(0.64, 0.725, t) + 0.137 * ease(0.8, 0.898, t)
        feed = ease(0.754, 0.898, t)
        head.pose(
            (0, -0.066 - 0.367 * feed, 3.43 + lift - 0.045 * bump(0.905, 0.943, t)),
            rot(x=0.04 + 1.46 * ease(0.661, 0.858, t) + 0.143 * bump(0.79, 0.949, t))
            @ rot(y=-0.23 * bump(0.862, 0.967, t) + 0.085 * ease(0.945, 0.995, t)),
        )
        crown.pose((0, 0.036 + 0.092 * bump(0.751, 0.929, t), 0.066 * ease(0.837, 0.926, t)))
        jaw.pose((0, -0.14 + 0.135 * ease(0.86, 0.931, t), 0.037 * bump(0.823, 0.948, t)))
        face.pose((0, 0, 0.068 * ease(0.904, 0.958, t)))
        neck.pose()
        for s, wing, yoke, sill, side, lid, collar in sides:
            u = t - 0.012 * (s < 0)
            wing.pose(
                (s * (1.119 - 0.063 * ease(0.697, 0.846, u)), 0, 0.041 * ease(0.664, 0.816, u)),
                rot(y=s * 0.166 * ease(0.575, 0.707, u)),
            )
            yoke.pose((s * 0.368, -0.595 - 0.211 * ease(0.4, 0.573, u), 1.01))
            sill.pose(
                (0, 0, -0.234 + 0.27 * ease(0.626, 0.762, u)),
                rot(z=s * 0.146 * ease(0.697, 0.804, u)),
            )
            side.pose(
                (s * (0.354 + 0.103 * bump(0.775, 0.93, u)), 0, 0), rot(y=s * 0.29 * bump(0.827, 0.933, u))
            )
            lid.pose((s * 0.198, 0.178, 0.372), rot(x=-1.287 * ease(0.902, 0.961, u)))
            slide = ease(0.397, 0.584, u)
            collar.pose(
                (s * (0.741 + 0.112 * slide), -0.033 - 0.249 * slide, 3.601 - 0.539 * slide),
                rot(z=-s * 0.127 * ease(0.758, 0.876, u)),
            )

    return pose
