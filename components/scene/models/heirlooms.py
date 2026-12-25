"""Run in Blender background mode. Build three independent props, Z up in metres."""
import bpy
import sys
from pathlib import Path
from mathutils import Vector
from math import cos, sin, pi, tau

if not bpy.app.background:
    raise RuntimeError("Run this builder in a separate Blender background process.")

ROOT = Path(__file__).resolve().parents[3]
DEST = ROOT / "public" / "models"
DEST.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = 'METRIC'
materials = {}
pieces = {}
sources = []


def finish(name, rgb, rough=.52, metal=0, alpha=1, light=0):
    mat = bpy.data.materials.new(name)
    if not mat.use_nodes:
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    color = [((int(rgb[i:i+2], 16)/255+.055)/1.055)**2.4 for i in (0, 2, 4)] + [1]
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Metallic"].default_value = metal
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Alpha"].default_value = alpha
    mat.diffuse_color = color[:3] + [alpha]
    if alpha < 1:
        mat.surface_render_method = 'BLENDED'
    if light:
        bsdf.inputs["Emission Color"].default_value = color
        bsdf.inputs["Emission Strength"].default_value = light
    materials[name] = mat
    return name


brass = finish("Hand rubbed brass", "f3b34e", .29, .56)
copper = finish("Aged copper", "b85e2f", .41, .46)
iron = finish("Blackened iron", "292220", .39, .35)
jade = finish("Emerald enamel", "136059", .29, .15)
milk = finish("Cream glaze", "ffebc1", .21)
wood = finish("Lacquered teak", "823d1e", .38)
rattan = finish("Steam bent cane", "cd8542", .54)
reed = finish("Straw", "f6cb82", .79)
weft = finish("Honey weave", "b86929", .77)
glass = finish("Hurricane glass", "dcf1e9", .17, 0, .18)
fire = finish("Amber flame", "ff9e15", .5, 0, 1, 1)
tea = finish("Masala tea", "ac572e", .19)
blue = finish("Indigo glaze", "184575", .25)


def mesh(mat, vertices, faces):
    verts, polys = pieces.setdefault(mat, ([], []))
    base = len(verts)
    verts.extend(vertices)
    polys.extend(tuple(base+i for i in face) for face in faces)


def lathe(mat, center, profile, n=32):
    """Radius/height profile, in bottom-to-top order. Single vertices at poles."""
    v, f, prev = [], [], []
    for radius, z in profile:
        ring = []
        for i in range(n if radius else 1):
            t = tau*i/n
            ring.append(len(v))
            v.append(Vector(center) + Vector((radius*cos(t), radius*sin(t), z)))
        if prev:
            for i in range(n):
                j = (i+1) % n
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
        before = path[i-1] if closed or i else point
        after = path[(i+1) % length] if closed or i+1 < length else point
        tangent = (after-before).normalized()
        if ref is None:
            ref = Vector((1, 0, 0)) if abs(tangent.x) < .8 else Vector((0, 1, 0))
        b = tangent.cross(ref).normalized()
        ref = b.cross(tangent).normalized()
        r = radius if isinstance(radius, (float, int)) else radius[i]
        for j in range(n):
            t = tau*j/n
            v.append(point + (ref*cos(t) + b*sin(t))*r)
            if i or closed:
                a = ((i-1) % length)*n
                k = (j+1) % n
                f.append((a+j, a+k, i*n+k, i*n+j))
    if not closed:
        f.extend([tuple(reversed(range(n))), tuple(range(len(v)-n, len(v)))])
    mesh(mat, v, f)


def hoop(mat, p, r, thickness, sides=36):
    tube(mat, [(p[0]+r*cos(tau*i/sides), p[1]+r*sin(tau*i/sides), p[2]) for i in range(sides)], thickness, 6, True)


def export(name, offset):
    bpy.ops.object.select_all(action='DESELECT')
    root = bpy.data.objects.new(name, None)
    scene.collection.objects.link(root)
    root.select_set(True)
    for key, (v, f) in pieces.items():
        geo = bpy.data.meshes.new(name+" "+key)
        geo.from_pydata(v, [], f)
        geo.materials.append(materials[key])
        geo.update()
        for poly in geo.polygons:
            poly.use_smooth = len(poly.vertices) <= 4
        obj = bpy.data.objects.new(geo.name, geo)
        scene.collection.objects.link(obj)
        obj.parent = root
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root
    bpy.ops.export_scene.gltf(filepath=str(DEST/(name+".glb")), export_format="GLB",
        use_selection=True, export_yup=True, export_cameras=False, export_lights=False,
        export_animations=False, export_extras=False)
    pieces.clear()
    root.location = offset
    sources.append(root)


# Lantern. Folded reservoir, wick assembly, vented chimney, cage and carry bail.
o = (0, 0, 0)
lathe(jade, o, [(0,0),(.096,0),(.105,.007),(.105,.021),(.096,.025),
    (.096,.061),(.087,.081),(.065,.095),(.039,.098),(0,.098)])
for z, r in [(.008,.104),(.025,.097),(.079,.088),(.103,.055)]:
    hoop(brass, (0,0,z), r, .003)
lathe(brass,o,[(0,.096),(.055,.096),(.063,.104),(.062,.117),(.029,.128),(.024,.147),(0,.147)])
lathe(glass,o,[(.044,.117),(.074,.137),(.083,.16),(.085,.191),(.076,.225),
              (.061,.292),(.06,.319),(.064,.33)])
lathe(fire,o,[(0,.146),(.018,.15),(.023,.179),(.015,.201),(.01,.219),(0,.248)],18)
lathe(jade,o,[(0,.319),(.078,.319),(.082,.327),(.079,.337),(.065,.353),
              (.061,.367),(.059,.401),(.054,.41),(.039,.422),(.03,.43),(0,.43)])
for z,r in [(.319,.08),(.348,.071),(.399,.059)]:
    hoop(brass,(0,0,z),r,.003)
for i in range(20):
    a = tau*i/20
    tube(iron,[(.061*cos(a),.061*sin(a),.369),(.06*cos(a),.06*sin(a),.39)],.005,6)
for s in [-1,1]:
    tube(jade,[(s*x,0,z) for x,z in [(.072,.079),(.107,.11),(.118,.151),(.109,.31),(.091,.364),(.054,.389)]],.014,12)
    tube(brass,[(s*.105,-.023,.326),(s*.105,.022,.326)],.012,12)
    for side in [-1,1]:
        tube(iron,[(s*.094,0,.31),(s*.059,side*.065,.257),
                   (0,side*.088,.194),(-s*.058,side*.071,.137),(-s*.104,0,.12)],.0028,6)
hoop(iron,(0,0,.194),.088,.003)
tube(iron,[(-.107,0,.324)]+[(.119*cos(i*pi/20),0,.463+.102*sin(i*pi/20)) for i in range(20,-1,-1)]+[(.107,0,.324)],.004)
tube(wood,[(-.048,0,.563),(0,0,.568),(.048,0,.563)],.01,12)
lathe(brass,(.054,-.052,.079),[(0,0),(.018,0),(.019,.015),(.016,.02),(0,.02)],16)
export("lantern",(-.96,0,.0))

# Curved cane armchair with a tensioned seat, wrapped joints and fan-shaped back.
for side in [-1, 1]:
    x = side*.278
    for end in [-1,1]:
        y = end*.245
        tube(wood, [(x*1.1,y*1.11,.002), (x*1.085,y*1.09,.061), (x,y,.393), (x,y,.441)],
             [.023,.027,.021,.028],12)
        hoop(brass,(x*1.089,y*1.1,.047),.026,.003,14)
        tube(rattan,[(x,y,.413),(x*.998,y,.545),(x*.99,y*.85,.65)],.02,10)
        for k in range(4):
            hoop(reed,(x,y,.465+.01*k),.021,.004,12)
    tube(rattan,[(x,-.27,.413),(x,0,.411),(x,.275,.413)],.031,12)
    tube(rattan,[(x,-.23,.618),(x,-.233,.646),(x,-.196,.672),(x,.06,.661),(x,.248,.634)],.027,12)
    tube(wood,[(x*1.04,-.256,.185),(x*1.04,.256,.185)],.014)
    tube(rattan,[(-.278,.245*side,.414),(.278,.245*side,.414)],.029,12)
tube(wood,[(-.3,0,.187),(.3,0,.187)],.016)
# Alternating warp/weft with small undulations to suggest woven cane.
for i in range(27):
    a = (i-13)*.018
    tube(reed if i%5 else weft,[(a, (j-13)*.018, .43+.003*(-1)**(i+j)) for j in range(27)],.007,5)
    tube(weft,[(-.265,a,.431),(.265,a,.431)],.0055,6)
back = [(.284*cos(t),.24+.114*sin(t),.422+.55*sin(t)) for t in [pi*i/36 for i in range(37)]]
tube(wood,back,.028,12)
tube(rattan,[(x*.9,y,z-.01) for x,y,z in back],.014)
for i in range(1,18):
    t = pi*i/18
    tube(rattan if i%2 else reed,[(.075*cos(t),.235,.444),(.255*cos(t),.24+.114*sin(t),.41+.55*sin(t))],.009,8)
for k in range(1,6):
    r = k/6
    tube(weft,[(x*.9*r,.24+(y-.24)*r,.42+(z-.422)*r) for x,y,z in back],.006)
for i in range(18):
    x,y,z = back[i*2]
    tube(reed,[(x,y-.028,z),(x,y+.028,z)],.006,6)
export("chair",(0,0,0))

# Brass chai kettle with gooseneck, handle, a pair of glazed cups and tray.
lathe(copper,o,[(0,0),(.293,0),(.302,.005),(.304,.014),(.318,.037),(.308,.038),(.294,.013),(0,.013)],64)
hoop(brass,(0,0,.038),.313,.006,64)
for r in [.25,.286]:
    hoop(brass,(0,0,.014),r,.002,48)
kettle = (-.016,.105,.014)
lathe(brass,kettle,[(0,0),(.095,0),(.11,.012),(.132,.047),(.138,.084),(.134,.119),(.114,.153),(.084,.171),(.082,.188),(.07,.192),(0,.192)],48)
for z,r in [(.031,.104),(.065,.134),(.148,.127),(.199,.086)]:
    hoop(copper,(-.016,.105,z),r,.004)
lathe(copper,kettle,[(0,.19),(.095,.19),(.095,.197),(.086,.2),(.061,.213),(.039,.215),(0,.216)])
lathe(iron,kettle,[(0,.215),(.016,.215),(.013,.227),(.024,.239),(.02,.25),(0,.251)],20)
tube(brass,[(-.117,.105,.068),(-.16,.105,.073),(-.185,.105,.106),(-.201,.105,.159),
            (-.222,.105,.196),(-.257,.105,.214)], [.048,.044,.031,.023,.017,.022],18)
tube(iron,[(-.257,.105,.214),(-.259,.105,.215)],.016,16)
for s in [-1,1]:
    tube(copper,[(s*.116-.016,.105,.128),(s*.134-.016,.105,.159),(s*.134-.016,.105,.206)],.011)
tube(iron,[(-.016+.134*cos(i*pi/24),.105,.203+.146*sin(i*pi/24)) for i in range(25)],.011,12)
tube(wood,[(-.016+.134*cos(i*pi/24),.105,.203+.146*sin(i*pi/24)) for i in range(8,17)],.018,12)
for side in [-1,1]:
    x,y=side*.115,-.132
    lathe(milk,(x,y,.014),[(0,0),(.042,0),(.047,.008),(.059,.078),(.063,.092),(.058,.093),(.053,.079),(.042,.016),(0,.016)])
    for z,r in [(.038,.05),(.08,.057),(.105,.061)]:
        hoop(blue,(x,y,z),r,.0026,28)
    lathe(tea,(x,y,0),[(0,.09),(.054,.09),(.054,.092),(0,.092)])
    tube(milk,[(x+side*(.048+.042*sin(i*pi/12)),y,.066+.033*cos(i*pi/12)) for i in range(13)],.008)
    for i in range(14):
        t=tau*i/14
        tube(blue,[(x+.052*cos(t),y+.052*sin(t),.05),(x+.055*cos(t),y+.055*sin(t),.068)],.0035,6)
export("tea",(1,0,0))


def stage():
    """Set up the optional editable file after exporting the three game assets."""
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 20
    scene.cycles.use_denoising = True
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 800
    scene.render.resolution_percentage = 100
    scene.world = bpy.data.worlds.new("Afternoon")
    scene.world.color = (.34, .29, .27)
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'

    lantern, chair, tray = sources
    lantern.location = (.49, -.16, 0)
    lantern.rotation_euler.z = -.22
    chair.location = (-.24, .16, 0)
    chair.rotation_euler.z = .32
    tray.location = (-.08, -.55, 0)
    tray.rotation_euler.z = -.14
    bpy.ops.mesh.primitive_plane_add(size=100, location=(0, 0, -.001))
    floor = bpy.context.object
    floor.name = "Studio floor"
    floor.data.materials.append(materials[finish("Terracotta", "b06d50", .88)])

    def aim(obj, target):
        obj.rotation_euler = (Vector(target)-obj.location).to_track_quat('-Z', 'Y').to_euler()

    bpy.ops.object.camera_add(location=(.95, -3.8, 1.83))
    scene.camera = bpy.context.object
    scene.camera.data.lens = 53
    aim(scene.camera, (0, -.06, .38))
    for pos, power, size, tint in [
        ((-2.8, -2.4, 3.4), 280, 2.3, (1, .83, .66)),
        ((1.9, -.5, 2.4), 140, 2, (.77, .9, 1)),
        ((.15, 2.2, 2.8), 340, 1.6, (1, .8, .54)),
    ]:
        bpy.ops.object.light_add(type="AREA", location=pos)
        lamp = bpy.context.object
        lamp.data.energy = power
        lamp.data.size = size
        lamp.data.color = tint
        aim(lamp, (0, 0, .36))
    bpy.ops.object.light_add(type='POINT', location=(.49, -.19, .205))
    bulb = bpy.context.object
    bulb.data.energy = .85
    bulb.data.color = (1, .39, .06)
    bulb.data.shadow_soft_size = .04
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.region_3d.view_perspective = "CAMERA"
            space.overlay.show_overlays = False
            space.shading.color_type = 'MATERIAL'
    bpy.context.view_layer.objects.active = chair


# The optional native scene keeps separate named, editable meshes.
if "--" in sys.argv:
    path = Path(sys.argv[sys.argv.index("--")+1]).resolve()
    if path.suffix.lower() != ".blend":
        raise ValueError("The output path must end in .blend")
    path.parent.mkdir(exist_ok=True, parents=True)
    stage()
    bpy.ops.object.select_all(action='DESELECT')
    for root in sources:
        root.select_set(True)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
