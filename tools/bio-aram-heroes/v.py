import sys,importlib
from fin import *
def shot(names,out,views=('f',),w=640,H=760,s=10):
    for n in names:
        md=[m for m in('h1','h2','h3','h4','h5','h6','h7') if os.path.exists(m+'.py') and 'def %s('%n in open(m+'.py').read()][0];h,p=getattr(importlib.import_module(md),n)()
        reset();world();m=paintmat(h);o,V,T,W=build(h,p,m);hs=float(h.tall)*.1;hd=B3((p.R['head']@(h.HC-h.j['head'])+p.p['head'])[None])[0];print(n,'삼각형',len(T),'키',round(hs,2))
        for v in views:
            if v in'fbs':
                a={'f':.42,'b':pi+.5,'s':-1.1}[v];cam((8*math.sin(a),-8*math.cos(a),hs*.62+.9),(0,0,hs*.52),128);
            else:cam((hd[0]+.7,hd[1]-3.2,hd[2]+.15),(hd[0],hd[1]+.1,hd[2]),110)
            render('%s_%s_%s.png'%(out,n,v),w,H,s)
if __name__=='__main__':shot(sys.argv[1].split(','),'o',sys.argv[2])
