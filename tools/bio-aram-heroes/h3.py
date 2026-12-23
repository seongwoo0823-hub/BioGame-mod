from toonhead import *
from h1 import FE
def ystaff(h,x,L0,L1,col,ball=None,r=.13):
    L,Dh,Th,N=h.grip(x);w=h.bw('ha'+x);h.cord([L(0,-L0),L(0,-L0/3),L(0,L1/3),L(0,L1)],w,r,col,'metal',m=8);return L,Dh,Th,N,w
def bcell():
    b=Body(FE(),head=1.36,leg=1.08,hand=1.25,foot=1.2);h=Toon('bcell',b,'#ffdcc2');j=h.j;h.head(jaw=.60);S=h.S
    T,TD,GD,WH,GL='#1fb5a6','#0b5f66','#f0b93a','#fbf4e2','#fff0a0'
    h.eye('#2fd6b4',tilt=.05,w=.20,h=.24,lid=.62,lash='#3a2417').brows('#c8892a',tilt=.02,y=.28,arch=.07).mouth('smile',lip='#e58a7c')
    wy=h.Y('hip',.55,'spine');ny=h.Y('neck')
    h.under(WH,.05)
    h.shell(np.minimum(h.F_torso(h.Y('spine',.2,'chest'),ny-.55,.12),9),.16,T,'cloth',3,rim=GD,rimr=.07)
    h.shell(np.minimum(np.minimum(h.F_torso(wy-.3,ny-.9,.0),.42-np.abs(h.x)+.12*(h.y-wy)),h.z-j['chest'][2]),.24,WH,'cloth',3,rim=GD,rimr=.05,cover=False)
    h.belt(wy,.75,GD,.18,'#fff3c4','metal');o=h.front(wy,0,.30);h.ball(o,(.36,.44,.2),h.bw('hip'),T,'shiny',16,10)
    # 긴 치마(앞트임) + 겹치마
    h.skirt(wy+.1,.45,1.2,3.1,.38,2*pi-.38,T,h.bw('hip'),h.bw('hip'),folds=11,fd=.09,cols=64,col2=TD,edge=GD,er=.09,cz=.05,zs=1.12)
    h.skirt(wy+.05,.7,1.12,2.7,-.5,.5,WH,h.bw('hip'),h.bw('hip'),folds=9,fd=.06,cols=14,edge=GD,er=.07,cz=.05,zs=1.1)
    h.skirt(wy+.15,wy-2.6,1.42,2.8,.75,2*pi-.75,TD,h.bw('hip'),h.bw('hip'),folds=9,fd=.05,cols=50,edge=GD,er=.08,cz=.05,zs=1.1,hem=lambda a:-.25*abs(np.cos(a*3)))
    # 넓은 소매
    for x,sg in(('L',1),('R',-1)):
        h.shell(h.F_arm(x,.15,1.75),.12,T,'cloth',3);a,e=j['la'+x],j['ha'+x];d=nz(e-a);u=nz(np.cross(d,[0,0,1]));u=u if u[1]>0 else -u;v=np.cross(d,u)
        rows=[[a+d*(1.0+t*(np.linalg.norm(e-a)-1.25))+(u*np.cos(p)*(1 if np.cos(p)>0 else 1+2.1*t*t)+v*np.sin(p))*(.55+.42*t) for p in np.linspace(0,2*pi,25)] for t in np.linspace(0,1,7)];h.sheet(rows,h.bw('lt'+x),T,col2=TD,edge=GD,er=.08)
        w=h.bw(('ua'+x,.55),('cl'+x,.45));h.dome(j['ua'+x]+np.array([sg*.12,.18,0]),(sg*.6,.8,0),(0,0,1),(.98,.95,.75),w,GD,ang=1.3,rim=WH,rimr=.07);h.yab(j['ua'+x]+np.array([sg*.55,.75,0]),(0,0,1),(sg*.6,.8,0),.62,w,GD,tips=GL)
    # 목장식
    h.lathe([(.95,-.42),(1.45,-.55),(1.25,-.15),(.86,.12),(.80,.05)],h.bw(('chest',.6),('neck',.4)),GD,'metal',o=(0,ny-.05,j['neck'][2]),seg=28);h.ball(h.front(ny-.72,0,.30),.26,h.bw('chest'),GL,'glow',12,8)
    # 금발 긴 머리
    hr,hl='#e0962c','#ffe08a';h.scalp(hr,front=.60,side=.05,nape=-.6)
    h.tuft([([(s*.05,1.2,1.08),(s*.35,.78,1.19),(s*.80,.35,1.18),(s*1.12,-.25,1.08)],[.18,.36,.32,.02]) for s in(-1,1)]+[([(s*.5,1.1,1.08),(s*.95,.65,1.17),(s*1.25,.05,1.16),(s*1.25,-.65,1.12)],[.22,.38,.32,.03]) for s in(-1,1)],hr,hl)
    for i in range(9):
        a=(i-4)/4;p0=S(pi+a*1.25,.35-.2*abs(a),1.05);h.lock([p0,p0+np.array([a*.55,-1.2,-.5]),p0+np.array([a*.85,-3.2,-.75]),p0+np.array([a*1.15,-5.2+.5*abs(a),-.35]),p0+np.array([a*1.3+.2*np.sin(i*2),-6.6+abs(a),-.75])],[.40,.62,.66,.5,.02],.4,hr,hl if i%2 else '#f6b850',n=14)
    # 항체 머리장식
    h.cord([S(a,.66-.30*abs(np.sin(a/2)),1.13) for a in np.linspace(0,2*pi,34,endpoint=False)],h.bw('head'),.11,GD,closed=True);h.yab(S(0,.68,1.20),(1,0,0),(0,1,.12),1.05,h.bw('head'),GD,tips=GL)
    for s in(-1,1):h.yab(S(s*.95,.55,1.18),nz((.35,0,-s*.9)),nz((s*.75,.8,-.1)),.62,h.bw('head'),GD,tips=GL)
    # 등 뒤 항체 후광
    c=np.array([0,h.Y('neck')+.7,j['chest'][2]-2.3]);R=2.75;h.lathe([(R,.09),(R+.12,0),(R,-.09),(R-.12,0),(R,.09)],h.bw('chest'),GD,'metal',o=c,d=(0,0,1),seg=48)
    for i in range(7):
        a=(i-3)*.62;d=np.array([np.sin(a),np.cos(a),0]);h.yab(c+d*(R+.55),(np.cos(a),-np.sin(a),0),d,1.0 if i%2 else .75,h.bw('chest'),GD,tips=GL)
    h.boots(1.5,TD,GD,trim=GD)
    L,Dh,Th,N,w=ystaff(h,'R',5.6,5.0,GD);h.yab(L(0,5.4),nz(Dh),Th,2.0,w,GD,tips=GL);h.ball(L(0,6.3),.46,w,T,'glow',16,10)
    for q in(-.6,.6,4.4,4.8,-5.4):h.ball(L(0,q),(.24,.24,.24),w,WH if abs(q)<1 else GD,'metal',12,7)
    h.skinmesh();p=Pose(h);p.rot('spine',(0,0,1),4).rot('chest',(0,0,1),-6).rot('head',(0,0,1),-6).rot('head',(0,1,0),8)
    p.aim('R','arm',(-.72,-.58,.32),(-.45,.35,.80),grip=(-.12,.99,.06),fd=(.2,0,1),curl=80);p.aim('L','arm',(.75,-.60,.25),(.62,.22,.75),grip=(-.4,.3,.85),fd=(.55,.35,.75),curl=22)
    p.aim('L','leg',(.14,-.98,.10),(.05,-.99,-.08));p.aim('R','leg',(-.12,-.98,.0),(-.06,-.99,-.12));p.foot={'L':rot((0,1,0),.2),'R':rot((0,1,0),-.3)}
    return h,p.ground()
def platelet():
    b=Body(mac('male','child'),head=1.42,hand=1.45,foot=1.55,leg=.88,scale=.74);h=Toon('platelet',b,'#ffd9b8');j=h.j;h.head(size=1.12,jaw=.80,cheek=.10,w=.92);S=h.S;u=h.u
    Y,OR,WH,BL,BR='#ffcf33','#f2802a','#fff6e4','#3f7fd0','#8a5a34'
    h.eye('#c06a1c',w=.21,h=.26,y=-.10,lash='#4a2614',ish=1.05).brows('#a8652a',y=.24,arch=.08,tilt=-.05,th=.06).mouth('open',y=-.52,w=.17)
    h.under(WH,.06);k=.74;wy=h.Y('hip',.5,'spine');ny=h.Y('neck')
    # 멜빵 바지
    h.pants(wy+.2,1.55,BL,.16);h.shell(np.minimum(np.minimum(h.F_torso(wy-.6,h.Y('chest',.75,'neck'),-.05),.85*k+.2-np.abs(h.x)),(h.z-j['chest'][2])*2),.18,BL,'cloth',3,rim='#f6d58a',rimr=.035,rimk='cloth',cover=False)
    for x,sg in(('L',1),('R',-1)):
        yy=h.Y('chest',.7,'neck');P=[h.front(yy,sg*.55,.16),h.front(ny-.25,sg*.62,.12),np.array([sg*.62,ny+.02,j['neck'][2]]),h.back(ny-.3,sg*.6,.12),h.back(wy+.3,sg*.35,.16)];h.cord(P,h.bw('chest'),.15,BL,'cloth',sq=.5,n=14);h.ball(P[0]+[0,0,.08],(.15,.15,.09),h.bw('chest'),Y,'metal',12,7)
        h.shell(h.F_leg(x,1.42,1.62),.24,'#8fc0ff','cloth',3,cover=False)
        h.shell(h.F_arm(x,.55,.80),.14,OR,'cloth',2,cover=False)
        h.shell(np.minimum(h.F_leg(x,.86,1.14),h.z-j['ll'+x][2]),.26,Y,'leather',4,rim=OR,rimr=.04,cover=False)
    f=h.front(h.Y('spine',.75,'chest'),0,.24);h.plate([(-.42,.28),(.42,.28),(.36,-.32),(-.36,-.32)],.10,h.bw('spine'),'#5f9be6','cloth',o=f,bev=.05);h.plate([(np.sin(a)*(.26 if i%2 else .13),np.cos(a)*(.26 if i%2 else .13)) for i,a in enumerate(np.linspace(0,2*pi,16,endpoint=False))],.08,h.bw('spine'),Y,'metal',o=f+[0,-.02,.08])
    # 스카프
    h.lathe([(.62,-.32),(.92,-.2),(.95,.08),(.72,.24),(.6,.2)],h.bw(('chest',.6),('neck',.4)),OR,'cloth',o=(0,ny+.02,j['neck'][2]),seg=22)
    for s in(-1,1):h.lock([np.array([0,ny-.1,j['neck'][2]+.85]),np.array([s*.25,ny-.45,j['neck'][2]+1.05]),np.array([s*.42,ny-.95,j['neck'][2]+1.0])],[.12,.24,.10],.4,OR,'#ffae5a',k='cloth',w=h.bw('chest'))
    # 머리: 짧은 단발 + 앞머리
    hr,hl='#b8621e','#ffb45a';h.scalp(hr,front=.50,side=.0,nape=-.55)
    h.tuft([([(a,.95,1.08),(a*1.1,.60,1.17),(a*1.15,.34,1.14),(a*1.1+.08,.16,1.09)],[.18,.26,.20,.02]) for a in(-.62,-.24,.12,.5)]+[([(s*.9,.8,1.08),(s*1.2,.3,1.17),(s*1.3,-.2,1.18),(s*1.1,-.62,1.10)],[.24,.36,.34,.04]) for s in(-1,1)]+[([(a,.6,1.08),(a,.0,1.18),(a,-.45,1.20),(a+.1,-.85,1.14)],[.3,.42,.38,.05]) for a in(1.9,2.5,3.14,3.8,4.4)],hr,hl)
    # 별 돌기 안전모
    R=[[S(a,e,1.24) for a in np.linspace(0,2*pi,37)] for e in np.linspace(pi/2-.02,.56,9)];h.sheet(R,h.bw('head'),Y,'shiny',th=.12);R=[[S(a,.60-.05*t+(.0),1.22+.24*t+(.18*t*max(0,np.cos(a)))) for a in np.linspace(0,2*pi,37)] for t in np.linspace(0,1,4)];h.sheet(R,h.bw('head'),OR,'shiny',th=.10)
    for i in range(7):
        a=i*2*pi/7+.2;d=fd(a,.95);h.horn([(S(a,.95,1.18),.36*u),(S(a,1.0,1.42),.24*u),(S(a,1.02,1.60),.15*u)],h.bw('head'),Y,'shiny',n=10,m=10)
    h.horn([(S(0,1.55,1.18),.38*u),(S(0,1.55,1.45),.24*u),(S(0,1.55,1.62),.15*u)],h.bw('head'),Y,'shiny',n=10,m=10)
    o=S(0,.74,1.30);h.plate([(-.09,.30),(.09,.30),(.09,.09),(.30,.09),(.30,-.09),(.09,-.09),(.09,-.30),(-.09,-.30),(-.09,-.09),(-.30,-.09),(-.30,.09),(-.09,.09)],.08,h.bw('head'),'#e23b3b','shiny',o=o,Yv=(0,.85,-.5),bev=.02)
    # 붕대 두루마리 배낭
    bk=h.back(h.Y('chest',.2,'neck'),0,.62);h.lathe([(.0,-1.25),(.42,-1.25),(.42,-1.15),(.78,-1.15),(.82,-1.05),(.82,1.05),(.78,1.15),(.42,1.15),(.42,1.25),(0,1.25)],h.bw('chest'),WH,'cloth',o=bk,d=(1,0,0),seg=24,cols=[OR,OR,OR,WH,WH,WH,WH,OR,OR,OR]);
    for q in(-.6,.0,.6):h.lathe([(.835,q-.05),(.84,q+.05)],h.bw('chest'),'#e6cfa6','cloth',o=bk,d=(1,0,0),seg=24)
    rows=[[bk+np.array([a*.55+.3*t,-.75-1.9*t+.12*np.sin(t*9),-.45-.9*t-.25*np.sin(t*7)]) for a in np.linspace(-1,1,5)] for t in np.linspace(0,1,12)];h.sheet(rows,h.bw(('chest',.6),('hip',.4)),WH,th=.06,edge='#e6cfa6',er=.03)
    h.belt(wy-.15,.34,BR,.24,Y)
    h.boots(1.62,OR,'#5a3420',fat=1.1,toe=Y,off=.10);h.gloves(1.78,BR,off=.08,cuff=Y)
    # 테이프 두루마리 망치
    L,Dh,Th,N,w=ystaff(h,'R',1.9,3.0,BR,r=.13);o=L(0,3.5);h.lathe([(.36,-.95),(1.05,-.95),(1.12,-.85),(1.12,.85),(1.05,.95),(.36,.95),(.36,-.95)],w,WH,'cloth',o=o,d=Dh,seg=28,cols=[OR,WH,WH,WH,WH,OR,OR])
    for q in(-.5,.5):h.lathe([(1.135,q-.13),(1.14,q+.13)],w,'#e23b3b','cloth',o=o,d=Dh,seg=28)
    h.lathe([(0,-1.05),(.40,-1.05),(.40,1.05),(0,1.05)],w,Y,'metal',o=o,d=Dh,seg=18);h.ball(L(0,-1.9),.2,w,Y,'metal',10,7)
    h.skinmesh();p=Pose(h);p.rot('chest',(0,0,1),5).rot('head',(0,0,1),8).rot('head',(1,0,0),-6)
    p.aim('R','arm',(-.80,-.30,.35),(-.15,.75,.50),grip=(-.42,.90,-.05),fd=(.2,.1,1),curl=80);p.aim('L','arm',(.85,-.15,.25),(.35,.92,.25),grip=(-.9,.3,.3),fd=(.1,.95,.2),curl=12)
    p.aim('L','leg',(.22,-.92,.30),(.08,-.98,-.15));p.aim('R','leg',(-.22,-.97,.02),(-.10,-.98,-.15));p.foot={'L':rot((0,1,0),.3),'R':rot((0,1,0),-.4)}
    return h,p.ground()
def neuron():
    b=Body({**mac('male',mus='min',wt='min')},head=1.34,hand=1.35,foot=1.25,sh=1.02,leg=1.12);h=Toon('neuron',b,'#e9d6ea');j=h.j;h.head(jaw=.60,w=.82,blush='#d9a0d8',blk=.35);S=h.S;u=h.u
    B,DB,EL,CR,PU,GD='#2b4fc0','#141f5c','#ffe94a','#f2ecdc','#8f7bff','#c9d4ff'
    h.eye('#ffd92e',w=.195,h=.22,lid=.58,tilt=.14,lash='#1c1a4a',wing=.09).brows('#35409a',tilt=.14,y=.25).mouth('smirk',y=-.50)
    h.under('#1b1f4a',.05);wy=h.Y('hip',.4,'spine');ny=h.Y('neck')
    # 코트: 몸판·긴 자락·높은 깃
    v=np.minimum(h.F_torso(wy-.25,ny-.1,.4),np.maximum(np.abs(h.x)-.18-.20*np.maximum(0,h.y-h.Y('chest',.0)),-(h.z-j['chest'][2])*3-.4));h.shell(v,.17,B,'cloth',3,rim=EL,rimr=.06,rimk='glow')
    h.skirt(wy+.05,1.3,1.25,2.75,.35,2*pi-.35,B,h.bw('hip'),h.bw('hip'),folds=8,fd=.07,cols=54,col2=DB,edge=EL,er=.07,cz=-.1,zs=.95,hem=lambda a:-.12*abs(np.sin(a*2.5))-.18*np.exp(-((a-.35)/.5)**2)-.18*np.exp(-((2*pi-.35-a)/.5)**2))
    A=np.linspace(.6,2*pi-.6,26);h.sheet([[(np.sin(a)*(1.0+.50*t),ny-.3+1.65*t*(1-.4*np.exp(-((a-.6)*(2*pi-.6-a))/.8)),j['neck'][2]-.05+np.cos(a)*(.95+.5*t)) for a in A] for t in np.linspace(0,1,6)],h.bw(('chest',.6),('neck',.4)),B,th=.12,col2=DB,edge=EL,er=.07)
    h.belt(wy,.5,DB,.24,GD);h.ball(h.front(wy,0,.36),(.34,.34,.18),h.bw('hip'),EL,'glow',14,9)
    # 가슴의 신경망 무늬
    f0=h.front(h.Y('chest',.35,'neck'),0,.24);h.ball(f0,(.34,.34,.2),h.bw('chest'),PU,'shiny',14,9);h.ball(f0+[0,0,.12],.16,h.bw('chest'),EL,'glow',10,6)
    for a in np.linspace(0,2*pi,7)[:-1]+.3:
        x,y=np.cos(a),np.sin(a);yy=h.Y('chest',.35,'neck');h.cord([h.front(yy+y*r_,x*r_+.12*np.sin(r_*6+a),.22) for r_ in(.25,.55,.85)],h.bw('chest'),.05,EL,'glow',m=5)
    for x,sg in(('L',1),('R',-1)):
        h.shell(h.F_arm(x,.12,1.62),.13,B,'cloth',3,rim=EL,rimr=.05,rimk='glow');h.gloves(1.60,DB) if x=='L' else None;w=h.bw(('ua'+x,.55),('cl'+x,.45))
        for q in range(2):h.dome(j['ua'+x]+np.array([sg*(.15+.4*q),.30-.42*q,0]),(sg*(.6+.2*q),.8-.2*q,0),(0,0,1),(1.05-.1*q,.95-.1*q,.75),w,CR,'shiny',ang=1.2,rim=GD,rimr=.06)
        a,e=j['la'+x],j['ha'+x]
        for q in(.30,.55,.80):c=a+(e-a)*q;h.lathe([(.42,-.24),(.56,-.17),(.58,0),(.56,.17),(.42,.24)],h.bw('lt'+x),CR,'shiny',o=c,d=e-a,seg=18)
        for q in(.42,.68):c=a+(e-a)*q;h.lathe([(.44,-.05),(.47,0),(.44,.05)],h.bw('lt'+x),EL,'glow',o=c,d=e-a,seg=16)
    # 가지돌기 머리카락(끝이 빛남)
    hr,hl='#4c52c8','#b9b4ff';h.scalp('#363c9e',front=.58,side=.05,nape=-.55);rng=np.random.RandomState(11);w=h.bw('head')
    h.tuft([([(a,.95,1.08),(a*1.1,.62,1.18),(a*1.2+.05,.36,1.16),(a*1.2+.18,.14,1.09)],[.18,.26,.18,.02]) for a in(-.7,-.3,.06,.42,.75)]+[([(s*1.0,.8,1.08),(s*1.25,.35,1.17),(s*1.35,-.1,1.15),(s*1.25,-.55,1.08)],[.24,.32,.26,.03]) for s in(-1,1)]+[([(a,.6,1.08),(a,.1,1.17),(a,-.3,1.15),(a,-.75,1.06)],[.3,.4,.34,.04]) for a in(1.9,2.5,3.14,3.8,4.4)],hr,hl)
    for i,(a,e,l) in enumerate(((0,1.25,2.6),(.75,1.0,2.4),(-.75,1.0,2.5),(1.5,.72,2.3),(-1.5,.72,2.3),(2.3,.95,2.7),(-2.3,.95,2.7),(pi,.75,2.6),(2.5,.25,2.0),(-2.5,.25,2.0))):
        d=nz(fd(a,e)+np.array([0,.25,-.35]));sd=nz(np.cross(d,[0,1,.3]));p0=S(a,e,.98);p1=p0+d*l*.42;p2=p1+d*l*.30+sd*.35*(1 if i%2 else -1);p3=p2+d*l*.35+np.array([0,.25,0]);h.horn([(p0,.34),(p1,.20),(p2,.13),(p3,.08)],w,hr,'hair',n=14,m=8,col2=hl)
        for bs,t,m_ in((p1,.9,-1),(p2,.7,1)):
            q=bs+d*t*.6+sd*t*.75*m_*(1 if i%2 else -1)+np.array([0,.15,0]);h.horn([(bs,.15),((bs+q)/2+d*.12,.10),(q,.06)],w,hl,'hair',n=8,m=7);h.ball(q,.135,w,EL,'glow',9,6)
        h.ball(p3,.16,w,EL,'glow',9,6)
    # 말이집 축삭 꼬리
    P=cr(np.array([h.back(wy-.1,0,.0),(0,wy-.9,-2.0),(1.2,1.7,-3.4),(3.2,1.3,-3.3),(4.6,2.5,-2.3),(4.9,4.6,-1.9)],float),46);wt=[h.bw('hip')]*46;h.cord(P,np.array(wt),.15,EL,'glow',m=8,n=46)
    for i in range(6):
        k0=2+i*7;q=P[k0:k0+6];r=.46-.03*i;h.loft([(*q[0],r*.45,r*.45,2),(*(q[0]*.7+q[1]*.3),r*.9,r*.9,2),(*q[2],r,r,2),(*q[3],r,r,2),(*(q[5]*.7+q[4]*.3),r*.9,r*.9,2),(*q[5],r*.45,r*.45,2)],h.bw('hip'),CR,'shiny',n=12,m=14)
    e=P[-1];
    for a in np.linspace(0,2*pi,6)[:-1]:q=e+np.array([np.cos(a)*.75,.75,np.sin(a)*.75]);h.horn([(e,.16),((e+q)/2+[0,.05,0],.11),(q,.08)],h.bw('hip'),PU,'shiny',n=8,m=7);h.ball(q,.2,h.bw('hip'),EL,'glow',10,6)
    h.boots(1.15,DB,'#0d1238',B,GD)
    # 손의 번개 구슬
    for x,r in(('L',.72),('R',.55)):
        L,Dh,Th,N=h.grip(x);w=h.bw('ha'+x);c=L(1.35,0,.3*0);h.ball(c,r*.55,w,'#fffce0','glow',14,9);h.ball(c,r,w,EL,'gel',18,12);rng=np.random.RandomState(4)
        for q in range(6):
            d=nz(rng.randn(3));s_=nz(np.cross(d,rng.randn(3)));Q=[c+d*r*.7,c+d*r*1.15+s_*.22,c+d*r*1.4-s_*.16,c+d*r*1.95+s_*.1];h.cord(Q,w,.055,'#fffbd0','glow',m=4,n=8)
    h.skinmesh();p=Pose(h);p.rot('spine',(0,0,1),-5).rot('chest',(0,0,1),8).rot('head',(0,0,1),-8).rot('chest',(0,1,0),8)
    p.aim('L','arm',(.80,-.45,.30),(.55,.62,.55),grip=(-.5,.2,.8),fd=(.35,.80,.45),curl=24);p.aim('R','arm',(-.72,-.66,.15),(-.55,-.10,.80),grip=(.2,.5,.8),fd=(-.4,.15,.9),curl=26)
    p.aim('L','leg',(.14,-.97,.18),(.05,-.99,-.12));p.aim('R','leg',(-.20,-.97,-.05),(-.10,-.97,-.20));p.foot={'L':rot((0,1,0),.2),'R':rot((0,1,0),-.45)}
    return h,p.ground()
