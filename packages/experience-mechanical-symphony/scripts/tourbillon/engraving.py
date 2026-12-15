"""Original vector lettering for the enamel cartouche, scales and case band."""

from math import sin, cos
from shapely.affinity import scale

from atelier import stroke, disk, path, turn, Polygon, box, sh, translate, origin


def oval(x, y, w, h, n=40):
    return scale(disk((x, y), 1, n), xfact=w, yfact=h, origin=(x, y))


def serif_letters():
    o = oval(.425, .5, .425, .514) - oval(.425, .5, .301, .459)
    stem = box(.106, 0, .238, 1) | box(0, 0, .342, .04) | box(0, .96, .215, 1)
    curl = Polygon(path((.212, .438), ((.566, .385), (.734, .541), (.734, .732)),
                        ((.734, .899), (.602, 1), (.301, 1)), (.21, 1)))
    bowl = Polygon(path((.235, .492), ((.461, .459), (.587, .515), (.587, .723)),
                        ((.587, .885), (.501, .959), (.235, .956))))
    p = (stem | curl) - bowl
    u = Polygon(path((.102, 1), (.102, .379),
                     ((.102, .116), (.227, -.018), (.487, -.018)),
                     ((.714, -.018), (.802, .14), (.802, .364)), (.802, 1), (.742, 1),
                     (.742, .365), ((.742, .143), (.665, .056), (.49, .056)),
                     ((.325, .056), (.233, .146), (.233, .363)), (.233, 1)))
    u |= box(0, .96, .342, 1) | box(.648, .96, .905, 1)
    s = Polygon(path((0, .286), (.042, .286),
                     ((.094, .138), (.17, .032), (.335, .032)),
                     ((.456, .032), (.562, .086), (.562, .212)),
                     ((.562, .313), (.492, .379), (.273, .482)),
                     ((.105, .566), (.033, .631), (.033, .779)),
                     ((.033, .917), (.159, 1.016), (.326, 1.016)),
                     ((.46, 1.016), (.519, .959), (.551, .975)),
                     (.595, 1.015), (.598, .731), (.558, .731),
                     ((.534, .866), (.458, .968), (.322, .968)),
                     ((.212, .968), (.124, .912), (.124, .816)),
                     ((.124, .716), (.178, .685), (.393, .579)),
                     ((.602, .48), (.663, .377), (.663, .252)),
                     ((.663, .088), (.53, -.018), (.338, -.018)),
                     ((.231, -.018), (.161, .002), (.079, .047)),
                     (.024, -.002), (0, -.002)))
    i = box(.12, 0, .25, 1) | box(0, 0, .368, .04) | box(0, .96, .368, 1)
    return {"O": o, "P": p, "U": u, "S": s, "I": i}


def numerals():
    def line(*points):
        return stroke(points, .113, n=2, cap="square")
    zero = oval(.338, .5, .338, .52, 24) - oval(.338, .5, .226, .411, 24)
    two = line((.07, .764), (.115, .88), (.24, .957), (.394, .957),
               (.528, .924), (.6, .8), (.58, .658), (.051, .056), (.617, .056))
    four = line((.492, .043), (.492, .95), (.437, .95), (.047, .344), (.047, .29), (.625, .29))
    eight = oval(.335, .718, .305, .286, 20) | oval(.335, .283, .335, .303, 20)
    eight -= oval(.335, .718, .196, .176, 20) | oval(.335, .283, .221, .194, 20)
    h = line((.055, .055), (.055, .945)) | line((.688, .055), (.688, .945)) | box(.05, .455, .68, .568)
    return {"0": zero, "2": two, "4": four, "8": eight, "H": h, "·": disk((.10, .49), .09, 16)}


LETTERS = {**serif_letters(), **numerals()}


def inscription(text, height, center=origin, spacing=.18, curve=0, reverse=False):
    """Place a line on a baseline whose centre of curvature lies below the text."""
    glyphs = []
    x = 0.
    for char in text:
        if char == " ":
            x += height * .45
            continue
        shape = LETTERS[char]
        left, _, right, _ = shape.bounds
        width = (right-left) * height
        glyphs.append((x + width / 2, scale(translate(shape, -(right + left)/2, -.5),
                                             xfact=height, yfact=height, origin=origin)))
        x += width + spacing * height
    width = x - spacing * height
    line = []
    for cursor, glyph in glyphs:
        u = cursor - width/2
        if curve:
            angle = u / curve
            glyph = turn(glyph, -angle)
            offset = (curve * sin(angle), curve * (cos(angle) - 1))
        else:
            offset = (u, 0)
        line.append(translate(glyph, *offset))
    label = sh.union_all(line)
    if reverse:
        label = scale(label, xfact=-1, yfact=1, origin=origin)
    return translate(label, *center)
