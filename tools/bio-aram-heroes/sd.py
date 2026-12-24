# SD 비율 변환: 다 만든 캐릭터의 뼈마다 길이·굵기를 바꿔 2~3등신으로. 옷·무기·장식도 함께 따라감
import numpy as np
from base import *
from sculpt import BT,BA
from scipy.spatial import cKDTree
D=dict(head=1.5,up=.25,neck=.45,tx=1.,ty=.64,tz=1.,sh=.88,al=.60,at=1.08,hand=1.18,ll=.48,lt=1.08,foot=.92,wp=.82,hang=.55,back=.8,size=1.,soft=22)
SD=dict(
 rbc=dict(head=1.56,size=0.97,ll=.52,wp=.86,back=.62),
 neutrophil=dict(head=1.62,hang=1.15,size=1.05,ll=.42,sh=.98,tx=1.06,hand=1.15,wp=.84,wpL=.70,ty=.62),
 macrophage=dict(soft=45,head=1.42,size=1.14,ll=.50,sh=1.0,tx=1.08,tz=1.06,ty=.70,al=.86,at=1.0,lt=1.0,hand=1.10,foot=1.0,up=.1),
 tcell=dict(head=1.52,size=0.97,ll=.54,wp=.74,at=1.12,lt=1.12),
 bcell=dict(head=1.55,size=1.01,ll=.52,wp=.74,hang=.60),
 platelet=dict(head=1.52,size=0.87,ll=.42,ty=.62,at=1.2,lt=1.2,foot=1.0,hand=1.3,wp=1.0),
 neuron=dict(head=1.50,size=1.03,ll=.54,ty=.62,at=1.12,lt=1.1),
 stemcell=dict(head=1.55,size=0.93,ll=.46,wp=.74,hang=.62,at=1.12,lt=1.12),
 muscle=dict(soft=30,head=1.50,size=1.09,ll=.50,sh=1.0,tx=1.04,ty=.72,al=.84,at=1.0,lt=1.0,hand=1.12,foot=1.0,hang=1.1),
 influenza=dict(head=1.54,size=.96,ll=.52,wp=.80,at=1.12,lt=1.12,back=.75),
 corona=dict(head=1.52,size=1.02,ll=.54,wp=.76,at=1.12,hang=.62),
 ecoli=dict(head=1.56,size=.93,ll=.50,wp=.84,at=1.14,lt=1.14),
 staph=dict(soft=30,head=1.50,size=1.08,ll=.48,sh=1.0,tx=1.04,ty=.70,al=.82,at=1.0,lt=1.0,hand=1.14,foot=1.0),
 strep=dict(head=1.54,size=.95,ll=.52,wp=.78,at=1.12,lt=1.12,hang=1.4),
 salmonella=dict(head=1.54,size=.94,ll=.52,wp=.76,at=1.12,lt=1.12),
 tb=dict(soft=45,head=1.46,size=1.10,ll=.48,sh=1.0,tx=1.06,tz=1.04,ty=.70,al=.72,at=1.0,lt=1.0,hand=1.04,foot=1.0,wp=.76),
 hpylori=dict(head=1.54,size=1.0,ll=.52,wp=.80,at=1.12,lt=1.12,hang=.66),
 noro=dict(soft=45,head=1.46,size=1.10,ll=.48,sh=1.0,tx=1.06,ty=.70,al=.82,at=1.0,lt=1.0,hand=1.1,foot=1.0),
 candida=dict(head=1.52,size=.95,ll=.50,wp=.76,at=1.12,lt=1.12,hang=.64),
 fatcell=dict(soft=45,head=1.52,size=1.07,ll=.50,tx=1.04,tz=1.04,ty=.72,al=.80,at=1.0,lt=1.0,hand=1.05,foot=1.0))
def sm(d,t,v,n=10):
    """접히는 곳이 구겨지지 않게 이동량을 이웃끼리 고르게 (같은 자리의 점은 하나로)"""
    from scipy.sparse import coo_matrix,diags
    u,i=np.unique(np.round(v,4),axis=0,return_inverse=True);i=i.ravel();m=len(u);c=np.bincount(i,minlength=m);D_=np.stack([np.bincount(i,d[:,k],m)/c for k in range(3)],1)
    t=i[t];e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);e=np.concatenate([e,e[:,::-1]]);A=coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(m,m)).tocsr();A.data[:]=1
    g=np.asarray(A.sum(1)).ravel();A=diags(1/np.maximum(g,1))@A
    for _ in range(n):D_=np.where(g[:,None]>0,.4*D_+.6*(A@D_),D_)
    return D_[i]
def sdify(h):
    q={**D,**SD[h.id]};j=h.j;S={};J={};ax=lambda a,l,t:t*np.eye(3)+(l-t)*np.outer(a,a);u=lambda a:a/np.linalg.norm(a);I=np.eye(3)
    for n in JN:
        x=n[-1];b=n[:-1]
        if n in('hip','spine','chest'):S[n]=np.diag([q['tx'],q['ty'],q['tz']])
        elif n=='neck':S[n]=np.diag([1.05,q['neck'],1.05])
        elif n=='head':S[n]=I*q['head']
        elif b=='cl':S[n]=np.diag([q['sh'],q['ty'],q['tz']])
        elif b=='ua':S[n]=ax(u(j['la'+x]-j[n]),q['al'],q['at'])
        elif b in('la','lt'):S[n]=ax(u(j['ha'+x]-j['la'+x]),q['al'],q['at'])
        elif b in('ul','ll'):S[n]=ax(u(j['ft'+x]-j['ul'+x]),q['ll'],q['lt'])
        elif b in('ft','to'):S[n]=I*q['foot']
        else:S[n]=I*q['hand']
        a=JP[n];J[n]=J[a]+S[a]@(j[n]-j[a]) if a else j[n].copy()
        if n=='head':J[n]=J[n]+[0,q['up'],0]
    gy=J['ftL'][1]-q['foot']*j['ftL'][1];kl=(J['hip'][1]-gy)/j['hip'][1];yc=j['head'][1]-.15
    def tr(v,w):
        o=np.zeros_like(v)
        for i,n in enumerate(JN):
            if not w[:,i].any():continue
            d=v-j[n]
            if n=='hip':d=d.copy();lo=d[:,1]<0;p=d@S[n].T;p[lo,1]=d[lo,1]*kl;p+=J[n]
            elif n in('chest','spine'):   # 등 뒤로 뻗는 것
                p=d@S[n].T+J[n];low=v[:,1]<j['hip'][1];p[low,1]=J['hip'][1]+(v[low,1]-j['hip'][1])*kl
            elif n=='head':
                d=d.copy();e=np.minimum(v[:,1]-yc,0);d[:,1]-=e*(1-q['hang']/q['head']*1.);bz=np.minimum(v[:,2]-(h.HC[2]-h.HR[2]*1.1),0);d[:,2]-=bz*(1-q['back']);p=d@S[n].T+J[n]
            else:p=d@S[n].T+J[n]
            o+=p*w[:,i:i+1]
        return o
    RG=[JI[n] for n in JN if n in('hip','spine','chest') or n[:-1] in('cl','ua','ul','ll')]
    BD_=sm(tr(h.P,h.W)-h.P,BT,h.P);W2=None
    if q.get('soft'):   # 몸 표면과 관절을 매끈하게 (손·발·머리는 그대로)
        ex=h.W[:,[i for i,n in enumerate(JN) if n in('head','neck') or n[:-1] in('ha','f1','f2','t1','t2','ft','to')]].sum(1);a=np.clip(1-ex*1.6,0,1)[:,None]
        for _ in range(6):a=np.minimum(a,BA@a)
        U=h.P+BD_;W2=h.W.copy()
        for _ in range(q['soft']):U=U+a*.6*(BA@U-U);U=U-a*.615*(BA@U-U);W2=W2+a*.6*(BA@W2-W2)   # 부피는 지키는 매끈하게
        BD_=U-h.P;W2=W2/W2.sum(1,keepdims=True)
    kd0=cKDTree(h.P);h_W0=h.W/h.W.sum(1,keepdims=True)
    for p in h.parts:
        v,w=p['v'],p['w'];w=w/w.sum(1,keepdims=True);m=w.mean(0);uni=np.abs(w-w[:1]).max()<1e-6
        if uni and max(m[JI['haL']],m[JI['haR']])>.95 and p['k']!='skin' and not p.get('sh') and not p.get('fix'):
            x='L' if m[JI['haL']]>.5 else 'R';c=h.hf(x)[0];v=c+(v-c)*q.get('wp'+x,q['wp'])
        if uni and p.get('rg') and int(m.argmax()) in RG:
            c=v.mean(0,keepdims=True);s=np.cbrt(q['tx']*q['ty']*q['tz'])*1.06;s=1. if h.id=='x' else s;p['v']=tr(c,w[:1])+(v-c)*s
        elif not uni and len(v)>400 and p['k']!='ink':
            d,i=kd0.query(v,k=4);near=(d[:,0]<.7).mean()>.9 and m[JI['head']]<.25 and np.percentile(np.abs(h_W0[i[:,0]]-w).sum(1),75)<.5
            if near:g_=1/(d+.02)**2;g_/=g_.sum(1,keepdims=True);p['v']=v+(BD_[i]*g_[:,:,None]).sum(1);p['w']=(W2[i]*g_[:,:,None]).sum(1) if W2 is not None else w   # 몸에 붙는 옷은 몸과 똑같이
            else:p['v']=v+sm(tr(v,w)-v,p['t'],v)
        else:p['v']=tr(v,w)
    kd=cKDTree(h.P);nj={}
    for n,v in j.items():
        if n in JI:nj[n]=J[n]
        else:nj[n]=tr(v[None],h.W[kd.query(v)[1]][None])[0]
    P=h.P+BD_;g=np.array([0,gy,0]);z=q['size']*13/(tr((h.HC+[0,h.HR[1],0])[None],h.bw('head')[None])[0][1]-gy);f=lambda v:(v-g)*z
    if W2 is not None:h.W=W2
    h.HC=f(tr(h.HC[None],h.bw('head')[None])[0]);h.P=f(P)
    for p in h.parts:p['v']=f(p['v'])
    for n in list(j):j[n]=f(nj[n])
    top=max(p['v'][:,1].max() for p in h.parts);h.tall=top;h.legk=kl*z;return h
