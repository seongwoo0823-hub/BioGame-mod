# 표준 몸 (남자, 177cm): 꼭짓점·면·뼈·가중치를 미터, +Y 위, +Z 앞, 발바닥 y=0 으로
import numpy as np, mh
M = [('macrodetails/asian-male-young', 1), ('macrodetails/universal-male-young-averagemuscle-averageweight', .45), ('macrodetails/universal-male-young-maxmuscle-averageweight', .55), ('macrodetails/height/male-young-averagemuscle-averageweight-maxheight', .15)]
H = 1.765
BONES = [('hip', None), ('spine', 'hip'), ('chest', 'spine'), ('neck', 'chest'), ('head', 'neck'), ('pk', 'chest')]
for s in 'LR':
    BONES += [(a + s, b if b in ('chest', 'hip') else b + s) for a, b in [('cl', 'chest'), ('ua', 'cl'), ('ut', 'ua'), ('la', 'ut'), ('lt', 'la'), ('ha', 'lt'), ('t1', 'ha'), ('t2', 't1'), ('t3', 't2'), ('i1', 'ha'), ('i2', 'i1'), ('i3', 'i2'), ('m1', 'ha'), ('m2', 'm1'), ('m3', 'm2'), ('g1', 'ha'), ('g2', 'g1'), ('g3', 'g2'), ('ul', 'hip'), ('ll', 'ul'), ('ft', 'll'), ('to', 'ft')]]
NAMES = [b[0] for b in BONES]; BI = {n: i for i, n in enumerate(NAMES)}; PAR = [BI[b[1]] if b[1] else -1 for b in BONES]
def remap(b):
    n = b.split('.')[0]
    if n in ('spine04', 'spine03'): return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    return mh.remap(b)
def build(mods=M, height=H):
    v = mh.shape(mods); body = sorted({i for f in mh.G['body'] for i in mh.F[f]}); y0 = v[body, 1].min(); k = height / (v[body, 1].max() - y0)
    v = (v - [0, y0, 0]) * k; J = mh.joints(v); P = np.zeros((len(NAMES), 3))
    src = {'hip': 'root', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'neck03'}
    for n in NAMES:
        if n in src: p = J[src[n]][1 if n == 'hip' else 0]
        elif n == 'pk': p = J['spine01'][0] * .5 + J['spine01'][1] * .5 + [0, 0, -.13]
        else:
            s = n[-1]; a = n[:-1]; q = {'cl': 'clavicle', 'ua': 'upperarm01', 'ut': 'upperarm02', 'la': 'lowerarm01', 'lt': 'lowerarm02', 'ha': 'wrist', 'ul': 'upperleg01', 'll': 'lowerleg01', 'ft': 'foot', 'to': 'toe2-1'}.get(a)
            if not q: q = f"finger{ {'t': 1, 'i': 2, 'm': 3, 'g': 4}[a[0]] }-{a[1]}"
            p = J[q + '.' + s][0]
        P[BI[n]] = p
    W = np.zeros((len(v), len(NAMES)))
    for b, l in mh.WT.items():
        a = np.array(l); 
        if len(a): W[a[:, 0].astype(int), BI[remap(b)]] += a[:, 1]
    return v, W / np.maximum(W.sum(1, keepdims=True), 1e-9), P
def adj(nv, F):
    import scipy.sparse as sp
    e = np.array([(f[i], f[(i + 1) % len(f)]) for f in F for i in range(len(f))]); A = sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (nv, nv)).tocsr(); A = ((A + A.T) > 0).astype(float); d = np.asarray(A.sum(1)).ravel(); return sp.diags(1 / np.maximum(d, 1)) @ A
def smooth(x, L, n, k=.5, keep=None):
    for _ in range(n):
        y = x + (L @ x - x) * k
        if keep is not None: y[keep] = x[keep]
        x = y
    return x
