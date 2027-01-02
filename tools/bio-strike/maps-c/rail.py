# rail: 산속 철도 기지(마지막 대장 전장). python rail.py [see 이름들 | build]
import sys, math, numpy as np
from kitc import *
S = 40; pi = math.pi; hx = P.hx; D = 5.0; VZ0, VZ1 = -22., -14.; VX1 = 28.
M = CMap('rail', S=S, density=10, seed=8); M.need('carpaint', 'gloss', 'bark', 'moss', 'leafy', 'ballast', 'rock', 'cracked'); R = M.R
CON = '#8f8b80'; RED = '#8e2a24'; WHITE = '#c9cac4'; C_ = ('concrete_stain', CON)
GR = [P.clump(6, 1.05, .95, 2, i) for i in range(3)]; GS = [P.clump(7, 1.1, .85, 2, i) for i in range(2)]; IR = [P.clump(8, .85, .95, 2, i) for i in range(3)]; UM = [P.clump(9, .8, .75, 2, i) for i in range(2)]
PI = [P.pine(1, 11, 0, 2, .42), P.pine(4, 9.5, 0, 2, .38), P.pine(6, 10, 0, 3, .2)]; PF = [P.pine(2, 12, 1, 3, .12), P.pine(5, 11, 1, 2, .3)]; BU = [P.bush(i, 1.15, 9) for i in range(2)]
def pine(i, x, z, sc=1., y=0, far=False):
    M.put((PF if far else PI)[i % (2 if far else 3)], x, y, z, i * 1.7, sc, sway=.25, lod=(i % 3 and 1) if far else 0, cut2=0 if far else .35)
    if not far: M.col(x, y, z, .42 * sc, 4, .42 * sc, 'wood')
def ground():
    M.quad((-60, 0, 60), (120, 0, 0), (0, 0, -120), 'leafy', '#5d5f3b', lm=.35); M.quad((-22, .02, 21), (62, 0, 0), (0, 0, -34), 'ballast', '#6f6a60', lm=.8)
    M.quad((-24, .03, 15.5), (52, 0, 0), (0, 0, -4.5), 'cracked', '#77736a', lm=.9); M.quad((-22.5, .035, 40), (5, 0, 0), (0, 0, -25), 'cracked', '#77736a', lm=.7)
    for z in (0, 6): M.put(P.rails(50), 3, .0, z, lm=.5)
    for i in range(40): M.mound(R.uniform(-38, 38), R.choice([R.uniform(19, 39), R.uniform(-30, -12)]), R.uniform(.8, 2.6), R.uniform(.8, 2.2), R.uniform(.05, .12), ['moss', 'leafy', 'dirt'][i % 3], ['#585c33', '#66683f', '#5d5342'][i % 3], .0, seed=i, n=10, m=2, lod=i % 2)
    for i in range(16): M.decal(['stain', 'leaves'][i % 2], R.uniform(-20, 26), .045, R.uniform(-10, 20), R.uniform(1.6, 3.5), R.uniform(1.6, 3.5), yaw=R.uniform(0, 6), lod=i % 2)
def viaduct():
    a, b = -40., VX1; L = b - a; c = (a + b) / 2; zc = (VZ0 + VZ1) / 2
    M.box(c, D - .55, zc, L, .55, VZ1 - VZ0, *C_, tops=('ballast', '#6f6a60'), lm=.9); M.put(P.rails(66), -6, D, -19.2, lm=.5)
    M.box(c, D, -15.6, L, .1, 2.6, 'concrete', '#99958a', lm=.8)   # 걷는 길
    xs = a
    for g0, g1 in [(-33.2, -30.2), (8.2, 9.9), (b, b)]: w = g0 - xs; M.box(xs + w / 2, D, VZ1 - .15, w, .95, .3, *C_, lm=.8); xs = g1
    M.box(c, D, VZ0 + .15, L, .95, .3, *C_, lm=.8)
    for z, s in ((VZ1 + .02, 1), (VZ0 - .02, -1), (VZ1 - 2.6, 1), (VZ0 + 2.6, -1)):   # 강철 들보
        edge = abs(z - zc) > 3.9; col = RED if edge else '#5b4740'; M.box(c, D - 1.65, z, L, 1.1, .05, 'rust_paint', col, lm=.6, lod=0 if edge else 1); [M.box(c, y, z, L, .06, .42, 'rust_paint', col, lm=.4, lod=0 if edge else 1) for y in (D - 1.68, D - .6)]
        if edge: M.box(c, D - 1.28, z + s * .035, L, .3, .02, 'metal', '#b7b3a8', col=False, lm=.4); [M.box(x, D - 1.62, z + s * .12, .05, 1.02, .2, 'rust_paint', col, col=False, lm=.2, lod=1) for x in np.arange(a + 1.5, b, 2.)]
    for x in np.arange(-36, 28, 12): M.box(x, 0, zc, 1.5, D - 2.5, 5.6, *C_, lm=.9); M.box(x, D - 2.5, zc, 1.9, .8, 8.3, *C_, lm=.8); M.box(x, 0, zc, 2.3, .35, 6.6, 'concrete', CON, lm=.5); M.decal('stain', x + .76, 1.4, zc, 4.6, 2.3, pi / 2, 'z', lod=1)
    M.text('fire', '화기엄금', 1024, 300, '#ece6da', '#8f211d', size=210, grime=.28, border='#ece6da')
    T = P.tankwagon()
    for x in (-23.5, -9.5, 5.5): tank(T, x, D, -19.2)
    tank(T, 2, 0, 0); M.stairs(18.0, 0, VZ1 + .85, '-x', 28, 1.3, 'checker', '#5b5750', rise=(D + .1) / 28, run=.29, solid=False, rail=(1, -1)); M.box(9.0, D - .04, VZ1 + .8, 1.9, .14, 1.65, 'checker', '#5b5750', lm=.5); M.rail([(8.1, D + .1, VZ1 + 1.55), (9.9, D + .1, VZ1 + 1.55)], color='#5d4a3c'); M.rail([(8.1, D + .1, VZ1 + .05), (8.1, D + .1, VZ1 + 1.55)], color='#5d4a3c'); [M.box(x, 0, VZ1 + 1.5, .14, D - .1, .14, 'rust', '#553a2b', lm=.3) for x in (8.2, 9.9)]
    for x in (-18, 14): mast(x, D, VZ0 + .5)
def tank(T, x, y, z):
    M.put(T, x, y, z, lm=.8); M.col(x, y + .3, z, 12.3, 3.75, 2.5, 'metal'); r = 1.285; c = y + 2.42; n = 6
    for s in (-1, 1):   # 둥근 옆면을 따라 휜 경고 띠
        for i in range(n):
            t0, t1 = [pi / 2 + (k / n - .5) * 1.25 for k in (i, i + 1)]; p = lambda q, t: np.array([x + q, c - math.cos(t) * r, z + s * math.sin(t) * r]); a, b = (-2.9, 2.9) if s > 0 else (2.9, -2.9); P0, P1, P2 = p(a, t0), p(b, t0), p(a, t1); q = np.array([P0, P1, P1 + P2 - P0, P2]); nn = unit(np.cross(P1 - P0, P2 - P0)); uv = np.array([[0, i / n], [1, i / n], [1, (i + 1) / n], [0, (i + 1) / n]]); M._emit('decal', q, np.repeat(nn[None], 4, 0), M._atlas_uv('decal', 'fire', uv), [[0, 0], [1, 0], [1, 1], [0, 1]], np.ones(3), 0, [[0, 1, 2], [0, 2, 3]], (5.8, .3), .6, 0)
def mast(x, y, z):   # 전차선 기둥
    M.box(x, y, z, .22, 6.2, .22, 'metal', '#77786f', lm=.3); M.pipe([(x, y + 5.7, z), (x, y + 5.9, z + 3.4)], .04, 'metal', '#77786f', n=5, lm=.1); M.pipe([(x, y + 4.9, z), (x, y + 5.85, z + 3)], .03, 'metal', '#77786f', n=5, lm=.1)
def station():
    """흰 둥근 역사: 가운데 (-40,3), 반지름 14. 1층 대합실, 2층 대기실(고가와 다리로 이어짐)"""
    cx, cz, r = -40., 3., 14.; N = 14; A = np.linspace(-pi / 2, pi / 2, N + 1); pt = lambda a, q=r: np.array([cx + math.cos(a) * q, 0, cz + math.sin(a) * q]); H2 = 9.3; W_ = ('plaster', WHITE); WI = ('plaster', '#b9b7ac'); FL = ('granite', '#8b887e')
    for f, y, h in ((0, 0, D), (1, D, H2 - D)):
        for i in range(N):
            p, q = pt(A[i]), pt(A[i + 1]); m = (p + q) / 2; w = np.linalg.norm(q - p); am = (A[i] + A[i + 1]) / 2; yaw = pi / 2 - am; dr = (f == 0 and i in (6, 7, 11)) or (f == 1 and i == 2)
            top = 3.1 if f == 0 else 3.2; lo = 0 if dr else .85
            with M.at(m[0], y, m[2], yaw):
                if lo: M.box(0, 0, 0, w + .1, lo, .24, *W_, col=False, lm=.9)
                M.box(0, top, 0, w + .1, h - top, .24, *W_, col=False, lm=.9); [M.box(s * w / 2, lo, 0, .1, top - lo, .18, 'metal', '#7d817c', col=False, lm=.3) for s in (-1, 1)]
                if not dr:
                    if R.random() < .72: M.quad((-w / 2, lo, 0), (w, 0, 0), (0, top - lo, 0), 'glass', '#8fb3aa', double=True)
                    M.box(0, lo + (top - lo) * .62, 0, w, .06, .08, 'metal', '#7d817c', col=False, lm=.2)
            if dr: M.colrot(m[0], y + top, m[2], w, h - top, .24, yaw, 'concrete')
            else: M.colrot(m[0], y, m[2], w + .1, h, .24, yaw, 'concrete')
        M.wall(-39.7, 17, -39.7, -11, y, h, .3, *W_, inner=WI)
    def fan(y, q0, q1, mat, c, up=1, lm=.9, y2=0): M.grid(np.array([[pt(a, q) + (0, y + (y2 if k == 0 else 0), 0) for a in (A if up > 0 else A[::-1])] for k, q in enumerate((q0, q1))]), mat, c, lm=lm)
    fan(.04, .1, r - .1, *FL); fan(H2, .1, r + .9, 'metal', '#b4b6b1', 1, .7, 1.5); fan(H2 - .02, .1, r + .9, *W_, -1); M.grid(np.array([[pt(a, r + .9) + (0, y, 0) for a in A[::-1]] for y in (H2 - .02, H2 + .45)]), *W_, lm=.6, double=True); fan(H2 + .45, r - .4, r + .9, 'metal', '#b4b6b1')
    # 2층 바닥: 1m 띠로 나눠 계단 구멍(x<-36.8, z 0..6.2)을 비움
    for z0 in np.arange(cz - r, cz + r, 1.):
        zm = z0 + .5; e = cx + math.sqrt(max(.1, r * r - (zm - cz) ** 2)) - .1; s0 = -36.8 if 0 < zm < 6.2 else -39.6
        if e > s0 + .1: M.box((s0 + e) / 2, D - .35, zm, e - s0, .35, 1., *WI, tops=FL, lm=.8)
    M.stairs(-38.2, .04, 8.45, '-z', 28, 2.1, 'concrete', '#a19d92', rise=(D - .04) / 28, run=.3, rail=(1, -1), nose=('metal', '#8a7440')); M.rail([(-36.75, D, 0), (-36.75, D, 6.1), (-39.5, D, 6.1)], color='#8b8e88', mid=3, r=.018)
    # 고가로 가는 다리: 문은 둘레 세 번째 칸(x -33.9..-31, z -10..-8.6)
    M.box(-31.7, D - .3, -11.2, 3.2, .3, 5.6, *C_, tops=('checker', '#6a675f'), lm=.8); [M.rail([(x, D, -13.9), (x, D, z)], color='#8b8e88', mid=3, r=.018) for x, z in ((-33.2, -10.2), (-30.2, -7.9))]
    for z in (-3.5, 3, 9.5): M.cyl(-31.5, 0, z, .24, D - .35, *W_, n=14, lm=.6, col=False); M.col(-31.5, 0, z, .44, D, .44)
    M.bevel(-34.6, .04, -5.2, 4.2, 1.08, .9, .05, 'laminate', '#8a7a62'); M.bevel(-33, D, 12.0, 3.2, 1.0, .8, .05, 'laminate', '#8a7a62')
    for x, z, y in ((-29.5, -1, .04), (-29.5, 7, .04), (-33.5, 11.5, .04), (-29.5, 0, D), (-29.5, 6, D)): bench_(x, y, z, pi / 2 if x > -30 else 0)
    M.text('stn', '청암령역', 768, 190, '#33413f', '#c9cac4', size=130, grime=.25); M.decal('stn', -25.68, 4.15, 3.0, 4.2, 1.0, pi / 2, 'z'); M.text('tm', '열차 시각   청암령 → 새온\n첫차 06:20     막차 21:40\n운행 중지', 640, 320, '#d8c56a', '#1c2220', size=58, grime=.3); M.decal('tm', -39.5, 2.3, 12, 2.8, 1.4, pi / 2, 'z')
    for x, z, y in ((-33, 2, D - .36), (-33, 10, D - .36), (-34, -3, D - .36), (-33, 4, H2 - .05), (-33, -4, H2 - .05)): glamp(M, x, y, z, 9)
def bench_(x, y, z, yaw):
    with M.at(x, y, z, yaw): [M.box(0, .42, d, 2.2, .04, .12, 'wood', '#7a684c', col=False, lm=.3) for d in (-.16, 0, .16)]; [M.box(0, h, -.27, 2.2, .1, .03, 'wood', '#7a684c', col=False, lm=.3) for h in (.6, .78)]; [M.box(q, 0, -.05, .06, .42, .42, 'metal', '#4b4f4c', col=False, lm=.2) for q in (-.9, .9)]; [M.box(q, .42, -.25, .06, .46, .04, 'metal', '#4b4f4c', col=False, lm=.2) for q in (-.9, .9)]
    M.colrot(x, y, z, 2.2, .85, .5, yaw, 'wood')
def tunnel():
    """동쪽 산: 고가 굴(y=5)과 땅 굴(y=0)이 안쪽 계단으로 이어짐"""
    X = VX1
    # 옹벽(바깥면이 서쪽): 굴 입구 둘을 비움
    M.wall(X + .3, -31, X + .3, 12, 0, D, .6, *C_, holes=[(30.5, 5.6, 0, 4.4)], inner=C_); M.wall(X + .3, -31, X + .3, 12, D, 7.2, .6, *C_, holes=[(10., 6.2, 0, 5.2)], inner=C_)
    for z0, z1, y, h in ((-21, -14.8, D, 5.2), (-.5, 5.1, 0, 4.4)):   # 입구 테두리
        for z in (z0 - .25, z1 + .25): M.box(X - .1, y, z, .5, h + .5, .5, 'concrete', '#a39e92', lm=.5, col=False)
        M.box(X - .1, y + h, (z0 + z1) / 2, .5, .6, z1 - z0 + 1, 'concrete', '#a39e92', lm=.5, col=False)
    M.text('tn1', '청암령 굴  길이 1,240 m', 768, 110, '#e4dfcf', None, size=78, grime=.35); M.decal('tn1', X - .02, D + 6.3, -17.9, 5, .7, -pi / 2, 'z'); M.text('tn2', '정비 통로\n관계자 외 출입 금지', 512, 220, '#e9dfb8', '#4b3a1d', size=52, grime=.35); M.decal('tn2', X - .02, 2.3, 7.2, 1.9, .82, -pi / 2, 'z')
    # 윗굴
    M.box(34.4, D - .6, -17.9, 11.6, .6, 6.4, *C_, tops=('ballast', '#6f6a60'), lm=.8); M.put(P.rails(11), 34.1, D, -19.2, lm=.4, lod=1); M.box(33.4, D, -15.5, 9.6, .1, 1.3, 'concrete', '#99958a', lm=.7)
    M.wall(40, -21, X + .6, -21, D, 5.2, .3, *C_, inner=C_); M.wall(X + .6, -14.8, 40, -14.8, D, 5.2, .3, *C_, inner=C_, holes=[(6.2, 2.2, 0, 2.4)]); M.box(34.3, D + 5.2, -17.9, 11.6, .3, 6.6, *C_, lm=.6)
    for i in range(7): M.rock(38.6 + R.uniform(-.6, 1), D, -20.2 + i * .8, R.uniform(1.6, 2.6), R.uniform(1.6, 4.8), R.uniform(1.6, 2.6), i, 'rock', '#6f6a60', n=9, m=4, lod=i % 2, col=False)
    M.quad((39.9, D - .5, -21.2), (0, 0, 6.8), (0, 6, 0), 'rock', '#4a4740', lm=.5, double=True); M.col(39, D, -17.9, 2, 5.2, 6.4, 'concrete'); M.rubble(37, -18.6, 1.2, 16, D, .3, big=.6)
    # 잇는 계단: 위(z -13) → 아래(z -4.6)
    M.wall(34.5, -14.65, 34.5, -4.0, 0, D + 3, .3, *C_, inner=C_); M.wall(37.3, 5.1, 37.3, -14.65, 0, D + 3, .3, *C_, inner=C_); M.box(35.9, D + 2.9, -9.3, 3, .3, 10.8, *C_, lm=.5); M.box(35.9, D - .3, -13.85, 2.5, .3, 1.75, *C_, lm=.5); M.stairs(35.9, 0, -4.6, '-z', 28, 2.4, *C_, rise=D / 28, run=.3, rail=(1,), nose=('metal', '#8a7440')); M.wall(37.2, -4.2, 34.5, -4.2, 4.4, D + 3 - 4.4, .3, *C_, inner=C_)
    # 아래 굴
    M.quad((X, .03, 5.1), (9.3, 0, 0), (0, 0, -9.7), 'cracked', '#6c675c', lm=.9); M.wall(X + .6, 5.1, 37.2, 5.1, 0, 4.4, .3, *C_, inner=C_); M.wall(34.5, -.5, X + .6, -.5, 0, 4.4, .3, *C_, inner=C_); M.wall(34.5, -4.2, 34.5, -.5, 0, 4.4, .3, *C_, inner=C_); M.box(33, 4.4, .5, 9, .3, 9.4, *C_, lm=.5)
    for x, z in ((31, 2.3), (35.9, 0)): M.box(x, 4.32, z, 1, .08, .3, 'metal', '#8d8d84', col=False, lm=.2); M.lamp(x, 4.3, z, .9, .2, 9, '#ffd9a0')
    for x in (31, 35): glamp(M, x, D + 5.15, -17.9, 12, '#ffd9a0')
    glamp(M, 35.9, D + 2.85, -10, 9, '#ffd9a0')
    for i in range(3): M.pipe([(X + .7, 3.6 + i * .2, 4.85), (37, 3.6 + i * .2, 4.85)], .06, 'rust_paint', ['#7c6a5a', '#56655f', '#7c7566'][i], n=6, lm=.3, lod=1)
    # 산: 옹벽 위로 솟은 바위산. 남쪽과 북쪽도 땅까지 비탈로 이어짐
    nz = lambda x, z: 1.6 * math.sin(x * .31 + z * .23) + 1.1 * math.sin(x * .17 - z * .41 + 2) + .7 * math.sin(x * .7 + z * .55 + 1)
    def f(x, z): u = x - 28.4; q = min(1, max(0, (15 - z) / 30)); return 12.1 + (.22 + .78 * q * q * (3 - 2 * q)) * u * .78 * (1 if u < 30 else 30 / u + .35 * (u - 30) / u) + nz(x, z) * min(1, u / 5) + 5 * max(0, math.sin(z * .06 + x * .05)) * min(1, u / 14)
    K = 'rock', '#4d4b3c'; xs = np.array([28.4, 30.5, 33, 36, 40, 45, 52, 62, 76, 95, 120]); zs = np.linspace(-130, 12, 36); uv = lambda G: np.stack([G[..., 0] * .16 + G[..., 1] * .05, G[..., 2] * .16 + G[..., 1] * .12], 2)
    G = np.array([[(x, f(x, z), z) for x in xs] for z in zs[::-1]]); M.grid(G, *K, lm=.2, uv=uv(G))
    cl = []
    for t in (0, .25, .55, .8, 1): cl.append([(x, -.4 * (t == 0) + f(x, 12) * t + (nz(x * 2, t * 9) * .35 if 0 < t < 1 else 0), 12 + (1 - t) * (.35 + max(0, x - 38) * .95) + (.3 * nz(x * 3, t * 20) if 0 < t < 1 and x > 30 else 0)) for x in xs])
    G = np.array(cl); M.grid(G, *K, lm=.35, uv=np.stack([G[..., 0] * .2, G[..., 1] * .2 + G[..., 2] * .1], 2)); [M.col(*b, 'concrete') for b in [(34.5, 0, -26.6, 11.8, 12, 10.6), (34.5, 0, 8.8, 11.8, 12, 7.1), (31.4, 0, -7.65, 5.6, 12, 13.9), (38.9, 0, -4.7, 2.8, 12, 19.8), (34.5, 0, -17.9, 11.8, 4.4, 6.0), (35.9, 0, -13.95, 2.6, 4.6, 1.75)]]   # 산 속을 채움
    zn = np.linspace(-31, -130, 14); G = np.array([[(28.4 - (1 - t) * (1.5 + min(20, (-31 - z) * .5)) + (.5 * nz(z, t * 9) if 0 < t < 1 else 0), f(28.4, z) * t - .4 * (t == 0), z) for z in zn] for t in (0, .3, .6, 1)]); M.grid(G[:, ::-1], *K, lm=.2, uv=np.stack([G[:, ::-1][..., 2] * .18, G[:, ::-1][..., 1] * .2], 2))
    for j, (x, y, w, h, z) in enumerate(((29.6, -.3, 3.0, 5.6, 12.1), (32.2, -.3, 3.2, 3.6, 12.4), (34.6, -.3, 2.6, 6.8, 12.2), (29.2, 4.6, 3.2, 5.4, 11.6), (31.8, 3., 3.6, 5.6, 11.7), (34.4, 5.8, 4., 6., 11.5), (28.9, 9.2, 2.8, 4., 10.6), (31.2, 8.2, 3.8, 5.6, 11.), (33.8, 10.8, 4.4, 5., 10.4), (37.4, 2, 4.4, 9, 12.2), (38.5, 10, 5, 7, 11.2))): M.rock(x, y, z, w, h, 2.6, 70 + j, 'rock', ['#55523f', '#4b4939', '#5d5847'][j % 3], n=10, m=6, col=False, lm=.4)
    M.col(32.6, 0, 12.6, 9, 9.5, 2.2, 'concrete')   # 바위 모서리
    for j in range(12): M.put(BU[j % 2], R.uniform(28.6, 38), R.uniform(4, 12), 12.4 + R.uniform(-.3, .5), j, R.uniform(.8, 1.4), dome=np.array([0, 0, 0]), sway=.2, lod=j % 2)
    for i in range(46): z = R.uniform(-75, 9); x = R.uniform(30.5, 58); pine(i, x, z, R.uniform(.55, 1.15), f(x, z) - .7, True)
    for i in range(16): z = R.uniform(-29, 11); x = R.uniform(29.2, 37); M.put(BU[i % 2], x, f(x, z) - .3, z, i, R.uniform(.9, 1.6), dome=np.array([0, 0, 0]), sway=.2, lod=i % 2)
    for i in range(9): z = R.uniform(-28, 9); x = R.uniform(30, 42); M.rock(x, f(x, z) - .8, z, R.uniform(2.5, 5), R.uniform(1.6, 3.4), R.uniform(2, 4), i + 60, *K, n=9, m=4, col=False, lod=0, lm=.2)
def lattice(x, z, H=30, b=2.3):
    """송전 철탑"""
    g = Geo(); t = lambda y: b * (1 - .78 * y / H); c = (.4, .41, .39); n = 9; Y = [H * (1 - (1 - i / n) ** 1.25) for i in range(n + 1)]; C = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for a, e in C: P.bar(g, 'steel', (a * t(0), 0, e * t(0)), (a * t(H), H, e * t(H)), .16, .16, c)
    for i in range(n):
        y0, y1 = Y[i], Y[i + 1]; k = (.42, .1, .08) if i % 2 == 0 else (.6, .6, .57)
        for j in range(4): (a, e), (q, w) = C[j], C[(j + 1) % 4]; P.bar(g, 'steel', (a * t(y0), y0, e * t(y0)), (q * t(y1), y1, w * t(y1)), .07, .07, k); P.bar(g, 'steel', (q * t(y0), y0, w * t(y0)), (a * t(y1), y1, e * t(y1)), .07, .07, k); P.bar(g, 'steel', (a * t(y1), y1, e * t(y1)), (q * t(y1), y1, w * t(y1)), .07, .07, k)
    for y, w in ((H * .72, 5), (H * .86, 4.2), (H, 3.4)): [P.bar(g, 'steel', (-w, y, s * .3), (w, y, s * .3), .1, .1, c) for s in (-1, 1)]; [P.bar(g, 'steel', (s * w, y, 0), (s * t(y), y - 1.3, 0), .06, .06, c) for s in (-1, 1)]
    M.put(g, x, 0, z, 0, lm=.25); [M.box(x + a * b, 0, z + e * b, .7, .5, .7, 'concrete', CON, lm=.4) for a, e in C]; [M.col(x + a * (b - .15), 0, z + e * (b - .15), .3, 4, .3) for a, e in C]
def yard():
    M.put(P.flatwagon(), -14.5, 0, 6, lm=.7); M.col(-14.5, .3, 6, 9, .95, 2.5, 'wood'); M.put(P.flatwagon(), 16, 0, 0, lm=.7); M.col(16, .3, 0, 9, .95, 2.5, 'wood')
    for x, z, yw, c, y in ((14.4, 0, 0, '#4b6258', 1.24), (-16, 17.3, .0, '#7d4a34', 0), (22.5, 9.5, pi / 2, '#3f566b', 0), (-8, -9.5, 0, '#8a7a3c', 0)): box20(x, y, z, yw, c)
    # 하역장: 바닥 1.05, 지붕, 경사로와 계단
    TIN = ('corrugated', '#77756a'); TN2 = ('corrugated', '#6d7a72'); M.box(10, 0, 28, 20, 1.05, 10, *C_, tops=('cracked', '#77736a'), lm=.9); [M.box(x, .0, 22.96, .3, 1.0, .14, 'metal', '#b08a2c', col=False, lm=.3) for x in np.arange(1, 20, 3) if abs(x - 4) > 1.2]
    M.stairs(4, 0, 23 - 6 * .28, '+z', 6, 2.0, 'concrete', CON, rise=.175, run=.28); M.ramp(-3, 0, 28, 6, 1.05, 3, '+x'); M.grid(np.array([[(-6, .0, 29.5), (0, 1.05, 29.5)], [(-6, .0, 26.5), (0, 1.05, 26.5)]]), 'cracked', '#77736a', lm=.9)
    for z, s in ((29.5, 1), (26.5, -1)): M.poly([(-6, 0, z), (0, 0, z), (0, 1.05, z)][::s], *C_, lm=.5)
    M.stairs(20 + 6 * .28, 0, 30, '-x', 6, 2.0, 'concrete', CON, rise=.175, run=.28)
    for x in (.4, 6.8, 13.2, 19.6):
        for z in (24, 32.6): M.box(x, 1.05, z, .26, 4.4, .26, 'rust_paint', '#5f6a63', lm=.4)
        g = Geo(); P.bar(g, 'steel', (x, 5.5, 23), (x, 6.5, 33), .12, .22, (.3, .32, .3)); P.bar(g, 'steel', (x, 4.9, 24), (x, 6.0, 30), .07, .07, (.3, .32, .3)); M.put(g, 0, 0, 0, lm=.3)
    for i in range(10):
        if i in (3, 6): continue
        xa = i * 2; c_ = ['#5d5b50', '#565a50', '#675a49'][i % 3]; A_ = lambda e: np.array([[(xa, 6.72 + e, 33.4), (xa + 2, 6.72 + e, 33.4)], [(xa, 5.65 + e, 22.6), (xa + 2, 5.65 + e, 22.6)]])
        M.grid(A_(.14), 'rust_paint', c_, lm=.5, double=True); M.grid(A_(0)[::-1], 'corrugated', '#6a685d', lm=.7, double=True)   # 두께 있는 지붕: 윗면·골판 밑면·테두리
        for z, y in ((33.4, 6.72), (22.6, 5.65)): M.quad((xa, y - .05, z), (2, 0, 0), (0, .2, 0), 'rust_paint', '#5f6a63', lm=.3, double=True)
        for e, on in ((xa, i in (0, 4, 7)), (xa + 2, i in (2, 5, 9))): on and M.quad((e, 5.63, 22.6), (0, 1.07, 10.8), (0, .18, 0), 'rust_paint', '#5f6a63', lm=.3, double=True)
    M.wall(20, 33, 0, 33, 1.05, 4.9, .12, *TIN, inner=TIN, holes=[(8.5, 3, 0, 2.7)], lm=.7); M.wall(13.2, 23.1, 13.2, 33, 1.05, 4.5, .1, *TN2, inner=TN2, holes=[(3.2, 2.6, 0, 2.7)], lm=.7); M.wall(20, 23.1, 13.2, 23.1, 1.05, 4.5, .1, *TN2, inner=TN2, holes=[(2, 2.6, 0, 2.7)], lm=.7); M.wall(20, 33, 20, 23.1, 1.05, 4.9, .1, *TN2, inner=TN2, holes=[(1.8, 2.4, 0, 2.5)], lm=.7)
    M.box(10, .0, 34.3, 3, 1.05, 2.6, 'concrete', CON, lm=.5); M.stairs(8.5 - 6 * .28, 0, 34.5, '+x', 6, 2.2, 'concrete', CON, rise=.175, run=.28)
    for x, z, t in ((2.6, 31.4, 0), (4.5, 31.2, .2), (17.8, 24.6, 1.5), (8, 24.6, .1)): M.prop('wooden_crate_02', x, 1.05, z, t, lm=24)
    for x, z in ((18.9, 31.4),): M.prop('steel_frame_shelves_03', x, 1.05, z, pi / 2, lm=30)
    M.prop('portable_generator', 15, 1.05, 32, .2, 1.5); M.prop('tool_cart', 17, 1.05, 31.9, 0); M.prop('hand_truck', 1, 1.05, 25, .6); [M.prop('old_tyre', x, y, z, t, col=False, lod=1, lm=14, pitch=pi / 2) for x, y, z, t in ((-3, .1, 20.5, 0), (-3.1, .29, 20.6, 1), (-2.3, .1, 20.2, 2))]
    for x, z in ((4, 28), (10, 28), (16.6, 28)): glamp(M, x, 5.4, z, 14)
    for x, z, yw in ((-6, 12, .1), (8, 14.5, -.2), (12.5, 18.5, 1.4), (-1, 17.6, .05), (20, 16.8, .5), (-11.5, 12.2, 1.5), (4.5, 10.1, .0), (-18, -4.5, 1.5), (9.5, -5.5, .2), (22, -7, 1.3)): jersey(M, x, 0, z, yw)
    for x, z in ((-20.5, 9.5), (24.6, 18), (-3, -5.4)):   # 콘크리트관 더미
        with M.at(x, 0, z, .15): [M.cyl(0, .32 + j * .54, -.95 + i * .64 + j * .32, .31, 4.2, 'concrete_stain', '#99948a', n=12, axis='x', col=False, lm=.5, capmat=('metal', '#151514')) for j in range(2) for i in range(4 - j)]
        M.colrot(x, 0, z, 4.2, 1.15, 2.5, .15)
    for x, z in ((-21, 20.5), (23.5, 21.5), (26.3, -10.5)): lamp_post(x, z)
    M.put(P.boxtruck((1.05, 1.05, 1), (.8, .9, .8)), 25, .02, 27.5, pi / 2 - .1, lm=.7); M.colrot(25, 0, 27.5, 6.6, 2.9, 2.3, pi / 2 - .1, 'metal'); M.put(P.car('pickup', (1, 1, 1), broken=.3, seed=4), -21, .03, 31, pi / 2 + .1, tint=(1.3, 1.25, 1.1), lm=.7); M.colrot(-21, 0, 31, 5.1, 1.75, 1.8, pi / 2 + .1, 'metal')
def clutter():
    def ties(x, z, yaw, rows=4):   # 침목 더미
        for j in range(rows):
            with M.at(x, j * .17, z, yaw): [M.box(*((0, 0, (i - 2.5) * .3) if j % 2 == 0 else ((i - 2.5) * .42, 0, 0)), *((2.5, .16, .25) if j % 2 == 0 else (.25, .16, 1.75)), 'wood', ['#4b3f31', '#574a39', '#3f362b'][(i + j) % 3], col=False, lm=.4) for i in range(6)]
        M.colrot(x, 0, z, 2.5, rows * .17, 1.8, yaw, 'wood')
    for x, z, y, n in ((-9, 2.9, .05, 4), (-5.2, 16.6, 1.5, 3), (10.5, 3, .0, 5), (21.5, 3.1, .1, 3), (-19, -8.6, .3, 4), (16, 20.6, .1, 4)): ties(x, z, y, n)
    def rails_(x, z, n):   # 쌓아 둔 레일
        for i in range(n): g = Geo(); g.prism('steel', [(-.07, 0), (.07, 0), (.012, .03), (.035, .17), (-.035, .17), (-.012, .03)], 'x', -3, 3, tint=(.3, .2, .14)); M.put(g, x, .1 * (i // 5), z + (i % 5) * .17, .02 * (i % 3), lm=.3)
        M.col(x, 0, z + .34, 6, .34, .95, 'metal')
    rails_(-13, 9.2, 10); rails_(18, 6.0 - 2.9, 8)
    def signal(x, z, yaw=0):   # 신호기
        M.cyl(x, 0, z, .07, 4.6, 'metal', '#70716a', n=8, lm=.3, col=False); M.box(x, 0, z, .5, .3, .5, 'concrete', CON, lm=.4); M.col(x, 0, z, .2, 4.6, .2)
        with M.at(x, 3.6, z, yaw):
            M.box(0, 0, .02, .36, 1.0, .16, 'metal', '#1d1f1e', col=False, lm=.3); [(M.cyl(0, .2 + i * .3, .1, .09, .05, 'gloss', c, axis='z', n=10, col=False, lm=.2), M.cyl(0, .2 + i * .3, .17, .11, .14, 'metal', '#1d1f1e', axis='z', n=10, cap='', col=False, lm=.1, lod=1)) for i, c in enumerate(('#8e211b', '#b0802a', '#2c6a4a'))]; M.box(0, -.9, .06, .3, .4, .03, 'metal', '#c9c4b2', col=False, lm=.3)
    signal(-17.2, 2.9, -pi / 2); signal(25.2, 3.0, pi / 2); signal(25.2, -2.4, pi / 2); signal(-21, -3, -pi / 2)
    def switch(x, z): M.box(x, 0, z, .9, .22, .35, 'metal', '#4b4f4a', lm=.3); M.pipe([(x, .2, z), (x + .25, .95, z)], .025, 'metal', '#b08a2c', n=6, lm=.1); M.cyl(x + .27, .95, z, .07, .05, 'metal', '#b08a2c', n=8, col=False, lm=.1)
    for x, z in ((-12, 1.9), (12, 8.0), (20, -2.0), (1, 4.4)): switch(x, z)
    # 전선주 줄과 늘어진 전선
    for zz, xs in ((-11.2, (-20, -4, 12, 26)), (20.8, (-12, 6.5, 26))):
        for i, x in enumerate(xs):
            M.cyl(x, 0, zz, .15, 9, 'concrete_stain', '#8d897e', n=10, r2=.1, lm=.4, col=False); M.col(x, 0, zz, .3, 6, .3); M.box(x, 8.2, zz, .1, .1, 1.9, 'metal', '#77786f', col=False, lm=.2); [M.cyl(x, 8.3, zz + q, .05, .16, 'gloss', '#9a9a90', n=6, col=False, lm=.1, lod=1) for q in (-.85, 0, .85)]
            if i: [M.wire((xs[i - 1], 8.45, zz + q), (x, 8.45, zz + q), .6, .012, k=8) for q in (-.85, 0, .85)]
    M.prop('power_box_01', -4.3, 1.2, -10.98, 0, lm=16, col=False); M.prop('utility_box_02', 24.9, 0, 6.6, -pi / 2, lm=24); M.prop('utility_box_01', -22.3, 0, 3.4, pi / 2, lm=24)
    for x, z in ((-11, 15.9), (7.5, 9.0), (19, 9.6), (22.8, 15), (-15, -6.4), (3.5, 19.9), (-23, 8)): M.prop('wooden_crate_02', x, 0, z, x, 1.1, lm=18)
    for x, z in ((-10.4, 16.5), (8.4, 9.3), (-14.2, -6.1)): M.prop('industrial_pastic_container', x, 0, z, z, 1.2, lm=14)
    # 자갈밭 가장자리: 콘크리트 턱과 풀
    for x0, z0, x1, z1 in ((-22.2, -12.8, -22.2, 15.2), (-22, 21.1, -7, 21.1)): M.box((x0 + x1) / 2, 0, (z0 + z1) / 2, abs(x1 - x0) + .2, .13, abs(z1 - z0) + .2, 'concrete_stain', CON, lm=.5)
    for i in range(34): x = R.uniform(-21, 27); z = R.choice([1.9, -1.9, 4.2, 7.9, 10.6, 15.8, 20.4, -8, -11.5]) + R.normal(0, .35); M.mound(x, z, R.uniform(.5, 1.6), R.uniform(.25, .8), R.uniform(.03, .08), ['moss', 'dirt', 'ballast'][i % 3], ['#585c33', '#5d5342', '#7d776a'][i % 3], .02, seed=i + 200, n=9, m=2, lod=i % 2)
    near = lambda x, z: min(abs(z - q) for q in (1.9, -1.9, 4.2, 7.9, 10.6, 15.8, 20.6, -9, -11.5)) < .55 or x < -20 or x > 25.5
    M.scatter(GR + GS * 2 + [P.clump(7, .7, .42, 2, 5)] * 3, 330, (-21.8, -12.6, 27, 20.9), .02, size=(.5, 1.), pred=near, lods=(.3, .35, .35)); M.scatter(IR + UM, 90, (-21.8, 15.8, 27, 21), .02, size=(.55, .9), pred=lambda x, z: math.sin(x * .7) > .1, lods=(.34, .33, .33)); M.scatter(IR, 60, (-25, -12, -20.5, 20), .02, size=(.6, .9), pred=lambda x, z: x * x > 0 and M.free(x, z, 0, .4) and (x > -22 or abs(z - 3) > 13))
def box20(x, y, z, yaw, c):
    w, h, d = 6.06, 2.59, 2.44
    with M.at(x, y, z, yaw):
        M.box(0, 0, 0, w - .1, h - .06, d - .1, 'corrugated', c, lm=.8, col=False, tops=('rust_paint', c)); [M.box(s * (w / 2 - .08), 0, e * (d / 2 - .08), .16, h, .16, 'rust_paint', c, col=False, lm=.3) for s in (-1, 1) for e in (-1, 1)]; [M.box(0, q, e * (d / 2 - .05), w, .14, .1, 'rust_paint', c, col=False, lm=.3) for q in (0, h - .14) for e in (-1, 1)]; [M.cyl(w / 2 + .03, .15, e, .025, h - .3, 'metal', '#9a988c', n=6, col=False, lm=.1, lod=1) for e in (-.75, -.25, .25, .75)]
    M.colrot(x, y, z, w, h, d, yaw, 'metal')
def lamp_post(x, z):
    M.cyl(x, 0, z, .11, 7.5, 'metal', '#77786f', n=8, r2=.07, lm=.3, col=False); M.pipe([(x, 7.4, z), (x, 7.7, z - .6), (x, 7.7, z - 1.4)], .045, 'metal', '#77786f', n=5, lm=.1); M.box(x, 7.62, z - 1.5, .26, .1, .6, 'metal', '#8d8d84', col=False, lm=.2); M.col(x, 0, z, .24, 5, .24)
_fence = fence
def fence(*a, **k): _fence(M, *a, **k)
def border():
    meshimg(M); fence(-39.2, -30.5, 28, -30.5); fence(-39.2, 39.2, 39.2, 39.2); fence(39.2, 39.2, 39.2, 11.9); fence(-39.2, 17.3, -39.2, 39.2); fence(-39.2, -30.5, -39.2, -11.3); seal(M, -39.25, -30.55, 39.25, 39.25)
    # 고가 서쪽 끝: 차막이와 철망(보이지 않는 벽만 있으면 길이 이어진 줄 앎)
    fence(-39.1, VZ0 + .3, -39.1, VZ1 - .3, 2.4, D); x = -38.75
    for z in (-19.92, -18.48): M.box(x, D, z, .22, 1.25, .22, 'rust', '#5a4034', lm=.4); M.pipe([(x + .1, D + 1.1, z), (x + .28, D + .1, z)], .05, 'rust', '#5a4034', n=5, lm=.2)
    M.box(x + .05, D + .85, -19.2, .2, .36, 2.5, 'rust_paint', '#a8382c', lm=.6); [M.box(x + .16, D + .88, -20.15 + q * .633, .02, .3, .3, 'rust_paint', '#d9d3c4', col=False, lm=.3) for q in range(4)]; M.box(x, D + .1, -15.7, .5, .95, 1.9, 'concrete', CON, lm=.6)
    for i in range(11): x = -37 + i * 7.2 + R.uniform(-1, 1); M.rock(x, 0, 41.5 + R.uniform(-.5, 1.5), R.uniform(3, 5), R.uniform(1.4, 3.2), R.uniform(2, 4), i + 20, 'rock', '#77735f', n=10, m=4, col=False, lod=i % 2)
    for i, (x, z, w, h) in enumerate(((-7, 28.6, 2.6, 1.3), (-28, 26.5, 2.6, 1.3), (31, 18, 3.4, 2.1), (-33, -25.5, 3, 1.6), (4, -26.5, 2.6, 1.4), (33.5, 33, 3, 1.8), (-7.5, 36.5, 2.4, 1.2), (18, -27, 3.4, 1.9))): M.rock(x, 0, z, w, h, w * .8, i, 'rock', '#77735f')
def far():
    rng = np.random.default_rng(4); ph = rng.uniform(0, 6, 9); A = np.linspace(0, 2 * pi, 73)
    for k, (r0, H, col) in enumerate(((135, 44, '#454b35'), (225, 105, '#565a4d'), (360, 200, '#7d817c'))):   # 겹겹의 산맥(북쪽이 높음)
        N = 96; A = np.linspace(0, 2 * pi, N + 1); rg = lambda a: 1 - abs(2 * ((a * 1.0) % 1) - 1)
        rid = [(.42 + .34 * rg(a / 2 / pi * 7 + ph[k]) + .2 * rg(a / 2 / pi * 17 + ph[k + 3]) + .12 * rg(a / 2 / pi * 37 + ph[k + 5])) * H * (.62 + .48 * max(0, -math.sin(a + .15))) for a in A]; G = []; J = rng.normal(0, 1, (7, N + 1)); J[:, -1] = J[:, 0]; rid[-1] = rid[0]; dp = r0 * .42
        for i, s_ in enumerate((0, .2, .42, .62, .8, .93, 1.)): G.append([(math.cos(a) * (r0 + dp * s_ ** 1.25 + J[i, j] * dp * .06 * (0 < i)), -8 + (rid[j] + 8) * s_ + J[i, (j * 3) % N if j < N else 0] * H * .03 * (0 < i < 6), math.sin(a) * (r0 + dp * s_ ** 1.25 + J[i, j] * dp * .06 * (0 < i))) for j, a in enumerate(A)])
        G = np.array(G); uv = np.stack([np.repeat(np.linspace(0, [1.6, 2.2, 2.6][k], 7)[:, None], N + 1, 1), np.repeat(np.linspace(0, [15, 15, 14][k], N + 1)[None], 7, 0)], 2); M.grid(G, 'leafy' if k == 0 else 'rock', col, lm=.03, uv=uv)
    M.grid(np.array([[(x, -.6 - 5 * min(1, math.hypot(x, z) / 200), z) for x in np.linspace(-240, 240, 9)] for z in np.linspace(240, -240, 9)]), 'leafy', '#5d5f3b', lm=.02)
    for x, z, h, t in ((-120, -150, 62, .4), (-75, -185, 62, 1.3), (-165, -95, 58, 2.2), (-25, -205, 60, .9), (-190, -30, 55, .1)):
        w_ = (.72, .73, .72); g = Geo(); g.cyl('steel', (0, 0, 0), (0, h, 0), 1.9, 1.1, 10, tint=w_); g.cyl('steel', (0, h, 2.6), (0, h, -2), 1.3, 1.2, 8, tint=w_)
        for k in range(3): a = t + k * 2 * pi / 3; u = np.array([math.sin(a), math.cos(a), 0]); v = np.array([u[1], -u[0], 0]); c = np.array([0, h, 2.8]); bl = [c - v * 1.1, c + v * 1.1, c + u * 9 + v * 1.9, c + u * 29 + v * .25, c + u * 29 - v * .25, c + u * 9 - v * .9]; g.face('steel', bl, tint=w_); g.face('steel', bl[::-1], tint=w_)
        M.put(g, x, 4, z, math.atan2(-x, -z), lm=.03)
    for i in range(64):
        a = R.uniform(0, 2 * pi); d = R.uniform(50, 105); x, z = math.cos(a) * d, math.sin(a) * d
        if x > 27 and z < 30 or abs(z + 18) < 8: continue
        pine(i, x, z, R.uniform(.8, 1.35), -1.5 if d > 70 else -.4, True)
    M.box(-95, D - 1.4, -18, 110, 1.4, 8, *C_, col=False, lm=.06); [M.box(x, -5, -18, 2, 9, 6, *C_, col=False, lm=.05) for x in range(-136, -42, 16)]
def green():
    ok = lambda x, z: z > 20 or z < -12.5 or x < -23; out = lambda x, z: not (-7 < x < 23 and 21 < z < 36) and not (-23 < x < -17 and z > 15)
    for i, (x, z, s) in enumerate(((-13.5, 22.5, 1.), (-30, 32, .95), (-5, 31, .9), (31, 24, 1.05), (-34.5, 21.5, .9), (34, 29, .85), (-27, 36.5, 1.0), (-15, 37, .85), (27, 36.5, .9), (-26, -26.5, 1.), (-10, -27.5, .9), (11, -27, 1.05), (24, -26, .9))): pine(i, x, z, s)
    M.scatter(IR, 520, (-38.5, 20, 38.5, 38.8), .0, size=(.65, 1.05), pred=lambda x, z: out(x, z) and math.sin(x * .33) + math.sin(z * .5 + x * .2) > -.1, lods=(.34, .33, .33)); M.scatter(UM, 150, (-38, 20, 38, 38.5), .0, pred=lambda x, z: out(x, z) and math.sin(x * .33 + 2) > .1, lods=(.34, .33, .33)); M.scatter(GR * 2 + GS, 420, (-38.5, -30, 38.5, 38.8), .0, pred=lambda x, z: ok(x, z) and out(x, z) and not (x > 27.5 and z < 12.5) and not (x < -25 and -12 < z < 17.5), lods=(.3, .35, .35)); M.scatter(GS, 110, (-21, -11, 27, 20), .02, size=(.45, .8), lods=(.25, .35, .4))
    for i, (x, z) in enumerate(((-37, 24), (-24.5, 21.5), (-9, 24.5), (36.5, 20), (29, 31), (-37.5, 35), (36.5, 37), (-36, -28), (-18, -28.5), (0, -29), (26, -29), (-25, 17.2), (1, 37.5), (17.5, 37.5))): M.put(BU[i % 2], x, 0, z, x, 1.2, dome=np.array([0, 0, 0]), sway=.3, lod=i % 2)
    M.ivy(27.98, -31, 27.98, -23, 2, 12.2, 10, hang=.9); M.ivy(27.98, 6.5, 27.98, 12, 2, 12.2, 9, hang=.9); M.ivy(27.98, -13.5, 27.98, -1.5, 6, 12.2, 12, hang=1)
def grimes():
    wallgrime(M)
    for z, s in ((VZ1, 1), (VZ0, -1)): w = (-40, z, 28, z) if s > 0 else (28, z, -40, z); dirtywall(M, *w, D - .5, D + .9, 22, kinds=('streak',), off=.02, base=False)
    for y0, y1, z0, z1 in ((0, 5, 5.7, 11.8), (5, 12, 5.7, 11.8), (5, 12, -14, 5), (0, 5, -14, -1.2), (0, 5, -30.8, -22.2)): dirtywall(M, 28, z0, 28, z1, y0, y1, int((z1 - z0) / 2) + 1, kinds=('streak', 'mossy'), off=.01, base=y0 == 0)
    for x in np.arange(-36, 28, 12): dirtywall(M, x + .75, -15.2, x + .75, -20.8, 0, 2.5, 2, kinds=('streak', 'mossy'), off=.01, lod=1)
    dirtywall(M, 0, 23, 20, 23, 0, 1.05, 5, kinds=('streak',), off=.01)
def parts():
    with M.part('cart'):   # 미는 수레
        M.box(1.5, .5, 0, 3.0, .12, 1.7, 'rust_paint', '#9a7a2c', col=False); M.box(1.5, .62, 0, 2.5, .8, 1.35, 'plywood', '#8a7a58', col=False); [M.cyl(x, .32, z, .24, .1, 'metal', '#3a3a38', axis='z', n=14, col=False) for x in (.5, 2.5) for z in (-.75, .75)]; M.box(1.5, .3, 0, 2.6, .2, 1.2, 'metal', '#3c3f3c', col=False)
    with M.part('shut'): M.box(0, 0, 0, 2.56, 2.7, .05, 'shutter', '#7d8580', col=False); M.box(0, 0, 0, 2.56, .1, .09, 'metal', '#55564f', col=False)
    with M.part('sdoor'): M.box(1.3, 0, 0, 2.6, 2.7, .06, 'corrugated', '#7f8a80', col=False); [M.box(1.3, h, .04, 2.6, .1, .03, 'rust_paint', '#5f6a63', col=False) for h in (.1, 1.3, 2.5)]
    smallparts(M, '#8a5a34', '#9a2f26')
def play():
    for x, z, y in ((-10, 14.5, 0), (0, 20.5, 0), (18, 13.5, 0), (-28, 3, .04), (-28.5, 9.5, D), (-37, -16, D + .1), (22, -15.6, D + .1), (-26, 30, 0), (3, 28.5, 1.05), (32, 2.5, 0), (-16, -25.5, 0), (-14, -2.8, 0), (29, 26, 0), (17, 37, 0)): M.spawn(x, z, y)
    for x, z, y in ((36.3, 3, 0), (34, -17, D), (-38, -15.6, D + .1), (-37.5, -25, 0), (22, -29, 0), (-36, 27, 0), (36, 36, 0), (36.5, 15, 0), (-35, 14, .04), (-31, -3, D), (16.5, 28.5, 1.05), (-3, 37.5, 0), (25, -9, 0), (-20, 37.5, 0), (0, -29.5, 0), (-22, -11.5, 0)): M.mspawn(x, z, y)
    for x, z, y in ((-34, -7, .04), (-33, 13.3, D), (-2.5, -15.6, D + .1), (26, -16, D + .1), (35.5, 3.5, 0), (17, 29.5, 1.05), (1.4, 32, 1.05), (-30, 34, 0), (33, 20.5, 0), (8, -24.5, 0), (-30, -24, 0), (0, 15.5, 0), (-19, 2.6, 0)): M.pick(x, z, y)
    M.zone(2, 13, 6); M.boss(4, 0, 15.5); M.station('supply', -35.6, .04, -7.3, .3); M.station('supply', 11.2, 1.05, 32.3, pi); M.station('supply', 36.2, 0, 4.5, pi); M.station('shower', -24.6, 0, 19, pi / 2); M.use('power', 15, 1.05, 31, '발전기 켜기', show=['glow'])
    M.J['objs'] = dict(gens=[[-35, D, -4, 0], [30.5, D, -16.6, 0], [6.5, 1.05, 31.6, 0]], route=[[29, 0, 33], [14, 0, 19.5], [-10, 0, 14], [-27, .04, 3], [-31.7, D, -11], [-31, D + .1, -15.6], [24, D + .1, -15.6]], reach=[26, D + .1, -15.6], boss=[4, 0, 15.5])
    for x, y, z in ((-3.5, .03, 9.4), (-4.2, .03, 9.2), (13, .03, 10.4), (24, .03, 15), (-19, .03, 13.6), (9, 1.05, 31.8), (5.2, 0, -12.4), (30, 0, 4.3), (20.5, D + .1, -14.9), (-15, D + .1, -14.9)): brk(M, 'barrel', x, y, z)
    for x, y, z in ((18.8, 1.05, 26.0), (18.5, 1.05, 26.3), (-22.6, 0, -6), (33.5, 0, 4.6)): brk(M, 'gas', x, y, z)
    for x, y, z, t in ((11.6, 1.05, 24.5, 0), (11.6, 1.67, 24.5, .1), (10.6, 1.05, 24.4, .2), (-14, 1.24, 6.3, .1), (-12.9, 1.24, 5.8, .4), (20, 1.24, -.4, .2), (-26.5, .04, 11, .3)): brk(M, 'crate', x, y, z, t)
    M.door('cart', -6.5, 0, 3, 0, w=3.0, h=1.42, t=1.7, kind='slide', name='짐수레'); M.door('sdoor', 13.2, 1.05, 28.9, pi / 2, w=2.6, h=2.7, t=.1, kind='slide', open=1, name='미닫이문'); M.door('shut', 16.7, 1.05, 23.1, 0, w=2.6, h=2.7, t=.1, kind='shutter', open=0, name='셔터')
    for n, x, y, z, v in (('wind_gap', 28, 8, -18, 18), ('flag', -25, 8, 3, 16), ('creak', 5, 7, -19, 18), ('metal_far', -60, 6, -40, 60), ('train_far', 60, 6, -18, 70), ('bird', -20, 9, 32, 26), ('insects', 0, .6, 36, 18), ('crow', 30, 14, -20, 30), ('drip', 35, 2, 0, 9)): M.amb(n, x, y, z, v)
LIGHT = dict(sun=[-.42, .62, .55], sunCol='#fff1d8', sunI=2., skyI=1.1, fog=['#b4c2cc', .0021, 60], haze=.18, exp=1.0, wet=.08, rain=0, cap=[2, 2.2, 13])
def make_all(): M.image('stain', blotch(256, 256, (30, 27, 22), 3, a=150)); M.image('leaves', leaves_img(384)); ground(); viaduct(); station(); tunnel(); lattice(-24.6, 26); yard(); clutter(); border(); far(); parts(); play(); green(); grimes(); glow(M)
V_ = dict(top=((0, 66, 46), 0, -56, 75), ref=((-12, 1.6, 33), 0, 6), arena=((20, 1.65, 19), 60, 0), arena2=((-18, 1.65, 12), 265, 3), deck=((-28, D + 1.75, -15.6), 270, 0), stn=((-14, 1.65, 16), 60, 6), stn1=((-36, 1.69, 14), 320, 0), stn2=((-36, D + 1.65, 12), 320, 0), tun=((31, 1.65, 4), 240, 8), tun2=((31, D + 1.65, -16), 250, 0), shed=((-4, 1.65, 21), 220, 2), under=((-30, 1.65, -24), 250, 4))
if __name__ == '__main__': run(M, make_all, V_, LIGHT, 'kloofendal_48d_partly_cloudy_puresky', dict(probes=(2., (.9, 3.0, 6.0, 8.1)), sun=2., soft=2, range=3), 3.4)
