"""소리 가공 도구: 읽기·자르기·거르기·음높이·겹치기·재기·그림. bpy 의 aud(ffmpeg) 로 mp3 를 읽고 쓴다."""
import os, json, functools
import bpy, aud                                   # bpy 를 먼저 불러야 aud 가 생김
import numpy as np
from scipy import signal as S
SR = 44100
DL = os.environ.get('SND_DL', 'C:/Unreal/StrikeBake/dl/snd')

@functools.lru_cache(maxsize=40)
def _raw(i):
    s = aud.Sound(f'{DL}/{i}.mp3'); a = np.array(s.data(), np.float64); r = int(s.specs[0])
    a = a.mean(1) if a.ndim > 1 else a
    return S.resample_poly(a, SR, r) if r != SR else a
def load(i, a=0, b=None): x = _raw(str(i)); return x[int(a * SR):None if b is None else int(b * SR)].copy()
db = lambda v: 20 * np.log10(np.maximum(v, 1e-9))
amp = lambda d: 10 ** (d / 20)
def env(x, ms=5):
    from scipy.ndimage import uniform_filter1d; return np.sqrt(np.maximum(uniform_filter1d(x * x, max(1, int(SR * ms / 1000)), mode='constant'), 0))
def flt(x, lo=None, hi=None, o=2):
    if lo: x = S.sosfilt(S.butter(o, lo, 'high', fs=SR, output='sos'), x)
    if hi and hi < SR / 2: x = S.sosfilt(S.butter(o, hi, 'low', fs=SR, output='sos'), x)
    return x
def eq(x, f, g, q=1.0):                            # 종 모양 이퀄라이저
    A = 10 ** (g / 40); w = 2 * np.pi * f / SR; al = np.sin(w) / (2 * q); c = np.cos(w)
    return S.lfilter(np.array([1 + al * A, -2 * c, 1 - al * A]) / (1 + al / A), np.array([1, -2 * c / (1 + al / A), (1 - al / A) / (1 + al / A)]), x)
def pitch(x, k):                                   # 빠르기와 음높이를 함께 (k>1 높고 빠름)
    from fractions import Fraction
    f = Fraction(1 / k).limit_denominator(200); return S.resample_poly(x, f.numerator, f.denominator)
def stretch(x, k, n=2048):                         # 음높이는 두고 길이만 k 배 (위상 보코더)
    h = n // 4; f, t, Z = S.stft(x, SR, nperseg=n, noverlap=n - h); m = Z.shape[1]; T = np.arange(0, m - 1, 1 / k)
    ph = np.angle(Z[:, 0]); om = 2 * np.pi * h * np.arange(Z.shape[0]) / n; out = np.zeros((Z.shape[0], len(T)), complex)
    for j, p in enumerate(T):
        i = int(p); fr = p - i; mag = (1 - fr) * abs(Z[:, i]) + fr * abs(Z[:, i + 1]); out[:, j] = mag * np.exp(1j * ph)
        d = np.angle(Z[:, i + 1]) - np.angle(Z[:, i]) - om; ph += om + d - 2 * np.pi * np.round(d / (2 * np.pi))
    return S.istft(out, SR, nperseg=n, noverlap=n - h)[1]
def shift(x, k): return stretch(pitch(x, k), k)    # 길이는 두고 음높이만 k 배
def fade(x, a=.002, b=.03):
    x = x.copy(); n = min(int(a * SR), len(x) // 2); m = min(int(b * SR), len(x) // 2)
    if n: x[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    if m: x[-m:] *= np.cos(np.linspace(0, np.pi / 2, m)) ** 2
    return x
def norm(x, peak=-1): p = abs(x).max() or 1; return x * amp(peak) / p
def dist(x, g): return np.tanh(x * g) / np.tanh(g)  # 부드러운 눌림
def comp(x, th=-18, ratio=3, att=3, rel=80):
    e = np.maximum(env(x, 4), 1e-6); a = np.exp(-1 / (SR * att / 1000)); r = np.exp(-1 / (SR * rel / 1000)); d = db(e); g = np.minimum(0, (th - d) * (1 - 1 / ratio))
    q = max(1, 32); gs = g[::q]; aq, rq = a ** q, r ** q; y = np.zeros(len(gs)); p = 0.
    for i, v in enumerate(gs): c = aq if v < p else rq; p = c * p + (1 - c) * v; y[i] = p
    return x * amp(np.interp(np.arange(len(x)), np.arange(len(gs)) * q, y))
def mix(*a):                                       # (소리, 시작초, dB) 여러 개를 겹침
    n = max(int(t * SR) + len(x) for x, t, g in a); y = np.zeros(n)
    for x, t, g in a: k = int(t * SR); y[k:k + len(x)] += x * amp(g)
    return y
def noise(sec, seed=0): return np.random.default_rng(seed).standard_normal(int(sec * SR))
def decay(x, t60): return x * np.exp(-6.9 * np.arange(len(x)) / SR / t60)
def denoise(x, k=1.5, q=15, n=1024):               # 가장 조용한 구간을 잡음으로 보고 덜어 냄
    f, t, Z = S.stft(x, SR, nperseg=n); m = abs(Z); fl = np.percentile(m, q, 1, keepdims=True); g = np.clip(1 - k * fl / np.maximum(m, 1e-9), .08, 1)
    return S.istft(Z * g, SR, nperseg=n)[1][:len(x)]
def trim(x, d=-45, pre=.004, post=.02):
    e = env(x, 4); k = np.where(e > e.max() * amp(d))[0]
    return x[max(0, k[0] - int(pre * SR)):k[-1] + int(post * SR)] if len(k) else x
def onset(x, d=-20, pre=.002):                     # 첫 타격 바로 앞부터 (반응이 늦지 않게)
    k = np.argmax(abs(x) > abs(x).max() * amp(d)); return x[max(0, k - int(pre * SR)):]
def events(x, th=-30, gap=.12, mn=.02):
    e = env(x, 8); on = e > e.max() * amp(th); k = np.flatnonzero(np.diff(np.r_[0, on.astype(int), 0])); out = []
    for a, b in zip(k[::2], k[1::2]):
        if out and a - out[-1][1] < gap * SR: out[-1][1] = b
        else: out.append([a, b])
    return [(a / SR, b / SR) for a, b in out if b - a > mn * SR]
def loop(x, xf=.5):                                # 끝을 앞에 겹쳐 이음매 없는 반복
    n = int(xf * SR); w = np.sin(np.linspace(0, np.pi / 2, n)); y = x[:-n].copy() if n else x.copy(); y[:n] = x[:n] * w + x[-n:] * w[::-1]; return y
def lufs(x):                                       # K 가중 통합 크기 (짧은 소리는 400ms 창 최댓값)
    b1, a1 = [1.53084, -2.65098, 1.16907], [1, -1.66366, .71260]; b2, a2 = [1, -2, 1], [1, -1.98917, .98920]  # 44.1k
    y = S.lfilter(b2, a2, S.lfilter(b1, a1, x)); n = int(.4 * SR); y = np.pad(y, (0, max(0, n - len(y)))); c = np.cumsum(np.r_[0, y * y]); p = (c[n:] - c[:-n])[::SR // 10] / n
    l = -.691 + 10 * np.log10(np.maximum(p, 1e-12)); g = l[l > -70]; 
    if not len(g): return -99., float(l.max())
    r = -.691 + 10 * np.log10(np.mean(10 ** ((g + .691) / 10))) - 10; g = g[g > r]
    return float(-.691 + 10 * np.log10(np.mean(10 ** ((g + .691) / 10)))), float(l.max())
def stat(x):
    X = abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR); i, m = lufs(x)
    return dict(sec=len(x) / SR, peak=float(db(abs(x).max())), rms=float(db(np.sqrt(np.mean(x * x)))), lufs=i, mom=m, cent=float((f * X).sum() / X.sum()), low=float(X[f < 200].sum() / X.sum()))
def sheet(items, path, cols=4, w=420, h=150, maxsec=None):   # [(이름, 소리)] → 파형+스펙트로그램 그림
    from PIL import Image, ImageDraw
    rows = -(-len(items) // cols); im = Image.new('RGB', (cols * w, rows * h), '#101418'); d = ImageDraw.Draw(im)
    for k, (nm, x) in enumerate(items):
        X, Y = k % cols * w, k // cols * h; x = x if maxsec is None else x[:int(maxsec * SR)]
        pw = w - 6; ph = h - 48; n = 1024; hop = max(1, (len(x)) // pw); xx = np.pad(x, (n, n)); idx = np.arange(pw) * hop
        fr = np.stack([xx[i + n // 2:i + n // 2 + n] for i in idx]) * np.hanning(n); Z = db(abs(np.fft.rfft(fr, axis=1)) + 1e-9).T
        f = np.geomspace(60, 18000, ph); b = np.clip((f / SR * n).astype(int), 0, n // 2); G = Z[b][::-1]; G = np.clip((G - G.max() + 70) / 70, 0, 1)
        img = np.stack([np.clip(G * 2.2 - .4, 0, 1), np.clip(G * 2 - 1, 0, 1) ** 1, np.clip(G * 1.6, 0, 1) * (1 - G * .6)], -1)
        im.paste(Image.fromarray((img * 255).astype('uint8')), (X + 3, Y + 14)); mx = abs(x).max() or 1
        for i in range(pw):
            s = x[i * hop:(i + 1) * hop]
            if len(s): d.line([(X + 3 + i, Y + h - 17 - s.max() / mx * 16), (X + 3 + i, Y + h - 17 - s.min() / mx * 16)], fill='#8fd0ff')
        d.text((X + 4, Y + 1), f'{nm}  {len(x) / SR:.2f}s {db(mx):.0f}dB', fill='white')
    im.save(path)
def meta(i): return json.load(open(f'{DL}/meta/{i}.json', encoding='utf8'))
