"""공용 타일 재질 만들기: 사진 재질(CC0) → games/bio-strike/tex/<이름>_c.webp(색 1024) + _n.webp(노멀 512) + tex.json
   python texture.py            공용 전부 (이미 있는 것은 건너뜀, 이름을 주면 그것만 다시)
   make('mossy', 'concrete_moss', dir='maps/ruin', ...) 로 맵 전용 무늬도 같은 틀로 만든다."""
import json, os, sys
import numpy as np
from PIL import Image
from kit import WORK, GAME, lin, srgb
PH = None
def src(n):
    for t in os.listdir(WORK + '/dl'):
        if os.path.isdir(d := f'{WORK}/dl/{t}/tex/{n}'): return d
    raise FileNotFoundError(n)
def size_of(n):
    global PH
    PH = PH or json.load(open(WORK + '/dl/B/tex.json', encoding='utf-8')); return PH[n]['dimensions'][0] / 1000
def make(name, source, dir='tex', size=None, sat=1, gain=1, contrast=1, surf='concrete', wet=0, metal=None, rough=None, q=74, px=1024, npx=512, nk=1, flat=.0, gray=None):
    """sat 채도, gain 밝기, contrast 대비, flat 큰 얼룩을 눌러 반복이 덜 보이게(0~1), gray 를 주면 그 밝기(선형)로 평균을 맞춤. surf 발소리 재질"""
    d = src(source); c = lin(np.asarray(Image.open(d + '/Diffuse.jpg').convert('RGB').resize((px, px), Image.LANCZOS)) / 255.); arm = np.asarray(Image.open(d + '/arm.jpg').convert('RGB').resize((px, px), Image.LANCZOS)) / 255. if os.path.exists(d + '/arm.jpg') else None
    if flat:
        from scipy import ndimage as nd
        b = np.stack([nd.gaussian_filter(c[..., i], px / 12, mode='wrap') for i in range(3)], 2); c = c * (b.mean((0, 1)) / b) ** flat
    l = c @ [.2126, .7152, .0722]; c = l[..., None] + (c - l[..., None]) * sat; m = c.mean((0, 1)); c = np.clip(m * np.clip(c / m, 1e-4, None) ** contrast, .003, 1) * gain
    if gray: c *= gray / (c.mean((0, 1)) @ [.2126, .7152, .0722])
    c = np.clip(c, 0, 1); os.makedirs(f'{GAME}/{dir}', exist_ok=True); f = f'{dir}/{name}'
    Image.fromarray((srgb(c) * 255 + .5).astype('u1')).save(f'{GAME}/{f}_c.webp', quality=q, method=6)
    n = np.asarray(Image.open(d + '/nor_gl.jpg').convert('RGB').resize((npx, npx), Image.LANCZOS)) / 127.5 - 1; n[..., :2] *= nk; n /= np.linalg.norm(n, axis=2, keepdims=True); Image.fromarray(((n + 1) * 127.5 + .5).astype('u1')).save(f'{GAME}/{f}_n.webp', quality=q, method=6)
    l = c @ [.2126, .7152, .0722]; r = arm[..., 1] if arm is not None else np.full(l.shape, .8); k = np.polyfit((l / l.mean()).ravel()[::37], r.ravel()[::37], 1)
    info = dict(file=f, size=size or round(size_of(source), 2), mean=[round(float(v), 4) for v in c.mean((0, 1))], rough=rough or [round(float(np.clip(r.mean(), .2, 1)), 3), round(float(np.clip(k[0], -.4, .4)), 3)], metal=metal if metal is not None else int(arm is not None and arm[..., 2].mean() > .5), wet=wet, surf=surf, src=source)
    print(name, info['size'], info['mean'], info['rough'], info['metal'], (os.path.getsize(f'{GAME}/{f}_c.webp') + os.path.getsize(f'{GAME}/{f}_n.webp')) // 1024, 'KB'); return info
SET = dict(
    bark=dict(source='bark_brown_02', sat=.5, gray=.13, surf='wood', size=1.2, px=512, npx=256, nk=1.4, rough=[.9, 0]),
    asphalt=dict(source='asphalt_02', sat=.5, gray=.075, wet=1, flat=.5), asphalt_fine=dict(source='asphalt_04', sat=.4, gray=.1, wet=1, flat=.8),
    concrete=dict(source='concrete_wall_008', sat=.45, gray=.32, contrast=1.3), concrete_stain=dict(source='concrete_wall_006', sat=.5, gray=.22, flat=.3), concrete_floor=dict(source='garage_floor', sat=.3, gray=.26, wet=1, contrast=1.2), concrete_slab=dict(source='large_grey_tiles', sat=.6, gray=.25, wet=1),
    paver=dict(source='concrete_pavers_02', sat=.45, gray=.22, wet=1), brick=dict(source='red_brick_03', sat=.85, gray=.13), facade_tile=dict(source='rectangular_facade_tiles', sat=.5, gray=.3, contrast=1.5), tile_strip=dict(source='long_white_tiles', sat=.6, gray=.5), granite=dict(source='granite_tile', sat=.5, gray=.2),
    plaster=dict(source='painted_plaster_wall', sat=.5, gray=.5, contrast=1.25), plaster_peel=dict(source='peeling_painted_wall', sat=.35, gray=.4), floor_tile=dict(source='worn_tile_floor', sat=.5, gray=.28, contrast=.8), tile_check=dict(source='floor_tiles_06', sat=.5, gray=.3, contrast=.55), laminate=dict(source='laminate_floor_02', sat=.7, gray=.25, surf='wood'),
    wood=dict(source='weathered_planks', sat=.8, gray=.14, surf='wood'), plywood=dict(source='plywood', sat=.8, gray=.3, surf='wood'),
    metal=dict(source='green_metal_rust', sat=.12, gray=.3, surf='metal', metal=0, rough=[.55, .05]), rust=dict(source='metal_plate_02', sat=.9, gray=.11, surf='metal', metal=0), rust_paint=dict(source='rusty_painted_metal', sat=.55, gray=.22, surf='metal', metal=0), corrugated=dict(source='worn_corrugated_iron', sat=.5, gray=.3, surf='metal', metal=0), shutter=dict(source='painted_metal_shutter', sat=.4, gray=.4, surf='metal', metal=0), checker=dict(source='metal_plate', sat=.2, gray=.16, surf='metal', metal=0),
    dirt=dict(source='brown_mud_dry', sat=.7, gray=.12, surf='dirt', wet=.6), grass=dict(source='forrest_ground_01', sat=.75, gray=.13, surf='grass'), gravel=dict(source='gravel_floor', sat=.35, gray=.24, surf='dirt'), roof=dict(source='hangar_concrete_floor', sat=.4, gray=.12, wet=1), ceiling=dict(source='ceiling_interior', sat=.3, gray=.55))
if __name__ == '__main__':
    p = GAME + '/tex/tex.json'; J = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}; w = sys.argv[1:]
    for n, k in SET.items():
        if n in w or not w and n not in J: J[n] = make(n, **k)
    json.dump(J, open(p, 'w', encoding='utf-8'), indent=0); print(sum(os.path.getsize(f'{GAME}/tex/{f}') for f in os.listdir(GAME + '/tex')) // 1024, 'KB')
