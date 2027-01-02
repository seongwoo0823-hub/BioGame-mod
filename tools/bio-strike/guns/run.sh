#!/bin/bash
# 굽기를 잠금 안에서 돌리고 기록을 남김: bash run.sh <스크립트.py> <인자...>
D="$(dirname "$0")"; PY="${BPY:-C:/Unreal/StrikeBake/py/venv/Scripts/python.exe}"; LOG="C:/Unreal/StrikeBake/out/F/log_$2.txt"
bash "$D/../gpu.sh" "$PY" -u "$D/$1" "${@:2}" 2>&1 | grep -v "^$\|^[0-9:.]* *\(cycles\|render\)\|INFO\|Deprecat\|use_nodes = True\|Not freed\|Saved:\|Time:" | tee "$LOG"
