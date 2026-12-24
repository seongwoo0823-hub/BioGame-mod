/* 바이오 파이터즈 3D — 만화풍 무대 5곳 (모두 코드로 만든 도형·그림) */
(function () {
  'use strict';
  const T = THREE, R = 7.4, PI = Math.PI;
  const rng = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const C = (h) => new T.Color(h);
  /* 만화 재질: 정점 색 + 3단 명암 + 안개 */
  const VS = `varying vec3 vN; varying vec3 vC; varying vec3 vP; attribute vec3 vc; uniform float t; uniform float puls;
#ifdef USE_INSTANCING_COLOR
#endif
void main(){ vec4 p=vec4(position,1.); vec3 n=normal; vC=vc; if(puls>0.) p.xyz*=1.+sin(t*1.6+position.x*.4)*puls;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#ifdef USE_INSTANCING_COLOR
 vC*=instanceColor;
#endif
#endif
 vec4 w=modelMatrix*p; vP=w.xyz; vN=normalize(mat3(modelMatrix)*n); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = `varying vec3 vN; varying vec3 vC; varying vec3 vP; uniform vec3 L; uniform vec3 fogC; uniform vec2 fogR; uniform vec3 sh; uniform float glow; uniform float dim;
void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; float d=dot(n,L); vec3 c=vC; vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/6.; float dt=length(fract(q)-.5);
 vec3 o=c*1.05; if(glow<.5){ float k=step(.12,d); float h=step(dt,.48*smoothstep(.34,.10,d)); o=mix(c*sh,c*1.05,k); o=mix(o,c*sh,h*k*.5); if(d<-.42) o=c*sh*sh; }
 float f=smoothstep(fogR.x,fogR.y,length(vP-cameraPosition)); o=mix(o,fogC,floor(f*5.+.5)/5.); gl_FragColor=vec4(o*dim,1.); }`;
  const OVS = `uniform float ow; uniform float t; uniform float puls; void main(){ vec4 p=vec4(position,1.); vec3 n=normal; if(puls>0.) p.xyz*=1.+sin(t*1.6+position.x*.4)*puls;
#ifdef USE_INSTANCING
 p=instanceMatrix*p; n=mat3(instanceMatrix)*n;
#endif
 vec4 w=modelMatrix*p; n=normalize(mat3(modelMatrix)*n); w.xyz+=n*ow*clamp(length(cameraPosition-w.xyz),2.,26.); gl_Position=projectionMatrix*viewMatrix*w; }`;

  const TH = [
    { sky: ['#3a0614', '#8c1226', '#e2453c'], fog: '#a81c30', floor: '#e4685a', floor2: '#b93440', line: '#ffd23a', wall: '#ff7a6a', sh: [0.62, 0.42, 0.62], amb: '#ff5a4a' },
    { sky: ['#4a6ad0', '#8fc0f4', '#ffd6e2'], fog: '#a9cdf4', floor: '#f7c3cf', floor2: '#dc8fa8', line: '#ffffff', wall: '#ff9ab0', sh: [0.68, 0.58, 0.86], amb: '#ffb0c4' },
    { sky: ['#062a30', '#0c6a5e', '#7ef0b0'], fog: '#157a68', floor: '#b8e8c8', floor2: '#4aa888', line: '#143c44', wall: '#6af0b4', sh: [0.42, 0.56, 0.72], amb: '#5affb0' },
    { sky: ['#5a1a50', '#e0563c', '#ffcf5a'], fog: '#f08a4a', floor: '#f2b06a', floor2: '#c86a4a', line: '#7a2a3a', wall: '#ffb05a', sh: [0.66, 0.44, 0.62], amb: '#ffc04a' },
    { sky: ['#14081e', '#4a1430', '#ff7a1a'], fog: '#4a1a2c', floor: '#8a7f98', floor2: '#4c4258', line: '#ff8a1e', wall: '#ff7a1a', sh: [0.46, 0.38, 0.62], amb: '#ff8a1e' }
  ];
  function paint(g, col) { const n = g.attributes.position.count, a = new Float32Array(n * 3), c = C(col); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('vc', new T.BufferAttribute(a, 3)); return g; }
  function merge(L) { let n = 0; L = L.map((g) => (g.index ? g.toNonIndexed() : g)); L.forEach((g) => { n += g.attributes.position.count; }); const o = new T.BufferGeometry(); for (const [k, s] of [['position', 3], ['normal', 3], ['vc', 3]]) { const a = new Float32Array(n * s); let at = 0; for (const g of L) { a.set(g.attributes[k].array, at); at += g.attributes[k].array.length; } o.setAttribute(k, new T.BufferAttribute(a, s)); } return o; }
  const at = (g, x, y, z, rx, ry, rz) => { const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)); m.setPosition(x, y, z); return g.applyMatrix4(m); };

  function floorTex(i, th) {
    const c = document.createElement('canvas'), S = c.width = c.height = 1024, g = c.getContext('2d'), h = S / 2, r = rng(77 + i), k = h / (R + 0.15); g.fillStyle = th.floor; g.fillRect(0, 0, S, S); g.translate(h, h); g.lineJoin = 'round';
    const ink = 'rgba(30,8,30,.75)'; g.strokeStyle = ink; g.lineWidth = 3;
    if (i === 0) { for (let a = 0; a < 150; a++) { const q = r() * 6.28, d = Math.sqrt(r()) * h * 0.98, x = Math.cos(q) * d, y = Math.sin(q) * d, s = 26 + r() * 26; g.save(); g.translate(x, y); g.rotate(r() * 3); g.fillStyle = r() < 0.5 ? '#d8504a' : '#ee8070'; g.beginPath(); g.ellipse(0, 0, s, s * 0.8, 0, 0, 7); g.fill(); g.globalAlpha = 0.35; g.stroke(); g.fillStyle = '#a82a38'; g.beginPath(); g.ellipse(0, 0, s * 0.45, s * 0.34, 0, 0, 7); g.fill(); g.restore(); } }
    if (i === 1) { for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) { const px = (x + (y & 1) * 0.5) * 62, py = y * 54; g.beginPath(); for (let a = 0; a < 6; a++) g.lineTo(px + Math.cos(a * PI / 3 + PI / 6) * 34, py + Math.sin(a * PI / 3 + PI / 6) * 34); g.closePath(); g.fillStyle = (x + y * 3 + 90) % 4 ? '#f9ccd6' : '#f2aebf'; g.fill(); g.globalAlpha = 0.25; g.stroke(); g.globalAlpha = 1; } g.strokeStyle = 'rgba(210,60,90,.35)'; g.lineWidth = 6; for (let a = 0; a < 14; a++) { g.beginPath(); let x = Math.cos(a * 0.45) * h, y = Math.sin(a * 0.45) * h; g.moveTo(x, y); for (let j = 0; j < 6; j++) { x *= 0.8; y *= 0.8; g.lineTo(x + (r() - 0.5) * 50, y + (r() - 0.5) * 50); } g.stroke(); } }
    if (i === 2) { const s = 86; for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { g.fillStyle = (x + y) & 1 ? '#a6dcba' : '#c6f0d4'; g.fillRect(x * s, y * s, s - 4, s - 4); g.globalAlpha = 0.5; g.strokeRect(x * s, y * s, s - 4, s - 4); g.globalAlpha = 1; if (r() < 0.12) { g.fillStyle = '#3c8c78'; for (let q = 0; q < 4; q++) g.fillRect(x * s + 14, y * s + 14 + q * 15, s - 32, 7); } } }
    if (i === 3) { g.globalAlpha = 0.6; for (let a = 1; a < 17; a++) { g.beginPath(); for (let q = 0; q <= 60; q++) { const an = q / 60 * PI * 2, d = a * 32 + Math.sin(an * 5 + a) * 9 + Math.sin(an * 3 - a * 2) * 6; g.lineTo(Math.cos(an) * d, Math.sin(an) * d); } g.strokeStyle = a & 1 ? '#c8703e' : '#ffd08a'; g.lineWidth = a & 1 ? 8 : 5; g.stroke(); } g.globalAlpha = 1; }
    if (i === 4) { for (let a = 0; a < 90; a++) { const q = r() * 6.28, d = Math.sqrt(r()) * h, x = Math.cos(q) * d, y = Math.sin(q) * d, s = 30 + r() * 44; g.beginPath(); for (let j = 0; j < 6; j++) { const an = j / 6 * 6.28, e = s * (0.7 + r() * 0.5); g.lineTo(x + Math.cos(an) * e, y + Math.sin(an) * e); } g.closePath(); g.fillStyle = ['#7a7088', '#9a90a8', '#847a94'][a % 3]; g.fill(); g.globalAlpha = 0.5; g.stroke(); g.globalAlpha = 1; } g.strokeStyle = '#ff7a1a'; g.lineWidth = 7; g.shadowColor = '#ff5a00'; g.shadowBlur = 14; for (let a = 0; a < 9; a++) { let q = a * 0.7 + r(), d = h; g.beginPath(); g.moveTo(Math.cos(q) * d, Math.sin(q) * d); for (let j = 0; j < 5; j++) { d *= 0.84; q += (r() - 0.5) * 0.3; g.lineTo(Math.cos(q) * d, Math.sin(q) * d); } g.stroke(); } g.shadowBlur = 0; }
    // 가운데 문양과 테두리
    g.strokeStyle = ink; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, k * 2.3, 0, 7); g.stroke(); g.strokeStyle = th.line; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, k * 2.3, 0, 7); g.stroke();
    g.save(); g.globalAlpha = 0.9; for (let a = 0; a < 6; a++) { g.save(); g.rotate(a * PI / 3); g.fillStyle = th.line; g.strokeStyle = ink; g.lineWidth = 5; g.beginPath(); g.moveTo(-13, -k * 0.6); g.lineTo(0, -k * 1.9); g.lineTo(13, -k * 0.6); g.closePath(); g.fill(); g.stroke(); g.restore(); } g.beginPath(); g.arc(0, 0, k * 0.52, 0, 7); g.fillStyle = th.floor2; g.fill(); g.stroke(); g.restore();
    g.strokeStyle = ink; g.lineWidth = 26; g.beginPath(); g.arc(0, 0, h - 26, 0, 7); g.stroke(); g.strokeStyle = th.line; g.lineWidth = 14; g.setLineDash([64, 30]); g.beginPath(); g.arc(0, 0, h - 26, 0, 7); g.stroke();
    const x = new T.CanvasTexture(c); x.anisotropy = 8; return x;
  }
  /* 멀리 보이는 만화 배경(이음매 없는 띠) */
  function panorama(i, th) {
    const c = document.createElement('canvas'), W = c.width = 2048, H = c.height = 512, g = c.getContext('2d'), r = rng(31 + i * 7); g.lineJoin = 'round';
    const layer = (col, base, amp, w, f, ink) => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(col, base, amp, w, ink); g.restore(); } };
    const N = (n) => Array.from({ length: n }, () => [r(), r(), r()]);
    for (let l = 0; l < 3; l++) {
      const col = C(th.fog).lerp(C(th.sky[0]), 0.10 + l * 0.22), css = '#' + col.getHexString(), ink = '#' + col.clone().multiplyScalar(0.45).getHexString(), li = '#' + col.clone().lerp(C('#fff'), 0.16).getHexString(), P = N(13 + l * 3), base = 330 + l * 62;
      layer(css, base, 0, 0, () => {
        g.fillStyle = css; g.strokeStyle = ink; g.lineWidth = 3 + l * 1.5; g.fillRect(-4, base + 60, W + 8, H);
        P.forEach((p, j) => { const x = j / P.length * W, w = 60 + p[0] * 80, h = 90 + p[1] * 170 - l * 20;
          if (i === 0) { g.save(); g.translate(x, base - p[1] * 150); g.rotate(p[2] * 3); g.beginPath(); g.ellipse(0, 0, w * 0.7, w * 0.55, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = ink; g.globalAlpha = 0.45; g.beginPath(); g.ellipse(0, 0, w * 0.3, w * 0.2, 0, 0, 7); g.fill(); g.restore(); g.fillStyle = css; }
          else if (i === 1) { for (let q = 0; q < 6; q++) { g.beginPath(); g.arc(x + Math.cos(q * 1.05) * w * 0.5, base + 40 - h * 0.5 + Math.sin(q * 1.05) * w * 0.5, w * 0.45, 0, 7); g.fill(); g.stroke(); } g.beginPath(); g.arc(x, base + 40 - h * 0.5, w * 0.55, 0, 7); g.fill(); g.fillStyle = li; g.beginPath(); g.arc(x - w * 0.2, base + 20 - h * 0.5, w * 0.16, 0, 7); g.fill(); g.fillStyle = css; g.fillRect(x - 9, base, 18, 100); }
          else if (i === 2) { g.fillRect(x - w * 0.4, base + 70 - h, w * 0.8, h); g.strokeRect(x - w * 0.4, base + 70 - h, w * 0.8, h); g.fillStyle = li; for (let q = 0; q < h / 26 - 1; q++) for (let z = 0; z < 3; z++) if ((q * 7 + z * 3 + j) % 3) g.fillRect(x - w * 0.3 + z * w * 0.22, base + 82 - h + q * 24, w * 0.13, 12); g.fillStyle = css; g.beginPath(); g.moveTo(x, base + 70 - h); g.lineTo(x, base + 30 - h); g.stroke(); }
          else if (i === 3) { g.beginPath(); g.moveTo(x - w * 0.5, base + 90); g.bezierCurveTo(x - w * 0.55, base - h, x - w * 0.3, base + 20 - h * 1.1, x, base + 20 - h * 1.1); g.bezierCurveTo(x + w * 0.3, base + 20 - h * 1.1, x + w * 0.55, base - h, x + w * 0.5, base + 90); g.fill(); g.stroke(); g.strokeStyle = li; g.beginPath(); g.moveTo(x - w * 0.2, base + 60); g.quadraticCurveTo(x - w * 0.28, base - h * 0.5, x - w * 0.1, base + 40 - h); g.stroke(); g.strokeStyle = ink; }
          else { g.beginPath(); g.moveTo(x - w * 0.8, base + 90); g.lineTo(x - w * 0.3, base + 50 - h * 0.8); g.quadraticCurveTo(x - w * 0.5, base + 10 - h, x - w * 0.15, base + 14 - h); g.quadraticCurveTo(x, base + 40 - h, x + w * 0.15, base + 14 - h); g.quadraticCurveTo(x + w * 0.5, base + 10 - h, x + w * 0.3, base + 50 - h * 0.8); g.lineTo(x + w * 0.8, base + 90); g.fill(); g.stroke(); }
        }); g.fillStyle = css; g.fillRect(-4, base + 74, W + 8, H);
      });
    }
    const x = new T.CanvasTexture(c); x.wrapS = T.RepeatWrapping; return x;
  }

  function build(i, q) {
    const th = TH[i], grp = new T.Group(), r = rng(500 + i * 13), props = [], anim = [], dis = []; const LV = { value: window.BF_RIG.LIGHT }, tm = { value: 0 }, dim = { value: 1 };
    const mat = (o) => { const m = new T.ShaderMaterial({ uniforms: { L: LV, t: tm, dim, puls: { value: (o && o.puls) || 0 }, fogC: { value: C(th.fog) }, fogR: { value: new T.Vector2(14, 46) }, sh: { value: new T.Vector3(th.sh[0], th.sh[1], th.sh[2]) }, glow: { value: o && o.glow ? 1 : 0 } }, vertexShader: VS, fragmentShader: FS }); dis.push(m); return m; };
    const inkM = (w, puls) => { const m = new T.ShaderMaterial({ uniforms: { ow: { value: w || 0.0028 }, t: tm, puls: { value: puls || 0 } }, vertexShader: OVS, fragmentShader: 'uniform vec3 c; void main(){gl_FragColor=vec4(c,1.);}', side: T.BackSide }); m.uniforms.c = { value: C(th.fog).multiplyScalar(0.3).lerp(C('#160a20'), 0.35) }; dis.push(m); return m; };
    const M0 = mat(), MG = mat({ glow: 1 }), I0 = inkM();
    const add = (g, o) => { o = o || {}; dis.push(g); const m = new T.Mesh(g, o.m || (o.glow ? MG : M0)), G = new T.Group(); G.add(m); if (!o.noInk) G.add(new T.Mesh(g, o.ink || I0)); G.traverse((x) => { x.renderOrder = -3; }); grp.add(G); return G; };
    const inst = (g, L, o) => { o = o || {}; dis.push(g); const mk = (mt) => { const m = new T.InstancedMesh(g, mt, L.length); m.frustumCulled = false; m.renderOrder = -3; grp.add(m); return m; }, a = mk(o.m || (o.glow ? MG : M0)), b = o.noInk ? null : mk(o.ink || I0), mt = new T.Matrix4(), e = new T.Euler(), qq = new T.Quaternion(), hide = new T.Matrix4().makeScale(0, 0, 0); L.forEach((l, k) => a.setColorAt(k, C(l.c || '#fff')));
      const put = (k) => { const l = L[k]; if (l.hid) { a.setMatrixAt(k, hide); b && b.setMatrixAt(k, hide); return; } mt.compose(new T.Vector3(l.x, l.y, l.z), qq.setFromEuler(e.set(l.rx || 0, l.ry || 0, l.rz || 0, 'YXZ')), new T.Vector3(l.s * (l.sx || 1), l.s * (l.sy || 1), l.s * (l.sz || 1))); a.setMatrixAt(k, mt); b && b.setMatrixAt(k, mt); };
      const all = () => { for (let k = 0; k < L.length; k++) put(k); a.instanceMatrix.needsUpdate = true; if (b) b.instanceMatrix.needsUpdate = true; }; all(); const I = { L, put, all, r: o.r || 1.5, stat: !o.move }; props.push(I); return I; };
    // 하늘
    const sky = new T.Mesh(new T.SphereGeometry(60, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: C(th.sky[0]) }, b: { value: C(th.sky[1]) }, c: { value: C(th.sky[2]) }, dim }, vertexShader: 'varying vec3 p; void main(){p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform vec3 a,b,c; uniform float dim; void main(){ vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/9.; float dt=length(fract(q)-.5); float h=clamp(p.y*1.7,0.,1.); float an=atan(p.x,p.z); h+=sin(an*7.)*.03+sin(an*13.+2.)*.02; vec3 o=mix(c,b,smoothstep(.06,.14,h)); o=mix(o,mix(c,b,.5),step(dt,.5*smoothstep(.22,.08,h))*step(.1,h)); float k=smoothstep(.36,.62,h); o=mix(o,a,step(dt,.72*k)); gl_FragColor=vec4(o*dim,1.);}` })); sky.renderOrder = -10; grp.add(sky); dis.push(sky.geometry, sky.material);
    const pan = new T.Mesh(new T.CylinderGeometry(40, 40, 20, 40, 1, true), new T.MeshBasicMaterial({ map: panorama(i, th), side: T.BackSide, transparent: true, depthWrite: false })); pan.position.y = 4.4; pan.material.map.repeat.x = 2; pan.renderOrder = -9; grp.add(pan); dis.push(pan.geometry, pan.material, pan.material.map);
    // 바닥
    const fl = new T.Mesh(new T.CircleGeometry(R + 0.15, 64), new T.MeshBasicMaterial({ map: floorTex(i, th) })); fl.rotation.x = -PI / 2; fl.renderOrder = -4; grp.add(fl); dis.push(fl.geometry, fl.material, fl.material.map);
    const gr = new T.Mesh(paint(new T.RingGeometry(R + 0.1, 60, 64, 1).rotateX(-PI / 2), i === 4 ? '#ff6a12' : th.floor2), i === 4 ? MG : M0); gr.position.y = i === 4 ? -0.35 : -0.02; gr.renderOrder = -5; grp.add(gr); dis.push(gr.geometry);
    if (i === 4) { const rk = new T.Mesh(paint(new T.CylinderGeometry(R + 0.15, R + 0.5, 0.8, 48, 1, true), '#3c3448'), M0); rk.position.y = -0.4; rk.renderOrder = -4; grp.add(rk); dis.push(rk.geometry); }
    // 울타리(가까운 쪽은 안 보임)
    const PN = 28, posts = []; for (let k = 0; k < PN; k++) { const a = k / PN * PI * 2; posts.push({ x: Math.cos(a) * (R + 0.12), y: 0.55, z: Math.sin(a) * (R + 0.12), ry: -a, s: 1, c: k % 2 ? th.line : th.wall }); }
    inst(paint(new T.BoxGeometry(0.2, 1.1, 0.26), '#fff'), posts, { r: 1.2 });
    const wm = new T.ShaderMaterial({ side: T.BackSide, transparent: true, depthWrite: false, uniforms: { c: { value: C(th.wall) }, t: tm, hit: { value: new T.Vector4(0, 0, 0, 0) }, dim }, vertexShader: 'varying vec3 p; void main(){p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p; uniform vec3 c; uniform float t; uniform vec4 hit; void main(){ float a=atan(p.z,p.x)*${(R).toFixed(1)}; float h=p.y+.8; vec2 g=vec2(a*2.2,h*2.2); g.x+=step(1.,mod(g.y,2.))*.5; vec2 f=abs(fract(g)-.5); float ln=step(.44,max(f.x,f.y)); float al=.10+ln*.30*(1.-h/1.7); float d=distance(p.xz,hit.xy); float w=hit.z; al+=smoothstep(.5,.0,abs(d-(1.-w)*3.2))*w*1.1; gl_FragColor=vec4(mix(c,vec3(1.),step(.97,h/1.6)*.7+w*smoothstep(1.4,0.,d)),al);}` }); const wl = new T.Mesh(new T.CylinderGeometry(R, R, 1.6, 64, 1, true), wm); wl.position.y = 0.8; wl.renderOrder = -2; grp.add(wl); dis.push(wl.geometry, wm);

    const ringPos = (n, r0, r1) => Array.from({ length: n }, (_, k) => { const a = (k + r() * 0.7) / n * PI * 2, d = r0 + r() * (r1 - r0); return [Math.cos(a) * d, Math.sin(a) * d, a]; });
    if (i === 0) {
      const rib = []; for (let k = 0; k < 9; k++) rib.push({ x: 0, y: 1, z: -32 + k * 8, s: 1, c: k & 1 ? '#c03040' : '#d8584c' }); const tg = paint(new T.TorusGeometry(17, 1.3, 8, 40), '#fff'); inst(tg, rib, { r: 0 });
      const rb = new T.TorusGeometry(0.62, 0.3, 10, 18), dsk = new T.SphereGeometry(0.62, 14, 8); dsk.scale(1, 1, 0.28); const g = paint(merge([paint(rb.toNonIndexed(), '#fff'), paint(dsk.toNonIndexed(), '#fff')]), '#fff');
      const L = Array.from({ length: 46 }, (_, k) => ({ x: (r() < 0.5 ? -1 : 1) * (9.5 + r() * 6), y: 1 + r() * 9, z: -34 + r() * 68, rx: r() * 6, ry: r() * 6, s: 0.8 + r() * 1.1, v: 5 + r() * 6, c: r() < 0.6 ? '#f0504a' : '#d8303c' })); const I = inst(g, L, { move: 1, r: 1.6 }); anim.push((t, dt) => { for (const l of L) { l.z += l.v * dt; l.rx += dt; l.ry += dt * 0.7; if (l.z > 34) l.z -= 68; } I.dirty = 1; });
      const L2 = ringPos(9, 11, 15).map((p) => ({ x: p[0], y: 0.3, z: p[1], s: 0.9 + r() * 0.7, ry: r() * 6, c: '#ffe9c0' })); const wb = paint(new T.IcosahedronGeometry(1, 2), '#fff'); inst(wb, L2);
    } else if (i === 1) {
      const S = []; for (const p of ringPos(15, 10.5, 17)) { const b = 1.3 + r() * 1.2, by = 0.6 + r() * 1.4; for (let k = 0; k < 7; k++) { const a = k * 0.9, e = k % 2 ? 0.8 : -0.1; S.push({ x: p[0] + Math.cos(a) * b * 0.8, y: by + b * 0.6 + e * b * 0.7, z: p[1] + Math.sin(a) * b * 0.8, s: b * (0.55 + r() * 0.25), c: ['#ff9ab4', '#ffb8c8', '#ff86a4'][k % 3] }); } } inst(paint(new T.IcosahedronGeometry(1, 3), '#fff'), S, { m: mat({ puls: 0.045 }), ink: inkM(0.0028, 0.045), r: 2 });
      const tr = []; for (const p of ringPos(9, 9.8, 15)) tr.push({ x: p[0], y: 1.6, z: p[1], s: 1, rx: (r() - 0.5) * 0.4, rz: (r() - 0.5) * 0.4, c: '#d84a6a' }); inst(paint(new T.CylinderGeometry(0.16, 0.34, 4.6, 8), '#fff'), tr);
      const B = Array.from({ length: 34 }, () => ({ x: (r() - 0.5) * 34, y: r() * 9, z: (r() - 0.5) * 34, s: 0.10 + r() * 0.22, v: 0.4 + r() * 0.8, c: '#ffffff' })).filter((l) => Math.hypot(l.x, l.z) > 8.4); const I = inst(paint(new T.IcosahedronGeometry(1, 2), '#dff4ff'), B, { glow: 1, move: 1, r: 1 }); anim.push((t, dt) => { for (const l of B) { l.y += l.v * dt; if (l.y > 10) l.y = -0.4; } I.dirty = 1; });
    } else if (i === 2) {
      const g = [], pl = paint(new T.BoxGeometry(1.7, 5, 1.7), '#e8fff2'); g.push(pl); for (let k = 0; k < 4; k++) { g.push(paint(at(new T.BoxGeometry(1.84, 0.22, 1.84), 0, -1.6 + k * 1.2, 0), '#28685c')); } g.push(paint(at(new T.CylinderGeometry(0.5, 0.8, 0.8, 8), 0, 2.9, 0), '#28685c')); const tw = merge(g); const L = ringPos(13, 11, 18).map((p) => ({ x: p[0], y: 1.6 + r() * 1.2, z: p[1], ry: -p[2], s: 1, sy: 0.8 + r() * 0.9, c: ['#8ad8b0', '#6ac0a0', '#b0ecc8'][(r() * 3) | 0] })); inst(tw, L, { r: 2 });
      const sc = merge([paint(new T.BoxGeometry(2.6, 1.5, 0.14), '#0c3038')]); const L2 = ringPos(8, 10, 11).map((p) => ({ x: p[0], y: 3.1 + r(), z: p[1], ry: -p[2] - PI / 2, rx: 0.12, s: 1 })); inst(sc, L2, { r: 1.8 }); const lg = []; for (let k = 0; k < 6; k++) lg.push(paint(at(new T.BoxGeometry(0.22, 0.3 + (k * 7 % 5) * 0.16, 0.05), -0.9 + k * 0.34, -0.45 + (0.3 + (k * 7 % 5) * 0.16) / 2, -0.1), '#6affc0'), paint(at(new T.BoxGeometry(0.22, 0.3 + (k * 7 % 5) * 0.16, 0.05), -0.9 + k * 0.34, -0.45 + (0.3 + (k * 7 % 5) * 0.16) / 2, 0.1), '#6affc0')); inst(merge(lg), L2.map((l) => Object.assign({}, l)), { glow: 1, noInk: 1, r: 1.8 });
      const ly = Array.from({ length: 16 }, (_, k) => ({ a: k / 16 * 6.28, d: 9.6 + (k % 3) * 1.4, y: 4.6 + (k % 4), x: 0, z: 0, s: 0.34 + r() * 0.25, c: ['#7affd0', '#ffd86a', '#8ad0ff'][k % 3] })); const I = inst(paint(new T.IcosahedronGeometry(1, 2), '#fff'), ly, { move: 1, r: 1 }); anim.push((t, dt) => { for (const l of ly) { l.a += dt * 0.09; l.x = Math.cos(l.a) * l.d; l.z = Math.sin(l.a) * l.d; } I.dirty = 1; });
    } else if (i === 3) {
      const cap = merge([paint(new T.CylinderGeometry(0.72, 1.05, 4, 14, 5), '#fff'), paint(at(new T.SphereGeometry(0.72, 14, 8, 0, 6.3, 0, PI / 2), 0, 2, 0), '#fff')]); const L = [...ringPos(17, 9.9, 12), ...ringPos(20, 13, 19)].map((p) => ({ x: p[0], y: 1.6 + r() * 0.5, z: p[1], s: 0.8 + r() * 0.7, sy: 0.8 + r() * 0.7, c: ['#ff9a62', '#ff7f5a', '#ffb878', '#f06a5a'][(r() * 4) | 0], ph: r() * 6 })); const I = inst(cap, L, { move: 1, r: 1.8 }); anim.push((t) => { for (const l of L) { l.rx = Math.sin(t * 1.1 + l.ph) * 0.07; l.rz = Math.cos(t * 0.9 + l.ph) * 0.07; } I.dirty = 1; });
      const bac = merge([paint(at(new T.CylinderGeometry(0.3, 0.3, 0.8, 10), 0, 0, 0), '#fff'), paint(at(new T.SphereGeometry(0.3, 10, 8), 0, 0.4, 0), '#fff'), paint(at(new T.SphereGeometry(0.3, 10, 8), 0, -0.4, 0), '#fff')]); inst(bac, ringPos(16, 8.6, 10).map((p) => ({ x: p[0], y: 0.3, z: p[1], rx: PI / 2, ry: r() * 6, s: 0.8 + r() * 0.5, c: ['#8ae06a', '#6ac8e8', '#c88af0'][(r() * 3) | 0] })), { r: 1 });
    } else {
      const bone = merge([paint(new T.CylinderGeometry(0.42, 0.42, 5, 10), '#fff'), ...[[-0.36, 2.6], [0.36, 2.6], [-0.36, -2.6], [0.36, -2.6]].map((q) => paint(at(new T.SphereGeometry(0.56, 12, 8), q[0], q[1], 0), '#fff'))]); inst(bone, ringPos(15, 10.4, 16).map((p) => ({ x: p[0], y: 1.6, z: p[1], rx: (r() - 0.5) * 0.7, rz: (r() - 0.5) * 0.7, ry: r() * 6, s: 0.9 + r() * 0.6, c: r() < 0.5 ? '#f4e6cc' : '#dcc8b0' })), { r: 2 });
      const rk = new T.IcosahedronGeometry(1, 0); inst(paint(rk, '#fff'), ringPos(18, 9, 17).map((p) => ({ x: p[0], y: -0.1, z: p[1], ry: r() * 6, rx: r() * 6, s: 0.6 + r() * 1.1, c: r() < 0.5 ? '#5a4c68' : '#453a54' })), { r: 1.4 });
      const E = Array.from({ length: 70 }, () => ({ x: (r() - 0.5) * 30, y: r() * 8, z: (r() - 0.5) * 30, s: 0.03 + r() * 0.06, v: 0.8 + r() * 1.6, c: r() < 0.5 ? '#ffd23a' : '#ff7a1a' })); const I = inst(paint(new T.OctahedronGeometry(1, 0), '#fff'), E, { glow: 1, noInk: 1, move: 1, r: 0 }); anim.push((t, dt) => { for (const l of E) { l.y += l.v * dt; l.x += Math.sin(t + l.z) * dt * 0.4; if (l.y > 8) l.y = -0.3; } I.dirty = 1; });
    }
    const fw = new T.Vector3(), up = new T.Vector3(); let hitT = 0;
    return {
      grp, th, i, wallHit(x, z) { wm.uniforms.hit.value.set(x, z, 1, 0); hitT = 1; }, dim,
      update(t, dt, cam) {
        tm.value = t; if (hitT > 0) { hitT = Math.max(0, hitT - dt * 1.8); wm.uniforms.hit.value.z = hitT; } for (const a of anim) a(t, dt); pan.rotation.y = t * 0.004;
        cam.getWorldDirection(fw); // 카메라 바로 앞을 가리는 물체는 숨김
        for (const I of props) { let ch = I.dirty; I.dirty = 0; for (const l of I.L) { const dx = l.x - cam.position.x, dz = l.z - cam.position.z, f = dx * fw.x + dz * fw.z, hid = I.r > 0 && f < 6.2 + I.r && f > -4 && (l.x * fw.x + l.z * fw.z) < 0 && Math.hypot(l.x, l.z) > R - 0.2 || I.r === 0 && I.L.length > 20 && Math.hypot(dx, dz) < 4; if (hid !== !!l.hid) { l.hid = hid; ch = 1; } } if (ch) I.all(); }
      },
      dispose() { dis.forEach((d) => d.dispose && d.dispose()); }
    };
  }
  window.BF_STAGE = { build, TH };
})();
