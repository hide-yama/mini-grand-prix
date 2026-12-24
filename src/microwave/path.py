# 電子レンジの道すじを作って course.txt に書く：python3 src/microwave/path.py（道の形を変えるときだけ）
# 座標：x＝調理台の左右、z＝手前が＋、y＝高さ。車4m＝0.75cm（1m＝約5.3mm）。回転皿の中心 (0,-98)、フライパンの中心 (-600,0)
import math, pathlib
C = []; mark = {}   # mark＝道のりの目じるし（名前: 点の番号）
def p(x, z, y=0): C.append((round(x, 1), round(z, 1), round(y, 1)))
def M(k): mark[k] = len(C) - (0 if k in ('ld1',) else 1)
def arc(cx, cz, r0, r1, a0, a1, y0, y1, st=20):   # 角度は上から見て反時計回り（0＝右）
    n = max(2, round(abs(a1 - a0) / st))
    for k in range(n + 1):
        t = k / n; a = math.radians(a0 + (a1 - a0) * t); r = r0 + (r1 - r0) * t; p(cx + r * math.cos(a), cz - r * math.sin(a), y0 + (y1 - y0) * t)
# 調理台：右のはしから左へ、びんや卵の間をぬう
for q in [(700, 40), (640, 40), (580, 44), (520, 70), (460, 112), (400, 128), (340, 104), (285, 82), (240, 88), (195, 100)]: p(*q)
# まな板の坂 → 前に開いたドア → 庫内
M('rp'); p(150, 100, 9); arc(139, 40, 60, 60, 262, 188, 13, 20, 24); M('dr'); p(79, 8, 22); M('cv'); p(79, -45, 24); M('gl')
arc(0, -98, 79, 79, 0, 312, 24, 24); M('j1')
# マイクロ波のわにのって、耳をとびこえてチーズへ
p(66, -62, 28); p(65, -98, 32); M('ld1'); arc(0, -98, 53, 42, 25, 145, 34, 34); arc(0, -98, 42, 42, 165, 540, 34, 34); M('br')
# のびるチーズの橋 → 持ち上がったピース
for q in [(-42, -72, 38), (-43, -30, 50), (-48, 15, 61), (-64, 60, 73), (-98, 98, 86), (-140, 116, 96), (-185, 120, 102)]: p(*q)
M('pe'); p(-235, 120, 104); M('j2')
# 食パンの上 → フライパンへ飛びこむ
p(-300, 117, 64); M('ld2'); p(-360, 112, 64); p(-420, 100, 64); p(-455, 92, 64); M('j3'); p(-545, 76, 20); M('ld3')
arc(-600, 0, 74, 74, -100, -632, 20, 20)
for q in [(-572, -62, 20), (-553, -36, 20), (-549, 0, 20), (-553, 34, 20)]: p(*q)
M('j4'); p(-556, 90, 48); p(-553, 140, 58); M('ld4'); p(-548, 190, 62); p(-544, 236, 64); M('j5')
# 食卓へ大ジャンプ → チェックのクロスを走って、いただきます
p(-540, 350, -40); M('ld5')
for q in [(-535, 410, -40), (-505, 470, -40), (-450, 502, -40), (-385, 500, -40), (-325, 470, -40), (-265, 448, -40), (-205, 462, -40), (-155, 505, -40), (-95, 540, -40), (-30, 545, -40), (40, 540, -40), (110, 540, -40), (180, 540, -40)]: p(*q)
# ここから先は見えないつなぎの道
for q in [(300, 560, -200), (600, 620, -300), (900, 500, -300), (980, 260, -200), (900, 90, -60), (800, 44, 0)]: p(*q)

def cr(P, sub=12):   # centripetal Catmull-Rom（three.js と同じ）
    out = []; n = len(P)
    for i in range(n):
        a, b, c, d = P[i - 1], P[i], P[(i + 1) % n], P[(i + 2) % n]; D = lambda u, v: max(1e-4, math.dist(u, v)) ** .5; t0, t1, t2 = D(a, b), D(b, c), D(c, d)
        for s in range(sub):
            t = s / sub; o = []
            for k in range(3):
                m1 = ((b[k] - a[k]) / t0 - (c[k] - a[k]) / (t0 + t1) + (c[k] - b[k]) / t1) * t1; m2 = ((c[k] - b[k]) / t1 - (d[k] - b[k]) / (t1 + t2) + (d[k] - c[k]) / t2) * t1
                o.append(b[k] + m1 * t + (-3 * b[k] + 3 * c[k] - 2 * m1 - m2) * t * t + (2 * b[k] - 2 * c[k] + m1 + m2) * t ** 3)
            out.append(tuple(o))
    return out
Q = cr(C); L = [0]
for k in range(1, len(Q) + 1): L.append(L[-1] + math.dist(Q[k - 1], Q[k % len(Q)]))
def at(x, z): k = min(range(int(len(Q) * .9)), key=lambda i: (Q[i][0] - x) ** 2 + (Q[i][1] - z) ** 2); return L[k]
fin = at(110, 540) / L[-1]
if __name__ == '__main__':
    print('全長', round(L[-1]), 'ゴールまで', round(at(110, 540)), 'SEG', round(L[-1] / 1200, 2), 'oneway', round(fin, 4))
    n = len(Q); S = [Q[min(range(n), key=lambda i, d=d: abs(L[i] - d))] for d in range(0, int(at(110, 540)), 12)]
    for k in range(1, len(S) - 1):
        a, b, c = S[k - 1], S[k], S[k + 1]; u = math.atan2(b[1] - a[1], b[0] - a[0]); v = math.atan2(c[1] - b[1], c[0] - b[0]); w = abs((v - u + math.pi) % (2 * math.pi) - math.pi)
        if w > 12 / 42: print('急カーブ d', k * 12, [round(t) for t in b], '半径', round(12 / w))
    mk = ', '.join('%s: [%.4f, %g, %g]' % (k, L[v * 12] / L[-1], C[v][0], C[v][1]) for k, v in mark.items()); print(mk)
    ctrl = ','.join('[%s]' % ','.join(('%g' % t) for t in q) for q in C)
    s = """  {id: 'microwave', name: '電子レンジ', oneway: %.4f, boxAt: [.05, .165, .42, .60], live: true, jumpAssist: true, desc: '夜のキッチンで、ピザをチンする一本道。前に開いたドアをのぼって電子レンジの中へ。まわる皿で加速して、マイクロ波にのってピザへジャンプ、ふくらむチーズでまたジャンプ。「チン！」でドアが開いたら、びよーんとのびたチーズの橋をすべって外へ。フライパンのポップコーンにはじき飛ばされて、食卓で「いただきます」', autumn: 0, stage: 'microwave', baked: true, sigs: [],
   look: {bare: true, glow: [.5, .42, .3], dir: [.26, .84, .48], sc: [1, .90, .76], si: 2.1, hc: [.74, .74, .80], hg: [.48, .38, .28], hi: .80, f: [.20, .15, .12, .0004], z: [.20, .18, .20], m: [.50, .44, .40], h: [.95, .80, .62]},
   jumps: [], mk: {%s},
   ctrl: [%s]},
""" % (fin, mk, ctrl)
    (pathlib.Path(__file__).parent / 'course.txt').write_text(s, encoding='utf-8')
