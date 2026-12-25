#version 300 es
// 생물의 번제 — 구역 방 바닥·벽 (높이 지형 → 빛 → 도트). 바닥은 타일과 1:1, 높이는 화면 위쪽으로 기울어 보임
precision highp float;precision highp int;uniform vec2 R;uniform float Z,Seed;out vec4 o;
#define W 19.
#define HH 11.
const float K=.62;
float h1(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
vec2 h2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
float n(vec2 p){return n3(vec3(p,Seed*3.7));}
float fb(vec2 p){return n(p)*.5+n(p*2.03+3.)*.27+n(p*4.1+7.)*.17;}
// 보로노이: x 가장 가까운 거리, y 경계까지, zw 세포 번호
vec4 vor(vec2 p){vec2 g=floor(p),f=p-g,mg,mr;float d=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 b=vec2(i,j),r=b+.12+.76*h2(g+b+Seed*17.)-f;float e=dot(r,r);if(e<d){d=e;mr=r;mg=b;}}float m=9.;for(int j=-2;j<3;j++)for(int i=-2;i<3;i++){vec2 b=mg+vec2(i,j),r=b+.12+.76*h2(g+b+Seed*17.)-f;if(dot(mr-r,mr-r)>1e-4)m=min(m,dot(.5*(mr+r),normalize(r-mr)));}return vec4(sqrt(d),m,g+mg);}
vec2 wp(vec2 p,float s,float a){return p+a*(vec2(n(p*s+11.),n(p*s+31.))-.5);}
float ridge(vec2 p){return 1.-abs(2.*n(p)-1.);}
// 재질 값: x 높이, y 색 섞기, z 특수(상처·산·핵·혈관), w 빛남
vec4 flr(vec2 p){float h=0.,c=.5,s=0.,g=0.;
 if(Z<1.5){vec4 v=vor(wp(p,1.4,.35)*1.05);h=.10*smoothstep(0.,.24,v.y)+.05*smoothstep(.34,.0,v.x);c=.30+.5*h2(v.zw).x*smoothstep(0.,.1,v.y);s=smoothstep(.20,.14,v.x)*.45;float w=smoothstep(.60,.70,fb(p*.42+5.));h=mix(h,-.06+.09*fb(p*2.4),w);c=mix(c,.0,w);s=mix(s,1.7,w);}
 else if(Z<2.5){vec2 q=wp(p,.7,.6);vec4 v=vor(q*vec2(.55,1.5));h=.11*smoothstep(0.,.28,v.y);c=.2+.5*h2(v.zw).x;s=smoothstep(.17,.11,v.x)*.6;vec4 r=vor(p*.62+9.);if(h2(r.zw+3.).x> 2.){float d=r.x/.62;float k=smoothstep(.46,.36,d);float t=.16*smoothstep(.47,.38,d)*(1.-.62*smoothstep(.30,.0,d));if(k>.01){h=max(h*(1.-k),t*.7+.05*k);s=mix(s,1.55,k);c=mix(c,.55,k);}}}
 else if(Z<3.5){vec2 q=wp(p,.6,1.6);float r=ridge(q*.62);h=.30*r*r;c=.15+.6*r;vec4 v=vor(p*2.7);float pit=smoothstep(.25,.08,v.x)*step(.45,h2(v.zw).y);h-=.09*pit;c-=.35*pit;float a=smoothstep(.40,.30,r+.35*(fb(p*.5)-.45))*smoothstep(.50,.56,fb(p*.33+2.));h=mix(h,.03,a);s=1.75*a;g=a*.10;}
 else if(Z<4.5){vec4 v=vor(wp(p,1.,.25)*.88);h=.26*sqrt(max(0.,1.-pow(1.-min(v.y/.40,1.),2.)));c=.25+.55*h2(v.zw).x;float cap=smoothstep(.10,.04,v.y);s=cap;h+=cap*.05;c-=.2*cap;}
 else if(Z<5.5){vec2 q=wp(p,.8,1.);float a=ridge(q*.55),b=ridge(q*.75+13.),m=max(smoothstep(.86,.97,a),smoothstep(.88,.97,b));h=.20*m+.09*fb(p*2.6);c=.18+.5*m;vec4 v=vor(p*.42+3.);float d=v.x/.42;if(h2(v.zw).x>.55){float k=smoothstep(.40,.26,d);h=max(h,.26*k);c=mix(c,.7,k);s=smoothstep(.17,.09,d)*1.6;g=.22*smoothstep(.17,.08,d)+.10*exp(-d*3.);}}
 else {vec2 q=wp(p,.7,1.3);float best=0.;for(int i=0;i<3;i++){float fi=float(i);float a=ridge(q*(.52+.13*fi)+fi*17.);float m=smoothstep(.80,.97,a);float al=n(q*3.4+fi*9.);float bd=smoothstep(.38,.62,al);float t=m*(.10+.18*bd);if(t>best){best=t;c=.22+.45*bd;}}h=best*.6+.05*fb(p*2.);if(best<.02)c=.08+.2*fb(p*1.6);s=0.;}
 return vec4(h,clamp(c,0.,1.),s,g);}
float M;vec4 F;
float hgt(vec2 p){F=flr(p);float h=F.x*.75;M=0.;
 float wob=.13*(n(p*1.1+40.)-.5)+.10*(n(p*2.7)-.5);
 float l=p.x-1.,r=W-1.-p.x,t=p.y-1.,b=HH-1.+.30-p.y;     // 아래 벽은 화면에서 y=160에 걸리게 조금 내림
 float e=min(min(l,r),t)+wob;float w=smoothstep(.10,-.30,e);float bump=.16*fb(p*2.6)+.10*n(p*6.);
 float hw=(t<min(l,r)?1.62:1.15)+bump*1.4;h=mix(h,hw,w);if(w>.12)M=1.;
 float e2=b+wob*.6;float w2=smoothstep(.08,-.22,e2);h=mix(h,max(h,.50+bump),w2);if(w2>.12)M=1.;
 return h;}
vec3 mt(vec3 a,vec3 b,float t){return mix(a,b,clamp(t,0.,1.));}
void main(){vec2 s=vec2(gl_FragCoord.x/R.x*W,(1.-gl_FragCoord.y/R.y)*HH);
 float z=2.2,dz=.05,lz=z;vec2 p;for(int i=0;i<46;i++){p=vec2(s.x,s.y+K*z);if(hgt(p)>z)break;lz=z;z-=dz;}
 float a=z,b=lz;for(int i=0;i<7;i++){float m=(a+b)*.5;if(hgt(vec2(s.x,s.y+K*m))>m)a=m;else b=m;}z=a;p=vec2(s.x,s.y+K*z);
 float h=hgt(p);float mm=M;vec4 f=F;float e=.035;vec3 nn=normalize(vec3(hgt(p-vec2(e,0))-hgt(p+vec2(e,0)),hgt(p-vec2(0,e))-hgt(p+vec2(0,e)),2.*e));
 vec3 A,B,Cc,Wa,Wb,G=vec3(0);
 if(Z<1.5){A=vec3(.50,.27,.20);B=vec3(.80,.55,.42);Cc=vec3(.55,.10,.10);Wa=vec3(.50,.17,.15);Wb=vec3(.93,.62,.50);}
 else if(Z<2.5){A=vec3(.34,.05,.08);B=vec3(.58,.13,.16);Cc=vec3(.80,.14,.15);Wa=vec3(.36,.04,.08);Wb=vec3(.80,.24,.28);}
 else if(Z<3.5){A=vec3(.29,.24,.08);B=vec3(.62,.50,.24);Cc=vec3(.50,.68,.10);Wa=vec3(.32,.22,.07);Wb=vec3(.76,.62,.30);G=vec3(.55,.85,.08);}
 else if(Z<4.5){A=vec3(.50,.42,.52);B=vec3(.74,.64,.70);Cc=vec3(.70,.14,.20);Wa=vec3(.50,.28,.38);Wb=vec3(.88,.70,.76);}
 else if(Z<5.5){A=vec3(.12,.10,.28);B=vec3(.38,.31,.66);Cc=vec3(.55,.90,1.);Wa=vec3(.18,.13,.40);Wb=vec3(.52,.42,.82);G=vec3(.35,.80,1.);}
 else {A=vec3(.24,.14,.10);B=vec3(.76,.53,.22);Cc=vec3(.9,.7,.3);Wa=vec3(.38,.20,.10);Wb=vec3(.88,.64,.28);}
 vec3 c;float ks=.55,gl=38.,em=0.;
 if(mm<.5){c=mt(A,B,f.y+.25*(fb(p*5.)-.45));float sp=f.z;if(sp>1.){c=mix(c,Cc*(.7+.5*n(p*4.)),min(sp-1.,1.));ks=1.5;gl=60.;}else c=mix(c,Z<1.5?vec3(.42,.16,.16):Z<2.5?vec3(.22,.02,.06):Cc,sp*.75);em=f.w;}
 else{float q=fb(p*2.2+z*1.5);c=mt(Wa,Wb,q*1.5-.25);float st=.5+.5*sin(z*11.+5.*n(p*1.3));if(p.y<1.7&&z<1.5)c=mix(c,Wa*1.15,st*.55);float v=abs(n3(vec3(p*1.25,z*1.25+Seed))-.5);vec3 vc=Z<4.5&&Z>3.5||Z<1.5?vec3(.62,.06,.09):Z<2.5?vec3(.95,.42,.42):Z<3.5?vec3(.62,.24,.10):Z<5.5?vec3(.40,.85,1.):vec3(1.,.90,.55);float vv=smoothstep(.040,.012,v);c=mix(c,vc,vv*.75);if(Z>4.5&&Z<5.5)em=vv*.5;ks=.9;}
 c=pow(c,vec3(1.75));
 vec3 L=normalize(vec3(-.50,-.42,.92));float sh=1.;for(int i=1;i<22;i++){float t=float(i)*.085;float d=hgt(p+L.xy*t)-(z+L.z*t);sh=min(sh,1.-smoothstep(-.02,.10,d));}
 float ao=0.;for(int i=0;i<8;i++){float g=float(i)*.785;vec2 k=vec2(cos(g),sin(g));ao+=max(0.,hgt(p+k*.16)-h-.02)*1.2+max(0.,hgt(p+k*.5)-h-.05)*.55;}ao=exp(-ao*.42);
 float df=max(dot(nn,L),0.)*sh;vec3 V=normalize(vec3(0,K,1.));vec3 nb=normalize(nn+.18*(vec3(n(p*11.),n(p*11.+5.),n(p*11.+9.))-.5));float sq=pow(max(dot(nb,normalize(L+V)),0.),gl)*sh;
 vec3 col=c*(vec3(1.60,1.36,1.12)*df+vec3(.26,.24,.38)*ao)+sq*ks*vec3(1.,.93,.85)*.30*(mm<.5?.7:1.);
 col+=c*c*.25*ao;col+=G*em*.55;
 float vg=length((s-vec2(9.5,5.5))/vec2(11.,7.4));col*=mix(1.04,.52,smoothstep(.45,1.1,vg));
 if(mm<.5){float lm=dot(col,vec3(.3,.55,.15));col=mix(vec3(lm),col,.86);float T=Z<1.5?.34:Z<2.5?.42:Z<3.5?.42:Z<4.5?.25:Z<5.5?.50:.40;col*=T;}else col+=c*vec3(1.05,.95,.95)*max(dot(nn,normalize(vec3(-.25,.85,.45))),0.)*.75*ao;                                          // 바닥은 어둡게 → 적·탄환이 잘 보임
 col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);o=vec4(pow(clamp(col,0.,1.),vec3(1./2.2)),1.);}
