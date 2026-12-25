"""Blender geometry shared by the courtyard and house asset builders."""

from math import cos, sin, tau
from mathutils import Vector

pieces = {}


def mesh(mat, vertices, faces):
    verts, polys = pieces.setdefault(mat, ([], []))
    base = len(verts)
    verts.extend(vertices)
    polys.extend(tuple(base + i for i in face) for face in faces)


def lathe(mat, center, profile, n=32):
    """Radius/height profile, in bottom-to-top order. Single vertices at poles."""
    v, f, prev = [], [], []
    for radius, z in profile:
        ring = []
        for i in range(n if radius else 1):
            t = tau * i / n
            ring.append(len(v))
            v.append(Vector(center) + Vector((radius * cos(t), radius * sin(t), z)))
        if prev:
            for i in range(n):
                j = (i + 1) % n
                if len(prev) == 1:
                    f.append((prev[0], ring[j], ring[i]))
                elif len(ring) == 1:
                    f.append((prev[i], prev[j], ring[0]))
                else:
                    f.append((prev[i], prev[j], ring[j], ring[i]))
        prev = ring
    mesh(mat, v, f)


def tube(mat, path, radius, n=8, closed=False):
    path = [Vector(p) for p in path]
    v, f = [], []
    length = len(path)
    ref = None
    for i, point in enumerate(path):
        before = path[i - 1] if closed or i else point
        after = path[(i + 1) % length] if closed or i + 1 < length else point
        tangent = (after - before).normalized()
        if ref is None:
            ref = Vector((1, 0, 0)) if abs(tangent.x) < 0.8 else Vector((0, 1, 0))
        b = tangent.cross(ref).normalized()
        ref = b.cross(tangent).normalized()
        r = radius if isinstance(radius, (float, int)) else radius[i]
        for j in range(n):
            t = tau * j / n
            v.append(point + (ref * cos(t) + b * sin(t)) * r)
            if i or closed:
                a = ((i - 1) % length) * n
                k = (j + 1) % n
                f.append((a + j, a + k, i * n + k, i * n + j))
    if not closed:
        f.extend([tuple(reversed(range(n))), tuple(range(len(v) - n, len(v)))])
    mesh(mat, v, f)


def hoop(mat, p, r, thickness, sides=36):
    tube(
        mat,
        [(p[0] + r * cos(tau * i / sides), p[1] + r * sin(tau * i / sides), p[2]) for i in range(sides)],
        thickness,
        6,
        True,
    )
