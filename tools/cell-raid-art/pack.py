# 프레임 → 묶음 그림: common(캐릭터·문·물건·동료) · z1~z6(그 구역 병원균·보스·물건) · room{z}_{v}
import json, os, sys, subprocess
from multiprocessing import Pool
import numpy as np
import pix
DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../games/cell-raid/art')
D = json.loads(subprocess.check_output(['node', '-e', "console.log(JSON.stringify(require('./defs.js').map(d=>({id:d.id,cy:d.cy,px:d.px}))))"], cwd=os.path.dirname(os.path.abspath(__file__))))
stage = json.loads(sys.argv[1])          # {id: 구역}
def job(d):
    m, f = pix.frames(d['id']); r = []
    for im in f:
        b = im.getchannel('A').getbbox() or (0, 0, 1, 1); r.append((im.crop(b), b[0], b[1]))
    return d, m, r
def rjob(a):
    im = pix.room(*a); im.quantize(64, dither=0).save(f'{DST}/room{a[0]}_{a[1]}.webp', lossless=True, quality=100, method=6) if 0 else im.save(f'{DST}/room{a[0]}_{a[1]}.webp', lossless=True, quality=90, method=5)
def group(id):
    if id in stage: return 'z%d' % stage[id]
    if id[:4] in ('rock',) or id[:3] in ('blk', 'spk', 'pud', 'ped'): return 'z' + id[-1]
    if id.startswith('d_z'): return id[2:4]
    return 'common'
if __name__ == '__main__':
    os.makedirs(DST, exist_ok=True); from PIL import Image
    with Pool(4) as p:
        R = p.map(job, D, 1); p.map(rjob, [(z, v) for z in range(1, 7) for v in range(3)], 1)
    G = {}; 
    for d, m, r in R: G.setdefault(group(d['id']), []).append((d, m, r))
    out = {}
    for g, L in G.items():
        it = [(k, i, fr) for k, (d, m, r) in enumerate(L) for i, fr in enumerate(r)]; it.sort(key=lambda t: (-t[2][0].height, t[0], t[1]))
        W = 2048; x = y = h = 0; pos = {}
        for k, i, (im, ox, oy) in it:
            if x + im.width > W: x = 0; y += h + 1; h = 0
            pos[k, i] = (x, y); h = max(h, im.height); x += im.width + 1
        S = Image.new('RGBA', (W, y + h)); T = {}
        for k, (d, m, r) in enumerate(L):
            F = []
            for i, (im, ox, oy) in enumerate(r): S.paste(im, pos[k, i]); F += [*pos[k, i], im.width, im.height, ox, oy]
            T[d['id']] = {'w': m['w'], 'h': m['h'], 'b': round((d.get('cy', .62)) * d['px'], 1), 'f': F}
        S.save(f'{DST}/{g}.webp', lossless=True, quality=90, method=5, exact=False); out[g] = T; print(g, S.size, os.path.getsize(f'{DST}/{g}.webp') // 1024, 'KB')
    open(f'{DST}/atlas.js', 'w').write('// 자동 생성(tools/cell-raid-art/pack.py): 도트 묶음 좌표 [x,y,너비,높이,왼쪽,위] × 프레임\nwindow.CR_ATLAS=' + json.dumps(out, separators=(',', ':')) + ';\n')
