from germ import *
def influenza():
    b=Body({**mac('male',mus='max',wt='min')},head=1.30,hand=1.35,foot=1.35,sh=1.08,leg=1.05)
    h=Toon('influenza',b,'#cfc0f7');j=h.j;h.head(jaw=.9,earp=.34);S=h.S;u=h.u
    DP,VI,IC,WH,ST,MG='#3d3080','#6a55c4','#7fe0ff','#eef4ff','#aeb8d8','#ff5fa8'
    h.eye('#000');wy=h.Y('hip',.42,'spine');ny=h.Y('neck');hw=h.bw('head')
    # 서리 낀 볼·코끝
    h.under('#1b1636',.05)
    # 짧게 민 옆머리 + 얼음 닭벼슬
    h.scalp('#4a3a96',front=.60,side=.12,nape=-.50,off=1.03)
    for i,(a,e,l,r) in enumerate(((0,.66,1.15,.22),(0,.95,1.75,.29),(0,1.25,2.25,.33),(0,1.55,2.45,.35),(pi,1.28,2.35,.34),(pi,.98,2.05,.32),(pi,.66,1.7,.30),(pi,.34,1.35,.26),(pi,.02,1.0,.22))):
        d=nz(fd(a,e)+np.array([0,.25,-.18]));shard(h,S(a,e,.98),d,l*u*1.25,r*u*1.25,hw,'#5b7bf0',IC)
        for s in(-1,1):shard(h,S(a+s*(.30 if a==0 else -.30)*max(.6,1-abs(e-1)*.3),e-.05,.98),nz(d+np.array([s*.42,0,0])),l*u*.72,r*u*.85,hw,'#4a55c8','#9ad0ff',seg=5)
    # 귀걸이
    c=h.fp(1.52,-.42,.10);h.cord([c+np.array([0,.0,0]),c+np.array([.16,-.10,0]),c+np.array([.16,-.32,0]),c+np.array([0,-.40,0]),c+np.array([-.10,-.2,0])],hw,.045,ST,closed=True);shard(h,c+np.array([.05,-.40,0]),(0,-1,0),.55,.13,hw,VI,IC)
    # 가죽 재킷(앞이 열림)
    f=np.minimum(h.F_torso(wy+.25,ny+.10,.98),np.where(h.z>j['chest'][2],np.abs(h.x)-.42,9));h.shell(f,.19,DP,'leather',4,rim=ST,rimr=.06)
    h.shell(np.minimum(h.F_torso(wy+.25,wy+.55,.0),np.where(h.z>j['chest'][2],np.abs(h.x)-.46,9)),.26,VI,'leather',4,cover=False)
    # 속옷의 눈송이
    o=h.front(h.Y('chest',.1,'neck'),0,.05)
    for i in range(3):
        a=i*pi/3+pi/6;d=np.array([np.cos(a),np.sin(a),0])*.36;h.cord([o-d,o+d],h.bw('chest'),.05,IC,'glow',n=3)
    # 털깃
    for i,a in enumerate(np.linspace(.42,2*pi-.42,15)):h.ball((np.sin(a)*1.38,ny-.05+.30*(1-np.cos(a))/2,j['neck'][2]-.05+np.cos(a)*1.25),(.42,.40,.42),h.bw(('chest',.75),('neck',.25)),'#d8e6ff' if i%2 else WH,'hair',10,7)
    # 어깨: 바이러스 겉면 — 삼각 돌기(HA)와 버섯 돌기(NA)
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.65),('cl'+x,.35));c=j['ua'+x]+np.array([sg*.12,.08,0]);h.dome(c,(sg*.62,.8,0),(0,0,1),(1.12,1.05,.86),w,VI,'metal',ang=1.25,rim=ST,rimr=.08)
        for q,(dx,dy,dz) in enumerate(((.62,.85,0),(.95,.35,.35),(.95,.35,-.45),(.30,.95,.55),(.30,.95,-.55))):
            d=nz(np.array([sg*dx,dy,dz]));p=c+d*np.array([.95,.90,1.02])*.86
            if q%2==0:h.lathe([(.17,0),(.13,.35),(.24,.62),(.20,.92),(0,1.12)],w,IC,'shiny',o=p,d=d,seg=3,flat=True,cols=[VI,VI,IC,IC,WH])
            else:spk(h,p,d,.72,.12,w,'#4a3a96',MG,bulb=1.9)
        # 팔꿈치 띠·장갑
        h.shell(h.F_arm(x,.80,.98),.27,VI,'leather',3,cover=False);h.gloves(1.42,'#1b1636',cuff=VI,trim=ST)
        for g_ in np.linspace(-.6,.6,3):h.lathe([(.13,0),(0,.36)],h.bw('lt'+x),ST,'metal',o=j['la'+x]*.35+j['ha'+x]*.65+np.array([sg*.50,.30,g_*.6]),d=(sg*.8,.6,g_*.4),seg=8)
    # 바지·띠·사슬
    h.pants(wy,1.45,'#3a3168',.12)
    for x in'LR':h.shell(np.minimum(h.F_leg(x,.80,1.06),h.z-j['ll'+x][2]+.15),.24,VI,'leather',3,rim=ST,rimr=.05,cover=False);h.shell(h.F_leg(x,.42,.52),.20,DP,'leather',2,cover=False)
    h.belt(wy,.50,'#120e26',.24);
    for i in range(12):
        a=i*2*pi/12;h.lathe([(.13,0),(.11,.10),(0,.20)],h.bw('hip'),ST,'metal',o=(np.sin(a)*1.42,wy,-.1+np.cos(a)*1.24),d=(np.sin(a),0,np.cos(a)),seg=8)
    h.cord([(1.2,wy-.1,.75),(1.55,wy-1.1,.7),(1.62,wy-1.5,0),(1.5,wy-1.0,-.8),(1.1,wy-.1,-1.05)],h.bw('hip'),.08,ST,m=6)
    h.boots(1.30,'#4a3a96','#120e26',VI,ST,toe=ST,fat=1.08)
    # 찢어진 목도리
    for sg,l,q in((1,6.6,0),(-1,5.6,1.4)):
        rows=[]
        for t in np.linspace(0,1,14):
            c=np.array([sg*(.45+1.5*t)+.4*np.sin(t*5+q)*t,ny+.15-2.2*t+.8*np.sin(t*6+q)*t,j['neck'][2]-1.25-l*.8*t]);wd=.38+.30*t;rows.append([c+np.array([a*wd,.16*np.cos(a*3+t*7)+(.35*np.sin(a*9) if t>.95 else 0),0]) for a in np.linspace(-1,1,7)])
        h.sheet(rows,h.bw('chest'),'#8fd8ff',th=.07,col2='#5b4ec0')
    # 얼음 쌍단검
    for x in'LR':
        L,Dh,Th,N=h.grip(x);w=h.bw('ha'+x);h.cord([L(0,-.9),L(0,.85)],w,.19,'#120e26','leather',m=8);shard(h,L(0,-.85),-Th,.6,.24,w,VI,IC,seg=5)
        h.loft([(*L(-.75,1.10),.10,.12,3),(*L(0,.90),.24,.24,3),(*L(.75,1.10),.10,.12,3)],w,ST,'metal',side=Th,n=7)
        h.plate([(-.42,0),(.42,0),(.62,1.0),(.40,2.6),(.10,4.4),(-.10,3.3),(-.34,2.9),(-.30,2.1),(-.60,1.5),(-.36,.9)],.30,w,'#a8ecff','shiny',o=L(0,1.0),X=Dh,Yv=Th,bev=.17,edge=WH);h.plate([(-.12,.2),(.12,.2),(.14,2.2),(.03,3.2),(-.10,2.0)],.34,w,'#5b7bf0','glow',o=L(0,1.0),X=Dh,Yv=Th,bev=.02)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),10).rot('chest',(0,1,0),-16).rot('head',(0,1,0),14).rot('head',(1,0,0),-8).rot('head',(0,0,1),-5)
    p.aim('R','arm',(-.82,-.52,.18),(-.45,.10,.88),grip=(-.62,.72,.30),fd=(.3,-.2,1),curl=80);p.aim('L','arm',(.84,-.52,.0),(.50,-.50,.62),grip=(.80,-.45,-.35),fd=(-.1,-.3,1),curl=80)
    p.aim('L','leg',(.40,-.84,.42),(.10,-.96,-.22));p.aim('R','leg',(-.36,-.92,-.02),(-.14,-.90,-.40));p.foot={'L':rot((0,1,0),.35),'R':rot((0,1,0),-.5)}
    return h,p.ground()
def corona():
    b=Body(FE(),head=1.40,leg=1.08,hand=1.25,foot=1.2,scale=1.02);h=Toon('corona',b,'#f9c3cf');j=h.j;h.head(jaw=.9);S=h.S;u=h.u
    CR,DK,GD,PK,WH='#b3224f','#5a1236','#f4bd45','#ff5e9c','#fff1ec'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.62,'spine');ny=h.Y('neck')
    # 드레스 몸판·소매
    h.pants(wy+.2,.7,CR,.03);h.shell(np.minimum(h.F_torso(wy-.6,ny-.42,.02),9),.12,CR,'cloth',3,rim=GD,rimr=.06);h.shell(np.minimum(np.minimum(h.F_torso(wy-.2,ny-.9,-.02),.62-np.abs(h.x)-.12*(h.y-wy)*-.3),h.z-j['chest'][2]),.18,WH,'cloth',3,rim=GD,rimr=.045,cover=False)
    for q in range(4):h.ball(h.front(wy+.35+q*.52,0,.22),.13,h.bw(('spine',.5),('chest',.5)),GD,'metal',10,6)
    h.belt(wy,.46,GD,.20,WH,k='metal');h.ball(h.front(wy,0,.32),(.34,.34,.2),h.bw('hip'),PK,'glow',14,9)
    W0,W1=h.bw('hip'),h.bw('hip')
    h.skirt(wy-.05,.35,1.36,3.15,-pi,pi*1.02,DK,W0,W1,folds=12,fd=.055,cz=-.1,zs=.92,cols=72,rowsn=12,pw=.8,col2='#8a1c48',edge=GD,er=.09)
    h.skirt(wy-.0,1.55,1.48,3.30,.42,2*pi-.42,CR,W0,W1,folds=10,fd=.06,cz=-.1,zs=.94,cols=64,rowsn=12,pw=.78,col2='#e0406e',edge=GD,er=.10,hem=lambda a:.10*np.cos(a*10))
    # 앞자락 돌기 무늬
    for r_,(yy,n) in enumerate(((2.3,5),(3.9,4))):
        for i in range(n):
            a=(i-(n-1)/2)*(.30 if r_ else .26);R=3.15*(1-.25*yy/6)+.0
    # 부푼 소매 + 왕관 돌기
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.7),('cl'+x,.3));d=nz(j['la'+x]-j['ua'+x]);c=j['ua'+x]+d*.42;h.ball(c,(.98,.92,.95),w,CR,'cloth',20,12,col2=DK)
        for q in((.55,.85,.1),(.95,.25,.45),(.9,.3,-.5),(.25,.75,.75),(.2,.75,-.8)):dd=nz(np.array(q)*[sg,1,1]);spk(h,c+dd*.86,dd,.62,.11,w,DK,PK)
        h.lathe([(.62,-.12),(.68,0),(.60,.14)],w,GD,'metal',o=c+d*.86,d=d,seg=18)
        h.paint(np.clip(h.F_arm(x,.62,9)*9,0,1),WH,1.);h.lathe([(.36,-.5),(.62,.2),(1.02,.85),(1.10,.98),(.94,1.0),(.56,.35),(.34,-.4)],h.bw('lt'+x),CR,'cloth',o=j['la'+x]*.35+j['ha'+x]*.65,d=j['la'+x]-j['ha'+x],seg=22,cols=[CR,CR,CR,GD,GD,DK,DK])
    h.cape(ny-.15,.5,1.75,3.6,DK,h.back(h.Y('chest',.8,'neck'))[2]-.45,back=2.1,fd=.42,folds=4,m=52,col2=CR,edge=GD)
    # 머리: 진홍 웨이브
    hr,h2='#8e1b46','#e2527e';h.scalp(hr,front=.60,side=.02,nape=-.6)
    h.tuft([([(s*.12,.86,1.08),(s*.50,.62,1.20),(s*.92,.22,1.18),(s*1.12,-.25,1.17),(s*1.16,-.62,1.10)],[.22,.36,.30,.20,.02]) for s in(-1,1)]+[([(a,.75,1.08),(a,.2,1.22),(a,-.35,1.25),(a*.99+.05,-.95,1.45),(a,-1.18,2.1),(a+.1,-1.25,2.9)],[.28,.44,.46,.42,.34,.03]) for a in(1.45,1.95,2.5,3.14,3.78,4.33,4.83)],hr,h2)
    # 왕관: 금테 + 스파이크 단백질
    rg=[S(a,.88,1.20) for a in np.linspace(0,2*pi,36,endpoint=False)];rl=[S(a,.70,1.20) for a in np.linspace(0,2*pi,36,endpoint=False)]
    h.sheet([[S(a,e,1.19+.02*(q==1)) for a in np.linspace(0,2*pi,41)] for q,e in enumerate((.92,.80,.68))],hw,GD,'metal',th=.12);h.cord(rg,hw,.085,'#ffe39a',closed=True);h.cord(rl,hw,.085,'#ffe39a',closed=True)
    for i in range(12):
        a=i*2*pi/12;big=i%2==0;d=nz(fd(a,.80)+np.array([0,.55 if big else .2,0]));spk(h,S(a,.90,1.20),d,(1.55 if big else 1.05)*u,.13*u,hw,GD if big else CR,PK if big else '#ff9dbd',bulb=2.3)
        if big:h.ball(S(a,.80,1.27),.13*u,hw,PK,'glow',10,6)
    # 귀걸이
    for sg in(1,-1):c=h.fp(sg*1.50,-.42,.12);h.ball(c,.10,hw,GD,'metal',8,6);h.ball(c-[0,.26,0],(.13,.20,.13),hw,PK,'glow',10,7)
    # 지휘봉
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-5.6),L(0,3.4)],w,.15,DK,'shiny',m=8)
    for q in(-5.6,-1.0,.9,3.2):h.ball(L(0,q),(.28,.22,.28),w,GD,'metal',12,8)
    o=L(0,4.9);h.ball(o,1.0,w,CR,'shiny',22,14,col2='#e8467a')
    for d in clump(18):spk(h,o+d*.93,d,.72,.12,w,GD,PK)
    h.lathe([(1.42,-.10),(1.52,0),(1.42,.10)],w,GD,'metal',o=o,d=Dh*.3+Th,seg=36) if 0 else None
    # 떠도는 새끼 바이러스
    for x,y,z,r,c in((2.9,2.0,.9,.46,CR),(3.3,4.0,-.8,.36,'#7a2f8c'),(-3.0,.7,.6,.34,'#7a2f8c')):
        o=np.array([x,wy+y,z]);h.ball(o,r,h.bw('hip'),c,'shiny',14,9)
        for d in clump(10):spk(h,o+d*r*.92,d,r*.75,r*.15,h.bw('hip'),GD,PK)
    h.boots(1.6,DK,'#3a0a22',GD,GD)
    h.skinmesh();p=Pose(h);p.rot('spine',(0,0,1),-4).rot('chest',(0,1,0),-8).rot('head',(0,0,1),-6).rot('head',(1,0,0),-4)
    p.aim('R','arm',(-.82,-.55,.22),(-.50,.20,.80),grip=(-.12,.98,.10),fd=(.2,0,1),curl=80);p.aim('L','arm',(.86,-.42,.28),(.60,.52,.58),grip=(-.5,.2,.8),fd=(.55,.55,.55),curl=18)
    p.aim('L','leg',(.06,-.99,.10),(0,-.99,-.05));p.aim('R','leg',(-.06,-.99,0),(0,-.99,-.1))
    return h,p.ground()
def ecoli():
    b=Body({**mac('male',mus='average',wt='min')},head=1.36,hand=1.45,foot=1.5,sh=1.0,leg=1.0,scale=.96);h=Toon('ecoli',b,'#c9eda4');j=h.j;h.head(jaw=.95,cheek=.08,earp=.1);S=h.S;u=h.u
    GR,DG,AC,YL,DK,ST='#5fae3c','#2f6a34','#c4ff4a','#ffd23c','#25332c','#a9b8ad'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.42,'spine');ny=h.Y('neck');h.under('#f1f7e4',.05)
    # 후드 점퍼
    f=np.minimum(h.F_torso(wy-.1,ny+.05,1.0),np.where(h.z>j['chest'][2],np.abs(h.x)-.30,9));h.shell(f,.19,GR,'cloth',4,rim=YL,rimr=.06)
    for x in'LR':h.shell(h.F_arm(x,.10,1.45),.19,GR,'cloth',3);h.shell(h.F_arm(x,.45,.62),.24,YL,'cloth',3,cover=False);h.shell(h.F_arm(x,1.35,1.52),.26,DG,'cloth',3,cover=False);h.gloves(1.60,DK,cuff=None,tip=9)
    h.lathe([(1.0,-.55),(1.50,-.35),(1.62,.05),(1.38,.42),(1.02,.46)],h.bw(('chest',.65),('neck',.35)),DG,'cloth',o=(0,ny+.02,j['neck'][2]-.12),seg=26)
    # 보호 조끼 표시(생물 위험 느낌의 세 고리)
    o=h.back(h.Y('chest',.2,'neck'),0,.2)
    # 머리: 짧은 섬모가 빽빽한 고슴도치 머리
    hr='#3f8f3a';h.scalp(hr,front=.58,side=.10,nape=-.45)
    rng=np.random.RandomState(3)
    for e,n,l in((1.42,5,.80),(1.12,10,.82),(.80,15,.72),(.45,17,.72),(.10,17,.70),(-.22,15,.62),(-.45,11,.5)):
        for i in range(n):
            a=2*pi*(i+.5*(int(e*10)%2))/n;f_=abs((a+pi)%(2*pi)-pi)/pi
            if e<np.interp(f_,[0,.18,.36,.52,.62,1],[.68,.66,.45,.2,0,-.6]):continue
            d=nz(fd(a,e)+np.array([.18*np.sin(i*2.1),.35,-.25]));p0=S(a,e,1.0);h.lock([p0,p0+d*l*u*.55,p0+d*l*u*1.15+np.array([0,.10,-.08])],[.17*u,.15*u,.012],.8,hr,'#a6e85a',n=7,m=6)
    # 큰 고글
    band(h,-pi,pi,.30,.47,1.10,DK,'leather',m=44)
    for sg in(1,-1):
        c=S(sg*.42,.46,1.14);d=nz(fd(sg*.36,.40));h.lathe([(.36*u,-.12),(.47*u,.05),(.45*u,.26),(.35*u,.30)],hw,YL,'metal',o=c,d=d,seg=22);h.lathe([(.36*u,.20),(.20*u,.29),(0,.32)],hw,AC,'shiny',o=c,d=d,seg=20,cols=['#7fd12e',AC,'#f2ffc0'])
    # 편모 다섯 가닥
    bz=h.back(h.Y('chest',.1,'neck'))[2]
    for i,(dx,dy,dz,l,ph) in enumerate(((.95,.55,-.75,7.0,0),(-.95,.65,-.70,7.2,1.2),(.45,1.0,-.75,7.4,2.2),(-.40,1.0,-.80,7.2,3.4),(1.0,-.05,-.75,6.2,4.4),(-1.0,-.02,-.75,6.2,5.3))):
        flag(h,(dx*.7,h.Y('chest',.0,'neck')+dy*.5,bz-.8),(dx,dy,dz),l,.52,.23,h.bw('chest'),DG,AC,turns=2.1,ph=ph)
    # 등의 캡슐 산성통
    for sg in(1,-1):
        o=np.array([sg*.62,h.Y('spine',.55,'chest'),bz-.75]);w=h.bw('chest');h.lathe([(0,-1.55),(.38,-1.45),(.56,-1.15),(.56,1.15),(.38,1.45),(0,1.55)],w,AC,'glow',o=o,seg=16)
        for q in(-1.0,0,1.0):h.lathe([(.60,-.13),(.64,0),(.60,.13)],w,ST,'metal',o=o+[0,q,0],seg=16)
        h.lathe([(.46,1.3),(.50,1.5),(.30,1.72),(.14,1.75),(.14,2.0),(0,2.0)],w,YL,'metal',o=o,seg=14)
    h.plate([(-1.15,-1.2),(1.15,-1.2),(1.15,1.2),(-1.15,1.2)],.24,h.bw('chest'),DK,'leather',o=(0,h.Y('spine',.55,'chest'),bz-.20),bev=.06)
    for sg in(1,-1):   # 멜빵
        P=[h.front(y,sg*x,.30) if fr else h.back(y,sg*x,.28) for y,x,fr in((h.Y('spine',.2,'chest'),1.05,1),(h.Y('chest',.1,'neck'),.95,1),(h.Y('chest',.75,'neck'),.95,1))]+[np.array([sg*.95,ny-.15,j['chest'][2]-.1]),h.back(h.Y('chest',.6,'neck'),sg*.85,.25)];h.cord(P,h.bw('chest'),.20,DK,'leather',sq=.45,m=8)
    # 반바지·운동화
    h.pants(wy,.86,DG,.20)
    for x,sg in(('L',1),('R',-1)):h.shell(h.F_leg(x,.70,.84),.27,YL,'cloth',3,cover=False);h.shell(h.F_leg(x,1.30,1.62),.14,'#f1f7e4','cloth',2)
    h.belt(wy,.44,DK,.27,None);h.plate([(-.36,-.28),(.36,-.28),(.36,.28),(-.36,.28)],.18,h.bw('hip'),YL,'metal',o=h.front(wy,0,.36),bev=.12)
    h.boots(1.62,'#f1f7e4',AC,YL,DG,toe=GR,fat=1.12)
    # 산성 분사총(오른손)
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');F=Th;U=-Dh if (-Dh)[1]>0 or 1 else Dh
    G=lambda f_,y,s=0:L(0,0)+F*f_+Dh*y+N*s
    h.cord([G(0,-.5),G(0,.6)],w,.24,DK,'leather',m=8)
    h.lathe([(0,-1.5),(.42,-1.45),(.62,-1.1),(.62,.9),(.50,1.2)],w,GR,'metal',o=G(0,1.05),d=F,seg=18,cols=[DG,DG,GR,GR,YL]);h.lathe([(.36,1.1),(.40,2.5),(.62,2.9),(.66,3.25),(.46,3.3),(.40,3.0),(0,2.9)],w,ST,'metal',o=G(0,1.05),d=F,seg=18,cols=[ST,ST,YL,YL,YL,AC,AC])
    h.lathe([(0,-.75),(.40,-.7),(.48,-.4),(.48,.4),(.40,.7),(0,.75)],w,AC,'glow',o=G(-.1,2.05),d=F,seg=16);
    for q in(-.4,.4):h.lathe([(.52,-.09),(.56,0),(.52,.09)],w,ST,'metal',o=G(q-.1,2.05),d=F,seg=16)
    for q in(1.5,1.9,2.3):h.lathe([(.42,-.07),(.50,0),(.42,.07)],w,DG,'metal',o=G(q,1.05),d=F,seg=16)
    h.ball(G(3.5,1.05),(.34,.34,.34),w,AC,'gel',14,9);h.ball(G(3.95,1.0),.20,w,AC,'glow',10,7)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),8).rot('chest',(0,1,0),12).rot('head',(0,1,0),-10).rot('head',(1,0,0),-6).rot('head',(0,0,1),6)
    p.aim('R','arm',(-.80,-.58,.15),(-.10,.05,.95),grip=(-.12,.10,.99),fd=(0,1,0) if 0 else (.1,-1,.1),curl=80);p.aim('L','arm',(.84,-.45,-.15),(.55,.30,.60),grip=(-.4,.3,.8),fd=(.3,.85,.35),curl=70)
    p.aim('L','leg',(.30,-.86,.42),(.08,-.96,-.25));p.aim('R','leg',(-.30,-.94,-.05),(-.10,-.88,-.46));p.foot={'L':rot((0,1,0),.3),'R':rot((0,1,0),-.45)@rot((1,0,0),.25)}
    return h,p.ground()
def staph():
    b=Body({**mac('male',mus='max',wt='max'),'torso/torso-vshape-incr':.7},head=1.18,hand=2.0,foot=1.65,sh=1.5,leg=.90,scale=1.06)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.35);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.3,1.4,1.2]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.15)
    split(b);h=Toon('staph',b,'#ffdf8a');j=h.j;h.head(size=1.05,jaw=1.08,w=.94,cheek=.09);h.scalp('#d9860f',front=.62,side=.12,nape=-.55);S=h.S;u=h.u
    GD,OR,MR,DK,CR,WH='#ffbf2e','#e58a12','#7d1f3f','#331420','#fff0c4','#fffdf4'
    h.fkw=dict(ex=.38,ey=-.02,my=-.32,mw=.48,r=.060);h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.45,'spine');ny=h.Y('neck');C3=[GD,'#ffd257',OR]
    h.paint(np.exp(-((h.y-h.Y('chest',.1,'neck'))/1.6)**2)*(h.N[:,2]>.2)*.8,'#fff0bd',.6)
    # 포도송이 머리(구균 덩어리)
    rng=np.random.RandomState(4)
    for e,n,r,k in((1.5,1,.50,1.30),(1.12,6,.47,1.28),(.72,9,.47,1.25),(.30,10,.47,1.20),(-.10,10,.46,1.15),(-.48,9,.42,1.10)):
        for i in range(n):
            a=2*pi*(i+(.5 if e in(.72,-.10) else 0))/n;f_=abs((a+pi)%(2*pi)-pi)/pi
            if e<np.interp(f_,[0,.2,.34,.5,.6,1],[.66,.62,.5,.22,-.1,-.7]):continue
            h.ball(S(a,e,k),r*u*rng.uniform(.95,1.12),hw,C3[(i+int(e*10))%3],'shiny',16,11)
    band(h,-pi,pi,.36,.56,1.10,MR,'cloth',m=44);
    for q,s in((0,.3),(1,-.25)):c=S(pi*.93,.45,1.16);h.lock([c,c+np.array([-.5,-.2-.3*q,-.6]),c+np.array([-1.0+s,-.9,-1.1]),c+np.array([-1.2+s,-1.8,-1.0])],[.12,.32,.36,.10],.18,MR,'#b23a5c',w=hw,k='cloth')
    # 조끼(털깃) 열린 가슴
    f=np.minimum(h.F_torso(wy+.1,ny+.0,.16),np.where(h.z>j['chest'][2],np.abs(h.x)-.95+.10*(h.y-wy),9));h.shell(f,.20,MR,'leather',4,rim=GD,rimr=.09)
    for i,a in enumerate(np.linspace(.55,2*pi-.55,17)):h.ball((np.sin(a)*2.05,ny+.02+.35*(1-np.cos(a))/2-.25*max(0,np.cos(a)),j['neck'][2]-.05+np.cos(a)*1.65),(.55,.50,.52),h.bw(('chest',.9),('neck',.1)),CR if i%2 else '#ffe39a','hair',10,7)
    # 굵은 금목걸이 + 포도 펜던트
    P=[h.front(h.Y('chest',.75,'neck')-1.55*np.sin(t*pi)**.8,x,.26) for t,x in zip(np.linspace(.05,.95,13),np.linspace(1.15,-1.15,13))];beads(h,P,.21,h.bw('chest'),[GD,'#ffe08a'],'metal',1.5)
    o=P[6]+np.array([0,-.55,.22]);
    for x_,y_ in((-.32,.22),(0,.26),(.32,.22),(-.17,-.05),(.17,-.05),(0,-.32)):h.ball(o+[x_,y_,.05],.23,h.bw('chest'),GD,'shiny',12,8)
    for sg in(-1,1):h.lock([o+[0,.4,.1],o+[sg*.3,.62,.12],o+[sg*.6,.55,.1]],[.05,.19,.02],.35,'#4f9a3c','#9be04a',w=h.bw('chest'),k='shiny',side=(0,1,0))
    # 어깨 구균 뭉치
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.65),('cl'+x,.35));c=j['ua'+x]+np.array([sg*.35,.35,0])
        for i,(dx,dy,dz,r) in enumerate(((.0,.55,0,.72),(.65,.25,.45,.60),(.65,.25,-.45,.60),(.05,.25,.85,.56),(.05,.25,-.85,.56),(1.05,-.30,0,.52),(.60,-.35,.75,.46),(.60,-.35,-.75,.46))):h.ball(c+np.array([sg*dx,dy,dz]),r,w,C3[i%3],'shiny',16,11)
        # 포도송이 주먹
        L,D_,T_,N=h.grip(x);w=h.bw('ha'+x);c=L(0,0)
        for i,d in enumerate(clump(15)):h.ball(c+d*.98*np.array([1,1,1]),.60,w,C3[i%3],'shiny',16,11)
        h.ball(c,1.05,w,OR,'shiny',14,9);d=nz(j['ha'+x]-j['la'+x]);o=j['ha'+x]*.80+j['la'+x]*.20;h.lathe([(.45,-.95),(.90,-.90),(.98,-.75),(.96,.2),(.80,.3)],h.bw('lt'+x),'#fffaf0','cloth',o=o,d=d,seg=22)
        for q in(-.62,-.05):h.lathe([(.98,-.10),(1.07,0),(.98,.10)],h.bw('lt'+x),GD,'metal',o=o+d*q,d=d,seg=22)
    # 바지·챔피언식 띠
    h.pants(wy,1.50,DK,.16)
    h.shell(np.minimum(np.minimum(h.y-wy+.35,wy+.35-h.y),(h.bodyw-.5)*2),.30,MR,'leather',6,rim=GD,rimr=.09,cover=False)
    f=h.front(wy,0,.42);h.lathe([(.80,-.1),(.86,.05),(.74,.16),(0,.20)],h.bw('hip'),GD,'metal',o=f,d=(0,0,1),seg=26)
    for x_,y_ in((-.26,.20),(.26,.20),(0,.22),(-.13,-.08),(.13,-.08),(0,-.34)):h.ball(f+[x_,y_,.22],.17,h.bw('hip'),'#ffe08a','shiny',10,7)
    h.boots(1.42,MR,'#1c0a12',GD,GD,toe=GD,fat=1.05)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),8).rot('chest',(0,1,0),-12).rot('head',(0,1,0),10).rot('head',(1,0,0),-6)
    p.aim('R','arm',(-.86,-.45,.25),(-.10,.42,.88),grip=(.1,.95,.2),fd=(.3,.1,1),curl=88);p.aim('L','arm',(.86,-.48,.25),(.42,-.15,.88),grip=(-.1,.95,.2),fd=(-.2,.1,1),curl=88)
    p.aim('L','leg',(.36,-.90,.26),(.12,-.98,-.16));p.aim('R','leg',(-.36,-.92,-.04),(-.14,-.96,-.22));p.foot={'L':rot((0,1,0),.35),'R':rot((0,1,0),-.5)}
    return h,p.ground()
