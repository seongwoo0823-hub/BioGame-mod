"""poses.py 결과들을 게임 파일 guns/poses.json 하나로"""
import json, glob, os
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.environ.get('GUN_OUT', 'C:/Unreal/StrikeBake/out/F'); R = {}
for f in sorted(glob.glob(OUT + '/pose_*.json')):
    d = json.load(open(f)); R[os.path.basename(f)[5:-5]] = {k: {a: b for a, b in v.items() if a != 'd'} for k, v in d.items()}
# 이 두 총은 중지가 손잡이를 못 감고 펴진 채 풀림: 손과 방아쇠 자리가 같은 소총·저격총 값을 씀
for g in ('burner', 'cryo'):
    for k in ('grip', 'safe'):
        if g in R and 'rifle' in R: R[g][k]['f'] = [list(v) for v in R['rifle'][k]['f']]
p = os.path.normpath(HERE + '/../../../games/bio-strike/guns/poses.json'); json.dump(R, open(p, 'w'), separators=(',', ':')); print(p, os.path.getsize(p), list(R))
