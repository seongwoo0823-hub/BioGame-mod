# 식물 그림판(2048, 4x4 칸): Poly Haven 잎·가지 사진을 오려 가지·덩굴 모양으로 쌓고, 통째 식물은 Blender 로 찍음
import sys, math, os, numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as ndi
DL = os.environ.get('BS_DL', 'C:/Unreal/StrikeBake/dl/C'); OUT = os.environ.get('BS_OUT', 'C:/Unreal/StrikeBake/out/c')
T = 512; rng = np.random.default_rng(7)

def cut(name, leaf, minA, box=None, drop_dark=True):
    """알파에서 떨어진 조각을 하나씩 오려 냄"""
    d = f'{DL}/sub/{name}/'; c = np.asarray(Image.open(f'{d}{leaf}_diff.jpg').convert('RGB')); a = np.asarray(Image.open(f'{d}{leaf}_alpha.png').convert('L').resize(c.shape[1::-1]))
    m = a > 90
    if box: q = np.zeros_like(m); q[box[1]:box[3], box[0]:box[2]] = 1; m = m & q
    L, n = ndi.label(m); out = []
    for i, s in enumerate(ndi.find_objects(L)):
        k = L[s] == i + 1
        if k.sum() < minA or c[s][k].mean() < 22: continue
        im = np.dstack([c[s], np.where(k, a[s], 0)]).astype(np.uint8); out.append(Image.fromarray(im))
    return out

def paste(cv, im, x, y, ang, size, tint=(1, 1, 1), origin=(.5, 1.)):
    """조각의 밑동(origin)을 (x,y)에 놓고 ang(위=0, 시계) 로 돌려 붙임"""
    k = size / max(im.size); w, h = max(2, int(im.width * k)), max(2, int(im.height * k)); im = im.resize((w, h), Image.LANCZOS)
    R = int(math.hypot(w, h)) + 2; p = Image.new('RGBA', (2 * R, 2 * R)); p.paste(im, (int(R - w * origin[0]), int(R - h * origin[1]))); p = p.rotate(-math.degrees(ang), Image.BICUBIC)
    a = np.asarray(p).astype(np.float32); a[..., :3] *= np.array(tint, np.float32); cv.alpha_composite(Image.fromarray(a.clip(0, 255).astype(np.uint8)), (0, 0)) if False else None
    q = Image.fromarray(a.clip(0, 255).astype(np.uint8)); X, Y = int(x - R), int(y - R); sx, sy = max(0, -X), max(0, -Y); X, Y = max(0, X), max(0, Y)
    if sx < q.width and sy < q.height and X < cv.width and Y < cv.height: cv.alpha_composite(q.crop((sx, sy, min(q.width, sx + cv.width - X), min(q.height, sy + cv.height - Y))), (X, Y))

def stick(cv, pts, w0, w1, col):
    d = ImageDraw.Draw(cv); n = len(pts) - 1
    for i in range(n): w = w0 + (w1 - w0) * i / n; d.line([pts[i], pts[i + 1]], fill=col + (255,), width=max(1, int(round(w))))

S = 2  # 두 배로 그려 줄임
new = lambda: Image.new('RGBA', (T * S, T * S))
def g(v, s=.12): return tuple(v * (1 + rng.normal(0, s * .4)) * c for c in (1 + rng.normal(0, s * .5), 1, 1 - abs(rng.normal(0, s))))

def branch(pieces, n, size, spread, tint, side=14, curve=.25, twig=(70, 58, 44), origin=(.5, 1.)):
    """밑동이 아래 가운데인 나뭇가지 한 장"""
    cv = new(); W = T * S; L = []
    main = [(W * .5 + math.sin(t * 2.2) * W * .03, W * .99 - t * W * .78) for t in np.linspace(0, 1, 12)]; stick(cv, main, 11, 3, twig)
    for i in range(side):
        t = .12 + .86 * i / side; x, y = main[int(t * 11)]; s = 1 if i % 2 else -1; a = s * (spread - t * .5 + rng.normal(0, .12)); ln = W * (.36 - .17 * t) * rng.uniform(.75, 1.1)
        p = [(x + math.sin(a + s * curve * k) * ln * k, y - math.cos(a + s * curve * k) * ln * k) for k in np.linspace(0, 1, 7)]; stick(cv, p, 5, 2, twig); L += [(q, a + s * curve * k, t) for q, k in zip(p, np.linspace(0, 1, 7))]
    for (x, y) in main[4:]: L.append(((x, y), 0, 1))
    for i in range(n):
        (x, y), a, t = L[rng.integers(len(L))]; z = i / n  # 뒤쪽 잎은 어둡게
        paste(cv, pieces[rng.integers(len(pieces))], x + rng.normal(0, 8), y + rng.normal(0, 8), a + rng.normal(0, .75), W * size * rng.uniform(.7, 1.15), tuple(c * (.45 + .6 * z) for c in np.multiply(g(1), tint)), origin)
    return cv.resize((T, T), Image.LANCZOS)

def ivy(pieces, n, hang):
    cv = new(); W = T * S; A = []
    for s in range(15 if hang else 20):
        x, y = (rng.uniform(.06, .94) * W, W * .02) if hang else (W * .5, W * .5); a = math.pi + rng.normal(0, .15) if hang else s / 20 * 2 * math.pi; ln = W * (rng.uniform(.4, .93) if hang else rng.uniform(.26, .44)); p = [(x, y)]
        for k in range(16): a += rng.normal(0, .12); x += math.sin(a) * ln / 16; y -= math.cos(a) * ln / 16; p.append((x, y))
        stick(cv, p, 5, 2, (58, 48, 36)); A += [(q, a, k / 16) for k, q in enumerate(p)]
    for i in range(n):
        (x, y), a, t = A[rng.integers(len(A))]; z = i / n; x += rng.normal(0, W * .035 * (1.1 - t * .6)); y += rng.normal(0, W * .02); r = W * .06 * rng.uniform(.6, 1.15) * (1.15 - .5 * t)
        if not r < x < W - r or not r < y < W - r: continue
        paste(cv, pieces[rng.integers(len(pieces))], x, y, math.pi + rng.normal(0, .8), r, tuple(c * (.34 + .58 * z) for c in np.multiply(g(1), (.72, .92, .8))))
    return cv.resize((T, T), Image.LANCZOS)

def blade(d, x, h, lean, w, col, base=None):
    W = T * S; n = 9; L, R = [], []
    for k in range(n + 1):
        t = k / n; cx = x + lean * t ** 1.9; cy = W - 1 - h * t * (1 - .12 * abs(lean) / W * t); r = w * (1 - t ** 2.2) * .5 + .4; L.append((cx - r, cy)); R.append((cx + r, cy))
    for k in range(n):
        t = k / n; f = .42 + .68 * t; c = tuple(int(min(255, v * f)) for v in col); d.polygon([L[k], L[k + 1], R[k + 1], R[k]], fill=c + (255,)); m = tuple(int(min(255, v * f * 1.22)) for v in col); d.line([((L[k][0] + R[k][0]) / 2, L[k][1]), ((L[k + 1][0] + R[k + 1][0]) / 2, L[k + 1][1])], fill=m + (255,), width=1)

def grass(n, hmax, dry, wid=9, seed=False, spread=.4):
    cv = new(); d = ImageDraw.Draw(cv); W = T * S
    for i in range(n):
        x = W * .5 + rng.normal(0, spread) * W * .42; x = min(W * .93, max(W * .07, x)); h = W * hmax * rng.uniform(.45, 1); lean = rng.normal(0, .16) * W + (x - W / 2) * .35; lean = min(W * .97 - x, max(W * .03 - x, lean))
        y = rng.random() < dry; c = np.array((176, 156, 96) if y else (92, 118, 46)) * rng.uniform(.7, 1.12); blade(d, x, h, lean, wid * rng.uniform(.6, 1.25), c)
        if seed and rng.random() < .22:
            tx, ty = x + lean, W - 1 - h * (1 - .12 * abs(lean) / W)
            for k in range(26): u = k / 26; px, py = tx + rng.normal(0, 5), ty + u * 95; d.ellipse([px - 4, py - 7, px + 4, py + 7], fill=tuple(int(v) for v in np.array((168, 140, 92)) * rng.uniform(.7, 1.1)) + (255,))
    return cv.resize((T, T), Image.LANCZOS)

def petal(d, x, y, a, l, w, col, dark):
    P = []; Q = []
    for k in range(13):
        t = k / 12; r = w * math.sin(math.pi * min(1, t * .88 + .1)) ** .8 * (.35 + .65 * t); bx, by = x + math.sin(a) * l * t, y - math.cos(a) * l * t; wv = math.sin(t * 9) * w * .08; P.append((bx + math.cos(a) * (r + wv), by + math.sin(a) * (r + wv))); Q.append((bx - math.cos(a) * (r - wv), by - math.sin(a) * (r - wv)))
    d.polygon(P + Q[::-1], fill=tuple(int(v) for v in col) + (255,))
    for s in (-.5, -.25, 0, .25, .5): d.line([(x, y), (x + math.sin(a) * l * .8 + math.cos(a) * w * s * .9, y - math.cos(a) * l * .8 + math.sin(a) * w * s * .9)], fill=tuple(int(v) for v in dark) + (255,), width=1)

def iris():
    cv = new(); d = ImageDraw.Draw(cv); W = T * S
    for i in range(46): x = W * (.5 + rng.normal(0, .17)); lean = rng.normal(0, .1) * W + (x - W / 2) * .5; blade(d, x, W * rng.uniform(.35, .7), lean, 15 * rng.uniform(.6, 1.2), np.array((88, 116, 62)) * rng.uniform(.65, 1.05))
    for i in range(9):
        x = W * (.14 + .09 * i + rng.normal(0, .012)); y = W * rng.uniform(.12, .42); bx = W * .5 + (x - W * .5) * .45; d.line([(bx, W), (bx * .5 + x * .5, (W + y) / 2), (x, y)], fill=(74, 98, 50, 255), width=6)
        q = rng.uniform(.82, 1.1); c = np.array((138, 84, 168)) * q; k = np.array((92, 48, 122)) * q; z = W * .058 * rng.uniform(.85, 1.15)
        for a in (math.pi * .62, -math.pi * .62, math.pi): petal(d, x, y, a + rng.normal(0, .12), z * 1.25, z * .42, c * rng.uniform(.82, .98), k)
        d.ellipse([x - z * .1, y + z * .2, x + z * .1, y + z * .6], fill=(212, 170, 60, 255))
        for a in (-.42, .42, 0): petal(d, x, y, a + rng.normal(0, .1), z * 1.1, z * .3, c * 1.14, k)
    return cv.resize((T, T), Image.LANCZOS)

def umbel():
    cv = new(); d = ImageDraw.Draw(cv); W = T * S
    for i in range(70): x = W * (.5 + rng.normal(0, .18)); blade(d, x, W * rng.uniform(.18, .5), rng.normal(0, .12) * W, 8, np.array((96, 122, 58)) * rng.uniform(.65, 1.05))
    for i in range(11):
        x = W * (.1 + .08 * i + rng.normal(0, .012)); y = W * rng.uniform(.14, .5); bx = W * .5 + (x - W * .5) * .5; d.line([(bx, W), (x, y + 40)], fill=(96, 116, 62, 255), width=4); r = W * .05 * rng.uniform(.7, 1.2)
        for k in range(20): a = rng.uniform(-1, 1); px, py = x + a * r, y + abs(a) * r * .32 + rng.normal(0, 5); d.line([(x, y + 40), (px, py)], fill=(104, 124, 70, 255), width=1); [d.ellipse([px + ox - 4, py + oy - 3, px + ox + 4, py + oy + 3], fill=(222, 220, 205, 255)) for ox, oy in rng.normal(0, 6, (6, 2))]
    return cv.resize((T, T), Image.LANCZOS)

def deadwood():
    cv = new(); W = T * S
    def go(x, y, a, l, w):
        if l < 24: return
        p = [(x, y)]
        for k in range(5): a += rng.normal(0, .1); x += math.sin(a) * l / 5; y -= math.cos(a) * l / 5; p.append((x, y))
        stick(cv, p, w, w * .7, tuple(int(v) for v in np.array((92, 80, 66)) * rng.uniform(.7, 1.1)))
        for s in (-1, 1): go(x, y, a + s * rng.uniform(.25, .6), l * rng.uniform(.62, .82), w * .68)
    go(W / 2, W, 0, W * .24, 13); return cv.resize((T, T), Image.LANCZOS)

def fungus():  # 격리실에 늘어진 균사
    cv = new(); d = ImageDraw.Draw(cv); W = T * S
    for i in range(190):
        x = rng.uniform(.03, .97) * W; y = 0; a = rng.normal(0, .12); l = W * rng.beta(1.3, 2.3) * .97; w = rng.uniform(2, 11); c = np.array((168, 158, 128)) * rng.uniform(.45, 1.05)
        for k in range(18): a += rng.normal(0, .07); nx, ny = x + math.sin(a) * l / 18, y + l / 18; d.line([(x, y), (nx, ny)], fill=tuple(int(v) for v in c * (1 - .3 * k / 18)) + (255,), width=max(1, int(w * (1 - k / 19)))); x, y = nx, ny
        if rng.random() < .35: r = rng.uniform(5, 15); d.ellipse([x - r * .7, y - r, x + r * .7, y + r], fill=tuple(int(v) for v in np.array((150, 138, 84)) * rng.uniform(.6, 1.1)) + (255,))
    return cv.resize((T, T), Image.LANCZOS)

def shot(model, tilt=0., size=None):
    """Poly Haven 식물 모델을 옆에서 찍어 알베도만 얻음"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=f'{DL}/mod/{model}/{model}.gltf'); sc = bpy.context.scene
    from mathutils import Vector
    obs = [o for o in sc.objects if o.type == 'MESH']
    if len(obs) > 1: obs = sorted(obs, key=lambda o: -max(o.dimensions))[:1] + [o for o in []]; [setattr(o, 'hide_render', o not in obs) for o in sc.objects if o.type == 'MESH']
    P = [o.matrix_world @ Vector(c) for o in obs for c in o.bound_box]; lo = Vector(map(min, *P)) if False else Vector([min(p[i] for p in P) for i in range(3)]); hi = Vector([max(p[i] for p in P) for i in range(3)])
    for m in bpy.data.materials:
        if not m.node_tree: continue
        b = next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if not b: continue
        nt = m.node_tree; e = nt.nodes.new('ShaderNodeEmission'); s = b.inputs['Base Color']; 
        if s.links: nt.links.new(s.links[0].from_socket, e.inputs['Color'])
        tr = nt.nodes.new('ShaderNodeBsdfTransparent'); mx = nt.nodes.new('ShaderNodeMixShader'); al = b.inputs['Alpha']
        if al.links: nt.links.new(al.links[0].from_socket, mx.inputs[0])
        else: mx.inputs[0].default_value = 1
        nt.links.new(tr.outputs[0], mx.inputs[1]); nt.links.new(e.outputs[0], mx.inputs[2]); out = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(mx.outputs[0], out.inputs['Surface'])
    w = max(hi.x - lo.x, hi.z - lo.z); cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = w * 1.02
    cam.location = ((lo.x + hi.x) / 2, lo.y - 5, lo.z + w * .51); cam.rotation_euler = (math.pi / 2, 0, 0); cam.data.clip_end = 50
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = 24; sc.cycles.use_denoising = False; sc.cycles.transparent_max_bounces = 24; sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = T; sc.view_settings.view_transform = 'Standard'; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.threads_mode = 'FIXED'; sc.render.threads = 6
    sc.render.filepath = f'{OUT}/_{model}.png'; bpy.ops.render.render(write_still=True); return Image.open(sc.render.filepath).convert('RGBA'), (hi - lo)[:]

if __name__ == '__main__':
    leaf = cut('island_tree_01', 'leaves', 2500); frond = cut('jacaranda_tree', 'leaves', 9000); fir = cut('fir_tree_01', 'twig', 1500, (160, 60, 1000, 850)); pine = cut('pine_tree_01', 'twig', 4000, (10, 0, 236, 450)) + cut('pine_tree_01', 'twig', 4000, (650, 320, 960, 530))
    print('leaf', [p.size for p in leaf], 'frond', [p.size for p in frond], 'fir', [p.size for p in fir], 'pine', [p.size for p in pine])
    side = [p.rotate(90, expand=True) for p in pine[1:]]; pine = pine[:1] + side
    tiles = {0: branch(leaf, 620, .085, 1.0, (.78, .92, .7)), 1: branch(leaf, 520, .095, .85, (.95, .95, .6), side=11), 2: branch(pine[:1] or pine, 120, .2, .95, (.9, 1.02, .85), side=12, origin=(.5, .95)), 3: branch(fir, 120, .2, 1.1, (.85, 1, .85), side=16),
             4: ivy(leaf, 1500, True), 5: ivy(leaf, 1300, False), 6: grass(190, .97, .22, seed=True), 7: grass(260, .6, .5, 8, spread=.5), 8: iris(), 9: umbel(), 13: fungus(), 14: deadwood()}
    for i, m in ((10, 'fern_02'), (11, 'shrub_03'), (12, 'weed_plant_02'), (15, 'nettle_plant')):
        im, dim = shot(m); tiles[i] = im; print(m, [round(v, 2) for v in dim])
    A = Image.new('RGBA', (T * 4, T * 4))
    for i, im in tiles.items(): A.paste(im, (i % 4 * T, i // 4 * T))
    # 투명한 곳의 색을 잎 색으로 번지게 해 가장자리의 검은 띠를 없앰
    a = np.asarray(A).copy(); idx = ndi.distance_transform_edt(a[..., 3] < 60, return_distances=False, return_indices=True); a[..., :3] = a[idx[0], idx[1], :3]; A = Image.fromarray(a); A.save(f'{OUT}/veg.png')
    bg = Image.new('RGBA', A.size, (128, 138, 150, 255)); bg.alpha_composite(A); bg.convert('RGB').resize((1400, 1400)).save(f'{OUT}/veg_see.jpg')
