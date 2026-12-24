from germ import *
def strep():
    b=Body(FE(),head=1.40,leg=1.05,hand=1.3,foot=1.3,scale=.98);h=Toon('strep',b,'#cdeeff');j=h.j;h.head(jaw=.9,earp=.12);S=h.S;u=h.u
    BL,NV,CY,GD,WH,CO='#2f7fd0','#1f3a78','#6fe3ff','#ffc94a','#f6fbff','#ff7a6b'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.6,'spine');ny=h.Y('neck');B3_=['#3f9ae8','#7fd6ff','#2f7fd0']
    # 무희 옷: 짧은 윗옷 + 넓은 바지
    h.shell(np.minimum(h.F_torso(h.Y('spine',.75,'chest'),ny-.40,.50),9),.15,NV,'cloth',3,rim=GD,rimr=.07);o=h.front(h.Y('chest',.35,'neck'),0,.25);h.ball(o,(.30,.30,.18),h.bw('chest'),CY,'glow',14,9);h.lathe([(.30,-.05),(.40,.05),(.30,.12)],h.bw('chest'),GD,'metal',o=o-[0,0,.05],d=(0,0,1),seg=20)
    h.pants(wy-.0,1.50,BL,.10)
    for x,sg in(('L',1),('R',-1)):   # 부푼 바지통
        A,K,F=j['ul'+x],j['ll'+x],j['ft'+x];W=np.array([h.bw(('hip',.4),('ul'+x,.6)),h.bw('ul'+x),h.bw(('ul'+x,.5),('ll'+x,.5)),h.bw('ll'+x),h.bw('ll'+x)]);q=[A*.9+K*.1,A*.4+K*.6,K*.9+F*.1,K*.45+F*.55,K*.18+F*.82]
        h.loft([(*(p+np.array([sg*.10,0,0])),r,r*1.02,2) for p,r in zip(q,(.92,1.12,1.18,1.08,.52))],W,BL,'cloth',side=(1,0,0),n=20,m=20,col2='#5fc2f2');h.lathe([(.50,-.18),(.62,0),(.50,.18)],h.bw('ll'+x),GD,'metal',o=K*.16+F*.84,d=K-F,seg=18)
    # 구슬 허리띠 두 줄 + 앞뒤 천
    for r0,dy,c in((1.42,.05,[GD,'#ffe39a']),(1.60,-.42,B3_)):beads(h,[(np.sin(a)*r0,wy+dy-.22*(1+np.cos(a*2))/2,-.05+np.cos(a)*r0*.88) for a in np.linspace(0,2*pi,24)],.20,h.bw('hip'),c,gap=1.9)
    h.skirt(wy-.2,wy-3.9,1.55,2.0,-.36,.36,NV,h.bw('hip'),h.bw('hip'),folds=4,fd=.04,cz=-.05,cols=10,col2=CO,edge=GD,er=.06);h.skirt(wy-.2,wy-4.6,1.5,2.4,pi-.62,pi+.62,NV,h.bw('hip'),h.bw('hip'),folds=6,fd=.06,cz=-.05,cols=16,col2=CO,edge=GD,er=.06)
    # 팔: 구슬 팔찌와 얇은 소매 천
    for x,sg in(('L',1),('R',-1)):
        a,b_=j['la'+x],j['ha'+x];d=nz(b_-a);e1,e2,_=frame(d)
        for t,c in((.42,CY),(.66,BL),(.90,GD)):
            o=a*(1-t)+b_*t;R=.50-.12*t
            h.lathe([(R-.06,-.13),(R+.07,-.10),(R+.13,0),(R+.07,.10),(R-.06,.13)],h.bw('lt'+x if t>.5 else 'la'+x),c,'shiny',o=o,d=d,seg=14)
        d=nz(j['la'+x]-j['ua'+x]);h.lathe([(.52,-.16),(.60,0),(.52,.16)],h.bw('ua'+x),GD,'metal',o=j['ua'+x]*.45+j['la'+x]*.55,d=d,seg=18)
    # 머리: 앞머리 + 구균 사슬 양갈래
    hr='#2c6fc4';h.scalp(hr,front=.60,side=.06,nape=-.6)
    h.tuft([([(a,.95,1.08),(a*1.1+.06,.60,1.18),(a*1.15+.10,.30,1.12)],[.24,.32,.03]) for a in(-.68,-.32,.04,.40,.74)]+[([(s*.92,.8,1.08),(s*1.25,.3,1.17),(s*1.32,-.2,1.14),(s*1.25,-.72,1.08)],[.24,.32,.24,.02]) for s in(-1,1)]+[([(a,.6,1.08),(a,.05,1.17),(a,-.4,1.14),(a,-.75,1.04)],[.32,.44,.36,.05]) for a in(1.95,2.55,3.14,3.73,4.33)],hr,'#6cc4f5')
    for s in(-1,1):
        p0=S(s*1.75,.72,1.12);out=nz(S(s*1.75,.72,2)-p0)
        h.lathe([(.34,-.12),(.50,.05),(.34,.22)],hw,GD,'metal',o=p0,d=out,seg=18)
        P=[p0+out*.55,p0+np.array([s*1.4,.70,-.2]),p0+np.array([s*2.4,-.1,-.3]),p0+np.array([s*2.75,-1.4,-.2]),p0+np.array([s*2.45,-2.8,-.3]),p0+np.array([s*2.5,-4.0,-.6]),p0+np.array([s*3.0,-4.9,-.9])]
        beads(h,P,[.56,.58,.56,.50,.43,.35,.26],hw,B3_)
    # 이마 구슬 줄
    beads(h,[S(a,.50-.20*np.cos(a*1.6),1.17) for a in np.linspace(-1.35,1.35,15)],.115,hw,[GD,'#ffe39a'],'metal');h.ball(S(0,.30,1.20),(.20,.26,.16),hw,CY,'glow',12,8)
    # 몸을 감도는 큰 사슬 고리
    P=[(np.sin(a)*2.95,wy-1.0+.55*np.sin(a+.5),-.15+np.cos(a)*2.55) for a in np.linspace(.62,2*pi-.62,40)];beads(h,P,[.28]+[.46]*8+[.28],h.bw('hip'),B3_+[GD])
    # 손에 든 사슬 추
    for x in'R':
        L,Dh,Th,N=h.grip(x);w=h.bw('ha'+x);h.cord([L(0,-.8),L(0,1.0)],w,.17,GD,'metal',m=8);beads(h,[L(0,1.2),L(.1,2.2),L(.55,3.2),L(1.3,3.9),L(2.2,4.0)],[.30,.36,.42,.50,.60],w,B3_,gap=1.9);o=L(3.35,3.75);h.ball(o,.78,w,CY,'shiny',18,12)
        for d in clump(9):h.lathe([(.16,0),(.11,.25),(0,.46)],w,GD,'metal',o=o+d*.74,d=d,seg=8)
    # 맨발 샌들
    for x in'LR':h.shell(h.w('ft'+x,'to'+x)-.5,.05,'#cdeeff','skin',1)
    h.boots(1.86,NV,'#142650',GD,GD,toe=BL,fat=.98)
    h.skinmesh();p=Pose(h);p.rot('hip',(0,0,1),4).rot('spine',(0,0,1),-8).rot('chest',(0,0,1),8).rot('head',(0,0,1),-7)
    p.aim('R','arm',(-.82,-.42,.30),(-.52,.60,.58),grip=(-.55,.80,.15),fd=(.3,0,1),curl=80);p.aim('L','arm',(.86,-.38,.24),(.62,.45,.55),grip=(-.5,.2,.8),fd=(.6,.55,.5),curl=18)
    p.aim('L','leg',(.20,-.96,.18),(.02,-.99,-.10));p.aim('R','leg',(-.22,-.93,.28),(.05,-.95,-.30));p.foot={'L':rot((0,1,0),.35),'R':rot((0,1,0),-.35)}
    return h,p.ground()
def salmonella():
    b=Body({**mac('male',mus='max',wt='min')},head=1.32,hand=1.45,foot=1.4,sh=1.04,leg=1.0,scale=.97);h=Toon('salmonella',b,'#ffcf9e');j=h.j;h.head(jaw=.92,earp=.22);S=h.S;u=h.u
    OR,BR,DK,EG,YK,ST='#f0702c','#a5452a','#33202a','#fff6e6','#ffb81f','#c3cad6'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.42,'spine');ny=h.Y('neck')
    h.under('#ffe9c8',.05)
    # 삐친 주황 머리
    hr='#d9481c';h.scalp(hr,front=.56,side=.08,nape=-.55)
    h.tuft([([(a,.75,1.08),(a*1.2,.42,1.20),(a*1.35+.05,.18,1.24)],[.24,.26,.02]) for a in(-.75,-.40,-.05,.32,.68)]+[([(s*1.05,.6,1.08),(s*1.35,.15,1.22),(s*1.55,-.25,1.35)],[.26,.28,.02]) for s in(-1,1)]+[([(a,.35,1.08),(a,-.1,1.25),(a,-.35,1.62)],[.34,.38,.02]) for a in(1.7,2.15,2.6,3.05,3.5,3.95,4.4)]+[([(a,-.15,1.05),(a,-.5,1.18),(a,-.75,1.42)],[.32,.32,.02]) for a in(2.0,2.55,3.1,3.65,4.2)],hr,'#ff9a45')
    # 깨진 달걀껍데기 모자 + 흘러내리는 노른자
    zig=lambda a:.12*(2*abs((a*2.2)%1-.5)*2-1)
    R=[]
    for e in np.linspace(0,1,10):
        R.append([S(a,pi/2-(pi/2-.66-zig(a/1.0))*e,1.24+.06*np.sin(pi*e))+np.array([0,.55*(1-e)**.7*u,-.10]) for a in np.linspace(0,2*pi,61)])
    h.sheet(R,hw,EG,'shiny',th=.13)
    for a,l,r in((-.62,.42,.15),(-.30,.26,.12),(.95,.48,.14),(2.4,.5,.16)):h.horn([(S(a,.80,1.27),r*u*1.3),(S(a,.80-l*.5,1.25),r*u),(S(a,.80-l,1.20),r*u*1.15)],hw,YK,'shiny',n=12,m=10)
    c=S(0,1.5,1.24)+np.array([.15,.50*u,.1]);h.ball(c,(.72*u,.22*u,.62*u),hw,YK,'shiny',16,9);
    # 도적 조끼·두 줄 가죽띠
    f=np.minimum(h.F_torso(wy+.0,ny-.05,.30),np.where(h.z>j['chest'][2],np.abs(h.x)-.26,9));h.shell(f,.18,BR,'leather',4,rim='#c98a3a',rimr=.06)
    P=[];W=[]
    for t in np.linspace(0,1,12):
        y=h.Y('chest',.95,'neck')-t*(h.Y('chest',.95,'neck')-wy-.1);x=-.95+1.95*t;P.append(h.front(y,x,.24));W.append(h.bw(('chest',1-t),('spine',t*.6),('hip',t*.4)))
    h.cord(P,np.array(W),.24,DK,'leather',sq=.45,m=8,n=20)
    for q in(2,5,8):   # 작은 포크들
        o=P[q]+np.array([0,0,.22]);w=W[q];h.cord([o+[0,-.62,0],o+[0,.15,0]],w,.06,ST)
        for d in(-.14,0,.14):h.cord([o+[d,.15,0],o+[d,.55,0]],w,.045,ST)
        h.cord([o+[-.16,.15,0],o+[.16,.15,0]],w,.05,ST)
    # 붉은 목도리
    h.lathe([(1.0,-.55),(1.48,-.35),(1.58,.05),(1.34,.42),(1.0,.48)],h.bw(('chest',.6),('neck',.4)),'#1fa08c','cloth',o=(0,ny+.02,j['neck'][2]),seg=26)
    for sg,l,q in((1,5.6,.4),(-1,4.6,1.7)):
        rows=[]
        for t in np.linspace(0,1,13):
            c=np.array([sg*(.3+1.0*t)+.4*np.sin(t*5+q)*t,ny+.1-2.0*t+.7*np.sin(t*6+q)*t,j['neck'][2]-1.15-l*.8*t]);wd=.36+.30*t;rows.append([c+np.array([a*wd,.14*np.cos(a*3+t*7),0]) for a in np.linspace(-1,1,6)])
        h.sheet(rows,h.bw('chest'),'#1fa08c',th=.07,col2='#0d5a56')
    # 어깨: 달걀껍데기 한 짝(왼쪽) + 가죽 띠
    w=h.bw(('uaL',.65),('clL',.35));h.dome(j['uaL']+np.array([.15,.12,0]),(.70,.72,0),(0,0,1),(1.10,1.02,.98),w,EG,'shiny',ang=1.2,wav=lambda p:.16*(2*abs((p*1.45)%1-.5)*2-1))
    for x,sg in(('L',1),('R',-1)):
        h.gloves(1.50,DK,cuff=BR,trim='#c98a3a');h.shell(h.F_arm(x,1.15,1.40),.13,'#a8583a','leather',3) if x=='R' else None
        h.shell(np.minimum(h.F_leg(x,.80,1.05),h.z-j['ll'+x][2]+.15),.24,BR,'leather',3,rim='#c98a3a',rimr=.05,cover=False)
    # 바지·띠·약탈 자루
    h.pants(wy,1.45,'#4a2c30',.12);h.belt(wy,.5,DK,.24);h.ball(h.front(wy,0,.38),(.32,.32,.16),h.bw('hip'),YK,'shiny',14,9)
    h.belt(wy-.45,.32,'#1fa08c',.30,k='cloth')
    o=np.array([-1.25,wy-.2,-1.35]);h.ball(o+[0,-.9,0],(1.0,1.05,.85),h.bw('hip'),'#c79a5e','cloth',18,12);h.lathe([(.55,-.1),(.30,.15),(.52,.55),(.45,.58),(.2,.2)],h.bw('hip'),'#c79a5e','cloth',o=o,seg=16);h.lathe([(.33,.04),(.40,.14),(.33,.24)],h.bw('hip'),OR,'cloth',o=o,seg=16)
    h.ball(o+[.15,.55,.1],(.30,.38,.30),h.bw('hip'),EG,'shiny',12,8);h.ball(o+[-.25,.45,-.1],(.28,.36,.28),h.bw('hip'),'#ffe2c4','shiny',12,8)
    # 편모 꼬리 셋
    bz=h.back(wy)[2]
    for dx,dy,ph in((.55,.35,0),(-.15,.55,2),(.95,.0,4)):flag(h,(dx*.5,wy+.1,bz-.1),(dx,dy,-.85),5.2,.42,.19,h.bw('hip'),'#a8401c','#ffb35e',turns=1.9,ph=ph)
    h.boots(1.32,BR,DK,OR,'#c98a3a',fat=1.0)
    # 거대 포크
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-4.2),L(0,2.8)],w,.17,BR,'leather',m=8)
    for q in(-1.2,-.4,.4,1.2):h.lathe([(.19,-.10),(.24,0),(.19,.10)],w,OR,'cloth',o=L(0,q),d=Th,seg=12)
    h.ball(L(0,-4.3),.30,w,YK,'shiny',12,8);h.lathe([(.18,2.5),(.34,2.75),(.28,3.1),(.20,3.3)],w,YK,'metal',o=L(0,0),d=Th,seg=14)
    h.loft([(*L(-1.02,4.45),.20,.15,3),(*L(-.80,3.75),.24,.16,3),(*L(0,3.35),.34,.20,3),(*L(.80,3.75),.24,.16,3),(*L(1.02,4.45),.20,.15,3)],w,ST,'metal',side=Th,n=15)
    for d in(-1.02,-.34,.34,1.02):b0=4.3 if abs(d)>.5 else 3.5;h.plate([(-.17,0),(.17,0),(.17,6.1-b0),(0,7.0-b0),(-.17,6.1-b0)],.26,w,'#e4e9f2','metal',o=L(d,b0),X=Dh,Yv=Th,bev=.10,edge='#ffffff')
    h.skinmesh();p=Pose(h);p.rot('hip',(1,0,0),6).rot('spine',(1,0,0),12).rot('chest',(0,1,0),18).rot('head',(1,0,0),-16).rot('head',(0,1,0),-14).rot('head',(0,0,1),5)
    p.aim('R','arm',(-.88,-.42,.20),(-.60,.10,.76),grip=(-.38,.90,.20),fd=(.3,-.2,1),curl=80);p.aim('L','arm',(.82,-.50,-.20),(.60,-.35,.50),grip=(.3,.3,.8),fd=(.4,-.5,.7),curl=50)
    p.aim('L','leg',(.42,-.80,.48),(.10,-.94,-.32));p.aim('R','leg',(-.38,-.90,-.05),(-.20,-.84,-.48));p.foot={'L':rot((0,1,0),.3),'R':rot((0,1,0),-.55)@rot((1,0,0),.3)}
    return h,p.ground()
def tb():
    b=Body({**mac('male',mus='max',wt='max')},head=1.24,hand=1.72,foot=1.75,sh=1.72,leg=.84,scale=1.08)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.4);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.45,1.6,1.4]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.25);thick(b,['ll'+x],'ll'+x,'ft'+x,1.35)
    split(b);h=Toon('tb',b,'#e7d3cf');j=h.j;h.head(size=1.03,jaw=1.1,w=.98,cheek=.1,ear=False);S=h.S;u=h.u
    IR,DK,RD,WX,BR,ST='#5a5560','#2c282f','#ff3b4b','#f3e2c0','#b98a4a','#8d8894'
    h.fkw=dict(ex=.38,ey=-.10,my=-.38,mw=.46,r=.060);h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.45,'spine');ny=h.Y('neck')
    # 투구: 성탑 모양(위가 톱니)
    band(h,-pi,pi,.18,.36,1.16,BR,'metal',th=.16,m=48)
    h.sheet([[S(a,.30,1.14)*(1-t)+np.array([h.HC[0]+np.sin(a)*h.HR[0]*1.16,h.HC[1]+h.HR[1]*1.02,h.HC[2]+np.cos(a)*h.HR[2]*1.16])*t for a in np.linspace(0,2*pi,49)] for t in np.linspace(0,1,8)],hw,IR,'metal',th=.18)
    y0=h.HC[1]+h.HR[1]*1.02;rx,rz=h.HR[0]*1.16,h.HR[2]*1.16;h.lathe([(0,0),(rx*1.0,0),(rx*1.10,.06),(rx*1.13,.36*u),(rx*.98,.38*u),(rx*.92,.12*u),(0,.10*u)],hw,IR,'metal',o=(0,y0-.05,h.HC[2]),seg=36,cols=[IR,IR,ST,ST,DK,DK,DK])
    for i in range(8):
        a=i*2*pi/8+.39;o=np.array([np.sin(a)*rx*1.03,y0+.36*u,h.HC[2]+np.cos(a)*rx*1.03]);T_=np.array([np.cos(a),0,-np.sin(a)]);h.plate([(-.30*u,-.06),(.30*u,-.06),(.30*u,.52*u),(-.30*u,.52*u)],.36*u,hw,ST,'metal',o=o,X=T_,Yv=(0,1,0),bev=.10)
    h.cord([(np.sin(a)*rx*1.15,y0+.02,h.HC[2]+np.cos(a)*rx*1.15) for a in np.linspace(0,2*pi,32,endpoint=False)],hw,.12,BR,closed=True)
    for a in(-.55,0,.55,1.5,-1.5,2.5,-2.5,3.14):
        q0=np.array([np.sin(a)*rx*1.12,y0-.52*u,h.HC[2]+np.cos(a)*rz*1.13]);T_=np.array([np.cos(a),0,-np.sin(a)]);h.plate([(-.11*u,0),(.11*u,0),(.11*u,.30*u),(0,.42*u),(-.11*u,.30*u)],.12,hw,RD,'glow',o=q0,X=T_,Yv=(0,1,0),bev=.05)
    # 흘러내린 왁스
    rng=np.random.RandomState(8)
    def drip(o,l,r,w):h.horn([(np.array(o),r*1.15),(np.array(o)+[0,-l*.55,0],r*.75),(np.array(o)+[0,-l,0],r*1.05)],w,WX,'shiny',n=12,m=10)
    for a in(-1.15,-.85,1.0,1.9,2.8,3.6,-2.0):drip((np.sin(a)*rx*1.17,y0+.10,h.HC[2]+np.cos(a)*rx*1.17),rng.uniform(.5,1.05)*u,.13*u,hw)
    # 불꽃 심지
    o=np.array([0,y0+.12*u,h.HC[2]]);h.lathe([(.62*u,0),(.55*u,.35*u),(.40*u,.45*u),(0,.40*u)],hw,WX,'shiny',o=o,seg=22);h.lathe([(.05,-.1),(.26*u,.18*u),(.24*u,.42*u),(.10*u,.80*u),(0,1.08*u)],hw,'#ff7a3a','glow',o=o+[0,.42*u,0],seg=14,cols=['#ffe27a','#ffb13a','#ff6a3a',RD,RD])
    # 갑옷 몸통: 벽돌 판
    h.under('#4b4450',.06);h.shell(np.minimum(h.F_torso(wy+.1,ny-.1,.22),9),.26,IR,'metal',8,rim=BR,rimr=.10)
    yb=h.Y('spine',.9,'chest')
    for r_ in range(4):
        y=wy+.75+r_*.92
        for i in range(-2,3):
            x=(i+(.5 if r_%2 else 0))*1.02
            if abs(x)>1.95 or y>ny-.95:continue
            f=h.front(y,x,.22);h.plate([(-.44,-.36),(.44,-.36),(.44,.36),(-.44,.36)],.26,h.bw(('chest',.6),('spine',.4)) if r_>1 else h.bw(('spine',.7),('hip',.3)),ST if (i+r_)%2 else '#77727f','metal',o=f,X=nz(np.array([1,0,-x*.30])),Yv=(0,1,0),bev=.12)
    o=h.front(wy+2.1,0,.52);h.lathe([(.80,-.15),(.92,.05),(.80,.18)],h.bw('chest'),BR,'metal',o=o,d=(0,0,1),seg=26);h.ball(o,(.76,.76,.34),h.bw('chest'),RD,'glow',18,10)
    for q in(-.38,0,.38):h.cord([o+[q,-.72,.30],o+[q,.72,.30]],h.bw('chest'),.08,DK)
    # 어깨 성탑
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.6),('cl'+x,.4));n=nz(np.array([sg*.42,.90,0]));o=j['ua'+x]+np.array([sg*.40,.05,0]);X=nz(np.cross(n,[0,0,1]));
        h.lathe([(1.30,-.75),(1.42,-.55),(1.25,.55),(1.45,.72),(1.45,1.05),(1.22,1.06),(1.18,.80),(0,.78)],w,IR,'metal',o=o,d=n,seg=28,cols=[BR,IR,IR,ST,ST,DK,DK,DK])
        for i in range(6):
            a=i*2*pi/6;e=X*np.cos(a)+np.array([0,0,1])*np.sin(a);h.plate([(-.32,0),(.32,0),(.32,.52),(-.32,.52)],.36,w,ST,'metal',o=o+n*1.0+e*1.30,X=np.cross(n,e),Yv=n,bev=.10)
        h.lathe([(.80,0),(.72,.35),(.5,.42),(0,.38)],w,WX,'shiny',o=o+n*.78,d=n,seg=18);h.lathe([(.04,-.05),(.22,.18),(.20,.38),(0,.90)],w,'#ff7a3a','glow',o=o+n*1.18,d=(0,1,0),seg=12,cols=['#ffe27a','#ffb13a',RD,RD])
        for a in(-.9,.2,1.1):
            e=X*np.cos(a+pi*(sg<0)) *1.0+np.array([0,0,1])*np.sin(a+pi*(sg<0));
        for z_,l in((.75,.95),(1.15,.60),(-.6,.8)):drip(o+n*.85+np.array([sg*.95 if abs(z_)<1 else sg*.55,0,z_*1.15]),l,.17,w)
        # 팔·다리 갑옷
        a,b_=j['la'+x],j['ha'+x];d=nz(b_-a);h.lathe([(.90,-.95),(1.12,-.75),(1.0,.75),(1.18,.95),(.92,1.05)],h.bw('lt'+x),IR,'metal',o=a*.42+b_*.58,d=d,seg=22,cols=[BR,IR,IR,BR,BR])
        for q in(-.3,.3):h.lathe([(1.06,-.09),(1.13,0),(1.05,.09)],h.bw('lt'+x),ST,'metal',o=a*.42+b_*.58+d*q,d=d,seg=22)
        K,F=j['ll'+x],j['ft'+x];h.lathe([(.88,-1.35),(1.06,-1.2),(.98,.9),(1.12,1.12),(.90,1.2)],h.bw('ll'+x),IR,'metal',o=K*.45+F*.55,d=K-F,seg=22,cols=[BR,IR,IR,BR,BR]);h.dome(K+np.array([0,.1,.35]),(0,.15,1),(0,1,0),(.80,.72,.55),h.bw(('ll'+x,.6),('ul'+x,.4)),ST,'metal',ang=1.35,rim=BR,rimr=.07)
    h.gloves(1.70,'#38323c',tip=9);h.pants(wy,1.30,DK,.14)
    # 허리·앞 가리개
    h.shell(np.minimum(np.minimum(h.y-wy+.35,wy+.35-h.y),(h.bodyw-.5)*2),.40,'#4a2a2a','leather',8,rim=BR,rimr=.09,cover=False)
    for sx in(-1,0,1):
        f=h.front(wy-.3,sx*1.12,.42);h.plate([(-.52,.2),(.52,.2),(.52,-1.2),(0,-1.75),(-.52,-1.2)],.22,h.bw('hip') if sx==0 else h.bw(('hip',.5),('ulL' if sx>0 else 'ulR',.5)),'#a3202e' if sx==0 else ST,'metal',o=f,X=nz((1,0,-sx*.5)),bev=.08,rim=BR,rimr=.06)
    h.cape(ny-.2,1.2,1.7,3.2,'#7d1724',h.back(h.Y('chest',.8,'neck'))[2]-1.05,back=1.1,fd=.42,folds=4,m=48,col2='#3a0d16',edge=BR,tatter=.3)
    h.boots(1.62,DK,'#1b181d',None,None,toe=ST,fat=1.02)
    # 철퇴
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-2.0),L(0,4.2)],w,.24,'#4a2a2a','leather',m=8);h.ball(L(0,-2.1),.42,w,BR,'metal',12,8)
    for q in(1.2,2.6,3.9):h.lathe([(.27,-.13),(.36,0),(.27,.13)],w,BR,'metal',o=L(0,q),d=Th,seg=14)
    o=L(0,5.3);h.lathe([(.55,-1.15),(1.15,-1.0),(1.22,.70),(1.40,.90),(1.40,1.25),(1.15,1.25),(1.1,1.0),(0,1.0)],w,IR,'metal',o=o,d=Th,seg=24,cols=[BR,IR,IR,ST,ST,DK,DK,DK])
    for i in range(6):
        a=i*2*pi/6;e=Dh*np.cos(a)+N*np.sin(a);h.plate([(-.28,0),(.28,0),(.28,.48),(-.28,.48)],.32,w,ST,'metal',o=o+Th*1.2+e*1.26,X=np.cross(Th,e),Yv=Th,bev=.10);h.lathe([(.34,0),(.24,.30),(0,.85)],w,BR if i%2 else RD,'metal' if i%2 else 'glow',o=o+e*1.1-Th*.1,d=e,seg=10)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),6).rot('chest',(1,0,0),3).rot('head',(1,0,0),-6)
    p.aim('R','arm',(-.86,-.52,.18),(-.42,-.05,.88),grip=(-.18,.96,.18),fd=(.2,-.2,1),curl=84);p.aim('L','arm',(.88,-.56,.10),(.42,-.62,.62),grip=(-.2,.3,.9),fd=(.1,-.7,.6),curl=60)
    p.aim('L','leg',(.30,-.95,.14),(.08,-.99,-.06));p.aim('R','leg',(-.30,-.95,.06),(-.08,-.99,-.08));p.foot={'L':rot((0,1,0),.4),'R':rot((0,1,0),-.45)}
    return h,p.ground()
