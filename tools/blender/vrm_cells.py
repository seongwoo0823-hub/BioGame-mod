"""VRM 아바타 하나로 면역 세포 캐릭터 10종을 만들어 게임용 .glb 로 내보냄

    blender -b -P vrm_cells.py -- <입력.vrm> <출력폴더> [--preview] [캐릭터id ...]

하는 일
  1. VRM(VRoid Studio 내보내기)을 가져와 휴머노이드 뼈를 게임 뼈 이름으로 바꿈
     (hips · spine · chest · head · upper_arm.R · forearm.R · hand.R · thigh.R · shin.R · foot.R …)
     머리카락/코트 흔들림 뼈(J_Sec_*)는 sway_<이름>_<번호> 로 바꿔 게임에서 흔들리게 함
  2. 텍스처 아틀라스를 부위별(머리카락 · 윗옷 · 아래옷 · 신발 · 눈동자)로 나눠 캐릭터 색으로 다시 칠함
     부위 구분은 각 면이 어느 뼈에 붙어 있는지로 판단하므로 다른 VRoid 모델에도 그대로 쓸 수 있음
  3. immune_art.py 의 장비(무기 · 헬멧 · 모자 · 갑옷 · 산소통 · 드론 …)를 만들어
     기본 리그 → VRM 리그로 뼈마다 위치/굵기를 옮겨 붙임
  4. 텍스처를 1024px WebP 로 줄이고 표정 모프를 빼서 가볍게 내보냄
  --preview : 캐릭터마다 정면 렌더 <id>_vrm.png 도 저장

기본 모델: VRoid Studio 에서 내보낸 VRM (메타데이터의 저작자 표기를 README 에 남겨 주세요)
"""
import json
import math
import os
import re
import struct
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector as V  # noqa: E402

import cell_fighters_lib as L  # noqa: E402
import immune_art as A  # noqa: E402  (장비 부품 + 0xRRGGBB 재질 지원)
from cell_fighters_lib import Char, head_center  # noqa: E402

TEX = 1024           # 내보낼 텍스처 크기

# ----------------------------------------------------------------------
#  뼈 이름: VRM 휴머노이드 → 게임
# ----------------------------------------------------------------------
HUMAN = {"hips": "hips", "spine": "spine", "chest": "chest", "upperChest": "upper_chest", "neck": "neck", "head": "head"}
for _vs, _gs in (("right", "R"), ("left", "L")):
    HUMAN.update({f"{_vs}Shoulder": f"shoulder.{_gs}", f"{_vs}UpperArm": f"upper_arm.{_gs}", f"{_vs}LowerArm": f"forearm.{_gs}",
                  f"{_vs}Hand": f"hand.{_gs}", f"{_vs}UpperLeg": f"thigh.{_gs}", f"{_vs}LowerLeg": f"shin.{_gs}",
                  f"{_vs}Foot": f"foot.{_gs}", f"{_vs}Toes": f"toe.{_gs}", f"{_vs}MiddleProximal": f"middle.{_gs}"})
# 각 뼈의 방향을 정하는 다음 관절
NEXT = {"hips": "spine", "spine": "chest", "chest": "upper_chest", "upper_chest": "neck", "neck": "head"}
for _s in "RL":
    NEXT.update({f"shoulder.{_s}": f"upper_arm.{_s}", f"upper_arm.{_s}": f"forearm.{_s}", f"forearm.{_s}": f"hand.{_s}",
                 f"hand.{_s}": f"middle.{_s}", f"thigh.{_s}": f"shin.{_s}", f"shin.{_s}": f"foot.{_s}", f"foot.{_s}": f"toe.{_s}"})
# 기본 리그(cell_fighters_lib) 뼈 → VRM 뼈
LIB2VRM = {"chest": "upper_chest"}
# 기본 리그에서 몸통/팔다리 굵기 (부위별 굵기 비율 계산용)
LIB_R = {"hips": 0.15, "spine": 0.13, "chest": 0.155, "neck": 0.05, "upper_arm": 0.066, "forearm": 0.054, "thigh": 0.088, "shin": 0.062}


def read_vrm(path):
    b = open(path, "rb").read()
    ln = struct.unpack("<I", b[12:16])[0]
    j = json.loads(b[20:20 + ln])
    return j, b, 20 + ln + 8


# ======================================================================
#  캐릭터 설정: VRM 다시 칠할 색 + 장비
#   tint: hair / top / bottom / shoes / iris  (없으면 원래 색 유지)
# ======================================================================
def gear_macrophage(ch):
    A.knight_helmet(ch, "top", "metal")
    for k in range(3):
        s = -1 if k % 2 else 1
        pts = [V((s * 0.12, 0.17, 1.45)), V((s * 0.22, 0.26, 1.62 + k * 0.05)), V((s * 0.32, 0.2, 1.75 + k * 0.04)), V((s * 0.38, 0.12, 1.7))]
        ch.loft(pts, [0.03, 0.03, 0.028, 0.02], "glow:glowg", ["chest"], seg=10)
    A.garment(ch, "top", 1.2, 1.53, grow=1.2)
    A.glow_core(ch, (0, -0.2, 1.34), 0.06, "glow:glowg", "metal", ["chest"])
    for s in (-1, 1):
        S = A.side(s)
        ch.ball((s * 0.25, 0.0, 1.5), 0.13, "top", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05, 0.8))
        ch.torus((s * 0.25, 0.0, 1.44), 0.12, 0.016, "metal", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05))
        A.spikes_on(ch, (s * 0.27, 0.02, 1.55), [(s * 0.5, -0.4, 1.0), (s * 0.6, 0.3, 0.9), (s * 1.0, 0.0, 0.4)], 0.1, 0.025, "bottom", ["chest", f"upper_arm.{S}"])
        L.gauntlet(ch, "top2", "metal", S, 1.1)
    A.knee_guard(ch, "top", "metal", 1.25)
    L.belt(ch, "accent", "metal", z=1.0, r=0.16)
    L.straps(ch, "accent", cross=True)
    A.hammer(ch, -1, "top", "glow:glowg", "metal", "accent", length=0.95, size=0.12, d=V((-0.25, 0.1, 0.96)))
    A.tower_shield(ch, 1, "top", "bottom", "glow:glowg", "glow:crack")


def gear_killer_t(ch):
    L.scarf(ch, "scarf", 0.7)
    for k in range(2):
        pts = [V((-0.05, 0.1, 1.52)), V((-0.25 - k * 0.05, 0.2, 1.58 - k * 0.05)), V((-0.5 - k * 0.08, 0.25, 1.62 - k * 0.1)), V((-0.75, 0.3, 1.6 - k * 0.18))]
        ch.loft(pts, [0.05, 0.055, 0.045, 0.01], "scarf", ["chest"], seg=8, side=(0, 0, 1), flat=(1.0, 0.18))
    for s in (-1, 1):
        A.bracer(ch, "metal", "accent", s)
    A.leather_rig(ch, "accent", "metal", pouch=0x5a4a3a, thigh=False)
    A.knee_guard(ch, "accent", "metal")
    A.katana(ch, -1, "glow:blueb", "metal", length=0.8, curve=0.08)
    A.katana(ch, 1, "glow:purpb", "metal", length=0.8, curve=0.08)


def gear_helper_t(ch):
    A.headset(ch, "band", "cup")
    L.straps(ch, "accent", cross=False)
    A.leather_rig(ch, "accent", "metal", n_pouch=2, thigh=False)
    A.flag_spear(ch, -1, "metal", "banner", "glow:line", "glow:crystal", "accent")


def gear_b_cell(ch):
    A.robot_helmet(ch, "top", "accent", "glow:visor", "metal")
    A.garment(ch, "top", 1.2, 1.53, grow=1.18)
    ch.ball((0, -0.17, 1.33), 0.11, "accent", ["chest"], scale=(1.2, 0.35, 0.6))
    A.glow_core(ch, (0.0, -0.2, 1.33), 0.03, "glow:glowb", "metal", ["chest"])
    for s in (-1, 1):
        S = A.side(s)
        ch.ball((s * 0.25, 0.0, 1.49), 0.12, "top", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05, 0.85))
        ch.torus((s * 0.25, 0.0, 1.43), 0.11, 0.016, "accent", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05))
        L.gauntlet(ch, "top", "accent", S, 1.05)
        ch.box((s * 0.1, -0.1, 0.3), (0.05, 0.02, 0.12), "glow:glowb", [f"shin.{S}"], bevel=0.005)
    L.emblem(ch, "accent", 1.5, 0.03, kind="y")
    A.knee_guard(ch, "top", "accent", 1.2)
    ch.box((0, 0.2, 1.32), (0.28, 0.14, 0.3), "top", ["chest"], bevel=0.05)
    ch.box((0.06, 0.21, 1.38), (0.11, 0.14, 0.09), "glow:glowb", ["chest"], bevel=0.02)
    A.tube(ch, (0.12, 0.24, 1.46), (0.13, 0.25, 1.9), 0.008, "metal", ["chest"], seg=6)
    A.rifle(ch, "metal", "dark", "glow:glowb", s=-1)


def gear_erythrocyte(ch):
    A.newsboy_cap(ch, "tank", "hair2", "metal")
    A.leather_rig(ch, "accent", "metal", pouch=0x8a5a38, n_pouch=2, z=0.97, thigh=False)
    A.knee_guard(ch, "accent", "metal", 1.0)
    A.oxygen_tanks(ch, "tank", "metal", "gauge")
    for s in (-1, 1):   # 롤러스케이트 바퀴만 (신발은 VRM 것을 칠해서 씀)
        x = s * 0.1
        fb = [f"foot.{A.side(s)}"]
        ch.box((x, -0.06, -0.005), (0.09, 0.26, 0.025), "metal", fb, bevel=0.008)
        for k in range(4):
            p = V((x, 0.05 - k * 0.075, -0.045))
            A.tube(ch, p - V((0.03, 0, 0)), p + V((0.03, 0, 0)), 0.033, "wheel", fb, seg=14)
        ch.spike(V((x, 0.14, -0.03)), (0, 1, 0.2), 0.14, 0.035, "glow:flame", fb, seg=8)


def gear_platelet(ch):
    A.hard_hat(ch, "hat", "accent")
    L.belt(ch, "accent", "metal", z=1.0, r=0.16)
    L.pouches(ch, "accent", 2)
    for s in (-1, 1):
        ch.loft([(s * 0.248, 0, 1.0), (s * 0.252, 0, 0.92)], [0.058, 0.06], "glove", [f"forearm.{A.side(s)}"], seg=12, cap0="none")
    A.wrench(ch, -1, "metal", "dark")
    c, hb = A.grip(1)
    A.ribbon(ch, [c, c + V((0.2, -0.1, 0.15)), c + V((0.45, 0.0, 0.05)), c + V((0.6, -0.1, 0.3)), c + V((0.7, 0.05, 0.55))], 0.035, ["glow:tapeY", "tapeK"], hb)
    A.ribbon(ch, [c, c + V((0.15, -0.15, -0.15)), c + V((0.4, -0.05, -0.3)), c + V((0.62, -0.12, -0.45))], 0.03, ["glow:tapeY", "tapeK"], hb)
    for k in range(5):
        pts = [c, c + V((0.15 + k * 0.03, -0.05 + k * 0.03, 0.1 - k * 0.07)), c + V((0.4 + k * 0.05, 0.0, 0.25 - k * 0.12)), c + V((0.55 + k * 0.04, -0.05, 0.4 - k * 0.15))]
        ch.loft(pts, [0.008, 0.006, 0.005, 0.002], "fibrin", hb, seg=5, n=8, cap1="none")


def gear_nk(ch):
    A.face_mask(ch, "mask")
    ch.torus((0, 0, 1.54), 0.09, 0.03, "scarf", ["neck", "chest"])
    for k in range(2):
        pts = [V((0.03, 0.1, 1.56)), V((0.2, 0.25, 1.68 + k * 0.03)), V((0.45, 0.32, 1.75 - k * 0.04)), V((0.7, 0.35, 1.78 - k * 0.12))]
        ch.loft(pts, [0.045, 0.05, 0.04, 0.008], "scarf", ["chest"], seg=8, side=(0, 0, 1), flat=(1.0, 0.18))
    for s in (-1, 1):
        A.bracer(ch, "glove", "strap", s, 1.05)
    A.leather_rig(ch, "strap", "metal", pouch=0x3a2c44, n_pouch=2, z=1.0, thigh=False)
    A.knee_guard(ch, "metal", None, 1.0)
    A.dagger(ch, -1, "glow:purp", "sole", 0.4)
    A.dagger(ch, 1, "glow:purp", "sole", 0.4)


def gear_dendritic(ch):
    A.antlers(ch, "hair2", 5)
    L.scarf(ch, "scarf", 0.6)
    ch.torus((0, -0.01, 1.5), 0.11, 0.04, "scarf", ["neck", "chest"], scale=(1.0, 0.95))
    L.cape(ch, "cloak", 0.95, 0.24, 4)
    for k in range(4):
        ch.ball((0.07 - (k % 2) * 0.14, -0.15, 1.38 - k * 0.08), 0.014, "glow:node", ["chest"])
    for s in (-1, 1):
        A.bracer(ch, "accent", "metal", s, 0.95)
    A.leather_rig(ch, "accent", "metal", pouch=0x5a4a38, n_pouch=3, thigh=False)
    A.knee_guard(ch, "accent", "metal", 1.0)
    A.drone(ch, (-0.62, -0.05, 1.75), "drone", "glow:node")
    A.drone(ch, (0.65, -0.05, 1.85), "drone", "glow:node")


def gear_neutrophil(ch):
    A.beard(ch, "hair", "hair2")
    L.straps(ch, "accent", cross=True)
    for s in (-1, 1):
        S = A.side(s)
        ch.spike(V((s * 0.3, 0, 1.5)), (s * 0.6, 0, 1.0), 0.08, 0.025, "metal", ["chest", f"upper_arm.{S}"])
        for k in range(4):
            ch.torus((s * 0.25, 0, 1.06 - k * 0.035), 0.06, 0.014, "glove", [f"forearm.{S}"])
    A.leather_rig(ch, "accent", "metal", pouch=0x5a3a28, n_pouch=3, z=0.99, thigh=False)
    A.drill_spear(ch, -1, "accent", "drill", "blood", "metal", length=1.8, d=V((-0.55, -0.15, -0.82)))


def gear_memory_t(ch):
    A.glasses(ch, "frame")
    for k in range(4):
        ch.loft([(-0.05 + k * 0.033, -0.12, 1.45), (-0.06 + k * 0.04, -0.125, 1.25), (-0.03 + k * 0.02, -0.12, 1.05)], [0.004] * 3, "glow:circuit", ["chest", "spine", "hips"], seg=5)
    for s in (-1, 1):
        ch.torus((s * 0.25, 0, 0.98), 0.065, 0.016, "glow:circuit", [f"forearm.{A.side(s)}"])
    for x, y, z, w, h in ((-0.62, -0.05, 1.55, 0.3, 0.38), (-0.55, -0.2, 1.05, 0.22, 0.28), (0.62, -0.1, 1.6, 0.3, 0.26), (0.66, 0.1, 1.05, 0.22, 0.3)):
        A.holo_panel(ch, (x, y, z), (w, h), (-x * 0.6, -1, 0), "glow:holo", "glow:holo2", ["chest"])
    c, hb = A.grip(1)
    A.holo_panel(ch, c + V((0.05, -0.12, 0.08)), (0.22, 0.28), (0.2, -1, 0.3), "glow:holo", "glow:holo2", hb)


CHARS = {
    "macrophage": dict(tint=dict(hair=0x9a9a90, top=0xdcd9c6, bottom=0xa9a898, shoes=0xb4b2a2, iris=0x5fd07a), gear=gear_macrophage, head_scale=1.25,
                       colors=dict(top=0xdcd9c6, top2=0xc9c6b2, bottom=0xa9a898, accent=0x6b4a32, metal=0x8e9188, glowg=0x7dff9a, crack=0x5fe07a, sole=0x3a3a36)),
    "killer_t": dict(tint=dict(hair=0x16171c, top=0x2a2c33, bottom=0x25262b, shoes=0x1c1e23, iris=0x8a2a3a), gear=gear_killer_t,
                     colors=dict(scarf=0x1c1d22, accent=0x4b454c, metal=0x8a96a6, blueb=0x8fd8ff, purpb=0xc77dff)),
    "helper_t": dict(tint=dict(hair=0xf0d27a, top=0x3e5f81, bottom=0x2c3b52, shoes=0x3a2c22, iris=0x3a8ed0), gear=gear_helper_t,
                     colors=dict(accent=0x6a4c34, metal=0xb0b6be, band=0x2b4f8a, cup=0x3e7fd0, banner=0x3d7fd6, line=0x7fe6ff, crystal=0x9ff0ff)),
    "b_cell": dict(tint=dict(hair=0x3a4a5a, top=0xeef1f2, bottom=0x3d6fa8, shoes=0xeef1f2, iris=0x5fd0ff), gear=gear_b_cell, head_scale=1.25,
                   colors=dict(top=0xeef1f2, accent=0x3d7fc0, metal=0x5b6068, dark=0x3a3e44, visor=0x5fd0ff, glowb=0x5fe6ff)),
    "erythrocyte": dict(tint=dict(hair=0xb6402f, top=0xc8443a, bottom=0xb8352e, shoes=0xa8302a, iris=0xa04a22), gear=gear_erythrocyte, head_scale=1.12,
                        colors=dict(hair2=0x8e2a22, accent=0x7a4a30, metal=0xb8a48a, tank=0xc0322c, gauge=0xf4efe2, wheel=0xd8482e, flame=0xffa040)),
    "platelet": dict(tint=dict(hair=0xf2cf6a, top=0x4a78c0, bottom=0xe2a83a, shoes=0xd03a32, iris=0x3aa6d8), gear=gear_platelet, scale=0.86, head_scale=1.12, head_lift=0.045,
                     colors=dict(accent=0x6a4a2a, metal=0xc8ccd2, dark=0x3a3434, hat=0xe8b83a, lens=0x6fd0ff, glove=0x9a6a3a, tapeY=0xf2d03a, tapeK=0x222222, fibrin=0xf4f4ee)),
    "nk": dict(tint=dict(hair=0xf2eef6, top=0x2a2430, bottom=0x3a2448, shoes=0x5a3078, iris=0xb85cff), gear=gear_nk,
               colors=dict(mask=0x7a3fa0, scarf=0x8a4ab8, glove=0x1a1720, strap=0x7a4a9a, metal=0x8a8a96, purp=0xc77dff, sole=0x15121a)),
    "dendritic": dict(tint=dict(hair=0xeeeadc, top=0xbcb4a2, bottom=0x34312f, shoes=0x3a3430, iris=0x7a8a96), gear=gear_dendritic,
                      colors=dict(hair2=0xd6d0bc, accent=0x6a5440, metal=0x9aa0a4, cloak=0xe9e7da, scarf=0xf4f2ea, node=0x6fe6ff, drone=0xe8ecee)),
    "neutrophil": dict(tint=dict(hair=0xece6de, top=0x8a5a3a, bottom=0xd8cbbb, shoes=0x4a3a30, iris=0x5a3a2a), gear=gear_neutrophil, head_lift=-0.02,
                       colors=dict(hair=0xece6de, hair2=0xc8c0b6, accent=0x6a4430, metal=0x9aa0a6, glove=0x5a3a28, blood=0xa82a24, drill=0xc8ccd0)),
    "memory_t": dict(tint=dict(hair=0x6fd0dc, top=0xeef1f3, bottom=0x22272e, shoes=0x22272e, iris=0x3aa6b8), gear=gear_memory_t,
                     colors=dict(frame=0x3a3a44, circuit=0x5fe6ff, holo=0x2fb8d8, holo2=0x9ff4ff)),
}


# ======================================================================
#  1. VRM 가져오기 + 뼈 이름 바꾸기
# ======================================================================
def import_vrm(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    j, raw, bin0 = read_vrm(path)
    tmp = os.path.join(bpy.app.tempdir or "/tmp", "vrm_in.glb")
    with open(tmp, "wb") as f:
        f.write(raw)
    bpy.ops.import_scene.gltf(filepath=tmp)
    for o in list(bpy.data.objects):        # 가져오기가 만든 뼈 모양용 구체 · 끝점 빈 객체 정리
        if o.type == "EMPTY" or (o.type == "MESH" and not o.find_armature()):
            bpy.data.objects.remove(o)
    arm = next(o for o in bpy.data.objects if o.type == "ARMATURE")
    vrm = j["extensions"].get("VRMC_vrm") or {}
    human = vrm.get("humanoid", {}).get("humanBones", {})
    rename = {}
    for k, v in human.items():
        if k in HUMAN:
            rename[j["nodes"][v["node"]]["name"]] = HUMAN[k]
    for b in arm.data.bones:
        m = re.match(r"J_Sec_(.+?)_?(\d+)$", b.name)
        if b.name in rename:
            continue
        if m and "Bust" not in b.name and "end" not in m.group(1):
            rename[b.name] = "sway_%s_%d" % (re.sub(r"[^a-z0-9]", "", m.group(1).lower()), max(0, int(m.group(2)) - 1))
    for o in bpy.data.objects:
        if o.type == "MESH":
            for g in o.vertex_groups:
                if g.name in rename:
                    g.name = rename[g.name]
    for b in arm.data.bones:
        if b.name in rename:
            b.name = rename[b.name]
    return j, raw, bin0, arm, vrm.get("meta", {})


def joint(arm, name):
    b = arm.data.bones.get(name)
    return arm.matrix_world @ b.head_local if b else None


def frame(h, t):
    """뼈 좌표계: y=뼈 방향, z=앞(-Y)에 가까운 축."""
    y = (t - h).normalized()
    ref = V((0, -1, 0)) if abs(y.y) < 0.9 else V((0, 0, 1))
    x = y.cross(ref).normalized()
    z = x.cross(y).normalized()
    return Matrix((x, y, z)).transposed()


def vrm_frames(arm):
    F = {}
    for name in ["hips", "spine", "chest", "upper_chest", "neck", "head"] + [f"{n}.{s}" for s in "RL" for n in ("shoulder", "upper_arm", "forearm", "hand", "thigh", "shin", "foot")]:
        h = joint(arm, name)
        if h is None:
            continue
        nxt = NEXT.get(name)
        t = joint(arm, nxt) if nxt else None
        if t is None or (t - h).length < 1e-4:
            if name == "head":
                t = h + V((0, 0, 0.2))
            elif name.startswith("hand"):
                t = h + (h - joint(arm, "forearm." + name[-1])).normalized() * 0.08
            else:
                t = h + V((0, 0, 0.1))
        F[name] = (h, t, frame(h, t))
    return F


def lib_frames(ch):
    F = {}
    for name, parent, h, t in ch.bones:
        h, t = V(h), V(t)
        F[name] = (h, t, frame(h, t))
    return F


def limb_radius(arm, meshes, bone, F):
    """VRM 몸에서 그 뼈에 주로 붙은 정점들의 뼈 축까지 거리 중앙값 = 굵기."""
    h, t, _ = F[bone]
    ds = []
    for o in meshes:
        gi = o.vertex_groups.get(bone)
        if not gi:
            continue
        for v in o.data.vertices:
            w = max(((g.weight, g.group) for g in v.groups), default=(0, -1))
            if w[1] == gi.index and w[0] > 0.6:
                ds.append(L.seg_dist(o.matrix_world @ v.co, h, t))
    ds.sort()
    return ds[len(ds) // 2] if ds else None


# ======================================================================
#  2. 텍스처 다시 칠하기
# ======================================================================
def face_class(o, dom, hips_z=None):
    """면마다 부위: hair / eye / top / bottom / shoes / other.
    머리카락 · 눈 · 신발은 붙은 뼈로, 윗옷/아래옷은 허리 높이(hips 관절)로 나눔 (원피스 · 기모노도 깔끔하게)."""
    out = []
    mw = o.matrix_world
    for p in o.data.polygons:
        names = [dom[v] for v in p.vertices]
        best = max(set(names), key=names.count)
        if best.startswith("sway_hair") or (best == "head" and o.name != "Face"):
            c = "hair"
        elif "FaceEye" in best:
            c = "eye"
        elif best.startswith(("foot", "toe")):
            c = "shoes"
        elif o.name == "Face" or best in ("head", "neck"):
            c = "other"
        elif hips_z is not None:
            z = (mw @ p.center).z
            arm_ = best.startswith(("upper_arm", "forearm", "hand", "shoulder"))
            c = "bottom" if (z < hips_z - 0.04 and not arm_) else "top"
        else:
            c = "bottom" if best.startswith(("thigh", "shin")) else "top"
        out.append(c)
    return out


def dominant_groups(o):
    names = {g.index: g.name for g in o.vertex_groups}
    dom = []
    for v in o.data.vertices:
        w = max(((g.weight, g.group) for g in v.groups), default=(0, -1))
        dom.append(names.get(w[1], ""))
    return dom


def recolor_image(img, masks, tint):
    from PIL import Image, ImageChops
    import colorsys
    px = img.convert("RGBA")
    W, H = px.size
    r, g, b, a = px.split()
    out = px.copy()
    for part, mask in masks.items():
        col = tint.get(part)
        if col is None or mask.getbbox() is None:
            continue
        m = mask.resize((W, H))
        tr, tg, tb = ((col >> 16) & 255) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255
        lum = Image.merge("RGB", (r, g, b)).convert("L")
        if part in ("top", "bottom", "shoes"):   # 피부색 텍셀은 그대로 (팔 · 다리 맨살)
            hsv = Image.merge("RGB", (r, g, b)).convert("HSV")
            hh, ss, vv = hsv.split()
            skin = Image.eval(hh, lambda x: 255 if 5 <= x <= 30 else 0)
            skin = ImageChops.multiply(skin, Image.eval(ss, lambda x: 255 if x > 50 else 0))
            m = ImageChops.subtract(m, skin)
        if part == "eye":                         # 흰자/하이라이트/동공 테두리는 그대로
            m = ImageChops.multiply(m, Image.eval(lum, lambda x: 255 if 25 < x < 215 else 0))
        stat = [v for v, k in zip(lum.getdata(), m.getdata()) if k > 128] if part != "eye" else [60, 200]
        if not stat:
            continue
        stat.sort()
        lo, hi = stat[len(stat) // 50], stat[-len(stat) // 50 - 1]
        span = max(8, hi - lo)
        k = 0.68 if part == "hair" else 0.45            # 원래 검은 머리 → 밝은 색도 칙칙하지 않게
        dark = (tr * k, tg * (k - 0.03), tb * (k + 0.05))
        lite = (min(1, tr * 1.12 + 0.04), min(1, tg * 1.12 + 0.04), min(1, tb * 1.12 + 0.04))

        def ch(i):
            lut = []
            for x in range(256):
                t = min(1.0, max(0.0, (x - lo) / span))
                t = t ** 0.85
                lut.append(int(255 * (dark[i] + (lite[i] - dark[i]) * t)))
            return lum.point(lut)
        new = Image.merge("RGBA", (ch(0), ch(1), ch(2), a))
        out = Image.composite(new, out, m)
    return out


def build_masks(objs, size=1024, hips_z=None):
    """재질(이미지)별로 부위 마스크를 UV 삼각형으로 그림."""
    from PIL import Image, ImageDraw
    masks = {}
    for o in objs:
        dom = dominant_groups(o)
        cls = face_class(o, dom, hips_z)
        uv = o.data.uv_layers.active.data
        for p, c in zip(o.data.polygons, cls):
            mat = o.data.materials[p.material_index]
            key = (mat.name, c)
            if key not in masks:
                masks[key] = Image.new("L", (size, size), 0)
            pts = [(uv[li].uv.x * size, (1 - uv[li].uv.y) * size) for li in p.loop_indices]
            ImageDraw.Draw(masks[key]).polygon(pts, fill=255)
    out = {}
    for (mname, c), m in masks.items():
        out.setdefault(mname, {})[c] = m
    # 같은 UV 를 여러 부위가 공유하면 머리카락 · 눈을 우선
    from PIL import ImageChops
    for mname, d in out.items():
        for hi in ("hair", "eye"):
            if hi in d:
                for k in list(d):
                    if k not in (hi, "hair", "eye"):
                        d[k] = ImageChops.subtract(d[k], d[hi])
    return out


def base_image(mat):
    """베이스 색 텍스처. VRM(MToon → 언릿)은 Principled 없이 이미지 노드 하나로 들어옴."""
    nt = mat.node_tree
    bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
    node = None
    if bsdf and bsdf.inputs["Base Color"].links:
        node = bsdf.inputs["Base Color"].links[0].from_node
        while node and node.type != "TEX_IMAGE":
            ins = [i for i in node.inputs if i.links]
            node = ins[0].links[0].from_node if ins else None
    if node is None:
        node = next((n for n in nt.nodes if n.type == "TEX_IMAGE" and n.image), None)
    return (node.image if node else None), bsdf


def slim_material(mat):
    """게임은 베이스 색만 씀: 노멀/발광 텍스처 연결을 끊어 파일을 줄임."""
    img, bsdf = base_image(mat)
    if not bsdf:
        return
    for key in ("Normal", "Emission Color"):
        inp = bsdf.inputs.get(key)
        if inp:
            for l in list(inp.links):
                mat.node_tree.links.remove(l)
    if bsdf.inputs.get("Emission Strength"):
        bsdf.inputs["Emission Strength"].default_value = 0.0


def pil_from_bpy(img):
    import numpy as np
    from PIL import Image
    w, h = img.size
    buf = np.empty(w * h * 4, dtype=np.float32)
    img.pixels.foreach_get(buf)
    arr = (np.clip(buf, 0, 1) * 255 + 0.5).astype(np.uint8).reshape(h, w, 4)[::-1]
    return Image.fromarray(arr, "RGBA")


def bpy_from_pil(pim, name):
    import numpy as np
    arr = np.asarray(pim.convert("RGBA"), dtype=np.float32)[::-1] / 255.0
    h, w = arr.shape[:2]
    img = bpy.data.images.new(name, w, h, alpha=True)
    img.pixels.foreach_set(arr.ravel())
    img.file_format = "WEBP"
    img.pack()
    return img


def recolor(meshes, tint, cid, hips_z=None):
    masks = build_masks(meshes, hips_z=hips_z)
    done = {}
    for o in meshes:
        for mat in o.data.materials:
            if not mat or mat.name in done:
                continue
            img, bsdf = base_image(mat)
            if not img:
                continue
            pim = pil_from_bpy(img).resize((TEX, TEX))
            new = recolor_image(pim, masks.get(mat.name, {}), tint)
            nimg = bpy_from_pil(new, f"{cid}_{mat.name[:20]}")
            for n in mat.node_tree.nodes:
                if n.type == "TEX_IMAGE" and n.image == img:
                    n.image = nimg
            slim_material(mat)
            done[mat.name] = nimg


# ======================================================================
#  3. 장비 옮겨 붙이기 (기본 리그 → VRM 리그)
# ======================================================================
def root_bone(ch, name):
    par = {b[0]: b[1] for b in ch.bones}
    while name.startswith("sway_") and par.get(name):
        name = par[name]
    return name


def transfer_gear(ch, arm, meshes, cid, head_scale=1.0, head_lift=0.0):
    FV, FL = vrm_frames(arm), lib_frames(ch)
    # 전체 크기: 목 높이 비율 / 머리 크기: 얼굴 메쉬 폭 기준
    s_all = FV["neck"][0].z / FL["neck"][0].z
    face = next((o for o in meshes if o.name == "Face"), None)
    if face:
        xs = [(face.matrix_world @ v.co).x for v in face.data.vertices]
        s_head = (max(xs) - min(xs)) * 0.5 * 1.32 / L.HEAD_R.x * head_scale
    else:
        s_head = s_all * head_scale
    # 부위별 굵기 비율
    perp = {}
    for vb, key in (("hips", "hips"), ("spine", "spine"), ("upper_chest", "chest"), ("chest", "chest"), ("neck", "neck")):
        rv = limb_radius(arm, meshes, vb, FV) if vb in FV else None
        perp[vb] = min(1.3, max(0.55, rv / LIB_R[key])) if rv else s_all
    for s in "RL":
        for n in ("upper_arm", "forearm", "thigh", "shin"):
            rv = limb_radius(arm, meshes, f"{n}.{s}", FV)
            perp[f"{n}.{s}"] = min(1.3, max(0.5, rv / LIB_R[n])) if rv else s_all
    me = bpy.data.meshes.new(f"{cid}_gear")
    for name in ch.mats:
        me.materials.append(ch._matobj[name])
    ch.bm.to_mesh(me)
    ch.bm.free()
    gname = f"{cid}_weapon_gear"
    obj = bpy.data.objects.new(gname, me)
    bpy.context.scene.collection.objects.link(obj)
    # 정점마다: 가중치가 붙은 뼈들의 좌표계로 옮긴 위치를 섞음
    groups = [root_bone(ch, g) for g in ch.groups]
    vgroups = {}
    bm = bmesh.new()
    bm.from_mesh(me)
    dl = bm.verts.layers.deform.verify()
    for v in bm.verts:
        acc, tot, wsum = V((0, 0, 0)), 0.0, {}
        for gi, w in v[dl].items():
            lb = groups[gi]
            vb = LIB2VRM.get(lb, lb)
            if lb not in FL or vb not in FV:
                continue
            hl, tl, Rl = FL[lb]
            hv, tv, Rv = FV[vb]
            loc = Rl.transposed() @ (v.co - hl)
            if lb == "head" or lb == "neck" and False:
                k = V((s_head, s_head, s_head))
            elif lb.startswith(("hand", "foot")):
                k = V((s_all, s_all, s_all))
            else:
                along = (tv - hv).length / max(1e-4, (tl - hl).length)
                along = min(1.6, max(0.6, along))
                p = perp.get(vb, s_all)
                k = V((p, along, p))
            loc = V((loc.x * k.x, loc.y * k.y, loc.z * k.z))
            lift = V((0, 0, head_lift)) if lb == "head" else V((0, 0, 0))
            acc += (hv + Rv @ loc + lift) * w
            tot += w
            wsum[vb] = wsum.get(vb, 0) + w
        if tot > 0:
            v.co = acc / tot
        v[dl].clear()
        for vb, w in wsum.items():
            if vb not in vgroups:
                vgroups[vb] = len(vgroups)
            v[dl][vgroups[vb]] = w / tot
    bm.to_mesh(me)
    bm.free()
    for vb, idx in sorted(vgroups.items(), key=lambda x: x[1]):
        obj.vertex_groups.new(name=vb)
    obj.parent = arm
    obj.matrix_parent_inverse = arm.matrix_world.inverted()
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    return obj


# ======================================================================
#  4. 내보내기
# ======================================================================
def build_character(vrm_path, cid):
    cfg = CHARS[cid]
    j, raw, bin0, arm, meta = import_vrm(vrm_path)
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    for o in meshes:                         # 표정 모프 제거 (게임에서 안 씀, 용량 절약)
        if o.data.shape_keys:
            o.shape_key_clear()
    recolor(meshes, cfg["tint"], cid, joint(arm, "hips").z)
    ch = Char(cid, cfg.get("colors", {}))
    cfg["gear"](ch)
    transfer_gear(ch, arm, meshes, cid, cfg.get("head_scale", 1.0), cfg.get("head_lift", 0.0))
    s = cfg.get("scale", 1.0)
    arm.scale = (s, s, s)
    arm.name = cid
    credit = f"Base model: {meta.get('name', 'VRM')} by {', '.join(meta.get('authors', []))} (modified)"
    arm["credit"] = credit
    return arm, meta


def export_glb(arm, path):
    for o in bpy.context.scene.objects:
        o.select_set(o == arm or o.parent == arm)
    bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=False,
                              export_animations=False, export_morph=False, export_image_format="WEBP", export_extras=True)


def preview(arm, path):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 16
    sc.render.resolution_x, sc.render.resolution_y = 600, 760
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    if not bpy.data.objects.get("LGT_Key"):
        A.lights(sc.collection)
    cd = bpy.data.cameras.new("CAM_prev")
    cd.type = "ORTHO"
    cd.ortho_scale = 2.3
    cam = bpy.data.objects.new("CAM_prev", cd)
    cam.location = (0, -6, 0.95)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    from mathutils import Euler
    for side, sg in (("R", 1), ("L", -1)):        # 미리보기는 팔을 내린 자세 (게임과 같은 방향)
        pb = arm.pose.bones.get(f"upper_arm.{side}")
        if pb:
            Rw = Euler((0, math.radians(sg * -72), 0)).to_matrix().to_4x4()
            M = arm.matrix_world.to_3x3().to_4x4() @ pb.bone.matrix_local
            pb.rotation_mode = "QUATERNION"
            pb.rotation_quaternion = (M.inverted() @ Rw @ M).to_quaternion()
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    flags = {a for a in argv if a.startswith("--")}
    args = [a for a in argv if not a.startswith("--")]
    if len(args) < 2:
        print(__doc__)
        return
    vrm, out, only = args[0], args[1], args[2:] or list(CHARS)
    os.makedirs(out, exist_ok=True)
    for cid in only:
        arm, meta = build_character(vrm, cid)
        export_glb(arm, os.path.join(out, cid + ".glb"))
        if "--preview" in flags:
            preview(arm, os.path.join(out, cid + "_vrm.png"))
        if "--blend" in flags:
            bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, cid + "_vrm.blend"))
        print("done", cid, os.path.getsize(os.path.join(out, cid + ".glb")) // 1024, "KB")


if __name__ == "__main__":
    main()
