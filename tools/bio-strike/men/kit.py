# 모양 만드는 도구: 모두 (꼭짓점, 면, 재질이름) 을 돌려준다. hi=굽는 원본, lo=게임용
import numpy as np, body, mh, garments as GM
from mathutils.bvhtree import BVHTree
from mathutils import Vector
A = np.array
def nz(v): v = np.asarray(v, float); return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)
class Surf:
    def __init__(s, V, F): s.V = np.asarray(V, float); s.F = [list(f) for f in F]; s.b = BVHTree.FromPolygons([Vector(p) for p in s.V], s.F)
    def ray(s, o, d):
        h = s.b.ray_cast(Vector(o), Vector(d)); return (A(h[0]), A(h[1])) if h[0] else None
    def near(s, p): h = s.b.find_nearest(Vector(p)); return A(h[0]), A(h[1]), h[2], h[3]
def nrm(V, F):
    n = np.zeros_like(V)
    for f in F:
        c = np.cross(V[f[2]] - V[f[0]], V[f[-1]] - V[f[1]] if len(f) > 3 else V[f[2]] - V[f[1]]); n[list(f)] += c
    return nz(n)
def prof(x, y, p): m = np.maximum(abs(x), abs(y)); return np.maximum(0, 1 - m ** p) ** (1 / p)
E1 = lambda n, e=.9: np.concatenate([[-1], np.linspace(-e, e, n), [1]])
def grid(fn, us, vs, back=True):
    """fn(x,y)->(바깥점, 안쪽점). 가장자리를 닫은 판"""
    nu, nv = len(us), len(vs); O = np.zeros((nv, nu, 3)); I = np.zeros_like(O)
    for j, y in enumerate(vs):
        for i, x in enumerate(us): O[j, i], I[j, i] = fn(x, y)
    V = O.reshape(-1, 3).tolist(); F = [[j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i] for j in range(nv - 1) for i in range(nu - 1)]
    if back:
        ring = [(0, i) for i in range(nu)] + [(j, nu - 1) for j in range(1, nv)] + [(nv - 1, i) for i in range(nu - 2, -1, -1)] + [(j, 0) for j in range(nv - 2, 0, -1)]; b = len(V); V += [I[j, i].tolist() for j, i in ring]; n = len(ring)
        for k in range(n): a, c = ring[k], ring[(k + 1) % n]; F.append([a[0] * nu + a[1], b + k, b + (k + 1) % n, c[0] * nu + c[1]])
    return A(V), F
def orient(V, F, c=None):
    """면 방향을 바깥으로"""
    V = A(V); n = nrm(V, F); c = V.mean(0) if c is None else A(c)
    return F if (n * (V - c)).sum() > 0 else [f[::-1] for f in F]
def wrap(S, o, n, up, w, h, t, off=0., hi=True, rc=.02, p=6, hw=None, du=.006, lo=(4, 4), bulge=0., wr=0., seed=0, mat='cord', back=True, stitch=True, inset=.006, sink=.004, disp=None, cyl=0):
    """표면 S 를 따라 감기는 도톰한 판. o 중심, n 바깥 방향, up 위쪽"""
    n = nz(n); n0 = n; up = nz(A(up, float) - n * np.dot(up, n)); r = np.cross(up, n); rng = np.random.default_rng(seed); ph = rng.uniform(0, 6.28, 6); fr = rng.uniform(25, 75, 6)
    def half(b):
        k = max(0, abs(b) - (h / 2 - rc)); q = w / 2 - rc + np.sqrt(max(0, rc * rc - k * k)); return q * (hw((b / h) + .5) if hw else 1)
    def fn(x, y):
        b = y * h / 2; a = x * half(b); q = o + r * a + up * b; n = n0
        if cyl: n = np.cos(a / cyl) * n0 + np.sin(a / cyl) * r; q = o + up * b + n * cyl
        H = S.ray(q + n * .3, -n)
        if H is None: pp, _, _, _ = S.near(q); H = (pp, n)
        N = nz(H[1] * .55 + n * .45); e = prof(x, y, p); d = t * e + bulge * (1 - x * x) * (1 - y * y)
        if wr and hi: d += wr * e * (np.sin(a * fr[0] + b * fr[1] + ph[0]) + .7 * np.sin(-a * fr[2] * 1.7 + b * fr[3] * 1.5 + ph[1]) + .5 * np.sin(a * fr[4] * 3 + ph[2]) * np.sin(b * fr[5] * 2 + ph[3])) * .5
        if disp is not None: d += disp(x, y)
        return H[0] + N * (off + d), H[0] + N * (off - sink)
    if hi: us = np.concatenate([[-1, -.995, -.98, -.95], np.linspace(-.9, .9, max(6, int(w / du))), [.95, .98, .995, 1]]); vs = np.concatenate([[-1, -.995, -.98, -.95], np.linspace(-.9, .9, max(6, int(h / du))), [.95, .98, .995, 1]])
    else: us = E1(lo[0] - 1, .86); vs = E1(lo[1] - 1, .86)
    V, F = grid(fn, us, vs, back); F = F if np.dot(nrm(V, F)[len(us) * (len(vs) // 2) + len(us) // 2], n) > 0 else [f[::-1] for f in F]; R = [(V, F, mat)]
    if hi and stitch:  # 박음질
        pts = []
        for s in (-1, 1):
            for y in np.arange(-h / 2 + inset * 1.5, h / 2 - inset * 1.5, .0062): x = s * (1 - inset / max(half(y), .01)); pts.append((x, y / (h / 2), 0))
            for x in np.arange(-w / 2 + inset * 1.5, w / 2 - inset * 1.5, .0062): y = s * (1 - inset / (h / 2)); q = half(y * h / 2); 
            for x in np.arange(-half((h / 2 - inset)) + inset, half((h / 2 - inset)) - inset, .0062): pts.append((x / half(h / 2 - inset), s * (1 - inset / (h / 2)), 1))
        VV, FF = [], []
        for x, y, hz in pts:
            p0 = fn(x, y)[0]; dd = (r if hz else up) * .0021; sd = (up if hz else r) * .0005; b0 = len(VV); k = n * .0007
            VV += [p0 - dd - sd, p0 - dd + sd, p0 + dd + sd, p0 + dd - sd, p0 - dd * .7 + k, p0 + dd * .7 + k]; FF += [[b0, b0 + 1, b0 + 4], [b0 + 2, b0 + 3, b0 + 5], [b0 + 1, b0 + 2, b0 + 5, b0 + 4], [b0 + 3, b0, b0 + 4, b0 + 5]]
        if VV: R.append((A(VV), FF, 'thread'))
    return R
def strip(P, N, w, t, mat='web', hi=True, wave=0.):
    """점 P 를 잇고 N 이 바깥인 납작한 끈"""
    P = A(P, float); N = nz(N); m = len(P); T = nz(np.gradient(P, axis=0)); B = nz(np.cross(N, T)); V = []; w = np.broadcast_to(w, m)
    for i in range(m):
        k = t * (1 + wave * np.sin(i * 2.1)); V += [P[i] - B[i] * w[i] / 2, P[i] - B[i] * w[i] * .47 + N[i] * k, P[i] + B[i] * w[i] * .47 + N[i] * k, P[i] + B[i] * w[i] / 2]
    F = []
    for i in range(m - 1):
        a, b = i * 4, i * 4 + 4; F += [[a + k, b + k, b + k + 1, a + k + 1] for k in range(3)]
    F += [[0, 1, 2, 3], [4 * m - 1, 4 * m - 2, 4 * m - 3, 4 * m - 4]]; V = A(V); q = nrm(V, F)
    if (q[1::4] * N).sum() < 0: F = [f[::-1] for f in F]
    return [(V, F, mat)]
def path(S, pts, off, n, tow=None):
    """꺾은선 pts 를 매끈하게 늘리고 표면 위로 붙임. tow=안쪽 기준점"""
    from scipy.interpolate import CubicSpline
    pts = A(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; c = CubicSpline(d, pts) if len(pts) > 2 else (lambda x: pts[0] + (pts[1] - pts[0]) * (x / d[-1])[:, None]); q = c(np.linspace(0, d[-1], n)); P, N = [], []
    for x in q:
        if tow is not None: dr = nz(x - A(tow(x))); H = S.ray(x + dr * .4, -dr)
        else: H = None
        if H is None: a, b, _, _ = S.near(x); H = (a, nz(x - a) if np.linalg.norm(x - a) > .002 else b)
        P.append(H[0] + H[1] * off); N.append(H[1])
    P, N = A(P), A(N)
    for _ in range(3): P[1:-1] = P[1:-1] * .5 + (P[2:] + P[:-2]) * .25; N[1:-1] = N[1:-1] * .5 + (N[2:] + N[:-2]) * .25
    return P, nz(N)
def frame(d, up=(0, 1, 0)):
    z = nz(d); x = np.cross(up, z); x = nz(x) if np.linalg.norm(x) > 1e-4 else A([1., 0, 0]); return np.stack([x, np.cross(z, x), z], 1)
def box(c, s, r=.003, R=None, mat='plast', hi=True, bul=0., n=None):
    """모서리 둥근 상자"""
    s = A(s, float) / 2; r = min(r, s.min() * .95); k = n or (4 if hi else 1); V, F = [], []; lv = (np.linspace(-1, 1, 9) if bul and hi else A([-1., 1.]))
    for ax in range(3):
        for sg in (-1, 1):
            u, v = (ax + 1) % 3, (ax + 2) % 3; a = np.linspace(0, np.pi / 4, k + 1); e = [(-1, -np.tan(x)) for x in a[::-1]] ; co = [(-1, -q) for q in np.tan(a)[::-1]] + [(x, 0) for x in lv[1:-1]] + [(1, q) for q in np.tan(a)]
            b0 = len(V); m = len(co)
            for p in co:
                for q in co:
                    d = np.zeros(3); d[ax] = sg; d[u] = p[1]; d[v] = q[1]; base = np.zeros(3); base[ax] = sg * (s[ax] - r); base[u] = p[0] * (s[u] - r); base[v] = q[0] * (s[v] - r); x = base + nz(d) * r
                    if bul: f = (1 - min(1, abs(x[u]) / s[u]) ** 2) * (1 - min(1, abs(x[v]) / s[v]) ** 2); x[ax] += sg * bul * f
                    V.append(x)
            for i in range(m - 1):
                for j in range(m - 1): q = [b0 + i * m + j, b0 + (i + 1) * m + j, b0 + (i + 1) * m + j + 1, b0 + i * m + j + 1]; F.append(q if sg > 0 else q[::-1])
    V = A(V); V, F = weld(V, F); V = V @ (R.T if R is not None else np.eye(3)) + A(c); return [(V, F, mat)]
def weld(V, F, e=1e-5):
    k = np.round(V / e).astype(np.int64); _, i, inv = np.unique(k, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); G = []
    for f in F:
        g = [inv[a] for a in f]; g = [g[j] for j in range(len(g)) if g[j] != g[j - 1]]
        if len(set(g)) > 2: G.append(g)
    return V[i], G
def lathe(c, d, pr, mat='plast', hi=True, seg=None, up=(0, 1, 0), sx=1., a0=0., a1=2 * np.pi):
    """pr=[(반지름, 축 위치)], d 축 방향"""
    R = frame(d, up); seg = seg or (40 if hi else 10); full = abs(a1 - a0 - 2 * np.pi) < 1e-6; an = np.linspace(a0, a1, seg + 1)[:seg if full else None]; V, F = [], []; m = len(an)
    for q, z in pr: V += [(R @ A([q * np.cos(a) * sx, q * np.sin(a), z])) + A(c) for a in an]
    for i in range(len(pr) - 1):
        for j in range(m if full else m - 1): a, b = i * m + j, i * m + (j + 1) % m; F.append([a, b, b + m, a + m])
    V, F = weld(A(V), F); return [(V, orient(V, F), mat)]
def tube(P, r, mat='rubber', hi=True, seg=None, rib=0., cap=True):
    P = A(P, float); n = len(P); T = nz(np.gradient(P, axis=0)); seg = seg or (14 if hi else 6); V, F = [], []; x = np.cross(T[0], (0, 1, .3)); x = nz(x); r = np.broadcast_to(r, n)
    for i in range(n):
        x = nz(x - T[i] * np.dot(x, T[i])); y = np.cross(T[i], x); q = r[i] * (1 + (rib if hi and i % 2 else 0)); V += [P[i] + (x * np.cos(a) + y * np.sin(a)) * q for a in np.linspace(0, 2 * np.pi, seg + 1)[:-1]]
    for i in range(n - 1): F += [[i * seg + j, i * seg + (j + 1) % seg, (i + 1) * seg + (j + 1) % seg, (i + 1) * seg + j] for j in range(seg)]
    if cap: F += [list(range(seg))[::-1], [(n - 1) * seg + j for j in range(seg)]]
    V = A(V); return [(V, orient(V, F), mat)]
def spl(pts, n):
    from scipy.interpolate import CubicSpline
    pts = A(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; return CubicSpline(d, pts)(np.linspace(0, d[-1], n))
def mir(parts): return [(V * [-1, 1, 1], [f[::-1] for f in F], m) for V, F, m in parts]
def mv(parts, R=None, t=(0, 0, 0), c=(0, 0, 0)): R = np.eye(3) if R is None else R; return [((V - A(c)) @ R.T + A(c) + A(t), F, m) for V, F, m in parts]
def joinp(parts):
    """재질은 버리고 한 덩어리로 (게임용 모양)"""
    V, F, b = [], [], 0
    for v, f, _ in parts: V.append(v); F += [[i + b for i in q] for q in f]; b += len(v)
    return np.concatenate(V), F
