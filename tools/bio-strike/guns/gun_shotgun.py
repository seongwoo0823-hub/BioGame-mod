from common import *
Z = .0640; ZT = Z - .0270; TOP = .0845
def shell(P, c=(0, 0, 0), L=.060, tilt=(0, 0, 0), ins='sh'):
    P.add(put(lathe([(0, .0098), (.0009, .0111), (.0020, .0111), (.0024, .0102), (.0170, .0102), (.0174, .0100)], seg=16), c, tilt), 'brass', ins+'b'); P.add(put(lathe([(.0165, .0099), (L-.002, .0098), (L, .0085), (L-.0015, .0060), (L-.003, 0)], seg=16, cap=False), c, tilt), 'case_r', ins+'r')
def build():
    G = {}; B = Part('body'); G['body'] = B
    rc = fil([(-.052, .0620), (-.052, .0420, .008), (-.0400, .0240, .010), (.0000, .0155, .006), (.0700, .0140, .003), (.1480, .0140, .003), (.1540, .0200, .004), (.1540, .0850), (-.0300, .0850, .012), (-.052, .0700, .008)], 4)
    port = box((.0160, .0960, Z+.0035), (.014, .068, .0190)); inner = lathe([(.03, .0128), (.1535, .0128)], (0, 0, Z), seg=18); gate = box((0, .1000, .016), (.0230, .078, .026))
    B.add(prof(rc, .0350, bev=.0030, seg=2, cuts=[port, inner, gate, box((0, .046, .020), (.0084, .028, .03))]), 'steelp')
    B.rail(-.0220, .1500, TOP, 'rcv')
    for s in (-1, 1): B.pin((s*.0160, .0820, .0330), .0036, .0060); B.pin((s*.0160, .0060, .0330), .0036, .0060); B.pin((s*.0160, .0560, .0300), .0022, .0050); B.screw((s*.0175, -.0340, .0560), 'x' if s > 0 else '-x', .0038, kind='slot')
    B.add(cyl((-.0150, .0300, .0230), .0042, .0100, 'x', 14, bev=.0008), 'steel')
    trigger_guard(B, .004, .0780, .0150, m='steel', drop=.0340, w=.0110, t=.0022); pistol(B, .0240, m='wood', mf='steel')
    # 옆 탄띠: 여분 탄 네 발 (왼쪽)
    B.add(box((-.0188, .0880, .0540), (.0026, .0950, .0330), bev=.0010), 'rcv')
    for k in range(4): y = .0540 + k*.0235; B.add(box((-.0300, y, .0540), (.0024, .0190, .0170), bev=.0010), 'rub', 'loop'); [B.add(box((-.0250, y+d, .0540), (.0110, .0020, .0170), bev=.0006), 'rub', 'loops') for d in (-.0112, .0112)]; shell(B, (-.0302+.0000, y, .0200), .0580, (90, 0, 0), 'sad')
    for o in B.objs[-16:]: pass
    Bo = Part('bolt', (0, .095, Z)); Bo.add(lathe([(.056, .0120), (.1290, .0120), (.1305, .0105), (.1400, .0100)], (0, 0, Z), seg=18), 'bare'); Bo.add(box((.0112, .118, Z+.003), (.0030, .020, .0070), bev=.0006), 'steel'); G['bolt'] = Bo
    Ga = Part('gate', (0, .0630, .0165)); Ga.add(prof([(.0630, .0150), (.1370, .0150), (.1370, .0172), (.0630, .0190)], .0215, bev=.0006), 'bare'); G['gate'] = Ga
    G['trigger'] = trigger(.0470, .0190)
    # 펌프 손잡이 (나무)
    P = Part('pump', (0, .290, ZT)); S = []
    for k in range(13): y = .225 + k*.0110; a = .0235 - (.0022 if k % 2 and 1 < k < 11 else 0) - (.0025 if k in (0, 12) else 0); S.append((y, a))
    for (y, a), (y2, a2) in zip(S, S[1:]): pass
    o = lathe([(.222, .0195)] + S + [(.361, .0195)], (0, 0, ZT), seg=22); cut(o, [lathe([(.20, .0150), (.40, .0150)], (0, 0, ZT), seg=18), cyl((0, .29, Z), .0150, .2, 'y', 20), box((0, .29, Z+.008), (.06, .2, .018))]); P.add(o, 'wood')
    for s in (-1, 1): P.add(box((s*.0118, .186, ZT+.0110), (.0030, .090, .0060), bev=.0006), 'steel')
    P.add(tube((0, .2215, ZT), .0172, .0140, .0050, 'y', 18, bev=.0005), 'steel'); P.add(tube((0, .3625, ZT), .0172, .0140, .0050, 'y', 18, bev=.0005), 'steel'); P.empty('sk_grip', (0, .300, ZT-.0230)); G['pump'] = P
    for n, e in (('std', .590),):
        b = Part('br_'+n, (0, .150, Z), .8); b.add(lathe([(.150, .0150), (.178, .0150), (.182, .0128), (e-.110, .0116), (e-.022, .0113), (e-.021, .0106), (e, .0106), (e, .0093), (e-.040, .0093)], (0, 0, Z), seg=22, cap=False), 'steel')
        for k in range(6): b.add(tube((0, e-.0175+k*.0026, Z), .01095, .0100, .0012, 'y', 18), 'steel', 'thr')
        if n != 'short':   # 열 덮개
            h = tube((0, .300, Z+.001), .0168, .0153, .220, 'y', 22); c = [box((0, .30, Z-.013), (.05, .3, .017))]
            for k in range(7):
                for a in (-48, 0, 48): q = slot((0, 0, 0), .018, .0070, .02, 'z'); q.data.transform(Matrix.Translation((0, .2120+k*.0290, Z)) @ Matrix.Rotation(rad(a), 4, 'Y') @ Matrix.Translation((0, 0, .016))); c.append(q)
            b.add(cut(h, c), 'rcv')
        b.empty('sk_muzzle', (0, e, Z)); G['br_'+n] = b
    vary(G['br_std'], Z, .530, .535, .680)
    for n, e in (('std', .440), ('ext', .525)):
        m = Part('mg_'+n, (0, .150, ZT), .8); m.add(lathe([(.150, .0130), (e-.018, .0130), (e-.017, .0142), (e-.004, .0142), (e, .0120), (e, 0)], (0, 0, ZT), seg=20), 'steel')
        for k in range(10): a = 2*PI*k/10; m.add(put(box((0, 0, 0), (.0024, .0110, .0016), bev=.0004), (math.cos(a)*.0142, e-.0105, ZT+math.sin(a)*.0142), (0, -math.degrees(a)+90, 0)), 'steel', 'knl')
        y = e - .034; m.add(profx(sym([(0, Z+.0165), (.0110, Z+.0125, .006), (.0160, Z, .008), (.0120, (Z+ZT)/2, .004), (.0160, ZT, .008), (.0110, ZT-.0125, .006), (0, ZT-.0165)]), y-.007, y+.007, bev=.0008, cuts=[cyl((0, y, Z), .01185, .05, 'y', 20), cyl((0, y, ZT), .0128, .05, 'y', 20)]), 'steel'); m.screw((.0130, y, (Z+ZT)/2), 'x', .0036); G['mg_'+n] = m
    R, F, bs = irons(.0935, -.0080, .0); 
    for o, mm in bs[:2]: B.add(o, mm)
    for o, _ in bs[2:]: bpy.data.objects.remove(o)
    for o in F.objs: bpy.data.objects.remove(o)
    G['iron_r'] = R; f = Part('iron_f', (0, .1430, .0935), 1.2); yf = .1400; h = .0370; zt = .0935
    f.add(prof([(yf-.0100, zt-.003), (yf+.0100, zt-.003), (yf+.0080, zt+.0050, .003), (yf+.0030, zt+h-.0090), (yf-.0030, zt+h-.0090), (yf-.0080, zt+.0050, .003)], .0110, bev=.0010, cuts=[box((0, yf, zt+.0160), (.0050, .03, .014))]), 'rcv'); f.add(lathe([(-.0060, .0013), (.0060, .0013)], (0, yf, zt+h-.0012), seg=10), 'glow'); f.add(box((0, yf, zt+h-.0055), (.0026, .0100, .0080), bev=.0004), 'steel')
    for s in (-1, 1): f.add(box((s*.0062, yf, zt+h-.0040), (.0016, .0090, .0170), (0, s*-10, 0), bev=.0005), 'rcv')
    f.pivot = Vector((0, yf, zt+.002)); G['iron_f'] = f
    Sh = Part('shell', (0, 0, 0)); shell(Sh); G['shell'] = Sh
    B.empty('eject', (.020, .098, Z+.004)); B.empty('load', (0, .0800, .0120)); B.empty('sk_optic', (0, .060, .0935)); B.empty('sk_stock', (0, -.052, .0560)); B.empty('sk_laser', (.0175, .1250, .0450)); return G
TEXT = [('벼락-12', .1230, .0770, .0060, None, 'R'), ('한밭 총포  12번 · 중화 산탄', .0200, .0640, .0027, None, 'R'), ('제 1207-033', .0160, .0560, .0026, None, 'R'), ('벼락-12', -.0060, .0640, .0060, None, 'L'), ('잠금', .0300, .0320, .0023, 'w', 'L')]
LINES = [([(-.030, .0790), (.150, .0790)], .0007, 'B')]
DEFAULT = ['body', 'bolt', 'gate', 'trigger', 'pump', 'br_std', 'mg_std', 'iron_r', 'iron_f']
NOWORLD = ('trigger', 'gate', 'shell')
