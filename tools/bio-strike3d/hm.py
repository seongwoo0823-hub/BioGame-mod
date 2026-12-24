# 바이오 스트라이크 연구원 6명: SD 사람 + 실험복 + 마스크. 무기는 게임에서 손에 붙임
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from toonhead import *
from h1 import FE
import sd
BASE=dict(head=1.50,size=1.0,ll=.54,ty=.68,at=1.05,lt=1.08,hand=1.18,foot=1.0,hang=.62,back=.8)
MASKC='#cfe6f2'
def new(id,body,skin,**q):
    sd.SD[id]={**BASE,**q};h=Toon(id,body,skin);h.head(jaw=.92,flat=.94);return h
def eyes(h,iris,brow,tilt=0.,lash='#2b1c1c',lid=.8,w=.165,H=.235,wing=.05,bt=.0,x=.37,y=-.02,by=.33):
    h.eye0(iris,x=x,y=y,w=w,h=H,lid=lid,tilt=tilt,lash=lash,wing=wing,lw=.06,bot=False)
    h.brows0(brow,y=by,x=x+.01,w=.17,th=.05,arch=.05,tilt=bt)
def scrubs(h,top,pants,shoe='#f4f6f8',sole='#8b98a6',neckv=.0):
    ny=h.Y('neck');wy=h.Y('hip',.30,'spine')
    h.shell(h.F_torso(wy-1.2,ny-.05,.9),.08,top,'cloth',2)
    h.pants(wy+.1,1.86,pants,.13,'cloth',3);h.boots(1.84,shoe,sole,off=.10,legc=pants,bk='cloth',fat=1.05)
def coat(h,col,length=.62,open_=.35,sleeve=1.93,trim=None,lapel=None,off=.24,shade=None,flare=1.0,btn='#8aa0b4',cuff=True,dbl=False):
    """앞이 트인 실험복. length: 엉덩이에서 무릎까지 비율, open_: 앞 트임 반폭"""
    j=h.j;ny=h.Y('neck');wy=h.Y('hip',.30,'spine');sh=shade or tuple(hx(col)*np.array([.86,.90,.95]))
    f=np.minimum(h.F_torso(wy-.10,ny+.12,sleeve),9)
    gap=np.maximum(np.abs(h.x)-(open_*.55+.10*np.clip(ny-h.y,0,9)*open_),-(h.z-j['chest'][2])*3-.2)
    h.shell(np.minimum(f,gap) if open_>0 else f,off,col,'cloth',4,rim=trim or sh,rimr=.055,rimk='cloth')
    # 아랫자락
    y1=wy-(wy-j['llL'][1])*length*1.25;m=(np.abs(h.y-wy)<.35)&(h.bodyw>.6);r0=(np.abs(h.x[m]).max()+off-.03);zc=(h.z[m].max()+h.z[m].min())/2;zs=((h.z[m].max()-h.z[m].min())/2+off+.10)/r0
    a0=np.arcsin(min(.95,(open_*.75+.12)/r0)) if open_>0 else .02
    h.skirt(wy+.34,y1,r0,r0*(1.04+.26*flare),a0,2*pi-a0,col,h.bw('hip'),h.bw('hip'),folds=7,fd=.045,cz=zc,zs=zs,rowsn=10,cols=44,edge=trim or sh,er=.05,th=.10,k='cloth')
    if cuff:
        for x in'LR':h.shell(h.F_arm(x,sleeve-.17,sleeve+.02),off+.08,trim or sh,'cloth',4,cover=False)
    # 깃
    L=hx(lapel) if lapel is not None else np.clip(hx(col)*1.0,0,1);zf=lambda x,y,o:h.front(y,x,0)[2]+o
    A=np.linspace(.62,2*pi-.62,24);h.sheet([[(np.sin(a)*(1.02+.34*u),ny-.12+.78*u-.55*u*u*(.6+.4*np.cos(a)),j['neck'][2]-.02+np.cos(a)*(.98+.36*u)) for a in A] for u in np.linspace(0,1.2,6)],h.bw(('chest',.8),('neck',.2)),L,'cloth',th=.10,edge=sh,er=.045)
    if open_>0:
        for sg in(1,-1):
            yb=h.Y('chest',.05,'neck');P=[(sg*(open_*.62),ny-.15),(sg*(open_*.62+.62),ny-.25),(sg*(open_*.62+.80),ny-.95),(sg*(open_*.62+.55),ny-1.05),(sg*(open_*.62+.62),ny-1.3),(sg*(open_*.55+.02),yb)]
            q=np.array([[p[0],p[1],0] for p in P]);c=q.mean(0);zz=np.array([zf(p[0],p[1],off+.10) for p in P])
            V=np.concatenate([np.c_[q[:,:2],zz+.05],np.c_[q[:,:2],zz-.10],[[c[0],c[1],zz.mean()+.10]]]);n=len(P);T=[]
            for i in range(n):k=(i+1)%n;T+=[(i,k,2*n),(i,n+i,n+k),(i,n+k,k)]
            h.add(V,T,h.bw(('chest',.8),('spine',.2)),L,'cloth')
    return dict(wy=wy,ny=ny,y1=y1,zf=zf,off=off,r0=r0)
def pocket(h,x,y,w,ht,col,off,edge,b='hip',tilt=0.):
    z=h.front(y,x,0)[2]+off;h.plate([(-w,-ht),(w,-ht),(w,ht),(-w,ht)],.10,h.bw(b),col,'cloth',o=(x,y,z),X=(1,tilt,-.25*np.sign(x)),bev=.10,flat=False);h.loft([(x-w,y+ht*.8,z+.06,.05,.05,2),(x+w,y+ht*.8,z+.06-.25*np.sign(x)*w*0,.05,.05,2)],h.bw(b),edge,'cloth',side=(0,1,0),n=4,m=6)
def badge(h,x,y,off,col='#3b82f6'):
    z=h.front(y,x,0)[2]+off;h.plate([(-.24,-.34),(.24,-.34),(.24,.34),(-.24,.34)],.07,h.bw('chest'),'#ffffff','shiny',o=(x,y,z),bev=.08,flat=False);h.plate([(-.24,-.09),(.24,-.09),(.24,.09),(-.24,.09)],.09,h.bw('chest'),col,'shiny',o=(x,y+.20,z+.01),bev=.02,flat=False);h.plate([(-.09,-.10),(.09,-.10),(.09,.10),(-.09,.10)],.09,h.bw('chest'),'#f0c8a8','shiny',o=(x-.08,y-.10,z+.01),bev=.02,flat=False)
def surgmask(h,col=MASKC,edge='#ffffff',top=-.20,bot=-1.0,w=.98,strap='#f4f8fa',puff=.07,folds=3,k='cloth'):
    """얼굴에 붙는 수술용 마스크(주름 3줄)"""
    R=[]
    for v in np.linspace(top,bot,13):
        t=(v-top)/(bot-top);ww=w*(1-.18*t*t);R.append([h.fp(u*ww,v+.10*np.exp(-(u/.22)**2)*(1-t)*1.0-.05*u*u*(1-t),puff*(1.0-.55*abs(u)**3)+.035*np.sin(t*pi*folds*2)*(1-abs(u)**4)*.6+.02) for u in np.linspace(-1,1,25)])
    h.sheet(R,h.bw('head'),col,k,th=.05,edge=edge,er=.045)
    for sg in(1,-1):
        for v0,v1 in((top-.06,.12),(bot*.80,-.30)):h.cord([h.fp(sg*w*(.97 if v0>-.5 else .84),v0,.02),h.fp(sg*1.25,(v0+v1)/2,.05),h.fp(sg*1.62,v1,.08)],h.bw('head'),.045,strap,'cloth',m=5,n=8)
def n95(h,col='#f7f7f4',valve='#e8505b',edge='#dfe4e6',strap='#f0c040'):
    """컵 모양 방진 마스크 + 배기 밸브"""
    c=h.fp(0,-.52,-.10);d=fd(0,-.42);h.dome(c,d,(0,1,.4),(1.42*h.u/1.55,1.30*h.u/1.55,.95*h.u/1.55*1.35),h.bw('head'),col,'cloth',ang=1.42,rim=edge,rimr=.07,th=.08)
    o=h.fp(.26,-.62,.50);dd=fd(.35,-.45);h.lathe([(.0,.16),(.24,.15),(.30,.08),(.32,-.10)],h.bw('head'),valve,'shiny',o=o,d=dd,seg=16);
    for sg in(1,-1):
        for v0,v1 in((-.28,.30),(-.72,-.25)):h.cord([h.fp(sg*.72,v0,.10),h.fp(sg*1.15,(v0+v1)/2,.06),h.fp(sg*1.7,v1,.13)],h.bw('head'),.06,strap,'cloth',m=5,n=8)
def respirator(h,col='#3b4148',fil='#ff5fa0',rim='#22262b'):
    """양쪽 정화통 달린 반면형 방독 마스크"""
    c=h.fp(0,-.50,-.08);h.dome(c,fd(0,-.42),(0,1,.4),(1.40*h.u/1.55,1.26*h.u/1.55,1.25*h.u/1.55),h.bw('head'),col,'leather',ang=1.42,rim=rim,rimr=.10,th=.10)
    for sg in(1,-1):
        o=h.fp(sg*.62,-.60,.22);d=nz(np.array([sg*.72,-.25,.62]));h.lathe([(.28,-.2),(.30,.10),(.62,.14),(.66,.22),(.66,.52),(.60,.60),(.0,.62)],h.bw('head'),fil,'shiny',o=o,d=d,seg=22,cols=[col,col,rim,'#e8edf2','#e8edf2',fil,fil])
    h.lathe([(.30,-.1),(.34,.12),(.26,.22),(0,.24)],h.bw('head'),'#cfd6dc','metal',o=h.fp(0,-.62,.62),d=fd(0,-.5),seg=16)
    for sg in(1,-1):
        for v0,v1 in((-.25,.35),(-.80,-.30)):h.cord([h.fp(sg*.80,v0,.10),h.fp(sg*1.2,(v0+v1)/2,.06),h.fp(sg*1.7,v1,.12)],h.bw('head'),.09,'#2b3036','leather',m=6,n=8,sq=.5)
def goggles(h,v=.62,frame='#ffffff',lens='#7fdcff',up=.10,strap='#5b6b7a',sc=1.,on=False):
    """보안경: 이마 위(on=False) 또는 눈에 쓴 상태"""
    for sg in(1,-1):
        o=h.fp(sg*.36,v,up);d=fd(sg*.30,v*.8);h.lathe([(.60*sc,-.22),(.66*sc,.02),(.62*sc,.20),(.50*sc,.22)],h.bw('head'),frame,'shiny',o=o,d=d,seg=24)
        h.lathe([(.52*sc,.14),(.34*sc,.21),(0,.24)],h.bw('head'),lens,'gel' if on else 'shiny',o=o,d=d,seg=24)
        if not on:h.ball(o+d*.24+np.array([-.18*sc,.18*sc,.0]),(.13,.10,.05),h.bw('head'),'#ffffff','glow',8,5)
    h.cord([h.S(a,v-.38*abs(np.sin(a/2))**1.5,1.105) for a in np.linspace(.62,2*pi-.62,26)],h.bw('head'),.14,strap,'leather',sq=.45)
def lens_glasses(h,frame='#2b2f3a',lens='#d8f1ff',x=.37,y=-.03,r=.30):
    for sg in(1,-1):
        P=[h.fp(sg*x+np.cos(a)*r*.98,y+np.sin(a)*r,.13) for a in np.linspace(0,2*pi,26,endpoint=False)];h.cord(P,h.bw('head'),.055,frame,'ink',closed=True,m=6)
        h.cord([h.fp(sg*(x+r*.95),y+.05,.13),h.fp(sg*1.0,y+.06,.12),h.fp(sg*1.5,y+.05,.06)],h.bw('head'),.05,frame,'ink',m=5,n=8)
    h.cord([h.fp(-x+r*.9,y+.04,.14),h.fp(0,y+.09,.17),h.fp(x-r*.9,y+.04,.14)],h.bw('head'),.05,frame,'ink',m=5,n=7)
def nitrile(h,col):h.gloves(1.86,col,.05,cuff=col,cw=.12,k='leather')
def fin_(h):h.fkw={};h.skinmesh()
def pose(h):
    p=Pose(h);p.rot('spine',(1,0,0),5).rot('chest',(0,1,0),-14).rot('head',(0,1,0),12)
    p.aim('R','arm',(-.35,-.85,-.05),(.15,.05,1),grip=(0,1,.1),curl=60);p.aim('L','arm',(.45,-.65,.55),(-.45,.25,.85),grip=(0,.6,.8),curl=60)
    p.aim('L','leg',(.14,-.95,.22),(.05,-1,-.12));p.aim('R','leg',(-.18,-.97,-.12),(-.08,-.98,-.22));p.foot={'L':rot((0,1,0),.15),'R':rot((0,1,0),-.35)};return p.ground()
# ------------------------------------------------ 여섯 명
def tai():
    b=Body(mac(),head=1.3,hand=1.25,foot=1.25,leg=1.02);h=new('tcell',b,'#f7cfa8');eyes(h,'#3a7bd8','#2a2320',tilt=.06,bt=.10)
    scrubs(h,'#3f86e0','#2f4b7c','#f4f7fa','#3f86e0');c=coat(h,'#f7f9fc',.70,.42,trim='#c9d6e4');nitrile(h,'#4aa3f0')
    pocket(h,-1.05,c['wy']-.95,.50,.48,'#f2f5f9',c['off']+.36,'#c9d6e4');pocket(h,1.05,c['wy']-.95,.50,.48,'#f2f5f9',c['off']+.36,'#c9d6e4');badge(h,.95,c['ny']-1.75,c['off']+.12,'#3b82f6')
    surgmask(h,'#8fcdf2','#e8f5fc')
    hair='#2c2a33';hl='#5b5a6e';h.scalp(hair,front=.52,side=.12,nape=-.42)
    h.tuft([([(.05,.62,1.08),(.12,.50,1.13),(.22,.40,1.12),(.34,.28,1.06)],[.16,.22,.18,.02]),([(-.05,.62,1.08),(-.14,.48,1.13),(-.28,.38,1.12),(-.42,.30,1.06)],[.16,.22,.18,.02]),([(.45,.62,1.08),(.55,.48,1.13),(.66,.36,1.12),(.78,.24,1.06)],[.16,.22,.18,.02]),([(-.45,.62,1.08),(-.55,.48,1.13),(-.68,.36,1.12),(-.80,.24,1.06)],[.16,.22,.18,.02]),
      ([(.6,1.1,1.08),(1.0,.82,1.22),(1.2,.45,1.18),(1.25,.05,1.09)],[.2,.36,.30,.04]),([(-.6,1.1,1.08),(-1.0,.80,1.22),(-1.2,.42,1.18),(-1.25,.02,1.09)],[.2,.36,.30,.04]),
      ([(2.2,1.0,1.08),(2.3,.6,1.22),(2.4,.1,1.2),(2.4,-.4,1.10)],[.25,.42,.36,.05]),([(-2.2,1.0,1.08),(-2.3,.6,1.22),(-2.4,.1,1.2),(-2.4,-.4,1.10)],[.25,.42,.36,.05]),([(3.14,1.1,1.08),(3.14,.6,1.24),(3.1,.1,1.2),(3.14,-.45,1.10)],[.25,.46,.40,.05]),
      ([(.3,1.35,1.06),(.6,1.25,1.32),(1.0,1.15,1.42),(1.3,1.05,1.36)],[.2,.30,.22,.02]),([(-.4,1.35,1.06),(-.8,1.2,1.30),(-1.2,1.1,1.38),(-1.6,1.0,1.32)],[.2,.30,.22,.02])],hair,hl)
    goggles(h,.70,'#ffffff','#6fd3ff',.20,sc=.80);fin_(h);return h,pose(h)
def bibi():
    b=Body(FE(),head=1.3,hand=1.2,foot=1.2,leg=1.0);h=new('bcell',b,'#fbd9c2',size=.95,sh=.82,at=1.0);eyes(h,'#d0508f','#7a3a86',tilt=.08,lash='#4a2050',w=.18,H=.25,wing=.10,bt=.02)
    scrubs(h,'#ff8fbd','#ffffff','#ff8fbd','#ffffff');c=coat(h,'#fff1f6',.34,.34,trim='#ff8fbd',lapel='#ffc2da',sleeve=1.55,flare=1.6);nitrile(h,'#c9a6ff')
    pocket(h,-1.0,c['wy']-.62,.44,.36,'#ffe3ee',c['off']+.34,'#ff8fbd');pocket(h,1.0,c['wy']-.62,.44,.36,'#ffe3ee',c['off']+.34,'#ff8fbd');badge(h,.85,c['ny']-1.70,c['off']+.12,'#ff5f9e')
    # 새부리형 마스크 + 하트
    surgmask(h,'#ffffff','#ffd0e2',puff=.13,folds=1,bot=-.98);h.dec((.44,-.62),.10,.09,'#ff5f9e',.17,2.)
    hair='#b06be0';hl='#ff9ad2';h.scalp(hair,front=.56,side=.10,nape=-.50);S_=h.S
    h.tuft([([(.3,1.2,1.08),(.10,.75,1.17),(-.12,.45,1.17),(-.40,.26,1.08)],[.2,.40,.36,.03]),([(.35,1.2,1.08),(.55,.75,1.17),(.70,.42,1.16),(.82,.12,1.08)],[.2,.36,.30,.03]),([(-.3,1.2,1.08),(-.62,.75,1.17),(-.80,.40,1.16),(-.92,.05,1.08)],[.2,.36,.30,.03]),([(.9,.9,1.08),(1.12,.5,1.17),(1.22,-.05,1.15),(1.15,-.62,1.12)],[.2,.30,.24,.03]),([(-.9,.9,1.08),(-1.12,.5,1.17),(-1.22,-.05,1.15),(-1.15,-.62,1.12)],[.2,.30,.24,.03])],hair,hl)
    for sg in(1,-1):   # 양갈래
        o=S_(sg*1.75,.50,1.14);h.ball(o,.34,h.bw('head'),'#7fe0d0','shiny',12,8);
        for i in range(4):
            a=(i-1.5)*.42;P=[o,o+np.array([sg*1.0,.45,-.1+a*.8]),o+np.array([sg*1.75,-.5,-.15+a*1.3]),o+np.array([sg*1.75,-1.9,-.1+a*1.1]),o+np.array([sg*1.35,-3.0,a*.7])];h.lock(P,[.22,.62,.70,.52,.03],.62,hair,hl if i%2 else '#d58af0',n=14)
    c0=S_(-.62,.92,1.16);   # 클로버 머리핀
    for q in range(4):a=q*pi/2+.4;h.ball(c0+np.array([np.cos(a)*.2,np.sin(a)*.2,.08]),(.19,.19,.09),h.bw('head'),'#7fe0d0','shiny',10,7)
    fin_(h);return h,pose(h)
def mac_():
    b=Body(mac(wt='max',mus='average'),head=1.22,hand=1.3,foot=1.35,leg=.96);fatten(b,1.22,b.j['spine'][1]-.2,2.2,1.30);split(b,.22);h=new('macro',b,'#e9b48a',size=1.12,soft=34,ll=.50,al=.70,at=.98,lt=.98,head=1.36,ty=.70,sh=1.0)
    eyes(h,'#4c8a3a','#3a3324',tilt=.0,lid=.62,bt=.16,H=.21)
    Y='#ffc83a';D='#3a4048';G='#4fae5c';j=h.j;ny=h.Y('neck');wy=h.Y('hip',.30,'spine')
    # 노란 방호복 위에 두꺼운 고무 앞치마
    h.shell(h.F_torso(wy-1.6,ny+.15,1.93),.20,Y,'cloth',4,rim='#e09a18',rimr=.07,rimk='cloth');h.pants(wy+.1,1.80,Y,.20,'cloth',4);h.boots(1.45,D,'#22262b',cuff='#565f69',trim=G,off=.14,fat=1.12);h.gloves(1.70,G,.09,cuff=G,trim='#2f7a3c',cw=.24)
    f=np.minimum(np.minimum(h.F_torso(wy-.9,ny-1.1,-.05),(h.z-j['chest'][2]+.15)*2),1.95-np.abs(h.x));h.shell(f,.36,'#f3f6f8','leather',5,rim=G,rimr=.09,rimk='cloth',cover=False)
    h.skirt(wy-.5,wy-2.9,2.18,2.75,-1.05,1.05,'#f3f6f8',h.bw('hip'),h.bw('hip'),folds=3,fd=.03,cz=j['hip'][2]+.15,zs=1.04,edge=G,er=.08,th=.13)
    for sg in(1,-1):h.cord([h.front(ny-1.15,sg*1.2,.42),h.front(ny-.45,sg*1.15,.36),np.array([sg*1.05,ny+.28,j['neck'][2]+.1]),h.back(ny-.6,sg*1.0,.32),h.back(wy+.3,sg*.3,.34)],h.bw('chest'),.15,G,'leather',sq=.5)
    h.belt(wy+.05,.34,G,.38);z=h.front(ny-2.1,0,.42);h.lathe([(0,.0),(.62,.02),(.66,-.08)],h.bw('chest'),'#ffcf2e','shiny',o=z+np.array([0,0,.08]),d=(0,.12,1),seg=3+21)
    for i in range(3):   # 생물 위험 표지
        a=pi/2+i*2*pi/3;h.cord([z+np.array([np.cos(a+t)*.0+np.cos(a)*.27+np.cos(t)*.20,np.sin(a)*.27+np.sin(t)*.20,.14]) for t in np.linspace(a+.6-0*pi,a+2*pi-.6,14)],h.bw('chest'),.055,'#2b2620','cloth',m=6)
    respirator(h,'#454d55','#5fd06a');hair='#4a3a2a';h.scalp(hair,front=.55,side=.20,nape=-.30,off=1.04)
    # 방호 모자
    h.scalp(Y,front=.42,side=.02,nape=-.75,off=1.12,k='cloth');h.cord([S for S in [h.S(a,np.interp(abs(a)/pi,[0,.18,.36,.52,.62,1],[.42,.40,.22,.02,-.35,-.75]),1.09) for a in np.linspace(-pi,pi,46,endpoint=False)]],h.bw('head'),.16,'#e09a18','cloth',closed=True)
    # 헤드랜턴
    o=h.S(0,.66,1.15);d=fd(0,.35);h.lathe([(.5,-.12),(.52,.18),(.40,.28)],h.bw('head'),D,'leather',o=o,d=d,seg=20);h.lathe([(.42,.24),(.25,.30),(0,.32)],h.bw('head'),'#fff6c8','glow',o=o,d=d,seg=20);h.cord([h.S(a,.62-.30*abs(np.sin(a/2))**1.5,1.14) for a in np.linspace(.2,2*pi-.2,30)],h.bw('head'),.13,D,'leather',sq=.5)
    # 등 산소통 두 개
    for sg in(1,-1):
        o=h.back(h.Y('chest',.0,'neck'),sg*.62,.55);h.lathe([(.0,-1.55),(.42,-1.45),(.55,-1.1),(.55,.75),(.40,1.1),(.18,1.2),(.18,1.4),(.26,1.42),(.26,1.55),(0,1.56)],h.bw('chest'),G,'metal',o=o,seg=18,cols=['#2f7a3c','#2f7a3c',G,G,'#f3f6f8','#f3f6f8',D,D,D,D])
    fin_(h);return h,pose(h)
def nana():
    b=Body(FE(),head=1.28,hand=1.18,foot=1.2,leg=1.06);h=new('nk',b,'#eab58c',size=.99,sh=.84,ll=.58);eyes(h,'#8a5cf0','#2a2140',tilt=.13,lash='#1e1830',lid=.70,w=.18,H=.23,wing=.13,bt=.16)
    D='#2b2740';P='#8b5cf6';L='#d9ccff';j=h.j;ny=h.Y('neck');wy=h.Y('hip',.30,'spine')
    h.shell(h.F_torso(wy-1.4,ny+.45,1.9),.07,D,'cloth',2);h.pants(wy+.1,1.86,D,.08,'cloth',2)
    h.boots(1.22,'#f1ecff','#8b5cf6',cuff=P,trim=L,off=.12)
    c=coat(h,'#ece6fb',.50,.62,trim=P,lapel=P,sleeve=.62,flare=1.25);h.gloves(1.35,P,.07,cuff=L,trim=P,cw=.16)
    # 가슴·허벅지 끈과 시험관 탄띠
    h.belt(wy+.0,.32,P,.30,trim=L);
    for i in range(5):
        a=-.9+i*.45;x=np.sin(a)*1.55;o=np.array([x,wy-.05,h.front(wy,x*.8,0)[2]+.42]);h.lathe([(0,-.42),(.13,-.36),(.15,.18),(.19,.20),(.19,.42),(0,.44)],h.bw('hip'),'#ffffff','shiny',o=o,seg=12,cols=['#ff8ad0','#ff8ad0','#ff8ad0','#eeeeff','#8b5cf6','#8b5cf6'])
    # 검은 스포츠 마스크(필터 두 줄)
    surgmask(h,'#33304a','#8b5cf6',puff=.10,folds=1,top=-.24)
    for sg in(1,-1):
        for q in range(3):h.stroke([(sg*(.42+q*.10),-.50),(sg*(.40+q*.10),-.80)],[.02,.02],P,.16,n=5)
    hair='#3a2b66';hl='#8f6df0';h.scalp(hair,front=.52,side=.05,nape=-.62)
    h.tuft([([(-.3,1.2,1.08),(-.05,.80,1.18),(.35,.50,1.18),(.75,.22,1.09)],[.2,.46,.42,.04]),([(-.4,1.2,1.08),(-.55,.75,1.18),(-.72,.42,1.17),(-.86,.12,1.09)],[.2,.34,.30,.04])],hair,hl)
    for a,l in((.98,-.78),(1.35,-.95),(1.75,-1.0),(2.2,-1.02),(2.7,-1.02),(3.14,-1.02),(-2.7,-1.02),(-2.2,-1.02),(-1.75,-1.0),(-1.35,-.95),(-.98,-.78)):h.tuft([([(a,1.0,1.08),(a,.45,1.19),(a,-.30,1.20),(a*.97,l,1.12)],[.25,.50,.50,.10])],hair,hl)
    goggles(h,.66,'#2b2740','#b28bff',.20,strap='#8b5cf6',sc=.72)
    fin_(h);return h,pose(h)
def den():
    b=Body(mac(),head=1.3,hand=1.25,foot=1.3,leg=1.0);h=new('dend',b,'#c98f63',size=1.02);eyes(h,'#b8741e','#7a3a12',tilt=.02,bt=.0,H=.24)
    K='#d9b26a';O='#ff8a2a';j=h.j
    scrubs(h,'#f2ead8','#6b5636','#8a4f1e','#3c2a18');c=coat(h,K,.60,.40,trim='#a87a34',lapel='#c2964a');h.gloves(1.88,'#f2ead8',.05,cuff=O,cw=.10)
    for sg in(1,-1):pocket(h,sg*1.05,c['wy']-.85,.52,.50,'#cfa558',c['off']+.36,'#a87a34');pocket(h,sg*.92,c['ny']-1.85,.36,.30,'#cfa558',c['off']+.10,'#a87a34','chest')
    h.belt(c['wy']+.02,.34,'#7a4a1e',.34,trim='#ffd27a')
    n95(h);hair='#e06a1a';hl='#ffb04a';h.scalp(hair,front=.54,side=.12,nape=-.45)
    rng=np.random.RandomState(4);R=[]
    for i in range(22):
        y=1-1.0*(i+.5)/22;a=i*2.4;e=np.arcsin(np.clip(y*1.0+.0,-1,1))
        if e<.45 and abs((a+pi)%(2*pi)-pi)<1.0:continue
        R.append(([(a,e+.12,1.05),(a+.16,e+.16,1.24),(a+.42,e+.02,1.32),(a+.52,e-.22,1.20)],[.26,.40,.34,.05]))
    h.tuft(R,hair,hl);h.tuft([([(q,.85,1.08),(q+.08,.68,1.22),(q+.20,.48,1.20),(q+.30,.34,1.09)],[.2,.30,.26,.03]) for q in(-.75,-.45,-.15,.15,.45)],hair,hl)
    # 헤드셋 + 안테나
    for sg in(1,-1):h.lathe([(.55,-.1),(.60,.18),(.42,.30),(0,.32)],h.bw('head'),'#39424c','leather',o=h.fp(sg*1.55,-.02,.02),d=(sg,0,0),seg=18,cols=['#39424c','#39424c',O,O])
    h.cord([h.S(sg_*1.57,e,1.16) for sg_,e in [(1,.15),(1,.6),(1,1.0),(1,1.4),(-1,1.4),(-1,1.0),(-1,.6),(-1,.15)]],h.bw('head'),.12,'#39424c','leather',n=24)
    # 등에 표본 가방 + 접이 안테나
    o=h.back(h.Y('chest',-.05,'neck'),0,.62);h.loft([(o[0],o[1]-1.35,o[2],1.0,.52,5),(o[0],o[1]+.95,o[2],1.05,.52,5),(o[0],o[1]+1.15,o[2],.9,.4,5)],h.bw('chest'),'#8a5a2a','leather',n=7,m=20);h.loft([(o[0],o[1]+.35,o[2]-.12,1.09,.52,5),(o[0],o[1]+1.22,o[2]-.05,1.0,.48,5)],h.bw('chest'),'#a8743a','leather',n=4,m=20)
    h.cord([o+np.array([.75,1.0,-.1]),o+np.array([.95,2.6,-.35]),o+np.array([1.1,4.0,-.55])],h.bw('chest'),.07,'#dfe6ec','metal');h.ball(o+np.array([1.1,4.0,-.55]),.20,h.bw('chest'),'#ff5a3c','glow',10,7)
    h.lathe([(0,-.9),(.32,-.85),(.36,.8),(0,.85)],h.bw('chest'),'#5fb8e8','cloth',o=o+np.array([0,1.45,0]),d=(1,0,0),seg=16)
    fin_(h);return h,pose(h)
def helix():
    b=Body(mac(),head=1.28,hand=1.22,foot=1.25,leg=1.06);h=new('helix',b,'#f6d3b4',size=1.05,ll=.58);eyes(h,'#3f9f9a','#aab4c2',tilt=.0,bt=.04,lid=.66,H=.22)
    scrubs(h,'#dfeaf4','#38445c','#3a2f2a','#1d1715');T='#22b8c8';j=h.j
    c=coat(h,'#ffffff',1.05,.38,trim=T,flare=1.15);nitrile(h,'#e8f0f6');badge(h,.95,c['ny']-1.75,c['off']+.12,T)
    z=c['ny']-.55;h.loft([(0,z,h.front(z,0,.22)[2],.20,.13,3),(0,z-.35,h.front(z-.35,0,.20)[2],.13,.08,3),(0,z-1.8,h.front(z-1.8,0,.20)[2],.30,.07,3),(0,z-2.2,h.front(z-2.1,0,.20)[2],.02,.05,3)],h.bw('chest'),T,'cloth',n=10)
    # 가슴 주머니의 펜과 어깨 이중나선 장식
    for i,cc in enumerate(('#ff5a5a','#3b82f6','#2b2f3a')):h.lathe([(0,-.3),(.05,-.3),(.05,.32),(0,.36)],h.bw('chest'),cc,'shiny',o=h.front(c['ny']-1.55,-.95+i*.15,c['off']+.16),seg=8)
    n95(h,'#ffffff','#22b8c8','#dff2f5','#e8f0f6');lens_glasses(h,'#2b3a4a')
    hair='#c9d2de';hl='#ffffff';h.scalp(hair,front=.60,side=.10,nape=-.55)
    h.tuft([([(-.42,.9,1.08),(-.10,1.0,1.24),(.35,.92,1.28),(.85,.60,1.20),(1.05,.25,1.09)],[.2,.46,.48,.38,.04]),([(-.40,.9,1.08),(-.62,.85,1.22),(-.95,.60,1.20),(-1.12,.20,1.09)],[.2,.40,.36,.04]),([(-.35,1.1,1.08),(.1,1.25,1.24),(.9,1.2,1.24),(1.5,.8,1.12)],[.2,.44,.44,.05])],hair,hl)
    for a in(1.35,1.8,2.3,2.8,-2.8,-2.3,-1.8,-1.35):h.tuft([([(a,1.0,1.08),(a,.45,1.20),(a,-.10,1.18),(a*.98,-.62,1.12)],[.25,.48,.44,.06])],hair,hl)
    fin_(h);return h,pose(h)
if __name__=='__main__':
    from fin import *
    for n in sys.argv[1].split(','):
        h,p=globals()[n]();reset();world((.55,.62,.72));m=paintmat(h);o,V,T,W=build(h,p,m);hs=float(h.tall)*.1;hd=B3((p.R['head']@(h.HC-h.j['head'])+p.p['head'])[None])[0];print(n,len(T),hs)
        for v in sys.argv[2]:
            if v in'fbs':a={'f':.42,'b':pi+.5,'s':-1.1}[v];cam((8*math.sin(a),-8*math.cos(a),hs*.62+.9),(0,0,hs*.52),165)
            else:cam((hd[0]+.7,hd[1]-3.2,hd[2]+.15),(hd[0],hd[1]+.1,hd[2]),110)
            render('p_%s_%s.png'%(n,v),560,680,8)
