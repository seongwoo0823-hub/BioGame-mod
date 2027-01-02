# 구운 결과 → GLB (meshopt + 양자화 + webp). python export.py tcell ... | gear
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np, ctypes as ct, json, struct, io, body
from PIL import Image
OUT = 'C:/Unreal/StrikeBake/out/men/'; DST = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../games/bio-strike/men')) + '/'
LIFT = .022; N = body.NAMES; BI = body.BI
import bpy
MO = ct.CDLL(next(p for d in sys.path for p in [os.path.join(d, 'bpy', 'meshoptimizer.dll')] if os.path.exists(p))); SZ = ct.c_size_t
for f in ('meshopt_encodeVertexBuffer', 'meshopt_encodeVertexBufferBound', 'meshopt_encodeIndexBuffer', 'meshopt_encodeIndexBufferBound', 'meshopt_simplifyWithAttributes', 'meshopt_optimizeVertexFetchRemap'): getattr(MO, f).restype = SZ
MO.meshopt_encodeVertexVersion(0); MO.meshopt_encodeIndexVersion(1)
p_ = lambda a: a.ctypes.data_as(ct.c_void_p)
def encV(a): a = np.ascontiguousarray(a); n, s = a.shape[0], a.dtype.itemsize * a.shape[1]; c = MO.meshopt_encodeVertexBufferBound(SZ(n), SZ(s)); o = np.empty(c, np.uint8); k = MO.meshopt_encodeVertexBuffer(p_(o), SZ(c), p_(a), SZ(n), SZ(s)); return o[:k].tobytes()
def encI(i, nv): i = np.ascontiguousarray(i, np.uint32); c = MO.meshopt_encodeIndexBufferBound(SZ(len(i)), SZ(nv)); o = np.empty(c, np.uint8); k = MO.meshopt_encodeIndexBuffer(p_(o), SZ(c), p_(i), SZ(len(i))); return o[:k].tobytes()
def simplify(idx, P, Nn, UV, target, err=.05):
    A = np.concatenate([Nn * .5, UV * 2.], 1).astype(np.float32); A = np.ascontiguousarray(A); P = np.ascontiguousarray(P, np.float32); w = np.array([.02, .02, .02, .02, .02], np.float32); i = np.ascontiguousarray(idx, np.uint32); o = np.empty_like(i); e = ct.c_float(0)
    k = MO.meshopt_simplifyWithAttributes(p_(o), p_(i), SZ(len(i)), p_(P), SZ(len(P)), SZ(12), p_(A), SZ(20), p_(w), SZ(5), None, SZ(target * 3), ct.c_float(err), ct.c_uint(8 | 32), ct.byref(e)); return o[:k].copy(), e.value
# 체형: 뼈 → (굵기, 길이). 몸·장비에 똑같이 적용
def sh(tor=1., arm=1., leg=1., tl=1., al=1., ll=1., head=1., hip=None, cl=1., hand=1.):
    r = {'hip': (hip or tor, tl), 'spine': (tor, tl), 'chest': (tor, tl), 'neck': (min(tor, 1.03), 1), 'head': (head, head), 'pk': (tor, tl)}
    for s in 'LR':
        for a in ('ua', 'ut', 'la', 'lt'): r[a + s] = (arm, al)
        r['cl' + s] = (tor, cl)
        for a in ('ul', 'll'): r[a + s] = (leg, ll)
        for a in ('ft', 'to'): r[a + s] = (min(leg, 1.04) if leg > 1 else max(leg, .94),) * 2
        for a in ('ha', 't1', 't2', 't3', 'i1', 'i2', 'i3', 'm1', 'm2', 'm3', 'g1', 'g2', 'g3'): r[a + s] = (hand, hand)
    return r
SHAPE = {'tcell': sh(), 'bcell': sh(.90, .88, .93, .95, .93, .94, .96, .95, .90, .93), 'macro': sh(1.11, 1.12, 1.09, 1.03, 1.02, 1.03, 1.02, 1.10, 1.06, 1.05), 'nk': sh(.89, .87, .91, .96, .95, .98, .95, .94, .91, .93), 'dend': sh(.97, .97, .96, .97, .97, .96, .99, .97, .98, .98), 'helix': sh(1.03, 1.0, 1.0, 1.01, 1.02, 1.03, 1.0, 1.05, 1.02, 1.)}
# 실제 사람 비율(키에 대한 손 길이 약 .108, 위팔 약 .16)에 맞춤: 장갑 낀 손은 7% 작게, 위팔은 7% 길게
for _h in SHAPE.values():
    for _n in _h:
        if _n[:-1] in ('ua', 'ut'): _h[_n] = (_h[_n][0], _h[_n][1] * 1.07)
        elif _n[:-1] == 'ha' or (len(_n) == 3 and _n[0] in 'timg' and _n[1].isdigit()): _h[_n] = (_h[_n][0] * .93, _h[_n][1] * .93)
def deform(id, P0):
    S = []
    for i, n in enumerate(N):
        g, l = SHAPE[id][n]; ch = [j for j, p in enumerate(body.PAR) if p == i and not (N[j] == 'pk')]; d = np.array([0, 1., 0]) if n in ('hip', 'spine', 'chest', 'neck', 'head', 'pk') else (P0[ch[0]] - P0[i] if ch and n[:2] not in ('ha',) else P0[i] - P0[body.PAR[i]]); d = d / max(np.linalg.norm(d), 1e-9); S.append(np.eye(3) * g + (l - g) * np.outer(d, d))
    S = np.array(S); Q = np.zeros_like(P0)
    for i, p in enumerate(body.PAR): Q[i] = P0[i] if p < 0 else Q[p] + S[p] @ (P0[i] - P0[p])
    # 발바닥이 땅에 닿게 높이 맞춤
    sole = Q[BI['ftL'], 1] + (S[BI['ftL']] @ (np.array([0, 0., 0]) - [0, P0[BI['ftL'], 1], 0]))[1]; Q[:, 1] -= sole; return S, Q
def skinS(V, W, S, P0, Q): return np.einsum('vn,vnj->vj', W, np.einsum('nij,vnj->vni', S, V[:, None] - P0[None]) + Q[None])
def fixao(M):
    """옷에 파묻혀 새까맣게 구워진 자리는 움직이면 드러나므로, 둘레의 밝기로 메우고 바닥값을 둔다"""
    from scipy.ndimage import gaussian_filter as gf
    M = np.array(M, np.float32); a = M[..., 0]; ok = gf((a > .12).astype(np.float32), 1.) > .95; out = a.copy(); todo = ~ok
    for sg in (4, 10, 24): w = gf(ok.astype(np.float32), sg); f = gf(a * ok, sg) / np.maximum(w, 1e-4); k = todo & (w > .04); out[k] = f[k]; todo &= ~k
    M[..., 0] = np.maximum(out, 0) * .72 + .28; return M
def webp(a, q, size=None):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); im = im.resize((size, size), Image.LANCZOS) if size and size != im.width else im; b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6); return b.getvalue()
srgb = lambda c: np.where(c < .0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - .055)
def grow(t, m):  # 빈 곳은 평균색(압축이 잘 되게)
    return t
class GLB:
    def __init__(s): s.j = {'asset': {'version': '2.0', 'generator': 'bio-strike men'}, 'extensionsUsed': ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'], 'extensionsRequired': ['EXT_meshopt_compression', 'KHR_mesh_quantization', 'EXT_texture_webp'], 'accessors': [], 'bufferViews': [], 'meshes': [], 'nodes': [], 'materials': [], 'textures': [], 'images': [], 'samplers': [{}], 'skins': []}; s.b = bytearray(); s.raw = 0
    def put(s, d): o = len(s.b); s.b += d; s.b += b'\0' * (-len(s.b) % 4); return o
    def view(s, data, **k): s.j['bufferViews'].append({'buffer': 0, 'byteOffset': s.put(data), 'byteLength': len(data), **k}); return len(s.j['bufferViews']) - 1
    def mview(s, enc, count, stride, mode):
        o = s.put(enc); r = s.raw; s.raw += (count * stride + 3) // 4 * 4; v = {'buffer': 1, 'byteOffset': r, 'byteLength': count * stride, 'extensions': {'EXT_meshopt_compression': {'buffer': 0, 'byteOffset': o, 'byteLength': len(enc), 'byteStride': stride, 'mode': mode, 'count': count}}}
        if mode == 'ATTRIBUTES': v['byteStride'] = stride; v['target'] = 34962
        else: v['target'] = 34963
        s.j['bufferViews'].append(v); return len(s.j['bufferViews']) - 1
    def acc(s, v, ctp, count, typ, **k): s.j['accessors'].append({'bufferView': v, 'componentType': ctp, 'count': count, 'type': typ, **k}); return len(s.j['accessors']) - 1
    def attrs(s, P, Nn, UV, J, W):
        lo, hi = P.min(0), P.max(0); off = (lo + hi) / 2; sc = float((hi - lo).max() / 2); q = np.zeros((len(P), 4), np.int16); q[:, :3] = np.round((P - off) / sc * 32767); n = np.zeros((len(P), 4), np.int8); n[:, :3] = np.round(Nn * 127); u = np.round(np.clip(UV, 0, 1) * 65535).astype(np.uint16); c = len(P)
        a = {'POSITION': s.acc(s.mview(encV(q), c, 8, 'ATTRIBUTES'), 5122, c, 'VEC3', normalized=True, min=(q[:, :3].min(0) / 32767).tolist(), max=(q[:, :3].max(0) / 32767).tolist()), 'NORMAL': s.acc(s.mview(encV(n), c, 4, 'ATTRIBUTES'), 5120, c, 'VEC3', normalized=True), 'TEXCOORD_0': s.acc(s.mview(encV(u), c, 4, 'ATTRIBUTES'), 5123, c, 'VEC2', normalized=True), 'JOINTS_0': s.acc(s.mview(encV(J), c, 4, 'ATTRIBUTES'), 5121, c, 'VEC4'), 'WEIGHTS_0': s.acc(s.mview(encV(W), c, 4, 'ATTRIBUTES'), 5121, c, 'VEC4', normalized=True)}; return a, off, sc
    def index(s, i, nv): return s.acc(s.mview(encI(i, nv), len(i), 2, 'TRIANGLES'), 5123, len(i), 'SCALAR')
    def img(s, d): s.j['images'].append({'bufferView': s.view(d), 'mimeType': 'image/webp'}); s.j['textures'].append({'sampler': 0, 'extensions': {'EXT_texture_webp': {'source': len(s.j['images']) - 1}}}); return {'index': len(s.j['textures']) - 1}
    def bones(s, Q): b0 = len(s.j['nodes']); [s.j['nodes'].append({'name': n, 'translation': [float(x) for x in Q[i] - (Q[p] if p >= 0 else 0)], **({'children': [b0 + k for k, pp in enumerate(body.PAR) if pp == i]} if any(pp == i for pp in body.PAR) else {})}) for i, (n, p) in enumerate(zip(N, body.PAR))]; return b0
    def skin(s, Q, off, sc, b0):
        M = np.zeros((len(Q), 4, 4), np.float32); M[:, 0, 0] = M[:, 1, 1] = M[:, 2, 2] = sc; M[:, 3, :3] = off - Q; M[:, 3, 3] = 1; s.j['skins'].append({'joints': list(range(b0, b0 + len(Q))), 'inverseBindMatrices': s.acc(s.view(M.tobytes()), 5126, len(Q), 'MAT4'), 'skeleton': b0}); return len(s.j['skins']) - 1
    def save(s, f):
        s.j['buffers'] = [{'byteLength': len(s.b)}, {'byteLength': s.raw, 'extensions': {'EXT_meshopt_compression': {'fallback': True}}}]; j = json.dumps(s.j, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4); d = struct.pack('<4sII', b'glTF', 2, 28 + len(j) + len(s.b)) + struct.pack('<I4s', len(j), b'JSON') + j + struct.pack('<I4s', len(s.b), b'BIN\0') + bytes(s.b); open(f, 'wb').write(d); return len(d)
def prep(P, T, UV, Nl, W, lod):
    """꼭짓점 합치기 + 최적화 + LOD 색인"""
    key = np.concatenate([T.reshape(-1, 1), np.round(UV.reshape(-1, 2) * 8192), np.round(Nl.reshape(-1, 3) * 24)], 1).astype(np.int64); _, fi, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.ravel(); vi = T.ravel()[fi]; p, u, n, w = P[vi], UV.reshape(-1, 2)[fi], Nl.reshape(-1, 3)[fi], W[vi]; i = inv.astype(np.uint32)
    o = np.empty_like(i); MO.meshopt_optimizeVertexCache(p_(o), p_(i), SZ(len(i)), SZ(len(p))); rm = np.empty(len(p), np.uint32); MO.meshopt_optimizeVertexFetchRemap(p_(rm), p_(o), SZ(len(o)), SZ(len(p))); i = rm[o].astype(np.uint32); od = np.empty(len(p), int); od[rm] = np.arange(len(p)); p, u, n, w = p[od], u[od], n[od], w[od]
    L = [i]; 
    for t in lod: q, e = simplify(i, p, n, u, t); oo = np.empty_like(q); MO.meshopt_optimizeVertexCache(p_(oo), p_(q), SZ(len(q)), SZ(len(p))); L.append(oo); print('   lod', len(q) // 3, 'err', round(e, 4))
    k = np.argsort(-w, 1)[:, :4]; ww = np.take_along_axis(w, k, 1); ww /= ww.sum(1, keepdims=True); q = np.floor(ww * 255 + .5); q[:, 0] += 255 - q.sum(1); k = np.where(q > 0, k, 0); return p, u, n, k.astype(np.uint8), q.astype(np.uint8), L
def man(id, lod=2700):
    b = np.load(OUT + f'b_{id}.npz'); P, T, UV, Nl, cid, W = (b[k] for k in ('P', 'T', 'UV', 'N', 'cid', 'W')); nm = list(b['names']); import suit_mirror as SM
    mk = np.isin(cid, [i for i, n in enumerate(nm) if n in SM.MIRROR]); tk = mk[T[:, 0]]; re = np.full(len(P), -1); re[mk] = np.arange(mk.sum()) + len(P); T2 = re[T[tk]][:, ::-1]; P = np.concatenate([P, P[mk] * [-1, 1, 1]]); W = np.concatenate([W, SM.mirrorW(W[mk])]); T = np.concatenate([T, T2]); UV = np.concatenate([UV, UV[tk][:, ::-1]]); Nl = np.concatenate([Nl, Nl[tk][:, ::-1] * [-1, 1, 1]])
    P0 = SM.rest() + [0, LIFT, 0]; P = P + [0, LIFT, 0]; S, Q = deform(id, P0); k4 = np.sort(W, 1)[:, -4][:, None]; W = np.where(W >= k4, W, 0); W /= W.sum(1, keepdims=True); P = skinS(P, W, S, P0, Q); UV = UV * [1, -1] + [0, 1]; p, u, n, J, w, L = prep(P, T, UV, Nl, W, [lod]); g = GLB(); a, off, sc = g.attrs(p, n, u, J, w); b0 = g.bones(Q); sk = g.skin(Q, off, sc, b0)
    t = np.load(OUT + f't_{id}.npz'); C = srgb(t['C'].astype(float)); Nn = t['N'].astype(float); M = fixao(t['M']); Nn = Nn * 2 - 1; Nn /= np.maximum(np.linalg.norm(Nn, axis=-1, keepdims=True), 1e-6); Nn = Nn * .5 + .5
    g.j['materials'].append({'name': id, 'pbrMetallicRoughness': {'baseColorTexture': g.img(webp(C, 78, 1024)), 'metallicRoughnessTexture': (mr := g.img(webp(M, 76, 1024))), 'metallicFactor': 0}, 'normalTexture': g.img(webp(Nn, 84, 1024)), 'occlusionTexture': mr})
    ch = []
    for l, i in enumerate(L): g.j['meshes'].append({'name': f'lod{l}', 'primitives': [{'attributes': a, 'indices': g.index(i, len(p)), 'material': 0}]}); g.j['nodes'].append({'name': f'lod{l}', 'mesh': l, 'skin': sk}); ch.append(len(g.j['nodes']) - 1)
    g.j['scenes'] = [{'nodes': [b0] + ch[:1], 'extras': {'S': np.round(S, 4).reshape(-1, 9).tolist(), 'height': float(P[:, 1].max()), 'dens': float(b['dens']), 'dq': [off.tolist(), sc]}}]; g.j['scenes'][0]['nodes'] += ch[1:]; g.j['scene'] = 0
    s1 = g.save(DST + id + '.glb'); dq = 0
    while True: # 대원 하나가 890KB 를 넘지 않게 큰 그림의 화질을 맞춘다
        c2, n2 = webp(C, 70 - dq), webp(Nn, 74 - dq); s2, s3 = len(c2), len(n2)
        if s1 + s2 + s3 <= 890 * 1024 or dq >= 30: break
        dq += 5
    open(DST + id + '_c.webp', 'wb').write(c2); open(DST + id + '_n.webp', 'wb').write(n2); print(id, 'verts', len(p), 'tris', [len(i) // 3 for i in L], 'KB', s1 // 1024, s2 // 1024, s3 // 1024, '=', (s1 + s2 + s3) // 1024, 'q-', dq, 'height', round(float(P[:, 1].max()), 3), flush=True)
if __name__ == '__main__':
    for n in sys.argv[1:]: man(n) if n != 'gear' else __import__('gear_export').run()
