"""Bake the character's original chromatophore, relief and optical maps."""

import bpy
import numpy as np


def smooth(start, end, x):
    t = np.clip((x - start) / (end - start), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, mask):
    return np.asarray(a) + (np.asarray(b) - a) * np.expand_dims(mask, axis=-1)


def noise3(p, seed):
    """Continuous pigment field in body space."""
    rng = np.random.default_rng(seed)
    lattice = rng.uniform(-1, 1, (64, 64, 64))
    base = np.floor(p).astype(np.int32)
    f = smooth(0, 1, p - base)
    result = np.zeros(len(p))
    for i in range(8):
        d = np.array([i & 1, (i >> 1) & 1, i >> 2])
        indices = tuple(((base + d) % 64).T)
        result += lattice[indices] * np.prod(np.where(d, f, 1 - f), axis=1)
    return result


def papillae(p):
    # Small pale warts aggregate irregularly on the upper flank. Use the
    # same mask before decimation and on the reduced mesh during painting.
    cloud = noise3(p * 8.31, 222)
    detail = noise3(p * 28.5, 101)
    dorsal = smooth(1.48, 1.89, p[:, 1] - 0.26 * p[:, 2])
    return smooth(0.31, 0.83, detail) * smooth(-0.43, 0.34, cloud) * dorsal


def paint(p, eyes, frame):
    """Dorsal saddles, bright papillae, orbital rings and pale lateral patches."""
    x, y, z = p.T
    large = noise3(p * 3.45, 5)
    medium = noise3(p * 9.0, 47)
    small = noise3(p * 21.0, 54)
    ridged = noise3((p + 0.015 * large[:, None]) * [12.0, 14.0, 6.0], 11)
    field = large * 0.73 + medium * 0.43 + small * 0.39
    hue = 0.5 + 0.41 * field + 0.22 * ridged + 0.125 * np.sin(13 * y + 7 * x + 5 * large)
    pigment = mix((0.205, 0.024, 0.019), (0.68, 0.142, 0.034), np.clip(hue, 0, 1))
    pigment = mix(pigment, (0.163, 0.025, 0.025), smooth(0.18, 0.55, -field) * 0.83)
    spots = smooth(0.23, 0.78, small + 0.13 * medium)
    pale = smooth(0.28, 0.73, field + ridged * 0.24 + 0.28 * np.maximum(0.0, -z - 0.33))
    pigment = mix(pigment, (0.852, 0.473, 0.247), np.maximum(pale * 0.847, spots * 0.427))
    for _, center, axis in eyes:
        d = (p - center) @ frame(axis).T
        r = np.hypot(d[:, 0], d[:, 1] * 1.18) + 0.018 * small
        vicinity = smooth(-0.23, 0.05, d[:, 2])
        rim = (1 - smooth(0.144, 0.256, r + 0.038 * medium)) * vicinity
        pigment = mix(pigment, (0.116, 0.019, 0.019), rim * 0.87)
        lining = (1 - smooth(0.116, 0.138, r)) * vicinity
        pigment = mix(pigment, (0.201, 0.024, 0.011), lining)
        # Pale ridges concentrate on the lower lid and break into spots
        # farther out. A dark streak drops obliquely from each eye.
        streak = 1 - smooth(0.012, 0.094, np.abs(d[:, 0] + d[:, 1] * np.sign(axis[0]) * 0.33))
        streak *= (1 - smooth(-0.25, -0.091, d[:, 1])) * smooth(-0.55, -0.29, d[:, 1])
        pigment = mix(pigment, (0.163, 0.029, 0.021), streak * vicinity * 0.76)
        ring = (1 - smooth(0.012, 0.045, abs(r - 0.244))) * smooth(-0.17, 0.26, -d[:, 1])
        pigment = mix(pigment, (0.842, 0.433, 0.177), ring * vicinity * smooth(-0.4, 0.45, small) * 0.89)
    pigment = mix(pigment, (0.88, 0.472, 0.188), papillae(p) * 0.7)
    underside = (1 - smooth(0.45, 0.81, y)) * 0.45
    return mix(pigment, (0.507, 0.108, 0.065), underside)


def image_texture(mat, name, color, pos, linear=False):
    h, w, _ = color.shape
    image = bpy.data.images.new(name, width=w, height=h, alpha=False)
    if linear:
        image.colorspace_settings.name = "Non-Color"
    rgba = np.ones((h, w, 4), np.float32)
    rgba[:, :, :3] = np.clip(color, 0, 1)
    image.pixels.foreach_set(rgba.ravel())
    image.update()
    image.pack()
    image.filepath_raw = "//" + name.replace(" ", "_") + ".png"
    texture = mat.node_tree.nodes.new("ShaderNodeTexImage")
    texture.image = image
    texture.location = pos
    return texture


def noise2(uv, n, rng):
    grid = rng.uniform(-1, 1, (n, n)).astype(np.float32)
    x, y = uv * n
    u, v = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    f, g = smooth(0, 1, x - u), smooth(0, 1, y - v)
    return ((1 - f) * grid[v % n, u % n] + f * grid[v % n, (u + 1) % n]) * (1 - g) + (
        (1 - f) * grid[(v + 1) % n, u % n] + f * grid[(v + 1) % n, (u + 1) % n]
    ) * g


def cells(uv, n, rng):
    """Continuous cellular membranes plus isolated chromatophore centers."""
    centers = rng.uniform(0.092, 0.908, (n, n, 3)).astype(np.float32)
    x, y = uv * n
    u, v = np.floor(x).astype(np.int32), np.floor(y).astype(np.int32)
    first, second = np.full_like(x, 10), np.full_like(y, 10)
    hue = np.zeros_like(x)
    for i in (-1, 0, 1):
        for j in (-1, 0, 1):
            px, py, h = centers[(v + j) % n, (u + i) % n].transpose(2, 0, 1)
            d = (x - u - i - px) ** 2 + (y - v - j - py) ** 2
            second = np.minimum(second, np.maximum(d, first))
            hue = np.where(d < first, h, hue)
            first = np.minimum(first, d)
    return np.sqrt(first), np.sqrt(second) - np.sqrt(first), hue


def bake_skin(mat, shader, n):
    rng = np.random.default_rng(42547)
    uv = np.array(np.meshgrid(np.arange(n) / n, np.arange(n) / n), np.float32)
    coarse = noise2(uv, 7, rng)
    patch = noise2(uv, 15, rng)
    grain = noise2(uv, 52, rng)
    speck = noise2(uv, 176, rng)
    fine = rng.uniform(-1, 1, (n, n))
    warp = uv + np.stack((coarse, patch)) * 0.023 + np.stack((grain, speck)) * 0.003
    r, edge, hue = cells(warp, 21, rng)
    pores, _, value = cells(uv, 154, rng)
    spot = (1 - smooth(0.044, 0.24, pores)) * (0.39 + value * 0.64) * (1 + 0.27 * patch)
    film = 1 - smooth(0.017, 0.119, edge)
    ridge = np.exp(-(((edge - 0.124) / 0.113) ** 2))
    nodules = (1 - smooth(0.09, 0.315, r)) * smooth(0.1, 0.89, hue)
    base = 0.768 + 0.146 * patch + 0.087 * grain + 0.088 * speck + 0.105 * fine
    base += 0.183 * film + 0.24 * nodules - 0.039 * ridge + 0.16 * (hue - 0.5)
    # The maps multiply the slower, geometry-bound color field.
    brightness = np.stack((base + 0.048, base, base - 0.028), axis=2)
    brightness = mix(brightness, (0.155, 0.063, 0.047), spot * 0.75)
    brightness = mix(brightness, (1.0, 0.953, 0.783), smooth(0.68, 0.91, grain + 0.29 * speck) * 0.86)
    height = (
        0.039 * patch
        + 0.023 * grain
        + 0.046 * speck
        + 0.016 * fine
        - 0.056 * film
        + 0.076 * ridge
        + 0.50 * nodules
        - 0.086 * spot
        + 0.07 * smooth(0.17, 0.93, grain)
    )
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    normal = np.stack((-dx * 2.7, -dy * 2.7, np.ones_like(dx)), axis=2)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    rough = 0.539 + 0.127 * grain + 0.026 * fine + 0.044 * spot - 0.076 * nodules + 0.031 * coarse
    color = image_texture(mat, "Surface rosettes", brightness, (-800, 490))
    detail = image_texture(mat, "Granular relief", normal * 0.5 + 0.5, (-810, -370), True)
    rough = rough.reshape(n // 2, 2, n // 2, 2).mean(axis=(1, 3))
    finish = image_texture(
        mat, "Epidermal roughness", np.stack((rough, rough, rough), axis=2), (-810, 65), True
    )
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    colors = nodes.new("ShaderNodeVertexColor")
    colors.layer_name = "Pigment"
    colors.location = (-759, 729)
    blend = nodes.new("ShaderNodeMixRGB")
    blend.blend_type = "MULTIPLY"
    blend.inputs[0].default_value = 1
    blend.location = (-424, 454)
    links.new(color.outputs["Color"], blend.inputs[1])
    links.new(colors.outputs["Color"], blend.inputs[2])
    links.new(blend.outputs[0], shader.inputs["Base Color"])
    bump = nodes.new("ShaderNodeNormalMap")
    bump.inputs["Strength"].default_value = 0.64
    bump.location = (-410, -343)
    links.new(detail.outputs["Color"], bump.inputs["Color"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    separate = nodes.new("ShaderNodeSeparateColor")
    separate.location = (-407, 51)
    links.new(finish.outputs["Color"], separate.inputs["Color"])
    links.new(separate.outputs["Green"], shader.inputs["Roughness"])
    shader.inputs["IOR"].default_value = 1.37
    shader.inputs["Subsurface Weight"].default_value = 0.115
    shader.inputs["Subsurface Scale"].default_value = 0.031


def bake_iris(mat, shader, n):
    # Ray-like stromal fibres, dark chromatophores and an irregular pupil
    # bounded by a thin gold limbus. The glint comes from the actual lights.
    rng = np.random.default_rng(22491)
    uv = np.array(np.meshgrid(np.arange(n) / n, np.arange(n) / n), np.float32)
    x, y = uv * 2 - 1
    r = np.hypot(x, 1.04 * y)
    focus = 0.035 * np.sin(12 * x) - 0.054 * x
    ym = y + 0.032 - 0.041 * x * x + 0.069 * focus
    noise = noise2(uv, 218, rng)
    coarse = noise2(uv, 32, rng)
    p = (abs(x / 0.473) ** 3.71 + abs(ym / 0.151) ** 2.23) ** 0.35
    p += 0.019 * coarse + 0.01 * noise
    angle = np.arctan2(ym * 2.1, x) / np.pi * 0.5 + 0.5
    radial = np.stack((angle + 0.012 * coarse, r * 0.079))
    spoke = noise2(radial, 222, rng) + 0.67 * noise2(radial, 84, rng)
    centers, _, size = cells(uv, 87, rng)
    fleck = (1 - smooth(0.094, 0.26 + 0.11 * size, centers)) * smooth(0.11, 0.43, r + 0.18)
    iris = mix((0.767, 0.309, 0.074), (1.0, 0.693, 0.135), smooth(-0.42, 0.37, -y + spoke * 0.36))
    iris += (spoke * 0.12 + noise * 0.129 + coarse * 0.082)[:, :, None]
    iris = mix(iris, (1.0, 0.839, 0.475), (1 - smooth(0.405, 0.67, r)) * smooth(0.21, 0.54, -y) * 0.59)
    iris = mix(iris, (0.078, 0.031, 0.013), fleck * 0.845)
    iris = mix(iris, (0.17, 0.048, 0.021), smooth(0.438, 0.741, r + 0.052 * coarse))
    iris = mix(iris, (0.94, 0.702, 0.365), 1 - smooth(0.98, 1.11, p))
    iris = mix(iris, (0.008, 0.011, 0.016), 1 - smooth(0.967, 1.003, p))
    texture = image_texture(mat, "Amber fibre iris", iris, (-463, 305))
    mat.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["IOR"].default_value = 1.414
    shader.inputs["Roughness"].default_value = 0.156
    shader.inputs["Coat Weight"].default_value = 0.69
    shader.inputs["Coat Roughness"].default_value = 0.139
