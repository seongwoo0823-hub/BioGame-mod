#!/bin/bash
# go.sh "이름들" 보기  → s.jpg (이름마다 한 줄)
cd "$(dirname "$0")"; N=($1); V=${2:-fbh}; i=0
for n in ${N[@]}; do (timeout 115 ../hero/venv/bin/python v.py $n $V 2>&1 | grep -v "Fra:\|Saved\|Time:\|^$" | tail -6) & i=$((i+1)); [ $((i%3)) = 0 ] && wait; done; wait
python3 - "$1" $V ${3:-s} <<'P'
import sys;from PIL import Image
N=sys.argv[1].split();V=sys.argv[2];c=max(1,min(len(N),6//len(V)));r=-(-len(N)//c);W=Image.new('RGB',(320*len(V)*c,536*r))
for i,n in enumerate(N):
    for j,v in enumerate(V):
        try:W.paste(Image.open('o_%s_%s.png'%(n,v)).convert('RGB').resize((320,536)),((i%c*len(V)+j)*320,i//c*536))
        except Exception as e:print(e)
W.save((sys.argv[3] if len(sys.argv)>3 else 's')+'.jpg',quality=90)
P
