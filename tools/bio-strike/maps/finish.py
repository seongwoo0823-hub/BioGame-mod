"""언리얼이 내보낸 GLB(<id>_lm_*.glb) → maps/<id>_lm.webp(+_s), <id>_probe.bin, <id>_sky.webp.   python finish.py <id>
   python finish.py --sky <id>  굽기 전에 하늘 사진을 언리얼용 hdr 로"""
import io, json, struct, sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from kit import WORK, OUT, GAME, lin, srgb, save_webp, unit, V, col
def read_hdr(p):
    b = open(p, 'rb').read(); i = b.index(b'\n\n') + 2; j = b.index(b'\n', i); d = b[i:j].split(); h, w = int(d[1]), int(d[3]); o = j + 1; a = np.zeros((h, 4, w), np.uint8); m = np.frombuffer(b, np.uint8)
    for y in range(h):
        if b[o] != 2 or b[o + 1] != 2: a[y:] = m[o:o + (h - y) * w * 4].reshape(h - y, w, 4).transpose(0, 2, 1); break
        o += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[o]; o += 1
                if n > 128: a[y, c, x:x + n - 128] = b[o]; o += 1; x += n - 128
                else: a[y, c, x:x + n] = m[o:o + n]; o += n; x += n
    a = a.transpose(0, 2, 1).astype(float); return a[..., :3] * np.ldexp(1., (a[..., 3] - 136).astype(int))[..., None]
def write_hdr(p, c):
    h, w = c.shape[:2]; m = c.max(2); e = np.ceil(np.log2(np.maximum(m, 1e-9))) + 128; o = np.zeros((h, w, 4), np.uint8); o[..., :3] = np.clip(c / np.ldexp(1., (e - 136).astype(int))[..., None], 0, 255); o[..., 3] = e
    open(p, 'wb').write(b'#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y %d +X %d\n' % (h, w) + o.tobytes())
def dirs(h, w): t = (np.arange(h) + .5) / h * np.pi; return np.cos(t)[:, None] * np.ones(w), np.sin(t)[:, None] * np.ones(w)
def sky(id):
    J = json.load(open(f'{OUT}/{id}_bake.json')); src = next(f for t in os.listdir(WORK + '/dl') if os.path.exists(f := f"{WORK}/dl/{t}/hdr/{J['hdr']}.hdr")); c = read_hdr(src); c = c[:c.shape[0] // 2 * 2, :]; h, w = c.shape[:2]; k = max(1, h // 1024); c = c.reshape(h // k, k, w // k, k, 3).mean((1, 3)); h, w = c.shape[:2]
    cy, sy = dirs(h, w); l = c @ [.2126, .7152, .0722]; lim = np.percentile(l[:h // 2], 99.5) * 1.3; c *= np.minimum(1, lim / np.maximum(l, 1e-9))[..., None]; l = np.minimum(l, lim)
    c = l[..., None] + (c - l[..., None]) * .6; gh = int(h * .5) + 2; c[gh:] = c[int(h * .46):int(h * .5)].mean((0, 1)) * .3     # 지평선 아래는 어두운 땅
    wgt = np.maximum(cy, 0) * sy; E = (l * wgt).sum() / wgt.sum(); c /= E; B = nd.gaussian_filter(l, (h / 20, w / 20), mode=('nearest', 'wrap')) * (cy > .1); px = np.unravel_index(B.argmax(), B.shape)[1]
    d = unit(V(*J['dir'])); want = (np.arctan2(d[2], d[0]) / (2 * np.pi) + .5) * w; c = np.roll(c, int(want - px), 1); write_hdr(f'{OUT}/{id}_sky.hdr', c[::2, ::2] * 1.0)
    im = Image.fromarray((srgb(np.clip(c / 1.6, 0, 1)) * 255 + .5).astype('u1')).crop((0, 0, w, h)); save_webp(im.resize((2048, 1024), Image.LANCZOS), f'{GAME}/maps/{id}_sky.webp', 80); print('하늘', J['hdr'], '평균', c[:h // 2].mean((0, 1)).round(2), '최대', c.max().round(2))
def decode(f, S):
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; J = json.loads(b[20:20 + n]); bn = b[28 + n:]; L = J['extensions']['EPIC_lightmap_textures']['lightmaps'][0]; v = J['bufferViews'][J['images'][J['textures'][L['texture']['index']]['source']]['bufferView']]
    D = np.asarray(Image.open(io.BytesIO(bn[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGBA')) / 255.; H = D.shape[0] // 2; W = D.shape[1]; K, A = L['lightmapScale'], L['lightmapAdd']; sx, sy, bx, by = L['coordinateScaleBias']
    # 엔진 LightmapCommon.ush 와 같은 식. 5.9 내보내기는 색에 sRGB 를 한 번 더 입혀 저장하므로 먼저 풂. GPU 라이트매스는 면 방향의 빛 세기를 그대로 담으므로 방향 계수는 곱하지 않음
    l = 2 ** ((D[:H, :, 3] + (D[H:, :, 3] - .5) / 255) * K[3] + A[3]) - .01858136; c = np.maximum(0, l[..., None] * (lin(D[:H, :, :3]) ** 2 * K[:3] + A[:3]))
    x = (np.arange(S) + .5) / S; X = (x * sx + bx) * W - .5; Y = (x * sy + by) * H - .5; return np.stack([nd.map_coordinates(c[..., i], np.meshgrid(Y, X, indexing='ij'), order=1, mode='nearest') for i in range(3)], 2)
def norm(id, J, d):
    """가장 높은 탐침의 윗면(하늘이 다 보임)이 1 + 해·높이 가 되게"""
    p = J['probes']; n, ny, px, rw = p['n'], len(p['ys']), p['px'], p['rw']; c = decode(f'{OUT}/{id}_lm_probe.glb', p['res']); t = 2 * ny + ny - 1; q = c[t // rw * n * px:, t % rw * n * px:][:n * px, :n * px] @ [.2126, .7152, .0722]; v = np.percentile(q, 92) / (1 + J['sun'] * max(d[1], 0)); print('밝기 맞춤', round(float(v), 3)); return v
def main(id):
    for n2 in ('', '2') if os.path.exists(f'{OUT}/{id}_lm2_solid.glb') and any(l[9] for l in json.load(open(f'{OUT}/{id}_bake.json'))['lamps']) else ('',): one(id, n2)
def one(id, n2):
    J = json.load(open(f'{OUT}/{id}_bake.json')); W = J['res']; R = np.load(f'{OUT}/{id}_rect.npz'); d = unit(V(*J['dir'])); k = UNIT / (J['norm'] or norm(id, J, d)); out = decode(f'{OUT}/{id}_lm{n2}_solid.glb', W)
    for nm, kd in (('cut', 1), ('over', 2)):
        f = f'{OUT}/{id}_lm{n2}_{nm}.glb'
        if not os.path.exists(f): continue
        o = decode(f, W); m = np.zeros((W, W), bool)
        for i in np.nonzero(R['use'] & (R['kind'] == kd))[0]: y = W - R['Y'][i] - R['h'][i]; m[max(0, y - 1):y + R['h'][i] + 1, max(0, R['X'][i] - 1):R['X'][i] + R['w'][i] + 1] = 1
        out[m] = o[m]
    out *= k; g = J['range']; l = out @ [.2126, .7152, .0722]; print(id, '빛 중간', np.median(l).round(3), 'p5', np.percentile(l, 5).round(3), 'p95', np.percentile(l, 95).round(3), '최대', l.max().round(2))
    q = out / g; f = lambda a: Image.fromarray((srgb(np.clip(a, 0, 1)) * 255 + .5).astype('u1')); save_webp(f(q), f'{GAME}/maps/{id}_lm{n2}.webp', 88, 1100 * 1024); save_webp(f(q.reshape(W // 2, 2, W // 2, 2, 3).mean((1, 3))), f'{GAME}/maps/{id}_lm{n2}_s.webp', 84, 320 * 1024)
    if n2: return
    # 탐침: 여섯 방향 → 평균(A)과 밝은 쪽(B)
    p = J['probes']; n, ny, px, rw, res = p['n'], len(p['ys']), p['px'], p['rw'], p['res']; c = decode(f'{OUT}/{id}_lm_probe.glb', res) * k; F = np.zeros((6, ny, n, n, 3))
    for t in range(6 * ny):
        tx, tz = t % rw * n * px, t // rw * n * px; q = c[tz:tz + n * px, tx:tx + n * px].reshape(n, px, n, px, 3)[:, 1:3, :, 1:3].mean((1, 3)); F[t // ny, t % ny] = q     # [y][z][x]
    bx = np.array(J['boxes']); g1 = p['x0'] + np.arange(n) * p['d']; pos = np.stack(np.meshgrid(p['ys'], g1, g1, indexing='ij'), 3)[..., [2, 0, 1]]; lo, hi = bx[:, :3] - bx[:, 3:] * [.5, 0, .5], bx[:, :3] + bx[:, 3:] * [.5, 1, .5]; P = pos.reshape(-1, 3)
    bad = np.zeros(len(P), bool); sun = np.ones(len(P))
    for a, b in zip(lo, hi):
        bad |= np.all((P > a - .02) & (P < b + .02), 1); t0, t1 = (a - P) / d, (b - P) / d; sun[(np.minimum(t0, t1).max(1) < np.maximum(t0, t1).min(1)) & (np.maximum(t0, t1).min(1) > 0)] = 0
    # 곧게 온 햇빛은 게임이 따로 더하므로(그림자까지) 탐침에서 뺌
    for t, (ax, s) in enumerate(((0, 1), (0, -1), (1, 1), (1, -1), (2, 1), (2, -1))): q = J['sun'] * max(0, s * d[ax]) * sun.reshape(ny, n, n); l = np.maximum(F[t] @ [.2126, .7152, .0722], 1e-5); F[t] *= np.maximum(1 - q / l, .2)[..., None]
    A = F.mean(0); lu = F @ [.2126, .7152, .0722]; la = np.maximum(A @ [.2126, .7152, .0722], 1e-4); B = np.stack([(lu[0] - lu[1]) / (2 * la), (lu[2] - lu[3]) / (2 * la), (lu[4] - lu[5]) / (2 * la)], 3)
    bad = bad.reshape(ny, n, n) | (la < .004); i = nd.distance_transform_edt(bad, return_distances=False, return_indices=True) if bad.any() and not bad.all() else None
    if i is not None: A, B = A[tuple(i)], B[tuple(i)]; sun = sun.reshape(ny, n, n)[tuple(i)]
    sun = sun.reshape(ny, n, n); rg = float(max(1., np.ceil(np.percentile(A, 99.8) * 10) / 10)); a8 = np.zeros((ny, n, n, 4), 'u1'); b8 = np.full((ny, n, n, 4), 128, 'u1'); a8[..., :3] = np.sqrt(np.clip(A / rg, 0, 1)) * 255 + .5; a8[..., 3] = sun * 255; b8[..., :3] = np.clip((B + 1) * 127.5, 0, 255)
    h = json.dumps(dict(n=[n, ny, n], min=[p['x0'], p['ys'][0], p['x0']], step=[p['d'], p['ys'][1] - p['ys'][0], p['d']], range=rg)).encode(); h += b' ' * (-len(h) % 4); open(f'{GAME}/maps/{id}_probe.bin', 'wb').write(struct.pack('<I', len(h)) + h + a8.transpose(1, 0, 2, 3).tobytes() + b8.transpose(1, 0, 2, 3).tobytes()); print('탐침', a8.size * 2 // 1024, 'KB 막힌 것', bad.sum(), '범위', rg, '잘림 %', round(float((A > rg).mean() * 100), 2), '위쪽 최대', lu[2].max().round(3), '평균', la.mean().round(3))
UNIT = 1.0
if __name__ == '__main__':
    if sys.argv[1] == '--sky': [sky(i) for i in sys.argv[2:]]
    else: [main(i) for i in sys.argv[1:]]
