"""함께 쓰는 재질과 옷본"""
from kit import *

# ---------------------------------------------------------------- 재질
def skin(name, c='#827d70', c2='#686660', bruise='#45414a', vein='#2f3a3c', moss=None, wet=.5, sc=1., vk=.55, grime=.6, spots=None, crust=None, ctx='coral_mud_01', csc=4., old=.55):
    m = Mat(name, c, .62); m.paint(m.noise(3.2 * sc, 4, .42, .62), c2); m.paint(m.noise(7 * sc, 5, .55, .72, .6), bruise, None, .55)
    # 핏줄: 가는 능선
    n = m.noise(6.5 * sc, 2, 0, 0, 1.2); r = m.math('ABSOLUTE', m.math('SUBTRACT', n, .5)); v = m.math('SUBTRACT', 1., m.ramp(r, .004, .022)); v = m.math('MULTIPLY', v, m.noise(2.6, 2, .45, .6)); m.paint(v, vein, None, vk); m.bump(v, .0016)
    if spots: q = m.math('SUBTRACT', 1., m.cell(34 * sc, 'F1', 1, .12, .3)); q = m.math('MULTIPLY', q, m.noise(4, 2, .5, .62)); m.paint(q, spots, .45, .8); m.bump(q, .002)
    m.photo('brown_leather', 6, .7, .1, 1., 1, .2); m.bump(m.noise(60, 4, 0, 0), .0011); m.bump(m.noise(14, 4, 0, 0), .004)
    if crust:
        q = m.at('crust'); q = m.ramp(m.math('ADD', q, m.math('MULTIPLY', m.math('SUBTRACT', m.noise(15, 5, 0, 0), .5), 1.1)), .32, .62); m.paint(m.ramp(m.at('crust'), .05, .6), '#4b3a3a', None, .55); m.photo(ctx, csc, .95, .35, 1.6, q, .7, crust); m.bump(m.math('MULTIPLY', q, m.noise(22, 4, 0, 0)), .012)
        e = m.math('MULTIPLY', m.ramp(q, .02, .3), m.math('SUBTRACT', 1., m.ramp(q, .4, .9))); m.mult(e, '#2b2022', .7); m.paint(e, None, .25)
    if old:   # 잔주름과 깊은 그늘
        for f, w, a in ((15, .03, .0022), (34, .045, .0012)): r = m.math('ABSOLUTE', m.math('SUBTRACT', m.noise(f * sc, 2, 0, 0, 1.6), .5)); q = m.math('SUBTRACT', 1., m.ramp(r, .0, w)); m.mult(q, '#4a4038', .6 * old); m.bump(m.math('SUBTRACT', 1., q), a * old)
        m.mult(m.math('SUBTRACT', 1., m.ao(.06, .5, .98)), '#2e2823', .75 * old)
    if moss: m.photo('lichen_rock', 2.5, .9, .4, 1.2, m.math('MULTIPLY', m.noise(4, 5, .52, .6), .9), .8, moss)
    m.paint(m.noise(9, 5, .5, .7), None, .32, wet); m.mult(m.math('SUBTRACT', 1., m.ao(.05, .35, .95)), '#3c352c', grime); m.mult(m.noise(5, 6, .42, .68), '#7d725f', grime); m.mult(m.noise(13, 8, .48, .75, .4, .7), '#6b6152', grime); return m
def fabric(name, col, tx='rough_linen', sc=4., col2=None, dirt='#4a4234', mud=.35, stain=None, wear=.1, rough=.9, sat=.25, k=.8):
    m = Mat(name, col, rough)
    if col2: m.paint(m.noise(1.3, 3, .3, .7), col2, None, .8)
    m.photo(tx, sc, k, sat, .45, 1., .25); e = m.math('SUBTRACT', 1., m.ao(.03, .2, .8, True)); m.paint(m.math('MULTIPLY', e, m.noise(30, 3, .35, .6)), '#a79f90', None, wear * .7)
    m.mult(m.noise(2.3, 9, .25, .85, .3, .72), dirt, .6); m.mult(m.noise(19, 8, .5, .78, .3, .72), '#4a4337', .5)
    if stain: q = m.noise(3.7, 5, .55, .62, .8); m.paint(q, stain, .66, .85)
    h = m.math('ADD', m.height(), m.math('MULTIPLY', m.noise(8, 5, 0, 0), .35)); m.paint(m.math('SUBTRACT', 1., m.ramp(h, mud * .55, mud * 1.5 + .2)), '#3b3226', .85, .85)
    m.mult(m.math('SUBTRACT', 1., m.ao(.05, .2, .9)), '#39332a', .85); m.bump(m.noise(26, 5, 0, 0), .003); return m
def growth(name, c, c2, deep='#2a241c', tx='coral_mud_01', sc=4., wet=.4, k=.8, tip=None, cells=0., rough=.7, sat=.3, bump=1.):
    m = Mat(name, c, rough); m.paint(m.noise(8, 5, .4, .64, .5), c2); m.photo(tx, sc, k, sat, bump, 1., .5)
    if tip: e = m.math('SUBTRACT', 1., m.ao(.02, .25, .85, True)); m.paint(e, tip, None, .7)
    if cells: q = m.cell(cells, 'DISTANCE_TO_EDGE', 1, .01, .09); m.mult(m.math('SUBTRACT', 1., q), deep, .8); m.bump(q, .003)
    m.bump(m.noise(40, 5, 0, 0), .002); m.mult(m.math('SUBTRACT', 1., m.ao(.03, .15, .9)), deep, .95); m.paint(m.noise(12, 4, .5, .64), None, .28, wet); return m
def simple(name, c, rough=.4, **k): return Mat(name, c, rough).done()
def eyemat(name='eye', c='#b9b39a', iris='#2b2c26'):
    m = Mat(name, c, .18); m.mult(m.noise(90, 4, .5, .62), '#7a5f4a', .6); m.mult(m.math('SUBTRACT', 1., m.ao(.02, .2, .9)), '#2a211a', 1.); return m.done()

# ---------------------------------------------------------------- 옷본
def armt(m, P):
    """(왼·오 팔 쪽 정도, 어깨 0 - 팔꿈치 1 - 손목 2)"""
    w = m.near(P); ix = lambda *b: sum(w[:, mh.BONES.index(x + s)] for x in b for s in 'LR'); a = ix('ua', 'fa', 'ha', 'fi', 'fj', 'th'); t = np.zeros(len(P))
    for s, g in (('L', 1), ('R', -1)):
        k = P[:, 0] * g > 0; u, f, h = m.J['ua' + s], m.J['fa' + s], m.J['ha' + s]; t1 = (P - u) @ (f - u) / ((f - u) @ (f - u)); t2_ = (P - f) @ (h - f) / ((h - f) @ (h - f)); t = np.where(k, np.where(t2_ > 0, 1 + t2_, np.minimum(t1, 1)), t)
    return a, t
def rag(P, d, amp=.1, f=9., seed=0):
    """단 끝을 들쭉날쭉. d=끝까지 남은 거리(m)"""
    n = noise(P * A(1, .35, 1), f, 3, seed); return d < amp * (n * 1.1 + .25) + amp * .5 * np.maximum(0, noise(P * A(1, .1, 1), f * 2.3, 2, seed + 3))
def holes(P, k=.3, f=5., seed=0, stretch=.5):
    n = noise(P * A(1, stretch, 1), f, 3, seed + 11); return n > k
def shirt(m, mat, sleeve=1.1, hem=None, neck=None, lo=1700, ease=.014, grow=.07, hole=.34, amp=.1, name='shirt', seed=0, side=None, **k):
    hem = m.J['hip'][1] - .02 if hem is None else hem; neck = m.J['neck'][1] + .0 if neck is None else neck; sl = sleeve if isinstance(sleeve, (tuple, list)) else (sleeve, sleeve)
    def d(P): a, t = armt(m, P); L = np.linalg.norm(m.J['faL'] - m.J['uaL']); e = np.where(P[:, 0] > 0, sl[0], sl[1]); arm = a > .5; return np.where(arm, (e - t) * L, 9), np.where(arm, 9, P[:, 1] - hem), np.where(arm, 9, neck - P[:, 1] + np.abs(P[:, 0]) * .25)
    def keep(P): x, y, z = d(P); return (np.minimum(np.minimum(x, y), z) > -.03) & (P[:, 1] > hem - .05)
    def tear(P): x, y, z = d(P); return rag(P, np.minimum(x, y), amp, 9, m.seed + seed) | rag(P, z + .02, amp * .3, 14, seed + 5) | (holes(P, hole, 5, m.seed + seed) & ~((P[:, 2] > m.J['sp2'][2] - .02) & (P[:, 1] > m.J['sp1'][1] + .06) & (np.abs(P[:, 0]) < .24)) if hole else False)
    def pin(P): return sm(m.J['clL'][1] - .03, m.J['clL'][1] + .05, P[:, 1]) * .5
    return m.cloth(name, mat, keep, lo, ease, tear=tear, grow=grow, pin=pin, **k)
def pants(m, mat, leg=.1, lo=1900, ease=.014, grow=.07, hole=.36, amp=.12, name='pants', waist=None, seed=3, **k):
    """leg: 바짓단 높이(m) 또는 (왼, 오)"""
    lg = leg if isinstance(leg, (tuple, list)) else (leg, leg); waist = m.J['sp1'][1] + .03 if waist is None else waist
    lim = lambda P: np.where(P[:, 0] > 0, lg[0], lg[1])
    def keep(P): a, _ = armt(m, P); return (P[:, 1] < waist) & (P[:, 1] > lim(P) - .05) & (a < .3)
    def tear(P): return rag(P, P[:, 1] - lim(P), amp, 9, m.seed + seed) | (holes(P, hole, 5.5, m.seed + seed) & (P[:, 1] < m.J['ulL'][1] - .1) if hole else False)
    def pin(P): return sm(waist - .09, waist - .03, P[:, 1])
    def ea(P): return ease * (1 + .9 * sm(m.J['llL'][1], lim(P).min(), P[:, 1]))
    return m.cloth(name, mat, keep, lo, ea, tear=tear, grow=grow, pin=pin, **k)
def covered(m, *parts, d=.03):
    """옷 아래 살(지워도 되는 면): 바깥으로 쏜 선이 옷에 맞고, 옷 가장자리에서 떨어진 곳"""
    T = [bvh(o) for o in parts]; t = m.tree
    def f(P):
        r = np.zeros(len(P), bool); rr = np.random.RandomState(1).normal(size=(5, 3)) * .28
        for i, p in enumerate(b2(P)):
            a, n, _, _ = t.find_nearest(p); n = A(*n); q = p + n * .0
            r[i] = all(any(x.ray_cast((q - n * .012).tolist(), norm(n + e).tolist(), d + .03)[0] is not None for x in T) for e in rr)
        return r
    return f
def cull(m, v, f, *trees, eps=.004, extra=None):
    """안쪽에 묻힌 면 지우기"""
    if not len(f): return v, f
    b = np.zeros(len(v), bool)
    for t in (m.tree, *trees): b |= inside(t, v, eps)
    if extra is not None: b |= extra(v[:, :3])
    k = ~b[f].all(1); f = f[k]; u, i = np.unique(f, return_inverse=True); return v[u], i.reshape(f.shape)
def inballs(P, R, k=.93):
    t = cKDTree(P); rm = R.max()
    def f(v):
        o = np.zeros(len(v), bool)
        for i, l in enumerate(t.query_ball_point(v, rm)):
            if l: d = np.linalg.norm(P[l] - v[i], axis=1); o[i] = (d < R[l] * k).any()
        return o
    return f
def boots(m, mat, top=.26, lo=900, name='boots', seed=0, sole=.022, side='LR'):
    """신발: 발을 볼록하게 감싸 다듬고 밑창·끈을 붙임"""
    hi, lw = [], []
    for s in side:
        g = 1 if s == 'L' else -1; i = m.H['body']; w = m.H['W'][i]; v = m.V[i]; ix = mh.BONES.index; k = (v[:, 0] * g > 0) & ((w[:, ix('ft' + s)] + w[:, ix('to' + s)] > .3) | (v[:, 1] < top)) & (v[:, 1] < top); v = v[k]; an = m.J['ft' + s]
        b = bmesh.new()
        for sec in (v[v[:, 1] < .075], v[(v[:, 1] > .035) & (v[:, 2] < an[2] + .075)], *([v[v[:, 1] > .06]] if top > .1 else [])):  # 발등·발목·목
            if len(sec) < 8: continue
            vs = [b.verts.new(q) for q in b2(sec + norm(sec - sec.mean(0)) * A(.007, .004, .009)).tolist()]; r = bmesh.ops.convex_hull(b, input=vs); bmesh.ops.delete(b, geom=[x for x in vs if x.is_valid and not x.link_faces], context='VERTS')
        me = D.meshes.new(name + s); b.to_mesh(me); b.free(); o = D.objects.new(name + s, me); S().collection.objects.link(o); mod(o, 'REMESH', mode='VOXEL', voxel_size=.006, use_smooth_shade=True); laplace(o, 14, .6); p, n = co(o), nrm(o); p = p + n * .004; p[:, 1] = np.where(p[:, 1] < sole, np.maximum(p[:, 1], 0) * .2, p[:, 1]); p[:, 1] = np.maximum(p[:, 1], 0); setco(o, p); l = dup(o); decimate(l, lo // len(side)); lw.append(l)
        mod(o, 'SUBSURF', levels=1); p, n = co(o), nrm(o); fl = (1 - np.abs(n[:, 1])) ; gr = np.exp(-((p[:, 1] - sole - .004) / .0025) ** 2) * fl; cr = ridge(p * A(1, 1, 2.2), 13, 3, seed) * np.exp(-((p[:, 2] - an[2] - .1) / .05) ** 2); setco(o, p + n * (.003 * noise(p, 14, 4, seed) + .004 * cr - .005 * gr + .004 * sm(sole, sole - .006, p[:, 1]) * fl)[:, None]); hi.append(o)
        if top > .1:
            tr = bvh(o)
            for j in range(6):
                y = .055 + j * (top - .07) / 6; z0 = an[2] + .1 - j * .012; P = []
                for u in np.linspace(-1, 1, 9): q = A(an[0] + u * .032, y + .008 * abs(u) + .03, z0 + .03); a, nn, _, _ = tr.find_nearest(b2(q).tolist()); P.append(t2(A(*a)) + t2(A(*nn)) * .002)
                hi.append(obj('lace', *tube(P, .0028, 6)))
    h = join(hi, name); m.add(name, h, join(lw, name + '_lo'), mat, None, 'smart', 1., False); return h
def hair(m, mat, lo=420, n=420, L=.11, keep=None, th=.006, seed=0, name='hair', down=.5, cards=70):
    """엉겨 붙은 머리카락: 고해상은 가닥 다발, 저해상은 얇은 껍질"""
    hc = m.J['head']; F = m.H['F']['body']; c = m.V[F].mean(1); w = m.near(c)[:, mh.BONES.index('head')]; top = hc[1]; fz = m.V[m.H['body'], 2].max() if False else hc[2] + .075
    sc = (w > .7) & (c[:, 1] > top + .055 + (c[:, 2] - hc[2]) * .55 + .03 * sm(0, .06, c[:, 2] - hc[2])) | (w > .6) & (c[:, 2] < hc[2] - .02) & (c[:, 1] > top + .01); k = sc & (keep(c) if keep else True); k &= noise(c, 11, 2, seed) < .33
    LT = []; o = obj(name, m.V, F[k]); delete_loose(o); dropbits(o, 12); laplace(o, 4, .5); p, nn = co(o), nrm(o); setco(o, p + nn * th); l = dup(o); setco(l, co(l) + nrm(l) * .004); decimate(l, lo); r = np.random.RandomState(seed); T = []; i = r.choice(len(p), n)
    for j in i:
        P = [p[j] + nn[j] * .003]; d = norm(norm(A(p[j][0], 0, p[j][2] - hc[2])) * .6 + A(0, -down, -.25) + r.normal(size=3) * .22); ln = L * (.5 + .7 * r.rand())
        for q in range(7):
            d = norm(d + A(0, -.12 * down, 0) + r.normal(size=3) * .1); x = P[-1] + d * ln / 7; a, nm, _, ds = m.tree.find_nearest(b2(x).tolist()); a = t2(A(*a)); nm = t2(A(*nm)); g = (x - a) @ nm; x = a + nm * (th + .004 + .004 * r.rand()) if g < th + .002 or g < .02 else x; P.append(x)
        if len(LT) < cards: LT.append(tube(np.array(P)[[0, 3, 5, 7]], [.008, .0075, .005, .0008], 3, False))
        T.append(tube(P, np.linspace(.0036, .0008, 8) * (.6 + .9 * r.rand()), 5))
    mod(o, 'SUBSURF', levels=2); h = join([o, obj('st', *merge(T))], name); l = join([l, obj('stl', *merge(LT))], name + '_lo'); m.add(name, h, l, mat, 'head', 'smart', 1.3, False, 1.5); return h
def hairmat(name='hair', c='#2c2620', c2='#15120f'):
    m = Mat(name, c, .55); m.paint(m.noise(30, 4, .4, .6), c2); m.mult(m.math('SUBTRACT', 1., m.ao(.012, .3, .95)), '#1a1613', .9); m.paint(m.noise(6, 4, .52, .66), '#6b6250', .85, .5); return m.done()

# ---------------------------------------------------------------- 무리·줄기·사슬
def cluster(m, mask, n, r0, r1, seed=0, sq=.9, sink=.25, rough=.12, big=.04, src='body', lowmin=0., tries=40):
    """(P, N, R, 고해상, 저해상)"""
    P, N, R = m.scatter(n, mask, r0, r1, src, tries, seed); hi = balls(P, R, N, sq, 4 if r1 > .05 else 3, rough, seed, sink); Q = P - N * (sink * R)[:, None]; ib = inballs(Q, R); lo = []
    for lv, k in ((2, R > big), (1, (R <= big) & (R > lowmin))):
        if k.any(): lo.append(balls(P[k], R[k] * (1.03 if lv == 2 else 1.1), N[k], sq, lv, rough if lv == 2 else 0, seed, sink))
    l = merge(lo); return P, N, R, hi, cull(m, *l, extra=ib)
def chain(m, name, par, path, k):
    """길을 따라 뼈 k 개. 이름 x<갈래>_<i>. 가중치 함수 반환"""
    path = np.asarray(path); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; s /= s[-1]; B = []
    for i in range(k): B.append(m.bone(f'x{name}_{i}', par if not i else B[-1], [np.interp(i / k, s, path[:, j]) for j in range(3)]))
    kd = cKDTree(path)
    def w(P):
        t = s[kd.query(P)[1]] * k; o = {}
        for i, b in enumerate(B): o[b] = clip(t - i + .5, 0, 1) if i else np.ones(len(P))
        return o
    return w
def facet(c, r, tw=0., st=1., k=.8, seed=0, skip=None, bump=.02, lv=3, groove=.035):
    """유기물처럼 둥글린 이십면체 껍질 (고해상, 저해상). skip(방향)=True 인 면은 뚫림"""
    c = A(*c); a = tw; M = np.array([[math.cos(a), 0, math.sin(a)], [0, 1, 0], [-math.sin(a), 0, math.cos(a)]]); v0, f0 = ico(1); FN = norm(np.array([v0[t].mean(0) for t in f0])) @ M.T; out = []
    for n, H in ((6, 1), (lv, 0)):
        v, f = ico(n); q = np.sort(v @ FN.T, axis=1); ra = (1 - k) + k * .83 / q[:, -1]; e = q[:, -1] - q[:, -2]; ra = ra + .03 * noise(v, 1.7, 2, seed)
        if H: ra = ra - groove * (1 - sm(0, .045, e)) + .03 * (1 - sm(.03, .12, e)) * sm(.02, .05, e) + bump * (.45 - worley(v, 9, seed)[0]) * sm(.04, .1, e) + .02 * noise(v, 6, 4, seed)
        V = v * ra[:, None] * r * A(1, st, 1) + c
        if skip is not None: d = norm(v[f].mean(1)); g = skip(d + (.12 * np.stack([noise(d, 5, 3, seed + i) for i in range(3)], 1) if H or 1 else 0)); f = f[~g]; u = np.unique(f); mp = np.full(len(V), -1); mp[u] = np.arange(len(u)); V = V[u]; f = mp[f]
        out.append((V, f))
    return out[0], out[1], v0 @ M.T * A(1, st, 1) * r * 1.02 + c, norm(v0 @ M.T)
def strands(m, n, mask, L, r, seed=0, step=.016, turn=.5, hug=.004, grav=0., seg=6, lowfrac=.3, lowr=1.3, beads=0., side=3):
    """겉면을 덮는 균사 줄기"""
    P, N, _ = m.scatter(n, mask, .008, seed=seed); hi, lo = [], []; rs = np.random.RandomState(seed)
    for i in range(len(P)):
        ln = L * (.5 + rs.rand()); w = wander(P[i], N[i], m.tree, ln, step, hug, turn, seed * 1000 + i, None, grav); rr = r * (.6 + .8 * rs.rand()); rad = rr * np.linspace(1, .35, len(w)); hi.append(tube(w, rad, seg))
        if beads: j = rs.choice(len(w), max(1, int(len(w) * beads))); hi.append(balls(w[j], rr * (1.5 + 1.6 * rs.rand(len(j))), None, 1, 2))
        if i < n * lowfrac: q = w[::4]; lo.append(tube(q, lowr * rr * np.linspace(1, .4, len(q)), side, False))
    return merge(hi), merge(lo)
def skirt(m, mat, top=None, hem=.35, lo=1500, ease=.02, grow=.06, amp=.16, hole=.38, name='skirt', slit=None, seed=7, flare=.25, **k):
    top = m.J['sp1'][1] + .04 if top is None else top
    def keep(P): return (P[:, 1] < top) & (P[:, 1] > hem - .06)
    def tear(P):
        t = rag(P, P[:, 1] - hem, amp, 7, m.seed + seed) | (holes(P, hole, 4.5, m.seed + seed) & (P[:, 1] < top - .15) if hole else False)
        if slit is not None: a = np.arctan2(P[:, 0], P[:, 2]); t |= (np.abs(a - slit) < .05 + .12 * sm(top - .1, hem, P[:, 1])) & (P[:, 1] < top - .1)
        return t
    def fl(P): c = A(0, 0, m.J['ulL'][2]); d = (P - c) * A(1, 0, 1); return d * (flare * sm(top, hem, P[:, 1]))[:, None]
    return m.cloth(name, mat, keep, lo, ease, tear=tear, grow=grow, flare=fl, pin=lambda P: sm(top - .08, top - .02, P[:, 1]), src='helper-skirt', smooth=2, **k)
