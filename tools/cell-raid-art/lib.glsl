#version 300 es
// 생물의 번제 — 사실적인 도트용 조형 엔진 (거리장 → 빛 계산 → pix.py가 도트로 변환)
precision highp float;precision highp int;
uniform vec2 R,OFF;uniform vec3 C1,C2,C3,C4,GLOW;
uniform float V,CY,Yaw,Ph,Wk,Op,Bl,Gl,Sx,Sz,Lean,Var,El,Flat;out vec4 o;
#define TAU 6.2831853
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float hh(float n){return fract(sin(n*127.1+3.7)*43758.5453);}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return n3(p)*.5+n3(p*2.03+3.)*.27+n3(p*4.1+7.)*.17;}
float sm(float a,float b,float k){float h=clamp(.5+.5*(b-a)/k,0.,1.);return mix(b,a,h)-k*h*(1.-h);}
mat2 rt(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sp(vec3 p,vec3 c,float r){return length(p-c)-r;}
float el(vec3 p,vec3 c,vec3 r){p-=c;float a=length(p/r),b=length(p/(r*r));return a<1e-3?-min(r.x,min(r.y,r.z)):a*(a-1.)/b;}
float cp(vec3 p,vec3 a,vec3 b,float r){vec3 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.))-r;}
float cn(vec3 p,vec3 a,vec3 b,float r0,float r1){vec3 q=p-a,d=b-a;float h=clamp(dot(q,d)/dot(d,d),0.,1.);return (length(q-d*h)-mix(r0,r1,h))*.9;}
float bx(vec3 p,vec3 c,vec3 b,float r){vec3 q=abs(p-c)-b+r;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-r;}
float tor(vec3 p,vec3 c,float a,float b){p-=c;return length(vec2(length(p.xy)-a,p.z))-b;}   // 바닥에 누운 고리
float torS(vec3 p,float a,float b,float z){p.z-=z;return length(vec2(length(p.xy)-a,p.z))-b;}
float torY(vec3 p,vec3 c,float a,float b){p-=c;return length(vec2(length(p.xz)-a,p.y))-b;}  // 정면을 보는 고리
float ico(vec3 p,float r){const float g=.8506508,s=.5257311,k=.57735;p=abs(p);float d=dot(p,vec3(k));d=max(d,dot(p,vec3(0.,.3568221,.9341724)));d=max(d,dot(p,vec3(.9341724,0.,.3568221)));d=max(d,dot(p,vec3(.3568221,.9341724,0.)));return d-r;}
vec3 fib(int i,float n){float z=1.-(float(i)+.5)*2./n,a=float(i)*2.39996,r=sqrt(1.-z*z);return vec3(cos(a)*r,sin(a)*r,z);}
float D;int M;vec3 EC,ED;
void U(float e,int m){if(e<D){D=e;M=m;}}
void S(float e,float k){D=sm(D,e,k);}
void S2(float e,float k,int m){if(e<D)M=m;D=sm(D,e,k);}
float wk(float a){return sin(TAU*(Ph+a))*Wk;}
float wb(float a){return sin(TAU*(Ph+a));}
// 작고 반짝이는 눈 (감으면 질끈)
void eyes(vec3 p,vec3 c,float s,float r){vec3 q=p-c;q.x=abs(q.x)-s;if(length(q)>r*3.5)return;
 if(Bl>.5){U(min(cp(q,vec3(r*.9,0,r*.7),vec3(-r*.7,-r*.25,0),r*.3),cp(q,vec3(r*.9,0,-r*.7),vec3(-r*.7,-r*.25,0),r*.3)),9);}
 else U(el(q,vec3(0),vec3(r*.9,r*.8,r*1.18)),Gl>.5?10:9);}
void brow(vec3 p,vec3 c,float s,float r){vec3 q=p-c;q.x=abs(q.x)-s;if(length(q)>r*5.||Bl>.5)return;S(cp(q,vec3(-r*1.1,-r*.45,r*.75),vec3(r*1.3,-r*.1,r*1.7),r*.5),.06);}
// 흰자·홍채가 있는 큰 눈 (l = 보는 방향)
void ball(vec3 p,vec3 c,float r,vec3 l){float e=sp(p,c,r);if(e>r*2.)return;S(torY(p,c+vec3(0,-r*.15,0),r*.98,r*.17),.1);if(Bl>.5){S(sp(p,c,r*1.08),.05);U(cp(p,c+vec3(-r*.8,-r*.75,0),c+vec3(r*.8,-r*.75,0),r*.1),9);return;}
 if(e<D){D=e;M=5;EC=c;ED=normalize(l);}}
// 이빨 난 입 (Op = 벌린 정도)
void maw(vec3 p,vec3 c,float w,float h){vec3 q=p-c;if(length(q)>w*2.6)return;h*=.35+.75*Op;vec3 k=vec3(q.x,q.y*.8,q.z*w/h);float m=(length(k)-w)*min(1.,h/w);if(-m>D){D=-m;M=7;}
 float a=w*1.03;vec2 z=vec2(length(vec2(q.x,q.z*w/h))-a,0.);float li=length(vec2(z.x*min(1.,h/w+.25),q.y+w*.12))-w*.13;S2(li,w*.12,2);
 float n=5.,x=clamp(floor(q.x/w*n+.5),-n+1.,n-1.),zz=h*sqrt(max(0.,1.-x*x/(n*n)));float tl=min(h*.8,w*.42)*(.7+.5*hh(x+c.x*3.));vec3 t=vec3(q.x-x*w/n,q.y+w*.14,abs(q.z));float th=clamp((zz-t.z)/tl,0.,1.);U((length(vec3(t.xy,t.z-clamp(t.z,zz-tl,zz)))-w*.105*(1.-th*.8))*.8,6);}
// 막대균 몸 (x축, cv = 휘어짐)
float rod(vec3 p,vec3 c,float L,float r,float cv){vec3 q=p-c;q.y+=cv*(q.x*q.x-L*L*.4);float x=clamp(q.x,-L,L);return (length(q-vec3(x,0,0))-r)*.85;}
// 물결치는 편모: a에서 dir 쪽으로
float fla(vec3 p,vec3 a,vec3 d,float L,float r,float am,float ph){vec3 q=p-a;float t=clamp(dot(q,d),0.,L);vec3 s=normalize(cross(d,vec3(0,0,1)));float w=sin(t*5.-TAU*(Ph+ph))*am*min(1.,t*1.6);return (length(q-d*t-s*w-vec3(0,0,w*.3))-r*(1.2-.7*t/L))*.6;}
float dna(vec3 p,float L,float a,float r){float t=clamp(p.z,-L,L);float g=t*4.2+TAU*Ph*.5;vec2 k=vec2(cos(g),sin(g))*a;return min(length(p-vec3(k,t)),length(p-vec3(-k,t)))*.6-r*.6;}
//@BODY
float map(vec3 p){p.x-=Lean*p.z;p.xy/=Sx;p.z/=Sz;p.xy=rt(Yaw)*p.xy;D=1e3;M=0;body(p);return D*min(Sx,Sz);}
vec3 nor(vec3 p){float e=V/R.y*1.1;vec2 k=vec2(1,-1);return normalize(k.xyy*map(p+k.xyy*e)+k.yyx*map(p+k.yyx*e)+k.yxy*map(p+k.yxy*e)+k.xxx*map(p+k.xxx*e));}
void main(){vec2 u=((gl_FragCoord.xy-OFF)/R*2.-1.)*vec2(R.x/R.y,1.)*V;float ce=cos(El),se=sin(El);vec3 f=vec3(0,ce,-se),up=vec3(0,se,ce);vec3 ro=vec3(u.x,0,0)+up*(u.y+CY)-f*4.*V;
 float t=0.,d;bool hit=false;for(int i=0;i<110;i++){d=map(ro+f*t);if(d<.0025*V){hit=true;break;}t+=d*.85;if(t>8.*V)break;}
 if(!hit){o=vec4(0);return;}
 vec3 p=ro+f*t;map(p);int m=M;vec3 ec=EC,ed=ED;vec3 n=nor(p),v=-f;
 vec3 q=p;q.x-=Lean*q.z;q.xy/=Sx;q.z/=Sz;q.xy=rt(Yaw)*q.xy;float nn=fb(q*3.2);
 vec3 c=vec3(.5),em=vec3(0);float gl=40.,ks=.6,ss=.35;vec3 sc=C2;
 if(m==1){c=mix(C1,C2,clamp(nn*1.5-.12,0.,1.));ks=.75;gl=44.;ss=.45;}
 else if(m==2){c=mix(C3*.72,C3*1.12,nn*1.2);ks=.7;sc=C3;}
 else if(m==3){c=mix(C4*.8,min(C4*1.2,1.),nn);ks=1.2;gl=70.;ss=.5;sc=C4;}
 else if(m==4){c=mix(C1*.7,C1,nn);ks=.3;ss=.1;}
 else if(m==5){vec3 k=normalize(q-ec);float a=acos(clamp(dot(k,ed),-1.,1.));c=vec3(.90,.85,.72);c=mix(c,vec3(.75,.14,.12),smoothstep(.05,.0,abs(n3(k*3.4+ec)-.5))*.65);c=mix(c,C4,smoothstep(.66,.6,a));c=mix(c,C4*.25,smoothstep(.07,.0,abs(a-.62)));c=mix(c,vec3(.02),smoothstep(.36,.3,a));ks=2.;gl=110.;ss=.1;if(Gl>.5)em=GLOW*smoothstep(.66,.6,a)*.8;}
 else if(m==6){c=mix(vec3(.93,.88,.72),vec3(.66,.48,.28),nn);ks=.9;ss=.2;}
 else if(m==7){c=vec3(.20,.02,.035);ks=.5;ss=0.;if(Gl>.5)em=GLOW*.35;}
 else if(m==8){c=mix(vec3(.62,.40,.10),vec3(1.,.80,.30),nn);ks=2.2;gl=60.;ss=0.;}
 else if(m==9){c=vec3(.025,.015,.045);ks=2.4;gl=110.;ss=0.;}
 else if(m==10){c=GLOW;em=GLOW*.9;ks=.6;}
 else if(m==11){c=mix(vec3(.80,.86,.92),vec3(.95,.97,1.),nn);ks=1.2;ss=.7;sc=vec3(.7,.85,1.);}
 else if(m==12){c=mix(vec3(.42,.46,.52),vec3(.78,.82,.88),nn);ks=2.4;gl=50.;ss=0.;}
 else if(m==13){c=mix(vec3(.28,.14,.42),vec3(.50,.30,.66),nn);ks=.8;ss=.3;sc=vec3(.6,.3,.9);}
 paint(q,n,m,nn,c,em,ks,gl);
 c=pow(max(c,0.),vec3(1.85));
 vec3 L=normalize(vec3(-.55,.32,.9));float sh=1.,s=.06*V;for(int i=0;i<14;i++){float dd=map(p+n*.015*V+L*s);sh=min(sh,8.*dd/s);s+=clamp(dd,.05*V,.35*V);if(sh<.02||s>3.*V)break;}sh=clamp(sh,0.,1.);
 float a=0.,w=1.;for(int i=1;i<=4;i++){float g=.07*V*float(i);a+=(g-map(p+n*g))*w;w*=.7;}a=clamp(1.-1.1*a/V*1.6,0.,1.);
 float df=max(dot(n,L),0.)*sh;vec3 H=normalize(L+v);vec3 nb=normalize(n+.14*(vec3(n3(q*13.),n3(q*13.+5.),n3(q*13.+9.))-.5));float sq=pow(max(dot(nb,H),0.),gl)*sh;
 float th=clamp(map(p+L*.3)/.3,0.,1.);
 vec3 col=c*(vec3(1.95,1.68,1.38)*df+vec3(.30,.27,.44)*a*(.6+.4*n.z)+vec3(.42,.24,.24)*a*max(-n.y,0.));col+=sc*sc*c*ss*th*1.1*a;col+=ks*sq*vec3(1.,.95,.86)*.75;
 float rim=pow(1.-max(dot(n,v),0.),3.);col+=rim*mix(vec3(.45,.36,.55),C2,.4)*.4*a*(ks*.6+.3);
 if(Gl>.5)col+=c*GLOW*(.10+rim*1.5);col+=em;
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}
