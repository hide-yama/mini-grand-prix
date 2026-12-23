# 街のデータ（実寸・1m＝1）。OpenStreetMap＋昔の団地 → town.json（python3 -I town.py）
import json, math, pathlib, random, sys
import numpy as np
D = pathlib.Path(__file__).parent; sys.path.insert(0, str(D)); import danchi
X0, X1, Z0, Z1 = -985, 75, -545, 400
def area(p): return abs(sum(p[i-1][0]*p[i][1]-p[i][0]*p[i-1][1] for i in range(len(p))))/2
def inside(p, x, z):
    k = False
    for i in range(len(p)):
        a, b = p[i-1], p[i]
        if (a[1] > z) != (b[1] > z) and x < (b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]: k = not k
    return k
def obb(p):
    best = None
    for i in range(len(p)):
        a, b = p[i-1], p[i]; L = math.hypot(b[0]-a[0], b[1]-a[1])
        if L < .5: continue
        c, s = (b[0]-a[0])/L, (b[1]-a[1])/L; u = [x*c+z*s for x, z in p]; v = [-x*s+z*c for x, z in p]; w, d = max(u)-min(u), max(v)-min(v)
        if best is None or w*d < best[0]: mu, mv = (max(u)+min(u))/2, (max(v)+min(v))/2; best = (w*d, mu*c-mv*s, mu*s+mv*c, w, d, math.atan2(s, c))
    return best[1:]
W = []; N = []
for f in ('osm_raw.json', 'osm_west.json', 'osm_nw.json'):
    o = json.load(open(D/f)); W += [(t, p) for t, p in o['w']]+[({'building': 'yes'}, p) for p in o.get('b', [])]; N += o.get('n', [])
# 昔の団地の中のコンクリートの道（航空写真から）
CONC = [[(-452,-62),(-400,3),(-352,60),(-292,143)], [(-330,-66),(-312,-45),(-268,15),(-204,101),(-150,190),(-128,224)], [(-727,-180),(-726,-75),(-707,-24)], [(-797,-176),(-796,-20),(-788,20)]]
PATHS = []
WID = {'primary': 9.5, 'trunk': 11, 'tertiary': 8.5, 'unclassified': 5.6, 'residential': 4.4, 'service': 3.2, 'pedestrian': 3, 'footway': 1.8, 'path': 1.6}
roads = []; seen = set(); T = lambda f: [(f[i], f[i+1]) for i in range(0, len(f), 2)]
inb = lambda x, z, m=0: X0-m < x < X1+m and Z0-m < z < Z1+m
dz = danchi.Z
for t, f in W:
    h = t.get('highway'); p = T(f)
    if h not in WID or len(p) < 2 or not any(inb(*q) for q in p): continue
    k = (len(p), round(p[0][0]), round(p[0][1]), round(p[-1][0]))
    if k in seen: continue
    seen.add(k); m = p[len(p)//2]
    if h in ('service', 'footway', 'path', 'pedestrian', 'residential') and any(inside(z, *m) for z in dz) and t.get('name') != '並木線':
        if not (h == 'residential' and (m[0] < -640 or m[0] < -345)): continue   # 今のマンションの中の通路は使わない
    kd = h[0] if h != 'path' else 'f'; ky = lambda q: abs((q[1]-268)*376+(q[0]+447)*282)/470   # けやき並木通り（中央公園〜駅前）までの距離
    if h == 'pedestrian': kd = 'w'
    if h == 'tertiary' and ('並木' in t.get('name', '') or all(ky(q) < 14 and -455 < q[0] < -60 for q in p)): kd = 'k'
    roads.append([kd, WID[h], p])
for p in CONC: roads.append(['c', 5.2, p])
for r in roads:   # 緑町1丁目・4丁目の団地ぞいの道も、昔はコンクリート
    m = r[2][len(r[2])//2]
    if r[0] == 'r' and (-480 < m[0] < -340 and 50 < m[1] < 180 or -665 < m[0] < -650 and -190 < m[1] < -30): r[0] = 'c'; r[1] = 5.2
segs = [(a, b, r[1]/2, r[0]) for r in roads if r[0] not in 'fsw' for a, b in zip(r[2], r[2][1:])]
SA = np.array([s[0] for s in segs]); SB = np.array([s[1] for s in segs]); SW = np.array([s[2] for s in segs]); SK = [s[3] for s in segs]
def rdist(x, z):   # 道のふちまでの距離, 道の上の点, 種類
    d = SB-SA; t = np.clip(((x-SA[:, 0])*d[:, 0]+(z-SA[:, 1])*d[:, 1])/np.maximum((d**2).sum(1), 1e-6), 0, 1); q = SA+d*t[:, None]; e = np.hypot(q[:, 0]-x, q[:, 1]-z)-SW; i = e.argmin(); return e[i], q[i], SK[i]
rnd = random.Random(7); out = []; sp = {}; cells = set(); star = [(x, z) for x, z, a in danchi.STAR]
rows = []
for L, zone in ((danchi.A, 0), (danchi.B, 1)):
    for x, z, w, d, a in L:
        if any(math.hypot(x-e[1], z-e[2]) < 7 for e in rows) or any(math.hypot(x-s[0], z-s[1]) < 15 for s in star): continue
        mid = zone == 0 and d > 9.35 and x > -300
        # 道に出ているぶんは縮める
        for _ in range(6):
            bad = [s for s in (-1, 1) if rdist(x+s*w/2*math.cos(a), z+s*w/2*math.sin(a))[0] < 1.2]
            if not bad: break
            for s in bad: w -= 1.2; x -= s*.6*math.cos(a); z -= s*.6*math.sin(a)
        if w < 10: continue
        rows.append(['M' if mid else 'T', x, z, w, d, a, 4 if mid else 2])
out += rows
for x, z, a in danchi.STAR: out.append(['Y', x, z, 17, 17, a, 5])
bx = []
for t, f in W:
    if not t.get('building'): continue
    p = T(f)
    if len(p) < 4: continue
    if p[0] == p[-1]: p = p[:-1]
    if len(p) < 3: continue
    A = area(p)
    if A < 9: continue
    cx, cz, w, d, a = obb(p); nm = t.get('name', '')
    if not inb(cx, cz, 0): continue
    if any((round(cx/2)+i, round(cz/2)+j) in cells for i in (0,) for j in (0,)): continue
    for i in (-1, 0, 1):
        for j in (-1, 0, 1): cells.add((round(cx/2)+i, round(cz/2)+j))
    if any(inside(z_, cx, cz) for z_ in dz) or nm == '新所沢駅': continue
    if nm == '西友' and cx > -200: sp['seiyu'] = [round(v, 2) for v in (cx, cz, w, d, a)]; continue
    if A > 3000 and -110 < cx < -60 and 90 < cz < 160: sp['parco'] = [[round(x, 1), round(z, 1)] for x, z in p]; continue
    lv = int(float(t.get('building:levels') or 0)); b = t['building']; sch = '中学校' in nm or b == 'school' or (-560 < cx < -400 and 45 < cz < 205 and A > 500)
    rd, rq, rk = rdist(cx, cz); main = rk in 'pt'
    if sch: k = 'G'; lv = 4 if cz < -300 else 3
    elif -480 < cx < -340 and -350 < cz < -270 and A > 700: k = 'A'; lv = 9
    elif b == 'apartments' or (A > 480 and max(w/max(d, 1), d/max(w, 1)) > 1.8) or lv >= 5: k = 'A'; lv = lv or (4 if A < 520 else 7 if cx > -200 or cz < -200 else 5)
    elif A > 300: k = 'O'; lv = lv or 3
    elif A > 150 or (main and rd < 16 and A > 55 and (cx > -430 or cz < -20)): k = 'S'; lv = lv or rnd.choice([2, 2, 3, 3, 4])
    elif A < 34: k = 'K'; lv = 1      # 物置・車庫
    else: k = 'H'; lv = 2
    if cx < -350 and A > 3000 and cz > 0: k, lv = 'O', 2
    if -110 < cx < -100 and -25 < cz < -15: lv = 15
    e = [k, cx, cz, w, d, a, lv]
    if A/(w*d) < .80 and A > 300: e.append([[round(x, 1), round(z, 1)] for x, z in p])
    elif A/(w*d) < .9: g = math.sqrt(A/(w*d)); e[3] *= g; e[4] *= g
    out.append(e)
R = lambda v: round(v, 1)
shops = []; used = set(); sn = set()
for t, p in N:
    nm = t.get('name', ''); kd = [t.get(k, '') for k in ('k', 'shop', 'amenity', 'highway')]
    if not nm or nm in sn or any(k in ('bus_stop', 'traffic_signals', 'parking', 'bicycle_rental', 'school', 'kindergarten', 'community_centre', 'nursing_home') for k in kd) or not any(kd): continue
    best = None
    for i, e in enumerate(out):
        if e[0] not in 'SOAH' or i in used or math.hypot(e[1]-p[0], e[2]-p[1]) > 34: continue
        c, s_ = math.cos(e[5]), math.sin(e[5])
        for nx, nz, wd, dp in ((c, s_, e[4], e[3]), (-c, -s_, e[4], e[3]), (-s_, c, e[3], e[4]), (s_, -c, e[3], e[4])):
            x, z = e[1]+nx*dp/2, e[2]+nz*dp/2; rd, q, _ = rdist(x, z); l = math.hypot(q[0]-x, q[1]-z) or 1
            if ((q[0]-x)*nx+(q[1]-z)*nz)/l < .6 or rd > 16: continue
            v = math.hypot(x-p[0], z-p[1])+rd*.3
            if best is None or v < best[0]: best = (v, i, x, z, nx, nz, wd)
    if best is None or best[0] > 30: continue
    sn.add(nm); used.add(best[1]); e = out[best[1]]
    if e[0] == 'H': e[0] = 'S'
    shops.append([nm]+[round(float(v), 2) for v in best[2:]])
print('お店', len(shops), [s[0] for s in shops])
NEW = {'ワイモバイル', 'QBハウス', 'エミオ新所沢', '串カツ田中', 'BRASE', 'MOCOMOCO', 'Asian Dining Indo Bar KASIKA', 'イザカヤTOMBO 新所沢本店', 'ウェルパーク', 'マツモトキヨシ', 'ドラッグエース 新所沢店', 'Big-A', 'オオグシ 加哩堂', "Yu's-kitchen", 'ブックファースト', '三井住友銀行', 'みずほ銀行 新所沢支店', '埼玉りそな銀行 新所沢支店', '松屋', 'ラジャ・レストラン', 'ビスミラーレストラン', 'リサイクルショップくるくる', 'TBK', 'K.sports', 'ローソン', 'ルミアン', '魚民', 'や台ずし', '楽習カレッジ'}
OLD = ['だがし', '文房具', 'おもちゃ', 'レコード', '八百屋', '魚屋', '肉のコロッケ', '本', 'そろばん塾', '書道教室', 'カメラ・DPE', '時計・めがね', '酒・たばこ', '自転車', '電気店', 'ふとん店', '喫茶', 'おにぎり', '薬', '床屋', 'パーマ', 'クリーニング', '銀行', 'くつ', '手芸', 'とうふ', 'パンとケーキ', 'スポーツ用品']
shops = [[OLD[i % len(OLD)] if s[0] in NEW else s[0]]+s[1:] for i, s in enumerate(shops)]
parks = []; rails = []; seen = set()
for t, f in W:
    p = T(f); k = (len(p), round(p[0][0]), round(p[0][1]))
    if k in seen: continue
    if t.get('leisure') == 'park' and len(p) > 3: seen.add(k); parks.append([t.get('name', ''), [[R(x), R(z)] for x, z in p]])
    if t.get('railway') == 'rail' and any(inb(x, z, 60) for x, z in p): seen.add(k); rails.append([[R(x), R(z)] for x, z in p])
canal = [(-452,-355),(-466,-352),(-484,-343),(-520,-340),(-540,-335),(-600,-327),(-640,-325),(-700,-326),(-760,-325),(-800,-317),(-840,-306),(-872,-296),(-912,-294),(-937,-303),(-965,-311),(-1000,-307)]
G = [[float(v) for v in l.split()] for l in (D/'dem.txt').read_text().strip().split('\n')]; KY = 2.0; Y0 = 71.5
G = [[82.5 if v > 90 else max(v, 70.5) for v in l] for l in G]
G = [[(sum(G[max(0, min(44, j+a))][max(0, min(64, i+b))]*(4 if a == b == 0 else 2 if a == 0 or b == 0 else 1) for a in (-1, 0, 1) for b in (-1, 0, 1)))/16 for i in range(65)] for j in range(45)]
for e in out: e[1:6] = [R(e[1]), R(e[2]), R(e[3]), R(e[4]), round(e[5], 2)]
json.dump(dict(b=out, sp=sp, roads=[[k, w, [[R(x), R(z)] for x, z in p]] for k, w, p in roads], parks=parks, rails=rails, shops=shops, canal=canal, dem=[[round((v-Y0)*KY, 1) for v in l] for l in G], danchi=[list(map(list, z)) for z in dz], box=[X0, X1, Z0, Z1]), open(D/'town.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(len(out), {k: sum(e[0] == k for e in out) for k in 'TMYHSAOGK'}, (D/'town.json').stat().st_size, [p[0] for p in parks], sp, len(roads))
