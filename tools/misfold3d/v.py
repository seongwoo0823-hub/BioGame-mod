import sys
from grimmat import *;import f5
from PIL import Image
def get(n):return getattr(f5,n)()
def go(n):
    h,p=get(n);reset();world((.10,.11,.13));m=grim(h);o,V,T,W=build(h,p,m);top=float(h.j['top'][1])*.1;print(n,'삼각형',len(T),round(top,2),flush=True);t=m.node_tree;b=t.nodes.new('ShaderNodeBsdfPrincipled');em=[q for q in t.nodes if q.type=='EMISSION'][0];src=fin.NODES[m.name];t.links.new(src,b.inputs['Base Color']);b.inputs['Roughness'].default_value=.45
    at=[q for q in t.nodes if q.type=='SEPARATE_COLOR'][0];t.links.new(src,b.inputs['Emission Color']);t.links.new(at.outputs[2],b.inputs['Emission Strength']);out=[q for q in t.nodes if q.type=='OUTPUT_MATERIAL'][0];t.links.new(b.outputs[0],out.inputs[0])
    for loc,e,s in(((2.5,-4,4),380,1.2),((-3.5,3,3),260,1.),((-3,-4,1.5),60,2)):l=bpy.data.lights.new('l','AREA');l.energy=e;l.size=s;ob=bpy.data.objects.new('l',l);bpy.context.collection.objects.link(ob);ob.location=loc;from mathutils import Vector;ob.rotation_euler=(Vector((0,0,1))-Vector(loc)).to_track_quat('-Z','Y').to_euler()
    ims=[]
    for a in(.45,pi+.5):cam((9*math.sin(a),-9*math.cos(a),top*.62+.5),(0,0,top*.50),135);render('o_%s.png'%n,330,540,8);ims.append(Image.open('o_%s.png'%n).convert('RGB').copy())
    S=Image.new('RGB',(660,540));S.paste(ims[0],(0,0));S.paste(ims[1],(330,0));S.save('p_%s.jpg'%n)
import fin
go(sys.argv[1]) if len(sys.argv)>1 else 0
