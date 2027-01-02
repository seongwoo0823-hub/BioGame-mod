# 옷 만들기: python garments.py <이름> → out/men/g_<이름>.npz (총 든 자세에서 천 시뮬레이션 → 기본 자세로 되돌림)
import sys, time, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh, body, numpy as np, lib, bpy
from mathutils.bvhtree import BVHTree
from mathutils import Vector
OUT = 'C:/Unreal/StrikeBake/out/men/'
BI = body.BI
def rot(ax, deg):
    a = np.array(ax, float); a /= np.linalg.norm(a); t = np.radians(deg); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]]); return np.eye(3) + np.sin(t) * K + (1 - np.cos(t)) * K @ K
def fk(P, rots):  # rots: 뼈 → 세계 회전(기본 0), 없으면 부모를 따름
    R = []; T = []
    for i, n in enumerate(body.NAMES):
        p = body.PAR[i]; base = R[p] if p >= 0 else np.eye(3); r = rots.get(n); R.append(r @ base if r is not None else base); T.append(P[i] if p < 0 else T[p] + R[p] @ (P[i] - P[p]))
    return np.array(R), np.array(T)
def skinM(P, rots, W):
    R, T = fk(P, rots); M = np.zeros((len(R), 3, 4)); M[:, :, :3] = R; M[:, :, 3] = T - np.einsum('nij,nj->ni', R, P); return np.einsum('vn,nij->vij', W, M)
def lbs(V, M): return np.einsum('vij,vj->vi', M[:, :, :3], V) + M[:, :, 3]
def unlbs(V, M): return np.linalg.solve(M[:, :, :3], (V - M[:, :, 3])[:, :, None])[:, :, 0]
def gunpose(k=1.0):
    r = {}
    for s, g in (('L', 1), ('R', -1)):
        up = np.array([g * .70, -.72, 0]); r['ua' + s] = rot((1, 0, 0), -38 * k) @ rot((0, 0, 1), -g * 16 * k); r['la' + s] = rot((1, .15 * g, 0), -26 * k) @ rot((0, 1, 0), -g * 12 * k)
        r['ul' + s] = rot((1, 0, 0), -24 * k) ; r['ll' + s] = rot((1, 0, 0), 42 * k); r['ft' + s] = rot((1, 0, 0), -18 * k)
    return r
def stretch(V, W, P, g, l, names):
    R = np.array([np.eye(3)] * len(body.NAMES)); K = [body.NAMES.index(n) for n in names]
    for i in K:
        c = [j for j, p in enumerate(body.PAR) if p == i and body.NAMES[j][0] not in 'timg' or p == i and body.NAMES[j].startswith('to')]; c = c or [i]; d = P[c[0]] - P[i]
        if np.linalg.norm(d) < 1e-6: d = P[i] - P[body.PAR[i]]
        d = d / np.linalg.norm(d); R[i] = np.eye(3) * g + (l - g) * np.outer(d, d)
    T = []
    for i, p in enumerate(body.PAR): T.append(P[i] if p < 0 else T[p] + R[p] @ (P[i] - P[p]))
    M = np.zeros((len(R), 3, 4)); M[:, :, :3] = R; M[:, :, 3] = np.array(T) - np.einsum('nij,nj->ni', R, P); return lbs(V, np.einsum('vn,nij->vij', W, M))
def tights(part='helper-tights'):
    v, W, P = body.build(); fs = [mh.F[i] for i in mh.G[part]]; u = np.array(sorted({i for a in fs for i in a})); m = {k: i for i, k in enumerate(u)}
    return v[u], [[m[i] for i in a] for a in fs], W[u], P, v, W
def grp(w, names): return w[:, [BI[a + s] for a in names for s in 'LR']].sum(1)
def sstep(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
# 이름: (부위, 몸통 두께, 팔다리 두께, 늘림, 뻣뻣함, 밑단 y 보정)
KIND = {
    'shirt': dict(part='top', tor=.007, limb=.010, fore=.011, grow=.02, long=1.24, bend=.06),
    'field': dict(part='top', tor=.012, limb=.015, fore=.016, grow=.03, long=1.26, bend=.12),
    'hazt': dict(part='top', tor=.014, limb=.020, fore=.022, grow=.02, long=1.20, bend=.9),
    'smock': dict(part='top', tor=.014, limb=.017, fore=.017, grow=.03, long=1.22, bend=.3),
    'cargo': dict(part='leg', tor=.011, limb=.016, fore=.025, grow=.03, long=1.19, bend=.10),
    'slim': dict(part='leg', tor=.008, limb=.009, fore=.013, grow=.02, long=1.15, bend=.06),
    'hazp': dict(part='leg', tor=.015, limb=.023, fore=.030, grow=.02, long=1.15, bend=.9),
    'skirtf': dict(part='skirt', limb=.02, fore=.02, tor=.02, grow=.03, long=1, bend=.15, hem=-.135),
    'skirts': dict(part='skirt', limb=.02, fore=.02, tor=.016, grow=.03, long=1, bend=.15, hem=-.155),
}
def fields(part, P):
    """옷감 조각을 나누는 곡선: 꼭짓점 → 부호 있는 거리(m). 0 이 솔기"""
    yh = P[BI['hip'], 1]
    if part == 'top':
        ax = lambda y: np.interp(y, [yh - .2, yh, yh + .2, yh + .45, yh + .6], [-.012, -.012, .0, -.01, -.005]); a, e = P[BI['uaL']], P[BI['laL']]; d = np.array([.985, .17, 0])
        sl = lambda X: (np.abs(X) * [1, 0, 0] + X * [0, 1, 1] - a) @ d + .004   # 어깨 솔기: 팔에 비스듬한 평면
        return [('sleeve', sl, None), ('side', lambda X: X[:, 2] - ax(X[:, 1]), lambda X: sl(X) < .002)]
    if part == 'skirt': return [('side', lambda X: X[:, 2] + .012, None), ('mid', lambda X: X[:, 0], lambda X: X[:, 2] > 0)]
    def z(X): u = np.zeros(len(X)); [u.__setitem__(m, np.interp(X[m, 1], [P[BI['ft' + k], 1], P[BI['ll' + k], 1], P[BI['ul' + k], 1], P[BI['ul' + k], 1] + .2], [P[BI['ft' + k], 2] - .004, P[BI['ll' + k], 2] - .004, P[BI['ul' + k], 2], -.012])) for k, m in (('L', X[:, 0] > 0), ('R', X[:, 0] <= 0))]; return X[:, 2] - u
    return [('side', z, None)]
def cutmesh(X, F, W, fl):
    """솔기 곡선을 따라 면을 갈라 지그재그를 없앰"""
    import bmesh
    for nm, f, lim in fl:
        d = f(X); ok = np.ones(len(X), bool) if lim is None else lim(X); X = X.copy(); E = sorted({(min(a, b), max(a, b)) for q in F for a, b in zip(q, q[1:] + q[:1])}); best = {}
        for a, b in E:  # 가까운 꼭짓점은 곡선 위로 밀고
            if d[a] * d[b] < 0 and ok[a] and ok[b]:
                t = d[a] / (d[a] - d[b])
                for v, o, tt in ((a, b, t), (b, a, 1 - t)):
                    if tt < .38 and tt < best.get(v, (9,))[0]: best[v] = (tt, o)
        X0 = X.copy(); W = W.copy(); W0 = W.copy()
        for v, (t, o) in best.items(): X[v] = X0[v] + (X0[o] - X0[v]) * t; W[v] = W0[v] + (W0[o] - W0[v]) * t; d[v] = 0
        new = {}; XL, WL = X.tolist(), W.tolist(); G = []
        for q in F:
            r = []
            for a, b in zip(q, q[1:] + q[:1]):
                r.append(a)
                if d[a] * d[b] < 0 and abs(d[a]) > 1e-9 and abs(d[b]) > 1e-9 and ok[a] and ok[b]:
                    k = (min(a, b), max(a, b))
                    if k not in new: t = d[a] / (d[a] - d[b]); new[k] = len(XL); XL.append((X[a] + (X[b] - X[a]) * t).tolist()); WL.append((W[a] + (W[b] - W[a]) * t).tolist())
                    r.append(new[k])
            z = [i for i, v in enumerate(r) if v >= len(X) or abs(d[v]) < 1e-9]; n = len(r); sg = {1 if d[v] > 1e-9 else -1 for v in r if v < len(X) and abs(d[v]) > 1e-9}
            if len(z) >= 2 and len(sg) == 2 and n > 3 and (z[1] - z[0]) % n not in (1, n - 1): i, j = z[0], z[1]; G += [r[i:j + 1], r[j:] + r[:i + 1]]
            else: G.append(r)
        X, W, F = np.array(XL), np.array(WL), G
    return X, F, W
def groups(C, part, P):
    fl = {n: f(C) for n, f, _ in fields(part, P)}; sd = np.where(C[:, 0] > 0, 0, 1)
    if part == 'top': g = np.where(fl['side'] > 0, 0, 1); return np.where(fl['sleeve'] > 0, 2 + sd, g)
    if part == 'skirt': return np.where(fl['side'] > 0, 0, 1)
    return np.where(fl['side'] > 0, 0, 1) + sd * 2
def run(name, lev=2, frames=60):
    K = KIND[name]; lib.clear(); V, F, W, P, _, _ = tights(); L = body.adj(len(V), F); yh = P[BI['hip'], 1]; top = K['part'] == 'top'; skirt = K['part'] == 'skirt'; BV, BF, BW, BL = V, F, W, L
    if skirt: V, F, W, _, _, _ = tights('helper-skirt'); L = body.adj(len(V), F)
    W = np.maximum(body.smooth(W, L, 3), 0); W /= W.sum(1, keepdims=True)
    arm = grp(W, ['ua', 'ut', 'la', 'lt', 'ha']); fore = grp(W, ['la', 'lt', 'ha']); leg = grp(W, ['ul', 'll', 'ft', 'to']); calf = sstep(P[BI['llL'], 1] + .12, P[BI['llL'], 1] - .12, V[:, 1])
    off = K['tor'] + (K['limb'] - K['tor']) * (arm if top else sstep(yh, yh - .2, V[:, 1])) + (K['fore'] - K['limb']) * (fore if top else calf)
    if skirt: keep = (V[:, 1] > yh + K['hem'] - .03) & (V[:, 1] < yh + .12); off = np.full(len(V), K['tor'])
    elif top: keep = V[:, 1] > yh - .04
    else: keep = (V[:, 1] < yh + .10) & (V[:, 1] > .16) & (arm < .1)
    # 허리띠 아래는 모든 옷이 같은 두께
    o = lib.mesh('t', V, F); n = lib.normals(o); bpy.data.objects.remove(o)
    belt = np.exp(-((V[:, 1] - (yh + .055)) / .035) ** 2) * (arm < .1); off = off + (.006 - off) * belt
    X = body.smooth(V, L, 6) + n * off[:, None]; X = body.smooth(X, L, 3)
    if skirt:
        X = V + n * (.008 + (K['tor'] - .008) * sstep(yh + .04, yh - .04, V[:, 1]))[:, None]; lo = V[:, 1].min()
        b = V[:, 1] < yh + .0; r = np.hypot(X[:, 0], X[:, 2] + .012); an = np.linspace(0, 2 * np.pi, 72, endpoint=False); D_ = np.stack([np.sin(an), np.cos(an)], 1)
        for i in range(len(X)):   # 치마처럼 퍼지지 않게: 그 높이의 엉덩이·허벅지 바깥 윤곽에서 조금만 띄움
            t = sstep(yh + .05, yh + .01, X[i, 1]); q = BV[np.abs(BV[:, 1] - max(X[i, 1], yh - .16)) < .03][:, [0, 2]] + [0, .012]; d = X[i, [0, 2]] + [0, .012]; r0 = np.linalg.norm(d); d = d / r0; h = (q @ D_.T).max(0); c_ = D_ @ d; rr = np.where(c_ > .05, h / np.maximum(c_, .05), 9).min() + K['tor'] + .004; r1 = r0 + (min(r0, rr) - r0) * t; X[i, 0] = d[0] * r1; X[i, 2] = d[1] * r1 - .012
        X = X * .5 + body.smooth(X, L, 2) * .5
        side = np.clip(.5 + X[:, 0] / .16, 0, 1); lg = .62 * sstep(yh + .0, yh - .16, X[:, 1]); W = W * 0; W[:, BI['hip']] = 1 - lg; W[:, BI['ulL']] = lg * side; W[:, BI['ulR']] = lg * (1 - side)
        # 몸에 붙는 단이므로 바지와 같은 무게로 움직여, 다리를 들 때 허벅지가 뚫고 나오지 않게 함
        from scipy.spatial import cKDTree as KD; dd, ii = KD(BV).query(X, k=6); wb = 1 / (dd + .01); W = (BW[ii] * wb[:, :, None]).sum(1) / wb.sum(1)[:, None]
    kf = [f for f in F if all(keep[j] for j in f)]; u = np.array(sorted({j for f in kf for j in f})); m = {k: i for i, k in enumerate(u)}; Xg, Fg, Wg = cutmesh(X[u], [[m[j] for j in f] for f in kf], W[u], fields(K['part'], P)); Gg = groups(np.array([Xg[f].mean(0) for f in Fg]), K['part'], P)
    R = gunpose(); M = skinM(P, R, Wg); Xp = lbs(Xg, M)
    # 솔기와 전개
    o = lib.mesh(name, Xg, Fg); me = o.data; e2f = {}
    for p in me.polygons:
        for ek in p.edge_keys: e2f.setdefault(ek, []).append(p.index)
    sv = []
    def tube(s):  # 소매 밑선
        a = P[BI['ua' + s]]; b = P[BI['la' + s]]; c = P[BI['ha' + s]]
        def f(x):
            t = np.linalg.norm(x - a) ; q = (b - a) if np.linalg.norm(x - a) < np.linalg.norm(b - a) else (c - b); q = q / np.linalg.norm(q); o0 = a if np.linalg.norm(x - a) < np.linalg.norm(b - a) else b; r = x - o0; r = r - q * (r @ q); d = np.array([0, -1., -.35]); d -= q * (d @ q); d /= np.linalg.norm(d); return np.arctan2(np.cross(d, r) @ q, d @ r)
        return f
    TB = {2: tube('L'), 3: tube('R')}; FCg = [Xg[f].mean(0) for f in Fg]
    for e in me.edges:
        f = e2f[e.key]
        if len(f) < 2: continue
        a, b = f; s = Gg[a] != Gg[b]
        if skirt: s = s or (FCg[a][0] > 0) != (FCg[b][0] > 0) and FCg[a][2] > 0
        if not s and top and Gg[a] >= 2: A, B = TB[Gg[a]](FCg[a]), TB[Gg[b]](FCg[b]); s = A * B < 0 and abs(A) < 1.2
        if s: e.use_seam = True; sv.append(e.key)
    gi = me.attributes.new('grp', 'INT', 'FACE'); gi.data.foreach_set('value', np.array(Gg, np.int32))
    lib.active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
    cuv = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', cuv); cuv = cuv.reshape(-1, 2)
    sm = lib.mod(o, 'SUBSURF', levels=lev); lib.apply(o); X0 = lib.vco(o).copy()
    bv = BVHTree.FromPolygons([Vector(p) for p in Xg], Fg); from mathutils.interpolate import poly_3d_calc
    Wd = np.zeros((len(X0), Wg.shape[1]))
    for i, p in enumerate(X0):
        q, nn, fi, d = bv.find_nearest(Vector(p)); ws = poly_3d_calc([Vector(Xg[j]) for j in Fg[fi]], q)
        for j, a in zip(Fg[fi], ws): Wd[i] += Wg[j] * a
    Wd = np.maximum(Wd, 0); Wd /= Wd.sum(1, keepdims=True); Md = skinM(P, R, Wd); Xd = lbs(X0, Md)
    # 충돌 몸
    col = lib.mesh('col', lbs(body.smooth(BV, BL, 2) + (lib.normals(lib.mesh('q', BV, BF)) * .016 if skirt else 0), skinM(P, R, BW)), BF); lib.mod(col, 'SUBSURF', levels=1); lib.apply(col); lib.mod(col, 'COLLISION'); col.collision.thickness_outer = .003; col.collision.cloth_friction = 10
    ha = np.minimum(np.linalg.norm(X0 - P[BI['haL']], axis=1), np.linalg.norm(X0 - P[BI['haR']], axis=1))
    if skirt: pin = X0[:, 1] > yh + .02
    elif top: pin = (ha < .05) | (X0[:, 1] > P[BI['neck'], 1] + .035) | (X0[:, 1] < yh + .075)
    else: pin = (X0[:, 1] > yh + .03) | (X0[:, 1] < X0[:, 1].min() + .02)
    Xr = X0 if skirt else stretch(X0, Wd, P, 1.03, K['long'], [a + s for a in (('ua', 'ut', 'la', 'lt') if top else ('ul', 'll')) for s in 'LR']); rng = np.random.default_rng(3); Nz = body.smooth(rng.normal(0, .010, X0.shape), body.adj(len(X0), lib.faces(o)), 6); Xd = Xd + np.where(pin[:, None], 0, Nz)
    lib.setco(o, Xd); o.shape_key_add(name='Basis'); rk = o.shape_key_add(name='rest'); rk.data.foreach_set('co', Xr.ravel()); rk.value = 0; o.active_shape_key_index = 0
    g = o.vertex_groups.new(name='pin'); g.add([int(i) for i in np.where(pin)[0]], 1., 'REPLACE')
    c = lib.mod(o, 'CLOTH'); s = c.settings; s.rest_shape_key = o.data.shape_keys.key_blocks['rest']; s.quality = 7; s.mass = .25; s.shrink_min = -K['grow']; s.tension_stiffness = 30; s.compression_stiffness = 40; s.shear_stiffness = 12; s.bending_stiffness = K['bend']; s.vertex_group_mass = 'pin'; s.air_damping = 2
    s.effector_weights.gravity = .35; q = c.collision_settings; q.use_collision = True; q.distance_min = .003; q.use_self_collision = True; q.self_distance_min = .002; q.collision_quality = 3; c.point_cache.frame_start = 1; c.point_cache.frame_end = frames + 5
    bpy.context.scene.gravity = (0, -9.8, 0); t = time.time()
    for f in range(1, frames + 1): bpy.context.scene.frame_set(f)
    S = lib.vco(o, True).copy(); print(name, 'sim', round(time.time() - t), len(S)); Fd = lib.faces(o); uv = np.empty(len(o.data.loops) * 2); o.data.uv_layers[0].data.foreach_get('uv', uv)
    Y = unlbs(S, Md); d = np.linalg.norm(Y - X0, axis=1); lim = .035 - .013 * grp(Wd, ['ua', 'ut', 'la', 'lt', 'ha']); bad = d > lim; Y[bad] = X0[bad] + (Y[bad] - X0[bad]) * (lim[bad] / d[bad])[:, None]
    Ld = body.adj(len(Y), Fd); gr = np.array([a.value for a in o.data.attributes['grp'].data])
    # 조끼 밑에서는 천이 눌려 얇아짐
    if top:
        bb = BVHTree.FromPolygons([Vector(p) for p in body.smooth(BV, BL, 4)], BF); lim = .0095; A = grp(Wd, ['ua', 'ut', 'la', 'lt', 'ha'])
        z = sstep(yh + .08, yh + .12, X0[:, 1]) * sstep(.30, .1, A) * sstep(P[BI['neck'], 1] + .03, P[BI['neck'], 1] - .0, X0[:, 1])
        for i in np.where(z > .01)[0]:
            qn = bb.find_nearest(Vector(Y[i])); nn = np.array(qn[1]); h = (Y[i] - np.array(qn[0])) @ nn
            if h > lim: Y[i] -= nn * (h - lim) * z[i] * .9
    Y = body.smooth(Y, Ld, 1, .3)
    # 솔기까지 거리
    from scipy.spatial import cKDTree
    key = {k.key if hasattr(k, 'key') else k: 1 for k in sv}; Q = np.array([X0_ for a, b in sv for X0_ in (Xg[a] + (Xg[b] - Xg[a]) * np.linspace(0, 1, 12)[:, None])]) if sv else np.zeros((1, 3)) + 9; sd = cKDTree(Q).query(X0)[0]; uvl = uv.reshape(-1, 2)
    lo, hi = (yh + .034, 9) if top else (yh + K['hem'], yh + .05) if skirt else (-9, yh + .062)
    def trim(Y, F, U, G, ref):
        ins = (ref[:, 1] > lo) & (ref[:, 1] < hi); k = [any(ins[j] for j in f) for f in F]; Y = Y.copy(); q = ref[:, 1]; dn = q < lo; up = q > hi
        if skirt: Y[dn, 1] = lo + (Y[dn, 1] - q[dn])
        else: Y[dn, 1] = lo
        Y[up, 1] = hi; F2 = [f for f, a in zip(F, k) if a]; u = np.array(sorted({j for f in F2 for j in f})); m = np.full(len(Y), -1); m[u] = np.arange(len(u)); lk = np.repeat(k, [len(f) for f in F]); F2 = [[int(m[j]) for j in f] for f in F2]; n = max(map(len, F2)); return Y[u], np.array([f + [-1] * (n - len(f)) for f in F2]), U.reshape(-1, 2)[lk], np.array(G)[k], u
    n0 = len(Xg); ref = X0 if skirt else Y
    hV, hF, hU, hG, hu = trim(Y, Fd, uvl, gr, ref); cY = body.smooth(Y, Ld, 6, .5)[:n0]; cV, cF, cU, cG, cu_ = trim(cY, Fg, cuv, Gg, cY if not skirt else X0[:n0])
    np.savez(OUT + 'g_' + name, V=hV, F=hF, uv=hU, W=Wd[hu], grp=hG, seam=sd[hu], P=P, cV=cV, cF=cF, cuv=cU, cW=Wd[:n0][cu_], cG=cG)
    return hV, hF.tolist()
if __name__ == '__main__':
    for n in sys.argv[1:]:
        Y, F = run(n); o = lib.clear() or lib.mesh('o', Y, F); lib.mod(o, 'SUBSURF', levels=1); c = lib.studio((800, 1000), 20); pp = []
        dy = 1.15 if KIND[n]['part'] == 'top' else (.95 if KIND[n]['part'] == 'skirt' else .55)
        for i, p in enumerate([(0, dy, 3), (2.4, dy, 1.8), (0, dy, -3)]): f = OUT + f'g_{n}_{i}.png'; lib.shot(f, c, p, (0, dy, 0), 24 if dy > 1 else 24); pp.append(f)
        # 총 든 자세
        d = np.load(OUT + f'g_{n}.npz'); lib.setco(o, lbs(d['V'], skinM(d['P'], gunpose(), d['W']))); f = OUT + f'g_{n}_3.png'; lib.shot(f, c, (1.6, dy, 2.6), (0, dy, .1), 24); pp.append(f); lib.sheet(pp, OUT + f'g_{n}.png')
