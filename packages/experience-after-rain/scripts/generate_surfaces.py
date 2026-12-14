"""Build the original tileable material maps for After Rain. See SURFACES.md."""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


def smooth(lo, hi, value):
    t = np.clip((value - lo) / (hi - lo), 0, 1)
    return t * t * (3 - 2 * t)


def blur(data, radius):
    pad = int(np.ceil(radius * 3))
    offsets = np.arange(-pad, pad + 1)
    weights = np.exp(-0.5 * (offsets / radius) ** 2)
    weights = (weights / weights.sum()).astype(np.float32)
    for axis in (0, 1):
        data = sum(q * np.roll(data, i, axis=axis) for i, q in zip(offsets, weights))
    return data


class Field:
    """A periodic pixel grid. Every noise octave shares the same tile boundary."""

    def __init__(self, width, height, seed):
        self.rng = np.random.default_rng(seed)
        self.shape = (height, width)
        self.y, self.x = np.indices(self.shape, dtype=np.float32) + 0.5

    def grit(self):
        return self.rng.standard_normal(self.shape, dtype=np.float32)

    def noise(self, columns, rows=None):
        h, w = self.shape
        if rows is None:
            rows = max(1, round(h * columns / w))
        grid = self.rng.standard_normal((rows, columns), dtype=np.float32)
        noise = Image.fromarray(np.pad(grid, 2, mode="wrap"))
        return np.asarray(
            noise.resize((w, h), Image.Resampling.BICUBIC, box=(2, 2, columns + 2, rows + 2))
        )

    def fractal(self, columns, octaves, falloff=0.62, rows=None):
        result = np.zeros(self.shape, np.float32)
        for index in range(octaves):
            scale = 2 ** index
            result += falloff ** index * self.noise(columns * scale, rows * scale if rows else None)
        return (result - result.mean()) / result.std()

    def displace(self, data, dx, dy):
        x, y = self.x - 0.5 + dx, self.y - 0.5 + dy
        xi, yi = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
        fx, fy = x % 1, y % 1
        result = np.zeros_like(data)
        h, w = data.shape
        for i, wx in enumerate((1 - fx, fx)):
            for j, wy in enumerate((1 - fy, fy)):
                result += wx * wy * data[(yi + j) % h, (xi + i) % w]
        return result

    def fractures(self, paths):
        """Midpoint-displaced paths with interrupted, eroded lips and fine branches."""
        h, w = self.shape
        mask = Image.new("L", (2 * w, 2 * h))
        draw = ImageDraw.Draw(mask)

        def split(a, b, output):
            delta = b - a
            if delta @ delta < 10:
                output.append(b)
                return
            midpoint = (a + b) / 2
            midpoint += self.rng.normal(0, 0.1) * np.array([-delta[1], delta[0]])
            split(a, midpoint, output)
            split(midpoint, b, output)

        for width, route in paths:
            line = [np.array(route[0]) * 2]
            for point in route[1:]:
                split(line[-1], np.array(point) * 2, line)
            points = np.rint(line).astype(np.int32)
            for j in (-2 * h, 0, 2 * h):
                for i in (-2 * w, 0, 2 * w):
                    offset = points + np.array([i, j], np.int32)
                    draw.line(list(map(tuple, offset)), fill=255, width=round(width * 2), joint="curve")
        crack = np.asarray(mask.resize((w, h), Image.Resampling.LANCZOS), np.float32) / 255
        return smooth(0, 0.85, blur(crack, 0.56) + self.noise(w // 4) * 0.14 + self.grit() * 0.08) * smooth(
            0, 0.12, blur(crack, 1.3)
        )


def encode(directory, name, channels, quality, size=None):
    data = np.stack(channels, axis=-1)
    image = Image.fromarray(np.rint(data).clip(0, 255).astype(np.uint8))
    if size:
        image = image.resize(size, Image.Resampling.LANCZOS)
    if name.endswith("-relief"):
        # Keep both slopes independent. Chroma subsampling introduced a diagonal
        # bias in reflections from grain on the asphalt.
        path = directory / f"{name}.jpg"
        image.save(path, quality=quality, subsampling=0, optimize=True)
    else:
        path = directory / f"{name}.webp"
        image.save(path, method=6, quality=quality)
    print(f"{path.name:<24s} {path.stat().st_size / 1024:6.1f} KiB")


def relief_map(directory, name, height, roughness, pixel_mm, quality, size=None):
    """Central differences in millimetres, with +V toward the top of the image."""
    dx = (np.roll(height, 1, axis=1) - np.roll(height, -1, axis=1)) / (2 * pixel_mm)
    dy = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) / (2 * pixel_mm)
    inv_length = 1 / np.sqrt(1 + dx * dx + dy * dy)
    encode(directory, name + "-relief", (
        127.5 * (1 + dx * inv_length), 127.5 * (1 + dy * inv_length), 255 * roughness,
    ), quality=quality, size=size)


def aggregate(field):
    """Chipped and rounded cell interiors embedded in a dark tar binder."""
    count = 410
    h, w = field.shape
    x = field.x * (count / w) + 0.05 * field.noise(w // 4)
    y = field.y * (count / h) + 0.05 * field.noise(h // 4)
    base_x = np.floor(x).astype(np.int32)
    base_y = np.floor(y).astype(np.int32)
    seeds = field.rng.random((3, count, count), dtype=np.float32)
    nearest = np.full(field.shape, 100, np.float32)
    second = nearest.copy()
    mineral = np.zeros_like(nearest)
    for j in (-1, 0, 1):
        for i in (-1, 0, 1):
            x_cell, y_cell = base_x + i, base_y + j
            offsets = seeds[:, y_cell % count, x_cell % count]
            dx = (x - x_cell.astype(np.float32)) - offsets[0]
            dy = (y - y_cell.astype(np.float32)) - offsets[1]
            dist = dx * dx + dy * dy
            mineral = np.where(dist < nearest, offsets[2], mineral)
            second = np.where(dist < nearest, nearest, np.minimum(second, dist))
            nearest = np.minimum(nearest, dist)
    margin = np.minimum(second - nearest, 0.34 - nearest) + 0.04 * field.grit()
    return smooth(0.02, 0.23, margin), mineral


def asphalt(directory):
    n = 2048
    field = Field(n, n, 99731)
    grit = field.grit()
    grain = field.fractal(150, 4, 0.84)
    coarse = field.fractal(7, 6, 0.78)
    chips, mineral = aggregate(field)

    # Coordinates in metres relative to the lane centre, measured away from the start.
    routes = [
        (3.2, [(-2.8, 0.41), (-1.24, 1.12), (-0.82, 1.54), (-0.89, 2.47), (-0.42, 3.21)]),
        (1.9, [(-1.24, 1.12), (-1.41, 1.97), (-1.16, 2.25), (-0.89, 2.47)]),
        (1.3, [(-1.41, 1.97), (-1.87, 2.03), (-2.21, 1.42)]),
        (1.2, [(-0.82, 1.54), (-0.21, 1.58), (0.15, 1.37)]),
        (1.1, [(-1.16, 2.25), (-1.12, 2.67), (-1.45, 3.04)]),
        (1.6, [(-0.89, 2.47), (-0.32, 2.13), (0.12, 2.45), (0.74, 2.17)]),
        (2.4, [(1.67, 1.9), (1.86, 2.9), (1.51, 3.85), (1.67, 5.15), (1.28, 6.25)]),
        (3.3, [(2.54, 4.28), (1.51, 3.85), (0.68, 4.1), (0.41, 4.63), (-0.55, 4.71)]),
        (1.1, [(0.68, 4.1), (0.74, 3.88), (0.46, 3.65), (0.17, 3.63)]),
        (1.4, [(1.67, 5.15), (1.09, 4.97), (0.68, 4.1)]),
        (1.2, [(-2.56, 4.8), (-1.27, 4.39), (-1.03, 4.09)]),
    ]
    cracks = field.fractures([
        (width, [(x * n / 6, (1 - s / 6) * n) for x, s in path])
        for width, path in routes
    ])
    breaks = field.fractal(14, 5)
    cracks *= smooth(-1.67, -0.28, breaks)
    lips = blur(cracks, 3)
    quartz = chips * (mineral ** 11)
    pits = smooth(-1.42, -2.67, grain * 0.85 + 0.62 * grit)
    bleaching = smooth(0.48, 1.97, coarse)
    values = 67 + 5.3 * coarse + 6.5 * grain + 10.5 * grit + 7 * bleaching
    values += chips * (6 + 24 * mineral) + 44 * quartz - 30 * pits
    values *= (1 - 0.71 * cracks) * (1 - 0.31 * lips)
    tone = field.fractal(48, 4, 0.76) * 2.5 + chips * (mineral - 0.5) * 12
    size = (1536, 1536)
    encode(directory, "asphalt", (values + tone, values, values + 1 - tone), quality=78, size=size)

    relief = 1.61 * chips + 0.32 * grit + 0.33 * grain - 0.9 * pits - 3.7 * cracks - 1.95 * lips
    rough = 0.84 - 0.05 * chips - 0.15 * quartz + 0.06 * grain + 0.04 * grit + 0.09 * cracks
    relief_map(directory, "asphalt", relief, rough, 6000 / n, quality=71, size=size)


def cover(directory):
    """600 mm iron cover with a cast ginkgo leaf and three courses of anti-slip lugs."""
    n = 512
    field = Field(n, n, 715)
    x, y = field.x - n / 2, field.y - n / 2
    r = np.hypot(x, y)
    theta = np.arctan2(y, x)
    grit = field.grit()
    corrosion = field.fractal(10, 5, 0.76)

    def bevel(dist):
        return smooth(1.1, -1.1, dist + 0.21 * grit)

    def ring(center, width):
        return bevel(np.abs(r - center) - width / 2)

    def repeat(count, phase=0):
        step = 2 * np.pi / count
        return ((theta + phase + step / 2) % step - step / 2) * r

    rim = ring(243, 14)
    seam = ring(234, 4) + smooth(249, 252, r)
    cast = rim + ring(226, 9) + ring(62, 6) + ring(51, 2.6)
    cast += ring(107, 4) + ring(148, 4)
    for center, count, sign in [(86, 12, 1), (127, 18, -1), (168, 24, 1)]:
        t = np.abs(repeat(count, np.pi / count))
        d = np.abs(r - center - sign * (7.8 - t * 0.79))
        cast += bevel(np.maximum(t - 17.2, d - 5.8))

    # The two rectangular lifting slots alternate with circular drainage holes.
    distance = np.hypot(r - 203, repeat(20))
    slots = (np.abs(x) > 174) & (np.abs(y) < 28)
    cast += np.maximum(bevel(distance - 14), ring(203, 6))
    pull = np.maximum(np.abs(np.abs(x) - 203) - 3.4, np.abs(y) - 10.4)
    holes = bevel(np.where(slots, np.minimum(pull, distance - 5.7), distance - 5.7))
    rivets = bevel(np.hypot(r - 243, repeat(52)) - 2.7)
    cast -= rivets * 0.33

    # A fan with a notched edge and ribs, above a curved stem.
    a = np.arctan2(x, 12 - y)
    length = np.hypot(x, 12 - y)
    fan = 46 + 0.76 * np.cos(19 * a) - 12 * np.exp(-(a / 0.095) ** 2)
    leaf = bevel(np.maximum(length - fan, (np.abs(a) - 1.05) * length))
    ribs = smooth(0.65, 1, np.cos(a * 23)) * smooth(12, 23, length) * smooth(3, 8, fan - length)
    stem = bevel(np.maximum(np.abs(x + (y - 10) ** 2 * 0.016) - 2.4, np.abs(y - 19) - 16))
    cast += np.maximum(leaf * (1 - 0.7 * ribs), stem)
    cast = np.clip(cast - holes - seam, 0, 1)

    pits = smooth(1.47, 2.85, 0.47 * corrosion - 0.84 * grit)
    oxide = smooth(0.51, 1.95, corrosion - cast + 0.53 * grit) * (1 - seam)
    wear = cast * (0.86 + 0.14 * field.fractal(5, 4))
    occlusion = np.maximum(0, blur(cast, 2.1) - cast)
    value = 54 + 43 * wear - 37 * occlusion + 9 * grit + 6 * corrosion - 22 * pits
    value *= 1 - 0.9 * holes - 0.8 * seam
    encode(directory, "cover", (value + 20 * oxide, value + 2, value - 3 - 12 * oxide), quality=85)
    elevation = 3.2 * cast - 5.6 * holes - 3 * seam - 0.68 * pits + 0.09 * grit + 0.12 * corrosion
    rough = 0.47 - 0.23 * wear + 0.1 * oxide + 0.052 * grit + 0.38 * holes + 0.26 * seam
    relief_map(directory, "cover", elevation, rough, 600 / (n * 0.98), quality=81)


def puddles(directory):
    """Wheel ruts, shallow basins and discoloured utility cuts over an 18 metre run."""
    w, h = 512, 2048
    field = Field(w, h, 39091)
    x = (field.x / w - 0.5) * 4.12
    s = (1 - field.y / h) * 18
    pavement = field.fractal(6, 6, 0.7)
    micro = field.fractal(67, 4, 0.82)
    ruts = np.abs(x - 0.14 * field.fractal(2, 2, rows=4))
    curb = smooth(1.63, 2.05, np.abs(x))
    height = -0.29 * np.exp(-((ruts - 0.72) / 0.28) ** 2) - 0.61 * curb
    # Deform overlapping shallow basins before adding a second, smaller band of relief.
    u = x + 0.113 * field.fractal(4, 6, 0.68)
    v = s + 0.154 * field.fractal(3, 6, 0.7)
    for cx, cy, width, length, depth in [
        (-1.64, -0.8, 0.55, 1.74, 0.87),
        (0.69, -1.54, 0.56, 0.37, 0.98),
        (0.03, 1.23, 1.06, 1.73, 1.54),
        (1.24, 2.45, 0.47, 2.25, 1.24),
        (-0.67, 4.66, 0.81, 1.75, 1.06),
        (0.19, 7.42, 0.49, 1.04, 1.23),
        (-1.28, 8.15, 0.27, 0.64, 1.36),
        (1.43, 9.15, 0.54, 1.23, 1.06),
        (0.74, 11.91, 0.59, 1.72, 1.23),
        (-0.82, 12.34, 1.21, 0.49, 1.27),
        (-1.09, 13.77, 0.53, 0.22, 1.17),
        (-0.43, 15.12, 0.41, 0.66, 1.19),
    ]:
        dist = ((u - cx) / width) ** 2 + (((v - cy + 9) % 18 - 9) / length) ** 2
        height -= depth * np.exp(-dist)
    height += 0.32 * pavement + 0.132 * micro + 0.03 * field.grit()
    height = 0.4 + (height - np.quantile(height, 0.27)) * 0.36

    # Patches darken the underlying tar, independently of the areas of standing water.
    xj = x + 0.013 * field.fractal(10, 5, 0.8)
    sj = s + 0.016 * field.fractal(8, 6, 0.8)
    damage = 0.985 - 0.15 * curb - 0.077 * np.maximum(micro, 0)
    for cx, cy, width, length in [
        (1.62, 0.09, 0.47, 3.65),
        (-0.24, 5.65, 1.44, 0.32),
        (-1.2, 7.52, 0.31, 1.6),
        (1.26, 11.78, 0.23, 0.67),
        (-0.74, 14.43, 0.53, 1.28),
    ]:
        edge = np.maximum(np.abs(xj - cx) - width, np.abs((sj - cy + 9) % 18 - 9) - length)
        damage -= 0.16 * smooth(0.02, -0.02, edge) + 0.29 * np.exp(-(edge / 0.021) ** 2)
    encode(directory, "puddles", (255 * height, 255 * damage, 127 + 42 * micro), quality=88)


def finish(directory, name, albedo, elevation, roughness, size=None):
    encode(directory, name, albedo, quality=76, size=size)
    # Keep the blue channel correlated with height so fine pores survive chroma subsampling.
    detail = (255 * elevation, 255 * roughness, 255 * elevation)
    encode(directory, name + "-detail", detail, quality=69, size=size)


def mortar(field):
    """Stone fines and isolated pinholes in a worn cement surface."""
    w = field.shape[1]
    sand = field.fractal(w // 14, 4, 0.84)
    pits = smooth(1.88, 2.94, 0.68 * field.noise(w // 3) + 0.87 * field.grit())
    grit = 0.42 * sand + 0.72 * field.grit() - 3.8 * pits
    return grit, pits


def concrete(directory):
    field = Field(768, 768, 102)
    grit, pits = mortar(field)
    streak = field.fractal(26, 4, rows=4)
    cloud = field.fractal(5, 7, 0.74)
    lime = smooth(0.67, 1.24, cloud + 0.35 * streak + 0.21 * grit)
    rust = smooth(1.71, 2.8, streak + 0.24 * cloud + 0.31 * grit)
    value = 164 + 13 * grit + 9.6 * cloud + 3 * streak + 14 * lime
    finish(
        directory, "concrete",
        (value + 3 - 20 * rust, value - 32 * rust, value - 7 - 41 * rust),
        0.61 + 0.074 * grit - 0.23 * pits + 0.067 * cloud,
        0.81 + 0.047 * grit + 0.052 * lime + 0.05 * cloud,
        size=(576, 576),
    )


def gutter(directory):
    w, h = 1728, 160
    field = Field(w, h, 5609)
    grit, pits = mortar(field)
    mottling = field.fractal(30, 6, 0.69)
    scum = field.fractal(82, 4, 0.82)
    # UV zero starts at the asphalt lip. The wall side retains more moisture.
    back = np.exp(-field.y / 36)
    street = np.exp(-(h - field.y) / 18)
    damp = smooth(-0.06, 0.79, 0.76 * back + 0.51 * street + 0.22 * mottling + 0.09 * scum)
    moss = smooth(0.44, 0.93, back + 0.15 * scum + 0.12 * grit - 0.12 * mottling)
    cracks = field.fractures([
        (1.6, [(187, 17), (172, 49), (196, 94), (225, 144)]),
        (1.1, [(196, 94), (138, 122)]),
        (1.2, [(659, 123), (706, 113), (778, 146)]),
        (1.5, [(1578, 44), (1644, 62), (1708, 126)]),
        (1.1, [(1644, 62), (1591, 109)]),
    ])
    stains = 36 * damp + 26 * moss + 17 * street
    value = 167 + 16 * grit + 8 * scum + 10 * mottling - stains - 71 * cracks
    finish(
        directory, "gutter",
        (value + 4 - 12 * moss, value, value - 7 - 24 * moss),
        0.63 + 0.08 * grit + 0.042 * scum - 0.18 * pits - 0.39 * cracks + 0.19 * moss,
        0.64 - 0.31 * damp + 0.056 * grit + 0.03 * scum + 0.06 * moss,
        size=(1296, 120),
    )


def block(directory):
    w, h = 2048, 768
    field = Field(w, h, 931)
    grit, pits = mortar(field)
    patina = field.fractal(14, 7, 0.77)
    streaks = field.fractal(62, 5, rows=4)
    # Stack bond with bevelled, chipped arrises and slight variation in the mortar beds.
    x = field.x + 0.69 * field.fractal(22, 5)
    y = field.y + 0.62 * field.fractal(14, 5)
    distance = np.minimum(np.abs((x + 64) % 128 - 64), np.abs((y + 32) % 64 - 32))
    chips = np.maximum(0, -patina * 0.5 - grit * 0.32)
    edge = distance - 1.51 * chips
    face = smooth(1, 4, edge)
    seams = 1 - smooth(0, 1.7, edge)
    batch = field.rng.standard_normal((12, 16), dtype=np.float32)
    shade = batch[(y // 64).astype(int) % 12, (x // 128).astype(int) % 16]

    # Black mildew follows porous mortar and streaks down. Moss tracks damp ground.
    base = (h - field.y) * 2.4 / h
    leaks = field.fractal(16, 4, rows=2) * 0.87 + 0.36 * streaks
    seep = smooth(-1.25, 0.69, field.fractal(4, 4, rows=1) + 0.29 * leaks)
    capillary = np.exp(-base / (0.064 + 0.2 * seep * np.maximum(0.22, 1 + 0.23 * patina)))
    mildew = smooth(0.89, 1.66, 0.57 * patina + 0.74 * leaks - 0.21 * grit
                    + 0.44 * np.exp(-distance / 8) + 1.3 * capillary)
    moss = smooth(0.74, 1.43, 0.57 * mildew + 2.7 * capillary - 0.19 * streaks
                  + 0.21 * patina + 0.24 * grit + 0.13 * chips) * np.maximum(0.2, 1 - base)
    cracks = field.fractures([
        (1.3, [(642, 697), (625, 652), (615, 608), (565, 572)]),
        (0.8, [(615, 608), (677, 577)]),
        (0.9, [(258, 218), (251, 242), (204, 309), (205, 320)]),
        (1, [(830, 511), (889, 444), (902, 395)]),
        (1.5, [(1812, 347), (1776, 386), (1716, 514), (1754, 562), (1744, 610)]),
        (1, [(1716, 514), (1689, 520), (1652, 521)]),
        (0.8, [(1368, 765), (1386, 732), (1383, 705), (1405, 659)]),
    ])
    value = 174 + 10 * shade * face + 14 * grit + 10 * patina - 4 * streaks
    value -= 12 * (1 - face) + 64 * seams + 77 * cracks + 72 * mildew + 49 * capillary
    value *= 1 - 0.52 * moss
    value += 14 * np.exp(-((capillary - 0.21) / 0.18) ** 2) * smooth(-0.1, 0.6, patina)
    finish(
        directory, "block",
        (value + 4 + 15 * moss, value + 26 * moss, value - 6 - 11 * moss - 6 * mildew),
        0.22 + 0.42 * face + 0.075 * grit + 0.04 * shade - 0.14 * pits - 0.4 * cracks + 0.28 * moss,
        0.86 + 0.04 * grit + 0.05 * patina - 0.16 * mildew - 0.26 * capillary,
        size=(1792, 672),
    )


def plaster(directory):
    w = 1024
    field = Field(w, w, 1252)
    grit, pits = mortar(field)
    cloud = field.fractal(6, 6, 0.75)
    stripe = field.fractal(35, 5, 0.62, rows=2)
    runs = field.fractal(104, 3, 0.62, rows=4)
    y = 6 * field.y / w
    length = np.maximum(0.22, 0.52 + 0.16 * stripe + 0.09 * cloud)
    leaks = np.exp(-y / length) * (0.71 + np.maximum(0, stripe + 0.65 * runs))
    runoff = smooth(1.11, 2.7, 0.66 * stripe + 0.25 * cloud + 0.15 * grit + 0.4 * runs)
    damp = np.exp(-(6 - y) / np.maximum(0.12, 0.28 + cloud * 0.09))
    coat = field.fractures([
        (0.6, [(106, 0), (134, 109), (162, 119), (207, 203)]),
        (0.5, [(162, 119), (193, 110), (205, 94)]),
        (0.9, [(730, 1024), (707, 898), (712, 868), (693, 723)]),
        (0.5, [(707, 898), (682, 878), (652, 791), (603, 746)]),
        (0.8, [(14, 541), (-67, 422), (-92, 386), (-117, 357)]),
    ])
    flakes = smooth(1.25, 2.13, 1.4 * damp + 0.35 * grit + 0.25 * cloud + 0.66 * coat)
    value = 201 + 5.9 * cloud + 8.1 * grit - 14 * leaks - 17 * runoff - 37 * damp - 51 * coat
    value -= 34 * flakes
    finish(
        directory, "plaster",
        (value + 4 - 5 * damp, value, value - 10 - 6 * leaks),
        0.58 + 0.086 * grit + 0.033 * cloud - 0.19 * pits - 0.27 * coat - 0.23 * flakes,
        0.86 + 0.04 * grit + 0.04 * cloud - 0.12 * leaks - 0.16 * damp,
    )


def wood(directory):
    w, h = 640, 960
    field = Field(w, h, 1867)
    grit = field.grit()
    weather = field.fractal(11, 6, 0.74, rows=4)
    fibres = field.fractal(105, 3, 0.76, rows=8)
    # Sweep the grain out around elliptical knots before splitting weathered fibres.
    warp = field.fractal(9, 4, 0.47, rows=2) * 4 + 0.43 * fibres
    knots = np.zeros_like(warp)
    for _ in range(17):
        cx, cy = field.rng.random(2) * [w, h]
        radius = field.rng.uniform(2, 9)
        dx = (field.x - cx + w / 2) % w - w / 2
        dy = (field.y - cy + h / 2) % h - h / 2
        dist = np.hypot(dx, dy * 0.61) / radius
        ridges = np.cos(9.2 * dist + 0.28 * grit)
        knots += smooth(2, 0.18, dist) * (0.73 + 0.26 * ridges)
        warp -= 1.27 * dx * np.exp(-0.19 * dist ** 2)
    growth = field.displace(field.fractal(24, 4, rows=2), warp, 0)
    stripe = (field.x + warp) * 88 / w + growth * 0.61
    latewood = np.maximum(0, np.sin(stripe * 2 * np.pi)) ** 3
    slits = smooth(-1.6, -2.7, field.displace(fibres, warp, 0) + 0.25 * grit)
    silvering = smooth(0.31, 2.56, weather + 0.3 * fibres + 0.17 * grit)
    value = 104 + 10 * grit + 10 * fibres + 11 * growth + 6 * weather
    value -= 12 * latewood + 59 * slits + 47 * knots
    finish(
        directory, "wood",
        (value + 42 - 6 * silvering, value + 2 + 12 * silvering, value - 21 + 27 * silvering),
        0.62 + 0.07 * grit + 0.07 * fibres - 0.47 * slits - 0.15 * knots + 0.073 * latewood,
        0.72 + 0.04 * grit + 0.064 * fibres + 0.13 * silvering + 0.07 * slits,
        size=(512, 768),
    )


def tile(directory):
    field = Field(512, 512, 516)
    grit, pits = mortar(field)
    glaze = field.fractal(9, 6, 0.64)
    scale = smooth(1.15, 2.32, glaze + 0.35 * grit)
    value = 95 + 6 * glaze + 4.4 * grit + 12 * scale
    finish(
        directory, "tile",
        (value - 9 + 9 * scale, value, value + 9 - 7 * scale),
        0.61 + 0.044 * grit + 0.1 * glaze - 0.18 * pits,
        0.35 + 0.03 * grit + 0.05 * glaze + 0.14 * scale,
    )


def main():
    materials = (asphalt, puddles, cover, plaster, concrete, gutter, block, wood, tile)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("directory", type=Path, help="Output directory for the surface maps")
    parser.add_argument("--only", choices=[generator.__name__ for generator in materials])
    args = parser.parse_args()
    args.directory.mkdir(exist_ok=True, parents=True)
    for generator in materials:
        if args.only is None or args.only == generator.__name__:
            generator(args.directory)


if __name__ == "__main__":
    main()
