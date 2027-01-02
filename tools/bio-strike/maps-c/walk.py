"""실제 충돌 상자로 걸어 보기: python walk.py ruin ward rail
phys.js 와 같은 규칙(턱 .45, 키 1.7, 반지름 .3, 경사로 쐐기)으로 0.25m 칸을 채워 나가며 갈 수 있는 곳을 찾고, 시작점·감염체 자리·물건·임무 길이 모두 이어지는지, 떨어져 갇히는 곳이 있는지 봄"""
import json, sys, collections, numpy as np
G = 'C:/Dev/test-mod/games/bio-strike/maps/' if len(sys.argv) < 99 else ''; Q = .25; STEP = .45; HT = 1.7; RAD = .28
def load(id):
    J = json.load(open(G + id + '.json', encoding='utf8')); S = J['S']; n = int(2 * S / Q); B = [(b[0] - b[3] / 2, b[1], b[2] - b[5] / 2, b[0] + b[3] / 2, b[1] + b[4], b[2] + b[5] / 2) for b in J['boxes']]
    for d in J['doors']: pass   # 문은 열 수 있으므로 없는 것으로 봄
    for p in J['props']: B += [(b[0] - b[3] / 2, b[1], b[2] - b[5] / 2, b[0] + b[3] / 2, b[1] + b[4], b[2] + b[5] / 2) for b in p['boxes']] if p['kind'] != 'glass' else []
    return J, S, n, np.array(B), J['ramps']
def cells(J, S, n, B, R):
    """칸마다 설 수 있는 높이들"""
    X = -S + (np.arange(n) + .5) * Q; tops = [[[0.] for _ in range(n)] for _ in range(n)]; sol = [[[] for _ in range(n)] for _ in range(n)]
    def rng(a, b, pad): return max(0, int(np.ceil((a - pad + S) / Q - .5))), min(n - 1, int(np.floor((b + pad + S) / Q - .5)))
    for b in B:
        i0, i1 = rng(b[0], b[3], RAD * .8); k0, k1 = rng(b[2], b[5], RAD * .8); a0, a1 = rng(b[0], b[3], .0); c0, c1 = rng(b[2], b[5], .0)
        for i in range(i0, i1 + 1):
            for k in range(k0, k1 + 1):
                sol[i][k].append((b[1], b[4]))
                tops[i][k].append(b[4])
    for r in R:
        x, y, z, w, h, d, dr = r[:7]; i0, i1 = rng(x - w / 2, x + w / 2, 0); k0, k1 = rng(z - d / 2, z + d / 2, 0)
        for i in range(i0, i1 + 1):
            for k in range(k0, k1 + 1): t = {'+x': (X[i] - x) / w + .5, '-x': .5 - (X[i] - x) / w, '+z': (X[k] - z) / d + .5, '-z': .5 - (X[k] - z) / d}[dr]; yy = y + h * min(1, max(0, t)); tops[i][k].append(yy); sol[i][k].append((y, yy - .02))
    out = {}
    for i in range(n):
        for k in range(n):
            v = []
            for t in sorted(set(round(q, 3) for q in tops[i][k])):
                if t < 12 and not any(a < t + HT and b > t + STEP + .01 for a, b in sol[i][k]): v.append(t)
            # 턱 안쪽에 낀 낮은 면은 위 면으로 올라섬
            w = []
            for t in v:
                up = max([b for a, b in sol[i][k] if a < t + HT and t + .002 < b <= t + STEP + .01], default=None)
                if up is None: w.append(t)
            out[i, k] = w
    return out, X
def main(id):
    J, S, n, B, R = load(id); C, X = cells(J, S, n, B, R); idx = lambda p: (min(n - 1, max(0, int((p[0] + S) / Q))), min(n - 1, max(0, int((p[2] + S) / Q)))); xyz = lambda p: [p[0], p[2] if len(p) > 2 else 0, p[1]] if isinstance(p, list) else [p['x'], p.get('y', 0), p['z']]
    def at(p):
        i, k = idx(p); best = None
        for a in range(-2, 3):
            for c in range(-2, 3):
                for t in C.get((i + a, k + c), []):
                    d = abs(t - p[1]) + .15 * (abs(a) + abs(c))
                    if abs(t - p[1]) < .6 and (best is None or d < best[0]): best = (d, (i + a, k + c, t))
        return best and best[1]
    def flood(src, rev=False):
        seen = {src}; q = collections.deque([src])
        while q:
            i, k, t = q.popleft()
            for a, c in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                for u in C.get((i + a, k + c), []):
                    if rev: ok = t - u <= STEP + .01 and u - t <= 12   # u 에서 t 로 갈 수 있나
                    else: ok = u - t <= STEP + .01
                    if not ok: continue
                    hi = max(t, u); lo = min(t, u); side = (i + a, k + c) if u < t else (i, k)
                    if any(lo + STEP < z < hi and z != lo for z in C.get(side, [])) : continue   # 사이에 다른 바닥
                    s = (i + a, k + c, u)
                    if s not in seen: seen.add(s); q.append(s)
        return seen
    P0 = [(n_, xyz(p)) for n_ in ('spawns', 'mspawns', 'picks') for p in J[n_]] + [('장치', s['p']) for s in J['stations'] + J['uses']] + [(k, p if isinstance(p[0], (int, float)) else q) for k, v in J['objs'].items() for p in [v] for q in (v if not isinstance(v[0], (int, float)) else [v])]
    P0.append(('boss(생존)', J['boss'])); src = next(a for a in (at(p) for _, p in P0) if a); F = flood(src); V = flood(src, True); bad = []
    for nm, p in P0:
        a = at(p[:3]); w = '' if a else '설 수 없음'
        if nm == '장치' : a = next((z for z in (at([p[0] + dx, p[1], p[2] + dz]) for dx in (-1, 0, 1) for dz in (-1, 0, 1)) if z and z in F), None); w = '' if a else '다가갈 수 없음'
        if a and a not in F: w = '갈 수 없음'
        elif a and a not in V: w = '돌아올 수 없음'
        if w: bad.append((nm, [round(float(v), 2) for v in p[:3]], w))
    trap = [s for s in F if s not in V]; cl = collections.Counter((round(X[i] / 2) * 2, round(t, 1), round(X[k] / 2) * 2) for i, k, t in trap)
    lv = collections.Counter(round(t) for _, _, t in F); print(f'{id}: 칸 {len(F)} 넓이 {len(F) * Q * Q:.0f}m2 높이별 {dict(sorted(lv.items()))} | 문제 {len(bad)} | 갇히는 칸 {len(trap)} {cl.most_common(6)}')
    for b in bad: print('   ', *b)
    edge = [s for s in F if (s[0] < 2 or s[1] < 2 or s[0] > n - 3 or s[1] > n - 3)]; print('   가장자리 닿은 칸', len(edge), [(round(X[i]), round(X[k]), round(t, 1)) for i, k, t in edge[:: max(1, len(edge) // 5)]][:5]); return F, C, X
if __name__ == '__main__': [main(i) for i in sys.argv[1:]]
