"""총·장전·탄피·충돌·발소리·폭발·목소리·신호음 묶음(core). add(이름, [변주…], 크기 LUFS) 로 쌓는다."""
from lib import *
import lib
OUT = {}
def add(name, vs, lv, bank='core', loop=False, ref=None, pk=-1.5):
    vs = [v for v in vs if v is not None and len(v) > 50]; assert vs, name
    OUT[name] = dict(bank=bank, v=[norm(v, pk) for v in vs], lv=lv, loop=loop, ref=ref)
def cut(i, a, b, lo=40, hi=None, k=0, pre=.002, fo=.04, d=-22):   # 구간 잘라 잡음 덜고 첫 타격에 맞춤
    x = load(i, max(0, a - .05), b + .05); x = flt(x, lo, hi); x = denoise(x, k) if k else x
    return fade(onset(x, d, pre), .0015, fo)
def best(i, n, a=0, b=None, th=-30, gap=.12, post=.12, mx=.5, **k):  # 구간에서 가장 또렷한 n 개를 고름
    x = load(i, a, b); ev = events(flt(x, 80), th, gap); pk = sorted(ev, key=lambda e: -abs(x[int(e[0] * SR):int(e[1] * SR)]).max())
    pk = pk[len(pk) // 8:][:n] if len(pk) > n + 2 else pk[:n]; return [cut(i, a + u, a + min(v + post, u + mx), **k) for u, v in sorted(pk)]
def thump(f0=95, f1=42, t=.16, sec=.3, seed=1):
    n = int(sec * SR); q = np.arange(n) / SR; f = f1 + (f0 - f1) * np.exp(-q / .03); return fade(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-q / t * 3.6) * .7 + flt(noise(sec, seed), 30, 220) * np.exp(-q / (t * .35)) * 1.6, .0005, .05)
def crack(seed=2, t=.018): return fade(flt(noise(.07, seed), 2500, 14000) * np.exp(-np.arange(int(.07 * SR)) / SR / t * 1.5), .0003, .01)
def sec(x, s, fo=.25): return fade(x[:int(s * SR)], .0008, min(fo, s * .6))

def guns():
    ar, ar50, nine, mag22, sg = (onset(flt(load(i), 35), -14, .0015) for i in (427596, 427597, 427592, 427594, 427595))
    sn = [onset(flt(load(182790, a, a + .68) if a != 3.78 else load(182790, a, 5.4), 35), -14) for a in (.35, 2.1, 2.8, 3.78)]; cal = onset(flt(load(668071, 0, .6), 35), -16); hp = onset(flt(load(163460), 35), -14); des = onset(flt(load(514228), 25), -16)
    def mk(body, air, p, k, sd, thf=(95, 42, .16), g=(0, -5, -9, -7), s=.7, drv=3.4, shape=None):
        b = pitch(body, p); b = b * np.exp(-np.arange(len(b)) / SR / (shape or .3)); y = mix((norm(b), 0, g[0]), (norm(pitch(air, p * k)), .001, g[1]), (norm(thump(*thf, seed=sd)), 0, g[2]), (norm(crack(sd)), 0, g[3])); return sec(dist(norm(y), drv), s)
    add('fire_rifle', [mk(ar, sn[i], p, 1.05, i + 3, s=.62, shape=.2) for i, p in enumerate((1, 1.04, .97, 1.02))], -9.5)
    add('fire_smg', [mk(nine, mag22, p, 1.03, i + 9, (120, 55, .09), (0, -6, -11, -6), .42, 3, .12) for i, p in enumerate((1.02, 1.07, .98, 1.04))], -11.5)
    add('fire_shotgun', [mk(sg, hp, p, .82, i + 15, (80, 34, .26), (0, -4, -6, -8), 1.05, 4, .42) for i, p in enumerate((.94, .9, .97))], -7.5)
    add('fire_sniper', [mk(cal, a, p, .9, i + 21, (75, 30, .3), (0, 0, -7, -4), 1.5, 4, .8) for i, (p, a) in enumerate(((.92, sn[3]), (.88, des), (.95, sn[3])))], -7)
    gl = [onset(load(162401), -16), onset(load(163458), -16)]; mo = onset(flt(load(187542, 0, .9), 30), -16)
    add('fire_launcher', [sec(dist(norm(mix((norm(pitch(gl[0], p)), 0, 0), (norm(pitch(gl[1], p * .9)), 0, -6), (norm(mo), 0, -5), (norm(thump(110, 48, .2, seed=30 + i)), 0, -6))), 2.6), .75) for i, p in enumerate((.95, 1, .9))], -11)
    far = lambda i, a, b, p=1, hi=2600, s=1.4: sec(flt(pitch(onset(denoise(load(i, a, b), 1.6), -18, .01), p), 50, hi), s, .7)
    add('fire_rifle_far', [far(438583, 10.15, 13.6, 1.08), far(438583, 17.85, 21.4, 1.03), far(438582, 4.25, 5.3, 1.1)], -17)
    add('fire_smg_far', [far(438575, 10.7, 12.8, 1.3, 2400, .9), far(438575, 25.1, 27.3, 1.25, 2400, .9)], -19)
    add('fire_shotgun_far', [far(438578, 6.4, 8.6, .95, 2000), far(438576, 23.2, 26.2, .95, 2000)], -16)
    add('fire_sniper_far', [far(438579, 7.5, 10.4, .95, 2400, 2), far(438579, 16.8, 19.5, .9, 2400, 2)], -14)
    add('fire_launcher_far', [far(438535, 12.05, 14.1, 1, 1500, 1)], -19)
    sp = onset(flt(load(627087, 0, .7), 60), -16); s5 = onset(flt(load(100465), 120), -16); ss = onset(flt(load(188499, .05, .9), 50), -12)
    su = lambda a, p, s, hi, sd: sec(mix((norm(flt(pitch(a, p), None, hi)), 0, 0), (norm(thump(130, 70, .06, .12, sd)), 0, -8)), s, .2)
    add('fire_rifle_sup', [su(sp, p, .36, 6500, 40 + i) for i, p in enumerate((1, 1.05, .96))], -18); add('fire_smg_sup', [su(mix((norm(s5), 0, 0), (norm(sp), 0, -5)), p, .26, 7500, 44 + i) for i, p in enumerate((1.05, 1.12, 1))], -20)
    add('fire_shotgun_sup', [su(ss, p, .6, 4500, 48 + i) for i, p in enumerate((.95, 1))], -16); add('fire_sniper_sup', [su(mix((norm(sp), 0, 0), (norm(hp), 0, -12)), p, .6, 5000, 50 + i) for i, p in enumerate((.82, .78))], -15)
    ak = lambda a, b, p=1, fo=.03: pitch(cut(263513, a, b, 250, k=1, fo=fo), p)
    add('mech_rifle', [sec(ak(a, a + .1, 1.25), .085, .04) for a in (2.27, 3.45, 1.04)], -25); add('mech_smg', [sec(ak(a, a + .08, 1.5), .06, .03) for a in (2.27, 1.04, 4.26)], -27)
    add('mech_shotgun', [sec(cut(370344, 1.52, 1.7, 200), .1, .05)], -28); add('mech_sniper', [sec(ak(4.26, 4.4, .9), .12, .05)], -27); add('mech_launcher', [sec(cut(52202, 3.67, 3.82, 200, k=1), .12, .05)], -26)

def reloads():
    a = lambda s, e, p=1, lo=180: pitch(cut(263513, s, e, lo, k=1, fo=.05), p)          # 실제 소총 조작: 탄창 빼기·끼우기·당기기
    m9 = lambda s, e, p=1: pitch(cut(427593, s, e, 150, k=1, fo=.05), p); mau = lambda s, e, p=1: pitch(cut(508747, s, e, 200, k=1.2, fo=.05), p)
    add('mag_out_rifle', [a(.2, .5), a(.2, .5, 1.04)], -21); add('mag_in_rifle', [mix((a(1.53, 1.75), 0, 0), (a(1.02, 1.13), .0, -6)), a(1.53, 1.75, .96)], -19); add('bolt_rifle', [mix((a(2.25, 2.4), 0, -2), (a(2.85, 3.05), .17, 0)), mix((a(2.25, 2.4, 1.03), 0, -2), (a(2.85, 3.05, 1.03), .15, 0))], -19)
    add('mag_out_smg', [mix((a(.2, .5, 1.22), 0, 0), (m9(.1, .2), .02, -8))], -23); add('mag_in_smg', [mix((m9(.54, .66), 0, 0), (a(1.53, 1.75, 1.25), .01, -6)), mix((m9(.54, .66, 1.05), 0, 0), (a(1.53, 1.75, 1.3), .01, -6))], -20); add('bolt_smg', [mix((m9(1.52, 1.6, 1.05), 0, -3), (m9(1.68, 1.82, 1.05), .13, 0)), m9(1.52, 1.82)], -20)
    add('mag_out_sniper', [mix((mau(5.3, 5.5), 0, -3), (a(.2, .5, .88), .03, 0))], -22); add('mag_in_sniper', [mix((a(1.53, 1.75, .85), 0, 0), (mau(5.0, 5.12), 0, -4))], -19)
    add('bolt_sniper', [mix((mau(3.05, 3.13), 0, 0), (mau(3.44, 3.6), .12, 0), (mau(5.0, 5.12), .36, 1), (mau(5.34, 5.5), .5, 0)), mix((mau(15.07, 15.22), 0, 0), (mau(15.33, 15.41), .15, 0), (mau(20.05, 20.25), .34, 1), (mau(20.45, 20.58), .52, 0))], -20)
    pu = lambda s, e, p=1: pitch(cut(370344, s, e, 90, fo=.05), p)
    add('pump_shotgun', [pu(3.3, 3.8), pu(9.0, 9.54, .97), cut(513354, 7.58, 8.47, 120, fo=.06)[:int(.85 * SR)], pu(8.23, 8.76, 1.03)], -18)
    add('bolt_shotgun', [pu(1.5, 1.7)], -20); add('shell_in', [mix((cut(52202, s, e, 250, k=1.3, fo=.04), 0, 0), (a(1.02, 1.13, .9), .05, -7)) for s, e in ((11.83, 11.9), (13.17, 13.25), (10.87, 10.95), (2.67, 2.75))], -22)
    add('break_open', [mix((cut(52202, 14.18, 14.36, 120, k=1.2), 0, 0), (cut(52202, .35, .46, 200, k=1.2), .02, -3))], -20); add('break_close', [mix((cut(52202, 3.65, 3.83, 120, k=1.2), 0, 0), (cut(52202, 8.25, 8.35, 150, k=1.2), .01, -2))], -18)
    hiss = lambda s0, s, hi: fade(flt(load(542585, .6 + s0, .6 + s0 + s), 900, hi), .01, .12)
    add('valve_burner', [mix((cut(427603, .05, .12, 200, k=1), 0, 0), (norm(hiss(.3, .35, 7000)), .03, -12))], -23); add('valve_cryo', [mix((cut(427603, .53, .72, 200, k=1), 0, -2), (norm(hiss(.8, .5, 12000)), .05, -7))], -22)
    add('mag_drop', [sec(mix((norm(pitch(cut(580287, s, e, 250, k=1), .5)), 0, 0), (thump(200, 120, .04, .1), 0, -6)), .5, .3) for s, e in ((.42, .8), (2.55, 2.98), (4.4, 5.02))], -23); add('mag_tap', [a(1.02, 1.13, .9), a(4.24, 4.37, 1.1)], -24)
    add('selector', [cut(427603, .05, .1, 800, k=1, fo=.02)], -28); add('dry', [cut(427603, .05, .12, 300, k=1), pitch(cut(427603, .05, .12, 300, k=1), 1.06)], -23)
    cl = lambda i, n, lo=150, mx=.45: best(i, n, th=-22, lo=lo, mx=mx, k=1, pre=.02, d=-26, fo=.12)
    add('cloth', cl(555307, 5, mx=.38), -32); add('gear', [mix((x, 0, 0), (a(1.02, 1.13, .8), .08, -14), (cut(737535, 6.5, 6.68, 600, k=1), .16, -18)) for x in cl(870604, 3, mx=.5)], -26)
    add('throw', [mix((sec(flt(load(389690, .42, .72), 150), .3, .1), 0, 0), (cl(555307, 1)[0], .02, -6))], -23)

def shells():
    add('casing_concrete', [sec(cut(490309, s, s + .62, 400), .55, .3) for s in (0, 1.79, 3.26, 4.43, 5.96)], -29)
    add('casing_metal', [sec(eq(mix((cut(490309, s, s + .5, 400), 0, 0), (pitch(cut(210102, t, t + .4, 300, k=1.4), .6), 0, -8)), 2600, 6), .5, .3) for s, t in ((1.79, 1.42), (4.43, 2.54), (0, 4.31))], -28)
    add('casing_wood', [sec(eq(flt(cut(580287, s, e, 250, k=1), None, 9000), 700, 5), .4, .2) for s, e in ((.42, .8), (2.55, 2.98), (6.25, 6.6))], -30)
    add('casing_dirt', [sec(mix((flt(cut(580287, s, s + .14, 200, k=1), None, 4500), 0, 0), (flt(noise(.08, 5), 400, 3000) * .15, 0, -14)), .16, .08) for s in (4.4, 8.1)], -34)
    dr = lambda s: sec(cut(249911, s, s + .2, 500, k=1), .2, .12); add('casing_water', [pitch(dr(s), 1.35) for s in (3.12, 5.27)], -31)
    hu = flt(load(436070, 1.55, 3.0), 500, 9000); hu = denoise(hu, 2); ev = events(hu, -24, .05)
    add('hull_concrete', [sec(pitch(onset(hu[int(ev[0][0] * SR):], -20), p), .55, .3) for p in (1, 1.08, .94)], -28); add('hull_metal', [sec(eq(pitch(onset(hu, -20), 1.15), 2200, 7), .5, .3)], -27); add('hull_dirt', [sec(flt(pitch(onset(hu, -20), .9), None, 2500), .16, .08)], -33)

def impacts():
    rk = [pitch(x, 1.25) for x in best(336023, 4, mx=.4, th=-18, lo=150)]; gun = lambda s: sec(cut(675950, s, s + .5, 300), .35, .2); dust = lambda k, s=.22: fade(flt(noise(s, k), 900, 6000) * np.exp(-np.arange(int(s * SR)) / SR / .05), .001, .08)
    add('hit_concrete', [sec(mix((crack(60 + i, .012), 0, -3), (norm(r), .002, 0), (norm(dust(70 + i)), .004, -9), (thump(190, 110, .03, .08), 0, -12)), .4, .2) for i, r in enumerate(rk)], -20)
    mt = [5.34, 11.06, 15.12, 21.76, 25.68, 1.62]; add('hit_metal', [sec(mix((cut(675951, s, s + .55, 350), 0, 0), (crack(80 + i, .006), 0, -10)), .5, .3) for i, s in enumerate(mt[:5])], -19)
    add('hit_dirt', [sec(mix((flt(norm(x), 60, 3500), 0, 0), (norm(dust(90 + i, .25)), .004, -11), (thump(130, 70, .05, .12), 0, -9)), .3, .18) for i, x in enumerate(best(504626, 1, mx=.3) + best(556002, 2, 14, 30, mx=.3))], -22)
    add('hit_grass', [sec(mix((flt(norm(x), 300, 9000), 0, -2), (thump(120, 70, .04, .1), 0, -10)), .28, .16) for x in best(559082, 3, mx=.3, th=-14)], -24)
    add('hit_water', [sec(cut(675947, s, s + .5, 150, k=1), .45, .25) for s in (2.78, 4.22, 6.89, 12.4)], -20)
    add('hit_wood', [sec(mix((pitch(cut(i, s, e, 120), p), 0, 0), (crack(95, .008), 0, -9), (thump(240, 150, .04, .09), 0, -10)), .3, .18) for i, s, e, p in ((574752, *EV(574752, 1), 1.0), (574752, *EV(574752, 3), .8), (174943, *EV(174943, 1), .9))], -20)
    gl = lambda p, s=.45, i=848281: sec(pitch(cut(i, 0, .6, 400), p), s, .25); add('hit_glass', [gl(1.25), gl(1.4), sec(cut(203377, 0, .5, 900), .4, .25)], -20)
    add('ricochet', [sec(flt(load(30932, s, e), 400), .5, .2) for s, e in ((.0, .3), (.52, .8), (.96, 1.4), (1.6, 2.1))] + [sec(load(148840, .43, 1.1), .6, .3)], -25)
    w = lambda k, f: (lambda q, n: fade(S.lfilter(*S.butter(2, [f * .6, f * 1.5], 'band', fs=SR), n) * np.exp(-((q - .07) / .035) ** 2) , .004, .05))(np.arange(int(.2 * SR)) / SR, noise(.2, k)); add('whiz', [mix((w(k, f), 0, 0), (crack(k, .004), .066, -8)) for k, f in ((1, 2200), (2, 3000), (3, 1700), (4, 2600))], -24)
    wet = [cut(433835, .15, .6, 90), cut(207142, 2.68, 2.85, 90), cut(508179, 9.04, 9.45, 90, k=1), cut(433835, .95, 1.4, 90)]
    add('splat_s', [sec(mix((flt(norm(x), None, 5500), 0, 0), (thump(150, 75, .05, .12), 0, -8)), .3, .18) for x in wet], -21); add('splat', [sec(mix((norm(pitch(a, .75)), 0, 0), (norm(pitch(b, .85)), .07, -3), (thump(110, 50, .1, .2), 0, -7)), .6, .3) for a, b in ((wet[0], wet[2]), (wet[3], wet[1]), (wet[2], wet[0]))], -18)
    add('thud_body', [sec(mix((flt(norm(x), 50, 3000), 0, 0), (thump(120, 60, .06, .14), 0, -8)), .3, .18) for x in best(266346, 3, mx=.3, th=-14)], -19); add('bodyfall', [sec(cut(i, 0, 1.2, 50, k=.8), .8, .35) for i in (346695, 346692, 504626)], -20)
    add('stab', [sec(mix((cut(179222, .13, .5, 90), 0, 0), (cut(118792, .07, .36, 800), 0, -12)), .35, .2)], -19); add('swing', [sec(flt(pitch(load(389690, .42, .72), p), 150), .28, .1) for p in (.8, .9, 1)], -23)
    add('unsheath', [cut(737535, 4.14, 4.7, 500, k=1, pre=.02)], -25); add('bounce', [sec(pitch(cut(580287, s, e, 300, k=1), .7), .35, .2) for s, e in ((.42, .8), (2.55, 2.98), (11.44, 11.6))], -24)
    add('spit', [sec(mix((flt(pitch(x, 1.2), 200, 7000), 0, 0), (fade(flt(noise(.16, 7), 1200, 6000) * np.exp(-np.arange(int(.16 * SR)) / SR / .05), .004, .06) * .3, 0, -3)), .4, .2) for x in (wet[0], wet[3])], -20); add('bite', [sec(mix((cut(445987, .25, .56, 90), 0, 0), (norm(wet[1]), .03, -4)), .35, .2), sec(mix((pitch(cut(445987, .05, .4, 90), .9), 0, 0), (norm(wet[2]), .05, -5)), .35, .2)], -18)
    add('puff', [sec(mix((fade(flt(load(234782, 0, 1.2), 250, 6000), .02, .5), 0, 0), (norm(pitch(wet[0], .7)), 0, -7)), 1, .6)], -23)

def EV(i, k, **q): return events(flt(load(i), 80), **q)[k]
def steps():
    t = lambda x, hi=9000, s=.3: sec(flt(x, 55, hi), s, .15)
    add('step_concrete', [t(x) for x in best(558471, 6, 1, 17, mx=.3, k=1, d=-13)], -28); add('land_concrete', [t(mix((x, 0, 0), (thump(110, 55, .08, .16), 0, -11)), s=.4) for x in best(558477, 3, mx=.4, k=1, d=-13)], -23)
    add('step_metal', [t(x, 11000, .36) for x in best(463666, 6, 6, 60, mx=.36, k=1.2, d=-13)], -27); add('land_metal', [t(mix((pitch(x, .8), 0, 0), (thump(120, 65, .1, .2), 0, -10)), s=.5) for x in best(463666, 3, 60, 126, mx=.5, k=1.2, d=-13)], -22)
    add('step_dirt', [t(x) for x in best(564893, 5, 24, 45, mx=.3, k=1, d=-13)], -29); add('land_dirt', [t(mix((x, 0, 0), (thump(100, 50, .08, .16), 0, -10)), s=.4) for x in best(556002, 2, 27.5, 33, mx=.42, k=1, d=-13)], -24)
    add('step_grass', [t(x) for x in best(556042, 6, 20.5, 32, mx=.3, k=1, d=-13)], -29); add('land_grass', [t(mix((x, 0, 0), (thump(95, 50, .08, .16), 0, -10)), s=.4) for x in best(556042, 2, 33, 52, mx=.4, k=1, d=-13)], -24)
    add('step_water', [t(x, 12000, .38) for x in best(249911, 5, 2.5, 9.5, mx=.38, k=1, d=-13)], -26); add('land_water', [t(mix((cut(249911, 1.38, 1.85, 90), 0, 0), (thump(90, 45, .1, .2), 0, -12)), 12000, .55)], -21)
    add('step_wood', [t(x) for x in best(543685, 5, 6.6, 12.3, mx=.3, k=1, d=-13)], -28); add('land_wood', [t(mix((pitch(x, .85), 0, 0), (thump(130, 70, .1, .2), 0, -9)), s=.42) for x in best(543685, 2, 6.6, 12.3, mx=.42, k=1, d=-13)], -22)
    sh = lambda k: np.concatenate([cut(203377, s, s + .07, 2500, fo=.03) * g for s, g in zip(np.random.default_rng(k).uniform(.1, .55, 4), (1, .7, .5, .4))]); con = best(558471, 4, 1, 17, mx=.3, k=1, d=-13)
    add('step_glass', [t(mix((c, 0, -3), (norm(sh(i)), .015, -4)), 15000, .32) for i, c in enumerate(con)], -26); add('land_glass', [t(mix((con[0], 0, 0), (norm(sh(9)), .01, -1), (norm(sh(11)), .09, -4)), 15000, .45)], -21)
    add('slide', [fade(flt(load(556002, a, a + .75), 120, 7000), .05, .35) for a in (41.5, 44.6)], -23)

def blasts():
    b = [onset(denoise(load(438537, s, s + 3.2), 1), -16) for s in (10.7, 19.8)]; c = onset(denoise(load(438536, 17.5, 20), 1), -16); deb = lambda i, a, s: fade(flt(load(i, a, a + s), 180, 10000), .03, .7)
    add('boom', [sec(dist(norm(mix((norm(flt(x, 28)), 0, 0), (norm(c), 0, -4), (norm(thump(70, 26, .5, .9, 3 + i)), 0, 0), (norm(crack(5 + i, .03)), 0, -4), (norm(deb(567249, 1 + i, 1.4)), .22, -12))), 2.2), 2.1, 1.3) for i, x in enumerate((b[0], b[1], pitch(b[0], .88)))], -6)
    add('boom_far', [sec(flt(onset(denoise(load(438538, s, s + 5), 1.2), -16, .02), 28, 1400), 2.8, 1.8) for s in (36.6, 2.8)], -14)
    add('debris', [deb(567249, 3, 1.3), deb(567250, 1, 1.3), deb(336023, .2, 1.1)], -22)
    add('thunder', [sec(flt(load(397952, 0, 7), 25, 5000), 5, 3)], -19)
    q = np.arange(int(2.2 * SR)) / SR; add('ring', [fade((np.sin(2 * np.pi * 4200 * q) + .5 * np.sin(2 * np.pi * 4217 * q)) * np.exp(-q * 1.6), .05, .6)], -34)
    add('glass', [sec(cut(i, a, b2, 200), s, .5) for i, a, b2, s in ((613879, .25, 1.8, 1.3), (554565, 0, 1.4, 1.2), (221528, .33, 1.3, .9), (389804, .31, .95, .7))], -16)
    wd = lambda i, k, p: pitch(cut(i, *EV(i, k), 90), p); add('crack', [sec(mix((wd(574752, 1, .6), 0, 0), (wd(174943, 1, .55), .06, -2), (wd(574752, 3, .7), .13, -5), (thump(160, 80, .08, .16), 0, -4)), .6, .3), sec(mix((wd(174943, 2, .6), 0, 0), (wd(574752, 2, .6), .05, -2), (wd(174943, 0, .7), .15, -6), (thump(170, 85, .08, .16), 0, -4)), .6, .3)], -17)
    add('barrel_hit', [sec(pitch(cut(i, a, a + .9, 60), p), .8, .5) for i, a, p in ((568786, EV(568786, 0)[0], .75), (687242, EV(687242, 1)[0], .7), (406555, EV(406555, 0)[0], .6))], -19)

def voices():
    m = lambda x, p=.96: onset(flt(pitch(x, p), 90, 9000), -15, .012)
    add('man_hurt', [fade(m(load(442288, a, b), p), .004, .06) for a, b, p in ((.15, .42, .9), (1.36, 1.7, .92), (3.42, 3.68, .9), (6.4, 6.68, .93))] + [fade(m(load(413183, .03, .5), .95), .004, .08)], -19)
    add('man_die', [fade(m(load(442288, 4.5, 5.15), .84), .004, .2), fade(m(load(344681, 15.4 - 1, 15.5), .95), .01, .3), fade(m(load(442288, 6.8, 7.45), .86), .004, .2)], -19)
    br = lambda i, a, b, p=1: fade(flt(denoise(pitch(load(i, a, b), p), 1.5), 180, 9000), .05, .15); add('man_breath', [br(319103, a, b, .96) for a, b in ((5.25, 7.75), (7.95, 10.5), (10.7, 13.3))], -30)
    ef = best(511023, 8, mx=.3, k=.8, lo=90, pre=.01, d=-18, fo=.12); add('man_jump', [pitch(x, .97) for x in ef[:3]], -25); add('man_effort', [pitch(x, .95) for x in ef[3:7]], -24)
    add('man_hurt_f', [fade(onset(flt(load(577969, .08, .32), 130), -15, .01), .003, .06), fade(onset(flt(load(796094, 0, .4), 130), -14, .012), .004, .08)] + [pitch(x, .94) for x in best(218190, 4, 1, 14, mx=.4, lo=250, k=1.5, pre=.01, d=-28)], -20)
    add('man_die_f', [fade(stretch(flt(denoise(load(218190, 2.0 + 1.3, 3.9), 1.5), 250), 1.5), .01, .25), fade(pitch(flt(load(796094, 0, .45), 130), .8), .004, .2)], -20)
    add('man_breath_f', [br(95567, a, b) for a, b in ((.02, 2.3), (1.2, 3.6))], -31); g = best(724211, 10, mx=.32, k=1, lo=180, pre=.01, d=-18, fo=.16); add('man_jump_f', g[:3], -26); add('man_effort_f', g[3:7], -25)

def marks():
    q = lambda s: np.arange(int(s * SR)) / SR
    tick = lambda f, s, d: fade(np.sin(2 * np.pi * f * q(s)) * np.exp(-q(s) / d), .0005, .01)
    add('mark_hit', [mix((cut(427603, .05, .1, 1200, k=1, fo=.02), 0, 0), (tick(1900, .04, .008), 0, -8))], -26); add('mark_head', [mix((cut(263513, 4.26, 4.36, 900, k=1, fo=.03), 0, 0), (tick(3100, .12, .03), 0, -5))], -23); add('mark_kill', [mix((cut(263513, 1.56, 1.7, 300, k=1), 0, 0), (tick(1240, .16, .045), 0, -6), (tick(930, .2, .06), .05, -6))], -21)
    add('ui', [mix((cut(427603, .05, .08, 900, k=1, fo=.015), 0, 0), (tick(1500, .03, .008), 0, -9))], -29); add('pickup', [mix((cut(263513, 1.04, 1.12, 400, k=1), 0, 0), (best(555307, 1, mx=.25, lo=300)[0], .03, -6), (tick(880, .14, .04), .06, -10))], -24)
    pad = lambda fs, s, a=.06, r=1.: sum(fade(S.lfilter(*S.butter(2, 1400, fs=SR), S.sawtooth(2 * np.pi * f * (1 + d) * q(s))) * np.minimum(1, q(s) / a) * np.exp(-q(s) / r), .01, .4) for f in fs for d in (0, .004, -.003))
    boomy = lambda p: pitch(sec(flt(load(209546, 0, 2), 35, 3000), 1.6, .9), p) if True else thump(70, 40, .6, 1.2)
    add('st_win', [mix((norm(pad((146.8, 220, 293.7, 440), 2.8, .15, 1.4)), 0, -7), (norm(boomy(.8)), 0, 0), (norm(boomy(1)), .42, -5))], -20); add('st_lose', [mix((norm(pad((73.4, 110, 116.5, 174.6), 3, .2, 1.5)), 0, -7), (norm(boomy(.6)), 0, 0))], -20)
    al = onset(load(350508, .28, .9), -20); add('st_wave', [mix((norm(boomy(.65)), 0, 0), (norm(fade(flt(load(533588, 6, 8.2), 200, 1800), .6, .9)), .05, -10))], -19)
    add('radio_in', [sec(flt(load(760245), 350, 4500), .3, .08), sec(flt(load(321906), 350, 4000), .3, .1)], -25); add('radio_out', [sec(flt(load(524205), 350, 4500), .5, .15), sec(flt(load(47646), 350, 4500), .5, .15)], -26)
    add('radio_bed', [loop(flt(load(760335, 3, 6.3), 400, 3800), .3)], -38, loop=True)
def tile(i, a, b, s): x = loop(load(i, a, b), .3); return np.tile(x, 9)[:int(s * SR)]
def gadgets():
    add('door_open', [fade(flt(load(429130, *TR(429130, 1.1)), 80), .01, .2)], -21); add('door_close', [fade(flt(load(429130, *TR2(429130, 1.1)), 60), .01, .2)], -19)
    st = flt(load(447941), 60); add('burner_on', [sec(onset(st, -24, .01), .5, .3)], -19); add('burner_off', [fade(flt(load(542585, 1, 1.4), 300, 3500), .01, .3)], -26); add('cryo_on', [sec(onset(load(234782), -24, .01), .3, .2)], -22); add('cryo_off', [fade(flt(load(542585, 1.2, 1.8), 1500), .01, .45)], -26)
    add('loop_burner', [loop(comp(mix((norm(flt(load(182120, .5, 4.3), 50, 9000)), 0, 0), (norm(flt(load(490166, 3, 6.8), 50, 7000)), 0, -2))), .5)], -17, loop=True)
    add('loop_cryo', [loop(comp(mix((norm(flt(tile(542585, .5, 2.5, 3.7), 900)), 0, 0), (norm(flt(load(457294, 2, 5.7), 300, 9000)), 0, -3))), .5)], -20, loop=True)
    add('freeze', [sec(mix((norm(load(452645, .1, 1.3)), 0, 0), (norm(flt(load(52143, 0, 1), 300)), 0, -3)), 1, .5)], -20); add('windup', [fade(np.flip(flt(pitch(load(466830, 1.75, 2.9), .9), 60, 2200)), .08, .05)], -21)
    add('whoosh_up', [fade(flt(load(260554, *TR(260554, .8)), 80, 6000), .03, .25)], -21); zz = flt(load(476943, .6, 3.4), 120, 7000); add('zipline', [fade(pitch(zz, 1.7), .08, .3)], -22); add('spinup', [fade(pitch(load(476943), 1.05), .05, .4)[:int(4 * SR)]], -22)
    add('shower', [fade(flt(load(542585, .3, 2.6), 200), .1, .5)], -21); add('shutter', [fade(flt(load(202667, 2, 6), 60), .1, .5)], -21); add('elevator', [fade(flt(load(506840, 20, 24), 45), .2, .6)], -22); add('buzz_deny', [sec(flt(load(350508, .28, .84), 200, 2500), .3, .08)], -26)
def TR(i, s): e = events(flt(load(i), 60), -26, .25)[0]; return max(0, e[0] - .02), e[0] + s
def run():
    for f in (guns, reloads, shells, impacts, steps, blasts, voices, marks, gadgets): f()
    return OUT
def TR2(i, s): e = events(flt(load(i), 60), -26, .25)[-1]; return max(0, e[0] - .02), e[0] + s
