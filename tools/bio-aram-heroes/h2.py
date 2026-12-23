from toonhead import *
def neutrophil():
    b=Body({**mac('male',mus='max'),'torso/torso-vshape-incr':.6},head=1.26,hand=1.55,foot=1.5,sh=1.22,leg=.98);thick(b,['ulL'],'ulL','llL',1.12);thick(b,['ulR'],'ulR','llR',1.12)
    h=Toon('neutrophil',b,'#f2c9a8');j=h.j;h.head(jaw=.86,w=.84,nose=.12,blk=.3)
    IV,GD,PU,DK,GL='#efe6d2','#e8b23c','#6b3fa8','#3a2f4a','#c79bff'
    h.eye('#5d8fd6',w=.17,h=.17,lid=.50,tilt=-.10,y=-.03,wing=0,lash='#33272c',lw=.055,ish=1.05).brows('#d9dbe4',tilt=.16,y=.19,th=.10,w=.25,arch=.02).mouth('flat',y=-.56,w=.13)
    # 은발·수염
    hr,hl='#c9ccd8','#ffffff';h.scalp(hr,front=.60,side=.15,nape=-.62)
    h.tuft([([(a*1.0,.60,1.04),(a*1.05,.74,1.15),(a*1.25,1.02,1.19),(a*1.8,1.42,1.10)],[.12,.32,.40,.10]) for a in(-1.25,-.9,-.55,-.2,.15,.5,.85,1.2)]+[([(s*2.6,.8,1.08),(s*2.7,.35,1.20),(s*2.75,-.2,1.18),(s*2.8,-.65,1.08)],[.3,.45,.4,.05]) for s in(-1,1)],hr,hl)
    for s in(-1,1):h.tuft([([(s*1.25,.05,1.03),(s*1.20,-.35,1.07),(s*.95,-.72,1.10),(s*.55,-1.0,1.14)],[.10,.20,.24,.12])],hr,hl)
    for i in range(7):
        a=(i-3)*.24;h.tuft([([(a,-.62,1.02),(a*.9,-.84,1.12),(a*.7,-1.12,1.24-.05*abs(i-3)),(a*.4,-1.28,1.42-.09*abs(i-3))],[.10,.17,.14,.01])],hr,hl)
    h.under(DK,.05)
    wy=h.Y('hip',.45,'spine');ny=h.Y('neck');ch=h.Y('spine',.55,'chest')
    # 사슬 치마 + 갑옷 치마판
    h.skirt(wy+.15,wy-3.4,1.75,2.35,-pi,pi,'#6a6478',h.bw('hip'),h.bw('hip'),folds=14,fd=.03,zs=.86,cz=-.2,cols=48,th=.06)
    for a0,a1,l,c in((-.42,.42,4.1,PU),):h.skirt(wy+.1,wy-l,1.85,2.65,a0,a1,c,h.bw('hip'),h.bw('hip'),folds=6,fd=.03,zs=.88,cz=-.2,cols=12,edge=GD,er=.09)
    for a0,a1 in((.55,1.35),(1.45,2.3),(-1.35,-.55),(-2.3,-1.45)):
        for q in range(3):h.skirt(wy+.15-q*.85,wy-1.05-q*.85,1.95+q*.22,2.22+q*.22,a0,a1,IV,h.bw('hip'),h.bw('hip'),folds=0,fd=0,zs=.90,cz=-.2,rowsn=4,cols=9,edge=GD,er=.06,k='metal',legs=True)
    # 흉갑
    h.shell(h.F_torso(ch-.2,ny-.0,.16),.34,IV,'metal',6,rim=GD,rimr=.12)
    for q in range(3):
        y=ch-.1-q*.62;h.shell(np.minimum(np.minimum(h.y-(y-.66),y-h.y),(h.bodyw-.6)*2),.26+.03*(2-q),IV,'metal',6,rim=GD,rimr=.06,cover=False)
    h.belt(wy,.6,'#5a3a26',.34,GD);
    # 가슴 문장: 세 갈래 핵
    fz=lambda x,y:h.front(y,x,.36)
    yc=h.Y('chest',.45,'neck')
    for x,y,r in((-.62,.15,.42),(0,-.28,.46),(.62,.15,.42)):h.ball(fz(x,yc+y),(r,r,.24),h.bw('chest'),PU,'shiny',16,10)
    for a,c in(((-.62,.15),(0,-.28)),((0,-.28),(.62,.15))):h.cord([fz(a[0],yc+a[1])+[0,0,.05],fz((a[0]+c[0])/2,yc+(a[1]+c[1])/2-.1)+[0,0,.08],fz(c[0],yc+c[1])+[0,0,.05]],h.bw('chest'),.15,PU,'shiny')
    # 목 보호대
    h.lathe([(1.35,-.35),(1.30,.1),(1.22,.45),(1.30,.62),(1.12,.60),(1.05,.0)],h.bw(('chest',.6),('neck',.4)),IV,'metal',o=(0,ny+.05,j['neck'][2]),seg=26,cols=[IV,IV,GD,GD,IV,IV])
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.6),('cl'+x,.4));o=j['ua'+x]
        for q in range(3):h.dome(o+np.array([sg*(.35+.42*q),.35-.55*q,0]),(sg*(.55+.22*q),.9-.2*q,0),(0,0,1),(1.55-.13*q,1.35-.10*q,1.05),w if q<2 else h.bw('ua'+x),IV,ang=1.25,rim=GD,rimr=.12)
        h.ball(o+np.array([sg*.75,1.25,0]),.34,w,PU,'shiny',14,8)
        h.shell(h.F_arm(x,1.18,1.80),.26,IV,'metal',5,rim=GD,rimr=.09);h.shell(h.F_arm(x,.42,.88),.18,IV,'metal',4,rim=GD,rimr=.06)
        e=j['la'+x];h.dome(e+np.array([sg*.12,-.02,-.12]),(sg*.6,-.25,-.9),(0,1,0),(.62,.62,.62),h.bw(('la'+x,.6),('ua'+x,.4)),GD,ang=1.4)
        h.shell(h.F_leg(x,.22,.80),.18,IV,'metal',4,rim=GD,rimr=.06);h.shell(h.F_leg(x,1.12,2.0),.26,IV,'metal',6,rim=GD,rimr=.09)
        k=j['ll'+x];h.dome(k+np.array([0,0,.42]),(0,.1,1),(0,1,0),(.80,.72,.55),h.bw(('ll'+x,.6),('ul'+x,.4)),GD,ang=1.35,rim=IV,rimr=.07)
    h.boots(1.75,IV,DK,bk='metal');h.gloves(1.70,'#4a3a34')
    h.cape(h.Y('chest',.95,'neck'),1.0,2.2,3.3,PU,h.back(h.Y('chest',.8,'neck'))[2]-.70,back=1.9,fd=.42,folds=7,m=44,col2='#3f2270',edge=GD,tatter=.35)
    # 큰 방패(왼손)
    L,Dh,Th,N=h.grip('L');w=h.bw('haL');X=Dh;Y=Th;Z=-N;o=L(-.15,0,-1.05)
    sh=[(-1.75,2.9),(-.9,3.15),(0,3.55),(.9,3.15),(1.75,2.9),(1.95,1.2),(1.75,-1.3),(1.0,-2.9),(0,-3.9),(-1.0,-2.9),(-1.75,-1.3),(-1.95,1.2)]
    if np.cross(X,Y)@Z<0:X=-X
    h.plate(sh,.34,w,IV,'metal',o=o,X=X,Yv=Y,bev=.05,curve=.16,rim=GD,rimr=.17,sub=2);sc=[(a*.80,b_*.80) for a,b_ in sh];h.plate(sc,.24,w,'#7d6bb0','shiny',o=o+Z*.14,X=X,Yv=Y,bev=.05,curve=.16,rim=GD,rimr=.07,sub=2)
    pl=lambda a,b_,z=0:o+X*a+Y*b_+Z*(.38-.16*a*a+z);R3=np.stack([X,Y,Z],1)
    lob=[(-.75,1.15,.52),(.55,1.05,.50),(.62,-.35,.50),(-.45,-1.15,.55)]
    for a,b_,r in lob:h.ball(pl(a,b_),(r,r*1.05,.32),w,PU,'shiny',18,12,R=R3)
    for (a,b_,_),(c,d,_) in zip(lob,lob[1:]):h.cord([pl(a,b_,.08),pl((a+c)/2,(b_+d)/2,.05),pl(c,d,.08)],w,.17,PU,'shiny')
    for a,b_ in((-1.1,.1),(-.2,.25),(1.15,.5),(.25,-1.9),(-1.0,-.4),(.9,-1.35),(-.15,2.1),(1.05,1.9),(-1.1,2.0)):h.ball(pl(a,b_),(.13,.13,.09),w,GL,'glow',8,6,R=R3)
    h.cord([L(0,-.9),L(0,0),L(0,.9)],w,.2,'#5a3a26','leather');
    for q in(-.9,.9):h.cord([L(0,q),L(0,q*1.05,-.75)],w,.16,GD)
    # 검(오른손)
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-1.0),L(0,1.0)],w,.21,'#5a3a26','leather',m=8);h.ball(L(0,-1.2),.34,w,PU,'shiny',12,8);h.lathe([(.24,-1.02),(.32,-.95),(.24,-.86)],w,GD,'metal',o=L(0,0),d=Th)
    h.loft([(*L(-1.25,1.25),.16,.16,2),(*L(-.6,1.12),.20,.22,3),(*L(0,1.08),.30,.30,3),(*L(.6,1.12),.20,.22,3),(*L(1.25,1.25),.16,.16,2)],w,GD,'metal',side=Th,n=11)
    bl=[(-.46,0),(.46,0),(.52,.5),(.44,4.3),(.0,5.4),(-.44,4.3),(-.52,.5)]
    h.plate(bl,.26,w,'#dfe6f2','metal',o=L(0,1.3),X=Dh,Yv=Th,bev=.16,edge='#ffffff');h.plate([(-.10,.2),(.10,.2),(.07,3.7),(0,4.1),(-.07,3.7)],.30,w,GL,'glow',o=L(0,1.3),X=Dh,Yv=Th,bev=.02)
    h.skinmesh();p=Pose(h);p.rot('chest',(0,1,0),14).rot('head',(0,1,0),-14).rot('spine',(1,0,0),4)
    p.aim('L','arm',(.85,-.62,.05),(.55,-.42,.72),grip=(.08,1,.0),fd=(-1,0,.45),curl=80);p.aim('R','arm',(-.85,-.55,-.10),(-.35,-.55,.75),grip=(-.38,-.72,.58),fd=(.1,-.3,.9),curl=80)
    p.aim('L','leg',(.24,-.95,.28),(.14,-.98,-.12));p.aim('R','leg',(-.30,-.95,.02),(-.16,-.95,-.28));p.foot={'L':rot((0,1,0),.30),'R':rot((0,1,0),-.60)}
    return h,p.ground()
def macrophage():
    b=Body({**mac('male',mus='max',wt='max'),'stomach/stomach-pregnant-incr':.8},head=1.34,hand=1.9,foot=1.7,sh=1.75,leg=.80,scale=1.08)
    y=(b.j['spine'][1]+b.j['chest'][1])/2;belly(b,(0,y-.9,b.j['spine'][2]+.55),(3.0,3.3,2.75))
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.6);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.55,1.7,1.35]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.3);thick(b,['ll'+x],'ll'+x,'ft'+x,1.35)
    split(b);h=Toon('macrophage',b,'#c4aef0');j=h.j;h.head(size=1.05,jaw=1.18,w=1.02,cheek=.14,nose=.09,blush='#e58ad0',blk=.5,ear=False)
    PU,DP,MG,GR,GD,BR='#a88be0','#5b3a96','#ff7ad1','#9be04a','#e8b23c','#6a4326'
    # 배쪽은 밝게, 등은 진하게
    g=np.clip((-h.N[:,2]*.8+.1+.25*h.N[:,1]),0,1);h.paint(g,DP,.55);h.paint(np.exp(-((h.y-h.Y('spine',.2,'chest'))/2.4)**2)*(h.N[:,2]>.2),'#eadcff',.6)
    # 얼룩(소포)
    rng=np.random.RandomState(5)
    for _ in range(46):
        i=rng.randint(13380)
        if h.w('head','neck')[i]<.2:h.paint(np.clip(1.4-np.linalg.norm(h.P-h.P[i],axis=1)/rng.uniform(.18,.42),0,1),'#7f5fc4',.55)
    h.fkw=dict(ex=.40,ey=.06,my=-.24,mw=.52,r=.062);h.eye('#ffd23c',w=.20,h=.20,x=.40,y=.12,lid=.66,tilt=.12,lash='#3a2260',wing=0,lw=.06,pup='#2a1240',ish=.95).brows('#5b3a96',y=.44,x=.42,tilt=.12,th=.14,w=.24,arch=.04).mouth('big',y=-.24,w=.50,col='#4a2470')
    # 머리 돌기(위족)
    for a,e,l,r in((0,1.45,1.5,.34),(.9,1.0,1.25,.28),(-.9,1.0,1.25,.28),(1.9,.7,1.4,.3),(-1.9,.7,1.4,.3),(pi,.7,1.6,.34),(1.4,.2,.8,.2),(-1.4,.2,.8,.2)):
        p0=h.S(a,e,.92);d=fd(a,e);u=h.u;h.horn([(p0,r*1.5),(p0+d*l*.42,r),(p0+d*l*.75+np.array([.22*np.sin(a*3+1),.14,0]),r*.85),(p0+d*l*.98+np.array([.40*np.sin(a*3+1),.26,0]),r*.95)],h.bw('head'),'#c4aef0',col2=MG,n=14,m=10)
    # 등에서 뻗는 큰 위족
    bz=h.back(h.Y('chest',.4,'neck'))[2]+.5
    for i,(sx,sy,ex,ey,ez,r) in enumerate(((1.3,.7,4.6,5.2,-.2,.80),(-1.3,.7,-4.8,4.6,-.4,.85),(.7,1.0,2.0,6.8,-1.6,.70),(-.7,1.0,-1.8,7.2,-1.4,.70),(1.8,-.6,5.6,1.6,-1.8,.70),(-1.8,-.6,-5.6,1.4,-2.0,.70))):
        y0=h.Y('chest',.4,'neck')+sy;A=np.array([sx,y0,bz]);E=np.array([ex,y0+ey-2.2,bz+ez]);M1=A*.65+E*.35+np.array([0,.2,-1.6]);M2=A*.25+E*.75+np.array([0,.6,-1.0]);cu=np.array([-np.sign(ex)*.9,.45,.9]);K=[(A,r*1.35),(M1,r*1.1),(M2,r*.82),(E,r*.62),(E+cu,r*.60)]
        h.horn(K,h.bw('chest'),PU,col2=MG,n=26,m=12);q=cr(np.array([(*p,r_) for p,r_ in K]),20)
        for u_ in(6,9,12,15):h.ball(q[u_][:3]+np.array([0,-.1,q[u_][3]*.9]),q[u_][3]*.32,h.bw('chest'),'#ffd0f2','shiny',8,6)
    # 투명한 배(잡아먹은 세균이 보임)
    yb=h.Y('spine',.12,'chest');fb=h.front(yb,0,-.35);w=h.bw(('spine',.7),('hip',.3))
    h.lathe([(1.75,-.12),(1.98,.10),(1.90,.36),(1.62,.40)],w,GD,'metal',o=fb+[0,0,.35],d=(0,-.05,1),seg=34);h.lathe([(1.62,.0),(0,-.1)],w,'#3f2270','cloth',o=fb+[0,0,.38],d=(0,-.05,1),seg=30)
    h.ball(fb+[0,0,.55],(1.62,1.62,1.0),w,'#d8ff9a','gel',26,16)
    for x,y_,z,a,c in((-.6,.35,.95,.5,GR),(.55,.5,.85,-.7,'#ff9d3c'),(.15,-.6,1.0,1.3,'#4fd0ff'),(-.75,-.6,.75,2.2,GR)):
        d=np.array([np.cos(a),np.sin(a),0])*.36;o=fb+[x,y_,z];h.loft([(*(o-d),.18,.18,2),(*(o-d*.6),.27,.27,2),(*(o+d*.6),.27,.27,2),(*(o+d),.18,.18,2)],w,c,'shiny',side=(0,0,1),n=9,m=10)
        for t in(-.35,.35):h.ball(o+d*t+[0,0,.25],.075,w,'#1c1024','ink',8,5)
    # 바지·허리띠
    wy=h.Y('hip',.42,'spine');h.pants(wy,.86,'#4a3560',.16);h.shell(np.minimum(np.minimum(h.y-wy+.55,wy+.35-h.y),(h.bodyw-.5)*2),.36,BR,'leather',6,rim=GD,rimr=.09,cover=False)
    for x in'LR':h.shell(h.F_leg(x,.74,.90),.30,'#6a4f86','cloth',4,cover=False)
    # 콩팥 모양 핵 버클
    f=h.front(wy-.1,0,.45);h.loft([(*(f+[-.55,.30,0]),.30,.20,2),(*(f+[-.42,-.12,.08]),.36,.24,2),(*(f+[.0,-.32,.1]),.34,.26,2),(*(f+[.42,-.12,.08]),.36,.24,2),(*(f+[.55,.30,0]),.30,.20,2)],h.bw('hip'),'#8a4fe0','shiny',side=(0,1,.0),n=16,m=12)
    # 손목 가죽·전리품
    for x,sg in(('L',1),('R',-1)):
        h.shell(h.F_arm(x,1.42,1.80),.20,BR,'leather',4,rim=GD,rimr=.09)
        # 발톱 같은 손끝 분홍
        for g_ in('f2','t2'):h.paint(h.w(g_+x),MG,.75)
        h.paint(h.w('to'+x),MG,.6)
        # 발목 띠
        h.shell(h.F_leg(x,1.55,1.80),.16,BR,'leather',3,rim=GD,rimr=.06)
    # 어깨 끈 + 병
    P=[];W=[]
    for u in np.linspace(0,1,14):
        y=h.Y('chest',.95,'neck')-u*(h.Y('chest',.95,'neck')-wy-.2);x=1.9-3.9*u;f=h.front(y,x,.12) if abs(x)<2.6 else h.front(y,np.sign(x)*2.5,.1);P.append(f);W.append(h.bw(('chest',1-u),('spine',u*.6),('hip',u*.4)))
    h.cord(P,np.array(W),.30,BR,'leather',sq=.45,m=8,n=20)
    for q,c in((3,GR),(5,'#ff9d3c'),(1,'#4fd0ff')):o=P[q]+np.array([0,-.1,.32]);h.lathe([(0,-.45),(.24,-.42),(.27,0),(.24,.32),(.14,.40)],W[q],c,'glow',o=o,seg=12);h.lathe([(.18,.36),(.20,.55),(0,.57)],W[q],GD,'metal',o=o,seg=10)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),8).rot('chest',(1,0,0),6).rot('head',(1,0,0),-10).rot('head',(0,0,1),5)
    p.aim('L','arm',(.86,-.50,.20),(.72,-.05,.70),grip=(-.55,.75,.2),fd=(.2,.5,.8),curl=26);p.aim('R','arm',(-.85,-.62,.22),(-.30,-.65,.75),grip=(.75,.2,.3),fd=(-.1,-.7,.6),curl=24)
    p.aim('L','leg',(.30,-.94,.18),(.12,-.99,-.08));p.aim('R','leg',(-.30,-.95,.05),(-.12,-.99,-.10));p.foot={'L':rot((0,1,0),.4),'R':rot((0,1,0),-.55)}
    return h,p.ground()
def tcell():
    b=Body({**mac('male',mus='max',wt='min')},head=1.30,hand=1.35,foot=1.3,sh=1.08,leg=1.08)
    h=Toon('tcell',b,'#f4cdb0');j=h.j;h.head(jaw=.66,w=.84,ear=False);NV,DK,CY,ST,WH='#27345e','#141a30','#36efff','#8796b8','#dfe9ff'
    h.fkw=dict(mc='#e9f1ff',mo=.27,my=-.46,ey=-.03,mw=.40);h.eye(CY,w=.20,h=.17,lid=.42,tilt=.34,y=-.05,lash='#0c1124',lw=.075,wing=.12,ish=1.15,pup='#073a52',deep='#0c8fb0').brows('#1a2444',tilt=.22,y=.17,th=.08)
    h.under(DK,.05);wy=h.Y('hip',.4,'spine');ny=h.Y('neck')
    # 복면
    h.sheet([[h.S(a,e,1.05+.05*max(0,np.cos(a))) for a in np.linspace(-1.75,1.75,26)] for e in np.linspace(-.20,-1.15,8)],h.bw('head'),NV,th=.05,edge=None)
    h.stroke([(-1.2,-.17),(-.6,-.20),(0,-.15),(.6,-.20),(1.2,-.17)],[.03]*5,CY,.09,k='glow')
    # 두건
    R=[];
    for e in np.linspace(0,1,14):
        r=[]
        for a in np.linspace(.0,2*pi,41):
            f=abs((a+pi)%(2*pi)-pi)/pi;ln=np.interp(f,[0,.14,.27,.36,1],[.56,.46,.05,-.75,-.95]);el=pi/2-(pi/2-ln)*e;k=1.17+.10*np.exp(-((e-1)/.12)**2)+.22*np.exp(-((f-1)/.35)**2)*np.exp(-((el-.75)/.5)**2);r.append(h.S(a,el,k)+np.array([0,.10*(1-e),0]))
        R.append(r)
    h.sheet(R,h.bw('head'),NV,th=.12,k='cloth');h.cord([q for q in R[-1][:-1]],h.bw('head'),.09,ST,'cloth',closed=True)
    # 이마 표식(T 수용체)
    o=h.S(0,.72,1.24);dd=fd(0,.6);h.yab(o,(1,0,0),np.cross((1,0,0),dd)*-1,.42,h.bw('head'),ST,tips=CY)
    # 앞머리
    h.tuft([([(a,.75,1.10),(a+.10,.45,1.16),(a+b_,.12,1.12)],[.14,.16,.01]) for a,b_ in((-.45,-.05),(-.15,.1),(.2,-.15),(.5,.1))],'#1c2547','#4b67b8')
    # 목도리와 휘날리는 두 자락
    h.lathe([(1.0,-.55),(1.45,-.35),(1.55,.05),(1.32,.42),(1.0,.48)],h.bw(('chest',.55),('neck',.45)),'#16b8d8','cloth',o=(0,ny+.0,j['neck'][2]),seg=26)
    for sg,l,q in((1,8.2,0),(-1,7.0,1.2)):
        rows=[]
        for u in np.linspace(0,1,16):
            c=np.array([sg*(.5+1.6*u)+.5*np.sin(u*5+q)*u,ny+.1-2.6*u+.9*np.sin(u*6+q)*u,j['neck'][2]-1.1-l*.82*u]);wd=.42+.35*u;rows.append([c+np.array([a*wd,.18*np.cos(a*3+u*7),0]) for a in np.linspace(-1,1,6)])
        h.sheet(rows,np.array([h.bw('chest')]*16),'#16b8d8',th=.07,col2='#0a4f86')
    # 가슴 갑옷·띠
    h.shell(np.minimum(h.F_torso(h.Y('spine',.6,'chest'),ny-.35,.06),9),.20,NV,'leather',4,rim=ST,rimr=.07)
    h.shell(np.minimum(np.minimum(h.F_torso(h.Y('chest',.1,'neck'),ny-.7,.02),1.05-np.abs(h.x)),h.z-j['chest'][2]),.32,'#3d4d80','metal',5,rim=CY,rimr=.05,rk='glow',cover=False)
    h.belt(wy,.55,'#4a3040',.18,ST);o=h.front(h.Y('chest',.35,'neck'),0,.42);h.plate([(-.55,.55),(.55,.55),(.55,.25),(.17,.18),(.12,-.8),(0,-1.0),(-.12,-.8),(-.17,.18),(-.55,.25)],.14,h.bw('chest'),CY,'glow',o=o)
    for q in range(5):   # 퍼포린 병
        a=(q-2)*.50+.15;o=np.array([np.sin(a)*1.45,wy-.10,-.15+np.cos(a)*1.35]);h.lathe([(0,-.42),(.15,-.40),(.17,.12),(0,.14)],h.bw('hip'),CY,'glow',o=o,seg=10);h.lathe([(.19,.10),(.20,.28),(0,.30)],h.bw('hip'),ST,'metal',o=o,seg=10)
    h.skirt(wy-.1,wy-3.6,1.35,1.85,-.35,.35,NV,h.bw('hip'),h.bw('hip'),folds=4,fd=.03,cz=-.1,cols=8,edge=ST,er=.05);h.skirt(wy-.1,wy-4.2,1.35,2.2,pi-.7,pi+.7,NV,h.bw('hip'),h.bw('hip'),folds=6,fd=.05,cz=-.1,cols=14,edge=ST,er=.05)
    for x,sg in(('L',1),('R',-1)):
        h.shell(h.F_arm(x,1.12,1.82),.17,NV,'leather',3,rim=ST,rimr=.07);h.gloves(1.72,DK) if x=='L' else None
        a=j['la'+x]*.45+j['ha'+x]*.55;d=nz(j['ha'+x]-j['la'+x]);n=nz(np.cross(d,[0,0,1])*sg);n=nz(np.array([sg*.75,.6,-.3])-d*(np.array([sg*.75,.6,-.3])@d))
        for q in(-.55,0,.55):h.plate([(-.16,0),(.16,0),(0,.62-.12*abs(q))],.10,h.bw('lt'+x),CY,'glow',o=a+d*q+n*.52,X=d,Yv=n+d*-.5,bev=.05)
        h.shell(h.F_leg(x,.55,.68),.12,'#4a3040','leather',2);h.shell(np.minimum(h.F_leg(x,.86,1.55),h.z-j['ll'+x][2]+.12),.20,NV,'leather',4,rim=ST,rimr=.06,cover=False)
        w=h.bw(('ua'+x,.6),('cl'+x,.4))
        if x=='L':
            for q in range(3):h.dome(j['uaL']+np.array([.22+.40*q,.30-.42*q,0]),(.6+.2*q,.85-.2*q,0),(0,0,1),(1.12-.10*q,1.0-.08*q,.85),w,NV,'leather',ang=1.2,rim=ST,rimr=.07)
            for q in(-.5,0,.5):h.loft([(*(j['uaL']+[.55,.95,q]),.16,.16,2),(*(j['uaL']+[1.0,1.55,q*1.2]),.10,.10,2),(*(j['uaL']+[1.5,1.95,q*1.3]),.01,.01,2)],w,CY,'glow',n=6,m=8)
    h.boots(1.35,DK,'#0c1020',NV,ST)
    # 수용체 쌍검
    for x in'LR':
        L,Dh,Th,N=h.grip(x);w=h.bw('ha'+x);h.cord([L(0,-1.0),L(0,.8)],w,.18,'#4a3040','leather',m=8);h.ball(L(0,-1.1),.24,w,CY,'glow',10,6)
        h.loft([(*L(-.62,1.05),.13,.13,3),(*L(0,.85),.20,.20,3),(*L(.62,1.05),.13,.13,3)],w,ST,'metal',side=Th,n=7);o=L(0,1.0)
        h.plate([(-.20,0),(.26,0),(.42,1.8),(.42,3.6),(.95,5.6),(.35,4.7),(.06,4.35),(-.10,4.9),(-.62,5.9),(-.38,3.9),(-.26,1.8)],.16,w,'#3a4a78','metal',o=o,X=Dh,Yv=Th,bev=.05)
        h.plate([(.26,.2),(.44,1.8),(.44,3.6),(1.02,5.75),(.62,3.6),(.60,1.8)],.13,w,CY,'glow',o=o,X=Dh,Yv=Th,bev=.04);h.plate([(-.24,.4),(-.32,1.8),(-.44,3.9),(-.70,6.05),(-.58,3.9),(-.44,1.8)],.13,w,CY,'glow',o=o,X=Dh,Yv=Th,bev=.04)
    h.skinmesh();p=Pose(h);p.rot('hip',(1,0,0),8).rot('spine',(1,0,0),14).rot('chest',(0,1,0),20).rot('chest',(1,0,0),8).rot('head',(1,0,0),-24).rot('head',(0,1,0),-16)
    p.aim('R','arm',(-.72,-.62,.25),(.05,.10,.95),grip=(-.75,.62,.25),fd=(.3,-.2,1),curl=80);p.aim('L','arm',(.80,-.50,-.45),(.55,-.35,-.35),grip=(.55,-.15,-.85),fd=(.2,-1,.0),curl=80)
    p.aim('L','leg',(.45,-.72,.62),(.12,-.90,-.42));p.aim('R','leg',(-.42,-.86,-.10),(-.28,-.70,-.66));p.foot={'L':rot((0,1,0),.25),'R':rot((0,1,0),-.55)@rot((1,0,0),.45)}
    return h,p.ground()
