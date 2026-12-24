from fk import *
def dc():   # 수지상세포: 가지 돌기 발톱
    b=body(mus='max',v=.3,sh=1.2);h=Fi('dc',b,'#c8b8d8');A,DK,PP,GL='#9a7aff','#2c1c5a','#5a34b8','#f0b0ff'
    h.suit(DK,.05);h.torso(.35,-.3,A,.20,arm=.05,rim='#e8dcff');h.pecs('#b094ff',.34,rim='#e8dcff');h.abs_('#6a48c8',.26);h.core(h.Y('chest',.2,'neck'),GL,.22,'#e8dcff');h.neckring(PP,.30,rim='#e8dcff')
    h.shoulder('#b094ff',1.02,rim='#e8dcff',layers=2,col2=PP);h.limb('#b094ff',.22,arm=(1.12,1.9),rim='#e8dcff');h.gloves(1.8,DK,.09);h.belt(h.wy+.08,.40,PP,.26,'#e8dcff')
    def tree(o,d,l,r,w,n,R):
        q=o+nz(d)*l;h.spike(o,d,l*1.05,r,w,'#8a64f0','#e0d0ff',seg=6)
        if n:
            for k in range(2):v=nz(nz(d)+R.randn(3)*.62+np.array([0,.25,0]));tree(o+nz(d)*l*(.45+.25*k),v,l*.62,r*.6,w,n-1,R)
    R=np.random.RandomState(5)
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3))
        for v in((sg*.7,1,.1),(sg*1,.7,-.5)):tree(h.j['ua'+x]+np.array([sg*.4,.55,0]),np.array(v),1.3,.17,w,1,R)
        D,N,T=b.hand(x);k=h.j['f1'+x]
        for q in(-.36,-.12,.12,.36):h.spike(k-N*.34+T*q*1.2,D*.95+N*.10,1.85,.12,h.bw('ha'+x),'#e8dcff','#ffffff',bend=0)
    h.flap(-.34,.34,h.wy-.05,h.wy-3.9,1.4,1.55,PP,edge='#e8dcff',col2='#b094ff');h.flap(pi-.45,pi+.45,h.wy-.05,h.wy-3.9,1.4,1.75,PP,edge='#e8dcff',col2='#b094ff')
    for a in(1.1,-1.1):h.flap(a-.36,a+.36,h.wy,h.wy-1.9,1.42,1.8,A,edge='#e8dcff',k='metal',folds=1,fd=0)
    h.limb('#6a48c8',.18,leg=(.3,.82),fr=.5);h.limb('#b094ff',.2,leg=(1.1,1.88),rim='#e8dcff');h.knee('#b094ff',.58,rim='#e8dcff');h.boots(1.72,'#6a48c8','#1c1632',toe='#b094ff',fat=1.06,bk='metal')
    h.hard(A,PP,GL,sw=.92,sh=.085,slant=.26,keel=.20,jaw=.68,brow=.12,chin=.06,vent=2,trim='#e8dcff')
    for sg in(1,-1):
        tree(h.hq(sg*.75,.75,1.05),np.array([sg*.65,1,-.2]),1.35,.19,h.hw,2,R);tree(h.hq(sg*1.4,.35,1.05),np.array([sg*1,.55,-.5]),1.0,.15,h.hw,1,R)
    h.skinmesh();return h,guard(h)
def cv():   # 코로나: 왕관 스파이크 장군
    b=body(mus='max',wt='average',v=.8,sh=1.42,hand=1.24);h=Fi('cv',b,'#a03030');A,DK,RD,GL,PP='#e01c30','#2a1020','#ff3a4a','#ffd23a','#6a2ab0'
    h.suit(DK,.06);h.torso(.3,-.25,A,.24,arm=.05,rim='#ff8a4a');h.pecs('#f42a3c',.42,rim='#ff8a4a');h.abs_('#9a1028',.32);h.neckring('#9a1028',.36,rim='#ff8a4a');h.core(h.Y('chest',.22,'neck'),GL,.28,'#ff8a4a')
    h.shoulder('#f42a3c',1.30,rim='#ff8a4a',layers=2,col2='#9a1028')
    def sp(o,d,l,w):o=np.array(o,float);d=nz(d);h.cord([o,o+d*l*.8],w,[.13,.075],'#ff8a4a','shiny',m=7);h.ball(o+d*l,.21,w,'#ff7a5a','shiny',10,7,col2='#8e1420')
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));o=h.j['ua'+x]+np.array([sg*.12,.05,0])
        for v in((sg*.5,1,.35),(sg*.5,1,-.45),(sg*1,.6,.05),(sg*.95,.25,.6),(sg*.95,.25,-.6)):sp(o+nz(v)*1.05,v,.62,w)
        h.limb('#9a1028',.15,arm=(.35,.86));h.limb('#f42a3c',.26,arm=(1.06,1.92),rim='#ff8a4a')
        a_,c=h.j['la'+x],h.j['ha'+x];d=nz(c-a_);u=nz(np.cross(d,[0,0,1]))
        for q in(.3,.6,.9):h.spike(a_+(c-a_)*q-u*sg*.0+np.array([sg*.55,0,-.35]),(sg*.8,.2,-.7),.8,.15,h.bw('la'+x),'#ff8a4a','#ffd0b0')
    h.gloves(1.85,DK,.10);h.belt(h.wy+.08,.46,'#2e1a20',.28,'#ff8a4a')
    for a0 in(.0,.95,-.95,1.95,-1.95):h.flap(a0-.42,a0+.42,h.wy,h.wy-(2.5 if a0==0 else 1.9),1.44,1.86,A if a0 else '#9a1028',edge='#ff8a4a',k='metal',folds=1,fd=0,hem=lambda a,a0=a0:.22*np.cos((a-a0)*3.6))
    h.limb('#9a1028',.18,leg=(.3,.8),fr=.5);h.limb('#f42a3c',.24,leg=(1.08,1.88),rim='#ff8a4a');h.knee('#f42a3c',.66,rim='#ff8a4a');h.boots(1.72,'#9a1028','#120a0e',toe='#f42a3c',fat=1.14,bk='metal')
    # 찢긴 목도리
    n=h.ny;h.neckring(PP,.55,'cloth',lo=-.2,hi=.35);rows=[]
    for sx in(.55,-.35):
        P=np.array([(sx*.6,n+.1,-.9),(sx*1.2,n-.6,-2.0),(sx*1.8,n-2.4,-2.7),(sx*2.1,n-4.4,-3.3)]);q=cr(P,12);h.sheet([[p+np.array([v*(.42+.02*i),.10*np.sin(v*5+i),0]) for v in np.linspace(-1,1,9)] for i,p in enumerate(q)],np.array([h.bw('chest')]*12),PP,th=.07,col2='#2a1638')
    h.hard(A,'#9a1028',GL,sw=.92,sh=.10,slant=.30,keel=.18,jaw=.50,brow=.18,chin=.16,vent=3,trim='#ff8a4a',big=1.02)
    band(h,-pi,pi,.55,.80,1.16,'#ff8a4a','metal',th=.12) if 0 else None
    for i in range(11):a=-pi+i*2*pi/11+.28;p=h.hq(a,.72,1.08);sp(p,p-h.sk_c+np.array([0,.55,0]),.95 if i%2 else .72,h.hw)
    for a in(.5,-.5,2.4,-2.4):p=h.hq(a,1.15,1.08);sp(p,p-h.sk_c,.7,h.hw)
    h.skinmesh();return h,guard(h,.06)
def fl():   # 인플루엔자: 두건 닌자
    b=body(mus='average',v=.5,sh=1.14);h=Fi('fl',b,'#8fae88');G,DK,LG,GL='#1f9a4a','#10301e','#5ae070','#d8ff4a'
    toonface(h,'#d8ff4a','#0e3a1c',lid=.42,tilt=.34,bt=.30,mouth='flat',jaw=.62,deep='#5a9a00')
    h.shell(np.minimum(h.F_torso(h.wy-.3,h.ny+.2,.3),9),.10,DK,'cloth',2);f=np.minimum(h.F_torso(h.wy+.0,h.ny+.1,.12),np.maximum(.36-np.abs(h.x*.55+(h.y-h.Y('chest',.35,'neck'))*0+.0)*0-9,np.maximum((h.x*1.1-(h.y-h.Y('chest',-.1,'neck'))*.75)-.0,-h.N[:,2]-.1)));h.shell(f,.22,G,'cloth',5,rim=LG,rimr=.05,cover=False)
    f=np.minimum(h.F_torso(h.wy+.0,h.ny+.1,.12),np.maximum(-h.x*1.1-(h.y-h.Y('chest',-.1,'neck'))*.75,-h.N[:,2]-.1));h.shell(f,.28,G,'cloth',5,rim=LG,rimr=.05,cover=False)
    h.pants(h.wy+.2,1.55,'#17482c',.24,sm=4);h.belt(h.wy+.05,.56,'#0f1812',.30,LG)
    for a,l,dx in((2.7,3.4,.2),(3.5,2.7,-.3)):h.flap(a-.2,a+.2,h.wy,h.wy-l,1.45,1.9+dx,'#0f1812',edge=LG,folds=1)
    for a in(.95,-.95):h.flap(a-.42,a+.42,h.wy,h.wy-2.3,1.44,1.85,G,edge=LG,folds=3)
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));h.shell(h.F_arm(x,.1,.8),.13,G,'cloth',3)
        for i in range(4):h.shell(h.F_arm(x,1.02+i*.22,1.16+i*.22),.16,'#0f1812' if i%2 else '#a8d8a0','cloth',3,cover=False)
        h.limb(LG,.2,arm=(1.15,1.75));h.shell(np.minimum(h.F_leg(x,1.2,1.9),9),.15,'#a8d8a0','cloth',2)
        for i in range(4):h.shell(h.F_leg(x,1.24+i*.17,1.30+i*.17),.20,DK,'cloth',3,cover=False)
        o=h.j['ua'+x]+np.array([sg*.12,.05,0])
        for v in((sg*.45,1,.3),(sg*.75,.9,-.1),(sg*1,.5,.25),(sg*.6,.8,-.6),(sg*1.1,.15,-.1)):h.spike(o+nz(v)*.72,v,.95,.20,w,LG,'#d8ffb0',k='shiny')
    h.shoulder(G,.92,rim=LG);h.gloves(1.5,DK,.08);h.boots(1.75,'#16241c','#0a100c',cuff=None)
    # 두건·복면
    h.helm('#1a7a3c',.30,'cloth',face=False,rim=LG,sm=20);h.mask(DK,.14,'cloth',top=-.30,bot=-2.2,w=1.2,sm=4);h.neckring(G,.55,'cloth',lo=-.3,hi=.65)
    h.loft([(0,h.ey+h.S_*.55,h.zc-.7,.8,.6,2),(0,h.ey+h.S_*.50,h.zc-1.35,.5,.42,2),(0,h.ey+h.S_*.25,h.zc-1.95,.24,.22,2),(0,h.ey-h.S_*.15,h.zc-2.35,.03,.03,2)],h.hw,'#1a7a3c','cloth',side=(1,0,0),n=14)
    h.skinmesh();return h,guard(h,low=.1)
def hv():   # HIV: 두건 쌍단검 암살자
    b=body(mus='average',v=.6,sh=1.12);h=Fi('hv',b,'#7a5a68');RD,DK,GY,GL='#f0184a','#1a1424','#3c2e54','#ff5a8a'
    h.suit(DK,.06);h.torso(.35,-.35,GY,.18,arm=.04,rim=RD);h.pecs('#c8103c',.28,rim=RD);h.abs_('#4a3a68',.24,rim=None);h.belt(h.wy+.05,.38,'#241c28',.26,RD);h.core(h.wy+.05,GL,.17,RD,'hip',off=.22)
    h.shoulder(RD,.88,rim='#e85a7a',layers=2,col2='#5e0c20');h.limb('#c8103c',.2,arm=(1.12,1.9),rim=RD);h.gloves(1.8,DK,.08);h.limb(GY,.13,arm=(.35,.8))
    h.coat('#241a38',h.wy+.0,h.wy-4.6,1.4,2.2,col2='#5e0c20',edge=RD,open_=.95,folds=7,fd=.07)
    h.limb('#4a3a68',.16,leg=(.35,.82),fr=.4);h.limb('#c8103c',.18,leg=(1.14,1.86),rim=RD);h.knee(RD,.52,rim='#e85a7a');h.boots(1.6,DK,'#0a090c',cuff=GY,trim=RD,fat=1.05)
    h.hard(GY,'#5e0c20',GL,sw=.86,sh=.075,slant=.34,keel=.18,jaw=.62,brow=.10,vent=3,trim=RD,big=.96);h.helm('#241a38',.42,'cloth',face=False,rim=RD,sm=24);h.neckring('#241a38',.55,'cloth',lo=-.3,hi=.5)
    h.loft([(0,h.ey+h.S_*.55,h.zc-.7,.8,.6,2),(0,h.ey+h.S_*.50,h.zc-1.4,.5,.42,2),(0,h.ey+h.S_*.25,h.zc-2.0,.24,.22,2),(0,h.ey-h.S_*.15,h.zc-2.4,.03,.03,2)],h.hw,'#241a38','cloth',side=(1,0,0),n=14)
    for x in'LR':
        L,D,T,N=h.grip(x);w=h.bw('ha'+x);h.cord([L(0,-.75),L(0,.75)],w,.14,'#241c28','leather',m=8);h.ball(L(0,.8),(.2,.2,.2),w,RD,'metal',8,6);blade(h,L(0,-.75),-T,D,3.0,.24,'#8a5a6a',GL,w,curve=.55,th=.07,tip=.35)
    h.skinmesh();return h,guard(h,low=.1)
