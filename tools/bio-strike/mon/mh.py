"""MakeHuman(CC0) 기본 인체 읽기: 모핑, 관절 위치, 내 뼈대용 가중치. 좌표는 m, +Y 위, 앞 +Z"""
import json, os, numpy as np
ROOT = os.environ.get('SB_ROOT', 'C:/Unreal/StrikeBake')
MH = ROOT + '/dl/mh/makehuman/data/'; OUT = ROOT + '/out/mon/'
SIDE = ('L', 'R')
MAP = {'hip': 'root pelvis.L pelvis.R spine05', 'sp1': 'spine04 spine03', 'sp2': 'spine02 spine01 breast.L breast.R', 'neck': 'neck01 neck02 neck03', 'jaw': 'jaw special04 oris01 oris02 oris06.L oris06.R oris07.L oris07.R'}
PAR = {'hip': None, 'sp1': 'hip', 'sp2': 'sp1', 'neck': 'sp2', 'head': 'neck', 'jaw': 'head'}
HEAD = {'hip': 'root', 'sp1': 'spine04', 'sp2': 'spine02', 'neck': 'neck01', 'head': 'head', 'jaw': 'jaw'}
for s in SIDE:
    f = lambda t: ' '.join(x + '.' + s for x in t.split())
    MAP['cl' + s] = f('clavicle shoulder01'); MAP['ua' + s] = f('upperarm01 upperarm02'); MAP['fa' + s] = f('lowerarm01 lowerarm02')
    MAP['ha' + s] = f('wrist metacarpal1 metacarpal2 metacarpal3 metacarpal4'); MAP['fi' + s] = f('finger2-1 finger3-1 finger4-1 finger5-1')
    MAP['fj' + s] = f('finger2-2 finger3-2 finger4-2 finger5-2 finger2-3 finger3-3 finger4-3 finger5-3'); MAP['th' + s] = f('finger1-1 finger1-2 finger1-3')
    MAP['ul' + s] = f('upperleg01 upperleg02'); MAP['ll' + s] = f('lowerleg01 lowerleg02'); MAP['ft' + s] = f('foot')
    MAP['to' + s] = f(' '.join(f'toe{i}-{j}' for i in range(1, 6) for j in (1, 2, 3) if not (i == 1 and j == 3)))
    PAR.update({'cl' + s: 'sp2', 'ua' + s: 'cl' + s, 'fa' + s: 'ua' + s, 'ha' + s: 'fa' + s, 'fi' + s: 'ha' + s, 'fj' + s: 'fi' + s, 'th' + s: 'ha' + s, 'ul' + s: 'hip', 'll' + s: 'ul' + s, 'ft' + s: 'll' + s, 'to' + s: 'ft' + s})
    HEAD.update({'cl' + s: 'clavicle.' + s, 'ua' + s: 'upperarm01.' + s, 'fa' + s: 'lowerarm01.' + s, 'ha' + s: 'wrist.' + s, 'fi' + s: 'finger3-1.' + s, 'fj' + s: 'finger3-2.' + s, 'th' + s: 'finger1-1.' + s, 'ul' + s: 'upperleg01.' + s, 'll' + s: 'lowerleg01.' + s, 'ft' + s: 'foot.' + s, 'to' + s: 'toe3-1.' + s})
BONES = list(PAR)


def _raw():
    p = OUT + 'base.npz'
    if os.path.exists(p):
        d = np.load(p, allow_pickle=True); return d['v'], d['f'], d['g'], list(d['names']), d['w'], d['uv']
    v, f, g, names, cur, vt, ft = [], [], [], [], -1, [], []
    for l in open(MH + '3dobjs/base.obj', encoding='utf8'):
        t = l.split()
        if not t: continue
        if t[0] == 'v': v.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt': vt.append([float(t[1]), float(t[2])])
        elif t[0] == 'g':
            n = t[1] if len(t) > 1 else '-'
            if n not in names: names.append(n)
            cur = names.index(n)
        elif t[0] == 'f':
            q = [int(x.split('/')[0]) - 1 for x in t[1:]]; f.append(q if len(q) == 4 else q + [q[0]] if len(q) == 3 else q[:4]); g.append(cur); u = [int(x.split('/')[1]) - 1 if '/' in x and x.split('/')[1] else 0 for x in t[1:]]; ft.append(u if len(u) == 4 else u + [u[0]])
    v = np.array(v, float); W = np.zeros((len(v), len(BONES)))
    ws = json.load(open(MH + 'rigs/default_weights.mhw', encoding='utf8'))['weights']; own = {b: k for k, s in MAP.items() for b in s.split()}
    for b, l in ws.items():
        j = BONES.index(own.get(b, 'head')); a = np.array(l)
        if len(a): np.add.at(W[:, j], a[:, 0].astype(int), a[:, 1])
    os.makedirs(OUT, exist_ok=True); np.savez(p, v=v, f=np.array(f), g=np.array(g), names=np.array(names), w=W, uv=np.array(vt)[np.array(ft)]); return v, np.array(f), np.array(g), names, W, np.array(vt)[np.array(ft)]


def target(v, path, k):
    if abs(k) < 1e-4: return
    a = np.array([[float(x) for x in l.split()] for l in open(MH + 'targets/' + path + '.target', encoding='utf8') if l.strip() and l[0] != '#' and len(l.split()) == 4])
    if not len(a): return
    v[a[:, 0].astype(int)] += a[:, 1:] * k


def human(sex='male', age='young', race='asian', muscle=0., weight=0., tall=0., ideal=0., extra=None):
    """muscle·weight·tall: -1~1. 돌려줌: dict(v, W, joints, faces(group))"""
    v, F, G, names, W, UV = _raw(); v = v.copy(); target(v, f'macrodetails/{race}-{sex}-{age}', 1)
    def lv(x, a='min', b='average', c='max'): return [(b, 1 - abs(x)), (c if x > 0 else a, abs(x))]
    for m, p in lv(muscle):
        for w, q in lv(weight):
            if p * q < 1e-3: continue
            n = f'{m}muscle-{w}weight'; target(v, f'macrodetails/universal-{sex}-{age}-{n}', p * q)
            if tall: target(v, f'macrodetails/height/{sex}-{age}-{n}-{"max" if tall > 0 else "min"}height', p * q * abs(tall))
            if ideal: target(v, f'macrodetails/proportions/{sex}-{age}-{n}-{"ideal" if ideal > 0 else "uncommon"}proportions', p * q * abs(ideal))
    for k, a in (extra or {}).items():
        if k.startswith('*'): target(v, k[1:].replace('#', 'l'), a); target(v, k[1:].replace('#', 'r'), a)
        else: target(v, k, a)
    v *= .1; rig = json.load(open(MH + 'rigs/default.mhskel', encoding='utf8')); J = rig['joints']; bd = rig['bones']
    grp = {n: F[G == i] for i, n in enumerate(names)}; body = np.unique(grp['body']); y0 = v[body, 1].min(); v[:, 1] -= y0
    jt = {b: v[J[bd[HEAD[b]]['head']]].mean(0) for b in BONES}; end = {b: v[J[bd[HEAD[b]]['tail']]].mean(0) for b in BONES}
    return dict(v=v, W=W / np.maximum(W.sum(1, keepdims=True), 1e-9), J=jt, E=end, F=grp, UV={n: UV[G == i] for i, n in enumerate(names)}, body=body)
