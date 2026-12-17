# usage: python3 -I fpack.py <src_root> <out_dir> <scale>
import sys, os, json
from PIL import Image
src, out, scale = sys.argv[1], sys.argv[2], float(sys.argv[3])
PAGE = 2048
meta = {}
for c in ['cv', 'nk']:
    frames = []
    root = f'{src}/{c}/sprites'
    dirs = sorted(os.listdir(root))
    for d in dirs:
        for f in sorted(os.listdir(f'{root}/{d}/frames')):
            im = Image.open(f'{root}/{d}/frames/{f}').convert('RGBA')
            if scale != 1:
                im = im.resize((round(384*scale), round(384*scale)), Image.LANCZOS)
            a = im.getchannel('A').point(lambda v: 255 if v > 6 else 0)
            b = a.getbbox()
            b = (max(0, b[0]-1), max(0, b[1]-1), min(im.width, b[2]+1), min(im.height, b[3]+1))
            frames.append((im.crop(b), b))
    # shelf pack, tallest first
    order = sorted(range(len(frames)), key=lambda i: -frames[i][0].height)
    pages = []; place = [None]*len(frames)
    x = y = sh = 0; pg = 0; pages.append([])
    for i in order:
        w, h = frames[i][0].size
        if x + w > PAGE:
            x = 0; y += sh + 2; sh = 0
        if y + h > PAGE:
            pg += 1; pages.append([]); x = y = sh = 0
        place[i] = (pg, x, y); pages[pg].append(i)
        x += w + 2; sh = max(sh, h)
    info = []
    for p, idxs in enumerate(pages):
        H = max(place[i][2] + frames[i][0].height for i in idxs)
        H = (H + 3)//4*4
        page = Image.new('RGBA', (PAGE, H), (0, 0, 0, 0))
        for i in idxs:
            page.paste(frames[i][0], place[i][1:])
        fn = f'{c}_{p}.webp'
        page.save(f'{out}/{fn}', 'WEBP', quality=90, method=6, alpha_quality=100)
        info.append([fn, PAGE, H])
        print(fn, PAGE, H, os.path.getsize(f'{out}/{fn}')//1024, 'KB')
    # per-frame: page, sx, sy, w, h, ox, oy (offset in scaled 384 frame)
    meta[c] = {'size': round(384*scale), 'pages': info,
               'f': [[place[i][0], place[i][1], place[i][2], frames[i][0].width, frames[i][0].height, frames[i][1][0], frames[i][1][1]] for i in range(len(frames))]}
json.dump(meta, open(f'{out}/atlas.json', 'w'), separators=(',', ':'))
