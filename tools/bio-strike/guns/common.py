"""여러 총이 함께 쓰는 덩어리: 권총 손잡이, 방아쇠, 방아쇠울, 탄, 탄창, 총열, 접이식 가늠쇠"""
from kit import *
def pistol(P, top=.022, m='grip', mf='poly', back=.0, rake=.036):
    """손바닥 높이 가운데가 원점이 되도록 한 손잡이"""
    S = []
    for z, dy, a, b in [(top, .002, .0135, .0235), (top-.014, -.001, .0142, .0222), (.0, -.006, .0150, .0215), (-.022, -.014, .0155, .0222), (-.045, -.022, .0156, .0232), (-.066, -.0295, .0160, .0250), (-.078, -.034, .0168, .0272), (-.084, -.0362, .0160, .0262)]: S.append(((0, dy + back, z), a, b, -8 if z < .01 else 0, 2.9))
    P.add(loft(S, 20), m)
    P.add(loft([((0, -.0362+back, -.0835), .0158, .0258, -8, 2.9), ((0, -.0374+back, -.0885), .0158, .0258, -8, 2.9), ((0, -.0376+back, -.0905), .0140, .024, -8, 2.9)], 20), mf)
    P.add(loft([((0, -.0215+back, top+.004), .0125, .007, 0), ((0, -.0245+back, top-.010), .0130, .008, 20), ((0, -.0270+back, -.002), .0125, .006, 10)], 12), mf)   # 엄지 사이 받침
    for s in (-1, 1): P.screw((s*.0148, -.005+back, top-.006), 'x' if s > 0 else '-x', .0032, 'steel', .0008)
def trigger_guard(P, y0=.010, y1=.078, z=.006, m='rcv', drop=.030, w=.0085, t=.0022):
    """뒤(y0)에서 내려와 앞(y1)으로 오르는 방아쇠울"""
    zb = z - drop; pts = [(y0, z), (y0+.002, zb+.010), (y0+.012, zb), (y1-.016, zb), (y1-.003, zb+.010), (y1, z)]
    q = [pts[0]] + [tuple(a) for a in fil([(y0, z+.001), (y0+.003, zb, .012), (y1-.002, zb, .014), (y1, z+.001)], 6)[1:-1]] + [pts[-1]]
    P.add(sweep([(0, a, b) for a, b in q], [(w/2*1.0, t)]*len(q), 8), m)
def trigger(y=.046, z=.012, m='bare'):
    T = Part('trigger', (0, y, z), 1.0); c = fil([(y-.004, z+.006), (y+.005, z+.006), (y+.0045, z-.003, .006), (y+.0005, z-.010, .01), (y+.0035, z-.0195, .004), (y+.0055, z-.0235), (y+.0025, z-.0245, .002), (y-.0015, z-.017, .008), (y-.0045, z-.006, .01)], 3)
    T.add(prof(c, .0062, bev=.0009), m); return T
def cartridge(L=.057, r=.0048, rb=.0028, lb=.018, seg=12, big=False):
    """탄피+탄두. 뒤가 0, 앞 +Y"""
    a = lathe([(0, r*.86), (.0006, r*1.0), (.0014, r*1.0), (.0018, r*.84), (.0032, r*.84), (.0042, r), (L*.60, r*.96), (L*.68, rb*1.12), (L*.78, rb*1.10)], seg=seg)
    b = lathe([(L*.775, rb*1.0), (L*.86, rb*.98), (L*.94, rb*.66), (L*.985, rb*.30), (L, 0)], seg=seg); return a, b
def put(o, loc=(0, 0, 0), rot=(0, 0, 0)):
    o.data.transform(Matrix.Translation(loc) @ Euler([rad(a) for a in rot]).to_matrix().to_4x4()); return o
def rounds(P, c, n=2, L=.057, r=.0048, rb=.0028, dx=.0035, dz=-.0088, tilt=0, mb='copper'):
    for i in range(n):
        a, b = cartridge(L, r, rb); x = dx if i % 2 == 0 else -dx
        P.add(put(a, (x, c[1]-L/2, c[2]+dz*i), (tilt, 0, 0)), 'brass', 'case'); P.add(put(b, (x, c[1]-L/2, c[2]+dz*i), (tilt, 0, 0)), mb, 'bul')
def magazine(name, piv, L, w, d, curve, L_r, r, rb, m='magp', ribs=4, pull=False, n=10, floor='poly', wind=True):
    """piv: 탄창 입구 가운데(위). L 길이, w 두께(x), d 앞뒤 폭, curve 앞으로 휘는 정도(m)"""
    P = Part(name, piv, .9); x0, y0, z0 = piv
    def at(t): return y0 + curve * t * t, z0 - L * t
    F, B = [], []
    for i in range(n + 1):
        t = i / n; y, z = at(t); sl = math.atan2(2*curve*t, L); F.append((y + d/2*math.cos(sl), z + d/2*math.sin(sl))); B.append((y - d/2*math.cos(sl), z - d/2*math.sin(sl)))
    P.add(prof(F + B[::-1], w, bev=.0022, seg=2), m)
    for s in (-1, 1):   # 옆면 세로 홈과 가로 골
        for k in range(ribs):
            t = .50 + k * (.40 / max(ribs-1, 1)); y, z = at(t); sl = math.degrees(math.atan2(2*curve*t, L)); P.add(box((s*(w/2), y, z), (.0016, d*.74, .0042), (sl, 0, 0), bev=.0007), m, 'rib')
        q0, q1 = at(.16), at(.40); P.add(box((s*(w/2), (q0[0]+q1[0])/2 + d*.17, (q0[1]+q1[1])/2), (.0011, .0042, abs(q1[1]-q0[1])), (math.degrees(math.atan2(q1[0]-q0[0], q0[1]-q1[1])), 0, 0), bev=.0004), m)
    y, z = at(1.0); sl = math.degrees(math.atan2(2*curve, L))
    P.add(put(box((0, 0, 0), (w+.0050, d+.0085, .0085), bev=.0020, seg=2), (x0, y+.0005, z-.0020), (sl, 0, 0)), floor)
    P.add(put(box((0, 0, 0), (w+.0015, d+.0040, .0060), bev=.0012), (x0, y+.0008, z-.0080), (sl, 0, 0)), floor)
    if pull:
        a = [(0, y-.012, z-.008), (0, y-.013, z-.021), (0, y-.007, z-.029), (0, y+.009, z-.030), (0, y+.015, z-.022), (0, y+.014, z-.008)]; P.add(sweep(a, [(.0065, .0016)]*6, 8), 'rub')
    for s in (-1, 1): P.add(box((s*(w/2-.0016), y0-.004, z0+.0025), (.0022, d*.62, .0060), (0, s*-16, 0), bev=.0005), m)   # 탄 잡는 입술
    P.add(box((0, y0-d/2+.0016, z0+.002), (w*.9, .0030, .008), bev=.0006), m)
    rounds(P, (0, y0+.0005, z0+.0030), 2, L_r, r, rb, dx=.0026, dz=-.0062); return P
def drum(name, piv, L, w, d, R, L_r, r, rb, m='magp'):
    """목 + 둥근 통"""
    P = Part(name, piv, .8); x0, y0, z0 = piv; zc = z0 - L - R*.80; yc = y0 + .004
    P.add(prof([(y0-d/2, z0), (y0+d/2, z0), (y0+d/2+.002, z0-L-.02), (y0-d/2+.002, z0-L-.02)], w, bev=.002, seg=2), m)
    W = .046; P.add(lathe([(-W/2, R*.80), (-W/2+.002, R*.93), (-W/2+.006, R), (W/2-.006, R), (W/2-.002, R*.93), (W/2, R*.80)], (0, yc, zc), 'x', 36), m)
    for s in (-1, 1):
        P.add(lathe([(0, R*.72), (.0022, R*.70), (.0022, R*.30), (.0008, R*.27), (.0008, 0)], (s*W/2, yc, zc), 'x' if s > 0 else '-x', 28, cap=False), m)
        for k in range(8): a = k*PI/4; P.add(put(box((0, 0, 0), (.0016, .0045, R*.30), bev=.0006), (s*(W/2+.0024), yc+math.sin(a)*R*.52, zc+math.cos(a)*R*.52), (-math.degrees(a), 0, 0)), m, 'drib')
        P.screw((s*(W/2+.0008), yc, zc), 'x' if s > 0 else '-x', .006, 'steel', .002)
    for k in range(3): a = PI*.25 + k*PI/4; P.add(put(box((0, 0, 0), (W*.9, .006, .003), bev=.001), (0, yc+math.sin(a+PI/2)*R, zc+math.cos(a+PI/2)*R), (-math.degrees(a+PI/2), 0, 0)), m, 'dbar')
    for s in (-1, 1): P.add(box((s*(w/2-.0016), y0-.004, z0+.0025), (.0022, d*.62, .0060), (0, s*-16, 0), bev=.0005), m)
    rounds(P, (0, y0+.0005, z0+.0030), 2, L_r, r, rb, dx=.0026, dz=-.0062); return P
def irons(z, yr, yf, h=.037, m='rcv'):
    """접이식 가늠쇠 (z = 레일 윗면). 세운 모양으로 만들고 회전 중심은 밑동. 조준선 높이 z+h"""
    R = Part('iron_r', (0, yr, z+.006), 1.2); F = Part('iron_f', (0, yf, z+.006), 1.2); Bs = []
    for y in (yr, yf):
        b = prof([(y-.011, z-.004), (y+.011, z-.004), (y+.011, z+.005, .002), (y+.004, z+.0095, .003), (y-.004, z+.0095, .003), (y-.011, z+.005, .002)], .0265, bev=.0008, cuts=[box((0, y, z+.0075), (.0135, .030, .0115))]); Bs.append((b, m)); Bs.append((screw_mesh((.0132, y, z+.001), 'x', .0042, .002, 'slot'), 'steel'))
    # 뒤: 구멍 가늠자
    o = tube((0, yr, z+h), .0062, .0020, .0036, 'y', 18, bev=.0006); R.add(o, m)
    R.add(prof([(yr-.0026, z+.002), (yr+.0026, z+.002), (yr+.0022, z+h-.0055), (yr-.0022, z+h-.0055)], .0125, bev=.0007, cuts=[box((0, yr, z+.018), (.0062, .02, .010))]), m); R.pin((0, yr, z+.006), .0020, .0135)
    for s in (-1, 1): R.add(prof([(yr-.0022, z+h-.010), (yr+.0022, z+h-.010), (yr+.0018, z+h+.006, .001), (yr-.0018, z+h+.006, .001)], .0022, x=s*.0086, bev=.0004), m); R.add(box((s*.0070, yr, z+h-.008), (.005, .0044, .0034)), m)
    # 앞: 가늠쇠 기둥과 보호 날개
    F.add(prof([(yf-.0028, z+.002), (yf+.0028, z+.002), (yf+.0025, z+h-.012), (yf-.0025, z+h-.012)], .0125, bev=.0007, cuts=[box((0, yf, z+.016), (.0062, .02, .009))]), m); F.pin((0, yf, z+.006), .0020, .0135)
    F.add(cyl((0, yf, z+h-.0068), .0010, .0136, 'z', 8, r2=.0009), 'steel'); F.add(cyl((0, yf, z+h-.0115), .0026, .002, 'z', 10), 'steel')
    for s in (-1, 1): F.add(sweep([(s*.0045, yf, z+h-.0135), (s*.0092, yf, z+h-.008), (s*.0098, yf, z+h), (s*.0078, yf, z+h+.0068)], [(.0024, .0012)]*4, 8), m)
    R.empty('sight', (0, yr, z+h)); return R, F, Bs
def barrel(name, pts, y0, z, mz, m='steel', gas=None, seg=20, flute=0):
    P = Part(name, (0, y0, z), .8); o = lathe([(a - 0, b) for a, b in pts], (0, 0, z), seg=seg)
    if flute:
        c = []; ya = flute[0]; yb = flute[1]; n = flute[2]; rr = flute[3]
        for k in range(n): a = 2*PI*k/n; c.append(lathe([(ya, 0), (ya+.008, .0024), (yb-.008, .0024), (yb, 0)], (math.cos(a)*rr, 0, z+math.sin(a)*rr), seg=8))
        cut(o, c)
    P.add(o, m); P.add(tube((0, mz-.0035, z), .0056, .0036, .007, 'y', 16), 'bare')
    for k in range(6): P.add(tube((0, mz-.0165+k*.0019, z), .00655, .0054, .0009, 'y', 16), m, 'thr')
    if gas: y = gas; P.add(profx(sym([(0, z+.019), (.006, z+.019, .002), (.0095, z+.012, .003), (.0125, z+.004, .004), (.0125, z-.006, .006), (.006, z-.0125, .004)]), y-.011, y+.011, bev=.0008), m); P.pin((0, y-.005, z-.008), .0016, .022); P.pin((0, y+.005, z-.008), .0016, .022); P.add(cyl((0, (y+.17)/2, z+.0145), .0032, y-.17, 'y', 10), m)
    P.empty('sk_muzzle', (0, mz, z)); return P
def vary(P, z, cutat, short, long):
    """총열 길이 바꾸기: cut 보다 앞의 점을 실행 때 앞뒤로 민다"""
    P.empty('cut', (0, cutat, z)); P.empty('len_short', (0, short, z)); P.empty('len_long', (0, long, z))
