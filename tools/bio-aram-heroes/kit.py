# 공통 옷·장비 틀
from sculpt import *
from sculpt import _mj
def eyebig(b,k,R=2.0,open_=1.3,nose=.74,jaw=.90,mouth=.9,short=.94,fwd=.05,soft=.9,nk=.55):
    """눈을 키우고 코·입·턱을 다듬어 만화풍 얼굴로"""
    hd=b.W[:,JI['head']]>.4;e=b.j['eyeL'];er=np.sort(np.linalg.norm(b.P[:13380]-e,axis=1))[:36].mean();S=er/.17
    # 아래 얼굴 짧게·갸름하게
    y0=e[1]-.25*S;dn=np.clip((y0-b.P[:,1])/(1.1*S),0,1)*hd*b.W[:,JI['head']];b.P[:,0]*=1-(1-jaw)*dn;b.P[:,1]+=np.minimum(y0-b.P[:,1],9).clip(0)*(1-short)*dn
    c=np.array([0,e[1]-.44*S,e[2]+.12*S]);w=np.exp(-(((b.P-c)/(np.array([.30,.34,.42])*S))**2).sum(1))*hd;b.P+=(b.P-c)*(w*(nose-1))[:,None]*np.array([1.1,.7,1.]);
    c=np.array([0,e[1]-.86*S,e[2]+.1*S]);w=np.exp(-(((b.P-c)/(np.array([.42,.22,.5])*S))**2).sum(1))*hd;b.P[:,0]*=1+(mouth-1)*w
    b.J()
    for x in'LR':
        e=b.j['eye'+x];d=np.linalg.norm(b.P-e,axis=1);r=np.sort(d[:13380])[:36].mean();w=np.exp(-np.maximum(0,d/r-1.12)**2/(R*.42)**2)*hd;b.P+=(b.P-e)*((k-1)*w)[:,None]
        q=b.P-e;w2=np.exp(-np.maximum(0,np.linalg.norm(q,axis=1)/(r*k)-1.05)**2/.30)*(q[:,2]>-.2*r)*hd;w2[13380:]=0;b.P[:,1]+=q[:,1]*(open_-1)*w2;b.P[:,2]+=w*fwd*S
    b.J()
    if soft:   # 주름·눈밑·콧구멍을 지워 매끈하게
        e=b.j['eyeL'];r=np.sort(np.linalg.norm(b.P[:13380]-e,axis=1))[:36].mean();p=b.P[:13380];S=er/.17;ax=np.abs(p[:,0]);d=np.linalg.norm(p*[0,1,1]+np.stack([ax,0*ax,0*ax],1)-e,axis=1)/r
        w=np.clip((d-1.12)/.35,0,1)*(p[:,2]>b.j['head'][2]+.2*S)*(b.W[:13380,JI['head']]>.5)*np.clip((ax<1.15*S)*1.,0,1);nw=np.exp(-((p[:,0]/(.2*S))**2+((p[:,1]-(e[1]-.42*S))/(.3*S))**2));mw_=np.exp(-((p[:,0]/(.30*S))**2+((p[:,1]-(b.P[_mj('oris05','tail')].mean(0)[1]))/(.13*S))**2));w=w*(1-nk*nw)*(1-.92*mw_)*soft
        q=p.copy()
        for _ in range(9):q=q+(BA@q-q)*w[:,None]*.75
        b.P[:13380]=q;b.J()
    return b
def thick(b,js,a,c,k,fall=0):
    """뼈 축 둘레로 굵게"""
    w=b.W[:,[JI[j] for j in js]].sum(1);A,B=b.j[a],b.j[c];d=nz(B-A);r=b.P-A;t=(r@d)[:,None]*d;u=((r@d)/np.linalg.norm(B-A));kk=np.interp(u,np.linspace(0,1,len(k)),k) if not np.isscalar(k) else k
    b.P+=(r-t)*(w*(kk-1))[:,None];b.J();return b
def fatten(b,k,y,wd,kz=None,js=('hip','spine','chest')):
    """몸통을 둥글게 불림"""
    w=np.clip(b.W[:,[JI[j] for j in js]].sum(1)+.6*b.W[:,[JI['ulL'],JI['ulR']]].sum(1),0,1);g=np.exp(-((b.P[:,1]-y)/wd)**2)*w;zc=b.j['spine'][2];b.P[:,0]*=1+(k-1)*g;b.P[:,2]=zc+(b.P[:,2]-zc)*(1+((kz or k)-1)*g);b.J();return b
def belly(b,c,r,soft=.35,js=('hip','spine','chest'),amt=1.):
    """몸통을 타원체 배로 밀어냄. c 중심, r 반지름"""
    c=np.array(c,float);r=np.array(r,float);w=np.clip(b.W[:,[JI[j] for j in js]].sum(1)+.35*b.W[:,[JI['ulL'],JI['ulR']]].sum(1),0,1)*amt;q=(b.P-c)/r;n=np.linalg.norm(q,axis=1)+1e-6;t=np.logaddexp(n/soft*3,1/soft*3)*soft/3;t=np.where(n<1.9,t,n);b.P+=((q/n[:,None])*t[:,None]*r+c-b.P)*w[:,None];b.J();return b
def split(b,g=.2):
    """두꺼운 허벅지가 가운데서 서로 파고들지 않게"""
    for x,s in(('L',1),('R',-1)):
        w=np.clip((b.W[:,JI['ul'+x]]+b.W[:,JI['ll'+x]]-.45)/.4,0,1);q=b.P[:,0]*s;b.P[:,0]+=s*np.maximum(0,g-q)*w
    b.J();return b
def sharpen(b,k,it=14,y0=None):
    p=b.P[:13380];q=p.copy()
    for _ in range(it):q=q*.4+.6*(BA@q)
    w=1-b.W[:13380][:,[JI[n] for n in('head','haL','haR','f1L','f2L','f1R','f2R','t1L','t1R','t2L','t2R','toL','toR','ftL','ftR')]].sum(1);d=(p-q)*(w*k)[:,None];b.P[:13380]+=d;b.J();return b
class H(Hero):
    def __init__(s,*a):
        super().__init__(*a);j=s.j
        s.ta={};s.tl={}
        for x in'LR':
            u=s.along('ua'+x,'la'+x);l=s.along('la'+x,'ha'+x);s.ta[x]=np.where(s.w('la'+x,'lt'+x,'ha'+x,'f1'+x,'f2'+x,'t1'+x,'t2'+x)>.5,1+l,u)+0.
            wa=s.arm(x);s.ta[x]=np.where(wa>.02,np.minimum(s.ta[x],4),-1-0*u)
            hy,ky,ay=j['ul'+x][1],j['ll'+x][1],j['ft'+x][1];s.tl[x]=np.where(s.y>ky,(hy-s.y)/(hy-ky),1+(ky-s.y)/(ky-ay))
        s.side={'L':np.clip(s.x/.12,-1,1),'R':np.clip(-s.x/.12,-1,1)}
        s.bodyw=1-s.arm('L')-s.arm('R')
    def F_arm(s,x,a,b):return np.minimum(np.minimum(s.ta[x]-a,b-s.ta[x]),(s.arm(x)-.5)*2+.0*s.y if a>.15 else 1)
    def F_leg(s,x,a,b):return np.minimum(np.minimum(s.tl[x]-a,b-s.tl[x]),s.side[x] if a>.12 else 9)
    def F_torso(s,lo,hi,arm=.0,neck=None):
        """몸통 lo..hi 높이. arm=소매 시작 위치(위팔 비율)"""
        f=np.minimum(s.y-lo,hi-s.y);g=np.minimum(arm-np.maximum(s.ta['L'],s.ta['R']),9);f=np.minimum(f,g*2)
        nk=s.w('neck','head') ;return np.minimum(f,(.55-nk)*1.2 if neck is None else neck)
    def under(s,col,off=.05,k='cloth'):return s.shell(np.minimum((.55-s.w('neck','head'))*1.2,9),off,col,k,1)
    def cape(s,y0,y1,w0,w1,col,z0,back=1.2,folds=5,fd=.22,col2=None,edge=None,n=12,m=30,wt=None,wrap=.55,tatter=0,sway=0):
        rows=[];W=[]
        for i,u in enumerate(np.linspace(0,1,n)):
            y=y0+(y1-y0)*u;hw=w0+(w1-w0)*u**.8;r=[]
            for v in np.linspace(-1,1,m):r.append((v*hw+sway*u*u,y+(tatter*np.sin(v*9)*.5+tatter*np.sin(v*23)*.3 if i==n-1 else 0),z0-back*u**.9-fd*(.3+u)*np.cos(v*folds*pi)+wrap*abs(v)**2.5*(1-u*.5)))
            rows.append(r);W.append(s.bw(('chest',1-u),('hip',u*1.),('spine',.3*np.sin(u*pi))) if wt is None else wt(u))
        return s.sheet(rows,np.array(W),col,th=.10,col2=col2,edge=edge)
    def bulk(s_,*a):pass
    def horn(s,K,w,col,k='skin',n=16,**kw):
        """끝이 둥근 뿔·촉수: K=[(점,굵기)...]"""
        K=[(np.array(p,float),r) for p,r in K];e,r=K[-1];d=nz(e-K[-2][0]);K=K+[(e+d*r*.62,r*.80),(e+d*r*.95,r*.42),(e+d*r*1.04,.02)];return s.loft([(*p,r,r,2) for p,r in K],w,col,k,n=n,pt=True,**kw)
    def pants(s,wy,to,col,off=.08,k='cloth',sm=1):
        f=np.minimum(wy-s.y,np.maximum(to-np.where(s.x>0,s.tl['L'],s.tl['R']),-9));return s.shell(np.minimum(f,(s.bodyw-.5)*2),off,col,k,sm)
    def boots(s,top,col,sole='#2a1c1c',cuff=None,trim=None,off=.13,heel=.0,bk='leather',toe=None,fat=1.,legc=None):
        """목 있는 부츠: 다리 부분은 몸 겉면, 발은 둥근 신발"""
        for x in'LR':
            a=s.j['ft'+x];ft=(s.w('ft'+x,'to'+x)>.5)&(s.y<a[1]*1.05);s.shell(np.minimum(np.minimum(s.tl[x]-top,s.side[x]),(s.y-a[1]*.62)*1.),off+.08,legc or col,bk,3);s.cov|=(s.w('ft'+x,'to'+x)>.5)&(s.y<a[1]*.9)
            d=s.j['to'+x]-a;d=np.array([d[0],0,d[2]]);d/=np.linalg.norm(d);sd=np.array([d[2],0,-d[0]]);q=s.P[ft]-a;t=q@d;c=(q@sd);t0,t1=t.min(),t.max();hw=(np.percentile(c,98)-np.percentile(c,2))/2*1.10*fat+off;cm=(np.percentile(c,98)+np.percentile(c,2))/2;L=t1-t0;H=a[1]*1.0
            pt=lambda u,y,cc=0:a*[1,0,1]+d*(t0+L*u)+sd*(cm*u+cc)+np.array([0,y,0]);wf=[s.bw('ft'+x)]*6+[s.bw(('ft'+x,.5),('to'+x,.5))]*2+[s.bw('to'+x)]*4;U=[-.09,-.06,.03,.16,.30,.45,.60,.73,.86,.97,1.05,1.075];W=[.25,.55,.78,.84,.82,.86,.98,1.04,1.0,.80,.45,.12];Ht=[.35,.62,.95,1.12,1.10,.92,.76,.70,.66,.54,.34,.12];G=hw*.0+H*.92
            s.loft([(*pt(u,.10+heel+h_*G*.5),w_*hw,h_*G*.5,2.5) for u,w_,h_ in zip(U,W,Ht)],np.array(wf),col,bk,side=sd,n=12,m=16)
            s.loft([(*pt(u,.06+heel*.5),w_*hw*1.09,.17+heel*.5,4) for u,w_ in zip(U,[.3,.62,.84,.9,.86,.9,1.02,1.08,1.05,.86,.52,.2])],np.array(wf),sole,'leather',side=sd,n=12,m=12)
            if toe:s.loft([(*pt(u,.10+h_*G*.5),w_*hw*1.05,h_*G*.53,2.5) for u,w_,h_ in zip([.72,.80,.88,.97,1.05,1.085],[1.05,1.05,1.0,.82,.48,.12],[.72,.71,.67,.56,.37,.12])],s.bw('to'+x),toe,'metal',side=sd,n=8,m=16)
            if cuff:
                g=np.minimum(np.minimum(s.tl[x]-top+.02,top+.16-s.tl[x]),s.side[x]);s.shell(g,off+.17,cuff,bk,4,rim=trim,rimr=.07,cover=False)
        return s
    def b_foot(s,x):return s.j['ft'+x][1]
    def lash(s,col='#2a1216',th=.05,wing=.35,y=1.0):
        for sg,x in((1,'L'),(-1,'R')):
            e=s.j['eye'+x];r=s._er;P=[]
            for u in np.linspace(-.05,1,9):
                a=pi*(1-u)*.86+.10;px=e[0]+sg*np.cos(a)*r*1.02;py=e[1]+np.sin(a)*r*.98*y+(wing*r*.35*max(0,u-.75)*4);
                d=np.array([px-e[0],py-e[1]]);z=e[2]+np.sqrt(max(r*r*1.18-(d@d),(.42*r)**2));P.append((px+sg*wing*r*.5*max(0,u-.8)*5,py,z))
            s.loft([(*p,h*s._er/.17*1.0,h*.9*s._er/.17,2) for p,h in zip(P,np.array([.2,.55,.8,1,1.05,1.1,1.1,.9,.15])*th)],s.bw('head'),col,'cloth',side=(0,1,.3),n=16,m=6)
        return s
    def gloves(s,a,col,off=.07,cuff=None,trim=None,k='leather',tip=9,cw=.22):
        for x in'LR':
            s.shell(np.minimum(s.F_arm(x,a,9),tip-0*s.y),off,col,k,0)
            if cuff:s.shell(s.F_arm(x,a-.02,a+cw),off+.17,cuff,k,4,rim=trim,cover=False)
        return s
    def belt(s,y,h,col,off=.2,trim=None,k='leather'):
        s.shell(np.minimum(np.minimum(s.y-(y-h/2),y+h/2-s.y),(s.bodyw-.5)*2),off,col,k,4,rim=trim,rimr=.06,cover=False);return s
    def front(s,y,x=0,off=0):
        """몸 앞면의 점 (x,y)"""
        m=(np.abs(s.x-x)<.45)&(np.abs(s.y-y)<.45)&(s.bodyw>.5);return np.array([x,y,s.z[m].max()+off])
    def back(s,y,x=0,off=0):
        m=(np.abs(s.x-x)<.45)&(np.abs(s.y-y)<.45)&(s.bodyw>.5);return np.array([x,y,s.z[m].min()-off])
    def dome(s,o,n,up,r,w,col,k='metal',ang=1.35,rim=None,rimr=.09,th=.12,wav=None,cut=None):
        """어깨 갑옷 같은 반구 덮개: o 중심, n 꼭대기 방향, up 앞뒤 기준, r=(폭,길이,높이)"""
        n=nz(n);a=nz(np.asarray(up,float)-n*(np.asarray(up,float)@n));b=np.cross(n,a);V=[];T=[];sg=28;mm=9;ph=np.linspace(0,2*pi,sg,endpoint=False);A=ang*(1+(wav(ph) if wav else 0*ph))
        for q,sc in((0,1.),(1,1-th)):
            for i in range(mm+1):
                for j,p in enumerate(ph):
                    t=A[j]*i/mm;V.append(np.array(o)+sc*(a*np.sin(t)*np.cos(p)*r[0]+b*np.sin(t)*np.sin(p)*r[1]+n*np.cos(t)*r[2]))
        S=(mm+1)*sg
        for i in range(mm):
            for j in range(sg):
                e=(j+1)%sg;P,Q,R_,U=i*sg+j,i*sg+e,i*sg+sg+e,i*sg+sg+j;T+=[(P,R_,Q),(P,U,R_),(S+P,S+Q,S+R_),(S+P,S+R_,S+U)]
        for j in range(sg):
            e=(j+1)%sg;P,Q=mm*sg+j,mm*sg+e;T+=[(P,S+P,Q),(Q,S+P,S+Q)]
        s.add(V,T,w,col,k)['rg']=1
        if rim:s.cord(np.array(V[mm*sg:mm*sg+sg]),w,rimr,rim,'metal',closed=True)
        return s
    def grip(s,x,out=.34):
        c,D,N,T=s.hf(x);o=c+N*out*s.gs;return (lambda a,b,q=0:o+D*a+T*b+N*q),D,T,N
    gs=1.3
    def sheet(s,rows,w,col,k='cloth',th=.07,col2=None,edge=None,er=.06):
        """점 격자(행×열) → 두께 있는 천. w: 행마다/격자마다 뼈 무게"""
        R=np.array(rows,float);n,m=R.shape[:2];V=R.reshape(-1,3);T=[]
        for i in range(n-1):
            for j in range(m-1):A=i*m+j;T+=[(A,A+m,A+m+1),(A,A+m+1,A+1)]
        T=np.array(T);N=vnorm(V,T);W=np.asarray(w,float);W=np.tile(W,(n*m,1)) if W.ndim==1 else (np.repeat(W,m,0) if len(W)==n and W.ndim==2 else W.reshape(n*m,-1))
        bd=[(0,j) for j in range(m)]+[(i,m-1) for i in range(1,n)]+[(n-1,j) for j in range(m-2,-1,-1)]+[(i,0) for i in range(n-2,0,-1)];b=np.array([i*m+j for i,j in bd]);K=n*m;b2=np.roll(b,-1);T2=np.concatenate([T,T[:,::-1]+K,np.stack([b,b2,b2+K],1)[:,::-1],np.stack([b,b2+K,b+K],1)[:,::-1]])
        c=hx(col);C=np.tile(c,(K,1))
        if col2 is not None:u=np.repeat(np.linspace(0,1,n),m)[:,None];C=C*(1-u)+hx(col2)*u
        VV=np.concatenate([V+N*th/2,V-N*th/2]);m2=2*len(T);best=[]
        for rim in(T2[m2:],T2[m2:,::-1]):
            t_=np.concatenate([T2[:m2],rim]);a,b_,d=(VV[t_[:,i]]-VV.mean(0) for i in range(3));best.append((np.einsum('ij,ij->i',a,np.cross(b_,d)).sum(),t_))
        T2=max(best,key=lambda q:q[0])[1]
        s.add(VV,T2,np.concatenate([W,W]),np.concatenate([C,C*.72]),k)['sh']=1
        if edge:q=b[m-1:];s.cord(V[q],W[q],er,edge,'metal')
        return s
    def skirt(s,y0,y1,r0,r1,a0,a1,col,w0,w1,folds=9,fd=.12,rowsn=9,cols=40,col2=None,edge=None,cz=0,zs=.8,hem=None,th=.08,pw=1.,legs=True,off=0,er=.06,k='cloth'):
        """허리에서 퍼지는 치마 조각. a0..a1 각도(0=앞, 라디안)"""
        mk=k;A=np.linspace(a0,a1,cols);rows=[];W=[]
        for i,u in enumerate(np.linspace(0,1,rowsn)):
            r=r0+(r1-r0)*u**pw;row=[];wr=[]
            for a in A:
                h=hem(a) if hem else 0;y=y0+(y1-y0)*u*(1+h);q=r*(1+fd*u*np.cos(a*folds));p=(np.sin(a)*q,y,cz+np.cos(a)*q*zs+off*u);row.append(p)
                w=w0*(1-u)+w1*u
                if legs:
                    L=np.clip(.5+p[0]/2.4,0,1);k=np.clip(u*1.1-.1,0,.8)*max(0,np.cos(a)*.35+.65);w=w0*(1-k)+k*(L*s.bw(('ulL',.6),('llL',.4 if u>.5 else 0))+(1-L)*s.bw(('ulR',.6),('llR',.4 if u>.5 else 0)))
                wr.append(w)
            rows.append(row);W.append(wr)
        if edge and a1-a0>6.2:   # 한 바퀴 도는 치마: 테두리는 아랫단에만
            s.sheet(rows,np.array(W),col,mk,th=th,col2=col2);return s.cord(rows[-1][:-1],np.array(W[-1][:-1]),er,edge,'metal',closed=True,n=cols*2)
        return s.sheet(rows,np.array(W),col,mk,th=th,col2=col2,edge=edge,er=er)
    def yab(s,o,X,Yv,sz,w,col='#ffc93a',k='metal',tips='#fff3b0'):
        """Y자 항체"""
        X=nz(X);Yv=nz(Yv);o=np.array(o,float);Z=np.cross(X,Yv);p=lambda a,b:o+(X*a+Yv*b)*sz
        for sg in(-1,1):
            s.loft([(*p(sg*.07,-1.),.10*sz,.10*sz,3),(*p(sg*.07,-.05),.10*sz,.10*sz,3),(*p(sg*.12,.12),.10*sz,.11*sz,3),(*p(sg*.72,.86),.11*sz,.11*sz,3)],w,col,k,side=Z,n=8,m=8)
            s.loft([(*p(sg*.36,.12),.07*sz,.09*sz,3),(*p(sg*.90,.72),.08*sz,.10*sz,3)],w,col,k,side=Z,n=4,m=8)
            s.ball(p(sg*.80,.92),.15*sz,w,tips,'glow',10,6);s.ball(p(sg*.98,.75),.11*sz,w,tips,'glow',10,6)
        s.ball(p(0,0),.17*sz,w,col,k,10,6);return s
