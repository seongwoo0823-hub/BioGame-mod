import sys,importlib
from fin import *
MD=('f1','f2','f3','f4')
def get(n):
    for m in MD:
        if os.path.exists(m+'.py') and '\ndef %s('%n in open(m+'.py').read():return getattr(importlib.import_module(m),n)()
def shot(names,views,w=430,H=720,s=8):
    for n in names:
        h,p=get(n);reset();world((.62,.66,.74));m=paintmat(h);o,V,T,W=build(h,p,m);realmat(m);ink(o);top=float(h.j['top'][1])*.1;print(n,'삼각형',len(T),'키',round(top,2),flush=True);hd=B3((p.R['head']@(h.j['eyeL']*[0,1,1]-h.j['head'])+p.p['head'])[None])[0]
        for v in views:
            if v=='h':cam((hd[0]+.55,hd[1]-2.2,hd[2]+.1),(hd[0],hd[1]+.05,hd[2]-.02),120)
            else:a={'f':.45,'b':pi+.5,'s':-1.1}[v];cam((9*math.sin(a),-9*math.cos(a),top*.62+.5),(0,0,top*.50),150)
            render('o_%s_%s.png'%(n,v),w,H,s)
if __name__=='__main__':shot(sys.argv[1].split(','),sys.argv[2])
