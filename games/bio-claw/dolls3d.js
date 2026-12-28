/* 인형 모델 불러오기, 색 바꾸기, 만화 셰이딩 재질 */
(function () {
'use strict';
const T3 = window.THREE, D = window.BC_DATA; const R = { dolls: {}, list: [], ready: null };
R.load = (url) => R.ready || (R.ready = fetch(url || 'bio-claw/dolls.bin').then((r) => { if (!r.ok) throw new Error('인형 파일을 불러오지 못했어요'); return r.arrayBuffer(); }).then(R.parse));
R.parse = (buf) => {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), base = 4 + n;
  for (const h of head) { h.P = new Int16Array(buf, base + h.p, h.n * 3); h.N4 = new Int8Array(buf, base + h.q, h.n * 4); h.I = new Uint16Array(buf, base + h.x, h.i); R.dolls[h.id] = h; R.list.push(h); } return R;
};
/* 색 바꾸기: 고정색(!)은 그대로, 나머지는 색상환을 돌리되 조각끼리의 밝기 차이는 지킴 */
const hsl = (hex) => { const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; };
const rgb = (h, s, l) => { h = ((h % 360) + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2, q = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h / 60) % 6]; return q.map((v) => v + m); };
R.hues = {};
/* 인형마다 기본색 + 기본색과 겹치지 않는 네 가지 + 황금 */
R.variants = (id) => {
  if (R.hues[id]) return R.hues[id]; const h = R.dolls[id], [bh, bs, bl] = hsl(h.pal[0].slice(0, 7)); const pool = D.HUES.map((q) => { let d = Math.abs(q.h - bh) % 360; if (d > 180) d = 360 - d; return { q, d: bs < 0.15 || bl > 0.94 ? 180 : d }; }).filter((e) => e.d > 28); const k = id.charCodeAt(0) + id.charCodeAt(1) * 3 + id.length * 5, o = []; pool.sort((a, b) => a.q.h - b.q.h);
  for (let i = 0; i < 4; i++) o.push(pool[(k + Math.round(i * pool.length / 4)) % pool.length].q); return (R.hues[id] = [{ n: '기본', h: -1 }, ...o, { n: '황금', h: 45, gold: 1 }]);
};
R.palette = (id, v) => {
  const h = R.dolls[id], V = R.variants(id)[v] || R.variants(id)[0]; const m = hsl(h.pal[0].slice(0, 7));
  return h.pal.map((p) => { const fx = p.length > 7, c = p.slice(0, 7); if (V.h < 0 || fx && !(V.gold && !/1d1a22|ffffff|ff8fa3|2b2b33/.test(c))) { const q = hsl(c); return rgb(q[0], Math.min(1, q[1] * 1.08), q[2]); }
    const q = hsl(c); let dh = q[0] - m[0]; if (m[1] < 0.15) dh = q[1] < 0.15 ? 0 : 40; dh = ((dh + 540) % 360) - 180; if (V.gold) return rgb(44 + dh * 0.04, 0.88, Math.min(0.84, 0.2 + q[2] * 0.62)); return rgb(V.h + dh * 0.55, Math.max(V.s || 0.62, q[1] * 0.9), Math.max(0.3, Math.min(0.88, q[2] + (V.l || 0)))); });
};
const cache = {};
R.geo = (id, v) => {
  const k = id + v; if (cache[k]) return cache[k]; const h = R.dolls[id], pal = R.palette(id, v).map((c) => c.map((q) => Math.round(255 * Math.pow(q, 2.2)))); const col = new Uint8Array(h.n * 3); for (let i = 0; i < h.n; i++) { const c = pal[h.N4[i * 4 + 3]]; col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2]; }
  if (!h.A) { h.A = new T3.BufferAttribute(h.P, 3, true); const n3 = new Int8Array(h.n * 3); for (let i = 0; i < h.n; i++) { n3[i * 3] = h.N4[i * 4]; n3[i * 3 + 1] = h.N4[i * 4 + 1]; n3[i * 3 + 2] = h.N4[i * 4 + 2]; } h.B = new T3.BufferAttribute(n3, 3, true); h.X = new T3.BufferAttribute(h.I, 1); h.XB = new T3.BufferAttribute(h.I.subarray(0, h.b), 1); }
  const g = new T3.BufferGeometry(); g.setAttribute('position', h.A); g.setAttribute('normal', h.B); g.setAttribute('color', new T3.BufferAttribute(col, 3, true)); g.setIndex(h.X); g.boundingSphere = new T3.Sphere(new T3.Vector3(), 1); const o = new T3.BufferGeometry(); o.setAttribute('position', h.A); o.setAttribute('normal', h.B); o.setIndex(h.XB); o.boundingSphere = g.boundingSphere; return (cache[k] = { g, o });
};
let grad = null; R.grad = () => { if (!grad) { const d = new Uint8Array([84, 84, 150, 150, 216, 216, 255, 255]); grad = new T3.DataTexture(d, 8, 1, T3.LuminanceFormat); grad.minFilter = grad.magFilter = T3.LinearFilter; grad.needsUpdate = true; } return grad; };
/* 천 재질: 만화 명암 + 보풀 가장자리 빛 + 눌림(uSq: 누르는 방향·세기) */
const SQ = 'uniform vec4 uSq;\n', SQV = 'float sqd=dot(position*1.5,uSq.xyz); transformed-=uSq.xyz*sqd*uSq.w; transformed+=(position*1.5-uSq.xyz*sqd)*uSq.w*0.45;\n';
const K = 1.5;
R.mat = (gold) => {
  const u = { value: new T3.Vector4(0, 1, 0, 0) }; const m = new T3.MeshToonMaterial({ vertexColors: true, gradientMap: R.grad() }); m.userData.sq = u;
  m.onBeforeCompile = (s) => {
    s.uniforms.uSq = u; s.vertexShader = SQ + 'varying vec3 vOb;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=position*' + K + ';vOb=transformed;\n' + SQV);
    s.fragmentShader = 'varying vec3 vOb;\nfloat h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}\n' + s.fragmentShader.replace('#include <dithering_fragment>', `
      float ndv=clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.); float lum=dot(diffuseColor.rgb,vec3(.33));
      float fz=smoothstep(.62,.05,ndv); vec3 fu=mix(diffuseColor.rgb*1.25,vec3(1.),.28);
      float nz=h31(floor(vOb*46.)); gl_FragColor.rgb*=mix(1.,.97+.06*nz,step(.08,lum));
      gl_FragColor.rgb=mix(gl_FragColor.rgb,fu,fz*.34*step(.06,lum));
      ${gold ? 'float gl=pow(ndv,1.)*.0+smoothstep(.75,.98,sin(vOb.x*3.+vOb.y*4.+vOb.z*2.+vViewPosition.x*2.5)); gl_FragColor.rgb+=vec3(1.,.86,.4)*(gl*.38+fz*.25)*step(.06,lum);' : ''}
      #include <dithering_fragment>`);
  }; m.customProgramCacheKey = () => 'plush' + (gold ? 1 : 0); return m;
};
R.line = (w = 0.02, color = 0x3a2230, k = K) => { const u = { value: new T3.Vector4(0, 1, 0, 0) }; const m = new T3.ShaderMaterial({ side: T3.BackSide, uniforms: { uSq: u, w: { value: w }, c: { value: new T3.Color(color) } }, vertexShader: SQ + 'uniform float w; void main(){ vec3 transformed=position*' + k.toFixed(2) + ';' + SQV + ' vec4 mv=modelViewMatrix*vec4(transformed,1.); vec3 n=normalize(normalMatrix*normal); mv.xyz+=n*w*clamp(-mv.z*.07,.5,2.); gl_Position=projectionMatrix*mv; }', fragmentShader: 'uniform vec3 c; void main(){ gl_FragColor=vec4(c,1.); }' }); m.userData.sq = u; return m; };
/* 인형 하나 */
R.make = (id, v, o = {}) => { const g = R.geo(id, v), gold = R.variants(id)[v].gold, m = R.mat(gold), l = R.line(o.line || 0.02, gold ? 0x6b3d06 : 0x3a2230); l.uniforms.uSq = { value: m.userData.sq.value }; const q = new T3.Group(), a = new T3.Mesh(g.g, m), b = new T3.Mesh(g.o, l); a.castShadow = !o.flat; a.receiveShadow = !o.flat; q.add(a, b); q.sq = m.userData.sq.value; q.free = () => { m.dispose(); l.dispose(); }; return q; };
/* 작은 그림(아이콘) — 화면 밖 렌더러 하나로 찍어 캔버스에 옮김 */
let ir = null; const ic = {};
R.icon = (id, v, px = 160) => {
  const k = id + v + '_' + px; if (ic[k]) return ic[k]; if (!ir) { const r = new T3.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.outputEncoding = T3.sRGBEncoding; const s = new T3.Scene(); R.light(s); const c = new T3.PerspectiveCamera(24, 1, 0.1, 50); c.position.set(0, 0.25, 6.3); c.lookAt(0, 0, 0); ir = { r, s, c, z: 0 }; }
  if (ir.z !== px) { ir.r.setSize(px, px, false); ir.z = px; } const m = R.make(id, v, { flat: 1, line: 0.03 }); m.rotation.y = D.YAW[id] || -0.22; ir.s.add(m); ir.r.setClearColor(0, 0); ir.r.render(ir.s, ir.c); ir.s.remove(m); m.free(); const u = ir.r.domElement.toDataURL('image/png'); return (ic[k] = u);
};
R.light = (s) => { const h = new T3.HemisphereLight(0xfffaf2, 0xb79fd0, 0.56), d = new T3.DirectionalLight(0xfff3e0, 0.8); d.position.set(-3, 7, 6); s.add(h, d); return d; };
/* 아무 물체나 아이콘으로 */
R.shot = (key, make, px = 200, cam = [0, 0.4, 6.4], fov = 24) => { if (ic[key]) return ic[key]; R.icon('rbc', 0, px); const q = new T3.PerspectiveCamera(fov, 1, 0.1, 50); q.position.set(...cam); q.lookAt(0, 0, 0); if (ir.z !== px) { ir.r.setSize(px, px, false); ir.z = px; } const m = make(); ir.s.add(m); ir.r.render(ir.s, q); ir.s.remove(m); return (ic[key] = ir.r.domElement.toDataURL('image/png')); };
R.hasIcon = (id, v, px = 160) => ic[id + v + '_' + px];
window.BC_DOLLS = R;
})();
