"""해솔동 상가 골목. 한가운데 네거리(남북 큰길 + 동서 길), 네 귀퉁이 건물, 뒷골목, 광장, 지하보도.  python seoul.py → bash bake.sh seoul 256"""
from town import *
import street as ST
M = Map('seoul', S=36, atlas=(4096, 2048), density=14, seed=3); G = .15; r = np.random.default_rng(4); M.acq, M.sgn = [], []
small_images(M); ST.images(M); windows(M); stations(M) if station_images(M) is None else 0
ASP, PAV, ALLEY = ('asphalt', '#57585a'), ('paver', '#8d8a82'), ('concrete_slab', '#77756f')
# ---------- 간판 ----------
B = dict(bold=.035); J = dict(j=True); VT = dict(vert=True, bold=.03)
def hs(n, bg, a, ac, sub='', sc='#ffffff', bd=None, w=256, h=60, j=0, left=.68): M.image(n, sign(w, h, bg, [(a, (.04, .1, left if sub else .96, .9), ac, J if j else B)] + ([(sub, (left + .03, .2, .97, .8), sc, dict(bold=.02))] if sub else []), border=bd, seed=len(M.regions)))
def vs(n, bg, a, ac, w=60, h=224, bd=None, j=0): M.image(n, sign(w, h, bg, [(a, (.1, .03, .9, .97), ac, dict(vert=True, j=True) if j else VT)], border=bd, seed=len(M.regions)))
hs('s_gimbap', '#b8442c', '해솔김밥', '#fff6e0', '김밥 · 라면\n떡볶이', '#ffe08a', '#e8dcc0', w=384, h=72, left=.62); hs('s_pharm', '#e9e9e0', '해솔약국', '#1d6b3c', '처방 조제\n상처 · 해열', '#1d6b3c', '#1d6b3c', w=384, h=72, left=.62); hs('s_pc', '#1b2a52', '구름 PC방', '#dfe8ff', '2층', '#ffcf4a', w=320, h=72, left=.78)
hs('s_meat', '#7d1f1a', '황소네 숯불구이', '#ffe7b0', w=320, j=1); hs('s_gukbap', '#d9c27a', '만복국밥', '#5a1c10', '24시', '#a02818', bd='#5a1c10'); hs('s_sing', '#3a2352', '별빛 노래연습장', '#f4d6ff', '3층', '#ffd84a', left=.78); hs('s_pool', '#1f4a3c', '은하당구장', '#f0f0e6', '4층', '#ffd84a', left=.74)
hs('s_dent', '#e6ebed', '새벽치과의원', '#1f5f8c', '2F', '#c0392b', left=.82); hs('s_eye', '#24588a', '솔빛안경원', '#ffffff'); hs('s_hair', '#d8cfd4', '참좋은 미용실', '#6a2c4c', j=1); hs('s_estate', '#e0b93a', '두루부동산', '#1f1d18', '매매 · 전세\n월세', '#8a1d14', left=.62); hs('s_wash', '#2f7f96', '맑은세탁소', '#ffffff')
hs('s_cafe', '#3b2e26', '도란커피', '#e6d3ae', j=1); hs('s_eng', '#f0ece0', '일등영어학원', '#1c3f8f', '초 · 중 · 고', '#b3261e'); hs('s_tkd', '#f2f0ea', '꿈틀태권도', '#b3261e', '관원 모집', '#1c3f8f', bd='#1c3f8f'); hs('s_hof', '#c98a1e', '오거리 호프', '#2a1a0c', '생맥주', '#7d1f1a', j=1, left=.66); hs('s_chick', '#c9402a', '삼거리 통닭', '#fff0c0', j=1)
hs('s_orient', '#ebe3cd', '청운한의원', '#5a3a1c', '침 · 한약', '#8a1d14'); hs('s_phone', '#3c4a9a', '모아휴대폰', '#ffffff', '개통', '#ffd84a', left=.74); hs('s_hard', '#e7e3d5', '정성철물', '#1a1a1a', '열쇠 · 수도\n전기', '#b3261e', left=.58); hs('s_fish', '#1f6f9a', '어진횟집', '#ffffff', '활어 · 매운탕', '#ffe08a'); hs('s_mart', '#2f8a4a', '한마음마트', '#ffffff', '채소 · 과일', '#ffe08a')
vs('v_pc', '#1b2a52', '구름PC방', '#dfe8ff', bd='#ffcf4a'); vs('v_pharm', '#eceade', '약', '#1d8a46', h=72, bd='#1d8a46'); vs('v_sing', '#8c2452', '노래연습장', '#ffe7f2', h=256); vs('v_gogi', '#a8281c', '숯불구이', '#ffe9a8'); vs('v_hos', '#e6ebed', '새벽치과', '#1f5f8c'); vs('v_hak', '#1c3f8f', '영어학원', '#ffffff', bd='#e0b93a'); vs('v_motel', '#4a3a6a', '여관', '#ffd9a0', h=128); vs('v_pool', '#1f4a3c', '당구장', '#f0f0e6', h=176); vs('v_gos', '#d8b23a', '고시원', '#1f1d18', h=176); vs('v_hair', '#b8486a', '미용실', '#fff', h=176, j=1)
M.image('n_evac', sign(384, 72, '#e8e6dc', [('긴급 대피 안내', (.03, .08, .5, .9), '#a8201a', B), ('대피소: 해솔중학교\n물과 신분증만 챙기세요', (.53, .12, .98, .88), '#20242a', dict(bold=.015))], seed=91)); M.image('n_ban', sign(384, 64, '#d6b233', [('출입 통제 · 감염 위험 지역', (.03, .1, .97, .9), '#1c1b18', B)], border='#1c1b18', seed=92))
M.image('n_notice', sign(96, 128, '#ece9de', [('휴업 안내', (.08, .05, .92, .28), '#1e1e1e', B), ('감염 확산으로\n당분간 문을\n닫습니다.\n모두 몸조심\n하세요.', (.1, .34, .9, .92), '#2a2a2a')], seed=93)); M.image('n_rent', sign(96, 64, '#e2d8a0', [('임대', (.1, .05, .9, .62), '#a8201a', B), ('두루부동산 문의', (.06, .66, .94, .94), '#222')], seed=94))
M.image('n_arrow', sign(256, 64, '#1f3f74', [('지하보도', (.05, .12, .55, .88), '#f2f2ee', B), ('나가는 곳 →', (.6, .2, .96, .8), '#ffd84a', B)], seed=95)); M.image('n_sub', sign(160, 160, '#1f3f74', [('해솔동\n지하보도', (.08, .1, .92, .62), '#f2f2ee', B), ('건너편 시장 쪽', (.08, .7, .92, .9), '#ffd84a', B)], seed=96))
M.image('menu', sign(256, 128, '#f1ecd9', [('차림표', (.3, .02, .7, .2), '#7d1f1a', B)] + [(a, (.05 + .5 * (i % 2), .24 + .18 * (i // 2), .34 + .5 * (i % 2), .38 + .18 * (i // 2)), '#222', dict(al='l', bold=.01)) for i, a in enumerate('해솔김밥 참치김밥 떡라면 만두라면 떡볶이 순대 돈가스 비빔밥'.split())] + [(a, (.36 + .5 * (i % 2), .24 + .18 * (i // 2), .48 + .5 * (i % 2), .38 + .18 * (i // 2)), '#8a1d14', dict(al='r', bold=.01)) for i, a in enumerate('3,000 4,000 4,500 4,500 4,000 4,500 7,500 7,000'.split())], seed=97))
def goods(k, pal):
    im = Image.new('RGB', (256, 192), (52, 50, 47)); d = ImageDraw.Draw(im); q = np.random.default_rng(k)
    for row in range(4):
        y = 46 + row * 48; x = 4
        while x < 246:
            w, h = q.integers(9, 26), q.integers(20, 39); c = pal[q.integers(len(pal))]; g_ = sum(c) / 3; f_ = q.uniform(.5, .8); c = tuple(int((g_ + (v - g_) * .6) * f_) for v in c)
            if q.random() < .8: d.rectangle((x, y - h, x + w, y), fill=c); d.rectangle((x + 2, y - h + 4, x + w - 2, y - h + 9), fill=tuple(min(255, v + 60) for v in c)); d.line((x + 2, y - 7, x + w - 3, y - 7), fill=(60, 60, 60))
            x += w + q.integers(1, 5)
        d.rectangle((0, y, 256, y + 4), fill=(168, 166, 160))
    return grime(im, .2, k)
M.image('g_med', goods(1, [(230, 232, 228), (120, 160, 190), (190, 90, 80), (110, 160, 110), (220, 200, 120)])); M.image('g_food', goods(2, [(200, 90, 50), (220, 180, 70), (90, 130, 70), (180, 180, 170), (150, 50, 40)]))
def front(k):   # 가게 앞 유리(안이 어둡게 비침)
    im = Image.new('RGB', (224, 176), (30, 33, 35)); d = ImageDraw.Draw(im); q = np.random.default_rng(50 + k)
    for i in range(14): x, y = q.integers(0, 200), q.integers(70, 150); c = int(q.integers(34, 66)); d.rectangle((x, y, x + q.integers(14, 50), 176), fill=(c, c - 2, c - 6))
    for i in range(3): d.line((20 + i * 70, 22, 60 + i * 70, 26), fill=(84, 86, 84), width=3)
    a = np.asarray(im).astype(float); yy, xx = np.mgrid[0:176, 0:224]; a += (np.clip(1 - np.abs(xx / 224 + yy / 240 - .8) * 2.5, 0, 1) * 30 + 14)[..., None]; im = Image.fromarray(a.clip(0, 255).astype('u1')); d = ImageDraw.Draw(im); f = [(150, 152, 150), (70, 62, 54), (52, 54, 58)][k % 3]
    for x in (0, 70, 148, 219): d.rectangle((x, 0, x + 5, 176), fill=f)
    d.rectangle((0, 0, 224, 5), fill=f); d.rectangle((0, 168, 224, 176), fill=f); d.rectangle((0, 34, 224, 38), fill=f); d.rectangle((136, 92, 142, 120), fill=(190, 190, 186))
    text(d, *(('신속 · 정확', (8, 110, 66, 124), '#e8d8a0'), ('영업 중', (84, 60, 130, 76), '#c04030'), ('포장 됩니다', (156, 120, 216, 136), '#e8e0c8'))[k % 3], bold=.02)
    return grime(im, .35, k)
for k in range(3): M.image(f'front{k}', front(k))
# 바닥 글씨·흰 줄
def paint(w, h, f, seed=0, k=.5):
    im = Image.new('L', (w, h), 0); f(ImageDraw.Draw(im)); a = np.asarray(im) / 255. * np.clip(.35 + 1.3 * (noise(w, h, 9, seed) * .4 + noise(w, h, 3, seed + 1) * .6) - k * .3, 0, 1); o = np.zeros((h, w, 4), 'u1'); o[..., :3] = (196, 194, 184); o[..., 3] = a * 235; return Image.fromarray(o)
def ptxt(s, w, h, c=None, seed=0):
    im = paint(w, h, lambda d: text(d, s, (4, 4, w - 4, h - 4), 255, bold=.04), seed)
    if c: a = np.asarray(im).copy(); a[..., :3] = c; im = Image.fromarray(a)
    return im
M.image('p_stripe', paint(32, 192, lambda d: d.rectangle((1, 1, 30, 190), fill=255), 1)); M.image('p_line', paint(8, 128, lambda d: d.rectangle((1, 0, 6, 128), fill=255), 2)); M.image('p_slow', ptxt('천천히', 96, 256, seed=3).rotate(0)); M.image('p_fire', ptxt('소방차\n전용', 128, 128, (190, 60, 44), 5)); M.image('p_arrow', paint(48, 160, lambda d: d.polygon([(24, 4), (44, 56), (30, 56), (30, 156), (18, 156), (18, 56), (4, 56)], fill=255), 7)); M.image('p_yline', Image.composite(Image.new('RGBA', (8, 128), (186, 142, 36, 210)), Image.new('RGBA', (8, 128), (186, 142, 36, 90)), Image.fromarray((noise(8, 128, 4, 9) * 255).astype('u1'))))
def blob(c, a, seed, w=160):
    yy, xx = np.mgrid[-1:1:w * 1j, -1:1:w * 1j]; n = noise(w, w, 26, seed) * .6 + noise(w, w, 9, seed + 1) * .4; m = np.clip((1.05 - np.hypot(xx, yy) - n * .75) * 3, 0, 1); o = np.zeros((w, w, 4), 'u1'); o[..., :3] = c; o[..., 3] = m * a; return Image.fromarray(o)
M.image('d_oil', blob((16, 15, 14), 170, 11)); M.image('d_dirt', blob((62, 54, 42), 150, 13)); M.image('d_spore', blob((54, 58, 28), 190, 15)); M.image('d_ash', blob((24, 23, 22), 210, 17))
im = Image.new('RGBA', (128, 128), (0, 0, 0, 0)); d = ImageDraw.Draw(im); d.ellipse((2, 2, 126, 126), fill=(66, 62, 58, 255)); d.ellipse((8, 8, 120, 120), fill=(84, 80, 75, 255)); [d.rectangle((x, y, x + 6, y + 6), fill=(60, 57, 53, 255)) for x in range(22, 106, 12) for y in range(22, 106, 12) if math.hypot(x - 61, y - 61) < 46]; M.image('manhole', im)
def litter(seed):
    im = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(im); q = np.random.default_rng(seed)
    for i in range(12): x, y, a, s = q.uniform(20, 140), q.uniform(20, 140), q.uniform(0, 3.1), q.uniform(5, 12); c = int(q.uniform(120, 190)); d.polygon([(x + math.cos(a + t) * s * k, y + math.sin(a + t) * s * k) for t, k in ((.5, 1), (2.6, 1), (3.6, 1), (5.8, 1))], fill=(c, c - 4, c - 18, 255))
    return im
M.image('d_lit', litter(1)); M.image('d_lit2', litter(2))

# ---------- 땅 ----------
TUN = [(6.5, 15.72, 14.5, 24), (-14, 20.5, 6.5, 23.5)]; OPEN = [(9.5, 9, 12.5, 15.72), (-20.72, 20.5, -14, 23.5)]; FL = -4.0
def land(x0, z0, x1, z1, mt, y, rot=0):
    ground(M, x0, z0, x1, z1, *mt, holes=TUN + OPEN, y=y, depth=y - FL, rot=rot)
    for a, b, c, e in TUN:
        p, q, s, t = max(a, x0), max(b, z0), min(c, x1), min(e, z1)
        if p < s - .01 and q < t - .01: ground(M, p, q, s, t, *mt, y=y, depth=y + 1.3, rot=rot)
land(-3.3, -36, 3.3, 36, ASP, 0); land(3.3, -3, 36, 3, ASP, 0); land(-36, -3, -3.3, 3, ASP, 0)
for sx in (1, -1):
    for sz in (1, -1):
        rc = lambda a, b, c, e: (min(sx * a, sx * c), min(sz * b, sz * e), max(sx * a, sx * c), max(sz * b, sz * e)); land(*rc(3.48, 3.18, 6.5, 36), PAV, G); land(*rc(6.5, 3.18, 36, 5.5), PAV, G)
        land(*rc(6.5, 5.5, 36, 36), ALLEY if (sx, sz) != (1, 1) else ALLEY, G); M.col(sx * 3.39, -1.2, sz * 19.5, .18, G + 1.2, 33, 'concrete'); M.col(sx * 19.65, -1.2, sz * 3.09, 32.7, G + 1.2, .18, 'concrete')
        a = [(3.3, 36), (3.3, 3), (36, 3)]; p = [(sx * x, sz * z) for x, z in a]; kerb(M, p[::-1] if sx * sz > 0 else p)
M.quad((6.5, G + .006, 20), (15.5, 0, 0), (0, 0, -14.5), 'paver', '#9a8f80', rot=1) if False else None
# 바깥(경계 너머) 땅
for a, b, c, e in ((-3.3, -90, 3.3, -36), (-3.3, 36, 3.3, 90), (36, -3, 90, 3), (-90, -3, -36, 3)): M.quad((a, 0, e), (c - a, 0, 0), (0, 0, b - e), *ASP, lm=.1)
for a, b, c, e in ((-40, -90, -3.3, -36), (3.3, -90, 40, -36), (-40, 36, -3.3, 90), (3.3, 36, 40, 90), (36, 3, 90, 36), (36, -36, 90, -3), (-90, 3, -36, 36), (-90, -36, -36, -3)): M.quad((a, G, e), (c - a, 0, 0), (0, 0, b - e), *PAV, lm=.06)
# 길 표시
for z in np.arange(-34, 35, 3.0):
    if abs(z) > 6.5: M.decal('p_yline', .09, 0, z, .11, 3.0); M.decal('p_yline', -.09, 0, z, .11, 3.0)
for x in np.arange(-34, 35, 3.0):
    if abs(x) > 6.5: M.decal('p_line', x, 0, 0, .12, 1.8, yaw=PI / 2)
for s in (1, -1):
    for i in range(7): M.decal('p_stripe', -2.85 + i * .95, 0, s * 5.0, .5, 2.9); M.decal('p_stripe', s * 5.1, 0, -2.5 + i * .84, .5, 2.9, yaw=PI / 2)
    M.decal('p_line', s * 1.65, 0, s * 7.2, .35, 3.2, yaw=PI / 2); M.decal('p_arrow', s * 1.65, 0, s * 10.5, .9, 3.2, yaw=0 if s > 0 else PI); M.decal('p_slow', s * 1.65, 0, s * 17, 1.7, 4.6, yaw=0 if s > 0 else PI)
M.decal('p_fire', -21, G, -9, 2.2, 2.2, yaw=PI / 2); M.decal('p_fire', 11, G, -20.7, 2.2, 2.2)
for x, z in ((1.9, -12), (-1.6, 6.8), (8.6, .9), (-15, -1.4), (-1.9, 27)): manhole(M, x, z)
M.decal('manhole', 15, G, 22, .7, .7); M.decal('manhole', -21.3, G, -14, .7, .7)
for n, x, z, s, y in (('d_oil', 1.7, -20, 2.6, 0), ('d_oil', -1.5, 13, 2.0, 0), ('d_oil', 26, -12, 2.4, G), ('d_dirt', 4, -28, 3, G), ('d_dirt', -5, 30, 3.4, G), ('d_dirt', 30, 1, 4, 0), ('d_dirt', -12, 25, 4, G), ('d_spore', -21.5, -26, 3.2, G), ('d_spore', 18, 22.3, 2.6, G), ('d_spore', 8, -2.2, 2.2, 0), ('d_ash', -2.1, -9.5, 2.6, 0), ('d_lit', 5, -9, 1.8, G), ('d_lit2', -4.6, 9, 1.8, G), ('d_lit', -10, -20, 1.8, G), ('d_lit2', 12, 21.5, 1.9, G), ('d_lit', 1, 2, 1.8, 0), ('d_lit2', 21, -3.6, 1.7, G), ('d_lit', -21, 9, 1.7, G), ('d_dirt', 2, 21, 4, 0), ('d_dirt', -2, -30, 4, 0)): M.decal(n, x, y, z, s, s, yaw=r.uniform(0, 6))

# ---------- 가게 앞(들어가지 않는 곳) ----------
def shops(x0, z0, x1, z1, s, names, H=3.6, skip=()):
    """1층 한 면을 가게 앞으로 나눔: 기둥 + 유리나 셔터 + 위쪽 간판"""
    x, z, a, L = side(x0, z0, x1, z1, s); n = len(names); w = L / n; rr = np.random.default_rng(int(abs(x * 31 + z * 7)) + 5)
    with M.at(x, G, z, a):
        M.nohide = True; ST.clutter(M, [(i * w, w) for i in range(n) if names[i] is not None], rr)
        for i, nm in enumerate(names):
            p = i * w + .2; q = w - .4
            for o, ww, hh, y in ((i * w, .2, H, 0), (i * w + w - .2, .2, H, 0), (p, q, H - 2.7, 2.7)): M.quad((o, y, 0), (ww, 0, 0), (0, hh, 0), 'granite' if ww < .3 else 'plaster', '#6e6a64' if ww < .3 else '#77736b')
            for o, u, v in (((p, 0, 0), (0, 0, -.3), (0, 2.7, 0)), ((p + q, 0, -.3), (0, 0, .3), (0, 2.7, 0)), ((p, 2.7, -.3), (q, 0, 0), (0, 0, .3))): M.quad(o, u, v, 'granite', '#6e6a64', lm=.4)
            M.quad((p, 0, 0), (q, 0, 0), (0, 0, -.3), 'concrete', lm=.5)
            if nm is None: M.quad((p, 0, -.3), (q, 0, 0), (0, 2.7, 0), 'plaster', '#5c5851'); continue
            if nm[0] == '#': nm = nm[1:]; M.quad((p, 0, -.28), (q, 0, 0), (0, 2.7, 0), 'shutter', ['#8d908c', '#7b8a91', '#94897a'][i % 3]); M.panel('n_notice' if i % 2 else 'n_rent', p + q * .5, 1.25, -.27, .42 if i % 2 else .6, .56 if i % 2 else .4, lm=.4)
            else: ST.front(M, p, q, i + len(names), rr); (ST.awning(M, p, q, rr) if rr.random() < .55 else None)
            if nm: box_sign(M, nm, i * w + w / 2, 2.72, .13, min(w - .15, 5.2), .86)
    M.nohide = False
def signs(x0, z0, x1, z1, s, L_, y0=G + 3.6, fh=3.2):
    """윗층 간판. L_=[(이름, 벽 따라 위치, 층(2~), 폭, 높이)]"""
    x, z, a, L = side(x0, z0, x1, z1, s)
    with M.at(x, 0, z, a):
        for n, p, f, w, h in L_: box_sign(M, n, p, y0 + (f - 2) * fh - .02, .12, w, h)
def blades(x0, z0, x1, z1, s, L_):
    x, z, a, L = side(x0, z0, x1, z1, s)
    with M.at(x, 0, z, a):
        for n, p, y, w, h in L_: blade_sign(M, n, p, y, 0, w, h)

# ===== NW: 모퉁이 6층, 북쪽 4층, 서쪽 6층 =====
C = (-20, -18, -6.5, -5.5); building(M, *C, 6, 'facade_tile', '#8d877c', y0=G, skipg='XZ', seed=1, ac=.3, gap=2.7, band=('granite', '#5f5b55')); shops(*C, 'X', ['s_phone', '#s_hair', 's_estate']); shops(*C, 'Z', ['s_cafe', '#s_wash', 's_eye', '#s_hard'])
signs(*C, 'X', [('s_sing', 3.4, 2, 5, .95), ('s_dent', 9.3, 2, 4.6, .95), ('s_pool', 6.4, 3, 5.4, .95), ('s_eng', 6, 4, 6.2, 1)]); signs(*C, 'Z', [('s_dent', 3.5, 2, 5, .95), ('s_tkd', 9.6, 2, 5.4, .95), ('s_orient', 5.5, 3, 5.6, .95), ('s_eng', 9.5, 4, 5.6, .95)]); blades(*C, 'X', [('v_sing', .35, 4.2, .75, 3.2), ('v_hos', .35, 8, .75, 2.8), ('v_hak', 12.1, 4.6, .75, 2.8), ('v_pool', 12.1, 8.2, .75, 2.2)]); blades(*C, 'Z', [('v_hos', .4, 4.4, .75, 2.8), ('v_pool', 13.1, 4.5, .75, 2.2)])
N = (-20, -36, -6.5, -21.5); building(M, *N, 4, 'brick', '#7b5a4a', y0=G, skipg='X', seed=2, sides='ZxX', ac=.45); shops(*N, 'X', ['#s_fish', 's_gukbap', '#s_mart', 's_chick'][:4]); signs(*N, 'X', [('s_meat', 4, 2, 6, 1.05), ('s_hof', 10.5, 2, 5, 1.0), ('s_sing', 7, 3, 5.5, .95)]); blades(*N, 'X', [('v_gogi', .4, 4.3, .75, 2.8), ('v_motel', 14.1, 5, .8, 1.7), ('v_gos', 7.4, 7.2, .7, 2.1)])
W_ = (-36, -36, -23.5, -5.5); building(M, *W_, 6, 'plaster', '#8f8a7c', y0=G, skipg='Z', seed=3, sides='ZX', ac=.35, gap=2.9); shops(*W_, 'Z', ['#s_mart', 's_hard', '#s_wash']); signs(*W_, 'Z', [('s_orient', 4, 2, 5.5, .95), ('s_pool', 9.5, 3, 4.6, .9)]); blades(*W_, 'Z', [('v_gos', 12, 4.5, .75, 2.2)])
# ===== SW: 김밥집 건물 + 마당 =====
g0 = (-19, 5.5, -6.5, 18); Y1 = G + 3.6; building(M, *g0, 4, 'tile_strip', '#8a8f8c', y0=G, skipg='zxX', seed=5, solid=False, ac=.4, band=('granite', '#5f5b55')); M.col(-12.75, Y1, 11.75, 12.5, 11, 12.5); M.col(-12.75, G, 15.6, 12.5, 3.6, 4.8); M.solid.append((-19, -6.5, G, Y1, 13.2, 18)); M.solid.append((-19, -6.5, Y1, G + 13, 5.5, 18))
SH = ('plaster', '#a9a294'); ex = ('tile_strip', '#8a8f8c')
M.wall(-6.6, 13.2, -6.6, 5.5, G, 3.6, .2, 'granite', '#77726a', holes=[(.5, 1.9, .55, 2.55), (2.2, 1.8, .55, 2.55), (4.2, 1.0, 0, 2.12), (5.9, 1.4, .55, 2.55)], inner=SH); M.wall(-6.5, 5.6, -19, 5.6, G, 3.6, .2, 'granite', '#77726a', holes=[(.9, 2.2, .55, 2.55), (3.4, 2.2, .55, 2.55), (8.6, 1.4, 1.3, 2.3)], inner=SH); M.wall(-18.9, 5.5, -18.9, 13.2, G, 3.6, .2, *ex, holes=[(4.5, 1.0, 0, 2.1), (1.5, 1.3, 1.3, 2.3)], inner=SH)
M.quad((-6.5, G, 13.2), (0, 0, 4.8), (0, 3.6, 0), *ex) if False else shops(-19, 13.2, -6.5, 18, 'X', ['#s_hair']); M.quad((-19, G, 13.2), (0, 0, 4.8), (0, 3.6, 0), *ex)
box_sign(M, 's_gimbap', -6.35, G + 2.72, 9.4, 6.6, .9, PI / 2); box_sign(M, 's_gimbap', -10.3, G + 2.72, 5.35, 5.6, .86, PI); signs(*g0, 'X', [('s_estate', 3.6, 2, 5, .95), ('s_hair', 9.2, 2, 5, .95), ('s_tkd', 6.2, 3, 6, 1)]); signs(*g0, 'z', [('s_eng', 4, 2, 5.6, .95), ('s_hof', 9.4, 3, 4.6, .9)]); blades(*g0, 'X', [('v_hair', .4, 4.4, .75, 2.2), ('v_hak', 12.1, 4.6, .75, 2.8)]); blades(*g0, 'z', [('v_gogi', .4, 4.5, .75, 2.8)])
M.quad((-18.8, G + .012, 13.1), (12.1, 0, 0), (0, 0, -7.4), 'tile_check', '#8d8a80'); M.quad((-18.8, G + 2.95, 5.7), (12.1, 0, 0), (0, 0, 7.4), 'plaster', '#b9b6ac'); M.quad((-6.7, G, 13.19), (-12.1, 0, 0), (0, 3, 0), 'tile_strip', '#b3ae9c') ; M.col(-12.75, G + 2.95, 9.4, 12.3, .65, 7.5)
M.wall(-13.8, 13.2, -13.8, 5.7, G, 2.95, .12, *SH, holes=[(1.2, 1.0, 0, 2.1), (3.2, 2.4, 1.05, 2.05)], inner=SH)
def table(x, z, y=G, w=1.1, d=.7, c='#8a6a48'): M.box(x, y + .7, z, w, .04, d, 'laminate', c, col=False, lm=.6); [M.box(x + a, y, z + b, .05, .7, .05, 'metal', '#3a3b3c', col=False, lm=.2) for a in (-w / 2 + .08, w / 2 - .08) for b in (-d / 2 + .08, d / 2 - .08)]; M.col(x, y + .55, z, w, .2, d, 'wood')
def chair(x, z, a, y=G, c='#8c2f26'):
    with M.at(x, y, z, a): M.box(0, .42, 0, .4, .05, .4, 'plaster', c, col=False, lm=.3); M.box(0, .5, -.19, .38, .36, .04, 'plaster', c, col=False, lm=.3); [M.box(p, 0, q, .03, .42, .03, 'metal', '#77797a', col=False, lm=.1) for p in (-.17, .17) for q in (-.17, .17)]
for x, z in ((-8.3, 7.0), (-8.3, 11.6), (-11, 7.0), (-11, 9.6), (-11, 12.1)): table(x, z); chair(x - .28, z + .6, PI + .2); chair(x + .3, z - .62, r.uniform(-.4, .4))
M.box(-13.2, G, 9.0, .5, 1.02, 2.6, 'laminate', '#77624a', lm=.5); M.prop('CashRegister_01', -13.2, G + 1.02, 8.1, PI / 2, .6, col=False); M.panel('menu', -13.72, G + 1.95 + .14, 11.9, 1.9, .84, PI / 2, depth=.03); M.panel('n_evac', -9, G + 1.7, 13.17, 2.4, .45, PI)
M.box(-16.5, G, 12.75, 4.2, .9, .65, 'metal', '#8f9293', lm=.5); M.box(-16.5, G + 1.9, 12.9, 4, .05, .35, 'metal', '#8f9293', col=False); M.box(-18.3, G, 8.1, .9, 1.9, .8, 'metal', '#a7aaa9', lm=.5); M.box(-15.2, G, 6.2, 2.2, .9, .6, 'metal', '#8f9293', lm=.5); M.panel('g_food', -16.5, G + 1.95, 13.08, 2.4, .7, PI); M.prop('small_lpg_tank', -18.4, G, 6.3, .4)
M.lamp(-9.5, G + 2.94, 8, 1.2, .12, 8); M.lamp(-11.5, G + 2.94, 11.2, 1.2, .12, 5); M.lamp(-16.3, G + 2.94, 9.4, 1.2, .12, 8)
SW1 = (-36, 5.5, -22.5, 20); building(M, *SW1, 5, 'concrete_stain', '#8c877c', y0=G, skipg='z', seed=6, sides='zXZ', ac=.4); shops(*SW1, 'z', ['s_wash', '#s_phone', '#s_cafe', 's_fish']); signs(*SW1, 'z', [('s_tkd', 4, 2, 5.4, .95), ('s_sing', 10, 2, 4.8, .9), ('s_dent', 8, 3, 5, .9)]); blades(*SW1, 'z', [('v_motel', .5, 4.6, .8, 1.7)])
SW2 = (-36, 20, -24, 36); building(M, *SW2, 3, 'brick', '#76604f', y0=G, seed=7, sides='X', ac=.3); SW3 = (-24, 27, -6.5, 36); building(M, *SW3, 3, 'plaster', '#98917f', y0=G, skipg='X', seed=8, sides='zX', ac=.5); shops(*SW3, 'X', ['#s_chick', 's_meat']); signs(*SW3, 'X', [('s_hof', 4.5, 2, 5.5, 1)]); blades(*SW3, 'X', [('v_gos', 8.5, 4.2, .75, 2.2)])
# 마당: 낮은 담, 천막, 평상, 비닐 의자
M.box(-6.62, G, 19.1, .24, 1.1, 2.2, 'brick', '#77604f'); M.box(-6.62, G, 25.9, .24, 1.1, 2.2, 'brick', '#77604f')
for a, b in ((-12.6, 18.9), (-12.6, 20.1), (-9.4, 18.9), (-9.4, 20.1)): M.box(a, G, b, .05, 2.3, .05, 'metal', '#8b8d8e', col=True, lm=.2)
M.quad((-12.8, G + 2.3, 20.3), (3.6, 0, 0), (0, .45, -.9), 'plaster', '#7c3b2c', double=True); M.quad((-9.2, G + 2.3, 18.7), (-3.6, 0, 0), (0, .45, .9), 'plaster', '#7c3b2c', double=True); table(-11, 19.5, c='#9a9c9a')
for x, z, a in ((-12, 19.4, 1.4), (-10, 19.7, -1.6), (-8.4, 25.4, .6), (-11, 25.8, 2.2)): M.prop('plastic_monobloc_chair_01', x, G, z, a)

# ===== SE: 광장, 동쪽 4층, 남쪽 6층 =====
E1 = (22, 5.5, 32.5, 20); building(M, *E1, 4, 'facade_tile', '#7e8488', y0=G, skipg='zx', seed=9, ac=.3); shops(*E1, 'x', ['s_mart', '#s_fish', 's_phone', '#s_estate']); shops(*E1, 'z', ['s_chick', '#s_eye', 's_cafe']); signs(*E1, 'x', [('s_eng', 4, 2, 5.6, 1), ('s_dent', 10.5, 2, 5, .95), ('s_orient', 7, 3, 6, .95)]); signs(*E1, 'z', [('s_gukbap', 5, 2, 5, .95)]); blades(*E1, 'x', [('v_gos', .4, 4.4, .75, 2.2), ('v_hos', 14.1, 4.4, .75, 2.8)])
S1 = (6.5, 24, 22, 36); building(M, *S1, 6, 'concrete', '#8b8880', y0=G, skipg='x', seed=10, sides='zx', ac=.35); shops(*S1, 'x', ['s_fish', '#s_meat', 's_hof']); signs(*S1, 'x', [('s_pool', 4, 2, 5, .95), ('s_sing', 4, 3, 5.4, .95), ('s_tkd', 9, 2, 4, .9)]); signs(*S1, 'z', [('s_eng', 5, 3, 6.4, 1.1), ('s_dent', 11, 4, 5.5, 1)]); blades(*S1, 'x', [('v_sing', .4, 4.2, .75, 3.2), ('v_hak', .4, 8.2, .75, 2.8), ('v_hair', 11.6, 4.6, .75, 2.2)])
S2 = (22, 24, 36, 36); building(M, *S2, 4, 'brick', '#6d5b50', y0=G, seed=11, sides='z', ac=.4)
M.quad((6.5, G + .005, 20), (15.5, 0, 0), (0, 0, -14.5), 'granite', '#7f7c75', lm=.01) if False else None
# 지하보도 들머리 A: 낮은 벽 + 지붕
def entrance(x0, z0, x1, z1, op):
    """땅에 난 구멍 둘레 벽(op = 열린 쪽)"""
    t = .2; k = dict(mat='granite', color='#8a867e')
    for s, a in (('x', (x0 - t / 2, (z0 + z1) / 2, t, z1 - z0 + 2 * t)), ('X', (x1 + t / 2, (z0 + z1) / 2, t, z1 - z0 + 2 * t)), ('z', ((x0 + x1) / 2, z0 - t / 2, x1 - x0, t)), ('Z', ((x0 + x1) / 2, z1 + t / 2, x1 - x0, t))):
        if s != op: M.box(a[0], G, a[1], a[2], .95, a[3], **k)
    cx, cz = (x0 + x1) / 2, (z0 + z1) / 2; w, d = x1 - x0 + .4, z1 - z0 + .4
    for a in (x0 - .1, x1 + .1):
        for b in (z0 + .1, cz, z1 - .1): M.box(a, G + .95, b, .09, 1.75, .09, 'metal', '#565b5f', lm=.3)
    M.box(cx, G + 2.7, cz, w + .7, .14, d + .7, 'metal', '#6a6f73', col=False, lm=.5); M.col(cx, G + 2.7, cz, w + .7, .14, d + .7, 'metal')
entrance(9.5, 9, 12.5, 15.72, 'z'); M.stairs(11, FL, 15.72, '-z', 24, 3, 'granite', '#85817a', rise=(G - FL) / 24, nose=('metal', '#b89a3a')); entrance(-20.72, 20.5, -14, 23.5, 'x'); M.stairs(-14, FL, 22, '-x', 24, 3, 'granite', '#85817a', rise=(G - FL) / 24, nose=('metal', '#b89a3a'))
TW = ('tile_strip', '#a3a092'); TC = -1.3
def tw(x0, z0, x1, z1, y0=FL, y1=TC): L = math.hypot(x1 - x0, z1 - z0); M.quad((x0, y0, z0), (x1 - x0, 0, z1 - z0), (0, .9, 0), 'granite', '#6b6862'); M.quad((x0, y0 + .9, z0), (x1 - x0, 0, z1 - z0), (0, y1 - y0 - .9, 0), *TW)
tw(6.5, 20.5, 6.5, 15.72); tw(6.5, 15.72, 9.5, 15.72); tw(12.5, 15.72, 14.5, 15.72); tw(14.5, 15.72, 14.5, 24); tw(14.5, 24, 6.5, 24); tw(6.5, 24, 6.5, 23.5); tw(6.5, 23.5, -14, 23.5); tw(-14, 20.5, 6.5, 20.5)
for a, b, c, e in ((9.5, 15.72, 9.5, 9), (12.5, 9, 12.5, 15.72), (-20.72, 20.5, -14, 20.5), (-14, 23.5, -20.72, 23.5)): tw(a, b, c, e, FL, G)
for a, b, c, e in TUN: M.quad((a, FL + .004, e), (c - a, 0, 0), (0, 0, b - e), 'granite', '#7d7a70'); M.quad((a, TC, b), (c - a, 0, 0), (0, 0, e - b), 'plaster', '#a5a39a')
M.quad((9.5, TC, 15.72), (3, 0, 0), (0, G - TC, 0), *TW) ; M.quad((-14, TC, 23.5), (0, 0, -3), (0, G - TC, 0), *TW)
for x in (-11, -5, 1): M.lamp(x, TC - .05, 22, 1.2, .16, 7 if x != -5 else 2.5)
M.lamp(10.5, TC - .05, 18.5, 1.2, .16, 8); M.lamp(10.5, TC - .05, 22.5, 1.2, .16, 4)
for x in (8.8, 12.2): M.cyl(x, FL, 20.4, .28, 2.7, 'granite', '#77736b')
M.panel('n_arrow', 4.5, TC - .62, 20.6, 2.2, .5, 0, depth=.1); M.panel('n_evac', -3, FL + 1.0, 23.47, 3.6, .68, PI); M.panel('menu', 2.5, FL + 1, 20.53, 2, 1, 0); M.panel('n_sub', 14.46, FL + 1.1, 20, 1.5, 1.5, -PI / 2); box_sign(M, 'n_sub', 9.35, G + 2.2 + .7, 8.9, 1.1, 1.1, PI, .1); box_sign(M, 'n_sub', -20.9, G + 2.9, 20.4, 1.1, 1.1, -PI / 2, .1)
M.decal('d_spore', 1, FL, 22.6, 2.6, 2.6); M.decal('d_dirt', 12, FL, 22, 4, 4); M.decal('d_lit', -8, FL, 21.5, 1.8, 1.8); M.prop('cardboard_box_01', 13.9, FL, 23.3, .5); M.prop('cardboard_box_01', 13.9, FL, 22.6, .2); M.prop('trashbag', 7, FL, 16.3, 1)
for x, z, s in ((8, 7.3, 1), (16.5, 8, 2), (19.8, 11.5, 3), (16.5, 15.5, 4), (4.3, -14, 5), (4.3, -25, 6), (-4.3, 16, 7), (-4.3, 27.5, 8), (4.3, 31, 9)):
    M.box(x, G - .02, z, 1.1, .05, 1.1, 'rust', '#4d443c', col=False); M.box(x, G, z, .9, .035, .9, 'dirt', col=False); tree(M, x, z, 5.4, s)
def bench(x, z, a):
    with M.at(x, G, z, a): [M.box(0, .42, -.16 + i * .16, 1.6, .035, .13, 'wood', '#77634c', col=False, lm=.4) for i in range(3)]; [M.box(0, .58 + i * .15, -.26 - i * .03, 1.6, .12, .03, 'wood', '#77634c', col=False, lm=.4) for i in range(2)]; [M.box(q, 0, -.03, .06, .42, .45, 'metal', '#35373a', col=False, lm=.3) for q in (-.65, .65)]; M.col(0, 0, -.05, 1.6, .5, .5, 'wood')
bench(17.5, 11.5, -PI / 2); bench(14.5, 18.6, PI); bench(8, 13, PI / 2); M.prop('korean_public_payphone_01', 20.9, G + .75, 17.6, -PI / 2, 1.0, col=False); M.box(20.95, G, 17.6, .6, .75, .5, 'metal', '#5a6a70'); M.box(21.2, G, 17.6, .05, 2.2, 1.0, 'metal', '#5a6a70'); M.box(20.8, G + 2.2, 17.6, .9, .06, 1.1, 'metal', '#5a6a70', col=False)

# ===== NE: 약국·PC방 건물(2층 + 옥상) + 주차장 =====
F1, F2, RF = G, 3.65, 7.15; EX = ('brick', '#80604e'); IN = ('plaster', '#a8a498'); X0, X1, Z0, Z1 = 6.5, 20, -19, -5.5; t = .2
pane = ('granite', '#6a665f')
M.wall(X0 + .1, Z1, X0 + .1, -13.5, F1, 3.3, t, 'granite', '#6e6a62', holes=[(.5, 2.2, .5, 2.6), (3.5, 1.0, 0, 2.12), (4.7, 2.6, .5, 2.6)], inner=IN); M.wall(X0 + .1, -13.5, X0 + .1, Z0, F1, 3.3, t, *EX, holes=[(2, 1.4, 1.2, 2.3)], inner=IN)
M.wall(X1, Z1 - .1, X0, Z1 - .1, F1, 3.3, t, 'granite', '#6e6a62', holes=[(5, 1.0, 0, 2.12), (8.0, 2.2, .5, 2.6), (10.7, 2.2, .5, 2.6)], inner=IN); M.wall(X0, Z0 + .1, X1, Z0 + .1, F1, 3.3, t, *EX, holes=[(3.5, 1.0, 0, 2.1), (8, 1.2, 1.3, 2.3)], inner=IN); M.wall(X1 - .1, Z0, X1 - .1, Z1, F1, 3.3, t, *EX, holes=[(9.0, 3.0, 0, 2.6)], inner=IN)
M.wall(12.9, Z0 + .2, 12.9, Z1 - .2, F1, 3.3, .15, *IN, holes=[(3.8, 1.0, 0, 2.1)], inner=IN); M.wall(16.3, Z0 + .2, 16.3, Z1 - .2, F1, 3.3, .15, *IN, holes=[(3.8, 1.0, 0, 2.1)], inner=IN); M.wall(X0 + .2, -13.5, 12.83, -13.5, F1, 3.3, .15, *IN, holes=[(3.3, 1.0, 0, 2.1)], inner=IN)
for a, b, c, e, m in ((X0 + .2, -13.5, 13, Z1 - .2, ('tile_check', '#a09e96')), (X0 + .2, Z0 + .2, 13, -13.5, ('concrete_floor', None)), (13, Z0 + .2, 16.3, Z1 - .2, ('granite', '#85817a')), (16.3, Z0 + .2, X1 - .2, Z1 - .2, ('concrete_floor', None))): M.quad((a, F1 + .01, e), (c - a, 0, 0), (0, 0, b - e), m[0], m[1])
def slab(y, th, holes, top, tc, bot='plaster', bc='#b9b6ac', z0=Z0, z1=Z1, x0=X0, x1=X1):
    for a, b, w, h in minus(x1 - x0, z1 - z0, [(p - x0, q - z0, s - p, v - q) for p, q, s, v in holes]):
        M.quad((x0 + a, y, z0 + b + h), (w, 0, 0), (0, 0, -h), top, tc); M.quad((x0 + a, y - th, z0 + b), (w, 0, 0), (0, 0, h), bot, bc); M.col(x0 + a + w / 2, y - th, z0 + b + h / 2, w, th, h, M._surf(top)); M.solid.append((x0 + a, x0 + a + w, y - th, y, z0 + b, z0 + b + h))
    for p, q, s, v in holes:
        for o, u in (((p, y - th, v), (0, 0, q - v)), ((s, y - th, q), (0, 0, v - q)), ((p, y - th, q), (s - p, 0, 0)), ((s, y - th, v), (p - s, 0, 0))): M.quad(o, u, (0, th, 0), 'concrete', '#8c8a84', lm=.4)
A, Bh = (13.1, -13.1, 14.6, -7.5), (14.75, -13.1, 16.2, -7.5)      # 오르는 계단 두 줄
slab(F2, .2, [A], 'laminate', '#6c6a66'); slab(RF, .2, [Bh], 'roof', '#4d6a58')
M.stairs(13.85, F1, -7.5, '-z', 20, 1.5, 'granite', '#85817a', rise=.175, nose=('metal', '#8d8b84')); M.stairs(15.47, F2, -13.1, '+z', 20, 1.45, 'granite', '#85817a', rise=.175, nose=('metal', '#8d8b84'))
M.rail([(14.68, F2, -13.0), (14.68, F2, -7.5)], .95, '#5c5f60', kick=False, mid=2); M.rail([(13.15, F2, -7.45), (14.68, F2, -7.45)], .95, '#5c5f60', kick=False, mid=2)
# 2층 벽
wz = dict(inner=IN); M.wall(X0 + .1, Z1, X0 + .1, Z0, F2, 3.3, t, *EX, holes=[(.8 + i * 2.55, 1.9, .9, 2.4) for i in range(5)], **wz); M.wall(X1, Z1 - .1, X0, Z1 - .1, F2, 3.3, t, *EX, holes=[(.9, 1.9, .9, 2.4), (4.6, 1.2, .9, 2.4), (7.9, 1.9, .9, 2.4), (10.7, 1.9, .9, 2.4)], **wz); M.wall(X0, Z0 + .1, X1, Z0 + .1, F2, 3.3, t, *EX, holes=[(1.5, 1.9, .9, 2.4), (5.6, 1.9, .9, 2.4)], **wz); M.wall(X1 - .1, Z0, X1 - .1, Z1, F2, 3.3, t, *EX, holes=[(2, 1.0, 0, 2.1), (7, 1.9, .9, 2.4)], **wz)
M.wall(12.9, -14.6, 12.9, Z1 - .2, F2, 3.3, .15, *IN, inner=('plaster', '#6b7280')); M.wall(16.3, -14.6, 16.3, Z1 - .2, F2, 3.3, .15, 'plaster', '#6b7280', inner=IN); M.wall(12.9, -14.6, 16.3, -14.6, F2, 3.3, .15, *IN, holes=[(.1, 1.0, 0, 2.1)], inner=('plaster', '#6b7280'))
for s in 'xzZX':     # 층 사이 띠
    x, z, a, L = side(X0, Z0, X1, Z1, s)
    with M.at(x, 0, z, a): M.quad((0, F1 + 3.3, 0), (L, 0, 0), (0, .2, 0), 'concrete', '#85827a'); M.quad((0, F2 + 3.3, 0), (L, 0, 0), (0, .2, 0), 'concrete', '#85827a'); M.quad((0, RF, 0), (L, 0, 0), (0, .95, 0), *EX); M.quad((L - t, RF, -t), (2 * t - L, 0, 0), (0, .95, 0), 'concrete_stain', '#8c8a80', lm=.5); M.quad((0, RF + .95, .03), (L, 0, 0), (0, 0, -t - .03), 'concrete', '#85827a', lm=.4)
for a, b, c, e in ((X0 + .1, (Z0 + Z1) / 2, .2, 13.5), (X1 - .1, (Z0 + Z1) / 2, .2, 13.5), (13.25, Z0 + .1, 13.5, .2), (13.25, Z1 - .1, 13.5, .2)): M.col(a, RF, b, c, .95, e)
# 옥탑(계단 지붕)
M.wall(12.9, -13.4, 12.9, -5.9, RF, 2.5, .15, 'plaster', '#9a968a', holes=[(6.4, 1.0, 0, 2.1)], inner=IN, caps='se'); M.wall(16.3, -5.9, 16.3, -13.4, RF, 2.5, .15, 'plaster', '#9a968a', inner=IN, caps='se'); M.wall(16.37, -5.91, 12.83, -5.91, RF, 2.5, .15, 'plaster', '#9a968a', inner=IN); M.wall(12.83, -13.32, 16.37, -13.32, RF, 2.5, .15, 'plaster', '#9a968a', inner=IN)
M.box(14.65, RF + 2.5, -9.65, 3.9, .15, 7.9, 'concrete', '#85827a', skip=''); M.rail([(14.68, RF, -13.1), (14.68, RF, -7.5)], .95, '#5c5f60', kick=False, mid=2)
# 문
GL = (.14, .1, .86, .9)
door_part(M, 'd_glass', 1.0, 2.1, 'metal', '#8b8f8e', glass=GL); door_part(M, 'd_hall', 1.0, 2.1, 'metal', '#55595b', glass=(.16, .35, .84, .9)); door_part(M, 'd_steel', 1.0, 2.08, 'metal', '#6d7f84'); door_part(M, 'd_steel2', 1.0, 2.08, 'metal', '#77705f'); shutter_part(M, 'd_shut', 3.0, 2.6); door_part(M, 'd_wood', 1.0, 2.08, 'wood', '#6b5846')
def dr(part, x, z, yaw, y, w, name, open=0, dir=1, h=2.08, kind='swing', surf='metal', fr=True):
    M.door(part, x, y, z, yaw, w, h, .05, kind, open, name, surf); M.J['doors'][-1]['dir'] = dir
    if fr: frame(M, x, y, z, yaw, w, h)
dr('d_glass', X0 + .1, -9, PI / 2, F1, 1.0, '약국 문', open=1, dir=-1); dr('d_steel', 10, Z0 + .1, 0, F1, 1.0, '약국 뒷문', dir=1); dr('d_steel', 10, -13.5, 0, F1, 1.0, '조제실 문', open=1); dr('d_hall', 14, Z1 - .1, 0, F1, 1.0, '계단 문', open=1, dir=1); dr('d_steel', 12.9, -14, PI / 2, F1, 1.0, '창고 쪽 문'); dr('d_steel', 16.3, -14, PI / 2, F1, 1.0, '차고 문', open=1); dr('d_shut', X1 - .1, -7, PI / 2, F1, 3.0, '차고 셔터', h=2.6, kind='shutter')
dr('d_hall' if False else 'd_steel2', 13, -14.6, 0, F2, 1.0, 'PC방 문', open=1, dir=1); dr('d_steel2', X1 - .1, -16, PI / 2, F2, 1.0, '비상구', dir=1); dr('d_steel2', 12.9, -6, PI / 2, RF, 1.0, '옥상 문', open=0, dir=-1); M.J['doors'][-1]['ang'] = 1.52   # 계단실 벽에 닿기 전에 멈춤

dr('d_glass', -6.6, 9, PI / 2, G, 1.0, '김밥집 문', open=1, dir=-1); dr('d_steel', -18.9, 11.0, PI / 2, G, 1.0, '주방 뒷문', dir=1); dr('d_wood', -13.8, 12, PI / 2, G, 1.0, '주방 문', open=1)
# 깨지는 유리
def panes(name, w, h):
    with M.part(name): M.quad((-w / 2, 0, 0), (w, 0, 0), (0, h, 0), 'glass', '#cfdcda'); [M.box(q, 0, 0, .05, h, .05, 'metal', '#77797a', col=False) for q in (-w / 2 + .025, w / 2 - .025)]; [M.box(0, q, 0, w, .05, .05, 'metal', '#77797a', col=False) for q in (0, h - .05)]
def glass(x, y, z, yaw, w, h, broken=False):
    n = f'gl_{w}_{h}'
    if n not in M.parts: panes(n, w, h)
    if not broken: M.breakable('glass', n, x, y, z, yaw, [(0, 0, 0, w, h, .05)], hp=12, r=max(w, h) * .5, cy=h / 2, stay=True)
for z, w in ((-7.1, 2.2), (-11.5, 2.6)): glass(X0 + .1, F1 + .5, z, -PI / 2, w, 2.1, z == -11.5)
for x in (20 - 9.1, 20 - 11.8): glass(x, F1 + .5, Z1 - .1, 0, 2.2, 2.1)
for i in range(5): glass(X0 + .1, F2 + .9, Z1 - .8 - i * 2.55 - .95, -PI / 2, 1.9, 1.5, i == 2)
for x, w in ((18.15, 1.9), (14.8, 1.2), (11.15, 1.9), (8.35, 1.9)): glass(x, F2 + .9, Z1 - .1, 0, w, 1.5)
for x in (8.95, 13.05): glass(x, F2 + .9, Z0 + .1, PI, 1.9, 1.5)
glass(X1 - .1, F2 + .9, -11.05, PI / 2, 1.9, 1.5)
for z, w in ((11.75, 1.9), (10.1, 1.8), (6.6, 1.4)): glass(-6.6, G + .55, z, PI / 2, w, 2.0, z == 10.1)
for x in (-8.5, -11.0): glass(x, G + .55, 5.6, PI, 2.2, 2.0)
# 약국 안
def shelf(x, z, a, w=1.8, h=1.7, y=F1, im='g_med', d=.35, both=True):
    with M.at(x, y, z, a): M.box(0, 0, 0, w, h, d, 'metal', '#a2a49f', lm=.3, skip='zZ' if both else 'Z'); M.quad((-w / 2, 0, d / 2), (w, 0, 0), (0, h, 0), 'img:' + im, lm=.5); (M.quad((w / 2, 0, -d / 2), (-w, 0, 0), (0, h, 0), 'img:' + im, lm=.5) if both else None)
shelf(9.6, -7.4, PI / 2); shelf(9.6, -9.9, PI / 2); shelf(12.72, -7.6, -PI / 2, 3.0, 2.1, both=False); shelf(7.8, -13.2, 0, 1.8, 1.9, both=False); M.box(11.6, F1, -11.6, .5, 1.0, 2.6, 'laminate', '#9a958a', lm=.5); M.prop('CashRegister_01', 11.6, F1 + 1.0, -11, -PI / 2, .55, col=False); shelf(12.72, -11.8, -PI / 2, 2.4, 2.1, both=False)
M.panel('n_notice', 8.9, F1 + 1.3, -13.41, .42, .56); M.prop('cardboard_box_01', 8.2, F1, -15, .3); M.prop('cardboard_box_01', 8.2, F1 + .35, -15, .1, .9); M.prop('steel_frame_shelves_03', 7.25, F1, -16.9, PI / 2, .85); M.prop('worn_metal_rack', 12.5, F1, -17.2, PI / 2)
M.lamp(8.2, F1 + 3.28, -8.5, 1.2, .14, 9); M.lamp(11.2, F1 + 3.28, -10, 1.2, .14, 9); M.lamp(9.8, F1 + 3.28, -16, 1.2, .14, 5); M.lamp(14.6, F1 + 3.28, -16.5, 1.2, .14, 6); M.lamp(18.2, F1 + 3.28, -12, 1.2, .14, 7)
M.prop('worn_metal_rack', 17.2, F1, -6.3, 0); M.prop('hand_truck', 19.2, F1, -6.6, -.6); M.prop('portable_generator', 17.2, F1, -18, .3); M.prop('tool_cart', 19, F1, -17.6, PI / 2)
# PC방
def scr(k):
    im = Image.new('RGB', (64, 40), (12, 14, 18)); q = ImageDraw.Draw(im)
    if k: q.rectangle((3, 3, 60, 36), fill=(26, 40, 74)); text(q, '연결 끊김', (8, 12, 56, 28), (190, 200, 220))
    return im
M.image('scr0', scr(0)); M.image('scr1', scr(1)); M.image('kbd', grime(Image.fromarray(np.kron((np.random.default_rng(3).random((5, 16)) > .1) * 26 + 22, np.ones((6, 6))).astype('u1')).convert('RGB'), .2, 3))
def pcrow(x, z, n, a):
    with M.at(x, F2, z, a):
        L = n * .95; M.box(0, .7, 0, L, .04, .7, 'laminate', '#3b3936', col=False, lm=.5); M.box(0, .74, -.33, L, .42, .03, 'laminate', '#45423e', col=False, lm=.3); M.col(0, 0, 0, L, 1.16, .7, 'wood')
        for i in range(n + 1): M.box(-L / 2 + i * .95, 0, 0, .03, 1.15 if i % 2 == 0 else .7, .68, 'laminate', '#45423e', col=False, lm=.2)
        for i in range(n):
            q = -L / 2 + .475 + i * .95; M.box(q, .74, -.1, .2, .02, .16, 'metal', '#1c1d1f', col=False, lm=.1); M.box(q, .86, -.14, .58, .35, .03, 'metal', '#1a1b1d', col=False, lm=.1, skip='Z'); M.box(q, .76, -.14, .05, .12, .03, 'metal', '#1c1d1f', col=False, lm=.1); M.quad((q - .28, .875, -.124), (.56, 0, 0), (0, .32, 0), f'gloss:scr{int((i * 7 + n) % 5 == 0)}', lm=.2); M.quad((q - .22, .748, .28), (.44, 0, 0), (0, 0, -.15), 'img:kbd', lm=.2); M.box(q + .33, 0, -.05, .18, .42, .42, 'metal', '#232427', col=False, lm=.1)
            if (i * 3 + n) % 4: gchair(q + r.uniform(-.1, .1), .72 + r.uniform(0, .25), PI + r.uniform(-.7, .7))
def gchair(x, z, a):
    with M.at(x, 0, z, a): M.cyl(0, .08, 0, .03, .34, 'metal', '#2a2b2d', n=6, col=False, cap='', lm=.1); [M.box(0, .04, 0, .56, .04, .05, 'metal', '#2a2b2d', col=False, yaw=q, lm=.1) for q in (0, 1.05, 2.1)]; M.box(0, .42, 0, .5, .09, .48, 'plaster', '#2c2b2b', col=False, lm=.2); M.box(0, .52, -.22, .46, .68, .08, 'plaster', '#35302e', col=False, lm=.2); M.box(0, .56, -.175, .12, .6, .012, 'plaster', '#7a2c24', col=False, lm=.1, lod=1)
pcrow(8.0, -8.2, 4, PI / 2); pcrow(8.0, -14.3, 4, PI / 2); pcrow(11.0, -8.6, 4, PI / 2); pcrow(11.0, -12.9, 3, PI / 2); pcrow(18.9, -8.2, 4, -PI / 2)
M.box(17.6, F2, -14.2, 2.2, 1.05, .6, 'laminate', '#5b5148'); M.prop('CashRegister_01', 17.2, F2 + 1.05, -14.2, PI, .55, col=False); shelf(18.9, -12.3, -PI / 2, 1.6, 1.9, F2, 'g_food', both=False); M.panel('s_pc', 15.5, F2 + 2.3, -14.51, 2.4, .6, PI) if False else M.panel('s_pc', 11.5, F2 + 2.35, Z0 + .21, 2.6, .58)
M.lamp(9.5, F2 + 3.28, -9, 1.2, .14, 6); M.lamp(9.5, F2 + 3.28, -15, 1.2, .14, 6); M.lamp(18, F2 + 3.28, -10, 1.2, .14, 6); M.lamp(16.5, F2 + 3.28, -16.8, 1.2, .14, 6)
# 간판: 약국·PC방
box_sign(M, 's_pharm', X0 - .13, F1 + 2.72, -9.5, 7.4, .9, -PI / 2); box_sign(M, 's_pharm', 10, F1 + 2.72, Z1 + .13, 5.4, .86); box_sign(M, 's_pc', X0 - .13, F2 + 2.55, -9.6, 6, .95, -PI / 2); box_sign(M, 's_pc', 9.8, F2 + 2.55, Z1 + .13, 5.6, .95); blades(X0, Z0, X1, Z1, 'x', [('v_pharm', 13.1, 3.5, .8, .95), ('v_pc', .4, 4.0, .75, 2.9)]); blades(X0, Z0, X1, Z1, 'Z', [('v_pc', 13.1, 3.9, .75, 2.9)]); box_sign(M, 's_hard', 18, F1 + 2.72, Z1 + .13, 3.4, .8)
# 비상 철계단(주차장 쪽)
M.box(20.75, F2 - .1, -17.3, 1.5, .08, 2.2, 'checker', '#6d6f6e', surf='metal'); [M.box(a, F1, b, .09, F2 - .1 - F1, .09, 'metal', '#5a5e60', lm=.3) for a, b in ((21.4, -18.3), (21.4, -16.3))]; M.stairs(20.5, F1, -10.6, '-z', 20, 1.0, 'checker', '#6d6f6e', rise=.175, solid=False, surf='metal'); M.rail([(21.42, F2 - .02, -16.2), (21.42, F2 - .02, -18.35), (20.05, F2 - .02, -18.35)], 1.0, '#8d7a3a')
for i in range(6): z = -10.6 - i * .93 - .3; M.box(21.04, F1 + i * .583 + .1, z, .035, 1.1, .035, 'metal', '#8d7a3a', col=False, lm=.2)
M.pipe([(21.04, F1 + 1.05, -10.7), (21.04, F2 + 1.0, -16.2)], .021, 'metal', '#8d7a3a', n=6); [M.col(21.06, F1 + i * .583, -10.6 - (i + .5) * .933, .05, 1.5, .933, 'metal') for i in range(6)]
# 옥상
M.cyl(18.2, RF + .35, -16.8, .95, 1.7, 'plaster', '#8a7d3a', r2=.85); M.box(18.2, RF, -16.8, 1.9, .35, 1.9, 'concrete'); M.cyl(18.2, RF + 2.05, -16.8, .32, .12, 'plaster', '#8a7d3a', col=False)
for x, z, a in ((8.2, -17.6, 0), (9.6, -17.6, 0), (11, -17.6, 0), (7.2, -12, PI / 2)): aircon(M, x, RF + .25, z, seed=3, hose=False); M.box(x, RF, z, .8 if a == 0 else .5, .25, .3, 'concrete', col=False); M.col(x, RF, z, .9, .9, .4, 'metal')
for x0_ in (7.6, 11.6): M.pipe([(x0_, RF, -15.2), (x0_, RF + 1.9, -15.2)], .03, 'metal', '#8b8d8e', col=True)
[M.wire((7.6, RF + 1.85 - k * .1, -15.2), (11.6, RF + 1.85 - k * .1, -15.2), .12, .006, '#b5b7b5') for k in range(2)]; M.quad((8.4, RF + .85, -15.19), (1.3, 0, 0), (0, .9, 0), 'plaster', '#8c8a86', double=True); M.quad((10.0, RF + .95, -15.19), (.9, 0, 0), (0, .8, 0), 'plaster', '#5c6a78', double=True)
M.prop('plastic_crate_01', 12.2, RF, -18.1, .2); M.prop('plastic_monobloc_chair_01', 9, RF, -7.3, 2.6); M.decal('d_dirt', 10, RF, -10, 4, 4); sandbags(M, 8.4, -6.15, 0, 4, 3) if False else None
# 북동 건물과 주차장
N1 = (6.5, -36, 20, -22.5); building(M, *N1, 5, 'concrete', '#85817a', y0=G, skipg='x', seed=12, sides='xZX', ac=.45); shops(*N1, 'x', ['s_hof', '#s_orient', 's_gukbap', '#s_wash']); signs(*N1, 'x', [('s_dent', 4, 2, 5.5, 1), ('s_meat', 10, 2, 5.4, 1), ('s_eng', 7, 3, 6.4, 1)]); blades(*N1, 'x', [('v_gogi', 13.1, 4.4, .75, 2.8), ('v_pool', .4, 4.4, .75, 2.2), ('v_motel', .4, 8, .8, 1.7)])
N2 = (20, -36, 36, -30); building(M, *N2, 3, 'corrugated', '#7c8284', y0=G, seed=13, sides='Z', ac=.2, base='concrete')
ground(M, 20, -30, 36, -5.5, 'asphalt_fine', '#5d5d5c', y=G + .004, depth=.02) if False else M.quad((21.5, G + .006, -5.5), (14.5, 0, 0), (0, 0, -24.5), 'asphalt_fine', '#605f5c')
for i in range(6): M.decal('p_line', 23 + i * 2.5, G + .008, -27, .12, 5); 
for i in range(4): M.decal('p_line', 33.2, G + .008, -22 + i * 2.5 + 1.5, .12, 5, yaw=PI / 2)
M.box(28.9 + 1.55, G, -5.7, 11.1, .9, .2, 'concrete_stain', '#85827a') ; M.box(21.1, G, -5.7, 1.8, .9, .2, 'concrete_stain', '#85827a')
for x in np.arange(25.2, 36, 1.5): M.box(x, G + .9, -5.7, .05, 1.3, .05, 'metal', '#5c6b62', col=False, lm=.2)
[M.box(30.45, G + y, -5.7, 11.1, .04, .03, 'metal', '#5c6b62', col=False, lm=.2) for y in (1.5, 2.15)]; M.col(30.45, G + .9, -5.7, 11.1, 1.3, .06, 'metal')
M.box(23.4, G, -8.6, 1.5, 2.3, 1.5, 'plaster', '#8f9a8c', lm=.6); M.box(23.4, G, -9.37, .84, 2.06, .04, 'metal', '#56656c', col=False, lm=.4, solid=False); M.box(23.08, G + 1.0, -9.41, .12, .03, .05, 'metal', '#a9acab', col=False, lm=.1, solid=False); M.quad((23.62, G + 1.25, -9.393), (-.44, 0, 0), (0, .6, 0), 'gloss:win0', lm=.2); M.panel('fly2', 22.9, G + 1.1, -9.36, .34, .46, PI); M.quad((24.16, G + 1, -8.1), (0, 0, -1), (0, .95, 0), 'gloss:win3', lm=.4); M.box(23.4, G, -8.6, 1.56, .2, 1.56, 'concrete', '#6f6c66', col=False, lm=.3, solid=False); M.box(23.4, G + 2.3, -8.6, 1.9, .1, 1.9, 'metal', '#5d605f', col=False); M.quad((22.9, G + 1, -7.84), (1, 0, 0), (0, .95, 0), 'gloss:win0'); M.quad((22.64, G + 1, -9.1), (0, 0, 1), (0, .95, 0), 'gloss:win7')

# ---------- 경계: 네 길 끝을 막은 것 ----------
def fence(x0, z0, x1, z1, h=3, c=('#7d8a86', '#b0b0a8')):
    """공사장 가림막(철판) + 버팀대"""
    L = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(-(z1 - z0), x1 - x0); n = round(L / 1.2)
    with M.at(x0, 0, z0, yaw):
        for i in range(n): w = L / n; M.quad((i * w, .05, .03), (w, 0, 0), (0, h, 0), 'corrugated', c[i % 4 == 3]); M.quad(((i + 1) * w, .05, -.03), (-w, 0, 0), (0, h, 0), 'corrugated', c[i % 4 == 3], lm=.2); (M.box(i * w, 0, -.1, .06, h, .06, 'metal', '#55595a', col=False, lm=.1) if i % 2 == 0 else None)
        M.box(L / 2, h + .05, 0, L, .05, .08, 'metal', '#55595a', col=False, lm=.1); M.col(L / 2, 0, 0, L, h + 3, .2, 'metal')
fence(-6.5, -35.6, 6.5, -35.6); fence(6.5, 35.6, -6.5, 35.6); fence(35.6, -5.5, 35.6, 5.5); fence(-35.6, 5.5, -35.6, -5.5); fence(-20, -35.6, -23.5, -35.6) if False else fence(-23.5, -35.6, -20, -35.6); fence(35.6, 20, 35.6, 24); fence(35.7, 5.5, 35.7, 20) ; fence(35.7, -30, 35.7, -5.5)
for z, s in ((-33.8, 1), (33.6, -1)):
    for i in range(4): M.prop('concrete_road_barrier', -4.8 + i * 3.2 + r.uniform(-.2, .2), G if abs(-4.8 + i * 3.2) > 3.3 else 0, z + r.uniform(-.2, .2), r.uniform(-.1, .1))
M.panel('n_ban', 0, 1.6, -35.5, 6, 1.0); M.panel('n_ban', 0, 1.6, 35.5, 6, 1.0, PI); M.panel('n_ban', 35.5, 1.6, 0, 5.4, .9, -PI / 2); M.panel('n_ban', -35.5, 1.6, 0, 5.4, .9, PI / 2); M.panel('n_evac', -35.5, 2.7, 0, 5, .94, PI / 2)
for x0_, z0_, x1_, z1_, s, f, m, c in ((-20, -56, -6.5, -40, 'XZ', 5, 'concrete', '#85817a'), (6.5, -58, 20, -40, 'xZ', 7, 'facade_tile', '#8a8478'), (-7, -76, 8, -64, 'Z', 9, 'plaster', '#8c8a84'), (6.5, 40, 20, 58, 'xz', 5, 'brick', '#76604f'), (-20, 40, -6.5, 56, 'Xz', 7, 'concrete', '#85817a'), (-8, 64, 8, 76, 'z', 8, 'facade_tile', '#7e8488'), (40, -20, 58, -5.5, 'xZ', 6, 'plaster', '#8f8a7c'), (40, 5.5, 58, 20, 'xz', 7, 'concrete', '#85817a'), (66, -8, 78, 8, 'x', 9, 'facade_tile', '#8a8478'), (-58, -20, -40, -5.5, 'XZ', 7, 'facade_tile', '#7e8488'), (-58, 5.5, -40, 20, 'Xz', 5, 'brick', '#76604f'), (-78, -8, -66, 8, 'X', 8, 'concrete', '#85817a')): building(M, x0_, z0_, x1_, z1_, f, m, c, sides=s, y0=G, solid=False, seed=int(abs(x0_ * 7 + z0_)), ac=0, gap=3.4, win=(2.2, 1.7, .8))

# ---------- 자동차·길 위의 것 ----------
car(M, 1.9, -19, .18, 'suv', '#6d7276'); car(M, -2.0, -10, PI - .5, 'sedan', '#7f827e', broken=True); car(M, 1.75, 13.5, 0.05, 'van', '#b7b5ab'); car(M, -1.9, 22.5, PI + .1, 'sedan', '#4a5560'); car(M, 14.5, -1.6, PI / 2 + .07, 'sedan', '#6a2e28', broken=True); car(M, 24.5, 1.7, -PI / 2 - .15, 'van', '#7f858a'); car(M, -13.5, 1.6, -PI / 2 + .12, 'suv', '#33373a'); car(M, -26, -1.5, PI / 2, 'sedan', '#c2c0b6'); M.prop('covered_car', 25.3, G, -27, PI, lm=40); car(M, 30.2, -27, 0, 'suv', '#8d3a2c', G); car(M, 33.2, -19.2, -PI / 2, 'sedan', '#5d6a58', G); car(M, 28.6, 22, PI / 2 + .05, 'van', '#8f938f', G); car(M, 2.2, 30.5, PI + .4, 'suv', '#7b7468')
P1 = pole(M, -6.0, -19.5, 9.5, True); P2 = pole(M, 6.05, -4.6, 9.5, True, yaw=.6); P3 = pole(M, -6.0, 18.6, 9.5); P4 = pole(M, 6.05, 22.0, 9.5, True); P5 = pole(M, 21.4, 21.2, 9); P6 = pole(M, -21.2, -4.6, 9, True, yaw=1.57); P7 = pole(M, 21.3, -4.6, 9, yaw=1.57)
def run(A_, B_, sag=.45, n=6):
    for a, b in list(zip(A_, B_))[:n]: M.wire(a, b, sag * r.uniform(.8, 1.3), .011, k=6, lod=0)
run(P1, P2); run(P2, P3); run(P3, P4, n=5); run(P4, P5); run(P1, P6, n=5); run(P2, P7, n=5); run(P6, [(a - 16, b, c) for a, b, c in P6], n=4); run(P7, [(a + 16, b, c) for a, b, c in P7], n=4)
for a, b in (((-6.0, 8.6, -19.5), (-6.5, 7, -12)), ((6.05, 8.4, -4.6), (6.5, 6.8, -8)), ((6.05, 8.4, -4.6), (-6.5, 7.6, -7)), ((-6, 8.2, 18.6), (-6.5, 7.2, 12)), ((-6, 8.2, 18.6), (6.5, 7.0, 26)), ((6.05, 8.3, 22), (6.5, 6.6, 28)), ((-6, 8.6, -19.5), (6.5, 7.4, -24)), ((-20, 6, -10), (-23.5, 6.4, -12)), ((-20, 5.2, -25), (-23.5, 5.6, -23)), ((-19, 5.4, 9), (-22.5, 5.8, 11)), ((6.05, 7.9, -4.6), (22, 7, 6))): M.wire(a, b, .4, .014, k=6, lod=0); M.wire((a[0], a[1] - .25, a[2]), (b[0], b[1] - .3, b[2] + .3), .55, .02, k=6)
for x, z, a in ((5.6, -24, -PI / 2), (-5.6, -6.8, PI / 2), (5.6, 8.5, -PI / 2), (-5.6, 27, PI / 2), (15, 4.3, PI), (-28, -4.3, 0), (29, -4.3, 0)): street_light(M, x if abs(x) > 6 else math.copysign(3.9, x), z, a)
def signal(x, z, yaw):
    M.cyl(x, G, z, .09, 5.6, 'metal', '#5d6265', n=8, col=False); M.col(x, 0, z, .18, 5.7, .18, 'metal')
    with M.at(x, 0, z, yaw):
        M.pipe([(0, 5.5, 0), (0, 5.6, 3.2)], .05, 'metal', '#5d6265', n=7); M.box(0, 5.25, 2.6, .28, .34, 1.15, 'metal', '#2c2e30', col=False)
        for i, c in enumerate(('#3a1512', '#3a2c10', '#123020')):
            M.cyl(-.15, 5.42, 2.24 + i * .36, .12, .03, 'metal', c, n=12, col=False, axis='x', cap='Yy')
signal(4.1, 3.9, PI); signal(-4.1, -3.9, 0); signal(4.0, -3.9, -PI / 2); signal(-4.0, 3.9, PI / 2)
M.panel('n_evac', 0, 4.9, -17, 7.2, 1.35, depth=.03); M.panel('n_evac', 0, 4.9, -17.035, 7.2, 1.35, PI); M.wire((-6.4, 6.4, -17), (-3.6, 6.2, -17), .05); M.wire((3.6, 6.2, -17), (6.4, 6.4, -17), .05); M.panel('n_ban', 0, 5.1, 25, 7, 1.15, PI, depth=.03); M.panel('n_ban', 0, 5.1, 25.035, 7, 1.15); M.wire((-6.4, 6.4, 25), (-3.5, 6.2, 25), .05); M.wire((3.5, 6.2, 25), (6.4, 6.4, 25), .05)
for x, z in ((1.2, 5.9), (2.5, 6.3), (-.4, 6.0), (-2.7, -6.6), (8.5, -1.9), (11, 2.6), (-7, 2.2), (4.6, -33)): cone(M, x, z, G if abs(x) > 3.4 and abs(z) > 3.2 else 0)
sandbags(M, -1.6, 6.7, .05, 6, 4); sandbags(M, 7.8, 1.6, PI / 2, 5, 4); sandbags(M, -8, -1.2, PI / 2 + .1, 5, 4); sandbags(M, 15.5, 6.4, .1, 5, 3); M.prop('concrete_road_barrier_02', 2, 0, 6.9, .3); M.prop('concrete_road_barrier_02', -2.2, 0, -7.4, -.1); M.prop('concrete_road_barrier_02', 18, 0, 1.4, 1.5)
for x, z, a in ((-5.9, -14.5, 0), (-5.6, -15.1, 1), (5.9, -17.8, 2), (19.2, 23.4, 0), (18.6, 23.5, 2), (-20.4, -19, 1), (-19.6, -21.1, 2), (-22.1, 17, .4), (-5.8, 26.4, 1), (7, 23.6, 1), (20.6, -20.3, 2)): M.prop('trashbag', x, G, z, a, r.uniform(.95, 1.25))
for x, z, a in ((-19.6, 24.9, 0), (-7.3, 24.6, .7), (19.4, -19.6, .2), (-23, -32, .5), (33.2, 23.3, .2)): M.prop('cardboard_box_01', x, G, z, a, 1.2)
M.prop('utility_box_01', 6.15, G, -21, -PI / 2); M.prop('utility_box_02', -6.1, G, 4.9, PI); M.prop('utility_box_02', 21.6, G, 6.6, -PI / 2); M.prop('metal_trash_can', 8, G, -19.5 - .2, 0, cut=(-.88, .0)); M.prop('planter_box_01', -5.9, G, 7.1, PI / 2); M.prop('planter_box_01', 6.05, G, -15.4, PI / 2); ST.shrub(M, -6.05, -13.0, 2, G); M.prop('wooden_crate_02', -23, G, 25.6, .4); M.prop('wooden_crate_02', -22.9, G, 26.3, .1); M.prop('old_tyre', 21.5, G, -29.3, .4); M.prop('hand_truck', 7.4, G, 19.0, 1); M.prop('industrial_pastic_container', -18.2, G, -19, .2); M.prop('industrial_pastic_container', -18.2, G + .42, -19, .3)
def hydrant(x, z):
    M.lathe(x, G, z, [(.16, 0), (.16, .05), (.1, .06), (.1, .48), (.13, .5), (.13, .56), (.09, .62), (.05, .68), (0, .7)], 'metal', '#8a2f22', n=14)
with M.part('hydrant'):
    M.lathe(0, 0, 0, [(.17, 0), (.17, .05), (.105, .06), (.105, .5), (.135, .52), (.135, .58), (.118, .62), (.085, .665), (.045, .69), (.02, .7)], 'metal', '#6e261c', n=18); M.cyl(0, .69, 0, .026, .045, 'metal', '#3a3836', n=6, col=False, cap='Y'); M.cyl(0, .5, 0, .142, .022, 'metal', '#4a1a14', n=18, col=False, cap='Yy')
    for a, R_, y_ in ((PI / 2, .038, .41), (-PI / 2, .038, .41), (0, .052, .37)):      # 물 나오는 구멍 셋: 짧은 목 + 쇠 마개 + 가운데 볼트
        with M.at(0, y_, 0, a): M.cyl(0, 0, .108, R_ * .86, .04, 'metal', '#5a1f17', n=12, axis='z', cap='', col=False); M.cyl(0, 0, .135, R_, .026, 'metal', '#353433', n=12, axis='z', cap='Yy', col=False); M.cyl(0, 0, .152, R_ * .3, .016, 'metal', '#242424', n=5, axis='z', cap='Yy', col=False)
for x, z in ((4.0, -7.4), (-4.0, 12.4)): M.breakable('hydrant', 'hydrant', x, G, z, 0, [(0, 0, 0, .3, .73, .3)], hp=60, r=.4, cy=.4, mat='metal')
with M.part('b_red'): M.prop('Barrel_01', 0, 0, 0, col=False, color='#b09a94')
with M.part('b_blue'): M.prop('barrel_03', 0, 0, 0, col=False, color='#b0b0b0')
with M.part('b_lpg'): M.prop('small_lpg_tank', 0, 0, 0, 0, 1.5, col=False)
with M.part('b_crate'): M.prop('wooden_crate_02', 0, 0, 0, 0, 1.25, col=False)
for x, z, y in ((7.2, -24 + 2.6, G), (20.9, -14, G), (34.6, -12.2, G), (-20.5, -33, G), (-22.9, 20.3, G), (33.4, 18.5, G), (2.9, -24.5, 0), (-2.9, 29, 0)): M.breakable('barrel', 'b_red', x, y, z, r.uniform(0, 6), [(0, 0, 0, .56, .88, .56)], hp=30, r=.5, cy=.45)
for x, z, y in ((16.9, -16.4, G), (-23, -20, G), (21.5, 12.5, G)): M.breakable('barrel', 'b_blue', x, y, z, 1, [(0, 0, 0, .62, .93, .62)], hp=25, r=.5, cy=.45, blue=True)
for x, z in ((-19.5, 6.6), (-19.6, 7.3), (-7.2, 18.3), (20.4, 23.5)): M.breakable('barrel', 'b_lpg', x, G, z, 0, [(0, 0, 0, .6, .95, .6)], hp=26, r=.5, cy=.5)
for x, z, a in ((-9.5, 26.3, 0), (17.5, 23.4, PI / 2), (-22.8, -16.2, 0), (34.9, -8, 0), (30.8, 18.9 + .5, PI / 2)): M.breakable('crate', 'b_crate', x, G, z, a, [(0, 0, 0, .66, .57, 1.45)], hp=35, r=.6, cy=.3, size=.57)
# 장치·쓸 것
station(M, 'supply', 18.9, -12.4, G, -PI / 2); station(M, 'supply', -16.2, 7.3, G, 0); station(M, 'supply', 8.2, 22.9, FL, 0); station(M, 'shower', 18.8, 15, G, PI / 2); station(M, 'shower', -14.2, -19.8, G, PI / 2); station(M, 'centri', 9.5, -14.0 + .6, RF); station(M, 'centri', -16, 25.3, G)
M.use('alarm', 14.5, 0, -2.9, '차 경보 울리기', lights=[[12.3, .75, -2.2], [12.3, .75, -1.0], [16.7, .75, -2.2]]); M.use('alarm', -13.5, 0, 2.9, '차 경보 울리기', lights=[[-15.8, .8, 2.2], [-11.2, .8, 2.2]])
M.zip((8.4, RF, -6.6), (17.6, G, 12.5))
with M.at(8.4, RF, -6.6): M.cyl(0, 0, 0, .06, 2.7, 'metal', '#55595a', col=True); M.box(0, 0, 0, .6, .06, .6, 'metal', '#55595a', col=False)
with M.at(17.6, G, 12.5): M.cyl(0, 0, 0, .06, 2.7, 'metal', '#55595a', col=True); M.box(0, 0, 0, .5, .25, .5, 'concrete')
M.wire((8.4, RF + 2.65, -6.6), (17.6, G + 2.65, 12.5), .35, .014, '#8b8d8e', k=10)
# 철수 흔적
for x, z, y, s in ((4.9, -28.4, G, 1), (-5.3, -23, G, 2), (5.2, -9.6, G, 3), (-1.1, 9.5, 0, 4), (5.0, 24.6, G, 5), (-4.9, 30, G, 6), (12.5, 3.9, G, 7), (-16.5, -3.9, G, 8), (27, 4.2, G, 9), (18.6, 17.6, G, 10), (-2.4, -27, 0, 11), (-21.8, 15, G, 12)): ST.luggage(M, x, z, y, s)
for x, z, a, y, s in ((-4.9, -8.6, PI / 2, G, 1), (5.0, 19.3, PI / 2 + .1, G, 2), (20.4, -2.0, PI / 2 + .1, 0, 3), (-17.5, 2.0, PI / 2 - .15, 0, 4), (2.2, -30.2, .15, 0, 5), (-22.95, -12.6, PI / 2, G, 6)): ST.heap(M, x, z, a, y, s)
for a, b in (((4.1, 1.1, 3.9), (7.8, 1.0, 2.9)), ((-4.1, 1.15, -3.9), (-8, 1.0, -2.5)), ((6.05, 1.2, -4.6), (4.0, 1.15, -3.9)), ((-6.0, 1.2, 18.6), (-6.62, 1.1, 20.2)), ((-4.2, 1.2, -33.4), (4.2, 1.25, -33.5)), ((20.9, 1.2, 6.2), (21.4, 1.1, 21.2)), ((-4.3, 1.15, 16), (-5.9, 1.1, 18.6)), ((23, 1.1, -7.8), (21.1, 1.05, -5.8))): ST.tape(M, a, b)
for n, x, y, z, a, w, h in (('gr_no', -6.5, 1.3, 15.6 - .9, PI / 2, 1.5, .55), ('gr_zone', 6.5, 1.75, -17.9, -PI / 2, 2.0, .58), ('gr_way', 6.5, 1.6, -14.6, -PI / 2, 2.2, .56), ('gr_ok', -18.99, 1.7, 15.4, -PI / 2, 1.8, .6), ('gr_wait', -6.49, 1.75, 19.15, PI / 2, 2.0, .5), ('gr_x', 20, 1.6, -15.2, PI / 2, .9, .9), ('gr_wait', 9.5, 1.7, -19, PI, 2.4, .55), ('gr_x', -24, 1.7, 24, PI / 2, 1, 1), ('gr_ok', -24, 1.6, 22, PI / 2, 1.8, .6), ('gr_no', 25, 1.6, 24, PI, 1.7, .6), ('crack0', 6.5, 2.1, -16.4, -PI / 2, 2.2, 2.2), ('crack1', 20, 1.7, -17.6, PI / 2, 2, 2), ('crack0', 16, 1.9, -19, PI, 2.4, 2.4), ('crack1', -24, 2.2, 21, PI / 2, 2.4, 2.4), ('crack1', -18.99, 2, 16.8, -PI / 2, 2, 2), ('crack0', 29, 2, 24, PI, 2.4, 2.4), ('crack1', -6.5, 4.6, 7.4, PI / 2, 1.8, 1.8), ('crack0', 6.5, 4.9, -33, -PI / 2, 2, 2)): M.decal(n, x, y, z, w, h, yaw=a, face='z', lift=.02)
for x, z, a, k in ((20.01, -18.6, PI / 2, 0), (-23.99, 23, PI / 2, 1), (27, 23.99, PI, 2), (-18.99, 14, -PI / 2, 2)): M.panel(f'fly{k}', x, G + 1.25, z, .6, .82, a); M.panel(f'fly{(k + 1) % 3}', x + (.64 if abs(math.cos(a)) > .5 else 0), G + 1.2, z + (.64 if abs(math.cos(a)) < .5 else 0), .6, .82, a)
for x, z, s, y in ((-2, 4.2, 3.4, 0), (1.4, -15, 3.6, 0), (4.9, -19, 2.6, G), (-5, 12, 2.6, G), (2.4, 9, 3, 0), (-1.8, 17, 3.4, 0), (9, 4.4, 2.2, G), (-11, -4.2, 2.4, G), (17, -4.3, 2.4, G), (22, .5, 4, 0), (-22, .6, 4, 0), (0, -23, 4, 0), (-21.6, 2 - 24, 3, G)): M.decal('wet', x, y, z, s, s * 1.2, yaw=r.uniform(0, 6))
place_ac(M)
# 자리
for p in ((5, -31, G), (-5, -25, G), (5, 27, G), (-5, 32, G), (33, 1.5, 0), (-33, -1.5, 0), (18, 9, G), (-22, -28, G), (30, -23, G), (-21, 13, G), (34, 22, G), (-10, 24.6, G), (10, -11.5, F1)): M.spawn(p[0], p[1], p[2])
for p in ((-1, -31, 0), (-1.5, 31.5, 0), (33, -1.5, 0), (-33, 1.5, 0), (-22.2, -30.5, G), (33.5, 21.5, G), (33.5, -24.5, G), (-21.5, 24, G), (10.5, 18, FL), (-9, 22, FL), (14, -20.5, G), (34, 12, G), (-11, -19.8, G), (17.5, -17, F2)): M.mspawn(p[0], p[1], p[2])
for p in ((-9.5, 10.7, G), (-16, 10.3, G), (8, -12.3, F1), (11, -16, F1), (17.6, -9, F1), (9.5, -10.5, F2), (16.8, -17, F2), (11, -11, RF), (0, 22, FL), (10.5, 17, FL), (-21.8, -24, G), (30, -14, G), (14.5, 9, G), (-12, 26.2, G), (34.2, 8, G), (20, 22, G)): M.pick(p[0], p[1], p[2])
M.zone(0, 0, 5); M.boss(14, G, 7.2) if False else M.boss(-1, 0, -28); M.J['objs'] = dict(gens=[[18.4, F1, -14.6, 0], [-12.5, G, 24.4, 0], [26, G, -16, 0]], swab=[[9.5, F1, -11.2], [-16, G, 10.3], [0, FL, 22]], route=[[0, 0, 31], [0, 0, 12], [0, 0, 0], [10, 0, 0], [22, 0, 0], [24.5, G, -9], [28, G, -20]], reach=[28, G, -20], hold=[0, 0, 0, 6], boss=[0, 0, -26])
for a in (('hum', 9.5, 2.6, -10, 7), ('hum', -10, 2.6, 9, 7), ('drip', 0, -3, 22, 9), ('elec', -6, 7, -19.5, 7), ('elec', 6, 7.5, -4.6, 7), ('fan', 9.6, 7.8, -17.6, 6), ('flag', 0, 4.8, -17, 8), ('wind_gap', -21.7, 3, -20, 10), ('creak', 18, 5, 22, 12), ('fire', -2.2, 1, -9, 6), ('crow', 20, 12, 10, 30), ('siren', 60, 10, -40, 60), ('glass_far', -40, 5, 20, 30)): M.J['amb'].append(list(a))
# 가게 창턱(0.5~0.55m)은 얇아서 감염체가 짚고 넘지 못하므로, 충돌만 한 걸음 높이(0.44m)로 낮춤
for b in M.boxes:
    if min(b[3], b[5]) < .21 and max(b[3], b[5]) > 1 and abs(b[1] - G) < .01 and .49 < b[4] < .56: b[4] = .44
M.J['noauto'] = [[9.04, -14.73, .3]]   # PC방 의자 등받이: 상자를 넣으면 통로의 길찾기 칸이 끊김
M.build(light=dict(lift=0.035, sun=[.5, .78, .36], sunCol='#ffeeda', sunI=.35, skyI=1.35, fog=['#b4babf', .0038, 22], haze=.12, exp=1, wet=.55, cap=[0, 2.2, 1.5], fx=[['smoke', -3.1, .9, -8.3, 1.0], ['steam', 1.9, .05, -12, .7]]), hdr='overcast_soil_puresky', sun=.35, soft=22, range=1.5, probes=(2.0, (-3.0, -.6, 1.8, 4.2, 6.6, 9.0)), extra=dict(floorY=FL))
