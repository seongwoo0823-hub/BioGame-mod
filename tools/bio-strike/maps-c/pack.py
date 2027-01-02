"""굽기가 끝난 뒤 그림 파일을 줄임(모양·빛 자리는 그대로).   python pack.py ruin ward rail
그림 묶음은 원본 PNG 에서, 빛 그림은 finish.py 가 만든 것에서 다시 저장. 여러 번 돌려도 더 나빠지지 않게 이미 작은 빛 그림은 건너뜀"""
import sys, os, glob, json, math, struct, numpy as np
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'maps'))
from kit import OUT, GAME
from PIL import Image
AQ, LQ, LIM = 72, 72, 330 * 1024; SL = 125 * 1024
def trim(path):
    """GLB 머리글(JSON)만 줄임: 상자 범위를 바깥쪽으로 반올림(1.3mm), 없어도 되는 target 을 뺌. 모양 자료는 그대로"""
    d = open(path, 'rb').read(); n = struct.unpack('<I', d[12:16])[0]; J = json.loads(d[20:20 + n]); rest = d[20 + n:]
    for a in J['accessors']:
        if 'min' in a: a['min'] = [math.floor(v * 1e5) / 1e5 for v in a['min']]; a['max'] = [math.ceil(v * 1e5) / 1e5 for v in a['max']]
    for b in J['bufferViews']: b.pop('target', None)
    h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); open(path, 'wb').write(d[:8] + struct.pack('<III', 20 + len(h) + len(rest), len(h), 0x4E4F534A) + h + rest)
def lift(m, n, g=.84):
    """실내가 새까맣게 뭉치지 않게 어두운 쪽만 들어 올림. 굽기 한 번에 한 번만(표시 파일로 기억)"""
    f = f'{GAME}/maps/{m}_lm{n}.webp'; k = f'{GAME}/maps/{m}_probe.bin'; mk = f'{OUT}/{m}_lm{n}.lifted'
    if not os.path.exists(f) or os.path.exists(mk) and open(mk).read() == str(os.path.getmtime(k)): return
    for q in (f, f.replace('.webp', '_s.webp')): Image.open(q).convert('RGB').point([round(255 * (i / 255) ** g) for i in range(256)] * 3).save(q + '.tmp', 'webp', quality=90, method=6); os.replace(q + '.tmp', q)
    open(mk, 'w').write(str(os.path.getmtime(k)))
def golden(m):
    """늦은 오후 하늘: 해 둘레와 지평선은 금빛으로, 파랑은 옅게. 굽기 한 번에 한 번만"""
    f = f'{GAME}/maps/{m}_sky.webp'; k = f'{GAME}/maps/{m}_probe.bin'; mk = f'{OUT}/{m}_sky.golden'
    if os.path.exists(mk) and open(mk).read() == str(os.path.getmtime(k)): return
    c = (np.asarray(Image.open(f).convert('RGB')) / 255.) ** 2.2; h, w = c.shape[:2]; t = (np.arange(h) + .5) / h * np.pi; p = ((np.arange(w) + .5) / w - .5) * 2 * np.pi
    S = np.array(json.load(open(f'{GAME}/maps/{m}.json', encoding='utf8'))['light']['sun']); S /= np.linalg.norm(S); y = np.cos(t)[:, None]; r = np.sin(t)[:, None]; d = np.clip(r * np.cos(p) * S[0] + y * S[1] + r * np.sin(p) * S[2], -1, 1)
    l = (c @ [.2126, .7152, .0722])[..., None]; c = l + (c - l) * .55; g = np.clip(.18 + .75 * np.maximum(d, 0) ** 2.5 + .35 * (1 - np.clip(y * 2.2, 0, 1)), 0, 1)[..., None]
    c = c * (1 - g + g * np.array([1.22, .98, .66])); c += np.array([1., .72, .38]) * (np.maximum(d, 0) ** 9 * .3 + np.maximum(d, 0) ** 90 * .7)[..., None]
    Image.fromarray((np.clip(c, 0, 1) ** (1 / 2.2) * 255 + .5).astype('u1')).save(f, 'webp', quality=80, method=6)
    rg = json.load(open(f'{GAME}/maps/{m}.json', encoding='utf8')).get('lmrange', 3.3)
    for q in (f'{GAME}/maps/{m}_lm.webp', f'{GAME}/maps/{m}_lm_s.webp'):   # 햇빛 닿은 곳은 금빛, 그늘은 살짝 들어 올림
        c = ((np.asarray(Image.open(q).convert('RGB')) / 255.) ** .86) ** 2.2 * rg; s = np.clip((c.mean(2, keepdims=True) - .5) / 1.3, 0, 1); s = s * s * (3 - 2 * s); c = c * (1 - s + s * np.array([1.12, .9, .6]))
        Image.fromarray((np.clip(c / rg, 0, 1) ** (1 / 2.2) * 255 + .5).astype('u1')).save(q + '.tmp', 'webp', quality=90, method=6); os.replace(q + '.tmp', q)
    open(mk, 'w').write(str(os.path.getmtime(k)))
tot = 0
for m in sys.argv[1:]:
    a = f'{GAME}/maps/{m}_a.webp'
    if os.path.exists(f'{OUT}/{m}_atlas.png'): Image.open(f'{OUT}/{m}_atlas.png').save(a, quality=AQ, method=6, alpha_quality=80)
    for f in (f'{GAME}/maps/{m}.glb', f'{GAME}/maps/{m}_i.glb'): trim(f)
    if m == 'ruin': golden(m)
    if m == 'ward': lift(m, ''); lift(m, '2')
    for n in ('', '2'):
        f = f'{GAME}/maps/{m}_lm{n}.webp'
        if os.path.exists(f) and os.path.getsize(f) > LIM: Image.open(f).save(f + '.tmp', 'webp', quality=LQ, method=6); os.replace(f + '.tmp', f)
        f = f'{GAME}/maps/{m}_lm{n}_s.webp'
        if os.path.exists(f) and os.path.getsize(f) > SL: Image.open(f).save(f + '.tmp', 'webp', quality=70, method=6); os.replace(f + '.tmp', f)
    F = sorted(glob.glob(f'{GAME}/maps/{m}.*') + glob.glob(f'{GAME}/maps/{m}_*')); s = sum(map(os.path.getsize, F)); tot += s
    print(m, s // 1024, 'KB ', ' '.join(f'{os.path.basename(f)[len(m):]}:{os.path.getsize(f) // 1024}' for f in F))
print('합계', round(tot / 1048576, 2), 'MB')
