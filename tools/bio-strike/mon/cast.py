"""감염체 14종 본. python cast.py <이름> [draft]"""
from kit import *
from wear import *
CAST = {}
def mon(f): CAST[f.__name__] = f; return f

def bodydisp(m, k=1., around=None):
    """근육·살결 굴곡. around=(P,R): 돌기 뿌리를 부풀려 이어지게"""
    t = cKDTree(around[0]) if around else None
    def f(P, N):
        d = .006 * k * noise(P, 9, 4, m.seed) + .0035 * k * (ridge(P * A(1, .5, 1), 16, 3, m.seed) - .6)
        if t is not None: a, j = t.query(P, k=3); r = around[1][j]; d += (r * .5 * np.exp(-(a / (r * 1.35)) ** 2)).max(1)
        return d
    return f

def crust(P, r=.05, pw=1.):
    t = cKDTree(P); return lambda p, n: np.exp(-(t.query(p)[0] / r) ** 2) * pw

@mon
def virus():
    """인플루엔자: 마른 달리기꾼. 어깨·목·뒤통수에 HA(가는 돌기)·NA(버섯꼴) 숲, 턱에 걸린 덴탈 마스크"""
    m = Mon('virus', 1.74, 11, age='old', muscle=-.25, weight=-.8, tall=.25, extra={'expression/units/caucasian/mouth-open': .9, 'expression/units/caucasian/eyebrows-left-down': 1, 'expression/units/caucasian/eyebrows-right-down': 1, 'expression/units/caucasian/nose-compression': .6})
    J = m.J; hy, hz = J['head'][1], J['head'][2]; m.limb('ulL', 'llL', .93).limb('ulR', 'llR', .93)
    for g in (-1, 1): m.puff((g * .036, hy + .035, hz + .075), .02, -.28).puff((g * .05, hy - .025, hz + .055), .022, -.3)   # 꺼진 눈·볼
    m.ready(); c1 = J['uaR'] + A(.03, .05, -.03); c2 = A(-.045, hy + .07, hz - .05); c3 = A(-.06, J['neck'][1] - .08, -.08)
    def reg(P, N): a = np.exp(-(np.linalg.norm(P - c1, axis=1) / .1) ** 2) + np.exp(-(np.linalg.norm(P - c2, axis=1) / .075) ** 2) * (P[:, 2] < hz + .04) + .8 * np.exp(-(np.linalg.norm((P - c3) / A(1.1, 1.3, 1), axis=1) / .11) ** 2); return clip(a * 1.7 - .25, 0, 1)
    P, N, R = m.scatter(300, reg, .006, .017, seed=1, tries=90); hi, lo = [], []; r = m.r
    for i in range(len(P)):
        na = r.rand() < .2; n = norm(N[i] + A(0, .25, -.1) + r.normal(size=3) * .28); L = R[i] * (2.2 + 2.6 * r.rand()) * (.75 if na else 1); a = (P[i], n, L, R[i] * .5, R[i] * (.72 if na else .36), .2)
        hi.append(spike(*a, 12, 12, i, .5))
        if R[i] > .0105: lo.append(spike(*a, 3, 4, i, .5))
    sk = skin('skin', '#7f7d73', '#62686b', '#46424a', '#222d33', wet=.7, spots='#5b4a42', crust='#7d6c5c').done(); gm = growth('spk', '#857663', '#5f504a', '#1c1517', 'coral_gravel', 6, .7, tip='#a89a80').done()
    sh = shirt(m, fabric('sh', '#5f5a4d', 'rough_linen', 4, '#4a463c', stain='#1f1e17', mud=.45).done(), (1.55, .7), hole=.27, lo=1800, grow=.11); pa = pants(m, fabric('pa', '#353a42', 'denim_fabric', 3, '#2a2d33', mud=.35).done(), (.1, .33), lo=1800, hole=.3, grow=.1)
    bo = boots(m, fabric('bo', '#4c4740', 'brown_leather', 3, '#2f2c27', mud=.12, rough=.7).done(), .1); hair(m, hairmat(), 300, 380, .08, lambda c: np.linalg.norm(c - c2, axis=1) > .06, cards=45)
    # 마스크: 턱 아래로 흘러내려 목에 걸림
    u = np.linspace(-1, 1, 49); w = np.linspace(0, 1, 25); U, W = np.meshgrid(u, w); th = U * 1.15; rx, rz = .068, .075; y0 = J['jaw'][1] - .085; X = np.sin(th) * rx * (1 + .12 * W); Z = J['neck'][2] + .045 + np.cos(th) * rz * (1 + .25 * np.sin(W * 3.1)); Y = y0 - W * .07 * (1 - .45 * np.abs(U) ** 2) + .035 * np.abs(U) ** 1.5 + .0035 * np.sin(W * 18); mv = np.stack([X, Y, Z], -1).reshape(-1, 3); mv += noise(mv, 22, 3)[:, None] * .008
    I = np.arange(mv.shape[0]).reshape(25, 49); q = np.stack([I[:-1, :-1], I[1:, :-1], I[1:, 1:], I[:-1, 1:]], -1).reshape(-1, 4); mk = obj('mask', mv, q); ml = decimate(dup(mk), 110); mod(mk, 'SOLIDIFY', thickness=.002, offset=0); hw = lambda P: {'neck': np.full(len(P), .6), 'jaw': np.full(len(P), .4)}
    m.add('mask', mk, ml, fabric('mk', '#9dabab', 'cotton_jersey', 5, '#8a9492', dirt='#6a5f48', stain='#4a452e', mud=-.5).done(), hw, 'smart', 1.2, False)
    st = []
    for g, e in ((-1, A(-.078, hy + .03, hz - .01)),): a = mv[I[2, 0 if g < 0 else 48]]; t = np.linspace(0, 1, 8)[:, None]; st.append(a * (1 - t) + e * t + np.sin(t * np.pi) * A(-.01, 0, .012))
    m.add('strap', merge([tube(x, .0016, 6) for x in st]), merge([tube(x, .0018, 3) for x in st]), simple('strap', '#9fa39e', .8), lambda P: {'head': sm(y0, hy, P[:, 1]), 'neck': .2}, 'smart', .5, False)
    m.body(sk, 3900, bodydisp(m, 1.2, (P, R)), covered(m, sh, pa, bo), attrs={'crust': lambda q, N: clip(crust(P, .04)(q, N) + .55 * gs(q, A(-.05, hy, hz + .06), .06) + .4 * gs(q, J['haL'], .1) + .4 * gs(q, J['haR'], .1), 0, .95)}); m.eye(eyemat(c='#8f8d78')); m.teeth(simple('teeth', '#6d6450', .35)); m.add('spikes', merge(hi), cull(m, *merge(lo)), gm, None, 'smart', .8, True, 1.5); return m


EXF = lambda o=.5, d=1: {'expression/units/caucasian/mouth-open': o, 'expression/units/caucasian/eyebrows-left-down': d, 'expression/units/caucasian/eyebrows-right-down': d}
def hollow(m, k=1.):
    """꺼진 눈두덩·볼"""
    J = m.J; hy, hz = J['head'][1], J['head'][2]
    for g in (-1, 1): m.puff((g * .036, hy + .035, hz + .075), .02, -.28 * k).puff((g * .05, hy - .025, hz + .055), .022, -.3 * k)
    return m
def gs(P, c, r): return np.exp(-(np.linalg.norm((P - c) / np.asarray(r, float), axis=1)) ** 2)
def basics(m, sk, disp, cov, lo=3900, attrs=None, face=True):
    m.body(sk, lo, disp, covered(m, *cov), attrs=attrs)
    if face: m.eye(eyemat(c='#8f8d78')); m.teeth(simple('teeth', '#6d6450', .35))

@mon
def corona():
    """코로나: 키 크고 마른 몸. 머리를 감싼 둥근 껍질에서 곤봉 돌기 왕관이 사방으로(부채 뼈 8개가 벌어짐), 긴 누더기 외투"""
    m = Mon('corona', 1.95, 21, muscle=-.5, weight=-.75, tall=.7, extra=EXF(.7)); hollow(m); J = m.J; hc = A(0, J['head'][1] + .085, J['head'][2] - .005); m.ready(); r = m.r; sh_hi, sh_lo, hi, lo = [], [], [], []
    # 둥근 막: 눈까지 덮고 입만 남김
    v, f = ico(5); R0 = .128; V = v * A(1, 1., 1.1) * (R0 * (1 + .12 * noise(v, 1.8, 4, 3) + .05 * ridge(v, 4, 3, 1) + .05 * (.4 - worley(v, 6, 3)[0])))[:, None] + hc + A(0, .018, -.006); cut = lambda c: (c[:, 2] > hc[2] + .02) & (c[:, 1] < hc[1] - .062 + .03 * noise(c, 22, 3) + .25 * np.maximum(0, c[:, 0] - .02)) | (c[:, 1] < hc[1] - .115 + .03 * noise(c, 18, 3, 4)); sh_hi = obj('shell', V, f); delfaces(sh_hi, cut(fc(sh_hi))); dropbits(sh_hi, 200); sh_lo = decimate(dup(sh_hi), 420); mod(sh_hi, 'SOLIDIFY', thickness=.008, offset=-1)
    fb = []; 
    for i in range(8): a = i / 8 * TAU; d = norm(A(math.sin(a) * 1.0, math.cos(a) * .85 + .25, -.35)); fb.append((m.bone(f'f{i}', 'head', hc + d * .09), d))
    k = 64; gi = np.arange(k) + .5; ph = np.arccos(1 - 2 * gi / k); th = np.pi * (1 + 5 ** .5) * gi; DR = np.stack([np.sin(ph) * np.cos(th), np.cos(ph), np.sin(ph) * np.sin(th)], 1); own = []
    for i, d in enumerate(DR):
        if d[1] < -.45 or (d[2] > .35 and d[1] < -.12) or r.rand() < .1: continue
        p = hc + A(0, .025, -.012) + d * R0 * .96; L = (.05 + .17 * r.rand() ** 1.3) * (1 + .45 * max(0, d[1])) * (.55 if d[2] > .4 else 1); n = norm(d + r.normal(size=3) * .2); a = (p, n, L, .009 + .004 * r.rand(), .014 + .009 * r.rand(), .3); h = spike(*a, 14, 16, i, .55); tip = p + n * L; q = balls(tip + r.normal(size=(3, 3)) * .011, np.full(3, .015), None, 1, 3); hi += [h, q]; lo += [spike(*a, 5, 4, i, .55), balls(tip[None], [a[4] * 1.35], None, 1, 1)]
    F = np.array([d for _, d in fb]); nb = [b for b, _ in fb]
    def fw(P): d = norm(P - hc) ; c = d @ F.T; j = c.argmax(1); g = sm(R0 * .9, R0 * 1.25, np.linalg.norm(P - hc, axis=1)); return {'head': np.ones(len(P)), **{b: g * (j == i) for i, b in enumerate(nb)}}
    P, N, R, _, _ = cluster(m, lambda P, N: clip(gs(P, J['uaL'] + A(-.02, .05, -.02), .1) + gs(P, J['uaR'] + A(.02, .05, -.02), .1) + gs(P, A(0, J['neck'][1] + .0, -.05), .11) - .25, 0, 1), 90, .006, .013, 2); h2, l2 = [], []
    for i in range(len(P)): a = (P[i], norm(N[i] + A(0, .5, 0) + r.normal(size=3) * .2), R[i] * 5.5, R[i] * .5, R[i] * .95, .15); h2.append(spike(*a, 10, 10, i, .6)); R[i] > .0075 and l2.append(spike(*a, 3, 4, i, .6))
    sk = skin('skin', '#85807a', '#6b6a70', '#4c3f4a', '#332a38', wet=.6, crust='#7b5f58').done(); gm = growth('spk', '#6a4a42', '#4a3532', '#170f0f', 'coral_mud_01', 6, .9, tip='#9c8375', sat=.1, rough=.5).done(); gh = growth('shell', '#6f5f56', '#4d3f3c', '#1f1517', 'rock_pitted_mossy', 5, .5, cells=0, sat=.1, rough=.5).done()
    sh = shirt(m, fabric('sh', '#4b4249', 'terlenka', 4, '#3c363d', stain='#1e1a17').done(), (1.9, 1.8), hole=.34, lo=1500, grow=.08); sr = skirt(m, fabric('sr', '#433b42', 'terlenka', 4, '#35303a', stain='#1e1a17', mud=.5).done(), hem=.2, lo=1700, amp=.3, slit=.5, flare=.42)
    bo = boots(m, fabric('bo', '#2f2b29', 'brown_leather', 3, mud=.12, rough=.6).done(), .1, 700); hair(m, hairmat(c='#3a332c'), 200, 260, .26, lambda c: c[:, 1] < hc[1] - .005, cards=46, down=1.)
    m.add('shell', sh_hi, sh_lo, gh, 'head', 'smart', 1.2, False, 1.4); m.add('crown', merge(hi), cull(m, *merge(lo)), gm, fw); m.add('spk', merge(h2), cull(m, *merge(l2)), gm, None, 'smart', .7)
    basics(m, sk, bodydisp(m, 1, (P, R)), (sh, sr, bo), 3300, {'crust': lambda P_, N: clip(crust(P, .035)(P_, N) + .75 * gs(P_, hc + A(0, .02, .06), .09) + .45 * gs(P_, J['haL'], .12) + .45 * gs(P_, J['haR'], .12), 0, .95)}); m.vh = 2.25; return m

@mon
def adeno():
    """아데노: 작업복 위로 정이십면체 껍질판이 머리·어깨·가슴을 덮고, 꼭짓점마다 끝이 둥근 섬유 가시"""
    m = Mon('adeno', 1.85, 31, age='old', muscle=.35, weight=.05, tall=.2, extra=EXF(.4)); hollow(m); J = m.J; m.ready(); r = m.r; hi, lo, fh, fl, ow, cs = [], [], [], [], [], []
    hc = A(0, J['head'][1] + .08, J['head'][2] - .005); Pc = []
    def cap(c, rad, bone, skip, tw=0., L=.2, sd=0, st=1.):
        h, l, vt, vn = facet(c, rad, tw, st, .85, sd, skip, .035, 3, .05); hi.append(h); lo.append(l); Pc.append(h[0][::60])
        for p, n in zip(vt, vn):
            if skip(n[None])[0] or r.rand() < .1: continue
            n = norm(n + r.normal(size=3) * .16); ln = L * (.35 + .9 * r.rand()); a = (p - n * .01, n, ln, rad * .07, rad * .085, .35); fh.append(spike(*a, 12, 18, len(fh) + sd, .55)); fl.append(spike(*a, 4, 5, len(fl) + sd, .55)); cs.append((c, bone)); k = 7
            for q in range(k): u = q / k * TAU; e = norm(np.cross(n, [math.sin(u), math.cos(u), .3])); fh.append(balls((p + e * rad * .13)[None], [rad * .075 * (.7 + .5 * r.rand())], n[None], .8, 2, .1, q))
    cap(hc, .158, 'head', lambda d: (d[:, 2] > .05) & (d[:, 1] < .12 + .5 * d[:, 0]) | (d[:, 1] < -.55), .3, .2, 1, 1.05); sL, sR = J['uaL'] + A(.0, .02, 0), J['uaR'] + A(0, .025, 0); cap(sL, .125, 'clL', lambda d: (d[:, 1] < -.3) | (d[:, 0] < -.5), .5, .2, 2); cap(sR, .17, 'clR', lambda d: (d[:, 1] < -.35) | (d[:, 0] > .5), .2, .27, 3, 1.1)
    cap(A(.05, J['sp2'][1] + .15, J['sp2'][2] - .06), .16, 'sp2', lambda d: d[:, 2] > .1, .1, .24, 4, 1.2); cap(J['faR'] * .45 + J['haR'] * .55, .08, 'faR', lambda d: d[:, 0] > .6, .7, .13, 5, 1.3); cap(A(-.1, J['sp1'][1] + .05, .07), .085, 'sp1', lambda d: d[:, 2] < 0, .7, .08, 6)
    C = np.array([c for c, _ in cs]); B = [b for _, b in cs]; kd = cKDTree(C); Pc = np.concatenate(Pc)
    def pw(P): j = kd.query(P)[1]; return {b: np.array([B[i] == b for i in j]) * 1. for b in set(B)}
    gm = growth('cap', '#70736a', '#4f534d', '#12150f', 'rock_pitted_mossy', 4, .9, tip='#a19f8a', sat=.1, rough=.6).done(); fm = growth('fib', '#6b6049', '#4c4434', '#14120c', 'bark_willow', 5, .9, tip='#9b8f72', sat=.15).done()
    sk = skin('skin', '#7d786c', '#63675f', '#433f46', '#23302f', wet=.5, crust='#6f7268', ctx='leather_white', csc=6).done(); cm = fabric('ov', '#5a4936', 'terlenka', 3.5, '#4a3e30', stain='#1f1b15', mud=.5).done(); sh = shirt(m, cm, (1.95, 1.3), hem=J['hip'][1] - .0, hole=.33, lo=1600, grow=.09); pa = pants(m, cm, (.09, .12), lo=1700, grow=.1)
    bo = boots(m, fabric('bo', '#3b352c', 'brown_leather', 3, mud=.18, rough=.7).done(), .2); m.add('plates', merge(hi), cull(m, *merge(lo)), gm, pw); m.add('fibre', merge(fh), cull(m, *merge(fl)), fm, pw); basics(m, sk, bodydisp(m, 1), (sh, pa, bo), 2900, {'crust': crust(Pc, .06)}); m.vh = 2.1; return m

@mon
def bacteria():
    """대장균: 막대처럼 부풀고 점액 막에 싸인 몸통, 온몸의 선모(잔털), 허리에서 뻗은 편모 셋으로 돌진"""
    m = Mon('bacteria', 1.75, 41, muscle=.55, weight=.55, extra=EXF(.7)); hollow(m); J = m.J; y0, y1 = J['hip'][1] + .1, J['neck'][1] + .06
    def rod(V): w = m.bw('hip', 'sp1', 'sp2', 'neck') + .5 * m.bw('clL', 'clR'); c = A(0, 0, -.03); d = (V - c) * A(1, 0, 1); L = np.linalg.norm(d, axis=1); t = clip((V[:, 1] - y0) / (y1 - y0), 0, 1); tg = .215 * np.sqrt(clip(1 - (2 * t - 1) ** 6 * .6, .2, 1)); return d * (w * sm(y0 - .15, y0 + .05, V[:, 1]) * clip(tg / np.maximum(L, .05) - 1, -.1, .9) * .85)[:, None]
    m.sculpt(rod); m.puff((0, J['neck'][1] - .02, -.13), .14, .35); m.ready(); r = m.r; tor = lambda P: sm(y0 - .05, y0 + .1, P[:, 1]) * (np.abs(P[:, 0]) < .3)
    P, N, _ = m.scatter(1500, lambda P, N: clip(tor(P) * (N[:, 2] < .35) * (noise(P, 6, 2, 4) > -.15) + .5 * gs(P, J['faL'], .15) + .5 * gs(P, J['faR'], .15), 0, 1), .004, seed=3, tries=12); hi, lo = [], []
    for i in range(len(P)): n = norm(N[i] + r.normal(size=3) * .35 + A(0, -.2, -.2)); L = .025 + .05 * r.rand() ** 2; hi.append(spike(P[i], n, L, .0016, 0, .4, 5, 5, i, .3)); (i % 9 == 0) and lo.append(spike(P[i], n, L * 1.3, .0042, 0, .4, 3, 3, i, .15))
    wf = []; fh, fl = [], []
    for j, (x, y) in enumerate(((.07, y0 + .03), (-.08, y0 + .07), (.0, y0 - .05))):
        p = A(x, y, -.2); t = np.linspace(0, 1, 90); L = 1.35 + .2 * j; path = p + np.stack([x * 2.2 * t + .05 * np.sin(t * 21 + j * 2) * np.minimum(1, t * 4), -.28 * t + .05 * np.cos(t * 21 + j * 2) * np.minimum(1, t * 4), -t * L], 1); rad = .0095 * (1 - t) ** .5 + .0025; wf.append((path, chain(m, 'f' + 'abc'[j], 'hip', path, 5))); fh.append(tube(path, rad * (1 + .12 * np.sin(t * 160)), 10)); fl.append(tube(path[::2], rad[::2] * 1.1, 4)); fh.append(balls(p + r.normal(size=(7, 3)) * .022, .012 + .014 * r.rand(7), None, 1, 3, .2)); fl.append(balls(p[None], [.036], None, 1, 1))
    def fw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _ in wf], 1).argmin(1); o = {'hip': np.ones(len(P))}; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w) in enumerate(wf)]; return o
    sk = skin('skin', '#6f6e5c', '#57584c', '#3d3c35', '#28291f', wet=.95, crust='#5a5a45', ctx='leather_white', csc=5, vk=.7, spots='#47452f').done(); gm = growth('flg', '#5f5943', '#454030', '#12110b', 'bark_willow', 6, .9, tip='#8d8567', sat=.1).done()
    sh = shirt(m, fabric('sh', '#4a4d3f', 'cotton_jersey', 4, '#3b3e33', stain='#1b1d12').done(), (.45, .2), hem=J['hip'][1] + .07, hole=.16, lo=1300, grow=.03, amp=.16, neck=J['neck'][1] - .09); pa = pants(m, fabric('pa', '#4a4335', 'denim_fabric', 3, '#3a362c', mud=.45).done(), (.12, .4), lo=1700); bo = boots(m, fabric('bo', '#2f2a24', 'brown_leather', 3, mud=.15, rough=.65).done(), .12, 800)
    m.add('pili', merge(hi), merge(lo), gm, None, 'smart', .5); m.add('flag', merge(fh), merge(fl), gm, fw, 'smart', .6, False); d0 = bodydisp(m, 1.3); cr = lambda P, N: clip(tor(P) * .75 + .4 * (noise(P, 4, 3, 9) > .1), 0, .8); basics(m, sk, lambda P, N: d0(P, N) + .007 * tor(P) * (worley(P, 22, 3)[0] - .4), (sh, pa, bo), 3900, {'crust': cr}); return m

@mon
def amoeba():
    """아메바: 축 늘어진 거대한 살덩이. 겉에 비치는 액포와 어두운 핵, 흘러내리는 위족, 한쪽 팔이 길게 늘어져 산을 던짐"""
    m = Mon('amoeba', 1.75, 51, muscle=-.5, weight=1., extra={**EXF(.9), 'stomach/stomach-tone-decr': .8}); J = m.J; bel = A(0, J['sp1'][1] - .02, .14)
    m.puff(bel, .22, .5).puff((0, J['sp1'][1] - .14, .15), .17, .42).puff((.16, J['sp1'][1] - .05, -.02), .13, .3).puff((-.17, J['sp1'][1] + .02, -.03), .13, .32); m.limb('faL', 'haL', (1.35, 1.7)).limb('uaL', 'faL', (1.1, 1.35)).limb('ulL', 'llL', 1.12).limb('ulR', 'llR', 1.16).limb('llR', 'ftR', (1.25, 1.35))
    m.V[:] = m.V + (m.bw('faL', 'haL', 'fiL', 'fjL', 'thL') * sm(.0, .4, np.linalg.norm(m.V - J['faL'], axis=1)))[:, None] * A(.03, -.2, .02); m.puff(J['haL'] + A(.03, -.2, .05), .09, .45); J['haL'] = J['haL'] + A(.02, -.17, .02)
    for b in ('fiL', 'fjL', 'thL'): J[b] = J[b] + A(.03, -.2, .02)
    m.puff((0, J['neck'][1] + .03, .06), .1, .3); m.ready(); r = m.r
    P, N, R, hi, lo = cluster(m, lambda P, N: clip(gs(P, bel + A(0, 0, .05), .17) + .8 * gs(P, J['haL'], .13) + .7 * gs(P, A(.07, J['neck'][1] + .05, 0), .1) - .15, 0, 1) * (P[:, 2] > -.06) * (noise(P, 5, 2, 2) > -.1), 70, .014, .06, 1, .8, .45, .1)
    pb = [m.bone('p0', 'sp1', bel), m.bone('p1', 'sp2', (-.12, J['sp2'][1] + .15, -.12))]; pw = lambda P: {'p0': gs(P, bel, .25) > .3, 'p1': gs(P, J['p1'], .25) > .3}
    dh, dl = [], []  # 흘러내리는 점액 줄
    Q, M_, _ = m.scatter(60, lambda P, N: clip(-N[:, 1] * 1.2 + .1, 0, 1) * (P[:, 1] > .35) * (P[:, 1] < 1.45), .02, seed=5)
    for i in range(len(Q)): L = .05 + .17 * r.rand() ** 2; t = np.linspace(0, 1, 22); path = Q[i] + np.outer(t, A(r.normal() * .01, -L, 0)); ra = (.011 * np.exp(-t * 5) + .0016 + .0075 * np.exp(-((t - .92) / .05) ** 2)) * np.sqrt(clip((1.02 - t) * 14, 0, 1)) * (.7 + .6 * r.rand()); dh.append(tube(path, ra, 8)); i % 2 or dl.append(tube(path[[0, 6, 18, 20, 21]], ra[[0, 6, 18, 20, 21]] * 1.2, 3))
    sk = skin('skin', '#6a6755', '#525143', '#37362c', '#24261c', wet=1., crust='#56543f', ctx='leather_white', csc=3.5, vk=.8, grime=.5, spots='#3f3d29').done(); v = Mat('vac', '#615d43', .14); v.paint(v.noise(7, 4, .4, .6), '#4a4a35'); v.paint(v.cell(20, 'F1', 1, .22, .1), '#15160d', .2, .9); v.mult(v.math('SUBTRACT', 1., v.ao(.04, .2, .95)), '#22240f', 1.); v.bump(v.noise(12, 4, 0, 0), .003); vm = v.done()
    sh = shirt(m, fabric('sh', '#55503f', 'cotton_jersey', 4, '#454233', stain='#22260f').done(), (.5, .9), hem=J['sp1'][1] + .09, hole=.24, lo=1500, grow=.05, amp=.16); pa = pants(m, fabric('pa', '#3a3a36', 'terlenka', 3, '#2f302b', mud=.5, stain='#22260f').done(), (.3, .12), lo=1800, grow=.07, waist=J['sp1'][1] + .0); bo = boots(m, fabric('bo', '#35302a', 'brown_leather', 3, mud=.15, rough=.65).done(), .1, 500, side='R')
    m.add('vac', hi, lo, vm, pw); m.add('drip', merge(dh), merge(dl), vm, None, 'smart', .5, False); d0 = bodydisp(m, 1.2, (P, R)); cr = lambda P, N: clip(.55 + noise(P, 3, 3, 6), 0, .75); basics(m, sk, lambda P, N: d0(P, N) + .006 * noise(P * A(1, .4, 1), 14, 2, 5), (sh, pa, bo), 4200, {'crust': cr}); hair(m, hairmat(), 180, 200, .06, lambda c: noise(c, 14, 2) < .05, cards=24); return m

def cocci(m, c1='#6e6246', c2='#4f4633'): return growth('coc', c1, c2, '#120e08', 'rock_pitted_mossy', 5, .9, tip='#93865f', sat=.12, rough=.42, bump=1.6).done()
@mon
def staph():
    """황색포도상구균: 어깨·등·머리를 포도송이 구균이 뒤덮은 거한. 무거운 두 팔로 내려침"""
    m = Mon('staph', 2.0, 61, muscle=1., weight=.55, tall=.4, extra=EXF(.9)); J = m.J; hollow(m, .7); m.limb('faL', 'haL', (1.35, 1.4)).limb('faR', 'haR', (1.5, 1.7)).limb('uaR', 'faR', (1.15, 1.4)).limb('uaL', 'faL', 1.2); m.puff((0, J['neck'][1] - .06, -.14), .26, .5).puff((0, J['sp2'][1] + .1, .06), .24, .25).puff((.2, J['uaL'][1], 0), .15, .3).puff((-.2, J['uaR'][1], 0), .17, .42); m.ready()
    b1, b2_, b3 = A(-.12, J['neck'][1] - .03, -.13), A(.14, J['neck'][1] - .06, -.1), A(0, J['head'][1] + .12, -.05)
    P, N, R, hi, lo = cluster(m, lambda P, N: clip(gs(P, b1, .2) + gs(P, b2_, .17) + 1.1 * gs(P, b3, .1) + gs(P, J['uaR'] + A(-.04, .03, 0), .16) + .8 * gs(P, J['uaL'] + A(.03, .05, 0), .12) + .8 * gs(P, J['faR'] * .5 + J['haR'] * .5, .12) + .5 * gs(P, A(.1, J['hip'][1] + .05, -.1), .12) - .22, 0, 1), 330, .009, .062, 1, .92, .2, .22, lowmin=.016, tries=70)
    # 송이 위에 한 겹 더
    k = np.argsort(-R)[:34]; P2 = P[k] + N[k] * R[k][:, None] * .7 + m.r.normal(size=(len(k), 3)) * .012; R2 = R[k] * (.6 + .3 * m.r.rand(len(k))); h2, l2 = balls(P2, R2, None, 1, 4, .1), balls(P2, R2 * 1.03, None, 1, 2)
    l2 = cull(m, *l2, extra=inballs(P, R * .95)); m.bone('p0', 'sp2', b1); m.bone('p1', 'sp2', b2_); pw = lambda P: {'p0': (gs(P, b1, .22) > .35) * (P[:, 0] < 0), 'p1': (gs(P, b2_, .2) > .35) * (P[:, 0] >= 0), 'head': (gs(P, b3, .14) > .3) * 1.}
    sk = skin('skin', '#787060', '#605a4f', '#463c38', '#2f2a22', wet=.7, crust='#5f5338', ctx='rock_pitted_mossy', csc=5, spots='#665731').done(); cm = cocci(m); pa = pants(m, fabric('pa', '#3c3b38', 'denim_fabric', 3, '#302f2c', mud=.5).done(), (.3, .13), lo=1800, grow=.09); sh = shirt(m, fabric('sh', '#5a5247', 'rough_linen', 4, '#484238', stain='#241d10').done(), (.4, .1), hem=J['hip'][1] + .0, hole=.16, lo=1400, grow=.03, amp=.14); bo = boots(m, fabric('bo', '#39322a', 'brown_leather', 3, mud=.2, rough=.7).done(), .2, 800)
    m.add('coc', merge([hi, h2]), merge([lo, l2]), cm, pw, 'smart', .85); basics(m, sk, bodydisp(m, 1.6, (P, R)), (pa, sh, bo), 3700, {'crust': lambda q, N: clip(crust(P, .07)(q, N) + .9 * gs(q, A(0, J['sp2'][1] + .05, .1), (.24, .3, .2)) * (.75 + .5 * noise(q, 6, 3, 3)), 0, .95)}); m.vh = 2.2; m.fin = dict(q=(64, 46, 58)); return m

@mon
def ministaph():
    """떨어져 나온 구균 덩이: 등에 송이를 지고 허리가 굽은 늙고 마른 어른"""
    m = Mon('ministaph', 1.62, 71, age='old', muscle=.35, weight=-.55, tall=-.1, extra=EXF(1.)); J = m.J; hollow(m, 1.35)
    m.limb('faL', 'haL', 1.12).limb('faR', 'haR', 1.12); m.puff((0, J['neck'][1] - .04, -.11), .17, .4); m.ready(); b1, b3 = A(0, J['neck'][1] - .1, -.14), A(0, J['head'][1] + .1, -.03)
    P, N, R, hi, lo = cluster(m, lambda P, N: clip(1.4 * gs(P, b1, .27) + .75 * gs(P, b3, .085) + .8 * gs(P, J['uaL'], .12) + .5 * gs(P, J['uaR'], .1) - .24, 0, 1) * (1 - .9 * (P[:, 2] > J['head'][2] + .06)), 270, .01, .062, 1, .92, .2, .22, lowmin=.016, tries=70); m.bone('p0', 'sp2', b1); pw = lambda P: {'p0': (gs(P, b1, .24) > .4) * 1., 'head': (gs(P, b3, .15) > .3) * 1.}
    sk = skin('skin', '#787060', '#605a4f', '#463c38', '#2f2a22', wet=.7, crust='#5f5338', ctx='rock_pitted_mossy', csc=5, spots='#665731').done(); cm = cocci(m); pa = pants(m, fabric('pa', '#45423b', 'hessian_230', 3, '#36332d', mud=.3).done(), (.02, .2), lo=1300, grow=.03, hole=.3); sh = shirt(m, fabric('sh', '#4b4a42', 'cotton_jersey', 4, '#3c3b34', stain='#241d10').done(), (.6, .8), hole=.2, lo=1200, grow=.05); m.add('coc', hi, lo, cm, pw, 'smart', .9); bo = boots(m, fabric('bo', '#3a352f', 'brown_leather', 3, '#28241f', mud=.2, rough=.75).done(), .16, lo=600); basics(m, sk, bodydisp(m, 1.5, (P, R)), (pa, sh, bo), 3400, {'crust': crust(P, .07)}); m.fin = dict(q=(60, 42, 54)); return m

@mon
def prion():
    """프리온: 잘못 접힌 단백질. 바짝 마른 몸이 네발로 뛰고, 등뼈를 따라 주름 접힌 베타 병풍판이 솟음"""
    m = Mon('prion', 1.66, 81, age='old', muscle=-.5, weight=-1., extra=EXF(1.)); J = m.J; hollow(m, 1.25); m.limb('faL', 'haL', .9).limb('faR', 'haR', .9); m.ready(); r = m.r; hi, lo = [], []
    def sheet(p, up, side, n, w, L, seed):
        """주름판: 길이 방향으로 지그재그, 옆으로 n 가닥"""
        u, s = norm(A(*up)), norm(A(*side)); s = norm(s - u * (s @ u)); f = np.cross(s, u); rs = np.random.RandomState(seed); W_ = n * w * .5
        for nu, nv, l, H in ((n * 14, 90, hi, 1), (n + 1, 9, lo, 0)):
            U, T = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); sf = (U * .5 + .5) * n; top = L * (1 - .45 * U ** 2) * (1 + .22 * np.sin(sf * 2.1 + seed) + (.12 * np.sign(np.sin(sf * TAU * .5 + seed)) if H else 0)); z = np.abs(((T * 5.5) % 1) - .5) * 2 if H else 0 * T + .5
            pl = .012 * z * (T > .05) + .010 * np.abs(((sf) % 1) - .5) * 2 + .11 * T ** 2 * L / .2 + .03 * (1 - U ** 2); P = p + s * (U * W_ * (1 + .55 * T))[..., None] + u * (T * top - .03)[..., None] + f * (pl - .03)[..., None]; P = P.reshape(-1, 3)
            if H: P = P + f * (.004 * noise(P, 40, 3, seed))[:, None]
            g = lambda i, j: i * nu + j; F = np.array([[g(i, j), g(i, j + 1), g(i + 1, j + 1), g(i + 1, j)] for i in range(nv - 1) for j in range(nu - 1) if not H or noise(P[[g(i, j)]], 28, 2, seed)[0] > -.55]); th = f * .0025; N = len(P); l.append((np.concatenate([P + th, P - th]), np.concatenate([F, F[:, ::-1] + N])) if H else (P, F))
    sp = [(J['neck'][1] + .02, -.03, 3, .12), (J['neck'][1] - .07, -.075, 5, .2), (J['sp2'][1] + .17, -.09, 6, .25), (J['sp2'][1] + .05, -.08, 5, .22), (J['sp1'][1] + .03, -.07, 4, .17), (J['hip'][1] + .06, -.085, 4, .13)]
    for i, (y, z, n, L) in enumerate(sp): a, nn, _, _ = m.tree.find_nearest(b2(A(0, y, -.3)).tolist()); p = t2(A(*a)); sheet(p, (.3 * (-1) ** i, .6, -1), (1, .35 * (-1) ** i, 0), n, .03, L * 1.15, i)
    for g, b, L in ((1, 'faL', .1), (-1, 'faR', .13), (1, 'llL', .09)): sheet(J[b] + A(g * .02, .0, -.035), (g * .5, .2, -1), (.3, 1, 0), 3, .02, L, 9 + g)
    sheet(A(.02, J['head'][1] + .15, J['head'][2] - .03), (.15, 1, -.6), (1, 0, .1), 4, .024, .12, 20)
    gm = growth('beta', '#8b8290', '#665f70', '#1b1720', 'leather_white', 5, .6, tip='#b5adb5', sat=.1, rough=.5).done(); sk = skin('skin', '#85808a', '#68656f', '#494352', '#2b2738', wet=.6, vk=.8, crust='#756d7c', ctx='leather_white', csc=4).done(); pa = pants(m, fabric('pa', '#4a4641', 'hessian_230', 3, '#393631', mud=.3).done(), (.4, .32), lo=1400, hole=.25); sh = shirt(m, fabric('sh', '#57534d', 'cotton_jersey', 4, '#45423d', stain='#26211a').done(), (.25, .15), hem=J['sp1'][1] + .03, hole=.14, lo=1200, amp=.14, neck=J['neck'][1] - .05)
    Pc = np.array([v.mean(0) for v, _ in hi[:30]]); m.add('sheet', merge(hi), merge(lo), gm, None, 'smart', .7, False, 1.5); ribs = lambda P: .007 * np.sin(P[:, 1] * 150 + np.abs(P[:, 0]) * 30) * sm(J['sp1'][1] + .05, J['sp2'][1] + .1, P[:, 1]) * (P[:, 2] < .0) * (np.abs(P[:, 0]) < .17); d0 = bodydisp(m, 1.3); basics(m, sk, lambda P, N: d0(P, N) + ribs(P) + .007 * np.sin(P[:, 1] * 165 + P[:, 0] * 50 + 2 * noise(P, 9, 2, 3)) * sm(J['head'][1] - .03, J['head'][1] + .03, P[:, 1]) * sm(-.06, .05, P[:, 0] + .4 * (P[:, 1] - J['head'][1] - .06)), (pa, sh), 4600, {'crust': crust(Pc, .09)}); hair(m, hairmat(c='#4a4440'), 160, 120, .1, lambda c: noise(c, 12, 2, 4) < -.05, cards=26); m.fin = dict(q=(58, 40, 54)); return m

@mon
def hpylori():
    """헬리코박터: 몸을 감은 나선 몸통, 뒷목에 한쪽으로 몰린 편모 다발, 비틀며 도는 공격"""
    m = Mon('hpylori', 1.8, 91, age='old', muscle=-.6, weight=-.85, tall=.3, extra=EXF(.8)); J = m.J; hollow(m, 1.5)
    # 몸통을 비틂
    def tw(V): t = sm(J['hip'][1] + .05, J['neck'][1], V[:, 1]) * m.bw('sp1', 'sp2', 'hip'); return np.stack([.022 * np.sin(V[:, 1] * 14) * t, 0 * t, .018 * np.cos(V[:, 1] * 14) * t], 1)
    m.sculpt(tw); m.ready(); r = m.r; n = 260; t = np.linspace(0, 1, n); hi, lo = [], []
    def coil(c0, c1, turns, r0, off, a0, rad, bn=None):
        ax = norm(c1 - c0); x = norm(np.cross(ax, A(0, 0, 1))); y = np.cross(ax, x); P = []
        for q in t:
            c = c0 * (1 - q) + c1 * q; a = a0 + q * turns * TAU; d = x * math.cos(a) + y * math.sin(a); h = m.tree.ray_cast(b2(c + d * .5).tolist(), b2(-d).tolist(), .5)[0]; w = min(r0, np.linalg.norm(t2(A(*h)) - c)) if h is not None else r0; P.append(c + d * (w + off))
        P = np.array(P); [P.__setitem__(slice(1, -1), (P[:-2] + P[1:-1] * 2 + P[2:]) / 4) for _ in range(12)]; ra = rad * np.sin(np.pi * clip(t * .94 + .03, 0, 1)) ** .45; hi.append(tube(P, ra * (1 + .07 * np.sin(t * turns * 95) + .28 * noise(P, 9, 4)), 18)); lo.append(tube(P[::max(1, int(n / (turns * 11)))], ra[::max(1, int(n / (turns * 11)))], 6)); return P
    C = [coil(A(0, J['hip'][1] - .02, -.03), A(0, J['neck'][1] + .05, -.01), 4.3, .24, -.004, .6, .036), coil(J['ulR'] + A(-.01, -.2, 0), J['llR'] * .5 + J['ftR'] * .5, 3.4, .085, -.002, 0, .018), coil(J['uaL'] * .6 + J['faL'] * .4, J['haL'], 4, .045, -.002, 1, .014), coil(J['faR'], J['haR'] + A(.0, 0, 0), 3, .042, -.002, 1, .013)]
    wf, fh, fl = [], [], []
    for j in range(4):
        p = A(.03 * (j - 1.5), J['neck'][1] + .05 - .02 * (j % 2), -.075); q = np.linspace(0, 1, 44); L = .75 + .12 * (j % 2); d = A((j - 1.5) * .3, .35 - .1 * j, -1); path = p + np.outer(q * L, d) + np.stack([.035 * np.sin(q * 16 + j * 1.6) * np.minimum(1, q * 4), .035 * np.cos(q * 16 + j * 1.6) * np.minimum(1, q * 4) - .25 * q ** 2, 0 * q], 1); ra = .0115 * (1 - q) ** .5 + .003; wf.append((path, chain(m, 'f' + 'abcd'[j], 'sp2', path, 4))); fh += [tube(path, ra, 9), balls(path[-1:], [.011], None, 1, 2)]; fl.append(tube(path[::2], ra[::2] * 1.15, 3))
    def fw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _ in wf], 1).argmin(1); o = {'sp2': np.ones(len(P))}; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w) in enumerate(wf)]; return o
    sk = skin('skin', '#5e5c52', '#4a4d49', '#35353a', '#1d2526', wet=.55, grime=.95, old=1., crust='#50534d', ctx='tree_bark_03', csc=4).done(); gm = growth('coil', '#62625a', '#45484a', '#0e1110', 'tree_bark_03', 4, .9, tip='#8f8f80', sat=.08, rough=.45).done()
    sh = shirt(m, fabric('sh', '#6a655a', 'rough_linen', 4, '#555148', stain='#1e221a').done(), (.9, 1.5), hole=.2, lo=1300, grow=.06); pa = pants(m, fabric('pa', '#3a3d3f', 'terlenka', 3, '#2e3133', mud=.4).done(), (.1, .5), lo=1500); bo = boots(m, fabric('bo', '#332e28', 'brown_leather', 3, mud=.12, rough=.65).done(), .1, 700)
    m.add('coil', merge(hi), merge(lo), gm, None, 'smart', .9, False); m.add('flag', merge(fh), merge(fl), gm, fw, 'smart', .5, False); basics(m, sk, bodydisp(m, 1.1), (sh, pa, bo), 3500, {'crust': crust(np.concatenate([c[::6] for c in C]), .055)}); hair(m, hairmat(), 240, 260, .09, None, cards=34); return m

@mon
def tb():
    """결핵균: 밀랍 같은 지질 갑옷이 흘러내리다 굳은 거구, 낡은 모직 외투, 밧줄처럼 꼬인 균 다발"""
    m = Mon('tb', 2.0, 101, age='old', muscle=.35, weight=.75, tall=.6, extra=EXF(.8)); J = m.J; hollow(m); m.puff((0, J['neck'][1] - .05, -.1), .17, .25); m.ready(); r = m.r; top = lambda P, N: clip(1.2 * gs(P, A(0, J['neck'][1] + .0, 0), (.3, .16, .2)) + gs(P, A(0, J['head'][1] + .13, -.0), .11) + .5 * gs(P, A(0, J['sp2'][1] + .1, .12), .15) + .8 * gs(P, J['faL'], .13) + .7 * gs(P, J['haR'], .12) - .2, 0, 1)
    P, N, R = m.scatter(110, top, .03, .075, seed=1); hi, lo = [], []
    for i in range(len(P)): n = norm(N[i] + A(0, .25, 0)); a = (P[i] + n * (.006 + .01 * r.rand()), n, R[i], .012 + .008 * r.rand()); hi.append(plate(*a, 12, .22, i, 0, None, -.25)); lo.append(plate(a[0], n, R[i] * 1.02, a[3], 2, .0, i, 0, None, -.25)) if R[i] > .036 else None
    Q, M_, _ = m.scatter(170, lambda P, N: clip(top(P - A(0, .0, 0), N) * 1.5, 0, 1) * (np.abs(N[:, 1]) < .8), .012, seed=2, tries=60)
    for i in range(len(Q)): L = .05 + .17 * r.rand() ** 1.5; w = wander(Q[i], M_[i], m.tree, L, .012, .012, .08, i, (0, -1, 0), .6); q = np.linspace(0, 1, len(w)); ra = (.010 * (1 - q) ** .5 + .004 + .006 * np.exp(-((q - .92) / .1) ** 2)) * (.7 + .7 * r.rand()); hi.append(tube(w, ra, 9)); i % 3 or lo.append(tube(w[np.linspace(0, len(w) - 1, 4).astype(int)], ra[np.linspace(0, len(w) - 1, 4).astype(int)] * 1.25, 3))
    ch, cl_ = [], []  # 밧줄(코드) 다발
    for j, (a, b) in enumerate((('uaR', 'haR'), ('ulL', 'ftL'))):
        for k in range(5): p, q = J[a], J[b]; w = wander(p + A(0, .0, .05), A(0, 0, 1), m.tree, np.linalg.norm(q - p) * 1.0, .015, .008 + .004 * k, .25, j * 10 + k, norm(q - p)); ch.append(tube(w, .0085 * (1 + .25 * np.sin(np.arange(len(w)) * .9 + k)), 8)); k < 3 and cl_.append(tube(w[::5], .012, 3))
    wx = Mat('wax', '#827a68', .4); wx.paint(wx.noise(6, 5, .4, .62, .6), '#5f5a4e'); wx.paint(wx.noise(16, 5, .5, .7), '#9c947f', .28, .6); wx.photo('leather_white', 4, .6, .2, .8); wx.mult(wx.math('SUBTRACT', 1., wx.ao(.05, .15, .95)), '#2b2113', .95); wx.mult(wx.noise(4, 7, .42, .66), '#57503f', .85); q = wx.cell(30, 'DISTANCE_TO_EDGE', 1, .004, .035); wx.mult(wx.math('MULTIPLY', wx.math('SUBTRACT', 1., q), wx.noise(6, 3, .45, .6)), '#1d1810', .9); wx.bump(q, .002); wx.bump(wx.noise(18, 4, 0, 0), .003); gm = wx.done(); cm = growth('cord', '#5f594a', '#433e34', '#181309', 'bark_willow', 4, .4, tip='#8f8771').done()
    sk = skin('skin', '#857b69', '#6b6555', '#4a4440', '#332d26', wet=.5, crust='#6f6757', ctx='leather_white', csc=5).done(); ct = fabric('ct', '#39352f', 'poly_wool_herringbone', 3, '#2d2a26', stain='#1a1712', mud=.45, k=.9).done(); sh = shirt(m, ct, (1.9, 1.3), hole=.38, lo=1500, grow=.07, ease=.026); sr = skirt(m, ct, hem=.42, lo=1300, amp=.2, slit=0., flare=.3, hole=.42, ease=.03); pa = pants(m, fabric('pa', '#2f2d2b', 'terlenka', 3, mud=.45).done(), (.1, .1), lo=1000, grow=.05, hole=0); bo = boots(m, fabric('bo', '#26221e', 'brown_leather', 3, mud=.15, rough=.55).done(), .12, 800)
    m.add('wax', merge(hi), cull(m, *merge(lo)), gm, None, 'smart', .9); m.add('cord', merge(ch), merge(cl_), cm, None, 'smart', .6, False); basics(m, sk, bodydisp(m, 1.4), (sh, sr, pa, bo), 2900, {'crust': crust(P, .075)}); return m

@mon
def candida():
    """칸디다: 흰 솜털 균사가 얼굴까지 덮고, 가지 친 균사 줄이 늘어지며, 등에 포자 주머니가 부풂"""
    m = Mon('candida', 1.8, 111, muscle=-.5, weight=-.5, extra=EXF(.6)); J = m.J; hollow(m, .7); m.puff((0, J['neck'][1] - .03, -.11), .13, .3); m.ready(); r = m.r; hc = A(0, J['head'][1] + .07, J['head'][2]); b1 = A(0, J['sp2'][1] + .18, -.13)
    msk = lambda P, N: clip(1.3 * gs(P, hc, .13) + gs(P, A(0, J['neck'][1], -.04), (.22, .13, .15)) + .7 * gs(P, A(0, J['sp2'][1], .1), .2) + .7 * gs(P, J['faL'], .17) + .5 * gs(P, J['haR'], .15) + .25 * (P[:, 1] < .5) - .1, 0, 1)
    h1, l1 = strands(m, 620, msk, .17, .0032, 3, .014, .7, .005, .1, 5, .1, 2.2, .12); P, N, R, h2, l2 = cluster(m, lambda P, N: clip(1.2 * gs(P, b1, (.17, .22, .12)) * (N[:, 2] < .1) + .8 * gs(P, A(.1, J['neck'][1], -.05), .09) + .45 * gs(P, hc + A(-.05, .04, -.03), .07) - .15, 0, 1), 60, .016, .075, 4, .9, .1, .08, lowmin=.02); P3, N3, R3, h3, _ = cluster(m, msk, 500, .0035, .009, 5, 1, .1, 0, tries=12)
    m.bone('p0', 'sp2', b1); pw = lambda P: {'p0': (gs(P, b1, .2) > .3) * 1.}; wf, fh, fl = [], [], []
    for j, (par, p, L) in enumerate((('head', hc + A(.07, .0, .06), .42), ('head', hc + A(-.075, .0, .05), .36), ('head', hc + A(.0, -.02, -.1), .5), ('faL', J['faL'] * .4 + J['haL'] * .6 + A(0, -.03, 0), .4))):
        q = np.linspace(0, 1, 26); base = p + np.stack([.02 * np.sin(q * 5 + j), -L * q, .012 * np.cos(q * 6)], 1); w = chain(m, 'h' + 'abcd'[j], par, base, 3); wf.append((base, w, par))
        for k in range(16): o = r.normal(size=3) * .02 * A(1, .3, 1); s = .5 + .6 * r.rand(); wv = np.stack([noise(np.outer(q, [3, 1, 2]) + k * 9 + i * 31, 2, 2) for i in range(3)], 1) * .03 * q[:, None]; pa_ = base * A(1, 0, 1) + o * (1 + q[:, None] * .7) + wv + A(0, 1, 0) * (p[1] - L * s * q)[:, None]; ra = .003 * (1 - .6 * q); fh.append(tube(pa_, ra, 5)); fh.append(balls(pa_[r.choice(26, 4)], .004 + .004 * r.rand(4), None, 1, 2)); k < 5 and fl.append(tube(pa_[::6], .0065 * (1 - .5 * q[::6]), 3, False))
    def fw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _, _ in wf], 1).argmin(1); o = {}; [o.update({pr: np.maximum(o.get(pr, 0), 1. * (D2 == j))}) for j, (_, _, pr) in enumerate(wf)]; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w, _) in enumerate(wf)]; return o
    # 솜 같은 막
    v, f = ico(6); V = v * A(.1, .122, .118) * (1 + .3 * noise(v, 2.1, 4, 2) + .2 * (.45 - worley(v, 4.5, 2)[0]) + .05 * ridge(v, 9, 3, 2) + .03 * noise(v, 22, 3, 5))[:, None] + hc + A(.012, .004, 0); mt = obj('mat', V, f); _c = fc(mt); delfaces(mt, (_c[:, 1] < hc[1] - .1 + .09 * noise(_c, 16, 3, 7)) | (_c[:, 2] > hc[2] + .03) & (_c[:, 1] < hc[1] - .03 + .9 * np.maximum(0, -_c[:, 0] - .0) - .6 * np.maximum(0, _c[:, 0]) + .05 * noise(_c, 20, 3, 8))); dropbits(mt, 100); ml = decimate(dup(mt), 800); mod(mt, 'SOLIDIFY', thickness=.006, offset=-1)
    gm = growth('hyp', '#847e70', '#5f5a50', '#1d1a16', 'curly_teddy_natural', 5, .35, tip='#a9a28f', sat=.1, rough=.95, bump=2).done(); sm_ = growth('sac', '#8d7f66', '#6e5f50', '#1e1712', 'coral_gravel', 5, .6, tip='#bdae8c', sat=.15, rough=.55, cells=45).done(); sk = skin('skin', '#85807a', '#6b6862', '#4b4549', '#37313a', wet=.4, crust='#9a937f', ctx='curly_teddy_natural', csc=5).done()
    sh = shirt(m, fabric('sh', '#5b4a44', 'hessian_230', 3, '#493d38', stain='#241f19').done(), (1.7, 1.2), hole=.25, lo=1500, grow=.1); sr = skirt(m, fabric('sr', '#47423d', 'rough_linen', 4, '#383430', mud=.5).done(), hem=.42, lo=1100, amp=.2, flare=.25); bo = boots(m, fabric('bo', '#35302a', 'brown_leather', 3, mud=.12, rough=.7).done(), .09, 600)
    m.add('mat', mt, ml, gm, 'head', 'smart', 1.2, False, 1.4); m.add('hyph', merge([h1, h3]), l1, gm, None, 'smart', .6, False); m.add('sac', h2, l2, sm_, pw); m.add('hang', merge(fh), merge(fl), gm, fw, 'smart', .6, False); basics(m, sk, bodydisp(m, 1, (P, R)), (sh, sr, bo), 3200, {'crust': lambda P, N: clip(msk(P, N) * 1.1, 0, .9)}); m.fin = dict(getattr(m, 'fin', None) or {}, q=(53, 33, 47)); return m

@mon
def strep():
    """연쇄상구균: 염주처럼 이어진 구균 사슬이 목에서 몸통을 감고 두 팔 끝에서 채찍처럼 늘어짐. 부은 목"""
    m = Mon('strep', 1.8, 121, age='old', muscle=.1, weight=-.25, extra=EXF(1.)); J = m.J; hollow(m); m.puff((0, J['neck'][1] + .04, .05), .075, .6); m.ready(); r = m.r; hi, lo = [], []
    def beads(path, rad, lvl=1):
        s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; n = max(2, int(s[-1] / (rad * 1.45))); u = np.linspace(0, s[-1], n); P = np.stack([np.interp(u, s, path[:, i]) for i in range(3)], 1); R = rad * (.62 + .62 * r.rand(n) ** 1.5); P = P + r.normal(size=P.shape) * rad * .16; T = norm(np.gradient(P, axis=0)); return P, R, balls(P, R, T, .94, 3, .2, int(r.rand() * 99)), balls(P, R * 1.06, T, .9, lvl)
    PP = []; 
    for j in range(9):  # 몸을 감는 사슬
        c = A(0, J['neck'][1] + .03, 0) + A(.07 * math.sin(j * 2.4), 0, .07 * math.cos(j * 2.4)); a, nn, _, _ = m.tree.find_nearest(b2(c).tolist()); w = wander(t2(A(*a)), t2(A(*nn)), m.tree, .5 + .35 * r.rand(), .02, .014, .32, j + 5, (math.sin(j * 2.4), -.7, math.cos(j * 2.4)), .12); P, R, h, l = beads(w, .0135 + .008 * r.rand()); hi.append(h); lo.append(cull(m, *l)); PP.append(P)
    for s, a, b in (('R', 'uaR', 'haR'), ('L', 'faL', 'haL')):
        for k in range(2): w = wander(J[a] + A(0, .04, .03 - .05 * k), A(0, 1, 0), m.tree, np.linalg.norm(J[b] - J[a]) * 1.1, .02, .014, .2, k + 40, norm(J[b] - J[a])); P, R, h, l = beads(w, .016); hi.append(h); lo.append(cull(m, *l)); PP.append(P)
    P0, N0, R0, h0, l0 = cluster(m, lambda P, N: clip(1.2 * gs(P, A(0, J['neck'][1] + .05, .06), .07) + .6 * gs(P, A(.06, J['head'][1] + .1, 0), .07) - .2, 0, 1), 45, .008, .026, 3, 1, .2, .08); PP.append(P0); wf, fh, fl = [], [], []
    for j, (par, p, L) in enumerate((('haR', J['haR'] * .7 + J['faR'] * .3 + A(0, -.02, 0), .85), ('haL', J['haL'] + A(0, -.02, 0), .6), ('sp2', A(-.09, J['sp2'][1] + .2, -.11), .7))): q = np.linspace(0, 1, 30); path = p + np.stack([.02 * np.sin(q * 4 + j), -L * q * .97, -.06 * q * (1 if j < 2 else 2)], 1); wf.append((path, chain(m, 'c' + 'abc'[j], par, path, 5), par)); P, R, h, l = beads(path, .024 - .004 * j); fh.append(h); fl.append(l)
    def fw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _, _ in wf], 1).argmin(1); o = {pr: 1. * (D2 == j) for j, (_, _, pr) in enumerate(wf)}; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w, _) in enumerate(wf)]; return o
    cm = growth('bead', '#6c625a', '#4c4340', '#110c0a', 'rock_pitted_mossy', 5, .9, tip='#978a7c', sat=.1, rough=.32, bump=1.4).done(); sk = skin('skin', '#877a6c', '#6e655c', '#553f40', '#3a2b2a', wet=.6, crust='#5f5148', ctx='rock_pitted_mossy', csc=5, spots='#57453f').done()
    sh = shirt(m, fabric('sh', '#4e4f45', 'cotton_jersey', 4, '#3f4038', stain='#221a14').done(), (1.5, .9), hole=.3, lo=1500, grow=.1); pa = pants(m, fabric('pa', '#3e3a36', 'denim_fabric', 3, '#312e2b', mud=.4).done(), (.1, .22), lo=1500); bo = boots(m, fabric('bo', '#39342d', 'brown_leather', 3, mud=.12, rough=.7).done(), .1, 700)
    m.add('bead', merge(hi + [h0]), merge(lo + [l0]), cm, None, 'smart', .7); m.add('whip', merge(fh), merge(fl), cm, fw, 'smart', .7, False); basics(m, sk, bodydisp(m, 1), (sh, pa, bo), 3400, {'crust': crust(np.concatenate(PP), .032)}); hair(m, hairmat(c='#33291f'), 260, 280, .07, None, cards=36); m.fin = dict(q=(64, 46, 58)); return m

@mon
def phage():
    """변이 파지: 각진 머리, 수축하는 꼬리집, 팔다리가 꼬여 굳은 여섯 다리. 해진 천이 목 둘레에 걸림"""
    m = Mon('phage', 1.75, 131); r = m.r; m.J, m.par = {}, {}; m.H = m.H; m.bone('hip', None, (0, .84, 0)); m.bone('sp1', 'hip', (0, .98, 0)); m.bone('sp2', 'sp1', (0, 1.2, 0)); paths = []; lh, ll, kh, kl, bh, bl = [], [], [], [], [], []
    for i in range(6):
        a = math.radians(30 + 60 * i); d = A(math.sin(a), 0, math.cos(a)); s = A(d[2], 0, -d[0]); pa_, pb, pc = d * .12 + A(0, .84, 0), d * (.5 + .03 * (i % 2)) + A(0, 1.1 + .05 * (i % 3 == 1), 0), d * .8 + A(0, .012, 0); m.bone(f'A{i}', 'hip', pa_); m.bone(f'B{i}', f'A{i}', pb); m.bone(f'C{i}', f'B{i}', pc)
        t = np.linspace(0, 1, 34)[:, None]; u = np.concatenate([pa_ * (1 - t) + pb * t + A(0, .05, 0) * np.sin(t * np.pi), (pb * (1 - t) + pc * t + d * .07 * np.sin(t * np.pi))[1:]]); [u.__setitem__(slice(1, -1), (u[:-2] + 2 * u[1:-1] + u[2:]) / 4) for _ in range(4)]; paths.append(u); q = np.linspace(0, 1, len(u)); mus = .034 + .026 * np.exp(-((q - .22) / .13) ** 2) + .022 * np.exp(-((q - .62) / .1) ** 2) - .030 * sm(.66, .97, q); mus = np.maximum(mus, .006)
        for k in range(3): ph = k * TAU / 3 + i; off = (s * np.cos(q * 9 + ph)[:, None] + A(0, 1, 0) * np.sin(q * 9 + ph)[:, None]) * (mus * .62)[:, None]; lh.append(tube(u + off, mus * (.72 if k else .9) * (1 + .1 * noise(u * 1. + k, 20, 2, i)), 16))
        j = np.r_[0:len(u):3, len(u) - 1]; ll.append(tube(u[j], mus[j] * 1.42, 11)); n = norm(d + A(0, .9, 0)); e = (u[33] + n * .035, n, .075, .022); kh.append(plate(*e, 14, .3, i, 0, None, -.5)); kl.append(plate(e[0], n, .078, .022, 2, 0, i, 0, None, -.5))
        e = (pc + A(0, .17, 0) - d * .012, norm(A(0, -1, 0) + d * .09), .172, .0135); kh.append(spike(*e, 0, .15, 12, 10, i, .1)); kl.append(spike(*e, 0, .15, 8, 6, i, .1))
        for w0 in (.33, .46, .7): 
            if r.rand() < .45: continue
            c = (np.abs(q - w0) < .05); Pw = u[c]; bh.append(tube(Pw, mus[c] * (1.5 + .12 * np.sin(np.arange(c.sum()) * 2.1)), 20)); bl.append(tube(Pw[[0, len(Pw) // 2, -1]], mus[c][[0, len(Pw) // 2, -1]] * 1.55, 7, False))
    h, l, vt, vn = facet((0, 1.47, 0), .235, .2, 1.28, .88, 9, None, .03, 4, .05); ch, cl_ = [h], [l]
    y = np.linspace(.86, 1.21, 120); ax = np.stack([0 * y, y, 0 * y], 1); ch.append(tube(ax, .072 + .014 * np.abs(np.sin((y - .86) * 62)) + .01 * sm(1.12, 1.2, y), 40)); cl_.append(tube(ax[::5], (.072 + .014 * np.abs(np.sin((y - .86) * 62)))[::5], 14, False)); up = A(0, 1, 0)
    for yy, R, th in ((.845, .165, .035), (1.19, .135, .018)): ch.append(plate((0, yy, 0), up, R, th, 12, 0, 1, 6)); cl_.append(plate((0, yy, 0), up, R, th, 2, 0, 1, 6))
    # 목: 꼬리집에서 머리 아래 비탈까지 벌어지며 감싸는 주름진 목과, 머리 모서리를 붙드는 힘줄 여섯
    ny = np.linspace(1.13, 1.325, 46); nr = .092 + .02 * sm(1.14, 1.2, ny) + .05 * sm(1.19, 1.3, ny) + .004 * np.sin((ny - 1.13) * 150); ch.append(tube(np.stack([0 * ny, ny, 0 * ny], 1), nr, 40)); cl_.append(tube(np.stack([0 * ny, ny, 0 * ny], 1)[::9], nr[::9], 12, False))
    for i in range(9):
        a = math.radians(40 * i + 22 + 9 * math.sin(i * 2.3)); d = A(math.sin(a), 0, math.cos(a)); q = np.linspace(0, 1, 16)[:, None]; hi_ = .15 + .04 * math.sin(i * 1.7); u = d * (.1 + .075 * sm(0, .85, q) - .012 * np.sin(q * np.pi)) + A(0, 1.16, 0) + A(0, hi_, 0) * q; w = .024 * (1 - .75 * q[:, 0]) + .003 * np.sin(q[:, 0] * 14 + i); ch.append(tube(u, w, 12)); cl_.append(tube(u[::5], w[::5] * 1.05, 5, False))
    for i in range(6): a = math.radians(60 * i); d = A(math.sin(a), -1.2, math.cos(a)); e = (A(math.sin(a) * .12, .83, math.cos(a) * .12), norm(d), .13, .014); ch.append(spike(*e, 0, .2, 9, 8, i)); cl_.append(spike(*e, 0, .2, 3, 3, i))
    e = ((0, .84, 0), (0, -1, 0), .34, .03); ch.append(spike(*e, 0, 0, 14, 10, 3, .1)); cl_.append(spike(*e, 0, 0, 5, 3, 3, .1)); al = np.concatenate(paths); kd = cKDTree(al); nn = len(paths[0])
    def lw(P): j = kd.query(P)[1]; L, k = j // nn, (j % nn) / (nn - 1); o = {}; [o.update({f'A{i}': (L == i) * 1., f'B{i}': (L == i) * sm(.44, .56, k), f'C{i}': (L == i) * sm(.96, 1, k) * .5}) for i in range(6)]; return o
    bwt = lambda P: {'hip': np.ones(len(P)), 'sp1': sm(.9, 1.0, P[:, 1]), 'sp2': sm(1.08, 1.2, P[:, 1])}; fh, fl, wf = [], [], []
    for j, a in enumerate((.5, 2.3, 4.1)):  # 목에 걸린 해진 천
        d = A(math.sin(a), 0, math.cos(a)); s = A(d[2], 0, -d[0]); base = np.linspace(0, 1, 12)[:, None] * A(0, -.5, 0) + d * (.15 + .07 * np.sin(np.linspace(0, 1, 12) * 2))[:, None] + A(0, 1.22, 0); w = chain(m, 'h' + 'abc'[j], 'sp2', base, 2); wf.append((base, w))
        for (nu, nv), out in (((60, 90), fh), ((9, 14), fl)):
            U, T = np.meshgrid(np.linspace(-1, 1, nu), np.linspace(0, 1, nv)); wd = .15 * (1 - .35 * T) * (1 + .15 * np.sin(T * 9 + j)); ln = .5 * (1 - .35 * np.abs(U) ** 2 - .12 * np.sin(U * 9 + j * 3)); P = A(0, 1.2, 0) + d * (.1 + .16 * np.sin(np.minimum(T * 3, 1.3)) - .03 * T + .018 * np.sin(U * 7 + T * 3 + j) * T)[..., None] + s * (U * wd)[..., None] - A(0, 1, 0) * (T * ln)[..., None]; P = P.reshape(-1, 3); F = [[i * nu + k, i * nu + k + 1, (i + 1) * nu + k + 1, (i + 1) * nu + k] for i in range(nv - 1) for k in range(nu - 1)]; out.append((P, np.array(F)))
    def fw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _ in wf], 1).argmin(1); o = {'sp2': np.ones(len(P))}; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w) in enumerate(wf)]; return o
    m.bn = list(m.par); sk = skin('skin', '#6a665b', '#54575a', '#3c3840', '#20282f', wet=.8, spots='#3f3e42', grime=.9).done(); gm = growth('cap', '#6a7178', '#4a5158', '#101418', 'rock_pitted_mossy', 4, .9, tip='#a3a8a6', sat=.1, rough=.5).done(); km = growth('knee', '#5b584f', '#3f3d39', '#100f0d', 'tree_bark_03', 4, .8, tip='#94907f', sat=.1, rough=.55).done(); cm = fabric('ban', '#8b8472', 'hessian_230', 4, '#6f6857', stain='#2a271d', mud=.5).done()
    m.add('leg', merge(lh), merge(ll), sk, lw, 'smart', 1., False); m.add('kn', merge(kh), merge(kl), km, lw, 'smart', .7, False); bh and m.add('ban', merge(bh), merge(bl), cm, lw, 'smart', .8, False); m.add('cap', merge(ch), merge(cl_), gm, bwt, 'smart', 1.1, False); m.add('rag', merge(fh), merge(fl), cm, fw, 'smart', .8, False); m.vh = 2.0; m.fin = dict(q=(58, 40, 52)); return m

@mon
def boss():
    """페이션트 제로: 모든 병원체가 한 몸에. 가슴 속 호박빛 핵을 갈비 같은 가시 네 개가 감싸고, 등에서 굵은 촉수 넷"""
    m = Mon('boss', 2.15, 141, muscle=1., weight=.35, tall=1., extra=EXF(1.)); J = m.J; hollow(m, 1.1); m.limb('faL', 'haL', (1.3, 1.55)).limb('faR', 'haR', (1.6, 2.1)).limb('uaR', 'faR', (1.3, 1.6)).limb('uaL', 'faL', 1.2).limb('llL', 'ftL', 1.15).limb('llR', 'ftR', 1.15).limb('haR', 'fiR', 1.35); m.puff((0, J['neck'][1] - .08, -.16), .3, .62).puff((-.22, J['neck'][1] - .06, -.05), .18, .5).puff((.2, J['neck'][1] - .07, -.04), .16, .35).puff((0, J['sp1'][1], .03), .2, .18); co = A(0, J['sp2'][1] + .09, .0); m.ready(); r = m.r
    h_ = m.tree.ray_cast(b2(co + A(0, 0, .6)).tolist(), b2(A(0, 0, -1)).tolist(), 1.)[0]; co = t2(A(*h_)) - A(0, 0, .015); m.bone('core', 'sp2', co); ch, cl_ = balls(co[None], [.075], None, 1, 5, .12), balls(co[None], [.078], None, 1, 3)
    a = np.linspace(0, TAU, 60)[:-1]; rg = np.stack([.1 * np.cos(a) * (1 + .1 * np.sin(a * 5)), .115 * np.sin(a) * (1 + .1 * np.cos(a * 4)), .005 + 0 * a], 1) + co; rh = [balls(rg[i] + r.normal(size=(5, 3)) * .012, .014 + .018 * r.rand(5), None, 1, 3, .2, i) for i in range(0, 59, 2)]; rl = [balls(rg[::7], np.full(9, .034), None, 1, 1)]
    gh, gl, own = [], [], []
    for i, an in enumerate((.6, 2.5, 3.8, 5.6)):
        d = A(math.cos(an), math.sin(an), 0); p = co + d * A(.105, .12, 0) + A(0, 0, .02); b = m.bone(f'f{i}', 'sp2', p); own.append((p - d * .05 + A(0, 0, .06), b))
        for k in range(3): q = norm(A(0, 0, 1) - d * (.55 + .2 * k) + r.normal(size=3) * .12); sd = np.cross(d, [0, 0, 1]); e = (p + sd * .035 * (k - 1), q, .15 - .02 * k, .019); gh.append(spike(*e, 0, .3, 12, 14, i * 3 + k, .12)); gl.append(spike(*e, 0, .3, 5, 4, i * 3 + k, .12))
    ok = cKDTree(np.array([o for o, _ in own])); gw = lambda P: (lambda j: {b: (j == i) * 1. for i, (_, b) in enumerate(own)})(ok.query(P)[1])
    # 왼어깨·등: 구균 송이 / 오른어깨: 각진 껍질 / 머리: 왕관 / 등: 촉수
    P, N, R, kh, kl = cluster(m, lambda P, N: clip(gs(P, J['uaL'] + A(-.02, .04, -.02), .15) + .9 * gs(P, A(.1, J['neck'][1] - .08, -.17), .16) + .7 * gs(P, J['faL'] * .4 + J['haL'] * .6, .1) + .5 * gs(P, J['ulL'] + A(.08, -.05, 0), .1) - .22, 0, 1), 190, .01, .075, 1, .95, .15, .1, lowmin=.017, tries=60)
    fh, fl, sh_, sl_, cs = [], [], [], [], []
    for c, rad, b, skip, sd, st in ((J['uaR'] + A(-.01, .03, 0), .2, 'clR', lambda d: (d[:, 1] < -.35) | (d[:, 0] > .5), 1, 1.1), (A(-.13, J['neck'][1] - .1, -.16), .17, 'sp2', lambda d: d[:, 2] > .2, 2, 1.2), (J['faR'] * .5 + J['haR'] * .5, .125, 'faR', lambda d: d[:, 0] > .45, 3, 1.5), (J['llR'] + A(0, .02, .03), .1, 'llR', lambda d: d[:, 2] < .1, 4, 1.3)):
        h, l, vt, vn = facet(c, rad, sd, st, .85, sd, skip, .035, 3, .05); fh.append(h); fl.append(l); cs.append((c, b))
        for p, n in zip(vt, vn):
            if skip(n[None])[0] or r.rand() < .2: continue
            e = (p - n * .01, norm(n + r.normal(size=3) * .2), rad * (.5 + 1.0 * r.rand()), rad * .085, rad * .02, .35); sh_.append(spike(*e, 12, 16, len(sh_), .2)); sl_.append(spike(*e, 4, 4, len(sl_), .2)); cs.append((p, b))
    hc = A(0, J['head'][1] + .1, J['head'][2] - .02); wh, wl = [], []
    for i in range(54):
        d = norm(r.normal(size=3) + A(0, .55, -.35)); 
        if d[1] < -.25 or (d[2] > .3 and d[1] < .35): continue
        h0 = m.tree.ray_cast(b2(hc + d * .4).tolist(), b2(-d).tolist(), .5)[0]
        if h0 is None: continue
        e = (t2(A(*h0)) - d * .01, norm(d + r.normal(size=3) * .15), .06 + .16 * r.rand() ** 1.5, .012 + .006 * r.rand(), .014 + .012 * r.rand(), .3); wh.append(spike(*e, 12, 14, i, .5)); wl.append(spike(*e, 5, 4, i, .5)); wl.append(balls((e[0] + e[1] * e[2])[None], [e[4] * 1.3], None, 1, 1)); cs.append((e[0] + d * .05, 'head'))
    ck = cKDTree(np.array([c for c, _ in cs])); cb = np.array([b for _, b in cs]); cw = lambda P: (lambda j: {b: (cb[j] == b) * 1. for b in set(cb.tolist())})(ck.query(P)[1]); wf, th, tl = [], [], []
    for j, (x, y, d, L) in enumerate(((.1, .06, (.75, .55, -.8), .85), (-.12, .1, (-.8, .7, -.7), .95), (.13, -.16, (.9, -.05, -.8), .75), (-.11, -.14, (-.9, .05, -.85), .7))):
        h0 = m.tree.ray_cast(b2(A(x, J['sp2'][1] + y, -.6)).tolist(), b2(A(0, 0, 1)).tolist(), 1.)[0]; p = t2(A(*h0)); t = np.linspace(0, 1, 70); d = norm(A(*d)); path = p + np.outer(t * L, d) + np.stack([.05 * np.sin(t * 7 + j), -.32 * t ** 2.2 + .03 * np.sin(t * 9), .05 * np.cos(t * 6 + j) * t], 1); ra = .042 * (1 - t) ** .75 + .005; wf.append((path, chain(m, 't' + 'abcd'[j], 'sp2', path, 4))); th.append(tube(path, ra * (1 + .1 * np.sin(t * 110)), 16)); tl.append(tube(path[::6], ra[::6] * 1.06, 6)); k = r.choice(70, 46); q = norm(r.normal(size=(46, 3))); th.append(balls(path[k] + q * ra[k][:, None] * .9, ra[k] * (.25 + .35 * r.rand(46)), q, .8, 2, .1, j))
    def tw(P): D2 = np.stack([cKDTree(q).query(P)[0] for q, _ in wf], 1).argmin(1); o = {'sp2': np.ones(len(P))}; [o.update({b: v * (D2 == j) for b, v in w(P).items()}) for j, (_, w) in enumerate(wf)]; return o
    yh, yl = strands(m, 420, lambda P, N: clip(.8 * gs(P, J['haL'], .2) + .8 * gs(P, A(0, J['neck'][1], .06), .16) + .6 * gs(P, J['llL'], .2) + .7 * gs(P, A(.1, J['sp1'][1], .1), .17) - .12, 0, 1), .2, .004, 3, .015, .6, .005, .1, 5, .12, 2.2, .1)
    cr = crust(np.concatenate([P, np.array([c for c, _ in cs]), rg]), .08); sk = skin('skin', '#75695f', '#57504e', '#3f3538', '#241f24', wet=.8, vk=.9, crust='#5d4b40', ctx='rock_pitted_mossy', csc=4, spots='#5d4a33').done()
    cm = growth('coc', '#655b45', '#4a4234', '#110d08', 'rock_pitted_mossy', 5, .9, tip='#8b8062', sat=.1, rough=.42, bump=1.5).done(); sm_ = growth('shl', '#5f5c55', '#413f3c', '#0f0e0c', 'rock_pitted_mossy', 4, .95, tip='#96907f', sat=.1, rough=.5).done(); wm = growth('crw', '#584640', '#3e312e', '#120c0b', 'coral_mud_01', 6, .9, tip='#877266', sat=.1, rough=.5).done(); tm = growth('ten', '#5a5048', '#3d3633', '#0f0c0b', 'eucalyptus_bark', 3, .8, tip='#8b7e70', sat=.1, rough=.4).done(); hm = growth('hyp', '#9a9382', '#777063', '#26221b', 'curly_teddy_natural', 5, .6, sat=.1, rough=.9).done()
    em = Mat('core', '#4a2208', .3); q = em.cell(38, 'DISTANCE_TO_EDGE', 1, .005, .1); em.mult(em.math('SUBTRACT', 1., q), '#1a0c04', .9); em.bump(q, .004); mx = em.n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; em.L(q, mx.inputs[0]); mx.inputs[6].default_value = (.16, .03, .002, 1); mx.inputs[7].default_value = (1., .36, .05, 1); em.E = mx.outputs[2]; em = em.done()
    gc = fabric('gown', '#7b7f78', 'rough_linen', 4, '#62645d', stain='#231f16', mud=.6).done(); sr = skirt(m, gc, hem=.5, lo=1900, amp=.28, slit=.35, flare=.22, hole=.3, top=J['sp1'][1] + .05); pa = pants(m, fabric('pa', '#3b3c3a', 'terlenka', 3, '#2f302e', mud=.5).done(), (.42, .3), lo=1500, grow=.05, hole=.3)
    m.add('core', ch, cl_, em, 'core', 'smart', 1.4, False); m.add('ring', merge(rh), merge(rl), cm, 'sp2', 'smart', .9); m.add('cage', merge(gh), merge(gl), sm_, gw, 'smart', 1., False); m.add('coc', kh, kl, cm); m.add('shell', merge(fh), cull(m, *merge(fl)), sm_, cw); m.add('fib', merge(sh_), merge(sl_), sm_, cw); m.add('crown', merge(wh), merge(wl), wm, cw); m.add('ten', merge(th), merge(tl), tm, tw, 'smart', .9, False); m.add('hyp', yh, yl, hm, None, 'smart', .5, False)
    basics(m, sk, bodydisp(m, 1.6, (P, R)), (sr, pa), 6500, {'crust': cr}); hair(m, hairmat(c='#2c2722'), 120, 200, .12, lambda c: noise(c, 12, 2, 4) < .1, cards=36); m.vh = 2.75; m.fin = dict(size=2048, nsize=1536, osize=768, far=3000, mid=8000, emit=True); return m

if __name__ == '__main__':
    n = sys.argv[1]; t = time.time(); reset(); m = CAST[n](); print(f'[{n}] build {time.time() - t:.0f}s', {p['n']: (len(tris(p['hi'])), len(tris(p['lo']))) for p in m.parts}); T = OUT + n + '/'; os.makedirs(T, exist_ok=True)
    if 'draft' in sys.argv: shots(T + 'hi.jpg', [p['hi'] for p in m.parts], getattr(m, 'vh', m.h), spp=24); print('shot', f'{time.time() - t:.0f}s')
    else:
        m.finish(**getattr(m, 'fin', {})); shots(T + 'low.jpg', [m.low], getattr(m, 'vh', m.h), spp=32); print('done', f'{time.time() - t:.0f}s')
