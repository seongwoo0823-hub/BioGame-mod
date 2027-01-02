"""보이는 것과 부딪히는 것 견주기 (서버 없이).  python solid.py <맵> [--fix]   전장을 다시 지으면(seoul.py 따위) --fix 를 꼭 다시 돌린다
 --fix: 뚫리는 물건(배관·여행 가방 따위)에 충돌 상자를 넣어 <맵>.json 에 더함(auto 개). 사람·감염체가 다니던 자리가 끊기면 그 상자는 뺌. 커튼처럼 얇은 것은 그대로
 시작 자리에서 걸어갈 수 있는 모든 자리(0.4m 칸)를 구한 뒤
 뚫림: 서 있는 몸이 보이는 단단한 면을 파고드는 곳   안 보이는 벽: 막혔는데 그 자리에 보이는 것이 없는 곳   떠 있음: 받쳐 주는 것과 떨어진 조각"""
import sys, json, struct, numpy as np; from collections import deque; from scipy.spatial import cKDTree; from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
OUT, GAME = 'C:/Unreal/StrikeBake/out/maps/', 'C:/Dev/test-mod/games/bio-strike/maps/'; rng = np.random.default_rng(1); C, R, H, STEP = .4, .3, 1.7, .5
def glb(f):
    d = open(f, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); b = d[28 + n:]; A = J['accessors']; p = J['meshes'][0]['primitives'][0]
    def g(i): a = A[i]; v = J['bufferViews'][a['bufferView']]; k = {'VEC3': 3, 'SCALAR': 1}[a['type']]; return np.frombuffer(b, {5126: 'f4', 5125: 'u4'}[a['componentType']], a['count'] * k, v.get('byteOffset', 0)).reshape(-1, k)
    return g(p['attributes']['POSITION']).astype(float), g(p['indices']).reshape(-1, 3).astype(int)
def sample(P, F, step):
    T = P[F]; a = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) / 2; n = np.maximum(1, np.ceil(a / step ** 2)).astype(int); i = np.repeat(np.arange(len(F)), n); u, v = rng.random((2, len(i))); w = u + v > 1; u[w], v[w] = 1 - u[w], 1 - v[w]; t = T[i]; return t[:, 0] + u[:, None] * (t[:, 1] - t[:, 0]) + v[:, None] * (t[:, 2] - t[:, 0]), i
def groups(p, r, lim=6, top=14):
    if not len(p): return []
    p = np.unique(np.round(p / .1).astype(int), axis=0) * .1; q = cKDTree(p).query_pairs(r, output_type='ndarray'); _, l = cc(coo_matrix((np.ones(len(q)), (q[:, 0], q[:, 1])), (len(p), len(p))), False); c = np.bincount(l); return [(int(c[k]), p[l == k].min(0).round(1).tolist(), p[l == k].max(0).round(1).tolist()) for k in np.argsort(-c)[:top] if c[k] >= lim], int((c >= lim).sum())
m = sys.argv[1]; FIX = '--fix' in sys.argv; J = json.load(open(GAME + m + '.json', encoding='utf8')); P, F = glb(OUT + m + '_solid.glb'); S = J['S']; J['boxes'] = J['boxes'][:len(J['boxes']) - (J.pop('auto', 0) if FIX else 0)]; c = P[F].mean(1); F = F[(np.abs(c[:, [0, 2]]) < S + 1).all(1) & (c[:, 1] < 14)]; base = J.get('floorY', 0) or 0
B = [b[:6] for b in J['boxes']] + [b for q in J['props'] for b in q['boxes']]
for r in J['ramps']:                                    # 비탈은 계단으로
    n = 12; ax = 0 if r[6][1] == 'x' else 1; up = r[6][0] == '+'
    for i in range(n): t = (i + .5) / n - .5; hh = r[4] * ((i + 1) / n if up else (n - i) / n); B.append([r[0] + (t * r[3] if ax == 0 else 0), r[1], r[2] + (t * r[5] if ax else 0), r[3] / n if ax == 0 else r[3], hh, r[5] / n if ax else r[5]])
B = np.array(B, float); lo = np.stack([B[:, 0] - B[:, 3] / 2, B[:, 1], B[:, 2] - B[:, 5] / 2], 1); hi = np.stack([B[:, 0] + B[:, 3] / 2, B[:, 1] + B[:, 4], B[:, 2] + B[:, 5] / 2], 1)
N = int(2 * S / C); X = lambda i: -S + (i + .5) * C
def flood(lo, hi, R):
    """시작 자리에서 걸어갈 수 있는 자리와, 막은 상자"""
    cell = [[] for _ in range(N * N)]; memo = {}
    for k in range(len(lo)):
        a = np.clip(((lo[k, [0, 2]] - R + S) / C - .5).astype(int), 0, N - 1); b = np.clip(((hi[k, [0, 2]] + R + S) / C + .5).astype(int), 0, N - 1)
        for i in range(a[0], b[0] + 1):
            for j in range(a[1], b[1] + 1): cell[i * N + j].append((k, *lo[k].tolist(), *hi[k].tolist()))
    def near(i, j):
        if (i, j) not in memo: x, z = X(i), X(j); memo[i, j] = [b for b in cell[i * N + j] if max(b[1] - x, x - b[4], 0) ** 2 + max(b[3] - z, z - b[6], 0) ** 2 < R * R]
        return memo[i, j]
    def stand(i, j, y):
        k = near(i, j); f = base
        for b in k:
            if f < b[5] <= y + STEP: f = b[5]
        w = [b[0] for b in k if b[5] > f + .01 and b[2] < f + H]; return (None, w) if w else (f, None)
    seen, block, Q = {}, [], deque()
    for s in J['spawns'] + J['mspawns']:
        for di, dj in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
            i, j = int((s[0] + S) / C) + di, int((s[1] + S) / C) + dj; f, _ = stand(i, j, s[2] if len(s) > 2 else 0)
            if f is not None: Q.append((i, j, f)); seen[i, j, round(f, 2)] = 1; break
    while Q:
        i, j, y = Q.popleft()
        for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            u, v = i + a, j + b
            if not (0 <= u < N and 0 <= v < N): continue
            f, w = stand(u, v, y)
            if f is None: block.extend((X(i), y, X(j), a, b, k) for k in w); continue
            if (u, v, round(f, 2)) not in seen: seen[u, v, round(f, 2)] = 1; Q.append((u, v, f))
    return seen, block
seen, block = flood(lo, hi, R)
W = np.array([(X(i), y, X(j)) for i, j, y in seen]); c = P[F].mean(1); sp, si = sample(P, F, .1); V = cKDTree(sp)
FI = np.nonzero((np.abs(c[:, [0, 2]]) < S).all(1))[0]; pt, pi = sample(P, F[FI], .1); d = np.full(len(pt), False); K = cKDTree(W[:, [0, 2]])
for s in range(0, len(pt), 200000):
    q = pt[s:s + 200000]; dd, ii = K.query(q[:, [0, 2]], k=8, distance_upper_bound=.2, workers=4); ok = ii < len(W); h = q[:, 1:2] - W[np.minimum(ii, len(W) - 1), 1]; d[s:s + 200000] = (ok & (h > .55) & (h < 1.6)).any(1)
thru = pt[d]; iv = []
if block:
    b = np.array(block); k = b[:, 5].astype(int); x = b[:, 0] + b[:, 3] * .35; z = b[:, 2] + b[:, 4] * .35; top = np.minimum(hi[k, 1], b[:, 1] + 1.7); bot = np.maximum(lo[k, 1], b[:, 1] + .3); q = np.stack([np.clip(x, lo[k, 0], hi[k, 0]), (top + bot) / 2, np.clip(z, lo[k, 2], hi[k, 2])], 1); w = (np.abs(q[:, [0, 2]]) < S - .3).all(1) & (top > bot); q = q[w]; dd, _ = V.query(q, distance_upper_bound=.45, workers=4); iv = q[~np.isfinite(dd)]
dyn = np.array([[q['p'][0], q['p'][2]] for q in J['props'] + J['stations']]).reshape(-1, 2); iv = iv[[not len(dyn) or np.hypot(*(dyn - p[[0, 2]]).T).min() > 1.1 for p in iv]] if len(iv) else iv      # 부서지는 물건·장치는 따로 그려지므로 뺌
u, w = np.unique(np.round(P / .012).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); E = w[F]; _, lab = cc(coo_matrix((np.ones(len(E) * 2), (np.r_[E[:, 0], E[:, 1]], np.r_[E[:, 1], E[:, 2]])), (len(u), len(u))), False); _, L = np.unique(lab[E[:, 0]], return_inverse=True); sl = L[si]; n2 = np.full(L.max() + 1, 1e9); dd, ii = V.query(sp, k=16, distance_upper_bound=.3, workers=4); ot = np.where(ii < len(sp), sl[np.minimum(ii, len(sp) - 1)], -1); dd = np.where((ot >= 0) & (ot != sl[:, None]), dd, 1e9).min(1); np.minimum.at(n2, sl, dd); cnt = np.bincount(sl); fl = [(k, sp[sl == k]) for k in np.nonzero((n2 > .17) & (cnt < 4000))[0]]; fl = [q for _, q in fl if (np.abs(q[:, [0, 2]]) < S).all()]
(g1, n1), (g2, n3) = groups(thru, .25) or ([], 0), groups(np.array(iv), .6, 2) or ([], 0); print(f'== {m}  걷는 자리 {len(W)}  뚫림 {n1}곳  안 보이는 벽 {n3}곳  떠 있는 조각 {len(fl)}')
for n, a, b in g1: print('  뚫림', n, a, b)
for n, a, b in g2: print('  안보임', n, a, b)
for q in sorted(fl, key=lambda e: -len(e))[:10]: print('  떠있음', len(q), q.min(0).round(2).tolist(), q.max(0).round(2).tolist())
if FIX:
    add = []
    for k in np.unique(L[FI[pi[d]]]):                   # 뚫리는 면이 든 조각마다
        v = P[np.unique(F[L == k])]; q = pt[d & (L[FI[pi]] == k)]
        if len(v) > 6000: continue
        t = sp[sl == k]
        for s in {tuple(np.floor(a / 1.2).astype(int)) for a in q[:, [0, 2]]}:    # 긴 것은 1.2m 칸으로 나눔
            e = t[(np.floor(t[:, [0, 2]] / 1.2).astype(int) == s).all(1)]; w = q[(np.floor(q[:, [0, 2]] / 1.2).astype(int) == s).all(1)]; c0 = W[K.query(w[:, [0, 2]])[1]][:, 1]; y = np.median(c0); e = e[(e[:, 1] > y + .05) & (e[:, 1] < y + 1.9)]
            if len(e) < 12: continue
            a, b = np.percentile(e, 1, axis=0), np.percentile(e, 99, axis=0); z = b - a
            if min(z[0], z[2]) < .11 or max(z[0], z[2]) > 1.3 or z[1] < .35: continue
            fill = len(np.unique(np.round(e[:, [0, 2]] / .1).astype(int), axis=0)) * .01 / ((z[0] + .1) * (z[2] + .1))
            if any(np.hypot((a[0] + b[0]) / 2 - p[0], (a[2] + b[2]) / 2 - p[1]) < p[2] for p in J.get('noauto', [])): continue      # 길찾기 칸(1m)을 막는 자리: 전장 원본의 J['noauto'] = [[x, z, 반지름]]
            if fill < .3: continue                      # 비스듬한 막대처럼 속이 빈 것
            add.append([(a[0] + b[0]) / 2, a[1] if a[1] > y + .5 else y, (a[2] + b[2]) / 2, z[0], b[1] - (a[1] if a[1] > y + .5 else y), z[2], 0])
    add = [[round(float(v), 3) for v in b[:6]] + [0] for b in add]; box = lambda A: (np.array([[b[0] - b[3] / 2, b[1], b[2] - b[5] / 2] for b in A]), np.array([[b[0] + b[3] / 2, b[1] + b[4], b[2] + b[5] / 2] for b in A])); bad = 0
    if add:
        for r_ in (.3, .48):                            # 사람과 덩치 큰 감염체. 새 상자에서 먼 자리까지 끊기면 가까운 상자부터 뺌
            old = flood(lo, hi, r_)[0]; oc = np.array([(X(i), y, X(j)) for i, j, y in old])
            for _ in range(6):
                if not add: break
                a, b = box(add); now = flood(np.r_[lo, a], np.r_[hi, b], r_)[0]; lost = np.array([(X(i), y, X(j)) for i, j, y in old if (i, j, y) not in now]).reshape(-1, 3); g = np.array([np.maximum(np.maximum(a[:, [0, 2]] - p[[0, 2]], p[[0, 2]] - b[:, [0, 2]]), 0).max(1).min() for p in lost]) if len(lost) else np.zeros(0); far = lost[g > r_ + .45]
                if len(far) < 3: break
                dd = np.array([np.hypot(far[:, 0] - (b_[0]), far[:, 2] - b_[2]).min() for b_ in add]); z = dd < dd.min() + .6; bad += int(z.sum()); add = [b_ for b_, q in zip(add, z) if not q]
    J['boxes'] += add; J['auto'] = len(add); json.dump(J, open(GAME + m + '.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':')); print('  더한 상자', len(add), '길이 막혀 뺀 것', bad)
