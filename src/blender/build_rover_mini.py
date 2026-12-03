import bpy, bmesh, math, sys, os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

OUT = os.environ.get('OUT', '/tmp/claude-0/t/bl/out')
os.makedirs(OUT, exist_ok=True)
VIEWS = os.environ.get('VIEWS', 'side,f34,r34,front').split(',')
SAMPLES = int(os.environ.get('SAMPLES', '48'))
RES = float(os.environ.get('RES', '1'))

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene

# ---------------- smooth table functions ----------------
def smooth_fn(tab, sigma=0.012, lo=None, hi=None):
    k = np.array([t[0] for t in tab]); v = np.array([t[1] for t in tab])
    lo = k.min() - .2 if lo is None else lo; hi = k.max() + .2 if hi is None else hi
    g = np.linspace(lo, hi, 4000); fv = np.interp(g, k, v)
    d = g[1] - g[0]; n = int(4 * sigma / d) + 1
    ker = np.exp(-0.5 * (np.arange(-n, n + 1) * d / sigma) ** 2); ker /= ker.sum()
    fp = np.pad(fv, n, mode='edge'); sm = np.convolve(fp, ker, mode='valid')
    return lambda z: float(np.interp(z, g, sm))

def lin(c):  # sRGB hex -> linear tuple
    r, g, b = [((c >> s) & 255) / 255 for s in (16, 8, 0)]
    f = lambda u: u / 12.92 if u <= .04045 else ((u + .055) / 1.055) ** 2.4
    return (f(r), f(g), f(b), 1)

# ---------------- materials ----------------
def mat(name, col, rough=.4, metal=0, coat=0, coatr=.03, trans=0, emit=None, alpha=1):
    m = bpy.data.materials.new(name)
    p = m.node_tree.nodes['Principled BSDF']
    p.inputs['Base Color'].default_value = lin(col) if isinstance(col, int) else col
    p.inputs['Roughness'].default_value = rough
    p.inputs['Metallic'].default_value = metal
    p.inputs['Coat Weight'].default_value = coat
    p.inputs['Coat Roughness'].default_value = coatr
    p.inputs['Transmission Weight'].default_value = trans
    if emit:
        p.inputs['Emission Color'].default_value = lin(emit[0]); p.inputs['Emission Strength'].default_value = emit[1]
    m.diffuse_color = lin(col) if isinstance(col, int) else col
    return m


NF, NC, NS, NRC, NR = 8, 18, 30, 12, 6

def outline(xf, xr, w, rxf, ryf, rxr, ryr, bowf, bowr):
    pts = []
    rxf = min(rxf, (xf - xr) * .55); rxr = min(rxr, (xf - xr) * .3)
    ryf = min(ryf, w * .98); ryr = min(ryr, w * .98)
    yf = w - ryf
    for i in range(NF):
        y = yf * i / NF; pts.append((xf - bowf * (y / max(yf, 1e-4)) ** 2, y))
    cx, cy = xf - bowf - rxf, yf
    for i in range(NC):
        a = (math.pi / 2) * i / NC
        c, s = math.cos(a), math.sin(a)
        e = 2.0 / 2.3
        pts.append((cx + rxf * math.copysign(abs(c) ** e, c), cy + ryf * math.copysign(abs(s) ** e, s)))
    x0, x1 = cx, xr + bowr + rxr
    for i in range(NS):
        t = i / NS; pts.append((x0 + (x1 - x0) * t, w))
    cx2, cy2 = x1, w - ryr
    for i in range(NRC):
        a = math.pi / 2 + (math.pi / 2) * i / NRC
        c, s = math.cos(a), math.sin(a); e = 2.0 / 2.6
        pts.append((cx2 + rxr * math.copysign(abs(c) ** e, c), cy2 + ryr * math.copysign(abs(s) ** e, s)))
    yr = w - ryr
    for i in range(NR + 1):
        y = yr * (1 - i / NR); pts.append((xr + bowr * (y / max(yr, 1e-4)) ** 2, y))
    return pts

def zlevels(z0, z1, step):
    return list(np.arange(z0, z1 + 1e-6, step))

def build_stack(name, zs, fn, crown_top=0.0, crown_bot=0.0, cap_rows=8, m=None):
    """fn(z)->outline half points.  builds half-shell y>=0, + top/bottom caps collapsing to y=0."""
    rows = [[(x, y, z) for (x, y) in fn(z)] for z in zs]
    n = len(rows[0])
    bot = rows[0]; top = rows[-1]
    caps_b = []
    for k in range(cap_rows, 0, -1):
        f = k / cap_rows
        caps_b.append([(x, y * f, zs[0] - crown_bot * (1 - f * f)) for (x, y, z) in bot])
    caps_t = []
    for k in range(1, cap_rows + 1):
        f = 1 - k / cap_rows
        caps_t.append([(x, y * f, zs[-1] + crown_top * (1 - f * f)) for (x, y, z) in top])
    allrows = caps_b[:1] and [[(x, 0.0, z) for (x, y, z) in caps_b[0]]] + caps_b[1:] if False else caps_b
    grid = caps_b + rows + caps_t
    # force centerline exact
    grid[0] = [(x, 0.0, z) for (x, y, z) in grid[0]]
    grid[-1] = [(x, 0.0, z) for (x, y, z) in grid[-1]]
    verts = [v for r in grid for v in r]
    faces = []
    R = len(grid)
    for r in range(R - 1):
        for i in range(n - 1):
            a = r * n + i; faces.append((a, a + 1, a + 1 + n, a + n))
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); me.update()
    o = new_obj(name, me, m)
    # mirror + weld
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bm.to_mesh(me); bm.free()
    mod = o.modifiers.new('mir', 'MIRROR'); mod.use_axis[0] = False; mod.use_axis[1] = True
    mod.use_clip = True; mod.use_mirror_merge = True; mod.merge_threshold = 1e-4
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    bpy.ops.object.modifier_apply(modifier='mir')
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = True
    o.select_set(False)
    return o


def new_obj(name, me, m=None):
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if m is not None: o.data.materials.append(m)
    return o

# ================= ROVER MINI COOPER (classic) =================
# units m, +x forward, +y left, z up.  L 3.054  W 1.41(with flares)  H 1.346  WB 2.036
PAINT = int(os.environ.get('PAINT', '0x07291a'), 16)
M = dict(
    paint=mat('Paint_Body', PAINT, .3, 0, 1, .02),
    roof=mat('Paint_Roof', 0xefefea, .3, 0, 1, .02),
    black=mat('Plastic_Black', 0x161618, .6),
    gloss=mat('Gloss_Black', 0x0b0b0c, .12, 0, 1, .02),
    glass=mat('Glass', 0x1e262b, .02, 0, 1, .0),
    chrome=mat('Chrome', 0xf4f4f4, .05, 1),
    rim=mat('Rim_Silver', 0xc6c9cd, .25, 1),
    tire=mat('Tire', 0x151515, .75),
    well=mat('WheelWell', 0x070707, .9),
    lens=mat('Lens', 0xffffff, .0, 0, 0, 0, 1.0),
    refl=mat('Reflector', 0xe8e8e8, .15, 1),
    tail_red=mat('Tail_Red', 0xa80c14, .1, 0, 1, .02),
    amber=mat('Amber', 0xff7a10, .15, 0, 1, .02),
    clear=mat('Tail_Clear', 0xeeeeee, .1, 0, 1, .02),
    plate=mat('Plate', 0xf4f4f0, .5),
    stripe=mat('Stripe_White', 0xefefea, .3, 0, 1, .02),
    seam=mat('Seam', 0x050806, .7),
)

WX = (1.018, -1.018); WR = .268; YC = .595
# ---- lower body: side-profile tables (z -> x) ----
XF = smooth_fn([(.19, 1.36), (.24, 1.42), (.30, 1.45), (.50, 1.465), (.68, 1.46), (.73, 1.45), (.76, 1.43), (.78, 1.40),
                (.80, 1.33), (.82, 1.22), (.84, 1.08), (.86, .92), (.88, .76), (.895, .66)], .008)
def REAR_X(z):   # one smooth convex arc from the bumper up through boot lid, rear window and roof
    return -1.47 + (.47 * (z - .5) ** 2 if z > .5 else .94 * (.5 - z) ** 2)
XR = smooth_fn([(z, REAR_X(z)) for z in np.linspace(.17, .92, 40)], .006)
W = smooth_fn([(.19, .56), (.25, .638), (.35, .68), (.55, .697), (.72, .69), (.82, .675), (.895, .648)], .015)
RXF = smooth_fn([(.19, .2), (.6, .2), (.8, .2), (.9, .12)], .02)
RYF = smooth_fn([(.19, .24), (.6, .24), (.8, .24), (.9, .14)], .02)
RXR = smooth_fn([(.19, .16), (.5, .22), (.8, .22), (.9, .16)], .02)
RYR = smooth_fn([(.19, .22), (.5, .30), (.8, .30), (.9, .2)], .02)
BOWF = lambda z: .025
BOWR = lambda z: .045
ZB, ZT = .19, .895
def body_outline(z):
    return outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z))
zs = zlevels(ZB, .76, .01) + zlevels(.765, ZT, .004)
body = build_stack('Body', zs, body_outline, crown_top=.006, crown_bot=.0, cap_rows=10, m=M['paint'])
for k in ('black', 'well', 'seam'):
    body.data.materials.append(M[k])

# wheel arches
AR = .335; AZ = WR + .03
cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=AR, depth=.6, location=(wx, sd * .78, AZ), rotation=(math.pi / 2, 0, 0))
        cutters.append(bpy.context.active_object)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters: c.select_set(True)
bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'MANIFOLD'
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut)
def zone(c):
    x, y, z = c
    for wx in WX:
        if math.hypot(x - wx, z - AZ) < AR + .01 and abs(y) < .69: return 2
    if z < .2: return 1
    return 0
for p in body.data.polygons: p.material_index = zone(p.center)
body.select_set(False)

def bvh_of(o):
    bm = bmesh.new(); bm.from_mesh(o.data); t = BVHTree.FromBMesh(bm); bm.free(); return t
BB = bvh_of(body)
def hit(org, d):
    return BB.ray_cast(Vector(org), Vector(d).normalized())
def surf_front(y, z): r = hit((4, y, z), (-1, 0, 0)); return r[0], r[1]
def surf_rear(y, z): r = hit((-4, y, z), (1, 0, 0)); return r[0], r[1]
def surf_side(x, z): r = hit((x, 3, z), (0, -1, 0)); return r[0], r[1]
def surf_top(x, y): r = hit((x, y, 3), (0, 0, -1)); return r[0], r[1]

def strip_path(pts, prof, m, name, closed=False):
    """pts: list of (pos Vector, out Vector, up Vector); prof list of (o,u)"""
    bm = bmesh.new(); rows = []
    for (p, o, u) in pts:
        rows.append([bm.verts.new(p + o * a + u * b) for (a, b) in prof])
    n = len(prof)
    for i in range(len(rows) - 1):
        for k in range(n - 1):
            f = bm.faces.new((rows[i][k], rows[i][k + 1], rows[i + 1][k + 1], rows[i + 1][k])); f.smooth = True
    # end caps
    for r in (rows[0], rows[-1]):
        if n > 2:
            try: bm.faces.new(r)
            except Exception: pass
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)

# ================= GREENHOUSE + ROOF =================
GF = smooth_fn([(.885, .70), (.92, .66), (1.27, .30), (1.30, .265)], .008)
GR = smooth_fn([(z, REAR_X(z) + .004) for z in np.linspace(.86, 1.32, 30)], .006)
GW = smooth_fn([(.885, .635), (.92, .628), (1.27, .55), (1.30, .542)], .008)
def gh_outline(z):
    return outline(GF(z), GR(z), GW(z), .12, .14, .12, .14, .03, .02)
NS = 140; NF = 40; NR = 40; NC = 30; NRC = 30
gh = build_stack('Greenhouse', zlevels(.885, 1.30, .004), gh_outline, crown_top=.0, cap_rows=6, m=M['glass'])
gh.data.materials.append(M['paint']); gh.data.materials.append(M['chrome'])
def rr_in(u, v, u0, u1, v0, v1, r):
    if not (u0 <= u <= u1 and v0 <= v <= v1): return False
    du = max(u0 + r - u, 0, u - (u1 - r)); dv = max(v0 + r - v, 0, v - (v1 - r))
    return du * du + dv * dv <= r * r
def gzone(p):
    c, n = p.center, p.normal
    ax, ay = abs(n.x), abs(n.y)
    if n.x > .45:   # windscreen
        return 0 if rr_in(c.y, c.z, -.52, .52, .925, 1.27, .07) else 1
    if n.x < -.45:  # rear window
        return 0 if rr_in(c.y, c.z, -.47, .47, .955, 1.255, .08) else 1
    if ay > .6:     # side: door glass + rear quarter glass
        if -.295 < c.x < GF(c.z) - .10 and .93 < c.z < 1.265: return 0
        if rr_in(c.x, c.z, -1.06, -.385, .93, 1.255, .06): return 0
    return 1
for p in gh.data.polygons: p.material_index = gzone(p)
# chrome window surrounds: rounded-rect loops projected onto the greenhouse
GHV = bmesh.new(); GHV.from_mesh(gh.data); GHB = BVHTree.FromBMesh(GHV)
def rr_loop(u0, u1, v0, v1, r, n=24):
    pts = []
    for (cu, cv, a0) in ((u1 - r, v1 - r, 0), (u0 + r, v1 - r, 90), (u0 + r, v0 + r, 180), (u1 - r, v0 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); pts.append((cu + r * math.cos(a), cv + r * math.sin(a)))
    return pts
def window_trim(loop2d, to3d, dirv, name):
    pts = []
    L = len(loop2d)
    for i in range(L):
        org = to3d(*loop2d[i])
        r = GHB.ray_cast(org, dirv)
        if r[0] is None: continue
        nrm = Vector(r[1])
        if nrm.dot(dirv) > 0: nrm = -nrm
        pts.append([r[0], nrm])
    out = []
    for i in range(len(pts)):
        a = pts[i - 1][0]; b = pts[(i + 1) % len(pts)][0]
        t = (b - a).normalized(); nrm = pts[i][1]
        out.append((pts[i][0], nrm, t.cross(nrm).normalized()))
    out.append(out[0])
    strip_path(out, [(0, -.014), (.006, -.012), (.01, -.004), (.01, .004), (.006, .012), (0, .014)], M['chrome'], name)
# no chrome frame on the windscreen (ひでさん)
# window_trim(rr_loop(-.52, .52, .925, 1.27, .07), lambda u, v: Vector((3, u, v)), Vector((-1, 0, 0)), 'WinTrimF')
window_trim(rr_loop(-.47, .47, .955, 1.255, .08), lambda u, v: Vector((-3, u, v)), Vector((1, 0, 0)), 'WinTrimR')
for sd in (1, -1):
    poly = [(-.295 + (GF(.93) - .10 + .295) * k / 20, .93) for k in range(20)]
    poly += [(GF(z) - .10, z) for z in np.linspace(.93, 1.265, 20)][:-1]
    poly += [(GF(1.265) - .10 + (-.295 - GF(1.265) + .10) * k / 20, 1.265) for k in range(20)]
    poly += [(-.295, z) for z in np.linspace(1.265, .93, 20)][:-1]
    for _ in range(3):   # chaikin: round the corners a little
        q = []
        for i in range(len(poly)):
            a, b = poly[i], poly[(i + 1) % len(poly)]
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        poly = q
    lp = poly
    window_trim(lp, lambda u, v, sd=sd: Vector((u, sd * 3, v)), Vector((0, -sd, 0)), 'WinTrimD')
    window_trim(rr_loop(-1.06, -.385, .93, 1.255, .06), lambda u, v, sd=sd: Vector((u, sd * 3, v)), Vector((0, -sd, 0)), 'WinTrimQ')

RF = smooth_fn([(1.29, .29), (1.31, .28), (1.335, .23), (1.346, .16)], .006)
RR = smooth_fn([(1.29, -1.19), (1.31, -1.172), (1.335, -1.125), (1.346, -1.05)], .006)
RW = smooth_fn([(1.29, .565), (1.31, .56), (1.335, .53), (1.346, .45)], .006)
def roof_outline(z):
    return outline(RF(z), RR(z), RW(z), .14, .16, .14, .16, .02, .02)
roof = build_stack('Roof', zlevels(1.29, 1.346, .003), roof_outline, crown_top=.01, cap_rows=8, m=M['roof'])
# rain gutters (white) along the sides, sitting just under the roof edge
GUT = [(0, -.012), (.018, -.012), (.024, -.004), (.024, .006), (.0, .008)]
for sd in (1, -1):
    pts = []
    for k in range(41):
        x = .26 + (-1.12 - .26) * k / 40
        pts.append((Vector((x, sd * (RW(1.29) - .004), 1.292)), Vector((0, sd, 0)), Vector((0, 0, 1))))
    strip_path(pts, GUT, M['roof'], 'Gutter')

# ================= BODY SEAMS / SHUT LINES =================
def side_line(p0, p1, w, off, m, name, n=40, sd=1):
    pts = []
    for k in range(n + 1):
        t = k / n; x = p0[0] + (p1[0] - p0[0]) * t; z = p0[1] + (p1[1] - p0[1]) * t
        loc, nrm = surf_side(x, z)
        if loc is None: continue
        nr = Vector(nrm); nr.y = abs(nr.y); nr = Vector((nr.x, sd * nr.y, nr.z))
        p = Vector((loc.x, sd * abs(loc.y), loc.z))
        d = Vector((p1[0] - p0[0], 0, p1[1] - p0[1])).normalized()
        side = d.cross(nr).normalized()
        pts.append((p, nr, side))
    prof = [(off * .3, -w / 2), (off, -w / 2 * .6), (off, w / 2 * .6), (off * .3, w / 2)]
    return strip_path(pts, prof, m, name)
for sd in (1, -1):
    # external A-panel seam (vertical flange just behind the front wheel)
    side_line((.665, .255), (.665, .885), .012, .009, M['paint'], 'SeamA', sd=sd)
    # door shut lines
    side_line((.615, .26), (.62, .882), .006, .001, M['seam'], 'DoorF', sd=sd)
    side_line((-.32, .26), (-.33, .882), .006, .001, M['seam'], 'DoorR', sd=sd)
    side_line((.615, .262), (-.32, .262), .006, .001, M['seam'], 'DoorB', sd=sd)
    # sill seam (horizontal flange along the bottom)
    side_line((.69, .215), (-.69, .215), .014, .01, M['paint'], 'Sill', sd=sd)
    # rear C-panel seam
    side_line((-1.30, .30), (-1.32, .885), .010, .007, M['paint'], 'SeamC', sd=sd)
    # chrome door handle
    loc, nrm = surf_side(-.24, .77)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(loc.x, sd * (abs(loc.y) + .012), .77))
    h = bpy.context.active_object; h.scale = (.12, .02, .022); h.data.materials.append(M['chrome'])
    bv = h.modifiers.new('bv', 'BEVEL'); bv.width = .009; bv.segments = 3; bpy.ops.object.shade_smooth()
    # door mirror (chrome bullet on a stalk)
    loc, nrm = surf_side(.50, .87)
    yb = abs(loc.y)
    bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.008, depth=.09, location=(.50, sd * (yb + .04), .91), rotation=(math.pi / 2 - sd * .5, 0, 0))
    bpy.context.active_object.data.materials.append(M['chrome'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.05, location=(.49, sd * (yb + .085), .945))
    mi = bpy.context.active_object; mi.scale = (1.25, .75, .8); mi.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()
    # fuel cap on the rear quarter (chrome)
    loc, nrm = surf_side(-1.08, .75)
    o = Vector((loc.x, sd * abs(loc.y), loc.z)); n_ = Vector((nrm.x, sd * abs(nrm.y), nrm.z))
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.045, depth=.02, location=o + n_ * .008)
    fc = bpy.context.active_object; fc.rotation_mode = 'QUATERNION'; fc.rotation_quaternion = n_.to_track_quat('Z', 'Y')
    fc.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()
    bv = fc.modifiers.new('bv', 'BEVEL'); bv.width = .006; bv.segments = 3

# ================= WHEEL-ARCH FLARES (black) =================
def flare(wx, sd):
    cz = AZ; rin, rout = AR - .005, AR + .07
    a0 = math.asin(max(-1, (.25 - cz) / rout))
    th = list(np.linspace(a0, math.pi - a0, 90))
    bm = bmesh.new(); rows = []
    for a in th:
        ca, sa = math.cos(a), math.sin(a)
        l, _ = surf_side(wx + (rout + .01) * ca, cz + (rout + .01) * sa)
        yb = abs(l.y) if l is not None else .69
        yb = min(yb, .697)
        prof = [(rout, yb - .002), (rout - .01, yb + .02), (rin + .025, yb + .045), (rin, yb + .05), (rin - .005, yb + .035), (rin - .005, yb - .06)]
        rows.append([bm.verts.new((wx + r * ca, sd * yy, cz + r * sa)) for (r, yy) in prof])
    for i in range(len(rows) - 1):
        for k in range(len(rows[0]) - 1):
            f = bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][k + 1], rows[i][k + 1])); f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('Flare'); bm.to_mesh(me); bm.free(); new_obj('Flare', me, M['black'])
for wx in WX:
    for sd in (1, -1): flare(wx, sd)

# ================= WHEELS (12" silver 8-spoke) =================
def lathe(profile, wx, yc, sd, m, name, seg=72):
    bm = bmesh.new(); rings = []
    for (r, h) in profile:
        rings.append([bm.verts.new((wx + r * math.cos(2 * math.pi * k / seg), yc + sd * h, WR + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)])
    for i in range(len(rings) - 1):
        for k in range(seg):
            j = (k + 1) % seg
            f = bm.faces.new((rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k])); f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
TIRE = [(.16, -.072), (.185, -.084), (.222, -.088), (.25, -.084), (.262, -.07), (.267, -.04), (.268, 0), (.267, .04),
        (.262, .07), (.25, .084), (.222, .088), (.185, .084), (.16, .072)]
def wheel(wx, sd):
    grp = [lathe(TIRE, wx, sd * YC, sd, M['tire'], 'Tire')]
    grp.append(lathe([(.153, -.065), (.155, .062), (.162, .074), (.158, .082), (.148, .079), (.143, .068)], wx, sd * YC, sd, M['rim'], 'RimLip'))
    grp.append(lathe([(.145, .02), (.0, .02)], wx, sd * YC, sd, M['well'], 'RimBack', seg=48))
    fy = sd * (YC + .05)
    for k in range(8):
        a = k * math.pi / 4 + .2
        r0, r1 = .045, .146
        bpy.ops.mesh.primitive_cube_add(size=1, location=(wx + math.cos(a) * (r0 + r1) / 2, fy, WR + math.sin(a) * (r0 + r1) / 2))
        s = bpy.context.active_object; s.scale = (r1 - r0, .05, .05); s.rotation_euler = (0, -a, 0)
        bv = s.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 3
        s.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(s)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.055, depth=.06, location=(wx, fy + sd * .01, WR), rotation=(math.pi / 2, 0, 0))
    h = bpy.context.active_object; h.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(h)
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.025, depth=.01, location=(wx, fy + sd * .042, WR), rotation=(math.pi / 2, 0, 0))
    h2 = bpy.context.active_object; h2.data.materials.append(M['chrome']); grp.append(h2)
    return grp
WHEELS = {}
for wx in WX:
    for sd in (1, -1): WHEELS[('F' if wx > 0 else 'R') + ('L' if sd > 0 else 'R')] = (wx, sd, wheel(wx, sd))

# ================= FRONT =================
def place_disc(loc, nrm, r, depth, m, verts=64, out=0.0, name='disc'):
    n = Vector(nrm).normalized(); p = Vector(loc) + n * (out + depth / 2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=p)
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.name = name; return o
def place_torus(loc, nrm, R, r, m, out=0.0):
    n = Vector(nrm).normalized()
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=72, minor_segments=12, location=Vector(loc) + n * out)
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o
def dome(loc, nrm, r, h, m, name='dome'):
    n = Vector(nrm).normalized()
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=Vector(loc))
    o = bpy.context.active_object; o.scale = (1, 1, h / r); o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.name = name; return o
FX = lambda y, z: surf_front(y, z)[0].x
# headlamps: forward-facing pods in the wings
for sd in (1, -1):
    yc, zc = sd * .545, .635
    x0 = FX(yc, zc)
    # body-colour pod (the wing front bulges around the lamp)
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.112, depth=.10, location=(x0 - .02, yc, zc), rotation=(0, math.pi / 2, 0))
    pod = bpy.context.active_object; pod.data.materials.append(M['paint']); pod.name = 'HeadPod'
    bv = pod.modifiers.new('bv', 'BEVEL'); bv.width = .03; bv.segments = 5; bpy.ops.object.shade_smooth()
    xf = x0 + .03
    place_torus((xf, yc, zc), (1, 0, 0), .094, .014, M['chrome'])
    place_disc((xf - .03, yc, zc), (1, 0, 0), .09, .02, M['refl'])
    dome((xf, yc, zc), (1, 0, 0), .088, .028, M['lens'], 'HeadLens')
    # amber indicators below the lamps
    yi, zi = sd * .585, .43
    loc, nrm = surf_front(yi, zi)
    place_disc(loc, (1, 0, 0), .034, .014, M['chrome'], out=-.004)
    dome(loc + Vector((.01, 0, 0)), (1, 0, 0), .03, .018, M['amber'], 'Indicator')
    # front-panel seam ("whiskers") between wing and front panel
    pts = []
    for k in range(25):
        z = .33 + (.79 - .33) * k / 24; y = sd * (.43 + .02 * (k / 24))
        l, nn = surf_front(y, z)
        if l is None: continue
        pts.append((l, Vector(nn), Vector((0, 1, 0))))
    strip_path(pts, [(0, -.006), (.008, -.004), (.008, .004), (0, .006)], M['paint'], 'SeamFront')
# grille: chrome surround + horizontal chrome slats over a black opening
GZT, GZB = .655, .40
def ghw(z):
    t = (GZT - z) / (GZT - GZB)
    hw = .33 + .045 * t
    if t > .6: hw += .05 * ((t - .6) / .4) ** 1.5   # bottom corners flare outward (the "moustache")
    return hw
def gzb(y):  # bottom edge: lifts toward the centre slightly
    return GZB + .02 * (1 - (abs(y) / .42) ** 2)
GXF = FX(0, .55) + .004
bm = bmesh.new(); rows = []
NZ, NY = 20, 30
for a in range(NZ + 1):
    z = GZB + (GZT - GZB) * a / NZ; hw = ghw(z)
    rows.append([bm.verts.new((GXF, -hw + 2 * hw * b / NY, z)) for b in range(NY + 1)])
for a in range(NZ):
    for b in range(NY): bm.faces.new((rows[a][b], rows[a][b + 1], rows[a + 1][b + 1], rows[a + 1][b]))
me = bpy.data.meshes.new('GrilleBack'); bm.to_mesh(me); bm.free(); new_obj('GrilleBack', me, M['well'])
for k in range(9):
    z = GZB + .03 + (GZT - GZB - .06) * k / 8; hw = ghw(z) - .012
    bpy.ops.mesh.primitive_cube_add(size=1, location=(GXF + .02, 0, z))
    s = bpy.context.active_object; s.scale = (.02, 2 * hw, .014); s.data.materials.append(M['chrome'])
    bv = s.modifiers.new('bv', 'BEVEL'); bv.width = .006; bv.segments = 3; bpy.ops.object.shade_smooth()
# surround: chrome tube following the grille outline
loop = []
for k in range(21): z = GZT - (GZT - GZB) * k / 20; loop.append((ghw(z), z))
loop = [(-y, z) for (y, z) in loop[::-1]][:-1] + [(y, z) for (y, z) in loop]  # placeholder (left side), rebuilt below
pts2d = [(y, GZT) for y in np.linspace(ghw(GZT), -ghw(GZT), 30)]
pts2d += [(-ghw(z), z) for z in np.linspace(GZT, GZB, 20)][1:]
pts2d += [(y, GZB) for y in np.linspace(-ghw(GZB), ghw(GZB), 30)][1:]
pts2d += [(ghw(z), z) for z in np.linspace(GZB, GZT, 20)][1:]
pts = []
for i, (y, z) in enumerate(pts2d):
    y2, z2 = pts2d[(i + 1) % len(pts2d)]; y0, z0 = pts2d[i - 1]
    d = Vector((0, y2 - y0, z2 - z0)).normalized()
    pts.append((Vector((GXF + .004, y, z)), Vector((1, 0, 0)), Vector((0, -d.z, d.y))))
pts.append(pts[0])
strip_path(pts, [(0, -.03), (.02, -.028), (.032, -.012), (.034, .004), (.026, .022), (0, .028)], M['chrome'], 'GrilleSurround')
# 4 spot lamps across the grille
for y in (-.27, -.09, .09, .27):
    zc = .49; xs = GXF + .07
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=20, radius=.075, location=(xs - .03, y, zc))
    sh = bpy.context.active_object; sh.scale = (.7, 1, 1); sh.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()
    place_torus((xs + .012, y, zc), (1, 0, 0), .07, .008, M['chrome'])
    dome((xs + .012, y, zc), (1, 0, 0), .068, .018, M['lens'], 'SpotLens')
    place_disc((xs - .002, y, zc), (1, 0, 0), .066, .01, M['refl'])
# winged bonnet badge
l, n = surf_front(0, .735)
place_disc(l, n, .026, .012, M['chrome'], name='Badge')
place_disc(l, n, .018, .016, M['tail_red'], name='BadgeC')
for sd in (1, -1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(l.x + .005, sd * .065, l.z + .003))
    wg = bpy.context.active_object; wg.scale = (.008, .08, .02); wg.rotation_euler = (sd * .08, 0, 0); wg.data.materials.append(M['chrome'])

# bumpers: chrome blades wrapping the corners
def bumper(front, z):
    sgn = 1 if front else -1
    raw = body_outline(z)
    # outline points are half (y>=0): front portion, sorted
    if front:
        pp = [(x, y) for (x, y) in raw if x > 1.27]
    else:
        pp = [(x, y) for (x, y) in raw if x < -1.33]
    pp.sort(key=lambda p: p[1])
    full = [(x, -y) for (x, y) in pp[::-1] if y > 1e-4] + pp
    full = [(x, y) for i, (x, y) in enumerate(full) if i == 0 or math.hypot(x - full[i - 1][0], y - full[i - 1][1]) > .01]
    pts = []
    for i, (x, y) in enumerate(full):
        x0, y0 = full[max(0, i - 1)]; x1, y1 = full[min(len(full) - 1, i + 1)]
        t = Vector((x1 - x0, y1 - y0, 0)).normalized()
        nrm = Vector((t.y, -t.x, 0)) * sgn
        if nrm.x * sgn < 0: nrm = -nrm
        pts.append((Vector((x, y, z)) + nrm * .012, nrm, Vector((0, 0, 1))))
    prof = [(0, -.04), (.022, -.036), (.04, -.022), (.048, -.004), (.048, .01), (.04, .026), (.02, .036), (0, .04)]
    strip_path(pts, prof, M['chrome'], 'Bumper')
bumper(True, .345)
bumper(False, .345)
# front plate under the bumper
bpy.ops.mesh.primitive_cube_add(size=1, location=(FX(0, .25) + .03, 0, .25))
p = bpy.context.active_object; p.scale = (.008, .52, .11); p.data.materials.append(M['plate'])
# bonnet stripes (white) from the grille top to the windscreen
def top_strip(y0, y1, x0, x1, m, name, nx=60, ny=6, off=.0025):
    bm = bmesh.new(); rows = []
    for i in range(nx + 1):
        x = x0 + (x1 - x0) * i / nx; r = []
        for j in range(ny + 1):
            y = y0 + (y1 - y0) * j / ny
            l, n = surf_top(x, y)
            if l is None: l, n = Vector((x, y, .8)), Vector((0, 0, 1))
            r.append(bm.verts.new(l + Vector(n) * off))
        rows.append(r)
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
for sd in (1, -1):
    top_strip(sd * .12, sd * .28, .70, 1.43, M['stripe'], 'BonnetStripe')
    # continue the stripe over the rounded bonnet nose and down the front panel to the grille
    bm = bmesh.new(); rows = []
    for i in range(31):
        z = GZT + .03 + (.80 - GZT - .03) * i / 30; r = []
        for j in range(7):
            y = sd * (.12 + .16 * j / 6)
            l, n = surf_front(y, z)
            r.append(bm.verts.new(l + Vector(n) * .0025))
        rows.append(r)
    for i in range(30):
        for j in range(6):
            f = bm.faces.new((rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])); f.smooth = True
    me = bpy.data.meshes.new('NoseStripe'); bm.to_mesh(me); bm.free(); new_obj('NoseStripe', me, M['stripe'])
    # bonnet shut line (gap between bonnet and wing)
    top_strip(sd * .455, sd * .462, .70, 1.38, M['seam'], 'BonnetGap', ny=1, off=.0015)
# wipers + windscreen washer
for y in (.05, -.38):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.70, y + .16, .915))
    wp = bpy.context.active_object; wp.scale = (.012, .40, .012); wp.rotation_euler = (0, -.65, -.18); wp.data.materials.append(M['black'])

# ================= REAR =================
RXX = lambda y, z: surf_rear(y, z)[0].x
for sd in (1, -1):
    yc = sd * .585; z0, z1 = .44, .74; zm = (z0 + z1) / 2
    l, n = surf_rear(yc, zm); n = Vector(n).normalized()
    yaw = math.atan2(n.y, -n.x)          # turn the lamp to follow the rounded corner
    t = Vector((0, 1, 0)); t.rotate(__import__('mathutils').Euler((0, 0, yaw)))
    def lamp_box(dout, dz0, dz1, wy, m, bev, depth):
        c = l + n * dout
        bpy.ops.mesh.primitive_cube_add(size=1, location=(c.x, c.y, (dz0 + dz1) / 2))
        o = bpy.context.active_object; o.scale = (depth, wy, dz1 - dz0)
        ln, _ = surf_rear(c.y, (dz0 + dz1) / 2); nn = Vector(surf_rear(c.y, (dz0 + dz1) / 2)[1]).normalized()
        o.location = ln + nn * dout; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = nn.to_track_quat('X', 'Z')
        o.data.materials.append(m); bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bev; bv.segments = 3
        bpy.ops.object.shade_smooth(); return o
    lamp_box(-.004, z0 - .01, z1 + .01, .115, M['chrome'], .01, .024)
    for (a, b_, m) in ((z0 + .195, z1, M['amber']), (z0 + .085, z0 + .195, M['tail_red']), (z0 + .005, z0 + .085, M['clear'])):
        lamp_box(.008, a + .004, b_ - .004, .092, m, .008, .02)
    lamp_box(.016, z0 + .02, z0 + .07, .06, M['tail_red'], .006, .01)
# boot lid shut line
pts = []
outline_bl = [(.47, .395), (.47, .84), (-.47, .84), (-.47, .395), (.47, .395)]
for i in range(len(outline_bl) - 1):
    (ya, za), (yb, zb) = outline_bl[i], outline_bl[i + 1]
    for k in range(20):
        t = k / 20; y = ya + (yb - ya) * t; z = za + (zb - za) * t
        l, n = surf_rear(y, z)
        d = Vector((0, yb - ya, zb - za)).normalized()
        pts.append((l, Vector(n), Vector((0, -d.z, d.y))))
pts.append(pts[0])
strip_path(pts, [(0, -.004), (.001, -.003), (.001, .003), (0, .004)], M['seam'], 'BootGap')
# boot plate + light, handle, badges
pz = .60
bpy.ops.mesh.primitive_cube_add(size=1, location=(RXX(0, pz) - .012, 0, pz))
p = bpy.context.active_object; p.scale = (.012, .36, .12); p.data.materials.append(M['plate'])
bv = p.modifiers.new('bv', 'BEVEL'); bv.width = .006; bv.segments = 2
bpy.ops.mesh.primitive_cube_add(size=1, location=(RXX(0, .705) - .014, 0, .705))
p = bpy.context.active_object; p.scale = (.03, .20, .045); p.data.materials.append(M['black'])
bv = p.modifiers.new('bv', 'BEVEL'); bv.width = .012; bv.segments = 3; bpy.ops.object.shade_smooth()
l, n = surf_rear(0, .77)
place_disc(l, n, .022, .012, M['chrome'], name='RBadge')
for sd in (1, -1):
    bpy.ops.mesh.primitive_cube_add(size=1, location=(l.x - .005, sd * .055, .77))
    wg = bpy.context.active_object; wg.scale = (.008, .07, .016); wg.data.materials.append(M['chrome'])
# rear fog lamp under the bumper, twin exhaust (right side)
bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.47, .30, .25))
f = bpy.context.active_object; f.scale = (.04, .10, .05); f.data.materials.append(M['tail_red'])
bv = f.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 3
for dy in (-.06, .02):
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.032, depth=.22, location=(-1.48, -.30 + dy, .2), rotation=(0, math.pi / 2, 0))
    ex = bpy.context.active_object; ex.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.025, depth=.225, location=(-1.48, -.30 + dy, .2), rotation=(0, math.pi / 2, 0))
    bpy.context.active_object.data.materials.append(M['well'])
# underside dark floor pan to hide see-through below sills
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .215))
fp = bpy.context.active_object; fp.scale = (2.4, 1.05, .04); fp.data.materials.append(M['well'])
# antenna
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.004, depth=.55, location=(.62, -.60, 1.12), rotation=(0, -.12, 0))
bpy.context.active_object.data.materials.append(M['black'])

# ================= STAGE =================
w = bpy.data.worlds.new('W'); sc.world = w
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.85, .86, .88, 1); bg.inputs['Strength'].default_value = .55
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
fl = bpy.context.active_object; fl.data.materials.append(mat('Floor', 0xd9d6cf, .55))
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 9, 0), rotation=(math.pi / 2, 0, 0))
wl = bpy.context.active_object; wl.data.materials.append(mat('Wall', 0xf2f2f0, .7)); wl.name = 'Wall'
def area(loc, rot, size, e):
    bpy.ops.object.light_add(type='AREA', location=loc, rotation=rot)
    l = bpy.context.active_object; l.data.size = size; l.data.energy = e; return l
area((0, 0, 6), (0, 0, 0), 6, 600)
area((5, -5, 3), (math.radians(60), 0, math.radians(45)), 4, 300)
area((-5, -5, 3), (math.radians(60), 0, math.radians(-45)), 4, 160)

sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.render.resolution_x = int(1280 * RES); sc.render.resolution_y = int(720 * RES)
sc.view_settings.view_transform = os.environ.get('VT','Standard'); sc.view_settings.exposure = float(os.environ.get('EXP','0'))
if False: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast' if 'AgX - Medium High Contrast' in [i.identifier for i in sc.view_settings.bl_rna.properties['look'].enum_items] else 'None'

cam_d = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cam_d); sc.collection.objects.link(cam); sc.camera = cam
def look(cam, frm, to):
    cam.location = frm; d = Vector(to) - Vector(frm); cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')

def render(name, frm, to, lens=50, ortho=None, hide_stage=False):
    if ortho:
        cam_d.type = 'ORTHO'; cam_d.ortho_scale = ortho
    else:
        cam_d.type = 'PERSP'; cam_d.lens = lens
    look(cam, frm, to)
    wl.hide_render = hide_stage
    sc.render.filepath = f'{OUT}/{name}.png'
    bpy.ops.render.render(write_still=True)

V = {
    'side': lambda: render('side', (0, -14, .68), (0, 0, .68), lens=120),
    'f34': lambda: render('f34', (5.0, -3.6, 1.35), (0.05, 0, .6), lens=55),
    'r34': lambda: render('r34', (-4.8, -3.7, 1.45), (0, 0, .6), lens=55),
    'front': lambda: render('front', (8, 0, .8), (0, 0, .68), lens=80),
    'rear': lambda: render('rear', (-8, 0, .8), (0, 0, .68), lens=80),
    'photo_side': lambda: (setattr(sc.render,'resolution_x',640), setattr(sc.render,'resolution_y',480), render('photo_side', (0, 14, .717), (0, 0, .717), ortho=4.096, hide_stage=True)),
    'eye': lambda: render('eye', (4.2, -2.2, 1.0), (1.75, -.45, .62), lens=70),
    'rside': lambda: render('rside', (-.9, -9, .75), (-.9, 0, .75), lens=110),
    'apil': lambda: render('apil', (2.2, -2.6, 1.35), (.45, -.55, 1.08), lens=60),
    'top': lambda: render('top', (0, 0, 12), (0, 0, 0), lens=50),
}
for v in VIEWS:
    if v in V: V[v]()

if os.environ.get('SAVE'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'])
if os.environ.get('GAMEGLB'):
    stage = {fl.name, wl.name}
    bpy.ops.object.select_all(action='DESELECT')
    for o in list(sc.objects):
        if o.type == 'CURVE':
            bpy.context.view_layer.objects.active = o; o.select_set(True)
            bpy.ops.object.convert(target='MESH'); o.select_set(False)
    for o in list(sc.objects):
        if o.type == 'MESH' and o.modifiers:
            bpy.context.view_layer.objects.active = o
            for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)
    wheel_objs = set()
    for key, (wx, sd, grp) in WHEELS.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in grp: o.select_set(True); wheel_objs.add(o.name)
        bpy.context.view_layer.objects.active = grp[0]
        bpy.ops.object.join()
        w = bpy.context.active_object; w.name = 'Wheel_' + key
        sc.cursor.location = (wx, sd * YC, WR)
        bpy.ops.object.origin_set(type='ORIGIN_CURSOR')
    bpy.ops.object.select_all(action='DESELECT')
    rest = [o for o in sc.objects if o.type == 'MESH' and o.name not in stage and not o.name.startswith('Wheel_')]
    for o in rest: o.select_set(True)
    bpy.context.view_layer.objects.active = body
    bpy.ops.object.join()
    body.name = 'CarBody'
    dr = float(os.environ.get('DECIM', '0'))
    if dr:
        for o in [body]:
            print('TRIS before', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
            d = o.modifiers.new('dec', 'DECIMATE'); d.ratio = dr if o is body else min(1, dr * 1.4)
            bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='dec')
            print('TRIS after', o.name, sum(len(p.vertices) - 2 for p in o.data.polygons))
    bpy.ops.object.select_all(action='DESELECT')
    for o in sc.objects: o.select_set(o.type == 'MESH' and o.name not in stage)
    bpy.ops.export_scene.gltf(filepath=os.environ['GAMEGLB'], use_selection=True, export_apply=True, export_format='GLB')
if os.environ.get('GLB'):
    fl.select_set(False)
    for o in sc.objects: o.select_set(o.type in ('MESH', 'CURVE') and o.name not in ('Plane', 'Wall') and o != fl)
    bpy.ops.export_scene.gltf(filepath=os.environ['GLB'], use_selection=True, export_apply=True, export_format='GLB')
print('DONE')
