from fin import *
import fin
def grim(h=None,flesh=1.):
    """어둡고 낡은 재질: 매끈한 그늘 + 틈새 때 + 모서리 벗겨짐 + 얼룩·핏줄"""
    m=bpy.data.materials.new('grim');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=lambda ty,**k:fin._n(t,ty,k);L=t.links.new
    out=N('OutputMaterial');em=N('Emission');L(em.outputs[0],out.inputs[0]);col=N('Attribute',_attribute_name='Col');at=N('Attribute',_attribute_name='Kind');sep=N('SeparateColor');L(at.outputs['Color'],sep.inputs[0]);ps=N('Attribute',_attribute_name='Rest');geo=N('NewGeometry')
    def M(op,a,b=None,c=None):
        x=N('Math',_operation=op)
        for i,q in enumerate((a,b,c)):
            if q is None:continue
            if hasattr(q,'is_output'):L(q,x.inputs[i])
            else:x.inputs[i].default_value=q
        return x.outputs[0]
    def mix(f,a,b,mode='MIX'):
        x=N('Mix',_data_type='RGBA',_blend_type=mode);i=[q for q in x.inputs if q.enabled]
        for q,v in zip(i,(f,a,b)):
            if hasattr(v,'is_output'):L(v,q)
            else:q.default_value=v if isinstance(v,(int,float)) else (*v,1)
        return next(q for q in x.outputs if q.enabled)
    def ramp(f,a,b,va=0.,vb=1.):
        r=N('MapRange',_interpolation_type='SMOOTHSTEP');L(f,r.inputs[0]);
        for i,v in enumerate((a,b,va,vb)):r.inputs[i+1].default_value=v
        return r.outputs[0]
    def noise(s,d=6,r=.6):x=N('TexNoise',Scale=s,Detail=d,Roughness=r);L(ps.outputs['Vector'],x.inputs['Vector']);return x.outputs[0]
    g,me,gw=sep.outputs;skin=M('LESS_THAN',M('ABSOLUTE',M('SUBTRACT',g,.25)),.04);c=col.outputs['Color']
    n1,n2,n3=noise(3.2),noise(14),noise(60,3)
    c=mix(ramp(n1,.35,.7),c,mix(1.,c,(.62,.58,.55),'MULTIPLY'));c=mix(M('MULTIPLY',ramp(n2,.5,.72),.5),c,mix(1.,c,(.45,.40,.36),'MULTIPLY'));c=mix(M('MULTIPLY',ramp(n3,.45,.7),.28),c,mix(1.,c,(1.6,1.5,1.45),'MULTIPLY'))
    # 살: 핏줄과 멍
    vo=N('TexVoronoi',_feature='DISTANCE_TO_EDGE',Scale=8);wp=N('VectorMath',_operation='ADD');L(ps.outputs['Vector'],wp.inputs[0]);nz3=N('TexNoise',Scale=9,Detail=3);L(ps.outputs['Vector'],nz3.inputs['Vector']);sc=N('VectorMath',_operation='SCALE');L(nz3.outputs['Color'],sc.inputs[0]);sc.inputs['Scale'].default_value=.25;L(sc.outputs[0],wp.inputs[1]);L(wp.outputs[0],vo.inputs['Vector'])
    c=mix(M('MULTIPLY',skin,M('MULTIPLY',ramp(vo.outputs[0],.03,.0),.65)),c,(.10,.015,.03));c=mix(M('MULTIPLY',skin,M('MULTIPLY',ramp(noise(5.5),.50,.66),.7*flesh)),c,(.16,.012,.012))
    ao=N('AmbientOcclusion',Distance=.12);ao.samples=12;ao.only_local=True;a=ao.outputs['AO'];c=mix(ramp(a,.95,.25),c,mix(1.,c,(.20,.16,.15),'MULTIPLY'));c=mix(ramp(a,.42,.12),c,(.012,.008,.007))
    bv=N('Bevel',Radius=.006);bv.samples=6;d=N('VectorMath',_operation='DOT_PRODUCT');L(bv.outputs[0],d.inputs[0]);L(geo.outputs['Normal'],d.inputs[1]);ed=ramp(M('SUBTRACT',1.,d.outputs['Value']),.03,.12);c=mix(M('MULTIPLY',M('MULTIPLY',ed,M('MAXIMUM',me,M('MULTIPLY',g,.4))),ramp(n2,.35,.6)),c,mix(.62,c,(.72,.70,.66)))
    c=mix(gw,c,col.outputs['Color']);fin.NODES[m.name]=c;L(c,em.inputs[0]);return m
