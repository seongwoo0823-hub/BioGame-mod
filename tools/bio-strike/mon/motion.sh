#!/bin/bash
# 동작 줄사진: bash motion.sh <종류> <walk|turn|act:이름:길이|die:방식:x:z|hit:x:z:세기|spawn|climb|air|spin|tele> "<때,때,..>" [속도] [view 값 더하기]
T=$1; M=$2; TS=$3; SP=${4:-0}; X=${5:-az=65&el=6}; AT=${AT:-.9}; O="mon/${T}_$(echo $M | tr ':.-' '___')"
bash "$(dirname "$0")/../shot.sh" "out=$O&view=1&scripts=/games/bio-strike/germ.js,/tools/bio-strike/mon/motion.js&js=while(!window.MT||!window.BSGerm)await new Promise(r=>setTimeout(r,30)); await MT('$T','$M',$SP)&t=$TS&at=0,$AT,0&dist=${DI:-3.6}&size=${SZ:-400x460}&wait=100&$X" 90 | grep -A8 errors | head -${LN:-8}
# 세로 줄을 가로로 펴서 한눈에
C:/Unreal/StrikeBake/py/venv/Scripts/python.exe -c "
import sys; from PIL import Image
p='C:/Unreal/HanseoBake/shots/$O/view.jpg'; a=Image.open(p); n=len('$TS'.split(',')); h=a.height//n; c=min(n,$((${COL:-5}))); r=-(-n//c); W=Image.new('RGB',(a.width*c,h*r))
for i in range(n): W.paste(a.crop((0,i*h,a.width,i*h+h)),(i%c*a.width,i//c*h))
W.save('C:/Unreal/HanseoBake/shots/$O/s.jpg',quality=88)"; echo "C:/Unreal/HanseoBake/shots/$O/s.jpg"
