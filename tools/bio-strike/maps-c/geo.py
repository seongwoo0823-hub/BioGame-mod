# 물건 모델링 도우미. 좌표는 게임과 같음(x 동, y 위, z 남, 미터). bpy 물체로 바꿔 맵 도구에 넘김
import math, numpy as np
V = lambda *a: np.array(a, float)
def rotY(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rotX(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def rotZ(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])

class Geo:
    """면 목록. 면 = [재질, 색(r,g,b), 점 Nx3, uv Nx2 또는 None, 부드럽게]"""
    def __init__(s): s.F = []
    def face(s, mat, pts, uv=None, tint=(1, 1, 1), smooth=False): s.F.append([mat, tint, np.asarray(pts, float), None if uv is None else np.asarray(uv, float), smooth, None]); return s
    def quad(s, mat, a, b, c, d, **k): return s.face(mat, [a, b, c, d], **k)
    def add(s, o, x=0, y=0, z=0, ry=0, sc=1, tint=None, mat=None, R=None):
        M = (rotY(ry) if R is None else R) * sc if np.isscalar(sc) else (rotY(ry) if R is None else R) @ np.diag(sc); t = V(x, y, z); flip = np.linalg.det(M) < 0
        for f in o.F:
            p = f[2] @ M.T + t; u, w = f[3], f[5]
            if flip: p = p[::-1]; u = None if u is None else u[::-1]; w = None if w is None else w[::-1]
            s.F.append([(mat or {}).get(f[0], f[0]), f[1] if tint is None else tuple(a * b for a, b in zip(f[1], tint)), p, u, f[4], w])
        return s
    def box(s, mat, x, y, z, w, h, d, b=0, tint=(1, 1, 1), ry=0, R=None, skip=''):
        """가운데 아래가 (x,y,z). b = 모서리 깎기, skip = 안 보이는 면 'bt' 등(-x +x b t -z +z = l r b t n f)"""
        g = Geo(); X, Y, Z = w / 2, h / 2, d / 2; b = min(b, X * .6, Y * .6, Z * .6)
        N = {'l': (-1, 0, 0), 'r': (1, 0, 0), 'b': (0, -1, 0), 't': (0, 1, 0), 'n': (0, 0, -1), 'f': (0, 0, 1)}
        for k, n in N.items():
            if k in skip: continue
            ax = [abs(v) for v in n].index(1); o = [i for i in range(3) if i != ax]; H = [X, Y, Z]; q = []
            for su, sv in ((-1, -1), (1, -1), (1, 1), (-1, 1)): p = [0, 0, 0]; p[ax] = n[ax] * H[ax]; p[o[0]] = su * (H[o[0]] - b); p[o[1]] = sv * (H[o[1]] - b); q.append(p)
            g.face(mat, orient(q, n), tint=tint)
        if b > 0:
            for i in range(3):   # 모서리 12 + 꼭짓점 8
                j, k = (i + 1) % 3, (i + 2) % 3; H = [X, Y, Z]
                for sj in (-1, 1):
                    for sk in (-1, 1):
                        q = []
                        for si, e in ((-1, 0), (1, 0), (1, 1), (-1, 1)): p = [0, 0, 0]; p[i] = si * (H[i] - b); p[j] = sj * (H[j] - (b if e else 0)); p[k] = sk * (H[k] - (0 if e else b)); q.append(p)
                        n = [0, 0, 0]; n[j] = sj; n[k] = sk; g.face(mat, orient(q, n), tint=tint)
            for a in (-1, 1):
                for c in (-1, 1):
                    for e in (-1, 1): g.face(mat, orient([(a * X, c * (Y - b), e * (Z - b)), (a * (X - b), c * Y, e * (Z - b)), (a * (X - b), c * (Y - b), e * Z)], (a, c, e)), tint=tint)
        return s.add(g, x, y + (Y if R is None else 0), z, ry, R=R)
    def cyl(s, mat, p0, p1, r0, r1=None, n=12, cap=True, tint=(1, 1, 1), smooth=True, arc=(0, 2 * math.pi), capmat=None):
        r1 = r0 if r1 is None else r1; p0, p1 = np.asarray(p0, float), np.asarray(p1, float); d = p1 - p0; L = np.linalg.norm(d); d = d / L; a = np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0)); a /= np.linalg.norm(a); b = np.cross(d, a); full = abs(arc[1] - arc[0]) > 6.28
        T = [arc[0] + (arc[1] - arc[0]) * i / n for i in range(n + 1)]; C = [a * math.cos(t) + b * math.sin(t) for t in T]; k = max(r0, r1)
        for i in range(n):
            q = [p0 + C[i] * r0, p0 + C[i + 1] * r0, p1 + C[i + 1] * r1, p1 + C[i] * r1]; u = [(T[i] * k, 0), (T[i + 1] * k, 0), (T[i + 1] * k, L), (T[i] * k, L)]
            if r1 < 1e-4: q, u = q[:3], u[:3]
            if np.dot(np.cross(q[1] - q[0], q[2] - q[0]), C[i] + C[i + 1]) < 0: q, u = q[::-1], u[::-1]
            s.face(mat, q, None, tint, smooth); s.F[-1][5] = u
        if cap and full:
            for p, r, sg in ((p0, r0, -1), (p1, r1, 1)):
                if r > 1e-3: s.face(capmat or mat, orient([p + c * r for c in C[:-1]], d * sg), tint=tint)
        return s
    def tube(s, mat, P, r, n=8, tint=(1, 1, 1), cap=True):
        P = [np.asarray(p, float) for p in P]; R = r if hasattr(r, '__len__') else [r] * len(P); D = [(P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]) for i in range(len(P))]; D = [d / np.linalg.norm(d) for d in D]
        a = np.cross(D[0], (0, 1, 0) if abs(D[0][1]) < .9 else (1, 0, 0)); rings = []; L = 0; Ls = []
        for i, (p, d) in enumerate(zip(P, D)): a = a - d * a.dot(d); a /= np.linalg.norm(a); b = np.cross(d, a); rings.append([p + (a * math.cos(t) + b * math.sin(t)) * R[i] for t in np.arange(n) * 2 * math.pi / n]); L += np.linalg.norm(P[i] - P[i - 1]) if i else 0; Ls.append(L)
        for i in range(len(P) - 1):
            for k in range(n): m = (k + 1) % n; c = R[0] * 2 * math.pi; s.face(mat, [rings[i][k], rings[i][m], rings[i + 1][m], rings[i + 1][k]], None, tint, True); s.F[-1][5] = [(k / n * c, Ls[i]), ((k + 1) / n * c, Ls[i]), ((k + 1) / n * c, Ls[i + 1]), (k / n * c, Ls[i + 1])]
        if cap: s.face(mat, rings[0][::-1], tint=tint); s.face(mat, rings[-1], tint=tint)
        return s
    def prism(s, mat, poly, axis, a, b, tint=(1, 1, 1), capmat=None, side=True):
        """다각형(2D)을 축 방향 a~b 로 늘임. axis x:(z,y) y:(x,z) z:(x,y)"""
        f = {'x': lambda u, v, t: (t, v, u), 'y': lambda u, v, t: (u, t, v), 'z': lambda u, v, t: (u, v, t)}[axis]; ax = 'xyz'.index(axis); n = [0, 0, 0]; A = [f(u, v, a) for u, v in poly]; B = [f(u, v, b) for u, v in poly]; c = np.mean(A + B, 0)
        for P, sg in ((A, -1), (B, 1)): n = [0, 0, 0]; n[ax] = sg * (1 if b > a else -1); s.face(capmat or mat, orient(P, n), tint=tint)
        if side:
            ar = sum(poly[i][0] * poly[(i + 1) % len(poly)][1] - poly[(i + 1) % len(poly)][0] * poly[i][1] for i in range(len(poly)))
            for i in range(len(poly)):
                j = (i + 1) % len(poly); du, dv = poly[j][0] - poly[i][0], poly[j][1] - poly[i][1]; o = (dv, -du) if ar > 0 else (-dv, du); n = np.array(f(o[0], o[1], 0.)); n[ax] = 0; s.face(mat, orient([A[i], A[j], B[j], B[i]], n), tint=tint)
        return s
    def loft(s, mat, S, tint=(1, 1, 1), smooth=True, out=None, closed=False):
        """단면(같은 점 수) 사이를 면으로 이음. out = 바깥쪽을 정하는 가운데 점"""
        for i in range(len(S) - 1):
            m = len(S[i])
            for k in range(m if closed else m - 1):
                q = np.array([S[i][k], S[i][(k + 1) % m], S[i + 1][(k + 1) % m], S[i + 1][k]], float); q = np.array([p for j, p in enumerate(q) if np.linalg.norm(p - q[j - 1]) > 1e-5])
                if len(q) < 3: continue
                c = np.asarray(out, float) if out is not None else np.mean(np.concatenate([S[i], S[i + 1]]), 0); s.face(mat, orient(q, q.mean(0) - c), None, tint, smooth)
        return s
    def bounds(s): P = np.concatenate([f[2] for f in s.F]); return P.min(0), P.max(0)
    def tris(s): return sum(len(f[2]) - 2 for f in s.F)
    def to_bpy(s, name, scale_of=lambda m: 2., mats=None, smooth=40):
        import bpy
        vs, fs, mi, names, uv, col, sm = [], [], [], {}, [], [], []; H = {}
        for f in s.F:
            p = f[2]; u = f[3]; k = scale_of(f[0])
            if u is None: u = (np.asarray(f[5], float) if f[5] is not None else boxuv(p)) / k
            idx = []
            for q in p:
                key = (round(q[0], 4), round(q[1], 4), round(q[2], 4)); i = H.get(key)
                if i is None: i = H[key] = len(vs); vs.append((q[0], -q[2], q[1]))
                idx.append(i)
            keep = [i for i in range(len(idx)) if idx[i] != idx[i - 1]]
            if len(keep) < 3 or len(set(idx[i] for i in keep)) != len(keep): continue
            fs.append([idx[i] for i in keep]); mi.append(names.setdefault(f[0], len(names))); uv += [tuple(u[i]) for i in keep]; col += [(*f[1], 1)] * len(keep); sm.append(bool(f[4]))
        me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs)
        for n in names: me.materials.append((mats or (lambda q: bpy.data.materials.get(q) or bpy.data.materials.new(q)))(n))
        me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', sm); l = me.uv_layers.new(name='uv'); l.data.foreach_set('uv', np.asarray(uv, np.float32).ravel()); c = me.color_attributes.new('tint', 'FLOAT_COLOR', 'CORNER'); c.data.foreach_set('color', np.asarray(col, np.float32).ravel())
        me.validate(); me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if smooth: me.set_sharp_from_angle(angle=math.radians(smooth))
        return o

def normal(p): n = np.zeros(3); p = np.asarray(p, float); q = np.roll(p, -1, 0); n = np.cross(p, q).sum(0); L = np.linalg.norm(n); return n / L if L > 1e-12 else n
def orient(p, n): p = np.asarray(p, float); return p if np.dot(normal(p), n) >= 0 else p[::-1]
def boxuv(p):
    n = normal(p); a = np.abs(n); p = np.asarray(p, float)
    if a[1] >= max(a[0], a[2]) * .95: return np.stack([p[:, 0], -p[:, 2]], 1)
    if a[0] > a[2]: return np.stack([p[:, 2] * (-1 if n[0] > 0 else 1), p[:, 1]], 1)
    return np.stack([p[:, 0] * (1 if n[2] > 0 else -1), p[:, 1]], 1)
