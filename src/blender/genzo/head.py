# 源さんの顔と手：しわ・しみ・血色・ひげの剃りあとを描き、色と凹凸の画像に焼く
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import bpy, numpy as np, mhbody as mh, pose, math, os
from scipy.spatial import cKDTree
exec(open(HERE + '/cfg.py').read())
RES = int(os.environ.get('RES', 1024)); LV = int(os.environ.get('LV', 3))
V, VT, F, FT, G = mh.build(None, **SHAPE); P = pose.Z(V); J = pose.joints(P); VT = np.array(VT)
W = {k: np.zeros(len(P)) for k in ('hand', 'head')}
for k, v in pose.WT.items():
    b = k[:-2] if k[-2:] in ('.L', '.R') else k; g = 'hand' if b in ('wrist', 'lowerarm01', 'lowerarm02') or b.startswith(('metacarpal', 'finger')) else 'head' if not b.startswith(('spine', 'clavicle', 'shoulder', 'upper', 'lower', 'breast', 'root', 'pelvis', 'foot', 'toe')) else None
    if g and len(v): W[g][[int(i) for i, _ in v]] += [w for _, w in v]
# 使う面：頭と首、ひじから先
def keep(f, g):
    if g != 'body': return None
    f = list(f)
    if P[f][:, 2].mean() > .478 and np.abs(P[f][:, 0]).max() < .105 and W['hand'][f].max() < .1: return 'head'
    if W['hand'][f].min() > .5: return 'hand'
KF = [(f, t, keep(f, g)) for f, t, g in zip(F, FT, G)]; KF = [x for x in KF if x[2]]
# 絵の割りつけ：顔の正面を大きく、手は下の段
def warp(u, c, w, k):   # c のまわり ±w を k 倍に広げる
    return u + (k - 1) * w * np.tanh((u - c) / w)
def headuv(q):
    x = warp(q[:, 0], .915, .075, 2.1); y = warp(q[:, 1], .4822, .085, 2.3)
    x0, x1 = warp(np.array([.635, 1.]), .915, .075, 2.1); y0, y1 = warp(np.array([.14, .825]), .4822, .085, 2.3)
    return np.c_[(y - y0) / (y1 - y0) * .99 + .005, 1 - ((x - x0) / (x1 - x0) * .67 + .005)]
UV = {}; isl = {}
fu = []
for f, t, k in KF:
    q = VT[t]
    if k == 'head' and q[:, 0].min() < .63: r = np.full((len(q), 2), [.09, .56])      # えりに隠れる首の下
    elif k == 'head': r = headuv(q)
    else: r = None
    fu.append(r)
# 手のまとまり（つながりごと）
ti = {}; par = {}
def find(a):
    while par.setdefault(a, a) != a: a = par[a]
    return a
for (f, t, k) in KF:
    if k == 'hand':
        for a in t[1:]: par[find(a)] = find(t[0])
grp = {}
for i, (f, t, k) in enumerate(KF):
    if k == 'hand': grp.setdefault(find(t[0]), []).append(i)
print('islands', [(len(v), VT[[a for i in v for a in KF[i][1]]].min(0).round(2).tolist()) for v in grp.values()])
sl = sorted(grp.values(), key=len, reverse=True); X = .005
bx = []
for v in sl: q = VT[[a for i in v for a in KF[i][1]]]; bx.append((q.min(0), q.max(0)))
tot = sum((b - a)[0] / (b - a)[1] * 1. for a, b in bx); 
H = .315; hs = [H if len(v) > 300 else H * .5 for v in sl]
wd = sum((b - a)[0] / (b - a)[1] * h for (a, b), h in zip(bx, hs)); sc = min(1, (.99 - .006 * len(sl)) / wd)
for v, (a, b), h in zip(sl, bx, hs):
    s = h * sc / (b - a)[1]
    for i in v: fu[i] = (VT[KF[i][1]] - a) * s + np.array([X, .005])
    X += (b - a)[0] * s + .006
print('uv x end', X)
used = sorted({i for f, _, _ in KF for i in f}); mp = {v: i for i, v in enumerate(used)}; LP = P[used]; LF = [[mp[i] for i in f] for f, _, _ in KF]
np.savez(HERE + '/low.npz', used=np.array(used), F=np.array([f + [-1] * (4 - len(f)) for f in LF]), UV=np.array([np.vstack([u, np.zeros((4 - len(u), 2))]) for u in fu]), kind=np.array([k for _, _, k in KF]))
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
def mk(name, p, f, uv):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(p).tolist(), [], f); l = me.uv_layers.new(name='UV'); l.data.foreach_set('uv', np.vstack(uv).astype(np.float32).ravel()); me.polygons.foreach_set('use_smooth', [True] * len(f)); o = bpy.data.objects.new(name, me); S.collection.objects.link(o); return o
low = mk('low', LP, LF, fu); hi = mk('hi', LP, LF, fu)
m = hi.modifiers.new('s', 'SUBSURF'); m.levels = LV; m.uv_smooth = 'NONE'; bpy.context.view_layer.objects.active = hi; hi.select_set(True); bpy.ops.object.modifier_apply(modifier='s')
me = hi.data; n = len(me.vertices); p = np.zeros(n * 3); me.vertices.foreach_get('co', p); p = p.reshape(-1, 3); nr = np.zeros(n * 3); me.vertices.foreach_get('normal', nr); nr = nr.reshape(-1, 3); print('hi', n)
EZ = J['eye.L'][0][2]; ax = np.abs(p[:, 0]); th = np.arctan2(ax, -(p[:, 1] + .04)); s = .09 * th; z = p[:, 2] - EZ; head = p[:, 2] > .478; head &= ax < .11
sg = np.sign(p[:, 0]); rs = np.random.RandomState(4)
from mathutils import noise, Vector
def fbm(q, f, o=4, seed=0.):
    return np.array([noise.fractal(Vector((a[0] * f + seed, a[1] * f, a[2] * f)), .6, 2.1, o) for a in q])
nz1 = fbm(p, 35); nz2 = fbm(p, 110, 4, 7.3); nz3 = fbm(p, 420, 3, 3.1)
def curve(pts, w, depth, t0=.25, t1=.35, ridge=.45, jit=.0007):
    """(s,z) の折れ線に沿ったみぞ"""
    q = np.array(pts, float); 
    if len(q) > 2:   # なめらかに
        t = np.linspace(0, 1, len(q)); tt = np.linspace(0, 1, 30); c = [np.interp(tt, t, q[:, k]) for k in (0, 1)]
        for _ in range(12): c = [np.r_[a[0], (a[:-2] + 2 * a[1:-1] + a[2:]) / 4, a[-1]] for a in c]
        q = np.c_[c[0], c[1]]
    best = np.full(n, 9.); par_ = np.zeros(n); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; X_ = np.c_[s + nz1 * jit * 2, z + nz2 * jit * 2]
    for i in range(len(q) - 1):
        a, b = q[i], q[i + 1]; d = b - a; t = np.clip(((X_ - a) @ d) / (d @ d), 0, 1); r = np.linalg.norm(X_ - a - t[:, None] * d, axis=1); k = r < best; best[k] = r[k]; par_[k] = (L[i] + t[k] * (L[i + 1] - L[i])) / L[-1]
    tp = np.minimum(1, np.minimum(par_ / max(t0, 1e-3) + (t0 == 0), (1 - par_) / max(t1, 1e-3) + (t1 == 0))); tp = np.clip(tp, 0, 1); tp = tp * tp * (3 - 2 * tp)
    g = np.exp(-(best / w) ** 2) * tp; rr = np.exp(-((best - 2.1 * w) / (1.2 * w)) ** 2) * tp
    return (-g + ridge * rr) * depth * head * (p[:, 1] < -.02), g * head * (p[:, 1] < -.02)
D = np.zeros(n); CR = np.zeros(n)
def C(*a, asym=1., **k):
    global D, CR
    d, g = curve(*a, **k); d2 = np.where(sg > 0, asym, 1); D += d * d2; CR = np.maximum(CR, g * min(1, a[2] / .0008))
for h, dp, e in ((.034, .0006, .046), (.043, .0008, .05), (.053, .0008, .048), (.064, .0006, .042)): C([(-.004, h - .002), (.012, h + .001), (.03, h + .002), (e, h - .004)], .0011, dp, t0=0)
C([(.0065, .006), (.0075, .018), (.006, .028)], .0012, .0004); C([(.0, -.004), (.008, -.002)], .001, .0005)
for a, b, dp in (((.050, .003), (.069, .015), .0006), ((.051, .0), (.074, .004), .0007), ((.050, -.004), (.073, -.007), .0007), ((.048, -.008), (.068, -.019), .0006), ((.056, .010), (.070, .022), .0004)): C([a, ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .0008), b], .0009, dp, asym=.8)
C([(.019, -.013), (.030, -.0195), (.046, -.014)], .0012, .0008); C([(.021, -.021), (.034, -.030), (.052, -.022)], .0016, .0010); C([(.026, -.016), (.034, -.0175), (.042, -.013)], .0007, .0003)
C([(.017, .006), (.030, .0135), (.050, .003)], .0010, .0007)
C([(.0185, -.040), (.026, -.050), (.032, -.063), (.0345, -.078)], .0017, .0017, t0=.12); C([(.0245, -.078), (.0275, -.089), (.0265, -.101)], .0014, .0010)
C([(.047, -.040), (.047, -.060), (.041, -.084)], .0014, .0004, asym=.7); C([(.057, -.045), (.055, -.066), (.049, -.09)], .0013, .0003); C([(.066, -.03), (.064, -.055), (.059, -.08)], .0012, .0004)
C([(-.003, -.0875), (.011, -.089), (.018, -.093)], .0013, .0008, t0=0)
for h in (-.124, -.135, -.148): C([(-.004, h), (.02, h + .003), (.05, h + .010)], .0012, .0009, t0=0)
for x in (.004, .009, .014, .019): C([(x, -.060), (x * 1.04, -.070)], .0006, .0002)
# 手：指の節と甲のすじ
hand = ~head; kj = []
for sd in ('.L', '.R'):
    for f in range(1, 6):
        for q in (2, 3): kj.append(J[f'finger{f}-{q}{sd}'][0])
        a, b = J[f'finger{f}-1{sd}']
kd, _ = cKDTree(np.array(kj)).query(p); D += hand * .0011 * np.exp(-(kd / .0095) ** 2)
hw = np.zeros(n); D += hand * nz2 * .0004; knu = hand * np.exp(-(kd / .009) ** 2)
wv = np.sin((p @ np.array([.55, .1, .83])) * 2600 + nz1 * 5) ; D += knu * wv * .00012
D += head * (nz1 * .0004 + nz2 * .00022) + nz3 * .00006
p2 = p + nr * D[:, None]; me.vertices.foreach_set('co', p2.ravel()); me.update()
# ---- 色（sRGB で考えて線形に） ----
G2 = lambda cs, cz, rs_, rz: np.exp(-((s - cs) / rs_) ** 2 - ((z - cz) / rz) ** 2) * head * (p[:, 1] < 0)
col = np.tile(np.array([206, 158, 128.]), (n, 1))
def blend(c, m): global col; m = np.clip(m, 0, 1)[:, None]; col = col * (1 - m) + np.array(c, float) * m
blend((214, 170, 134), .5 * G2(0, .05, .05, .025)); blend((206, 126, 104), .60 * G2(.042, -.034, .017, .015) + .5 * G2(0, -.040, .013, .012) + .3 * G2(0, -.02, .008, .02)); blend((200, 124, 104), .55 * head * np.exp(-((ax - .075) / .009) ** 2) * (np.abs(z + .015) < .04))
blend((168, 116, 100), .5 * G2(.032, -.008, .02, .011)); blend((178, 122, 104), .45 * G2(.034, -.022, .013, .006))
blend((176, 156, 142), .30 * np.clip(G2(0, -.085, .05, .026) + G2(.05, -.085, .03, .025), 0, 1) * (z < -.055))      # 剃りあと
lipz = np.where(s < .024, 1, 0) * np.exp(-((z + .0755 + .002 * (s / .02) ** 2 * -1) / .0052) ** 2) * np.clip((.0245 - s) / .004, 0, 1); blend((176, 106, 96), .75 * lipz * head * (p[:, 1] < -.1))
blend((180, 120, 98), .45 * hand * np.exp(-(kd / .009) ** 2)); blend((196, 150, 122), .25 * hand)
blend((150, 100, 84), .16 * np.clip(nz1 * 1.6, 0, 1)); blend((222, 176, 146), .20 * np.clip(-nz1 * 1.6, 0, 1)); blend((186, 106, 88), .15 * np.clip(nz2 * 1.8, 0, 1))
sp = p[rs.choice(np.where((head & (s > .042) & (z > -.07) & (p[:, 1] < .02)) | (hand & (nr[:, 0] * sg > .2)))[0], 60)]; sr = rs.uniform(.0009, .0034, 60)
d, i = cKDTree(sp).query(p + np.c_[nz2, nz3, nz1] * .0012); blend((140, 92, 66), .42 * np.clip(1.4 - d / sr[i], 0, 1) * rs.uniform(.4, 1, 60)[i])
blend((138, 78, 62), .24 * CR); 
eye = np.array([J['eye.L'][0], J['eye.R'][0]]); de, _ = cKDTree(eye).query(p); lid = head * (p[:, 1] < -.1)
mg = lid * np.clip((.0168 - de) / .0025, 0, 1); blend((160, 92, 80), .6 * mg * (z < 0)); blend((70, 46, 38), .55 * lid * np.clip((.0153 - de) / .0010, 0, 1) * (z > .002))
inm = head * (p[:, 1] > -.118) * (s < .022) * (np.abs(z + .074) < .012) * (np.abs(nr[:, 1]) < 2); 
cc = p.copy(); mouthin = head & (ax < .02) & (z > -.0845) & (z < -.062) & (p[:, 1] > -.1165) & (p[:, 1] < -.05); blend((70, 28, 26), .95 * mouthin)
# 頭の後ろと横は、短い白髪がまばらに見えるように明るい灰色
hl = head * np.clip((p[:, 1] + .062 - .0 * z) / .012, 0, 1) * np.clip((z + .035 + np.clip((p[:, 1]) / .05, -1, 1) * .03) / .012, 0, 1) * (ax < .0725 + .004); np.save(HERE + '/hl.npy', hl)
blend((186, 178, 170), .75 * hl * (.75 + .25 * nz3))
blend((120, 76, 60), .42 * head * np.clip((z - .030) / .02, 0, 1) * (p[:, 1] < -.03))     # 帽子の影
blend((110, 68, 56), .5 * head * np.clip((-.128 - z) / .02, 0, 1))
lin = (np.clip(col, 0, 255) / 255) ** 2.2; ca = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', np.c_[lin, np.ones(n)].astype(np.float32).ravel())
# ---- 焼く ----
def mat(o, img, setup):
    M = bpy.data.materials.new('m'); M.use_nodes = True; N = M.node_tree; t = N.nodes.new('ShaderNodeTexImage'); t.image = img; N.nodes.active = t; setup(N, N.nodes['Principled BSDF']); o.data.materials.clear(); o.data.materials.append(M)
S.render.engine = 'CYCLES'; S.render.bake.margin = 8; S.cycles.use_denoising = False
def sel(a, *r):
    for o in bpy.data.objects: o.select_set(False)
    for o in r: o.select_set(True)
    a.select_set(True); bpy.context.view_layer.objects.active = a
def arr(img): x = np.zeros(RES * RES * 4, np.float32); img.pixels.foreach_get(x); return x.reshape(RES, RES, 4)[::-1, :, :3]
iC = bpy.data.images.new('c', RES, RES, float_buffer=True); iA = bpy.data.images.new('a', RES, RES, float_buffer=True); iN = bpy.data.images.new('n', RES, RES, float_buffer=True)
for i in (iC, iA, iN): i.colorspace_settings.name = 'Non-Color'
low.hide_render = True
def emi(N, B):
    v = N.nodes.new('ShaderNodeVertexColor'); v.layer_name = 'Col'; e = N.nodes.new('ShaderNodeEmission'); N.links.new(v.outputs[0], e.inputs[0]); N.links.new(e.outputs[0], N.nodes['Material Output'].inputs[0])
mat(hi, iC, emi); sel(hi); S.cycles.samples = 1; bpy.ops.object.bake(type='EMIT')
mat(hi, iA, lambda N, B: None); w = bpy.data.worlds.new('W'); S.world = w; w.light_settings.distance = .03; S.cycles.samples = 24; bpy.ops.object.bake(type='AO')
low.hide_render = False
def bump(N, B):   # 毛穴と細かいちりめんじわ
    c = N.nodes.new('ShaderNodeTexCoord'); v = N.nodes.new('ShaderNodeTexVoronoi'); v.feature = 'DISTANCE_TO_EDGE'; v.inputs['Scale'].default_value = 620; q = N.nodes.new('ShaderNodeBump'); q.inputs['Distance'].default_value = .00016; q.inputs['Strength'].default_value = .5
    N.links.new(c.outputs['Object'], v.inputs['Vector']); N.links.new(v.outputs[0], q.inputs['Height']); N.links.new(q.outputs[0], B.inputs['Normal'])
mat(hi, iN, bump); mat(low, iN, lambda N, B: None); S.cycles.samples = 4; sel(low, hi); bpy.ops.object.bake(type='NORMAL', use_selected_to_active=True, cage_extrusion=.004, max_ray_distance=.012)
from PIL import Image
c, a, nn = arr(iC), arr(iA)[..., :1], arr(iN)
rgb = np.clip(c, 0, 1) ** (1 / 2.2) * (.42 + .58 * np.clip(a, 0, 1) ** np.array([.8, 1.05, 1.1]))
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(HERE + '/skin_c.png'); Image.fromarray((np.clip(nn, 0, 1) * 255).astype(np.uint8)).save(HERE + '/skin_n.png'); print('done')
