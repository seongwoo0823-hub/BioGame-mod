"""잔상 결투 · 세포 전쟁 — 원화(일러스트) 10장을 그대로 옮긴 면역 세포 캐릭터 모델링 스크립트

원화: games/afterimage-duel/sprites/<id>.webp  (업로드한 bio_warfare_assets 1~10번)

[Blender 안에서]  Scripting 탭에서 이 파일을 열고 ▶ 실행
    → BUILD 목록의 캐릭터가 COL_<id> 컬렉션으로 나란히 생성됩니다.
    → 각 캐릭터마다: 리그(Armature) + 몸 메쉬 + 원화 참고 이미지(REF_) + 정면/3/4 카메라 + 조명
    → 포즈 모드에서 원화와 비슷한 'REF_pose'가 걸려 있습니다. (Armature ▸ Pose Position ▸ Rest 로 기본 자세)
    → 정면 카메라(Numpad 0)에서 오른쪽에 원화, 뒤쪽에 반투명 원화 겹쳐보기가 있습니다.

[명령줄]
    blender -b -P immune_art.py -- <출력폴더> [--glb] [--render] [캐릭터id ...]
      <출력폴더>/<id>.blend      : 모델링을 이어갈 장면 파일
      --glb   <출력폴더>/<id>.glb : 게임용(기본 자세, 흔들림 뼈 포함)
      --render <출력폴더>/<id>_cmp.png : 원화와 나란히 비교한 렌더

모델링을 이어갈 때: 아래 캐릭터 함수(예: macrophage)의 수치를 바꾸고 다시 실행하면
같은 규칙(뼈 가중치 · 재질 이름 m_/glow_/decal_)으로 게임에 바로 들어가는 모델이 다시 만들어집니다.
"""
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import bpy  # noqa: E402  (bpy를 먼저 불러야 mathutils 사용 가능)
from mathutils import Euler, Matrix, Vector as V  # noqa: E402

import cell_fighters_lib as L  # noqa: E402
from cell_fighters_lib import BLADE, Char, head_center, head_point  # noqa: E402

BUILD = ["macrophage", "killer_t", "helper_t", "b_cell", "erythrocyte",
         "platelet", "nk", "dendritic", "neutrophil", "memory_t"]   # Blender 안에서 실행할 때 만들 캐릭터
SPRITES = os.path.normpath(os.path.join(HERE, "..", "..", "games", "afterimage-duel", "sprites"))
SPACING = 3.2       # 캐릭터 사이 간격 (Blender 안에서 여러 명 만들 때)

_char_mat = Char.mat


def _mat_any(self, key):
    """재질 키로 0xRRGGBB 정수도 받음 (팔레트에 없는 한 번 쓰는 색)."""
    if isinstance(key, int):
        key = "#%06x" % key
    return _char_mat(self, key)


Char.mat = _mat_any


# ======================================================================
#  공용 부품 (원화 전용)
# ======================================================================
def side(s):
    return "R" if s < 0 else "L"


def grip(s):
    """주먹 중심과 손 뼈. s=-1 오른손(-X), s=+1 왼손."""
    return V((s * 0.25, -0.005, 0.875)), [f"hand.{side(s)}"]


def tube(ch, a, b, r, mat, bones, seg=10, r2=None, cap="flat"):
    ch.loft([V(a), V(b)], [r, r if r2 is None else r2], mat, bones, seg=seg, cap0=cap, cap1=cap)


TORSO_Z = [0.95, 1.02, 1.1, 1.2, 1.3, 1.4, 1.48, 1.53]
TORSO_R = [0.135, 0.128, 0.12, 0.132, 0.152, 0.158, 0.14, 0.09]


def garment(ch, mat, z0, z1, grow=1.07, open_front=False, name=None):
    """몸통 위에 덧입는 옷(조끼 · 크롭탑 · 바디슈트 앞판). 몸통 단면을 grow배 키워 z0~z1 구간만 씌움."""
    w, d = ch.b["w"], ch.b["d"]
    zs, rs = [], []
    for i in range(len(TORSO_Z) - 1):
        za, zb = TORSO_Z[i], TORSO_Z[i + 1]
        for t in (0.0, 0.5):
            z = za + (zb - za) * t
            if z0 <= z <= z1:
                zs.append(z)
                rs.append(TORSO_R[i] + (TORSO_R[i + 1] - TORSO_R[i]) * t)
    if len(zs) < 2:
        return
    bones = ["hips", "spine", "chest"] + (["neck"] if z1 > 1.5 else [])
    ch.loft([(0, 0.0, z) for z in zs], [r * w * grow for r in rs], mat, bones, seg=16, side=(1, 0, 0), flat=(1.0, 0.72 * d), n=12, cap0="none", cap1="none")
    if open_front:   # 앞이 열린 코트: 가운데에 속옷 띠를 덧댐
        ch.loft([(0, -0.1 * d, z) for z in zs], [0.05 * w for _ in zs], open_front, bones, seg=8, side=(1, 0, 0), flat=(1.0, 0.3), cap0="none", cap1="none")


def sleeve(ch, mat, s, upper=True, fore=False, grow=1.12):
    S = side(s)
    L_ = ch.b["limb"]
    if upper:
        ch.loft([(s * 0.222, 0, 1.46), (s * 0.235, 0.005, 1.31), (s * 0.242, 0, 1.18)], [0.074 * L_ * grow, 0.07 * L_ * grow, 0.06 * L_ * grow], mat,
                [f"upper_arm.{S}", f"forearm.{S}"], seg=12)
    if fore:
        ch.loft([(s * 0.242, 0, 1.17), (s * 0.247, -0.005, 1.07), (s * 0.25, 0, 0.95)], [0.058 * L_ * grow, 0.06 * L_ * grow, 0.05 * L_ * grow], mat,
                [f"upper_arm.{S}", f"forearm.{S}", f"hand.{S}"], seg=12)


def thigh_strap(ch, mat, z=0.72, both=True, r=0.095):
    for s in ((-1, 1) if both else (-1,)):
        ch.torus((s * 0.1, -0.005, z), r * ch.b["leg"], 0.014, mat, [f"thigh.{side(s)}"])


def bracer(ch, mat, trim, s, size=1.0):
    S = side(s)
    ch.loft([(s * 0.244, 0, 1.12), (s * 0.249, -0.005, 1.03), (s * 0.252, 0, 0.95)], [0.066 * size, 0.068 * size, 0.06 * size], mat, [f"forearm.{S}"], seg=12)
    for z in (1.11, 0.96):
        ch.torus((s * 0.248, 0, z), 0.066 * size, 0.01, trim, [f"forearm.{S}"])


def boots_tall(ch, mat, trim, top=0.48, flare=1.08):
    for s in (-1, 1):
        x = s * 0.1
        S = side(s)
        lg = ch.b["leg"]
        ch.loft([(x, 0.004, top), (x, 0.01, 0.3), (x, 0.0, 0.08)], [0.072 * lg * flare, 0.068 * lg * flare, 0.062 * lg * flare], mat, [f"shin.{S}", f"foot.{S}"], seg=12, cap0="flat")
        for k in range(3):
            ch.torus((x, 0.004, top - 0.04 - k * 0.1), 0.071 * lg * flare, 0.008, trim, [f"shin.{S}"])
        ch.loft([(x, 0.05, 0.06), (x, -0.04, 0.065), (x, -0.13, 0.05), (x, -0.18, 0.04)], [0.058, 0.062, 0.056, 0.036], mat, [f"foot.{S}"], seg=12, side=(1, 0, 0), flat=(1.0, 0.75))
        ch.box((x, -0.065, 0.014), (0.11, 0.27, 0.03), "sole", [f"foot.{S}"], bevel=0.01)


def knee_guard(ch, mat, trim=None, size=1.0):
    for s in (-1, 1):
        S = side(s)
        ch.ball((s * 0.1, -0.06, 0.52), 0.07 * size, mat, [f"shin.{S}"], scale=(1.0, 0.6, 1.2))
        if trim:
            ch.torus((s * 0.1, -0.075, 0.52), 0.05 * size, 0.01, trim, [f"shin.{S}"], axis=(0, -1, 0))


def leather_rig(ch, mat, metal, pouch=None, n_pouch=3, z=0.98, thigh=True):
    """허리 벨트 + 버클 + 파우치 + 허벅지 홀스터 끈 (원화 공통 디테일)."""
    L.belt(ch, mat, metal, z=z, r=0.16)
    for i in range(n_pouch):
        a = 0.9 + i * 0.55
        for sg in (-1, 1):
            ch.box((sg * math.sin(a) * 0.165 * ch.b["w"], math.cos(a) * 0.125 * ch.b["d"], z - 0.04), (0.06, 0.045, 0.075), pouch or mat, ["hips"], rot=(0, 0, sg * -a), bevel=0.012)
    if thigh:
        thigh_strap(ch, mat, 0.8)
        thigh_strap(ch, mat, 0.66)


def visor_slits(ch, mat, n=4):
    for i in range(n):
        p, nrm = head_point(ch, 0, 0.05 - i * 0.12, 0.012)
        ch.disc(p, nrm, 0.075, 0.009, "decal:" + mat, ["head"], seg=10)


def glow_core(ch, p, r, mat, trim, bones, normal=(0, -1, 0)):
    ch.disc(V(p), V(normal), r, r, mat, bones, seg=6, spin=math.pi / 6)
    ch.torus(V(p), r * 1.05, r * 0.25, trim, bones, axis=normal, seg=6)


def spikes_on(ch, center, dirs, length, r, mat, bones):
    for d in dirs:
        ch.spike(V(center), V(d), length, r, mat, bones, seg=8)


def ribbon(ch, pts, width, mats, bones, twist=(0, 0, 1)):
    """띠(경고 테이프 · 피브린 실 · 깃발)를 짧은 마디로 나눠 색을 번갈아 칠함."""
    P = L.spline([V(p) for p in pts], max(6, len(pts) * 4))
    for i in range(len(P) - 1):
        ch.loft([P[i], P[i + 1]], [width, width], mats[i % len(mats)], bones, seg=6, side=twist, flat=(1.0, 0.1), cap0="none", cap1="none", n=2)


# ---------------------------------------------------------------- 머리 장비
def knight_helmet(ch, mat, trim, slit="1a1a1a", crest=None):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.0, 0.015)), 1.0, mat, ["head"], scale=(0.15 * hs, 0.16 * hs, 0.17 * hs), seg=24, rings=16)
    ch.ball(hc + V((0, -0.06, -0.06)), 1.0, mat, ["head"], scale=(0.125 * hs, 0.11 * hs, 0.11 * hs), seg=18, rings=12)   # 턱 가리개
    ch.loft([hc + V((0, -0.175, 0.15)), hc + V((0, -0.185, 0.0)), hc + V((0, -0.15, -0.14))], [0.016, 0.02, 0.014], trim, ["head"], seg=8)  # 가운데 능선
    ch.torus(hc + V((0, 0.0, -0.11)), 0.13 * hs, 0.022, trim, ["head"], scale=(1.0, 1.1))
    for i in range(4):
        p, nrm = head_point(ch, 0, 0.12 - i * 0.1, 0.03)
        ch.disc(p + V((0, -0.01, 0)), nrm, 0.07, 0.008, "decal:" + slit, ["head"], seg=10)
    if crest:
        ch.loft([hc + V((0, -0.05, 0.17)), hc + V((0, 0.06, 0.2)), hc + V((0, 0.16, 0.14))], [0.02, 0.025, 0.01], crest, ["head"], seg=8)


def robot_helmet(ch, shell, panel, visor_mat, frame="metal"):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.01, 0.02)), 1.0, shell, ["head"], scale=(0.165 * hs, 0.175 * hs, 0.175 * hs), seg=28, rings=18)
    ch.ball(hc + V((0, -0.02, 0.07)), 1.0, panel, ["head"], scale=(0.1 * hs, 0.17 * hs, 0.12 * hs), seg=20, rings=12)   # 정수리 파란 판
    ch.loft([hc + V((-0.13, -0.1, 0.0)), hc + V((0, -0.175, 0.0)), hc + V((0.13, -0.1, 0.0))], [0.05, 0.058, 0.05], visor_mat, ["head"], seg=12,
            side=(0, 0, 1), flat=(1.0, 0.32))
    ch.loft([hc + V((-0.14, -0.1, -0.06)), hc + V((0, -0.18, -0.07)), hc + V((0.14, -0.1, -0.06))], [0.012, 0.014, 0.012], frame, ["head"], seg=8)
    for s in (-1, 1):
        p = hc + V((s * 0.16, 0.01, -0.01))
        ch.disc(p, (s, 0, 0), 0.06, 0.06, shell, ["head"], seg=20)
        ch.torus(p + V((s * 0.006, 0, 0)), 0.05, 0.012, panel, ["head"], axis=(s, 0, 0), seg=20)
    ch.spike(hc + V((-0.06, -0.1, 0.13)), (-0.3, -0.5, 1.0), 0.12, 0.014, panel, ["head"])   # 이마 뿔 안테나


def headset(ch, band, cup, mic="sole"):
    hc, hs = head_center(ch), ch.b["head"]
    ch.torus(hc + V((0, 0.0, 0.02)), 0.15 * hs, 0.012, band, ["head"], axis=(0, 1, 0), scale=(1.0, 1.1))
    for s in (-1, 1):
        p = hc + V((s * 0.145 * hs, 0.005, -0.01))
        ch.ball(p, 0.045, cup, ["head"], scale=(0.6, 1.0, 1.0))
        ch.torus(p + V((s * 0.012, 0, 0)), 0.035, 0.008, band, ["head"], axis=(1, 0, 0))
    p = hc + V((-0.145 * hs, 0.0, -0.03))
    ch.loft([p, p + V((0.02, -0.08, -0.06)), p + V((0.08, -0.13, -0.08))], [0.007, 0.006, 0.006], mic, ["head"], seg=6)
    ch.ball(p + V((0.085, -0.135, -0.08)), 0.014, mic, ["head"])


def newsboy_cap(ch, mat, trim, badge="metal"):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0.01, 0.01, 0.085)), 1.0, mat, ["head"], scale=(0.17 * hs, 0.175 * hs, 0.085 * hs), seg=24, rings=12)
    ch.torus(hc + V((0, 0.0, 0.06)), 0.145 * hs, 0.018, trim, ["head"], axis=(0, 0.12, 1))
    ch.disc(hc + V((0, -0.17, 0.05)), (0, -0.25, 1), 0.11, 0.065, mat, ["head"], seg=16)
    ch.ball(hc + V((0, -0.155, 0.065)), 0.018, badge, ["head"], scale=(1.0, 0.5, 1.0))
    ch.ball(hc + V((0, 0.0, 0.17)), 0.018, trim, ["head"])


def hard_hat(ch, mat, trim):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.01, 0.085)), 1.0, mat, ["head"], scale=(0.158 * hs, 0.165 * hs, 0.13 * hs), seg=24, rings=14)
    ch.torus(hc + V((0, 0.0, 0.085)), 0.16 * hs, 0.02, mat, ["head"], axis=(0, 0.1, 1), scale=(1.0, 1.08))
    ch.disc(hc + V((0, -0.175, 0.09)), (0, -0.35, 1), 0.1, 0.05, mat, ["head"], seg=14)
    ch.loft([hc + V((0, -0.16, 0.08)), hc + V((0, -0.02, 0.2)), hc + V((0, 0.14, 0.11))], [0.016, 0.02, 0.016], trim, ["head"], seg=8)  # 가운데 줄
    L.goggles(ch, "sole", "glow:lens", on_eyes=False)


def glasses(ch, frame):
    for s in (-1, 1):
        p, nrm = head_point(ch, s * 0.4, 0.02, 0.018)
        ch.torus(p, 0.036, 0.0055, frame, ["head"], axis=nrm, seg=16)
        q, _ = head_point(ch, s * 1.0, 0.04, 0.012)
        ch.loft([p + V((s * 0.034, 0, 0)), q], [0.004, 0.004], frame, ["head"], seg=5)
    a, n0 = head_point(ch, -0.12, 0.03, 0.02)
    b, _ = head_point(ch, 0.12, 0.03, 0.02)
    ch.loft([a, (a + b) / 2 + n0 * 0.008, b], [0.004, 0.004, 0.004], frame, ["head"], seg=5)


def face_mask(ch, mat):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, -0.012, -0.088)), 1.0, mat, ["head"], scale=(0.142 * hs, 0.152 * hs, 0.088 * hs), seg=22, rings=12)
    for i in range(3):   # 천 주름
        p, nrm = head_point(ch, -0.25 + i * 0.25, -0.35 - (i % 2) * 0.1, 0.02)
        ch.disc(p, nrm, 0.03, 0.004, "decal:sole", ["head"], spin=0.5 - i * 0.5, seg=8)


def beard(ch, mat, mat2=None):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, -0.06, -0.1)) * 1, 1.0, mat, ["head"], scale=(0.1 * hs, 0.08 * hs, 0.07 * hs), seg=16, rings=10)   # 수염 덩어리
    for i in range(7):
        az = -0.75 + i * 0.25
        L.clump(ch, az, -0.55, (az * 0.4, -0.5, -1.0), 0.06 - abs(az) * 0.02, 0.03, mat2 if (mat2 and i % 2) else mat, flat=(1.0, 0.7))
    for s in (-1, 1):   # 콧수염
        L.clump(ch, s * 0.12, -0.27, (s * 0.8, -0.3, -0.5), 0.07, 0.018, mat, flat=(1.0, 0.5))


def antlers(ch, mat, n=5):
    """수지상 세포의 가지 돌기 — 머리 위로 뻗은 가지뿔."""
    hc = head_center(ch)

    def branch(p, d, length, r, depth):
        d = d.normalized()
        bend = V((d.y * 0.3, -d.x * 0.3, 0.15))
        q = p + d * length * 0.55 + bend * length * 0.15
        e = p + d * length
        ch.loft([p, q, e], [r, r * 0.8, r * 0.45 if depth else 0.002], mat, ["head"], seg=7, n=7, cap1="round" if depth else "none")
        if depth:
            for k, (rx, rz) in enumerate(((0.75, 0.3), (-0.6, 0.55))):
                nd = (d + V((d.y * rx, -d.x * rx, rz)) * 0.8).normalized()
                branch(p + d * length * (0.55 + k * 0.3), nd, length * 0.55, r * 0.62, depth - 1)
            branch(e, d + V((0, 0, 0.2)), length * 0.5, r * 0.55, depth - 1)

    for i in range(n):
        az = -1.25 + i * (2.5 / (n - 1))
        root, nrm = head_point(ch, az, 0.75, -0.01)
        d = V((math.sin(az) * 0.9, 0.15, 1.0))
        branch(root, d, 0.17 + (0.04 if i % 2 else 0), 0.016, 2)


# ---------------------------------------------------------------- 장비 · 무기
def katana(ch, s, blade, guard="metal", grip_mat="sole", length=0.78, width=0.034, curve=0.06, d=None):
    c, hb = grip(s)
    g = (V(d) if d else BLADE).normalized()
    sideways = V((1, 0, 0))
    perp = g.cross(sideways).normalized()
    ch.loft([c - g * 0.13, c + g * 0.06], [0.017, 0.017], grip_mat, hb, seg=8, cap0="flat", cap1="flat")
    for k in range(4):   # 손잡이 감긴 끈
        ch.torus(c - g * (0.1 - k * 0.045), 0.019, 0.005, "accent", hb, axis=g, seg=10)
    ch.disc(c + g * 0.07, g, 0.045, 0.035, guard, hb, seg=12)
    pts = [c + g * 0.08, c + g * (0.08 + length * 0.5) + perp * curve * 0.4, c + g * (0.08 + length) + perp * curve]
    ch.loft(pts, [width, width * 0.92, 0.003], blade, hb, seg=6, side=perp, flat=(1.0, 0.16), n=12, cap0="flat", cap1="none")


def dagger(ch, s, blade, grip_mat="sole", length=0.38, d=None):
    c, hb = grip(s)
    g = (V(d) if d else BLADE).normalized()
    perp = g.cross(V((1, 0, 0))).normalized()
    ch.loft([c - g * 0.09, c + g * 0.05], [0.017, 0.017], grip_mat, hb, seg=8, cap0="flat", cap1="flat")
    ch.box(c + g * 0.06, (0.03, 0.1, 0.025), "metal", hb, rot=(math.atan2(g.y, -g.z), 0, 0), bevel=0.006)
    pts = [c + g * 0.07, c + g * (0.07 + length * 0.45) + perp * 0.03, c + g * (0.07 + length) - perp * 0.02]
    ch.loft(pts, [0.04, 0.045, 0.003], blade, hb, seg=6, side=perp, flat=(1.0, 0.16), n=10, cap0="flat", cap1="none")


def hammer(ch, s, head, glow, trim, shaft="sole", length=0.95, size=0.13, d=None):
    c, hb = grip(s)
    g = (V(d) if d else -BLADE).normalized()
    tube(ch, c - g * 0.18, c + g * length, 0.024, shaft, hb, seg=10)
    for k in range(5):
        ch.torus(c - g * (0.12 - k * 0.07), 0.027, 0.007, trim, hb, axis=g, seg=10)
    hp = c + g * length
    ax = g.cross(V((0, -1, 0))).normalized() if abs(g.y) < 0.9 else V((1, 0, 0))
    ch.loft([hp - ax * size * 1.2, hp + ax * size * 1.2], [size * 0.8, size * 0.8], head, hb, seg=8, cap0="flat", cap1="flat")
    for sg in (-1, 1):
        ch.loft([hp + ax * sg * size * 1.2, hp + ax * sg * size * 1.45], [size * 0.7, size * 0.62], glow, hb, seg=8, cap0="flat", cap1="flat")
        ch.torus(hp + ax * sg * size * 0.95, size * 0.82, 0.018, trim, hb, axis=ax, seg=8)
    ch.spike(hp + g * size * 0.6, g, 0.12, 0.035, trim, hb)
    ch.box(hp, (size * 0.6, size * 0.6, size * 1.7), glow, hb, rot=tuple(V((0, 0, 1)).rotation_difference(g).to_euler()), bevel=0.01)


def tower_shield(ch, s, face_mat, rim, glow, crack, d_out=(0, -1, 0)):
    """팔뚝에 붙는 큰 방패 (정면 -Y 를 봄). 가장자리 금속 테 + 초록 균열 + 육각 코어."""
    S = side(s)
    bones = [f"forearm.{S}"]
    c = V((s * 0.3, -0.16, 1.0))
    n = V(d_out).normalized()
    ch.box(c, (0.46, 0.06, 0.78), face_mat, bones, bevel=0.05)
    ch.box(c + V((0, 0.0, 0)), (0.5, 0.045, 0.82), rim, bones, bevel=0.04)
    glow_core(ch, c + n * 0.032, 0.1, glow, rim, bones, normal=n)
    for k in range(5):   # 방사형 균열
        a = k / 5 * 2 * math.pi + 0.3
        p0 = c + n * 0.033 + V((math.cos(a) * 0.12, 0, math.sin(a) * 0.12))
        p1 = c + n * 0.033 + V((math.cos(a) * 0.21, 0, math.sin(a) * 0.33))
        ch.loft([p0, (p0 + p1) / 2 + V((0.02, 0, 0.0)), p1], [0.008, 0.007, 0.003], crack, bones, seg=5)
    for k in range(6):   # 리벳
        ch.ball(c + n * 0.035 + V((s * 0.19 * (1 if k % 2 else -1), 0, -0.3 + k * 0.12)), 0.012, rim, bones)


def flag_spear(ch, s, shaft, banner, line, crystal, trim):
    c, hb = grip(s)
    up = V((0.0, 0.08, 1.0)).normalized()
    tube(ch, c - up * 0.75, c + up * 1.05, 0.016, shaft, hb, seg=8)
    for k in (0.2, -0.6, 0.85):
        ch.torus(c + up * k, 0.022, 0.007, trim, hb, axis=up, seg=10)
    tip = c + up * 1.05
    ch.ball(tip, 0.035, trim, hb)
    for k in range(5):   # 결정 왕관
        a = k / 5 * 2 * math.pi
        ch.spike(tip, V((math.cos(a) * 0.45, math.sin(a) * 0.45, 1.0)), 0.12 + (k % 2) * 0.05, 0.016, crystal, hb, seg=5)
    ch.spike(tip, up, 0.2, 0.02, crystal, hb, seg=5)
    ch.spike(c - up * 0.75, -up, 0.12, 0.018, trim, hb, seg=6)
    # 깃발: 깃대에서 바깥(+X 쪽)으로 펄럭임 — 끝이 찢어진 띠
    top = c + up * 0.95
    for row in range(3):
        z = -row * 0.1
        pts = [top + V((0, 0, z)), top + V((-s * 0.25, 0.04, z + 0.03)), top + V((-s * 0.5, -0.03, z - 0.02)), top + V((-s * (0.72 - row * 0.06), 0.03, z + 0.02))]
        ch.loft(pts, [0.055, 0.058, 0.055, 0.03], banner, hb, seg=6, side=(0, 1, 0), flat=(0.1, 1.0), n=10, cap0="flat", cap1="flat")
    for k in range(3):   # 회로 무늬
        z = -0.04 - k * 0.09
        pts = [top + V((-s * 0.05, -0.012, z)), top + V((-s * 0.25, 0.028, z + 0.03)), top + V((-s * 0.48, -0.042, z - 0.02))]
        ch.loft(pts, [0.006, 0.006, 0.006], line, hb, seg=5)
        ch.ball(pts[-1], 0.014, line, hb)


def rifle(ch, body, dark, glow, s=-1):
    """양손으로 드는 대형 소총 (총구가 -Y 정면). 오른손 손잡이 기준."""
    c, hb = grip(s)
    fwd = V((0, -1, 0))
    up = V((0, 0, 1))
    base = c + V((0, 0, 0.06))
    ch.box(base + fwd * 0.12, (0.08, 0.6, 0.12), body, hb, bevel=0.02)                  # 몸통
    ch.box(base + fwd * 0.5 + up * 0.01, (0.07, 0.5, 0.08), dark, hb, bevel=0.015)      # 총열 덮개
    tube(ch, base + fwd * 0.7, base + fwd * 1.05, 0.022, dark, hb, seg=10)              # 총열
    ch.box(base + fwd * 1.0 + up * 0.0, (0.1, 0.1, 0.12), body, hb, bevel=0.02)         # 소염기
    ch.box(base - fwd * 0.28 - up * 0.03, (0.07, 0.28, 0.1), dark, hb, bevel=0.02)      # 개머리
    ch.box(base + fwd * 0.02 - up * 0.1, (0.045, 0.06, 0.14), dark, hb, rot=(0.3, 0, 0), bevel=0.01)   # 손잡이
    ch.box(base + fwd * 0.2 - up * 0.12, (0.05, 0.08, 0.14), dark, hb, bevel=0.01)      # 탄창
    tube(ch, base + up * 0.1 - fwd * 0.05, base + up * 0.1 + fwd * 0.28, 0.032, dark, hb, seg=14)   # 조준경
    ch.disc(base + up * 0.1 + fwd * 0.285, fwd, 0.028, 0.028, glow, hb, seg=14)
    for k in range(3):   # 파란 발광 줄
        ch.box(base + fwd * (0.3 + k * 0.17) + V((s * -0.042, 0, 0.0)), (0.006, 0.12, 0.018), glow, hb, bevel=0.002)
    for sg in (-1, 1):   # 총구 끝 갈래
        ch.box(base + fwd * 1.1 + up * sg * 0.05, (0.06, 0.14, 0.025), body, hb, rot=(sg * 0.25, 0, 0), bevel=0.008)
    ch.ball(base + fwd * 1.12, 0.03, glow, hb)


def drill_spear(ch, s, shaft, drill, streak, trim, length=1.7, d=None):
    c, hb = grip(s)
    g = (V(d) if d else BLADE).normalized()
    back = 0.55
    tube(ch, c - g * back, c + g * (length - back), 0.022, shaft, hb, seg=10)
    for k in range(4):
        ch.torus(c + g * (-0.3 + k * 0.08), 0.025, 0.008, trim, hb, axis=g, seg=10)
    tip0 = c + g * (length - back)
    ch.loft([tip0 - g * 0.06, tip0], [0.05, 0.07], trim, hb, seg=12, cap0="flat", cap1="flat")
    n = 6
    for k in range(n):   # 나선형 드릴 날: 점점 작아지는 고리 + 붉은 홈
        t = k / n
        p = tip0 + g * (0.04 + t * 0.32)
        r = 0.075 * (1 - t) + 0.01
        ch.torus(p, r, 0.012 + 0.008 * (1 - t), drill, hb, axis=g + V((0.25, 0, 0)), seg=14)
    ch.cone(tip0, tip0 + g * 0.42, 0.072, drill, hb, seg=14)
    perp = g.cross(V((1, 0, 0))).normalized()
    ch.loft([tip0 + perp * 0.06, tip0 + g * 0.2 + perp * 0.035, tip0 + g * 0.4], [0.008, 0.007, 0.002], streak, hb, seg=5)
    ch.spike(c - g * back, -g, 0.12, 0.022, drill, hb, seg=8)


def wrench(ch, s, metal, dark):
    c, hb = grip(s)
    g = V((0, -0.35, 1.0)).normalized()
    ch.box(c + g * 0.12, (0.035, 0.045, 0.42), metal, hb, rot=tuple(V((0, 0, 1)).rotation_difference(g).to_euler()), bevel=0.012)
    hp = c + g * 0.35
    ch.torus(hp, 0.06, 0.028, metal, hb, axis=(1, 0, 0), seg=16)
    ch.box(hp + g * 0.06, (0.05, 0.05, 0.05), (0x5a6b7a), hb, bevel=0.005)   # 벌어진 입 (어두운 틈)
    ch.box(hp - g * 0.04, (0.045, 0.03, 0.05), dark, hb, bevel=0.008)
    tube(ch, c - g * 0.12, c + g * 0.02, 0.026, dark, hb, seg=10)


def oxygen_tanks(ch, tank, cap, gauge):
    d = ch.b["d"]
    for s, h in ((-1, 0.55), (1, 0.45)):
        b = V((s * 0.09, 0.2 * d, 1.08))
        tube(ch, b, b + V((0, 0, h)), 0.075, tank, ["chest", "spine"], seg=18, cap="round")
        ch.torus(b + V((0, 0, h * 0.2)), 0.077, 0.01, "metal", ["chest"], seg=18)
        ch.torus(b + V((0, 0, h * 0.8)), 0.077, 0.01, "metal", ["chest"], seg=18)
        top = b + V((0, 0, h + 0.06))
        tube(ch, top - V((0, 0, 0.04)), top + V((0, 0, 0.04)), 0.022, cap, ["chest"], seg=10)
        ch.disc(top + V((s * 0.03, -0.03, 0.03)), (s, -1, 0.3), 0.032, 0.032, gauge, ["chest"], seg=14)
        ch.torus(top + V((s * 0.03, -0.03, 0.03)), 0.034, 0.008, cap, ["chest"], axis=(s, -1, 0.3), seg=14)
    ch.loft([V((-0.09, 0.2 * d, 1.7)), V((0.0, 0.28 * d, 1.75)), V((0.09, 0.2 * d, 1.6))], [0.012, 0.012, 0.012], cap, ["chest"], seg=6)
    ch.loft([V((0.09, 0.2 * d, 1.1)), V((0.17, 0.05, 1.0)), V((0.14, -0.08, 0.95))], [0.012, 0.012, 0.012], "sole", ["chest", "spine", "hips"], seg=6)  # 호스


def roller_skates(ch, boot, wheel, flame=None):
    for s in (-1, 1):
        x = s * 0.1
        S = side(s)
        fb = [f"foot.{S}"]
        ch.loft([(x, 0.004, 0.3), (x, 0.01, 0.18), (x, 0.0, 0.08)], [0.078, 0.076, 0.07], boot, [f"shin.{S}", f"foot.{S}"], seg=14, cap0="flat")
        for k in range(3):
            ch.torus((x, 0.0, 0.26 - k * 0.07), 0.076, 0.01, "metal", [f"shin.{S}"])
        ch.box((x, -0.06, -0.01), (0.09, 0.27, 0.03), "metal", fb, bevel=0.008)
        for k in range(4):
            p = V((x, 0.05 - k * 0.075, -0.05))
            tube(ch, p - V((0.03, 0, 0)), p + V((0.03, 0, 0)), 0.035, wheel, fb, seg=14)
            ch.disc(p + V((s * 0.031, 0, 0)), (s, 0, 0), 0.016, 0.016, "metal", fb, seg=10)
        if flame:
            ch.spike(V((x, 0.14, -0.04)), (0, 1, 0.2), 0.16, 0.04, flame, fb, seg=8)


def drone(ch, center, body, eye, prop="metal", bone="chest"):
    c = V(center)
    ch.ball(c, 0.075, body, [bone], scale=(1.0, 1.0, 0.85), seg=18, rings=12)
    ch.disc(c + V((0, -0.074, 0)), (0, -1, 0), 0.032, 0.032, eye, [bone], seg=16)
    ch.torus(c + V((0, -0.071, 0)), 0.036, 0.008, prop, [bone], axis=(0, -1, 0), seg=16)
    for sx in (-1, 1):
        arm_end = c + V((sx * 0.13, 0.0, 0.05))
        ch.loft([c + V((sx * 0.05, 0, 0.02)), arm_end], [0.012, 0.01], prop, [bone], seg=6)
        ch.disc(arm_end + V((0, 0, 0.02)), (0, 0, 1), 0.07, 0.012, prop, [bone], seg=10, spin=0.3)
        ch.disc(arm_end + V((0, 0, 0.02)), (0, 0, 1), 0.07, 0.012, prop, [bone], seg=10, spin=1.9)
        ch.loft([c + V((sx * 0.03, 0, -0.06)), c + V((sx * 0.06, -0.02, -0.12)), c + V((sx * 0.04, -0.04, -0.16))], [0.009, 0.008, 0.004], prop, [bone], seg=5)


def holo_panel(ch, center, size, normal, glow, frame_glow, bones):
    c, n = V(center), V(normal).normalized()
    rot = tuple(V((0, -1, 0)).rotation_difference(n).to_euler())
    ch.box(c, (size[0], 0.006, size[1]), glow, bones, rot=rot, bevel=0.0)
    m = Euler(rot).to_matrix()
    for k in range(4):   # 화면 속 줄글
        p = c + m @ V((-size[0] * 0.1, -0.006, size[1] * (0.3 - k * 0.18)))
        ch.box(p, (size[0] * (0.6 - (k % 2) * 0.2), 0.004, size[1] * 0.05), frame_glow, bones, rot=rot, bevel=0.0)
    for sx in (-1, 1):
        ch.box(c + m @ V((sx * size[0] * 0.5, -0.004, 0)), (0.008, 0.004, size[1]), frame_glow, bones, rot=rot, bevel=0.0)


def pecs_abs(ch, mat, line):
    w, d = ch.b["w"], ch.b["d"]
    for s in (-1, 1):
        ch.ball((s * 0.075 * w, -0.1 * d, 1.36), 0.085 * w, mat, ["chest"], scale=(1.1, 0.55, 0.72))
    for row in range(3):
        for s in (-1, 1):
            ch.ball((s * 0.038 * w, -0.1 * d, 1.22 - row * 0.075), 0.04 * w, mat, ["spine"], scale=(1.0, 0.5, 0.8))
    for s in (-1, 1):   # 상처 자국
        p = V((s * 0.06, -0.15 * d, 1.3 - s * 0.05))
        ch.disc(p, (0, -1, 0.1), 0.05, 0.006, "decal:" + line, ["chest"], spin=0.7 * s, seg=8)


# ======================================================================
#  캐릭터 10종 (원화 번호 순)
# ======================================================================
def macrophage():
    """01 마크로 — 흰 판금 갑옷 거인, 초록 발광 코어, 망치 + 대형 방패"""
    ch = Char("macrophage", dict(top=0xdcd9c6, top2=0xc9c6b2, bottom=0xa9a898, skin=0xe0c0a8, glove=0xc9c6b2, shoe=0xb4b2a2, accent=0x6b4a32,
                                 metal=0x8e9188, glowg=0x7dff9a, crack=0x5fe07a, sole=0x3a3a36),
              {"w": 1.4, "d": 1.3, "limb": 1.35, "leg": 1.2, "head": 1.0})
    ch.scale = 1.12
    L.body(ch, boots=False)
    knight_helmet(ch, "top", "metal")
    hc = head_center(ch)
    for k in range(3):     # 등 뒤 초록 관 (원화의 튜브)
        s = -1 if k % 2 else 1
        pts = [V((s * 0.12, 0.17, 1.45)), V((s * 0.22, 0.26, 1.62 + k * 0.05)), V((s * 0.32, 0.2, 1.75 + k * 0.04)), V((s * 0.38, 0.12, 1.7))]
        ch.loft(pts, [0.03, 0.03, 0.028, 0.02], "glow:glowg", ["chest"], seg=10)
    # 갑옷: 흉갑 · 복부 판 · 큰 견갑 + 가시
    garment(ch, "top", 1.12, 1.53, grow=1.12)
    for z in (1.02, 1.08):
        ch.torus((0, 0, z), 0.15 * ch.b["w"], 0.02, "bottom", ["hips", "spine"], scale=(1.05, 0.8 * ch.b["d"]))
    glow_core(ch, (0, -0.2, 1.32), 0.06, "glow:glowg", "metal", ["chest"])
    for s in (-1, 1):
        S = side(s)
        ch.ball((s * 0.3, 0.0, 1.5), 0.17, "top", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05, 0.8))
        ch.torus((s * 0.3, 0.0, 1.43), 0.16, 0.018, "metal", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05))
        glow_core(ch, (s * 0.36, -0.12, 1.47), 0.04, "glow:glowg", "metal", [f"upper_arm.{S}"], normal=(s * 0.4, -1, 0.2))
        spikes_on(ch, (s * 0.33, 0.02, 1.56), [(s * 0.5, -0.4, 1.0), (s * 0.6, 0.3, 0.9), (s * 1.0, 0.0, 0.4)], 0.13, 0.03, "bottom", ["chest", f"upper_arm.{S}"])
        L.gauntlet(ch, "top2", "metal", S, 1.3)
        ch.ball((s * 0.32, -0.05, 1.18), 0.07, "top2", [f"upper_arm.{S}", f"forearm.{S}"], scale=(1, 0.9, 0.8))   # 팔꿈치 판
        # 다리 판금
        x = s * 0.1
        ch.loft([(x, -0.01, 0.95), (x, -0.03, 0.72)], [0.12, 0.11], "top2", ["hips", f"thigh.{S}"], seg=12, side=(1, 0, 0), flat=(1.0, 0.9))
        ch.loft([(x, 0.0, 0.46), (x, -0.01, 0.12)], [0.095, 0.09], "top", [f"shin.{S}", f"foot.{S}"], seg=12)
        ch.box((x, -0.08, 0.05), (0.15, 0.3, 0.1), "top", [f"foot.{S}"], bevel=0.04)
    knee_guard(ch, "top", "metal", 1.4)
    # 허리 가죽 띠 · 늘어진 앞 천
    leather_rig(ch, "accent", "metal", n_pouch=2, z=1.0, thigh=False)
    L.straps(ch, "accent", cross=True)
    ch.loft([(0, -0.2, 0.98), (0, -0.21, 0.82), (0, -0.2, 0.7)], [0.08, 0.09, 0.085], "accent", ["hips"], seg=8, side=(1, 0, 0), flat=(1.0, 0.12), cap1="flat")
    for k in range(10):   # 갑옷 표면 리벳/균열 점
        a = k * 2.4
        ch.ball((math.sin(a) * 0.19, -0.19 + abs(math.cos(a)) * 0.02, 1.2 + (k % 4) * 0.08), 0.009, "glow:crack" if k % 3 == 0 else "metal", ["chest"])
    hammer(ch, -1, "top", "glow:glowg", "metal", "accent", length=0.95, size=0.12, d=V((-0.25, 0.1, 0.96)))
    tower_shield(ch, 1, "top", "bottom", "glow:glowg", "glow:crack")
    return ch


def killer_t():
    """02 레이븐 — 검은 뾰족 머리 · 검은 스카프 · 민소매 · 파랑/보라 발광 쌍검"""
    ch = Char("killer_t", dict(top=0xf0c8a8, top2=0xf0c8a8, bottom=0x25262b, skin=0xf0c8a8, glove=0x1c1e23, shoe=0x1c1e23, hair=0x16171c, hair2=0x2c2f3a,
                               vest=0x2a2c33, scarf=0x1c1d22, accent=0x4b454c, metal=0x8a96a6, tat=0x9a6cff, blueb=0x8fd8ff, purpb=0xc77dff),
              {"w": 1.0, "limb": 1.0, "leg": 1.04})
    L.body(ch, bare_arms=True, boots=False)
    L.face(ch, 0x6a2a3a, "sharp", lash=0x101014)
    L.hair(ch, "messy", "hair", "hair2")
    for i in range(6):   # 위로 솟은 몇 가닥
        L.clump(ch, -1.2 + i * 0.48, 0.8, (math.sin(-1.2 + i * 0.48) * 0.6, 0.5, 0.8), 0.16, 0.04, "hair")
    garment(ch, "vest", 0.95, 1.53, grow=1.06)
    L.collar(ch, "vest", 0.06, 0.08)
    L.scarf(ch, "scarf", 0.7)
    for k in range(2):   # 바람에 날리는 스카프 끝 두 갈래
        pts = [V((-0.05, 0.1, 1.52)), V((-0.25 - k * 0.05, 0.2, 1.58 - k * 0.05)), V((-0.5 - k * 0.08, 0.25, 1.62 - k * 0.1)), V((-0.75, 0.3, 1.6 - k * 0.18))]
        bones = ch.sway(f"scarfF{k}", "chest", pts)
        ch.loft(pts, [0.05, 0.055, 0.045, 0.01], "scarf", bones, seg=8, side=(0, 0, 1), flat=(1.0, 0.18))
    for s in (-1, 1):
        S = side(s)
        p = V((s * 0.245, -0.03, 1.34))
        for k in range(3):   # 팔의 보라색 육각 문신
            ch.disc(p + V((0, -0.04, -k * 0.045)), (s * 0.3, -1, 0), 0.02, 0.02, "decal:tat", [f"upper_arm.{S}"], seg=6)
        bracer(ch, "metal", "accent", s)
        ch.torus((s * 0.235, 0, 1.4), 0.07, 0.014, "accent", [f"upper_arm.{S}"])
    leather_rig(ch, "accent", "metal", pouch=0x5a4a3a)
    knee_guard(ch, "accent", "metal")
    boots_tall(ch, "shoe", "accent", top=0.42)
    katana(ch, -1, "glow:blueb", "metal", length=0.8, curve=0.08)
    katana(ch, 1, "glow:purpb", "metal", length=0.8, curve=0.08)
    return ch


def helper_t():
    """03 헬렌 — 금발 단발 · 헤드셋 · 남색 전술복 · 결정 깃발창"""
    ch = Char("helper_t", dict(top=0x3e5f81, top2=0xf2d2b6, bottom=0x2c3b52, skin=0xf6d6be, glove=0x3a2c22, shoe=0x3a2c22, hair=0xf0d27a, hair2=0xd9b058,
                               accent=0x6a4c34, metal=0xb0b6be, band=0x2b4f8a, cup=0x3e7fd0, banner=0x3d7fd6, line=0x7fe6ff, crystal=0x9ff0ff),
              {"w": 0.9, "limb": 0.92, "head": 1.04})
    L.body(ch, bare_arms=True)
    L.face(ch, 0x3a8ed0, "big", lash=0x2a1c10, mouth="grin")
    L.hair(ch, "bob", "hair", "hair2")
    headset(ch, "band", "cup")
    for s in (-1, 1):   # 걷어 올린 소매
        S = side(s)
        ch.torus((s * 0.24, 0, 1.2), 0.068, 0.022, "top", [f"upper_arm.{S}"])
        ch.torus((s * 0.25, 0, 0.94), 0.048, 0.012, "glove", [f"forearm.{S}"])
    L.collar(ch, "top", 0.05, 0.085)
    ch.loft([(0, -0.115, 1.48), (0, -0.13, 1.3), (0, -0.12, 1.1)], [0.012, 0.012, 0.012], "metal", ["chest", "spine"], seg=6)   # 지퍼
    for s in (-1, 1):
        ch.box((s * 0.075, -0.125, 1.33), (0.07, 0.025, 0.07), "bottom", ["chest"], bevel=0.01)   # 가슴 주머니
    L.straps(ch, "accent", cross=False)
    leather_rig(ch, "accent", "metal", n_pouch=2)
    knee_guard(ch, "bottom", None, 0.9)
    boots_tall(ch, "shoe", "accent", top=0.36)
    flag_spear(ch, -1, "metal", "banner", "glow:line", "glow:crystal", "accent")
    return ch


def b_cell():
    """04 베타 — 흰/파랑 파워 아머 · 파란 바이저 헬멧 · 등 안테나 · 대형 항체 소총"""
    ch = Char("b_cell", dict(top=0xeef1f2, top2=0xe3e7e7, bottom=0x3d6fa8, skin=0xe3e7e7, glove=0xeef1f2, shoe=0xeef1f2, accent=0x3d7fc0,
                             metal=0x5b6068, dark=0x3a3e44, visor=0x5fd0ff, glowb=0x5fe6ff, sole=0x22262c),
              {"w": 1.25, "d": 1.15, "limb": 1.25, "leg": 1.15})
    ch.scale = 1.05
    L.body(ch, boots=False)
    robot_helmet(ch, "top", "accent", "glow:visor", "metal")
    garment(ch, "top", 1.15, 1.53, grow=1.1)
    for z in (1.0, 1.07):
        ch.torus((0, 0, z), 0.145 * ch.b["w"], 0.022, "metal", ["hips", "spine"], scale=(1.05, 0.8))
    ch.ball((0, -0.17, 1.33), 0.12, "accent", ["chest"], scale=(1.2, 0.35, 0.6))      # 가슴 파란 판
    glow_core(ch, (0.0, -0.21, 1.33), 0.03, "glow:glowb", "metal", ["chest"])
    for s in (-1, 1):
        S = side(s)
        ch.ball((s * 0.29, 0.0, 1.49), 0.15, "top", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05, 0.85))
        ch.torus((s * 0.29, 0.0, 1.42), 0.14, 0.02, "accent", ["chest", f"upper_arm.{S}"], scale=(1.0, 1.05))
        L.emblem(ch, "accent", 1.5, 0.03, kind="y") if s > 0 else None
        L.gauntlet(ch, "top", "accent", S, 1.2)
        ch.ball((s * 0.3, -0.04, 1.17), 0.065, "accent", [f"upper_arm.{S}", f"forearm.{S}"], scale=(1, 0.9, 0.8))
        x = s * 0.1
        ch.loft([(x, -0.01, 0.95), (x, -0.03, 0.62)], [0.115, 0.1], "accent", ["hips", f"thigh.{S}"], seg=14)
        ch.loft([(x, 0.0, 0.5), (x, -0.01, 0.1)], [0.1, 0.095], "top", [f"shin.{S}", f"foot.{S}"], seg=14)
        ch.box((x, -0.08, 0.045), (0.15, 0.3, 0.09), "top", [f"foot.{S}"], bevel=0.035)
        ch.box((x, -0.08, 0.008), (0.15, 0.3, 0.02), "accent", [f"foot.{S}"], bevel=0.008)
        ch.box((x, -0.115, 0.3), (0.06, 0.02, 0.14), "glow:glowb", [f"shin.{S}"], bevel=0.005)
    knee_guard(ch, "top", "accent", 1.35)
    L.belt(ch, "metal", "accent", z=1.0, r=0.17)
    # 등 장비 + 안테나
    ch.box((0, 0.22, 1.32), (0.32, 0.16, 0.34), "top", ["chest"], bevel=0.05)
    ch.box((0.06, 0.23, 1.38), (0.12, 0.16, 0.1), "glow:glowb", ["chest"], bevel=0.02)
    tube(ch, (0.13, 0.26, 1.48), (0.14, 0.27, 1.95), 0.008, "metal", ["chest"], seg=6)
    ch.loft([(-0.12, 0.25, 1.45), (-0.22, 0.2, 1.6), (-0.18, 0.1, 1.68)], [0.012, 0.012, 0.012], "accent", ["chest"], seg=6)   # 파란 호스
    rifle(ch, "metal", "dark", "glow:glowb", s=-1)
    return ch


def erythrocyte():
    """05 에리 — 붉은 머리 · 빨간 헌팅캡 · 빨간 재킷 · 산소통 · 롤러스케이트"""
    ch = Char("erythrocyte", dict(top=0xc8443a, top2=0xc8443a, bottom=0xb8352e, skin=0xf6d2b4, glove=0xc23a32, shoe=0xa8302a, hair=0xb6402f, hair2=0x8e2a22,
                                  accent=0x7a4a30, metal=0xb8a48a, cream=0xf3e3c6, tank=0xc0322c, gauge=0xf4efe2, wheel=0xd8482e, flame=0xffa040),
                  {"w": 0.92, "limb": 0.92, "leg": 1.05})
    L.body(ch, boots=False)
    L.face(ch, 0x8a3a1e, "big", lash=0x3a1410, mouth="grin")
    L.hair(ch, "messy", "hair", "hair2")
    newsboy_cap(ch, "tank", "hair2", "metal")
    garment(ch, "cream", 1.02, 1.42, grow=1.03)                     # 크림색 속옷
    for s in (-1, 1):    # 열린 재킷 앞섶 · 소매 접힘
        S = side(s)
        ch.loft([(s * 0.08, -0.13, 1.5), (s * 0.1, -0.14, 1.3), (s * 0.12, -0.12, 1.12)], [0.03, 0.034, 0.034], "top", ["chest", "spine"], seg=8, side=(1, 0, 0), flat=(1.0, 0.22))
        ch.loft([(s * 0.06, -0.13, 1.5), (s * 0.09, -0.15, 1.47), (s * 0.12, -0.14, 1.42)], [0.03, 0.035, 0.03], "top", ["chest"], seg=8)   # 칼라
        ch.torus((s * 0.248, 0, 1.0), 0.058, 0.02, "accent", [f"forearm.{S}"])
        ch.torus((s * 0.24, 0, 1.3), 0.075, 0.01, "accent", [f"upper_arm.{S}"])
        ch.box((s * 0.25, -0.02, 1.38), (0.03, 0.06, 0.04), "glow:flame", [f"upper_arm.{S}"], bevel=0.008) if s > 0 else None
    ch.loft([(0, -0.12, 1.45), (0, -0.14, 1.25)], [0.006, 0.006], "metal", ["chest"], seg=5)
    # 반바지 + 허벅지 띠 + 무릎 보호대
    ch.loft([(0, 0, 0.97), (0, 0, 0.84)], [0.17, 0.165], "bottom", ["hips"], seg=16, side=(1, 0, 0), flat=(1.0, 0.75), cap0="none", cap1="none")
    for s in (-1, 1):
        ch.loft([(s * 0.1, 0, 0.88), (s * 0.105, 0, 0.78)], [0.1, 0.1], "bottom", ["hips", f"thigh.{side(s)}"], seg=12, cap0="none", cap1="none")
    leather_rig(ch, "accent", "metal", pouch=0x8a5a38, n_pouch=2, z=0.97)
    thigh_strap(ch, "accent", 0.7)
    knee_guard(ch, "accent", "metal", 1.0)
    for s in (-1, 1):
        ch.loft([(s * 0.1, 0.0, 0.5), (s * 0.1, 0.0, 0.3)], [0.07, 0.068], "accent", [f"shin.{side(s)}"], seg=12, cap0="none", cap1="none")   # 무릎~정강이 갈색 보호대
    roller_skates(ch, "shoe", "wheel", "glow:flame")
    oxygen_tanks(ch, "tank", "metal", "gauge")
    return ch


def platelet():
    """06 플레이 — 작은 체구 · 노란 안전모 + 고글 · 노란 멜빵바지 · 큰 스패너 · 경고 테이프"""
    ch = Char("platelet", dict(top=0x4a78c0, top2=0xf6d6b8, bottom=0xe2a83a, skin=0xf6d6b8, glove=0x9a6a3a, shoe=0xd03a32, hair=0xf2cf6a, hair2=0xdcae48,
                               accent=0x6a4a2a, metal=0xc8ccd2, dark=0x3a3434, hat=0xe8b83a, lens=0x6fd0ff, tapeY=0xf2d03a, tapeK=0x222222, fibrin=0xf4f4ee),
              {"w": 0.88, "limb": 0.9, "leg": 0.92, "head": 1.18})
    ch.scale = 0.84
    L.body(ch, bare_arms=True, boots=False)
    L.face(ch, 0x3aa6d8, "big", lash=0x3a2410, mouth="grin")
    L.hair(ch, "twintail", "hair", "hair2")
    hard_hat(ch, "hat", "accent")
    for s in (-1, 1):   # 반팔 소매
        S = side(s)
        sleeve(ch, "top", s, upper=True, grow=1.15)
    # 멜빵바지: 가슴판 + 어깨끈 + 바지 + 접힌 밑단
    ch.box((0, -0.12, 1.2), (0.2, 0.04, 0.2), "bottom", ["spine", "chest"], bevel=0.02)
    ch.box((0, -0.14, 1.22), (0.08, 0.015, 0.07), "bottom", ["spine"], bevel=0.01)
    for s in (-1, 1):
        ch.loft([(s * 0.08, -0.12, 1.29), (s * 0.1, -0.12, 1.45), (s * 0.08, 0.1, 1.45), (s * 0.08, 0.13, 1.15)], [0.016] * 4, "bottom", ["chest", "spine"], seg=6, side=(0, -1, 0), flat=(1, 0.4))
        ch.ball((s * 0.08, -0.13, 1.29), 0.014, "metal", ["chest"])
    ch.loft([(0, 0, 1.1), (0, 0, 0.94)], [0.155, 0.16], "bottom", ["spine", "hips"], seg=16, side=(1, 0, 0), flat=(1.0, 0.78), cap0="none", cap1="none")
    for s in (-1, 1):
        S = side(s)
        x = s * 0.1
        ch.loft([(x, 0, 0.97), (x, -0.01, 0.7), (x, 0, 0.3)], [0.1, 0.095, 0.085], "bottom", ["hips", f"thigh.{S}", f"shin.{S}"], seg=14)
        ch.torus((x, 0, 0.3), 0.085, 0.03, "bottom", [f"shin.{S}"])   # 접은 밑단
        # 운동화
        ch.loft([(x, 0.04, 0.09), (x, -0.04, 0.1), (x, -0.14, 0.07), (x, -0.19, 0.05)], [0.07, 0.075, 0.068, 0.045], "shoe", [f"foot.{S}"], seg=14, side=(1, 0, 0), flat=(1.0, 0.8))
        ch.box((x, -0.07, 0.02), (0.13, 0.3, 0.04), 0xf4f4ee, [f"foot.{S}"], bevel=0.015)
        ch.ball((x, -0.17, 0.06), 0.04, 0xf4f4ee, [f"foot.{S}"], scale=(1.1, 0.8, 0.7))
    L.belt(ch, "accent", "metal", z=1.0, r=0.162)
    L.pouches(ch, "accent", 2)
    # 공구들 (허리) · 장갑
    ch.box((0.17, -0.05, 0.92), (0.03, 0.02, 0.14), "metal", ["hips"], rot=(0, 0.3, 0))
    for s in (-1, 1):
        ch.loft([(s * 0.248, 0, 1.0), (s * 0.252, 0, 0.92)], [0.058, 0.06], "glove", [f"forearm.{side(s)}"], seg=12, cap0="none")
    wrench(ch, -1, "metal", "dark")
    # 왼손: 경고 테이프 + 피브린 실
    c, hb = grip(1)
    ribbon(ch, [c, c + V((0.2, -0.1, 0.15)), c + V((0.45, 0.0, 0.05)), c + V((0.6, -0.1, 0.3)), c + V((0.7, 0.05, 0.55))], 0.035, ["glow:tapeY", "tapeK"], hb)
    ribbon(ch, [c, c + V((0.15, -0.15, -0.15)), c + V((0.4, -0.05, -0.3)), c + V((0.62, -0.12, -0.45))], 0.03, ["glow:tapeY", "tapeK"], hb)
    for k in range(5):
        pts = [c, c + V((0.15 + k * 0.03, -0.05 + k * 0.03, 0.1 - k * 0.07)), c + V((0.4 + k * 0.05, 0.0, 0.25 - k * 0.12)), c + V((0.55 + k * 0.04, -0.05, 0.4 - k * 0.15))]
        ch.loft(pts, [0.008, 0.006, 0.005, 0.002], "fibrin", hb, seg=5, n=8, cap1="none")
    return ch


def nk():
    """07 케이 — 흰 뾰족 머리(옆머리 보라) · 보라 복면 · 보라 스카프 · 크롭 조끼 · 보라 발광 단검 둘"""
    ch = Char("nk", dict(top=0xeacfc6, top2=0xeacfc6, bottom=0x221e28, skin=0xeacfc6, glove=0x1a1720, shoe=0x2a2030, hair=0xf2eef6, hair2=0xc8a6d8,
                         vest=0x2a2430, mask=0x7a3fa0, scarf=0x8a4ab8, accent=0x6a4a80, metal=0x8a8a96, strap=0x7a4a9a, purp=0xc77dff, tat=0x8a3a8a),
              {"w": 0.9, "limb": 0.92, "leg": 1.06})
    L.body(ch, bare_arms=True, boots=False)
    L.face(ch, 0xb85cff, "sharp", lash=0x140c18)
    L.hair(ch, "spiky", "hair", "hair")
    face_mask(ch, "mask")
    for k in range(3):   # 보라색 옆머리 (삭발 무늬)
        p, nrm = head_point(ch, 0.95, 0.15 + k * 0.12, 0.004)
        ch.disc(p, nrm, 0.05, 0.012, "decal:hair2", ["head"], spin=0.4, seg=8)
    ch.torus((0, 0, 1.54), 0.09, 0.03, "scarf", ["neck", "chest"])
    for k in range(2):   # 뒤로 길게 날리는 보라 스카프
        pts = [V((0.03, 0.1, 1.56)), V((0.2, 0.25, 1.68 + k * 0.03)), V((0.45, 0.32, 1.75 - k * 0.04)), V((0.7, 0.35, 1.78 - k * 0.12))]
        bones = ch.sway(f"scarf{k}", "chest", pts)
        ch.loft(pts, [0.045, 0.05, 0.04, 0.008], "scarf", bones, seg=8, side=(0, 0, 1), flat=(1.0, 0.18))
    garment(ch, "vest", 1.2, 1.53, grow=1.07)                       # 크롭 조끼 (배꼽 노출)
    ch.loft([(0, -0.12, 1.5), (0.0, -0.135, 1.22)], [0.005, 0.005], "metal", ["chest"], seg=5)
    for s in (-1, 1):
        S = side(s)
        ch.ball((s * 0.21, 0.0, 1.475), 0.075, "vest", ["chest", f"upper_arm.{S}"], scale=(1.05, 1.05, 0.6))
        bracer(ch, "glove", "strap", s, 1.05)
        ch.torus((s * 0.24, 0, 1.3), 0.068, 0.016, "strap", [f"upper_arm.{S}"])
    ch.disc(V((-0.25, -0.06, 1.36)), (-0.4, -1, 0), 0.03, 0.03, "decal:tat", ["upper_arm.R"], seg=10)   # 팔 문신
    leather_rig(ch, "strap", "metal", pouch=0x3a2c44, n_pouch=2, z=1.0)
    for s in (-1, 1):
        thigh_strap(ch, "strap", 0.6)
    knee_guard(ch, "metal", None, 1.0)
    boots_tall(ch, "strap", "glove", top=0.44)
    dagger(ch, -1, "glow:purp", "sole", 0.4)
    dagger(ch, 1, "glow:purp", "sole", 0.4)
    return ch


def dendritic():
    """08 덴드라 — 흰 머리 + 가지뿔 · 흰 스카프와 찢어진 망토 · 베이지 재킷 · 정찰 드론 둘"""
    ch = Char("dendritic", dict(top=0xbcb4a2, top2=0xbcb4a2, bottom=0x34312f, skin=0xf2dcca, glove=0x3a3634, shoe=0x3a3430, hair=0xeeeadc, hair2=0xd6d0bc,
                                accent=0x6a5440, metal=0x9aa0a4, cloak=0xe9e7da, scarf=0xf4f2ea, node=0x6fe6ff, drone=0xe8ecee),
                {"w": 0.92, "limb": 0.94})
    L.body(ch, boots=False)
    L.face(ch, 0x7a8a96, "sharp", lash=0x3a3434)
    L.hair(ch, "messy", "hair", "hair2")
    antlers(ch, "hair2", 5)
    L.scarf(ch, "scarf", 0.6)
    ch.torus((0, -0.01, 1.5), 0.11, 0.04, "scarf", ["neck", "chest"], scale=(1.0, 0.95))
    L.cape(ch, "cloak", 0.95, 0.24, 4)
    for s in (-1, 1):   # 찢어진 망토 옆 자락
        pts = [V((s * 0.2, 0.05, 1.45)), V((s * 0.35, 0.1, 1.2)), V((s * 0.48, 0.15, 0.9)), V((s * 0.55, 0.18, 0.6))]
        bones = ch.sway(f"cloakS{side(s)}", "chest", pts)
        ch.loft(pts, [0.06, 0.08, 0.07, 0.01], "cloak", bones, seg=8, side=(0, 1, 0), flat=(1.0, 0.12), cap1="none")
    garment(ch, "top", 1.0, 1.53, grow=1.08)
    L.coat_tails(ch, "top", 2, 0.35, 0.12, name="jacket")
    for k in range(4):   # 재킷의 하늘색 발광 마디
        ch.ball((0.07 - (k % 2) * 0.14, -0.15, 1.38 - k * 0.08), 0.014, "glow:node", ["chest"])
    for s in (-1, 1):
        S = side(s)
        ch.ball((s * 0.215, 0.0, 1.47), 0.085, "top", ["chest", f"upper_arm.{S}"], scale=(1.05, 1.05, 0.7))
        ch.ball((s * 0.26, -0.06, 1.45), 0.015, "glow:node", [f"upper_arm.{S}"])
        bracer(ch, "accent", "metal", s, 0.95)
    leather_rig(ch, "accent", "metal", pouch=0x5a4a38, n_pouch=3)
    knee_guard(ch, "accent", "metal", 1.0)
    boots_tall(ch, "shoe", "accent", top=0.4)
    drone(ch, (-0.62, -0.05, 1.75), "drone", "glow:node")
    drone(ch, (0.65, -0.05, 1.85), "drone", "glow:node")
    return ch


def neutrophil():
    """09 호크 — 근육질 노전사 · 흰 머리와 수염 · 붉은 전투 문양 · 맨 상체 + 가죽 띠 · 드릴 창"""
    ch = Char("neutrophil", dict(top=0xc8957a, top2=0xc8957a, bottom=0xd8cbbb, skin=0xc8957a, glove=0x5a3a28, shoe=0x4a3a30, hair=0xece6de, hair2=0xc8c0b6,
                                 accent=0x6a4430, metal=0x9aa0a6, blood=0xa82a24, scar=0x8a3a30, drill=0xc8ccd0),
                 {"w": 1.28, "d": 1.15, "limb": 1.3, "leg": 1.1})
    ch.scale = 1.04
    L.body(ch, bare_arms=True, boots=False)
    L.face(ch, 0x5a3a2a, "sharp", brow=0xd8d2ca, lash=0x2a1a14, mouth="fang")
    L.hair(ch, "messy", "hair", "hair2")
    beard(ch, "hair", "hair2")
    for k in range(2):   # 얼굴의 붉은 문양
        p, nrm = head_point(ch, -0.35 + k * 0.7, 0.12, 0.004)
        ch.disc(p, nrm, 0.012, 0.05, "decal:blood", ["head"], spin=0.25 * (1 if k else -1), seg=8)
    pecs_abs(ch, "skin", "scar")
    L.straps(ch, "accent", cross=True)
    for i in range(5):   # 띠의 금속 징
        ch.ball((-0.11 + i * 0.055, -0.14 * ch.b["d"], 1.43 - i * 0.075), 0.012, "metal", ["chest"])
    for s in (-1, 1):
        S = side(s)
        ch.torus((s * 0.24, 0, 1.36), 0.08, 0.02, "accent", [f"upper_arm.{S}"])
        ch.spike(V((s * 0.3, 0, 1.5)), (s * 0.6, 0, 1.0), 0.08, 0.025, "metal", ["chest", f"upper_arm.{S}"])   # 어깨 징
        for k in range(4):   # 손목 붕대
            ch.torus((s * 0.25, 0, 1.06 - k * 0.035), 0.06, 0.014, "glove", [f"forearm.{S}"])
    # 찢어진 흰 바지 + 핏자국
    ch.loft([(0, 0, 0.98), (0, 0, 0.86)], [0.185, 0.18], "bottom", ["hips"], seg=16, side=(1, 0, 0), flat=(1.0, 0.75), cap0="none", cap1="none")
    for s in (-1, 1):
        S = side(s)
        x = s * 0.1
        ch.loft([(x, 0, 0.96), (x, -0.01, 0.7), (x, 0.0, 0.42), (x, 0.0, 0.2)], [0.115, 0.11, 0.095, 0.09], "bottom", ["hips", f"thigh.{S}", f"shin.{S}"], seg=14, cap1="none")
        for k in range(3):
            ch.disc(V((x + 0.02 * k - 0.02, -0.11, 0.75 - k * 0.15)), (0, -1, 0), 0.035, 0.025, "decal:blood", [f"thigh.{S}" if k < 2 else f"shin.{S}"], seg=8, spin=k)
        for k in range(4):   # 해진 밑단
            a = k / 4 * 2 * math.pi
            ch.spike(V((x + math.cos(a) * 0.08, math.sin(a) * 0.08, 0.22)), (math.cos(a) * 0.3, math.sin(a) * 0.3, -1), 0.06, 0.03, "bottom", [f"shin.{S}"], seg=5)
    leather_rig(ch, "accent", "metal", pouch=0x5a3a28, n_pouch=3, z=0.99)
    boots_tall(ch, "shoe", "accent", top=0.26, flare=1.15)
    drill_spear(ch, -1, "accent", "drill", "blood", "metal", length=1.8, d=V((-0.55, -0.15, -0.82)))
    return ch


def memory_t():
    """10 메모리 — 하늘색 단발 · 안경 · 흰 실험 가운 · 발광 회로 바디슈트 · 홀로 화면"""
    ch = Char("memory_t", dict(top=0xeef1f3, top2=0xeef1f3, bottom=0x22272e, skin=0xf2dccc, glove=0x22272e, shoe=0x22272e, hair=0x6fd0dc, hair2=0x4fa6b8,
                               accent=0x3a4a56, metal=0x8a96a0, suit=0x232a32, circuit=0x5fe6ff, frame=0x3a3a44, holo=0x2fb8d8, holo2=0x9ff4ff),
                {"w": 0.88, "limb": 0.9, "leg": 1.06})
    L.body(ch, boots=False)
    L.face(ch, 0x3aa6b8, "normal", lash=0x1a2a30)
    L.hair(ch, "bob", "hair", "hair2")
    glasses(ch, "frame")
    # 바디슈트 앞판 (가운이 열린 부분) + 발광 회로
    ch.loft([(0, -0.08, z) for z in (1.48, 1.35, 1.2, 1.05)], [0.075, 0.09, 0.08, 0.085], "suit", ["chest", "spine", "hips"], seg=12, side=(1, 0, 0), flat=(1.0, 0.45))
    for k in range(4):
        ch.loft([(-0.05 + k * 0.033, -0.12, 1.45), (-0.06 + k * 0.04, -0.125, 1.25), (-0.03 + k * 0.02, -0.12, 1.05)], [0.004] * 3, "glow:circuit", ["chest", "spine", "hips"], seg=5)
    # 흰 가운: 긴 자락 + 옷깃 + 소매 끝
    L.coat_tails(ch, "top", 4, 0.82, 0.12, name="coat", front=True)
    for s in (-1, 1):
        S = side(s)
        ch.loft([(s * 0.06, -0.12, 1.5), (s * 0.11, -0.15, 1.36), (s * 0.13, -0.14, 1.18)], [0.04, 0.045, 0.04], "top", ["chest", "spine"], seg=8, side=(1, 0, 0), flat=(1.0, 0.3))
        sleeve(ch, "top", s, upper=True, fore=True, grow=1.16)
        ch.torus((s * 0.25, 0, 0.98), 0.065, 0.016, "glow:circuit", [f"forearm.{S}"])
        x = s * 0.1
        for k in range(2):
            ch.loft([(x - 0.02 + k * 0.04, -0.07, 0.9), (x - 0.02 + k * 0.04, -0.075, 0.6), (x - 0.02 + k * 0.04, -0.07, 0.4)], [0.004] * 3, "glow:circuit", [f"thigh.{S}", f"shin.{S}"], seg=5)
    L.belt(ch, "accent", "metal", z=1.0, r=0.15)
    knee_guard(ch, "accent", "glow:circuit", 0.9)
    boots_tall(ch, "shoe", "glow:circuit", top=0.42)
    # 홀로 화면: 몸 주위 고리 + 왼손 태블릿
    for k, (x, y, z, w, h) in enumerate(((-0.62, -0.05, 1.55, 0.3, 0.38), (-0.55, -0.2, 1.05, 0.22, 0.28), (0.62, -0.1, 1.6, 0.3, 0.26), (0.66, 0.1, 1.05, 0.22, 0.3))):
        holo_panel(ch, (x, y, z), (w, h), (-x * 0.6, -1, 0), "glow:holo", "glow:holo2", ["chest"])
    ch.torus((0, 0, 1.25), 0.62, 0.006, "glow:holo2", ["hips"], scale=(1.0, 0.55))
    c, hb = grip(1)
    holo_panel(ch, c + V((0.05, -0.12, 0.08)), (0.22, 0.28), (0.2, -1, 0.3), "glow:holo", "glow:holo2", hb)
    return ch


ROSTER = {f.__name__: f for f in (macrophage, killer_t, helper_t, b_cell, erythrocyte, platelet, nk, dendritic, neutrophil, memory_t)}


# ======================================================================
#  원화 맞춤 포즈 (REF_pose)
#   각 뼈의 회전 = 기본 자세 공간의 세계 축 기준 오일러각(도). 부모 회전 위에 덧붙음.
#   팔: upper_arm.R +Y=옆으로 벌림, -X=앞으로 듦 / upper_arm.L 은 Y 부호 반대
#   다리: thigh.R +Y=벌림, -X=앞으로 / shin +X=무릎 굽힘   몸통: Z=비틀기
# ======================================================================
def stance(spread=16, knee=22, lunge=0):
    return {"thigh.R": (-knee * 0.6 - lunge, spread, 0), "thigh.L": (-knee * 0.6 + lunge, -spread, 0),
            "shin.R": (knee, 0, 0), "shin.L": (knee, 0, 0), "foot.R": (-knee * 0.35, 0, 0), "foot.L": (-knee * 0.35, 0, 0)}


POSES = {
    "macrophage": {**stance(18, 24), "spine": (0, 0, 8), "upper_arm.R": (-10, 45, 0), "forearm.R": (-70, 0, 0), "hand.R": (0, 0, 0),
                   "upper_arm.L": (-35, -28, 0), "forearm.L": (-55, 0, 0), "head": (5, 0, -8)},
    "killer_t": {**stance(26, 40, 10), "spine": (8, 0, -6), "upper_arm.R": (-15, 30, 0), "forearm.R": (-55, 0, 0), "hand.R": (10, 0, 30),
                 "upper_arm.L": (-20, -40, 0), "forearm.L": (-40, 0, 0), "hand.L": (20, 0, -20), "head": (5, 0, 6)},
    "helper_t": {**stance(20, 20), "upper_arm.R": (-30, 65, 0), "forearm.R": (-70, 0, 0), "upper_arm.L": (-20, -25, 0), "forearm.L": (-80, 0, 0), "head": (0, 0, 10)},
    "b_cell": {**stance(24, 30, 8), "spine": (8, 0, 20), "upper_arm.R": (-55, 25, 0), "forearm.R": (-30, 0, 0), "upper_arm.L": (-75, -10, 0), "forearm.L": (-30, 0, 0),
               "head": (10, 0, -15)},
    "erythrocyte": {"thigh.L": (-60, -10, 0), "shin.L": (85, 0, 0), "thigh.R": (15, 12, 0), "shin.R": (30, 0, 0), "spine": (-8, 0, 10),
                    "upper_arm.R": (-10, 85, 0), "forearm.R": (-20, 0, 0), "upper_arm.L": (-10, -80, 0), "forearm.L": (-30, 0, 0), "head": (-5, 0, -10)},
    "platelet": {**stance(22, 30), "upper_arm.R": (-30, 40, 0), "forearm.R": (-60, 0, 0), "upper_arm.L": (-75, -40, 0), "forearm.L": (-5, 0, 0), "head": (-5, 0, 10)},
    "nk": {**stance(30, 45, 6), "spine": (15, 0, 12), "upper_arm.R": (-30, 60, 0), "forearm.R": (-30, 0, 0), "hand.R": (30, 0, 0),
           "upper_arm.L": (-50, -50, 0), "forearm.L": (-40, 0, 0), "hand.L": (-30, 0, 0), "head": (5, 0, 0)},
    "dendritic": {**stance(24, 26), "upper_arm.R": (-35, 50, 0), "forearm.R": (-30, 0, 0), "upper_arm.L": (-20, -45, 0), "forearm.L": (-20, 0, 0)},
    "neutrophil": {**stance(26, 32, 8), "spine": (6, 0, -10), "upper_arm.R": (-15, 25, 0), "forearm.R": (-35, 0, 0), "upper_arm.L": (-30, -15, 0), "forearm.L": (-80, 0, 0),
                   "head": (-5, 0, 15)},
    "memory_t": {**stance(18, 18), "upper_arm.R": (-30, 30, 0), "forearm.R": (-70, 0, 0), "upper_arm.L": (-40, -35, 0), "forearm.L": (-60, 0, 0), "head": (0, 0, -10)},
}

# 원화에서 '머리 꼭대기 ~ 발바닥'이 그림 높이의 몇 %인가 (참고 이미지 크기 맞춤용)
REF_FRAC = {"macrophage": 0.84, "killer_t": 0.95, "helper_t": 0.58, "b_cell": 0.93, "erythrocyte": 0.9,
            "platelet": 0.95, "nk": 0.93, "dendritic": 0.8, "neutrophil": 0.82, "memory_t": 0.97}


def apply_pose(arm, pose):
    bpy.context.view_layer.update()
    action = bpy.data.actions.new("REF_pose_" + arm.name)
    arm.animation_data_create().action = action
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    for name, deg in pose.items():
        pb = arm.pose.bones.get(name)
        if not pb:
            continue
        R = Euler([math.radians(a) for a in deg], "XYZ").to_matrix().to_4x4()
        M = pb.bone.matrix_local
        pb.rotation_quaternion = (M.inverted() @ R @ M).to_quaternion()
    bpy.context.view_layer.update()
    # 발이 바닥에 닿도록 골반을 내림
    low = min(min(arm.pose.bones[n].head.z, arm.pose.bones[n].tail.z) for n in ("foot.R", "foot.L", "shin.R", "shin.L"))
    hip = arm.pose.bones["hips"]
    delta = V((0, 0, -(low - 0.02)))
    hip.location = hip.bone.matrix_local.to_3x3().inverted() @ delta
    bpy.context.view_layer.update()
    for pb in arm.pose.bones:
        pb.keyframe_insert("rotation_quaternion", frame=1)
        pb.keyframe_insert("location", frame=1)


def posed_top(arm, ch):
    hb = arm.pose.bones["head"]
    return (hb.tail.z + 0.06 * ch.b["head"]) * arm.scale.z


# ======================================================================
#  장면 구성: 컬렉션 · 참고 이미지 · 카메라 · 조명 · 툰 재질
# ======================================================================
def collection(name, parent=None):
    col = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    if col.name not in (parent or bpy.context.scene.collection).children:
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def move_to(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def ref_image(cid, top_z, x, col):
    path = os.path.join(SPRITES, cid + ".webp")
    if not os.path.exists(path):
        print("참고 이미지 없음:", path)
        return None
    img = bpy.data.images.load(path, check_existing=True)
    w, h = img.size
    img_h = top_z / REF_FRAC.get(cid, 0.9)
    size = img_h * max(w, h) / h
    out = []
    for tag, pos, alpha in (("side", (x + 1.6 * max(1.0, w / h), 0.0, 0.0), 1.0), ("overlay", (x, 0.9, 0.0), 0.35)):
        e = bpy.data.objects.new(f"REF_{cid}_{tag}", None)
        e.empty_display_type = "IMAGE"
        e.data = img
        e.empty_display_size = size
        e.empty_image_offset = (-0.5, 0.0)
        e.location = pos
        e.rotation_euler = (math.pi / 2, 0, 0)
        e.empty_image_depth = "BACK" if tag == "overlay" else "DEFAULT"
        e.empty_image_side = "FRONT"
        e.use_empty_image_alpha = True
        e.color[3] = alpha
        e.hide_select = True
        col.objects.link(e)
        out.append(e)
    return out


def cameras(cid, x, top_z, col):
    tgt = bpy.data.objects.new(f"EMPTY_CamTarget_{cid}", None)
    tgt.location = (x, 0, top_z * 0.5)
    col.objects.link(tgt)
    cams = []
    for tag, loc, ortho in (("Front", (x + 0.8, -8, top_z * 0.5), True), ("3Q", (x - 3.2, -4.6, top_z * 0.62), False)):
        cd = bpy.data.cameras.new(f"CAM_{cid}_{tag}")
        if ortho:
            cd.type = "ORTHO"
            cd.ortho_scale = max(4.4, top_z * 2.1)
        else:
            cd.lens = 50
        cam = bpy.data.objects.new(f"CAM_{cid}_{tag}", cd)
        cam.location = loc
        col.objects.link(cam)
        con = cam.constraints.new("TRACK_TO")
        con.target = tgt if not ortho else None
        if ortho:
            cam.constraints.remove(con)
            cam.rotation_euler = (math.pi / 2, 0, 0)
        cams.append(cam)
    return cams


def lights(col):
    if bpy.data.objects.get("LGT_Key"):
        return
    for name, rot, energy, color in (("LGT_Key", (math.radians(55), 0, math.radians(-35)), 3.2, (1.0, 0.97, 0.92)),
                                     ("LGT_Rim", (math.radians(110), 0, math.radians(160)), 2.4, (0.75, 0.88, 1.0)),
                                     ("LGT_Fill", (math.radians(70), 0, math.radians(60)), 0.8, (1.0, 1.0, 1.0))):
        ld = bpy.data.lights.new(name, "SUN")
        ld.energy = energy
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.rotation_euler = rot
        col.objects.link(lo)
    w = bpy.context.scene.world or bpy.data.worlds.new("World")
    bpy.context.scene.world = w
    w.color = (0.32, 0.33, 0.36)
    if hasattr(w, "use_nodes") and not w.use_nodes:
        w.use_nodes = True
    bg = w.node_tree.nodes.get("Background")
    if bg:
        bg.inputs[0].default_value = (0.32, 0.33, 0.36, 1)
        bg.inputs[1].default_value = 0.6


def toonify(ch):
    """원화처럼 두 단계 셀 음영: Diffuse → Shader to RGB → ColorRamp(CONSTANT). 발광 재질은 그대로."""
    for name, m in getattr(ch, "_matobj", {}).items():
        if not name.startswith("m_") or m.get("toon"):
            continue
        nt = m.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        out = nt.nodes.get("Material Output")
        if not bsdf or not out:
            continue
        base = tuple(bsdf.inputs["Base Color"].default_value)
        dif = nt.nodes.new("ShaderNodeBsdfDiffuse")
        dif.inputs["Color"].default_value = (1, 1, 1, 1)
        s2r = nt.nodes.new("ShaderNodeShaderToRGB")
        ramp = nt.nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.interpolation = "CONSTANT"
        e0, e1 = ramp.color_ramp.elements
        e0.position, e1.position = 0.0, 0.32
        e0.color = (base[0] * 0.55, base[1] * 0.5, base[2] * 0.62, 1)
        e1.color = base
        emit = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(dif.outputs[0], s2r.inputs[0])
        nt.links.new(s2r.outputs[0], ramp.inputs[0])
        nt.links.new(ramp.outputs[0], emit.inputs[0])
        nt.links.new(emit.outputs[0], out.inputs["Surface"])
        m["toon"] = 1


def outline(body, thickness=0.006):
    """역방향 껍질 외곽선 (게임과 같은 방식)."""
    mat = bpy.data.materials.get("MAT_Outline") or bpy.data.materials.new("MAT_Outline")
    mat.diffuse_color = (0.04, 0.035, 0.05, 1)
    mat.use_backface_culling = True
    if hasattr(mat, "use_nodes") and not mat.use_nodes:
        mat.use_nodes = True
    nt = mat.node_tree
    if not mat.get("ok"):
        for n in list(nt.nodes):
            if n.type != "OUTPUT_MATERIAL":
                nt.nodes.remove(n)
        em = nt.nodes.new("ShaderNodeEmission")
        em.inputs[0].default_value = (0.03, 0.025, 0.04, 1)
        geo = nt.nodes.new("ShaderNodeNewGeometry")
        mix = nt.nodes.new("ShaderNodeMixShader")
        tr = nt.nodes.new("ShaderNodeBsdfTransparent")
        lp = nt.nodes.new("ShaderNodeLightPath")      # 그림자 광선에는 투명 → 껍질이 몸에 그림자를 드리우지 않음
        mx = nt.nodes.new("ShaderNodeMath")
        mx.operation = "MAXIMUM"
        nt.links.new(geo.outputs["Backfacing"], mx.inputs[0])
        nt.links.new(lp.outputs["Is Shadow Ray"], mx.inputs[1])
        nt.links.new(mx.outputs[0], mix.inputs[0])
        nt.links.new(em.outputs[0], mix.inputs[1])   # 카메라를 향한 면(껍질의 뒤쪽) = 검은 선
        nt.links.new(tr.outputs[0], mix.inputs[2])   # 뒤집힌 앞쪽 껍질 = 투명
        nt.links.new(mix.outputs[0], nt.nodes["Material Output"].inputs["Surface"])
        mat["ok"] = 1
    body.data.materials.append(mat)
    mod = body.modifiers.new("Outline", "SOLIDIFY")
    mod.thickness = thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.use_rim = False
    mod.material_offset = len(body.data.materials) - 1


def build_one(cid, x=0.0, ref=True, pose=True, toon=True):
    ch = ROSTER[cid]()
    arm, body = ch.build(clear=False)
    s = getattr(ch, "scale", 1.0)
    arm.scale = (s, s, s)
    arm.location.x = x
    col = collection(f"COL_{cid}")
    move_to(arm, col)
    move_to(body, col)
    arm.name, body.name = f"ARM_{cid}", f"SM_{cid}"
    arm.show_in_front = True
    arm.data.display_type = "STICK"
    if toon:
        toonify(ch)
        outline(body)
    if pose and cid in POSES:
        apply_pose(arm, POSES[cid])
    top = posed_top(arm, ch) if pose else 1.9 * s
    if ref:
        rc = collection(f"COL_{cid}_REF", col)
        ref_image(cid, top, x, rc)
        cameras(cid, x, top, rc)
    lights(collection("COL_Lights"))
    return ch, arm, body, top


def strip_for_game(arm, body):
    """게임용 .glb: 셀 음영/외곽선 노드 없이 원래 재질 이름(m_/glow_/decal_) 유지, 기본 자세로."""
    arm.data.pose_position = "REST"
    for mod in list(body.modifiers):
        if mod.name == "Outline":
            body.modifiers.remove(mod)
    mats = body.data.materials
    for i in range(len(mats) - 1, -1, -1):
        if mats[i] and mats[i].name.startswith("MAT_Outline"):
            mats.pop(index=i)


def render_compare(cid, out_png, arm, top):
    """원화와 나란히 놓은 확인용 렌더 (Cycles CPU, 정면 직교)."""
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24
    sc.render.resolution_x, sc.render.resolution_y = 720, 900
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Standard"
    cd = bpy.data.cameras.new("CAM_tmp")
    cd.type = "ORTHO"
    cd.ortho_scale = top * 1.25
    cam = bpy.data.objects.new("CAM_tmp", cd)
    cam.location = (arm.location.x, -8, top * 0.5)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    tmp = out_png + ".model.png"
    sc.render.filepath = tmp
    swapped = []
    for m in bpy.data.materials:   # Shader to RGB 는 EEVEE 전용 → Cycles 확인 렌더에서는 원래 BSDF 로 잠시 연결
        if m.get("toon"):
            nt = m.node_tree
            out, bsdf = nt.nodes.get("Material Output"), nt.nodes.get("Principled BSDF")
            old = out.inputs["Surface"].links[0].from_socket
            nt.links.new(bsdf.outputs[0], out.inputs["Surface"])
            swapped.append((nt, old, out))
    bpy.ops.render.render(write_still=True)
    for nt, old, out in swapped:
        nt.links.new(old, out.inputs["Surface"])
    bpy.data.objects.remove(cam)
    try:
        from PIL import Image
        model = Image.open(tmp).convert("RGBA")
        ref = Image.open(os.path.join(SPRITES, cid + ".webp")).convert("RGBA")
        H = model.height
        # 원화에서 캐릭터 높이(REF_FRAC)를 모델 렌더의 캐릭터 높이(top/ortho)에 맞춤
        char_px = H * (top / (top * 1.25))
        scale = char_px / (ref.height * REF_FRAC.get(cid, 0.9))
        ref = ref.resize((max(1, int(ref.width * scale)), max(1, int(ref.height * scale))))
        W = model.width + ref.width + 40
        sheet = Image.new("RGBA", (W, H), (90, 92, 98, 255))
        mb = int(H * (1 - 0.5 + 0.5 / 1.25) - 0)            # 모델 렌더에서 바닥(z=0) 위치
        mb = int(H * 0.5 + H * 0.5 / 1.25 * 1.0)
        sheet.alpha_composite(model, (0, 0))
        sheet.alpha_composite(ref, (model.width + 20, max(0, mb - ref.height)))
        sheet.convert("RGB").save(out_png)
        os.remove(tmp)
    except Exception as e:  # PIL 이 없는 Blender 에서는 모델 렌더만 남김
        print("비교 이미지 합성 생략:", e)


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else None
    if argv is None:      # Blender 화면 안에서 실행
        for i, cid in enumerate(BUILD):
            build_one(cid, x=i * SPACING * 1.6)
        return
    flags = {a for a in argv if a.startswith("--")}
    args = [a for a in argv if not a.startswith("--")]
    out, only = args[0], args[1:] or list(ROSTER)
    os.makedirs(out, exist_ok=True)
    for cid in only:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        ch, arm, body, top = build_one(cid)
        if "--render" in flags:
            render_compare(cid, os.path.join(out, cid + "_cmp.png"), arm, top)
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, cid + ".blend"))
        if "--glb" in flags:
            strip_for_game(arm, body)
            for o in list(bpy.context.scene.objects):
                o.select_set(o in (arm, body))
            bpy.ops.export_scene.gltf(filepath=os.path.join(out, cid + ".glb"), export_format="GLB", use_selection=True,
                                      export_yup=True, export_apply=False, export_animations=False)
        print("done", cid)


if __name__ == "__main__":
    main()
