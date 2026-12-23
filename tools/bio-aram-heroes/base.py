# 인체 원형(CC0) → 체형·얼굴 조절 → 영웅 비율. 좌표: Y위, Z앞, dm
import sys;sys.path.insert(0,'../jar')
import numpy as np
from pack import load
nz=lambda v:np.asarray(v,float)/max(np.linalg.norm(v),1e-9)
def rot(ax,a):
    x,y,z=nz(ax);K=np.array([[0,-z,y],[z,0,-x],[-y,x,0]]);return np.eye(3)+np.sin(a)*K+(1-np.cos(a))*K@K
_m,_B=load('base.pack');_tm,_T=load('targets.pack')
P0=_B['positions'].reshape(-1,3).astype(float);F0=_B['faceVerts'].reshape(-1,4).astype(int)
def _tg(k):
    s,n,sc=_tm['targets'][k][:3];i=np.cumsum(_T['idx'][s:s+n].astype(int));d=np.stack([np.cumsum(_T[a+'lo'][s:s+n].astype(np.uint16)|(_T[a+'hi'][s:s+n].astype(np.uint16)<<8)).astype(np.uint16).view(np.int16) for a in'xyz'],1);return i,d*sc
def find(s):return [k for k in _tm['targets'] if s in k]
OB=[b['name'] for b in _m['bones']];PAR={b['name']:b['parent'] for b in _m['bones']};BD={b['name']:b for b in _m['bones']}
of=_B['wOff'].astype(int);_row=np.repeat(np.arange(len(P0)),np.diff(of));W0=np.zeros((len(P0),len(OB)),np.float32);np.add.at(W0,(_row,_B['wBone']),_B['wVal']);W0/=W0.sum(1,keepdims=True)
# 줄인 뼈대
JN=['hip','spine','chest','neck','head'];JP={'hip':None,'spine':'hip','chest':'spine','neck':'chest','head':'neck'}
SRC={'hip':'root','spine':'spine04','chest':'spine02','neck':'neck01','head':'head'}
for s in 'LR':
    for n,p,o in (('cl','chest','clavicle'),('ua','cl','upperarm01'),('la','ua','lowerarm01'),('lt','la','lowerarm02'),('ha','lt','wrist'),('f1','ha','finger2-1'),('f2','f1','finger2-2'),('t1','ha','finger1-1'),('t2','t1','finger1-2'),('ul','hip','upperleg01'),('ll','ul','lowerleg01'),('ft','ll','foot'),('to','ft','toe1-1')):
        JN.append(n+s);JP[n+s]=(p if p in('chest','hip') else p+s);SRC[n+s]=o+'.'+s
def _red(n):
    s=n[-1] if n[-2:] in('.L','.R') else '';b=n[:-2] if s else n
    if b=='root' or b.startswith('pelvis') or b=='spine05':return 'hip'
    if b in('spine04','spine03'):return 'spine'
    if b in('spine02','spine01','breast'):return 'chest'
    if b in('neck01','neck02','neck03'):return 'neck'
    if b in('clavicle','shoulder01'):return 'cl'+s
    if b.startswith('upperarm'):return 'ua'+s
    if b=='lowerarm01':return 'la'+s
    if b=='lowerarm02':return 'lt'+s
    if b=='wrist' or b.startswith('metacarpal'):return 'ha'+s
    if b.startswith('finger1'):return ('t1' if b.endswith('-1') else 't2')+s
    if b.startswith('finger'):return ('f1' if b.endswith('-1') else 'f2')+s
    if b.startswith('upperleg'):return 'ul'+s
    if b.startswith('lowerleg'):return 'll'+s
    if b=='foot':return 'ft'+s
    if b.startswith('toe'):return 'to'+s
    return 'head'
W1=np.zeros((len(P0),len(JN)));
for i,n in enumerate(OB):W1[:,JN.index(_red(n))]+=W0[:,i]
JI={n:i for i,n in enumerate(JN)}
class Body:
    def __init__(s,morphs,head=1.18,hand=1.18,foot=1.15,neck=1.,leg=1.,sh=1.,scale=1.,arm=1.):
        P=P0.copy()
        for k,w in morphs.items():
            ks=[k] if k in _tm['targets'] else [k.replace('*',x) for x in('l','r')] if '*' in k else None
            if ks is None:raise KeyError(k)
            for q in ks:i,d=_tg(q);P[i]+=d*w
        s.P=P;s.W=W1.copy();s.J()
        def sc(js,c,k):
            w=s.W[:,[JI[j] for j in js]].sum(1)[:,None];s.P=s.P+w*((s.P-c)*(np.asarray(k)-1));s.J()
        if sh!=1:   # 어깨 벌리기
            for x in'LR':
                w=s.W[:,[JI[j+x] for j in('cl','ua','la','lt','ha','f1','f2','t1','t2')]].sum(1);w=np.clip(w,0,1);sg=1 if x=='L' else -1;s.P[:,0]+=w*sg*(sh-1)*2.;s.J()
        if leg!=1:
            hy=s.j['ulL'][1];y=s.P[:,1];s.P[:,1]=np.where(y<hy,hy+(y-hy)*leg,y);s.J()
        if arm!=1:
            for x in'LR':sc([j+x for j in('ua','la','lt','ha','f1','f2','t1','t2')],s.j['ua'+x],arm)
        for x in'LR':
            sc([j+x for j in('ha','f1','f2','t1','t2')],s.j['ha'+x],hand);sc(['ft'+x,'to'+x],s.j['ft'+x],foot)
        c=s.j['head'].copy();sc(['head'],c+np.array([0,-.15,-.0]),head)
        s.P[:,1]-=s.P[:13380,1].min();s.P*=scale;s.J()
    def J(s):
        j={}
        for n in JN:
            b=BD[SRC[n]];j[n]=s.P[_m['joints'][b['head']]].mean(0)
        for x in'LR':   # 손가락 묶음의 축은 네 손가락 평균
            for a,k in(('f1',1),('f2',2)):j[a+x]=np.mean([s.P[_m['joints'][BD['finger%d-%d.%s'%(i,k,x)]['head']]].mean(0) for i in(2,3,4,5)],0)
            j['tip'+x]=np.mean([s.P[_m['joints'][BD['finger%d-3.%s'%(i,x)]['tail']]].mean(0) for i in(2,3,4,5)],0)
            j['kn2'+x]=s.P[_m['joints'][BD['finger2-1.'+x]['head']]].mean(0);j['kn5'+x]=s.P[_m['joints'][BD['finger5-1.'+x]['head']]].mean(0)
            j['tt'+x]=s.P[_m['joints'][BD['finger1-3.'+x]['tail']]].mean(0);j['eye'+x]=s.P[_m['joints'][BD['eye.'+x]['head']]].mean(0);j['toe'+x]=s.P[_m['joints'][BD['toe1-1.'+x]['tail']]].mean(0) if 'toe1-1.'+x in BD else j['to'+x]
        j['top']=np.array([0,s.P[:13380][s.W[:13380,JI['head']]>.9][:,1].max(),j['head'][2]]);s.j=j
    def hand(s,x):
        """손 기준틀: D 손가락, N 손바닥 바깥쪽(쥐는 쪽), T 엄지쪽(자루 방향)"""
        j=s.j;D=nz(j['f1'+x]-j['ha'+x]);T=j['kn2'+x]-j['kn5'+x];T=nz(T-D*(T@D));N=np.cross(D,T);
        if N@(j['tip'+x]-j['f1'+x])<0:N=-N
        return D,N,T
UN='macrodetails/universal-%s-%s-%smuscle-%sweight'
def mac(sex='male',age='young',mus='average',wt='average',race='caucasian'):
    return {'macrodetails/%s-%s-%s'%(race,sex,age):1,UN%(sex,age,mus,wt):1}
if __name__=='__main__':
    print({k:v.round(2).tolist() for k,v in Body(mac()).j.items()});
    for q in('head/','eyes/','nose/','mouth/','chin/','torso/','stomach/','neck/','cheek/','hip/','ears/'):print(' '.join(k.split('/')[1] for k in _tm['targets'] if k.startswith(q) and not k.split('/')[1].startswith('r-')))
