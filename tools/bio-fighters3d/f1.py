from fk import *
def ne():   # 호중구: 흰 갑옷 방패병
    b=body(mus='max',wt='average',v=.6,sh=1.34);h=Fi('ne',b,'#e8c0a0');A,DK,BL,GL='#e4ecf6','#26345a','#1f74f0','#7ff0ff'
    h.suit(DK,.05);h.torso(.35,-.25,A,.20,arm=.05,rim=BL);h.pecs('#f4f8ff',.36,rim=BL);h.abs_('#a8bad6',.30);h.core(h.Y('chest',.30,'neck'),GL,.24)
    h.belt(h.wy+.1,.42,'#38465f',.26,BL);h.neckring('#a8bad6',.30,rim=BL)
    h.shoulder('#f4f8ff',1.12,rim=BL,layers=3,col2='#b9cbe2');h.limb('#a8bad6',.14,arm=(.35,.85));h.limb('#f4f8ff',.24,arm=(1.12,1.92),rim=BL);h.gloves(1.85,'#38465f',.09)
    h.limb('#a8bad6',.18,leg=(.22,.80),fr=.55);h.limb('#f4f8ff',.22,leg=(1.12,1.88),rim=BL);h.knee('#f4f8ff',.60,rim=BL);h.boots(1.72,'#93a5c0','#26324a',toe='#a8bad6',fat=1.12,bk='metal')
    for a in(.85,-.85,pi-.7,pi+.7):h.flap(a-.42,a+.42,h.wy+.02,h.wy-1.75,1.42,1.72,'#a9b9cf',edge=BL,k='metal',folds=1,fd=0)
    h.hard(A,'#a8bad6',GL,sw=1.02,sh=.13,slant=.10,keel=.12,jaw=.45,brow=.12,trim=BL);h.pods(BL,GL,.36);h.fin(BL,.5,.11)
    h.skinmesh();return h,guard(h)
def nk():   # NK 세포: 흰 머리, 짧은 재킷
    b=body(mus='max',wt='min' if 0 else 'average',v=.5,sh=1.2);h=Fi('nk',b,'#eec2a2');W,DK,CY='#f0f4fa','#232a3a','#35d8f0'
    toonface(h,'#28c0f0','#aab7c8',tilt=.26,bt=.24,mouth='smirk')
    h.shell(np.minimum(h.F_torso(h.wy-.3,h.ny+.05,.12),9),.07,'#1b2130','cloth',1);h.pants(h.wy+.2,1.75,'#39435a',.13)
    f=np.minimum(h.F_torso(h.wy+.55,h.ny+.25,.9),np.maximum(np.abs(h.x)-.30-.10*(h.y<h.Y('chest')),-h.N[:,2]+.0));h.shell(f,.26,W,'cloth',5,rim=CY,rimr=.055,cover=False)
    for x in'LR':h.shell(h.F_arm(x,.05,1.55),.20,W,'cloth',4,rim=CY,rimr=.05);h.shell(h.F_arm(x,.55,.68),.25,CY,'glow',4,cover=False)
    h.neckring(W,.34,'cloth',rim=CY,lo=-.25,hi=.42);h.gloves(1.55,DK,.08,cuff=CY,trim='#dfe8f4');h.belt(h.wy+.05,.34,DK,.20,None);h.ball(h.front(h.wy+.05,0,.26),(.26,.2,.1),h.bw('hip'),CY,'glow',12,8)
    h.limb('#2a3248',.17,leg=(.82,1.12));h.boots(1.40,DK,'#d8e2ee',cuff='#4a5672',trim=CY)
    for a in(1.25,-1.25):h.pouch(a,h.wy-.45,'#2a3248',trim=CY)
    hr,h2='#a9b6c8','#eef4fb';h.scalp(hr,front=.62,side=.10,nape=-.55)
    hairball(h,hr,h2,4,[(-.95,.50,.8,.22,-.2,.55),(-.62,.62,1.0,.25,-.12,.62),(-.28,.70,1.05,.27,-.05,.55),(.08,.74,1.1,.27,.08,.62),(.42,.68,1.05,.26,.14,.55),(.75,.58,.95,.24,.2,.6),(1.02,.46,.8,.2,.25,.55)],n=34,l=(.5,.95),up=.5)
    h.skinmesh();return h,guard(h)
def tc():   # 세포독성 T세포: 흰 롱코트 검사
    b=body(mus='max',v=.4,sh=1.16);h=Fi('tc',b,'#e9bb9a');W,DK,BL='#eef2f8','#1c2230','#3f7dff'
    toonface(h,'#5a8cff','#15151d',lid=.45,tilt=.22,bt=.20,mouth='flat',eh=.16)
    h.shell(np.minimum(h.F_torso(h.wy-.3,h.ny+.2,.12),9),.07,DK,'cloth',1);h.pants(h.wy+.2,1.75,'#2c3345',.13)
    f=np.minimum(h.F_torso(h.wy-.1,h.ny+.28,.9),np.maximum(np.abs(h.x)-.34,-h.N[:,2]));h.shell(f,.28,W,'cloth',5,rim=BL,rimr=.05,cover=False)
    for x in'LR':h.shell(h.F_arm(x,.05,1.72),.21,W,'cloth',4,rim=BL,rimr=.05);h.shell(h.F_arm(x,1.45,1.60),.27,DK,'leather',4,cover=False)
    h.coat(W,h.wy+.05,h.wy-5.4,1.36,2.35,col2='#8d9ab0',edge=BL,open_=.62,folds=8,fd=.06);h.neckring(W,.36,'cloth',rim=BL,lo=-.25,hi=.55)
    h.belt(h.wy+.05,.36,DK,.34,'#8d9ab0');h.ball(h.front(h.wy+.05,0,.40),(.28,.2,.1),h.bw('hip'),BL,'glow',12,8);h.gloves(1.60,'#12151d',.08)
    for y in(.25,.75,1.25):h.ball(h.front(h.wy+.5+y,0,.10),.07,h.bw('chest'),BL,'glow',8,5)
    h.boots(1.35,'#1b1f2a','#0e1016',cuff='#3a4255',trim='#7d889c',fat=1.08)
    hr,h2='#12141c','#3a4666';h.scalp(hr,front=.62,side=.05,nape=-.65)
    hairball(h,hr,h2,9,[(-.9,.5,.8,.24,-.1,.8),(-.55,.62,.95,.27,.05,.8),(-.2,.70,1.0,.28,.12,.75),(.15,.72,1.0,.28,.2,.7),(.5,.65,.95,.26,.22,.8),(.85,.52,.85,.24,.2,.85)],n=34,l=(.35,.6),up=.05,fall=.35)
    L,D,T,N=h.grip('R');w=h.bw('haR');h.cord([L(0,-1.6),L(0,1.25)],w,.15,DK,'leather',m=8);h.lathe([(.05,1.2),(.42,1.24),(.42,1.34),(.05,1.38)],w,'#c9a23a','metal',o=L(0,0),d=T,seg=18);blade(h,L(0,1.35),T,D,6.6,.24,'#8fa2bd','#8fc4ff',w,curve=-.55,th=.07);h.ball(L(0,-1.65),.19,w,'#c9a23a','metal',10,6)
    # 칼집
    o=np.array([1.35,h.wy-.1,-.35]);h.cord([o+np.array([-.2,.9,.9]),o,o+np.array([.45,-2.2,-2.2]),o+np.array([.6,-3.4,-3.6])],h.bw('hip'),[.20,.22,.2,.12],DK,'shiny',m=8)
    h.skinmesh();p=guard(h);return h,p
