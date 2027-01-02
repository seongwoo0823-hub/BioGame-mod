#!/bin/bash
# 맵만의 그리기 몫: bash mapcost.sh <맵> [low|mid|high]  → [중간값, 최댓값]
S=C:/Unreal/HanseoBake/shots/mon; O=mc_$1_${2:-low}; rm -f $S/$O.json; bash "$(dirname "$0")/../shot.sh" "out=mon/$O&map=$1&q=${2:-low}&t=0.1&w=rifle&js=(0,eval)(await (await fetch('/tools/bio-strike/mon/game.js')).text()); await MC('$O');" 110 >/dev/null; echo "$1 ${2:-low} $(cat $S/$O.json 2>/dev/null || head -c 300 $S/$O/log.json)"
