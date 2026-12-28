"""Run blender -b --factory-startup -P components/scene/models/everyday.py
Optional -- path/to/contact.jpg renders the catalogue. Dimensions in metres.
"""
import sys
from math import sin, cos, pi, tau
from pathlib import Path
import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import interiors as kit
from interiors import (
    box, bead, disk, button, bloom, hoop, tube, lathe, panel, stack, flowerpot,
    jar, save, scene, roots, gold, copper, steel, ink, stone, cream, linen,
    honey, cane, teak, dark, turq, teal, mint, rust, marigold, indigo, denim, sage,
)

base = kit.OUT
white, sea, blue, leaf = "fffdf4", "bfe2d9", "2476ad", "43782a"


def vessel(x, y, z, color, r, h):
    lathe(color, (x, y, z), [(0, 0), (.76*r, 0), (r, h), (r-.009, h),
                              (.76*r-.009, .012), (0, .012)], 24)
    hoop(color, (x, y, z+h), r, .009, 24)


def bucket(x, y):
    vessel(x, y, 0, blue, .19, .36)
    hoop(sea, (x, y, .295), .188, .01)
    tube(steel, [(x+.197*cos(i*pi/20), y-.09*sin(i*pi/20),
                  .31+.19*sin(i*pi/20)) for i in range(21)], .008)
    for side in [-1,1]:
        bead(steel, x+side*.184, y, .31, .02)


def mug(x, y):
    vessel(x, y, 0, turq, .085, .155)
    tube(turq, [(x+.076,y,.134), (x+.128,y,.134),
                (x+.128,y,.048), (x+.06,y,.034)], .011)


def stool(x,y):
    box(rust,x,y,.293,.35,.35,.065,.029)
    for i in [-1,1]:
        for j in [-1,1]:
            box(rust,x+i*.132,y+j*.132,.14,.055,.055,.28)


def drum(x,y,z):
    lathe(steel,(x,y,z),[(0,0),(.164,0),(.185,.03),(.185,.425),
                         (.126,.48),(.126,.516), (0,.516)])
    for h in [.043,.072,.362,.39]:
        hoop(stone,(x,y,z+h),.185,.006)
    disk(steel,x,y,z+.514,.143,.024)
    bead(ink,x,y,z+.545,.025)
    tube(steel,[(x+.19*cos(t*pi/22),y,z+.401+.24*sin(t*pi/22))
                for t in range(23)],.009)


def shelves(x, y):
    for i in range(4):
        box(honey,x,y,.13+i*.62,1.48,.69,.062)
    for dx in [-.68,.68]:
        for dy in [-.28,.28]:
            box(teak,x+dx,y+dy,1.04,.062,.07,2.08)
    for i in range(3):
        for j in range(3):
            jar(x+(i-1)*.43,y,.161+j*.62,.167,.345+.041*((j+i)%3),[cream,turq,cane][j])


def tiles():
    box(turq,0,.818,1.16,3.38,.06,2.32)
    for j in range(6):
        for i in range(9):
            box(teal if j==3 else [white,sea][(i+j)%2],
                (i-4)*.37,.767,.198+j*.382,.364,.034,.376,.003,n=1)


def tap(x,z):
    tube(steel,[(x,.754,z),(x,.5,z),(x,.49,z-.095)],.031)
    tube(gold,[(x,.624,z),(x,.624,z+.11)],.022)
    box(gold,x,.624,z+.11,.155,.036,.032)


def washstand(x):
    box(teal,x,.39,.422,1.16,.64,.844)
    for s in [-1,1]:
        panel(x+s*.277,.061,.465,.536,.695,turq,teal)
        button(gold,x+s*.09,.013,.6,.024)
    box(white,x,.38,.86,1.26,.78,.094,.04)
    vessel(x,.324,.898,white,.281,.103)
    disk(stone,x,.324,.912,.046,.006)
    tap(x,1.172)
    box(teal,x,.695,1.731,1,.055,.976)
    box("85bccb",x,.658,1.731,.939,.021,.906)
    for i in range(2):
        box(sea,x-.16+i*.12,.643,1.71,.045,.01,.66,spin=.46)


def laundry():
    tiles()
    box(white,-.76,.21,.53,1.16,.95,1.06,.062)
    box(stone,-.76,.2,1.06,1.09,.86,.04)
    box(mint,-.76,.16,1.085,1,.64,.038)
    for dx in [-.33,0,.33]:
        button(teal,-.76+dx,-.275,.857,.065)
    for i in range(4):
        box([denim,cream,rust,mint][i],.85,.23,.05+i*.089,.6,.48,.09,.04)
    for x in [-1.51,1.51]:
        tube(stone,[(x,.52,0),(x,.52,2.28)],.023)
    tube(dark,[(-1.51,.52,2.22),(1.51,.52,2.22)],.008)
    for i,c in enumerate([cream,blue,marigold,turq]):
        x=-1.075+i*.713
        box(c,x,.493,1.777,.628,.05,.922)
        for dx in [-.231,.231]:
            box(cane,x+dx,.451,2.211,.042,.042,.124)
        for z in [1.365,1.416]:
            box(rust,x,.46,z,.62,.017,.024)
    bucket(.08,-.33)
    save("laundry")


def wet_rooms():
    tiles()
    washstand(-.846)
    bucket(.632,.027)
    stool(1.176,.354)
    mug(1.201,-.173)
    tap(.632,.802)
    tube(steel,[(.632,.697,.86),(.632,.697,2.136),(.632,.162,2.136)],.029)
    disk(steel,.632,.162,2.065,.179,.072)
    box(teal,-.807,-.482,.019,1.141,.51,.036)
    save("bathroom")
    tiles()
    washstand(-.846)
    x=.69
    box(white,x,.55,.635,.56,.32,.872,.064)
    box(white,x,.55,1.086,.604,.368,.062,.029)
    disk(steel,x,.55,1.115,.051,.016)
    lathe(white,(x,.074,0),[(0,0),(.182,0),(.136,.208),(.223,.342),(.235,.413),(0,.413)])
    disk(stone,x,.074,.417,.184,.012)
    hoop(white,(x,.074,.434),.217,.033)
    tube(steel,[(1.27,.7,.72),(1.28,.495,.208),(1.4,.45,.214),(1.42,.69,1.056)],.018)
    tap(1.28,.73)
    save("toilet")
    laundry()


def storage():
    shelves(-.866,.396)
    for j,c in enumerate([teal,rust,indigo]):
        z=.276+j*.543
        box(c,.805,.275,z,1.36,.834,.536,.049)
        for x in [.325,1.282]:
            box(gold,x,.275,z,.044,.85,.55)
        box(dark,.805,-.148,z+.096,1.306,.018,.035)
        box(gold,.805,-.171,z+.069,.139,.024,.16)
        button(dark,.805,-.193,z+.055)
    for x in [-1.364,-.84,-.316]:
        drum(x,-.313,0)
    save("storeroom")


def table(x,y,w,d,z):
    box(teak,x,y,z-.046,w,d,.092,.024)
    for a in [-1,1]:
        for b in [-1,1]:
            box(honey,x+a*(w/2-.087),y+b*(d/2-.087),(z-.09)/2,.106,.106,z-.09)


def chair(x,y,sign):
    table(x,y,.47,.452,.501)
    box(teal,x,y,.532,.47,.452,.062,.024)
    for dx in [-.191,.191]:
        box(teak,x+dx,y+sign*.207,.74,.066,.061,.758)
    for i in range(3):
        box(honey,x,y+sign*.207,.78+.124*i,.42,.036,.076)


def dining():
    table(0,-.22,2.084,1,.813)
    box(teal,0,-.22,.821,.438,1,.014)
    for s in [-1,1]:
        for x in [-.581,.581]:
            chair(x,-.22+.708*s,s)
            disk(steel,x,-.22+.27*s,.814,.184,.017)
            hoop(steel,(x,-.22+.27*s,.834),.183,.012)
            vessel(x+.27,-.22+.231*s,.814,steel,.051,.13)
            disk(cream,x,-.22+.27*s,.835,.089,.014)
    flowerpot(0,-.22,.829)
    save("dining")


def study():
    table(-.426,.32,1.84,.87,.785)
    chair(-.417,-.433,-1)
    for i in range(3):
        stack(-.981,.34,.785+i*.128)
    box(cream,-.374,.192,.792,.58,.356,.012)
    box(rust,-.374,.192,.804,.031,.356,.012)
    disk(teal,.24,.442,.785,.132,.047)
    tube(gold,[(.24,.442,.817),(.24,.442,1.353),(.079,.346,1.566)],.021)
    lathe(teal,(.079,.346,1.345),[(0,0),(.19,0),(.09,.22),(0,.22)])
    box(teak,1.106,.467,1.013,.974,.533,2.026)
    for j in range(4):
        box(dark,1.106,.183,.296+.478*j,.859,.053,.432)
        for i in range(8):
            h=.25+.037*((i+3*j)%5)
            box([rust,teal,cane,denim,sage][(i+j)%5],.75+i*.102,.079,
                .089+h/2+.478*j,.095,.218,h)
            box(gold,.75+i*.102,-.033,.16+.478*j,.092,.01,.018)
    save("study")


def puja():
    box(teak,0,.227,.242,1.626,.922,.484,.052)
    box(honey,0,.222,.512,1.74,1,.073)
    box(rust,0,.683,1.19,1.543,.088,1.312)
    bloom(0,.603,1.192,.413,True,gold,cream)
    for s in [-1,1]:
        panel(s*.385,-.237,.26,.711,.361)
        button(gold,s*.385,-.291,.283,.033)
        x=s*.714
        lathe(honey,(x,-.115,.536),[(0,0),(.116,0),(.064,.256),(.052,.98),(.12,1.239),(0,1.239)])
        for z in [.638,1.53,1.632]:
            hoop(gold,(x,-.115,z),.082,.023)
        lathe(gold,(s*.486,-.036,.551),[(0,0),(.082,0),(.021,.135),(.121,.216),(0,.216)])
        bead(marigold,s*.486,-.036,.808,.029,2.3)
    for i in range(25):
        u=(i-12)/12
        bead(rust if i%4==0 else marigold,.761*u,-.144,1.612+.198*u*u,.044)
    for j in range(4):
        box(teak if j%2==0 else honey,0,.231,1.85+.105*j,1.917-j*.336,1.12-j*.164,.116)
    bead(gold,0,.231,2.312,.126,1.32)
    box(rust,0,-.751,.024,1.521,.794,.045)
    bloom(0,-.751,.049,.326)
    save("puja")

def mango():
    disk(sage,0,0,0,1.029,.039)
    tube(teak,[(0,0,.03),(.074,0,.835),(-.052,.08,1.671),(.1,0,3.213)],
         [.27,.197,.183,.072],12)
    for j in range(9):
        a=tau*j/9
        x,y=cos(a),sin(a)
        z=2.69+.247*sin(a*3)
        tube(teak,[(0,0,1.29),(x*.682,y*.682,1.972),(x*1.12,y*1.12,z)],
             [.144,.09,.037],9)
        tube(teak,[(0,0,.57),(.252*x,.252*y,.144),(.66*x,.66*y,.035)],
             [.116,.133,.025],7)
        bead([leaf,"6d932c","315c28"][j%3],x,y,z,.963,.854)
        bead("76a337",.682*x,.682*y,z+.602,.798)
        for k in [-1,0,1]:
            dx,dy,dz=x*1.632-.232*y*k,y*1.632+.232*x*k,z-.873+.127*k*k
            tube(leaf,[(dx,dy,dz),(dx,dy,dz+.386)],.012,6)
            bead("ffae1a" if k==0 else "f2ce47",dx,dy,dz,.099,1.52)
    bead("548023",0,0,3.437,.942)
    save("mango")


def handpump():
    # Match the native pump footprint, water stream and interactive lever pivot.
    box(stone,0,0,.041,1.34,.695,.082,.035)
    box("b3a99a",0,0,.085,1.32,.677,.028)
    for y in [-.315,.315]:
        box(stone,0,y,.126,1.328,.055,.074)
    for i in range(6):
        box(ink,-.58,.094-i*.04,.103,.077,.019,.008)
    x=.158
    lathe(teal,(x,0,.098),[(0,0),(.189,0),(.189,.065),(.129,.103),
                            (.088,.162),(.078,.669),(.12,.706),(.12,1.107),
                            (.079,1.165),(0,1.165)])
    for i in range(6):
        disk(steel,x+.15*cos(tau*i/6),.15*sin(tau*i/6),.16,.019,.033,6)
    for h,r in [(.261,.088),(.712,.084),(.851,.124),(1.131,.124),(1.191,.122)]:
        disk(gold,x,0,h,r,.026)
    tube(turq,[(x,0,.975),(-.28,0,.949),(-.35,0,.916),(-.35,0,.815)],.054,16)
    disk(gold,-.35,0,.808,.061,.039)
    disk(ink,-.35,0,.804,.036,.006)
    for y in [-.07,.07]:
        box(teal,.104,y,1.278,.107,.039,.226)
        button(steel,.104,y,1.342,.036)
    vessel(-.35,0,.099,copper,.167,.283)
    disk("72b4b7",-.35,0,.354,.148,.008)
    kit.part("Stand")
    pivot=(.104,0,1.342)
    tube(steel,[(-.046,0,1.321),pivot,(.346,0,1.34),(.53,0,1.16),(.627,0,.906)],
         [.031,.043,.038,.031,.027],12)
    tube(rust,[(.558,0,1.093),(.636,0,.887)],.043)
    bead(rust,.636,0,.887,.043)
    kit.part("Lever",pivot)
    save("handpump")


def essentials():
    kit.OUT = base / "household"
    bucket(0,0)
    save("bucket")
    mug(0,0)
    save("water-mug")
    stool(0,0)
    save("plastic-stool")
    drum(0,0,0)
    save("water-drum")
    lathe(steel,(0,0,0),[(0,0),(.071,0),(.113,.064),(.114,.123),(.068,.171),
                         (.067,.184),(.082,.197),(.083,.204),(.062,.202),(.057,.147),(0,.042)])
    hoop(gold,(0,0,.194),.082,.005)
    save("lota")
    for x in [-.143,.143]:
        box(ink,x,0,.08,.045,.26,.16)
    box(sea,0,0,.411,.437,.346,.599,.022)
    box(teal,0,0,.171,.45,.359,.136)
    box(teal,0,0,.719,.45,.359,.047)
    box(stone,0,-.167,.468,.372,.025,.382)
    button(teal,0,-.193,.47,.157)
    for i in range(9):
        box(white,0,-.222,.303+i*.041,.371,.022,.014)
    for x in [-.112,0,.112]:
        button(gold,x,-.183,.681,.023)
    save("air-cooler")
    box(stone,0,0,.035,.395,.392,.07)
    for x in [-.175,.175]:
        box(teal,x,0,.094,.034,.39,.056)
    for y in [-.177,.177]:
        box(teal,0,y,.094,.323,.033,.056)
    for i in range(6):
        box(ink,0,-.115+i*.021,.073,.106,.012,.006)
    tube(steel,[(0,.111,.069),(0,.111,.628),(0,-.063,.628),(0,-.063,.551)],.032)
    for z in [.149,.216,.539]:
        disk(teal,0,.111,z,.039,.045)
    disk(gold,0,.021,.629,.023,.095)
    box(gold,0,.021,.729,.151,.037,.031)
    disk(gold,0,-.063,.541,.039,.05)
    save("water-tap")


def well():
    # Alternating half-bond sandstone courses with open centre and deep lining.
    ochres = ["c38054","ad6643","cf9463","b27653","97573f"]
    disk("946846",0,0,0,1.144,.074,32)
    lathe("573b32",(0,0,.073),[(.807,0),(.807,.78),(.645,.78),(.645,0),(.807,0)],32)
    disk("184a56",0,0,.083,.652,.021,36)
    for r in [.27,.47]:
        hoop(turq,(0,0,.106),r,.006,32)
    for j in range(5):
        cap=j==4
        for i in range(16):
            a=tau*(i+.5*(j%2))/16
            verts=[]
            for z in [.074+.18*j,.247+.18*j]:
                for r in ([.611,.927] if cap else [.634,.866]):
                    for t in [a-.191,a+.191]:
                        verts.append((r*cos(t),r*sin(t),z))
            kit.mesh(linen if cap else ochres[(i+j*3)%5],verts,
                     [(0,1,3,2),(4,6,7,5),(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6)])
    for s in [-1,1]:
        x=s*.983
        box(teak,x,0,1.243,.154,.201,2.342,.013)
        box(dark,x,0,.214,.213,.265,.28)
        tube(honey,[(x,0,1.831),(.565*s,0,2.36)],.064)
        for z in [.417,2.17,2.246]:
            box(gold,x,0,z,.166,.214,.044)
        button(gold,x,-.109,2.401,.029)
    box(teak,0,0,2.429,2.387,.248,.167,.028)
    box(honey,0,0,2.52,2.445,.28,.051)
    # Suspended sheave with brass hub.
    for y in [-.102,.102]:
        box(stone,0,y,2.238,.087,.041,.395)
        button(gold,0,y-.027,2.073,.042)
    tube(dark,[(0,-.073,2.073),(0,.073,2.073)],.188,32)
    for y in [-.079,.079]:
        tube(copper,[(0,y-.012,2.073),(0,y+.012,2.073)],.205,32)
        tube(honey,[(0,y-.018,2.073),(0,y+.018,2.073)],.154,28)
    rope="ca954e"
    arc=[(.207*cos(pi*i/24),0,2.073+.207*sin(pi*i/24)) for i in range(25)]
    tube(rope,[(.895,0,1.165)]+arc,.016)
    for i in range(5):
        hoop(rope,(.985,0,1.104+i*.033),.136,.016,16)
    kit.part("Stonework")
    tube(rope,[(-.207,0,.873),(-.207,0,2.073)],.016)
    kit.part("Rope",(-.207,0,2.073))
    vessel(-.207,0,.362,steel,.209,.328)
    hoop(gold,(-.207,0,.655),.208,.012)
    disk("468793",-.207,0,.612,.179,.011)
    tube(steel,[(-.207+.212*cos(i*pi/20),0,.663+.218*sin(i*pi/20))
                for i in range(21)],.012)
    kit.part("Pail",(-.207,0,.362))
    save("well")


def catalogue(path, single=False):
    # Render the exports together, leaving the individual GLBs at true scale.
    bpy.context.view_layer.update()
    for i, root in enumerate(roots.values()):
        pts=[m.matrix_world@v.co for m in root.children for v in m.data.vertices]
        xs=[p.x for p in pts]
        ys=[.514*p.y+.857*p.z for p in pts]
        k=.826/max(max(xs)-min(xs),max(ys)-min(ys))
        root.scale=(k,k,k)
        u,v=(0,0) if single else (i%4-1.5,1.5-i//4)
        root.location=(u-k*(max(xs)+min(xs))/2,
                       (v-k*(max(ys)+min(ys))/2)/.514,0)
    bpy.ops.mesh.primitive_plane_add(size=40)
    ground=bpy.data.materials.new("Clay")
    ground.diffuse_color=(.72,.591,.457,1)
    bpy.context.object.data.materials.append(ground)
    scene.world=bpy.data.worlds.new("Skylight")
    scene.world.color=(.68,.7,.76)
    for pos,energy in [((-4,-5,8),1050),((3,4,7),640)]:
        bpy.ops.object.light_add(type="AREA",location=pos)
        lamp=bpy.context.object
        lamp.data.energy=energy
        lamp.data.size=5
        lamp.rotation_euler=(-lamp.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(0,-15,9))
    scene.camera=bpy.context.object
    scene.camera.rotation_euler=(-scene.camera.location).to_track_quat("-Z","Y").to_euler()
    scene.camera.data.type="ORTHO"
    scene.camera.data.ortho_scale=1 if single else 4.12
    scene.render.engine="CYCLES"
    scene.cycles.samples=8
    scene.cycles.max_bounces=4
    scene.cycles.use_denoising=True
    scene.render.resolution_x=scene.render.resolution_y=840 if single else 1440
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="JPEG"
    scene.render.image_settings.quality=94
    scene.render.filepath=str(path)
    bpy.ops.render.render(write_still=True)


kit.OUT=base/"rooms"
kit.OUT.mkdir(exist_ok=True)
single="--well" in sys.argv
if not single:
    storage()
    wet_rooms()
    dining()
    study()
    puja()
    mango()
    handpump()
    essentials()
    kit.OUT=base/"rooms"
if single or "--" not in sys.argv:
    well()
if "--" in sys.argv:
    catalogue(Path(sys.argv[sys.argv.index("--")+1]).resolve(),single)
