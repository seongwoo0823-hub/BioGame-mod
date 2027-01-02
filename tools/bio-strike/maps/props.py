"""CC0 3D 물건 다듬기: gltf → 면 줄이기(hi/lo) + 그림 줄이기 → out/props/<이름>.npz,png
   python props.py 이름[:면수[:그림크기[:lo면수]]] ..."""
import sys, os, math
import numpy as np, bpy
from PIL import Image
from kit import WORK, PROPS
def src(n):
    for t in os.listdir(WORK + '/dl'):
        if os.path.exists(f := f'{WORK}/dl/{t}/mod/{n}/{n}.gltf'): return f
    raise FileNotFoundError(n)
def grab(obs, mats):
    P, N, T, M = [], [], [], []; dg = bpy.context.evaluated_depsgraph_get()
    for o in obs:
        e = o.evaluated_get(dg); m = e.to_mesh(); m.calc_loop_triangles(); W = np.array(o.matrix_world); nt = len(m.loop_triangles); nl = len(m.loops)
        if not nt: continue
        lt = np.zeros(nt * 3, int); m.loop_triangles.foreach_get('loops', lt); mi = np.zeros(nt, int); m.loop_triangles.foreach_get('material_index', mi); vi = np.zeros(nl, int); m.loops.foreach_get('vertex_index', vi); co = np.zeros(len(m.vertices) * 3); m.vertices.foreach_get('co', co); co = co.reshape(-1, 3) @ W[:3, :3].T + W[:3, 3]
        nr = np.zeros(nl * 3, 'f4'); m.corner_normals.foreach_get('vector', nr); nr = nr.reshape(-1, 3) @ np.linalg.inv(W[:3, :3]); uv = np.zeros(nl * 2, 'f4'); m.uv_layers.active.data.foreach_get('uv', uv); uv = uv.reshape(-1, 2)
        P.append(co[vi[lt]]); N.append(nr[lt]); T.append(uv[lt]); ms = np.array([mats.index(s.material) if s.material in mats else 0 for s in o.material_slots] or [0]); M.append(ms[np.minimum(mi, len(ms) - 1)])
    P, N, T, M = (np.concatenate(a) for a in (P, N, T, M)); Y = lambda a: np.stack([a[:, 0], a[:, 2], -a[:, 1]], 1); P, N = Y(P), Y(N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    K = np.concatenate([np.round(P * 2000), np.round(N * 12), np.round(T * 2048), np.repeat(M, 3)[:, None]], 1); _, i, v = np.unique(K, axis=0, return_index=True, return_inverse=True)
    return P[i], N[i], T[i], v.reshape(-1, 3), M
def prep(name, tris=1500, px=256, lo=0, keep=None, out=None):
    bpy.ops.wm.read_factory_settings(use_empty=True); f = src(name); bpy.ops.import_scene.gltf(filepath=f); obs = [o for o in bpy.data.objects if o.type == 'MESH' and (not keep or any(k in o.name for k in keep))]
    mats = [m for m in {s.material: 1 for o in obs for s in o.material_slots if s.material}]; total = sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)
    R = {}
    for sx, n in (('', tris),) + ((('_lo', lo),) if lo else ()):
        for o in obs:
            [o.modifiers.remove(m) for m in list(o.modifiers)]
            if total > n: m = o.modifiers.new('d', 'DECIMATE'); m.ratio = n / total; m.use_collapse_triangulate = True
        bpy.context.view_layer.update(); P, N, T, F, M = grab(obs, mats); R.update({'P' + sx: P, 'N' + sx: N, 'T' + sx: T, 'F' + sx: F, 'M' + sx: M})
    c = (R['P'].min(0) + R['P'].max(0)) / 2; c[1] = R['P'].min(0)[1]; cut = []
    for k in ('P', 'P_lo'):
        if k in R: R[k] = R[k] - c
    nm = out or name; os.makedirs(PROPS, exist_ok=True)
    for i, m in enumerate(mats):
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None); im, al = None, False
        def find(s, d=0):
            if not s.is_linked or d > 6: return None
            n = s.links[0].from_node
            return n.image if n.type == 'TEX_IMAGE' else next((r for q in n.inputs if (r := find(q, d + 1))), None)
        if b: im = find(b.inputs['Base Color']); al = b.inputs['Alpha'].is_linked
        if im: q = Image.open(bpy.path.abspath(im.filepath)) if im.filepath else None; q = q.convert('RGBA' if al else 'RGB')
        else: col = [int(255 * v ** (1 / 2.2)) for v in (b.inputs['Base Color'].default_value[:3] if b else (.5, .5, .5))]; q = Image.new('RGB', (64, 64), tuple(col)); al = False
        q.resize((px, px), Image.LANCZOS).save(f'{PROPS}/{nm}_{i}.png'); cut.append(al)
    for k in ('T', 'T_lo'):
        if k in R: R[k] = R[k].astype('f4')
    np.savez(f'{PROPS}/{nm}.npz', cut=cut, **R); print(nm, '면', total, '→', len(R['F']), len(R.get('F_lo', [])), '재질', len(mats), cut, '크기', np.ptp(R['P'], 0).round(2), flush=True)
if __name__ == '__main__':
    for a in sys.argv[1:]:
        try: q = a.split(':'); prep(q[0], *[int(v) for v in q[1:]])
        except Exception as e: print('실패', a, repr(e))
