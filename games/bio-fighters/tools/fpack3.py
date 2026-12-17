# 크기 고르게 맞춘 아틀라스 만들기 (머리 크기 기준)
# usage: python3 -I fpack3.py <src_root[,src_root2,...]> <out_dir> [preview.png] [키1,키2,... (일부만 다시 만들고 atlas.json에 합침)]
import sys, os, json
import numpy as np
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
prev = sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else None
CH = {'nk': ('nk_cell', 252), 'cv': ('coronavirus', 274), 'tc': ('cytotoxic_t_cell', 256), 'fl': ('influenza', 240), 'ne': ('neutrophil', 262), 'hv': ('hiv', 250),
      'mp': ('macrophage', 250), 'ms': ('staphylococcus_mrsa', 262), 'bc': ('b_cell', 254), 'eb': ('ebola', 260), 'dc': ('dendritic_cell', 246),
      'ec': ('ecoli_o157', 252), 'eo': ('eosinophil', 254), 'sa': ('salmonella', 252), 'mc': ('mast_cell', 264), 'pl': ('plasmodium', 244)}
ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None
if ONLY: CH = {k: v for k, v in CH.items() if k in ONLY}
ROOTS = src.split(',')
def find(folder):
    for r in ROOTS:
        if os.path.isdir(f'{r}/{folder}'): return r
    raise SystemExit('없음: ' + folder)
DISP = 0.86            # 화면 배율(미리 곱해 둠)
AX, AY = 192, 370      # 발바닥 중앙
# 프레임마다 머리 크기(head_scale.json, headscale.py로 측정). 원본은 대부분 같은 크기로 그려져 있고
# 일부 동작만 크게/작게 그려져 있어서, 머리 크기가 같아지도록 그 프레임만 보정한다.
HEADS = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'head_scale.json')))
PAGE = 2048
def top_h(a):
    w = (a > 40).sum(1); rows = np.where(w >= 34)[0]
    return AY - rows[0]
meta = {}; report = {}
if ONLY and os.path.exists(f'{out}/atlas.json'):
    meta = json.load(open(f'{out}/atlas.json'))
    if os.path.exists(f'{out}/scale_report.json'): report = json.load(open(f'{out}/scale_report.json'))
for key, (folder, target) in CH.items():
    root = f'{find(folder)}/{folder}/sprites'; sheets = sorted(os.listdir(root))
    raw = []; n = 0
    for si, d in enumerate(sheets):
        fs = sorted(os.listdir(f'{root}/{d}/frames'))
        for i, f in enumerate(fs):
            im = Image.open(f'{root}/{d}/frames/{f}').convert('RGBA')
            raw.append([im, 1.0 / HEADS[key][n], si, i]); n += 1
    # 대기 자세 머리 꼭대기 높이(중앙값)가 target이 되도록 전체 배율을 정함
    g = target / float(np.median([top_h(np.array(r[0])[:, :, 3]) * r[1] for r in raw[:12]]))
    for r in raw: r[1] *= g
    frames = []; rep = []
    for im, k, si, i in raw:
        s = k * DISP
        W = round(384 * s)
        im2 = im.resize((W, W), Image.LANCZOS)
        a = im2.getchannel('A').point(lambda v: 255 if v > 6 else 0); b = a.getbbox()
        b = (max(0, b[0] - 1), max(0, b[1] - 1), min(W, b[2] + 1), min(W, b[3] + 1))
        frames.append((im2.crop(b), b[0] - AX * s, b[1] - AY * s))
        rep.append(round(k, 3))
    report[key] = rep
    order = sorted(range(len(frames)), key=lambda i: -frames[i][0].height)
    pages = [[]]; place = [None] * len(frames); x = y = sh = 0; pg = 0
    for i in order:
        w, h = frames[i][0].size
        if x + w > PAGE: x = 0; y += sh + 2; sh = 0
        if y + h > PAGE: pg += 1; pages.append([]); x = y = sh = 0
        place[i] = (pg, x, y); pages[pg].append(i); x += w + 2; sh = max(sh, h)
    info = []
    for p, idxs in enumerate(pages):
        H = max(place[i][2] + frames[i][0].height for i in idxs); H = (H + 3) // 4 * 4
        page = Image.new('RGBA', (PAGE, H), (0, 0, 0, 0))
        for i in idxs: page.paste(frames[i][0], place[i][1:])
        fn = f'{key}_{p}.webp'; page.save(f'{out}/{fn}', 'WEBP', quality=90, method=6, alpha_quality=100)
        info.append([fn, PAGE, H]); print(fn, H, os.path.getsize(f'{out}/{fn}') // 1024, 'KB')
    meta[key] = {'pages': info, 'f': [[place[i][0], place[i][1], place[i][2], frames[i][0].width, frames[i][0].height, round(frames[i][1], 1), round(frames[i][2], 1)] for i in range(len(frames))]}
    if prev:
        cv = Image.new('RGBA', (12 * 150, 6 * 250), (50, 50, 60, 255))
        from PIL import ImageDraw; d = ImageDraw.Draw(cv)
        for i, (im, ox, oy) in enumerate(frames):
            cx, cy = (i % 12) * 150 + 75, (i // 12) * 250 + 240
            cv.alpha_composite(im, (int(cx + ox), int(cy + oy)))
            d.line([(i % 12) * 150, cy - target * DISP, (i % 12) * 150 + 150, cy - target * DISP], fill=(255, 220, 0, 160))
            d.line([(i % 12) * 150, cy, (i % 12) * 150 + 150, cy], fill=(255, 120, 160, 200))
        cv.save(prev.replace('.png', f'_{key}.png'))
json.dump(meta, open(f'{out}/atlas.json', 'w'), separators=(',', ':'))
json.dump(report, open(f'{out}/scale_report.json', 'w'))
