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
        # Suspending the fabric between two pins gives each hem a slight sag.
        for k in range(16):
            u=(k-7.5)/8
            depth=.476+.026*cos(u*10+i)
            sag=.045*(1-u*u)
            box(c,x+u*.314,depth,1.777-sag,.044,.048,.922,.012,n=1)
            for z in [1.365,1.416]:
                box(linen,x+u*.314,depth-.026,z-sag,.044,.01,.017,.003,n=1)
        for dx in [-.231,.231]:
            box(cane,x+dx,.451,2.211,.042,.042,.124)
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
    disk(stone,.632,.162,2.055,.157,.012)
    for i in range(15):
        disk(steel,.632+.119*cos(i*tau/15),.162+.119*sin(i*tau/15),2.048,.012,.009,8)
    tube(steel,[(1.07,.731,1.75),(1.07,.55,1.75),(1.46,.55,1.75),(1.46,.731,1.75)],.019)
    for i in range(10):
        x=1.103+i*.035
        box(denim,x,.523,1.413,.039,.044,.696,.007,n=1)
        box(cream,x,.497,1.172,.037,.01,.037,.002,n=1)
    disk(stone,.394,-.437,.012,.101,.016)
    for i in range(-3,4):
        box(steel,.394+i*.021,-.437,.023,.011,.138,.005,.002,n=1)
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
    # Open-front room with a teak mandir. Keep the old room origin and memory key.
    walnut, red, saffron = "542620", "942235", "ff8b19"
    ivory, jade, petal = "fff1d6", "165747", "f27274"
    box(linen, 0, .828, 1.116, 3.34, .088, 2.23)
    box(teak, 0, .755, .121, 3.34, .09, .24)
    box(honey, 0, .764, 2.21, 3.42, .20, .085)
    for i in range(6):
        for j in range(4):
            box(ivory if (i+j)%2 else "f1e2cf", (i-2.5)*.56, .57-j*.54, .017,
                .557, .537, .034, .003, n=1)
    for s in [-1,1]:
        # Two pierced lattice screens. Crossed battens stop at the inner rails.
        x = 1.286*s
        box(jade, x, .756, 1.29, .55, .065, 1.52)
        for k in range(-1, 8):
            for sign in [-1,1]:
                low = max(-.216, -.65-k*.216+.648)
                high = min(.216, .65-k*.216+.648)
                if low < high:
                    tube(cane, [(x+sign*u, .697, 1.29+(k-3)*.216+u)
                                for u in (low, high)], .012, 5)
        for edge in [-1,1]:
            box(teak, x+edge*.25, .68, 1.29, .071, .115, 1.52)
            box(teak, x, .676, 1.29+edge*.695, .54, .131, .12)
        box(honey, x, .61, .54, .65, .36, .082)
        flowerpot(x, .563, .581)

    # Panelled base and turned columns.
    box(walnut, 0, .174, .286, 1.74, 1.05, .494, .034)
    box(honey, 0, .174, .094, 1.82, 1.10, .092)
    box(teak, 0, .168, .552, 1.875, 1.15, .099)
    box(gold, 0, .168, .53, 1.89, 1.16, .019)
    panel(0, .637, 1.25, 1.67, 1.41, walnut, gold)
    box(red, 0, .588, 1.244, 1.422, .026, 1.212)
    for s in [-1,1]:
        panel(s*.422, -.359, .319, .791, .334, teak, cane)
        button(gold, s*.42, -.409, .333, .039)
        x = s*.783
        lathe(honey, (x,-.226,.601), [(0,0),(.133,0),(.133,.095),(.089,.111),
            (.103,.16),(.062,.227),(.057,.84),(.112,.95),(.083,1.04),
            (.13,1.125),(.13,1.214),(0,1.214)], 16)
        for z,r in [(.706,.114),(.83,.072),(1.47,.08),(1.643,.093)]:
            hoop(gold,(x,-.226,z),r,.014,16)
        for k in range(3):
            box(teak,s*.78,.042+.209*k,1.2,.039,.076,1.19)

    # Inlaid lotus on a sunburst, framed with a scalloped border.
    def circle(r, y, z, color, trim):
        path = [(r*cos(i*tau/48), y, z+r*sin(i*tau/48)) for i in range(48)]
        tube(color, path, trim, 6, True)
    circle(.445,.549,1.20,gold,.017)
    circle(.411,.551,1.20,cane,.006)
    for i in range(16):
        a = i*tau/16
        button(gold,.488*cos(a),.535,1.20+.488*sin(a),.019)
    for i in range(-3,4):
        a = i*.395
        tube(petal if i%2 else ivory, [(r*sin(a),.49-abs(i)*.012,1.002+r*cos(a))
             for r in (0,.20,.38,.538-.042*abs(i))], [.013,.086,.062,.002], 8)
    for s in [-1,1]:
        tube(sage, [(s*.014,.474,.977),(s*.193,.474,.982),(s*.341,.474,1.064)],
             [.012,.065,.004],8)

    # Eaves, stepped crown, kalash finials, and a double loop of marigolds.
    for j in range(4):
        w, d = 1.982-.334*j, 1.164-.189*j
        box(teak if j%2==0 else honey,0,.164,1.848+j*.112,w,d,.122,.028)
        box(gold,0,.164,1.82+j*.112,w+.008,d+.008,.016,.004,n=1)
    for x in [-.295,0,.295]:
        lathe(gold,(x,.164,2.241),[(0,0),(.094,0),(.064,.05),(.098,.113),
              (.074,.178),(.021,.209),(0,.305 if x==0 else .249)],16)
    for i in range(35):
        u = (i-17)/17
        z = 1.818-.169*sin(pi*abs(u))
        lathe(red if i%6==2 else (saffron if i%2 else "ffcb33"),
              (.902*u,-.449,z),[(0,-.052),(.048,-.031),(.056,.015),(.035,.052),(0,.056)],8)
    for x in [-.37,.37]:
        tube(gold,[(x,-.321,1.8),(x,-.321,1.46)],.009)
        lathe(gold,(x,-.321,1.31),[(0,0),(.086,0),(.087,.026),(.062,.046),
             (.044,.12),(.018,.135),(.016,.16),(0,.16)],16)
        bead(gold,x,-.321,1.301,.021)

    # A brass offering plate, fruit and a coconut on a copper kalash.
    disk(gold,0,-.096,.605,.244,.021)
    hoop(gold,(0,-.096,.641),.237,.016,20)
    for x,y,c in [(-.109,-.12,saffron),(.034,-.016,"93aa34"),(.089,-.17,red)]:
        bead(c,x,y,.699,.079)
        bead(sage,x,y,.776,.016)
    lathe(copper,(0,.287,.601),[(0,0),(.094,0),(.154,.122),(.126,.195),
          (.072,.215),(.096,.255),(0,.255)],20)
    for i in range(7):
        a = tau*i/7
        tube(leaf,[(0,.287,.852),(.12*cos(a),.287+.12*sin(a),.91),
              (.21*cos(a),.287+.21*sin(a),.834)],[.009,.044,.002],6)
    bead(teak,0,.287,.944,.083,1.53)

    # Low prayer mat with contrasting woven bands and a central medallion.
    for i,c in enumerate([red,marigold,jade,linen,red]):
        box(c,0,-.862,.048+i*.005,1.608-i*.096,.811-i*.065,.016,.004,n=1)
    bloom(0,-.862,.078,.256,False,linen,marigold)
    for s in [-1,1]:
        bloom(.467*s,-.862,.078,.094,False,cane,marigold)
        for j in range(14):
            box(linen,.837*s,-1.23+j*.056,.049,.081,.026,.014,0)
        # Floor lamps with flared feet and shallow oil dishes.
        x,y=s*1.226,-.06
        lathe(gold,(x,y,.034),[(0,0),(.19,0),(.186,.047),(.081,.117),
              (.045,.234),(.08,.317),(.04,.37),(.034,.647),(.081,.738),
              (.048,.768),(.216,.852),(.216,.887),(.18,.891),(.107,.84),(0,.84)],22)
        disk(copper,x,y,.877,.164,.012)
        hoop(gold,(x,y,.938),.216,.012,22)
    kit.part("Mandir")
    for s,name in [(-1,"LeftDiya"),(1,"RightDiya")]:
        x=s*1.226
        for i in range(5):
            a=i*tau/5
            p=(x+.144*sin(a),-.06+.144*cos(a),.92)
            lathe("ffab19",p,[(0,0),(.036,.039),(.021,.097),(0,.151)],9)
            lathe("fff8b5",(p[0],p[1]-.012,p[2]),[(0,0),(.029,.029),(0,.107)],9)
        kit.part(name,(x,-.06,.92))
    save("puja")

def mango():
    # Deterministic branching, compound sprays and folded lanceolate leaves.
    from random import Random
    rng = Random(215)
    rand = rng.uniform
    bark = ["4a3327","61432c","73513c","392c23","533725"]
    foliage = ["183f20","235322","346922","406d22","497d2b",
               "699032","749939","829b35","8da73e"]
    up = Vector((0,0,1))

    def limb(points, widths, sides=8):
        pts = [Vector(p) for p in points]
        rings = []
        ref = Vector((1,0,0))
        for j,p in enumerate(pts):
            axis = (pts[min(j+1,len(pts)-1)] - pts[max(j-1,0)]).normalized()
            ref = (ref - axis * ref.dot(axis)).normalized()
            cross = axis.cross(ref)
            rings.append([p+(ref*cos(a*tau/sides)+cross*sin(a*tau/sides))*widths[j]*
                          rand(.86,1.13) for a in range(sides)])
        for ring in rings:
            for point in ring:
                point.z=max(0,point.z)
        for i in range(sides):
            tone = rng.choice(bark)
            for j in range(len(rings)-1):
                u,v=rings[j:j+2]
                k=(i+1)%sides
                kit.mesh(tone,[u[i],u[k],v[k],v[i]],[(0,1,2,3)])

    def spray(p,a):
        for j in range(11):
            az = a + j*2.4
            reach=Vector((cos(az),sin(az),0))
            normal=Vector((-sin(az),cos(az),0))
            length=rand(.27,.49)
            bend=rand(-.58,.32)
            tip=p+(reach*.89+up*bend)*length
            across=(normal+up*rand(-.8,.8))*.108*length
            tone=min(8,max(0,int((p.z-2)*2+rand(0,4))))
            points=[p]
            for progress,spread in [(.24,.79),(.53,1),(.77,.65)]:
                mid=p.lerp(tip,progress)+up*length*(progress*(1-progress)*.86)
                points.extend([mid-across*spread,mid+up*.012,mid+across*spread])
            points.append(tip)
            faces=[(0,1,2),(0,2,3),(7,10,8),(8,10,9)]
            for v in [1,2,4,5]:
                faces.append((v,v+3,v+4,v+1))
            kit.mesh(foliage[tone],points,faces)
            kit.mesh(foliage[max(0,tone-2)],points,[tuple(reversed(f)) for f in faces])

    def fruit(p):
        for j in range(rng.randint(2,4)):
            a=tau*j/3
            stem=p+Vector((.115*cos(a),.114*sin(a),-rand(.25,.53)))
            tube("70702e",[p,stem],.009,5)
            # A mango's shoulder is rounder than its tapering beak.
            scale=rand(.82,1.12)
            tones=rng.choice([("a1ab38","d6b82d","f6bb27"),("b5ab31","efa32b","eb811e"),
                              ("608031","829730","aaa72b")])
            rings=[]
            for height,radius,skew in [(0,.018,0),(-.043,.076,.003),(-.12,.091,.016),
                                       (-.211,.065,.035),(-.26,.008,.068)]:
                rings.append([stem+Vector((radius*cos(i*tau/9)+skew,.84*radius*sin(i*tau/9),height))*scale
                              for i in range(9)])
            for n in range(4):
                u,v=rings[n:n+2]
                kit.mesh(tones[min(2,n)],u+v,[(i,i+9,9+(i+1)%9,(i+1)%9) for i in range(9)])
    limb([(0,0,.038),(.04,-.03,.21),(.08,.02,.65),(.02,.068,1.1),
          (-.115,.052,1.58),(.026,.069,2.09),(.1,0,2.87)],
         [.32,.262,.21,.19,.197,.136,.061],15)
    lathe("715238",(0,0,0),[(0,0),(.72,0),(.62,.032),(.45,.076),(.26,.115),(0,.116)],23)
    for j in range(9):
        a=j*tau/9+rand(-.16,.16)
        r=Vector((cos(a),sin(a),0))
        t=Vector((-r.y,r.x,0))
        limb([up*rand(.43,.69),r*.19+up*.212,r*.34+t*.049+up*.105,
              r*.45+t*rand(-.045,.06)+up*.073,r*rand(.55,.71)+up*.026],
             [.107,.111,.069,.033,.007],8)
    for i in range(34):
        a=i*2.4
        r=Vector((cos(a),sin(a),0))
        start=r*rand(.42,.71)+up*.024
        for j in range(5):
            axis=Vector((cos(a+j),sin(a+j),0))
            tip=start+axis*.073+up*rand(.072,.21)
            kit.mesh(rng.choice(foliage[2:7]),[start-axis.cross(up)*.014,start+axis.cross(up)*.014,tip],
                     [(0,1,2)])
    for i in range(27):
        a=i*tau/27
        r=Vector((cos(a),sin(a),0))
        tube(rng.choice(bark),[r*.26+up*.235,Vector((.08,.02,.65))+r*.207,
             Vector((.02,.068,1.1))+r*.191,Vector((-.115,.052,1.58))+r*.186],
             [.011,.009,.014,.004],4)
    for j in range(13):
        a=j*2.4
        r=Vector((cos(a),sin(a),0))
        t=Vector((-sin(a),cos(a),0))
        h=1.43+j*.1
        base=Vector((-.056,.04,h))
        length=rand(1.19,1.52) if j<8 else rand(.4,1.02)
        fork=base+r*length*.58+t*rand(-.25,.25)+up*rand(.46,.81)
        end=base+r*length+up*rand(.92,1.28)
        limb([base,base+r*.24+up*.225,fork,end],[.107,.093,.061,.022])
        for k in range(5):
            origin=end if k<3 else fork
            tip=origin+t*(k-2)*.28+r*rand(-.21,.27)+up*rand(-.13,.45)
            tube(bark[0],[origin,tip],[.034,.009],5)
            spray(tip,a)
            for sign in [-1,1]:
                bud=tip+t*sign*.21+r*rand(-.22,.26)+up*rand(-.28,.24)
                tube(bark[1],[tip,bud],[.016,.006],4)
                spray(bud,a+sign*1.25)
            if j<9 and k==1:
                fruit(tip)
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
    for i in range(5):
        tube(dark,[(.561+i*.014,0,1.089-i*.037),(.565+i*.014,0,1.08-i*.037)],.045)
    kit.part("Lever",pivot)
    # Cast-iron mounting plate, galvanized collars and a ribbed grip.
    for z in [.313,.343,.67,.698]:
        hoop("263939",(x,0,z),.09,.006,18)
    for z in [.19,.317]:
        hoop(gold,(-.35,0,z),.13+(z-.19)*.24,.006)
    for j in range(4):
        disk(steel,.158+.126*cos(j*pi/2),.126*sin(j*pi/2),.193,.012,.009,6)
    kit.part("Fasteners")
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
            kit.mesh(["e1c6a0","dcc19b","efd3aa","d7b792"][i%4] if cap else ochres[(i+j*3)%5],verts,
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
    for side in [-1,1]:
        for i in range(4):
            box("613821",side*.983+(i-1.5)*.029,-.104,1.26,.003,.005,1.43+.101*i,.001)
        for z in [.427,2.167]:
            button(stone,side*.983,-.11,z,.022)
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
    # A lower viewpoint lets us see under the shrine canopy.
    height = 5 if single and "puja" in roots else 9
    norm = (15**2 + height**2)**.5
    bpy.context.view_layer.update()
    for i, root in enumerate(roots.values()):
        pts=[m.matrix_world@v.co for m in root.children for v in m.data.vertices]
        xs=[p.x for p in pts]
        ys=[(height*p.y+15*p.z)/norm for p in pts]
        k=.826/max(max(xs)-min(xs),max(ys)-min(ys))
        root.scale=(k,k,k)
        u,v=(0,0) if single else (i%4-1.5,1.5-i//4)
        root.location=(u-k*(max(xs)+min(xs))/2,
                       (v-k*(max(ys)+min(ys))/2)*norm/height,0)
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
    bpy.ops.object.camera_add(location=(0,-15,height))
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
single=any(flag in sys.argv for flag in ("--well", "--mango", "--puja"))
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
if "--puja" in sys.argv:
    puja()
elif "--mango" in sys.argv:
    mango()
elif single or "--" not in sys.argv:
    well()
if "--" in sys.argv:
    catalogue(Path(sys.argv[sys.argv.index("--")+1]).resolve(),single)
