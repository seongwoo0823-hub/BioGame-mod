#!/bin/bash
# 게임 안 촬영 묶음: bash look.sh <맵> <화질> 이름 이름 ...   (자리는 <맵>.py 의 V_) → out/c/look_<맵>.jpg 한 장으로 모음
H="$(cd "$(dirname "$0")" && pwd)"; M=$1; Q=$2; shift 2; PY=C:/Unreal/StrikeBake/py/venv/Scripts/python.exe; S=C:/Unreal/HanseoBake/shots/C/look_$M; export PYTHONUTF8=1
V=$("$PY" - "$H/$M.py" "$@" <<'P'
import sys,re,math
s=open(sys.argv[1],encoding='utf8').read(); D,DY,F=5.0,4.5,3.6; V=eval(re.search(r'^V_ = (.*)$',s,re.M)[1]); o=[]
for n in sys.argv[2:]: (x,y,z),yaw,pit=V[n][:3]; o.append(f'{x},{y-1.65:.2f},{z},{yaw},{pit}')
print(';'.join(o+o[-1:]*(len(o)==1)))
P
); rm -f $S/*.jpg; bash "$H/../shot.sh" "out=C/look_$M&map=$M&q=$Q&views=${V%$'\r'}${EXTRA:+&$EXTRA}" ${LIM:-160} > /dev/null
"$PY" - $S $M $Q "$@" <<'P'
import json,sys,subprocess,os
S,M,Q=sys.argv[1:4]; J=json.load(open(S+'/log.json',encoding='utf8')); F=[]
for q in Q.split(','):
    for i,n in enumerate(sys.argv[4:]): k=f'{M}_{q}_{i}'; v=J['shots'].get(k); print(q,n,v and (v['calls'],v['tris'],v.get('ms'))); F.append(f'{S}/{k}.jpg')
subprocess.run([sys.executable,'C:/Unreal/StrikeBake/out/c/sheet.py',f'C:/Unreal/StrikeBake/out/c/look_{M}.jpg',*[f for f in F if os.path.exists(f)]])
for e in J['errors']: print('  !',e[:170].replace('\n',' '))
P
