#!/bin/bash
# 동작 한눈 사진(앞·옆): bash sheet.sh [종류들]  → shots/mon/sh_<종류>.jpg
cd "$(dirname "$0")/.."; for id in "${@:-virus}"; do bash shot.sh "out=mon/sh_${id}_&view=1&scripts=/games/bio-strike/germ.js,/tools/bio-strike/mon/sheet.js&js=while(!window.SHEET||!window.BSGerm)await new Promise(r=>setTimeout(r,30)); await SHEET('sh_$id','$id')&t=0&at=0,1,0&dist=3&size=200x210&wait=300" 120 | grep -A3 "Uncaught\|\"errors\": \[$" | cut -c1-300 & done; wait
