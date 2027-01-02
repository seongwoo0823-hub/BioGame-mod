"""GLB 줄이기: 압축 없이 내보낸 GLB → 정수 좌표(KHR_mesh_quantization) + EXT_meshopt_compression.
사용(bpy 가 깔린 파이썬): python pack.py in.glb out.glb [pos=12] [uv=12]   또는 pack(in, out)
뼈대가 있는 메시는 inverseBindMatrices 에, 나머지는 사이에 넣은 노드에 배율을 넣는다. 그림·애니메이션은 그대로 둔다."""
import json, struct, sys, ctypes, os
import numpy as np
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}
_L = None
def lib():
    global _L
    if _L: return _L
    import bpy; r = bpy.utils.resource_path('LOCAL'); r = os.path.dirname(r); p = next(os.path.join(d, f) for d in (r, r + '/blender.shared', r + '/lib') if os.path.isdir(d) for f in os.listdir(d) if 'meshopt_bridge' in f)
    L = ctypes.CDLL(p); S = ctypes.c_size_t; V = ctypes.c_void_p
    for n, a, rt in (('encodeIndexVersion', [ctypes.c_int], None), ('encodeVertexVersion', [ctypes.c_int], None), ('encodeIndexBufferBound', [S, S], S), ('encodeIndexBuffer', [V, S, V, S], S), ('encodeVertexBufferBound', [S, S], S), ('encodeVertexBuffer', [V, S, V, S, S], S)): f = getattr(L, n); f.argtypes = a; f.restype = rt
    L.encodeIndexVersion(1); L.encodeVertexVersion(0); _L = L; return L
def enc_v(a):
    a = np.ascontiguousarray(a); n, st = a.shape[0], a.itemsize * a.shape[1]; L = lib(); B = L.encodeVertexBufferBound(n, st); b = (ctypes.c_ubyte * B)(); w = L.encodeVertexBuffer(b, B, a.ctypes.data, n, st); return bytes(b[:w]), n, st
def enc_i(i, nv):
    i = np.ascontiguousarray(i, np.uint32); L = lib(); B = L.encodeIndexBufferBound(len(i), nv); b = (ctypes.c_ubyte * B)(); w = L.encodeIndexBuffer(b, B, i.ctypes.data, len(i)); return bytes(b[:w])
def pack(src, dst, pos=12, uvb=12):
    d = open(src, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20+n]); BIN = d[28+n:]; out = bytearray(); views = []; fake = [0]
    def raw(k):
        A = J['accessors'][k]; v = J['bufferViews'][A['bufferView']]; t = CT[A['componentType']]; c = NC[A['type']]; o = v.get('byteOffset', 0) + A.get('byteOffset', 0); s = v.get('byteStride', 0); z = np.dtype(t).itemsize * c
        if s and s != z: return np.stack([np.frombuffer(BIN, t, c, o + s*i) for i in range(A['count'])])
        return np.frombuffer(BIN, t, A['count'] * c, o).reshape(-1, c)
    def plain(b):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}); out.extend(b); return len(views) - 1
    def comp(b, cnt, st, mode, target):
        while len(out) % 4: out.append(0)
        fo = fake[0]; fake[0] += (cnt*st + 3) & ~3; v = {'buffer': 1, 'byteOffset': fo, 'byteLength': cnt*st, 'target': target, 'extensions': {'EXT_meshopt_compression': {'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b), 'byteStride': st, 'count': cnt, 'mode': mode}}}
        if mode == 'ATTRIBUTES': v['byteStride'] = st
        views.append(v); out.extend(b); return len(views) - 1
    acc = []; done = {}
    def acc_plain(k):
        if k in done: return done[k]
        A = dict(J['accessors'][k]); A.pop('byteOffset', None); A['bufferView'] = plain(raw(k).tobytes()); acc.append(A); done[k] = len(acc) - 1; return done[k]
    # 메시마다 배율. 같은 뼈대를 쓰는 메시는 함께
    Q = {}; skin_of = {}
    for nd in J['nodes']:
        if 'mesh' in nd and 'skin' in nd: skin_of[nd['mesh']] = nd['skin']
    grp = {}
    for m in range(len(J.get('meshes', []))): grp.setdefault(('s', skin_of[m]) if m in skin_of else ('m', m), []).append(m)
    for g, ms in grp.items():
        P = np.concatenate([raw(p['attributes']['POSITION']) for m in ms for p in J['meshes'][m]['primitives']]); lo, hi = P.min(0), P.max(0); c = (lo + hi) / 2; s = float(max((hi - lo).max() / 2, 1e-6)) / (2**(pos-1) - 1)
        for m in ms: Q[m] = (c, s)
    for m, M in enumerate(J.get('meshes', [])):
        c, s = Q[m]
        for p in M['primitives']:
            idx = raw(p['indices']).ravel().astype(np.uint32); A = {k: raw(v) for k, v in p['attributes'].items()}; nv = len(A['POSITION'])
            first = np.full(nv, len(idx)); np.minimum.at(first, idx, np.arange(len(idx))); order = np.argsort(first, kind='stable'); order = order[:int((first < len(idx)).sum())]; re = np.zeros(nv, np.uint32); re[order] = np.arange(len(order)); idx = re[idx]; nv = len(order)
            b = enc_i(idx, nv); st = 2 if nv < 65536 else 4; acc.append({'bufferView': comp(b, len(idx), st, 'TRIANGLES', 34963), 'componentType': 5123 if st == 2 else 5125, 'count': len(idx), 'type': 'SCALAR'}); p['indices'] = len(acc) - 1; na = {}
            for k, a in A.items():
                a = a[order].astype(np.float64) if a.dtype == np.float32 else a[order]; e = {}
                if k == 'POSITION': q = np.round((a - c) / s).astype(np.int16); e = {'min': q.min(0).tolist(), 'max': q.max(0).tolist()}; z = np.zeros((nv, 4), np.int16); z[:, :3] = q; t, ty = 5122, 'VEC3'
                elif k in ('NORMAL', 'TANGENT'): w = a.shape[1]; z = np.zeros((nv, 4), np.int8); z[:, :w] = np.round(np.clip(a, -1, 1) * 63) * 2; t, ty = 5120, f'VEC{w}'; e = {'normalized': True}
                elif k.startswith('TEXCOORD') and a.min() >= -1e-4 and a.max() <= 1.0001: f = 2**(16 - uvb); z = np.minimum(np.round(np.clip(a, 0, 1) * 65535 / f) * f, 65535).astype(np.uint16); t, ty = 5123, 'VEC2'; e = {'normalized': True}
                elif k.startswith('WEIGHTS'):
                    w = a if a.dtype == np.float64 else a / np.iinfo(a.dtype).max; w = w / np.maximum(w.sum(1, keepdims=True), 1e-9); z = np.floor(w * 255).astype(np.int32); r = 255 - z.sum(1); z[np.arange(nv), w.argmax(1)] += r; z = z.astype(np.uint8); t, ty = 5121, 'VEC4'; e = {'normalized': True}
                elif k.startswith('JOINTS') and a.max() < 256: z = a.astype(np.uint8); t, ty = 5121, 'VEC4'
                elif k.startswith('COLOR'): w = a if a.dtype == np.float64 else a / np.iinfo(a.dtype).max; z = np.full((nv, 4), 255, np.uint8); z[:, :w.shape[1]] = np.round(np.clip(w, 0, 1) * 255); t, ty = 5121, 'VEC4'; e = {'normalized': True}
                else: z = np.ascontiguousarray(a.astype(np.float32)); t, ty = 5126, f'VEC{a.shape[1]}'
                b, cnt, stv = enc_v(z); acc.append({'bufferView': comp(b, cnt, stv, 'ATTRIBUTES', 34962), 'componentType': t, 'count': cnt, 'type': ty, **e}); na[k] = len(acc) - 1
            p['attributes'] = na; p.pop('targets', None)
    for k, sk in enumerate(J.get('skins', [])):
        ms = [m for m, s in skin_of.items() if s == k]
        if ms and 'inverseBindMatrices' in sk:
            c, s = Q[ms[0]]; D = np.diag([s, s, s, 1.]); D[:3, 3] = c; I = raw(sk['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1); R = (I @ D).transpose(0, 2, 1).astype(np.float32); acc.append({'bufferView': plain(R.tobytes()), 'componentType': 5126, 'count': len(R), 'type': 'MAT4'}); sk['inverseBindMatrices'] = len(acc) - 1
        elif 'inverseBindMatrices' in sk: sk['inverseBindMatrices'] = acc_plain(sk['inverseBindMatrices'])
    for a in J.get('animations', []):
        for s in a['samplers']: s['input'] = acc_plain(s['input']); s['output'] = acc_plain(s['output'])
    for nd in list(J['nodes']):
        if 'mesh' in nd and 'skin' not in nd:
            c, s = Q[nd['mesh']]; J['nodes'].append({'mesh': nd.pop('mesh'), 'name': nd.get('name', '') + '_q', 'translation': [float(x) for x in c], 'scale': [s]*3}); nd.setdefault('children', []).append(len(J['nodes']) - 1)
    for im in J.get('images', []):
        if 'bufferView' in im: v = J['bufferViews'][im['bufferView']]; o = v.get('byteOffset', 0); im['bufferView'] = plain(BIN[o:o+v['byteLength']])
    J['accessors'] = acc; J['bufferViews'] = views; ex = set(J.get('extensionsUsed', [])) | {'EXT_meshopt_compression', 'KHR_mesh_quantization'}; J['extensionsUsed'] = sorted(ex); J['extensionsRequired'] = sorted(set(J.get('extensionsRequired', [])) | {'EXT_meshopt_compression', 'KHR_mesh_quantization'})
    while len(out) % 4: out.append(0)
    J['buffers'] = [{'byteLength': len(out)}, {'byteLength': max(fake[0], 4), 'extensions': {'EXT_meshopt_compression': {'fallback': True}}}]
    j = json.dumps(J, separators=(',', ':'), ensure_ascii=False).encode(); j += b' ' * (-len(j) % 4)
    with open(dst, 'wb') as f: f.write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(out)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(out), 0x004E4942) + out)
    return os.path.getsize(dst)
if __name__ == '__main__':
    k = dict(a.split('=') for a in sys.argv[3:]); print(os.path.getsize(sys.argv[1]) // 1024, 'KB →', pack(sys.argv[1], sys.argv[2], int(k.get('pos', 12)), int(k.get('uv', 12))) // 1024, 'KB')
