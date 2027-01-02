"""떠 있는 것 찾기: 충돌 상자마다 밑면 바로 아래(12cm 안)에 받치는 상자·경사·땅이 있거나, 옆·위로 닿은 것(벽걸이·매달린 것)이 있는지.  python floatchk.py ruin ward rail"""
import sys, json, numpy as np
for m in sys.argv[1:]:
    J = json.load(open(f'C:/Dev/test-mod/games/bio-strike/maps/{m}.json', encoding='utf8')); B = np.array([b[:6] for b in J['boxes']], float); lo = np.stack([B[:, 0] - B[:, 3] / 2, B[:, 1], B[:, 2] - B[:, 5] / 2], 1); hi = lo + B[:, 3:6]
    n = len(B); ok = lo[:, 1] < .2; e = .12
    for r in J['ramps']: ok |= (abs(B[:, 0] - r[0]) < r[3] / 2) & (abs(B[:, 2] - r[2]) < r[5] / 2)
    T = [np.nonzero(np.all((lo < hi[i] + e) & (hi > lo[i] - e), 1))[0] for i in range(n)]
    for _ in range(60):   # 땅에서부터 닿은 것끼리 이어 나감
        k = ok.copy()
        for i in np.nonzero(~ok)[0]: k[i] = ok[T[i]].any()
        if (k == ok).all(): break
        ok = k
    # 이어졌어도 가운데 밑이 빈 작은 물건(바닥 구멍 위의 가구)
    hole = [i for i in np.nonzero(ok)[0] if lo[i, 1] > 1 and min(B[i, 3:6]) < 1.2 and max(B[i, 3], B[i, 5]) < 3 and not np.any((abs(hi[:, 1] - lo[i, 1]) < e) & (lo[:, 0] < hi[i, 0]) & (hi[:, 0] > lo[i, 0]) & (lo[:, 2] < hi[i, 2]) & (hi[:, 2] > lo[i, 2])) and B[i, 4] < 1.3]
    print('==', m, '상자', n, '떠 있음', int((~ok).sum())); [print('  뜬 것', np.round(B[i], 2).tolist()) for i in np.nonzero(~ok)[0][:14]]; print('  밑이 빈 작은 것', len(hole)); [print('   ', np.round(B[i], 2).tolist()) for i in hole[:22]]
