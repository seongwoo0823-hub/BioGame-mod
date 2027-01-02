# C 팀 전장(ruin ward rail) 공통: B 팀 kit.Map 위에 물건(Geo)·식물 판·덩굴·흙더미·낙서 얹기
import sys, os, math, json, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../maps']
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import kit, pieces as P
from kit import Map, WORK, GAME, lin, srgb
from geo import Geo, normal
CO = WORK + '/out/c'; pi = math.pi
# 물건 재질 → (타일 무늬, 밝기 배수) 또는 (무늬, 단색)
GM = dict(carpaint=('carpaint', 1), rust=('rust', 1.6), tank=('carpaint', 1), concrete=('concrete', 1), bark=('bark', 1), pinebark=('bark', .8), wood=('wood', 1.3), steel=('metal', None), plastic=('metal', None), rubber=('metal', (.022, .022, .023)), dark=('metal', (.008, .008, .009)), carglass=('gloss', (.02, .024, .025)), lamp=('gloss', None), redlamp=('gloss', None), cloth=('metal', None), sign=('metal', None), grate=('checker', 1), rock=('rock', 1))
TEXC = dict(   # 맵 전용 타일 무늬 (texture.py make 인자)
    carpaint=dict(source='rusty_metal_02', sat=.42, contrast=.8, surf='metal', metal=0, rough=[.62, -.1], gray=.42), gloss=dict(source='painted_plaster_wall', sat=0, gray=.5, surf='glass', metal=0, rough=[.16, .0], npx=256), bark=dict(source='bark_brown_02', sat=.6, gray=.1, surf='wood'),
    moss=dict(source='concrete_moss', sat=.62, gray=.085, surf='grass'), rock=dict(source='rock_face_03', sat=.35, gray=.19, flat=.4), ballast=dict(source='gravel_stones', sat=.3, gray=.16, contrast=1.3, surf='dirt'), plaster_ruin=dict(source='damaged_plaster', sat=.6, gray=.3), wall_wet=dict(source='wet_mossy_concrete_wall', sat=.5, gray=.19), leafy=dict(source='leafy_grass', sat=.62, gray=.1, surf='grass'), road_old=dict(source='road_damaged', sat=.35, gray=.08, wet=1, flat=.6), cracked=dict(source='cracked_concrete', sat=.3, gray=.16), lino=dict(source='old_linoleum_flooring_01', sat=.3, gray=.2, surf='concrete', wet=.6), crackle=dict(source='worn_cracked_plaster', sat=.3, gray=.28))
def textures(names, dir='maps/ruin'):
    f = f'{CO}/texc.json'; J = json.load(open(f)) if os.path.exists(f) else {}
    for n in names:
        if n not in J or not os.path.exists(f'{GAME}/{dir}/{n}_c.webp'):
            from texture import make
            J[n] = make(n, dir=dir, **TEXC[n]); json.dump(J, open(f, 'w'))
    return {n: J[n] for n in names}

def bake_geo(g):
    """Geo → (종류, 그림, lod, 방향) 묶음. 매끈한 면의 법선을 이웃과 평균"""
    if hasattr(g, '_b'): return g._b
    H = {}; N = [normal(f[2]) for f in g.F]
    for f, n in zip(g.F, N):
        if f[4]:
            for p in f[2]: H.setdefault(tuple(np.round(p, 3)), []).append(n)
    B = {}
    for f, n in zip(g.F, N):
        if not n.any(): continue
        veg = f[0] == 'veg'
        if veg: u = f[3].mean(0); k = int(u[0] * 4) + 4 * (3 - int(u[1] * 4)); key = ('cut', k, 0, len(B))
        else: a = int(np.argmax(np.abs(n))); key = ('tile', 'in' if f[0] in ('dark', 'cloth', 'rubber') else 'out', getattr(f, 'lod', 0) or (f[6] if len(f) > 6 else 0), a * 2 + (n[a] > 0))
        vn = [unit(sum(m for m in H[tuple(np.round(p, 3))] if m @ n > .5)) for p in f[2]] if f[4] else [n] * len(f[2])
        B.setdefault(key, []).append((f, n, vn))
    C = {}
    for key, fs in B.items():
        if key[0] == 'cut': C[key] = fs; continue
        par = list(range(len(fs))); seen = {}
        def root(i):
            while par[i] != i: par[i] = par[par[i]]; i = par[i]
            return i
        for i, (f, n, vn) in enumerate(fs):
            for p in np.round(f[2], 3).tolist():
                q = tuple(p)
                if q in seen: par[root(i)] = root(seen[q])
                else: seen[q] = i
        for i, e in enumerate(fs): C.setdefault(key[:3] + (key[3], root(i)), []).append(e)
    g._b = C; return C
unit = lambda v: np.asarray(v, float) / (np.linalg.norm(v) or 1)

from inst import Inst
import inst as _I
class CMap(Inst, Map):
    def __init__(s, id, **k): super().__init__(id, **k); s.R = np.random.default_rng(k.get('seed', 7)); s._veg = None; s.hf = lambda x, z: 0.
    def need(s, *names, dir='maps/ruin'):
        for n, i in textures(names, dir).items(): s.add_tex(n, i)
    alias = {}
    def build(s, **k): return _I.build(s, super().build, **k)
    def prop(s, name, x, y, z, yaw=0, scale=1, **k):
        with s.inst(('p', name, scale, repr(sorted((q, v) for q, v in k.items() if q != 'col'))), x, y, z, yaw, k.get('pitch', 0), k.get('roll', 0), scale): super().prop(name, x, y, z, yaw, scale, **k)
    def mat(s, name, color=None): return super().mat(s.alias.get(name, name), color)
    def station(s, kind, x, y, z, yaw=0, part=None):
        import town as T
        if 'decon' not in s.regions and not getattr(s, '_st', 0): s._st = 1; T.station_images(s); T.stations(s)
        T.station(s, kind, x, z, y, yaw)
    def _gm(s, m, tint):
        t, c = GM[m]; t = s.alias.get(t, t); k, lay, _ = s.mat(t); mean = np.array(s.texinfo[t]['mean'])
        return lay, (np.array(tint) * c if np.isscalar(c) else np.array(c) / mean if c is not None else np.array(tint) / mean)
    def vegimg(s, i):
        n = f'veg{i}'
        if n not in s.regions:
            if s._veg is None: s._veg = Image.open(CO + '/veg.png')
            im = s._veg.crop((i % 4 * 512, i // 4 * 512, i % 4 * 512 + 512, i // 4 * 512 + 512))
            if i in (6, 7, 8, 9):   # 풀 밑동: 잎마다 시작 높이가 달라 바닥에서 반듯하게 잘리지 않음
                a = np.asarray(im).copy(); g = np.random.default_rng(i); x = np.arange(512); c = np.abs(x / 256 - 1); cut = 8 + 70 * c ** 1.5 + np.interp(x, np.linspace(0, 511, 90), g.uniform(0, 1, 90)) * (26 + 60 * c); y = 511 - np.arange(512)[:, None]; a[..., 3] = np.where(y < cut[None], 0, a[..., 3]); im = Image.fromarray(a)
            s.image(n, im.resize((s.vegpx,) * 2, Image.LANCZOS))
        return n
    vegpx = 400
    def put(s, g, x, y, z, yaw=0, scale=1, col=(), lm=.6, lod=0, tint=None, pitch=0, roll=0, sway=.35, **k):
        if s.__dict__.get('_rub'): lod = 0   # 큰 잔해 더미는 모든 화질에서 다 그림(아래 것만 빠지면 위 것이 떠 보임)
        s.__dict__.setdefault('_keep', {})[id(g)] = g; d = k.get('dome')
        with s.inst(('g', id(g), lm, lod, sway, k.get('cut2', 0), None if d is None else tuple(d)), x, y, z, yaw, pitch, roll, scale, tint): s._put(g, x, y, z, yaw, scale, col, lm, lod, tint, pitch, roll, sway, **k)
    def _put(s, g, x, y, z, yaw=0, scale=1, col=(), lm=.6, lod=0, tint=None, pitch=0, roll=0, sway=.35, lodmax=2, dome=None, surf='metal', cut2=0):
        """Geo 물건 놓기. col = [(x,y,z,w,h,d)...] 물건 좌표의 충돌 상자. cut2: 잎 판 가운데 이 비율은 lod+1 로"""
        B = bake_geo(g); nc = 0
        with s.at(x, y, z, yaw, pitch, roll, scale):
            for (kind, im, l, dr, *_), fs in B.items():
                if kind == 'cut':
                    f = fs[0][0]; n = s.vegimg(im); p = f[2]; uv = f[3].copy(); uv[:, 0] = (uv[:, 0] - (im % 4) / 4) * 4; uv[:, 1] = (uv[:, 1] - 1 + (im // 4 + 1) / 4) * 4; c = p.mean(0); nn = unit(c - dome) * .75 + np.array([0, .5, 0]) if dome is not None else np.array([0, 1., 0]); w, h = np.linalg.norm(p[1] - p[0]), np.linalg.norm(p[2] - p[1]); nc += 1
                    s._emit('cut', p, np.repeat(unit(nn)[None], len(p), 0), s._atlas_uv('cut', n, uv), [[0, 0], [1, 0], [1, 1], [0, 1]][:len(p)], np.array(f[1]) * (1 if tint is None else tint), 0, [[0, 1, 2], [0, 2, 3]], (w * .25, h * .25), .5, min(2, lod + (1 if cut2 and (nc * .618) % 1 < cut2 else 0)))
                    s.C[-1][:, 3] = np.clip(uv[:, 1] if dome is None else .55 + .45 * uv[:, 1], 0, 1) * sway * 255; s.flag(True); continue
                a = dr // 2; o = [i for i in range(3) if i != a]; PP, NN, TT, CC, LL, FF, KK = [], [], [], [], [], [], []; n0 = 0
                for f, n, vn in fs:
                    p = f[2]; lay, c = s._gm(f[0], f[1]); z_ = s.texinfo[s.tex[lay]]['size']; from geo import boxuv
                    t = (np.asarray(f[5], float) if f[5] is not None else boxuv(p)) / z_; t = t - np.floor(t.min(0)); m = len(p); PP.append(p); NN.append(vn); TT.append(t); CC.append(np.repeat((c * (1 if tint is None or f[0] != 'carpaint' else np.array(tint)))[None], m, 0)); LL.append(np.full(m, lay)); KK.append(np.full(m, f[0] == 'carpaint')); FF += [[n0, n0 + i, n0 + i + 1] for i in range(1, m - 1)]; n0 += m
                PP, NN, TT, CC, LL = (np.concatenate(q) for q in (PP, NN, TT, CC, LL)); K = np.round(np.concatenate([PP * 2000, NN * 20, TT * 500, CC * 200, LL[:, None], np.concatenate(KK)[:, None]], 1)); _, i0, inv = np.unique(K, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); F = inv[np.array(FF)]
                q = PP[i0][:, o]; lo = q.min(0); sz = np.ptp(q, 0) + 1e-3; s._emit('tile', PP[i0], NN[i0], TT[i0], (q - lo) / sz, CC[i0], 0, F, sz * scale, lm, min(2, lod + l)); s.C[-1][:, 3] = LL[i0]; s.flag(np.concatenate(KK)[i0])
            for b in col: s.col(*b, surf)
    # ---------- 자연 ----------
    def free(s, x, z, y, r=.15, h=.5):
        if len(s.boxes) != getattr(s, '_fn', -1): s._fb = np.array(s.boxes)[:, :6]; s._fn = len(s.boxes)
        b = s._fb; return not np.any((np.abs(x - b[:, 0]) < b[:, 3] / 2 + r) & (np.abs(z - b[:, 2]) < b[:, 5] / 2 + r) & (b[:, 1] < y + h) & (b[:, 1] + b[:, 4] > y + .06))
    def scatter(s, geos, n, area, y=None, size=(.7, 1.2), lods=(.3, .35, .35), tint=(.75, 1.05), pred=None, r=.12, sway=.5, lm=.5):
        """풀·꽃 흩뿌리기. area=(x0,z0,x1,z1), y 는 값 또는 f(x,z)"""
        k = 0
        for _ in range(n * 4):
            if k >= n: break
            x, z = s.R.uniform(area[0], area[2]), s.R.uniform(area[1], area[3]); yy = (y(x, z) if callable(y) else y) if y is not None else s.hf(x, z)
            if yy is None or pred and not pred(x, z) or not s.free(x, z, yy, r): continue
            f = s.R.uniform(*tint); l = int(np.searchsorted(np.cumsum(lods), s.R.random() * .999)); s.put(geos[s.R.integers(len(geos))], x, yy, z, s.R.uniform(0, 2 * pi), s.R.uniform(*size), lod=l, tint=(f, f, f), sway=sway); k += 1
        return k
    ivyk = 1.
    def ivy(s, x0, z0, x1, z1, y0, y1, n, hang=.55, lod=0, size=(1.3, 2.4), tint=(.6, 1.0)):
        """벽(진행 방향 오른쪽이 바깥)에 붙은 덩굴. hang 비율만큼 위에서 늘어짐"""
        L = math.hypot(x1 - x0, z1 - z0); d = np.array([(x1 - x0) / L, 0, (z1 - z0) / L]); o = np.array([-d[2], 0, d[0]])
        for i in range(int(n * s.ivyk)):
            a = s.R.uniform(.05, .95) * L; sz = s.R.uniform(*size); h = s.R.random() < hang; f = s.R.uniform(*tint); g = Geo(); up = unit(np.array([0, 1, 0]) + o * s.R.uniform(-.05, .1)); rt = unit(d + np.array([0, s.R.normal(0, .12), 0])); c = np.array([x0, 0, z0]) + d * a + o * s.R.uniform(.03, .13)
            y = (min(y1, s.R.uniform(y0 + (y1 - y0) * .45, y1 + .1)) - sz) if h else s.R.uniform(y0, max(y0 + .1, y1 - sz * .9)) - .1; P.card(g, 4 if h else 5, c + (0, max(y, y0 - .2), 0), up, rt * (1 if not h or True else -1), sz, sz, (f, f, f), i % 2); s.put(g, 0, 0, 0, sway=.12, lod=min(2, lod + i % 3), lm=.5)
    def mound(s, x, z, rx, rz, h=.06, mat='moss', color=None, y=0., seed=0, n=14, m=3, lod=0, rough=.25, lm=.4):
        """가장자리가 들쭉날쭉한 낮은 흙·풀 더미"""
        R = np.random.default_rng(abs(seed) + int(x * 13 + z * 7) % 9999); a = np.arange(n + 1) * 2 * pi / n; q = 1 + rough * (R.uniform(-1, 1, n + 1) * .6 + .5 * np.sin(a * 3 + R.uniform(0, 6))); q[-1] = q[0]
        G = []
        for i in range(m + 1): t = max(i / m, .004); hh = h * (1 - t ** 2.2) * (1 + .25 * R.uniform(-1, 1, n + 1)); hh[-1] = hh[0]; G.append(np.stack([x + np.cos(a) * rx * q * t, y + (hh if 0 < i < m else np.full(n + 1, h if i == 0 else -.025)), z + np.sin(a) * rz * q * t], 1))
        s.grid(np.array(G), mat, color, lm=lm, lod=lod)
    def moundy(s, x, z, rx, rz, h, y=0.):
        """mound 의 표면 높이 함수(들쭉날쭉한 가장자리만큼 안쪽으로 잡음)"""
        return lambda a, b: y + h * max(0., 1 - (math.hypot((a - x) / rx, (b - z) / rz) / .85) ** 2.2)
    def panel(s, name, x, y, z, w, h, yaw=0, img=None, depth=.0, side='#d8d8d4', lm=1, emit=False, col=False, lod=0):
        """큰 간판은 'gloss' 로: 'prop' 그림은 low 에서 14m 밖이면 숨겨져 빈 판이 됨"""
        if w < 1.5 or emit: return super().panel(name, x, y, z, w, h, yaw, img, depth, side, lm, emit, col, lod)
        if img is not None: s.image(name, img)
        with s.at(x, y, z, yaw):
            if depth: s.box(0, 0, -depth / 2, w, h, depth, 'metal', side, col=col, skip='Z', lm=lm * .6, lod=lod, solid=False)
            s.quad((-w / 2, 0, .002), (w, 0, 0), (0, h, 0), 'gloss:' + name, lm=lm, lod=lod)
    def rubble(s, x, z, r, n, y=0., h=.5, mat='concrete', color='#8b857a', col=False, big=.5, lod=0):
        s._rub = big >= 1; s._rubble(x, z, r, n, y, h, mat, color, col, big, lod); s._rub = False
    def _rubble(s, x, z, r, n, y=0., h=.5, mat='concrete', color='#8b857a', col=False, big=.5, lod=0):
        """부서진 콘크리트·벽돌 조각. y 가 함수면 조각이 놓인 자리의 표면 높이 y(x,z) 에 조금 묻히게 놓음(공중에 뜨지 않게)"""
        for i in range(n):
            a = s.R.uniform(0, 2 * pi); d = r * s.R.random() ** .7; w = big * s.R.uniform(.25, 1); t = w * s.R.uniform(.25, .6); hh = h * max(0, 1 - d / r) * s.R.uniform(.3, 1)
            g = Geo(); g.box({'concrete': 'concrete'}.get(mat, mat), 0, 0, 0, w, t, w * s.R.uniform(.5, 1), .02); px, pz = x + math.cos(a) * d, z + math.sin(a) * d; s.put(g, px, y(px, pz) - t * .35 if callable(y) else y + hh, pz, s.R.uniform(0, 6.28), lm=.4, lod=lod if i % 2 else min(2, lod + 1), pitch=s.R.normal(0, .35), roll=s.R.normal(0, .35))
        if col: s.colcyl(x, 0 if callable(y) else y, z, r * .75, h * .7, 'concrete')
    def rock(s, x, y, z, w, h, d, seed=0, mat='rock', color=None, n=12, m=6, col=True, lod=0, lm=.5, flat=.35):
        """울퉁불퉁한 바위(위가 좁은 둥근 덩이), 밑은 땅속"""
        R = np.random.default_rng(seed); a = np.arange(n + 1) * 2 * pi / n; ph = R.uniform(0, 6, 8); G = []
        for i in range(m + 1):
            t = i / m; r = (math.cos(t * pi / 2) ** (flat)) if i < m else 0.; yy = math.sin(t * pi / 2); q = 1 + .16 * np.sin(a * 2 + ph[0] + t * 2) + .11 * np.sin(a * 3 + ph[1] - t * 3) + .07 * np.sin(a * 5 + ph[2] + t * 5) + R.uniform(-.06, .06, n + 1); q[-1] = q[0]; G.append(np.stack([x + np.cos(a) * w / 2 * r * q, y - .15 + (h + .15) * yy * (1 + .07 * np.sin(a * 3 + ph[3]) * (i < m)), z + np.sin(a) * d / 2 * r * q], 1))
        G[0][:, 1] = y - .3; s.grid(np.array(G)[:, ::-1], mat, color, lm=lm, lod=lod)
        if col: s.col(x, y, z, w * .84, h * .62, d * .84, 'concrete'); s.col(x, y, z, w * .6, h * .92, d * .6, 'concrete')
    def text(s, name, t, w=512, h=160, fg='#e8e4d8', bg=None, size=None, grime=.35, font='malgunbd.ttf', border=None, seed=1):
        """간판·경고문·낙서 그림. bg 없으면 투명(decal)"""
        im = Image.new('RGBA', (w, h), bg or (0, 0, 0, 0)); d = ImageDraw.Draw(im); L = t.split('\n'); size = size or int(h / len(L) * .68); f = ImageFont.truetype('C:/Windows/Fonts/' + font, size)
        if border: d.rectangle([6, 6, w - 7, h - 7], outline=border, width=8)
        for i, q in enumerate(L): bb = d.textbbox((0, 0), q, font=f); d.text(((w - bb[2] + bb[0]) / 2 - bb[0], h * (i + .5) / len(L) - (bb[3] + bb[1]) / 2), q, font=f, fill=fg)
        return s.image(name, worn(im, grime, seed))

def noise(w, h, scales=(6, 18, 60), seed=0):
    R = np.random.default_rng(seed); o = np.zeros((h, w))
    for i, k in enumerate(scales): q = Image.fromarray((R.random((max(2, h * k // max(w, h)) + 1, max(2, w * k // max(w, h)) + 1)) * 255).astype('u1')).resize((w, h), Image.BICUBIC); o += np.asarray(q) / 255. / 1.6 ** i
    return (o - o.min()) / np.ptp(o)
def worn(im, k=.35, seed=1):
    """벗겨지고 때 탄 흔적"""
    a = np.asarray(im.convert('RGBA')).astype(float); n = noise(im.width, im.height, seed=seed); m = noise(im.width, im.height, (20, 70, 160), seed + 5); dirt = 1 - k * .8 * n; op = a[..., 3].min() < 200
    a[..., :3] *= dirt[..., None]; hole = m > 1 - k * .75
    if op: a[..., 3] *= np.where(hole, .12, .6 + .4 * (1 - n))
    else: a[hole, :3] = a[hole, :3] * .4 + np.array([70, 52, 40]) * .6
    return Image.fromarray(a.clip(0, 255).astype('u1'))
def blotch(w, h, col, seed=0, edge=.5, a=220, scales=(5, 14, 40)):
    """가장자리가 번진 얼룩(이끼·낙엽·물때) 투명 그림"""
    n = noise(w, h, scales, seed); y, x = np.mgrid[-1:1:h * 1j, -1:1:w * 1j]; r = 1 - np.sqrt(x * x + y * y); m = np.clip((r + (n - .5) * 1.1) / edge, 0, 1); o = np.zeros((h, w, 4)); f = noise(w, h, (40, 120, 250), seed + 3); o[..., :3] = np.array(col)[None, None] * (.55 + .8 * f)[..., None]; o[..., 3] = m * a; return Image.fromarray(o.clip(0, 255).astype('u1'))
def leaves_img(w=512, seed=3, n=420):
    im = Image.new('RGBA', (w, w)); d = ImageDraw.Draw(im); R = np.random.default_rng(seed)
    for i in range(n):
        r, a = abs(R.normal(0, .38)), R.uniform(0, 6.28); x, y = w / 2 + math.cos(a) * r * w / 2, w / 2 + math.sin(a) * r * w / 2; l = R.uniform(6, 13); t = R.uniform(0, 6.28); c = np.array([(112, 84, 46), (134, 104, 52), (84, 70, 40), (96, 92, 48)][R.integers(4)]) * R.uniform(.6, 1.1)
        u, v = np.array([math.cos(t), math.sin(t)]) * l, np.array([-math.sin(t), math.cos(t)]) * l * .42; p = [(x - u[0], y - u[1]), (x + v[0], y + v[1]), (x + u[0], y + u[1]), (x - v[0], y - v[1])]; d.polygon(p, fill=tuple(int(q) for q in c) + (255,))
    return im
def crack_img(w=512, seed=2):
    im = Image.new('RGBA', (w, w)); d = ImageDraw.Draw(im); R = np.random.default_rng(seed)
    def go(x, y, a, l, k):
        for _ in range(int(l)):
            a += R.normal(0, .35); nx, ny = x + math.cos(a) * 9, y + math.sin(a) * 9; d.line([(x, y), (nx, ny)], fill=(14, 13, 12, 235), width=max(1, int(k))); x, y = nx, ny; k *= .985
            if R.random() < .07 and l > 8: go(x, y, a + R.choice([-1, 1]) * R.uniform(.6, 1.3), l * .5, k * .7)
    for i in range(4): a = R.uniform(0, 6.28); go(w / 2, w / 2, a, w / 24, 4)
    m = np.hypot(*np.mgrid[-1:1:w * 1j, -1:1:w * 1j]); q = np.asarray(im).copy(); q[..., 3] = (q[..., 3] * np.clip((1 - m) * 5, 0, 1)).astype('u1'); return Image.fromarray(q)

# ---------- 건물 부품 ----------
def window(M, x, z, yaw, y, w, h, panes=(2, 3), broken=.4, frame='#4a4d48', lod=0, mat='metal', deep=.0, glass=True):
    """벽 구멍에 끼운 창틀. (x,z)=구멍 가운데, yaw 는 바깥(+z)이 향하는 쪽"""
    with M.at(x, y, z, yaw):
        t = .05
        for s in (-1, 1): M.box(s * (w / 2 - t / 2), 0, deep, t, h, .07, mat, frame, col=False, lm=.3, lod=lod)
        for yy in (0, h - t): M.box(0, yy, deep, w, t, .07, mat, frame, col=False, lm=.3, lod=lod)
        for i in range(1, panes[0]): M.box(-w / 2 + w * i / panes[0], 0, deep, .035, h, .05, mat, frame, col=False, lm=.3, lod=min(2, lod + 1))
        for j in range(1, panes[1]): M.box(0, h * j / panes[1], deep, w, .035, .05, mat, frame, col=False, lm=.3, lod=min(2, lod + 1))
        if not glass: return
        pw, ph = w / panes[0], h / panes[1]
        for i in range(panes[0]):
            for j in range(panes[1]):
                a, b = -w / 2 + pw * i, ph * j; r = M.R.random(); k = dict(lm=.4, lod=lod)
                if r > broken: M.quad((a, b, deep), (pw, 0, 0), (0, ph, 0), 'gloss', '#3a4243', **k); M.quad((a + pw, b, deep - .004), (-pw, 0, 0), (0, ph, 0), 'gloss', '#59625f', **k)
                elif r > broken * .45:   # 깨져 남은 조각
                    for q in ([(a, b), (a + pw * .8, b), (a, b + ph * .6)], [(a + pw, b + ph), (a + pw * .45, b + ph), (a + pw, b + ph * .3)]): M.poly([(u, v, deep) for u, v in q], 'gloss', '#454d4c', .4, min(2, lod + 1), True)
def brickwall(M, x0, z0, x1, z1, y, h, t=.32, doors=(), sp=2.9, ww=1.25, wh=1.9, sill=.9, mat='brick', color='#7d4a3a', inner=('plaster_ruin', None), broken=.5, skipw=(), lintel='#a39a8a', base=None, glass=True, bar=False, panes=(2, 3)):
    """창이 늘어선 벽. doors=[(시작,폭,아래,위)] 창 자리와 겹치면 창을 뺌. skipw: 막힌 창 번호(벽돌로 메움). 바깥 = 진행 방향 오른쪽"""
    L = math.hypot(x1 - x0, z1 - z0); dx, dz = (x1 - x0) / L, (z1 - z0) / L; n = max(1, int((L - 1) / sp)); H = list(doors); W = []
    for i in range(n if wh else 0):
        a = L / 2 + (i - (n - 1) / 2) * sp - ww / 2
        if any(a < q[0] + q[1] + .25 and a + ww > q[0] - .25 for q in doors): continue
        W.append((i, a)); i in skipw or H.append((a, ww, sill, sill + wh))
    M.wall(x0, z0, x1, z1, y, h, t, mat, color, holes=H, inner=inner, base=base, reveal=(mat, color)); yaw = math.atan2(-dz, dx); c = lambda a: (x0 + dx * a, z0 + dz * a)
    o = np.array([-dz, dx]) * (t / 2)
    for i, a in W:
        p = c(a + ww / 2); q = (p[0] + o[0], p[1] + o[1])
        with M.at(q[0], y, q[1], yaw):
            M.box(0, sill - .1, .03, ww + .24, .1, .16, 'concrete', lintel, col=False, lm=.4, skip='z'); M.box(0, sill + wh, .01, ww + .3, .2, .06, 'concrete', lintel, col=False, lm=.4, skip='z')
            if i in skipw: M.quad((-ww / 2, sill, .004), (ww, 0, 0), (0, wh, 0), 'plywood' if i % 2 else 'concrete_stain', '#8d7a5c' if i % 2 else '#7b766c', lm=.6)
        if i not in skipw:
            window(M, p[0], p[1], yaw, y + sill, ww, wh, panes, broken, deep=.04, glass=glass); e = np.abs([dx * ww + dz * .1, dz * ww + dx * .1])
            if bar or y > 1 or True: M.col(p[0], y + sill, p[1], e[0], wh, e[1], 'glass')   # 창은 사람이 못 지나감(문으로 다님)
    return W
def facade(M, x0, z0, x1, z1, h, mat='brick', color='#7d4a3a', fl=3.4, sp=2.8, ww=1.3, wh=1.8, lod=0, lm=.5, shop=False, top=True, seed=0, glass='#2f3637'):
    """들어갈 수 없는 건물 앞면. 창은 얕게 판 것처럼 어두운 유리 + 밝은 틀"""
    L = math.hypot(x1 - x0, z1 - z0); R = np.random.default_rng(seed)
    with M.at(x0, 0, z0, math.atan2(-(z1 - z0), x1 - x0)):
        M.quad((0, 0, 0), (L, 0, 0), (0, h, 0), mat, color, lm=lm); n = max(1, int((L - .8) / sp))
        for f in range(int(h / fl)):
            y = f * fl + .95
            if f == 0 and shop: continue
            for i in range(n):
                x = L / 2 + (i - (n - 1) / 2) * sp
                if R.random() < .1: M.quad((x - ww / 2, y, .01), (ww, 0, 0), (0, wh, 0), 'plywood', '#6d5f48', lm=.3); continue
                M.quad((x - ww / 2, y, .012), (ww, 0, 0), (0, wh, 0), 'gloss', glass if R.random() > .25 else '#0c0e0e', lm=.3); M.box(x, y - .1, .05, ww + .2, .1, .14, 'concrete', '#9d958a', col=False, lm=.3, lod=max(lod, 1), skip='zy'); M.box(x, y + wh, .03, ww + .2, .18, .08, 'concrete', '#9d958a', col=False, lm=.3, lod=max(lod, 1), skip='z')
                M.box(x, y, .03, .05, wh, .05, 'metal', '#6c6b62', col=False, lm=.2, lod=max(lod, 1), skip='zyY'); M.box(x, y + wh * .55, .03, ww, .05, .05, 'metal', '#6c6b62', col=False, lm=.2, lod=max(lod, 1), skip='zxX')
        if top: M.box(L / 2, h - .5, .14, L, .3, .3, 'concrete', '#8f887c', col=False, lm=.4, skip='z'); M.box(L / 2, h, -.1, L, .35, .4, mat, color, col=False, lm=.4)
def block(M, x, z, w, d, h, sides='zZxX', col=True, roofc='#3c3b38', **k):
    """facade 로 둘러싼 통짜 건물"""
    X, Z = w / 2, d / 2; E = dict(Z=(x - X, z + Z, x + X, z + Z), z=(x + X, z - Z, x - X, z - Z), x=(x - X, z - Z, x - X, z + Z), X=(x + X, z + Z, x + X, z - Z))
    for i, s in enumerate(sides): facade(M, *E[s], h, seed=int(x * 7 + z * 3 + i) % 997, **k)
    M.quad((x - X, h, z + Z), (w, 0, 0), (0, 0, -d), 'roof', roofc, lm=.25)
    if col: M.col(x, 0, z, w, h, d)
def slab(M, y, rect, holes=(), t=.3, mat='ceiling', color='#8d897c', top=('lino', '#77756a'), lm=1.2, col=True):
    """구멍이 난 바닥판. y = 윗면. rect, holes = (x0,z0,x1,z1)"""
    x0, z0, x1, z1 = rect; zs = sorted({z0, z1, *[min(z1, max(z0, v)) for h in holes for v in (h[1], h[3])]})
    for a, b in zip(zs, zs[1:]):
        if b - a < .01: continue
        m = (a + b) / 2; xs = x0
        for h in sorted([h for h in holes if h[1] < m < h[3]]) + [(x1, 0, x1, 0)]:
            e = min(x1, max(xs, h[0]))
            if e - xs > .01: M.box((xs + e) / 2, y - t, m, e - xs, t, b - a, mat, color, tops=top, lm=lm, col=col)
            xs = max(xs, min(x1, h[2]))
def pw(M, x0, z0, x1, z1, y, h, holes=(), t=.14, up=('plaster_peel', '#b3ae9c'), lo=('plaster_peel', '#71877b'), bh=1.25, **k):
    """두 색으로 칠한 칸막이 벽(아래 띠 색 다름, 양쪽 같음)"""
    M.wall(x0, z0, x1, z1, y, bh, t, *lo, holes=[(a, w, b, min(c, bh)) for a, w, b, c in holes if b < bh], inner=lo, reveal=('wood', '#6b6558'), **k); M.wall(x0, z0, x1, z1, y + bh, h - bh, t, *up, holes=[(a, w, max(0, b - bh), c - bh) for a, w, b, c in holes if c > bh], inner=up, reveal=('wood', '#6b6558'), **k)
def blob(M, x, y, z, r, h, seed=0, mat='moss', color='#8a7a4a', n=10, lod=0, lm=.4):
    M.rock(x, y, z, 2 * r, h, 2 * r, seed, mat, color, n=n, m=4, col=False, lod=lod, lm=lm, flat=.5)
def bed(M, x, y, z, yaw, mess=True, lod=0):
    """병상 2.05 x .95"""
    c = '#8e9189'
    with M.at(x, y, z, yaw):
        for a in (-.98, .98): M.box(a, .28, 0, .04, .62 if a < 0 else .42, .9, 'metal', '#a8a796', col=False, lm=.4); [M.box(a, 0, b, .04, .3, .04, 'metal', c, col=False, lm=.2) for b in (-.4, .4)]
        M.box(0, .36, 0, 1.94, .05, .88, 'metal', c, col=False, lm=.4); M.bevel(.02, .41, 0, 1.9, .13, .86, .04, 'plaster', '#8f8b78', col=False, lm=.7); M.bevel(-.72, .54, 0, .34, .1, .6, .04, 'plaster', '#a5a190', col=False, lm=.5, lod=1)
        if mess: a = M.R.uniform(-.2, .2, (5, 6)); G = [[(.1 + i * .22, .56 + .035 * a[j, i] * 4 * (0 < j < 4) if 0 < j < 4 else .22, -.52 + j * .26) for i in range(5)] for j in range(5)]; M.grid(np.array(G)[::-1], 'plaster', '#7f8b86', lm=.5, lod=1, double=True)
        for s in (-1, 1): M.pipe([(-.3, .8, s * .47), (.5, .8, s * .47)], .012, 'metal', c, n=4, lm=.1, lod=1); [M.box(q, .4, s * .47, .02, .4, .02, 'metal', c, col=False, lm=.1, lod=1) for q in (-.3, .5)]
    M.colrot(x, y, z, 2.05, .62, .95, yaw, 'metal')
def curtain(M, x, y, z, yaw, w=1.8, h=1.9, color='#6f8579', torn=True):
    n = 12; R = M.R; G = [[(-w / 2 + w * i / n, yy if j else .1 + (R.uniform(0, .7) if torn else 0), .05 * math.sin(i * 2.2)) for i in range(n + 1)] for j, yy in enumerate((0, h))]
    with M.at(x, y, z, yaw): M.grid(np.array(G), 'plaster', color, lm=.6, double=True); M.pipe([(-w / 2 - .1, h + .02, 0), (w / 2 + .1, h + .02, 0)], .014, 'metal', '#8c8c84', n=4, lm=.1)
def fumehood(M, x, y, z, yaw, w=1.5):
    with M.at(x, y, z, yaw):
        M.box(0, 0, 0, w, .88, .82, 'metal', '#8b9087', col=False, lm=.6); M.box(0, .88, 0, w + .04, .04, .86, 'metal', '#2f3230', col=False, lm=.6); M.box(0, .92, -.39, w, 1.1, .04, 'metal', '#a9aa9c', col=False, lm=.6); [M.box(s * (w / 2 - .05), .92, 0, .1, 1.1, .8, 'metal', '#9a9d92', col=False, lm=.5) for s in (-1, 1)]; M.box(0, 2.0, 0, w, .42, .84, 'metal', '#9a9d92', col=False, lm=.6)
        M.quad((-w / 2 + .1, 1.3, .36), (w - .2, 0, 0), (0, .72, 0), 'glass', '#9fb3ad', double=True); M.box(0, 1.27, .36, w - .2, .04, .04, 'metal', '#c0bfb0', col=False, lm=.2); M.box(w / 2 - .05, 1.1, .41, .07, .3, .02, 'metal', '#2a2c2b', col=False, lm=.2, lod=1); [M.box(-w / 4 + i * w / 2, .1, .415, w / 2 - .06, .72, .015, 'metal', '#7f857c', col=False, lm=.3) for i in (0, 1)]
        M.cyl(0, 2.42, -.1, .15, .9, 'metal', '#8b8d86', n=10, col=False, lm=.3); M.col(0, 0, 0, w, 2.42, .84, 'metal')
def bench(M, x, y, z, yaw, L=3., island=True):
    d = 1.4 if island else .75
    with M.at(x, y, z, yaw):
        M.box(0, .1, 0, L, .76, d - .1, 'metal', '#87897d', col=False, lm=.6); M.box(0, .86, 0, L + .06, .04, d, 'metal', '#33322e', col=False, lm=.8); n = int(L / .6)
        for s in ((-1, 1) if island else (1,)): [M.box(-L / 2 + (i + .5) * L / n, .16, s * (d / 2 - .045), L / n - .04, .64, .015, 'metal', ['#949688', '#7d8077'][i % 2], col=False, lm=.3, lod=1) for i in range(n)]
        if island: [M.box(a, .9, 0, .05, .85, .05, 'metal', '#9a9b90', col=False, lm=.2) for a in (-L / 2 + .2, 0, L / 2 - .2)]; [M.box(0, h, 0, L - .3, .025, .34, 'metal', '#9a9b90', col=False, lm=.4) for h in (1.25, 1.65)]
        for i in range(int(L * 4)): q = M.R.uniform(-L / 2 + .2, L / 2 - .2); hh = (.9, 1.275, 1.675)[i % 3] if island else .9; r = M.R.uniform(.02, .05); M.cyl(q, hh, M.R.uniform(-.1, .1) if hh > 1 else M.R.uniform(-.5, .5) * (d - .3), r, M.R.uniform(.08, .24), 'gloss', ['#3b2c1e', '#5b6a66', '#2e4038', '#77766a'][i % 4], n=6, col=False, lm=.2, lod=1 + (i % 2))
        M.col(0, 0, 0, L, .9 if not island else 1.68, d if not island else .5, 'metal'); island and M.col(0, 0, 0, L, .9, d, 'metal')
def tube_light(M, x, y, z, yaw=0, hang=False, power=0, lod=0, gen=False):
    """형광등 기구. power>0 이면 켜져 있음"""
    w, d = (1.15, .12) if abs(math.sin(yaw)) < .5 else (.12, 1.15)
    if power: M.lamp(x, y - .08, z, w, d, power, '#e9efd8')
    elif gen: glamp(M, x, y, z, 9, '#e9efd8', w, d, cased=True)
    with M.at(x, y, z, yaw, 0, .35 if hang else 0):
        M.box(0, -.07, 0, 1.25, .07, .2, 'metal', '#b5b3a6', col=False, lm=.3, lod=lod)
        if not power and not gen: [M.cyl(0, -.095, s * .05, .016, 1.15, 'gloss', '#b9b8ac', n=5, axis='x', col=False, lm=.2, lod=1) for s in (-1, 1)]
    if hang: M.wire((x + .5 * math.cos(yaw), y, z), (x + .55 * math.cos(yaw), y - .1, z), 0, k=2)
def glamp(M, x, y, z, power=9, color='#f0ecd8', w=1.2, d=.16, cased=False):
    """발전기를 켰을 때만 켜지는 등. 끝에 glow(M) 로 빛나는 판 부품 'glow' 를 만듦"""
    if not cased: M.box(x, y - .07, z, w + .1, .07, d + .08, 'metal', '#a5a398', col=False, lm=.2)
    M.lamp(x, y - .08, z, w, d, power, color, mesh=False, gen=True); M.__dict__.setdefault('_gl', []).append((x, y - .075, z, w, d, color))
def glow(M):
    with M.part('glow'): [M.quad((x - w / 2, y, z - d / 2), (w, 0, 0), (0, 0, d), 'emit', c) for x, y, z, w, d, c in M._gl]
def smallparts(M, gas, barrel):
    with M.part('gas'): M.lathe(0, 0, 0, [(.0, .02), (.1, .02), (.115, .06), (.115, 1.1), (.09, 1.2), (.04, 1.26), (.035, 1.36), (0, 1.36)], 'metal', gas, n=12); M.cyl(0, 1.34, 0, .045, .05, 'metal', '#a5a08a', col=False); M.cyl(0, .02, 0, .125, .05, 'metal', '#3c3f3c', n=12, col=False)
    with M.part('barrel'): M.lathe(0, 0, 0, [(.0, .0), (.285, 0), (.29, .02), (.285, .28), (.297, .3), (.285, .32), (.285, .57), (.297, .59), (.285, .61), (.285, .86), (.295, .88), (.27, .88), (.265, .855), (0, .855)], 'rust_paint', barrel, n=16)
    with M.part('crate'): M.box(0, 0, 0, .8, .62, .6, 'plywood', '#8a7a58', col=False); [M.box(0, h, s * .305, .82, .07, .02, 'wood', '#6b5d42', col=False) for h in (.04, .5) for s in (-1, 1)]
def brk(M, k, x, y, z, yaw=0): w, h, hp, r, cy, d = dict(barrel=(.58, .88, 30, .5, .44, .58), gas=(.26, 1.38, 25, .4, .65, .26), crate=(.8, .62, 35, .5, .3, .6))[k]; M.breakable(k, k, x, y, z, yaw, [(0, 0, 0, w, h, d)], hp=hp, r=r, cy=cy)
def run(M, make, V, light, hdr, bk, suni, skyi=.9, expo=.3):
    import sys, collections; make(); regroup(M); t = collections.Counter()
    for (k, a, b, l, p), f in M.F.items(): t[(k, l)] += sum(len(q) for q in f) * (p is None)
    print('면', dict(t), '상자', len(M.boxes), '무늬', len(M.tex), M.tex)
    if sys.argv[1] == 'see':
        from preview import shots
        shots(M, [(n, *V[n]) for n in sys.argv[2:] if n in V], sun=light['sun'], suni=suni, sunc=(1, .93, .82), hdr=hdr, skyi=skyi, gpu='gpu' in sys.argv, expo=expo)
    else: M.build(light=light, hdr=hdr, **bk)

def slim(g, l=1, mats=('plastic', 'lamp', 'redlamp', 'cloth', 'rust', 'steel', 'grate', 'dark'), drop=False):
    """작은 부품을 가까이에서만 보이게(lod l). drop 이면 아예 뺌"""
    if drop: g.F = [f for f in g.F if f[0] not in mats]; return g
    for f in g.F:
        if f[0] in mats: f[6:] = [l]
    return g
def regroup(M, r=1):
    """전장 밖 먼 곳은 네 덩어리로 묶어 그리기 수를 줄임"""
    F = {}; V = np.concatenate(M.P)
    for b in M.boxes:      # 발로 넘는 높이(.47)를 살짝 넘는 작은 물건: 큰 감염체가 걸리지 않게 충돌만 낮춤
        if .47 < b[4] < .56 and b[3] * b[5] < 1.2: b[4] = .45
        elif b[4] < .2 and .47 < b[1] + b[4] < .56: b[1] = .45 - b[4]      # 긴 의자 앉는 판
    for (k, a, b, l, p), f in M.F.items():
        if p is None and max(abs(a), abs(b)) > r + 1:
            # 아주 큰 땅·먼 산은 따로(19): 배경 건물과 한 덩어리면 저장 격자가 3cm 로 성겨져 창문이 벽과 겹쳐 깜빡임
            q = np.concatenate(f); T = V[q]; big = (T.max(1) - T.min(1)).max(1) > 25; far = ~big & (abs(T).max((1, 2)) > 100)
            if big.any(): F.setdefault((k, 19, 19, l, p), []).append(q[big])
            if M.id == 'rail': far[:] = False      # 산뿐이고 창문이 없음
            cs = np.round(T.mean(1)[:, [0, 2]] / 100).astype(int) + 900
            for ca, cb in {tuple(c) for c in cs[far].tolist()}: F.setdefault((k, ca, cb, l, p), []).append(q[far & (cs == (ca, cb)).all(1)])
            big |= far; f = [q[~big]] if (~big).any() else []; a, b = (9 if a > 0 else -9), (9 if b > 0 else -9)
            if not f: continue
        F.setdefault((k, a, b, l, p), []).extend(f)
    M.F = F

def seal(M, x0, z0, x1, z1, h=14):
    """놀 수 있는 네모 밖을 속이 찬 충돌로 막음(울타리 뒤 좁은 틈에 끼지 않게)"""
    for a, b, c, d in ((-60, z0, 60, z0 - 8), (-60, z1, 60, z1 + 8), (x0, -60, x0 - 8, 60), (x1, -60, x1 + 8, 60)): M.col((a + c) / 2, 0, (b + d) / 2, abs(a - c), h, abs(b - d), 'concrete')
def seats(M, x, y, z, yaw, n=4, color='#5b6f78', lod=0):
    """병원 대기 의자 한 줄(철 다리에 굽은 좌판)"""
    w = .56
    with M.at(x, y, z, yaw):
        M.box(0, .36, 0, n * w, .05, .06, 'metal', '#6b6d68', col=False, lm=.2, lod=lod)
        for s in (-1, 1): q = s * (n * w / 2 - .25); M.box(q, .03, 0, .05, .34, .05, 'metal', '#6b6d68', col=False, lm=.2); M.box(q, 0, 0, .06, .035, .56, 'metal', '#6b6d68', col=False, lm=.2)
        for i in range(n): c = -n * w / 2 + (i + .5) * w; h = w / 2 - .03; p = np.array([(.27, .42), (.2, .45), (-.12, .42), (-.2, .46), (-.27, .86)]); M.grid(np.array([[(c + a, v, u) for a in (-h, h)] for u, v in p]), 'metal', color, lm=.5, double=True)
    M.colrot(x, y, z, n * w, .84, .56, yaw, 'metal')

def wallgrime(M, lod=1):
    """벽에 쓰는 때 그림: 흘러내린 물 자국, 아래쪽 흙때, 타일이 떨어져 나간 자리, 이끼"""
    R = np.random.default_rng(5); W, H = 320, 320; y, x = np.mgrid[0:H, 0:W] / H
    def img(n, a, c): M.image(n, Image.fromarray(np.dstack([np.broadcast_to(np.array(c, float) * (1 - .25 * noise(W, H, seed=len(n))[..., None]), (H, W, 3)) if noise(W, H, seed=len(n)).ndim == 2 else np.full((H, W, 3), c), np.clip(a, 0, 1) * 255]).clip(0, 255).astype('u1'), 'RGBA'))
    a = np.zeros((H, W))
    for i in range(46): c = R.uniform(.04, .96); w = R.uniform(.004, .03); L = R.uniform(.25, 1); a += R.uniform(.12, .5) * np.exp(-((x - c - .006 * np.sin(y * 9 + i)) / w) ** 2) * np.clip(1 - y / L, 0, 1) ** .8 * np.clip(y * 30, 0, 1)
    edge = np.clip(np.minimum(x, 1 - x) * 9, 0, 1); img('streak', a * edge * .8, (46, 40, 31))
    for q, c in ((11, (146, 124, 97)), (29, (118, 112, 100))):   # 칠이 벗겨져 드러난 미장: 또렷한 가장자리와 얇은 그늘
        n = noise(W, H, (4, 11, 34), q) if noise(W, H, (4, 11, 34), q).max() <= 1.01 else noise(W, H, (4, 11, 34), q) / 255; e = np.clip(np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y)) * 5, 0, 1); v = n - .5 + (e - .72) * .55; m = np.clip(v * 40, 0, 1); rim = np.clip(1 - abs(v) * 30, 0, 1); f = (.82 + .36 * noise(W, H, (30, 90), q + 1))[..., None] * (1 - .55 * rim[..., None]); M.image('peel%d' % (q % 2 + (q > 20)), Image.fromarray(np.dstack([np.clip(np.array(c) * f, 0, 255), np.maximum(m, rim * .7) * 245]).astype('u1')))
    n = noise(W, H, seed=3); img('basedirt', np.clip((y - .25 + (n - .5) * .7) * 1.15, 0, .85) * edge, (54, 48, 36))
    g = (x * 14).astype(int) + 99 * (y * 7).astype(int); k = R.random(3000); cx = ((x * 14).astype(int) + .5) / 14; cy = ((y * 7).astype(int) + .5) / 7; d = np.hypot((cx - .5) * 1.1, cy - .5) + (k[g] - .5) * .3; miss = d < .33; jt = (np.minimum((x * 14) % 1, 1 - (x * 14) % 1) < .07) | (np.minimum((y * 7) % 1, 1 - (y * 7) % 1) < .05); base = np.where(jt, 138, 158) + 30 * (n - .5); im = np.dstack([base, base * .96, base * .88, miss * 255.]).clip(0, 255).astype('u1'); M.image('notile', Image.fromarray(im, 'RGBA'))
    img('mossy', np.clip((y * 1.25 - .35 + (noise(W, H, seed=8) - .5) * 1.5), 0, .8) * edge, (58, 66, 34))
def solid(M, p, d, o, w, y0, y1, off):
    """그림을 붙일 자리 뒤가 모두 벽인지(문·창 구멍에 걸치지 않는지)"""
    if getattr(M, '_bxn', 0) != len(M.boxes): M._bx = np.array([b[:6] for b in M.boxes], float); M._bxn = len(M.boxes)
    B = M._bx; q = p - o * off * .4
    for a in np.linspace(-.46, .46, 7):
        x, z = q + d * a * w
        for y in np.linspace(y0 + .06, y1 - .06, 5):
            if not np.any((abs(B[:, 0] - x) <= B[:, 3] / 2) & (abs(B[:, 2] - z) <= B[:, 5] / 2) & (B[:, 1] <= y + .02) & (B[:, 1] + B[:, 4] >= y - .02)): return False
    return True
def dirtywall(M, x0, z0, x1, z1, y0, y1, n=6, kinds=('streak', 'streak', 'notile', 'streak', 'mossy'), lod=0, off=.155, base=True):
    """벽 바깥면(진행 방향의 오른쪽)에 때를 입힘"""
    L = math.hypot(x1 - x0, z1 - z0); d = np.array([(x1 - x0) / L, (z1 - z0) / L]); o = np.array([-d[1], d[0]]); yaw = math.atan2(o[0], o[1]); R = M.R
    def at(a): return np.array([x0, z0]) + d * a + o * off
    done = 0
    for i in range(n * 5):
        if done >= n: break
        k = kinds[done % len(kinds)]; w, h = (R.uniform(1.6, 3.2), R.uniform(1.4, 2.6)) if k not in ('notile', 'peel1', 'peel2') else (R.uniform(.9, 1.9), R.uniform(.7, 1.3)) if k == 'notile' else (R.uniform(1.2, 2.9), R.uniform(1., 2.3)); h = min(h, y1 - y0); w = min(w, L * .8); p = at(R.uniform(w / 2, L - w / 2)); y = y1 - h / 2 if k == 'streak' else y0 + h / 2 if k == 'mossy' else R.uniform(y0 + h / 2, y1 - h / 2 + .001)
        if not solid(M, p, d, o, w, y - h / 2, y + h / 2, off): continue
        done += 1; M.decal(k, p[0], y, p[1], w, h, yaw, 'z', lod=lod if i % 2 else min(1, lod + 1), lift=.008 + .002 * (i % 3))
    if base:
        m = max(1, round(L / 2))
        for i in range(m):
            p = at((i + .5) * L / m)
            if solid(M, p, d, o, L / m, y0, y0 + .8, off): M.decal('basedirt', p[0], y0 + .5, p[1], L / m + .06, 1.0, yaw, 'z', lod=lod, lift=.006)

def meshimg(M):
    """철망 그림"""
    im = Image.new('RGBA', (400, 400), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    for i in range(-400, 800, 40): d.line([(i, 0), (i + 400, 400)], fill=(146, 148, 138, 255), width=5); d.line([(i, 400), (i + 400, 0)], fill=(132, 134, 124, 255), width=5)
    d.line([(0, 4), (400, 4)], fill=(150, 150, 140, 255), width=9); M.image('mesh', im)
def fence(M, x0, z0, x1, z1, h=2.4, y=0.):
    """철망 울타리. y: 선 바닥 높이"""
    L = math.hypot(x1 - x0, z1 - z0); n = max(1, int(L / 2.6)); k = max(1, int(L / 2.4)); a, b = np.array([x0, y, z0]), np.array([x1, y, z1])
    for i in range(n + 1): p = a + (b - a) * i / n; M.cyl(p[0], y, p[2], .035, h, 'metal', '#8a8b83', n=5, col=False, lm=.1)
    for i in range(k): p, q = a + (b - a) * i / k, a + (b - a) * (i + 1) / k; M._emit('cut', np.array([p + (0, .04, 0), q + (0, .04, 0), q + (0, h, 0), p + (0, h, 0)]), np.repeat([[0, .6, .8]], 4, 0), M._atlas_uv('cut', 'mesh', np.array([[0, 0], [1, 0], [1, 1], [0, 1]])), [[0, 0], [1, 0], [1, 1], [0, 1]], np.ones(3), 0, [[0, 1, 2], [0, 2, 3]], (.6, .6), .3, 0); M.C[-1][:, 3] = 0
    M.colrot((x0 + x1) / 2, y, (z0 + z1) / 2, L, h + 6, .15, -math.atan2(z1 - z0, x1 - x0), 'metal')
def jersey(M, x, y, z, yaw, L=2., tint=(.68, .66, .6)):
    """콘크리트 방호벽"""
    k = (L, tint); D = M.__dict__.setdefault('_jy', {}); g = D.get(k) or D.setdefault(k, Geo().prism('concrete', [(-.3, 0), (.3, 0), (.3, .08), (.12, .35), (.09, .86), (-.09, .86), (-.12, .35), (-.3, .08)], 'x', -L / 2, L / 2, tint=tint)); M.put(g, x, y, z, yaw, lm=.7); M.colrot(x, y, z, L, .86, .46, yaw)
def _as_inst(fn):
    import functools
    @functools.wraps(fn)
    def w(M, x, y, z, yaw=0, *a, **k):
        with M.inst((id(fn), repr(a), repr(sorted(k.items()))), x, y, z, yaw): return fn(M, x, y, z, yaw, *a, **k)
    return w
for _n in ('seats', 'fumehood'): globals()[_n] = _as_inst(globals()[_n])
