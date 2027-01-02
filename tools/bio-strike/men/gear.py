# 상점 장비: 철모·조끼·배낭·보호대. 표준 몸에 맞춰 만들고, 게임에서 사람마다 같은 체형 함수로 맞춤
import sys, numpy as np, body, kit as K, garments as GM, lib, mats, suit as S0, bpy
from kit import A, nz, Surf
from bake import Comp, OUT
BI, P, V0, TF, TL, N0 = S0.BI, S0.P, S0.V0, S0.TF, S0.TL, S0.N0; D = np.pi / 180; UP = A([0, 1., 0])
# ---------- 네 가지 윗옷을 모두 덮는 바탕 면 ----------
def envelope(names, pad, sm=10, lim=.07, base=25, fin=6):
    V = body.smooth(V0, TL, base, .5); n = K.nrm(V, TF); n = n if (n * (V - V.mean(0))).sum() > 0 else -n; d = np.zeros(len(V))
    for nm in names:
        g = S0.load(nm); s = Surf(g['V'], g['F'].tolist())
        for i in range(len(V)):
            h = s.ray(V[i] + n[i] * lim, -n[i])
            if h is not None: d[i] = max(d[i], lim - np.linalg.norm(h[0] - V[i] - n[i] * lim))
    d = np.clip(body.smooth(d[:, None], TL, sm, .6)[:, 0], .004, lim) + pad; return Surf(body.smooth(V + n * d[:, None], TL, fin, .5), TF)
ENV = envelope(('shirt', 'field', 'hazt', 'smock'), .003); LEG = envelope(('cargo', 'slim', 'hazp'), .004, base=8, fin=3); ENVA = envelope(('shirt', 'field', 'hazt', 'smock'), .005, 6, base=5, fin=2)
TOR = S0.limb(ENV, V0, lambda v: abs(v[0]) < .20 and .95 < v[1] < 1.50)
def soft(c, s, r=.02, bul=0., amp=0., seed=0, R=None, mat='cord', hi=True, n=36, m=4, sag=0.):
    """속이 찬 천 주머니: 둥근 상자 + 부풀기 + 구김"""
    s = A(s, float) / 2; r = min(r, s.min() * .98); g = np.linspace(-1, 1, n if hi else m); g = np.sign(g) * abs(g) ** .8 if not hi else g; V, F = [], []; rng = np.random.default_rng(seed); Kk = rng.normal(size=(7, 3)) * 42; ph = rng.uniform(0, 6.28, 7)
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; b = len(V); k = len(g)
            for p in g:
                for q in g:
                    x = np.zeros(3); x[ax], x[u], x[v] = sg * s[ax], p * s[u], q * s[v]; i = np.clip(x, -(s - r), s - r); d = nz(x - i); x = i + d * r; f = (1 - p * p) * (1 - q * q); x[ax] += sg * bul * f; x[1] -= sag * f * (ax == 2)
                    if hi and amp: x += d * amp * (np.sin(Kk @ x + ph).sum() / 3 - .3) * min(1, 2.5 * (1 - max(abs(p), abs(q))) + .25)
                    V.append(x)
            for i in range(k - 1):
                for j in range(k - 1): q = [b + i * k + j, b + (i + 1) * k + j, b + (i + 1) * k + j + 1, b + i * k + j + 1]; F.append(q if sg > 0 else q[::-1])
    V, F = K.weld(A(V), F); return [(V @ (R.T if R is not None else np.eye(3)) + A(c), F, mat)]
def surfpt(ang, y, off=0., S=None):  # 몸통 둘레의 점 (각 0 = 앞, 90 = 왼쪽)
    a = ang * D; d = A([np.sin(a), 0, np.cos(a)]); c = A([0, y, -.005]); h = (S or TOR).ray(c + d * .6, -d); n = nz(h[1] * [1, .35, 1] + d * .6); return h[0] + n * off, n
def ring(y, off, n, a0=-180, a1=180, S=None):
    X = [surfpt(a, y, 0, S) for a in np.linspace(a0, a1, n)]; Q, N = A([x[0] for x in X]), A([x[1] for x in X])
    for _ in range(3): Q[1:-1] = Q[1:-1] * .5 + (Q[2:] + Q[:-2]) * .25; N[1:-1] = N[1:-1] * .5 + (N[2:] + N[:-2]) * .25
    N = nz(N); return Q + N * off, N
def panel(y, w, h, t, front=True, mat='cord', hw=None, off=0., rc=.03, wr=.0012, hi=True, lo=(7, 7), sink=.03, stitch=True, bulge=.004):
    return K.wrap(TOR, A([0, y, 0]), (0, 0, 1 if front else -1), UP, w, h, t, off=off, hi=hi, rc=rc, p=7, hw=hw, lo=lo, bulge=bulge, wr=wr, mat=mat, sink=sink, stitch=stitch, du=.007, seed=3)
def sash(y, w, t, a0, a1, mat='cord', hi=True, off=0., nl=9): Q, N = ring(y, off, 60 if hi else nl, a0, a1); return K.strip(Q, N, w, t, mat)
def molle(y0, y1, w, t, front, mat='web', step=.038, x0=0.):
    """가로 웨빙 줄과 세로 박음 자국"""
    R = []; z = 1 if front else -1
    for y in np.arange(y0, y1 + .001, step):
        X = np.linspace(-w / 2, w / 2, 40) + x0; Q, N = [], []
        for x in X: h = TOR.ray((x, y, z * .6), (0, 0, -z)); Q.append(h[0]); N.append(nz(h[1] * .4 + A([0, 0, z]) * .6))
        Q = body_sm(A(Q)); N = nz(body_sm(A(N))); Q = Q + N * (t + .0035); R += K.strip(Q, N, .024, .0016, mat)
        for i in range(2, 40, 5): R += K.box(Q[i] + N[i] * .0014, (.0022, .024, .0018), .0006, K.frame(N[i]), 'thread')
    return R
def body_sm(Q):
    for _ in range(4): Q = Q.copy(); Q[1:-1] = Q[1:-1] * .5 + (Q[2:] + Q[:-2]) * .25
    return Q
def at(x, y, off, front=True):
    z = 1 if front else -1; h = TOR.ray((x, y, z * .6), (0, 0, -z)); n = nz(h[1] * [.5, .15, .5] + A([0, 0, z]) * .6); return h[0] + n * off, n
def pouch(x, y, w, h, t, off, flap=.4, mat='cord', front=True, seed=1, bul=.006, pull=True, lo=3):
    q, n = at(x, y, off, front); n = nz(n * [1, 0, 1]); R = K.frame(n); c = q + n * t / 2; hi = soft(c, (w, h, t), .012, bul, .0022, seed, R, mat); l = soft(c, (w, h, t + .004), .010, 0, 0, 0, R, hi=False, m=lo)
    if flap: f = c + UP * (h * (.5 - flap / 2) + .003) + n * .004; hi += soft(f, (w + .005, h * flap, t + .006), .010, bul * .7, .0015, seed + 1, R, mat); l += soft(f, (w + .005, h * flap, t + .008), .008, 0, 0, 0, R, hi=False, m=2)
    if flap and pull: g = c + UP * (h * (.5 - flap) - .004) + n * (t / 2 + .006); hi += K.box(g, (w * .32, .028, .0035), .001, R, 'web') + K.box(g + UP * .005 + n * .003, (w * .22, .013, .005), .002, R, 'plast')
    return hi, l, c, n, R
def mags(xs, y, off, k=1, t=.026, h=.13, w=.070, mat='cord'):
    """탄창 주머니: 위로 탄창 끝과 고무줄이 보임"""
    hi, lo = [], []
    for i, x in enumerate(xs):
        q, n = at(x, y, off); n = nz(n * [1, 0, 1]); R = K.frame(n); c = q + n * t / 2; hi += soft(c, (w, h, t), .010, .003, .0018, 5 + i, R, mat) + K.box(c + UP * (h / 2 + .012), (w - .012, .05, t - .006), .004, R, 'plast', n=3) + K.box(c + UP * (h / 2 + .036), (w - .008, .007, t - .002), .002, R, 'plast'); lo += K.box(c, (w, h, t + .002), .007, R, hi=False) + K.box(c + UP * (h / 2 + .019), (w - .010, .042, t - .004), .002, R, hi=False)
        b = [c + R[:, 0] * s * (w / 2 - .004) * .5 + n * (t / 2 + .003) for s in (-1, 1)]; hi += K.strip([c + n * (t / 2 + .0015) - UP * .03, c + n * (t / 2 + .0025) + UP * (h / 2 - .01), c + n * (t / 2 + .001) + UP * (h / 2 + .03), c + UP * (h / 2 + .0425)], [n, n, nz(n + UP * .6), UP], .012, .0018, 'webk'); hi += K.strip(A([c + R[:, 0] * u * (w / 2) + n * (t / 2 + .002) + UP * (h * .18) for u in np.linspace(-.98, .98, 8)]), np.tile(n, (8, 1)), .022, .0015, 'web')
    return hi, lo
def shoulder(w=.062, t=.014, off=.0, x=.092, mat='cord', hi=True, n=40, y0=1.375, y1=1.375, xb=None):
    """어깨끈: 앞판 위 → 어깨 → 등판 위"""
    R = []
    for s in (1, -1):
        xb_ = xb or x; pts = [(s * x, y0, .13), (s * (x + .010), 1.43, .09), (s * (x + .016), 1.475, .01), (s * (xb_ + .008), 1.43, -.09), (s * xb_, y1, -.13)]; Q, N = K.path(ENV, pts, off, n, tow=lambda q, s=s: (s * .075, 1.30, .0) if q[1] < 1.36 else (q[0] * .9, 1.36, .0)); Q, N = (Q, N) if hi else (Q[::3], N[::3]); R += K.strip(Q, N, w, t, mat)
    return R
def radio(x, y, off, ang=0):
    q, n = at(x, y, off); n = nz(n * [1, 0, 1]); R = K.frame(n); c = q + n * .018; hi = soft(c, (.062, .115, .034), .010, .003, .0015, 8, R, 'cord') + K.box(c + UP * .068, (.054, .030, .028), .004, R, 'plast', n=4) + K.lathe(c + UP * .08 + R[:, 0] * .014, UP, [(0, 0), (.0075, 0), (.0075, .014), (.006, .016), (0, .016)], 'plast', seg=20) + K.tube(K.spl([c + UP * .08 - R[:, 0] * .016, c + UP * .14 - R[:, 0] * .017, c + UP * .20 - R[:, 0] * .022], 14), .0042, 'rubber', seg=8); lo = K.box(c + UP * .012, (.062, .140, .034), .006, R, hi=False) + K.tube([c + UP * .08 - R[:, 0] * .016, c + UP * .20 - R[:, 0] * .022], .0048, hi=False, seg=4); return hi, lo
def tourniquet(x, y, off):
    q, n = at(x, y, off); R = K.frame(nz(n * [1, 0, 1])); c = q + n * .012; return soft(c, (.045, .10, .022), .009, .002, .002, 4, R, 'webk') + K.tube([c + n * .014 - UP * .045, c + n * .014 + UP * .045], .0045, 'plast', seg=10) + K.box(c + n * .011, (.047, .014, .008), .002, R, 'red'), K.box(c, (.045, .10, .026), .006, R, hi=False)
TW = S0.torsoW
def add(C, name, tag, hi, lo, W, dens=1., ext=.014): C.append(Comp(name, hi, K.joinp(lo) if lo else None, W=W, dens=dens, ext=ext, tag=tag))
FW = lambda top: (lambda t: 1 - .0 * t if t < .55 else 1 - top * GM.sstep(.55, .95, np.float64(t)))  # 위로 갈수록 좁아지는 판
def buckle(c, R, w=.045): return K.box(c, (w, .026, .009), .003, R, 'plast') + K.box(c + R[:, 2] * .003, (w * .5, .018, .008), .002, R, 'plast')
# ---------- 조끼 4가지 (모두 등판 두께가 같아 어느 배낭이나 맞음) ----------
BK = .030
_BW = []
def clothW(V):
    """몸(옷)과 같은 뼈 가중치"""
    if not _BW: _BW.append(S0.xfer(S0.Surf(V0, TF), S0.TWs))
    return _BW[0](np.asarray(V, float))
def shW(V):
    """몸통은 판처럼 단단하게, 어깨 위는 옷을 따라감"""
    V = np.asarray(V, float); t = GM.sstep(1.365, 1.425, V[:, 1])[:, None]; return TW(V) * (1 - t) + clothW(V) * t
def slW(V):
    """어깨끈: 판에 박음질된 아래 끝만 몸통을 따르고 나머지는 옷을 따라감"""
    V = np.asarray(V, float); t = GM.sstep(1.355, 1.385, V[:, 1])[:, None]; return TW(V) * (1 - t) + clothW(V) * t
def vest_plate():
    C = []; hi = panel(1.262, .292, .318, .030, hw=FW(.22)) + molle(1.145, 1.30, .262, .030, True) + panel(1.262, .292, .318, BK, False, hw=FW(.18)) + molle(1.145, 1.36, .255, BK, False); lo = panel(1.262, .292, .318, .036, hw=FW(.22), hi=False) + panel(1.262, .292, .318, BK + .005, False, hw=FW(.18), hi=False)
    hi += panel(1.368, .16, .062, .0035, off=.030, mat='velcro', rc=.008, wr=0, sink=.01) + sum([K.box(at(0, 1.398, .034, False)[0], (.09, .022, .010), .004, None, 'web')], [])
    for s in (1, -1): hi += sash(1.20, .128, .010, s * 50, s * 142, off=.004) + sum([sash(y, .024, .0018, s * 54, s * 138, 'web', off=.0145) for y in (1.158, 1.20, 1.242)], []); lo += sash(1.20, .128, .013, s * 50, s * 142, hi=False, off=.003, nl=6)
    add(C, 'vps', 'vest_plate', shoulder(off=.007), shoulder(off=.006, t=.017, hi=False), slW); q = [K.path(ENV, [(s * .1, 1.43, .09), (s * .1, 1.475, .01)], .016, 2)[0][0] for s in (1, -1)]
    for s in (1, -1): a, n = at(s * .094, 1.392, .034); hi += buckle(a, K.frame(n), .05)
    add(C, 'vp', 'vest_plate', hi, lo, shW); h1, l1 = mags((-.080, 0, .080), 1.188, .0345); h2, l2, *_ = pouch(0, 1.312, .155, .075, .024, .0345, .45, seed=9); h3, l3 = radio(.124, 1.30, .024); h4, l4 = tourniquet(-.125, 1.305, .024); add(C, 'vp2', 'vest_plate', h1 + h2 + h3 + h4, l1 + l2 + l3 + l4, TW)
    h, l, *_ = pouch(-.0, 1.172, .17, .10, .030, BK + .0035, .0, front=False, seed=12); add(C, 'vp3', 'vest_plate_b', h, l, TW); return C
def vest_light():
    C = []; hi = panel(1.262, .285, .300, .012, hw=FW(.30), bulge=.002) + panel(1.262, .285, .300, BK - .008, False, hw=FW(.24), bulge=.008, mat='cord'); lo = panel(1.262, .285, .300, .014, hw=FW(.30), hi=False) + panel(1.262, .285, .300, BK - .004, False, hw=FW(.24), hi=False)
    hi += panel(1.19, .30, .115, .010, off=.011, rc=.014, wr=.002) + molle(1.345, 1.385, .17, .012, True) + molle(1.15, 1.37, .20, BK - .004, False, step=.055); lo += panel(1.19, .30, .115, .012, off=.011, rc=.014, hi=False, lo=(6, 3))
    for s in (1, -1): hi += sash(1.20, .050, .004, s * 52, s * 145, 'web', off=.005); lo += sash(1.20, .050, .007, s * 52, s * 145, hi=False, off=.003, nl=6); q, n = surfpt(s * 92, 1.20, .010); hi += buckle(q, K.frame(n), .05)
    add(C, 'vls', 'vest_light', shoulder(w=.045, t=.008, off=.007, x=.088), shoulder(w=.045, t=.011, off=.006, x=.088, hi=False), slW); add(C, 'vl', 'vest_light', hi, lo, shW); h1, l1 = mags((-.116, -.039, .039, .116), 1.185, .0215, h=.115, w=.066, t=.024); h3, l3 = radio(.085, 1.345, .016); add(C, 'vl2', 'vest_light', h1 + h3, l1 + l3, TW); return C
def vest_heavy():
    C = []; hi = panel(1.255, .310, .345, .040, hw=FW(.16)) + molle(1.135, 1.325, .280, .040, True) + panel(1.255, .310, .345, BK, False, hw=FW(.14)) + molle(1.14, 1.37, .27, BK, False); lo = panel(1.255, .310, .345, .046, hw=FW(.16), hi=False) + panel(1.255, .310, .345, BK + .005, False, hw=FW(.14), hi=False)
    for s in (1, -1): hi += sash(1.20, .170, .020, s * 46, s * 145, off=.004) + sum([sash(y, .024, .0018, s * 52, s * 140, 'web', off=.0245) for y in (1.14, 1.18, 1.22, 1.26)], []); lo += sash(1.20, .170, .023, s * 46, s * 145, hi=False, off=.003, nl=7)
    add(C, 'vhs', 'vest_heavy', shoulder(w=.075, t=.018, off=.007), shoulder(w=.075, t=.021, off=.006, hi=False), slW)
    # 목 보호대: 뒤가 높은 깃
    for hh in (1, 0):
        n = 60 if hh else 14; a = np.linspace(-118, 118, n) * D + np.pi; c = A([0, 1.452, -.012]); V, F = [], []
        prf = [(.088, 0.), (.094, .03), (.099, .062), (.1035, .066), (.108, .062), (.109, .03), (.112, -.006)] if hh else [(.088, .0), (.100, .066), (.109, .060), (.112, -.006)]
        for x in a: e = .45 + .55 * np.cos((x - np.pi) * .72); V += [[np.sin(x) * r * 1.02, c[1] + .006 + z * e - .016 * (1 - e), c[2] + np.cos(x) * r * .92] for r, z in prf]
        m = len(prf); F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)] + [[i for i in range(m)], [(n - 1) * m + i for i in range(m)][::-1]]; q = [(A(V), K.orient(A(V), F, (0, 1.47, -.1)), 'cord')]
        if hh: hi += q
        else: lo += q
    # 사타구니 보호판
    fl = lambda hh: K.wrap(S0.WAIST if 0 else LEG, A([0, .955, .02]), (0, -.05, 1), UP, .165, .19, .020 if hh else .024, off=.014, rc=.04, p=6, hw=lambda t: .62 + .38 * min(1, t * 1.5), mat='cord', sink=.006, wr=.002, hi=hh, lo=(4, 4), du=.007); hg = fl(True); lg = fl(False)
    add(C, 'vh', 'vest_heavy', hi, lo, shW); add(C, 'vhg', 'vest_heavy', hg, lg, lambda V: np.tile(S0.one('hip'), (len(V), 1)))
    for s, nm in ((1, 'vhl'), (-1, 'vhr')):  # 어깨 덮개
        a = P[BI['uaL']] * [s, 1, 1]; e = P[BI['laL']] * [s, 1, 1]; u = nz(a - e); arm = S0.limb(ENV, V0, lambda v: v[0] * s > .12); o = a * .86 + e * .14; n = nz(A([s * .9, .8, 0])); kw = dict(cyl=.078, rc=.04, p=5, sink=.01); h = K.wrap(arm, o, n, u, .215, .175, .014, off=.010, mat='cord', wr=.0016, du=.007, **kw) + K.wrap(arm, o - u * .05, n, u, .19, .020, .003, off=.0245, mat='web', stitch=False, **{**kw, 'rc': .006}) + K.wrap(arm, o - u * .01, n, u, .19, .020, .003, off=.0245, mat='web', stitch=False, **{**kw, 'rc': .006}); l = K.wrap(arm, o, n, u, .215, .175, .018, off=.010, hi=False, lo=(6, 5), **kw); sd = 'L' if s > 0 else 'R'; add(C, nm, 'vest_heavy', h, l, S0.rigid(**{'ua' + sd: .75, 'cl' + sd: .25}))
    h1, l1 = mags((-.082, 0, .082), 1.175, .0455); h2, l2, *_ = pouch(0, 1.315, .175, .085, .028, .0455, .45, seed=21); h3, l3 = radio(.128, 1.315, .032); add(C, 'vh2', 'vest_heavy', h1 + h2 + h3, l1 + l2 + l3, TW); return C
def vest_medic():
    C = []; hi = panel(1.262, .290, .312, .018, hw=FW(.24)) + molle(1.15, 1.19, .262, .018, True) + panel(1.262, .290, .312, BK, False, hw=FW(.2)) + molle(1.15, 1.36, .25, BK, False, step=.05); lo = panel(1.262, .290, .312, .024, hw=FW(.24), hi=False) + panel(1.262, .290, .312, BK + .005, False, hw=FW(.2), hi=False)
    for s in (1, -1): hi += sash(1.20, .10, .008, s * 50, s * 142, off=.004); lo += sash(1.20, .10, .011, s * 50, s * 142, hi=False, off=.003, nl=6)
    add(C, 'vms', 'vest_medic', shoulder(w=.055, t=.011, off=.007), shoulder(w=.055, t=.014, off=.006, hi=False), slW); add(C, 'vm', 'vest_medic', hi, lo, shW)
    h1, l1, *_ = pouch(.078, 1.190, .135, .115, .045, .0235, .5, seed=31); h2, l2, c, n, R = pouch(-.078, 1.190, .135, .115, .042, .0235, .5, seed=33); h1 += K.box(c + n * .029 - UP * .025, (.040, .007, .003), .001, R, 'yel') + K.box(c + n * .029 - UP * .037, (.040, .007, .003), .001, R, 'white')
    for i, x in enumerate((-.102, -.074, -.046)):  # 시료관
        q, n = at(x, 1.325, .024); hh = K.lathe(q + n * .010 - UP * .045, UP, [(0, 0), (.006, .002), (.0098, .008), (.0098, .07), (0, .07)], ('vial', 'vialb', 'vial')[i], seg=20) + K.lathe(q + n * .010 + UP * .025, UP, [(0, 0), (.0115, 0), (.0115, .018), (.010, .020), (0, .020)], 'white', seg=20); h1 += hh; l1 += K.box(q + n * .010, (.021, .090, .021), .004, K.frame(nz(n * [1, 0, 1])), hi=False)
    q, n = at(-.074, 1.315, .025); h1 += K.strip([at(x, 1.312, .038)[0] for x in np.linspace(-.122, -.026, 9)], [n] * 9, .026, .002, 'web'); q, n = at(.07, 1.33, .022); cc = q + n * .006; h1 += K.lathe(cc, n, [(0, 0), (.036, 0), (.038, .004), (.038, .026), (.034, .031), (.027, .031), (.026, .027), (.012, .027), (.011, .031), (0, .031)], 'filt', seg=40); l1 += K.lathe(cc, n, [(.038, 0), (.038, .027), (.033, .031), (0, .031)], hi=False, seg=10)
    for k in range(10): a = k * 36 * D; R = K.frame(n); h1 += K.box(cc + n * .0285 + (R[:, 0] * np.cos(a) + R[:, 1] * np.sin(a)) * .019, (.004, .011, .003), .001, R @ GM.rot((0, 0, 1), k * 36 - 90), 'plast')
    add(C, 'vm2', 'vest_medic', h1 + h2, l1 + l2, TW); return C
# ---------- 배낭 3가지 (pk 뼈) ----------
ZB = at(0, 1.27, BK + .007, False)[0][2]; PKW = S0.rigid(pk=1)
def straps(off=.020, mat='cord'):
    hi, lo = [], []
    for s in (1, -1):
        pts = [(s * .088, 1.365, -.17), (s * .104, 1.45, -.09), (s * .112, 1.485, .01), (s * .112, 1.43, .10), (s * .128, 1.33, .13), (s * .165, 1.225, .06), (s * .15, 1.16, -.06), (s * .125, 1.13, -.15)]
        tw = lambda q, s=s: (s * .075, min(q[1], 1.36), 0); 
        Q7, N7 = K.path(TOR, pts, off, 70, tow=tw); pick = np.r_[0:69:3, 69]
        for h, n in ((hi, 70), (lo, len(pick))): Q, N = (Q7, N7) if h is hi else (Q7[pick], N7[pick]); w = np.interp(np.linspace(0, 1, 70) if h is hi else pick / 69., [0, .1, .55, .62, 1], [.05, .062, .058, .026, .026]); h += K.strip(Q, N, w, .009 if h is hi else .011, mat)
        Q, N = K.path(TOR, pts, off + .0095, 70, tow=tw); hi += K.strip(Q[8:40], N[8:40], .024, .0016, 'web'); hi += buckle(Q[41], K.frame(N[41]), .034)
    return hi, lo
def strapW(V):
    V = np.asarray(V, float); t = GM.sstep(1.24, 1.32, V[:, 1])[:, None]; return TW(V) * (1 - t) + clothW(V) * t
def pack_base(tag, C): h, l = straps(); add(C, tag + 's', tag, h, l, strapW)
def pack_assault():
    C = []; z = ZB - .078; hi = soft((0, 1.285, z), (.285, .405, .150), .045, .014, .0055, 41, n=64) + soft((0, 1.235, z - .098), (.225, .235, .050), .022, .010, .0042, 43, n=48) + soft((0, 1.415, z - .084), (.205, .085, .030), .014, .006, .003, 44, n=36); lo = soft((0, 1.285, z), (.290, .41, .160), .045, hi=False, m=4) + soft((0, 1.235, z - .098), (.226, .236, .058), .018, hi=False, m=3) + soft((0, 1.415, z - .084), (.206, .086, .036), .010, hi=False, m=2)
    for y in (1.16, 1.20, 1.24, 1.28): hi += K.box((0, y, z - .1265 - .007 * (1 - ((y - 1.235) / .12) ** 2)), (.19, .023, .0025), .001, None, 'web')
    for s in (1, -1):
        for y in (1.17, 1.38): hi += K.strip(A([(s * .147, y, z + .07), (s * .150, y, z + .0), (s * .140, y - .004, z - .07), (s * .105, y - .006, z - .105 if y < 1.3 else z - .092)]), nz(A([(s, 0, 0), (s, 0, 0), (s, 0, -.6), (s * .4, 0, -1)])), .022, .0022, 'web') + buckle(A([s * .152, y, z + .01]), K.frame((s, 0, 0)), .036)
    hi += K.tube(K.spl([(.05, 1.485, z + .05), (.03, 1.515, z + .045), (-.03, 1.515, z + .045), (-.05, 1.485, z + .05)], 24), .007, 'web', seg=10) + K.strip([(x, 1.345 + .0 * x, z - .081 - .006) for x in np.linspace(-.12, .12, 20)], [(0, .2, -1)] * 20, .008, .002, 'plast') + K.box((.03, 1.365, z - .1045), (.085, .030, .003), .001, None, 'velcro'); add(C, 'pa', 'pack_assault', hi, lo, PKW, .9); pack_base('pack_assault', C); return C
def pack_sampler():
    C = []; z = ZB - .085; hi = K.box((0, 1.275, z), (.305, .385, .165), .022, None, 'paint', n=6) + K.box((0, 1.275, z - .004), (.311, .016, .171), .004, None, 'rubber') + K.box((0, 1.345, z - .083), (.225, .135, .010), .008, None, 'paint', n=4) + K.box((0, 1.335, z - .090), (.11, .05, .003), .001, None, 'white') + K.box((-.03, 1.338, z - .092), (.030, .030, .002), .001, None, 'yel') ; lo = K.box((0, 1.275, z), (.306, .386, .168), .018, hi=False) + K.box((0, 1.345, z - .083), (.226, .136, .016), .004, hi=False)
    for i in range(3): hi += K.box((.022, 1.348 - i * .010, z - .092), (.045, .004, .002), .0005, None, 'plast')
    for s in (1, -1):
        for y in (1.105, 1.445): hi += K.box((s * .135, y, z), (.045, .045, .178), .010, None, 'rubber', n=4)
        hi += K.box((s * .095, 1.275, z - .086), (.030, .050, .012), .003, None, 'metal') + K.box((s * .095, 1.262, z - .093), (.022, .030, .008), .002, None, 'plast')
    for i in range(5): x = (i - 2) * .044; hi += K.lathe((x, 1.125, z - .104), UP, [(0, 0), (.011, .003), (.0155, .012), (.0155, .085), (0, .085)], ('vial', 'vialb', 'yel', 'vial', 'vialb')[i], seg=24) + K.lathe((x, 1.208, z - .104), UP, [(0, 0), (.0178, 0), (.0178, .022), (.016, .025), (0, .025)], 'white', seg=24)
    hi += K.box((0, 1.165, z - .104), (.235, .020, .042), .004, None, 'plast') + K.box((0, 1.117, z - .100), (.235, .018, .046), .004, None, 'plast'); lo += K.box((0, 1.175, z - .102), (.236, .125, .038), .006, hi=False)
    hi += K.lathe((.085, 1.465, z), UP, [(0, 0), (.046, 0), (.048, .004), (.048, .045), (.044, .052), (.020, .052), (.018, .062), (0, .062)], 'filt', seg=44) + sum([K.box((.085 + np.cos(a) * .0485, 1.49, z + np.sin(a) * .0485), (.003, .036, .004), .001, K.frame((np.cos(a), 0, np.sin(a))), 'plast') for a in np.linspace(0, 2 * np.pi, 17)[:-1]], []); lo += K.lathe((.085, 1.465, z), UP, [(.0485, 0), (.0485, .046), (.040, .052), (0, .053)], hi=False, seg=10)
    T = K.spl([(.085, 1.522, z), (.05, 1.565, z + .01), (-.05, 1.545, z + .02), (-.105, 1.47, z + .01), (-.11, 1.455, z)], 60); hi += K.tube(T, .010, 'rubber', rib=.14, seg=14); lo += K.tube(T[::8], .011, hi=False, seg=5); add(C, 'ps', 'pack_sampler', hi, lo, PKW, .9); pack_base('pack_sampler', C); return C
def pack_tank():
    C = []; z = ZB - .075; hi = K.box((0, 1.28, ZB - .010), (.27, .42, .018), .006, None, 'plast', n=4); lo = K.box((0, 1.28, ZB - .010), (.27, .42, .020), .003, hi=False)
    for s in (1, -1):
        c = A([s * .070, 1.075, z]); R0 = [(0, 0), (.03, .002), (.052, .014), (.0625, .036), (.0625, .345), (.055, .372), (.036, .390), (.018, .396), (.018, .410), (0, .410)]; hi += K.lathe(c, UP, R0, 'paint', seg=48) + sum([K.lathe(c + UP * y, UP, [(.0625, 0), (.0655, .002), (.0655, .022), (.0625, .024)], m, seg=48) for y, m in ((.075, 'plast'), (.285, 'plast'), (.20, 'yel'))], []) + K.lathe(c + UP * .408, UP, [(0, 0), (.013, 0), (.013, .022), (.024, .023), (.024, .034), (0, .035)], 'metal', seg=24); lo += K.lathe(c, UP, [(.03, 0), (.064, .03), (.064, .35), (.034, .392), (.022, .444), (0, .445)], hi=False, seg=10)
        hi += K.box((s * .070, 1.29, z - .0635), (.030, .05, .003), .001, None, 'white')
    T = K.spl([(.07, 1.505, z), (.04, 1.535, z), (-.04, 1.535, z), (-.07, 1.505, z)], 24); hi += K.tube(T, .006, 'metal', seg=10); T2 = K.spl([(0, 1.535, z), (.0, 1.52, z - .03), (.06, 1.44, z - .075), (.14, 1.28, z - .03), (.155, 1.18, z + .03), (.15, 1.12, z + .07)], 70); hi += K.tube(T2, .0095, 'rubber', rib=.12, seg=12); lo += K.tube(T2[::8], .0105, hi=False, seg=5) + K.tube(T[::8], .008, hi=False, seg=4)
    hi += K.lathe((0, 1.505, z - .0), (0, .3, -1), [(0, 0), (.019, 0), (.020, .003), (.020, .012), (.017, .014), (0, .014)], 'white', seg=28) + K.box((0, 1.15, z - .035), (.10, .09, .05), .008, None, 'plast', n=4) + K.box((0, 1.165, z - .061), (.07, .03, .003), .001, None, 'yel'); lo += K.box((0, 1.15, z - .035), (.10, .09, .052), .005, hi=False)
    for y in (1.16, 1.36): hi += K.strip([(x, y, z - np.sqrt(max(0, .066 ** 2 - min(abs(abs(x) - .070), .066) ** 2)) if abs(x) > .070 else z - .066) for x in np.linspace(-.134, .134, 40)], [(x * 3, 0, -1) for x in np.linspace(-.134, .134, 40)], .026, .003, 'webk')
    add(C, 'pt', 'pack_tank', hi, lo, PKW, .9); pack_base('pack_tank', C); return C
# ---------- 철모·모자 ----------
HC = A([0, 1.668, .046]); HWt = S0.rigid(head=1)
def dome(rim, r=(.115, .133, .139), nu=72, nv=26, t=.010, e=.92, mat='paint', hi=True, c=HC, fl=None, liner='velcro'):
    """머리를 덮는 껍데기. rim(a) = 그 방향(0 앞, 180 뒤)의 아래 끝 높이"""
    if not hi: nu, nv = 18, 5
    an = np.linspace(0, 2 * np.pi, nu + 1)[:-1]; V = []; rows = nv + 1
    def pt(a, v, k=0.):
        f0 = np.arcsin(np.clip((rim(a) - c[1]) / (r[1] - k), -.95, .95)); f = f0 + (np.pi / 2 - f0) * v; cs = max(np.cos(f), 0) ** (e if f > 0 else .75); q = A([np.sin(a) * (r[0] - k) * cs, (r[1] - k) * np.sin(f), np.cos(a) * (r[2] - k) * cs]); 
        if fl: q = q * (1 + fl(a, v))
        return c + q
    for i in range(rows): V += [pt(a, i / nv) for a in an]
    F = [[i * nu + j, i * nu + (j + 1) % nu, (i + 1) * nu + (j + 1) % nu, (i + 1) * nu + j] for i in range(nv) for j in range(nu)]; b = len(V); k = 3 if hi else 2
    for i in range(k): V += [pt(a, i * .22 + .002, t) for a in an]
    F += [[j, b + j, b + (j + 1) % nu, (j + 1) % nu] for j in range(nu)]; G = [[b + i * nu + j, b + (i + 1) * nu + j, b + (i + 1) * nu + (j + 1) % nu, b + i * nu + (j + 1) % nu] for i in range(k - 1) for j in range(nu)]; V = A(V); W_, F_ = K.weld(V, F + (G if not hi else [])); o = [(W_, F_ if hi else F_, mat)]
    f = nrmcheck(W_, F_, c); o = [(W_, f, mat)]
    if hi: w2, g2 = K.weld(V, G); o.append((w2, nrmcheck(w2, g2, c, -1), liner))
    return o, pt
def nrmcheck(V, F, c, s=1):
    n = K.nrm(V, F); k = ((V - c) * n).sum(1); return F if np.sign(np.median(k) if s > 0 else k.sum()) == s else [f[::-1] for f in F]
def chin(C, tag):
    hi, lo = [], []
    for s in (1, -1):
        for z0, y0 in ((.062, 1.70), (-.02, 1.665)):
            pts = [(s * .105, y0, z0), (s * .093, 1.62, .045), (s * .076, 1.575, .062), (s * .04, 1.540, .095), (0, 1.530, .108)]; 
            for h, n in ((hi, 34), (lo, 7)): Q, N = K.path(S0.HSM, pts, .008, n, tow=lambda q: (0, min(q[1] + .02, 1.64), .045)); h += K.strip(Q, N, .017, .0025 if h is hi else .004, 'webk')
    hi += K.lathe(A([0, 1.532, .112]) , (0, -.5, 1), [(0, 0), (.016, 0), (.017, .004), (.012, .007), (0, .007)], 'rubber', seg=20, sx=1.5); add(C, tag + 'c', tag, hi, lo, HWt, 1.)
def headset(z=.022, y=1.652, boom=True, band=False):
    hi, lo = [], []
    for s in (1, -1):
        c = A([s * .094, y, z]); d = A([s, .05, 0.]); hi += K.lathe(c, d, [(0, 0), (.031, 0), (.036, .004), (.036, .012), (.032, .015), (.032, .018), (.034, .020), (.033, .030), (.026, .034), (0, .035)], 'plasto', seg=36, sx=.86) + K.box(c + d * .034, (.006, .030, .020), .003, None, 'plast'); lo += K.lathe(c, d, [(.036, 0), (.036, .014), (.033, .031), (0, .035)], hi=False, seg=9, sx=.86)
    if boom: T = K.spl([(.105, y - .012, z + .02), (.100, y - .045, z + .05), (.070, y - .072, z + .105), (.035, y - .078, z + .132)], 24); hi += K.tube(T, .0028, 'rubber', seg=8) + K.box(T[-1], (.026, .013, .013), .005, K.frame(nz(T[-1] - T[-4])), 'rubber'); lo += K.tube(T[[0, 7, 15, 23]], .0035, hi=False, seg=4) + K.box(T[-1], (.026, .013, .013), .004, K.frame(nz(T[-1] - T[-4])), hi=False)
    return hi, lo
def rimf(f, s, b, hc=1.): return lambda a: (lambda x: f * max(0, x) ** .8 + b * max(0, -x) ** .7 + s * (1 - (max(0, x) ** .8 if x > 0 else max(0, -x) ** .7)))(np.cos(a))
def helm(tag, rim, r=(.115, .133, .139), mat='paint', rails=True, nvg=False, cover=False, hs=True):
    C = []; h, pt = dome(rim, r, mat=mat); l, _ = dome(rim, r, hi=False, mat=mat); pn = lambda a, v, o=0.: (lambda p: (p + nz(p - HC) * o, nz((p - HC) / A(r) ** 2)))(pt(a, v)); hi, lo = h, l
    Q = A([pt(a, .004) for a in np.linspace(0, 2 * np.pi, 97)]); hi += K.tube(Q, .0042, 'rubber', seg=8, cap=False)
    for s in (1, -1):
        if rails:
            X = [pn(s * a * D, .10) for a in np.linspace(48, 128, 30)]; hi += K.strip([q for q, n in X], [n for q, n in X], .024, .0065, 'plast') + sum([K.box(X[i][0] + X[i][1] * .007, (.004, .016, .004), .001, K.frame(X[i][1]), 'plast') for i in range(2, 29, 3)], []); Y = X[::7] + X[-1:]; lo += K.strip([q for q, n in Y], [n for q, n in Y], .024, .008)
        for a, v, w, hh in ((70, .42, .065, .05), (130, .45, .05, .05)): q, n = pn(s * a * D, v, .001); hi += K.box(q, (w, hh, .0035), .0015, K.frame(n), 'velcro', bul=.002)
        for a, v in ((28, .16), (140, .18), (95, .30)): q, n = pn(s * a * D, v, .001); hi += K.lathe(q, n, [(0, .003), (.004, .003), (.006, .0015), (.0065, 0)], 'metal', seg=16)
    q, n = pn(0, .20, .004); R = K.frame(n); hi += K.box(q, (.050, .050, .009), .003, R, 'plast', n=4) + K.box(q + n * .005, (.030, .030, .006), .002, R, 'metal'); lo += K.box(q, (.050, .050, .015), .003, R, hi=False)
    q, n = pn(np.pi, .36, .002); hi += K.box(q, (.075, .045, .0035), .0015, K.frame(n), 'velcro') ; q, n = pn(np.pi, .14, .006); hi += K.box(q, (.045, .030, .016), .004, K.frame(n), 'plast') + K.box(q + n * .009, (.018, .010, .006), .002, K.frame(n), 'red'); lo += K.box(q, (.045, .030, .020), .003, K.frame(n), hi=False)
    if nvg:
        q, n = pn(0, .25, .016); f = A([0, 0, 1.]); up = UP; b = q + f * .028 + up * .020; hi += K.box(q + f * .012 + up * .006, (.030, .050, .030), .005, K.frame(nz(f + up * .4)), 'plast', n=4) + K.box(b + up * .010, (.095, .024, .030), .006, None, 'plast', n=4); lo += K.box(q + f * .012 + up * .006, (.030, .050, .030), .004, K.frame(nz(f + up * .4)), hi=False) + K.box(b + up * .010, (.095, .024, .030), .004, hi=False); d = nz(f * .62 + up * .80)
        for s in (1, -1): c = b + A([s * .032, .006, .004]); hi += K.lathe(c - d * .012, d, [(0, 0), (.015, 0), (.0165, .004), (.0165, .026), (.0195, .030), (.0195, .066), (.0215, .069), (.0215, .078), (.018, .080), (.016, .074), (0, .074)], 'plasto', seg=32) + K.lathe(c + d * .063, d, [(0, .0015), (.0155, .0)], 'lensg', seg=24); lo += K.lathe(c - d * .012, d, [(.015, 0), (.017, .026), (.0215, .066), (.0215, .079), (0, .076)], hi=False, seg=9)
        q, n = pn(np.pi, .30, .012); hi += soft(q, (.085, .050, .030), .010, .002, .001, 61, K.frame(n), 'cordk'); lo += K.box(q, (.085, .050, .032), .006, K.frame(n), hi=False)
    add(C, tag + '0', tag, hi, lo, HWt, 1.1)
    if hs: a, b = headset(); add(C, tag + 'h', tag, a, b, HWt, 1.)
    chin(C, tag); return C
def helm_std(): return helm('helm_std', rimf(1.706, 1.700, 1.628))
def helm_nvg(): return helm('helm_nvg', rimf(1.706, 1.700, 1.628), mat='cord', nvg=True)
def helm_heavy():
    C = helm('helm_heavy', rimf(1.704, 1.640, 1.606), (.123, .138, .147), rails=False, hs=False); hi, lo = [], []; 
    for hh, L, nu in ((1, hi, 44), (0, lo, 9)):  # 올린 방탄창
        V = []; a = np.linspace(-84, 84, nu) * D; pr = [(0., 0.), (.0, 1.), (.006, 1.), (.006, 0.)]; pv = A([0, 1.716, .046]); Rx = GM.rot((1, 0, 0), -64); zz = Rx @ A([0, 0, 1.])
        for x in a: V += [pv + Rx @ A([np.sin(x) * (.140 + k), .018 - y * (.108 - .075 * (abs(x) / 1.47) ** 3), np.cos(x) * (.152 + k) - .004]) for k, y in pr]
        F = [[i * 4 + j, i * 4 + (j + 1) % 4, (i + 1) * 4 + (j + 1) % 4, (i + 1) * 4 + j] for i in range(nu - 1) for j in range(4)] + [[0, 1, 2, 3], [(nu - 1) * 4 + j for j in range(4)][::-1]]; V = A(V); L += [(V, F if (K.nrm(V, F)[1::4] @ zz).sum() < 0 else [f[::-1] for f in F], 'lens')]
        if hh: L += K.tube(A([V[i * 4 + 3] for i in range(nu)]), .006, 'rubber', seg=10) + K.tube(A([V[i * 4 + 2] for i in range(nu)]), .003, 'rubber', seg=8)
        for s in (1, -1): c = A([s * .132, 1.716, .046]); L += K.lathe(c, (s, 0, 0), [(0, 0), (.021, 0), (.021, .009), (.015, .013), (0, .013)], 'metal', hi=bool(hh), seg=30 if hh else 8)
    add(C, 'hv', 'helm_heavy', hi, lo, HWt, 1.)
    for hh in (1, 0):  # 목 뒤 가리개
        n = 50 if hh else 12; a = np.linspace(-82, 82, n) * D + np.pi; pr = [(.117, 1.628), (.121, 1.60), (.128, 1.565), (.134, 1.535), (.141, 1.532), (.142, 1.542), (.134, 1.572), (.128, 1.605), (.125, 1.630)] if hh else [(.117, 1.628), (.137, 1.533), (.142, 1.542), (.126, 1.630)]; m = len(pr); V = [[np.sin(x) * r * .98, y + .035 * (abs(x - np.pi) / 1.43) ** 3, .038 + np.cos(x) * (r + .008)] for x in a for r, y in pr]; F = [[i * m + j, i * m + j + 1, (i + 1) * m + j + 1, (i + 1) * m + j] for i in range(n - 1) for j in range(m - 1)]; V = A(V); q = [(V, F, 'cord')]; q = [(V, F if (K.nrm(V, F)[m // 2 + 1::m] @ A([0, 0, -1.])).sum() > 0 else [f[::-1] for f in F], 'cord')]
        if hh: hn = q
        else: ln = q
    add(C, 'hn', 'helm_heavy', hn, ln, HWt, 1.); return C
def cap_com():
    C = []; r = (.1045, .118, .128); rim = rimf(1.694, 1.682, 1.664); fl = lambda a, v: .006 * np.cos(a * 6) * v * (1 - v) * 2 + .004 * np.sin(a * 5 + v * 9) * (1 - v); h, pt = dome(rim, r, t=.005, mat='twillp', fl=fl); l, _ = dome(rim, r, t=.005, hi=False, fl=fl); hi, lo = h, l
    for hh, L, nu, nv in ((1, hi, 40, 14), (0, lo, 9, 3)):
        V = []; a = np.linspace(-58, 58, nu) * D
        for top in (1, 0):
            for v in np.linspace(0, 1, nv): V += [pt(x, .01) + A([np.sin(x) * .25, 0, 1.]) * v * .073 * np.cos(x * .95) ** .6 - UP * (.012 * v + .020 * v * (np.sin(x) ** 2) * 1.3 + (0 if top else .0035) - .002) for x in a]
        g = lambda b: [[b + i * nu + j, b + i * nu + j + 1, b + (i + 1) * nu + j + 1, b + (i + 1) * nu + j] for i in range(nv - 1) for j in range(nu - 1)]; b = nu * nv; F = g(0) + [f[::-1] for f in g(b)] + [[(nv - 1) * nu + j, b + (nv - 1) * nu + j, b + (nv - 1) * nu + j + 1, (nv - 1) * nu + j + 1] for j in range(nu - 1)] + [[i * nu, b + i * nu, b + (i + 1) * nu, (i + 1) * nu] for i in range(nv - 1)] + [[i * nu + nu - 1, (i + 1) * nu + nu - 1, b + (i + 1) * nu + nu - 1, b + i * nu + nu - 1] for i in range(nv - 1)]; V = A(V); F = F if (K.nrm(V, F)[:b, 1]).sum() > 0 else [f[::-1] for f in F]; L += [(V, F, 'twillp')]
        if hh: top = V[:b].reshape(nv, nu, 3); hi += sum([K.strip(top[k] + UP * .0004, [UP] * nu, .0012, .0006, 'thread') for k in (4, 7, 10)], [])
    for a in np.arange(0, 360, 60): X = [pt((a + 30) * D, v) for v in np.linspace(.02, .98, 24)]; hi += K.strip([p + nz(p - HC) * .0004 for p in X], [nz(p - HC) for p in X], .010, .0009, 'twillp')
    hi += K.lathe(pt(0, 1.) - UP * .001, UP, [(0, .005), (.006, .004), (.008, 0)], 'twillp', seg=18); q = pt(0, .30); hi += K.box(q + A([0, 0, .001]), (.060, .038, .003), .001, K.frame(nz(q - HC)), 'velcro'); add(C, 'cc', 'cap_com', hi, lo, HWt, 1.); a, b = headset(); X = [A([np.sin(t) * .116, 1.668 + np.cos(t) * .124, .022]) for t in np.linspace(-88, 88, 40) * D]; N = [nz(q - A([0, 1.668, .022])) for q in X]; a += K.strip(X, N, .020, .004, 'plast'); b += K.strip(X[::5] + X[-1:], N[::5] + N[-1:], .020, .005); add(C, 'cch', 'cap_com', a, b, HWt, 1.); return C
def hat_boonie():
    C = []; r = (.106, .116, .130); rim = rimf(1.700, 1.694, 1.680); fl = lambda a, v: .05 * np.exp(-((v - .55) / .25) ** 2) * (abs(np.sin(a)) * .3 + .6) + .006 * np.sin(a * 7 + v * 6); h, pt = dome(rim, r, t=.005, mat='twillp', fl=fl); l, _ = dome(rim, r, t=.005, hi=False, fl=fl); hi, lo = h, l
    for hh, L, nu, nv in ((1, hi, 96, 14), (0, lo, 20, 3)):
        V = []; a = np.linspace(0, 2 * np.pi, nu + 1)[:-1]
        for top in (1, 0):
            for v in np.linspace(0, 1, nv): V += [pt(x, .01) * 1. + A([np.sin(x), 0, np.cos(x)]) * (v * .062) - UP * (.016 * v ** 1.5 + v * (.012 * np.cos(2 * x) + .006 * np.sin(3 * x + 1) + .003 * np.sin(8 * x)) + .010 * v + (0 if top else .003)) for x in a]
        b = nu * nv; g = lambda b: [[b + i * nu + j, b + i * nu + (j + 1) % nu, b + (i + 1) * nu + (j + 1) % nu, b + (i + 1) * nu + j] for i in range(nv - 1) for j in range(nu)]; F = g(0) + [f[::-1] for f in g(b)] + [[(nv - 1) * nu + j, b + (nv - 1) * nu + j, b + (nv - 1) * nu + (j + 1) % nu, (nv - 1) * nu + (j + 1) % nu] for j in range(nu)]; V = A(V); F = F if (K.nrm(V, F)[:b, 1]).sum() > 0 else [f[::-1] for f in F]; L += [(V, F, 'twillp')]
        if hh: top = V[:b].reshape(nv, nu, 3); hi += sum([K.strip(np.r_[top[k], top[k][:1]] + UP * .0004, [UP] * (nu + 1), .0012, .0006, 'thread') for k in (3, 5, 7, 9, 11)], [])
    X = [pt(x, .09) for x in np.linspace(0, 2 * np.pi, 90)]; hi += K.strip([p + nz((p - HC) * [1, 0, 1]) * .002 for p in X], [nz((p - HC) * [1, 0, 1]) for p in X], .022, .0022, 'web'); add(C, 'hb', 'hat_boonie', hi, lo, HWt, 1.); return C
# ---------- 무릎·팔꿈치 (왼쪽만 만들고 뒤집음) ----------
LL = S0.limb(LEG, V0, lambda v: v[0] > .02 and v[1] < .80); AL = S0.limb(ENVA, V0, lambda v: v[0] > .17)
def pads(tag, hard):
    C = []; k, a = P[BI['llL']], P[BI['ftL']]; u = nz(P[BI['ulL']] - a); o = k + A([0, .005, 0]); f = nz(A([.12, 0, 1.])); kw = dict(cyl=.075, p=5); t = .016 if hard else .012
    hi = K.wrap(LL, o, f, u, .165, .205, t, off=.002, rc=.05, mat='cord', wr=.0015, du=.006, **kw) + K.wrap(LL, o + u * .008, f, u, .125, .135 if hard else .115, .010, off=t, rc=.045, bulge=.010, mat='paint' if hard else 'rubber', stitch=False, sink=.003, du=.005, **kw); lo = K.wrap(LL, o, f, u, .165, .205, t + .002, off=.002, rc=.05, hi=False, lo=(5, 5), **kw) + K.wrap(LL, o + u * .008, f, u, .125, .135 if hard else .115, .011, off=t, rc=.045, bulge=.010, hi=False, lo=(4, 4), sink=.003, **kw)
    for s in (-1, 0, 1): hi += K.wrap(LL, o + u * (.008 + s * .030), f, u, .085, .006, .003, off=t + .0165, rc=.002, mat='rubber', stitch=False, sink=.004, du=.004, **{**kw, 'p': 8})
    for dy in (.072, -.072):  # 다리를 한 바퀴 도는 끈
        c0 = k * (1 - dy / -.43 * (dy < 0)) + (a * (dy / -.43) if dy < 0 else (P[BI['ulL']] - k) * dy / .43); R = [A([c0[0] + np.sin(x) * .3, c0[1], c0[2] + np.cos(x) * .3]) for x in np.linspace(-170, 190, 49) * D]; Q, N = K.path(LL, R, .003, 49, tow=lambda q, c0=c0: (c0[0], q[1], c0[2])); hi += K.strip(Q, N, .030, .0028, 'webk'); lo += K.strip(Q[::6], N[::6], .030, .0045)
    W = lambda V: np.array([S0.one('ulL') * GM.sstep(k[1] + .03, k[1] + .12, v[1]) + S0.one('llL') * (1 - GM.sstep(k[1] + .03, k[1] + .12, v[1])) for v in V]); W0 = W; W = lambda V: (lambda t: W0(V) * t + clothW(V) * (1 - t))(GM.sstep(-.02, .03, (np.asarray(V) - k) @ f)[:, None]); add(C, tag + 'k', tag, hi, lo, W, 1.)
    if hard:  # 정강이 판
        o2 = k * .55 + a * .45; h2 = K.wrap(LL, o2, f, u, .115, .185, .010, off=.006, rc=.03, bulge=.006, mat='paint', stitch=False, du=.006, **kw) + K.wrap(LL, o2, f, u, .135, .030, .003, off=.0215, rc=.004, mat='webk', stitch=False, **kw); l2 = K.wrap(LL, o2, f, u, .115, .185, .012, off=.006, rc=.03, bulge=.006, hi=False, lo=(4, 4), **kw); add(C, tag + 's', tag, h2, l2, S0.rigid(llL=1), .9)
    e, s_, w_ = P[BI['laL']], P[BI['uaL']], P[BI['haL']]; ue = nz(s_ - w_); ne = A([.25, -.35, -1.]); ne = nz(ne - ue * (ne @ ue)); kw = dict(cyl=.058, p=5); oe = e - ue * .004
    hi = K.wrap(AL, oe, ne, ue, .135, .150, .010, off=.002, rc=.045, mat='cord', wr=.0015, du=.006, **kw) + K.wrap(AL, oe, ne, ue, .095, .095, .008, off=.011, rc=.035, bulge=.007, mat='paint' if hard else 'rubber', stitch=False, sink=.003, du=.005, **kw); lo = K.wrap(AL, oe, ne, ue, .135, .150, .012, off=.002, rc=.045, hi=False, lo=(5, 4), **kw) + K.wrap(AL, oe, ne, ue, .095, .095, .009, off=.011, rc=.035, bulge=.007, hi=False, lo=(3, 3), sink=.003, **kw)
    for dy in (.060, -.062):
        c0 = e + (s_ - e) * dy / .25 if dy > 0 else e + (w_ - e) * -dy / .25; ax = nz(s_ - e) if dy > 0 else nz(e - w_); n1 = nz(ne - ax * (ne @ ax)); x1 = np.cross(ax, n1); R = [c0 + (n1 * np.cos(x) + x1 * np.sin(x)) * .2 for x in np.linspace(-170, 190, 41) * D]; Q, N = K.path(AL, R, .003, 41, tow=lambda q, c0=c0, ax=ax: c0 + ax * ((q - c0) @ ax)); hi += K.strip(Q, N, .024, .0026, 'webk'); i_ = np.linspace(0, 40, 13).round().astype(int); lo += K.strip(Q[i_], N[i_], .024, .0045)
    add(C, tag + 'e', tag, hi, lo, clothW, 1.); return C
def armh(V):
    """팔꿈치·무릎 보호대 점이 표준 소매·바지에서 떠 있는 높이(m). 못 찾으면 -1. 게임이 이 높이로 각자의 소매에 다시 붙인다"""
    r = []
    for v in np.asarray(V) * [1, 1, 1]:
        v = v * [np.sign(v[0]), 1, 1]
        arm = v[1] > .95; S_ = AL if arm else LL; e, s_, w_ = [P[BI[k]] for k in (('laL', 'uaL', 'haL') if arm else ('llL', 'ulL', 'ftL'))]
        a = s_ if (v - e) @ (s_ - w_) > 0 else w_; u = nz(a - e); c = e + u * max(0, (v - e) @ u); d = nz(v - c); h = S_.ray(c + d * .3, -d); r.append(max(-.9, np.linalg.norm(v - c) - np.linalg.norm(h[0] - c)) if h else -1)
    return np.array(r)
def pads_light(): return pads('pads_light', False)
def pads_heavy(): return pads('pads_heavy', True)
PARTS = dict(vest_plate=vest_plate, vest_light=vest_light, vest_heavy=vest_heavy, vest_medic=vest_medic, pack_assault=pack_assault, pack_sampler=pack_sampler, pack_tank=pack_tank, helm_std=helm_std, helm_nvg=helm_nvg, helm_heavy=helm_heavy, cap_com=cap_com, hat_boonie=hat_boonie, pads_light=pads_light, pads_heavy=pads_heavy)
MIR = ('pads_light', 'pads_heavy')
def every():
    C = []
    for k, f in PARTS.items():
        try: C += f()
        except Exception as e: print('실패', k); raise
    return C
if __name__ == '__main__':
    import bake; lib.clear(); mats.reset(); bake.run(every(), 'gear', res=2048)
