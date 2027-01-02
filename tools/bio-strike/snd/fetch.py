"""Freesound 에서 CC0 녹음을 받는다. 쓰는 법: python -I fetch.py <받을 폴더> <소리 번호 또는 주소> ...
- 검색 쪽(/search/, /browse/)은 사이트가 자동 접속을 막으므로 부르지 않는다. 번호는 사람이 웹 검색으로 찾는다.
- 소리 쪽을 읽어 라이선스가 CC0 일 때만 미리듣기(hq mp3)를 받고 index.json 에 적는다."""
import sys, re, json, html, time, pathlib, requests
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
S = requests.Session(); S.headers['User-Agent'] = 'Claude-Code (user-directed, low volume)'
def strip(s): return ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', s)).split())
def get(u):
    for _ in range(3):
        r = S.get(u, timeout=30, allow_redirects=False)
        if r.is_redirect:
            u = requests.compat.urljoin(u, r.headers['location'])
            if re.search(r'/(search|browse|home/login)', u): return None, u
            continue
        return (r if r.ok else None), u
    return None, u
ids = []
for a in sys.argv[2:]:
    m = re.search(r'/packs/(\d+)', a)
    if m:
        r, u = get(a if a.startswith('http') else 'https://freesound.org' + a)
        if not r: print('PACK 안 됨', a, u); continue
        ids += list(dict.fromkeys(re.findall(r'data-sound-id="(\d+)"', r.text))); time.sleep(1.5); continue
    ids.append(re.findall(r'\d+', a)[-1])
for i in dict.fromkeys(ids):
    f = out / 'meta' / f'{i}.json'; f.parent.mkdir(exist_ok=True)
    if f.exists(): d = json.loads(f.read_text('utf8'))
    else:
        r, u = get(f'https://freesound.org/s/{i}/'); time.sleep(1.5)
        if not r: print(i, '쪽 없음'); continue
        t = r.text; k = t.find(f'data-sound-id="{i}"'); b = t[k:k + 4000]
        g = lambda n: html.unescape((re.search(rf'data-{n}="([^"]*)"', b) or [0, ''])[1])
        lic = re.findall(r'href="(https?://creativecommons\.org/[^"]+)"', t)
        ds = re.search(r'id="soundDescriptionSection"[^>]*>(.*?)</div>', t, re.S) or re.search(r'<meta name="description" content="([^"]*)"', t)
        d = dict(id=i, title=g('title'), user=g('username'), url=u, dur=float(g('duration') or 0), dl=g('num-downloads'), lic=lic[0] if lic else '',
                 mp3=g('mp3').replace('-lq.', '-hq.'), desc=strip(ds[1])[:300] if ds else '')
        f.write_text(json.dumps(d, ensure_ascii=False), 'utf8')
    ok = 'publicdomain/zero' in d['lic']; p = out / f'{i}.mp3'
    if ok and not p.exists() and d['dur'] < 420:
        r = S.get(d['mp3'], timeout=60); time.sleep(1)
        if r.ok: p.write_bytes(r.content)
    print(i, 'CC0' if ok else 'XX', f"{d['dur']:.1f}s", d['user'], '|', d['title'], '|', d['desc'][:110])
