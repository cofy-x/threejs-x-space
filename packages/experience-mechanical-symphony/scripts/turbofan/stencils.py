"""Original single-line maintenance stencils conforming to cylindrical fairings."""

from math import pi
from machining import polar


# Stroke paths on a 5 by 8 em square, origin at the lower left.
GLYPHS = {
    "1": ("062820", "0040"),
    "8": ("14050718485755441403011040515344",),
    "B": ("00084857554404", "4453514000"),
    "I": ("2820", "0040", "0848"),
    "F": ("000858", "0444"),
    "L": ("080050",),
    "T": ("0858", "2820"),
    "-": ("0444",),
}


def stencil(blank, text, radius, angle, z, height, side=1):
    """Place legible marks on both sides. x runs from intake to exhaust at +X."""
    em = height / 8
    for i, char in enumerate(text):
        x0 = (i - len(text) / 2) * 8 + 1.5
        for j, line in enumerate(GLYPHS[char]):
            points = [polar(radius + j * 0.00014, angle - side * (int(y) - 4) * em / radius,
                            z - side * (int(x) + x0) * em) for x, y in zip(line[::2], line[1::2])]
            for a, b in zip(points, points[1:]):
                blank.beam("Porcelain", a, b, em * 0.755, em * 0.755)


def service_marks(stock):
    for side in (-1, 1):
        a = side * pi / 2
        stencil(stock, "B-18", 1.775, a - side * 0.397, 1.639, 0.101, side)
        stock.sleeve("Porcelain", 1.776, 0.402, 1.639, 0.008, a - side * 0.355, 0.0028, 2)
        for dz, length in ((-0.099, 0.174), (0.124, 0.122)):
            stock.sleeve("Porcelain", 1.776, length, 1.639 + dz, 0.007, a - side * 0.347, 0.003, 2)
        # A datum and short flanking tick marks, beside the access panel.
        for i in (-1, 0, 1):
            stock.sleeve("Saffron", 1.771, 0.091 if i == 0 else 0.039, 1.9, 0.012,
                         a + side * i * 0.012, 0.005, 2)
        # Small lift-point arrow, next to the front trunnion.
        b = side * 2.093
        stencil(stock, "LIFT", 1.775, b, 1.714, 0.043, side)
        for i in (-1, 1):
            stock.beam("Porcelain", polar(1.775, b, 1.528),
                       polar(1.775, b + i * 0.016, 1.561), 0.008, 0.008)
        stock.sleeve("Porcelain", 1.777, 0.081, 1.568, 0.008, b, 0.004, 2)
