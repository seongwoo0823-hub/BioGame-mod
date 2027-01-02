#!/bin/bash
# 보스 길찾기 시험: bash bosspath.sh <이름> <맵> "[보스 자리들|null]" "[사람 자리들|null]" [초]
S=C:/Unreal/HanseoBake/shots/mon; rm -f $S/$1.json; bash "$(dirname "$0")/../shot.sh" "out=mon/$1&map=$2&q=low&t=0.1&w=rifle&js=(0,eval)(await (await fetch('/tools/bio-strike/mon/bosspath.js')).text()); await BP('$1',${3:-null},${4:-null},${5:-90});" 200 | grep "fatal\|Uncaught\|mobs.js" | cut -c1-500; sed 's/},{/},\n{/g' $S/$1.json 2>/dev/null || { echo "결과 없음"; head -c 800 $S/$1/log.json; }; echo
