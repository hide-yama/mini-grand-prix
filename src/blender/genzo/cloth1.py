# つなぎ：体に沿う型を少し大きめに作り、腕を下ろす動きのなかで布の計算をして、本物のしわを出す
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); import bpy, bmesh, numpy as np, mhbody as mh, pose, math
exec(open(HERE + '/cfg.py').read())
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene
V, VT, F, FT, G = mh.build(None, **SHAPE); P = pose.Z(V); a0, a1 = mh.rng('helper-tights')
KEYS = [0, .2, .4, .6, .8, 1]; J, R, T = pose.solve(P, 1); z0 = pose.skin(P, R, T)[:13380, 2].min()
QS = []
for k in KEYS: J, R, T = pose.solve(P, k); q = pose.skin(P, R, T); q[:, 2] -= z0; QS.append(q)
def sub(P0, faces):   # 1回の細分（各キーで同じつながりになるように自前で）
    E = {}; n = len(P0[0]); out = [list(p) for p in P0]; nf = []; cnt = [n]; W = []
    def mid(ix):
        k = tuple(sorted(ix))
        if k not in E:
            E[k] = cnt[0]; cnt[0] += 1; W.append(k)
        return E[k]
    for f in faces:
        c = mid(f); m = [mid((f[i], f[(i + 1) % len(f)])) for i in range(len(f))]
        for i in range(len(f)): nf.append((f[i], m[i], c, m[i - 1]))
    return [np.vstack([p, np.array([p[list(k)].mean(0) for k in W])]) for p in P0], nf, W
# 体（ぶつかる相手）
bf = [f for f, g in zip(F, G) if g == 'body']
b = bpy.data.meshes.new('b'); b.from_pydata(QS[0][:13380].tolist(), [], bf); bo = bpy.data.objects.new('b', b); S.collection.objects.link(bo)
tf = [tuple(i - a0 for i in f) for f, g in zip(F, G) if g == 'helper-tights']; TP = [q[a0:a1] for q in QS]
el = {s: J['lowerarm01' + s] for s in ('.L', '.R')}; wr = {s: J['wrist' + s][0] for s in ('.L', '.R')}
rest = P[a0:a1]; cut = np.zeros(len(rest), bool); cufft = np.full(len(rest), -9.)
for s, sg in (('.L', 1), ('.R', -1)):
    e = J['lowerarm01' + s][0]; d = wr[s] - e; t = ((rest - e) @ d) / (d @ d); m = rest[:, 0] * sg > e[0] * sg - .06; cufft[m] = t[m]
cut = cufft > .42; an = J['foot.L'][0][2]; cut |= rest[:, 2] < an + .012
tf = [f for f in tf if not all(cut[i] for i in f)]
TP2, tf2, W1 = sub(TP, tf)
if len(sys.argv) > 1 and sys.argv[1] == '2': TP2, tf2, _ = sub(TP2, tf2)
used = sorted({i for f in tf2 for i in f}); mp = {v: i for i, v in enumerate(used)}; tf2 = [tuple(mp[i] for i in f) for f in tf2]; TP2 = [t[used] for t in TP2]
def normals(p, faces):
    f = np.array(faces); n = np.cross(p[f[:, 2]] - p[f[:, 0]], p[f[:, 3]] - p[f[:, 1]]); N = np.zeros_like(p)
    for i in range(4): np.add.at(N, f[:, i], n)
    return N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
nz = TP2[-1][:, 2]; GP = []
for p in TP2:
    n = normals(p, tf2); off = .013 + .012 * np.clip((.8 - nz) / .5, 0, 1) + .010 * np.exp(-((nz - .92) / .12) ** 2); GP.append(p + n * off[:, None])
g = bpy.data.meshes.new('g'); g.from_pydata(GP[0].tolist(), [], tf2); go = bpy.data.objects.new('g', g); S.collection.objects.link(go)
FR = 40
for o, L in ((bo, [q[:13380] for q in QS]), (go, GP)):
    o.shape_key_add(name='Basis')
    for i in range(1, len(KEYS)):
        k = o.shape_key_add(name=f'k{i}'); k.data.foreach_set('co', L[i].ravel()); 
        for j in range(len(KEYS)): k.value = 1. if j == i else 0.; k.keyframe_insert('value', frame=1 + j * FR / (len(KEYS) - 1))
bo.modifiers.new('c', 'COLLISION'); bo.collision.thickness_outer = .004; bo.collision.cloth_friction = 12
# 縁はとめる・全体も弱く形を保つ
be = {}; 
for f in tf2:
    for i in range(4): k = tuple(sorted((f[i], f[(i + 1) % 4]))); be[k] = be.get(k, 0) + 1
edge = {i for k, c in be.items() if c == 1 for i in k}
vg = go.vertex_groups.new(name='pin'); w = np.full(len(used), .012)
for i in edge: w[i] = .85
for i, x in enumerate(w): vg.add([i], float(x), 'REPLACE')
c = go.modifiers.new('cl', 'CLOTH'); s = c.settings; s.quality = 7; s.mass = .35; s.tension_stiffness = 22; s.compression_stiffness = 22; s.shear_stiffness = 8; s.bending_stiffness = .35; s.vertex_group_mass = 'pin'; s.pin_stiffness = 1.; s.air_damping = 2
s.use_dynamic_mesh = False; cs = c.collision_settings; cs.collision_quality = 3; cs.distance_min = .004; cs.use_self_collision = False; cs.self_distance_min = .003; cs.self_friction = 5
END = FR + 26; c.point_cache.frame_start = 1; c.point_cache.frame_end = END; S.frame_end = END
for f in range(1, END + 1):
    S.frame_set(f); dg = bpy.context.evaluated_depsgraph_get()
    print(f, flush=True)
    if f in (1, END): m = go.evaluated_get(dg).to_mesh(); X = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', X); X = X.reshape(-1, 3); print('frame', f, X.min(0), X.max(0), flush=True)
np.savez(HERE + '/cloth1.npz', P=X, F=np.array(tf2), G0=GP[-1], used=np.array(used), edge=np.array(sorted(edge)), z0=z0)
print('verts', len(X), 'faces', len(tf2), 'nan', np.isnan(X).any(), 'move', np.abs(X - GP[-1]).max())
