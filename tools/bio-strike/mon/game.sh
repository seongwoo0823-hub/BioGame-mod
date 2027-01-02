#!/bin/bash
# 게임 안 줄사진·통계: bash game.sh <이름> <맵> "<GT 값>" [q]
O=$1; M=$2; A=$3; S=C:/Unreal/HanseoBake/shots/mon; rm -f $S/$O.json $S/$O.jpg; bash "$(dirname "$0")/../shot.sh" "out=mon/$O&map=$M&q=${4:-high}&t=0.1&w=rifle&js=(0,eval)(await (await fetch('/tools/bio-strike/mon/game.js')).text()); await GT({out:'$O',$A});" 160 | grep "fatal\|Uncaught\|germ.js\|mobs.js" | cut -c1-500; cat $S/$O.json 2>/dev/null || { echo "결과 없음"; head -c 500 $S/$O/log.json; }; echo; echo "$S/$O.jpg"
