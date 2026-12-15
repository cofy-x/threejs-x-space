"""A one-sided rotating cage, roller, pallets and fifteen club teeth."""

from math import pi, tau, cos, sin
from shapely.affinity import scale

from atelier import (
    AXES, TRAIN, plate, ring, lathe, disk, stroke, origin, sh, path,
    Polygon, turn, screw, jewel, sector, polar, round_corners,
)
from wheels import pierce, spring


RATE = TRAIN["escapement"]
POSTS = [pi / 3, pi, 5 * pi / 3]


def escape_profile():
    teeth = RATE["toothCount"]
    tip = RATE["tipRadius"]
    club = [(.117, -.34), (.123, -.23), (.147, -.146), (.168, -.068),
            (tip, 0), (.179, .12), (.17, .155), (.156, .126),
            (.138, .209), (.122, .322), (.117, .43)]
    outline = Polygon([polar(r, 5*pi/6 + tau * (n + offset) / teeth)
                       for n in range(teeth) for r, offset in club])
    return pierce(outline, .104, .031, 5, .17, .12) - disk(origin, .008, 24)


def stones():
    # The locks subtend 60° at the escape staff, or exactly 2.5 teeth.
    # At one bank a tooth rests on the entry stone. Half a pitch later another
    # tooth meets the exit stone. Their two tiny tips lie on the addendum circle.
    x = AXES["Escape"][0] - AXES["Fork"][0]
    for side in (-1, 1):
        angle = side * 5 * pi / 6
        contact = polar(RATE["tipRadius"], angle, (x, 0))
        taper = Polygon([contact, polar(.035, angle - .5, contact),
                         polar(.038, angle + .4, contact), polar(.01, angle + .75, contact)])
        yield turn(taper, side * RATE["forkLimit"])


def roller_path(phase):
    """Impulse pin centre expressed in the rocking lever's coordinates."""
    u = max(0, min(1, phase / RATE["liftFraction"] + .5))
    bank = RATE["forkLimit"] * (2*u*u*(3-2*u) - 1)
    balance = -RATE["amplitude"] * sin(pi * phase)
    x = .054 * cos(balance) - AXES["Fork"][0]
    y = .054 * sin(balance)
    return (x*cos(bank) + y*sin(bank), y*cos(bank) - x*sin(bank))


def check_locks(fork):
    cx, _ = AXES["Escape"]
    ex = escape_profile()
    limits = tuple(stones())
    for index in range(241):
        t = index / 120
        wheel = sh.transform(turn(ex, -t*pi/RATE["toothCount"]), lambda p: p + [cx, 0])
        bank = (1 - 2*abs(t-1)) * RATE["forkLimit"]
        for i, part in enumerate((*limits, fork)):
            lever = sh.transform(turn(part, bank), lambda p: p + AXES["Fork"])
            if (t in (0, 2) and i == 1) or (t == 1 and i == 0):
                assert wheel.distance(lever) < 1e-6
            assert wheel.intersection(lever).area < 1e-10
    for i in range(-300, 301):
        x, y = roller_path(i / 600)
        for side in (-1, 1):
            assert sh.Point(x, side*y).distance(fork) > .0052


def lower_cage():
    cage = "Carriage"
    lower = disk(origin, .552, 112) - disk(origin, .503, 100)
    arms = [stroke([origin, polar(.536, a)], .057) for a in POSTS]
    for a in POSTS:
        arms.append(disk(polar(.536, a), .044, 32))
    post = (.387, .243)
    arms.extend([stroke([origin, AXES["Escape"], post, polar(.536, POSTS[0])], .062),
                 disk(origin, .07), disk(AXES["Escape"], .05)])
    base = round_corners(sh.union_all([lower, *arms]), .018)
    base -= disk(AXES["Escape"], .012, 24)
    base -= disk(AXES["Fork"], .011, 24)
    plate(cage, "Three-foot cantilever", "Blue", base, -.174, -.148, .004, "Mirror")
    # The escape post lies between the balance and the wheel, clear of both.
    ring(cage, "Escape post", "Steel", post, 0, .021, -.148, -.047, .003, 24)
    cap = stroke([AXES["Escape"], post], .034) | disk(AXES["Escape"], .041)
    cap = (cap | disk(post, .024, 24)) - disk(AXES["Escape"], .019, 24)
    plate(cage, "Escape cock", "Steel", cap, -.045, -.024, .003, "Mirror")
    jewel(cage, AXES["Escape"], -.022, .024, n=24)
    screw(cage, post, -.023, .015)
    for n, angle in enumerate(POSTS):
        center = polar(.536, angle)
        lathe(cage, "Turned pillar", "Mirror",
              [(.034, -.148), (.034, -.123), (.027, -.11), (.025, .174),
               (.035, .187), (.035, .210), (0, .210), (0, -.148)], 32, center=center)
        ring(cage, "Pillar collar", "Blue", center, .025, .03, -.09, -.07, .002, 24)


def lever():
    plate("Escape", "Club-tooth escape wheel", "Mirror", escape_profile(),
          -.097, -.074, .00165, "Steel")
    ring("Escape", "Escape pivot", "Mirror", origin, 0, .0048, -.237, -.0321, .001, 24)
    ring("Escape", "Escape rim", "Gilt", origin, .009, .021, -.073, -.064, .0011, 24)

    fork = disk(origin, .023, 32)
    for side in (-1, 1):
        branch = stroke(path(origin, ((.014, side*.034), (-.008, side*.085), (.023, side*.121))),
                        .018, 4)
        fork |= branch
    fork |= stroke([origin, (-.052, 0)], .024)
    for side in (-1, 1):
        fork |= stroke([(-.037, 0), (-.05, .013*side), (-.061, .02*side)], .018, 4)
    # Mill the slot with the swept pin, leaving half a micron per side.
    sweep = [roller_path(j / 1800) for j in range(-135, 136)]
    fork = (fork - stroke(sweep, .0105, 4)).simplify(.00003)
    for stone in stones():
        fork -= stone.buffer(.0001)
        plate("Fork", "Pallet stone", "Corundum", stone, -.101, -.07)
    check_locks(fork)
    plate("Fork", "Twin banking horns", "Steel", fork, -.097, -.074, .00145, "Mirror")
    ring("Fork", "Lever staff", "Steel", origin, 0, .0095, -.17, -.034, .001, 24)
    ring("Fork", "Pallet jewel", "Corundum", origin, .01, .017, -.072, -.055, .002, 24)
    ring("Balance", "Roller table", "Mirror", origin, .016, .06, -.065, -.048, .003, 40)
    ring("Balance", "Impulse jewel", "Corundum", (.054, 0), 0, .0052, -.098, -.064, .001, 16)


def oscillator():
    lathe("Balance", "Balance staff", "Mirror",
          [(.011, -.143), (.016, -.128), (.016, .184), (.011, .196),
           (.011, .235), (0, .235), (0, -.143)], 32)
    ring("Balance", "Staff collet", "Blue", origin, .016, .053, .021, .18, .003, 40)
    # The rim is hollowed beneath the lip. Opposed weight pairs can be set independently.
    lathe("Balance", "Undercut balance rim", "Gilt",
          [(.437, .046), (.453, .046), (.46, .053), (.46, .087),
           (.455, .093), (.417, .093), (.41, .087), (.41, .071),
           (.437, .071)], 128)
    ring("Balance", "Rim witness", "Gold", origin, .438, .446, .093, .096, .001, 96)
    beams = disk(origin, .095) - disk(origin, .053)
    for j in range(3):
        shape = Polygon(path((.063, -.048), ((.183, -.029), (.295, -.014), (.437, -.043)),
                             (.437, .043), ((.295, .014), (.183, .029), (.063, .048))))
        slot = stroke([(.134, 0), (.328, 0)], .015)
        beams |= turn(shape - slot, j*tau/3 + .35)
    plate("Balance", "Balance arms", "Frost", beams, .041, .068, .0038, "Gold")
    for j in range(12):
        a = .35 + (j + .5) * tau / 12
        center = polar(.472, a)
        ring("Balance", "Timing mass", "Gilt", center, 0, .024, .047, .088, .003, 16)
        screw("Balance", center, .088, .0145, a, color="Mirror")
    spring("Hairspring", "hairspring", "Blue", 680, TRAIN["hairspring"]["turns"])
    stud = polar(.282, 2*pi/3)
    ring("Carriage", "Stud pin", "Mirror", stud, 0, .0078, .142, .205, .002, 20)
    arm = sector(origin, .26, .306, 1.114, 2.23, 34)
    plate("Carriage", "Stud carrier", "Gilt", arm, .182, .207, .003, "Gold")
    screw("Carriage", stud, .207, .014, .4)
    ring("Carriage", "Stud arm pin", "Mirror", polar(.282, 1.231), 0, .016, .207, .21, .0004, 24)


def upper_cage():
    cage = "UpperCage"
    crown = disk(origin, .109, 64)
    for a in POSTS:
        feather = Polygon(path((.061, -.077), ((.18, -.036), (.319, .095), (.534, -.034)),
                               (.534, .034), ((.328, .143), (.262, .065), (.068, .072))))
        slit = Polygon(path((.152, .014), ((.261, .031), (.333, .092), (.457, .035)),
                            ((.334, .071), (.262, .004), (.152, .014))))
        crown |= turn(feather - slit, a)
        crown |= disk(polar(.536, a), .042, 32)
    crown = round_corners(crown, .006) - disk(origin, .072, 48)
    plate(cage, "Flying feather bridge", "Steel", crown, .21, .246, .0048, "Mirror")
    ring(cage, "Suspension seat", "Blue", origin, .053, .097, .238, .254, .002, 48)
    jewel(cage, origin, .259, .057, cap=True, n=72)
    keeper = sector(origin, .039, .045, -.64, pi+.64)
    for sign in (-1, 1):
        tail = stroke(path((.033, -.024), ((.048, -.042), (.012, -.052), (.018, -.072))),
                      .0055, 4)
        keeper |= scale(tail, xfact=sign, yfact=1, origin=origin)
        seat = (.018 * sign, -.072)
        ring(cage, "Keeper hinge", "Gilt", seat, 0, .0072, .26, .285, .0012, 20)
        ring(cage, "Keeper cap", "Gold", seat, 0, .0062, .285, .292, .001, 20)
    plate(cage, "Lyre keeper", "Gilt", keeper, .285, .29, .0011)
    for i, a in enumerate(POSTS):
        screw(cage, polar(.536, a), .246, .026, .4+i*1.61)
    # A slender small-seconds hand on the rotating carriage, visible above the ring.
    hand = Polygon([(-.016, .09), (-.009, .495), (-.026, .511),
                    (0, .646), (.026, .511), (.009, .495), (.016, .09)])
    ring(cage, "Pointer stud", "Gold", (0, .095), 0, .017, .246, .261, .002, 20)
    plate(cage, "Small seconds pointer", "Gold", hand, .261, .273, .002)
    plate(cage, "Fired point", "Blue", Polygon([(-.012, .516), (0, .615), (.012, .516)]),
          .273, .276)


def build():
    lower_cage()
    lever()
    oscillator()
    upper_cage()
