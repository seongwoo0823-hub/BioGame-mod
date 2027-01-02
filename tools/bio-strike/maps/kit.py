"""바이오 스트라이크 맵 도구. 코드로 쓴 구조물 → GLB + json + 언리얼 굽기용 GLB (README.md 참고)
좌표: 1=1m, +Y 위. 상자류의 (x,z)는 가운데, y 는 바닥면."""
import json, math, os, struct, contextlib
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.normpath(HERE + '/../../..'); GAME = REPO + '/games/bio-strike'
WORK = os.environ.get('STRIKE_WORK', 'C:/Unreal/StrikeBake'); OUT = WORK + '/out/maps'; PROPS = WORK + '/out/props'
CELL, ATLAS, LMRES, UVMAX = 36.0, 2048, 2048, 16.0
lin = lambda c: np.where((c := np.asarray(c, float)) <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
srgb = lambda c: np.where((c := np.clip(np.asarray(c, float), 0, None)) <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
def col(c):
    """'#rrggbb'(sRGB) 또는 (r,g,b) 선형 반사율"""
    if isinstance(c, str): c = c.lstrip('#'); return lin([int(c[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return np.asarray(c, float)
TEX = json.load(open(GAME + '/tex/tex.json', encoding='utf-8')) if os.path.exists(GAME + '/tex/tex.json') else {}
V = lambda *a: np.array(a, float)
unit = lambda v: v / (np.linalg.norm(v) or 1)
def rotm(yaw=0, pitch=0, roll=0):
    c, s = math.cos, math.sin
    return np.array([[c(yaw), 0, s(yaw)], [0, 1, 0], [-s(yaw), 0, c(yaw)]]) @ np.array([[1, 0, 0], [0, c(pitch), -s(pitch)], [0, s(pitch), c(pitch)]]) @ np.array([[c(roll), -s(roll), 0], [s(roll), c(roll), 0], [0, 0, 1]])

class Map:
    def __init__(s, id, S=36, lmres=LMRES, atlas=(ATLAS, ATLAS), density=12, tex_dir=None, seed=7):
        s.id, s.S, s.lmres, s.density, s.atlas = id, S, lmres, density, atlas; s.rng = np.random.default_rng(seed)
        s.tex = []; s.texinfo = dict(TEX); s.tex_dir = tex_dir or {}
        s.P, s.N, s.T, s.L, s.C, s.Q = [], [], [], [], [], []      # 위치 법선 무늬좌표 빛좌표(0~1) 색 빛조각번호
        s.nv = 0; s.F = {}; s.charts = []                          # F[(종류,칸,lod,부품)] = [면...]
        s.boxes, s.ramps, s.solid = [], [], []; s.surfs = ['concrete']
        s.regions, s._img = {}, []; s.lamps = []; s.part_ = None; s.parts = {}; s.M = [np.eye(4)]
        s.J = dict(spawns=[], mspawns=[], picks=[], props=[], doors=[], stations=[], uses=[], zips=[], areas=[], amb=[], emit=[], objs={})
        s.warn = []

    # ---------- 재질 ----------
    def mat(s, name, color=None):
        """이름 → (종류, 층번호/영역, 색배수). 'concrete' 공용 무늬 · 'img:간판1' 그림판 · 'gloss:창문' 반들거리는 그림판 · 'cut:풀' 구멍 그림 · 'glass' · 'emit'"""
        if ':' in name:
            k, n = name.split(':', 1); return {'img': 'prop', 'cut': 'cut', 'decal': 'decal', 'gloss': 'gloss'}[k], n, col(color) if color is not None else np.ones(3)
        if name in ('glass', 'emit'): return name, None, col(color) if color is not None else np.ones(3)
        if name not in s.texinfo: raise KeyError('모르는 재질 ' + name)
        if name not in s.tex: s.tex.append(name)
        m = np.array(s.texinfo[name]['mean']); return 'tile', s.tex.index(name), col(color) / m if color is not None else np.ones(3)
    def add_tex(s, name, info): s.texinfo[name] = info      # 맵 전용 타일 무늬 (texture.py 의 make 가 돌려준 값, file 에 maps/<id>/ 경로)
    def image(s, name, im, size=None):
        """그림판(atlas)에 그림 넣기. im: PIL 그림이나 파일 이름"""
        if name in s.regions: return name
        if isinstance(im, str): im = Image.open(im)
        if size: im = im.resize(size, Image.LANCZOS)
        s._img.append((name, im.convert('RGBA'))); s.regions[name] = None; return name

    # ---------- 기본 모양 ----------
    def _emit(s, kind, P, N, T, L, C, lay, faces, size, lm, lod, double=False):
        """한 빛조각(chart) = 꼭짓점 묶음. L 은 0~1, size=(가로m, 세로m)"""
        M = s.M[-1]; P = np.asarray(P, float) @ M[:3, :3].T + M[:3, 3]; N = np.asarray(N, float) @ M[:3, :3].T; N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
        n = len(P); q = len(s.charts); s.charts.append((size[0], size[1], lm if s.part_ is None else 0))
        c = np.zeros((n, 4)); c[:, :3] = C; c[:, 3] = lay if isinstance(lay, int) else 0
        s.P.append(P); s.N.append(N); s.T.append(np.asarray(T, float)); s.L.append(np.asarray(L, float)); s.C.append(c); s.Q.append(np.full(n, q))
        F = np.asarray(faces, int).reshape(-1, 3)
        if double: F = np.concatenate([F, F[:, ::-1]])
        g = P[F].mean(1); ce = CELL if kind in ('tile', 'prop', 'gloss') else 96.0 if kind in ('decal', 'emit', 'glass', 'cut') else 48.0; cx, cz = np.floor(g[:, 0] / ce + .5).astype(int), np.floor(g[:, 2] / ce + .5).astype(int)
        if s.part_: cx[:] = cz[:] = 0
        for a, b in {(a, b) for a, b in zip(cx.tolist(), cz.tolist())}:
            s.F.setdefault((kind, a, b, lod, s.part_), []).append(F[(cx == a) & (cz == b)] + s.nv)
        s.nv += n
    def quad(s, o, u, v, mat='concrete', color=None, uv=None, lm=1, lod=0, rot=0, double=False, off=(0, 0), fit=False):
        """모서리 o 에서 u, v 방향으로 뻗은 네모. 앞면은 u×v. uv=(u0,v0,u1,v1) 이면 그림 좌표를 직접, 아니면 실제 크기(m)로 타일"""
        o, u, v = (np.asarray(a, float) for a in (o, u, v)); n = np.cross(u, v); A = np.linalg.norm(n)
        if A < 1e-7: return
        n /= A; lu, lv = np.linalg.norm(u), np.linalg.norm(v); k, lay, c = s.mat(mat, color)
        M = s.M[-1]; W = o @ M[:3, :3].T + M[:3, 3]
        if s.part_ is None and k != 'decal' and s._hidden(o, u, v, n): return
        nu, nv = 1, 1
        if k == 'tile':
            z = s.texinfo[s.tex[lay]]['size']; lim = min(12.0, UVMAX * .9 * z); nu, nv = math.ceil(lu / lim - 1e-6), math.ceil(lv / lim - 1e-6)
        for i in range(nu):
            for j in range(nv):
                a0, a1, b0, b1 = i / nu, (i + 1) / nu, j / nv, (j + 1) / nv
                ab = np.array([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]); P = o + ab[:, :1] * u + ab[:, 1:] * v
                if k == 'tile' and uv is None:
                    wu, wv = P @ unit(u), P @ unit(v)
                    if fit: wu, wv = ab[:, 0] * max(1, round(lu / z)) * z, ab[:, 1] * max(1, round(lv / z)) * z
                    t = np.stack([wu + off[0], wv + off[1]], 1)[:, ::-1 if rot else 1] / z; t -= np.floor(t.min(0))
                else:
                    u0, v0, u1, v1 = uv or (0, 0, 1, 1); t = np.stack([u0 + ab[:, 0] * (u1 - u0), v0 + ab[:, 1] * (v1 - v0)], 1)
                s._piece = (i, j)
                if i == j == 0: q = None
                s._emit_piece(k, P, np.repeat(n[None], 4, 0), t, ab, c, lay, (lu, lv), lm, lod, double, q); q = len(s.charts) - 1 if q is None else q
    def _emit_piece(s, k, P, N, t, ab, c, lay, size, lm, lod, double, q):
        s._emit(k, P, N, s._atlas_uv(k, lay, t), ab, c, lay, [[0, 1, 2], [0, 2, 3]], size, lm, lod, double)
        if q is not None: s.charts.pop(); s.Q[-1][:] = q
    def _atlas_uv(s, k, lay, t):
        if k in ('prop', 'cut', 'decal', 'gloss'):
            if lay not in s.regions: raise KeyError('모르는 그림 ' + lay)
            s._pend = getattr(s, '_pend', []); s._pend.append((len(s.T), lay))
        return t
    def _hidden(s, o, u, v, n):
        if not s.solid or getattr(s, 'nohide', False): return False
        M = s.M[-1]; p = np.array([o, o + u, o + v, o + u + v, o + (u + v) / 2]) @ M[:3, :3].T + M[:3, 3] + (n @ M[:3, :3].T) * .012; i = p[:4].mean(0); p = p + (i - p) * .004
        B = s._sb = s._sb if len(getattr(s, '_sb', ())) == len(s.solid) else np.array(s.solid); lo, hi = p.min(0), p.max(0)
        return bool(np.any((B[:, 0] <= lo[0]) & (B[:, 1] >= hi[0]) & (B[:, 2] <= lo[1]) & (B[:, 3] >= hi[1]) & (B[:, 4] <= lo[2]) & (B[:, 5] >= hi[2])))

    def box(s, x, y, z, w, h, d, mat='concrete', color=None, col=True, skip='', lm=1, lod=0, yaw=0, surf=None, tops=None, uv=None, rot=0, solid=None, fit=False, sides=None):
        """상자. skip: 뺄 면 'x X y Y z Z'(소문자=-쪽). tops=(재질,색) 윗면만 다르게. col: 충돌 (True/False). solid: 속이 찬 것으로 보고 뒤에 오는 가려진 면을 지움"""
        if y <= .001 and 'y' not in skip and s.part_ is None: skip += 'y'
        if yaw:
            with s.at(x, y, z, yaw): s.box(0, 0, 0, w, h, d, mat, color, False, skip, lm, lod, 0, None, tops, uv, rot, False, fit, sides)
            if col: s.colrot(x, y, z, w, h, d, yaw, surf or s._surf(mat))
            return
        X, Y, Z = w / 2, h, d / 2; c = V(x, y, z); tm, tc = tops or (mat, color); sm, sc = sides or (mat, color); k = dict(lm=lm, lod=lod, uv=uv, rot=rot, fit=fit)
        if 'z' not in skip: s.quad(c + (X, 0, -Z), (-w, 0, 0), (0, h, 0), mat, color, **k)
        if 'Z' not in skip: s.quad(c + (-X, 0, Z), (w, 0, 0), (0, h, 0), mat, color, **k)
        if 'x' not in skip: s.quad(c + (-X, 0, -Z), (0, 0, d), (0, h, 0), sm, sc, **k)
        if 'X' not in skip: s.quad(c + (X, 0, Z), (0, 0, -d), (0, h, 0), sm, sc, **k)
        if 'Y' not in skip: s.quad(c + (-X, h, Z), (w, 0, 0), (0, 0, -d), tm, tc, **k)
        if 'y' not in skip: s.quad(c + (-X, 0, -Z), (w, 0, 0), (0, 0, d), mat, color, **k)
        if col: s.col(x, y, z, w, h, d, surf or s._surf(mat))
        if (solid or solid is None and col) and s.part_ is None and mat not in ('glass',) and ':' not in mat and np.allclose(s.M[-1][:3, :3], np.eye(3)):
            p = s.M[-1][:3, 3]; s.solid.append((x - X + p[0], x + X + p[0], y + p[1], y + h + p[1], z - Z + p[2], z + Z + p[2]))
    def bevel(s, x, y, z, w, h, d, b, mat='concrete', color=None, col=True, lm=1, lod=0, yaw=0, surf=None):
        """모서리를 깎은 상자(연석·소파·차단봉)"""
        with s.at(x, y, z, yaw):
            X, Z = w / 2, d / 2; x0, z0 = X - b, Z - b; h0 = h - b; k = dict(lm=lm, lod=lod)
            for a, sx, sz in ((0, X, Z), (math.pi, X, Z), (math.pi / 2, Z, X), (-math.pi / 2, Z, X)):
                with s.at(0, 0, 0, a):
                    s.quad((-sx + b, 0, sz), (2 * sx - 2 * b, 0, 0), (0, h0, 0), mat, color, **k); s.quad((-sx + b, h0, sz), (2 * sx - 2 * b, 0, 0), (0, b, -b), mat, color, **k); s.quad((sx - b, 0, sz), (b, 0, -b), (0, h0, 0), mat, color, **k)
                    s.tri((sx - b, h0, sz), (sx, h0, sz - b), (sx - b, h, sz - b), mat, color, **k)
            s.quad((-x0, h, z0), (2 * x0, 0, 0), (0, 0, -2 * z0), mat, color, **k)
        if col: s.colrot(x, y, z, w, h, d, yaw, surf or s._surf(mat)) if yaw else s.col(x, y, z, w, h, d, surf or s._surf(mat))
    def tri(s, a, b, c, mat='concrete', color=None, lm=1, lod=0): s.poly([a, b, c], mat, color, lm, lod)
    def poly(s, pts, mat='concrete', color=None, lm=1, lod=0, double=False):
        """볼록 다각형 (반시계 = 앞면)"""
        P = np.asarray(pts, float); n = unit(np.cross(P[1] - P[0], P[2] - P[0])); u = unit(P[1] - P[0]); v = np.cross(n, u); k, lay, c = s.mat(mat, color)
        q = np.stack([P @ u, P @ v], 1); lo, sz = q.min(0), np.ptp(q, 0) + 1e-6; z = s.texinfo[s.tex[lay]]['size'] if k == 'tile' else 1
        t = q / z - np.floor(lo / z) if k == 'tile' else (q - lo) / sz
        s._emit(k, P, np.repeat(n[None], len(P), 0), s._atlas_uv(k, lay, t), (q - lo) / sz, c, lay, [[0, i, i + 1] for i in range(1, len(P) - 1)], sz, lm, lod, double)
    def grid(s, P, mat='concrete', color=None, lm=1, lod=0, uv=None, size=None, smooth=True, double=False):
        """(m,n,3) 점 격자 면. 앞면 = d/dn × d/dm. 휘어진 것·땅·차체"""
        P = np.asarray(P, float); m, n = P.shape[:2]; du, dv = np.gradient(P, axis=1), np.gradient(P, axis=0)
        if n > 3 and np.allclose(P[:, 0], P[:, -1], atol=1e-4): du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2     # 한 바퀴 도는 면은 이음새 법선을 맞춤
        N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        k, lay, c = s.mat(mat, color); a = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=1), axis=2).mean(0))]); b = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=2).mean(1))]); sz = (a[-1] + 1e-6, b[-1] + 1e-6)
        A, B = np.meshgrid(a, b); L = np.stack([A / sz[0], B / sz[1]], 2).reshape(-1, 2); z = s.texinfo[s.tex[lay]]['size'] if k == 'tile' else 1
        t = (np.stack([A, B], 2).reshape(-1, 2) / z if k == 'tile' else L) if uv is None else np.asarray(uv, float).reshape(-1, 2)
        i = np.arange(m * n).reshape(m, n); F = np.concatenate([np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:]], 2).reshape(-1, 3), np.stack([i[:-1, :-1], i[1:, 1:], i[1:, :-1]], 2).reshape(-1, 3)])
        s._emit(k, P.reshape(-1, 3), N.reshape(-1, 3), s._atlas_uv(k, lay, t), L, c, lay, F, size or sz, lm, lod, double)
    def cyl(s, x, y, z, r, h, mat='concrete', color=None, r2=None, n=None, cap='Y', col=True, lm=.6, lod=0, surf=None, capmat=None, axis='y', yaw=0):
        """기둥·통. axis 'x'/'z' 이면 눕힘(가운데가 x,y,z). cap: 'Y' 위 'y' 아래"""
        n = n or max(6, min(40, int(9 + r * 13))); r2 = r if r2 is None else r2
        a = np.linspace(0, 2 * math.pi, n + 1); ca, sa = np.cos(a), np.sin(a)
        R = {'y': np.eye(3), 'x': rotm(0, 0, -math.pi / 2), 'z': rotm(0, math.pi / 2, 0)}[axis]; o = V(0, 0 if axis == 'y' else -h / 2, 0)
        with s.at(x, y, z, yaw):
            f = lambda Q: (np.asarray(Q) + o) @ R.T
            s.grid(f(np.stack([np.stack([sa * r, a * 0, ca * r], 1), np.stack([sa * r2, a * 0 + h, ca * r2], 1)])), mat, color, lm, lod)
            m, c = capmat or (mat, color)
            if 'Y' in cap and r2 > 0: s.poly(f(np.stack([sa * r2, a * 0 + h, ca * r2], 1)[:-1]), m, c, lm, lod)
            if 'y' in cap: s.poly(f(np.stack([sa * r, a * 0, ca * r], 1)[:-1][::-1]), m, c, lm, lod)
        if col:
            sf = surf or s._surf(mat); R_ = max(r, r2)
            if axis == 'y': s.colcyl(x, y, z, R_, h, sf)
            elif abs(math.sin(2 * yaw)) < .02:
                ax = (axis == 'x') ^ (abs(math.sin(yaw)) > .5)
                for w_, h0, h1 in ((1.9, -.35, .35), (1.42, -.72, .72), (.7, -.95, .95)) if r > .25 else ((1.8, -.9, .9),): s.col(x, y + h0 * r, z, h if ax else w_ * r, (h1 - h0) * r, w_ * r if ax else h, sf)
    def lathe(s, x, y, z, pts, mat='concrete', color=None, n=24, lm=.6, lod=0, col=None, surf=None):
        """돌림 모양. pts=[(반지름,높이)...] 아래→위"""
        a = np.linspace(0, 2 * math.pi, n + 1); p = np.asarray(pts, float)
        with s.at(x, y, z): s.grid(np.stack([np.stack([np.sin(a) * r, a * 0 + h, np.cos(a) * r], 1) for r, h in p]), mat, color, lm, lod)
        if col: s.colcyl(x, y, z, p[:, 0].max() if col is True else col, p[:, 1].max(), surf or s._surf(mat))
    def pipe(s, pts, r, mat='metal', color=None, n=None, bend=None, lm=.4, lod=0, col=False, flange=0):
        """꺾은 길을 따라가는 관. 모서리는 bend 반지름으로 둥글게. col=True 이면 곧은 부분마다 충돌. flange=간격(m) 이음테"""
        p = [np.asarray(q, float) for q in pts]; n = n or max(5, min(20, int(6 + r * 26))); bend = bend or r * 2.2; path = [p[0]]; tang = []
        for i in range(1, len(p) - 1):
            a, b, c = p[i - 1], p[i], p[i + 1]; d1, d2 = unit(a - b), unit(c - b); ang = math.acos(np.clip(d1 @ d2, -1, 1))
            if ang > 3.1: path.append(b); continue
            t = min(bend / math.tan(ang / 2), np.linalg.norm(a - b) * .48, np.linalg.norm(c - b) * .48); q0, q1 = b + d1 * t, b + d2 * t; m = max(2, int(math.ceil((math.pi - ang) / .4)))
            for k in range(m + 1): w = k / m; path.append((1 - w) ** 2 * q0 + 2 * w * (1 - w) * b + w * w * q1)
        path.append(p[-1]); Q = np.array(path); keep = [0] + [i for i in range(1, len(Q)) if np.linalg.norm(Q[i] - Q[i - 1]) > 1e-4]; Q = Q[keep]; D = np.gradient(Q, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True)
        U = [unit(np.cross(D[0], (0, 1, 0) if abs(D[0][1]) < .9 else (1, 0, 0)))]
        for d in D[1:]: u = U[-1] - d * (U[-1] @ d); U.append(unit(u))
        U = np.array(U); W = np.cross(D, U); a = np.linspace(0, 2 * math.pi, n + 1)
        G = Q[:, None] + r * (np.cos(a)[None, :, None] * U[:, None] + np.sin(a)[None, :, None] * W[:, None]); s.grid(G, mat, color, lm, lod)
        for e, sgn in ((0, -1), (-1, 1)): ring = G[e][:-1]; s.poly(ring if sgn > 0 else ring[::-1], mat, color, lm, lod)
        for a, b in zip(p[:-1], p[1:]):
            L = np.linalg.norm(b - a); d = (b - a) / (L or 1)
            if flange:
                for k in range(1, int(L / flange) + 1): c = a + d * min(L - .05, k * flange - flange / 2); s.ring(c, d, r * 1.45, r * .35, mat, color, n, lm, max(lod, 1))
            if col and max(abs(d)) > .98: lo, hi = np.minimum(a, b) - r * .9 * (1 - abs(d)), np.maximum(a, b) + r * .9 * (1 - abs(d)); s.col((lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2, *(hi - lo), s._surf(mat))
    def ring(s, c, d, r, w, mat='metal', color=None, n=12, lm=.3, lod=1):
        d = unit(np.asarray(d, float)); u = unit(np.cross(d, (0, 1, 0) if abs(d[1]) < .9 else (1, 0, 0))); v = np.cross(d, u); a = np.linspace(0, 2 * math.pi, n + 1); R = np.cos(a)[:, None] * u + np.sin(a)[:, None] * v
        c = np.asarray(c, float); s.grid(np.stack([c - d * w / 2 + R * r, c + d * w / 2 + R * r]), mat, color, lm, lod); s.poly((c + d * w / 2 + R * r)[:-1], mat, color, lm, lod); s.poly((c - d * w / 2 + R * r)[:-1][::-1], mat, color, lm, lod)
    def wire(s, a, b, sag=.3, r=.012, color='#15161a', k=8, lod=1):
        """늘어진 전선"""
        a, b = np.asarray(a, float), np.asarray(b, float); t = np.linspace(0, 1, k + 1)[:, None]; Q = a + (b - a) * t; Q[:, 1] -= sag * 4 * (t * (1 - t))[:, 0]
        d = unit(np.cross(b - a, (0, 1, 0))); ring = [d * r, V(0, r, 0) * 1.2, -d * r, V(0, -r, 0), d * r]; s.grid(np.stack([Q + o for o in ring], 1), 'metal', color, .05, lod)

    # ---------- 자리·부품 ----------
    @contextlib.contextmanager
    def at(s, x, y, z, yaw=0, pitch=0, roll=0, scale=1):
        M = np.eye(4); M[:3, :3] = rotm(yaw, pitch, roll) * scale; M[:3, 3] = (x, y, z); s.M.append(s.M[-1] @ M)
        try: yield s
        finally: s.M.pop()
    @contextlib.contextmanager
    def part(s, name):
        """움직이거나 부서지는 것의 본(원점 기준). 같은 이름을 여러 곳에 놓을 수 있음. 빛은 탐침에서 받음"""
        s.part_, old, s.M = name, s.M, [np.eye(4)]; s.parts[name] = 1
        try: yield s
        finally: s.part_ = None; s.M = old
    def _wp(s, x, y, z): return s.M[-1][:3, :3] @ V(x, y, z) + s.M[-1][:3, 3]

    # ---------- 충돌 ----------
    def _surf(s, m): return s.texinfo.get(m, {}).get('surf', 'glass' if m == 'glass' else 'metal' if ':' in m else 'concrete')
    def col(s, x, y, z, w, h, d, surf='concrete'):
        M = s.M[-1]; R = M[:3, :3]
        if abs(R[0, 0]) < .999 and abs(R[0, 2]) < .999: return s.colrot(x, y, z, w, h, d, 0, surf)
        p = s._wp(x, y, z); e = np.abs(R) @ V(w, h, d)
        if surf not in s.surfs: s.surfs.append(surf)
        s.boxes.append([p[0], p[1], p[2], e[0], e[1], e[2], s.surfs.index(surf)]); return len(s.boxes) - 1
    def colrot(s, x, y, z, w, h, d, yaw, surf='concrete', step=.3):
        """비스듬한 상자를 축에 맞는 얇은 상자 여러 개로"""
        R = s.M[-1][:3, :3] @ rotm(yaw); p = s._wp(x, y, z); yaw = math.atan2(R[0, 2], R[0, 0])
        if surf not in s.surfs: s.surfs.append(surf)
        k = s.surfs.index(surf); c, sn = math.cos(yaw), math.sin(yaw); q = np.array([(a * w / 2 * c + b * d / 2 * sn, -a * w / 2 * sn + b * d / 2 * c) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
        if abs(c) < .02 or abs(sn) < .02: e = np.ptp(q, 0); s.boxes.append([p[0], p[1], p[2], e[0], h, e[1], k]); return
        ax = 0 if np.ptp(q[:, 0]) >= np.ptp(q[:, 1]) else 1; lo, hi = q[:, ax].min(), q[:, ax].max(); n = max(2, math.ceil((hi - lo) / step)); E = np.linspace(lo, hi, n + 1)
        for a, b in zip(E[:-1], E[1:]):
            m = (a + b) / 2; cr = []
            for i in range(4):
                A, B = q[i], q[(i + 1) % 4]
                if (A[ax] - m) * (B[ax] - m) < 0: t = (m - A[ax]) / (B[ax] - A[ax]); cr.append(A[1 - ax] + t * (B[1 - ax] - A[1 - ax]))
            if len(cr) == 2:
                o, l = (cr[0] + cr[1]) / 2, abs(cr[0] - cr[1]); s.boxes.append([p[0] + (m if ax == 0 else o), p[1], p[2] + (o if ax == 0 else m), b - a if ax == 0 else l, h, l if ax == 0 else b - a, k])
    def colcyl(s, x, y, z, r, h, surf='concrete'):
        if r < .45: s.col(x, y, z, r * 1.78, h, r * 1.78, surf); return
        n = 3 if r < 2 else 5
        for i in range(n): a = (i + .5) / n * math.pi / 2; s.col(x, y, z, 2 * r * math.cos(a), h, 2 * r * math.sin(a), surf)
    def ramp(s, x, y, z, w, h, d, dir, surf='concrete'):
        """경사면 충돌. dir: 올라가는 쪽 '+x' '-x' '+z' '-z'"""
        if surf not in s.surfs: s.surfs.append(surf)
        s.ramps.append([*s._wp(x, y, z), w, h, d, dir, s.surfs.index(surf)])

    # ---------- 건축 ----------
    def wall(s, x0, z0, x1, z1, y, h, t=.2, mat='concrete', color=None, holes=(), inner=None, lm=1, reveal=None, caps='', base=None, surf=None):
        """(x0,z0)→(x1,z1) 벽(축과 나란히). 진행 방향의 왼쪽이 바깥(mat), 오른쪽이 안(inner=(재질,색)). holes=[(시작,폭,아래,위)...] 벽을 따라 m
        reveal: 구멍 안쪽 면 재질. base=(높이,재질,색) 아래띠. 벽 두께는 중심선 양쪽으로 t/2"""
        L = math.hypot(x1 - x0, z1 - z0); dx, dz = (x1 - x0) / L, (z1 - z0) / L; rx, rz = -dz, dx; d, o = V(dx, 0, dz), V(rx, 0, rz); A = V(x0, 0, z0); im, ic = inner or (mat, color); rm, rc = reveal or (mat, color); hs = sorted(holes)
        cuts = sorted({0, L, *[a for q in hs for a in (q[0], q[0] + q[1])]}); sf = surf or s._surf(mat); up = V(0, 1, 0)
        for a, b in zip(cuts[:-1], cuts[1:]):
            if b - a < 1e-4: continue
            m = (a + b) / 2; op = sorted((q[2], q[3]) for q in hs if q[0] <= m <= q[0] + q[1]); lo = 0; seg = []
            for p, q in op: seg.append((lo, p)); lo = q
            seg.append((lo, h))
            for p, q in seg:
                if q - p < 1e-4: continue
                for v0, v1, mm, cc in (((p, min(q, base[0]), base[1], base[2]), (max(p, base[0]), q, mat, color)) if base else ((p, q, mat, color),)):
                    if v1 - v0 > 1e-4: s.quad(A + d * b - o * t / 2 + up * (y + v0), -d * (b - a), up * (v1 - v0), mm, cc, lm=lm)
                s.quad(A + d * a + o * t / 2 + up * (y + p), d * (b - a), up * (q - p), im, ic, lm=lm)
                c = A + d * m; s.col(c[0], y + p, c[2], abs(dx) * (b - a) + abs(dz) * t, q - p, abs(dz) * (b - a) + abs(dx) * t, sf)
                e = V(abs(dx) * (b - a) + abs(dz) * t, q - p, abs(dz) * (b - a) + abs(dx) * t) / 2; w = s._wp(c[0], y + (p + q) / 2, c[2]); e = abs(s.M[-1][:3, :3]) @ e; s.solid.append((w[0] - e[0], w[0] + e[0], w[1] - e[1], w[1] + e[1], w[2] - e[2], w[2] + e[2]))
        for a, w, p, q in hs:   # 구멍 안쪽
            s.quad(A + d * a + o * t / 2 + up * (y + p), -o * t, up * (q - p), rm, rc, lm=.6); s.quad(A + d * (a + w) - o * t / 2 + up * (y + p), o * t, up * (q - p), rm, rc, lm=.6)
            s.quad(A + d * a - o * t / 2 + up * (y + q), d * w, o * t, rm, rc, lm=.6) if q < h - .001 else None
            s.quad(A + d * a + o * t / 2 + up * (y + p), d * w, -o * t, rm, rc, lm=.6) if p > .001 else None
        if 'Y' in caps: s.quad(A + o * t / 2 + up * (y + h), d * L, -o * t, mat, color, lm=.6)
        if 's' in caps: s.quad(A - o * t / 2 + up * y, o * t, up * h, mat, color, lm=.6)
        if 'e' in caps: s.quad(A + d * L + o * t / 2 + up * y, -o * t, up * h, mat, color, lm=.6)
    def stairs(s, x, y, z, dir, n, w, mat='concrete', color=None, rise=.17, run=.28, solid=True, nose=None, rail=None, surf=None):
        """첫 단 앞 모서리 가운데가 (x,y,z). dir '+x' '-x' '+z' '-z' 로 올라감. solid=False 이면 뜬 철 계단. 돌려주는 값: 꼭대기 (x,y,z)"""
        yaw = {'+z': 0, '+x': math.pi / 2, '-z': math.pi, '-x': -math.pi / 2}[dir]; sf = surf or s._surf(mat)
        with s.at(x, y, z, yaw):
            for i in range(n):
                h = (i + 1) * rise; zc = (i + .5) * run
                if solid:
                    s.quad((w / 2, i * rise, i * run), (-w, 0, 0), (0, rise, 0), mat, color, lm=.7); s.quad((-w / 2, h, (i + 1) * run), (w, 0, 0), (0, 0, -run), mat, color, lm=.7)
                    for q in (-1, 1): s.quad((q * w / 2, 0, (i + (q > 0)) * run), (0, 0, -q * run), (0, h, 0), mat, color, lm=.5)
                    s.col(0, 0, zc, w, h, run, sf)
                else: s.box(0, h - .04, zc, w, .04, run + .02, mat, color, col=False, lm=.5); s.col(0, h - .16, zc, w, .16, run, sf)
                if nose: s.quad((-w / 2, h + .004, i * run + .06), (w, 0, 0), (0, 0, -.06), nose[0], nose[1], lm=.3, lod=1); s.quad((w / 2, h - .03, i * run - .004), (-w, 0, 0), (0, .034, 0), nose[0], nose[1], lm=.3, lod=1)
            if not solid:
                H, D = n * rise, n * run; a = math.atan2(H, D); L = math.hypot(H, D)
                for q in (-1, 1):
                    with s.at(q * (w / 2 + .02), -.06, 0, 0, -a): s.box(0, -.1, L / 2, .03, .2, L, mat, color, col=False, lm=.3)
            elif True: s.quad((w / 2, 0, n * run), (-w, 0, 0), (0, n * rise, 0), mat, color, lm=.5) if False else s.quad((-w / 2, 0, n * run), (w, 0, 0), (0, n * rise, 0), mat, color, lm=.5)
            if rail:
                for q in ((-1, 1) if rail is True else rail):
                    X = q * (w / 2 - .04); P0, P1 = V(X, rise, run * .5), V(X, n * rise, (n - .5) * run)
                    for hh in (.5, .95): s.pipe([P0 + (0, hh, 0), P1 + (0, hh, 0)], .02, 'metal', '#c9a53a' if rail is True else '#8a8d90', n=6)
                    for k in np.linspace(0, 1, max(2, int(n / 4) + 1)): p = P0 + (P1 - P0) * k; s.box(p[0], p[1], p[2], .035, .95, .035, 'metal', '#8a8d90', col=False, lm=.2)
                    for i in range(0, n, 2): s.col(X, max(0, i * rise), (i + 1) * run, .05, rise * 2 + .95, run * 2, 'metal')
            t = s._wp(0, n * rise, n * run)
        return tuple(t)
    def rail(s, pts, h=1.05, color='#c9a53a', mat='metal', post=1.5, mid=1, kick=True, r=.021, col=True):
        """난간. pts=[(x,y,z)...]"""
        for a, b in zip(pts[:-1], pts[1:]):
            a, b = np.asarray(a, float), np.asarray(b, float); L = np.linalg.norm(b - a); d = (b - a) / L
            for k in range(mid + 1): s.pipe([a + (0, h * (k + 1) / (mid + 1), 0), b + (0, h * (k + 1) / (mid + 1), 0)], r, mat, color, n=6, lod=0 if k == mid else 1)
            n = max(1, round(L / post))
            for i in range(n + 1): p = a + d * L * i / n; s.box(p[0], p[1], p[2], .04, h, .04, mat, color, col=False, lm=.2, skip='y')
            if kick: c = (a + b) / 2; s.box(c[0], c[1], c[2], abs(d[0]) * L + .008, .1, abs(d[2]) * L + .008, mat, color, col=False, lm=.2, lod=1)
            if col: c = (a + b) / 2; s.col(c[0], min(a[1], b[1]), c[2], abs(d[0]) * L + .016, h + abs(a[1] - b[1]), abs(d[2]) * L + .016, 'metal')     # 길찾기 칸(±.49m)에 걸리지 않게 얇게

    # ---------- 소품 ----------
    def prop(s, name, x, y, z, yaw=0, scale=1, col='box', cut=None, color=None, tris=None, lm=48, lod=0, surf='metal', pitch=0, roll=0, res=None, static=True):
        """props.py 로 다듬어 둔 CC0 물건을 놓음. col: 'box' | False | [(x,y,z,w,h,d)...](물건 좌표). lm: 빛그림에서 차지할 점 수. cut=(x0,x1) 여러 개가 늘어선 묶음에서 그 범위의 것만(가운데로 옮김)"""
        D = load_prop(name, tris, cut); D['lo'] = np.asarray(D['lo']); rng = D['hi'] - D['lo']
        with s.at(x, y, z, yaw, pitch, roll, scale):
            for i, m in enumerate(D['mats']):
                reg = f"{name}_{m['i']}"; k = 'cut' if m['cut'] else 'prop'
                if reg not in s.regions: s.image(reg, m['img'] if res is None else m['img'].resize((res, res), Image.LANCZOS))
                F = D['F'][i]; u = np.unique(F); inv = np.zeros(len(D['P']), int); inv[u] = np.arange(len(u)); uv = D['T'][u]; a = lm * (len(F) / sum(len(f) for f in D['F'])) ** .5 / 10
                lo, sz = uv.min(0), np.ptp(uv, 0) + 1e-6
                s._emit(k, D['P'][u], D['N'][u], s._atlas_uv(k, reg, np.stack([uv[:, 0], uv[:, 1]], 1)), (uv - lo) / sz, globals()['col'](color) if color is not None else np.ones(3), 0, inv[F], (a, a), -10, lod)
            if col == 'box': c = (D['lo'] + D['hi']) / 2; s.col(c[0], D['lo'][1], c[2], *rng, surf)
            elif col:
                for b in col: s.col(*b, surf)
        return D
    def plants(s, name, pts, size=(1, 1), img=None, color=None, cross=2, lod=0, sway=True):
        """알파 구멍 그림 카드를 여러 곳에. pts=[(x,y,z,크기배수)...]. img=그림 파일/PIL(아래가 땅)"""
        if img is not None: s.image(name, img)
        for x, y, z, k in pts:
            a0 = s.rng.uniform(0, 3.14)
            for j in range(cross):
                a = a0 + j * math.pi / cross; w, h = size[0] * k, size[1] * k; d = V(math.cos(a), 0, math.sin(a)) * w / 2; g = col(color) if color is not None else 1
                n = V(0, 1, 0); k_, lay, c = s.mat('cut:' + name, color); P = [V(x, y, z) - d, V(x, y, z) + d, V(x, y + h, z) + d, V(x, y + h, z) - d]
                s._emit('cut', P, np.repeat(n[None], 4, 0), s._atlas_uv('cut', lay, np.array([[0, 0], [1, 0], [1, 1], [0, 1.]])), [[0, 0], [1, 0], [1, 1], [0, 1]], c, 0, [[0, 1, 2], [0, 2, 3]], (w * .3, h * .3), .5, lod)
    def decal(s, name, x, y, z, w, h, yaw=0, face='y', img=None, color=None, lod=0, lift=.008):
        """바닥(face='y')·벽(face='z' 이고 yaw 로 돌림)에 붙는 반투명 그림"""
        if img is not None: s.image(name, img)
        with s.at(x, y, z, yaw):
            if face == 'y': s.quad((-w / 2, lift, h / 2), (w, 0, 0), (0, 0, -h), 'decal:' + name, color, lod=lod, lm=.5)
            else: s.quad((-w / 2, -h / 2, lift), (w, 0, 0), (0, h, 0), 'decal:' + name, color, lod=lod, lm=.5)
    def panel(s, name, x, y, z, w, h, yaw=0, img=None, depth=.0, side='#d8d8d4', lm=1, emit=False, col=False, lod=0):
        """그림 한 장이 앞(+z)에 붙은 판(간판·포스터·모니터). depth>0 이면 상자"""
        if img is not None: s.image(name, img)
        with s.at(x, y, z, yaw):
            if depth: s.box(0, 0, -depth / 2, w, h, depth, 'metal', side, col=col, skip='Z', lm=lm * .6, lod=lod, solid=False)
            s.quad((-w / 2, 0, .002), (w, 0, 0), (0, h, 0), 'img:' + name, lm=lm, lod=lod)
    def lamp(s, x, y, z, w=1.2, d=.15, power=9.0, color='#fff2dc', mesh=True, gen=False):
        """천장 형광등(아래로 비춤): 굽기용 사각 조명 + 빛나는 판. power 9 ≈ 2.3m 아래 흰 바닥이 흐린 바깥의 절반 밝기. gen=True 는 전원(use power)을 켰을 때만 켜짐 → <id>_lm2.webp"""
        p = s._wp(x, y, z); s.lamps.append([*p, w, d, power, *globals()['col'](color), int(gen)])
        if mesh: s.quad((x - w / 2, y, z - d / 2), (w, 0, 0), (0, 0, d), 'emit', color, lm=.1)

    # ---------- 놀이 요소 ----------
    def _uses(s): return len(s.J['uses'])
    def spawn(s, x, z, y=0): s.J['spawns'].append([x, z, y])
    def mspawn(s, x, z, y=0): s.J['mspawns'].append([x, z, y])
    def pick(s, x, z, y=0): s.J['picks'].append([x, z, y])
    def zone(s, x, z, r=5, y=0): s.J['zone'] = dict(x=x, z=z, r=r, y=y)
    def boss(s, x, y, z): s.J['boss'] = [x, y, z]
    def amb(s, name, x=None, y=2, z=None, r=12): s.J['amb'].append([name, x, y, z, r])
    def area(s, **k): s.J['areas'].append(k)
    def zip(s, a, b): s.J['zips'].append([list(a), list(b)])
    def station(s, kind, x, y, z, yaw=0, part=None): s.J['stations'].append(dict(kind=kind, p=[x, y, z], yaw=yaw, part=part or 'st_' + kind))
    def breakable(s, kind, part, x, y, z, yaw=0, boxes=(), hp=40, r=.5, cy=.5, **extra):
        """부서지는 것: barrel(폭발) crate glass gas hydrant. boxes=[(x,y,z,w,h,d)] 물건 좌표"""
        s.J['props'].append(dict(kind=kind, part=part, p=[x, y, z], yaw=yaw, boxes=[s._tb(b, x, y, z, yaw) for b in boxes], hp=hp, r=r, cy=cy, **extra))
    def _tb(s, b, x, y, z, yaw):
        R = rotm(yaw); c = R @ V(*b[:3]) + (x, y, z); e = abs(R) @ V(*b[3:6]); return [*c, *e]
    def door(s, part, x, y, z, yaw=0, w=.9, h=2.1, t=.05, kind='swing', open=0, name='문', surf='metal', lock=None):
        """문. part 는 경첩(왼쪽 아래)이 원점이고 +x 로 뻗은 판. kind swing | slide(옆으로) | shutter(위로 감김)"""
        s.J['doors'].append(dict(part=part, p=[x, y, z], yaw=yaw, w=w, h=h, t=t, kind=kind, open=open, name=name, surf=surf, **({'lock': lock} if lock is not None else {})))
    def use(s, kind, x, y, z, name, **k): s.J['uses'].append(dict(kind=kind, p=[x, y, z], name=name, **k)); return len(s.J['uses']) - 1

    # ---------- 내보내기 ----------
    def _atlas(s):
        """그림들을 한 판에. 큰 것부터 선반 채우기"""
        if not s._img: return None
        size, sy = s.atlas; pad = 4; k = 1.0
        while True:
            it = sorted(((n, im.resize((max(4, int(im.width * k)), max(4, int(im.height * k))), Image.LANCZOS) if k < 1 else im) for n, im in s._img), key=lambda q: (-q[1].height, -q[1].width)); x = y = rowh = 0; pos = {}; ok = True
            for n, im in it:
                w, h = im.width + pad * 2, im.height + pad * 2
                if x + w > size: x = 0; y += rowh; rowh = 0
                if y + h > sy: ok = False; break
                pos[n] = (x + pad, y + pad, im); x += w; rowh = max(rowh, h)
            if ok: break
            k *= .93
        A = Image.new('RGBA', (size, sy), (90, 90, 90, 0))
        for n, (x, y, im) in pos.items():
            a = np.asarray(im).copy()
            if a[..., 3].min() < 250:      # 투명한 곳의 색을 가장자리 색으로 번지게
                from scipy import ndimage as nd
                m = a[..., 3] > 40
                if m.any(): i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); a[..., :3] = a[..., :3][tuple(i)]
            A.paste(Image.fromarray(np.pad(a, ((pad, pad), (pad, pad), (0, 0)), 'edge')), (x - pad, y - pad)); s.regions[n] = (x / size, 1 - (y + im.height) / sy, im.width / size, im.height / sy)
        print(f'그림판 {len(pos)}장 배율 {k:.2f} 높이 {y + rowh}'); return A
    def _pack(s, W=None):
        """빛조각을 네모로 채움. 글자 그대로 크기 순 선반"""
        W = W or s.lmres; ch = np.array(s.charts, float); use = np.array([c[2] != 0 for c in s.charts]); d = s.density; idx = np.nonzero(use)[0]
        for _ in range(60):
            k = np.where(ch[:, 2] < 0, -ch[:, 2], d * ch[:, 2]); w = np.maximum(2, np.ceil(ch[:, 0] * k)).astype(int) + 1; h = np.maximum(2, np.ceil(ch[:, 1] * k)).astype(int) + 1
            w, h = np.minimum(w, W - 4), np.minimum(h, W - 4); sw = h > w; a, b = np.where(sw, h, w), np.where(sw, w, h)   # 눕혀서 높이를 낮게
            x = y = rh = 0; X, Y = np.zeros(len(ch), int), np.zeros(len(ch), int); ok = True
            for i in idx[np.lexsort((-a[idx], -b[idx]))]:
                if x + a[i] + 2 > W: x = 0; y += rh; rh = 0
                if y + b[i] + 2 > W: ok = False; break
                X[i], Y[i] = x + 1, y + 1; x += a[i] + 2; rh = max(rh, b[i] + 2)
            if ok: break
            d *= .96
        print(f'빛조각 {len(idx)}개, 밀도 {d:.1f}점/m, 채움 {(y + rh) / W:.2f}'); s.lmdensity = d
        return X, Y, a, b, sw
    def build(s, probes=(2.0, (.9, 3.3, 5.7, 8.1)), hdr='kloofendal_overcast_puresky', light=None, sun=.5, soft=16, range=1.6, norm=None, extra=None):
        """light: gfx.js applyLight 의 값(sun 방향, sunCol, sunI, fog, haze, wet, rain...). hdr: 하늘 사진(Poly Haven). sun: 굽는 해 세기(하늘 대비 비율), soft: 해 번짐(도). range: 빛그림 최대 밝기"""
        light = dict(dict(sun=[.45, .8, .4], sunCol='#ffeeda', sunI=.35, sky=s.id + '_sky.webp', skyI=1.6, fog=['#bfc4c8', .009, 18], haze=.1, exp=1, wet=.35, probe=s.id + '_probe.bin'), **(light or {}))
        os.makedirs(OUT, exist_ok=True); os.makedirs(GAME + '/maps', exist_ok=True); W = s.lmres
        A = s._atlas(); P, N, T, L, C, Q = (np.concatenate(a) for a in (s.P, s.N, s.T, s.L, s.C, s.Q)); starts = np.cumsum([0] + [len(a) for a in s.P])
        for i, reg in getattr(s, '_pend', []): a, b = starts[i], starts[i + 1]; r = s.regions[reg]; T[a:b] = np.clip(T[a:b], 0, 1) * r[2:] + r[:2]
        X, Y, a, b, sw = s._pack(); l = np.where(sw[Q][:, None], L[:, ::-1], L); uv2 = np.stack([(X[Q] + .5 + l[:, 0] * (a[Q] - 1)) / W, (Y[Q] + .5 + l[:, 1] * (b[Q] - 1)) / W], 1)
        # 바운스용 평균색
        mean = np.array([s.texinfo[n]['mean'] for n in s.tex] + [[.5] * 3]); s.avg = C[:, :3].copy(); kinds = np.zeros(len(P), int); tint = C[:, :3].copy()
        for (k, *_), f in s.F.items():
            v = np.unique(np.concatenate(f)); 
            if k == 'tile': s.avg[v] = C[v, :3] * mean[np.minimum(C[v, 3].astype(int), len(s.tex))]
            elif k in ('prop', 'cut', 'decal', 'gloss') and A is not None: px = np.asarray(A.resize((256, 256)))[..., :3] / 255.; q = np.clip((T[v] * 256).astype(int), 0, 255); s.avg[v] = lin(px[255 - q[:, 1], q[:, 0]]) * C[v, :3]
        assert len(s.tex) <= 31; import flat; C = flat.mark(s, P, C.copy(), Q)          # 겹친 면의 앞뒤 순서
        prim = []
        for (k, cx, cz, lod, part), f in sorted(s.F.items(), key=lambda q: str(q[0])):
            F = np.concatenate(f); u, F2 = np.unique(F, return_inverse=True); F2 = F2.reshape(-1, 3); q = T[u].copy()
            if k == 'tile': q = q / UVMAX
            q[:, 1] = 1 - q[:, 1]
            prim.append(dict(name=f'{part or "s"}|{k}|{lod}|{cx}_{cz}', P=P[u], N=N[u], T=q, U=np.stack([uv2[u, 0], 1 - uv2[u, 1]], 1), C=np.concatenate([np.sqrt(np.clip(tint[u] / 4, 0, 1)), C[u, 3:] / 255], 1), A=s.avg[u], F=F2, kind=k, part=part, lod=lod))
        tri = {}
        for p in prim: tri[(p['lod'], bool(p['part']))] = tri.get((p['lod'], bool(p['part'])), 0) + len(p['F'])
        print('면', tri, '덩어리', len(prim)); nb = write_glb(f'{GAME}/maps/{s.id}.glb', prim); print('GLB', nb // 1024, 'KB')
        s._bake_glb(prim, probes)
        if A is not None: save_webp(A, f'{GAME}/maps/{s.id}_a.webp', 84); A.save(f'{OUT}/{s.id}_atlas.png')
        rd = lambda o: [rd(v) for v in o] if isinstance(o, (list, tuple, np.ndarray)) else {k: rd(v) for k, v in o.items()} if isinstance(o, dict) else round(float(o), 3) if isinstance(o, (float, np.floating)) else int(o) if isinstance(o, np.integer) else o
        J = dict(id=s.id, S=s.S, tex=[dict(n=n, **{k: s.texinfo[n][k] for k in ('file', 'size', 'rough', 'metal', 'wet', 'mean') if k in s.texinfo[n]}) for n in s.tex], uvmax=UVMAX, atlas=A is not None, boxes=s.boxes, surfs=s.surfs, ramps=s.ramps, parts=list(s.parts), lm2=any(l[9] for l in s.lamps), light=light, lmrange=range, **s.J, **(extra or {}))
        json.dump(rd(J), open(f'{GAME}/maps/{s.id}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); print('상자', len(s.boxes), 'json', os.path.getsize(f'{GAME}/maps/{s.id}.json') // 1024, 'KB')
        json.dump(rd(dict(id=s.id, res=W, lamps=s.lamps, sun=sun, soft=soft, dir=light['sun'], sunCol=light['sunCol'], hdr=hdr, range=range, norm=norm, S=s.S, probes=s.pgrid, boxes=[b[:6] for b in s.boxes])), open(f'{OUT}/{s.id}_bake.json', 'w'))
        kk = np.zeros(len(s.charts), int)
        for (k, *_q), f in s.F.items(): kk[Q[np.concatenate(f).ravel()]] = dict(cut=1, glass=2, decal=2, emit=3).get(k, 0) if not _q[3] else 9
        np.savez(f'{OUT}/{s.id}_rect.npz', X=X, Y=Y, w=a, h=b, kind=kk, use=np.array([c[2] != 0 for c in s.charts])); return s
    def _bake_glb(s, prim, probes):
        """언리얼용: 정적인 것을 불투명/유리/구멍으로 나눈 압축 안 한 GLB + 탐침(여섯 방향 작은 판) GLB"""
        st = [p for p in prim if not p['part'] and p['kind'] not in ('glass', 'decal')]; out = {}
        for nm, sel in (('solid', [p for p in st if p['kind'] not in ('emit', 'cut')]), ('cut', [p for p in st if p['kind'] == 'cut']), ('over', [p for p in prim if not p['part'] and p['kind'] in ('glass', 'decal')])):
            if not sel:
                if os.path.exists(f := f'{OUT}/{s.id}_{nm}.glb'): os.remove(f)
                continue
            o = np.cumsum([0] + [len(p['P']) for p in sel]); m = dict(P=np.concatenate([p['P'] for p in sel]), N=np.concatenate([p['N'] for p in sel]), T=np.concatenate([p['T'] for p in sel]), U=np.concatenate([p['U'] for p in sel]), C=np.concatenate([p['A'] for p in sel]), F=np.concatenate([p['F'] + k for p, k in zip(sel, o)])); raw_glb(f'{OUT}/{s.id}_{nm}.glb', m)
        st_, ys = probes; n = int(round((2 * s.S + 4) / st_)) + 1; x0 = -(n - 1) * st_ / 2; s.pgrid = dict(x0=x0, z0=x0, d=st_, n=n, ys=list(ys)); ny = len(ys); px = 4
        # 방향마다 한 층이 이어진 그림이 되게 놓음 (잡음 제거가 이웃과 섞여도 자연스럽게)
        RW = math.ceil(math.sqrt(6 * ny)); res = 2 ** math.ceil(math.log2(RW * n * px)); s.pgrid.update(res=res, px=px, rw=RW)
        D = [((0, 0, -1), (0, 1, 0)), ((0, 0, 1), (0, 1, 0)), ((1, 0, 0), (0, 0, -1)), ((1, 0, 0), (0, 0, 1)), ((1, 0, 0), (0, 1, 0)), ((-1, 0, 0), (0, 1, 0))]   # +x -x +y -y +z -z
        ix, iz = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); ix, iz = ix.ravel(), iz.ravel(); P, N, U = [], [], []
        for f, (u, v) in enumerate(D):
            u, v = V(*u) * .01, V(*v) * .01; nn = unit(np.cross(u, v))
            for j, y in enumerate(ys):
                t = f * ny + j; tx, tz = t % RW * n * px, t // RW * n * px; c = np.stack([x0 + ix * st_, np.full(len(ix), y), x0 + iz * st_], 1)
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): P.append(c + u * a + v * b); N.append(np.repeat(nn[None], len(c), 0)); U.append(np.stack([(tx + ix * px + px / 2 + a * px / 2) / res, (tz + iz * px + px / 2 + b * px / 2) / res], 1))
        k = len(ix); P, N, U = (np.stack([np.stack(a[i * 4:i * 4 + 4], 1) for i in range(6 * ny)]).reshape(-1, len(a[0][0])) for a in (P, N, U)); i = np.arange(len(P) // 4)[:, None] * 4; F = np.concatenate([i + [0, 1, 2], i + [0, 2, 3]])
        raw_glb(f'{OUT}/{s.id}_probe.glb', dict(P=P, N=N, T=U, U=U, C=np.full((len(P), 3), .5), F=F)); print('탐침', len(ys) * n * n, '판', res)

# ---------- 파일 ----------
def save_webp(im, path, q=80, limit=None):
    while True:
        im.save(path, quality=q, method=6, alpha_quality=85, exact=True)
        if not limit or os.path.getsize(path) <= limit or q < 30: break
        q -= 4
    print(os.path.basename(path), os.path.getsize(path) // 1024, 'KB', 'q', q)
_pc = {}
def load_prop(name, tris=None, cut=None):
    k = name, tris, cut
    if k not in _pc:
        D = np.load(f'{PROPS}/{name}.npz', allow_pickle=True); lod = 'lo' if tris == 'lo' and 'P_lo' in D else ''; sx = '_lo' if lod else ''
        mats = [dict(i=i, img=Image.open(f'{PROPS}/{name}_{i}.png'), cut=bool(c)) for i, c in enumerate(D['cut'])]; F = D['F' + sx]; M = D['M' + sx]
        _pc[k] = dict(P=D['P' + sx], N=D['N' + sx], T=D['T' + sx], F=[F[M == i] for i in range(len(mats)) if True], mats=mats, lo=D['P' + sx].min(0), hi=D['P' + sx].max(0))
        ok = [i for i, f in enumerate(_pc[k]['F']) if len(f)]; _pc[k]['F'] = [_pc[k]['F'][i] for i in ok]; _pc[k]['mats'] = [mats[i] for i in ok]
        if cut:
            p = _pc[k]; P = p['P']; p['F'] = [f[(P[f][:, :, 0].mean(1) > cut[0]) & (P[f][:, :, 0].mean(1) < cut[1])] for f in p['F']]; ok = [i for i, f in enumerate(p['F']) if len(f)]; p['F'] = [p['F'][i] for i in ok]; p['mats'] = [p['mats'][i] for i in ok]
            q = P[np.unique(np.concatenate([f.ravel() for f in p['F']]))]; c = (q.min(0) + q.max(0)) / 2; c[1] = q[:, 1].min(); p['P'] = P - c; p['lo'], p['hi'] = q.min(0) - c, q.max(0) - c
    return _pc[k]
def _meshopt():
    import bpy, ctypes, pathlib
    d = next(p for p in (pathlib.Path(bpy.__file__).parents) if (p / 'bf_intern_meshopt_bridge.dll').exists() or (p / 'bpy' / 'bf_intern_meshopt_bridge.dll').exists()); d = d if (d / 'bf_intern_meshopt_bridge.dll').exists() else d / 'bpy'; os.add_dll_directory(str(d)); lib = ctypes.CDLL(str(d / 'bf_intern_meshopt_bridge.dll')); S, VP = ctypes.c_size_t, ctypes.c_void_p
    for f, a, r in (('encodeIndexVersion', [ctypes.c_int], None), ('encodeVertexVersion', [ctypes.c_int], None), ('encodeIndexBufferBound', [S, S], S), ('encodeIndexBuffer', [VP, S, VP, S], S), ('encodeVertexBufferBound', [S, S], S), ('encodeVertexBuffer', [VP, S, VP, S, S], S)): getattr(lib, f).argtypes = a; getattr(lib, f).restype = r
    lib.encodeIndexVersion(1); lib.encodeVertexVersion(0)
    def enc(a, idx=False):
        a = np.ascontiguousarray(a); n = len(a)
        if idx: b = lib.encodeIndexBufferBound(n, int(a.max()) + 1); buf = (ctypes.c_ubyte * b)(); w = lib.encodeIndexBuffer(buf, b, a.ctypes.data, n)
        else: st = a.strides[0]; b = lib.encodeVertexBufferBound(n, st); buf = (ctypes.c_ubyte * b)(); w = lib.encodeVertexBuffer(buf, b, a.ctypes.data, n, st)
        return bytes(buf[:w])
    return enc
def order(F, nv):
    """꼭짓점 캐시에 맞춰 순서 바꾸기(가까운 것끼리)와 꼭짓점 다시 번호"""
    u, first = np.unique(F.ravel(), return_index=True); rk = np.empty(nv, int); o = u[np.argsort(first)]; rk[o] = np.arange(len(o)); return rk[F], o
def write_glb(path, prim, grid=65.536):
    """EXT_meshopt_compression + KHR_mesh_quantization. 이름 '부품|종류|lod|칸'. 위치는 모든 덩어리가 같은 2mm 격자를 써서 틈이 없음"""
    enc = _meshopt(); bv, ac, meshes, nodes = [], [], [], []; blob = bytearray(); ulen = 0
    def view(a, mode, tgt):
        nonlocal ulen
        idx = mode == 'TRIANGLES'; e = enc(a.ravel() if idx else a, idx); n = a.size if idx else len(a); st = 4 if idx else a.strides[0]
        while len(blob) % 4: blob.append(0)
        v = dict(buffer=1, byteOffset=ulen, byteLength=n * st, target=tgt, extensions=dict(EXT_meshopt_compression=dict(buffer=0, byteOffset=len(blob), byteLength=len(e), byteStride=st, count=n, mode=mode)))
        if not idx: v['byteStride'] = st
        blob.extend(e); ulen += n * st; ulen = (ulen + 3) // 4 * 4; bv.append(v); return len(bv) - 1
    for p in prim:
        F, o = order(p['F'], len(p['P'])); n = len(o); g = grid; c0 = np.zeros(3)
        if np.abs(p['P']).max() > grid * .99:           # 먼 배경: 칸 가운데를 기준으로 같은 2mm 격자(1024m 로 잡으면 3cm 격자가 되어 창문이 벽과 겹쳐 깜빡임). 한 덩어리가 130m 보다 크면 어쩔 수 없이 성긴 격자
            a_, b_ = p['P'].min(0), p['P'].max(0); sp = 2 * grid / 65535; c0 = np.round((a_ + b_) / 2 / sp) * sp
            if (b_ - a_).max() / 2 > grid * .99: g, c0 = 1024., np.zeros(3); print('  성긴 격자', p['name'], (b_ - a_).round().tolist())
        q = np.zeros((n, 4), np.uint16); q[:, :3] = np.round((p['P'][o] - c0 + g) / (2 * g) * 65535); nn = np.zeros((n, 4), np.int8); nn[:, :3] = np.round(p['N'][o] * 127)
        t = np.round(np.clip(p['T'][o], 0, 1) * 65535).astype(np.uint16); u = np.round(np.clip(p['U'][o], 0, 1) * 65535).astype(np.uint16); c = np.round(np.clip(p['C'][o], 0, 1) * 255).astype(np.uint8); at = {}
        for k, a, ct, ty, mm in (('POSITION', q, 5123, 'VEC3', 1), ('NORMAL', nn, 5120, 'VEC3', 0), ('TEXCOORD_0', t, 5123, 'VEC2', 0), ('TEXCOORD_1', u, 5123, 'VEC2', 0), ('COLOR_0', c, 5121, 'VEC4', 0)):
            d = dict(bufferView=view(a, 'ATTRIBUTES', 34962), componentType=ct, count=n, type=ty, normalized=True)
            if mm: d.update(min=(q[:, :3].min(0) / 65535).tolist(), max=(q[:, :3].max(0) / 65535).tolist())
            ac.append(d); at[k] = len(ac) - 1
        ac.append(dict(bufferView=view(F.astype(np.uint32), 'TRIANGLES', 34963), componentType=5125, count=F.size, type='SCALAR')); meshes.append(dict(primitives=[dict(attributes=at, indices=len(ac) - 1, mode=4)], name=p['name'])); nodes.append(dict(mesh=len(meshes) - 1, name=p['name'], translation=(c0 - g).tolist(), scale=[2 * g] * 3))
    J = dict(asset=dict(version='2.0'), extensionsUsed=['EXT_meshopt_compression', 'KHR_mesh_quantization'], extensionsRequired=['EXT_meshopt_compression', 'KHR_mesh_quantization'], scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=meshes, accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(blob)), dict(byteLength=ulen, extensions=dict(EXT_meshopt_compression=dict(fallback=True)))])
    return _glb(path, J, bytes(blob))
def _glb(path, J, blob):
    j = json.dumps(J, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); blob += b'\0' * (-len(blob) % 4); d = struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(blob)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(blob), b'BIN\0') + blob; open(path, 'wb').write(d); return len(d)
def raw_glb(path, m):
    arr = [(m['P'].astype('f4'), 'VEC3', 5126), (m['N'].astype('f4'), 'VEC3', 5126), (m['T'].astype('f4'), 'VEC2', 5126), (m['U'].astype('f4'), 'VEC2', 5126), (np.concatenate([np.clip(m['C'], 0, 1), np.ones((len(m['C']), 1))], 1).astype('f4'), 'VEC4', 5126), (m['F'].astype('u4').ravel(), 'SCALAR', 5125)]
    blob = b''; bv, ac = [], []
    for a, t, c in arr: bv.append(dict(buffer=0, byteOffset=len(blob), byteLength=a.nbytes)); d = dict(bufferView=len(bv) - 1, componentType=c, count=len(a), type=t); d.update(dict(min=a.min(0).tolist(), max=a.max(0).tolist()) if len(ac) == 0 else {}); ac.append(d); blob += a.tobytes()
    _glb(path, dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0])], nodes=[dict(mesh=0, name='m')], meshes=[dict(primitives=[dict(attributes=dict(POSITION=0, NORMAL=1, TEXCOORD_0=2, TEXCOORD_1=3, COLOR_0=4), indices=5, material=0)])], materials=[dict(name='m', pbrMetallicRoughness=dict(metallicFactor=0, roughnessFactor=1))], accessors=ac, bufferViews=bv, buffers=[dict(byteLength=len(blob))]), blob)
