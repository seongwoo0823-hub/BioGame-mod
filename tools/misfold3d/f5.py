from fk import *
def gore(h,seed=1,k=.9,c1='#5a1212',c2='#2a0808'):
    P=h.P;f=np.sin(P[:,0]*1.7+seed)*np.sin(P[:,1]*1.3+seed*2)+np.sin(P[:,2]*2.1+P[:,1]*.8+seed);h.paint(np.clip(f*1.2-.5,0,1),c1,k);h.paint(np.clip(f*1.6-1.7,0,1),c2,.9)
def ribs(h,col='#d8c8a8',open_=.1,n=5,off=.12,r=.12,sg=(1,-1)):
    for i in range(n):
        y=h.wy+1.25+i*.52
        for s in sg:h.cord([h.front(y+.20*np.sin(u*pi)-u*.12,s*(.12+u*1.15),off+.10*np.sin(u*pi)) for u in np.linspace(0,1,6)],h.bw('chest') if i>1 else h.bw(('chest',.6),('spine',.4)),[r*.7,r,r,r*.9,r*.7,.03],col,'shiny',m=6)
def spine_(h,col='#c8b490',n=11,l=.45):
    for i in range(n):
        y=h.wy+.2+i*(h.ny-h.wy)/n;p=h.back(y,0,.02);h.spike(p,(0,.35,-1),l*(.7+.6*np.sin(i/n*pi)),.13,h.bw('chest') if i>n*.5 else h.bw(('spine',.7),('chest',.3)),col,'#f0e4c8',k='shiny',bend=.1)
def deadface(h,skin,jaw=.62,split=0,eye='#ffd890',teeth='#cfc0a0',w=.84,size=1.):
    """일그러진 얼굴: 푹 꺼진 눈, 찢어진 입"""
    sk=h.skin;h.skin=np.array(hx(skin));h.head(size=size,jaw=jaw,w=w,blk=0,nose=.02,ear=True,chin=.02);h.skin=sk;h.ey=h.j['eyeL'][1]
    for sg in(1,-1):
        h.dec((sg*.37,-.05),.23,.19,'#120606',.012,2.1);h.dec((sg*.37,-.07),.06,.05,eye,.03,2.,k='glow');h.stroke([(sg*.62,.10),(sg*.36,.16),(sg*.12,.02)],[.01,.07,.02],'#3a1210',.02)
    h.dec((0,-.60),.36,.24,'#140404',.012,2.4)
    for i in range(-4,5):
        h.dec((i*.075,-.47),.026,.09,teeth,.026,2.);h.dec((i*.072,-.74),.026,.085,teeth,.026,2.)
    R=np.random.RandomState(len(h.id) if isinstance(h.id,str) else 3)
    for sg in(1,-1):   # 벌어진 턱뼈
        p=h.fp(sg*.42,-.62,-.02);K=[p+np.array([sg*.42*u,-.52*u,.50*u*u]) for u in np.linspace(0,1,6)];h.loft([(*q,.20*(1-u)+.05,.13*(1-.5*u),2) for q,u in zip(K,np.linspace(0,1,6))],h.hw,'#6e2a20','skin',side=(0,1,0),n=12,m=8)
        for i in range(4):q=K[i+1];h.spike(q,(-sg*.9,.35,.35),.36,.055,h.hw,'#d8c8a0','#fff0cc',k='shiny')
        h.cord([h.fp(sg*.50,-.20,.02),h.fp(sg*.46,-.42,.05),K[2]],h.hw,[.07,.06,.05],'#7a2018','skin',m=5)
    lump(h,h.hq(.9,.9,.98),.34,h.hw,'#6e1c1c','#9a3a30',6,5);h.spike(h.hq(.9,1.1,1.),(.3,1,.1),.7,.13,h.hw,'#cdbb94','#efe2c0',k='shiny',bend=.2);h.spike(h.hq(1.5,.7,1.),(.8,.7,-.2),.6,.12,h.hw,'#cdbb94','#efe2c0',k='shiny',bend=.2)
    for i,(x0,x1) in enumerate(((.34,.58),(-.34,-.62))):h.stroke([(x0,-.58),((x0+x1)/2,-.50),(x1,-.30)],[.03,.05,.005],'#4a0c0c',.015)
def hair_(h,col,n=26,seed=3):
    R=np.random.RandomState(seed)
    for i in range(n):
        a=R.uniform(.9,2*pi-.9);e=R.uniform(.35,1.3);p=h.hq(a,e,1.);d=nz(p-h.sk_c);l=R.uniform(.7,1.7);h.lock([p-d*.05,p+d*.12+np.array([0,-.2*l,0]),p+d*.12+np.array([0,-1.*l,-.08])],[.13,.10,.01],.4,col,col)
def scythe(h,x,col='#cdbb94',L=5.4,w0=.42):
    """팔뚝에서 뻗은 뼈 칼날"""
    sg=1 if x=='L' else -1;a,c=h.j['la'+x],h.j['ha'+x];d=nz(c-a);D,N,T=h.b.hand(x);n=nz(np.cross(d,[0,0,1])*sg*0+np.array([0,0,1])-d*d[2]);w=h.bw(('la'+x,.5),('lt'+x,.5));o=a+d*.5-n*.1
    P=[o,o+d*L*.25-n*.35,o+d*L*.55-n*.28,o+d*L*.8+n*.15,o+d*L+n*.75];q=cr(np.array(P),14);h.loft([(*p,w0*(1-u**2.2)+.02,.13*(1-.6*u),1.5) for p,u in zip(q,np.linspace(0,1,14))],w,col,'shiny',side=n,n=22,m=8,col2='#6e1c14')
    for i in range(3):h.spike(o+d*(.4+i*.6)-n*.35,(-n*.8+d*.5),.55-.1*i,.10,w,col,'#efe2c0',k='shiny')
def lump(h,o,r,w,col='#7a2a22',col2='#a84a34',n=6,seed=1,k='skin',sq=1.):
    R=np.random.RandomState(seed);o=np.array(o,float);h.ball(o,(r,r*sq,r),w,col,k,14,10)
    for i in range(n):v=nz(R.randn(3));h.ball(o+v*r*.72,r*R.uniform(.28,.55),w,col2 if i%2 else col,k,10,7)
def tatter(h,col,y,ln,seed,edge=None,rng=(0,2*pi),n=7,col2=None):
    R=np.random.RandomState(seed)
    for i in range(n):a=rng[0]+(rng[1]-rng[0])*(i+.5)/n;l=ln*R.uniform(.5,1.2);ph=R.uniform(0,6);h.flap(a-.34,a+.34,y,y-l,1.38,1.62+R.uniform(0,.3),col,col2=col2 or '#3a1a14',folds=2,fd=.05,hem=lambda a,ph=ph:.35*np.sin(a*9+ph)+.2*np.sin(a*23+ph))
def hz():   # 주인공: 격리 방호 외골격
    b=body(mus='average',v=.35,sh=1.18,head=1.02,hand=1.12,foot=1.08);h=Fi('hz',b,'#c09078');A,OL,DK,ST,GL='#8a7656','#5d5a4a','#1d1f22','#6f7478','#59e8ff'
    h.suit(DK,.07);h.torso(.1,-.1,OL,.15,'leather',arm=.16);h.pants(h.wy+.2,1.72,'#3b3c38',.13,sm=3)
    for i in range(5):h.shell(np.minimum(np.minimum(h.y-(h.wy+.12+i*.27),h.wy+.30+i*.27-h.y),(h.w('hip','spine','chest')-.5)*3),.27,ST if i%2 else '#54585c','metal',4,cover=False)   # 배의 고리판
    h.pecs(A,.36,rim='#3a3528');h.neckring(ST,.42,rim='#2c2e30',lo=-.30,hi=.35);h.shoulder(A,1.02,rim='#3a3528',layers=3,col2=ST)
    for x in'LR':
        for i in range(4):h.shell(h.F_arm(x,.36+i*.13,.45+i*.13),.17,ST,'metal',3,cover=False);h.shell(h.F_leg(x,.32+i*.15,.42+i*.15),.21,ST if i%2 else '#54585c','metal',3,cover=False)
        h.limb(A,.24,arm=(1.12,1.86),rim='#3a3528')
    h.gloves(1.78,DK,.10,trim=ST);h.belt(h.wy+.08,.46,'#2a2620',.28,ST)
    for a in(.55,-.55,1.2,-1.2):h.pouch(a,h.wy-.05,'#4a4232',(.27,.32,.18),ST)
    h.limb(A,.22,leg=(1.12,1.88),rim='#3a3528');h.knee(A,.60,rim='#3a3528');h.boots(1.74,'#2c2b28','#101010',toe=ST,fat=1.12,bk='metal')
    # 등: 척추 생명 표시(빛나는 칸은 게임에서 따로 색을 바꿈) + 산소통 + 정지 장치
    for i in range(6):
        y=h.wy+.95+i*.52;p=h.back(y,0,.42);w=h.bw('chest') if i>2 else h.bw(('spine',.6),('chest',.4));h.plate([(-.36,-.21),(.36,-.21),(.30,.21),(-.30,.21)],.12,w,ST,'metal',o=p,X=(-1,0,0),Yv=(0,1,0))
    for sg in(1,-1):
        p=h.back(h.wy+2.2,sg*1.0,.20);h.lathe([(.0,-1.0),(.24,-.95),(.30,-.8),(.30,.7),(.24,.9),(.12,.98),(.12,1.12),(.0,1.12)],h.bw('chest'),'#6a6e64' if sg>0 else A,'metal',o=p,d=(0,1,0),seg=16)
        h.cord([p+np.array([0,1.05,0]),p+np.array([sg*.2,1.5,.1]),h.back(h.ny+.2,sg*.45,.4)],h.bw('chest'),.07,'#15171a','leather',m=6)
    p=h.back(h.wy+3.9,-.62,.46);h.lathe([(.26,-.03),(.26,.10),(.18,.14),(.0,.14)],h.bw('chest'),ST,'metal',o=p,d=(0,0,-1),seg=18)
    for sg in(1,-1):h.cord([h.back(h.wy+.7+i*.6,sg*.44,.40) for i in range(6)],h.bw(('spine',.4),('chest',.6)),.08,'#2c2e30','metal',m=6)
    # 투구: 세로 갈비 눈창
    h.hard('#7c6c50','#5a5648',GL,sw=.60,sh=.07,slant=-.10,keel=.10,jaw=.40,brow=.10,chin=.10,vent=0,trim='#26282a',tslot=.62,big=1.03)
    for i,(y,w_) in enumerate(((-.24,.40),(-.42,.30),(-.60,.20))):h.cord([h.HM(a,y+.10*abs(a),.02) for a in np.linspace(-w_,w_,9)],h.hw,.045,GL,'glow',m=5)
    h.pods(ST,'#c84a1c',r=.33);h.skinmesh();return h,guard(h)
def base_mut(n,skin,**k):
    q=dict(mus='average',wt='min',v=.2,sh=1.06,head=.96,hand=1.25,foot=1.02);q.update(k);b=body(**q);h=Fi(n,b,skin);gore(h,len(n)+ord(n[0])%7);return h
def sl():   # 칼날 변이체: 팔뚝 뼈가 칼날로
    h=base_mut('sl','#a88a76');spine_(h);ribs(h,n=5,off=.02);h.shell(np.minimum(h.F_torso(h.wy+.4,h.wy+1.4,.3),h.N[:,2]*1.4-.1),.03,'#3a0c0c','skin',2)
    h.pants(h.wy+.15,1.35,'#3a4148',.12,sm=2);tatter(h,'#8d9088',h.wy+.25,2.6,4,n=6,rng=(.7,2*pi-.7))
    f=np.minimum(h.F_torso(h.wy+1.2,h.ny+.1,.42),np.maximum(-h.x-.1,-h.N[:,2]-.2)+.25*np.sin(h.y*5));h.shell(f,.13,'#9da098','cloth',3)
    for x in'LR':scythe(h,x);lump(h,h.j['la'+x],.40,h.bw('la'+x),seed=3 if x=='L' else 5);lump(h,h.j['ua'+x]+np.array([0,.2,-.1]),.5,h.bw(('ua'+x,.6),('cl'+x,.4)),seed=8,n=5)
    # 배에서 나온 작은 팔
    for sg in(1,-1):o=h.front(h.wy+.9,sg*.5,.0);h.cord([o,o+np.array([sg*.5,.1,.7]),o+np.array([sg*.15,.35,1.3])],h.bw(('spine',.8),('hip',.2)),[.16,.12,.07],'#8a5a48','skin',m=7);[h.spike(o+np.array([sg*.15,.35,1.3]),(sg*(q*.4),.3+q*.2,1),.42,.05,h.bw('spine'),'#cdbb94','#efe2c0',k='shiny') for q in(-1,0,1)]
    deadface(h,'#a08070');hair_(h,'#1c1410',18);h.skinmesh();return h,guard(h,.05)
def ln():   # 도약체: 네 발로 기는 것
    h=base_mut('ln','#8f7a70',arm=1.22,leg=.94,hand=1.6,head=.94);spine_(h,l=.8,n=12);ribs(h,n=4,off=.04)
    for x in'LR':
        D,N,T=h.b.hand(x)
        for q in(-.36,-.12,.12,.36):h.spike(h.j['f1'+x]-N*.26+T*q*1.2,D+N*.35,1.35,.12,h.bw('ha'+x),'#b8a27a','#efe2c0',k='shiny',bend=-.15)
        lump(h,h.j['la'+x],.30,h.bw('la'+x),seed=2,n=4);h.spike(h.j['la'+x],(0,.3,-1),1.1,.17,h.bw('la'+x),'#b8a27a','#efe2c0',k='shiny')
        h.spike(h.j['ll'+x]+np.array([0,.1,.1]),(0,.5,1),.7,.16,h.bw('ll'+x),'#b8a27a','#efe2c0',k='shiny')
    h.pants(h.wy+.1,.75,'#2c2e2a',.10,sm=2);tatter(h,'#3a3c34',h.wy+.1,1.5,9,n=5)
    # 꼬리
    o=h.back(h.wy-.4,0,-.1);P=[o,o+np.array([0,.3,-1.4]),o+np.array([0,1.2,-2.9]),o+np.array([0,2.6,-3.9]),o+np.array([0,4.0,-3.9])];h.loft([(*p,.42*(1-u)+.07,.42*(1-u)+.07,2) for p,u in zip(P,np.linspace(0,1,5))],h.bw('hip'),'#7a3a30','skin',n=26,m=10);h.loft([(*(P[-1]+np.array([0,.9*u,.7*u*u])),.30*(1-u)+.02,.08,1.5) for u in np.linspace(0,1,6)],h.bw('hip'),'#cdbb94','shiny',side=(0,.4,1),n=10,m=8)
    deadface(h,'#8f7a70',jaw=.8,eye='#ff8a4a',w=.8);h.skinmesh();return h,guard(h)
def sp():   # 분사체: 턱이 갈라져 산을 뿜음
    b=body(sex='female',mus='average',wt='min',sh=.98,head=.98,hand=1.2,foot=1.);h=Fi('sp',b,'#98a07c');gore(h,4,.7,'#4a4a18','#2a1808');spine_(h,l=.3);G='#b8ff3a'
    f=np.minimum(h.F_torso(h.wy-.4,h.ny-.1,.3),9);h.shell(f+.2*np.sin(h.x*6)*np.sin(h.y*4)-.05,.09,'#7a8a92','cloth',2);tatter(h,'#76868e',h.wy-.1,4.2,5,n=8)
    lump(h,h.front(h.ny-.35,0,.1),.62,h.bw(('neck',.5),('chest',.5)),'#8a9a3a','#a8c040',7,4);h.ball(h.front(h.ny-.35,0,.32),(.42,.5,.36),h.bw(('neck',.5),('chest',.5)),G,'glow',14,10)
    for x in'LR':
        D,N,T=h.b.hand(x)
        for q in(-.36,-.12,.12,.36):h.spike(h.j['f1'+x]-N*.26+T*q*1.1,D+N*.25,.9,.08,h.bw('ha'+x),'#5a6030','#c8d890',k='shiny')
        lump(h,h.j['ua'+x],.42,h.bw(('ua'+x,.6),('cl'+x,.4)),'#8a9a3a','#6a5a2a',5,2)
    h.head(size=1.,jaw=.70,w=.84,blk=0,nose=0,ear=True,chin=0);h.ey=h.j['eyeL'][1]
    for sg in(1,-1):h.dec((sg*.36,.02),.20,.15,'#100a04',.012);h.dec((sg*.36,.0),.07,.06,G,.03,k='glow')
    h.dec((0,-.60),.30,.42,'#140a04',.014,2.2);h.dec((0,-.62),.12,.22,G,.03,2.,k='glow')
    for sg in(1,-1):   # 갈라진 턱
        p=h.fp(sg*.30,-.45,.02);h.loft([(*(p+np.array([sg*.75*u,-.55*u+.3*u*u,.75*u])),.24*(1-u)+.03,.12,2) for u in np.linspace(0,1,6)],h.hw,'#8a8a5a','skin',side=(0,1,0),n=12,m=8)
        for i in range(5):u=.15+i*.17;h.spike(p+np.array([sg*.75*u,-.55*u+.3*u*u,.75*u]),(-sg,.1,.4),.34,.05,h.hw,'#e8dcb0','#fff6da',k='shiny')
    hair_(h,'#14140c',34,7);h.skinmesh();return h,guard(h)
def bb():   # 폭발체: 부푼 왼팔 주머니
    h=base_mut('bb','#a07a62',wt='average',sh=1.12);spine_(h,l=.4);O='#ff9a2a';h.pants(h.wy+.2,1.5,'#4a3a28',.12,sm=2);h.belt(h.wy+.1,.3,'#241a12',.2,'#6a5a40')
    f=np.minimum(h.F_torso(h.wy-.1,h.ny,.35),9);h.shell(f+.25*np.sin(h.x*5+1)*np.sin(h.y*3.4)-.05,.12,'#a8602a','cloth',2);w=h.bw(('la'+'L',.6),('ltL',.4));c=(h.j['laL']+h.j['haL'])/2+np.array([.1,-.2,.1])
    lump(h,c,1.05,w,'#8a3a1c','#b85a24',9,3,sq=1.15);R=np.random.RandomState(4)
    for i in range(9):v=nz(R.randn(3)+np.array([0,0,.5]));h.ball(c+v*1.0,R.uniform(.20,.38),w,O,'glow',10,8)
    for i in range(4):v=nz(R.randn(3));h.cord([h.j['uaL'],h.j['uaL']*.4+c*.6+v*.5,c+v*.9],h.bw(('uaL',.4),('laL',.6)),[.18,.12,.08],'#5a1a12','skin',m=6)
    lump(h,h.j['uaL']+np.array([.1,.3,0]),.7,h.bw(('uaL',.5),('clL',.5)),'#8a3a1c','#6a2414',6,2);h.ball(h.front(h.Y('chest',.2,'neck'),.5,.05),.26,h.bw('chest'),O,'glow',10,8)
    D,N,T=h.b.hand('R');[h.spike(h.j['f1R']-N*.26+T*q*1.1,D+N*.25,.8,.09,h.bw('haR'),'#b8a27a','#efe2c0',k='shiny') for q in(-.3,0,.3)]
    deadface(h,'#a07a62',eye='#ffb04a',w=.9);h.skinmesh();return h,guard(h,.05)
def gd():   # 무장 변이체: 경비대
    b=body(mus='max',v=.3,sh=1.22,head=.98,hand=1.2,foot=1.06);h=Fi('gd',b,'#8a6a60');gore(h,6);A,DK='#3d4650','#15181c'
    h.suit(DK,.06);h.torso(.2,-.2,A,.24,arm=.08,rim='#20262c');h.pecs('#4c5660',.40,rim='#20262c');h.neckring('#2a3036',.36,rim='#15181c');h.belt(h.wy+.1,.42,'#1c1a16',.26,'#6a6a60');h.shell(np.minimum(h.F_torso(h.wy+.5,h.wy+1.9,.4),np.minimum(h.x+.1,h.N[:,2])),.30,'#4a1010','skin',3)
    for i in range(4):o=h.front(h.wy+.7+i*.32,.55,.30);h.spike(o,(.4+.1*i,.2,1),.9,.12,h.bw(('spine',.5),('chest',.5)),'#cdbb94','#efe2c0',k='shiny',bend=.1)
    h.shoulder('#4c5660',1.1,rim='#20262c',only='R',layers=2,col2=A);lump(h,h.j['uaL']+np.array([.15,.25,0]),.85,h.bw(('uaL',.6),('clL',.4)),seed=4,n=8);[h.spike(h.j['uaL']+np.array([.3,.5,q*.4]),(.6,1,q),1.3,.2,h.bw('uaL'),'#cdbb94','#efe2c0',k='shiny') for q in(-1,0,1)]
    scythe(h,'L',L=6.2,w0=.55);h.limb(A,.2,arm=(.3,.85));scythe(h,'R',L=4.6,w0=.46);h.gloves(1.82,DK,.08);h.pants(h.wy+.2,1.6,'#262a2e',.14,sm=3);h.limb(A,.22,leg=(1.1,1.88),rim='#20262c');h.knee('#4c5660',.62,rim='#20262c');h.boots(1.72,'#1c1e20','#0a0a0a',toe='#3a4046',fat=1.14)
    h.hard('#3a424a','#2c3238','#ff4a2a',sw=.8,sh=.12,slant=.05,keel=.05,jaw=.5,brow=.1,chin=.08,vent=3,trim='#15181c',big=1.02);lump(h,h.hq(-1.1,.5,1.),.42,h.hw,seed=7,n=5);h.spike(h.hq(-1.,.6,1.),(-.6,1,0),1.1,.18,h.hw,'#cdbb94','#efe2c0',k='shiny',bend=.3)
    h.skinmesh();return h,guard(h,.05)
def br():   # 거대 변이체: 두꺼운 껍질, 관절이 약점
    b=body(mus='max',wt='max',v=.5,sh=1.5,head=.80,hand=1.6,foot=1.25,arm=1.14,leg=.92);h=Fi('br',b,'#7a5448');gore(h,3);SH,Y='#5a4a3a','#ffb42a'
    h.torso(.3,.1,SH,.30,'shiny',arm=.10,rim='#2c2018',sm=3);h.pecs('#6a5844',.5,'shiny',rim='#2c2018');h.abs_('#4a3a2e',.42,'shiny');spine_(h,'#6a5844',12,1.1)
    for x in'LR':
        sg=1 if x=='L' else -1;w=h.bw(('ua'+x,.7),('cl'+x,.3));h.shoulder(SH,1.55,'shiny',rim='#2c2018',only=x,layers=2,col2='#6a5844');o=h.j['ua'+x]
        for v in((.5,1,.4),(.8,.8,-.3),(1,.4,.3)):h.spike(o+np.array([sg*.5,.8,0]),(sg*v[0],v[1],v[2]),1.5,.32,w,'#8a7450','#d8c498',k='shiny',bend=.2)
        h.limb('#6a5844',.34,arm=(1.15,1.95),k='shiny',rim='#2c2018');h.ball((h.j['la'+x])+np.array([0,.0,-.1]),(.62,.52,.62),h.bw(('la'+x,.5),('ua'+x,.5)),Y,'glow',14,9);h.ball(h.j['ll'+x]+np.array([0,0,-.35]),(.50,.45,.42),h.bw(('ll'+x,.5),('ul'+x,.5)),Y,'glow',12,8)
        D,N,T=h.b.hand(x);[h.spike(h.j['f1'+x]-N*.3+T*q*1.3,D+N*.2,1.4,.22,h.bw('ha'+x),'#8a7450','#d8c498',k='shiny') for q in(-.4,-.13,.13,.4)]
        h.limb(SH,.30,leg=(.25,.88),k='shiny');h.limb('#6a5844',.32,leg=(1.12,1.9),k='shiny',rim='#2c2018')
    deadface(h,'#7a5448',jaw=.85,eye='#ffb42a',w=.95);h.skinmesh();return h,guard(h,.12,.1)
def hn():   # 09B: 내 얼굴을 한 쌍둥이
    b=body(mus='max',wt='min',v=.5,sh=1.28,head=.96,hand=1.5,foot=1.05,arm=1.14,leg=1.14);h=Fi('hn',b,'#9a8a88');gore(h,8,.95,'#4a1420','#1c0810');spine_(h,'#3a3034',13,1.0);ribs(h,'#8a7a78',n=6,off=.03);A,GL='#8a7656','#ff2a3a'
    f=np.minimum(h.F_torso(h.wy+.2,h.ny-.1,.2),h.x+.25*np.sin(h.y*4)+.1);h.shell(f,.26,'#5d5a4a','leather',4,rim='#2a2820');h.pants(h.wy+.2,1.3,'#2c2d2a',.12,sm=2);h.shoulder(A,1.0,rim='#3a3528',only='L',layers=2,col2='#6f7478');h.belt(h.wy+.1,.4,'#1c1814',.25,'#54585c')
    lump(h,h.j['uaR']+np.array([-.1,.3,0]),.85,h.bw(('uaR',.6),('clR',.4)),'#4a1420','#7a2434',9,5);h.ball(h.front(h.Y('chest',.15,'neck'),-.35,.06),.34,h.bw('chest'),GL,'glow',14,9)
    for q in range(5):o=h.j['uaR']+np.array([-.2,.4,-.3]);h.spike(o,(-.7+.3*q,1,-.6+.2*q),1.9-.2*q,.2,h.bw(('uaR',.5),('clR',.5)),'#3a3034','#c8a8a0',k='shiny',bend=.4)
    scythe(h,'R','#5a4a4c',7.4,.62);D,N,T=h.b.hand('L');[h.spike(h.j['f1L']-N*.3+T*q*1.2,D+N*.15,2.3,.15,h.bw('haL'),'#3a3034','#c8a8a0',k='shiny',bend=-.1) for q in(-.4,-.13,.13,.4)]
    h.limb(A,.2,leg=(1.12,1.7),rim='#3a3528')
    for x in'LR':h.spike(h.j['ll'+x]+np.array([0,.1,.2]),(0,.6,1),.9,.2,h.bw('ll'+x),'#3a3034','#c8a8a0',k='shiny')
    # 반쯤 깨진 투구 + 드러난 얼굴
    deadface(h,'#a89490',eye='#ff3a4a',jaw=.7);f=np.minimum((h.w('head')-.4)*2,np.maximum(h.x+.12*np.sin(h.y*7),.05-h.z+h.zc-.35));f=np.minimum(f,h.y-(h.ey-h.S_*1.2));hair_(h,'#120e10',16,4)
    for sg in(1,):
        for q in range(4):h.spike(h.hq(-.6-.4*q,.7,1.),(-.6+.1*q,1,-.3*q),1.1,.16,h.hw,'#3a3034','#c8a8a0',k='shiny',bend=.3)
    h.skinmesh();return h,guard(h,.05)
