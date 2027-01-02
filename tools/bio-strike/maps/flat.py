"""같은 자리에 겹친 면(벽+벽, 벽+문틀, 바닥+판) 찾기 → 면마다 앞뒤 순서(0~7).
모양은 옮기지 않는다. 순서는 꼭짓점 색의 네 번째 값에 32 씩 더해 두고, 게임(maps.js)이 그만큼만 깊이를 앞으로 당겨 그린다 → 두 면이 다투며 깜빡이지 않음.
   fight(P, F, O, own) : 겹친 짝 목록.  python flat.py <맵...> : 만들어 둔 GLB 를 다시 읽어 남은 다툼을 셈"""
import numpy as np
GAP = .0045                                             # 이보다 가까이 나란한 면은 다툰다고 봄 (파일이 2mm 격자)
def pairs(P, F):
    """나란하고 같은 쪽을 보며 실제로 겹치는 삼각형 짝 (i, j, 앞선 거리 i-j)"""
    T = P[F]; n = np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]); L = np.linalg.norm(n, axis=1); ok = L > 2e-5; idx = np.nonzero(ok)[0]; T = T[idx]; n = n[idx] / L[idx, None]; d = (T[:, 0] * n).sum(1)
    k = np.floor(n * 120 + .37).astype(int); _, g = np.unique(k, axis=0, return_inverse=True); g = g.ravel(); o = np.lexsort((d, g)); T, n, d, g, idx = T[o], n[o], d[o], g[o], idx[o]
    cut = np.nonzero((np.diff(g) != 0) | (np.diff(d) > GAP))[0] + 1; out = []
    for B in np.split(np.arange(len(g)), cut):
        if len(B) < 2: continue
        m = n[B[0]]; a = np.cross(m, [0, 1, 0] if abs(m[1]) < .9 else [1, 0, 0]); a /= np.linalg.norm(a); b = np.cross(m, a); Q = np.stack([T[B] @ a, T[B] @ b], 2); lo, hi = Q.min(1), Q.max(1); s = np.argsort(lo[:, 0]); B, Q, lo, hi = B[s], Q[s], lo[s], hi[s]
        e = np.searchsorted(lo[:, 0], hi[:, 0] - .002); c = np.maximum(e - np.arange(len(B)) - 1, 0); st = 0
        while st < len(B):
            en = st + 1; t = c[st]
            while en < len(B) and t + c[en] < 2000000: t += c[en]; en += 1
            i = np.repeat(np.arange(st, en), c[st:en]); st = en
            if not len(i): continue
            f = np.cumsum(c[i[0]:en]) - c[i[0]:en]; j = i + 1 + np.arange(len(i)) - np.repeat(f, c[i[0]:en]); w = (lo[j, 1] < hi[i, 1] - .002) & (hi[j, 1] > lo[i, 1] + .002) & (np.abs(d[B[i]] - d[B[j]]) < GAP); i, j = i[w], j[w]
            for t_ in (0, 1):               # 가르는 축이 있으면 안 겹침
                if not len(i): break
                X, Y = (j, i) if t_ else (i, j)
                E = np.roll(Q[X], -1, 1) - Q[X]; N = np.stack([E[..., 1], -E[..., 0]], 2); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-12; p = np.einsum('kav,kbv->kab', N, Q[X]); q = np.einsum('kav,kbv->kab', N, Q[Y]); w = (np.minimum(p.max(2), q.max(2)) - np.maximum(p.min(2), q.min(2)) > .003).all(1); i, j = i[w], j[w]
            if len(i): out.append(np.stack([idx[B[i]], idx[B[j]]], 1)); out[-1] = np.concatenate([out[-1], np.round((d[B[i]] - d[B[j]]) * 1e6).astype(int)[:, None]], 1)
    return np.concatenate(out) if out else np.zeros((0, 3), int)
def layers(P, F, O, area_of=None):
    """O: 삼각형마다 어느 면(빛조각)인지. 돌려줌: 면마다 순서, 짝 수, 못 푼 수"""
    R = pairs(P, F); nO = int(O.max()) + 1; A = np.bincount(O, np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2, nO); lay = np.zeros(nO, int)
    if not len(R): return lay, 0, 0
    a, b, d = O[R[:, 0]], O[R[:, 1]], R[:, 2]; same = a == b; a, b, d = a[~same], b[~same], d[~same]
    sw = np.where(np.abs(d) > 1000, d < 0, np.where(A[a] != A[b], A[a] > A[b], a > b)); hi, lo = np.where(sw, b, a), np.where(sw, a, b); E = np.unique(np.stack([hi, lo], 1), axis=0)     # 1mm 넘게 앞선 것, 아니면 작은 것이 앞
    for _ in range(12):
        nx = lay.copy(); np.maximum.at(nx, E[:, 0], np.minimum(7, lay[E[:, 1]] + 1))
        if (nx == lay).all(): break
        lay = nx
    for _ in range(6):                                  # 그래도 같은 순서면 비어 있는 번호로
        bad = E[lay[E[:, 0]] == lay[E[:, 1]]]
        if not len(bad): break
        for h, l in bad:
            if lay[h] == lay[l]:
                use = set(lay[E[E[:, 0] == h, 1]]) | set(lay[E[E[:, 1] == h, 0]]); fr = [v for v in range(7, -1, -1) if v not in use]
                if fr: lay[h] = fr[0]
    return lay, len(E), int((lay[E[:, 0]] == lay[E[:, 1]]).sum())
def mark(s, P, C, Q):
    """kit.build 에서 부름. C 의 네 번째 값에 32 x 순서 를 더함"""
    st = np.cumsum([0] + [len(p) for p in s.P]); var = np.arange(len(s.charts)); nx = len(var)
    for key, R in getattr(s, '_inst', {}).items():      # 되풀이되는 물건은 같은 면끼리 순서도 같아야 함(한 번만 저장하므로)
        q = [np.unique(np.concatenate([Q[st[e]:st[e + 1]] for e in r['e']])) for r in R]
        for v in q:
            if len(v) == len(q[0]): var[v] = var[q[0]]
    todo = {}
    for (k, cx, cz, lod, part), f in s.F.items():
        if k in ('tile', 'prop', 'gloss'): todo.setdefault(part, []).extend(f)
    tot = bad = 0; top = 0
    for part, f in todo.items():
        F = np.concatenate(f); O = var[Q[F[:, 0]]]; lay, n, b = layers(P, F, O); tot += n; bad += b; top = max(top, int(lay.max())); v = np.unique(F); C[v, 3] = np.round(C[v, 3]) + 32 * lay[var[Q[v]]]
    print(f'겹친 면 짝 {tot}, 못 푼 짝 {bad}, 가장 높은 순서 {top}'); return C
