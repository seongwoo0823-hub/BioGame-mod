#!/bin/bash
# 겹친 면 깜빡임 찾기: bash flick.sh <이름> "virus,corona" ["phage,boss" ...] (묶음마다 동시에) → shots/mon/<이름>_<n>.json, .jpg (빨간 점)
cd "$(dirname "$0")/.."; P=$1; shift; n=0
for l in "$@"; do n=$((n+1)); ( bash shot.sh "out=mon/$P""_$n&view=1&scripts=/games/bio-strike/germ.js,/tools/bio-strike/mon/flick.js&js=while(!window.FLICK||!window.BSGerm)await new Promise(r=>setTimeout(r,30)); await FLICK('$P""_$n','$l')&t=0&at=0,1,0&dist=3&size=64x64&wait=10" 150 | grep -A3 '"errors": \[$' | cut -c1-400; cat "C:/Unreal/HanseoBake/shots/mon/${P}_$n.json"; echo ) & done; wait
