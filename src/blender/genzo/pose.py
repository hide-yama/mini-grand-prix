# 立ち姿：骨の回転を決めて体を動かす（年配らしく少し背中を丸め、腕と指は力を抜く）
import json, numpy as np, mhbody as mh
AX = {'x': 0, 'y': 1, 'z': 2}
def rot(ax, deg):
    a = np.asarray(ax, float); a = a / np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def align(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); s = np.linalg.norm(v)
    return np.eye(3) if s < 1e-8 else rot(v, np.degrees(np.arctan2(s, a @ b)))
def Z(V): return np.c_[V[:, 0], -V[:, 2], V[:, 1]] * .1     # Blender の向き（前は -Y、上は +Z）
rig = json.load(open(mh.M + 'rigs/standard/rig.default.json')); rig = rig.get('bones', rig)
WT = json.load(open(mh.M + 'rigs/standard/weights.default.json'))['weights']
GR = json.load(open(mh.M + 'mesh_metadata/basemesh_vertex_groups.json'))
def joints(P):
    def pt(e):
        if e['strategy'] == 'CUBE': a, b = GR[e['cube_name']][0]; return P[a:b + 1].mean(0)
        if e['strategy'] == 'VERTEX': return P[e['vertex_index']]
        if e['strategy'] == 'MEAN': return P[e['vertex_indices']].mean(0)
        raise ValueError(e['strategy'])
    return {k: (pt(b['head']), pt(b['tail'])) for k, b in rig.items()}
ORDER = []
def _o(k):
    if k in ORDER: return
    p = rig[k]['parent']
    if p: _o(p)
    ORDER.append(k)
for k in rig: _o(k)
def solve(P, amt=1.):
    """各骨の (回転, 移動)。amt=0 で元の姿勢、1 で立ち姿"""
    J = joints(P); R = {}; Tt = {}
    def cur(k):   # 親を動かしたあとの向き
        p = rig[k]['parent']; return R[p] if p else np.eye(3)
    for k in ORDER:
        h, t = J[k]; p = rig[k]['parent']; Rp = R[p] if p else np.eye(3); Tp = Tt[p] if p else np.zeros(3)
        D = np.eye(3); s = 1 if k.endswith('.L') else -1; b = k[:-2] if k[-2:] in ('.L', '.R') else k
        d = Rp @ (t - h)
        if b in ('spine04', 'spine03', 'spine02'): D = rot((1, 0, 0), 2.6 * amt)
        elif b == 'spine01': D = rot((1, 0, 0), 3.5 * amt)
        elif b == 'neck01': D = rot((1, 0, 0), 3 * amt)
        elif b == 'neck02': D = rot((1, 0, 0), -2 * amt)
        elif b == 'neck03': D = rot((1, 0, 0), -4 * amt)
        elif b == 'head': D = rot((1, 0, 0), -6 * amt)
        elif b == 'shoulder01': D = rot((0, 1, 0), s * 6 * amt)
        elif b == 'upperarm01':
            A = J['upperarm01' + k[-2:]][0]; E = J['lowerarm01' + k[-2:]][0]; a = Rp @ (E - A); D = align(a, (1 - amt) * a / np.linalg.norm(a) + amt * np.array([s * .2, .05, -1.]))
        elif b == 'lowerarm01':
            W = J['wrist' + k[-2:]][0]; a = Rp @ (W - h); D = align(a, (1 - amt) * a / np.linalg.norm(a) + amt * np.array([s * (.02), -.42, -1.]))
        elif b == 'lowerarm02': D = rot(d, s * 24 * amt)
        elif b == 'wrist': D = rot(d, s * 22 * amt) @ rot((1, 0, 0), 8 * amt)
        elif b[:6] == 'finger' and b[6] != '1':
            f, n = int(b[6]), int(b[8]); kn = J[f'finger5-1{k[-2:]}'][0] - J[f'finger2-1{k[-2:]}'][0]; ax = Rp @ kn     # こぶしの並びを軸に曲げる
            D = rot(ax, -s * -(-4 + 3 * f if n == 1 else 14 + 3 * f if n == 2 else 10) * amt)
        elif b[:7] == 'finger1' and b[8] != '1': 
            kn = J[f'finger5-1{k[-2:]}'][0] - J[f'finger2-1{k[-2:]}'][0]; D = rot(Rp @ kn, s * 6 * amt)
        elif b == 'upperleg01': D = rot((0, 1, 0), s * (5 if s > 0 else 6) * amt)
        elif b == 'foot': D = rot((0, 0, 1), s * 7 * amt)
        R[k] = D @ Rp; hw = Rp @ h + Tp; Tt[k] = hw - R[k] @ h
    return J, R, Tt
WM = None
def skin(P, R, Tt):
    global WM
    if WM is None:
        WM = {k: (np.array([int(i) for i, _ in v]), np.array([w for _, w in v])) for k, v in WT.items() if len(v)}
    out = np.zeros_like(P); s = np.zeros(len(P))
    for k, (ix, w) in WM.items(): out[ix] += w[:, None] * (P[ix] @ R[k].T + Tt[k]); s[ix] += w
    o = s > 1e-6; out[o] /= s[o, None]; out[~o] = P[~o]; return out
