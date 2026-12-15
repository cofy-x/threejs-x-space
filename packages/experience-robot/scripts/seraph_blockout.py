"""Fast envelope study, only used by the --draft motion check in forge.py."""

from math import cos, sin, tau

from seraph import BOGIE, CALF, FAN_ARM, FAN_PIN, FEATHERS, KEEL, WING_ARM


def body(p, mat, stations):
    p.loft(
        mat,
        [[(w * cos(i * tau / 12), h * sin(i * tau / 12), z) for i in range(12)] for z, w, h in stations],
        smooth=True,
    )


def core(c):
    c.deck.box("panel", (0, 0, 0.035), (1.33, 0.45, 0.78))
    c.keel.box("titanium", (0, -KEEL / 2, 0), (0.51, KEEL, 0.5))
    c.power.cyl("accent", (0, -0.39, -0.194), (0, 0.334, -0.194), 0.201)
    c.hips.cyl("panel", (-0.5, 0, 0), (0.5, 0, 0), 0.269)
    c.slide.cyl("titanium", (-0.35, 0, 0), (0.35, 0, 0), 0.039)
    for s in (-1, 1):
        c.slide.cyl("chrome", (s * 0.232, 0, -0.298), (s * 0.232, 0, -0.039), 0.041)
    body(
        c.cabin,
        "window",
        [
            (0, 0.46, 0.38),
            (0.25, 0.48, 0.498),
            (0.92, 0.399, 0.362),
            (1.34, 0.262, 0.224),
            (1.712, 0.072, 0.126),
        ],
    )
    c.nose.cyl("alloy", (0, 0, 0), (0, -0.813, 0), 0.048)
    c.nose.cyl("rubber", (-0.085, -0.813, 0), (0.085, -0.813, 0), 0.155, n=24)
    c.neck.cyl("black", (0, -0.229, -0.229), (0, 0.016, 0.016), 0.089)
    c.head.box("paint", (0, 0.042, 0), (0.48, 0.55, 0.492))
    c.head.box("window", (0, 0, 0.218), (0.485, 0.128, 0.1))
    c.chin.box("panel", (0, -0.083, 0.112), (0.186, 0.189, 0.092))
    for s in (-1, 1):
        c.dorsal[s].box("paint", (-s * 0.121, -0.336, -0.278), (0.259, 1.168, 0.087))
        c.brows[s].box("paint", (-s * 0.082, 0.029, 0.061), (0.214, 0.132, 0.148))
        c.cheeks[s].box("navy", (0, -0.011, 0.031), (0.121, 0.27, 0.275))
        c.antennae[s].cyl("accent", (0, 0, 0), (0, 0.41, -0.151), 0.046)
        c.braces[s].prism(
            "paint",
            [(s * 0.11, 0, -0.894), (s * 0.19, 0, -0.812), (s * 0.039, 0, 0.019), (0, 0, 0.053)],
            (0, 0.223, 0),
        )
        c.locks[s].box("paint", (0, -0.082, 0), (0.103, 0.325, 0.31))


def fan(f):
    s = f.s
    f.boom.cyl("panel", (0, 0, 0), (s * FAN_ARM, 0, 0), 0.127)
    f.ring.torus("paint", (s * FAN_PIN, 0, 0), (0, 1, 0), 0.902, 0.124, n=48)
    f.hub.cyl("accent", (0, -0.142, 0), (0, 0.211, 0), 0.202, 0.123)
    for i in range(12):
        a = i * tau / 12
        f.hub.box(
            "titanium", (0.472 * cos(a), 0, -0.472 * sin(a)), (0.607, 0.035, 0.132), rot=(s * 0.566, a, 0)
        )
    for i, shell in enumerate(f.shells):
        shell.box("navy", (0, 0.106, 0.6 if i else -0.6), (0.251, 0.063, 0.704))


def wing(w):
    s = w.s
    w.pivot.cyl("navy", (0, 0, 0), (0, 0, -WING_ARM), 0.119)
    w.chord.cyl("panel", (0, 0, 0.105), (0, 0, -2.37), 0.129)
    w.fillet.box("paint", (-s * 0.23, 0.062, -0.334), (0.464, 0.109, 2.177))
    w.tip.prism(
        "paint", [(0, 0, 0.222), (0, 1.088, -1.029), (0, 1.122, -1.43), (0, 0, -0.85)], (0.083, 0, 0)
    )
    for i, q in enumerate(w.primary):
        x = FEATHERS[i]
        sweep = x * (0.51 - 0.031 * i)
        q.prism(
            "paint",
            [
                (0, 0, 0.146),
                (s * x, 0, -sweep),
                (s * (x - 0.092), 0, -sweep - 0.064),
                (s * 0.189, 0, -0.235),
                (0, 0, -0.147),
            ],
            (0, 0.098, 0),
        )
        if i:
            w.secondary[i - 1].prism(
                "panel",
                [(s * 0.07, 0, 0.069), (s * x * 0.915, 0, -sweep * 0.914), (s * 0.089, 0, -0.128)],
                (0, 0.043, 0),
            )


def arm(a):
    s = a.s
    a.socket.cyl("alloy", (-s * 0.483, 0, 0), (0, 0, 0), 0.121)
    a.rim.box("paint", (-s * 0.186, -0.259, 0.123), (0.341, 0.594, 0.172))
    a.humerus.cyl("panel", (0, 0.148, 0), (0, -1.081, 0), 0.33, 0.217)
    a.shoulder.box("paint", (s * 0.01, -0.19, 0.07), (0.426, 0.79, 0.285))
    a.forearm.cyl("paint", (0, -0.039, 0), (0, -1.182, 0), 0.264, 0.212)
    a.guard.box("panel", (0, -0.598, 0.071), (0.471, 0.964, 0.265))
    a.glove.box("panel", (0, -0.105, 0), (0.366, 0.248, 0.175))
    a.rack.box("navy", (0, 0.088, 0), (0.309, 0.151, 0.257))
    for rail in a.rails:
        rail.cyl("chrome", (-0.181, 0, 0), (0.181, 0, 0), 0.051)
    for k, p in a.fingers:
        k.cyl("black", (0, 0, 0), (0, -0.162, 0), 0.034)
        p.cyl("steel", (0, 0, 0), (0, -0.176, 0), 0.033)
    a.shutter.box("titanium", (0, -0.28, 0), (0.45, 0.667, 0.059))
    a.bow.prism(
        "paint",
        [
            (-s * 0.282, 0.095, 0),
            (s * 0.192, 0.001, 0),
            (s * 0.162, -0.51, 0),
            (-s * 0.116, -0.824, 0),
            (-s * 0.282, -0.823, 0),
        ],
        (0, 0, 0.162),
    )


def leg(limb):
    s = limb.s
    limb.thigh.cyl("paint", (0, -0.058, 0), (0, -1.23, 0), 0.315, 0.229)
    limb.scale.box("paint", (0, -0.53, 0.195), (0.39, 0.668, 0.074))
    limb.greave.box("panel", (0, -0.774, 0.156), (0.354, 0.888, 0.137))
    limb.calf.cyl("panel", (-0.264, 0, 0), (0.264, 0, 0), 0.221)
    limb.calf.cyl("paint", (0, -0.117, 0), (0, -CALF, 0), 0.294, 0.187)
    limb.hull.box("paint", (s * 0.043, -0.286, 0), (0.152, 0.696, 0.447))
    limb.shroud.box("paint", (0, -0.498, -0.054), (0.47, 0.945, 0.206))
    limb.knee.box("navy", (0, 0.022, 0.091), (0.381, 0.429, 0.295))
    limb.foot.box("panel", (0, -0.19, -0.026), (0.42, 0.52, 0.384))
    limb.toe.box("paint", (0, -0.022, 0.263), (0.428, 0.216, 0.537))
    limb.gear.cyl("steel", (0, 0, 0), (0, 0, BOGIE), 0.061)
    limb.wheel.cyl("rubber", (-0.066, 0, 0), (0.066, 0, 0), 0.19, n=28)
