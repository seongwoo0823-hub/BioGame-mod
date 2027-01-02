"""받은 소리의 출처를 ../SOURCES.md 의 소리 칸에 적는다(다른 팀 줄은 건드리지 않음). 라이선스는 받을 때 소리 쪽에서 읽은 값."""
import json, re, glob, os, sys, urllib.parse
here = os.path.dirname(os.path.abspath(__file__)); DL = os.environ.get('SND_DL', 'C:/Unreal/StrikeBake/dl/snd')
code = ''.join(open(f'{here}/{f}', encoding='utf8').read() for f in ('core.py', 'mon.py', 'world.py') if os.path.exists(f'{here}/{f}')); used = set(re.findall(r'\b\d{4,6}\b', code)); rows = []
for f in sorted(glob.glob(DL + '/meta/*.json'), key=lambda p: int(os.path.basename(p)[:-5])):
    d = json.load(open(f, encoding='utf8'))
    if 'publicdomain/zero' not in d['lic'] or not os.path.exists(f"{DL}/{d['id']}.mp3"): continue
    if d['id'] not in used and '--all' not in sys.argv: continue
    u = urllib.parse.unquote(d['url'].split('/people/')[1].split('/')[0]) if '/people/' in d['url'] else d['user']; where = '소리' if d['id'] in used else '받았으나 쓰지 않음'
    rows.append(f"| {d['title'].replace('|', '/')} ({u}) | {where} | {d['url']} | CC0 1.0 (소리 쪽에서 확인) | G |")
p = here + '/../SOURCES.md'; t = open(p, encoding='utf8').read(); t = re.sub(r'\n?<!-- 소리 시작 -->.*?<!-- 소리 끝 -->\n?', '\n', t, flags=re.S).rstrip('\n')
open(p, 'w', encoding='utf8', newline='\n').write(t + '\n\n<!-- 소리 시작 -->\n### 소리 (Freesound 미리듣기 mp3, 로그인 없이 받음)\n| 이름 | 어디에 씀 | 주소 | 라이선스 확인 | 팀 |\n|---|---|---|---|---|\n' + '\n'.join(rows) + '\n<!-- 소리 끝 -->\n'); print(len(rows), '개')
