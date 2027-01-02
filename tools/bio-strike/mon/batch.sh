#!/bin/bash
# 여러 마리를 3개씩 함께 굽기: bash batch.sh [draft] 이름들
cd "$(dirname "$0")"; PY=${PY:-C:/Unreal/StrikeBake/py/venv/Scripts/python.exe}; O=${SB_ROOT:-C:/Unreal/StrikeBake}/out/mon; D=; [ "$1" = draft ] && { D=draft; shift; }
export PY O D; printf '%s\n' "$@" | xargs -P ${J:-3} -I{} bash -c '"$PY" -X utf8 cast.py {} $D > "$O/{}.log" 2>&1; grep "^\[\|Error\|error:\|cast.py\|wear.py\|^done" "$O/{}.log" | grep -v INFO | tail -6 | cut -c1-420'
