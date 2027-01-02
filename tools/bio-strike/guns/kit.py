"""총 모형 도구상자 (bpy). 좌표: X 오른쪽, Y 총구 앞, Z 위, 단위 m. 원점 = 권총 손잡이.
기본 도형을 만들어 Part 에 모으고, 같은 모양(레일 이빨·나사)은 무늬 자리를 함께 쓴다."""
import bpy, bmesh, math
from mathutils import Vector, Matrix, Euler
PI = math.pi
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global _iid; _iid = {}
_iid = {}
def rad(a): return math.radians(a)
def mat(name):
    m = bpy.data.materials.get(name)
    return m or bpy.data.materials.new(name)
def _obj(bm, name='p'):
    me = bpy.data.meshes.new(name); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); return o
def _bake_mods(o):
    dg = bpy.context.evaluated_depsgraph_get(); dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old = o.data; o.modifiers.clear(); o.data = me; bpy.data.meshes.remove(old); return o
def bevel(o, w, seg=1, ang=32):
    if w > 0:
        m = o.modifiers.new('b', 'BEVEL'); m.width = w; m.segments = seg; m.limit_method = 'ANGLE'; m.angle_limit = rad(ang); m.use_clamp_overlap = True; m.miter_outer = 'MITER_ARC' if seg > 1 else 'MITER_SHARP'; _bake_mods(o)
    return o
def cut(o, cutters, op='DIFFERENCE'):
    for c in cutters if isinstance(cutters, (list, tuple)) else [cutters]:
        n0 = len(o.data.polygons); src = o.data.copy()
        for sol in ('MANIFOLD', 'EXACT'):
            m = o.modifiers.new('c', 'BOOLEAN'); m.operation = op; m.object = c; m.solver = sol; _bake_mods(o)
            if len(o.data.polygons) > 0 and (len(o.data.polygons) != n0 or sol == 'EXACT'): break
            o.data = src.copy()
        bpy.data.objects.remove(c)
    return o
def fil(pts, n=3):
    """(a,b) 또는 (a,b,r): r 이 있으면 모서리를 둥글게"""
    out = []; N = len(pts)
    for i, p in enumerate(pts):
        if len(p) < 3 or p[2] <= 0: out.append((p[0], p[1])); continue
        P = Vector(p[:2]); A = Vector(pts[i-1][:2]) - P; B = Vector(pts[(i+1) % N][:2]) - P; la, lb = A.length, B.length; A.normalize(); B.normalize()
        an = A.angle(B, PI); 
        if an > PI - .02: out.append((p[0], p[1])); continue
        d = min(p[2] / math.tan(an / 2), la * .49, lb * .49); r = d * math.tan(an / 2); c = P + (A + B).normalized() * (r / math.sin(an / 2)); s = P + A * d - c; e = P + B * d - c
        a0 = math.atan2(s.y, s.x); da = math.atan2(e.y, e.x) - a0
        while da > PI: da -= 2 * PI
        while da < -PI: da += 2 * PI
        for k in range(n + 1): a = a0 + da * k / n; out.append((c.x + r * math.cos(a), c.y + r * math.sin(a)))
    return out
def _extr(P0, P1):
    bm = bmesh.new(); a = [bm.verts.new(p) for p in P0]; b = [bm.verts.new(p) for p in P1]; N = len(a); bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(N): bm.faces.new((a[i], b[i], b[(i+1) % N], a[(i+1) % N]))
    return bm
def prof(pts, w, x=0, n=3, bev=0, seg=1, cuts=None, w2=None):
    """옆모습(y,z)을 X 로 두께 w 만큼"""
    q = fil(pts, n); o = _obj(_extr([(x - w/2, a, b) for a, b in q], [(x + w/2, a, b) for a, b in q]))
    if cuts: cut(o, cuts)
    return bevel(o, bev, seg)
def profx(pts, y0, y1, n=3, bev=0, seg=1, cuts=None):
    """앞모습(x,z)을 Y 로"""
    q = fil(pts, n); o = _obj(_extr([(a, y0, b) for a, b in q], [(a, y1, b) for a, b in q]))
    if cuts: cut(o, cuts)
    return bevel(o, bev, seg)
def profz(pts, z0, z1, n=3, bev=0, seg=1, cuts=None):
    """윗모습(x,y)을 Z 로"""
    q = fil(pts, n); o = _obj(_extr([(a, b, z0) for a, b in q], [(a, b, z1) for a, b in q]))
    if cuts: cut(o, cuts)
    return bevel(o, bev, seg)
def sym(h):
    """오른쪽 반(x>=0, 위→아래)을 좌우로 뒤집어 닫음"""
    return list(h) + [(-p[0],) + tuple(p[1:]) for p in reversed(h) if p[0] > 1e-6]
def box(c, s, rot=(0, 0, 0), bev=0, seg=1, cuts=None):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1, matrix=Matrix.Translation(c) @ Euler([rad(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*s, 1)))
    o = _obj(bm)
    if cuts: cut(o, cuts)
    return bevel(o, bev, seg)
AX = {'y': Matrix.Identity(4), 'x': Matrix.Rotation(-PI/2, 4, 'Z'), 'z': Matrix.Rotation(PI/2, 4, 'X')}
def axm(c, axis):
    """'x' 'y' 'z' 또는 방향 벡터 → 로컬 Y 가 그 방향"""
    if isinstance(axis, str):
        s = -1 if axis[0] == '-' else 1; a = axis[-1]; d = {'x': Vector((s, 0, 0)), 'y': Vector((0, s, 0)), 'z': Vector((0, 0, s))}[a]
    else: d = Vector(axis).normalized()
    return Matrix.Translation(c) @ Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4()
def lathe(pts, c=(0, 0, 0), axis='y', seg=20, cap=True, a0=0, bev=0):
    """(앞뒤, 반지름) 목록을 축 둘레로 돌림"""
    M = axm(c, axis); bm = bmesh.new(); rings = []
    for y, r in pts:
        if r < 1e-6: rings.append([bm.verts.new(M @ Vector((0, y, 0)))])
        else: rings.append([bm.verts.new(M @ Vector((r * math.cos(a0 + 2*PI*i/seg), y, r * math.sin(a0 + 2*PI*i/seg)))) for i in range(seg)])
    for A, B in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(A) == 1 and len(B) == 1: break
            f = (A[0], B[i], B[j]) if len(A) == 1 else (A[i], B[0], A[j]) if len(B) == 1 else (A[i], B[i], B[j], A[j])
            bm.faces.new(f)
    if cap:
        if len(rings[0]) > 1: bm.faces.new(rings[0])
        if len(rings[-1]) > 1: bm.faces.new(rings[-1][::-1])
    return bevel(_obj(bm), bev)
def cyl(c, r, L, axis='y', seg=16, bev=0, r2=None):
    h = L / 2; r2 = r if r2 is None else r2
    p = [(-h, r), (h, r2)] if not bev else [(-h, r - bev), (-h + bev, r), (h - bev, r2), (h, r2 - bev)]
    return lathe(p, c, axis, seg)
def tube(c, ro, ri, L, axis='y', seg=20, bev=0):
    """속이 빈 관"""
    h = L / 2; b = bev; p = [(-h, ri), (-h, ro - b), (-h + b, ro), (h - b, ro), (h, ro - b), (h, ri), (-h, ri)] if b else [(-h, ri), (-h, ro), (h, ro), (h, ri), (-h, ri)]
    o = lathe(p, c, axis, seg, cap=False); bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(o.data); bm.free(); return o
def loft(secs, n=16, cap=True, e=2.6):
    """secs: (중심(x,y,z), 반폭 x, 반깊이, 기울기°[, 네모정도]) 고리를 이어 매끈한 덩어리 (손잡이·볼받침)"""
    bm = bmesh.new(); R = []
    for s in secs:
        c, a, b, t = s[:4]; ex = s[4] if len(s) > 4 else e; T = rad(t); ring = []
        for i in range(n):
            u = 2 * PI * i / n; cu, su = math.cos(u), math.sin(u); px = a * math.copysign(abs(cu) ** (2/ex), cu); py = b * math.copysign(abs(su) ** (2/ex), su)
            ring.append(bm.verts.new((c[0] + px, c[1] + py * math.cos(T), c[2] + py * math.sin(T))))
        R.append(ring)
    for A, B in zip(R, R[1:]):
        for i in range(n): j = (i+1) % n; bm.faces.new((A[i], B[i], B[j], A[j]))
    if cap: bm.faces.new(R[0]); bm.faces.new(R[-1][::-1])
    return _obj(bm)
def sweep(path, r, seg=8, cap=True):
    """길을 따라가는 관 (방아쇠울·호스·고리)"""
    P = [Vector(p) for p in path]; bm = bmesh.new(); R = []; up = None
    for i, p in enumerate(P):
        t = (P[min(i+1, len(P)-1)] - P[max(i-1, 0)]).normalized()
        if up is None: up = Vector((1, 0, 0)) if abs(t.x) < .8 else Vector((0, 0, 1))
        s = t.cross(up).normalized(); up = s.cross(t).normalized(); rr = r[i] if isinstance(r, (list, tuple)) else r; rx, rz = rr if isinstance(rr, tuple) else (rr, rr)
        R.append([bm.verts.new(p + up * (rx * math.cos(2*PI*k/seg)) + s * (rz * math.sin(2*PI*k/seg))) for k in range(seg)])
    for A, B in zip(R, R[1:]):
        for k in range(seg): j = (k+1) % seg; bm.faces.new((A[k], B[k], B[j], A[j]))
    if cap: bm.faces.new(R[0]); bm.faces.new(R[-1][::-1])
    return _obj(bm)
def arc(c, r, a0, a1, n=8, x=0): return [(x, c[0] + r * math.cos(rad(a0 + (a1-a0)*i/n)), c[1] + r * math.sin(rad(a0 + (a1-a0)*i/n))) for i in range(n+1)]
def slot(c, l, h, d, axis='x', n=4):
    """자르기용 둥근 긴 구멍. l 은 Y 방향"""
    r = h / 2 * .999; p = fil([(-l/2, -h/2, r), (l/2, -h/2, r), (l/2, h/2, r), (-l/2, h/2, r)], n)
    if axis == 'x': return _obj(_extr([(c[0]-d/2, c[1]+a, c[2]+b) for a, b in p], [(c[0]+d/2, c[1]+a, c[2]+b) for a, b in p]))
    return _obj(_extr([(c[0]+b, c[1]+a, c[2]-d/2) for a, b in p], [(c[0]+b, c[1]+a, c[2]+d/2) for a, b in p]))
def screw_mesh(c, axis, r, h=.0012, kind='hex', seg=12):
    M = axm(c, axis); bm = bmesh.new()
    def ring(y, f): return [bm.verts.new(M @ Vector((f(i) * math.cos(2*PI*i/seg), y, f(i) * math.sin(2*PI*i/seg)))) for i in range(seg)]
    hx = (lambda i: r * .56 * (1 if i % 2 == 0 else .866)) if kind == 'hex' else (lambda i: r * (.62 if i % 2 == 0 else .42))
    R = [ring(-.0008, lambda i: r), ring(h * .72, lambda i: r), ring(h, lambda i: r * .88), ring(h, hx), ring(h - min(.0014, r * .5), hx)]
    for A, B in zip(R, R[1:]):
        for i in range(seg): j = (i+1) % seg; bm.faces.new((A[i], B[i], B[j], A[j]))
    bm.faces.new(R[-1][::-1]); return _obj(bm)
class Part:
    def __init__(s, name, pivot=(0, 0, 0), uv=1.0): s.name, s.pivot, s.objs, s.uv, s.empties = name, Vector(pivot), [], uv, {}
    def add(s, o, m, inst=None):
        """m: 재질 이름. inst: 같은 이름끼리 무늬 자리를 함께 씀"""
        me = o.data; me.materials.clear(); me.materials.append(mat(m))
        for p in me.polygons: p.material_index = 0
        k = 0; c = 0
        if inst:
            key = (s.name, inst, m, len(me.polygons)); 
            if key not in _iid: _iid[key] = [len(_iid) + 1, 0]
            k = _iid[key][0]; c = _iid[key][1]; _iid[key][1] += 1
        for nm, v in (('iid', lambda i: k), ('icopy', lambda i: c), ('iface', lambda i: i)):
            a = me.attributes.get(nm) or me.attributes.new(nm, 'INT', 'FACE'); a.data.foreach_set('value', [v(i) for i in range(len(me.polygons))])
        s.objs.append(o); return o
    def rail(s, y0, y1, z, m, x=0, ang=0, w=1.0, base=.0058):
        """피카티니 레일. ang: 0 위, 90 오른쪽, -90 왼쪽, 180 아래. (x,z) 는 레일 바닥"""
        M = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(rad(ang), 4, 'Y')
        b = profx(sym([(.0078*w, 0), (.0078*w, .0026), (.0106*w, .0046), (.0106*w, base)]), y0, y1); b.data.transform(M); s.add(b, m)
        n = int((y1 - y0 + .0052) / .010); off = (y1 - y0 - (n * .010 - .0052)) / 2
        for i in range(n):
            a = y0 + off + i * .010; t = profx(sym([(.0086*w, .0090), (.0106*w, .0068), (.0106*w, base - .0002)]), a, a + .0048); t.data.transform(M); s.add(t, m, f'tooth{w}')
    def screw(s, c, axis, r=.003, m='steel', h=.0012, kind='hex'): s.add(screw_mesh(c, axis, r, h, kind), m, f'scr{r:.4f}{kind}{h}')
    def pin(s, c, r=.0022, L=.03, m='steel', axis='x'): s.add(cyl(c, r, L, axis, 10, bev=.0004), m, f'pin{r:.4f}{L:.4f}')
    def empty(s, name, p, rot=None): s.empties[name] = (Vector(p), rot)
    def join(s):
        """한 물체로 합치고 gp(총 좌표) 속성을 남긴 뒤 회전 중심을 원점으로"""
        vl = bpy.context.view_layer
        for o in bpy.context.selected_objects: o.select_set(False)
        for o in s.objs: o.select_set(True)
        vl.objects.active = s.objs[0]
        if len(s.objs) > 1: bpy.ops.object.join()
        o = vl.objects.active; o.name = s.name; o.data.name = s.name; me = o.data
        g = me.attributes.new('gp', 'FLOAT_VECTOR', 'POINT'); buf = [0.0] * (len(me.vertices) * 3); me.vertices.foreach_get('co', buf); g.data.foreach_set('vector', buf)
        me.transform(Matrix.Translation(-s.pivot)); o.location = s.pivot; o['uvk'] = s.uv; s.obj = o; return o
def tris(o): return sum(len(p.vertices) - 2 for p in o.data.polygons)
