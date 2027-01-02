"""손 모양 풀기: 손가락을 총 표면에 닿을 때까지 굽혀 뚫지 않는 쥐기를 찾음 → poses.json
사용: poses.py <총> [shot]   (그래픽카드 없이 됨, shot 은 확인 사진)"""
import sys, os, json, importlib, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np, kit
from kit import *
from mathutils.bvhtree import BVHTree
OUT = os.environ.get('GUN_OUT', 'C:/Unreal/StrikeBake/out/F'); GAME = os.path.normpath(HERE + '/../../../games/bio-strike/guns')
Z = np.load(OUT + '/hand.npz'); HP, HN, HJ, HW, HT, HM = (Z[k].astype(float) if k not in ('J', 'T') else Z[k] for k in 'PNJWTM'); NAMES = list(Z['names']); PAR = [NAMES.index(p) if p else -1 for p in Z['par']]
HI = NAMES.index('hand'); FN = ['th', 'ix', 'md', 'rg', 'pk']; FB = {f: [NAMES.index(f + str(k)) for k in (1, 2, 3)] for f in FN}; DOM = HJ[np.arange(len(HJ)), HW.argmax(1)]
def u(a): a = np.asarray(a, float); return a / np.linalg.norm(a)
def rx(a): c, s = np.cos(a), np.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
def ry(a): c, s = np.cos(a), np.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
def rz(a): c, s = np.cos(a), np.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])
class Hand:
    def __init__(s, side):
        s.side = side; D = np.diag([-1., 1, 1, 1]) if side == 'R' else np.eye(4); s.M = [D @ m @ D for m in HM]; s.P = HP * ([-1, 1, 1] if side == 'R' else 1); s.N = HN * ([-1, 1, 1] if side == 'R' else 1); s.rest = [s.M[i] if PAR[i] < 0 else np.linalg.inv(s.M[PAR[i]]) @ s.M[i] for i in range(len(NAMES))]; s.inv = [np.linalg.inv(m) for m in s.M]; s.T = np.eye(4); s.f = {k: [0., 0., 0., 0., 0.] for k in FN}   # 굽힘3, 벌림, 비틂
        s.sgn = -1 if side == 'R' else 1
    def world(s):
        W = [None] * len(NAMES); W[HI] = s.T.copy()
        for f in FN:
            c = s.f[f]
            for k, b in enumerate(FB[f]):
                R = np.eye(4); R[:3, :3] = (ry(c[3] * s.sgn) @ rz(c[4] * s.sgn) if k == 0 else np.eye(3)) @ rx(-c[k]); W[b] = W[PAR[b]] @ s.rest[b] @ R
        d = s.T @ s.inv[HI]
        for b in range(len(NAMES)):
            if W[b] is None: W[b] = d @ s.M[b]
        return W
    def skin(s, idx=None):
        W = s.world(); S = np.stack([w @ i for w, i in zip(W, s.inv)]); P = s.P if idx is None else s.P[idx]; J = HJ if idx is None else HJ[idx]; w = HW if idx is None else HW[idx]; q = np.einsum('nkij,nj->nki', S[J][:, :, :3, :3], P) + S[J][:, :, :3, 3]; return (q * w[:, :, None]).sum(1)
    def place(s, F, N, P, palm=(.002, -.0215, -.072)):
        """F 손가락 방향, N 손바닥이 보는 방향, P 손바닥 가운데가 갈 자리"""
        z = -u(F); y = -np.asarray(N, float); y = u(y - z * (y @ z)); x = np.cross(y, z); R = np.stack([x, y, z], 1); s.T = np.eye(4); s.T[:3, :3] = R; pl = np.array(palm) * [s.sgn, 1, 1]; s.T[:3, 3] = np.asarray(P) - R @ pl; return s
class Solid:
    """닫힌 조각들의 부호 있는 거리 (안쪽이 음수). 좌표는 게임식"""
    def __init__(s, objs, skip=()):
        s.L = []
        for o in objs:
            me = o.data; V = [Vector((v.co.x, v.co.z, -v.co.y)) for v in me.vertices]; lo = np.min([tuple(v) for v in V], 0); hi = np.max([tuple(v) for v in V], 0)
            if (hi - lo).max() < .0035: continue
            s.L.append((lo, hi, BVHTree.FromPolygons(V, [list(p.vertices)[::1] for p in me.polygons]), len(me.polygons)))
    def sd(s, P, far=.012):
        r = np.full(len(P), far)
        for lo, hi, t, _ in s.L:
            m = np.nonzero(((P > lo - far) & (P < hi + far)).all(1))[0]
            for i in m:
                h = t.find_nearest(P[i], far * 1.5)
                if h[0] is None: continue
                d = (Vector(P[i]) - h[0]); v = d.length * (1 if d.dot(h[1]) >= 0 else -1)
                if v < r[i]: r[i] = v
        return r
IDX = {}
def pick(key, m, n=90):
    if key not in IDX: i = np.nonzero(m)[0]; IDX[key] = i[np.linspace(0, len(i)-1, min(n, len(i))).astype(int)]
    return IDX[key]
def hidx(): return pick('hand', (DOM == HI), 260)
def bidx(b): return pick(b, DOM == b, 84)
def pad(h, f, k=3, t=.55, r=.0095):
    """마디 k 의 손바닥 쪽 점"""
    b = FB[f][k-1]; W = h.world()[b]; L = .022 if f != 'th' else .024; return W[:3, 3] - W[:3, 2] * L * t - W[:3, 1] * r * (1)
def push(h, S, d, mx=.05, gap=.0004, idx=None):
    """방향 d 로 닿을 때까지 민다 (먼저 뒤로 뺌)"""
    d = u(d); idx = hidx() if idx is None else idx; T0 = h.T.copy(); h.T[:3, 3] = T0[:3, 3] - d * mx; lo, hi = 0, None; step = .002; t = 0
    while t < mx * 1.6:
        h.T[:3, 3] = T0[:3, 3] + d * (t - mx)
        if S.sd(h.skin(idx)).min() < gap: hi = t; break
        t += step
    if hi is None: h.T = T0; return False
    a, b = hi - step, hi
    for _ in range(6):
        m = (a + b) / 2; h.T[:3, 3] = T0[:3, 3] + d * (m - mx)
        if S.sd(h.skin(idx)).min() < gap: b = m
        else: a = m
    h.T[:3, 3] = T0[:3, 3] + d * (a - mx); return True
LIM = {'th': (.9, .9, 1.2), 'o': (1.65, 1.8, 1.25)}
def close(h, S, f, start=(-.25, -.1, -.05), rate=(1., 1.1, .75), lim=None, gap=.0002, step=.035):
    """모든 마디를 함께 굽히다가 닿은 마디와 그 앞 마디를 멈춤"""
    c = h.f[f]; c[0], c[1], c[2] = start; lim = lim or LIM['th' if f == 'th' else 'o']; free = [True] * 3; B = FB[f]
    for _ in range(140):
        if not any(free): break
        for k in range(3):
            if not free[k]: continue
            o = c[k]; c[k] = min(lim[k], o + step * rate[k])
            if c[k] >= lim[k]: free[k] = False
            hit = None
            for j in range(k, 3):
                if S.sd(h.skin(bidx(B[j]))).min() < gap: hit = j; break
            if hit is not None:
                c[k] = o
                for j in range(0, hit + 1 if hit > k else k + 1): free[j] = False
    return h
def toward(h, S, f, tgt, x0, free=(0, 1, 2, 3), w=40, k=3, t=.55, gap=.0003, reg=.02, lim=None, touch=0):
    """끝마디 배가 tgt 에 닿게 (뚫으면 벌점)"""
    from scipy.optimize import minimize
    tgt = np.asarray(tgt, float); idx = np.concatenate([bidx(b) for b in FB[f]]); i3 = bidx(FB[f][2]); base = list(h.f[f]); lim = lim or [(-.35, 1.6), (-.15, 1.75), (-.15, 1.2), (-.6, .6), (-.9, .9)]
    def put(x):
        c = list(base)
        for i, j in enumerate(free): c[j] = float(np.clip(x[i], *lim[j]))
        h.f[f] = c
    def cost(x):
        put(x); e = np.linalg.norm(pad(h, f, k, t) - tgt) * 1000; d = S.sd(h.skin(idx)); p = np.maximum(0, gap - d) * 1000; over = sum(max(0, lim[j][0] - v, v - lim[j][1]) for v, j in zip(x, free)); return e + (touch * max(0, S.sd(h.skin(i3)).min() * 1000) if touch else 0) + w * p.max() + .25 * w * p.sum() / 4 + over * 60 + reg * sum((v - a)**2 for v, a in zip(x, x0)) * 20
    best = None
    for s in ([0]*5, [.25]*5, [-.2, .2, .1, 0, 0], [-.3, -.1, 0, .35, 0], [-.3, -.1, 0, -.35, 0], [.1, .3, .2, .3, .4], [0, .2, .2, -.3, -.5]):
        r = minimize(cost, [a + b for a, b in zip(x0, s)], method='Nelder-Mead', options=dict(maxiter=260, xatol=.004, fatol=.02))
        if best is None or r.fun < best.fun: best = r
    put(best.x); return best.fun
def relax(h, S, wrist=True):
    """끝으로 남은 뚫림을 조금 풀기"""
    for f in FN:
        idx = np.concatenate([bidx(b) for b in FB[f]])
        for _ in range(25):
            d = S.sd(h.skin(idx)).min()
            if d > -.0006: break
            h.f[f][0] -= .02; h.f[f][1] -= .015
def report(h, S, nm):
    P = h.skin(); d = S.sd(P); print(f'  {nm}: 가장 깊이 {d.min()*1000:.2f}mm {NAMES[DOM[d.argmin()]]} {P[d.argmin()].round(3)}, 뚫은 점 {(d < -.0015).sum()}/{len(d)}, 닿은 점 {(np.abs(d) < .002).sum()}', flush=True); return float(d.min())
def quat(R):
    q = Matrix(R.tolist()).to_quaternion(); return [round(v, 5) for v in (q.x, q.y, q.z, q.w)]
def out(h, node=None, pivot=(0, 0, 0)):
    p = h.T[:3, 3] - np.asarray(pivot); return dict(n=node, p=[round(float(v), 5) for v in p], q=quat(h.T[:3, :3]), f=[[round(float(v), 3) for v in h.f[k]] for k in FN])
g3 = lambda v: np.array([v[0], v[2], -v[1]], float)
def search(S, make, rng, n=40, fingers=('ix', 'md', 'rg', 'pk'), seed=3, step=.07, curl=0., palm=1., tips=None, extra=None):
    """자리와 기울기를 조금씩 바꿔 가며 가장 잘 감싸고 덜 뚫는 것을 고름. make(x) → 손가락을 펴 둔 Hand"""
    rs = np.random.default_rng(seed); rng = np.array(rng, float); best = (1e9, None); mid = np.zeros(len(rng)); wd = rng.copy()
    for it in range(n):
        x = np.zeros(len(rng)) if it == 0 else mid + rs.uniform(-1, 1, len(rng)) * wd; x = np.clip(x, -rng, rng)
        if it == n // 2: wd = rng * .3
        h = make(x); [close(h, S, f, step=step) for f in fingers]; c = 0
        for f in fingers:
            for k, b in enumerate(FB[f]): d = S.sd(h.skin(bidx(b))); c += max(0, min(.012, d.min())) * (1, 1, 1.5)[k] * 1000 + max(0, -d.min() - .0008) * 2500
            c += max(0, curl - sum(h.f[f][:3])) * 14 + (min(30, np.linalg.norm(pad(h, f) - tips[f]) * 1000) * .7 if tips else 0)
        d = np.sort(S.sd(h.skin(hidx()))); c += palm * np.clip(d[:110], 0, .012).mean() * 2500 + max(0, -d[0] - .0008) * 2500 + np.clip(-d, 0, 1).sum() * 400 + (np.abs(x) / rng).sum() * .35
        if extra: c += extra(h)
        if c < best[0]: best = (c, x); mid = x
    h = make(best[1]); [close(h, S, f) for f in fingers]; print('   찾음', round(best[0], 1), best[1].round(3)); return h
# ---------- 쥐기 방법 ----------
GX = json.load(open(HERE + '/grip.json')) if os.path.exists(HERE + '/grip.json') else [0]*6   # 손잡이 모양이 일곱 총 모두 같아 한 번 찾은 자리를 함께 씀 (다시 찾으려면 'find')
def grip_R(S, trig, back=0.):
    """권총 손잡이: 손아귀를 뒤쪽 위 깊숙이, 세 손가락은 모아 감고 엄지는 왼쪽 면을 따라 앞으로"""
    FS = ('md', 'rg', 'pk')
    def mk(x):
        h = Hand('R'); a = -.30 + x[0]; h.place((np.sin(a), -.10 + x[1], -np.cos(a)), (-np.cos(a), x[2], -np.sin(a)), (.018 + x[3], -.034 + x[4], .020 - back + x[5]), palm=(.0, -.020, -.070))
        for f in FS: h.f[f][3] = {'md': 0, 'rg': .03, 'pk': .07}[f]
        return h
    def span(y):
        zs = np.arange(-.030, .080, .001); run = zs[S.sd(np.array([(0, y, z) for z in zs])) < 0]; return (run[0], run[-1]) if len(run) else (0., .03)
    def left(y, dz):
        z = span(y)[0] + dz; x = -.004
        while S.sd(np.array([(x, y, z)]))[0] < .0004 and x > -.04: x -= .0005
        return np.array([x, y, z])
    tips = {f: left(y, z) for f, y, z in (('md', -.033, .016), ('rg', -.052, .015), ('pk', -.070, .010))}; zb = span(-.012)[1]; tt = left(-.013, .006); web = np.array([.004, -.012, zb + .007]); a1, a2 = NAMES.index('th2'), NAMES.index('ix1')
    wp = lambda h: (lambda W: W[a1][:3, 3] * .5 + W[a2][:3, 3] * .5)(h.world())
    def finish(x, n=1):
        h = mk(x); [close(h, S, f, step=.06) for f in FS]; e = 0
        for f in FS: e += toward(h, S, f, tips[f], list(h.f[f][:4]), (0, 1, 2, 3), lim=[(.1, 1.65), (.25, 1.8), (.1, 1.2), (-.16, .16), (0, 0)], reg=.04, touch=2)
        thumb_flat(h, S, tt, d=(-.05, -.18, -1)); d = S.sd(h.skin(hidx())) + .0045; d = np.concatenate([d, S.sd(h.skin(np.concatenate([bidx(b) for f in FS for b in FB[f]])))]); th = np.linalg.norm(pad(h, 'th') - tt) * 1000; side = max(0, pad(h, 'th')[0] + .012) * 1000; hole = max(0, -d.min() * 1000 - 1) * 4 if d.min() > -.008 else 30
        return e + th * 2.2 + side * 4 + np.clip(-d - .001, 0, .006).sum() * 300 + np.linalg.norm(wp(h) - web) * 400, h
    if 'find' in sys.argv:
        rs = np.random.default_rng(5); rng = np.array([.32, .28, .35, .018, .016, .020]); C = []
        for it in range(420):
            x = rs.uniform(-1, 1, 6) * rng if it < 260 else sorted(C, key=lambda q: q[0])[rs.integers(0, 14)][1] + rs.normal(0, .18, 6) * rng; h = mk(x); d = S.sd(h.skin(hidx())); c = np.clip(-d - .0008, 0, .01).sum() * 2500 + np.linalg.norm(wp(h) - web) * 2500 + np.clip(np.sort(d)[:110], 0, .012).mean() * 2500 + sum(max(0, np.linalg.norm(h.world()[FB[f][0]][:3, 3] - tips[f]) - .052) * 600 for f in FS); C.append((c, x))
        C.sort(key=lambda q: q[0]); T = []
        for c, x in C:
            if all(np.abs((x - y) / rng).max() > .22 for y in T): T.append(x)
            if len(T) == 9: break
        R = [(finish(x)[0], x) for x in T]; [print('   ', round(c, 1), x.round(3)) for c, x in R]; best = min(R, key=lambda q: q[0])[1]; json.dump([round(float(v), 4) for v in best], open(HERE + '/grip.json', 'w')); GX[:] = list(best)
    if 'refine' in sys.argv:
        import time; sd = int(sys.argv[sys.argv.index('refine') + 1]); rs = np.random.default_rng(sd); t0 = time.time(); g0 = np.array(GX) + np.array([.02 * (sd % 4), 0, .1 * (sd % 3 - 1), -.002 * (sd % 4), 0, -.004 - .0025 * (sd % 5)]); best = (finish(g0)[0], g0); w = np.array([.35, .22, .35, .012, .012, .014]); k = 1.
        while time.time() - t0 < 140:
            x = best[1] + rs.normal(0, .6, 6) * w * k; h = mk(x); d = S.sd(h.skin(hidx()))
            if np.clip(-d - .006, 0, .01).sum() > .012: continue
            c = finish(x)[0]; k = max(.25, k * (.97 if c > best[0] else 1))
            if c < best[0]: best = (c, x)
        print('REFINE', round(best[0], 1), [round(float(v), 4) for v in best[1]]); sys.exit()
    c, h = finish(np.array(GX)); print('    쥠 점수', round(c, 1), {f: (np.linalg.norm(pad(h, f) - tips[f]) * 1000).round(1) for f in FS}, '엄지', pad(h, 'th').round(3))
    o = {}; toward(h, S, 'ix', g3(trig) + [0, 0, 0], [.35, .7, .3, 0.], (0, 1, 2, 3), t=.5); o['grip'] = (h, out(h)); h2 = Hand('R'); h2.T = h.T.copy(); h2.f = {k: list(v) for k, v in h.f.items()}; toward(h2, S, 'ix', (.0300, .034, -.070), [-.1, .1, .05, .1], (0, 1, 2, 3), t=.6); o['safe'] = (h2, out(h2)); return o
def dir_(h, b): W = h.world()[b]; return -W[:3, 2]
def side_x(S, y, z, s):
    """높이 y 에서 덮개의 옆면 x (s=-1 왼쪽, 1 오른쪽)"""
    xs = np.arange(0, .060, .0005); d = S.sd(np.array([(s * x, y, z) for x in xs])); q = xs[d < 0]; return s * (q.max() if len(q) else .02)
def under_L(S, y, z, top=None, F=(.86, .32, -.42), N=(.42, .88, .10), th=None, dx=0.):
    """덮개를 아래에서 받쳐 쥠: 손바닥은 밑, 네 손가락은 오른쪽으로 감아 올리고 엄지는 왼쪽 면을 따라 앞으로 눕힘. z = 쥐는 자리, y = 밑면 높이, top = 윗면"""
    top = y + .056 if top is None else top; hh = min(.034, (top - y) * .62); FS = ('ix', 'md', 'rg', 'pk')
    def mk(x):
        h = Hand('L'); f = np.array(F, float); c, q = np.cos(x[0]), np.sin(x[0]); f = np.array([f[0]*c - f[2]*q, f[1] + x[1], f[0]*q + f[2]*c]); n = np.array(N, float) + [x[2], 0, 0]; h.place(f, n, (-.010 + dx + x[3], y - .014, z + .024 + x[4])); push(h, S, (x[2] * .4, 1, 0), .03, gap=.0016)
        for k in FS: h.f[k][3] = {'ix': .05, 'md': .02, 'rg': -.02, 'pk': -.05}[k]
        return h
    tp = {}
    for f, dz, dy in (('ix', -.036, 0), ('md', -.014, .003), ('rg', .008, 0), ('pk', .027, -.006)): yy = y + hh + dy; tp[f] = np.array([side_x(S, yy, z + dz, 1) + .0005, yy, z + dz])
    h = search(S, mk, [.22, .14, .25, .014, .014], 150, fingers=FS, tips=tp, curl=1.5)
    for f in FS: q = list(h.f[f]); e = toward(h, S, f, tp[f], q[:4], (0, 1, 2, 3), w=60, reg=.04, lim=[(-.42, 1.5), (.12, 1.5), (.08, 1.0), (-.25, .25), (0, 0)], touch=1); print('   ', f, round(e, 1), np.round(h.f[f], 2))
    for f in FS: d = S.sd(h.skin(np.concatenate([bidx(b) for b in FB[f]]))).min(); print('   ', f, '틈', round(d * 1000, 1))
    yt = y + min(.021, (top - y) * .42); zt = z - .064; tt = np.array([side_x(S, yt, zt, -1) - .0005, yt, zt]) if th is None else np.asarray(th, float); thumb_flat(h, S, tt); return h
ARM = u((-.33, -.33, .88))   # 손목에서 아래팔이 가는 방향 (총 좌표): 화면 아래 가운데로
def wrap_L(S, y, z, top, zr=(-9, 9), yt=None, seed=0, tries=900):
    """왼손으로 덮개 옆을 감쌈 (참고 hold17·18). 손은 덮개 왼쪽 아래 모서리에 붙어 총과 나란히 앞으로 뻗고, 엄지는 왼쪽 위 모서리를 따라 눕고, 네 손가락은 밑을 지나 오른쪽으로 감김.
    손 자리 6개와 엄지 4개를 한꺼번에 찾음: 엄지·엄지 밑살·손아귀가 면에 붙고, 손·손목·아래팔이 한 줄. y 밑면, top 윗면, z 엄지 끝이 갈 앞뒤 자리, zr 덮개의 앞뒤 끝"""
    rs = np.random.default_rng(seed + 7); FS = ('ix', 'md', 'rg', 'pk'); yt = top - .016 if yt is None else yt; h0 = Hand('L'); W0 = h0.world(); a1, a2 = NAMES.index('th2'), NAMES.index('ix1'); web0 = W0[a1][:3, 3] * .45 + W0[a2][:3, 3] * .55; P0 = h0.skin()
    HV = np.nonzero(DOM == HI)[0]; near = HV[np.argsort(np.linalg.norm(P0[HV] - web0, axis=1))[:160]][::4]; hv = hidx()[::2]; t1, t2, t3 = [bidx(b)[::2] for b in FB['th']]; N = [len(hv), len(near), len(t1), len(t2), len(t3)]; cut = np.cumsum(N)[:-1]; ids = np.concatenate([hv, near, t1, t2, t3])
    F0 = -ARM; lim = [(-.5, .7), (-.15, .6), (-.10, .6), (-.7, .7)]
    def mk(x):
        h = Hand('L'); F = u(F0 + np.array([x[0], x[1], 0])); r = x[2]; n = np.array([np.cos(r), np.sin(r), 0.]); h.place(F, n, (-.030 + x[3], y + .004 + x[4], z + .075 + x[5])); h.f['th'] = [float(np.clip(x[6], *lim[0])), float(np.clip(x[7], *lim[1])), float(np.clip(x[8], *lim[2])), float(np.clip(x[9], *lim[3])), 0.]; return h
    def goal(h, B, i):
        """손가락이 굽는 면과 오른쪽 면이 만나는 자리 (덮개 앞뒤 끝 안에서)"""
        hx = h.T[:3, 0]; T = np.array([HX, y + (.022, .024, .020, .014)[i] * min(1, (top - y) / .05), B[2]]); t = -((T - B) @ hx) / (hx[2] if abs(hx[2]) > .15 else .15); T[2] = np.clip(B[2] + np.clip(t, -.05, .012), zr[0] + .012, zr[1]); return T
    HX = side_x(S, y + .018, (zr[0] + zr[1]) / 2, 1)
    def cost(x, full=False):
        h = mk(x); d = S.sd(h.skin(ids), .03) * 1000; a, b, c1, c2, c3 = np.split(d, cut); W = h.world(); top3 = pad(h, 'th'); q = lambda v, k: np.sort(v)[:k].clip(0).mean()
        pen = np.clip(-a - 3.5, 0, 12).sum() * .9 + np.clip(-np.concatenate([c2, c3]) - .6, 0, 12).sum() * 2.5 + np.clip(-np.concatenate([b, c1]) - 3, 0, 12).sum() * 1.2
        con = q(b, 14) * 2.2 + q(c1, 12) * 2.0 + q(c2, 8) * 2.6 + q(c3, 8) * 3.0
        D = [dir_(h, b) for b in FB['th'][1:]]; al = sum(1 - v @ u((.06, .16, -1)) for v in D) * 34 + (1 - (-h.T[:3, 2]) @ F0) * 0
        loc = abs(top3[1] - yt) * 1000 * .7 + abs(top3[2] - z) * 1000 * .35 + max(0, top3[0] + .002) * 2000
        arm = max(0, 1 - u(h.T[:3, 2]) @ ARM - .02) * 200 + max(0, .12 - h.T[1, 2] * -1) * 220
        fing = 0
        for i, f in enumerate(FS):
            B = W[FB[f][0]][:3, 3]; T = goal(h, B, i); lat = abs((T - B) @ h.T[:3, 0]); fing += max(0, np.linalg.norm(T - B) * 1000 - (64, 70, 66, 54)[i]) * .9 + max(0, (B[1] - (y - .010)) * 1000) * 2.4 + max(0, lat * 1000 - 4) * 1.6 + max(0, -((T - B) @ -h.T[:3, 1]) * 1000 + 14) * .5
        c = pen + con + al + loc + arm + fing
        return (c, dict(pen=pen, con=con, al=al, loc=loc, arm=arm, fing=fing)) if full else c
    w = np.array([.40, .30, .50, .020, .024, .024, .4, .25, .2, .45]); x0 = np.array([.1, 0, 1.0, 0, -.01, .01, .1, .1, .1, 0.]); best = None
    from scipy.optimize import minimize
    for run in range(3):
      C = []
      for i in range(tries):
          if i < tries * .35: x = x0 + rs.uniform(-1, 1, 10) * w
          else: C.sort(key=lambda q: q[0]); C = C[:24]; k = .30 * (1 - i / tries) + .03; x = C[int(rs.integers(0, 24) * rs.random())][1] * 1. + rs.normal(0, 1, 10) * w * k
          C.append((cost(x), x))
      C.sort(key=lambda q: q[0]); best = C[0] if best is None or C[0][0] < best[0] else best
    r = minimize(cost, best[1], method='Nelder-Mead', options=dict(maxiter=700, initial_simplex=np.array([best[1]] + [best[1] + w * .12 * np.eye(10)[i] for i in range(10)]))); c, g = cost(r.x, True); h = mk(r.x); print('    자리', round(c, 1), {k: round(float(v), 1) for k, v in g.items()}, '돌림', r.x[2].round(2), 'F', (-h.T[:3, 2]).round(2), '엄지끝', pad(h, 'th').round(3))
    lo, hi = zr
    for i, f in enumerate(FS):
        B = h.world()[FB[f][0]][:3, 3]; zz, yy = goal(h, B, i)[2], goal(h, B, i)[1]; T = np.array([side_x(S, yy, zz, 1) + .0005, yy, zz]); h.f[f] = [0.] * 5; close(h, S, f, step=.06); q = list(h.f[f])
        e = toward(h, S, f, T, q[:4], (0, 1, 2, 3), w=60, reg=.05, lim=[(-.35, 1.55), (.10, 1.7), (.06, 1.1), (-.22, .22), (0, 0)], touch=2); d = [round(float(S.sd(h.skin(bidx(b)), .03).min() * 1000), 1) for b in FB[f]]; print('   ', f, round(e, 1), np.round(h.f[f], 2), '마디 틈', d)
    return h
def thumb_flat(h, S, tt, d=(0, .05, -1)):
    """엄지를 면에 눕힘: 끝마디 배가 tt 에 닿고 두 마디가 d 쪽으로 뻗음"""
    from scipy.optimize import minimize
    d = u(d); idx = np.concatenate([bidx(b) for b in FB['th']]); i2 = [np.concatenate([bidx(FB['th'][k])]) for k in (1, 2)]; lim = [(-.55, .9), (-.15, .75), (-.10, .70), (-.8, .8), (-.9, .9)]
    def cost(x):
        h.f['th'] = [float(np.clip(v, *l)) for v, l in zip(x, lim)]; e = np.linalg.norm(pad(h, 'th') - tt) * 1000; a = sum((1 - dir_(h, b) @ d) * 18 for b in FB['th'][1:]); q = S.sd(h.skin(idx)); p = np.maximum(0, .0003 - q) * 1000; g = S.sd(h.skin(i2[1])).min() * 1000, S.sd(h.skin(i2[0])).min() * 1000; return e * .4 + 2.4 * max(0, g[0]) + .5 * max(0, g[1]) + a * 1.9 + 45 * p.max() + 3 * p.sum() + sum(max(0, l[0] - v, v - l[1]) for v, l in zip(x, lim)) * 60 + .6 * np.abs(x[4]) + .8 * np.abs(x[1] - x[2])
    best = None
    for x0 in ([0, .2, .15, 0, 0], [-.3, .1, .1, .4, 0], [-.3, .1, .1, -.4, 0], [.3, .2, .2, .3, .4], [.3, .2, .2, -.3, -.4], [0, .3, .2, .5, -.4], [0, .3, .2, -.5, .4]):
        r = minimize(cost, x0, method='Nelder-Mead', options=dict(maxiter=420, xatol=.004, fatol=.02))
        if best is None or r.fun < best.fun: best = r
    cost(best.x); print('    엄지 눕힘', round(best.fun, 1), np.round(h.f['th'], 2), '끝', (np.linalg.norm(pad(h, 'th') - tt) * 1000).round(1), '틈', (S.sd(h.skin(i2[1])).min() * 1000).round(1), '방향', dir_(h, FB['th'][2]).round(2)); return h
def fist_L(S, c, axis=(0, -1, 0), F=(.25, .05, -.96), N=(.95, 0, .25), r=.016, push_d=None):
    """세로 손잡이·통을 옆에서 감아쥠"""
    h = Hand('L'); c = np.asarray(c, float); N = u(N); h.place(F, N, c - N * (r + .006)); push(h, S, N, .04)
    for f in ('ix', 'md', 'rg', 'pk'): h.f[f][3] = {'ix': -.03, 'md': 0, 'rg': .05, 'pk': .12}[f]; close(h, S, f)
    return h
def thumb(h, S, t, x0=(.1, .2, .1, 0., 0.)): h.f['th'] = [0]*5; return toward(h, S, 'th', t, list(x0), (0, 1, 2, 3, 4))
def hook_L(S, c, F=(.80, .45, -.38), N=(.30, -.15, .94)):
    """장전 손잡이를 검지·중지로 걸어 당김"""
    h = Hand('L'); c = np.asarray(c, float); h.place(F, N, c + u(N) * -.010, palm=(.020, -.012, -.118)); h.f.update(ix=[.35, .75, .45, 0, 0], md=[1.25, 1.55, 1.0, 0, 0], rg=[1.4, 1.6, 1.0, 0, 0], pk=[1.45, 1.6, 1.0, .05, 0]); I = np.concatenate([bidx(b) for f in ('ix', 'md', 'rg', 'pk') for b in FB[f]] + [hidx()]); push(h, S, N, .03, idx=I); thumb(h, S, c + np.array([-.006, .004, .012])); return h
PI = np.pi
def pinch_R(S, k, r=.0098, A=(.749, -.649, .250)):
    """노리쇠 손잡이(가운데 k, 축 A)를 검지·중지와 엄지로 마주 잡음. 손 자리·돌림·손가락을 한꺼번에 풂.
    아래팔은 오른쪽 아래·뒤에서 올라옴 (손목에서 팔꿈치 쪽 = -F)"""
    from scipy.optimize import least_squares
    A = u(A); F0 = u((-.36, .44, -.82)); e1 = u(np.cross(A, (0, 1, 0))); e2 = np.cross(A, e1); pm = np.array([-.004, -.040, -.110]); ids = [np.concatenate([bidx(b) for b in FB[f]])[::4] for f in FN] + [hidx()[::5]]
    def mk(x):
        F = u(F0 + [x[3], x[4], 0]); n1 = u(np.cross(F, (0, 1, 0))); n2 = np.cross(n1, F); N = np.cos(x[5]) * n1 + np.sin(x[5]) * n2; h = Hand('R'); h.place(F, N, k + x[:3], palm=pm)
        h.f.update(ix=list(x[7:11]) + [0], md=list(x[11:15]) + [0], th=list(x[15:20])); c = float(np.mean(x[11:14])); h.f.update(rg=[x[11] + .15, x[12] + .12, x[13] + .05, 0, 0], pk=[x[11] + .28, x[12] + .2, x[13] + .1, -.05, 0]); return h
    lo = np.array([-.035]*3 + [-.25, -.25, -9, -9] + [-.3, 0, 0, -.12]*2 + [-.35, -.15, -.15, -.6, -.9]); hi = np.array([.035]*3 + [.25, .25, 9, 9] + [1.5, 1.6, 1.0, .25]*2 + [1.2, 1.2, 1.1, .6, .9]); rest = np.array([.55, .75, .4, 0]*2 + [.3, .3, .2, 0, 0])
    def res(x, hard=0):
        h = mk(x); d = np.cos(x[6]) * e1 + np.sin(x[6]) * e2; W = h.world(); o = []
        for f, t, s in (('ix', k - A * .007, 1), ('md', k + A * .009, 1), ('th', k - A * .001, -1)): o += list((pad(h, f) - t - s * d * r) * 1000); o += list((-W[FB[f][2]][:3, 1] + s * d) * 2.5)
        o += list((x[7:20] - rest) * 1.2) + [x[3] * 6, x[4] * 6, max(0, d[2] + .35) * 14]   # 손가락은 앞쪽에 걸려야 당길 수 있음
        if hard:
            for q in ids: p = np.sort(S.sd(h.skin(q)))[:6]; o += list(np.minimum(0, p - .0002) * 1000 * hard)
        return np.array(o)
    C = []
    for ro in np.linspace(0, 2 * PI, 10, endpoint=False):
        for ph in np.linspace(0, 2 * PI, 8, endpoint=False):
            x0 = np.concatenate([[0, 0, 0, 0, 0, ro, ph], rest]); q = least_squares(res, x0, bounds=(lo, hi), max_nfev=14, x_scale=np.concatenate([[.01]*3, [.1, .1, .3, .3], [.3]*13])); C.append((q.cost, q.x))
    C.sort(key=lambda q: q[0]); D = []
    for c, x in C[:5]: q = least_squares(res, x, bounds=(lo, hi), max_nfev=25, diff_step=1e-3, kwargs=dict(hard=1.5), x_scale=np.concatenate([[.01]*3, [.1, .1, .3, .3], [.3]*13])); D.append((q.cost, q.x)); h = mk(q.x); print('    노리쇠', round(c, 1), round(q.cost, 1), q.x[:7].round(2), {f: round(np.linalg.norm(res(q.x)[6*i:6*i+3]), 1) for i, f in enumerate(('ix', 'md', 'th'))})
    return mk(min(D, key=lambda q: q[0])[1])
def build(name):
    reset(); M = importlib.import_module('gun_' + name if name not in ('parts', 'gear') else name); return M, M.build()
def solve(name):
    M, G = build(name); R = {}; H = {}; part = lambda *n: [o for k in n if k in G for o in G[k].objs]; stat = part('body', 'bolt', 'charge', 'sel', 'br_std', 'pump', 'latch', 'gate', 'valve'); S = Solid(stat + part('trigger')); piv = lambda k: g3(G[k].pivot); so = lambda k, e: g3(G[k].empties[e][0])
    def add(k, h, node, S2): R[k] = out(h, node, piv(node) if node in G else (0, 0, 0)); R[k]['d'] = round(report(h, S2, k) * 1000, 2); H[k] = h
    tr = {'launcher': (0, .0455, .0030)}.get(name, (0, .0535, .0035)); o = {} if 'fore' in sys.argv or 'bolt' in sys.argv else grip_R(S, tr, -.002 if name == 'sniper' else 0.)
    for k in o: add(k, o[k][0], 'body', S)
    if 'only' in sys.argv: return M, G, R, H
    # 총마다 (밑면 높이, 쥐는 자리, 윗면)
    # 밑면, 엄지 끝의 앞뒤 자리, 윗면, 덮개 앞뒤 끝
    hg = dict(rifle=(.0490, -.345, .106, (-.39, -.10)), smg=(.0370, -.262, .100, (-.285, -.09)), shotgun=(.0170, -.335, .058, (-.35, -.21)), sniper=(.0360, -.345, .088, (-.395, -.10)), launcher=(.0530, -.315, .118, (-.37, -.17)), burner=(.0340, -.345, .100, (-.375, -.16)), cryo=(.0375, -.308, .098, (-.345, -.15)))[name]
    S3 = Solid([x for x in stat]); 'bolt' in sys.argv or add('fore', wrap_L(S3, *hg), 'pump' if name == 'shotgun' else 'body', S3)
    if 'fore' in sys.argv: return M, G, R, H
    for m in [k for k in G if k[:3] in ('mg_', 'cn_')]:
        if 'bolt' in sys.argv or name in ('shotgun', 'launcher'): break
        SM = Solid(G[m].objs); p = piv(m); lo = np.min([a for a, _, _, _ in SM.L], 0); hi = np.max([b for _, b, _, _ in SM.L], 0); bot = lo[1]
        if m[:3] == 'cn_': L = p[1] - bot; r = (hi[0] - lo[0]) / 2; h = fist_L(SM, (0, p[1] - L * .52, p[2]), F=(.10, .30, -.95), N=(1, .05, .12), r=r); thumb(h, SM, (-.004, p[1] - L*.52 + .045, p[2] + r + .002) if 0 else (r * .2 - .010, p[1] - L*.52 + .040, p[2] + r * .95))
        elif m == 'mg_drum': h = fist_L(SM, (0, bot + .052, p[2] - .004), F=(.05, .42, -.90), N=(1, .10, .05), r=.024); thumb(h, SM, (-.012, bot + .088, p[2] + .050))
        else:
            zc = p[2] - ({'rifle': .020, 'smg': .012, 'sniper': .002}[name]) * (1.3 if m == 'mg_ext' else .7); hy = bot + (.050 if name != 'sniper' else .030); h = fist_L(SM, (0, hy, zc + .010), F=(.06, .38, -.92), N=(1, .06, .10), r=.011); thumb(h, SM, (-.012, hy + .040, zc + (.032 if name != 'smg' else .018)))
        add('hold_' + m, h, m, SM)
    if 'charge' in G: SC = Solid(G['charge'].objs + G['body'].objs); c = piv('charge'); add('charge', hook_L(SC, c + [-.014, .0, -.004]), 'charge', SC)
    if name == 'sniper':   # 오른손으로 노리쇠 손잡이
        SB = Solid(part('bolt', 'body')); k = np.array([.0560, .0780 - .0430, .0385]); add('bolt', pinch_R(SB, k), 'bolt', SB)
    if 'bolt' in sys.argv: return M, G, R, H
    if name in ('shotgun', 'launcher'):   # 탄을 쥔 왼손 (탄의 자리가 기준)
        nd = 'shell' if name == 'shotgun' else 'round'; SS = Solid(G[nd].objs); L, r = (.060, .010) if name == 'shotgun' else (.0865, .0205)
        def mk(x): h = Hand('L'); h.place((.55 + x[3], .55 + x[4], -.62), (.55, .70, .40), (x[0], -r - .010 + x[1], -L*.40 + x[2]), palm=(.018, -.018, -.112) if name == 'shotgun' else (.012, -.018, -.100)); return h
        h = search(SS, mk, [.014, .014, .014, .3, .3], 50, palm=.1, curl=.9); thumb(h, SS, (-r * .8, r * .35, -L * .18)); add('hold_' + nd, h, nd, SS)
    if name == 'launcher': SY = Solid(G['mg_std'].objs); h = Hand('L'); c = piv('mg_std'); h.place((.25, .55, -.80), (.95, .25, -.1), (-.056, .060, -.085)); push(h, SY, (1, .1, 0), .03); [close(h, SY, f) for f in FN[1:]]; thumb(h, SY, (-.040, .095, -.050)); add('cyl', h, 'mg_std', SY)
    return M, G, R, H
def solve_parts():
    M, G = build('parts'); R = {}; H = {}
    for k in ('gr_vert', 'gr_stub', 'gr_ang', 'gr_pod'):
        S = Solid(G[k].objs)
        if k == 'gr_ang': bpy.ops.mesh.primitive_cube_add(size=1, location=(0, .02, .030)); g = bpy.context.object; g.scale = (.044, .30, .058); bpy.ops.object.transform_apply(location=True, scale=True); S = Solid(list(G[k].objs) + [g]); bpy.data.objects.remove(g); h = wrap_L(S, -.022, -.062, .057, (-.16, .10), yt=.030)   # 위에 덮개가 있는 셈 치고 감쌈
        elif k == 'gr_pod': continue
        else: y = -.050 if k == 'gr_vert' else -.030; h = fist_L(S, (0, y, .002), F=(.22, .12, -.96), N=(.96, .05, .22), r=.015); thumb(h, S, (.006, y + .020, .018))
        R[k] = out(h, k); R[k]['d'] = round(report(h, S, k) * 1000, 2); H[k] = h
    return M, G, R, H
def solve_gear():
    M, G = build('gear'); R = {}; H = {}; S = Solid(G['grenade'].objs + G['lever'].objs); mk = lambda x: (lambda h: h.place((.05 + x[3], .30 + x[4], -.95), (-1, x[5], -.1), (.040 + x[0], -.006 + x[1], .004 + x[2])))(Hand('R')); h = search(S, mk, [.012, .012, .016, .3, .25, .25], 90, curl=1.5); thumb(h, S, (-.014, .018, .032)); R['grenade'] = out(h, 'grenade'); H['grenade'] = h; report(h, S, 'grenade')
    p = g3(G['pin'].pivot) + [-.006, -.012, .004]; S2 = Solid(G['pin'].objs); h = Hand('L'); h.place((.85, .25, -.45), (.35, -.20, .90), p, palm=(.030, -.014, -.128)); h.f.update(ix=[.35, .9, .7, 0, 0], md=[.9, 1.2, .8, 0, 0], rg=[1.1, 1.3, .9, 0, 0], pk=[1.15, 1.35, .9, .05, 0]); thumb(h, S2, p + [-.004, .006, .010]); R['pin'] = out(h, 'pin', g3(G['pin'].pivot)); H['pin'] = h
    S = Solid(G['knife'].objs); h = Hand('R'); h.place((-.55, .0, -.83) if 0 else (-.96, .12, -.25), (.10, -.95, -.25) if 0 else (-.20, .1, -.97), (.0, .0, .004)); 
    # 망치 쥐기: 칼자루가 손가락과 직각
    h.place((-.15, .97, -.15), (-1, -.15, 0), (.018, .0, .004)); push(h, S, (-1, -.15, 0), .03); [close(h, S, f) for f in FN[1:]]; thumb(h, S, (-.006, .0155, -.030)); R['knife'] = out(h, 'knife'); H['knife'] = h; report(h, S, 'knife'); return M, G, R, H
def hand_obj(h, nm):
    P = h.skin(); T = HT.reshape(-1, 3); me = bpy.data.meshes.new(nm); me.from_pydata([(p[0], -p[2], p[1]) for p in P], [], (T if h.side == 'L' else T[:, ::-1]).tolist()); o = bpy.data.objects.new(nm, me); bpy.context.scene.collection.objects.link(o); me.polygons.foreach_set('use_smooth', [True]*len(me.polygons)); m = mat('handL' if h.side == 'L' else 'handR'); me.materials.append(m); return o
def picture(name, G, H):
    import shot; shot.SIMPLE.update(handL=(.20, .24, .17, 0, .7), handR=(.28, .2, .14, 0, .7)); objs = {k: p.join() for k, p in G.items()}; hs = {k: hand_obj(h, 'H_' + k) for k, h in H.items()}; shot.simple(); shot.env(); bpy.context.scene.cycles.samples = 16; n = 0; from PIL import Image; fs = []
    V = [((-.9, .35, .05), 'L'), ((.9, .30, .05), 'R'), ((-.25, -.55, .32), 'V'), ((.1, .2, -.9), 'D')]
    for k, h in H.items():
        node = R0[k]['n']; c = h.skin(hidx()).mean(0); c = Vector((c[0], -c[2], c[1])) + Vector((0, .02, .01)); base = ['body', 'bolt', 'charge', 'sel', 'trigger', 'br_std', 'pump', 'latch', 'valve', 'iron_r', 'iron_f', 'gate']; show = {node} if (k.startswith('hold') or k.startswith('gr_') or name == 'gear') else set(base) | {node, 'mg_std'} - ({'mg_std'} if k == 'x' else set())
        if name == 'gear': show = {'grenade', 'lever', 'pin'} if k != 'knife' else {'knife'}
        for q, o in objs.items(): o.hide_render = q not in show
        for q, o in hs.items(): o.hide_render = q != k and not (q == 'grip' and k not in ('safe', 'bolt') and not k.startswith('hold'))
        for d, t in (V if k != 'fore' else [((-.9, .05, .12), 'L'), ('cam', 'F'), ((.75, .35, -.45), 'R'), ((-.35, .5, -.75), 'D')]): shot.cam(Vector((-.082, -.235, .180)) if d == 'cam' else c + Vector(d).normalized() * .40, c, lens=62 if d == 'cam' else 52, res=(480, 360)); f = f'{OUT}/ps_{name}_{n}.jpg'; shot.shoot(f); fs.append(f); n += 1
    S = Image.new('RGB', (4*480, len(H)*360)); [S.paste(Image.open(f), (i % 4 * 480, i // 4 * 360)) for i, f in enumerate(fs)]; S.save(f'{OUT}/pose_{name}.jpg', quality=82); [os.remove(f) for f in fs]
if __name__ == '__main__':
    n = sys.argv[1]; t = time.time(); M, G, R0, H = {'parts': solve_parts, 'gear': solve_gear}.get(n, lambda: solve(n))(); json.dump(R0, open(f'{OUT}/pose_{n}{"_t" if "only" in sys.argv or "fore" in sys.argv or "bolt" in sys.argv else ""}.json', 'w')); print(n, len(R0), round(time.time() - t, 1), '초')
    if 'shot' in sys.argv: picture(n, G, H)
