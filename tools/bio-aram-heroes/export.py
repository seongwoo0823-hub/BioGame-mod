# 영웅 → 가벼운 스킨 메시 + 구운 텍스처 + 대기 동작
import sys,importlib,json,struct
from fin import *
from scipy.spatial import cKDTree
IDLE=dict(rbc=(1.15,.16,3.2),neutrophil=(.75,.07,1.6),macrophage=(.6,.16,3.0),tcell=(1.0,.14,2.2),bcell=(.7,.05,2.0),platelet=(1.5,.18,5.0),neuron=(.85,.07,2.6),stemcell=(1.0,.10,3.6),muscle=(.9,.16,2.4),fatcell=(.55,.18,2.6),influenza=(1.1,.14,3.0),corona=(.65,.06,2.2),ecoli=(1.4,.15,3.6),staph=(.95,.17,3.0),strep=(1.1,.12,3.8),salmonella=(1.15,.15,2.8),tb=(.5,.10,1.6),hpylori=(1.2,.14,3.2),noro=(.6,.12,1.8),candida=(.7,.07,2.8))
def quat(R):
    from scipy.spatial.transform import Rotation as Q
    return Q.from_matrix(R).as_quat()
def clip(h,p,amp,deg,n=24):
    """숨쉬기: 발은 붙이고 무릎·허리만 움직임"""
    p.solve();off=p.off.copy();L0={k:v.copy() for k,v in p.L.items()};F={x:p.p['ft'+x].copy() for x in'LR'};A={x:p.p['ul'+x].copy() for x in'LR'};K={x:p.p['ll'+x].copy() for x in'LR'};Rf={x:p.R['ft'+x].copy() for x in'LR'};GA={k:v.copy() for k,v in p.G.items() if not callable(v)};out=[]
    for i in range(n):
        t=2*pi*i/n;d=-amp*(.5-.5*np.cos(t));sx=.10*amp/.1*np.sin(t)*.35;p.off=off+np.array([sx,d,0]);p.foot={}
        s=np.sin(t-.6);L=p.L
        for k,ax,g in(('spine',(1,0,0),.35*s),('chest',(1,0,0),-.55*s),('chest',(0,0,1),.25*np.sin(t+.3)),('head',(1,0,0),.45*np.sin(t-1.3)),('head',(0,0,1),-.5*np.sin(t-.2)),('clL',(0,0,1),.8*s),('clR',(0,0,1),-.8*s)):
            L[k]=rot(ax,np.radians(g*deg))@(L0.get(k,np.eye(3)) if k not in seen(out,i) else L[k]) if 0 else rot(ax,np.radians(g*deg))@(L[k] if k in upd else L0.get(k,np.eye(3)));upd.add(k)
        upd.clear()
        for x,sg in(('L',1),('R',-1)):
            dq=rot((0,0,1),np.radians(deg*.9*np.sin(t-.9)*sg))@rot((1,0,0),np.radians(deg*.7*np.sin(t-1.2)))
            for b,f in(('ua',.6),('la',1.),('lt',1.),('ha',1.25)):
                if b+x in GA:p.G[b+x]=(dq if f==1 else rot((0,0,1),np.radians(deg*.9*f*np.sin(t-.9)*sg))@rot((1,0,0),np.radians(deg*.7*f*np.sin(t-1.2))))@GA[b+x]
            a=A[x]+[sx,d,0];c=F[x];l1=np.linalg.norm(h.j['ll'+x]-h.j['ul'+x]);l2=np.linalg.norm(h.j['ft'+x]-h.j['ll'+x]);v=c-a;D=min(np.linalg.norm(v),(l1+l2)*.9995);v=v/np.linalg.norm(v);pl=K[x]-A[x];pl=nz(pl-v*(pl@v)+np.array([0,0,.02]));ca=(l1*l1+D*D-l2*l2)/(2*l1*D);k=a+v*l1*ca+pl*l1*np.sqrt(max(0,1-ca*ca));p.aim(x,'leg',k-a,c-k)
            p.G['ft'+x]=Rf[x]
        p.solve();out.append(([ (p.R[JP[b]].T@p.R[b] if JP[b] else p.R[b]) for b in JN],p.p[JN[0]].copy()))
    return out
upd=set()
def part_obj(h,sel,name):
    if not any(sel(p) for p in h.parts):return None
    return build(h,None,None,sel)
def cull(o,V,T,Vp):
    """옷 안에 가려져 절대 안 보이는 면 지우기: 바깥으로 쏜 빛이 하나도 못 나가면 숨은 면"""
    from mathutils.bvhtree import BVHTree
    keep=np.zeros(len(T),bool);rng=np.random.RandomState(1);D=rng.randn(22,3);D/=np.linalg.norm(D,axis=1,keepdims=True)
    for U in(V,Vp):   # 기본 자세와 실제 자세 둘 다에서 가려질 때만 지움
        bv=BVHTree.FromPolygons(U.tolist(),T.tolist());c=U[T].mean(1);n=np.cross(U[T[:,1]]-U[T[:,0]],U[T[:,2]]-U[T[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        for i in np.where(~keep)[0]:
            d=D+n[i]*1.05;d/=np.linalg.norm(d,axis=1,keepdims=True);s=(c[i]+n[i]*.012).tolist()
            for q in d.tolist():
                if bv.ray_cast(s,q,1.6)[0] is None:keep[i]=True;break
    vk=np.zeros(len(V),bool);vk[T[keep].ravel()]=True;keep|=vk[T].any(1);import bmesh;b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in np.where(~keep)[0]],context='FACES');b.to_mesh(o.data);b.free();return int(keep.sum())
TRI=dict(strep=21000,staph=19000,corona=18000,candida=17000)
def run(n,tris=None,size=1024,spp=6):
    tris=tris or TRI.get(n,15000)
    md=[m for m in('h1','h2','h3','h4','h5','h6','h7') if os.path.exists(m+'.py') and 'def %s('%n in open(m+'.py').read()][0];h,p=getattr(importlib.import_module(md),n)()
    fr=clip(h,p,*IDLE[n][1:]);reset();sc=bpy.context.scene;EX=('ink','glow','gel')
    o,V,T,W=build(h,None,None,lambda q:q['k'] not in EX);n0=cull(o,V,T,p.solve().skin(V,W));bpy.context.view_layer.objects.active=o;o.select_set(True)
    # 겹친 점 합치고(부품 안에서) 줄이기
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/n0);bpy.ops.object.modifier_apply(modifier='d');me=o.data;me.set_sharp_from_angle(angle=math.radians(50))
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.0025,area_weight=.3,scale_to_bounds=False);bpy.ops.uv.pack_islands(margin=.0025,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    mat=paintmat(h);me.materials.clear();me.materials.append(mat);im=bpy.data.images.new('b',size,size);x=mat.node_tree.nodes.new('ShaderNodeTexImage');x.image=im;mat.node_tree.nodes.active=x
    # 구울 때 바닥 그늘용 판은 없음. 빛남·눈 조각도 AO에 들어가지 않게 뺌
    sc.cycles.samples=spp;sc.cycles.use_denoising=False;sc.render.bake.margin=6;sc.render.bake.margin_type='EXTEND';bpy.ops.object.bake(type='EMIT')
    px=np.empty(size*size*4,np.float32);im.pixels.foreach_get(px);from PIL import Image;a=np.clip(px.reshape(size,size,4)[::-1,:,:3],0,1)
    if not im.colorspace_settings.is_data and im.is_float:a=np.where(a<.0031308,a*12.92,1.055*np.power(a,1/2.4)-.055)
    os.makedirs('out',exist_ok=True);Image.fromarray((a*255+.5).astype(np.uint8)).save('out/%s.jpg'%n,quality=86,subsampling=0)
    # 메시 꺼내기
    nl=len(me.loops);vi=np.empty(nl,int);me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);uv=np.empty(nl*2);me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);nr=np.empty(nl*3);me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3);pn=np.empty(len(me.polygons)*3);me.polygons.foreach_get('normal',pn);assert nl==len(me.polygons)*3
    un=lambda q:np.stack([q[:,0],q[:,2],-q[:,1]],1);P=un(co)*10;N_=un(nr);VN=vnorm(V,T);kd=cKDTree(np.concatenate([V,VN*.35],1));vn=np.zeros_like(P);np.add.at(vn,vi,N_);vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9;_,ix=kd.query(np.concatenate([P,vn*.35],1),k=3);_=1/(_+1e-3);w=(W[ix]*(_/_.sum(1,keepdims=True))[:,:,None]).sum(1)
    key=np.concatenate([vi[:,None],np.round(uv*4096),np.round(N_*20)],1).astype(int);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel()
    M=[dict(p=P[vi[fi]],n=N_[fi],uv=uv[fi],w=w[vi[fi]],t=inv.reshape(-1,3))];G=[]
    for ks in(('ink','glow'),('gel',)):
        q=[a for a in h.parts if a['k'] in ks]
        if not q:continue
        oo=0;v=[];t=[];c=[];ww=[]
        for a in q:
            vv,tt,cc,wq=a['v'],a['t'],a['c'],a['w']
            if a['flat']:vv=vv[tt].reshape(-1,3);wq=wq[tt].reshape(-1,wq.shape[1]);cc=cc[tt].reshape(-1,3);tt=np.arange(len(vv)).reshape(-1,3)
            v.append(vv);t.append(tt+oo);c.append(cc);ww.append(wq);oo+=len(vv)
        v,t,c,ww=map(np.concatenate,(v,t,c,ww));G.append(dict(p=v,n=vnorm(v,t),c=c,w=ww/ww.sum(1,keepdims=True),t=t,gel=ks[0]=='gel'))
    M+=G;blob=b'';meta=dict(id=n,joints=JN,parent=[JI[JP[b]] if JP[b] else -1 for b in JN],rest=[[round(float(v),4) for v in h.j[b]] for b in JN],top=float(h.j['top'][1]),speed=IDLE[n][0],mesh=[])
    lo=min(float(m['p'].min()) for m in M);hi=max(float(m['p'].max()) for m in M);meta['lo'],meta['hi']=lo,hi
    def put(a):
        nonlocal blob;blob+=b'\0'*(-len(blob)%4);o_=len(blob);blob+=a.tobytes();return o_
    for m in M:
        w=m['w'];ix=np.argsort(-w,1)[:,:4];wt=np.take_along_axis(w,ix,1);wt/=wt.sum(1,keepdims=True);wq=np.round(wt*255).astype(int);wq[:,0]+=255-wq.sum(1);nv=len(m['p']);d=dict(nv=nv,nt=len(m['t']),p=put(np.round((m['p']-lo)/(hi-lo)*65535).astype('<u2')),n=put(np.round(np.c_[m['n'],np.zeros(nv)]*127).astype('i1')),j=put(ix.astype('u1')),w=put(wq.astype('u1')),t=put(m['t'].astype('<u2' if nv<65536 else '<u4')))
        if 'uv' in m:d['uv']=put(np.round(np.clip(m['uv'],0,1)*65535).astype('<u2'))
        else:d['c']=put(np.round(np.c_[m['c'],np.ones(nv)]*255).astype('u1'));d['gel']=m['gel']
        meta['mesh'].append(d)
    meta['frames']=len(fr);meta['anim']=put(np.concatenate([np.concatenate([quat(np.stack(r)).ravel(),o_]) for r,o_ in fr]).astype('<f4'));hd=json.dumps(meta,separators=(',',':')).encode();hd+=b' '*(-(len(hd)+8)%4)
    open('out/%s.bin'%n,'wb').write(b'HERO'+struct.pack('<I',len(hd))+hd+blob);print(n,len(T),n0,'→',[(m['nv'],m['nt']) for m in meta['mesh']],'KB',len(blob)//1024,os.path.getsize('out/%s.jpg'%n)//1024)
if __name__=='__main__':run(*sys.argv[1:2])
