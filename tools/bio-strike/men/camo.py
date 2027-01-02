# 위장 무늬 6장 (모두 직접 만든 무늬). 512px = 0.8m, 이어 붙음
import numpy as np, os
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, zoom
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../games/bio-strike/men/'); n = 1024
h = lambda s: np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
def nz(seed, sx, sy=None, oct=3, p=.5):
    r = np.random.default_rng(seed); a = np.zeros((n, n)); k = 1
    for o in range(oct): w = gf(r.normal(size=(n, n)), (( sy or sx) / 2 ** o, sx / 2 ** o), mode='wrap'); a += w / w.std() * k; k *= p
    return a / a.std()
def layer(img, m, c, soft=.6): m = gf(m.astype(float), soft, mode='wrap')[..., None]; return img * (1 - m) + h(c) * m
def block(a, s): b = a.reshape(n // s, s, n // s, s).mean((1, 3)); return np.kron(b, np.ones((s, s)))
def rot(a, k=1):  # 기울기(이어짐 유지)
    return np.stack([np.roll(a[y], y * k) for y in range(n)])
T = {}
g = np.ones((n, n, 3)) * h('#6b6e6e'); g = layer(g, nz(1, 46, 20) > .35, '#525556', 1); g = layer(g, nz(2, 40, 15) > .9, '#818382', 1); g = layer(g, nz(3, 26, 9) > 1.25, '#35383a', 1); g = layer(g, nz(4, 9, 5) > 2.0, '#8b8e8c'); T['grey'] = g
g = np.ones((n, n, 3)) * h('#616749'); s = 16
g = layer(g, block(nz(11, 34, 26, 4, .7), s) > .25, '#4a5138', .1); g = layer(g, block(nz(12, 26, 20, 4, .8), s) > .85, '#7c7a58', .1); g = layer(g, block(nz(13, 22, 17, 4, .8), s) > 1.05, '#40372a', .1); g = layer(g, block(nz(14, 12, 9, 3, .9), 8) > 1.75, '#22241d', .1); T['digi'] = g
g = np.ones((n, n, 3)) * h('#2e3034'); g = layer(g, nz(21, 50, 22) > .4, '#25272a', 1); g = layer(g, nz(22, 34, 12) > 1.1, '#3b3e42', 1); g = layer(g, nz(23, 18, 7) > 1.6, '#1a1b1e', 1); T['night'] = g
g = np.ones((n, n, 3)) * h('#8d7d60'); g = layer(g, rot(nz(31, 55, 10)) > .5, '#766648', 1); g = layer(g, rot(nz(32, 48, 9)) > 1.1, '#a3947a', 1); g = layer(g, rot(nz(33, 40, 7)) > 1.45, '#57482f', 1); T['khaki'] = g
g = np.ones((n, n, 3)) * h('#665943'); g = layer(g, nz(41, 30, 30, 4, .7) > .4, '#51472f', 1); g = layer(g, nz(42, 24, 24, 4, .7) > .95, '#725639', 1); g = layer(g, nz(43, 20, 20, 4, .8) > 1.2, '#4b5136', 1); g = layer(g, nz(44, 12, 12, 3, .8) > 1.75, '#2b261d'); T['autumn'] = g
g = np.ones((n, n, 3)) * h('#6c6748'); g = layer(g, nz(51, 90, 90) > .6, '#67624a', 30); T['hazmat'] = g
DIM = {'grey': .80, 'khaki': .84, 'digi': .94, 'hazmat': .92}   # 햇빛에서 하얗게 뜨지 않게
for k, v in T.items():
    a = np.clip(v * DIM.get(k, 1) * (1 + nz(99, 1.1, 1.1, 1)[..., None] * .015), 0, 1); Image.fromarray((a * 255).astype(np.uint8)).resize((512, 512), Image.LANCZOS).save(D + f'camo_{k}.webp', quality=80, method=6); m = np.where(a < .04045, a / 12.92, ((a + .055) / 1.055) ** 2.4).mean((0, 1)); print(k, [round(float(x), 4) for x in m], os.path.getsize(D + f'camo_{k}.webp') // 1024, 'KB')
W = Image.new('RGB', (1536, 1024)); [W.paste(Image.open(D + f'camo_{k}.webp'), (i % 3 * 512, i // 3 * 512)) for i, k in enumerate(T)]; W.save('C:/Unreal/StrikeBake/out/men/camo.png')
