# 전장 물건들: 자동차·버스·트럭·화차·나무·병원 집기 … 실제 치수(미터). 원점은 바닥 가운데, 차의 앞은 +x
import math, numpy as np
from geo import Geo, V, rotX, rotY, rotZ, orient
pi = math.pi
def hx(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return tuple(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in c)   # 화면색 → 선형
W1 = (1, 1, 1); DK = (.02, .02, .022)

def wheel(g, x, y, z, r, w, side, flat=.05, rim='rust', tyre=True):
    """side=+1 이면 +z 쪽이 바깥"""
    zo = z + side * w / 2; zi = z - side * w / 2; n = 14
    if tyre:
        P = []
        for zz, rr in ((zi, r * .8), (zi, r * .95), (z - side * w * .3, r), (z + side * w * .3, r), (zo, r * .95), (zo, r * .68)): P.append([(x + math.cos(t) * rr, max(y - r + flat, y + math.sin(t) * rr), zz) for t in np.arange(n) * 2 * pi / n])
        g.loft('rubber', P, smooth=True, closed=True, out=(x, y, z))
    a = zo - side * .03; g.cyl(rim, (x, y, a - side * .02), (x, y, zo - side * .01), r * .69, r * .69, n, tint=(.5, .45, .42)); g.cyl(rim, (x, y, zo - side * .01), (x, y, zo + side * .012), r * .24, r * .2, 8, tint=(.6, .55, .5))
    for i in range(5): t = i * 2 * pi / 5; g.cyl('dark', (x + math.cos(t) * r * .46, y + math.sin(t) * r * .46, zo - side * .012), (x + math.cos(t) * r * .46, y + math.sin(t) * r * .46, zo - side * .006), r * .11, None, 6)

CAR = dict(   # 길이 너비 지붕 보닛앞 보닛뒤 창턱 트렁크뒤 | 앞축 뒤축 바퀴 | 앞유리밑 지붕앞 지붕뒤 뒷유리밑
    sedan=dict(L=4.55, W=1.78, H=1.43, hf=.70, hr=.92, belt=.93, tr=.93, te=.86, ax=(1.36, -1.3), r=.32, g=(.95, .18, -1.02, -1.62)),
    hatch=dict(L=3.85, W=1.66, H=1.47, hf=.72, hr=.95, belt=.95, tr=.97, te=.95, ax=(1.2, -1.18), r=.3, g=(.95, .28, -1.3, -1.78)),
    suv=dict(L=4.6, W=1.86, H=1.72, hf=.88, hr=1.06, belt=1.07, tr=1.08, te=1.06, ax=(1.38, -1.34), r=.37, g=(.9, .3, -1.72, -2.12)),
    van=dict(L=4.75, W=1.74, H=1.96, hf=.98, hr=1.1, belt=1.1, tr=1.1, te=1.1, ax=(1.72, -1.05), r=.32, g=(2.02, 1.35, -2.2, -2.3)),
    pickup=dict(L=5.1, W=1.84, H=1.75, hf=.92, hr=1.06, belt=1.06, tr=1.05, te=1.05, ax=(1.6, -1.55), r=.37, g=(1.0, .5, -.62, -.78)))

def car(kind='sedan', tint=(.5, .5, .5), rust='carpaint', broken=0, seed=0, doors=True):
    """broken 0..1: 유리가 없거나 보닛이 열린 정도"""
    c = CAR[kind]; g = Geo(); R = np.random.default_rng(seed); L, W, H = c['L'], c['W'], c['H']; X0, X1 = -L / 2, L / 2; hw = W / 2; ar = c['r'] + .055; wy = c['r'] - .03; sill = .21 if kind not in ('suv', 'pickup') else .3
    gw, gr, gt, gb = c['g']; bed = kind == 'pickup'
    def top(x):   # 차체 윗선
        if x > gw: t = (x - gw) / (X1 - gw); return c['hr'] + (c['hf'] - c['hr']) * t ** 1.6
        if x < gb: t = (gb - x) / (gb - X0 + 1e-6); return c['tr'] + (c['te'] - c['tr']) * t
        return c['belt']
    def half(x): u = abs(x) / (L / 2); return hw * (1 - .13 * max(0, (u - .62) / .38) ** 2.2)
    def bottom(x):
        b = sill + .1 * max(0, (abs(x) / (L / 2) - .86) / .14) ** 1.3
        for a in c['ax']:
            if abs(x - a) < ar: b = max(b, wy + math.sqrt(ar * ar - (x - a) ** 2))
        return b
    xs = sorted(set([round(v, 3) for v in list(np.linspace(X0, X1, 15)) + [gw, gb] + [a + ar * math.cos(t) for a in c['ax'] for t in np.linspace(0, pi, 8)] + [a + s * (ar + .002) for a in c['ax'] for s in (-1, 1)]]))
    xs = [x for i, x in enumerate(xs) if i == 0 or x - xs[i - 1] > .0015]
    def sec(x, s):
        b, t, h = bottom(x), top(x), half(x); m = b + (t - b) * .42; cut = 1 if abs(x) < L / 2 - .01 else .93
        return [(x, b, s * h * (.975 if b < .4 else 1)), (x, m, s * h * 1.0 * cut), (x, b + (t - b) * .8, s * h * .985 * cut), (x, t - .015, s * h * .935 * cut), (x, t + .005, s * h * .86 * cut)]
    for s in (-1, 1): g.loft(rust, [sec(x, s) for x in xs], tint, out=(0, .5, 0))
    # 윗면: 보닛·트렁크 (가운데가 조금 솟음)
    def deck(a, b, mat=rust):
        q = [x for x in xs if a - 1e-6 <= x <= b + 1e-6]; g.loft(mat, [[(x, top(x) + .005 + .03 * (1 - (k / 3) ** 2) * (1 if x not in (gw, gb) else .6), half(x) * .86 * k / 3 * (.93 if abs(x) > L / 2 - .01 else 1)) for k in range(-3, 4)] for x in q], tint, out=(0, -2, 0))
    deck(gw, X1)
    if bed:   # 짐칸
        y0 = .62; i = .09; a, b = X0 + .06, gb - .05
        g.quad('rust', (a, y0, -hw + i), (a, y0, hw - i), (b, y0, hw - i), (b, y0, -hw + i), tint=(.4, .36, .33))
        for s in (-1, 1): g.quad(rust, *orient([(a, y0, s * (hw - i)), (b, y0, s * (hw - i)), (b, 1.06, s * (hw - i)), (a, 1.06, s * (hw - i))], (0, 0, -s)), tint=tint); g.box(rust, (a + b) / 2, 1.045, s * (hw - .1), b - a + .06, .035, .12, tint=tint)
        g.box(rust, X0 + .05, .55, 0, .07, .51, W - .22, .015, tint=tint); g.box(rust, gb - .03, .6, 0, .05, .47, W - .2, tint=tint)
    else: deck(X0, gb)
    # 앞뒤 끝면
    for x, n in ((X1, 1), (X0, -1)):
        q = sec(x, 1); p = [(a, b, c_) for a, b, c_ in q] + [(a, b, -c_) for a, b, c_ in q[::-1]]; g.face(rust, orient(p, (n, 0, 0)), tint=tint)
        w = half(x) * .93; yb = .36 if kind != 'suv' and not bed else .46
        g.box('plastic', x + n * .03, yb, 0, .15, .2, W * .9, .035, tint=(.06, .06, .065) if R.random() < .5 else tuple(v * .8 for v in tint))
        yl = top(x) - .21
        for s in (-1, 1): g.box('lamp' if n > 0 else 'redlamp', x + n * .004, yl, s * (w - .2), .05, .13, .34, .012, tint=(.45, .45, .42) if n > 0 else (.16, .02, .02))
        if n > 0: g.box('dark', x, yl + .01, 0, .03, .11, W * .5); [g.box('plastic', x + .012, yl + .02 + i * .035, 0, .02, .012, W * .49, tint=(.25, .25, .25)) for i in range(3)]
        g.box('plastic', x + n * .11, yb + .05, 0, .01, .11, .52, tint=(.55, .56, .52))
    # 윗집: 기둥·지붕·유리
    yb = c['belt']; rh = H; ti = hw * .74; bi = hw * .86
    B = [(gw, yb, bi), (gr, rh - .05, ti), (gt, rh - .05, ti), (gb, yb, bi)]
    roof = [(gr + .02, rh - .055), (gr - .12, rh - .012), ((gr + gt) / 2, rh), (gt + .14, rh - .016), (gt - .02, rh - .06)]
    g.loft(rust, [[(x, y + .035 * (1 - (k / 3) ** 2) - .012 * (abs(k) == 3), ti * 1.02 * k / 3) for k in range(-3, 4)] for x, y in roof], tint, out=(0, 0, 0))
    def strip(a, b, w, s, t=tint, mat=rust):   # 기둥: 옆면을 따라 납작한 막대
        a, b = V(*a), V(*b); d = (b - a) / np.linalg.norm(b - a); n = V(0, .2, s); u = np.cross(d, n); u /= np.linalg.norm(u); n = np.cross(u, d); n *= np.sign(n[2] * s); g.add(beam(mat, a, b, u * w / 2, n * .028, t))
    gl = 'carglass'; miss = lambda: R.random() < broken
    for s in (-1, 1):
        P = [V(x, y, z * s) for x, y, z in B]; strip(P[0], P[1], .07, s); strip(P[3], P[2], .1 if kind in ('sedan', 'hatch') else .13, s); strip(P[1], P[2], .05, s)
        cuts = {'sedan': [-.28], 'hatch': [-.3], 'suv': [-.25, -1.2], 'van': [.75, -.5], 'pickup': []}[kind]; tp = lambda x: V(x, rh - .05, ti * s); bt = lambda x: V(x, yb, bi * s); E = [P[0]] ; seg = [(P[0], P[1])] + [(bt(x + .03), tp(x)) for x in cuts] + [(P[3], P[2])]
        for (a, b) in seg[1:-1]: strip(a, b, .075, s, DK, 'plastic')
        for i in range(len(seg) - 1):
            if kind == 'van' and i == 2: g.face(rust, orient([seg[i][0], seg[i + 1][0], seg[i + 1][1], seg[i][1]], (0, 0, s)), tint=tint); continue
            if not miss(): g.face(gl, orient([seg[i][0], seg[i + 1][0], seg[i + 1][1], seg[i][1]], (0, 0, s)), tint=(1, 1, 1))
        # 문틈·손잡이·거울
        xs_d = [gw - .12] + ([cuts[0]] if cuts else [gb + .1]) + ([c['ax'][1] + ar + .04] if len(cuts) and kind != 'van' else [])
        for x in xs_d:
            z = half(x); m = sill + (yb - sill) * .42; pts = [(x, sill + .05, z * .985 * s), (x, m, z * 1.0 * s), (x, sill + (yb - sill) * .8, z * .985 * s), (x, yb - .01, z * .935 * s)]
            for a, b in zip(pts, pts[1:]): a, b = V(*a), V(*b); o = V(0, 0, .0035 * s); e = V(.007, 0, 0); g.face('dark', orient([a - e + o, a + e + o, b + e + o, b - e + o], (0, 0, s)))
        for x in xs_d[1:]: g.box('plastic', x + .16, yb - .17, s * (half(x) * .985 + .008), .16, .03, .03, .008, tint=(.1, .1, .1))
        g.box('plastic', gw - .22, yb + .02, s * (bi + .13), .1, .13, .2, .03, tint=DK if R.random() < .5 else tint)
        for a in c['ax']: wheel(g, a, wy, s * (half(a) - .115), c['r'], .2, s, flat=.045 + .03 * R.random())
    for a in c['ax']: g.cyl('dark', (a, wy, -hw * .97), (a, wy, hw * .97), ar + .003, None, 14, cap=False); g.cyl('rust', (a, wy, -hw * .8), (a, wy, hw * .8), .04, None, 6, tint=(.25, .2, .18))
    for a, b, k, n in ((0, 1, 0, 1), (3, 2, 1, -1)):   # 앞뒤 유리
        q = [(B[a][0], B[a][1], -B[a][2]), (B[a][0], B[a][1], B[a][2]), (B[b][0], B[b][1], B[b][2]), (B[b][0], B[b][1], -B[b][2])]
        if not (miss() and broken < 2): g.face(gl, orient(q, (n, .5, 0)))
    # 실내: 어두운 바닥·좌석·운전대
    g.box('dark', (gw + gb) / 2, .3, 0, gw - gb - .1, .32, W * .84); g.box('plastic', gw - .2, .72, 0, .36, .2, W * .8, .04, tint=(.05, .05, .05))
    for x in ([.1, -.85] if kind in ('sedan', 'hatch', 'suv') else [1.0, 0, -1] if kind == 'van' else [.1]):
        if x - .2 < gb: continue
        for s in (-1, 1): g.box('cloth', x, .6, s * .38, .5, .14, .5, .04, tint=(.12, .11, .1)); g.box('cloth', x - .24, .68, s * .38, .13, .56, .48, .05, tint=(.12, .11, .1), R=rotZ(.2)) if False else g.add(Geo().box('cloth', 0, -.02, 0, .13, .58, .48, .05, tint=(.13, .12, .1)), x - .22, .68, s * .38, R=rotZ(.2))
    st = [(gw - .42 + .06 * math.cos(t), .9 + .17 * math.sin(t), -.38 + .18 * math.cos(t)) for t in np.linspace(0, 2 * pi, 11)]; g.tube('plastic', st, .014, 5, tint=DK, cap=False)
    [g.quad('dark', *orient([(gb - .2, sill, s * hw * .84), (gw + .1, sill, s * hw * .84), (gw + .1, yb, s * hw * .84), (gb - .2, yb, s * hw * .84)], (0, 0, -s))) for s in (-1, 1)]; g.quad('dark', *orient([(gt, rh - .05, -ti), (gr, rh - .05, -ti), (gr, rh - .05, ti), (gt, rh - .05, ti)], (0, -1, 0)))
    g.quad('dark', (X0 + .1, sill + .02, -hw * .8), (X1 - .1, sill + .02, -hw * .8), (X1 - .1, sill + .02, hw * .8), (X0 + .1, sill + .02, hw * .8))
    return g

def beam(mat, a, b, u, n, tint=W1):
    """a→b 막대, 반폭 벡터 u, 반두께 n"""
    g = Geo(); c = [[p + su * u + sn * n for su, sn in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for p in (a, b)]
    g.loft(mat, c, tint, smooth=False, closed=True, out=(np.asarray(a) + b) / 2); g.face(mat, orient(c[0], np.asarray(a) - b), tint=tint); g.face(mat, orient(c[1], np.asarray(b) - a), tint=tint); return g
def bar(g, mat, a, b, w, h=None, tint=W1):
    """a→b 각재"""
    a, b = V(*a), V(*b); d = (b - a) / np.linalg.norm(b - a); u = np.cross(d, (0, 1, 0) if abs(d[1]) < .95 else (1, 0, 0)); u /= np.linalg.norm(u); n = np.cross(u, d); g.add(beam(mat, a, b, u * w / 2, n * (h or w) / 2, tint)); return g

def bus(tint=hx('#7d8a86'), broken=.5, seed=1, L=10.9):
    """시내버스: 2.5 x 3.05 x 10.9"""
    g = Geo(); R = np.random.default_rng(seed); w = 1.24; H = 3.05; X1, X0 = L / 2, -L / 2; r = .48; ax = (L / 2 - 2.6, -L / 2 + 2.9); ar = .58; f = .36; wl = 1.28; wt = 2.3
    def bot(x):
        b = f
        for a in ax:
            if abs(x - a) < ar: b = max(b, .47 + math.sqrt(ar * ar - (x - a) ** 2))
        return b
    xs = sorted(set([X0, X1] + [a + ar * math.cos(t) for a in ax for t in np.linspace(0, pi, 8)] + list(np.linspace(X0, X1, 8)))); stripe = hx('#4b6b62')
    for s in (-1, 1):
        g.loft('carpaint', [[(x, bot(x), s * w), (x, 1.02, s * (w + .005)) if bot(x) < 1.0 else (x, bot(x) + .001, s * w)] for x in xs], stripe, out=(0, 1, 0), smooth=False); g.loft('carpaint', [[(x, max(1.02, bot(x) + .001), s * (w + .005)), (x, wl, s * (w + .005))] for x in xs], tint, out=(0, 1, 0), smooth=False)
        g.box('carpaint', 0, wt, s * (w - .02), L - .1, .42, .05, tint=tint)
        n = 7; p = (L - .4) / n; door = (n - 1, 3) if s > 0 else ()
        for i in range(n + 1): g.box('plastic', X0 + .2 + i * p, wl, s * (w - .015), .09, wt - wl, .045, tint=(.05, .05, .05))
        for i in range(n):
            x = X0 + .2 + (i + .5) * p
            if i in door: g.box('dark', x, f + .04, s * (w + .004), p - .3, wt - f - .1, .02); [g.box('carglass', x + k * (p - .34) / 4, f + .1, s * (w + .018), (p - .4) / 2, wt - f - .22, .01) for k in (-1, 1)]; [g.box('plastic', x + k * (p - .32) / 2, f + .05, s * (w + .02), .05, wt - f - .1, .03, tint=(.08, .08, .08)) for k in (-1, 0, 1)]; continue
            if R.random() > broken: g.quad('carglass', *orient([(x - p / 2, wl, s * (w - .005)), (x + p / 2, wl, s * (w - .005)), (x + p / 2, wt, s * (w - .005)), (x - p / 2, wt, s * (w - .005))], (0, 0, s)))
        for a in ax: wheel(g, a, .45, s * (w - .17), r, .28, s, .03)
    prof = [(-w, wt + .42), (-w + .06, wt + .55), (-w + .28, wt + .68), (0, wt + .74), (w - .28, wt + .68), (w - .06, wt + .55), (w, wt + .42)]
    g.loft('carpaint', [[(x, y, z) for z, y in prof] for x in (X0 + .06, X0 + .2, 0, X1 - .25, X1 - .06)], tint, out=(0, 0, 0))
    for x, n in ((X1, 1), (X0, -1)):
        g.box('carpaint', x - n * .04, f, 0, .1, (1.15 if n > 0 else 1.5) - f, 2 * w - .02, .03, tint=stripe if n > 0 else tint); g.face('carpaint', orient([(x - n * .06, y, z) for z, y in [(-w, wt + .05)] + prof + [(w, wt + .05)]], (n, 0, 0)), tint=tint)
        for s in (-1, 1): g.box('carpaint', x - n * .05, 1.1, s * (w - .07), .1, wt - 1.02, .14, .02, tint=tint); g.box('lamp' if n > 0 else 'redlamp', x + n * .012, .68, s * .92, .04, .2, .34, .01, tint=(.5, .5, .46) if n > 0 else (.16, .02, .02))
        g.box('plastic', x + n * .05, f - .05, 0, .14, .26, 2 * w, .04, tint=(.07, .07, .07))
    g.quad('carglass', *orient([(X1 - .02, 1.15, -w + .13), (X1 - .02, 1.15, w - .13), (X1 - .05, wt + .02, w - .13), (X1 - .05, wt + .02, -w + .13)], (1, 0, 0))); g.box('sign', X1 - .03, wt + .1, 0, .04, .3, 1.7, tint=(.05, .05, .05)); g.quad('carglass', *orient([(X0 + .02, 1.5, -w + .13), (X0 + .02, 1.5, w - .13), (X0 + .02, wt, w - .13), (X0 + .02, wt, -w + .13)], (-1, 0, 0)))
    g.box('dark', 0, f + .02, 0, L - .2, .06, 2 * w - .05); g.box('dark', -L / 2 + .45, f, 0, .7, 1.2, 2 * w - .1)
    for i in range(8):
        for s in (-1, 1): x = X0 + 1.5 + i * 1.05; g.box('plastic', x, .78, s * .78, .46, .1, .8, .03, tint=hx('#3f5a66')); g.box('plastic', x - .22, .84, s * .78, .08, .62, .8, .03, tint=hx('#3f5a66')); g.box('steel', x, f, s * .78, .06, .45, .06, tint=(.3, .3, .3))
    for a in ax: g.cyl('dark', (a, .47, -w * .98), (a, .47, w * .98), ar + .004, None, 14, cap=False)
    g.box('carpaint', -2, H - .04, 0, 1.9, .22, 1.5, .06, tint=tint); return g

def boxtruck(tint=hx('#8a5a32'), cab=hx('#6e7f86'), seed=2):
    """짐칸 트럭 6.4 x 2.1 x 2.9"""
    g = Geo(); X1, X0 = 3.2, -3.2; w = 1.02; cb = 1.55
    for s in (-1, 1): bar(g, 'rust', (X0 + .2, .72, s * .38), (X1 - .3, .72, s * .38), .09, .2, (.3, .25, .22)); [wheel(g, a, .41, s * (w - .14), .43, .24, s, .04) for a in (2.25, -1.55)]; wheel(g, -1.55, .41, s * (w - .42), .43, .22, s, .04)
    for a in (2.25, -1.55): g.cyl('rust', (a, .41, -.8), (a, .41, .8), .06, None, 6, tint=(.3, .25, .2))
    # 짐칸: 골판 옆면
    bx0, bx1, y0, y1 = X0, cb - .18, .86, 2.9; g.box('rust', (bx0 + bx1) / 2, y0 - .06, 0, bx1 - bx0, .08, 2 * w + .1, tint=(.4, .34, .3))
    for s in (-1, 1):
        n = 20; P = []
        for i in range(n + 1): x = bx0 + .07 + (bx1 - bx0 - .14) * i / n; o = (.0, .022)[(i // 1) % 2]; P.append((x, s * (w + .02 + o)))
        g.loft('carpaint', [[(x, y0 + .1, z), (x, y1 - .1, z)] for x, z in P], tint, smooth=False, out=(0, 2, 0))
        for y in (y0 + .02, y1 - .12): g.box('carpaint', (bx0 + bx1) / 2, y, s * (w + .02), bx1 - bx0, .12, .07, .01, tint=tuple(v * .8 for v in tint))
        for x in (bx0 + .04, bx1 - .04): g.box('carpaint', x, y0, s * (w + .02), .08, y1 - y0, .08, .01, tint=tuple(v * .8 for v in tint))
    g.box('carpaint', bx1 - .02, y0, 0, .05, y1 - y0, 2 * w, tint=tint); g.box('rust', (bx0 + bx1) / 2, y1 - .05, 0, bx1 - bx0, .05, 2 * w + .06, tint=tint); g.box('carpaint', bx0 + .03, y0 + .02, w / 2 + .01, .05, y1 - y0 - .1, w - .04, .01, tint=tint); g.add(Geo().box('carpaint', w / 2, 0, 0, w - .03, y1 - y0 - .1, .05, .01, tint=tint), bx0 - .02, y0 + .02, -w, ry=pi * .72)   # 열린 문 한 짝
    # 운전석
    S = [(cb - .1, .62, 2.1), (2.62, .6, 2.12), (2.95, .58, 1.98), (3.18, .56, 1.32), (3.22, .55, .9)]
    for s in (-1, 1):
        g.face('carpaint', orient([(cb - .1, 1.0, s * (w - .04)), (cb - .1, .62, s * (w - .04)), (1.75, .62, s * (w - .04)), (1.85, .86, s * (w - .04)), (2.25, .98, s * (w - .04)), (2.65, .86, s * (w - .04)), (2.75, .6, s * (w - .04)), (3.2, .56, s * (w - .06)), (3.19, 1.24, s * (w - .05)), (cb - .1, 1.3, s * (w - .04))], (0, 0, s)), tint=cab)
        g.quad('carglass', *orient([(1.75, 1.32, s * (w - .07)), (3.06, 1.28, s * (w - .07)), (2.85, 1.95, s * (w - .12)), (1.75, 1.97, s * (w - .12))], (0, 0, s)))
        bar(g, 'carpaint', (3.17, 1.24, s * (w - .07)), (2.88, 1.99, s * (w - .13)), .07, .07, cab); bar(g, 'carpaint', (1.66, 1.28, s * (w - .07)), (1.66, 1.99, s * (w - .12)), .24, .06, cab); bar(g, 'carpaint', (1.5, 1.98, s * (w - .13)), (2.9, 1.98, s * (w - .13)), .07, .08, cab)
        g.box('plastic', 3.05, 1.4, s * (w + .14), .08, .34, .18, .02, tint=DK); g.box('lamp', 3.21, .78, s * .78, .05, .17, .24, .02, tint=(.5, .5, .45))
    g.loft('carpaint', [[(x, y, z) for z in (-w + .12, 0, w - .12)] for x, y in ((cb - .1, 2.02), (2.55, 2.05), (2.88, 1.99))], cab, out=(2, 1, 0)); g.quad('carglass', *orient([(3.18, 1.25, -w + .1), (3.18, 1.25, w - .1), (2.9, 1.97, w - .16), (2.9, 1.97, -w + .16)], (1, .3, 0))); g.box('carpaint', 3.16, .56, 0, .09, .7, 2 * w - .1, .03, tint=cab); g.box('dark', 3.2, .8, 0, .04, .16, 1.1); g.box('plastic', 3.25, .42, 0, .12, .22, 2 * w, .03, tint=(.1, .1, .1)); g.box('carpaint', cb - .1, .62, 0, .05, 1.38, 2 * w - .12, tint=cab); g.box('dark', 2.3, .9, 0, 1.3, .2, 1.6); [g.box('cloth', 1.95, 1.1, s * .45, .5, .5, .6, .08, tint=(.1, .1, .1)) for s in (-1, 1)]
    return g

# ---------- 철도 ----------
def rails(L, tie=.6):
    """궤간 1.435. 길이 L(x 방향), 침목 윗면 .12, 레일 윗면 .30"""
    g = Geo(); n = int(L / tie)
    for i in range(n): g.box('concrete', -L / 2 + (i + .5) * L / n, 0, 0, .26, .13, 2.5, .02, tint=(.72, .7, .66), skip='b')
    for s in (-1, 1): z = s * .7525; g.prism('steel', [(z - .07, .13), (z + .07, .13), (z + .07, .145), (z + .012, .165), (z + .012, .25), (z + .035, .262), (z + .035, .3), (z - .035, .3), (z - .035, .262), (z - .012, .25), (z - .012, .165), (z - .07, .145)], 'x', -L / 2, L / 2, tint=(.33, .24, .18))
    return g
def bogie(g, x, tint=(.13, .12, .12)):
    for s in (-1, 1):
        for a in (-.9, .9):
            z = s * .7525; g.cyl('steel', (x + a, .76, z - s * .05), (x + a, .76, z + s * .065), .46, .45, 18, tint=(.3, .24, .2)); g.cyl('steel', (x + a, .76, z - s * .09), (x + a, .76, z - s * .05), .49, .49, 18, tint=(.42, .36, .32)); g.cyl('rust', (x + a, .76, z + s * .06), (x + a, .76, z + s * .3), .12, .1, 10, tint=tint)
        g.prism('rust', [(-1.25, .78), (-1.1, .62), (-.6, .62), (-.35, .5), (.35, .5), (.6, .62), (1.1, .62), (1.25, .78), (1.1, 1.0), (.5, .92), (-.5, .92), (-1.1, 1.0)], 'z', s * .98, s * 1.1, tint=tint); g.F[-14:] = [[f[0], f[1], f[2] + V(x, 0, 0), f[3], f[4], f[5]] for f in g.F[-14:]]
        for a in (-.2, 0, .2): g.cyl('rust', (x + a, .55, s * 1.04), (x + a, .9, s * 1.04), .07, None, 7, tint=(.2, .17, .15))
    g.box('rust', x, .62, 0, .5, .32, 2.1, .03, tint=tint)
    for a in (-.9, .9): g.cyl('steel', (x + a, .76, -.7), (x + a, .76, .7), .075, None, 8, tint=(.25, .2, .18))
def tankwagon(L=12.4, body='tankred', label=True):
    """유류 화차: 길이 12.4, 탱크 지름 2.5, 전체 높이 약 4.15(레일 밑 .30 포함 아님 → rails 위에 놓을 때 y=.30-.30)"""
    g = Geo(); c = 2.42; r = 1.26; a = L / 2 - .75
    for s in (-1, 1): bar(g, 'rust', (-L / 2 + .1, 1.06, s * .55), (L / 2 - .1, 1.06, s * .55), .14, .24, (.2, .17, .16)); g.box('rust', s * (L / 2 - .12), .9, 0, .2, .36, 2.5, .03, tint=(.24, .2, .18)); [g.cyl('steel', (s * (L / 2 - .02), 1.06, q * .87), (s * (L / 2 + .36), 1.06, q * .87), .09, None, 8, tint=(.2, .18, .17)) or g.cyl('steel', (s * (L / 2 + .36), 1.06, q * .87), (s * (L / 2 + .42), 1.06, q * .87), .21, .2, 14, tint=(.25, .2, .18)) for q in (-1, 1)]; g.box('steel', s * (L / 2 + .15), .95, 0, .4, .2, .16, .03, tint=(.2, .17, .15)); bogie(g, s * (L / 2 - 2.1))
    n = 28; T = np.arange(n + 1) * 2 * pi / n
    sec = [(-a - .34, .0), (-a - .3, .5), (-a - .18, .88), (-a, 1.)] ; sec = [(x, k) for x, k in sec] + [(-x, k) for x, k in sec[::-1]]
    for (xa, ka), (xb, kb) in zip(sec, sec[1:]):   # 탱크: 둘레를 따라 uv
        for i in range(n):
            q = [(xa, c - math.cos(T[i]) * r * ka, math.sin(T[i]) * r * ka), (xa, c - math.cos(T[i + 1]) * r * ka, math.sin(T[i + 1]) * r * ka), (xb, c - math.cos(T[i + 1]) * r * kb, math.sin(T[i + 1]) * r * kb), (xb, c - math.cos(T[i]) * r * kb, math.sin(T[i]) * r * kb)]; u = [(xa, T[i] * r), (xa, T[i + 1] * r), (xb, T[i + 1] * r), (xb, T[i] * r)]
            if ka < .01: q, u = q[1:], u[1:]
            if kb < .01: q, u = q[:3], u[:3]
            nn = np.mean(q, 0) - V(0, c, 0); nn[0] = nn[0] if abs(xa) >= a and abs(xb) >= a and abs(xa + xb) > 2 * a - .01 else 0
            o = orient(q, nn); rev = not np.allclose(o[0], q[0]); g.face('tank', o, tint=(.62, .095, .07), smooth=True); g.F[-1][5] = u[::-1] if rev else u
    for s in (-1, 1):   # 받침·띠
        for x in (-a + .5, a - .5): g.cyl('rust', (x - .05, c, 0), (x + .05, c, 0), r + .018, None, 28, tint=(.28, .05, .04)); g.prism('rust', [(-1.0, 1.1), (1.0, 1.1), (1.05, 1.62), (.8, 1.38), (0, 1.17), (-.8, 1.38), (-1.05, 1.62)], 'x', x - .09 if s > 0 else x + .09, x, tint=(.2, .17, .16))
    # 위 통로·난간·맨홀·사다리
    y = c + r + .1
    for s in (-1, 1): g.box('grate', 0, y, s * .42, L - 2.2, .04, .42, tint=(.45, .42, .4)); [bar(g, 'steel', (x, c + r * .86, s * .62), (x, y + 1.0, s * .66), .045, .045, (.32, .07, .06)) for x in np.linspace(-L / 2 + 1.2, L / 2 - 1.2, 8)]; [bar(g, 'steel', (-L / 2 + 1.2, y + h, s * .66), (L / 2 - 1.2, y + h, s * .66), .035, .035, (.32, .07, .06)) for h in (.5, 1.)]
    g.cyl('steel', (0, c + r - .05, 0), (0, y + .2, 0), .3, .3, 14, tint=(.35, .08, .07)); g.cyl('steel', (0, y + .2, 0), (0, y + .26, 0), .34, .34, 14, tint=(.3, .28, .27))
    for s in (-1, 1): x = s * (L / 2 - 1.05); [bar(g, 'steel', (x + q * .2, 1.1, s * 1.3), (x + q * .2, y + .9, s * .72 if False else s * 1.3), .035, .035, (.4, .38, .36)) for q in (-1, 1)]; [bar(g, 'steel', (x - .2, h, s * 1.3), (x + .2, h, s * 1.3), .025, .025, (.4, .38, .36)) for h in np.arange(1.25, y + .6, .32)]; g.box('grate', x, y, s * 1.0, .6, .04, .8, tint=(.45, .42, .4))
    return g
def flatwagon(L=9.):
    g = Geo()
    for s in (-1, 1): bar(g, 'rust', (-L / 2, 1.05, s * 1.25), (L / 2, 1.05, s * 1.25), .1, .26, (.34, .26, .22)); bogie(g, s * (L / 2 - 1.7)); g.box('steel', s * (L / 2 + .15), .95, 0, .4, .2, .16, .03, tint=(.2, .17, .15)); [g.cyl('steel', (s * L / 2, 1.06, q * .87), (s * (L / 2 + .4), 1.06, q * .87), .1, .2, 10, tint=(.22, .19, .17)) for q in (-1, 1)]
    for s in (-1, 1): g.box('rust', s * (L / 2 - .06), .92, 0, .12, .26, 2.5, tint=(.34, .26, .22))
    n = int(L / .25)
    for i in range(n): g.box('wood', -L / 2 + (i + .5) * L / n, 1.18, 0, L / n - .012, .06, 2.5, tint=tuple([.6 + .25 * math.sin(i * 7.3)] * 3), skip='b')
    return g

# ---------- 나무 ----------
def tile(i): u, v = (i % 4) / 4, 1 - (i // 4 + 1) / 4; e = .004; return u + e, v + e, u + .25 - e, v + .25 - e
def card(g, i, p, up, right, w, h, tint=W1, flip=False, bend=0):
    """밑동 p 에서 up 쪽으로 h, right 쪽 폭 w. bend: 끝이 처짐(두 조각)"""
    u0, v0, u1, v1 = tile(i); u0, u1 = (u1, u0) if flip else (u0, u1); p, up, right = V(*p), V(*up), V(*right)
    if not bend: g.face('veg', [p - right * w / 2, p + right * w / 2, p + right * w / 2 + up * h, p - right * w / 2 + up * h], [(u0, v0), (u1, v0), (u1, v1), (u0, v1)], tint); return
    m = p + up * h * .55; e = m + (up + V(0, -bend, 0)) * h * .45; vm = v0 + (v1 - v0) * .55
    g.face('veg', [p - right * w / 2, p + right * w / 2, m + right * w / 2, m - right * w / 2], [(u0, v0), (u1, v0), (u1, vm), (u0, vm)], tint, True); g.face('veg', [m - right * w / 2, m + right * w / 2, e + right * w / 2, e - right * w / 2], [(u0, vm), (u1, vm), (u1, v1), (u0, v1)], tint, True)
def unit(v): v = V(*v); return v / np.linalg.norm(v)
def tree(seed=0, H=8., lod=0, t=(0, 1)):
    """활엽수: 줄기 + 가지 + 잎 가지 판"""
    R = np.random.default_rng(seed); g = Geo(); N = [7, 5][lod]; r0 = .035 * H ** .9
    P = [V(0, -.15, 0)]; d = unit((R.normal(0, .08), 1, R.normal(0, .08))); tips = []
    for i in range(5): P.append(P[-1] + d * H * .11); d = unit(d + R.normal(0, .09, 3))
    g.tube('bark', P, [r0 * 1.35, r0, r0 * .9, r0 * .8, r0 * .72, r0 * .62], N)
    def limb(p, d, l, r, k):
        q = [p]
        for i in range(3): d = unit(d + R.normal(0, .16, 3) + V(0, .1, 0)); q.append(q[-1] + d * l / 3)
        if lod == 0 or k == 0: g.tube('bark', q, [r, r * .8, r * .62, r * .42], [6, 4, 3][k] if lod == 0 else 3, cap=False)
        if k < 2 - lod:
            for j in range(3): a = R.uniform(0, 2 * pi); s = unit(np.cross(d, (math.cos(a), .3, math.sin(a)))); limb(q[2 if j else 3], unit(d * .8 + s * .8), l * R.uniform(.55, .75), r * .45, k + 1)
        if k >= 1 - lod: tips.extend([(x, d) for x in q[1:]])
    nl = 6
    for i in range(nl): a = i * 2.4 + R.normal(0, .2); b = P[3 + i % 3]; limb(b, unit((math.cos(a), R.uniform(.35, .9), math.sin(a))), H * R.uniform(.24, .36), r0 * .5, 0)
    c = np.mean([x for x, _ in tips], 0); m = {0: 250, 1: 64}[lod]; sz = H * (.155 if lod == 0 else .27)
    for i in range(m):
        x, d = tips[R.integers(len(tips))]; o = unit(x - c + R.normal(0, .5, 3)); up = unit(o + d * .4 + V(0, .25, 0) + R.normal(0, .25, 3)); rt = unit(np.cross(up, R.normal(0, 1, 3))); w = sz * R.uniform(.75, 1.2); dp = min(1, np.linalg.norm(x - c) / (H * .33)); f = (.55 + .45 * dp) * R.uniform(.85, 1.1); card(g, t[i % len(t)], x - up * w * .22 + R.normal(0, .12, 3), up, rt, w, w, (f, f, f), i % 2, .35 if lod == 0 else 0)
    return g
def pine(seed=0, H=9., lod=0, kind=2, low=.28):
    """소나무·전나무: 곧은 줄기 + 층층이 뻗은 가지"""
    R = np.random.default_rng(seed); g = Geo(); r0 = .02 * H + .03; P = [V(R.normal(0, .04) * i * .4, H * i / 6 - .15 * (i == 0), R.normal(0, .04) * i * .4) for i in range(7)]; g.tube('pinebark', P, [r0 * 1.25, r0, r0 * .85, r0 * .7, r0 * .5, r0 * .3, .015], [8, 5][lod], cap=False)
    at = lambda y: V(*[np.interp(y, [p[1] for p in P], [p[k] for p in P]) for k in range(3)]); nw = int([10, 6][lod] * (1 + .5 * (kind == 3)))
    for w in range(nw):
        u = (w + R.uniform(-.2, .2)) / nw; y = H * (low + (1 - low) * u * .97); L = H * ((.27 if kind == 2 else .24) * (1 - u) ** (.55 if kind == 2 else .9) + .05); k = [5, 4][lod]; a0 = R.uniform(0, 6.28)
        for j in range(k):
            a = a0 + j * 2 * pi / k + R.normal(0, .2); up = unit((math.cos(a), (.18 + .7 * u if kind == 2 else -.12 + .6 * u) + R.normal(0, .08), math.sin(a))); rt = unit(np.cross(up, (0, 1, 0))); b = at(y); l = L * R.uniform(.8, 1.15); f = R.uniform(.5, .8)
            if lod == 0 and l > .7: g.tube('pinebark', [b, b + up * l * .6], [r0 * .28 * (1 - u) + .01, .008], 3, cap=False)
            tl = R.normal(0, .25); r2 = unit(rt + V(0, tl, 0)); card(g, kind, b + up * l * .08, up, r2, l * 1.0, l * 1.05, (f * .82, f * .92, f * .62), j % 2, .25)
            if lod == 0: card(g, kind, b + up * l * .3, unit(up + V(0, .5, 0)), unit(np.cross(up, rt)) * .7 + rt * .7, l * .7, l * .75, (f * .74, f * .83, f * .56), j % 2)
    f = .95; [card(g, kind, at(H * .9), (0, 1, 0), (math.cos(a), 0, math.sin(a)), H * .12, H * .13, (f, f, f)) for a in (0, pi / 2)]; return g
def clump(i, w, h, n=2, seed=0, lean=.12):
    """풀·꽃 한 포기: 엇갈린 판"""
    R = np.random.default_rng(seed); g = Geo()
    for k in range(n): a = k * pi / n + R.uniform(-.2, .2); card(g, i, (R.normal(0, w * .07), -.03, R.normal(0, w * .07)), unit((R.normal(0, lean), 1, R.normal(0, lean))), (math.cos(a), 0, math.sin(a)), w, h, W1, k % 2)
    return g
def bush(seed=0, s=1., n=9, t=(0, 1)):
    R = np.random.default_rng(seed); g = Geo()
    for k in range(n): a = k * 2.4; o = R.uniform(.05, .42) * s; up = unit((math.cos(a) * .8, R.uniform(.5, 1.2), math.sin(a) * .8)); f = R.uniform(.65, 1.05); card(g, t[k % len(t)], (math.cos(a) * o * .5, -.1 * s, math.sin(a) * o * .5), up, unit(np.cross(up, (math.cos(a + 1), .2, math.sin(a + 1)))), s * R.uniform(.9, 1.2), s * R.uniform(.9, 1.25), (f, f, f), k % 2, .3)
    return g
