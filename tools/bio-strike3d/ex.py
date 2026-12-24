# 연구원·병원균 → HERO 파일(뼈대·스킨 메시·구운 칠). python ex.py <이름,...>
import sys,json,struct,importlib
from export import *
import gm,hm
from sculpt import Pose
def cull2(o,Vs,T):
    from mathutils.bvhtree import BVHTree
    keep=np.zeros(len(T),bool);rng=np.random.RandomState(1);D=rng.randn(18,3);D/=np.linalg.norm(D,axis=1,keepdims=True)
    for U in Vs:
        bv=BVHTree.FromPolygons(U.tolist(),T.tolist());c=U[T].mean(1);n=np.cross(U[T[:,1]]-U[T[:,0]],U[T[:,2]]-U[T[:,0]]);n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-12
        for i in np.where(~keep)[0]:
            d=D+n[i]*1.05;d/=np.linalg.norm(d,axis=1,keepdims=True);s=(c[i]+n[i]*.012).tolist()
            for q in d.tolist():
                if bv.ray_cast(s,q,1.6)[0] is None:keep[i]=True;break
    vk=np.zeros(len(U),bool);vk[T[keep].ravel()]=True;keep|=vk[T].any(1);import bmesh;b=bmesh.new();b.from_mesh(o.data);b.faces.ensure_lookup_table();bmesh.ops.delete(b,geom=[b.faces[i] for i in np.where(~keep)[0]],context='FACES');b.to_mesh(o.data);b.free();return int(keep.sum())
def go(n,h,JL,JPR,tris,size,poses,q=84,spp=8):
    reset();sc=bpy.context.scene;EX=('ink','glow','gel');o,V,T,W=build(h,None,None,lambda q:q['k'] not in EX);n0=cull2(o,[V]+[p.solve().skin(V,W) for p in poses],T);bpy.context.view_layer.objects.active=o;o.select_set(True)
    m=o.modifiers.new('d','DECIMATE');m.ratio=min(1,tris/n0);bpy.ops.object.modifier_apply(modifier='d');me=o.data;me.set_sharp_from_angle(angle=math.radians(50))
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.uv.smart_project(angle_limit=math.radians(62),island_margin=.003,area_weight=.3,scale_to_bounds=False);bpy.ops.uv.pack_islands(margin=.003,rotate=True);bpy.ops.object.mode_set(mode='OBJECT')
    mat=paintmat(h);me.materials.clear();me.materials.append(mat);im=bpy.data.images.new('b',size,size);x=mat.node_tree.nodes.new('ShaderNodeTexImage');x.image=im;mat.node_tree.nodes.active=x
    sc.cycles.samples=spp;sc.cycles.use_denoising=False;sc.render.bake.margin=6;sc.render.bake.margin_type='EXTEND';bpy.ops.object.bake(type='EMIT')
    px=np.empty(size*size*4,np.float32);im.pixels.foreach_get(px);from PIL import Image;a=np.clip(px.reshape(size,size,4)[::-1,:,:3],0,1);os.makedirs('out',exist_ok=True);Image.fromarray((a*255+.5).astype(np.uint8)).save('out/%s.jpg'%n,quality=q,subsampling=0)
    nl=len(me.loops);vi=np.empty(nl,int);me.loops.foreach_get('vertex_index',vi);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);uv=np.empty(nl*2);me.uv_layers.active.data.foreach_get('uv',uv);uv=uv.reshape(-1,2);nr=np.empty(nl*3);me.corner_normals.foreach_get('vector',nr);nr=nr.reshape(-1,3)
    un=lambda q:np.stack([q[:,0],q[:,2],-q[:,1]],1);P=un(co)*10;N_=un(nr);VN=vnorm(V,T);kd=cKDTree(np.concatenate([V,VN*.35],1));vn=np.zeros_like(P);np.add.at(vn,vi,N_);vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-9;_,ix=kd.query(np.concatenate([P,vn*.35],1),k=3);_=1/(_+1e-3);w=(W[ix]*(_/_.sum(1,keepdims=True))[:,:,None]).sum(1)
    key=np.concatenate([vi[:,None],np.round(uv*4096),np.round(N_*20)],1).astype(int);_,fi,inv=np.unique(key,axis=0,return_index=True,return_inverse=True);inv=inv.ravel();M=[dict(p=P[vi[fi]],n=N_[fi],uv=uv[fi],w=w[vi[fi]],t=inv.reshape(-1,3))]
    for ks in(('ink','glow'),('gel',)):
        qq=[a for a in h.parts if a['k'] in ks]
        if not qq:continue
        oo=0;v=[];t=[];c=[];ww=[]
        for a in qq:v.append(a['v']);t.append(a['t']+oo);c.append(a['c']);ww.append(a['w']);oo+=len(a['v'])
        v,t,c,ww=map(np.concatenate,(v,t,c,ww));M.append(dict(p=v,n=vnorm(v,t),c=c,w=ww/ww.sum(1,keepdims=True),t=t,gel=ks[0]=='gel'))
    top=max(float(m['p'][:,1].max()) for m in M);blob=b'';meta=dict(id=n,joints=JL,parent=[JL.index(JPR[b]) if JPR[b] else -1 for b in JL],rest=[[round(float(v),4) for v in h.j[b]] for b in JL],top=float(h.j['top'][1]) if 'top' in h.j else top,speed=1,mesh=[]);lo=min(float(m['p'].min()) for m in M);hi=max(float(m['p'].max()) for m in M);meta['lo'],meta['hi']=lo,hi
    def put(a):
        nonlocal blob;blob+=b'\0'*(-len(blob)%4);o_=len(blob);blob+=a.tobytes();return o_
    for m in M:
        w=m['w'];ix=np.argsort(-w,1)[:,:4];wt=np.take_along_axis(w,ix,1);wt/=wt.sum(1,keepdims=True);wq=np.round(wt*255).astype(int);wq[:,0]+=255-wq.sum(1);nv=len(m['p']);d=dict(nv=nv,nt=len(m['t']),p=put(np.round((m['p']-lo)/(hi-lo)*65535).astype('<u2')),n=put(np.round(np.c_[m['n'],np.zeros(nv)]*127).astype('i1')),j=put(ix.astype('u1')),w=put(wq.astype('u1')),t=put(m['t'].astype('<u2' if nv<65536 else '<u4')))
        if 'uv' in m:d['uv']=put(np.round(np.clip(m['uv'],0,1)*65535).astype('<u2'))
        else:d['c']=put(np.round(np.c_[m['c'],np.ones(nv)]*255).astype('u1'));d['gel']=m['gel']
        meta['mesh'].append(d)
    r=[]
    for b in JL:r+=[0,0,0,1]
    r+=[float(v) for v in h.j[JL[0]]];meta['frames']=1;meta['anim']=put(np.array(r,'<f4'));hd=json.dumps(meta,separators=(',',':')).encode();hd+=b' '*(-(len(hd)+8)%4);open('out/%s.bin'%n,'wb').write(b'HERO'+struct.pack('<I',len(hd))+hd+blob);print('OK',n,len(T),n0,[(m['nv'],m['nt']) for m in meta['mesh']],'KB',len(blob)//1024,os.path.getsize('out/%s.jpg'%n)//1024,'top',round(meta['top'],2))
def strides(h):
    P=[]
    for s in(1,-1):
        p=Pose(h);p.aim('L','leg',(.05,-.8,.65*s),(.02,-.95,-.3));p.aim('R','leg',(-.05,-.8,-.65*s),(-.02,-.7,-.7));p.aim('L','arm',(.3,-.8,.3),(-.3,.1,1));p.aim('R','arm',(-.3,-.8,.1),(.3,.1,1));P.append(p)
    p=Pose(h);p.aim('L','leg',(.2,.1,1),(.1,-.9,.1));p.aim('R','leg',(-.2,.0,1),(-.1,-.8,-.5));P.append(p);return P
TR=dict(boss=15000,staph=7500,ministaph=3600,prion=3800,phage=4600,amoeba=4600,adeno=4800,virus=6000,corona=7000,candida=6000)
for n in sys.argv[1].split(','):
    if n in gm.ALL:h=getattr(gm,n)();go(n,h,h.JL,h.JPR,TR.get(n,6500),1024 if n=='boss' else 512,[])
    else:
        h,p=getattr(hm,n)();go(dict(tai='tcell',bibi='bcell',mac_='macro',nana='nk',den='dend',helix='helix')[n],h,list(JN),dict(JP),10500,1024,[p]+strides(h))
