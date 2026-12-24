/* 바이오 스트라이크 실험 도구 무기 (three r128)
   BSTools.gun(id, 'vm'|'world') → THREE.Group (총구 -Z, 손잡이가 원점). userData: muzzle, parts{이름:Group}, grip{r,l}
   모양을 색이 든 정점으로 합쳐 도구 하나가 몸체·유리·외곽선 3~5번만 그려짐 */
(function () {
  'use strict';
  const V = THREE.Vector3, C = THREE.Color, PI = Math.PI;
  const M4 = new THREE.Matrix4(), QQ = new THREE.Quaternion(), EU = new THREE.Euler(), SC = new V();
  let MS = null, MG = null, MO = null, ML = null;
  function mats() {
    if (MS) return; MS = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: BSRig.gradient() }); BSRig.rim(MS);
    MG = new THREE.MeshPhongMaterial({ vertexColors: true, transparent: true, opacity: .42, shininess: 120, specular: 0xffffff, depthWrite: false, side: THREE.DoubleSide });
    ML = new THREE.MeshBasicMaterial({ vertexColors: true });
    MO = new THREE.MeshBasicMaterial({ color: 0x1b1726, side: THREE.BackSide });
    MO.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.0042;'); }; MO.customProgramCacheKey = () => 'bsink';
  }
  const ex = (pts, seg) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg || 20);
  function rbox(w, h, d, r) { // 모서리 둥근 상자
    r = Math.min(r, w / 2 - .0005, h / 2 - .0005, d / 2 - .0005); const g = new THREE.BoxGeometry(w, h, d, 4, 4, 4), p = g.attributes.position, n = g.attributes.normal, a = new V(), b = new V();
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); const s = [w, h, d], v = [a.x, a.y, a.z].map((q, k) => { const u = q / (s[k] / 2), e = s[k] / 2 - r; return Math.abs(u) > .99 ? Math.sign(u) * e : Math.abs(u) > .4 ? Math.sign(u) * e : 0; }); b.set(v[0], v[1], v[2]); const o = new V(a.x, a.y, a.z).sub(b); if (o.lengthSq() > 1e-12) { const t = [Math.abs(a.x) > w / 2 - 1e-6, Math.abs(a.y) > h / 2 - 1e-6, Math.abs(a.z) > d / 2 - 1e-6], d2 = new V(t[0] || Math.abs(a.x) > w / 2 - r ? o.x : 0, t[1] || Math.abs(a.y) > h / 2 - r ? o.y : 0, t[2] || Math.abs(a.z) > d / 2 - r ? o.z : 0); if (d2.lengthSq() > 1e-12) { d2.normalize(); n.setXYZ(i, d2.x, d2.y, d2.z); const q = b.clone().addScaledVector(d2, r); p.setXYZ(i, Math.abs(d2.x) > 0 ? q.x : a.x, Math.abs(d2.y) > 0 ? q.y : a.y, Math.abs(d2.z) > 0 ? q.z : a.z); } } }
    return g;
  }
  class Kit {
    constructor() { this.L = { s: [], g: [], l: [] }; }
    put(k, geo, col, x, y, z, rx, ry, rz, sx, sy, sz) { M4.compose(new V(x || 0, y || 0, z || 0), QQ.setFromEuler(EU.set(rx || 0, ry || 0, rz || 0)), SC.set(sx || 1, sy || sx || 1, sz || sx || 1)); this.L[k].push([geo, new C(col), M4.clone()]); return this; }
    // 관: 앞뒤(Z) 방향 원통. z0이 뒤, z1이 앞(-)
    tube(k, r0, r1, z0, z1, col, x, y, seg) { return this.put(k, new THREE.CylinderGeometry(r1, r0, z0 - z1, seg || 18, 1), col, x || 0, y || 0, (z0 + z1) / 2, -PI / 2); }
    box(w, h, d, col, x, y, z, r, rx, ry, rz) { return this.put('s', rbox(w, h, d, r || .008), col, x, y, z, rx, ry, rz); }
    ball(k, r, col, x, y, z, sx, sy, sz) { return this.put(k, new THREE.SphereGeometry(r, 14, 10), col, x, y, z, 0, 0, 0, sx, sy, sz); }
    ring(r, t, col, x, y, z, rx, ry) { return this.put('s', new THREE.TorusGeometry(r, t, 8, 22), col, x, y, z, rx || 0, ry || 0); }
    marks(r, z0, z1, n, col) { for (let i = 0; i < n; i++) { const z = z0 + (z1 - z0) * (i + .5) / n; this.put('l', new THREE.TorusGeometry(r, .0011, 4, 14, i % 2 ? 1.0 : 1.7), col || '#26324a', 0, 0, z, 0, 0, PI / 2 - (i % 2 ? .5 : .85)); } return this; }
    end(par, o) {
      mats(); const g = par || new THREE.Group(); o = o || {};
      for (const k of ['s', 'g', 'l']) { const L = this.L[k]; if (!L.length) continue; const geo = merge(L), m = new THREE.Mesh(geo, k === 's' ? MS : k === 'g' ? MG : ML); m.castShadow = k === 's' && !o.vm; m.receiveShadow = false; if (k === 'g') m.renderOrder = 3; m.userData.shared = true; g.add(m); if (k === 's') { const e = new THREE.Mesh(geo, MO); e.userData.ol = true; e.userData.shared = true; g.add(e); } }
      return g;
    }
  }
  function merge(L) {
    let nv = 0, ni = 0; for (const [g] of L) { nv += g.attributes.position.count; ni += g.index.count; }
    const p = new Float32Array(nv * 3), n = new Float32Array(nv * 3), c = new Float32Array(nv * 3), I = new (nv > 65535 ? Uint32Array : Uint16Array)(ni), a = new V(), nm = new THREE.Matrix3(); let v = 0, q = 0;
    for (const [g, col, m] of L) { nm.getNormalMatrix(m); const P = g.attributes.position, N = g.attributes.normal, k = P.count; for (let i = 0; i < k; i++) { a.fromBufferAttribute(P, i).applyMatrix4(m).toArray(p, (v + i) * 3); a.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(n, (v + i) * 3); c[(v + i) * 3] = col.r; c[(v + i) * 3 + 1] = col.g; c[(v + i) * 3 + 2] = col.b; } const x = g.index.array, fl = m.determinant() < 0; for (let i = 0; i < x.length; i += 3) { I[q++] = x[i] + v; I[q++] = x[i + (fl ? 2 : 1)] + v; I[q++] = x[i + (fl ? 1 : 2)] + v; } v += k; }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.BufferAttribute(n, 3)); o.setAttribute('color', new THREE.BufferAttribute(c, 3)); o.setIndex(new THREE.BufferAttribute(I, 1)); o.computeBoundingSphere(); return o;
  }
  const W = '#e6ecf6', G = '#c9d3e2', DK = '#39435c', ST = '#aebbd0', BL = '#2f7fe6', RD = '#e8485a', YL = '#ffc936', GR = '#35c08a', OR = '#ff8a3c', PU = '#9a63e8', CY = '#5fe0f2';
  // 공통 손잡이(피스톨 그립 + 방아쇠)
  function grip(k, col, acc) { k.box(.046, .13, .058, col, 0, -.055, .012, .018, -.28); k.box(.05, .02, .06, acc, 0, -.118, .03, .009, -.28); k.ring(.026, .005, DK, 0, -.012, -.05, 0, PI / 2); k.box(.01, .032, .01, acc, 0, -.012, -.044, .004, .3); }
  const plunger = (r, len, col) => { const p = new Kit(); p.tube('s', r * .32, r * .32, len, 0, G); p.tube('s', r * 1.25, r * 1.25, len + .016, len, col); p.tube('s', r * .9, r * .9, .0, -.022, DK); return p; };
  const B = {
    /* 1 자동 주사기 소총: 큰 주사기 몸통 + 앰플 카트리지 */
    rifle(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, BL, '#1d4f9e'); k.box(.07, .055, .25, W, 0, .035, .0, .02); k.box(.074, .02, .17, BL, 0, .022, -.0, .008); k.box(.045, .06, .12, BL, 0, .02, .18, .02, .12); k.box(.05, .085, .03, DK, 0, .01, .245, .014, .12);
      k.tube('g', .038, .038, -.12, -.44, '#dff4ff', 0, .05); k.tube('s', .044, .044, -.10, -.135, W, 0, .05); k.tube('s', .044, .044, -.425, -.45, W, 0, .05); k.tube('s', .034, .012, -.45, -.5, BL, 0, .05); k.tube('s', .006, .0045, -.5, -.66, '#dfe7f2', 0, .05, 8);
      k.box(.05, .034, .15, W, 0, -.002, -.24, .014); k.box(.052, .014, .13, BL, 0, -.018, -.24, .006); k.box(.012, .022, .1, DK, 0, .078, -.02, .004); k.box(.008, .02, .008, RD, 0, .098, -.09, .003); k.box(.024, .014, .012, DK, 0, .092, .06, .004);
      { const m = new Kit(); m.marks(.0392, -.15, -.41, 9); m.end(g, o).children; g.children.forEach(c => c.position.y = .05); }
      k.end(g, o);
      const liq = new Kit(); liq.tube('l', .033, .033, 0, -.27, '#48c8ff'); const L = liq.end(null, o); L.position.set(0, .05, -.152); g.add(L);
      const pl = plunger(.036, .1, BL).end(null, o); pl.position.set(0, .05, -.15); g.add(pl);
      const am = new Kit(); am.tube('g', .021, .021, .055, -.055, '#d8f6ff', 0, 0, 14); am.tube('l', .0165, .0165, .048, -.035, '#48c8ff', 0, 0, 12); am.tube('s', .0225, .0225, .066, .05, RD, 0, 0, 14); const A = am.end(null, o); A.rotation.x = PI / 2 - .12; A.position.set(0, -.06, -.115); g.add(A);
      return fin(g, [0, .05, -.66], { liquid: L, plunger: pl, mag: A }, [0, -.05, .005], [0, -.02, -.24]);
    },
    /* 2 8채널 마이크로피펫 */
    smg(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, GR, '#1d8a60'); k.box(.062, .075, .2, W, 0, .035, .005, .026); k.box(.066, .026, .1, GR, 0, .05, .02, .01); k.box(.04, .03, .003, '#20303c', 0, .078, .02, .001, -PI / 2); k.put('l', new THREE.PlaneGeometry(.032, .02), '#a8ffcf', 0, .0795, .02, -PI / 2);
      k.box(.05, .05, .1, G, 0, .035, -.13, .018); k.box(.17, .05, .06, W, 0, .035, -.2, .018); k.box(.174, .016, .062, GR, 0, .035, -.2, .006); k.box(.044, .06, .05, GR, 0, -.012, -.15, .016, .2);
      const tip = new Kit(); for (let i = 0; i < 8; i++) { const x = -.07 + i * .02; tip.tube('l', .0072, .0062, -.23, -.265, G, x, .035, 8); tip.tube('g', .0075, .0022, -.262, -.345, '#eafff4', x, .035, 8); tip.tube('l', .005, .0018, -.27, -.335, '#58f0a8', x, .035, 6); }
      k.end(g, o); const T = tip.end(null, o); g.add(T);
      const pl = new Kit(); pl.tube('s', .009, .009, .15, .1, G, 0, .045, 10); pl.tube('s', .022, .022, .17, .15, OR, 0, .045); const PL = pl.end(null, o); g.add(PL);
      const wh = new Kit(); wh.put('s', new THREE.CylinderGeometry(.018, .018, .072, 12), DK, 0, 0, 0, 0, 0, PI / 2); const WH = wh.end(null, o); WH.position.set(0, .03, .08); g.add(WH);
      return fin(g, [0, .035, -.35], { tips: T, plunger: PL, wheel: WH, mag: T }, [0, -.05, .005], [0, -.012, -.15]);
    },
    /* 3 시험관 산탄총: 시험관 두 개를 묶은 총열, 코르크 마개 */
    shotgun(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, PU, '#5f35a8'); k.box(.085, .075, .16, '#8a5a34', 0, .03, .01, .02); k.box(.05, .055, .16, '#a87042', 0, .0, .17, .022, .14); k.box(.054, .09, .025, DK, 0, -.012, .255, .01, .14); k.box(.09, .02, .1, YL, 0, .055, .0, .008);
      for (const s of [-1, 1]) { k.tube('g', .031, .031, -.07, -.43, '#f0e6ff', s * .034, .042); k.tube('s', .036, .036, -.415, -.435, W, s * .034, .042); k.tube('s', .034, .034, -.06, -.09, YL, s * .034, .042); }
      k.box(.15, .02, .03, DK, 0, .042, -.2, .008); k.box(.15, .02, .03, DK, 0, .042, -.36, .008); k.end(g, o);
      const li = new Kit(); for (const s of [-1, 1]) li.tube('l', .0255, .0255, 0, -.3, s < 0 ? '#c06bff' : '#ff7ad1', s * .034, 0); const L = li.end(null, o); L.position.set(0, .042, -.1); g.add(L);
      const pu = new Kit(); pu.box(.085, .05, .12, '#a87042', 0, 0, 0, .02); for (let i = 0; i < 4; i++) pu.box(.088, .012, .008, '#7a4e2c', 0, -.012, -.04 + i * .027, .003); const PU2 = pu.end(null, o); PU2.position.set(0, -.012, -.27); g.add(PU2);
      const c = new Kit(); c.tube('g', .026, .026, .05, -.05, '#f0e6ff', 0, 0, 14); c.tube('l', .021, .021, .035, -.045, '#c06bff', 0, 0, 12); c.tube('s', .027, .022, .068, .045, '#c08a54', 0, 0, 12); const CC = c.end(null, o); CC.visible = false; g.add(CC);
      return fin(g, [0, .042, -.44], { liquid: L, pump: PU2, mag: CC }, [0, -.05, .005], [0, -.03, -.27]);
    },
    /* 4 롱 니들 저격기: 유리 주사기 + 현미경 접안·대물렌즈 조준경 */
    sniper(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, DK, '#222a3c'); k.box(.06, .06, .3, W, 0, .03, .02, .02); k.box(.045, .06, .17, G, 0, .008, .22, .02, .1); k.box(.05, .1, .025, DK, 0, .0, .31, .012, .1);
      k.tube('g', .032, .032, -.12, -.52, '#e6fbff', 0, .04); k.tube('s', .04, .04, -.1, -.14, ST, 0, .04); k.tube('s', .04, .036, -.5, -.54, ST, 0, .04); k.tube('s', .028, .01, -.54, -.6, YL, 0, .04); k.tube('s', .0062, .0032, -.6, -.95, '#e6edf6', 0, .04, 8);
      k.ring(.03, .006, ST, 0, -.0, -.06, 0, PI / 2);
      // 현미경 조준경
      k.box(.02, .035, .09, DK, 0, .075, .0, .006); k.tube('s', .026, .026, .07, -.09, W, 0, .115); k.tube('s', .032, .03, .11, .07, DK, 0, .115); k.tube('s', .03, .034, -.09, -.13, BL, 0, .115); k.tube('s', .035, .035, -.13, -.142, DK, 0, .115); k.tube('g', .029, .029, -.139, -.1435, '#9fe8ff', 0, .115); k.put('s', new THREE.CylinderGeometry(.014, .014, .07, 12), YL, 0, .115, -.01, 0, 0, PI / 2);
      k.box(.05, .035, .14, DK, 0, -.004, -.2, .014); k.end(g, o); { const m = new Kit(); m.marks(.0332, -.16, -.49, 12); const mg = m.end(null, o); mg.position.y = .04; g.add(mg); }
      const li = new Kit(); li.tube('l', .0275, .0275, 0, -.33, '#ffe066'); const L = li.end(null, o); L.position.set(0, .04, -.165); g.add(L);
      const pl = plunger(.031, .13, YL).end(null, o); pl.position.set(0, .04, -.16); g.add(pl);
      const b = new Kit(); b.put('s', new THREE.CylinderGeometry(.008, .008, .05, 8), ST, .045, 0, 0, 0, 0, PI / 2); b.ball('s', .014, RD, .075, 0, 0); const BB = b.end(null, o); BB.position.set(0, .04, .09); g.add(BB);
      const a = new Kit(); a.tube('g', .016, .016, .05, -.05, '#fff6cc', 0, 0, 12); a.tube('l', .012, .012, .04, -.04, '#ffe066', 0, 0, 10); a.tube('s', .017, .017, .06, .045, YL, 0, 0, 12); const A = a.end(null, o); A.rotation.x = PI / 2; A.position.set(0, -.03, -.1); g.add(A);
      return fin(g, [0, .04, -.95], { liquid: L, plunger: pl, bolt: BB, mag: A }, [0, -.05, .005], [0, -.025, -.2]);
    },
    /* 5 삼각 플라스크 발사기 */
    launcher(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, OR, '#b8521a'); k.box(.09, .08, .18, W, 0, .035, .02, .026); k.box(.094, .024, .12, OR, 0, .03, .02, .01); k.box(.05, .06, .14, G, 0, .005, .17, .022, .1); k.box(.055, .1, .024, DK, 0, -.005, .245, .01, .1);
      k.tube('s', .074, .074, -.06, -.1, OR, 0, .05); for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2; k.tube('s', .007, .007, -.09, -.4, ST, Math.cos(a) * .068, .05 + Math.sin(a) * .068, 8); } k.ring(.07, .011, OR, 0, .05, -.4); k.ring(.07, .008, W, 0, .05, -.25); k.box(.05, .04, .1, DK, 0, -.03, -.19, .014); k.end(g, o);
      const f = flask('#7dea6b', o); f.rotation.x = -PI / 2; f.position.set(0, .05, -.12); f.scale.setScalar(.86); g.add(f);
      return fin(g, [0, .05, -.42], { mag: f, shell: f }, [0, -.05, .005], [0, -.045, -.19]);
    },
    /* 6 분젠 버너 화염기 */
    burner(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, RD, '#9c2434'); k.box(.065, .055, .17, W, 0, .03, .01, .02); k.tube('s', .06, .06, -.075, -.095, '#8d99ad', 0, .035); k.tube('s', .028, .028, -.09, -.15, YL, 0, .035); k.tube('s', .02, .02, -.15, -.36, '#d9a441', 0, .035); k.tube('s', .027, .027, -.34, -.375, '#b98228', 0, .035); k.ball('s', .008, DK, .028, .035, -.12); k.box(.045, .03, .1, DK, 0, .0, -.19, .012);
      k.put('s', ex([[0, -.1], [.02, -.098], [.04, -.075], [.04, .075], [.02, .098], [0, .1]]), RD, 0, -.01, .15, PI / 2 - .15); k.tube('s', .02, .02, .06, .035, YL, 0, .02); k.put('s', new THREE.TorusGeometry(.055, .008, 8, 18, 3.2), '#ff9a3c', .02, -.02, -.0, 0, PI / 2, .2); k.end(g, o);
      const pl = new Kit(); pl.tube('l', .009, .002, 0, -.045, '#62b8ff'); pl.tube('g', .016, .002, 0, -.075, '#9fd6ff'); const P = pl.end(null, o); P.position.set(0, .035, -.375); g.add(P);
      return fin(g, [0, .035, -.4], { pilot: P, mag: null }, [0, -.05, .005], [0, -.02, -.19]);
    },
    /* 7 액체 질소 분사기: 보온병(듀어) + 서리 낀 노즐 */
    cryo(o) {
      const g = new THREE.Group(), k = new Kit(); grip(k, '#3aa7c9', '#1f6f8c'); k.box(.065, .055, .2, W, 0, .03, .0, .02); k.box(.068, .018, .14, '#3aa7c9', 0, .03, 0, .008); k.tube('s', .024, .02, -.1, -.3, ST, 0, .035); k.tube('s', .02, .04, -.3, -.37, '#e8faff', 0, .035); k.ring(.026, .007, '#e8faff', 0, .035, -.16); k.ring(.025, .007, '#e8faff', 0, .035, -.22); k.box(.045, .03, .1, DK, 0, -.0, -.17, .012);
      k.put('s', new THREE.TorusGeometry(.05, .008, 8, 18, 3.4), '#7bd8f0', .02, .06, .06, 0, PI / 2, -.4); k.end(g, o);
      const d = new Kit(); d.put('s', ex([[0, -.09], [.045, -.09], [.055, -.075], [.055, .03], [.045, .055], [.026, .07], [.026, .09], [.034, .092], [.034, .105], [0, .105]]), '#dfe9f4'); d.put('s', ex([[.0565, -.04], [.0575, -.04], [.0575, -.0], [.0565, -.0]]), '#3aa7c9'); d.put('l', new THREE.PlaneGeometry(.05, .03), '#ffffff', 0, -.02, -.0585, 0, PI); const A = d.end(null, o); A.position.set(0, -.02, .16); A.rotation.x = -.3; g.add(A);
      return fin(g, [0, .035, -.38], { mag: A }, [0, -.05, .005], [0, -.02, -.17]);
    },
    scalpel(o) {
      const g = new THREE.Group(), k = new Kit(); k.box(.014, .02, .16, ST, 0, 0, .02, .005); for (let i = 0; i < 5; i++) k.box(.0155, .021, .004, '#7f8ca4', 0, 0, .05 + i * .011, .001); k.box(.007, .015, .05, '#dfe7f2', 0, 0, -.08, .003);
      const s = new THREE.Shape(); s.moveTo(0, -.012); s.lineTo(0, .012); s.lineTo(.05, .013); s.quadraticCurveTo(.09, .008, .105, -.012); s.quadraticCurveTo(.06, -.022, 0, -.012); const e = new THREE.ExtrudeGeometry(s, { depth: .003, bevelEnabled: false }); const i = []; for (let j = 0; j < e.attributes.position.count; j++) i.push(j); e.setIndex(i); k.put('s', e, '#f5faff', -.0015, 0, -.1, 0, PI / 2); k.end(g, o); return fin(g, [0, 0, -.2], {}, [0, 0, .04], [0, 0, 0]);
    }
  };
  // 삼각 플라스크 (세워진 모양, 바닥이 -Y)
  function flask(col, o) { const k = new Kit(); k.put('g', ex([[0, 0], [.066, 0], [.071, .008], [.066, .025], [.024, .13], [.022, .175], [.028, .182]], 22), '#eefcff'); k.put('l', ex([[0, .006], [.061, .007], [.063, .016], [.04, .078], [0, .078]], 18), col); k.put('s', ex([[0, .165], [.0225, .165], [.026, .205], [0, .205]], 14), '#c08a54'); k.ring(.0255, .004, W, 0, .178, 0, PI / 2); for (let i = 0; i < 3; i++) k.ball('l', .006, '#eaffde', Math.cos(i * 2.2) * .02, .05 + i * .012, Math.sin(i * 2.2) * .02); return k.end(null, o); }
  // 페트리 접시
  function petri(o) { const k = new Kit(); k.put('g', ex([[0, -.014], [.085, -.014], [.087, .014], [.083, .014], [.08, -.009]], 28), '#eefcff'); k.put('l', new THREE.CylinderGeometry(.079, .079, .009, 26), '#ffb04a', 0, -.006); k.put('g', ex([[0, .019], [.09, .019], [.091, .002]], 28), '#ffffff'); const cs = ['#ff5a78', '#57e08a', '#ffe15a', '#8a6bff', '#ff5a78', '#57e08a', '#fff']; cs.forEach((c, i) => { const a = i * 2.4, r = .012 + i * .0085; k.ball('l', .009 + (i % 3) * .004, c, Math.cos(a) * r, .001, Math.sin(a) * r, 1, .5, 1); }); k.box(.05, .003, .014, W, 0, .021, .055, .001); return k.end(null, o); }
  function fin(g, m, parts, r, l) { const e = new THREE.Object3D(); e.position.set(m[0], m[1], m[2]); g.add(e); for (const k in parts) if (parts[k]) { const p = parts[k]; p.userData.p0 = p.position.clone(); p.userData.r0 = p.rotation.clone(); } g.userData = { muzzle: e, parts, grip: { r, l } }; return g; }
  // 같은 도구는 모양(지오메트리)을 함께 씀
  const cache = {};
  function get(id, kind) { const key = id + '|' + (kind || 'world'), o = { vm: kind === 'vm' }; if (!cache[key]) cache[key] = id === 'flask' ? flask('#7dea6b', o) : id === 'petri' ? petri(o) : B[id](o); const src = cache[key], c = src.clone(true), map = new Map(); const w = (a, b) => { map.set(a, b); a.children.forEach((q, i) => w(q, b.children[i])); }; w(src, c); c.userData = {}; if (src.userData.muzzle) { c.userData.muzzle = map.get(src.userData.muzzle); c.userData.grip = src.userData.grip; c.userData.parts = {}; for (const k in src.userData.parts) { const p = src.userData.parts[k]; if (p) { const q = c.userData.parts[k] = map.get(p); q.userData = { p0: p.userData.p0, r0: p.userData.r0 }; } } } return c; }

  /* 1인칭 팔: 소매(실험복 색) + 장갑 낀 손. 손목이 원점, 손가락 -Z */
  function hand(side, glove, coat, trim, curl) {
    const k = new Kit(), s = side === 'L' ? 1 : -1, cap = (r, h) => ex([[0, -h / 2 - r], [r * .7, -h / 2 - r * .7], [r, -h / 2], [r, h / 2], [r * .7, h / 2 + r * .7], [0, h / 2 + r]], 10);
    k.box(.084, .042, .088, glove, 0, 0, -.046, .02); k.ball('s', .036, glove, s * .022, .002, -.03, 1, .75, 1.1);
    for (let i = 0; i < 4; i++) { const x = -.031 + i * .0205, L = [.030, .036, .034, .026][s > 0 ? 3 - i : i]; let y = .004, z = -.088, a = curl[0]; for (let j = 0; j < 3; j++) { const l = L * (1 - j * .14), dy = -Math.sin(a) * l, dz = -Math.cos(a) * l; k.put('s', cap(.0112 - j * .0008, l * .8), glove, x, y + dy / 2, z + dz / 2, PI / 2 + a); y += dy; z += dz; a += curl[1]; } }
    { let x = s * .042, y = -.004, z = -.03; for (let j = 0; j < 2; j++) { const dx = s * (.02 - j * .018), dy = -.006 - j * .008, dz = -.03; k.put('s', cap(.0135 - j * .0015, .026), glove, x + dx / 2, y + dy / 2, z + dz / 2, PI / 2 + .2, 0, -s * (.55 - j * .5)); x += dx; y += dy; z += dz; } }
    k.tube('s', .036, .036, .035, -.008, glove, 0, 0, 16); k.ring(.0365, .005, new C(glove).lerp(new C('#fff'), .3), 0, 0, .034);
    k.put('s', ex([[.036, 0], [.046, 0], [.049, .006], [.052, .03], [.05, .05], [.056, .12], [.06, .2], [.064, .3], [.07, .42]], 18), coat, 0, 0, .02, PI / 2); k.ring(.0495, .0055, trim, 0, 0, .05); k.put('s', new THREE.SphereGeometry(.007, 8, 6), trim, s * -.03, .042, .075);
    const g = k.end(null, { vm: true }); g.userData.shared = false; return g;
  }
  window.BSTools = { get, hand, Kit, ids: ['rifle', 'smg', 'shotgun', 'sniper', 'launcher', 'burner', 'cryo'], mats: () => { mats(); return { MS, MG, MO, ML }; } };
})();
