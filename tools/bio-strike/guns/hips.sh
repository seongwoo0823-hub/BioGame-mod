#!/bin/bash
# 시험용: 네 전장 기본·조준 자세. bash hips.sh <화질> → shots/F/hp_<전장>/
D="$(dirname "$0")"; for m in ${2:-seoul ward rail ruin}; do bash "$D/../shot.sh" "out=F/hp_$m&map=$m&q=$1&w=rifle&t=.3&eval=const M=await import('/tools/bio-strike/guns/strip.js'); return [await M.guns('F/hp_$m',['rifle'],{w:960,name:'hp_$1'})]" 110 | grep -i "fatal\|rror" | cut -c1-300 & done; wait
