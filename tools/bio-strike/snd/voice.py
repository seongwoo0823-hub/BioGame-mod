"""대사 녹음 묶기: 만든 목소리(wav) → 앞뒤 자르기 · 크기 맞추기 · 무전기 소리 입히기 → games/bio-strike/snd/v/*.mp3 + voice.json
   쓰는 법: python voice.py <wav 폴더> <jobs.json>   (목소리 만드는 법은 README.md)
   python voice.py --check <wav 폴더> <jobs.json>    길이·빠르기가 이상한 줄만 보여 줌"""
import sys, os, json, hashlib; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
DST = os.path.dirname(os.path.abspath(__file__)) + '/../../../games/bio-strike/snd/'
def read(p):
    s = aud.Sound(p); a = np.array(s.data(), np.float64); r = int(s.specs[0]); a = a.mean(1) if a.ndim > 1 else a; return S.resample_poly(a, SR, r) if r != SR else a
def trim(x):
    n = SR // 100; e = np.array([np.abs(x[i:i + n]).max() for i in range(0, len(x) - n, n)]); k = np.where(e > .025 * e.max())[0]; a, b = max(0, k[0] - 4) * n, min(len(x), (k[-1] + 12) * n); y = x[a:b]; e = e[a // n:b // n]
    out, i = [], 0                                 # 말 사이가 0.75초보다 길면 줄임
    while i < len(e):
        j = i
        while j < len(e) and (e[j] < .02 * e.max()) == (e[i] < .02 * e.max()): j += 1
        q = y[i * n:j * n]
        if e[i] < .02 * e.max() and j - i > 75: h = int(.375 * SR); q = np.r_[q[:h], q[-h:]]
        out.append(q); i = j
    return fade(np.concatenate(out), .004, .05)
def radio(x):
    y = flt(x, 260, 3900, 3); y = eq(y, 1900, 4, .8); r = np.sqrt((y * y)[np.abs(y) > .1 * np.abs(y).max()].mean()); y *= .2 / r
    g = np.maximum(env(y, 25), 1e-4); y = y * np.minimum(1, (.2 / g) ** .45)     # 큰 소리와 작은 소리 차이를 줄여 총소리 속에서도 들리게
    y = np.tanh(y * 1.7) / 1.7; y = flt(y, 220, 4300, 2); return y * (.16 / np.sqrt((y * y)[np.abs(y) > .1 * np.abs(y).max()].mean()))
def main():
    chk = '--check' in sys.argv; a = [v for v in sys.argv[1:] if not v.startswith('-')]; J = json.load(open(a[1], encoding='utf8')); L = {}; h = hashlib.md5(); tot = 0; miss = []; rows = []
    os.makedirs(DST + 'v', exist_ok=True)
    if not chk:
        for f in os.listdir(DST + 'v'): os.remove(DST + 'v/' + f)
    for j in J:
        p = f"{a[0]}/{j['k']}.wav"
        if not os.path.exists(p): miss.append(j['k']); continue
        y = trim(read(p)); d = len(y) / SR; syl = sum('가' <= c <= '힣' for c in j['say']); rows.append((j['k'], j['who'], round(syl / d, 2), round(d, 1), j['say']))
        if chk: continue
        y = radio(y); q = DST + 'v/' + j['k'] + '.mp3'; aud.Sound.buffer(np.clip(y, -.97, .97).astype(np.float32).reshape(-1, 1), SR).write(q, aud.RATE_22050, aud.CHANNELS_MONO, aud.FORMAT_S16, aud.CONTAINER_MP3, aud.CODEC_MP3, 32000)
        b = open(q, 'rb').read(); h.update(b); tot += len(b); L[j['text']] = [j['k'], round(d, 2)]
    for w in sorted({r[1] for r in rows}):
        v = np.array([r[2] for r in rows if r[1] == w]); m = np.median(v); print(w, '빠르기 가운데값', round(m, 2), '글자/초')
        for r in rows:
            if r[1] == w and not .72 * m < r[2] < 1.38 * m: print('   살펴볼 줄', *r)
    print('없는 줄', miss)
    if not chk: json.dump(dict(v=h.hexdigest()[:8], L=L), open(DST + 'voice.json', 'w', encoding='utf8', newline='\n'), ensure_ascii=False, separators=(',', ':')); print(len(L), '줄', round(tot / 1048576, 2), 'MB', round(sum(r[3] for r in rows)), '초')
main()
