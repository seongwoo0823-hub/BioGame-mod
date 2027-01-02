"""다시 굽지 않고 용량만 줄임: 구워 둔 그림(bake_*.npz)과 줄이기 전 GLB(raw_*.glb)로 게임 파일을 다시 씀.  python slim.py rifle smg ..."""
import sys, os, numpy as np, bake, pack
for n in sys.argv[1:]:
    f = f'{bake.OUT}/bake_{n}.npz'
    if os.path.exists(f): Z = np.load(f); bake.save_maps({k: Z[k].astype(np.float32) for k in Z}, n, None)
    print(n, pack.pack(f'{bake.OUT}/raw_{n}.glb', f'{bake.GAME}/{n}.glb') // 1024, 'KB', flush=True)
