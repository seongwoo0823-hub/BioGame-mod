#!/bin/bash
# 먼저 tools/bio-aram-heroes 의 base·kit·germ·h1.py 와 tools/bio-fighters3d 의 fk·fin·f1~f4.py 를 이 폴더에 연결(ln -s)해야 함
cd "$(dirname "$0")"; echo hz sl ln sp bb gd br hn | tr ' ' '\n' | xargs -P 3 -I{} sh -c '../hero/venv/bin/python export.py {} > log_{}.txt 2>&1; grep "KB" log_{}.txt || tail -3 log_{}.txt'
