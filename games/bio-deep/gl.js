/* 바이오 딥 렌더러: 물속 빛(햇빛 흡수·물그늘·탐조등·생물 발광·소나) 공용 셰이더 + 블룸·색 보정 */
(function () {
'use strict';
const D = window.DEEP, T = THREE, V2 = T.Vector2, V3 = T.Vector3, V4 = T.Vector4, G = (D.gl = {});
const U = (G.U = {uTime: {value: 0}, uCam: {value: new V3()}, uTop: {value: new V3()}, uMid: {value: new V3()}, uBot: {value: new V3()}, uDen: {value: 0.012}, uSunI: {value: 1},
  uLamp: {value: new V3()}, uLDir: {value: new V3(0, 0, 1)}, uLI: {value: 1}, uSonar: {value: new V4(0, 0, 0, -1)}, uCaus: {value: null}, uNoise: {value: null}, uStudio: {value: 0},
  uGp: {value: [0, 1, 2, 3, 4, 5].map(() => new V4(0, 0, 0, 1))}, uGc: {value: [0, 1, 2, 3, 4, 5].map(() => new V3())}});
G.COMMON = `
precision highp float;
uniform float uTime,uDen,uSunI,uLI,uStudio;uniform vec3 uCam,uTop,uMid,uBot,uLamp,uLDir;uniform vec4 uSonar;uniform sampler2D uCaus,uNoise;uniform vec4 uGp[6];uniform vec3 uGc[6];
vec3 bgc(vec3 d){float u=d.y;float a=smoothstep(-.12,1.,u),b=1.-smoothstep(-.85,.12,u);return mix(mix(uMid,uTop,a),uBot,b);}
float cone(vec3 p,out float d){vec3 l=p-uLamp;d=length(l);return smoothstep(.80,.965,dot(l/max(d,.01),uLDir));}
vec3 water(vec3 alb,vec3 n,vec3 p,vec3 emi,float gloss,float ao){
  vec3 v=uCam-p;float dist=length(v);v/=dist;
  if(uStudio>.5){float k=max(dot(n,normalize(vec3(.5,.8,.6))),0.)*.95+max(dot(n,normalize(vec3(-.8,.1,-.2))),0.)*.45+.38;float r=pow(1.-max(dot(n,v),0.),3.);vec3 h=normalize(v+normalize(vec3(.5,.8,.6)));return alb*k+emi*1.1+vec3(.25,.55,.8)*r*.45+gloss*pow(max(dot(n,h),0.),40.);}
  float dep=max(-p.y,0.);vec3 sun=exp(-dep*vec3(.030,.0150,.0125))*uSunI;
  float ca=0.;if(dep<95.){vec2 c=p.xz*.055+p.y*.02;ca=min(texture2D(uCaus,c+uTime*vec2(.012,.007)).r,texture2D(uCaus,c*1.31-uTime*vec2(.009,.013)).r);ca=ca*3.4*exp(-dep*.028);}
  float up=n.y*.5+.5;vec3 L=sun*(.20+.62*max(n.y*.86+n.x*.28+n.z*.2,0.)*(1.+ca*1.6))+mix(uBot,uMid,up)*.85+uTop*up*.25;L*=ao;
  float ld;float cn=cone(p,ld);vec3 l=normalize(uLamp-p);float at=uLI*(cn*1.+.05)/(1.+ld*ld*.0022);vec3 lc=vec3(1.,.93,.8)*exp(-ld*vec3(.022,.0075,.0065));
  float nl=max(dot(n,l),0.)*.85+.15;L+=lc*at*nl*2.6*mix(ao,1.,.4);
  vec3 h=normalize(l+v);float sp=pow(max(dot(n,h),0.),mix(12.,90.,gloss))*gloss;vec3 c=alb*L+sp*lc*at*2.2+gloss*sun*pow(max(dot(n,normalize(v+vec3(.28,.86,.2))),0.),40.)*.9;
  for(int i=0;i<6;i++){vec3 q=uGp[i].xyz-p;float r=length(q);float a=max(1.-r/uGp[i].w,0.);c+=alb*uGc[i]*a*a*(max(dot(n,q/max(r,.01)),0.)*.8+.2);}
  c+=pow(1.-max(dot(n,v),0.),4.)*(uTop*.35+uMid*.5)*ao;
  float fg=1.-exp(-pow(dist*uDen,1.25));vec3 b=bgc(-v);
  c=mix(c,b,fg);c+=emi*exp(-dist*uDen*.62);
  if(uSonar.w>0.){float r=distance(p,uSonar.xyz)-uSonar.w;float band=exp(-abs(r)*.55)+(r<0.?exp(r*.055)*.34:0.);float ln=smoothstep(.86,1.,abs(fract(p.y*.22+dist*.0)-.5)*2.);float e=pow(1.-abs(dot(n,v)),1.5);c+=vec3(.12,.85,1.)*band*(ln*.55+e*.5+.10)*smoothstep(170.,60.,uSonar.w)*(1.-.6*fg);}
  return c;}
`;
const share = (extra) => Object.assign({}, U, extra || {});
/* 생물·소품 재질. o: {trans, anim:{ax,k,f,a,pulse}, tex(바위 결), sway, side} */
G.mat = (o = {}) => {
  const an = o.anim || {ax: [0, 0, 0], k: [0, 0, 0], f: 0, a: 0};
  return new T.ShaderMaterial({uniforms: share({uAx: {value: new V3(...an.ax)}, uK: {value: new V3(...an.k)}, uAn: {value: new V4(an.f, an.a, an.pulse || 0, an.base || 0)}, uGloss: {value: o.gloss == null ? 0.35 : o.gloss}, uGlow: {value: o.glow == null ? 1 : o.glow}, uFl: {value: 0}, uFill: {value: o.fill || 0}}),
    transparent: !!o.trans, depthWrite: !o.trans, side: T.DoubleSide, blending: o.add ? T.AdditiveBlending : T.NormalBlending,
    vertexShader: `attribute vec3 col;attribute vec3 aux;
#ifdef USE_INSTANCING
attribute vec4 iA;
#endif
uniform float uTime;uniform vec3 uAx,uK;uniform vec4 uAn;uniform float uFl;varying vec3 vN,vP,vC,vO;varying vec3 vA;
void main(){vec3 p=position,n=normal;float ph=0.,sp=1.;vec3 tint=vec3(1.);vA=vec3(aux.x,aux.z,1.);
#ifdef USE_INSTANCING
ph=iA.x;sp=iA.w;tint=vec3(1.+iA.y,1.,1.-iA.y);vA.z=iA.z;
#endif
vO=p;float t=uTime*uAn.x*sp+ph*6.283;float w=aux.y;
p+=uAx*uAn.y*w*sin(t-dot(vec3(abs(p.x),p.y,p.z),uK));
float pu=sin(t);p.xz*=1.+uAn.z*pu*(1.-w)*clamp(1.-p.y*1.2,.2,1.4);p.y+=uAn.z*.35*cos(t)*(w-.5);
${o.sway ? 'vec3 wp0=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;float hh=max(p.y,0.);float sw=sin(uTime*.9+wp0.x*.12+wp0.z*.15+hh*.35)*.6+sin(uTime*1.7+wp0.x*.3+hh*.6)*.25;p.x+=sw*w*' + o.sway.toFixed(3) + '*hh;p.z+=sw*w*' + (o.sway * 0.6).toFixed(3) + '*hh*.7;' : ''}
vec4 q=vec4(p,1.);
#ifdef USE_INSTANCING
q=instanceMatrix*q;n=mat3(instanceMatrix)*n;
#endif
q=modelMatrix*q;vP=q.xyz;vN=mat3(modelMatrix)*n;vC=col*tint;gl_Position=projectionMatrix*viewMatrix*q;}`,
    fragmentShader: G.COMMON + `varying vec3 vN,vP,vC,vO;varying vec3 vA;uniform float uGloss,uGlow,uFl,uFill;
void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 a=vC;float ao=1.;
${o.tex ? 'vec3 w=abs(n);w/=w.x+w.y+w.z;float t1=texture2D(uNoise,vP.zy*.11).r*w.x+texture2D(uNoise,vP.xz*.11).r*w.y+texture2D(uNoise,vP.xy*.11).r*w.z;float t2=texture2D(uNoise,vP.zy*.43).g*w.x+texture2D(uNoise,vP.xz*.43).g*w.y+texture2D(uNoise,vP.xy*.43).g*w.z;a*=.55+t1*.6+t2*.45;ao=.6+.4*t2;n=normalize(n+(vec3(t2,t1,t2)-.5)*.5);' : ''}
vec3 v=normalize(uCam-vP);vec3 e=vC*vA.x*uGlow*vA.z*3.2+vec3(1.,.35,.2)*uFl;
vec3 c=water(a,n,vP,e+a*uFill*(.55+.45*n.y),uGloss,ao);
${o.trans ? 'float f=pow(1.-abs(dot(n,v)),1.6);float al=clamp(mix(vA.y,1.,f)+vA.x*.6,0.,1.);c+=vC*f*.35*(uMid+uTop*.4+vec3(.05))+vC*f*uLI*.03;gl_FragColor=vec4(c,al);' : 'gl_FragColor=vec4(c,1.);'}}`});
};
/* 땅 */
G.ground = () => new T.ShaderMaterial({uniforms: share(), vertexShader: 'attribute vec3 col;varying vec3 vN,vP,vC;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;vN=normal;vC=col;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',
  fragmentShader: G.COMMON + `varying vec3 vN,vP,vC;
void main(){vec3 n=normalize(vN);vec3 w=pow(abs(n),vec3(3.));w/=w.x+w.y+w.z;
vec3 ta=texture2D(uNoise,vP.xz*.035).rgb*w.y+texture2D(uNoise,vP.zy*.035).rgb*w.x+texture2D(uNoise,vP.xy*.035).rgb*w.z;vec3 tl=texture2D(uNoise,vP.xz*.0083).brg*w.y+texture2D(uNoise,vP.zy*.0091+.3).brg*w.x+texture2D(uNoise,vP.xy*.0087+.6).brg*w.z;ta=mix(ta,tl,.55);
vec3 tb=texture2D(uNoise,vP.xz*.19).rgb*w.y+texture2D(uNoise,vP.zy*.19).rgb*w.x+texture2D(uNoise,vP.xy*.19).rgb*w.z;
tb=mix(vec3(.5),tb,smoothstep(75.,22.,distance(vP,uCam)));float sl=smoothstep(.62,.86,n.y+(ta.g-.5)*.35);float dep=-vP.y;
vec3 sand=mix(vec3(.80,.66,.44),vec3(.34,.34,.36),smoothstep(60.,150.,dep));sand=mix(sand,vec3(.26,.22,.21),smoothstep(260.,420.,dep));
float rip=sin(vP.x*1.1+vP.z*2.1+ta.r*9.)*.5+.5;sand*=.82+.22*rip*smoothstep(130.,20.,dep)+.3*(tb.r-.5);
float st=sin(vP.y*.9+ta.r*7.+vP.x*.05)*.5+.5;vec3 rock=mix(vec3(.23,.20,.20),vec3(.40,.34,.29),st*.6+tb.g*.4);rock=mix(rock,rock*vec3(.62,.72,.95),smoothstep(90.,230.,dep));rock*=.6+tb.r*.8;
vec3 a=mix(rock,sand,sl);a=mix(a,vec3(.42,.16,.30)*(.6+tb.b),smoothstep(.56,.72,ta.b)*(1.-smoothstep(40.,95.,dep))*.75);a=mix(a,vec3(.18,.32,.12)*(.7+tb.g*.8),smoothstep(.55,.7,ta.r)*(1.-smoothstep(30.,85.,dep))*.6);
a=mix(a,vC*(.5+tb.r),clamp(length(vC)*1.2,0.,1.)*smoothstep(.35,.62,ta.g));
n=normalize(n+vec3(tb.r-.5,0.,tb.g-.5)*mix(1.5,.5,sl)+vec3(cos(vP.x*1.1+vP.z*2.1+ta.r*9.)*.12*sl*smoothstep(130.,20.,dep),0.,0.));
gl_FragColor=vec4(water(a,n,vP,vC*0.,.12,.55+.45*tb.g),1.);}`});
const tileNoise = () => { // 이음매 없는 잡음 (r 큰 덩어리, g 중간, b 다른 덩어리)
  const N = 256, d = new Uint8Array(N * N * 4), mk = (s, seed) => { const a = new Float32Array(s * s); let r = seed; for (let i = 0; i < a.length; i++) { r = (r * 16807) % 2147483647; a[i] = r / 2147483647; } return (x, y) => { x *= s; y *= s; const xi = Math.floor(x), yi = Math.floor(y); let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); const g = (i, j) => a[((j % s + s) % s) * s + ((i % s + s) % s)]; return (g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy; }; };
  const L = [[4, 8, 16, 32, 64], [12, 24, 48, 96, 128], [5, 10, 20, 40, 80]].map((o, k) => o.map((s, i) => mk(s, 77 + k * 91 + i * 13)));
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) for (let k = 0; k < 3; k++) { let v = 0, a = 0.5; for (const f of L[k]) { v += f(x / N, y / N) * a; a *= 0.55; } d[(y * N + x) * 4 + k] = Math.min(255, Math.max(0, (v / 1.06 - 0.5) * 1.55 + 0.5) * 255); d[(y * N + x) * 4 + 3] = 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
const caustic = () => { const N = 256, P = [], d = new Uint8Array(N * N * 4); let r = 9; const rn = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) P.push([rn(), rn()]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let a = 9, b = 9; for (const p of P) { let dx = Math.abs(x / N - p[0]), dy = Math.abs(y / N - p[1]); if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy; const q = Math.sqrt(dx * dx + dy * dy); if (q < a) { b = a; a = q; } else if (q < b) b = q; } const v = Math.pow(Math.max(0, 1 - (b - a) * 14), 2.4), i = (y * N + x) * 4; d[i] = d[i + 1] = d[i + 2] = v * 255; d[i + 3] = 255; }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
/* 수심별 물색: [y, 위, 가운데, 아래, 안개, 햇빛] */
const lin = (h) => { const c = new T.Color(h).convertSRGBToLinear(); return new V3(c.r, c.g, c.b); }; G.lin = lin;
const TONE = [[0, '#8becf8', '#22a3cb', '#0a5688', 0.0105, 1.25], [-35, '#62d6f2', '#1586b6', '#064070', 0.0115, 1.2], [-75, '#3fb4df', '#0f6aa3', '#042b5a', 0.013, 1.15], [-120, '#1c77b4', '#0a437c', '#021536', 0.0145, 1.1], [-190, '#0d3f78', '#06214a', '#010a1e', 0.016, 1], [-250, '#061a3c', '#030d22', '#01040d', 0.018, 1], [-330, '#04091c', '#050716', '#030309', 0.0185, 1], [-420, '#050617', '#06051a', '#040210', 0.019, 1], [-640, '#070420', '#0a0626', '#0a0318', 0.0175, 1]].map((k) => [k[0], lin(k[1]), lin(k[2]), lin(k[3]), k[4], k[5]]);
G.warm = 0;
G.tone = (y) => { let i = 1; while (i < TONE.length - 1 && y < TONE[i][0]) i++; const a = TONE[i - 1], b = TONE[i], k = Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))); U.uTop.value.lerpVectors(a[1], b[1], k); U.uMid.value.lerpVectors(a[2], b[2], k); U.uBot.value.lerpVectors(a[3], b[3], k); U.uDen.value = a[4] + (b[4] - a[4]) * k; U.uSunI.value = a[5] + (b[5] - a[5]) * k; if (G.warm > 0) { const w = G.warm; U.uMid.value.x += 0.030 * w; U.uMid.value.y += 0.007 * w; U.uBot.value.x += 0.055 * w; U.uBot.value.y += 0.012 * w; } };
const FS = 'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}';
G.init = (cv) => {
  const r = (G.r = new T.WebGLRenderer({canvas: cv, antialias: false, alpha: false, powerPreference: 'high-performance'})); r.outputEncoding = T.LinearEncoding; r.toneMapping = T.NoToneMapping; r.autoClear = true; r.setClearColor(0, 1);
  const g2 = r.capabilities.isWebGL2, ext = g2 && r.getContext().getExtension('EXT_color_buffer_float') || g2 && r.getContext().getExtension('EXT_color_buffer_half_float'); G.hdr = !!ext; G.q = 1;
  U.uNoise.value = tileNoise(); U.uCaus.value = caustic(); G.s = new T.Scene(); G.cam = new T.PerspectiveCamera(62, 1, 0.3, 420);
  const type = ext ? T.HalfFloatType : T.UnsignedByteType, o = {type, format: T.RGBAFormat, minFilter: T.LinearFilter, magFilter: T.LinearFilter, stencilBuffer: false};
  const RT = (ms) => (ms && g2 && T.WebGLMultisampleRenderTarget ? Object.assign(new T.WebGLMultisampleRenderTarget(4, 4, o), {samples: 4}) : new T.WebGLRenderTarget(4, 4, o));
  G.rt = RT(!(window.BioDevice && BioDevice.lowPower)); G.b = [0, 1, 2, 3].map(() => { const a = RT(), b = RT(); a.depthBuffer = b.depthBuffer = false; return [a, b]; });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.Camera(); q.frustumCulled = false; qs.add(q); const pm = (u, f) => new T.ShaderMaterial({uniforms: u, vertexShader: FS, fragmentShader: 'precision highp float;varying vec2 vU;' + f, depthTest: false, depthWrite: false});
  const mB = pm({t: {value: null}, px: {value: new V2()}, th: {value: 0}}, 'uniform sampler2D t;uniform vec2 px;uniform float th;void main(){vec3 c=texture2D(t,vU+px*vec2(-1.,-1.)).rgb+texture2D(t,vU+px*vec2(1.,-1.)).rgb+texture2D(t,vU+px*vec2(-1.,1.)).rgb+texture2D(t,vU+px).rgb;c*=.25;if(th>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(th,th+.9,l);}gl_FragColor=vec4(c,1.);}');
  const mG = pm({t: {value: null}, px: {value: new V2()}}, 'uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,vU).rgb*.227;c+=(texture2D(t,vU+px*1.385).rgb+texture2D(t,vU-px*1.385).rgb)*.316;c+=(texture2D(t,vU+px*3.23).rgb+texture2D(t,vU-px*3.23).rgb)*.0705;gl_FragColor=vec4(c,1.);}');
  const mC = (G.comp = pm({t: {value: null}, b0: {value: null}, b1: {value: null}, b2: {value: null}, b3: {value: null}, uT: U.uTime, hurt: {value: 0}, dark: {value: 0}, asp: {value: 1}, press: {value: 0}, ex: {value: 1}, sun: {value: new V4(0.5, 1.2, 0, 0)}}, `uniform sampler2D t,b0,b1,b2,b3;uniform float uT,hurt,dark,asp,press,ex;uniform vec4 sun;
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 c=vU-.5;float r2=dot(c*vec2(asp,1.)/max(asp,1.),c*vec2(asp,1.)/max(asp,1.));vec2 u=vU+vec2(sin(vU.y*13.+uT*1.1),cos(vU.x*11.+uT*.9))*.0009;
vec2 ca=c*r2*.005*(1.+press*3.);vec3 x=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);
vec3 b=texture2D(b0,u).rgb*.5+texture2D(b1,u).rgb*.6+texture2D(b2,u).rgb*.7+texture2D(b3,u).rgb*.75;x+=b*.62;
if(sun.z>.001){vec2 d=(sun.xy-vU)/14.;vec2 s=vU;float w=1.,a=0.;for(int i=0;i<14;i++){s+=d*.8;a+=max(dot(texture2D(b0,s).rgb,vec3(.33))-.30,0.)*w;w*=.9;}x+=vec3(.45,.85,1.)*min(a,2.)*sun.z*.05;}
x*=ex;x=aces(x*1.12);x=pow(x,vec3(1./2.2));float l=dot(x,vec3(.3,.59,.11));x=mix(vec3(l),x,1.12);
x*=1.-smoothstep(.10,.52,r2)*(.55+press*.4);x=mix(x,vec3(.75,.05,.04)*(.3+l),hurt*smoothstep(.02,.3,r2));x+=(h(vU*917.+fract(uT))-.5)*.018;gl_FragColor=vec4(x*(1.-dark),1.);}`));
  G.pass = (m, t) => { q.material = m; r.setRenderTarget(t); r.render(qs, qc); };
  const sz = new V2(); let W = 0, H = 0;
  G.fit = () => { r.getDrawingBufferSize(sz); if (sz.x === W && sz.y === H) return; W = sz.x; H = sz.y; G.rt.setSize(W, H); G.b.forEach((p, i) => { const k = 4 << i; p.forEach((x) => x.setSize(Math.max(2, Math.ceil(W / k)), Math.max(2, Math.ceil(H / k)))); }); };
  G.resize = () => { const w = innerWidth, h = innerHeight; r.setPixelRatio(Math.min(devicePixelRatio || 1, G.q > 0.8 ? 2 : G.q > 0.5 ? 1.25 : G.q > 0.3 ? 1 : 0.75)); r.setSize(w, h, false); G.cam.aspect = w / h; G.cam.fov = w < h ? 74 : 60; G.cam.updateProjectionMatrix(); G.fit(); };
  G.render = () => { G.fit(); r.setRenderTarget(G.rt); r.render(G.s, G.cam); let src = G.rt; G.b.forEach((p, i) => { mB.uniforms.t.value = src.texture; mB.uniforms.px.value.set(1 / src.width, 1 / src.height); mB.uniforms.th.value = i ? 0 : 0.62; G.pass(mB, p[0]); mG.uniforms.t.value = p[0].texture; mG.uniforms.px.value.set(1 / p[0].width, 0); G.pass(mG, p[1]); mG.uniforms.t.value = p[1].texture; mG.uniforms.px.value.set(0, 1 / p[0].height); G.pass(mG, p[0]); src = p[0]; }); const u = mC.uniforms; u.t.value = G.rt.texture; G.b.forEach((p, i) => { u['b' + i].value = p[0].texture; }); u.asp.value = W / H; G.pass(mC, null); };
  G.resize(); addEventListener('resize', G.resize);
};
/* 하늘(물) 둥근 배경, 수면, 바다눈, 빛기둥, 빛망울 */
G.env = (s) => {
  const dome = new T.Mesh(new T.SphereGeometry(390, 32, 20), new T.ShaderMaterial({uniforms: share(), side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 vD;void main(){vD=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}', fragmentShader: G.COMMON + 'varying vec3 vD;void main(){vec3 d=normalize(vD);vec3 c=bgc(d);float dep=max(-uCam.y,0.);float sd=max(dot(d,normalize(vec3(.28,.92,.26))),0.);c+=vec3(.8,1.,1.)*(pow(sd,60.)*.9+pow(sd,9.)*.28)*exp(-dep*.024)*uSunI;gl_FragColor=vec4(c,1.);}'})); dome.frustumCulled = false; dome.renderOrder = -10; s.add(dome);
  const su = new T.Mesh(new T.PlaneGeometry(700, 700, 1, 1).rotateX(Math.PI / 2), new T.ShaderMaterial({uniforms: share(), side: T.DoubleSide, vertexShader: 'varying vec3 vP;void main(){vP=position+vec3(cameraPosition.x,0.,cameraPosition.z);gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}', fragmentShader: G.COMMON + `varying vec3 vP;void main(){vec3 v=normalize(vP-uCam);vec2 p=vP.xz;vec2 g=vec2(0.);g+=(texture2D(uNoise,p*.021+uTime*.011).rg-.5);g+=(texture2D(uNoise,p*.052-uTime*.017).gb-.5)*.7;g+=(texture2D(uNoise,p*.17+uTime*.03).rg-.5)*.3;vec3 n=normalize(vec3(g.x*.75,-1.,g.y*.75));float c=abs(dot(v,n));float win=smoothstep(.60,.76,c);vec3 sky=mix(vec3(.45,.85,1.),vec3(1.4,1.5,1.45),pow(max(dot(refract(v,n,1.33),normalize(vec3(.28,.92,.26))),0.),14.));float sp=pow(max(dot(v,normalize(vec3(.28+g.x*.5,.92,.26+g.y*.5))),0.),90.);vec3 col=mix(uMid*1.25+uTop*.25,sky*1.05,win)+vec3(2.6)*sp;float d=distance(vP,uCam);float f=1.-exp(-pow(d*uDen*.8,1.3));gl_FragColor=vec4(mix(col,bgc(v),f),1.);}`})); su.frustumCulled = false; su.renderOrder = -9; s.add(su); G.surf = su;
  const mk = (n, box, size, frag, extra) => { const g = new T.BufferGeometry(), p = new Float32Array(n * 3), a = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random() * box; p[i * 3 + 1] = Math.random() * box; p[i * 3 + 2] = Math.random() * box; a[i] = Math.random(); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('r', new T.BufferAttribute(a, 1)); const m = new T.Points(g, new T.ShaderMaterial({uniforms: share({uSz: {value: 1}}), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: G.COMMON + `attribute float r;uniform float uSz;varying float vA;varying vec3 vC;void main(){float B=${box.toFixed(1)};vec3 q=position;q.y-=uTime*(.25+r*.45);q.x+=sin(uTime*.3+r*40.)*.8;q.z+=cos(uTime*.24+r*30.)*.8;vec3 p=mod(q-uCam+B*.5,B)-B*.5+uCam;float d=distance(p,uCam);float ld;float c=cone(p,ld);float lm=uLI*c/(1.+ld*ld*.004)*1.5;vC=uTop*.5+uMid*.6+vec3(1.,.93,.8)*lm;${extra || ''}vA=smoothstep(B*.5,B*.25,d)*smoothstep(.6,2.5,d)*step(p.y,-.3);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);gl_PointSize=uSz*${size}*(.5+r)/max(d,.5);}`, fragmentShader: 'precision highp float;varying float vA;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;' + frag + '}'})); m.frustumCulled = false; m.renderOrder = 8; s.add(m); return m; };
  G.snow = mk(window.BioDevice && BioDevice.lowPower ? 1100 : 2400, 46, '34.', 'gl_FragColor=vec4(vC*pow(max(1.-d,0.),1.6)*vA*.75,1.);');
  G.spark = mk(150, 60, '70.', 'gl_FragColor=vec4(vC*(pow(max(1.-d,0.),3.)*1.6)*vA,1.);', 'float tw=pow(max(sin(uTime*(.6+r)+r*80.),0.),8.);vC=mix(vec3(.1,.7,1.),vec3(.2,1.,.6),step(.6,r))*tw*smoothstep(110.,230.,-p.y)*1.6;');
  // 빛기둥
  const rg = new T.PlaneGeometry(1, 1, 1, 8).translate(0, -0.5, 0), rays = new T.InstancedMesh(rg, new T.ShaderMaterial({uniforms: share(), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'attribute vec3 rr;uniform vec3 uCam;uniform float uTime;varying vec2 vU;varying float vA;void main(){vU=uv;vec2 c=(rr.xy-.5)*120.;c=mod(c-uCam.xz+60.,120.)-60.+uCam.xz;vec2 f=normalize(uCam.xz-c+.01);vec3 side=vec3(f.y,0.,-f.x);vec3 dir=normalize(vec3(-.28,-.92,-.26));vec3 p=vec3(c.x,0.,c.y)+side*position.x*(3.+rr.z*7.)*(1.-position.y*.9)+dir*(-position.y)*95.;float d=distance(uCam.xz,c);vA=(.35+.65*pow(max(sin(uTime*(.15+rr.z*.3)+rr.x*40.),0.),2.))*smoothstep(60.,38.,d)*smoothstep(4.,16.,d);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}', fragmentShader: G.COMMON + 'varying vec2 vU;varying float vA;void main(){float e=sin(vU.x*3.1416);float n=texture2D(uNoise,vec2(vU.x*.35+vA*3.,uTime*.01)).r;float a=e*e*n*pow(vU.y,1.5)*vA*exp(uCam.y*.018);gl_FragColor=vec4(vec3(.42,.9,1.)*a*.16,1.);}'}), 30); const ra = new Float32Array(90); for (let i = 0; i < 90; i++) ra[i] = Math.random(); rg.setAttribute('rr', new T.InstancedBufferAttribute(ra, 3)); rays.frustumCulled = false; rays.renderOrder = 7; s.add(rays); G.rays = rays;
  // 발광 빛망울 (매 프레임 채움)
  const MX = 420, hg = new T.BufferGeometry(); G.hp = new Float32Array(MX * 4); G.hc = new Float32Array(MX * 3); hg.setAttribute('position', new T.BufferAttribute(new Float32Array(MX * 3), 3)); hg.setAttribute('hp', new T.BufferAttribute(G.hp, 4).setUsage(T.DynamicDrawUsage)); hg.setAttribute('hc', new T.BufferAttribute(G.hc, 3).setUsage(T.DynamicDrawUsage));
  const hm = new T.Points(hg, new T.ShaderMaterial({uniforms: share({uSz: G.snow.material.uniforms.uSz}), transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: 'attribute vec4 hp;attribute vec3 hc;uniform vec3 uCam;uniform float uDen,uSz;varying vec3 vC;void main(){float d=distance(hp.xyz,uCam);vC=hc*exp(-d*uDen*.75);gl_Position=projectionMatrix*viewMatrix*vec4(hp.xyz,1.);gl_PointSize=clamp(uSz*hp.w*900./max(d,.5),1.,420.);}', fragmentShader: 'precision highp float;varying vec3 vC;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(1.-d,0.),2.6);gl_FragColor=vec4(vC*a,1.);}'})); hm.frustumCulled = false; hm.renderOrder = 9; s.add(hm); G.hn = 0; hm.geometry.setDrawRange(0, 0);
  G.halo = (x, y, z, size, r, g, b) => { const i = G.hn; if (i >= MX) return; G.hp[i * 4] = x; G.hp[i * 4 + 1] = y; G.hp[i * 4 + 2] = z; G.hp[i * 4 + 3] = size; G.hc[i * 3] = r; G.hc[i * 3 + 1] = g; G.hc[i * 3 + 2] = b; G.hn++; };
  G.haloEnd = () => { hg.setDrawRange(0, G.hn); hg.attributes.hp.needsUpdate = hg.attributes.hc.needsUpdate = true; G.hn = 0; };
};
/* 탐조등 빛기둥 */
G.beam = () => new T.Mesh(new T.CylinderGeometry(0.15, 7.4, 26, 28, 10, true).translate(0, -13, 0).rotateX(-Math.PI / 2), new T.ShaderMaterial({uniforms: share(), transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying vec3 vP,vN;varying float vU;void main(){vU=1.-uv.y;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: G.COMMON + 'varying vec3 vP,vN;varying float vU;void main(){vec3 v=normalize(uCam-vP);float e=pow(abs(dot(normalize(vN),v)),2.2);float n=texture2D(uNoise,vP.xz*.03+vP.y*.02+uTime*.01).r;float a=e*pow(1.-vU,2.4)*smoothstep(0.,.03,vU)*(.55+n*.8);gl_FragColor=vec4(vec3(1.,.93,.78)*a*uLI*.13*smoothstep(2.,9.,distance(uCam,vP)),1.);}'}));
})();
