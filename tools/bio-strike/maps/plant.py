"""해솔화학 공장. 가운데 배관 다리(동서 + 남북), 북서 증류탑, 북 압축기동, 북동 탱크장, 남서 창고, 남동 제어동, 가운데 마당.  python plant.py → bash bake.sh plant 256"""
from town import *
M = Map('plant', S=36, atlas=(3072, 2048), density=12, seed=5); r = np.random.default_rng(8); H = 4.2
small_images(M); windows(M); station_images(M); stations(M)
CON, STL, GRT = ('concrete', '#8b8a86'), ('metal', '#5b6165'), ('checker', '#74777a'); ST2 = ('metal', '#5f6568')
# ---------- 그림 ----------
B = dict(bold=.035); im = lambda n, w, h, bg, rows, bd=None: M.image(n, sign(w, h, bg, rows, border=bd, seed=len(M.regions)))
im('n_co', 384, 72, '#2b4a74', [('해솔화학 1공장', (.05, .1, .95, .9), '#e8eaea', B)]); im('n_safe', 320, 80, '#e6e4da', [('안전 제일', (.28, .08, .97, .92), '#1d7a42', B), ('+', (.03, .05, .25, .95), '#1d7a42', dict(bold=.12))], '#1d7a42'); im('n_hv', 128, 128, '#d9b52c', [('고압\n위험', (.1, .08, .9, .7), '#1a1a18', B), ('전기', (.3, .72, .7, .95), '#a8201a', B)], '#1a1a18')
im('n_fire', 192, 72, '#a8281e', [('화기 엄금', (.05, .1, .95, .9), '#f2eee2', B)]); im('n_no', 192, 72, '#e6e4da', [('출입 금지', (.05, .1, .95, .9), '#a8201a', B)], '#a8201a'); im('n_ppe', 128, 160, '#e6e4da', [('보호구 착용', (.06, .04, .94, .24), '#1f4a8a', B), ('안전모\n방독면\n안전화\n장갑', (.14, .28, .86, .94), '#222')], '#1f4a8a')
im('n_ctl', 256, 56, '#3a3f44', [('중앙 제어실', (.05, .1, .95, .9), '#e8e6dc', B)]); im('n_comp', 256, 56, '#3a3f44', [('압축기동', (.05, .1, .95, .9), '#e8e6dc', B)]); im('n_wh', 256, 56, '#3a3f44', [('제2 창고', (.05, .1, .95, .9), '#e8e6dc', B)]); im('n_evac', 320, 80, '#d6b233', [('가스 누출 · 전원 대피', (.04, .12, .96, .88), '#1c1b18', B)], '#1c1b18')
for i, a in enumerate(('T-101', 'T-102', 'T-103', 'C-201', 'D-7')): im(f'n_t{i}', 128, 48, '#d8d8d0', [(a, (.06, .08, .94, .92), '#23282c', B)])
def paint(w, h, f, c=(196, 156, 52), seed=0):
    a = Image.new('L', (w, h), 0); f(ImageDraw.Draw(a)); m = np.asarray(a) / 255. * np.clip(.25 + 1.3 * (noise(w, h, 9, seed) * .4 + noise(w, h, 3, seed + 1) * .6) - .1, 0, 1); o = np.zeros((h, w, 4), 'u1'); o[..., :3] = c; o[..., 3] = m * 225; return Image.fromarray(o)
M.image('p_y', paint(8, 128, lambda d: d.rectangle((1, 0, 6, 128), fill=255), seed=2)); M.image('p_hz', paint(128, 32, lambda d: [d.polygon([(x, 32), (x + 16, 32), (x + 32, 0), (x + 16, 0)], fill=255) for x in range(-32, 128, 32)], seed=3)); M.image('p_arr', paint(48, 160, lambda d: d.polygon([(24, 4), (44, 56), (30, 56), (30, 156), (18, 156), (18, 56), (4, 56)], fill=255), (190, 188, 180), 7)); M.image('p_np', paint(192, 64, lambda d: text(d, '주차 금지', (4, 4, 188, 60), 255, bold=.04), (190, 188, 180), 5))
def blob(c, a, seed, w=160, ring=0):
    yy, xx = np.mgrid[-1:1:w * 1j, -1:1:w * 1j]; n = noise(w, w, 26, seed) * .6 + noise(w, w, 9, seed + 1) * .4; m = np.clip((1.05 - np.hypot(xx, yy) - n * .75) * 3, 0, 1); o = np.zeros((w, w, 4), 'u1'); o[..., :3] = c; o[..., 3] = m * a; return Image.fromarray(o)
M.image('d_oil', blob((12, 11, 10), 185, 11)); M.image('d_rust', blob((84, 46, 24), 150, 13)); M.image('d_dirt', blob((58, 52, 42), 150, 15)); M.image('d_spore', blob((52, 58, 28), 190, 17)); M.image('d_wet', blob((20, 22, 24), 165, 19))
def drip(seed):    # 벽에 흘러내린 물때
    w, h = 96, 160; n = noise(w, h, 4, seed); c = np.repeat(np.random.default_rng(seed).random(w)[None], h, 0); c = np.asarray(Image.fromarray((c * 255).astype('u1')).resize((w, h))) / 255.; y = np.linspace(0, 1, h)[:, None]; m = np.clip(c * 1.5 - .5 - y * .9 + n * .25, 0, 1) * np.clip(np.sin(np.linspace(0, PI, w)) * 2, 0, 1); o = np.zeros((h, w, 4), 'u1'); o[..., :3] = (38, 32, 26); o[..., 3] = m * 210; return Image.fromarray(o)
M.image('d_drip', drip(3)); M.image('d_drip2', drip(8))
cr = Image.new('RGBA', (160, 160), (0, 0, 0, 0)); d = ImageDraw.Draw(cr); q = np.random.default_rng(6)
for k in range(5):
    x, y, a = 80, 80, k * 1.26 + q.uniform(-.3, .3)
    for i in range(16): x2, y2 = x + math.cos(a) * 6, y + math.sin(a) * 6; d.line((x, y, x2, y2), fill=(20, 18, 16, 220 - i * 8), width=2 if i < 8 else 1); x, y = x2, y2; a += q.uniform(-.6, .6)
M.image('d_crack', cr)
def tire():    # 타이어 자국 두 줄
    w, h = 96, 256; yy, xx = np.mgrid[0:h, 0:w]; b = np.exp(-((xx - 16) / 7.) ** 4) + np.exp(-((xx - 80) / 7.) ** 4); t = .7 + .3 * ((yy // 4 + xx // 5) % 2); f = np.clip(np.sin(np.linspace(0, PI, h)) * 2.2, 0, 1)[:, None]; o = np.zeros((h, w, 4), 'u1'); o[..., :3] = (18, 17, 16); o[..., 3] = np.clip(b, 0, 1) * t * f * (.35 + .9 * noise(w, h, 22, 31)) * 150; return Image.fromarray(o)
M.image('d_tire', tire())
def net(seed, n=7):    # 길게 이어진 금
    im_ = Image.new('RGBA', (256, 256), (0, 0, 0, 0)); d = ImageDraw.Draw(im_); q = np.random.default_rng(seed)
    for k in range(n):
        x, y, a = q.uniform(30, 226), q.uniform(30, 226), q.uniform(0, 6.3)
        for i in range(34):
            x2, y2 = x + math.cos(a) * 6, y + math.sin(a) * 6; e = min(x2, y2, 256 - x2, 256 - y2)
            if e < 4: break
            d.line((x, y, x2, y2), fill=(20, 18, 16, int(200 * min(1, e / 30) * (1 - i / 50))), width=2 if i % 9 < 5 else 1); x, y = x2, y2; a += q.uniform(-.5, .5)
    return im_
M.image('d_net', net(4)); M.image('d_net2', net(9, 5))
def rustrun(seed):    # 모서리·용접선·볼트에서 아래로 흘러내린 녹(가는 줄 + 벗겨진 점)
    w, h = 384, 320; q = np.random.default_rng(seed); m = np.zeros((h, w)); yy, xx = np.mgrid[0:h, 0:w]; f1, f2 = noise(w, h, 5, seed), noise(w, h, 2.2, seed + 1)
    def run(x, y, L_, wd, k):
        t = np.clip((yy - y) / L_, 0, 1); dx = xx - x - (f1[:, :1] - .5) * 3; m[:] = np.maximum(m, k * (yy >= y) * (1 - t) ** .5 * np.clip(1.5 - abs(dx) / (wd * (1 - .6 * t)), 0, 1) * (.75 + .4 * f2))
    for x in np.arange(6, w, 13): run(x + q.uniform(-5, 5), 2, q.uniform(20, 130) * q.choice([.4, 1, 1.7]), q.uniform(1.2, 4), q.uniform(.45, 1))
    for _ in range(26):                          # 볼트·긁힌 자리
        x, y = q.uniform(10, w - 10), q.choice([h * .33, h * .66, q.uniform(20, h - 50)]) + q.uniform(-4, 4); R = q.uniform(1.5, 5); m[:] = np.maximum(m, np.clip(1.6 - np.hypot(xx - x, (yy - y) * 1.3) / R + (f1 - .5) * 1.6, 0, 1)); run(x, y, q.uniform(30, 110), R * .6, .9)
    for y0, d in ((h, 20), (0, 9)): m[:] = np.maximum(m, np.clip((1 - abs(yy - y0) / d + (f1 * .5 + f2 * .7 - .65) * 1.9) * 1.8, 0, 1) * (.6 + .4 * f2))      # 아래·위 용접선을 따라 일어난 녹
    k = np.clip(f2 * .7 + f1 * .5 - .1, 0, 1)[..., None]; o = np.zeros((h, w, 4), 'u1'); o[..., :3] = np.array((36, 21, 14)) * (1 - k) + np.array((88, 48, 27)) * k; o[..., 3] = np.clip(m, 0, 1) * 235; return Image.fromarray(o)
M.image('d_run', rustrun(3)); M.image('d_run2', rustrun(12))
def console(k):
    w, h = 192, 128; im_ = Image.new('RGB', (w, h), (96, 102, 98)); d = ImageDraw.Draw(im_); q = np.random.default_rng(k)
    for i in range(3): d.rectangle((8 + i * 62, 8, 62 + i * 62, 48), fill=(14, 22, 20)); [d.line((12 + i * 62 + j * 8, 40 - q.integers(4, 24), 20 + i * 62 + j * 8, 40 - q.integers(4, 24)), fill=(60, 120, 90)) for j in range(5)]
    for y in range(60, 120, 15): [d.ellipse((x, y, x + 7, y + 7), fill=[(150, 46, 36), (60, 110, 62), (176, 150, 60), (40, 42, 44)][q.integers(4)]) for x in range(10, 180, 14)]
    return grime(im_, .25, k)
M.image('con0', console(1)); M.image('con1', console(2))
def gear(k):
    im_ = Image.new('RGB', (96, 160), (138, 144, 140)); d = ImageDraw.Draw(im_); d.rectangle((3, 3, 92, 156), outline=(84, 88, 86), width=2); d.rectangle((22, 14, 74, 44), fill=(30, 34, 36)); d.ellipse((30, 54, 44, 68), fill=(150, 46, 36)); d.ellipse((52, 54, 66, 68), fill=(60, 110, 62)); [d.line((18, y, 78, y), fill=(92, 96, 94), width=2) for y in range(112, 148, 7)]; d.rectangle((80, 74, 84, 96), fill=(40, 42, 44)); return grime(im_, .35, k)
M.image('gear', gear(3))
# ---------- 부재 ----------
def hcol(x, y, z, h, w=.3, c=STL, yaw=0, col=True):
    with M.at(x, y, z, yaw): M.box(0, 0, 0, .025, h, w - .04, *c, col=False, lm=.3, skip='yY'); [M.box(q * (w / 2 - .012), 0, 0, .024, h, w, *c, col=False, lm=.3, skip='yY') for q in (-1, 1)]; M.box(0, 0, 0, w + .16, .03, w + .16, *c, col=False, lm=.1, lod=1); (M.box(0, 0, 0, w + .3, .16 if y == 0 else .01, w + .3, *CON, col=False, lm=.2) if y == 0 else None)
    if col: M.col(x, y, z, w, h, w, 'metal')
def beam(x0, z0, x1, z1, y, h=.3, w=.18, c=STL):
    """윗면이 y 인 보"""
    L = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(-(z1 - z0), x1 - x0)
    with M.at((x0 + x1) / 2, y - h, (z0 + z1) / 2, yaw): M.box(0, 0, 0, L, .02, w, *c, col=False, lm=.3, skip='xX'); M.box(0, h - .02, 0, L, .02, w, *c, col=False, lm=.3, skip='xX'); M.box(0, .02, 0, L, h - .04, .02, *c, col=False, lm=.3, skip='xXyY')
def brace(a, b, r_=.04, c=STL): M.pipe([a, b], r_, *c, n=5, lm=.2)
def deck(x0, z0, x1, z1, y, holes=()):
    """쇠발판 바닥"""
    for a, b, w, h in minus(x1 - x0, z1 - z0, [(p - x0, q - z0, s - p, t - q) for p, q, s, t in holes]):
        M.quad((x0 + a, y, z0 + b + h), (w, 0, 0), (0, 0, -h), *GRT); M.quad((x0 + a, y - .05, z0 + b), (w, 0, 0), (0, 0, h), *ST2, lm=.5); M.col(x0 + a + w / 2, y - .2, z0 + b + h / 2, w, .2, h, 'metal')
    for o, u in (((x0, z1), (x1 - x0, 0)), ((x1, z1), (0, z0 - z1)), ((x1, z0), (x0 - x1, 0)), ((x0, z0), (0, z1 - z0))): M.quad((o[0], y - .2, o[1]), (u[0], 0, u[1]), (0, .2, 0), *STL, lm=.4)
RAIL = '#a88d36'
def rl(*p, y=H): M.rail([(a, y, b) for a, b in p], 1.05, RAIL)
def fst(x, y, z, d_, n=24, w=1.0, rise=H / 24):
    """쇠계단 + 양쪽 난간(충돌 포함)"""
    M.stairs(x, y, z, d_, n, w, *GRT, rise=rise, solid=False, surf='metal'); dx, dz = {'+x': (1, 0), '-x': (-1, 0), '+z': (0, 1), '-z': (0, -1)}[d_]; L = n * .28; T = n * rise
    for s in (-1, 1):
        ox, oz = dz * s * (w / 2 + .03), dx * s * (w / 2 + .03); P = lambda t, h: (x + dx * L * t + ox, y + T * t + h, z + dz * L * t + oz)
        M.pipe([P(0, 1.0), P(1, 1.05)], .021, 'metal', RAIL, n=6); M.pipe([P(0, .5), P(1, .55)], .018, 'metal', RAIL, n=5, lod=1)
        for i in range(6): a = P(i / 5, 0); M.box(a[0], a[1], a[2], .04, 1.03, .04, 'metal', RAIL, col=False, lm=.15)
        for i in range(6): a = P((i + .5) / 6, 0); M.col(a[0], a[1] - .3, a[2], .05 + abs(dx) * L / 6, 1.55, .05 + abs(dz) * L / 6, 'metal')
def bigcol(x, y, z, R, h, surf='metal', n=9):
    for i in range(n): a = (i + .5) / n * PI / 2; M.col(x, y, z, 2 * R * math.cos(a), h, 2 * R * math.sin(a), surf)
def ladder(x, y, z, h, yaw=0):
    with M.at(x, y, z, yaw): [M.box(q, 0, 0, .04, h, .02, 'metal', RAIL, col=False, lm=.2) for q in (-.22, .22)]; [M.box(0, .3 + i * .3, 0, .42, .02, .02, 'metal', RAIL, col=False, lm=.1, lod=1) for i in range(int(h / .3) - 1)]
def tower(x, z, R, h, c, name=None, y=0, rings=(), skirt=1.6):
    """증류탑: 치마 + 몸통 + 둥근 머리 + 테 + 사다리"""
    d_ = R * .55; M.lathe(x, y, z, [(R * 1.12, 0), (R * 1.12, .12), (R, .14), (R, skirt), (R + .05, skirt + .02), (R + .05, skirt + .12), (R, skirt + .14), (R, h - d_), (R * .93, h - d_ * .55), (R * .72, h - d_ * .22), (R * .38, h - .04), (0, h)], *c, n=int(14 + R * 8)); bigcol(x, y, z, R, h, n=5 if R < 1.3 else 7)
    for q in np.arange(skirt + 1.6, h - d_, 2.4): M.ring((x, y + q, z), (0, 1, 0), R + .02, .05, *ST2, n=int(14 + R * 8))
    for q in rings: M.lathe(x, y + q, z, [(R, 0), (R + .9, 0), (R + .9, .08), (R, .08)], *GRT, n=18); [M.ring((x, y + q + e, z), (0, 1, 0), R + .87, .025, 'metal', RAIL, n=18, lod=0) for e in (.55, 1.05)]; [M.box(x + math.cos(a) * (R + .87), y + q, z + math.sin(a) * (R + .87), .035, 1.05, .035, 'metal', RAIL, col=False, lm=.1) for a in np.linspace(0, 2 * PI, 11)[:-1]]
    if name: M.panel(name, x, y + 2.6 if y == 0 else y + 2, z + R + .03, 1.2, .45)
def drum(x, y, z, R, L, yaw, c, leg=.5):
    """누운 통 + 받침 둘"""
    with M.at(x, y + leg + R, z, yaw, PI / 2): M.lathe(0, -L / 2, 0, [(0, -.0), (R * .5, .03), (R * .85, R * .18), (R, R * .42), (R, L - R * .42), (R * .85, L - R * .18), (R * .5, L - .03), (0, L)], *c, n=int(14 + R * 8)); [M.ring((0, q, 0), (0, 1, 0), R + .015, .06, *ST2, n=20) for q in (-L * .28, L * .28)]
    with M.at(x, y, z, yaw): [M.box(0, 0, q * L * .28, R * 1.5, leg + R * .45, .3, *CON, col=False, lm=.4) for q in (-1, 1)]; M.col(0, 0, 0, R * 1.9, leg + R * 1.95, L * .96, 'metal')
def pump(x, z, yaw=0, c='#3f5a72'):
    with M.at(x, 0, z, yaw):
        M.box(0, 0, 0, .8, .25, 1.9, *CON, col=False, lm=.4); M.cyl(0, .62, -.4, .25, .8, 'metal', c, axis='z', cap='Yy', col=False, n=16); [M.box(0, .62 + .25 * math.sin(a) - .01, -.4, .01, .05, .7, 'metal', c, col=False, lm=.1, lod=1) for a in (.9, 1.57, 2.2)]; M.cyl(0, .62, .18, .07, .5, 'metal', '#8d8f90', axis='z', col=False, n=10); M.cyl(0, .62, .52, .3, .26, 'metal', '#6b5b46', axis='z', cap='Yy', col=False, n=18); M.pipe([(0, .62, .6), (0, .62, 1.05), (0, .1, 1.05)], .1, 'metal', '#7f8486', bend=.14); M.pipe([(.18, .8, .52), (.18, 1.9, .52)], .08, 'metal', '#7f8486', flange=1); M.box(0, .25, -.4, .4, .14, .6, *ST2, col=False, lm=.2); M.col(0, 0, 0, .8, 1, 1.9, 'metal')
with M.part('wheel'): M.ring((0, 0, 0), (0, 0, 1), .2, .035, 'metal', '#9c2f22', n=20, lod=0); [M.box(0, -.19, 0, .03, .38, .02, 'metal', '#9c2f22', col=False, yaw=0) if i == 0 else M.box(0, -.015, 0, .38, .03, .02, 'metal', '#9c2f22', col=False) for i in range(2)]; M.cyl(0, 0, -.1, .025, .2, 'metal', '#888888', axis='z', col=False, n=8)
def valve(x, z, at, yaw=0, y=1.1, name='밸브 열기 (김 뿜기)'):
    with M.at(x, 0, z, yaw): M.pipe([(-.9, 0, 0), (-.9, y, 0), (.9, y, 0), (.9, 0, 0)], .11, 'metal', '#8a8d88', bend=.2); M.cyl(0, y, 0, .17, .3, 'metal', '#5f6b70', axis='x', cap='Yy', col=False, n=14); M.cyl(0, y, .22, .05, .3, 'metal', '#5f6b70', axis='z', col=False, n=8); M.col(0, 0, 0, 2.0, y + .2, .3, 'metal')
    M.use('valve', x + math.sin(yaw) * .42, y, z + math.cos(yaw) * .42, name, at=at, part='wheel', up=y); M.J['uses'][-1]['yaw'] = yaw
def dent(s, w, h, L, c, seed, lim=.13):
    """찌그러진 골판 옆면 + 흘러내린 녹"""
    q = np.random.default_rng(int(abs(seed) * 100)); a, b = np.linspace(0, 1, 13), np.linspace(0, 1, 6); A, B = np.meshgrid(a, b); D = np.zeros_like(A)
    for _ in range(4): u, v = q.uniform(.1, .9), q.uniform(.15, .8); D += q.uniform(.03, .11) * np.exp(-((A - u) * L / q.uniform(.5, .9)) ** 2 - ((B - v) * h / q.uniform(.35, .7)) ** 2)
    D *= np.clip(np.minimum(np.minimum(A, 1 - A) * 9, np.minimum(B, 1 - B) * 6), 0, 1); G_ = lambda l: np.stack([s * (w / 2 - np.minimum(D, l)), .15 + B * (h - .3), s * L * (.5 - A)], 2); sz = arcs(G_(lim)); D *= .3; M.grid(G_(.03), 'corrugated', c, size=sz, uv=np.stack([A * L, B * (h - .3)], 2) / M.texinfo['corrugated']['size'])     # 얕게만 눌러 골이 곧게 보임
    for i in range(2): M.decal(['d_run', 'd_run2'][q.integers(2)], s * (w / 2 + .012), h / 2, (i - .5) * L * .48, L * .47, h - .12, s * PI / 2, 'z')
def box20(x, z, yaw, c, y=0, L=6.06, open_=False):
    """20피트 화물 상자(골판). open_ 이면 안이 비고 한쪽 문이 열림"""
    w, h = 2.44, 2.59
    with M.at(x, y, z, yaw):
        for s in (-1, 1): dent(s, w, h, L, c, x * 3.1 + z * 7.7 + s + y, .025 if open_ else .13); (M.quad((s * (w / 2 - .05), .15, -s * L / 2), (0, 0, s * L), (0, h - .3, 0), 'corrugated', c, lm=.5) if open_ else None)
        M.quad((-w / 2, h, L / 2), (w, 0, 0), (0, 0, -L), 'corrugated', c, lm=.5); M.quad((w / 2, .15, -L / 2), (-w, 0, 0), (0, h - .3, 0), 'corrugated', c)
        for a in (-1, 1):
            for b in (-1, 1): M.box(a * (w / 2 - .06), 0, b * (L / 2 - .06), .14, h + .01, .14, 'metal', c, col=False, lm=.3)
            for yy in (0, h - .15): M.box(a * (w / 2 - .03), yy, 0, .08, .155, L - .2, 'metal', c, col=False, lm=.3); M.box(0, yy, a * (L / 2 - .03), w - .2, .155, .08, 'metal', c, col=False, lm=.3)
        if open_: M.quad((-w / 2, .16, L / 2), (w, 0, 0), (0, 0, -L), 'plywood', '#6d5d48'); M.quad((-w / 2, h - .05, -L / 2), (w, 0, 0), (0, 0, L), 'metal', '#55595a', lm=.5); [M.box(s * (w / 2 + .04), .15, L / 2 + .6, .06, h - .3, 1.18, 'corrugated', c) for s in (-1, 1)]; [M.col(s * (w / 2 - .04), 0, 0, .1, h, L, 'metal') for s in (-1, 1)]; M.col(0, 0, -L / 2 + .05, w, h, .1, 'metal'); M.col(0, 0, 0, w, .16, L, 'metal'); M.col(0, h - .1, 0, w, .1, L, 'metal')
        else: M.quad((-w / 2, .15, L / 2), (w, 0, 0), (0, h - .3, 0), 'metal', c); M.decal('d_run2', 0, h / 2, L / 2 + .002, w - .1, h - .2, 0, 'z'); M.decal('d_run', 0, h / 2, -L / 2 - .002, w - .1, h - .2, PI, 'z'); [M.pipe([(q, .2, L / 2 + .03), (q, h - .2, L / 2 + .03)], .018, 'metal', '#a5a7a6', n=5, lod=1) for q in (-.8, -.25, .25, .8)]; M.col(0, 0, 0, w, h, L, 'metal')
def flood(x, z, h=11):
    M.cyl(x, 0, z, .13, h, 'metal', '#6d7275', r2=.08, n=10, col=False); M.col(x, 0, z, .3, h, .3, 'metal'); M.box(x, 0, z, .6, .35, .6, *CON); M.ring((x, h - .1, z), (0, 1, 0), .55, .05, 'metal', '#5f6568', n=14, lod=0)
    for i in range(6):
        with M.at(x, h - .3, z, i * PI / 3): M.box(0, 0, .6, .34, .26, .14, 'metal', '#3f4447', col=False, lm=.1); M.quad((-.14, .03, .673), (.28, 0, 0), (0, .2, 0), 'metal', '#c9cac4', lm=.1)
def hoard(x, y, z, yaw, w, h, n): M.panel(n, x, y, z, w, h, yaw, depth=.03)

# ---------- 땅 ----------
M.add_tex('yard', {**M.texinfo['concrete_stain'], 'wet': 1}); ROAD = ('asphalt_fine', '#5b5c5f'); G0 = ('yard', '#575652')
for a, b, c, e, m in ((-36, -36, 36, -3, G0), (-36, -3, 36, 7, ROAD), (-36, 7, -11, 36, G0), (-11, 7, 11, 36, ('yard', '#504e4a')), (11, 7, 36, 36, G0)): M.quad((a, 0, e), (c - a, 0, 0), (0, 0, b - e), *m)
for a, b, c, e in ((-110, -110, 110, -36), (-110, 36, 110, 110), (-110, -36, -36, 36), (36, -36, 110, 36)): M.quad((a, -.01, e), (c - a, 0, 0), (0, 0, b - e), *G0, lm=.05)
M.J['ground'] = 'concrete'
for x in np.arange(-34, 35, 4.0): M.decal('p_y', x, 0, -2.6, .1, 4, yaw=PI / 2); M.decal('p_y', x, 0, 6.6, .1, 4, yaw=PI / 2)
for z in range(9, 36, 4): M.decal('p_y', -5.5, 0, z, .1, 4); M.decal('p_y', 7.5, 0, z, .1, 4)
for x, z, a in ((-14, 2, PI / 2), (8, 2, -PI / 2), (1, 12.5, 0), (1, 31, 0)): M.decal('p_arr', x, 0, z, .9, 3, yaw=a)
for x, z, a in ((-19.6, 9.3, 0), (-10.9, 19, PI / 2), (24, 21.4, 0), (-1, -14.6, 0)): M.decal('p_hz', x, 0, z, 4, 1, yaw=a)
M.decal('p_np', -19.6, 0, 8, 3, 1); M.decal('p_np', 14.5, 0, 26, 3, 1, yaw=PI / 2)
for z in (-2.9, 7.1): M.box(0, .002, z, 71, .012, .32, 'metal', '#3c3f41', col=False, lm=.1)     # 배수구 덮개
for n, L_ in (('d_oil', ((-3, 3, 3), (9, -6, 2.4), (-20, 15, 1.8), (-16.5, -16, 2.6), (23, -19, 2.6), (2, -22, 2.4), (6, 27, 1.8), (-27, 3, 2))), ('d_rust', ((-23, -17, 3.4), (-9, -12, 3), (13, -13, 3), (28, -21.5, 3), (13, 6, 2.6), (-31, -25, 3.4), (17, 24, 3))), ('d_dirt', ((-34, 8, 5), (34, 24, 5), (0, 34, 6), (-10, -33, 5), (6, -34, 5), (34, -4, 4))), ('d_spore', ((-20, -23, 3), (-30, 30, 3), (5, -11, 2.4), (30, 22, 2.4), (-13.5, 31, 3))), ('d_wet', ((-8, -3, 5), (3, 16, 6), (16, 2, 5), (-28, 6, 5), (10, 32, 5), (-5, -32, 5))), ('d_crack', ((-6, 5, 2), (4, 20, 2.4), (-32, -12, 2), (16, 30, 2), (1, -33, 2)))):
    for x, z, s in L_: M.decal(n, x, 0, z, s, s, yaw=r.uniform(0, 6))

# ---------- 배관 다리 ----------
CX = np.arange(-30, 31, 6.0); Zn, Zs = -8.0, -3.0; WZ = -6.0    # 북쪽 반은 통로, 남쪽 반은 배관
for x in CX:
    for z in (Zn, Zs): hcol(x, 0, z, 7.0)
    beam(x, Zn, x, Zs, H - .2, .34); beam(x, Zn, x, Zs, 6.9, .34)
for z in (Zn, Zs):
    beam(-30, z, 30, z, H - .2, .3); beam(-30, z, 30, z, 6.9, .3)
    for i in range(len(CX) - 1):
        if i % 3 == 0: brace((CX[i], .3, z), (CX[i + 1], H - .5, z)) if i not in (6,) else None; M.col((CX[i] + CX[i + 1]) / 2, 2.2, z, 2.4, 1.0, .1, 'metal') if False else None
        brace((CX[i], H, z), (CX[i + 1], 6.6, z), .035); brace((CX[i + 1], H, z), (CX[i], 6.6, z), .035)
deck(-30.15, Zn, 30.15, WZ, H); deck(-29, WZ, -28, Zs, H); deck(15, WZ, 17, Zs, H)
# 남북 다리
NZ = np.arange(3, 28, 6.0)
for z in NZ:
    for x in (12, 17): hcol(x, 0, z, 7.0)
    beam(12, z, 17, z, H - .2, .34); beam(12, z, 17, z, 6.9, .34)
for x in (12, 17): beam(x, Zs, x, 27, H - .2, .3); beam(x, Zs, x, 27, 6.9, .3); [brace((x, H, a), (x, 6.6, a + 6), .035) for a in (-3, 3, 15, 21)]
deck(15, Zs, 17, 27, H)
# 난간
rl((-22, Zn), (-30.15, Zn), (-30.15, WZ), (-29, WZ), (-29, Zs)); rl((-28, Zs), (-28, WZ), (15, WZ), (15, 27), (17, 27), (17, 14.6)); rl((17, 13), (17, WZ), (30.15, WZ), (30.15, Zn), (21, Zn)); rl((20, Zn), (-20.6, Zn))
fst(-28.5, 0, -3 + 24 * .28, '-z')
# 배관(아래 단: 통로 옆, 위 단: 다리 위)
def run(z, y, x0, x1, R, c, dn0=None, dn1=None, fl=6): M.pipe(([(x0, dn0, z)] if dn0 is not None else []) + [(x0, y, z), (x1, y, z)] + ([(x1, dn1, z)] if dn1 is not None else []), R, 'metal' if c[0] != '!' else 'rust_paint', c.strip('!'), bend=R * 2.2, flange=fl, n=max(8, int(8 + R * 22)))
for i, (z, R, c, x0) in enumerate(((-5.4, .22, '#7d8285', -27.5), (-4.75, .17, '!#8b7a5e', -26.6), (-4.2, .26, '#6f7577', -25.5), (-3.55, .13, '#8f8350', -24.6))):
    X = 12.5 + i * .68; zz = 26.2 - i * .4; M.pipe([(x0, .1, z), (x0, H + .05 + R, z), (X, H + .05 + R, z), (X, H + .05 + R, zz), (X, .1, zz)], R, 'rust_paint' if c[0] == '!' else 'metal', c.strip('!'), bend=max(.3, R * 2), flange=6, n=int(8 + R * 24))
M.col(-6.5, H, -4.5, 42.4, .7, 2.3, 'metal'); M.col(13.6, H, 11.7, 2.5, .7, 29.5, 'metal')
for z, y, x0, x1, R, c in ((-7.5, 7.2, -33, 33, .3, '#82878a'), (-6.7, 7.1, -33, 24, .2, '!#7d6a52'), (-5.9, 7.15, -20, 33, .25, '#747b7e'), (-5.1, 7.05, -33, 33, .15, '#9a8b4e'), (-4.3, 7.25, -33, 12.8, .35, '#8d9294')): run(z, y, x0, x1, R, c, 0 if abs(x0) == 33 else None, 0 if x1 == 33 else None); [M.col(q, 0, z, 2 * R, 7, 2 * R, 'metal') for q in (x0, x1) if abs(q) == 33]
for x, R, c in ((13.2, .3, '#848a8c'), (14.3, .2, '!#86745a'), (15.6, .15, '#9a8b4e')): M.pipe([(x, 7.2, Zs - 3), (x, 7.2, 26.6)], R, 'rust_paint' if c[0] == '!' else 'metal', c.strip('!'), flange=6, n=12)
for z, x in ((-4.2, 20), (-4.9, 21), (-3.6, 22.2)): M.pipe([(x, .2, z), (x, H + .3, z), (29, H + .3, z), (29, .2, z)], .16, 'metal', '#7c8183', bend=.35, flange=4)
M.col(25, H, -4.2, 9.5, .6, 1.8, 'metal')

# ---------- 증류탑 (북서) ----------
P0 = (-26, -26, -12, -15); HO = [(-24.7, -22.2, -21.3, -18.8), (-17.3, -20.3, -14.7, -17.7), (-16.5, -24.0, -14.5, -22.0)]; deck(*P0, H, HO)
for x in (-26, -19, -12):
    for z in (-26, -20.5, -15):
        if x == -12 and z == -20.5: continue
        hcol(x, 0, z, 8.4 if x < -18 else H)
for z in (-26, -15): beam(-26, z, -12, z, H - .2); beam(-26, z, -19, z, 8.2)
for x in (-26, -19, -12): beam(x, -26, x, -15, H - .2); (beam(x, -26, x, -15, 8.2) if x < -18 else None)
deck(-26, -26, -19, -15, 2 * H, [HO[0]]); [brace((x, H, -15), (x + 7, 8, -15)) for x in (-26,)]; brace((-26, .3, -26), (-26, H - .5, -20.5)); brace((-12, .3, -26), (-19, H - .5, -26)); brace((-26, H, -26), (-26, 8, -20.5))
tower(-23, -20.5, 1.5, 19, ('metal', '#8f9596'), 'n_t3', rings=(12.4, 16.2)); tower(-16, -19, 1.1, 16, ('metal', '#8a8674'), rings=(9.5, 13.2)); tower(-15.5, -23, .8, 13, ('metal', '#7f8688'), rings=(10,))
deck(-22, -15, -20.6, Zn, H); rl((-22, Zn), (-22, -15), (-26, -15), (-26, -25)); rl((-20.6, Zn), (-20.6, -15), (-12, -15), (-12, -24), (-11, -24), (-11, -26)); rl((-11, -26), (-26, -26)); deck(-12, -26, -11, -24, H); [M.box(-11.1, 0, z, .1, H - .2, .1, *ST2, lm=.2, surf='metal') for z in (-25.9, -24.1)]; rl((-12.0, -25.9), (-12.0, -24.5)) if False else None
fst(-26.5, 0, -18.28, '-z'); deck(-27.25, -26.2, -26, -25, H); rl((-27.25, -25), (-27.25, -26.2), (-26, -26.2)); [M.box(-27.2, 0, z, .1, H - .2, .1, *ST2, lm=.2, surf='metal') for z in (-26.1, -25.1)]
fst(-12.6, H, -25.5, '-x'); rl((-19, -24.97), (-19, -15), (-26, -15), (-26, -26), (-19.05, -26), y=2 * H)
M.pipe([(-21.6, 10.5, -20.5), (-19.5, 10.5, -20.5), (-19.5, 10.5, -19), (-17.1, 10.5, -19)], .2, 'metal', '#8b9092', bend=.4, flange=3); M.pipe([(-23, 19, -20.5), (-23, 19.8, -20.5), (-27.3, 19.8, -20.5), (-27.3, 9.3, -20.5), (-27.3, 9.3, -13), (-27.3, 7.2, -13), (-27.3, 7.2, -7.5)], .24, 'metal', '#82878a', bend=.5, flange=4); M.pipe([(-16, 16, -19), (-16, 16.6, -19), (-13.2, 16.6, -19), (-13.2, 7.1, -19), (-13.2, 7.1, -6.7)], .18, 'rust_paint', '#7d6a52', bend=.4, flange=4); M.pipe([(-15.5, 11.5, -22.2), (-15.5, 11.5, -20.1)], .12, 'metal', '#8b9092')
ladder(-21.45, 2 * H, -20.5, 8, PI / 2); ladder(-16, H, -17.85, 9.3)
drum(-21.5, 0, -16.8, .75, 4.2, PI / 2, ('metal', '#8a8f8d')); drum(-14.8, 0, -16.2, .55, 3, PI / 2, ('metal', '#87806a')); pump(-24.3, -24.3, .0); pump(-22.5, -24.3, .0); pump(-13.6, -21, PI / 2, '#5d6b42'); drum(-22.2, H, -24.6, .5, 2.6, PI / 2, ('metal', '#8a8f8d'), .35); drum(-13.4, H, -16.6, .42, 2, 0, ('metal', '#9a9686'), .3) if False else None
valve(-18, -12.4, [[-18.6, 1.1, -10.6, 0, .25, 1], [-16.8, .5, -13.4, .3, 1, 0]], PI)
# 파란 상자 탱크(높은 다리 위)
for a in (-10.9, -7.1):
    for b in (-13.6, -10.4): hcol(a, 0, b, 7.6)
beam(-10.9, -13.6, -7.1, -13.6, 7.6); beam(-10.9, -10.4, -7.1, -10.4, 7.6); beam(-10.9, -13.6, -10.9, -10.4, 7.6); beam(-7.1, -13.6, -7.1, -10.4, 7.6); brace((-10.9, .3, -13.6), (-7.1, 7.2, -13.6)); brace((-10.9, .3, -10.4), (-10.9, 7.2, -13.6))
M.box(-9, 7.6, -12, 4.6, 3.9, 4.0, 'metal', '#3f5d7a', col=False); M.box(-9, 11.5, -12, 4.8, .12, 4.2, 'metal', '#4c5f70', col=False); [M.box(-11.33 + i * .93, 7.6, -9.97, .08, 3.9, .07, 'metal', '#35506a', col=False, lm=.2) for i in range(6)]; [M.box(-6.68, 7.6, -13.9 + i * .95, .07, 3.9, .08, 'metal', '#35506a', col=False, lm=.2) for i in range(5)]; M.pipe([(-9, 7.6, -12), (-9, 7.1, -12), (-9, 7.1, -7.5)], .2, 'metal', '#82878a', bend=.3); M.panel('n_co', -9, 9.1, -9.92, 3.4, .64)
# ---------- 굴뚝 ----------
def stack(x, z, R, h, top=True):
    k = 8; [M.cyl(x, i * h / k, z, R * (1 - .35 * i / k), h / k, 'concrete' if i < k - 3 or not top else 'plaster', '#8f8d88' if i < k - 3 or not top else ('#9a4436' if (k - i) % 2 else '#c4c0b6'), r2=R * (1 - .35 * (i + 1) / k), n=22, cap='Y' if i == k - 1 else '', col=False, lm=.5 if abs(x) < 36 else .1) for i in range(k)]
stack(-31.5, -31, 1.5, 30); bigcol(-31.5, 0, -31, 1.5, 12, 'concrete', 7); ladder(-31.5, 0, -29.46, 11); M.pipe([(-30.2, 5.5, -30), (-27.3, 5.5, -28.6), (-27.3, 5.5, -26.6)], .5, 'rust_paint', '#6f655a', bend=.8, n=16); M.box(-27.3, 5, -28.2, .2, .1, .2, *ST2, col=False)
M.box(-32.5, 0, -25.5, 3.4, 2.6, 3.6, 'rust_paint', '#77756c'); M.box(-32.5, 2.6, -25.5, 3.6, .1, 3.8, 'metal', '#55595a', col=False); M.panel('gear', -30.78, .9, -25.5, 1, 1.6, PI / 2)

# ---------- 압축기동 (북) ----------
K = (-6, -30, 4, -16); WL = ('corrugated', '#86898a'); WI = ('corrugated', '#9a9c98'); BS = ('concrete', '#8b8984')
def shell(x0, z0, x1, z1, h, holes, t=.22, base=1.1, wl=WL, wi=WI):
    """쇠골조 건물 벽 네 면: 아래는 콘크리트, 위는 골함석. holes={'z':[(축 좌표 시작,폭,아래,위)],…}"""
    for s, a, b, c, e in (('z', x1, z0 + t / 2, x0, z0 + t / 2), ('Z', x0, z1 - t / 2, x1, z1 - t / 2), ('x', x0 + t / 2, z0, x0 + t / 2, z1), ('X', x1 - t / 2, z1, x1 - t / 2, z0)):
        pass
    for s in 'zZxX':
        H_ = holes.get(s, [])
        if s == 'z': P = (x0, z0 + t / 2, x1, z0 + t / 2); o = lambda q, w: q - x0
        if s == 'Z': P = (x1, z1 - t / 2, x0, z1 - t / 2); o = lambda q, w: x1 - q - w
        if s == 'x': P = (x0 + t / 2, z1, x0 + t / 2, z0); o = lambda q, w: z1 - q - w
        if s == 'X': P = (x1 - t / 2, z0, x1 - t / 2, z1); o = lambda q, w: q - z0
        A = [(o(q, w), w, a, min(b, base)) for q, w, a, b in H_ if a < base]; U = [(o(q, w), w, max(0, a - base), b - base) for q, w, a, b in H_ if b > base]
        M.wall(*P, 0, base, t, *BS, holes=A, inner=BS); M.wall(*P, base, h - base, t * .6, *wl, holes=U, inner=wi)
def gable(x0, z0, x1, z1, h, rise, c='#70767a', over=.35, axis='z'):
    """맞배지붕(마루가 axis 방향) + 안쪽 천장"""
    cx = (x0 + x1) / 2; cz = (z0 + z1) / 2
    if axis == 'z':
        for s in (-1, 1): e = cx + s * ((x1 - x0) / 2 + over); M.poly([(cx, h + rise, z0 - over), (cx, h + rise, z1 + over), (e, h - .1, z1 + over), (e, h - .1, z0 - over)][::-s], 'corrugated', c); M.poly([(cx, h + rise - .12, z0), (cx, h + rise - .12, z1), (e - s * over, h - .1, z1), (e - s * over, h - .1, z0)][::s], 'corrugated', '#8d8f8c', lm=.6)
        for z, s in ((z0, -1), (z1, 1)): M.poly([(x0, h - .02, z), (x1, h - .02, z), (cx, h + rise, z)][::s], 'corrugated', '#86898a'); M.poly([(x0, h - .02, z - s * .15), (x1, h - .02, z - s * .15), (cx, h + rise, z - s * .15)][::-s], 'corrugated', '#9a9c98', lm=.5)
    else:
        for s in (-1, 1): e = cz + s * ((z1 - z0) / 2 + over); M.poly([(x0 - over, h + rise, cz), (x1 + over, h + rise, cz), (x1 + over, h - .1, e), (x0 - over, h - .1, e)][::s], 'corrugated', c); M.poly([(x0, h + rise - .12, cz), (x1, h + rise - .12, cz), (x1, h - .1, e - s * over), (x0, h - .1, e - s * over)][::-s], 'corrugated', '#8d8f8c', lm=.6)
        for x, s in ((x0, -1), (x1, 1)): M.poly([(x, h - .02, z0), (x, h - .02, z1), (x, h + rise, cz)][::-s], 'corrugated', '#86898a'); M.poly([(x - s * .15, h - .02, z0), (x - s * .15, h - .02, z1), (x - s * .15, h + rise, cz)][::s], 'corrugated', '#9a9c98', lm=.5)
    M.col(cx, h, cz, x1 - x0, .4, z1 - z0, 'metal'); M.col(cx, h + .4, cz, (x1 - x0) * (.6 if axis == 'z' else 1), rise * .5, (z1 - z0) * (1 if axis == 'z' else .6), 'metal')
def trusses(x0, z0, x1, z1, h, rise, step=4, axis='z'):
    L = (z1 - z0) if axis == 'z' else (x1 - x0); n = round(L / step)
    for i in range(1, n):
        if axis == 'z': z = z0 + L * i / n; beam(x0 + .1, z, x1 - .1, z, h, .22, .12); c = (x0 + x1) / 2; brace((c, h, z), (c, h + rise - .15, z)); brace(((x0 + c) / 2, h + rise / 2 - .1, z), (c, h, z)); brace(((x1 + c) / 2, h + rise / 2 - .1, z), (c, h, z)); [hcol(q, 0, z, h - .2, .22, col=False) for q in (x0 + .34, x1 - .34)]; [M.col(q, 0, z, .22, h, .22, 'metal') for q in (x0 + .34, x1 - .34)]
        else: x = x0 + L * i / n; beam(x, z0 + .1, x, z1 - .1, h, .26, .14); c = (z0 + z1) / 2; brace((x, h, c), (x, h + rise - .15, c)); brace((x, h + rise / 2 - .1, (z0 + c) / 2), (x, h, c)); brace((x, h + rise / 2 - .1, (z1 + c) / 2), (x, h, c)); [hcol(x, 0, q, h - .2, .24, col=False) for q in (z0 + .36, z1 - .36)]; [M.col(x, 0, q, .24, h, .24, 'metal') for q in (z0 + .36, z1 - .36)]
shell(*K, 5, {'Z': [(-3, 3.4, 0, 3.0)], 'z': [(-5, 1.0, 0, 2.1)], 'x': [(-24, 1.0, 0, 2.1), (-20, 2.4, 2.2, 3.4), (-29, 2.4, 2.2, 3.4)], 'X': [(-28, 3.0, 0, 2.8), (-21, 2.4, 2.2, 3.4)]}); gable(*K, 5, 1.5); trusses(*K, 5, 1.5, 4.66); M.quad((-5.8, .012, -16.2), (9.6, 0, 0), (0, 0, -13.6), 'concrete_floor')
for x, z, w in ((-5.89, -20 + 1.2, 2.4), (-5.89, -29 + 1.2, 2.4)): M.quad((x, 2.2, z - 1.2), (0, 0, 2.4), (0, 1.2, 0), 'glass', '#b9c6c2', double=True, lm=.3)
M.quad((3.89, 2.2, -18.6), (0, 0, -2.4), (0, 1.2, 0), 'glass', '#b9c6c2', double=True, lm=.3)
M.prop('old_military_compressor', -1.2, 0, -21.5, 0, 1.7); M.prop('old_military_compressor', -1.2, 0, -26, PI, 1.7); drum(2.4, 0, -19, .5, 2.6, 0, ('metal', '#6f7f6a'), .3); drum(-4.6, 0, -27.3, .5, 2.4, 0, ('metal', '#6f7f6a'), .3); M.pipe([(2.4, 1.4, -19.6), (2.4, 4.1, -19.6), (-4.6, 4.1, -19.6), (-4.6, 4.1, -27), (-4.6, 1.4, -27)], .1, 'metal', '#8a8d88', bend=.25, flange=3); M.prop('tool_cart', 3, 0, -24, PI / 2); M.prop('metal_office_desk', -4.9, 0, -17.2, 0) ; M.prop('utility_box_01', 3.6, 0, -29.2, -PI / 2); M.decal('d_oil', -1.2, .012, -23.6, 2.6, 2.6)
for z in (-19, -23.5, -27.5): M.lamp(-1, 4.72, z, 1.3, .16, 11)
box_sign(M, 'n_comp', -1.3, 3.3, -15.95, 2.8, .6, 0, .08); M.panel('n_ppe', 2.2, 1.3, -15.97, .7, .88); M.panel('n_hv', -5.0 + 1.5, 1.3, -30.02, .6, .6, PI)

# ---------- 탱크장 (북동) ----------
def wallrun(x0, z0, x1, z1, h=.9, t=.25):
    L = math.hypot(x1 - x0, z1 - z0); M.box((x0 + x1) / 2, 0, (z0 + z1) / 2, abs(x1 - x0) + t, h, abs(z1 - z0) + t, *CON)
for a in ((8.5, -32, 8.5, -29), (8.5, -27, 8.5, -11), (8.5, -11, 17, -11), (19, -11, 33, -11), (33, -11, 33, -32), (33, -32, 23.2, -32), (20.85, -32, 8.5, -32)): wallrun(*a)
def tank(x, z, R, h, c, n):
    M.cyl(x, 0, z, R + .25, .25, *CON, n=36, col=False); M.lathe(x, .25, z, [(R, 0), (R, h), (R + .06, h), (R + .06, h + .1), (R * .5, h + R * .09), (0, h + R * .12)], *c, n=36, lm=.9); bigcol(x, 0, z, R, h + .4)
    for q in np.arange(1.8, h, 1.75): M.ring((x, .25 + q, z), (0, 1, 0), R + .012, .05, *c, n=36)
    M.ring((x, h + 1.3, z), (0, 1, 0), R - .1, .035, 'metal', RAIL, n=32, lod=0); [M.box(x + math.cos(a) * (R - .1), h + .3, z + math.sin(a) * (R - .1), .035, 1.05, .035, 'metal', RAIL, col=False, lm=.1) for a in np.linspace(0, 2 * PI, 17)[:-1]]
    for a in np.linspace(.3, 6, 5): M.panel('d_drip' if False else n, x, h * .58, z + R + .07, 1.5, .56) if a < .4 else None
    M.pipe([(x - R * .5, 1.0, z + R * .8), (x - R * .5, 1.0, z + R + .7), (x - R * .5, .15, z + R + .7)], .14, 'metal', '#7c8183', bend=.25, flange=1)
tank(13.3, -20.5, 4, 7.2, ('metal', '#a3a294'), 'n_t0'); tank(27.7, -16.2, 4.3, 6.4, ('metal', '#a2a7a6'), 'n_t1'); tank(27.7, -26.8, 4, 7.4, ('metal', '#99978a'), 'n_t2')
deck(20, -24, 21, Zn, H); rl((20, Zn), (20, -24)); rl((21, -24), (21, Zn)); fst(20.5, 0, -30.72, '+z'); [hcol(x, 0, z, H - .2, .2) for x in (19.95, 21.05) for z in (-12.5, -18, -23.8)]; [beam(20, z, 21, z, H - .2, .2) for z in (-12.5, -18, -23.8)]
M.pipe([(13.3, .5, -16.2), (13.3, .5, -12.6), (18.6, .5, -12.6), (18.6, .5, -9.6), (18.6, H - .5, -9.6)], .15, 'metal', '#7c8183', bend=.3, flange=3) ; M.col(16, 0, -12.6, 5.4, .7, .32, 'metal'); M.col(18.6, 0, -11.1, .32, .7, 3.2, 'metal'); M.pipe([(23.4, .5, -16), (22.3, .5, -16), (22.3, .5, -9.4), (22.3, H - .5, -9.4)], .15, 'metal', '#8b7a5e', bend=.3, flange=3); M.col(22.3, 0, -12.7, .32, .7, 6.8, 'metal')
valve(23.8, -21.4, [[24.6, .8, -21.2, -1, .2, .3], [22.5, .4, -22, 0, 1, 0]], -PI / 2); M.panel('n_fire', 12, .22, -10.86, 1.8, .6); M.panel('n_fire', 27, .22, -10.86, 1.8, .6); M.panel('n_no', 8.37, .22, -18, 1.6, .58, -PI / 2)

# ---------- 창고 (남서) ----------
Wh = (-32, 10, -12, 28); WH = 6.6
shell(*Wh, WH, {'z': [(-21.6, 4, 0, 4), (-15, 1.0, 0, 2.1)] + [(a, 3, 4.9, 6.1) for a in (-30.5, -18.5)], 'X': [(17, 4, 0, 4)] + [(a, 3, 4.9, 6.1) for a in (11.5, 23.5)], 'Z': [(-31, 1.0, 0, 2.1)] + [(a, 3, 4.9, 6.1) for a in (-27, -21, -15.5)], 'x': [(a, 3, 4.9, 6.1) for a in (12, 18, 23.6)]}); gable(*Wh, WH, 1.9, axis='x'); trusses(*Wh, WH, 1.9, 5, 'x'); M.quad((-31.8, .012, 27.8), (19.6, 0, 0), (0, 0, -17.6), 'concrete_floor', '#85847e')
for s, L_ in (('z', (-30.5, -18.5)), ('Z', (-27, -21, -15.5)), ('x', (12, 18, 23.6)), ('X', (11.5, 23.5))):
    for a in L_: M.quad(*{'z': ((a + 3, 4.9, 10.11), (-3, 0, 0)), 'Z': ((a, 4.9, 27.89), (3, 0, 0)), 'x': ((-31.89, 4.9, a), (0, 0, 3)), 'X': ((-12.11, 4.9, a + 3), (0, 0, -3))}[s], (0, 1.2, 0), 'glass', '#b9c6c2', double=True, lm=.3)
MZ = 3.3; mz = (-31.78, 18, -25, 27.78)
M.quad((mz[0], MZ, mz[3]), (mz[2] - mz[0], 0, 0), (0, 0, mz[1] - mz[3]), 'plywood', '#7d6a4e'); M.quad((mz[0], MZ - .2, mz[1]), (mz[2] - mz[0], 0, 0), (0, 0, mz[3] - mz[1]), 'plaster', '#a5a29a'); M.quad((mz[0], MZ - .2, mz[1] - 0), (0, 0, 0.001), (0, .2, 0), *CON) if False else None
M.quad((mz[2], MZ - .2, mz[1]), (mz[0] - mz[2], 0, 0), (0, .2, 0), *STL); M.quad((mz[2], MZ - .2, mz[3]), (0, 0, mz[1] - mz[3]), (0, .2, 0), *STL); M.col((mz[0] + mz[2]) / 2, MZ - .2, (mz[1] + mz[3]) / 2, mz[2] - mz[0], .2, mz[3] - mz[1], 'wood')
SW = ('plaster', '#a19e92'); M.wall(-25.08, 18.1, -31.78, 18.1, 0, MZ - .2, .14, *SW, holes=[(.92, 1.0, 0, 2.1), (2.6, 2.6, 1.0, 2.2)], inner=SW); M.wall(-25.08, 27.78, -25.08, 18.03, 0, MZ - .2, .14, *SW, holes=[(5.78, 1.0, 0, 2.1)], inner=SW); M.wall(-31.78, 23.4, -25.1, 23.4, 0, MZ - .2, .14, *SW, holes=[(3.78, 1.0, 0, 2.1)], inner=SW)
fst(-19.45, 0, 26.5, '-x', 20, 1.0, MZ / 20); rl((-25.05, 27.7), (-25.05, 27.03), y=MZ); rl((-25.05, 25.97), (-25.05, 18), (-31.7, 18), y=MZ)
M.prop('metal_office_desk', -29.5, 0, 22.5, PI); M.prop('drawer_cabinet', -31.2, 0, 20.2, PI / 2); M.prop('round_wooden_table_01', -28.2, 0, 25.8, 0); [M.prop('plastic_monobloc_chair_01', a, 0, b, c) for a, b, c in ((-28.2, 24.6, 0), (-27.2, 26.4, -2.2), (-29.4, 21.4, 2.8))]; M.prop('steel_frame_shelves_03', -31.35, 0, 26.4, PI / 2, .9); M.prop('wall_clock', -28.4, 2.2, 23.3, PI, col=False)
M.lamp(-28.5, MZ - .22, 20.8, 1.2, .14, 9); M.lamp(-28.5, MZ - .22, 25.6, 1.2, .14, 7)
for x in (-27, -21, -15.5):
    for z in (14.3, 23.6): M.lamp(x, 6.0, z, 1.5, .3, 34 if (x, z) in ((-21, 14.3), (-15.5, 23.6)) else 40, gen=(x, z) not in ((-21, 14.3), (-15.5, 23.6)), color='#eef2ff')
def rack3(x, z, n, yaw=0):
    """화물 선반: 기둥 + 단 셋 + 물건"""
    with M.at(x, 0, z, yaw):
        for i in range(n + 1): [M.box(-n * 1.35 + i * 2.7, 0, q, .09, 4.2, .07, 'metal', '#3e5870', col=False, lm=.3) for q in (-.5, .5)]; brace((-n * 1.35 + i * 2.7, .2, -.5), (-n * 1.35 + i * 2.7, 2, .5), .016); brace((-n * 1.35 + i * 2.7, 2, .5), (-n * 1.35 + i * 2.7, 3.9, -.5), .016)
        for yy in (1.5, 2.9): [M.box(0, yy, q, n * 2.7, .12, .05, 'metal', '#a5602c', col=False, lm=.3) for q in (-.5, .5)]; M.box(0, yy + .1, 0, n * 2.7, .03, 1.0, 'plywood', '#8a765a', col=False, lm=.4)
        for i in range(n):
            for yy in (0, 1.63, 3.03):
                for q in (-.65, .65):
                    k = r.integers(6); X = -n * 1.35 + 1.35 + i * 2.7 + q
                    if k < 2: M.box(X, yy, 0, 1.05, r.uniform(.5, 1.0), .85, 'wood', ['#8f7350', '#7d6a50'][k], col=False, lm=.4)
                    elif k == 2: [M.prop('cardboard_box_01', X + a, yy, b, r.uniform(-.2, .2), 1.1, col=False, lm=20) for a, b in ((-.25, -.2), (.27, .2))]
                    elif k == 3 and yy == 0: [M.prop('barrel_03', X + a, yy, 0, r.uniform(0, 6), .9, col=False, lm=24) for a in (-.3, .3)]
                    elif k == 4: M.box(X, yy, 0, 1.1, .7, .9, 'plaster', '#8e959a', col=False, lm=.4)
        M.col(0, 0, 0, n * 2.7, 4.1, 1.05, 'metal')
rack3(-17, 13.4, 2); rack3(-17.3, 24.2, 2); rack3(-28.6, 13.4, 2); rack3(-21.2, 20.2, 2, PI / 2) if False else None
for x, z, a, n in ((-20.6, 21.3, .1, 3), (-23, 16.6, 1.5, 2), (-13.6, 15.2, 0, 2)): [M.box(x, .14 + i * .62, z, 1.15, .6, 1.0, 'wood', '#85704f', yaw=a + i * .05, lm=.4, solid=False) for i in range(n)]; M.box(x, 0, z, 1.2, .13, 1.05, 'wood', '#7b684c', col=False, yaw=a, lm=.3)
def forklift(x, z, yaw):
    with M.at(x, 0, z, yaw):
        c = '#b5862a'; M.bevel(0, .22, -.2, 1.1, .55, 1.7, .08, 'metal', c, col=False); M.bevel(0, .4, -1.0, 1.08, .75, .5, .1, 'metal', '#3a3c3e', col=False); M.box(0, .77, -.5, .5, .12, .45, 'plaster', '#232425', col=False); M.box(0, .85, -.72, .48, .5, .1, 'plaster', '#232425', col=False)
        for a in (-.48, .48): M.pipe([(a, .7, .55), (a, 2.1, .3), (a, 2.1, -.95), (a, .9, -1.15)], .028, 'metal', '#2f3133', n=6, bend=.1); M.box(a * .75, .1, .85, .1, 2.15, .12, 'metal', '#3a3c3e', col=False, lm=.3); M.box(a * .55, .06, 1.35, .11, .04, 1.05, 'metal', '#55585a', col=False, lm=.2); [M.cyl(a * 1.08, q, b, q, .2, 'metal', '#151516', axis='x', cap='Yy', col=False, n=16) for q, b in ((.3, .45), (.24, -.95))]
        M.box(0, 2.1, -.33, 1.0, .04, 1.3, 'metal', '#2f3133', col=False, lm=.3); M.box(0, .4, .88, .9, .5, .05, 'metal', '#3a3c3e', col=False, lm=.2); M.pipe([(0, .75, .25), (0, 1.1, .1)], .02, 'metal', '#222222', n=5); M.ring((0, 1.12, .08), (0, .9, -.4), .17, .025, 'metal', '#222222', n=14, lod=0); M.col(0, 0, 0, 1.2, 2.15, 2.5, 'metal')
forklift(-24, 21.8, PI); forklift(6.6, 4.6, 1.2)
# ---------- 제어동 (남동) ----------
C = (18, 8, 30, 20); RT = 7.8; CW, CI = ('concrete_stain', '#9b9890'), ('plaster', '#a8a69c')
def w4(y, h, hl, wl=CW, wi=CI, t=.22):
    x0, z0, x1, z1 = C; f = {'z': ((x0, z0 + t / 2, x1, z0 + t / 2), lambda q, w: q - x0), 'Z': ((x1, z1 - t / 2, x0, z1 - t / 2), lambda q, w: x1 - q - w), 'x': ((x0 + t / 2, z1, x0 + t / 2, z0), lambda q, w: z1 - q - w), 'X': ((x1 - t / 2, z0, x1 - t / 2, z1), lambda q, w: q - z0)}
    for s in 'zZxX': P, o = f[s]; M.wall(*P, y, h, t, *wl, holes=[(o(q, w), w, a, b) for q, w, a, b in hl.get(s, [])], inner=wi)
w4(0, H - .2, {'x': [(16, 1.0, 0, 2.1)], 'Z': [(22.2, 2.6, 0, 2.7)], 'X': [(13, 1.0, 0, 2.1)], 'z': [(19.5, 1.6, 2.2, 3.2), (25, 1.6, 2.2, 3.2)]}); w4(H, RT - H - .2, {'x': [(13, 1.0, 0, 2.1), (8.8, 3.6, .9, 2.6), (15.2, 3.8, .9, 2.6)], 'Z': [(19, 3, .9, 2.6), (22.6, 3, .9, 2.6), (26.2, 3, .9, 2.6)], 'z': [(21, 1.0, 0, 2.1)], 'X': [(11, 2.4, .9, 2.4)]})
for y, tp, bt, bc in ((H, 'floor_tile', 'plaster', '#aaa89e'), (RT, 'roof', 'plaster', '#b4b2a8')): M.quad((18, y, 20), (12, 0, 0), (0, 0, -12), tp, '#8a8a86' if y == H else '#6b6d6a'); M.quad((18, y - .2, 8), (12, 0, 0), (0, 0, 12), bt, bc); M.col(24, y - .2, 14, 12, .2, 12)
for s in 'zZxX':
    x, z, a, L = side(*C, s)
    with M.at(x, 0, z, a): M.quad((0, H - .2, 0), (L, 0, 0), (0, .2, 0), *CW); M.quad((0, RT - .2, 0), (L, 0, 0), (0, .8, 0), *CW); M.quad((L - .2, RT, -.2), (.4 - L, 0, 0), (0, .6, 0), *CW, lm=.4); M.quad((0, RT + .6, 0), (L, 0, 0), (0, 0, -.2), 'concrete', lm=.4)
M.quad((18.2, .012, 19.8), (11.6, 0, 0), (0, 0, -11.6), 'concrete_floor'); deck(17, 13, 18.0, 14.6, H); [M.box(17.5, H, z, 1.0, 1.05, .04, 'metal', RAIL, col=True, lm=.3) for z in (12.98, 14.62)]
fst(29.5, 0, 7.5, '-x'); deck(21, 6.95, 22.78, 8, H); rl((22.78, 6.97), (21, 6.97), (21, 7.98)); [M.box(a, 0, 7.05, .1, H - .2, .1, *ST2, surf='metal') for a in (21.3, 22.7)]
GL = lambda n, w, h: glasspart(n, w, h)
def glasspart(n, w, h):
    with M.part(n): M.quad((-w / 2, 0, 0), (w, 0, 0), (0, h, 0), 'glass', '#cbd8d4'); [M.box(q, 0, 0, .05, h, .05, 'metal', '#686c6e', col=False) for q in (-w / 2 + .025, 0, w / 2 - .025)]; [M.box(0, q, 0, w, .05, .05, 'metal', '#686c6e', col=False) for q in (0, h - .05)]
glasspart('gp36', 3.6, 1.7); glasspart('gp38', 3.8, 1.7); glasspart('gp30', 3.0, 1.7); glasspart('gp24', 2.4, 1.5)
def gz(n, x, z, yaw, w, h): M.breakable('glass', n, x, H + .9, z, yaw, [(0, 0, 0, w, h, .05)], hp=12, r=w * .45, cy=h / 2, stay=True)
gz('gp36', 18.11, 10.6, PI / 2, 3.6, 1.7); gz('gp38', 18.11, 17.1, PI / 2, 3.8, 1.7); [gz('gp30', x, 19.89, 0, 3.0, 1.7) for x in (20.5, 24.1)]; gz('gp24', 29.89, 12.2, PI / 2, 2.4, 1.5)
for x in (27.7,): [M.box(q, H + .9, 19.89, .05, 1.7, .05, 'metal', '#686c6e', col=False, lm=.2) for q in (26.25, 27.7, 29.15)]
# 1층 배전실: 배전반 줄, 2층 제어실: 조작대
for z in (11.0, 17.3):
    for i in range(7):
        x = 20.6 + i * 1.02
        M.box(x, 0, z, 1.0, 2.1, .8, 'metal', '#8d928f', lm=.4, skip='zZ'); M.quad((x - .5, 0, z + .4), (1, 0, 0), (0, 2.1, 0), 'img:gear', lm=.5); M.quad((x + .5, 0, z - .4), (-1, 0, 0), (0, 2.1, 0), 'img:gear', lm=.5)
M.pipe([(20.6, 3.5, 11), (27, 3.5, 11), (27, 3.5, 17.3), (20.6, 3.5, 17.3)], .12, 'metal', '#8d928f', bend=.2); M.panel('n_hv', 20.06, 1.0, 11, .5, .5, -PI / 2); M.prop('korean_fire_extinguisher_01', 18.6, 0, 15.2, 0, col=False); M.prop('power_box_01', 29.6, .9, 10, -PI / 2, col=False)
for x, z, a in ((20.6, 18.6, PI), (22.6, 18.6, PI), (24.6, 18.6, PI), (19.2, 11, -PI / 2), (19.2, 9.6, -PI / 2)):
    with M.at(x, H, z, a): M.box(0, 0, 0, 1.95, .78, .75, 'metal', '#7c827f', col=False, lm=.4); M.poly([(-.97, .78, .37), (.97, .78, .37), (.97, 1.2, -.2), (-.97, 1.2, -.2)], 'img:con0' if x != 22.6 else 'img:con1', lm=.6) if False else M.quad((-.97, .78, .37), (1.94, 0, 0), (0, .42, -.57), 'img:con0' if x != 22.6 else 'img:con1', lm=.6); M.box(0, .78, -.28, 1.95, .42, .18, 'metal', '#7c827f', col=False, lm=.3); [M.tri((s * .975, .78, .37), (s * .975, .78, -.2), (s * .975, 1.2, -.2), 'metal', '#7c827f', lm=.2) if s > 0 else M.tri((-.975, .78, .37), (-.975, 1.2, -.2), (-.975, .78, -.2), 'metal', '#7c827f', lm=.2) for s in (1, -1)]; M.col(0, 0, 0, 1.95, 1.1, .75, 'metal')
for x, z, a in ((20.6, 17.5, .3), (23, 17.3, -.4), (20.4, 10.6, 1.4)):
    with M.at(x, H, z, a): M.cyl(0, .08, 0, .03, .34, 'metal', '#2a2b2d', n=6, col=False, cap='', lm=.1); [M.box(0, .04, 0, .56, .04, .05, 'metal', '#2a2b2d', col=False, yaw=q, lm=.1) for q in (0, 1.05, 2.1)]; M.box(0, .42, 0, .5, .09, .48, 'plaster', '#2c2b2b', col=False, lm=.2); M.box(0, .55, -.22, .46, .5, .07, 'plaster', '#33353a', col=False, lm=.2)
M.prop('metal_office_desk', 26.4, H, 9.0, 0); M.prop('classic_laptop', 26.4, H + .79, 9.0, .2, col=False); M.prop('drawer_cabinet', 29.4, H, 10, -PI / 2); M.prop('steel_frame_shelves_03', 29.5, H, 15.6, -PI / 2, .9); M.prop('medical_box', 26, H + .79, 8.8, 0, col=False); M.prop('wall_clock', 24, H + 2.5, 8.24, 0, col=False); M.panel('n_safe', 27, H + 2.2, 8.24, 2, .5)
M.lamp(21.5, RT - .22, 11, 1.3, .16, 10); M.lamp(21.5, RT - .22, 17, 1.3, .16, 10); M.lamp(26.5, RT - .22, 14, 1.3, .16, 10); M.lamp(21.5, H - .22, 14.1, 1.3, .16, 10); M.lamp(27.5, H - .22, 14.1, 1.3, .16, 10)
for x, z in ((20, 10), (22.4, 10), (27, 17)): aircon(M, x, RT + .25, z, seed=3, hose=False); M.box(x, RT, z, .8, .25, .3, *CON, col=False)
box_sign(M, 'n_ctl', 24, 3.3, 20.06, 3.2, .7, 0, .08); M.panel('n_co', 24, RT - .1, 20.03, 7, .66); M.panel('n_co', 17.97, RT - .1, 14, 6, .6, -PI / 2); box_sign(M, 'n_wh', -19.6, 4.5, 9.94, 3.4, .74, PI, .08); M.panel('n_safe', -28.6, 1.7, 9.97, 3.2, .8, PI); M.panel('n_evac', -11.97, 4.7, 19, 4.4, 1.1, PI / 2); M.panel('n_ppe', -16, 1.2, 9.98, .72, .9, PI); M.panel('n_no', 17.97, 2.3, 16.5, 1.2, .45, -PI / 2)

# ---------- 문·셔터 ----------
door_part(M, 'd_st', 1.0, 2.08, 'metal', '#6d7f84'); door_part(M, 'd_gl', 1.0, 2.08, 'metal', '#6f7a72', glass=(.16, .5, .84, .9)); shutter_part(M, 'd_s4', 4, 4, '#8d928f'); shutter_part(M, 'd_s3', 3, 2.8, '#8a8d80'); shutter_part(M, 'd_s26', 2.6, 2.7, '#8d928f'); shutter_part(M, 'd_s34', 3.4, 3.0, '#8a8d80')
def dr(part, x, z, yaw, y, w, name, open=0, dir=1, h=2.08, kind='swing'): M.door(part, x, y, z, yaw, w, h, .05, kind, open, name, 'metal'); M.J['doors'][-1]['dir'] = dir; frame(M, x, y, z, yaw, w, h)
dr('d_s34', -3, -16.11, 0, 0, 3.4, '압축기동 셔터', 1, h=3.0, kind='shutter'); dr('d_st', -5, -29.89, 0, 0, 1.0, '압축기동 뒷문', dir=-1); dr('d_st', -5.89, -23, PI / 2, 0, 1.0, '압축기동 옆문', 1, -1); dr('d_s3', 3.89, -25, PI / 2, 0, 3.0, '압축기동 옆 셔터', h=2.8, kind='shutter')
dr('d_s4', -21.6, 10.11, 0, 0, 4, '창고 앞 셔터', 1, h=4, kind='shutter'); dr('d_st', -15, 10.11, 0, 0, 1.0, '창고 쪽문'); dr('d_s4', -12.11, 21, PI / 2, 0, 4, '창고 옆 셔터', h=4, kind='shutter'); dr('d_st', -31, 27.89, 0, 0, 1.0, '창고 뒷문', dir=-1)
dr('d_gl', -27, 18.1, 0, 0, 1.0, '사무실 문', 1, 1); dr('d_st', -25.08, 22, PI / 2, 0, 1.0, '사무실 옆문', dir=1); dr('d_st', -28, 23.4, 0, 0, 1.0, '휴게실 문', 1, 1)
dr('d_gl', 18.11, 17, PI / 2, 0, 1.0, '배전실 문', 0, -1); dr('d_s26', 22.2, 19.89, 0, 0, 2.6, '배전실 셔터', 1, h=2.7, kind='shutter'); dr('d_st', 29.89, 14, PI / 2, 0, 1.0, '배전실 옆문', dir=1); dr('d_gl', 18.11, 14, PI / 2, H, 1.0, '제어실 문', 1, -1); dr('d_st', 21, 8.11, 0, H, 1.0, '제어실 비상문', 0, -1)

# ---------- 마당 ----------
box20(-4.1, 15, 0, '#5d3a2c'); box20(-6.62, 15.3, 0, '#3e566a'); box20(-5.3, 15.1, .0, '#7d7a6c', 2.59); box20(5.8, 21.5, PI / 2, '#46604a', open_=True); box20(-8.6, 26, 0, '#6d4630'); box20(7.0, 11, PI / 2 , '#6a6f72'); box20(24, 27.5, PI / 2, '#3e566a'); box20(17.6, 31.5, 0, '#5d3a2c'); box20(-20, 32.5, PI / 2, '#46604a'); box20(-26.6, 32.7, PI / 2, '#7d7a6c'); box20(24.2, 27.4, PI / 2, '#7d5a30', 2.59)
# 마당을 가로지르는 배관 다리(창고 박공벽 ↔ 남북 다리) + 탑 둘 + 상자 탱크
for x in (-10.6, -1.7, 7.6):
    for z in (18.7, 20.05): hcol(x, 0, z, 6.9)
    beam(x, 18.7, x, 20.05, 6.9, .34); beam(x, 18.7, x, 20.05, 5.5, .2); brace((x, 2.6, 18.7), (x, 5.3, 20.05), .035)
for z in (18.7, 20.05):
    beam(-12, z, 12, z, 6.9, .42, .22); beam(-12, z, 12, z, 5.5, .2)
    for a, b in ((-10.6, -6.15), (-6.15, -1.7), (-1.7, 2.95), (2.95, 7.6)): brace((a, 5.5, z), (b, 6.6, z), .035); hcol(b, 5.5, z, 1.2, .12, col=False) if b in (-6.15, 2.95) else None
for z, R, c in ((18.82, .2, '#7d8285'), (19.3, .15, '!#86745a'), (19.75, .26, '#747b7e'), (20.2, .1, '#9a8b4e')): M.pipe([(-12.1, 7.2, z), (13.2, 7.2, z)], R, 'rust_paint' if c[0] == '!' else 'metal', c.strip('!'), flange=5, n=int(9 + R * 20)); M.cyl(-11.92, 7.2, z, R + .1, .06, 'metal', '#5f6568', axis='x', cap='Yy', col=False, n=12)
M.col(.5, 6.9, 19.4, 25, .7, 1.7, 'metal')
for x, z, R, h, c in ((4.3, 16.2, .9, 15.5, '#8b9092'), (6.7, 16.6, .6, 12, '#86806c')): tower(x, z, R, h, ('metal', c), rings=(8.6, 12.4) if R > .8 else (8.2,)); M.pipe([(x, h, z), (x, h + .6, z), (x + R + .35, h + .6, z), (x + R + .35, 9, z), (x + R + .35, 9, 19.3), (x + R + .35, 7.2, 19.3)], .13, 'metal', '#7c8183', bend=.35, flange=4, n=10); M.box(x, 0, z, R * 2.6, .22, R * 2.6, *CON); M.decal('d_rust', x, 0, z + R + .9, 2.6, 2.2)
M.pipe([(4.3, 1.1, 17.0), (4.3, 1.1, 18.1), (6.7, 1.1, 18.1), (6.7, 1.1, 17.1)], .11, 'metal', '#7c8183', bend=.25, flange=2); M.col(5.5, .9, 18.1, 2.7, .4, .24, 'metal'); ladder(4.3, .3, 15.24, 8.3, PI)
for a in (-10.6, -7.7):
    for b in (14.2, 17.2): hcol(a, 0, b, 7.4)
for a, b, c_, e in ((-10.6, 14.2, -7.7, 14.2), (-10.6, 17.2, -7.7, 17.2), (-10.6, 14.2, -10.6, 17.2), (-7.7, 14.2, -7.7, 17.2)): beam(a, b, c_, e, 7.4); beam(a, b, c_, e, 4.2, .2); brace((a, 4.2, b), (c_, 7.1, e))
M.box(-9.15, 7.4, 15.7, 3.5, 3.0, 3.6, 'metal', '#3f5d7a', col=False); M.box(-9.15, 10.4, 15.7, 3.7, .12, 3.8, 'metal', '#4c5f70', col=False); M.col(-9.15, 7.4, 15.7, 3.5, 3.1, 3.6, 'metal')
for i in range(5): M.box(-10.75 + i * .8, 7.4, 17.53, .08, 3.0, .07, 'metal', '#35506a', col=False, lm=.2); M.box(-7.37, 7.4, 14.05 + i * .83, .07, 3.0, .08, 'metal', '#35506a', col=False, lm=.2)
M.decal('d_run', -9.15, 8.9, 17.505, 3.4, 2.9, 0, 'z'); M.decal('d_run2', -7.395, 8.9, 15.7, 3.5, 2.9, PI / 2, 'z'); M.pipe([(-9.15, 7.4, 16.4), (-9.15, 6.3, 16.4), (-9.15, 6.3, 19.75), (-9.15, 7.1, 19.75)], .16, 'metal', '#7c8183', bend=.3, flange=3)
# 시작 자리 둘레: 팔레트·호스·경고판
def pallet(x, z, a=0, n=1, y=0):
    with M.at(x, y, z, a):
        for k in range(n): [M.box(0, .11 + k * .14, -.5 + i * .25, 1.2, .025, .14, 'wood', '#87745a', col=False, lm=.3, solid=False) for i in range(5)]; [M.box(q, k * .14, 0, .09, .11, 1.1, 'wood', '#6f5f49', col=False, lm=.2, solid=False) for q in (-.55, 0, .55)]
    M.col(x, y, z, 1.15, n * .14, 1.1, 'wood')
pallet(3.4, 25.2, .2, 4); pallet(-3.6, 21.6, -.15, 2); pallet(8.8, 13.6, .1, 5); pallet(-10.9, 24.9, .3, 3)
def hose(P, c='#1d1e20', R=.024):
    P = np.array([P[0], *P, P[-1]], float); Q = []
    for i in range(1, len(P) - 2):
        for t in np.arange(0, 1, .2): a, b, c_, d = P[i - 1:i + 3]; Q.append(.5 * (2 * b + (c_ - a) * t + (2 * a - 5 * b + 4 * c_ - d) * t * t + (3 * b - a - 3 * c_ + d) * t ** 3))
    M.pipe([(q[0], R, q[1]) for q in Q], R, 'metal', c, n=5, lm=.3)
hose(((3.9, 17.4), (2.6, 18.2), (2.2, 20.4), (.9, 21.6), (1.1, 23.2), (2.3, 23.6))); hose(((-2.2, 19.5), (-1.0, 21.2), (-2.4, 22.6), (-4.4, 22.9)), '#5a2a22', .022)
M.panel('n_fire', 5.8, 1.4, 22.77, 1.8, .66); M.panel('n_evac', -4.1, 1.1, 18.1, 2.0, .5); M.prop('WetFloorSign_01', 1.6, 0, 24.0, .6, col=False); M.prop('tool_cart', 2.3, 0, 19.0, .4)
for n, L_ in (('d_tire', ((.2, 24, 2.2, 8, .06), (1.2, 15, 2.2, 8, -.1), (-5, 24.5, 2.2, 7, 1.2), (9.6, 27, 2.2, 7, .1), (-14, 32, 2.2, 7, 1.5), (22, 24, 2.2, 7, 1.5), (-20, 1.5, 2.2, 8, 1.55), (4, 3, 2.2, 8, 1.65), (22, 1.2, 2.2, 8, 1.5), (14.5, 29, 2.2, 7, .5))), ('d_net', ((-1, 22, 5, 5, .4), (7, 29, 5, 5, 2), (-24, 32, 5, 5, 1), (20, 24, 5, 5, 3), (-32, 2, 5, 5, 0), (31, -15, 5, 5, 1))), ('d_net2', ((2, 15, 5, 5, 1), (-9, 30, 5, 5, .7), (28, 32, 5, 5, .2), (-9, -12, 5, 5, 2), (9, -28, 5, 5, 1), (-3, 9, 5, 5, 3))), ('d_oil', ((.8, 22.6, 2.2, 2, 1), (-2, 27, 2.6, 2.2, 2), (5.5, 18.6, 2.4, 2, .4), (-9, 15.8, 2.8, 2.6, 0), (8.8, 23.8, 2, 2, 3))), ('d_wet', ((-.6, 19.2, 4, 3.4, .5), (2, 27.5, 4.5, 4, 1), (-9, 20.6, 4, 4, 2))), ('d_dirt', ((-3.6, 18.6, 3, 2, 0), (7, 12.9, 6, 2, 0), (-8.6, 29.6, 3, 2.4, 1)))):
    for x, z, w_, h_, a in L_: M.decal(n, x, 0, z, w_, h_, yaw=a, lift=.006 if n[2] in 'tn' else .01)
for i in range(4): M.decal('p_y', -1.6 + i * 3.1, 0, 33.2, .1, 4)
def truck(x, z, yaw):
    """빈 화물차: 앞칸 + 긴 짐칸"""
    with M.at(x, 0, z, yaw):
        c = '#5f7480'; sec = [(.0, .55, 1.15), (.0, 1.5, 1.2), (-.12, 1.75, 1.2), (-.45, 2.75, 1.12), (-.65, 2.9, 1.0), (-2.0, 2.95, 1.0), (-2.05, .55, 1.15)]; Z = 5.1
        for s in (1, -1): M.poly([(s * w_, y_, Z + z_) for z_, y_, w_ in sec][::-s], 'metal', c)
        for (a, b, w1), (a2, b2, w2) in zip(sec[:-1], sec[1:]): gl = 1.7 < b < 2.0; M.poly([(-w1, b, Z + a), (w1, b, Z + a), (w2, b2, Z + a2), (-w2, b2, Z + a2)], 'gloss:car_glass' if gl else 'metal', None if gl else c)
        for s in (1, -1): M.poly([(s * 1.19, 1.72, Z - .3), (s * 1.19, 1.72, Z - 1.45), (s * 1.13, 2.6, Z - 1.45), (s * 1.13, 2.6, Z - .58)][::s], 'gloss:car_glass', lm=.2); [M.box(s * 1.17, .75, Z + q, .05, 1.9 if q < -1 else 1.0, .02, 'metal', '#20262a', col=False, lm=.1, solid=False) for q in (-1.5, -.24)]; M.box(s * 1.2, 1.45, Z - 1.3, .05, .04, .2, 'metal', '#1d1f21', col=False, lm=.1); M.box(s * 1.12, .32, Z - .75, .26, .1, .5, 'metal', '#2c3033', col=False, lm=.1); M.box(s * 1.35, 1.7, Z - .1, .2, .5, .08, 'metal', '#202224', col=False, lm=.1); M.box(s * .85, .75, Z + .02, .34, .2, .05, 'metal', '#c9c8be', col=False, lm=.1)
        M.box(0, .5, Z + .02, 2.3, .22, .1, 'metal', '#3a3d40', col=False, lm=.2); M.quad((-.9, 1.0, Z + .012), (1.8, 0, 0), (0, .4, 0), 'metal', '#24272a', lm=.2); M.quad((1.15, .55, Z - 2.05), (-2.3, 0, 0), (0, 2.4, 0), 'metal', c); M.box(0, .75, -1, .8, .25, 9, 'metal', '#2c2e30', col=False, lm=.3); M.box(0, 1.05, -1.1, 2.4, .12, 7.6, 'plywood', '#665844', col=False)
        for s in (1, -1): [M.box(s * 1.2, 1.17, -4.5 + i * 1.7, .06, .9, .08, 'metal', '#50565a', col=False, lm=.2) for i in range(5)]; M.box(s * 1.2, 1.2, -1.1, .04, .7, 7.5, 'wood', '#77705f', col=False); [M.cyl(s * 1.0, .5, q, .5, .34, 'metal', '#171718', axis='x', cap='Yy', col=False, n=20) for q in (Z - 1.1, -2.4, -3.7)]; [M.cyl(s * 1.18, .5, q, .24, .02, 'metal', '#8d8f8e', axis='x', cap='Yy', col=False, n=12) for q in (Z - 1.1, -2.4, -3.7)]
        M.col(0, .0, Z - 1, 2.35, 2.9, 2.1, 'metal'); M.col(0, .0, -1.1, 2.44, 1.17, 7.6, 'metal'); [M.col(s * 1.2, 1.17, -1.1, .08, .9, 7.6, 'metal') for s in (1, -1)]; M.col(0, 1.17, 2.66, 2.4, .9, .08, 'metal')
        for a, b in ((-.5, -3.5), (.5, -1.2), (-.4, 1.4)): M.prop('wooden_crate_02', a, 1.17, b, 1.4, 1.3, lm=24)
truck(3.0, 31, PI / 2); car(M, -32.5, 33, .1, 'van', '#a5a79f'); car(M, 32.8, 29.5, .06, 'suv', '#4a5056')
M.box(10.2, 0, 32.5, 2.4, 2.6, 2.4, 'plaster', '#98a09a', lm=.7); M.box(10.2, 2.6, 32.5, 2.9, .12, 2.9, 'metal', '#5d605f', col=False); M.quad((9.2, 1, 31.29), (0, 0, 0), (0, 0, 0), 'glass') if False else None; M.quad((11.2, 1.0, 31.29), (-2, 0, 0), (0, 1.1, 0), 'gloss:win2'); M.quad((8.99, 1.0, 31.5), (0, 0, 2), (0, 1.1, 0), 'gloss:win5')
for x, z, a in ((-8, 1.5, .2), (-4.6, 1.2, -.1), (9.8, 15.5, 1.4), (10.3, 18.3, 1.7), (-10, 8.3, 1.2), (-2.5, 33.8, 0), (1, 34, .1), (12.5, 30, 1.5)): M.prop('concrete_road_barrier', x, 0, z, a)
sandbags(M, 9.5, 2.6, PI / 2, 5, 4); sandbags(M, -13, 4.4, .1, 6, 4); sandbags(M, 1.5, 7.9, 0, 5, 3); sandbags(M, 11, -32.9, PI / 2, 2, 4)
for x, z in ((-6.5, .4), (-3, 2.2), (8.4, 4.6), (-11, 9.4), (0, 9.3), (13.4, 29.8)): cone(M, x, z)
for x, z in ((-10.6, 6.2), (9.6, 8.6), (34, 3), (-34, -14), (6.3, -33.6), (14.5, 33.4)): flood(x, z)
pump(-2.5, -5.6, PI / 2); pump(1.5, -5.6, PI / 2, '#6b4a34'); pump(25.5, -5.8, PI / 2); pump(-15.5, -5.4, PI / 2, '#5d6b42'); drum(6, 0, -5.4, .8, 4.4, PI / 2, ('metal', '#8a8674')); drum(-9.3, 0, -5.3, .6, 3, PI / 2, ('metal', '#8a8f8d'))
valve(8.6, -1.4, [[8.6, .9, -.9, 0, .3, 1], [10.2, .4, -1.2, .4, 1, .2]], 0); valve(-27, 8.6, [[-26, .8, 8.2, 1, .2, -.5]], PI)
for x, z, a in ((6.4, -8.8, 0), (-32.8, -6, PI / 2), (31.8, 6.2, 0), (-9.8, -33.9, 0)): M.prop('steel_frame_shelves_03' if False else 'concrete_road_barrier_02', x, 0, z, a)
M.prop('portable_generator', -30.6, 0, 11.3, 0); M.prop('hand_truck', -13.2, 0, 11.0, .4); M.prop('flood_lights', 12.9, 0, 9, .5) ; M.prop('old_tyre', -12.8, 0, 29, 0); M.prop('old_tyre', -13.4, 0, 29.9, 1); M.prop('industrial_pastic_container', 6.8, 0, 13.6, .3); M.prop('industrial_pastic_container', 6.8, .42, 13.6, .5); M.prop('cardboard_box_01', -11, 0, 23.8, .4, 1.2); M.prop('trashbag', 16.2, 0, 7.3, 1, 1.2); M.prop('trashbag', 11.5, 0, 31, 2, 1.1); M.prop('WetFloorSign_01', 20, 0, 21.6, .6, col=False); M.prop('wooden_crate_02', 33.5, 0, 12, .2); M.prop('wooden_crate_02', 33.4, 0, 12.8, .0)
with M.part('b_red'): M.prop('Barrel_01', 0, 0, 0, col=False, color='#b09a94')
with M.part('b_blue'): M.prop('barrel_03', 0, 0, 0, col=False)
with M.part('b_gas'): M.prop('propane_tank', 0, 0, 0, col=False)
with M.part('b_crate'): M.prop('wooden_crate_02', 0, 0, 0, 0, 1.25, col=False)
for x, z, y in ((-5, -9.4, 0), (-5.7, -9.9, 0), (11, -3.8, 0), (-28.9, -22.5, 0), (18, -25.5, 0), (18.4, -26.3, 0), (-13.2, 26.7, 0), (-26.5, 16.2, 0), (9.2, 24, 0), (29.4, 24.6, 0), (-7, 30.6, 0), (16.2, 12, 0), (-24.6, -16, H), (32, -8, 0), (2.9, -28.6, 0), (-34, 20, 0), (2.7, 23.3, 0), (3.3, 23.6, 0), (-4.7, 22.3, 0)): M.breakable('barrel', 'b_red', x, y, z, r.uniform(0, 6), [(0, 0, 0, .56, .88, .56)], hp=30, r=.5, cy=.45)
for x, z, y in ((-4.9, -10.7, 0), (30.6, -33.9, 0), (-19.3, 11.6, 0), (13, 22.5, 0), (28.8, 9.3, 0), (-5.4, 21.7, 0)): M.breakable('barrel', 'b_blue', x, y, z, 1, [(0, 0, 0, .62, .93, .62)], hp=25, r=.5, cy=.45, blue=True)
for x, z, a in ((-9.5, 21.8, 0), (7.8, 29.3, .2), (-31, 15.8, 0), (30.8, 3, PI / 2), (-7.4, -33.6, PI / 2), (3.2, 27.4, .1)): M.breakable('crate', 'b_crate', x, 0, z, a, [(0, 0, 0, .66, .57, 1.45)], hp=35, r=.6, cy=.3)
# ---------- 담과 바깥 ----------
def yardwall(x0, z0, x1, z1):
    L = math.hypot(x1 - x0, z1 - z0); yaw = math.atan2(-(z1 - z0), x1 - x0); n = round(L / 3)
    with M.at(x0, 0, z0, yaw):
        M.quad((0, 0, .08), (L, 0, 0), (0, 3, 0), 'concrete_stain', '#8a8881'); M.quad((0, 3, .08), (L, 0, 0), (0, 0, -.16), 'concrete', lm=.3); [M.box(i * L / n, 0, .08, .26, 3.15, .2, 'concrete', '#85837c', col=False, lm=.4) for i in range(n + 1)]; [M.pipe([(i * L / n, 3.1, 0), (i * L / n, 3.6, .25)], .02, 'metal', '#5f6568', n=5, lm=.1, lod=1) for i in range(n + 1)]; [M.wire((0, 3.2 + k * .17, .05 + k * .08), (L, 3.2 + k * .17, .05 + k * .08), .0, .008, '#55585a', k=2, lod=1) for k in range(3)]; M.col(L / 2, 0, 0, L, 7, .24)
        for i in range(0, n, 2): M.decal(['d_drip', 'd_drip2'][i // 2 % 2], i * L / n + 1.5, 3 - 1.2, .09, 2.2, 2.4, 0, 'z')
E1 = 35.8; yardwall(-E1, -E1, E1, -E1); yardwall(E1, E1, 7, E1); yardwall(-7, E1, -E1, E1); yardwall(-E1, E1, -E1, -E1); yardwall(E1, -E1, E1, E1)
for s in (-1, 1):       # 정문: 창살문 + 막아 놓은 것
    for i in range(24): M.box(s * (.2 + i * .285), .1, E1, .04, 2.6, .04, 'metal', '#4f6a5c', col=False, lm=.1)
    [M.box(s * 3.5, q, E1, 6.8, .08, .06, 'metal', '#4f6a5c', col=False, lm=.2) for q in (.1, 1.4, 2.65)]; M.box(s * 7.1, 0, E1, .5, 3.6, .5, *CON)
M.col(0, 0, E1, 14, 7, .2, 'metal'); M.panel('n_co', 0, 3.0, 35.7, 6, 1.1, PI); M.panel('n_evac', 0, 1.3, 35.72, 4.4, 1.1, PI)
for a in (-5.5, 5.5): hcol(a, 2.7, E1, 1.5, .12, ('metal', '#4f6a5c'), col=False)
def far(x0, z0, x1, z1, h, c, m='corrugated'):
    for s in 'zZxX':
        x, z, a, L = side(x0, z0, x1, z1, s)
        if {'z': z0 < 0, 'Z': z1 > 0, 'x': x0 < 0, 'X': x1 > 0}[s] and abs({'z': z0, 'Z': z1, 'x': x0, 'X': x1}[s]) > 36: continue
        with M.at(x, 0, z, a): M.quad((0, 0, 0), (L, 0, 0), (0, h, 0), m, c, lm=.08); [M.quad((2 + i * 5, h * .55, .03), (2.6, 0, 0), (0, 1.5, 0), 'gloss:win' + str(i % 8), lm=.06) for i in range(int((L - 3) / 5))]
    M.quad((x0, h, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'roof', '#6b6d6a', lm=.05)
far(-34, -66, -8, -48, 11, '#7d8284'); far(4, -72, 30, -52, 15, '#8c8a80', 'concrete_stain'); far(-76, -20, -48, 6, 12, '#85857c'); far(-70, 14, -48, 34, 9, '#6f7a80'); far(50, -30, 74, -8, 13, '#8a8d88', 'concrete_stain'); far(48, 6, 70, 30, 9, '#77726a'); far(-30, 50, -6, 66, 9, '#7d8284'); far(14, 52, 40, 70, 12, '#8c8a80', 'concrete_stain')
for x, z, R, h in ((-44, -42, 6, 10), (41, -44, 7, 12), (44, 40, 6, 9), (-44, 44, 5, 11)): M.lathe(x, 0, z, [(R, 0), (R, h), (R * .5, h + .8), (0, h + 1)], 'rust_paint', '#a09e92', n=28, lm=.08)
for x, z, R, h in ((46, -62, 2.2, 42), (-58, -56, 2, 38), (22, -84, 2, 46)): stack(x, z, R, h)
for x, z, R, h in ((38.5, -52, 1.3, 20), (-38, -54, 1.2, 22), (-1, -46, 1, 17), (2.4, -45, .7, 14), (-41, -8, 1.1, 16)): M.lathe(x, 0, z, [(R, 0), (R, h - R * .6), (R * .7, h - .2), (0, h)], 'metal', '#8f9596', n=14, lm=.08); [M.ring((x, q, z), (0, 1, 0), R + .6, .05, *ST2, n=14, lod=0) for q in np.arange(5, h, 4)]
for z, y, R in ((-40, 6, .4), (-41, 6.2, .3), (-42, 6, .5)): M.pipe([(-60, y, z), (60, y, z)], R, 'metal', '#82878a', n=8, lm=.05)
for x in range(-60, 61, 12): [M.box(x, 0, z, .35, 6, .35, *STL, col=False, lm=.05) for z in (-39.5, -42.6)]; M.box(x, 5.5, -41, .3, .3, 3.4, *STL, col=False, lm=.05)
# ---------- 장치·자리 ----------
station(M, 'supply', -8.5, 11.5, 0, 0); station(M, 'supply', 27.5, 18.9, H, PI); station(M, 'supply', -14.3, -20.9 + 5.2, H, -PI / 2) if False else station(M, 'supply', -24.8, -25.2, H, 0); station(M, 'shower', 10.3, 27, 0, -PI / 2); station(M, 'shower', -7.6, -30.8 - .8, 0, 0); station(M, 'centri', -29, 24.6, MZ); station(M, 'centri', 31.8, -4.6 + .9, 0)
with M.part('gen'): M.prop('portable_generator', 0, 0, 0, 0, 1.4, col=False)
M.prop('portable_generator', -13.2, 0, 16.4 - .0, 0, 1.3) if False else None; M.box(-31.3, 0, 16.9, .7, 1.7, .9, 'metal', '#7d8a80', lm=.5); M.panel('gear', -30.94, .15, 16.9, .85, 1.5, PI / 2); M.use('power', -30.6, 0, 16.9, '창고 전등 켜기', show=[])
M.use('alarm', 17.3, 0, 21, '비상 벨 울리기', lights=[[17.9, 3.2, 20.1], [-11.9, 4.4, 16.4]]); M.box(17.3, 0, 21.3, .2, 1.3, .2, 'metal', '#8a2f22'); M.box(17.3, 1.0, 21.17, .3, .4, .1, 'metal', '#8a2f22', col=False)
for p in ((0, 25, 0), (-33.5, 2, 0), (33.5, 1, 0), (-9.5, -26, 0), (6, -29, 0), (-30, 30.5, 0), (31.5, 33, 0), (-16, 18.5, 0), (24, 14.2, 0), (-1.5, -18, 0), (10.9, 21, 0), (34.3, 16, 0), (-33.5, -18, 0)): M.spawn(*p)
for p in ((-28, -33.3, 0), (33.5, -33.5, 0), (29.5, 33, 0), (-33.7, 28.2, 0), (0, -33.3, 0), (-33.5, 4.5, 0), (33, 3, 0), (21.5, -21, 0), (-10.3, 31.5, 0), (-22.5, 13.5, 0), (33.5, -1, 0), (21, 31, 0), (-19, -29, 0), (25, 4.8, 0), (-28.5, 20.5, MZ)): M.mspawn(*p)
for p in ((-28, 21.6, MZ), (-22, 13.5, 0), (-28.5, 19.6, 0), (23.5, 13.5, H), (28, 13.6, 0), (16, 10, H), (0, -7, H), (20.5, -18, H), (-21, -17, 2 * H), (-18, -21.5, H), (1, -24.5, 0), (5.8, 21.5, .16), (18.5, -14.5, 0), (-9.2, 17, 0), (28.5, -33.8, 0), (-29, -12, 0), (8.5, 33.6, 0), (-24, 31.0 - 1.6, 0)): M.pick(*p)
M.zone(0, 3, 5.5); M.boss(-1, 0, 4); M.J['objs'] = dict(gens=[[-20, 0, 17.5, 0], [-2.8, 0, -24, 0], [24.5, H, 13, 0]], swab=[[2.2, 0, -23.5], [18.6, 0, -21], [-29.9, 0, 25]], route=[[-33.5, 0, 2], [-20, 0, 2], [-6, 0, 4], [6, 0, 1.5], [10.9, 0, 12], [10.8, 0, 22], [14.5, 0, 31.5]], reach=[14.5, 0, 31.5], hold=[0, 0, 3, 6], boss=[-1, 0, 4])
for a in (('hum', 24, 2, 14, 9), ('generator', -1, 1.5, -22, 10), ('steam', -16, 3, -19, 11), ('steam', 9, 2, -4, 8), ('wind_gap', 0, 7, -6, 20), ('creak', -22, 6, 19, 14), ('elec', 23, 2, 11, 7), ('drip', -20, 2, -17, 8), ('metal_far', -50, 10, -40, 50), ('siren', 60, 10, 30, 60), ('crow', 15, 14, 20, 30), ('fan', 21, 8.3, 10, 7), ('flag', 0, 3, 35, 8)): M.J['amb'].append(list(a))
M.J['noauto'] = [[8.46, 4.61, .3]]   # 탱크와 방호벽 사이 좁은 길의 고깔: 상자를 넣으면 감염체가 끼임
M.build(light=dict(lift=0.025, sun=[-.45, .7, .5], sunCol='#fff1e0', sunI=.4, skyI=1.5, fog=['#c3c7c8', .0042, 26], haze=.16, exp=1, wet=.6, cap=[1, 2.2, 3], fx=[['steam', 5.5, 1.1, 18.0, .6], ['steam', -24.3, .5, -4.2, .8], ['steam', 7.9, .2, -6.3, .7], ['smoke', -31.5, 30, -31, 3.0]]), hdr='kloofendal_overcast_puresky', sun=.4, soft=20, range=1.5, probes=(2.2, (.9, 2.9, 5.2, 7.0, 9.6)))
