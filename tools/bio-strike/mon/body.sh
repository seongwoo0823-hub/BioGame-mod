#!/bin/bash
# 몸 검사: bash body.sh <이름 머리> ["종류,종류" ...]. 세 묶음으로 나눠 동시에 돌림
cd "$(dirname "$0")"; N=$1; shift; S=C:/Unreal/HanseoBake/shots/mon; L=("$@"); [ $# = 0 ] && L=("virus,corona,adeno,bacteria,hpylori" "phage,amoeba,staph,tb,strep" "ministaph,prion,candida,boss"); i=0
for g in "${L[@]}"; do i=$((i+1)); rm -f $S/${N}_$i.json; bash ../shot.sh "out=mon/${N}_$i&view=1&scripts=/games/bio-strike/germ.js,/tools/bio-strike/mon/body.js&js=while(!window.BODY||!window.BSGerm)await new Promise(r=>setTimeout(r,30)); await BODY('${N}_$i','$g')&t=0&at=0,1,0&dist=3&size=64x64&wait=10" 170 | grep -A4 '"errors": \[$\|fatal\|Uncaught' | cut -c1-300 & done; wait
C:/Unreal/StrikeBake/py/venv/Scripts/python.exe - $N ${#L[@]} <<'P'
import json,sys
for i in range(1,int(sys.argv[2])+1):
    try: R=json.load(open(f'C:/Unreal/HanseoBake/shots/mon/{sys.argv[1]}_{i}.json'))
    except Exception as e: print(i,'결과 없음',e); continue
    for k,r in R.items():
        print(k,'| 동작',' '.join(f'{a}:{v[0]}{v[1]}' for a,v in r['act'].items())); print('   쓰러짐',' '.join(f'{a}:{v[0]}{v[1]}>{v[3]}{v[4]}' for a,v in r['die'].items())); r['bend'] and print('   꺾임',r['bend'])
P
