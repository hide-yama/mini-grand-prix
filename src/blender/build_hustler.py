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


# ================= SUZUKI HUSTLER (2代目 MR52S/MR92S, 2020-) =================
# units m, +x forward, +y left, z up.  L 3.395  W 1.475  H 1.680  WB 2.46  tread 1.295  tyre 165/60R15 (r .29)
# side profile measured from suzuki.co.jp side image (img-hustler_hybrid_x-fr1-4): ~263 px/m
PAINT = int(os.environ.get('PAINT', '0xf08a1e'), 16); ROOFC = int(os.environ.get('ROOF', '0xf4f4f0'), 16)
M = dict(
    paint=mat('Paint_Body', PAINT, .3, 0, 1, .03),
    black=mat('Plastic_Black', 0x1c1d20, .62),
    gloss=mat('Gloss_Black', 0x0a0a0c, .1, 0, 1, .02),
    glass=mat('Glass', 0x141a1f, .08, 0, .3, .05),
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
WX = (1.22, -1.24); WR = .29; YC = .63
NF, NC, NS, NRC, NR = 10, 20, 50, 14, 8

XF = smooth_fn([(.20, 1.62), (.26, 1.68), (.32, 1.695), (.85, 1.70), (.94, 1.695), (.985, 1.68), (1.005, 1.635), (1.025, 1.53), (1.045, 1.38), (1.065, 1.22),
                (1.085, 1.07), (1.105, .995), (1.30, .87), (1.45, .77), (1.58, .675), (1.63, .62), (1.66, .54), (1.68, .30)], .006)
XR = smooth_fn([(.20, -1.66), (.26, -1.70), (.5, -1.71), (1.0, -1.69), (1.15, -1.665), (1.5, -1.645), (1.61, -1.625), (1.65, -1.58), (1.68, -1.42)], .006)
W = smooth_fn([(.20, .66), (.26, .72), (.40, .7375), (1.06, .733), (1.12, .72), (1.40, .69), (1.58, .67), (1.64, .645), (1.68, .56)], .008)
RXF = smooth_fn([(.2, .16), (1.0, .17), (1.1, .14), (1.6, .12)], .02)
RYF = smooth_fn([(.2, .2), (1.0, .22), (1.1, .2), (1.6, .16)], .02)
RXR = smooth_fn([(.2, .08), (1.6, .09)], .02)
RYR = smooth_fn([(.2, .13), (1.6, .14)], .02)
BOWF = lambda z: .025
BOWR = lambda z: .02
ZB, ZT = .20, 1.68
def body_outline(z):
    return outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z))
zs = zlevels(ZB, .90, .012) + zlevels(.904, 1.14, .004) + zlevels(1.15, 1.60, .01) + zlevels(1.604, ZT, .004)
body = build_stack('Body', zs, body_outline, crown_top=.01, crown_bot=.0, cap_rows=10, m=M['paint'])
for k in ('black', 'well', 'glass', 'gloss', 'roof'):
    body.data.materials.append(M[k])   # 1 black 2 well 3 glass 4 gloss 5 roof

# wheel arches (body cut; the black flared cladding goes round it)
AR = .365; AZ = WR
cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=AR, depth=.6, location=(wx, sd * .8, AZ), rotation=(math.pi / 2, 0, 0))
        cutters.append(bpy.context.active_object)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters: c.select_set(True)
bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'MANIFOLD'
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut)

ZBELT, ZWTOP, ZROOF = 1.10, 1.545, 1.625
WIN = [(.56, -.17), (-.38, -1.14), (-1.29, -1.53)]   # front door / rear door / quarter glass (x front, x rear)
def zone(p):
    c, n = p.center, p.normal
    x, y, z = c
    for wx in WX:
        if math.hypot(x - wx, z - AZ) < AR + .012 and abs(y) < .72: return 2
    if z < .23: return 1
    if z > ZROOF and n.z > .3: return 5                                          # roof (two-tone)
    if n.x > .35 and 1.115 < z < 1.60 and abs(y) < W(z) - .06: return 3          # windscreen
    if n.x < -.35 and 1.13 < z < 1.55 and abs(y) < W(z) - .10: return 3         # back door glass
    if n.x < -.35 and z > 1.08: return 5                                         # roof colour wraps the upper back door
    if abs(n.y) > .45 and x < -1.23 and z > ZBELT - .02: return 5               # rear quarter pillar in roof colour
    if z > ZROOF - .01: return 5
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

# ================= WHEELS (15" 5 Y-spoke, two-tone: black with machined faces) =================
TIRE = [(.19, -.075), (.215, -.083), (.255, -.085), (.278, -.08), (.287, -.066), (.29, -.035), (.29, .035), (.287, .066),
        (.278, .08), (.255, .085), (.215, .083), (.19, .075)]
def wheel(wx, sd):
    grp = [lathe(TIRE, wx, sd * YC, sd, M['tire'], 'Tire')]
    grp.append(lathe([(.188, -.07), (.19, .066), (.196, .074), (.192, .08), (.184, .077), (.18, .066)], wx, sd * YC, sd, M['rim'], 'RimLip'))
    grp.append(lathe([(.182, .03), (.0, .03)], wx, sd * YC, sd, M['rimd'], 'RimBack', seg=48))
    fy = sd * (YC + .062)
    # machined silver face with five dark pockets -> five Y-shaped spokes
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=.183, depth=.016, location=(wx, fy - sd * .004, WR), rotation=(math.pi / 2, 0, 0))
    f_ = bpy.context.active_object; f_.data.materials.append(M['rim']); bpy.ops.object.shade_smooth(); grp.append(f_)
    for k in range(5):
        base = k * 2 * math.pi / 5 + .3
        for (a, rc, ln, wd) in ((base + math.pi / 5, .125, .105, .085), (base, .148, .065, .018)):
            bpy.ops.mesh.primitive_cube_add(size=1, location=(wx + math.cos(a) * rc, fy + sd * .006, WR + math.sin(a) * rc))
            s = bpy.context.active_object; s.scale = (ln, .012, wd); s.rotation_euler = (0, -a, 0)
            bv = s.modifiers.new('bv', 'BEVEL'); bv.width = .012 if wd > .05 else .006; bv.segments = 2
            s.data.materials.append(M['rimd']); grp.append(s)
    bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=.06, depth=.04, location=(wx, fy + sd * .004, WR), rotation=(math.pi / 2, 0, 0))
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
            l = Vector((u, .74, v)) if face == 'side' else Vector((1.70 if face == 'front' else -1.71, u, v)); n = Vector((0, 1, 0)) if face == 'side' else Vector((1 if face == 'front' else -1, 0, 0))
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

PLATE = mat('Plate_Kei', 0xf0c419, .45)   # 軽自動車は黄色ナンバー
for sd in (1, -1):
    # side glass with black rubber surrounds
    for (x0, x1, z0, z1, r) in ((.555, -.17, 1.12, 1.54, .05), (-.38, -1.14, 1.12, 1.54, .04), (-1.29, -1.53, 1.135, 1.525, .045)):
        o = rrect(x0, x1, z0, z1, r)
        shell_patch(o, 'side', sd, .003, M['glass'], 'SideGlass')
        side_poly(o, .018, .004, M['gloss'], 'GlassRubber', sd)
    side_line((-.97, 1.12), (-.97, 1.54), .016, .004, M['gloss'], 'Divider', n=8, sd=sd)
    # black flared wheel-arch cladding + sills
    for wx in WX:
        arc = [(wx + .405 * math.cos(math.radians(a)), AZ + .405 * math.sin(math.radians(a))) for a in np.linspace(-14, 194, 60)]
        side_poly(arc, .085, .022, M['black'], 'Flare', sd, prof=[(0, -.045), (.022, -.04), (.026, 0), (.022, .04), (0, .045)])
    side_line((WX[0] - .42, .245), (WX[1] + .42, .245), .05, .014, M['black'], 'Sill', n=40, sd=sd)
    # body crease along the doors
    side_line((.80, .665), (-1.25, .665), .05, .006, M['paint'], 'Crease', n=50, sd=sd)
    # door shut lines
    for (p0, p1) in (((.84, .28), (.84, 1.12)), ((.84, 1.12), (.64, 1.595)), ((.64, 1.595), (-1.25, 1.595)), ((-.27, .28), (-.27, 1.595)),
                     ((-1.25, .28), (-1.25, 1.595)), ((.84, .28), (-1.25, .28))):
        side_line(p0, p1, .006, .001, M['seam'], 'Seam', n=30, sd=sd)
    side_poly(rrect(-1.32, -1.55, .84, 1.02, .03), .005, .001, M['seam'], 'FuelLid', sd)
    # chrome handles (with a dished recess)
    for hx in (-.06, -1.02):
        loc, nrm = surf_side(hx, .95)
        bpy.ops.mesh.primitive_cube_add(size=1, location=(hx, sd * (abs(loc.y) + .012), .95))
        h = bpy.context.active_object; h.scale = (.17, .02, .026); h.data.materials.append(M['chrome'])
        bv = h.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 3; bpy.ops.object.shade_smooth()
    # side turn repeater (small chrome bar on the front wing)
    side_line((1.02, .925), (.92, .925), .014, .008, M['chrome'], 'Repeater', n=4, sd=sd)
    # door mirror (black)
    loc, nrm = surf_side(.70, 1.15); yb = abs(loc.y)
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.72, sd * (yb + .03), 1.14))
    mb = bpy.context.active_object; mb.scale = (.1, .06, .05); mb.data.materials.append(M['black'])
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, radius=.09, location=(.68, sd * (yb + .12), 1.18))
    mh = bpy.context.active_object; mh.scale = (.45, 1.05, .85); mh.data.materials.append(M['black']); bpy.ops.object.shade_smooth()
    bpy.ops.mesh.primitive_cube_add(size=1, location=(.64, sd * (yb + .12), 1.18))
    mg = bpy.context.active_object; mg.scale = (.02, .2, .16); mg.data.materials.append(M['gloss'])

# wheel-arch liners
def liner(wx, sd):
    bm = bmesh.new(); rows = []
    for a in np.linspace(-.25, math.pi + .25, 60):
        rows.append([bm.verts.new((wx + (AR - .005) * math.cos(a), sd * yy, AZ + (AR - .005) * math.sin(a))) for yy in (.35, .74)])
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
# upper grille (black), chrome bar along its top
shell_patch(frect(.41, -.41, .62, .915, .03), 'front', 1, .006, M['gloss'], 'Grille')
for z in (.70, .78, .86):
    front_strip([(y, z) for y in np.linspace(-.38, .38, 24)], BAR(.012, .006), M['black'], 'GBlock')
front_strip([(y, .93) for y in np.linspace(-.43, .43, 30)], BAR(.011, .014), M['chrome'], 'GChrome')
# SUZUKI "S" (chrome), approximated with three slanted bars
l, n = surf_front(0, .78)
for (dz, rot) in ((.035, .5), (0, -.5), (-.035, .5)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) + Vector((.03, 0, dz)))
    e = bpy.context.active_object; e.scale = (.012, .075, .018); e.rotation_euler = (rot, 0, 0); e.data.materials.append(M['chrome'])
# HUSTLER lettering on the bonnet edge
for k in range(7):
    l, n = surf_front(-.21 + k * .07, .965)
    bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) + Vector(n) * .004)
    e = bpy.context.active_object; e.scale = (.006, .04, .022); e.data.materials.append(M['chrome'])
# round headlamps: chrome ring, dark lens, reflector, LED ring; amber side lamp
for sd in (1, -1):
    l, n = surf_front(sd * .55, .80)
    place_torus(l, (1, 0, 0), .128, .022, M['chrome'], .012)
    place_disc(l, (1, 0, 0), .125, .02, M['gloss'], 64, .0, 'Lamp')
    place_disc(l, (1, 0, 0), .095, .02, M['refl'], 48, .008, 'Refl')
    place_disc(l, (1, 0, 0), .045, .02, M['lens'], 40, .016, 'Proj')
    place_torus(l, (1, 0, 0), .085, .006, M['led'], .022)
    la, na = surf_front(sd * .69, .80)
    place_disc(la, na, .045, .015, M['amber'], 24, .0, 'SideAmber')
    # fog lamps in black surrounds
    l, n = surf_front(sd * .60, .40)
    place_disc(l, n, .052, .012, M['black'], 32, .004, 'FogBase')
    place_disc(l, n, .032, .012, M['lens'], 32, .012, 'Fog')
# lower bumper: black panel with the plate and an open grid
shell_patch(frect(.47, -.47, .27, .52, .035), 'front', 1, .007, M['black'], 'LowerGrille')
for z in (.33, .39, .45):
    front_strip([(y, z) for y in np.linspace(.04, .40, 12)], BAR(.006, .006), M['gloss'], 'LBar')
l, n = surf_front(-.15, .385)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) + Vector((.03, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(PLATE)
front_strip([(y, .215) for y in np.linspace(-.48, .48, 30)], BAR(.018, .014), M['silver'], 'Skid')

# ================= REAR =================
for sd in (1, -1):
    yi, yo = .585, .735
    o = frect(sd * yi, sd * yo, .76, 1.07, .025)
    shell_patch(o, 'rear', 1, .008, M['chrome'], 'TailFrame')
    lo = frect(sd * (yi + .02), sd * (yo - .02), .905, 1.05, .02)
    shell_patch(lo, 'rear', 1, .014, M['tail_red'], 'Tail')
    lo2 = frect(sd * (yi + .02), sd * (yo - .02), .78, .89, .02)
    shell_patch(lo2, 'rear', 1, .014, M['lens'], 'Reverse')
    # wrap of the lamp onto the side
    l, n = surf_rear(sd * .58, .44)
    bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.01, 0, 0)))
    r_ = bpy.context.active_object; r_.scale = (.01, .12, .025); r_.data.materials.append(M['tail_red'])
shell_patch(frect(.66, -.66, .24, .48, .04), 'rear', 1, .007, M['black'], 'RearBumper')
front_strip([(y, .62) for y in np.linspace(-.66, .66, 30)], BAR(.012, .008), M['black'], 'TailgateEdge', face='rear')
l, n = surf_rear(0, .36)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.03, 0, 0)))
pl = bpy.context.active_object; pl.scale = (.01, .33, .165); pl.data.materials.append(PLATE)
front_strip([(y, .25) for y in np.linspace(-.6, -.24, 10)], BAR(.02, .014), M['silver'], 'RSkid', face='rear')
front_strip([(y, .25) for y in np.linspace(.24, .6, 10)], BAR(.02, .014), M['silver'], 'RSkid', face='rear')
l, n = surf_rear(0, .79)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.012, 0, 0)))
hd = bpy.context.active_object; hd.scale = (.02, .17, .05); hd.data.materials.append(M['chrome'])
bv = hd.modifiers.new('bv', 'BEVEL'); bv.width = .01; bv.segments = 2
l, n = surf_rear(0, .97)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.01, 0, 0)))
e = bpy.context.active_object; e.scale = (.01, .06, .06); e.data.materials.append(M['chrome'])
l, n = surf_rear(0, 1.585)
bpy.ops.mesh.primitive_cube_add(size=1, location=Vector(l) - Vector((.01, 0, 0)))
hm = bpy.context.active_object; hm.scale = (.01, .16, .03); hm.data.materials.append(M['tail_red'])
# rod antenna on the roof
bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=.006, depth=.32, location=(-1.30, -.30, 1.82), rotation=(0, -.5, 0))
an = bpy.context.active_object; an.data.materials.append(M['black'])
bpy.ops.mesh.primitive_cylinder_add(vertices=16, radius=.02, depth=.03, location=(-1.38, -.30, 1.69))
an2 = bpy.context.active_object; an2.data.materials.append(M['black'])
# floor pan
bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, .2))
fp = bpy.context.active_object; fp.scale = (3.2, 1.3, .04); fp.data.materials.append(M['well'])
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
