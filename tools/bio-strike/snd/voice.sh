#!/bin/bash
# 대사 시험 (서버 localhost:8377 필요): bash tools/bio-strike/snd/voice.sh
O=/c/Unreal/HanseoBake/shots/snd/voice.json; mkdir -p "$(dirname $O)"; rm -f $O; P="C:/Unreal/HanseoBake/prof/voice_$$"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir="$P" --no-first-run --mute-audio --autoplay-policy=no-user-gesture-required --enable-gpu --use-angle=d3d11 --ignore-gpu-blocklist "http://localhost:8377/tools/bio-strike/snd/voice.html" >/dev/null 2>&1 &
K=$!; for i in $(seq 1 200); do [ -f $O ] && break; sleep .5; done; sleep .3; kill $K 2>/dev/null; wait $K 2>/dev/null; sleep .5; rm -rf "$P"; cat $O || echo 시간 초과
