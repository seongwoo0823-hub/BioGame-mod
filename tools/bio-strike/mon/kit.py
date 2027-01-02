"""감염체 제작 도구: 인체 깎기 · 옷(천 물리) · 자라난 것들 · 재질 · 굽기 · 뼈대 · GLB. 좌표는 three 기준(+Y 위, 앞 +Z), Blender 로 넘길 때만 바꾼다"""
import bpy, bmesh, math, os, sys, json, time, numpy as np
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import mh
from mh import OUT, ROOT
DL = ROOT + '/dl/mon/'; TAU = math.tau
D = bpy.data; S = lambda: bpy.context.scene
A = lambda *x: np.array(x, float)
clip = np.clip
def sm(a, b, x): t = clip((x - a) / (b - a + 1e-12), 0, 1); return t * t * (3 - 2 * t)
def b2(v): v = np.asarray(v, float); return np.stack([v[..., 0], -v[..., 2], v[..., 1]], -1)
def t2(v): v = np.asarray(v, float); return np.stack([v[..., 0], v[..., 2], -v[..., 1]], -1)
def norm(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)

# ---------------------------------------------------------------- 잡음
_rs = np.random.RandomState(7); _pm = np.concatenate([_rs.permutation(256)] * 3); _gr = norm(_rs.normal(size=(256, 3)))
def noise(p, f=1., o=3, seed=0, gain=.5):
    p = np.asarray(p, float) * f + seed * 17.31; r = np.zeros(len(p)); a = 1.; tot = 0
    for _ in range(o):
        i = np.floor(p).astype(int); d = p - i; i &= 255; u = d * d * d * (d * (d * 6 - 15) + 10); s = 0
        for c in range(8):
            o3 = A(c & 1, c >> 1 & 1, c >> 2 & 1); j = i + o3.astype(int); h = _pm[_pm[_pm[j[:, 0] & 255] + (j[:, 1] & 255)] + (j[:, 2] & 255)]
            w = np.prod(np.where(o3 > 0, u, 1 - u), 1); s = s + w * np.einsum('ij,ij->i', _gr[h], d - o3)
        r += a * s * 1.6; tot += a; a *= gain; p = p * 2.03 + 5.7
    return r / tot
def ridge(p, f=1., o=3, seed=0): return 1 - np.abs(noise(p, f, o, seed)) * 2.2
def worley(p, f=1., seed=0, jitter=1.):
    """(가장 가까운 거리, 둘째와의 차) 세포 무늬"""
    p = np.asarray(p, float) * f; lo = np.floor(p.min(0)).astype(int) - 1; hi = np.ceil(p.max(0)).astype(int) + 1
    g = np.stack(np.meshgrid(*[np.arange(a, b + 1) for a, b in zip(lo, hi)], indexing='ij'), -1).reshape(-1, 3); r = np.random.RandomState(seed + 99); pt = g + .5 + (r.rand(len(g), 3) - .5) * jitter
    d, i = cKDTree(pt).query(p, k=2); return d[:, 0], d[:, 1] - d[:, 0], i[:, 0]

# ---------------------------------------------------------------- Blender 물체
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); s = S(); s.render.engine = 'CYCLES'; s.cycles.use_denoising = True
    gpu = os.environ.get('MON_GPU') == '1'
    if gpu: c = bpy.context.preferences.addons['cycles'].preferences; c.compute_device_type = 'OPTIX'; c.get_devices(); [setattr(d, 'use', d.type == 'OPTIX') for d in c.devices]
    s.cycles.device = 'GPU' if gpu else 'CPU'; s.view_settings.view_transform = 'AgX'
def obj(name, v, f, uv=None, mat=None, smooth=True):
    v = np.asarray(v); vu = v[:, 3:5] if v.shape[1] == 5 else None; v = v[:, :3]
    if vu is not None: uv = vu[np.asarray(f)]
    m = D.meshes.new(name); f = [list(dict.fromkeys(q)) for q in np.asarray(f).tolist()] if len(f) and len(f[0]) == 4 else np.asarray(f).tolist(); m.from_pydata(b2(v).tolist(), [], f)
    if uv is not None: l = m.uv_layers.new(name='UV'); l.data.foreach_set('uv', np.concatenate([np.asarray(uv[i])[:len(q)] for i, q in enumerate(f)]).ravel())
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    o = D.objects.new(name, m); S().collection.objects.link(o)
    if mat: m.materials.append(mat)
    m.update()
    if vu is not None: b = bmesh.new(); b.from_mesh(m); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-6); b.to_mesh(m); b.free()
    return o
def co(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return t2(a.reshape(-1, 3))
def setco(o, v): o.data.vertices.foreach_set('co', b2(v).ravel()); o.data.update()
def nrm(o): a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('normal', a); return t2(a.reshape(-1, 3))
def tris(o): o.data.calc_loop_triangles(); a = np.empty(len(o.data.loop_triangles) * 3, int); o.data.loop_triangles.foreach_get('vertices', a); return a.reshape(-1, 3)
def active(o, more=()):
    for x in S().objects: x.select_set(False)
    for x in (o, *more): x.hide_set(False); x.select_set(True)
    bpy.context.view_layer.objects.active = o
def mod(o, kind, **k):
    m = o.modifiers.new(kind, kind); [setattr(m, a, b) for a, b in k.items()]; active(o); bpy.ops.object.modifier_apply(modifier=m.name); return o
def dup(o, name=None): n = o.copy(); n.data = o.data.copy(); S().collection.objects.link(n); n.name = name or o.name + '_c'; return n
def decimate(o, n):
    t = len(tris(o))
    if t > n: mod(o, 'DECIMATE', ratio=n / t, use_collapse_triangulate=True)
    return o
def delfaces(o, mask, loose=True):
    b = bmesh.new(); b.from_mesh(o.data); b.faces.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.faces[i] for i in np.nonzero(mask)[0]], context='FACES')
    if loose: bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS')
    b.to_mesh(o.data); b.free(); o.data.update(); return o
def dropbits(o, mn):
    """작게 떨어져 나온 조각 지우기(면 수 mn 보다 작은 섬)"""
    b = bmesh.new(); b.from_mesh(o.data); seen = set(); kill = []
    for f in b.faces:
        if f.index in seen: continue
        st, isl = [f], []; seen.add(f.index)
        while st:
            q = st.pop(); isl.append(q)
            for e in q.edges:
                for r in e.link_faces:
                    if r.index not in seen: seen.add(r.index); st.append(r)
        if len(isl) < mn: kill += isl
    bmesh.ops.delete(b, geom=kill, context='FACES'); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update(); return o
def fc(o): v = co(o); n = len(o.data.polygons); a = np.empty(n * 3); o.data.polygons.foreach_get('center', a); return t2(a.reshape(-1, 3))
def join(l, name):
    l = [x for x in l if len(x.data.polygons)]; active(l[0], l[1:])
    if len(l) > 1: bpy.ops.object.join()
    l[0].name = name; return l[0]
def attr(o, name, val):
    a = o.data.attributes.get(name) or o.data.attributes.new(name, 'FLOAT', 'POINT'); a.data.foreach_set('value', np.asarray(val, float))
def bvh(o): return BVHTree.FromPolygons(b2(co(o)).tolist(), tris(o).tolist())
def inside(t, p, eps=.002):
    p = np.asarray(p)[:, :3]
    r = np.zeros(len(p), bool)
    for i, q in enumerate(b2(p)):
        a, n, _, d = t.find_nearest(q)
        if a is not None: r[i] = (A(*q) - A(*a)) @ A(*n) < -eps
    return r
def laplace(o, it=5, k=.5, mask=None):
    v = co(o); e = np.empty(len(o.data.edges) * 2, int); o.data.edges.foreach_get('vertices', e); e = e.reshape(-1, 2); n = len(v); deg = np.bincount(e.ravel(), minlength=n)[:, None]
    for _ in range(it):
        s = np.zeros_like(v); np.add.at(s, e[:, 0], v[e[:, 1]]); np.add.at(s, e[:, 1], v[e[:, 0]]); d = (s / np.maximum(deg, 1) - v) * k; v = v + (d if mask is None else d * mask[:, None])
    setco(o, v); return o

# ---------------------------------------------------------------- 자라난 것 (v, f) — 고해상·저해상을 같은 자리에서 따로 만든다
_ico = {}
def ico(n):
    if n not in _ico:
        b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=max(n, 1), radius=1); _ico[n] = (np.array([v.co[:] for v in b.verts]), np.array([[v.index for v in f.verts] for f in b.faces])); b.free()
    return _ico[n]
def merge(l):
    l = [x for x in l if len(x[1])]; o = 0; V, F = [], []
    c = min([x[0].shape[1] for x in l] or [3])
    for v, f in l: V.append(v[:, :c]); F.append(np.asarray(f) + o); o += len(v)
    return (np.concatenate(V), np.concatenate(F)) if l else (np.zeros((0, 3)), np.zeros((0, 3), int))
def frame(n, seed=None):
    n = norm(A(*n)); h = A(0, 1, 0) if abs(n[1]) < .9 else A(1, 0, 0); x = norm(np.cross(h, n)); return np.stack([x, np.cross(n, x), n], 1)
def balls(P, R, N=None, sq=1., lv=3, rough=.0, seed=0, sink=.0):
    """공 무더기. sq<1 이면 눌림, rough=울퉁불퉁"""
    v0, f0 = ico(lv); o = []; th = np.arccos(clip(v0[:, 2], -1, 1)); az = np.arctan2(v0[:, 1], v0[:, 0]); uv0 = np.stack([th * np.cos(az), th * np.sin(az)], 1)
    for i, (p, r) in enumerate(zip(P, R)):
        v = v0.copy()
        if rough: v = v * (1 + rough * noise(v0 + i * 3.7 + seed, 1.3, 2))[:, None]
        if N is not None: M = frame(N[i]); v = (v * A(1, 1, sq)) @ M.T; p = p + N[i] * (-sink * r)
        o.append((np.concatenate([v * r + p, uv0 * r], 1), f0))
    return merge(o)
def tube(path, rad, seg=8, cap=True):
    """관. 점은 (x,y,z,u,v): 이음매 한 줄만 겹침"""
    path = np.asarray(path, float); rad = np.broadcast_to(np.asarray(rad, float), len(path)); T = norm(np.gradient(path, axis=0)); x = frame(T[0])[:, 0]; V = []; a = np.arange(seg + 1) / seg * TAU; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))]; rm = rad.mean()
    for p, t, r, q in zip(path, T, rad, s): x = norm(x - t * (x @ t)); y = np.cross(t, x); V.append(np.concatenate([p + r * (np.cos(a % TAU)[:, None] * x + np.sin(a % TAU)[:, None] * y), np.stack([(a - np.pi) * (r * .5 + rm * .5), np.full(seg + 1, q)], 1)], 1))
    V = np.concatenate(V); k = seg + 1; V[seg::k, :3] = V[0::k, :3]; i = np.arange(len(path) - 1)[:, None] * k + np.arange(seg); i = i.ravel(); F = np.concatenate([np.stack([i, i + 1, i + k + 1], 1), np.stack([i, i + k + 1, i + k], 1)])
    if cap: n = len(V); V = np.concatenate([V, np.r_[path[0], 0, -rad[0] * .5][None], np.r_[path[-1], 0, s[-1] + rad[-1] * .5][None]]); j = np.arange(seg); F = np.concatenate([F, np.stack([j + 1, j, np.full(seg, n)], 1), np.stack([n - k + j, n - k + j + 1, np.full(seg, n + 1)], 1)])
    return V, F
def spike(p, n, L, r, knob=0., bend=0., seg=8, n_ring=6, seed=0, taper=.25):
    """뿌리에서 벌어지고 가늘어지는 돌기. knob>0 이면 끝이 곤봉"""
    rs = np.random.RandomState(seed); M = frame(n); b = rs.normal(size=2) * bend; t = np.linspace(0, 1, n_ring); path = p + np.outer(t * L - .12 * L * (t == 0), M[:, 2]) + np.outer(t * t * L, M[:, 0] * b[0] + M[:, 1] * b[1])
    rad = r * (taper + (1 - taper) * (1 - t) ** 1.6 + .6 * np.exp(-t * 9))
    if knob: k = sm(.62, .84, t) * (1 - .55 * sm(.9, 1, t)); rad = rad * (1 - k) + knob * k
    return tube(path, rad, seg)
def wander(p, n, tree, L, step=.02, hug=.004, turn=.35, seed=0, dirv=None, grav=0., rise=0.):
    """겉면을 따라 기어가는 줄기 길"""
    r = np.random.RandomState(seed); p = np.array(p, float); d = norm(np.cross(n, r.normal(size=3))) if dirv is None else norm(A(*dirv)); P = [p.copy()]
    for i in range(int(L / step)):
        d = norm(d + r.normal(size=3) * turn * .5 + A(0, -grav, 0)); q = p + d * step; a, m, _, _ = tree.find_nearest(b2(q).tolist())
        if a is not None: a = t2(A(*a)); m = t2(A(*m)); h = hug + rise * i * step; q = a + m * h if rise == 0 or h < .03 else q; d = norm(d - m * (d @ m) * (1 if rise == 0 else .3))
        p = q; P.append(p.copy())
    return np.array(P)
def plate(p, n, r, th, lv=5, edge=.15, seed=0, sides=0, up=None, cup=0.):
    """판(선반버섯·껍질·이십면체 면). sides=3~6 이면 각진 판"""
    rs = np.random.RandomState(seed); M = frame(n)
    if up is not None: u = A(*up); u = norm(u - M[:, 2] * (u @ M[:, 2])); M = np.stack([np.cross(u, M[:, 2]), u, M[:, 2]], 1)
    K = sides * max(1, lv // 2) if sides else lv * 4; a = np.arange(K) / K * TAU
    if sides: sec = TAU / sides; rr = np.cos(sec / 2) / np.cos((a + 1e-6) % sec - sec / 2)
    else: rr = 1 + edge * (np.sin(a * 3 + rs.rand() * 6) * .5 + np.sin(a * 7 + rs.rand() * 6) * .35 + np.sin(a * 11 + rs.rand() * 6) * .3)
    R = max(2, lv // 2 + 1); V = [[0, 0, th]]; F = []
    for i in range(1, R + 1): t = i / R; z = th * (1 - t ** 3 * .55) + cup * t * t * r; V += np.stack([np.cos(a) * rr * r * t, np.sin(a) * rr * r * t, np.full(K, z)], 1).tolist()
    bk = np.stack([np.cos(a) * rr * r * .9, np.sin(a) * rr * r * .9, np.full(K, -th * .8 + cup * r)], 1).tolist(); nf = len(V) + K; V += bk + bk; V.append([0, 0, -th]); V = np.array(V) * 1.; U = V[:, :2].copy(); U[nf - K:nf] *= (1 + (th * 1.6 + .1 * r) / r) / .9; U[nf:] = U[nf:] * A(-1, 1) + A(r * 2.6, 0)
    F += [[0, 1 + j, 1 + (j + 1) % K] for j in range(K)]
    for i in range(R): o0, o1 = 1 + i * K, 1 + (i + 1) * K; F += sum([[[o0 + j, o1 + j, o1 + (j + 1) % K], [o0 + j, o1 + (j + 1) % K, o0 + (j + 1) % K]] for j in range(K)], [])
    l = len(V) - 1; F += [[l, l - K + (j + 1) % K, l - K + j] for j in range(K)]
    return np.concatenate([V @ M.T + p, U], 1), np.array(F)

# ---------------------------------------------------------------- 재질
_img = {}
def tex(name, kind):
    p = f'{DL}{name}/{kind}.jpg'
    if p not in _img:
        i = D.images.load(p); i.colorspace_settings.name = 'sRGB' if kind == 'col' else 'Non-Color'; from PIL import Image; a = np.asarray(Image.open(p).convert('RGB').resize((16, 16))).reshape(-1, 3).mean(0) / 255; _img[p] = (i, np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4))
    return _img[p]
def hexc(h): h = h.lstrip('#'); a = np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255; return np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4)
class Mat:
    """층을 쌓는 재질. 색 C, 거칠기 R, 높이 H 를 차례로 덧칠한다"""
    def __init__(s, name, base='#888888', rough=.7):
        s.m = D.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.n = s.t.nodes; s.oc = s.n.new('ShaderNodeTexCoord').outputs['Object']
        s.C = s.rgb(base); s.R = s.val(rough); s.bumps = []; s.E = None
    def rgb(s, c): n = s.n.new('ShaderNodeRGB'); n.outputs[0].default_value = (*(hexc(c) if isinstance(c, str) else c), 1); return n.outputs[0]
    def val(s, v): n = s.n.new('ShaderNodeValue'); n.outputs[0].default_value = v; return n.outputs[0]
    def L(s, a, b): s.t.links.new(a, b)
    def math(s, op, a, b=0., c=0., cl=False):
        n = s.n.new('ShaderNodeMath'); n.operation = op; n.use_clamp = cl
        for i, x in enumerate((a, b, c)):
            if isinstance(x, (int, float)): n.inputs[i].default_value = x
            else: s.L(x, n.inputs[i])
        return n.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        n = s.n.new('ShaderNodeMix'); n.data_type = 'RGBA'; n.blend_type = mode; i = n.inputs
        for k, x in ((0, f), (6, a), (7, b)):
            if isinstance(x, (int, float)): i[k].default_value = x
            elif isinstance(x, (str, tuple, list, np.ndarray)): i[k].default_value = (*(hexc(x) if isinstance(x, str) else x), 1)
            else: s.L(x, i[k])
        return n.outputs[2]
    def fmix(s, f, a, b): return s.math('ADD', s.math('MULTIPLY', a, s.math('SUBTRACT', 1., f)), s.math('MULTIPLY', b, f))
    def ramp(s, f, a, b): n = s.n.new('ShaderNodeMapRange'); n.interpolation_type = 'SMOOTHSTEP'; s.L(f, n.inputs[0]); n.inputs[1].default_value = a; n.inputs[2].default_value = b; return n.outputs[0]
    def noise(s, f, d=4., a=.5, b=.5, dist=0., rough=.55):
        """0~1, a~b 를 부드럽게 자른 잡음"""
        n = s.n.new('ShaderNodeTexNoise'); s.L(s.oc, n.inputs['Vector']); n.inputs['Scale'].default_value = f; n.inputs['Detail'].default_value = d; n.inputs['Distortion'].default_value = dist; n.inputs['Roughness'].default_value = rough; r = n.outputs[0]
        return r if a == b else s.ramp(r, a, b)
    def cell(s, f, kind='F1', rnd=1., a=0., b=0.):
        n = s.n.new('ShaderNodeTexVoronoi'); n.feature = kind; s.L(s.oc, n.inputs['Vector']); n.inputs['Scale'].default_value = f; n.inputs['Randomness'].default_value = rnd; r = n.outputs['Distance']; return r if a == b else s.ramp(r, a, b)
    def at(s, name): n = s.n.new('ShaderNodeAttribute'); n.attribute_name = name; return n.outputs['Fac']
    def ao(s, d=.03, a=.25, b=.9, inside=False): n = s.n.new('ShaderNodeAmbientOcclusion'); n.samples = 8; n.inputs['Distance'].default_value = d; n.inside = inside; return s.ramp(n.outputs['AO'], a, b)
    def img(s, name, kind, sc):
        i, avg = tex(name, kind); n = s.n.new('ShaderNodeTexImage'); n.image = i; n.projection = 'BOX'; n.projection_blend = .25; m = s.n.new('ShaderNodeMapping'); m.inputs['Scale'].default_value = (sc,) * 3; s.L(s.oc, m.inputs[0]); s.L(m.outputs[0], n.inputs[0]); return n.outputs[0], avg
    def height(s): z = s.n.new('ShaderNodeSeparateXYZ'); s.L(s.oc, z.inputs[0]); return z.outputs[2]
    # --- 층
    def photo(s, name, sc=3., k=1., sat=.5, bump=1., mask=1., rough=.5, tint=None):
        """사진 재질을 곱해 결을 넣음"""
        c, avg = s.img(name, 'col', sc); g = s.n.new('ShaderNodeVectorMath'); g.operation = 'DIVIDE'; s.L(c, g.inputs[0]); g.inputs[1].default_value = tuple(np.maximum(avg * sat + avg.mean() * (1 - sat), .004)); h = s.n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value = sat * 1.2; s.L(g.outputs[0], h.inputs['Color'])
        f = s.math('MULTIPLY', mask, k); s.C = s.mix(f, s.C, s.mix(1., s.C if tint is None else s.rgb(tint), h.outputs[0], 'MULTIPLY'))
        if rough: r, ra = s.img(name, 'rough', sc); s.R = s.fmix(s.math('MULTIPLY', mask, rough), s.R, s.math('ADD', r, .0))
        if bump and os.path.exists(f'{DL}{name}/disp.jpg'): d, _ = s.img(name, 'disp', sc); s.bump(d, .006 * bump / max(sc, .5) * 3, mask)
        return s
    def paint(s, mask, col=None, rough=None, k=1.):
        f = s.math('MULTIPLY', mask, k, cl=True)
        if col is not None: s.C = s.mix(f, s.C, s.rgb(col) if isinstance(col, str) else col)
        if rough is not None: s.R = s.fmix(f, s.R, rough)
        return s
    def mult(s, mask, col, k=1.): f = s.math('MULTIPLY', mask, k, cl=True); s.C = s.mix(f, s.C, s.rgb(col), 'MULTIPLY'); return s
    def bump(s, h, dist=.002, mask=1.): s.bumps.append((h, dist, mask)); return s
    def done(s, sss=0.):
        t = None
        for h, d, k in s.bumps:
            n = s.n.new('ShaderNodeBump'); n.inputs['Distance'].default_value = d; s.L(h, n.inputs['Height'])
            if isinstance(k, (int, float)): n.inputs['Strength'].default_value = min(1, k)
            else: s.L(k, n.inputs['Strength'])
            if t: s.L(t, n.inputs['Normal'])
            t = n.outputs[0]
        p = s.p = s.n.new('ShaderNodeBsdfPrincipled'); s.L(s.C, p.inputs['Base Color']); s.L(s.R, p.inputs['Roughness']); p.inputs['Specular IOR Level'].default_value = .4
        if t: s.L(t, p.inputs['Normal'])
        if sss: p.inputs['Subsurface Weight'].default_value = sss; p.inputs['Subsurface Radius'].default_value = (.02, .012, .008)
        if s.E is not None: s.L(s.E, p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1
        s.o = s.n.new('ShaderNodeOutputMaterial'); s.L(p.outputs[0], s.o.inputs[0]); s.em = s.n.new('ShaderNodeEmission'); s.m['mat'] = 1; MATS[s.m.name] = s; return s.m
    def mode(s, k):
        if k == 'std': s.L(s.p.outputs[0], s.o.inputs[0]); return
        src = {'col': s.C, 'rough': s.R, 'emit': s.E or s.rgb((0, 0, 0))}[k]; s.L(src, s.em.inputs[0]); s.L(s.em.outputs[0], s.o.inputs[0])
MATS = {}

# ---------------------------------------------------------------- 감염체
class Mon:
    def __init__(s, id, h, seed=1, **hu):
        s.id, s.h, s.seed, s.r = id, h, seed, np.random.RandomState(seed); s.H = mh.human(**hu); s.V = s.H['v']; s.J = {k: v.copy() for k, v in s.H['J'].items()}; s.par = dict(mh.PAR); s.parts = []; s.ws = None; s.core = None; s.tags = {}
    def bw(s, *b): return sum(s.H['W'][:, mh.BONES.index(x)] for x in b)
    def sculpt(s, fn): d = fn(s.V); s.V += d; return s
    def puff(s, c, r, k, ax=(1, 1, 1)):
        """한곳을 부풀림/줄임"""
        d = (s.V - A(*c)) / A(*ax); L = np.linalg.norm(d, axis=1); s.V += (s.V - A(*c)) * (k * np.exp(-(L / r) ** 2))[:, None]; return s
    def limb(s, a, b, k, m=None):
        """뼈 a→b 둘레 굵기 k 배(숫자 또는 (시작,끝))"""
        p, q = s.J[a], s.J[b] if isinstance(b, str) else A(*b); d = q - p; L = d @ d; t = clip((s.V - p) @ d / L, 0, 1); c = p + t[:, None] * d; w = s.bw(a) if m is None else m; k0, k1 = (k, k) if np.isscalar(k) else k; s.V += (s.V - c) * (w * (k0 + (k1 - k0) * t - 1))[:, None]; return s
    def bone(s, name, par, pos): s.par[name] = par; s.J[name] = A(*pos); return name
    def ready(s):
        """깎기가 끝난 뒤: 가까운 점 찾기와 안쪽 판정 준비"""
        i = s.H['body']; s.bi = i; s.kd = cKDTree(s.V[i]); s.Wb = s.H['W'][i]; s.bod = obj('body0', s.V, s.H['F']['body'], s.H['UV']['body']); s.tree = bvh(s.bod); S().collection.objects.unlink(s.bod); return s
    def near(s, p, k=6):
        d, j = s.kd.query(p, k=k); w = 1 / (d + .004) ** 2; w /= w.sum(1, keepdims=True); return np.einsum('ij,ijk->ik', w, s.Wb[j])
    def scatter(s, n, mask, rmin=.02, rmax=None, src='body', tries=40, seed=0):
        """겉면 위 점(겹치지 않게). mask(P, N)->0~1. 반환 P, N, R"""
        r = np.random.RandomState(s.seed * 100 + seed); F = s.H['F'][src]; T = np.concatenate([F[:, :3], F[:, [0, 2, 3]]]); a, b, c = s.V[T[:, 0]], s.V[T[:, 1]], s.V[T[:, 2]]; cr = np.cross(b - a, c - a); ar = np.linalg.norm(cr, axis=1)
        m = n * tries; i = r.choice(len(T), m, p=ar / ar.sum()); u = np.sqrt(r.rand(m)); v = r.rand(m); P = a[i] * (1 - u)[:, None] + b[i] * (u * (1 - v))[:, None] + c[i] * (u * v)[:, None]; N = norm(cr[i]); k = mask(P, N); ok = r.rand(m) < k; P, N, k = P[ok], N[ok], k[ok]; rmax = rmax or rmin; R = rmin + (rmax - rmin) * r.rand(len(P)) ** 1.8 * (.35 + .65 * k); o = np.argsort(-R); keep = []; KP = np.zeros((0, 3)); KR = np.zeros(0)
        for j in o:
            if len(keep) >= n: break
            if len(KP) and (np.linalg.norm(KP - P[j], axis=1) < (KR + R[j]) * .78).any(): continue
            keep.append(j); KP = P[keep]; KR = R[keep]
        return P[keep], N[keep], R[keep]
    def names(s): return s.bn if hasattr(s, 'bn') else mh.BONES + [x for x in s.J if x not in mh.BONES]
    def weights(s, o, w):
        """w: None=몸에서 옮김, 뼈 이름, 또는 함수(P)->{뼈: 값}"""
        p = co(o); b = s.names(); W = np.zeros((len(p), len(b)))
        if (w is None or callable(w)) and not hasattr(s, 'bn'): q = s.near(p); W[:, :q.shape[1]] = q
        if isinstance(w, str): W[:, b.index(w)] = 1
        elif callable(w):
            for k, x in w(p).items(): x = clip(np.broadcast_to(x, len(p)), 0, 1)[:, None]; W *= 1 - x; W[:, [b.index(k)]] += x
        for j, n in enumerate(b):
            i = np.nonzero(W[:, j] > .012)[0]
            if not len(i): continue
            g = o.vertex_groups.get(n) or o.vertex_groups.new(name=n)
            for q in i: g.add([int(q)], float(W[q, j]), 'REPLACE')
    def add(s, name, hi, lo, mat, w=None, uv='smart', px=1., hide=True, ang=1.25):
        """hi·lo: (v,f) 또는 물체"""
        H = hi if hasattr(hi, 'data') else obj(name + '_hi', *hi); L = lo if hasattr(lo, 'data') else obj(name + '_lo', *lo)
        H.data.materials.clear(); H.data.materials.append(mat)
        for p in H.data.polygons: p.material_index = 0
        if uv == 'smart' and not hasattr(lo, 'data') and lo[0].shape[1] == 5: uv = 'keep'
        s.parts.append(dict(n=name, hi=H, lo=L, w=w, uv=uv, px=px, hide=hide, ang=ang)); return L
    # 몸
    def body(s, mat, lo=4500, disp=None, cover=None, eyes=None, sub=2, attrs=None, lowtex=None):
        """disp(P,N)->법선 방향 변위. cover(P)->True 면 옷 아래라 저해상에서 지움"""
        o = obj('body_hi', s.V, s.H['F']['body'], s.H['UV']['body']); delete_loose(o); o = mod(o, 'SUBSURF', levels=sub, render_levels=sub)
        if disp: p, n = co(o), nrm(o); setco(o, p + n * disp(p, n)[:, None])
        if attrs:
            p, n = co(o), nrm(o)
            for k, f in attrs.items(): attr(o, k, f(p, n))
        l = dup(o, 'body_lo')
        if cover: delfaces(l, cover(fc(l))); dropbits(l, 400)
        decimate(l, lo); s.add('body', o, l, mat, None, 'keep', 1.); return o
    def eye(s, mat):
        for k in 'lr': F = s.H['F'][f'helper-{k}-eye']; o = obj('eye' + k, s.V, F); delete_loose(o); l = decimate(dup(o), 40); s.add('eye' + k, mod(o, 'SUBSURF', levels=1), l, mat, 'head', 'smart', 1.2)
        return s
    def teeth(s, mat):
        for k, b in (('upper', 'head'), ('lower', 'jaw')): o = obj('teeth' + k, s.V, s.H['F'][f'helper-{k}-teeth']); delete_loose(o); l = dup(o); s.add('teeth' + k, mod(o, 'SUBSURF', levels=2), l, mat, b, 'smart', .6)
        return s
    # 옷
    def cloth(s, name, mat, keep, lo=1800, ease=.012, sub=3, grow=.05, frames=36, pin=None, tear=None, src='helper-tights', flare=None, thick=.003, smooth=6, grav=1., min_isl=300, stiff=1., w=None, px=1., bodyc=True, post=None):
        """keep(면 중심)->남길 곳. tear(면 중심)->찢어 없앨 곳. 천 물리로 주름을 만든다"""
        F = s.H['F'][src]; k = keep(s.V[F].mean(1)); F = F[k]; o = obj(name, s.V, F); delete_loose(o); laplace(o, smooth, .5)
        n = nrm(o); p = co(o); setco(o, p + n * (ease if np.isscalar(ease) else ease(p))[..., None] if not np.isscalar(ease) else p + n * ease)
        if flare: setco(o, co(o) + flare(co(o)))
        # 재단선: 앞판·뒤판
        b = bmesh.new(); b.from_mesh(o.data); b.normal_update()
        for e in b.edges: e.seam = len(e.link_faces) == 2 and (e.link_faces[0].normal.y > 0) != (e.link_faces[1].normal.y > 0)
        b.to_mesh(o.data); b.free(); active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.unwrap(method='ANGLE_BASED', margin=.01); bpy.ops.object.mode_set(mode='OBJECT')
        mod(o, 'SUBSURF', levels=sub, render_levels=sub)
        if tear is not None: delfaces(o, tear(fc(o))); dropbits(o, min_isl)
        if frames:
            import hashlib
            q = co(o); pw = clip(pin(q), 0, 1) if pin else np.zeros(len(q)); ck = OUT + 'cloth/' + hashlib.md5(b''.join(np.round(x, 4).astype(np.float32).tobytes() for x in (q, pw, s.V)) + repr((ease if np.isscalar(ease) else 0, grow, frames, stiff, grav, bodyc)).encode()).hexdigest()[:16] + '.npy'; os.makedirs(OUT + 'cloth', exist_ok=True)
            if os.path.exists(ck): setco(o, np.load(ck)); frames = 0
        if frames:
            if bodyc: c = obj('col', s.V, s.H['F']['body']); delete_loose(c); c.modifiers.new('C', 'COLLISION'); c.collision.thickness_outer = .004; c.collision.cloth_friction = 12
            g = o.vertex_groups.new(name='pin')
            for i in np.nonzero(pw > .01)[0]: g.add([int(i)], float(pw[i]), 'REPLACE')
            m = o.modifiers.new('cloth', 'CLOTH'); t = m.settings; t.quality = 5; t.mass = .25; t.tension_stiffness = t.compression_stiffness = 12 * stiff; t.shear_stiffness = 4 * stiff; t.bending_stiffness = .25 * stiff; t.shrink_min = -grow; t.effector_weights.gravity = grav; t.vertex_group_mass = 'pin'; t.pin_stiffness = 1; m.collision_settings.distance_min = .004; m.collision_settings.use_self_collision = False; t.air_damping = 3; m.point_cache.frame_end = frames
            for f in range(1, frames + 1): S().frame_set(f)
            e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()); v = np.empty(len(e.data.vertices) * 3); e.data.vertices.foreach_get('co', v); o.modifiers.clear(); setco(o, t2(v.reshape(-1, 3))); S().frame_set(1)
            np.save(ck, co(o))
            if bodyc: D.objects.remove(c)
        q = co(o); y0 = s.J['ulL'][1]; g = (q[:, 2] > s.J['ulL'][2]) * clip(1.6 - np.abs(q[:, 0]) / .07, 0, 1) * clip(1.5 - np.abs(q[:, 1] - y0 + .04) / .09, 0, 1)   # 가랑이 앞 천은 반듯하게
        if g.any(): laplace(o, 60, .5, g); q = co(o); k = (np.abs(q[:, 1] - y0 + .04) < .1) & (np.abs(q[:, 0]) > .08); z = np.percentile(q[k, 2], 92) if k.any() else 9; q[:, 2] = np.where(g > 0, q[:, 2] - g * np.maximum(0, q[:, 2] - z), q[:, 2]); b = s.V[s.bi]; i = s.kd.query(q)[1]; q[:, 2] = np.where(g > 0, np.maximum(q[:, 2], b[i, 2] + (.018 if name == 'shirt' else .009)), q[:, 2]); setco(o, q)
        if post: setco(o, post(co(o), nrm(o)))
        laplace(o, 1, .3); l = dup(o, name + '_lo'); o.vertex_groups.clear(); l.vertex_groups.clear(); decimate(l, lo); mod(o, 'SOLIDIFY', thickness=thick, offset=-1); s.add(name, o, l, mat, w, 'keep', px, False); return o
    # ------------------------------------------------ 마무리
    def layers(s, gap=.005):
        """겹쳐 입은 옷이 거의 같은 깊이로 지나가 깜빡이지 않게, 겉옷을 속옷 바깥으로 gap 이상 띄움 (신발 < 바지 < 치마 < 윗옷)"""
        Q = {p['n']: p for p in s.parts}
        if 'body' not in Q: return
        T = bvh(Q['body']['hi'])
        for o, un in (('pants', ('boots',)), ('skirt', ('pants', 'boots')), ('shirt', ('skirt', 'pants'))):
            if o not in Q: continue
            for u in un:
                if u not in Q: continue
                for w in ('lo', 'hi'):
                    U = bvh(Q[u][w]); uo = co(Q[u][w]); y0, y1 = uo[:, 1].min() - .02, uo[:, 1].max() + .02; ob = Q[o][w]; v = co(ob); vn = b2(nrm(ob)); add = np.zeros_like(v); n = 0
                    for i in np.nonzero((v[:, 1] > y0) & (v[:, 1] < y1))[0]:
                        q = b2(v[i]); hit = T.find_nearest(q.tolist(), .2)
                        if hit[0] is None: continue
                        d = np.array(hit[1]); h = U.ray_cast((q + d * .045).tolist(), (-d).tolist(), .07)
                        if h[0] is None: continue
                        # h[3] > .045: 속옷이 안쪽. 안쪽으로 gap 이 안 되면 모자란 만큼 밀어냄
                        t = gap - (h[3] - .045) + (.004 if vn[i] @ d > 0 else 0)  # 천 두께: 겉면은 4mm 더 바깥
                        if t > 0: add[i] = t2(d * t); n += 1
                    setco(ob, v + add); print('layer', o, u, w, n, f'{np.abs(add).max() * 1000:.0f}mm')
    def finish(s, size=1536, nsize=1024, osize=512, far=1800, mid=5000, margin=8, samples=1, q=(65, 47, 59), emit=False):
        t0 = time.time(); lows = []
        for p in s.parts:  # 바닥 아래로 나온 돌기: 멀리 떨어진 것은 지우고, 조금 나온 것은 바닥 위로 올림
            for o in (p['hi'], p['lo']):
                v = co(o); y = v[:, 1]
                if y.min() > -.002: continue
                e = np.array([x.vertices[:] for x in o.data.edges]); _, isl = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(len(v),) * 2), directed=False); low = np.full(isl.max() + 1, 9.); np.minimum.at(low, isl, y); bad = low[isl] < -.05
                if bad.mean() > .5: bad = y < -.2
                v[:, 1] = np.where(y < 0, np.minimum(-y * .05, .004), y); setco(o, v)
                if bad.any(): b = bmesh.new(); b.from_mesh(o.data); b.verts.ensure_lookup_table(); bmesh.ops.delete(b, geom=[b.verts[int(i)] for i in np.nonzero(bad)[0]], context='VERTS'); b.to_mesh(o.data); b.free(); o.data.update()
        s.layers()
        for p in s.parts:
            l = p['lo']; l.data.materials.clear(); l.vertex_groups.clear()
            s.weights(l, p['w'])
            if p['uv'] == 'smart':
                for u in list(l.data.uv_layers): l.data.uv_layers.remove(u)
                l.data.uv_layers.new(name='UV'); active(l); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=p.get('ang', 1.25), island_margin=.0, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
            l.data.uv_layers[0].name = 'UV'; attr(l, 'pid', np.full(len(l.data.vertices), len(lows))); lows.append(l)
        # 면적에 맞춘 무늬 밀도
        for l, p in zip(lows, s.parts):
            uv = np.empty(len(l.data.loops) * 2); l.data.uv_layers[0].data.foreach_get('uv', uv); uv = uv.reshape(-1, 2); V = co(l); a3 = a2 = 0; l.data.calc_loop_triangles()
            tv = np.array([t.vertices[:] for t in l.data.loop_triangles]); tl = np.array([t.loops[:] for t in l.data.loop_triangles]); a3 = np.linalg.norm(np.cross(V[tv[:, 1]] - V[tv[:, 0]], V[tv[:, 2]] - V[tv[:, 0]]), axis=1).sum(); e1, e2 = uv[tl[:, 1]] - uv[tl[:, 0]], uv[tl[:, 2]] - uv[tl[:, 0]]; a2 = np.abs(e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]).sum()
            l.data.uv_layers[0].data.foreach_set('uv', (uv * math.sqrt(a3 / max(a2, 1e-9)) * .2 * p['px']).ravel())
        pid = [dup(l) for l in lows]; J = join(pid, s.id + '_low'); active(J); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin=margin / 2048, shape_method='CONVEX'); bpy.ops.object.mode_set(mode='OBJECT')
        J.data.polygons.foreach_set('use_smooth', [True] * len(J.data.polygons)); mod(J, 'TRIANGULATE')
        for l in lows: D.objects.remove(l)
        # 부분별 저해상(같은 UV)으로 나눠 굽기
        ids = np.empty(len(J.data.vertices)); J.data.attributes['pid'].data.foreach_get('value', ids); fv = np.array([f.vertices[0] for f in J.data.polygons]); fid = ids[fv].round().astype(int); sc = S(); sc.render.bake.use_selected_to_active = True; sc.render.bake.margin = margin; sc.render.bake.margin_type = 'EXTEND'; sc.cycles.use_denoising = False; ims = {}
        bm = D.materials.new('bake'); bm.use_nodes = True; tn = bm.node_tree.nodes.new('ShaderNodeTexImage'); bm.node_tree.nodes.active = tn; J.data.materials.clear(); J.data.materials.append(bm); S().collection.objects.unlink(J)
        lo = [delfaces(dup(J, 'lo%d' % i), fid != i) for i in range(len(s.parts))]; passes = [('col', size, 'sRGB', 'EMIT', 4 * samples), ('rough', osize, 'Non-Color', 'EMIT', 2), ('ao', osize, 'Non-Color', 'AO', 24 * samples), ('nor', nsize, 'Non-Color', 'NORMAL', 20)] + ([('emit', osize, 'sRGB', 'EMIT', 2)] if emit else [])
        for l in lo: l.hide_render = True
        for k, sz, cs, ty, sp in passes:
            im = ims[k] = D.images.new(s.id + '_' + k, sz, sz, float_buffer=False, alpha=False); im.colorspace_settings.name = cs; im.generated_color = (.5, .5, 1, 1) if k == 'nor' else (1, 1, 1, 1) if k == 'ao' else (.0, .0, .0, 1); tn.image = im; sc.cycles.samples = sp; sc.render.bake.use_clear = False
            for m in MATS.values(): m.mode(k if k in ('col', 'rough', 'emit') else 'std')
            for l, p in zip(lo, s.parts):
                if k == 'emit' and MATS[p['hi'].data.materials[0].name].E is None: continue
                p['hi'].hide_render = False; l.hide_render = False; active(l, [p['hi']]); ex = p.get('ex', .02)
                bpy.ops.object.bake(type=ty, use_selected_to_active=True, cage_extrusion=ex, max_ray_distance=ex * 2.2, use_clear=False, margin=margin); l.hide_render = True
        for m in MATS.values(): m.mode('std')
        for l in lo: D.objects.remove(l)
        import PIL.Image as PI; a = {k: np.flipud(np.array(i.pixels[:], np.float32).reshape(i.size[1], i.size[0], 4)[..., :3]) for k, i in ims.items()}; T = OUT + s.id + '/'; os.makedirs(T, exist_ok=True); u8 = lambda x: (clip(x, 0, 1) * 255 + .5).astype(np.uint8)
        orm = np.stack([a['ao'][..., 0], a['rough'][..., 0], np.zeros_like(a['ao'][..., 0])], -1); cav = np.array(PI.fromarray(u8(a['ao'][..., 0])).resize((size, size), PI.BICUBIC)) / 255.; a['col'] = a['col'] * (.55 + .45 * cav[..., None])
        for n, x in (('col', a['col']), ('nor', a['nor']), ('orm', orm), *([('emit', a['emit'])] if emit else [])): PI.fromarray(u8(x)).save(T + n + '.png')
        s.low = J; s.sizes = {}; s.q = q; s.emit = emit; S().collection.objects.link(J); J.data.attributes.remove(J.data.attributes['pid']); print(f'[{s.id}] bake {time.time() - t0:.0f}s tris {len(tris(J))}'); s.mid = decimate(dup(J, s.id + '_mid'), mid); s.far = decimate(dup(J, s.id + '_far'), far); s.export(); return s
    def export(s, name=None):
        T = OUT + s.id + '/'; m = D.materials.new('M_' + s.id); m.use_nodes = True; t = m.node_tree; p = [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'][0]; m.use_backface_culling = False
        import PIL.Image as PI
        def I(n, cs, q): PI.open(T + n + '.png').save(T + n + '.webp', quality=q, method=6); i = D.images.load(T + n + '.webp', check_existing=False); i.colorspace_settings.name = cs; x = t.nodes.new('ShaderNodeTexImage'); x.image = i; return x.outputs[0]
        t.links.new(I('col', 'sRGB', s.q[0]), p.inputs['Base Color']); nm = t.nodes.new('ShaderNodeNormalMap'); t.links.new(I('nor', 'Non-Color', s.q[1]), nm.inputs['Color']); t.links.new(nm.outputs[0], p.inputs['Normal']); sp = t.nodes.new('ShaderNodeSeparateColor'); orm = I('orm', 'Non-Color', s.q[2]); t.links.new(orm, sp.inputs[0]); t.links.new(sp.outputs[1], p.inputs['Roughness']); t.links.new(sp.outputs[2], p.inputs['Metallic'])
        g = D.node_groups.get('glTF Material Output') or D.node_groups.new('glTF Material Output', 'ShaderNodeTree')
        if not len(g.interface.items_tree): g.interface.new_socket('Occlusion', in_out='INPUT', socket_type='NodeSocketFloat')
        x = t.nodes.new('ShaderNodeGroup'); x.node_tree = g; t.links.new(sp.outputs[0], x.inputs[0])
        if s.emit: t.links.new(I('emit', 'sRGB', 80), p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = 1
        arm = D.armatures.new('rig'); R = D.objects.new('rig', arm); S().collection.objects.link(R); active(R); bpy.ops.object.mode_set(mode='EDIT'); eb = {}
        for b in s.par: e = eb[b] = arm.edit_bones.new(b); h = b2(s.J[b]); e.head = h; e.tail = h + A(0, 0, .05)
        for b, q in s.par.items():
            if q: eb[b].parent = eb[q]
        bpy.ops.object.mode_set(mode='OBJECT')
        for o in (s.low, s.mid, s.far): o.data.materials.clear(); o.data.materials.append(m); o.parent = R; (o.modifiers.get('A') or o.modifiers.new('A', 'ARMATURE')).object = R; active(o); bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
        f = OUT + (name or s.id) + '.glb'; active(R, [s.low, s.mid, s.far]); bpy.ops.export_scene.gltf(filepath=f, export_format='GLB', use_selection=True, export_image_format='AUTO', export_animations=False, export_yup=True, export_tangents=False, export_attributes=False, export_def_bones=False, export_leaf_bone=False, export_skins=True, export_all_influences=False, export_extras=False)
        sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'guns')); import pack; pack.pack(f, f); import shutil; shutil.copy(f, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../games/bio-strike/mon', s.id + '.glb'))
        print(f'[{s.id}] {os.path.getsize(f) / 1024:.0f}KB low {len(tris(s.low))} mid {len(tris(s.mid))} far {len(tris(s.far))} bones {len(s.par)} verts {len(s.low.data.vertices)}', {n: os.path.getsize(T + n + ".webp") // 1024 for n in ('col', 'nor', 'orm')}); json.dump(dict(h=s.h, tags=s.tags), open(T + 'info.json', 'w')); return f
def delete_loose(o):
    b = bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b, geom=[v for v in b.verts if not v.link_faces], context='VERTS'); b.to_mesh(o.data); b.free(); return o

# ---------------------------------------------------------------- 미리 보기
def shots(out, objs=None, h=1.8, cams=((25, 1.), (-60, 1.), (180, 1.)), size=(560, 900), spp=40, zoom=None, sun=3.2):
    """회색 하늘빛 + 부드러운 해. 방향 여러 장을 옆으로 붙임"""
    s = S(); hid = [(o, o.hide_render) for o in s.objects]
    if objs is not None:
        for o in s.objects: o.hide_render = o.type == 'MESH' and o not in objs
    fl = obj('fl', A([-4, 0, -4], [4, 0, -4], [4, 0, 4], [-4, 0, 4]), [[0, 3, 2, 1]]); fm = Mat('fl%d' % time.time_ns(), '#6b6a66', .85).done(); fl.data.materials.append(fm)
    w = D.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.62, .68, .75, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; s.world = w; L = D.lights.new('s', 'SUN'); L.energy = sun; L.angle = .25; lo = D.objects.new('s', L); s.collection.objects.link(lo); lo.rotation_euler = (.75, .15, .7); R = D.lights.new('r', 'AREA'); R.energy = 60; R.size = 2; ro = D.objects.new('r', R); s.collection.objects.link(ro); ro.location = (1.5, 3, 2.4); ro.rotation_euler = (-.9, 0, 2.7)
    c = D.cameras.new('c'); C = D.objects.new('c', c); s.collection.objects.link(C); s.camera = C; c.lens = 70; c.sensor_fit = 'VERTICAL'; s.render.resolution_x, s.render.resolution_y = size; s.cycles.samples = spp; s.cycles.use_denoising = True; import PIL.Image as PI, mathutils; im = []
    for i, k in enumerate(cams):
        a = math.radians(k[0]); z = k[1]; ty = k[2] if len(k) > 2 else h * .5; tx = k[3] if len(k) > 3 else 0; d = h * 3.15 / z; C.location = (tx + math.sin(a) * d, -math.cos(a) * d, ty + h * .12); C.rotation_euler = (mathutils.Vector((tx, 0, ty)) - C.location).to_track_quat('-Z', 'Y').to_euler(); s.render.filepath = f'{OUT}_t{os.getpid()}_{i}.png'; bpy.ops.render.render(write_still=True); im.append(PI.open(s.render.filepath).convert('RGB').copy()); os.remove(s.render.filepath)
    W = PI.new('RGB', (sum(x.width for x in im), im[0].height)); x0 = 0
    for x in im: W.paste(x, (x0, 0)); x0 += x.width
    W.save(out, quality=92)
    for o in (fl, lo, ro, C): D.objects.remove(o)
    for o, v in hid: o.hide_render = v
