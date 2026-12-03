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

M = dict(
    paint=mat('Paint_ChiliRed', 0xb81a16, .32, 0, 1, .02),
    roof=mat('Paint_White', 0xf0f0ec, .3, 0, 1, .02),
    black=mat('Plastic_Black', 0x1a1a1c, .62),
    gloss=mat('Gloss_Black', 0x0b0b0c, .12, 0, 1, .02),
    glass=mat('Glass', 0x232b31, .02, 0, 1, .0),
    chrome=mat('Chrome', 0xf2f2f2, .06, 1),
    rim=mat('Rim_Silver', 0xc9ccd0, .22, 1),
    tire=mat('Tire', 0x161616, .75),
    well=mat('WheelWell', 0x080808, .9),
    lens=mat('Lens', 0xffffff, .0, 0, 0, 0, 1.0),
    led=mat('LED', 0xffffff, .2, 0, 0, 0, 0, (0xf6faff, 4)),
    tail_red=mat('Tail_Red', 0x6e0710, .06, 0, 1, .02),
    tail_line=mat('Tail_Line', 0xc8141c, .08, 0, 1, .02),
    tail_smoke=mat('Tail_Smoke', 0x12070a, .05, 0, 1, .02),
    tail_dark=mat('Tail_Dark', 0x140406, .15, 0, 1, .02),
    amber=mat('Amber', 0xff8a1a, .2),
    plate=mat('Plate', 0xf4f4f0, .5),
    stripe=mat('Stripe_White', 0xf0f0ec, .3, 0, 1, .02),
)

def new_obj(name, me, m=None):
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    if m is not None: o.data.materials.append(m)
    return o

# ================= LOWER BODY =================
# measured from the side photo (m, front +x).  z = height above ground
XF = smooth_fn([(.18, 1.80), (.21, 1.875), (.26, 1.905), (.35, 1.94), (.45, 1.958), (.55, 1.968), (.62, 1.952),
                (.70, 1.92), (.75, 1.85), (.80, 1.74), (.85, 1.63), (.88, 1.55), (.905, 1.42), (.92, 1.25),
                (.935, .98), (.95, .55), (.965, .15), (.98, -.3), (.995, -.75), (1.01, -1.2), (1.025, -1.52), (1.04, -1.66)], .01)
XR = smooth_fn([(.18, -1.70), (.22, -1.76), (.28, -1.875), (.35, -1.93), (.45, -1.955), (.55, -1.955), (.62, -1.92),
                (.68, -1.875), (.80, -1.882), (.90, -1.865), (.96, -1.82), (1.0, -1.765), (1.04, -1.70)], .012)
W = smooth_fn([(.18, .74), (.22, .80), (.30, .842), (.42, .862), (.75, .862), (.85, .845), (.93, .815), (.97, .79), (1.04, .76)], .015)
# plan corner radii (x-radius, y-radius) front / rear
RXF = smooth_fn([(.2, .40), (.5, .44), (.75, .48), (.88, .42), (.95, .3), (1.04, .25)], .02)
RYF = smooth_fn([(.2, .40), (.5, .44), (.75, .48), (.88, .44), (.95, .32), (1.04, .25)], .02)
BOWF = smooth_fn([(.2, .06), (.6, .07), (.9, .08), (1.04, .02)], .02)
RXR = lambda z: .22
RYR = lambda z: .26
BOWR = lambda z: .035
ZB, ZT = .185, 1.04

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

def body_outline(z):
    return outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z))

zs = zlevels(ZB, .92, .01) + zlevels(.925, ZT, .005)
body = build_stack('Body', zs, body_outline, crown_top=.004, crown_bot=.0, cap_rows=10, m=M['paint'])
for k in ('black', 'well', 'stripe', 'gloss'):
    body.data.materials.append(M[k])

# ---- wheel arches: boolean cut ----
WX = (1.355, -1.37); WR = .302; WZ = .302
cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=.392, depth=.6, location=(wx, sd * (.52 + .3), WZ + .015),
                                            rotation=(math.pi / 2, 0, 0))
        c = bpy.context.active_object; cutters.append(c)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters[1:]: c.select_set(True)
cutters[0].select_set(True); bpy.context.view_layer.objects.active = cutters[0]
bpy.ops.object.join()
cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = os.environ.get('SOLVER','MANIFOLD')
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch')
bpy.data.objects.remove(cut)

print('BODYV',len(body.data.vertices),[ (round(min(v.co[i] for v in body.data.vertices),2),round(max(v.co[i] for v in body.data.vertices),2)) for i in range(3)])
if os.environ.get('STOP')=='1': sys.exit()
# ---- material zones on the body ----
def zone(fc, n):
    x, y, z = fc
    ay = abs(y)
    for wx in WX:
        d = math.hypot(x - wx, z - WZ - .015)
        if d < .40 and ay < .845: return 2  # wheel well
    if z < .262 and -1.45 < x < 1.45: return 1  # side sill
    if x > 1.5 and z < .30: return 1  # front lower
    if x < -1.6 and z < .335: return 1  # rear lower diffuser
    if .887 < z < .897 and ay > .6 and -1.75 < x < .99: return 3  # pinstripe
    return 0
for p in body.data.polygons:
    p.material_index = zone(p.center, p.normal)
body.select_set(False)

# ================= GREENHOUSE =================
GF = smooth_fn([(.88, 1.02), (.93, .985), (1.37, .47), (1.40, .38), (1.42, .2)], .012)
GR = smooth_fn([(.88, -1.79), (.98, -1.775), (1.04, -1.72), (1.36, -1.505), (1.40, -1.42), (1.42, -1.25)], .012)
GW = smooth_fn([(.88, .80), (.95, .79), (1.10, .745), (1.30, .675), (1.37, .64), (1.40, .58), (1.42, .45)], .012)
def gh_outline(z):
    return outline(GF(z), GR(z), GW(z), .34, .40, .26, .30, .07, .04)
gh = build_stack('Greenhouse', zlevels(.90, 1.405, .005), gh_outline, crown_top=.01, cap_rows=8, m=M['glass'])
gh.data.materials.append(M['gloss'])
# A-pillars / B pillars as gloss black zones on glass
for p in gh.data.polygons:
    if p.center.z > 1.385 or p.center.z < .975: p.material_index = 1
GBV = bmesh.new(); GBV.from_mesh(gh.data); GB = BVHTree.FromBMesh(GBV)
def gh_side(x, z):
    r = GB.ray_cast(Vector((x, 3, z)), Vector((0, -1, 0))); return r[0]
def pillar(x0, x1, zlo, zhi, w, name):
    # thin gloss-black strip conforming to the greenhouse side, from (x0,zlo) to (x1,zhi)
    for sd in (1, -1):
        bm = bmesh.new(); rows = []
        for k in range(13):
            t = k / 12; x = x0 + (x1 - x0) * t; z = zlo + (zhi - zlo) * t
            r = []
            for dx in (-w / 2, w / 2):
                loc = gh_side(x + dx, z)
                if loc is None: loc = Vector((x + dx, .7, z))
                r.append(bm.verts.new((x + dx, sd * (abs(loc.y) + .004), z)))
            rows.append(r)
        for k in range(12):
            f = bm.faces.new((rows[k][0], rows[k][1], rows[k + 1][1], rows[k + 1][0])); f.smooth = True
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); new_obj(name, me, M['gloss'])
pillar(-.30, -.27, .98, 1.375, .09, 'PillarB')
pillar(-1.23, -1.20, .99, 1.37, .07, 'PillarC')
# window frame line (lower edge) and upper frame are covered by roof/body
# ================= ROOF (white cap) =================
RF = smooth_fn([(1.37, .50), (1.43, .40), (1.445, .25)], .008)
RR = smooth_fn([(1.37, -1.505), (1.43, -1.485), (1.445, -1.37)], .008)
RW = smooth_fn([(1.37, .645), (1.43, .632), (1.445, .53)], .006)
def roof_outline(z):
    return outline(RF(z), RR(z), RW(z), .34, .38, .2, .22, .05, .02)
roof = build_stack('Roof', zlevels(1.37, 1.445, .004), roof_outline, crown_top=.012, crown_bot=.0, cap_rows=8, m=M['roof'])

# ---- BVH for surface queries ----
def bvh_of(o):
    bm = bmesh.new(); bm.from_mesh(o.data); t = BVHTree.FromBMesh(bm); bm.free(); return t
BB = bvh_of(body)
def hit(org, d):
    r = BB.ray_cast(Vector(org), Vector(d).normalized())
    return r  # (loc, normal, index, dist)
def surf_front(y, z):  # ray from front
    r = hit((4, y, z), (-1, 0, 0)); return r[0], r[1]
def surf_rear(y, z):
    r = hit((-4, y, z), (1, 0, 0)); return r[0], r[1]
def surf_side(x, z):
    r = hit((x, 3, z), (0, -1, 0)); return r[0], r[1]


# ---- black wheel-arch trims (follow the body surface) ----
def arch_trim(wx, sd):
    cz = WZ + .015; rin, rout = .392, .47
    amin = math.asin((.235 - cz) / rout)
    th = list(np.linspace(amin, math.pi - amin, 120))
    RAD = [(rout, .006), (rout - .03, .02), (rin + .012, .022), (rin, .01)]
    Y = np.zeros((len(th), len(RAD)))
    for ia, a in enumerate(th):
        last = None
        for kr, (r, off) in enumerate(RAD):
            rr = max(r, rin + .006)
            l, _ = surf_side(wx + rr * math.cos(a), cz + rr * math.sin(a))
            y = abs(l.y) if l is not None else (last if last is not None else .8)
            Y[ia, kr] = y; last = y
    k = 4
    for kr in range(len(RAD)):
        Y[:, kr] = np.convolve(np.pad(Y[:, kr], k, mode='edge'), np.ones(2 * k + 1) / (2 * k + 1), mode='valid')
    bm = bmesh.new(); rows = []
    for ia, a in enumerate(th):
        ca, sa = math.cos(a), math.sin(a); r_ = []
        for kr, (r, off) in enumerate(RAD):
            r_.append(bm.verts.new((wx + r * ca, sd * (Y[ia, kr] + off), cz + r * sa)))
        r_.append(bm.verts.new((wx + rin * ca, sd * (Y[ia, -1] - .09), cz + rin * sa)))
        rows.append(r_)
    for kk in range(len(rows) - 1):
        for m in range(len(rows[0]) - 1):
            f = bm.faces.new((rows[kk][m], rows[kk + 1][m], rows[kk + 1][m + 1], rows[kk][m + 1])); f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new('ArchTrim'); bm.to_mesh(me); bm.free()
    new_obj('ArchTrim', me, M['black'])
if os.environ.get('DBG'):
    cz=WZ+.015
    for a in np.linspace(-.2, 1.2, 15):
        xo, zo = 1.355 + .47*math.cos(a), cz + .47*math.sin(a)
        l,n = surf_side(xo, zo); print('ARC', round(a,2), round(xo,3), round(zo,3), l and tuple(round(c,3) for c in l), n and tuple(round(c,2) for c in n))
    sys.exit()
for wx in WX:
    for sd in (1, -1): arch_trim(wx, sd)

# ================= WHEELS =================
def lathe(profile, wx, yc, sd, m, name, seg=96, closed=False):
    bm = bmesh.new(); rings = []
    for (r, h) in profile:
        ring = []
        for k in range(seg):
            a = 2 * math.pi * k / seg
            ring.append(bm.verts.new((wx + r * math.cos(a), yc + sd * h, WR + r * math.sin(a))))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for k in range(seg):
            j = (k + 1) % seg
            f = bm.faces.new((rings[i][k], rings[i][j], rings[i + 1][j], rings[i + 1][k])); f.smooth = True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
TIRE = [(.192, -.075), (.215, -.092), (.25, -.099), (.282, -.095), (.298, -.083), (.304, -.06), (.306, -.02), (.306, .02),
        (.304, .06), (.298, .083), (.282, .095), (.25, .099), (.215, .092), (.192, .075)]
def wheel(wx, sd):
    grp = []
    yc = sd * .745
    grp.append(lathe(TIRE, wx, yc, sd, M['tire'], 'Tire'))
    # rim: barrel + outer lip, slightly dished face
    grp.append(lathe([(.188, -.07), (.19, .06), (.196, .078), (.192, .086), (.182, .084), (.176, .07), (.17, .062)], wx, yc, sd, M['rim'], 'RimLip'))
    grp.append(lathe([(.17, .05), (.0, .05)], wx, yc, sd, M['well'], 'RimBack', seg=64))
    face_y = sd * (.745 + .072)
    for k in range(5):
        a = k * 2 * math.pi / 5 + .3
        for off in (-.13, .13):
            aa = a + off
            r0, r1 = .05, .178
            cxs = wx + math.cos(aa) * (r0 + r1) / 2; czs = WR + math.sin(aa) * (r0 + r1) / 2
            bpy.ops.mesh.primitive_cube_add(size=1, location=(cxs, face_y, czs))
            s = bpy.context.active_object
            s.scale = (r1 - r0, .028, .03); s.rotation_euler = (0, -aa, 0)
            bv = s.modifiers.new('bv', 'BEVEL'); bv.width = .008; bv.segments = 3
            s.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(s)
    # hub
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.06, depth=.05, location=(wx, face_y, WR), rotation=(math.pi / 2, 0, 0))
    h = bpy.context.active_object; h.location.y = face_y + sd * .008; h.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(h)
    bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=.032, depth=.01, location=(wx, face_y + sd * .026, WR), rotation=(math.pi / 2, 0, 0))
    h2 = bpy.context.active_object; h2.data.materials.append(M['gloss']); grp.append(h2)
    return grp
for wx in WX:
    for sd in (1, -1): wheel(wx, sd)

# ================= DETAILS =================
def place_disc(loc, nrm, r, depth, m, verts=64, out=0.0, name='disc'):
    n = Vector(nrm).normalized()
    p = Vector(loc) + n * (out + depth / 2)
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=depth, location=p)
    o = bpy.context.active_object
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); o.name = name
    return o
def place_torus(loc, nrm, R, r, m, out=0.0):
    n = Vector(nrm).normalized()
    bpy.ops.mesh.primitive_torus_add(major_radius=R, minor_radius=r, major_segments=96, minor_segments=16, location=Vector(loc) + n * out)
    o = bpy.context.active_object; o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = n.to_track_quat('Z', 'Y')
    o.data.materials.append(m); bpy.ops.object.shade_smooth(); return o

# headlights: vertical ellipses lying ON the body surface (projected from the front onto the clamshell corner)
def conform_ellipse(yc, zc, a, b, r0, r1, off0, off1, m, name, nr=4, na=96, rot=None):
    rot = HROT if rot is None else rot
    # project along the local surface normal at the lamp centre (lamp sits on its own tangent plane)
    c0, n0 = surf_front(yc, zc); n0 = Vector(n0).normalized()
    up = Vector((0, 0, 1)); e1 = up.cross(n0).normalized(); e2 = n0.cross(e1).normalized()
    if e1.y * (1 if yc > 0 else -1) < 0: e1 = -e1
    def proj(u, v):
        org = c0 + e1 * u + e2 * v + n0 * .6
        r = BB.ray_cast(org, -n0)
        if r[0] is None: return c0 + e1 * u + e2 * v, n0
        return r[0], r[1]
    bm = bmesh.new(); rings = []
    for i in range(nr + 1):
        f = r0 + (r1 - r0) * i / nr
        off = off0 + (off1 - off0) * math.sin(math.pi * i / nr) if off1 != off0 else off0
        ring = []
        for k in range(na):
            t = 2 * math.pi * k / na
            u0, v0 = a * f * math.cos(t), b * f * math.sin(t)
            ca, sa = math.cos(rot), math.sin(rot)
            loc, nrm = proj(u0 * ca - v0 * sa, u0 * sa + v0 * ca)
            ring.append(bm.verts.new(loc + Vector(nrm) * off))
        rings.append(ring)
    if r0 == 0:
        c = rings[0][0]
        for k in range(na):
            pass
    for i in range(nr):
        for k in range(na):
            kk = (k + 1) % na
            f = bm.faces.new((rings[i][k], rings[i][kk], rings[i + 1][kk], rings[i + 1][k])); f.smooth = True
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
HA, HB = .14, .15
HROT = float(os.environ.get('HROT', '-0.75'))   # half width (y) / half height (z) seen from the front
for sd in (1, -1):
    yc, zc = sd * .575, .725
    conform_ellipse(yc, zc, HA, HB, 0.0, 1.0, .002, .002, M['well'], 'HeadHousing', nr=10)      # dark inside, flush
    conform_ellipse(yc, zc, HA, HB, .97, 1.10, .003, .012, M['chrome'], 'HeadChromeRing', nr=6)  # chrome rim, barely raised
    conform_ellipse(yc, zc, HA, HB, .74, .82, .006, .006, M['led'], 'HeadLEDRing', nr=2)         # LED daytime ring
    conform_ellipse(yc, zc, HA, HB, .30, .36, .005, .005, M['chrome'], 'HeadInnerRing', nr=2)
    conform_ellipse(yc, zc, HA, HB, 0.0, .30, .004, .004, M['lens'], 'HeadProjector', nr=4)
    conform_ellipse(yc, zc, HA, HB, 0.0, .97, .009, .011, M['lens'], 'HeadCover', nr=10)        # clear cover lens

# grille: hexagon chrome surround + black mesh + bars
# grille: hexagonal opening, conforming grid surface (black) + chrome frame band + chrome bar
HEX = [(.66, .40), (.635, .435), (.58, .458), (.47, .43), (.40, .37), (.37, .33)]  # (z, half-width) top->bottom
HZ = smooth_fn([(z, w) for z, w in HEX[::-1]], .012, .3, .7)
GZT, GZB = .585, .30
def hex_hw(z):
    # half width with chamfered top corners and slanted lower sides
    zt, zb = GZT, GZB
    t = (zt - z) / (zt - zb)               # 0 at top, 1 at bottom
    hw = .445 + .035 * t + .025 * math.sin(math.pi * t)   # wide, bottom a little longer, sides bulge out
    if t < .2: hw -= .075 * (1 - t / .2) ** 2    # rounded top corners
    if t > .82: hw -= .07 * ((t - .82) / .18) ** 2  # rounded bottom corners
    return hw
def conform_grid(hwfn, z0, z1, off, m, name, nz=24, ny=40, band=None):
    bm = bmesh.new(); rows = []
    for a in range(nz + 1):
        z = z0 + (z1 - z0) * a / nz; hw = hwfn(z); r = []
        for b2 in range(ny + 1):
            y = -hw + 2 * hw * b2 / ny
            loc, nrm = surf_front(y, z)
            r.append(bm.verts.new(loc + Vector(nrm) * off))
        rows.append(r)
    for a in range(nz):
        for b2 in range(ny):
            f = bm.faces.new((rows[a][b2], rows[a][b2 + 1], rows[a + 1][b2 + 1], rows[a + 1][b2])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
def conform_ring(hwfn, z0, z1, off, width, m, name, n=160):
    # band following the hexagon outline, offset from surface
    pts = []
    for k in range(n // 2 + 1):
        z = z1 - (z1 - z0) * k / (n // 2); pts.append((hwfn(z), z))
    outline_ = [(-.0, z1)] + pts + [(0, z0)] + [(-y, z) for (y, z) in pts[::-1]]
    # build by sampling a parametric loop: top edge, right side, bottom edge, left side
    loop = []
    for k in range(20): loop.append((-hwfn(z1) + 2 * hwfn(z1) * k / 20, z1))
    for k in range(40): z = z1 - (z1 - z0) * k / 40; loop.append((hwfn(z), z))
    for k in range(20): loop.append((hwfn(z0) - 2 * hwfn(z0) * k / 20, z0))
    for k in range(40): z = z0 + (z1 - z0) * k / 40; loop.append((-hwfn(z), z))
    bm = bmesh.new(); A = []; B = []; C = []
    cyz = (0, (z0 + z1) / 2)
    for (y, z) in loop:
        dy, dz = y - cyz[0], z - cyz[1]; L = math.hypot(dy * .6, dz) or 1
        yo, zo = y + width * dy * .6 / L * 1.2, z + width * dz / L
        l1, n1 = surf_front(y, z); l2, n2 = surf_front(yo, zo)
        A.append(bm.verts.new(l1 + Vector(n1) * (off - .012)))
        B.append(bm.verts.new(l1 + Vector(n1) * off))
        C.append(bm.verts.new(l2 + Vector(n2) * (off * .4)))
    N = len(loop)
    for k in range(N):
        j = (k + 1) % N
        for (P, Q) in ((A, B), (B, C)):
            f = bm.faces.new((P[k], P[j], Q[j], Q[k])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
conform_grid(hex_hw, GZB, GZT, .006, M['gloss'], 'GrilleBlack')
conform_ring(hex_hw, GZB, GZT, .018, .028, M['chrome'], 'GrilleChrome')
# honeycomb hint: fine conforming horizontal ribs
for zz in np.linspace(GZB + .035, GZT - .035, 8):
    conform_grid(lambda z, zz=zz: hex_hw(zz) - .015, zz - .004, zz + .004, .011, M['black'], 'GrilleRib', nz=1, ny=40)

# MINI badge on nose
loc, nrm = surf_front(0, .80)
place_disc(loc, (1, 0, .9), .042, .01, M['chrome'], out=.0)
place_disc(loc, (1, 0, .9), .03, .012, M['gloss'], out=.0)
# front plate
loc, _ = surf_front(0, .40)
bpy.ops.mesh.primitive_cube_add(size=1, location=(loc.x + .03, 0, .40))
p_ = bpy.context.active_object; p_.scale = (.01, .33, .165); p_.data.materials.append(M['plate'])
# lower intake / fog lights
for sd in (1, -1):
    loc, nrm = surf_front(sd * .64, .34)
    place_disc(loc, nrm, .055, .02, M['gloss'], out=-.005)
    place_disc(loc, nrm, .04, .02, M['lens'], out=.0)

# bonnet stripes (twin white) from the cowl down over the nose
def surf_top(x, y):
    r = BB.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1))); return r[0], r[1]
def hood_stripe(y0, y1, name):
    bm = bmesh.new(); rows = []
    xs = list(np.linspace(.99, 1.70, 40))
    for x in xs:
        r = []
        for k in range(7):
            y = y0 + (y1 - y0) * k / 6
            loc, nrm = surf_top(x, y)
            r.append(bm.verts.new(loc + Vector(nrm) * .003))
        rows.append(r)
    # continue down the front face (ray from the front)
    lz = rows[-1][3].co.z
    for z in np.linspace(lz - .01, .79, 8):
        r = []
        for k in range(7):
            y = y0 + (y1 - y0) * k / 6
            loc, nrm = surf_front(y, z)
            r.append(bm.verts.new(loc + Vector(nrm) * .003))
        rows.append(r)
    for a in range(len(rows) - 1):
        for b2 in range(6):
            f = bm.faces.new((rows[a][b2], rows[a][b2 + 1], rows[a + 1][b2 + 1], rows[a + 1][b2])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, M['stripe'])
# factory Piccadilly pinstripe: thin white line continuing the side line over the bonnet to the grille's top edge
def bonnet_pinstripe(sd):
    P = []
    top_path = [(.96, .745), (1.10, .69), (1.25, .62), (1.40, .535), (1.52, .46), (1.60, .405)]
    from mathutils import geometry
    xs = np.linspace(0, 1, 40)
    # smooth polyline in plan
    px = np.interp(xs, np.linspace(0, 1, len(top_path)), [p[0] for p in top_path])
    py = np.interp(xs, np.linspace(0, 1, len(top_path)), [p[1] for p in top_path])
    for x, y in zip(px, py):
        loc, nrm = surf_top(x, y); P.append(loc + Vector(nrm) * .0035)
    z_end = GZT + .012
    for z in np.linspace(P[-1].z - .01, z_end, 10):
        y = .405 - (.405 - .37) * (P[-1].z - z) / max(.01, P[-1].z - z_end)
        loc, nrm = surf_front(y, z); P.append(loc + Vector(nrm) * .0035)
    cu = bpy.data.curves.new('BonnetPinstripe', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = .0045; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); sp.points.add(len(P) - 1)
    for i, q in enumerate(P): sp.points[i].co = (q.x, sd * abs(q.y), q.z, 1)
    o = bpy.data.objects.new('BonnetPinstripe', cu); sc.collection.objects.link(o); o.data.materials.append(M['stripe'])
for sd in (1, -1):
    bonnet_pinstripe(sd)
# mirrors (white caps on black bases at the A-pillar foot)
for sd in (1, -1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=1, location=(.54, sd * .905, 1.03))
    mo = bpy.context.active_object; mo.scale = (.07, .095, .068); mo.rotation_euler = (0, 0, sd * .12)
    mo.data.materials.append(M['roof']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.055, depth=.02, location=(.505, sd * .91, 1.03), rotation=(0, math.pi / 2, sd * .12))
    gl = bpy.context.active_object; gl.scale = (1, 1.5, 1.1); gl.data.materials.append(M['gloss'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.57, sd * .81, .985))
    st = bpy.context.active_object; st.scale = (.13, .09, .05); st.data.materials.append(M['gloss'])
    bv = st.modifiers.new('bv', 'BEVEL'); bv.width = .015; bv.segments = 3; bpy.ops.object.shade_smooth()
# side scuttle (chrome + amber) behind front arch
for sd in (1, -1):
    loc, nrm = surf_side(.92, .78)
    loc = Vector((loc.x, sd * loc.y, loc.z)); nrm = Vector((nrm.x, sd * nrm.y, nrm.z))
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=loc)
    s = bpy.context.active_object; s.scale = (.07, .012, .026); s.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()

# door handles
for sd in (1, -1):
    for hx in (.07, -.86):
        loc, nrm = surf_side(hx, .87)
        loc = Vector((loc.x, sd * (abs(loc.y) + .008), loc.z))
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=1, location=loc)
        h = bpy.context.active_object; h.scale = (.085, .014, .016); h.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()

# door gaps as thin dark curves on the surface
def surface_line(pts_xz, side_sign, name, r=.0028):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 2
    sp = cu.splines.new('POLY'); P = []
    for (x, z) in pts_xz:
        loc, nrm = surf_side(x, z)
        if loc is None: continue
        P.append((loc.x, side_sign * (abs(loc.y) + .0005), loc.z))
    sp.points.add(len(P) - 1)
    for i, q in enumerate(P): sp.points[i].co = (*q, 1)
    o = bpy.data.objects.new(name, cu); sc.collection.objects.link(o); o.data.materials.append(M['well'])
for sd in (1, -1):
    surface_line([(.86, .27 + .0), (.86, .6), (.88, .8), (.90, .93)], sd, 'gapA')
    surface_line([(-.30, .27), (-.30, .93)], sd, 'gapB')
    surface_line([(.88, .905), (1.1, .895), (1.35, .88), (1.55, .86), (1.68, .84)], sd, 'hoodline')
    surface_line([(-1.02, .70), (-1.08, .80), (-1.13, .93)], sd, 'gapC')
    surface_line([(-.95, .27), (-.95, .45), (-1.0, .62), (-1.02, .70)], sd, 'gapC2')

# taillights: conforming to the rear corners, Union Jack pattern
def conform_rear(fn_pts, off, m, name):
    """fn_pts: list of rows of (y,z) -> quad grid projected on rear surface"""
    bm = bmesh.new(); rows = []
    for row in fn_pts:
        r = []
        for (y, z) in row:
            loc, nrm = surf_rear(y, z)
            r.append(bm.verts.new(loc + Vector(nrm) * off))
        rows.append(r)
    for a in range(len(rows) - 1):
        for b2 in range(len(rows[0]) - 1):
            f = bm.faces.new((rows[a][b2], rows[a][b2 + 1], rows[a + 1][b2 + 1], rows[a + 1][b2])); f.smooth = True
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
def rrect_rows(yc, zc, hw, hh, rad, ny=16, nz=24):
    rows = []
    for a in range(nz + 1):
        z = zc - hh + 2 * hh * a / nz
        dz = max(0, abs(z - zc) - (hh - rad))
        w = hw - rad + math.sqrt(max(0, rad * rad - dz * dz))
        rows.append([(yc - w + 2 * w * b / ny, z) for b in range(ny + 1)])
    return rows
def strip_rows(p0, p1, w, n=12):
    (y0, z0), (y1, z1) = p0, p1
    L = math.hypot(y1 - y0, z1 - z0); ny, nz = -(z1 - z0) / L * w / 2, (y1 - y0) / L * w / 2
    rows = []
    for k in range(n + 1):
        t = k / n; y = y0 + (y1 - y0) * t; z = z0 + (z1 - z0) * t
        rows.append([(y - ny, z - nz), (y + ny, z + nz)])
    return rows
for sd in (1, -1):
    yc, zc, hw, hh = sd * .655, .83, .1, .158
    conform_rear(rrect_rows(yc, zc, hw + .016, hh + .016, .07), .002, M['chrome'], 'TailRing')
    conform_rear(rrect_rows(yc, zc, hw + .006, hh + .006, .062), .005, M['gloss'], 'TailBezel')
    conform_rear(rrect_rows(yc, zc, hw, hh, .055), .008, M['tail_red'], 'TailLamp')
    # union jack light guides: white/amber glowing lines with dark borders
    for (a, b, w) in (((yc - hw, zc), (yc + hw, zc), .036), ((yc, zc - hh), (yc, zc + hh), .032),
                      ((yc - hw * .9, zc - hh * .9), (yc + hw * .9, zc + hh * .9), .03),
                      ((yc - hw * .9, zc + hh * .9), (yc + hw * .9, zc - hh * .9), .03)):
        conform_rear(strip_rows(a, b, w + .014, 16), .010, M['tail_smoke'], 'TailUJb')
    for (a, b, w) in (((yc - hw, zc), (yc + hw, zc), .03), ((yc, zc - hh), (yc, zc + hh), .028),
                      ((yc - hw * .9, zc - hh * .9), (yc + hw * .9, zc + hh * .9), .02),
                      ((yc - hw * .9, zc + hh * .9), (yc + hw * .9, zc - hh * .9), .02)):
        conform_rear(strip_rows(a, b, w, 16), .012, M['tail_line'], 'TailUJ')
    # outline light ring inside the lamp
    for k, (y0, z0, y1, z1) in enumerate(((yc - hw + .012, zc - hh + .03, yc - hw + .012, zc + hh - .03),
                                          (yc + hw - .012, zc - hh + .03, yc + hw - .012, zc + hh - .03))):
        conform_rear(strip_rows((y0, z0), (y1, z1), .01, 16), .012, M['tail_line'], 'TailEdge')
# plate (in a shallow recess) and gloss-black tailgate handle with MINI badge
pz = .80
bpy.ops.mesh.primitive_cube_add(size=1, location=(surf_rear(0, pz)[0].x - .006, 0, pz))
p2 = bpy.context.active_object; p2.scale = (.01, .33, .165); p2.data.materials.append(M['plate'])
def handle_rows(ny=40, nz=10):
    rows = []
    for a in range(nz + 1):
        t = a / nz; z = .885 + .08 * t
        rows.append([(-1 + 2 * b / ny, z, t) for b in range(ny + 1)])
    out = []
    for r in rows:
        rr = []
        for (u, z, t) in r:
            hw = .40 - .03 * t ** 2 - .05 * t ** 6   # tapered ends
            zz = z + .012 * (1 - u * u) * t        # gentle arch on the top edge
            rr.append((u * hw * (1 - .08 * t * abs(u) ** 4), zz))
        out.append(rr)
    return out
conform_rear(handle_rows(), .006, M['gloss'], 'TailgateHandle')
place_disc(surf_rear(0, .93)[0], (-1, 0, 0), .05, .02, M['chrome'])
place_disc(surf_rear(0, .93)[0], (-1, 0, 0), .033, .024, M['gloss'])
# lower bumper: centre rear fog lamp + exhaust tip (left side)
loc, _ = surf_rear(0, .28)
bpy.ops.mesh.primitive_cube_add(size=1, location=(loc.x - .004, 0, .28))
rf = bpy.context.active_object; rf.scale = (.012, .2, .035); rf.data.materials.append(M['tail_red'])
bv = rf.modifiers.new('bv', 'BEVEL'); bv.width = .012; bv.segments = 3
loc, _ = surf_rear(-.5, .25)
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.045, depth=.12, location=(loc.x + .02, -.5, .25), rotation=(0, math.pi / 2, 0))
ex = bpy.context.active_object; ex.data.materials.append(M['chrome']); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.036, depth=.125, location=(loc.x + .02, -.5, .25), rotation=(0, math.pi / 2, 0))
bpy.context.active_object.data.materials.append(M['well'])
# antenna
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.004, depth=.22, location=(-1.25, 0, 1.55), rotation=(0, -.25, 0))
bpy.context.active_object.data.materials.append(M['gloss'])
# roof spoiler lip (white) at rear of roof
bpy.ops.mesh.primitive_cube_add(size=1, location=(-1.47, 0, 1.405))
sp_ = bpy.context.active_object; sp_.scale = (.06, 1.2, .025); sp_.data.materials.append(M['roof'])
bv = sp_.modifiers.new('bv', 'BEVEL'); bv.width = .012; bv.segments = 4
bpy.ops.object.shade_smooth()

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
    'side': lambda: render('side', (0, -14, .72), (0, 0, .72), lens=105),
    'f34': lambda: render('f34', (6.2, -4.4, 1.45), (0.05, 0, .62), lens=55),
    'r34': lambda: render('r34', (-6.0, -4.6, 1.6), (0, 0, .62), lens=55),
    'front': lambda: render('front', (9, 0, .9), (0, 0, .7), lens=70),
    'rear': lambda: render('rear', (-9, 0, .9), (0, 0, .7), lens=70),
    'photo_side': lambda: (setattr(sc.render,'resolution_x',640), setattr(sc.render,'resolution_y',480), render('photo_side', (0, 14, .717), (0, 0, .717), ortho=4.096, hide_stage=True)),
    'eye': lambda: render('eye', (4.2, -2.2, 1.0), (1.75, -.45, .62), lens=70),
    'top': lambda: render('top', (0, 0, 12), (0, 0, 0), lens=50),
}
for v in VIEWS:
    if v in V: V[v]()

if os.environ.get('SAVE'):
    bpy.ops.wm.save_as_mainfile(filepath=os.environ['SAVE'])
if os.environ.get('GLB'):
    fl.select_set(False)
    for o in sc.objects: o.select_set(o.type in ('MESH', 'CURVE') and o.name not in ('Plane', 'Wall') and o != fl)
    bpy.ops.export_scene.gltf(filepath=os.environ['GLB'], use_selection=True, export_apply=True, export_format='GLB')
print('DONE')
