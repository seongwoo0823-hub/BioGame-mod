from toonhead import *
from h1 import FE
def stemcell():
    b=Body(FE(),head=1.44,leg=1.02,hand=1.25,foot=1.25,scale=.94);h=Toon('stemcell',b,'#ffe3dc');j=h.j;h.head(jaw=.90);S=h.S;u=h.u
    PK,LV,MT,YL,WH,GR,GD='#ff9ec4','#b79cf5','#8fe3cf','#ffe27a','#fff8f4','#5fc48a','#f0be5a'
    h.eye('#000');wy=h.Y('hip',.6,'spine');ny=h.Y('neck');h.under(WH,.05)
    h.shell(np.minimum(h.F_torso(h.Y('spine',.1,'chest'),ny-.65,.05),9),.15,PK,'cloth',3,rim=GD,rimr=.06);h.belt(wy,.5,MT,.17,GD);o=h.front(wy,0,.28)
    for i in range(5):a=i*2*pi/5;h.ball(o+np.array([np.sin(a),np.cos(a),0])*.26,(.19,.19,.10),h.bw('hip'),YL,'shiny',10,6)
    h.ball(o+[0,0,.08],.17,h.bw('hip'),PK,'shiny',10,6)
    # 꽃잎 치마 세 겹
    for r1,l,c,n,off in((2.75,3.6,LV,8,.0),(2.45,2.7,MT,8,.39),(2.1,1.8,PK,8,.0)):
        for i in range(n):
            a0=i*2*pi/n+off;rows=[];W=[]
            for t in np.linspace(0,1,9):
                r=[];wd=.50*np.sin(pi*(.16+.80*t))**.7
                for v in np.linspace(-1,1,7):
                    a=a0+v*wd;R=1.12+(r1-1.12)*t**.85+.10*(1-v*v)+.35*t*t*t;r.append((np.sin(a)*R,wy+.1-l*t+.25*t**4+.18*v*v*t,-.05+np.cos(a)*R*1.0))
                rows.append(r);k=min(.75,t*.8);sg=np.clip(.5+np.sin(a0)*.8,0,1);W.append(h.bw('hip')*(1-k)+k*(sg*h.bw('ulL')+(1-sg)*h.bw('ulR')))
            h.sheet(rows,np.array(W),c,th=.09,col2=WH,edge=c,er=.045)
    # 볼록 소매·리본·깃
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.7),('cl'+x,.3));d=nz(j['la'+x]-j['ua'+x]);c=j['ua'+x]+d*.55
        h.lathe([(.35,-.62),(.72,-.42),(.90,.0),(.78,.42),(.48,.66),(.42,.60)],w,WH,'cloth',o=c,d=d,seg=20,cols=[PK,PK,WH,WH,PK,PK])
        h.shell(h.F_arm(x,1.15,1.74),.15,LV,'cloth',3,rim=GD,rimr=.05);h.lathe([(.40,-.1),(.72,.18),(.66,.24),(.38,.0)],h.bw('lt'+x),WH,'cloth',o=j['la'+x]*.75+j['ha'+x]*.25,d=j['la'+x]-j['ha'+x],seg=20)
    for i in range(9):
        a=i*2*pi/9;d=np.array([np.sin(a),0,np.cos(a)]);h.lock([np.array([0,ny+.0,j['neck'][2]])+d*.55,np.array([0,ny+.05,j['neck'][2]])+d*1.05,np.array([0,ny-.35,j['neck'][2]])+d*1.42],[.22,.44,.05],.3,WH,PK,w=h.bw(('chest',.6),('neck',.4)),k='cloth')
    h.ball(h.front(ny-.45,0,.34),(.26,.26,.18),h.bw('chest'),YL,'glow',12,8)
    # 머리: 분홍→보라→민트로 물든 긴 양갈래
    hr='#ff8fbe';h.scalp(hr,front=.56,side=.05,nape=-.55)
    h.tuft([([(a,1.05,1.08),(a*1.1,.66,1.18),(a*1.15,.38,1.15),(a*1.1+.1,.16,1.09)],[.2,.30,.22,.02]) for a in(-.66,-.26,.14,.52)]+[([(s*.8,.9,1.08),(s*1.15,.4,1.17),(s*1.25,-.15,1.15),(s*1.15,-.75,1.08)],[.24,.32,.26,.03]) for s in(-1,1)]+[([(a,.6,1.08),(a,.05,1.17),(a,-.4,1.15),(a,-.8,1.05)],[.3,.42,.36,.05]) for a in(1.9,2.5,3.14,3.8,4.4)],hr,'#ffc9df')
    for s in(-1,1):
        p0=S(s*1.9,.55,1.10);out=np.array([s,0,-.25]);h.lathe([(.26,-.14),(.40,0),(.26,.14)],h.bw('head'),GD,'metal',o=p0,d=out,seg=14)
        for i in range(6):
            a=i*pi/3;v=np.array([0,np.cos(a),np.sin(a)]);q=out*.25;h.lock([p0+q,p0+q+out*.45+v*.95,p0+q+out*1.0+v*1.15,p0+q+out*(1.5)+v*.9+np.array([0,-2.0,-.2]),p0+q+out*1.6+v*.55+np.array([0,-4.0,-.2]),p0+q+out*(1.9+.2*np.cos(a))+v*.25+np.array([0,-5.8,-.5])],[.2,.52,.62,.60,.44,.02],.5,'#ff9ec8',['#8f8cf5','#7fe0cf'][i%2],n=14)
        # 귀 옆 새싹
    # 머리 위 새싹 + 꽃관
    st=S(0,1.45,1.12);h.horn([(st,.13),(st+[.05,.55,0],.10),(st+[-.05,1.0,.05],.08)],h.bw('head'),GR,'shiny',n=10,m=8)
    for s in(-1,1):h.lock([st+[0,.95,.05],st+[s*.45,1.45,.1],st+[s*1.0,1.55,.1],st+[s*1.45,1.25,.05]],[.08,.42,.40,.02],.22,GR,'#bdf5a8',w=h.bw('head'),k='shiny',side=None)
    for i in range(9):
        a=(i-4)*.38;c=S(a,.78-.05*abs(i-4),1.24);cc=[PK,YL,LV,MT][i%4];n_=nz(c-h.HC);x_=nz(np.cross([0,1,0],n_));y_=np.cross(n_,x_)
        if i%2==0:
            for q in range(5):t=q*2*pi/5;h.ball(c+(x_*np.cos(t)+y_*np.sin(t))*.19,.145,h.bw('head'),cc if cc!=YL else WH,'shiny',8,5)
            h.ball(c+n_*.10,.13,h.bw('head'),YL,'shiny',8,5)
        else:h.ball(c,.15,h.bw('head'),GR,'shiny',8,5)
    h.boots(1.45,WH,PK,LV,GD,toe=PK)
    # 상실배 지팡이
    L,Dh,Th,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-4.6),L(.12,-2),L(-.08,1.2),L(0,3.2)],w,.14,'#f3dcae','shiny',m=8);o=L(0,4.6)
    for s in(-1,1):
        d=Dh*s;h.lock([L(0,2.9),L(0,3.2)+d*1.0,L(0,4.3)+d*1.55,L(0,5.5)+d*1.25],[.12,.46,.42,.02],.25,GR,'#c8ffb0',w=w,k='shiny')
    pts=[];
    for i in range(16):
        y=1-2*(i+.5)/16;a=i*2.39996;pts.append(np.array([np.sqrt(1-y*y)*np.cos(a),y,np.sqrt(1-y*y)*np.sin(a)]))
    for i,d in enumerate(pts):h.ball(o+d*.62,.40,w,['#ffb3d1','#cdb8ff','#aef0e0','#fff0a8'][i%4],'shiny',12,8)
    h.ball(o,1.32,w,'#ffd9ef','gel',22,14);h.ball(o,.45,w,'#fffbe0','glow',10,6)
    for q in(-4.6,2.9):h.ball(L(0,q),.24,w,GD,'metal',12,7)
    # 떠다니는 작은 줄기세포
    for x,y,z,r,c in((2.6,1.5,1.0,.42,'#ffb3d1'),(3.1,3.2,-.3,.32,'#aef0e0'),(-2.2,4.6,-1.2,.30,'#cdb8ff')):
        c0=np.array([x,wy+y,z]);h.ball(c0,r,h.bw('hip'),c,'gel',14,9);h.ball(c0,r*.5,h.bw('hip'),c,'shiny',10,6)
    h.skinmesh();p=Pose(h);p.rot('spine',(0,0,1),5).rot('chest',(0,0,1),-8).rot('head',(0,0,1),9)
    p.aim('R','arm',(-.70,-.62,.32),(-.35,.45,.80),grip=(-.10,.99,.10),fd=(.2,0,1),curl=80);p.aim('L','arm',(.80,-.42,.30),(.55,.65,.45),grip=(-.5,.2,.8),fd=(.45,.75,.4),curl=20)
    p.aim('L','leg',(.10,-.98,.16),(.02,-.99,-.10));p.aim('R','leg',(-.10,-.99,-.02),(.10,-.90,-.42));p.foot={'L':rot((0,1,0),.25),'R':rot((0,1,0),-.25)@rot((1,0,0),.5)}
    return h,p.ground()
def muscle():
    b=Body({**mac('male',mus='max',wt='max'),'torso/torso-vshape-incr':1.,'torso/torso-muscle-pectoral-incr':1.} if 0 else {**mac('male',mus='max'),'torso/torso-vshape-incr':1.},head=1.16,hand=2.1,foot=1.6,sh=1.55,leg=.94,scale=1.10)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.62);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.5,1.7,1.3]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.38);thick(b,['ll'+x],'ll'+x,'ft'+x,[1.15,1.5,1.1])
    thick(b,['neck'],'neck','head',1.45);sharpen(b,1.3)
    SK='#e4574a';split(b);h=Toon('muscle',b,SK);j=h.j;h.head(jaw=.98,w=.94,cheek=.08);S=h.S;u=h.u
    DR,LT,GD,BK,WH,BR='#a3231f','#ff9a80','#ffbe3d','#2b1a20','#f8ead8','#5c3320'
    h.eye('#000')
    # 근섬유 줄무늬: 뼈 방향을 따라 흐름
    for x,sg in(('L',1),('R',-1)):
        for a,c,js in(('ua','la',('ua','cl')),('la','ha',('la','lt')),('ul','ll',('ul',)),('ll','ft',('ll',))):
            A=j[a+x];d=nz(j[c+x]-A);q=h.P-A;t=q@d;r=q-t[:,None]*d;e1=nz(np.cross(d,[0,0,1]));e2=np.cross(d,e1);th=np.arctan2(r@e2,r@e1);h.paint(np.clip(np.sin(th*11+.6*np.sin(t*1.4))*2.2-.6,0,1)*np.clip(h.w(*[k_+x for k_ in js]),0,1),DR,.45)
    ch=h.w('chest','spine','cl'+'L','clR');cx=np.abs(h.x);r=np.hypot(cx-2.6,(h.y-h.Y('chest',.5,'neck')));h.paint(np.clip(np.sin((np.arctan2(h.y-h.Y('chest',.6,'neck')-.6,cx-2.8))*22)*2.2-.6,0,1)*ch*(h.y>h.Y('spine',.95,'chest')),DR,.45);h.paint(np.clip(np.sin(h.y*13)*2-.7,0,1)*ch*(h.y<=h.Y('spine',.95,'chest'))*(h.z>j['spine'][2]),DR,.32)
    h.paint(np.clip(h.N[:,2]*.7+h.N[:,1]*.5-.35,0,1)*(1-h.w('head')),LT,.35)
    wy=h.Y('hip',.45,'spine');ny=h.Y('neck');h.pants(wy,.80,BK,.15)
    for x in'LR':h.shell(h.F_leg(x,.66,.80),.26,GD,'cloth',3,cover=False)
    # 챔피언 벨트
    h.belt(wy+.05,.95,BR,.28,GD);f=h.front(wy,0,.40);h.lathe([(1.05,-.10),(1.20,.05),(1.08,.18),(.92,.12),(0,.16)],h.bw('hip'),GD,'metal',o=f,d=(0,0,1),seg=32,cols=[GD,GD,GD,'#d8302c','#d8302c'])
    # 벨트 문장: 아령 모양 근육 다발
    h.loft([(*(f+[-.62,-.0,.18]),.14,.10,2),(*(f+[-.35,0,.22]),.20,.14,2),(*(f+[0,0,.26]),.34,.18,2),(*(f+[.35,0,.22]),.20,.14,2),(*(f+[.62,0,.18]),.14,.10,2)],h.bw('hip'),'#fff0c8','metal',side=(0,1,0),n=14,m=12)
    for s in(-1,1):o=h.front(wy,s*1.35,.36);h.ball(o,(.34,.40,.16),h.bw('hip'),GD,'metal',14,8)
    h.skirt(wy-.3,wy-2.9,.9,1.2,-.62,.62,'#d8302c',h.bw('hip'),h.bw('hip'),folds=5,fd=.04,cols=10,edge=GD,er=.07,cz=.75,zs=1.0)
    # 피스톤 주먹 장갑
    for x,sg in(('L',1),('R',-1)):
        a,e=j['la'+x],j['ha'+x];d=nz(e-a);l=np.linalg.norm(e-a);w=h.bw('lt'+x);R0=.80
        h.lathe([(R0,.10*l),(R0+.22,.14*l),(R0+.26,.40*l),(R0+.18,.46*l),(R0+.18,.70*l),(R0+.34,.76*l),(R0+.36,1.02*l),(R0+.05,1.06*l),(R0-.1,.9*l)],w,BK,'metal',o=a,d=d,seg=22,cols=[GD,GD,'#8d2a26','#8d2a26','#8d2a26',GD,GD,BK,BK])
        L,Dh,Th,N=h.grip(x);wh=h.bw('ha'+x)
        for q in range(4):
            an=q*pi/2+pi/4;v=nz(np.cross(d,[0,0,1]))*np.cos(an)+np.cross(d,nz(np.cross(d,[0,0,1])))*np.sin(an);h.cord([a+d*.44*l+v*1.12,a+d*.60*l+v*1.16,a+d*.74*l+v*1.16],w,.15,WH,'metal',m=8);h.ball(a+d*.44*l+v*1.12,.2,w,GD,'metal',8,5)
        # 큰 쇠주먹(손가락은 안으로 감춤)
        sz=1.12;c=e+d*.80;X=nz(Dh-Th*(Dh@Th));Rm=np.stack([X,Th,np.cross(X,Th)],1);h.cov|=h.w('ha'+x,'f1'+x,'f2'+x,'t1'+x,'t2'+x)>.4;c=e+Dh*.78
        h.loft([(*(c-Dh*.80),.62,.60,3),(*(c-Dh*.45),.92*sz,.82*sz,3.2),(*(c+Dh*.35),1.0*sz,.86*sz,3.4),(*(c+Dh*.70),.90*sz,.76*sz,3)],wh,BK,'metal',side=Th,n=10,m=20)
        for q in range(4):
            t=(q-1.5)*.52;h.loft([(*(c+Th*t+N*s_*.78+Dh*.75*sz),.24,.20,3) for s_ in(-1,-.6,.6,1)],wh,GD,'metal',side=Th,n=6,m=10)
        h.loft([(*(c+Th*1.02-Dh*.25+N*.55),.25,.25,2.5),(*(c+Th*1.05+Dh*.2+N*.62),.29,.29,2.5),(*(c+Th*.75+Dh*.70+N*.95),.26,.26,2.5),(*(c+Th*.25+Dh*.80+N*1.05),.20,.20,2.5)],wh,'#8d2a26','metal',n=10,m=10)
    for x,sg in(('L',1),('R',-1)):
        h.dome(j['ll'+x]+np.array([0,.0,.72]),(0,.1,1),(0,1,0),(1.05,.95,.75),h.bw(('ll'+x,.6),('ul'+x,.4)),GD,ang=1.3,rim='#8d2a26',rimr=.08)
    w=h.bw(('uaL',.6),('clL',.4))
    for q in range(2):h.dome(j['uaL']+np.array([.45+.55*q,.55-.65*q,0]),(.6+.2*q,.85-.25*q,0),(0,0,1),(1.75-.15*q,1.5-.1*q,1.25),w,'#8d2a26','metal',ang=1.2,rim=GD,rimr=.12)
    for a in(-.8,0,.8):h.horn([(j['uaL']+[1.0,1.5,a],.24),(j['uaL']+[1.35,2.1,a*1.15],.16),(j['uaL']+[1.55,2.6,a*1.2],.06)],w,GD,'metal',n=8,m=8)
    # 가슴 띠(왼 어깨 갑옷 고정)
    P=[]
    for t in np.linspace(0,1,12):y=ny-.35-t*(ny-.35-wy-.6);xx=2.0-3.9*t;P.append(h.front(y,xx,.10))
    h.cord(P,np.array([h.bw(('chest',1-t*.8),('spine',t*.8)) for t in np.linspace(0,1,12)]),.24,BR,'leather',sq=.45,m=8,n=20)
    # 상투·머리띠·구레나룻 수염
    hr,hl='#3a1418','#8c2c26';h.scalp(hr,front=.62,side=.12,nape=-.5);t0=S(pi,1.25,1.10);h.lathe([(.30,-.1),(.42,.05),(.30,.22)],h.bw('head'),GD,'metal',o=t0,d=(0,1,-.35),seg=14)
    for i in range(7):a=i*2*pi/7;v=np.array([np.cos(a),0,np.sin(a)]);h.lock([t0+[0,.1,0],t0+[0,.8,-.3]+v*.42,t0+[0,1.55,-.75]+v*.55,t0+[0,2.1,-1.5]+v*.35],[.2,.42,.38,.02],.6,hr,hl,n=10)
    R=[[S(a,.50+.10*t-.12*abs(np.sin(a/2)),1.12) for a in np.linspace(0,2*pi,37)] for t in(-1,-.3,.3,1)];h.sheet(R,h.bw('head'),WH,th=.08)
    for s in(-1,1):h.lock([S(pi+s*.15,.42,1.14),S(pi+s*.3,.1,1.30),S(pi+s*.45,-.45,1.55),S(pi+s*.5,-.9,1.75)],[.12,.26,.26,.05],.2,WH,'#e2c9ae',k='cloth')
    for i in range(9):a=(i-4)*.27;h.tuft([([(a,-.72,1.02),(a*.95,-.92,1.10),(a*.8,-1.12,1.18-.03*abs(i-4))],[.16,.24,.02])],hr,hl)
    for s in(-1,1):h.tuft([([(s*1.35,.1,1.04),(s*1.28,-.35,1.09),(s*1.05,-.70,1.10),(s*.8,-.95,1.10)],[.14,.24,.26,.06])],hr,hl)
    h.boots(1.30,'#8d2a26',BK,BK,GD,toe=GD,fat=1.05)
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),6).rot('chest',(1,0,0),6).rot('chest',(0,1,0),-10).rot('head',(1,0,0),-10).rot('head',(0,1,0),8)
    p.aim('L','arm',(.88,-.42,.30),(-.10,.72,.75),grip=(-.95,.1,.2),fd=(-.05,.75,.65),curl=86);p.aim('R','arm',(-.80,-.62,.20),(-.15,-.25,.95),grip=(.95,.15,.15),fd=(.05,-.2,1),curl=86)
    p.aim('L','leg',(.40,-.86,.42),(.12,-.97,-.22));p.aim('R','leg',(-.42,-.91,-.05),(-.18,-.95,-.28));p.foot={'L':rot((0,1,0),.35),'R':rot((0,1,0),-.6)}
    return h,p.ground()
def fatcell():
    b=Body({**mac('male',wt='max',mus='average')},head=1.18,hand=1.6,foot=1.75,sh=1.55,leg=.72,scale=1.10)
    y=(b.j['spine'][1]+b.j['chest'][1])/2;belly(b,(0,y-.8,b.j['spine'][2]+.45),(3.9,3.9,3.45),amt=1.)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,1.75);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[1.7,1.65,1.2]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.55);thick(b,['ll'+x],'ll'+x,'ft'+x,[1.6,1.6,1.4])
    thick(b,['neck'],'neck','head',1.7);SK='#ffd06a';split(b);h=Toon('fatcell',b,SK);j=h.j;h.head(size=1.0,jaw=1.16,w=1.0,cheek=.14);S=h.S;u=h.u
    OR,GD,WH,RD,BR,HN='#f08a24','#ffcf4a','#fff3dc','#c8402c','#7a4a28','#ffb01f'
    h.fkw=dict(ex=.40,ey=.02,my=-.24,mw=.46,r=.062);h.eye('#000');h.paint(np.clip(h.N[:,2]*.8+.1,0,1)*np.exp(-((h.y-(y-.8))/2.6)**2),'#fff0b8',.55);h.paint(np.clip(-h.N[:,1]-.1,0,1),OR,.45)
    f=h.front(y-1.4,0,.0);h.ball(f+[0,0,.02],(.16,.22,.08),h.bw('spine'),'#d88a30','skin',10,6)   # 배꼽
    wy=h.Y('hip',.35,'spine');ny=h.Y('neck')
    # 샅바 + 새끼줄 허리띠 + 앞치마
    h.pants(wy+.1,.62,WH,.15);A=np.linspace(0,2*pi,40,endpoint=False);yy=wy+.15
    ring=[];r_=h.P[(np.abs(h.y-yy)<.30)&(h.w('hip','spine','chest','ulL','ulR')>.6)];an=np.arctan2(r_[:,0],r_[:,2]-j['hip'][2]);rad=np.hypot(r_[:,0],r_[:,2]-j['hip'][2])
    for a in A:q=np.abs((an-a+pi)%(2*pi)-pi)<.25;ring.append((a,(rad[q].max() if q.any() else 2.3)+.20))
    rr=np.array([r for _,r in ring]);rr=(np.roll(rr,1)+rr+np.roll(rr,-1))/3
    for ph in(0,pi):h.cord([np.array([np.sin(a)*r+.0,yy+.17*np.sin(a*12+ph),j['hip'][2]+np.cos(a)*r+.17*np.cos(a*12+ph)*0]) for a,r in zip(np.linspace(0,2*pi,120,endpoint=False),np.interp(np.linspace(0,2*pi,120,endpoint=False),np.r_[A,2*pi],np.r_[rr,rr[0]]))],h.bw('hip'),.26,'#e8c27a' if ph else '#d6a552','cloth',closed=True,m=7,n=120)
    fz=j['hip'][2]+rr[0]
    for i in range(5):   # 종이 장식(번개꼴)
        a=(i-2)*.42;r=np.interp(a%(2*pi),np.r_[A,2*pi],np.r_[rr,rr[0]])+.24;o=np.array([np.sin(a)*r,yy-.25,j['hip'][2]+np.cos(a)*r]);h.plate([(-.24,0),(.16,0),(.16,-.45),(.42,-.45),(.12,-1.05),(.34,-1.05),(-.12,-1.75),(-.08,-1.2),(-.30,-1.2),(-.10,-.6),(-.34,-.6)],.05,h.bw('hip'),WH,'cloth',o=o,X=(np.cos(a),0,-np.sin(a)),bev=.0)
    h.skirt(yy-.1,yy-3.0,1.2,1.35,-.55,.55,RD,h.bw('hip'),h.bw('hip'),folds=6,fd=.03,cols=12,edge=GD,er=.08,cz=fz-1.15,zs=1.,legs=False)
    # 꿀 같은 지방 방울 어깨
    for x,sg in(('L',1),('R',-1)):
        w=h.bw(('ua'+x,.6),('cl'+x,.4));o=j['ua'+x]+np.array([sg*.35,.45,0]);h.dome(o,(sg*.55,.85,0),(0,0,1),(1.95,1.75,1.45),w,HN,'shiny',ang=1.25,wav=lambda p:.16*np.sin(p*5))
        for q,(dx,dy,dz,r) in enumerate(((.7,1.05,.7,.52),(1.25,.45,-.2,.44),(.35,1.35,-.6,.40),(1.0,.2,1.1,.30))):h.ball(o+np.array([sg*dx,dy,dz]),r,w,'#ffe07a','gel',14,9);h.ball(o+np.array([sg*dx,dy,dz]),r*.55,w,'#fff6c8','shiny',10,6)
        h.shell(h.F_arm(x,1.38,1.80),.18,RD,'cloth',3,rim=GD,rimr=.09)
        h.shell(h.F_leg(x,1.25,1.72),.16,WH,'cloth',3,cover=False,rim=GD,rimr=.05)
    # 목걸이 구슬
    for i in range(17):a=2*pi*i/17;c=np.array([np.sin(a)*1.75,ny-.15-.75*max(0,np.cos(a))-.1,j['neck'][2]+.1+np.cos(a)*1.55]);q=h.front(c[1],c[0],.18) if np.cos(a)>.15 else c;h.ball(q,.27 if i else .42,h.bw('chest'),RD if i%2 else GD,'shiny',10,7)
    # 등의 황금 기름방울
    bk=h.back(h.Y('chest',.2,'neck'),0,.95);w=h.bw('chest');h.loft([(*(bk+[0,-1.75,0]),.05,.05,2),(*(bk+[0,-1.5,0]),.95,.80,2),(*(bk+[0,-.55,0]),1.65,1.25,2),(*(bk+[0,.45,0]),1.35,1.05,2),(*(bk+[0,1.4,-.1]),.70,.60,2),(*(bk+[0,2.3,-.35]),.24,.22,2),(*(bk+[.1,2.9,-.75]),.03,.03,2)],w,HN,'shiny',n=22,m=20,col2='#ffe88a');h.ball(bk+[.55,.3,-1.0],(.24,.5,.12),w,'#fffbe6','glow',10,7)
    # 상투
    hr,hl='#4a2a16','#9a5c2c';h.scalp(hr,front=.62,side=.16,nape=-.45);t0=S(0,1.5,1.08);h.tuft([([(a,.60,1.03),(a*1.1,.85,1.13),(a*1.3,1.15,1.14),(a*1.6,1.45,1.06)],[.14,.34,.34,.12]) for a in(-1.3,-.8,-.35,.1,.55,1.0,1.4)],hr,hl)
    h.lathe([(.26,-.12),(.36,0),(.26,.16)],h.bw('head'),RD,'cloth',o=t0,seg=14);h.loft([(*(t0+[0,.05,-.1]),.24,.24,2),(*(t0+[0,.55,-.15]),.40,.36,2),(*(t0+[0,.85,.15]),.52,.34,2),(*(t0+[0,.85,.75]),.46,.26,2),(*(t0+[0,.70,1.1]),.12,.08,2)],h.bw('head'),hr,'hair',col2=hl,n=14,m=12)
    # 나막신
    for x in'LR':
        a=j['ft'+x];d=nz((j['to'+x]-a)*[1,0,1]);sd=np.array([d[2],0,-d[0]]);pt=(h.P[(h.w('ft'+x,'to'+x)>.5)]-a)@d;k=(pt.max()-pt.min()+.25)/3.45;c=a*[1,0,1]+d*(pt.max()+pt.min())/2;w=h.bw('ft'+x)
        h.plate([(a_*1.15,b_*k) for a_,b_ in((-.85,-1.7),(.85,-1.7),(.95,1.2),(.7,1.75),(-.7,1.75),(-.95,1.2))],.24,w,BR,'leather',o=c+[0,-.12,0],X=sd,Yv=d,bev=.05)
        for q in(-.85,.75):h.plate([(-.8,-.18),(.8,-.18),(.8,.18),(-.8,.18)],.5,w,'#5a341c','leather',o=c+d*q*k+[0,-.46,0],X=sd,Yv=d,bev=.04)
        for s in(-1,1):h.cord([c+sd*s*1.0+d*-.35*k+[0,.05,0],c+sd*s*.75+d*.2*k+[0,.80,0],c+d*.75*k+[0,.78,0],c+d*1.1*k+[0,.1,0]],w,.12,RD,'cloth')
    h.skinmesh();p=Pose(h);p.rot('spine',(1,0,0),4).rot('head',(0,0,1),-4)
    p.aim('L','arm',(.88,-.30,.40),(.20,.35,.90),grip=(-.2,.95,.1),fd=(-.05,.85,.5),curl=10);p.aim('R','arm',(-.90,-.42,.20),(-.35,-.50,.80),grip=(.4,.1,.9),fd=(-.2,-.25,.95),curl=22)
    p.aim('L','leg',(.55,-.80,.30),(.10,-.98,-.12));p.aim('R','leg',(-.55,-.82,.15),(-.12,-.98,-.14));p.foot={'L':rot((0,1,0),.45),'R':rot((0,1,0),-.55)}
    return h,p.ground()
