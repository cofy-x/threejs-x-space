"""ONYX, a folding electric motorcycle with a four-beat stalking gait."""

from forge import Rig
from onyx_fairing import mount_shells
from onyx_head import mount_head
from onyx_legs import mount_leg
from onyx_motion import drive, limb, spine
from onyx_spine import mount_spine, mount_tail
from onyx_wheel import mount_drive


def build(rig: Rig):
    trunk = (mount_spine(rig), mount_tail(rig), mount_head(rig), mount_shells(rig))
    sets = []
    for end in (1, -1):
        for side in (1, -1):
            key = ("f" if end > 0 else "h") + ("l" if side > 0 else "r")
            sets.append((end, side, key, mount_leg(rig, end, side, key), mount_drive(rig, end, side, key)))

    def pose(t):
        body = spine(t)
        for motion in trunk:
            motion(t, body)
        for end, side, key, move_leg, move_drive in sets:
            chain = limb(t, body, end, side, key)
            carrier = drive(t, body, chain, end, side)
            move_leg(t, body, chain)
            move_drive(t, body, chain, carrier)

    return pose
