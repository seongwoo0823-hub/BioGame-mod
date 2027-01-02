"""되풀이되는 것을 한 번만 저장: 본(<id>_i.glb) + 놓은 자리(<id>_i.bin). 굽기에는 모두 펼친 모양이 그대로 들어가고,
게임(maps/ruin.js 의 MAPINST)이 불러올 때 펼쳐서 원래 덩어리에 합침 → 그리기 수와 구운 빛은 같고 파일만 작아짐"""
import contextlib, json, struct, numpy as np, kit
class Inst:
    """kit.Map 에 섞어 쓰는 기록기. with s.inst(이름, x,y,z,yaw,...) 안에서 나온 것을 한 물건으로 기억"""
    def _emit(s, *a, **k):
        super()._emit(*a, **k); r = s.__dict__.setdefault('_rec', None)
        if r is not None: r['e'].append(len(s.P) - 1); r['f'].append(None)
    @contextlib.contextmanager
    def inst(s, key, x, y, z, yaw=0, pitch=0, roll=0, scale=1, tint=None):
        if s.part_ or s.__dict__.get('_rec') is not None: yield s; return
        with s.at(x, y, z, yaw, pitch, roll, scale): B = s.M[-1].copy()
        s._rec = dict(e=[], f=[], B=B, t=(1., 1., 1.) if tint is None else tuple(np.broadcast_to(np.asarray(tint, float), 3)))
        try: yield s
        finally: r, s._rec = s._rec, None; r['e'] and s.__dict__.setdefault('_inst', {}).setdefault(key, []).append(r)
    def flag(s, v):
        if s.__dict__.get('_rec') is not None: s._rec['f'][-1] = v
def quat(R):
    from scipy.spatial.transform import Rotation as Q
    return Q.from_matrix(R).as_quat()
def fine(P, F, keep=.9, small=.45):
    """이어진 조각마다 (넓이 / 면 수) 를 보고, 넓이의 keep 을 채우고 남는 잔 조각을 True 로. 멀리서는 안 그려도 티가 안 나는 것"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components as cc
    _, w = np.unique(np.round(P / .004).astype(np.int64), axis=0, return_inverse=True); w = w.ravel(); G = w[F]; n = w.max() + 1; e = np.concatenate([G[:, :2], G[:, 1:]]); _, lab = cc(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), False); c = lab[G[:, 0]]
    a = np.linalg.norm(np.cross(P[F[:, 1]] - P[F[:, 0]], P[F[:, 2]] - P[F[:, 0]]), axis=1) / 2; m = c.max() + 1; A = np.bincount(c, a, m); T = np.bincount(c, minlength=m); lo = np.full((m, 3), 1e9); hi = -lo
    for k in range(3): np.minimum.at(lo, c, P[F[:, k]]); np.maximum.at(hi, c, P[F[:, k]])
    d = np.where(T > 0, np.linalg.norm(hi - lo, axis=1), 0); o = np.argsort(-A / np.maximum(T, 1)); cum = np.cumsum(A[o]) / max(A.sum(), 1e-9); out = np.zeros(m, bool); out[o[cum > keep]] = 1; out &= d < .42   # 바퀴·잔해처럼 멀리서도 있어야 할 것은 남김
    return (out | (d < small) & (A / np.maximum(T, 1) < .01))[c]
def split(s, path, prim, pack, orig):
    X, Y, a, b, sw = pack; st = np.cumsum([0] + [len(p) for p in s.P]); nv = st[-1]; A = {k: np.zeros((nv, n)) for k, n in (('P', 3), ('N', 3), ('T', 2), ('U', 2), ('C', 4))}; fo = []
    for (k, f), p in zip(sorted(s.F.items(), key=lambda q: str(q[0])), prim):
        F = np.concatenate(f); u = np.unique(F); fo.append((k, F, u))
        for n in A: A[n][u] = p[n]
    L = np.concatenate(s.L); Q = np.concatenate(s.Q); own = np.full(nv, -1); G = []
    for key, R in getattr(s, '_inst', {}).items():
        if len(R) < 2: continue
        V = [np.concatenate([np.arange(st[e], st[e + 1]) for e in r['e']]) for r in R]; loc = lambda i: (A['P'][V[i]] - R[i]['B'][:3, 3]) @ np.linalg.inv(R[i]['B'][:3, :3]).T; p0 = loc(0); ok = [i for i in range(len(R)) if len(V[i]) == len(V[0]) and np.abs(loc(i) - p0).max() < .004 and np.abs(A['T'][V[i]] - A['T'][V[0]]).max() < 1e-4]
        if len(ok) < 2: continue
        g = len(G); G.append((key, [R[i] for i in ok], [V[i] for i in ok], p0))
        for i in ok: own[V[i]] = g * 100000 + ok.index(i)
    keep, faces = [], {}
    for (k, F, u), p in zip(fo, prim):
        o = own[F[:, 0]]; m = o < 0
        if k[4] is None:
            for g in np.unique(o[~m]):
                if g % 100000 == 0: faces.setdefault(int(g) // 100000, []).append((k[0], k[3], F[o == g]))
        if m.all(): keep.append(p); continue
        if not m.any(): continue
        v, f = np.unique(F[m], return_inverse=True); i = np.searchsorted(u, v); keep.append(dict(p, P=p['P'][i], N=p['N'][i], T=p['T'][i], U=p['U'][i], C=p['C'][i], A=p['A'][i], F=f.reshape(-1, 3)))
    # 되풀이되지 않는 것: 작은 조각을 가까이(lod 1)로 옮기고 같은 이름끼리 합침
    by, n0, n1 = {}, 0, 0
    for p in keep:
        pt, k, l, c = p['name'].split('|'); parts = [(p['name'], p['F'])]
        if pt == 's' and k in ('tile', 'prop') and l == '0' and '9' not in c: m = fine(p['P'], p['F'], 1.1, .5); n0 += len(m); n1 += int(m.sum()); parts = [(p['name'], p['F'][~m]), (f's|{k}|1|{c}', p['F'][m])]
        for nm, F in parts:
            if len(F): u, f = np.unique(F, return_inverse=True); by.setdefault(nm, []).append(dict({q: p[q][u] for q in 'PNTUCA'}, name=nm, F=f.reshape(-1, 3)))
    keep = []
    for nm, L_ in by.items():
        o = np.cumsum([0] + [len(q['P']) for q in L_]); keep.append(dict({q: np.concatenate([w[q] for w in L_]) for q in 'PNTUCA'}, name=nm, F=np.concatenate([w['F'] + b_ for w, b_ in zip(L_, o)])))
    print('잔 조각을 가까이로:', n1, '/', n0)
    out, head, blob = [], [], b''; W = s.lmres
    for g, (key, R, V, p0) in enumerate(G):
        v0 = V[0]; idx = {int(v): i for i, v in enumerate(v0)}; ch, cid = np.unique(Q[v0], return_inverse=True); Bi = np.linalg.inv(R[0]['B'][:3, :3]); n0 = A['N'][v0] @ Bi.T; n0 /= np.linalg.norm(n0, axis=1, keepdims=True) + 1e-9
        fl = np.concatenate([np.full(st[e + 1] - st[e], False) if f is None else np.broadcast_to(f, st[e + 1] - st[e]) for e, f in zip(R[0]['e'], R[0]['f'])]); C = A['C'][v0].copy(); C[fl, :3] /= np.sqrt(np.array(R[0]['t'])); l8 = np.round(np.clip(L[v0], 0, 1) * 255).astype(int); U = np.stack([(cid % 256 * 256 + l8[:, 0]), (cid // 256 * 256 + l8[:, 1])], 1) / 65535
        grp = {}
        H_ = []; FA = [q for q in faces.get(g, []) if q[1] == 0 and q[0] in ('tile', 'prop')]; rest = [q for q in faces.get(g, []) if not (q[1] == 0 and q[0] in ('tile', 'prop'))]
        if FA and sum(len(q[2]) for q in FA) > 90:
            al = np.vectorize(idx.get)(np.concatenate([q[2] for q in FA])); mf = fine(p0, al); i_ = 0
            for k, lod, F in FA: q = mf[i_:i_ + len(F)]; i_ += len(F); H_ += [(k, 0, F[~q]), (k, 1, F[q])]
        else: H_ = FA
        for k, lod, F in H_ + rest:
            if not len(F): continue
            J = np.vectorize(idx.get)(F); t = fl[J[:, 0]]
            for q in (0, 1):
                if (t == q).any(): grp.setdefault((k, lod, q), []).append(J[t == q])
        for (k, lod, q), f in grp.items(): f = np.concatenate(f); u, ff = np.unique(f, return_inverse=True); out.append(dict(name=f'{g}|{k}|{lod}|{q}', P=p0[u], N=n0[u], T=A['T'][v0][u], U=U[u], C=np.clip(C[u], 0, 1), A=A['P'][u] * 0, F=ff.reshape(-1, 3)))
        head.append([len(R), len(ch)])
        for r, v in zip(R, V):
            B = r['B']; sc = np.cbrt(np.linalg.det(B[:3, :3])); c, i0 = np.unique(Q[v], return_index=True); c = Q[v][[np.nonzero(cid == j)[0][0] for j in range(len(ch))]]
            blob += struct.pack('<3f4hf4B', *B[:3, 3], *np.round(quat(B[:3, :3] / sc) * 32767).astype(int), sc, *np.clip(np.round(np.sqrt(r['t']) / 2 * 255), 0, 255).astype(int), 0) + np.stack([X[c], Y[c], a[c] | (sw[c].astype(int) << 15), b[c]], 1).astype('<u2').tobytes()
    n = orig(path, keep); base = path[:-4]; m = orig(base + '_i.glb', out); h = json.dumps(dict(W=int(W), g=head, far=3), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(base + '_i.bin', 'wb').write(struct.pack('<I', len(h)) + h + blob)
    print(f'되풀이 {len(G)}가지 {sum(len(g[1]) for g in G)}개: 본 {m // 1024}KB 자리 {len(blob) // 1024}KB, 나머지 {n // 1024}KB'); return n + m + len(blob)
def build(s, sup, **k):
    o, pk = kit.write_glb, s._pack; got = {}
    def pack(*a, **q): got['p'] = pk(*a, **q); return got['p']
    s._pack = pack; kit.write_glb = lambda path, prim, *a, **q: split(s, path, prim, got['p'], o) if path.endswith(f'/{s.id}.glb') else o(path, prim, *a, **q)
    try: return sup(**k)
    finally: kit.write_glb = o; s._pack = pk
