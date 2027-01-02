# 이야기 임무에 쓰는 물건 네 가지(발전기 · 냉장 장치 · 검체 로봇 · 검체 상자)를 깎아 GLB 로 내보냄
# 사용: python tools/bio-strike/ui/props.py <결과 폴더=games/bio-strike/obj>   (bpy 필요)
# 재질 이름 = 게임에서 씌울 재질(story.js OBJ_MAT). 색·그늘·때·모서리 닳음은 꼭짓점 색에 구워 넣음. 앞 = -y, 위 = +z
import bpy, bmesh, math, os, random, sys
from mathutils import Vector, Matrix, noise
from mathutils.bvhtree import BVHTree
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../../games/bio-strike/obj'); os.makedirs(OUT, exist_ok=True)
P = []                                                    # [물체, 재질, 색, 때, 묶음 이름]
SC = {'paint': .75, 'steel': .5, 'rubber': .16, 'panel': .9, 'copper': .4, 'glass': .9}   # 어두운 색이 8비트에서 계단지지 않게 나눠 담는 배율(story.js OBJ_MAT 의 color 와 같아야 함)
def lin(h): c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]; return [x / 12.92 if x < .04045 else ((x + .055) / 1.055) ** 2.4 for x in c]
def add(bm, mat, col, at=(0, 0, 0), rot=(0, 0, 0), bev=0, seg=2, grime=1, grp='body', smooth=True):
    if bev: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > .6], offset=bev, segments=seg, profile=.6, affect='EDGES', clamp_overlap=True)
    me = bpy.data.meshes.new('m'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    R = Matrix.Rotation(rot[2], 4, 'Z') @ Matrix.Rotation(rot[1], 4, 'Y') @ Matrix.Rotation(rot[0], 4, 'X'); me.transform(Matrix.Translation(at) @ R); me.polygons.foreach_set('use_smooth', [smooth] * len(me.polygons)); P.append([o, mat, col, grime, grp]); return o
def box(w, d, h, x, y, z, mat, col, bev=.008, rot=(0, 0, 0), cut=.09, **k):   # z = 가운데
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(w, d, h), verts=bm.verts)
    if bev: bmesh.ops.bevel(bm, geom=list(bm.edges), offset=min(bev, min(w, d, h) * .45), segments=2, profile=.6, affect='EDGES')
    for a, L in ((0, w), (1, d), (2, h)):
        n = int(L / cut)
        for i in range(1, n): co = [0, 0, 0]; no = [0, 0, 0]; co[a] = -L / 2 + L * i / n; no[a] = 1; bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no)
    return add(bm, mat, col, (x, y, z), rot, **k)
def cyl(r, h, x, y, z, mat, col, ax='z', r2=None, n=20, bev=.004, cap=True, **k):
    bm = bmesh.new(); bmesh.ops.create_cone(bm, cap_ends=cap, segments=n, radius1=r, radius2=r if r2 is None else r2, depth=h); return add(bm, mat, col, (x, y, z), {'z': (0, 0, 0), 'x': (0, math.pi / 2, 0), 'y': (math.pi / 2, 0, 0)}[ax], bev=bev, **k)
def tube(pts, r, mat, col, n=8, rad=.05, closed=False, grp='body', grime=1):   # 꺾이는 곳을 둥글린 관
    Q = []; m = len(pts); V = [Vector(p) for p in pts]
    for i, p in enumerate(V):
        if not closed and i in (0, m - 1): Q.append(p); continue
        a = (V[i - 1] - p); b = (V[(i + 1) % m] - p); q = min(rad, a.length * .45, b.length * .45); A = p + a.normalized() * q; B = p + b.normalized() * q; Q += [A.lerp(p, t).lerp(p.lerp(B, t), t) for t in (0, .25, .5, .75, 1)]
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; s = c.splines.new('POLY'); s.points.add(len(Q) - 1); s.use_cyclic_u = closed
    for i, q in enumerate(Q): s.points[i].co = (*q, 1)
    c.bevel_depth = r; c.bevel_resolution = max(0, n // 4); c.use_fill_caps = True; o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); q = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(q); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); P.append([q, mat, col, grime, grp])
def bolt(x, y, z, ax='y', r=.009): cyl(r, .008, x, y, z, 'steel', '#8a8d8c', ax, n=6, bev=0, smooth=False)
def vents(x, z, n, w, gap, y, col='#15181a'):
    for i in range(n): box(w, .012, gap * .5, x, y, z + i * gap, 'rubber', col, bev=0, cut=9, smooth=False)
def finish(name):
    random.seed(3); bm = bmesh.new(); D = bpy.context.evaluated_depsgraph_get()
    for o, *_ in P: bm.from_mesh(o.data)
    g = [bm.verts.new(v) for v in ((-3, -3, 0), (3, -3, 0), (3, 3, 0), (-3, 3, 0))]; bm.faces.new(g); T = BVHTree.FromBMesh(bm); bm.free()
    dirs = [Vector((math.cos(i * 2.39996) * math.sqrt(1 - u * u), math.sin(i * 2.39996) * math.sqrt(1 - u * u), u)) for i in range(22) for u in [(i + .5) / 22]]; S = bpy.context.scene; bpy.ops.object.select_all(action='DESELECT'); G = {}
    for o, mat, col, grime, grp in P:
        me = o.data; c0 = lin(col); A = me.color_attributes.new('Col', 'BYTE_COLOR', 'POINT'); uv = me.uv_layers.new(name='UVMap')
        bm = bmesh.new(); bm.from_mesh(me); bm.normal_update()
        for v in bm.verts:
            n = v.normal; q = Vector((0, 0, 1)).rotation_difference(n); hit = 0
            for d in dirs:
                h = T.ray_cast(v.co + n * .004, q @ d, .4); hit += 0 if h[0] is None else 1 - h[3] / .4
            ao = 1 - .82 * hit / len(dirs); ao = max(.16, ao); w = v.co; nz = noise.fractal(w * 9, 1, 2, 4) * .5 + .5; low = max(0, 1 - w.z / .5); dirt = grime * min(1, (1 - ao) * .9 + low * .35 + max(0, nz - .52) * .9); edge = v.calc_shell_factor() if v.link_faces else 1; wear = grime * max(0, min(1, (edge - 1.0) * 14)) * max(0, nz - .38) * 1.1
            base = [c * (.88 + .24 * nz) for c in c0]; dc = (.045, .036, .025); base = [b * (1 - dirt * .62) + d * dirt * .62 for b, d in zip(base, dc)]
            if mat == 'paint': base = [b * (1 - min(.8, wear)) + s * min(.8, wear) for b, s in zip(base, (.34, .33, .31))]
            A.data[v.index].color = (*[min(1, b * (.35 + .65 * ao) / SC[mat]) for b in base], 1)
        bm.free()
        for f in me.polygons:
            n = [abs(t) for t in f.normal]; a = n.index(max(n))
            for l in f.loop_indices: v = me.vertices[me.loops[l].vertex_index].co; uv.data[l].uv = ((v.y, v.z) if a == 0 else (v.x, v.z) if a == 1 else (v.x, v.y))
        M = bpy.data.materials.get(mat) or bpy.data.materials.new(mat); me.materials.clear(); me.materials.append(M); G.setdefault((grp, mat), []).append(o)
    E = []; tri = 0
    for (grp, mat), L in G.items():
        bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in L]; bpy.context.view_layer.objects.active = L[0]; L[0].select_set(True); len(L) > 1 and bpy.ops.object.join(); o = L[0]; o.name = grp + '_' + mat; E.append(o); o.data.calc_loop_triangles(); tri += len(o.data.loop_triangles)
        if grp.startswith('wheel'): c = WH[grp]; o.data.transform(Matrix.Translation(-Vector(c))); o.location = c
    e = bpy.data.objects.new('lamp', None); e.location = LAMP; S.collection.objects.link(e); E.append(e); bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in E]
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', use_selection=True, export_yup=True, export_animations=False, export_image_format='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_active_vertex_color_when_no_material=True); sys.path.insert(0, os.path.join(HERE, '../guns')); import pack; pack.pack(f'{OUT}/{name}.glb', f'{OUT}/{name}.glb'); print(name, tri, os.path.getsize(f'{OUT}/{name}.glb') // 1024, 'KB'); reset()
WH = {}; LAMP = (0, 0, 0)
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True); P.clear(); WH.clear()
OL, DK, GR, YL = '#74765a', '#3a3e40', '#868b8c', '#a98524'

def gen():
    global LAMP
    for y in (-.34, .34): box(1.42, .07, .08, 0, y, .07, 'paint', DK)
    for x in (-.45, 0, .45): box(.07, .7, .05, x, 0, .09, 'paint', DK)
    for x in (-.69, .69): tube([(x, -.36, .06), (x, -.36, 1.02), (x, .36, 1.02), (x, .36, .06)], .019, 'paint', YL, rad=.12)
    for y in (-.36, .36):
        for z in (.34, 1.02): tube([(-.69, y, z), (.69, y, z)], .017, 'paint', YL)
    for x in (-.45, .45):                                   # 고무 받침
        for y in (-.24, .24): cyl(.035, .06, x, y, .14, 'rubber', '#181a1b')
    box(.46, .42, .24, -.3, 0, .3, 'steel', '#5b5e5d', bev=.03); cyl(.2, .1, -.58, 0, .36, 'paint', DK, 'x', n=28); cyl(.15, .03, -.64, 0, .36, 'rubber', '#131516', 'x', n=24); cyl(.05, .05, -.66, 0, .36, 'steel', GR, 'x', n=14)
    for i in range(9): box(.3, .3 - abs(i - 4) * .012, .009, -.3, .02, .44 + i * .021, 'steel', '#77797a', bev=.002, cut=.15)
    box(.17, .17, .09, -.3, .02, .67, 'steel', '#66696a', bev=.015); cyl(.018, .09, -.3, -.1, .6, 'rubber', '#141617', 'y', n=10)
    cyl(.19, .5, .22, 0, .36, 'steel', '#6d7071', 'x', n=32, bev=.012)
    for i in range(7): cyl(.2, .012, .02 + i * .065, 0, .36, 'steel', '#5c5f60', 'x', n=32, bev=.002)
    cyl(.17, .05, .5, 0, .36, 'paint', DK, 'x', n=28); vents(.22, .3, 4, .2, .035, -.195)
    box(1.06, .56, .17, 0, .03, .86, 'paint', OL, bev=.05, cut=.07); cyl(.05, .035, -.3, .03, .96, 'rubber', '#16191a', n=18); cyl(.012, .05, -.3, .03, .985, 'steel', GR, n=10)
    for x in (-.35, .35): box(.05, .58, .012, x, .03, .948, 'steel', '#4d5052', bev=.003, cut=.15)
    cyl(.085, .42, .2, .25, .62, 'steel', '#7a5f4c', 'x', n=24, bev=.02); tube([(-.02, .25, .62), (-.14, .25, .62), (-.2, .16, .56)], .022, 'steel', '#6e5848'); tube([(.41, .25, .62), (.5, .25, .62), (.55, .33, .62)], .02, 'steel', '#4b4038')
    box(.46, .1, .36, .38, -.33, .55, 'paint', '#3c4042', bev=.012, cut=.07); box(.4, .01, .3, .38, -.383, .55, 'rubber', '#1b1e1f', bev=.002)
    for x in (.25, .35): cyl(.032, .014, x, -.392, .63, 'steel', GR, 'y', n=22); cyl(.026, .004, x, -.4, .63, 'panel', '#c9cabb', 'y', n=22, bev=0, grime=0)
    for x in (.25, .36, .47): cyl(.03, .018, x, -.392, .49, 'rubber', '#33383a', 'y', n=18); cyl(.011, .008, x, -.404, .49, 'rubber', '#0c0e0e', 'y', n=10)
    box(.03, .02, .045, .44, -.395, .62, 'paint', '#8e2f25', bev=.004); cyl(.016, .02, .53, -.392, .6, 'steel', GR, 'y', n=12); LAMP = (.53, -.405, .655)
    tube([(.2, -.34, .42), (.16, -.3, .28), (.05, -.2, .24)], .012, 'rubber', '#151718', rad=.06); tube([(-.3, -.12, .62), (-.36, -.22, .7), (-.42, -.2, .8)], .009, 'rubber', '#17191a', rad=.05); tube([(.38, -.36, .36), (.42, -.5, .03), (.5, -.72, .015), (.72, -.8, .015)], .014, 'rubber', '#202224', rad=.1)
    for x in (-.6, .6):
        for y in (-.38, .38): bolt(x, y, .07)
    box(.2, .004, .09, -.3, -.255, .86, 'panel', '#b9b39a', bev=0, cut=.05); box(.18, .002, .016, -.3, -.258, .88, 'panel', '#40423c', bev=0); finish('gen')

def cool():
    global LAMP
    W = '#a3a9a8'; box(1.4, .74, .07, 0, 0, .05, 'paint', DK); [box(.1, .78, .05, x, 0, .025, 'rubber', '#1a1c1d') for x in (-.5, .5)]
    box(1.34, .68, .82, 0, 0, .5, 'paint', W, bev=.03, cut=.07); box(1.36, .7, .03, 0, 0, .93, 'paint', '#7f8685', bev=.008)
    box(.6, .02, .7, -.32, -.345, .5, 'paint', '#949b9a', bev=.006, cut=.07); [cyl(.014, .08, -.64, -.352, z, 'steel', GR, n=12) for z in (.24, .76)]; box(.03, .035, .18, -.06, -.372, .5, 'steel', '#4c5051', bev=.008); [box(.05, .03, .05, -.06, -.36, z, 'steel', '#6c7071', bev=.006) for z in (.28, .72)]
    box(.34, .004, .12, -.34, -.357, .66, 'panel', '#35586b', bev=0, cut=.05); box(.2, .002, .018, -.36, -.3605, .68, 'panel', '#cdd2cf', bev=0); box(.26, .002, .01, -.35, -.3605, .645, 'panel', '#b9c0be', bev=0)
    cyl(.215, .03, .34, -.345, .38, 'paint', '#747b7a', 'y', n=36, bev=.006); cyl(.195, .012, .34, -.357, .38, 'rubber', '#101213', 'y', n=36, bev=0)
    for i in range(5): a = i * 1.2566; box(.15, .006, .07, .34 + math.cos(a) * .1, -.362, .38 + math.sin(a) * .1, 'rubber', '#2b2f31', bev=.002, rot=(.5, -a, 0), cut=9)
    cyl(.045, .02, .34, -.366, .38, 'steel', '#565a5b', 'y', n=18)
    for r in (.06, .1, .14, .18): tube([(.34 + math.cos(t * math.pi / 12) * r, -.38, .38 + math.sin(t * math.pi / 12) * r) for t in range(24)], .0028, 'steel', '#9da1a1', n=4, rad=.001, closed=True)
    [box(.006, .006, .4, .34, -.383, .38, 'steel', '#9da1a1', bev=0, rot=(0, a, 0), cut=9) for a in (.785, -.785)]
    box(.44, .02, .18, .34, -.35, .76, 'paint', '#2b3032', bev=.006); box(.17, .006, .09, .25, -.363, .77, 'panel', '#16302c', bev=.002, grime=0); [cyl(.014, .012, .39 + i * .05, -.364, .8, 'rubber', c, 'y', n=14) for i, c in enumerate(('#3d4346', '#3d4346', '#7e2c22'))]; cyl(.022, .03, .43, -.37, .73, 'rubber', '#16191a', 'y', n=18); LAMP = (.52, -.365, .74)
    cyl(.15, .24, -.3, .08, 1.06, 'steel', '#3a3e40', n=26, bev=.04); tube([(-.3, -.06, 1.12), (-.3, -.2, 1.12), (.1, -.2, 1.05), (.1, -.2, .94)], .013, 'copper', '#8a5a3c'); tube([(-.18, .14, 1.02), (.3, .14, 1.02), (.3, .14, .94)], .018, 'rubber', '#1d2022'); cyl(.05, .22, .42, .1, 1.05, 'paint', '#4f5c52', n=18, bev=.02); cyl(.03, .03, .42, .1, 1.17, 'steel', GR, n=12)
    for s in (-1, 1): tube([(s * .69, -.2, .62), (s * .74, -.2, .62), (s * .74, .2, .62), (s * .69, .2, .62)], .012, 'steel', GR, rad=.03)
    for i in range(6): box(.012, .3, .02, .678, 0, .2 + i * .04, 'rubber', '#15181a', bev=0)
    tube([(.55, .34, .12), (.6, .5, .02), (.9, .55, .016)], .016, 'rubber', '#202224', rad=.1); finish('cool')

def cart():
    global LAMP
    for s in (-1, 1):
        for i, y in enumerate((-.4, .4)):
            g = f'wheel{s}{i}'; c = (s * .4, y, .2); WH[g] = c; cyl(.2, .13, *c, 'rubber', '#191b1b', 'x', n=32, bev=.02, grp=g); cyl(.115, .136, *c, 'steel', '#5d6162', 'x', n=24, bev=.008, grp=g); cyl(.045, .15, *c, 'steel', '#3b3e3f', 'x', n=14, grp=g)
            for k in range(20): a = k / 20 * 2 * math.pi; box(.135, .016, .034, c[0], c[1] + math.cos(a) * .197, c[2] + math.sin(a) * .197, 'rubber', '#141616', bev=.003, rot=(a + (.0), 0, 0), cut=9, grp=g)
            for k in range(5): a = k / 5 * 2 * math.pi; cyl(.008, .146, c[0], c[1] + math.cos(a) * .075, c[2] + math.sin(a) * .075, 'steel', '#8b8e8d', 'x', n=6, bev=0, grp=g)
            tube([(s * .3, y * .55, .33), (s * .32, y * .9, .22)], .02, 'steel', '#4a4d4e'); tube([(s * .26, y, .2), (s * .34, y, .2)], .022, 'steel', GR)
    box(.56, 1.06, .15, 0, 0, .34, 'paint', '#4a4e48', bev=.02, cut=.08); box(.6, .9, .03, 0, 0, .425, 'paint', DK, bev=.006); [box(.05, .74, .1, s * .3, 0, .33, 'paint', '#31352f', bev=.01) for s in (-1, 1)]
    box(.5, .05, .07, 0, -.56, .33, 'rubber', '#16181a', bev=.015); box(.5, .05, .07, 0, .56, .33, 'rubber', '#16181a', bev=.015); [(cyl(.032, .03, s * .18, -.545, .41, 'steel', '#4b4f50', 'y', n=18), cyl(.026, .006, s * .18, -.562, .41, 'panel', '#d8d4bd', 'y', n=18, bev=0, grime=0)) for s in (-1, 1)]
    C = '#b7b8ae'; box(.52, .66, .3, 0, .05, .59, 'paint', C, bev=.035, cut=.07); box(.53, .67, .09, 0, .05, .79, 'paint', C, bev=.035, cut=.07); box(.532, .672, .012, 0, .05, .742, 'rubber', '#1b1d1e', bev=.002)
    for x in (-.16, .16): box(.055, .03, .085, x, -.29, .74, 'steel', '#55595a', bev=.006); box(.035, .012, .03, x, -.307, .755, 'steel', GR, bev=.003)
    for x in (-.2, .2): box(.03, .68, .006, x, .05, .838, 'rubber', '#26292a', bev=.001)
    tube([(-.09, -.29, .62), (-.09, -.33, .62), (.09, -.33, .62), (.09, -.29, .62)], .011, 'rubber', '#1a1c1d', rad=.02); [tube([(s * .265, -.05, .6), (s * .3, -.05, .6), (s * .3, .15, .6), (s * .265, .15, .6)], .01, 'steel', GR, rad=.02) for s in (-1, 1)]
    for s in (-1, 1): box(.003, .2, .2, s * .2615, .05, .58, 'panel', '#a98524', bev=0, cut=.05); [cyl(.03, .004, s * .2625, .05 + math.sin(a) * .035, .575 + math.cos(a) * .035, 'panel', '#22231f', 'x', n=18, bev=0) for a in (0, 2.094, 4.189)]; cyl(.02, .005, s * .263, .05, .575, 'panel', '#a98524', 'x', n=16, bev=0)
    box(.3, .1, .1, 0, .47, .5, 'paint', DK, bev=.01); cyl(.014, .5, -.2, .46, .72, 'steel', '#55595a', n=12); box(.1, .07, .06, -.2, .44, .96, 'paint', '#2d3133', bev=.01); cyl(.02, .02, -.2, .4, .96, 'rubber', '#0c0e10', 'y', n=16); cyl(.024, .05, -.2, .46, 1.02, 'steel', '#4c5051', n=16); LAMP = (-.2, .46, 1.06); tube([(.2, .46, .5), (.2, .46, 1.12)], .004, 'rubber', '#151718', n=4); tube([(-.18, .46, .55), (-.1, .44, .48), (.02, .44, .5)], .008, 'rubber', '#17191a'); finish('cart')

def case():
    global LAMP
    C = '#6b7160'
    def shell(z0, h, yo, tilt):                             # 속이 빈 단단한 상자
        R = Matrix.Translation((0, yo, z0)) @ Matrix.Rotation(tilt, 4, 'X'); k = len(P)
        box(.56, .4, .02, 0, 0, .012, 'paint', C, bev=.008, cut=.07); [box(.56, .022, h, 0, s * .19, h / 2, 'paint', C, bev=.009, cut=.07) for s in (-1, 1)]; [box(.022, .4, h, s * .27, 0, h / 2, 'paint', C, bev=.009, cut=.07) for s in (-1, 1)]; [box(.05, .41, h * .96, s * .17, 0, h / 2 - .004, 'paint', C, bev=.008, cut=.07) if 0 else box(.045, .012, h * .9, s * .17, -.205, h / 2, 'paint', C, bev=.005) for s in (-1, 1)]; [cyl(.03, h, s * .262, t * .182, h / 2, 'rubber', '#1c1e1d', n=12, bev=.006) for s in (-1, 1) for t in (-1, 1)]; [o[0].data.transform(R) for o in P[k:]]; return R
    shell(0, .17, 0, 0); R = shell(.19, .07, .2, 0)
    for q in P[-11:]: q[0].data.transform(Matrix.Translation((0, .2, .175)) @ Matrix.Rotation(1.78, 4, 'X') @ Matrix.Translation((0, .2, -.005)) @ R.inverted())
    box(.51, .35, .1, 0, 0, .09, 'rubber', '#1f2224', bev=.004, cut=.05)
    for i in range(6): x = -.19 + i * .058; cyl(.019, .004, x, .06, .142, 'rubber', '#0e1011', n=14, bev=0); cyl(.0135, .1, x, .06, .175, 'glass', '#aebdb9', n=14, grime=0); cyl(.0155, .024, x, .06, .228, 'panel', ('#7d2f26', '#35586b', '#35586b', '#a98524', '#35586b', '#7d2f26')[i], n=14, grime=.2)
    box(.17, .11, .035, -.13, -.09, .15, 'paint', '#a9ada7', bev=.006); box(.13, .05, .002, -.13, -.09, .168, 'panel', '#d2d3cb', bev=0); [cyl(.004, .15, .06 + i * .022, -.09, .146, 'panel', '#d9dad4', 'y', n=8, bev=0, grime=.2) for i in range(5)]
    [box(.05, .02, .06, x, -.21, .14, 'steel', '#55595a', bev=.005) for x in (-.16, .16)]; tube([(-.07, -.205, .09), (-.07, -.24, .09), (.07, -.24, .09), (.07, -.205, .09)], .009, 'rubber', '#181a1a', rad=.02); cyl(.012, .012, .235, -.15, .146, 'steel', GR, n=12); LAMP = (.235, -.15, .158); finish('case')
reset()
for f in (gen, cool, cart, case): f()
