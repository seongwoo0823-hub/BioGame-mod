#!/bin/bash
# out/*.png 를 webp 로 바꿔 games/bio-kart-x/tex 에 넣음.  사용: bash webp.sh sky_day,asphalt_c,asphalt_n [가로 확대 시작 x]
# 작업 서버(127.0.0.1:8377)가 떠 있어야 함. 확인판은 C:/Unreal/HanseoBake/kart/see/*.jpg
K=/c/Unreal/KartBake; B=/c/Unreal/HanseoBake/kart; T="$(cd "$(dirname "$0")/../../.." && pwd)/games/bio-kart-x/tex"; mkdir -p $B/png $B/web $B/see "$T"
for f in ${1//,/ }; do cp "$K/out/$f.png" $B/png/ || exit 1; rm -f "$B/web/$f.webp"; done; rm -f $B/webp.json
P="C:/Unreal/HanseoBake/prof/kartwebp_$$"
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir="$P" --no-first-run --mute-audio --disable-extensions "http://localhost:8377/tools/bio-kart/unreal/webp.html?f=$1&cx=$2" >/dev/null 2>&1 & E=$!
for i in $(seq 240); do [ -f $B/webp.json ] && break; sleep .5; done; sleep .3; kill $E 2>/dev/null; wait $E 2>/dev/null; sleep .7; rm -rf "$P" 2>/dev/null
[ -f $B/webp.json ] || { echo "시간 초과"; exit 1; }
cat $B/webp.json; echo; for f in ${1//,/ }; do [ -f "$B/web/$f.webp" ] && cp "$B/web/$f.webp" "$T/"; done
