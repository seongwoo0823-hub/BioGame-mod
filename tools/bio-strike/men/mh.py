# MakeHuman(CC0) 몸 읽기: 기본 모형 + 타깃 + 가중치 → 미터, +Y 위, +Z 앞 (MakeHuman 그대로)
import json, os, numpy as np
R = os.environ.get('MH', 'C:/Unreal/StrikeBake/dl/mh/makehuman/data')
def obj():
    V, T, F, FT, G, g = [], [], [], [], {}, None
    for l in open(R + '/3dobjs/base.obj', encoding='utf8'):
        s = l.split()
        if not s: continue
        if s[0] == 'v': V.append([float(x) for x in s[1:4]])
        elif s[0] == 'vt': T.append([float(x) for x in s[1:3]])
        elif s[0] == 'g': g = s[1]; G.setdefault(g, [])
        elif s[0] == 'f':
            a = [p.split('/') for p in s[1:]]; G[g].append(len(F)); F.append([int(p[0]) - 1 for p in a]); FT.append([int(p[1]) - 1 if len(p) > 1 and p[1] else 0 for p in a])
    return np.array(V), np.array(T), F, FT, G
V0, VT, F, FT, G = obj()
def target(name):
    i, d = [], []
    for l in open(f'{R}/targets/{name}.target', encoding='utf8'):
        if l[0] == '#' or not l.strip(): continue
        s = l.split(); i.append(int(s[0])); d.append([float(x) for x in s[1:4]])
    return np.array(i, int), np.array(d)
def shape(mods):
    v = V0.copy()
    for n, w in mods:
        if w:
            i, d = target(n)
            if len(i): v[i] += d * w
    return v * .1
SK = json.load(open(R + '/rigs/default.mhskel', encoding='utf8'))
WT = json.load(open(R + '/rigs/default_weights.mhw', encoding='utf8'))['weights']
def joints(v):
    return {b: (v[SK['joints'][d['head']]].mean(0), v[SK['joints'][d['tail']]].mean(0)) for b, d in SK['bones'].items()}
# 우리 뼈 이름 ← MakeHuman 뼈 이름
def remap(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''; n = b[:-2] if s else b
    if n in ('root', 'pelvis', 'spine05'): return 'hip'
    if n in ('spine04',): return 'spine'
    if n in ('spine03', 'spine02'): return 'mid'
    if n in ('spine01', 'breast'): return 'chest'
    if n in ('neck01', 'neck02'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'cl' + s
    if n == 'upperarm01': return 'ua' + s
    if n == 'upperarm02': return 'ut' + s
    if n == 'lowerarm01': return 'la' + s
    if n == 'lowerarm02': return 'lt' + s
    if n.startswith('wrist') or n.startswith('metacarpal'): return 'ha' + s
    if n.startswith('finger'):
        f, k = n[6], n[8]; return {'1': 't', '2': 'i', '3': 'm', '4': 'g', '5': 'g'}[f] + k + s
    if n.startswith('upperleg'): return 'ul' + s
    if n.startswith('lowerleg'): return 'll' + s
    if n.startswith('foot'): return 'ft' + s
    if n.startswith('toe'): return 'to' + s
    return 'head'
