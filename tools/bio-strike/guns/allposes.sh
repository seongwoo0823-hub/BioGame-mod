#!/bin/bash
# 손 모양 모두 다시 풀기 (세 개씩)
P="${BPY:-C:/Unreal/StrikeBake/py/venv/Scripts/python.exe}"; D="$(dirname "$0")"; O="${GUN_OUT:-C:/Unreal/StrikeBake/out/F}"
printf '%s\n' ${@:-rifle smg shotgun sniper launcher burner cryo parts gear} | xargs -P 4 -I{} sh -c "$P $D/poses.py {} 2>&1 | grep 'mm\|초\|Error' > $O/po_{}.txt"; $P $D/merge_poses.py
