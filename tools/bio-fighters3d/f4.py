from fk import *
def eb():   # 에볼라: 갈비뼈 코트와 채찍
    b=body(mus='max',v=.4,sh=1.22);h=Fi('eb',b,'#3a2420');BK,RD,OR,GL='#241618','#b8241a','#ff7a1a','#ffd23a'
    h.suit('#2a1a18',.05);h.torso(.35,-.3,'#4a2620',.16,arm=.05)
    for i in range(5):   # 갈비뼈
        y=h.wy+1.0+i*.62
        for sg in(1,-1):P=[h.front(y-.25*u*0+.18*np.sin(u*pi),sg*(.14+u*(1.05+.08*i)),.24) for u in np.linspace(0,1,5)];h.cord(P,h.bw(('chest',.6),('spine',.4)) if i<2 else h.bw('chest'),[.11,.10,.09,.07,.03],GL if i%2==0 else OR,'glow',m=7)
    h.cord([h.front(h.wy+.9,0,.26),h.front(h.wy+2.2,0,.28),h.front(h.wy+3.6,0,.28)],h.bw('chest'),.10,OR,'glow',m=7)
    f=np.minimum(h.F_torso(h.wy-.1,h.ny+.28,.9),np.maximum(np.abs(h.x)-1.0,-h.N[:,2]+.1));h.shell(f,.30,RD,'leather',5,rim=OR,rimr=.05,cover=False)
    for x in'LR':h.shell(h.F_arm(x,.05,1.70),.20,RD if x=='L' else '#a01c14','leather',4,rim=OR,rimr=.05);h.limb(BK,.26,arm=(1.2,1.62))
    h.coat('#a01c14',h.wy+.05,h.wy-5.7,1.4,2.6,col2=BK,edge=OR,open_=.75,folds=8,fd=.08,k='leather');h.neckring(RD,.44,'leather',rim=OR,lo=-.2,hi=.75);h.shoulder(BK,1.0,rim=OR,layers=2,col2=RD)
    h.belt(h.wy+.05,.42,BK,.34,OR);h.core(h.wy+.05,GL,.2,OR,'hip',off=.32);h.gloves(1.6,BK,.09);h.pants(h.wy+.1,1.7,'#1a1212',.12);h.limb('#4a2620',.2,leg=(1.1,1.85),rim=OR);h.knee('#4a2620',.56,rim=OR);h.boots(1.7,BK,'#0c0808',toe='#4a2620',fat=1.08)
    h.hard('#2a1c1a','#160e0e',GL,sw=.92,sh=.085,slant=.36,keel=.18,jaw=.56,brow=.14,vent=3,trim=OR)
    # 실처럼 말린 꼭대기(필로바이러스)
    p=h.hq(pi,1.35,1.05);h.cord(cr(np.array([p,p+np.array([.1,.75,-.2]),p+np.array([.5,1.25,-.5]),p+np.array([.95,.9,-.9]),p+np.array([.65,.35,-1.1]),p+np.array([.3,.6,-1.0])]),30),h.hw,[.24,.24,.22,.20,.16,.05],BK,'shiny',m=9,n=30)
    for sg in(1,-1):h.spike(h.hq(sg*1.2,.5,1.05),(sg*.8,.8,-.5),.95,.17,h.hw,OR,GL)
    L,D,T,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-.9),L(0,1.0)],w,.17,BK,'leather',m=8);h.ball(L(0,1.05),.22,w,OR,'metal',9,6)
    q=[L(0,1.05)];P=[];
    for i in range(46):a=i*.42;P.append(L(.15+np.sin(a)*(1.15-.006*i),1.5+.4-np.cos(a)*(1.15-.006*i),.16*i/10-.3))
    h.cord([q[0]]+P,w,[.13]+[.12]*40+[.05],'#8e2a16','shiny',m=7,n=70)
    for i in range(2,46,4):h.ball(P[i],.17,w,GL,'glow',7,5)
    h.skinmesh();return h,guard(h)
def ec():   # 대장균 O157: 편모 킥복서
    b=body(mus='max',v=.5,sh=1.22);h=Fi('ec',b,'#5a8a4a');G,DK,LG,GL='#28b03c','#10281a','#7af050','#eaff4a'
    h.suit(DK,.06);h.torso(.35,-.3,G,.20,arm=.05,rim=LG);h.pecs('#3cd04c',.34,rim=LG);h.abs_('#177a34',.28);h.core(h.Y('chest',.22,'neck'),GL,.22,LG);h.neckring('#177a34',.30,rim=LG)
    h.shoulder('#3cd04c',.98,rim=LG,layers=2,col2='#177a34');h.limb('#177a34',.14,arm=(.35,.82));h.limb('#3cd04c',.22,arm=(1.1,1.9),rim=LG);h.gloves(1.8,DK,.10);h.belt(h.wy+.06,.40,'#1c2a20',.26,LG)
    h.limb('#177a34',.2,leg=(.25,.82),fr=.6,rim=LG);h.limb('#3cd04c',.26,leg=(1.08,1.88),rim=LG);h.knee(LG,.64,rim='#177a34');h.boots(1.7,'#177a34','#0c140e',toe=LG,fat=1.18,bk='metal')
    for x in'LR':
        a_,c=h.j['ll'+x],h.j['ft'+x]
        for q in(.35,.6):h.ball(a_+(c-a_)*q+np.array([0,0,.72]),(.16,.22,.10),h.bw('ll'+x),GL,'glow',9,6)
    h.hard(G,'#177a34',GL,sw=.98,sh=.12,slant=.16,keel=.14,jaw=.48,brow=.12,vent=3,trim=LG);h.pods(LG,GL,.32)
    for i,(a,e) in enumerate(((pi,.9),(pi-.6,.6),(pi+.6,.6),(pi,.25))):
        p=h.hq(a,e,1.05);d=nz(p-h.sk_c);P=[p]+[p+d*(.5+.28*k)+np.array([.30*np.sin(k*.9+i),-.10*k*k*.32+.25,-.05*k]) for k in range(1,9)];h.cord(cr(np.array(P),34),h.bw(('head',.7),('chest',.3)),[.19,.17,.15,.13,.10,.04],LG if i%2 else '#3cd04c','shiny',m=8,n=34)
    h.skinmesh();return h,guard(h)
def sa():   # 살모넬라: 독침 창
    b=body(mus='average',v=.5,sh=1.14);h=Fi('sa',b,'#9a6a50');A,DK,OR,GL,ST='#f0581c','#241c28','#ffa02c','#ffe04a','#7c88a0'
    h.suit(DK,.06);h.torso(.35,-.3,ST,.18,arm=.05,rim=OR);h.pecs(A,.30,rim=OR);h.abs_('#4e5870',.26);h.neckring('#4e5870',.28,rim=OR);h.core(h.Y('chest',.18,'neck'),GL,.18,OR)
    h.shoulder(A,.92,rim=OR,layers=2,col2='#a83a10');h.limb('#4e5870',.13,arm=(.35,.82));h.limb(A,.21,arm=(1.1,1.9),rim=OR);h.gloves(1.8,DK,.08);h.belt(h.wy+.05,.38,'#33241c',.25,OR)
    for a0 in(.9,-.9,2.2,-2.2):h.flap(a0-.36,a0+.36,h.wy,h.wy-1.5,1.4,1.7,A,edge=OR,k='metal',folds=1,fd=0)
    h.limb('#4e5870',.17,leg=(.3,.82),fr=.5);h.limb(A,.20,leg=(1.1,1.88),rim=OR);h.knee(OR,.54,rim='#a83a10');h.boots(1.7,'#4e5870','#121014',toe=A,fat=1.06,bk='metal')
    h.hard(ST,A,GL,sw=.96,sh=.09,slant=.20,keel=.16,jaw=.56,brow=.12,vent=3,trim=OR);h.pods(OR,None,.28)
    for i in range(9):
        a=pi+(i-4)*.36;e=.75-.12*abs(i-4)+(.3 if i%2 else 0);p=h.hq(a,e,1.05);d=nz(p-h.sk_c);P=[p]+[p+d*(.35*k)+np.array([.16*np.sin(k*1.4+i*1.3),.32*np.sin(k*.6)-.05*k*k*.45,-.05*k]) for k in range(1,7)];h.cord(cr(np.array(P),26),h.hw,[.13,.12,.10,.08,.03],OR if i%2 else '#8a3a18','shiny',m=7,n=26);h.ball(P[-1],.10,h.hw,GL,'glow',7,5)
    # 등 연료통
    for sg in(1,-1):o=h.back(h.Y('chest',.1,'neck'),sg*.5,.45);h.lathe([(0,-1.05),(.34,-.95),(.38,-.5),(.38,.5),(.30,.85),(0,.95)],h.bw('chest'),OR,'metal',o=o,seg=16,cols=['#33241c',OR,GL,OR,'#33241c'])
    L,D,T,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-3.4),L(0,2.2)],w,.14,ST,'metal',m=8);h.lathe([(.14,1.4),(.44,1.5),(.46,1.7),(.40,1.8),(.40,3.3),(.46,3.4),(.40,3.6),(.12,3.9)],w,ST,'metal',o=L(0,0),d=T,seg=16,cols=[OR,OR,ST,'#ff9a3c','#ff9a3c',OR,ST]);h.ball(L(0,2.55),(.42,.42,.42),w,GL,'glow',12,8)
    h.spike(L(0,3.8),T,3.0,.12,w,'#dfe6f0','#ffffff');h.ball(L(0,-3.45),.22,w,OR,'metal',8,6)
    h.skinmesh();return h,guard(h,low=.1)
def pl():   # 말라리아 원충: 해골 낫 악귀
    b=body(mus='max',wt='min' if 0 else 'average',v=.7,sh=1.24);h=Fi('pl',b,'#d8a890');BN,DK,RD,GL='#fff0cc','#3a2430','#d01c34','#ff4a4a'
    h.paint(np.clip(np.sin(h.P[:,1]*2.6+h.P[:,0]*1.4)*np.sin(h.P[:,2]*3+h.P[:,0]*2)*1.8-.5,0,1),'#7a5e50',.75)
    for i in range(4):   # 갈비 갑옷
        y=h.wy+1.55+i*.58
        for sg in(1,-1):h.cord([h.front(y+.16*np.sin(u*pi),sg*(.16+u*1.1),.14) for u in np.linspace(0,1,5)],h.bw('chest') if i>1 else h.bw(('chest',.6),('spine',.4)),[.14,.13,.12,.10,.04],BN,'shiny',m=7)
    h.cord([h.front(h.wy+1.3,0,.16),h.front(h.wy+2.6,0,.2),h.front(h.wy+3.5,0,.2)],h.bw('chest'),.15,BN,'shiny',m=7);h.neckring(BN,.22,'shiny',lo=-.2,hi=.1)
    h.shoulder(BN,1.05,k='shiny',layers=2,col2='#d8bc8c')
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));o=h.j['ua'+x]+np.array([sg*.3,.4,0])
        for v in((sg*.5,1,.3),(sg*.8,.9,-.3)):h.spike(o,v,1.45,.22,w,BN,'#fff6de',k='shiny',bend=.15)
        h.limb(BN,.2,arm=(1.12,1.9),k='shiny');a_=h.j['la'+x];h.spike(a_+np.array([sg*.15,0,-.3]),(sg*.4,.3,-1),1.0,.17,h.bw('la'+x),BN,'#fff6de',k='shiny');h.shell(h.F_arm(x,1.35,1.5),.27,DK,'leather',3,cover=False)
        D,N,T=b.hand(x)
        for q in(-.36,-.12,.12,.36):h.spike(h.j['f1'+x]-N*.26+T*q*1.1,D+N*.2,.55,.09,h.bw('ha'+x),DK,'#6a5648',k='shiny')
    h.shell(np.minimum(np.minimum(h.wy+.1-h.y,np.maximum(.24-np.where(h.x>0,h.tl['L'],h.tl['R']),-9)),(h.bodyw-.5)*2),.10,DK,'cloth',1);h.belt(h.wy+.05,.42,'#4a2a20',.24,BN)
    h.flap(-.42,.42,h.wy,h.wy-4.3,1.4,1.62,RD,col2='#4a0c12',folds=3,fd=.06,hem=lambda a:.10*np.sin(a*19));h.flap(pi-.6,pi+.6,h.wy,h.wy-4.6,1.4,1.85,RD,col2='#4a0c12',folds=4,fd=.06,hem=lambda a:.10*np.sin(a*17))
    h.lathe([(.32,-.05),(.32,.08),(.2,.14)],h.bw('hip'),BN,'shiny',o=h.front(h.wy+.05,0,.26),d=(0,0,1));h.ball(h.front(h.wy+.05,0,.34),.17,h.bw('hip'),GL,'glow',10,7)
    h.limb(BN,.18,leg=(1.08,1.86),k='shiny');h.knee(BN,.56,k='shiny');h.boots(1.72,'#6e5c48','#2a201a',toe=BN,fat=1.08)
    # 해골 얼굴
    sk=h.skin;h.skin=np.array(hx(BN));h.head(size=1.0,jaw=.60,w=.88,blk=0,nose=0,ear=False,chin=.04);h.skin=sk;h.ey=h.j['eyeL'][1]
    for sg in(1,-1):
        h.dec((sg*.40,-.07),.27,.23,'#150a10',.012,2.2,lid=lambda X,sg=sg:.10+.32*(X-sg*.40)*sg);h.dec((sg*.37,-.09),.085,.075,GL,.03,2.,k='glow');h.dec((sg*.37,-.09),.035,.035,'#fff0c0',.045,2.,k='glow')
        h.dec((sg*.055,-.34),.045,.075,'#150a10',.012,2.);h.stroke([(sg*.66,-.34),(sg*.52,-.44),(sg*.40,-.62)],[.004,.03,.004],'#8a6a5a',.012)
        h.spike(h.hq(sg*.85,.75,1.0),(sg*.75,.9,.15),2.1,.30,h.hw,BN,'#fff6de',k='shiny',bend=.55);h.spike(h.hq(sg*.35,.95,1.0),(sg*.25,1,.1),.9,.17,h.hw,BN,'#fff6de',k='shiny')
    h.dec((0,-.60),.34,.115,'#150a10',.010,3.2)
    for i in range(-3,4):h.dec((i*.092,-.555),.040,.052,'#fff6de',.022,3.);h.dec((i*.088,-.655),.038,.046,'#f0dcb4',.022,3.)
    h.stroke([(-.10,.52),(-.02,.36),(-.08,.22),(.0,.10)],[.004,.018,.018,.004],'#6a4a42',.012)
    L,D,T,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-1.3),L(0,1.4)],w,.15,'#4a2a20','leather',m=8);P=cr(np.array([L(0,1.4),L(.35,2.4),L(1.2,3.3),L(2.5,3.6),L(3.7,3.1)]),16);h.loft([(*p,.34*(1-u**2)+.02,.07,1.6) for p,u in zip(P,np.linspace(0,1,16))],w,'#8e96a4','metal',side=T,n=20,m=8)
    h.loft([(*(p-T*0+nz(np.cross(N,g))*(.30*(1-u**2))),.05*(1-u)+.015,.03,1.5) for p,g,u in zip(P,np.gradient(P,axis=0),np.linspace(0,1,16))],w,GL,'glow',side=T,n=20,m=6)
    h.skinmesh();return h,guard(h,low=.1)
