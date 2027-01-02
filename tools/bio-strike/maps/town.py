"""여러 맵이 함께 쓰는 부품: 간판 글자 그림, 창문, 건물 겉면, 자동차, 전봇대, 나무, 장치, 문. 모두 코드로 만듦(가게 이름은 지어낸 것)"""
import glob, hashlib, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops
from kit import *
import bpy as _b
NOTO = next(p for d in __import__('pathlib').Path(_b.__file__).parents for p in map(str, d.glob('**/Noto Sans CJK Regular.woff2')) ) if True else ''
JUA = REPO + '/games/bio-kart-x/font/jua.woff2'; PI = math.pi
R = np.random.default_rng(11)
_f = {}
def font(sz, j=False):
    if (sz, j) not in _f: _f[sz, j] = ImageFont.truetype(JUA if j else NOTO, sz)
    return _f[sz, j]
def noise(w, h, sc, seed=0):
    r = np.random.default_rng(seed); a = r.random((max(2, int(h / sc)) + 1, max(2, int(w / sc)) + 1)); return np.asarray(Image.fromarray((a * 255).astype('u1')).resize((w, h), Image.BICUBIC)) / 255.
def grime(im, k=.25, seed=0, streak=True):
    """먼지·흘러내린 때를 얹음"""
    a = np.asarray(im.convert('RGBA')).astype(float); h, w = a.shape[:2]; n = noise(w, h, max(3, w / 9), seed) * .5 + noise(w, h, 4, seed + 1) * .5
    if streak: s = noise(w, 2, 5, seed + 2)[:1]; n = n * .5 + s * np.linspace(1, .35, h)[:, None] * .6
    m = np.clip((n - .42) * 2.2, 0, 1)[..., None] * k; a[..., :3] = a[..., :3] * (1 - m) + np.array([70, 64, 54]) * m; return Image.fromarray(a.astype('u1'))
def text(d, s, box, fill, j=False, bold=0, al='c', vert=False, maxsz=400):
    """box=(x0,y0,x1,y1) 에 가장 크게 맞춤. vert: 세로쓰기"""
    x0, y0, x1, y1 = box; L = list(s) if vert else s.split('\n'); lk = 1.06 if vert else 1.14; f = font(100, j); w1 = max(q[2] - q[0] for q in (d.textbbox((0, 0), q, font=f, stroke_width=int(bold * 100)) for q in L)) / 100
    sz = max(5, min(maxsz, (x1 - x0) / w1, (y1 - y0) / (lk * len(L) - .1))); sz = int(sz) if sz < 24 else int(sz / 6) * 6; f = font(sz, j); b = [d.textbbox((0, 0), q, font=f, stroke_width=int(bold * sz)) for q in L]; lh = sz * lk; W, H = max(q[2] - q[0] for q in b), lh * len(L) - sz * .1
    y = (y0 + y1) / 2 - H / 2
    for q, bb in zip(L, b):
        w = bb[2] - bb[0]; x = (x0 + x1) / 2 - w / 2 if al == 'c' or vert else x0 if al == 'l' else x1 - w; d.text((x - bb[0], y - f.getmetrics()[0] * .17 - (0 if not j else -sz * .06)), q, font=f, fill=fill, stroke_width=int(bold * sz), stroke_fill=fill); y += lh
def sign(w, h, bg, rows, border=None, grad=None, seed=0, dirt=.28, pic=None):
    """간판 그림. rows=[(글, (x0,y0,x1,y1) 0~1, 색, {옵션})]"""
    key = None if pic else f"{OUT}/signs/{hashlib.md5(repr((w, h, bg, rows, border, grad, seed, dirt)).encode()).hexdigest()}.png"
    if key and os.path.exists(key): return Image.open(key)
    S = 3; im = Image.new('RGB', (w * S, h * S), bg); d = ImageDraw.Draw(im)
    if grad: im = Image.composite(im, Image.new('RGB', im.size, grad), Image.linear_gradient('L').resize(im.size)); d = ImageDraw.Draw(im)
    if pic: pic(d, w * S, h * S)
    if border: d.rectangle((0, 0, w * S - 1, h * S - 1), outline=border, width=max(3, int(min(w, h) * S * .05)))
    for t, b, c, o in [(r + ({},))[:4] for r in rows]: text(d, t, (b[0] * w * S, b[1] * h * S, b[2] * w * S, b[3] * h * S), c, **o)
    im = im.resize((w, h), Image.LANCZOS); e = np.asarray(im).astype(float); yy, xx = np.mgrid[0:h, 0:w]; g = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / max(3, min(w, h) * .12); e *= (.8 + .2 * np.clip(g, 0, 1))[..., None]; im = grime(Image.fromarray(e.astype('u1')), dirt, seed); os.makedirs(OUT + '/signs', exist_ok=True); (im.save(key) if key else 0); return im

# ---------- 창문 ----------
def window_img(k, w=96, h=112):
    r = np.random.default_rng(100 + k); im = Image.new('RGB', (w, h), (26, 30, 33)); d = ImageDraw.Draw(im); t = k % 8
    for y in range(h): c = 20 + int(22 * (1 - y / h)); d.line((0, y, w, y), fill=(c, c + 4, c + 7))
    if t in (1, 5):   # 블라인드
        b = int(h * r.uniform(.35, .95))
        for y in range(0, b, 4): c = int(r.uniform(108, 128)); d.line((0, y, w, y), fill=(c, c - 4, c - 14)); d.line((0, y + 1, w, y + 1), fill=(c - 24, c - 28, c - 38)); d.line((0, y + 2, w, y + 2), fill=(c - 40,) * 3)
    if t in (2, 6):   # 커튼
        for x in range(0, w):
            if t == 2 or x < w * .35 or x > w * .7: c = int(92 + 26 * math.sin(x * .55) + 10 * math.sin(x * 1.7)); d.line((x, 0, x, h), fill=(c, c - 8, c - 20) if t == 2 else (c - 20, c - 6, c))
    if t == 3: d.rectangle((6, h * .45, w * .46, h - 8), fill=(120, 116, 104)); d.rectangle((w * .55, h * .5, w - 8, h - 8), fill=(88, 90, 88))      # 쌓인 상자
    if t == 4:        # 종이·테이프로 막은 창
        for _ in range(7): x, y = r.uniform(0, w * .7), r.uniform(0, h * .8); c = int(r.uniform(128, 165)); d.rectangle((x, y, x + r.uniform(18, 40), y + r.uniform(18, 34)), fill=(c, c - 4, c - 18))
    a = np.asarray(im).astype(float); yy, xx = np.mgrid[0:h, 0:w]; rf = np.clip(1 - np.abs((xx / w + yy / h * .6) - r.uniform(.5, 1.1)) * 2.2, 0, 1) * 30 + 20 * (1 - yy / h); a += rf[..., None] * (.9, 1, 1.06); im = Image.fromarray(np.clip(a, 0, 255).astype('u1')); d = ImageDraw.Draw(im)
    f = (118, 120, 120) if k % 3 else (66, 62, 58)
    for b in ((0, 0, w, 4), (0, h - 5, w, h), (0, 0, 4, h), (w - 5, 0, w, h), (w // 2 - 3, 0, w // 2 + 2, h)): d.rectangle(b, fill=f)
    if k % 2: d.rectangle((0, int(h * .26), w, int(h * .26) + 3), fill=f)
    return grime(im, .3, k)
def windows(M, n=8):
    for k in range(n): M.image(f'win{k}', window_img(k))
def minus(W, H, holes):
    """W×H 에서 구멍을 뺀 네모들"""
    ys = sorted({0, H, *[a for q in holes for a in (q[1], q[1] + q[3])]}); out = []; open_ = {}
    for a, b in zip(ys[:-1], ys[1:]):
        m = (a + b) / 2; hs = sorted((q[0], q[0] + q[2]) for q in holes if q[1] < m < q[1] + q[3]); x = 0; iv = []
        for p, q in hs:
            if p > x + 1e-4: iv.append((x, p))
            x = max(x, q)
        if x < W - 1e-4: iv.append((x, W))
        new = {}
        for i in iv: new[i] = open_.pop(i, a)
        for (p, q), y in open_.items(): out.append((p, y, q - p, a - y))
        open_ = new
    return out + [(p, y, q - p, H - y) for (p, q), y in open_.items()]
def side(x0, z0, x1, z1, s):
    """건물 한 면의 (가운데 아닌) 왼쪽 끝 자리, 돌림, 길이. s: 'Z' 'X' 'z' 'x' (대문자 = +쪽)"""
    return {'Z': (x0, z1, 0, x1 - x0), 'X': (x1, z1, PI / 2, z1 - z0), 'z': (x1, z0, PI, x1 - x0), 'x': (x0, z0, -PI / 2, z1 - z0)}[s]
def facade(M, L, H, mat, color, wins, trim='#9a968c', depth=.14, lm=1, sill=True):
    """지금 자리에서 +x 로 L, 위로 H 인 겉면. wins=[(x,y,w,h,그림)]"""
    for x, y, w, h in minus(L, H, [q[:4] for q in wins]): M.quad((x, y, 0), (w, 0, 0), (0, h, 0), mat, color, lm=lm)
    for x, y, w, h, im in wins:
        for o, u, v in () if not depth else (((x, y, 0), (0, 0, -depth), (0, h, 0)), ((x + w, y, -depth), (0, 0, depth), (0, h, 0)), ((x, y + h, -depth), (w, 0, 0), (0, 0, depth)), ((x, y, 0), (w, 0, 0), (0, 0, -depth))): M.quad(o, u, v, mat, color, lm=.35)
        if im: M.quad((x, y, -depth if depth else .004), (w, 0, 0), (0, h, 0), im if ':' in im else 'gloss:' + im, lm=.35)
        if sill and im: M.box(x + w / 2, y - .06, .04, w + .16, .06, .1, 'concrete', trim, col=False, lm=.2, lod=1)
def building(M, x0, z0, x1, z1, floors, mat='brick', color=None, sides='zZxX', y0=0, g=3.6, fh=3.2, win=(1.7, 1.5, .95), gap=2.6, roof='roof', parapet=.9, skipg='', seed=0, ac=.25, base='granite', solid=True, band=None):
    """속이 찬 건물. skipg: 1층 겉면을 비울 면(가게 앞을 따로 만들 때). 돌려주는 값: 꼭대기 높이"""
    r = np.random.default_rng(seed); H = g + fh * (floors - 1)
    for s in sides:
        x, z, a, L = side(x0, z0, x1, z1, s)
        with M.at(x, y0, z, a):
            n = max(1, int((L - .8) / gap)); m = (L - n * gap) / 2; W = []
            for f in range(1, floors):
                for i in range(n): W.append((m + i * gap + (gap - win[0]) / 2, (f - 1) * fh + win[2], win[0], win[1], f'win{r.integers(8)}'))
            with M.at(0, g, 0): facade(M, L, H - g + parapet, mat, color, W, depth=.14 if solid or ac else 0)
            if s not in skipg: M.quad((0, .5, 0), (L, 0, 0), (0, g - .5, 0), mat, color); M.quad((0, 0, .02), (L, 0, 0), (0, .5, 0), base); M.quad((0, .5, .02), (L, 0, 0), (0, 0, -.02), base, lm=.2)
            if s not in skipg and L > 3 and 'base_dirt' in M.regions: [M.quad((i * L / max(1, round(L / 4)), .5, .016), (L / max(1, round(L / 4)), 0, 0), (0, 1.5, 0), 'decal:base_dirt', lm=.3) for i in range(max(1, round(L / 4)))]
            if 'streak0' in M.regions:
                for (wx, wy, ww, wh, _) in W:
                    if r.random() < .5: M.decal(f'streak{r.integers(3)}', wx + ww / 2, g + wy - .72, 0, ww + .3, 1.3, face='z', lift=.013)
            if band: M.box(L / 2, g - .12, .05, L, .24, .1, band[0], band[1], col=False, lm=.4)
            for (wx, wy, ww, wh, _) in W:
                if r.random() < ac:
                    q = (wx + ww / 2 + r.uniform(-.2, .2), g + wy - 1.02, int(r.integers(99)))
                    if hasattr(M, 'acq'): M.acq.append((x, y0, z, a, *q, M._wp(q[0], q[1] + .4, 0)))
                    else: aircon(M, q[0], q[1], .28, seed=q[2])
            if L > 6:
                for q in ((.25,) if r.random() < .5 else (L - .25,)): M.pipe([(q, .1, .07), (q, H + .2, .07)], .05, 'metal', '#8d8b84', n=6, lm=.3)
    roof_(M, x0, z0, x1, z1, y0 + H, roof, parapet, mat, color, sides)
    if solid: M.col((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, H + parapet, z1 - z0); M.solid.append((x0, x1, y0, y0 + H, z0, z1))
    return y0 + H
def place_ac(M):
    """실외기를 간판이 없는 자리에만 단다(맵 처음에 M.acq, M.sgn = [], [] 로 두면 미뤄 둠)"""
    for x, y, z, a, lx, ly, sd, w in M.acq:
        if all(abs(w[1] - q[1]) > h / 2 + .45 or math.hypot(w[0] - q[0], w[2] - q[2]) > b / 2 + .55 for q, b, h in M.sgn):
            with M.at(x, y, z, a): aircon(M, lx, ly, .28, seed=sd)
def roof_(M, x0, z0, x1, z1, y, mat, p, wm, wc, sides='zZxX', t=.2):
    M.quad((x0, y, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), mat, lm=.5)
    for s in sides:
        x, z, a, L = side(x0, z0, x1, z1, s)
        with M.at(x, y, z, a): M.quad((L - t, 0, -t), (2 * t - L, 0, 0), (0, p, 0), wm, wc, lm=.4); M.quad((0, p, .03), (L, 0, 0), (0, 0, -t - .03), 'concrete', lm=.4); M.quad((0, p - .1, .03), (L, 0, 0), (0, .1, 0), 'concrete', lm=.3, lod=1)

# ---------- 벽에 붙는 것 ----------
def small_images(M):
    im = Image.new('RGB', (128, 96), (196, 194, 184)); d = ImageDraw.Draw(im); d.rectangle((2, 2, 125, 93), outline=(140, 138, 130), width=2); d.ellipse((10, 12, 82, 84), fill=(58, 58, 56)); d.ellipse((38, 40, 54, 56), fill=(150, 148, 142))
    for q in range(8, 40, 5): d.ellipse((46 - q, 48 - q, 46 + q, 48 + q), outline=(128, 127, 122), width=1)
    for a in range(0, 360, 30): d.line((46, 48, 46 + 36 * math.cos(math.radians(a)), 48 + 36 * math.sin(math.radians(a))), fill=(128, 127, 122))
    for y in range(14, 84, 5): d.line((92, y, 120, y), fill=(128, 126, 118))
    M.image('ac_front', grime(im, .42, 3)); im = Image.new('RGB', (64, 64), (188, 186, 176)); d = ImageDraw.Draw(im); [d.line((4, y, 60, y), fill=(130, 128, 120)) for y in range(8, 58, 5)]; M.image('ac_side', grime(im, .4, 5))
    im = Image.new('RGB', (96, 96), (22, 22, 23)); d = ImageDraw.Draw(im); d.ellipse((1, 1, 94, 94), fill=(28, 28, 29)); d.ellipse((18, 18, 77, 77), fill=(150, 152, 154)); d.ellipse((23, 23, 72, 72), fill=(44, 45, 47))
    for a in range(0, 360, 36): d.line((47.5, 47.5, 47.5 + 26 * math.cos(math.radians(a)), 47.5 + 26 * math.sin(math.radians(a))), fill=(160, 162, 165), width=6)
    d.ellipse((39, 39, 56, 56), fill=(130, 132, 134)); M.image('wheel', grime(im, .35, 8, False))
    # 차 옆면(문 줄·손잡이), 앞, 뒤
    im = Image.new('RGB', (320, 96), (235, 235, 235)); d = ImageDraw.Draw(im); K = (96, 96, 96)
    for x in (88, 158, 226): d.line((x, 22, x, 82), fill=K, width=2)
    d.line((88, 82, 226, 82), fill=K, width=2); d.line((0, 40, 320, 36), fill=(205, 205, 205), width=3); d.rectangle((96, 44, 112, 48), fill=(150, 150, 150)); d.rectangle((166, 44, 182, 48), fill=(150, 150, 150)); d.rectangle((0, 84, 320, 96), fill=(64, 64, 64)); d.rectangle((262, 50, 272, 60), outline=(170,) * 3)
    M.image('car_side', grime(im, .32, 12))
    for nm, lamp, c in (('car_front', (232, 236, 238), (30, 31, 33)), ('car_rear', (120, 26, 22), (205, 205, 205))):
        im = Image.new('RGB', (192, 96), (232, 232, 232)); d = ImageDraw.Draw(im)
        if nm == 'car_front': d.rounded_rectangle((52, 22, 140, 50), 6, fill=c); [d.line((54, y, 138, y), fill=(88, 90, 92)) for y in range(26, 50, 5)]; d.rectangle((30, 66, 162, 82), fill=(36, 36, 38))
        else: d.line((0, 52, 192, 52), fill=(150, 150, 150), width=2); d.rectangle((0, 74, 192, 96), fill=(44, 44, 46))
        for x in (4, 146): d.rounded_rectangle((x, 20, x + 42, 40), 7, fill=(40, 40, 42)); d.rounded_rectangle((x + 3, 23, x + 39, 37), 5, fill=lamp)
        d.rectangle((72, 54, 120, 66), fill=(238, 238, 232), outline=(40, 40, 40)); text(d, '48허 2715' if nm == 'car_front' else '37로 9024', (74, 54, 118, 66), (25, 25, 30), bold=.02); M.image(nm, grime(im, .3, 21))
    M.image('car_glass', car_glass())
    im = Image.new('RGB', (64, 32), (30, 30, 30)); d = ImageDraw.Draw(im); [d.polygon([(x, 32), (x + 16, 32), (x + 32, 0), (x + 16, 0)], fill=(198, 156, 30)) for x in range(-32, 80, 32)]; M.image('hazard', grime(im, .4, 41))
    M.image('paint', Image.new('RGB', (16, 16), (232, 232, 232))); im = Image.new('RGB', (96, 48), (26, 27, 29)); d = ImageDraw.Draw(im); d.rounded_rectangle((5, 5, 90, 42), 9, fill=(196, 202, 204)); [d.ellipse((x, 11, x + 26, 37), fill=(232, 236, 236), outline=(110, 114, 116), width=2) for x in (14, 50)]; M.image('lamp_f', grime(im, .25, 2)); im = Image.new('RGB', (96, 48), (26, 27, 29)); d = ImageDraw.Draw(im); d.rounded_rectangle((4, 4, 91, 43), 8, fill=(128, 24, 20)); d.rectangle((60, 8, 86, 39), fill=(188, 120, 52)); [d.line((8, y, 88, y), fill=(92, 18, 16)) for y in range(10, 42, 6)]; M.image('lamp_r', grime(im, .25, 3))
    for nm in ('car_f2', 'car_r2'):
        im = Image.new('RGB', (224, 112), (232, 232, 232)); d = ImageDraw.Draw(im)
        if nm == 'car_f2': d.rounded_rectangle((52, 14, 172, 46), 6, fill=(24, 25, 27)); [d.line((56, y, 168, y), fill=(104, 107, 110), width=2) for y in range(20, 46, 7)]; d.rounded_rectangle((24, 74, 200, 100), 8, fill=(28, 28, 30)); [d.ellipse((x, 78, x + 18, 96), fill=(190, 194, 194)) for x in (30, 176)]; py = 50
        else: d.line((0, 40, 224, 40), fill=(120, 120, 120), width=2); d.rectangle((0, 84, 224, 112), fill=(40, 40, 42)); d.rectangle((176, 96, 200, 104), fill=(110, 110, 108)); py = 50
        for x in (0, 178):                                  # 앞(뒤) 얼굴 양 끝의 등
            d.rounded_rectangle((x, 12, x + 46, 42), 7, fill=(30, 31, 33)); d.rounded_rectangle((x + 3, 15, x + 43, 39), 6, fill=(188, 196, 199) if nm == 'car_f2' else (132, 26, 22))
            if nm == 'car_f2': [d.ellipse((x + k, 17, x + k + 19, 37), fill=(236, 240, 240), outline=(104, 110, 113), width=2) for k in (4, 23)]
            else: d.rectangle((x + 5, 29, x + 41, 36), fill=(196, 132, 62)); d.line((x + 4, 27, x + 42, 27), fill=(84, 16, 14), width=2)
        d.rectangle((74, py, 150, py + 20), fill=(236, 236, 228), outline=(40, 40, 40)); text(d, '00해 0000', (77, py + 1, 147, py + 19), (25, 25, 30), bold=.03); M.image(nm, grime(im, .3, 21))
    im = Image.new('RGB', (128, 96), (20, 23, 25)); d = ImageDraw.Draw(im); q = np.random.default_rng(4)
    for k in range(13):
        a = k * .483; x, y = 48, 40
        for i in range(12): x2, y2 = x + math.cos(a) * 9, y + math.sin(a) * 9; d.line((x, y, x2, y2), fill=(150, 156, 156)); x, y = x2, y2; a += q.uniform(-.25, .25)
    [d.ellipse((48 - k, 40 - k, 48 + k, 40 + k), outline=(110, 116, 116)) for k in (4, 9, 16)]; M.image('car_crack', im); leaf(M)
def leaf(M):
    im = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(im); r = np.random.default_rng(5); d.line((128, 250, 126, 120, 110, 30), fill=(74, 62, 48, 255), width=5)
    for i in range(26): a, l = r.uniform(0, 2 * PI), r.uniform(30, 105); d.line((126, 130, 126 + math.cos(a) * l, 120 + math.sin(a) * l), fill=(76, 64, 50, 255), width=2)
    for i in range(460):
        a, l = r.uniform(0, 2 * PI), 112 * r.uniform(.1, 1) ** .6; x, y = 128 + math.cos(a) * l, 122 + math.sin(a) * l * .95; c = r.uniform(.6, 1.1); g = (int(92 * c), int(104 * c), int(54 * c), 255); b = r.uniform(0, 2 * PI); s = r.uniform(6, 11); d.polygon([(x + math.cos(b + q) * s * k, y + math.sin(b + q) * s * k) for q, k in ((0, 1.3), (1.1, .7), (2.4, .8), (3.9, .8), (5.2, .7))], fill=g)
    M.image('leaves', im)
def aircon(M, x, y, z, seed=0, w=.86, h=.62, d=.34, hose=True, lod=1):
    """벽걸이 실외기: 몸통(앞 그림)+받침+배관. z=벽에서 가운데까지"""
    with M.at(x, y, z):
        M.box(0, 0, 0, w, h, d, 'img:ac_side', col=False, skip='Z', lm=.5, solid=False, lod=lod); M.quad((-w / 2, 0, d / 2), (w, 0, 0), (0, h, 0), 'img:ac_front', lm=.5, lod=lod)
        for q in (-.3, .3): M.box(q, -.05, -.03, .04, .04, z + .22, 'rust_paint', '#6f6a60', col=False, lm=.1, lod=1)
        if hose: M.pipe([(w / 2, .3, 0), (w / 2 + .12, .28, -.05), (w / 2 + .14, -.3 - (seed % 5) * .2, -z + .06)], .025, 'plaster', '#c9c2b0', n=5, lm=.1, lod=1)
def box_sign(M, name, x, y, z, w, h, yaw=0, d=.2, both=False, side_='#3a3b3d', lm=.6):
    """벽 간판(앞면 z). both=True 이면 양면"""
    if hasattr(M, 'sgn'): M.sgn.append((M._wp(x, y + h / 2, z), w, h))
    with M.at(x, y, z, yaw):
        M.box(0, 0, 0, w, h, d, 'metal', side_, col=False, skip='zZ' if both else 'Z', lm=.3, solid=False); M.quad((-w / 2, 0, d / 2), (w, 0, 0), (0, h, 0), 'img:' + name, lm=lm)
        if both: M.quad((w / 2, 0, -d / 2), (-w, 0, 0), (0, h, 0), 'img:' + name, lm=lm)
def blade_sign(M, name, x, y, z, w, h, d=.18):
    """돌출 간판: 지금 면에서 앞(+z)으로 튀어나옴. x=벽 따라, z=벽에서 시작"""
    for q in (.25, h - .25): M.box(x, y + q, z + .1, .05, .05, .2, 'metal', '#55565a', col=False, lm=.1, lod=1)
    with M.at(x, 0, z + .2 + w / 2, PI / 2): box_sign(M, name, 0, y, 0, w, h, 0, d, True)

# ---------- 길 위의 것 ----------
# 차: z 마다 (반폭, 허리선 또는 덮개 높이), 유리집은 (앞유리 아래, 지붕 앞, 지붕 가운데, 지붕 뒤, 뒷유리 아래)
CARS = dict(
    sedan=dict(L=4.7, w=[(-2.35, .7), (-2.2, .83), (-1.8, .895), (-.5, .91), (1.2, .905), (1.9, .885), (2.15, .84), (2.28, .765), (2.35, .67)], h=[(-2.35, .8), (-2.28, .97), (-1.75, 1.0), (-.3, .95), (1.1, .94), (1.8, .875), (2.15, .82), (2.28, .765), (2.35, .68)], cab=[(1.15, .94), (.38, 1.36), (-.25, 1.45), (-1.0, 1.38), (-1.72, 1.0)], wr=.6, wh=(-1.38, 1.42), r=.325),
    suv=dict(L=4.55, w=[(-2.27, .78), (-2.15, .89), (-1.6, .925), (1.2, .925), (1.85, .91), (2.08, .87), (2.2, .8), (2.27, .71)], h=[(-2.27, .9), (-2.2, 1.06), (-1.6, 1.05), (0, 1.03), (1.15, 1.06), (1.85, 1.0), (2.08, .95), (2.2, .88), (2.27, .78)], cab=[(1.2, 1.06), (.5, 1.58), (-.5, 1.69), (-1.85, 1.62), (-2.18, 1.07)], wr=.7, wh=(-1.34, 1.38), r=.37),
    van=dict(L=4.95, w=[(-2.47, .84), (-2.35, .92), (1.4, .93), (2.0, .91), (2.28, .87), (2.4, .81), (2.47, .73)], h=[(-2.47, 1.0), (-2.4, 1.1), (0, 1.08), (1.6, 1.08), (2.1, 1.05), (2.28, .99), (2.4, .91), (2.47, .8)], cab=[(2.05, 1.06), (1.3, 1.84), (.5, 1.95), (-2.2, 1.93), (-2.4, 1.1)], wr=.79, wh=(-1.55, 1.6), r=.34))
def arcs(P): return tuple(float(np.linalg.norm(np.diff(P, axis=a), axis=2).mean(1 - a).sum()) + 1e-6 for a in (1, 0))      # kit.grid 와 같은 빛조각 크기
DOORS = dict(sedan=(.93, 0, -1.0), suv=(.98, 0, -1.02), van=(1.3, 0, -1.25))
def car_paint(kind):
    """차 옆면 그림(왼쪽 뒤, 오른쪽 앞, 아래 y=0): 문틈, 손잡이 홈, 검은 창틀, 몸통 꺾인 선, 아래쪽 흙"""
    K = CARS[kind]; L = K['L']; C = K['cab']; Y1 = C[2][1] + .05; S = 150; w, h = int(L * S), int(Y1 * S); k = 3; im = Image.new('L', (w * k, h * k), 232); d = ImageDraw.Draw(im); X = lambda z: (z / L + .5) * w * k; Y = lambda y: (1 - y / Y1) * h * k; Hh = np.array(K['h']); bl = lambda z: float(np.interp(z, Hh[:, 0], Hh[:, 1])); cz = [q[0] for q in C][::-1]; ch = [q[1] for q in C][::-1]; T = lambda z: float(np.interp(z, cz, ch)); px = lambda v: max(1, int(v * S * k))
    for i in range(h * k): y = (1 - i / (h * k)) * Y1; v = 232 if y > .97 else 238 - 14 * max(0, (.97 - y) / .3) if y > .67 else 196 + 26 * max(0, (y - .3) / .37); d.line((0, i, w * k, i), fill=int(v))
    zz = np.linspace(-L / 2, L / 2, 60); d.line([(X(z), Y(.675)) for z in zz], fill=250, width=px(.012)); d.line([(X(z), Y(.66)) for z in zz], fill=168, width=px(.012)); d.rectangle((0, Y(.3), w * k, h * k), fill=70); d.line([(X(z), Y(.3)) for z in zz], fill=30, width=px(.012))
    z0, z1 = C[4][0] + .1, C[0][0] - .07; q = np.linspace(z0, z1, 40); d.polygon([(X(z), Y(bl(z) - .012)) for z in q] + [(X(z), Y(max(T(z) - .045, bl(z)))) for z in q[::-1]], fill=20); d.line([(X(z), Y(bl(z) - .022)) for z in q], fill=205, width=px(.014))          # 창틀과 아래 몰딩
    f, m_, r_ = DOORS[kind]; gap = lambda P: (d.line([(X(a) + px(.009), Y(b)) for a, b in P], fill=252, width=px(.007)), d.line([(X(a), Y(b)) for a, b in P], fill=14, width=px(.0125), joint='curve'))
    wr, R_ = K['wh'][0], K['r'] * 1.17 + .05; gap([(f, bl(f) - .02), (f + .03, .75), (f + .02, .5), (f - .02, .34), (m_ + .01, .34)]); gap([(m_, bl(0) - .02), (m_, .34)]); arch = [(wr + R_ * math.cos(a), K['r'] + R_ * math.sin(a)) for a in np.linspace(.2, 1.25, 8)] if wr + R_ > r_ else [(r_, .5)]; gap([(r_, bl(r_) - .02), (r_, max(.72, arch[-1][1] + .04))] + [p for p in arch[::-1] if p[0] > r_] + [(max(r_, arch[0][0]) + .02, .34), (m_ - .01, .34)])
    for z in (.16, r_ + .2): y = bl(z) - .155; d.rounded_rectangle((X(z - .125), Y(y + .032), X(z + .125), Y(y - .034)), px(.03), fill=96, outline=40, width=2); d.ellipse((X(z + .15), Y(y + .012), X(z + .174), Y(y - .012)), fill=60)
    z = -L / 2 + .62; (d.rounded_rectangle((X(z - .08), Y(.9), X(z + .08), Y(.75)), px(.03), outline=60, width=px(.009)) if kind != 'van' else d.line((X(r_), Y(.9), X(-L / 2 + .25), Y(.9)), fill=40, width=px(.02)))                                            # 주유구 / 미닫이문 홈
    for wz in K['wh']: c_ = (X(wz), Y(K['r'])); q = px(K['r'] * 1.17 + .03); d.ellipse((c_[0] - q, c_[1] - q, c_[0] + q, c_[1] + q), outline=52, width=px(.034))
    a = np.repeat(np.asarray(im.resize((w, h), Image.LANCZOS))[..., None], 3, 2).astype(float); y = (1 - np.arange(h) / h)[:, None] * Y1; m = np.clip((.62 - y) * 2.1, 0, 1) * np.clip(noise(w, h, 9, 5) * .7 + noise(w, h, 2.5, 6) * .6 - .25, 0, 1) * .6 + np.clip(noise(w, h, 2, 7) - .8, 0, 1) * .5; m = m[..., None]
    return Image.fromarray((a * (1 - m) + np.array((96, 88, 74)) * m).astype('u1'))
def car_glass():
    """유리에 비친 하늘과 건물(위가 하늘), 둘레는 고무"""
    from PIL import ImageFilter
    w, h = 160, 96; q = np.random.default_rng(8); y = np.linspace(0, 1, h)[:, None]; a = np.clip(150 - y * 150, 30, 150) * np.ones((1, w)); x = 0
    while x < w: bw = int(q.integers(10, 30)); t = int(h * q.uniform(.3, .62)); a[t:, x:x + bw] = q.uniform(20, 38); x += bw
    xx = np.arange(w)[None] + np.arange(h)[:, None] * .7; a += 20 * ((xx % 110) < 20) + 12 * ((xx % 110 > 27) & (xx % 110 < 33)); a = np.array(Image.fromarray(np.clip(a, 0, 255).astype('u1')).filter(ImageFilter.GaussianBlur(.9))).astype(float); a[:3] = a[-3:] = 12; a[:, :3] = a[:, -3:] = 12
    return Image.fromarray(np.clip(a[..., None] * (.92, 1, 1.05), 0, 255).astype('u1'))
def car(M, x, z, yaw=0, kind='sedan', color='#8b9094', y=0, col=True, tilt=0, lm=34, broken=False):
    """앞이 +z. 단면을 이어 만든 몸통(진짜 바퀴집) + 표면을 따라 붙인 유리·등·문 줄. broken: 앞유리 금"""
    K = CARS[kind]; L = K['L']; C = K['cab']; r = K['r']; R_ = r * 1.17; W = np.array(K['w']); Hh = np.array(K['h']); zs = [C[i][0] for i in range(5)] + list(W[:, 0]) + [0.]
    for wz in K['wh']: zs += [wz + s * R_ * k for s in (-1, 1) for k in (1.002, .999, .8, .45)] + [wz]
    zs = np.array(sorted(set(np.round(zs, 3)))); ke = [q[0] for q in C] + [W[0, 0], *W[-4:, 0], 0.] + [wz + s * R_ * k for wz in K['wh'] for s in (-1, 1) for k in (1.002, .999, .8, .45)]; zs = np.array([a for a in zs if any(abs(a - b) < .002 for b in ke) or min(abs(a - b) for b in ke) > .16]); cz = np.array([q[0] for q in C])[::-1]; ch = np.array([q[1] for q in C])[::-1]; P = []
    for zz in zs:
        w = np.interp(zz, W[:, 0], W[:, 1]); b = np.interp(zz, Hh[:, 0], Hh[:, 1]); lo = .21 + max(0, abs(zz) / (L / 2) - .8) * .5
        for wz in K['wh']:
            if abs(zz - wz) < R_: lo = r + math.sqrt(R_ ** 2 - (zz - wz) ** 2)
        q = [(w * a, lo + (b - .045 - lo) * t) for a, t in ((.955, 0), (1, .16), (1.0, .55), (.985, .86), (.94, 1))]; cabin = cz[0] < zz < cz[-1]; T = np.interp(zz, cz, ch) if cabin else b; wr = w * (1 - (1 - K['wr'] / .9) * min(1, (T - b) / .35)) if cabin else w
        q += [(w * .94 + (wr - w * .94) * .5, b + (T - b) * .52), (w * .94 + (wr - w * .94) * .88, b + (T - b) * .88), (wr * .9, T - .012), (wr * .5, T + .008), (0, T + .014)] if cabin else [(w * .9, b - .02), (w * .82, b - .004), (w * .68, b), (w * .36, b + .012), (0, b + .016)]
        P.append([(a, c_, zz) for a, c_ in q] + [(-a, c_, zz) for a, c_ in q[-2::-1]])
    P = np.array(P); ix = lambda v: int(np.argmin(abs(zs - v))); mid = np.full(P.shape[:2] + (2,), .5); mid[..., 0] = (zs[:, None] / L + .5); mid[..., 1] = np.clip(P[..., 1] / (C[2][1] + .05), 0, 1); pt = 'paint_' + kind
    if pt not in M.regions: M.image(pt, car_paint(kind))
    def patch(u0, u1, v0, v1, im, c=None, off=.007, lod=0, ghost=False, flat=None):
        """몸통 표면의 (단면 번호 u, 둘레 번호 v) 범위에 붙는 판"""
        U = np.unique(np.concatenate([[u0, u1], np.arange(math.ceil(u0), math.floor(u1) + 1)])); Vv = np.unique(np.concatenate([[v0, v1], np.arange(math.ceil(v0), math.floor(v1) + 1)])); g = lambda A, t, ax: np.take(A, np.minimum(np.floor(t).astype(int), A.shape[ax] - 2), ax) * (1 - (t - np.minimum(np.floor(t), A.shape[ax] - 2))).reshape((-1, 1, 1) if ax == 0 else (1, -1, 1)) + np.take(A, np.minimum(np.floor(t).astype(int), A.shape[ax] - 2) + 1, ax) * (t - np.minimum(np.floor(t), A.shape[ax] - 2)).reshape((-1, 1, 1) if ax == 0 else (1, -1, 1))
        Q = g(g(P, U, 0), Vv, 1); du = np.gradient(Q, axis=1) if len(Vv) > 1 else 0; dv = np.gradient(Q, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9
        if ghost: M.charts.append((*arcs(Q + N * off), -4)); return           # 그림으로 옮긴 것: 빛그림 자리만 남겨 배치를 그대로 둠
        uv = np.stack(np.meshgrid((Vv - v0) / (v1 - v0), (U - u0) / (u1 - u0)), 2)
        if flat is not None: uv = np.stack([(Q[..., e_] - Q[..., e_].min()) / np.ptp(Q[..., e_]) for e_ in (flat, 1)], 2)            # 유리: 위가 하늘
        M.grid(Q + N * off, im, c, uv=uv, lm=-4, lod=lod)
    with M.at(x, y, z, yaw, 0, tilt):
        M.grid(P, 'gloss:' + pt, color, uv=mid, lm=-lm)
        for e, s, im in ((-1, 1, 'car_f2'), (0, -1, 'car_r2')): w = P[e][2][0]; lo = P[e][0][1]; h = P[e][9][1]; M.quad((-s * w * .97, lo, zs[e] + s * .003), (2 * s * w * .97, 0, 0), (0, h - lo, 0), 'gloss:' + im, color, lm=-8)
        a, b, c_, d, e = [ix(q[0]) for q in C]; e, d, c_, b, a = e, d, c_, b, a
        g = 'gloss:car_glass'; patch(b + .1, a - .12, 6.25, 11.75, g if not broken else 'gloss:car_crack', flat=None if broken else 0); patch(e + .12, d - .1, 6.25, 11.75, g, flat=0)          # 앞·뒤 유리
        mm = c_ + .0; mid_ = ix(0.)                                                                                                                       # 옆 유리 둘(앞·뒤 문)
        for v0, v1 in ((4.35, 6.55), (11.45, 13.65)): patch(mid_ + .15, b - .05, v0, v1, g, flat=2); patch(d + .15, mid_ - .15, v0, v1, g, flat=2); (patch(b + .05, b + (a - b) * .35, v0 if v0 < 9 else 12.6, 5.4 if v0 < 9 else v1, g, flat=2) if kind != 'van' else None)
        for v0, v1, s in ((1, 4.2, 1), (13.8, 17, -1)):
            for zc in (b, mid_, d): patch(zc + (.05 if zc != mid_ else 0), zc + (.05 if zc != mid_ else 0) + .035 / max(.05, zs[min(zc + 1, len(zs) - 1)] - zs[zc]), v0, v1, 'metal', '#17181a', .003, ghost=True)     # 문 줄(지금은 car_paint 그림)
            for q in (.16, zs[d] + .2): w = np.interp(q, W[:, 0], W[:, 1]); M.box(s * (w + .008), np.interp(q, Hh[:, 0], Hh[:, 1]) - .17, q, .03, .03, .17, 'metal', '#b9bcbd', col=False, lm=-1, lod=1, solid=False)      # 손잡이
            q = C[0][0] - .22; w = np.interp(q, W[:, 0], W[:, 1]); M.box(s * (w + .1), C[0][1] + .02, q, .2, .14, .1, 'gloss:paint', color, col=False, lm=-2, solid=False); M.quad((s * (w + .1) + .085, C[0][1] + .035, q - .052), (-.17, 0, 0), (0, .11, 0), 'metal', '#2a2f33', lm=-1, lod=1)
            f = len(zs) - 1; iz = lambda v: float(np.interp(v, zs, range(len(zs)))); lv = (2.9, 4.6) if s > 0 else (13.4, 15.1); patch(iz(L / 2 - .3), f - .02, *lv, 'gloss:lamp_f'); patch(.02, iz(-L / 2 + .3), *lv, 'gloss:lamp_r'); M.box(s * .6 * W[1][1], .2, 0, .02, .05, L * .55, 'metal', '#1a1b1c', col=False, lm=-1, lod=1)
        M.box(0, .24, 0, W[3][1] * 1.56, .42, L - .55, 'metal', '#0b0b0c', col=False, lm=-3, skip='Y', solid=False)
        for wz in K['wh']:
            w = np.interp(wz, W[:, 0], W[:, 1]) - .015
            for s in (1, -1):
                with M.at(s * (w - .1), r, wz, 0, 0, -s * PI / 2): M.lathe(0, -.1, 0, [(r * .62, 0), (r, .03), (r, .17), (r * .93, .2), (r * .68, .18)], 'metal', '#1b1b1c', n=14, lm=-4)
                t = np.linspace(0, 2 * PI, 17)[:-1]; P_ = np.array([(s * (w + .072), r + math.sin(q) * r * .69, wz + math.cos(q) * r * .69) for q in t]); k_, lay, cc = M.mat('gloss:wheel'); uv = np.stack([.5 + .345 * np.cos(t), .5 + .345 * np.sin(t)], 1); F = [[0, i, i + 1] for i in range(1, 15)]; F = [f_[::-1] for f_ in F] if s > 0 else F; M._emit(k_, P_, np.tile((s, 0, 0), (16, 1)), M._atlas_uv(k_, lay, uv), uv, cc, 0, F, (.6, .6), -2, 0)
        if col: Wm = W[:, 1].max(); M.colrot(0, .1, 0, Wm * 2, Hh[:, 1].max() - .12, L - .1, 0, 'metal'); M.colrot(0, .9, (C[1][0] + C[3][0]) / 2, Wm * 1.6, C[2][1] - .9, C[1][0] - C[3][0] + .5, 0, 'metal')
def pole(M, x, z, h=9, trans=False, arms=2, yaw=0):
    """콘크리트 전봇대. 돌려주는 값: 전선 거는 점들"""
    M.cyl(x, 0, z, .18, h, 'concrete', r2=.11, n=12, col=False, lm=.5); M.col(x, 0, z, .32, h, .32); M.cyl(x, .5, z, .186, 1.3, 'img:hazard', n=12, cap='', col=False, lm=.5); P = []
    with M.at(x, 0, z, yaw):
        for i in range(arms):
            y = h - .5 - i * .8; M.box(0, y, 0, 1.9, .09, .09, 'rust_paint', '#7c7a74', col=False, lm=.2)
            for q in (-.85, -.4, .4, .85): M.lathe(q, y + .09, 0, [(.05, 0), (.05, .05), (.025, .06), (.05, .1), (0, .14)], 'plaster', '#b9b4a8', n=6, lm=.1, lod=1); P.append(tuple(M._wp(q, y + .2, 0)))
        if trans: M.cyl(.42, h - 3, 0, .3, .85, 'metal', '#8f9490', col=False, lm=.4, cap='Yy'); M.box(.1, h - 2.7, 0, .3, .08, .1, 'metal', '#55565a', col=False, lm=.1)
        M.box(-.3, h - 4.6, 0, .32, .5, .22, 'metal', '#9a9d98', col=False, lm=.3)
    return P
def street_light(M, x, z, yaw=0, h=7.5):
    M.cyl(x, .15, z, .09, h - .15, 'metal', '#6d7275', r2=.055, n=10, col=False); M.col(x, 0, z, .2, h, .2, 'metal'); M.cyl(x, .15, z, .16, .25, 'metal', '#5b5f62', n=10, col=False)
    with M.at(x, 0, z, yaw): M.pipe([(0, h - .1, 0), (0, h + .35, .5), (0, h + .45, 1.7)], .045, 'metal', '#6d7275', n=7); M.box(0, h + .36, 1.95, .26, .12, .65, 'metal', '#7c8083', col=False, lm=.3); M.quad((-.1, h + .355, 1.7), (.2, 0, 0), (0, 0, .5), 'metal', '#c8cac6', lm=.1)
def limb(M, pts, rs, mat='bark', color='#6b6257', n=9, lm=.5, flare=0, seed=0):
    """굵기가 줄고 살짝 울퉁불퉁한 줄기. rs=마디마다 반지름, flare=밑동 벌어짐"""
    r = np.random.default_rng(seed); p = np.array(pts, float); m = len(p); d = np.gradient(p, axis=0); a = np.linspace(0, 2 * PI, n + 1); ph = r.uniform(0, 6, 3); G = []
    for i in range(m):
        t = unit(d[i]); u = unit(np.cross(t, (0, 0, 1) if abs(t[2]) < .9 else (1, 0, 0))); v = np.cross(t, u); k = rs[i] * (1 + .09 * np.sin(a * 3 + ph[0] + i * .4) + .05 * np.sin(a * 5 + ph[1])) + (flare * (1 + .5 * np.sin(a * 4 + ph[2])) if i == 0 else 0); G.append(p[i] + np.outer(np.cos(a) * k, u) + np.outer(np.sin(a) * k, v))
    G = np.array(G); G[:, -1] = G[:, 0]; M.grid(G[:, ::-1], mat, color, lm=lm)
def tree(M, x, z, h=5.2, seed=0, col=True, y=0):
    """가로수: 밑동이 벌어진 휜 줄기, 가지, 잎 카드"""
    r = np.random.default_rng(seed); top = h * .46; k = r.uniform(-.22, .22, 4); q = lambda t: (x + k[0] * math.sin(t * 2.6) + k[1] * t, y + top * t * 1.25, z + k[2] * math.sin(t * 2.2 + .6) - k[2] * math.sin(.6) + k[3] * t); T = np.linspace(0, 1, 7); limb(M, [q(t) for t in T], [.13, .1, .09, .085, .082, .075, .05], flare=.07, seed=seed, n=10); C = []
    for i in range(7):
        a = i * .9 + r.uniform(0, .4); l = r.uniform(.8, 1.45); b = q(r.uniform(.68, .98)); p = (b[0] + math.cos(a) * l, b[1] + r.uniform(.7, 1.7), b[2] + math.sin(a) * l); limb(M, [b, (b[0] + (p[0] - b[0]) * .55, b[1] + (p[1] - b[1]) * .4, b[2] + (p[2] - b[2]) * .55), p], [.04, .03, .012], n=5, lm=.2, seed=i); C.append(p)
    e = q(1); C += [(e[0], e[1] + 1.2, e[2]), (e[0] + .4, e[1] + .5, e[2] - .3)]
    for cx, cy, cz in C:
        for j in range(4):
            a, t = r.uniform(0, PI), r.uniform(-.7, .7); s = r.uniform(1.1, 1.7); u = V(math.cos(a), 0, math.sin(a)) * s; v = V(-math.sin(a) * math.sin(t), math.cos(t), math.cos(a) * math.sin(t)) * s; cc = V(cx, cy, cz) + r.uniform(-.35, .35, 3); o = cc - u / 2 - v / 2; nn = unit(cc - V(e[0], e[1] - .2, e[2]) + (0, .8, 0)); k_, lay, c = M.mat('cut:leaves'); M._emit('cut', [o, o + u, o + u + v, o + v], np.repeat(nn[None], 4, 0), M._atlas_uv('cut', lay, np.array([[0, 0], [1, 0], [1, 1], [0, 1.]])), [[0, 0], [1, 0], [1, 1], [0, 1]], np.ones(3) * r.uniform(.62, 1.0), 90, [[0, 1, 2], [0, 2, 3]], (.8, .8), .5, 0)
    if col: M.col(x, y, z, .24, 3, .24, 'wood')
def cone(M, x, z, y=0):
    M.box(x, y, z, .34, .03, .34, 'metal', '#8f3d22', col=False, lm=.3); M.lathe(x, y + .03, z, [(.14, 0), (.115, .17)], 'metal', '#b4502a', n=12, lm=.3); M.lathe(x, y + .03, z, [(.115, .17), (.09, .33)], 'plaster', '#c8c6bd', n=12, lm=.3); M.lathe(x, y + .03, z, [(.09, .33), (.03, .66), (0, .66)], 'metal', '#b4502a', n=12, lm=.3)
def sandbags(M, x, z, yaw=0, n=5, rows=3):
    with M.at(x, 0, z, yaw):
        for r in range(rows):
            for i in range(n - (r % 2)):
                cx = (i - (n - 1 - (r % 2)) / 2) * .52; a = np.linspace(0, 2 * PI, 8); t = np.linspace(-1, 1, 5); G = [[(cx + q * .27, r * .17 + .1 + math.sin(w) * .1 * (1 - abs(q) ** 4 * .7), math.cos(w) * .17 * (1 - abs(q) ** 4 * .6)) for w in a[::-1]] for q in t]; M.grid(G, 'dirt', '#7d7460' if (i + r) % 3 else '#6c6552', lm=.3)
        M.col(0, 0, 0, n * .52, rows * .17 + .04, .36, 'dirt')
def manhole(M, x, z, im='manhole'): M.decal(im, x, 0, z, .72, .72, lift=.004)

# ---------- 장치 ----------
def stations(M):
    """보급함·소독 분사대·유인 장치 본"""
    g = '#4d5440'
    with M.part('st_supply'):
        M.box(0, 0, 0, 1.0, .5, .55, 'metal', g, col=False, skip='Y'); M.box(0, .44, 0, .94, .02, .49, 'metal', '#22241f', col=False)
        for q in (-.3, .3): M.box(q, 0, .29, .06, .46, .03, 'metal', '#3b4131', col=False); M.box(q, .36, .305, .09, .08, .03, 'metal', '#8b8d86', col=False)
        for s in (-1, 1): M.pipe([(s * .5, .32, -.12), (s * .56, .3, -.12), (s * .56, .3, .12), (s * .5, .32, .12)], .012, 'metal', '#8b8d86', n=5)
        M.quad((-.17, .08, .277), (.34, 0, 0), (0, .26, 0), 'img:supply')
    with M.part('st_supply_lid'): M.box(0, 0, .275, 1.02, .07, .57, 'metal', g, col=False); M.box(0, .07, .275, .8, .015, .4, 'metal', '#434937', col=False)
    with M.part('st_shower'):
        M.box(0, 0, 0, 2.2, .04, 1.5, 'checker', col=False, skip='y'); M.box(0, .04, 0, 2.0, .004, 1.3, 'metal', '#2f3235', col=False, skip='y')
        for s in (-1, 1):
            M.pipe([(s * 1.05, 0, .6), (s * 1.05, 2.45, .6), (s * 1.05, 2.45, -.6), (s * 1.05, 0, -.6)], .035, 'metal', '#a8aaa8', n=8); M.pipe([(s * 1.05, 1.2, .6), (s * 1.05, 1.2, -.6)], .025, 'metal', '#a8aaa8', n=6)
            for y in (.7, 1.5, 2.1): M.cyl(s * 1.0, y, 0, .035, .12, 'metal', '#c29b2c', n=8, cap='Yy', col=False, axis='x')
            M.pipe([(s * 1.05, .2, 0), (s * 1.05, 2.45, 0)], .02, 'rust_paint', '#c08a2a', n=6)
        for q in (.6, -.6, 0): M.pipe([(-1.05, 2.45, q), (1.05, 2.45, q)], .035, 'metal', '#a8aaa8', n=8)
        for q in (-.5, 0, .5): M.lathe(q, 2.28, 0, [(.07, 0), (.02, .09), (.02, .16)], 'metal', '#8b8d8e', n=8)
        M.box(1.05, 1.0, .62, .26, .4, .12, 'metal', '#8f9a55', col=False); M.quad((-.5, 2.5, .64), (1.0, 0, 0), (0, .28, 0), 'img:decon', double=True)
    with M.part('st_centri'):
        for a in (0, 2.09, 4.19): M.pipe([(math.sin(a) * .5, 0, math.cos(a) * .5), (0, 1.25, 0)], .022, 'metal', '#3c3f41', n=6)
        M.cyl(0, 1.15, 0, .05, .5, 'metal', '#3c3f41', col=False, n=8)
        for a in (0, PI / 2, PI, -PI / 2):
            with M.at(0, 1.5, 0, a): M.cyl(0, 0, .2, .05, .18, 'metal', '#5c6063', r2=.17, n=12, cap='', col=False, axis='z'); M.cyl(0, 0, .2, .045, .17, 'metal', '#141414', r2=.165, n=12, cap='', col=False, axis='z'); M.cyl(0, 0, .21, .16, .004, 'metal', '#1b1c1d', n=12, cap='Yy', col=False, axis='z')
        M.cyl(0, 1.68, 0, .09, .06, 'metal', '#3c3f41', col=False, n=10); M.box(.1, .5, .2, .3, .22, .16, 'metal', '#5d6350', col=False)
def station(M, kind, x, z, y=0, yaw=0):
    """본을 놓고 충돌도 둠"""
    lamp, lid, box = {'supply': ([.42, .56, .2], [0, .5, -.275], (1.0, .56, .55)), 'shower': ([1.05, 1.47, .7], None, None), 'centri': ([0, 1.78, 0], None, (.5, 1.6, .5))}[kind]
    M.J['stations'].append(dict(kind=kind, p=[x, y, z], yaw=yaw, part='st_' + kind, lamp=lamp, lid=lid))
    with M.at(x, y, z, yaw):
        if box: M.col(0, 0, 0, *box, 'metal')
        else: [M.col(s * 1.05, 0, q, .08, 2.45, .08, 'metal') for s in (-1, 1) for q in (.6, -.6)]; M.col(0, 2.4, 0, 2.2, .3, 1.3, 'metal')
def station_images(M):
    M.image('supply', sign(128, 96, '#4d5440', [('보급', (.1, .04, .9, .6), '#d8d4bd', dict(bold=.03)), ('탄약 · 구급약', (.08, .62, .92, .92), '#d8d4bd')], seed=3)); M.image('decon', sign(192, 52, '#c9a63a', [('소독 구역', (.05, .1, .95, .9), '#1e1e1c', dict(bold=.035))], border='#1e1e1c', seed=4))
def door_part(M, name, w, h, mat='metal', color='#6f7a78', t=.045, glass=None, handle=True, kick=True):
    """경첩이 원점, +x 로 뻗은 문짝. glass=(x0,y0,x1,y1) 0~1"""
    with M.part(name):
        if glass:
            x0, y0, x1, y1 = glass[0] * w, glass[1] * h, glass[2] * w, glass[3] * h
            for a, b, c, d in ((0, 0, w, y0), (0, y1, w, h - y1), (0, y0, x0, y1 - y0), (x1, y0, w - x1, y1 - y0)): M.box(a + c / 2, b, 0, c, d, t, mat, color, col=False) if c > .001 and d > .001 else None
            M.quad((x0, y0, 0), (x1 - x0, 0, 0), (0, y1 - y0, 0), 'glass', '#c9d6d4')
        else:
            M.box(w / 2, 0, 0, w, h, t, mat, color, col=False)
            for s in (1, -1): M.box(w / 2, .15, s * t / 2, w * .76, h * .36, .012, mat, color, col=False); M.box(w / 2, h * .52, s * t / 2, w * .76, h * .38, .012, mat, color, col=False)
        if handle:
            for s in (1, -1): M.pipe([(w - .09, 1.0, s * t / 2), (w - .09, 1.0, s * (t / 2 + .055)), (w - .2, 1.0, s * (t / 2 + .055))], .011, 'metal', '#a9aba8', n=6)
def shutter_part(M, name, w, h, color='#9a9c98'):
    with M.part(name):
        M.quad((0, 0, .02), (w, 0, 0), (0, h, 0), 'shutter', color); M.quad((w, 0, -.02), (-w, 0, 0), (0, h, 0), 'shutter', color); M.box(w / 2, 0, 0, w, .09, .05, 'metal', '#5d605f', col=False)
def frame(M, x, y, z, yaw, w, h, d=.24, t=.06, mat='metal', color='#5d605f', col=False):
    """문틀. 원점 = 경첩 쪽 아래 (문과 같은 자리)"""
    with M.at(x, y, z, yaw):
        for q in (-t / 2, w + t / 2): M.box(q, 0, 0, t, h + t, d, mat, color, col=col, lm=.3)
        M.box(w / 2, h, 0, w, t, d, mat, color, col=False, lm=.3)
def ground(M, x0, z0, x1, z1, mat, color=None, holes=(), y=0, depth=4, rot=0, lm=1):
    """땅: 구멍(지하로 내려가는 곳)을 뺀 두꺼운 상자들. holes=[(x0,z0,x1,z1)]"""
    for a, b, w, h in minus(x1 - x0, z1 - z0, [(max(p, x0) - x0, max(q, z0) - z0, min(r, x1) - max(p, x0), min(s, z1) - max(q, z0)) for p, q, r, s in holes if p < x1 and r > x0 and q < z1 and s > z0]):
        M.quad((x0 + a, y, z0 + b + h), (w, 0, 0), (0, 0, -h), mat, color, rot=rot, lm=lm); M.col(x0 + a + w / 2, y - depth, z0 + b + h / 2, w, depth, h, M._surf(mat))
def kerb(M, pts, h=.15, w=.18):
    """연석 줄. pts=[(x,z)...] 차도 쪽이 진행 방향의 오른쪽"""
    for (a, b), (c, d) in zip(pts[:-1], pts[1:]):
        L = math.hypot(c - a, d - b); yaw = math.atan2(-(d - b), c - a); dx, dz = (c - a) / L, (d - b) / L
        with M.at(a + dz * w / 2, 0, b - dx * w / 2, yaw):
            M.quad((0, 0, w / 2), (L, 0, 0), (0, h - .03, 0), 'granite', lm=.6); M.quad((0, h - .03, w / 2), (L, 0, 0), (0, .03, -.03), 'granite', lm=.3); M.quad((0, h, w / 2 - .03), (L, 0, 0), (0, 0, .03 - w), 'granite', lm=.6)
