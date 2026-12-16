"""잔상 결투 - Blender 캐릭터 템플릿

Blender의 Scripting 탭에서 이 파일을 열고 실행(Run Script)하면
게임이 알아보는 뼈 이름을 가진 아머처와 간단한 캐릭터가 만들어집니다.
이 몸을 지우고 직접 만든 모델로 바꾼 뒤 File > Export > glTF 2.0 (.glb)로 내보내세요.

명령줄에서 바로 .glb를 만들 수도 있습니다:
    blender -b -P afterimage_template.py -- 출력경로.glb

뼈 이름 규칙 (.R = 캐릭터의 오른쪽, 무기를 드는 손)
    hips, spine, chest, (neck), head
    upper_arm.R/L, forearm.R/L, hand.R/L
    thigh.R/L, shin.R/L, foot.R/L
Mixamo 이름(mixamorig:Hips, RightArm, LeftUpLeg ...)도 그대로 인식합니다.
무기는 게임이 오른손(hand.R)에 기본 칼을 쥐여 줍니다.
직접 만든 무기를 쓰려면 이름에 weapon 을 넣고 hand.R 뼈에 붙이세요 (그러면 기본 칼은 숨겨집니다).
캐릭터는 Blender 정면(-Y 방향)을 바라보게 두고, 발을 바닥(Z=0)에 맞추세요.
"""
import sys
import bpy
import bmesh
from mathutils import Matrix, Vector

BONES = [  # 이름, 부모, 머리, 꼬리 (Blender 좌표: Z 위, 캐릭터는 -Y를 봄, 오른쪽은 -X)
    ("hips", None, (0, 0, 0.98), (0, 0, 1.06)),
    ("spine", "hips", (0, 0, 1.04), (0, 0, 1.26)),
    ("chest", "spine", (0, 0, 1.26), (0, 0, 1.54)),
    ("neck", "chest", (0, 0, 1.54), (0, 0, 1.62)),
    ("head", "neck", (0, 0, 1.62), (0, 0, 1.9)),
]
for s, x in (("R", -1), ("L", 1)):
    BONES += [
        (f"shoulder.{s}", "chest", (x * 0.05, 0, 1.5), (x * 0.22, 0, 1.5)),
        (f"upper_arm.{s}", f"shoulder.{s}", (x * 0.24, 0, 1.5), (x * 0.45, 0, 1.29)),
        (f"forearm.{s}", f"upper_arm.{s}", (x * 0.45, 0, 1.29), (x * 0.64, 0, 1.1)),
        (f"hand.{s}", f"forearm.{s}", (x * 0.64, 0, 1.1), (x * 0.71, 0, 1.03)),
        (f"thigh.{s}", "hips", (x * 0.11, 0, 0.96), (x * 0.11, 0, 0.5)),
        (f"shin.{s}", f"thigh.{s}", (x * 0.11, 0, 0.5), (x * 0.11, 0, 0.07)),
        (f"foot.{s}", f"shin.{s}", (x * 0.11, 0, 0.07), (x * 0.11, -0.16, 0.02)),
    ]

# 뼈마다 붙일 몸 조각: 뼈 이름, 모양, 반지름, 재질
PARTS = [
    ("hips", "ball", 0.17, "pants"), ("spine", "tube", 0.15, "coat2"), ("chest", "tube", 0.2, "coat"),
    ("neck", "tube", 0.06, "skin"), ("head", "ball", 0.16, "skin"),
]
for s in "RL":
    PARTS += [
        (f"upper_arm.{s}", "tube", 0.075, "coat"), (f"forearm.{s}", "tube", 0.065, "coat2"),
        (f"hand.{s}", "ball", 0.08, "boot"), (f"thigh.{s}", "tube", 0.095, "pants"),
        (f"shin.{s}", "tube", 0.08, "pants"), (f"foot.{s}", "tube", 0.08, "boot"),
    ]
COLORS = {"coat": (0.9, 0.55, 0.05), "coat2": (0.35, 0.18, 0.02), "pants": (0.05, 0.05, 0.08),
          "skin": (1.0, 0.72, 0.55), "boot": (0.03, 0.03, 0.04), "hair": (0.02, 0.02, 0.03)}


def material(name):
    m = bpy.data.materials.get("duel_" + name) or bpy.data.materials.new("duel_" + name)
    m.diffuse_color = (*COLORS[name], 1)
    if hasattr(m, "use_nodes") and not m.use_nodes:
        m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF") if m.node_tree else None
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*COLORS[name], 1)
        bsdf.inputs["Roughness"].default_value = 1.0
    return m


def build(clear=True):
    if clear:
        bpy.ops.wm.read_factory_settings(use_empty=True)
    arm_data = bpy.data.armatures.new("DuelRig")
    arm = bpy.data.objects.new("DuelRig", arm_data)
    bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.object.mode_set(mode="EDIT")
    for name, parent, head, tail in BONES:
        b = arm_data.edit_bones.new(name)
        b.head, b.tail = head, tail
        if parent:
            b.parent = arm_data.edit_bones[parent]
    bpy.ops.object.mode_set(mode="OBJECT")

    mesh = bpy.data.meshes.new("DuelBody")
    body = bpy.data.objects.new("DuelBody", mesh)
    bpy.context.scene.collection.objects.link(body)
    mats = list(COLORS)
    for k in mats:
        mesh.materials.append(material(k))
    bm = bmesh.new()
    deform = bm.verts.layers.deform.verify()
    lookup = {n: (Vector(h), Vector(t)) for n, _, h, t in BONES}
    group_index = {}

    def add(bone, shape, r, mat, extra=None):
        h, t = lookup[bone]
        d = t - h
        rot = d.to_track_quat("Z", "Y").to_matrix().to_4x4()
        if shape == "ball":
            res = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=r)
            m = Matrix.Translation((h + t) / 2) @ rot
        else:
            res = bmesh.ops.create_cone(bm, segments=12, radius1=r, radius2=r * 0.85, depth=d.length + r, cap_ends=True)
            m = Matrix.Translation((h + t) / 2) @ rot
        if extra:
            m = m @ extra
        verts = res["verts"]
        bmesh.ops.transform(bm, matrix=m, verts=verts)
        gi = group_index.setdefault(bone, len(group_index))
        for v in verts:
            v[deform][gi] = 1.0
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = mats.index(mat)
            f.smooth = True

    for p in PARTS:
        add(*p)
    # 머리카락 덩어리
    add("head", "ball", 0.17, "hair", Matrix.Translation((0, 0.02, 0.05)))
    bm.to_mesh(mesh)
    bm.free()
    for bone, gi in sorted(group_index.items(), key=lambda x: x[1]):
        body.vertex_groups.new(name=bone)
    body.parent = arm
    mod = body.modifiers.new("Armature", "ARMATURE")
    mod.object = arm

    return arm


def export(path):
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", export_yup=True, export_apply=False)


if __name__ == "__main__":
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    build(clear=bool(argv))
    if argv:
        export(argv[0])
        print("exported", argv[0])
