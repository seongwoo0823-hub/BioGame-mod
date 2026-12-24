#!/bin/bash
# 세 개씩 나란히 내보내기
cd "$(dirname "$0")"; echo $1 | tr ' ' '\n' | xargs -P 3 -I{} sh -c '../hero/venv/bin/python export.py {} > log_{}.txt 2>&1; grep "KB" log_{}.txt || tail -3 log_{}.txt'
