# 源さんの組み立て：体・つなぎ・革エプロン・首の手ぬぐい・ハンチング・メガネ・白髪・ひげ・靴 → ゲーム用の keeper_game.json
import sys, os, json, math, base64, io; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import bpy, bmesh, numpy as np, mhbody as mh, pose
from mathutils import Vector, noise; from mathutils.bvhtree import BVHTree; from scipy.spatial import cKDTree; from PIL import Image
exec(open(HERE + '/cfg.py').read()); OUT = os.environ.get('OUT', HERE + '/keeper_game.json'); rs = np.random.RandomState(7)
V, VT, F, FT, G = mh.build(EXPR, **SHAPE); P = pose.Z(V); J, R, T = pose.solve(P, 1); C = np.load(HERE + '/cloth1.npz'); z0 = float(C['z0']); LIFT = .022   # 靴底のぶん上げる
up = np.array([0, 0, LIFT - z0]); Q = pose.skin(P, R, T) + up
jp = {k: R[k] @ J[k][0] + T[k] + up for k in J}
HR, HT = R['head'], T['head'] + up
hd = lambda p: np.asarray(p) @ HR.T + HT            # 頭の座標（元の姿勢）→ 立ち姿
# ---- 動かす骨（向きはすべてまっすぐ） ----
BN = ['Root', 'Hips', 'Chest', 'Neck', 'Head', 'EyeL', 'EyeR', 'ArmL', 'ForeL', 'HandL', 'ArmR', 'ForeR', 'HandR']; PA = [-1, 0, 1, 2, 3, 4, 4, 2, 7, 8, 2, 10, 11]
BP = np.array([[0, 0, 0], jp['spine05'], jp['spine02'], jp['neck01'], jp['head'], jp['eye.R'], jp['eye.L'], jp['upperarm01.R'], jp['lowerarm01.R'], jp['wrist.R'], jp['upperarm01.L'], jp['lowerarm01.L'], jp['wrist.L']])
def grp(k):
    b, s = (k[:-2], k[-1]) if k[-2:] in ('.L', '.R') else (k, ''); o = 7 if s == 'R' else 10
    if b.startswith(('finger', 'metacarpal', 'wrist')): return o + 2
    if b.startswith('lowerarm'): return o + 1
    if b.startswith('upperarm'): return o
    if b in ('spine02', 'spine01', 'clavicle', 'shoulder01', 'breast'): return 2
    if b.startswith('neck'): return 3
    if b.startswith(('spine', 'pelvis')) or b == 'root': return 1
    if b.startswith(('upperleg', 'lowerleg', 'foot', 'toe')): return -1
    return 4
BW = np.zeros((len(P), 13)); ss = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
for k, v in pose.WT.items():
    if not len(v): continue
    ix = np.array([int(i) for i, _ in v]); w = np.array([a for _, a in v]); g = grp(k)
    if g >= 0: BW[ix, g] += w
    else: h = ss((Q[ix, 2] - .1) / .75); BW[ix, 1] += w * h; BW[ix, 0] += w * (1 - h)
BW /= np.maximum(BW.sum(1, keepdims=True), 1e-9)
# ---- 表情（混ぜて使う形） ----
def expr(d): V2 = V.copy(); mh.face(V2, d); return pose.skin(pose.Z(V2), R, T) + up - Q
MO = {'blink': expr({'eyeBlinkLeft': 1, 'eyeBlinkRight': 1}), 'jaw': expr({'jawOpen': .42, 'mouthLowerDownLeft': .25, 'mouthLowerDownRight': .25}), 'smile': expr({'mouthSmileLeft': .55, 'mouthSmileRight': .55, 'cheekSquintLeft': .7, 'cheekSquintRight': .7, 'eyeSquintLeft': .4, 'eyeSquintRight': .4}), 'brow': expr({'browInnerUp': .7, 'browOuterUpLeft': .6, 'browOuterUpRight': .6})}
def tri(f): return [(f[0], f[i], f[i + 1]) for i in range(1, len(f) - 1)]
def vnorm(p, f):
    f = np.array(f); n = np.cross(p[f[:, 1]] - p[f[:, 0]], p[f[:, 2]] - p[f[:, 0]]); N = np.zeros_like(p)
    for i in range(3): np.add.at(N, f[:, i], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
PR = []   # 出す部品
def part(name, mat, p, f, uv=None, col=None, w=None, bone=None, mor=None, n=None, ao=True, two=False):
    p = np.asarray(p, float); f = np.array([t for q in f for t in tri(q)]); n = vnorm(p, f) if n is None else n
    if w is None: w = np.zeros((len(p), 13)); w[:, bone] = 1
    col = np.ones((len(p), 3)) if col is None else np.broadcast_to(np.asarray(col, float), (len(p), 3)).copy()
    PR.append(dict(name=name, mat=mat, p=p, f=f, uv=uv, col=col, w=w, mor=mor, n=n, ao=ao)); return PR[-1]
hexc = lambda h: (np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255.) ** 2.2
# ---- 顔・首・手 ----
L = np.load(HERE + '/low.npz'); lf = [[int(i) for i in q if i >= 0] for q in L['F']]; us = L['used']; key = {}; vi = []; vu = []; nf = []
for q, u in zip(lf, L['UV']):
    r = []
    for i, a in zip(q, u):
        k = (i, round(a[0], 5), round(a[1], 5))
        if k not in key: key[k] = len(vi); vi.append(i); vu.append(a)
        r.append(key[k])
    nf.append(r)
vi = np.array(vi); src = us[vi]; ft = np.array([t for q in lf for t in tri(q)]); LN = vnorm(Q[us], ft)
part('Skin', 'skin', Q[src], nf, uv=np.array(vu), w=BW[src], mor={k: v[src] for k, v in MO.items()}, n=LN[vi], ao=False)
HB = BVHTree.FromPolygons([Vector(v) for v in P[us]], lf); hk = cKDTree(P[us])
# 歯
for g in ('helper-upper-teeth', 'helper-lower-teeth'):
    a, b = mh.rng(g); fs = [[i - a for i in f] for f, q in zip(F, G) if q == g]; part('Teeth', 'plain', Q[a:b], fs, col=hexc(0xb8a688) * .5, bone=4, mor={k: v[a:b] for k, v in MO.items()}, ao=False)
# 目
def sphere(c, r, nu, nv):   # 極が前（-Y）
    p, u = [], []
    for j in range(nv + 1):
        t = math.pi * j / nv * .62
        for i in range(nu + 1): a = 2 * math.pi * i / nu; p.append((c[0] + r * math.sin(t) * math.cos(a), c[1] - r * math.cos(t), c[2] + r * math.sin(t) * math.sin(a))); q = t / (math.pi * .62) * .49; u.append((.5 + q * math.cos(a), .5 + q * math.sin(a)))
    return np.array(p), [(j * (nu + 1) + i, (j + 1) * (nu + 1) + i, (j + 1) * (nu + 1) + i + 1, j * (nu + 1) + i + 1) for j in range(nv) for i in range(nu)], np.array(u)
for g, bn in (('helper-l-eye', 6), ('helper-r-eye', 5)):
    a, b = mh.rng(g); e = P[a:b]; c = (e.min(0) + e.max(0)) / 2; r = .0139; c[1] = e[:, 1].min() + r + .0004; BP[bn] = hd(c); p, f, u = sphere(c, r, 24, 12)
    n = p - c; n /= np.linalg.norm(n, axis=1, keepdims=True); part('Eye', 'eye', hd(p), f, uv=u, bone=bn, n=n @ HR.T, ao=False)
# ---- つなぎ ----
gp = C['P'] + [0, 0, LIFT]; gf = [tuple(int(i) for i in q) for q in C['F']]
adj = {}; be = {}
for q in gf:
    for i in range(4): a, b = q[i], q[(i + 1) % 4]; adj.setdefault(a, set()).add(b); adj.setdefault(b, set()).add(a); k = (min(a, b), max(a, b)); be[k] = be.get(k, 0) + 1
bn_ = {}
for (a, b), c in be.items():
    if c == 1: bn_.setdefault(a, []).append(b); bn_.setdefault(b, []).append(a)
loops = []; seen = set()
for a in bn_:
    if a in seen: continue
    lo = [a]; seen.add(a)
    while True:
        nx = [b for b in bn_[lo[-1]] if b not in seen]
        if not nx: break
        lo.append(nx[0]); seen.add(nx[0])
    loops.append(lo)
low = [i for i in range(len(gp)) if gp[i, 2] < .17]   # すその乱れをならす
for lo in loops:
    if gp[lo, 2].mean() < .15:
        c = gp[lo].mean(0); d = gp[lo] - c; a = np.arctan2(d[:, 1], d[:, 0]); s_ = 'L' if c[0] > 0 else 'R'; c[:2] = jp['foot.' + s_][:2] + [0, .004]; r = .053; gp[lo] = np.c_[c[0] + r * np.cos(a), c[1] + r * 1.22 * np.sin(a), .062 + .012 * np.sin(a)]
edge = {i for lo in loops for i in lo}; A = [np.array(sorted(adj[i])) for i in range(len(gp))]
for it in range(24):
    q = gp.copy()
    for i in low:
        if i not in edge: q[i] = gp[A[i]].mean(0)
    gp = q
for it in range(2):    # 布の引っかかりを軽くならす
    m = np.array([gp[a].mean(0) for a in A]); d = np.linalg.norm(m - gp, axis=1); k = np.clip((d - .003) / .004, 0, 1)[:, None] * .7; k[list(edge)] = 0; gp = gp * (1 - k) + m * k
NBV = BVHTree.FromPolygons([Vector(v) for v in Q[:13380]], [f for f, g in zip(F, G) if g == 'body'])
NC0, NC1 = jp['neck01'], jp['neck03']
def neckr(a, z):   # 首の中心からの半径
    c = NC0 + (NC1 - NC0) * np.clip((z - NC0[2]) / (NC1[2] - NC0[2]), -.3, 1.2); h = NBV.ray_cast(Vector(c), Vector((math.cos(a), math.sin(a), 0)))[0]; return c, (np.hypot(h[0] - c[0], h[1] - c[1]) if h else .06)
_zt = 1.352 + LIFT
def _cut(z): c = NC0 + (NC1 - NC0) * np.clip((z - NC0[2]) / (NC1[2] - NC0[2]), -.3, 1.2); return c, np.array([neckr(a, z)[1] for a in np.linspace(-math.pi, math.pi, 73)[:-1]])
_cs = [_cut(z) for z in np.linspace(_zt - .02, _zt + .05, 8)]; NR = np.min([r for _, r in _cs], 0)
for _ in range(8): NR = (np.roll(NR, 1) + 2 * NR + np.roll(NR, -1)) / 4
print('neck r', NR[::9].round(3), 'c', NC0.round(3), NC1.round(3)); NA_ = np.linspace(-math.pi, math.pi, 73)[:-1]
def neckf(a, z): c = NC0 + (NC1 - NC0) * np.clip((z - NC0[2]) / (NC1[2] - NC0[2]), -.3, 1.2); return c, float(np.interp(a, NA_, NR, period=2 * math.pi))
for lo in loops:   # そで口は少しすぼめる
    c = gp[lo].mean(0)
    if .7 < c[2] < 1.25:
        d = np.linalg.norm(gp - c, axis=1); k = np.clip(1 - d / .13, 0, 1) ** .7 * .16; gp = gp + (np.array([c[0], c[1], 0]) * [1, 1, 0] + gp * [0, 0, 1] - gp) * k[:, None]
gn = vnorm(gp, [t for q in gf for t in tri(q)]); bodyi = np.array(sorted({i for f, g in zip(F, G) if g == 'body' for i in f})); bt = [t for f, g in zip(F, G) if g == 'body' for t in tri(f)]; QN = vnorm(Q, bt)
BT = cKDTree(np.c_[Q[bodyi], QN[bodyi] * .05])
def bw(p, n, k=8): d, i = BT.query(np.c_[p, n * .05], k=k); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); return (BW[bodyi][i] * w[..., None]).sum(1)
fb = lambda p, f, s=0: np.array([noise.fractal(Vector((a[0] * f + s, a[1] * f, a[2] * f)), .6, 2, 4) for a in p])
navy = hexc(0x2f4163); wear = fb(gp, 9); curv = np.array([(gp[i] - gp[a].mean(0)) @ gn[i] for i, a in enumerate(A)])
for _ in range(3): curv = np.array([(curv[i] + curv[a].mean()) / 2 for i, a in enumerate(A)])
gc = navy * (1 + .22 * wear[:, None]); gc = gc * (1 - np.clip(curv / .003, 0, 1)[:, None] * .3) + hexc(0x66789a) * np.clip(curv / .003, 0, 1)[:, None] * .3; kz = np.exp(-((gp[:, 2] - .47) / .08) ** 2) * (gn[:, 1] < 0) * .35; gc = gc * (1 - kz[:, None]) + hexc(0x5d6f92) * kz[:, None]
gw = bw(gp, gn); gw[gp[:, 2] < .7, 7:] = 0; gw /= gw.sum(1, keepdims=True)
for sd, o in (('R', 7), ('L', 10)):   # そで口のまわりは前腕といっしょに動く
    e = jp['lowerarm01.' + sd]; h = jp['wrist.' + sd] - e; L_ = np.linalg.norm(h); h /= L_; t = (gp - e) @ h; k = ss((t + .01) / .07) * (gw[:, o] + gw[:, o + 1] > .5); gw = gw * (1 - k[:, None]); gw[:, o + 1] += k
puv = lambda p, k: np.c_[(p[:, 0] + p[:, 1] * .8) * k, p[:, 2] * k]
part('Suit', 'cloth', gp, gf, uv=puv(gp, 9), col=gc, w=gw)['adj'] = A; GB = BVHTree.FromPolygons([Vector(v) for v in gp], gf)
gkt = cKDTree(gp)
# そで口の折り返し
for lo in loops:
    if not (.7 < gp[lo, 2].mean() < 1.25): continue
    P0 = gp[lo]; c = P0.mean(0); s = 1 if c[0] > 0 else -1; el = jp['lowerarm01.' + ('L' if s > 0 else 'R')]; ax_ = el - c; ax_ /= np.linalg.norm(ax_); p, f = [], []; m = len(lo)
    pr = [(.012, -.002), (0, .000), (-.004, .003), (-.003, .008), (.012, .0095), (.030, .0098), (.046, .0085), (.050, .005), (.048, -.002)]
    for h, o in pr:
        for i, q in enumerate(P0): d = q - c; d -= ax_ * (d @ ax_); d /= np.linalg.norm(d); w_ = .0016 * math.sin(i * 1.7 + h * 90) if .0 < h < .047 and o > .005 else 0; p.append(q + ax_ * (h * (1 + .12 * math.sin(i * .5))) + d * (o + w_ + max(h, 0) * .10))
    for j in range(len(pr) - 1):
        for i in range(m): f.append((j * m + i, j * m + (i + 1) % m, (j + 1) * m + (i + 1) % m, (j + 1) * m + i))
    p = np.array(p); n = vnorm(p, [t for q in f for t in tri(q)]); d0 = p - c - np.outer((p - c) @ ax_, ax_)
    if (n * d0).sum() < 0: f = [q[::-1] for q in f]
    w = np.zeros((len(p), 13)); w[:, 11 if s > 0 else 8] = 1; part('Cuff', 'cloth', p, f, uv=puv(p, 9), col=hexc(0x53668c), w=w)
def push(p, bvh, d):
    o = []
    for q in p:
        h, n, _, r = bvh.find_nearest(Vector(q)); n = np.array(n); h = np.array(h); k = (q - h) @ n; o.append(q + n * max(0, d - k) if k < d else q)
    return np.array(o)
# ---- 革のエプロン ----
NU, NV = 26, 40; Zb, Zt = .47 + LIFT, 1.235 + LIFT; ap = np.zeros((NV + 1, NU + 1, 3))
def halfw(z): return .205 if z < .98 else .205 - (z - .98) / (Zt - .98) * .092 if z > 1.0 else .2
for j in range(NV + 1):
    z = Zb + (Zt - Zb) * j / NV; w = .200 - .092 * ss((z - .98) / .14) + .012 * (1 - j / NV)
    for i in range(NU + 1):
        x = (-1 + 2 * i / NU) * w; h = GB.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0]; ap[j, i] = (x, h[1] if h else 9, z)
for j in range(NV + 1):   # 体からはみ出す所は横へ回りこませる
    r = ap[j]; ok = np.where(r[:, 1] < 1)[0]; y = np.interp(np.arange(NU + 1), ok, r[ok, 1]); r[:, 1] = np.maximum.accumulate(y[::1]) * 0 + y
y = ap[..., 1].copy()
for it in range(60):
    t = y.copy(); t[1:-1] = (y[:-2] + y[2:] + 2 * y[1:-1]) / 4; t[:, 1:-1] = (t[:, :-2] + t[:, 2:] + 2 * t[:, 1:-1]) / 4; y = np.minimum(t, ap[..., 1] - .004) if it < 50 else np.minimum(t, ap[..., 1])
hang = y.min(1); 
for j in range(NV, -1, -1):   # 腹から下はまっすぐ垂れる
    if ap[j, 0, 2] < .93 + LIFT: y[j] = np.minimum(y[j], y[j + 1] + .0035)
u_ = np.linspace(-1, 1, NU + 1); zz = ap[:, 0, 2]
y = y - .007 - .0035 * np.sin(u_ * 7 + 1)[None] * ss((.85 - zz) / .3)[:, None]; ap[..., 1] = y
def shell(g, th, name, mat, col, uvk, **kw):
    a, b = g.shape[:2]; fr = g.reshape(-1, 3); ff = [(j * b + i, j * b + i + 1, (j + 1) * b + i + 1, (j + 1) * b + i) for j in range(a - 1) for i in range(b - 1)]; n = vnorm(fr, [t for q in ff for t in tri(q)])
    if n[:, 1].mean() > 0 and kw.get('front', 1): ff = [q[::-1] for q in ff]; n = -n
    bk = fr - n * th; m = len(fr); f = ff + [tuple(i + m for i in q[::-1]) for q in ff]; rim = [i for i in range(b)] + [j * b + b - 1 for j in range(1, a)] + [(a - 1) * b + i for i in range(b - 2, -1, -1)] + [j * b for j in range(a - 2, 0, -1)]
    for i in range(len(rim)): x, y_ = rim[i], rim[(i + 1) % len(rim)]; f.append((x, y_, y_ + m, x + m)); f.append((x, x + m, y_ + m, y_))
    p = np.vstack([fr, bk]); uv = np.array([(i * uvk[0], j * uvk[1]) for j in range(a) for i in range(b)]); return p, f, np.vstack([uv, uv]), np.vstack([n, -n])
def near_w(p): return gw[gkt.query(p)[1]]
def apw(p): w = near_w(p); w[:, 7:] = 0; z = p[:, 2]; h = ss((z - .1) / .75); c = ss((z - 1.0) / .22); o = np.zeros_like(w); o[:, 2] = c; o[:, 1] = (1 - c) * h; o[:, 0] = (1 - c) * (1 - h); return o
lea = hexc(0x7d4a26); p, f, uv, n = shell(ap, .0035, 'Apron', 'leather', lea, (.11, .11)); ed = np.abs(np.tile(u_, NV + 1)); ed = np.r_[ed, ed]; vz = np.r_[np.repeat(np.arange(NV + 1) / NV, NU + 1)] ; vz = np.r_[vz, vz]
ac = lea * (1 + .28 * fb(p, 7, 3)[:, None]); wr = np.clip((ed - .9) / .1, 0, 1) + np.clip((.05 - vz) / .05, 0, 1) + np.clip((vz - .97) / .03, 0, 1); ac *= (1 - .35 * np.clip(wr, 0, 1))[:, None]; st = np.clip(fb(p, 14, 9) - .25, 0, 1) * (p[:, 2] < 1.0); ac *= (1 - .7 * st)[:, None]
part('Apron', 'leather', p, f, uv=uv, col=ac, w=apw(p), n=n); AB = BVHTree.FromPolygons([Vector(v) for v in ap.reshape(-1, 3)], [(j * (NU + 1) + i, j * (NU + 1) + i + 1, (j + 1) * (NU + 1) + i + 1, (j + 1) * (NU + 1) + i) for j in range(NV) for i in range(NU)])
def onap(x, z, o): h = AB.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0)))[0]; return np.array([x, h[1] - o, z])
for x0, x1, zb, zt in ((-.115, .0, .77, .90), (.0, .115, .77, .90), (-.05, .055, 1.10, 1.175)):   # ポケット
    g = np.array([[onap(x0 + (x1 - x0) * i / 8, zb + LIFT + (zt - zb) * j / 8,   .0035 + .009 * math.sin(math.pi * i / 8) ** .6 * (j / 8) ** .7) for i in range(9)] for j in range(9)]); p, f, uv, n = shell(g, .003, 'P', '', 0, (.05, .05)); c = lea * .82 * (1 + .2 * fb(p, 9, 5)[:, None]); e = np.array([max(abs(i / 4 - 1) ** 6, abs(j / 4 - 1) ** 6) for j in range(9) for i in range(9)] * 2); part('Pocket', 'leather', p, f, uv=uv, col=c * (1 - .35 * e)[:, None], w=apw(p), n=n)
def tube(pts, r, seg=8, flat=1., up_=None, cap=True, sm=0):
    pts = np.array(pts, float)
    if sm:
        t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, 24); pts = np.stack([np.interp(tt, t, pts[:, k]) for k in range(3)], 1)
        for _ in range(sm): pts[1:-1] = (pts[:-2] + 2 * pts[1:-1] + pts[2:]) / 4
    m = len(pts); r = np.broadcast_to(r, (m,)); t = np.gradient(pts, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.array(up_ if up_ is not None else (0, 0, 1.)); p = []
    for i in range(m):
        a = np.cross(t[i], u); a = a / np.linalg.norm(a) if np.linalg.norm(a) > 1e-4 else np.array([1., 0, 0]); b = np.cross(a, t[i])
        for k in range(seg): q = 2 * math.pi * k / seg; p.append(pts[i] + (a * math.cos(q) + b * math.sin(q) * flat) * r[i])
    f = [(i * seg + k, (i + 1) * seg + k, (i + 1) * seg + (k + 1) % seg, i * seg + (k + 1) % seg) for i in range(m - 1) for k in range(seg)]
    if cap: f += [tuple(range(seg)), tuple(range((m - 1) * seg, m * seg))[::-1]]
    f = [q[::-1] for q in f]; p = np.array(p); n = vnorm(p, [t_ for q in f for t_ in tri(q)]); cc = np.repeat(pts, seg, 0)
    if ((p - cc) * n).sum() < 0: f = [q[::-1] for q in f]
    return p, f
def strap(pts, wd, th, bvh, off, name='Strap', col=None, n=26, wf=None):   # 体に沿う革ひも
    pts = np.array(pts, float); t = np.linspace(0, 1, len(pts)); tt = np.linspace(0, 1, n); q = np.c_[[np.interp(tt, t, pts[:, k]) for k in range(3)]].T
    for _ in range(6): q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    N = []; 
    for i in range(n): h, nn, _, _ = bvh.find_nearest(Vector(q[i])); N.append(np.array(nn)); q[i] = np.array(h) + np.array(nn) * off
    N = np.array(N); 
    for _ in range(5): N[1:-1] = (N[:-2] + N[1:-1] + N[2:]) / 3; q[1:-1] = (q[:-2] + 2 * q[1:-1] + q[2:]) / 4
    N /= np.linalg.norm(N, axis=1, keepdims=True); q = push(q, bvh, off); d = np.gradient(q, axis=0); s = np.cross(d, N); s /= np.linalg.norm(s, axis=1, keepdims=True); g = np.array([[q[i] + s[i] * wd * k / 2 for k in (-1, 0, 1)] for i in range(n)]); g = push(g.reshape(-1, 3), bvh, off).reshape(n, 3, 3); g2 = g + N[:, None] * th
    a = np.vstack([g.reshape(-1, 3), g2.reshape(-1, 3)]); m = 3 * n; f = []
    for i in range(n - 1):
        for k in range(2): x = i * 3 + k; f.append((x + m, x + 1 + m, x + 4 + m, x + 3 + m))
        f.append((i * 3, i * 3 + m, i * 3 + 3 + m, i * 3 + 3)); f.append((i * 3 + 2, i * 3 + 5, i * 3 + 5 + m, i * 3 + 2 + m))
    nn = vnorm(a, [t_ for z_ in f for t_ in tri(z_)]); 
    if (nn[m:] * np.repeat(N, 3, 0)).sum() < 0: f = [z_[::-1] for z_ in f]
    part(name, 'leather', a, f, uv=np.c_[a[:, 0] * 9, a[:, 2] * 9], col=(lea * .7 if col is None else col), w=(near_w(a) if wf is None else wf(a)))
ty = ap[NV]; cw = lambda p: np.c_[np.zeros((len(p), 2)), np.ones(len(p)), np.zeros((len(p), 10))]
for s, i0 in ((-1, 1), (1, NU - 1)): a = ty[i0]; strap([a + [0, -.001, .004], a + [s * .004, .0, .03], (s * .085, -.05, 1.38 + LIFT), (s * .075, .02, 1.44 + LIFT), (s * .05, .09, 1.36 + LIFT), (s * .0, .12, 1.25 + LIFT), (-s * .08, .11, 1.12 + LIFT), (-s * .13, .1, .985 + LIFT)], .022, .003, GB, .004, wf=cw, n=36)
jw = int((.985 - (Zb - LIFT)) / (Zt - Zb) * NV)
for s, i0 in ((-1, 0), (1, NU)): a = ap[jw, i0]; strap([a + [-s * .01, 0, 0], (s * .185, .0, a[2]), (s * .13, .1, a[2] + .005), (0, .14, a[2] + .005)], .024, .003, GB, .004, wf=apw)
def ball(c, r, sc=(1, 1, 1), nu=12, nv=8):
    p = [(c[0] + r * sc[0] * math.sin(math.pi * j / nv) * math.cos(2 * math.pi * i / nu), c[1] + r * sc[1] * math.sin(math.pi * j / nv) * math.sin(2 * math.pi * i / nu), c[2] + r * sc[2] * math.cos(math.pi * j / nv)) for j in range(nv + 1) for i in range(nu)]
    return np.array(p), [(j * nu + i, (j + 1) * nu + i, (j + 1) * nu + (i + 1) % nu, j * nu + (i + 1) % nu) for j in range(nv) for i in range(nu)]
brass = hexc(0xc79a45)
for x, z, r in ((-.112, .893, .0045), (-.003, .893, .0045), (.112, .893, .0045), (ty[1][0], Zt - LIFT - .02, .007), (ty[-2][0], Zt - LIFT - .02, .007)): c = onap(x * .99, z + LIFT, .006); p, f = ball(c, r, (1, .5, 1)); part('Rivet', 'metal', p, f, col=brass, w=apw(p))
for x, h, c in ((.03, .05, 0xd8b13a), (.045, .035, 0xb03426)): a = onap(x, 1.14 + LIFT, .009); p, f = tube([a, a + [.001, -.001, h + .01]], .0036, 6); part('Pencil', 'plain', p, f, col=hexc(c), w=apw(p))
# ---- 首に巻いた手ぬぐい（赤） ----
nl = [lo for lo in loops if gp[lo, 2].mean() > 1.3][0]; q = gp[nl]; c0 = q.mean(0); a = np.arctan2(q[:, 1] - c0[1], q[:, 0] - c0[0]); o = np.argsort(a); rr = np.hypot(q[:, 0] - c0[0], q[:, 1] - c0[1])[o]; a = a[o]; zq = q[o, 2]
NA, NB = 84, 16; p = []; red = hexc(0x9e2a20)
for i in range(NA):
    t = -math.pi + 2 * math.pi * i / NA; fr = max(0, -math.sin(t)); bk = max(0, math.sin(t)); c = c0; r = np.interp(t, a, rr, period=2 * math.pi) * (.93 - .05 * bk); z = np.interp(t, a, zq, period=2 * math.pi) - .004
    for k in range(NB):
        b = 2 * math.pi * k / NB; w = .0105 + .004 * fr + .0026 * math.sin(3 * b + 3.2 * math.sin(t * 2 + 1)) + .0018 * math.sin(5 * b + t * 7); R_ = r + .003 + w * math.cos(b) + .004 * fr; p.append((c[0] + R_ * math.cos(t), c[1] + R_ * math.sin(t) * 1.0 , z - .012 - .016 * fr + 1.95 * w * math.sin(b) + .0025 * math.sin(t * 5)))
f = [(i * NB + k, ((i + 1) % NA) * NB + k, ((i + 1) % NA) * NB + (k + 1) % NB, i * NB + (k + 1) % NB) for i in range(NA) for k in range(NB)]; p = np.array(p)
if (vnorm(p, [t_ for z_ in f for t_ in tri(z_)]) * (p - np.repeat(p.reshape(NA, NB, 3).mean(1), NB, 0))).sum() < 0: f = [z_[::-1] for z_ in f]
nw = lambda p: np.c_[np.zeros((len(p), 2)), np.full(len(p), .75), np.full(len(p), .25), np.zeros((len(p), 9))]
part('Scarf', 'cloth', p, f, uv=np.c_[np.repeat(np.arange(NA) / NA * 5, NB), np.tile(np.arange(NB) / NB * .8, NA)], col=red * (1 + .2 * fb(p, 30)[:, None]), w=nw(p))
i0 = int(NA * .25); fp = np.array(p[i0 * NB:(i0 + 1) * NB]); kc = fp[np.argmin(fp[:, 1])] + [.012, -.006, -.008]; kp, kf = ball(kc, .0165, (1.05, .75, .95), 18, 12); kn = kp - kc; kp += kn * (.16 * np.sin(kn[:, 0] * 420 + kn[:, 2] * 260))[:, None]; part('Knot', 'cloth', kp, kf, uv=kp[:, [0, 2]] * 9, col=red * .95, w=nw(kp))
for s, ln in ((-1, .085), (1, .07)):
    g = np.zeros((9, 6, 3))
    for j in range(9):
        t = j / 8; wd = .008 + .021 * t ** .8
        for i in range(6): v = i / 2.5 - 1; g[j, i] = kc + [s * (.006 + .026 * t) + v * wd, -.004 - .006 * math.sin(t * 2.4) - .0045 * math.sin(v * 3.2 + t * 2), -.006 - ln * t + .012 * v * s * t]
    p, f, uv, n = shell(g, .0016, '', '', 0, (.06, .06)); part('Tail', 'cloth', p, f, uv=uv, col=red * (1 + .2 * fb(p, 40)[:, None]), w=nw(p), n=n)
# ---- ハンチング（元の姿勢の頭で作ってから傾ける） ----
EZ = J['eye.L'][0][2]; top = P[us][:, 2].max(); NA = 72; cy = -.036; pr = [(-.003, -.010), (.001, -.010), (.0035, -.004), (.0045, .006), (.0075, .012), (.0115, .020), (.0125, .030), (.008, .041), (-.004, .050), (-.020, .057), (-.040, .0615), (-.060, .0635), (-.0748, .064)]
cap = []
for h_, (o, h) in enumerate(pr):
    for i in range(NA):
        t = 2 * math.pi * i / NA; fx, fy = math.cos(t), math.sin(t); fr = max(0, -fy); bk = max(0, fy); k = max(0., (.075 + o) / .075); A_, B_ = .0755 * k, .104 * k; lift = np.clip(h / .03, 0, 1)
        z = EZ + .034 + .016 * fr + -.004 * bk + h * (1 - .30 * fr ** 1.5 * lift - .06 * bk) + .004 * lift * math.sin(2 * t + .6); cap.append((A_ * fx, cy + B_ * fy - .015 * lift * fr - .004 * lift, z))
cap = push(np.array(cap), HB, .0032); cp = cap.reshape(len(pr), NA, 3)
for it in range(2): cp[4:-1] = cp[4:-1] * .5 + (np.roll(cp[4:-1], 1, 1) + np.roll(cp[4:-1], -1, 1)) * .25
seam = np.array([[.0014 * (math.exp(-(((i / NA * 8) % 1 - .5) / .06) ** 2)) if 4 <= j < len(pr) - 1 else 0 for i in range(NA)] for j in range(len(pr))]); cc = cp.mean((0, 1)); d = cp - cc; cp -= d / np.linalg.norm(d, axis=2, keepdims=True) * seam[..., None]; cap = cp.reshape(-1, 3)
f = [(j * NA + i, j * NA + (i + 1) % NA, (j + 1) * NA + (i + 1) % NA, (j + 1) * NA + i) for j in range(len(pr) - 1) for i in range(NA)]; n = vnorm(cap, [t_ for z_ in f for t_ in tri(z_)])
if (n * (cap - cc)).sum() < 0: f = [z_[::-1] for z_ in f]
tw = hexc(0x7a6a52); part('Cap', 'tweed', hd(cap), f, uv=np.c_[(cap[:, 0] + cap[:, 1] * .5) * 11, (cap[:, 1] * .55 + cap[:, 2] * 1.) * 11], col=tw * (1 + .15 * fb(cap, 30)[:, None]) * (1 - 130 * np.minimum(seam.reshape(-1, 1), .0026)), bone=4)
g = np.zeros((9, 33, 3))
for j in range(9):
    for i in range(33):
        t = math.radians(-90 + (-1 + i / 16) * 62); v = j / 8; e = (1 - (abs(i / 16 - 1)) ** 2.6); fx, fy = math.cos(t), math.sin(t); r = v * .046 * e; g[j, i] = (.0775 * fx * (1 + .10 * v * e), cy - .0 + .1045 * fy - r - .001, EZ + .034 + .016 * -fy * 1.0 - .003 - r * .34 - .010 * (i / 16 - 1) ** 2 * v)
p, f, uv, n = shell(g, .0042, '', '', 0, (.08, .1), front=0)
if n[:len(n) // 2, 2].mean() < 0: f = [z_[::-1] for z_ in f]; n = -n
part('Brim', 'tweed', hd(p), f, uv=uv, col=tw * .86, bone=4, n=n @ HR.T)
bp_, bf_ = ball((0, cy - .012, cap[:, 2].max() + .001), .0055, (1, 1, .5)); part('Button', 'tweed', hd(bp_), bf_, uv=bp_[:, :2] * 9, col=tw * .8, bone=4)
CB = BVHTree.FromPolygons([Vector(v) for v in cap], [(j * NA + i, j * NA + (i + 1) % NA, (j + 1) * NA + (i + 1) % NA, (j + 1) * NA + i) for j in range(len(pr) - 1) for i in range(NA)])
# ---- 丸メガネ ----
wire = hexc(0x9a8a6a); GZ = EZ - .005; GY = -.1435
for s in (-1, 1):
    ring = [(s * .0295 + .0205 * math.cos(t), GY + .0035 * abs(math.cos(t)) * (1 if math.cos(t) * s > 0 else 0), GZ + .0188 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 41)]; p, f = tube(ring, .00115, 6, up_=(0, 1, 0), cap=False); part('Frame', 'metal', hd(p), f, col=wire, bone=4, ao=False)
    p, f = tube([(s * .050, GY + .0035, GZ + .004), (s * .058, GY + .009, GZ + .006), (s * .0735, -.10, GZ + .012), (s * .0765, -.055, GZ + .014), (s * .0755, -.035, GZ + .008), (s * .073, -.026, GZ - .010)], .0011, 6, sm=5); part('Temple', 'metal', hd(p), f, col=wire, bone=4, ao=False)
    lp = [(s * .0295, GY - .002, GZ)] + [(s * .0295 + .020 * math.cos(t), GY + .0035 * abs(math.cos(t)) * (1 if math.cos(t) * s > 0 else 0), GZ + .0183 * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 33)[:-1]]; p = np.array(lp); part('Lens', 'lens', hd(p), [(0, 1 + i, 1 + (i + 1) % 32) for i in range(32)], bone=4, ao=False, n=np.array([(0., -1, 0) if i == 0 else ((q[0] - s * .0295) * 9, -1, (q[2] - GZ) * 9) for i, q in enumerate(lp)]) @ HR.T)
p, f = tube([(-.0095, GY + .001, GZ + .005), (-.005, GY - .002, GZ + .009), (.005, GY - .002, GZ + .009), (.0095, GY + .001, GZ + .005)], .0012, 6); part('Bridge', 'metal', hd(p), f, col=wire, bone=4, ao=False)
# ---- 白髪・まゆ・口ひげ・無精ひげ（1本ずつ） ----
lt = [t for q in lf for t in tri(q)]; LT = np.array(lt); PN = vnorm(P[us], lt); lp = P[us]; mo_rest = {k: v[us] for k, v in MO.items()}
def scatter(n, mask):   # 面の上に均等にまく
    m = np.array([mask(lp[t].mean(0)) for t in LT]); t = LT[m]; ar = np.linalg.norm(np.cross(lp[t[:, 1]] - lp[t[:, 0]], lp[t[:, 2]] - lp[t[:, 0]]), axis=1); i = rs.choice(len(t), n, p=ar / ar.sum()); u = rs.rand(n, 2); s = u.sum(1) > 1; u[s] = 1 - u[s]; w = np.c_[1 - u.sum(1), u]; return t[i], w, (lp[t[i]] * w[..., None]).sum(1), (PN[t[i]] * w[..., None]).sum(1)
def hair(n, mask, dirf, ln, wd, lift, cols, name, seg=3, curl=.0, avoid=None, spread=.16, front=0.):
    ti, w, p, nn = scatter(n, mask); nn /= np.linalg.norm(nn, axis=1, keepdims=True); ps, ns, cs, fs, own = [], [], [], [], []
    for i in range(n):
        d = np.array(dirf(p[i]), float) + rs.normal(0, spread, 3); d -= nn[i] * (d @ nn[i]); d /= np.linalg.norm(d); l = ln(p[i]) * rs.uniform(.7, 1.25); s = np.cross(d, nn[i]); q = p[i] - nn[i] * .0006; b0 = len(ps); c = cols[rs.randint(len(cols))] * rs.uniform(.8, 1.12); lf_ = lift * rs.uniform(.5, 1.5); bend = rs.normal(0, .25)
        for k in range(seg + 1):
            t = k / seg; e = q + d * l * t + nn[i] * (lf_ * math.sin(min(1, t * 1.25) * math.pi * .6) ) + s * bend * l * t * t * .5 + np.array([0, 0, -1]) * curl * l * t * t; ww = wd * (1 - .75 * t); nr = (nn[i] * .8 + d * .15) * (1 - front) + front * np.array([nn[i][0] * .6, -1, .35 - .5 * k / seg])
            if avoid is not None:
                h, n2, _, _ = avoid.find_nearest(Vector(e)); k2 = (e - np.array(h)) @ np.array(n2)
                if -.012 < k2 < .001 or k2 >= .001 and 0: e = np.array(h) - np.array(n2) * .001 if k2 < .001 else e
            if k < seg: ps += [e - s * ww, e + s * ww]; ns += [nr - s * .35, nr + s * .35]; cs += [c * (.72 + .28 * t)] * 2; own += [i, i]
            else: ps.append(e); ns.append(nr); cs.append(c); own.append(i)
        for k in range(seg - 1): a = b0 + 2 * k; fs.append((a, a + 1, a + 3, a + 2))
        fs.append((b0 + 2 * seg - 2, b0 + 2 * seg - 1, b0 + 2 * seg))
    ns = np.array(ns); ns /= np.linalg.norm(ns, axis=1, keepdims=True); own = np.array(own); mor = {k: (v[ti] * w[..., None]).sum(1)[own] for k, v in mo_rest.items()}; part(name, 'hairM' if front else 'hair', hd(np.array(ps)), fs, col=np.array(cs), bone=4, n=ns @ HR.T, mor=mor if front else None, ao=False)
wh = [hexc(c) for c in (0xf2efe8, 0xe4e0d8, 0xcfcac2, 0xb4afa8, 0xdcd6cc)]; sc_ = lambda p: .09 * math.atan2(abs(p[0]), -(p[1] + .04)); sgn = lambda p: 1 if p[0] > 0 else -1
hz = lambda p: EZ - .035 - np.clip(p[1] / .05, -1, 1) * .03
hair(1500, lambda p: p[1] > -.062 and p[2] > hz(p) - .004 and p[2] < EZ + .040 and abs(p[0]) < .070, lambda p: (0, .55 if p[1] < .03 else .1, -1), lambda p: .017, .00085, .0035, wh, 'HairSide', avoid=CB)
hair(150, lambda p: -.075 < p[1] < -.058 and EZ - .022 < p[2] < EZ + .036 and abs(p[0]) > .05, lambda p: (0, .25, -1), lambda p: .010, .0007, .002, wh, 'Burn')
hair(300, lambda p: .009 < sc_(p) < .047 and p[1] < -.09 and abs(p[2] - EZ - (.0175 + .004 * math.sin(np.clip((sc_(p) - .009) / .038, 0, 1) * 2.6))) < .0042, lambda p: (sgn(p), .1, .35 - 26 * max(0, sc_(p) - .026)), lambda p: .0085 + .10 * max(0, sc_(p) - .03), .00055, .0032, wh, 'Brow', front=.4)
hair(1000, lambda p: sc_(p) < .0265 and p[1] < -.105 and EZ - .0705 + .0 < p[2] < EZ - .0525 - .25 * max(0, sc_(p) - .012), lambda p: (sgn(p) * (.35 + 38 * sc_(p)), 0, -1.), lambda p: (.0135 + .22 * sc_(p)), .0008, .0040, wh, 'Mustache', seg=4, curl=.20, spread=.10, front=.75)
hair(900, lambda p: p[1] < -.055 and EZ - .125 < p[2] < EZ - .062 and not (sc_(p) < .026 and p[2] > EZ - .088) and p[2] < EZ - .05 - .5 * max(0, .06 - sc_(p)) * 0, lambda p: (0, .1, -1), lambda p: .0030, .00032, .0008, wh, 'Stubble', seg=2)
# ---- 作業靴 ----
for s in (-1, 1):
    m = (np.sign(Q[:13380, 0]) == s) & (Q[:13380, 2] < .115 + LIFT); q = Q[:13380][m]; c = q.mean(0); o = (q - c) * [1.12, 1.07, 1] + c; o[:, 2] = np.where(q[:, 2] < LIFT + .02, LIFT * .55, q[:, 2] + .006); bm = bmesh.new(); vs = [bm.verts.new(v) for v in o]; bmesh.ops.convex_hull(bm, input=vs); bm.verts.ensure_lookup_table()
    me = bpy.data.meshes.new('h'); loose = [v for v in bm.verts if not v.link_faces]; [bm.verts.remove(v) for v in loose]; bm.to_mesh(me); ob = bpy.data.objects.new('h', me); bpy.context.collection.objects.link(ob); r_ = ob.modifiers.new('r', 'REMESH'); r_.mode = 'VOXEL'; r_.voxel_size = .0075; k = ob.modifiers.new('s', 'SMOOTH'); k.iterations = 7; k.factor = .6; dg = bpy.context.evaluated_depsgraph_get(); mm = ob.evaluated_get(dg).to_mesh(); p = np.array([v.co for v in mm.vertices]); f = [tuple(z_.vertices) for z_ in mm.polygons]
    y0, y1 = p[:, 1].min(), p[:, 1].max(); t = (p[:, 1] - y0) / (y1 - y0); inst = np.clip((t - .25) / .35, 0, 1); lim = .062 + .075 * inst + LIFT * .5; p[:, 2] = np.where(p[:, 2] > lim, lim + (p[:, 2] - lim) * .25, p[:, 2]); cx = p[:, 0].mean(); so = np.clip((.030 - p[:, 2]) / .004, 0, 1); p[:, 0] += (p[:, 0] - cx) * .05 * so; p[:, 2] = np.where(p[:, 2] < .012, 0, p[:, 2]); col = hexc(0x4a2d1a) * (1 + .3 * fb(p, 20)[:, None]) * (1 - so[:, None]) + hexc(0x17130f) * so[:, None]; part('Boot', 'boot', p, f, col=col, bone=0)
# ---- スパナ（改造の部屋で右手に持つ） ----
hb = 9; hc = BP[hb] + (Q[bodyi][BW[bodyi][:, hb] > .95].mean(0) - BP[hb]) * 1.05; ax_ = np.array([0, -.94, .34]); st = hexc(0xb9bdc4); w0 = hc - ax_ * .085; w1 = hc + ax_ * .125; p, f = tube([w0, (w0 + w1) / 2, w1], .0085, 8, .5); WR = [(p, f)]
for c, r in ((w0, .017), (w1, .020)): pts = [c + np.array([math.cos(t) * r, 0, 0]) + ax_ * math.sin(t) * r for t in np.linspace(0, 2 * math.pi, 21)]; WR.append(tube(pts, .0058, 8, cap=False, up_=(0, .34, .94)))
for p, f in WR: part('Wrench', 'wrench', p, f, col=st, bone=hb, ao=False)
# ---- かげり（近くの物でふさがる所を暗く） ----
av, af, k = [], [], 0
for q in PR:
    if q['mat'] in ('hair', 'hairM', 'lens', 'metal', 'wrench', 'eye'): continue
    av.append(q['p']); af += (q['f'] + k).tolist(); k += len(q['p'])
B = BVHTree.FromPolygons([Vector(v) for v in np.vstack(av)], af); dirs = np.array([(math.cos(i * 2.39996) * math.sqrt(1 - ((i + .5) / 28) ** 2), math.sin(i * 2.39996) * math.sqrt(1 - ((i + .5) / 28) ** 2), (i + .5) / 28) for i in range(28)])
def occ(p, n, mx=.16):
    n = np.where(np.isfinite(n) & (np.abs(n).sum(1, keepdims=True) > .01), n, [0, 0, 1.])
    out = np.ones(len(p))
    for i in range(len(p)):
        z = n[i]; x = np.cross(z, (0, 0, 1.) if abs(z[2]) < .9 else (1., 0, 0)); x /= np.linalg.norm(x); y_ = np.cross(z, x); h = 0; o = Vector(p[i] + z * .0025)
        for d in dirs:
            r = B.ray_cast(o, Vector(x * d[0] + y_ * d[1] + z * d[2]), mx)
            if r[0] is not None: h += d[2] * (1 - r[3] / mx)
        out[i] = 1 - h / dirs[:, 2].sum()
    return out
for q in PR:
    if not (q['ao'] or q['mat'] == 'skin'): continue
    a = occ(q['p'], q['n'], .09 if q['mat'] == 'skin' else .16)
    if 'adj' in q:
        for _ in range(3): a = np.array([(a[i] + a[b].mean()) / 2 for i, b in enumerate(q['adj'])])
    q['col'] *= (.22 + .78 * np.maximum(a, .22)[:, None] ** 1.2)
# ---- 書き出し（骨つき・表情つきの glTF を自分で組む） ----
g3 = lambda p: np.c_[p[:, 0], p[:, 2], -p[:, 1]]
MAT = {'skin': (.58, 0), 'eye': (.12, 0), 'cloth': (.88, 0), 'leather': (.52, 0), 'tweed': (.95, 0), 'hair': (.7, 0), 'hairM': (.7, 0), 'boot': (.42, 0), 'metal': (.3, .85), 'wrench': (.3, .9), 'plain': (.55, 0), 'lens': (.04, 0)}
buf = bytearray(); bvs, acc, meshes, nodes, mats = [], [], [], [], []
def addb(a, ct, ty, mm=False, norm=False, tg=None):
    a = np.ascontiguousarray(a); 
    while len(buf) % 4: buf.append(0)
    bv = {'buffer': 0, 'byteOffset': len(buf), 'byteLength': a.nbytes}; buf.extend(a.tobytes()); bvs.append(bv); r = {'bufferView': len(bvs) - 1, 'componentType': ct, 'count': len(a), 'type': ty}
    if mm: r['min'] = a.min(0).tolist(); r['max'] = a.max(0).tolist()
    if norm: r['normalized'] = True
    acc.append(r); return len(acc) - 1
bg = g3(BP); nodes += [{'name': n, 'translation': (bg[i] - (bg[PA[i]] if PA[i] >= 0 else 0)).tolist(), 'children': [j for j in range(13) if PA[j] == i]} for i, n in enumerate(BN)]
for n in nodes:
    if not n['children']: del n['children']
ibm = np.tile(np.eye(4, dtype=np.float32), (13, 1, 1)); ibm[:, 3, :3] = -bg; ib = addb(ibm.reshape(13, 16), 5126, 'MAT4'); mn = list(MO); tris = 0
for m, (ro, me_) in MAT.items():
    qs = [q for q in PR if q['mat'] == m]
    if not qs: continue
    p = np.vstack([q['p'] for q in qs]); n = np.vstack([q['n'] for q in qs]); n = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9); k = 0; ix = []
    for q in qs: ix.append(q['f'] + k); k += len(q['p'])
    ix = np.vstack(ix); tris += len(ix); w = np.vstack([q['w'] for q in qs]); j = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, j, 1); ww /= ww.sum(1, keepdims=True); wi = np.round(ww * 255).astype(int); wi[:, 0] += 255 - wi.sum(1)
    at = {'POSITION': addb(g3(p).astype(np.float32), 5126, 'VEC3', mm=True), 'NORMAL': addb(np.c_[np.round(g3(n) * 127), np.zeros(len(n))].astype(np.int8)[:, :3].copy() if 0 else g3(n).astype(np.float32), 5126, 'VEC3'), 'JOINTS_0': addb(j.astype(np.uint8), 5121, 'VEC4'), 'WEIGHTS_0': addb(wi.astype(np.uint8), 5121, 'VEC4', norm=True)}
    if any(q['uv'] is not None for q in qs): uv = np.vstack([q['uv'] if q['uv'] is not None else np.zeros((len(q['p']), 2)) for q in qs]); at['TEXCOORD_0'] = addb(np.c_[uv[:, 0], 1 - uv[:, 1]].astype(np.float32), 5126, 'VEC2')
    c = np.clip(np.vstack([q['col'] for q in qs]), 0, 1); at['COLOR_0'] = addb((c * 65535).astype(np.uint16) if 0 else np.c_[c, np.ones(len(c))].astype(np.float32) if m == 'x' else np.round(np.c_[np.sqrt(c), np.ones(len(c))] * 255).astype(np.uint8), 5121, 'VEC4', norm=True)   # 平方根で入れて、ゲーム側で2乗して戻す
    pm = {'attributes': at, 'indices': addb(ix.ravel().astype(np.uint16 if len(p) < 65536 else np.uint32), 5123 if len(p) < 65536 else 5125, 'SCALAR'), 'material': len(mats)}; me = {'name': m, 'primitives': [pm]}
    if any(q['mor'] for q in qs): pm['targets'] = [{'POSITION': addb(g3(np.vstack([q['mor'][k] if q['mor'] else np.zeros((len(q['p']), 3)) for q in qs])).astype(np.float32), 5126, 'VEC3', mm=True)} for k in mn]; me['extras'] = {'targetNames': mn}; me['weights'] = [0] * len(mn)
    mats.append({'name': m, 'pbrMetallicRoughness': {'baseColorFactor': [1, 1, 1, .1 if m == 'lens' else 1], 'metallicFactor': me_, 'roughnessFactor': ro}, 'doubleSided': m in ('hair', 'hairM'), **({'alphaMode': 'BLEND'} if m == 'lens' else {})}); meshes.append(me); nodes.append({'name': 'M_' + m, 'mesh': len(meshes) - 1, 'skin': 0}); print(m, len(p), len(ix))
def uri(im, q=88, fmt='JPEG'): b = io.BytesIO(); im.save(b, fmt, **({'quality': q} if fmt == 'JPEG' else {})); return f'data:image/{fmt.lower()};base64,' + base64.b64encode(b.getvalue()).decode()
tex = {'skin': uri(Image.open(HERE + '/skin_c.png'), 88), 'skinN': uri(Image.open(HERE + '/skin_n.png'), 86)}
e = np.zeros((256, 256, 3)); yy, xx = np.mgrid[0:256, 0:256]; d = np.hypot(xx - 127.5, yy - 127.5) / 125; an = np.arctan2(yy - 127.5, xx - 127.5); ir = math.asin(.0056 / .0139) / (math.pi * .62) ; t = d / ir; scl = np.array([244, 236, 226.]) * np.ones((256, 256, 3)); scl *= (1 - .25 * ss((d - .36) / .35))[..., None]; vein = ss((d - .3) / .3)[..., None] * .25; scl = scl * (1 - vein) + np.array([196, 130, 112]) * vein
fib = .5 + .5 * np.sin(an * 61 + 3 * np.sin(an * 7)); iri = (np.array([72, 44, 26]) * (1 - .4 * t[..., None].clip(0, 1)) + np.array([52, 30, 14]) * (fib * np.clip(1 - abs(t - .62) / .35, 0, 1))[..., None]); iri *= (1 - .65 * ss((t - .78) / .2))[..., None]; iri *= ss((t - .32) / .08)[..., None]
k = ss((1.03 - t) / .09)[..., None]; e = scl * (1 - k) + iri * k; hl = np.exp(-(((xx - 139) ** 2 + (yy - 113) ** 2) / 14.)); e = e * (1 - hl[..., None]) + 250 * hl[..., None]; tex['eye'] = uri(Image.fromarray(np.clip(e, 0, 255).astype(np.uint8)), 90)
N = 256; y, x = np.mgrid[0:N, 0:N]
def tile(a, amp): a = a - a.mean(); return uri(Image.fromarray(np.clip(225 + amp * a, 0, 255).astype(np.uint8)), 82)
def pn(sd, sg_): r = np.random.RandomState(sd).rand(N, N); f_ = np.fft.fft2(r); k = np.hypot(*np.meshgrid(np.fft.fftfreq(N), np.fft.fftfreq(N))); a = np.real(np.fft.ifft2(f_ * np.exp(-(k * sg_) ** 2))); return (a - a.mean()) / a.std()
tex['cloth'] = tile(.6 * np.sin(2 * np.pi * (x + y) / 4) + .5 * pn(1, 2) + .55 * pn(2, 60), 13); tex['leather'] = tile(np.abs(pn(3, 14)) ** .6 * 1.6 + .5 * pn(4, 80) + .35 * pn(8, 3), 17); hb_ = np.where((x // 16) % 2 == 0, x + y, y - x); tex['tweed'] = tile(1.0 * np.sign(np.sin(2 * np.pi * hb_ / 8)) + 1.0 * pn(5, 3) + .5 * pn(6, 40), 20)
J_ = {'asset': {'version': '2.0', 'generator': 'genzo'}, 'scene': 0, 'scenes': [{'nodes': [0] + list(range(13, len(nodes))), 'extras': {'tex': tex}}], 'nodes': nodes, 'skins': [{'joints': list(range(13)), 'inverseBindMatrices': ib, 'skeleton': 0}], 'materials': mats, 'meshes': meshes, 'accessors': acc, 'bufferViews': bvs, 'buffers': [{'byteLength': len(buf), 'uri': 'data:application/octet-stream;base64,' + base64.b64encode(bytes(buf)).decode()}]}
json.dump(J_, open(OUT, 'w'), separators=(',', ':')); print('OUT', os.path.getsize(OUT) / 1e6, 'MB tris', tris, 'tex', {k: len(v) // 1000 for k, v in tex.items()}, 'height', max(q['p'][:, 2].max() for q in PR)); print({n: bg[i].round(3).tolist() for i, n in enumerate(BN)})
