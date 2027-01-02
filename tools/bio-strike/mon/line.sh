#!/bin/bash
# 14종 한 줄 사진 → shots/mon/all.jpg
I=${1:-ministaph,prion,virus,strep,hpylori,candida,corona,boss,phage,tb,bacteria,adeno,staph,amoeba}
bash "$(dirname "$0")/../shot.sh" "out=mon/line&view=1&scripts=/games/bio-strike/germ.js,/tools/bio-strike/mon/motion.js&js=while(!window.ML||!window.BSGerm)await new Promise(r=>setTimeout(r,30)); await ML('$I')&t=1.3&at=0,1.75,0&fov=19.5&dist=${DI:-14.8}&size=3200x680&wait=300&az=0&el=4" 110 | grep -A6 '"errors": \[$'
cp C:/Unreal/HanseoBake/shots/mon/line/view.jpg C:/Unreal/HanseoBake/shots/mon/all.jpg
