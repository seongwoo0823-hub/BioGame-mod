"""빠른 미리보기: prev.py <총> [부품=값 …]  → out/F/prev_<총>.png"""
import sys, importlib, time
sys.path.insert(0, 'C:/Dev/test-mod/tools/bio-strike/guns')
import kit, shot; from kit import *
g = sys.argv[1]; reset(); t = time.time(); M = importlib.import_module('gun_' + g); G = M.build()
for p in G.values(): p.join()
print(g, {k: tris(p.obj) for k, p in G.items()}, round(time.time() - t, 1))
show = ['body', 'bolt', 'charge', 'sel', 'trigger', 'iron_r', 'iron_f', 'br_std', 'mg_std', 'cn_std', 'pump', 'cyl', 'handle', 'gate', 'hammer'] if len(sys.argv) < 3 else sys.argv[2].split(',')
print('body+기본', sum(tris(p.obj) for k, p in G.items() if k in show))
for k, p in G.items(): p.obj.hide_render = k not in show
shot.simple(); shot.env(); shot.cam_sheet('C:/Unreal/StrikeBake/out/F/prev_' + g, [p.obj for k, p in G.items() if k in show])
