"""Validate local support inside a compound rigid mesh at every detail level."""

import numpy as np
from mathutils.bvhtree import BVHTree


def groups(size, pairs):
    parent = list(range(size))

    def root(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for a, b in pairs:
        parent[root(a)] = root(b)
    return np.fromiter((root(i) for i in range(size)), int)


def encloses(points, faces, probe):
    # The two shells have disjoint surfaces. On a closed volume the
    # winding number is constant over the entire enclosed component.
    edges = faces[:, [[0, 1], [1, 2], [2, 0]]].reshape(-1, 2)
    _, counts = np.unique(np.sort(edges, axis=1), axis=0, return_counts=True)
    if np.any(counts != 2):
        return False
    a, b, c = (points[faces] - probe).transpose(1, 0, 2)
    u, v, w = (np.linalg.norm(x, axis=1) for x in (a, b, c))
    area = np.sum(a * np.cross(b, c), axis=1)
    scale = u * v * w + w * np.sum(a * b, axis=1) + v * np.sum(a * c, axis=1) + u * np.sum(b * c, axis=1)
    winding = np.arctan2(area, scale).sum() / (2 * np.pi)
    return abs(abs(winding) - 1) < 1e-6


def supports(points, faces):
    # A seam split for UVs, normals or finish is still a shared vertex.
    components = groups(len(points), np.vstack((faces[:, :2], faces[:, 1:])).tolist())
    labels = components[faces[:, 0]]
    _, sizes = np.unique(labels, return_counts=True)
    islands = np.split(faces[np.argsort(labels)], np.cumsum(sizes[:-1]))
    count = len(islands)
    if count == 1:
        return 1, 1, 0
    low, high, trees = [], [], []
    for island in islands:
        vertices, local = np.unique(island, return_inverse=True)
        p = points[vertices]
        low.append(p.min(axis=0))
        high.append(p.max(axis=0))
        trees.append(BVHTree.FromPolygons(p.tolist(), local.reshape(-1, 3).tolist(), all_triangles=True))
    low, high = np.array(low), np.array(high)
    adjacent = (low[:, None] <= high[None]).all(axis=2)
    candidates = np.argwhere(np.triu(adjacent & adjacent.T, 1))
    hits = [(a, b) for a, b in candidates if trees[a].overlap(trees[b])]
    links = groups(count, hits)
    nested = []
    for a, b in candidates:
        if links[a] == links[b]:
            continue
        for outer, inner in ((a, b), (b, a)):
            if (
                (low[outer] <= low[inner]).all()
                and (high[outer] >= high[inner]).all()
                and encloses(points, islands[outer], points[islands[inner][0, 0]])
            ):
                nested.append((outer, inner))
                break
    return count, len(set(groups(count, hits + nested))), len(nested)


def check_supports(meshes, poses, expected):
    """Within each link, group intersecting and fully enclosed islands.

    Explicit exceptions represent separate pieces supported directly by
    another link. Check those interfaces in the machine-specific verifier.
    """
    assert set(expected) <= meshes.keys()
    for name, mesh in meshes.items():
        first = mesh.pieces[0][0]
        for index, _ in mesh.pieces[1:]:
            assert np.array_equal(poses[:, index], poses[:, first]), (name, "split transform")
    for level, label in ((1, "full"), (2, "distance"), (4, "motion")):
        total = contained = 0
        errors = {}
        for name, mesh in meshes.items():
            points = np.vstack([p for _, p in mesh.pieces]).astype(float)
            faces = np.asarray(mesh.faces)[(np.asarray(mesh.bits) & level) != 0]
            assert len(faces), (name, label, "empty link")
            count, clusters, nested = supports(points, faces)
            total += count
            contained += nested
            if clusters != expected.get(name, 1):
                errors[name] = clusters
        assert not errors, (label, "unexpected support group count", errors)
        print(f"{label} · {total} islands · {contained} enclosed · local supports passed", flush=True)
