"""조리법을 돌려 표와 그림으로 확인: python try.py core|mon|world <그림.png> [이름 앞글자]"""
import sys, os, traceback; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *; import importlib
M = importlib.import_module(sys.argv[1]); fs = [getattr(M, n) for n in sys.argv[4:]] or None
if fs:
    for f in fs:
        try: f()
        except Exception: traceback.print_exc(limit=-2)
else: M.run()
tot = 0; it = []
for n, o in M.OUT.items():
    s = sum(map(len, o['v'])) / SR; tot += s; q = stat(o['v'][0]); print(f"{n:20s} {len(o['v'])} {s:5.2f}s mom{q['mom']:6.1f} c{q['cent']:6.0f} low{q['low']:.2f}"); it += [(f'{n}#{i}', v) for i, v in enumerate(o['v'][:2])]
print('합', round(tot, 1)); sheet(it, sys.argv[2], cols=6, w=275, h=108)
