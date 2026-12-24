/* 바이오 파이터즈 3D — 모델 불러오기, 만화 재질(3단 명암·먹선·망점), 자세(역운동학)와 동작 */
(function () {
  'use strict';
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), Q = () => new T.Quaternion(), RAD = Math.PI / 180;
  const LIGHT = V(0.5, 0.75, 0.62).normalize();
  const base = 'bio-fighters/model/', cache = {};

  /* ── 재질 ── */
  const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC; attribute vec4 vcol;
void main(){ vUv=uv; vC=vcol.rgb; vec3 objectNormal=normal; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN=normalize((modelMatrix*vec4(objectNormal,0.)).xyz); vec4 w=modelMatrix*vec4(transformed,1.); vV=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const FS = `uniform sampler2D map; uniform vec3 L; uniform vec3 rim; uniform vec3 aura; uniform float auraK; uniform float flash; uniform vec3 flashC; uniform float dot_; uniform float dim;
varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying vec3 vC;
void main(){ vec3 c=texture2D(map,vUv).rgb; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(vV); float d=dot(n,L);
 vec2 q=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/dot_; float dt=length(fract(q)-.5);
 vec3 sh=c*vec3(.66,.58,.82), dk=c*vec3(.40,.32,.60); float t=smoothstep(.10,.13,d), k=smoothstep(-.42,-.39,d);
 float ht=step(dt, .46*smoothstep(.30,.10,d)); vec3 o=mix(sh,c*1.06,t); o=mix(o,sh,ht*t*.55); o=mix(dk,o,k);
 float f=1.-max(dot(n,v),0.); float r=smoothstep(.62,.66,f)*step(d,.55); o=mix(o,o*.45+rim*.75,r*.55*step(-.2,n.y+.6));
 o+=aura*auraK*(smoothstep(.35,.9,f)+.12); o=mix(o,flashC,flash); gl_FragColor=vec4(o*dim,1.); }`;
  const OVS = `#include <common>
#include <skinning_pars_vertex>
attribute vec3 sn; uniform float ow;
void main(){ vec3 objectNormal=sn; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); vec3 n=normalize((modelMatrix*vec4(objectNormal,0.)).xyz); float dist=length(cameraPosition-w.xyz); w.xyz+=n*ow*clamp(dist,1.2,9.); gl_Position=projectionMatrix*viewMatrix*w; }`;
  const SVS = `#include <common>
#include <skinning_pars_vertex>
uniform vec3 L; void main(){ vec3 transformed=position; vec3 objectNormal=normal;
#include <skinbase_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.); w.xz-=L.xz/L.y*max(w.y,0.)*.75; w.y=.012; gl_Position=projectionMatrix*viewMatrix*w; }`;

  function parse(buf) {
    const n = new DataView(buf).getUint32(4, true), meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), at = 8 + n, S = (meta.hi - meta.lo) / 65535;
    const pk = (A, o, l) => new A(buf.slice(at + o, at + o + l * A.BYTES_PER_ELEMENT));
    const geos = meta.mesh.map((m) => {
      const g = new T.BufferGeometry(), q = pk(Uint16Array, m.p, m.nv * 3), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = (q[i] * S + meta.lo) * 0.1;
      const nr = pk(Int8Array, m.n, m.nv * 4); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nr, 4, true));
      g.setAttribute('skinIndex', new T.BufferAttribute(pk(Uint8Array, m.j, m.nv * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(pk(Uint8Array, m.w, m.nv * 4), 4, true));
      if (m.uv !== undefined) g.setAttribute('uv', new T.BufferAttribute(pk(Uint16Array, m.uv, m.nv * 2), 2, true)); if (m.c !== undefined) g.setAttribute('color', new T.BufferAttribute(pk(Uint8Array, m.c, m.nv * 4), 4, true));
      // 먹선용 부드러운 법선(같은 자리의 점끼리 평균)
      const mp = new Map(), sn = new Float32Array(m.nv * 3); for (let i = 0; i < m.nv; i++) { const k = q[i * 3] + ',' + q[i * 3 + 1] + ',' + q[i * 3 + 2]; let a = mp.get(k); if (!a) mp.set(k, a = [0, 0, 0]); a[0] += nr[i * 4]; a[1] += nr[i * 4 + 1]; a[2] += nr[i * 4 + 2]; }
      for (let i = 0; i < m.nv; i++) { const a = mp.get(q[i * 3] + ',' + q[i * 3 + 1] + ',' + q[i * 3 + 2]), l = Math.hypot(a[0], a[1], a[2]) || 1; sn[i * 3] = a[0] / l; sn[i * 3 + 1] = a[1] / l; sn[i * 3 + 2] = a[2] / l; } g.setAttribute('sn', new T.BufferAttribute(sn, 3));
      g.setIndex(new T.BufferAttribute(pk(m.nv < 65536 ? Uint16Array : Uint32Array, m.t, m.nt * 3), 1)); return g;
    });
    return { meta, geos };
  }
  function load(id) {
    if (cache[id]) return cache[id];
    const tex = new Promise((ok, no) => new T.TextureLoader().load(base + id + '.jpg', (t) => { t.anisotropy = 4; ok(t); }, undefined, no));
    cache[id] = Promise.all([fetch(base + id + '.bin').then((r) => { if (!r.ok) throw new Error(id); return r.arrayBuffer(); }), tex]).then(([b, t]) => { const p = parse(b); p.tex = t; p.id = id; return p; });
    cache[id].catch(() => { delete cache[id]; }); return cache[id];
  }
  function free(keep) { for (const id of Object.keys(cache)) if (keep.indexOf(id) < 0) { const p = cache[id]; delete cache[id]; p.then((o) => { o.geos.forEach((g) => g.dispose()); o.tex.dispose(); }).catch(() => {}); } }

  /* ── 자세 ── 단위 m. x 왼쪽, y 위, z 앞. L/R 손, l/r 발, g/q 오른손·왼손 자루(엄지) 방향 */
  const KEYS = ['hx', 'hy', 'hz', 'hw', 'hp', 'hr', 'sw', 'sp', 'sr', 'nw', 'np', 'nr', 'by', 'bp', 'br', 'Lx', 'Ly', 'Lz', 'Rx', 'Ry', 'Rz', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'lw', 'lp', 'rw', 'rp', 'gx', 'gy', 'gz', 'qx', 'qy', 'qz', 'ex', 'ey', 'ez', 'cx', 'cy', 'cz', 'lo', 'ro', 'kx', 'kz'];
  const IX = {}; KEYS.forEach((k, i) => { IX[k] = i; }); const NK = KEYS.length;
  const BASE = { hx: 0, hy: 0.9, hz: 0, hw: -34, hp: 5, hr: 0, sw: -4, sp: 9, sr: 0, nw: 2, np: 2, nr: 0, by: 0, bp: 0, br: 0, L: [0.17, 1.36, 0.44], R: [-0.12, 1.31, 0.29], l: [0.13, 0, 0.32], r: [-0.17, 0, -0.27], lw: 10, lp: 0, rw: -48, rp: 0, g: [0.15, 0.5, -0.8], q: [-0.15, 0.5, -0.8], e: [-0.5, -0.9, -0.2], c: [0.5, -0.9, -0.1], lo: 0, ro: 0, kx: 0, kz: 0 };
  const TRI = { L: 'L', R: 'R', l: 'l', r: 'r', g: 'g', q: 'q', e: 'e', c: 'c' };
  function vec(o, b) { const a = new Float32Array(NK); const put = (s) => { for (const k in s) { if (TRI[k]) { a[IX[k + 'x']] = s[k][0]; a[IX[k + 'y']] = s[k][1]; a[IX[k + 'z']] = s[k][2]; } else a[IX[k]] = s[k]; } }; put(BASE); if (b) put(b); if (o) put(o); return a; }

  const SW = { g: [0.05, 0.62, 0.78], R: [-0.16, 1.16, 0.36], L: [0.2, 1.28, 0.4] };      // 검
  const SP = { g: [0.12, 0.10, 1], R: [-0.24, 1.08, 0.12], L: [0.08, 1.12, 0.55], hy: 0.86 }; // 창
  const STANCE = { box: {}, kick: { hy: 0.93, hw: -40, L: [0.2, 1.42, 0.4], R: [-0.1, 1.38, 0.26] }, heavy: { hy: 0.84, hw: -22, sp: 14, L: [0.27, 1.24, 0.46], R: [-0.27, 1.2, 0.36], l: [0.2, 0, 0.28], r: [-0.25, 0, -0.25] }, blade: SW, spear: SP, claw: { hy: 0.83, sp: 18, L: [0.24, 1.18, 0.5], R: [-0.24, 1.1, 0.34], lo: 0, ro: 0 }, whip: { g: [-0.3, 0.75, 0.4], R: [-0.3, 1.05, 0.22] } };

  const wide = { lo: 1, ro: 1 };
  /* 동작: w 준비, h 맞는 순간, p 뒤따름, seq 여러 타 */
  const A = {
    jabL: { w: { hw: -30, L: [0.2, 1.34, 0.28] }, h: { hw: -52, sw: -16, hz: 0.08, L: [0.02, 1.45, 1.0], R: [-0.14, 1.36, 0.24], c: [0.6, -0.5, 0], q: [-0.9, 0.2, 0] }, tr: 'L' },
    jabR: { w: { hw: -40, R: [-0.22, 1.33, 0.14] }, h: { hw: 30, sw: 24, hz: 0.12, hy: 0.87, R: [-0.02, 1.45, 1.02], L: [0.2, 1.4, 0.24], rw: -14, rp: 26, r: [-0.17, 0.04, -0.2], e: [-0.6, -0.5, 0], g: [0.9, 0.2, 0] }, tr: 'R' },
    hookL: { w: { hw: -4, sw: 12, L: [0.46, 1.34, 0.18], c: [1, 0, 0] }, h: { hw: -64, sw: -28, hz: 0.1, L: [-0.12, 1.44, 0.7], c: [1, 0.05, 0], q: [0, 1, 0], R: [-0.14, 1.38, 0.24] }, p: { hw: -78, sw: -34, L: [-0.34, 1.4, 0.4], c: [1, 0, 0], q: [0, 1, 0] }, tr: 'L' },
    hookR: { w: { hw: -66, sw: -14, R: [-0.5, 1.34, 0.02], e: [-1, 0, 0] }, h: { hw: 42, sw: 30, hz: 0.16, R: [0.1, 1.44, 0.78], e: [-1, 0.05, 0], g: [0, 1, 0], rp: 26, rw: -5, L: [0.22, 1.4, 0.2] }, p: { hw: 62, sw: 38, R: [0.4, 1.36, 0.42], e: [-1, 0, 0], g: [0, 1, 0] }, tr: 'R' },
    upperR: { w: { hy: 0.68, hw: -58, sp: 28, R: [-0.26, 0.74, 0.1] }, h: { hy: 0.98, hw: 38, sw: 22, sp: -10, hz: 0.14, R: [0, 1.74, 0.6], e: [-0.4, -1, 0.3], g: [-0.7, 0, -0.6], rp: 30, rw: 0 }, p: { hy: 1.0, hw: 50, sw: 26, sp: -18, hz: 0.14, R: [0.06, 2.0, 0.28], e: [-0.3, -0.6, 0.8], rp: 35 }, tr: 'R' },
    upperL: { w: { hy: 0.7, hw: 14, sp: 26, L: [0.28, 0.76, 0.16] }, h: { hy: 0.98, hw: -62, sw: -22, sp: -8, hz: 0.12, L: [0, 1.74, 0.62], c: [0.4, -1, 0.3], q: [0.7, 0, -0.6] }, p: { hy: 1.0, hw: -72, sw: -26, sp: -16, L: [-0.05, 1.98, 0.3], c: [0.3, -0.6, 0.8] }, tr: 'L' },
    riseU: { w: { hy: 0.55, hw: -62, sp: 36, R: [-0.26, 0.55, 0.12] }, h: { hy: 1.02, by: 40, hw: 34, sw: 20, sp: -14, hz: 0.1, R: [0, 1.92, 0.5], e: [-0.3, -1, 0.3], l: [0.12, 0.42, 0.22], lp: 40, rp: 50, g: [-0.7, 0, -0.6] }, p: { hy: 1.04, by: 330, hw: 30, sp: -16, R: [0.02, 2.05, 0.15], l: [0.12, 0.35, 0.1], rp: 50, by2: 1 }, tr: 'R', end: 360 },
    elbow: { w: { hw: -56, R: [-0.32, 1.28, 0.06] }, h: { hw: 52, sw: 28, hz: 0.24, hy: 0.78, sp: 16, R: [0.12, 1.28, 0.5], e: [-0.1, 0.05, 1], g: [0, 1, 0], l: [0.1, 0, 0.55], rp: 30 }, tr: 'R' },
    overR: { w: { hw: -64, sw: -14, R: [-0.36, 1.62, -0.24], e: [-1, 0.2, 0], hy: 0.92 }, h: { hw: 52, sw: 30, hy: 0.76, hz: 0.26, sp: 26, R: [0.03, 1.24, 1.12], e: [-1, 0.3, 0], g: [0.9, 0.2, 0], l: [0.12, 0, 0.62], rp: 34, rw: -5 }, p: { hw: 62, sw: 34, hy: 0.72, hz: 0.28, sp: 34, R: [0.16, 0.9, 0.95], l: [0.12, 0, 0.62], rp: 36 }, tr: 'R' },
    backfist: { w: { hw: 26, sw: 24, L: [-0.32, 1.42, 0.22], c: [0.6, 0, 0.8] }, h: { hw: -84, sw: -34, hz: 0.1, L: [0.22, 1.5, 0.98], c: [0.8, 0, 0.3], q: [0, 1, 0] }, p: { hw: -100, sw: -40, L: [0.7, 1.45, 0.5], c: [0, -0.4, 0.9], q: [0, 1, 0] }, tr: 'L' },
    dpalm: { w: { hy: 0.74, hw: -10, sp: 18, L: [0.24, 1.0, 0.16], R: [-0.24, 1.0, 0.12], lo: 0.6, ro: 0.6 }, h: { hy: 0.78, hw: 0, sw: 0, sp: 14, hz: 0.26, L: [0.13, 1.3, 1.02], R: [-0.13, 1.3, 1.02], lo: 1, ro: 1, l: [0.16, 0, 0.6], g: [0.3, 1, 0], q: [-0.3, 1, 0] }, tr: 'LR' },
    hammer: { w: { hy: 0.98, hw: 0, sw: 0, sp: -18, L: [0.09, 1.98, -0.12], R: [-0.09, 1.98, -0.12], c: [1, 0, 0.5], e: [-1, 0, 0.5] }, h: { hy: 0.66, hw: 0, sw: 0, sp: 44, hz: 0.22, L: [0.08, 0.78, 0.86], R: [-0.08, 0.78, 0.86], l: [0.2, 0, 0.55] }, p: { hy: 0.6, hw: 0, sp: 52, hz: 0.24, L: [0.09, 0.42, 0.7], R: [-0.09, 0.42, 0.7], l: [0.2, 0, 0.55] }, tr: 'LR' },
    tackle: { w: { hy: 0.68, hw: -52, sp: 28, hz: -0.1 }, h: { hy: 0.68, hw: 62, sw: 18, sp: 34, hp: 14, hz: 0.36, R: [0.12, 1.02, 0.34], e: [-0.2, 0.1, 1], L: [0.3, 1.05, 0.02], l: [0.1, 0, 0.62], rp: 40, rw: 0 }, tr: 'B' },
    headb: { w: { sp: -28, hp: -8, np: -20, L: [0.42, 1.1, 0.0], R: [-0.42, 1.1, 0.0] }, h: { hw: 0, sw: 0, sp: 40, hp: 18, np: 34, hz: 0.3, hy: 0.84, L: [0.42, 0.9, -0.12], R: [-0.42, 0.9, -0.12], l: [0.12, 0, 0.55] }, p: { hw: 0, sp: 18, hp: 6, np: 4, hz: 0.26, hy: 0.95, L: [0.4, 0.95, -0.1], R: [-0.4, 0.95, -0.1] }, tr: 'H' },
    frontK: { w: { hw: 6, sp: 0, r: [-0.08, 0.62, 0.3], rw: 0, rp: 10, l: [0.09, 0, 0.12], hy: 0.92 }, h: { hw: 30, sw: -14, sp: -18, hz: 0.14, hy: 0.92, r: [-0.02, 1.04, 1.12], rw: 0, rp: -62, l: [0.09, 0, 0.1], L: [0.28, 1.3, 0.3], R: [-0.36, 1.05, 0.02] }, p: { hw: 10, sp: -4, r: [-0.08, 0.6, 0.4], rw: 0, rp: 10, l: [0.09, 0, 0.12], hy: 0.92 }, tr: 'r' },
    roundK: { w: { hw: -52, r: [-0.36, 0.42, -0.12], rw: -30, rp: 30, l: [0.09, 0, 0.16], lw: 40 }, h: { hw: 78, sw: -30, hr: -26, sp: 0, hz: 0.08, hy: 0.95, r: [0.02, 1.56, 0.98], rw: 60, rp: 42, l: [0.08, 0, 0.06], lw: 80, L: [0.28, 1.34, 0.14], R: [-0.46, 1.0, -0.1], kx: 1, kz: 0.2 }, p: { hw: 120, sw: -34, hr: -14, hy: 0.93, r: [0.5, 1.1, 0.5], rw: 110, rp: 40, l: [0.08, 0, 0.06], lw: 90, kx: 1, kz: 0 }, tr: 'r' },
    lowK: { w: { hw: -50, r: [-0.34, 0.25, -0.1], rw: -20, l: [0.09, 0, 0.18], lw: 30 }, h: { hw: 66, sw: -26, sp: 8, hr: -8, hy: 0.84, hz: 0.06, r: [0.05, 0.26, 1.02], rw: 60, rp: 36, l: [0.1, 0, 0.12], lw: 70, R: [-0.42, 1.0, 0], kx: 0.8, kz: 0.6 }, tr: 'r' },
    sweep: { w: { hy: 0.42, hw: -30, by: 175, sp: 34, r: [-0.2, 0.05, 0.4], l: [0.12, 0, 0.1], L: [0.4, 0.5, 0.2], R: [-0.4, 0.6, 0] }, h: { hy: 0.38, by: 360, hw: 70, sw: -20, sp: 30, r: [0.02, 0.07, 1.12], rw: 70, rp: 40, l: [0.12, 0, 0.02], lw: 60, L: [0.45, 0.6, 0], R: [-0.4, 0.12, -0.2], kx: 0.8, kz: 0.5 }, tr: 'r', end: 360 },
    sideK: { w: { hw: 40, r: [-0.05, 0.62, 0.22], rw: 60, hy: 0.93, l: [0.08, 0, 0.1], lw: 50 }, h: { hw: 82, sw: -36, hr: -38, hz: 0.16, hy: 0.93, r: [0, 1.12, 1.32], rw: 85, rp: 0, l: [0.06, 0, 0.12], lw: 95, L: [0.24, 1.3, -0.1], R: [-0.3, 1.15, 0.1], kx: 0.8, kz: 0.4 }, p: { hw: 50, hr: -12, r: [0, 0.6, 0.4], rw: 60, l: [0.08, 0, 0.1], lw: 50 }, tr: 'r' },
    spinK: { w: { hw: -20, by: 170, r: [-0.2, 0.35, 0.1], l: [0.08, 0, 0.1], hy: 0.9, sp: 14 }, h: { by: 360, hw: 74, sw: -30, hr: -26, hz: 0.1, hy: 0.95, r: [0, 1.4, 1.05], rw: 80, rp: 20, l: [0.07, 0, 0.08], lw: 80, L: [0.3, 1.35, 0], R: [-0.46, 1.05, -0.1], kx: 1, kz: 0.2 }, p: { by: 400, hw: 90, hr: -12, r: [0.45, 0.9, 0.5], rw: 110, l: [0.07, 0, 0.08], lw: 90, kx: 1, kz: 0 }, tr: 'r', end: 360 },
    axeK: { w: { hw: 24, sp: -12, hy: 0.98, r: [-0.02, 1.86, 0.52], rp: -10, rw: 0, l: [0.09, 0, 0.05], L: [0.36, 1.2, 0.2], R: [-0.4, 1.1, 0] }, h: { hw: 24, sp: 24, hy: 0.86, hz: 0.12, r: [-0.02, 0.86, 1.05], rp: -30, rw: 0, l: [0.09, 0, 0.08] }, p: { hw: 16, sp: 28, hy: 0.8, hz: 0.18, r: [-0.05, 0.05, 0.75], rw: 0, l: [0.09, 0, 0.02] }, tr: 'r' },
    knee: { w: { hw: -40, r: [-0.16, 0.12, -0.32], rp: 40, L: [0.2, 1.42, 0.6], R: [-0.14, 1.42, 0.55] }, h: { hw: 24, sp: -14, hz: 0.24, hy: 0.99, r: [-0.02, 0.62, 0.3], rp: 60, rw: 0, l: [0.09, 0, 0.12], L: [0.2, 1.05, 0.34], R: [-0.22, 1.0, 0.28], kz: 0.6 }, tr: 'k' },
    fknee: { w: { hy: 0.66, sp: 24, hw: -30 }, h: { hw: 26, sp: -8, hz: 0.3, hy: 1.02, r: [-0.02, 0.68, 0.36], rp: 60, rw: 0, l: [0.1, 0.12, -0.42], lp: 50, L: [0.24, 1.5, 0.1], R: [-0.3, 1.15, -0.1], kz: 0.6 }, tr: 'k' },
    hopK: { w: { hy: 0.62, sp: 26 }, h: { hw: 28, sp: -24, hz: 0.12, hy: 1.02, r: [0, 1.42, 0.86], rp: 20, rw: 0, l: [0.1, 0.2, -0.1], lp: 40, L: [0.42, 1.3, 0], R: [-0.46, 1.1, -0.1] }, tr: 'r' },
    flipK: { w: { hy: 0.52, sp: 30, L: [0.3, 0.8, -0.2], R: [-0.3, 0.8, -0.2] }, h: { hy: 1.1, bp: -112, hw: 0, sw: 0, sp: -16, r: [-0.1, 0.02, 0.1], rp: 50, rw: 0, l: [0.12, 0.3, 0.3], lp: 40, L: [0.36, 1.5, 0], R: [-0.36, 1.5, 0] }, p: { hy: 0.86, bp: -330, hw: -10, sp: 20, r: [-0.14, 0.2, 0.1], l: [0.14, 0.25, 0.2], L: [0.4, 1.2, 0.1], R: [-0.4, 1.2, 0.1] }, tr: 'r', endp: -360 },
    slideK: { w: { hy: 0.5, sp: 24, hz: 0.1 }, h: { hy: 0.17, hz: 0.1, hw: 30, hp: -44, sp: -8, np: 40, r: [0, 0.09, 1.1], rp: -30, rw: 0, l: [0.14, 0.04, 0.42], L: [0.2, 0.85, 0.3], R: [-0.34, 0.1, -0.4] }, tr: 'r' },
    stomp: { w: { hy: 0.97, hw: 8, r: [-0.1, 0.66, 0.36], rw: 0, l: [0.12, 0, 0.05], sp: -10, L: [0.42, 1.3, 0.1], R: [-0.42, 1.3, 0.1] }, h: { hy: 0.72, hw: 14, hz: 0.18, sp: 26, r: [-0.09, 0, 0.6], rw: 0, l: [0.14, 0, -0.05], L: [0.5, 0.9, 0.2], R: [-0.5, 0.9, 0.2] }, tr: 'r' },
    groundP: { w: { hy: 0.94, hw: -40, sp: -16, R: [-0.24, 1.96, -0.12], e: [-1, 0, 0.4] }, h: { hy: 0.42, hw: 30, sw: 16, sp: 54, hz: 0.18, R: [-0.02, 0.1, 0.72], L: [0.36, 0.7, 0.2], l: [0.16, 0, 0.5], rp: 45 }, tr: 'R' },
    dJab: { w: { hy: 0.54, sp: 22, hw: -30, L: [0.2, 0.92, 0.3], R: [-0.1, 0.96, 0.28] }, h: { hy: 0.52, sp: 20, hw: -48, sw: -14, hz: 0.06, L: [0.02, 0.98, 0.98], R: [-0.1, 0.98, 0.26], c: [0.6, -0.4, 0] }, tr: 'L' },
    jumpP: { w: { hy: 0.96, R: [-0.3, 1.8, -0.1], l: [0.12, 0.3, 0.2], r: [-0.12, 0.2, -0.2] }, h: { hy: 0.96, hw: 40, sp: 28, R: [0, 1.0, 0.86], l: [0.12, 0.34, 0.1], r: [-0.12, 0.2, -0.3] }, tr: 'R' },
    jumpK: { w: { hy: 0.98, r: [-0.08, 0.5, 0.2], l: [0.12, 0.3, 0] }, h: { hy: 0.98, hw: 40, sp: -6, r: [0, 0.6, 1.1], rp: 10, rw: 0, l: [0.12, 0.4, -0.05], R: [-0.4, 1.2, -0.1] }, tr: 'r' },
    cast: { w: { hy: 0.84, hw: -64, sw: -10, R: [-0.34, 1.12, -0.12], L: [-0.12, 1.16, 0.0], ro: 0.5, lo: 0.5 }, h: { hy: 0.8, hw: 34, sw: 14, hz: 0.12, sp: 12, R: [0.0, 1.32, 0.96], L: [0.08, 1.3, 0.88], ro: 1, lo: 1, g: [0.2, 1, 0], q: [-0.2, 1, 0], l: [0.14, 0, 0.5] }, tr: 'R' },
    roar: { w: { hy: 0.7, hw: 0, sw: 0, sp: 40, np: 20, L: [0.1, 1.0, 0.34], R: [-0.1, 1.0, 0.34], c: [1, 0, 0], e: [-1, 0, 0] }, h: { hy: 0.93, hw: 0, sw: 0, sp: -20, np: -26, L: [0.64, 1.12, 0.12], R: [-0.64, 1.12, 0.12], c: [0.6, -0.4, -0.7], e: [-0.6, -0.4, -0.7], l: [0.24, 0, 0.2], r: [-0.24, 0, -0.15], lw: 25, rw: -25, g: [0, 0.6, 0.5], q: [0, 0.6, 0.5] }, tr: '' },
    grab: { w: { hy: 0.84, L: [0.34, 1.3, 0.3], R: [-0.34, 1.3, 0.28], lo: 1, ro: 1 }, h: { hy: 0.84, hw: -6, sw: 0, hz: 0.2, sp: 14, L: [0.2, 1.34, 0.82], R: [-0.2, 1.34, 0.82], lo: 1, ro: 1, l: [0.14, 0, 0.5], g: [0.3, 1, 0], q: [-0.3, 1, 0] }, tr: '' },
    slashH: { w: { hw: -66, sw: -16, R: [-0.52, 1.46, -0.04], g: [-0.5, 0.55, -0.65], e: [-1, -0.2, 0] }, h: { hw: 38, sw: 26, hz: 0.14, hy: 0.84, R: [0.04, 1.3, 0.78], g: [0.18, 0.05, 1], e: [-0.8, -0.6, 0], rp: 24, rw: -8 }, p: { hw: 58, sw: 36, hy: 0.82, R: [0.46, 1.08, 0.34], g: [0.95, -0.25, 0.1], e: [-0.4, -0.6, 0.6], rp: 26 }, tr: 'W' },
    slashH2: { w: { hw: 34, sw: 24, R: [0.38, 1.36, 0.22], g: [0.85, 0.35, -0.4], e: [-0.2, -0.3, 1] }, h: { hw: -26, sw: -6, hz: 0.14, hy: 0.84, R: [-0.12, 1.3, 0.82], g: [-0.12, 0.05, 1], e: [-0.6, -0.6, 0.4] }, p: { hw: -60, sw: -20, R: [-0.6, 1.2, 0.26], g: [-1, 0, 0.1], e: [-0.6, -0.7, 0] }, tr: 'W' },
    slashU: { w: { hy: 0.66, hw: -58, sp: 26, R: [-0.36, 0.72, 0.08], g: [-0.25, -0.75, -0.55] }, h: { hy: 0.96, hw: 26, sw: 16, hz: 0.12, sp: -8, R: [0, 1.5, 0.74], g: [0, 0.6, 0.8], rp: 26, rw: 0 }, p: { hy: 0.99, hw: 40, sw: 22, sp: -18, R: [0.1, 1.98, 0.14], g: [0.05, 0.9, -0.4], e: [-0.8, 0, 0.6], rp: 30 }, tr: 'W' },
    slashD: { w: { hy: 0.98, hw: -14, sp: -16, R: [-0.09, 1.96, -0.12], L: [0.04, 1.86, -0.06], g: [0, 0.35, -0.95], e: [-1, 0, 0.5], c: [1, 0, 0.5] }, h: { hy: 0.74, hw: 10, sw: 6, hz: 0.22, sp: 24, R: [-0.02, 1.12, 0.8], L: [0.05, 1.05, 0.66], g: [0, 0.02, 1], l: [0.14, 0, 0.56], rp: 30 }, p: { hy: 0.68, hw: 12, hz: 0.24, sp: 38, R: [0, 0.68, 0.66], L: [0.06, 0.66, 0.54], g: [0.05, -0.62, 0.8], l: [0.14, 0, 0.56], rp: 32 }, tr: 'W' },
    thrust: { w: { hw: -70, sw: -12, R: [-0.3, 1.2, -0.24], g: [0.05, 0.06, 1], e: [-0.8, -0.3, -0.5] }, h: { hw: 44, sw: 24, hz: 0.26, hy: 0.78, sp: 14, R: [0, 1.26, 0.92], g: [0, 0.02, 1], e: [-0.7, -0.6, 0], l: [0.12, 0, 0.6], rp: 32, rw: -5, L: [0.34, 1.2, -0.1] }, tr: 'W' },
    thrustD: { w: { hy: 0.68, hw: -78, sw: -16, sp: 22, hz: -0.12, R: [-0.34, 1.05, -0.34], g: [0.05, 0.02, 1], e: [-0.8, -0.2, -0.6], L: [0.1, 1.1, 0.42] }, h: { hw: 52, sw: 28, hz: 0.36, hy: 0.64, sp: 20, R: [0, 1.12, 1.04], g: [0, 0.03, 1], e: [-0.7, -0.6, 0], l: [0.12, 0, 0.76], r: [-0.16, 0, -0.5], rp: 45, rw: -5, L: [0.5, 1.05, -0.3] }, tr: 'W' },
    spinS: { w: { by: 160, hy: 0.8, R: [-0.6, 1.15, 0.05], g: [-1, 0, 0.1], sp: 14 }, h: { by: 360, hw: 34, sw: 22, hy: 0.82, hz: 0.14, R: [-0.02, 1.2, 0.8], g: [0.1, 0, 1], l: [0.14, 0, 0.42] }, p: { by: 400, hw: 40, sw: 26, hy: 0.82, R: [0.5, 1.05, 0.3], g: [0.95, -0.2, 0] }, tr: 'W', end: 360 },
    lowS: { w: { hy: 0.5, hw: -62, sp: 26, R: [-0.56, 0.62, 0], g: [-0.95, 0.1, -0.2], e: [-1, 0.3, 0] }, h: { hy: 0.46, hw: 30, sw: 22, sp: 34, hz: 0.12, R: [0, 0.36, 0.76], g: [0.12, -0.1, 1], l: [0.18, 0, 0.44], rp: 45 }, p: { hy: 0.5, hw: 50, sw: 30, sp: 30, R: [0.5, 0.42, 0.34], g: [0.95, 0, 0.1], rp: 45, l: [0.18, 0, 0.44] }, tr: 'W' },
    clawR: { w: { hw: -58, R: [-0.46, 1.62, 0.0], e: [-1, 0, 0] }, h: { hw: 40, sw: 26, hz: 0.14, hy: 0.82, R: [0.03, 1.34, 0.9], e: [-0.9, -0.2, 0], g: [0.6, 0.7, 0] }, p: { hw: 56, sw: 34, hy: 0.8, R: [0.4, 0.94, 0.4], g: [0.6, 0.7, 0] }, tr: 'R' },
    clawL: { w: { hw: 6, L: [0.46, 1.58, 0.05], c: [1, 0, 0] }, h: { hw: -60, sw: -24, hz: 0.12, hy: 0.82, L: [-0.02, 1.32, 0.92], c: [0.9, -0.2, 0], q: [-0.6, 0.7, 0] }, p: { hw: -74, sw: -30, L: [-0.38, 0.96, 0.4], q: [-0.6, 0.7, 0] }, tr: 'L' },
    clawU: { w: { hy: 0.58, hw: -56, sp: 32, R: [-0.34, 0.5, 0.1], L: [0.3, 0.6, 0.2] }, h: { hy: 0.98, hw: 34, sw: 20, sp: -12, hz: 0.14, R: [0, 1.62, 0.72], L: [0.24, 1.5, 0.6], rp: 34 }, p: { hy: 1.02, hw: 48, sp: -20, R: [0.12, 2.05, 0.2], L: [0.32, 1.9, 0.15], rp: 36 }, tr: 'LR' },
    clawD: { w: { hy: 0.96, hw: -20, sp: -16, R: [-0.24, 2.0, -0.05], L: [0.24, 1.96, 0], e: [-1, 0, 0.4], c: [1, 0, 0.4] }, h: { hy: 0.7, hw: 12, hz: 0.28, sp: 30, R: [-0.09, 1.15, 0.96], L: [0.14, 1.2, 0.9], l: [0.14, 0, 0.62], rp: 34 }, p: { hy: 0.64, hw: 14, hz: 0.3, sp: 42, R: [-0.05, 0.62, 0.72], L: [0.16, 0.66, 0.68], l: [0.14, 0, 0.62], rp: 36 }, tr: 'LR' },
    clawX: { w: { hy: 0.86, hw: 0, sp: -8, L: [0.62, 1.6, 0], R: [-0.62, 1.6, 0], c: [1, 0, -0.3], e: [-1, 0, -0.3] }, h: { hy: 0.76, hw: 0, sw: 0, hz: 0.24, sp: 22, L: [-0.08, 1.25, 0.92], R: [0.08, 1.2, 0.95], c: [1, 0, 0], e: [-1, 0, 0] }, p: { hy: 0.74, hw: 0, sp: 28, L: [-0.42, 0.95, 0.5], R: [0.42, 0.9, 0.5], hz: 0.24 }, tr: 'LR' },
    whipH: { like: 'slashH2', tr: '' }, whipD: { like: 'slashD', tr: '' }, whipX: { seq: ['slashH2', 'slashH', 'slashD'], tr: '' },
    rush: { seq: ['jabR', 'hookL', 'elbow', 'upperL', 'overR'], tr: 'LR' }, kickRush: { seq: ['frontK', 'roundK', 'lowK', 'spinK'], tr: 'r' }, clawRush: { seq: ['clawR', 'clawL', 'clawR', 'clawL', 'clawX'], tr: 'LR' },
    triS: { seq: ['slashH', 'slashH2', 'slashD'], tr: 'W' }, triT: { seq: ['thrust', 'thrust', 'thrust', 'thrustD'], tr: 'W' },
    raStart: { like: 'grab', tr: '' }
  };
  for (const k in A) if (A[k].like) A[k] = Object.assign({}, A[A[k].like], { tr: A[k].tr });
  const RA_SEQ = { box: ['jabR', 'hookL', 'elbow', 'knee', 'upperL', 'roundK', 'overR'], kick: ['frontK', 'roundK', 'lowK', 'spinK', 'knee', 'roundK', 'flipK'], heavy: ['hookR', 'hookL', 'dpalm', 'headb', 'upperL', 'upperR', 'hammer'], blade: ['slashH', 'slashH2', 'slashU', 'slashD', 'spinS', 'thrust', 'slashD'], spear: ['thrust', 'thrust', 'slashH2', 'thrust', 'slashU', 'spinS', 'thrustD'], claw: ['clawR', 'clawL', 'clawX', 'clawR', 'clawL', 'clawU', 'clawD'], whip: ['slashH2', 'slashH', 'slashD', 'slashH2', 'slashH', 'upperR', 'slashD'] };

  /* 그 밖의 자세 */
  const O = {
    crouch: { hy: 0.5, hz: -0.04, sp: 26, hp: 12, L: [0.18, 0.98, 0.42], R: [-0.12, 0.94, 0.3], l: [0.17, 0, 0.28], r: [-0.2, 0, -0.24], rp: 28 },
    guard: { hw: -22, sp: 8, hy: 0.86, L: [0.1, 1.5, 0.36], R: [-0.07, 1.46, 0.34], c: [0.35, -1, 0.3], e: [-0.35, -1, 0.3], np: 12, hz: -0.05 },
    guardL: { hy: 0.5, sp: 24, hp: 8, hz: -0.06, L: [0.12, 1.02, 0.42], R: [-0.08, 0.94, 0.38], np: 10, rp: 28, l: [0.17, 0, 0.3], r: [-0.2, 0, -0.24] },
    hitH1: { hy: 0.9, hz: -0.12, hw: -62, sw: -22, sp: -16, np: -26, nw: -36, L: [0.36, 1.2, 0.3], R: [-0.4, 1.1, 0.12] },
    hitH2: { hy: 0.9, hz: -0.12, hw: 6, sw: 20, sp: -18, np: -22, nw: 40, L: [0.42, 1.14, 0.12], R: [-0.3, 1.2, 0.3] },
    hitM: { hy: 0.8, hz: -0.18, hw: -20, sp: 42, np: 14, L: [0.14, 0.98, 0.26], R: [-0.12, 0.96, 0.24], c: [1, 0, 0], e: [-1, 0, 0] },
    hitL: { hy: 0.74, hz: -0.05, hw: -48, sp: 22, sr: 12, L: [0.36, 1.05, 0.3], R: [-0.32, 1.0, 0.2], l: [0.2, 0, 0.12] },
    crum: { hy: 0.44, hz: -0.08, hw: -14, sp: 34, np: 24, L: [0.16, 0.6, 0.3], R: [-0.14, 0.62, 0.28], l: [0.16, 0.05, -0.12], r: [-0.18, 0.05, -0.2], lp: 60, rp: 60, c: [1, -0.4, 0], e: [-1, -0.4, 0] },
    air: { hy: 0.5, bp: -78, hw: -10, sw: 0, sp: -14, np: -14, L: [0.5, 1.2, 0.3], R: [-0.52, 1.1, 0.24], l: [0.2, 0.2, 0.34], r: [-0.18, 0.06, 0.1], lp: 30, rp: 40 },
    airT: { hy: 0.5, bp: -96, hw: 0, sp: 10, L: [0.6, 1.4, 0.2], R: [-0.6, 1.3, 0.2], l: [0.3, 0.14, 0.2], r: [-0.3, 0.12, 0.2], lp: 30, rp: 40 },
    splat: { hy: 0.86, bp: -10, hw: 0, sw: 0, sp: -6, np: 18, L: [0.62, 1.4, -0.08], R: [-0.62, 1.3, -0.08], l: [0.2, 0.12, 0.05], r: [-0.18, 0.05, 0.02], lp: 40, rp: 40, lw: 20, rw: -20 },
    down: { hy: 0.13, bp: -88, hw: -6, sw: 0, sp: 4, np: 6, L: [0.55, 1.12, -0.02], R: [-0.6, 0.98, -0.02], l: [0.2, 0.06, 0.06], r: [-0.16, 0.12, 0.34], lp: 30, rp: 30, lw: 24, rw: -20 },
    roll: { hy: 0.32, bp: -180, hw: 0, sp: 60, np: 40, L: [0.2, 0.7, 0.4], R: [-0.2, 0.7, 0.4], l: [0.14, 0.45, 0.4], r: [-0.14, 0.45, 0.4] },
    dash: { hy: 0.84, hz: 0.08, sp: 22, hp: 12, hw: -14, L: [0.2, 1.2, 0.42], R: [-0.22, 1.1, 0.1] },
    bdash: { hy: 0.84, hz: -0.05, sp: -2, hp: -6, L: [0.16, 1.42, 0.42] },
    jsq: { hy: 0.6, sp: 26, L: [0.3, 0.8, -0.1], R: [-0.3, 0.8, -0.2] },
    jump: { hy: 0.98, sp: 6, l: [0.12, 0.3, 0.16], r: [-0.14, 0.18, -0.16], lp: 30, rp: 40, L: [0.36, 1.4, 0.3], R: [-0.36, 1.3, 0.1] },
    held: { hy: 0.9, hz: 0, hw: 0, sw: 0, sp: -10, np: -20, L: [0.24, 1.35, 0.4], R: [-0.24, 1.3, 0.4], c: [1, 0, 0], e: [-1, 0, 0] },
    tHold: { hy: 0.84, hw: 0, sw: 0, hz: 0.1, sp: 12, L: [0.18, 1.4, 0.6], R: [-0.18, 1.4, 0.6], lo: 1, ro: 1 },
    tLift: { hy: 0.94, hw: -20, sp: -20, L: [0.14, 1.95, 0.35], R: [-0.2, 1.9, 0.3], lo: 1, ro: 1 },
    tThrow: { hy: 0.7, hw: 40, sw: 20, sp: 40, hz: 0.2, L: [0.1, 0.7, 0.9], R: [-0.14, 0.7, 0.9], lo: 1, ro: 1, l: [0.14, 0, 0.5] },
    lifted: { hy: 1.35, bp: -80, hw: 0, sp: -16, L: [0.6, 1.2, 0.2], R: [-0.6, 1.2, 0.2], l: [0.2, 0.2, 0.3], r: [-0.2, 0.1, 0.1] },
    win1: { hy: 0.96, hw: -8, sw: 0, sp: -8, np: -8, R: [-0.24, 2.05, 0.1], L: [0.26, 0.95, 0.12], e: [-1, 0, 0.3], g: [0.2, 0, -1], l: [0.14, 0, 0.1], r: [-0.16, 0, -0.06], rw: -25 },
    win2: { hy: 0.96, hw: 0, sw: 0, sp: 2, L: [-0.12, 1.22, 0.3], R: [0.1, 1.16, 0.34], c: [1, -0.3, 0.2], e: [-1, -0.3, 0.2], l: [0.16, 0, 0.06], r: [-0.16, 0, 0], rw: -22, lw: 20 },
    win3: { hy: 0.86, hw: 0, sw: 0, sp: -14, np: -20, L: [0.5, 1.5, 0.2], R: [-0.5, 1.5, 0.2], c: [0.6, -1, 0], e: [-0.6, -1, 0], q: [-0.4, 0.8, 0], g: [0.4, 0.8, 0], l: [0.26, 0, 0.1], r: [-0.26, 0, -0.05], lw: 25, rw: -25 },
    winS: { hy: 0.95, hw: -20, sp: 0, R: [-0.34, 1.1, 0.3], g: [-0.2, -0.95, 0.35], L: [0.28, 0.98, 0.06], l: [0.12, 0, 0.12], r: [-0.16, 0, -0.06], rw: -30 },
    intro1: { hy: 0.94, hw: -10, sp: 14, np: 14, L: [0.1, 1.08, 0.34], R: [-0.08, 1.08, 0.36], c: [1, 0, 0], e: [-1, 0, 0], q: [0, 1, 0], g: [0, 1, 0], l: [0.14, 0, 0.12], r: [-0.16, 0, -0.06], rw: -25 }
  };
  const WIN = { box: 'win1', kick: 'win2', heavy: 'win3', blade: 'winS', spear: 'win1', claw: 'win3', whip: 'win2' };

  const ease = { o: (u) => 1 - (1 - u) * (1 - u) * (1 - u), i: (u) => u * u * u, io: (u) => u * u * (3 - 2 * u), l: (u) => u };
  const cl = (x, a, b) => (x < a ? a : x > b ? b : x);
  const mixV = (o, a, b, u) => { for (let i = 0; i < NK; i++) o[i] = a[i] + (b[i] - a[i]) * u; return o; };

  /* ── 자연스러운 관절 ──
     1) 순서: 골반 → 허리 → 어깨 → 손발 순으로 힘이 전달되게 부위마다 시간을 어긋나게 섞음
     2) 호: 손은 어깨, 발은 골반 관절을 중심으로 둥글게 움직임(직선으로 가로지르지 않음)
     3) 용수철: 부위마다 무게가 다른 감쇠 용수철로 따라가 끊김 없이 이어지고 끝에서 살짝 넘쳤다 돌아옴
     4) 디딤발: 바닥을 짚은 발은 세계에 고정, 몸이 멀어지면 한 발씩 들어 옮김 */
  const LEAD = new Float32Array(NK).fill(1), OM = new Float32Array(NK).fill(62), ZE = new Float32Array(NK).fill(1), ANG = ['by', 'bp', 'br', 'hw'].map((k) => IX[k]);
  const grp = (ks, l, o, z) => ks.forEach((k) => { LEAD[IX[k]] = l; OM[IX[k]] = o; ZE[IX[k]] = z; });
  grp(['hx', 'hy', 'hz', 'hw', 'hp', 'hr'], 1.45, 58, 0.92); grp(['by', 'bp', 'br'], 1, 95, 1); grp(['sw', 'sp', 'sr'], 1.22, 50, 0.78); grp(['nw', 'np', 'nr'], 1.1, 34, 0.7); grp(['Lx', 'Ly', 'Lz', 'Rx', 'Ry', 'Rz'], 1, 78, 0.8); grp(['lx', 'ly', 'lz', 'rx', 'ry', 'rz'], 1.12, 84, 0.95); grp(['lw', 'lp', 'rw', 'rp'], 1.2, 60, 0.9); grp(['gx', 'gy', 'gz', 'qx', 'qy', 'qz'], 1, 62, 0.8); grp(['ex', 'ey', 'ez', 'cx', 'cy', 'cz', 'kx', 'kz'], 1.1, 46, 1);
  const LIMB = [['L', 0.17, 0.5, 0], ['R', -0.17, 0.5, 0], ['l', 0.09, -0.02, 1], ['r', -0.09, -0.02, 1]].map((q) => ({ x: IX[q[0] + 'x'], y: IX[q[0] + 'y'], z: IX[q[0] + 'z'], cx: q[1], cy: q[2], leg: q[3] }));
  function flow(o, a, b, u, tuck) {
    for (let i = 0; i < NK; i++) { const w = u * LEAD[i]; o[i] = a[i] + (b[i] - a[i]) * (w > 1 ? 1 : w); }
    for (const q of LIMB) {
      if (q.leg && a[q.y] < 0.14 && b[q.y] < 0.14) continue; const w = Math.min(1, u * LEAD[q.x]); if (w <= 0 || w >= 1) continue;
      let ax = a[q.x] - q.cx - a[IX.hx], ay = a[q.y] - q.cy - a[IX.hy], az = a[q.z] - a[IX.hz], bx = b[q.x] - q.cx - b[IX.hx], by = b[q.y] - q.cy - b[IX.hy], bz = b[q.z] - b[IX.hz]; const la = Math.hypot(ax, ay, az) || 1e-4, lb = Math.hypot(bx, by, bz) || 1e-4, d = (ax * bx + ay * by + az * bz) / la / lb; if (d > 0.995 || d < -0.9) continue;
      const th = Math.acos(d), si = Math.sin(th), k1 = Math.sin((1 - w) * th) / si / la, k2 = Math.sin(w * th) / si / lb, L = (la + (lb - la) * w) * (1 - (tuck || 0) * (q.leg ? 0.2 : 0.1) * Math.sin(w * Math.PI));
      o[q.x] = (ax * k1 + bx * k2) * L + q.cx + o[IX.hx]; o[q.y] = Math.max(0, (ay * k1 + by * k2) * L + q.cy + o[IX.hy]); o[q.z] = (az * k1 + bz * k2) * L + o[IX.hz];
    } return o;
  }

  /* ── 3D 인물 ── */
  function make(p, c) {
    const { meta } = p, root = new T.Group(), CHD = window.BF_DATA.CH[c]; const J = {}, idx = {}; meta.joints.forEach((n, i) => { idx[n] = i; });
    const rest = meta.rest.map((r) => V(r[0] * 0.1, r[1] * 0.1, r[2] * 0.1)); const bones = meta.rest.map((r, i) => { const b = new T.Bone(), q = meta.parent[i]; b.name = meta.joints[i]; b.position.copy(rest[i]); if (q >= 0) b.position.sub(rest[q]); J[b.name] = b; return b; });
    bones.forEach((b, i) => (meta.parent[i] < 0 ? root : bones[meta.parent[i]]).add(b)); root.updateMatrixWorld(true); const skel = new T.Skeleton(bones);
    const col = new T.Color(CHD.col), c2 = new T.Color(CHD.c2);
    const U = { map: { value: p.tex }, L: { value: LIGHT }, rim: { value: c2.clone().lerp(new T.Color('#fff'), 0.3) }, aura: { value: col.clone() }, auraK: { value: 0 }, flash: { value: 0 }, flashC: { value: new T.Color('#fff') }, dot_: { value: 5 }, dim: { value: 1 } }, OU = { ow: { value: 0.0024 }, col: { value: new T.Color(0.035, 0.025, 0.06) } }, SU = { L: { value: LIGHT }, a: { value: 0.42 } };
    const body = new T.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, skinning: true, side: T.DoubleSide }), ink = new T.ShaderMaterial({ uniforms: OU, vertexShader: OVS, fragmentShader: 'uniform vec3 col; void main(){gl_FragColor=vec4(col,1.);}', skinning: true, side: T.BackSide });
    const shd = new T.ShaderMaterial({ uniforms: SU, vertexShader: SVS, fragmentShader: 'uniform float a; void main(){gl_FragColor=vec4(.05,.02,.10,a);}', skinning: true, transparent: true, depthWrite: false, side: T.DoubleSide, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const glow = new T.MeshBasicMaterial({ vertexColors: true, skinning: true, side: T.DoubleSide }); const meshes = [];
    p.geos.forEach((g, i) => {
      const uv = meta.mesh[i].uv !== undefined, add = (m, o) => { const s = new T.SkinnedMesh(g, m); s.bind(skel, new T.Matrix4()); s.frustumCulled = false; s.renderOrder = o; root.add(s); meshes.push(s); return s; };
      if (uv) { add(body, 1); add(ink, 1); const s = add(shd, 0); s.userData.sh = 1; } else add(glow, 1);
    });
    const S = rest[idx.hip].y / 0.965, RP = {}; for (const n in idx) RP[n] = rest[idx[n]];
    // 기준 틀
    const m4 = new T.Matrix4(), t1 = V(), t2 = V(), t3 = V(), fz = (d, z, q) => { t1.copy(d).normalize(); t2.copy(z).addScaledVector(t1, -z.dot(t1)); if (t2.lengthSq() < 1e-9) t2.set(0, 0, 1).addScaledVector(t1, -t1.z); t2.normalize(); t3.crossVectors(t2, t1); m4.makeBasis(t1, t3, t2); return q.setFromRotationMatrix(m4); };
    const limb = {}; for (const x of ['L', 'R']) {
      const a = RP['la' + x].clone().sub(RP['ua' + x]), b = RP['ha' + x].clone().sub(RP['la' + x]), r0 = V().crossVectors(a, b); const la = RP['ll' + x].clone().sub(RP['ul' + x]), lb = RP['ft' + x].clone().sub(RP['ll' + x]), z = V(0, 0, 1), lr = V().crossVectors(la, z);
      const H = meta.hand[x].map((v) => V(v[0], v[1], v[2])), D = H[0], N = H[1], Th = H[2], Nn = V().crossVectors(D, Th), hq = Q().setFromRotationMatrix(new T.Matrix4().makeBasis(D, Th, Nn)).invert();
      const ax = V().crossVectors(D, N).normalize(), tt = V(meta.tt[x][0], meta.tt[x][1], meta.tt[x][2]).multiplyScalar(0.1).sub(RP['t1' + x]).normalize();
      limb[x] = { l1: a.length(), l2: b.length(), qa: fz(a, r0, Q()).invert(), qb: fz(b, r0, Q()).invert(), L1: la.length(), L2: lb.length(), Qa: fz(la, lr, Q()).invert(), Qb: fz(lb, V().crossVectors(lb, z), Q()).invert(), hq, ax, ta: V().crossVectors(tt, N).normalize(), tb: V().crossVectors(tt, N.clone().addScaledVector(Th, -0.5)).normalize() };
    }
    const HD = (RP.hip.y - RP.ulL.y) / S; const ankle = RP.ftL.y; const WQ = {}, WP = {}; for (const n of meta.joints) { WQ[n] = Q(); WP[n] = V(); }
    const eu = new T.Euler(), qA = Q(), qB = Q(), v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), Bq = Q(), hipC = V(), up = V(0, 1, 0);
    const E = (y, x, z) => qA.setFromEuler(eu.set(x * RAD, y * RAD, z * RAD, 'YXZ'));
    const par = {}; meta.joints.forEach((n, i) => { par[n] = meta.parent[i] < 0 ? null : meta.joints[meta.parent[i]]; });
    const fk = (n) => { const a = par[n]; if (!a) return; WP[n].copy(RP[n]).sub(RP[a]).applyQuaternion(WQ[a]).add(WP[a]); };
    const setW = (n) => { const a = par[n], b = J[n]; if (a) b.quaternion.copy(WQ[a]).invert().multiply(WQ[n]); else { b.quaternion.copy(WQ[n]); b.position.copy(WP[n]); } };
    const tgt = (o, x, y, z) => o.set(x * S, y * S, z * S).sub(hipC).applyQuaternion(Bq).add(WP.hip);
    function ik(A_, To, L1, L2, pole, d1, d2) {
      v1.copy(To).sub(A_); let D = v1.length(); const mx = (L1 + L2) * 0.998, mn = Math.abs(L1 - L2) * 1.05 + 0.02; if (D < 1e-4) { v1.set(0, -1, 0); D = 1e-4; } v1.multiplyScalar(1 / D); D = cl(D, mn, mx);
      v2.copy(pole).addScaledVector(v1, -pole.dot(v1)); if (v2.lengthSq() < 1e-6) v2.set(0.01, 0, 1).addScaledVector(v1, -v1.z); v2.normalize(); const ca = cl((L1 * L1 + D * D - L2 * L2) / (2 * L1 * D), -1, 1), sa = Math.sqrt(1 - ca * ca);
      d1.copy(v1).multiplyScalar(ca).addScaledVector(v2, sa); d2.copy(v1).multiplyScalar(D).addScaledVector(d1, -L1).normalize(); return v2;
    }
    const d1 = V(), d2 = V(), pl = V(), To = V(), nr = V(), gd = V();
    function solve(P) {
      const g = (k) => P[IX[k]]; Bq.copy(E(g('by'), g('bp'), g('br'))); WP.hip.set(g('hx') * S, g('hy') * S, g('hz') * S); hipC.set(g('hx') * S, g('hy') * S, g('hz') * S);
      WQ.hip.copy(Bq).multiply(E(g('hw'), g('hp'), g('hr'))); const sw = g('sw'), sp = g('sp'), sr = g('sr'); fk('spine'); WQ.spine.copy(WQ.hip).multiply(E(sw * 0.45, sp * 0.45, sr * 0.45)); fk('chest'); WQ.chest.copy(WQ.spine).multiply(E(sw * 0.55, sp * 0.55, sr * 0.55)); fk('neck');
      WQ.head.copy(Bq).multiply(E(g('nw'), g('np'), g('nr'))); WQ.neck.copy(WQ.chest).slerp(WQ.head, 0.5); fk('head');
      for (const x of ['L', 'R']) {
        const M = limb[x], H = x === 'L' ? 'L' : 'R', o = x === 'L' ? g('lo') : g('ro'); fk('cl' + x); tgt(To, g(H + 'x'), g(H + 'y'), g(H + 'z')); WQ['cl' + x].copy(WQ.chest); fk('ua' + x);
        // 뻗을 때 어깨도 함께 나감
        v5.copy(To).sub(WP['ua' + x]); const far = cl((v5.length() / (M.l1 + M.l2) - 0.75) / 0.35, 0, 1); if (far > 0) { v5.normalize(); v4.copy(WP['ua' + x]).sub(WP['cl' + x]).normalize(); qB.setFromUnitVectors(v4, v5); qA.identity().slerp(qB, far * 0.2); WQ['cl' + x].premultiply(qA); fk('ua' + x); }
        pl.set(g((x === 'L' ? 'c' : 'e') + 'x'), g((x === 'L' ? 'c' : 'e') + 'y'), g((x === 'L' ? 'c' : 'e') + 'z')).applyQuaternion(Bq); ik(WP['ua' + x], To, M.l1, M.l2, pl, d1, d2);
        nr.crossVectors(d1, d2); if (nr.lengthSq() < 0.004) nr.crossVectors(d1, v2).negate(); fz(d1, nr, WQ['ua' + x]).multiply(M.qa); fk('la' + x); fz(d2, nr, WQ['la' + x]).multiply(M.qb); fk('lt' + x);
        gd.set(g((x === 'L' ? 'q' : 'g') + 'x'), g((x === 'L' ? 'q' : 'g') + 'y'), g((x === 'L' ? 'q' : 'g') + 'z')).applyQuaternion(Bq).normalize(); v4.copy(d2).addScaledVector(gd, -d2.dot(gd)); if (v4.lengthSq() < 1e-3) v4.set(0, 1, 0).addScaledVector(gd, -gd.y); v4.normalize(); v5.crossVectors(v4, gd); m4.makeBasis(v4, gd, v5); WQ['ha' + x].setFromRotationMatrix(m4).multiply(M.hq);
        qB.copy(WQ['la' + x]).invert().premultiply(WQ['ha' + x]); let tw = 2 * Math.atan2(qB.x * d2.x + qB.y * d2.y + qB.z * d2.z, qB.w); tw = ((tw + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; WQ['lt' + x].setFromAxisAngle(d2, tw * 0.5).multiply(WQ['la' + x]); fk('ha' + x);
        const cu = (1 - o) * 84 + o * 16; J['f1' + x].quaternion.setFromAxisAngle(M.ax, cu * RAD); J['f2' + x].quaternion.setFromAxisAngle(M.ax, cu * 1.12 * RAD); J['t1' + x].quaternion.setFromAxisAngle(M.ta, cu * 0.5 * RAD); J['t2' + x].quaternion.setFromAxisAngle(M.tb, cu * 0.6 * RAD);
        // 다리
        const k = x === 'L' ? 'l' : 'r'; fk('ul' + x); tgt(To, g(k + 'x'), g(k + 'y'), g(k + 'z')); const yw = g(k + 'w'), pt = g(k + 'p'); WQ['ft' + x].copy(Bq).multiply(E(yw, pt, 0)); v5.set(0, ankle * 0.98, 0).applyQuaternion(qB.copy(Bq).multiply(E(yw, pt * 0.35, 0))); To.add(v5); if (pt > 0) To.y += Math.sin(pt * RAD) * 0.11 * S;
        const kk = k === 'r' ? 1 : 0; pl.set(Math.sin(yw * RAD * 0.7) + g('kx') * kk, 0.15 + g('kz') * kk, Math.cos(yw * RAD * 0.7)).applyQuaternion(Bq); ik(WP['ul' + x], To, M.L1, M.L2, pl, d1, d2); v4.copy(v2); fz(d1, nr.crossVectors(d1, v4), WQ['ul' + x]).multiply(M.Qa); fk('ll' + x); fz(d2, nr.crossVectors(d2, v4), WQ['ll' + x]).multiply(M.Qb); fk('ft' + x); WQ['to' + x].copy(WQ['ft' + x]).multiply(E(0, pt > 0 ? -Math.min(pt, 50) * 0.8 : 0, 0));
      }
      for (const n of meta.joints) { const c0 = n[0] === 'f' && (n[1] === '1' || n[1] === '2') || n[0] === 't' && (n[1] === '1' || n[1] === '2'); if (!c0) setW(n); }
    }
    /* ── 동작 재생 ── */
    const st = STANCE[CHD.st], G0 = vec(st), PO = {}; const pose = (k) => PO[k] || (PO[k] = vec(O[k], weaponKeep(st))); function weaponKeep(s) { return s.g ? { g: s.g } : {}; }
    const AN = {}; const anim = (k) => AN[k] || (AN[k] = (() => { const a = A[k] || A.jabR; if (a.seq) return { seq: a.seq.map(anim), tr: a.tr }; const wk = weaponKeep(st); return { w: vec(a.w, Object.assign({}, st, wk)), h: vec(a.h, Object.assign({}, st, wk)), p: a.p ? vec(a.p, Object.assign({}, st, wk)) : null, tr: a.tr, end: a.end || 0, endp: a.endp || 0 }; })());
    const cur = Float32Array.from(G0), from = Float32Array.from(G0), out = new Float32Array(NK), tmp = new Float32Array(NK); const Z = { key: '', n: 0, age: 0, clock: Math.random() * 10, walk: 0, vis: V(), last: 0, seqI: -1 };
    const norm = (v) => { for (const k of ['by', 'bp', 'br', 'hw']) { const i = IX[k]; v[i] = ((v[i] + 180) % 360 + 360) % 360 - 180; } }; norm(cur);
    const near = (v, k, to) => { const i = IX[k]; while (v[i] - to > 200) v[i] -= 360; while (v[i] - to < -200) v[i] += 360; };
    const snap = (key) => { if (Z.key !== key) { Z.key = key; Z.n++; Z.age = 0; from.set(cur); norm(from); return true; } return false; };
    function one(a, t, st_, ac, rc, first) {   // 한 타격 동작
      const wT = Math.max(2, st_ * 0.52); if (t < wT) flow(out, from, a.w, ease.o(t / wT), 1); else if (t < st_) flow(out, a.w, a.h, ease.i((t - wT) / (st_ - wT)) * 0.5 + (t - wT) / (st_ - wT) * 0.5, 1);
      else { const e = t - st_, hold = Math.min(ac, 3) + 1; if (e <= hold) out.set(a.h); else { const pT = a.p ? Math.max(5, rc * 0.36) : 2; if (a.p && e < hold + pT) flow(out, a.h, a.p, ease.o((e - hold) / pT), 0); else { const s = hold + (a.p ? pT : 0), u = cl((e - s) / Math.max(4, ac + rc - s), 0, 1); tmp.set(G0); tmp[IX.by] = a.end || 0; tmp[IX.bp] = a.endp || 0; flow(out, a.p || a.h, tmp, ease.io(u), 1); } } }
    }
    function update(f, g, dt) {
      const m = f.mv, t = Math.max(0, f.t - 1 + (g.al === undefined ? 1 : g.al)) + (f.st === 'atk' || f.st === 'raA' ? 1.5 : 0); Z.clock += dt; const key = f.st + (m ? m.id : '') + (f.st === 'hit' || f.st === 'block' || f.st === 'air' ? '#' + f.hs + (f.st === 'air' ? (f.tb ? 1 : 0) : '') : f.st === 'atk' ? '@' + (f.landed0 ? 1 : 0) : ''); const re = t < Z.last && (f.st === 'atk' || f.st === 'hit' || f.st === 'block' || f.st === 'dash' || f.st === 'bdash'); if (re) Z.key = ''; Z.last = t; snap(key); let sm = 0;   // sm>0 이면 목표로 부드럽게 다가감
      const go = (p, k) => { out.set(p); sm = k; }, br = Math.sin(Z.clock * 3.4);
      switch (f.st) {
        case 'atk': {
          const a = anim(m.a); if (a.seq) { const H = m.hits || [0]; let i = 0; while (i < H.length - 1 && t > m.st + H[i] + 1) i++; const q = a.seq[H.length > a.seq.length ? i % a.seq.length : i === H.length - 1 ? a.seq.length - 1 : i]; if (i === 0) one(q, t, m.st, H.length > 1 ? 3 : m.ac, m.rc, 1); else { if (Z.seqI !== i) { from.set(cur); norm(from); } const s0 = m.st + H[i - 1] + 2, s1 = m.st + H[i]; one(q, t - s0, Math.max(3, s1 - s0), 3, m.rc, 0); } Z.seqI = i; } else { Z.seqI = -1; one(a, t, m.st, m.ac, m.rc, 1); }
          if (m.air && t > m.st + m.ac) go(pose('jump'), 10); break;
        }
        case 'crouch': go(pose('crouch'), 22); break;
        case 'block': go(pose(f.crouchBlk ? 'guardL' : 'guard'), 30); { const k = Math.max(0, 1 - t / 10); out[IX.hz] -= 0.10 * k; out[IX.sp] -= 8 * k; } break;
        case 'hit': { const lv = f.hitLv, p = pose(lv === 'l' ? 'hitL' : lv === 'm' ? 'hitM' : f.hs & 1 ? 'hitH1' : 'hitH2'); const u = cl(t / 3, 0, 1); if (t < Math.max(6, f.stun * 0.55)) mixV(out, from, p, ease.o(u)); else go(f.hitLow ? pose('crouch') : G0, 12); break; }
        case 'air': {
          if (f.tb && f.kind === 'tb') { out.set(pose('airT')); out[IX.by] = 0; out[IX.br] = 0; mixV(out, from, out.slice(), ease.o(cl(t / 5, 0, 1))); out[IX.by] = t * 26; } else { const p = pose('air'); tmp.set(p); if (f.vy < 0) { tmp[IX.bp] = -84; tmp[IX.hy] = 0.36; } if (f.kind === 'trip') { tmp[IX.bp] = 74; tmp[IX.hy] = 0.36; } const u = ease.o(cl(t / 7, 0, 1)); near(from, 'bp', tmp[IX.bp]); mixV(out, from, tmp, u); const k = Math.max(0, 1 - t / 9); out[IX.sp] += (f.hs & 1 ? 34 : -20) * k; out[IX.np] -= 24 * k; out[IX.hw] += (f.hs & 1 ? 24 : -24) * k; } break;
        }
        case 'splat': out.set(pose('splat')); mixV(out, from, out.slice(), ease.o(cl(t / 3, 0, 1))); if (t > 24) { const u = ease.i(cl((t - 24) / 34, 0, 1)); out[IX.hy] -= 0.28 * u; out[IX.np] += 14 * u; } break;
        case 'crumple': { const sp = t < 26 && f.hitLv === 'h'; go(pose('crum'), 0); const u = ease.io(cl(t / 30, 0, 1)); near(from, 'by', 0); mixV(out, from, out.slice(), u); if (sp || t < 26) out[IX.by] = 360 * ease.o(cl(t / 26, 0, 1)); if (t > 44) { const w = ease.i(cl((t - 44) / 18, 0, 1)); tmp.set(pose('down')); tmp[IX.bp] = 86; tmp[IX.hy] = 0.13; mixV(out, out.slice(), tmp, w); } break; }
        case 'down': { const p = pose('down'); tmp.set(p); const fd = Z.fd = t <= 1 ? cur[IX.bp] > 20 : Z.fd; if (fd) { tmp[IX.bp] = 88; } near(from, 'bp', tmp[IX.bp]); mixV(out, from, tmp, ease.o(cl(t / 8, 0, 1))); const b = Math.max(0, Math.sin(cl(t / 12, 0, 1) * Math.PI)) * 0.10; out[IX.hy] += b; if (f.ko) out[IX.np] = 0; break; }
        case 'wake': { const fd = Z.fd, u = t / 28; if (u < 0.55) { tmp.set(pose('roll')); if (f.wd >= 0) { tmp[IX.bp] = fd ? 120 : -40; tmp[IX.hy] = 0.36; tmp[IX.sp] = 40; } mixV(out, from, tmp, ease.io(u / 0.55)); Z.wk = out.slice(); } else { tmp.set(G0); if (f.wd < 0) tmp[IX.bp] = -360; mixV(out, Z.wk || from, tmp, ease.io((u - 0.55) / 0.45)); } break; }
        case 'dash': case 'run': case 'walkF': case 'walkB': case 'ss': case 'bdash': {
          const run = f.st === 'run' || f.st === 'dash'; tmp.set(run ? pose('dash') : f.st === 'bdash' ? pose('bdash') : G0); if (run && st.g) { for (const k of ['Rx', 'Ry', 'Rz', 'gx', 'gy', 'gz']) tmp[IX[k]] = G0[IX[k]]; }
          if (f.st === 'bdash') { const u = cl(t / 20, 0, 1), h = Math.sin(u * Math.PI) * 0.08; tmp[IX.hy] += h * 0.6; tmp[IX.ly] = Math.sin(cl(u * 1.4, 0, 1) * Math.PI) * 0.12; tmp[IX.ry] = Math.sin(cl(u * 1.4 - 0.4, 0, 1) * Math.PI) * 0.10; tmp[IX.rz] -= 0.1 * Math.sin(u * Math.PI); }
          else if (f.st === 'ss') { const u = cl(t / 22, 0, 1), s = f.ss; const h = Math.sin(u * Math.PI); tmp[IX.br] = (s > 0 ? 1 : -1) * 9 * h * (f.i ? -1 : 1); tmp[IX.hy] -= 0.07 * h; }
          else { Z.walk += dt * (run ? cl(Math.abs(f.vf) / 0.44, 7.5, 14) : Math.abs(f.vf) > 2.2 ? 8.6 : 6.2) * (f.vf < 0 ? -1 : 1); const a = run ? 0.42 : 0.17, hgt = run ? 0.26 : 0.09, s = Math.sin(Z.walk), c_ = Math.cos(Z.walk); const lz = G0[IX.lz], rz = G0[IX.rz]; if (run) { tmp[IX.lz] = 0.05 + a * s; tmp[IX.rz] = 0.05 - a * s; tmp[IX.ly] = Math.max(0, c_) * hgt; tmp[IX.ry] = Math.max(0, -c_) * hgt; tmp[IX.lp] = 26 * Math.max(0, c_); tmp[IX.rp] = 26 * Math.max(0, -c_); tmp[IX.rw] = -10; tmp[IX.lw] = 4; tmp[IX.hy] += Math.abs(s) * 0.05 - 0.02; tmp[IX.sw] += s * 12; if (!st.g) { tmp[IX.Lz] = 0.25 - s * 0.24; tmp[IX.Rz] = 0.2 + s * 0.24; } } else { tmp[IX.hz] += f.vf > 0 ? 0.03 : -0.02; tmp[IX.sp] += f.vf > 0 ? 4 : -2; } }
          out.set(tmp); sm = 26; break;
        }
        case 'jsq': go(pose('jsq'), 40); break; case 'jump': go(pose('jump'), 18); break; case 'land': go(pose('jsq'), 30); break;
        case 'grab': { const n = f.cg ? [30, 46, 62] : [34, 58]; if (t < n[0] - 8) go(pose('tHold'), 20); else if (t < n[0] + 5) { const a = anim('knee'); mixV(out, pose('tHold'), a.h, ease.i(cl((t - n[0] + 8) / 8, 0, 1))); } else { const e = n[n.length - 1]; if (f.cg && t < n[1] + 4) { mixV(out, cur, anim('headb').h, cl((t - n[1] + 9) / 9, 0, 1)); } else if (t < e - 7) go(pose('tLift'), 22); else mixV(out, pose('tLift'), pose('tThrow'), ease.i(cl((t - e + 7) / 7, 0, 1))); } break; }
        case 'held': { const o = g.p[1 - f.i], cg = o.cg, e = cg ? 62 : 58, a = cg ? 50 : 40; const lt = o.st === 'grab' ? o.t : 0; if (lt > e - 7) { tmp.set(pose('lifted')); tmp[IX.hy] = 0.5; mixV(out, pose('lifted'), tmp, cl((lt - e + 7) / 7, 0, 1)); } else if (lt > a) go(pose('lifted'), 16); else { go(pose('held'), 18); if (lt > 30 && lt < 40) out.set(pose('hitM')); } break; }
        case 'brk': go(G0, 14); if (t < 12) { out[IX.sp] = -14; out[IX.Lz] += 0.2; out[IX.Rz] += 0.2; out[IX.lo] = out[IX.ro] = 1; } break;
        case 'raA': { const H = window.BF_SIM.RA_H, Sq = RA_SEQ[CHD.st]; let i = 0; while (i < H.length - 1 && t > H[i] + 1) i++; const s1 = H[i], s0 = i ? H[i - 1] + 2 : 0; if (Z.seqI !== i) { from.set(cur); norm(from); Z.seqI = i; } one(anim(Sq[i]), t - s0, Math.max(3, s1 - s0), 3, i === H.length - 1 ? 30 : 12, 0); break; }
        case 'raV': { const n = g.p[1 - f.i].combo; go(pose(['hitM', 'hitH1', 'hitH2', 'hitM', 'hitH2', 'hitH1'][n % 6]), 34); break; }
        case 'win': { go(pose(WIN[CHD.st]), 7); out[IX.hy] += br * 0.006; if (t < 30 && CHD.st !== 'blade') out[IX.by] = 0; break; }
        case 'intro': go(pose('intro1'), 12); break;
        default: {
          if (g && g.phase === 'intro' && g.round === 1) { const k = g.pt, d = f.i ? 82 : 0; if (k > 4 + d && k < 78 + d) { go(k < 34 + d ? pose('intro1') : pose(WIN[CHD.st]), 11); break; } }
          const bo = Math.sin(Z.clock * 5.2 + f.i), wt = Math.sin(Z.clock * 1.7 + f.i * 2); go(G0, 15); out[IX.hx] += wt * 0.022; out[IX.hr] += wt * 1.6; out[IX.hw] += Math.sin(Z.clock * 2.6 + 1) * 1.8; out[IX.sw] -= Math.sin(Z.clock * 2.6 + 0.4) * 2.4; out[IX.sr] -= wt * 1.8; out[IX.Lz] += Math.cos(Z.clock * 3.4) * 0.014; out[IX.Rz] += Math.cos(Z.clock * 3.4 + 0.8) * 0.014; out[IX.hy] += bo * 0.011 * (f.hp < 50 ? 1.8 : 1) - 0.006; out[IX.Ly] += br * 0.012; out[IX.Ry] += Math.sin(Z.clock * 3.4 + 0.8) * 0.012; out[IX.hx] += Math.sin(Z.clock * 2.6) * 0.012; out[IX.sp] += br * 1.4; if (f.hp > 0 && f.hp < 50) { out[IX.sp] += 6; out[IX.np] += 5; }
        }
      }
      // 맞는 순간 목과 허리에 힘을 실어 주기
      if (Z.n !== Z.hn) { Z.hn = Z.n; if (f.st === 'hit' || f.st === 'raV') { const q = f.hs & 1 ? 1 : -1, p = f.hitLv === 'm' ? 1 : -1; vel[IX.np] += p * 520; vel[IX.nw] += q * 620; vel[IX.nr] += q * 240; vel[IX.sp] += p * 300; vel[IX.sw] += q * 260; vel[IX.Lz] += 1.6; vel[IX.Rz] += 1.2; } else if (f.st === 'block') { vel[IX.sp] -= 180; vel[IX.Lz] -= 1.8; vel[IX.Rz] -= 1.8; vel[IX.hy] -= 0.5; } else if (f.st === 'land') { vel[IX.hy] -= 1.4; vel[IX.sp] += 160; } }
      for (const i of ANG) { const d = cur[i] - out[i]; if (d > 200 || d < -200) cur[i] -= Math.round(d / 360) * 360; }
      const nS = Math.max(1, Math.ceil(dt * 120)), h = dt / nS, wk = sm ? cl(sm * 1.9 / 62, 0.2, 1.1) : 1;
      for (let i = 0; i < NK; i++) { const w = OM[i] * wk, k = w * w * h, c = 1 / (1 + 2 * ZE[i] * w * h + k * h); let x = cur[i], v = vel[i]; const T_ = out[i]; for (let n = 0; n < nS; n++) { v = (v + k * (T_ - x)) * c; x += v * h; } cur[i] = x; vel[i] = v; }
      if (cur[IX.ly] < 0) cur[IX.ly] = 0; if (cur[IX.ry] < 0) cur[IX.ry] = 0; Z.age += dt;
      shown.set(cur); feet(f, dt); solve(shown);
    }
    /* 디딤발 */
    const vel = new Float32Array(NK), shown = Float32Array.from(G0), FT = [0, 1].map((i) => ({ on: 0, x: 0, z: 0, w: 0, u: 1, sx: 0, sz: 0, sw: 0, T: 0.15, lift: 0.06, X: IX[i ? 'rx' : 'lx'], Y: IX[i ? 'ry' : 'ly'], Z: IX[i ? 'rz' : 'lz'], W: IX[i ? 'rw' : 'lw'], P: IX[i ? 'rp' : 'lp'] })), RV = { x: 0, z: 0, vx: 0, vz: 0, on: 0 };
    const FREE_ = { air: 1, splat: 1, down: 1, wake: 1, jump: 1, crumple: 1, run: 1, dash: 1, bdash: 1, held: 1, jsq: 0 }, wrap = (a) => ((a + 540) % 360 + 360) % 360 - 180;
    function feet(f, dt) {
      const px = root.position.x, pz = root.position.z, yaw = root.rotation.y, c_ = Math.cos(yaw), s_ = Math.sin(yaw), P = shown; if (dt > 0) { const jump = Math.hypot(px - RV.x, pz - RV.z) > 0.6; if (jump || !RV.on) { RV.vx = RV.vz = 0; FT[0].on = FT[1].on = 0; } else { const k = Math.min(1, dt * 18); RV.vx += ((px - RV.x) / dt - RV.vx) * k; RV.vz += ((pz - RV.z) / dt - RV.vz) * k; } RV.on = 1; RV.x = px; RV.z = pz; }
      const by = wrap(P[IX.by]), free = FREE_[f.st] || f.y > 0.02 || Math.abs(P[IX.bp]) > 14 || Math.abs(by) > 14, walk = f.st === 'walkF' || f.st === 'walkB' || f.st === 'ss', atk = f.st === 'atk' || f.st === 'raA', spd = Math.hypot(RV.vx, RV.vz), ld = walk ? 0.13 : atk ? 0.03 : 0.05;
      let best = null, bd = 0;
      for (const F of FT) {
        const lx = P[F.X] * S, lz = P[F.Z] * S; F.dx = px + lx * c_ + lz * s_; F.dz = pz - lx * s_ + lz * c_; F.dw = yaw / RAD + P[F.W]; F.air = free || P[F.Y] > 0.03; if (F.air) { F.on = 0; continue; }
        if (!F.on) { F.on = 1; F.x = F.dx; F.z = F.dz; F.w = F.dw; F.u = 1; }
        F.tx = F.dx + RV.vx * ld; F.tz = F.dz + RV.vz * ld; if (F.u < 1) continue; const e = Math.hypot(F.tx - F.x, F.tz - F.z) + Math.abs(wrap(F.dw - F.w)) * 0.0035; if (e > bd) { bd = e; best = F; }
      }
      const other = best ? FT[best === FT[0] ? 1 : 0] : null, thr = walk ? 0.10 : atk ? 0.07 : 0.055;
      if (best && bd > thr && (!other.on || other.u >= 1 || (bd > 0.34 && other.u > 0.45)) && !(other && other.air && !free && bd < 0.3)) { best.u = 0; best.sx = best.x; best.sz = best.z; best.sw = best.w; best.T = atk ? 0.085 : walk ? cl(0.2 - spd * 0.022, 0.11, 0.18) : 0.15; best.lift = Math.min(0.13, 0.035 + bd * 0.16); }
      for (const F of FT) {
        if (!F.on) continue; let y = 0, pk = 0;
        if (F.u < 1) { F.u = Math.min(1, F.u + dt / F.T); const e = F.u * F.u * (3 - 2 * F.u); F.x = F.sx + (F.tx - F.sx) * e; F.z = F.sz + (F.tz - F.sz) * e; F.w = F.sw + wrap(F.dw - F.sw) * e; y = Math.sin(F.u * Math.PI) * F.lift; pk = Math.sin(Math.min(1, F.u * 1.5) * Math.PI) * 24; }
        let ex = F.x - F.dx, ez = F.z - F.dz; const L = Math.hypot(ex, ez), mx = 0.42; if (L > mx) { ex *= mx / L; ez *= mx / L; F.x = F.dx + ex; F.z = F.dz + ez; } const w = wrap(F.w - F.dw); if (Math.abs(w) > 38) F.w = F.dw + Math.sign(w) * 38;
        P[F.X] += (ex * c_ - ez * s_) / S; P[F.Z] += (ex * s_ + ez * c_) / S; P[F.Y] += y / S; P[F.W] += cl(w, -38, 38); P[F.P] += pk;
        const back = (P[F.Z] - P[IX.hz]) + 0.34; if (back < 0 && y === 0) P[F.P] = Math.max(P[F.P], cl(-back * 130, 0, 40)); // 뒤로 많이 남은 발은 뒤꿈치를 듦
      }
      if (free) return;
      // 골반: 디딘 발 쪽으로 무게를 싣고, 보폭에 맞춰 돌고 낮아짐
      const l = FT[0], r = FT[1], ly = P[IX.ly], ry = P[IX.ry]; P[IX.hx] += cl((ly - ry) * -0.12, -0.04, 0.04); if (walk) { const d = cl((P[IX.lz] - G0[IX.lz]) - (P[IX.rz] - G0[IX.rz]), -0.4, 0.4); P[IX.hw] -= d * 20; P[IX.sw] += d * 26; P[IX.hr] += cl((ly - ry) * 40, -4, 4); }
      const reach = (limb.L.L1 + limb.L.L2) * 0.985; for (const F of FT) { if (!F.on) continue; const hx = P[F.X] - P[IX.hx] - (F === l ? 0.09 : -0.09), hz = P[F.Z] - P[IX.hz], hh = (hx * hx + hz * hz) * S * S, up_ = P[F.P] > 0 ? Math.sin(P[F.P] * RAD) * 0.11 * S : 0, m = (Math.sqrt(Math.max(0.05, reach * reach - hh)) + ankle * 0.98 + up_ + P[F.Y] * S) / S + HD; if (P[IX.hy] > m) P[IX.hy] = m; }
    }
    function place(f, dt, jit) { root.position.set(f.x + (jit || 0) * f.fz, f.y, f.z - (jit || 0) * f.fx); root.rotation.y = Math.atan2(f.fx, f.fz); const inAir = f.st === 'air' || f.st === 'splat'; if (inAir) { const r = Math.atan2(-f.dx, -f.dz); root.rotation.y = f.st === 'splat' ? Math.atan2(f.fx, f.fz) : r; } else if (f.st === 'down' && f.dx !== undefined) root.rotation.y = Math.atan2(-f.dx, -f.dz); }
    const pt = (n, v) => { v.copy(WP[n]); return root.localToWorld(v); };
    /* 무기 끝: 오른손 자루 방향으로 L 만큼 */
    const WL = { tc: 0.78, eo: 0.85, sa: 0.68, pl: 0.4, hv: 0.3, dc: 0.3, eb: 0.2 }[c] || 0; const ha = V();
    function tip(x, v, k) { const M = limb[x], H = meta.hand[x], D = (c === 'dc') ? H[0] : H[2]; ha.set(D[0], D[1], D[2]).applyQuaternion(WQ['ha' + x]).multiplyScalar((c === 'hv' ? -1 : 1) * WL * (k === undefined ? 1 : k)); v.copy(WP['ha' + x]).add(ha); return root.localToWorld(v); }
    function dispose() { [body, ink, shd, glow].forEach((m) => m.dispose()); skel.dispose && skel.dispose(); }
    solve(cur); return { root, bones, J, U, OU, SU, update, place, solve, pt, tip, WL, col, c2, dispose, meshes, height: meta.top * 0.1, S, cur, poseTest(k, w) { const a = A[k] ? anim(k)[w || 'h'] : pose(k); solve(a); }, G0, c };
  }
  window.BF_RIG = { flow, load, make, free, A, O, LIGHT, KEYS };
})();
