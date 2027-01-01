#!/bin/bash
# 사용: bash compare.sh <이름> "t=day&q=hi" [제한 초] → C:/Unreal/HanseoBake/shots/room/ (서버가 떠 있어야 함)
N="${1:?이름}"; E="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"; D=/c/Unreal/HanseoBake/shots/room; mkdir -p "$D"
K="${N}_$(date +%s%N)"
"$E" --headless=new --user-data-dir="C:/Unreal/HanseoBake/prof/room_$K" --no-first-run --mute-audio --use-angle=d3d11 --ignore-gpu-blocklist --window-size=1300,760 "http://localhost:8377/tools/hanseo/bake/compare.html?log=$K&$2" >/dev/null 2>&1 &
P=$!; for ((i=0;i<${3:-50}*2;i++)); do [ -f "$D/$K.json" ] && break; sleep .5; done; kill $P 2>/dev/null; echo "$N: $(head -c 1500 "$D/$K.json" 2>/dev/null || echo 시간초과)"
