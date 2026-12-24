from fk import *
def big(sh=1.75,wt='average',arm=1.22,k=1.3,**q):
    b=body(mus='max',wt=wt,v=1.,sh=sh,hand=q.pop('hand',1.5),foot=1.35,leg=.98,head=1.02,arm=arm,**q)
    for x in'LR':thick(b,['ua'+x],'ua'+x,'la'+x,k);thick(b,['la'+x,'lt'+x],'la'+x,'ha'+x,[k,k*1.12,k]);thick(b,['ul'+x],'ul'+x,'ll'+x,1.2);thick(b,['ll'+x],'ll'+x,'ft'+x,1.22)
    return split(b,.16)
def mp():   # 대식세포: 거대한 위족 주먹
    b=big(1.9,'max',1.28,1.36,hand=1.75);h=Fi('mp',b,'#e8d8b8');A,DK,OR,GL='#f0e2c4','#5a4030','#ff8a14','#ffd23a'
    h.suit('#b89a68',.05);h.torso(.25,-.2,A,.24,arm=.10,rim='#8a5a24');h.pecs('#f6ead0',.44,rim='#8a5a24');h.abs_('#d2b98c',.36,rows=3);h.neckring('#d2b98c',.42,rim='#8a5a24')
    h.shoulder('#f6ead0',1.55,rim='#8a5a24',layers=2,col2='#d2b98c',lift=.12);h.limb('#d2b98c',.2,arm=(.4,.88));h.belt(h.wy+.1,.55,DK,.30,'#c98a2c')
    h.limb('#f6ead0',.24,leg=(.2,.82),fr=.7,rim='#8a5a24');h.limb('#f6ead0',.28,leg=(1.10,1.86),rim='#8a5a24');h.knee('#f6ead0',.75,rim='#8a5a24');h.boots(1.7,'#d2b98c',DK,toe='#f6ead0',fat=1.18,bk='metal')
    for x in'LR':   # 끓는 주먹
        h.shell(h.F_arm(x,1.05,9),.24,'#ff7a1a','shiny',3,cover=True);R=np.random.RandomState(3 if x=='L' else 5);a,c=h.j['la'+x],h.j['ha'+x]
        for i in range(17):u=R.uniform(.15,1.25);v=nz(R.randn(3));p=a+(c-a)*u;d=nz(c-a);v=nz(v-d*(v@d));h.ball(p+v*(.62+.10*u),R.uniform(.16,.34),h.bw('la'+x if u<.5 else 'lt'+x if u<.95 else 'ha'+x),GL if i%2 else OR,'glow' if i%2 else 'shiny',10,7)
        h.shell(h.F_arm(x,.96,1.10),.42,'#8a5a24','metal',4,rim='#c98a2c')
    for sg in(1,-1):h.lathe([(.36,-.08),(.36,.05),(.27,.12)],h.bw('chest'),'#8a5a24','metal',o=h.front(h.Y('chest',.42,'neck'),sg*.95,.40),d=(sg*.25,0,1));h.ball(h.front(h.Y('chest',.42,'neck'),sg*.95,.46),.24,h.bw('chest'),GL,'glow',12,8)
    h.core(h.wy+1.35,GL,.30,'#8a5a24',w='spine',off=.38);h.hard('#f6ead0','#b89a68',GL,sw=.92,sh=.12,slant=.16,keel=.05,jaw=.30,brow=.16,chin=.16,big=1.02,trim='#8a5a24',vent=2);h.pods('#8a5a24',GL,.33)
    h.skinmesh();return h,guard(h,.12)
def mc():   # 비만세포: 과립 중장갑
    b=big(1.85,'max',1.2,1.32,hand=1.7);h=Fi('mc',b,'#d8a070');A,NV,OR,GL='#ff9a1e','#24386e','#ffb52e','#ffe05a'
    h.suit(NV,.06);h.torso(.3,-.3,'#3454a0',.22,arm=.05,rim=A);h.pecs('#4064b8',.42,rim=A);h.abs_('#2a4484',.34,rows=3);h.belt(h.wy+.1,.55,'#5a3a1c',.30,OR)
    h.shoulder(A,1.62,rim='#7d4c12',layers=2,col2='#9a5f18',lift=.15)
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));o=h.j['ua'+x]+np.array([sg*.12,.15,0])
        for a,e in[(q*pi/3+.2,.9) for q in range(6)]+[(q*pi/4,.35) for q in range(8)]+[(0,1.5)]:d=np.array([np.cos(e)*np.cos(a),np.sin(e),np.cos(e)*np.sin(a)]);d=nz(d+np.array([sg*.45,.2,0]));h.ball(o+d*1.38,.27,w,OR,'shiny',10,7,col2='#a85c10')
        h.limb(A,.30,arm=(1.05,1.95));h.shell(h.F_arm(x,1.8,9),.26,'#9a5f18','metal',3);a_,c=h.j['la'+x],h.j['ha'+x]
        for i in range(8):an=i*pi/4;d=nz(c-a_);u=nz(np.cross(d,[0,0,1]));v=np.cross(d,u);h.ball(a_+(c-a_)*(.42 if i%2 else .72)+(u*np.cos(an)+v*np.sin(an))*.88,.22,h.bw('la'+x),OR,'shiny',9,6,col2='#a85c10')
        k=h.j['f1'+x];D,N,T=b.hand(x)
        for q in(-.42,-.14,.14,.42):h.ball(k-N*.42+T*q*1.1,(.17,.17,.17),h.bw('ha'+x),GL,'metal',8,6)
    h.limb('#3454a0',.2,leg=(.2,.8),fr=.6);h.limb(A,.26,leg=(1.12,1.86),rim='#7d4c12');h.knee(OR,.78,rim='#7d4c12');h.boots(1.7,NV,'#141a28',toe=A,fat=1.18)
    h.hard('#3454a0','#26304a',GL,sw=.98,sh=.13,slant=.18,keel=.10,jaw=.34,brow=.16,chin=.14,big=1.03,trim=OR,vent=3);h.pods(OR,None,.38,k='shiny');h.fin(OR,.6,.15)
    h.skinmesh();return h,guard(h,.12)
def ms():   # MRSA: 포도알 어깨의 싸움꾼
    b=big(1.7,'average',1.14,1.22,hand=1.5);h=Fi('ms',b,'#a8c04a');GD,PP,DK='#d9a81e','#3f3048','#1c1820'
    h.paint(np.clip(np.sin(h.P[:,0]*3.1+1)*np.sin(h.P[:,1]*2.3)*np.sin(h.P[:,2]*2.9)*2-.4,0,1),'#c9a83a',.7);h.paint(np.clip(np.sin(h.P[:,0]*2.1+3)*np.sin(h.P[:,1]*1.7+1)*2-.9,0,1),'#5e6636',.8)
    toonface(h,'#ffd23a','#3a3a1c',lid=.40,tilt=.34,bt=.34,mouth='grin',jaw=1.0,w=.92,mw=.30,mc='#2a2010',deep='#a86a00')
    h.shell(np.minimum(h.F_torso(h.wy-.3,h.ny-.75,.02),9),.09,'#2b2432','cloth',1);h.pants(h.wy+.15,1.72,PP,.16);h.belt(h.wy+.02,.6,'#4a3018',.26,GD);h.lathe([(.42,-.05),(.42,.06),(.30,.12)],h.bw('hip'),GD,'metal',o=h.front(h.wy+.02,0,.30),d=(0,0,1));h.ball(h.front(h.wy+.02,0,.36),(.26,.26,.12),h.bw('hip'),'#fff0a0','glow',12,8)
    for x in'LR':
        sg=1 if x=='L' else -1;o=h.j['ua'+x]+np.array([sg*.1,.25,0]);w=h.bw(('ua'+x,.6),('cl'+x,.4));R=np.random.RandomState(7+sg)
        for i in range(24):v=nz(R.randn(3)+np.array([sg*.35,.7,0]));h.ball(o+v*R.uniform(.72,1.12),R.uniform(.34,.52),w,GD,'shiny',12,8,col2='#8a5f0c')
        h.limb(GD,.26,arm=(1.05,1.95),rim='#8a5f0c');h.shell(h.F_arm(x,1.82,9),.2,'#b98a16','metal',3);a_,c=h.j['la'+x],h.j['ha'+x]
        for i in range(9):an=i*2*pi/3;d=nz(c-a_);u=nz(np.cross(d,[0,0,1]));v=np.cross(d,u);h.ball(a_+(c-a_)*(.25+.24*(i//3))+(u*np.cos(an+i*.5)+v*np.sin(an+i*.5))*.72,.19,h.bw('la'+x),'#ffe27a','shiny',9,6)
        h.shell(np.minimum(h.F_arm(x,.55,.68),9),.12,'#4a3018','leather',2)
    h.shell(np.minimum(np.minimum(.28-np.abs((h.x*.8+h.y-h.Y('chest',.2,'neck'))),(.5-h.w('neck','head'))*2),np.minimum(h.y-h.wy,(h.bodyw-.5)*2)),.17,'#4a3018','leather',5,rim=GD,rimr=.04,cover=False)
    h.boots(1.38,'#33261c','#15100c',cuff='#5a4028',trim=GD,fat=1.15);h.limb('#2b2432',.24,leg=(.88,1.12))
    for a,e in((.3,1.0),(-.5,.9),(2.6,.8),(1.7,1.0)):h.ball(h.hq(a,e,1.0),.13,h.hw,GD,'shiny',8,6)
    h.skinmesh();return h,guard(h,.10)
def bc():   # B세포: 항체 기사
    b=body(mus='max',v=.5,sh=1.28);h=Fi('bc',b,'#e8c0a0');W,DK,BL,GD,GL='#e6ebf4','#26345a','#1f62e0','#ffc21e','#7ad8ff'
    h.suit(DK,.05);h.torso(.3,-.25,W,.22,arm=.05,rim=GD);h.pecs('#f4f7fd',.38,rim=GD);h.abs_('#a4b4d0',.30);h.neckring('#a4b4d0',.32,rim=GD)
    h.yab(h.front(h.Y('chest',.40,'neck'),0,.52),(1,0,0),(0,1,.05),.62,h.bw('chest'),GD);h.shoulder('#f4f7fd',1.15,rim=GD,layers=3,col2=BL)
    h.limb('#a4b4d0',.14,arm=(.35,.86));h.limb('#f4f7fd',.26,arm=(1.08,1.92),rim=GD);h.gloves(1.85,DK,.09);h.belt(h.wy+.08,.42,'#5a4418',.28,GD);h.core(h.wy+.08,GL,.2,GD,'hip',off=.24)
    h.coat('#e4eaf4',h.wy+.0,h.wy-5.6,1.42,2.45,col2='#6d86b8',edge=GD,open_=.72,folds=8,fd=.06);h.flap(-.26,.26,h.wy-.05,h.wy-3.1,1.42,1.55,BL,edge=GD,folds=1)
    h.limb('#a4b4d0',.18,leg=(.25,.8),fr=.5);h.limb('#f4f7fd',.22,leg=(1.1,1.88),rim=GD);h.knee('#f4f7fd',.62,rim=GD);h.boots(1.72,'#a4b4d0','#26324a',toe='#f4f7fd',fat=1.1,bk='metal')
    h.hard(W,'#a4b4d0',GL,sw=.86,sh=.085,slant=.16,keel=.20,jaw=.62,brow=.10,tslot=.52,vent=3,trim=GD,up=1.04)
    for sg in(1,-1):
        p=h.HM(sg*1.6,.05,.02);h.spike(p,(sg*.30,1,-.55),1.7,.26,h.hw,GD,'#fff0b8',bend=.1);h.ball(p,(.16,.34,.34),h.hw,BL,'metal',12,8)
    h.spike(h.HM(0,.32,.02),(0,1,-.25),1.35,.20,h.hw,GD,'#fff0b8');h.skinmesh();return h,guard(h)
def eo():   # 호산구: 창병
    b=body(mus='max',v=.5,sh=1.28);h=Fi('eo',b,'#e8c0a0');A,DK,RD,GL,GD='#ff9ab4','#5a2444','#f02848','#ff5a8a','#ffd890'
    h.suit(DK,.05);h.torso(.3,-.25,A,.22,arm=.05,rim=GD);h.pecs('#ffb8ca',.36,rim=GD);h.abs_('#d8628a',.30);h.neckring('#d8628a',.32,rim=GD);h.core(h.Y('chest',.25,'neck'),GL,.25,GD)
    h.shoulder('#ffb8ca',1.22,rim=GD,layers=2,col2='#d8628a')
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));o=h.j['ua'+x]+np.array([sg*.12,.05,0])
        for a,e in[(q*pi/2.5+.3,.75) for q in range(5)]+[(q*pi/3,.2) for q in range(6)]+[(0,1.5)]:d=np.array([np.cos(e)*np.cos(a),np.sin(e),np.cos(e)*np.sin(a)]);d=nz(d+np.array([sg*.6,.3,0]));h.ball(o+d*1.08,.17,w,RD,'shiny',9,6,col2='#6e0c1c')
    h.limb('#d8628a',.14,arm=(.35,.86));h.limb('#ffb8ca',.24,arm=(1.1,1.92),rim=GD);h.gloves(1.85,DK,.09);h.belt(h.wy+.08,.42,'#6a3a2a',.28,GD)
    for a0 in(0,1.05,-1.05,2.1,-2.1,pi):h.flap(a0-.48,a0+.48,h.wy,h.wy-2.0,1.42,1.95,'#ffb8ca' if abs(a0)<.1 or abs(a0)>2 else A,edge=GD,k='metal',folds=1,fd=0,hem=lambda a,a0=a0:.14*np.cos((a-a0)*3.2))
    h.limb('#d8628a',.18,leg=(.3,.8),fr=.5);h.limb('#ffb8ca',.22,leg=(1.1,1.88),rim=GD);h.knee('#ffb8ca',.62,rim=GD);h.boots(1.72,'#d8628a','#2e1824',toe='#ffb8ca',fat=1.1,bk='metal')
    h.hard(A,'#ffb8ca','#ff5a78',sw=.90,sh=.15,slant=.04,keel=.06,jaw=.46,brow=.12,vent=2,trim=GD);h.pods(RD,None,.38,k='shiny')
    for i in range(6):e=.6+i*.38;p=h.HM(0 if e<1.57 else pi,(e if e<1.57 else pi-e)/(pi/2),.10);h.ball(p,.21-.015*i,h.hw,RD,'shiny',9,6,col2='#6e0c1c')
    L,D,T,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-5.2),L(0,5.6)],w,.14,'#7a4a3a','leather',m=8);h.lathe([(.16,5.2),(.34,5.4),(.34,5.65),(.2,5.8)],w,GD,'metal',o=L(0,0),d=T,seg=14)
    h.loft([(*L(0,5.7),.18,.12,2),(*L(0,6.3),.48,.12,2),(*L(0,7.2),.34,.09,2),(*L(0,8.5),.02,.02,2)],w,'#c4ccd8','metal',side=D,n=12,m=8);h.ball(L(0,5.5),.26,w,GL,'glow',10,7);h.spike(L(0,-5.1),-T,.8,.15,w,GD)
    h.skinmesh();return h,guard(h)
