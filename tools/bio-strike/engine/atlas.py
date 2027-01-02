"""효과 그림(연기·불·총구 화염·파편·탄흔)을 계산으로 만든다.  python atlas.py <저장 폴더>
fx.webp 2048x1024 (8x4칸, 256): 0-7 연기, 8-11 불, 12-15 총구(앞), 16-17 총구(옆), 18-19 먼지, 20 빛점, 21 줄무늬, 22-23 체액 방울, 24 돌 조각, 25 나무 조각, 26 유리 조각, 27 둥근 물결, 28 부드러운 빛, 29 먼지 알갱이, 30 잎, 31 물 튐
decal.webp 1024x512 (8x4칸, 128): 0-3 콘크리트, 4-6 금속, 7-9 나무, 10-12 유리, 13-15 흙, 16-17 그을음, 18-22 체액, 23 칼자국"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as gf, zoom
out = sys.argv[1]; rng = np.random.default_rng(7)
def noise(shape, cell, seed, z=None):
    r = np.random.default_rng(seed); s = [max(2, int(np.ceil(n / cell)) + 2) for n in shape]; a = r.random(s)
    k = [n / (c - 2) if False else n / cell for n, c in zip(shape, s)]; g = np.meshgrid(*[np.arange(n) / cell for n in shape], indexing='ij')
    from scipy.ndimage import map_coordinates
    return map_coordinates(a, [x.ravel() for x in g], order=3, mode='wrap').reshape(shape)
def fbm(shape, cell, seed, oct=4, ridge=False):
    s = 0; w = .5; t = 0
    for i in range(oct):
        if cell < 1.5: break
        n = noise(shape, cell, seed + i * 17); n = 1 - abs(n * 2 - 1) if ridge else n; s = s + n * w; t += w; w *= .5; cell /= 2
    return s / t
N = 128
def smoke(seed, hard=1., wisp=.5):
    D = 64; z, y, x = np.meshgrid(np.linspace(-1, 1, D), np.linspace(-1, 1, N), np.linspace(-1, 1, N), indexing='ij')
    f = np.stack([fbm((N, N), 44, seed * 100 + 3, 5)] * 1)[0]; n3 = zoom(fbm((32, 64, 64), 15, seed * 31 + 1, 4), 2, order=1); r = np.sqrt(x * x + y * y + z * z)
    bump = 0
    R = np.random.default_rng(seed)
    for i in range(9):
        c = R.normal(0, .2, 3); q = R.uniform(.3, .5); bump = np.maximum(bump, 1 - np.sqrt((x - c[0]) ** 2 + (y - c[1]) ** 2 + (z - c[2]) ** 2) / q)
    d = np.clip(bump * 1.15 + (n3 - .5) * 1.9 - .12, 0, 1) * np.clip((1 - r) * 1.9, 0, 1) ** 1.5; d = d ** .8 * 9 * hard / D * 2
    lt = np.exp(-np.cumsum(d, axis=1) * 1.25 * D / N); T = np.exp(-np.cumsum(d, axis=0)); T0 = np.concatenate([np.ones((1, N, N)), T[:-1]]); w = T0 * (1 - np.exp(-d))
    a = w.sum(0); c = (w * (lt * .75 + .25)).sum(0) / np.maximum(a, 1e-4); c = .42 + .62 * c; a = np.clip(a, 0, 1) ** 1.1
    return np.dstack([c, c, c, a])
def up(im): return np.clip(zoom(im, (2, 2, 1), order=1), 0, 1)
def bb(t):  # 온도 0~1 → 불 색
    t = np.clip(t, 0, 1); return np.dstack([np.clip(t * 2.6, 0, 1), np.clip(t * 2.1 - .42, 0, 1) ** 1.25, np.clip(t * 2.2 - 1.15, 0, 1) ** 1.3])
G = 256; yy, xx = np.meshgrid(np.linspace(-1, 1, G), np.linspace(-1, 1, G), indexing='ij'); rr = np.hypot(xx, yy); aa = np.arctan2(yy, xx)
edge = np.clip((1 - rr) * 5, 0, 1)
def fire(seed):
    n = fbm((G, G), 70, seed, 5, True); m = fbm((G, G), 30, seed + 9, 4, True); yn = (yy + 1) / 2; shape = np.clip(1.15 - rr * 1.25, 0, 1)
    t = np.clip(shape * 1.35 * (.35 + n * .95) - (1 - m) * .5 * (1.2 - yn), 0, 1) * edge; return np.dstack([bb(t ** 1.1), np.clip(t * 1.9, 0, 1) ** 1.2])
def flash(seed, pet):
    R = np.random.default_rng(seed); s = np.zeros((G, G))
    for i in range(pet):
        a = R.uniform(0, 6.283) if pet > 6 else i * 6.283 / pet + R.normal(0, .18); L = R.uniform(.45, .95); w = R.uniform(.1, .2); da = np.angle(np.exp(1j * (aa - a))); s = np.maximum(s, np.clip(1 - rr / L, 0, 1) ** .8 * np.exp(-(da / (w * (1.25 - rr * .5))) ** 2))
    n = fbm((G, G), 26, seed + 5, 4, True); core = np.exp(-(rr / .2) ** 2) * 1.3; t = np.clip(s * (.45 + n * .8) + core + np.exp(-(rr / .5) ** 2) * .28 * n, 0, 1) * edge; return np.dstack([bb(t * .95 + .06 * (t > .02)), np.clip(t * 1.35, 0, 1)])
def side(seed):  # 왼쪽에서 오른쪽으로 뿜는 불꽃
    u = (xx + 1) / 2; n = fbm((G, G), 34, seed, 5, True); w = .1 + .34 * u ** .7 * (1 - u) ** .35 * 1.4; t = np.exp(-(yy / w) ** 2) * np.clip(1.15 - u * 1.1, 0, 1) * (.4 + n * .95); t = np.clip(t, 0, 1) * np.clip(u * 30, 0, 1) * np.clip((1 - u) * 6, 0, 1); return np.dstack([bb(t), np.clip(t * 1.5, 0, 1)])
def blobs(seed, k, col, rs, elong=1):
    R = np.random.default_rng(seed); a = np.zeros((G, G)); sh = np.zeros((G, G))
    for i in range(k):
        q = abs(R.normal(0, .36)); g = R.uniform(0, 6.283); cx, cy = np.cos(g) * q, np.sin(g) * q; r = R.uniform(*rs) * (1.2 - q); dx, dy = xx - cx, yy - cy; u = dx * np.cos(g) + dy * np.sin(g); v = -dx * np.sin(g) + dy * np.cos(g); d = np.hypot(u / elong, v) / r; h = np.clip(1 - d * d, 0, 1); a = np.maximum(a, np.clip((1 - d) * r * 60, 0, 1)); sh = np.maximum(sh, np.sqrt(h))
    gy, gx = np.gradient(gf(sh, 1.2)); l = np.clip(.55 - gy * 9 - gx * 4, .15, 2.2); return np.dstack([np.clip(np.array(col)[None, None] * l[..., None] + np.clip(l - 1.5, 0, 1)[..., None] * .8, 0, 1), a * edge])
def shard(seed, k, col, gl=False):
    R = np.random.default_rng(seed); n = k; an = np.sort(R.uniform(0, 6.283, n)); rad = R.uniform(.35, .8, n); px, py = np.cos(an) * rad, np.sin(an) * rad * R.uniform(.5, 1); ins = np.ones((G, G), bool)
    for i in range(n):
        j = (i + 1) % n; ins &= ((px[j] - px[i]) * (yy - py[i]) - (py[j] - py[i]) * (xx - px[i])) > 0
    a = gf(ins.astype(float), .9); t = fbm((G, G), 40, seed + 3, 5); l = .7 + (t - .5) * .9 - yy * .25; c = np.clip(np.array(col)[None, None] * l[..., None], 0, 1)
    if gl: e = np.clip(a - gf(a, 4), 0, 1) * 3; c = np.clip(c + e[..., None], 0, 1); a = a * (.4 + e)
    return np.dstack([c, np.clip(a, 0, 1)])
def mono(a, c=(1, 1, 1)): return np.dstack([np.full((G, G), v) for v in c] + [np.clip(a, 0, 1)])
cells = [up(smoke(s, h)) for s, h in zip(range(1, 9), [1, .8, 1.1, .9, .7, 1, .6, 1.2])] + [fire(s) for s in (11, 12, 13, 14)] + [flash(21, 5), flash(22, 6), flash(23, 9), flash(24, 12)] + [side(31), side(32)] + [up(smoke(41, .45)), up(smoke(42, .35))]
cells += [mono(np.exp(-(rr / .16) ** 2) + np.exp(-(rr / .42) ** 2) * .3 * edge), mono(np.exp(-(yy / .1) ** 2) * np.clip(1 - abs(xx) ** 3, 0, 1) * (.35 + .65 * (xx + 1) / 2))]
cells += [blobs(51, 26, (.13, .12, .06), (.04, .2), 1.5), blobs(52, 34, (.11, .12, .05), (.02, .13), 2.)]
cells += [shard(61, 7, (.55, .53, .5)), np.rot90(shard(66, 5, (.5, .36, .22)) * np.array([1, 1, 1, 1.])), shard(63, 5, (.75, .86, .88), True)]
ring = np.exp(-((rr - .78) / .07) ** 2) * (.5 + fbm((G, G), 30, 71, 4)) + np.exp(-((rr - .62) / .16) ** 2) * .3 * fbm((G, G), 40, 72, 4)
cells += [mono(ring * np.clip((1 - rr) * 12, 0, 1)), mono(np.clip(1 - rr, 0, 1) ** 2.2), mono(np.exp(-(rr / .3) ** 2) * (.6 + .4 * fbm((G, G), 30, 73, 3))), ]
lf = np.clip((.34 * np.sqrt(np.clip(1 - xx * xx, 0, 1)) * (1 - .35 * xx) - abs(yy)) * 24, 0, 1); ln = fbm((G, G), 40, 75, 4); cells += [np.dstack([.34 + ln * .3, .32 + ln * .22, .14 + ln * .1, lf])]
cells += [blobs(81, 30, (.72, .78, .82), (.015, .09), 2.6) * np.array([1, 1, 1, .7])]
A = np.zeros((1024, 2048, 4))
for i, c in enumerate(cells[:32]): r, q = divmod(i, 8); c = c.copy(); c[:2, :, 3] = c[-2:, :, 3] = 0; c[:, :2, 3] = c[:, -2:, 3] = 0; A[r * 256:r * 256 + 256, q * 256:q * 256 + 256] = c
def save(A, n, q): im = Image.fromarray((np.clip(A, 0, 1) * 255 + .5).astype('uint8'), 'RGBA'); im.save(f'{out}/{n}.webp', quality=q, method=6, alpha_quality=82, exact=True); return im
save(A, 'fx', 74)
# ---------- 탄흔 ----------
G = 128; yy, xx = np.meshgrid(np.linspace(-1, 1, G), np.linspace(-1, 1, G), indexing='ij'); rr = np.hypot(xx, yy); aa = np.arctan2(yy, xx); ed = np.clip((1 - rr) * 6, 0, 1)
def wob(seed, amp, k=18): r = np.random.default_rng(seed); w = gf(r.normal(0, 1, 256), 256 / k / 2.2, mode='wrap'); w /= abs(w).max(); return 1 + amp * np.interp((aa + np.pi) / 6.2832 * 255, np.arange(256), w)
def pit(seed, r0, r1, amp, inner, rim, cracks=0, dust=(.72, .7, .66), da=.5):
    w = wob(seed, amp); d = rr / w; n = fbm((G, G), 22, seed + 3, 4); hole = np.clip((r0 - d) * 16, 0, 1); cr = np.clip((r1 - d + (n - .5) * .22) * 9, 0, 1); h = -cr * .6 - hole * 1.4 + n * .5; gy, gx = np.gradient(gf(h, .8)); l = np.clip(1 + gy * 5.5 + gx * 2.5, .25, 1.9)
    c = np.array(rim)[None, None] * l[..., None] * (.8 + n[..., None] * .4); c = c * (1 - hole[..., None]) + np.array(inner)[None, None] * hole[..., None]; a = np.maximum(cr * .97, hole); dd = np.clip(.95 - rr, 0, 1) ** 1.4 * n * da; c = np.where((cr > .02)[..., None], c, np.array(dust)[None, None]); a = np.maximum(a, dd)
    if cracks:
        R = np.random.default_rng(seed + 8); k = np.zeros((G, G))
        for i in range(cracks): an = R.uniform(0, 6.28); L = R.uniform(.5, .95); dv = np.angle(np.exp(1j * (aa - an - (n - .5) * .7))) * rr; k = np.maximum(k, np.clip(1 - abs(dv) * 60, 0, 1) * (np.cos(aa - an) > 0) * np.clip((L - rr) * 4, 0, 1))
        c = c * (1 - k[..., None]) + np.array((.07, .07, .07)) * k[..., None]; a = np.maximum(a, k * .85)
    return np.dstack([c, a * ed])
def metal(seed): w = wob(seed, .12); d = rr / w; n = fbm((G, G), 30, seed, 4); hole = np.clip((.2 - d) * 20, 0, 1); dent = np.exp(-(d / .42) ** 2); gy, gx = np.gradient(gf(-dent * 2.2 - hole, 1)); l = .55 + gy * 9 + gx * 4; ring = np.exp(-((d - .27) / .07) ** 2); v = np.clip(.16 + l * .3 + ring * .5, .02, 1); c = np.dstack([v, v * .98, v * .95]) * (1 - hole[..., None]) + .01; return np.dstack([c, np.clip(np.maximum(hole, ring * .95) + dent * .55, 0, 1) * ed])
def wood(seed): w = wob(seed, .25, 30); q = np.hypot(xx * 2.1, yy * .85) / w; n = noise((G, G), 9, seed); st = zoom(np.random.default_rng(seed).random((8, 64)), (16, 2), order=1)[:G, :G]; hole = np.clip((.26 - q) * 14, 0, 1); sp = np.clip((.66 - q + (st - .5) * .5) * 8, 0, 1); c = np.array((.62, .46, .28))[None, None] * (.6 + st[..., None] * .7); c = c * (1 - hole[..., None]) + np.array((.05, .035, .02)) * hole[..., None]; return np.dstack([c, np.maximum(sp * .95, hole) * ed])
def glass(seed):
    R = np.random.default_rng(seed); k = np.zeros((G, G)); n = fbm((G, G), 20, seed, 3); ans = np.sort(R.uniform(0, 6.28, 15))
    for an in ans: dv = np.angle(np.exp(1j * (aa - an - (n - .5) * .35))) * rr; k = np.maximum(k, np.clip(1 - abs(dv) * 55, 0, 1) * (np.cos(aa - an) > 0) * np.clip((R.uniform(.5, 1) - rr) * 6, 0, 1))
    for r in R.uniform(.25, .75, 4): k = np.maximum(k, np.clip(1 - abs(rr - r * wob(seed + int(r * 99), .12, 14)) * 55, 0, 1) * (n > .5) * .8)
    hole = np.clip((.13 - rr / wob(seed, .2)) * 20, 0, 1); fr = np.clip((.3 - rr) * 5, 0, 1) * n; a = np.maximum(np.maximum(k * .8, fr * .9), hole); v = .86 * (1 - hole); return np.dstack([v, v * 1.02, v * 1.03, a * ed])
def scorch(seed): n = fbm((G, G), 34, seed, 5); ray = fbm((G, G), 9, seed + 4, 3); w = wob(seed, .25, 26); a = np.clip(1.05 - rr / w * 1.05, 0, 1) ** .8 * (.5 + n * .8); v = .035 + .05 * ray; return np.dstack([v, v * .95, v * .9, np.clip(a, 0, .96) * ed])
def splat(seed):
    R = np.random.default_rng(seed); s = np.clip((.36 * wob(seed, .5, 22) - rr) * 14, 0, 1)
    for i in range(34): an = R.uniform(0, 6.28); q = R.uniform(.25, .9); r = R.uniform(.015, .085) * (1.15 - q); cx, cy = np.cos(an) * q, np.sin(an) * q; u = (xx - cx) * np.cos(an) + (yy - cy) * np.sin(an); v = -(xx - cx) * np.sin(an) + (yy - cy) * np.cos(an); s = np.maximum(s, np.clip((1 - np.hypot(u / 2.6, v) / r) * 5, 0, 1))
    h = gf(s, 2); gy, gx = np.gradient(h); l = np.clip(.8 - gy * 9, .3, 3); c = np.array((.085, .08, .035))[None, None] * l[..., None]; return np.dstack([np.clip(c, 0, 1), s * .93 * ed])
def cut(): d = abs(yy + xx * .25) ; t = np.clip(1 - abs(xx) ** 3, 0, 1); k = np.clip((.05 * t - d) * 50, 0, 1); hl = np.clip((.08 * t - abs(d)) * 30, 0, 1); v = .55 * (1 - k); return np.dstack([v, v, v * .95, np.maximum(k, hl * .6) * ed])
D = [pit(s, .17, .52, .3, (.05, .048, .045), (.6, .58, .55), c, da=.45) for s, c in ((101, 0), (102, 3), (103, 0), (104, 4))] + [metal(s) for s in (111, 112, 113)] + [wood(s) for s in (121, 122, 123)] + [glass(s) for s in (131, 132, 133)] + [pit(s, .3, .62, .35, (.06, .045, .03), (.24, .18, .12), 0, (.2, .15, .1), .6) for s in (141, 142, 143)] + [scorch(151), scorch(152)] + [splat(s) for s in (161, 162, 163, 164, 165)] + [cut()]
B = np.zeros((512, 1024, 4))
for i, c in enumerate(D): r, q = divmod(i, 8); B[r * 128:r * 128 + 128, q * 128:q * 128 + 128] = c
save(B, 'decal', 80)
for n, M in (('fx', A), ('decal', B)):
    bg = np.full(M.shape[:2] + (3,), .32); Image.fromarray((np.clip(bg * (1 - M[..., 3:]) + M[..., :3] * M[..., 3:], 0, 1) ** (1) * 255).astype('uint8')).save(f'{sys.argv[2] if len(sys.argv) > 2 else out}/{n}_prev.jpg')
