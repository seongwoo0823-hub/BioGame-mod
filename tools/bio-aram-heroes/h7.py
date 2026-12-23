from germ import *
def drill(h,o,d,l,r,w,c1,c2,turns=4.5,k='metal',n=26,seg=24):
    """나선 홈이 도는 송곳"""
    a,b,d=frame(d);V=[];T=[];C=[]
    for i in range(n+1):
        t=i/n;R=r*(1-t)**.85+.015
        for q in range(seg):
            v=2*pi*q/seg;s=.5+.5*np.cos(v-turns*2*pi*t);s=s**1.5;V.append(o+d*l*t+(a*np.cos(v)+b*np.sin(v))*R*(1+.24*s));C.append(hx(c1)*(1-s)+hx(c2)*s)
    for i in range(n):
        for q in range(seg):
            e=(q+1)%seg;A,B,D_,E=i*seg+q,i*seg+e,i*seg+seg+e,i*seg+seg+q;T+=[(A,B,D_),(A,D_,E)]
    V.append(o);C.append(hx(c1));T+=[(n*seg+seg,(q+1)%seg,q) for q in range(seg)];h.add(V,T,w,np.array(C),k)['rg']=1
def curl(h,P,r,w,c1,c2,turns=5,n=52,seg=16):
    """드릴 모양으로 말린 머리: 곡선 P, 굵기 r목록"""
    q=cr(np.array(P,float),n);rr=np.interp(np.linspace(0,1,n),np.linspace(0,1,len(r)),r);tn=np.gradient(q,axis=0);tn/=np.linalg.norm(tn,axis=1,keepdims=True);a=nz(np.cross(tn[0],[0,0,1]));V=[];T=[];C=[]
    for i in range(n):
        a=nz(a-tn[i]*(a@tn[i]));b=np.cross(tn[i],a);t=i/(n-1)
        for m in range(seg):
            v=2*pi*m/seg;s=.5+.5*np.cos(v-turns*2*pi*t);V.append(q[i]+(a*np.cos(v)+b*np.sin(v))*rr[i]*(.80+.42*s));C.append(hx(c1)*(1-s)+hx(c2)*s)
    for i in range(n-1):
        for m in range(seg):
            e=(m+1)%seg;A,B,D_,E=i*seg+m,i*seg+e,i*seg+seg+e,i*seg+seg+m;T+=[(A,B,D_),(A,D_,E)]
    V+=[q[0],q[-1]];C+=[hx(c1)]*2;z=n*seg;T+=[(z,(m+1)%seg,m) for m in range(seg)]+[(z+1,z-seg+m,z-seg+(m+1)%seg) for m in range(seg)];h.add(V,T,w,np.array(C),'hair')
def hpylori():
    b=Body({**FE(),UN%('female','young','max','average'):.6},head=1.38,leg=1.05,hand=1.45,foot=1.45,sh=1.05);h=Toon('hpylori',b,'#ffd3dc');j=h.j;h.head(jaw=.9);S=h.S;u=h.u
    PK,HP,DK,GD,WH,AC='#d9468f','#ff86c0','#4a1f3f','#ffc34d','#fff3f2','#c6ff5a'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.6,'spine');ny=h.Y('neck');h.under(DK,.05)
    # 전사 윗옷·짧은 치마·갑옷
    h.shell(np.minimum(h.F_torso(wy-.3,ny-.35,.28),9),.14,WH,'cloth',3,rim=GD,rimr=.06);h.shell(np.minimum(h.F_torso(h.Y('spine',.2,'chest'),h.Y('chest',.62,'neck'),.14),9),.26,PK,'metal',6,rim=GD,rimr=.08)
    o=h.front(h.Y('chest',.1,'neck'),0,.36);P=[o+np.array([np.cos(a)*.06*a,np.sin(a)*.06*a,.06]) for a in np.linspace(.6,3.0*pi,30)];h.cord(P,h.bw('chest'),.075,GD,n=36)
    h.belt(wy,.5,DK,.26,GD);h.ball(h.front(wy,0,.40),(.30,.30,.18),h.bw('hip'),AC,'glow',14,9)
    h.skirt(wy-.05,wy-2.7,1.32,2.75,-pi,pi*1.02,WH,h.bw('hip'),h.bw('hip'),folds=11,fd=.10,cz=-.08,zs=.92,cols=88,rowsn=8,col2='#ffc4dc',edge=PK,er=.08)
    for a0 in(.95,-.95,2.2,-2.2):h.skirt(wy+.02,wy-2.3,1.44,2.75,a0-.36,a0+.36,PK,h.bw('hip'),h.bw('hip'),folds=2,fd=.02,cz=-.08,zs=.92,cols=10,rowsn=6,edge=GD,er=.07,k='metal',hem=lambda a,a0=a0:.22*np.cos((a-a0)*4.2))
    # 어깨 나선 갑옷
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.65),('cl'+x,.35));o=j['ua'+x]+np.array([sg*.16,.08,0]);h.dome(o,(sg*.72,.70,0),(0,0,1),(1.02,.96,.82),w,PK,'metal',ang=1.25,rim=GD,rimr=.08);drill(h,o+nz(np.array([sg*.72,.70,0]))*.70,(sg*.80,.60,0),1.05,.42,w,HP,WH,turns=2.6,n=16,seg=18)
        h.gloves(1.05,DK,cuff=PK,trim=GD);h.shell(h.F_leg(x,.55,1.4),.10,DK,'cloth',2)
    # 머리: 드릴 양갈래
    hr='#ef5fa4';h2='#ffc1de';h.scalp(hr,front=.58,side=.05,nape=-.6)
    h.tuft([([(a,.95,1.08),(a*1.1-.06,.60,1.18),(a*1.15-.12,.30,1.12)],[.24,.33,.03]) for a in(-.74,-.36,.02,.40,.74)]+[([(s*.92,.8,1.08),(s*1.22,.3,1.17),(s*1.30,-.25,1.14),(s*1.22,-.66,1.08)],[.24,.30,.22,.02]) for s in(-1,1)]+[([(a,.6,1.08),(a,.05,1.16),(a,-.4,1.12),(a,-.72,1.03)],[.32,.44,.36,.05]) for a in(1.95,2.55,3.14,3.73,4.33)],hr,'#ff9cc9')
    for s in(-1,1):
        p0=S(s*1.72,.62,1.10);out=nz(S(s*1.72,.62,2)-p0);h.lathe([(.36,-.12),(.54,.05),(.36,.24)],hw,GD,'metal',o=p0,d=out,seg=18);h.ball(p0+out*.12+np.array([0,0,.52]),.17,hw,AC,'glow',10,7)
        curl(h,[p0+out*.2,p0+np.array([s*1.1,.35,-.1]),p0+np.array([s*1.85,-.7,-.1]),p0+np.array([s*2.0,-2.2,-.1]),p0+np.array([s*1.9,-3.7,-.25]),p0+np.array([s*1.8,-4.9,-.4])],[.42,.68,.76,.66,.40,.04],hw,hr,h2)
    # 뿔 송곳 하나(이마 관)
    band(h,-1.5,1.5,.46,.60,1.17,GD,'metal',th=.12);drill(h,S(0,.56,1.14),fd(0,.75),1.25*u,.24*u,hw,WH,HP,turns=3,n=16,seg=18)
    # 한쪽 끝에 몰린 편모 다발
    bz=h.back(wy)[2]
    for i,(dx,dy,ph) in enumerate(((.75,.40,0),(.25,.75,1.6),(-.30,.75,3.1),(-.80,.35,4.7))):flag(h,(dx*.4,wy+.1,bz-.1),(dx,dy,-.85),5.4,.40,.19,h.bw('hip'),'#b0327a','#ffb6d8',turns=1.8,ph=ph)
    h.boots(1.30,PK,DK,WH,GD,toe=GD,fat=1.05)
    # 거대한 드릴 창
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-3.6),L(0,1.4)],w,.19,DK,'leather',m=8);h.ball(L(0,-3.7),.34,w,GD,'metal',12,8)
    h.lathe([(.22,1.0),(.95,1.15),(1.32,1.45),(1.36,1.80),(1.18,1.95),(0,1.9)],w,GD,'metal',o=L(0,0),d=Th,seg=28,cols=[GD,PK,GD,GD,DK,DK]);drill(h,L(0,1.85),Th,5.4,1.10,w,'#d2d8e6',HP,turns=4.5,n=40,seg=28)
    for q in range(6):a=q*pi/3;h.ball(L(0,1.62)+(Dh*np.cos(a)+N*np.sin(a))*1.33,.15,w,AC,'glow',8,6)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),8).rot('chest',(0,1,0),14).rot('head',(0,1,0),-12).rot('head',(0,0,1),5).rot('head',(1,0,0),-6)
    p.aim('R','arm',(-.86,-.45,.18),(-.52,-.10,.82),grip=(-.55,.62,.56),fd=(.3,-.3,.9),curl=80);p.aim('L','arm',(.80,-.62,.0),(.10,-.55,.75),grip=(.2,.4,.8),fd=(-.6,-.5,.5),curl=60)
    p.aim('L','leg',(.30,-.90,.32),(.06,-.98,-.18));p.aim('R','leg',(-.32,-.94,-.02),(-.12,-.92,-.36));p.foot={'L':rot((0,1,0),.35),'R':rot((0,1,0),-.5)}
    return h,p.ground()
def noro():
    b=Body({**mac('male',mus='max',wt='average'),'torso/torso-vshape-incr':1.},head=1.22,hand=1.9,foot=1.7,sh=1.60,leg=.88,scale=1.07)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.3);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.35,1.5,1.3]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.2);thick(b,['ll'+x],'ll'+x,'ft'+x,1.25)
    split(b);h=Toon('noro',b,'#a9e6e4');j=h.j;h.head(size=1.03,jaw=1.04,w=.94,cheek=.06,ear=False);S=h.S;u=h.u
    TL,DK,CY,WH,SV,DP='#2f8f9a','#164048','#4ff0ff','#eaffff','#b9d7de','#1f6a86'
    h.fkw=dict(ex=.38,ey=-.04,my=-.33,mw=.46,r=.060);h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.45,'spine');ny=h.Y('neck')
    h.under(DK,.06)
    def cry(p,d,l,r,w,a=0):shard(h,np.array(p),d,l,r,w,[TL,DP,'#38b4c4'][a%3],CY,seg=6)
    # 머리: 수정 왕관 머리카락
    h.scalp(DP,front=.60,side=.10,nape=-.55,off=1.04)
    for i,(a,e,l,r) in enumerate(((0,.72,.95,.27),(.55,.72,.80,.25),(-.55,.72,.80,.25),(0,1.15,1.45,.36),(.95,1.05,1.20,.32),(-.95,1.05,1.20,.32),(1.15,.55,.85,.28),(-1.15,.55,.85,.28),(pi,1.2,1.35,.36),(2.2,.85,1.15,.32),(-2.2,.85,1.15,.32),(pi,.65,1.05,.33),(1.9,.35,.85,.28),(-1.9,.35,.85,.28),(2.6,.25,.85,.30),(-2.6,.25,.85,.30),(pi,.0,.75,.28),(2.3,-.15,.65,.25),(-2.3,-.15,.65,.25))):
        cry(S(a,e,.95),nz(fd(a,e)+np.array([0,.35,-.15])),l*u*1.35,r*u*1.45,hw,i)
    # 이마의 정이십면체
    o=S(0,.52,1.22);ico(h,o,.42*u,hw,CY,'glow',var=.10);band(h,-1.5,1.5,.42,.58,1.12,SV,'metal',th=.12)
    # 몸통: 각진 수정 갑옷
    h.shell(np.minimum(h.F_torso(wy+.1,ny-.15,.20),9),.22,TL,'metal',8,rim=SV,rimr=.09)
    yc=h.Y('chest',.38,'neck');f=h.front(yc,0,0);ico(h,f+[0,-.1,.12],1.18,h.bw('chest'),'#35c3d2','shiny',var=.16,sq=(1.1,1.05,.55));edges(h,f+[0,-.1,.12],1.20,h.bw('chest'),SV,.06,sq=(1.1,1.05,.55));
    for sx in(-1,1):
        for q,(x,y,s) in enumerate(((1.50,.35,.80),(1.40,-.70,.66),(.80,-1.65,.60))):
            o=h.front(yc+y,sx*x,-.02);ico(h,o,s,h.bw(('chest',.8),('spine',.2)),[TL,DP,'#38b4c4'][q],'shiny',sq=(1,1,.7),R=rot((0,0,1),q*.7))
    h.ball(f+[0,-.1,.62],.30,h.bw('chest'),WH,'glow',12,8)
    # 등: 큰 정이십면체 껍질
    bk=h.back(h.Y('chest',.2,'neck'),0,0)+np.array([0,-.2,-.75]);R0=rot((1,0,0),.3);ico(h,bk,2.05,h.bw('chest'),TL,'shiny',var=.20,R=R0,sq=(1,1,.85));edges(h,bk,2.07,h.bw('chest'),CY,.075,R=R0,sq=(1,1,.85),k='glow')
    for a,l in((.7,1.7),(1.57,2.1),(2.44,1.7)):cry(bk+np.array([np.cos(a)*1.4,np.sin(a)*1.4,-.35]),(np.cos(a),np.sin(a)+.2,-.55),l,.46,h.bw('chest'),1)
    # 어깨·주먹·무릎
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.6),('cl'+x,.4));o=j['ua'+x]+np.array([sg*.42,.30,0]);R1=rot((0,0,1),sg*.4);ico(h,o,1.28,w,TL,'shiny',var=.18,R=R1);edges(h,o,1.30,w,SV,.07,R=R1)
        for dx,dy,dz,l in((.55,.95,0,1.5),(.95,.55,.35,1.15),(.95,.55,-.45,1.15)):cry(o+nz(np.array([sg*dx,dy,dz]))*.95,(sg*dx,dy,dz),l,.40,w,2)
        L,D_,T_,N=h.grip(x);w=h.bw('ha'+x);c=L(0,0);ico(h,c-N*.12,1.86,w,'#35c3d2','shiny',var=.18,R=rot((1,1,0),.5));edges(h,c-N*.12,1.88,w,WH,.055,R=rot((1,1,0),.5))
        for d in(D_,nz(D_+N*.8),nz(D_-N*.8),nz(D_+T_*.9),nz(D_-T_*.9)):cry(c-N*.12+d*1.50,d,.85,.32,w,1)
        d=nz(j['ha'+x]-j['la'+x]);o=j['la'+x]*.30+j['ha'+x]*.70;h.lathe([(.85,-.85),(1.05,-.6),(.95,.5),(1.05,.65),(.8,.7)],h.bw('lt'+x),DP,'metal',o=o,d=d,seg=8,flat=True,cols=[SV,DP,TL,SV,SV])
        K,F=j['ll'+x],j['ft'+x];ico(h,K+np.array([0,.1,.45]),.66,h.bw(('ll'+x,.6),('ul'+x,.4)),'#35c3d2','shiny',sq=(1,1,.75));h.lathe([(.85,-1.35),(1.05,-1.15),(.92,.8),(1.05,1.0),(.8,1.05)],h.bw('ll'+x),TL,'metal',o=K*.42+F*.58,d=K-F,seg=8,flat=True,cols=[SV,TL,DP,SV,SV])
        cry(K*.5+F*.5+np.array([sg*.85,.2,0]),(sg*.8,.7,0),.95,.30,h.bw('ll'+x),0)
    h.pants(wy,9,DK,.10);h.shell(np.minimum(np.minimum(h.y-wy+.32,wy+.32-h.y),(h.bodyw-.5)*2),.36,SV,'metal',8,cover=False);ico(h,h.front(wy,0,.42),.52,h.bw('hip'),CY,'glow',sq=(1,1,.6))
    for sx in(-1,1):f=h.front(wy-.3,sx*1.0,.36);h.plate([(-.55,.2),(.55,.2),(.45,-1.0),(0,-1.55),(-.45,-1.0)],.24,h.bw(('hip',.5),('ulL' if sx>0 else 'ulR',.5)),TL,'metal',o=f,X=nz((1,0,-sx*.5)),bev=.12,rim=SV,rimr=.05)
    h.boots(1.62,DK,'#0c262c',None,None,toe=TL,fat=1.02)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),9).rot('chest',(1,0,0),4).rot('head',(1,0,0),-10).rot('chest',(0,1,0),8).rot('head',(0,1,0),-8)
    p.aim('R','arm',(-.88,-.50,.20),(-.25,-.12,.92),grip=(-.1,.95,.3),fd=(.1,-.2,1),curl=88);p.aim('L','arm',(.88,-.55,.10),(.40,-.62,.62),grip=(.1,.6,.7),fd=(.1,-.7,.6),curl=88)
    p.aim('L','leg',(.32,-.93,.18),(.08,-.99,-.10));p.aim('R','leg',(-.32,-.94,.02),(-.08,-.98,-.14));p.foot={'L':rot((0,1,0),.4),'R':rot((0,1,0),-.45)}
    return h,p.ground()
def candida():
    b=Body(FE(),head=1.42,leg=1.0,hand=1.25,foot=1.25,scale=.95);h=Toon('candida',b,'#f7ecf6');j=h.j;h.head(jaw=.95,cheek=.08);S=h.S;u=h.u
    LV,DP,CR,PK,GL,WD='#b79ad6','#5a3f80','#fff6ea','#f49ac1','#c8ffb0','#8a6a58'
    h.eye('#000');hw=h.bw('head');wy=h.Y('hip',.6,'spine');ny=h.Y('neck');h.under(CR,.05)
    # 버섯 갓 모자
    c=np.array([0,h.HC[1]+h.HR[1]*.52,h.HC[2]]);R=h.HR[0];n_=np.array([0,1,-.06]);w=hw
    pr=[(R*1.02,.02),(R*1.75,-.16*u),(R*2.02,-.10*u),(R*2.10,.12*u),(R*1.98,.46*u),(R*1.62,.92*u),(R*1.08,1.30*u),(R*.5,1.50*u),(0,1.55*u)]
    h.lathe(pr,w,LV,'shiny',o=c,d=n_,seg=48,cols=['#f0d9ea','#f0d9ea',CR,CR,LV,LV,'#c9aee6','#d8c2ee','#e2d0f4'])
    for i in range(30):   # 주름살
        a=i*2*pi/30;d=np.array([np.sin(a),0,np.cos(a)]);h.cord([c+d*R*1.05+[0,-.05*u,0],c+d*R*1.80+[0,-.20*u,0]],w,.05,'#c99cc0','cloth',m=5,n=4)
    dome=lambda a,t:c+np.array([np.sin(a)*np.interp(t,[0,.25,.5,.75,1],[R*2.08,R*1.98,R*1.62,R*1.08,0]),np.interp(t,[0,.25,.5,.75,1],[.14*u,.46*u,.92*u,1.30*u,1.55*u]),np.cos(a)*np.interp(t,[0,.25,.5,.75,1],[R*2.08,R*1.98,R*1.62,R*1.08,0])])
    for a,t,r in((.25,.42,.40),(-.75,.38,.33),(1.25,.36,.36),(-.15,.74,.30),(2.2,.42,.42),(3.2,.36,.34),(-2.2,.44,.40),(-1.45,.55,.24),(.95,.68,.24),(2.7,.72,.28),(-1.4,.20,.20),(.70,.14,.20)):
        p0=dome(a,t);n=nz(p0-(c+[0,-.6*u,0]));e1,e2,_=frame(n);h.ball(p0-n*.02,np.array([r,r,.10])*u*1.15,w,CR,'shiny',16,8,R=np.stack([e1,e2,n],1))
    h.horn([(c+[0,1.45*u,0],.18*u),(c+[.10*u,1.85*u,0],.12*u),(c+[.30*u,2.10*u,.05],.10*u)],w,LV,col2=CR,n=12,m=10);h.ball(c+[.36*u,2.18*u,.06],.17*u,w,GL,'glow',12,8)
    # 머리카락 = 균사: 가늘고 긴 가닥
    hr='#e9d3ee';h.scalp(hr,front=.50,side=.0,nape=-.7)
    h.tuft([([(a,.7,1.06),(a*1.1,.40,1.12),(a*1.12,.16,1.09)],[.24,.28,.03]) for a in(-.72,-.36,0,.36,.72)]+[([(s*1.0,.5,1.08),(s*1.25,.05,1.16),(s*1.30,-.45,1.16),(s*1.22,-.85,1.25),(s*1.2,-1.05,1.7)],[.26,.30,.26,.20,.02]) for s in(-1,1)]+[([(a,.4,1.08),(a,-.15,1.2),(a+.05,-.6,1.28),(a-.03,-.98,1.65),(a+.06,-1.15,2.5)],[.32,.42,.38,.30,.03]) for a in(1.75,2.25,2.75,3.25,3.75,4.25)],hr,'#a684cc')
    # 버섯 단 겹치마(갓이 층층이)
    h.shell(np.minimum(h.F_torso(wy-.4,ny-.35,1.02),9),.13,DP,'cloth',3);h.pants(wy+.2,.7,CR,.05)
    W=h.bw('hip')
    for i,(y0,y1,r1,c1,c2) in enumerate(((wy-1.9,wy-5.0,3.05,'#7c5fa6',LV),(wy-.9,wy-3.3,2.75,LV,'#e4d2f2'),(wy+.05,wy-1.7,2.35,'#e2b9dc',CR))):
        h.skirt(y0 if i==2 else y0+.9-.25*(1-i),y1,1.12+.14*i,r1,-pi,pi*1.02,c1,W,W,folds=9,fd=.05,cz=-.08,zs=.94,cols=60,rowsn=9,pw=.62,col2=c2,edge=CR if i<2 else PK,er=.09,hem=lambda a,i=i:.05*np.cos(a*9+i))
    for a,y,r in((.5,-2.0,.20),(-.4,-2.4,.24),(1.3,-2.2,.22),(-1.2,-1.9,.20),(.1,-3.9,.24),(.9,-4.0,.20),(-.9,-4.0,.22)):
        q=np.interp(-y,[1.7,3.3,5.0],[2.45,2.72,3.0]);h.ball((np.sin(a)*q,wy+y,-.08+np.cos(a)*q*.94),(r,r,r*.6),W,CR,'shiny',10,7)
    h.belt(wy,.42,WD,.24,None);h.ball(h.front(wy,0,.36),(.27,.27,.17),W,GL,'glow',12,8)
    # 작은 버섯들: 어깨와 허리
    def mush(p0,d,s,w,c1=PK):
        p0=np.array(p0,float);_,_,d=frame(d);h.lathe([(.16*s,-.1*s),(.13*s,.35*s),(.15*s,.62*s)],w,CR,'cloth',o=p0,d=d,seg=12);h.lathe([(.14*s,.55*s),(.50*s,.50*s),(.56*s,.62*s),(.44*s,.90*s),(.20*s,1.06*s),(0,1.10*s)],w,c1,'shiny',o=p0,d=d,seg=18,cols=[CR,CR,c1,c1,c1,c1])
        e1,e2,_=frame(d)
        for a in(0,2.1,4.2):h.ball(p0+d*.90*s+(e1*np.cos(a)+e2*np.sin(a))*.36*s,.09*s,w,CR,'shiny',8,6)
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.65),('cl'+x,.35));o=j['ua'+x];mush(o+[sg*.15,.35,.15],(sg*.35,1,.1),1.25,w,LV if sg>0 else PK);mush(o+[sg*.55,.15,-.15],(sg*.95,.7,-.1),.95,w,PK if sg>0 else LV);mush(o+[sg*.35,.10,.50],(sg*.5,.5,.8),.75,w,'#8f6cc0')
        d=nz(j['ha'+x]-j['la'+x]);h.lathe([(.36,-.5),(.62,.2),(1.02,.85),(1.08,.98),(.98,1.0),(.60,.35),(.34,-.4)],h.bw('lt'+x),DP,'cloth',o=j['la'+x]*.45+j['ha'+x]*.55,d=d,seg=24,cols=[DP,LV,LV,CR,PK,PK,PK]);h.shell(h.F_arm(x,.80,1.55),.12,DP,'cloth',3)
    # 균사 지팡이
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.horn([(L(0,-5.0),.13),(L(.15,-2.5),.17),(L(-.10,0),.19),(L(.10,2.3),.18),(L(0,3.6),.22)],w,WD,col2='#c8a98e',n=24,m=10)
    for a,s in((0,1),(2.1,.9),(4.2,1.05)):
        e=Dh*np.cos(a)+N*np.sin(a);h.horn([(L(0,3.3),.18),(L(0,4.0)+e*.75,.15),(L(0,5.0)+e*1.05*s,.12),(L(0,5.9)+e*.55,.09)],w,'#c8a98e',col2=CR,n=16,m=8)
    h.ball(L(0,4.75),.62,w,GL,'glow',18,12);h.ball(L(0,4.75),.86,w,'#e8ffd8','gel',18,12)
    q=L(0,-1.6);mush(q+Dh*.12,Dh*.9+Th*.5,.85,w,PK);mush(L(0,1.5)-Dh*.12,-Dh*.9+Th*.6,.75,w,LV)
    for d in range(3):h.ball(L(0,-5.0),.22,w,WD,'leather',10,7) if d==0 else None
    # 떠다니는 포자
    for x,y,z,r in((2.6,1.0,1.1,.26),(3.2,2.7,.2,.34),(2.7,4.4,-.9,.22),(-2.4,4.6,-1.1,.28),(-2.8,-.6,.6,.22),(3.4,-.4,-.4,.20)):h.ball((x,wy+y,z),r,W,GL if r<.27 else '#f6d6ff','glow',12,8);h.ball((x,wy+y,z),r*1.6,W,'#f3e6ff','gel',12,8)
    h.boots(1.6,DP,'#3a2856',CR,PK,toe=LV)
    h.skinmesh();p=Pose(h);p.rot('spine',(0,0,1),4).rot('chest',(0,0,1),-6).rot('head',(0,0,1),7).rot('head',(1,0,0),-7)
    p.aim('R','arm',(-.90,-.42,.20),(-.74,.0,.66),grip=(-.34,.93,.12),fd=(.2,0,1),curl=80);p.aim('L','arm',(.84,-.46,.26),(.60,.40,.62),grip=(-.4,.4,.8),fd=(.5,.6,.5),curl=16)
    p.aim('L','leg',(.08,-.99,.10),(0,-.99,-.05));p.aim('R','leg',(-.08,-.99,0),(0,-.99,-.1))
    return h,p.ground()
