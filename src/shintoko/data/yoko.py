"""団地の棟の横（妻かべ）と、横を通るコンクリートの道の間の空き地をなくす（12/27 ひでさん「このようなスペースはない」）。
写真から大まかに置いた道（CONC）を、左右の棟の横の壁のまん中へ寄せて幅 W にし、残ったすき間は棟を道の方へのばして、壁から道まで VERGE にする。
使い方：python3 yoko.py [--write]。2回目からは何も変わらない。"""
import json, math, os, sys
P = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'town.json')
W, VERGE, MAXE = 6.4, .7, 7.5; raw = open(P).read(); d = json.loads(raw); RI = [400, 401, 402, 403]
T = [b for b in d['b'] if b[0] in 'TM']
def ax(b): a = b[5] + math.pi if math.cos(b[5]) < 0 else b[5]; return math.cos(a), math.sin(a)
def ends(b): c, s = ax(b); return [(k, b[1] + k * c * b[3] / 2, b[2] + k * s * b[3] / 2) for k in (-1, 1)]
def proj(L, x, z):   # 道にそった長さ s と、横の離れ（右が＋）、道の向き
    best = None; acc = 0
    for p, q in zip(L, L[1:]):
        dx, dz = q[0] - p[0], q[1] - p[1]; l = math.hypot(dx, dz); t = max(0, min(1, ((x - p[0]) * dx + (z - p[1]) * dz) / l / l)); X, Z = p[0] + dx * t, p[1] + dz * t; h = math.hypot(x - X, z - Z)
        if best is None or h < best[0]: best = (h, acc + t * l, ((x - p[0]) * -dz + (z - p[1]) * dx) / l, dx / l, dz / l, 0 < t < 1)
        acc += l
    return best
def at(L, s):
    for p, q in zip(L, L[1:]):
        l = math.hypot(q[0] - p[0], q[1] - p[1])
        if s <= l or q is L[-1]: t = s / l; return p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / l, (q[1] - p[1]) / l
        s -= l
def facing(L):   # この道に横の壁を向けている棟の端
    o = []
    for b in T:
        c, s = ax(b); e = min(((proj(L, x, z), k, x, z) for k, x, z in ends(b)), key=lambda q: q[0][0]); h, S, off, dx, dz, ok = e[0]
        if not ok or h > 17 or abs(c * -dz + s * dx) < .9: continue
        if any(t is not b and abs((x := t[1] - (e[2] + at(L, S)[0]) / 2) * ax(t)[0] + (z := t[2] - (e[3] + at(L, S)[1]) / 2) * ax(t)[1]) < t[3] / 2 and abs(-x * ax(t)[1] + z * ax(t)[0]) < t[4] / 2 for t in T): continue
        o.append((b, e[1], S, off))
    return o
for ri in RI:
    r = d['roads'][ri]; assert r[0] == 'c', r
    if r[1] == W: print(ri, 'すみ'); continue
    L = r[2]; F = facing(L); N = []
    tot = sum(math.hypot(q[0] - p[0], q[1] - p[1]) for p, q in zip(L, L[1:]))
    for S in sorted({round(f[2]) for f in F}):
        g = {}
        for sg in (-1, 1):
            q = sorted((abs(f[2] - S), abs(f[3])) for f in F if f[3] * sg > 0 and abs(f[2] - S) < 13); g[sg] = q[0][1] if q else None
        if g[1] and g[-1]: N.append((S, (g[1] - g[-1]) / 2))
        else: sg = 1 if g[1] else -1; N.append((S, sg * max(-6, min(6, g[sg] - W / 2 - VERGE - 3.5))))
    M = [(S, sum(c * (1 - abs(S - t) / 30) for t, c in N if abs(S - t) < 30) / sum(1 - abs(S - t) / 30 for t, c in N if abs(S - t) < 30)) for S, c in N]
    new = [L[0]] if M[0][0] > 12 else []
    last = -99
    for S, c in M:
        if S - last < 14 and S is not M[-1][0]: continue
        last = S; x, z, dx, dz = at(L, S); new.append([round(x - dz * c, 1), round(z + dx * c, 1)])
    if M[-1][0] < tot - 12: x, z, dx, dz = at(L, tot); new.append(L[-1])
    r[1] = W; r[2] = new; G = []
    for b, k, S, off in F:
        c, s = ax(b); x, z = b[1] + k * c * b[3] / 2, b[2] + k * s * b[3] / 2; h, S2, o2, dx, dz, ok = proj(new, x, z); cs = abs(c * -dz + s * dx); e = (abs(o2) - W / 2 - VERGE) / cs - b[4] / 2 * math.sqrt(max(0, 1 - cs * cs)) / cs
        E = max(-6, min(MAXE, e)); b[3] = round(b[3] + E, 1); b[1] = round(b[1] + k * c * E / 2, 1); b[2] = round(b[2] + k * s * E / 2, 1); G.append((round(E, 1), round(e - E, 1)))
    print(ri, 'のばした長さ/のこり', G); print('  道', new)
if '--write' in sys.argv: open(P, 'w').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
