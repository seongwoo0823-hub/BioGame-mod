# UI 키트·배경 변환: python3 -I uipack.py <ui키트 폴더> <배경 폴더> <bio-fighters 폴더>
# UI 그림은 쪽 3장(hud·카드·아이콘)으로 묶고 좌표를 ui.js(window.BF_UI)에 적는다. 배경은 1050×590 webp 12장씩.
import sys, os, json, glob
from PIL import Image
uk, st, out = sys.argv[1], sys.argv[2], sys.argv[3]
NAMES = {'nk_cell': 'nk', 'coronavirus': 'cv', 'cytotoxic_t_cell': 'tc', 'influenza': 'fl', 'neutrophil': 'ne', 'hiv': 'hv', 'macrophage': 'mp', 'staphylococcus_mrsa': 'ms', 'b_cell': 'bc', 'ebola': 'eb', 'dendritic_cell': 'dc', 'ecoli_o157': 'ec', 'eosinophil': 'eo', 'salmonella': 'sa', 'mast_cell': 'mc', 'plasmodium': 'pl'}
def pack(items, fn, W=2048):
    items = sorted(items, key=lambda t: -t[1].height); x = y = sh = 0; pos = {}
    for k, im in items:
        if x + im.width > W: x = 0; y += sh + 2; sh = 0
        pos[k] = (x, y, im.width, im.height); x += im.width + 2; sh = max(sh, im.height)
    H = (y + sh + 3) // 4 * 4; pg = Image.new('RGBA', (W, H))
    for k, im in items: pg.paste(im, pos[k][:2])
    pg.save(f'{out}/ui/{fn}', 'WEBP', quality=90, method=6, alpha_quality=95); print(fn, W, H, os.path.getsize(f'{out}/ui/{fn}') // 1024, 'KB')
    return {k: [fn] + list(v) for k, v in pos.items()}
U = {}
hud = []
for sub in ('hud', 'banners', 'menus'):
    for p in sorted(glob.glob(f'{uk}/ui/{sub}/*.png')): hud.append((os.path.basename(p)[:-4], Image.open(p).convert('RGBA')))
for p in sorted(glob.glob(f'{uk}/ui/digits/digit_*.png')): hud.append((os.path.basename(p)[:-4], Image.open(p).convert('RGBA')))
U.update(pack(hud, 'hud.webp'))
cards = []; icons = []
for p in sorted(glob.glob(f'{uk}/ui/portraits/select_cards/*.png')):
    n = os.path.basename(p).replace('_select_160x200.png', '')
    if n in NAMES: cards.append(('card_' + NAMES[n], Image.open(p).convert('RGBA')))
for p in sorted(glob.glob(f'{uk}/ui/portraits/hud_icons/*.png')):
    n = os.path.basename(p).replace('_hud_128.png', '')
    if n in NAMES: icons.append(('icon_' + NAMES[n], Image.open(p).convert('RGBA')))
U.update(pack(cards, 'cards.webp', 1312)); U.update(pack(icons, 'icons.webp', 1040))
man = json.load(open(f'{st}/data/bio_fighters_stages_manifest.json'))
stages = []
for i, s in enumerate(man['stages']):
    sid = 's%d' % (i + 1)
    for j, f in enumerate(s['frames']):
        Image.open(f'{st}/{f}').convert('RGB').resize((1050, 590), Image.LANCZOS).save(f'{out}/stage/{sid}_{j + 1:02d}.webp', 'WEBP', quality=66, method=6)
    th = Image.open(f'{st}/{s["frames"][0]}').convert('RGB').resize((320, 180), Image.LANCZOS); th.save(f'{out}/stage/{sid}_th.webp', 'WEBP', quality=80)
    stages.append({'id': sid, 'name': s['name_ko'].split(' (')[0], 'en': s['name_ko'].split(' (')[1].rstrip(')') if ' (' in s['name_ko'] else '', 'frames': len(s['frames']), 'rec': [NAMES.get(r) for r in s.get('recommended_fighters', []) if r in NAMES]})
    print(sid, stages[-1]['name'], stages[-1]['rec'])
with open(f'{out}/ui.js', 'w') as f:
    f.write('// 자동 생성: UI 키트 좌표·배경 목록 (tools/uipack.py)\n')
    f.write('window.BF_UI=' + json.dumps(U, separators=(',', ':'), ensure_ascii=False) + ';\n')
    f.write('window.BF_STAGES=' + json.dumps(stages, separators=(',', ':'), ensure_ascii=False) + ';\n')
