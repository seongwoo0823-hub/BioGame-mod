# 병원균 공통 조각: 수정·돌기·편모·구균 사슬
from toonhead import *
from h1 import FE
def frame(d):
    d=nz(d);a=nz(np.cross([0,1,0],d)) if abs(d[1])<.95 else np.array([1.,0,0]);return a,np.cross(d,a),d
def shard(h,p,d,l,r,w,c1,c2,k='shiny',seg=6):
    """각진 수정 조각"""
    h.lathe([(r*.55,0),(r*.95,l*.16),(r*.82,l*.62),(r*.05,l)],w,c1,k,o=p,d=d,seg=seg,flat=True,cols=[c1,c1,c2,'#ffffff']);return h
def ico(h,o,r,w,col,k='shiny',R=None,var=.12,sq=(1,1,1)):
    """정이십면체(면마다 밝기가 다름)"""
    g=(1+5**.5)/2;V=np.array([(-1,g,0),(1,g,0),(-1,-g,0),(1,-g,0),(0,-1,g),(0,1,g),(0,-1,-g),(0,1,-g),(g,0,-1),(g,0,1),(-g,0,-1),(-g,0,1)])/np.sqrt(1+g*g)
    F=[(0,11,5),(0,5,1),(0,1,7),(0,7,10),(0,10,11),(1,5,9),(5,11,4),(11,10,2),(10,7,6),(7,1,8),(3,9,4),(3,4,2),(3,2,6),(3,6,8),(3,8,9),(4,9,5),(2,4,11),(6,2,10),(8,6,7),(9,8,1)]
    V=V*np.array(sq)*r
    if R is not None:V=V@np.asarray(R).T
    P=[];T=[];C=[]
    for i,f in enumerate(F):
        A,B,D_=V[list(f)];f=f if np.cross(B-A,D_-A)@(A+B+D_)>0 else f[::-1];t=1+var*np.sin(i*2.4)
        for q in f:P.append(V[q]+np.array(o));C.append(np.clip(hx(col)*t,0,1))
        T.append((3*i,3*i+1,3*i+2))
    h.add(P,T,w,np.array(C),k,True)['rg']=1;return h
def edges(h,o,r,w,col,rr=.06,R=None,sq=(1,1,1),k='metal'):
    """정이십면체 모서리 테"""
    g=(1+5**.5)/2;V=np.array([(-1,g,0),(1,g,0),(-1,-g,0),(1,-g,0),(0,-1,g),(0,1,g),(0,-1,-g),(0,1,-g),(g,0,-1),(g,0,1),(-g,0,-1),(-g,0,1)])/np.sqrt(1+g*g);D=np.linalg.norm(V[:,None]-V[None],axis=2);V=V*np.array(sq)*r
    if R is not None:V=V@np.asarray(R).T
    for i in range(12):
        for q in range(i):
            if D[i,q]<1.1:h.cord([V[i]+o,V[q]+o],w,rr,col,k,m=5,n=2)
    return h
def spk(h,p,d,l,r,w,stem,tip,k='shiny',bulb=2.0):
    """곤봉 모양 표면 돌기(스파이크 단백질)"""
    p=np.array(p,float);a,b,d=frame(d);h.lathe([(r*1.25,-.1*l),(r*.72,l*.30),(r*.62,l*.62),(r*bulb*.72,l*.76),(r*bulb,l*.90),(r*bulb*.86,l*1.03),(r*bulb*.35,l*1.10),(0,l*1.11)],w,stem,k,o=p,d=d,seg=12,cols=[stem,stem,stem,tip,tip,tip,tip,tip]);return h
def flag(h,p,d,l,amp,r,w,col,col2,turns=2.5,ph=0.,up=0.,n=40):
    """구불구불한 편모"""
    a,b,d=frame(d);p=np.array(p,float);K=[]
    for t in np.linspace(0,1,14):
        A=amp*min(1,t*2.2);K.append((p+d*l*t+(a*np.cos(ph+turns*2*pi*t)+b*np.sin(ph+turns*2*pi*t)*.6)*A+np.array([0,up*t*t,0]),r*(1-.55*t)))
    h.horn(K,w,col,col2=col2,n=n,m=9);return h
def beads(h,P,r,w,cols,k='shiny',gap=1.86,ends=1.):
    """이어진 구균 사슬: 곡선을 따라 같은 간격으로 공. w=하나 또는 점마다"""
    P=np.array(P,float);q=cr(P,220);w=np.asarray(w,float);s=np.concatenate([[0],np.cumsum(np.linalg.norm(np.diff(q[:,:3],axis=0),axis=1))]);x=0;i=0
    while x<=s[-1]:
        u=x/s[-1];c=np.array([np.interp(x,s,q[:,a]) for a in range(3)]);rr=r if np.isscalar(r) else np.interp(u,np.linspace(0,1,len(r)),r);ww=w if w.ndim==1 else np.array([np.interp(u,np.linspace(0,1,len(w)),w[:,a]) for a in range(w.shape[1])]);h.ball(c,rr,ww,cols[i%len(cols)],k,12,8);x+=rr*gap;i+=1
    return h
def clump(n):
    P=[]
    for i in range(n):y=1-2*(i+.5)/n;a=i*2.39996;P.append(np.array([np.sqrt(1-y*y)*np.cos(a),y,np.sqrt(1-y*y)*np.sin(a)]))
    return P
def band(h,a0,a1,e0,e1,k0,col,k='cloth',th=.09,edge=None,m=30,n=5,wv=0):
    """머리 둘레 띠(각도 a0..a1, 높이 e0..e1)"""
    return h.sheet([[h.S(a,e+wv*np.sin(a*6),k0) for a in np.linspace(a0,a1,m)] for e in np.linspace(e1,e0,n)],h.bw('head'),col,k,th=th,edge=edge)
