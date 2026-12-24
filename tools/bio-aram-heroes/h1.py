from toonhead import *
def FE(**k):return {**mac('female'),'nose/nose-scale-horiz-decr':.6,'nose/nose-scale-vert-decr':.3,'head/head-invertedtriangular':.55,'mouth/mouth-scale-horiz-decr':.25,'mouth/mouth-lowerlip-volume-incr':.5,'mouth/mouth-upperlip-volume-incr':.4,'chin/chin-width-decr':.35,'head/head-age-decr':.8,'nose/nose-point-up':.4,'nose/nose-volume-decr':.6,**k}
def disc(h,o,ax,r,w,col,edge,mid,k='shiny',seg=32):
    """양면이 오목한 원반(적혈구)"""
    t=r*.30;pr=[(0,t*.30),(r*.30,t*.36),(r*.55,t*.75),(r*.78,t),(r*.93,t*.72),(r,0),(r*.93,-t*.72),(r*.78,-t),(r*.55,-t*.75),(r*.30,-t*.36),(0,-t*.30)];c=[mid,mid,col,col,col,edge,col,col,col,mid,mid]
    h.lathe(pr,w,col,k,o=o,d=ax,seg=seg,cols=c)
def rbc():
    b=Body(FE(),head=1.36,leg=1.04,hand=1.3,foot=1.3);h=Toon('rbc',b,'#ffd2b4');j=h.j;h.head(jaw=.62)
    h.eye('#ff4438',tilt=.18,w=.205,h=.25).brows('#8f1420',tilt=.10,y=.27).mouth('smirk',lip='#e8786a')
    R,D,CR,CY,GD='#d2222c','#33131f','#fbeee0','#5fe3ff','#ffc04a'
    wy=h.Y('hip',.35,'spine');ny=h.Y('neck')
    # 몸에 붙는 어두운 운동복
    h.shell(np.minimum(h.F_torso(wy-2.2,ny-.15,.35),np.maximum(h.y-h.Y('ulL',.0)+.35,.72-np.where(h.x>0,h.tl['L'],h.tl['R']))),.06,D,'cloth',1,rim=R,rimr=.05,rimk='cloth')
    # 옆선
    for x,sg in(('L',1),('R',-1)):
        f=np.minimum(h.F_leg(x,-.1,.70),.42-np.abs(h.z-(j['ul'+x][2]*(1-h.tl[x])+j['ll'+x][2]*h.tl[x])));f=np.minimum(f,(sg*(h.x)-abs(j['ul'+x][0])*.9)*2);h.shell(f,.10,R,'cloth',1,cover=False)
    # 짧은 재킷
    f=np.minimum(h.F_torso(h.Y('spine',.75,'chest'),ny+.35,1.0),9);v=np.minimum(f,np.maximum(np.abs(h.x)*1.0-.42-.16*(ny-h.y),-(h.z-j['chest'][2])*3-.4));h.shell(v,.17,R,'leather',3,rim=CR,rimr=.085,rimk='cloth')
    for x in'LR':h.shell(h.F_arm(x,.92,1.12),.24,CR,'cloth',4,cover=False)
    # 깃
    A=np.linspace(.55,2*pi-.55,26);h.sheet([[(np.sin(a)*(1.05+.42*u),ny-.25+1.25*u*(1-.35*np.exp(-((a-.55)*(2*pi-.55-a))/.7)),j['neck'][2]-.05+np.cos(a)*(1.0+.40*u)) for a in A] for u in np.linspace(0,1,5)],h.bw(('chest',.6),('neck',.4)),R,'leather',th=.12,edge=CR,er=.07)
    h.belt(wy,.62,CR,.16,k='leather');o=h.front(wy,0,.22);disc(h,o,(0,0,1),.52,h.bw('hip'),GD,'#fff0b8',R,'metal',20)
    # 장화·장갑
    h.boots(1.18,R,'#2b1118',CR,GD);h.gloves(1.42,D,cuff=R,trim=GD)
    for x,sg in(('L',1),('R',-1)):
        a=j['ft'+x]+np.array([sg*.62,.35,-.05]);disc(h,a,(sg,0,0),.62,h.bw('ll'+x),GD,'#fff0b8',R,'metal',18)
        # 발목 날개(속도)
        for q in range(3):h.loft([(*(a+np.array([sg*.12,.05+q*.12,-.2])),.02,.16,2),(*(a+np.array([sg*.3,.55+q*.42,-.9-q*.12])),.05,.22,2),(*(a+np.array([sg*.42,1.0+q*.62,-1.55-q*.1])),.01,.02,2)],h.bw('ll'+x),CY,'glow',side=(1,0,0),n=7,m=6)
        s_=h.F_leg(x,.93,1.12);h.shell(np.minimum(s_,h.z-j['ll'+x][2]),.26,GD,'metal',4,rim=CR,rimr=.06,cover=False)
    # 왼 어깨 원반
    disc(h,j['uaL']+np.array([.55,.45,-.05]),(1,.75,.1),1.25,h.bw(('uaL',.55),('clL',.45)),R,GD,'#8e121d')
    disc(h,j['uaR']+np.array([-.45,.40,-.05]),(-1,.8,.1),.85,h.bw(('uaR',.55),('clR',.45)),R,GD,'#8e121d')
    # 산소 배낭: 원반 + 산소 방울
    bk=h.back(h.Y('chest',.35,'neck'),0,.75);disc(h,bk,(0,.12,-1),1.75,h.bw('chest'),R,GD,'#8e121d')
    for dx,dy,r in((0,0,.72),(-.95,1.2,.5),(1.0,1.15,.42),(.05,1.75,.34)):h.ball(bk+np.array([dx,dy,-.55]),r,h.bw('chest'),CY,'gel',16,10)
    h.ball(bk+np.array([0,0,-.55]),.34,h.bw('chest'),'#e8fdff','glow',10,7)
    # 머리: 뒤로 휘날리는 붉은 갈래
    hair='#c01824';hl='#ff5a3c';S=h.S
    h.scalp(hair,front=.62,side=.05,nape=-.55)
    h.tuft([([(.10,1.2,1.08),(-.10,.80,1.20),(-.45,.42,1.19),(-.80,.10,1.10)],[.16,.34,.30,.02]),([(.05,1.2,1.08),(.22,.82,1.20),(.42,.50,1.18),(.62,.26,1.10)],[.16,.30,.24,.02]),([(-.35,1.1,1.08),(-.75,.70,1.18),(-1.05,.15,1.17),(-1.12,-.42,1.08)],[.2,.34,.28,.02]),([(.40,1.1,1.08),(.78,.70,1.18),(1.05,.15,1.17),(1.12,-.42,1.08)],[.2,.34,.28,.02]),([(.02,1.25,1.08),(.0,.85,1.24),(-.12,.52,1.22),(-.20,.26,1.12)],[.1,.2,.16,.02])],hair,hl)
    top=S(pi,1.0,1.08);rng=np.random.RandomState(3)
    h.lathe([(.40,-.12),(.52,.0),(.52,.24),(.40,.38)],h.bw('head'),GD,'metal',o=top,d=(0,.75,-.8),seg=16)
    for i in range(11):
        a=(i-5)/5;q=rng.rand();L=5.6+1.4*q-abs(a)*1.2;p0=top+np.array([a*.2,.2,-.25]);P=[p0,p0+np.array([a*.85,1.05-.25*abs(a),-1.0]),p0+np.array([a*1.45,.55-.6*q,-L*.5]),p0+np.array([a*1.7+.25*np.sin(i*2),-.5-1.1*q,-L*.80]),p0+np.array([a*1.95+.4*np.sin(i*3),-.8-1.5*q,-L])]
        h.lock(P,[.26,.56,.60,.42,.02],.48,hair,hl if i%2 else '#ff9a5e',n=13)
    # 이마 고글
    for sg in(-1,1):
        q=S(sg*.34,.90,1.24);dd=fd(sg*.34,.72);h.lathe([(.50,-.18),(.58,.0),(.55,.2),(.46,.22)],h.bw('head'),GD,'metal',o=q,d=dd,seg=18);h.lathe([(.46,.18),(.3,.27),(0,.32)],h.bw('head'),CY,'glow',o=q,d=dd,seg=18);h.ball(q+dd*.30+np.array([-.16,.16,.02]),(.10,.10,.04),h.bw('head'),'#ffffff','glow',8,5)
    h.cord([S(a,.80-.42*abs(np.sin(a/2)),1.12) for a in np.linspace(0,2*pi,30,endpoint=False)],h.bw('head'),.15,D,'leather',closed=True,sq=.6)
    # 무기: 오목 원반 칼날 두 개
    for x in'LR':
        L,Dh,T,N=h.grip(x);w=h.bw('ha'+x);r=2.15;ctr=L(1.0,0,0);ax=nz(np.cross(Dh,T))
        t=.16
        h.lathe([(r*.60,t),(r*.80,t*1.6),(r*.93,t*.9),(r*1.0,0),(r*.93,-t*.9),(r*.80,-t*1.6),(r*.60,-t),(r*.60,t)],w,R,'shiny',o=ctr,d=ax,seg=36,cols=[GD,R,CR,'#ffffff',CR,R,GD,GD])
        for q in range(6):
            a=q*pi/3+.3;u=Dh*np.cos(a)+T*np.sin(a);v=-Dh*np.sin(a)+T*np.cos(a);h.plate([(-.42,0),(.50,.05),(.05,.95)],.12,w,CY,'glow',o=ctr+u*(r*.95),X=v,Yv=u,bev=.12)
        h.cord([L(0,-1.35),L(0,-.6),L(0,.6),L(0,1.35)],w,.17,D,'leather',m=8);
        for sg in(-1,1):h.ball(L(.0,sg*.72),.2,w,GD,'metal',10,6)
    # 짧은 목도리
    h.skinmesh()
    p=Pose(h);p.rot('spine',(1,0,0),10).rot('chest',(1,0,0),8).rot('chest',(0,1,0),-16).rot('head',(1,0,0),-14).rot('head',(0,1,0),12)
    p.aim('L','arm',(.75,-.55,.35),(.55,.25,.9),grip=(-.1,.95,.3),curl=80);p.aim('R','arm',(-.75,-.5,-.45),(-.7,-.35,-.2),grip=(.2,.8,.5),curl=80)
    p.aim('L','leg',(.18,-.72,.66),(.05,-.93,-.40));p.aim('R','leg',(-.22,-.88,-.30),(-.10,-.74,-.70));p.foot={'L':rot((0,1,0),.15),'R':rot((0,1,0),-.35)@rot((1,0,0),.55)}
    return h,p.ground()
