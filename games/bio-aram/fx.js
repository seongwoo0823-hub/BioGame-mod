/* 바이오 칼바람 이펙트 엔진 + 영웅별 스킬 연출
   한 스킬 = 바닥 문양 + 충격파 + 궤적/기둥/결정 + 입자 를 겹쳐 쌓음 (모두 코드로 그림, 외부 그림 없음)
   입자는 전부 그리기 호출 1번(인스턴싱), 셰이더는 종류별로 프로그램 1개만 씀 */
(function () {
  'use strict';
  const T = THREE, V3 = T.Vector3, TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const col = c => c instanceof T.Color ? c : new T.Color(c);

  /* ---------- 모형 합치기 도구 (world.js 도 함께 씀) ---------- */
  const SNOW = new T.Color('#b4c6e0'), cx = new T.Color();
  function merge(list) {
    let nv = 0, ni = 0; const L = [];
    for (const it of list) { let g = it.g; const n = g.attributes.position.count; L.push(it); nv += n; ni += g.index ? g.index.count : n; }
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    let v = 0, k = 0; const p = new V3(), nm = new T.Matrix3(), a = new T.Color(), b = new T.Color(), id = new T.Matrix4();
    for (const it of L) {
      const g = it.g, m = it.m || id, gp = g.attributes.position, gn = g.attributes.normal, n = gp.count; nm.getNormalMatrix(m);
      a.set(it.c || '#fff'); b.set(it.c2 || it.c || '#fff'); g.computeBoundingBox(); const y0 = g.boundingBox.min.y, yh = Math.max(1e-5, g.boundingBox.max.y - y0);
      for (let i = 0; i < n; i++) {
        const t = (gp.getY(i) - y0) / yh;
        p.fromBufferAttribute(gp, i).applyMatrix4(m); P[(v + i) * 3] = p.x; P[(v + i) * 3 + 1] = p.y; P[(v + i) * 3 + 2] = p.z;
        p.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); N[(v + i) * 3] = p.x; N[(v + i) * 3 + 1] = p.y; N[(v + i) * 3 + 2] = p.z;
        cx.copy(a).lerp(b, t); if (it.snow !== undefined) { const k = clamp((p.y - .45) * 5, 0, 1) * clamp((P[(v + i) * 3 + 1] - it.snow) * 4 + .5, 0, 1); cx.lerp(SNOW, k); } if (it.sh) cx.multiplyScalar(1 - it.sh * (1 - t));
        C[(v + i) * 3] = cx.r; C[(v + i) * 3 + 1] = cx.g; C[(v + i) * 3 + 2] = cx.b; A[v + i] = it.a || 0;
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I[k++] = g.index.getX(i) + v; else for (let i = 0; i < n; i++) I[k++] = v + i;
      v += n;
    }
    const o = new T.BufferGeometry();
    o.setAttribute('position', new T.BufferAttribute(P, 3)); o.setAttribute('normal', new T.BufferAttribute(N, 3)); o.setAttribute('color', new T.BufferAttribute(C, 3)); o.setAttribute('part', new T.BufferAttribute(A, 1));
    o.setIndex(new T.BufferAttribute(I, 1)); return o;
  }
  const _e = new T.Euler(), _q = new T.Quaternion();
  const M = (x, y, z, rx, ry, rz, sx, sy, sz) => { _e.set(rx || 0, ry || 0, rz || 0); return new T.Matrix4().compose(new V3(x || 0, y || 0, z || 0), _q.setFromEuler(_e).clone(), new V3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz)); };
  const flat = g => { const o = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; o.computeVertexNormals(); return o; };
  const G = {
    sph: (r, a, b) => new T.SphereGeometry(r, a || 14, b || 10), ico: (r, d) => flat(new T.IcosahedronGeometry(r, d || 0)), oct: r => flat(new T.OctahedronGeometry(r, 0)),
    cyl: (a, b, h, n, open) => new T.CylinderGeometry(a, b, h, n || 12, 1, !!open), cone: (r, h, n) => new T.ConeGeometry(r, h, n || 8), box: (x, y, z) => new T.BoxGeometry(x, y, z),
    tor: (r, t, a, b, arc) => new T.TorusGeometry(r, t, a || 8, b || 24, arc || TAU), lathe: (pts, n) => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n || 16),
    crystal: (r, h, n) => flat(new T.LatheGeometry([[0, 0], [r * .8, 0], [r, h * .62], [0, h]].map(p => new T.Vector2(p[0], p[1])), n || 6)),
    rock: (r, s) => { const g = new T.IcosahedronGeometry(r, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + .32 * Math.sin(x * 7.1 / r + (s || 0)) * Math.cos(z * 5.3 / r + (s || 0) * 2) + .12 * Math.sin(y * 9 / r); p.setXYZ(i, x * k, y * k * .85, z * k); } return flat(g); }
  };
  window.BioKit = { merge, M, G, rnd, clamp };

  let scene, camera, Qk = 1, time = 0;
  // 노이즈(3겹)는 픽셀마다 계산하지 않고 한 번 구워 둔 이어지는 그림에서 읽음. 값의 분포는 계산식과 같음 (32칸마다 반복)
  const NOISE = `uniform sampler2D uNz;float fb(vec2 p){return texture2D(uNz,p/32.).r;}`;
  const NZ = { value: null };
  function bakeNoise() {
    const S = 256, D = new Uint8Array(S * S), oct = [[32, .55, 1], [64, .3, 2], [128, .15, 3]].map(([n, w, sd]) => {
      let q = sd * 7919; const g = new Float32Array(n * n); for (let i = 0; i < g.length; i++) g[i] = (q = (q * 16807) % 2147483647) / 2147483647; return { n, w, g };
    });
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      let v = 0;
      for (const { n, w, g } of oct) { const X = x / S * n, Y = y / S * n, i = X | 0, j = Y | 0, I = (i + 1) % n, J = (j + 1) % n; let f = X - i, h = Y - j; f = f * f * (3 - 2 * f); h = h * h * (3 - 2 * h); v += w * ((g[j * n + i] * (1 - f) + g[j * n + I] * f) * (1 - h) + (g[J * n + i] * (1 - f) + g[J * n + I] * f) * h); }
      D[y * S + x] = v * 255;
    }
    const t = new T.DataTexture(D, S, S, T.LuminanceFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = t.minFilter = T.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
  }
  NZ.value = bakeNoise();

  /* ---------- 입자 그림 모음 ---------- */
  function atlas() {
    const S = 128, c = document.createElement('canvas'); c.width = c.height = S * 4; const x = c.getContext('2d');
    const cell = (i, f) => { x.save(); x.beginPath(); x.rect((i % 4) * S, (i >> 2) * S, S, S); x.clip(); x.translate((i % 4) * S + S / 2, (i >> 2) * S + S / 2); f(); x.restore(); };
    const rg = (r, st) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); st.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S); };
    const w = a => 'rgba(255,255,255,' + a + ')';
    cell(0, () => rg(60, [[0, w(1)], [.18, w(.75)], [.45, w(.25)], [1, w(0)]]));
    cell(1, () => { x.fillStyle = w(1); for (let i = 6; i > 0; i--) { x.globalAlpha = .28; x.beginPath(); x.moveTo(0, -58); x.quadraticCurveTo(i * 2.2, 0, 0, 58); x.quadraticCurveTo(-i * 2.2, 0, 0, -58); x.fill(); } });
    cell(2, () => { rg(60, [[0, w(0)], [.66, w(0)], [.84, w(.9)], [1, w(0)]]); });
    cell(3, () => { for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt(i / 26) * 34, q = 15 + (i * 7 % 9); const g = x.createRadialGradient(Math.cos(a) * r - 4, Math.sin(a) * r - 5, 0, Math.cos(a) * r, Math.sin(a) * r, q); const s = 200 + (i * 37 % 55); g.addColorStop(0, `rgba(${s},${s},${s},.5)`); g.addColorStop(1, `rgba(${s},${s},${s},0)`); x.fillStyle = g; x.fillRect(-S / 2, -S / 2, S, S); } });
    cell(4, () => { rg(26, [[0, w(1)], [.4, w(.4)], [1, w(0)]]); x.fillStyle = w(.95);[0, 1].forEach(k => { x.save(); x.rotate(k * Math.PI / 2); x.beginPath(); x.moveTo(0, -60); x.quadraticCurveTo(3, -3, 0, 60); x.quadraticCurveTo(-3, 3, 0, -60); x.fill(); x.restore(); }); });
    cell(5, () => { x.fillStyle = w(.95); x.beginPath(); x.moveTo(0, -56); x.lineTo(17, -14); x.lineTo(9, 50); x.lineTo(-11, 42); x.lineTo(-18, -10); x.fill(); x.fillStyle = 'rgba(150,170,200,.8)'; x.beginPath(); x.moveTo(0, -56); x.lineTo(17, -14); x.lineTo(9, 50); x.lineTo(2, -8); x.fill(); });
    cell(6, () => { rg(52, [[0, w(.06)], [.7, w(.16)], [.92, w(.85)], [1, w(0)]]); x.fillStyle = w(.95); x.beginPath(); x.ellipse(-18, -20, 12, 7, -.8, 0, TAU); x.fill(); x.fillStyle = w(.5); x.beginPath(); x.arc(20, 22, 5, 0, TAU); x.fill(); });
    cell(7, () => { x.fillStyle = w(.95); x.beginPath(); x.moveTo(0, -54); x.bezierCurveTo(8, -20, 30, 0, 30, 22); x.arc(0, 22, 30, 0, Math.PI); x.bezierCurveTo(-30, 0, -8, -20, 0, -54); x.fill(); x.fillStyle = 'rgba(120,130,150,.55)'; x.beginPath(); x.ellipse(9, 28, 14, 12, .3, 0, TAU); x.fill(); x.fillStyle = w(1); x.beginPath(); x.ellipse(-10, 14, 6, 10, .3, 0, TAU); x.fill(); });
    cell(8, () => { x.fillStyle = w(.95); x.beginPath(); x.moveTo(0, 52); x.bezierCurveTo(-44, 18, -34, -44, -6, -48); x.quadraticCurveTo(0, -38, 6, -48); x.bezierCurveTo(34, -44, 44, 18, 0, 52); x.fill(); x.strokeStyle = 'rgba(160,140,170,.6)'; x.lineWidth = 3; x.beginPath(); x.moveTo(0, 46); x.lineTo(0, -26); x.stroke(); });
    cell(9, () => { rg(60, [[0, w(1)], [.26, w(1)], [.3, w(.35)], [1, w(0)]]); });
    cell(10, () => { x.fillStyle = '#ddd'; x.beginPath(); x.moveTo(-34, -20); x.lineTo(2, -44); x.lineTo(40, -14); x.lineTo(30, 30); x.lineTo(-8, 42); x.lineTo(-42, 14); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(-34, -20); x.lineTo(2, -44); x.lineTo(8, -8); x.lineTo(-20, 6); x.fill(); x.fillStyle = '#888'; x.beginPath(); x.moveTo(8, -8); x.lineTo(40, -14); x.lineTo(30, 30); x.lineTo(-8, 42); x.fill(); });
    cell(11, () => { for (let k = 0; k < 3; k++) { x.fillStyle = w([.35, .6, 1][k]); const s = [1, .72, .4][k]; x.save(); x.translate(0, 50); x.scale(s, s); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-50, -8, -34, -52, -12, -66); x.bezierCurveTo(-14, -48, -2, -50, 2, -104); x.bezierCurveTo(34, -62, 46, -14, 0, 0); x.fill(); x.restore(); } });
    cell(12, () => { x.strokeStyle = w(1); x.lineCap = 'round'; x.lineWidth = 13; x.beginPath(); x.moveTo(0, 48); x.lineTo(0, 2); x.lineTo(-32, -38); x.moveTo(0, 2); x.lineTo(32, -38); x.stroke(); x.lineWidth = 7; x.beginPath(); x.moveTo(-20, 0); x.lineTo(-44, -30); x.moveTo(20, 0); x.lineTo(44, -30); x.stroke(); });
    cell(13, () => { x.strokeStyle = w(.45); x.lineWidth = 9; x.lineJoin = 'round'; const p = () => { x.beginPath(); x.moveTo(4, -60); x.lineTo(-14, -26); x.lineTo(8, -10); x.lineTo(-10, 22); x.lineTo(6, 60); x.moveTo(8, -10); x.lineTo(34, 10); x.moveTo(-10, 22); x.lineTo(-34, 36); x.stroke(); }; p(); x.strokeStyle = w(1); x.lineWidth = 3.5; p(); });
    cell(14, () => { x.fillStyle = w(1); x.fillRect(-14, -46, 28, 92); x.fillRect(-46, -14, 92, 28); x.fillStyle = 'rgba(190,220,200,.8)'; x.fillRect(4, -46, 10, 92); });
    cell(15, () => { x.strokeStyle = w(1); x.lineWidth = 5; x.lineCap = 'round'; for (let i = 0; i < 6; i++) { x.save(); x.rotate(i * TAU / 6); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -52); x.moveTo(0, -26); x.lineTo(-13, -40); x.moveTo(0, -26); x.lineTo(13, -40); x.moveTo(0, -12); x.lineTo(-8, -20); x.moveTo(0, -12); x.lineTo(8, -20); x.stroke(); x.restore(); } });
    const t = new T.CanvasTexture(c); t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 2; return t;
  }
  const CELL = { glow: 0, spark: 1, ring: 2, smoke: 3, star: 4, shard: 5, bubble: 6, drop: 7, petal: 8, spore: 9, rock: 10, flame: 11, anti: 12, zap: 13, plus: 14, snow: 15 };

  /* ---------- 입자: 인스턴싱 한 번 ---------- */
  const PMAX = 1100, PS = []; let pGeo, pMesh, aPos, aDat, aVel, aCol;
  // 여러 스킬이 한곳에 겹치면 빛을 조금 낮춰, 하얗게 뭉치지 않고 영웅이 보이게 함
  const DIM = { value: 1 };
  function initParticles() {
    const g = pGeo = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const at = n => { const a = new T.InstancedBufferAttribute(new Float32Array(PMAX * n), n); a.setUsage(T.DynamicDrawUsage); return a; };
    g.setAttribute('iPos', aPos = at(3)); g.setAttribute('iDat', aDat = at(4)); g.setAttribute('iVel', aVel = at(3)); g.setAttribute('iCol', aCol = at(4));
    const m = new T.ShaderMaterial({
      uniforms: { map: { value: atlas() }, dim: DIM }, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 iPos,iVel;attribute vec4 iDat,iCol;varying vec2 u;varying vec4 c;varying float ad;
        void main(){float cell=mod(iDat.z,100.);ad=step(100.,iDat.z);vec2 q=position.xy;vec4 mv=viewMatrix*vec4(iPos,1.);
        if(iDat.w>0.){vec2 d=(viewMatrix*vec4(iVel,0.)).xy;float l=length(d);d=l>1e-4?d/l:vec2(0,1);q=vec2(q.x,q.y*iDat.w);q=vec2(d.y*q.x+d.x*q.y,-d.x*q.x+d.y*q.y);}
        else{float s=sin(iDat.y),k=cos(iDat.y);q=vec2(k*q.x-s*q.y,s*q.x+k*q.y);}
        mv.xy+=q*iDat.x;mv.z+=min(iDat.x*.45,1.6);gl_Position=projectionMatrix*mv;vec2 f=vec2(position.x+.5,.5-position.y);u=vec2((mod(cell,4.)+f.x)/4.,1.-(floor(cell/4.)+f.y)/4.);c=iCol;}`,
      fragmentShader: `uniform sampler2D map;uniform float dim;varying vec2 u;varying vec4 c;varying float ad;void main(){vec4 t=texture2D(map,u);float a=t.a*c.a;if(a<.004)discard;vec3 k=c.rgb*t.rgb;k=mix(k,vec3(1.),ad*pow(t.a,4.)*.5);gl_FragColor=vec4(k*a*mix(1.,dim,ad),a*(1.-ad*.7));}`
    });
    pMesh = new T.Mesh(g, m); pMesh.frustumCulled = false; pMesh.renderOrder = 30; scene.add(pMesh); g.instanceCount = 0;
  }
  const FREE = [];
  // o: n, cell, c(색 배열), sp[최소,최대] 속도, up[..], g 중력, size[..], life[..], drag, add, r 반경, spin, st 늘임, grow, dir[x,y,z]+cone
  function emit(x, y, z, o) {
    let n = Math.max(1, Math.round((o.n || 1) * (o.n > 2 ? Qk : 1))); const C = o.cc || (o.cc = (Array.isArray(o.c) ? o.c : [o.c || 0xffffff]).map(col));
    while (n-- > 0 && PS.length < PMAX) {
      const p = FREE.pop() || {}; const a = rnd(0, TAU), r = o.r ? (o.edge ? o.r : Math.sqrt(Math.random()) * o.r) : 0, s = rnd(o.sp ? o.sp[0] : 0, o.sp ? o.sp[1] : 0);
      p.x = x + Math.cos(a) * r; p.y = y + (o.ry ? rnd(-o.ry, o.ry) : 0); p.z = z + Math.sin(a) * r;
      if (o.dir) { const k = o.cone || .25; p.vx = (o.dir[0] + rnd(-k, k)) * s; p.vy = ((o.dir[1] || 0) + rnd(-k, k)) * s; p.vz = (o.dir[2] + rnd(-k, k)) * s; }
      else { const d = o.swirl ? a + Math.PI / 2 * o.swirl : a; p.vx = Math.cos(d) * s * (o.inn ? -1 : 1); p.vz = Math.sin(d) * s * (o.inn ? -1 : 1); p.vy = 0; }
      if (o.up) p.vy += rnd(o.up[0], o.up[1]);
      p.g = o.g || 0; p.dr = o.drag || 0; p.l = p.L = o.life ? rnd(o.life[0], o.life[1]) : .5; p.sz = o.size ? rnd(o.size[0], o.size[1]) : .3; p.gr = o.grow || 0;
      p.rot = o.rot === undefined ? rnd(0, TAU) : o.rot; p.sp = o.spin ? rnd(-o.spin, o.spin) : 0; p.st = o.st || 0; p.ce = CELL[o.cell || 'glow'] + (o.add === false ? 0 : 100);
      const c = C[Math.floor(Math.random() * C.length)]; p.r = c.r; p.gn = c.g; p.b = c.b; p.a = o.a === undefined ? 1 : o.a; p.fi = o.fin || 0; p.fl = o.floor; PS.push(p);
    }
  }
  function stepParticles(dt) {
    let n = 0; const P = aPos.array, Dt = aDat.array, Vl = aVel.array, C = aCol.array;
    for (let i = PS.length - 1; i >= 0; i--) {
      const p = PS[i]; p.l -= dt; if (p.l <= 0) { FREE.push(p); PS[i] = PS[PS.length - 1]; PS.pop(); continue; }
      if (p.dr) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vy *= k; p.vz *= k; } p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.sp * dt;
      if (p.fl !== undefined && p.y < p.fl) { p.y = p.fl; p.vy *= -.35; p.vx *= .6; p.vz *= .6; p.sp *= .5; }
    }
    for (const p of PS) {
      const u = 1 - p.l / p.L, k = n * 3, q = n * 4;
      P[k] = p.x; P[k + 1] = p.y; P[k + 2] = p.z; Vl[k] = p.vx; Vl[k + 1] = p.vy; Vl[k + 2] = p.vz;
      Dt[q] = p.sz * (p.gr ? 1 + p.gr * u : 1 - u * u * .6); Dt[q + 1] = p.rot; Dt[q + 2] = p.ce; Dt[q + 3] = p.st;
      C[q] = p.r; C[q + 1] = p.gn; C[q + 2] = p.b; C[q + 3] = p.a * Math.min(1, (1 - u) * 2.2) * (p.fi ? Math.min(1, u / p.fi) : 1); n++;
    }
    pGeo.instanceCount = n; pMesh.visible = n > 0; aPos.needsUpdate = aDat.needsUpdate = aVel.needsUpdate = aCol.needsUpdate = true;
  }

  /* ---------- 셰이더 재질 ---------- */
  const VS = `varying vec2 u;varying vec3 n,w,vv;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);vv=normalize(cameraPosition-p.xyz);gl_Position=projectionMatrix*viewMatrix*p;}`;
  const HEAD = `uniform float p,t,k,sd,dim;uniform vec3 a,b;varying vec2 u;varying vec3 n,w,vv;` + NOISE;
  // out: 색·알파·가산 정도
  const OUT = `if(A<.004)discard;gl_FragColor=vec4(C*A*mix(1.,dim,AD),A*(1.-AD));}`;
  const FS = {
    // 바닥 충격파: 바깥 테 + 안쪽으로 끌리는 결
    ring: `void main(){vec2 q=u*2.-1.;float r=length(q),an=atan(q.y,q.x);float R=.98*(1.-pow(1.-p,2.6));float ns=fb(vec2(an*5.+sd,r*3.-t*2.));float d=R-r;
      float edge=smoothstep(.0,.03,d)*exp(-max(d,0.)*k);float st=smoothstep(.28,.75,fb(vec2(an*9.+sd,r*1.6-t*1.4)));float A=(edge*(.6+.9*ns)+st*step(0.,d)*exp(-max(d,0.)*3.)*.35)*pow(1.-p,1.1);
      A*=smoothstep(1.,.96,r);vec3 C=mix(a,b,clamp(edge*1.5-.75,0.,1.));A=min(A,1.);float AD=.55;` + OUT,
    // 바닥 문양 (그림 + 침식)
    decal: `uniform sampler2D map;void main(){vec2 q=u-.5;float s=sin(k),c=cos(k);q=mat2(c,-s,s,c)*q+.5;float m=texture2D(map,q).a;float r=length(u-.5)*2.;float in_=smoothstep(p*6.,p*6.-.4,r);float o=smoothstep(.55,1.,p);float ns=fb(u*9.+sd);
      float A=m*in_*smoothstep(o-.05,o+.12,ns+.06*(1.-o))*(p<.55?1.:1.);float hot=smoothstep(.25,.0,p);vec3 C=mix(a,b,max(hot,.12+.14*sin(t*6.+r*8.)));A*=.95;float AD=.45;` + OUT,
    // 얼룩(산성·물감·꿀): 불투명한 웅덩이
    pool: `void main(){vec2 q=u*2.-1.;float r=length(q),an=atan(q.y,q.x);float ed=.72+.2*fb(vec2(cos(an),sin(an))*2.3+sd)+.06*sin(an*7.+sd);float gr=min(1.,p*7.);float d=ed*gr-r;float m=smoothstep(0.,.035,d);
      float bub=smoothstep(.62,.7,fb(q*5.+vec2(sd,t*.5)));vec3 C=mix(a*.75,a,fb(q*3.+t*.3));C=mix(C,b,smoothstep(.09,.0,d)*.8+bub*.55);C+=pow(max(0.,fb(q*4.+vec2(t*.2,sd))-.45),1.)*.9;float A=m*.86*smoothstep(1.,.7,p);float AD=.12;` + OUT,
    // 베기 초승달: u=호를 따라, v=안→바깥
    slash: `void main(){float hd=p*1.55;float x=u.x;float tr=hd-x;float body=smoothstep(0.,.05,tr)*smoothstep(.95,.05,tr);float v=u.y;float thick=sin(x*3.1416);float sh=smoothstep(1.-thick,1.-thick*.25,v)*smoothstep(1.,.93,v);
      float ns=fb(vec2(x*5.-t*3.+sd,v*16.));float A=body*sh*(.45+.9*ns);float core=smoothstep(.78,.95,v)*body;A=min(1.,A+core*thick*.9)*(1.-p*p*.6);vec3 C=mix(a,b,clamp(core*.9+pow(ns,4.),0.,1.));float AD=.55;` + OUT,
    // 보호막: 테두리 빛 + 육각 무늬
    dome: `void main(){float f=pow(1.-abs(dot(n,vv)),2.1);vec2 h=vec2(atan(n.x,n.z)*4.,n.y*5.);vec2 g=abs(fract(h+vec2(0.,step(1.,mod(h.x,2.))*.5))-.5);float hx=smoothstep(.42,.5,max(g.x*1.1,g.y))*.5;float ns=fb(vec2(h.x*.8+t*.4,h.y*.6-t*.7+sd));
      float ap=smoothstep(0.,.12,p),pop=smoothstep(.85,1.,p);float A=(f*.9+hx*k*(.3+ns)*.8+smoothstep(.6,.85,ns)*.14)*ap*(1.-pop);A+=exp(-abs(w.y-.05)*7.)*.35*ap*(1.-pop);A+=(1.-smoothstep(0.,.14,p))*.5*f;vec3 C=mix(a,b,clamp(f*.7+hx*.5,0.,1.));A=min(A,.9);float AD=.6;` + OUT,
    // 빛기둥
    column: `void main(){float y=u.y,ns=fb(vec2(u.x*14.+sd,y*2.2-t*3.2));float fc=pow(abs(dot(n,vv)),.8);float A=pow(1.-y,1.5)*(.35+1.1*ns)*fc;A*=smoothstep(0.,.08,p)*pow(1.-p,1.2)*k;vec3 C=mix(a,b,pow(1.-y,4.)*.6*ns);A=min(A,1.)*.8;float AD=.75;` + OUT,
    // 광선 (평평한 띠): u.x 폭, u.y 길이
    beam: `void main(){float x=abs(u.x*2.-1.),y=u.y;float L=min(1.,p*9.);float w0=(1.-smoothstep(.55,1.,p))*(1.+.12*sin(t*50.));float ns=fb(vec2(u.x*5.+sd,y*k-t*9.));float ed=x+(ns-.5)*.55;float body=smoothstep(w0,w0*.35,ed),core=smoothstep(w0*.42,w0*.12,x+(ns-.5)*.12);
      float st=smoothstep(.55,.8,fb(vec2(u.x*12.,y*k*.6-t*14.)));float A=(body*(.55+.5*ns)+core+st*body*.6)*step(y,L)*smoothstep(0.,.015,y);A*=smoothstep(1.,.84,y);vec3 C=mix(a,b,clamp(core+st*.4,0.,1.));A=min(A,1.);float AD=.82;` + OUT,
    // 회오리
    twist: `void main(){float an=u.x*6.2832,y=u.y;float s=fb(vec2(an*1.2+y*4.-t*9.+sd,y*3.-t*1.5));float st=smoothstep(.42,.72,s)+.5*smoothstep(.85,1.,sin(an*3.+y*9.-t*14.));float A=st*smoothstep(0.,.1,y)*smoothstep(1.,.55,y)*smoothstep(0.,.12,p)*smoothstep(1.,.7,p)*k;vec3 C=mix(a,b,smoothstep(.5,.85,s));A=min(A,.95);float AD=.55;` + OUT,
    // 보석·결정 물체 (빛 계산 없이도 입체로 보이게)
    gem: `varying vec3 vc;void main(){float L=.62+.5*dot(n,normalize(vec3(.4,.9,.35)));float f=pow(1.-max(dot(n,vv),0.),2.);vec3 C=vc*a*L+b*f*k;C+=b*pow(max(dot(reflect(-vv,n),normalize(vec3(.4,.9,.35))),0.),18.)*.8;float A=1.-smoothstep(.72,1.,p);float AD=0.;` + OUT,
    trail: `void main(){float y=u.y,x=abs(u.x*2.-1.);float ns=fb(vec2(u.x*3.+sd,y*5.-t*5.));float A=pow(1.-y,1.4)*smoothstep(1.,.2,x+(ns-.4)*.6*y)*(.5+.7*ns)*k;A+=smoothstep(.35,.0,x)*pow(1.-y,3.)*.8*k;vec3 C=mix(a,b,smoothstep(.5,0.,x)*(1.-y));A=min(A,1.);float AD=.85;` + OUT
  };
  const VSX = {
    gem: `attribute vec3 color;varying vec3 vc;varying vec2 u;varying vec3 n,w,vv;void main(){vc=color;u=uv;vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);vv=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}`,
    // 땅에서 솟는 것들: 뿌리(base)·늦춤(dl)
    grow: `attribute vec3 color,base;attribute float dl;uniform float p;varying vec3 vc;varying vec2 u;varying vec3 n,w,vv;void main(){vc=color;u=uv;float q0=clamp((p-dl)*9.,0.,1.);float g=q0<1.?1.-pow(1.-q0,3.)*(1.-q0*1.4):1.;float dn=smoothstep(.78,1.,p);vec3 l=(position-base)*vec3(.4+.6*g,g,.4+.6*g);l.y-=dn*1.6;vec4 q=modelMatrix*vec4(base+l,1.);w=q.xyz;n=normalize(mat3(modelMatrix)*normal);vv=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}`
  };
  FS.grow = FS.gem;
  const POOL = {}, live = [], later = [];
  function mat(type, c1, c2, k, map) {
    const L = POOL[type] || (POOL[type] = []); let m = L.pop();
    if (!m) {
      m = new T.ShaderMaterial({ uniforms: { uNz: NZ, dim: DIM, p: { value: 0 }, t: { value: 0 }, k: { value: 1 }, sd: { value: 0 }, a: { value: new T.Color() }, b: { value: new T.Color() }, map: { value: null } }, vertexShader: VSX[type] || VS, fragmentShader: HEAD + FS[type],
        transparent: true, depthWrite: type === 'gem' || type === 'grow', side: T.DoubleSide, blending: T.CustomBlending, blendEquation: T.AddEquation, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor });
      m._t = type;
    }
    const U = m.uniforms; U.p.value = 0; U.k.value = k === undefined ? 1 : k; U.sd.value = rnd(0, 40); U.a.value.set(c1); U.b.value.set(c2 === undefined ? 0xffffff : c2); U.map.value = map || null; return m;
  }
  const GEO = {}; const geo = (k, f) => GEO[k] || (GEO[k] = f());
  function add(mesh, life, up, own) {
    if (live.length > 150) kill(live.shift());
    mesh.frustumCulled = false; scene.add(mesh); const o = { m: mesh, L: life, t: 0, up, own }; live.push(o); if (up) up(mesh, 0, 0); return o;
  }
  function kill(o) { scene.remove(o.m); o.dead = true; if (o.m.material && POOL[o.m.material._t]) POOL[o.m.material._t].push(o.m.material); if (o.own) o.m.geometry.dispose(); if (o.end) o.end(); }
  const after = (s, f) => later.push({ t: s, f });

  /* ---------- 기본 부품 ---------- */
  const PLANE = () => geo('pl', () => { const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); return g; });
  const pos = (m, x, y, z) => (m.position.set(x, y, z), m);
  const F = {
    emit, after,
    ring(x, z, r, c, o) { o = o || {}; const m = pos(new T.Mesh(PLANE(), mat('ring', c, o.c2, o.w || 9)), x, o.y || .12, z); m.scale.set(r, 1, r); m.renderOrder = 12; return add(m, o.life || .6, o.follow ? me => me.position.set(o.follow.x, .12, o.follow.z) : null); },
    decal(name, x, z, r, c, o) { o = o || {}; const mt = mat('decal', c, o.c2, o.rot || 0, emblem(name)), m = pos(new T.Mesh(PLANE(), mt), x, o.y || .085, z); m.scale.set(r, 1, r); m.renderOrder = 10; const sp = o.spin || 0, r0 = o.rot || 0; return add(m, o.life || 1.2, (me, u, dt) => { mt.uniforms.k.value += sp * dt; if (o.grow) { const s = r * (o.grow + (1 - o.grow) * (1 - Math.pow(1 - Math.min(1, u * 3), 3))); me.scale.set(s, 1, s); } if (o.follow) me.position.set(o.follow.x, .085, o.follow.z); }); },
    pool(x, z, r, c, o) { o = o || {}; const m = pos(new T.Mesh(PLANE(), mat('pool', c, o.c2)), x, o.y || .07, z); m.scale.set(r, 1, r); m.renderOrder = 9; return add(m, o.life || 1.6); },
    slash(x, y, z, ang, r, c, o) { // ang: 바라보는 방향, 호가 앞을 쓸고 지나감
      o = o || {}; const arc = o.arc || 2.5, w = o.w || .42, g = geo('sl' + arc.toFixed(1) + w, () => { const N = 28, P = [], U = [], Nn = [], I = []; for (let i = 0; i <= N; i++) { const a = (i / N - .5) * arc; for (let j = 0; j < 2; j++) { const q = j ? 1 : 1 - w; P.push(Math.sin(a) * q, 0, Math.cos(a) * q); U.push(i / N, j); Nn.push(0, 1, 0); } if (i < N) { const b = i * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(P, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); b.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); b.setIndex(I); return b; });
      const m = pos(new T.Mesh(g, mat('slash', c, o.c2)), x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(o.pitch || 0, ang, o.tilt || 0); m.scale.set(o.rev ? -r : r, r, r); m.renderOrder = 20; const mv = o.fly || 0;
      return add(m, o.life || .3, (me, u, dt) => { const s = r * (1 + u * .15); me.scale.set(o.rev ? -s : s, s, s); if (mv) { me.position.x += Math.sin(ang) * mv * dt; me.position.z += Math.cos(ang) * mv * dt; } });
    },
    dome(x, z, r, c, o) { o = o || {}; const m = pos(new T.Mesh(geo('dm', () => new T.SphereGeometry(1, 28, 18)), mat('dome', c, o.c2, o.hex === undefined ? 1 : o.hex)), x, o.y === undefined ? .75 : o.y, z); m.scale.setScalar(r); m.renderOrder = 22; return add(m, o.life || 1, (me, u) => { const f = o.follow; if (f) me.position.set(f.x, (o.y === undefined ? .75 : o.y) + (f.y || 0), f.z); if (o.grow) me.scale.setScalar(r * (.2 + .8 * (1 - Math.pow(1 - Math.min(1, u * 2.2), 3)))); if (o.until && !o.until() && u < .85) me._cut = 1; }); },
    column(x, z, r, h, c, o) { o = o || {}; const m = pos(new T.Mesh(geo('co', () => { const g = new T.CylinderGeometry(1, .85, 1, 24, 1, true); g.translate(0, .5, 0); return g; }), mat('column', c, o.c2, o.k || 1.3)), x, .03, z); m.scale.set(r, h, r); m.renderOrder = 18; return add(m, o.life || .7, me => { if (o.follow) me.position.set(o.follow.x, .03, o.follow.z); }); },
    twist(x, z, r, h, c, o) { o = o || {}; const g = geo('tw', () => { const q = new T.CylinderGeometry(1, .28, 1, 26, 6, true); q.translate(0, .5, 0); return q; }); for (let i = 0; i < 2; i++) { const s = i ? .68 : 1, m = pos(new T.Mesh(g, mat('twist', c, o.c2, 1.1)), x, .03, z); m.scale.set(r * s, h * (i ? 1.1 : 1), r * s); m.renderOrder = 19; add(m, o.life || .8, (me, u, dt) => { me.rotation.y += dt * (i ? 9 : 6) * (o.rev ? 1 : -1); if (o.follow) me.position.set(o.follow.x, .03, o.follow.z); if (o.vx) { me.position.x += o.vx * dt; me.position.z += o.vz * dt; } }); } },
    beam(x, z, ang, L, W, c, o) {
      o = o || {}; const g = geo('bm', () => { const q = new T.PlaneGeometry(2, 1); q.rotateX(-Math.PI / 2); q.rotateY(Math.PI); q.translate(0, 0, .5); return q; });
      const mk = (w, y, c1, c2, f, tilt) => { const m = pos(new T.Mesh(g, mat('beam', c1, c2, f)), x, y, z); m.rotation.order = 'YXZ'; m.rotation.set(0, ang, tilt || 0); m.scale.set(w, 1, L); m.renderOrder = 21; add(m, o.life || .6); };
      mk(W * 1.25, .1, c, c, L * .5); mk(W, .85, c, o.c2 === undefined ? 0xffffff : o.c2, L * .7); mk(W * .62, .85, c, 0xffffff, L * .9, 1.2);
    },
    bolt(a, b, c, o) { // 번개: 40ms마다 꺾임을 새로 만듦
      o = o || {}; const N = o.n || 12, W = o.w || .1, g = new T.BufferGeometry(), P = new Float32Array((N + 1) * 6), U = [], I = []; for (let i = 0; i <= N; i++) { U.push(0, .15, 1, .15); if (i < N) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array((N + 1) * 6), 3)); g.setIndex(I);
      const m = new T.Mesh(g, mat('trail', c, o.c2, 1.6)); m.renderOrder = 24; const A = new V3().copy(a), B = new V3().copy(b), d = new V3(), sd = new V3(), q = new V3(), J = o.jag || .35; let nx = 0;
      const re = () => { d.copy(B).sub(A); const len = d.length(); for (let i = 0; i <= N; i++) { const f = i / N, e = Math.sin(f * Math.PI) * J * Math.min(1.6, len * .25); q.copy(A).addScaledVector(d, f); q.x += rnd(-e, e); q.y += rnd(-e, e) * .8; q.z += rnd(-e, e); sd.copy(camera.position).sub(q).cross(d).normalize().multiplyScalar(W * (1 - f * .4)); P.set([q.x - sd.x, q.y - sd.y, q.z - sd.z, q.x + sd.x, q.y + sd.y, q.z + sd.z], i * 6); } g.attributes.position.needsUpdate = true; };
      const L = o.life || .28; return add(m, L, (me, u) => { if (u * L >= nx) { nx += .045; re(); } me.material.uniforms.k.value = 1.7 * (1 - u * u); }, true);
    },
    // 땅에서 솟는 결정·바위·버섯: items [{x,z,h,w,ry,tilt,dl}]
    erupt(x, z, kind, items, c, o) {
      o = o || {}; const parts = [], bs = [], dl = []; for (const it of items) { const L = SPIKE[kind](it, o); for (const e of L) { const m = M(it.x, 0, it.z, 0, it.ry || 0, 0).multiply(M(0, 0, 0, it.tilt || 0, 0, 0)); if (e.m) m.multiply(e.m); parts.push({ g: e.g, m, c: e.c, c2: e.c2 }); for (let i = 0; i < e.g.attributes.position.count; i++) { bs.push(it.x, 0, it.z); dl.push(it.dl || 0); } } }
      const g = merge(parts); g.setAttribute('base', new T.Float32BufferAttribute(bs, 3)); g.setAttribute('dl', new T.Float32BufferAttribute(dl, 1)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(bs.length / 3 * 2), 2));
      const m = pos(new T.Mesh(g, mat('grow', c || 0xffffff, o.rim || 0xffffff, o.k === undefined ? .7 : o.k)), x, 0, z); if (o.ry) m.rotation.y = o.ry; return add(m, o.life || 1.1, null, true);
    },
    // 떠다니는 물체 (항체, 포도알, 왕관 등)
    prop(kind, life, up, c, o) { o = o || {}; const m = new T.Mesh(propGeo(kind), mat('gem', c || 0xffffff, o.rim || 0xffffff, o.k === undefined ? .8 : o.k)); m.scale.setScalar(o.s || 1); return add(m, life, up); },
    // 움직이는 것 뒤에 끌리는 띠: src() → Vector3
    trail(src, c, o) {
      o = o || {}; const N = o.n || 16, W = o.w || .3, g = new T.BufferGeometry(), P = new Float32Array(N * 6), U = [], I = [], H = []; for (let i = 0; i < N; i++) { U.push(0, i / (N - 1), 1, i / (N - 1)); if (i < N - 1) { const k = i * 2; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N * 6), 3)); g.setIndex(I);
      const m = new T.Mesh(g, mat('trail', c, o.c2, o.k || 1.2)); m.renderOrder = 17; const sd = new V3(), d = new V3(); let stop = -1, acc = 0;
      const ob = add(m, 1e9, (me, u, dt) => {
        if (stop < 0) { const s = src(); if (s) { acc += dt; if (!H.length || H[0].distanceTo(s) > .05 || acc > .05) { acc = 0; H.unshift(new V3().copy(s)); if (H.length > N) H.pop(); } else H[0].copy(s); } else stop = 0; }
        if (stop >= 0) { stop += dt; if (H.length > 1 && stop > .012) H.pop(); me.material.uniforms.k.value = (o.k || 1.2) * Math.max(0, 1 - stop / (o.fade || .25)); if (stop > (o.fade || .25)) ob.t = 2e9; }
        for (let i = 0; i < N; i++) { const h = H[Math.min(i, H.length - 1)]; if (!h) return; const q = H[Math.min(i + 1, H.length - 1)], r = H[Math.max(0, Math.min(i, H.length - 1) - 1)]; d.copy(r).sub(q); if (d.lengthSq() < 1e-8) d.set(0, 0, 1); sd.copy(camera.position).sub(h).cross(d).normalize().multiplyScalar(W * (1 - i / N * (o.taper === undefined ? .7 : o.taper))); if (o.flat) sd.set(d.z, 0, -d.x).normalize().multiplyScalar(W); P.set([h.x - sd.x, h.y - sd.y, h.z - sd.z, h.x + sd.x, h.y + sd.y, h.z + sd.z], i * 6); }
        g.attributes.position.needsUpdate = true;
      }, true); return { stop() { if (stop < 0) stop = 0; } };
    }
  };

  const SPIKE = {
    ice: (i, o) => [{ g: G.crystal(i.w, i.h, 6), c: o.lo || '#5a78c8', c2: o.hi || '#eaf6ff' }],
    gem: (i, o) => [{ g: G.crystal(i.w, i.h, 5), c: o.lo || '#0f7f98', c2: o.hi || '#d8ffff' }, { g: G.crystal(i.w * .55, i.h * .5, 5), c: o.lo || '#0f7f98', c2: o.hi || '#aef8ff', m: M(i.w * .7, 0, .05, 0, 0, -.45) }],
    rock: (i, o) => [{ g: G.rock(i.w, i.x * 9), c: o.lo || '#4a3a34', c2: o.hi || '#b08a6c', m: M(0, i.h * .4, 0, 0, 0, 0, 1, i.h / i.w * .6, 1) }],
    gold: (i, o) => [{ g: G.crystal(i.w, i.h, 4), c: o.lo || '#a86a10', c2: o.hi || '#fff2b0' }],
    shroom: (i, o) => [{ g: G.cyl(i.w * .22, i.w * .34, i.h * .75, 8), c: '#d8c6e6', c2: '#fff', m: M(0, i.h * .37, 0) }, { g: G.lathe([[0, .55], [.35, .5], [.75, .28], [1, 0], [.8, .02], [0, .1]], 12), c: o.lo || '#6a3f9c', c2: o.hi || '#d79bff', m: M(0, i.h * .68, 0, 0, 0, 0, i.w) }],
    wall: (i, o) => [{ g: G.box(i.w * 1.6, i.h, i.w * .7), c: o.lo || '#3a3236', c2: o.hi || '#8d7f86', m: M(0, i.h / 2, 0) }, { g: G.box(i.w * .45, i.h * .22, i.w * .75), c: '#8d7f86', c2: '#b8a8ae', m: M(-i.w * .55, i.h * 1.1, 0) }, { g: G.box(i.w * .45, i.h * .22, i.w * .75), c: '#8d7f86', c2: '#b8a8ae', m: M(i.w * .55, i.h * 1.1, 0) }]
  };
  const around = (n, r, o) => { o = o || {}; const L = []; for (let i = 0; i < n; i++) { const a = i / n * TAU + (o.off || 0) + rnd(-.08, .08), q = r * (o.jit ? rnd(1 - o.jit, 1) : 1); L.push({ x: Math.sin(a) * q, z: Math.cos(a) * q, h: rnd(o.h ? o.h[0] : .8, o.h ? o.h[1] : 1.5), w: rnd(o.w ? o.w[0] : .16, o.w ? o.w[1] : .3), ry: a, tilt: o.tilt === undefined ? .35 : o.tilt, dl: (o.dl || 0) + (o.seq ? i / n * o.seq : 0) }); } return L; };

  const cc = (...a) => merge(a);
  const PROP = {
    disc: () => cc({ g: G.tor(.3, .13, 10, 22), c: '#c22a24', c2: '#ff8a74', m: M(0, 0, 0, Math.PI / 2) }, { g: G.cyl(.24, .24, .08, 18), c: '#a01c1c' }),
    sword: () => cc({ g: flat(new T.ConeGeometry(.17, 1.7, 4)), c: '#ffd46a', c2: '#fffbe8', m: M(0, 0, .3, Math.PI / 2, 0, 0, .5, 1, 1.5) }, { g: G.box(.72, .12, .14), c: '#c88a1c', m: M(0, 0, -.52) }, { g: G.cyl(.06, .06, .42, 8), c: '#7a4ac0', m: M(0, 0, -.78, Math.PI / 2) }, { g: G.sph(.1), c: '#ffe9a0', m: M(0, 0, -1.02) }),
    blade: () => cc({ g: flat(new T.ConeGeometry(.16, 1.5, 4)), c: '#0a8ea8', c2: '#eaffff', m: M(0, 0, .2, Math.PI / 2, 0, 0, .55, 1, 1.6) }),
    anti: () => cc({ g: G.cyl(.075, .085, .55, 8), c: '#c8871a', c2: '#ffe48a', m: M(0, 0, -.2, Math.PI / 2) }, { g: G.cyl(.075, .075, .5, 8), c: '#ffe48a', c2: '#fff6c8', m: M(.19, 0, .2, Math.PI / 2, 0, -.75) }, { g: G.cyl(.075, .075, .5, 8), c: '#ffe48a', c2: '#fff6c8', m: M(-.19, 0, .2, Math.PI / 2, 0, .75) }, { g: G.sph(.1), c: '#fffbe0', m: M(.36, 0, .37) }, { g: G.sph(.1), c: '#fffbe0', m: M(-.36, 0, .37) }),
    roll: () => cc({ g: G.cyl(.32, .32, .42, 18), c: '#e8dcc0', c2: '#fffaf0', m: M(0, 0, 0, 0, 0, Math.PI / 2) }, { g: G.cyl(.12, .12, .46, 12), c: '#d84a3c', m: M(0, 0, 0, 0, 0, Math.PI / 2) }, { g: G.tor(.325, .03, 6, 20), c: '#d84a3c', m: M(.12, 0, 0, 0, Math.PI / 2) }),
    spear: () => cc({ g: G.oct(.24), c: '#ffd94a', c2: '#fffbd0', m: M(0, 0, .1, 0, 0, 0, .8, .8, 3.4) }, { g: G.tor(.2, .03, 6, 16), c: '#6ff0ff', m: M(0, 0, -.25) }),
    blob: () => cc({ g: G.sph(.32), c: '#ff6fd0', c2: '#ffd0f2' }, { g: G.sph(.18), c: '#6fe8ff', m: M(.18, .12, -.16) }, { g: G.sph(.15), c: '#ffe96b', m: M(-.17, .08, -.2) }),
    icicle: () => cc({ g: G.crystal(.17, 1.05, 6), c: '#6a80e0', c2: '#f2fbff', m: M(0, 0, -.35, Math.PI / 2) }, { g: G.crystal(.09, .55, 5), c: '#8a7af0', c2: '#fff', m: M(.17, 0, -.3, Math.PI / 2, 0, -.15) }, { g: G.crystal(.09, .55, 5), c: '#8a7af0', c2: '#fff', m: M(-.17, 0, -.3, Math.PI / 2, 0, .15) }),
    corona: () => { const L = [{ g: G.sph(.27, 16, 12), c: '#8c1c50', c2: '#ff6aa8' }]; for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, r = Math.sqrt(1 - y * y), a = i * 2.4, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r), q = new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d); L.push({ g: G.cyl(.03, .035, .16, 6), c: '#c8306e', m: new T.Matrix4().compose(d.clone().multiplyScalar(.33), q, new V3(1, 1, 1)) }, { g: G.sph(.07, 8, 6), c: '#ff9cc4', m: M(d.x * .43, d.y * .43, d.z * .43) }); } return merge(L); },
    acid: () => cc({ g: G.sph(.27), c: '#4aa012', c2: '#d8ff7a', m: M(0, 0, 0, 0, 0, 0, 1, 1, 1.5) }, { g: G.sph(.12), c: '#eaffb0', m: M(.1, .14, .1) }),
    grape: () => { const L = []; for (let i = 0; i < 9; i++) { const y = 1 - (i + .5) / 4.5, r = Math.sqrt(1 - y * y), a = i * 2.4; L.push({ g: G.sph(.19, 10, 8), c: i % 2 ? '#d88a10' : '#f0b020', c2: '#fff0a8', m: M(Math.cos(a) * r * .24, y * .24, Math.sin(a) * r * .24) }); } return merge(L); },
    beads: () => { const L = []; for (let i = 0; i < 5; i++) L.push({ g: G.sph(.2 - i * .02, 12, 9), c: i % 2 ? '#2a78c8' : '#4ab4f0', c2: '#d8f4ff', m: M(Math.sin(i * 1.4) * .07, 0, .35 - i * .27) }); return merge(L); },
    fork: () => { const L = [{ g: G.cyl(.05, .06, .9, 8), c: '#8a4a24', c2: '#d88a4a', m: M(0, 0, -.35, Math.PI / 2) }, { g: G.box(.46, .07, .12), c: '#c8d4dc', m: M(0, 0, .14) }];[-.18, -.06, .06, .18].forEach(x => L.push({ g: G.cone(.045, .48, 6), c: '#d8e2ea', c2: '#fff', m: M(x, 0, .42, Math.PI / 2) })); return merge(L); },
    shard: () => cc({ g: G.crystal(.19, .9, 5), c: '#1296b0', c2: '#e8ffff', m: M(0, 0, -.3, Math.PI / 2) }, { g: G.oct(.13), c: '#8ef6ff', m: M(.24, .05, -.25, 0, .4, 0, 1, 1, 2) }, { g: G.oct(.11), c: '#8ef6ff', m: M(-.22, -.05, -.3, 0, -.4, 0, 1, 1, 2) }),
    spore: () => { const L = [{ g: G.sph(.25, 14, 10), c: '#7a3cb8', c2: '#e8b4ff' }]; for (let i = 0; i < 8; i++) { const y = 1 - (i + .5) / 4, r = Math.sqrt(1 - y * y), a = i * 2.4; L.push({ g: G.sph(.085, 8, 6), c: '#f0d0ff', m: M(Math.cos(a) * r * .28, y * .28, Math.sin(a) * r * .28) }); } return merge(L); },
    snow: () => cc({ g: G.ico(.32, 1), c: '#a8d0f0', c2: '#fff' }, { g: G.crystal(.07, .3, 5), c: '#8cc8ff', c2: '#fff', m: M(0, .2, 0) }),
    ringblade: () => cc({ g: G.tor(.34, .07, 8, 22), c: '#c83028', c2: '#ffb09c', m: M(0, 0, 0, Math.PI / 2) }, ...[0, 1, 2, 3, 4, 5].map(i => ({ g: G.cone(.08, .22, 4), c: '#4adcff', m: M(Math.sin(i * TAU / 6) * .46, 0, Math.cos(i * TAU / 6) * .46, Math.PI / 2, 0, -i * TAU / 6) }))),
    orbS: () => cc({ g: G.sph(.2, 12, 9), c: '#c8f4ff', c2: '#fff' }), rock: () => cc({ g: G.rock(.3, 3), c: '#5a4a44', c2: '#c8a486' }),
    crown: () => { const L = [{ g: G.cyl(.5, .46, .22, 16, true), c: '#c8871a', c2: '#ffdf70' }]; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; L.push({ g: G.cone(.12, .36, 5), c: '#ffcf40', c2: '#fff2b0', m: M(Math.sin(a) * .48, .26, Math.cos(a) * .48) }, { g: G.sph(.08, 8, 6), c: '#ff4a8c', m: M(Math.sin(a) * .48, .48, Math.cos(a) * .48) }); } return merge(L); },
    shield: () => cc({ g: flat(G.lathe([[0, .12], [.3, .1], [.55, 0], [.5, -.03], [0, .02]], 6)), c: '#ffe9a8', c2: '#fff', m: M(0, 0, 0, Math.PI / 2, 0, 0, 1, 1, 1.25) }, { g: G.box(.14, .62, .1), c: '#7a4ac0', m: M(0, 0, .12) }, { g: G.box(.46, .14, .1), c: '#7a4ac0', m: M(0, .08, .12) }),
    drill: () => { const L = [{ g: flat(new T.ConeGeometry(.42, 1.5, 9)), c: '#c02a80', c2: '#ffd0ea', m: M(0, 0, .5, Math.PI / 2) }]; for (let i = 0; i < 4; i++) L.push({ g: G.tor(.36 - i * .08, .05, 6, 18), c: '#ffd76a', m: M(0, 0, .05 + i * .3) }); return merge(L); }
  };
  const PG = {}; function propGeo(k) { if (!PG[k]) { PG[k] = PROP[k](); PG[k].setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(PG[k].attributes.position.count * 2), 2)); } return PG[k]; }

  /* ---------- 바닥 문양 (512px, 영웅마다 다른 상징) ---------- */
  const EM = {};
  function emblem(name) {
    if (EM[name]) return EM[name]; const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.translate(256, 256); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round';
    const circ = (r, w) => { x.lineWidth = w; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.stroke(); }, rep = (n, f) => { for (let i = 0; i < n; i++) { x.save(); x.rotate(i * TAU / n); f(i); x.restore(); } };
    const poly = (n, r, w, o) => { x.lineWidth = w; x.beginPath(); for (let i = 0; i <= n; i++) x.lineTo(Math.cos(i * TAU / n + (o || 0)) * r, Math.sin(i * TAU / n + (o || 0)) * r); x.stroke(); };
    const glow = b => { x.shadowColor = '#fff'; x.shadowBlur = b; }; glow(10);
    const base = () => { circ(244, 5); circ(226, 2); rep(48, i => { x.lineWidth = i % 4 ? 2 : 5; x.beginPath(); x.moveTo(0, -240); x.lineTo(0, i % 4 ? -232 : -228); x.stroke(); }); };
    const E = {
      crack() { let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; rep(11, () => { let px = 0, py = -18, a = -Math.PI / 2, w = 13; for (let k = 0; k < 9; k++) { a = -Math.PI / 2 + (R() - .5) * 1.3; const L = 18 + R() * 18, nx = px + Math.cos(a) * L, ny = py + Math.sin(a) * L; x.lineWidth = w; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke(); if (R() > .55) { x.lineWidth = w * .5; x.beginPath(); x.moveTo(nx, ny); x.lineTo(nx + (R() - .5) * 60, ny - R() * 34); x.stroke(); } px = nx; py = ny; w *= .82; } }); },
      frost() { rep(6, () => { x.lineWidth = 7; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -238); x.stroke(); for (let k = 1; k < 6; k++) { const y = -36 * k - 20, l = 58 - Math.abs(k - 3) * 9; x.lineWidth = 5; x.beginPath(); x.moveTo(-l, y - l * .75); x.lineTo(0, y); x.lineTo(l, y - l * .75); x.stroke(); } }); poly(6, 90, 5, Math.PI / 2); poly(6, 200, 3, 0); },
      shield() { base(); rep(4, () => { x.lineWidth = 6; x.beginPath(); x.moveTo(-34, -206); x.lineTo(34, -206); x.lineTo(30, -150); x.lineTo(0, -122); x.lineTo(-30, -150); x.closePath(); x.stroke(); }); x.lineWidth = 26; x.beginPath(); x.moveTo(0, -92); x.lineTo(0, 92); x.moveTo(-92, 0); x.lineTo(92, 0); x.stroke(); circ(112, 6); rep(8, () => { x.lineWidth = 3; x.beginPath(); x.moveTo(0, -116); x.lineTo(0, -216); x.stroke(); }); },
      cell() { circ(240, 7); circ(150, 4); rep(7, () => { x.lineWidth = 6; x.beginPath(); x.arc(0, -194, 34, 0, TAU); x.stroke(); x.beginPath(); x.arc(0, -194, 13, 0, TAU); x.fill(); }); circ(78, 12); circ(38, 5); },
      vortex() { rep(6, () => { x.lineWidth = 15; x.beginPath(); for (let k = 0; k < 40; k++) { const r = 20 + k * 5.6, a = k * .085; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); x.lineWidth = 4; x.beginPath(); for (let k = 0; k < 40; k++) { const r = 20 + k * 5.6, a = k * .085 + .45; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); }); circ(244, 4); },
      blade() { circ(240, 3); rep(4, () => { x.beginPath(); x.moveTo(0, -240); x.quadraticCurveTo(16, -90, 0, -20); x.quadraticCurveTo(-16, -90, 0, -240); x.fill(); }); x.save(); x.rotate(Math.PI / 4); rep(4, () => { x.beginPath(); x.moveTo(0, -170); x.quadraticCurveTo(10, -80, 0, -30); x.quadraticCurveTo(-10, -80, 0, -170); x.fill(); }); x.restore(); poly(4, 150, 4); poly(4, 150, 4, Math.PI / 4); },
      anti() { base(); rep(8, () => { x.lineWidth = 9; x.beginPath(); x.moveTo(0, -112); x.lineTo(0, -160); x.lineTo(-22, -196); x.moveTo(0, -160); x.lineTo(22, -196); x.stroke(); }); circ(100, 6); rep(12, () => { x.beginPath(); x.moveTo(-9, -52); x.lineTo(0, -94); x.lineTo(9, -52); x.fill(); }); circ(46, 7); },
      net() { circ(240, 7); for (let r = 50; r < 240; r += 46) circ(r, 4); rep(14, i => { x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(30, -80, -30, -160, 6, -240); x.stroke(); }); rep(7, () => { x.beginPath(); x.arc(0, -142, 11, 0, TAU); x.fill(); }); },
      zap() { base(); rep(9, () => { x.lineWidth = 7; x.beginPath(); x.moveTo(0, -40); x.lineTo(14, -82); x.lineTo(-10, -112); x.lineTo(16, -160); x.lineTo(-4, -216); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(16, -160); x.lineTo(42, -186); x.stroke(); x.beginPath(); x.arc(-4, -218, 8, 0, TAU); x.fill(); }); circ(42, 8); },
      bloom() { rep(8, () => { x.lineWidth = 5; x.beginPath(); x.moveTo(0, -46); x.bezierCurveTo(-64, -110, -44, -214, 0, -240); x.bezierCurveTo(44, -214, 64, -110, 0, -46); x.stroke(); x.lineWidth = 3; x.beginPath(); x.moveTo(0, -56); x.lineTo(0, -210); x.stroke(); }); x.save(); x.rotate(Math.PI / 8); rep(8, () => { x.globalAlpha = .55; x.beginPath(); x.moveTo(0, -40); x.bezierCurveTo(-34, -80, -24, -142, 0, -160); x.bezierCurveTo(24, -142, 34, -80, 0, -40); x.fill(); }); x.restore(); circ(36, 8); },
      sun() { circ(120, 8); circ(98, 3); rep(16, i => { x.beginPath(); x.moveTo(-15, -132); x.quadraticCurveTo(i % 2 ? 14 : 0, -180, 0, i % 2 ? -206 : -244); x.quadraticCurveTo(i % 2 ? -6 : 0, -178, 15, -132); x.fill(); }); rep(6, () => { x.lineWidth = 6; x.beginPath(); x.moveTo(0, -30); x.lineTo(0, -88); x.stroke(); }); circ(26, 8); },
      crown() { base(); rep(12, i => { x.lineWidth = 6; x.beginPath(); x.moveTo(0, -128); x.lineTo(0, -186); x.stroke(); x.beginPath(); x.arc(0, -198, i % 2 ? 9 : 14, 0, TAU); x.fill(); }); circ(124, 8); rep(5, () => { x.beginPath(); x.moveTo(-30, -40); x.lineTo(0, -108); x.lineTo(30, -40); x.closePath(); x.lineWidth = 5; x.stroke(); }); circ(34, 6); },
      bio() { circ(240, 8); circ(206, 3); rep(3, () => { x.lineWidth = 19; x.beginPath(); x.arc(0, -84, 66, .62 * Math.PI, 2.38 * Math.PI); x.stroke(); }); circ(34, 11); rep(24, () => { x.beginPath(); x.arc(0, -223, 5, 0, TAU); x.fill(); }); },
      chain() { rep(12, i => { x.lineWidth = 9; x.beginPath(); x.arc(0, -204, 31, 0, TAU); x.stroke(); }); rep(8, () => { x.lineWidth = 6; x.beginPath(); x.arc(0, -112, 25, 0, TAU); x.stroke(); }); circ(156, 4); circ(58, 7); rep(3, () => { x.beginPath(); x.arc(0, -26, 13, 0, TAU); x.fill(); }); },
      flame() { rep(14, i => { const h = i % 2 ? 210 : 244; x.beginPath(); x.moveTo(-26, -118); x.bezierCurveTo(-40, -160, -6, -170, -6, -h); x.bezierCurveTo(26, -180, 40, -150, 24, -118); x.closePath(); x.lineWidth = 6; x.stroke(); }); circ(110, 8); poly(3, 96, 6, -Math.PI / 2); poly(3, 96, 6, Math.PI / 2); },
      fort() { poly(8, 238, 12, Math.PI / 8); poly(8, 190, 4, Math.PI / 8); rep(8, () => { x.lineWidth = 7; x.strokeRect(-22, -232, 44, 34); }); poly(4, 128, 8, 0); poly(4, 128, 8, Math.PI / 4); circ(52, 9); },
      drill() { for (let q = 0; q < 3; q++) { x.save(); x.rotate(q * TAU / 3); x.lineWidth = 11; x.beginPath(); for (let k = 0; k < 90; k++) { const r = 12 + k * 2.5, a = k * .115; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); x.restore(); } rep(20, () => { x.beginPath(); x.moveTo(-14, -222); x.lineTo(10, -248); x.lineTo(14, -220); x.fill(); }); },
      gem() { poly(6, 240, 8); poly(6, 150, 5, Math.PI / 6); rep(6, () => { x.lineWidth = 5; x.beginPath(); x.moveTo(240, 0); x.lineTo(130, 75); x.lineTo(130, -75); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(0, 0); x.lineTo(130, 75); x.stroke(); }); poly(3, 74, 6); poly(3, 74, 6, Math.PI); },
      spore() { circ(238, 5); rep(16, () => { x.lineWidth = 4; x.beginPath(); x.moveTo(0, -60); x.bezierCurveTo(24, -110, -24, -150, 0, -196); x.stroke(); x.beginPath(); x.arc(0, -206, 14, 0, TAU); x.fill(); }); rep(8, () => { x.beginPath(); x.arc(0, -108, 9, 0, TAU); x.fill(); }); circ(60, 8); circ(26, 4); },
      drops() { let s = 5; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 70; i++) { const a = R() * TAU, r = 40 + R() * 195, q = 4 + R() * 15 * (1 - r / 300); x.beginPath(); x.ellipse(Math.cos(a) * r, Math.sin(a) * r, q * 1.8, q, a, 0, TAU); x.fill(); } },
      aim() { circ(240, 9); circ(222, 3); rep(4, () => { x.beginPath(); x.moveTo(-16, -214); x.lineTo(16, -214); x.lineTo(0, -178); x.fill(); }); },
      level() { base(); rep(6, () => { x.beginPath(); x.moveTo(-24, -120); x.lineTo(0, -200); x.lineTo(24, -120); x.lineTo(0, -140); x.fill(); }); poly(6, 104, 6, Math.PI / 6); circ(50, 5); }
    };
    (E[name] || base)(); const t = new T.CanvasTexture(c); t.anisotropy = 4; return (EM[name] = t);
  }

  function init(sc, cam, quality) { if (scene === sc) return; scene = sc; camera = cam; Qk = quality || 1; initParticles(); }
  const cam = new V3();
  function update(dt) {
    time += dt;
    for (let i = later.length - 1; i >= 0; i--) { const l = later[i]; l.t -= dt; if (l.t <= 0) { later.splice(i, 1); l.f(); } }
    for (let i = live.length - 1; i >= 0; i--) {
      const o = live[i]; o.t += dt; if (o.t >= o.L) { kill(o); live.splice(i, 1); continue; } const u = o.t / o.L, U = o.m.material.uniforms; if (U) { U.p.value = u; U.t.value = time; } if (o.up) o.up(o.m, u, dt);
    }
    let n = 0; for (const o of live) { const c = o.m.scale.x; if (o.t < o.L * .8) n += c > 2.4 ? 1.5 : .7; } const dg = Math.max(.42, Math.min(1, 1.12 - n * .024)); DIM.value += (dg - DIM.value) * Math.min(1, dt * 14);
    stepParticles(dt);
  }
  function clear() { live.forEach(kill); live.length = 0; later.length = 0; while (PS.length) FREE.push(PS.pop()); }
  // 전투 중 처음 쓰는 셰이더 때문에 멈칫하지 않도록 미리 한 번 그림
  function warm() { ['ring', 'dome', 'column', 'gem', 'grow', 'trail', 'beam', 'twist', 'slash', 'pool'].forEach(k => { const g = k === 'gem' ? propGeo('orbS') : k === 'grow' ? null : PLANE(); if (g) add(pos(new T.Mesh(g, mat(k, 0x000000, 0x000000)), 0, -30, 0), .05); }); F.erupt(0, -400, 'ice', [{ x: 0, z: 0, h: .1, w: .1 }], 0, { life: .05 }); F.decal('aim', 0, -400, 1, 0, { life: .05 }); }
  Object.assign(F, { init, update, clear, warm, around, propGeo, mat, NOISE, NZ, emblem, add, V3 });
  Object.defineProperties(F, { now: { get: () => time }, count: { get: () => ({ live: live.length, ps: PS.length }) }, quality: { get: () => Qk, set: v => { Qk = v; } }, scene: { get: () => scene } });
  window.BioFX = F;
})();
