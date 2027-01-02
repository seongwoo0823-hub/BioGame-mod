# ruin: 풀에 덮인 고가도로. python ruin.py [see 이름들 | build]
import sys, math, numpy as np
from kitc import *
from PIL import Image
hx = P.hx; pi = math.pi
S = 38; DY = 4.5; DX0, DX1 = -8., 5.; EX0, EX1 = 9., 19.   # 고가 높이·폭, 동쪽 길
M = CMap('ruin', S=S, density=10); M.need('carpaint', 'gloss', 'bark', 'moss', 'plaster_ruin', 'wall_wet', 'leafy', 'road_old', 'cracked', 'rock'); R = M.R
M.ivyk = 1.7; M.alias = dict(asphalt_fine='road_old', asphalt='road_old', concrete_floor='concrete', laminate='wood', grass='leafy', plaster_peel='plaster_ruin', plywood='wood', facade_tile='concrete_stain', tile_check='paver', checker='metal')
BR, BR2, BR3 = '#85503f', '#7a6552', '#6b4a40'; CON = '#8d887c'; GIR = '#7d796f'

# ---------- 식물 본 ----------
GR = [P.clump(6, 1.05, .95, 2, i) for i in range(3)]; GS = [P.clump(7, 1.1, .85, 2, i) for i in range(3)] + [P.clump(7, .7, .42, 2, 5), P.clump(7, .9, .5, 2, 6)]; WD = [P.clump(10, .9, .8, 2, 1), P.clump(11, .55, .9, 2, 2), P.clump(15, .5, .85, 2, 3)]; BU = [P.bush(i, 1.15, 9) for i in range(3)]
TR = [P.tree(1, 8.5), P.tree(5, 7.), P.tree(9, 9.5)]; TL = [P.tree(2, 9, 1), P.tree(7, 8, 1)]; MIX = GR * 2 + GS * 2 + WD
def tree(i, x, y, z, sc=1., yaw=0, far=False, tint=(1, 1, 1)):
    g = (TL if far else TR)[i % (2 if far else 3)]; M.put(g, x, y, z, yaw, sc, dome=np.array([0, 4.4, 0]), sway=.45, cut2=0 if far else .45, tint=tint)
    if not far: M.col(x, y, z, .42 * sc, 3.2 * sc, .42 * sc, 'wood')

# ---------- 땅 ----------
def ground():
    M.quad((-S - 30, 0, S + 40), (2 * S + 60, 0, 0), (0, 0, -2 * S - 80), 'leafy', '#56553a', lm=.35)   # 바탕 흙·풀
    M.quad((EX0, .02, S + 12), (EX1 - EX0, 0, 0), (0, 0, -2 * S - 30), 'road_old', '#4c4a47', lm=1)       # 동쪽 길
    for x in (EX0 - .75, EX1 + 1.15): w = 1.5 if x < 12 else 2.3; M.box(x, 0, 0, w, .15, 2 * S + 20, 'paver', '#79756a', lm=.8, skip='zZ')
    for x in (EX0 + .08, EX1 - .08): M.box(x, 0, 0, .16, .17, 2 * S + 20, 'concrete', '#99948a', lm=.5, skip='zZ')
    for z in np.arange(-S, S, 6): M.quad((13.93, .028, z + 3), (.14, 0, 0), (0, 0, -3), 'asphalt_fine', '#8a8674', lm=.4)
    M.quad((-34, .02, 8.6), (26, 0, 0), (0, 0, -14.6), 'cracked', '#6c675c', lm=.8)   # 안마당
    M.quad((-10.5, .018, S), (19, 0, 0), (0, 0, -2 * S), 'dirt', '#5d5342', lm=.6)     # 고가 밑 흙
    M.quad((-10.8, .024, 34), (15.5, 0, 0), (0, 0, -16), 'road_old', '#504d48', lm=.8)
    for i in range(34):   # 길을 뚫고 나온 이끼·풀 더미
        x = R.choice([R.uniform(EX0, EX1), EX0 + R.normal(0, .5), EX1 + R.normal(0, .5), 14 + R.normal(0, .3)]); M.mound(x, R.uniform(-S, S), R.uniform(.5, 1.7) * (.5 if EX0 + 1.5 < x < EX1 - 1.5 else 1), R.uniform(.7, 2.6) * (.5 if EX0 + 1.5 < x < EX1 - 1.5 else 1), R.uniform(.05, .1), ['moss', 'leafy', 'dirt'][i % 3], ['#55582f', '#6a6644', '#5d5342'][i % 3], .02, seed=i, n=10, m=2)
    for i in range(16): M.mound(R.uniform(-33, -9), R.uniform(-5, 8), R.uniform(.6, 2), R.uniform(.6, 2), .07, 'moss', '#55582f', .02, seed=50 + i, n=10, m=2)

# ---------- 고가도로 ----------
def deck(z0, z1, ends=''):
    zc, L = (z0 + z1) / 2, z1 - z0; w = DX1 - DX0; xc = (DX0 + DX1) / 2
    M.box(xc, DY - .32, zc, w, .32, L, 'concrete_stain', GIR, tops=('asphalt', '#55534e'), lm=1, skip='zZ')
    for i in range(5): x = DX0 + 1.1 + i * (w - 2.2) / 4; M.box(x, DY - 1.35, zc, .5, .2, L, 'concrete_stain', GIR, lm=.5); M.box(x, DY - 1.15, zc, .24, .83, L, 'concrete_stain', GIR, col=False, lm=.5, skip='yY')
    M.col(xc, DY - 1.35, zc, w - 1.6, 1.05, L)
    for s, x in ((-1, DX0), (1, DX1)):   # 차도 가 난간벽(뉴저지형)
        holes = {(-1): [(-19.4, -16.9)], 1: [(-31.2, -29.4)]}[s] if z0 < 0 else ({-1: [(28.05, 29.35)], 1: [(32.4, 34.2)]}[s]); cuts = [z0] + [v for q in holes for v in q] + [z1]
        for a, b in zip(cuts[::2], cuts[1::2]):
            if b - a < .2: continue
            pr = [(0, 0), (-s * .42, 0), (-s * .42, .08), (-s * .22, .32), (-s * .17, .85), (0, .85)]; g = Geo().prism('concrete', [(x + u, DY + v) for u, v in pr][:: 1], 'z', a, b, tint=(.62, .6, .55)); M.put(g, 0, 0, 0, lm=.8); M.col(x - s * .13, DY, (a + b) / 2, .26, .85, b - a)
            for k in np.arange(a + 1, b, 2.): M.box(x - s * .1, DY + .85, k, .05, .28, .05, 'metal', '#6b6b66', col=False, lm=.2, lod=1); 
            M.pipe([(x - s * .1, DY + 1.13, a + .2), (x - s * .1, DY + 1.13, b - .2)], .035, 'metal', '#74736d', n=6, lm=.3)
        M.box(x + s * .02, DY - .75, zc, .18, .76, L, 'wall_wet', '#77736a', col=False, lm=.6, skip='zZ')
    for x in (DX0 + 3.95, DX0 + 7.2, DX0 + 10.0):   # 차선
        for z in np.arange(z0 + .8, z1 - 2, 5.5): M.quad((x - .07, DY + .006, z + 2.4), (.14, 0, 0), (0, 0, -2.4), 'asphalt_fine', '#9b9788', lm=.3)
    for z in np.arange(math.ceil(z0 / 12) * 12 - 2, z1, 12): M.quad((DX0, DY + .004, z + .18), (w, 0, 0), (0, 0, -.36), 'rust', '#3a322c', lm=.3)   # 신축 이음
def pier(z, h=DY - 1.35):
    xc = (DX0 + DX1) / 2
    for x in (xc - 3.9, xc + 3.9): M.cyl(x, 0, z, .62, h - .85, 'wall_wet', '#7e7a70', n=16, cap='', lm=.9)
    g = Geo().prism('concrete', [(xc - 6, h), (xc + 6, h), (xc + 6, h - .45), (xc + 4.6, h - .9), (xc - 4.6, h - .9), (xc - 6, h - .45)], 'z', z - .7, z + .7, tint=(.52, .5, .46)); M.put(g, 0, 0, 0, lm=.8); M.col(xc, h - .88, z, 11.6, .88, 1.4)
    for x in (xc - 3.9, xc + 3.9): M.mound(x, z, 1.5, 1.4, .18, 'dirt', '#564b3b', 0, n=10, m=2)
def collapse():
    """무너진 상판: z 6→20 에서 4.5→0 로 기운 비탈"""
    L, x0, x1 = 14., -6.6, 3.9; G = []; n = 15
    for i in range(n): z = 20 - i * L / (n - 1); G.append([(x, max(.0, DY * (20 - z) / L + .012 * math.sin(x * 3 + i)), z) for x in np.linspace(x0, x1, 9)])
    M.grid(np.array(G), 'asphalt', '#55534e', lm=1); M.ramp((x0 + x1) / 2, 0, 13, x1 - x0, DY, L, '-z')
    for i in range(1, 14):   # 비탈 속과 옆 흙을 1m 마다 한 덩어리로: 옆으로 파고들거나 높이가 어긋난 틈에 끼지 않게. 낮은 단은 길찾기 칸 금(-8, 5)까지
        h = DY * i / L - .05; a, b = (-8., 5.) if h < .72 else (x0 - .84, x1 + .84); M.col((a + b) / 2, 0, 19.5 - i, b - a, h, 1, 'dirt')
    for s, x in ((-1, x0), (1, x1)):   # 깨진 콘크리트 더미로 옆을 메움
        E = []
        for i in range(n): z = 20.3 - i * (L + .3) / (n - 1); h = max(0, DY * (20 - z) / L); o = 1.9 * min(1, h / 1.5) + .3; E.append([(x + s * (o * t + R.uniform(-.1, .1) * (0 < t < 1)), h * (1 - t) ** 1.15 * (1 + R.uniform(-.1, .1) * (0 < t < 1)) + .0 - .05 * (t == 1), z + R.uniform(-.12, .12) * (0 < t < 1)) for t in ((0, .25, .5, .75, 1) if s > 0 else (1, .75, .5, .25, 0))])
        M.grid(np.array(E), 'dirt', '#6a6152', lm=.7)
        for i in range(16): z = R.uniform(6.5, 18.5); h = DY * (20 - z) / L; t = R.uniform(.25, 1); M.rubble(x + s * 1.9 * t, z, .4, 2, lambda a, b, x=x, s=s: (lambda H: H * max(0., 1 - max(0., (a - x) * s) / (1.9 * min(1, H / 1.5) + .3)) ** 1.15)(max(0., DY * (20 - b) / L)), .1, 'concrete', big=.75)
        for i in range(7): z = R.uniform(7, 18); h = DY * (20 - z) / L; a = np.array([x + s * .1, h - .12, z]); M.pipe([a, a + (s * .5, R.uniform(-.1, .3), R.uniform(-.2, .2)), a + (s * .8, R.uniform(-.5, .5), R.uniform(-.4, .4))], .011, 'rust', '#5a3626', n=4, lm=.1, lod=1)
    M.rubble(-1.4, 20.6, 5, 26, 0, .12, big=.7)
    top = [(x0 - 2.2 * t, DY * (1 - t) ** 1.15) for t in (1, .75, .5, .25, 0)] + [(x1 + 2.2 * t, DY * (1 - t) ** 1.15) for t in (0, .25, .5, .75, 1)]   # 다리 밑에서 보이는 비탈 뒷면을 막음(없으면 안이 들여다보이고 보이지 않는 벽이 됨)
    M.grid(np.array([[(x, max(.0, y) * k, 6.0 - .22 * (1 - k) * (0 < i < 9)) for i, (x, y) in enumerate(top)][::-1] for k in (0, .3, .65, 1)]), 'cracked', '#8a8375', lm=.9)
    M.rubble(-4.6, 5.75, .9, 9, 0, .05, big=.55); M.rubble(2.2, 5.75, .9, 8, 0, .05, big=.5)
    for zc, sg in ((6.02, 1), (28., -1)):   # 부러진 단면과 철근
        M.quad((DX0, DY - .32, zc) if sg > 0 else (DX1, DY - .32, zc), (sg * 13, 0, 0), (0, .3, 0), 'cracked', '#8a8375', lm=.6)
        for i in range(26): x = R.uniform(DX0 + .2, DX1 - .2); a = np.array([x, DY - R.uniform(.06, .28), zc]); l = R.uniform(.3, 1.1); M.pipe([a, a + (R.normal(0, .06), -l * .1, sg * l * .6), a + (R.normal(0, .2), -l * R.uniform(.2, .8), sg * l)], .011, 'rust', '#5a3626', n=4, lm=.1, lod=i % 3)
        for i in range(5): x = DX0 + 1.1 + i * 2.7; M.box(x, DY - 1.35, zc - sg * .3, .5, 1.03, .62, 'cracked', '#7d776b', col=False, lm=.4)
def lamp_post(x, y, z, yaw, lean=0, far=False):
    with M.at(x, y, z, yaw, 0, lean):
        M.cyl(0, 0, 0, .1, 7.6, 'metal', '#5d635f', r2=.06, n=8, cap='', col=not far, lm=.3); M.pipe([(0, 7.5, 0), (.5, 8.1, 0), (2.1, 8.25, 0)], .045, 'metal', '#5d635f', n=6, lm=.2); M.bevel(2.3, 8.16, 0, .7, .14, .28, .05, 'metal', '#565b58', col=False, lm=.3); M.box(0, 0, 0, .36, .5, .36, 'metal', '#5d635f', col=False, lm=.3)
def gantry(z):
    """도로 표지 문형"""
    for x in (DX0 + .25, DX1 - .25): M.cyl(x, DY, z, .14, 6.1, 'metal', '#6e736f', n=10, cap='Y', lm=.4)
    for y in (DY + 5.2, DY + 5.9): M.pipe([(DX0 + .25, y, z), (DX1 - .25, y, z)], .07, 'metal', '#6e736f', n=8, lm=.3)
    for i in range(13): x = DX0 + .5 + i * 1.0; M.pipe([(x, DY + 5.2, z), (x + .5, DY + 5.9, z), (x + 1, DY + 5.2, z)] if i < 12 else [(x - .2, DY + 5.2, z), (x, DY + 5.9, z)], .025, 'metal', '#6e736f', n=4, lm=.2, lod=1)
    def sign(n, big, sub, arrow):
        im = Image.new('RGBA', (640, 400), '#1c5a40'); d = ImageDraw.Draw(im); d.rounded_rectangle([8, 8, 631, 391], 24, outline='#d9ddd4', width=8); F = lambda s: ImageFont.truetype('C:/Windows/Fonts/malgunbd.ttf', s); d.text((320, 130), big, font=F(118), fill='#dfe3da', anchor='mm'); d.text((320, 235), sub, font=F(48), fill='#dfe3da', anchor='mm'); d.polygon([(320 + arrow, 380), (280 + arrow, 325), (305 + arrow, 325), (305 + arrow, 285), (335 + arrow, 285), (335 + arrow, 325), (360 + arrow, 325)], fill='#dfe3da'); return M.image(n, worn(im, .3, len(big)).resize((384, 240)))
    sign('sg1', '한들교', 'Handeul Br.  1.2km', 0); sign('sg2', '새온시', 'Saeon City  출구 14', 120)
    M.panel('sg1', -4.4, DY + 4.35, z + .13, 4, 2.5, depth=.06, side='#555b57', lm=.8); 
    with M.at(1.9, DY + 4.5, z + .13, 0, 0, -.09): M.panel('sg2', 0, 0, 0, 4, 2.5, depth=.06, side='#555b57', lm=.8)
    sign('sg3', '푸른재', 'Pureunjae  3km', 0); sign('sg4', '물안나루', 'Muran Ferry  출구 9', -120)   # 반대쪽에서 보는 면
    M.panel('sg3', -4.4, DY + 4.35, z - .13, 4, 2.5, pi, depth=.05, side='#555b57', lm=.8)
    with M.at(1.9, DY + 4.5, z - .13, pi, 0, .09): M.panel('sg4', 0, 0, 0, 4, 2.5, depth=.05, side='#555b57', lm=.8)
    M.cyl(DX1 - .45, DY, -6.2, .04, 2.9, 'metal', '#6e736f', n=8, col=False, lm=.3); sign('sg5', '청솔길', '푸른재 · 물안나루', 0); M.panel('sg5', DX1 - .45, DY + 2.3, -6.14, 1.6, 1., depth=.04, side='#555b57', lm=.8)

# ---------- 차 ----------
COLS = ['#8fa3ad', '#a8452f', '#4d5b4a', '#c9c4b4', '#3e5266', '#7c6a4c', '#b5b0a5', '#5b2f2a', '#9aa08c']; _c = {}
def car(kind, c, x, y, z, yaw, seed=0, broken=.35, tilt=0, roll=0, far=False):
    k = (kind, seed % 2, broken > .6, far); g = _c.get(k) or _c.setdefault(k, slim(P.car(kind, (1, 1, 1), broken=broken, seed=seed % 2), drop=far)); L, W, H = (P.CAR[kind][q] for q in 'LWH'); gg = P.CAR[kind]['g']; b = P.CAR[kind]['belt']
    cb = [(0, 0, 0, L, b, W)] + ([((gg[1] + gg[2]) / 2, b, 0, gg[1] - gg[2] + .5, H - b, W * .84)])
    M.put(g, x, y, z, yaw, col=cb, tint=np.array(hx(COLS[c % len(COLS)])) * 1.5, pitch=tilt, roll=roll, lm=.7)
def overgrow(x, y, z, r, n, bush=0):
    """물건 둘레에 풀"""
    for i in range(n): a = R.uniform(0, 2 * pi); q = r * R.uniform(.85, 1.25); X, Z = x + math.cos(a) * q, z + math.sin(a) * q * .7; M.free(X, Z, y, .05) and M.put(MIX[R.integers(len(MIX))], X, y, Z, R.uniform(0, 6), R.uniform(.6, 1.1), lod=i % 3, tint=(.9,) * 3)
    for i in range(bush): a = R.uniform(0, 2 * pi); M.put(BU[i % 3], x + math.cos(a) * r, y, z + math.sin(a) * r, a, R.uniform(.6, 1.1), dome=np.array([0, 0, 0]), lod=i % 2, sway=.3)

# ---------- 서쪽 건물 A: 2층 벽돌 공장 ----------
def bldA():
    x0, x1, z0, z1 = -34, -11, -30, -6; F2 = 4.5
    # 겉벽 1층·2층
    brickwall(M, x0, z1, x1, z1, 0, F2, doors=[(9.2, 2.0, 0, 2.6), (19.2, 1.1, 0, 2.2)], color=BR, skipw=(1, 5), inner=('plaster_ruin', '#a69a88'), base=(.6, 'concrete_stain', '#6f6a60'))
    brickwall(M, x1, z1, x1, z0, 0, F2, doors=[(5.2, 1.1, 0, 2.2), (18.2, 2.6, 0, 2.7)], color=BR, skipw=(0, 4), inner=('plaster_ruin', '#a69a88'), base=(.6, 'concrete_stain', '#6f6a60'))
    brickwall(M, x1, z0, x0, z0, 0, F2, color=BR, inner=('plaster_ruin', '#a69a88'), skipw=(2,)); brickwall(M, x0, z0, x0, z1, 0, F2, color=BR, inner=('plaster_ruin', '#a69a88'), skipw=(0, 3, 6))
    brickwall(M, x0, z1, x1, z1, F2, 3.5, color=BR, inner=('wall_wet', '#98907f'), broken=.7)
    brickwall(M, x1, z1, x1, z0, F2, 3.5, doors=[(11.0, 2.4, 0, 2.7)], color=BR, inner=('wall_wet', '#98907f'), broken=.7)   # 고가로 이어지는 구멍
    brickwall(M, x1, z0, x0, z0, F2, 3.5, color=BR, inner=('wall_wet', '#98907f'), broken=.5); brickwall(M, x0, z0, x0, z1, F2, 3.5, color=BR, inner=('wall_wet', '#98907f'), broken=.5)
    M.quad((x0, .03, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'tile_check', '#6d675d', lm=1.3)
    # 2층 바닥: 계단 구멍(-33.6..-32, z -26..-18) 과 무너진 구멍(-20..-15, z -14..-10)
    def slab(a, b, c, d): M.box((a + b) / 2, F2 - .3, (c + d) / 2, b - a, .3, d - c, 'concrete_stain', '#837d72', tops=('wood', '#6f6250'), lm=1.2)
    slab(x0, x1, z0, -26.6); slab(-32.2, x1, -26.6, -18.4); slab(x0, x1, -18.4, -14.5); slab(x0, -20.5, -14.5, -9.6); slab(-15, x1, -14.5, -9.6); slab(x0, x1, -9.6, z1)
    M.stairs(-33.1, 0, -18.8, '-z', 27, 1.5, 'concrete_stain', '#8a8478', rise=F2 / 27, run=.285, rail=(-1,) if False else (1,))
    M.rail([(-32.15, F2, -18.5), (-32.15, F2, -26.0)], color='#5d4a3c')
    for x in (-26.3, -18.7):
        for z in (-25, -18.5, -11.8): M.box(x, 0, z, .45, F2 - .005, .45, 'plaster_ruin', '#9a907f', lm=.8); M.box(x, F2, z, .35, 3.5, .35, 'plaster_ruin', '#9a907f', lm=.7)
    for z in (-25, -18.5, -11.8): M.box(-22.5, F2 - .62, z, 23, .32, .35, 'concrete_stain', '#7d776c', col=False, lm=.5)
    # 칸막이
    M.wall(-26.3, -18.5, -26.3, -11.8, 0, F2 - .3, .16, 'plaster_ruin', '#a39783', holes=[(2.2, 1.2, 0, 2.2)]); M.wall(-18.7, -25, -11, -25, 0, F2 - .3, .16, 'plaster_ruin', '#a39783', holes=[(1, 1.1, 0, 2.15)]); M.wall(-26.3, -18.5, -18.7, -18.5, F2, 2.9, .16, 'plaster_ruin', '#a39783', holes=[(2.5, 1.2, 0, 2.2), (5, 1.6, .9, 2.2)])
    # 지붕: 북쪽은 남고 남쪽은 무너져 하늘이 보임
    M.box(-22.5, 8.0, -24.3, 23.4, .28, 11.6, 'concrete_stain', '#7a746a', tops=('roof', '#45433e'), lm=.8); 
    for i, x in enumerate(np.arange(-33, -11, 2.4)):   # 드러난 철골
        l = [11.8, 11.8, 7, 4, 2.2, 3.5, 11.8, 11.8, 5, 11.8][i % 10]; M.box(x, 7.78, -18.4 + l / 2, .14, .26, l, 'rust', '#553a2b', col=False, lm=.4)
        if l < 11: 
            with M.at(x, 7.8, -18.4 + l, 0, .5): M.box(0, -.05, 1.1, .14, .22, 2.3, 'rust', '#553a2b', col=False, lm=.3)
    for a, b, c in ((-33, -27, -16.5), (-19, -12, -15.6)): M.box((a + b) / 2, 8.0, (c - 18.5) / 2 + .0, b - a, .2, abs(c + 18.5), 'corrugated', '#6d675c', col=False, lm=.6)
    M.box(-22.5, 8.0, -5.95, 23.4, .35, .5, 'concrete', CON, col=False, lm=.5); M.box(-10.95, 8.0, -18, .5, .35, 24, 'concrete', CON, col=False, lm=.5)
    M.rubble(-17.7, -12, 2.6, 26, M.moundy(-17.7, -12, 2.9, 2.5, .45), .9, big=1.1, mat='concrete'); M.col(-17.7, 0, -12, 2.6, .4, 2.6); M.rubble(-23, -9.5, 2.2, 14, F2, .25, big=.7); M.mound(-17.7, -12, 2.9, 2.5, .45, 'dirt', '#6a5f4f', .0)
    with M.at(-17.9, 0, -13.9, .3, -.98): M.box(0, 0, 0, 3.4, .25, 3.6, 'concrete_stain', '#7d776c', col=False, lm=.5)
    # 무너진 곳에 자란 나무·풀, 가구
    tree(1, -22.6, .02, -12.9 + .2, .95, 1.); M.scatter(GS + WD, 60, (-33, -14, -12, -6.5), F2, lods=(.3, .4, .3)); M.scatter(GS + WD, 34, (-26, -15, -13, -7), 0., lods=(.35, .35, .3))
    for i in range(7): M.mound(R.uniform(-31, -13), R.uniform(-13, -7.5), R.uniform(.7, 1.8), R.uniform(.5, 1.1), .06, 'moss', '#5a5c33', F2, seed=i, n=10, m=2)
    for x, z, yw in ((-30, -28.3, 0), (-27.4, -28.3, 0), (-14, -28.6, 0)): shelf(x, 0, z, yw)
    for x, z, yw in ((-30, -22.5, .1), (-29.6, -12, 1.4), (-22.5, -21.5, .2)): desk(x, 0, z, yw)
    desk(-15, F2, -23, 1.5); desk(-24, F2, -27.5, .1); shelf(-29.5, F2, -29.3, 0); shelf(-21, F2, -29.3, 0)
    # 2층 → 고가 다리: 쓰러진 간판 철판
    M.box(-9.5, F2 - .13, -18.15, 3.4, .13, 2.1, 'checker', '#6b655b', lm=.8); [M.box(-9.5, F2 - .3, -18.15 + s * .95, 3.3, .2, .1, 'rust', '#553a2b', col=False, lm=.4) for s in (-1, 1)]
    M.door('doorA', -14.8, 0, -6, 0, w=1.1, h=2.2, name='철문')
    M.ivy(x1, z1, x1, z0, 0, 8.2, 46); M.ivy(x0, z1, x1, z1, 0, 8.2, 44, lod=0); tree(0, -9.7, 0, -27.5, .9, 2)
def shelf(x, y, z, yaw):
    with M.at(x, y, z, yaw):
        for a in (-.9, .9):
            for b in (-.2, .2): M.box(a, 0, b, .05, 1.9, .05, 'rust', '#5d4536', col=False, lm=.2)
        for h in (.15, .72, 1.3, 1.85): M.box(0, h, 0, 1.84, .03, .46, 'rust', '#6a5140', col=False, lm=.4)
        for i in range(7): w = R.uniform(.16, .4); M.box(R.uniform(-.75, .75), (.18, .75, 1.33)[i % 3], R.uniform(-.05, .05), w, R.uniform(.14, .34), .28, ['plywood', 'metal', 'metal'][i % 3], ['#77664a', '#56645e', '#73453a'][i % 3], col=False, lm=.3, lod=1)
        M.col(0, 0, 0, 1.9, 1.9, .5, 'metal')
def desk(x, y, z, yaw):
    with M.at(x, y, z, yaw): M.box(0, .72, 0, 1.5, .04, .75, 'wood', '#7b6a52', col=False, lm=.6); [M.box(a, 0, 0, .04, .72, .7, 'metal', '#565a52', col=False, lm=.4) for a in (-.72, .72)]; M.box(.45, .2, 0, .42, .5, .68, 'metal', '#5e6259', col=False, lm=.3); M.box(-.3, .76, -.1, .42, .32, .06, 'metal', '#2a2b2a', col=False, lm=.3, lod=1)
    M.colrot(x, y, z, 1.5, .76, .75, yaw, 'wood')

# ---------- 서남 차고 B ----------
def garage():
    x0, x1, z0, z1 = -34, -12, 10, 30; H = 4.2
    M.wall(x0, z0, x1, z0, 0, H, .3, 'plaster_ruin', '#8f8676', holes=[(9.5, 1.1, 0, 2.15), (14, 2.2, 1.1, 2.6), (3.5, 2.2, 1.1, 2.6)][:3], inner=('concrete_stain', '#77736a')) if False else M.wall(x1, z0, x0, z0, 0, H, .3, 'plaster_ruin', '#8f8676', holes=[(11.5, 1.1, 0, 2.15), (4, 2.2, 1.1, 2.6)], inner=('concrete_stain', '#77736a'), base=(.9, 'concrete_stain', '#5d645c'))
    M.wall(x1, z1, x1, z0, 0, H, .3, 'plaster_ruin', '#8f8676', holes=[(5.6, 3.6, 0, 3.2), (12, 3.6, 0, 3.2), (1.5, 2, 1.1, 2.5)], inner=('concrete_stain', '#77736a'), base=(.9, 'concrete_stain', '#5d645c'))
    M.wall(x0, z1, x1, z1, 0, H, .3, 'plaster_ruin', '#8f8676', holes=[(3, 2.2, 1.1, 2.6), (10, 2.2, 1.1, 2.6)], inner=('concrete_stain', '#77736a')); M.wall(x0, z0, x0, z1, 0, H, .3, 'plaster_ruin', '#8f8676', inner=('concrete_stain', '#77736a'))
    for a, x in ((z0, -17.1), (z1, -29.9), (z1, -22.9)): window(M, x, a, 0 if a > 20 else pi, 1.1, 2.2, 1.5, (4, 2), .5); M.col(x, 1.1, a, 2.2, 1.5, .1, 'glass')
    window(M, x1, 27.5, pi / 2, 1.1, 2, 1.4, (3, 2), .5); M.col(x1, 1.1, 27.5, .1, 1.4, 2, 'glass')
    M.quad((x0, .03, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'concrete_floor', '#67635b', lm=1.3)
    def roof(a, b, c, d): M.box((a + b) / 2, H, (c + d) / 2, b - a, .3, d - c, 'concrete_stain', '#837d72', tops=('roof', '#54514a'), lm=1)
    roof(x0 - .1, -25, z0, z1 + .1); roof(-20.5, x1 + .1, z0, z1 + .1); roof(-25, -20.5, z0, 17.5); roof(-25, -20.5, 22.5, z1 + .1)   # 천창 구멍
    for z in (17.4, 22.6): M.box(-22.75, H + .3, z, 4.7, .3, .2, 'concrete', CON, lm=.5)
    for x in (-25.1, -20.4): M.box(x, H + .3, 20, .2, .3, 5.4, 'concrete', CON, lm=.5)
    for i in range(6): M.box(-22.75, H + .48, 17.9 + i * .84, 4.5, .06, .06, 'metal', '#5b5d57', col=False, lm=.2)
    for i in range(4): i != 1 and M.box(-24 + i * 1.1, H + .55, 20, 1.0, .02, 5, 'gloss', '#4a5552', col=False, lm=.5)
    for a, b, c, d in ((x0, x1, z1, z1), (x0, x0, z0, z1)): M.box((a + b) / 2, H + .3, (c + d) / 2, max(.2, b - a), .7, max(.2, d - c), 'plaster_ruin', '#8f8676', lm=.6)
    M.box(-22, H + .3, z0, 20, .7, .2, 'plaster_ruin', '#8f8676', lm=.6, ) if False else M.box(-20.5, H + .3, z0, 17, .7, .2, 'plaster_ruin', '#8f8676', lm=.6)
    M.box(x1, H + .3, 19, .2, .7, 18, 'plaster_ruin', '#8f8676', lm=.6)
    for x in (-27, -19):
        for z in (16.5, 23.5): M.box(x, 0, z, .4, H, .4, 'concrete_stain', '#8b8474', lm=.7); M.box(x, 0, z, .42, 1.1, .42, 'metal', '#8c7a35', col=False, lm=.5)
    # 바깥 계단(안마당 → 지붕)
    t = M.stairs(-24.2, 0, 9.05, '-x', 26, 1.5, 'concrete_stain', '#8a8478', rise=4.5 / 26, run=.29, rail=(-1,) if False else (1,)); M.box(-32.9, 4.2, 9.05, 2.4, .3, 1.7, 'concrete_stain', '#8a8478'); M.box(-33.8, 0, 9.05, .5, 4.2, 1.5, 'concrete_stain', '#8a8478'); M.rail([(-34, 4.5, 8.25), (-31.8, 4.5, 8.25)], color='#5d4a3c')
    # 지붕 → 남쪽 고가 조각: 넘어진 광고판
    M.box(-9.95, 4.38, 28.6, 4.3, .12, 1.3, 'corrugated', '#77705f', lm=.7); [M.box(-9.95, 4.2, 28.6 + s * .55, 4.3, .18, .1, 'rust', '#553a2b', col=False, lm=.3) for s in (-1, 1)]
    car('van', 3, -16.5, .03, 15.6, pi, 4, .5); shelf(-33.3, 0, 27, pi / 2); shelf(-33.3, 0, 24.5, pi / 2); desk(-29, 0, 29.1, 0); shelf(-16, 0, 29.4, 0)
    lift(-16, 22); M.scatter(GS + WD, 16, (-25, 18, -20.5, 22), .03); M.mound(-22.7, 20, 1.9, 1.7, .12, 'dirt', '#5c5140', .03)
    M.ivy(x1, z1, x1, z0, 0, 4.9, 22); M.ivy(x1, z0, x0, z0, 1, 4.9, 20)
    M.scatter(GS, 40, (-33, 11, -13, 29), 4.5, pred=lambda x, z: not (-25.3 < x < -20.2 and 17.2 < z < 22.8)); [M.mound(R.uniform(-32, -14), R.uniform(12, 28) if i % 2 else R.uniform(24, 29), R.uniform(.8, 1.8), R.uniform(.6, 1.4), .07, 'moss', '#565a30', 4.5, n=10, m=2, seed=i) for i in range(7)]
    M.text('sgB', '대한 카센타', 640, 120, '#d8d2bf', '#274a63', grime=.6); M.panel('sgB', -11.8, 3.45, 19.5, 6, .75, pi / 2, depth=.14, side='#39424a')
def lift(x, z):
    for s in (-1, 1): M.box(x, 0, z + s * 1.35, .35, 3.1, .3, 'rust_paint', '#4f6b70', lm=.5); M.box(x, 1.55, z + s * .7, .2, .12, 1.1, 'rust', '#553a2b', col=False, lm=.3)
    M.box(x, 3.0, z, .3, .15, 3, 'rust_paint', '#4f6b70', col=False, lm=.3); car('hatch', 1, x, 1.68, z, 0, 2, .7)

# ---------- 동쪽 상가 C ----------
def shops():
    x0, x1, z0, z1 = 21.5, 38, -14, 10; F2 = 3.9; ix, ic = 'plaster_peel', '#a8a08c'
    M.wall(x0, z0, x0, z1, 0, F2, .3, 'facade_tile', '#8d8371', holes=[(1.2, 3.6, .5, 2.9), (5.4, 1.1, 0, 2.3), (9.2, 1.0, 0, 2.3), (10.6, 4, .5, 2.9), (16, 3, 0, 2.9), (19.9, 3, .5, 2.9)], inner=(ix, ic)) if False else M.wall(x0, z0, x0, z1, 0, F2, .3, 'facade_tile', '#8d8371', holes=[], inner=(ix, ic)) if False else None
    H = [(1.2, 3.6, .5, 2.9), (5.4, 1.1, 0, 2.3), (9.2, 1.0, 0, 2.3), (10.6, 4, .5, 2.9), (16, 3, 0, 2.9), (19.9, 3, .5, 2.9)]
    M.wall(x0, z0, x0, z1, 0, F2, .3, 'facade_tile', '#8d8371', holes=H, inner=(ix, ic))
    brickwall(M, x0, z0, x0, z1, F2, 3.4, color=BR2, sp=3.2, ww=1.6, wh=1.7, inner=(ix, ic), broken=.5)
    brickwall(M, x0, z1, x1, z1, 0, F2, color=BR2, inner=(ix, ic), doors=[(1.2, 1.1, 0, 2.2)], skipw=(1, 2)); brickwall(M, x0, z1, x1, z1, F2, 3.4, color=BR2, inner=(ix, ic), doors=[(1.2, 1.1, 0, 2.2)])
    M.wall(x1, z1, x1, z0, 0, 7.3, .3, 'brick', BR2, inner=(ix, ic)); M.wall(x1, z0, x0, z0, 0, 7.3, .3, 'brick', BR2, inner=(ix, ic))
    for a, w, lo, hi in H:
        if lo: z = z0 + a + w / 2; window(M, x0, z, -pi / 2, lo, w, hi - lo, (3, 1), 1, frame='#565349', glass=False)
    M.quad((x0, .17, z1), (x1 - x0, 0, 0), (0, 0, z0 - z1), 'tile_check', '#7d766a', lm=1.2); M.col((x0 + x1) / 2, 0, -2, x1 - x0, .17, 24, 'concrete')
    def slab(a, b, c, d): M.box((a + b) / 2, F2 - .25, (c + d) / 2, b - a, .25, d - c, 'plaster_peel', '#8d8777', tops=('laminate', '#6b5b48'), lm=1.2)
    slab(x0, x1, z0, -1.14); slab(x0, 35.9, -1.14, 5.2); slab(x0, x1, 5.2, z1)   # 계단 구멍 x 35.9-38, z -1.14..5.2
    M.stairs(36.95, .17, 5.0, '-z', 22, 1.7, 'concrete_stain', '#8a8478', rise=(F2 - .17) / 22, run=.28, rail=(1,) if False else (-1,)); M.rail([(35.95, F2, 5.1), (35.95, F2, -1.1)], color='#5d4a3c'); M.rail([(35.95, F2, 5.15), (37.9, F2, 5.15)], color='#5d4a3c')
    M.box(29.75, 7.3, -2, 16.9, .3, 24.4, 'concrete_stain', '#837d72', tops=('roof', '#4b4944'), lm=.7); M.box(x0, 7.6, -2, .3, .6, 24.3, 'brick', BR2, col=False, lm=.4)
    M.wall(21.5, -6.2, 33, -6.2, .17, F2 - .42, .14, ix, ic, holes=[(8, 1.1, 0, 2.15)]); M.wall(21.5, 1, 33, 1, .17, F2 - .42, .14, ix, ic, holes=[(5, 1.1, 0, 2.15)]); M.wall(28, -14, 28, 5, F2, 3.4, .14, ix, ic, holes=[(4, 1.1, 0, 2.15), (13, 1.1, 0, 2.15)]); M.wall(28, -2, 21.5, -2, F2, 3.4, .14, ix, ic, holes=[(3, 1.1, 0, 2.15)])
    for z in (-11, -9, -7.4): shelf(26 + (z + 11), .17, z, pi / 2 if z > -8 else 0)
    M.bevel(24.6, .17, -2.2, .7, 1.05, 3.6, .04, 'laminate', '#7c6a52'); shelf(30, .17, -5.7, 0); shelf(27, .17, 4.5, pi / 2); shelf(29.6, .17, 4.5, pi / 2); desk(25, F2, -11, .2); desk(33, F2, -12.5, 0); shelf(28.5, F2, 9.5, 0); desk(25, F2, 5, 1.6); M.bevel(32, F2, 1, 2, .42, .9, .08, 'metal', '#574c42'); M.bevel(32, F2 + .42, 1.35, 2, .4, .22, .06, 'metal', '#574c42', col=False)
    M.text('sgC1', '한빛약국', 512, 110, '#e4e0d0', '#2f6a4a', grime=.55); M.text('sgC2', '새온분식 · 국수', 640, 110, '#e7dcc0', '#8a3b2a', grime=.6, seed=4); M.text('sgC3', '현대전파사', 512, 110, '#dadfe0', '#2c3f5e', grime=.6, seed=8)
    for n, z, w in (('sgC1', -11, 5.2), ('sgC2', -1.6, 6.4), ('sgC3', 6.6, 5)): M.panel(n, 21.32, 3.0, z, w, .85, -pi / 2, depth=.16, side='#4a4a45')
    for z in (-11, 6.6):   # 찢어진 차양
        M.quad((21.3, 2.95, z + 2.3) if False else (20.2, 2.55, z - 2.2), (0, 0, 4.4), (1.1, .4, 0), 'rust_paint', '#6a5a46', lm=.5, double=True); M.pipe([(21.3, 2.3, z - 2.1), (20.2, 2.55, z - 2.1)], .02, 'metal', '#55554f', n=4, lod=1); M.pipe([(21.3, 2.3, z + 2.1), (20.2, 2.55, z + 2.1)], .02, 'metal', '#55554f', n=4, lod=1)
    # 비상계단 (2층 남쪽 문 → 길)
    M.box(23.25, F2 - .1, 10.95, 2.6, .1, 1.6, 'checker', '#5b5750', lm=.6); t = M.stairs(31.1, 0, 10.95, '-x', 23, 1.1, 'checker', '#5b5750', rise=F2 / 23, run=.285, solid=False, rail=(1, -1)); M.rail([(21.95, F2, 11.75), (24.5, F2, 11.75)], color='#5d4a3c'); M.rail([(21.95, F2, 10.2), (21.95, F2, 11.75)], color='#5d4a3c'); [M.box(x, 0, 11.65, .1, F2 - .1, .1, 'rust', '#553a2b', lm=.3) for x in (22.05, 24.4)]
    M.door('doorC', 21.5, .0, -3.8, -pi / 2, w=1.0, h=2.3, name='가게 문')
    M.ivy(x0, z0, x0, z1, 1.5, 7.9, 40); M.ivy(x0, z1, x1, z1, 1, 7.6, 18)
    M.scatter(WD + GS, 26, (22, -13, 35, 9), .18, lods=(.3, .3, .4), size=(.5, .8))

# ---------- 둘레 ----------
R0 = np.random.default_rng(5)
def border():
    block(M, 30, -26.2, 17, 24, 13.6, 'xZz', mat='brick', color=BR3, shop=False, sp=2.9); M.ivy(21.5, -38, 21.5, -14, 0, 11, 40, size=(1.8, 3.2))
    block(M, 14, -48, 15, 18, 17, 'Z', col=False, color=BR2); block(M, -24, -43, 26, 16, 15, 'ZX', color=BR3, col=False); M.col(0, 0, -39, 2 * S, 12, 2); M.box(-8.2, 0, -38.6, 1.2, 4.2, 2, 'brick', BR)
    block(M, 30, 46, 24, 16, 14.5, 'zx', color=BR, col=False, sp=3.1); block(M, 6, 47, 20, 14, 11, 'z', color=BR2, col=False); block(M, -22, 44, 26, 16, 12.5, 'zX', color=BR3, col=False); M.col(0, 0, 39, 2 * S, 12, 2); block(M, 46, 18, 14, 44, 12, 'x', color=BR2, col=False)
    M.col(-24, 0, -36.6, 26, 12, 3.2)   # 서북 건물 앞면(들어가지지 않게)
    # 남쪽 고가 끝: 철망과 콘크리트 방호벽, 통행 금지 판
    meshimg(M); fence(M, DX0 + .3, 36.5, DX1 - .3, 36.5, 2.3, DY)
    for i in range(6): jersey(DX0 + 1.5 + i * 2.02, DY, 36.95 + .05 * (i % 2), R0.normal(0, .03))
    M.text('sgN', '통행 금지', 512, 200, '#e9e2cf', '#8f2a20', size=104, grime=.5, border='#e9e2cf'); M.panel('sgN', -1.5, DY + 1.25, 36.42, 1.8, .7, pi, depth=.03, side='#6a6b64', lm=.7)
    for x in (-S - 1, S + 1): M.col(x, 0, 0, 2, 12, 2 * S)
    # 서쪽 벽돌 담, 서남 모퉁이
    M.wall(-34, 10, -34, -6, 0, 2.8, .3, 'brick', BR2, caps='Y') if False else M.wall(-34.2, -6, -34.2, 10, 0, 2.8, .3, 'brick', BR2, caps='Y'); M.ivy(-34.2 + .3, 10, -34.2 + .3, -6, 0, 2.9, 16); tree(0, -36.5, 0, 2, 1.1, 0, True); tree(1, -37, 0, -3, 1, 1, True); tree(0, -36.6, 0, 7, .9, 2, True)
    # 길 북쪽 끝: 무너진 벽돌과 가로막은 짐차
    M.rubble(14, -36, 7, 60, M.moundy(14, -37, 8, 4.5, 2.2), 2.4, big=1.5, mat='concrete'); M.mound(14, -37, 8, 4.5, 2.2, 'dirt', '#6a5b4b', 0, n=18, m=5); [M.col(14, 0, -37, w, h, d) for w, h, d in ((13, .7, 6), (10, 1.5, 4.4), (7, 2.0, 3))]; M.put(slim(P.boxtruck(hx('#8a5a32') if False else (1, .55, .3))), 11, .9, -34.3, .35, tint=None, roll=.12, lm=.6); M.colrot(11, .5, -34.3, 6.4, 3.1, 2.3, .35, 'metal')
    M.wall(5, -37.6, 21.5, -37.6, 0, 3.2, .3, 'concrete_stain', CON, caps='Y')
    # 남쪽: 콘크리트 차단벽 + 컨테이너 + 담
    for i, x in enumerate(np.arange(9.3, 19, 2.15)): jersey(x, 0, 35.4 + .25 * math.sin(i * 2.1), R.normal(0, .08))
    container(14, 0, 37.1, 0, '#6d4a36'); M.wall(38, 36.4, 20.4, 36.4, 0, 2.8, .3, 'brick', BR2, caps='Y'); M.wall(7.4, 36.4, -12, 36.4, 0, 2.6, .3, 'concrete_stain', CON, caps='Y'); M.col(-2, 2.6, 37.2, 20, 7, 1.5); M.wall(-12, 36.4, -12, 30, 0, 2.6, .3, 'concrete_stain', CON, caps='Y') if False else M.wall(-12, 30, -12, 36.4, 0, 2.6, .3, 'concrete_stain', CON, caps='Y'); M.ivy(38, 36.2, 20.4, 36.2, 0, 3, 18); M.ivy(7.4, 36.2, -12, 36.2, 0, 2.8, 14)
def jersey(x, y, z, yaw, c='#948f84'):
    g = Geo().prism('concrete', [(-.3, 0), (.3, 0), (.3, .08), (.12, .35), (.09, .86), (-.09, .86), (-.12, .35), (-.3, .08)], 'x', -1, 1, tint=(.68, .66, .6)) ; M.put(g, x, y, z, yaw, lm=.7); M.colrot(x, y, z, 2, .86, .46, yaw)
def container(x, y, z, yaw, c, L=6.06):
    with M.at(x, y, z, yaw):
        for a in (-1, 1):
            for b in (-1, 1): M.box(a * (L / 2 - .08), 0, b * 1.14, .16, 2.59, .16, 'rust_paint', c, col=False, lm=.3)
        for b in (-1, 1): [M.box(0, h, b * 1.17, L, .14, .1, 'rust_paint', c, col=False, lm=.3) for h in (.0, 2.45)]; M.quad((-L / 2, .1, 1.17 * b) if b > 0 else (L / 2, .1, 1.17 * b), (b * L, 0, 0), (0, 2.38, 0), 'corrugated', c, lm=.7)
        for a in (-1, 1): M.quad((a * (L / 2 - .03), .1, 1.1 * a), (0, 0, -2.2 * a), (0, 2.4, 0), 'corrugated', c, lm=.7)
        M.quad((-L / 2, 2.57, 1.2), (L, 0, 0), (0, 0, -2.4), 'corrugated', c, lm=.6); M.col(0, 0, 0, L, 2.59, 2.42, 'metal')

# ---------- 멀리 ----------
def far():
    M.grid(np.array([[(x, -1.5 + 9 * max(0, math.hypot(x, z) / 260 - .45) * (1 + .5 * math.sin(x * .03) * math.cos(z * .024)), z) for x in np.linspace(-420, 420, 15)] for z in np.linspace(420, -420, 15)]), 'grass', '#5c6442', lm=.02)
    for z0, z1 in ((-150, -40),): M.box(-1.5, DY - .4, (z0 + z1) / 2, 13, .4, z1 - z0, 'concrete_stain', GIR, tops=('asphalt', '#55534e'), col=False, lm=.15, skip='Z'); [M.box(x, DY, (z0 + z1) / 2, .3, .85, z1 - z0, 'concrete_stain', '#8b867a', col=False, lm=.1) for x in (DX0 + .15, DX1 - .15)]; [M.box(-1.5, -2, z, 8, 5.4, 1.4, 'concrete_stain', GIR, col=False, lm=.1) for z in range(-148, -44, 24)]
    for i in range(13): car(['sedan', 'hatch', 'suv', 'van'][i % 4], i, -5.5 + (i * 3.3) % 9.5, DY, -44 - i * 5.5, pi / 2 + R.normal(0, .15), i, far=True) if i < 9 else None
    for i, (x, z, w, d, h) in enumerate([(-32, -66, 24, 22, 19), (-36, -96, 28, 24, 24), (-34, -128, 26, 30, 17), (26, -72, 30, 20, 14), (44, -96, 34, 22, 20), (24, -124, 24, 22, 15), (64, -60, 24, 30, 18), (72, -20, 24, 30, 15), (70, 20, 22, 26, 20), (-58, -30, 22, 30, 18), (-62, 10, 22, 36, 14), (-54, 52, 30, 26, 18), (0, 78, 34, 18, 19), (40, 74, 30, 22, 15), (-70, -80, 26, 40, 30), (88, -110, 36, 30, 26)]):
        block(M, x, z, w, d, h, 'Z' + ('X' if x < 0 else 'x') + ('z' if z > 0 else ''), col=False, color=[BR, BR2, BR3, '#877c6c'][i % 4], lm=.1, lod=0 if i < 9 else 1, sp=3.4, fl=3.6, top=False)
    arch(70, -250)
    for i in range(46): a = R.uniform(0, 6.28); d = R.uniform(52, 130); x, z = math.cos(a) * d, math.sin(a) * d; abs(x + 1.5) < 12 and z < 0 or M.put(TL[i % 2], x, -1, z, a, R.uniform(.9, 1.5), dome=np.array([0, 4.4, 0]), lod=i % 3 and 1, sway=.2)
    # 동쪽으로 갈라져 내려가는 고가
    C = [(60 + 44 * math.cos(t), 9 - 2 * t, -40 + 50 * math.sin(t)) for t in np.linspace(pi * .95, pi * 2.05, 16)]; W = lambda p, k, dy: (60 + (p[0] - 60) * k, p[1] + dy, -40 + (p[2] + 40) * k)
    for a, b, dy0, dy1 in ((.88, 1.12, 0, 0), (1.12, 1.12, 0, -1.2), (.88, .88, -1.2, .8), (.9, .88, .8, .8), (1.12, .88, -1.2, -1.2)): M.grid(np.array([[W(p, a, dy0) for p in C], [W(p, b, dy1) for p in C]]), 'concrete_stain', '#827d72', lm=.08, double=True)
    for p in C[1::3]: M.cyl(p[0], -3, p[2], 1.1, p[1] + 2, 'concrete_stain', GIR, n=8, cap='', col=False, lm=.1)
def arch(x, z):
    """먼 아치 철교"""
    with M.at(x, 0, z, .25):
        c = '#7c6f60'
        for s in (-1, 1):
            for x0 in (-62, 2):
                A = [(x0 + 30 * (1 - math.cos(t)), 10 + 36 * math.sin(t), s * 7) for t in np.linspace(0, pi, 15)]; B = [(x0 + 30 + (p[0] - x0 - 30) * .88, 10 + (p[1] - 10) * .84, p[2]) for p in A]; M.pipe(A, 1.0, 'rust', c, n=5, lm=.05); M.pipe(B, .8, 'rust', c, n=5, lm=.05)
                for p, q in zip(A[1:-1], B[1:-1]): M.pipe([p, q], .35, 'rust', c, n=4, lm=.02)
                for p in B[2:-2]: M.pipe([p, (p[0], 9, p[2])], .22, 'rust', c, n=4, lm=.02)
        M.box(0, 7.5, 0, 170, 2.2, 15, 'rust', c, col=False, lm=.05); [M.box(q, -6, 0, 5, 14, 15, 'concrete_stain', GIR, col=False, lm=.05) for q in (-62, 0, 62)]

# ---------- 움직이는 것 ----------
def parts():
    with M.part('doorA'): M.box(.55, 0, 0, 1.08, 2.18, .05, 'rust_paint', '#56655f', col=False); M.box(.55, .15, .03, .8, .8, .02, 'rust_paint', '#4a5852', col=False); M.box(.55, 1.15, .03, .8, .8, .02, 'rust_paint', '#4a5852', col=False); M.cyl(.96, 1.02, .07, .025, .14, 'metal', '#77736a', axis='x', col=False)
    with M.part('doorC'): M.box(.5, 0, 0, .98, 2.28, .04, 'metal', '#5b4b3a', col=False); M.quad((.12, 1., .024), (.76, 0, 0), (0, 1.1, 0), 'gloss', '#47504e'); M.quad((.88, 1., -.024), (-.76, 0, 0), (0, 1.1, 0), 'gloss', '#47504e')
    with M.part('shut'):
        M.box(0, 0, 0, 3.56, 3.2, .05, 'shutter', '#6f776f', col=False); M.box(0, 0, 0, 3.56, .1, .09, 'metal', '#55564f', col=False)
    with M.part('barrel'):
        M.lathe(0, 0, 0, [(.0, .0), (.285, 0), (.29, .02), (.285, .28), (.297, .3), (.285, .32), (.285, .57), (.297, .59), (.285, .61), (.285, .86), (.295, .88), (.27, .88), (.265, .855), (0, .855)], 'rust_paint', '#8e3527', n=16)
    with M.part('gas'): M.lathe(0, 0, 0, [(.0, .02), (.13, .02), (.155, .08), (.155, 1.0), (.13, 1.14), (.06, 1.22), (.045, 1.3), (0, 1.3)], 'rust_paint', '#8a8f8a', n=12); M.cyl(0, 1.28, 0, .03, .12, 'metal', '#9a8a4a', col=False); M.cyl(0, 1.38, 0, .05, .03, 'metal', '#7a3a2a', col=False)
    with M.part('crate'): M.box(0, 0, 0, .9, .9, .9, 'wood', '#8a7453', col=False); [M.box(a, 0, b, .1, .94, .1, 'wood', '#6f5b3f', col=False) for a in (-.43, .43) for b in (-.43, .43)]; [M.box(0, h, b, .94, .1, .05, 'wood', '#6f5b3f', col=False) for h in (.02, .84) for b in (-.46, .46)]
    with M.part('pane'): M.quad((-1.75, 0, 0), (3.5, 0, 0), (0, 2.35, 0), 'glass', '#9fb0ac', double=True)
    with M.part('pane2'): M.quad((-1.45, 0, 0), (2.9, 0, 0), (0, 2.35, 0), 'glass', '#9fb0ac', double=True)
    with M.part('hydrant'): M.lathe(0, 0, 0, [(.16, 0), (.16, .05), (.1, .07), (.1, .5), (.14, .52), (.14, .57), (.1, .62), (.03, .7), (0, .7)], 'rust_paint', '#9c3a2a', n=12); M.cyl(0, .4, 0, .055, .34, 'rust_paint', '#9c3a2a', axis='x', col=False)
    B = [(0, 0, 0, .58, .88, .58)]
    for x, y, z in ((-9.2, 0, -12), (16.9, .02, 8.4), (17.5, .02, 9.1), (-27.9, .03, 12.2), (-32.9, .03, 15), (3.2, 0, -16), (-13.2, DY, -27.5), (-2, DY, -11.3), (26.5, 0, 22), (27.2, 0, 21.4), (1.8, DY, 33)): M.breakable('barrel', 'barrel', x, y, z, R.uniform(0, 6), B, hp=30, r=.5, cy=.44)
    for x, y, z in ((-32.8, .03, 20.6), (-32.8, .03, 21.05), (35, .17, 8.9), (20.4, .15, -12.6)): M.breakable('gas', 'gas', x, y, z, 0, [(0, 0, 0, .32, 1.35, .32)], hp=25, r=.4, cy=.65)
    for x, y, z in ((-20.2, 0, 3), (-19.1, 0, 3.2), (-19.7, .9, 3.1), (10.3, .02, -20.5), (-30.5, .03, 17.5), (-30.2, .03, 18.6), (33.5, .17, -9), (-28, DY, -20.5), (.5, 0, 31.5), (-16.5, 0, 33.5)): M.breakable('crate', 'crate', x, y, z, 0, [(0, 0, 0, .94, .94, .94)], hp=40, r=.6, cy=.45)
    for z, p, w in ((-11, 'pane', 3.5), (-1.4, 'pane', 3.9), (7.4, 'pane2', 2.9)): M.breakable('glass', p, 21.5, .52, z, pi / 2, [(0, 0, 0, w, 2.35, .08)], hp=8, r=1.4, cy=1.2)
    M.breakable('hydrant', 'hydrant', 8.3, .15, 12, 0, [(0, 0, 0, .3, .7, .3)], hp=35, r=.4, cy=.35)
    M.door('shut', -12, 0, 16.2, pi / 2, w=3.6, h=3.2, t=.1, kind='shutter', open=1, name='셔터'); M.door('shut', -12, 0, 22.6, pi / 2, w=3.6, h=3.2, t=.1, kind='shutter', open=0, name='셔터')

def traffic():
    D = DY + .01; h = pi / 2
    for k, c, x, z, yw in (('pickup', 3, -2.6, -6.2, h + .03), ('sedan', 0, 3.1, -9.6, h - .06), ('hatch', 1, -5.1, -8.8, h + .25), ('hatch', 2, 2.9, -14.8, h), ('sedan', 4, -1.9, -14.0, h - .12), ('van', 6, 3.65, -1.3, h + .03), ('suv', 5, -5.7, -14.4, h - .05), ('sedan', 7, -1.8, -20.6, h + .1), ('suv', 8, -1.3, -27.2, h + .05), ('sedan', 6, 3.25, -26.8, h - .1), ('hatch', 4, -1.6, -35.4, 0.15), ('sedan', 2, 2.6, -35.2, .3), ('hatch', 3, -5.9, -1.6, h + .12)): car(k, c, x, D, z, yw, int(abs(z * 3)))
    M.put(slim(P.bus((1, 1, 1), .5)), -6.05, D, -29.2, h, tint=(.75, .85, .8), lm=.7); M.colrot(-1.3, D, -28.4, 10.9, 3.05, 2.5, h + .1, 'metal') if False else M.col(-6.05, D, -29.2, 2.6, 3.05, 11, 'metal')
    M.put(slim(P.boxtruck((1, .62, .34), (.75, .85, .9))), 1.1, D, 4.35, .03, lm=.7); M.col(1.1, D, 4.35, 6.6, 2.9, 2.4, 'metal')
    for k, c, x, z, yw in (('sedan', 1, 11, -27, h), ('van', 3, 16.8, -21, h + .1), ('hatch', 6, 11.2, -12, h - .3), ('suv', 4, 16.9, -7.6, h), ('sedan', 8, 11.1, 2.6, h + .1), ('sedan', 5, 16.6, 15, h + .6), ('pickup', 7, 11.6, 22, h - .2), ('hatch', 0, 15.6, 29, .4), ('sedan', 3, 27.2, 17.5, .1), ('suv', 7, 32.6, 17.6, .05), ('hatch', 2, 27, 30.5, .2), ('sedan', 4, -3.2, 24.6, .5)): car(k, c, x, .02, z, yw, int(abs(z * 3)) + 1)
    car('sedan', 2, 1.6, 2.02 + .1, 13.4, h, 3, .8, 0, 0) if False else None
    M.put(slim(P.bus((1, 1, 1), .8, 5)), 31.5, .0, 24.5, .12, tint=(.95, .7, .5), lm=.6); M.colrot(31.5, 0, 24.5, 10.9, 3.05, 2.5, .12, 'metal')
    for z in (-30, -8, 14, 33): lamp_post(7.9, .15, z, 0 if z != 14 else .3, 0 if z != 14 else -.06)
    for z in (-38, -14): lamp_post(DX0 + .5, DY, z, 0)
    gantry(-21.6)
    for x, z, yw in ((-6.6, 4.6, .2), (-6.4, 3.2, 1.5), (-4, 32.2, .1), (1, 30.4, -.2)): jersey(x, DY, z, yw)
    container(-27, 0, -2.2, .0, '#4b6258'); car('hatch', 8, -14, .02, 1, 1.1, 2, .6)

def green():
    D = DY
    for z in np.arange(-36, 6, 5): [M.mound(s, z + R.uniform(-1, 1), R.uniform(.5, 1.3) * (.5 if -5 < s < 2 else 1), R.uniform(1, 2.6) * (.45 if -5 < s < 2 else 1), R.uniform(.05, .11), ['moss', 'leafy', 'dirt'][int(R.integers(3))], ['#565a30', '#68653f', '#5d5342'][int(R.integers(3))], D, n=10, m=2, seed=int(z * 9)) for s in (DX0 + .9 + R.uniform(0, .5), DX1 - .9 - R.uniform(0, .5), R.uniform(-4, 1))]
    edge = lambda x, z: R.random() < (.95 if x < DX0 + 1.7 or x > DX1 - 1.7 else .17 + .25 * (math.sin(x * 2.1 + z * .6) > .55))
    M.scatter(MIX, 330, (DX0 + .35, -37, DX1 - .35, 5.6), D, pred=edge); M.scatter(MIX, 60, (DX0 + .35, 28.3, DX1 - .35, 37), D, pred=edge)
    ramp_y = lambda x, z: max(0, DY * (20 - z) / 14) + .01; M.scatter(MIX, 60, (-6.4, 6.5, 3.7, 19.8), ramp_y, pred=edge if False else lambda x, z: R.random() < .35)
    st = lambda x, z: R.random() < (.9 if x < EX0 + .6 or x > EX1 - .7 else .22 + .3 * (math.sin(x * 1.7 + z * .5) > .6))
    M.scatter(MIX, 420, (7.5, -35, 21.3, 35), .05, pred=st); M.scatter(MIX, 230, (-10.9, -37, 7.4, 35), .01, pred=lambda x, z: not (-8 < x < 5.5 and 5.5 < z < 21) and (x > 5 or x < -8 or R.random() < .25)); M.scatter(MIX, 150, (-33.5, -5.7, -9, 8.2), .03); M.scatter(MIX, 170, (21.8, 12, 37.6, 36), .0); M.scatter(MIX, 50, (-11.6, 20, 7, 36), .03)
    for x, z, n in ((-10.4, -33, 3), (6.3, -24, 3), (6.2, -2, 2), (-10, -3, 3), (-10.3, 11, 3), (6.1, 9, 3), (-33, 6, 2), (-32.5, -4.5, 2), (20.6, 13, 2), (36.5, 13, 3), (37, 33, 3), (22.5, 34.5, 3), (7.2, 20, 2), (-10.4, 26, 2), (20.2, -32, 3), (7, 34, 2)):
        for i in range(n): M.put(BU[i % 3], x + R.normal(0, .8), 0, z + R.normal(0, .9), R.uniform(0, 6), R.uniform(.8, 1.5), dome=np.array([0, 0, 0]), lod=0 if i == 0 else i % 3, sway=.3)
    for x, z in ((DX0 + .9, -33), (DX1 - .9, -11.5), (DX0 + .9, -4.2), (DX1 - .9, -23.7), (DX0 + .9, 34.5), (DX1 - .8, 30)): M.put(BU[int(abs(z)) % 3], x, D, z, z, R.uniform(.7, 1.1), dome=np.array([0, 0, 0]), sway=.3)
    for i, (x, z, s) in enumerate(((6.4, -17, 1.05), (-20.5, 1, 1.1), (-30.5, 5.8, .9), (35, 14.3, 1.1), (24, 27.5, 1.), (36, 30, 1.15), (6.5, 22, .95), (-10.2, 33.5, .9))): tree(i, x, 0, z, s, i * 1.3)
    M.put(TR[1], -7.0, D, -20.3, .5, .5, dome=np.array([0, 4.4, 0]), cut2=.5); M.put(TR[0], -7.1, D, -10.7, 2, .45, dome=np.array([0, 4.4, 0]), cut2=.5)
    for z0, z1, n in ((-38, 6, 50), (28, 38, 12)):   # 난간 밖으로 늘어진 덩굴
        M.ivy(DX1 + .03, z1, DX1 + .03, z0, DY - 2.3, DY + .9, n, hang=1, size=(1.4, 2.6)); M.ivy(DX0 - .03, z0, DX0 - .03, z1, DY - 2.3, DY + .9, n * 2 // 3, hang=1, size=(1.4, 2.6))
    for z in (-34, -22, -10, 2): [M.ivy(x + .7, z + .8, x + .7, z - .8, 0, 3, 3, hang=.2, size=(1, 1.8)) or M.ivy(x - .7, z - .8, x - .7, z + .8, 0, 3, 2, hang=.2, size=(1, 1.8)) for x in (-5.4, 2.4)]
    M.image('leaves', leaves_img()); M.image('stain', blotch(256, 256, (30, 27, 22), 3, a=170)); M.image('crk', crack_img())
    for i in range(34): on = i % 3; x, z, y = (R.uniform(-7, 4), R.uniform(-36, 4), D) if on == 0 else (R.uniform(9, 19), R.uniform(-34, 34), .03) if on == 1 else (R.uniform(-32, -10), R.uniform(-5, 8), .03); M.decal(['leaves', 'crk', 'leaves', 'stain'][i % 4], x, y, z, *([R.uniform(1.6, 3.4)] * 2), yaw=R.uniform(0, 6), lod=i % 3 and 1)

def steps_up():   # 동쪽 길 → 고가 (점검 계단)
    x = 6.0; M.box(DX1 + 1.1, DY - .14, -30.3, 2.3, .14, 1.9, 'checker', '#5b5750', lm=.6) ; M.stairs(6.5, 0, -21.5, '-z', 26, 1.3, 'checker', '#5b5750', rise=DY / 26, run=.302, solid=False, rail=(1, -1)); M.rail([(7.2, DY, -29.4), (7.2, DY, -31.2)], color='#5d4a3c'); M.rail([(5.1, DY, -31.2), (7.2, DY, -31.2)], color='#5d4a3c'); [M.box(7.12, 0, z, .12, DY - .14, .12, 'rust', '#553a2b', lm=.3) for z in (-29.45, -31.15)]
    for z0, d in ((-21.5, -1), (24.5, 1)):   # 계단 아래쪽 절반은 콘크리트 받침(키 큰 감염체가 밑으로 들어가려다 끼지 않게)
        for i in range(15): M.box(6.5, 0, z0 + d * (i + .5) * .302, 1.16, DY / 26 * (i + 1) - .05, .302, 'concrete', '#8b867a', lm=.4)
    # 남쪽 고가로 오르는 계단(없으면 감염체가 못 올라가는 안전한 자리가 됨)
    M.box(DX1 + 1.1, DY - .14, 33.3, 2.3, .14, 1.9, 'checker', '#5b5750', lm=.6); M.stairs(6.5, 0, 24.5, '+z', 26, 1.3, 'checker', '#5b5750', rise=DY / 26, run=.302, solid=False, rail=(1, -1)); M.rail([(7.2, DY, 32.4), (7.2, DY, 34.2)], color='#5d4a3c'); M.rail([(5.1, DY, 34.2), (7.2, DY, 34.2)], color='#5d4a3c'); [M.box(7.12, 0, z, .12, DY - .14, .12, 'rust', '#553a2b', lm=.3) for z in (32.45, 34.15)]

def grimes():
    wallgrime(M); k = ('streak', 'mossy', 'streak', 'basedirt')
    for z0, z1 in ((-40, 6), (28, 40)): dirtywall(M, DX1, z1, DX1, z0, DY - .5, DY + .85, int((z1 - z0) / 4), kinds=('streak',), off=.02, base=False); dirtywall(M, DX0, z0, DX0, z1, DY - .5, DY + .85, int((z1 - z0) / 5), kinds=('streak',), off=.02, base=False)
def play():
    for x, z, y in ((.2, 1.6, DY), (-3, -32.5, DY), (14, -30, 0), (14, 4, 0), (14, 31.5, 0), (-30, -27, 0), (-13, -9, DY), (-31, 3, 0), (-29, 21, 0), (34, 7.5, .17), (26, 7, 3.9), (24, 32.5, 0), (-2, 34, DY), (-3, 22, 0)): M.spawn(x, z, y)
    for x, z, y in ((3, -32, DY), (16.5, -30.5, 0), (18, -14, 0), (-9.6, -34, 0), (-32, -8, 0), (-31, 7, 0), (-32, 28, 0), (14, 34, 0), (36.5, 34.5, 0), (36, 20, 0), (-8, 34.5, 0), (34, -12.5, .17), (35, -12, 3.9), (-31.5, -28.5, DY), (3.5, -37, 0), (4, 36, DY)): M.mspawn(x, z, y)
    for x, z, y in ((-1.3, -10.2, DY), (-22, -23, 0), (-29, -11, DY), (-23, 20, .03), (-30, 26, 4.5), (24, -12.5, 3.9), (30, -11.5, .17), (14, 12, 0), (30, 28, 0), (-26, 6, 0), (-1.5, -28, 0), (0, 31.5, DY)): M.pick(x, z, y)
    M.zone(14, 3, 5.5); M.boss(14, 0, 20)
    M.station('supply', -30.9, .03, 11.2, 0); M.station('supply', 35.3, 3.9, 8.8, pi); M.station('shower', 24.5, 0, 14, 0); M.station('supply', .6, DY, -32.5, 0)
    M.J['noauto'] = [[-8, 16, 3.2], [-8, 11, 3.2]]   # 비탈 서쪽 골목: 잔해에 자동 상자를 넣으면 길이 막힘
    M.J['objs'] = dict(gens=[[-28, .03, 24, 0], [30, 3.9, -10, 0], [14, 0, -24, 0]], route=[[14, 0, 31], [14, 0, 5], [-2, 0, 22], [-1.4, DY, 2], [-3.5, DY, -24], [-3, DY, -32.5]], reach=[-3, DY, -32.5], boss=[14, 0, 20])
    for n, x, y, z, v in (('wind_gap', -1.5, 8, -10, 20), ('insects', 30, 1, 22, 14), ('insects', -22, 1, 2, 14), ('drip', -2, 2, -22, 10), ('crow', 20, 14, -30, 40), ('creak', -3, 9, -21.6, 16), ('bird', -25, 10, -8, 30), ('rubble', -1, 2, 10, 14)): M.amb(n, x, y, z, v)
LIGHT = dict(sun=[.156, .438, -.885], sunCol='#ffc88a', sunI=2.4, skyI=.95, fog=['#dcb98a', .006, 26], haze=.2, exp=1.0, wet=.12, rain=0, cap=[14, 2, 3])
def fill():
    """실내에 되튄 하늘빛을 흉내 내는 약한 넓은 빛(등 모양 없음)"""
    for x, y, z in ((-26, 4., -24), (-26, 4., -14), (-15, 4., -24), (-15, 4., -14), (29.5, 3.4, -9), (29.5, 3.4, -2), (29.5, 3.4, 6), (29.5, 7., -6), (29.5, 7., 4), (-20, 3.6, 24), (-29, 3.6, 24)): M.lamp(x, y, z, 6, 6, 7., '#cdd0cc', mesh=False)
def make_all(): fill(); ground(); [deck(-40, 6), deck(28, 40)]; [pier(z) for z in (-34, -22, -10, 2, 31, 38)]; collapse(); bldA(); garage(); shops(); border(); steps_up(); traffic(); parts(); far(); green(); play(); grimes(); seal(M, -37.7, -37.7, 37.7, 37.7)
V_ = dict(start=((.2, DY + 1.65, 1.6), 0, 0), top=((0, 62, 42), 0, -58, 75), deck=((-1.2, DY + 3.2, 3), 0, -12), deck2=((1, DY + 1.65, -12), 0, 0), stairs=((9.5, 1.65, 21), -160, 12), street=((14, 1.65, 26), 8, 3), street2=((18, 1.65, -18), 190, 2), ramp=((2, 1.65, 27), 5, 6), under=((6.5, 1.65, 14), 30, 2), A1=((-14, 1.65, -8), 50, 2), A2=((-31, DY + 1.65, -16.5), 250, 2), yard=((-12, 1.65, 7.5), 75, 6), gar=((-13.5, 1.68, 28), 50, 0), roofB=((-30, 6.15, 28), -60, -6), shop=((34, 1.8, 7), 50, 0), shop2=((34, 5.5, 7), 60, 0), lot=((22.5, 1.65, 33), -40, 2))
if __name__ == '__main__': run(M, make_all, V_, LIGHT, 'kloofendal_48d_partly_cloudy_puresky', dict(probes=(2., (.9, 3.0, 6.0)), sun=2.4, soft=2, range=3.3), 3.4, .8, .2)
