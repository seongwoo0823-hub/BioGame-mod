"""총 하나(또는 파츠 묶음)를 펴고, 재질을 구워 GLB 와 webp 로 내보냄
사용: bake.py <총|parts> [c=2048] [n=2048] [o=1024] [smp=48] [shot]"""
import sys, os, importlib, time, io
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import kit, shot; from kit import *
DL = os.environ.get('GUN_DL', 'C:/Unreal/StrikeBake/dl/F'); OUT = os.environ.get('GUN_OUT', 'C:/Unreal/StrikeBake/out/F'); GAME = os.path.normpath(HERE + '/../../../games/bio-strike/guns')
# 재질: 색(선형), 금속, 거칠기, 닳은 자리 색, 닳음, 표면 무늬, 겉칠 가능
K = dict(
 rcv=dict(c=(.026,.027,.029), m=.55, r=.43, w=(.36,.35,.34), wr=.34, a=1.0, paint=1), hgd=dict(c=(.029,.030,.032), m=.5, r=.47, w=(.36,.35,.34), wr=.36, a=.9, paint=1),
 steel=dict(c=(.056,.053,.050), m=.82, r=.42, w=(.40,.385,.36), wr=.25, a=.9), steelp=dict(c=(.056,.053,.050), m=.82, r=.42, w=(.40,.385,.36), wr=.25, a=.9, paint=1), bare=dict(c=(.44,.43,.41), m=1, r=.27, w=(.6,.59,.57), wr=.2, a=.5),
 poly=dict(c=(.0175,.0175,.018), m=0, r=.56, w=(.055,.054,.052), wr=.45, a=.5, paint=1, bump='grain'), magp=dict(c=(.019,.019,.0195), m=0, r=.52, w=(.06,.058,.055), wr=.42, a=.7, paint=1, bump='grain'), grip=dict(c=(.0165,.0165,.0165), m=0, r=.66, w=(.045,.044,.042), wr=.5, a=.5, paint=.0, bump='stipple'), rub=dict(c=(.014,.014,.014), m=0, r=.82, w=(.03,.03,.03), wr=.7, a=.3, bump='grain'),
 brass=dict(c=(.62,.42,.17), m=1, r=.26, w=(.75,.55,.27), wr=.2, a=.3), copper=dict(c=(.55,.27,.15), m=1, r=.30, w=(.7,.4,.25), wr=.25, a=.3), olive=dict(c=(.070,.076,.046), m=0, r=.58, w=(.17,.17,.15), wr=.4, a=.8, paint=1, bump='grain'), tan=dict(c=(.165,.125,.078), m=0, r=.56, w=(.10,.10,.10), wr=.4, a=.8, paint=1, bump='grain'),
 wood=dict(c=(.17,.085,.04), m=0, r=.44, w=(.26,.15,.08), wr=.55, a=.7, bump='wood'), gasr=dict(c=(.15,.020,.014), m=0, r=.40, w=(.30,.29,.28), wr=.38, a=1.2), gasy=dict(c=(.34,.21,.03), m=0, r=.42, w=(.30,.29,.28), wr=.38, a=1.2), frost=dict(c=(.17,.182,.187), m=.0, r=.50, paint=1, w=(.45,.45,.45), wr=.3, a=.9), alu=dict(c=(.50,.50,.49), m=1, r=.36, w=(.66,.66,.65), wr=.25, a=.6, bump='brush'), hose=dict(c=(.018,.018,.018), m=0, r=.55, w=(.05,.05,.05), wr=.5, a=.3, bump='grain'),
 case_r=dict(c=(.115,.016,.012), m=0, r=.38, w=(.35,.08,.06), wr=.5, a=.4), ogreen=dict(c=(.045,.060,.030), m=0, r=.48, w=(.33,.32,.30), wr=.36, a=1.0), glow=dict(c=(.75,.28,.08), m=0, r=.5, w=(.75,.3,.1), wr=.5, a=0), dark=dict(c=(.006,.006,.006), m=0, r=.9, w=(.01,.01,.01), wr=.9, a=0), white=dict(c=(.40,.40,.38), m=0, r=.5, w=(.4,.4,.4), wr=.5, a=.5))
def font(px, bold=True): return ImageFont.truetype('C:/Windows/Fonts/' + ('malgunbd.ttf' if bold else 'malgun.ttf'), max(6, int(px)))
def decals(M, bb):
    """옆면 글·새김 그림 두 장. r 깊이, g 흰 칠, b 붉은 칠"""
    y0, y1, z0, z1 = bb; PX = 5200; W = int((y1-y0)*PX); H = int((z1-z0)*PX); im = {}
    for s in 'LR':
        I = Image.new('RGB', (W, H), 0); D = ImageDraw.Draw(I)
        X = (lambda y: (y1-y)*PX) if s == 'L' else (lambda y: (y-y0)*PX); Zz = lambda z: (z1-z)*PX
        for t in getattr(M, 'TEXT', []):
            txt, y, z, h, col, sd = t[:6]
            if sd != s: continue
            f = font(h*PX*1.25); c = (255, 0, 0) if col is None else (110, 255, 0) if col == 'w' else (110, 0, 255); D.text((X(y), Zz(z)), txt, font=f, fill=c, anchor='mm')
        for l in getattr(M, 'LINES', []):   # (점들, 폭, 어느 쪽, 세기)
            pts, w, sd = l[:3]; g = int(255*(l[3] if len(l) > 3 else .8))
            if sd in (s, 'B'): D.line([(X(a), Zz(b)) for a, b in pts], fill=(g, 0, 0), width=max(1, int(w*PX)), joint='curve')
        for l in getattr(M, 'MARKS', []):   # 칠한 네모·줄: (y0,z0,y1,z1,색,쪽)
            a, b, c2, d, col, sd = l
            if sd in (s, 'B'): D.rectangle([min(X(a), X(c2)), min(Zz(b), Zz(d)), max(X(a), X(c2)), max(Zz(b), Zz(d))], fill=(0, 255, 0) if col == 'w' else (0, 0, 255))
        A = np.asarray(I.filter(ImageFilter.GaussianBlur(.8)), np.float32)[::-1] / 255
        b = bpy.data.images.new('dec' + s, W, H, float_buffer=True, is_data=True); q = np.ones((H, W, 4), np.float32); q[..., :3] = A; b.pixels.foreach_set(q.ravel()); b.update(); im[s] = b
    return im
class NG:
    def __init__(s, m): m.use_nodes = True; s.t = m.node_tree; s.t.nodes.clear()
    def n(s, ty, **k):
        o = s.t.nodes.new('ShaderNode' + ty)
        for a, v in k.items(): setattr(o, a, v)
        return o
    def l(s, a, b): s.t.links.new(a, b)
    def val(s, sock, v):
        if hasattr(v, 'is_output'): s.l(v, sock)
        elif isinstance(v, tuple) and len(v) == 3 and len(getattr(sock, 'default_value', (0,)*3)) == 4: sock.default_value = (*v, 1)
        else: sock.default_value = v
    def math(s, op, a, b=0, c=None, clamp=False):
        o = s.n('Math', operation=op, use_clamp=clamp); s.val(o.inputs[0], a); s.val(o.inputs[1], b)
        if c is not None: s.val(o.inputs[2], c)
        return o.outputs[0]
    def mr(s, v, a, b, c=0., d=1.):
        o = s.n('MapRange', clamp=True); [s.val(o.inputs[i], x) for i, x in enumerate((v, a, b, c, d))]; return o.outputs[0]
    def mix(s, f, a, b, mode='MIX'):
        o = s.n('Mix', data_type='RGBA', blend_type=mode); s.val(o.inputs[0], f); s.val(o.inputs[6], a); s.val(o.inputs[7], b); return o.outputs[2]
    def img(s, name, vec, kind='Color', noncol=True):
        f = f'{DL}/{name}/{name}_1K-JPG_{kind}.jpg'; i = bpy.data.images.load(f, check_existing=True); i.colorspace_settings.name = 'Non-Color' if noncol else 'sRGB'; o = s.n('TexImage', image=i, projection='BOX', projection_blend=.25); s.l(vec, o.inputs[0]); return o.outputs[0]
    def scale(s, v, k): o = s.n('VectorMath', operation='SCALE'); s.l(v, o.inputs[0]); o.inputs[3].default_value = k; return o.outputs[0]
    def noise(s, v, k, d=3.): o = s.n('TexNoise'); s.l(v, o.inputs['Vector']); o.inputs['Scale'].default_value = k; o.inputs['Detail'].default_value = d; return o.outputs[0]
def shader(m, p, dec, bb, rb=.0008):
    g = NG(m); at = g.n('Attribute', attribute_name='gp'); gp = at.outputs['Vector']; geo = g.n('NewGeometry'); tn = geo.outputs['True Normal']
    b1 = g.n('Bevel', samples=8); b1.inputs[0].default_value = rb; b2 = g.n('Bevel', samples=8); b2.inputs[0].default_value = .0019
    dt = g.n('VectorMath', operation='DOT_PRODUCT'); g.l(b2.outputs[0], dt.inputs[0]); g.l(tn, dt.inputs[1]); edge = g.math('SUBTRACT', 1, dt.outputs['Value'])
    ao = g.n('AmbientOcclusion', samples=12); ao.inputs['Distance'].default_value = .045; ao2 = g.n('AmbientOcclusion', samples=8); ao2.inputs['Distance'].default_value = .006; A = ao.outputs['AO']; A2 = ao2.outputs['AO']
    n1 = g.noise(gp, 260, 4); n2 = g.noise(gp, 22, 3); n3 = g.noise(gp, 70, 5)
    fp = g.img('Fingerprints002', g.scale(gp, 1/.11), 'Opacity'); sm = g.img('Smear002', g.scale(gp, 1/.19), 'Roughness'); sc = g.img('Scratches003', g.scale(gp, 1/.13), 'Opacity'); sc2 = g.img('Scratches001', g.scale(gp, 1/.10), 'Opacity'); du = g.img('SurfaceImperfections017', g.scale(gp, 1/.14), 'Opacity'); bl = g.img('Metal046B', g.scale(gp, 1/.16))
    conv = g.mr(A2, .55, .9); noi = g.math('ADD', g.math('MULTIPLY', n1, .55), g.math('MULTIPLY', n2, .65))
    wear = g.math('MULTIPLY', g.math('MULTIPLY', g.mr(edge, .012, .16), conv), g.mr(noi, .52, .70)); thin = g.math('MULTIPLY', g.math('MULTIPLY', g.mr(edge, .03, .2), conv), .30)
    wear = g.math('MULTIPLY', g.math('MAXIMUM', wear, thin), p['a'], clamp=True)
    scr = g.math('MULTIPLY', g.math('MAXIMUM', g.mr(sc, .30, .75), g.math('MULTIPLY', g.mr(sc2, .45, .9), .5)), g.mr(n2, .42, .62)); wr = g.math('MAXIMUM', wear, g.math('MULTIPLY', scr, .42 * p['a']), clamp=True)
    dirt = g.math('MULTIPLY', g.mr(A, .82, .30), g.mr(g.math('ADD', g.math('MULTIPLY', du, .6), n3), .35, .85)); flat = g.math('MULTIPLY', g.mr(du, .55, .95), .10); dirt = g.math('MAXIMUM', g.math('MULTIPLY', dirt, .48), flat)
    blot = g.mr(bl, .0, .18, .84, 1.16); base = g.mix(1., p['c'], g.n('CombineColor').outputs[0], 'MULTIPLY'); cc = base.node.inputs[7].links[0].from_node; [g.l(blot, cc.inputs[i]) for i in range(3)]
    if p.get('bump') == 'wood': wd = g.n('TexImage', projection='BOX', projection_blend=.3); wd.image = bpy.data.images.load(f'{DL}/Wood049/Wood049_1K-JPG_Color.jpg', check_existing=True); rot = g.n('Mapping'); g.l(gp, rot.inputs[0]); rot.inputs['Rotation'].default_value = (0, 0, PI/2); rot.inputs['Scale'].default_value = (4, 9, 9); g.l(rot.outputs[0], wd.inputs[0]); base = g.mix(1., wd.outputs[0], (.62, .36, .22), 'MULTIPLY')
    # 옆면 글
    sep = g.n('SeparateXYZ'); g.l(gp, sep.inputs[0]); nx = g.n('SeparateXYZ'); g.l(tn, nx.inputs[0]); y0, y1, z0, z1 = bb; v = g.mr(sep.outputs[2], z0, z1); D = None
    if dec:
        for s in 'LR':
            u = g.mr(sep.outputs[1], y1, y0) if s == 'L' else g.mr(sep.outputs[1], y0, y1); cv = g.n('CombineXYZ'); g.l(u, cv.inputs[0]); g.l(v, cv.inputs[1]); ti = g.n('TexImage', image=dec[s], extension='CLIP'); g.l(cv.outputs[0], ti.inputs[0])
            k = g.mr(nx.outputs[0], -.75, -.9) if s == 'L' else g.mr(nx.outputs[0], .75, .9); q = g.mix(k, (0, 0, 0), ti.outputs[0]); D = q if D is None else g.mix(1., D, q, 'ADD')
        sd = g.n('SeparateColor'); g.l(D, sd.inputs[0]); dr, dg, db = sd.outputs
        if p.get('nodec'): dr = dg = db = 0.
    else: dr = dg = db = 0.
    worn = g.math('SUBTRACT', 1, g.math('MULTIPLY', g.mr(n3, .5, .68), .75)); base = g.mix(g.math('MULTIPLY', dg, worn), base, (.50, .49, .45)); base = g.mix(g.math('MULTIPLY', db, worn), base, (.42, .03, .02)); base = g.mix(g.math('MULTIPLY', dr, .45), base, (.10, .098, .09))
    col = g.mix(wr, base, p['w']); col = g.mix(dirt, col, (.085, .076, .062))
    ro = g.math('ADD', p['r'], g.math('MULTIPLY', g.math('SUBTRACT', fp, .30), -.28)); ro = g.math('ADD', ro, g.math('MULTIPLY', g.math('SUBTRACT', sm, .35), .30)); ro = g.math('ADD', ro, g.math('MULTIPLY', g.math('SUBTRACT', n3, .5), .16))
    rm = g.n('Mix', data_type='FLOAT'); g.val(rm.inputs[0], wr); g.val(rm.inputs[2], ro); g.val(rm.inputs[3], p['wr']); ro = g.math('ADD', rm.outputs[0], g.math('MULTIPLY', dirt, .32)); ro = g.math('MINIMUM', g.math('MAXIMUM', ro, .14), .95)
    me = g.math('MULTIPLY', g.math('ADD', p['m'], g.math('MULTIPLY', wr, (1. if p['w'][0] > .25 else 0.) - p['m'] if p['w'][0] > .25 else 0.)), g.math('SUBTRACT', 1, g.math('MULTIPLY', dirt, .85)), clamp=True)
    pm = g.math('MULTIPLY', g.math('SUBTRACT', 1, g.math('MAXIMUM', g.math('MULTIPLY', wr, 1.0), g.math('MAXIMUM', dg, db)), clamp=True), float(p.get('paint', 0)))
    # 요철
    def bump(h, dist, nrm, st=1.): o = g.n('Bump'); o.inputs['Strength'].default_value = st; o.inputs['Distance'].default_value = dist; g.val(o.inputs['Height'], h); g.l(nrm, o.inputs['Normal']); return o.outputs[0]
    N = b1.outputs[0]; kd = p.get('bump'); N = bump(g.noise(gp, 1500, 2), .00006 if kd != 'grain' else .00014, N); N = bump(g.math('ADD', g.math('MULTIPLY', sc, -.5), g.math('MULTIPLY', wear, g.math('MULTIPLY', n1, -.45))), .00009, N)
    if kd == 'stipple':
        vo = g.n('TexVoronoi'); g.l(gp, vo.inputs['Vector']); vo.inputs['Scale'].default_value = 620; N = bump(g.mr(vo.outputs['Distance'], .15, .55, 1, 0), .00042, N)
    if kd == 'wood': N = bump(wd.outputs[0], .00025, N)
    if kd == 'brush': N = bump(g.img('Metal009', g.scale(gp, 1/.05)), .00005, N)
    if dec and not p.get('nodec'): N = bump(dr, .00028, N, 1.) if False else bump(g.math('MULTIPLY', dr, -1), .00034, N)
    out = g.n('OutputMaterial'); bs = g.n('BsdfPrincipled'); g.l(N, bs.inputs['Normal']); g.val(bs.inputs['Base Color'], col); g.val(bs.inputs['Roughness'], ro); g.val(bs.inputs['Metallic'], me)
    em = {}
    c3 = g.n('CombineColor'); g.l(A, c3.inputs[0]); g.l(ro, c3.inputs[1]); g.l(me, c3.inputs[2])
    for k, v in (('c', col), ('o', c3.outputs[0]), ('p', pm)): e = g.n('Emission'); g.val(e.inputs[0], v); em[k] = e.outputs[0]
    em['n'] = bs.outputs[0]; g.tgt = g.n('TexImage'); g.out = out; g.em = em; return g
def unwrap(objs, margin=.0022, ang=50):
    """무늬 자리 펴기. 같은 모양은 첫 번째 것만 펴고 나머지는 베낌"""
    vl = bpy.context.view_layer
    for o in objs:
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
        # 둥근 면은 부드럽게, 각진 면은 날카롭게
        vl.objects.active = o; [x.select_set(False) for x in bpy.context.selected_objects]; o.select_set(True); bpy.ops.object.shade_smooth_by_angle(angle=rad(38), keep_sharp_edges=False)
    for o in objs: o.select_set(True)
    def sel(f):
        for o in objs:
            n = len(o.data.polygons); a = np.zeros(n, np.int32); o.data.attributes['icopy'].data.foreach_get('value', a); o.data.polygons.foreach_set('select', f(o, a))
            o.data.vertices.foreach_set('select', np.zeros(len(o.data.vertices), bool)); o.data.edges.foreach_set('select', np.zeros(len(o.data.edges), bool)); o.data.update()
    bpy.context.scene.tool_settings.mesh_select_mode = (False, False, True); sel(lambda o, a: a == 0); bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.uv.smart_project(angle_limit=rad(ang), island_margin=0, area_weight=0, correct_aspect=True, scale_to_bounds=False); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.average_islands_scale(); bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs:   # 중요도에 따라 크기 조절
        k = o['uvk']; u = np.zeros(len(o.data.loops)*2, np.float32); o.data.uv_layers.active.data.foreach_get('uv', u); o.data.uv_layers.active.data.foreach_set('uv', u*k)
    sel(lambda o, a: a == 0); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(rotate=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE', scale=True); bpy.ops.object.mode_set(mode='OBJECT')
    for o in objs:
        me = o.data; n = len(me.polygons); I, C, F, S, T = (np.zeros(n, np.int32) for _ in range(5)); me.attributes['iid'].data.foreach_get('value', I); me.attributes['icopy'].data.foreach_get('value', C); me.attributes['iface'].data.foreach_get('value', F); me.polygons.foreach_get('loop_start', S); me.polygons.foreach_get('loop_total', T)
        u = np.zeros(len(me.loops)*2, np.float32); uv = me.uv_layers.active; uv.data.foreach_get('uv', u); u = u.reshape(-1, 2); src = {(I[i], F[i]): i for i in range(n) if C[i] == 0 and I[i]}
        for i in range(n):
            if C[i] > 0: j = src[(I[i], F[i])]; u[S[i]:S[i]+T[i]] = u[S[j]:S[j]+T[j]]
        uv.data.foreach_set('uv', u.ravel())
def bake_target(objs):
    """한 물체로 합쳐 서로 떨어뜨려 놓은 굽기용 사본 (겹치는 사본 면은 뺌)"""
    cp = []
    for i, o in enumerate(objs): c = o.copy(); c.data = o.data.copy(); bpy.context.scene.collection.objects.link(c); c.location = (1.5 * (i + 1), 0, 0); cp.append(c)
    [x.select_set(False) for x in bpy.context.selected_objects]; [c.select_set(True) for c in cp]; bpy.context.view_layer.objects.active = cp[0]; bpy.ops.object.join(); b = bpy.context.view_layer.objects.active; b.name = 'BAKE'
    bm = bmesh.new(); bm.from_mesh(b.data); l = bm.faces.layers.int.get('icopy'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[l] > 0], context='FACES'); bm.to_mesh(b.data); bm.free(); return b
def px(im): a = np.zeros(im.size[0]*im.size[1]*4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[::-1, :, :3]
def srgb(a): a = np.clip(a, 0, 1); return np.where(a <= .0031308, a*12.92, 1.055*a**(1/2.4)-.055)
def u8(a, seed=1): r = np.random.default_rng(seed).random(a.shape) - .5; return np.clip(np.round(a*255 + r*.6), 0, 255).astype(np.uint8)
def run_bake(b, gs, sizes, smp):
    sc = bpy.context.scene; sc.cycles.samples = smp; sc.cycles.use_denoising = False; sc.render.bake.margin = 8; sc.render.bake.margin_type = 'EXTEND'; sc.render.bake.use_clear = True; R = {}
    [x.select_set(False) for x in bpy.context.selected_objects]; b.select_set(True); bpy.context.view_layer.objects.active = b
    for k in ('c', 'p', 'o', 'n'):
        im = bpy.data.images.new('bk_' + k, sizes[k], sizes[k], float_buffer=True, is_data=True)
        for g in gs.values(): g.t.links.new(g.em[k], g.out.inputs[0]); g.tgt.image = im; g.t.nodes.active = g.tgt
        bpy.ops.object.bake(type='NORMAL' if k == 'n' else 'EMIT'); R[k] = px(im).copy(); print('구움', k, round(float(R[k].mean()), 3), flush=True)
    return R
def savew(a, path, q, size=None, exact=False):
    im = Image.fromarray(a)
    if size and size != im.size[0]: im = im.resize((size, size), Image.LANCZOS)
    im.save(path, 'WEBP', quality=q, method=6, alpha_quality=70, exact=False); return os.path.getsize(path)
def save_maps(R, name, sizes, q=(56, 58, 42), small=512):
    """c 색, n 노멀, o 그늘·거침·금속, p 겉칠할 수 있는 자리(작게). _s 는 가벼운 화질과 3인칭용"""
    os.makedirs(GAME, exist_ok=True); T = []
    for k, a, qq, s2 in (('c', u8(srgb(R['c'])), q[0], small), ('n', u8(R['n'], 2), q[1], small), ('o', u8(R['o'], 3), q[2], small//2)): T.append(savew(a, f'{GAME}/{name}_{k}.webp', qq, min(a.shape[0], {'n': 1536 if name == 'hands' else 1152, 'o': 800}.get(k, 4096)))); T.append(savew(a, f'{GAME}/{name}_{k}_s.webp', qq - 6, s2))
    if R['p'].max() > .1: T.append(savew(u8(R['p']), f'{GAME}/{name}_p.webp', 40, 512))
    print('그림', [t // 1024 for t in T]); return sum(T)
def lod(o, name, ratio):
    """멀리서 볼 가벼운 모양: 레일 이빨과 작은 나사를 빼고 줄임"""
    c = o.copy(); c.data = o.data.copy(); c.name = name; bpy.context.scene.collection.objects.link(c); bm = bmesh.new(); bm.from_mesh(c.data); l = bm.faces.layers.int.get('iid'); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[l] > 0], context='FACES')
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.00002); bm.to_mesh(c.data); bm.free()
    if len(c.data.polygons) == 0: bpy.data.objects.remove(c); return None
    m = c.modifiers.new('d', 'DECIMATE'); m.ratio = ratio; m.use_collapse_triangulate = True; kit._bake_mods(c); return c
def export(objs, path, sockets):
    """gun 재질 하나, 소켓은 빈 물체로"""
    g = mat('gun'); g.use_nodes = True
    for o in objs:
        keep = {i for i, m in enumerate(o.data.materials) if m and m.name in ('lens', 'glowlens')}; idx = np.zeros(len(o.data.polygons), np.int32); o.data.polygons.foreach_get('material_index', idx); ms = [m for m in o.data.materials]; o.data.materials.clear(); o.data.materials.append(g)
        new = np.zeros_like(idx)
        for i in keep: o.data.materials.append(ms[i]); new[idx == i] = len(o.data.materials) - 1
        o.data.polygons.foreach_set('material_index', new)
        for a in ('gp', 'iid', 'icopy', 'iface'):
            if o.data.attributes.get(a): o.data.attributes.remove(o.data.attributes[a])
    E = []
    for par, name, p, rot in sockets:
        e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e); e.parent = par; e.location = p - par.location
        if rot: e.rotation_euler = [rad(a) for a in rot]
        E.append(e)
    [x.select_set(False) for x in bpy.context.selected_objects]; [o.select_set(True) for o in objs + E]
    tmp = f'{OUT}/raw_' + os.path.basename(path); bpy.ops.export_scene.gltf(filepath=tmp, export_format='GLB', use_selection=True, export_apply=False, export_animations=False, export_image_format='NONE', export_yup=True, export_extras=False, export_materials='EXPORT', export_attributes=False); import pack; return pack.pack(tmp, path)
def finish(M, G, objs, name, t0, T):
    W = []; full = {o.name: tris(o) for o in objs}; df = set(getattr(M, 'DEFAULT', full)); tot = sum(v for k, v in full.items() if k in df); tgt = getattr(M, 'WTRIS', 2600)
    sock = [(p.obj, n if n.startswith('sight') is False else n, q, r) for p in G.values() for n, (q, r) in p.empties.items()]
    for o in objs:
        if o.name in getattr(M, 'NOWORLD', ('trigger', 'sel')): continue
        w = lod(o, 'w_' + o.name, .5); 
        if not w: continue
        r = min(1, tgt / max(tot, 1) * 1.9) if name not in ('parts', 'gear') else min(1, .22); bpy.data.objects.remove(w); w = lod(o, 'w_' + o.name, r); W.append(w)
    print('삼각형', full, '기본 합', tot, '| 세계용 기본', sum(tris(w) for w in W if w.name[2:] in df))
    S = export(objs + W, f'{GAME}/{name}.glb', sock); print('용량 GLB', S//1024, 'KB  그림', T//1024, 'KB', round(time.time()-t0, 1), '초')
def main():
    a = dict(x.split('=') if '=' in x else (x, 1) for x in sys.argv[2:]); name = sys.argv[1]; t0 = time.time(); reset(); M = importlib.import_module('gun_' + name if name not in ('parts', 'gear') else name); G = M.build(); objs = [p.join() for p in G.values()]
    sizes = dict(c=int(a.get('c', getattr(M, 'SIZE', 2048))), n=int(a.get('n', getattr(M, 'SIZE', 2048))), o=int(a.get('o', 1024)), p=512); shot.env()
    used = sorted({m.name for o in objs for m in o.data.materials}); print('재질', used); unwrap(objs, 4.5 / sizes['c']); print('폄', round(time.time()-t0, 1), flush=True)
    if 'maps' in a: Z = np.load(f'{OUT}/bake_{name}.npz'); save_maps({k: Z[k].astype(np.float32) for k in Z}, name, sizes); return
    if 'geo' in a: return finish(M, G, objs, name, t0, 0)
    b = bake_target(objs); co = [v for o in objs for v in ((o.matrix_world @ Vector(c)) for c in o.bound_box)]; bb = (min(v.y for v in co)-.005, max(v.y for v in co)+.005, min(v.z for v in co)-.005, max(v.z for v in co)+.005)
    dec = decals(M, bb) if getattr(M, 'TEXT', None) else None; gs = {m.name: shader(m, K.get(m.name, K['dark']), dec, bb) for m in b.data.materials}
    for o in objs: o.hide_render = True
    R = run_bake(b, gs, sizes, int(a.get('smp', 48))); bpy.data.objects.remove(b); np.savez_compressed(f'{OUT}/bake_{name}.npz', **{k: v.astype(np.float16) for k, v in R.items()})
    T = save_maps(R, name, sizes, getattr(M, 'Q', (56, 58, 42))); finish(M, G, objs, name, t0, T)
if __name__ == '__main__': main()
