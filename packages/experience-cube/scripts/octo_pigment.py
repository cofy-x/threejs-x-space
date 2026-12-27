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


def paint(p, eyes, frame):
    """The warm belly, coral back and a constellation above the near eye."""
    x, y, z = p.T
    cloud = noise3(p * 4.7, 5)
    shade = smooth(0.91, 2.33, y - z * 0.45 + cloud * 0.118)
    pigment = mix((0.98, 0.268, 0.112), (0.755, 0.093, 0.052), shade)
    pigment *= (1 + 0.03 * cloud + 0.033 * noise3(p * 18, 54))[:, None]
    for _, center, axis in eyes:
        d = (p - center) @ frame(axis).T
        r = np.hypot(d[:, 0], d[:, 1] * 1.035)
        vicinity = smooth(-0.13, 0.13, d[:, 2])
        under = smooth(-0.04, 0.26, -d[:, 1]) * (1 - smooth(0.28, 0.49, r))
        pigment = mix(pigment, (1, 0.389, 0.158), under * vicinity * 0.71)
        lining = (1 - smooth(0.244, 0.293, r)) * vicinity
        pigment = mix(pigment, (0.364, 0.048, 0.025), lining)
    # Project a short arc on the flank in rest space so it follows the
    # character through breathing and head tilts without a UV seam.
    u = 0.86 * (x + 0.165) + 0.51 * (z + 0.315) - 0.24 * (y - 2.0)
    side = smooth(0.05, 0.32, 0.86 * (z + 0.315) - 0.51 * (x + 0.165))
    for cx, cy, size in (
        (-0.672, 1.935, 0.031), (-0.534, 2.024, 0.047),
        (-0.364, 2.076, 0.054), (-0.204, 2.091, 0.033), (-0.103, 2.085, 0.017),
    ):
        dist = np.hypot(u - cx, (y - cy) * 1.07)
        mark = 1 - smooth(size - 0.007, size + 0.007, dist)
        pigment = mix(pigment, (1, 0.717, 0.365), mark * side)
    return pigment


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
    # Small, low-contrast cells soften the skin at a distance. Relief and
    # roughness carry most of the close-range detail in grazing light.
    base = 0.889 + 0.026 * patch + 0.034 * grain + 0.043 * speck + 0.062 * fine
    base += 0.067 * film + 0.053 * nodules + 0.045 * (hue - 0.5)
    brightness = np.stack((base + 0.021, base, base - 0.012), axis=2)
    brightness = mix(brightness, (0.354, 0.181, 0.156), spot * 0.21)
    height = (0.027 * patch + 0.019 * grain + 0.046 * speck + 0.017 * fine
              - 0.019 * film + 0.029 * ridge + 0.087 * nodules - 0.062 * spot)
    dx = np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)
    dy = np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)
    normal = np.stack((-dx * 2.7, -dy * 2.7, np.ones_like(dx)), axis=2)
    normal /= np.linalg.norm(normal, axis=2, keepdims=True)
    rough = 0.603 + 0.077 * grain + 0.026 * fine + 0.044 * spot - 0.076 * nodules + 0.031 * coarse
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
    bump.inputs["Strength"].default_value = 0.43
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
    r = np.hypot(x, y * 1.044)
    noise = noise2(uv, 218, rng)
    coarse = noise2(uv, 32, rng)
    p = np.hypot(x / 0.527, (y - 0.024 * x * x) / 0.461)
    angle = np.arctan2(y, x) / np.pi * 0.5 + 0.5
    radial = np.stack((angle + 0.005 * coarse, r * 0.085))
    spoke = noise2(radial, 222, rng) + 0.75 * noise2(radial, 94, rng)
    fleck = smooth(0.49, 0.79, noise + 0.28 * coarse)
    iris = mix((0.177, 0.062, 0.017), (0.638, 0.327, 0.058), smooth(-0.46, 0.46, -y))
    iris += (spoke * 0.154 + noise * 0.048 + coarse * 0.051)[:, :, None]
    iris = mix(iris, (1.0, 0.811, 0.342), fleck * 0.67)
    iris = mix(iris, (0.125, 0.035, 0.007), smooth(0.617, 0.71, r + 0.017 * coarse))
    iris = mix(iris, (0.957, 0.669, 0.354), smooth(0.703, 0.768, r))
    iris = mix(iris, (0.958, 0.566, 0.182), 1 - smooth(0.98, 1.04, p))
    iris = mix(iris, (0.009, 0.004, 0.004), 1 - smooth(0.975, 1.0, p))
    texture = image_texture(mat, "Amber fibre iris", iris, (-463, 305))
    mat.node_tree.links.new(texture.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["IOR"].default_value = 1.414
    shader.inputs["Roughness"].default_value = 0.156
    shader.inputs["Coat Weight"].default_value = 0.69
    shader.inputs["Coat Roughness"].default_value = 0.139
