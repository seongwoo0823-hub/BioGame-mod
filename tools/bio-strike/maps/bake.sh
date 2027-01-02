#!/bin/bash
# 맵 빛 굽기: bash bake.sh seoul,plant [GI 표본 수]   (화면 없이 언리얼을 띄움, 끝나면 finish.py 가 maps/<id>_lm.webp · _p.bin 을 만듦)
H="$(cd "$(dirname "$0")" && pwd)"; W="${STRIKE_WORK:-C:/Unreal/StrikeBake}"; E="${UE:-$USERPROFILE/Epic Games/UE_5.9}"; PY="$W/py/venv/Scripts/python.exe"
"$PY" "$H/finish.py" --sky ${1//,/ } || exit 1
export BAKE_IDS="$1" BAKE_Q="${2:-256}"
rm -f ${BAKE_LOG:=$W/out/maps/bake.log}
bash "$H/../gpu.sh" "$E/Engine/Binaries/Win64/UnrealEditor.exe" "$W/ue/B/B.uproject" -ExecCmds="py $(cygpath -m "$H")/bake.py" -RenderOffscreen -unattended -nosplash -nosound -abslog="$(cygpath -w "$BAKE_LOG")"
grep -aE "\[BAKE\]|LogPython: Error|GPULightmass.*(rror|arning)|Fatal" "$BAKE_LOG" | cut -c1-400 | grep -v 자리 | tail -${BAKE_TAIL:-40}
for i in ${1//,/ }; do "$PY" "$H/finish.py" $i; done
