# 격투가 공통 틀: 실제 비율 몸 + 갑옷·투구·옷
from kit import *
from germ import *
from toonhead import Toon
def toonface(h,iris,brow,lid=.62,tilt=.30,bt=.26,mouth='smirk',jaw=.62,glow=False,w=.86,skin=None,ew=.21,eh=.17,mc='#7a2430',lash='#120d14',size=1.,deep=None,mw=.17):
    """만화 얼굴"""
    h.head(size=size,jaw=jaw,w=w,blk=.0,nose=.10,ear=True,chin=.05);h.eye0(iris,w=ew,h=eh,lid=lid,tilt=tilt,y=-.06,x=.38,lash=lash,lw=.085,wing=.09,ish=1.0,glow=glow,deep=deep);h.brows0(brow,tilt=bt,y=.19,th=.10,w=.26,arch=.03);h.mouth0(mouth,y=-.52,w=mw,col=mc)
    h.ey=h.j['eyeL'][1];return h
def body(sex='male',mus='max',wt='average',v=0.,ex={},**k):
    m=mac(sex,'young',mus,wt)
    if v:m['torso/torso-vshape-incr']=v
    m.update(ex);q=dict(head=1.24,hand=1.42,foot=1.34,sh=1.26,leg=1.10,arm=1.04);q.update(k);return Body(m,**q)
class Fi(Toon):
    def __init__(s,id,b,skin):
        super().__init__(id,b,skin);t=s.j['top'];e=s.j['eyeL'];hd=s.w('head')>.7
        s.ey=e[1];s.S_=(t[1]-e[1]);s.zf=s.P[hd][:,2].max();s.zc=(s.P[hd][:,2].max()+s.P[hd][:,2].min())/2;s.xw=s.P[hd][:,0].max()
        s.wy=s.Y('hip',.6,'spine');s.ny=s.Y('neck');s.hw=s.bw('head');s.er=np.sort(np.linalg.norm(s.P-e,axis=1))[:36].mean()
    @property
    def sk_c(s):return s.HC if hasattr(s,'HC') else s.skc_ if hasattr(s,'skc_') else np.array([0,s.ey-.02*s.S_,s.zc])
    @sk_c.setter
    def sk_c(s,v):s.skc_=v
    def suit(s,col,off=.05,k='cloth'):
        """목까지 덮는 옷"""
        return s.shell(np.minimum((.5-s.w('head'))*1.4,9),off,col,k,1)
    def torso(s,lo,hi,col,off=.18,k='metal',arm=.10,sm=5,rim=None,r=.06):
        return s.shell(np.minimum(s.F_torso(s.wy+lo,s.ny+hi,arm),9),off,col,k,sm,rim=rim,rimr=r)
    def pecs(s,col,off=.32,k='metal',rim=None,lo=.05,hi=-.35,cx=.05):
        """가슴판 두 짝"""
        y0=s.Y('chest',lo,'neck');y1=s.ny+hi
        for sg in(1,-1):
            s.shell(np.minimum(np.minimum(np.minimum(s.y-y0,y1-s.y),s.N[:,2]*1.2+.05),np.minimum((s.x*sg-cx)*1.,(.22-np.maximum(s.ta['L'],s.ta['R']))*2)),off,col,k,6,rim=rim,rimr=.05,cover=False)
    def abs_(s,col,off=.24,k='metal',rows=3,rim=None,w=.95):
        y0=s.wy+.15;y1=s.Y('chest',.02,'neck');h=(y1-y0)/rows
        for i in range(rows):
            f=np.minimum(np.minimum(s.y-(y0+i*h+.04),y0+(i+1)*h-.04-s.y),np.minimum(s.N[:,2]*1.5,(w*(.8+.1*i)-np.abs(s.x))));s.shell(f,off,col,k,5,rim=rim,rimr=.035,cover=False)
    def limb(s,col,off=.16,arm=None,leg=None,k='metal',rim=None,sm=4,r=.05,fr=None):
        """팔(arm=(a,b)) 다리(leg=(a,b)) 보호대. fr: 앞면만"""
        for x in'LR':
            if arm:s.shell(s.F_arm(x,*arm),off,col,k,sm,rim=rim,rimr=r,cover=False)
            if leg:
                f=s.F_leg(x,*leg)
                if fr is not None:f=np.minimum(f,s.N[:,2]+fr)
                s.shell(f,off,col,k,sm,rim=rim,rimr=r,cover=False)
        return s
    def knee(s,col,r=.62,k='metal',rim=None,out=.55):
        for x in'LR':
            o=s.j['ll'+x];w=s.bw(('ul'+x,.5),('ll'+x,.5));s.dome(o+np.array([0,.05,.05]),(0,.05,1),(0,1,0),(r*1.15,r*.92,r*1.25*out/.55),w,col,k,ang=1.25,rim=rim,rimr=.05)
    def shoulder(s,col,r=1.,k='metal',rim=None,up=.55,layers=1,col2=None,only='LR',ang=1.3,lift=.05):
        for x in only:
            sg=1 if x=='L' else -1;w=s.bw(('ua'+x,.7),('cl'+x,.3));o=s.j['ua'+x]+np.array([sg*.12,lift,0]);n=(sg*.85,up,0)
            for i in range(layers):
                q=1-.13*i;d=nz(n);s.dome(o-np.array([0,.34*i,0])+np.array([sg*.10*i,0,0]),(sg*(.85+.25*i),up*(1-.45*i),0),(0,0,1),(r*q,r*q*.95,r*.86*q),w,(col2 or col) if i%2 else col,k,ang=ang,rim=rim,rimr=.055)
        return s
    def helm(s,col,off=.16,k='metal',rim=None,face=True,neck=.25,cut=None,sm=16):
        """머리 모양을 따라가는 투구. face=False 면 얼굴은 비움"""
        f=np.minimum((s.w('head')-.35)*2,s.y-(s.ey-s.S_*1.35))
        if not face:
            q=np.maximum(np.maximum(s.y-(s.ey+s.S_*.42),(s.ey-s.S_*2.2)-s.y),np.maximum(np.abs(s.x)-s.xw*.74,(s.zc+.1)-s.z));f=np.minimum(f,q)
        if cut is not None:f=np.minimum(f,cut)
        return s.shell(f,off,col,k,sm,rim=rim,rimr=.05)
    def visor(s,col,y=0.,h=.17,w=.80,off=.24,k='glow',slant=.0,shape=None,sm=16,rim=None):
        """눈 높이의 빛나는 가리개"""
        d=np.abs(s.x)/s.xw;yy=(s.y-s.ey-y*s.S_)/s.S_-slant*d;hh=h if shape is None else shape(d)
        f=np.minimum(np.minimum((hh-np.abs(yy))*s.S_,(w-d)*s.xw),(s.w('head')-.5)*2);f=np.minimum(f,s.z-s.zc)
        return s.shell(f,off,col,k,sm,rim=rim,rimr=.03,cover=False)
    def mask(s,col,off=.22,k='metal',top=-.12,bot=-1.2,w=.78,rim=None,sm=16):
        d=np.abs(s.x)/s.xw;yy=(s.y-s.ey)/s.S_;f=np.minimum(np.minimum((top+.10*d-yy)*s.S_,(yy-bot)*s.S_),np.minimum((w-d)*s.xw,(s.w('head')-.4)*2));return s.shell(np.minimum(f,s.z-s.zc+.1),off,col,k,sm,rim=rim,rimr=.035)
    def hq(s,a,e,k=1.):
        """머리(투구) 표면 점(방위 a, 높이 e)"""
        if hasattr(s,'HM'):return s.HM(np.arctan2(np.sin(a),np.cos(a)),np.clip(e/(pi/2),-1,1.),(k-1)*.6)
        return s.S(a,e,k*1.05) if hasattr(s,"HC") else s.skull(a,e,k)[0]
    def hard(s,col,c2,glow,big=1.,keel=.10,jaw=.55,chin=.10,brow=.10,sw=.95,sh=.11,sy=-.02,slant=.12,sout=.0,vent=3,tslot=0.,k='metal',c3=None,up=1.,trim=None,rec=.09,dk='#0d0f16',cheek=.0):
        """각진 투구: 이마·눈틈·턱을 따로 가진 단단한 면. HM(az,v,띄움) 으로 표면 점을 얻음"""
        c=np.array([0,s.ey-.02*s.S_,s.zc-.06]);rx=(s.xw*.98+.17)*big;ru=(s.S_*1.02+.22)*big*up;rd=s.S_*1.42*big;rf=(s.zf-s.zc+.20)*big;rb=(s.zf-s.zc+.30)*big
        def HM(a,v,o=0.):
            u=max(v,0);d=max(-v,0);ca,sa=np.cos(a),np.sin(a);f=max(0,ca);hz=np.cos(u*pi/2)**.72 if u>0 else 1-(jaw*(.35+.65*f))*d**1.5*.75
            e=2/2.35;x=np.sign(sa)*abs(sa)**e*(rx*(1+cheek*np.exp(-((v+.35)/.25)**2))+o);z=np.sign(ca)*abs(ca)**e*((rf if ca>0 else rb)+o);z+=f**8*keel*(1.2-.6*abs(v))+f**3*chin*np.exp(-((v+.85)/.3)**2)+f**2*brow*np.exp(-((v-.16)/.10)**2)
            y=(ru*np.sin(u*pi/2)*(1+.0*f)+ (o if u>.8 else o*u)) if u>0 else -rd*d*(1-.10*(1-f)*0+(.0 if f>0 else -.28*abs(ca)*d))
            return c+np.array([x*hz,y,z*hz])
        s.HM=HM;A=np.linspace(-pi,pi,73);w=s.hw;sb=lambda a:sy-sh+slant*(abs(a)/1.2);st=lambda a:sy+sh*(1-.35*min(1,abs(a)/1.2))+slant*(abs(a)/1.2)
        def grid(rows,col,k,off=0,flip=False,am=None,cc=None):
            Az=A if am is None else np.linspace(-am,am,41);V=[HM(a,r(a),off) for r in rows for a in Az];n=len(Az);T=[]
            for i in range(len(rows)-1):
                for q in range(n-1):X=i*n+q;T+=[(X,X+1,X+n+1),(X,X+n+1,X+n)]
            C=hx(col) if cc is None else np.concatenate([np.tile(hx(cc(i)),(n,1)) for i in range(len(rows))]);s.add(np.array(V),np.array(T),w,C,k)['sh']=1
        L=lambda f,g,t:(lambda a:f(a)*(1-t)+g(a)*t);one=lambda a:.999;low=lambda a:-1.;F=lambda q:(lambda a:(q if 1 else 0))
        cut=lambda f,g:(lambda a:f(a) if abs(a)<sw else (f(a)+g(a))/2)   # 옆·뒤에서는 눈틈이 닫힘
        T_=cut(st,sb);B_=cut(sb,st)
        grid([L(T_,one,t) for t in np.linspace(0,1,15)],col,k);grid([L(low,B_,t) for t in np.linspace(0,1,12)],c2,k)
        grid([L(sb,st,t) for t in(-.25,.0,.5,1.,1.25)],glow,'glow',off=-rec,am=sw+.03)
        for f in(st,sb):s.cord([HM(a,f(a),.012) for a in np.linspace(-sw,sw,31)],w,.030,trim or dk,'metal' if trim else 'leather',m=6)
        for sg in(1,-1):s.cord([HM(sg*sw,sb(sw),.012),HM(sg*sw,st(sw),.012)],w,.03,trim or dk,'metal' if trim else 'leather',m=5)
        if tslot:   # 세로 틈
            for t0 in(0,):P=[HM(0,v,.018) for v in np.linspace(sy-sh*.8,sy-sh-tslot,8)];s.loft([(*p,.075,.03,4) for p in P],w,glow,'glow',side=(1,0,0),n=10,m=8)
        for i in range(vent):   # 숨구멍
            for sg in(1,-1):s.loft([(*HM(sg*a,-.52-.12*i+.05*(a-.2),.012),.035,.03,3) for a in np.linspace(.16,.50-.05*i,5)],w,dk,'leather',side=(0,1,0),n=7,m=6)
        for f,r in((lambda t:HM(0,.22+t*.74,.012),.022),):s.cord([f(t) for t in np.linspace(0,1,14)],w,r,c3 or dk,'leather',m=5)   # 정수리 이음선
        for sg in(1,-1):s.cord([HM(sg*(sw+.10),v,.010) for v in np.linspace(-.95,.55,18)],w,.022,c3 or dk,'leather',m=5)
        s.cov|=(s.w('head')>.55)&(s.y>s.ey-rd*.95);return s
    def pods(s,col,col2=None,r=.36,a=1.62,v=-.02,k='metal'):
        for sg in(1,-1):
            p=s.HM(sg*a,v,-.05);d=(sg,0,0);s.lathe([(r,-.05),(r,.10),(r*.82,.17),(r*.55,.17),(r*.50,.12)],s.hw,col,k,o=p,d=d,seg=22);s.ball(p+np.array([sg*.12,0,0]),(r*.18,r*.46,r*.46),s.hw,col2 or col,'glow' if col2 else k,12,7)
    def fin(s,col,h=.55,w=.10,v0=.30,back=.55,k='metal'):
        """투구 볏"""
        P=[s.HM(0,v0,0),s.HM(0,.62,h*.55),s.HM(0,.97,h),s.HM(pi,.62,h*.9),s.HM(pi,back-.25,h*.15)];s.loft([(*p,w*q,.16*q2,2) for p,q,q2 in zip(P,(.4,1,1.1,1,.4),(.6,1.3,1.7,1.5,.4))],s.hw,col,k,side=(1,0,0),n=20)
    def spike(s,o,d,l,r,w,col,col2=None,k='metal',seg=8,bend=0):
        d=nz(d);o=np.array(o,float);P=[o-d*r*.3,o+d*l*.4+np.array([0,bend*.3,0]),o+d*l*.75+np.array([0,bend*.7,0]),o+d*l+np.array([0,bend,0])];s.loft([(*p,a,a,2) for p,a in zip(P,(r,r*.72,r*.36,.015))],w,col,k,n=10,m=seg,col2=col2,pt=True);return s
    def coat(s,col,y0,y1,r0,r1,col2=None,edge=None,open_=.55,folds=9,fd=.07,w=None,zs=.8,off=0,k='cloth',th=.09):
        """앞이 열린 긴 자락"""
        return s.skirt(y0,y1,r0,r1,open_,2*pi-open_,col,w if w is not None else s.bw('hip'),s.bw('hip'),folds=folds,fd=fd,rowsn=11,cols=64,col2=col2,edge=edge,cz=s.j['hip'][2],zs=zs,off=off,k=k,th=th)
    def flap(s,a0,a1,y0,y1,r0,r1,col,edge=None,k='cloth',zs=.8,folds=2,fd=.03,hem=None,col2=None):
        return s.skirt(y0,y1,r0,r1,a0,a1,col,s.bw('hip'),s.bw('hip'),folds=folds,fd=fd,rowsn=9,cols=16,edge=edge,cz=s.j['hip'][2],zs=zs,hem=hem,col2=col2,k=k)
    def pouch(s,a,y,col,sz=(.34,.36,.2),trim=None,r=1.38,zs=.8):
        o=np.array([np.sin(a)*r,y,s.j['hip'][2]+np.cos(a)*r*zs]);n=nz([np.sin(a),0,np.cos(a)]);sd=np.cross([0,1,0],n);s.loft([(*(o+n*t),sz[0]*q,sz[1]*q,5) for t,q in((-.12,.9),(0,1),(sz[2],1),(sz[2]+.05,.85))],s.bw('hip'),col,'leather',side=sd,n=8,m=12,flat=False)
        if trim:s.ball(o+n*(sz[2]+.06),.07,s.bw('hip'),trim,'metal',8,5)
    def neckring(s,col,off=.3,k='metal',rim=None,lo=-.35,hi=.25):
        return s.shell(np.minimum(np.minimum(s.y-(s.ny+lo),s.ny+hi-s.y),(s.w('neck','chest')-.6)*2),off,col,k,6,rim=rim,rimr=.05,cover=False)
    def core(s,y,col,r=.24,rim='#d8dde8',w='chest',x=0,off=.30):
        o=s.front(y,x,off);s.lathe([(r*1.35,-.12),(r*1.35,.04),(r*1.05,.10),(r*.9,.02)],s.bw(w),rim,'metal',o=o,d=(x*.12,0,1),seg=20);s.ball(o+np.array([0,0,.02]),(r*.92,r*.92,r*.45),s.bw(w),col,'glow',14,8)
def seam(s,pts,w,col='#1a1f2b',r=.028):
    """판 이음선"""
    s.cord(np.array(pts,float),s.bw(w) if isinstance(w,str) else w,r,col,'leather',m=5)
def blade(h,o,d,n,L,w0,col,edge,w,curve=0.,th=.10,tip=.75,m=14):
    """휘어진 칼날: o 시작, d 방향, n 날 방향"""
    d=nz(d);n=nz(n-d*(np.asarray(n)@d));K=[]
    for i,u in enumerate(np.linspace(0,1,9)):K.append((*(o+d*L*u+n*curve*u*u),w0*(1 if u<tip else max(.04,1-((u-tip)/(1-tip))**1.6)),th*(1-.5*u),1.6))
    h.loft(K,w,col,'metal',side=n,n=m,m=8);K2=[(p[0]+n[0]*p[3]*.86,p[1]+n[1]*p[3]*.86,p[2]+n[2]*p[3]*.86,p[3]*.22,.02,1.4) for p in K];h.loft(K2,w,edge,'glow',side=n,n=m,m=6)
def hairball(h,col,c2,seed,front=(),n=28,lo=.05,hi=1.35,l=(.45,.8),up=.35,wd=.25,rng=.7,fall=0.):
    R=np.random.RandomState(seed)
    for a,e,L_,w_,dr,dn in front:
        p=h.hq(a,e,1.02);h.lock([p,p+np.array([dr*.3,.22,.28])*L_,p+np.array([dr*.9,-.02,.56])*L_,p+np.array([dr*1.5,-dn,.56])*L_],[w_*.8,w_,w_*.7,.02],.45,col,c2)
    for i in range(n):
        a=R.uniform(rng,2*pi-rng);e=R.uniform(lo,hi);p=h.hq(a,e,1.0);d=nz(p-h.sk_c);L_=R.uniform(*l);h.lock([p-d*.05,p+d*L_*.45+np.array([0,up*.6,0]),p+d*L_*.85+np.array([0,up-fall,-.1])],[wd*1.08,wd*.9,.02],.55,col,c2)
def guard(h,wide=.0,low=0.,hand=80,tilt=8):
    """기본 겨루기 자세(미리보기·카드용)"""
    p=Pose(h);p.rot('hip',(0,1,0),-28).rot('spine',(1,0,0),tilt).rot('chest',(0,1,0),-6).rot('head',(0,1,0),30).rot('head',(1,0,0),2)
    p.aim('L','arm',(.42,-.80,.45),(-.18,.72,.62),grip=(-.15,.5,-.8),fd=(-.18,.72,.62),curl=hand);p.aim('R','arm',(-.52,-.84,.14),(.22,.72,.58),grip=(.15,.5,-.8),fd=(.22,.72,.58),curl=hand)
    p.aim('L','leg',(.22+wide,-.86,.50+low),(.02,-.97,-.24));p.aim('R','leg',(-.40-wide,-.86,-.06),(-.10,-.84,-.52));p.foot={'L':rot((0,1,0),.15),'R':rot((0,1,0),-.95)}
    return p.ground()
