"""1인칭 장갑 손과 소매: MakeHuman 기본 몸(CC0)의 손에 장갑을 씌우고 뼈대를 심어 hands.glb 로.
좌표는 게임식(손가락 -Z, 손등 +Y). 뼈의 자기 축도 같다: -Z 가 다음 마디, X 가 굽힘 축(굽힘 c → X 로 -c 회전)."""
import sys, os, json, struct, time
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np, bpy, bmesh
from mathutils import Vector, Matrix
from PIL import Image
import kit, shot, bake, pack
MH = os.environ.get('MH_DATA', 'C:/Unreal/StrikeBake/dl/mh/makehuman/data'); OUT = bake.OUT; GAME = bake.GAME; SC = .1085   # 장갑 낀 손 길이 약 19.6cm
FORE, UPPER = .262, .290   # 아래팔·위팔 길이 (어른 남자)
FN = ['th', 'ix', 'md', 'rg', 'pk']
def load():
    V, U, F, FU, g = [], [], [], [], None
    for l in open(MH + '/3dobjs/base.obj', encoding='utf-8'):
        p = l.split()
        if not p: continue
        if p[0] == 'v': V.append([float(x) for x in p[1:4]])
        elif p[0] == 'vt': U.append([float(x) for x in p[1:3]])
        elif p[0] == 'g': g = p[1]
        elif p[0] == 'f': q = [x.split('/') for x in p[1:]]; F.append((g, [int(x[0])-1 for x in q])); FU.append([int(x[1])-1 for x in q])
    V = np.array(V); 
    for l in open(MH + '/targets/macrodetails/universal-male-young-averagemuscle-averageweight.target', encoding='utf-8'):
        if l[0] != '#' and l.strip(): p = l.split(); V[int(p[0])] += [float(x) for x in p[1:4]]
    J = {}
    for g, f in F:
        if g.startswith('joint-l-'): J.setdefault(g[8:], set()).update(f)
    J = {k: V[list(s)].mean(0) for k, s in J.items()}; W = json.load(open(MH + '/rigs/default_weights.mhw', encoding='utf-8'))['weights']; return V, np.array(U), F, FU, J, W
def nrm(a): return a / np.linalg.norm(a, axis=-1, keepdims=True)
def frames():
    V, U, F, FU, J, W = load(); w = J['hand']; f = nrm((J['finger-3-1'] + J['finger-4-1']) / 2 - w); ac = nrm(J['finger-2-1'] - J['finger-5-1']); up = nrm(np.cross(ac, f))   # 왼손: 엄지 쪽이 +X
    x = nrm(np.cross(f, up)); up = np.cross(x, f); R = np.stack([x, up, -f])   # 행: 새 축
    if (R @ (J['finger-3-4'] - J['finger-3-1']))[1] > 0: R[1] *= -1; R[0] *= -1
    tr = lambda p: (np.asarray(p) - w) @ R.T * SC
    J = {k: tr(v) for k, v in J.items()}; e0 = J['elbow']; s0 = J['shoulder']; J['elbow'] = nrm(e0) * FORE; J['shoulder'] = J['elbow'] + nrm(s0 - e0) * UPPER
    return tr(V), U, F, FU, J, W
def skeleton(J):
    """이름, 부모, 월드 행렬(4x4)"""
    B = []
    def M(o, R): m = np.eye(4); m[:3, :3] = R; m[:3, 3] = o; return m
    def basis(d, up): z = -nrm(d); x = nrm(np.cross(up, z)); y = np.cross(z, x); return np.stack([x, y, z], 1)
    sh, el = J['shoulder'], J['elbow']; up = np.array([0, 1., 0]); B.append(('upper', None, M(sh, basis(el - sh, up)))); B.append(('fore', 'upper', M(el, basis(-el, up)))); B.append(('twist', 'fore', M(el * .45, basis(-el, up)))); B.append(('hand', 'fore', np.eye(4)))
    for i, n in enumerate(FN):
        P = [J[f'finger-{i+1}-{k}'] for k in (1, 2, 3, 4)]; ax = nrm(np.cross(P[1] - P[0], P[3] - P[1]))   # 굽는 평면
        if n != 'th': ax = ax * np.sign(ax[0]) * 1.; ax = nrm(ax * .6 + np.array([1, 0, 0]) * .4)
        else:
            c = J['finger-3-1'] * .5 + np.array([0, -.02, 0]); ax = np.cross(P[2] - P[1], c - P[1]); ax = nrm(ax)
        for k in range(3):
            d = P[k+1] - P[k]; z = -nrm(d); y = nrm(np.cross(z, ax))
            if n == 'th': pass
            x = np.cross(y, z); R = np.stack([x, y, z], 1); t = R @ np.array([0, np.sin(-.3), -np.cos(.3)]); 
            if n != 'th' and R[1, 1] < 0: R[:, 0] *= -1; R[:, 1] *= -1
            if n == 'th':   # 굽히면 손바닥 가운데로 가도록
                if np.dot(R[:, 1], c - P[1]) > 0: R[:, 0] *= -1; R[:, 1] *= -1
            B.append((f'{n}{k+1}', 'hand' if k == 0 else f'{n}{k}', M(P[k], R)))
    return B
def glove_src():
    """손과 손목까지의 면, UV, 뼈 가중치"""
    V, U, F, FU, J, W = frames(); B = skeleton(J); idx = {b[0]: i for i, b in enumerate(B)}; nv = len(V); w = np.zeros((nv, len(B)))
    def add(k, b, s=1.):
        for i, x in W.get(k + '.L', []): w[i, idx[b]] += x * s
    add('wrist', 'hand'); [add(f'metacarpal{i}', 'hand') for i in range(1, 5)]; add('lowerarm02', 'twist'); add('lowerarm01', 'fore')
    for i, n in enumerate(FN): [add(f'finger{i+1}-{k}', f'{n}{k}') for k in (1, 2, 3)]
    el = nrm(J['elbow']); d = V @ el; body = [(f, u) for (g, f), u in zip(F, FU) if g == 'body']; L = .075; keep = [(f, u) for f, u in body if w[f].sum(1).min() > .5 and d[f].max() < L + .02 and d[f].min() < L]
    vs = sorted({i for f, _ in keep for i in f}); re = {v: i for i, v in enumerate(vs)}; return V[vs], [[re[i] for i in f] for f, _ in keep], [[U[j] for j in u] for _, u in keep], w[vs] / w[vs].sum(1, keepdims=True), J, B
def to_obj(V, F, UV, W, name):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V], [], F); uv = me.uv_layers.new(name='UVMap'); k = 0
    for u in UV:
        for a in u: uv.data[k].uv = a; k += 1
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    for b in range(W.shape[1]):
        g = o.vertex_groups.new(name=str(b))
        for i in np.nonzero(W[:, b] > .002)[0]: g.add([int(i)], float(W[i, b]), 'REPLACE')
    return o
def arr(me, what, n, t=np.float32): a = np.zeros(n, t); me.foreach_get(what, a); return a
def verts(o): a = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3).astype(np.float64)
def norms(o): a = np.zeros(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('normal', a); return a.reshape(-1, 3).astype(np.float64)
def setv(o, v): o.data.vertices.foreach_set('co', v.astype(np.float32).ravel()); o.data.update()
def weights(o, n):
    w = np.zeros((len(o.data.vertices), n))
    for v in o.data.vertices:
        for g in v.groups: w[v.index, g.group] = g.weight
    return w
def sst(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def details(v, n, J, B, fine):
    """장갑 모양 내기: 부푼 천, 손등 보호대, 마디 주름, 봉제선, 손목 띠. 돌려줌: 밀어낼 양, 가죽·고무·띠 자리"""
    h = np.full(len(v), .0016); leather = np.zeros(len(v)); rubber = np.zeros(len(v)); strap = np.zeros(len(v)); thread = np.zeros(len(v)); dark = np.zeros(len(v)); el = nrm(J['elbow']); d = v @ el; along = np.zeros(len(v)); dash = lambda q: (np.sin(q * 2*np.pi / .0036) > -.45).astype(float); ln = lambda q, w: np.exp(-(q / w)**2)
    up = n[:, 1]; best = np.full(len(v), 9.); seg = np.zeros(len(v), int); T = np.zeros(len(v)); A = np.zeros(len(v)); bones = [(i, b) for i, b in enumerate(B) if b[0][:2] in FN]
    for i, b in bones:
        k = int(b[0][2]); f = FN.index(b[0][:2]); a = J[f'finger-{f+1}-{k}']; c = J[f'finger-{f+1}-{k+1}']; ab = c - a; t = np.clip((v - a) @ ab / (ab @ ab), -.1, 1.25); q = a + t[:, None] * ab; r = np.linalg.norm(v - q, axis=1); m = r < best; best[m] = r[m]; seg[m] = i; T[m] = t[m]; along[m] = (t * np.linalg.norm(ab))[m] + k * .03; L = (v - q) @ b[2][:3, :3]; A[m] = np.arctan2(L[m, 0], L[m, 1])   # 0 = 손등 쪽
    fin = best < .0135; nm = np.array([b[0] for b in B]); sn = nm[seg]; isth = np.char.startswith(sn, 'th'); k = np.array([int(s[2]) if s[:2] in FN else 0 for s in sn])
    back = np.cos(A)   # 1 손등, -1 손바닥
    # 손가락 옆 봉제선
    sd = np.abs(np.abs(A) - 1.45) * best; seam = np.exp(-(sd / .0007)**2) * fin * ((k > 1) | (T > .25)); h -= seam * .0006 * (1 if fine else .0); ridge = np.exp(-((sd - .0016) / .0008)**2) * fin * ((k > 1) | (T > .25)); h += ridge * .00045 * (1 if fine else 0); dark += seam; on = fin & ((k > 1) | (T > .25)); tr = (ln(sd - .0021, .00042)) * on * dash(along); thread += tr; h += tr * .00022 * fine
    # 둘째 마디 위 주름 천
    for kk, tt in ((2, 0.), (3, 0.)):
        m = fin & (k == kk) & (T < .30) | fin & (k == kk - 1) & (T > .72); x = np.where(k == kk, T, T - 1); z = sst(-.1, .55, back); h += m * z * (np.cos(x * 62) * .5 + .5) * .0007 * (1 if fine else .3); rubber += m * z * .25
    # 손가락 등 보호 조각
    m = fin & (k == 1) & ~isth; z = sst(.40, .48, T) * (1 - sst(.72, .80, T)) * sst(.20, .40, back); h += m * z * (.0021 - .0007 * (np.abs(((T - .40) * 9) % 1 - .5) < .14) * fine); rubber += m * z
    m = fin & (k == 2) & ~isth; z = sst(.40, .47, T) * (1 - sst(.66, .74, T)) * sst(.30, .50, back); h += m * z * .0014; rubber += m * z
    # 엄지 등의 덧댐
    m = isth & fin & (k == 2); z = sst(.20, .28, T) * (1 - sst(.70, .78, T)) * sst(.15, .35, back); h += m * z * (.0016 - .0006 * (np.abs((T * 8) % 1 - .5) < .14) * fine); rubber += m * z
    # 손등 관절 보호대
    K = [J[f'finger-{i}-1'] for i in (2, 3, 4, 5)]; g = np.zeros(len(v))
    for c in K: c = c + np.array([0, .010, -.002]); r = np.sqrt(((v[:, 0] - c[0]) / .0102)**2 + ((v[:, 2] - c[2]) / .0135)**2 + np.maximum(0, (c[1] - .012 - v[:, 1]) / .006)**2); g = np.maximum(g, 1 - sst(.80, 1.05, r))
    zc = (K[0] + K[3]) / 2; inx = (v[:, 0] > K[3][0] - .006) & (v[:, 0] < K[0][0] + .006); zz = np.interp(v[:, 0], [K[3][0], K[2][0], K[1][0], K[0][0]], [K[3][2], K[2][2], K[1][2], K[0][2]]); bar = (1 - sst(.007, .009, np.abs(v[:, 2] - zz - .004))) * inx * sst(.3, .6, up) * (v[:, 1] > -.002); g = np.maximum(g * sst(.1, .4, up), bar); rib = (np.abs(((v[:, 0] * 260) % 1) - .5) < .10) * (bar > .5); h += g * .0036 - rib * .0008 * fine; rubber += g; ed = ln(g - .30, .16) * (g > .02) * (g < .7); dark += ed * .7; h -= ed * .0005 * fine
    # 손등 천의 솔기 세 줄과 가운데 덧판
    top = sst(.35, .6, up) * ~fin * (d < .004); W0 = [np.array([x, 0, -.030]) for x in (K[3][0] * .55, 0., K[0][0] * .55)]
    for q0, (i, j) in zip(W0, ((3, 2), (2, 1), (1, 0))):
        q1 = (K[i] + K[j]) / 2; a2 = np.array([q0[0], q0[2]]); b2 = np.array([q1[0], q1[2] + .012]); e2 = b2 - a2; l2 = np.linalg.norm(e2); w2 = np.stack([v[:, 0], v[:, 2]], 1) - a2; t2 = np.clip(w2 @ e2 / l2**2, 0, 1); D2 = np.linalg.norm(w2 - t2[:, None] * e2, axis=1); sm = top * ln(D2, .0008) * (1 - g); dark += sm; h -= sm * .0007 * fine; h += top * ln(D2 - .0030, .0016) * .0005 * (1 - g); tr = top * ln(D2 - .0023, .00042) * dash(t2 * l2) * (1 - g); thread += tr; h += tr * .0002 * fine
    # 손바닥 가죽 덧댐과 엄지 밑 두툼함
    pal = sst(.25, .5, -up) * ~fin * (d < .012) * (v[:, 2] > -.088); leather += pal; leather += fin * sst(-.1, .2, -back); edge = np.exp(-((pal - .5) / .18)**2) * (pal > .02); h += pal * .0009 - edge * .0004 * fine; dark += edge * .6; tr = ln(pal - .86, .07) * (pal < .99) * dash(v[:, 0] * .8 + v[:, 2]) * ~fin; thread += tr
    q = np.abs(np.sin(v[:, 0] * 190 + v[:, 2] * 60)); h -= pal * (q < .09) * .0005 * fine
    # 손목 띠
    st = sst(.016, .018, d) * (1 - sst(.040, .042, d)); h += st * .0016; strap += st; tab = st * sst(.35, .5, n[:, 1]) * (np.abs(v[:, 0]) < .020); h += tab * .0016; rubber += tab * .6; e3 = ln(d - .0165, .0009) + ln(d - .0415, .0009); dark += e3; tr = (ln(d - .0195, .00045) + ln(d - .0385, .00045)) * dash(v[:, 0] + v[:, 1]); thread += tr; h += tr * .0002 * fine; h += sst(.046, .050, d) * .0012 + np.exp(-((d - .068) / .003)**2) * .0012
    # 손가락이 통소시지처럼 보이지 않게: 마디 사이는 가늘게, 끝으로 갈수록 좁게
    m = fin & ~isth; h -= m * np.sin(np.pi * np.clip(T, 0, 1)) * .0011 * (T > 0) + m * (k == 3) * np.clip(T, 0, 1.1) * .0011 + m * (k == 2) * .0003; m = isth & fin & (k > 1); h -= m * np.sin(np.pi * np.clip(T, 0, 1)) * .0009 + m * (k == 3) * np.clip(T, 0, 1.1) * .0008
    # 천이 몰린 주름
    if True:
        f1 = np.sin(v[:, 0]*210 + np.sin(v[:, 2]*120)*1.7 + v[:, 1]*160) * np.sin(v[:, 2]*260 + v[:, 0]*90); h += f1 * .00045 * (1 - g) * (1 - fin * .6) * (1 if fine else .6) + sst(.0, .012, d) * (1 - sst(.016, .018, d)) * np.sin(d * 900 + v[:, 0]*120) * .0006
    return h, np.clip(leather, 0, 1), np.clip(rubber, 0, 1), np.clip(strap, 0, 1), np.clip(thread, 0, 1), np.clip(dark, 0, 1)
def subd(o, n):
    m = o.modifiers.new('s', 'SUBSURF'); m.levels = m.render_levels = n; m.uv_smooth = 'PRESERVE_BOUNDARIES'; kit._bake_mods(o); return o
def glove(tri_target=5200):
    V, F, UV, W, J, B = glove_src(); UV = unwrap_glove(V, F, J, B); lo = to_obj(V, F, UV, W, 'lo'); hi = to_obj(V, F, UV, W, 'hi'); R = []
    for o, n in ((lo, 1), (hi, 3)):
        subd(o, n); v = verts(o); nn = norms(o)
        # 손톱과 살 주름을 펴기
        bm = bmesh.new(); bm.from_mesh(o.data); [bmesh.ops.smooth_vert(bm, verts=bm.verts, factor=.5, use_axis_x=True, use_axis_y=True, use_axis_z=True) for _ in range(3 if n == 1 else 26)]; bm.to_mesh(o.data); bm.free(); vs = verts(o); o.data.update(); nn = norms(o); tip = np.zeros(len(v))
        for i in range(5): tip = np.maximum(tip, 1 - sst(.010, .020, np.linalg.norm(vs - J[f'finger-{i+1}-4'], axis=1)))
        if n == 3: subd(o, 1); vs = verts(o); nn = norms(o); tip = np.zeros(len(vs)); [np.maximum(tip, 1 - sst(.010, .020, np.linalg.norm(vs - J[f'finger-{i+1}-4'], axis=1)), out=tip) for i in range(5)]
        h, le, ru, st, th, dk = details(vs, nn, J, B, n == 3); setv(o, vs + nn * (h + .0005 + tip * .0002)[:, None]); R.append((le, ru, st, th, dk))
    for nm, a in zip(('le', 'ru', 'st', 'th', 'dk'), R[1]): t = hi.data.attributes.new(nm, 'FLOAT', 'POINT'); t.data.foreach_set('value', a.astype(np.float32))
    m = lo.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tri_target / (len(lo.data.polygons) * 2)); m.use_collapse_triangulate = True; kit._bake_mods(lo)
    for o in (lo, hi): o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); o.data.update()
    return lo, hi, J, B
def sleeve(J, B, seg=30, rings=62, hires=False):
    """전투복 소매: 손목 위 4.5cm 에서 어깨까지. 팔꿈치·손목에 몰린 주름, 두 줄 박음질한 솔기, 소맷단과 조임 띠"""
    if hires: seg, rings = 480, 620
    el, sh = J['elbow'], J['shoulder']; a = nrm(el); L1 = np.linalg.norm(el); b = nrm(sh - el); L2 = np.linalg.norm(sh - el); S = np.linspace(.046, L1 + L2 * .86, rings); ix = {x[0]: i for i, x in enumerate(B)}; u = np.linspace(0, 2*np.pi, seg + 1); rs = np.random.default_rng(11)
    # 주름 하나 = 비스듬한 능선: 둘레 자리, 길이 자리, 기울기, 길이, 너비, 높이
    FO = [(rs.uniform(0, 6.28), rs.uniform(.072, .125), rs.normal(0, .22), rs.uniform(.030, .060), rs.uniform(.0035, .0055), rs.uniform(.0012, .0024)) for _ in range(20)]
    FO += [(rs.normal(0, 1.1), L1 + rs.normal(0, .035), rs.normal(0, .30), rs.uniform(.035, .075), rs.uniform(.005, .009), rs.uniform(.0025, .0048)) for _ in range(22)]
    FO += [(rs.uniform(0, 6.28), rs.uniform(.12, L1 - .03), rs.choice([-1, 1]) * rs.uniform(.45, 1.05), rs.uniform(.040, .085), rs.uniform(.005, .009), rs.uniform(.0010, .0024)) for _ in range(30)]
    FO += [(rs.uniform(0, 6.28), L1 + rs.uniform(.04, L2 * .8), rs.choice([-1, 1]) * rs.uniform(.3, .9), rs.uniform(.05, .09), rs.uniform(.006, .010), rs.uniform(.0012, .0028)) for _ in range(16)]
    t = sst(L1 - .05, L1 + .05, S)[:, None]; C = np.where((S < L1)[:, None], a * S[:, None], el + b * (S - L1)[:, None]); ax = nrm(a * (1 - t) + b * t); X = nrm(np.cross(np.array([0, 1., 0]), ax)); Y = np.cross(ax, X); C = C - Y * .002
    r = np.interp(S, [.046, .070, .12, .17, L1 - .02, L1 + .04, L1 + L2 * .9], [.0365, .0362, .0400, .0450, .0490, .0520, .0600])[:, None]; s2 = S[:, None]; fo = np.zeros((rings, seg + 1)); dash = lambda q: (np.sin(q * 2*np.pi / .0032) > -.45)
    for u0, s0, an, l, w, A in FO:
        if not hires: w = max(w, .0080)
        x = ((u - u0 + np.pi) % (2*np.pi) - np.pi)[None] * r; y = s2 - s0; e = x * np.cos(an) + y * np.sin(an); q = -x * np.sin(an) + y * np.cos(an) + .006 * np.sin(e * 45 + u0); en = np.exp(-(e / (l * .5))**4 * .7); fo += A * en * (np.exp(-(q / w)**2) - .55 * np.exp(-((q - w * 1.7) / (w * 1.1))**2) - .25 * np.exp(-((q + w * 1.9) / (w * 1.3))**2))
    # 손목 위로 몰린 큰 접힘: 비스듬히 감기는 날카로운 능선과 깊은 골 (참고 hold18). 소맷단은 도톰하게 말림
    en = (np.exp(-((S - .115) / .042)**2) + .45 * np.exp(-((S - .20) / .05)**2) + .8 * np.exp(-((S - L1) / .05)**2))[:, None]; ph = s2 / .0300 + .62 * np.sin(u[None] + .8) + .30 * np.sin(2 * u[None] + s2 * 22) + .16 * np.sin(3 * u[None] - s2 * 40); ri = (1 - np.abs(np.sin(np.pi * ph)))**(1.5 if hires else 1.2); br = .55 + .45 * np.sin(u[None] * 2 + np.floor(ph) * 2.1); VAL = np.clip(1 - ri * 2.2, 0, 1) * en * br; fo = fo * .8 + en * br * (ri - .35) * .0100; hem = sst(.064, .072, S)[:, None]; fo = fo * (.15 + .85 * hem) + (1 - hem) * (.0026 + .0016 * np.exp(-((S - .0480) / .0050)**2))[:, None]; th = np.zeros_like(fo); dk = VAL * .62 * hem; uu = u[None]
    if hires:
        n2 = np.sin(uu * 9 + s2 * 60 + np.sin(s2 * 130) * 2) * np.sin(s2 * 210 + np.sin(uu * 3) * 3); fo += n2 * .00022
        for us in (np.pi * .42, np.pi * 1.55):   # 겹솔기
            q = (uu - us - .10 * np.sin(s2 * 7)) * r; bd = 1 - sst(.0042, .0048, np.abs(q)); fo += bd * .00060 * hem; g1 = np.exp(-((np.abs(q) - .0047) / .0006)**2) * hem; dk += g1; fo -= g1 * .0004
            for o in (-.0026, .0026): z = np.exp(-((q - o) / .00042)**2) * dash(s2) * hem; th += z; fo += z * .00016 - np.exp(-((q - o) / .0011)**2) * .00022 * hem
        for s0 in (.0500, .0628):               # 소맷단 박음질
            z = np.exp(-((s2 - s0) / .00045)**2) * dash(uu * r); th += z; fo += z * .00016 - np.exp(-((s2 - s0) / .0011)**2) * .00025
        g1 = np.exp(-((s2 - .0680) / .0010)**2); dk += g1; fo -= g1 * .0006
        q = np.abs((uu - np.pi * .62)) * r; tb = (1 - sst(.019, .0198, q)) * sst(.0505, .0512, s2) * (1 - sst(.0610, .0617, s2)); fo += tb * .0016; eg = np.exp(-((q - .0200) / .0007)**2) * (s2 > .050) * (s2 < .062); dk += eg; z = np.exp(-((q - .0176) / .00045)**2) * (s2 > .052) * (s2 < .060) * dash(s2); th += z
    fo = fo - (S < .0465)[:, None] * .0045; P = C[:, None] + (np.cos(u)[None, :, None] * X[:, None] + np.sin(u)[None, :, None] * Y[:, None]) * (r + fo)[:, :, None]; V = P.reshape(-1, 3); U = np.stack([np.broadcast_to(u[None] / (2*np.pi), fo.shape), np.broadcast_to((s2 - .046) / (S[-1] - .046), fo.shape)], 2).reshape(-1, 2)
    i, j = np.meshgrid(np.arange(rings - 1), np.arange(seg), indexing='ij'); q = (i * (seg + 1) + j).ravel(); F = np.stack([q, q + 1, q + seg + 2, q + seg + 1], 1); f0 = F[0]; n = np.cross(V[f0[1]] - V[f0[0]], V[f0[3]] - V[f0[0]])
    if n @ (V[f0[0]] - V[:seg].mean(0)) < 0: F = F[:, ::-1]
    W = np.zeros((len(V), 0 if hires else len(B)))
    if not hires: ua = sst(L1 - .035, L1 + .035, S); tw = sst(L1 * .25, L1 * .7, L1 - S) * (1 - ua); W[:, ix['upper']] = np.repeat(ua, seg + 1); W[:, ix['twist']] = np.repeat(tw, seg + 1); W[:, ix['fore']] = np.repeat(1 - ua - tw, seg + 1)
    o = to_obj(V, F.tolist(), U[F].tolist(), W, 'sl_hi' if hires else 'sl_lo'); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons))
    if hires:
        for nm, x in (('th', th), ('dk', dk)): t = o.data.attributes.new(nm, 'FLOAT', 'POINT'); t.data.foreach_set('value', np.clip(x, 0, 1).astype(np.float32).ravel())
    return o, S[-1] - .046
# 무늬 자리: 왼쪽 62% 장갑(손등·손바닥 두 조각), 오른쪽 36% 소매
def unwrap_glove(V, F, J, B):
    """손등과 손바닥을 나누는 옆선에서 잘라 폄. 면 꼭짓점마다 UV 목록을 돌려줌"""
    C = np.array([V[f].mean(0) for f in F]); N = np.array([np.cross(V[f[1]] - V[f[0]], V[f[2]] - V[f[0]]) for f in F]); N = nrm(N); S = N[:, 1].copy()
    for b in B:
        if b[0][:2] in FN:
            f, k = FN.index(b[0][:2]), int(b[0][2]); a = J[f'finger-{f+1}-{k}']; c = J[f'finger-{f+1}-{k+1}']; ab = c - a; t = (C - a) @ ab / (ab @ ab); r = np.linalg.norm(C - a - np.clip(t, 0, 1)[:, None] * ab, axis=1); m = (r < .0125) & (t > (.35 if k == 1 else 0)) & (t < 1.4); S[m] = (N @ b[2][:3, 1])[m]
    G = S > 0
    E = {}
    for i, f in enumerate(F):
        for p, q in zip(f, f[1:] + f[:1]): E.setdefault((min(p, q), max(p, q)), []).append(i)
    for _ in range(4):   # 톱니처럼 튀는 면 정리
        n = np.zeros(len(F)); c = np.zeros(len(F))
        for v in E.values():
            if len(v) == 2: n[v[0]] += G[v[1]]; n[v[1]] += G[v[0]]; c[v[0]] += 1; c[v[1]] += 1
        G = np.where(n >= 3, True, np.where(c - n >= 3, False, G))
    me = bpy.data.meshes.new('uw'); me.from_pydata([tuple(v) for v in V], [], F); me.uv_layers.new(name='UVMap'); o = bpy.data.objects.new('uw', me); bpy.context.scene.collection.objects.link(o)
    for e in me.edges: v = E[tuple(sorted(e.vertices))]; e.use_seam = bool(len(v) == 2 and G[v[0]] != G[v[1]])
    [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=0); bpy.ops.object.mode_set(mode='OBJECT')
    u = np.zeros(len(me.loops) * 2, np.float32); me.uv_layers[0].data.foreach_get('uv', u); u = u.reshape(-1, 2).astype(float); li = np.array([i for f in F for i in f]); fi = np.array([k for k, f in enumerate(F) for _ in f]); bpy.data.objects.remove(o)
    par = list(range(len(F)))
    def fd(a):
        while par[a] != a: par[a] = par[par[a]]; a = par[a]
        return a
    for v in E.values():
        if len(v) == 2 and G[v[0]] == G[v[1]]: par[fd(v[0])] = fd(v[1])
    r = np.array([fd(i) for i in range(len(F))]); ids, n = np.unique(r, return_counts=True); ids = ids[np.argsort(-n)]; print('장갑 조각', len(ids), sorted(n)[::-1][:6]); x0 = 0.; out = np.zeros_like(u); H = 0
    for q, k in enumerate(ids):
        m = r[fi] == k; A = u[m]; T = V[li[m]][:, [0, 2]] * [1 if G[k] else -1, -1]; a = A - A.mean(0); t = T - T.mean(0); z = (a[:, 0] - 1j * a[:, 1]) @ (t[:, 0] + 1j * t[:, 1]); s = z / (np.abs(a) ** 2).sum(); w = (a[:, 0] + 1j * a[:, 1]) * s; A = np.stack([w.real, w.imag], 1); A -= A.min(0); A = np.stack([A[:, 1], A[:, 0].max() - A[:, 0]], 1); A[:, 1] += x0; out[m] = A; x0 = A[:, 1].max() + .004; H = max(H, A[:, 0].max())
    k = min(.615 / H, .985 / x0); print('장갑 1m =', round(k * 2048), '점'); out = out * k + [.006, .0075]; U, j = [], 0
    for f in F: U.append(out[j:j+len(f)]); j += len(f)
    return U
def place_uv(sl, sh):
    for o in (sl, sh): a = np.zeros(len(o.data.loops) * 2, np.float32); o.data.uv_layers[0].data.foreach_get('uv', a); o.data.uv_layers[0].data.foreach_set('uv', (a.reshape(-1, 2) * [.355, .985] + [.640, .0075]).astype(np.float32).ravel())
def mats():
    """굽기용 재질. 장갑 색은 흰 바탕(밝기만) → 게임에서 대원 색을 곱함"""
    R = {}
    for nm in ('glove', 'cloth'):
        m = bpy.data.materials.new(nm); g = bake.NG(m); tc = g.n('TexCoord'); ob = tc.outputs['Object']; fab = 'Fabric061' if nm == 'glove' else 'Fabric030'; sc = 1/.055 if nm == 'glove' else 1/.10; v = g.scale(ob, sc); fc = g.img(fab, v); geo = g.n('NewGeometry'); ao = g.n('AmbientOcclusion', samples=16); ao.inputs['Distance'].default_value = .02; A = ao.outputs['AO']; n3 = g.noise(ob, 60, 5); n2 = g.noise(ob, 18, 3); du = g.img('SurfaceImperfections017', g.scale(ob, 1/.13), 'Opacity')
        bw = lambda c: (lambda o: (g.l(c, o.inputs[0]), o.outputs[0])[1])(g.n('RGBToBW'))
        if nm == 'glove':
            at = {k: (lambda o: o.outputs['Fac'])(g.n('Attribute', attribute_name=k)) for k in ('le', 'ru', 'st', 'th', 'dk')}; lc = g.img('Leather026', g.scale(ob, 1/.06)); L = bw(lc); base = g.mr(bw(fc), .1, .45, .62, 1.45); lea = g.mr(L, .005, .03, .34, .72); mixf = lambda f, a, b: (lambda o: (g.val(o.inputs[0], f), g.val(o.inputs[2], a), g.val(o.inputs[3], b), o.outputs[0])[3])(g.n('Mix', data_type='FLOAT'))
            k = mixf(at['le'], base, lea); k = mixf(at['ru'], k, g.mr(n2, .3, .7, .20, .30)); k = mixf(at['st'], k, .42); k = mixf(at['dk'], k, .16); k = mixf(at['th'], k, 1.75); ro = mixf(at['le'], .92, .80); ro = mixf(at['ru'], ro, .62); nh = mixf(at['le'], g.math('MULTIPLY', bw(fc), 1.), g.math('MULTIPLY', L, 9.)); nh = mixf(at['ru'], nh, g.math('MULTIPLY', g.noise(ob, 1500, 2), .25)); msk = 0.
        else:
            at = {k: (lambda o: o.outputs['Fac'])(g.n('Attribute', attribute_name=k)) for k in ('th', 'dk')}; mixf = lambda f, a, b: (lambda o: (g.val(o.inputs[0], f), g.val(o.inputs[2], a), g.val(o.inputs[3], b), o.outputs[0])[3])(g.n('Mix', data_type='FLOAT')); k = g.mr(bw(fc), .04, .22, .62, 1.34); k = mixf(at['dk'], k, .38); k = mixf(at['th'], k, .62); ro = .90; nh = g.math('MULTIPLY', bw(fc), 5.); msk = 1.
        k = g.math('MULTIPLY', k, g.mr(n2, .3, .7, .88, 1.12)); k = g.math('MULTIPLY', k, g.mr(A, .35, 1., .42, 1.10)); dirt = g.math('MULTIPLY', g.math('ADD', g.mr(A, .8, .4, 0, .35), g.mr(du, .5, .95, 0, .30)), g.mr(n3, .35, .65)); ro = g.math('MINIMUM', g.math('ADD', g.math('ADD', ro, g.math('MULTIPLY', dirt, .2)), g.math('MULTIPLY', g.math('SUBTRACT', n3, .5), .14)), .97)
        b = g.n('Bump'); b.inputs['Strength'].default_value = .9; b.inputs['Distance'].default_value = .00035 if nm == 'glove' else .00030; g.l(nh, b.inputs['Height']); bs = g.n('BsdfPrincipled'); g.l(b.outputs[0], bs.inputs['Normal']); out = g.n('OutputMaterial'); em = {}
        cc = g.n('CombineColor'); kk = g.math('MULTIPLY', k, .5, clamp=True); g.l(kk, cc.inputs[0]); g.l(kk, cc.inputs[1]); g.l(kk, cc.inputs[2]); col = g.mix(g.math('MULTIPLY', dirt, .45), cc.outputs[0], (.40, .37, .31)); oc = g.n('CombineColor'); g.l(A, oc.inputs[0]); g.l(ro, oc.inputs[1]); oc.inputs[2].default_value = 0; pc = g.n('CombineColor'); pc.inputs[0].default_value = msk
        for kx, s in (('c', col), ('o', oc.outputs[0]), ('p', pc.outputs[0])): e = g.n('Emission'); g.l(s, e.inputs[0]); em[kx] = e.outputs[0]
        em['n'] = bs.outputs[0]; g.out = out; g.em = em; R[nm] = (m, g)
    return R
def bake_hand(pairs, sizes, smp):
    M = mats(); sc = bpy.context.scene; sc.cycles.samples = smp; sc.cycles.use_denoising = False; b = sc.render.bake; b.margin = 10; b.margin_type = 'EXTEND'; b.use_selected_to_active = True; b.cage_extrusion = .0022; b.max_ray_distance = .0060; R = {}
    tm = bpy.data.materials.new('tgt'); tm.use_nodes = True; tn = tm.node_tree.nodes.new('ShaderNodeTexImage'); tm.node_tree.nodes.active = tn
    for (lo, hi, nm) in pairs: hi.data.materials.clear(); hi.data.materials.append(M[nm][0]); lo.data.materials.clear(); lo.data.materials.append(tm)
    for k in ('c', 'p', 'o', 'n'):
        im = bpy.data.images.new('h' + k, sizes[k], sizes[k], float_buffer=True, is_data=True); tn.image = im
        for i, (lo, hi, nm) in enumerate(pairs):
            b.cage_extrusion = .0022 if nm == 'glove' else .006; b.max_ray_distance = .006 if nm == 'glove' else .016; g = M[nm][1]; g.t.links.new(g.em[k], g.out.inputs[0]); b.use_clear = i == 0
            for p in pairs: p[0].hide_render = p[0] is not lo; p[1].hide_render = p[1] is not hi
            [x.select_set(False) for x in bpy.context.selected_objects]; hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo; bpy.ops.object.bake(type='NORMAL' if k == 'n' else 'EMIT')
        R[k] = bake.px(im).copy(); print('구움', k, round(float(R[k].mean()), 3), flush=True)
    return R
def mesh_data(o, nb):
    """정점(위치·노멀·UV·뼈 4개)과 삼각형"""
    me = o.data; me.calc_loop_triangles(); nl = len(me.loops); li = arr(me.loops, 'vertex_index', nl, np.int32); uv = np.zeros(nl*2, np.float32); me.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); P = verts(o); N = norms(o); T = np.zeros(len(me.loop_triangles)*3, np.int32); me.loop_triangles.foreach_get('loops', T)
    key = np.concatenate([li[:, None], np.round(uv * 16384).astype(np.int64)], 1); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); vi = li[first]; w = weights(o, nb)[vi]; j = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, j, 1); ww /= ww.sum(1, keepdims=True); j[ww < .004] = 0; ww[ww < .004] = 0; ww /= ww.sum(1, keepdims=True); u = uv[first].copy(); u[:, 1] = 1 - u[:, 1]
    return P[vi], nrm(N[vi]), u, j, ww, inv[T]
def write_glb(path, parts, B):
    """왼손(L_)과 좌우로 뒤집은 오른손(R_)"""
    J = dict(asset=dict(version='2.0', generator='bio-strike hands'), scene=0, scenes=[dict(nodes=[])], nodes=[], meshes=[], skins=[], accessors=[], bufferViews=[], materials=[dict(name='arm', pbrMetallicRoughness=dict(metallicFactor=0))]); bin_ = bytearray(); ix = {b[0]: i for i, b in enumerate(B)}
    def acc(a, ty, ct, mm=False):
        while len(bin_) % 4: bin_.append(0)
        J['bufferViews'].append(dict(buffer=0, byteOffset=len(bin_), byteLength=a.nbytes)); bin_.extend(a.tobytes()); d = dict(bufferView=len(J['bufferViews'])-1, componentType=ct, count=len(a), type=ty)
        if mm: d['min'] = a.min(0).tolist(); d['max'] = a.max(0).tolist()
        J['accessors'].append(d); return len(J['accessors'])-1
    from mathutils import Matrix as MM
    for side in 'LR':
        D = np.diag([-1., 1, 1, 1]) if side == 'R' else np.eye(4); base = len(J['nodes']); WM = [D @ b[2] @ D for b in B]
        for i, b in enumerate(B):
            m = WM[i] if b[1] is None else np.linalg.inv(WM[ix[b[1]]]) @ WM[i]; t, q, s = MM(m.tolist()).decompose(); J['nodes'].append(dict(name=side + '_' + b[0], translation=list(t), rotation=[q.x, q.y, q.z, q.w], children=[]))
            if b[1]: J['nodes'][base + ix[b[1]]]['children'].append(base + i)
        for n in J['nodes'][base:]:
            if not n['children']: del n['children']
        J['skins'].append(dict(joints=list(range(base, base + len(B))), inverseBindMatrices=acc(np.stack([np.linalg.inv(m).T for m in WM]).astype(np.float32).reshape(-1, 16), 'MAT4', 5126)))
        P, N, U, JJ, WW, T = [np.concatenate(x) for x in zip(*[(p[0], p[1], p[2], p[3], p[4], p[5] + sum(len(q[0]) for q in parts[:k])) for k, p in enumerate(parts)])]
        if side == 'R': P = P * [-1, 1, 1]; N = N * [-1, 1, 1]; T = T.reshape(-1, 3)[:, ::-1].ravel()
        at = dict(POSITION=acc(P.astype(np.float32), 'VEC3', 5126, True), NORMAL=acc(N.astype(np.float32), 'VEC3', 5126), TEXCOORD_0=acc(U.astype(np.float32), 'VEC2', 5126), JOINTS_0=acc(JJ.astype(np.uint8), 'VEC4', 5121), WEIGHTS_0=acc(WW.astype(np.float32), 'VEC4', 5126)); J['meshes'].append(dict(name=side, primitives=[dict(attributes=at, indices=acc(T.astype(np.uint32), 'SCALAR', 5125), material=0)])); J['nodes'].append(dict(name=side + '_arm', mesh=len(J['meshes'])-1, skin=len(J['skins'])-1)); J['scenes'][0]['nodes'] += [base, len(J['nodes'])-1]
    while len(bin_) % 4: bin_.append(0)
    J['buffers'] = [dict(byteLength=len(bin_))]; j = json.dumps(J).encode(); j += b' ' * (-len(j) % 4); tmp = OUT + '/raw_hands.glb'; open(tmp, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(bin_)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(bin_), 0x004E4942) + bin_); return pack.pack(tmp, path)
def main():
    a = dict(x.split('=') if '=' in x else (x, 1) for x in sys.argv[1:]); t0 = time.time(); kit.reset(); shot.env(); lo, hi, J, B = glove(int(a.get('tri', 5200))); sl, ln = sleeve(J, B); sh, _ = sleeve(J, B, hires=True); place_uv(sl, sh); sz = int(a.get('s', 2048)); print('소매 길이', round(ln, 3), '둘레', .34, '손가락 길이', round(float(np.linalg.norm(J['finger-3-4'] - J['finger-3-1'])), 3), '손목→가운데', round(float(np.linalg.norm(J['finger-3-1'])), 3))
    nb = len(B); parts = [mesh_data(lo, nb), mesh_data(sl, nb)]; print('삼각형', len(parts[0][5])//3, len(parts[1][5])//3); S = write_glb(GAME + '/hands.glb', parts, B)
    np.savez(OUT + '/hand.npz', P=parts[0][0], N=parts[0][1], J=parts[0][3], W=parts[0][4], T=parts[0][5], M=np.stack([b[2] for b in B]), names=[b[0] for b in B], par=[b[1] or '' for b in B]); print('GLB', S//1024, 'KB', flush=True)
    if 'geo' in a: return
    R = bake_hand([(lo, hi, 'glove'), (sl, sh, 'cloth')], dict(c=sz, n=sz, o=1024, p=256), int(a.get('smp', 24))); R['c'] = np.clip(R['c'], 0, 1); T = bake.save_maps(R, 'hands', dict(c=sz, n=sz, o=1024), (58, 62, 45)); print('그림', T//1024, 'KB', round(time.time()-t0), '초')
if __name__ == '__main__': main()
