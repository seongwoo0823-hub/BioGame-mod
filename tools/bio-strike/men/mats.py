# 굽기용 재질. 색(C)·거침+물들임 가리개(R)·요철을 각각 출력으로 갈아 끼울 수 있게 만든다
import bpy, numpy as np, os
TX = os.environ.get('MENTEX', 'C:/Unreal/StrikeBake/dl/men/')
_mean = {}
def img(name, kind, nc):
    p = f'{TX}{name}/{name}_1K-JPG_{kind}.jpg'; im = bpy.data.images.load(p, check_existing=True)
    if nc: im.colorspace_settings.name = 'Non-Color'
    return im
def mean(name):
    if name not in _mean:
        from PIL import Image
        a = np.asarray(Image.open(f'{TX}{name}/{name}_1K-JPG_Color.jpg').convert('RGB').resize((64, 64)), float) / 255; a = np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4); _mean[name] = float((a @ [.2126, .7152, .0722]).mean())
    return _mean[name]
class G:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.co = s.n('ShaderNodeTexCoord').outputs['Object']
    def n(s, t, **k):
        x = s.t.nodes.new(t)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def put(s, sock, v):
        if hasattr(v, 'links') or isinstance(v, bpy.types.NodeSocket): s.l(v, sock)
        else: sock.default_value = v
    def math(s, op, a, b=0., c=None):
        x = s.n('ShaderNodeMath', operation=op); s.put(x.inputs[0], a); s.put(x.inputs[1], b)
        if c is not None: s.put(x.inputs[2], c)
        return x.outputs[0]
    def mix(s, f, a, b):
        x = s.n('ShaderNodeMix', data_type='RGBA'); s.put(x.inputs[0], f); s.put(x.inputs[6], a if not isinstance(a, tuple) else (*a, 1)); s.put(x.inputs[7], b if not isinstance(b, tuple) else (*b, 1)); return x.outputs[2]
    def mul(s, a, b):
        x = s.n('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); x.inputs[0].default_value = 1; s.put(x.inputs[6], a if not isinstance(a, tuple) else (*a, 1)); s.put(x.inputs[7], b if not isinstance(b, tuple) else (*b, 1)); return x.outputs[2]
    def grey(s, v):
        x = s.n('ShaderNodeCombineColor'); [s.put(x.inputs[i], v) for i in range(3)]; return x.outputs[0]
    def ramp(s, v, a, b, x0=0., x1=1.):
        x = s.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); s.put(x.inputs[0], v); x.inputs[1].default_value = a; x.inputs[2].default_value = b; x.inputs[3].default_value = x0; x.inputs[4].default_value = x1; return x.outputs[0]
    def vec(s, sc, rot=(0, 0, 0)):
        x = s.n('ShaderNodeMapping'); s.l(s.co, x.inputs[0]); x.inputs['Scale'].default_value = (sc, sc, sc) if np.isscalar(sc) else sc; x.inputs['Rotation'].default_value = rot; return x.outputs[0]
    def noise(s, sc, d=4, r=.55, vec=None):
        x = s.n('ShaderNodeTexNoise'); s.l(vec or s.co, x.inputs['Vector']); x.inputs['Scale'].default_value = sc; x.inputs['Detail'].default_value = d; x.inputs['Roughness'].default_value = r; return x.outputs[0]
    def tex(s, name, kind, size, nc=True):
        x = s.n('ShaderNodeTexImage', projection='BOX', projection_blend=.25); x.image = img(name, kind, nc); s.l(s.vec(1 / size), x.inputs[0]); return x.outputs[0]
    def attr(s, n): return s.n('ShaderNodeAttribute', attribute_name=n).outputs['Fac']
    def sep(s): x = s.n('ShaderNodeSeparateXYZ'); s.l(s.co, x.inputs[0]); return x.outputs
    def done(s, col, rough, mask, height, dist=.001):
        o = s.n('ShaderNodeOutputMaterial', name='OUT'); b = s.n('ShaderNodeBsdfPrincipled', name='BSDF'); bp = s.n('ShaderNodeBump'); s.put(bp.inputs['Height'], height); bp.inputs['Distance'].default_value = dist; bp.inputs['Strength'].default_value = 1
        c = s.grey(col) if not isinstance(col, tuple) and col.type == 'VALUE' else col; s.put(b.inputs['Base Color'], c if not isinstance(c, tuple) else (*c, 1)); s.put(b.inputs['Roughness'], rough); s.l(bp.outputs[0], b.inputs['Normal']); s.l(b.outputs[0], o.inputs[0])
        ec = s.n('ShaderNodeEmission', name='EC'); s.put(ec.inputs[0], c if not isinstance(c, tuple) else (*c, 1)); er = s.n('ShaderNodeEmission', name='ER'); cc = s.n('ShaderNodeCombineColor'); s.put(cc.inputs[0], 0.); s.put(cc.inputs[1], rough); s.put(cc.inputs[2], mask); s.l(cc.outputs[0], er.inputs[0]); return s.m
def setpass(p):
    for m in bpy.data.materials:
        if m.use_nodes and 'OUT' in m.node_tree.nodes: n = m.node_tree.nodes; m.node_tree.links.new(n[{'N': 'BSDF', 'C': 'EC', 'R': 'ER'}[p]].outputs[0], n['OUT'].inputs[0])
C = {}; PV = None  # 미리 보기 색 [천, 장구류]
def lin(h): a = np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255; return tuple(float(x) for x in np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4))
def fabric(key, tex, size, tint=True, col='#808080', rough=.86, bump=.0006, dirt=1., seam=False, fade=.16, mask=1.):
    """물들일 천은 평균 밝기 .5(선형)로, 아니면 정해진 색"""
    g = G(key); L = g.tex(tex, 'Color', size, False); v = g.math('DIVIDE', L, mean(tex)); v = g.math('ADD', g.math('MULTIPLY', v, .65), .35)
    big = g.noise(5, 5); v = g.math('MULTIPLY', v, g.ramp(big, .3, .7, 1 - fade, 1 + fade * .6)); pt = g.n('ShaderNodeNewGeometry').outputs['Pointiness']
    v = g.math('MULTIPLY', v, g.ramp(pt, .44, .56, .80, 1.17)); h = g.tex(tex, 'Displacement', size)
    if seam:
        d = g.attr('seam'); st = g.attr('along'); groove = g.ramp(d, .0, .0028, 1, 0); v = g.math('MULTIPLY', v, g.math('SUBTRACT', 1, g.math('MULTIPLY', groove, .38)))
        line = g.math('MULTIPLY', g.ramp(g.math('ABSOLUTE', g.math('SUBTRACT', d, .0075)), .0004, .0012, 1, 0), g.ramp(g.math('PINGPONG', g.math('MULTIPLY', st, 250), 1), .3, .45, 0, 1)); v = g.math('ADD', v, g.math('MULTIPLY', line, .16))
        h = g.math('ADD', h, g.math('ADD', g.math('MULTIPLY', groove, -2.2), g.math('ADD', g.math('MULTIPLY', line, .8), g.ramp(d, .006, .010, .9, 0))))
    base = lin(col) if not tint else (lin(PV[mask < 1]) if PV else (.5, .5, .5)); c = g.mul(base, g.grey(v))
    y = g.sep()[1]; dn = g.noise(22, 6, .65); dust = g.math('MULTIPLY', g.ramp(dn, .42, .68), g.math('MULTIPLY', g.ramp(y, .70, .08, .07, .50), dirt)); c = g.mix(dust, c, g.mul((.62, .55, .45) if tint else (.20, .165, .125), g.grey(v)))
    stain = g.math('MULTIPLY', g.ramp(g.noise(9, 5, .7, g.vec(1, (1, 2, 3))), .58, .70), .30 * dirt); c = g.mix(stain, c, g.mul(c, (.45, .42, .38)))
    r = g.math('ADD', rough, g.math('MULTIPLY', g.math('SUBTRACT', dn, .5), .12)); return g.done(c, r, mask if tint else 0., h, bump)
def hard(key, col, rough=.5, size=.35, scr=.5, tex='Plastic012B', bump=.0003, tint=False, metal=False, edge=(.30, .30, .30)):
    g = G(key); h = g.tex(tex, 'Displacement', size); rr = g.tex(tex, 'Roughness', size); big = g.noise(7, 5); pt = g.n('ShaderNodeNewGeometry').outputs['Pointiness']
    base = lin(col) if not tint else (lin(PV[1]) if PV else (.5, .5, .5)); c = g.mul(base, g.grey(g.ramp(big, .25, .75, .80, 1.15)))
    fine = g.noise(70, 4, .7); wear = g.math('MULTIPLY', g.ramp(pt, .535, .60), g.ramp(fine, .42, .58)); sc = g.noise(1, 3, .6, g.vec((260, 18, 90), (.5, .4, .9))); scm = g.math('MULTIPLY', g.ramp(sc, .70, .74), g.ramp(big, .45, .6)); w = g.math('MULTIPLY', g.math('MAXIMUM', wear, g.math('MULTIPLY', scm, .6)), scr); c = g.mix(w, c, edge)
    c = g.mul(c, g.grey(g.ramp(pt, .40, .5, .55, 1.)))
    dust = g.math('MULTIPLY', g.ramp(g.noise(15, 6, .7), .5, .75), .28); c = g.mix(dust, c, (.20, .17, .135) if not tint else (.50, .45, .38))
    r = g.math('ADD', g.math('MULTIPLY', rr, .25), g.math('ADD', rough - .12, g.math('MULTIPLY', dust, .6))); return g.done(c, g.math('MINIMUM', r, .98), .5 if tint else 0., h, bump)
def skin(key, tone='#b98a6c', age=0., brow='#1a1512'):
    """살갗: 얼룩, 모공, 붉은 기, 그늘(shade), 먼지·땀자국(dust), 눈썹과 이마 잔털(brow·hairl)"""
    g = G(key); n = g.noise(38, 5, .6); n2 = g.noise(260, 3, .6); n3 = g.noise(9, 4); c = g.mul(lin(tone), g.grey(g.ramp(n, .25, .75, .76, 1.10))); red = g.attr('red'); c = g.mix(g.math('MULTIPLY', red, .55), c, g.mul(lin(tone), (1.02, .55, .48))); c = g.mix(g.math('MULTIPLY', g.ramp(n3, .5, .7), .18), c, g.mul(lin(tone), (.85, .62, .5)))
    po = g.ramp(g.noise(1100, 2, .5), .26, .46); c = g.mul(c, g.grey(g.ramp(n2, .2, .8, .80, 1.10))); c = g.mix(g.math('MULTIPLY', g.math('SUBTRACT', 1., po), .13), c, g.mul(lin(tone), (.50, .36, .30)))
    c = g.mix(g.math('MULTIPLY', g.attr('shade'), .80), c, g.mul(lin(tone), (.42, .30, .27))); du = g.math('MULTIPLY', g.ramp(g.noise(24, 6, .7), .46, .68), g.attr('dust')); c = g.mix(g.math('MULTIPLY', du, .72), c, lin('#4b4033'))
    hl = g.ramp(g.math('ADD', g.attr('hairl'), g.math('MULTIPLY', g.math('SUBTRACT', g.noise(1, 3, .6, g.vec((900, 60, 700))), .5), .8)), .30, .85); c = g.mix(hl, c, lin(brow))
    br = g.attr('brow'); hair = g.ramp(g.noise(1, 2, .5, g.vec((700, 160, 300))), .35, .6); c = g.mix(g.math('MULTIPLY', br, g.math('ADD', .35, g.math('MULTIPLY', hair, .6))), c, lin(brow))
    h = g.math('ADD', g.math('ADD', g.math('MULTIPLY', n2, 1.), g.math('MULTIPLY', n, 1.2)), g.math('MULTIPLY', po, .22)); return g.done(c, g.math('ADD', .46, g.math('MULTIPLY', n, .12)), 0., h, .0005 + age * .0006)
def hair(key, col='#15120f'):
    g = G(key); n = g.noise(1, 3, .6, g.vec((520, 40, 90), (.25, 0, 0))); return g.done(g.mul(lin(col), g.grey(g.ramp(n, .25, .75, .35, 1.7))), .55, 0., n, .002)
def lens(key, col='#0c0f10', rough=.06):
    g = G(key); n = g.noise(30, 5, .7); c = g.mix(g.ramp(n, .55, .8, 0, .05), lin(col), (.3, .27, .22)); return g.done(c, g.ramp(n, .4, .8, rough, rough + .14), 0., n, .00002)
def label(key, png, size):  # uv 그림
    g = G(key); x = g.n('ShaderNodeTexImage'); x.image = bpy.data.images.load(png, check_existing=True); x.extension = 'CLIP'; g.l(g.n('ShaderNodeTexCoord').outputs['UV'], x.inputs[0]); h = g.noise(900, 2); return g.done(g.mul(x.outputs[0], g.grey(g.ramp(g.noise(40, 4), .3, .7, .8, 1.05))), .85, 0., g.math('ADD', h, g.math('MULTIPLY', x.outputs[0], 1.5)), .0005)
DEF = {
    'twill': lambda k: fabric(k, 'Fabric030', .22, seam=True), 'rip': lambda k: fabric(k, 'Fabric066', .16, seam=True), 'twillp': lambda k: fabric(k, 'Fabric030', .22),
    'rubt': lambda k: fabric(k, 'Rubber004', .5, seam=True, rough=.56, fade=.22, bump=.0003),
    'knitk': lambda k: fabric(k, 'Fabric066', .22, False, '#1c1d1f', .92), 'knitg': lambda k: fabric(k, 'Fabric066', .22, False, '#34362d', .92), 'knitb': lambda k: fabric(k, 'Fabric066', .22, False, '#4f4434', .92), 'shem': lambda k: fabric(k, 'Fabric066', .25, False, '#57503f', .93, bump=.001),
    'cord': lambda k: fabric(k, 'Fabric063', .30, mask=.5, rough=.82, bump=.0007, dirt=.8), 'web': lambda k: fabric(k, 'Fabric063', .18, mask=.5, rough=.74, bump=.0010, dirt=.6, fade=.22), 'thread': lambda k: fabric(k, 'Fabric066', .1, rough=.7, bump=.0002),
    'cordk': lambda k: fabric(k, 'Fabric063', .30, False, '#1b1c1e', .82, bump=.0007, dirt=.6), 'webk': lambda k: fabric(k, 'Fabric063', .18, False, '#212225', .72, bump=.0010, dirt=.6), 'velcro': lambda k: fabric(k, 'Fabric066', .05, False, '#26272a', .97, bump=.0012, dirt=.4),
    'boot': lambda k: hard(k, '#211d19', .62, .25, .5, 'Leather026', .0007, edge=(.16, .12, .09)), 'bootb': lambda k: hard(k, '#4d3d2a', .70, .25, .5, 'Leather022', .0007, edge=(.24, .18, .12)), 'sole': lambda k: hard(k, '#161616', .85, .2, .3, 'Rubber004', edge=(.13, .12, .11)), 'glove': lambda k: fabric(k, 'Fabric066', .2, False, '#26272a', .85, dirt=.5), 'gloveb': lambda k: fabric(k, 'Fabric066', .2, False, '#55493a', .85, dirt=.5), 'gleat': lambda k: hard(k, '#1d1c1c', .62, .18, .4, 'Leather026', .0006, edge=(.12, .11, .10)), 'gleatb': lambda k: hard(k, '#38291c', .62, .18, .4, 'Leather022', .0006, edge=(.2, .14, .09)),
    'rubber': lambda k: hard(k, '#1a1b1b', .55, .3, .3, 'Rubber004', edge=(.1, .1, .1)), 'plast': lambda k: hard(k, '#202224', .5), 'plasto': lambda k: hard(k, '#4a4c3c', .55), 'filt': lambda k: hard(k, '#4c4e49', .6, edge=(.4, .4, .38)), 'paint': lambda k: hard(k, '#808080', .62, .25, .7, tint=True, edge=(.20, .20, .20), bump=.0005), 'metal': lambda k: hard(k, '#3a3b3c', .38, .3, .8, 'Plastic006', edge=(.42, .41, .40)), 'brass': lambda k: hard(k, '#6b5330', .4, .3, .5, 'Plastic006'),
    'lens': lens, 'lensa': lambda k: lens(k, '#1f1408'), 'lensg': lambda k: lens(k, '#0b1a14', .1), 'red': lambda k: hard(k, '#7a2018', .5), 'white': lambda k: hard(k, '#a9aaa4', .5), 'yel': lambda k: hard(k, '#a58a2c', .55), 'vial': lambda k: hard(k, '#5c7a48', .18, scr=.1), 'vialb': lambda k: hard(k, '#3f6b78', .18, scr=.1),
}
def get(k):
    if k not in C: C[k] = DEF[k](k)
    return C[k]
def reset(): C.clear()
