"""listen.html?test=1 이 게임 엔진으로 그려 낸 소리를 숫자로 확인한다: python check.py <결과 폴더> [그림 폴더]"""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
D = sys.argv[1]; P = sys.argv[2] if len(sys.argv) > 2 else D; R = json.load(open(D + '/snd_report.json', encoding='utf8')); rd = lambda n: np.fromfile(f'{D}/{n}.f32', np.float32).reshape(-1, 2).astype(float); mo = lambda y: y.mean(1)
st = lambda y: 10 * np.log10(sum(10 ** (lufs(y[:, c])[1] / 10) for c in (0, 1)) + 1e-12)
print('오류', R['err'], '빠진 이름', R.get('missing'), '실시간', R['live']); fam = {}; bad = []
for k in [k for k in R if k.startswith('solo')]:
    y = rd(k)
    for n, t in R[k]['at'].items():
        s = y[int((t - .05) * SR):int((t + 2.85) * SR)]; pk = float(db(abs(s).max())); a = abs(s).max(1); on = np.argmax(a > a.max() * .1) / SR - .05 if pk > -80 else 9; on -= .08 if on >= .08 else 0;   # 시험은 80ms 칸으로 부름
        m = st(s); f = n.split('_')[0] + ('_' + n.split('_')[-1] if n.startswith(('mon_', 'fire_')) else ''); fam.setdefault(f, []).append((m, pk, on, n))
        if pk < -60 or on > .25 or abs(s[int(-.02 * SR):]).max() > .05: bad.append((n, round(pk), round(on, 2), round(float(db(abs(s[int(-.02 * SR):]).max())))))
for f, v in sorted(fam.items(), key=lambda q: -max(a[0] for a in q[1])): print(f"{f:16s}{len(v):3d}개 크기 {min(a[0] for a in v):6.1f}~{max(a[0] for a in v):6.1f} 최고점 {max(a[1] for a in v):6.1f}dB 시작 {max(a[2] for a in v) * 1000:4.0f}ms")
print('살필 것', bad)
y = mo(rd('loops')); 
for n, (t, d) in R['loops']['at'].items():                                # 이음매: 시작이 아무 데서나 되므로, 한 바퀴 뒤와 똑같은지 + 튀는 곳이 있는지
    a = y[int((t + .6) * SR):int((t + .6 + d) * SR)]; b = y[int((t + .6 + d) * SR):int((t + .6 + 2 * d) * SR) - 2000]; a = a[:len(b)]; L = int(.01 * SR); best = min(np.sqrt(np.mean((a[50:-50] - b[50 + s:len(b) - 50 + s]) ** 2)) for s in range(-3, 4)); hp = abs(np.diff(y[int((t + .6) * SR):int((t + .5 + 2 * d) * SR)], 2)); h = hp[:len(hp) // 400 * 400].reshape(-1, 400).max(1)
    print(f"이음 {n:15s} {d:5.2f}s 한 바퀴 차이 {db(best / np.sqrt(np.mean(a ** 2))):6.1f}dB 가장 튐/보통 {h.max() / np.median(h):6.1f} 크기 {lufs(y[int((t + .5) * SR):int((t + d) * SR)])[0]:6.1f}")
it = []
for n in ('fight', 'amb_seoul', 'amb_plant', 'amb_ruin', 'amb_ward', 'amb_rail', 'music'):
    y = rd(n); c = np.corrcoef(y[:, 0], y[:, 1])[0, 1]; l = [lufs(y[:, k])[0] for k in (0, 1)]; print(f"{n:10s} 최고점 {db(abs(y).max()):6.2f}dB 통합 {10 * np.log10(sum(10 ** (q / 10) for q in l)):6.1f} 0dB 넘음 {(abs(y) >= 1).sum()} 좌우닮음 {c:.2f}"); it.append((n, mo(y)))
y = rd('music'); print('음악 층', [round(st(y[int(a * SR):int(b * SR)]), 1) for a, b in ((10, 20), (30, 40), (50, 60))], '전투', R['fight']); sheet(it, P + '/check.png', cols=3, w=520, h=170)
