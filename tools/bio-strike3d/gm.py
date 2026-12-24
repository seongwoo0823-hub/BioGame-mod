# 바이오 스트라이크 병원균: 몸 모양이 곧 실제 균 모양, 거기에 얼굴·팔·다리. 단위 10 = 1m
import sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from germ import *
import sculpt
LIMB=['ua','la','ha'];LEG=['ul','ll','ft']
class G(Toon):
    def __init__(s,id,skin,C,R,ext=(),hipw=.45,legl=3.2,arml=3.0,sh=(.92,.05),limb=True):
        """C 몸 중심, R 반지름(x,y,z). ext: [(이름, 부모, (x,y,z))...]"""
        s.id=id;s.skin=hx(skin);s.parts=[];s.HC=np.array(C,float);s.HR=np.array(R,float);s.u=min(R[0],R[1])/1.55*.8;s.foot_={}
        J=[('hip',None,(0,C[1]-R[1]*.85,C[2])),('body','hip',tuple(C))]
        if limb:
            for sg,x in((1,'L'),(-1,'R')):
                a=np.array([sg*R[0]*sh[0],C[1]+R[1]*sh[1],C[2]+.1]);J+=[('ua'+x,'body',tuple(a)),('la'+x,'ua'+x,tuple(a+[sg*arml*.5,0,0])),('ha'+x,'la'+x,tuple(a+[sg*arml,0,0]))]
                g=np.array([sg*R[0]*hipw,0,C[2]]);L=legl;J+=[('ul'+x,'hip',(g[0],L,g[2])),('ll'+x,'ul'+x,(g[0],L*.55,g[2]+.05)),('ft'+x,'ll'+x,(g[0],.55,g[2]))]
        J+=list(ext);s.JL=[q[0] for q in J];s.JPR={q[0]:q[1] for q in J};s.j={q[0]:np.array(q[2],float) for q in J};s.arml=arml;s.legl=legl
    def bw(s,*b):
        w=np.zeros(len(s.JL))
        for q in b:
            n,k=(q,1) if isinstance(q,str) else q;n='body' if n in('head','neck','chest') else n;w[s.JL.index(n)]+=k
        return w/w.sum()
    shape=None
    def hs(s,D):
        D=np.asarray(D,float)
        if s.shape is not None:return s.shape(D)
        return s.HC+D*s.HR
    def surf(s,w=None,col=None,k='skin',seg=40,m=30,cf=None):
        """방향 함수로 몸 표면"""
        V=[];T=[]
        for a in np.linspace(.02,pi-.02,m):
            for b in np.linspace(0,2*pi,seg,endpoint=False):V.append((np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)))
        D=np.array(V)
        for a in range(m-1):
            for b in range(seg):e=(b+1)%seg;A,B,C,E=a*seg+b,a*seg+e,a*seg+seg+e,a*seg+seg+b;T+=[(A,B,C),(A,C,E)]
        c=np.tile(hx(col) if col is not None else s.skin,(len(V),1))
        if cf:c=cf(D,c)
        P=s.hs(D);W=np.tile(s.bw('body'),(len(V),1)) if w is None else (w(P) if callable(w) else np.tile(w,(len(V),1)));return s.add(P,T,W,c,k)
    def limbs(s,col,glove,boot,ar=.30,lr=.36,hand=1.18,foot=1.12,cuff=None,sole=None,bare=False,arms=True,legs=True,k='skin'):
        """고무 호스 같은 팔다리 + 장갑 + 장화"""
        B=lambda *a:s.bw(*a);dk=np.clip(hx(col)*.86,0,1)
        for sg,x in((1,'L'),(-1,'R')):
            if arms:
                a,b,c=s.j['ua'+x],s.j['la'+x],s.j['ha'+x];X=np.array([sg,0,0]);q=[a-X*.35,a+X*.2,(a+b)/2,b-X*.12,b+X*.12,(b+c)/2,c+X*.1]
                s.cord(q,[B('ua'+x),B('ua'+x),B('ua'+x),B(('ua'+x,.7),('la'+x,.3)),B(('ua'+x,.3),('la'+x,.7)),B('la'+x),B('la'+x)],[ar*1.25,ar*1.1,ar,ar*.98,ar*.98,ar*1.02,ar*1.1],col,k,m=10,n=16)
                h=hand;w=B('ha'+x);s.ball(c+X*.42*h,(.52*h,.36*h,.46*h),w,glove,'leather',14,9)
                for i in range(3):
                    z=(i-1)*.27*h;s.horn([(c+X*.62*h+np.array([0,.05*h,z]),.17*h),(c+X*1.02*h+np.array([0,-.02*h,z*1.12]),.18*h),(c+X*1.26*h+np.array([0,-.22*h,z*1.1]),.16*h),(c+X*1.28*h+np.array([0,-.42*h,z*1.05]),.08*h)],w,glove,k='leather',n=7,m=8)
                s.horn([(c+X*.25*h+np.array([0,.02,.30*h]),.17*h),(c+X*.52*h+np.array([0,.0,.62*h]),.17*h),(c+X*.78*h+np.array([0,-.10*h,.70*h]),.09*h)],w,glove,k='leather',n=7,m=8)
                s.lathe([(ar*1.05,-.22),(ar*1.55,-.16),(ar*1.65,.02),(ar*1.45,.14),(ar*.9,.16)],w,cuff or np.clip(hx(glove)*1.15,0,1),'leather',o=c+X*.05,d=X,seg=14)
            if legs:
                a,b,c=s.j['ul'+x],s.j['ll'+x],s.j['ft'+x];Y=np.array([0,1.,0]);q=[a+Y*.5,a,(a+b)/2,b+Y*.12,b-Y*.12,(b+c)/2,c]
                s.cord(q,[B('ul'+x)]*3+[B(('ul'+x,.7),('ll'+x,.3)),B(('ul'+x,.3),('ll'+x,.7)),B('ll'+x),B('ll'+x)],[lr*1.3,lr*1.15,lr*1.03,lr,lr,lr,lr*1.05],col,k,m=10,n=14)
                f=foot;w=B('ft'+x)
                if bare:
                    s.ball(c+np.array([0,-.20,.18*f]),(.52*f,.36,.66*f),w,boot,k,14,9)
                    for i in(-1,0,1):s.ball(c+np.array([i*.30*f,-.32,.72*f]),(.19*f,.17,.24*f),w,np.clip(hx(boot)*1.08,0,1),k,8,6)
                else:
                    s.lathe([(lr*1.2,-.1),(lr*1.75,-.05),(lr*1.85,.24),(lr*1.6,.34),(lr*1.1,.34)],B(('ll'+x,.5),('ft'+x,.5)),cuff or np.clip(hx(boot)*1.2,0,1),'leather',o=c+Y*.35,seg=16)
                    s.loft([(c[0],c[1]+.45,c[2]-.02,lr*1.45,lr*1.5,2),(c[0],c[1]+.05,c[2]+.02,.44*f,.52*f,2.2),(c[0],c[1]-.28,c[2]+.20*f,.50*f,.82*f,2.4),(c[0],c[1]-.42,c[2]+.22*f,.48*f,.84*f,2.6)],w,boot,'leather',side=(1,0,0),n=9,m=16)
                    s.loft([(c[0],c[1]-.40,c[2]+.22*f,.54*f,.90*f,2.6),(c[0],c[1]-.55,c[2]+.22*f,.54*f,.90*f,2.6)],w,sole or np.clip(hx(boot)*.45,0,1),'leather',side=(1,0,0),n=3,m=16)
        return s
    def mug(s,iris,x=.34,y=.10,w=.21,h=.27,lid=.55,tilt=.22,brow='#2a1a2a',bt=.42,by=.36,mouth='grin',my=-.34,mw=.30,white='#fffdf2',fang=True,lash='#1c1020',bw_=.23,bth=.075,look=(0,0),mcol='#5a1420'):
        s.eye0(iris,x=x,y=y,w=w,h=h,lid=lid,tilt=tilt,white=white,lash=lash,wing=.05,bot=False,look=look)
        if brow:s.brows0(brow,y=y+by,x=x+.01,w=bw_,th=bth,arch=.03,tilt=bt)
        if mouth:
            top=lambda X:my+.10*(X/mw)**2+.015
            hh=.17 if mouth=='grin' else .24
            s.dec((0,my),mw*1.06,hh*1.7,'#1c0c14',.012,2.2,lid=lambda X:top(X)+.03);s.dec((0,my),mw,hh*1.5,mcol,.022,2.2,lid=top)
            s.dec((0,my-hh*1.05),mw*.6,hh*.42,'#ff7a8c',.030,2)
            if fang:
                for u in(-.62,-.22,.22,.62):
                    c=u*mw;t=top(c)+.0;q=np.array([(c-.055,t),(c+.055,t),(c+.012*np.sign(u),t-(.13 if abs(u)>.5 else .085))]);P=np.array([s.fp(a,b,o) for o in(.034,.050) for a,b in q]);s.add(P,[(0,1,2)[::-1],(3,4,5),(3,5,4),(0,1,2)],s.bw('body'),'#fffdf2','ink')
        return s
    def on(s,u,v,off=0.):
        d=fd(u,v);e=1e-3;p=s.hs(d);a=s.hs(nz(fd(u+e,v)))-p;b=s.hs(nz(fd(u,v+e)))-p;n=np.cross(a,b);n=n/(np.linalg.norm(n)+1e-12);n=n if n@(p-s.HC)>0 else -n;return p+n*off,n
def dirs(n,seed=0):
    return [(np.arctan2(p[0],p[2]),np.arcsin(p[1])) for p in clump(n)]
def capsule(s,r,hh,bump=None):
    """세워진 막대: 방향 → 캡슐 표면"""
    def f(D):
        D=np.asarray(D,float);y=D[...,1];sn=np.sqrt(np.maximum(1-y*y,1e-9));L=hh+r
        a=np.arctan2(y*L,sn*r) # 매개변수화
        t=np.clip(a/(pi/2),-1,1);q=t*(hh+r*pi/2);side=np.abs(q)<=hh;ang=np.where(side,0,(np.abs(q)-hh)/r);R=np.where(side,r,r*np.cos(ang));Y=np.where(side,q,np.sign(q)*(hh+r*np.sin(ang)))
        k=1. if bump is None else bump(Y,np.arctan2(D[...,0],D[...,2]))
        return s.HC+np.stack([D[...,0]/sn*R*k,Y,D[...,2]/sn*R*k],-1)
    return f
# ------------------------------------------------------------
def virus():
    """인플루엔자: 공 모양 + HA(빨강)·NA(노랑) 돌기 + 감기 목도리"""
    h=G('virus','#8f7bf0',(0,8.2,0),(3.1,3.0,2.9),hipw=.38,legl=5.8,arml=2.6,ext=[('x0','body',(0,8.2,-3.)),('x1','x0',(0,7.2,-4.4))])
    h.surf(cf=lambda D,c:c*(1+.10*np.sin(D[:,[0]]*9)*np.sin(D[:,[1]]*9))*(1-.22*np.clip(-D[:,[1]],0,1)))
    for i,(u,v) in enumerate(dirs(62)):
        if abs(u)<.95 and -.78<v<.72:continue
        if abs(abs(u)-1.57)<.30 and abs(v)<.25:continue
        if v<-1.15:continue
        p,n=h.on(u,v,-.05);k=i%4==0;spk(h,p,n,.95 if not k else 1.15,.17,h.bw('body'),'#6a55cf','#ffcf3a' if k else '#ff4f6d',bulb=2.0 if not k else 2.5)
    h.limbs('#a493ff','#ff4f6d','#ff4f6d',cuff='#ffd9df')
    h.mug('#ffcf3a',mouth='grin',brow='#33246e',my=-.40)
    p=h.fp(0,-.08,.10);h.ball(p,(.42,.36,.34),h.bw('body'),'#ff6a7f','shiny',12,8)
    # 목도리
    A=np.linspace(0,2*pi,34,endpoint=False);h.cord([h.fp(a,-.86+.05*np.sin(a*3),.05) for a in A],h.bw('body'),.42,'#2fb6c9','cloth',closed=True,m=9,sq=.8)
    q=h.fp(2.6,-.80,.2);h.loft([(*q,.34,.14,3),(*(q+[-.3,-.6,-1.3]),.44,.12,3),(*(q+[-.2,-1.7,-2.2]),.50,.10,3)],np.array([h.bw('body'),h.bw('x0'),h.bw('x1')]),'#2fb6c9','cloth',side=(1,0,0),n=9,m=10,col2='#8fe6ee');return h
def corona():
    """코로나: 붉은 왕관 돌기 + 진짜 왕관"""
    h=G('corona','#e8506a',(0,8.2,0),(3.0,2.95,2.9),hipw=.38,legl=5.8,arml=2.7,ext=[('x0','body',(0,10.9,-.2))])
    h.surf(cf=lambda D,c:c*(1-.25*np.clip(-D[:,[1]],0,1))+.05*np.sin(D[:,[0]]*7+D[:,[1]]*5))
    for i,(u,v) in enumerate(dirs(46)):
        if (abs(u)<1.0 and -.78<v<.75) or v>1.12 or v<-1.15 or (abs(abs(u)-1.57)<.32 and abs(v)<.25):continue
        p,n=h.on(u,v,-.05);a,b,_=frame(n);h.lathe([(.26,-.1),(.15,.4),(.14,1.05)],h.bw('body'),'#b52f4c','shiny',o=p,d=n,seg=10)
        for q in range(3):
            t=q*2*pi/3+i;h.ball(p+n*1.22+(a*np.cos(t)+b*np.sin(t))*.26,(.30,.30,.30),h.bw('body'),'#ffb13a','shiny',9,6)
    h.limbs('#ff7d92','#3a2350','#3a2350',cuff='#ffb13a',sole='#ffb13a');h.mug('#7cf0ff',mouth='big',brow='#5a1028',bt=.5)
    o=h.fp(0,1.45,.02);w=h.bw('x0');h.lathe([(1.35,-.3),(1.45,-.05),(1.42,.45),(1.30,.46),(1.25,-.3)],w,'#ffc22e','metal',o=o,seg=30)
    for i in range(7):
        a=i*2*pi/7;q=o+np.array([np.sin(a)*1.40,.40,np.cos(a)*1.40]);h.lathe([(.42,0),(.30,.45),(.04,1.0)],w,'#ffc22e','metal',o=q,seg=6,flat=True);h.ball(q+[0,1.08,0],.18,w,'#7cf0ff' if i%2 else '#ff5f9e','shiny',8,6)
    return h
def adeno():
    """아데노: 정이십면체 껍질 + 12 꼭짓점 섬유"""
    h=G('adeno','#ffcf4a',(0,8.4,0),(3.1,3.1,3.0),hipw=.34,legl=5.6,arml=2.6,sh=(.86,.0),ext=[('x0','body',(0,8.4,0))])
    R=rot((1,0,0),-.364)@rot((0,1,0),0.);
    g=(1+5**.5)/2;Vx=np.array([(-1,g,0),(1,g,0),(-1,-g,0),(1,-g,0),(0,-1,g),(0,1,g),(0,-1,-g),(0,1,-g),(g,0,-1),(g,0,1),(-g,0,-1),(-g,0,1)])/np.sqrt(1+g*g)
    R=rot((1,0,0),.0)
    ico(h,h.HC,3.45,h.bw('body'),'#ffc02e','shiny',R=R,var=.10);edges(h,h.HC,3.47,h.bw('body'),'#fff0b0',.12,R=R,k='shiny')
    for v in Vx@R.T:
        if v[2]>.3 and abs(v[1])<.7 and abs(v[0])<.6:pass
        p=h.HC+v*3.4
        if abs(v[0])>.80 :pass
        h.ball(p,.42,h.bw('body'),'#2fb8a8','shiny',10,7);h.cord([p,p+v*1.0,p+v*1.75],h.bw('body'),.12,'#e8fff8','shiny',m=6,n=5);h.ball(p+v*1.9,.34,h.bw('body'),'#ff5fa8','shiny',10,7)
    h.shape=lambda D:h.HC+np.asarray(D,float)*np.array([2.95,2.95,3.02])
    # 얼굴 판
    h.dec((0,-.02),.86,.66,'#fff3c4',-.02,3.2,k='skin',n=36)
    h.limbs('#2fb8a8','#ffffff','#1f8a86',cuff='#ff5fa8');h.mug('#2fb8a8',mouth='grin',brow='#7a4a10',my=-.36,w=.20,h=.25);return h
def bacteria():
    """대장균: 막대 몸 + 편모 여러 가닥 + 짧은 섬모"""
    ext=[]
    for i in range(3):
        x=(i-1)*1.0;ext+=[('x%d'%(i*3),'body',(x,5.0+.5*(i==1),-1.9)),('x%d'%(i*3+1),'x%d'%(i*3),(x*1.5,4.8+.6*(i==1),-4.2)),('x%d'%(i*3+2),'x%d'%(i*3+1),(x*1.9,4.9+.8*(i==1),-6.6))]
    h=G('bacteria','#56c04a',(0,7.2,0),(2.15,4.6,2.1),hipw=.45,legl=3.0,arml=2.9,sh=(.95,-.08),ext=ext);h.shape=capsule(h,2.15,2.45);h.u=1.12
    cf=lambda D,c:c*(1-.20*np.clip(-D[:,[1]],0,1))*(1+.05*np.sin(D[:,[1]]*16));h.surf(cf=cf,m=36)
    rng=np.random.RandomState(3)
    for i,(u,v) in enumerate(dirs(150)):
        if abs(u)<.80 and -.30<v<1.05:continue
        if abs(abs(u)-1.57)<.24 and abs(v)<.2:continue
        p,n=h.on(u,v,-.04);h.horn([(p,.085),(p+n*.32,.07),(p+n*.60+np.array([0,.12,0]),.02)],h.bw('body'),'#8fe07a',k='skin',n=4,m=5)
    # 정수리 새싹 같은 섬모 뭉치
    for a in(-.6,-.2,.2,.6):
        p,n=h.on(a*2.2,1.42,0);h.horn([(p,.20),(p+n*.8+np.array([a*.5,0,-.1]),.16),(p+n*1.3+np.array([a*1.3,.1,-.5]),.04)],h.bw('body'),'#8fe07a',k='skin',n=8,m=7)
    for i in range(3):
        a=h.j['x%d'%(i*3)];P=[];W=[]
        for t in np.linspace(0,1,26):
            z=a[2]+.4-t*7.6;amp=.85*min(1,t*2.5);P.append((a[0]*(1+t*1.1)+amp*np.cos(t*15+i*2),a[1]+t*.4*(1 if i!=1 else 2)+amp*np.sin(t*15+i*2),z));k=t*2.6;j0=min(2,int(k));j1=min(2,j0+1);f=k-j0;W.append(h.bw(('x%d'%(i*3+j0),1-min(1,f)),('x%d'%(i*3+j1),min(1,f)+1e-4)))
        h.cord(P,np.array(W),[.20,.19,.17,.14,.06],'#c8ff9a','skin',m=7,n=46)
    h.limbs('#6fd45f','#2f3f36','#2f3f36',cuff='#ffcf3a',sole='#ffcf3a');h.mug('#ffd23a',y=.52,x=.40,w=.24,h=.20,mouth='big',my=.18,mw=.36,brow='#1f4a1c',by=.27,bt=.40);return h
def phage():
    """박테리오파지: 정이십면체 머리(눈) + 꼬리 수축관 + 다리 6개"""
    ext=[('x0','body',(0,9.4,0))]
    for i in range(6):
        a=i*pi/3+pi/6;d=np.array([np.sin(a),0,np.cos(a)]);ext+=[('p%d'%i,'hip',tuple(d*.9+np.array([0,3.4,0]))),('q%d'%i,'p%d'%i,tuple(d*3.6+np.array([0,6.0,0]))),('r%d'%i,'q%d'%i,tuple(d*5.0+np.array([0,.3,0])))]
    h=G('phage','#38c6ff',(0,10.2,0),(2.5,2.9,2.4),limb=False,ext=ext);h.j['hip']=np.array([0,3.4,0]);h.u=1.2
    B=h.bw('body');sq=(1,1.22,1);ico(h,h.HC,2.75,B,'#2f9fe8','shiny',var=.13,sq=sq);edges(h,h.HC,2.77,B,'#c6f4ff',.12,sq=sq,k='shiny')
    h.shape=lambda D:h.HC+np.asarray(D,float)*np.array([2.35,2.85,2.38])
    h.dec((0,.0),.80,.62,'#d9f6ff',-.03,3.2,k='skin',n=34)
    # 꼬리: 목깃·수축 껍질·받침판·주삿바늘
    h.lathe([(.7,7.4),(1.25,7.3),(1.35,7.0),(.7,6.85)],B,'#ffcf3a','metal',seg=20)
    pr=[];cl=[]
    for i in range(9):
        y=6.9-i*.36;pr+=[(.62,y),(.86,y-.09),(.86,y-.27),(.62,y-.36)];cl+=['#1f6fb8','#5fd0ff','#5fd0ff','#1f6fb8']
    h.lathe(pr,h.bw(('body',.5),('hip',.5)),'#5fd0ff','shiny',cols=cl,seg=18)
    h.lathe([(.5,3.75),(1.25,3.6),(1.35,3.2),(1.0,2.95),(.3,2.9)],h.bw('hip'),'#ffcf3a','metal',seg=6,flat=True);h.lathe([(.22,3.0),(.20,2.0),(.02,1.3)],h.bw('hip'),'#e8f4ff','metal',seg=10)
    for i in range(6):
        a,b,c=h.j['p%d'%i],h.j['q%d'%i],h.j['r%d'%i];wa,wb,wc=[h.bw('%s%d'%(k,i)) for k in'pqr'];col='#7a5cf0'
        h.horn([(a-(b-a)*.08,.34),((a+b)/2,.26),(b,.24)],wa,col,k='shiny',n=8,m=9);h.ball(b,.42,h.bw(('p%d'%i,.5),('q%d'%i,.5)),'#ffcf3a','shiny',10,7);h.horn([(b,.25),((b+c)/2,.22),(c,.15)],wb,'#9d86ff',k='shiny',n=8,m=9);d=nz(np.array([c[0],0,c[2]]));h.ball(c+d*.15+[0,-.05,0],(.42,.26,.42),wc,'#ff5f9e','shiny',10,6)
    h.mug('#ff4f8a',mouth='grin',brow='#123a66',my=-.36,w=.20,h=.24,x=.33);return h
def amoeba():
    """아메바: 흘러내리는 몸 + 비치는 핵·수축포 + 위족 팔"""
    h=G('amoeba','#a6de4a',(0,4.6,0),(4.1,3.6,3.7),limb=True,hipw=.5,legl=1.6,arml=3.6,sh=(.80,.10),ext=[('x0','body',(0,7.4,0))])
    def f(D):
        D=np.asarray(D,float);a=np.arctan2(D[...,0],D[...,2]);y=D[...,1];lo=np.clip(-y,0,1)
        r=1+.10*np.sin(a*3+1.)*(1-y*y)+.24*lo*(1-lo*.35)*(1+.45*np.sin(a*5+.6))+.05*np.sin(y*6+a*2);P=h.HC+D*h.HR*r[...,None]*np.stack([np.ones_like(y)*(1-.18*np.clip(y,0,1)),np.where(y>0,1.08,1.0),np.ones_like(y)*(1-.10*np.clip(y,0,1))],-1);P[...,1]=np.maximum(P[...,1],.12+.10*np.sin(a*5));return P
    h.shape=f;w=lambda P:np.stack([h.bw(('body',np.clip((y-1.2)/2.4,.02,1)),('hip',np.clip(1-(y-1.2)/2.4,.02,1))) for y in P[:,1]])
    h.surf(w=w,cf=lambda D,c:c*(1-.16*np.clip(-D[:,[1]],0,1))+.10*np.clip(D[:,[1]],0,1),seg=48,m=34)
    # 비치는 듯한 세포 기관(겉에 볼록한 원반)
    for u,v,r,c in((1.75,.62,.30,'#7ab82e'),(-1.75,.55,.30,'#7ab82e'),(2.6,.2,.46,'#6aa624'),(-2.4,.5,.34,'#7ab82e'),(1.9,-.35,.24,'#d9ff9a'),(-1.0,.85,.20,'#d9ff9a'),(.55,.98,.17,'#d9ff9a'),(-2.9,-.1,.2,'#d9ff9a')):h.dec((u,v),r,r*.95,c,.03,2,k='shiny',n=18)
    for u,v,r in((2.6,.2,.25),(1.75,.62,.14)):h.dec((u,v),r,r,'#c05fd6',.07,2,k='shiny',n=16)
    # 머리 위 위족 세 가닥
    for a,l in((-.75,1.5),(.05,2.1),(.85,1.6)):
        p,n=h.on(a*1.6,1.25,-.3);h.horn([(p,.70),(p+n*l*.6+[a*.4,0,0],.48),(p+n*l+[a*1.0,.15,0],.42),(p+n*l+[a*1.5,.2,0],.20)],h.bw('x0'),'#b8ea5c',k='skin',n=9,m=10)
    for sg,x in((1,'L'),(-1,'R')):   # 위족 팔(끝이 뭉툭)
        a,b,c=h.j['ua'+x],h.j['la'+x],h.j['ha'+x];X=np.array([sg,0,0]);h.cord([a-X*.8,a,(a+b)/2,b,(b+c)/2,c,c+X*.7],[h.bw('ua'+x)]*3+[h.bw(('ua'+x,.5),('la'+x,.5)),h.bw('la'+x),h.bw('ha'+x),h.bw('ha'+x)],[1.0,.86,.66,.58,.62,.80,.62],'#b8ea5c','skin',m=12,n=18)
        for q in(-1,0,1):h.ball(c+X*.95+np.array([0,.0,q*.42]),(.42,.32,.30),h.bw('ha'+x),'#c9f56e','skin',9,6)
    h.mug('#ff8a2a',mouth='big',brow='#3f6a12',x=.36,y=.22,w=.24,h=.28,my=-.26,mw=.40,bt=.30,by=.38);return h
def _staph(id,n,R,C,col1,col2,legl,arml,band_=True,seed=0):
    h=G(id,col1,C,(R,R*.98,R*.95),hipw=.42,legl=legl,arml=arml,sh=(.96,.12),ext=[('x0','body',(0,C[1]+R*.8,0))]);B=h.bw('body')
    h.ball(h.HC,(R*.80,R*.80,R*.78),B,col2,'skin',20,14)
    for i,(u,v) in enumerate(dirs(n)):
        if abs(u)<.62 and -.62<v<.60:continue
        d=fd(u,v);r=R*(.33 if i%3 else .39);h.ball(h.HC+d*h.HR*.80,r,B,col1 if i%3 else col2,'shiny',14,10)
    h.shape=lambda D:h.HC+np.asarray(D,float)*np.array([R*.96,R*.92,R*1.0]);h.dec((0,-.02),.84,.70,col1,-.10,2.4,k='skin',n=34);return h
def staph():
    """황색포도상구균: 포도송이 덩치 + 챔피언 벨트"""
    h=_staph('staph',34,4.3,(0,7.4,0),'#ffb42e','#f08a1c',3.4,3.9);h.limbs('#ffc45a','#7a1f3c','#7a1f3c',ar=.55,lr=.55,hand=1.75,foot=1.45,cuff='#ffe08a',sole='#3a0f1e')
    h.mug('#e0305a',mouth='big',brow='#6a2410',x=.33,y=.12,w=.20,h=.23,my=-.30,mw=.36,bt=.45,bth=.10)
    A=np.linspace(0,2*pi,40,endpoint=False);h.cord([h.HC+np.array([np.sin(a)*4.15,-2.55,np.cos(a)*4.0]) for a in A],h.bw('body'),.50,'#7a1f3c','leather',closed=True,sq=1.3,m=8)
    o=h.HC+np.array([0,-2.55,4.25]);h.lathe([(1.25,-.2),(1.3,.12),(1.1,.28),(0,.32)],h.bw('body'),'#ffd84a','metal',o=o,d=(0,0,1),seg=24)
    for x,y in((0,.36),(-.34,.02),(.34,.02),(0,-.32),(-.55,.36),(.55,.36)):h.ball(o+np.array([x*.9,y,.34]),.24,h.bw('body'),'#b01f4a','shiny',9,6)
    return h
def ministaph():
    h=_staph('ministaph',20,2.5,(0,4.6,0),'#ffc84a','#f59a24',2.4,2.0);h.limbs('#ffd57a','#c23a5a','#c23a5a',ar=.27,lr=.32,cuff='#ffe9b0');h.mug('#e0305a',mouth='grin',brow='#6a2410',w=.24,h=.30,x=.36,y=.10,my=-.36);return h
def prion():
    """프리온: 잘못 접힌 단백질 리본(나선 + 병풍)"""
    h=G('prion','#ff5fd0',(0,4.3,0),(1.75,1.9,1.6),hipw=.42,legl=2.6,arml=1.9,ext=[('x0','body',(0,6.0,0)),('x1','x0',(0,7.4,0))]);B=h.bw('body')
    h.surf(cf=lambda D,c:c*(1-.18*np.clip(-D[:,[1]],0,1)))
    # 병풍 시트: 등 뒤 지그재그 판(화살표 리본)
    for q,cc in enumerate(('#7a5cff','#38c6ff','#ffcf3a')):
        x=(q-1)*1.05;P=[(x+(.25*(-1)**i),3.0+i*.55,-1.35-.35*(i%2)-.12*q) for i in range(8)];h.loft([(*p,.46,.10,3) for p in P],B,cc,'shiny',side=(1,0,0),n=30,m=8);t=np.array(P[-1]);h.loft([(*t,.85,.12,2),(*(t+[0,.55,.05]),.45,.11,2),(*(t+[0,1.05,.1]),.05,.08,2)],B,cc,'shiny',side=(1,0,0),n=7,m=8)
    # 머리 위 나선(알파 나선)
    P=[];W=[]
    for t in np.linspace(0,1,40):P.append((np.cos(t*19)*(.75-.25*t),5.7+t*3.0,np.sin(t*19)*(.75-.25*t)));W.append(h.bw(('x0',1-t),('x1',t+.001)))
    h.cord(P,np.array(W),[.24,.24,.22,.10],'#ff9ae6','shiny',m=8,n=70,sq=.7)
    h.limbs('#ff8adc','#7a5cff','#7a5cff',ar=.24,lr=.28,hand=.85,foot=.9,cuff='#ffcf3a');h.mug('#38f0c0',mouth='grin',x=.38,w=.26,h=.32,lid=.7,tilt=.3,brow='#6a1a5a',my=-.40);return h
def hpylori():
    """헬리코박터: 나선으로 꼬인 몸 + 한쪽 끝 편모 + 위산 방울"""
    ext=[('b%d'%i,('b%d'%(i-1)) if i else 'body',(0,8.8+i*1.25,0)) for i in range(4)]+[('x%d'%i,('x%d'%(i-1)) if i else 'hip',(0,4.6,-1.6-i*2.0)) for i in range(3)]
    h=G('hpylori','#2fc9a0',(0,6.4,0),(1.95,2.3,1.9),hipw=.46,legl=3.8,arml=2.8,ext=ext);h.j['body']=np.array([0,6.0,0])
    # 나선 몸: 골반에서 머리 위까지 굵은 관이 코르크 따개처럼
    P=[];W=[];nm=['hip','body','b0','b1','b2','b3'];ys=[4.2,6.2,8.8,10.05,11.3,12.55]
    for t in np.linspace(0,1,60):
        y=4.6+t*8.8;a=(y-6.4)*1.42+pi/2+pi;am=.0 if False else (.95*np.clip(abs(y-6.4)/1.6-.45,0,1));P.append((np.cos(a)*am,y,np.sin(a)*am-.0));k=np.interp(y,ys,range(6));i=min(4,int(k));W.append(h.bw((nm[i],1-(k-i)+1e-3),(nm[i+1],k-i+1e-3)))
    n=60;h.cord(P,np.array(W),[1.15,1.75,1.95,1.75,1.45,1.35,1.25,1.12,.9,.45],'#2fc9a0','skin',m=18,n=80)
    # 나선을 따라가는 밝은 줄
    Q=[np.array(p)+np.array([np.cos((p[1]-6.4)*1.42+pi/2+pi),0,np.sin((p[1]-6.4)*1.42+pi/2+pi)])*r for p,r in zip(P,np.interp(np.linspace(0,1,60),np.linspace(0,1,10),[1.05,1.65,1.85,1.68,1.38,1.28,1.18,1.05,.84,.40]))]
    h.cord([q for q,p in zip(Q,P) if p[1]>8.1],np.array([w for w,p in zip(W,P) if p[1]>8.1]),.26,'#a8ffe0','skin',m=7,n=50)
    h.shape=lambda D:h.HC+np.asarray(D,float)*np.array([1.96,2.3,1.96]);h.u=1.0
    P=[];W=[]
    for i in range(4):
        K=[];WW=[]
        for t in np.linspace(0,1,18):K.append(((i-1.5)*.35+np.cos(t*9+i*1.5)*.55*t**.5,4.9+(i%2)*.5+np.sin(t*9+i*1.5)*.55*t**.5,-1.2-t*5.6));k=t*2.4;j=min(1,int(k));WW.append(h.bw(('x%d'%j,1-min(1,k-j)+1e-3),('x%d'%(j+1),min(1,k-j)+1e-3)))
        h.cord(K,np.array(WW),[.20,.17,.13,.05],'#d8fff0','skin',m=7,n=34)
    h.limbs('#4fdcb6','#ff7a3a','#ff7a3a',cuff='#fff0c0');h.mug('#ff7a3a',mouth='grin',brow='#0f5a48',x=.40,y=.16,w=.26,h=.28,my=-.34,mw=.38);return h
def tb():
    """결핵균: 왁스(미콜산) 갑옷을 두른 막대 신사 + 신사 모자·지팡이 끈 다발"""
    h=G('tb','#d8c6a4',(0,8.2,0),(2.5,5.2,2.4),hipw=.44,legl=3.2,arml=3.3,sh=(1.0,.0),ext=[('x0','body',(0,13.0,0)),('x1','body',(0,8.2,2.4))]);h.shape=capsule(h,2.45,2.75);h.u=1.25;B=h.bw('body')
    h.surf(cf=lambda D,c:c*(1-.2*np.clip(-D[:,[1]],0,1)),m=36)
    # 겹겹의 왁스 판(앞은 얼굴 자리를 비움)
    for i,y in enumerate((-4.2,-3.0,-1.8,-.6,.6,1.8,3.0)):
        g=.85 if y>-.2 else .16;r=2.62+.12*(i%2);A=np.linspace(g,2*pi-g,34);rr=lambda yy:np.sqrt(max(0.05,1-max(0,(abs(yy)-2.75)/2.45)**2))
        h.sheet([[(np.sin(a)*r*rr(yy)*k,h.HC[1]+yy+.10*np.sin(a*7+i*2),np.cos(a)*r*rr(yy)*.98*k) for a in A] for yy,k in((y+1.15,1.0),(y+.6,1.03),(y,1.09))],B,'#b98a4a' if i%2 else '#c99c58','shiny',th=.22,edge='#f2d79a',er=.10)
    # 콧수염
    for sg in(1,-1):h.loft([(*h.fp(sg*.04,.02,.10),.16,.14,2),(*h.fp(sg*.28,-.02,.16),.24,.18,2),(*h.fp(sg*.55,.03,.18),.15,.13,2),(*h.fp(sg*.70,.13,.20),.03,.03,2)],B,'#5a3416','hair',side=(0,1,0),n=12,m=8)
    o=h.fp(0,1.5,-.05);w=h.bw('x0');h.lathe([(0,-.1),(2.3,-.05),(2.4,.12),(1.45,.22),(1.38,1.3),(1.5,2.1),(1.4,2.2),(0,2.22)],w,'#3a2a3e','leather',o=o,d=(-.08,1,-.06),seg=28,cols=['#3a2a3e','#3a2a3e','#3a2a3e','#c23a4a','#3a2a3e','#3a2a3e','#3a2a3e'])
    h.limbs('#d8c6a4','#ffffff','#4a2c1c',ar=.42,lr=.46,hand=1.35,foot=1.2,cuff='#c23a4a');h.mug('#c23a4a',x=.40,y=.42,w=.23,h=.19,mouth=None,brow='#5a3416',by=.26,bt=.32,bth=.10)
    # 외알 안경
    c=(.40,.42);h.cord([h.fp(c[0]+np.cos(a)*.31,c[1]+np.sin(a)*.25,.07) for a in np.linspace(0,2*pi,24,endpoint=False)],B,.09,'#ffd84a','metal',closed=True,m=7);h.cord([h.fp(.68,.32,.08),h.fp(.80,.05,.25),h.fp(.84,-.25,.18)],B,.05,'#ffd84a','metal',m=5);h.stroke([(-.14,-.20),(0,-.23),(.14,-.20)],[.02,.03,.02],'#5a1a1a',.03);return h
def candida():
    """칸디다: 효모 싹 + 균사 뿔 + 포자 주머니"""
    h=G('candida','#f6e6f0',(0,6.2,0),(3.0,2.8,2.8),hipw=.36,legl=3.9,arml=2.7,ext=[('x0','body',(0,8.6,0)),('x1','x0',(0,11.,0))]);B=h.bw('body')
    h.surf(cf=lambda D,c:c*(1-.20*np.clip(-D[:,[1]],0,1))-.05*np.clip(np.sin(D[:,[0]]*8)*np.sin(D[:,[1]]*7+1),0,1)*np.array([.2,1.6,.6]))
    # 출아(작은 효모가 달라붙음)
    for u,v,r in((1.75,.55,1.05),(-2.0,.35,1.25),(2.7,-.2,.9),(-1.35,1.0,.75),(-2.75,.9,.8),(2.3,1.0,.7)):
        p,n=h.on(u,v,r*.62);h.ball(p,(r,r*.95,r),B,'#ffd6ea','skin',14,10);h.cord([p-n*r*.72+np.cross(n,[0,1,.1])*0+a_*r*.62 for a_ in [np.cos(t)*frame(n)[0]+np.sin(t)*frame(n)[1] for t in np.linspace(0,2*pi,18,endpoint=False)]],B,.10,'#e58fb8','skin',closed=True,m=5)
    # 균사 뿔(마디 있는 가지)
    def hy(p,d,l,r,dep,w0):
        d=nz(d);n=max(2,int(l/.95));q=np.array(p,float)
        for i in range(n):
            e=q+d*(l/n);h.horn([(q,r),((q+e)/2,r*.92),(e,r*.98)],w0,'#d06ab0' if i%2 else '#e88cc8',k='skin',n=5,m=9);h.ball(e,r*1.18,w0,'#b8509a','skin',9,6);q=e
            if dep and i==n//2:hy(q,nz(d+np.array([.9*np.sign(d[0]+.01),.1,.25])),l*.5,r*.8,dep-1,h.bw(('x0',.4),('x1',.6)))
            d=nz(d+np.array([-.10*d[0],.16,0]))
        h.ball(q+d*r*1.6,r*1.9,w0,'#ffe27a','shiny',10,7)
    for sg in(1,-1):hy(h.fp(sg*.55,.95,-.1),np.array([sg*.75,1,-.1]),3.1,.38,1,h.bw('x0'))
    hy(h.fp(3.0,1.05,-.1),np.array([.1,1,-.35]),2.6,.34,0,h.bw('x0'))
    h.limbs('#f8cfe4','#8a3f9a','#8a3f9a',cuff='#ffe27a');h.mug('#b03fc0',mouth='grin',brow='#8a2f6a',x=.35,w=.22,h=.28,my=-.38,bt=.35);return h
def strep():
    """폐렴·연쇄상구균: 구슬 사슬이 채찍처럼 이어진 몸"""
    ext=[('c%d'%i,('c%d'%(i-1)) if i else 'body',(0,7.0-.12*i,-2.2-i*1.75)) for i in range(5)]
    h=G('strep','#ff7a5a',(0,6.8,0),(2.35,2.3,2.25),hipw=.38,legl=4.9,arml=2.7,ext=ext);h.surf(cf=lambda D,c:c*(1-.2*np.clip(-D[:,[1]],0,1)))
    for i in range(5):r=2.0-i*.26;h.ball(h.j['c%d'%i]+np.array([0,0,-.7]),(r,r*.98,r*.95),h.bw('c%d'%i),'#ffa07a' if i%2==0 else '#ff7a5a','shiny',20,14);h.cord([h.j['c%d'%i]+np.array([np.cos(a)*r*.62,np.sin(a)*r*.62,.75]) for a in np.linspace(0,2*pi,20,endpoint=False)],h.bw('c%d'%i),.16,'#ffe0b0','skin',closed=True,m=6)
    # 머리 위로 솟은 사슬 볏
    for i,(y,z,r) in enumerate(((9.35,-.1,.95),(10.6,-.6,.78),(11.5,-1.35,.62),(12.0,-2.2,.48))):h.ball((0,y,z),r,h.bw('body'),'#ffa07a' if i%2 else '#ff5a4a','shiny',14,10)
    # 투명 피막 고리(폐렴구균 피막)
    A=np.linspace(0,2*pi,36,endpoint=False);h.cord([h.fp(a,-.62,.12) for a in A],h.bw('body'),.24,'#8fe0ff','shiny',closed=True,m=8)
    h.limbs('#ff9a7a','#2f5fae','#2f5fae',cuff='#8fe0ff',sole='#8fe0ff');h.mug('#38c6ff',mouth='big',brow='#8a1f1a',my=-.32,mw=.36);return h
def boss():
    """페이션트 제로: 왕관 쓴 거대 바이러스 — 가슴의 빛나는 핵이 약점"""
    ext=[('x0','body',(0,13.6,0)),('core','body',(0,6.2,4.6))]+[('t%d'%i,('t%d'%(i-1)) if i%3 else 'body',(0,0,0)) for i in range(12)]
    h=G('boss','#7a2358',(0,9.0,0),(5.0,5.0,4.8),hipw=.4,legl=4.6,arml=5.0,sh=(.95,.10),ext=ext);B=h.bw('body')
    for q in range(4):
        a=[2.2,2.75,-2.75,-2.2][q];d=nz(np.array([np.sin(a),-.25+.2*(q in(0,3)),np.cos(a)]))
        for i in range(3):h.j['t%d'%(q*3+i)]=h.HC+d*(4.4+i*2.4)+np.array([0,-.5*i,0])
    h.surf(cf=lambda D,c:c*(1-.35*np.clip(-D[:,[1]],0,1))+np.array([.16,.02,.10])*np.clip(np.sin(D[:,[0]]*10+D[:,[1]]*4)*np.sin(D[:,[1]]*11),0,1),seg=48,m=36)
    for i,(u,v) in enumerate(dirs(66)):
        if (abs(u)<.98 and -.85<v<.72) or v>1.15 or v<-1.2 or (abs(abs(u)-1.57)<.28 and abs(v)<.3):continue
        p,n=h.on(u,v,-.1);L=2.0 if i%3 else 1.5;a,b,_=frame(n);h.lathe([(.50,-.1),(.27,.6),(.24,L)],B,'#4a1238','shiny',o=p,d=n,seg=10)
        for q in range(3):t=q*2*pi/3+i;h.ball(p+n*(L+.2)+(a*np.cos(t)+b*np.sin(t))*.42,(.48,.48,.48),B,'#ff3b6b' if i%3 else '#ffae2e','shiny',9,6)
    # 왕관
    o=h.fp(0,1.45,-.02);w=h.bw('x0');h.lathe([(2.4,-.6),(2.6,-.1),(2.55,.9),(2.35,.92),(2.2,-.6)],w,'#ffc22e','metal',o=o,seg=36)
    for i in range(9):
        a=i*2*pi/9;q=o+np.array([np.sin(a)*2.5,.85,np.cos(a)*2.5]);L=2.3 if i==0 else 1.6;h.lathe([(.72,0),(.55,L*.4),(.05,L)],w,'#ffc22e','metal',o=q,d=(np.sin(a)*.15,1,np.cos(a)*.15),seg=6,flat=True);h.ball(q+np.array([np.sin(a)*.15*L,L+.1,np.cos(a)*.15*L]),.34,w,'#ff3b6b' if i%2==0 else '#7cf0ff','shiny',10,7)
    # 핵(약점) 테두리와 빛
    c=h.fp(0,-.62,.0);n=nz(c-h.HC);h.lathe([(1.35,-.3),(1.55,.05),(1.35,.35),(1.05,.38)],B,'#ffc22e','metal',o=c,d=n,seg=30);h.ball(c+n*.10,(1.12,1.12,.70),h.bw('core'),'#ffe95a','glow',18,12);h.ball(c+n*.72,(.45,.45,.22),h.bw('core'),'#ffffff','glow',12,8)
    # 촉수 네 가닥
    for q in range(4):
        js=[h.j['t%d'%(q*3+i)] for i in range(3)];d=js[1]-js[0];K=[js[0]-d*.4,js[0],js[1],js[2],js[2]+d*.8+[0,.6,0]];W=[B,h.bw('t%d'%(q*3)),h.bw(('t%d'%(q*3),.4),('t%d'%(q*3+1),.6)),h.bw(('t%d'%(q*3+1),.4),('t%d'%(q*3+2),.6)),h.bw('t%d'%(q*3+2))];h.cord(K,np.array(W),[1.0,.9,.72,.5,.14],'#a53a78','skin',m=12,n=26)
        for i in range(5):t=(i+1)/6;p=np.array([np.interp(t*4,range(5),[k[a_] for k in K]) for a_ in range(3)]);wq=np.array([np.interp(t*4,range(5),[k[a_] for k in W]) for a_ in range(len(W[0]))]);h.ball(p+[0,.62-.35*t,0],.34-.18*t,wq,'#ff9ac0','shiny',9,6)
    h.limbs('#a53a78','#ffc22e','#3a1030',ar=.85,lr=.85,hand=2.4,foot=2.0,cuff='#3a1030',sole='#ffc22e')
    h.mug('#7cf0ff',x=.35,y=.26,w=.23,h=.24,mouth='big',my=-.12,mw=.42,brow='#2a0a20',by=.32,bt=.5,bth=.11);return h
ALL='virus corona adeno bacteria phage amoeba staph ministaph prion hpylori tb candida strep boss'.split()
if __name__=='__main__':
    from fin import *
    for n in (sys.argv[1].split(',') if sys.argv[1]!='all' else ALL):
        h=globals()[n]();reset();world((.62,.68,.74));m=paintmat(h);o,V,T,W=build(h,None,m);lo,hi=V.min(0),V.max(0);S=max(hi[1]-lo[1],(hi[0]-lo[0])*.86)*.1;c=(hi[1]+lo[1])*.05;print(n,len(T),lo.round(1),hi.round(1))
        for v in sys.argv[2]:
            a={'f':.5,'b':pi+.6,'s':-1.2}[v];cam((9*math.sin(a),-9*math.cos(a),c+1.3),(0,0,c),36/(S*1.25)*9.0);render('g_%s_%s.png'%(n,v),480,480,6)
