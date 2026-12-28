"""Blender 5.3 house collection. Local +Y is the back. All lengths are metres."""

import bpy
import bmesh
import sys
from math import cos, sin, pi, tau
from mathutils import Vector, Euler
from functools import lru_cache
from pathlib import Path

if not bpy.app.background:
    raise RuntimeError("Use a separate Blender background process.")
sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from profiles import hoop, lathe, mesh, pieces, tube

OUT = HERE.parents[2] / "public" / "models"
OUT.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
roots = {}
parts = []

# The same vertex-colour palette works in Cycles and the web renderer.
teak, dark, honey, cane = "854328", "482723", "b56537", "e1a660"
cream, linen, ink, stone = "fff2cb", "f1d6a3", "22262c", "44505a"
gold, copper, steel = "e7a442", "cb6738", "c5d3d7"
turq, teal, mint = "26817d", "115652", "8bc9af"
rust, marigold, rose = "ae3729", "f8ad26", "ea6747"
indigo, denim, sage = "223e60", "477290", "5b7e4c"
metal = {gold, copper, steel}


@lru_cache(None)
def material(shiny):
    m = bpy.data.materials.new("Polished metal" if shiny else "Pigment")
    if not m.node_tree:
        m.use_nodes = True
    nodes = m.node_tree.nodes
    color = nodes.new("ShaderNodeVertexColor")
    color.layer_name = "Dye"
    bsdf = nodes.get("Principled BSDF")
    bsdf.inputs["Metallic"].default_value = 0.56 if shiny else 0
    bsdf.inputs["Roughness"].default_value = 0.28 if shiny else 0.61
    m.node_tree.links.new(color.outputs["Color"], bsdf.inputs["Base Color"])
    return m


@lru_cache(None)
def rounded(w, d, h, r, n):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=Vector((w, d, h)), verts=bm.verts[:])
    if r:
        bmesh.ops.bevel(
            bm,
            geom=bm.edges[:],
            offset=min(r, min(w, d, h) * 0.485),
            segments=n,
            profile=0.5,
            affect="EDGES",
        )
    bm.verts.index_update()
    v = [p.co.copy() for p in bm.verts]
    f = [tuple(p.index for p in face.verts) for face in bm.faces]
    bm.free()
    return v, f


def box(c, x, y, z, w, d, h, r=0.012, tilt=0, yaw=0, spin=0, n=2):
    v, f = rounded(w, d, h, r, n)
    matrix = Euler((tilt, spin, yaw)).to_matrix()
    p = Vector((x, y, z))
    mesh(c, [matrix @ pt + p for pt in v], f)


def bead(c, x, y, z, r, s=1):
    lathe(
        c,
        (x, y, z),
        [(0 if abs(i) == 3 else r * cos(i * pi / 6), r * s * sin(i * pi / 6)) for i in range(-3, 4)],
        12,
    )


def disk(c, x, y, z, r, h, sides=24):
    lathe(c, (x, y, z), [(0, 0), (r, 0), (r, h), (0, h)], sides)


def button(c, x, y, z, r=0.018):
    tube(c, [(x, y + 0.009, z), (x, y - 0.014, z)], r, 14)


def panel(x, y, z, w, h, base=teak, inset=honey):
    box(base, x, y, z, w, 0.045, h, 0.011)
    box(inset, x, y - 0.024, z, w - 0.068, 0.018, h - 0.074, 0.009)
    box(base, x, y - 0.032, z, w - 0.096, 0.01, h - 0.106, 0.004)


def bloom(x, y, z, r, vertical=False, a=cream, b=marigold):
    # A hand-stamped marigold motif either on a quilt or on a cupboard door.
    for t in range(8):
        angle = t * pi / 4
        dx, dz = r * 0.63 * cos(angle), r * 0.63 * sin(angle)
        if vertical:
            box(a, x + dx, y, z + dz, r * 0.64, 0.006, r * 0.3, 0.002, spin=-angle, n=1)
        else:
            box(a, x + dx, y + dz, z, r * 0.65, r * 0.29, 0.004, 0.001, yaw=angle, n=1)
    if vertical:
        button(b, x, y - 0.004, z, r * 0.28)
    else:
        disk(b, x, y, z - 0.002, r * 0.3, 0.006, 12)


def legs(x, y, h, dx, dy, c=dark):
    for i in [-1, 1]:
        for j in [-1, 1]:
            p = (x + i * dx, y + j * dy, 0)
            lathe(c, p, [(0, 0), (0.027, 0), (0.03, 0.026), (0.041, h * 0.75), (0.044, h), (0, h)], 12)
            hoop(gold, (*p[:2], 0.035), 0.031, 0.004, 12)


def jar(x, y, z, r=0.07, h=0.19, c=cream):
    lathe(
        c,
        (x, y, z),
        [
            (0, 0),
            (0.8 * r, 0),
            (r, 0.12 * h),
            (r, 0.73 * h),
            (0.83 * r, 0.85 * h),
            (0.83 * r, 0.95 * h),
            (0, 0.95 * h),
        ],
        18,
    )
    for level in [0.21, 0.68]:
        hoop(teal if c == cream else linen, (x, y, z + level * h), r, 0.004, 18)
    disk(gold, x, y, z + 0.895 * h, r * 0.91, h * 0.105, 18)
    bead(dark, x, y, z + h, 0.015, 0.76)


def stack(x, y, z, w=0.23):
    for i, c in enumerate([rust, indigo, sage]):
        a = x + 0.014 * (i % 2)
        t = z + i * 0.042
        box(c, a, y, t + 0.019, w, 0.155, 0.039, 0.006)
        box(linen, a + 0.006, y - 0.004, t + 0.019, w - 0.018, 0.156, 0.026, 0.004)


def flowerpot(x, y, z):
    lathe(
        copper,
        (x, y, z),
        [(0, 0), (0.064, 0), (0.084, 0.05), (0.08, 0.12), (0.042, 0.17), (0.048, 0.19), (0, 0.19)],
        20,
    )
    for i in range(7):
        a = i * tau / 7
        p = (x + 0.104 * cos(a), y + 0.077 * sin(a), z + 0.32 + (i % 3) * 0.036)
        tube(sage, [(x, y, z + 0.16), p], 0.0045, 5)
        bead(rose if i % 2 else marigold, *p, 0.036)
        bead(gold, p[0], p[1] - 0.025, p[2] + 0.009, 0.016)


def frame(x, y, z, w=0.31, h=0.27):
    box(dark, x, y, z, w, 0.045, h, 0.01)
    box(gold, x, y - 0.022, z, w - 0.029, 0.008, h - 0.029, 0.003)
    box(cream, x, y - 0.026, z, w - 0.04, 0.006, h - 0.04, 0)
    box(denim, x, y - 0.03, z, w - 0.065, 0.005, h - 0.062, 0)
    button(marigold, x + 0.154 * w, y - 0.041, z + 0.134 * h, h * 0.128)
    box(sage, x, y - 0.037, z - h * 0.17, w - 0.065, 0.01, 0.31 * h, 0)
    for i in [-1, 1]:
        box(cream, x + i * w * 0.098, y - 0.044, z - 0.089 * h, 0.16 * w, 0.009, 0.215 * h, 0)
        box(rust, x + i * w * 0.098, y - 0.049, z + 0.014 * h, 0.18 * w, 0.01, 0.055 * h, 0)


def part(label, pivot=(0, 0, 0)):
    """Join by articulated part, sharing a pair of materials across many details."""
    vertices, faces, tints, indices = [], [], [], []
    for c, (verts, polys) in pieces.items():
        base = len(vertices)
        vertices.extend(Vector(v) - Vector(pivot) for v in verts)
        faces.extend(tuple(base + i for i in f) for f in polys)
        rgb = tuple(int(c[i : i + 2], 16) / 255 for i in (0, 2, 4)) + (1.0,)
        tints.extend([rgb] * len(verts))
        indices.extend([int(c in metal)] * len(polys))
    geo = bpy.data.meshes.new(label)
    geo.from_pydata(vertices, [], faces)
    geo.update()
    colors = geo.color_attributes.new(name="Dye", type="BYTE_COLOR", domain="POINT")
    colors.data.foreach_set("color_srgb", [c for tint in tints for c in tint])
    for i in range(max(indices) + 1):
        geo.materials.append(material(bool(i)))
    geo.polygons.foreach_set("material_index", indices)
    for p in geo.polygons:
        p.use_smooth = len(p.vertices) <= 4
    obj = bpy.data.objects.new(label, geo)
    scene.collection.objects.link(obj)
    obj.location = pivot
    normals = obj.modifiers.new("Softened edges", "WEIGHTED_NORMAL")
    normals.weight = 40
    parts.append(obj)
    pieces.clear()


def save(name):
    if pieces:
        part(name + "Body")
    bpy.ops.object.select_all(action="DESELECT")
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    root.select_set(True)
    for m in parts:
        m.parent = root
        m.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / (name + ".glb")),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_extras=False,
    )
    roots[name] = root
    parts.clear()


# Kitchen. Freestanding base units, enamel refrigerator and masala shelves.
def cupboard():
    box(teal, 0, 0, 0.47, 1.26, 0.605, 0.84, 0.028)
    box(dark, 0, 0, 0.057, 1.18, 0.54, 0.114)
    for s in [-1, 1]:
        panel(0.304 * s, -0.32, 0.465, 0.586, 0.76, turq, teal)
        box(gold, 0.12 * s, -0.376, 0.70, 0.14, 0.024, 0.025)
        for i in range(3):
            box(teal, s * 0.304 + (i - 1) * 0.105, -0.36, 0.42, 0.009, 0.01, 0.29, 0.002)


def kitchen():
    cupboard()
    box(stone, 0, 0, 0.918, 1.32, 0.734, 0.076, 0.018)
    box(steel, 0, -0.026, 1, 1.15, 0.525, 0.094, 0.024)
    for x in [-0.28, 0.28]:
        disk(ink, x, -0.03, 1.045, 0.151, 0.035)
        for a in range(4):
            u = a * pi / 2
            box(ink, x + 0.13 * cos(u), -0.03 + 0.13 * sin(u), 1.09, 0.119, 0.018, 0.055, 0.005, yaw=u)
        button(ink, x, -0.303, 1, 0.038)
        box(cream, x, -0.319, 1, 0.007, 0.009, 0.043, 0)
    # Pressure cooker with weight and locking handles.
    lathe(
        steel,
        (-0.28, -0.03, 1.116),
        [
            (0, 0),
            (0.119, 0),
            (0.141, 0.031),
            (0.143, 0.163),
            (0.151, 0.171),
            (0.146, 0.187),
            (0.092, 0.202),
            (0, 0.207),
        ],
    )
    hoop(ink, (-0.28, -0.03, 1.287), 0.146, 0.006)
    box(ink, -0.46, -0.03, 1.27, 0.22, 0.052, 0.038)
    box(ink, -0.46, -0.03, 1.307, 0.218, 0.052, 0.024)
    box(ink, -0.123, -0.03, 1.265, 0.081, 0.065, 0.028)
    disk(steel, -0.28, -0.03, 1.317, 0.012, 0.049)
    disk(ink, -0.28, -0.03, 1.348, 0.026, 0.034)
    disk(ink, 0.28, -0.03, 1.114, 0.157, 0.019)
    box(dark, 0.486, -0.03, 1.141, 0.189, 0.038, 0.028, 0.012, spin=-0.1)
    disk(cane, 0.28, -0.03, 1.134, 0.12, 0.009)
    for i in range(19):
        a = i * 2.4
        r = 0.02 + i * 0.0045
        disk(honey, 0.28 + r * cos(a), -0.03 + r * sin(a), 1.143, 0.007 + i % 3 * 0.003, 0.002, 8)
    save("stove")

    cupboard()
    # A recessed sink with drain, brass tap and ribbed draining board.
    box(stone, 0.349, 0, 0.919, 0.618, 0.73, 0.069)
    for x in [-0.615, 0.016]:
        box(stone, x, 0, 0.919, 0.091, 0.73, 0.069)
    for y in [-0.311, 0.311]:
        box(stone, -0.3, y, 0.919, 0.592, 0.11, 0.069)
    box(steel, -0.3, 0, 0.887, 0.59, 0.556, 0.025)
    for x in [-0.572, -0.029]:
        box(steel, x, 0, 0.925, 0.022, 0.55, 0.062)
    for y in [-0.254, 0.254]:
        box(steel, -0.3, y, 0.925, 0.55, 0.02, 0.062)
    disk(ink, -0.3, 0.008, 0.9, 0.045, 0.005)
    for i in range(9):
        box(steel, 0.125 + 0.055 * i, -0.035, 0.96, 0.017, 0.42, 0.013, 0.005)
    tube(
        gold,
        [
            (-0.3, 0.305, 0.95),
            (-0.3, 0.305, 1.175),
            (-0.3, 0.274, 1.224),
            (-0.3, 0.218, 1.25),
            (-0.3, 0.12, 1.25),
            (-0.3, 0.044, 1.218),
            (-0.3, 0.02, 1.16),
        ],
        0.019,
        12,
    )
    for x in [-0.455, -0.145]:
        disk(steel, x, 0.294, 0.95, 0.035, 0.052)
        box(gold, x, 0.294, 1.008, 0.105, 0.022, 0.018)
    for i in range(4):
        lathe(
            cream,
            (0.29, -0.085, 0.971 + i * 0.027),
            [(0, 0), (0.096, 0), (0.145, 0.036), (0.141, 0.042), (0.093, 0.009), (0, 0.009)],
            22,
        )
        hoop(indigo, (0.29, -0.085, 1.011 + i * 0.027), 0.136, 0.004, 20)
    jar(0.515, 0.168, 0.954, 0.079, 0.195, turq)
    save("sink")

    # Pickles, spice tins, grains and the pull-out cutlery drawer.
    legs(0, 0, 0.17, 0.47, 0.19)
    box(dark, 0, 0.21, 1, 1.08, 0.045, 1.71)
    for x in [-0.518, 0.518]:
        box(teak, x, 0, 1, 0.053, 0.463, 1.72)
    for z in [0.177, 0.57, 0.815, 1.16, 1.48, 1.82]:
        box(teak, 0, 0, z, 1.12, 0.495, 0.055)
        box(cane, 0, -0.25, z, 1.113, 0.012, 0.016, 0.003)
    for j, z in enumerate([0.205, 0.843, 1.188, 1.508]):
        for i in range(5):
            jar(
                (i - 2) * 0.192,
                -0.046,
                z,
                0.082,
                0.195 + 0.028 * ((i + j) % 3),
                [cream, rust, copper, marigold, teal][(j + i) % 5],
            )
    box(honey, 0, 0.002, 1.87, 1.15, 0.53, 0.07)
    part("Spices")
    box(dark, 0, 0, 0.624, 1, 0.427, 0.036)
    box(teal, 0, -0.233, 0.694, 1.01, 0.046, 0.177)
    box(gold, 0, -0.275, 0.694, 0.21, 0.038, 0.024)
    for i in range(6):
        x = -0.39 + 0.155 * i
        tube(steel, [(x, -0.158, 0.654), (x, 0.054, 0.654)], 0.011)
        box(steel, x, 0.095, 0.654, 0.067, 0.104, 0.018, 0.014)
    part("SpiceDrawer")
    save("pantry")

    box(teal, 0, 0.049, 0.916, 0.752, 0.581, 1.792, 0.056, n=4)
    box(linen, 0, -0.239, 0.688, 0.71, 0.037, 1.289)
    box(cream, 0, -0.246, 1.578, 0.729, 0.05, 0.419)
    box(mint, 0, -0.303, 1.583, 0.759, 0.117, 0.46, 0.045, n=4)
    box(steel, -0.178, -0.37, 1.436, 0.27, 0.032, 0.032)
    for z in [0.112, 0.497, 0.89]:
        box(cream, 0, -0.272, z, 0.665, 0.098, 0.037)
        for j, c in enumerate([rust, marigold, turq, cream]):
            jar((j - 1.5) * 0.148, -0.267, z + 0.02, 0.059, 0.22 + 0.054 * (j % 2), c)
    part("Cooler")
    box(mint, 0, -0.355, 0.685, 0.754, 0.09, 1.298, 0.044, n=4)
    box(steel, -0.279, -0.426, 1.064, 0.033, 0.044, 0.319, 0.015)
    box(cream, 0.11, -0.407, 0.931, 0.274, 0.012, 0.302, 0, spin=0.12)
    bloom(0.111, -0.42, 0.93, 0.09, True, rose, marigold)
    button(rust, 0.116, -0.423, 1.064, 0.026)
    part("FridgeDoor", (0.358, -0.355, 0.68))
    save("fridge")


def bedroom():
    legs(0, 0, 0.275, 0.792, 0.928)
    box(teak, 0, 0, 0.299, 1.811, 2.086, 0.18, 0.037)
    box(cane, 0, -1.04, 0.32, 1.74, 0.019, 0.024, 0.005)
    box(cream, 0, -0.035, 0.484, 1.77, 2.01, 0.239, 0.075, n=4)
    box(teak, 0, 0.993, 0.68, 1.81, 0.116, 1.021, 0.05)
    for x in [-0.846, 0.846]:
        disk(dark, x, 0.994, 0.119, 0.065, 1.102)
        bead(honey, x, 0.994, 1.234, 0.079)
        hoop(gold, (x, 0.994, 1.183), 0.066, 0.007)
    for x in [-0.383, 0.383]:
        panel(x, 0.91, 0.911, 0.754, 0.466, honey, teak)
        bloom(x, 0.859, 0.918, 0.139, True, cane, gold)
        box(linen, x, 0.609, 0.694, 0.742, 0.48, 0.21, 0.099, 0.19, n=5)
        for i in [-1, 1]:
            box(rust, x + i * 0.296, 0.608, 0.694, 0.025, 0.485, 0.212, 0.011, 0.19)
    # Fitted sheet and a folk print cotton quilt folded down from the head.
    box(denim, 0, -0.07, 0.593, 1.753, 1.043, 0.025, 0.011)
    part("Cot")
    box(rust, 0, -0.347, 0.623, 1.793, 1.468, 0.096, 0.047, n=3)
    for x in [-0.866, 0.866]:
        box(rust, x, -0.347, 0.522, 0.063, 1.429, 0.227, 0.031)
        box(marigold, x, -0.347, 0.453, 0.068, 1.413, 0.025, 0.008)
    for x in [-0.78, 0.78]:
        box(marigold, x, -0.347, 0.672, 0.067, 1.373, 0.007, 0.003)
    for j in range(4):
        for i in range(5):
            bloom(
                (i - 2) * 0.304,
                -0.861 + j * 0.296,
                0.674,
                0.111,
                False,
                linen if (i + j) % 2 else rose,
                marigold,
            )
    box(rose, 0, 0.255, 0.685, 1.772, 0.159, 0.055, 0.026)
    box(linen, 0, 0.227, 0.713, 1.72, 0.024, 0.004, 0)
    part("Quilt", (0, -1.08, 0))
    save("bed")

    legs(0, 0, 0.147, 0.522, 0.212)
    box(dark, 0, 0.259, 1.08, 1.19, 0.056, 1.91)
    for i in [-1, 1]:
        box(teak, 0.57 * i, 0, 1.07, 0.068, 0.557, 1.9)
    for z in [0.154, 0.599, 1.15, 1.562, 2]:
        box(teak, 0, 0, z, 1.18, 0.554, 0.048)
    box(honey, 0, 0, 2.061, 1.275, 0.683, 0.087, 0.028)
    box(gold, 0, -0.327, 2.015, 1.213, 0.017, 0.024)
    for j, z in enumerate([0.193, 0.641, 1.194, 1.599]):
        for i in range(3):
            box(
                [turq, rust, marigold, denim][(i + j) % 4],
                -0.244,
                0.012,
                z + 0.085 * i + 0.041,
                0.454,
                0.438,
                0.084,
                0.04,
            )
        box(cane, 0.244, 0.018, z + 0.128, 0.415, 0.41, 0.257, 0.029)
        box(cream, 0.244, -0.19, z + 0.152, 0.136, 0.01, 0.057, 0.005)
    part("Almirah")
    for i in [-1, 1]:
        panel(0.294 * i, -0.295, 1.08, 0.579, 1.793, teak, honey)
        for z in [0.583, 1.554]:
            panel(0.294 * i, -0.333, z, 0.409, 0.632, teak, honey)
            bloom(0.294 * i, -0.377, z, 0.131, True, cane, gold)
        box(gold, i * 0.058, -0.363, 1.058, 0.027, 0.048, 0.22)
        part("WardrobeLeft" if i < 0 else "WardrobeRight", (i * 0.576, -0.292, 1.06))
    save("wardrobe")

    legs(0, 0, 0.135, 0.226, 0.17)
    box(teak, 0, 0, 0.335, 0.581, 0.491, 0.438, 0.021)
    box(honey, 0, 0, 0.572, 0.637, 0.534, 0.053)
    for z in [0.239, 0.442]:
        box(honey, 0, -0.243, z, 0.513, 0.038, 0.17, 0.012)
        button(gold, 0, -0.273, z, 0.026)
    stack(-0.128, -0.082, 0.601)
    lathe(
        gold,
        (0.084, 0.062, 0.6),
        [
            (0, 0),
            (0.129, 0),
            (0.136, 0.019),
            (0.116, 0.052),
            (0.048, 0.075),
            (0.027, 0.13),
            (0.027, 0.341),
            (0.058, 0.387),
            (0, 0.387),
        ],
    )
    lathe(cream, (0.084, 0.062, 0.943), [(0.203, 0), (0.126, 0.239), (0.116, 0.239), (0.194, 0)], 36)
    for z, r in [(0.951, 0.203), (1.179, 0.126)]:
        hoop(copper, (0.084, 0.062, z), r, 0.009)
    for i in range(18):
        t = i * pi / 9
        tube(
            linen,
            [(0.084 + r * cos(t), 0.062 + r * sin(t), z) for r, z in [(0.203, 0.956), (0.129, 1.171)]],
            0.004,
            5,
        )
    bead(gold, 0.084, 0.062, 1.197, 0.022)
    save("nightstand")

    legs(0, 0, 0.593, 0.437, 0.195)
    box(teak, 0, 0, 0.772, 1.08, 0.583, 0.079)
    box(teak, 0, 0.219, 1.242, 0.859, 0.097, 0.998, 0.048)
    box(gold, 0, 0.167, 1.257, 0.756, 0.036, 0.893, 0.017)
    box("93c0c6", 0, 0.143, 1.257, 0.706, 0.018, 0.851, 0.009)
    for x in [-0.146, -0.074]:
        box("c3e1dc", x, 0.132, 1.32, 0.032, 0.008, 0.598, 0.002, spin=0.45)
    for i in range(3):
        jar(-0.393 + i * 0.111, -0.072, 0.813, 0.05, 0.153 - 0.028 * i, [mint, rose, turq][i])
        hoop([gold, rust, gold][i], (0.14, -0.156, 0.821 + 0.011 * i), 0.065, 0.007, 18)
    flowerpot(0.376, 0.013, 0.812)
    part("Dresser")
    box(teak, 0, 0, 0.553, 0.952, 0.496, 0.057)
    box(honey, 0, -0.253, 0.628, 0.982, 0.058, 0.201)
    button(gold, 0, -0.301, 0.628, 0.027)
    for i in range(3):
        hoop([gold, rust, teal][i], (-0.194, 0, 0.594 + 0.016 * i), 0.088, 0.011)
    box(dark, 0.149, -0.009, 0.6, 0.276, 0.038, 0.02)
    for i in range(19):
        box(dark, 0.029 + i * 0.013, 0.047, 0.6, 0.008, 0.093, 0.016, 0.003)
    part("VanityDrawer")
    save("vanity")


def living():
    legs(0, 0, 0.17, 1, 0.347)
    box(teak, 0, 0, 0.202, 2.341, 0.896, 0.148, 0.049)
    box(cane, 0, -0.447, 0.203, 2.103, 0.011, 0.023, 0.004)
    box(teal, 0, 0.358, 0.668, 2.35, 0.265, 0.916, 0.123, -0.086, n=4)
    for x in [-0.68, 0, 0.68]:
        box(turq, x, -0.083, 0.403, 0.665, 0.787, 0.239, 0.094, n=5)
        box(turq, x, 0.236, 0.818, 0.671, 0.249, 0.629, 0.12, -0.16, n=5)
        for i in [-1, 1]:
            button(teal, x + i * 0.142, 0.111, 0.802, 0.023)
    for i in [-1, 1]:
        x = i * 1.103
        box(teal, x, -0.033, 0.476, 0.243, 0.968, 0.601, 0.11, n=4)
        box(honey, x, -0.023, 0.764, 0.258, 0.928, 0.047, 0.021)
        box(marigold, i * 0.746, -0.026, 0.728, 0.402, 0.221, 0.391, 0.095, -0.14, spin=i * 0.21, n=4)
        bloom(i * 0.746, -0.152, 0.748, 0.138, True, rust, cream)
    box(cream, 0, -0.255, 0.531, 0.27, 0.161, 0.012, 0.004, yaw=0.1)
    button(rust, 0, -0.348, 0.534, 0.012)
    part("Settee")
    box(rust, 0, -0.15, 0.724, 0.457, 0.232, 0.412, 0.11, -0.11, n=5)
    bloom(0, -0.282, 0.724, 0.154, True, marigold, cream)
    part("Cushion")
    save("sofa")

    legs(0, 0, 0.188, 0.594, 0.221)
    box(teak, 0, 0, 0.321, 1.391, 0.556, 0.325, 0.027)
    for x in [-0.339, 0.339]:
        panel(x, -0.28, 0.31, 0.658, 0.257, honey, teak)
        button(gold, x, -0.336, 0.314, 0.024)
    box(honey, 0, 0, 0.496, 1.475, 0.651, 0.072)
    box(dark, 0, 0, 0.942, 1.091, 0.471, 0.811, 0.08, n=4)
    box(honey, 0, -0.223, 0.942, 1.013, 0.077, 0.739, 0.037)
    box(ink, -0.086, -0.252, 0.945, 0.793, 0.103, 0.633, 0.049, n=5)
    box(stone, -0.086, -0.292, 0.945, 0.692, 0.041, 0.548, 0.019)
    for z in [1.064, 1.217]:
        button(ink, 0.39, -0.269, z, 0.06)
    for i in range(8):
        box(dark, 0.39, -0.268, 0.662 + i * 0.036, 0.161, 0.019, 0.013, 0.005)
    for i in [-1, 1]:
        tube(steel, [(0, 0.065, 1.333), (0.321 * i, 0.065, 1.634)], 0.007)
        bead(ink, 0.321 * i, 0.065, 1.634, 0.015)
    part("Television")
    # A tiny landscape made of coloured relief, revealed on power-up.
    box(denim, -0.086, -0.318, 0.945, 0.691, 0.017, 0.547, 0.008)
    button(marigold, 0.041, -0.337, 1.028, 0.102)
    for i in range(21):
        h = 0.192 + 0.058 * sin(i * 0.414) + 0.047 * cos(i * 0.649)
        box(teal, -0.406 + i * 0.032, -0.354, 0.69 + h / 2, 0.035, 0.01, h, 0.003)
    box(mint, -0.086, -0.366, 0.741, 0.662, 0.013, 0.119, 0.006)
    for j in range(3):
        box(cream, 0.033, -0.375, 0.719 + 0.024 * j, 0.092 + 0.054 * j, 0.006, 0.006, 0)
    part("Broadcast", (-0.086, -0.311, 0.945))
    save("television")

    legs(0, 0, 0.416, 0.483, 0.254)
    box(teak, 0, 0, 0.184, 1.03, 0.554, 0.042)
    stack(-0.221, -0.099, 0.208, 0.298)
    box(teak, 0, 0, 0.447, 1.181, 0.698, 0.089, 0.04, n=3)
    box(cane, 0, 0, 0.492, 1.115, 0.637, 0.01)
    box(honey, 0, 0, 0.498, 1.08, 0.602, 0.01)
    # Two tiny prints mounted in the family album.
    box(rust, 0.125, -0.028, 0.523, 0.356, 0.423, 0.037)
    box(cream, 0.125, -0.028, 0.548, 0.348, 0.408, 0.019)
    for i in [-1, 1]:
        y = -0.027 + i * 0.093
        box(denim, 0.126, y, 0.562, 0.233, 0.152, 0.009, 0)
        disk(marigold, 0.067, y + 0.026, 0.568, 0.026, 0.005)
        box(teal, 0.124, y - 0.047, 0.569, 0.229, 0.045, 0.006, 0)
    flowerpot(0.424, 0.193, 0.505)
    part("CoffeeTable")
    box(indigo, 0.125, -0.028, 0.579, 0.36, 0.423, 0.024, 0.009)
    bloom(0.125, -0.028, 0.594, 0.133, False, marigold, rose)
    part("AlbumCover", (-0.054, -0.028, 0.578))
    save("album")

    box(dark, 0, 0.178, 1.028, 1, 0.042, 1.886)
    for x in [-0.486, 0.486]:
        box(teak, x, 0, 0.983, 0.062, 0.405, 1.966)
    for j in range(6):
        z = 0.094 + j * 0.369
        box(honey, 0, 0, z, 1.041, 0.438, 0.059)
        if j == 5:
            break
        if j == 2:
            frame(0.15, -0.039, z + 0.172)
            stack(-0.246, -0.053, z + 0.031)
            continue
        for i in range(11):
            if j == 3 and i == 6:
                continue
            book(-0.4 + 0.08 * i, z + 0.03, i + j)
    box(teak, 0, 0, 1.999, 1.102, 0.467, 0.082)
    part("Library")
    book(0.08, 1.231, 9)
    part("Storybook")
    save("bookcase")


def book(x, z, i):
    h = 0.214 + (i % 4) * 0.024
    c = [teal, rust, denim, marigold, linen, indigo][i % 6]
    box(c, x, -0.035, z + h * 0.5, 0.076, 0.271, h, 0.007, n=1)
    for y in [0.031, h - 0.046]:
        box(gold, x, -0.172, z + y, 0.069, 0.008, 0.008, 0)


def stage(path):
    # Open-front study rooms for the editable Blender file only.
    def put(name, x, y):
        roots[name].location = (x, y, 0)

    for x in [-5, 0, 5]:
        box(linen, x, 0, -0.116, 5, 3.64, 0.232, 0.055)
        box(["e3bf88", "e5ad8a", "e3bf88"][int(x / 5) + 1], x, 1.759, 1.351, 5, 0.122, 2.71)
        box(teak, x, 1.76, 2.719, 5.026, 0.216, 0.098)
        box(teal, x, 1.679, 0.136, 4.98, 0.051, 0.272)
        box(cane, x, 1.659, 0.29, 4.98, 0.077, 0.042)
        box([turq, indigo, rust][int(x / 5) + 1], x, -0.603, 0.009, 3.21, 1.726, 0.017)
        for i in [-1, 1]:
            box(linen, x, -0.603 + i * 0.733, 0.022, 3.09, 0.039, 0.012)
            for j in range(15):
                box(
                    cane,
                    x + (j - 7) * 0.194,
                    -0.603 + i * 0.623,
                    0.022,
                    0.091,
                    0.091,
                    0.008,
                    0,
                    yaw=0.785,
                )
        if x < 0:
            tube(gold, [(x - 0.83, 1.59, 2.24), (x + 0.83, 1.59, 2.24)], 0.026)
            for i in range(6):
                dx = x - 0.7 + i * 0.28
                tube(dark, [(dx, 1.59, 2.24), (dx, 1.59, 1.96)], 0.017)
                button([copper, steel, teal][i % 3], dx, 1.59, 1.88, 0.096)
        elif x == 0:
            frame(0.11, 1.623, 2.056, 1.31, 0.814)
        else:
            button(teak, x, 1.61, 2.02, 0.418)
            button(cane, x, 1.584, 2.02, 0.382)
            button(cream, x, 1.555, 2.02, 0.355)
            for i in range(12):
                a = i * pi / 6
                button(teak, x + 0.294 * cos(a), 1.529, 2.02 + 0.294 * sin(a), 0.021)
            tube(ink, [(x - 0.154, 1.502, 2.131), (x, 1.502, 2.02), (x + 0.149, 1.502, 2.247)], 0.017)
            button(rust, x, 1.489, 2.02, 0.023)
    for x in [-7.5, -2.5, 2.5, 7.5]:
        box(honey, x, 0.072, 1.357, 0.113, 3.527, 2.711)
        box(teak, x, 0.072, 2.723, 0.149, 3.576, 0.095)
    part("Display")
    put("fridge", -6.96, 1.23)
    put("stove", -5.871, 1.305)
    put("sink", -4.55, 1.305)
    put("pantry", -3.3, 1.408)
    put("wardrobe", -1.735, 1.325)
    put("bed", -0.101, 0.528)
    put("nightstand", 1.171, 1.27)
    put("vanity", 1.82, -0.538)
    put("bookcase", 3.168, 1.382)
    put("sofa", 5.06, 1.105)
    put("album", 4.729, -0.572)
    put("television", 6.658, -0.302)
    roots["television"].rotation_euler.z = -0.62
    roots["vanity"].rotation_euler.z = -0.65
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 718
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.world = bpy.data.worlds.new("Morning")
    scene.world.color = (0.62, 0.54, 0.48)
    scene.view_settings.look = "AgX - Medium High Contrast"
    bpy.ops.object.camera_add(location=(0, -21, 10.85))
    camera = scene.camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 15.98
    camera.rotation_euler = (Vector((0, 0, 1.213)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    for x in [-5, 0, 5]:
        bpy.ops.object.light_add(type="AREA", location=(x - 0.83, -3.8, 5.3))
        light = bpy.context.object
        light.data.energy = 421
        light.data.size = 4
        light.data.color = (1, 0.852, 0.713)
        light.rotation_euler = (
            (Vector((x, 0, 0.91)) - light.location).to_track_quat("-Z", "Y").to_euler()
        )
    for area in bpy.context.screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.overlay.show_overlays = False
            space.shading.color_type = "VERTEX"
    bpy.ops.object.select_all(action="DESELECT")
    path.parent.mkdir(exist_ok=True, parents=True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)


if __name__ == "__main__":
    kitchen()
    bedroom()
    living()
    if "--" in sys.argv:
        path = Path(sys.argv[sys.argv.index("--") + 1]).resolve()
        if path.suffix.lower() != ".blend":
            raise ValueError("Use a .blend path")
        stage(path)
