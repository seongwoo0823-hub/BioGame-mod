# 장비 → men/gear.glb : 부품마다 <이름>__0, __1(먼 거리). 표준 몸 좌표, 크기 맞춤은 게임이 함. 팔 표찰은 옷 종류마다 따로 (patch_x@shirt)
import numpy as np, json, body, suit_mirror as SM
from export import *
from PIL import ImageDraw
SUITS = ('shirt', 'field', 'hazt', 'smock'); PATCH = ('hawk', 'shield', 'cell', 'wave')
def patch_png(k, n=256):
    """직접 그린 가상 부대 표찰(색 그림, 높이 그림)"""
    s = n * 3; im = Image.new('RGB', (s, s), '#2a2c2e'); d = ImageDraw.Draw(im); c = s / 2; p = lambda L: [(c + x * c, c - y * c) for x, y in L]; ln = lambda L, w, f: d.line(p(L), fill=f, width=int(w * c), joint='curve')
    bg, fg, ac = dict(hawk=('#3a3f36', '#b9b4a2', '#7d3b2c'), shield=('#2c3640', '#b4bac0', '#b08a3a'), cell=('#3f3a30', '#a9b08a', '#6f8a4a'), wave=('#262d33', '#9fb0b6', '#3f7f8c'))[k]; R = .93; d.rounded_rectangle([c - R * c, c - R * c, c + R * c, c + R * c], .22 * c, fill=bg, outline=fg, width=int(.05 * c))
    if k == 'hawk':
        for m in (1, -1): d.polygon(p([(0, -.05), (m * .30, .28), (m * .72, .46), (m * .64, .22), (m * .70, .14), (m * .50, .04), (m * .52, -.06), (m * .30, -.12), (m * .12, -.34)]), fill=fg)
        d.polygon(p([(-.14, .0), (-.10, .36), (0, .48), (.13, .40), (.20, .30), (.10, .28), (.14, .0), (.09, -.46), (0, -.62), (-.09, -.46)]), fill=fg); d.ellipse(p([(.0, .40), (.05, .35)]), fill=bg); ln([(-.6, -.55), (.6, -.55)], .05, ac)
    if k == 'shield':
        q = [(0, .70), (.55, .50), (.50, -.10), (.30, -.45), (0, -.70), (-.30, -.45), (-.50, -.10), (-.55, .50)]; d.polygon(p(q), fill=fg); d.polygon(p([(x * .84, y * .84) for x, y in q]), fill=bg); d.rectangle([c - .09 * c, c - .40 * c, c + .09 * c, c + .36 * c], fill=ac); d.rectangle([c - .32 * c, c - .18 * c, c + .32 * c, c + .0 * c], fill=ac)
    if k == 'cell':
        for i in range(6): a = i * np.pi / 3; x, y = .46 * np.cos(a), .46 * np.sin(a); ln([(x * .45, y * .45), (x * .9, y * .9)], .06, fg); d.ellipse([c + (x - .17) * c, c + (y - .17) * c, c + (x + .17) * c, c + (y + .17) * c], outline=fg, width=int(.06 * c), fill=ac)
        d.ellipse([c - .22 * c, c - .22 * c, c + .22 * c, c + .22 * c], fill=fg)
    if k == 'wave':
        for j, col in ((.38, fg), (.12, ac), (-.14, fg), (-.40, ac)): ln([(x, j + .10 * np.sin(x * 7 + j * 4) * (1 - abs(x) * .6)) for x in np.linspace(-.68, .68, 60)], .085, col)
    return np.asarray(im.resize((n, n), Image.LANCZOS), float) / 255
def sleeve(suit, s):
    """소매 겉면을 따라 붙는 작은 판 (5x4)"""
    import suit as S0, kit as K; J = S0.load(suit); P = S0.P; BI = S0.BI; a, e = P[BI['uaL']] * [s, 1, 1], P[BI['laL']] * [s, 1, 1]; L = body.adj(len(J['V']), J['F'].tolist()); S = K.Surf(body.smooth(J['V'], L, 6), J['F'].tolist()); S.W = J['W']; u = K.nz(a - e); arm = S0.limb(S, J['V'], lambda v: (v - a) @ -u > -.03 and v[0] * s > .14); k = dict(off=.0) 
    o = a * .80 + e * .20; n = K.nz(np.array([s, .30, .10])); n = K.nz(n - u * (n @ u)); r = np.cross(u, n); V, UV = [], []
    for j, y in enumerate(np.linspace(-1, 1, 4)):
        for i, x in enumerate(np.linspace(-1, 1, 5)):
            b = x * .030 / .062; d = np.cos(b) * n + np.sin(b) * r; q = o + u * y * .030; h = arm.ray(q + d * .3, -d); h = h or (arm.near(q + d * .06)[:2]); V.append(h[0] + d * .0035); UV.append(((x + 1) / 2, (1 - y) / 2))
    V = np.array(V); V = V * .5 + .5 * np.array([V[max(0, i - 1)] * .5 + V[min(19, i + 1)] * .5 if 0 < i % 5 < 4 else V[i] for i in range(20)]); F = [[j * 5 + i, j * 5 + i + 1, (j + 1) * 5 + i + 1] for j in range(3) for i in range(4)] + [[j * 5 + i, (j + 1) * 5 + i + 1, (j + 1) * 5 + i] for j in range(3) for i in range(4)]; F = np.array(F); N_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); F = F if (N_ @ n).mean() > 0 else F[:, ::-1]; f = S0.xfer(arm, J['W']); W = f(V); nn = np.zeros_like(V); [np.add.at(nn, F[:, k], np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])) for k in range(3)]; return V, F, np.array(UV), K.nz(nn), W
def run(res=1536):
    import gear as G
    b = np.load(OUT + 'b_gear.npz'); P, T, UV, Nl, cid, W = (b[k] for k in ('P', 'T', 'UV', 'N', 'cid', 'W')); tags = [str(t) for t in b['tags']]; t = np.load(OUT + 't_gear.npz'); C = srgb(t['C'].astype(float)); Nn = t['N'].astype(float); M = fixao(t['M']); Nn = Nn * 2 - 1; Nn /= np.maximum(np.linalg.norm(Nn, axis=-1, keepdims=True), 1e-6); Nn = Nn * .5 + .5
    # 그림 아래 띠에 표찰 4장을 넣음: 원래 그림은 위쪽 15/16 로 줄임
    n = C.shape[0]; h = n // 16; sq = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((n, n - h), Image.LANCZOS), float) / 255; C, Nn, M = (np.concatenate([sq(a), np.zeros((h, n, 3))]) for a in (C, Nn, M)); Nn[n - h:] = [.5, .5, 1]; M[n - h:] = [1, .88, 0]; ks = (1 - 1 / 16); UV = UV * [1, -1] + [0, 1]; UV[..., 1] *= ks; slot = {}
    for i, k in enumerate(PATCH):
        q = patch_png(k, h); x0 = i * (h + 8); rng = np.random.default_rng(i); w = np.sin(np.arange(h) * np.pi / 2)[:, None] * .04; C[n - h:, x0:x0 + h] = q * (.92 + w[..., None] + rng.normal(size=(h, h, 1)) * .03); g = q.mean(-1); gx, gy = np.gradient(g, axis=1) * 1.6, np.gradient(g, axis=0) * 1.6; v = np.stack([-gx, gy, np.ones_like(g)], -1); v /= np.linalg.norm(v, axis=-1, keepdims=True); Nn[n - h:, x0:x0 + h] = v * .5 + .5; slot[k] = (x0 / n, 1 - h / n, h / n)
    P0 = SM.rest() + [0, LIFT, 0]; g = GLB(); b0 = g.bones(P0); g.j['materials'].append({'name': 'gear', 'pbrMetallicRoughness': {'baseColorTexture': g.img(webp(C, 76, res)), 'metallicRoughnessTexture': (mr := g.img(webp(M, 74, res))), 'metallicFactor': 0}, 'normalTexture': g.img(webp(Nn, 80, res)), 'occlusionTexture': mr}); dq, tint, arm, ch = {}, {}, {}, []
    def part(name, P, T, UV, Nl, W, tn=''):
        k4 = np.sort(W, 1)[:, -4][:, None]; W = np.where(W >= k4, W, 0); W = W / W.sum(1, keepdims=True); p, u, nn, J, w, L = prep(P + [0, LIFT, 0], T, UV, Nl, W, [max(60, len(T) // 4)]); a, off, sc = g.attrs(p, nn, u, J, w); sk = g.skin(P0, off, sc, b0); dq[name] = [off.tolist(), sc]; tint[name] = tn
        if name in G.MIR: arm[name] = np.round(G.armh(p - [0, LIFT, 0]) * 1e4).astype(int).tolist()
        for l, i in enumerate(L): g.j['meshes'].append({'name': f'{name}__{l}', 'primitives': [{'attributes': a, 'indices': g.index(i, len(p)), 'material': 0}]}); g.j['nodes'].append({'name': f'{name}__{l}', 'mesh': len(g.j['meshes']) - 1, 'skin': sk}); ch.append(len(g.j['nodes']) - 1)
        return len(L[0]) // 3
    tris = {}
    for tg in dict.fromkeys(tags):
        m = np.isin(cid, [i for i, x in enumerate(tags) if x == tg]); tk = m[T[:, 0]]; re = np.full(len(P), -1); re[m] = np.arange(m.sum()); p, tt, uv, nl, w = P[m], re[T[tk]], UV[tk], Nl[tk], W[m]
        if tg in G.MIR: k = len(p); p = np.concatenate([p, p * [-1, 1, 1]]); w = np.concatenate([w, SM.mirrorW(w)]); tt = np.concatenate([tt, tt[:, ::-1] + k]); uv = np.concatenate([uv, uv[:, ::-1]]); nl = np.concatenate([nl, nl[:, ::-1] * [-1, 1, 1]])
        tris[tg] = part(tg, p, tt, uv, nl, w)
    SL = {s: [sleeve(s, 1), sleeve(s, -1)] for s in SUITS}
    for k in PATCH:
        x0, y0, sz = slot[k]
        for s in SUITS: A_, B_ = SL[s]; part(f'patch_{k}@{s}', np.concatenate([A_[0], B_[0]]), np.concatenate([A_[1], B_[1] + 20]), np.concatenate([A_[2][A_[1]], B_[2][B_[1]]]) * sz + [x0, y0], np.concatenate([A_[3][A_[1]], B_[3][B_[1]]]), np.concatenate([A_[4], B_[4]]), 'none')
    g.j['scenes'] = [{'nodes': [b0] + ch, 'extras': {'dq': dq, 'tint': tint, 'arm': arm}}]; g.j['scene'] = 0; s1 = g.save(DST + 'gear.glb'); s2 = open(DST + 'gear_c.webp', 'wb').write(webp(C, 72)); s3 = open(DST + 'gear_n.webp', 'wb').write(webp(Nn, 74)); print('gear', tris, 'KB', s1 // 1024, s2 // 1024, s3 // 1024)
if __name__ == '__main__': run()
