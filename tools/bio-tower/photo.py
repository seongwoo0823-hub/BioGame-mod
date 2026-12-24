# 바이오 타워 조각: 실제 동물 사진 누끼 (Open Images V7, 사진마다 CC BY 2.0)
# 쓰는 법: python3 -I tools/bio-tower/photo.py <자료 폴더>
# 자료 폴더: im/<사진 id>.jpg · mz/<validation|test>-<0~f>.zip(누끼) · sel.json(후보) · vimg.csv/timg.csv(저작자)
import sys, json, csv, io, os, zipfile
import numpy as np, cv2
from PIL import Image
D = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'games', 'bio-tower')
K = 5            # 게임 1칸 = 사진 5픽셀
# id: (후보 분류, 번호, 이름, 크기, 밀도, 재질, 설명)
P = {
 'elephant': ('Elephant', 6, '아프리카코끼리', 1.28, 1.3, 'skin', '코에는 뼈가 없고 근육 다발이 수만 개나 있어서 땅콩 한 알도 집을 수 있어요.'),
 'giraffe': ('Giraffe', 4, '기린', 1.05, .9, 'fur', '목뼈는 사람과 똑같이 7개예요. 대신 하나하나가 25cm쯤으로 아주 길어요.'),
 'zebra': ('Zebra', 7, '얼룩말', 1.05, 1, 'fur', '줄무늬는 사람의 지문처럼 저마다 달라요. 흡혈 파리가 덜 앉게 한다는 연구도 있어요.'),
 'rhino': ('Rhinoceros', 4, '코뿔소', 1.18, 1.3, 'skin', '뿔은 뼈가 아니라 머리카락·손톱과 같은 케라틴으로 되어 있어요.'),
 'hippo': ('Hippopotamus', 1, '하마', 1.18, 1.35, 'smooth', '피부에서 나오는 붉은 분비물이 햇빛과 세균을 막아 줘요.'),
 'lion': ('Lion', 6, '사자', 1.08, 1, 'fur', '수컷의 갈기가 짙을수록 건강하고 테스토스테론이 많은 경향이 있어요.'),
 'leopard': ('Cheetah', 1, '표범', 1.0, 1, 'fur', '꽃 모양 얼룩무늬는 숲의 얼룩진 빛 속에서 몸을 숨겨 줘요.'),
 'polarbear': ('Polar bear', 2, '북극곰', 1.15, 1.2, 'fur', '털은 희게 보이지만 투명하고, 그 아래 피부는 검은색이에요.'),
 'bear': ('Brown bear', 6, '불곰', 1.1, 1.2, 'fur', '겨울잠을 자는 동안 물도 거의 마시지 않고 몸의 지방으로 버텨요.'),
 'panda': ('Panda', 4, '대왕판다', 1.0, 1.05, 'fur', '육식 동물의 소화 기관을 가졌지만 먹이의 대부분은 대나무예요.'),
 'koala': ('Koala', 2, '코알라', .92, .95, 'fur', '사람처럼 지문이 있고, 하루에 20시간 가까이 쉬거나 자요.'),
 'kangaroo': ('Kangaroo', 3, '왈라비', 1.0, .95, 'fur', '새끼는 콩알만 하게 태어나 주머니 속에서 젖을 먹고 자라요.'),
 'camel': ('Camel', 4, '단봉낙타', 1.12, 1.1, 'fur', '혹에는 물이 아니라 지방이 들어 있어 먹이가 없을 때 에너지로 써요.'),
 'horse': ('Horse', 1, '말', 1.08, 1, 'fur', '발굽은 가운뎃발가락 하나가 커진 거예요. 서서도 얕은 잠을 자요.'),
 'cow': ('Cattle', 9, '긴뿔소', 1.12, 1.15, 'fur', '위가 네 방으로 나뉘고, 그 안의 미생물이 풀의 셀룰로스를 분해해요.'),
 'bison': ('Cattle', 5, '아메리카들소', 1.15, 1.25, 'fur', '어깨의 큰 혹은 근육이에요. 머리로 눈을 치워 풀을 찾아요.'),
 'sheep': ('Sheep', 1, '양', 1.05, .9, 'fur', '가로로 긴 눈동자 덕분에 머리를 돌리지 않고도 주위를 넓게 볼 수 있어요.'),
 'goat': ('Goat', 5, '염소', 1.0, .95, 'fur', '되새김질을 하는 동물로, 삼킨 풀을 다시 입으로 올려 씹어요.'),
 'pig': ('Pig', 6, '돼지', 1.05, 1.2, 'smooth', '땀샘이 거의 없어서 진흙 목욕으로 체온을 낮춰요.'),
 'rabbit': ('Rabbit', 9, '토끼', .88, .85, 'fur', '앞니가 평생 자라요. 영양소를 더 흡수하려고 무른 똥을 다시 먹기도 해요.'),
 'hedgehog': ('Hedgehog', 3, '고슴도치', .86, .9, 'spike', '가시는 털이 단단하게 변한 것으로 5천 개쯤 돼요.'),
 'squirrel': ('Squirrel', 6, '붉은다람쥐', .88, .8, 'fur', '숨겨 두고 잊은 씨앗이 싹 터서 숲이 넓어지기도 해요.'),
 'redpanda': ('Red panda', 1, '레서판다', 1.0, .9, 'fur', '손목뼈가 튀어나와 여섯 번째 손가락처럼 대나무를 잡아요.'),
 'raccoon': ('Raccoon', 3, '라쿤', .98, 1, 'fur', '앞발의 촉각이 아주 예민해서 물속에서도 손끝으로 먹이를 찾아요.'),
 'fox': ('Fox', 4, '붉은여우', 1.0, .85, 'fur', '눈 밑에서 움직이는 쥐 소리를 듣고 뛰어올라 덮쳐요.'),
 'dog': ('Dog', 1, '불도그', .96, 1.05, 'fur', '후각 수용체가 3억 개쯤 있어 사람보다 냄새를 훨씬 잘 맡아요.'),
 'cat': ('Cat', 8, '고양이', .9, .85, 'fur', '빛이 두 번 지나가게 하는 반사막 덕분에 어두운 곳에서도 잘 봐요.'),
 'penguin': ('Penguin', 8, '볏펭귄', .92, 1, 'smooth', '날개는 물속을 나는 지느러미가 되었고, 뼈가 꽉 차서 잠수하기 좋아요.'),
 'owl': ('Owl', 5, '큰뿔부엉이', .95, .75, 'fur', '눈을 굴릴 수 없는 대신 목을 270도까지 돌려요.'),
 'parrot': ('Parrot', 2, '회색앵무', .92, .7, 'fur', '성대가 아니라 숨길 아래의 울대로 소리를 흉내 내요.'),
 'swan': ('Swan', 2, '흑고니', 1.0, .8, 'smooth', '목뼈가 25개쯤이라 물속 깊은 곳의 풀도 뜯을 수 있어요.'),
 'duck': ('Duck', 9, '청둥오리', .92, .75, 'smooth', '꼬리 쪽 기름샘의 기름을 깃털에 발라 물에 젖지 않아요.'),
 'rooster': ('Chicken', 2, '수탉', .96, .8, 'fur', '생체 시계가 있어 해가 뜨기 전에 미리 울기 시작해요.'),
 'ostrich': ('Ostrich', 8, '타조', 1.05, .95, 'fur', '발가락이 2개뿐이고, 시속 70km로 달리는 가장 빠른 새예요.'),
 'tortoise': ('Tortoise', 6, '땅거북', 1.0, 1.4, 'shell', '등딱지는 갈비뼈와 등뼈가 넓어져 붙은 거라 벗을 수 없어요.'),
 'seaturtle': ('Sea turtle', 6, '바다거북', 1.0, 1.25, 'shell', '모래 온도에 따라 새끼의 성별이 정해져요. 따뜻하면 암컷이 많아요.'),
 'crocodile': ('Crocodile', 2, '악어', 1.08, 1.2, 'shell', '심장이 새와 포유류처럼 2심방 2심실이에요.'),
 'frog': ('Frog', 4, '황소개구리', .86, 1, 'smooth', '폐뿐 아니라 축축한 피부로도 숨을 쉬어요.'),
 'snake': ('Snake', 5, '초록나무비단뱀', .92, 1.1, 'smooth', '입 주변의 구멍으로 먹이의 체온(적외선)을 느껴요.'),
 'starfish': ('Starfish', 6, '불가사리', .95, .95, 'spike', '팔이 잘려도 다시 자라고, 물이 흐르는 관으로 발을 움직여요.'),
 'shark': ('Shark', 2, '상어', 1.05, 1.1, 'smooth', '뼈가 모두 물렁뼈이고, 이빨은 평생 새로 나요.'),
 'dolphin': ('Dolphin', 4, '돌고래', 1.05, 1, 'smooth', '뇌를 반씩 번갈아 재우며 헤엄치고, 초음파로 주위를 살펴요.'),
 'goldfish': ('Goldfish', 5, '금붕어', .9, .85, 'smooth', '산소가 없으면 젖산을 알코올로 바꿔 내보내며 버틸 수 있어요.'),
 'seal': ('Sea lion', 3, '아기 물범', .96, 1.05, 'soft', '갓 태어난 하프물범의 흰 털은 몇 주 뒤 회색으로 바뀌어요.'),
 'chameleon': ('Lizard', 2, '뿔카멜레온', .95, .85, 'spike', '피부 속 아주 작은 결정의 간격을 바꿔 몸 색을 바꿔요.'),
 'salamander': ('Lizard', 7, '도롱뇽', .92, .95, 'smooth', '다리나 꼬리는 물론 심장 일부까지 다시 자라나요.'),
 'llama': ('Alpaca', 3, '라마', 1.0, .95, 'fur', '적혈구가 타원형이라 산소가 적은 높은 산에서도 잘 살아요.'),
}
sel = json.load(open(D + '/sel.json')); meta = {}; cells = []; credits = []; zips = {}
info = {}
need = {sel[v[0]][v[1]][2] for v in P.values()}
for f in ('vimg.csv', 'timg.csv'):
    for r in csv.DictReader(open(D + '/' + f, encoding='utf-8')):
        if r['ImageID'] in need: info[r['ImageID']] = r

WB = {'shark': .72, 'dolphin': .5, 'tortoise': .8, 'elephant': .3, 'seaturtle': .3}
def cut(o, warm=0):
    _, mp, iid, sub, box = o
    z = zips.setdefault((sub, mp[0]), zipfile.ZipFile(f'{D}/mz/{sub}-{mp[0]}.zip'))
    im = np.asarray(Image.open(f'{D}/im/{iid}.jpg').convert('RGB')).astype(np.float32); H, W = im.shape[:2]
    m = cv2.resize(np.asarray(Image.open(io.BytesIO(z.read(mp))).convert('L')).astype(np.float32) / 255, (W, H), interpolation=cv2.INTER_CUBIC)
    m = cv2.GaussianBlur(m, (0, 0), 1.6); b = (m > .5).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(b)                     # 가장 큰 덩어리만
    b = (lab == 1 + np.argmax(st[1:, 4])).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(1 - b)                 # 작은 구멍 메우기
    for i in range(1, n):
        if st[i, 4] < b.sum() * .004: b[lab == i] = 1
    a = np.clip((cv2.GaussianBlur(cv2.erode(b, np.ones((3, 3), np.uint8)).astype(np.float32), (0, 0), 1.5) - .42) / .4, 0, 1)
    # 가장자리에 밴 배경색 지우기: 안쪽 색을 바깥으로 번지게
    core = cv2.erode(b, np.ones((9, 9), np.uint8)).astype(np.float32); acc = im * core[..., None]; w = core.copy(); fill = im.copy(); done = core > 0
    for s in (2, 4, 8, 16):
        cb = cv2.GaussianBlur(acc, (0, 0), s); wb = cv2.GaussianBlur(w, (0, 0), s); q = (~done) & (wb > .02); fill[q] = cb[q] / wb[q][:, None]; done |= q
    e = np.clip(1 - cv2.GaussianBlur(core, (0, 0), 2) * 1.3, 0, 1)[..., None] * .75; im = im * (1 - e) + fill * e
    ys, xs = np.nonzero(a > .05); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    im, a = im[y0:y1, x0:x1], a[y0:y1, x0:x1]
    # 밝기 맞춤: 사진마다 다른 노출을 비슷하게
    lum = (im @ np.array([.3, .59, .11], np.float32)); v = lum[a > .6]; lo, hi, md = np.percentile(v, 1.5), np.percentile(v, 98.5), np.median(v)
    g = np.clip((im - lo * .7) / max(60, hi - lo * .7), 0, 1.15); t = np.clip(md / 255, .1, .9); gm = np.clip(np.log(.46) / np.log(np.clip((md - lo * .7) / max(60, hi - lo * .7), .05, .95)), .72, 1.15)
    im = im * .45 + np.clip(g, 0, 1) ** gm * 246 * .55
    if warm:   # 물속·역광 사진의 색 치우침 줄이기
        mean = im[a > .6].mean(0); im = im * (1 - warm) + np.clip(im * (mean.mean() / np.maximum(mean, 1)), 0, 255) * warm
    return im, a

def parts(al, w, h):
    """1칸 = 1픽셀 누끼를 4칸 띠로 잘라 사다리꼴 충돌 모양으로"""
    m = cv2.resize(al, (w, h), interpolation=cv2.INTER_AREA) > .5; out = []; band = 4
    runs = lambda r: [(s[0], s[-1] + 1) for s in np.split(np.nonzero(r)[0], np.where(np.diff(np.nonzero(r)[0]) > 2)[0] + 1) if len(s)]
    ys = np.nonzero(m.any(1))[0]; y = ys[0]; end = ys[-1] + 1
    while y < end:
        y2 = min(end, y + band); mid = runs(m[y:y2].mean(0) >= .5)
        for a, b in mid:
            if b - a < 2: continue
            def lim(row):
                r = [(p, q) for p, q in runs(m[row]) if q > a and p < b]
                if not r: return a, b
                l, k = min(p for p, _ in r), max(q for _, q in r); return max(a - 4, min(l, a + 4)), min(b + 4, max(k, b - 4))
            t, u = lim(y), lim(y2 - 1)
            if t[1] - t[0] < 1 or u[1] - u[0] < 1: t = u = (a, b)
            out.append([[t[0], y], [t[1], y], [u[1], y2], [u[0], y2]])
        y = y2
    return [[[round(float(px - w / 2), 1), round(float(py - h / 2), 1)] for px, py in q] for q in out]

for pid, (cl, n, name, size, dens, mat, fact) in P.items():
    o = sel[cl][n]; im, a = cut(o, WB.get(pid, 0)); h0, w0 = a.shape; area = a.sum()
    s = np.sqrt(2750 * size ** 2 / area); s = min(s, 104 * size ** .5 / max(w0, h0)); w, h = round(w0 * s), round(h0 * s)
    # 알파를 곱해 줄여야 가장자리가 깨끗함
    pm = cv2.resize(im * a[..., None], (w * K, h * K), interpolation=cv2.INTER_AREA if s * K < 1 else cv2.INTER_CUBIC); al = np.clip(cv2.resize(a, (w * K, h * K), interpolation=cv2.INTER_AREA), 0, 1)
    rgb = np.clip(pm / np.maximum(al, .02)[..., None], 0, 255); bl = cv2.GaussianBlur(rgb, (0, 0), 1.1); rgb = np.clip(rgb + (rgb - bl) * .45, 0, 255)
    # 살짝 둥근 입체감: 아래쪽 그늘 + 위쪽 빛
    yy = np.linspace(-1, 1, h * K)[:, None, None]; rgb = np.clip(rgb * (1.04 - .1 * np.clip(yy, 0, 1)), 0, 255)
    cells.append((pid, Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')))
    meta[pid] = dict(name=name, w=w, h=h, ox=w / 2, oy=h / 2, dens=dens, mat=mat, fact=fact, parts=parts(a, w, h))
    r = info[o[2]]; credits.append(dict(name=name, title=r['Title'], author=r['Author'], url=r['OriginalLandingURL'], license='CC BY 2.0' if '/by/2.0' in r['License'] else r['License']))
# 아틀라스
cells.sort(key=lambda c: -c[1].height); W = 2560; x = y = rh = 0
for pid, im in cells:
    if x + im.width + 4 > W: x = 0; y += rh + 4; rh = 0
    meta[pid].update(sx=x, sy=y, sw=im.width, sh=im.height); x += im.width + 4; rh = max(rh, im.height)
A = Image.new('RGBA', (W, y + rh)); [A.paste(im, (meta[p]['sx'], meta[p]['sy'])) for p, im in cells]
A.save(OUT + '/animals.webp', quality=84, method=6, alpha_quality=92)
# 선수 얼굴 4장
F = Image.new('RGBA', (512, 128)); at = dict(cells)
for i, (p, cx, cy, r) in enumerate((('redpanda', .80, .19, .19), ('seal', .67, .22, .26), ('raccoon', .30, .20, .24), ('koala', .5, .23, .28))):
    im = at[p]; R = r * max(im.size); c = im.crop([int(im.width * cx - R), int(im.height * cy - R), int(im.width * cx + R), int(im.height * cy + R)]).resize((128, 128), Image.LANCZOS)
    bg = Image.new('RGBA', (128, 128), ('#ff9a8a', '#8adf9a', '#c0a0ff', '#ffd870')[i]); bg.alpha_composite(c); yy, xx = np.mgrid[:128, :128]; q = np.clip(63.5 - np.hypot(xx - 63.5, yy - 63.5), 0, 1)
    b = np.asarray(bg).copy(); b[..., 3] = (q * 255).astype(np.uint8); F.paste(Image.fromarray(b), (i * 128, 0))
F.save(OUT + '/faces.webp', quality=88)
json.dump({'res': K, 'pieces': meta}, open(OUT + '/pieces.json', 'w'), ensure_ascii=False, separators=(',', ':'))
json.dump(credits, open(OUT + '/credits.json', 'w'), ensure_ascii=False, indent=0)
print(A.size, os.path.getsize(OUT + '/animals.webp') // 1024, 'KB', {c['license'] for c in credits}, max(len(m['parts']) for m in meta.values()))
Image.alpha_composite(Image.new('RGBA', A.size, '#5b82b0'), A).convert('RGB').resize((W // 2, A.height // 2)).save(D + '/atlas.jpg', quality=85); F.save(D + '/faces.png')
