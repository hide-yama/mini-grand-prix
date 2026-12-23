# 源さんの体：MakeHuman（CC0。PyPI の anny に入っているデータ）の人体に「日本人の年配男性」の形を混ぜて作る
import gzip, json, os, itertools, numpy as np
D = os.environ.get('MHDATA', '/tmp/dl/anny/w/anny/data/')
M = D + 'mpfb2/'
def load_base():
    V, VT, F, FT, G = [], [], [], [], []; g = ''
    for l in open(M + '3dobjs/base.obj'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': VT.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f':
            q = [x.split('/') for x in p[1:]]; F.append([int(x[0]) - 1 for x in q]); FT.append([int(x[1]) - 1 for x in q]); G.append(g)
    return np.array(V), np.array(VT), F, FT, G
def target(path):
    f = path if os.path.exists(path) else path + '.gz'
    op = gzip.open if f.endswith('.gz') else open
    ix, d = [], []
    with op(f, 'rt') as h:
        for l in h:
            p = l.split()
            if len(p) == 4 and p[0][0] != '#': ix.append(int(p[0])); d.append([float(x) for x in p[1:]])
    return np.array(ix, int), np.array(d).reshape(-1, 3)
def add(V, path, w):
    if abs(w) < 1e-6: return
    ix, d = target(path); V[ix] += d * w
T = M + 'targets/'
def macro(V, age=.85, muscle=.45, weight=.5, height=.4, prop=.5, asian=1.):
    def mix(x, a, b, c): return {a: 1 - 2 * x, b: 2 * x} if x < .5 else {b: 2 - 2 * x, c: 2 * x - 1}
    A = {'young': 1 - age, 'old': age}; Mu = mix(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); W = mix(weight, 'minweight', 'averageweight', 'maxweight')
    for a, wa in A.items():
        add(V, f'{T}macrodetails/asian-male-{a}.target', wa * asian); add(V, f'{T}macrodetails/caucasian-male-{a}.target', wa * (1 - asian))
        for (m, wm), (w, ww) in itertools.product(Mu.items(), W.items()):
            k = wa * wm * ww
            if k < 1e-6: continue
            add(V, f'{T}macrodetails/universal-male-{a}-{m}-{w}.target', k)
            h = 'minheight' if height < .5 else 'maxheight'; add(V, f'{T}macrodetails/height/male-{a}-{m}-{w}-{h}.target', k * abs(height - .5) * 2)
            pr = 'uncommonproportions' if prop < .5 else 'idealproportions'; add(V, f'{T}macrodetails/proportions/male-{a}-{m}-{w}-{pr}.target', k * abs(prop - .5) * 2)
def loc(V, d):
    for k, w in d.items():
        for s in (('l-', 'r-') if k.split('/')[1].startswith('*') else ('',)): add(V, T + k.replace('*', s) + '.target', w)
def face(V, d):
    for k, w in d.items(): add(V, D + 'faceunits01/targets/faceunits/' + k + '.target', w)
def rng(name):
    a, b = json.load(open(M + 'mesh_metadata/basemesh_vertex_groups.json'))[name][0]; return a, b + 1
LOCAL = {'nose/nose-width3-incr': .35, 'nose/nose-volume-incr': .35, 'nose/nose-point-width-incr': .3, 'ears/*ear-lobe-incr': .7, 'ears/*ear-scale-incr': .3,
         'eyes/*eye-bag-incr': .55, 'eyes/*eye-corner2-down': .35, 'mouth/mouth-laugh-lines-in': .5, 'mouth/mouth-angles-up': .35, 'cheek/*cheek-volume-incr': .25,
         'neck/neck-double-incr': .3, 'head/head-fat-incr': .2, 'stomach/stomach-pregnant-incr': .18, 'hands/*hand-fingers-diameter-incr': .5}
def build(expr=None, **kw):
    V, VT, F, FT, G = load_base(); V = V.copy(); macro(V, **kw); loc(V, LOCAL); 
    if expr: face(V, expr)
    return V, VT, F, FT, G
