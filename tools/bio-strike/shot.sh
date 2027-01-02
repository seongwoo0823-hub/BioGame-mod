#!/bin/bash
# 게임 촬영:  bash tools/bio-strike/shot.sh "out=팀/이름&map=seoul&pos=3,,10&yaw=40&q=high,low&w=rifle" [제한 초]
# 모델 촬영:  bash tools/bio-strike/shot.sh "out=팀/이름&glb=/games/bio-strike/mon/virus.glb&anim=walk&t=0,.3&turn=4&size=700x900"
# 값 설명은 shot.html, view.html 맨 위. 결과: C:/Unreal/HanseoBake/shots/<out>/*.jpg, log.json (오류·그리기 수). 서버 localhost:8377 필요
Q="$1"; LIM="${2:-110}"; OUT=$(echo "$Q" | grep -oE '(^|&)out=[^&]*' | head -1 | sed 's/.*out=//'); OUT="${OUT:-strike/test}"; PAGE=shot.html; case "$Q" in *glb=*|*view=1*) PAGE=view.html;; *probe=1*) PAGE=probe.html;; esac
Q=$(printf '%s' "$Q" | sed 's/%/%25/g; s/&&/%26%26/g; s/ /%20/g; s/"/%22/g; s/#/%23/g; s/+/%2B/g; s/</%3C/g; s/>/%3E/g; s/\\/%5C/g')
D="/c/Unreal/HanseoBake/shots/$OUT"; mkdir -p "$D"; rm -f "$D/log.json"; PROF="C:/Unreal/HanseoBake/prof/st_$(echo "$OUT" | tr '/' '_')_$$"
L=/c/Unreal/StrikeBake/lock; mkdir -p $L; S=
while [ -z "$S" ]; do for k in s1 s2 s3; do find $L/$k -maxdepth 0 -mmin +5 -exec rmdir {} \; 2>/dev/null; mkdir $L/$k 2>/dev/null && { S=$L/$k; break; }; done; [ -z "$S" ] && sleep 1; done
trap 'rmdir "$S" 2>/dev/null' EXIT
E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
"$E" --headless=new --user-data-dir="$PROF" --no-first-run --mute-audio --disable-extensions --enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist --disable-background-timer-throttling --window-size=1960,1160 "http://localhost:8377/tools/bio-strike/$PAGE?$Q" >/dev/null 2>&1 &
P=$!; for ((i=0;i<LIM*2;i++)); do [ -f "$D/log.json" ] && break; sleep .5; done; sleep .3
kill $P 2>/dev/null; wait $P 2>/dev/null; sleep .7; rm -rf "$PROF" 2>/dev/null
[ -f "$D/log.json" ] && head -c 5000 "$D/log.json" || echo "시간 초과: $D"
