"""Blender 5.3, metres. Run separately from everyday.py to regenerate the roof."""
import sys
from math import sin, cos, pi
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
import interiors as kit
from interiors import (box, disk, tube, mesh, save, flowerpot, ink, stone, cream,
                       marigold, steel, copper, rust, honey, teal, linen, turq, indigo)

kit.OUT = kit.OUT / "rooms"
kit.OUT.mkdir(exist_ok=True)

# Sun-baked tile courses and a limewashed parapet with sandstone coping.
box("a57455", 0, 0, -.065, 8, 6, .18)
for j in range(12):
    for i in range(16):
        c = ["dbac87", "d3a17b", "d6a681", "d9aa84"][(i*19 + j*j + i*j) % 4]
        box(c, -3.75+i*.5, -2.75+j*.5, .035, .493, .493, .035, .005, n=1)
for axis in [0, 1]:
    for sign in [-1, 1]:
        x, y = (3.92*sign, 0) if axis else (0, 2.92*sign)
        for z, thick, height, color in [(.48,.16,.90,"eed4a0"),(.12,.19,.13,rust),
                                        (.90,.175,.05,cream),(.965,.21,.09,copper)]:
            w, d = (thick, 5.82) if axis else (8.02, thick)
            box(color, x, y, z, w, d, height)
for x in [-3.85, 3.85]:
    for y in [-2.85, 0, 2.85]:
        box("e8bd86", x, y, .52, .31, .31, 1.02)
        box(cream, x, y, 1.055, .36, .36, .078)
        box(rust, x, y, 1.12, .39, .39, .06)
for i in range(4):
    flowerpot(-3.48 + i*.47, 2.55, .052)
# An iron rainwater grate.
box(stone, 3.4, -2.45, .058, .35, .35, .012)
for i in range(6):
    box(ink, 3.28+i*.048, -2.45, .066, .027, .24, .008)
save("terrace")

# Two lengths of galvanised wire tied to enamelled T-posts.
for x in [-2.85, 2.85]:
    box("beb8a4", x, 0, .15, .4, .42, .25, .03)
    disk(steel, x, 0, .30, .135, .06)
    disk(teal, x, 0, .28, .052, 1.84)
    for z in [.37,.48,1.98,2.1]:
        disk(cream, x, 0, z, .057, .041)
    tube(teal, [(x,-.53,2.09),(x,.53,2.09)], .04)
    for side in [-1,1]:
        tube(steel, [(x,0,1.78),(x,.36*side,2.09)], .018)
        disk(steel, x, side*.44, 2.035, .032, .12)

def wire(x):
    return 1.91+.21*(x/2.85)**2

for y in [-.44,.44]:
    tube(stone, [(x/20,y,wire(x/20)) for x in range(-57,58)],.012)

def cloth(left, y, width, height, color, stripe, phase):
    # Vertical folds, pinned shoulders and a billowing hem on both faces.
    def point(i,j):
        u, v = i/32, j/24
        x = left + width*u + .09*v*v
        wave = sin(phase+6*pi*u+v)*.058 + cos(phase+11*pi*u)*.029
        return (x, y + v*.18 + (.13+v)*wave + .09*sin(v*3.14),
                wire(left+width*u)+.014-height*v-.052*sin(pi*u)+v*wave*.46)
    for i in range(32):
        for j in range(24):
            c = stripe if j in (2,20,22) or i in (0,31) else color
            if j in (4,18) and i%4==2:
                c = cream
            if color == linen and (i%8==2 or j%6==4):
                c = rust
            face = [point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
            mesh(c, face, [(0,1,2,3)])
            mesh(c, face[::-1], [(0,1,2,3)])
    for x in (left+.05,left+width-.05):
        box(honey,x,y,wire(x)+.045,.047,.049,.154,.008,tilt=.12)
        box(steel,x,y,wire(x)+.045,.052,.056,.021)
cloth(-2.57,-.44,1.48,1.48,"ba2545",marigold,1)
cloth(-.86,-.44,.84,.94,linen,indigo,2)
cloth(.22,-.44,1.56,1.31,turq,cream,4)
cloth(1.98,-.44,.59,.64,marigold,rust,3)
cloth(-2.12,.44,1.13,1.16,indigo,cream,2)
cloth(-.65,.44,2.09,1.52,"e57526",cream,3)
save("clothesline")
