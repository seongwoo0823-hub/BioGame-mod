#!/bin/bash
# 사용: bash tools/bio-kart/sheet.sh "dir=kart/x&list=a,b&cols=4&out=kart/x/sheet_이름.jpg"
F="/c/Unreal/HanseoBake/shots/$(echo "$1" | sed -n 's/.*out=\([^&]*\).*/\1/p')"; T=$(mktemp)
"/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --user-data-dir="C:/Unreal/HanseoBake/prof/sheet_$$" --no-first-run "http://localhost:8377/tools/bio-kart/sheet.html?$1" >/dev/null 2>&1 &
P=$!; for i in $(seq 40); do [ "$F" -nt "$T" ] && break; sleep .5; done; sleep .3; kill $P 2>/dev/null; ls -la "$F"
