"""세포 격투 - 면역 세포 10종 + 병원균 10종 캐릭터를 Blender로 만들어 .glb로 내보냄

    blender -b -P cell_fighters.py -- <출력폴더> [캐릭터id ...]

Blender 안에서 실행하면 맨 위 CHAR_TO_PREVIEW 캐릭터 하나를 장면에 만듭니다.
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402,F401  (bpy를 먼저 불러야 mathutils 사용 가능)
from mathutils import Vector as V  # noqa: E402

import cell_fighters_lib as L  # noqa: E402
from cell_fighters_lib import Char, head_center, head_point  # noqa: E402

CHAR_TO_PREVIEW = "neutrophil"


# ---------------------------------------------------------------- 공용 머리 장식
def hood(ch, mat, trim):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.035, 0.03)) * 1, 1.0, mat, ["head"], scale=(0.17 * hs, 0.17 * hs, 0.175 * hs), seg=20, rings=14)
    ch.torus(hc + V((0, -0.08, 0.0)), 0.135 * hs, 0.022, trim, ["head"], axis=(0, -1, 0.15), scale=(0.95, 1.12))
    pts = [hc + V((0, 0.16, -0.05)), hc + V((0, 0.22, -0.2)), hc + V((0, 0.22, -0.32))]
    bones = ch.sway("hood", "head", pts)
    ch.loft(pts, [0.05, 0.04, 0.005], mat, bones, seg=8, cap1="none")


def virus_spikes(ch, ma, mb, n=16, length=0.11, tip=None):
    for i in range(n):
        az = -math.pi + (i + 0.5) / n * 2 * math.pi * 1.0
        el = 0.25 + (i % 3) * 0.3
        if abs(az) < 0.95 and el < 0.7:
            az = math.copysign(1.0 + (i % 2) * 0.2, az if az else 1)
        p, nrm = head_point(ch, az, el, 0.025)
        m = ma if i % 2 else mb
        ch.spike(p - nrm * 0.02, nrm, length + (i % 2) * 0.03, 0.016, m, ["head"], seg=6)
        if tip:
            ch.ball(p + nrm * (length + (i % 2) * 0.03), 0.022, tip, ["head"], seg=8, rings=6)


def crown(ch, mat, tip, n=9):
    hc, hs = head_center(ch), ch.b["head"]
    base = hc + V((0, 0.02, 0.1 * hs))
    ch.torus(base, 0.125 * hs, 0.02, mat, ["head"], axis=(0, 0.2, 1))
    for i in range(n):
        a = i / n * 2 * math.pi
        p = base + V((math.cos(a) * 0.125 * hs, math.sin(a) * 0.125 * hs, 0))
        d = V((math.cos(a) * 0.45, math.sin(a) * 0.45, 1.0))
        ch.loft([p, p + d.normalized() * 0.08], [0.012, 0.014], mat, ["head"], seg=6, n=4)
        ch.ball(p + d.normalized() * 0.1, 0.032, tip, ["head"], seg=10, rings=6)


def ico_helmet(ch, mat, trim, visor_mat):
    hc, hs = head_center(ch), ch.b["head"]
    ch.ball(hc + V((0, 0.0, 0.02)), 0.2 * hs, mat, ["head"], seg=6, rings=4, smooth=False)
    ch.torus(hc + V((0, 0, -0.12)), 0.11, 0.025, trim, ["head"])
    ch.loft([hc + V((-0.13, -0.12, 0.0)), hc + V((0, -0.19, 0.01)), hc + V((0.13, -0.12, 0.0))], [0.035, 0.04, 0.035], visor_mat, ["head"], seg=10, side=(0, 0, 1), flat=(1.0, 0.4))


def spiral_horns(ch, mat, mat2):
    hc, hs = head_center(ch), ch.b["head"]
    for s in (-1, 1):
        base = hc + V((s * 0.1, 0.02, 0.1))
        pts = []
        for k in range(9):
            t = k / 8
            pts.append(base + V((s * (0.03 + t * 0.12) + math.cos(t * 9) * 0.025 * s, 0.03 + math.sin(t * 9) * 0.025 + t * 0.06, t * 0.16)))
        ch.loft(pts, [0.03, 0.025, 0.02, 0.012, 0.003], mat if s < 0 else mat2, ["head"], seg=8, n=18, cap1="none")


def capsule_armor(ch, mat, trim, pili=None):
    w, d = ch.b["w"], ch.b["d"]
    zs = [1.0, 1.08, 1.2, 1.32, 1.44, 1.5]
    rs = [0.14, 0.14, 0.15, 0.17, 0.165, 0.12]
    ch.loft([(0, 0, z) for z in zs], [r * w * 1.08 for r in rs], mat, ["hips", "spine", "chest"], seg=16, side=(1, 0, 0), flat=(1.0, 0.74 * d), n=12)
    for z in (1.12, 1.28):
        ch.torus((0, 0, z), 0.16 * w * 1.08, 0.012, trim, ["spine", "chest"], scale=(1.0, 0.76 * d))
    if pili:
        for i in range(18):
            a = i / 18 * 2 * math.pi
            z = 1.1 + (i % 3) * 0.12
            p = V((math.cos(a) * 0.17 * w, math.sin(a) * 0.13 * d, z))
            ch.spike(p, (math.cos(a), math.sin(a), 0.2), 0.04, 0.006, pili, ["spine", "chest"], seg=5)


def bead_cluster(ch, center, r, n, mats, bones, spread=1.0):
    for i in range(n):
        a = i * 2.399
        h = (i / max(1, n - 1) - 0.5) * 2
        rr = math.sqrt(max(0.0, 1 - h * h))
        p = V(center) + V((math.cos(a) * rr, math.sin(a) * rr, h)) * r * spread
        ch.ball(p, r * 0.55, mats[i % len(mats)], bones, seg=12, rings=8)


def wings(ch, mat, trim, length=0.45):
    for s in (-1, 1):
        root = V((s * 0.06, 0.15, 1.38))
        pts = [root, root + V((s * 0.15, 0.08, 0.1)), root + V((s * 0.3, 0.12, 0.05)), root + V((s * length, 0.14, -0.08))]
        bones = ch.sway(f"wing{'R' if s < 0 else 'L'}", "chest", pts)
        ch.loft(pts, [0.03, 0.09, 0.1, 0.03], mat, bones, seg=10, side=(0, 0, 1), flat=(1.0, 0.08), n=10)
        ch.loft(pts, [0.008, 0.008, 0.008, 0.004], trim, bones, seg=5, n=10)


def backpack(ch, mat, trim):
    d = ch.b["d"]
    ch.box((0, 0.17 * d, 1.3), (0.22, 0.1, 0.26), mat, ["chest"], bevel=0.03)
    ch.loft([(-0.08, 0.23 * d, 1.42), (-0.08, 0.23 * d, 1.2)], [0.03, 0.03], trim, ["chest"], seg=10, cap0="round", cap1="round")
    ch.loft([(0.08, 0.23 * d, 1.42), (0.08, 0.23 * d, 1.2)], [0.03, 0.03], trim, ["chest"], seg=10)


# ---------------------------------------------------------------- 면역 세포
def neutrophil():
    ch = Char("neutrophil", dict(top=0xe9e4f5, top2=0xb9a6e0, bottom=0x5b4f7a, skin=0xffd9c2, glove=0x3b3350, shoe=0x2b2540, hair=0xff8fb8, hair2=0xffc2d8,
                                 accent=0xd64b9a, nuc=0x8a4fd1, lens=0xff9ad0), {"w": 0.95, "limb": 0.95})
    L.body(ch)
    L.face(ch, 0xd64b9a, "sharp", mouth="grin")
    L.hair(ch, "messy", "hair", "hair2")
    L.goggles(ch, "metal", "glow:lens")
    L.back_orbs(ch, ["nuc", "nuc", "nuc"], 3, 0.065)
    L.collar(ch, "top2")
    L.belt(ch)
    L.pouches(ch, "bottom", 3)
    L.knee_pads(ch, "top2")
    L.cuffs(ch)
    L.straps(ch, "accent", cross=False)
    L.coat_tails(ch, "top", 2, 0.45, 0.12, trim="accent")
    L.granules(ch, "glow:accent", [((s * 0.2, -0.06, 1.48), ["chest"]) for s in (-1, 1)])
    L.emblem(ch, "accent", kind="cross")
    L.weapon_blade(ch, "blade", "accent", "sole", length=0.62, width=0.045, curve=0.03, hook=True)
    return ch


def macrophage():
    ch = Char("macrophage", dict(top=0xf2a65a, top2=0xd9823a, bottom=0x5a3b2a, skin=0xe8b48f, glove=0xffd27a, shoe=0x3a2a20, hair=0x6b3e1e, hair2=0x8a5530,
                                 accent=0xfff1c9, lyso=0xffe36b), {"w": 1.25, "d": 1.15, "limb": 1.25, "leg": 1.15, "head": 0.95})
    L.body(ch)
    L.face(ch, 0x8a5a2a, "sleepy", mouth="grin")
    L.hair(ch, "curly", "hair", "hair2")
    L.gauntlet(ch, "glove", "accent", "R", size=1.7)
    L.gauntlet(ch, "glove", "accent", "L", size=1.15)
    L.pauldrons(ch, "top2", "round", 1.25, trim="accent")
    L.belt(ch, "bottom", "accent", r=0.16)
    L.emblem(ch, "accent", kind="dot", r=0.04)
    L.tendrils(ch, "top", 4, "chest", [(-0.1, 0.17, 1.35), (0.1, 0.17, 1.35), (-0.05, 0.17, 1.2), (0.05, 0.17, 1.2)],
               [(-0.5, 1, -0.4), (0.5, 1, -0.4), (-0.3, 1, -0.9), (0.3, 1, -0.9)], length=0.45, r=0.04, name="pod", tip="glow:lyso")
    L.coat_tails(ch, "top2", 3, 0.4, 0.1, front=True)
    return ch


def dendritic():
    ch = Char("dendritic", dict(top=0x2c5f8a, top2=0x7fd3ff, bottom=0x1f2f4a, skin=0xf7d6c4, glove=0xe9f6ff, shoe=0x1a2333, hair=0xbfe9ff, hair2=0x7fd3ff,
                                accent=0xffe07a, orb=0xffe07a), {"w": 0.92, "limb": 0.92, "leg": 1.05})
    L.body(ch)
    L.face(ch, 0x4fb8ff, "normal")
    L.hair(ch, "long", "hair", "hair2")
    hc = head_center(ch)
    L.tendrils(ch, "top2", 4, "head", [hc + V((-0.09, 0.03, 0.12)), hc + V((0.09, 0.03, 0.12))], [(-0.7, 0.4, 0.8), (0.7, 0.4, 0.8), (-0.9, 0.6, 0.3), (0.9, 0.6, 0.3)],
               length=0.22, r=0.016, name="dend", tip="glow:orb")
    L.collar(ch, "top", h=0.11, r=0.09)
    L.coat_tails(ch, "top", 3, 0.78, 0.11, trim="accent", front=True)
    L.belt(ch, "accent", "metal")
    L.cuffs(ch, "top2")
    L.emblem(ch, "glow:orb", kind="dot", r=0.03)
    L.weapon_staff(ch, "metal", "glow:orb", length=1.25, back=0.32, trim="accent")
    return ch


def nk():
    ch = Char("nk", dict(top=0x1d3b3a, top2=0x2f6f6a, bottom=0x151f24, skin=0xf3cfb3, glove=0x101418, shoe=0x0f1316, hair=0x0f2a2a, hair2=0x3fe0c5,
                         accent=0x3fe0c5, scarf=0xd23a4a, claw=0x9ffff0), {"w": 0.93, "limb": 0.93, "leg": 1.04})
    L.body(ch)
    L.face(ch, 0x3fe0c5, "sharp")
    L.hair(ch, "spiky", "hair", "hair2")
    hc = head_center(ch)
    ch.loft([hc + V((-0.12, -0.06, -0.06)), hc + V((0, -0.135, -0.075)), hc + V((0.12, -0.06, -0.06))], [0.04, 0.045, 0.04], "top2", ["head"], seg=10, side=(0, 0, 1), flat=(1, 0.5))
    L.scarf(ch, "scarf", 0.6)
    L.claws(ch, "glow:claw", "R", 3, 0.2)
    L.claws(ch, "glow:claw", "L", 3, 0.2)
    L.straps(ch, "accent")
    L.belt(ch, "top2", "accent")
    L.pouches(ch, "top2", 4)
    L.knee_pads(ch, "top2")
    L.cuffs(ch, "accent")
    return ch


def helper_t():
    ch = Char("helper_t", dict(top=0x2a4ea0, top2=0xf1f4ff, bottom=0x1e2a50, skin=0xffdcc0, glove=0xf1f4ff, shoe=0x1a1f33, hair=0xffd34d, hair2=0xffe99a,
                               accent=0xffd34d, cape=0xc8283c), {"w": 1.05, "limb": 1.02})
    L.body(ch)
    L.face(ch, 0x3a7bff, "normal", mouth="grin")
    L.hair(ch, "slick", "hair", "hair2")
    L.pauldrons(ch, "top2", "plate", 1.0)
    L.cape(ch, "cape", 0.9, 0.22, 3, trim="accent")
    L.collar(ch, "top2")
    L.belt(ch)
    L.emblem(ch, "accent", kind="cross")
    L.straps(ch, "accent", cross=False)
    L.cuffs(ch)
    L.weapon_spear(ch, "metal", "blade", length=1.6, head_len=0.28, back=0.45, deco="accent")
    return ch


def killer_t():
    ch = Char("killer_t", dict(top=0x2b2b33, top2=0x2b2b33, bottom=0x3a3f4a, skin=0xe7b892, glove=0xd8323c, shoe=0x1c1c22, hair=0x22222a, hair2=0xd8323c,
                               accent=0xd8323c), {"w": 1.15, "d": 1.08, "limb": 1.22, "leg": 1.08})
    L.body(ch, bare_arms=True)
    L.face(ch, 0xd8323c, "sharp", mouth="fang")
    L.hair(ch, "mohawk", "hair", "hair2")
    hc = head_center(ch)
    ch.torus(hc + V((0, 0, 0.06)), 0.14, 0.016, "accent", ["head"], axis=(0, 0.2, 1))
    pts = [hc + V((0.05, 0.13, 0.05)), hc + V((0.08, 0.22, 0.0)), hc + V((0.1, 0.3, -0.06))]
    ch.loft(pts, [0.025, 0.022, 0.018], "accent", ch.sway("band", "head", pts), seg=6, side=(1, 0, 0), flat=(1, 0.3))
    L.gauntlet(ch, "glove", "metal", "R", 1.1, spikes=3, spike_mat="metal")
    L.gauntlet(ch, "glove", "metal", "L", 1.1, spikes=3, spike_mat="metal")
    L.belt(ch, "sole", "accent")
    L.knee_pads(ch, "accent")
    L.emblem(ch, "accent", kind="y")
    return ch


def b_cell():
    ch = Char("b_cell", dict(top=0x4f9dff, top2=0xfff3c4, bottom=0x3b6ea8, skin=0xffdcc6, glove=0x7ac7ff, shoe=0x2a4a75, hair=0x8a5cff, hair2=0xb79cff,
                             accent=0xffd34d, orb=0xffd34d), {"w": 0.92, "limb": 0.92, "head": 1.05})
    L.body(ch)
    L.face(ch, 0x3d8bff, "big", mouth="grin")
    L.hair(ch, "twintail", "hair", "hair2")
    L.skirt(ch, "top2", 0.26, 8, 1.3, trim="accent")
    backpack(ch, "top2", "accent")
    L.emblem(ch, "accent", kind="y")
    L.belt(ch, "accent", "metal")
    L.cuffs(ch, "accent")
    hc = head_center(ch)
    ch.loft([hc + V((0, 0.02, 0.13)), hc + V((0, 0.03, 0.22))], [0.008, 0.008], "accent", ["head"], seg=6)
    for s in (-1, 1):
        ch.loft([hc + V((0, 0.03, 0.22)), hc + V((s * 0.04, 0.03, 0.27))], [0.008, 0.006], "accent", ["head"], seg=6)
    L.weapon_staff(ch, "top2", "glow:orb", length=1.0, back=0.25, trim="accent")
    return ch


def eosinophil():
    ch = Char("eosinophil", dict(top=0xff6f7d, top2=0xffd0d4, bottom=0x7a2738, skin=0xffd9c6, glove=0xffd0d4, shoe=0x5a1e2a, hair=0xff3f5e, hair2=0xffa0b0,
                                 accent=0xffe07a, gran=0xff2f4f), {"w": 0.92, "limb": 0.92, "leg": 1.06})
    L.body(ch)
    L.face(ch, 0xff3f5e, "normal")
    L.hair(ch, "ponytail", "hair", "hair2")
    L.collar(ch, "top2")
    L.skirt(ch, "top", 0.36, 6, 1.5, name="sash", trim="glow:gran")
    L.belt(ch, "accent", "metal")
    spots = []
    for S, s in (("R", -1), ("L", 1)):
        spots += [((s * 0.245, -0.05, 1.3), [f"upper_arm.{S}"]), ((s * 0.25, -0.05, 1.05), [f"forearm.{S}"]), ((s * 0.21, -0.07, 1.47), ["chest"])]
    L.granules(ch, "glow:gran", spots, 0.026)
    L.weapon_spear(ch, "accent", "blade", length=1.7, head_len=0.32, back=0.5, deco="glow:gran")
    return ch


def basophil():
    ch = Char("basophil", dict(top=0x2b2a6b, top2=0x5b4fd1, bottom=0x1e1d4a, skin=0xe9d0c0, glove=0x1e1d4a, shoe=0x141332, hair=0xd8d2ff, hair2=0xffffff,
                               accent=0x3fd0ff, gran=0x5b8bff), {"w": 0.98, "limb": 0.95})
    L.body(ch)
    L.face(ch, 0x5b8bff, "sleepy")
    L.hair(ch, "messy", "hair", "hair2")
    hood(ch, "top", "accent")
    L.skirt(ch, "top", 0.55, 10, 1.6, name="robe", trim="glow:gran")
    L.belt(ch, "accent", "glow:gran")
    L.granules(ch, "glow:gran", [((math.sin(a) * 0.17, -math.cos(a) * 0.13, 1.25 + (i % 2) * 0.12), ["spine", "chest"]) for i, a in enumerate([-0.8, -0.3, 0.3, 0.8])], 0.025)
    L.cuffs(ch, "accent")
    L.weapon_staff(ch, "metal", "glow:gran", length=1.35, back=0.35, trim="accent")
    return ch


def mast():
    ch = Char("mast", dict(top=0xa23ca8, top2=0xf6c3ff, bottom=0x4a1f52, skin=0xffd9c6, glove=0xf6c3ff, shoe=0x3a1840, hair=0xffd84d, hair2=0xff9f3f,
                           accent=0xffd84d, gran=0xff7ae0), {"w": 1.08, "limb": 1.08})
    L.body(ch)
    L.face(ch, 0xa23ca8, "big", mouth="grin")
    L.hair(ch, "bob", "hair", "hair2")
    L.pauldrons(ch, "top2", "round", 1.05, trim="accent")
    L.belt(ch)
    L.pouches(ch, "top2", 3)
    L.knee_pads(ch, "top2")
    spots = [((math.sin(a) * 0.16, -math.cos(a) * 0.12, 1.15 + (i % 3) * 0.1), ["spine", "chest"]) for i, a in enumerate([-1.0, -0.5, 0.0, 0.5, 1.0])]
    L.granules(ch, "glow:gran", spots, 0.024)
    L.coat_tails(ch, "top", 2, 0.4, 0.12, trim="accent")
    L.weapon_hammer(ch, "top2", "sole", "accent", length=0.8, size=0.14)
    return ch


# ---------------------------------------------------------------- 병원균
def influenza():
    ch = Char("influenza", dict(top=0x3b1f5e, top2=0x6a2fa8, bottom=0x24123a, skin=0xd9c9e9, glove=0x24123a, shoe=0x1a0f2a, hair=0x9cff5a, hair2=0x5ad13a,
                                accent=0x9cff5a, spA=0xff5a7a, spB=0x9cff5a), {"w": 0.92, "limb": 0.92})
    L.body(ch)
    L.face(ch, 0x9cff5a, "sharp", mouth="fang", lash=0x2a0f3a)
    L.hair(ch, "messy", "hair", "hair2")
    virus_spikes(ch, "spA", "spB", 18, 0.1, tip="glow:spB")
    L.coat_tails(ch, "top2", 2, 0.55, 0.12, trim="accent")
    L.collar(ch, "top2")
    L.belt(ch, "accent", "metal")
    L.emblem(ch, "glow:spB", kind="spikeball", r=0.03)
    L.weapon_staff(ch, "top2", "spA", length=0.9, back=0.25, prongs=True, trim="spB")
    return ch


def corona():
    ch = Char("corona", dict(top=0x6b1f2f, top2=0xc23b4f, bottom=0x2a0f18, skin=0xe8d4d0, glove=0x2a0f18, shoe=0x1a0a10, hair=0xff9f5a, hair2=0xffd34d,
                             accent=0xffb84d, crown=0xff5a3a, tip=0xffd34d), {"w": 1.0, "leg": 1.05})
    L.body(ch)
    L.face(ch, 0xffb84d, "sharp", mouth="grin")
    L.hair(ch, "slick", "hair", "hair2")
    crown(ch, "crown", "glow:tip", 10)
    L.cape(ch, "top2", 0.95, 0.24, 3, trim="accent")
    L.pauldrons(ch, "top2", "spike", 0.9, trim="crown")
    L.belt(ch)
    L.emblem(ch, "glow:tip", kind="spikeball", r=0.03)
    L.weapon_blade(ch, "blade", "crown", "sole", length=0.95, width=0.05, curve=0.1)
    return ch


def phage():
    ch = Char("phage", dict(top=0x5d6b85, top2=0x9aa3b8, bottom=0x3a4255, skin=0x9aa3b8, glove=0x3a4255, shoe=0x2a3040, accent=0x5affd2, vis=0x5affd2),
              {"w": 0.82, "limb": 0.82, "leg": 1.05})
    L.body(ch, gloves=True)
    ico_helmet(ch, "top2", "top", "glow:vis")
    for z in (1.06, 1.14, 1.22, 1.3, 1.38):
        ch.torus((0, 0, z), 0.135, 0.018, "top2", ["spine", "chest"], scale=(1.0, 0.78))
    L.tendrils(ch, "top2", 6, "hips", [(-0.1, 0.05, 0.98), (0.1, 0.05, 0.98), (0, 0.1, 0.98)],
               [(-1, 0.3, -0.6), (1, 0.3, -0.6), (-0.6, 1, -0.6), (0.6, 1, -0.6), (-1, -0.2, -0.3), (1, -0.2, -0.3)], length=0.35, r=0.014, name="fiber", tip="glow:vis")
    L.claws(ch, "glow:vis", "R", 2, 0.16)
    L.claws(ch, "glow:vis", "L", 2, 0.16)
    L.knee_pads(ch, "top2")
    L.cuffs(ch, "glow:vis")
    return ch


def ecoli():
    ch = Char("ecoli", dict(top=0x8bc34a, top2=0xd4e86a, bottom=0x33501f, skin=0xf3d2b6, glove=0x33501f, shoe=0x22361a, hair=0x6a4a2a, hair2=0x8a6a3a,
                            accent=0xffe066, flag=0xd4e86a), {"w": 0.98})
    L.body(ch)
    L.face(ch, 0x6abf2a, "normal", mouth="grin")
    L.hair(ch, "messy", "hair", "hair2")
    capsule_armor(ch, "top2", "top", pili="flag")
    L.tendrils(ch, "flag", 6, "hips", [(-0.08, 0.13, 1.05), (0.08, 0.13, 1.05), (0, 0.14, 1.15)],
               [(-0.6, 1, -0.5), (0.6, 1, -0.5), (0, 1, -0.2), (-0.3, 1, -0.9), (0.3, 1, -0.9), (0, 1, 0.3)], length=0.55, r=0.016, name="flag")
    L.belt(ch, "accent", "metal")
    L.cuffs(ch, "accent")
    L.chain_weapon(ch, "flag", "accent", 12, 0.035)
    return ch


def staph():
    ch = Char("staph", dict(top=0xd4a017, top2=0xffd84d, bottom=0x5a3d0a, skin=0xe6c08f, glove=0xffd84d, shoe=0x3a2806, hair=0xffefa0, hair2=0xffd84d,
                            accent=0xff8a2a, beadA=0xffc72c, beadB=0xffe27a), {"w": 1.28, "d": 1.18, "limb": 1.3, "leg": 1.1, "head": 0.95})
    L.body(ch)
    L.face(ch, 0xff8a2a, "sharp", mouth="fang")
    L.hair(ch, "curly", "hair", "hair2")
    for s, S in ((-1, "R"), (1, "L")):
        bead_cluster(ch, (s * 0.23, 0, 1.49), 0.09, 7, ["beadA", "beadB"], ["chest", f"upper_arm.{S}"])
        bead_cluster(ch, (s * 0.255, -0.01, 1.03), 0.08, 6, ["beadA", "beadB"], [f"forearm.{S}"], spread=0.9)
        bead_cluster(ch, (s * 0.255, -0.01, 0.86), 0.075, 5, ["beadA", "beadB"], [f"hand.{S}"], spread=0.8)
    bead_cluster(ch, (0, 0.17 * 1.18, 1.3), 0.13, 9, ["beadA", "beadB"], ["chest"])
    L.belt(ch, "accent", "metal", r=0.17)
    L.knee_pads(ch, "beadA")
    return ch


def strep():
    ch = Char("strep", dict(top=0x2f7d6a, top2=0x7fe0c0, bottom=0x163a32, skin=0xf0d0bc, glove=0x163a32, shoe=0x0f2a24, hair=0x7fe0c0, hair2=0x2f7d6a,
                            accent=0xff7aa8, beadA=0x7fe0c0, beadB=0xff7aa8), {"w": 0.96})
    L.body(ch)
    L.face(ch, 0xff7aa8, "sharp", mouth="grin")
    L.hair(ch, "spiky", "hair", "hair2")
    d = 1.0
    for i in range(9):          # 사슬 모양 띠
        t = i / 8
        p = V((-0.14 + t * 0.28, -0.13 * d - 0.012, 1.46 - t * 0.38))
        ch.ball(p, 0.024, "beadA" if i % 2 else "beadB", ["spine", "chest"], seg=10, rings=6)
    L.coat_tails(ch, "top", 2, 0.55, 0.12, trim="beadB")
    L.belt(ch, "accent", "metal")
    L.cuffs(ch, "beadB")
    L.chain_weapon(ch, "beadA", "beadB", 11, 0.045)
    return ch


def tb():
    ch = Char("tb", dict(top=0x8a8f6a, top2=0xd8d3a0, bottom=0x3e4232, skin=0xd9cbb8, glove=0x5a5e48, shoe=0x2e3226, hair=0xe8e2c0, hair2=0xc8c0a0,
                         accent=0xc0392b, blade=0xd8d3a0, cape=0x5a2020), {"w": 1.15, "d": 1.08, "limb": 1.12, "leg": 1.05})
    L.body(ch)
    L.face(ch, 0xc0392b, "sleepy", brow=0x8a8270)
    L.hair(ch, "slick", "hair", "hair2")
    L.pauldrons(ch, "top2", "plate", 1.15)
    for k in range(4):           # 막대 조각 갑옷
        ch.box((0, -0.125 * 1.08 - 0.01, 1.42 - k * 0.085), (0.26 - k * 0.025, 0.03, 0.07), "top2", ["spine", "chest"], bevel=0.015)
    L.cape(ch, "cape", 0.8, 0.22, 2, trim="accent")
    L.belt(ch, "accent", "top2", r=0.165)
    L.knee_pads(ch, "top2")
    L.weapon_blade(ch, "blade", "accent", "sole", length=1.15, width=0.075, curve=0.0)
    return ch


def helico():
    ch = Char("helico", dict(top=0x3a8fd6, top2=0x9fdcff, bottom=0x1f3f66, skin=0xf3d4c0, glove=0x1f3f66, shoe=0x15294a, hair=0x1f3f66, hair2=0x9fdcff,
                             accent=0xffe066, flag=0x9fdcff), {"w": 0.95, "leg": 1.04})
    L.body(ch)
    L.face(ch, 0x9fdcff, "normal", mouth="grin")
    L.hair(ch, "messy", "hair", "hair2")
    spiral_horns(ch, "hair2", "accent")
    L.tendrils(ch, "flag", 4, "hips", [(-0.05, 0.14, 1.0), (0.05, 0.14, 1.0)], [(-0.4, 1, -0.6), (0.4, 1, -0.6), (-0.2, 1, -0.2), (0.2, 1, -0.2)], length=0.5, r=0.015, name="flag")
    L.collar(ch, "top2")
    L.belt(ch)
    L.cuffs(ch, "top2")
    L.weapon_spear(ch, "metal", "accent", length=1.45, head_len=0.3, back=0.4, deco="top2")
    g, c = L.BLADE, L._grip()
    tip0 = c + g * (1.45 - 0.4)
    for k in range(4):
        ch.torus(tip0 + g * (0.03 + k * 0.06), 0.045 - k * 0.009, 0.01, "top2", ["hand.R"], axis=g + V((0.3, 0, 0)))
    return ch


def candida():
    ch = Char("candida", dict(top=0x7a5aa0, top2=0xb58ad8, bottom=0x6a4a8a, skin=0xf6dcd0, glove=0xb58ad8, shoe=0x4a3266, hair=0xf6f0ff, hair2=0xd8c8f0,
                              accent=0xc6ff4a, spore=0xc6ff4a), {"w": 0.92, "limb": 0.92})
    L.body(ch)
    L.face(ch, 0x9a5cd8, "sleepy", mouth="grin")
    L.hair(ch, "long", "hair", "hair2")
    hc = head_center(ch)
    for i, (off, r, m) in enumerate([((0, 0.02, 0.15), 0.13, "top2"), ((0.03, 0.04, 0.27), 0.085, "top"), ((0.05, 0.07, 0.36), 0.055, "top2"), ((0.07, 0.1, 0.42), 0.03, "glow:spore")]):
        ch.ball(hc + V(off), r, m, ["head"], scale=(1.0, 1.0, 0.8))
    ch.torus(hc + V((0, 0.02, 0.1)), 0.17, 0.02, "top2", ["head"], axis=(0, 0.15, 1))
    L.skirt(ch, "top2", 0.42, 10, 1.7, name="hypha", trim="glow:spore")
    L.belt(ch, "accent", "glow:spore")
    L.cuffs(ch, "top2")
    L.weapon_staff(ch, "top2", "glow:spore", length=1.2, back=0.3, trim="top")
    return ch


def plasmo():
    ch = Char("plasmo", dict(top=0x8a1f3a, top2=0xffb0c0, bottom=0x2a0f1a, skin=0xe9c9c0, glove=0x2a0f1a, shoe=0x1a0a12, hair=0x2a0f1a, hair2=0xff4f7a,
                             accent=0xff4f7a, wing=0xffd6e0, blade=0xffe0e8), {"w": 0.9, "limb": 0.9, "leg": 1.06})
    L.body(ch)
    L.face(ch, 0xff4f7a, "sharp")
    L.hair(ch, "ponytail", "hair", "hair2")
    wings(ch, "wing", "accent", 0.48)
    L.skirt(ch, "top", 0.3, 6, 1.4, name="sash", trim="accent")
    L.collar(ch, "top2")
    L.cuffs(ch, "accent")
    L.claws(ch, "glow:accent", "L", 3, 0.16)
    L.weapon_blade(ch, "blade", "accent", "sole", length=0.55, width=0.05, curve=0.16)
    return ch


ROSTER = [neutrophil, macrophage, dendritic, nk, helper_t, killer_t, b_cell, eosinophil, basophil, mast,
          influenza, corona, phage, ecoli, staph, strep, tb, helico, candida, plasmo]


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    if not argv:
        fn = {f.__name__: f for f in ROSTER}[CHAR_TO_PREVIEW]
        fn().build(clear=False)
        return
    out, only = argv[0], set(argv[1:])
    os.makedirs(out, exist_ok=True)
    for fn in ROSTER:
        if only and fn.__name__ not in only:
            continue
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True)
        ch = fn()
        ch.build(clear=False)
        ch.export(os.path.join(out, fn.__name__ + ".glb"))
        print("exported", fn.__name__)


if __name__ == "__main__":
    main()
