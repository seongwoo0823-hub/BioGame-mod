# 머리 템플릿 매칭으로 프레임마다 배율 측정
import sys, os, json
import numpy as np, cv2
from PIL import Image, ImageDraw
# usage: python3 -I headscale.py <src_root> <out.json> <preview.png> <key>
src, outj, prev, only = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4]
HEAD = {'nk': ('nk_cell', (160, 104, 230, 160)), 'cv': ('coronavirus', (184, 108, 266, 166)), 'tc': ('cytotoxic_t_cell', (142, 104, 200, 158)), 'fl': ('influenza', (166, 113, 222, 160)), 'ne': ('neutrophil', (170, 105, 228, 166)), 'hv': ('hiv', (170, 110, 223, 164)), 'mp': ('macrophage', (182, 124, 224, 168)), 'ms': ('staphylococcus_mrsa', (196, 118, 246, 168)), 'bc': ('b_cell', (180, 114, 226, 160)), 'eb': ('ebola', (190, 120, 236, 168)), 'dc': ('dendritic_cell', (176, 124, 220, 166)), 'ec': ('ecoli_o157', (180, 146, 228, 198)), 'eo': ('eosinophil', (156, 144, 204, 194)), 'sa': ('salmonella', (184, 146, 232, 198)), 'mc': ('mast_cell', (180, 144, 232, 196)), 'pl': ('plasmodium', (204, 150, 252, 200))}
HEAD = {only: HEAD[only]}
def load(p):
    im = np.array(Image.open(p).convert('RGBA')).astype(np.float32)
    a = im[:, :, 3:4] / 255.0
    rgb = im[:, :, :3] * a + 128 * (1 - a)
    return rgb.astype(np.uint8), (im[:, :, 3] > 40).astype(np.uint8)
res = {}
for key, (folder, box) in HEAD.items():
    root = f'{src}/{folder}/sprites'; sheets = sorted(os.listdir(root))
    files = [f'{root}/{d}/frames/{f}' for d in sheets for f in sorted(os.listdir(f'{root}/{d}/frames'))]
    rgb0, m0 = load(files[0])
    x0, y0, x1, y1 = box
    T = rgb0[y0:y1, x0:x1]; TM = m0[y0:y1, x0:x1]
    out = []
    grid = Image.new('RGB', (12 * 192, 12 * 192), (40, 40, 50)); dr = ImageDraw.Draw(grid)
    for n, p in enumerate(files):
        rgb, m = load(p)
        best = (-9, 1, 0, 0, 0)
        for ang in (0,):
            for s in np.arange(0.80, 1.26, 0.02):
                w, h = int(round(T.shape[1] * s)), int(round(T.shape[0] * s))
                t = cv2.resize(T, (w, h), interpolation=cv2.INTER_AREA); tm = cv2.resize(TM, (w, h), interpolation=cv2.INTER_NEAREST)
                if ang:
                    c = (w / 2, h / 2); M = cv2.getRotationMatrix2D(c, ang, 1.0)
                    cs, sn = abs(M[0, 0]), abs(M[0, 1]); nw, nh = int(h * sn + w * cs), int(h * cs + w * sn)
                    M[0, 2] += nw / 2 - c[0]; M[1, 2] += nh / 2 - c[1]
                    t = cv2.warpAffine(t, M, (nw, nh), borderValue=(128, 128, 128)); tm = cv2.warpAffine(tm, M, (nw, nh), flags=cv2.INTER_NEAREST)
                r = cv2.matchTemplate(rgb, t, cv2.TM_CCORR_NORMED, mask=np.repeat(tm[:, :, None], 3, 2))
                # 상관값만 쓰면 큰 배율로 쏠리므로 차이 제곱도 함께 봄
                r2 = cv2.matchTemplate(rgb, t, cv2.TM_SQDIFF, mask=np.repeat(tm[:, :, None], 3, 2)) / max(1, tm.sum() * 3)
                sc = r - r2 / 6000.0
                sc[~np.isfinite(sc)] = -9
                _, mv, _, ml = cv2.minMaxLoc(sc)
                if mv > best[0]: best = (mv, s, ml[0], ml[1], ang, t.shape[1], t.shape[0])
        out.append([round(float(best[1]), 3), best[4], round(float(best[0]), 3)])
        im = Image.open(p).convert('RGBA').resize((192, 192)); cx, cy = (n % 12) * 192, (n // 12) * 192
        grid.paste(im, (cx, cy), im)
        _, s, x, y, ang, w, h = best
        dr.rectangle([cx + x / 2, cy + y / 2, cx + (x + w) / 2, cy + (y + h) / 2], outline=(0, 255, 0))
        dr.text((cx + 4, cy + 4), f'{s:.2f} {ang}', fill=(255, 255, 0))
        print(key, n, out[-1], flush=True)
    grid.save(prev.replace('.png', f'_{key}.png'))
    res[key] = out
json.dump(res, open(outj, 'w'))
