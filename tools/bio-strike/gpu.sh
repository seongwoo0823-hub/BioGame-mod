#!/bin/bash
# 그래픽카드를 많이 쓰는 일(언리얼·Cycles)을 한 번에 하나만: bash gpu.sh <명령...>
L=/c/Unreal/StrikeBake/lock/gpu
until mkdir "$L" 2>/dev/null; do P=$(cat "$L/pid" 2>/dev/null); if [ -n "$P" ] && ! kill -0 "$P" 2>/dev/null; then rm -f "$L/pid"; rmdir "$L" 2>/dev/null; else sleep 2; fi; done
echo $$ > "$L/pid"; trap 'rm -f "$L/pid"; rmdir "$L" 2>/dev/null' EXIT
"$@"
