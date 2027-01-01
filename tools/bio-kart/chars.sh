#!/bin/bash
# 사용: bash tools/bio-kart/chars.sh "out=kart/D/이름&poses=idle,run&chars=c01" [제한 초] (캐릭터 표정·자세 표, 옵션은 chars.html 참고)
# 결과: C:/Unreal/HanseoBake/shots/<out>/*.jpg, log.json. 서버(127.0.0.1:8377)가 떠 있어야 함
Q="$1"; LIM="${2:-120}"; OUT=$(echo "$Q" | sed -n 's/.*out=\([^&]*\).*/\1/p'); OUT="${OUT:-kart/test}"
D="/c/Unreal/HanseoBake/shots/$OUT"; mkdir -p "$D"; rm -f "$D/log.json"
PROF="C:/Unreal/HanseoBake/prof/$(echo "$OUT" | tr '/' '_')_$$"
# 동시에 3개까지만 (컴퓨터가 버벅이지 않게)
L=/c/Unreal/HanseoBake/lock; mkdir -p $L; S=
while [ -z "$S" ]; do for k in 1 2 3; do find $L/$k -maxdepth 0 -mmin +6 -exec rmdir {} \; 2>/dev/null; mkdir $L/$k 2>/dev/null && { S=$L/$k; break; }; done; [ -z "$S" ] && sleep 1; done
trap 'rmdir "$S" 2>/dev/null' EXIT
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
"$E" --headless=new --user-data-dir="$PROF" --no-first-run --mute-audio --disable-extensions --enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --disable-background-timer-throttling --window-size=1300,900 "http://localhost:8377/tools/bio-kart/chars.html?$Q" >/dev/null 2>&1 &
P=$!; for ((i=0;i<LIM*2;i++)); do [ -f "$D/log.json" ] && break; sleep .5; done; sleep .3
kill $P 2>/dev/null; wait $P 2>/dev/null; sleep .7; rm -rf "$PROF" 2>/dev/null
[ -f "$D/log.json" ] && head -c 6000 "$D/log.json" || echo "시간 초과: $D"
