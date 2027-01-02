# 대원 몸 부품: 옷·장화·장갑·머리·허리띠. 표준 몸 좌표
import numpy as np, body, mh, kit as K, garments as GM, lib, bpy, mats
from bake import Comp, OUT
from kit import A, nz, Surf
BI = body.BI; NB = len(body.NAMES)
V0, TF, TW, P, BV, BW = GM.tights(); TL = body.adj(len(V0), TF); YH = P[BI['hip'], 1]; N0 = K.nrm(V0, TF)
if (N0 * (V0 - V0.mean(0))).sum() < 0: N0 = -N0
TWs = np.maximum(body.smooth(TW, TL, 3), 0); TWs /= TWs.sum(1, keepdims=True)
TORSO = Surf(body.smooth(V0, TL, 25, .5) + N0 * .004, TF); SKINS = Surf(V0, TF)
def one(n): w = np.zeros(NB); w[BI[n]] = 1; return w
def rigid(**k): w = np.zeros(NB); [w.__setitem__(BI[a], b) for a, b in k.items()]; return lambda V: np.tile(w / w.sum(), (len(V), 1))
def xfer(S, W):
    from mathutils.interpolate import poly_3d_calc
    from mathutils import Vector
    def f(V):
        R = np.zeros((len(V), W.shape[1]))
        for i, p in enumerate(V):
            q, _, fi, _ = S.near(p); ws = poly_3d_calc([Vector(S.V[j]) for j in S.F[fi]], Vector(q))
            for j, a in zip(S.F[fi], ws): R[i] += W[j] * a
        R = np.maximum(R, 0); return R / R.sum(1, keepdims=True)
    return f
def torsoW(V):
    """몸통 장비: 엉덩이·허리·가슴만"""
    y = V[:, 1]; c = GM.sstep(1.08, 1.24, y); h = GM.sstep(1.06, .95, y); W = np.zeros((len(V), NB)); W[:, BI['chest']] = c; W[:, BI['hip']] = h; W[:, BI['spine']] = np.maximum(0, 1 - c - h); return W / W.sum(1, keepdims=True)
def loops(F):
    """열린 가장자리 고리들"""
    E = {}
    for f in F:
        for a, b in zip(f, f[1:] + f[:1]): E[(a, b)] = 1
    nx = {b: a for (a, b) in E if (b, a) not in E}; L = []
    while nx:
        s = next(iter(nx)); l = [s]; c = nx.pop(s)
        while c != s and c in nx: l.append(c); c = nx.pop(c)
        L.append(l)
    return L
def tuck(V, F, uv, W, ext, target, sel):
    """열린 끝을 안쪽 표면에 붙게 말아 넣음"""
    V = V.tolist(); F = [list(map(int, f)) for f in F]; W = W.tolist(); uv = [list(u) for u in uv]; ext = {k: list(v) for k, v in ext.items()}; cu = {}; k = 0; lop = {}
    for f in F:
        for j, a in enumerate(f): cu[(a, f[(j + 1) % len(f)])] = (k + j, f); 
        k += len(f)
    for l in loops(F):
        c = np.mean([V[i] for i in l], 0)
        if not sel(c): continue
        n = len(l); nb = {}
        for i in l:
            p = A(V[i]); q = A(target.near(p)[0]); nb[i] = len(V); V.append((q + (p - q) * .05).tolist()); W.append(W[i]); [v.append(v[i]) for v in ext.values()]
        for j in range(n):
            b, a = l[j], l[(j + 1) % n]  # 면 안에서 a→b
            if (a, b) not in cu: a, b = b, a
            if (a, b) not in cu: continue
            k0, f = cu[(a, b)]; ia = f.index(a); ub = k0 - f.index(a) if False else None
            s0 = k0 - ia; ua = A(uv[s0 + ia]); uB = A(uv[s0 + (ia + 1) % len(f)]); ud = A(uv[s0 + (ia - 1) % len(f)]); uc = A(uv[s0 + (ia + 2) % len(f)]); L = np.linalg.norm(A(V[nb[a]]) - A(V[a])); e3 = np.linalg.norm(A(V[a]) - A(V[b])); e2 = np.linalg.norm(ua - uB); d = nz((ua + uB) / 2 - (ud + uc) / 2) * L * e2 / max(e3, 1e-6)
            F.append([b, a, nb[a], nb[b]]); uv += [uB.tolist(), ua.tolist(), (ua + d).tolist(), (uB + d).tolist()]
    return A(V), F, A(uv), A(W), {k: A(v) for k, v in ext.items()}
def load(n): d = dict(np.load(OUT + f'g_{n}.npz')); d['cF'] = [[int(j) for j in f if j >= 0] for f in d['cF']]; return d
def cloth(name, mat, inner, hide=None, dens=1., sub=1):
    d = load(name); al = d['V'] @ [.6, .9, .35]; dn = .3 if name.startswith('skirt') else 1
    sel = (lambda c: True) if not name.startswith('skirt') else (lambda c: False)
    V, F, uv, W, ex = tuck(d['V'], d['F'], d['uv'], d['W'], {'seam': d['seam'], 'along': al}, inner, sel); cV, cF, cU, cW, _ = tuck(d['cV'], d['cF'], d['cuv'], d['cW'], {}, inner, sel)
    if hide is not None:
        k = [not hide(cV[f].mean(0), cW[f].mean(0)) for f in cF]; o4 = np.cumsum([0] + [len(f) for f in cF]); cU = np.concatenate([cU[o4[i]:o4[i + 1]] for i, q in enumerate(k) if q]); cF = [f for f, q in zip(cF, k) if q]
    L = body.adj(len(d['V']), d['F'].tolist()); sm = Surf(body.smooth(d['V'], L, 8), d['F'].tolist()); sm.W = d['W']; sm.hi = Surf(d['V'], d['F'].tolist())
    S0 = Surf(cV, cF); return Comp(name, [(V, F, mat, {**ex, 'sub': sub})], (cV, cF, cU), W=xfer(S0, cW), dens=dens, ext=.012, tag='cloth'), sm
def limb(S, V, sel):
    F = [f for f in S.F if all(sel(V[j]) for j in f)]; q = Surf(S.V, F); q.W = getattr(S, 'W', None); return q
def hidden_torso(c, w): return w[[BI[a + s] for a in ('ua', 'ut', 'cl') for s in 'LR']].sum() < .25 and ((1.14 < c[1] < 1.36 and abs(c[0]) < .100) if c[2] > 0 else (1.14 < c[1] < 1.32 and abs(c[0]) < .085))
# ---------- 장화 ----------
def boots(col='boot', top=.205):
    k = [i for i, f in enumerate(TF) if max(V0[j][1] for j in f) < top + .03 and V0[f].mean(0)[0] > 0]; u = sorted({j for i in k for j in TF[i]}); m = {a: i for i, a in enumerate(u)}; F = [[m[j] for j in TF[i]] for i in k]; X = V0[u].copy(); n = N0[u]; L = body.adj(len(X), F)
    y = X[:, 1]; off = .0075 + .004 * GM.sstep(.10, .03, y) * GM.sstep(.02, .12, X[:, 2]); X = body.smooth(X, L, 4) + n * off[:, None]; X[:, 1] = np.minimum(X[:, 1], top); X[:, 1] = np.maximum(X[:, 1], .006); S = Surf(X, F); W = TWs[u]; hi = [(X, F, col, {'sub': 2})]; lo = [(X, F, 0)]
    # 밑창
    pts = X[X[:, 1] < .05][:, [0, 2]]; c = pts.mean(0); an = np.linspace(0, 2 * np.pi, 49)[:-1]; ray = np.stack([np.sin(an), np.cos(an)], 1); rr = np.array([np.max((pts - c) @ d) for d in ray]); 
    # 받침 함수 → 윤곽점
    sup = lambda k: np.array([pts[np.argmax((pts - c) @ d)] for d in ray[::k]]); out = np.array([pts[np.argmax((pts - c) @ d)] for d in ray])
    for _ in range(4): out = out * .5 + (np.roll(out, 1, 0) + np.roll(out, -1, 0)) * .25
    dirs = nz(out - c); o2 = out + dirs * .007
    def sole(st, rings):
        Q = o2[::st]; m = len(Q); VV, FF = [], []
        for y, e in rings: VV += [[q[0] + d[0] * e, y, q[1] + d[1] * e] for q, d in zip(Q, dirs[::st])]
        for i in range(len(rings) - 1): FF += [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for j in range(m)]
        FF += [list(range(m))[::-1], [(len(rings) - 1) * m + j for j in range(m)]]; VV = A(VV); return [(VV, K.orient(VV, FF), 'sole')]
    hi += sole(1, [(-.022, -.006), (-.020, -.001), (-.012, .0), (-.0115, -.0015), (-.010, -.0015), (-.0095, .0), (.008, .0005), (.0125, .0), (.014, -.003)]); lo += sole(4, [(-.022, -.004), (.012, .0), (.014, -.004)])
    for z in np.arange(-.05, .22, .016):  # 밑창 홈
        for sx in (-1, 1):
            g = [q for q in o2 if abs(q[1] - z) < .012 and (q[0] - c[0]) * sx > 0]
            if g: q = np.mean(g, 0); hi += K.box((q[0] - sx * .002, -.0155, q[1]), (.010, .011, .009), .002, mat='sole')
    # 끈과 혀
    cx = lambda y: P[BI['ftL'], 0] * 1. ; rows = np.linspace(0, 1, 8); pl = []
    for s in (-1, 1):
        pp = []
        for i, t in enumerate(rows):
            yy = .085 + t * .115; zz = .145 - .11 * min(1, t * 1.9) ; o = A([P[BI['ftL'], 0] + .002 + s * (.016 + .004 * t), yy, zz]); dr = nz(A([s * .25, .55 * (1 - t), 1.])); h = S.ray(o + dr * .2, -dr); 
            if h: pp.append((h[0], h[1]))
        pl.append(pp)
    nL = min(len(pl[0]), len(pl[1]))
    for i in range(nL - 1):
        for a, b in ((0, 1), (1, 0)):
            p, q = pl[a][i], pl[b][i + 1]; md = (p[0] + q[0]) / 2 + nz(p[1] + q[1]) * .004; hi += K.tube(K.spl([p[0] + p[1] * .001, md, q[0] + q[1] * .001], 7), .0019, 'knitk', seg=8)
        for s in (0, 1): hi += K.lathe(pl[s][i][0] - pl[s][i][1] * .001, pl[s][i][1], [(.0045, 0), (.0045, .002), (.0022, .0024), (.002, .0)], 'metal', seg=14)
    # 덧댄 가죽: 발끝·뒤꿈치·목
    hi += K.wrap(S, A([P[BI['ftL'], 0], .035, .19]), (0, .5, 1), (0, 1, -.4), .088, .07, .0022, rc=.03, mat=col, du=.004, sink=.006); hi += K.wrap(S, A([P[BI['ftL'], 0], .055, -.07]), (0, 0, -1), (0, 1, 0), .07, .085, .0025, rc=.025, mat=col, du=.004, sink=.006)
    for s in (-1, 1): hi += K.wrap(S, A([P[BI['ftL'], 0] + s * .05, .115, .01]), (s, 0, .1), (0, 1, 0), .05, .11, .0018, rc=.02, mat=col, du=.004, sink=.006)
    LV, LF = K.joinp(lo); cs = Surf(X, F); wf = xfer(cs, W)
    def w2(V): w = wf(V); q = V[:, 1] < .02; t = GM.sstep(.11, .15, V[q, 2]); w[q] = 0; w[q, BI['ftL']] = 1 - t; w[q, BI['toL']] = t; return w
    return Comp('boot', hi, (LV, LF), W=w2, dens=.9), S
# ---------- 손 ----------
def gloves(mat='glove', pad='gleat', tris=620, hard_k=True):
    fs = [mh.F[i] for i in mh.G['body']]; hw = BW[:, [BI[n] for n in body.NAMES if n.endswith('L') and n[:-1] in ('ha', 't1', 't2', 't3', 'i1', 'i2', 'i3', 'm1', 'm2', 'm3', 'g1', 'g2', 'g3')]].sum(1); ax = nz(P[BI['haL']] - P[BI['ltL']]); t = (BV - P[BI['haL']]) @ ax; ok = (t > -.055) & (BV[:, 0] > .3) & (hw + (t > -.056) > .5)
    k = [f for f in fs if all(ok[j] for j in f)]; u = sorted({j for f in k for j in f}); m = {a: i for i, a in enumerate(u)}; F = [[m[j] for j in f] for f in k]; X = BV[u]; L = body.adj(len(X), F); n = K.nrm(X, F); n = n if (n * (X - X.mean(0))).sum() > 0 else -n; X = body.smooth(X, L, 2) + n * (.0017 + .002 * GM.sstep(-.02, -.05, t[u]))[:, None]; W = BW[u]; S = Surf(X, F)
    hi = [(X, F, mat, {'sub': 1})]; ha = P[BI['haL']]; kn = (P[BI['i1L']] + P[BI['g1L']]) / 2; f = nz(kn - ha); i1, g1 = P[BI['i1L']], P[BI['g1L']]; sd = nz(i1 - g1); back = nz(np.cross(f, sd)); back = back if back[0] > 0 else -back
    sx = Surf(body.smooth(X, L, 3), F)
    hi += K.wrap(sx, kn - f * .002 + sd * .004, back, f, .082, .030, .006 if hard_k else .003, rc=.012, mat=pad, du=.003, p=4, sink=.008, stitch=False); hi += K.wrap(sx, (ha + kn) / 2, back, f, .055, .045, .0016, rc=.01, mat=pad, du=.003, sink=.006)
    for b in 'img':
        for q in '12':
            a, c = P[BI[b + q + 'L']], P[BI[b + str(int(q) + 1) + 'L']]; hi += K.wrap(sx, (a + c) / 2, back, nz(c - a), .0135, .020, .0016, rc=.005, mat=pad, du=.002, sink=.004, stitch=False)
    hi += K.wrap(sx, ha - ax * .022, back, ax, .060, .026, .003, rc=.006, mat='velcro', du=.004, sink=.006)
    return Comp('glove', hi, (X, F), tris=tris, W=xfer(S, W), dens=1.15, ext=.006), S
def mirrorW(W): R = np.zeros_like(W); [R.__setitem__((slice(None), BI[n[:-1] + ('R' if n[-1] == 'L' else 'L')] if n[-1] in 'LR' else i), W[:, i]) for i, n in enumerate(body.NAMES)]; return R
# ---------- 머리 ----------
def headmesh(mods=None, smoothn=0):
    """머리·목 부분. mods 가 있으면 그 얼굴을 표준 머리뼈 크기에 맞춤"""
    fs = [mh.F[i] for i in mh.G['body']]; v = BV if mods is None else body.build(mods)[0]; hj = BI['head']; hh = BW[:, hj] > .9
    if mods is not None:
        Q = body.build(mods)[2]; c = lambda x: x[hh & (x[:, 1] > np.percentile(x[hh][:, 1], 45))]; a, b = c(BV), c(v); sc = np.ptp(a, 0) / np.ptp(b, 0); sc = A([np.cbrt(sc.prod())] * 3) * .5 + sc * .5; v = (v - Q[hj]) * sc + P[hj]; v[:, 1] += a[:, 1].max() - v[hh][:, 1].max(); v[:, 2] += (a[:, 2].max() + a[:, 2].min() - c(v)[:, 2].max() - c(v)[:, 2].min()) / 2
        t = GM.sstep(1.53, 1.47, BV[:, 1])[:, None]; v = v * (1 - t) + BV * t
    ok = (BV[:, 1] > 1.455) & (abs(BV[:, 0]) < .105); k = [f for f in fs if all(ok[j] for j in f)]; u = sorted({j for f in k for j in f}); m = {a: i for i, a in enumerate(u)}; F = [[m[j] for j in f] for f in k]; X = v[u]; return X, F, BW[u], body.adj(len(X), F)
HX, HF, HW, HL = headmesh(); HN = K.nrm(HX, HF); HN = HN if (HN * (HX - HX.mean(0))).sum() > 0 else -HN
HSM = Surf(body.smooth(HX, HL, 22, .6) + HN * .004, HF)   # 매끈한 머리(고글·끈을 붙일 바탕)
EYE = A([0, 1.648, .0]); 
def hood_surface(n=12, off=.003): X = body.smooth(HX, HL, n, .6); nn = K.nrm(X, HF); nn = nn if (nn * (X - X.mean(0))).sum() > 0 else -nn; return X + nn * off
def balaclava(mat='knitk', tris=760, wr=.0016):
    X = hood_surface(15, .0045); nn = K.nrm(X, HF); nn = nn if (nn * (X - X.mean(0))).sum() > 0 else -nn
    import numpy as np
    return Comp('head', [(X, HF, mat, {'sub': 2, 'wr': np.zeros(len(X))})], (X, HF), tris=tris, W=xfer(Surf(X, HF), HW), dens=1.1, ext=.008), Surf(X, HF)
def ellipsoid(c, r, n=40):
    V = [[c[0] + r[0] * np.sin(a) * np.cos(b), c[1] + r[1] * np.sin(b), c[2] + r[2] * np.cos(a) * np.cos(b)] for b in np.linspace(-1.5, 1.5, n) for a in np.linspace(0, 2 * np.pi, n * 2 + 1)[:-1]]; m = n * 2; return Surf(V, [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(n - 1) for j in range(m)])
FACE = ellipsoid((0, 1.655, .035), (.089, .16, .117))
def goggles(S, lens='lens', strap='webk'):
    o = A([0, 1.650, .036]); k = dict(cyl=.10, stitch=False)
    hi = K.wrap(FACE, o, (0, .0, 1), (0, 1, 0), .190, .086, .026, off=-.004, rc=.034, p=7, mat='rubber', sink=.016, du=.004, **k); hi += K.wrap(FACE, o, (0, 0, 1), (0, 1, 0), .168, .068, .004, off=.0195, rc=.028, p=9, mat='plast', sink=.002, du=.003, **k); hi += K.wrap(FACE, o, (0, 0, 1), (0, 1, 0), .156, .057, .0030, off=.0220, rc=.024, p=4, mat=lens, sink=.002, du=.003, **k)
    lo = K.wrap(FACE, o, (0, 0, 1), (0, 1, 0), .190, .086, .029, off=-.004, rc=.034, p=6, hi=False, lo=(8, 4), sink=.016, **k)
    a = np.linspace(-np.pi * .80, np.pi * .80, 50); ring = [A([np.sin(t + np.pi) * .2, 1.652 + .012 * np.cos(t), .045 + np.cos(t + np.pi) * .25]) for t in a]; Pp, Nn = K.path(HSM, ring, .0035, 64, tow=lambda x: (0, x[1], .045)); hi += K.strip(Pp, Nn, .036, .002, strap); lo += K.strip(Pp[::5], Nn[::5], .036, .003)
    for s in (-1, 1): q, n2, _, _ = HSM.near((s * .09, 1.650, .075)); hi += K.box(q + n2 * .006, (.010, .030, .020), .003, K.frame(n2), 'plast')
    V, F = K.joinp(lo); return Comp('goggle', hi, (V, F), W=rigid(head=1), dens=1.35, ext=.012)
# ---------- 허리띠와 주머니 ----------
def beltring(y, off, n, a0=-np.pi, a1=np.pi): a = np.linspace(a0, a1, n); q = [A([np.sin(t) * .45, y, -.01 + np.cos(t) * .45]) for t in a]; return K.path(WAIST, q, off, n, tow=lambda x: (0, x[1], -.01))
ELL = None
WAIST = Surf(body.smooth(V0, TL, 14, .5) + N0 * .011, TF)
def belt(c=.055, pouch=('mag', 'mag', 'dump', 'med'), hol=True):
    y = YH + c; Pp, Nn = beltring(y, .0, 97); hi = K.strip(Pp, Nn, .062, .005, 'cord'); Pq, Nq = beltring(y, .005, 97); hi += K.strip(Pq, Nq, .044, .0022, 'web'); Pl, Nl = beltring(y, .0, 25); lo = K.strip(Pl, Nl, .062, .0075)
    fz = K.beltpt = lambda ang, yy, off=0.: (lambda h: (h[0] + h[1] * off, h[1]))(WAIST.ray(A([np.sin(ang) * .6, yy, -.01 + np.cos(ang) * .6]), A([-np.sin(ang), 0, -np.cos(ang)])))
    q, n = fz(0, y, .009); R = K.frame(n); hi += K.box(q, (.058, .046, .009), .004, R, 'metal') + K.box(q + n * .005, (.030, .034, .006), .003, R, 'plast'); lo += K.box(q, (.058, .046, .014), .002, R, hi=False)
    C = [Comp('belt', hi, K.joinp(lo), W=lambda V: np.tile(one('hip') * .8 + one('spine') * .2, (len(V), 1)), dens=.95)]
    def pou(nm, ang, w, h, t, dy=0., flap=.45, mat='cord', W=None, extra=None):
        q, n = fz(ang, y + dy, .006); n = nz(n * [1, 0, 1]); R = K.frame(n); up = A([0, 1, 0.]); c0 = q + n * (t / 2); hi = K.box(c0, (w, h, t), .010, R, mat, bul=.006, n=5); hi += K.box(c0 + up * (h * (.5 - flap / 2) + .004) + n * .004, (w + .006, h * flap, t + .006), .009, R, mat, bul=.004, n=5); hi += K.box(c0 + up * (h * (.5 - flap) - .006) + n * (t / 2 + .004), (w * .36, .030, .004), .0015, R, 'web') + K.box(c0 + up * (h * (.5 - flap) + .0) + n * (t / 2 + .0075), (w * .22, .014, .005), .002, R, 'plast')
        for s in (-1, 1): hi += K.box(c0 + R[:, 0] * s * (w / 2 - .007) + n * (t / 2 + .0055), (.0012, h * .92, .0012), .0004, R, 'thread')
        for s in (-1, 1): hi += K.box(q + R[:, 0] * s * w * .3 - n * .001, (.022, h * .9, .006), .002, R, 'web')
        lo = K.box(c0 - up * h * flap * .25, (w, h * (1 - flap * .5), t + .004), .007, R, hi=False) + K.box(c0 + up * (h * (.5 - flap / 2) + .004) + n * .003, (w + .006, h * flap, t + .010), .007, R, hi=False)
        if extra: a, b = extra(c0, R, up, n); hi += a; lo += b
        C.append(Comp(nm, hi, K.joinp(lo), W=W or (lambda V: np.tile(one('hip') * .85 + one('ulL' if ang > 0 else 'ulR') * .15, (len(V), 1)))))
    D = np.pi / 180; i = 0
    for p, a in zip(pouch, (38, 62, 112, 180)):
        i += 1
        if p == 'mag': pou(f'p{i}', a * D, .072, .135, .030, -.045)
        if p == 'dump': pou(f'p{i}', a * D, .135, .15, .060, -.055, .32)
        if p == 'med': pou(f'p{i}', a * D, .155, .105, .062, -.02, .5, extra=lambda c0, R, up, n: (K.box(c0 + n * .034 - up * .016, (.040, .007, .003), .001, R, 'yel') + K.box(c0 + n * .034 - up * .028, (.040, .007, .003), .001, R, 'white'), []))
        if p == 'tube': pou(f'p{i}', a * D, .11, .13, .042, -.045, .25, extra=lambda c0, R, up, n: (sum([K.lathe(c0 + R[:, 0] * (k - 1.5) * .024 + up * .05 + n * .030, up, [(.0, 0), (.009, .0), (.009, .05), (.0, .052)], ('vial', 'vialb')[k % 2], seg=16) + K.lathe(c0 + R[:, 0] * (k - 1.5) * .024 + up * .098 + n * .030, up, [(0, 0), (.0105, 0), (.0105, .014), (0, .015)], 'white', seg=16) for k in range(4)], []), K.box(c0 + up * .08 + n * .030, (.095, .065, .018), .006, R, hi=False)))
    if hol:  # 오른 허벅지 권총집
        h = THIGH.ray((-.6, .74, .0), (1, 0, 0)); q, n = h[0] + h[1] * .008, nz(h[1] * [1, .2, 1]); R = K.frame(n); up = R[:, 1]; fwd = R[:, 0] * (1 if R[2, 0] > 0 else -1)
        hi = K.box(q, (.085, .175, .008), .004, R, 'plast') + K.box(q + n * .022 - up * .005, (.056, .150, .034), .009, R, 'plasto', n=5) + K.box(q + n * .022 + up * .082 + fwd * .002, (.034, .034, .026), .006, R, 'plast') + K.box(q + n * .022 + up * .105 - fwd * .026, (.040, .066, .024), .007, R @ GM.rot((0, 0, 1), 22 if R[2, 0] > 0 else -22), 'plast')
        lo = K.box(q, (.085, .175, .008), .003, R, hi=False) + K.box(q + n * .022 - up * .005, (.056, .152, .036), .007, R, hi=False) + K.box(q + n * .022 + up * .098 - fwd * .018, (.046, .060, .024), .006, R, hi=False)
        y2 = q[1]; 
        for dy in (-.045, .035):
            a = np.linspace(-np.pi, np.pi, 41); cx = -np.interp(y2 + dy, [P[BI['llL'], 1], P[BI['ulL'], 1]], [P[BI['llL'], 0], P[BI['ulL'], 0]]) ; ring = [A([cx + np.sin(t) * .3, y2 + dy, .0 + np.cos(t) * .3]) for t in a]; Pp, Nn = K.path(THIGH, ring, .0035, 41, tow=lambda x: (cx, x[1], .0)); hi += K.strip(Pp, Nn, .030, .0025, 'webk'); lo += K.strip(Pp[::4], Nn[::4], .030, .004)
        pa, _ = fz(-88 * D, y - .01, .006); mid = (pa + q + up * .08) / 2 + n * .012; Pp = K.spl([pa, mid, q + up * .080 + n * .004], 14); hi += K.strip(Pp, np.tile(n, (14, 1)), .038, .003, 'webk'); lo += K.strip(Pp[[0, 6, 13]], np.tile(n, (3, 1)), .038, .004)
        C.append(Comp('holster', hi, K.joinp(lo), W=lambda V: np.array([one('ulR') * GM.sstep(.97, .84, v[1]) + one('hip') * (1 - GM.sstep(.97, .84, v[1])) for v in V])))
    return C
THIGHL = limb(Surf(body.smooth(V0, TL, 8, .5) + N0 * .022, TF), V0, lambda v: v[0] > .004 and v[1] < YH + .02); THIGH = limb(Surf(body.smooth(V0, TL, 8, .5) + N0 * .022, TF), V0, lambda v: v[0] < -.004 and v[1] < YH + .02)
def pocket(S, nm, o, n, up, w, h, t, W, mat='twillp', flap=.06, lo=(4, 4), cyl=0):
    kw = dict(cyl=cyl) if cyl else {}
    hi = K.wrap(S, o, n, up, w, h, t, bulge=.007, rc=.012, p=6, wr=.0030, seed=len(nm), mat=mat, sink=.014, hi=True, **kw) + K.wrap(S, o + A(up) * (h / 2 - flap / 2 + .012), n, up, w + .008, flap, .0035, off=t + .003, rc=.008, wr=.0018, seed=7, mat=mat, sink=.012, **kw)
    for s in (-.3, .3): n1 = GM.rot(up, np.degrees(s * w / cyl)) @ nz(n) if cyl else nz(n); r = np.cross(up, nz(n)) * (0 if cyl else 1); q = S.ray(A(o) + r * s * w + A(up) * (h / 2 - flap + .020) + n1 * .3, -n1); hi += K.lathe(q[0] + q[1] * (t + .006), q[1], [(0, .0032), (.005, .003), (.0065, .001), (.0065, -.002)], 'plasto', seg=16) if q else []
    l = K.wrap(S, o, n, up, w, h, t, bulge=.007, rc=.012, p=5, hi=False, lo=lo, sink=.014, **kw) + K.wrap(S, o + A(up) * (h / 2 - flap / 2 + .012), n, up, w + .008, flap, .0035, off=t + .003, rc=.008, hi=False, lo=(lo[0], 2), sink=.008, **kw)
    return Comp(nm, hi, K.joinp(l), W=xfer(S, S.W) if W is None else W)
def legpockets(PS, w=.165, h=.185):
    R = []
    for s, n in ((1, 'pkL'), (-1, 'pkR')): a, b = P[BI['ulL']] * [s, 1, 1], P[BI['llL']] * [s, 1, 1]; u = nz(a - b); R.append(pocket(limb(PS, PS.V, lambda v: v[0] * s > .004 and v[1] < YH), n, a * .47 + b * .53, A([s, 0, .05]), u, w, h, .010, None, cyl=.095, lo=(5, 4)))
    return R
def armpockets(JS, w=.105, h=.125, mat='twillp'):
    R = []
    for s, n in ((1, 'skL'), (-1, 'skR')): a, e = P[BI['uaL']] * [s, 1, 1], P[BI['laL']] * [s, 1, 1]; u = nz(a - e); R.append(pocket(limb(JS, JS.V, lambda v: (v - a) @ -u > -.02 and v[0] * s > .15), n, a * .55 + e * .45, nz(A([s, .62, 0])), u, w, h, .005, None, mat, .035, (4, 3), cyl=.062))
    return R
# ---------- 대원 ----------
def tcell():
    bt, BS = boots('boot'); gl, GS = gloves('glove', 'gleat'); hd, HS = balaclava('knitk'); inner = lambda *s: type('M', (), {'near': lambda self, p: min((q.near(p) for q in s), key=lambda h: h[3])})()
    js, JS = cloth('shirt', 'rip', inner(SKINS, GS, HS), hidden_torso); ps, PS = cloth('cargo', 'twill', inner(SKINS, BS))
    C = [js, ps, bt, gl, hd, goggles(HS)] + belt()
    C += legpockets(PS) + armpockets(JS)
    return C
# ---------- 얼굴·머리카락·가리개 ----------
UPV = A([0, 1., 0]); YM = 'macrodetails/asian-male-young'; YF = 'macrodetails/asian-female-young'
def sst(a, b, x): return GM.sstep(a, b, x)
def gauss(p, c, r): return np.exp(-(((p - A(c)) / A(r)) ** 2).sum(1))
def face(mods, mat, tris=900, hl=1.722, side=1.66):
    """맨얼굴: 입술·코·볼·귀는 붉게, 눈썹. 눈은 안경에 가려지므로 어두운 공으로 채움"""
    X, F, W, L = headmesh(mods); ax = np.c_[abs(X[:, 0]), X[:, 1:]]; eye = ax[:, 1].max() * 0 + 1.650
    red = np.clip(gauss(ax, (0, 1.577, .152), (.024, .009, .02)) * 1.0 + gauss(ax, (.0, 1.610, .158), (.018, .014, .03)) * .5 + gauss(ax, (.045, 1.612, .12), (.022, .018, .04)) * .32 + gauss(ax, (.088, 1.645, .045), (.02, .03, .03)) * .45, 0, 1); bl = 1.674 + .004 * np.sin(np.clip((ax[:, 0] - .012) / .045, 0, 1) * 2.4); brow = np.exp(-((ax[:, 1] - bl) / .0042) ** 2) * sst(.010, .016, ax[:, 0]) * sst(.060, .046, ax[:, 0]) * (X[:, 2] > .08)
    # 그늘: 눈구멍 둘레·콧방울·광대 아래·턱 밑 / 먼지: 이마와 광대 / 잔털: 머리카락 경계 아래 1.4cm
    shade = np.clip(gauss(ax, (.034, 1.650, .120), (.026, .016, .05)) * .75 + gauss(ax, (.019, 1.608, .140), (.007, .012, .03)) * .7 + gauss(ax, (.055, 1.590, .09), (.018, .022, .05)) * .5 + gauss(ax, (.066, 1.675, .085), (.012, .022, .03)) * .45 + sst(1.545, 1.515, ax[:, 1]) * .7, 0, 1); dust = np.clip(gauss(ax, (.02, 1.700, .125), (.05, .022, .06)) * .8 + gauss(ax, (.055, 1.625, .10), (.025, .025, .05)) + .25, 0, 1)
    an = np.arctan2(ax[:, 0], ax[:, 2] - .04) / np.pi; yl = np.interp(an, [0, .18, .30, .40, .48, .56, .70, 1], [hl, hl + .002, hl - .014, side + .012, side - .012, side + .012, 1.62, 1.60]); hairl = np.where(an < .52, sst(-.020, .002, ax[:, 1] - yl), 0)
    hi = [(X, F, mat, {'sub': 2, 'red': red, 'brow': brow, 'shade': shade, 'dust': dust, 'hairl': hairl})]; S = Surf(X, F)
    for s in (1, -1): hi += K.lathe((s * .0315, 1.650, .1255), (0, 0, 1), [(0, -.015), (.012, -.009), (.015, 0), (.0135, .008), (.0075, .0145), (0, .0162)], 'lens', seg=24)
    return Comp('head', hi, (X, F), tris=tris, W=xfer(S, HW), dens=1.15, ext=.008), S
def cutsurf(S, W, keep, off, smooth_n=0, disp=None):
    """머리 면의 일부를 떼어 바깥으로 띄운 얇은 천(가장자리는 안으로 말림). 세밀한 면과 게임용 면"""
    V, F = S.V, S.F; n = K.nrm(V, F); n = n if (n * (V - V.mean(0))).sum() > 0 else -n; f = keep(V); G = [q for q in F if np.mean([f[j] for j in q]) > 0]; u = sorted({j for q in G for j in q}); m = {a: i for i, a in enumerate(u)}; G = [[m[j] for j in q] for q in G]; X = V[u].copy(); nn = n[u]; fu = f[u].copy()
    # 잘린 가장자리 점을 경계선 위로 옮겨 계단 모양을 없앤다
    E = {}
    for q in G:
        for a, b in zip(q, q[1:] + q[:1]): e = (min(a, b), max(a, b)); E[e] = E.get(e, 0) + 1
    B = np.array(sorted({j for e, c in E.items() if c == 1 for j in e}), int); h = 1e-4
    for _ in range(3):
        P = X[B]; g = np.stack([(keep(P + d) - keep(P - d)) / (2 * h) for d in np.eye(3) * h], 1); g = np.clip(g, -3, 3); g -= nn[B] * (g * nn[B]).sum(1)[:, None]; fb = keep(P); st = g * (-fb / np.maximum((g * g).sum(1), .15))[:, None]; l = np.linalg.norm(st, axis=1); X[B] = P + st * np.minimum(1, .012 / np.maximum(l, 1e-9))[:, None]
    fu[B] = 0
    t = np.clip(fu / .010, -1, 1) * .5 + .5; X = X + nn * (off * np.maximum(t, 0) - .002 * (1 - t))[:, None]; L = body.adj(len(X), G); return X, G, W[u], nn, L
def gaiter(S, mat='knitk', top=1.622, tris=520, wr=.0022):
    """코까지 올린 목 가리개. 세로로 접힌 주름"""
    hs = Surf(hood_surface(16, .004), HF); k = lambda V: (top + .010 * np.exp(-(V[:, 0] / .018) ** 2) - .030 * sst(.06, -.02, V[:, 2])) - V[:, 1]; X, G, W, nn, L = cutsurf(hs, HW, k, .0035); o = lib.mesh('gt', X, G); lib.mod(o, 'SUBSURF', levels=2); lib.apply(o); V = lib.vco(o).copy(); F2 = [list(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); n2 = K.nrm(V, F2); n2 = n2 if (n2 * (V - V.mean(0))).sum() > 0 else -n2
    a = np.arctan2(V[:, 0], V[:, 2] - .03); y = V[:, 1]; d = wr * (np.sin(a * 5 + y * 95 + .8 * np.sin(y * 60)) + .6 * np.sin(-a * 7 + y * 130 + 1) + .5 * np.sin(y * 210 + 2 * np.sin(a * 3))) * sst(1.60, 1.53, y); d = d * sst(1.50, 1.54, y) - .0055 * sst(1.535, 1.505, y); V = V + n2 * d[:, None]; return Comp('gaiter', [(V, F2, mat)], (X, G), tris=tris, W=xfer(Surf(X, G), W), dens=1.05, ext=.010)
def haircap(S, mat, hl=1.722, back=1.585, off=.0055, tris=420, strand=.0016, side=1.66):
    V = S.V; 
    def k(V): a = np.arctan2(abs(V[:, 0]), V[:, 2] - .04) / np.pi; y = .0016 * np.sin(V[:, 0] * 260) + .0012 * np.sin(V[:, 0] * 610 + 1) + np.interp(a, [0, .18, .30, .40, .48, .56, .70, 1], [hl, hl + .002, hl - .014, side + .012, side - .012, side + .012, back + .02, back]); return V[:, 1] - y
    sm = Surf(body.smooth(V, HL, 3, .5), S.F); X, G, W, nn, L = cutsurf(sm, HW, k, off + .0015); o = lib.mesh('hr', X, G); lib.mod(o, 'SUBSURF', levels=3); lib.apply(o); Q = lib.vco(o).copy(); F2 = [list(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); n2 = K.nrm(Q, F2); n2 = n2 if (n2 * (Q - Q.mean(0))).sum() > 0 else -n2; a = np.arctan2(Q[:, 0], Q[:, 2] - .04); e = np.arctan2(Q[:, 1] - 1.66, np.hypot(Q[:, 0], Q[:, 2] - .04)); d = strand * (np.sin(a * 46 + 3 * np.sin(e * 5) + 1.5 * np.sin(a * 9)) + .7 * np.sin(a * 83 + 4 * np.sin(e * 4 + a * 3))) * sst(0, .012, k(Q)); d = np.maximum(d, -.0018); return Comp('hair', [(Q + n2 * d[:, None], F2, mat)], (X, G), tris=tris, W=rigid(head=1), dens=1., ext=.010)
def strand_ball(c, r, mat, seed=0, name='bun', W=None, tris=90):
    q = ellipsoid(c, r, 40); V = q.V; u = (V - A(c)) / A(r); d = .05 * np.sin(u[:, 0] * 9 + u[:, 1] * 14 + seed) + .04 * np.sin(u[:, 1] * 30 + u[:, 0] * 12); V = A(c) + u * (1 + d)[:, None] * A(r); l = ellipsoid(c, r, 7); return Comp(name, [(V, K.orient(V, q.F), mat)], (l.V, K.orient(l.V, l.F)), tris=tris, W=W or rigid(head=1), dens=.9, ext=.014)
MSK = ellipsoid((0, 1.585, .045), (.078, .115, .112))
def strapring(y0, y1, off=.0095, z0=.045, n=60, a0=.34, S=None):
    a = np.linspace(a0 * np.pi, (2 - a0) * np.pi, n); R = [A([np.sin(t) * .25, y0 + (y1 - y0) * (1 - np.cos(t)) / 2 * 1., z0 + np.cos(t) * .25]) for t in a]; return K.path(S or HSM, R, off, n, tow=lambda x: (0, x[1], z0))
def halfmask(nf=2, col='rubber', fil='filt', neck=None):
    o = A([0, 1.585, .045]); z = (0, .05, 1); kw = dict(cyl=.085, stitch=False); hw = lambda t: 1 - .42 * sst(.45, 1, np.float64(t)) - .22 * sst(.4, 0, np.float64(t)); hi = K.wrap(MSK, o, z, UPV, .128, .112, .020, rc=.03, p=3.2, hw=hw, mat=col, sink=.040, du=.003, **kw) + K.wrap(MSK, o, z, UPV, .070, .070, .010, off=.017, rc=.022, p=5, hw=lambda t: 1 - .3 * t, mat='plasto' if nf == 2 else 'plast', sink=.004, du=.003, **kw); lo = K.wrap(MSK, o, z, UPV, .128, .112, .023, rc=.03, p=3, hw=hw, hi=False, lo=(7, 6), sink=.040, **kw) + K.wrap(MSK, o, z, UPV, .070, .070, .011, off=.017, rc=.02, hi=False, lo=(4, 4), sink=.004, **kw)
    f = A([0, 1.572, .186]); hi += K.lathe(f, (0, -.25, 1), [(0, -.01), (.018, -.01), (.019, 0), (.019, .007), (.016, .009), (.006, .009), (.005, .006), (0, .006)], 'plast', seg=30); lo += K.lathe(f, (0, -.25, 1), [(.019, -.01), (.019, .007), (0, .009)], hi=False, seg=8)
    def can(c, d, r=.040, h=.024): a = K.lathe(c, d, [(0, -.024), (.019, -.024), (.019, -.004), (r * .8, -.002), (r, .003), (r, h), (r * .92, h + .004), (r * .72, h + .004), (r * .70, h + .001), (.010, h + .001), (.008, h + .004), (0, h + .004)], fil, seg=44); R = K.frame(nz(d)); a += sum([K.box(A(c) + nz(d) * (h + .002) + (R[:, 0] * np.cos(t) + R[:, 1] * np.sin(t)) * r * .47, (r * .42, .003, .004), .001, R @ GM.rot((0, 0, 1), np.degrees(t)), 'plast') for t in np.linspace(0, 2 * np.pi, 11)[:-1]], []); return a, K.lathe(c, d, [(.018, -.024), (.020, -.003), (r, .002), (r, h), (r * .8, h + .004), (0, h + .002)], hi=False, seg=12)
    for s in ((1, -1) if nf == 2 else ()): a, b = can(A([s * .061, 1.566, .135]), A([s * .86, -.20, .48])); hi += a; lo += b
    if nf == 1: a, b = can(A([0, 1.548, .176]), A([0, -.42, 1.]), .037, .034); hi += a; lo += b
    for y0, y1, off in ((1.600, 1.700, .0100), (1.565, 1.560, .0095)): Q, N = strapring(y0, y1, .0035 if neck and y0 < 1.58 else off, a0=.24 if neck and y0 < 1.58 else .30, S=neck if y0 < 1.58 else None); hi += K.strip(Q, N, .014, .002, 'webk'); lo += K.strip(Q[::7], N[::7], .014, .003)
    return Comp('mask', hi, K.joinp(lo), W=rigid(head=1), dens=1.3, ext=.012)
def gasmask():
    """얼굴 전체를 덮는 방독면"""
    o = A([0, 1.618, .040]); z = (0, .02, 1); E = ellipsoid((0, 1.622, .036), (.090, .150, .122)); kw = dict(cyl=.10, stitch=False); hw = lambda t: 1 - .28 * sst(.42, 0, np.float64(t)) - .12 * sst(.75, 1, np.float64(t)); hi = K.wrap(E, o, z, UPV, .215, .205, .014, rc=.06, p=4, hw=hw, mat='rubber', sink=.030, du=.004, **kw) + K.wrap(E, o + A([0, .038, 0]), z, UPV, .180, .088, .010, off=.011, rc=.036, p=7, mat='plast', sink=.004, du=.003, **kw) + K.wrap(E, o + A([0, .038, 0]), z, UPV, .164, .074, .003, off=.0200, rc=.030, p=4, mat='lensg', sink=.002, du=.003, **kw)
    lo = K.wrap(E, o, z, UPV, .215, .205, .016, rc=.06, p=4, hw=hw, hi=False, lo=(8, 7), sink=.030, **kw) + K.wrap(E, o + A([0, .038, 0]), z, UPV, .180, .088, .0115, off=.011, rc=.034, hi=False, lo=(7, 4), sink=.004, **kw)
    hi += soft_ball((0, 1.575, .150), (.040, .038, .038), 'rubber'); lo += soft_ball((0, 1.575, .150), (.040, .038, .038), 'rubber', 6)
    c, d = A([0, 1.560, .182]), A([0, -.30, 1]); r, h = .047, .050; hi += K.lathe(c, d, [(0, -.01), (.030, -.01), (.030, .002), (r - .004, .004), (r, .008), (r, .016), (r - .002, .017), (r - .002, .021), (r, .022), (r, h - .003), (r - .004, h), (r * .8, h), (r * .78, h - .003), (.012, h - .003), (.010, h), (0, h)], 'filt', seg=52) + K.lathe(c + nz(d) * .026, d, [(r + .0004, 0), (r + .0006, .001), (r + .0006, .010), (r + .0004, .011)], 'yel', seg=52); lo += K.lathe(c, d, [(.030, -.01), (r, .006), (r, h - .002), (r * .8, h), (0, h - .002)], hi=False, seg=14)
    for s in (1, -1): cc, dd = A([s * .050, 1.575, .150]), A([s, -.1, .6]); hi += K.lathe(cc, dd, [(0, 0), (.020, 0), (.021, .010), (.018, .013), (.008, .013), (.007, .010), (0, .010)], 'plast', seg=28); lo += K.lathe(cc, dd, [(.021, 0), (.021, .011), (0, .013)], hi=False, seg=8)
    return Comp('mask', hi, K.joinp(lo), W=rigid(head=1), dens=1.3, ext=.014)
def soft_ball(c, r, mat, n=30): q = ellipsoid(c, r, n); return [(q.V, K.orient(q.V, q.F), mat)]
def glasses(lens='lens', w=.152, h=.046):
    """감싸는 보호 안경"""
    o = A([0, 1.650, .036]); kw = dict(cyl=.10, stitch=False); E = ellipsoid((0, 1.655, .034), (.0865, .17, .1205)); hi, lo = [], []
    for q in (1, -1):   # 코 자리가 파인 두 알
        z = (q * .325, 0, .946); hw = lambda t: 1 - .30 * sst(.62, 0, np.float64(t)); hi += K.wrap(E, o, z, UPV, w * .505, h, .0032, off=.006, rc=.016, p=4, hw=hw, mat=lens, sink=-.001, du=.002, **kw); lo += K.wrap(E, o, z, UPV, w * .505, h + .002, .0045, off=.006, rc=.016, p=4, hw=hw, hi=False, lo=(6, 5), sink=-.001, **kw)
    hi += K.wrap(E, o + A([0, h / 2 - .002, 0]), (0, 0, 1), UPV, w + .004, .0075, .0055, off=.0055, rc=.003, p=6, mat='plast', sink=.001, du=.003, **kw); lo += K.wrap(E, o + A([0, h / 2 - .002, 0]), (0, 0, 1), UPV, w + .004, .0085, .0060, off=.0055, rc=.003, hi=False, lo=(8, 1), sink=.001, **kw)
    for s in (1, -1): a, n = HSM.near((s * .09, 1.664, .02))[:2]; p0 = E.ray((s * .0745 * 3, 1.668, .102 * 1.6), nz(A([-s * .0745 * 2, 0, -.102 * .9]))); p0 = (p0[0] if p0 else A([s * .078, 1.668, .09])) + A([s * .006, 0, 0]); Q = K.spl([p0, (p0 + a) / 2 + A([s * .005, .001, 0]), a + A([s * .004, 0, 0])], 12); hi += K.strip(Q, [(s, 0, .2)] * 12, .008, .003, 'plast'); lo += K.strip(Q[[0, 6, 11]], [(s, 0, .2)] * 3, .009, .0035)
    return Comp('glass', hi, K.joinp(lo), W=rigid(head=1), dens=1.4, ext=.010)
def sheet(fn, nu, nv, c0, mat, sub=1):
    """둥글게 두른 천: fn(각도 0~2pi, v 0~1) → 점"""
    V = A([fn(a, v) for v in np.linspace(0, 1, nv) for a in np.linspace(0, 2 * np.pi, nu + 1)[:-1]]); F = [[i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j] for i in range(nv - 1) for j in range(nu)]; n = K.nrm(V, F); F = F if (n * (V - A([0, 1, 0]) * V[:, 1:2] - A(c0) * [1, 0, 1])).sum() > 0 else [f[::-1] for f in F]; return [(V, F, mat)]
def neckW(V):
    y = V[:, 1]; h = sst(1.535, 1.60, y); c = sst(1.50, 1.43, y); W = np.zeros((len(V), NB)); W[:, BI['head']] = h; W[:, BI['chest']] = c; W[:, BI['neck']] = np.maximum(0, 1 - h - c); return W / W.sum(1, keepdims=True)
def drape(S, prof, fold, bot, name, mat, nu=150, nv=70, lo=(22, 7), W=neckW, ext=.016, tent=0):
    """목둘레 천: 머리·어깨 면에서 prof(각,v)=(높이, 띄움) 만큼 떨어진 천에 주름"""
    def mk(hi):
        def fn(a, v):
            y, off = prof(a, v); best = .05
            # tent: 코·턱처럼 튀어나온 곳은 천이 팽팽하게 걸치도록 둘레에서 가장 먼 곳을 따른다
            for da in ((-tent, -tent / 2, 0, tent / 2, tent) if tent and np.cos(a) > .2 else (0,)):
                e = A([np.sin(a + da), 0, np.cos(a + da)])
                for q in S:
                    h = q.ray(A([0, y, .005]) + e * .30, -e); best = max(best, np.linalg.norm((h[0] - A([0, y, .005])) * [1, 0, 1]) * np.cos(da)) if h else best
            d = A([np.sin(a), 0, np.cos(a)])
            r = best + off + (fold(a, v) if hi else 0) ; return A([0, y, .005]) + d * r
        nu_, nv_ = (nu, nv) if hi else lo; q = sheet(fn, nu_, nv_, (0, 0, .005), mat); V, F, m = q[0]; X = V.reshape(nv_, nu_, 3); 
        for _ in range(6 if hi else 1): X[1:-1] = X[1:-1] * .6 + (X[2:] + X[:-2]) * .2; X = X * .6 + (np.roll(X, 1, 1) + np.roll(X, -1, 1)) * .2
        return [(X.reshape(-1, 3), F, m)]
    return Comp(name, mk(True), K.joinp(mk(False)), W=W, dens=1., ext=ext)
def shemagh(JS, HS, mat='shem'):
    """입까지 감은 목도리"""
    top = lambda a: 1.619 + .008 * np.cos(a) - .036 * (1 - np.cos(a)) / 2; bot = lambda a: 1.455 - .075 * max(0, np.cos(a)) ** 1.5 - .02 * max(0, -np.cos(a))
    def prof(a, v): f = np.sin(np.pi * min(1, v * 1.02)); y = top(a) + (bot(a) - top(a)) * v; return y, -.004 * (v < .001) + .005 + .020 * f ** .6 * (.7 + .3 * np.cos(a)) + .010 * v * (1 - v) * 4 * max(0, np.cos(a)) - .012 * sst(.94, 1, np.float64(v))
    fold = lambda a, v: (.0048 * np.sin(v * 21 + 2.2 * np.sin(a + .6) + 1.2 * np.sin(2 * a + v * 3)) + .0030 * np.sin(v * 39 + 3.1 * np.sin(a * 1.5 + 2) + a * 2) + .0022 * np.sin(a * 11 + v * 17)) * sst(0, .06, np.float64(v)) * sst(1, .93, np.float64(v)); return drape([HSM, HS, JS.hi], prof, fold, None, 'shem', mat, lo=(30, 8), ext=.020, tent=.24)
def hood_down(JS, mat='twillp'):
    """뒤로 젖힌 모자"""
    def mk(hi):
        n, m = (110, 30) if hi else (16, 7); a = np.linspace(-2.45, 2.45, n) + np.pi; V = []
        for x in a:
            b = max(0, -np.cos(x)) ** .7; d = A([np.sin(x), 0, np.cos(x)]); y = 1.487 - .030 * max(0, np.cos(x)); h = JS.ray(A([0, y, 0]) + d * .3, -d); r0 = (np.linalg.norm((h[0]) * [1, 0, 1]) if h else .08) + .004; w, hh = .012 + .030 * b, .020 + .030 * b; c = A([0, y + .002, 0]) + d * (r0 + w * .55)
            for t in np.linspace(0, 2 * np.pi, m + 1)[:-1]: q = 1 + (.10 * np.sin(x * 9 + t * 2) + .07 * np.sin(x * 15 - t * 3 + 1) + .05 * np.sin(t * 5 + x * 4) if hi else 0); V.append(c + d * np.cos(t) * w * q + UPV * (np.sin(t) * hh * q - .030 * b * (np.cos(t) * .5 + .5)))
        F = [[i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j] for i in range(n - 1) for j in range(m)] + [list(range(m)), [(n - 1) * m + j for j in range(m)][::-1]]; V = A(V); nn = K.nrm(V, F); cc = V.reshape(n, m, 3).mean(1).repeat(m, 0); return [(V, F if (nn * (V - cc)).sum() > 0 else [f[::-1] for f in F], mat)]
    return Comp('hoodd', mk(1), K.joinp(mk(0)), W=lambda V: np.tile(one('chest') * .75 + one('neck') * .25, (len(V), 1)), dens=1., ext=.018)
def hoodup(mat='rubt'):
    """방독면 위로 덮은 방역 두건: 얼굴 자리만 뚫림"""
    # 앞쪽 천을 방독면 둘레에 밀착시킨 뒤 얼굴 자리를 뚫는다(고무 테가 방독면 가장자리를 덮음)
    Hv = np.array(hood_surface(26, .010)).copy(); c = A([0, 1.622, .036]); r = A([.090, .150, .122]) + .0165; d = Hv - c; P = c + d / np.linalg.norm(d / r, axis=1)[:, None]; t = (sst(.005, .065, Hv[:, 2]) * sst(1.470, 1.520, Hv[:, 1]))[:, None]; hs = Surf(Hv * (1 - t) + P * t, HF)
    k = lambda V: np.where(V[:, 2] > .05, ((abs(V[:, 0] / .0755) ** 3 + abs((V[:, 1] - 1.620) / .093) ** 3) ** (1 / 3) - 1) * .08, .05); X, G, W, nn, L = cutsurf(hs, HW, k, .004); o = lib.mesh('hu', X, G); lib.mod(o, 'SUBSURF', levels=3); lib.apply(o); V = lib.vco(o).copy(); F2 = [list(p.vertices) for p in o.data.polygons]; bpy.data.objects.remove(o); n2 = K.nrm(V, F2); n2 = n2 if (n2 * (V - V.mean(0))).sum() > 0 else -n2; a = np.arctan2(V[:, 0], V[:, 2] - .03); y = V[:, 1]; d = .0026 * (np.sin(a * 4 + y * 70 + np.sin(y * 50)) + .6 * np.sin(-a * 7 + y * 100) + .4 * np.sin(y * 160 + a * 5)) * (.35 + .65 * sst(1.66, 1.54, y)); u = np.zeros(len(V)) + .1; return Comp('head', [(V + n2 * d[:, None], F2, mat, {'seam': np.minimum(abs(V[:, 0]) * 1. + .0, .1), 'along': y})], (X, G), tris=760, W=xfer(Surf(X, G), W), dens=.95, ext=.012)
def inner_(*s): return type('M', (), {'near': lambda self, p: min((q.near(p) for q in s), key=lambda h: h[3])})()
def dress(top, tmat, leg, lmat, boot, glove, pad, HS, rubber=False, **kw):
    bt, BS = boots(boot); gl, GS = gloves(glove, pad, hard_k=kw.get('hard', True)); js, JS = cloth(top, tmat, inner_(SKINS, GS, HS), hidden_torso); ps, PS = cloth(leg, lmat, inner_(SKINS, BS)); return [js, ps, bt, gl], JS, PS
def skirt(name, mat, JS): c, _ = cloth(name, mat, SKINS); return c
def bcell():
    mats.DEF.update(skinb=lambda k: mats.skin(k, '#8f6e5b', .3, '#1c1512'), hairb=lambda k: mats.hair(k, '#17110d')); M_ = [(YF, 1), ('macrodetails/universal-female-young-averagemuscle-averageweight', 1), ('chin/chin-width-decr', .3)]; hd, HS = face(M_, 'skinb'); HB = Surf(hood_surface(16, .004), HF)
    C, JS, PS = dress('field', 'twill', 'cargo', 'twill', 'bootb', 'glove', 'gleat', HB); C += [hd, haircap(HS, 'hairb', back=1.60, off=.0080), strand_ball((0, 1.645, -.083), (.036, .032, .026), 'hairb'), gaiter(HS, 'knitg', top=1.545), halfmask(2, neck=Surf(body.smooth(HS.V, HL, 8, .5) + HN * .010, HS.F)), glasses('lensa'), skirt('skirtf', 'twill', JS)]; return C + belt(pouch=('mag', 'med', 'dump', 'mag'), hol=True) + legpockets(PS) + armpockets(JS)
def macro():
    hd = hoodup('rubt'); HB = Surf(hood_surface(26, .010), HF); C, JS, PS = dress('hazt', 'rubt', 'hazp', 'rubt', 'boot', 'rubber', 'plast', HB); C += [hd, gasmask()]; return C + belt(pouch=('dump', 'mag', 'dump', 'med'), hol=True) + cuffs('yel')
def cuffs(mat):
    """소매·바지 끝을 막은 테이프"""
    R = []; 
    for s, nm in ((1, 'cfL'), (-1, 'cfR')):
        a, b = P[BI['haL']] * [s, 1, 1], P[BI['laL']] * [s, 1, 1]; ax = nz(b - a); c = a + ax * .038; x = nz(np.cross(ax, (0, 0, 1))); y = np.cross(ax, x); d = load('hazt'); S = limb(Surf(d['V'], d['F'].tolist()), d['V'], lambda v: v[0] * s > .3); r = []
        for t in np.linspace(0, 2 * np.pi, 41): e = x * np.cos(t) + y * np.sin(t); h = S.ray(c + e * .2, -e); r.append((h[0] if h else c + e * .04) + e * .002)
        r = A(r); r = (r + np.roll(r, 1, 0) + np.roll(r, -1, 0)) / 3; r[-1] = r[0]; n = nz(r - c); R.append(Comp(nm, K.strip(r, n, .034, .0016, mat, wave=.3), K.joinp(K.strip(r[::4], n[::4], .034, .0025)), W=rigid(**{('lt' + 'LR'[s < 0]): .8, ('la' + 'LR'[s < 0]): .2}), dens=.9))
    return R
def nk():
    mats.DEF.update(skinn=lambda k: mats.skin(k, '#8a6855', .35, '#120e0c'), hairn=lambda k: mats.hair(k, '#0f0d0d')); M_ = [(YF, 1), ('macrodetails/universal-female-young-averagemuscle-averageweight', 1), ('chin/chin-triangle', .3), ('nose/nose-width2-decr', .4)]; hd, HS = face(M_, 'skinn'); HB = Surf(hood_surface(16, .004), HF)
    C, JS, PS = dress('shirt', 'rip', 'slim', 'twill', 'boot', 'glove', 'gleat', HB, hard=False); tl = K.spl([(0, 1.684, -.070), (0, 1.690, -.104), (.004, 1.662, -.124), (.006, 1.605, -.128), (.004, 1.548, -.122), (.0, 1.505, -.112)], 40); r = np.interp(np.linspace(0, 1, 40), [0, .08, .3, .7, 1], [.017, .016, .023, .019, .004]); th = K.tube(tl, r, 'hairn', seg=22); V = th[0][0]; c = tl.repeat(22, 0); j = np.tile(np.arange(22), 40); V = c + (V - c) * (1 + .12 * np.sin(j * 1.43 * 3 + np.arange(len(V)) // 22 * .15))[:, None]; th = [(V, th[0][1], 'hairn')] + K.lathe(tl[3], tl[4] - tl[2], [(.018, -.006), (.0205, 0), (.018, .006)], 'rubber', seg=20)
    C += [hd, haircap(HS, 'hairn', back=1.60), Comp('tail', th, K.joinp(K.tube(tl[[0, 4, 12, 20, 28, 39]], r[[0, 4, 12, 20, 28, 39]] * 1.05, hi=False, seg=7)), W=lambda V: np.array([one('head') * (1 - t) + one('neck') * t for t in sst(1.64, 1.53, V[:, 1]) * .6]), dens=.9, ext=.012), gaiter(HS, 'knitk'), glasses('lens', .150, .042)]; return C + belt(pouch=('mag', 'dump', 'med', ''), hol=True) + legpockets(PS, .14, .15) + armpockets(JS)
def dend():
    mats.DEF.update(skind=lambda k: mats.skin(k, '#8c6a53', .2, '#14100d'), haird=lambda k: mats.hair(k, '#15110e')); M_ = body.M + [('head/head-rectangular', .5), ('chin/chin-width-incr', .4)]; hd, HS = face(M_, 'skind'); HB = Surf(hood_surface(16, .004), HF)
    C, JS, PS = dress('field', 'twill', 'cargo', 'twill', 'bootb', 'gloveb', 'gleatb', HB); C += [hd, haircap(HS, 'haird', strand=.0011, off=.0070), halfmask(1, 'rubber', neck=Surf(body.smooth(HS.V, HL, 8, .5), HS.F)), goggles(HSM, 'lensa'), hood_down(JS), skirt('skirtf', 'twill', JS)]; return C + belt(pouch=('tube', 'mag', 'dump', 'med'), hol=True) + legpockets(PS) + armpockets(JS)
def helix():
    mats.DEF.update(skinh=lambda k: mats.skin(k, '#947260', 1., '#4a4642'), hairh=lambda k: mats.hair(k, '#5a5855')); M_ = [('macrodetails/asian-male-old', .6), ('macrodetails/asian-male-young', .4), ('macrodetails/universal-male-young-averagemuscle-averageweight', 1), ('head/head-square', .4), ('nose/nose-hump-incr', .4)]; hd, HS = face(M_, 'skinh'); HB = Surf(hood_surface(16, .004), HF)
    C, JS, PS = dress('smock', 'twill', 'slim', 'twill', 'bootb', 'gloveb', 'gleatb', HB); C += [hd, haircap(HS, 'hairh', strand=.0011, off=.0045, hl=1.728), shemagh(JS, HS), glasses('lens', .150, .044), skirt('skirts', 'twill', JS)]; return C + belt(pouch=('med', 'mag', 'dump', 'tube'), hol=True) + armpockets(JS)
WHO = {'tcell': tcell, 'bcell': bcell, 'macro': macro, 'nk': nk, 'dend': dend, 'helix': helix}
if __name__ == '__main__':
    import sys, bake
    for n in sys.argv[1:]: lib.clear(); mats.reset(); bake.run(WHO[n](), n)
