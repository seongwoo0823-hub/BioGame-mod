"""세포 격투 캐릭터 제작 도구 (Blender bpy)

몸은 하나의 스킨 메쉬로 만들고, 꼭짓점마다 가까운 뼈 2~3개에 부드럽게 가중치를 나눠
팔꿈치·무릎·어깨가 자연스럽게 휘도록 합니다.
재질 이름 규칙 (게임이 읽음)
  m_*      셀 셰이딩 + 외곽선
  glow_*   빛나는 부분 (조명 영향 없음) + 외곽선
  decal_*  얼굴 눈·입 같은 무늬 (외곽선 없음)
뼈 이름 규칙: hips spine chest neck head upper_arm.R forearm.R hand.R thigh.R shin.R foot.R (L 동일)
흔들리는 부분(머리카락·편모·망토)은 sway_<이름>_<번호> 뼈에 붙입니다.
"""
import math
import bpy
import bmesh
from mathutils import Matrix, Vector

V = Vector

# 기본 자세: 팔은 몸 옆으로 곧게 내림, 캐릭터는 -Y(정면)를 봄, 오른쪽은 -X
BASE_BONES = [
    ("hips", None, (0, 0, 0.98), (0, 0, 1.06)),
    ("spine", "hips", (0, 0, 1.04), (0, 0, 1.24)),
    ("chest", "spine", (0, 0, 1.24), (0, 0, 1.5)),
    ("neck", "chest", (0, 0, 1.5), (0, 0, 1.6)),
    ("head", "neck", (0, 0, 1.6), (0, 0, 1.88)),
]
for _s, _x in (("R", -1), ("L", 1)):
    BASE_BONES += [
        (f"shoulder.{_s}", "chest", (_x * 0.04, 0, 1.46), (_x * 0.2, 0, 1.46)),
        (f"upper_arm.{_s}", f"shoulder.{_s}", (_x * 0.225, 0, 1.455), (_x * 0.24, 0, 1.17)),
        (f"forearm.{_s}", f"upper_arm.{_s}", (_x * 0.24, 0, 1.17), (_x * 0.25, 0, 0.92)),
        (f"hand.{_s}", f"forearm.{_s}", (_x * 0.25, 0, 0.92), (_x * 0.25, 0, 0.83)),
        (f"thigh.{_s}", "hips", (_x * 0.1, 0, 0.96), (_x * 0.1, 0, 0.52)),
        (f"shin.{_s}", f"thigh.{_s}", (_x * 0.1, 0, 0.52), (_x * 0.1, 0, 0.09)),
        (f"foot.{_s}", f"shin.{_s}", (_x * 0.1, 0, 0.09), (_x * 0.1, -0.14, 0.02)),
    ]

# 칼날 방향 (게임의 칼 쥐는 각도와 맞춤): 아래로, 앞(-Y)으로 20도
BLADE = V((0, -0.34, -0.94)).normalized()


def srgb(h):
    c = [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c)


def spline(pts, n):
    pts = [V(p) for p in pts]
    if len(pts) == 2:
        return [pts[0].lerp(pts[1], i / (n - 1)) for i in range(n)]
    P = [pts[0] + (pts[0] - pts[1])] + pts + [pts[-1] + (pts[-1] - pts[-2])]
    segs, out = len(pts) - 1, []
    for i in range(n):
        t = i / (n - 1) * segs
        k = min(int(t), segs - 1)
        u = t - k
        p0, p1, p2, p3 = P[k], P[k + 1], P[k + 2], P[k + 3]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u))
    return out


def interp(vals, n):
    if len(vals) == 1:
        return [vals[0]] * n
    out = []
    for i in range(n):
        t = i / (n - 1) * (len(vals) - 1)
        k = min(int(t), len(vals) - 2)
        u = t - k
        u = u * u * (3 - 2 * u)
        out.append(vals[k] + (vals[k + 1] - vals[k]) * u)
    return out


def seg_dist(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / max(ab.length_squared, 1e-9)))
    return (p - (a + ab * t)).length


class Char:
    def __init__(self, cid, colors, build=None):
        self.cid = cid
        self.c = {"white": 0xffffff, "pupil": 0x140c18, "mouth": 0x8a3a44, "sole": 0x15121a, "metal": 0xb8bcc8, "blade": 0xe8eeff, "accent": 0xffc93c}
        self.c.update(colors)
        self.b = {"w": 1.0, "d": 1.0, "limb": 1.0, "head": 1.0, "leg": 1.0}
        self.b.update(build or {})
        self.bones = [list(x) for x in BASE_BONES]
        self.bm = bmesh.new()
        self.deform = self.bm.verts.layers.deform.verify()
        self.groups = []
        self.mats = []
        self.tmp = bpy.data.meshes.new("tmp_" + cid)

    # ---------- 뼈 ----------
    def bone(self, name):
        for b in self.bones:
            if b[0] == name:
                return V(b[2]), V(b[3])
        raise KeyError(name)

    def sway(self, name, parent, pts):
        """흔들리는 뼈 사슬. pts = 관절 위치들."""
        names, par = [], parent
        for i in range(len(pts) - 1):
            n = f"sway_{name}_{i}"
            self.bones.append([n, par, tuple(pts[i]), tuple(pts[i + 1])])
            names.append(n)
            par = n
        return names

    def gi(self, name):
        if name not in self.groups:
            self.groups.append(name)
        return self.groups.index(name)

    # ---------- 재질 ----------
    def mat(self, key):
        kind = "m"
        if key.startswith("glow:"):
            kind, key = "glow", key[5:]
        elif key.startswith("decal:"):
            kind, key = "decal", key[6:]
        col = self.c.get(key, key) if isinstance(key, str) else key
        if isinstance(col, str):
            col = int(col.lstrip("#"), 16)
        name = f"{kind}_{key if isinstance(key, str) else '%06x' % col}"
        if name not in self.mats:
            self.mats.append(name)
            m = bpy.data.materials.get(name + "_" + self.cid) or bpy.data.materials.new(name + "_" + self.cid)
            lin = srgb(col)
            m.diffuse_color = (*lin, 1)
            if hasattr(m, "use_nodes") and not m.use_nodes:
                m.use_nodes = True
            bsdf = m.node_tree.nodes.get("Principled BSDF")
            bsdf.inputs["Base Color"].default_value = (*lin, 1)
            bsdf.inputs["Roughness"].default_value = 1.0
            if kind == "glow":
                bsdf.inputs["Emission Color"].default_value = (*lin, 1)
                bsdf.inputs["Emission Strength"].default_value = 1.0
            m["game_name"] = name
            self._matobj = getattr(self, "_matobj", {})
            self._matobj[name] = m
        return self.mats.index(name)

    # ---------- 합치기 + 가중치 ----------
    def merge(self, tb, mat, bones, power=6.0, smooth=True):
        """임시 bmesh tb를 몸 메쉬에 붙이고 재질과 뼈 가중치를 줌."""
        tb.to_mesh(self.tmp)
        tb.free()
        n0, f0 = len(self.bm.verts), len(self.bm.faces)
        self.bm.from_mesh(self.tmp)
        self.bm.verts.ensure_lookup_table()
        self.bm.faces.ensure_lookup_table()
        mi = self.mat(mat)
        for i in range(f0, len(self.bm.faces)):
            f = self.bm.faces[i]
            f.material_index = mi
            f.smooth = smooth
        if isinstance(bones, str):
            bones = [bones]
        segs = [(self.gi(b), *self.bone(b)) for b in bones]
        for i in range(n0, len(self.bm.verts)):
            v = self.bm.verts[i]
            dl = v[self.deform]
            dl.clear()
            if len(segs) == 1:
                dl[segs[0][0]] = 1.0
                continue
            ws = [(g, 1.0 / (seg_dist(v.co, a, b) + 0.012) ** power) for g, a, b in segs]
            ws.sort(key=lambda x: -x[1])
            ws = ws[:3]
            tot = sum(w for _, w in ws)
            for g, w in ws:
                if w / tot > 0.02:
                    dl[g] = w / tot

    # ---------- 기본 도형 ----------
    def loft(self, pts, radii, mat, bones, seg=12, side=None, flat=(1.0, 1.0), n=None, cap0="round", cap1="round", power=6.0):
        """경로를 따라 굵기가 변하는 관(팔다리·머리카락·가시·편모)."""
        pts = [V(p) for p in pts]
        length = sum((pts[i + 1] - pts[i]).length for i in range(len(pts) - 1))
        n = n or max(len(pts), min(28, int(length / 0.03) + 3))
        P = spline(pts, n)
        Rr = [max(r, 0.0015) for r in interp(list(radii), n)]
        T = [(P[min(i + 1, n - 1)] - P[max(i - 1, 0)]).normalized() for i in range(n)]
        ref = V(side) if side else (V((1, 0, 0)) if abs(T[0].x) < 0.9 else V((0, -1, 0)))
        N = (ref - T[0] * ref.dot(T[0]))
        N = N.normalized() if N.length > 1e-6 else V((0, 0, 1))
        Ns = [N]
        for i in range(1, n):
            m = Ns[-1] - T[i] * Ns[-1].dot(T[i])
            Ns.append(m.normalized() if m.length > 1e-6 else Ns[-1])
        tb = bmesh.new()
        rings = []
        for i in range(n):
            B = T[i].cross(Ns[i])
            rings.append([tb.verts.new(P[i] + (Ns[i] * math.cos(a) * flat[0] + B * math.sin(a) * flat[1]) * Rr[i])
                          for a in (k / seg * 2 * math.pi for k in range(seg))])
        for i in range(n - 1):
            for k in range(seg):
                tb.faces.new((rings[i][k], rings[i][(k + 1) % seg], rings[i + 1][(k + 1) % seg], rings[i + 1][k]))
        for idx, cap, sgn in ((0, cap0, -1), (n - 1, cap1, 1)):
            if cap == "none":
                continue
            off = T[idx] * sgn * (Rr[idx] * 0.55 if cap == "round" else 0)
            if cap == "round":
                mid = [tb.verts.new(P[idx] + off * 0.7 + (Ns[idx] * math.cos(a) * flat[0] + T[idx].cross(Ns[idx]) * math.sin(a) * flat[1]) * Rr[idx] * 0.72)
                       for a in (k / seg * 2 * math.pi for k in range(seg))]
                for k in range(seg):
                    tb.faces.new((rings[idx][k], rings[idx][(k + 1) % seg], mid[(k + 1) % seg], mid[k]))
                ring = mid
            else:
                ring = rings[idx]
            pole = tb.verts.new(P[idx] + off)
            for k in range(seg):
                tb.faces.new((ring[k], ring[(k + 1) % seg], pole))
        bmesh.ops.recalc_face_normals(tb, faces=tb.faces)
        self.merge(tb, mat, bones, power)

    def ball(self, c, r, mat, bones, scale=(1, 1, 1), rot=(0, 0, 0), seg=16, rings=10, smooth=True):
        tb = bmesh.new()
        bmesh.ops.create_uvsphere(tb, u_segments=seg, v_segments=rings, radius=1.0)
        M = Matrix.Translation(V(c)) @ _euler(rot).to_matrix().to_4x4() @ Matrix.Diagonal((r * scale[0], r * scale[1], r * scale[2], 1))
        bmesh.ops.transform(tb, matrix=M, verts=tb.verts)
        self.merge(tb, mat, bones, smooth=smooth)

    def box(self, c, size, mat, bones, rot=(0, 0, 0), bevel=0.012):
        tb = bmesh.new()
        bmesh.ops.create_cube(tb, size=1.0)
        bmesh.ops.transform(tb, matrix=Matrix.Diagonal((*size, 1)), verts=tb.verts)
        if bevel > 0:
            bmesh.ops.bevel(tb, geom=list(tb.verts) + list(tb.edges), offset=min(bevel, min(size) * 0.45), segments=2, affect="EDGES", profile=0.5)
        bmesh.ops.transform(tb, matrix=Matrix.Translation(V(c)) @ _euler(rot).to_matrix().to_4x4(), verts=tb.verts)
        self.merge(tb, mat, bones)

    def torus(self, c, R, r, mat, bones, axis=(0, 0, 1), seg=24, rseg=8, scale=(1, 1)):
        tb = bmesh.new()
        q = V((0, 0, 1)).rotation_difference(V(axis).normalized())
        rings = []
        for i in range(seg):
            a = i / seg * 2 * math.pi
            ring = []
            for k in range(rseg):
                b = k / rseg * 2 * math.pi
                p = V(((R + r * math.cos(b)) * math.cos(a) * scale[0], (R + r * math.cos(b)) * math.sin(a) * scale[1], r * math.sin(b)))
                ring.append(tb.verts.new(V(c) + q @ p))
            rings.append(ring)
        for i in range(seg):
            for k in range(rseg):
                tb.faces.new((rings[i][k], rings[(i + 1) % seg][k], rings[(i + 1) % seg][(k + 1) % rseg], rings[i][(k + 1) % rseg]))
        bmesh.ops.recalc_face_normals(tb, faces=tb.faces)
        self.merge(tb, mat, bones)

    def disc(self, c, normal, rx, ry, mat, bones, up=(0, 0, 1), seg=14, spin=0.0):
        """얼굴 무늬용 납작한 타원 (decal 재질과 함께 사용)."""
        tb = bmesh.new()
        n = V(normal).normalized()
        u = (V(up) - n * V(up).dot(n)).normalized()
        u = Matrix.Rotation(spin, 3, n) @ u
        r = n.cross(u)
        center = tb.verts.new(V(c))
        ring = [tb.verts.new(V(c) + r * math.cos(a) * rx + u * math.sin(a) * ry) for a in (k / seg * 2 * math.pi for k in range(seg))]
        for k in range(seg):
            f = tb.faces.new((center, ring[k], ring[(k + 1) % seg]))
        for f in tb.faces:
            f.normal_update()
            if f.normal.dot(n) < 0:
                f.normal_flip()
        self.merge(tb, mat, bones)

    def cone(self, base, tip, r, mat, bones, seg=10, side=None, flat=(1, 1)):
        self.loft([base, tip], [r, 0.0015], mat, bones, seg=seg, side=side, flat=flat, n=6, cap0="flat", cap1="none")

    def spike(self, base, direction, length, r, mat, bones, bend=None, seg=8):
        b = V(base)
        d = V(direction).normalized()
        tip = b + d * length
        mid = b + d * length * 0.5 + (V(bend) if bend else V())
        self.loft([b, mid, tip], [r, r * 0.6, 0.002], mat, bones, seg=seg, n=8, cap0="flat", cap1="none")

    # ---------- 내보내기 ----------
    def build(self, clear=True):
        if clear:
            bpy.ops.wm.read_factory_settings(use_empty=True)
        arm_data = bpy.data.armatures.new(self.cid + "_rig")
        arm = bpy.data.objects.new(self.cid, arm_data)
        bpy.context.scene.collection.objects.link(arm)
        bpy.context.view_layer.objects.active = arm
        bpy.ops.object.mode_set(mode="EDIT")
        for name, parent, h, t in self.bones:
            eb = arm_data.edit_bones.new(name)
            eb.head, eb.tail = h, t
            if parent:
                eb.parent = arm_data.edit_bones[parent]
        bpy.ops.object.mode_set(mode="OBJECT")
        me = bpy.data.meshes.new(self.cid + "_body")
        for name in self.mats:
            me.materials.append(self._matobj[name])
        self.bm.to_mesh(me)
        self.bm.free()
        body = bpy.data.objects.new(self.cid + "_body", me)
        bpy.context.scene.collection.objects.link(body)
        for g in self.groups:
            body.vertex_groups.new(name=g)
        body.parent = arm
        mod = body.modifiers.new("Armature", "ARMATURE")
        mod.object = arm
        return arm, body

    def export(self, path):
        bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_apply=False, export_animations=False)


def _euler(rot):
    from mathutils import Euler
    return Euler(rot).to_quaternion()


# ======================================================================
#  몸 · 얼굴 · 머리카락 공통 부품
# ======================================================================
HEAD_C = V((0, -0.005, 1.72))
HEAD_R = V((0.128, 0.138, 0.148))


def head_point(ch, az, el, lift=0.0):
    """머리 표면 위의 점과 바깥 방향. az: 오른쪽(-)/왼쪽(+), el: 위(+)/아래(-)."""
    hs = ch.b["head"]
    d = V((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el)))
    R = HEAD_R * hs
    k = 1.0 / math.sqrt((d.x / R.x) ** 2 + (d.y / R.y) ** 2 + (d.z / R.z) ** 2)
    c = V((HEAD_C.x, HEAD_C.y, 1.6 + (HEAD_C.z - 1.6) * hs))
    p = c + d * k
    nrm = V(((p.x - c.x) / R.x ** 2, (p.y - c.y) / R.y ** 2, (p.z - c.z) / R.z ** 2)).normalized()
    return p + nrm * lift, nrm


def head_center(ch):
    hs = ch.b["head"]
    return V((HEAD_C.x, HEAD_C.y, 1.6 + (HEAD_C.z - 1.6) * hs))


def body(ch, bare_arms=False, skirt=False, boots=True, gloves=True):
    b = ch.b
    w, d, L, lg = b["w"], b["d"], b["limb"], b["leg"]
    c = ch.c
    # 골반
    ch.ball((0, 0, 0.97), 0.16 * w, "bottom", ["hips", "spine", "thigh.R", "thigh.L"], scale=(1.0, 0.75 * d, 0.7))
    # 몸통: 허리는 잘록, 가슴과 어깨는 넓게
    zs = [0.95, 1.02, 1.1, 1.2, 1.3, 1.4, 1.48, 1.53]
    rs = [0.135, 0.128, 0.12, 0.132, 0.152, 0.158, 0.14, 0.09]
    ch.loft([(0, 0.0, z) for z in zs], [r * w for r in rs], "top", ["hips", "spine", "chest", "neck"], seg=16, side=(1, 0, 0), flat=(1.0, 0.7 * d), n=16)
    # 가슴 근육/앞판 볼륨
    ch.ball((0, -0.045 * d, 1.34), 0.12 * w, "top", ["spine", "chest"], scale=(1.15, 0.6, 0.75))
    # 목 · 머리
    ch.loft([(0, 0.005, 1.48), (0, 0.0, 1.56), (0, -0.005, 1.64)], [0.052, 0.048, 0.05], "skin", ["chest", "neck", "head"], seg=12)
    hc, hs = head_center(ch), b["head"]
    ch.ball(hc, 1.0, "skin", ["head"], scale=tuple(HEAD_R * hs), seg=24, rings=16)
    ch.ball(hc + V((0, -0.045, -0.07)) * hs, 0.085 * hs, "skin", ["head"], scale=(1.0, 0.95, 0.85))          # 턱
    for s in (-1, 1):
        ch.ball(hc + V((s * 0.125, 0.01, -0.01)) * hs, 0.032 * hs, "skin", ["head"], scale=(0.45, 0.8, 1.1))  # 귀
    nose, nn = head_point(ch, 0, -0.18)
    ch.loft([nose - nn * 0.01, nose + nn * 0.012 + V((0, 0, -0.008))], [0.012, 0.004], "skin", ["head"], seg=8, n=4)
    # 팔
    for s, S in ((-1, "R"), (1, "L")):
        ch.ball((s * 0.205, 0.0, 1.445), 0.078 * L, "top", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.0, 0.9))  # 어깨
        ch.loft([(s * 0.222, 0, 1.45), (s * 0.235, 0.005, 1.31), (s * 0.242, 0, 1.18)], [0.068 * L, 0.066 * L, 0.056 * L], "top",
                [f"upper_arm.{S}", f"forearm.{S}"], seg=12)
        ch.ball((s * 0.242, 0.0, 1.17), 0.055 * L, "top", [f"upper_arm.{S}", f"forearm.{S}"])
        ch.loft([(s * 0.242, 0, 1.17), (s * 0.247, -0.005, 1.07), (s * 0.25, 0, 0.94)], [0.054 * L, 0.056 * L, 0.044 * L],
                "skin" if bare_arms else "top2", [f"upper_arm.{S}", f"forearm.{S}", f"hand.{S}"], seg=12)
        fist(ch, s, S, "glove" if gloves else "skin")
    # 다리
    for s, S in ((-1, "R"), (1, "L")):
        x = s * 0.1
        ch.loft([(x, 0, 0.97), (x, -0.01, 0.75), (x, 0, 0.54)], [0.092 * lg, 0.085 * lg, 0.066 * lg], "bottom", ["hips", f"thigh.{S}", f"shin.{S}"], seg=14)
        ch.ball((x, -0.006, 0.52), 0.062 * lg, "bottom", [f"thigh.{S}", f"shin.{S}"])
        ch.loft([(x, 0, 0.52), (x, 0.012, 0.36), (x, 0, 0.12)], [0.061 * lg, 0.064 * lg, 0.045 * lg], "bottom", [f"thigh.{S}", f"shin.{S}", f"foot.{S}"], seg=12)
        if boots:
            ch.loft([(x, 0.004, 0.4), (x, 0.008, 0.25), (x, 0.0, 0.08)], [0.07 * lg, 0.066 * lg, 0.058 * lg], "shoe", [f"shin.{S}", f"foot.{S}"], seg=12, cap0="flat")
            ch.torus((x, 0.004, 0.4), 0.07 * lg, 0.012, "accent", [f"shin.{S}"])
        shoe(ch, x, S)


def fist(ch, s, S, mat):
    """주먹: 손바닥 + 말아 쥔 손가락 4개 + 엄지. 손잡이 축은 BLADE 방향."""
    hb = [f"hand.{S}"]
    c = V((s * 0.25, -0.005, 0.875))
    g = BLADE
    ch.ball(c + V((s * -0.005, 0.012, 0.012)), 0.05, mat, [f"forearm.{S}", f"hand.{S}"], scale=(0.75, 0.95, 1.05))
    side = V((-s, 0, 0))                         # 손바닥이 몸 쪽을 향함
    for i in range(4):
        base = c + g * (-0.03 + i * 0.021) * 1.0 + V((s * 0.0, 0.03, 0)) * 0.3
        # 손잡이 둘레를 감싸는 호
        pts = []
        for k in range(4):
            a = -0.4 + k * 0.95
            off = (side * math.cos(a) + g.cross(side) * math.sin(a)) * 0.032
            pts.append(c + g * (-0.03 + i * 0.021) + off + V((0, 0, -0.01)))
        ch.loft(pts, [0.0155, 0.015, 0.014, 0.013], mat, hb, seg=8, n=6)
    # 엄지
    ch.loft([c + V((s * 0.02, -0.02, 0.02)), c + V((s * -0.005, -0.04, 0.0)), c + V((s * -0.025, -0.035, -0.015))], [0.017, 0.015, 0.013], mat, hb, seg=8, n=6)


def shoe(ch, x, S):
    fb = [f"foot.{S}"]
    ch.loft([(x, 0.045, 0.05), (x, -0.03, 0.055), (x, -0.12, 0.045), (x, -0.17, 0.035)], [0.05, 0.056, 0.05, 0.032], "shoe", fb, seg=12, side=(1, 0, 0), flat=(1.0, 0.72))
    ch.box((x, -0.06, 0.012), (0.1, 0.25, 0.026), "sole", fb, bevel=0.01)


def face(ch, iris, style="normal", brow=None, lash=0x1a1020, mouth="line"):
    """애니메 얼굴 무늬 (흰자 · 홍채 · 동공 · 하이라이트 · 속눈썹 · 눈썹 · 입)."""
    hb = ["head"]
    big = {"normal": 1.0, "big": 1.15, "sharp": 0.95, "sleepy": 1.0}[style]
    for s in (-1, 1):
        az = s * 0.4
        p, n = head_point(ch, az, 0.02, 0.0015)
        ch.disc(p, n, 0.03 * big, 0.038 * big * (0.75 if style == "sleepy" else 1), "decal:white", hb)
        p, n = head_point(ch, az * 0.97, 0.0, 0.003)
        ch.disc(p, n, 0.021 * big, 0.029 * big * (0.75 if style == "sleepy" else 1), f"decal:{iris:06x}" if isinstance(iris, int) else "decal:" + iris, hb)
        p, n = head_point(ch, az * 0.97, -0.005, 0.0045)
        ch.disc(p, n, 0.01 * big, 0.016 * big, "decal:pupil", hb)
        p, n = head_point(ch, az * 0.9, 0.04, 0.006)
        ch.disc(p, n, 0.0075, 0.0075, "decal:white", hb, seg=8)
        # 속눈썹 (윗선) — 바깥쪽이 올라간 각도
        p, n = head_point(ch, az, 0.2, 0.005)
        tilt = (0.35 if style == "sharp" else 0.15) * s
        ch.disc(p, n, 0.04 * big, 0.008, f"decal:{lash:06x}", hb, spin=tilt, seg=10)
        p, n = head_point(ch, az, 0.34, 0.005)
        ch.disc(p, n, 0.034, 0.007, f"decal:{(brow if brow is not None else lash):06x}", hb, spin=(0.3 if style != "sleepy" else -0.1) * s, seg=10)
    if mouth == "line":
        p, n = head_point(ch, 0, -0.5, 0.004)
        ch.disc(p, n, 0.02, 0.0045, "decal:mouth", hb, seg=10)
    elif mouth == "grin":
        p, n = head_point(ch, 0, -0.5, 0.004)
        ch.disc(p, n, 0.026, 0.009, "decal:mouth", hb, seg=12)
        p, n = head_point(ch, 0.02, -0.48, 0.006)
        ch.disc(p, n, 0.018, 0.0035, "decal:white", hb, seg=8)
    elif mouth == "fang":
        p, n = head_point(ch, 0, -0.5, 0.004)
        ch.disc(p, n, 0.022, 0.006, "decal:mouth", hb, seg=10)
        p, n = head_point(ch, -0.08, -0.54, 0.006)
        ch.disc(p, n, 0.004, 0.008, "decal:white", hb, seg=6)


def hair_cap(ch, mat, front=0.0):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.018 - front, 0.035)) * hs, 1.0, mat, ["head"], scale=tuple(V((0.138, 0.14, 0.135)) * hs), seg=20, rings=12)


def clump(ch, az, el, direction, length, r, mat, bones=("head",), bend=(0, 0, 0), flat=(1.0, 0.55), droop=0.0):
    root, n = head_point(ch, az, el, -0.01)
    d = V(direction).normalized()
    p1 = root + d * length * 0.35 + V(bend) * 0.5
    p2 = root + d * length * 0.7 + V(bend) + V((0, 0, -droop * 0.5))
    p3 = root + d * length + V(bend) * 1.3 + V((0, 0, -droop))
    ch.loft([root, p1, p2, p3], [r, r * 0.9, r * 0.6, 0.002], mat, list(bones), seg=8, side=n, flat=flat, n=9, cap0="round", cap1="none")


def hair(ch, style, mat="hair", mat2=None):
    """머리 모양: spiky, messy, bob, long, ponytail, twintail, mohawk, curly, slick"""
    mat2 = mat2 or mat
    hc = head_center(ch)
    hair_cap(ch, mat)
    # 앞머리 (거의 모든 스타일 공통)
    if style not in ("slick", "mohawk"):
        for i, az in enumerate((-0.55, -0.3, -0.08, 0.15, 0.38, 0.58)):
            clump(ch, az, 0.74, (az * 0.5, -0.8, -0.55 + abs(az) * 0.2), 0.075 + (i % 2) * 0.02 + abs(az) * 0.05, 0.032, mat, flat=(1.0, 0.45))
    if style == "spiky":
        for i in range(14):
            az = -2.8 + i * 0.43
            el = 0.5 + (i % 3) * 0.25
            d = V((math.sin(az) * 0.8, math.cos(az) * 0.4 + 0.5, 0.55 + (i % 2) * 0.3))
            clump(ch, az, el, d, 0.2 + (i % 4) * 0.04, 0.045, mat2 if i % 3 == 0 else mat)
    elif style == "messy":
        for i in range(12):
            az = -2.6 + i * 0.47
            clump(ch, az, 0.45 + (i % 3) * 0.2, (math.sin(az), math.cos(az) * 0.3 + 0.6, 0.1 + (i % 2) * 0.3), 0.14 + (i % 3) * 0.03, 0.04, mat)
    elif style in ("bob", "long", "twintail", "ponytail"):
        ln = {"bob": 0.2, "long": 0.42, "twintail": 0.2, "ponytail": 0.18}[style]
        for i in range(13):
            az = -2.5 + i * 0.42
            if abs(az) < 0.5:
                continue
            clump(ch, az, 0.3, (math.sin(az) * 0.35, 0.15 + max(0, math.cos(-az)) * 0.0, -1.0), ln + (i % 2) * 0.03, 0.045, mat, flat=(1.0, 0.5),
                  bend=(math.sin(az) * 0.03, 0.03, 0))
    elif style == "mohawk":
        for i in range(8):
            el = 0.9 - i * 0.22
            clump(ch, math.pi, el, (0, 0.6, 1.0 - i * 0.1), 0.18 + (i % 2) * 0.05, 0.04, mat2 if i % 2 else mat, flat=(0.4, 1.0))
    elif style == "curly":
        for i in range(20):
            az = -3.0 + i * 0.31
            p, n = head_point(ch, az, 0.3 + (i % 3) * 0.25, 0.01)
            ch.ball(p, 0.045, mat if i % 2 else mat2, ["head"])
    elif style == "slick":
        for i in range(9):
            az = -1.6 + i * 0.4
            clump(ch, az, 0.75, (math.sin(az) * 0.3, 1.0, -0.2), 0.2, 0.04, mat, flat=(1.0, 0.4))
    # 묶은 머리 (흔들림)
    if style == "ponytail":
        top = hc + V((0, 0.12, 0.08))
        bones = ch.sway("pony", "head", [top, top + V((0, 0.08, -0.08)), top + V((0, 0.12, -0.25)), top + V((0, 0.1, -0.45))])
        ch.torus(top, 0.03, 0.012, "accent", ["head"], axis=(0, 1, 0.5))
        ch.loft([top, top + V((0, 0.08, -0.08)), top + V((0, 0.12, -0.25)), top + V((0, 0.1, -0.45))], [0.04, 0.05, 0.045, 0.005], mat, bones, seg=10, flat=(1, 0.7))
    if style == "twintail":
        for s in (-1, 1):
            top = hc + V((s * 0.12, 0.06, 0.07))
            pts = [top, top + V((s * 0.08, 0.04, -0.05)), top + V((s * 0.12, 0.06, -0.25)), top + V((s * 0.1, 0.05, -0.45))]
            bones = ch.sway(f"twin{'R' if s < 0 else 'L'}", "head", pts)
            ch.ball(top, 0.028, "accent", ["head"])
            ch.loft(pts, [0.035, 0.045, 0.04, 0.004], mat, bones, seg=10)
    if style == "long":
        pts = [hc + V((0, 0.12, -0.02)), hc + V((0, 0.17, -0.18)), hc + V((0, 0.19, -0.38)), hc + V((0, 0.18, -0.58))]
        bones = ch.sway("hair", "head", pts)
        ch.loft(pts, [0.1, 0.12, 0.11, 0.03], mat, bones, seg=12, side=(1, 0, 0), flat=(1.0, 0.45))


# ======================================================================
#  옷 · 장비 부품
# ======================================================================
def belt(ch, mat="accent", buckle="metal", z=1.0, r=0.155):
    ch.torus((0, 0.0, z), r * ch.b["w"], 0.022, mat, ["hips", "spine"], scale=(1.0, 0.78 * ch.b["d"]))
    ch.box((0, -0.125 * ch.b["d"], z), (0.07, 0.02, 0.055), buckle, ["hips"], bevel=0.008)


def collar(ch, mat, h=0.08, r=0.085):
    ch.loft([(0, 0.01, 1.48), (0, 0.012, 1.48 + h)], [r, r * 1.08], mat, ["chest", "neck"], seg=16, cap0="none", cap1="none")
    ch.torus((0, 0.012, 1.48 + h), r * 1.08, 0.01, mat, ["neck"])


def cuffs(ch, mat="accent"):
    for s, S in ((-1, "R"), (1, "L")):
        ch.torus((s * 0.25, 0, 0.95), 0.052, 0.016, mat, [f"forearm.{S}"])


def knee_pads(ch, mat):
    for s, S in ((-1, "R"), (1, "L")):
        ch.ball((s * 0.1, -0.05, 0.52), 0.06, mat, [f"shin.{S}"], scale=(1.0, 0.55, 1.15))


def pauldrons(ch, mat, kind="round", size=1.0, trim=None):
    for s, S in ((-1, "R"), (1, "L")):
        bones = ["chest", f"upper_arm.{S}"]
        if kind == "round":
            ch.ball((s * 0.215, 0, 1.475), 0.1 * size, mat, bones, scale=(1.05, 1.05, 0.7))
            if trim:
                ch.torus((s * 0.215, 0, 1.45), 0.098 * size, 0.012, trim, bones, scale=(1.05, 1.05))
        elif kind == "plate":
            for k in range(3):
                ch.box((s * (0.21 + k * 0.012), 0, 1.49 - k * 0.045), (0.15 * size, 0.17 * size, 0.035), mat, bones, rot=(0, -s * (0.35 + k * 0.12), 0))
        elif kind == "spike":
            ch.ball((s * 0.215, 0, 1.47), 0.09 * size, mat, bones, scale=(1, 1, 0.75))
            for k in range(3):
                ch.spike((s * (0.24 + k * 0.01), -0.04 + k * 0.04, 1.5), (s * 0.6, -0.2 + k * 0.2, 1.0), 0.12 * size, 0.022, trim or mat, bones)


def coat_tails(ch, mat, n=2, length=0.6, width=0.15, name="coat", trim=None, front=False):
    """뒤(+Y)로 늘어지는 코트 자락. 흔들리는 뼈 사슬에 붙음."""
    y0 = 0.12 * ch.b["d"]
    xs = [(-1 + 2 * (i + 0.5) / n) * 0.11 * ch.b["w"] for i in range(n)]
    for i, x in enumerate(xs):
        pts = [V((x, y0, 1.02)), V((x * 1.15, y0 + 0.04, 0.82)), V((x * 1.3, y0 + 0.07, 1.02 - length * 0.66)), V((x * 1.4, y0 + 0.09, 1.02 - length))]
        bones = ch.sway(f"{name}{i}", "hips", pts)
        ch.loft(pts, [width, width * 1.05, width * 1.1, width * 1.05], mat, bones, seg=10, side=(1, 0, 0), flat=(1.0, 0.12), n=10, cap1="flat")
        if trim:
            ch.loft([pts[-1] + V((-width, 0.004, 0.02)), pts[-1] + V((width, 0.004, 0.02))], [0.013, 0.013], trim, [bones[-1]], seg=6)
    if front:
        for s in (-1, 1):
            pts = [V((s * 0.08, -0.12 * ch.b["d"], 1.0)), V((s * 0.1, -0.15, 0.85)), V((s * 0.12, -0.16, 1.0 - length * 0.7))]
            ch.loft(pts, [0.075, 0.08, 0.085], mat, ["hips", f"thigh.{'R' if s < 0 else 'L'}"], seg=8, side=(1, 0, 0), flat=(1.0, 0.14), n=8, cap1="flat")


def skirt(ch, mat, length=0.3, n=8, flare=1.4, name="skirt", trim=None):
    for i in range(n):
        a = (i + 0.5) / n * 2 * math.pi
        dx, dy = math.sin(a), -math.cos(a)
        r0 = 0.15 * ch.b["w"]
        top = V((dx * r0, dy * r0 * 0.8, 1.02))
        pts = [top, top + V((dx * 0.04 * flare, dy * 0.03 * flare, -length * 0.5)), top + V((dx * 0.08 * flare, dy * 0.06 * flare, -length))]
        bones = ch.sway(f"{name}{i}", "hips", pts)
        ch.loft(pts, [0.065, 0.08, 0.095], mat, bones, seg=8, side=(dy, -dx, 0), flat=(1.0, 0.15), n=6, cap1="flat")
        if trim:
            ch.ball(pts[-1], 0.02, trim, [bones[-1]])


def scarf(ch, mat, length=0.5):
    ch.torus((0, 0.0, 1.53), 0.085, 0.035, mat, ["chest", "neck"], scale=(1.0, 0.95))
    pts = [V((0.04, 0.09, 1.52)), V((0.06, 0.18, 1.45)), V((0.07, 0.28, 1.5 - length * 0.5)), V((0.06, 0.34, 1.5 - length))]
    bones = ch.sway("scarf", "chest", pts)
    ch.loft(pts, [0.06, 0.065, 0.06, 0.055], mat, bones, seg=8, side=(1, 0, 0), flat=(1.0, 0.2), cap1="flat")


def cape(ch, mat, length=0.8, width=0.2, n=3, trim=None):
    for i in range(n):
        x = (-1 + 2 * (i + 0.5) / n) * width * 0.8
        pts = [V((x, 0.12, 1.47)), V((x * 1.2, 0.18, 1.3)), V((x * 1.4, 0.22, 1.47 - length * 0.6)), V((x * 1.5, 0.25, 1.47 - length))]
        bones = ch.sway(f"cape{i}", "chest", pts)
        ch.loft(pts, [width / n * 1.25, width / n * 1.4, width / n * 1.5, width / n * 1.5], mat, bones, seg=8, side=(1, 0, 0), flat=(1.0, 0.12), n=10, cap1="flat")
        if trim:
            ch.loft([pts[-1] + V((-width / n * 1.4, 0, 0.01)), pts[-1] + V((width / n * 1.4, 0, 0.01))], [0.012, 0.012], trim, [bones[-1]], seg=6)


def goggles(ch, frame="metal", lens="glow:lens", on_eyes=False):
    el = 0.05 if on_eyes else 0.55
    for s in (-1, 1):
        p, n = head_point(ch, s * 0.38, el, 0.012)
        ch.torus(p, 0.036, 0.011, frame, ["head"], axis=n)
        ch.ball(p + n * 0.004, 0.031, lens, ["head"], scale=(1, 1, 0.45), rot=tuple(V((0, 0, 1)).rotation_difference(n).to_euler()))
    hc = head_center(ch)
    ch.torus(hc + V((0, 0.0, (0.05 if on_eyes else 0.07) * ch.b["head"])), 0.142 * ch.b["head"], 0.01, frame, ["head"], axis=(0, 0.25 if not on_eyes else 0, 1))


def visor(ch, mat="glow:visor", frame="metal"):
    hc, hs = head_center(ch), ch.b["head"]
    ch.loft([hc + V((-0.12, -0.07, 0.01)) * 1, hc + V((0, -0.14, 0.01)) * 1, hc + V((0.12, -0.07, 0.01))], [0.03, 0.034, 0.03], mat, ["head"], seg=10,
            side=(0, 0, 1), flat=(1.0, 0.35))


def emblem(ch, mat, z=1.36, r=0.035, kind="cross"):
    p = V((0.06, -0.115 * ch.b["d"] - 0.02, z))
    if kind == "cross":
        ch.box(p, (0.018, 0.012, 0.06), mat, ["chest"], bevel=0.004)
        ch.box(p, (0.06, 0.012, 0.018), mat, ["chest"], bevel=0.004)
    elif kind == "y":     # 항체 모양
        ch.box(p + V((0, 0, -0.018)), (0.014, 0.012, 0.04), mat, ["chest"], bevel=0.004)
        for s in (-1, 1):
            ch.box(p + V((s * 0.014, 0, 0.012)), (0.012, 0.012, 0.035), mat, ["chest"], rot=(0, s * 0.6, 0), bevel=0.004)
    elif kind == "dot":
        ch.ball(p, r, mat, ["chest"], scale=(1, 0.4, 1))
    elif kind == "spikeball":
        ch.ball(p, r, mat, ["chest"], scale=(1, 0.5, 1))
        for k in range(6):
            a = k / 6 * 2 * math.pi
            ch.spike(p + V((math.cos(a) * r, -0.005, math.sin(a) * r)), (math.cos(a), -0.2, math.sin(a)), 0.02, 0.006, mat, ["chest"])


def straps(ch, mat, cross=True):
    d = ch.b["d"]
    ch.loft([(-0.13, -0.11 * d, 1.47), (-0.02, -0.135 * d, 1.3), (0.12, -0.12 * d, 1.1)], [0.016, 0.016, 0.016], mat, ["spine", "chest"], seg=6, side=(0, -1, 0), flat=(1, 0.4))
    ch.loft([(-0.13, 0.11 * d, 1.47), (-0.02, 0.135 * d, 1.3), (0.12, 0.12 * d, 1.1)], [0.016, 0.016, 0.016], mat, ["spine", "chest"], seg=6, side=(0, 1, 0), flat=(1, 0.4))
    if cross:
        ch.loft([(0.13, -0.11 * d, 1.47), (0.02, -0.135 * d, 1.3), (-0.12, -0.12 * d, 1.1)], [0.016, 0.016, 0.016], mat, ["spine", "chest"], seg=6, side=(0, -1, 0), flat=(1, 0.4))


def pouches(ch, mat, n=3):
    for i in range(n):
        a = 0.6 + i * 0.5
        ch.box((math.sin(a) * 0.15 * ch.b["w"], math.cos(a) * 0.13 * ch.b["d"], 0.96), (0.055, 0.04, 0.065), mat, ["hips"], rot=(0, 0, -a), bevel=0.01)


def granules(ch, mat, spots, r=0.022):
    """몸 곳곳에 박힌 과립(세포 소기관 느낌)."""
    for (p, bones) in spots:
        ch.ball(p, r, mat, bones, seg=10, rings=6)


def back_orbs(ch, mats, n=3, size=0.06):
    """등에 달린 핵/소기관 구슬 (세포 모티프)."""
    for i in range(n):
        x = (i - (n - 1) / 2) * size * 1.3
        ch.ball((x, 0.16 * ch.b["d"], 1.35 - abs(x) * 0.4), size, mats[i % len(mats)], ["chest"], scale=(1, 0.8, 1))
    ch.loft([(-(n - 1) / 2 * size * 1.3, 0.16 * ch.b["d"], 1.35), (0, 0.17 * ch.b["d"], 1.37), ((n - 1) / 2 * size * 1.3, 0.16 * ch.b["d"], 1.35)],
            [0.012, 0.012, 0.012], "metal", ["chest"], seg=6)


def tendrils(ch, mat, n, root_parent, roots, dirs, length=0.4, r=0.025, name="ten", tip=None):
    """흔들리는 촉수/편모/돌기."""
    for i in range(n):
        p0 = V(roots[i % len(roots)])
        d = V(dirs[i % len(dirs)]).normalized()
        side = d.cross(V((0, 0, 1))) if abs(d.z) < 0.9 else V((1, 0, 0))
        wav = side.normalized() * 0.04 * (1 if i % 2 else -1)
        pts = [p0, p0 + d * length * 0.33 + wav, p0 + d * length * 0.66 - wav, p0 + d * length + wav * 0.5]
        bones = ch.sway(f"{name}{i}", root_parent, pts)
        ch.loft(pts, [r, r * 0.85, r * 0.6, r * 0.3], mat, bones, seg=8, n=10)
        if tip:
            ch.ball(pts[-1], r * 0.9, tip, [bones[-1]])


# ---------- 무기 (오른손에 고정, 칼날 방향 BLADE) ----------
def _grip():
    return V((-0.25, -0.005, 0.875))


def weapon_blade(ch, blade="blade", guard="accent", grip="sole", length=0.9, width=0.05, curve=0.0, hook=False):
    hb = ["hand.R"]
    g, c = BLADE, _grip()
    ch.loft([c - g * 0.12, c + g * 0.06], [0.018, 0.018], grip, hb, seg=8, cap0="flat", cap1="flat")
    ch.ball(c - g * 0.13, 0.024, guard, hb)
    side = V((1, 0, 0))
    ch.box(c + g * 0.07, (0.03, 0.11, 0.03), guard, hb, rot=(math.atan2(g.y, -g.z), 0, 0), bevel=0.008)
    perp = g.cross(side).normalized()
    pts = [c + g * 0.08, c + g * (0.08 + length * 0.5) + perp * curve * 0.5, c + g * (0.08 + length) + perp * curve]
    ch.loft(pts, [width, width * 0.95, 0.004], blade, hb, seg=6, side=perp, flat=(1.0, 0.18), n=10, cap0="flat", cap1="none")
    if hook:
        tip = pts[-1]
        ch.loft([tip, tip + perp * 0.08 - g * 0.04, tip + perp * 0.1 - g * 0.12], [0.02, 0.015, 0.003], blade, hb, seg=6, side=side, flat=(0.3, 1.0), n=6, cap1="none")


def weapon_spear(ch, shaft="metal", head="blade", length=1.5, head_len=0.25, back=0.45, deco=None):
    hb = ["hand.R"]
    g, c = BLADE, _grip()
    ch.loft([c - g * back, c + g * (length - back)], [0.02, 0.02], shaft, hb, seg=8, cap0="flat", cap1="flat")
    tip0 = c + g * (length - back)
    ch.loft([tip0, tip0 + g * head_len * 0.4, tip0 + g * head_len], [0.03, 0.045, 0.003], head, hb, seg=4, side=(1, 0, 0), flat=(1.0, 0.25), n=6, cap0="flat", cap1="none")
    if deco:
        ch.torus(tip0, 0.03, 0.012, deco, hb, axis=g)
        ch.torus(c - g * back * 0.9, 0.026, 0.01, deco, hb, axis=g)


def weapon_hammer(ch, head="metal", shaft="sole", trim="accent", length=0.85, size=0.13):
    hb = ["hand.R"]
    g, c = BLADE, _grip()
    ch.loft([c - g * 0.15, c + g * length], [0.022, 0.022], shaft, hb, seg=8, cap0="flat", cap1="flat")
    hp = c + g * length
    side = V((1, 0, 0))
    ch.loft([hp - side * size * 1.1, hp + side * size * 1.1], [size * 0.75, size * 0.75], head, hb, seg=14, cap0="flat", cap1="flat")
    for s in (-1, 1):
        ch.torus(hp + side * s * size * 1.0, size * 0.76, 0.015, trim, hb, axis=side)


def weapon_staff(ch, shaft="metal", orb="glow:orb", length=1.3, back=0.3, prongs=True, trim="accent"):
    hb = ["hand.R"]
    g, c = BLADE, _grip()
    ch.loft([c - g * back, c + g * (length - back)], [0.018, 0.02], shaft, hb, seg=8, cap0="flat", cap1="flat")
    top = c - g * back
    ch.ball(top - g * 0.07, 0.06, orb, hb)
    if prongs:
        for k in range(3):
            a = k / 3 * 2 * math.pi
            off = V((math.cos(a), 0, 0)) * 0.05 + g.cross(V((1, 0, 0))).normalized() * math.sin(a) * 0.05
            ch.loft([top, top - g * 0.06 + off, top - g * 0.15 + off * 0.5], [0.012, 0.01, 0.003], trim, hb, seg=6, n=5, cap1="none")


def chain_weapon(ch, bead="beadA", bead2=None, n=9, size=0.05):
    hb = ["hand.R"]
    g, c = BLADE, _grip()
    for i in range(n):
        p = c + g * (0.08 + i * size * 1.7)
        ch.ball(p, size * (1.0 if i < n - 1 else 1.4), bead if (i % 2 == 0 or not bead2) else bead2, hb, seg=12, rings=8)


def claws(ch, mat="blade", side="R", n=3, length=0.18):
    s = -1 if side == "R" else 1
    hb = [f"hand.{side}"]
    c = V((s * 0.25, -0.005, 0.875))
    for i in range(n):
        base = c + V((s * 0.025, -0.02 + i * 0.022 - 0.022, -0.03))
        ch.spike(base, (0, -0.35, -1.0), length, 0.014, mat, hb, bend=(0, -0.04, 0))


def gauntlet(ch, mat, trim, side="R", size=1.0, spikes=0, spike_mat=None):
    s = -1 if side == "R" else 1
    S = side
    ch.loft([(s * 0.245, 0, 1.12), (s * 0.255, -0.01, 1.0), (s * 0.255, 0, 0.92)], [0.075 * size, 0.09 * size, 0.085 * size], mat, [f"forearm.{S}", f"hand.{S}"], seg=14)
    ch.ball((s * 0.255, -0.01, 0.86), 0.085 * size, mat, [f"hand.{S}"], scale=(1.0, 1.1, 1.0))
    for k in range(4):
        ch.ball((s * 0.255 + s * 0.02, -0.07 * size, 0.88 - k * 0.028 * size), 0.026 * size, trim, [f"hand.{S}"])
    ch.torus((s * 0.25, 0, 1.11), 0.078 * size, 0.016, trim, [f"forearm.{S}"])
    for k in range(spikes):
        a = k / max(1, spikes) * math.pi - math.pi / 2
        ch.spike((s * (0.25 + math.cos(a) * 0.07 * size), math.sin(a) * 0.07 * size, 1.03), (s * math.cos(a), math.sin(a), 0.3), 0.08 * size, 0.02, spike_mat or trim, [f"forearm.{S}"])
