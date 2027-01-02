# ward: 버려진 연구 병동. python ward.py [see 이름들 | build]
import sys, math, numpy as np
from kitc import *
import kitc as K
S = 36; F = 3.6; H = 3.3; pi = math.pi; hx = P.hx
M = CMap('ward', S=S, density=11, seed=11); M.need('gloss', 'bark', 'moss', 'plaster_ruin', 'wall_wet', 'leafy', 'lino', 'cracked', 'carpaint', 'crackle', 'rock'); R = M.R
M.alias = dict(plywood='wood', laminate='wood', granite='concrete', paver='concrete_stain', shutter='corrugated')
UP = ('plaster_peel', '#b0ab99'); LO = ('plaster_peel', '#6d8478'); OUT = '#7f796b'; W3 = -34, -28, 34, 28
IN = ('plaster_peel', '#a5a190')
# ---------- 문·기구 본 ----------
def parts():
    with M.part('dr'):   # 병실 문
        M.box(.5, .01, 0, .97, 2.07, .045, 'metal', '#7f8d80', col=False); [M.quad((.56, 1.2, s * .025) if s > 0 else (.8, 1.2, s * .025), (s * .24, 0, 0), (0, .6, 0), 'gloss', '#39413f') for s in (-1, 1)]; [M.box(.5, .03, s * .024, .86, .25, .006, 'metal', '#8f8f85', col=False) for s in (-1, 1)]; M.cyl(.89, 1.0, 0, .018, .16, 'metal', '#a5a299', axis='z', col=False)
    with M.part('dw'): M.box(.75, .01, 0, 1.48, 2.3, .05, 'metal', '#5e6f6a', col=False); [M.quad((.3, 1.1, s * .028) if s > 0 else (1.2, 1.1, s * .028), (s * .9, 0, 0), (0, .9, 0), 'gloss', '#39413f') for s in (-1, 1)]; [M.box(1.2, .95, s * .05, .05, .4, .05, 'metal', '#b3b0a4', col=False) for s in (-1, 1)]
    with M.part('shut'): M.box(0, 0, 0, 2.56, 2.7, .05, 'shutter', '#7d8580', col=False); M.box(0, 0, 0, 2.56, .1, .09, 'metal', '#55564f', col=False)
    with M.part('pane'): M.quad((-.95, 0, 0), (1.9, 0, 0), (0, 1.5, 0), 'glass', '#9fb5ae', double=True)
    smallparts(M, '#5f8a72', '#a8862a')
    with M.at(-5.4, .02, -26.6):   # 발전기
        M.box(0, .1, 0, 1.9, 1.15, .85, 'rust_paint', '#8c7a3c', col=False); M.box(0, 0, 0, 2.0, .1, .95, 'metal', '#3a3b39', col=False); [M.box(-.55 + i * .16, .3, .43, .1, .7, .01, 'metal', '#2a2b2a', col=False) for i in range(5)]; M.box(.6, .55, .44, .5, .5, .03, 'metal', '#3e4441', col=False); M.cyl(.45, 1.25, -.2, .06, .5, 'rust', '#553a2b', col=False, n=8); M.box(.6, .8, .46, .12, .07, .02, 'emit', '#7dff9a', col=False); M.col(0, 0, 0, 2, 1.25, .95, 'metal')
def door(x, z, y, yaw, open=0, w=1.0): M.door('dw' if w > 1 else 'dr', x, y, z, yaw, w=w, h=2.1 if w <= 1 else 2.33, name='문', open=open)

# ---------- 병동 한 채 (s=-1 서쪽, 1 동쪽) ----------
ROOM_O = [-28, -20, -12.5, -5, 2.5, 10, 20, 28]; ROOM_I = [-28, -18, -8, 0, 9, 18, 28]
def wing(s):
    X = lambda x: s * x; rect = lambda a, b, c, d: (min(s * a, s * b), c, max(s * a, s * b), d)
    for f, y in ((0, 0), (1, F)):
        h = H if f else H
        # 복도 벽
        do = [math.floor((a + b) / 2 + (.9 if i % 2 else -.9)) + 28 for i, (a, b) in enumerate(zip(ROOM_O, ROOM_O[1:]))]; hs = [(q, 1.0, 0, 2.1) for q in do]; hs[6] = (do[6] - .05, 1.5, 0, 2.33); pw(M, X(23.2), -28, X(23.2), 28, y, h, hs)
        di = [math.floor((a + b) / 2) + 28 for a, b in zip(ROOM_I, ROOM_I[1:])]; hi = [(q, 1.0, 0, 2.1) for q in di]; hi[1] = (di[1] - 1.2, 3.3, 0, 2.6); hi[3] = (di[3] - .25, 1.5, 0, 2.33); hi[5] = (di[5] - 1.2, 3.3, 0, 2.6); pw(M, X(20.6), -28, X(20.6), 28, y, h, hi)
        for z in ROOM_O[1:-1]: pw(M, X(34), z, X(23.2), z, y, h)
        for i, z in enumerate(ROOM_I[1:-1]): pw(M, X(20.6), z, X(10), z, y, h, [(2.6, 1.0, 0, 2.1)] if i in (1, 2) and not (s > 0 and f == 0) else [(2, 2.4, 0, 2.5)] if i == 2 else ())
        for i, q in enumerate(do):
            if i == 6: continue
            z = -28 + q; (i + f) % 3 == 0 and door(X(23.2), z, y, -pi / 2, open=int((i + f) % 2))
            if (i + f) % 3 == 1:   # 열린 채 굳은 문
                with M.at(X(23.2) + s * .1, y, z, 0 if s > 0 else pi): M.box(.5, .01, -.04 * s, .97, 2.07, .045, 'metal', '#7f8d80', col=False, lm=.6); M.col(.5, 0, -.04 * s, .97, 2.07, .06, 'metal')
        # 바깥벽
        brickwall(M, *((-34, -28, -34, 28) if s < 0 else (34, 28, 34, -28)), y, F, t=.3, mat='facade_tile', color=OUT, inner=IN, sp=3.1, ww=1.5, wh=1.6, sill=.95, broken=.45, panes=(2, 2), skipw=(3, 9) if f else (1, 4, 8, 12))
        for z, e in ((-28, -1), (28, 1)): x0, x1 = sorted((X(34), X(10))); brickwall(M, *((x1, z, x0, z) if e < 0 else (x0, z, x1, z)), y, F, t=.3, mat='facade_tile', color=OUT, inner=IN, sp=3.4, ww=1.5, wh=1.6, sill=.95, broken=.45, panes=(2, 2), skipw=(2,))
        # 안마당 쪽 벽 (z -8..18) 과 중앙홀·남쪽 쪽 벽
        dz = [(z + 8, w, 0, hh) for z, w, hh in (((4.5 - .75), 1.5, 2.33),)] if f == 0 else []; x0z = (10, 18, 10, -8) if s < 0 else (-10, -8, -10, 18)
        q = (-10, -8, -10, 18) if s > 0 else (10, 18, 10, -8); q = (10, -8, 10, 18) if s > 0 else (-10, 18, -10, -8); L = 26; ds = [(a if s > 0 else L - a - w, w, b, c) for a, w, b, c in dz]; brickwall(M, *q, y, F, t=.3, mat='facade_tile', color=OUT, inner=IN, doors=ds, sp=3.1, ww=1.7, wh=1.7, sill=.85, broken=.55, panes=(2, 2), skipw=(2,) if f else ())
        pw(M, X(10), -28, X(10), -8, y, F, [(12.6, 2.6, 0, 2.6)], t=.3); pw(M, X(10), 18, X(10), 28, y, F, [(3.6, 2.6, 0, 2.6)], t=.3)
    ho = [rect(32.6, 26.6, 25.7, 27.7)]; drop = [rect(12.6, 17.4, 11.5, 15.4)] if s > 0 else [rect(27.6, 31.5, -10.5, -7.5)]   # 구멍 가장자리는 1m 칸 금에서 .4 넘게: 감염체가 턱에 걸치지 않고 떨어짐
    M.quad((min(X(34), X(10)), .02, 28), (24, 0, 0), (0, 0, -56), 'lino', '#736f62', lm=1.1)
    slab(M, F, rect(34, 10, -28, 28), ho + drop); slab(M, 2 * F, rect(34, 10, -28, 28), [rect(23.4, 20.6, -3.5, 1.4), rect(15.4, 11.5, 1.6, 6.4)] + ([rect(30.4, 25.5, -4.4, 1.4)] if s > 0 else [rect(31.4, 26.6, 11.5, 16.4)]), top=('roof', '#55524b'))
    # 계단실
    zc = 26.7; d = '-x' if s > 0 else '+x'; M.stairs(X(32.6), 0, zc, d, 21, 1.8, 'concrete_stain', '#8c887c', rise=F / 21, run=6 / 21, rail=(1,) if s < 0 else (-1,), nose=('metal', '#8a7440')); M.rail([(X(32.6), F, 25.65), (X(26.7), F, 25.65)], color='#4e5552', mid=3, r=.018); M.rail([(X(32.65), F, 25.65), (X(32.65), F, 27.7)], color='#4e5552', mid=3, r=.018)
    for c in drop:   # 무너진 바닥: 처진 철근·잔해 더미
        cx, cz = (c[0] + c[2]) / 2, (c[1] + c[3]) / 2; M.rubble(cx, cz, 1.9, 26, M.moundy(cx, cz, 2.1, 1.9, .3, .02), .55, big=.9); M.col(cx, 0, cz, 1.8, .4, 1.8); M.mound(cx, cz, 2.1, 1.9, .3, 'plaster_ruin', '#857d6f', .02)
        for i in range(12): a = R.uniform(0, 6.28); p = np.array([cx + math.cos(a) * (c[2] - c[0]) / 2, F - .15, cz + math.sin(a) * (c[3] - c[1]) / 2]); M.pipe([p, p + (-math.cos(a) * .4, -.05, -math.sin(a) * .4), p + (-math.cos(a) * .6, -R.uniform(.2, .6), -math.sin(a) * .6)], .01, 'rust', '#5a3626', n=4, lm=.1, lod=1)
    # 방 꾸미기
    for f, y in ((0, .02), (1, F)):
        for i, (a, b) in enumerate(zip(ROOM_O, ROOM_O[1:])):
            if i == 6: continue
            (iso if s > 0 and f == 1 and i in (3, 4) else store if (i + f) % 4 == 3 else ward_room)(s, 23.3, 33.8, a + .1, b - .1, y, i)
        for i, (a, b) in enumerate(zip(ROOM_I, ROOM_I[1:])):
            if i in (1, 5): wait(s, a, b, y); continue
            if s > 0 and f == 0 and i in (2, 3): continue
            (office if i in (0, 3) else ward_in)(s, 10.2, 20.5, a + .1, b - .1, y, i)
        for z in np.arange(-25, 27, 5.2): hang = R.random() < .22; tube_light(M, X(21.9), y + H - .0, z, pi / 2, hang, 8 if (s, f, round(z)) in ((-1, 0, -20), (1, 1, 11), (1, 0, 22), (-1, 1, 6)) else 0, gen=not hang)
        for z in np.arange(-26, 26, 6): M.pipe([(X(21.2), y + H - .16, z), (X(21.2), y + H - .16, z + 6)], .05, 'rust_paint', '#7c7566', n=6, lm=.3, lod=0 if z < 9 else 1)
        for i, z in enumerate((-19, -12.8, 2.5, 10)):   # 복도에 버려진 병상·자루·종이. 가운데 길(x 21~22)은 비움
            if (i + f + (s > 0)) % 2: bed(M, X(22.66), y, z, pi / 2, lod=0)
            else: prop('trashbag', X(22.8), y, z, i, col=False, lm=12); prop('trashbag', X(22.7), y, z + .6, i + 2, col=False, lm=12)
        for z in (-22, -7, 4, 13, 22): M.decal('papers', X(21.8), y + .008, z + R.uniform(-1, 1), 2.2, 2.2, lod=0); M.decal('leaves', X(22), y + .006, z + 2, 2.4, 3, lod=1)
        for z in (-20, 0, 18): M.lamp(X(21.9), y + H - .05, z, 1.6, 9, 1.6, '#c3cdd2', mesh=False)
        for z in (-22, -4, 14): M.lamp(X(28.5), y + H - .05, z, 5, 5, 3., '#c3cdd2', mesh=False); M.lamp(X(15.3), y + H - .05, z, 5, 5, 3., '#c3cdd2', mesh=False)
        for i in range(9): z = R.uniform(-26, 25); M.decal('dirt', X(21.9), y + .005, z, 2.4, R.uniform(2, 5), lod=i % 2)
        for i in range(26): z = R.uniform(-27, 27); M.rubble(X(R.uniform(20.9, 22.9)), z, .5, 2, y, .03, 'concrete', big=.2, lod=1)
def prop(n, x, y, z, yaw=0, **k):
    if abs(y - F) < .1 and (-32 < x < -27.5 and -11 < z < -7 or 26 < abs(x) < 33 and z > 25.2): return   # 바닥이 무너진 구멍·계단 구멍 위에는 놓지 않음
    M.prop(n, x, y, z, yaw, **k)
def ward_room(s, x0, x1, z0, z1, y, i):
    X = lambda x: s * x; n = 3
    for j in range(n):
        x = x1 - 1.3 - j * 3.3; side = z0 + 1.15 if (i + j) % 2 else z1 - 1.15; t = R.normal(0, .12)
        if x < x0 + 1.9: continue
        if R.random() < .8: bed(M, X(x), y, side, (pi / 2 if side < (z0 + z1) / 2 else -pi / 2) + t)
        if R.random() < .6: curtain(M, X(x - 1.45), y, side, pi / 2, color=['#6f8579', '#8a8268', '#70797d'][i % 3])
        M.box(X(x + 1.0), y, side + (-.8 if side < (z0 + z1) / 2 else .8), .42, .7, .4, 'metal', '#8e9084', lm=.4)
        if j == 1: iv(X(x + .85), y, side)
    tube_light(M, X((x0 + x1) / 2), y + H, (z0 + z1) / 2, 0, R.random() < .3)
    if i % 2: prop('wheelchair_01', X(x0 + 1.9), y, (z0 + z1) / 2, R.uniform(0, 6), col=[(0, 0, 0, .6, .5, .7)])
    M.decal('dirt', X((x0 + x1) / 2), y + .005, (z0 + z1) / 2, 6, 4, lod=0); M.decal('stain', X(x1 - .02), y + 1.9, (z0 + z1) / 2 + 1, 3, 2.4, -s * pi / 2, 'z', lod=1)
    for k in range(4): M.rubble(X(R.uniform(x0 + .5, x1 - .5)), R.uniform(z0 + .5, z1 - .5), .6, 3, y, .03, big=.25, lod=1)
def iv(x, y, z): M.cyl(x, y, z, .012, 1.8, 'metal', '#a8a79a', n=5, col=False, lm=.2); M.cyl(x, y, z, .24, .05, 'metal', '#70716a', r2=.05, n=6, col=False, lm=.2); M.box(x, y + 1.78, z, .3, .015, .015, 'metal', '#a8a79a', col=False, lm=.1, lod=1); M.box(x + .12, y + 1.45, z, .11, .28, .03, 'gloss', '#a9aa92', col=False, lm=.2, lod=1)
def ward_in(s, x0, x1, z0, z1, y, i): ward_room(s, x0, x1, z0, z1, y, i + 1)
def cabinet(x, y, z, yaw, c='#8b9086', w=.9, h=1.85):
    with M.at(x, y, z, yaw): M.box(0, 0, 0, w, h, .42, 'rust_paint', c, col=False, lm=.5); [M.quad((q * w / 4 - w / 4 + .03, h * .5, .215), (w / 2 - .06, 0, 0), (0, h * .44, 0), 'gloss', '#3c4542', lm=.3) for q in (-1, 1)]; M.quad((-w / 2 + .03, .06, .215), (w - .06, 0, 0), (0, h * .4, 0), 'metal', '#777d74', lm=.3); M.col(0, 0, 0, w, h, .42, 'metal')
_cab = K._as_inst(lambda M, x, y, z, yaw=0, *a, **k: _cab0(x, y, z, yaw, *a, **k)); _cab0 = cabinet
def cabinet(*a, **k): return _cab(M, *a, **k)
def office(s, x0, x1, z0, z1, y, i):
    X = lambda x: s * x; zc = (z0 + z1) / 2
    for x, z, t in ((x0 + 2.2, zc + 1.4, .1), (x0 + 6, zc - 1.8, 1.5)): prop('metal_office_desk', X(x), y, z, t); prop('classic_laptop', X(x), y + .76, z, t + 2.8, col=False, lod=1, lm=12); prop('metal_stool_01', X(x) + .3, y, z + .95, t, col=False, lod=1, lm=16)
    for j in range(4): cabinet(X(x0 + 2 + j * 1.0), y, z0 + .3, 0, ['#8b9086', '#7c8288', '#8d8670'][j % 3])
    cabinet(X(x1 - .4), y, z1 - 1, -pi / 2 * s, '#7c8288'); tube_light(M, X((x0 + x1) / 2), y + H, zc, 0, True); M.decal('papers', X(x0 + 4), y + .006, zc, 3, 3); M.decal('dirt', X(x0 + 6), y + .005, zc, 6, 5)
def store(s, x0, x1, z0, z1, y, i):
    X = lambda x: s * x
    for j in range(3): prop('steel_frame_shelves_03', X(x0 + 2.5 + j * 2.6), y, z0 + .5, 0, lm=30)
    for j in range(5): cabinet(X(x1 - .35), y, z0 + 1.6 + j * .95, -s * pi / 2)
    for j in range(5): prop('cardboard_box_01', X(R.uniform(x0 + 3, x1 - 1.5)), y, R.uniform(z0 + 2, z1 - .8), R.uniform(0, 6), lm=12, lod=j % 2)
    prop('medical_box', X(x0 + 2.5), y + .95, z0 + .45, .3, col=False, lm=8, lod=1); M.breakable('gas', 'gas', X(x1 - 1.4), y, z1 - .5, 0, [(0, 0, 0, .26, 1.38, .26)], hp=25, r=.4, cy=.65); M.decal('dirt', X((x0 + x1) / 2), y + .005, (z0 + z1) / 2, 7, 5)
def wait(s, a, b, y):
    X = lambda x: s * x; zc = (a + b) / 2
    for z in (a + .55, b - .55):
        yw = 0 if z < zc else pi; seats(M, X(13.4), y, z + (-.05 if z < zc else .05), yw, 4, ['#5b6f78', '#7a6a4c'][int(z) % 2]); seats(M, X(17.4) if z < zc else X(16.2), y, z + (-.05 if z < zc else .05), yw + R.normal(0, .04), 3, '#5b6f78')
    M.text('posA', '손 씻기\n생활화', 200, 280, '#2b4a44', '#c8c3ab', size=46, grime=.5); M.panel('posA', X(15.5), y + 1.3, a + .09, .6, .84, 0, lod=1); M.decal('dirt', X(15), y + .005, zc, 7, 6); tube_light(M, X(14), y + H, zc, 0, s > 0)

def iso(s, x0, x1, z0, z1, y, i):
    """격리실: 유리 칸막이와 자라난 균사"""
    X = lambda x: s * x; zc = (z0 + z1) / 2
    for z in (-2.05 if i == 3 else 4.95,):   # 유리 칸막이
        M.box(X(29.5), y, z, 8.2, .9, .08, 'metal', '#a3a698', lm=.6); M.box(X(29.5), y + 2.4, z, 8.2, .9, .08, 'metal', '#a3a698', lm=.6)
        for j in range(5): M.box(X(25.45 + j * 2.03), y + .9, z, .06, 1.5, .08, 'metal', '#a3a698', lm=.3)
        for j in range(4): M.breakable('glass', 'pane', X(26.46 + j * 2.03), y + .9, z, 0, [(0, 0, 0, 1.95, 1.5, .05)], hp=8, r=.9, cy=.75) if j != i % 4 else None
    bed(M, X(31.5), y, z0 + 1.2, 0); bed(M, X(27.5), y, z1 - 1.3, pi / 2); iv(X(29.8), y, z0 + 1); cabinet(X(33.4), y, z1 - 1, -pi / 2 * s)
    c = ['#8f7f4e', '#6e6a3a', '#a08f66', '#5b5236']
    for j in range(22): a = R.random(); x = 34 - abs(R.normal(0, 2.6)); z = R.uniform(z0, z1); blob(M, X(min(33.7, max(24.3, x))), y - .03, z, R.uniform(.2, .7), R.uniform(.06, .26), j, color=c[j % 4], lod=j % 2)
    for j in range(16): z = R.uniform(z0 + .3, z1 - .3); h = R.uniform(.02, .5) if j % 2 else R.uniform(2.65, 3.); r = R.uniform(.18, .4); blob(M, X(33.8), y + h, z, r, r * .7, j + 50, color=c[j % 4], lod=j % 2)
    for j in range(9):   # 벽·천장을 타는 굵은 균사 줄기
        z = R.uniform(z0 + .3, z1 - .3); p = [(X(33.8), y + .1, z)]; 
        for k in range(6): q = p[-1]; p.append((X(33.78), min(y + 3.2, q[1] + .55), q[2] + R.normal(0, .25)))
        for k in range(4): q = p[-1]; p.append((q[0] - s * R.uniform(.5, .9), y + 3.24, q[2] + R.normal(0, .35)))
        M.pipe(p, R.uniform(.03, .08), 'moss', c[j % 4], n=5, lm=.3, lod=j % 2)
    for j in range(30): g = Geo(); a = R.uniform(0, 3.14); P.card(g, 13, (0, 0, 0), (0, -1, 0), (math.cos(a), 0, math.sin(a)), 1.5, R.uniform(.9, 2.)); f = R.uniform(.5, 1); flipv(g); M.put(g, X(34 - abs(R.normal(0, 3.4)) - .2 if j % 3 else R.uniform(24.5, 33)), y + H, R.uniform(z0, z1), sway=.15, tint=(f, f * .95, f * .8), lod=j % 3)
    for j in range(7): x, z = X(R.uniform(27, 33.4)), R.uniform(z0 + .4, z1 - .4); r = R.uniform(.05, .11); M.cyl(x, y, z, .02, .35, 'moss', '#8f7f4e', n=5, col=False, lm=.2); M.rock(x, y + .42, z, r * 2.4, r * 2, r * 2.4, j, 'moss', '#8a7c4c', n=8, m=4, col=False, lod=1)
    M.decal('fung', X(29), y + .01, zc, 9, 7.2); M.decal('fung', X(33.82), y + 1.7, zc, 7, 3.2, -s * pi / 2, 'z')
def flipv(g):   # 위에서 늘어지게: 그림의 위가 천장
    for f in g.F: u = f[3]; v0, v1 = u[:, 1].min(), u[:, 1].max(); u[:, 1] = v0 + v1 - u[:, 1]

def lab():   # 동쪽 1층 실험실 x 10.2..20.5, z -8..9
    for j in range(5): fumehood(M, 11.4 + j * 1.75, .02, -7.45, 0) if j != 2 else None
    for x, z, t in ((13.5, -2.8, 0), (17.6, -2.4, 0), (13.3, 3.2, .04)): bench(M, x, .02, z, t, 2.9)
    bench(M, 18.6, .02, 8.4, pi, 3.4, False); prop('industrial_microscope', 13.2, .92, -3.3, .4, col=False, lm=10); prop('industrial_microscope', 17.9, .92, -2, 2.4, col=False, lm=10); prop('chemistry_set', 14, .92, 3.5, .2, col=False, lm=16); prop('chemistry_set', 17, .92, -2.9, 2, col=False, lm=16)
    for x, z in ((15.5, -4.6), (15.6, .6), (11.4, 1.4), (19.4, 1.6)): prop('metal_stool_01', x, .02, z, x, lm=14)
    for x, z, h in ((13, -3, 1), (17.5, -3, 0), (13, 3, 0), (18, 5, 1)): tube_light(M, x, H, z, 0, bool(h), 9 if (x, z) == (17.5, -3) else 0, gen=not h)
    M.pipe([(11.4, 3.15, -7.5), (19.9, 3.15, -7.5), (19.9, 3.15, 8)], .16, 'metal', '#8b8d86', n=10, lm=.4); M.text('sgL', '제3 실험실  출입 통제', 640, 90, '#d9d3b8', '#3b5a55', grime=.5); M.panel('sgL', 20.51, 2.72, -4, 2.4, .34, pi / 2, lod=0); [M.decal('dirt', x, .025, z, 6, 6) for x, z in ((14, -3), (17, 4))]; M.breakable('gas', 'gas', 20, .02, 7.6, 0, [(0, 0, 0, .26, 1.38, .26)], hp=25, r=.4, cy=.65); M.breakable('gas', 'gas', 19.7, .02, 7.9, 0, [(0, 0, 0, .26, 1.38, .26)], hp=25, r=.4, cy=.65)

# ---------- 중앙 홀 x -10..10, z -28..-8 ----------
def atrium():
    T = 3 * F
    M.quad((-10, .02, -8), (20, 0, 0), (0, 0, -20), 'tile_check', '#827c6e', lm=1.4)
    for y in (0, F, 2 * F): brickwall(M, 10, -28, -10, -28, y, F, t=.3, mat='facade_tile', color=OUT, inner=UP, sp=3.1, ww=1.8, wh=2., sill=.9, broken=.5, panes=(3, 3), skipw=(1,) if y == 0 else ())
    # 안마당 쪽: 1층 유리문, 위층 큰 창
    M.wall(-10, -8, 10, -8, 0, F, .3, 'facade_tile', OUT, holes=[(1.2, 3.6, .5, 2.9), (6.9, 2.6, 0, 2.7), (10.5, 2.6, 0, 2.7), (15.2, 3.6, .5, 2.9)], inner=UP); [window(M, x, -8, 0, .5, 3.6, 2.4, (3, 2), .6) or M.col(x, .5, -8, 3.6, 2.4, .1, 'glass') for x in (-7, 7)]
    for y in (F, 2 * F): brickwall(M, -10, -8, 10, -8, y, F, t=.3, mat='facade_tile', color=OUT, inner=UP, sp=3.2, ww=2.2, wh=2.2, sill=.8, broken=.5, panes=(3, 3))
    for s in (-1, 1): pw(M, s * 10, -28, s * 10, -8, 2 * F, F, [(5, 1.5, 0, 2.33)], t=.3)
    slab(M, F, (-10, -28, 10, -8), [(-7, -20.5, 7, -8.2)], top=('tile_check', '#77725f')); slab(M, 2 * F, (-10, -28, 10, -8), [(-7, -20.5, 7, -8.2), (-7.6, -27.8, -.4, -25.6)], top=('lino', '#6f6c60'))
    M.stairs(0, 0, -14.5, '-z', 21, 3.6, 'concrete_stain', '#948f82', rise=F / 21, run=6 / 21, rail=(-1, 1), nose=('metal', '#8a7440'))
    M.stairs(-7.4, F, -26.7, '+x', 21, 1.9, 'concrete_stain', '#948f82', rise=F / 21, run=7 / 21, solid=False, rail=(-1, 1))
    c = '#4b5350'
    for y in (F, 2 * F):
        for x in (-7, 7): M.rail([(x, y, -20.5), (x, y, -8.3)], color=c, mid=4, r=.018, post=1.3)
        M.rail([(-7, y, -20.5), (-1.85, y, -20.5)], color=c, mid=4, r=.018) if y == F else M.rail([(-7, y, -20.5), (7, y, -20.5)], color=c, mid=4, r=.018)
        y == F and M.rail([(1.85, y, -20.5), (7, y, -20.5)], color=c, mid=4, r=.018)
    M.rail([(-7.6, 2 * F, -25.55), (-.4, 2 * F, -25.55)], color=c, mid=3, r=.018); M.rail([(-7.65, 2 * F, -27.7), (-7.65, 2 * F, -25.6)], color=c, mid=3, r=.018)
    for x in (-6.79, 6.79):      # 홀 쪽으로 바닥 끝에 붙여 세움: 복도 모서리에서 큰 감염체(폭 .96m)가 난간과 기둥 사이에 끼지 않게
        for z in (-20.29, -14.4, -8.41): M.box(x, 0, z, .42, T, .42, 'plaster_ruin', '#a59d8c', lm=.8)
    # 지붕과 깨진 천창
    slab(M, T + .3, (-10.1, -28.1, 10.1, -7.9), [(-6.5, -25, 6.5, -10.5)], top=('roof', '#55524b')); M.box(0, T + .3, -25.1, 13.4, .35, .25, 'concrete', OUT, col=False, lm=.5); M.box(0, T + .3, -10.4, 13.4, .35, .25, 'concrete', OUT, col=False, lm=.5); [M.box(s * 6.6, T + .3, -17.75, .25, .35, 14.9, 'concrete', OUT, col=False, lm=.5) for s in (-1, 1)]
    ridge = T + 2.3
    for i in range(11):   # 맞배 철골 천창
        z = -24.9 + i * 1.44
        for s in (-1, 1):
            a, b = np.array([s * 6.5, T + .62, z]), np.array([0, ridge, z]); k = 1 if (i * 7 + (s > 0) * 3) % 5 else .55
            g = Geo(); P.bar(g, 'rust', a, a + (b - a) * k, .06, .1, (.5, .45, .42)); M.put(g, 0, 0, 0, lm=.3)
            if i < 10:
                for j in range(3):
                    r = R.random(); t0, t1 = j / 3, (j + 1) / 3; p = a + (b - a) * t0; q = a + (b - a) * t1
                    if r < .33: M.quad(p if s < 0 else p + (0, 0, 1.4), (0, 0, 1.4 * (1 if s < 0 else -1)), q - p, 'gloss', '#59625c', lm=.4, double=True)
                    elif r < .42:
                        with M.at(*((p + q) / 2 + (0, -.5, .7)), R.uniform(0, 3), R.uniform(-.9, .9), R.uniform(-.8, .8)): M.box(0, 0, 0, 1.3, .02, 1.9, 'corrugated', '#7c7a70', col=False, lm=.5)
    M.box(0, ridge - .05, -17.7, .12, .14, 14.6, 'rust', '#553a2b', col=False, lm=.3); [M.box(s * 3.2, T + 1.42, -17.7, .05, .07, 14.6, 'rust', '#553a2b', col=False, lm=.3) for s in (-1, 1)]
    for i in range(8): x, z = R.uniform(-6, 6), R.uniform(-24, -11); M.wire((x, T + 1, z), (x + R.normal(0, .5), T - R.uniform(1, 3.5), z + R.normal(0, .4)), 0, .012, k=5)
    # 바닥: 떨어진 유리틀·흙·풀, 안내대
    M.rubble(0, -11.3, 3.2, 26, .02, .12, big=.8); [M.mound(x, z, rx, rz, .1, m, c, .02) for x, z, rx, rz, m, c in ((-4, -12, 2.4, 1.8, 'moss', '#565a34'), (4.4, -17, 1.6, 2.6, 'dirt', '#5d5342'), (3.5, -11, 1.9, 1.3, 'leafy', '#68653f'))]
    for i in range(3):
        with M.at(-4 + i * 4, .05, -10.6 - i * .5, R.uniform(0, 3), .06): M.box(0, 0, 0, 1.4, .05, 2.2, 'corrugated', '#7c7a70', col=False, lm=.5)
    M.scatter([P.clump(7, .9, .7, 2, 1), P.clump(10, .8, .7, 2, 2)], 46, (-6.5, -20, 6.5, -8.5), .03, pred=lambda x, z: abs(x) > 2)
    M.bevel(8.3, .02, -24.2, 1.0, 1.08, 4.6, .05, 'laminate', '#7a6a50'); M.box(7.72, .95, -24.2, .3, .06, 4.7, 'granite', '#77736a', lm=.5); prop('classic_laptop', 8.3, 1.1, -23.3, 1.5, col=False, lm=10)
    M.text('sgH', '새온 감염병 연구병원', 1024, 110, '#d9d4c0', None, grime=.5); M.decal('sgH', 0, 2 * F - .1 - .75, -20.34, 7.5, .8, 0, 'z')
    M.text('tag1', '빛을 켜라', 768, 360, '#5b2a24', None, size=190, grime=.35, font='HMFMPYUN.TTF' if os.path.exists('C:/Windows/Fonts/HMFMPYUN.TTF') else 'malgunbd.ttf'); M.decal('tag1', -9.82, F + 1.7, -18, 4.6, 2.1, pi / 2, 'z'); M.text('tag2', '위층은 안 됨', 768, 240, '#3a4650', None, size=130, grime=.4, seed=6); M.decal('tag2', -23.08, 1.9, 4, 3.6, 1.1, pi / 2, 'z')
    seats(M, -8.7, .02, -11.4, pi / 2, 4); seats(M, -8.5, .02, -23.6, pi / 2 - .1, 3, '#7a6a4c')
    prop('wheelchair_01', 4.5, .02, -22, 2.2, col=[(0, 0, 0, .6, .5, .7)]); prop('tool_cart', -5, .02, -22.5, .4)
# ---------- 남쪽 로비와 위층 무너진 복도 ----------
def south():
    M.quad((-10, .02, 28), (20, 0, 0), (0, 0, -10), 'tile_check', '#827c6e', lm=1.3); brickwall(M, -10, 28, 10, 28, 0, F, t=.3, mat='facade_tile', color=OUT, inner=UP, doors=[(8.4, 3.2, 0, 2.7)], sp=3.3, ww=1.8, wh=1.8, panes=(2, 2), skipw=(0, 4))
    M.wall(10, 18, -10, 18, 0, F, .3, 'facade_tile', OUT, holes=[(8.7, 2.6, 0, 2.7), (2, 3.4, .5, 2.9), (14.6, 3.4, .5, 2.9)], inner=UP); [window(M, x, 18, pi, .5, 3.4, 2.4, (3, 2), .7) or M.col(x, .5, 18, 3.4, 2.4, .1, 'glass') for x in (6.3, -6.3)]
    M.box(0, 0, 28.05, 3.2, 2.7, .2, 'shutter', '#737a72', lm=.8); [M.box(x, .02, 27.3, .9, .62, .7, 'wood', '#71624a', lm=.5) for x in (-.9, .2, 1.1)]; M.box(-.4, .64, 27.3, .9, .62, .7, 'wood', '#7b6b50', lm=.5); [M.box(0, h, 27.85, 3.6, .18, .06, 'wood', '#6b5d46', col=False, lm=.4) for h in (.9, 1.6, 2.2)]
    slab(M, F, (-10, 18, 10, 28), [(2.5, 22.5, 6.8, 26)], top=('lino', '#6d6a5e')); M.rubble(4.6, 24.2, 2.1, 30, M.moundy(4.6, 24.2, 2.3, 2, .35, .02), .6, big=.9); M.mound(4.6, 24.2, 2.3, 2, .35, 'plaster_ruin', '#857d6f', .02); M.col(4.6, 0, 24.2, 2, .45, 1.8)
    # 위층: 벽은 허리 높이로 부서지고 지붕 없음
    for z, d in ((28, 1), (18, -1)):
        for i in range(10): h = [1.1, 1.5, 2.6, 3.2, 1.3, 1.05, 1.2, 2.1, 1.6, 1.1][(i * 3 + (z > 20)) % 10]; M.box(-9 + i * 2, F, z, 2, h, .3, 'facade_tile', OUT, lm=.8, sides=('cracked', '#8a8375'))
    M.rubble(-6, 20, 2.4, 18, F, .2, big=.6); M.rubble(8, 20, 1.5, 9, F, .1, big=.5); M.scatter([P.clump(7, .9, .7, 2, 1), P.clump(10, .8, .7, 2, 2), P.clump(6, .9, .9, 2, 3)], 46, (-9.5, 18.4, 9.5, 27.6), F, pred=lambda x, z: not (2.3 < x < 7 and 22.3 < z < 26.2)); [M.mound(x, z, 1.5, 1.1, .08, 'moss', '#565a34', F) for x, z in ((-7.5, 26), (-1, 19.5), (8.2, 27), (0, 25))]
    for x in (-6, 6): M.box(x, 0, 23, .4, F - .3, .4, 'plaster_ruin', '#a59d8c', lm=.7)
    M.rail([(2.4, F, 22.4), (6.9, F, 22.4)], color='#4b5350', mid=2, r=.018); M.bevel(-7.4, .02, 25, 3.6, 1.08, .9, .05, 'laminate', '#7a6a50'); seats(M, -3.4, .02, 18.6, 0, 3); seats(M, 3.3, .02, 18.6, 0, 3); prop('trashbag', 8.6, .02, 26.6, 1, lm=16); prop('trashbag', 8.9, .02, 25.8, 2, lm=16); tube_light(M, -3, H, 23, 0, True); tube_light(M, 0, H, 20, 0, False, 8); M.decal('dirt', -2, .025, 23, 9, 7); M.decal('papers', -6, .026, 23.3, 3.5, 3)
# ---------- 안마당 x -10..10, z -8..18 ----------
def court():
    M.quad((-10, .01, 18), (20, 0, 0), (0, 0, -26), 'leafy', '#5b5a3e', lm=.8); M.quad((-1.6, .03, 18), (3.2, 0, 0), (0, 0, -26), 'paver', '#79766b', lm=1); M.quad((-10, .03, 5.9), (20, 0, 0), (0, 0, -2.8), 'paver', '#79766b', lm=1)
    M.cyl(0, 0, 4.5, 2.1, .5, 'concrete_stain', '#8d887c', n=20, lm=.8, capmat=('moss', '#4f5530')); M.lathe(0, .5, 4.5, [(.5, 0), (.35, .2), (.3, 1.0), (.9, 1.25), (.95, 1.35), (.0, 1.3)], 'concrete_stain', '#8d887c', n=14); M.col(0, .5, 4.5, 1, 1.3, 1)
    g = P.tree(9, 9.5); g2 = P.tree(5, 7.)
    for a, x, z, sc in ((g, -5.8, 11.5, .95), (g2, 6.4, -2, .9), (g2, 6, 13.5, .75)): M.put(a, x, 0, z, x, sc, dome=np.array([0, 4.4, 0]), sway=.4, cut2=.45); M.col(x, 0, z, .42, 3, .42, 'wood')
    M.put(P.car('van', (1, 1, 1), broken=.6, seed=1), -6, .01, -2.6, 1.9, tint=(1.5, 1.5, 1.42), lm=.7); M.colrot(-6, 0, -2.6, 4.75, 1.96, 1.74, 1.9, 'metal')
    GR = [P.clump(6, 1.05, .95, 2, i) for i in range(3)] + [P.clump(7, 1.1, .85, 2, 1), P.clump(10, .9, .8, 2, 1), P.clump(9, .8, .75, 2, 2)]; M.scatter(GR, 210, (-9.6, -7.6, 9.6, 17.6), .02, pred=lambda x, z: (abs(x) > 1.5 and not 3.2 < z < 5.8) or R.random() < .16); BU = [P.bush(i, 1.15, 9) for i in range(2)]; [M.put(BU[i % 2], x, 0, z, x, 1.1, dome=np.array([0, 0, 0]), sway=.3, lod=i % 2) for i, (x, z) in enumerate(((-9, 8), (9, 10.5), (-9, 16.8), (9, -6.8), (8.8, 1), (-3.4, 16.8), (3.6, 17), (-9, -7)))]
    M.ivy(9.85, 18, 9.85, -8, 0, 7.2, 34); M.ivy(-9.85, -8, -9.85, 18, 0, 7.2, 34); M.ivy(-10, -7.85, 10, -7.85, 2.5, 10.4, 20, hang=.8); M.ivy(10, 17.85, -10, 17.85, 0, 4, 14); [M.decal('leaves', x, .04, z, 3, 3) for x, z in ((0, 9), (0, 0), (-5, 4.5), (6, 4.6), (0, 15))]
    for x, z in ((3, 9.5), (-3.2, 1)): M.box(x, .42, z, 1.8, .06, .45, 'wood', '#6f614b', lm=.5); [M.box(x + q, 0, z, .1, .42, .4, 'concrete', OUT, lm=.3) for q in (-.7, .7)]
# ---------- 옥상 ----------
def roofs():
    for s in (-1, 1):
        X = lambda x: s * x; c = ('concrete_stain', '#86817a')
        for a, b, d, e in ((34, -28, 34, 28), (10, -8, 10, 28)): M.box(X(a) - s * .0, 2 * F, (b + e) / 2, .25, .95, e - b, *c, lm=.6)
        M.box(X(22), 2 * F, 28, 24.2, .95, .25, *c, lm=.6); M.box(X(22), 2 * F, -28, 24.2, .95, .25, *c, lm=.6)
        for r in ((20.6, 23.2, -3.5, .8), (11.5, 15, 2, 6.2), (25.5, 30, -3.6, 1.2) if s > 0 else (27, 31, 11.5, 16)):   # 천창 턱
            a, b, z0, z1 = r; [M.box(X((a + b) / 2), 2 * F, z, b - a + .2, .3, .15, *c, lm=.4) for z in (z0, z1)]; [M.box(X(x), 2 * F, (z0 + z1) / 2, .15, .3, z1 - z0, *c, lm=.4) for x in (a, b)]; n = int((z1 - z0) / .9); [M.box(X((a + b) / 2), 2 * F + .25, z0 + (z1 - z0) * i / n, b - a, .05, .05, 'rust', '#553a2b', col=False, lm=.2) for i in range(1, n)]; [M.box(X((a + b) / 2), 2 * F + .3, z0 + (z1 - z0) * (i + .5) / n, b - a, .015, (z1 - z0) / n - .05, 'gloss', '#59625c', col=False, lm=.3) for i in range(n) if R.random() < .4]; M.col(X((a + b) / 2), 2 * F, (z0 + z1) / 2, b - a, .32, z1 - z0, 'metal')
        for x, z in ((27, -18), (29, -18), (15, 20), (28, 20)): prop('exterior_aircon_unit', X(x), 2 * F, z, 0, lm=24)
        M.cyl(X(30), 2 * F, 6.5, 1.3, 2.2, 'rust_paint', '#6b7f86', n=18, lm=.6); M.pipe([(X(24), 2 * F + .25, -24), (X(24), 2 * F + .25, 24)], .12, 'metal', '#77756b', n=8, lm=.3); [M.box(X(x), 2 * F, z, .5, .6, .5, 'metal', '#87857a', lm=.3) for x, z in ((18, -5), (18, 11), (31, 14))]
        M.scatter([P.clump(7, .9, .7, 2, 1), P.clump(10, .8, .7, 2, 2)], 46, rect_(s), 2 * F); [M.mound(X(x), z, 1.5, 1.1, .07, 'moss', '#565a34', 2 * F) for x, z in ((12, 14), (32, -10), (26, 25), (20, 8))]; [M.decal('stain', X(R.uniform(12, 32)), 2 * F + .01, R.uniform(-24, 26), 5, 4, lod=i % 2) for i in range(7)]
    # 동북 옥탑 온실
    a, b, z0, z1, y = 24, 33.5, -27.7, -20.5, 2 * F
    for i in range(6): x = a + (b - a) * i / 5; [M.box(x, y, z, .08, 2.9, .08, 'metal', '#a9ab9e', lm=.3) for z in (z0 + .15, z1)]; g = Geo(); P.bar(g, 'steel', (x, y + 2.9, z0 + .15), (x, y + 3.7, (z0 + z1) / 2), .06, .06, (.5, .5, .46)); P.bar(g, 'steel', (x, y + 3.7, (z0 + z1) / 2), (x, y + 2.9, z1), .06, .06, (.5, .5, .46)); M.put(g, 0, 0, 0, lm=.3)
    for i in range(5):
        x = a + (b - a) * (i + .5) / 5; w = (b - a) / 5
        if i != 1: M.quad((x - w / 2, y, z1), (w, 0, 0), (0, 2.9, 0), 'glass', '#a9bcb4', double=True); M.col(x, y, z1, w, 2.9, .06, 'glass')
        if i % 2 == 0: M.quad((x - w / 2, y + 2.9, z1), (w, 0, 0), (0, .8, (z0 - z1) / 2), 'glass', '#a9bcb4', double=True)
    for z, n in ((-26.6, 3), (-22.2, 2)): [M.box(25.4 + i * 3, y, z, 2.4, .75, .8, 'wood', '#6f614b', lm=.5, tops=('dirt', '#4d4334')) or M.scatter([P.clump(10, .8, .7, 2, 2), P.clump(9, .7, .7, 2, 2)], 5, (24.5 + i * 3, z - .3, 26.3 + i * 3, z + .3), y + .74, r=-1, size=(.5, .8)) for i in range(n)]
rect_ = lambda s: (11, -19, 33, 27) if s > 0 else (-33, -27, -11, 27)
def outside():
    M.quad((-70, -.02, 70), (140, 0, 0), (0, 0, -140), 'leafy', '#5b5a3e', lm=.1); g = [P.tree(2, 9, 1), P.tree(7, 8, 1)]
    for i in range(54): a = i / 54 * 2 * pi; d = 46 + R.uniform(-4, 14); M.put(g[i % 2], math.cos(a) * d * 1.05, 0, math.sin(a) * d * .95, a, R.uniform(.9, 1.5), dome=np.array([0, 4.4, 0]), sway=.25, lod=i % 3 and 1)
    for x, z, w, d, h in ((-62, -30, 20, 30, 13), (60, -48, 24, 20, 17), (64, 20, 22, 30, 12), (-20, 66, 34, 18, 14), (20, -66, 40, 18, 15), (-66, 34, 20, 26, 17)): block(M, x, z, w, d, h, 'zZxX', col=False, mat='facade_tile', color='#8d8778', lm=.1, top=False, lod=1)
    for x in (-S - .9, S + .9): M.col(x, 0, 0, 2, 14, 2 * S)
    for z in (-29.2, 29.2): M.col(0, 0, z, 2 * S, 14, 2)
def decals():
    M.image('dirt', blotch(256, 256, (52, 46, 36), 3, edge=.7, a=150)); M.image('stain', blotch(256, 256, (38, 34, 26), 8, a=150)); M.image('fung', blotch(384, 300, (112, 98, 54), 21, edge=.35, a=235, scales=(6, 20, 60))); M.image('leaves', leaves_img(384)); im = Image.new('RGBA', (256, 256)); d = ImageDraw.Draw(im)
    for i in range(22): x, y, a = R.uniform(30, 226), R.uniform(30, 226), R.uniform(0, 6.28); p = [(x + math.cos(a + q) * 16, y + math.sin(a + q) * 16) for q in (.6, 2.54, 3.74, 5.68)]; v = int(R.uniform(120, 190)); d.polygon(p, fill=(v, v - 6, v - 24, 255))
    M.image('papers', im)
def grimes():
    wallgrime(M)
    for s in (-1, 1):
        a = (10, 18, 10, -8) if s < 0 else (-10, -8, -10, 18); q = (10, -8, 10, 18) if s > 0 else (-10, 18, -10, -8)
        flip = lambda w: (w[2], w[3], w[0], w[1])
        dirtywall(M, *flip(q), .0, 7.1, 16)          # 안마당 쪽
        for y in (0, F): dirtywall(M, *q, y, y + H, 5, lod=1)
        for y in (0, F):   # 복도·방
            for x, w in ((s * 23.2, 1), (s * 20.6, -1)): u = (x, 28, x, -28) if s * w > 0 else (x, -28, x, 28); dirtywall(M, *u, y, y + H, 12, kinds=('streak', 'mossy', 'streak'), lod=1, off=.08); dirtywall(M, *u, y, y + H, 11, kinds=('peel1', 'peel2'), lod=0, off=.083, base=False); v = (u[2], u[3], u[0], u[1]); dirtywall(M, *v, y, y + H, 12, kinds=('peel1', 'streak', 'peel2', 'mossy'), lod=0, off=.083)
    for y, e in ((0, F), (F, 2 * F), (2 * F, 3 * F)): dirtywall(M, 10, -8, -10, -8, y, e - .4, 7, lod=1 if y else 0, base=y == 0); dirtywall(M, -10, -28, 10, -28, y, e - .4, 6, lod=1); [dirtywall(M, *((10, -28, 10, -8) if k > 0 else (-10, -8, -10, -28)), y, e - .4, 6, kinds=('peel1', 'streak', 'peel2', 'mossy', 'peel1'), lod=0 if y < F else 1) for k in (-1, 1)]
    dirtywall(M, -10, -8, 10, -8, 0, 10.4, 12); dirtywall(M, 10, 18, -10, 18, 0, 3.5, 6); dirtywall(M, -10, 18, 10, 18, 0, 3.3, 6, lod=1); dirtywall(M, 10, 28, -10, 28, 0, 3.3, 5, lod=1)
def play():
    for x, z, y in ((0, -9.8, 0), (-5, -24, F), (5, -23, 2 * F), (-21.9, -24, 0), (-21.9, 14, F), (21.9, -22, F), (21.9, 16, 0), (-25, 22, 0), (25, 22, 0), (4, 11.5, 0), (-3, 21, 0), (-4, 23, F), (-16, 4.5, 0), (-28, 2, 2 * F), (28, 12, 2 * F), (16, -14, 0)): M.spawn(x, z, y)
    for x, z, y in ((-30, -24, 0), (30, -24, 0), (-26, -15, F), (30.5, 6, F), (-30, 22, F), (30, 22, F), (-14, -23, 0), (14, -23, F), (0, 26, 0), (-9, 14, 0), (8.6, 7, 0), (-7.5, -18, F), (8, -10, F), (-22, 20, 2 * F), (16, -12, 2 * F), (21.9, 25, F)): M.mspawn(x, z, y)
    for x, z, y in ((0, 8.5, 0), (8.4, -14, F), (-30, -1, 0), (-16, 13, F), (30, 6, F), (16, 1.2, 0), (-26, 24.5, F), (26, 24.2, 0), (-8.7, -25, 2 * F), (-20, -12, 2 * F), (28, -24, 2 * F), (-5, 22, F), (21.9, -6, F), (-21.9, 6, 0)): M.pick(x, z, y)
    M.zone(0, -12, 5.5); M.boss(0, 0, 8.5); M.station('supply', -8.9, .02, -26.6, 0); M.station('supply', 32.4, 2 * F, -21.3, pi); M.station('supply', -18.9, F, 1.2, 0); M.station('shower', 18.5, .02, 20, pi)
    M.use('power', -5.4, .02, -25.7, '발전기 켜기', show=['glow'])
    M.J['objs'] = dict(gens=[[-27, .02, 16, 0], [14.5, F, -24, 0], [6, .02, -25.5, 0]], route=[[0, 0, 22], [0, 0, 9], [0, 0, -9.8], [0, F, -23], [3, 2 * F, -24]], reach=[3, 2 * F, -24], boss=[0, 0, 9])
    B = [(0, 0, 0, .58, .88, .58)]; [M.breakable('barrel', 'barrel', x, y, z, 0, B, hp=30, r=.5, cy=.44) for x, y, z in ((-9, .02, -1), (20, .02, -25), (-32.5, .02, 21), (31, 2 * F, -12), (-12, 2 * F, 18), (8.7, .02, 16))]; [M.breakable('crate', 'crate', x, y, z, t, [(0, 0, 0, .8, .62, .6)], hp=35, r=.5, cy=.3) for x, y, z, t in ((-6.2, .02, -16, 0), (-6.1, .64, -16, 0), (-5.3, .02, -16.2, 0), (-27.5, F, 21, 0), (27, .02, 21, 0), (12, .02, 22.5, 0), (-13, F, 24, 0), (17, 2 * F, -18, 0))]
    M.door('shut', 10, 0, 23, pi / 2, w=2.6, h=2.6, t=.1, kind='shutter', open=1, name='셔터') 
    for n, x, y, z, r in (('drip', 21.9, 1, 10, 9), ('drip', -21.9, 1, -6, 9), ('elec', -21.9, 3, -20, 7), ('elec', 21.9, 6.6, 11, 7), ('wind_gap', 0, 10, -17, 18), ('creak', -28, 4, -9, 14), ('insects', 0, 1, 8, 12), ('glass_far', 24, 5, 0, 16), ('bird', 0, 9, 6, 20)): M.amb(n, x, y, z, r)
LIGHT = dict(sun=[.34, .78, .44], sunCol='#fff0d8', sunI=1.7, skyI=1.25, fog=['#aeb4b2', .006, 20], haze=.25, exp=1.15, wet=.15, rain=0, cap=[0, 2.5, -14])
def make_all(): decals(); parts(); atrium(); [wing(s) for s in (-1, 1)]; lab(); south(); court(); roofs(); outside(); grimes(); play(); glow(M)
V_ = dict(top=((0, 60, 46), 0, -55, 75), hall=((-3, 1.65, -9), -12, 6), hall2=((8.5, F + 1.65, -9), 35, -6), hall3=((2, 2 * F + 1.65, -25), 200, -15), corr=((-21.9, 1.65, 26), 0, 0), corr2=((21.9, F + 1.65, -26), 180, 0), room=((-24.4, 1.65, 14), 90, -8), iso=((24, F + 1.65, 9), -60, -4), lab=((19.8, 1.67, 6), 35, -6), court=((8, 1.65, 16), 30, 6), stair=((-24.5, F + 1.65, 27), 80, -14), roof=((-12, 2 * F + 1.65, 26), 30, -3), south=((8, 1.65, 19), 130, -2))
if __name__ == '__main__': run(M, make_all, V_, LIGHT, 'kloofendal_48d_partly_cloudy_puresky', dict(probes=(2., (.9, 2.7, 4.5, 6.3, 8.1)), sun=1.7, soft=3, range=3), 3, .9, .6)
