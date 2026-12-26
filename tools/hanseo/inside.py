# 실내 표지·칠판·현수막 그림판 (Noto CJK, OFL) → maps/hanseo/inside.webp (2048×1280)
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, random
F='/usr/share/fonts/opentype/noto/'; random.seed(4)
def f(s,n='NotoSansCJK-Bold.ttc'): return ImageFont.truetype(F+n,s,index=1)
B='NotoSansCJK-Black.ttc'
im=Image.new('RGBA',(2048,1280),(255,255,255,0)); d=ImageDraw.Draw(im)
R=lambda x,y,w,h,c,r=0,**k: d.rounded_rectangle((x,y,x+w-1,y+h-1),r,fill=c,**k)
T=lambda x,y,t,s,c,n='NotoSansCJK-Bold.ttc',a='mm': d.text((x,y),t,font=f(s,n),fill=c,anchor=a)
# 교실 표지
for i in range(10):
    t='2 - %d'%(i+1) if i<8 else ['화장실','계단'][i-8]; R(i*200,0,200,120,(22,104,98)); d.rectangle((i*200+8,8,i*200+191,30),fill=(240,246,244)); T(i*200+100,19,'Hanseo High School',14,(30,90,86)); T(i*200+100,76,t,58 if i<8 else 46,(255,255,255),B)
# 비상구
R(0,130,300,130,(18,140,84)); R(12,142,276,106,(238,250,242))
g=(18,140,84); d.rectangle((190,150,262,240),fill=g); d.ellipse((128,152,146,170),fill=g)
for a,b in [((132,172),(112,200)),((112,200),(134,216)),((134,216),(124,240)),((112,200),(92,214)),((92,214),(74,208)),((128,178),(152,192)),((152,192),(168,184)),((124,176),(100,180)),((100,180),(92,196))]: d.line((a,b),fill=g,width=11); d.ellipse((b[0]-5,b[1]-5,b[0]+5,b[1]+5),fill=g)
# 시계
d.ellipse((320,130,450,260),fill=(24,26,30)); d.ellipse((330,140,440,250),fill=(248,248,246))
for i in range(12):
    a=i*math.pi/6; d.line((385+46*math.sin(a),195-46*math.cos(a),385+(36 if i%3 else 32)*math.sin(a),195-(36 if i%3 else 32)*math.cos(a)),fill=(30,30,30),width=5 if i%3==0 else 2)
for a,l,w in [(300,26,6),(60,40,4)]: a=math.radians(a); d.line((385,195,385+l*math.sin(a),195-l*math.cos(a)),fill=(20,20,20),width=w)
# 태극기 (3:2)
S=6; W,H=210*S,140*S; fl=Image.new('RGB',(W,H),(255,255,255)); q=ImageDraw.Draw(fl); r=H/4; ang=math.degrees(math.atan2(2,3))
t=Image.new('RGBA',(int(r*2)+2,)*2,(0,0,0,0)); u=ImageDraw.Draw(t); D=2*r; u.pieslice((0,0,D,D),180,360,fill=(205,46,58)); u.pieslice((0,0,D,D),0,180,fill=(0,71,160)); u.ellipse((0,r/2,r,r*1.5),fill=(205,46,58)); u.ellipse((r,r/2,2*r,r*1.5),fill=(0,71,160)); t=t.rotate(-ang,resample=Image.BICUBIC); fl.paste(t,(int(W/2-r),int(H/2-r)),t)
for (sx,sy),bars in {(-1,-1):[1,1,1],(1,1):[0,0,0],(1,-1):[0,1,0],(-1,1):[1,0,1]}.items():
    p=Image.new('RGBA',(int(r),int(r*.8)),(0,0,0,0)); k=ImageDraw.Draw(p); bh=r/6
    for j,s in enumerate(bars):
        y=r*.8/2-bh*1.75+j*bh*1.25
        if s: k.rectangle((0,y,r,y+bh),fill=(0,0,0))
        else: k.rectangle((0,y,r*11/24,y+bh),fill=(0,0,0)); k.rectangle((r*13/24,y,r,y+bh),fill=(0,0,0))
    # 괘는 중심을 향해 놓인다
    a=math.degrees(math.atan2(sy*2,sx*3)); p=p.rotate(-(a+90),expand=True,resample=Image.BICUBIC); c=r*2*(.5+.25)+r*.2; x=W/2+c*math.cos(math.radians(a)); y=H/2+c*math.sin(math.radians(a)); fl.paste(p,(int(x-p.width/2),int(y-p.height/2)),p)
im.paste(fl.resize((210,140),Image.LANCZOS),(470,130))
# 급훈
R(690,130,190,140,(96,70,44)); R(700,140,170,120,(250,250,246)); T(785,172,'급 훈',26,(30,30,30)); T(785,216,'함께 웃고 함께 자라자',15,(60,60,60))
# 점수판
R(900,130,260,100,(20,18,20),6); 
seg={'1':'bc','2':'abged','5':'afgcd','6':'afgedc'}
def dig(x,y,c):
    P={'a':(6,0,34,6),'b':(34,6,40,32),'c':(34,38,40,64),'d':(6,64,34,70),'e':(0,38,6,64),'f':(0,6,6,32),'g':(6,32,34,38)}
    for s in seg[c]: a=P[s]; d.rectangle((x+a[0],y+a[1],x+a[2],y+a[3]),fill=(255,52,40))
for x,c in [(925,'1'),(975,'2'),(1050,'5'),(1100,'6')]: dig(x,145,c)
for y in (165,190): d.rectangle((1028,y,1036,y+8),fill=(255,52,40))
# 알림판
R(1180,130,380,270,(150,152,150)); R(1190,140,360,250,(226,232,226))
for i in range(8):
    x=1204+(i%4)*86; y=152+(i//4)*118; c=[(255,255,255),(250,246,226),(222,236,250),(255,255,255)][i%4]; R(x,y,76,106,c); d.rectangle((x+8,y+10,x+66,y+18),fill=(60,110,170) if i%3 else (190,70,60))
    for j in range(7): d.line((x+8,y+30+j*10,x+random.randint(44,68),y+30+j*10),fill=(150,150,150),width=2)
# 포스터 셋
for i,(c,c2,t) in enumerate([((60,150,210),(250,220,80),'안전한\n학교'),((226,92,84),(255,240,220),'독서\n토론'),((38,60,110),(120,200,230),'과학\n탐구')]):
    x=1580+i*150; R(x,130,136,196,(255,255,255)); R(x+5,135,126,186,c); d.ellipse((x+30,220,x+106,296),fill=c2); d.multiline_text((x+68,178),t,font=f(28,B),fill=(255,255,255),anchor='mm',align='center',spacing=4)
# 칠판
c=Image.new('RGB',(1024,320),(32,86,66)); k=ImageDraw.Draw(c)
for _ in range(60):
    x,y=random.randint(-60,1000),random.randint(0,300); k.line((x,y,x+random.randint(80,260),y+random.randint(-30,30)),fill=(42,98,77),width=random.randint(8,30))
c=c.filter(ImageFilter.GaussianBlur(14)); k=ImageDraw.Draw(c)
for i,t in enumerate(['오늘의 할 일','1. 아침 독서','2. 과학 탐구 발표','3. 교실 정리']): k.text((830,40+i*46),t,font=f(26,'NotoSansCJK-Regular.ttc') if False else f(26),fill=(206,222,212))
k.text((26,30),'12월',font=f(30),fill=(216,228,220)); k.arc((60,170,210,290),180,360,fill=(200,216,206),width=3); k.line((50,230,230,230),fill=(200,216,206),width=3); k.line((135,130,135,290),fill=(200,216,206),width=3); k.text((222,238),'x',font=f(22),fill=(200,216,206))
im.paste(c,(0,420))
# 체육관 현수막
R(1040,420,1000,200,(250,250,248)); d.polygon([(260+1040,440),(780+1040,440),(740+1040,500),(230+1040,500)],fill=(255,222,70)); d.polygon([(1040+120,520),(1040+900,520),(1040+860,585),(1040+90,585)],fill=(255,232,120)); T(1540,470,'오늘의 안전한 움직임이,',46,(206,44,44),B); T(1540,552,'흔들리지 않는 내일의 에너지가 된다!',46,(206,44,44),B)
# 학교 이름 (체육관 벽)
R(1040,670,150,110,(30,84,170)); R(1160,650,60,60,(250,206,40)); R(1056,684,120,82,(30,84,170)); T(1116,726,'한서',54,(255,255,255),B); T(1240,680,'꿈을 키우는 학교',34,(60,52,46),a='lm'); d.text((1240,680),'꿈',font=f(34),fill=(214,60,44),anchor='lm'); T(1240,744,'한서고등학교',80,(48,42,38),B,'lm')
# 학교법인
for i,(cc,o) in enumerate([((226,178,50),0),((44,66,140),44)]):
    for j in range(3): x=1140+o+j*14; d.line([(x,960),(x,880-j*6),(x+34,850-j*6)],fill=cc,width=8)
T(1200,985,'1983',22,(70,60,50)); T(1200,1024,'학교법인 지산학원',40,(48,42,38),B)
# 현관 전광판
R(0,760,1000,300,(12,14,20)); T(500,800,'2026학년도 서울형 창의·지성·독서·토론교육 활성화',34,(255,255,255)); R(14,840,480,206,(246,250,255)); R(506,840,480,206,(246,250,255)); 
for x in (14,506): d.rounded_rectangle((x+8,848,x+471,1037),16,outline=(40,130,200),width=6)
T(254,896,'역지사지 공존형 토론수업 연계',26,(40,90,170)); T(254,936,'(헌법교육, 학생자치 활성화, 민주시민교육)',20,(40,90,170)); T(254,992,'2026 사회현안 프로젝트 선도학교',28,(20,20,30),B); T(746,900,'생각하는 힘을 키우는 학교',28,(40,90,170)); T(746,980,'독서와 토론',44,(20,20,30),B)
# 현관 유리의 파란 띠
R(0,1080,1024,96,(28,72,160)); T(200,1128,'한서고등학교',50,(255,255,255),B); T(520,1128,'Hanseo High School',27,(230,238,250)); T(840,1128,'한서고등학교',50,(255,255,255),B)
# 안내 문구
R(1040,1080,340,110,(38,120,190)); T(1210,1118,'올바른 마스크·손 씻기',26,(255,255,255)); T(1210,1156,'서로 배려하는 복도',24,(255,236,120))
# 액자 그림 둘
for i in range(2):
    x=1400+i*200; R(x,1080,190,150,(70,50,34)); R(x+12,1092,166,126,(244,240,228)); 
    for j in range(4): d.polygon([(x+12,1218),(x+12+j*30,1218-30-j*12),(x+80+j*26,1218-54+j*8),(x+178,1218-20-j*6),(x+178,1218)],fill=[(120,150,170),(96,136,126),(74,112,92),(52,84,70)][j] if i==0 else [(226,190,150),(214,150,110),(180,110,86),(120,74,64)][j])
# 여닫이 문패
R(1800,1080,200,70,(240,240,236),6); T(1900,1115,'출입구',36,(40,60,80),B)
im.save('maps/hanseo/inside.webp',quality=86,exact=True)
