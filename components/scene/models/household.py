"""42 original household miniatures. Run with Blender 5.3 in background mode."""
import sys
from pathlib import Path
from math import cos, sin, pi, tau
from random import Random

import bpy
from mathutils import Vector

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import interiors
interiors.OUT = interiors.OUT / "household"
interiors.OUT.mkdir(exist_ok=True)
from interiors import (
    box, bead, disk, button, bloom, hoop, tube, lathe, mesh, pieces, save,
    scene, roots, gold, copper, steel, ink, stone, cream, linen, honey, cane,
    teak, dark, turq, teal, mint, rust, marigold, rose, indigo, denim, sage, metal,
)

brass, tin, bronze, coal = "d49436", "91a6aa", "924c26", "292327"
red, blue, milk, leaf = "bc2825", "243b78", "fff8de", "31744b"
metal.update([brass, tin, bronze])
rng = Random(1947)


def ring(n, phase=0):
    for i in range(n):
        a = phase + tau*i/n
        yield i, a, cos(a), sin(a)


def turn(c, profile, x=0, y=0, z=0, n=40):
    lathe(c, (x, y, z), profile, n)


def arc(c, center, rx, rz, r, plane="xz", start=0, end=tau, n=28):
    x, y, z = center
    closed = end-start == tau
    path = []
    for i in range(n if closed else n+1):
        a = start+(end-start)*i/n
        dx, dz = rx*cos(a), rz*sin(a)
        path.append((x+dx, y, z+dz) if plane=="xz" else (x, y+dx, z+dz))
    tube(c, path, r, 8, closed)


def bowl(x, y, z, r, h, c=steel, fill=None):
    turn(c, [(0,0),(.68*r,0),(.82*r,.16*h),(r,h),(r-.003,h),
             (.79*r,.19*h),(.67*r,.004),(0,.004)], x,y,z,28)
    hoop(c,(x,y,z+h),r,.0025,28)
    if fill:
        disk(fill,x,y,z+.76*h,.91*r,.004,24)


def tray(r, c=steel):
    turn(c,[(0,0),(r-.022,0),(r,.017),(r,.022),(r-.005,.022),
            (r-.019,.005),(0,.005)])
    hoop(c,(0,0,.022),r,.003)
    hoop(c,(0,0,.006),r-.032,.0018)


def handle(x, y, z, length, c=ink):
    sign = 1 if length>0 else -1
    box(tin,x+length*.15,y,z,abs(length)*.35,.024,.013,.004)
    box(c,x+length*.62,y,z+.004,abs(length)*.80,.038,.024,.010)
    disk(steel,x+length*.85,y,z+.016,.005,.002,12)


def dotted(c, radius, z, count, s, x=0, y=0):
    for _,_,u,v in ring(count):
        bead(c,x+radius*u,y+radius*v,z,s)


def export(name):
    # Centre on the marker pivot. Small export tolerances leave room for rotation.
    pts = [p for verts,_ in pieces.values() for p in verts]
    low = Vector([min(p[i] for p in pts) for i in range(3)])
    high = Vector([max(p[i] for p in pts) for i in range(3)])
    center = (low+high)*.5
    center.z = low.z
    radius = max((Vector(p)-center).xy.length for p in pts)
    factor = min(1, .296/radius, .98/(high.z-low.z))
    for verts,_ in pieces.values():
        verts[:] = [(Vector(p)-center)*factor for p in verts]
    save(name)


def cookware():
    # Whistling pressure cooker with a nested lid and safety valve.
    turn(steel,[(0,0),(.09,0),(.105,.008),(.113,.03),(.113,.128),
                (.105,.152),(.104,.161),(.114,.166),(.114,.17),(0,.17)])
    for z in [.013,.15,.17]:
        hoop(tin,(0,0,z),.109,.003)
    turn(steel,[(0,.17),(.103,.17),(.09,.178),(.05,.188),(0,.19)])
    disk(tin,0,0,.19,.009,.022)
    disk(ink,0,0,.208,.022,.024)
    disk(steel,0,0,.232,.013,.006)
    disk(brass,-.046,0,.186,.011,.007)
    handle(.087,0,.148,.172)
    handle(.077,0,.179,.18)
    handle(-.105,0,.146,-.075)
    box(red,.138,0,.197,.019,.016,.005)
    export("pressure-cooker")

    turn(coal,[(0,0),(.048,0),(.095,.018),(.142,.059),(.171,.107),
               (.166,.112),(.139,.072),(.085,.028),(0,.009)])
    hoop(tin,(0,0,.11),.17,.004)
    for s in [-1,1]:
        arc(brass,(s*.158,0,.094),.053,.068,.008,"yz",0,pi)
        for y in [-.047,.047]:
            bead(steel,s*.16,y,.098,.009)
    disk("ba4f19",0,0,.063,.133,.01)
    for i,a,u,v in ring(16):
        bead([marigold,rose,sage][i%3],u*(.113 if i%2 else .078),v*(.113 if i%2 else .078),.074,.017,.62)
    bloom(0,0,.077,.044,a=leaf)
    export("kadai")

    turn(ink,[(0,0),(.12,0),(.148,.012),(.15,.02),(.109,.012),(0,.009)])
    handle(.135,0,.016,.194,dark)
    disk(linen,0,0,.012,.11,.006,40)
    for i in range(44):
        a,r=rng.random()*tau,rng.random()**.5*.103
        bead(honey if i%4 else teak,r*cos(a),r*sin(a),.018,rng.uniform(.002,.007),.21)
    box("ffdc72",-.008,.018,.025,.035,.026,.011,.004,yaw=.3)
    export("roti-tawa")

    turn(steel,[(0,0),(.119,0),(.126,.008),(.126,.069),(.121,.069),(.12,.007),(0,.007)])
    hoop(tin,(0,0,.069),.125,.003)
    for i,_,u,v in [(-1,0,0,0),*ring(6)]:
        x,y=.079*u,.079*v
        shade=[marigold,red,"795536",sage,"cd8739",milk,"481e17"][i]
        bowl(x,y,.008,.038,.062,tin,shade)
        for j in range(12):
            a,r=rng.random()*tau,rng.random()**.5*.03
            bead([shade,shade,linen][j%3],x+r*cos(a),y+r*sin(a),.06,.002,.65)
    tube(steel,[(0,0,.066),(.005,-.022,.075),(.052,-.11,.091)],.003)
    bead(steel,0,0,.065,.011,.31)
    export("masala-dabba")

    disk(dark,0,0,0,.13,.02)
    disk(teak,0,0,.019,.152,.03,40)
    disk(cane,0,0,.047,.146,.006,40)
    for r in [.132,.139]:
        hoop(honey,(0,0,.053),r,.0017)
    tube(honey,[(-.206,0,.078),(-.192,0,.078),(-.12,0,.078),
                (-.09,0,.078),(0,0,.078),(.09,0,.078),(.12,0,.078),(.192,0,.078),(.206,0,.078)],
         [.014,.017,.011,.022,.026,.022,.011,.017,.014],24)
    for x in [-.18,.18]:
        tube(rust,[(x-.006,0,.078),(x+.006,0,.078)],.017,18)
    export("chakla-belan")

    box(stone,0,0,.043,.38,.24,.086,.035,n=4)
    for i in range(17):
        box("646a68",.019*(i-8),0,.086,.003,.18,.001,.0003,yaw=.13,n=1)
    tube("394340",[(.086,-.145,.129),(.086,-.122,.129),(.086,.122,.129),(.086,.145,.129)],
         [.027,.044,.044,.027],22)
    for i,_,u,v in ring(9):
        bead(leaf,-.057+.053*u,.036*v,.089,.018,.24)
    for d in [-1,1]:
        tube(red,[(-.14,.06*d,.092),(-.092,.073*d,.1),(-.064,.067*d,.094)],[.002,.011,.006])
    export("sil-batta")


def serving():
    for j in range(3):
        z=j*.071
        turn(steel,[(0,0),(.071,0),(.08,.009),(.08,.066),(.082,.071),(0,.071)],z=z)
        hoop(tin,(0,0,z+.067),.081,.003)
    disk(steel,0,0,.213,.084,.012)
    for x in [-.084,.084]:
        box(tin,x,0,.112,.007,.025,.214,.002)
        box(gold,x,-.015,.16,.014,.009,.035,.004)
    tube(ink,[(-.06,0,.225),(-.057,0,.276),(-.043,0,.283),(.043,0,.283),(.057,0,.276),(.06,0,.225)],.009,12)
    export("tiffin")

    for i in range(3):
        z=.015+i*.055
        disk(tin,0,0,z,.123,.007,36)
        for j,a,u,v in ring(4,i*pi/4):
            x,y=.068*u,.068*v
            bowl(x,y,z-.014,.044,.022,steel)
            bead(milk,x,y,z+.008,.042,.38)
        hoop(steel,(0,0,z+.006),.12,.002)
    disk(steel,0,0,0,.009,.193)
    bead(ink,0,0,.198,.021,.82)
    export("idli-stand")

    tray(.183,brass)
    for i,a,u,v in ring(3,.44):
        x,y=u*.119,v*.119
        bowl(x,y,.006,.041,.046,gold,[marigold,leaf,rust][i])
        dotted(cream,.017,.046,5,.003,x,y)
    bead(milk,.015,-.02,.011,.063,.56)
    for j in range(3):
        disk("eac182",-.085,-.026,.007+j*.005,.054,.005)
    for j in range(8):
        bead(honey,-.085+.033*cos(j*1.7),-.026+.033*sin(j*1.7),.022,.003,.34)
    for j in range(3):
        disk(["cf4363","f4ab35","8dbd55"][j],.059+j*.024,-.10+j*.017,.009,.019,.009,16)
    export("thali")

    bowl(0,0,0,.081,.042,brass)
    turn(gold,[(0,.006),(.035,.006),(.04,.018),(.049,.131),(.056,.14),(.052,.141),(.046,.13),(0,.116)])
    for z in [.021,.026,.121,.128]:
        hoop(bronze,(0,0,z),.039+z*.073,.0015)
    disk("66351e",0,0,.129,.045,.005)
    for i,a,u,v in ring(17):
        bead("e3b979",u*.039,v*.039,.134,.004,.5)
    export("filter-coffee")

    turn(turq,[(0,0),(.09,0),(.112,.016),(.115,.065),(.102,.108),(.069,.14),(.071,.152),(0,.153)])
    for z,r in [(.008,.104),(.053,.115),(.062,.115),(.152,.073)]:
        hoop(cream,(0,0,z),r,.0028)
    turn(teal,[(0,.153),(.077,.153),(.064,.162),(0,.17)])
    bead(ink,0,0,.177,.017,.79)
    tube(turq,[(-.088,0,.05),(-.133,0,.073),(-.165,0,.127),(-.199,0,.145)],[.042,.03,.018,.02],20)
    tube(ink,[(-.20,0,.145),(-.202,0,.146)],.016,20)
    arc(ink,(0,0,.092),.105,.166,.009,"xz",0,pi)
    arc(dark,(0,0,.092),.105,.166,.014,"xz",1.01,2.13)
    export("chai-kettle")

    turn(cream,[(0,0),(.081,0),(.102,.025),(.102,.182),(.089,.21),(.078,.217),(0,.217)])
    turn("965021",[(0,.174),(.103,.174),(.096,.203),(.077,.217),(.08,.238),(.087,.247),(0,.248)])
    for z in [.04,.051,.162]:
        hoop("975225",(0,0,z),.102,.0028)
    disk(rust,0,0,.246,.096,.013)
    for i,a,u,v in ring(20):
        box(rust,.087*u,.087*v,.24,.032,.029,.04,.004,tilt=.17,yaw=a)
    hoop(linen,(0,0,.244),.105,.003)
    bloom(0,0,.26,.041,a=linen)
    export("pickle-jar")


def pantry():
    turn(turq,[(0,0),(.108,0),(.109,.023),(.082,.139),(.078,.174),(0,.174)])
    for z,r,c in [(.013,.111,ink),(.033,.108,mint),(.167,.079,cream),(.185,.07,ink)]:
        disk(c,0,0,z-.009,r,.018)
    button(cream,0,-.101,.074,.028)
    button(teal,0,-.109,.074,.021)
    box(milk,0,-.12,.085,.003,.003,.013,.001)
    turn(steel,[(0,.188),(.067,.189),(.087,.32),(.09,.349),(0,.35)])
    tube(cream,[(.076,0,.332),(.129,0,.33),(.142,0,.31),(.14,0,.24),(.118,0,.218),(.067,0,.218)],.014)
    turn(ink,[(0,.347),(.094,.347),(.094,.359),(.064,.376),(.028,.378),(.028,.39),(0,.39)])
    hoop(turq,(0,0,.358),.092,.004)
    export("mixer-grinder")

    turn(brass,[(0,0),(.079,0),(.078,.014),(.056,.029),(.071,.121),(.083,.135),(.082,.15),
                (.067,.15),(.048,.042),(0,.04)])
    for z,r in [(.016,.072),(.036,.058),(.046,.06),(.116,.07),(.126,.077),(.148,.082)]:
        hoop(gold,(0,0,z),r,.003)
    tube(bronze,[(-.02,0,.053),(-.015,0,.081),(.069,0,.257),(.081,0,.28),(.085,0,.292)],
         [.026,.029,.015,.025,.018],24)
    bead(gold,.085,0,.293,.018,.52)
    export("hamam-dasta")

    for j in range(2):
        z=.037+j*.244
        turn(steel,[(0,0),(.127,0),(.153,.023),(.156,.22),(.162,.242),(.16,.25),(0,.25)],z=z)
        for h in [.038,.044,.201,.209,.24]:
            hoop(tin,(0,0,z+h),.156 if h<.22 else .162,.003)
    disk(ink,0,0,0,.132,.047)
    turn(tin,[(0,.529),(.164,.529),(.165,.544),(.116,.562),(0,.564)])
    bead(ink,0,0,.575,.028,.65)
    button(teal,0,-.155,.404,.034)
    button(milk,0,-.162,.404,.024)
    tube(steel,[(0,-.147,.122),(0,-.223,.122),(0,-.223,.089)],.016)
    disk(indigo,0,-.202,.14,.02,.04)
    box(denim,0,-.191,.168,.028,.074,.015,.006)
    export("water-filter")

    for j in range(12):
        r=.138+j*.005
        hoop(cane if j%3 else honey,(0,0,.006+j*.009),r,.0056,48)
    for i,a,u,v in ring(32):
        tube(honey,[(.129*u,.129*v,.002),(.199*u,.199*v,.108)],.004)
    disk(cane,0,0,.005,.137,.01)
    for i,a,u,v in ring(9):
        x,y=.119*u,.119*v
        bead([red,"582c54",rose][i%3],x,y,.108,.046,1.51 if i%3==1 else .93)
        bead(leaf,x,y,.174 if i%3==1 else .149,.019,.4)
    for i,a,u,v in ring(4):
        tube(leaf if i%2 else sage,[(-.091,.049*v,.11),(.015,.06*v,.155),(.094,.052*v,.164)],[.022,.024,.006])
    export("sabzi-tokri")

    for i in range(37):
        a=-.86+4.86*i/36
        box("ae5033",.18*cos(a),.18*sin(a),.094,.077,.036,.188,.009,yaw=a)
    disk(coal,0,0,.019,.156,.035)
    for i,_,u,v in ring(3,.5):
        bead(rust,.17*u,.17*v,.188,.044,.82)
    for i in [-1,0,1]:
        tube(teak,[(i*.072,-.317,.023),(i*.038,.05,.07)],.023,12)
        tube(cane,[(i*.072,-.319,.023),(i*.072,-.313,.023)],.018,12)
        for c,r,h in [(rose,.045,.19),(marigold,.03,.15)]:
            tube(c,[(i*.052,-.025,.065),(i*.052,-.029,.108),(i*.063,0,h)],[r,r*.77,.001])
    export("chulha")

    for x in [-.218,.218]:
        for y in [-.117,.117]:
            disk(tin,x,y,0,.007,.23)
            bead(teal,x,y,.008,.011)
    for h in [.02,.065,.157,.224]:
        tube(steel,[(x,y,h) for x,y in [(-.218,-.117),(.218,-.117),(.218,.117),(-.218,.117)]],.005,8,True)
    for j in range(15):
        x=j*.03-.21
        tube(tin,[(x,-.117,.022),(x,.117,.022)],.004)
    for i in range(7):
        x=-.184+.03*i
        tube(steel,[(x,0,.137),(x+.012,0,.137)],.106,36)
        arc(tin,(x+.011,0,.137),.087,.087,.004,"yz")
    for j in range(4):
        bowl(.092,-.041,.026+j*.024,.061,.052)
    for x in [.058,.149]:
        turn(steel,[(0,0),(.031,0),(.04,.127),(.037,.127),(.028,.007),(0,.007)],x,.052,.026)
    export("dish-rack")


def wick(x,y,z):
    bead(linen,x,y,z,.005,1.5)
    tube("fa771c",[(x,y,z),(x,y,z+.012),(x+.004,y,z+.035)],[.004,.009,.0005],14)
    bead("ffe589",x,y-.005,z+.011,.005,1.8)


def prayer():
    bowl(0,0,0,.085,.054,rust,brass)
    tube(rust,[(.042,0,.013),(.076,0,.029),(.113,0,.059)],[.024,.025,.009])
    tube(cream,[(.053,0,.041),(.086,0,.057),(.109,0,.063)],.004)
    wick(.109,0,.065)
    hoop(gold,(0,0,.054),.085,.003)
    dotted(milk,.079,.034,26,.0036)
    export("diya")

    tray(.188,brass)
    dotted(gold,.173,.019,56,.004)
    for i,_,u,v in ring(12,.13):
        if i%3!=2:
            bloom(.134*u,.134*v,.013,.026,a=rose if i%3 else marigold)
    for i,c in enumerate([red,marigold,milk]):
        bowl((i-1)*.076,-.04,.006,.035,.033,gold,c)
    bowl(0,.056,.006,.046,.037,bronze,brass)
    wick(0,.052,.039)
    export("puja-thali")

    turn(brass,[(.103,0),(.108,.009),(.083,.03),(.062,.092),(.053,.113),(.026,.132),
                (.026,.151),(.015,.159),(.012,.25),(.024,.27),(.019,.286),(.001,.294),
                (0,.112),(.039,.101),(.063,.032),(.093,0)])
    for r,z in [(.105,.006),(.093,.024),(.068,.08),(.066,.089),(.061,.099),(.026,.145),(.018,.172),(.014,.235)]:
        hoop(gold,(0,0,z),r,.004)
    bead(bronze,0,0,.029,.023)
    dotted(bronze,.072,.063,18,.005)
    export("ghanti")

    turn(copper,[(0,0),(.076,0),(.112,.041),(.116,.087),(.102,.123),(.064,.151),
                 (.066,.172),(.084,.193),(.079,.201),(.06,.181),(0,.167)])
    for i in range(5):
        hoop(red if i%2 else gold,(0,0,.065+i*.005),.116,.003)
    for i,a,u,v in ring(9):
        tube(leaf if i%2 else sage,[(.032*u,.032*v,.177),(.092*u,.092*v,.231),
             (.134*u,.134*v,.209),(.165*u,.165*v,.149)],[.008,.023,.017,.001])
    turn(teak,[(0,.18),(.057,.206),(.067,.263),(.057,.31),(.014,.372),(0,.389)])
    for _,a,u,v in ring(26):
        tube(honey,[(.058*u,.058*v,.219),(.067*u,.067*v,.265),(.057*u,.057*v,.31),(.009*u,.009*v,.374+rng.random()*.012)],.0017)
    dotted(marigold,.083,.192,24,.011)
    export("kalash")

    turn(brass,[(0,0),(.117,0),(.19,.041),(.218,.097),(.217,.126),(.201,.126),(.199,.073),(0,.041)])
    hoop(gold,(0,0,.124),.215,.007)
    disk(teal,0,0,.091,.204,.006,48)
    for i,_,u,v in ring(16):
        bloom(.157*u,.157*v,.101,.028,a=marigold if i%2 else rose)
    for i,_,u,v in ring(7):
        bloom(.078*u,.078*v,.101,.03,a=cream)
    bloom(0,0,.1,.043,a=rose)
    for s in [-1,1]:
        arc(gold,(s*.218,0,.103),.043,.037,.008)
    export("urli")

    turn(brass,[(0,0),(.117,0),(.116,.018),(.093,.03),(.067,.048),(.05,.087),(.018,.12),
                (.016,.35),(.055,.384),(.04,.407),(.02,.419),(.022,.441),(0,.45)])
    for z,r in [(.018,.114),(.059,.064),(.092,.049),(.13,.023),(.324,.023),(.349,.025),(.382,.057),(.416,.031)]:
        hoop(gold,(0,0,z),r,.005)
    bowl(0,0,.433,.134,.048,brass,bronze)
    for i,a,u,v in ring(5):
        bead(gold,.133*u,.133*v,.474,.023,.41)
        wick(.137*u,.137*v,.485)
    turn(gold,[(0,.47),(.036,.47),(.026,.508),(.041,.539),(.032,.567),(0,.64)])
    export("kuthuvilakku")


def living():
    box(teak,0,0,.027,.513,.236,.054,.016)
    box(gold,0,0,.056,.454,.19,.008,.004)
    box(coal,0,0,.061,.443,.18,.008,.004)
    box(coal,.114,0,.153,.107,.116,.193,.028)
    box(coal,-.009,0,.254,.351,.094,.082,.027)
    box(coal,-.155,0,.225,.069,.091,.146,.022)
    for z in [.237,.273]:
        box(gold,-.015,-.047,z,.273,.004,.003,.001)
    bloom(.114,-.059,.159,.033,True,gold,bronze)
    for i in [-1,0,1]:
        button(gold,i*.024,-.049,.254,.007)
    disk(steel,-.156,0,.071,.004,.09)
    box(tin,-.152,0,.071,.042,.071,.009,.004)
    disk(tin,.028,0,.29,.005,.061)
    disk(rust,.028,0,.295,.017,.039)
    tube(cream,[(.028,0,.34),(-.147,0,.315),(-.159,-.052,.213),(-.156,0,.081)],.0014)
    arc(coal,(.211,0,.248),.088,.088,.011,"yz")
    tube(ink,[(.14,0,.248),(.225,0,.248)],.026)
    for _,_,u,v in ring(8):
        tube(gold,[(.211,0,.248),(.211,.083*u,.248+.083*v)],.004)
    export("sewing-machine")

    disk(turq,0,0,0,.119,.051)
    hoop(mint,(0,0,.017),.119,.005)
    for j,c in enumerate([red,milk,milk,milk]):
        box(c,.026*j-.039,-.074,.056,.02,.034,.011,.003)
    tube(teal,[(0,.024,.05),(0,.06,.135),(0,.06,.343)],[.043,.022,.026])
    tube(turq,[(0,-.021,.338),(0,.117,.338)],.062,24)
    for i,a,u,v in ring(3):
        tube(mint,[(0,-.041,.338),(.09*u,-.043,.338+.09*v),(.139*u-.025*v,-.041,.338+.139*v+.025*u)],
             [.013,.041,.022],14)
    for r,y in [(.164,-.041),(.16,-.076),(.124,-.095),(.088,-.105),(.054,-.11)]:
        arc(teal,(0,y,.338),r,r,.0038)
    for _,_,u,v in ring(28):
        tube(tin,[(.04*u,-.113,.338+.04*v),(.126*u,-.095,.338+.126*v),(.164*u,-.045,.338+.164*v),(.05*u,.021,.338+.05*v)],.0019)
    button(teal,0,-.116,.338,.046)
    button(gold,0,-.123,.338,.023)
    export("table-fan")

    for z,w,c in [(.012,.16,tin),(.061,.151,coal),(.118,.158,brass)]:
        h=.095 if z==.061 else .022
        box(c,.046,0,z,.181,w,h,.012)
        for i in range(10):
            box(c,-.05-i*.011,0,z,.025,w*(1-i*.097),h,.007)
    for i in range(7):
        button(ink,i*.031-.082,-.077,.063,.011)
        button(stone,i*.031-.082,-.081,.063,.007)
    for x in [-.078,.091]:
        disk(brass,x,0,.122,.012,.096)
    tube(teak,[(-.107,0,.22),(.12,0,.22)],.024,20)
    export("charcoal-iron")

    box(dark,0,0,.026,.338,.116,.051,.014)
    box(teak,0,0,.111,.274,.093,.138,.018)
    button(teak,0,0,.176,.138)
    button(gold,0,-.051,.166,.121)
    button(cream,0,-.06,.166,.109)
    for i,a,u,v in ring(12):
        box(coal,.092*u,-.076,.166+.092*v,.016,.005,.006,.001,spin=-a)
    for a,l in [(.52,.082),(2.59,.062)]:
        tube(ink,[(0,-.081,.166),(l*cos(a),-.081,.166+l*sin(a))],.005)
    button(red,0,-.076,.166,.011)
    export("mantel-clock")

    box(teak,0,0,.02,.366,.154,.04,.011)
    for x in [-.154,.154]:
        disk(honey,x,0,.029,.015,.284)
        bead(gold,x,0,.319,.022)
    for j in range(2):
        z=.14+j*.14
        tube(teak,[(-.176,0,z),(.176,0,z)],.012)
        for i in range(26):
            c=gold if i%4==0 else [red,leaf,indigo,rose,turq,brass][j*3+i//9]
            arc(c,(-.126+i*.01,0,z-.029),.043,.043,.0048,"yz",n=24)
    export("bangle-stand")

    box(teak,0,0,.091,.48,.318,.182,.011)
    for i in range(7):
        box(rust if i%2 else cane,0,.167+i*.007,.103,.446,.01,.168,.003)
        button(gold,i*.056-.167,-.162,.098,.017)
        button(coal,i*.056-.167,-.169,.098,.011)
    for i in range(21):
        x=-.208+i*.0208
        box(milk,x,-.079,.187,.019,.132,.023,.002)
        if i%7 not in [2,6]:
            box(coal,x+.01,-.055,.204,.011,.076,.021,.002)
    box(honey,0,.079,.204,.462,.168,.046,.009)
    for i in range(13):
        box(dark,i*.03-.18,.081,.228,.015,.074,.003,.001,yaw=-.29)
    for s in [-1,1]:
        box(gold,s*.221,-.16,.047,.026,.012,.068,.002)
    export("harmonium")


def play():
    for x,r,h,c in [(-.126,.118,.251,brass),(.119,.093,.28,teak)]:
        disk(rust,x,0,0,r,.051)
        hoop(gold,(x,0,.027),r,.003)
        turn(c,[(0,.049),(r*.69,.049),(r,.103),(.99*r,.159),(.83*r,h),(0,h)],x)
        for _,a,u,v in ring(18):
            tube(linen,[(x+.68*r*u,.68*r*v,.048),(x+1.01*r*u,1.01*r*v,.107),
                      (x+1.01*r*u,1.01*r*v,.159),(x+.89*r*u,.89*r*v,h)],.004)
        disk(cream,x,0,h,r*.9,.012)
        disk(linen,x,0,h+.012,r*.69,.005)
        disk(coal,x+.008,0,h+.017,r*.35,.005)
        hoop(cane,(x,0,h),r*.88,.007)
    export("tabla")

    tube(teak,[(-.23,0,.145),(-.112,0,.145),(.106,0,.145),(.23,0,.145)],[.122,.143,.131,.099],40)
    for s,r in [(-1,.122),(1,.099)]:
        tube(linen,[(s*.224,0,.145),(s*.24,0,.145)],r,32)
        arc(bronze,(s*.223,0,.145),r,r,.008,"yz")
    for i,a,u,v in ring(18):
        b=a+pi/9
        tube(cane,[(-.225,.126*u,.145+.126*v),(-.11,.151*u,.145+.151*v),
                   (.09,.141*cos(b),.145+.141*sin(b)),(.224,.103*cos(b),.145+.103*sin(b))],.004)
        bead(gold,.09,.142*cos(b),.145+.142*sin(b),.009)
    export("dholak")

    box(cane,0,0,.018,.5,.5,.036,.003)
    for s in [-1,1]:
        box(dark,0,s*.246,.035,.52,.029,.07,.004)
        box(dark,s*.246,0,.035,.029,.47,.07,.004)
        for t in [-1,1]:
            disk(coal,s*.206,t*.206,.037,.023,.004)
            for x,y in [(.132,.167),(.167,.132)]:
                disk(red,x*s,y*t,.037,.013,.002)
                hoop(ink,(x*s,y*t,.038),.014,.001)
        for d in [.154,.18]:
            box(ink,0,s*d,.037,.267,.002,.001,0)
            box(ink,s*d,0,.037,.002,.267,.001,0)
    hoop(red,(0,0,.038),.083,.002)
    for n,r in [(6,.03),(12,.059)]:
        for i,_,u,v in ring(n):
            disk(cream if i%2 else ink,u*r,v*r,.042,.014,.009,16)
    disk(red,0,0,.042,.014,.01)
    disk(milk,.072,-.167,.042,.019,.01)
    export("carrom-board")

    turn("ba552d",[(0,0),(.073,0),(.067,.029),(.112,.092),(.119,.141),
                    (.099,.186),(.045,.221),(.02,.225),(.016,.241),(0,.251)])
    for r,z in [(.072,.013),(.118,.128),(.117,.15),(.113,.159)]:
        hoop(cream,(0,0,z),r,.002)
    dotted(gold,.119,.139,36,.004)
    box(coal,0,-.078,.20,.053,.009,.009,.003,tilt=.55)
    for i in range(5):
        disk(gold if i%2 else steel,.079+i*.013,-.122,.002+i*.001,.018,.004)
    export("gullak")

    for i,a,u,v in ring(52):
        for s in [-1,1]:
            b=a+s*1.35
            tube(honey if i%3==0 else cane,[(.165*u,.165*v,.014),(.175*cos(b),.175*sin(b),.326)],.0054)
        tube(linen if i%2 else red,[(0,0,.321),(.171*u,.171*v,.331)],[.001,.011])
    for z,r in [(.019,.164),(.169,.132),(.324,.173)]:
        for j in range(5):
            hoop([teal,marigold,red,marigold,teal][j],(0,0,z+j*.007-.014),r,.004,52)
    for j in range(13):
        hoop([rose,cream,teal][j//2%3],(0,0,.33),.012+j*.012,.005,48)
    export("moorha")

    for z,r,h,c in [(.043,.231,.086,"89807a"),(.091,.212,.013,teak),(.141,.218,.091,"a99880")]:
        disk(c,0,0,z-h/2,r,h,48)
        hoop(stone,(0,0,z+h/2-.006),r,.003)
    disk(dark,0,0,.186,.047,.003)
    hoop(stone,(0,0,.186),.047,.006)
    for i,a,u,v in ring(26):
        tube("897868",[(.089*u,.089*v,.187),(.201*u,.201*v,.187)],.0015)
    disk(teak,.159,0,.182,.017,.183)
    bead(honey,.159,0,.365,.022)
    disk(tin,.159,0,.185,.022,.034)
    export("chakki")



def football():
    # Truncate the twelve vertices of an icosahedron at one third of each edge.
    # Each old vertex makes a pentagon, each triangular face a white hexagon.
    from math import atan2
    g = (1+5**.5)/2
    points = [Vector(p) for i in [-1,1] for j in [-g,g]
              for p in [(0,i,j),(i,j,0),(j,0,i)]]
    ball = Vector((0,0,.11))

    def panel(color, points):
        normal = sum(points, Vector()).normalized()
        u = normal.orthogonal().normalized()
        v = normal.cross(u)
        points.sort(key=lambda p: atan2(p.dot(v),p.dot(u)))
        rim = [ball + p.normalized()*.11 for p in points]
        middle = [ball + (normal+p.normalized()).normalized()*.111 for p in points]
        verts = [ball + normal*.112, *rim, *middle]
        n = len(rim)
        faces = []
        for i in range(1,n+1):
            j = i%n+1
            faces.extend([(0,n+i,n+j),(n+i,i,j,n+j)])
        mesh(color,verts,faces)
        if color == milk:
            tube(coal,rim,.00085,6,True)

    for i,a in enumerate(points):
        neighbours = [j for j,b in enumerate(points) if abs((a-b).length-2)<.001]
        panel(coal,[a*2+points[j] for j in neighbours])
        for j in neighbours:
            for k in neighbours:
                b,c = points[j],points[k]
                if i < j < k and (b-c).length < 2.01:
                    panel(milk,[a*2+b,a*2+c,b*2+a,b*2+c,c*2+a,c*2+b])
    export("football")


def games():
    for s in [-1,1]:
        x,y,z=.167*s,.108*s,.015
        color=red if s<0 else turq
        tube(color,[(x+.145*u,y+.105*v,z) for _,_,u,v in ring(48)],.006,10,True)
        for j in range(-8,9):
            q=j/9
            w=(1-q*q)**.5
            tube(linen,[(x+.145*q,y-.105*w,z),(x+.145*q,y+.105*w,z)],.0016,5)
            tube(milk,[(x-.145*w,y+.105*q,z+.001),(x+.145*w,y+.105*q,z+.001)],.0016,5)
        tube(ink,[(x-.143*s,y,z),(-.289*s,y,z)],.005)
        tube(color,[(-.14*s,y,z),(-.302*s,y,z)],.014)
        for j in range(8):
            arc(cream,(-s*(.159+j*.018),y,z),.014,.014,.0015,"yz",n=12)
    bead(milk,0,0,.019,.019)
    disk(blue,0,0,.023,.018,.011)
    for i,a,u,v in ring(14):
        tube(milk,[(.013*u,.013*v,.032),(.034*u,.034*v,.087)],[.0025,.007],6)
    hoop(linen,(0,0,.069),.027,.002)
    export("badminton")

    box(cane,-.092,0,.032,.409,.103,.053,.014)
    for j in range(-4,5):
        box(linen,-.095,j*.01,.059,.36,.0009,.0007,0)
    tube(honey,[(.057,0,.03),(.313,0,.03)],.017,18)
    tube(blue,[(.133,0,.03),(.315,0,.03)],.021,18)
    for j in range(13):
        arc(turq,(.149+j*.012,0,.03),.021,.021,.0014,"yz",n=16)
    for x,c in [(.052,blue),(.026,red),(-.011,blue)]:
        box(c,x,0,.061,.021,.085,.003,.001,yaw=.18)
    bead(rust,.061,-.108,.04,.04)
    for j in [-1,0,1]:
        arc(cream,(.061+j*.003,-.108,.04),.04,.04,.00085,"yz")
    export("cricket-bat")

    # Patang with curved bamboo cross spar, paper tail and a wound firki.
    tips = [(0,.24,.033),(-.235,.031,.002),(0,-.195,.018),(.235,.031,.002)]
    for i,c in enumerate([red,marigold,red,marigold]):
        vertices=[(0,.031,.043),tips[i],tips[(i+1)%4]]
        mesh(c,vertices,[(0,1,2),(2,1,0)])
    tube(cane,[tips[0],(0,.031,.046),tips[2]],.003)
    tube(cane,[(.235*j/14,.031+.06*(1-(j/14)**2),.005+.043*(1-(j/14)**2)) for j in range(-14,15)],.003)
    mesh(blue,[tips[2],(-.06,-.26,.012),(.06,-.26,.012)],[(0,1,2),(2,1,0)])
    tube(teak,[(.063,-.166,.042),(.25,-.166,.042)],.009)
    tube(turq,[(.117,-.166,.042),(.20,-.166,.042)],.035,24)
    for x in [.111,.204]:
        tube(cane,[(x-.005,-.166,.042),(x+.005,-.166,.042)],.041,24)
    for j in range(12):
        arc(mint,(.122+j*.006,-.166,.042),.035,.035,.0014,"yz",n=20)
    tube(linen,[(0,.031,.044),(.055,-.059,.078),(.154,-.166,.076)],.0013)
    export("kite")
    football()

    tube(honey,[(-.274,.036,.023),(.274,.036,.023)],.018,20)
    tube(red,[(-.264,.036,.023),(-.141,.036,.023)],.021,20)
    for x in [-.244,-.235,-.162,.235,.244]:
        radius = .021 if x<0 else .018
        arc(gold,(x,.036,.023),radius,radius,.002,"yz",n=16)
    tube(cane,[(-.107,-.094,.019),(-.065,-.075,.019),(.054,-.024,.019),(.096,-.006,.019)],
         [.002,.019,.019,.002],20)
    for x in [-.04,.017]:
        tube(teal,[(x,-.047+x*.43,.019),(x+.01,-.043+x*.43,.019)],.0195)
    export("gilli-danda")

    # Glazed marbles, swirls and a gathered block-printed drawstring pouch.
    turn(indigo,[(0,0),(.061,0),(.079,.038),(.076,.081),(.048,.113),(.038,.124),
                (.06,.153),(.047,.152),(.031,.127),(0,.112)],-.059,.047)
    for j in range(3):
        dotted(cane,.079-j*.003,.041+.016*j,17,.003,-.059,.047)
    hoop(gold,(-.059,.047,.12),.044,.006)
    tube(gold,[(-.06,0,.122),(-.038,-.037,.085),(-.047,-.066,.012)],.0026)
    bead(red,-.047,-.066,.012,.009)
    colors=["118a86","3066a6","b72722","539426","dfa437"]
    metal.update(colors)
    for i in range(13):
        x,y=(.04+.044*(i%3)+.013*(i//3),-.135+.041*(i//3))
        if i<3:
            x,y=-.112+.041*i,-.092
        bead(colors[i%5],x,y,.019,.019)
        tube(mint if i%2 else milk,[(x+.019*u,y+.019*v,.019+.004*sin(2*a)) for _,a,u,v in ring(22)],.0016,6,True)
        bead(milk,x-.008,y-.006,.035,.003)
    export("kanche")

cookware()
serving()
pantry()
prayer()
living()
play()
games()
assert len(roots) == 42


def catalogue(path):
    # Scale only the print layout, after exporting at placement scale.
    for i,root in enumerate(roots.values()):
        root.rotation_euler.z=-.36
        bpy.context.view_layer.update()
        pts=[m.matrix_world @ v.co for m in root.children for v in m.data.vertices]
        xs=[p.x for p in pts]
        ys=[.7071*(p.y+p.z) for p in pts]
        k=.81/max(max(xs)-min(xs),max(ys)-min(ys))
        root.scale=(k,k,k)
        root.location=(i%6-2.5-k*(max(xs)+min(xs))/2,
                       (3-i//6-k*(max(ys)+min(ys))/2)*2**.5,0)

    bpy.ops.mesh.primitive_plane_add(size=80)
    ground=bpy.data.materials.new("Parchment")
    ground.diffuse_color=(.74,.615,.46,1)
    bpy.context.object.data.materials.append(ground)
    scene.world=bpy.data.worlds.new("Skylight")
    scene.world.color=(.62,.65,.72)
    for pos,energy,size,color in [((-4,-5,8),1100,5,(1,.91,.81)),((3,4,7),850,4,(1,.97,.9))]:
        bpy.ops.object.light_add(type="AREA",location=pos)
        lamp=bpy.context.object
        lamp.data.energy=energy
        lamp.data.size=size
        lamp.data.color=color
        lamp.rotation_euler=(-lamp.location).to_track_quat("-Z","Y").to_euler()
    bpy.ops.object.camera_add(location=(0,-11,11),rotation=(pi/4,0,0))
    scene.camera=bpy.context.object
    scene.camera.data.type="ORTHO"
    scene.camera.data.ortho_scale=7.16
    scene.render.engine="CYCLES"
    scene.cycles.samples=9
    scene.cycles.max_bounces=4
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1680
    scene.render.resolution_y=1960
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format="JPEG"
    scene.render.image_settings.quality=94
    scene.render.filepath=str(Path(__file__).with_suffix(".jpg"))
    if path.suffix.lower() != ".blend":
        raise ValueError("Supply a .blend path")
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    bpy.ops.render.render(write_still=True)


if "--" in sys.argv:
    catalogue(Path(sys.argv[sys.argv.index("--")+1]).resolve())
