"""원본 살펴보기: python look.py <그림.png> 번호[:시작-끝] ...  (구간 목록을 글로, 모양을 그림으로)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
it = []
for a in sys.argv[2:]:
    i, _, r = a.partition(':'); s, e = (map(float, r.split('-')) if r else (0, None))
    try: x = load(i, s, e)
    except Exception as ex: print(i, '없음', ex); continue
    t = meta(i)['title'][:34]; it.append((f'{i} {t}', x)); q = stat(x); ev = events(x)
    print(f"{i} {t} | {q['sec']:.1f}s pk{q['peak']:.0f} lufs{q['lufs']:.0f} c{q['cent']:.0f} low{q['low']:.2f} |", ' '.join(f'{u+s:.2f}-{v+s:.2f}' for u, v in ev[:26]))
sheet(it, sys.argv[1], cols=3, w=560, h=170)
