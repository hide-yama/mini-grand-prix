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


# ================= TOYOTA VELLFIRE (40系, 2023-) =================
# units m, +x forward, +y left, z up.  L 4.995  W 1.85  H 1.945  WB 3.0  tread 1.60  tyre 225/55R19 (r .3665)
# side profile measured from toyota.jp side photo (cover.jpg): 185 px/m horizontal, 173 px/m vertical
PAINT = int(os.environ.get('PAINT', '0xefeee9'), 16)
M = dict(
    paint=mat('Paint_Body', PAINT, .28, 0, 1, .02),
    black=mat('Plastic_Black', 0x141416, .6),
    gloss=mat('Gloss_Black', 0x0a0a0c, .1, 0, 1, .02),
    glass=mat('Glass', 0x141a1f, .08, 0, .3, .05),
    chrome=mat('Chrome', 0xf2f2f2, .06, 1),
    dchrome=mat('DarkChrome', 0x8a8e94, .12, 1),
    rim=mat('Rim_Silver', 0xb9bdc2, .22, 1),
    rimd=mat('Rim_Dark', 0x2a2c30, .35, .6),
    tire=mat('Tire', 0x141414, .78),
    well=mat('WheelWell', 0x060606, .9),
    lens=mat('Lens', 0xffffff, .0, 0, 0, 0, 1.0),
    led=mat('LED', 0xffffff, .1, 0, 0, 0, 0, (0xffffff, 2.5)),
    refl=mat('Reflector', 0xe0e2e6, .12, 1),
    tail_red=mat('Tail_Red', 0x9a0a12, .08, 0, 1, .02),
    tail_dark=mat('Tail_Dark', 0x2a0306, .08, 0, 1, .02),
    plate=mat('Plate', 0xf4f4f0, .5),
    seam=mat('Seam', 0x050505, .7),
)
WX = (1.5, -1.5); WR = .3665; YC = .80
NF, NC, NS, NRC, NR = 10, 22, 60, 16, 8

XF = smooth_fn([(.18, 2.36), (.24, 2.44), (.32, 2.485), (.5, 2.50), (.85, 2.495), (.98, 2.48), (1.02, 2.45), (1.06, 2.39), (1.09, 2.27),
                (1.13, 2.10), (1.18, 1.92), (1.23, 1.76), (1.27, 1.63), (1.30, 1.53), (1.40, 1.35), (1.5, 1.18), (1.6, 1.01), (1.7, .84), (1.78, .70),
                (1.84, .59), (1.89, .44), (1.92, .30), (1.94, .10), (1.95, -.2)], .006)
XR = smooth_fn([(.18, -2.28), (.24, -2.40), (.32, -2.46), (.5, -2.48), (.8, -2.475), (1.0, -2.46), (1.2, -2.43), (1.36, -2.40),
                (1.6, -2.34), (1.8, -2.29), (1.88, -2.26), (1.92, -2.20), (1.94, -2.10), (1.95, -1.9)], .006)
W = smooth_fn([(.18, .84), (.24, .895), (.34, .92), (.7, .925), (1.0, .92), (1.16, .912), (1.28, .90), (1.30, .888), (1.45, .86),
               (1.7, .82), (1.84, .795), (1.9, .775), (1.93, .74), (1.95, .64)], .008)
RXF = smooth_fn([(.18, .38), (.8, .42), (1.0, .40), (1.16, .32), (1.3, .26), (1.6, .2), (1.9, .18)], .02)
RYF = smooth_fn([(.18, .46), (.8, .50), (1.0, .46), (1.16, .40), (1.3, .3), (1.6, .22), (1.9, .2)], .02)
RXR = smooth_fn([(.18, .18), (1.0, .2), (1.4, .18), (1.9, .16)], .02)
RYR = smooth_fn([(.18, .26), (1.0, .28), (1.4, .24), (1.9, .2)], .02)
BOWF = smooth_fn([(.18, .05), (1.1, .06), (1.3, .04), (1.9, .03)], .02)
BOWR = lambda z: .05
ZB, ZT = .18, 1.95
def body_outline(z):
    return outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z))
zs = zlevels(ZB, .94, .012) + zlevels(.944, 1.40, .004) + zlevels(1.41, 1.86, .01) + zlevels(1.864, ZT, .004)
body = build_stack('Body', zs, body_outline, crown_top=.012, crown_bot=.0, cap_rows=10, m=M['paint'])
for k in ('black', 'well', 'glass', 'gloss'):
    body.data.materials.append(M[k])   # 1 black 2 well 3 glass 4 gloss

# wheel arches
AR = .43; AZ = .40
cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=AR, depth=.8, location=(wx, sd * 1.0, AZ), rotation=(math.pi / 2, 0, 0))
        cutters.append(bpy.context.active_object)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters: c.select_set(True)
bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'MANIFOLD'
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut)

# ---- greenhouse zones (glass band between belt line and roof) ----
ZBELT_F, ZBELT_R, ZTOP = 1.30, 1.30, 1.84
def belt(x):   # belt line: almost level, very slightly rising toward the rear quarter
    return ZBELT_F + (x < -1.36) * .0
def in_band(x, z): return belt(x) < z < ZTOP
def zone(p):
    c, n = p.center, p.normal
    x, y, z = c
    for wx in WX:
        if math.hypot(x - wx, z - AZ) < AR + .012 and abs(y) < .9: return 2
    if z < .215: return 1
    if n.x > .35 and 1.30 < z < 1.845 and abs(y) < W(z) - .07: return 3         # windscreen
    if n.x < -.35 and 1.40 < z < 1.89 and abs(y) < W(z) - .08: return 3         # tailgate glass
    if in_band(x, z) and n.x > -.35:
        if abs(n.y) > .5 and XR(z) + .14 < x < XF(z) - .10 and not (-.02 < x < .09) and not (-1.36 < x < -1.17): return 3   # side glass
        return 4                                                                # pillars, all gloss black
    return 0
for p in body.data.polygons: p.material_index = zone(p)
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

# ================= SIDE DETAILS =================
def side_line(p0, p1, w, off, m, name, n=40, sd=1, prof=None):
    pts = []
    for k in range(n + 1):
        t = k / n; x = p0[0] + (p1[0] - p0[0]) * t; z = p0[1] + (p1[1] - p0[1]) * t
        loc, nrm = surf_side(x, z)
        if loc is None: continue
        nr = Vector((nrm.x, sd * abs(nrm.y), nrm.z))
        p = Vector((loc.x, sd * abs(loc.y), loc.z))
        d = Vector((p1[0] - p0[0], 0, p1[1] - p0[1])).normalized()
        side = d.cross(nr).normalized()
        pts.append((p, nr, side))
    prof = prof or [(off * .3, -w / 2), (off, -w / 2 * .6), (off, w / 2 * .6), (off * .3, w / 2)]
    if len(pts) < 2: return None
    return strip_path(pts, prof, m, name)
def side_poly(poly, w, off, m, name, sd):
    pts = []
    for (x, z) in poly:
        loc, nrm = surf_side(x, z)
        if loc is None: continue
        pts.append((Vector((loc.x, sd * abs(loc.y), loc.z)), Vector((nrm.x, sd * abs(nrm.y), nrm.z))))
    out = []
    for i in range(len(pts)):
        a = pts[max(0, i - 1)][0]; b = pts[min(len(pts) - 1, i + 1)][0]
        t = (b - a).normalized(); nr = pts[i][1]
        out.append((pts[i][0], nr, t.cross(nr).normalized()))
    return strip_path(out, [(off * .3, -w / 2), (off, -w / 2 * .6), (off, w / 2 * .6), (off * .3, w / 2)], m, name)
def chaikin(poly, it=3, closed=True):
    for _ in range(it):
        q = []; L = len(poly)
        for i in range(L if closed else L - 1):
            a, b = poly[i], poly[(i + 1) % L]
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        poly = q if closed else [poly[0]] + q + [poly[-1]]
    return poly + ([poly[0]] if closed else [])
def seg(a, b, n=12): return [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]

for sd in (1, -1):
    # chrome belt moulding along the bottom of the side glass, and a thin chrome line along the top
    side_line((XF(1.36) - .12, ZBELT_F - .006), (XR(1.36) + .14, ZBELT_R - .006), .018, .012, M['chrome'], 'BeltChrome', n=80, sd=sd)
    side_line((XF(1.80) - .05, ZTOP + .006), (XR(1.80) + .10, ZTOP + .006), .008, .006, M['chrome'], 'TopChrome', n=80, sd=sd)
    # chrome strip along the bottom of the doors (between the arches)
    side_line((WX[0] - AR - .03, .265), (WX[1] + AR + .03, .265), .022, .012, M['chrome'], 'SillChrome', n=60, sd=sd)
    # shut lines: front door, sliding door, rear edge of the sliding door (curved), tailgate edge
    side_line((1.02, .235), (1.06, 1.27), .006, .001, M['seam'], 'DoorF', sd=sd)
    side_line((.03, .235), (.03, ZBELT_F - .01), .006, .001, M['seam'], 'DoorB', sd=sd)
    rear = [(-1.30, .30), (-1.33, .55), (-1.35, .8), (-1.355, 1.0), (-1.33, 1.18), (-1.30, 1.29)]
    side_poly(chaikin(rear, 2, False), .006, .001, M['seam'], 'DoorS', sd)
    side_line((1.02, .235), (-1.30, .235), .006, .001, M['seam'], 'DoorBot', n=60, sd=sd)
    # sliding-door rail groove under the rear quarter glass
    side_line((-1.32, 1.27), (-2.30, 1.27), .012, .002, M['seam'], 'Rail', n=40, sd=sd)
    # the "Z" character line: from the sliding door down to the tail lamp
    side_line((-1.40, 1.22), (-2.34, 1.08), .02, .006, M['paint'], 'ZLine', n=40, sd=sd)
    # handles (chrome) side by side at the B-pillar
    for (hx, hz) in ((.20, 1.15), (-.16, 1.15)):
        loc, nrm = surf_side(hx, hz)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(loc.x, sd * (abs(loc.y) + .014), hz))
        h = bpy.context.active_object; h.scale = (.19, .025, .028); h.data.materials.append(M['chrome'])
        bv = h.modifiers.new('bv', 'BEVEL'); bv.width = .012; bv.segments = 3; bpy.ops.object.shade_smooth()
    # the big 'swoosh' on the doors: a soft raised crease from behind the front wheel sweeping down and back
    sw_ = chaikin([(1.0, .98), (.55, .86), (.15, .66), (-.35, .44), (-.95, .33)], 3, False)
    side_poly(sw_, .09, .006, M['paint'], 'Swoosh', sd)
    # fuel lid outline
    lid = chaikin([(-1.58, 1.05), (-1.80, 1.05), (-1.80, 1.22), (-1.58, 1.22)], 3)
    side_poly(lid, .005, .001, M['seam'], 'FuelLid', sd)
    # door mirror: body-colour housing on a black base, on the door just behind the windscreen
    loc, nrm = surf_side(1.28, 1.28); yb = abs(loc.y)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(1.28, sd * (yb + .03), 1.30))
    mb = bpy.context.active_object; mb.scale = (.14, .07, .06); mb.data.materials.append(M['black'])
    bv = mb.modifiers.new('bv', 'BEVEL'); bv.width = .02; bv.segments = 3
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.1, location=(1.24, sd * (yb + .15), 1.36))
    mh = bpy.context.active_object; mh.scale = (.6, 1.25, .8); mh.data.materials.append(M['paint']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(1.19, sd * (yb + .15), 1.36))
    mg = bpy.context.active_object; mg.scale = (.02, .22, .13); mg.data.materials.append(M['gloss'])
    bv = mg.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 2

# wheel-arch liners (dark) so we never see into the body
def liner(wx, sd):
    bm = bmesh.new(); rows = []
    th = np.linspace(-.25, math.pi + .25, 60)
    for a in th:
        ca, sa = math.cos(a), math.sin(a)
        rows.append([bm.verts.new((wx + (AR - .005) * ca, sd * yy, AZ + (AR - .005) * sa)) for yy in (.45, .93)])
    for i in range(len(rows) - 1):
        bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
    me = bpy.data.meshes.new('Liner'); bm.to_mesh(me); bm.free(); new_obj('Liner', me, M['well'])
for wx in WX:
    for sd in (1, -1): liner(wx, sd)

# ================= WHEELS (19" 10 double-spoke) =================
TIRE = [(.25, -.10), (.28, -.112), (.33, -.114), (.355, -.108), (.364, -.09), (.3665, -.05), (.3665, .05), (.364, .09),
        (.355, .108), (.33, .114), (.28, .112), (.25, .10)]
def wheel(wx, sd):
    grp = [lathe(TIRE, wx, sd * YC, sd, M['tire'], 'Tire')]
    grp.append(lathe([(.236, -.09), (.238, .085), (.244, .096), (.240, .104), (.232, .100), (.228, .09)], wx, sd * YC, sd, M['rim'], 'RimLip'))
    grp.append(lathe([(.23, .02), (.0, .02)], wx, sd * YC, sd, M['rimd'], 'RimBack', seg=48))
    fy = sd * (YC + .075)
    for k in range(10):
        for off in (-.07, .07):
            a = k * 2 * math.pi / 10 + off + .1
            r0, r1 = .06, .232
            bpy.ops.mesh.primitive_cube_add(size=1, location=(wx + math.cos(a) * (r0 + r1) / 2, fy, WR + math.sin(a) * (r0 + r1) / 2))
            s = bpy.context.active_object; s.scale = (r1 - r0, .03, .022); s.rotation_euler = (0, -a, 0)
            s.data.materials.append(M['rim']); grp.append(s)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.075, depth=.05, location=(wx, fy + sd * .005, WR), rotation=(math.pi / 2, 0, 0))
    h = bpy.context.active_object; h.data.materials.append(M['rimd']); bpy.ops.object.shade_smooth(); grp.append(h)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.03, depth=.01, location=(wx, fy + sd * .031, WR), rotation=(math.pi / 2, 0, 0))
    h2 = bpy.context.active_object; h2.data.materials.append(M['chrome']); grp.append(h2)
    return grp
WHEELS = {}
for wx in WX:
    for sd in (1, -1): WHEELS[('F' if wx > 0 else 'R') + ('L' if sd > 0 else 'R')] = (wx, sd, wheel(wx, sd))

# ================= FRONT =================
def front_strip(path, prof, m, name):
    """path: list of (y,z) on the front face"""
    pts = []
    for (y, z) in path:
        l, n = surf_front(y, z)
        if l is None: continue
        pts.append([l, Vector(n)])
    out = []
    for i in range(len(pts)):
        a = pts[max(0, i - 1)][0]; b = pts[min(len(pts) - 1, i + 1)][0]
        t = (b - a).normalized(); nr = pts[i][1]
        out.append((pts[i][0], nr, t.cross(nr).normalized()))
    if len(out) > 1: strip_path(out, prof, m, name)
def front_patch(y0, y1, zf0, zf1, off, m, name, ny=30, nz=20):
    """patch following the front surface; zf0/zf1(y) give bottom/top"""
    bm = bmesh.new(); rows = []
    for a in range(nz + 1):
        row = []
        for b_ in range(ny + 1):
            y = y0 + (y1 - y0) * b_ / ny; z = zf0(y) + (zf1(y) - zf0(y)) * a / nz
            l, n = surf_front(y, z)
            row.append(bm.verts.new(Vector(l) + Vector(n) * off if l is not None else Vector((2.45, y, z))))
        rows.append(row)
    for a in range(nz):
        for b_ in range(ny): f = bm.faces.new((rows[a][b_], rows[a][b_ + 1], rows[a + 1][b_ + 1], rows[a + 1][b_])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
# big grille (gloss black base): trapezoid, wider at the bottom, filling most of the front
GT, GB = .945, .36
gw = lambda z: .56 + .08 * (GT - z) / (GT - GB)
bm = bmesh.new(); rows = []
for a in range(31):
    z = GB + (GT - GB) * a / 30; hw = gw(z)
    row = []
    for b_ in range(41):
        y = -hw + 2 * hw * b_ / 40; l, n = surf_front(y, z)
        row.append(bm.verts.new(Vector(l) + Vector(n) * .006))
    rows.append(row)
for a in range(30):
    for b_ in range(40): bm.faces.new((rows[a][b_], rows[a][b_ + 1], rows[a + 1][b_ + 1], rows[a + 1][b_]))
me = bpy.data.meshes.new('Grille'); bm.to_mesh(me); bm.free(); new_obj('Grille', me, M['gloss'])
# 7 thick chrome bars: straight in the middle, then kinked slightly upward toward the ends (the 40-series "wings")
BAR = [(0, -.019), (.02, -.015), (.028, 0), (.02, .015), (0, .019)]
for k in range(7):
    z = GT - .05 - k * .082; hw = gw(z) - .03
    path = [(-hw + (hw - .36) * t, z + .028 * (1 - t)) for t in np.linspace(0, 1, 8)] + [(-.36 + .72 * i / 16, z) for i in range(1, 16)] + \
           [(.36 + (hw - .36) * t, z + .028 * t) for t in np.linspace(0, 1, 8)]
    if k == 0: path = [p for p in path if abs(p[0]) > .11]   # leave room for the emblem on the top bar
    if k == 0:
        for side in (-1, 1): front_strip([p for p in path if p[0] * side > 0], BAR, M['chrome'], 'GBar')
    else: front_strip(path, BAR, M['chrome'], 'GBar')
# grille surround (dark chrome)
loop = [(-gw(z), z) for z in np.linspace(GB, GT, 20)] + [(y, GT) for y in np.linspace(-gw(GT), gw(GT), 20)] + [(gw(z), z) for z in np.linspace(GT, GB, 20)]
front_strip(loop, [(0, -.012), (.02, -.01), (.022, 0), (.02, .01), (0, .012)], M['dchrome'], 'GSurround')
# Toyota emblem (chrome ring + inner ellipses)
loc, nrm = surf_front(0, .893)
bpy.ops.mesh.primitive_torus_add(major_radius=.085, minor_radius=.012, major_segments=64, minor_segments=10, location=Vector(loc) + Vector((.04, 0, 0)))
em = bpy.context.active_object; em.scale = (1, 1, .72); em.rotation_euler = (0, math.pi / 2, 0); em.data.materials.append(M['chrome'])
bpy.ops.mesh.primitive_torus_add(major_radius=.045, minor_radius=.008, major_segments=48, minor_segments=8, location=Vector(loc) + Vector((.045, 0, .015)))
em2 = bpy.context.active_object; em2.scale = (1, 1, .55); em2.rotation_euler = (0, math.pi / 2, 0); em2.data.materials.append(M['chrome'])
bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.01, depth=.09, location=Vector(loc) + Vector((.045, 0, -.01)))
em3 = bpy.context.active_object; em3.data.materials.append(M['chrome'])
# number plate
loc, nrm = surf_front(0, .50)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(loc) + Vector((.04, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(M['plate'])
bv = pl.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 2
# headlamps: slim strips from the grille corners outward, wrapping round onto the wings
for sd in (1, -1):
    top = lambda y: 1.015 + .03 * (abs(y) - .56) / .34
    bot = lambda y: .958 + .03 * (abs(y) - .56) / .34
    if sd > 0: front_patch(.56, .90, bot, top, .008, M['gloss'], 'HeadLamp', 24, 6)
    else: front_patch(-.90, -.56, bot, top, .008, M['gloss'], 'HeadLamp', 24, 6)
    for (yy, r) in ((.64, .024), (.71, .024), (.78, .022)):
        l, n = surf_front(sd * yy, .986 + .03 * (yy - .56) / .34)
        place_disc(l, n, r, .01, M['refl'], 32, .006, 'Proj')
    front_strip([(sd * (.56 + .34 * t), .946 + .03 * t) for t in np.linspace(0, 1, 16)], [(0, -.007), (.014, -.004), (.014, .004), (0, .007)], M['led'], 'DRL')
    side_line((XF(1.0) - .03, .99), (XF(1.0) - .34, 1.02), .055, .008, M['gloss'], 'HeadWrap', n=12, sd=sd)
    side_line((XF(1.0) - .03, .95), (XF(1.0) - .30, .975), .012, .012, M['led'], 'DRLWrap', n=12, sd=sd)
    # corner intakes: black vertical slots with chrome "fang" along the inner edge
    if sd > 0: front_patch(.70, .86, lambda y: .44, lambda y: .84, .004, M['gloss'], 'Intake', 10, 12)
    else: front_patch(-.86, -.70, lambda y: .44, lambda y: .84, .004, M['gloss'], 'Intake', 10, 12)
    for yy in np.linspace(.73, .83, 4):
        front_strip([(sd * yy, z) for z in np.linspace(.49, .81, 6)], [(0, -.006), (.012, -.004), (.012, .004), (0, .006)], M['black'], 'Slat')
    front_strip([(sd * (.665 + .02 * t), .93 - .60 * t) for t in np.linspace(0, 1, 20)], [(0, -.012), (.022, -.008), (.022, .008), (0, .012)], M['chrome'], 'Fang')
    
    l, n = surf_front(sd * .78, .40); place_disc(l, n, .025, .012, M['lens'], 24, .004, 'Fog')
# bottom chrome lip across the bumper
front_strip([(y, .30) for y in np.linspace(-.86, .86, 40)], [(0, -.018), (.025, -.014), (.03, 0), (.025, .014), (0, .018)], M['chrome'], 'Lip')

# ================= REAR =================
def rear_strip(path, prof, m, name):
    pts = []
    for (y, z) in path:
        l, n = surf_rear(y, z)
        if l is None: continue
        pts.append([l, Vector(n)])
    out = []
    for i in range(len(pts)):
        a = pts[max(0, i - 1)][0]; b = pts[min(len(pts) - 1, i + 1)][0]
        t = (b - a).normalized(); nr = pts[i][1]
        out.append((pts[i][0], nr, t.cross(nr).normalized()))
    if len(out) > 1: strip_path(out, prof, m, name)
def rear_patch(y0, y1, z0, z1, off, m, name, ny=30, nz=8):
    bm = bmesh.new(); rows = []
    for a in range(nz + 1):
        row = []
        for b_ in range(ny + 1):
            y = y0 + (y1 - y0) * b_ / ny; z = z0 + (z1 - z0) * a / nz
            l, n = surf_rear(y, z); row.append(bm.verts.new(Vector(l) + Vector(n) * off))
        rows.append(row)
    for a in range(nz):
        for b_ in range(ny): f = bm.faces.new((rows[a][b_], rows[a][b_ + 1], rows[a + 1][b_ + 1], rows[a + 1][b_])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
# full-width tail lamp bar: dark red middle, bright red ends that wrap to the sides
rear_patch(-.45, .45, 1.29, 1.33, .006, M['tail_dark'], 'TailMid', 30, 3)
for sd in (1, -1):
    if sd > 0: rear_patch(.45, .86, 1.25, 1.36, .008, M['tail_red'], 'Tail', 16, 6)
    else: rear_patch(-.86, -.45, 1.25, 1.36, .008, M['tail_red'], 'Tail', 16, 6)
    # wrap-around part of the lamp on the side
    side_line((XR(1.30) + .02, 1.30), (XR(1.30) + .28, 1.27), .07, .006, M['tail_red'], 'TailSide', n=12, sd=sd)
    # vertical red reflectors in the bumper corners
    rear_strip([(sd * .83, z) for z in np.linspace(.36, .58, 6)], [(0, -.02), (.012, -.018), (.012, .018), (0, .02)], M['tail_red'], 'Refl')
rear_strip([(y, 1.235) for y in np.linspace(-.36, .36, 20)], [(0, -.015), (.012, -.01), (.012, .01), (0, .015)], M['chrome'], 'RearChrome')
loc, nrm = surf_rear(0, 1.06)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(loc) + Vector((-.012, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(M['plate'])
rear_strip([(y, .30) for y in np.linspace(-.80, .80, 30)], [(0, -.016), (.02, -.012), (.022, 0), (.02, .012), (0, .016)], M['chrome'], 'RearLip')
loc, nrm = surf_rear(0, 1.38)
bpy.ops.mesh.primitive_torus_add(major_radius=.06, minor_radius=.009, major_segments=48, minor_segments=8, location=Vector(loc) + Vector((-.015, 0, 0)))
re = bpy.context.active_object; re.scale = (1, 1, .72); re.rotation_euler = (0, math.pi / 2, 0); re.data.materials.append(M['chrome'])
# roof spoiler at the top of the tailgate
bpy.ops.mesh.primitive_cube_add(size=1, location=(XR(1.92) - .05, 0, 1.915))
sp = bpy.context.active_object; sp.scale = (.22, 1.42, .04); sp.data.materials.append(M['paint'])
bv = sp.modifiers.new('bv', 'BEVEL'); bv.width = .018; bv.segments = 3; bpy.ops.object.shade_smooth()
# shark-fin antenna
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.08, location=(-1.75, 0, 1.95))
an = bpy.context.active_object; an.scale = (1.2, .3, .45); an.data.materials.append(M['paint']); bpy.ops.object.shade_smooth()
# floor pan
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .2))
fp = bpy.context.active_object; fp.scale = (4.6, 1.7, .04); fp.data.materials.append(M['well'])
# ================= STAGE =================
w = bpy.data.worlds.new('W'); sc.world = w
bg = w.node_tree.nodes['Background']; bg.inputs['Color'].default_value = (.85, .86, .88, 1); bg.inputs['Strength'].default_value = .55
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, 0))
fl = bpy.context.active_object; fl.data.materials.append(mat('Floor', 0xd9d6cf, .55))
bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 9, 0), rotation=(math.pi / 2, 0, 0))
wl = bpy.context.active_object; wl.location.y = 12; wl.data.materials.append(mat('Wall', 0xf2f2f0, .7)); wl.name = 'Wall'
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
    'side': lambda: render('side', (0, -18, .9), (0, 0, .9), lens=120),
    'f34': lambda: render('f34', (7.2, -5.6, 1.9), (0.2, 0, .85), lens=50),
    'r34': lambda: render('r34', (-7.0, -5.4, 2.0), (0, 0, .85), lens=50),
    'front': lambda: render('front', (12, 0, 1.0), (0, 0, .9), lens=85),
    'rear': lambda: render('rear', (-12, 0, 1.0), (0, 0, .9), lens=85),
    'photo_side': lambda: (setattr(sc.render,'resolution_x',1407), setattr(sc.render,'resolution_y',840), render('photo_side', (0, 20, 1.0), (0, 0, 1.0), ortho=7.6, hide_stage=True)),
    'photo_f34': lambda: render('photo_f34', (6.3, 4.4, 1.2), (0.3, 0, .9), lens=36),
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
