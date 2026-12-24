# 블렌더로: 칠 재질, 굽기, 렌더
import bpy,math,os
from mathutils import Vector
from sculpt import *
def reset(eng='CYCLES'):
    bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.use_denoising=True;s.view_settings.view_transform='Standard'
def lin(c):return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
B3=lambda v:np.stack([v[:,0],-v[:,2],v[:,1]],1)*.1
def paintmat(h=None):
    """손으로 칠한 느낌: 밑색 × 위아래 명암 × 틈새 그늘 + 모서리 밝힘 + 붓결. 금속은 띠 모양 반사"""
    m=bpy.data.materials.new('paint');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=lambda ty,**k:_n(t,ty,k);L=t.links.new
    out=N('OutputMaterial');em=N('Emission');L(em.outputs[0],out.inputs[0])
    col=N('Attribute',_attribute_name='Col');at=N('Attribute',_attribute_name='Kind');sep=N('SeparateColor');L(at.outputs['Color'],sep.inputs[0])   # r광택 g금속 b빛남
    geo=N('NewGeometry');nz_=N('SeparateXYZ');L(geo.outputs['Normal'],nz_.inputs[0]);ps=N('Attribute',_attribute_name='Rest');
    ao=N('AmbientOcclusion',Distance=.09);ao.samples=12;ao.only_local=True
    def math_(op,a,b=None,c=None,cl=False):
        x=N('Math',_operation=op,_use_clamp=cl)
        for i,q in enumerate((a,b,c)):
            if q is None:continue
            if hasattr(q,'is_output'):L(q,x.inputs[i])
            else:x.inputs[i].default_value=q
        return x.outputs[0]
    def mixc(f,a,b,mode='MIX'):
        x=N('Mix',_data_type='RGBA',_blend_type=mode);i=[q for q in x.inputs if q.enabled]
        for q,v in zip(i,(f,a,b)):
            if hasattr(v,'is_output'):L(v,q)
            else:q.default_value=v if isinstance(v,(int,float)) else (*v,1)
        return next(q for q in x.outputs if q.enabled)
    def ramp(f,st,ip='EASE'):
        r=N('ValToRGB');r.color_ramp.interpolation=ip;e=r.color_ramp.elements
        while len(e)<len(st):e.new(.5)
        for q,(p,c) in zip(e,st):q.position=p;q.color=(*((c,)*3 if np.isscalar(c) else c),1)
        L(f,r.inputs[0]);return r.outputs[0]
    base=col.outputs['Color']
    if h is not None and hasattr(h,'face'):base=facemix(h.face,N,L,math_,mixc,base,sep,ps,nz_)
    M=math_;g,me,gw=sep.outputs;c=base
    up=M('MULTIPLY_ADD',nz_.outputs['Z'],.5,.5);fr_=M('MULTIPLY_ADD',nz_.outputs['Y'],-.5,.5);li=M('ADD',M('MULTIPLY',up,.7),M('MULTIPLY',fr_,.3));skin=M('LESS_THAN',M('ABSOLUTE',M('SUBTRACT',g,.25)),.04)
    pz=N('SeparateXYZ');L(ps.outputs['Vector'],pz.inputs[0])
    # 붓으로 두 단만 칠함: 아래쪽 면은 한 톤 어둡게(색을 살려서)
    w=N('TexNoise',Scale=7,Detail=2);L(ps.outputs['Vector'],w.inputs['Vector']);wn=M('MULTIPLY',M('SUBTRACT',w.outputs[0],.5),.22)
    c=mixc(M('MULTIPLY',ramp(M('ADD',li,wn),[(.27,1.),(.31,0.)],'LINEAR'),.55),c,mixc(1.,c,(.52,.42,.66),'MULTIPLY'))
    bw_=N('RGBToBW');L(col.outputs['Color'],bw_.inputs[0]);lum=M('POWER',bw_.outputs[0],.6)
    # 금속·머리카락: 띠 모양 반짝임(만화식)
    gb=M('ADD',M('MULTIPLY_ADD',nz_.outputs['Z'],.42,.5),wn);band=ramp(gb,[(.60,0.),(.62,1.),(.72,1.),(.74,0.)],'LINEAR');b2=ramp(gb,[(.775,0.),(.785,1.),(.80,1.),(.81,0.)],'LINEAR')
    gm=M('MAXIMUM',M('MULTIPLY',me,.55),M('MULTIPLY',M('GREATER_THAN',g,.45),.42));c=mixc(M('MULTIPLY',M('MAXIMUM',band,b2),gm),c,mixc(M('MULTIPLY_ADD',lum,.55,.14),c,(1,1,1)))
    c=mixc(M('MULTIPLY',M('MULTIPLY',me,ramp(gb,[(.40,0.),(.42,1.),(.50,1.),(.52,0.)],'LINEAR')),.35),c,mixc(1.,c,(.50,.44,.66),'MULTIPLY'))
    # 틈새: 한 단 그늘 + 먹선
    ac=ao.outputs['AO'];c=mixc(ramp(ac,[(.40,.62),(.50,0.)],'LINEAR'),c,mixc(1.,c,(.42,.32,.56),'MULTIPLY'));c=mixc(ramp(ac,[(.13,1.),(.20,0.)],'LINEAR'),c,(.012,.010,.022))
    # 모서리 밝은 선
    bv=N('Bevel',Radius=.0045);bv.samples=8;dt=N('VectorMath',_operation='DOT_PRODUCT');L(bv.outputs[0],dt.inputs[0]);L(geo.outputs['Normal'],dt.inputs[1]);ed=ramp(M('SUBTRACT',1.,dt.outputs['Value']),[(.05,0.),(.09,1.)],'LINEAR');c=mixc(M('MULTIPLY',ed,M('MULTIPLY_ADD',me,.35,.10)),c,mixc(.6,c,(1.,1.,.95)))
    c=mixc(gw,c,col.outputs['Color'])
    m['_']=1;NODES[m.name]=c
    L(c,em.inputs[0]);tp=N('BsdfTransparent');ms=N('MixShader');L(math_('MULTIPLY',at.outputs['Alpha'],.5),ms.inputs[0]);L(em.outputs[0],ms.inputs[1]);L(tp.outputs[0],ms.inputs[2]);L(ms.outputs[0],out.inputs[0]);return m
NODES={}
def facemix(F,N,L,M,mix,c,sep,ps,nz_):
    """눈가·입술·볼을 위치로 칠함(블렌더 좌표 m)"""
    s=N('SeparateXYZ');L(ps.outputs['Vector'],s.inputs[0]);X,Y,Z=s.outputs;ax=M('ABSOLUTE',X);U=.1
    sk=M('LESS_THAN',M('ABSOLUTE',M('SUBTRACT',sep.outputs[0],.25)),.04);fr=M('LESS_THAN',nz_.outputs['Y'],.25);g=M('MULTIPLY',sk,fr)
    e=F['eye']*U;er=F['er']*U;S=F['S']*U;m=F['mid']*U
    sq=lambda a:M('MULTIPLY',a,a);sub=lambda a,b:M('SUBTRACT',a,float(b));
    def sm(a,lo,hi):   # lo→0, hi→1
        x=N('MapRange',_interpolation_type='SMOOTHSTEP',_clamp=True);L(a,x.inputs[0]);x.inputs[1].default_value=lo;x.inputs[2].default_value=hi;return x.outputs[0]
    dx=sub(ax,e[0]);dz=sub(Z,e[1]);dy=M('ADD',Y,float(e[2]));d=M('DIVIDE',M('SQRT',M('ADD',M('ADD',sq(dx),sq(M('MULTIPLY',dz,1.12))),sq(dy))),float(er))
    up=sm(dz,-.35*er,.35*er)
    # 눈두덩·눈가
    c=mix(M('MULTIPLY',M('MULTIPLY',g,M('SUBTRACT',1.,sm(M('SUBTRACT',d,M('MULTIPLY',up,.35)),1.05,1.6))),F['shk']),c,tuple(lin(F['shadow'])))
    lw=M('ADD',1.12,M('MULTIPLY',up,.20*F['wing']));c=mix(M('MULTIPLY',M('MULTIPLY',g,M('SUBTRACT',1.,sm(M('SUBTRACT',d,lw),-.05,.07))),.92),c,tuple(lin(F['liner'])))
    # 볼
    bl=M('ADD',sq(M('DIVIDE',sub(ax,e[0]+.12*S),.30*S)),sq(M('DIVIDE',sub(Z,e[1]-.55*S),.17*S)));c=mix(M('MULTIPLY',M('MULTIPLY',g,M('EXPONENT',M('MULTIPLY',bl,-1.))),F['blk']),c,tuple(lin(F['blush'])))
    no=M('ADD',sq(M('DIVIDE',X,.11*S)),sq(M('DIVIDE',sub(Z,e[1]-.50*S),.13*S)));c=mix(M('MULTIPLY',M('MULTIPLY',g,M('EXPONENT',M('MULTIPLY',no,-1.))),F['blk']*.7),c,tuple(lin(F['blush'])))
    # 입
    xn=M('DIVIDE',X,float(F['hw']*U));zc=M('SUBTRACT',M('DIVIDE',sub(Z,m[1]),float(F['hh']*U)),M('MULTIPLY',sq(xn),float(F['smile'])))
    near=M('GREATER_THAN',M('MULTIPLY',Y,-1.),float(m[2]-.45*S*10*U)) if 0 else 1.
    q=M('ADD',sq(xn),sq(zc));lp=M('MULTIPLY',g,M('SUBTRACT',1.,sm(q,.72,1.05)));c=mix(M('MULTIPLY',lp,F['lipk']),c,tuple(lin(F['lip'])))
    hi=M('ADD',sq(M('DIVIDE',xn,.42)),sq(M('DIVIDE',M('ADD',zc,.48),.20)));c=mix(M('MULTIPLY',M('MULTIPLY',g,M('EXPONENT',M('MULTIPLY',hi,-1.))),.35*F['lipk']),c,(1.,.85,.8))
    ln=M('MULTIPLY',M('SUBTRACT',1.,sm(M('ABSOLUTE',zc),.05,.20)),M('SUBTRACT',1.,sm(M('ABSOLUTE',xn),.90,1.12)));c=mix(M('MULTIPLY',M('MULTIPLY',g,ln),.85),c,(.06,.012,.014));return c
def _n(t,ty,k):
    x=t.nodes.new('ShaderNode'+ty)
    for a,v in k.items():
        if a.startswith('_'):setattr(x,a[1:],v)
        else:x.inputs[a].default_value=v
    return x
def realmat(m):
    """미리보기: 게임과 같은 3단 만화 명암"""
    t=m.node_tree;L=t.links.new;c=NODES[m.name];N=lambda ty,**k:_n(t,ty,k);g=N('NewGeometry');d=N('VectorMath',_operation='DOT_PRODUCT');L(g.outputs['Normal'],d.inputs[0]);d.inputs[1].default_value=nz((.55,-.62,.62));r=N('ValToRGB');r.color_ramp.interpolation='CONSTANT';e=r.color_ramp.elements;e.new(.5)
    for q,(p,v) in zip(e,((0,(.42,.34,.60)),(.40,(.70,.62,.84)),(.56,(1.06,1.05,1.02)))):q.position=p;q.color=(*v,1)
    q=N('Math',_operation='MULTIPLY_ADD');L(d.outputs['Value'],q.inputs[0]);q.inputs[1].default_value=.5;q.inputs[2].default_value=.5;L(q.outputs[0],r.inputs[0]);x=N('Mix',_data_type='RGBA',_blend_type='MULTIPLY');i=[z for z in x.inputs if z.enabled];i[0].default_value=1;L(c,i[1]);L(r.outputs[0],i[2]);o=next(z for z in x.outputs if z.enabled)
    k=next(z for z in t.nodes if z.type=='ATTRIBUTE' and z.attribute_name=='Kind');s=N('SeparateColor');L(k.outputs['Color'],s.inputs[0]);y=N('Mix',_data_type='RGBA');i=[z for z in y.inputs if z.enabled];L(s.outputs[2],i[0]);L(o,i[1]);L(c,i[2]);o=next(z for z in y.outputs if z.enabled);L(o,next(z for z in t.nodes if z.type=='EMISSION').inputs[0])
def ink(o,w=.0085):
    """뒤집은 껍질로 먹선"""
    m=bpy.data.materials.new('ink');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=lambda ty,**k:_n(t,ty,k);g=N('NewGeometry');e=N('Emission');e.inputs[0].default_value=(.008,.007,.016,1);p=N('BsdfTransparent');x=N('MixShader');t.links.new(g.outputs['Backfacing'],x.inputs[0]);t.links.new(e.outputs[0],x.inputs[1]);t.links.new(p.outputs[0],x.inputs[2]);u=N('OutputMaterial');t.links.new(x.outputs[0],u.inputs[0])
    d=o.copy();d.data=o.data.copy();bpy.context.scene.collection.objects.link(d);me=d.data;n=np.empty(len(me.vertices)*3);c=n.copy();me.vertices.foreach_get('normal',n);me.vertices.foreach_get('co',c);me.vertices.foreach_set('co',c+n*w);me.flip_normals();me.materials.clear();me.materials.append(m)
def build(h,pose=None,mat=None,sel=None):
    """부품을 하나의 메시로. 정점색 Col, 재질 성질 Kind, 뼈 무게 유지"""
    V=[];T=[];C=[];K=[];W=[];F=[];o=0;R=[]
    for p in h.parts:
        if sel and not sel(p):continue
        v,t=p['v'],p['t']
        if p['flat']:   # 각진 면
            v2=v[t].reshape(-1,3);w=p['w'][t].reshape(-1,p['w'].shape[1]);c=np.repeat(p['c'][t].mean(1),3,0);t=np.arange(len(v2)).reshape(-1,3);v=v2
        else:w,c=p['w'],p['c']
        V.append(v);T.append(t+o);C.append(c);W.append(w);K.append(np.tile(MATK[p['k']],(len(v),1)));F.append(np.full(len(t),p['flat']));o+=len(v)
    V=np.concatenate(V);T=np.concatenate(T);C=np.concatenate(C);W=np.concatenate(W);K=np.concatenate(K);W=W/W.sum(1,keepdims=True)
    q=B3(pose.skin(V,W) if pose else V);me=bpy.data.meshes.new(h.id);me.vertices.add(len(q));me.vertices.foreach_set('co',q.ravel());me.loops.add(len(T)*3);me.loops.foreach_set('vertex_index',T.ravel());me.polygons.add(len(T));me.polygons.foreach_set('loop_start',np.arange(0,len(T)*3,3));me.update(calc_edges=True)
    for n,a in(('Col',np.concatenate([lin(C),np.ones((len(C),1))],1)),('Kind',np.concatenate([K[:,:3],K[:,3:]],1))):
        x=me.color_attributes.new(n,'FLOAT_COLOR','POINT');x.data.foreach_set('color',a.astype(np.float32).ravel())
    x=me.attributes.new('Rest','FLOAT_VECTOR','POINT');x.data.foreach_set('vector',B3(V).astype(np.float32).ravel())
    me.polygons.foreach_set('use_smooth',np.ones(len(T),bool));me.set_sharp_from_angle(angle=math.radians(46))
    o=bpy.data.objects.new(h.id,me);bpy.context.scene.collection.objects.link(o)
    if mat:me.materials.append(mat)
    return o,V,T,W
def cam(l,t,f=70):
    d=bpy.data.cameras.new('c');d.lens=f;o=bpy.data.objects.new('c',d);o.location=l;o.rotation_euler=(Vector(t)-Vector(l)).to_track_quat('-Z','Y').to_euler();bpy.context.scene.collection.objects.link(o);bpy.context.scene.camera=o;return o
def render(p,w,h,s=16):
    r=bpy.context.scene.render;r.resolution_x=w;r.resolution_y=h;r.filepath=os.path.abspath(p);bpy.context.scene.cycles.samples=s;bpy.ops.render.render(write_still=True)
def world(c=(.10,.12,.17)):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=next(x for x in w.node_tree.nodes if x.type=='BACKGROUND');b.inputs[0].default_value=(*c,1)
