# 조형 도구: 옷(몸 표면에서 잘라 띄움)·판·관·머리카락·무기, 자세
from base import *
pi=np.pi
def hx(c):
    if not isinstance(c,str):return np.asarray(c,float)
    c=np.array([int(c[i:i+2],16)/255 for i in(1,3,5)]);return c      # sRGB 그대로 보관
BF=F0[(F0<13380).all(1)];BT=np.concatenate([BF[:,[0,1,2]],BF[:,[0,2,3]]])
def vnorm(v,t):
    n=np.zeros_like(v);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    for k in range(3):np.add.at(n,t[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
import scipy.sparse as sp
def adj(n,t):
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)).tocsr();A.data[:]=1;return sp.diags(1/np.maximum(A.sum(1).A1 if hasattr(A.sum(1),'A1') else np.asarray(A.sum(1)).ravel(),1))@A
BA=adj(13380,BT)
def cr(k,n):
    k=np.array(k,float);t=np.linspace(0,len(k)-1,n);i=np.clip(t.astype(int),0,len(k)-2);u=(t-i)[:,None];g=lambda j:k[np.clip(j,0,len(k)-1)];a,b,c,d=g(i-1),g(i),g(i+1),g(i+2)
    return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)
def clip(t,f,cols):
    """삼각형을 f>0 쪽만 남기고 자름. cols: 정점 배열들 → 새 정점은 보간"""
    s=f>0;k=s[t].sum(1);keep=[t[k==3]];ed={};new=[];n=len(f)
    def cutp(a,b):
        q=(a,b) if a<b else (b,a)
        if q not in ed:
            u=f[q[0]]/(f[q[0]]-f[q[1]]);u=min(max(u,1e-3),1-1e-3);ed[q]=n+len(new);new.append((q[0],q[1],u))
        return ed[q]
    ex=[]
    for a,b,c in t[(k==1)|(k==2)]:
        while not (s[a] and not s[c]) :a,b,c=b,c,a
        if s[b]:p=cutp(b,c);q=cutp(a,c);ex+=[(a,b,p),(a,p,q)]
        else:p=cutp(a,b);q=cutp(a,c);ex.append((a,p,q))
    if ex:keep.append(np.array(ex))
    t=np.concatenate(keep)
    if new:
        ia,ib,u=np.array([x[0] for x in new]),np.array([x[1] for x in new]),np.array([x[2] for x in new])
        cols=[np.concatenate([c,c[ia]*(1-u.reshape(-1,*[1]*(c.ndim-1)))+c[ib]*u.reshape(-1,*[1]*(c.ndim-1))]) for c in cols]
    us=np.unique(t);m=-np.ones(len(cols[0]),int);m[us]=np.arange(len(us));return m[t],[c[us] for c in cols]
def loops(t):
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);S={tuple(x) for x in e};nx={}
    for a,b in S:
        if (b,a) not in S:nx.setdefault(a,[]).append(b)
    out=[]
    while nx:
        a=next(iter(nx));L=[a]
        while True:
            c=nx.get(L[-1])
            if not c:break
            b=c.pop();
            if not c:del nx[L[-1]]
            if b==L[0]:break
            L.append(b)
        if len(L)>5:out.append(L)
    return out
MATK={'cloth':(0,0,0,0),'skin':(.25,0,0,0),'leather':(.35,0,0,0),'hair':(.45,0,0,0),'metal':(.8,1,0,0),'shiny':(.8,0,0,0),'glow':(0,0,1,0),'gel':(.9,0,.35,1)}
class Hero:
    def __init__(s,id,body,skin):
        s.id=id;s.b=body;s.P=body.P[:13380].copy();s.W=body.W[:13380];s.j=body.j;s.N=vnorm(s.P,BT);s.skin=hx(skin);s.parts=[];s.cov=np.zeros(13380,bool);s.sm={0:s.P};s.vc=np.tile(s.skin,(13380,1));s.tr=[]
        # 구역
        w=lambda*k:s.W[:,[JI[q] for q in k]].sum(1);s.w=w
        s.y=s.P[:,1];s.x=s.P[:,0];s.z=s.P[:,2]
    def Y(s,a,t=0,b=None):return s.j[a][1]*(1-t)+(s.j[b][1]*t if b else 0)
    def along(s,a,b):
        A,B=s.j[a],s.j[b];d=B-A;return (s.P-A)@d/(d@d)
    def arm(s,x):return s.w(*[k+x for k in('ua','la','lt','ha','f1','f2','t1','t2')])
    def leg(s,x):return s.w(*[k+x for k in('ul','ll','ft','to')])
    def smooth(s,n):
        if n not in s.sm:
            p=s.P.copy()
            for _ in range(n):p=p*.35+.65*(BA@p)
            s.sm[n]=p
        return s.sm[n]
    def add(s,v,t,w,c,k='cloth',flat=False,name=''):
        n=len(v);w=np.asarray(w,float)
        if w.ndim==1:w=np.tile(w,(n,1))
        c=hx(c);c=np.tile(c,(n,1)) if c.ndim==1 else c
        s.parts.append(dict(v=np.asarray(v,float),t=np.asarray(t,int),w=w,c=np.clip(c,0,1),k=k,flat=flat,name=name));return s.parts[-1]
    def bw(s,*b):
        """bw('hip') 또는 bw(('hip',.5),('spine',.5))"""
        w=np.zeros(len(JN))
        for q in b:
            if isinstance(q,str):w[JI[q]]+=1
            else:w[JI[q[0]]]+=q[1]
        return w/w.sum()
    def shell(s,f,off=.12,col='#888888',k='cloth',sm=0,rim=None,rimr=.07,rimk='metal',cover=True,th=None,disp=None,flat=False,rk=None):
        """f(정점)>0 인 부분을 떼어 바깥으로 off 만큼 띄움. rim=테두리 색"""
        f=np.asarray(f,float);p=s.smooth(sm);n=vnorm(p,BT);d=np.full(len(p),float(off)) if np.isscalar(off) else np.asarray(off,float)
        q=p+n*d[:,None]
        if sm and sm<8:   # 몸을 파고들지 않게
            g=((q-s.P)*s.N).sum(1);q=q+s.N*np.maximum(0,.35*d-g)[:,None]
        if disp is not None:q=q+disp
        inn=s.P+s.N*np.minimum(d*.15,.03)[:,None]
        c=hx(col);c=np.tile(c,(13380,1)) if c.ndim==1 else c
        t,(v,i,w,c)=clip(BT,f,[q,inn,s.W,c])
        if cover:
            mg=f>max(.04,0.02);s.cov|=mg
        L=loops(t);V=[v];T=[t];W=[w];C=[c];o=len(v)
        for l in L:
            l=np.array(l);m=len(l);V.append(v[l]);V.append(i[l]);W+=[w[l]]*2;C+=[c[l]*.8]*2;a=np.arange(m);b=(a+1)%m
            T.append(np.stack([o+b,o+a,o+m+a],1));T.append(np.stack([o+b,o+m+a,o+m+b],1));o+=2*m
        s.add(np.concatenate(V),np.concatenate(T),np.concatenate(W),np.concatenate(C),k,flat)['sh']=1
        if rim:
            for l in L:
                if len(l)>9:s.cord(v[l],w[l],rimr,rim,rk or rimk,closed=True)
        return s
    def cord(s,p,w,r,col,k='metal',closed=False,m=6,n=None,sq=1.):
        """점열을 따라가는 관. w=점마다 뼈 무게 또는 하나"""
        p=np.asarray(p,float);w=np.asarray(w,float);N=len(p)
        if w.ndim==1:w=np.tile(w,(N,1))
        # 고르게 다시 나눔
        q=np.concatenate([p,p[:1]]) if closed else p;ww=np.concatenate([w,w[:1]]) if closed else w
        for _ in range(3 if closed else 0):q[1:-1]=q[1:-1]*.5+.25*(q[:-2]+q[2:])
        L=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q,axis=0),axis=1))]);n=n or int(np.clip(L[-1]/.28,8,70))
        u=np.linspace(0,L[-1],n+1 if closed else n);pp=np.stack([np.interp(u,L,q[:,i]) for i in range(3)],1);wp=np.stack([np.interp(u,L,ww[:,i]) for i in range(ww.shape[1])],1)
        if closed:pp=pp[:-1];wp=wp[:-1]
        M=len(pp);tn=(np.roll(pp,-1,0)-np.roll(pp,1,0)) if closed else np.gradient(pp,axis=0);tn/=np.linalg.norm(tn,axis=1,keepdims=True)+1e-9
        rr=np.full(M,r) if np.isscalar(r) else np.interp(np.linspace(0,1,M),np.linspace(0,1,len(r)),r)
        V=[];u0=np.cross(tn[0],[0,1,0]);u0=u0 if np.linalg.norm(u0)>.1 else np.array([1.,0,0])
        for i in range(M):
            u0=nz(u0-tn[i]*(u0@tn[i]));v0=np.cross(tn[i],u0)
            for a in np.linspace(0,2*pi,m,endpoint=False):V.append(pp[i]+rr[i]*(np.cos(a)*u0+sq*np.sin(a)*v0))
        T=[];R=M if closed else M-1
        for i in range(R):
            for a in range(m):
                b=(a+1)%m;i2=(i+1)%M;A,B,C,D=i*m+a,i*m+b,i2*m+b,i2*m+a;T+=[(A,B,C),(A,C,D)]
        if not closed:
            for i,sg in((0,1),(M-1,-1)):
                V.append(pp[i]);c=len(V)-1
                for a in range(m):
                    b=(a+1)%m;T.append((c,i*m+b,i*m+a) if sg>0 else (c,i*m+a,i*m+b))
            wp2=np.concatenate([np.repeat(wp,m,0),wp[:1],wp[-1:]])
        else:wp2=np.repeat(wp,m,0)
        s.add(V,T,wp2,col,k);return s
    def loft(s,keys,w,col,k='cloth',side=(1,0,0),n=None,m=12,flat=False,col2=None,cap=True,pt=False):
        """keys:(x,y,z,반폭,반두께,각짐) 단면을 이어 덩어리로. w 하나 또는 키마다"""
        K=np.array(keys,float);n=n or max(6,3*len(K));q=cr(K,n);q[:,3:5]=np.maximum(q[:,3:5],.004);p=q[:,:3];tn=np.gradient(p,axis=0);tn/=np.linalg.norm(tn,axis=1,keepdims=True)+1e-9;S=nz(side);V=[]
        W=np.asarray(w,float);W=np.tile(W,(n,1)) if W.ndim==1 else np.stack([np.interp(np.linspace(0,1,n),np.linspace(0,1,len(W)),W[:,i]) for i in range(W.shape[1])],1)
        for i in range(n):
            a=S-tn[i]*(S@tn[i]);a=nz(a);S=a if pt else S;b=np.cross(tn[i],a);e=2/np.clip(q[i,5],1.2,9)
            for t in np.linspace(0,2*pi,m,endpoint=False):
                c,z=np.cos(t),np.sin(t);V.append(p[i]+a*np.sign(c)*abs(c)**e*q[i,3]+b*np.sign(z)*abs(z)**e*q[i,4])
        T=[]
        for i in range(n-1):
            for a in range(m):
                b=(a+1)%m;A,B,C,D=i*m+a,i*m+b,i*m+m+b,i*m+m+a;T+=[(A,B,C),(A,C,D)]
        W2=np.repeat(W,m,0)
        if cap:
            for i,sg in((0,1),(n-1,-1)):
                V.append(p[i]-tn[i]*sg*min(q[i,3],q[i,4])*.3);c=len(V)-1
                for a in range(m):
                    b=(a+1)%m;T.append((c,i*m+b,i*m+a) if sg>0 else (c,i*m+a,i*m+b))
            W2=np.concatenate([W2,W[:1],W[-1:]])
        C=hx(col)
        if col2 is not None:
            u=np.repeat(np.linspace(0,1,n),m);u=np.concatenate([u,[0,1]]) if cap else u;C=C*(1-u[:,None])+hx(col2)*u[:,None]
        s.add(V,T,W2,C,k,flat);return s
    def lathe(s,pr,w,col,k='cloth',o=(0,0,0),d=(0,1,0),seg=20,flat=False,sx=1.,cols=None,x=None):
        """(반지름,높이) 회전체. d=축 방향. cols=구간마다 색"""
        d=nz(d);h=np.array([1,0,0]) if abs(d[0])<.9 else np.array([0,0,1]);a=nz(np.cross(h,d)) if x is None else nz(np.asarray(x,float)-d*(np.asarray(x,float)@d));b=np.cross(d,a);V=[];T=[];C=[]
        ang=np.linspace(0,2*pi,seg,endpoint=False)
        for i,(r,z) in enumerate(pr):
            for t in ang:V.append(np.array(o)+d*z+max(r,1e-3)*(np.cos(t)*a*sx+np.sin(t)*b))
            C+= [hx(cols[min(i,len(cols)-1)] if cols else col)]*seg
        for i in range(len(pr)-1):
            for q in range(seg):
                e=(q+1)%seg;A,B,D,E=i*seg+q,i*seg+e,i*seg+seg+e,i*seg+seg+q;T+=[(A,D,B),(A,E,D)]
        s.add(V,T,w,np.array(C),k,flat)['rg']=1;return s
    def ball(s,o,r,w,col,k='cloth',seg=14,m=9,R=None,col2=None):
        r=np.array([r]*3 if np.isscalar(r) else r,float);V=[];T=[];C=[]
        for i in range(m+1):
            a=pi*i/m
            for q in range(seg):
                b=2*pi*q/seg;u=np.array([np.sin(a)*np.cos(b),np.cos(a),np.sin(a)*np.sin(b)])*r;V.append((u if R is None else R@u)+np.array(o));C.append(hx(col) if col2 is None else hx(col2)*(i/m)+hx(col)*(1-i/m))
        for i in range(m):
            for q in range(seg):
                e=(q+1)%seg;A,B,D,E=i*seg+q,i*seg+e,i*seg+seg+e,i*seg+seg+q;T+=[(A,B,D),(A,D,E)]
        s.add(V,T,w,np.array(C),k)['rg']=1;return s
    def plate(s,poly,th,w,col,k='metal',o=(0,0,0),X=(1,0,0),Yv=(0,1,0),bev=.25,curve=0,rim=None,rimr=.05,flat=True,sub=1,edge=None):
        """평면 다각형(반시계)을 두께 th 판으로. bev=가장자리 경사 비율, curve=X방향으로 휘는 정도"""
        X=nz(X);Yv=np.asarray(Yv,float);Yv=nz(Yv-X*(Yv@X));Z=np.cross(X,Yv);p=np.array(poly,float)
        if sub>1:p=np.concatenate([p[i]*(1-u)+p[(i+1)%len(p)]*u for i in range(len(p)) for u in[np.arange(sub)[:,None]/sub]])
        if ((p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum())<0:p=p[::-1]
        c=p.mean(0);m=len(p);d=bev*np.sqrt(abs((p[:,0]*np.roll(p[:,1],-1)-np.roll(p[:,0],-1)*p[:,1]).sum()/2));e=np.roll(p,-1,0)-p;e/=np.linalg.norm(e,axis=1,keepdims=True)+1e-9;nm=np.stack([-e[:,1],e[:,0]],1);bi=nm+np.roll(nm,1,0);bi/=np.linalg.norm(bi,axis=1,keepdims=True)+1e-9;cs=np.clip((bi*nm).sum(1),.45,1);pi_=p+bi*(d/cs)[:,None]
        def to3(q,z):return np.array(o)+q[:,[0]]*X+q[:,[1]]*Yv+(z-curve*q[:,[0]]**2)*Z
        V=np.concatenate([to3(p,0.),to3(pi_,th/2),to3(pi_,-th/2)]);a=np.arange(m);b=(a+1)%m;T=[np.stack([a,b,m+b],1),np.stack([a,m+b,m+a],1),np.stack([b,a,2*m+a],1),np.stack([b,2*m+a,2*m+b],1)]
        from mathutils.geometry import tessellate_polygon
        from mathutils import Vector
        tr=np.array(tessellate_polygon([[Vector((x,y,0)) for x,y in pi_]]))
        q1=pi_[tr[:,1]]-pi_[tr[:,0]];q2=pi_[tr[:,2]]-pi_[tr[:,0]];ar=q1[:,0]*q2[:,1]-q1[:,1]*q2[:,0];tr=np.where((ar<0)[:,None],tr[:,::-1],tr);T+=[tr+m,tr[:,::-1]+2*m]
        C=np.concatenate([np.tile(hx(edge if edge is not None else col),(m,1)),np.tile(hx(col),(2*m,1))]);s.add(V,np.concatenate(T),w,C,k,flat)['rg']=1
        if rim:s.cord(to3(p,0.),w,rimr,rim,'metal',closed=True)
        return s
    # ---- 얼굴 ----
    def facez(s,x,y):
        """앞에서 본 얼굴 표면 z"""
        hd=(s.W[:,JI['head']]+s.W[:,JI['neck']]>.5)&(s.N[:,2]>-.2);i=np.nonzero(hd)[0]
        if not hasattr(s,'_ft'):
            t=BT[hd[BT].all(1)];s._ft=t
        t=s._ft;a,b,c=[s.P[t[:,q],:2] for q in range(3)];p=np.array([x,y]);X2=lambda q,r:q[...,0]*r[...,1]-q[...,1]*r[...,0];d=X2(b-a,c-a);d=np.where(abs(d)<1e-9,1e-9,d);u=X2(p-a,c-a)/d;v=X2(b-a,p-a)/d;ok=(u>-1e-6)&(v>-1e-6)&(u+v<1+1e-6)
        if not ok.any():return s.j['eyeL'][2]
        z=[s.P[t[:,q],2] for q in range(3)];return (z[0]+u*(z[1]-z[0])+v*(z[2]-z[0]))[ok].max()
    def eyes(s,iris='#3aa0d8',scl='#f4efe8',glow=False,look=(0,0),pup='#14100f',size=1.,ir=.66,lash='#2a1a18'):
        w=s.bw('head')
        for x in'LR':
            c=s.j['eye'+x];d=np.linalg.norm(s.P-c,axis=1);r=np.sort(d)[:36].mean()*.985*size;ax=nz([look[0],look[1],1.])
            A=[0,.10,.24,.25,.42,.5,ir,ir+.03,1.0,1.6,2.4,pi];I=hx(iris);pk=[pup]*3+[I*.55+hx('#ffffff')*.25,I,I*.8,I*.45,hx(scl)*.86,hx(scl),hx(scl)*.9,hx(scl)*.7,hx(scl)*.7] if not glow else [I*.5+.5]*3+[I]*9
            s.lathe([(r*np.sin(a),r*np.cos(a)) for a in A],w,None,'glow' if glow else 'shiny',o=c,d=ax,seg=20,cols=pk)
            if not glow:   # 반짝임 점
                h=nz([.24,.30,1.]);s.ball(c+h*r*1.0,(r*.13,r*.13,r*.05),w,'#ffffff','glow',8,5)
            s._er=r
        return s
    def brow(s,col,arch=.10,tilt=.0,w=.55,th=.075,up=.36,inn=.12):
        for sg,x in((1,'L'),(-1,'R')):
            e=s.j['eye'+x];S=s._er/.17;P=[]
            for u in np.linspace(0,1,6):
                X=e[0]+sg*(-inn*2+u*w+.0)*S*.95;Yy=e[1]+(up+arch*np.sin(u*pi*.9)+tilt*(u-.4))*S;P.append((X,Yy,s.facez(X,Yy)+.015*S))
            s.loft([(*p,h*S,.035*S,2) for p,h in zip(P,(th*.8,th,th*.95,th*.8,th*.5,th*.12))],s.bw('head'),col,'hair',side=(0,1,0),n=12,m=8)
        return s
    def paint(s,f,col,k=1.):
        f=np.clip(f,0,1)[:,None]*k;s.vc=s.vc*(1-f)+hx(col)*f;return s
    def facepaint(s,lip='#b5524a',blush='#e07a62',liner='#2a1618',lipk=.8,shadow=None,shk=.5,mw=1.,mh=1.,smile=.0,blk=.38,my=0.,wing=1.):
        """얼굴 칠은 재질 안에서 위치로 계산(정점 간격과 상관없이 또렷)"""
        S=s._er/.17;jt=lambda n,k:s.b.P[_mj(n,k)].mean(0);a,b=jt('oris05','tail'),jt('oris01','tail');mid=(a+b)/2
        s.face=dict(eye=s.j['eyeL'],er=s._er,S=S,mid=mid+np.array([0,my*S,0]),hw=.175*S*mw,hh=.060*S*mh,lip=hx(lip),lipk=lipk,blush=hx(blush),blk=blk,liner=hx(liner),shadow=hx(shadow) if shadow else s.skin*np.array([.74,.60,.62]),shk=shk,smile=smile,wing=wing);return s
    # ---- 머리카락 ----
    def skull(s,az,el,k=1.):
        """머리 방향(az 좌우, el 위) → 두피 위 점과 법선"""
        c=s.sk_c;d=np.array([np.sin(az)*np.cos(el),np.sin(el),np.cos(az)*np.cos(el)]);
        if not hasattr(s,'_sk'):
            i=(s.W[:,JI['head']]>.6);e=s.P[i]-c;s._sk=(e/np.linalg.norm(e,axis=1,keepdims=True),np.linalg.norm(e,axis=1))
        q=s._sk[0]@d;b=np.argsort(-q)[:10];r=np.average(s._sk[1][b],weights=np.exp((q[b]-1)*300)+1e-6);return c+d*r*k,d
    @property
    def sk_c(s):
        t=s.j['top'];h=s.j['head'];return np.array([0,s.j['eyeL'][1]+(t[1]-s.j['eyeL'][1])*.18,(s.j['eyeL'][2]+h[2]*1.4)/2.4])
    def lock(s,pts,wd,th,col,col2=None,w=None,n=None,m=8,k='hair',side=None):
        """머리카락 뭉치: 점열, 폭(목록), 두께비"""
        P=np.array(pts,float);wd=np.interp(np.linspace(0,1,len(P)),np.linspace(0,1,len(wd)),wd);c=s.sk_c;o=nz(P[len(P)//2]-c);t=nz(P[-1]-P[0]);sd=np.cross(t,o) if side is None else side
        s.loft([(*p,a,a*th,1.7) for p,a in zip(P,wd)],s.bw('head') if w is None else w,col,k,side=sd,n=n or 3*len(P),m=m,col2=col2);return s
    def cap(s,f,col,off=.09,k='hair'):
        """두피를 덮는 바탕 머리"""
        s.shell(f,off,col,k,sm=2);return s
    # ---- 마무리 ----
    def orient(s):
        """뒤집힌 부품 바로잡기(부피 부호로 판단). 몸 겉면을 딴 옷은 이미 바름"""
        n=0
        for p in s.parts:
            if p.get('sh'):continue
            v,t=p['v'],p['t'];c=v.mean(0);a,b,d=(v[t[:,i]]-c for i in range(3));vol=np.einsum('ij,ij->i',a,np.cross(b,d)).sum()/6;ar=np.linalg.norm(np.cross(b-a,d-a),axis=1).sum()/2
            if vol<-1e-4*ar:p['t']=t[:,::-1].copy();n+=1
        return n
    def skinmesh(s):
        s.orient()
        t=BT[~s.cov[BT].all(1)];us=np.unique(t);m=-np.ones(13380,int);m[us]=np.arange(len(us));s.parts.insert(0,dict(v=s.P[us],t=m[t],w=s.W[us],c=s.vc[us],k='skin',flat=False,name='body'))
        if s.id in __import__('sd').SD:__import__('sd').sdify(s)
    def hf(s,x):
        """손 기준: 손바닥 중심, D,N,T"""
        D,N,T=s.b.hand(s.j,x) if False else s.b.hand(x);c=(s.j['f1'+x]*.72+s.j['ha'+x]*.28);return c,D,N,T
def _mj(n,k):return _m['joints'][BD[n][k]] if False else __import__('base')._m['joints'][BD[n]['head' if k=='head' else 'tail']]
# ---- 자세 ----
def fr(d,p):
    x=nz(d);z=nz(np.cross(x,p));return np.stack([x,np.cross(z,x),z],1)
class Pose:
    """R[뼈]=월드 회전. aim으로 방향 지정"""
    def __init__(s,h):s.h=h;s.L={};s.G={};s.off=np.zeros(3)
    def rot(s,n,ax,deg):s.L[n]=rot(ax,np.radians(deg))@s.L.get(n,np.eye(3));return s
    def solve(s):
        j=s.h.j;R={};p={}
        for n in JN:
            a=JP[n];Ra=R[a] if a else np.eye(3);p[n]=p[a]+Ra@(j[n]-j[a]) if a else j[n]+s.off
            g=s.G.get(n);R[n]=(g(R,p) if callable(g) else g) if g is not None else Ra@s.L.get(n,np.eye(3))
        s.R,s.p=R,p;return s
    def aim(s,x,kind,d1,d2,pole=None,grip=None,fd=None,curl=0,thumb=None):
        """팔: d1 위팔 방향, d2 아래팔 방향(월드). grip=자루 방향(엄지쪽), fd=손가락 방향"""
        j=s.h.j;A,B,C=(('ua','la','ha') if kind=='arm' else ('ul','ll','ft'));A+=x;B+=x;C+=x
        a=j[B]-j[A];b=j[C]-j[B];d1=nz(d1);d2=nz(d2)
        r0=np.cross(a,b);r1=np.cross(d1,d2)
        if kind=='leg':r0=np.array([-1.,0,0]);r1=nz(np.cross(d1,pole)) if pole is not None else np.array([-1.,0,0]);r0=nz(np.cross(a,[0,0,1]));r1=nz(np.cross(d1,pole if pole is not None else [0,0,1]))
        def fz(d,z):x_=nz(d);z=nz(z-x_*(z@x_));return np.stack([x_,np.cross(z,x_),z],1)
        if np.linalg.norm(r1)<.15:r1=r0
        R1=fz(d1,r1)@fz(a,r0).T;R2=fz(d2,r1)@fz(b,r0).T;s.G[A]=R1;s.G[B]=R2
        if kind=='arm':
            D,N,T=s.h.b.hand(x);
            if grip is not None:
                g=nz(grip);f=np.asarray(fd if fd is not None else d2,float);f=nz(f-g*(f@g));chir=np.sign(np.cross(D,T)@N);RH=np.stack([f,g,np.cross(f,g)*chir],1)@np.stack([D,T,N],1).T
            else:RH=R2
            rel=RH@R2.T;v=np.array([rel[2,1]-rel[1,2],rel[0,2]-rel[2,0],rel[1,0]-rel[0,1]]);q=np.sqrt(max(1+np.trace(rel),1e-6))/2;tw=2*np.arctan2((v/(4*q))@d2,q);tw=(tw+pi)%(2*pi)-pi
            s.G['lt'+x]=rot(d2,tw*.5)@R2;s.G['ha'+x]=RH;s.tw=np.degrees(tw)
            ax=nz(np.cross(D,N));cu=np.radians(curl)
            s.L['f1'+x]=rot(ax,cu);s.L['f2'+x]=rot(ax,cu*1.15);tt=nz(j['tt'+x]-j['t1'+x]);th=np.radians(curl*.75 if thumb is None else thumb);s.L['t1'+x]=rot(nz(np.cross(tt,N)),th);s.L['t2'+x]=rot(nz(np.cross(tt,nz(N-T*.5))),th*1.2)
        else:s.G['ft'+x]=lambda R,p,x=x:R['ft_'+x] if 'ft_'+x in R else s.foot.get(x,np.eye(3))
        return s
    foot={}
    def ground(s):
        s.solve();y=min((s.p['ft'+x]+s.R['ft'+x]@(q-s.h.j['ft'+x]))[1] for x in'LR' for q in s.h.P[(s.h.w('ft'+x)>.8)][::7]);s.off[1]-=y;return s.solve()
    def mats(s):return np.stack([s.R[n] for n in JN]),np.stack([s.p[n]-s.R[n]@s.h.j[n] for n in JN])
    def skin(s,v,w):R,o=s.mats();return np.einsum('vb,bij,vj->vi',w,R,v,optimize=True)+w@o
