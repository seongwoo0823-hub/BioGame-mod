# 카툰 머리: 매끈한 두상 + 붙임 눈·입
from kit import *
MATK['ink']=(0,0,1,0)
def fd(u,v):
    u,v=np.asarray(u,float),np.asarray(v,float);return np.stack([np.sin(u)*np.cos(v),np.sin(v),np.cos(u)*np.cos(v)],-1)
class Toon(H):
    def head(s,size=1.,w=.86,d=.90,jaw=.70,cheek=.05,chin=.0,brow=0.,flat=.93,ear=True,blush='#f0806a',blk=.45,nose=.085,nosec=None,earp=0.):
        j=s.j;hh=(j['top'][1]-j['eyeL'][1])*size;s.HC=np.array([0,j['eyeL'][1]+(size-1)*hh*.6,(j['eyeL'][2]+j['head'][2]*1.35)/2.35]);s.HR=np.array([hh*w,hh,hh*d]);s.hp=(jaw,cheek,chin,brow,flat);s.u=hh/2.
        blk=0;jaw=max(jaw,.90) if jaw<1 else jaw;cheek=max(cheek,.05);i=s.W[:,JI['head']]>.5;e=s.P-s.HC;q=s.hs(e/np.linalg.norm(e,axis=1,keepdims=True));m=(s.W[:,JI['head']][:,None]).clip(0,1);m=np.clip((m-.35)/.4,0,1);s.P=s.P*(1-m)+q*m;s.sm={0:s.P};s.N=vnorm(s.P,BT);s.y=s.P[:,1];s.x=s.P[:,0];s.z=s.P[:,2]
        s.cov|=(s.W[:,JI['head']]>.75);s._ft=None;del s._ft
        w_=s.bw('head');V=[];Tt=[];sg=44;mm=34
        for a in np.linspace(.02,pi-.02,mm):
            for b in np.linspace(0,2*pi,sg,endpoint=False):V.append((np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)))
        D=np.array(V);V=s.hs(D);U=np.arctan2(D[:,0],D[:,2]);Vv=np.arcsin(D[:,1])
        for a in range(mm-1):
            for b in range(sg):
                e=(b+1)%sg;A,B,C,E=a*sg+b,a*sg+e,a*sg+sg+e,a*sg+sg+b;Tt+=[(A,B,C),(A,C,E)]
        C=np.tile(s.skin,(len(V),1));g=np.exp(-(((np.abs(U)-.68)/.24)**2+((Vv+.36)/.15)**2))[:,None]*blk;C=C*(1-g)+hx(blush)*g;g=np.exp(-((U/.13)**2+((Vv+.24)/.12)**2))[:,None]*blk*.8;C=C*(1-g)+hx(blush)*g
        g=np.clip((-Vv-.75)/.5,0,1)[:,None]*.35;C=C*(1-g)+s.skin*np.array([.72,.6,.66])*g
        s.add(V,Tt,w_,C,'skin',name='head')
        # 코: 작은 봉우리
        if ear:
            for sg in(1,-1):
                c=s.fp(sg*1.52,-.10,-.02);u=s.u;tip=earp*u;s.loft([(*(c+np.array([sg*.02,-.30,0])*u),.05*u,.10*u,2),(*(c+np.array([sg*.14,-.12,-.05])*u),.09*u,.20*u,2),(*(c+np.array([sg*.24,.20,-.12])*u),.09*u,.25*u,2),(*(c+np.array([sg*.22,.42,-.16])*u+np.array([sg*tip*.7,tip,-tip*.3])),.05*u,(.12 if not earp else .03)*u,2)],w_,s.skin,'skin',side=(1,0,.2),n=10,m=10)
        return s
    def hs(s,D):
        """방향 → 머리 겉면"""
        D=np.asarray(D,float);jaw,ck,chin,br,fl=s.hp;y=D[...,1];dn=np.clip(-y,0,1);t=dn**1.25;fx=1-(1-jaw)*t*1.15+ck*np.exp(-((y+.30)/.22)**2);z=D[...,2];fz=np.where(z>0,fl+(1-fl)*(np.abs(D[...,0])),1.)+np.where(z>0,chin*np.exp(-((y+.80)/.22)**2)+br*np.exp(-((y-.22)/.10)**2),0)-np.where(z<0,.22*t,0)
        return s.HC+D*s.HR*np.stack([fx,np.ones_like(y),fz],-1)
    def fp(s,u,v,off=0):
        """얼굴 각도(u 좌우, v 위아래) 위의 점, off 만큼 띄움"""
        d=fd(u,v);p=s.hs(d);return p+d*off*s.u
    def dec(s,c,ru,rv,col,off,e=2.,rot=0,lid=None,k='ink',n=26,low=None,shape=None):
        """붙임 조각. lid=(높이,기울기) 위쪽을 자름, low=(높이,기울기) 아래쪽을 자름"""
        a=np.linspace(0,2*pi,n,endpoint=False);V=[];Tt=[]
        for kk in(1,.66,.33,.01):
            x=np.sign(np.cos(a))*abs(np.cos(a))**(2/e)*kk;y=np.sign(np.sin(a))*abs(np.sin(a))**(2/e)*kk
            if shape is not None:y=y+shape(x)
            X=x*ru;Y=y*rv;X,Y=X*np.cos(rot)-Y*np.sin(rot),X*np.sin(rot)+Y*np.cos(rot);X=X+c[0];Y=Y+c[1]
            if lid is not None:Y=np.minimum(Y,lid(X))
            if low is not None:Y=np.maximum(Y,low(X))
            V.append(s.fp(X,Y,off))
        V=np.concatenate(V)
        for i in range(3):
            for q in range(n):
                f=(q+1)%n;A,B,C,D=i*n+q,i*n+f,i*n+n+f,i*n+n+q;Tt+=[(A,B,C),(A,C,D)]
        return s.add(V,Tt,s.bw('head'),col,k)
    def stroke(s,P,wd,col,off=.03,k='ink',n=16,th=.35):
        """얼굴 위 붓선: P=(u,v) 점, wd=굵기"""
        q=cr(np.array([(a,b,w) for (a,b),w in zip(P,wd)]),n);p=s.fp(q[:,0],q[:,1],off);o=p-s.HC;tn=np.gradient(p,axis=0);sd=np.cross(tn,o);sd/=np.linalg.norm(sd,axis=1,keepdims=True)+1e-9;ww=np.maximum(q[:,2],.002)*s.u*2
        up=o/np.linalg.norm(o,axis=1,keepdims=True);V=np.concatenate([p+sd*ww[:,None]/2,p-sd*ww[:,None]/2,p+up*ww[:,None]*th]);T_=[];m=n
        for i in range(n-1):T_+=[(i,i+1,2*m+i+1),(i,2*m+i+1,2*m+i),(2*m+i,2*m+i+1,m+i+1),(2*m+i,m+i+1,m+i)]
        T_=np.array(T_);N=vnorm(V,T_)
        if (N[2*m:]*up).sum()<0:T_=T_[:,::-1]
        return s.add(V,T_,s.bw('head'),col,k)
    def dface(s,ex=.37,ey=-.07,r=.058,my=-.34,mw=.44,mc=None,mo=.028,ec='#17131c'):
        """콩알 눈 두 개 + 길게 실룩 웃는 입(모든 캐릭터 공통 표정)"""
        for sg in(1,-1):s.ball(s.fp(sg*ex,ey,.0),np.array([r,r*1.12,r*.55])*2*s.u,s.bw('head'),ec,'ink',14,9,R=np.stack([(q:=nz(np.cross([0,1,0],fd(sg*ex,ey)))),np.cross(fd(sg*ex,ey),q),fd(sg*ex,ey)],1))
        n=13;T_=np.linspace(-1,1,n);P=[(t*mw,my+.085*t*t+.016*np.sin(t*4.2+.6)) for t in T_];s.stroke(P,[.012]+[.023]*(n-2)+[.012],mc or ec,mo,n=30);return s
    def eye(s,*a,**k):return s.dface(**getattr(s,'fkw',{}))
    def brows(s,*a,**k):return s
    def mouth(s,*a,**k):return s
    def eye0(s,iris,x=.40,y=-.06,w=.20,h=.25,lid=.75,tilt=0.,low=-1.,lash='#2a1216',lw=.075,wing=.10,white='#fbf6ee',pup='#1a0d12',look=(0,0),ish=1.,bot=True,glow=False,e=2.3,hl=True,sides=(1,-1),deep=None):
        """카툰 눈. lid 위꺼풀 높이(1=다 뜸), tilt 바깥쪽 올라감"""
        I=hx(iris);dk=hx(deep) if deep else I*.38
        for sg in sides:
            c=(sg*x,y);L=lambda X,sg=sg:y+h*lid+tilt*(X-c[0])*sg;B=lambda X,sg=sg:y+h*low+tilt*.6*(X-c[0])*sg
            kw=dict(lid=L,low=B)
            s.dec(c,w,h,white,.012,e,**kw)
            ci=(c[0]-sg*w*.10+look[0]*w,y+look[1]*h-.01);ri=w*.74*ish;rv=h*.80*ish
            if glow:s.dec(c,w*.94,h*.94,iris,.020,e,k='glow',**kw)
            else:
                s.dec(ci,ri,rv,dk,.020,2.1,**kw);s.dec((ci[0],ci[1]-rv*.18),ri*.84,rv*.76,I,.027,2.1,**kw);s.dec((ci[0],ci[1]-rv*.48),ri*.58,rv*.36,I*.45+.55,.033,2.1,**kw);s.dec(ci,ri*.44,rv*.50,pup,.040,2,**kw)
                if hl:s.dec((ci[0]-ri*.34,ci[1]+rv*.38),ri*.32,rv*.26,'#ffffff',.050,2,**kw);s.dec((ci[0]+ri*.38,ci[1]-rv*.42),ri*.15,rv*.13,'#ffffff',.050,2,**kw)
            # 위 속눈썹
            P=[];W_=[]
            for t in np.linspace(-.05,1.0,10):
                a=pi*(1-t);X=np.cos(a)*w*1.04;Y=np.sign(np.sin(a))*abs(np.sin(a))**(2/e)*h*1.03;X_=c[0]+sg*X;Yv=min(y+Y,L(X_)+lw*.2);P.append((X_,Yv));W_.append(lw*(.35+.75*np.sin(min(1,.25+t*.75)*pi*.62)))
            if wing:P.append((c[0]+sg*(w*1.04+wing),P[-1][1]+wing*.75));W_.append(.004)
            s.stroke(P,W_,lash,.045)
            if bot:
                P=[];
                for t in np.linspace(.12,.88,7):a=pi+pi*t;X_=c[0]+np.cos(a)*w;P.append((X_,max(y+np.sin(a)*h*1.02,B(X_)-.01)))
                s.stroke(P,[.005,.018,.024,.026,.024,.018,.005],np.asarray(hx(lash))*.6+s.skin*.35,.02)
        return s
    def brows0(s,col,y=.30,x=.40,w=.24,th=.07,arch=.05,tilt=0.,k='hair',sides=(1,-1)):
        """tilt>0 안쪽이 내려감(강한 인상)"""
        for sg in sides:
            P=[(sg*(x-w+2*w*t),y+arch*np.sin(pi*t*.9)+tilt*(t-.35)) for t in np.linspace(0,1,7)];s.stroke(P,np.array([.55,.95,1.,.95,.8,.55,.08])*th*1.25,col,.02,k,18,.6)
        return s
    def mouth0(s,kind='smile',y=-.50,w=.17,col='#7a2430',lip=None,teeth=True,tw=0.):
        if kind in('smile','smirk','flat','frown'):
            c={'smile':.055,'smirk':.03,'flat':0,'frown':-.05}[kind];P=[(t*w,y+c*(t*t)*1.0-c*.5+(tw+(.05 if kind=='smirk' else 0))*t) for t in np.linspace(-1,1,9)]
            if lip:s.dec((0,y-.035),w*.50,.050,lip,.010,2);s.dec((0,y+.022),w*.55,.030,hx(lip)*.92,.010,2)
            s.stroke(P,[.006,.022,.028,.030,.030,.030,.028,.022,.006],col,.022)
        else:   # 벌린 입
            hh={'open':.10,'grin':.085,'big':.15}[kind];top=lambda X:y+.045*(X/w)**2+tw*X/w
            s.dec((0,y),w,hh*1.5,'#5a1420',.010,2.2,lid=top)
            if kind!='grin':s.dec((0,y-hh*.95),w*.58,hh*.42,'#f0707a',.018,2)
            if teeth:s.dec((0,y),w*.93,hh*1.35,'#fffaf0',.020,2.2,lid=lambda X:top(X)-.004,low=(lambda X:y-hh*.42+.03*(X/w)**2) if kind!='grin' else (lambda X:y-hh*1.05+.05*(X/w)**2))
            if kind=='grin':
                s.stroke([(t*w*.9,y-hh*.50+.045*t*t) for t in np.linspace(-1,1,7)],[.004,.012,.014,.014,.014,.012,.004],'#b98a86',.026)
                for t in(-.6,-.2,.2,.6):s.stroke([(t*w,y+.04*t*t-.01),(t*w,y-hh*.95+.05*t*t)],[.008,.008],'#c9a09a',.026,n=4)
            s.stroke([(t*w*1.05,top(t*w*1.05)+.004) for t in np.linspace(-1,1,9)],[.006,.022,.026,.028,.028,.028,.026,.022,.006],col,.026)
        return s
    @property
    def sk_c(s):return s.HC
    def S(s,a,e,k=1.1):
        d=np.array([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)]);return s.HC+(s.hs(d)-s.HC)*k
    def scalp(s,col,front=.52,side=.10,nape=-.45,off=1.055,k='hair',vf=None):
        """두피 덮개: 앞머리선 front, 옆 side, 목덜미 nape (각도)"""
        sg=40;mm=14;V=[];Tt=[]
        for i in range(mm+1):
            for q in range(sg):
                a=2*pi*q/sg-pi;f=abs(a)/pi;ln=np.interp(f,[0,.18,.36,.52,.62,1],[front,front-.02,(front+side)/2,side,(side+nape)/2,nape]);
                if vf:ln+=vf(a)
                e=pi/2-(pi/2-ln)*i/mm;V.append(s.S(a,e,off if i<mm else 1.0))
        for i in range(mm):
            for q in range(sg):
                e=(q+1)%sg;A,B,C,D=i*sg+q,i*sg+e,i*sg+sg+e,i*sg+sg+q;Tt+=[(A,C,B),(A,D,C)]
        V=np.array(V);Tt=np.array(Tt);N=vnorm(V,Tt)
        if ((V-s.HC)*N).sum()<0:Tt=Tt[:,::-1]
        return s.add(V,Tt,s.bw('head'),col,k)
    def tuft(s,rows,col,col2=None,th=.42):
        """머리 뭉치 여러 개: [(az,el,거리)...], 폭"""
        for P,wd in rows:s.lock([s.S(a,e,k) for a,e,k in P],np.array(wd)*s.u,th,col,col2)
        return s
