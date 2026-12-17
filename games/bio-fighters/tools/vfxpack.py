"""VFX 마스터 팩(384x384 투명 PNG 16종 x 12프레임)을 잘라 묶는다.
사용: python3 -I tools/vfxpack.py <압축 푼 폴더> <bio-fighters 폴더>
결과: vfx/v_N.webp, vfx.js (window.BF_VFX)"""
import sys, os, json
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
SC = 0.62
man = json.load(open(os.path.join(src, 'data/bio_fighters_vfx_manifest.json')))
items = []
for sh in man['sheets']:
    sid = sh['id'][:2]
    for k, fp in enumerate(sh['frames']):
        im = Image.open(os.path.join(src, fp)).convert('RGBA')
        im = im.resize((round(384 * SC), round(384 * SC)), Image.LANCZOS)
        a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0)
        bb = a.getbbox() or (0, 0, 1, 1)
        items.append((sid, k, im.crop(bb), bb))
PW = 2048; pages = []; cur = None; x = y = rowh = 0; rec = {}
for sid, k, im, bb in sorted(items, key=lambda t: -t[2].height):
    w, h = im.size
    if cur is None or x + w > PW:
        x = 0; y += rowh; rowh = 0
    if cur is None or y + h > PW:
        cur = Image.new('RGBA', (PW, PW), (0, 0, 0, 0)); pages.append(cur); x = y = rowh = 0
    cur.paste(im, (x, y))
    half = 384 * SC / 2
    rec[(sid, k)] = [len(pages) - 1, x, y, w, h, round(bb[0] - half, 1), round(bb[1] - half, 1)]
    x += w + 2; rowh = max(rowh, h + 2)
os.makedirs(os.path.join(out, 'vfx'), exist_ok=True)
files = []
for i, pg in enumerate(pages):
    bb = pg.getbbox(); pg = pg.crop((0, 0, PW, bb[3] if bb else 1))
    fn = 'v_%d.webp' % i; pg.save(os.path.join(out, 'vfx', fn), 'WEBP', quality=82, method=6); files.append(fn)
sheets = {}
for sh in man['sheets']:
    sid = sh['id'][:2]
    sheets[sid] = {'blend': sh['recommended_blend_mode'], 'fps': sh['fps'], 'f': [rec[(sid, k)] for k in range(12)],
                   'subs': [e['name'] for e in sh['sub_effects']]}
js = '// 자동 생성: tools/vfxpack.py (VFX 마스터 팩, 배율 %.2f, 기준점 = 프레임 가운데)\nwindow.BF_VFX=%s;\n' % (SC, json.dumps({'scale': SC, 'pages': files, 'sheets': sheets}, separators=(',', ':')))
open(os.path.join(out, 'vfx.js'), 'w').write(js)
print(files, [os.path.getsize(os.path.join(out, 'vfx', f)) // 1024 for f in files])
