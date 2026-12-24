/* 바이오 칼바람 전장: 얼어붙은 세포 협곡 위의 돌다리
   - 바닥·난간·조각상·절벽은 한 덩어리로 합쳐 그림 (그리기 호출 최소)
   - 미니언·체력바·수풀은 인스턴싱, 움직임은 셰이더에서 계산 */
(function () {
  'use strict';
  const T = THREE, { merge, M, G, rnd, clamp } = window.BioKit, TAU = Math.PI * 2;
  const V3 = T.Vector3;
  let S = 9; const R = () => (S = (S * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a);
  const time = { value: 0 }, W = { time };
  let scene, bounds, HALF, q = 1; const glowMats = [], spins = [];
  const C = { stone: '#7c8ba6', stone2: '#8493ae', dark: '#4c5a76', deep: '#2e3a54', gold: '#d9a441', gold2: '#ffe39a', cell: '#2fc4e8', cell2: '#c8fbff', germ: '#e0407e', germ2: '#ffc0dc' };
  const TC = { cell: { a: 0x35d6ff, b: 0xe4fcff, st: '#7f97b6', st2: '#8ea4c2', dk: '#40587c', cl: '#1f86b8', cl2: '#6fe0ff', b2: '#bdf4ff' }, germ: { a: 0xff4a94, b: 0xffe0ee, st: '#83708f', st2: '#9a82a6', dk: '#4c3a5c', cl: '#9c2458', cl2: '#ff6aa8', b2: '#ffc4dc' } };

  /* ---------- 그림 텍스처 ---------- */
  function canvasTex(w, h, f, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; return t; }
  function flagstones() {
    return canvasTex(1024, 1024, (x, w) => {
      S = 31; x.fillStyle = '#39465e'; x.fillRect(0, 0, w, w); const rows = [122, 150, 108, 142, 116, 134, 128, 124]; let y = 0;
      const stone = (X, Y, W2, H) => {
        const p = [], n = 10; for (let i = 0; i <= n; i++) { const t = i / n * TAU; const cx = Math.cos(t), sy = Math.sin(t), k = 1 / Math.max(Math.abs(cx), Math.abs(sy)); p.push([X + W2 / 2 + cx * k * (W2 / 2 - 5) * (1 - .035 * R()) * (Math.abs(Math.abs(cx) - Math.abs(sy)) < .3 ? .95 : 1), Y + H / 2 + sy * k * (H / 2 - 5) * (1 - .05 * R()) * (Math.abs(Math.abs(cx) - Math.abs(sy)) < .3 ? .95 : 1)]); }
        const path = (dx, dy) => { x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0] + dx, q[1] + dy) : x.moveTo(q[0] + dx, q[1] + dy)); x.closePath(); };
        const v = rr(-13, 13), hue = rr(-6, 6), c = (d) => `rgb(${126 + v + hue + d},${140 + v + d},${166 + v - hue + d})`;
        x.fillStyle = 'rgba(18,26,44,.75)'; path(4, 6); x.fill();
        const g = x.createLinearGradient(X, Y, X + W2 * .5, Y + H); g.addColorStop(0, c(20)); g.addColorStop(.5, c(0)); g.addColorStop(1, c(-22)); x.fillStyle = g; path(0, 0); x.fill();
        x.save(); path(0, 0); x.clip();
        for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${R() < .5 ? '210,225,250' : '40,54,84'},${rr(.03, .11)})`; x.beginPath(); x.ellipse(X + R() * W2, Y + R() * H, rr(5, 28), rr(3, 14), R() * 3, 0, TAU); x.fill(); }
        x.lineWidth = 6; x.strokeStyle = 'rgba(226,238,255,.5)'; path(3, 3); x.stroke(); x.strokeStyle = 'rgba(34,46,74,.42)'; path(-3, -4); x.stroke();
        if (R() < .4) { let cx = X + R() * W2, cy = Y; x.strokeStyle = 'rgba(30,42,68,.7)'; x.lineWidth = 2.6; x.beginPath(); x.moveTo(cx, cy); for (let i = 0; i < 6; i++) { cx += rr(-16, 16); cy += H / 5.2; x.lineTo(cx, cy); } x.stroke(); x.strokeStyle = 'rgba(230,240,255,.28)'; x.lineWidth = 1.4; x.translate(2.4, 1); x.stroke(); }
        x.restore();
      };
      for (const H of rows) { let X = -rr(20, 120), X0 = X; const ws = []; while (X < X0 + w) { const W2 = rr(130, 250); ws.push([X, W2]); X += W2; } const k = w / (X - X0); for (const [a, b] of ws) { const A = X0 + (a - X0) * k; for (const o of [0, w]) stone(A + o, y, b * k, H); } y += H; }
    }, true);
  }
  // 회색조 잡음 (눈·안개에 씀)
  const noiseTex = () => canvasTex(256, 256, (x) => { S = 77; x.fillStyle = '#808080'; x.fillRect(0, 0, 256, 256); for (let k = 0; k < 4; k++) for (let i = 0; i < [40, 110, 300, 900][k]; i++) { const r = [46, 24, 11, 4][k], X = R() * 256, Y = R() * 256, l = R() < .5 ? 0 : 255; for (const a of [-256, 0, 256]) for (const b of [-256, 0, 256]) { if (X + a < -r || X + a > 256 + r || Y + b < -r || Y + b > 256 + r) continue; const g = x.createRadialGradient(X + a, Y + b, 0, X + a, Y + b, r); g.addColorStop(0, `rgba(${l},${l},${l},.2)`); g.addColorStop(1, `rgba(${l},${l},${l},0)`); x.fillStyle = g; x.fillRect(X + a - r, Y + b - r, r * 2, r * 2); } } }, true);

  const lam = o => new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o));
  let NT, stoneMat, glowV;
  const mesh = (g, m, cast, recv) => { const o = new T.Mesh(g, m); o.castShadow = !!cast; o.receiveShadow = !!recv; return o; };
  function glow(type, c1, c2, k, map) { const m = window.BioFX.mat(type, c1, c2, k, map); m.uniforms.p.value = .3; glowMats.push(m); return m; }
  const plane = (r, m, x, y, z) => { const g = new T.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.scale.set(r, 1, r); o.position.set(x, y, z); o.renderOrder = 6; return o; };

  /* ---------- 바닥 ---------- */
  function ground() {
    const NX = 145, NZ = 16, P = [], U = [], Cc = [], I = [], a = new T.Color(), cell = new T.Color('#a8c8e8'), mid = new T.Color('#c4cbe0'), germ = new T.Color('#d0b4d8');
    for (let i = 0; i <= NX; i++) {
      const x = -HALF + i / NX * HALF * 2, b = bounds(x);
      for (let j = 0; j <= NZ; j++) {
        const t = j / NZ, z = b.minZ - .5 + (b.maxZ - b.minZ + 1) * t, e = Math.min(z - b.minZ, b.maxZ - z);
        P.push(x, e < 0 ? .1 : 0, z); U.push(x / 8, z / 8); const s = clamp(x / 60, -1, 1); a.copy(mid).lerp(s < 0 ? cell : germ, Math.abs(s)); const ao = .84 + .16 * clamp(e / 1.6, 0, 1); a.multiplyScalar(ao * 1.02); Cc.push(a.r, a.g, a.b);
        if (i < NX && j < NZ) { const k = i * (NZ + 1) + j; I.push(k, k + 1, k + NZ + 1, k + 1, k + NZ + 2, k + NZ + 1); }
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setAttribute('color', new T.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.computeVertexNormals();
    const m = lam({ map: flagstones() });
    m.onBeforeCompile = s => {
      s.uniforms.uT = time; s.uniforms.uN = { value: NT };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;uniform float uT;uniform sampler2D uN;float seg(float d,float w){return smoothstep(w,w*.35,abs(d));}')
        // 눈: 가장자리와 곳곳에 쌓임
        .replace('#include <color_fragment>', `#include <color_fragment>
          float n1=texture2D(uN,vW.xz*.045).r,n2=texture2D(uN,vW.xz*.21).r;float hw=mix(5.8,8.8,clamp((abs(vW.x)-46.)/10.,0.,1.));float eg=smoothstep(hw-2.6,hw+.2,abs(vW.z));
          float sn=smoothstep(.6,.76,n1*.62+n2*.38+eg*.34);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.7,.79,.93)*(.86+n2*.2),sn*.86);
          float cen=length(vW.xz);float inl=0.,sd=vW.x<0.?0.:1.;float ax=abs(vW.x);
          float s1=sin(vW.x*.3)*1.75,s2=-s1;float fade=smoothstep(50.,44.,ax)*smoothstep(4.6,6.2,cen);
          inl+=(seg(vW.z-s1,.13)+seg(vW.z-s2,.13))*fade;float rx=fract(vW.x*.5+.5)-.5;inl+=seg(rx,.05)*step(min(s1,s2),vW.z)*step(vW.z,max(s1,s2))*fade*.8;
          inl+=seg(cen-4.1,.12)+seg(cen-3.5,.06)+seg(cen-1.5,.08);float an=atan(vW.z,vW.x);inl+=seg(abs(fract(an*1.9099)-.5)-.0,.035)*step(1.5,cen)*step(cen,3.5)*.8;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.42,clamp(inl,0.,1.)*(1.-sn));`)
        .replace('#include <dithering_fragment>', `#include <dithering_fragment>
          vec3 gc=mix(vec3(.16,.72,1.),vec3(1.,.26,.62),smoothstep(-9.,9.,vW.x));float pu=.35+.65*pow(.5+.5*sin(ax*.45-uT*1.7),3.);
          gl_FragColor.rgb+=gc*clamp(inl,0.,1.)*pu*(1.-sn*.85)*.62;`);
    };
    const o = mesh(g, m, false, true); scene.add(o); W.ground = o;
  }

  /* ---------- 합쳐 그릴 돌 물체 ---------- */
  const flat = g => { const o = g.index ? g.toNonIndexed() : g; o.computeVertexNormals(); return o; };
  function block(x, y, z, sx, sy, sz, c, c2, ry, snow) { const g = new T.BoxGeometry(sx, sy, sz, 1, 1, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const s = p.getY(i) > 0 ? .93 : 1; p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } return { g: flat(g), m: M(x, y + sy / 2, z, 0, ry || 0, rr(-.02, .02)), c, c2, snow }; }
  // 눈 덮인 주상절리 바위섬 (육각 기둥 묶음)
  function cliff(x, y, z, r, h, seed, tint) {
    const L = [], n = 13; for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, d = i ? Math.sqrt(i / n) * r : 0, w = r * rr(.3, .44), H = h * (1.95 - d / r * rr(.55, 1.05)); const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d, m = M(px, y - h + H / 2, pz, rr(-.05, .05), rr(0, 1), rr(-.05, .05)); L.push({ g: flat(new T.CylinderGeometry(w * .9, w * 1.08, H, 6)), m, c: tint[0], c2: tint[1], snow: -50 }); }
    return L;
  }
  const pine = (x, y, z, s, c) => { const L = [{ g: G.cyl(.12 * s, .18 * s, .8 * s, 6), m: M(x, y + .4 * s, z), c: '#3a3140' }]; for (let i = 0; i < 4; i++) { const r = (1.05 - i * .2) * s, Y = y + (.75 + i * .62) * s; L.push({ g: flat(new T.ConeGeometry(r, 1.05 * s, 9)), m: M(x, Y, z, 0, i * .5 + x, 0), c: c[0], c2: c[1] }, { g: flat(new T.ConeGeometry(r * .8, .5 * s, 9)), m: M(x, Y + .34 * s, z, 0, i * .5 + x, 0), c: '#8ea6c8', c2: '#c4d4ec' }); } return L; };
  // 두 가닥 나선 기둥 (DNA 첨탑)
  const helix = (x, y, z, r, h, c1, c2, turn) => { const L = [], n = 26; for (let i = 0; i < n; i++) { const a = i / n * TAU * (turn || 1.6), Y = y + i / n * h; for (const o of [0, Math.PI]) L.push({ g: G.sph(r * .3, 7, 5), m: M(x + Math.cos(a + o) * r, Y, z + Math.sin(a + o) * r), c: o ? c1 : c2 }); if (i % 3 === 0) L.push({ g: G.cyl(r * .1, r * .1, r * 2, 5), m: M(x, Y, z, 0, -a, Math.PI / 2), c: '#c3d2ea' }); } return L; };
  function guardian(x, z, side, team) { // 검을 짚은 석상
    const c = team === 'cell' ? ['#5f7391', '#b2c4dc'] : ['#65526f', '#b69fbe'], ry = side < 0 ? 0 : Math.PI, L = [], add = (g, px, py, pz, rx, ryy, rz, sx, sy, sz, c1, c2, sn) => { const m = M(x, 0, z, 0, ry, 0).multiply(M(px, py, pz, rx, ryy, rz, sx, sy, sz)); L.push({ g, m, c: c1 || c[0], c2: c2 || c[1], snow: sn }); };
    add(flat(G.cyl(.95, 1.1, .5, 8)), 0, .1, 0); add(flat(G.cyl(.74, .86, .5, 8)), 0, .55, 0, 0, 0, 0, 1, 1, 1, null, null, .78);
    add(G.lathe([[.62, 0], [.55, .5], [.4, 1.15], [.44, 1.5], [.2, 1.75], [0, 1.8]], 14), 0, .8, 0); add(G.sph(.27, 12, 9), -.42, 2.2, 0, 0, 0, 0, 1, .9, 1, null, null, 2.32); add(G.sph(.27, 12, 9), .42, 2.2, 0, 0, 0, 0, 1, .9, 1, null, null, 2.32);
    add(G.sph(.42, 16, 12), 0, 2.72, .02, 0, 0, 0, 1, 1.02, 1, null, null, 2.98); add(G.cone(.3, .5, 10), 0, 3.12, -.12, -.35, 0, 0, 1, 1, 1, null, null, 2.98);
    add(G.sph(.34, 14, 10), 0, 2.68, .14, 0, 0, 0, 1, .9, .9, '#39475f', '#4c5b76'); for (const s of [-1, 1]) add(G.sph(.045, 6, 5), s * .13, 2.72, .44, 0, 0, 0, 1, 1, .6, team === 'cell' ? '#9ff4ff' : '#ffa8cc'); add(G.box(.2, .025, .03), 0, 2.6, .44, 0, 0, 0, 1, 1, 1, team === 'cell' ? '#9ff4ff' : '#ffa8cc');
    for (const s of [-1, 1]) add(G.cyl(.1, .13, .75, 8), s * .3, 1.95, .28, -1.0, 0, s * .45); add(flat(new T.ConeGeometry(.13, 1.35, 4)), 0, 1.25, .62, Math.PI, .78, 0, 1, 1, .5, '#8fa2be', '#e4eefc'); add(G.box(.62, .1, .14), 0, 1.9, .62, 0, 0, 0, 1, 1, 1, C.gold, C.gold2); add(G.cyl(.05, .05, .34, 7), 0, 2.08, .62, 0, 0, 0, 1, 1, 1, C.gold);
    return L;
  }
  const flames = [];
  function brazier(x, z) { flames.push([x, 1.32, z, .8]); return [{ g: flat(G.cyl(.36, .46, .3, 6)), m: M(x, .15, z), c: '#4c5a76', c2: '#8a99b4' }, { g: G.cyl(.12, .16, .7, 6), m: M(x, .6, z), c: '#4c5a76', c2: '#8a99b4' }, { g: flat(G.lathe([[.1, 0], [.4, .16], [.46, .34], [.36, .3], [0, .22]], 8)), m: M(x, .88, z), c: '#6b4a22', c2: '#d9a441' }]; }

  function scenery() {
    S = 5; const st = [], sideA = [], sideB = []; const XS = [-46, -28, -14, 14, 28, 46];
    // 난간: 눈 쌓인 돌 블록, 군데군데 부서짐
    for (const sd of [-1, 1]) for (let x = -HALF + 1; x < HALF - 1; x += 1.55) {
      const b = bounds(x), z = sd < 0 ? b.minZ - .32 : b.maxZ + .32; if (R() < .12) { st.push({ g: G.rock(.22, x), m: M(x, .1, z + rr(-.2, .2)), c: C.dark, c2: C.stone2, snow: .2 }); continue; }
      const h = rr(.34, .5) + (Math.round(x / 1.55) % 4 === 0 ? .28 : 0); st.push(block(x, 0, z, 1.42, h, .56, C.dark, C.stone2, rr(-.05, .05), h - .1));
    }
    // 다리 옆면과 교각
    for (const sd of [-1, 1]) for (let x = -HALF; x < HALF; x += 6) { const b = bounds(x + 3), z = sd < 0 ? b.minZ - .75 : b.maxZ + .75; st.push({ g: G.box(6.05, 3, .5), m: M(x + 3, -1.6, z), c: '#141d33', c2: '#56657f' }); st.push({ g: flat(G.cyl(.7, 1.15, 15, 6)), m: M(x + 3, -8, z), c: '#0c1426', c2: '#46546e' }); }
    // 양쪽 절벽·눈 덮인 바위섬
    for (const sd of [-1, 1]) for (let i = 0; i < 17; i++) { const x = -84 + i * 10.6 + rr(-3, 3), far = i % 2; const z = sd * (far ? rr(23, 30) : rr(14.5, 17.5)), r = far ? rr(5, 7.5) : rr(2.4, 4), y = far ? -11 : -9.5, h = far ? rr(7, 10) : rr(5.2, 7.6); const tint = x < -20 ? ['#0d1c34', '#4a6a90'] : x > 20 ? ['#1b1130', '#6c5480'] : ['#141d34', '#566684']; st.push(...cliff(x, y, z, r, h, i * 1.7 + sd, tint)); if (R() < .8) st.push(...pine(x + rr(-1, 1), y + h * .88, z + rr(-1, 1), rr(.8, 1.35), x < 0 ? ['#174a5c', '#3c8f96'] : ['#4c2450', '#9a4d86'])); if (!far && R() < .5) st.push(...pine(x + 1.6, y + h * .72, z + 1, rr(.55, .8), x < 0 ? ['#174a5c', '#3c8f96'] : ['#4c2450', '#9a4d86'])); }
    // 거대한 나선 첨탑
    st.push(...helix(-36, -7, -17.5, 1.25, 12, '#5fd2ec', '#d6a84c'), ...helix(36, -7, -17.5, 1.25, 12, '#e8659c', '#d6a84c'), ...helix(-36, -7, 17.5, 1.25, 10, '#5fd2ec', '#d6a84c'), ...helix(36, -7, 17.5, 1.25, 10, '#e8659c', '#d6a84c'));
    // 카메라 반대쪽에는 석상, 앞쪽에는 낮은 화로 (진영에 따라 바뀜)
    XS.forEach(x => { const b = bounds(x), tm = x < 0 ? 'cell' : 'germ', z0 = b.minZ - 1.25, z1 = b.maxZ + 1.25; for (const z of [z0, z1]) st.push({ g: flat(G.cyl(1.5, 1.1, 1.6, 8)), m: M(x, -.75, z), c: '#1c2640', c2: C.stone2, snow: 0 }); flames.length = 0; sideA.push(...guardian(x, z0, -1, tm), ...brazier(x, z1)); sideA.f = (sideA.f || []).concat(flames.slice()); flames.length = 0; sideB.push(...guardian(x, z1, 1, tm), ...brazier(x, z0)); sideB.f = (sideB.f || []).concat(flames.slice()); });
    // 기지: 분수 단, 상점
    for (const [tm, x] of [['cell', -67], ['germ', 67]]) {
      const t = TC[tm]; st.push({ g: G.tor(3.05, .3, 8, 36), m: M(x, .12, 0, Math.PI / 2, 0, 0, 1, 1, .9), c: t.dk, c2: t.st2 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; st.push({ g: flat(G.cyl(.18, .26, .8, 6)), m: M(x + Math.cos(a) * 3.05, .4, Math.sin(a) * 3.05), c: t.dk, c2: t.st2 }, { g: G.crystal(.15, .5, 5), m: M(x + Math.cos(a) * 3.05, .8, Math.sin(a) * 3.05), c: t.cl, c2: t.cl2 }); }
      for (const z of [-6.9, 6.9]) { const sx = x + (tm === 'cell' ? 1 : -1), f = z < 0 ? 1 : -1; const A = (g, px, py, pz, c, c2, rx, ry, rz, s) => st.push({ g, m: M(sx, 0, z, 0, f > 0 ? 0 : Math.PI, 0).multiply(M(px, py, pz, rx || 0, ry || 0, rz || 0, s || 1)), c, c2 });
        A(G.box(3, .85, .7), 0, .42, .45, '#5a3a24', '#a8713c'); A(G.box(3.2, .1, .9), 0, .9, .45, '#c89a4a', '#ffe0a0'); for (const s of [-1, 1]) A(G.cyl(.08, .1, 2.3, 6), s * 1.5, 1.15, .5, '#4a3020', '#8a5c34'); for (let i = 0; i < 6; i++) A(G.box(.58, .08, 1.7), -1.45 + i * .58, 2.35, .1, i % 2 ? '#e8edf6' : t.cl, i % 2 ? '#fff' : t.cl2, .28);
        A(G.sph(.55, 14, 10), 0, 1.25, -.25, tm === 'cell' ? '#e8c65c' : '#9a6ad0', tm === 'cell' ? '#fff0b0' : '#e0c0ff'); for (const s of [-1, 1]) A(G.sph(.055, 6, 5), s * .18, 1.36, .27, '#241a30'); A(G.box(.26, .03, .04), 0, 1.2, .3, '#241a30'); for (let i = 0; i < 4; i++) A(G.lathe([[0, 0], [.12, .02], [.13, .14], [.05, .22], [.05, .32], [0, .32]], 8), -1.1 + i * .72, .95, .5, ['#e0405a', '#3a9cff', '#ffc83a', '#5ae08a'][i], '#fff'); }
    }
    scene.add(mesh(merge(st), stoneMat, false, true));
    W.sideA = new T.Group(); W.sideB = new T.Group(); W.sideA.add(mesh(merge(sideA), stoneMat, true, false)); W.sideB.add(mesh(merge(sideB), stoneMat, true, false));
    [[W.sideA, sideA.f], [W.sideB, sideB.f]].forEach(([g, f]) => { const m = fireMesh(f); g.add(m); scene.add(g); });
    // 분수 물과 룬
    for (const [tm, x] of [['cell', -67], ['germ', 67]]) { scene.add(plane(3, glow('pool', tm === 'cell' ? 0x2aa8e0 : 0xc83a86, TC[tm].b), x, .06, 0), plane(6.2, glow('decal', TC[tm].a, TC[tm].b, 0, window.BioFX.emblem(tm === 'cell' ? 'anti' : 'crown')), x, .05, 0)); }
  }
  function fireMesh(list) {
    const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', new T.InstancedBufferAttribute(new Float32Array([].concat(...list)), 4)); g.instanceCount = list.length;
    const m = new T.ShaderMaterial({ uniforms: { uT: time, uNz: window.BioFX.NZ }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: `attribute vec4 iP;uniform float uT;varying vec2 u;varying float s;void main(){u=position.xy;s=iP.x*3.1+iP.z;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=vec2(position.x,position.y*1.35-.12)*iP.w;gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec2 u;varying float s;uniform float uT;` + window.BioFX.NOISE + `void main(){float y=u.y,x=u.x*2.;x+=(fb(vec2(x*2.+s,y*2.4-uT*2.6))-.5)*y*1.7;float w=(1.-y)*(.62+.38*sin(y*3.1));float d=1.-abs(x)/max(w,.01);float n=fb(vec2(x*3.+s,y*3.-uT*3.4));float a=smoothstep(0.,.55,d*(.6+n*.9))*smoothstep(1.,.5,y+n*.2);vec3 c=mix(vec3(1.,.28,.05),vec3(1.,.86,.42),smoothstep(.2,1.,d*n*2.2-y*.5));gl_FragColor=vec4(c*a,a);}` });
    const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 8; return o;
  }

  /* ---------- 심연·안개·눈 ---------- */
  function abyss() {
    const mk = (y, frag, op) => { const m = new T.ShaderMaterial({ uniforms: { uT: time, uN: { value: NT } }, transparent: op, depthWrite: !op, vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: 'varying vec3 w;uniform float uT;uniform sampler2D uN;float n(vec2 p){return texture2D(uN,p).r;}' + frag }); const g = new T.PlaneGeometry(300, 150); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.position.y = y; o.renderOrder = op ? 1 : 0; scene.add(o); return o; };
    mk(-17, `void main(){vec2 p=w.xz*.012;float a=n(p+vec2(uT*.004,0.)),b=n(p*2.3-vec2(uT*.007,uT*.003)+a*.25);float s=smoothstep(-34.,34.,w.x);vec3 deep=mix(vec3(.03,.085,.17),vec3(.1,.04,.15),s),hi=mix(vec3(.13,.36,.56),vec3(.46,.14,.38),s);float v=smoothstep(.42,.7,a*.5+b*.5);float ve=smoothstep(.035,.0,abs(b-.5))*smoothstep(.45,.6,a);vec3 c=mix(deep,hi,v*.62)+mix(vec3(.12,.6,.85),vec3(.9,.2,.5),s)*ve*.5;gl_FragColor=vec4(c,1.);}`, false);
    mk(-5.2, `void main(){vec2 p=w.xz*.017;float a=n(p+vec2(uT*.006,uT*.002)),b=n(p*2.1-vec2(uT*.009,0.));float s=smoothstep(-34.,34.,w.x);float A=smoothstep(.5,.78,a*.6+b*.4)*.55*smoothstep(7.,14.,abs(w.z));gl_FragColor=vec4(mix(vec3(.62,.8,.95),vec3(.86,.68,.86),s),A);}`, true);
    // 떠내려가는 적혈구 원반
    const g = new T.InstancedBufferGeometry(), d = new T.TorusGeometry(.42, .2, 7, 14); g.index = d.index; g.attributes.position = d.attributes.position; g.attributes.normal = d.attributes.normal; const n = 44, a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([rr(-90, 90), rr(-11, -3.4), (R() < .5 ? -1 : 1) * rr(9.5, 26), rr(0, 9)], i * 4); g.setAttribute('iP', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = n;
    const o = new T.Mesh(g, new T.ShaderMaterial({ uniforms: { uT: time }, vertexShader: 'attribute vec4 iP;uniform float uT;varying float l;varying float h;void main(){float a=uT*.7+iP.w,s=sin(a),c=cos(a);mat3 r=mat3(1.,0.,0.,0.,c,s,0.,-s,c);vec3 p=r*position*vec3(1.,1.,.7);vec3 b=iP.xyz;b.x=mod(b.x+uT*(1.1+fract(iP.w)*1.3)+90.,180.)-90.;b.y+=sin(uT*.8+iP.w)*.5;l=.45+.6*max(0.,dot(r*normal,normalize(vec3(.3,.8,.4))));h=smoothstep(-13.,-3.,b.y);gl_Position=projectionMatrix*viewMatrix*vec4(b+p,1.);}', fragmentShader: 'varying float l,h;void main(){gl_FragColor=vec4(mix(vec3(.12,.1,.2),vec3(.86,.26,.26),.35+.65*h)*l,1.);}' })); o.frustumCulled = false; scene.add(o);
  }
  function snow() {
    const n = Math.round(420 * q), g = new T.BufferGeometry(), p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random(); g.setAttribute('position', new T.BufferAttribute(p, 3));
    const m = new T.ShaderMaterial({ uniforms: { uT: time, uC: { value: new V3() }, uH: { value: 900 } }, transparent: true, depthWrite: false, vertexShader: 'uniform float uT,uH;uniform vec3 uC;varying float a;void main(){vec3 b=vec3(46.,15.,40.);vec3 p=position*b;p.y-=uT*(1.1+position.x*1.3);p.x+=sin(uT*.7+position.z*20.)*.7+uT*.9;p.z+=cos(uT*.6+position.x*17.)*.6;vec3 o=uC-vec3(23.,0.,20.);p=mod(p-vec3(o.x,0.,o.z),b)+vec3(o.x,0.,o.z);a=smoothstep(0.,1.5,p.y)*(.35+.6*position.y);vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=(.05+position.z*.09)*uH/-v.z;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.1,d)*a);}' });
    const o = new T.Points(g, m); o.frustumCulled = false; o.renderOrder = 28; scene.add(o); W.snow = m;
  }

  /* ---------- 수풀 (흔들리는 융모 풀) ---------- */
  function bushes(list) {
    S = 21; const L = []; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + rr(-.3, .3), h = rr(.8, 1.35), w = rr(.07, .12), lean = rr(.18, .42), g = new T.BufferGeometry(), P = [], I = [], N = 4; for (let k = 0; k <= N; k++) { const t = k / N, ww = w * (1 - t * t), y = h * t, o = lean * t * t; P.push(-ww, y, o, ww, y, o); if (k < N) { const b = k * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); L.push({ g, m: M(Math.sin(a) * .1, 0, Math.cos(a) * .1, 0, a, 0), c: '#0f4a4c', c2: i % 4 === 0 ? '#e4fff4' : '#5fdcae' }); }
    const geo = merge(L), per = 46, m = lam({ side: T.DoubleSide }); m.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec4 iw=instanceMatrix*vec4(0.,0.,0.,1.);float ws=position.y*position.y;transformed.x+=sin(uT*1.9+iw.x*.8+iw.z)*.13*ws;transformed.z+=cos(uT*1.5+iw.x+iw.z*1.3)*.1*ws;'); };
    const im = new T.InstancedMesh(geo, m, list.length * per), d = new T.Object3D(), c = new T.Color(); let k = 0; const pads = [];
    list.forEach(b => { pads.push({ g: G.cyl(1, 1.06, .1, 20), m: M(b.x, .02, b.z, 0, 0, 0, b.rx * .92, 1, b.rz * .92), c: '#24485a', c2: '#3f7f7c' }); for (let i = 0; i < per; i++) { const a = R() * TAU, r = Math.sqrt(R()) * .94; d.position.set(b.x + Math.cos(a) * b.rx * r, .04, b.z + Math.sin(a) * b.rz * r); d.rotation.y = R() * 6; const s = rr(.8, 1.2); d.scale.set(s, s * rr(.85, 1.15), s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); c.setHSL(rr(.42, .5), .2, rr(.8, 1)); im.setColorAt(k++, c); } });
    im.castShadow = true; scene.add(im, mesh(merge(pads), stoneMat, false, true));
  }

  /* ---------- 회복 유물·포털 ---------- */
  function relic(x, z) {
    const g = new T.Group(); g.position.set(x, 0, z); g.add(mesh(merge([{ g: flat(G.cyl(.95, 1.15, .16, 8)), m: M(0, .08, 0), c: C.dark, c2: C.stone2 }, { g: G.tor(.86, .06, 6, 28), m: M(0, .17, 0, Math.PI / 2), c: C.gold, c2: C.gold2 }]), stoneMat, false, true));
    const rune = plane(.85, glow('decal', 0x4dff9a, 0xe4ffee, 0, window.BioFX.emblem('cell')), 0, .19, 0); g.add(rune);
    const orb = new T.Group(); const L = []; for (const s of [-1, 1]) L.push({ g: G.sph(.24, 14, 10), m: M(s * .14, .1, 0), c: '#26b868', c2: '#d8ffe6' }); L.push({ g: flat(new T.ConeGeometry(.34, .5, 12)), m: M(0, -.2, 0, Math.PI, 0, 0, 1, 1, .72), c: '#26b868', c2: '#8affba' }, { g: G.box(.09, .3, .5), m: M(0, .05, 0), c: '#fff' }, { g: G.box(.3, .09, .5), m: M(0, .05, 0), c: '#fff' });
    const geo = merge(L); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2)); orb.add(new T.Mesh(geo, glow('gem', 0xe0f0e8, 0xa8ffcc, .4))); orb.position.y = .95; g.add(orb); scene.add(g);
    return { orb, rune, set(on) { orb.visible = rune.visible = on; } };
  }
  function portal(team, x, z) {
    const t = TC[team], g = new T.Group(); g.position.set(x, 0, z); const L = [{ g: flat(G.cyl(1.25, 1.45, .2, 10)), m: M(0, .1, 0), c: t.dk, c2: t.st2 }]; for (let i = 0; i < 11; i++) { const a = -.5 + i / 10 * (Math.PI + 1); L.push({ g: flat(G.box(.34, .52, .4)), m: M(Math.cos(a) * 1.12, 1.35 + Math.sin(a) * 1.12, 0, 0, 0, a), c: t.dk, c2: t.st2, snow: 2.35 }); } L.push({ g: G.crystal(.2, .6, 5), m: M(0, 2.5, 0), c: t.cl, c2: t.cl2 });
    g.add(mesh(merge(L), stoneMat, true, true)); const s = plane(1.02, glow('decal', t.a, t.b, 0, window.BioFX.emblem('vortex')), 0, 1.35, 0); s.rotation.x = Math.PI / 2; g.add(s); g.add(plane(1.5, glow('pool', t.a, t.b), 0, .22, 0)); g.rotation.y = z < 0 ? 0 : Math.PI; scene.add(g); spins.push(s.material); return g;
  }

  /* ---------- 구조물 ---------- */
  const sGeo = {};
  function buildStruct(team, type) {
    const k = team + type; if (sGeo[k]) return sGeo[k]; const t = TC[team], L = [], K = [], cell = team === 'cell'; const A = (g, m, c, c2, sn) => L.push({ g, m, c: c || t.dk, c2: c2 || t.st2, snow: sn });
    if (type === 'turret') {
      A(flat(G.cyl(1.25, 1.45, .35, 8)), M(0, .17, 0)); A(flat(G.cyl(.95, 1.15, .4, 8)), M(0, .52, 0), 0, 0, .66);
      A(flat(G.lathe([[.78, 0], [.6, .7], [.5, 1.7], [.62, 2.1], [.78, 2.35], [.7, 2.5], [0, 2.5]], 8)), M(0, .7, 0)); for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .39; A(flat(G.box(.26, 1.7, .5)), M(Math.sin(a) * .68, 1.35, Math.cos(a) * .68, -.16, a, 0).multiply(M(0, 0, 0)), t.dk, t.st2, 2.1); }
      for (let i = 0; i < 3; i++) A(G.tor(.56 + i * .02, .055, 6, 20), M(0, 1.3 + i * .5, 0, Math.PI / 2), C.gold, C.gold2);
      for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + (cell ? 0 : .39); if (cell) { A(G.cyl(.06, .1, .7, 6), M(Math.sin(a) * .62, 3.42, Math.cos(a) * .62, Math.cos(a) * .25, 0, -Math.sin(a) * .25), C.gold, C.gold2); A(G.sph(.13, 8, 6), M(Math.sin(a) * .72, 3.82, Math.cos(a) * .72), '#e8f4ff', '#fff'); } else A(flat(new T.ConeGeometry(.15, 1, 5)), M(Math.sin(a) * .7, 3.55, Math.cos(a) * .7, Math.cos(a) * .4, 0, -Math.sin(a) * .4), '#3a2548', '#c06aa8'); }
      A(flat(G.box(.5, .75, .1)), M(0, 1.75, .62, .06), t.cl, t.cl2); A(G.tor(.13, .035, 6, 14), M(0, 1.8, .69), C.gold2);
      K.push({ g: G.crystal(.36, .72, 6), m: M(0, 0, 0), c: t.cl2, c2: t.b2 }, { g: G.crystal(.36, .5, 6), m: M(0, 0, 0, Math.PI), c: t.cl2, c2: t.cl }); for (let i = 0; i < 3; i++) { const a = i * TAU / 3; K.push(cell ? { g: G.cyl(.04, .04, .4, 5), m: M(Math.sin(a) * .62, .1, Math.cos(a) * .62), c: C.gold2 } : { g: G.oct(.13), m: M(Math.sin(a) * .62, .1, Math.cos(a) * .62), c: '#ff9ac8' }, { g: G.sph(.08, 7, 5), m: M(Math.sin(a) * .62, .36, Math.cos(a) * .62), c: '#fff' }); }
    } else if (type === 'inhib') {
      A(flat(G.cyl(1.7, 2, .3, 10)), M(0, .15, 0)); A(flat(G.cyl(1.25, 1.5, .25, 10)), M(0, .42, 0), 0, 0, .5); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; A(flat(G.box(.3, 1.4, .45)), M(Math.sin(a) * 1.3, 1, Math.cos(a) * 1.3, .32, a, 0), t.dk, t.st2, 1.55); A(G.sph(.13, 8, 6), M(Math.sin(a) * 1.0, 1.78, Math.cos(a) * 1.0), C.gold, C.gold2); }
      K.push({ g: G.tor(.72, .1, 8, 28), m: M(0, .25, 0, Math.PI / 2), c: t.cl, c2: t.cl2 }, { g: G.sph(.42, 16, 12), m: M(0, .25, 0), c: t.cl, c2: t.b2 }); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; K.push({ g: G.oct(.12), m: M(Math.sin(a) * .72, .25, Math.cos(a) * .72), c: '#fff' }); }
    } else {
      A(flat(G.cyl(2.7, 3.1, .35, 12)), M(0, .17, 0)); A(flat(G.cyl(2.1, 2.45, .35, 12)), M(0, .5, 0), 0, 0, .6); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; A(flat(G.lathe([[.32, 0], [.24, 1.2], [.34, 1.5], [0, 2.1]], 6)), M(Math.sin(a) * 2.1, .5, Math.cos(a) * 2.1, .12 * Math.cos(a), 0, -.12 * Math.sin(a)), t.dk, t.st2); A(G.sph(.16, 8, 6), M(Math.sin(a) * 2.35, 2.7, Math.cos(a) * 2.35), C.gold, C.gold2); }
      A(G.tor(1.55, .1, 8, 32), M(0, .72, 0, Math.PI / 2), C.gold, C.gold2);
      if (cell) { for (let i = 0; i < 24; i++) { const a = i / 24 * TAU * 1.5, y = i * .13 - .9; for (const o of [0, Math.PI]) K.push({ g: G.sph(.17, 8, 6), m: M(Math.cos(a + o) * .85, y, Math.sin(a + o) * .85), c: o ? '#4ad8ff' : '#ffd873', c2: '#fff' }); if (i % 2) K.push({ g: G.cyl(.05, .05, 1.7, 5), m: M(0, y, 0, 0, -a, Math.PI / 2), c: '#dff6ff' }); } K.push({ g: G.crystal(.42, 1.5, 6), m: M(0, 0, 0), c: '#4ad8ff', c2: '#fff' }, { g: G.crystal(.42, 1.1, 6), m: M(0, 0, 0, Math.PI), c: '#4ad8ff', c2: '#1f86b8' }); }
      else { K.push({ g: G.ico(.95, 1), m: M(0, .35, 0), c: '#a81c5c', c2: '#ff9ac8' }); for (let i = 0; i < 16; i++) { const y = 1 - (i + .5) / 8, r = Math.sqrt(1 - y * y), a = i * 2.4, d = new V3(Math.cos(a) * r, y, Math.sin(a) * r), Q = new T.Quaternion().setFromUnitVectors(new V3(0, 1, 0), d); K.push({ g: G.cyl(.06, .08, .5, 6), m: new T.Matrix4().compose(d.clone().multiplyScalar(1.15).add(new V3(0, .35, 0)), Q, new V3(1, 1, 1)), c: '#c83a78' }, { g: G.sph(.17, 8, 6), m: M(d.x * 1.45, d.y * 1.45 + .35, d.z * 1.45), c: '#ff8abc', c2: '#ffe0ee' }); } }
    }
    const rub = []; S = 13; for (let i = 0; i < (type === 'turret' ? 13 : 18); i++) { const a = R() * TAU, r = rr(.1, type === 'nexus' ? 2.3 : 1.2), s = rr(.2, .5); rub.push({ g: G.rock(s, i * 2.1), m: M(Math.sin(a) * r, s * .5, Math.cos(a) * r, R() * 3, R() * 3, 0), c: t.dk, c2: t.st, snow: .4 }); } rub.push({ g: flat(G.cyl(1.2, 1.4, .3, 8)), m: M(0, .13, 0), c: t.dk, c2: t.st, snow: .24 });
    const kg = merge(K); kg.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(kg.attributes.position.count * 2), 2)); return (sGeo[k] = { body: merge(L), spin: kg, rubble: merge(rub) });
  }
  const sMat = {};
  function structure(team, type) {
    const g = new T.Group(), b = buildStruct(team, type), t = TC[team]; const body = mesh(b.body, stoneMat, true, true); g.add(body);
    const spin = new T.Mesh(b.spin, sMat[team] || (sMat[team] = glow('gem', 0xe4ecf4, t.b, .4))); const by = type === 'turret' ? 3.72 : type === 'inhib' ? 1.15 : 2.1; spin.position.y = by; g.add(spin);
    const rune = plane(type === 'nexus' ? 4 : type === 'inhib' ? 2.7 : 2.1, glow('decal', t.a, t.b, 0, window.BioFX.emblem(type === 'nexus' ? (team === 'cell' ? 'anti' : 'crown') : type === 'inhib' ? 'cell' : 'fort')), 0, .05, 0); g.add(rune);
    const dome = new T.Mesh(new T.SphereGeometry(1, 24, 16), glow('dome', t.a, t.b, 1)); dome.scale.set(type === 'nexus' ? 3.1 : type === 'inhib' ? 2.15 : 1.75, type === 'turret' ? 4.6 : type === 'nexus' ? 4.4 : 2.7, type === 'nexus' ? 3.1 : type === 'inhib' ? 2.15 : 1.75); dome.renderOrder = 7; dome.visible = false; g.add(dome);
    const rub = mesh(b.rubble, stoneMat, false, true); rub.visible = false; g.add(rub); let fall = -1; const ph = Math.random() * 6;
    return {
      root: g, dome, top: by, muzzle: type === 'turret' ? 3.75 : 1,
      tick(dt, t2, charge) { spin.rotation.y += dt * (1 + (charge || 0) * 5) * (team === 'cell' ? 1 : -1); spin.position.y = by + Math.sin(t2 * 1.8 + ph) * .1; if (charge !== undefined) spin.scale.setScalar(1 + charge * .25); if (fall >= 0) { fall += dt; const u = Math.min(1, fall / 1.1); body.position.y = -u * u * 4.4; body.rotation.z = u * .22; if (u >= 1) body.visible = false; } },
      destroy() { fall = 0; spin.visible = rune.visible = dome.visible = false; rub.visible = true; },
      revive() { fall = -1; body.position.y = 0; body.rotation.z = 0; body.visible = spin.visible = rune.visible = true; rub.visible = false; }
    };
  }

  /* ---------- 미니언: 종류별 인스턴싱 + 셰이더 걷기·휘두르기 ---------- */
  function minionGeo(team, kind) {
    const L = [], cell = team === 'cell', cl = cell ? ['#1d6ea6', '#5cc4f0'] : ['#8c1f52', '#f0689c'], sk = cell ? ['#cfe6f4', '#ffffff'] : ['#e8b8d4', '#fff0f8'], mt = cell ? ['#6d82a2', '#c0d2e8'] : ['#54405c', '#b89ac0'];
    const A = (a, g, m, c, c2) => L.push({ g, m, c: c[0] || c, c2: c[1] || c2, a });
    const face = (y, z, s) => { for (const q of [-1, 1]) A(0, G.sph(.032 * s, 6, 5), M(q * .095 * s, y + .03 * s, z), ['#1c1626', '#1c1626']); A(0, G.box(.13 * s, .018 * s, .02), M(0, y - .055 * s, z + .005), ['#1c1626', '#1c1626']); };
    if (kind === 'cannon') {
      A(0, flat(G.box(.62, .3, .82)), M(0, .36, 0), cell ? ['#2a4a6c', '#6a9cc4'] : ['#46284c', '#94589a']); A(0, G.tor(.3, .04, 6, 16), M(0, .52, .02, Math.PI / 2), [C.gold, C.gold2]); for (const s of [-1, 1]) for (const z of [-.26, .26]) A(5, G.cyl(.19, .19, .1, 12), M(s * .37, .19, z, 0, 0, Math.PI / 2), ['#4a3424', '#a87a48']);
      A(3, G.cyl(.15, .2, .85, 12), M(0, .72, .34, Math.PI / 2 - .28), mt); A(3, G.tor(.16, .05, 6, 14), M(0, .84, .74, -.28), [C.gold, C.gold2]); A(6, G.sph(.12, 8, 6), M(0, .84, .74), cell ? ['#5ce8ff', '#fff'] : ['#ff5aa8', '#fff']);
      A(0, G.sph(.25, 14, 10), M(0, .86, -.2), sk); face(.88, .035, 1); A(0, G.sph(.275, 12, 8), M(0, .92, -.26, -.25, 0, 0, 1, .95, .9), cl);
    } else {
      const sup = kind === 'super', cas = kind === 'caster'; for (const s of [-1, 1]) A(s < 0 ? 1 : 2, G.sph(.1, 8, 6), M(s * .11, .08, .02, 0, 0, 0, .95, .8, 1.25), sup ? mt : ['#5a3c2c', '#9c6c48']), A(s < 0 ? 1 : 2, G.cyl(.06, .07, .2, 7), M(s * .11, .2, 0), cl);
      A(0, G.lathe([[.27, 0], [.25, .1], [.2, .24], [.13, .32], [0, .34]], 12), M(0, .2, 0), cl); A(0, G.tor(.235, .03, 6, 16), M(0, .3, 0, Math.PI / 2), [C.gold, C.gold2]);
      A(0, G.sph(.27, 16, 12), M(0, .7, 0), sk); face(.7, .255, 1.05);
      A(4, G.sph(.08, 8, 6), M(-.29, .42, .06), sk); A(3, G.sph(.08, 8, 6), M(.29, .42, .08), sk);
      if (cas) { if (cell) { A(0, G.cone(.33, .5, 12), M(0, 1.02, -.06, -.22), cl); A(0, G.tor(.3, .05, 6, 18), M(0, .84, -.01, Math.PI / 2 - .22), cl[1] ? [cl[1], '#dff6ff'] : cl); } else { A(0, G.lathe([[0, .3], [.2, .27], [.38, .12], [.42, 0], [.3, .02], [0, .06]], 14), M(0, .82, -.02, -.1), cl); for (let i = 0; i < 5; i++) A(0, G.sph(.045, 6, 5), M(Math.sin(i * 1.26) * .24, 1.03, Math.cos(i * 1.26) * .22), ['#ffe0ee', '#fff']); } A(3, G.cyl(.028, .034, .9, 6), M(.33, .5, .12), ['#5a3c2c', '#b08050']); A(6, G.sph(.1, 10, 8), M(.33, 1, .12), cell ? ['#5ce8ff', '#fff'] : ['#ff5aa8', '#fff']); }
      else { if (cell) { A(0, new T.SphereGeometry(.3, 14, 9, 0, TAU, 0, Math.PI * .52), M(0, .72, -.02, -.28), mt); A(0, G.cone(.07, .26, 6), M(0, 1.07, -.1, -.35), cl); A(3, flat(new T.ConeGeometry(.055, .62, 4)), M(.33, .72, .2, .35), ['#a8bcd4', '#fff']); A(3, G.box(.2, .04, .06), M(.33, .44, .1), [C.gold, C.gold2]); A(4, flat(G.lathe([[0, .05], [.16, .04], [.24, 0], [0, -.01]], 6)), M(-.34, .42, .18, Math.PI / 2), cl); A(4, G.sph(.05, 6, 5), M(-.34, .42, .24), [C.gold2, '#fff']); }
        else { A(0, new T.SphereGeometry(.3, 14, 9, 0, TAU, 0, Math.PI * .5), M(0, .72, -.02, -.28), cl); for (let i = 0; i < 6; i++) { const a = i * 1.05 - 1.5, y = .5 + (i % 2) * .3; A(0, G.cone(.05, .2, 5), M(Math.sin(a) * .26, .86 + y * .16, Math.cos(a) * .1 - .1, -.3, 0, -Math.sin(a) * .9), ['#4a1430', '#ff9ac4']); } A(3, G.cyl(.032, .038, .46, 6), M(.33, .62, .16, .3), ['#4a3040', '#8a6078']); A(3, G.ico(.13, 0), M(.33, .88, .24), mt); for (let i = 0; i < 5; i++) A(3, G.cone(.035, .12, 4), M(.33 + Math.sin(i * 1.26) * .14, .88, .24 + Math.cos(i * 1.26) * .14, Math.PI / 2, 0, -i * 1.26), ['#ffc0dc', '#fff']); } }
      if (sup) { A(0, flat(G.lathe([[.3, 0], [.33, .16], [.2, .3], [0, .32]], 8)), M(0, .3, 0), mt); for (const s of [-1, 1]) A(0, flat(G.sph(.17, 8, 6)), M(s * .3, .56, 0, 0, 0, s * .3, 1, .8, 1), mt), A(0, G.cone(.06, .22, 5), M(s * .4, .7, 0, 0, 0, -s * .7), [C.gold, C.gold2]); A(6, G.sph(.07, 8, 6), M(0, .48, .28), cell ? ['#5ce8ff', '#fff'] : ['#ff5aa8', '#fff']); }
    }
    return merge(L);
  }
  const MI = {}, MCAP = { melee: 26, caster: 20, cannon: 10, super: 8 }, _d = new T.Object3D();
  function minions() {
    const mt = lam({}); mt.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float part;attribute vec4 iA;varying float vG;varying float vF;mat3 rx(float a){float s=sin(a),c=cos(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float pt=floor(part+.5),sw=sin(iA.x)*iA.y,at=iA.z;float sk=at<.4?-sin(at/.4*1.57)*1.5:mix(-1.5,1.5,smoothstep(.4,.58,at))*(1.-smoothstep(.62,1.,at));
          if(pt==1.||pt==2.){vec3 pv=vec3(0.,.28,0.);transformed=rx((pt==1.?1.:-1.)*sw*.85)*(transformed-pv)+pv;}
          if(pt==3.||pt==6.){vec3 pv=vec3(0.,.46,0.);transformed=rx(sk+sw*.35)*(transformed-pv)+pv;}
          if(pt==4.){vec3 pv=vec3(0.,.46,0.);transformed=rx(-sw*.35+(at>0.?-sk*.25:0.))*(transformed-pv)+pv;}
          if(pt==5.){vec3 pv=vec3(0.,.19,position.z>0.?.26:-.26);transformed=rx(iA.x*.7)*(transformed-pv)+pv;}
          transformed.y+=abs(cos(iA.x))*.07*iA.y;transformed.x+=(sin(iA.x)*.05*iA.y)*transformed.y;if(at>0.)transformed.z+=sk*.09*transformed.y;
          vG=pt==6.?1.:0.;vF=iA.w;`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vG;varying float vF;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb+=vColor*vG*.5;gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(1.),vF*.6);');
    };
    for (const tm of ['cell', 'germ']) for (const k of ['melee', 'caster', 'cannon', 'super']) { const g = minionGeo(tm, k), n = MCAP[k], a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', a); const im = new T.InstancedMesh(g, mt, n); im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.castShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im); MI[tm + k] = { im, a, n: 0, cap: n }; }
  }
  const SC = { melee: 1.12, caster: 1.08, cannon: 1.28, super: 2.05 };
  // 매 프레임: begin → put(미니언)… → end
  W.minBegin = () => { for (const k in MI) MI[k].n = 0; bn = 0; };
  W.minPut = m => { const b = MI[m.team + m.kind]; if (b.n >= b.cap) return; const s = SC[m.kind] * (m.scale === undefined ? 1 : m.scale); _d.position.set(m.x, m.hop || 0, m.z); _d.rotation.set(m.tilt || 0, m.face || 0, 0, 'YXZ'); _d.scale.setScalar(s); _d.updateMatrix(); b.im.setMatrixAt(b.n, _d.matrix); b.a.setXYZW(b.n, m.ph || 0, m.mv || 0, m.at || 0, m.fl || 0); b.n++; };
  W.minEnd = () => { for (const k in MI) { const b = MI[k]; b.im.count = b.n; b.im.visible = b.n > 0; if (b.n) { b.im.instanceMatrix.needsUpdate = true; b.a.needsUpdate = true; } } barG.instanceCount = bn; barM.visible = bn > 0; bP.needsUpdate = bD.needsUpdate = true; };
  // 체력바 (미니언·구조물)
  const BMAX = 80; let barG, barM, bP, bD, bn = 0;
  function bars() {
    const g = barG = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iP', bP = new T.InstancedBufferAttribute(new Float32Array(BMAX * 4), 4)); g.setAttribute('iD', bD = new T.InstancedBufferAttribute(new Float32Array(BMAX * 4), 4)); bP.setUsage(T.DynamicDrawUsage); bD.setUsage(T.DynamicDrawUsage); g.instanceCount = 0;
    const m = new T.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, vertexShader: 'attribute vec4 iP,iD;varying vec2 u;varying vec4 d;varying float as;void main(){d=iD;u=position.xy+.5;float h=iD.w>0.?.24:.115;as=iP.w/h;vec4 v=viewMatrix*vec4(iP.xyz,1.);v.xy+=position.xy*vec2(iP.w,h);gl_Position=projectionMatrix*v;}', fragmentShader: 'varying vec2 u;varying vec4 d;varying float as;void main(){vec2 b=vec2(.12/as*1.6,.17);vec2 q=(u-b)/(1.-2.*b);vec3 c=vec3(.02,.04,.07);float a=.88;if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec3 f=d.z>.5?vec3(.18,.62,.98):vec3(.93,.22,.27);f*=.72+.5*smoothstep(.2,1.,q.y);if(q.x<d.x)c=f;else if(q.x<d.y)c=vec3(1.,.92,.8);else c=vec3(.05,.07,.1);if(d.w>0.&&fract(q.x*d.w)<.035*d.w*.12&&q.x<d.x&&q.x>.01)c*=.35;a=1.;}gl_FragColor=vec4(c,a);}' });
    barM = new T.Mesh(g, m); barM.frustumCulled = false; barM.renderOrder = 40; scene.add(barM);
  }
  W.bar = (x, y, z, w, r, lag, ally, ticks) => { if (bn >= BMAX) return; bP.setXYZW(bn, x, y, z, w); bD.setXYZW(bn, clamp(r, 0, 1), clamp(lag, 0, 1), ally ? 1 : 0, ticks || 0); bn++; };

  /* ---------- 만들기 ---------- */
  function build(o) {
    scene = o.scene; bounds = o.bounds; HALF = o.half; q = o.quality || 1;
    NT = noiseTex(); stoneMat = lam({}); scene.background = new T.Color('#0d1a30'); scene.fog = new T.Fog('#14243e', 46, 120);
    W.hemi = new T.HemisphereLight(0xdfeaff, 0x7884ac, .8); W.sun = new T.DirectionalLight(0xfff0d8, .5); W.sun.castShadow = true; const c = W.sun.shadow; c.mapSize.set(q > .75 ? 1536 : 1024, q > .75 ? 1536 : 1024); c.camera.left = c.camera.bottom = -20; c.camera.right = c.camera.top = 20; c.camera.near = 6; c.camera.far = 80; c.bias = -.0006; c.normalBias = .03; scene.add(W.hemi, W.sun, W.sun.target);
    ground(); scenery(); abyss(); snow(); bushes(o.bushes); minions(); bars();
    W.relics = o.relics.map(r => relic(r.x, r.z)); o.portals.forEach(p => portal(p.team, p.x, p.z));
  }
  W.side = s => { W.sideA.visible = s === 'cell'; W.sideB.visible = s !== 'cell'; };
  W.update = (dt, cam) => {
    time.value += dt; const t = time.value; glowMats.forEach(m => { m.uniforms.t.value = t; }); spins.forEach(m => { m.uniforms.k.value -= dt * 2.4; }); W.relics.forEach((r, i) => { r.orb.rotation.y += dt * 1.7; r.orb.position.y = .95 + Math.sin(t * 2.2 + i) * .1; });
    W.snow.uniforms.uC.value.copy(cam); const s = W.sun, sc = 40 / s.shadow.mapSize.x; const x = Math.round(cam.x / sc) * sc, z = Math.round(cam.z / sc) * sc; s.position.set(x + 11, 30, z + 15); s.target.position.set(x, 0, z); s.target.updateMatrixWorld();
  };
  W.resize = h => { if (W.snow) W.snow.uniforms.uH.value = h * 1.37; };
  Object.assign(W, { build, structure, TC, SC, rubble: buildStruct }); window.BioWorld = W;
})();
