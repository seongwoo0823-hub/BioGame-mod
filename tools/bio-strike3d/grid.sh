for n in tai bibi mac_ nana den helix; do ../hero/venv/bin/python sh.py r_$n.png p_${n}_f.png p_${n}_b.png p_${n}_h.png; done; ../hero/venv/bin/python - <<'E2'
from PIL import Image
c=Image.new('RGB',(3360,2040))
for i,n in enumerate('tai bibi mac_ nana den helix'.split()):c.paste(Image.open('r_%s.png'%n).resize((1680,680)),((i%2)*1680,i//2*680))
c.resize((2000,1214)).save('look.jpg')
E2
