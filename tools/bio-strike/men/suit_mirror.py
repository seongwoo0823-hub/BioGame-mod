# 좌우가 같은 부품(왼쪽만 굽고 뒤집어 씀)
import numpy as np, body
MIRROR = ('boot', 'glove')
_r = []
def rest():
    if not _r: _r.append(body.build()[2])
    return _r[0]
def mirrorW(W):
    R = np.zeros_like(W)
    for i, n in enumerate(body.NAMES): R[:, body.BI[n[:-1] + ('R' if n[-1] == 'L' else 'L')] if n[-1] in 'LR' else i] = W[:, i]
    return R
