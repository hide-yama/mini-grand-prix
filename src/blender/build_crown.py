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


# ================= TOYOTA CROWN (220系, 2018-2022) =================
# units m, +x forward, +y left, z up.  L 4.910  W 1.800  H 1.455  WB 2.92  tyre 225/45R18 (r .33)
# profile from Car Watch Tokyo Motor Show photos (perspective corrected by the spec dimensions)
PAINT = int(os.environ.get('PAINT', '0xeef0f2'), 16); ROOFC = int(os.environ.get('ROOF', hex(PAINT)), 16)
M = dict(
    paint=mat('Paint_Body', PAINT, .3, 0, 1, .03),
    black=mat('Plastic_Black', 0x1c1d20, .62),
    gloss=mat('Gloss_Black', 0x0a0a0c, .1, 0, 1, .02),
    glass=mat('Glass', 0x10151a, .08, 0, .0, .05),
    chrome=mat('Chrome', 0xf2f2f2, .06, 1),
    dchrome=mat('DarkChrome', 0x8a8e94, .12, 1),
    silver=mat('Silver_Trim', 0xb8bbbf, .3, .7),
    rim=mat('Rim_Silver', 0xc9ccd0, .2, 1),
    rimd=mat('Rim_Dark', 0x1e2024, .3, .6),
    tire=mat('Tire', 0x141414, .78),
    well=mat('WheelWell', 0x060606, .9),
    lens=mat('Lens', 0xffffff, .0, 0, 0, 0, 1.0),
    led=mat('LED', 0xffffff, .1, 0, 0, 0, 0, (0xffffff, 2.5)),
    refl=mat('Reflector', 0xe0e2e6, .12, 1),
    amber=mat('Amber', 0xd9822b, .1, 0, 1, .02),
    tail_red=mat('Tail_Red', 0xa00d16, .08, 0, 1, .02),
    tail_dark=mat('Tail_Dark', 0x2a0306, .08, 0, 1, .02),
    plate=mat('Plate', 0xf4f4f0, .5),
    seam=mat('Seam', 0x050505, .7),
    roof=mat('Paint_Roof', ROOFC, .3, 0, 1, .03),
)
M['glass'].node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = .2
WX = (1.46, -1.46); WR = .33; YC = .775
NF, NC, NS, NRC, NR = 10, 20, 56, 14, 8

XF = smooth_fn([(.17, 2.20), (.25, 2.29), (.40, 2.33), (.55, 2.335), (.65, 2.32), (.71, 2.27), (.75, 2.17), (.79, 1.92), (.84, 1.58),
                (.89, 1.24), (.94, 1.00), (1.00, .80), (1.10, .57), (1.20, .37), (1.30, .16), (1.38, -.04), (1.43, -.25), (1.455, -.50)], .008)
XR = smooth_fn([(.17, -2.45), (.28, -2.54), (.45, -2.575), (.70, -2.57), (.85, -2.55), (.92, -2.50), (.96, -2.40), (.99, -2.15), (1.01, -1.92),
                (1.05, -1.80), (1.15, -1.62), (1.25, -1.45), (1.35, -1.25), (1.42, -1.05), (1.455, -.80)], .008)
W = smooth_fn([(.17, .82), (.28, .88), (.45, .90), (.80, .90), (.90, .89), (.96, .865), (1.02, .815), (1.20, .75), (1.35, .69), (1.455, .56)], .008)
RXF = smooth_fn([(.17, .40), (.6, .48), (.9, .48), (1.05, .30), (1.4, .25)], .03)
RYF = smooth_fn([(.17, .44), (.6, .52), (.9, .52), (1.05, .34), (1.4, .3)], .03)
RXR = smooth_fn([(.17, .28), (.9, .32), (1.4, .25)], .03)
RYR = smooth_fn([(.17, .32), (.9, .38), (1.4, .3)], .03)
BOWF = lambda z: .08
BOWR = lambda z: .06
ZB, ZT = .17, 1.455
def body_outline(z):
    return outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z))
zs = zlevels(ZB, .70, .012) + zlevels(.704, 1.06, .004) + zlevels(1.07, 1.38, .008) + zlevels(1.384, ZT, .003)
body = build_stack('Body', zs, body_outline, crown_top=.01, crown_bot=.0, cap_rows=10, m=M['paint'])
for k in ('black', 'well', 'glass', 'gloss', 'roof'):
    body.data.materials.append(M[k])   # 1 black 2 well 3 glass 4 gloss 5 roof

# wheel arches (body cut; the black flared cladding goes round it)
AR = .38; AZ = WR
cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=AR, depth=.7, location=(wx, sd * .85, AZ), rotation=(math.pi / 2, 0, 0))
        cutters.append(bpy.context.active_object)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters: c.select_set(True)
bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'MANIFOLD'
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut)

ZBELT, ZWTOP, ZROOF = .97, 1.41, 1.43
WIN = [(.56, -.17), (-.38, -1.14), (-1.29, -1.53)]   # front door / rear door / quarter glass (x front, x rear)
def zone(p):
    c, n = p.center, p.normal
    x, y, z = c
    for wx in WX:
        if math.hypot(x - wx, z - AZ) < AR + .012 and abs(y) < .86: return 2
    if z < .20: return 1
    if z > ZROOF and n.z > .5: return 5                                          # roof
    if n.x > .15 and n.z < .97 and .955 < z < 1.425 and x > -.35 and abs(y) < W(z) - .08 - .10 * max(0, (z - 1.34) / .1): return 3   # windscreen (thin A-pillars)
    if 1.04 < z < 1.425 and x > -2.0 and x < XR(z) + .16 and abs(y) < W(z) - .12 - .08 * max(0, (z - 1.35) / .08): return 3         # hatch glass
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

# ================= WHEELS (16" two-tone alloy, 185/55R16) =================
TIRE = [(0.2218, -0.1020), (0.2489, -0.1104), (0.2921, -0.1128), (0.3170, -0.1056), (0.3268, -0.0864), (0.3300, -0.0480), (0.3300, 0.0480), (0.3268, 0.0864),
        (0.3170, 0.1056), (0.2921, 0.1128), (0.2489, 0.1104), (0.2218, 0.1020)]
def wheel(wx, sd):
    grp = [lathe(TIRE, wx, sd * YC, sd, M['tire'], 'Tire')]
    grp.append(lathe([(.220, -.096), (.222, .089), (.228, .098), (.224, .106), (.215, .102), (.211, .089)], wx, sd * YC, sd, M['rim'], 'RimLip'))
    grp.append(lathe([(.182, .03), (.0, .03)], wx, sd * YC, sd, M['rimd'], 'RimBack', seg=48))
    fy = sd * (YC + .085)
    # machined silver face with five dark pockets -> five Y-shaped spokes
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.214, depth=.016, location=(wx, fy - sd * .004, WR), rotation=(math.pi / 2, 0, 0))
    f_ = bpy.context.active_object; f_.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(f_)
    for k in range(5):
        base = k * 2 * math.pi / 5 + .3
        for (a, rc, ln, wd) in ((base + math.pi / 5, .146, .119, .076), (base, .173, .076, .017)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(wx + math.cos(a) * rc, fy + sd * .006, WR + math.sin(a) * rc))
            s = bpy.context.active_object; s.scale = (ln, .012, wd); s.rotation_euler = (0, -a, 0)
            bv = s.modifiers.new('bv', 'BEVEL'); bv.width = .012 if wd > .05 else .006; bv.segments = 2
            s.data.materials.append(M['rimd']); grp.append(s)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.065, depth=.04, location=(wx, fy + sd * .004, WR), rotation=(math.pi / 2, 0, 0))
    h = bpy.context.active_object; h.data.materials.append(M['rimd']); bpy.ops.object.shade_smooth(); grp.append(h)
    bpy.ops.mesh.primitive_cylinder_add(vertices=32, radius=.026, depth=.01, location=(wx, fy + sd * .025, WR), rotation=(math.pi / 2, 0, 0))
    h2 = bpy.context.active_object; h2.data.materials.append(M['chrome']); grp.append(h2)
    return grp
WHEELS = {}
for wx in WX:
    for sd in (1, -1): WHEELS[('F' if wx > 0 else 'R') + ('L' if sd > 0 else 'R')] = (wx, sd, wheel(wx, sd))

# ================= SIDE DETAILS =================
def side_line(p0, p1, w, off, m, name, n=40, sd=1, prof=None):
    pts = []
    for k in range(n + 1):
        t = k / n; x = p0[0] + (p1[0] - p0[0]) * t; z = p0[1] + (p1[1] - p0[1]) * t
        loc, nrm = surf_side(x, z)
        if loc is None: continue
        nr = Vector((nrm.x, sd * abs(nrm.y), nrm.z)); p = Vector((loc.x, sd * abs(loc.y), loc.z))
        d = Vector((p1[0] - p0[0], 0, p1[1] - p0[1])).normalized()
        pts.append((p, nr, d.cross(nr).normalized()))
    prof = prof or [(off * .3, -w / 2), (off, -w / 2 * .6), (off, w / 2 * .6), (off * .3, w / 2)]
    if len(pts) < 2: return None
    return strip_path(pts, prof, m, name)
def side_poly(poly, w, off, m, name, sd, prof=None):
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
    return strip_path(out, prof or [(off * .3, -w / 2), (off, -w / 2 * .6), (off, w / 2 * .6), (off * .3, w / 2)], m, name)
def chaikin(poly, it=3, closed=True):
    for _ in range(it):
        q = []; L = len(poly)
        for i in range(L if closed else L - 1):
            a, b = poly[i], poly[(i + 1) % L]
            q += [(a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25), (a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75)]
        poly = q if closed else [poly[0]] + q + [poly[-1]]
    return poly + ([poly[0]] if closed else [])
def rrect(x0, x1, z0, z1, r, n=6):
    """rounded rectangle (x0>x1 front>rear) as a closed list"""
    pts = []
    for (cx, cz, a0) in ((x0 - r, z1 - r, 0), (x1 + r, z1 - r, 90), (x1 + r, z0 + r, 180), (x0 - r, z0 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n); pts.append((cx + r * math.cos(a), cz + r * math.sin(a)))
    return pts
def surf_dir(face):
    return {'side': surf_side, 'front': surf_front, 'rear': surf_rear}[face]
def shell_patch(outline2, face, sd, off, m, name, rings=8):
    """flat-ish patch that hugs the body: concentric copies of a convex 2D outline, projected onto the surface"""
    cx = sum(p[0] for p in outline2) / len(outline2); cz = sum(p[1] for p in outline2) / len(outline2)
    fn = surf_dir(face); bm = bmesh.new(); R = []
    def P(u, v):
        l, n = fn(u, v)
        if l is None:   # ray missed (tight corner): fall back to a flat point
            l = Vector((u, .88, v)) if face == 'side' else Vector((2.30 if face == 'front' else -2.55, u, v)); n = Vector((0, 1, 0)) if face == 'side' else Vector((1 if face == 'front' else -1, 0, 0))
        if face == 'side':
            l = Vector((l.x, sd * abs(l.y), l.z)); n = Vector((n.x, sd * abs(n.y), n.z))
        else:
            l = Vector(l); n = Vector(n)
        return bm.verts.new(l + n * off)
    for k in range(rings, 0, -1):
        f = k / rings; R.append([P(cx + (u - cx) * f, cz + (v - cz) * f) for (u, v) in outline2])
    c = P(cx, cz); n = len(outline2)
    for i in range(len(R) - 1):
        for j in range(n): bm.faces.new((R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]))
    for j in range(n): bm.faces.new((R[-1][j], R[-1][(j + 1) % n], c))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = new_obj(name, me, m)
    for p in o.data.polygons: p.use_smooth = True
    return o

PLATE = mat('Plate', 0xf4f4f0, .5)   # 白ナンバー
def dens(poly, n=10, closed=True):
    out = []
    L = len(poly)
    for i in range(L if closed else L - 1):
        a, b = poly[i], poly[(i + 1) % L]
        out += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    return out
def arch_trim(wx, sd):
    poly = [(wx + (AR + .03) * math.cos(t), AZ + (AR + .03) * math.sin(t)) for t in np.linspace(-.12, math.pi + .12, 40)]
    side_poly(poly, .07, .012, M['black'], 'ArchTrim', sd)
for sd in (1, -1):
    # side glass: front door, rear door and the small 6th-light window in the C pillar
    for poly in ([(.72, .975), (.30, 1.17), (-.05, 1.36), (-.30, 1.40), (-.30, .99)],
                 [(-.38, .995), (-.38, 1.41), (-.85, 1.385), (-1.15, 1.30), (-1.15, 1.005)],
                 [(-1.22, 1.01), (-1.22, 1.265), (-1.40, 1.18), (-1.62, 1.045)]):
        p = dens(poly)
        shell_patch(p, 'side', sd, .003, M['glass'], 'SideGlass')
        side_poly(p + [p[0]], .016, .004, M['gloss'], 'GlassRubber', sd)
    side_poly(dens([(.80, .962), (-1.20, .998), (-1.70, 1.03)], 12, False), .018, .006, M['chrome'], 'Belt', sd)
    side_poly(dens([(-.05, 1.38), (-.38, 1.425), (-.85, 1.405), (-1.20, 1.315), (-1.45, 1.18), (-1.70, 1.035)], 10, False), .014, .006, M['chrome'], 'Upper', sd)
    # door shut lines
    for (p0, p1) in (((1.00, .26), (1.00, .97)), ((-.34, .26), (-.34, 1.43)), ((-1.18, .72), (-1.18, 1.0)), ((1.00, .26), (-1.0, .26))):
        side_line(p0, p1, .006, .001, M['seam'], 'Seam', n=30, sd=sd)
    side_line((2.15, .76), (1.02, .975), .006, .001, M['seam'], 'Seam', n=20, sd=sd)
    side_line((-1.90, 1.0), (-2.50, .96), .006, .001, M['seam'], 'Seam', n=20, sd=sd)   # trunk lid
    # character lines
    side_line((2.1, .80), (-2.5, .88), .04, .006, M['paint'], 'Crease', n=70, sd=sd)
    side_line((1.0, .44), (-1.15, .48), .045, .006, M['paint'], 'Crease2', n=40, sd=sd)
    # chrome door handles
    for hx in (.30, -.90):
        loc, nrm = surf_side(hx, .90)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(hx, sd * (abs(loc.y) + .012), .90))
        h = bpy.context.active_object; h.scale = (.2, .02, .03); h.data.materials.append(M['chrome'])
        bv = h.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 3; bpy.ops.object.shade_smooth()
    # thin chrome sill moulding
    side_line((WX[0] - .40, .24), (WX[1] + .40, .24), .02, .008, M['chrome'], 'SillC', n=40, sd=sd)
    # door mirror
    loc, nrm = surf_side(.76, .97); yb = abs(loc.y)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.76, sd * (yb + .03), 1.0))
    mb = bpy.context.active_object; mb.scale = (.12, .06, .06); mb.data.materials.append(M['black'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.10, location=(.72, sd * (yb + .13), 1.05))
    mh = bpy.context.active_object; mh.scale = (.6, 1.05, .65); mh.data.materials.append(M['paint']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.665, sd * (yb + .13), 1.05))
    mg = bpy.context.active_object; mg.scale = (.02, .21, .12); mg.data.materials.append(M['gloss'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.75, sd * (yb + .15), 1.015))
    rp = bpy.context.active_object; rp.scale = (.05, .15, .01); rp.data.materials.append(M['amber'])

def liner(wx, sd):
    bm = bmesh.new(); rows = []
    for a in np.linspace(-.25, math.pi + .25, 60):
        rows.append([bm.verts.new((wx + (AR - .005) * math.cos(a), sd * yy, AZ + (AR - .005) * math.sin(a))) for yy in (.42, .88)])
    for i in range(len(rows) - 1): bm.faces.new((rows[i][0], rows[i + 1][0], rows[i + 1][1], rows[i][1]))
    me = bpy.data.meshes.new('Liner'); bm.to_mesh(me); bm.free(); new_obj('Liner', me, M['well'])
for wx in WX:
    for sd in (1, -1): liner(wx, sd)

# ================= FRONT =================
def front_strip(path, prof, m, name, face='front'):
    fn = surf_dir(face); pts = []
    for (y, z) in path:
        l, n = fn(y, z)
        if l is None: continue
        pts.append([l, Vector(n)])
    out = []
    for i in range(len(pts)):
        a = pts[max(0, i - 1)][0]; b = pts[min(len(pts) - 1, i + 1)][0]
        t = (b - a).normalized(); nr = pts[i][1]
        out.append((pts[i][0], nr, t.cross(nr).normalized()))
    if len(out) > 1: strip_path(out, prof, m, name)
def frect(y0, y1, z0, z1, r, n=5):
    return rrect(max(y0, y1), min(y0, y1), z0, z1, r, n)
BAR = lambda h, d: [(0, -h), (d, -h * .8), (d * 1.1, 0), (d, h * .8), (0, h)]
for sd in (1, -1):
    # slanted headlamps with the L-shaped LED clearance lamp
    lamp = dens([(sd * .45, .665), (sd * .56, .70), (sd * .75, .735), (sd * .865, .742), (sd * .885, .70), (sd * .80, .655), (sd * .58, .628), (sd * .47, .62)], 8)
    shell_patch(lamp, 'front', 1, .006, M['gloss'], 'Lamp')
    front_strip(dens([(sd * .50, .633), (sd * .80, .662), (sd * .865, .705)], 8, False), BAR(.006, .01), M['led'], 'DRL')
    for py in (.60, .69, .78):
        l, n = surf_front(sd * py, .695)
        place_disc(l, n, .022, .012, M['refl'], 32, .006, 'Proj')
    # side intakes with chrome slats
    shell_patch(dens([(sd * .56, .48), (sd * .80, .50), (sd * .84, .30), (sd * .60, .28)], 6), 'front', 1, .007, M['black'], 'SideIntake')
    for yy in (.64, .70, .76):
        front_strip([(sd * (yy + .02 * (1 - (z - .30) / .18)), z) for z in np.linspace(.47, .31, 8)], BAR(.005, .008), M['chrome'], 'Slat')
# the big Crown grille: wide lower opening with a chrome frame and fine horizontal bars
G = [(.30, .70), (-.30, .70), (-.46, .61), (-.42, .30), (-.26, .24), (.26, .24), (.42, .30), (.46, .61)]
shell_patch(dens(G, 10), 'front', 1, .007, M['gloss'], 'Grille')
front_strip(dens(G, 10) + [G[0]], BAR(.008, .012), M['chrome'], 'GrilleFrame')
for z in np.linspace(.29, .66, 10):
    hw = .42 + .04 * min(1, (z - .30) / .3) - .03
    front_strip([(y, z) for y in np.linspace(-hw, hw, 24)], BAR(.0035, .008), M['dchrome'], 'GBar')
# crown emblem
l, n = surf_front(0, .64)
place_disc(l, n, .055, .01, M['chrome'], 40, .03, 'CrownEmb')
l, n = surf_front(0, .40)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) + Vector((.04, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(PLATE)

# ================= REAR =================
for sd in (1, -1):
    shell_patch(dens([(sd * .48, .87), (sd * .84, .885), (sd * .875, .84), (sd * .84, .79), (sd * .60, .785), (sd * .48, .80)], 8), 'rear', 1, .008, M['tail_red'], 'Tail')
    shell_patch(dens([(sd * .62, .83), (sd * .82, .84), (sd * .82, .86), (sd * .62, .85)], 4), 'rear', 1, .012, M['tail_dark'], 'TailIn')
    shell_patch(frect(sd * .64, sd * .80, .36, .39, .01), 'rear', 1, .006, M['tail_red'], 'Refl')
    # twin exhaust finishers
    shell_patch(frect(sd * .42, sd * .66, .23, .29, .02), 'rear', 1, .01, M['chrome'], 'Exhaust')
# chrome garnish across the trunk between the lamps
front_strip([(y, .80) for y in np.linspace(-.48, .48, 40)], BAR(.012, .01), M['chrome'], 'TrunkGarnish', face='rear')
l, n = surf_rear(0, .66)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.02, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(PLATE)
l, n = surf_rear(0, .87)
place_disc(l, n, .045, .01, M['chrome'], 40, .01, 'CrownEmbR')
shell_patch(frect(.75, -.75, .20, .30, .05), 'rear', 1, .005, M['black'], 'RearBumper')
l, n = surf_rear(0, 1.06)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) + Vector((.01, 0, 0)))
hm = bpy.context.active_object; hm.scale = (.03, .30, .015); hm.data.materials.append(M['tail_red'])
# shark-fin antenna
bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=.08, location=(-1.05, 0, 1.45))
fin = bpy.context.active_object; fin.scale = (1.3, .35, .45); fin.data.materials.append(M['gloss']); bpy.ops.object.shade_smooth()
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .19))
fp = bpy.context.active_object; fp.scale = (4.3, 1.45, .04); fp.data.materials.append(M['well'])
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
    'hside': lambda: (setattr(sc.render,'resolution_x',1384), setattr(sc.render,'resolution_y',819), render('hside', (0, 20, .78), (0, 0, .78), ortho=5.26, hide_stage=True)),
    'fside': lambda: (setattr(sc.render,'resolution_x',690), setattr(sc.render,'resolution_y',460), render('fside', (.25, -6.2, .62), (.25, 0, .75), lens=30, hide_stage=True)),
    'nside': lambda: (setattr(sc.render,'resolution_x',690), setattr(sc.render,'resolution_y',388), render('nside', (0, 20, .915), (0, 0, .915), ortho=4.326, hide_stage=True)),
    'hf34': lambda: render('hf34', (4.6, 3.6, 1.25), (0.1, 0, .75), lens=40),
    'hfront': lambda: render('hfront', (9, 0, .9), (0, 0, .82), lens=85),
    'hrear': lambda: render('hrear', (-9, 0, .9), (0, 0, .82), lens=85),
    'hr34': lambda: render('hr34', (-4.6, 3.6, 1.35), (0, 0, .75), lens=40),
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
