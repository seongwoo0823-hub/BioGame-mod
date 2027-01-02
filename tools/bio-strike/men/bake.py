# 부품(원본 hi → 게임용 lo) 굽기: 벌려 놓고 한 번에 노멀·색·거침/가리개, 제자리에서 그늘(AO)
import bpy, numpy as np, lib, mats, body, math, os
OUT = 'C:/Unreal/StrikeBake/out/men/'
class Comp:
    """lo=(V,F,uv|None) 또는 tris(줄일 삼각형 수). W=(n,뼈) 가중치 또는 함수(V)->W"""
    def __init__(s, name, hi, lo=None, tris=0, W=None, dens=1., ext=.012, hiw=None, flat=False, tag=None, col=None):
        s.name, s.hi, s.lo, s.tris, s.W, s.dens, s.ext, s.flat, s.tag, s.col, s.mirror = name, hi, lo, tris, W, dens, ext, flat, tag or name, col, None
def attrs(o, a):
    for k, v in a.items(): x = o.data.attributes.new(k, 'FLOAT', 'POINT'); x.data.foreach_set('value', np.asarray(v, np.float32))
def hiobj(c, off):
    O = []
    for i, h in enumerate(c.hi):
        V, F, m = h[:3]; o = lib.mesh(f'H_{c.name}_{i}', V, F); mt = m if not isinstance(m, str) else mats.get(m); o.data.materials.append(mt)
        ex = h[3] if len(h) > 3 else {}
        if 'uv' in ex: o.data.uv_layers.new().data.foreach_set('uv', np.asarray(ex['uv'], np.float32).ravel())
        attrs(o, {k: v for k, v in ex.items() if k not in ('uv', 'sub')})
        if ex.get('sub'): lib.mod(o, 'SUBSURF', levels=ex['sub']); lib.apply(o)
        o.location = off; O.append(o)
    if len(O) > 1:
        lib.active(O[0]); [q.select_set(True) for q in O]; bpy.ops.object.join()
    return O[0]
def align(me, co, U):
    """조각마다 몸의 위쪽이 그림 위쪽이 되게 돌림(위장 무늬 방향이 맞게)"""
    from scipy.sparse import coo_matrix; from scipy.sparse.csgraph import connected_components
    nl = len(U); k = {}; a, b = [], []
    for p in me.polygons:
        L = list(p.loop_indices); [(a.append(L[0]), b.append(x)) for x in L[1:]]
        for x in L: q = (me.loops[x].vertex_index, round(float(U[x, 0]), 6), round(float(U[x, 1]), 6)); (a.append(k[q]), b.append(x)) if q in k else k.__setitem__(q, x)
    lab = connected_components(coo_matrix((np.ones(len(a)), (a, b)), (nl, nl)), False)[1]; vi = np.array([l.vertex_index for l in me.loops]); y = co[vi, 1]; o = np.argsort(lab, kind='stable'); cut = np.r_[0, np.flatnonzero(np.diff(lab[o])) + 1, nl]
    for s, e in zip(cut[:-1], cut[1:]):
        i = o[s:e]; A = np.c_[U[i], np.ones(len(i))]; g = np.linalg.lstsq(A, y[i], rcond=None)[0][:2]; n = np.linalg.norm(g)
        if n > .15 * np.ptp(y[i]) / max(np.ptp(U[i]), 1e-9) and n > 1e-9: c, sn = g[1] / n, g[0] / n; U[i] = U[i] @ np.array([[c, sn], [-sn, c]])
    return U
def low(c):
    """게임용 모양과 UV"""
    if c.lo is not None: V, F, uv = (*c.lo, None)[:3]; o = lib.mesh('L_' + c.name, V, F)
    else:
        import kit; V, F = kit.joinp(c.hi); o = lib.mesh('L_' + c.name, V, F); uv = None
    n = sum(len(f) - 2 for f in F)
    if c.tris and n > c.tris: lib.mod(o, 'DECIMATE', ratio=c.tris / n); lib.apply(o)
    if uv is not None: o.data.uv_layers.new(name='UV').data.foreach_set('uv', np.asarray(uv, np.float32).ravel())
    else:
        o.data.uv_layers.new(name='UV'); lib.active(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.002, scale_to_bounds=False); bpy.ops.object.mode_set(mode='OBJECT')
    # 밀도 맞추기: 넓이 비율로 UV 크기 고름
    me = o.data; me.calc_loop_triangles(); co = lib.vco(o); U = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); a3 = a2 = 0
    for t in me.loop_triangles: p = co[list(t.vertices)]; q = U[list(t.loops)]; a3 += np.linalg.norm(np.cross(p[1] - p[0], p[2] - p[0])); d1, d2 = q[1] - q[0], q[2] - q[0]; a2 += abs(d1[0] * d2[1] - d1[1] * d2[0])
    U = align(me, co, U)
    U *= math.sqrt(a3 / max(a2, 1e-12)) * c.dens; me.uv_layers[0].data.foreach_set('uv', U.ravel()); return o
def run(comps, name, res=2048, spp=16, gpu=True, ao=.22):
    s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.samples = spp; s.cycles.use_denoising = False
    if gpu:
        p = bpy.context.preferences.addons['cycles'].preferences; p.compute_device_type = 'OPTIX'; p.get_devices(); [setattr(d, 'use', d.type != 'CPU') for d in p.devices]; s.cycles.device = 'GPU'
    w = bpy.data.worlds.new('w'); s.world = w; w.light_settings.distance = ao
    L = [low(c) for c in comps]; H = [hiobj(c, ((i % 8 - 4) * 3., 0, (i // 8) * 3.)) for i, c in enumerate(comps)]
    # 한 장에 모아 담기
    nv = [len(o.data.vertices) for o in L]; ids = np.repeat(np.arange(len(L)), nv); off = np.array([((i % 8 - 4) * 3., 0, (i // 8) * 3.) for i in range(len(L))])
    for o, i in zip(L, range(len(L))): a = o.data.attributes.new('cid', 'INT', 'POINT'); a.data.foreach_set('value', np.full(len(o.data.vertices), i, np.int32))
    lib.active(L[0]); [o.select_set(True) for o in L]; bpy.ops.object.join(); J = bpy.context.view_layer.objects.active
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=False, scale=True, merge_overlap=False, margin_method='FRACTION', margin=.0035, shape_method='CONCAVE'); bpy.ops.object.mode_set(mode='OBJECT')
    me = J.data; cid = np.empty(len(me.vertices), np.int32); me.attributes['cid'].data.foreach_get('value', cid); P = lib.vco(J).copy()
    lib.setco(J, P + off[cid]); m = bpy.data.materials.new('bk'); m.use_nodes = True; nt = m.node_tree; J.data.materials.clear(); J.data.materials.append(m); nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); b = nt.nodes.new('ShaderNodeBsdfPrincipled'); nt.links.new(b.outputs[0], o.inputs[0]); tn = nt.nodes.new('ShaderNodeTexImage'); nt.nodes.active = tn
    R = {}
    def bk(key, typ, sel, **k):
        im = bpy.data.images.new(key, res, res, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; tn.image = im
        bpy.ops.object.select_all(action='DESELECT'); [h.select_set(True) for h in H] if sel else None; J.select_set(True); bpy.context.view_layer.objects.active = J
        bpy.ops.object.bake(type=typ, use_selected_to_active=sel, margin=6, margin_type='EXTEND', **k); a = np.empty(res * res * 4, np.float32); im.pixels.foreach_get(a); R[key] = a.reshape(res, res, 4)[::-1, :, :3].copy(); bpy.data.images.remove(im); print('bake', key, flush=True)
    ex = dict(cage_extrusion=max(c.ext for c in comps), max_ray_distance=0.)
    mats.setpass('N'); bk('N', 'NORMAL', True, normal_space='TANGENT', **ex); s.world.light_settings.distance = .05; s.cycles.samples = 48; bk('A1', 'AO', True, **ex)
    s.cycles.samples = spp; mats.setpass('C'); bk('C', 'EMIT', True, **ex); mats.setpass('R'); bk('R', 'EMIT', True, **ex)
    [setattr(h, 'hide_render', True) for h in H]; tg = list(dict.fromkeys(c.tag for c in comps)); go = np.array([[tg.index(c.tag) * 2.5, 0, 0] for c in comps]) if name == 'gear' else np.zeros((len(comps), 3)); lib.setco(J, P + go[cid]); s.world.light_settings.distance = ao; s.cycles.samples = 64; bk('A2', 'AO', False)
    me.calc_loop_triangles(); T = np.array([t.vertices for t in me.loop_triangles]); TL = np.array([t.loops for t in me.loop_triangles]); U = np.empty(len(me.loops) * 2); me.uv_layers[0].data.foreach_get('uv', U); U = U.reshape(-1, 2); n = np.empty(len(me.loops) * 3); me.corner_normals.foreach_get('vector', n); n = n.reshape(-1, 3)
    from scipy.ndimage import gaussian_filter as gf
    A = np.clip(R['A1'][..., 0], 0, 1) ** .9 * gf(np.clip(R['A2'][..., 0], 0, 1), 1.2); ORM = np.stack([A, R['R'][..., 1], R['R'][..., 2]], -1)
    W = np.zeros((len(P), len(body.NAMES)))
    for i, c in enumerate(comps): k = cid == i; W[k] = c.W(P[k]) if callable(c.W) else c.W
    k = np.array([c.name in ('skirtf', 'skirts') or c.tag == 'cloth' for c in comps])[cid[T[:, 0]]]; k = k if k.any() else np.ones(len(T), bool); cr = lambda a, b: np.abs(a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]).sum(); u3 = U[TL][k]; q3 = P[T[k]]; dens = float(np.sqrt(cr(u3[:, 1] - u3[:, 0], u3[:, 2] - u3[:, 0]) / np.linalg.norm(np.cross(q3[:, 1] - q3[:, 0], q3[:, 2] - q3[:, 0]), axis=1).sum())); print('uv/m', dens)
    np.savez(OUT + f'b_{name}', dens=dens, P=P, T=T, UV=U[TL], N=n[TL], cid=cid, W=W, names=[c.name for c in comps], tags=[c.tag for c in comps])
    np.savez(OUT + f't_{name}', C=R['C'].astype(np.float16), N=R['N'].astype(np.float16), M=ORM.astype(np.float16)); print(name, 'tris', len(T), {c.name: int((cid[T[:, 0]] == i).sum()) for i, c in enumerate(comps)}, flush=True)
    return J
