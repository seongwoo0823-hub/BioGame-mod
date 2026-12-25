# 간판·현수막 글자 그림 만들기 (Noto CJK, OFL) → maps/hanseo/signs.webp
from PIL import Image, ImageDraw, ImageFont
F='/usr/share/fonts/opentype/noto/'
def f(n,s): return ImageFont.truetype(F+n,s,index=1)
im=Image.new('RGBA',(2048,1024),(255,255,255,0)); d=ImageDraw.Draw(im)
def mid(t,box,fo,col,sp=0):
    x0,y0,w,h=box; ws=[d.textlength(c,font=fo) for c in t]; W=sum(ws)+sp*(len(t)-1); x=x0+(w-W)/2
    for c,cw in zip(t,ws):
        d.text((x,y0+h/2),c,font=fo,fill=col,anchor='lm'); x+=cw+sp
mid('한서고등학교',(0,0,2048,200),f('NotoSansCJK-Black.ttc',176),(255,255,255,255),130)
mid('地山館',(0,200,1024,190),f('NotoSerifCJK-Bold.ttc',170),(255,255,255,255),110)
for i,t in enumerate(['101','901','902']): mid(t,(1024+340*i,200,340,190),f('NotoSansCJK-Black.ttc',150),(255,255,255,255),4)
bn=Image.new('RGBA',(2048,300))
for x in range(2048):
    e=min(1,max(0,1-x/150,1-(2047-x)/200))**.8
    bn.paste(tuple(int(a+(b-a)*e) for a,b in zip((248,248,246),(150,205,40)))+(255,),(x,0,x+1,300))
b=ImageDraw.Draw(bn); fo=f('NotoSansCJK-Black.ttc',88); L=[('가고 싶은 ',(222,70,52)),('학교!  ',(60,60,66)),('행복한 ',(205,48,120)),('학교!  ',(60,60,66)),('자랑스러운 ',(40,150,80)),('한서!',(38,84,170))]
x=1024-sum(b.textlength(t,font=fo) for t,_ in L)/2
for t,c in L: b.text((x,128),t,font=fo,fill=c+(255,),anchor='lm'); x+=b.textlength(t,font=fo)
b.text((1024,238),'한 서 고 등 학 교',font=f('NotoSansCJK-Bold.ttc',44),fill=(70,74,84,255),anchor='mm')
im.paste(bn,(0,400))
d.rectangle((0,720,1024,860),fill=(26,62,48,255)); mid('한서고등학교',(0,720,1024,140),f('NotoSerifCJK-Bold.ttc',104),(236,226,190,255),30)
im.save('/home/user/test-mod/maps/hanseo/signs.webp',quality=88,exact=True)
