# 렌더링한 프레임 → 도트: 축소, 선명하게, 캐릭터별 제한 팔레트, 짙은 외곽선
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.cluster.vq import kmeans2
OUT = os.environ.get('OUT', '/tmp/cr-art')
W3 = np.array([1, 1.7, 1.7])
def lab(c):
    l = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92)
    m = np.cbrt(np.maximum(l @ np.array([[.4122, .2119, .0883], [.5363, .6807, .2817], [.0514, .1074, .63]]), 0))
    return m @ np.array([[.2105, 1.978, .0259], [.7936, -2.4286, .7828], [-.0041, .4506, -.8087]])
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 - .47
def palette(rgb, K, seed=5):
    """색 목록 → (팔레트 중심, 팔레트 색)"""
    L = lab(rgb) * W3; rng = np.random.default_rng(3)
    if len(L) > 26000: i = rng.choice(len(L), 26000, False); L = L[i]; rgb = rgb[i]
    K = min(K, len(np.unique((rgb * 255).astype(int), axis=0)))
    C, lb = kmeans2(L, K, iter=30, minit='++', seed=seed)
    ok = np.array([(lb == k).any() for k in range(K)])
    return C[ok], np.array([rgb[lb == k].mean(0) for k in range(K) if (lb == k).any()])
def snap(rgb, C, pal, bias=0):
    F = lab(rgb) * W3; F[:, 0] += bias; out = np.empty(len(F), int)
    for i in range(0, len(F), 20000): out[i:i + 20000] = ((F[i:i + 20000, None] - C[None]) ** 2).sum(-1).argmin(1)
    return pal[out]
def frames(id):
    m = json.load(open(f'{OUT}/{id}.json')); a = np.asarray(Image.open(f'{OUT}/{id}.png').convert('RGBA')).astype(float) / 255
    s, W, H, n = m['SS'], m['w'] * m['K'], m['h'] * m['K'], m['n']; pc = max(1, 8000 // (H * s)); fr = []
    for i in range(n):
        x, y = i // pc * W * s, i % pc * H * s; q = a[y:y + H * s, x:x + W * s].reshape(H, s, W, s, 4)
        al = q[..., 3].mean((1, 3)); rgb = (q[..., :3] * q[..., 3:]).sum((1, 3)) / np.maximum(q[..., 3].sum((1, 3)), 1)[..., None]
        k = al >= .5
        wt = nd.gaussian_filter(k.astype(float), .9); bl = nd.gaussian_filter(rgb * k[..., None], (.9, .9, 0)) / np.maximum(wt, .02)[..., None]
        rgb = np.clip(rgb + (rgb - bl) * .75, 0, 1); fr.append((rgb, k))
    allc = np.concatenate([r[k] for r, k in fr]); C, pal = palette(allc, m['colors'])
    out = []
    for rgb, k in fr:
        o = np.zeros((H, W, 4)); bias = (np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W] * .016)[k]
        o[k, :3] = snap(rgb[k], C, pal, bias); o[k, 3] = 1
        if not m.get('line') == 0:   # 외곽선: 바로 옆 색을 아주 어둡게
            for d in ((1, 0), (0, 1), (-1, 0), (0, -1)):
                e = np.roll(k, d, (0, 1)) & ~k & (o[..., 3] == 0); src = np.roll(o, d, (0, 1)); o[e, :3] = src[e, :3] * .16 + np.array([.045, .015, .05]); o[e, 3] = .999
        out.append(Image.fromarray((o * 255).round().astype('uint8'), 'RGBA').copy())
    for im in out:
        p = np.asarray(im).copy(); p[..., 3] = np.where(p[..., 3] > 0, 255, 0); im.paste(Image.fromarray(p, 'RGBA'))
    return m, out
def sheet(ids, name, z=2, pick=(0, 6, 12, 14, 17), cols=8, bg=(150, 105, 84)):
    cells = []
    for id in ids:
        m, f = frames(id)
        for i in pick:
            if i < len(f): cells.append(f[i])
    w = max(c.width for c in cells) * z; h = max(c.height for c in cells) * z; S = Image.new('RGB', (w * cols, h * ((len(cells) + cols - 1) // cols)), bg)
    for i, c in enumerate(cells): c = c.resize((c.width * z, c.height * z), Image.NEAREST); S.paste(c, (i % cols * w + (w - c.width) // 2, i // cols * h + (h - c.height) // 2), c)
    S.save(name)
if __name__ == '__main__': sheet(sys.argv[2].split(','), sys.argv[1], int(sys.argv[3]), tuple(map(int, sys.argv[4].split(','))), int(sys.argv[5]))
def room(z, v, K=44):
    a = np.asarray(Image.open(f'{OUT}/room{z}_{v}.png').convert('RGB')).astype(float) / 255; H, W = a.shape[0] // 2, a.shape[1] // 2
    r = a.reshape(H, 2, W, 2, 3).mean((1, 3)); bl = nd.gaussian_filter(r, (1, 1, 0)); r = np.clip(r + (r - bl) * .6, 0, 1); f = r.reshape(-1, 3)
    C, pal = palette(f, K); d = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W].ravel() * .02
    return Image.fromarray((snap(f, C, pal, d).reshape(H, W, 3) * 255).round().astype('uint8'))
