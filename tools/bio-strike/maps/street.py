"""상가 1층과 철수 흔적: 유리 진열창, 차양, 입간판, 가스통, 짐 가방, 경고 띠, 낙서, 빗물 자국 (seoul 이 씀, 다른 맵도 부를 수 있음)"""
from town import *
def alpha(im, c, a=255, k=.6, seed=0, sc=8):
    """회색 그림 → 낡은 페인트 같은 반투명 그림"""
    m = np.asarray(im) / 255.; h, w = m.shape; n = noise(w, h, sc, seed) * .5 + noise(w, h, 3, seed + 1) * .5; o = np.zeros((h, w, 4), 'u1'); o[..., :3] = c; o[..., 3] = np.clip(m * np.clip(1.25 + k * (.5 - n) * 3 - .25, 0, 1) * a, 0, 255); return Image.fromarray(o)
GRAF = {'gr_no': ('물 없음', (150, 34, 26), 224, 80), 'gr_way': ('← 북쪽 막힘', (30, 32, 34), 288, 72), 'gr_ok': ('3명 나감', (28, 62, 104), 224, 72), 'gr_wait': ('엄마 학교로 가', (34, 34, 36), 320, 72), 'gr_x': ('X', (158, 38, 28), 96, 96), 'gr_zone': ('감염 구역', (158, 38, 28), 256, 72)}
def images(M):
    for i, (k, (s, c, w, h)) in enumerate(GRAF.items()):
        im = Image.new('L', (w, h), 0); d = ImageDraw.Draw(im); text(d, s, (6, 6, w - 6, h - 18), 255, bold=.05); q = np.random.default_rng(i)
        for _ in range(5): x = q.integers(12, w - 12); y = h * .55; d.line((x, y, x, y + q.integers(8, 26)), fill=190, width=2)                 # 흘러내린 물감
        M.image(k, alpha(im, c, 215, .8, i + 40))
    for k in range(2):      # 금 간 벽
        im = Image.new('L', (192, 192), 0); d = ImageDraw.Draw(im); q = np.random.default_rng(70 + k)
        def go(x, y, a, n, w):
            for _ in range(n):
                X, Y = x + math.cos(a) * 9, y + math.sin(a) * 9; d.line((x, y, X, Y), fill=235, width=w); x, y = X, Y; a += q.uniform(-.55, .55)
                if q.random() < .17 and n > 5: go(x, y, a + q.choice((-1, 1)) * q.uniform(.5, 1.1), n // 2, 1)
        for a in q.uniform(0, 6.3, 3): go(96, 96, a, 12, 2)
        M.image(f'crack{k}', alpha(im, (26, 24, 22), 225, .3, k))
    for k in range(3):      # 창턱 아래 빗물 자국
        q = np.random.default_rng(80 + k); a = np.zeros((160, 128)); Y = np.arange(160) / 160.
        for _ in range(26): x = q.normal(64, 34); l = q.uniform(.25, 1); a += q.uniform(.15, .5) * np.exp(-((np.arange(128) - x) / q.uniform(1, 5)) ** 2)[None] * np.clip(1 - Y / l, 0, 1)[:, None] ** .8
        M.image(f'streak{k}', alpha(Image.fromarray((np.clip(a, 0, 1) * 255).astype('u1')), (36, 33, 29), 150, .3, k))
    q = noise(256, 96, 40, 9) * .25 + noise(256, 96, 5, 10) * .5 + noise(256, 96, 2, 11) * .25; y = np.linspace(0, 1, 96)[:, None]; M.image('base_dirt', alpha(Image.fromarray((np.clip((y * 1.35 - q * .9) * 1.5, 0, 1) * 255).astype('u1')), (44, 40, 33), 105, .2, 5))
    im = Image.new('L', (192, 192), 0); q = noise(192, 192, 30, 21); yy, xx = np.mgrid[-1:1:192j, -1:1:192j]; M.image('wet', alpha(Image.fromarray((np.clip((1.05 - np.hypot(xx, yy) - q * .6) * 4, 0, 1) * 255).astype('u1')), (20, 21, 22), 130, .1))
    im = Image.new('RGB', (256, 16), (206, 166, 38)); d = ImageDraw.Draw(im); [text(d, s, (4 + i * 128, 1, 124 + i * 128, 15), (24, 24, 24), bold=.04) for i, s in enumerate(('출입 금지', '감염 위험'))]; M.image('tape', grime(im, .25, 3))
    for i, (bg, a, b, c) in enumerate((('#2c3a30', '오늘의 점심', '제육 · 된장\n만원', '#f0ead2'), ('#f0e6c8', '떡볶이', '순대 · 어묵\n포장 됩니다', '#a8281c'), ('#1f3a66', '폰 수리', '당일 완료\n유리 · 배터리', '#ffe27a'), ('#eceade', '세탁 반값', '이불 · 외투', '#1f5f8c'))): M.image(f'board{i}', grime(sign(112, 176, bg, [(a, (.06, .06, .94, .36), c, dict(bold=.03)), (b, (.08, .44, .92, .86), c if i != 1 else '#222222', dict(bold=.015))], border=c, seed=i), .3, i))
    for i, (bg, a, b) in enumerate((('#e8e4d6', '사람을 찾습니다', '회색 외투, 62세\n보신 분은\n대피소로'), ('#e3c94a', '대피 버스', '오후 4시 마지막\n해솔중 앞'), ('#dfe6e4', '손 씻기 · 거리 두기', '기침이 나면\n집에 계세요'))): M.image(f'fly{i}', grime(sign(88, 120, bg, [(a, (.05, .04, .95, .28), '#a8201a' if i < 2 else '#1d5f6b', dict(bold=.03)), (b, (.1, .4, .9, .9), '#25262a')], seed=i + 5), .35, i))
    for i, (a, b) in enumerate((((118, 42, 34), (186, 180, 164)), ((44, 78, 62), (184, 182, 168)), ((52, 66, 96), (182, 182, 176)))):
        im = Image.new('RGB', (128, 48), b); d = ImageDraw.Draw(im); [d.rectangle((x, 0, x + 15, 48), fill=a) for x in range(0, 128, 32)]; M.image(f'awn{i}', grime(im, .5, i))
    im = Image.new('RGB', (96, 56), (226, 226, 226)); d = ImageDraw.Draw(im); [d.rectangle((x, y, x + 13, y + 12), fill=(64, 64, 64)) for x in range(8, 84, 17) for y in (20, 37)]; d.rectangle((34, 6, 62, 14), fill=(50, 50, 50)); M.image('crate', grime(im, .4, 9))
    im = Image.new('RGB', (112, 192), (126, 34, 30)); d = ImageDraw.Draw(im); d.rectangle((8, 10, 104, 84), fill=(24, 26, 28)); [d.rectangle((14 + c * 15, 16 + r_ * 23, 24 + c * 15, 36 + r_ * 23), fill=[(160, 120, 50), (96, 110, 60), (140, 60, 50), (60, 90, 130)][(c + r_) % 4]) for c in range(6) for r_ in range(3)]; text(d, '자판기', (16, 92, 96, 118), (232, 226, 208), bold=.03); d.rectangle((20, 150, 92, 174), fill=(18, 18, 18)); d.rectangle((76, 124, 98, 142), fill=(60, 62, 64)); M.image('vend', grime(im, .3, 7))
def rain(M, wx, wy, ww, r):
    """창 아래 빗물 자국(벽 자리에서 부름)"""
    M.decal(f'streak{r.integers(3)}', wx + ww / 2, wy - .75, 0, ww + .25, 1.35, face='z', lift=.012)
def front(M, p, q, k, r):
    """유리 진열창 한 칸: 창틀·문·유리·안쪽 얕은 방(0.9m). 벽 자리에서 p~p+q"""
    H = 2.7; fc = ('#8b8e8f', '#3a3532', '#5f6668')[k % 3]; door = .95; dx = p + (.12 if r.random() < .5 else q - door - .12); D = -.95; f = lambda x, y, w, h, z=-.1, d=.06: M.box(x + w / 2, y, z, w, h, d, 'metal', fc, col=False, lm=.3, solid=False)
    M.quad((p, 0, D), (q, 0, 0), (0, H, 0), 'plaster', ('#6d675c', '#5d6664', '#75705f')[k % 3], lm=.4); M.quad((p, .012, -.05), (q, 0, 0), (0, 0, D + .05), 'tile_check', '#7d796f', lm=.5); M.quad((p, 0, 0), (0, 0, D), (0, H, 0), 'plaster', '#6d675c', lm=.4); M.quad((p + q, 0, D), (0, 0, -D), (0, H, 0), 'plaster', '#6d675c', lm=.4); M.quad((p, H, D), (q, 0, 0), (0, 0, -D), 'plaster', '#56524a', lm=.3)
    im = ('g_food', 'g_med')[k % 2]; n = max(1, int(q / 1.9)); [M.quad((p + .1 + i * (q - .2) / n, .35, D + .28), ((q - .2) / n - .06, 0, 0), (0, 1.5, 0), 'img:' + im, lm=.5) for i in range(n)]; M.box(p + q / 2, 0, D + .15, q - .2, .35, .26, 'wood', '#5a4a3a', col=False, lm=.2, solid=False)
    for a in (p, p + q - .05): f(a, 0, .05, H)
    f(p, H - .06, q, .06); f(p, 2.12, q, .05); f(dx - .05, 0, .05, 2.12); f(dx + door, 0, .05, 2.12)
    for a, b in ((p + .05, dx - .05), (dx + door + .05, p + q - .05)):
        if b - a < .2: continue
        M.box((a + b) / 2, 0, -.1, b - a, .42, .07, 'granite', '#5f5b55', col=False, lm=.3, solid=False); f(a, .42, b - a, .05); m = max(1, round((b - a) / 1.3)); [f(a + (b - a) * i / m - .02, .42, .04, 1.7) for i in range(1, m)]
        if r.random() < .3:                                       # 널빤지로 막음
            for i in range(4): M.box((a + b) / 2, .6 + i * .42, -.03, b - a + .1, .2, .03, 'wood', '#7d6a50', col=False, lm=.4, solid=False)
        else: M.quad((a, .47, -.1), (b - a, 0, 0), (0, 1.65, 0), 'glass', lm=.2)
        if r.random() < .6: M.panel(f'fly{r.integers(3)}', a + .32, 1.05, -.088, .36, .5, lm=.5)
    M.quad((p, 2.17, -.1), (q, 0, 0), (0, .47, 0), 'glass', lm=.2); M.quad((dx, .05, -.1), (door, 0, 0), (0, 2.07, 0), 'glass', lm=.2); f(dx, 0, door, .1); M.box(dx + .1, .95, -.05, .03, .4, .04, 'metal', '#b5b7b6', col=False, lm=.1, solid=False); M.panel('n_notice', dx + door / 2, 1.2, -.085, .32, .44, lm=.5)
def awning(M, p, q, r, y=2.62):
    a = 1.0; M.quad((p, y - .36, a), (q, 0, 0), (0, .36, -a), f'img:awn{r.integers(3)}', lm=.8, double=True); M.quad((p, y - .54, a), (q, 0, 0), (0, .18, 0), 'plaster', '#5b3a30', lm=.3, double=True); [M.pipe([(x, y - .36, a), (x, y - .7, .02)], .014, 'metal', '#77797a', n=5, lm=.1) for x in (p + .05, p + q - .05)]
def aboard(M, x, z, a, k):
    with M.at(x, 0, z, a):
        for s in (1, -1):
            with M.at(0, 0, 0, 0 if s > 0 else PI): M.quad((-.28, .04, .25), (.56, 0, 0), (0, .9, -.22), f'img:board{k % 4}', lm=.6); M.box(-.28, 0, .25, .03, .06, .03, 'metal', '#333', col=False) if False else None
        for s in (1, -1): M.tri((s * .28, .04, .25 * s), (s * .28, .04, -.25 * s), (s * .28, .94, 0), 'metal', '#2c2d2e', lm=.2)
        M.col(0, 0, 0, .5, .9, .4, 'metal')
def gas(M, x, z, n=2, y=0):
    for i in range(n): X = x + i * .42; M.lathe(X, y, z, [(.17, 0), (.18, .05), (.18, .95), (.14, 1.08), (.07, 1.13), (0, 1.14)], 'metal', '#8a8d88' if i % 2 else '#7f8688', n=14, lm=.4); M.lathe(X, y + 1.1, z, [(.1, 0), (.1, .16)], 'metal', '#6c6f6d', n=10, lm=.2); M.pipe([(X, y + 1.2, z), (X, y + 1.5, z - .08), (x - .25, y + 1.62, z - .14)], .012, 'plaster', '#9a5a2c', n=5, lm=.1)
    M.box(x + (n - 1) * .21, y + .62, z - .15, n * .42, .04, .03, 'metal', '#66696a', col=False, lm=.1); M.col(x + (n - 1) * .21, y, z, n * .4, 1.2, .36, 'metal')
def stool(M, x, z, c='#9c3b2c', y=0, n=1):
    for i in range(n): M.lathe(x, y + i * .09, z, [(.17, 0), (.13, .4), (.145, .43), (.14, .45), (0, .44)], 'plaster', c, n=10, lm=.3)
def bag(M, x, z, a, c, lie=False, y=0, h=.62):
    """여행 가방"""
    with M.at(x, y + (.13 if lie else .05), z, a, -PI / 2 if lie else 0):
        M.bevel(0, 0, 0, .42, h, .24, .035, 'plaster', c, col=False, lm=.5, lod=1); [M.box(s * .13, h * .1, .125, .03, h * .8, .012, 'metal', '#25262a', col=False, lm=.1, lod=1, solid=False) for s in (1, -1)]; [M.cyl(s * .15, -.05, -.06, .03, .06, 'metal', '#1c1c1d', n=8, col=False, lm=.05, lod=1) for s in (1, -1)]; M.pipe([(-.1, h, -.08), (-.1, h + .3, -.08), (.1, h + .3, -.08), (.1, h, -.08)], .009, 'metal', '#a5a8a8', n=5, lm=.05, lod=1)
def luggage(M, x, z, y, seed):
    r = np.random.default_rng(seed); C = ('#34465c', '#6d2f2a', '#3b3c3e', '#7a6a4a', '#43584a')
    for i in range(r.integers(2, 5)): a = r.uniform(0, 6.3); d = .15 + i * .28; bag(M, x + math.cos(a) * d, z + math.sin(a) * d, r.uniform(0, 6), C[r.integers(5)], r.random() < .45, y, r.uniform(.48, .7))
    M.decal(('d_lit', 'd_lit2')[seed % 2], x + .3, y, z + .2, 1.7, 1.7, yaw=seed)
def tape(M, a, b, y=1.05, sag=.1):
    a, b = V(*a), V(*b); L = np.linalg.norm(b - a); n = max(3, int(L / 1.2)); P = [a + (b - a) * i / n + V(0, -sag * 4 * (i / n) * (1 - i / n), 0) for i in range(n + 1)]
    for i in range(n): M.quad(P[i], P[i + 1] - P[i], (0, .075, 0), 'img:tape', lm=.3, double=True)
def heap(M, x, z, a, y=0, seed=0):
    """집기를 쌓은 바리케이드 (2.1 x 1.0 x 1.25)"""
    r = np.random.default_rng(seed)
    with M.at(x, y, z, a):
        M.box(-.55, 0, 0, .95, .78, .62, 'metal', '#70756f', col=False, lm=.5); [(M.box(-.55, .04 + i * .25, .315, .87, .22, .015, 'metal', '#7f857e', col=False, lm=.1, solid=False), M.box(-.55, .14 + i * .25, .33, .16, .02, .02, 'metal', '#2e3031', col=False, lm=.05, solid=False)) for i in range(3)]; M.box(.5, 0, .05, 1.1, .42, .6, 'wood', '#6d5842', col=False, lm=.5, yaw=.12); M.box(.45, .42, 0, .85, .38, .55, 'wood', '#8a7454', col=False, lm=.5, yaw=-.2)
        with M.at(.05, .84, .05, .1, .14, .07): M.box(0, 0, 0, 2.0, .05, .8, 'laminate', '#7d6a50', col=False, lm=.6, solid=False); [M.box(s * .9, .05, t * .32, .05, .55, .05, 'metal', '#3a3b3c', col=False, lm=.1, solid=False) for s in (1, -1) for t in (1, -1)]
        with M.at(-.2, .1, .47, 0, -.3): M.box(0, 0, 0, .9, 1.25, .045, 'wood', '#85715a', col=False, lm=.6, solid=False)
        M.prop('old_tyre', 1.12, 0, .35, 1.2, col=False); M.colrot(0, 0, 0, 2.1, 1.25, .85, 0, 'wood')
def shrub(M, x, z, seed=0, y=0, h=.75):
    """화분에 심은 잎나무"""
    M.lathe(x, y, z, [(.12, 0), (.17, .26), (.185, .27), (.185, .31), (.16, .31), (.15, .28), (0, .28)], 'plaster', ('#6d4634', '#4a4c4c', '#8a867c')[seed % 3], n=12, lm=.3); r = np.random.default_rng(seed); k_, lay, c = M.mat('cut:leaves')
    for i in range(6):
        a = i * 1.05; t = r.uniform(-.5, .5); u = V(math.cos(a), 0, math.sin(a)) * h; v = V(-math.sin(a) * math.sin(t), math.cos(t), math.cos(a) * math.sin(t)) * h; o = V(x, y + .28 + h * .42, z) + r.uniform(-.08, .08, 3) - u / 2 - v / 2; M._emit('cut', [o, o + u, o + u + v, o + v], np.repeat(unit(V(math.sin(a), 1.5, -math.cos(a)))[None], 4, 0), M._atlas_uv('cut', lay, np.array([[0, 0], [1, 0], [1, 1], [0, 1.]])), [[0, 0], [1, 0], [1, 1], [0, 1]], np.ones(3) * r.uniform(.5, .8), 30, [[0, 1, 2], [0, 2, 3]], (.4, .4), .5, 0)
def crate(M, x, y, z, a=0, k=0):
    """음료수 상자"""
    c = ('#2f5f7c', '#8a3326', '#7d7a30', '#4d6a46')[k]
    with M.at(x, y, z, a):
        for s in (1, -1): M.quad((-s * .22, 0, s * .16), (s * .44, 0, 0), (0, .26, 0), 'img:crate', c, lm=.4); M.quad((s * .22, 0, s * .16), (0, 0, -s * .32), (0, .26, 0), 'img:crate', c, lm=.4); M.quad((s * .2, .04, -s * .14), (0, 0, s * .28), (0, .22, 0), 'plaster', c, lm=.1); M.quad((s * .2, .04, s * .14), (-s * .4, 0, 0), (0, .22, 0), 'plaster', c, lm=.1)
        M.quad((-.2, .05, .14), (.4, 0, 0), (0, 0, -.28), 'plaster', c, lm=.3)
def clutter(M, W_, r, names=()):
    """가게 앞 물건을 벽 따라 늘어놓음. 벽 자리에서, W_=[(왼쪽, 폭)], 벽에서 0.55m 안쪽만 씀"""
    for i, (p, q) in enumerate(W_):
        x = p + .35; end = p + q - .3; seen = set()
        while x < end - .3:
            k = int(r.integers(12))
            if k in seen: x += .5; continue
            seen.add(k)
            if k == 0: aboard(M, x + .3, .55, r.uniform(-.35, .35), int(r.integers(4))); x += .95
            elif k == 1: gas(M, x + .25, .26, 2); x += 1.15
            elif k == 2: aircon(M, x + .48, .1, .24, seed=int(r.integers(9)), hose=False, lod=0); M.box(x + .48, 0, .24, .8, .1, .3, 'concrete', col=False, lm=.2); M.col(x + .48, 0, .24, .9, .74, .38, 'metal'); x += 1.25
            elif k == 3: [M.prop('planter_pot_clay', x + .2 + j * .5, 0, .3, j, 1, col=False) for j in range(2)]; shrub(M, x + 1.1, .32, int(r.integers(9))); M.col(x + .6, 0, .3, 1.3, .5, .36, 'concrete'); x += 1.6
            elif k == 4: stool(M, x + .2, .35, n=int(r.integers(2, 6))); stool(M, x + .65, .5, '#3f6a8a'); x += 1.1
            elif k == 5: [crate(M, x + .3, j * .27, .3, r.uniform(-.15, .15), int(r.integers(4))) for j in range(int(r.integers(1, 4)))]; M.col(x + .3, 0, .3, .5, .6, .4, 'metal'); x += .9
            elif k == 6: [M.prop('trashbag', x + .25 + j * .45, 0, .32 + .1 * (j % 2), r.uniform(0, 6), r.uniform(.9, 1.2), col=False) for j in range(2)]; x += 1.25
            elif k == 7 and q > 2.6: M.box(x + .5, 0, .36, .95, 1.8, .68, 'metal', '#7a2a24', col=True, skip='Z', lm=.5); M.quad((x + .025, 0, .701), (.95, 0, 0), (0, 1.8, 0), 'gloss:vend', lm=.6); x += 1.3
            elif k == 8: M.prop('cardboard_box_01', x + .35, 0, .32, r.uniform(-.3, .3), 1.1, col=False); M.col(x + .35, 0, .32, .5, .4, .4, 'wood'); x += 1.0
            elif k == 9: luggage(M, x + .4, .6, 0, int(r.integers(99))); x += 1.3
            elif k == 10: M.box(x + .5, .42, .28, 1.1, .05, .32, 'wood', '#75604a', col=False, lm=.4); [M.box(x + .5 + s * .45, 0, .28, .05, .42, .28, 'wood', '#5f4d3a', col=False, lm=.1) for s in (1, -1)]; M.col(x + .5, 0, .28, 1.1, .47, .32, 'wood'); x += 1.4
            else: M.prop('metal_trash_can', x + .3, 0, .33, 0, cut=(-.88, .0)); x += .9
            x += r.uniform(.1, .7)
