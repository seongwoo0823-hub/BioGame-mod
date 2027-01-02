"""배경음(맵마다 한 줄), 맵 속 이어지는 소리·이따금 나는 소리, 음악 두 층."""
from core import add, cut, best, thump, sec
import core
from lib import *
OUT = core.OUT
def g(i, a, b, lo=None, hi=None, p=1, lev=-26, k=0):                       # 구간을 뽑아 크기를 맞춤(LUFS)
    x = flt(load(i, a, b), lo or 30, hi); x = denoise(x, k) if k else x; x = pitch(x, p) if p != 1 else x; return x * amp(lev - lufs(x)[0])
def even(x, t=1.5, r=.7): e = np.maximum(env(x, t * 1000), 1e-6); return x * (np.median(e) / e) ** r       # 갑자기 커지는 곳을 눌러 반복이 티 나지 않게
def far(x, hi=1400, s=2.6, w=.5, seed=3):                                 # 먼 소리: 높은 음이 깎이고 메아리가 길게
    n = int(s * SR); q = np.arange(n) / SR; ir = flt(noise(s, seed), 120, hi) * np.exp(-6.9 * q / s) * np.minimum(1, q / .05); x = flt(x, 90, hi); y = S.fftconvolve(x, ir); return mix((norm(x), 0, -3), (norm(y), .03, 20 * np.log10(w) + 3))
def bed(s, *l, xf=3): n = int((s + xf) * SR); return loop(sum(even(np.resize(x, n)) for x in l), xf)
def beds():
    at = lambda i, a, lo, hi, lev, p=1, s=27.5, k=0: g(i, a, a + s * p + .2, lo, hi, p, lev, k)
    b = lambda n, *l: add('amb_' + n, [bed(24, *l)], -32, 'amb_' + n, True)
    b('seoul', at(877220, 30, 60, 6000, -26), at(396049, 20, 120, 9000, -32), at(405601, 12, 200, 3000, -33))
    b('plant', at(269594, 8, 60, 7000, -27), np.tile(g(883872, 0, 30, 45, None, 1, -27), 1), at(542585, .6, 1500, 8000, -43, 1, 21))
    b('ruin', at(446434, 24, 250, 13000, -28), at(378209, 20, 900, 9000, -38), at(653946, 60, 90, 1500, -31, k=.5))
    b('ward', at(164737, 20, 60, 2500, -31), at(177031, 20, 250, 7000, -31), g(883869, 0, 20, 60, 3000, .7, -33), at(160469, 60, 200, 900, -36))
    b('rail', at(405601, 40, 120, 5000, -27), at(160469, 20, 90, 3500, -28), at(165526, 60, 300, 9000, -34))
def loops():
    L = lambda n, x, lv=-27, xf=.6, ref=None: add('loop_' + n, [loop(x, xf)], lv, 'env', True, ref)
    L('hum', mix((g(320871, 10, 14.6, 60, 4000), 0, 0), (g(638895, 5, 9.6, 200, 7000), 0, -4)), -30, ref=4); L('generator', g(189896, 15, 20.6, 50, 7000), -24, ref=7); L('fan', g(269594, 25, 30.6, 60, 9000, .85), -27, ref=5)
    L('steam', g(542585, 1, 4.8, 500, 11000), -27, ref=4); L('fire', mix((g(414767, 10.9, 16.5, 300, 12000), 0, 0), (even(g(160469, 40, 45.6, 60, 500)), 0, -5)), -25, ref=5); L('water', mix((g(542585, 8, 12.6, 250, 2600), 0, -4), (g(529383, 2.4, 7.0, 150, 6000), 0, 0)), -28, ref=4)
    d = load(177958, 0, 90); ev = [e for e in events(flt(d, 300), -24, .3) if e[1] - e[0] < 1.2][:9]; dr = np.zeros(int(7.5 * SR)); r = np.random.default_rng(4)
    for j, t in enumerate((.3, 1.15, 2.4, 2.75, 4.05, 5.2, 5.9)): x = norm(fade(flt(d[int(ev[j % len(ev)][0] * SR) - 200:int(ev[j % len(ev)][1] * SR) + 9000], 250), .002, .15)) * r.uniform(.4, 1); k = int(t * SR); x = x[:len(dr) - k]; dr[k:k + len(x)] += x
    add('loop_drip', [dr], -30, 'env', True, 4); L('insects', g(446434, 90, 97, 2500, 15000), -32, 1, 6); L('elec', mix((g(232446, 8, 12.2, 120, 11000), 0, 0), (rb(320871, 30, 34.2), 0, -3)), -29, .5, 3)
    L('wind_gap', even(g(165526, 100, 108, 250, 2500)), -29, 1.5, 6); L('flag', g(451958, 2, 9, 90, 9000), -28, 1, 5); L('rain', g(380651, 30, 37, 200, 13000), -28, 1)
def rb(i, a, b): x = g(i, a, b, 60, 3000); return np.tanh(x * 30) * .05
def shots():
    A = lambda n, v, lv=-26, ref=9: add(n, [fade(x, .01, .3) for x in v], lv, 'env', ref=ref)
    A('creak', [far(cut(207993, a, b, 150, k=1), 5000, 1.2, .35) for a, b in ((4.33, 6), (10.2, 12))] + [far(cut(489442, 6, 8, 120, k=1), 3500, 1.5, .4)], -27)
    A('alarm', [far(load(699248, .5, 4.6), 1600, 2)], -28, 20); A('siren', [far(fade(load(533588, 0, 10), .8, 3), 900, 3)[:int(11 * SR)]], -31, 40)
    bd = flt(load(446434, 20, 60), 2200, 9000); be = sorted(events(bd, -18, .5), key=lambda e: e[0] - e[1])[:3]; A('bird', [far(denoise(bd, 1.6)[int(max(0, a - .05) * SR):int(min(b, a + 1.8) * SR)], 9000, 1, .25) for a, b in be], -29, 12)
    A('crow', [far(cut(75162, .03, 1.81, 300), 6000, 1.6, .3), far(cut(274439, 1.9, 3.8, 300), 5000, 1.8, .35)], -27, 14)
    A('metal_far', [far(cut(687242, a, a + .7, 100), 1500, 3, .8) for a in (.1,)] + [far(cut(568786, 0, 1.4, 80, d=-18), 1300, 3, .8), far(cut(198115, 0, 1.2, 80), 1200, 3, .8)], -28, 16)
    A('train_far', [mix((far(fade(load(625618, 5.6, 8.9), .3, 1), 1100, 3, .7), 0, 0), (far(fade(g(455775, 4, 11, 60, 900, .9), 2, 3), 800, 1.5), 1, -12))[:int(8.5 * SR)]], -29, 40)
    A('rubble', [cut(567249, .1, 1.9, 90), cut(567250, .1, 1.9, 90)], -25, 7); A('glass_far', [far(cut(613879, .25, 1.6, 600), 5000, 1.6, .5)], -28, 10)
    A('steam', [fade(g(542585, 3, 4.6, 400, 12000), .03, .8)], -23, 6); A('elec', [fade(mix((rb(320871, 40, 40.45), 0, 0), (g(232446, 8, 8.45, 900, 12000, 1, -24), 0, 0)), .004, .2), fade(mix((rb(320871, 50, 50.3), 0, 0), (g(232446, 10, 10.3, 900, 12000, 1, -24), 0, 0)), .004, .15)], -24, 5)
    gs = load(169940, 0, 68); e = events(flt(gs, 60), -22, .5)[0][0]; A('generator', [fade(gs[int(e * SR):int((e + 4.5) * SR)], .02, 1.6)], -22, 9); A('alarm_near', [fade(load(699248, .5, 2.6), .01, .3)], -22, 14)
def music():
    dr = load(274223); n0 = len(dr); n = n0 * 3; T = n / SR; fit = lambda x, xf=3: loop(np.resize(x, n + int(xf * SR)), xf); q = np.arange(n) / SR; beat = n0 / SR / 8
    ten = lambda p=1: fit(even(g(418191, 20, 20 + (T + 3) * p + .1, 30, 900, p)), 3)
    met = fit(denoise(g(172411, .3, .3 + (T + 3) * .45 + .1, 80, 2500, .45), 1)); wh = fit(even(g(316797, .3, 17, 300, 5000, .5)))[::-1]; pad = fit(even(g(534018, 20, 20 + T + 3.1, 60, 2500), 2, .8))
    k = np.round(np.array([55, 82.4, 110, 164.8]) * T) / T; low = sum(np.sin(2 * np.pi * f * q + i) / (i + 1) * (1 + .5 * np.sin(2 * np.pi * (i + 1) / T * q)) for i, f in enumerate(k)); low = np.tanh(low) * .07   # 휴대폰에서도 들리게 배음을 더한 낮은 지속음
    add('mus_tension', [sum(x * amp(d) for x, d in ((ten(), -2), (low, 2), (met, -7), (wh, -11), (pad, -9)))], -34, 'music', True)
    hit = np.tile(dr, 3); puls = low * (.35 + .65 * np.exp(-((q % beat) / (beat * .35)))) ; e = EV0(568786); cl = np.zeros(n); x = norm(flt(pitch(load(568786, e, e + .9), .5), 90, 3000))
    for b in (4, 12, 20, 22): i = int(b * beat * SR); cl[i:i + len(x)] += x[:n - i] * .5
    cl = S.fftconvolve(np.r_[cl, cl], flt(noise(1.6, 8), 100, 3000) * np.exp(-np.arange(int(1.6 * SR)) / SR * 4))[n:2 * n]; u = lambda y, l: y * amp(l - lufs(y)[0])
    add('mus_combat', [u(hit, -24) + u(puls, -28) + u(cl, -34) + u(met, -35)], -31, 'music', True)
def EV0(i): return events(flt(load(i), 80))[0][0]
def run():
    beds(); loops(); shots(); music(); return OUT
