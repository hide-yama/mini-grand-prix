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
    m = bpy.data.materials.new(name); m.use_nodes = True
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


# ================= TOYOTA ALPHARD (40系, 3BA-AGH40W-PFXLK = Z ガソリン 2WD) =================
# units m, +x forward, +y left, z up.  L 4.995  W 1.85  H 1.935  WB 3.0  tread 1.60  tyre 225/60R18 (r .3636)
# measured from toyota.jp: design/exterior_02,04,06,11 and the configurator pictures of this exact grade in 089
from mathutils.geometry import delaunay_2d_cdt
PAINT = int(os.environ.get('PAINT', '0xefeee9'), 16)
M = dict(
    paint=mat('Paint_Body', PAINT, .28, 0, 1, .02),
    black=mat('Plastic_Black', 0x141416, .6),
    gloss=mat('Gloss_Black', 0x0a0a0c, .1, 0, 1, .02),
    glass=mat('Glass', 0x141a1f, .08, 0, .3, .05),
    chrome=mat('Chrome', 0xe9eaec, .10, .62),
    dchrome=mat('DarkChrome', 0x8d9196, .18, .6),
    grille=mat('Grille_Dark', 0x3a3b3f, .3, .7),
    rim=mat('Rim_Silver', 0xc6c5c1, .22, .55),
    rimd=mat('Rim_Dark', 0x1c1d20, .45, .5),
    disc=mat('Brake_Disc', 0x85888c, .4, .5),
    tire=mat('Tire', 0x141414, .78),
    well=mat('WheelWell', 0x060606, .9),
    led=mat('LED', 0xffffff, .1, 0, 0, 0, 0, (0xffffff, 1.6)),
    refl=mat('Reflector', 0xe0e2e6, .12, 1),
    white=mat('Lamp_White', 0xd9dce0, .15, 0, 1, .02),
    tail_red=mat('Tail_Red', 0xa80c14, .08, 0, 1, .02),
    tail_line=mat('Tail_Line', 0xe0161c, .15, 0, 1, .02, 0, (0xe0161c, .5)),
    tail_dark=mat('Tail_Dark', 0x4a060a, .08, 0, 1, .02),
    plate=mat('Plate', 0xf4f4f0, .5),
    seam=mat('Seam', 0x050505, .7),
)
WX = (1.5, -1.5); WR = .3636; YC = .80
NF, NC, NS, NRC, NR = 14, 26, 90, 18, 14
XF = smooth_fn([(.17, 2.30), (.22, 2.39), (.28, 2.43), (.45, 2.44), (.8, 2.43), (.95, 2.415), (1.03, 2.385), (1.06, 2.33), (1.085, 2.21),
                (1.12, 2.09), (1.155, 2.00), (1.185, 1.94), (1.21, 1.895), (1.26, 1.82), (1.40, 1.60), (1.538, 1.355), (1.662, 1.105), (1.765, .83),
                (1.825, .56), (1.865, .28), (1.895, .0), (1.91, -.22), (1.92, -.5)], .006)
XR = smooth_fn([(.17, -2.42), (.22, -2.51), (.30, -2.545), (.55, -2.555), (.66, -2.54), (.72, -2.515), (1.0, -2.50), (1.2, -2.475), (1.34, -2.45),
                (1.40, -2.41), (1.6, -2.34), (1.8, -2.265), (1.86, -2.22), (1.90, -2.12), (1.92, -1.95)], .008)
W = smooth_fn([(.17, .85), (.22, .90), (.34, .925), (.7, .922), (1.0, .920), (1.12, .914), (1.22, .900), (1.32, .876), (1.40, .858), (1.6, .818),
               (1.76, .780), (1.83, .752), (1.88, .705), (1.905, .655), (1.92, .58)], .010)
RXF = smooth_fn([(.17, .42), (.8, .46), (1.0, .50), (1.1, .44), (1.22, .28), (1.4, .17), (1.6, .16), (1.9, .22)], .02)
RYF = smooth_fn([(.17, .36), (.8, .40), (1.0, .42), (1.1, .42), (1.22, .28), (1.4, .20), (1.6, .19), (1.9, .2)], .02)
RXR = smooth_fn([(.17, .26), (1.0, .28), (1.4, .30), (1.9, .28)], .02)
RYR = smooth_fn([(.17, .24), (1.0, .26), (1.4, .24), (1.9, .22)], .02)
BOWF = smooth_fn([(.17, .05), (1.0, .07), (1.2, .11), (1.6, .10), (1.9, .06)], .02)
BOWR = lambda z: .045
ZB, ZT = .17, 1.92
_ol = {}
def body_outline(z, N=300, K=112):
    """plan section: the raw front/corner/side/corner/rear curve, evened out so the curvature never jumps"""
    if z in _ol: return _ol[z]
    p = np.array(outline(XF(z), XR(z), W(z), RXF(z), RYF(z), RXR(z), RYR(z), BOWF(z), BOWR(z)))
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]; u = np.linspace(0, s[-1], N)
    q = np.c_[np.interp(u, s, p[:, 0]), np.interp(u, s, p[:, 1])]
    e = np.r_[q[8:0:-1] * (1, -1), q, q[-2:-10:-1] * (1, -1)]
    for _ in range(14): e[1:-1] = .25 * e[:-2] + .5 * e[1:-1] + .25 * e[2:]
    q = e[8:-8]; q[0, 1] = q[-1, 1] = 0
    dens_ = np.interp(u / s[-1], [0, .08, .12, .24, .30, .78, .83, .92, .95, 1], [1, 1, 2.2, 2.2, 1, 1, 2, 2, 1, 1])
    c = np.r_[0, np.cumsum(dens_[1:])]; i = np.interp(np.linspace(0, c[-1], K), c, np.arange(N))
    _ol[z] = [(float(np.interp(k, np.arange(N), q[:, 0])), float(np.interp(k, np.arange(N), q[:, 1]))) for k in i]
    return _ol[z]
zs = zlevels(ZB, 1.03, .015) + zlevels(1.036, 1.24, .005) + zlevels(1.25, 1.85, .0125) + zlevels(1.855, ZT, .005)
body = build_stack('Body', zs, body_outline, crown_top=.02, crown_bot=.0, cap_rows=8, m=M['paint'])
for k in ('black', 'well'): body.data.materials.append(M[k])   # 1 black 2 well

AR = .407; AZ = .378
sst = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, (v - a) / (b - a))))
def sculpt(x, z):
    """outward offset of the flanks: the 40-series 'S' scoop on the doors, the sill flare and the arch lips"""
    d = 0.0
    wx = sst(1.12, .72, x) * sst(-1.25, -.65, x)
    zc = .80 - .13 * sst(.9, -.9, x)
    d -= .038 * wx * math.exp(-((z - zc) / .17) ** 2)
    ws = sst(1.12, .95, x) * sst(-1.12, -.95, x)
    d += ws * (.014 * sst(.40, .345, z) - .010 * sst(.34, .20, z))
    for wc in WX:
        r = math.hypot(x - wc, z - AZ)
        if z > .2: d += .014 * math.exp(-((r - AR) / .055) ** 2)
    d += .006 * math.exp(-((z - 1.17) / .035) ** 2) * sst(1.9, 1.2, x)      # shoulder crease
    return d
for v in body.data.vertices:
    x, y, z = v.co
    side = sst(.62, .82, abs(y))
    if side > 0 and .17 < z < 1.33: v.co.y += math.copysign(sculpt(x, z) * side, y)
    if x > 2.0 and z > .3 and z < .8:                 # hollow around the corner intakes
        v.co.x -= .012 * math.exp(-((abs(y) - .82) / .07) ** 2 - ((z - .48) / .14) ** 2)
    if x < -2.2:                                      # tailgate: shallow waist under the plate, bumper shelf
        v.co.x += .018 * math.exp(-((z - .84) / .10) ** 2) * sst(.86, .6, abs(y))
    if 1.05 < z < 1.22 and x > 1.7:                   # raised centre of the bonnet
        v.co.z += .010 * sst(.62, .50, abs(y)) * sst(2.3, 2.15, x)
body.data.update()

cutters = []
for wx in WX:
    for sd in (1, -1):
        bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=AR, depth=.8, location=(wx, sd * 1.0, AZ), rotation=(math.pi / 2, 0, 0))
        cutters.append(bpy.context.active_object)
bpy.ops.object.select_all(action='DESELECT')
for c in cutters: c.select_set(True)
bpy.context.view_layer.objects.active = cutters[0]; bpy.ops.object.join(); cut = bpy.context.active_object
b = body.modifiers.new('arch', 'BOOLEAN'); b.object = cut; b.operation = 'DIFFERENCE'; b.solver = 'MANIFOLD'
bpy.context.view_layer.objects.active = body; body.select_set(True)
bpy.ops.object.modifier_apply(modifier='arch'); bpy.data.objects.remove(cut)
d = body.modifiers.new('dec', 'DECIMATE'); d.ratio = float(os.environ.get('BODYDEC', '.46')); d.use_symmetry = True; d.symmetry_axis = 'Y'
bpy.ops.object.modifier_apply(modifier='dec')      # before the panels are laid on, so they follow the lighter skin exactly
bm = bmesh.new(); bm.from_mesh(body.data)
bmesh.ops.dissolve_degenerate(bm, dist=.0025, edges=bm.edges); bmesh.ops.triangulate(bm, faces=bm.faces)
bmesh.ops.beautify_fill(bm, faces=bm.faces, edges=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(9) < .12])
# clean straight split between paint and the black underside; relax the pinched spot behind the tail lamp
bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], dist=.0015, plane_co=(0, 0, .195), plane_no=(0, 0, 1))
bmesh.ops.triangulate(bm, faces=bm.faces)
near = [v for v in bm.verts if (Vector((v.co.x, abs(v.co.y), v.co.z)) - Vector((-2.16, .905, 1.19))).length < .075]
for _ in range(6): bmesh.ops.smooth_vert(bm, verts=near, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bm.to_mesh(body.data); bm.free()
for p in body.data.polygons: p.use_smooth = True
body.data.set_sharp_from_angle(angle=math.radians(48))      # crisp arch edges
def zone(p):
    x, y, z = p.center
    for wx in WX:
        if math.hypot(x - wx, z - AZ) < AR - .004 and abs(y) < .93: return 2
        r = Vector((x - wx, 0, z - AZ))
        if r.length < AR + .012 and p.normal.dot(r.normalized()) < -.6: return 2     # the lip's inner face
    return 1 if z < .195 else 0
for p in body.data.polygons: p.material_index = zone(p)
_e = {}
for p in body.data.polygons:
    for ek in p.edge_keys: _e.setdefault(ek, []).append(p.material_index)
for e in body.data.edges:                       # crisp only where paint meets the black arch; slivers beside it stay smooth
    m = _e.get(e.key, []); c = body.data.vertices[e.vertices[0]].co
    if len(set(m)) > 1: e.use_edge_sharp = True
    elif m and m[0] == 0 and any(abs(math.hypot(c.x - wx, c.z - AZ) - AR) < .07 for wx in WX): e.use_edge_sharp = False
wn = body.modifiers.new('wn', 'WEIGHTED_NORMAL'); wn.keep_sharp = True; wn.weight = 60; bpy.ops.object.modifier_apply(modifier='wn')
body.select_set(False)
_bm = bmesh.new(); _bm.from_mesh(body.data); BB = BVHTree.FromBMesh(_bm); _bm.free()

# ---------------- maps from flat drawings onto the skin ----------------
def cast(o, d):
    r = BB.ray_cast(Vector(o), Vector(d).normalized())
    if r[0] is None: r = BB.find_nearest(Vector(o))
    n = Vector(r[1]);  n = -n if n.dot(Vector(d)) > 0 else n
    return r[0], n
def m_side(sd): return lambda x, z: cast((x, sd * 3, z), (0, -sd, 0))
def m_front(y, z): return cast((4, y, z), (-1, 0, 0))
def m_rear(y, z): return cast((-4, y, z), (1, 0, 0))
def m_top(x, y): return cast((x, y, 3), (0, 0, -1))
_arc = {}
def arc(z, rear):
    k = (round(z, 3), rear)
    if k not in _arc:
        p = body_outline(k[0]); p = p[::-1] if rear else p
        s = [0]
        for a, b in zip(p, p[1:]): s.append(s[-1] + math.hypot(b[0] - a[0], b[1] - a[1]))
        _arc[k] = (np.array(p), np.array(s))
    return _arc[k]
def m_wrap(sd, rear=False):
    """(s, z): s = distance along the skin from the centre line, round the corner and onto the flank"""
    def f(s, z):
        p, S = arc(z, rear); s = max(0, s)
        x, y = np.interp(s, S, p[:, 0]), np.interp(s, S, p[:, 1])
        x2, y2 = np.interp(s + .02, S, p[:, 0]), np.interp(s + .02, S, p[:, 1])
        t = Vector((x2 - x, y2 - y, 0)).normalized()
        n = Vector((t.y, -t.x, 0)) if rear else Vector((-t.y * -1, t.x * -1, 0))
        c = Vector((x, y, z))
        if n.dot(Vector((-1 if rear else 1, .6, 0))) < 0: n = -n
        n.y *= sd; c.y *= sd
        return cast(c + n * .3, -n)
    return f
def s_at_x(x, z, rear=False):
    p, S = arc(z, rear); i = [k for k in range(len(p)) if (p[k][0] >= x if rear else p[k][0] <= x) and p[k][1] > .6][0]; return S[i]

def add_mesh(name, bm, m):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
def dens(poly, st):
    o = []
    for i in range(len(poly)):
        a, b = poly[i], poly[(i + 1) % len(poly)]; n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / st))
        o += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    return o
def rnd(poly, r, n=4):
    """round the corners of a polygon"""
    o = []; L = len(poly)
    for i in range(L):
        p, a, b = Vector(poly[i]), Vector(poly[i - 1]), Vector(poly[(i + 1) % L])
        rr = min(r, (a - p).length * .45, (b - p).length * .45)
        q0 = p + (a - p).normalized() * rr; q1 = p + (b - p).normalized() * rr
        for k in range(n + 1):
            t = k / n; o.append(tuple(q0 * (1 - t) ** 2 + p * 2 * t * (1 - t) + q1 * t * t))
    return o
def patch(poly, f, off, m, name, st=.05, skirt=.006):
    """a crisp-edged panel: 2-D polygon, meshed, laid on the skin and lifted by off (number or function of u,v)"""
    ov = off if callable(off) else (lambda u, v: off)
    P = dens(poly, st); n = len(P)
    us = [p[0] for p in P]; vs = [p[1] for p in P]; inner = []
    def inside(u, v):
        c = False; j = n - 1
        for i in range(n):
            if (P[i][1] > v) != (P[j][1] > v) and u < (P[j][0] - P[i][0]) * (v - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]: c = not c
            j = i
        return c
    for u in np.arange(min(us) + st / 2, max(us), st):
        for v in np.arange(min(vs) + st / 2, max(vs), st):
            if inside(u, v) and min(math.hypot(u - p[0], v - p[1]) for p in P) > st * .45: inner.append((float(u), float(v)))
    r = delaunay_2d_cdt([Vector(p) for p in P + inner], [], [list(range(n))], 1, 1e-6)
    bm = bmesh.new(); V = []; B = []
    for (u, v) in r[0]:
        l, nr = f(u, v); V.append(bm.verts.new(l + nr * ov(u, v))); B.append((l, nr))
    for fc in r[2]:
        try: bm.faces.new([V[i] for i in fc]).smooth = True
        except ValueError: pass
    bm.edges.ensure_lookup_table()
    if skirt:
        idx = {v: i for i, v in enumerate(V)}; low = {}
        for e in [e for e in bm.edges if len(e.link_faces) == 1]:
            q = []
            for v in e.verts:
                i = idx[v]
                if i not in low: low[i] = (bm.verts.new(v.co), bm.verts.new(B[i][0] - B[i][1] * .003))
                q.append(low[i])
            bm.faces.new((q[0][0], q[1][0], q[1][1], q[0][1]))
    # keep patch normals pointing outwards
    me = bpy.data.meshes.new(name); bm.normal_update()
    for fc in bm.faces:
        l, nr = BB.find_nearest(fc.calc_center_median())[:2]
        if fc.smooth and fc.normal.dot(nr) < 0: fc.normal_flip()
    bm.to_mesh(me); bm.free(); return new_obj(name, me, m)
def ribbon(path, f, w, off, m, name, st=.04, closed=False, flat=False):
    P = []
    L = path + ([path[0]] if closed else [])
    for a, b in zip(L, L[1:]):
        n = max(1, int(math.hypot(b[0] - a[0], b[1] - a[1]) / st)); P += [(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n) for k in range(n)]
    P.append(L[-1]); H = [f(*p) for p in P]; out = []
    for i in range(len(H)):
        a = H[i - 1][0] if i else (H[-2][0] if closed else H[0][0]); b = H[i + 1][0] if i < len(H) - 1 else (H[1][0] if closed else H[-1][0])
        t = (b - a).normalized(); out.append((H[i][0], H[i][1], t.cross(H[i][1]).normalized()))
    wf = w if callable(w) else (lambda t: w)
    bm = bmesh.new(); rows = []
    for i, (p, o, u) in enumerate(out):
        ww = wf(i / (len(out) - 1))
        prof = [(off, -ww / 2), (off, ww / 2)] if flat else [(-.002, -ww / 2), (off * .75, -ww * .42), (off, -ww * .2), (off, ww * .2), (off * .75, ww * .42), (-.002, ww / 2)]
        rows.append([bm.verts.new(p + o * a + u * b_) for a, b_ in prof])
    for r0, r1 in zip(rows, rows[1:]):
        for k in range(len(r0) - 1): bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k])).smooth = True
    if not flat and not closed:
        for r in (rows[0], rows[-1]): bm.faces.new(r)
    return add_mesh(name, bm, m)
def seam(path, f, name, w=.006, closed=False): return ribbon(path, f, w, .0022, M['seam'], name, closed=closed, flat=True)
def spline(pts, n=8):
    o = []
    for i in range(len(pts) - 1):
        p0, p1, p2, p3 = [Vector(pts[max(0, min(len(pts) - 1, k))]) for k in (i - 1, i, i + 1, i + 2)]
        for k in range(n):
            t = k / n; o.append(tuple(.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    return o + [tuple(pts[-1])]
def box(loc, dims, m, name, bev=.01, rot=(0, 0, 0), seg=3):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot); o = bpy.context.active_object; o.scale = dims; o.name = name
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.data.materials.append(m)
    if bev: bv = o.modifiers.new('bv', 'BEVEL'); bv.width = bev; bv.segments = seg
    bpy.ops.object.shade_smooth(); return o
def emblem(loc, nrm, w, m, name='Emblem'):
    """the Toyota mark: three ellipses"""
    n = Vector(nrm).normalized(); r = Vector((0, 0, 1)).cross(n).normalized(); u = n.cross(r); c = Vector(loc)
    for (cx, cz, a, b, t) in ((0, 0, .5, .33, .042), (0, .10, .33, .13, .034), (0, 0, .125, .31, .034)):
        bm = bmesh.new(); rows = []
        for k in range(40):
            A = 2 * math.pi * k / 40; ca, sa = math.cos(A), math.sin(A); row = []
            for (q, h) in ((-1, 0), (-.5, .035), (.5, .035), (1, 0)):
                aa, bb = a + q * t, b + q * t
                row.append(bm.verts.new(c + (r * (cx + aa * ca) + u * (cz + bb * sa) + n * h) * w))
            rows.append(row)
        for k in range(40):
            for j in range(3): bm.faces.new((rows[k][j], rows[k][j + 1], rows[(k + 1) % 40][j + 1], rows[(k + 1) % 40][j])).smooth = True
        add_mesh(name, bm, m)
def text(s, loc, face, size, space, m, sx=1.5, ext=.002):
    cu = bpy.data.curves.new('Txt', 'FONT'); cu.body = s; cu.size = size; cu.space_character = space; cu.align_x = 'CENTER'; cu.align_y = 'CENTER'; cu.extrude = ext; cu.resolution_u = 2
    o = bpy.data.objects.new('Txt', cu); sc.collection.objects.link(o); o.data.materials.append(m)
    o.location = loc; o.rotation_euler = (math.pi / 2, 0, math.pi / 2 if face > 0 else -math.pi / 2); o.scale = (sx, 1, 1)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.convert(target='MESH'); o.select_set(False); return o

def m_scr(y, z):
    p, S = arc(z, False); k = int(np.argmax(p[:, 1] > .95 * p[:, 1].max()))
    return m_wrap(1 if y >= 0 else -1)(float(np.interp(abs(y), p[:k, 1], S[:k])), z)
# ================= GLASS =================
def qx(a, b, z): return a[0] + (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1])
BF0, BF1, BS, BQ = (1.62, 1.215), (.045, 1.285), 1.375, 1.368        # belt: front tip, B-pillar, sliding door, quarter
TOP = spline([(1.62, 1.225), (1.40, 1.365), (1.15, 1.503), (.90, 1.627), (.62, 1.730), (.30, 1.790), (0, 1.812), (-.6, 1.818), (-1.3, 1.812), (-2.0, 1.795), (-2.36, 1.775)], 10)
def topz(x): return float(np.interp(-x, [-p[0] for p in TOP], [p[1] for p in TOP]))
def under(x0, x1, d, n=12): return [(x0 + (x1 - x0) * k / n, topz(x0 + (x1 - x0) * k / n) - d) for k in range(n + 1)]
for sd in (1, -1):
    fs = m_side(sd); fr = m_wrap(sd, True)
    def f(x, z, fs=fs):                                # a ray that slips past the rear corner lands far away: step forward until it hits
        for k in range(30):
            r = fs(x + .005 * k, z)
            if abs(r[0].z - z) < .02: return r
        return fs(x, z)
    # one gloss-black band, the panes sit on it
    patch([BF0, BF1, (.0, BS - .004), (-1.30, BS - .004), (-2.30, BQ - .004)] + [(-2.33, 1.6), (-2.28, topz(-2.28))] + under(-2.2, 1.60, 0, 60), f, .003, M['gloss'], 'Band', .06)
    patch(rnd([(1.555, 1.232), (.86, 1.262)] + under(.625, 1.50, .016, 14), .012), f, .006, M['glass'], 'PaneQ')
    patch(rnd([(.825, 1.264), (.085, 1.297)] + under(.06, .595, .016, 8), .015), f, .006, M['glass'], 'PaneF')
    patch(rnd([(-.115, BS + .012), (-1.135, BS + .012), (-1.105, topz(-1.1) - .022), (-.085, topz(-.1) - .022)], .02), f, .006, M['glass'], 'PaneS')
    patch(rnd([(-1.325, BS + .008), (-2.215, BQ + .008), (-2.135, topz(-2.13) - .02), (-1.275, topz(-1.27) - .022)], .02), f, .006, M['glass'], 'PaneR')
    for (a, b) in (((.045, 1.29), (.028, 1.80)), ((-1.24, BS), (-1.205, 1.80))): seam([a, b], f, 'PillarGap', .007)
    ribbon([BF0] + [(x, z) for x, z in TOP if x < 1.60 and x > -2.2], f, .013, .011, M['chrome'], 'ChromeTop')
    # lower chrome: thin at the front, swelling to the arrow-shaped kick at the B-pillar
    ribbon([BF0, (.9, 1.244), (.30, 1.268)], f, .020, .012, M['chrome'], 'ChromeBelt')
    patch([(.32, 1.257), (.06, 1.268), (-.165, 1.285), (-.03, BS - .002), (.035, BS - .006), (.045, 1.300), (.32, 1.279)], f, .010, M['chrome'], 'ChromeKick', .03)
    ribbon([(-.04, BS), (-1.30, BS), (-1.95, BQ)], f, .008, .008, M['black'], 'BeltSeal')
patch(rnd([(-.805, 1.212), (.805, 1.212), (.775, 1.42), (.715, 1.62), (.645, 1.765), (.61, 1.782), (0, 1.802), (-.61, 1.782), (-.645, 1.765), (-.715, 1.62), (-.775, 1.42)], .03), m_scr, .005, M['gloss'], 'ScreenBand', .03)
patch(rnd([(-.755, 1.245), (.755, 1.245), (.725, 1.42), (.665, 1.62), (.60, 1.75), (0, 1.775), (-.60, 1.75), (-.665, 1.62), (-.725, 1.42)], .03), m_scr, .009, M['glass'], 'Screen', .035)
box((.70, 0, 1.737), (.10, .22, .02), M['black'], 'CamPod', .006)
for (y0, y1) in ((-.62, .02), (.02, .62)):      # wipers
    ribbon([(y0, 1.232), ((y0 + y1) / 2, 1.243), (y1, 1.236)], m_scr, .013, .017, M['black'], 'Wiper')
patch(rnd([(-.775, 1.372), (.775, 1.372), (.715, 1.70), (.672, 1.885), (-.672, 1.885), (-.715, 1.70)], .03), m_rear, .003, M['gloss'], 'RearBand', .06)
patch(rnd([(-.735, 1.392), (.735, 1.392), (.68, 1.70), (.66, 1.775), (-.66, 1.775), (-.68, 1.70)], .03), m_rear, .006, M['glass'], 'RearGlass', .06)
for sd in (1, -1):    # black corner between tailgate glass and quarter glass
    f = m_wrap(sd, True)
    s0, s1 = .70, 1.10
    patch([(s0, 1.372), (s1, 1.372), (s1 - .04, 1.60), (s1 - .08, 1.78), (s0 - .06, 1.80)], f, .0042, M['gloss'], 'CornerGlass', .05)
    seam([(.795, 1.375), (.745, 1.60), (.715, 1.80)], lambda s, z, f=f: (lambda r: (r[0] + r[1] * .004, r[1]))(f(s, z)), 'GateGap', .006)

# ================= FLANKS =================
for sd in (1, -1):
    f = m_side(sd)
    seam(spline([(1.045, .205), (1.055, .5), (1.075, .9), (1.06, 1.10), (1.02, 1.235)], 24), f, 'DoorF')
    seam([(.022, .205), (.030, .8), (.040, 1.27)], f, 'DoorB')
    seam(spline([(-1.0, .205), (-.995, .47), (-1.035, .64), (-1.17, .80), (-1.30, .98), (-1.345, 1.18), (-1.34, BS - .01)], 24), f, 'DoorS')
    seam([(1.045, .205), (-1.0, .205)], f, 'DoorBottom')
    ribbon([(1.02, .345), (-.98, .350)], f, .004, .0016, M['dchrome'], 'SillCrease', flat=True) if False else None
    seam(spline([(1.945, .60), (1.905, .80), (1.835, .93), (1.76, 1.02)]), f, 'FenderGap', .005)          # bumper / wing
    seam([(-1.925, .675), (-2.30, .675)], f, 'BumperGap', .005)
    seam(rnd([(-1.525, 1.035), (-1.755, 1.035), (-1.755, 1.215), (-1.525, 1.215)], .035), f, 'FuelLid', .005, True)
    for hx in (.185, -.135):         # handles with their finger cups
        l, n = f(hx, 1.158)
        patch(rnd([(hx - .062, 1.120), (hx + .062, 1.120), (hx + .062, 1.196), (hx - .062, 1.196)], .036, 5), f, .0018, M['dchrome'], 'Cup', .03, 0)
        h = box((hx, sd * (abs(l.y) + .026), 1.160), (.232, .020, .032), M['chrome'], 'Handle', .0095)
        for e in (-.098, .098): box((hx + e, sd * (abs(l.y) + .010), 1.158), (.030, .03, .022), M['chrome'], 'HFoot', .006)
    # door mirror
    l, n = f(1.02, 1.262); yb = abs(l.y)
    box((1.03, sd * (yb + .035), 1.262), (.12, .13, .038), M['black'], 'MirrorArm', .016, (sd * .25, 0, 0))
    def egg(m, z0, z1, nm, k=1.0):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=14, radius=1, location=(0, 0, 0)); o = bpy.context.active_object
        for v in o.data.vertices:
            c = [math.copysign(abs(q) ** .62, q) for q in v.co]
            x = c[0] * .075 if c[0] > 0 else c[0] * .040; y = c[1] * .128; zz = c[2] * .080 * (1 - .16 * c[1])
            zz = min(max(zz, z0), z1); v.co = (x * k, y * k, zz)
        for v in o.data.vertices: v.co.y *= sd
        o.location = (1.0, sd * (yb + .175), 1.345); o.data.materials.append(m); o.name = nm; bpy.ops.object.shade_smooth(); return o
    egg(M['paint'], -.030, 1, 'MirrorCap'); egg(M['black'], -1, -.028, 'MirrorBase', .97)
    box((.958, sd * (yb + .178), 1.350), (.006, .205, .115), M['refl'], 'MirrorGlass', .002)
    ribbon([(yb + .10, 0), (yb + .29, 0)], lambda y, z, sd=sd: (Vector((1.072 - .9 * max(0, y - yb - .20) ** 1.5, sd * y, 1.318)), Vector((1, 0, 0))), .007, .004, M['white'], 'MirrorTurn')

def liner(wx, sd):
    bm = bmesh.new(); rows = []
    for a in np.linspace(-.35, math.pi + .35, 48):
        rows.append([bm.verts.new((wx + (AR - .004) * math.cos(a), sd * yy, AZ + (AR - .004) * math.sin(a))) for yy in (.40, .918)])
    for r0, r1 in zip(rows, rows[1:]): bm.faces.new((r0[0], r1[0], r1[1], r0[1])).smooth = True
    add_mesh('Liner', bm, M['well'])
    bpy.ops.mesh.primitive_circle_add(vertices=40, radius=AR, fill_type='NGON', location=(wx, sd * .56, AZ), rotation=(math.pi / 2, 0, 0)); o = bpy.context.active_object; o.data.materials.append(M['well'])
    for v in o.data.vertices: v.co.y = max(v.co.y, .19 - AZ)
for wx in WX:
    for sd in (1, -1): liner(wx, sd)

# ================= WHEELS (18" ハイパークロームメタリック, five groups of four spokes) =================
def lathe(profile, wx, yc, sd, m, name, seg=64):
    bm = bmesh.new(); rings = []
    for (r, h) in profile: rings.append([bm.verts.new((wx + r * math.cos(2 * math.pi * k / seg), yc + sd * h, WR + r * math.sin(2 * math.pi * k / seg))) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            j = (k + 1) % seg; bm.faces.new((a[k], a[j], b[j], b[k])).smooth = True
    return add_mesh(name, bm, m)
TIRE = [(.244, -.095), (.264, -.108), (.312, -.114), (.342, -.108), (.357, -.092), (.3636, -.05), (.3636, .05), (.357, .092), (.342, .108), (.312, .114), (.264, .108), (.244, .095)]
def wheel(wx, sd):
    yc = sd * YC; g = [lathe(TIRE, wx, yc, sd, M['tire'], 'Tire')]
    g.append(lathe([(.236, -.05), (.230, .06), (.230, .084), (.239, .094), (.2475, .096), (.2495, .088), (.246, .08)], wx, yc, sd, M['rim'], 'Lip'))
    g.append(lathe([(.232, .012), (.17, .006)], wx, yc, sd, M['rimd'], 'Barrel', 40))
    g.append(lathe([(.172, .012), (.170, .024), (.075, .026), (.0, .026)], wx, yc, sd, M['disc'], 'Disc', 40))
    def spoke(a, da0, da1, w0, w1, bm):
        """from the hub (angle a+da0) to the rim (a+da1): a ridge with bevelled flanks"""
        rows = []
        for t in (0, .22, .5, .78, .93, 1.0):
            r = .050 + (.2345 - .050) * t; an = a + da0 + (da1 - da0) * t; w = w0 + (w1 - w0) * t ** 1.4
            h = .064 + .022 * t - .010 * math.sin(math.pi * t)
            c = Vector((math.cos(an), 0, math.sin(an))); q = Vector((-math.sin(an), 0, math.cos(an))); y = Vector((0, sd, 0)); o = Vector((wx, yc, WR)) + c * r
            rows.append([bm.verts.new(o + q * u * w + y * hh) for u, hh in ((-.5, h - .036), (-.5, h - .006), (-.28, h), (.28, h), (.5, h - .006), (.5, h - .036))])
        for r0, r1 in zip(rows, rows[1:]):
            for k in range(5): bm.faces.new((r0[k], r0[k + 1], r1[k + 1], r1[k])).smooth = k in (1, 3)
        bm.faces.new(rows[-1])
    bm = bmesh.new()
    for k in range(5):
        a = math.pi / 2 + k * 2 * math.pi / 5
        for s in (1, -1):
            spoke(a, s * .40, s * .325, .022, .046, bm)
            spoke(a, s * .10, s * .092, .011, .017, bm)
    g.append(add_mesh('Spokes', bm, M['rim']))
    g.append(lathe([(.086, .040), (.084, .062), (.070, .067), (.040, .067), (.038, .074), (.034, .078)], wx, yc, sd, M['rim'], 'Hub', 40))
    g.append(lathe([(.035, .077), (.032, .081), (0, .082)], wx, yc, sd, M['gloss'], 'Cap', 32))
    k0 = len(sc.objects); names = {o.name for o in sc.objects}
    emblem((wx, sd * (YC + .0815), WR), (0, sd, 0), .044, M['chrome'], 'CapMark')
    for k in range(5):
        a = math.pi / 2 + k * 2 * math.pi / 5; x, z = wx + .060 * math.cos(a), WR + .060 * math.sin(a)
        for (r, y0, m) in ((.0135, .069, M['rimd']), (.0092, .076, M['chrome'])):
            bpy.ops.mesh.primitive_cylinder_add(vertices=12 if r > .01 else 6, radius=r, depth=.012, location=(x, sd * (YC + y0 - .004), z), rotation=(math.pi / 2, 0, 0)); bpy.context.active_object.data.materials.append(m)
    g += [o for o in sc.objects if o.name not in names]
    return g
WHEELS = {}
for wx in WX:
    for sd in (1, -1): WHEELS[('F' if wx > 0 else 'R') + ('L' if sd > 0 else 'R')] = (wx, sd, wheel(wx, sd))

# ================= FRONT =================
CEN = m_wrap(1)
def m_face(s, z):      # signed distance from the centre line round both corners
    return m_wrap(1 if s >= 0 else -1)(abs(s), z)
STIP = s_at_x(1.87, 1.05)                          # rear tip of the headlamp on the wing
SW = s_at_x(1.95, .95)
edge = lambda z: float(np.interp(z, [.265, .30, .47, .685, .795, .85], [.44, .465, .545, .625, .69, .80]))    # side of the grille
base = [(-.485, 1.022), (.485, 1.022), (.57, .955), (STIP - .02, 1.035), (STIP - .09, .975), (.95, .898), (.78, .835), (.69, .795), (.625, .685), (.545, .47), (.465, .30), (.44, .272)]
left = [(-s, z) for s, z in base[:1:-1]]
patch(base[1:] + left[:0:-1][::-1][:0] + [(-s, z) for s, z in base[:1:-1]] + [(-.485, 1.022)], m_face, .003, M['gloss'], 'GrilleBase', .045)
def cell(q, o_top, o_bot, m, name, n=4):
    """a shingle: quad q (bl, br, tr, tl) leaning out at its lower edge"""
    bm = bmesh.new(); rows = []
    for j in range(3):
        v = j / 2; row = []
        for i in range(n + 1):
            u = i / n
            s = (q[0][0] * (1 - u) + q[1][0] * u) * (1 - v) + (q[3][0] * (1 - u) + q[2][0] * u) * v
            z = (q[0][1] * (1 - u) + q[1][1] * u) * (1 - v) + (q[3][1] * (1 - u) + q[2][1] * u) * v
            l, nr = m_face(s, z); row.append(bm.verts.new(l + nr * (o_bot + (o_top - o_bot) * v)))
            if j == 0: row[-1].index = i
        rows.append(row)
    lip = []
    for i in range(n + 1):
        u = i / n; l, nr = m_face(q[0][0] * (1 - u) + q[1][0] * u, q[0][1] * (1 - u) + q[1][1] * u); lip.append(bm.verts.new(l + nr * .002))
    for r0, r1 in zip([lip] + rows, rows):
        for i in range(n): bm.faces.new((r0[i], r0[i + 1], r1[i + 1], r1[i])).smooth = False
    for i in (0, n):
        bm.faces.new((lip[i], rows[0][i], rows[1][i], rows[2][i]))
    return add_mesh(name, bm, m)
ROWS = [.905, .787, .670, .557, .447]; PITCH = .148
for k, z0 in enumerate(ROWS):
    zt = z0 + (.105 if k else .108); fan = 1 + .035 * (2 - k) / 2
    for j in range(-5, 6):
        a, b = (j - .5) * PITCH * fan + .003, (j + .5) * PITCH * fan - .003
        sag = .006 * (1 - min(1, abs(j) / 3))
        lim0, lim1 = edge(z0) - .012, edge(min(zt, .80)) - .012
        if k == 0: lim0, lim1 = .575, .50
        if min(abs(a), abs(b)) > min(lim0, lim1) - .02: continue
        cl = lambda s, L: max(-L, min(L, s))
        slant = .016 * (1 if j > 0 else -1 if j < 0 else 0)
        q = [(cl(a, lim0), z0 - sag), (cl(b, lim0), z0 - sag), (cl(b + slant, lim1), zt - sag), (cl(a + slant, lim1), zt - sag)]
        cell(q, .006, .030, M['grille'], 'Shingle')
        if k == 0 and j == 0: continue
        c = (a + b) / 2; w = .044 if j else .058
        if abs(c) + w > lim0 + .01: continue
        sl = .008 * (1 if j > 0 else -1 if j < 0 else 0)
        cell([(c - w, z0 - sag - .003), (c + w, z0 - sag - .003), (c + w + sl, z0 - sag + .017), (c - w + sl, z0 - sag + .017)], .029, .034, M['chrome'], 'Dash', 2)
# lower mesh intake
for z in (.300, .333, .366, .399): ribbon([(-edge(z) + .03, z), (edge(z) - .03, z)], m_face, .008, .010, M['black'], 'MeshH', .08)
for y in np.arange(-.42, .43, .07):
    if abs(y) < edge(.30) - .03: ribbon([(y, .285), (y, .415)], m_face, .006, .009, M['black'], 'MeshV', .08)
l, n = m_front(0, .905); emblem(l + n * .034, (1, 0, .06), .190, M['chrome'])
bpy.ops.mesh.primitive_cylinder_add(vertices=40, radius=1, depth=.02, location=l + n * .022, rotation=(0, math.pi / 2, 0)); o = bpy.context.active_object; o.scale = (.066, .098, 1); o.data.materials.append(M['gloss'])
l, n = m_front(0, .47); PX = l.x + .044
box((PX - .012, 0, .475), (.02, .36, .19), M['black'], 'PlateBack', .006); box((PX, 0, .475), (.008, .33, .165), M['plate'], 'PlateF', .003)
text('ALPHARD', (PX + .0045, 0, .475), 1, .026, 1.5, M['dchrome'], 1.7, .0004)
for sd in (1, -1):
    f = m_wrap(sd); T = STIP
    # headlamp: smoked cover, chrome L, three projectors
    lamp = [(.505, 1.020), (.572, .958), (.70, .966), (.90, .988), (T - .03, 1.028), (T, 1.068), (T - .10, 1.062), (.90, 1.045), (.70, 1.030)]
    patch(lamp, f, .008, M['glass'], 'HeadLamp', .04)
    ribbon([(.515, 1.012), (.578, .963), (.70, .971), (.90, .992), (T - .05, 1.024)], f, lambda t: .012 - .007 * t, .013, M['chrome'], 'LampL')
    for c in (.700, .800, .900):
        zc = 1.003 + .10 * (c - .70); h = .021
        patch(rnd([(c - .030, zc - h), (c + .024, zc - h), (c + .030, zc + h), (c - .024, zc + h)], .010), f, .012, M['refl'], 'Projector', .02)
        patch(rnd([(c - .014, zc - h * .62), (c + .018, zc - h * .62), (c + .018, zc + h * .62), (c - .014, zc + h * .62)], .012), f, .0145, M['white'], 'ProjLens', .02)
        ribbon([(c + .034, zc - .012), (c + .066, zc - .010)], f, .003, .011, M['dchrome'], 'LampFin')
    # daytime lights: two rows of slanted blocks that carry the grille pattern outwards
    for row, (s0, z0, n_) in enumerate(((.565, .904, 4), (.720, .846, 3))):
        L = (T - .10 - .565) / 4 if row == 0 else (T - .16 - .72) / 3
        for i in range(n_):
            a = s0 + L * i; w = L * .84; za = z0 + .115 * (a - s0) ** 1.0 + (.02 * (a - s0) if row else 0); zb = za + .115 * w
            hh = .022 - .0025 * i
            patch([(a, za), (a + w - .03, zb - .004), (a + w, zb + hh), (a + .035, za + hh + .004)], f, .0115, M['led'], 'DRL', .03)
            patch([(a - .008, za - .006), (a + w - .024, zb - .010), (a + w + .012, zb + hh + .005), (a + .028, za + hh + .009)], f, .0085, M['dchrome'], 'DRLFrame', .03)
    # corner intake with the chrome blade
    ap, sh, bt = (.765, .675), (.975, .565), (1.015, .285)
    patch([ap, sh, bt, (.965, .30)], f, .003, M['gloss'], 'Intake', .03)
    patch([ap, (.80, .672), (sh[0] + .006, sh[1] + .008), (bt[0] + .012, bt[1]), (bt[0] - .006, bt[1] + .01), (sh[0] - .030, sh[1] - .026)], f, .016, M['dchrome'], 'Blade', .03)
    for zz in (.53, .485, .44, .395, .35):
        a = float(np.interp(zz, [.30, .668], [.965, .765])); b_ = float(np.interp(zz, [.285, .56], [1.015, .975])) - .034
        if b_ - a > .012: ribbon([(a + .006, zz), (b_, zz)], f, .012, .008, M['black'], 'Slat')
    l, n = f(.945, .465); place = l + n * .008
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=.019, location=place); bpy.context.active_object.data.materials.append(M['white']); bpy.ops.object.shade_smooth()
    # bonnet shut line and crease
    seam(spline([(0.0, 1.052), (.45, 1.054), (.80, 1.068), (.98, 1.088)]), f, 'HoodGap', .005)
    seam(spline([(.70, 2.17), (.79, 2.0), (.825, 1.80), (.80, 1.70)]), lambda y, x, sd=sd: m_top(x, sd * y), 'HoodSide', .005)
ribbon([(-.84, .230), (-.5, .222), (0, .220), (.5, .222), (.84, .230)], m_face, .018, .008, M['black'], 'LipF', .05)

# ================= REAR =================
for sd in (1, -1):
    f = m_wrap(sd, True); SB = s_at_x(-1.95, 1.36, True); SC = s_at_x(-2.30, 1.25, True)
    # black garnish under the lamps, down to the plate
    patch([(0, 1.375), (0, .962), (.262, .962), (.30, .985), (.50, 1.095), (.66, 1.135), (.84, 1.150), (SC, 1.175), (SC + .13, 1.255), (SB, 1.352), (SB + .01, 1.368), (.84, 1.375)], f, .004, M['gloss'], 'Garnish', .05)
    lampR = [(.315, 1.150), (.62, 1.158), (.86, 1.172), (SC, 1.195), (SC + .11, 1.262), (SB - .05, 1.338), (SC, 1.322), (.84, 1.312), (.50, 1.300)]
    patch(lampR, f, .008, M['tail_dark'], 'TailBase', .045)
    # glowing blocks: the same slanted pattern as the front, three rows
    for r in range(3):
        z0 = 1.166 + .046 * r
        for i, (a, b_) in enumerate(((.37, .52), (.535, .675), (.69, .805), (.83, .95), (.965, 1.09))):
            in0 = .33 + (z0 - 1.15) * 1.15; a2, b2 = max(a + .025 * r, in0 + .02), b_ + .025 * r
            top_ = float(np.interp(b2, [.50, .84, SC, SB - .05], [1.297, 1.309, 1.318, 1.336])); rise = .05 * max(0, a - .7)
            if b2 > SC + .02 and r < 1 or b2 > SC + .13: continue
            if a2 > b2 - .03: continue
            zt = min(z0 + .034 + rise, top_ - .004)
            if zt - (z0 + rise) < .012: continue
            patch([(a2, z0 + rise), (b2 - .012, z0 + rise + .002), (b2 + .010, zt), (a2 + .022, zt - .002)], f, .0115, M['tail_red'], 'TailBlock', .04)
            ribbon([(a2 + .008, z0 + rise + .006), (b2 - .012, z0 + rise + .008)], f, .006, .0135, M['tail_line'], 'TailLine')
    ribbon([(0.0, 1.309), (.38, 1.311), (.58, 1.343), (.84, 1.349), (SC, 1.352), (SB - .01, 1.362)], f, lambda t: .010 + .014 * min(1, max(0, (t - .3) * 5)) * (1 - .6 * max(0, t - .7) / .3), .015, M['chrome'], 'RearChrome')
    patch([(.40, 1.122), (.72, 1.138), (.73, 1.150), (.52, 1.146)], f, .0085, M['white'], 'Reverse', .04)
    seam([(.795, 1.37), (.782, 1.15), (.772, .72), (.755, .60), (.70, .552), (.60, .546), (0, .546)], f, 'GateLine')
    seam([(.785, .675), (s_at_x(-2.28, .675, True), .675)], f, 'BumperGapR', .005)
    patch(rnd([(.835, .362), (.872, .362), (.905, .555), (.865, .545)], .008), f, .009, M['tail_red'], 'ReflR', .03)
    patch(rnd([(.822, .345), (.885, .345), (.922, .575), (.852, .562)], .010), f, .004, M['black'], 'ReflBack', .03)
l, n = m_rear(0, 1.30); emblem(l + n * .016, (-1, 0, .1), .118, M['chrome'], 'EmblemR')
l, n = m_rear(0, 1.217); text('ALPHARD', l + n * .007, -1, .034, 2.35, M['chrome'], 1.65)
l, n = m_rear(0, 1.066); box(l + Vector((-.014, 0, 0)), (.010, .33, .165), M['plate'], 'PlateR', .003, (0, -.06, 0))
text('ALPHARD', l + Vector((-.0197, 0, 0)), -1, .026, 1.5, M['dchrome'], 1.7, .0004)
ribbon([(-.80, .222), (0, .215), (.80, .222)], m_rear, .030, .008, M['black'], 'LipR', .06)
# roof spoiler: painted upper, black underside, high-mount lamp
def loft(secs, m, name):
    bm = bmesh.new(); R = [[bm.verts.new(p) for p in s] for s in secs]
    for a, b in zip(R, R[1:]):
        for k in range(len(a)): j = (k + 1) % len(a); bm.faces.new((a[k], a[j], b[j], b[k])).smooth = True
    bm.faces.new(R[0]); bm.faces.new(R[-1]); return add_mesh(name, bm, m)
secs, lows = [], []
for t in np.linspace(-1, 1, 25):
    y = .725 * t; c = 1 - abs(t) ** 6; zt = 1.918 - .026 * t * t - .030 * abs(t) ** 8; tip = -2.425 + .055 * t * t
    secs.append([(-2.02, y, zt - .004), (-2.20, y, zt - .008), (tip + .012, y, zt - .026), (tip, y, zt - .034), (tip + .006, y, zt - .042), (-2.20, y, zt - .050), (-2.02, y, zt - .040)])
    lows.append([(-2.14, y * .97, zt - .053), (tip + .022, y * .97, zt - .047), (tip + .045, y * .97, zt - .060), (-2.26, y * .97, zt - .100), (-2.14, y * .97, zt - .100)])
loft(secs, M['paint'], 'Spoiler'); loft(lows, M['gloss'], 'SpoilerLow')
box((-2.352, 0, 1.853), (.02, .26, .014), M['tail_red'], 'HighMount', .003)
for sd in (1, -1): loft([[(-2.06, sd * .728, 1.85), (-2.36, sd * .722, 1.846), (-2.34, sd * .722, 1.80), (-2.24, sd * .742, 1.80)], [(-2.06, sd * .738, 1.848), (-2.36, sd * .732, 1.844), (-2.34, sd * .732, 1.80), (-2.24, sd * .752, 1.80)]], M['gloss'], 'SpoilerFin')
# shark fin
fin = [[(-1.86 - .20 * t - .012, s * .030 * (1 - t) ** .7, 1.930 + .062 * t) for s in (-1, 1)] + [(-2.075, s * .012 * (1 - t), 1.930 + .062 * t) for s in (1, -1)] for t in (0, .35, .7, .93, 1.0)]
fin[-1] = [(-2.055, -.003, 1.993), (-2.055, .003, 1.993), (-2.075, .002, 1.993), (-2.075, -.002, 1.993)]
loft(fin, M['paint'], 'Fin')
# roof ditch mouldings
for sd in (1, -1): seam(spline([(.35, .655), (-.3, .668), (-1.2, .668), (-2.02, .650)]), lambda x, y, sd=sd: m_top(x, sd * y), 'RoofDitch', .008)
box((-.05, 0, .20), (4.55, 1.62, .04), M['well'], 'Floor', 0)
# ================= STAGE =================
w = bpy.data.worlds.new('W'); sc.world = w; w.use_nodes = True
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
    cam_d.clip_end = 200; cam.location = frm; d = Vector(to) - Vector(frm); cam.rotation_mode = 'QUATERNION'; cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')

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
    'corner': lambda: render('corner', (-4.2, 3.2, 1.55), (-2.2, .8, 1.0), lens=62),
    'arch': lambda: render('arch', (-1.7, 3.2, .6), (-1.12, .9, .42), lens=105),
    'top': lambda: render('top', (-6.0, 1.5, 3.0), (-2.2, 0, 1.75), lens=80),
    'tcv': lambda: render('tcv', (8.6, 5.6, 1.75), (.0, 0, .85), lens=62),
    'tcvf': lambda: render('tcvf', (13, 0, 1.9), (0, 0, .95), lens=95),
    'r02': lambda: render('r02', (-5.2, 9.0, 1.5), (-.1, 0, .92), lens=62),
    'face': lambda: render('face', (5.6, 1.9, 1.25), (2.1, .28, .72), lens=62),
    'tail': lambda: render('tail', (-6.4, 2.0, 1.5), (-2.3, .2, 1.1), lens=62),
    'wheel': lambda: render('wheel', (1.9, 4.2, .6), (1.3, .8, .45), lens=80),
    'side': lambda: render('side', (0, 20, .95), (0, 0, .95), ortho=5.6, hide_stage=True),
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
