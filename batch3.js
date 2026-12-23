/* BIO ARCADE 3D 자동 묶음 그리기 (three.js 게임 공용)
 *  같은 모양의 물체를 하나씩 그리면 느리므로, 그리기 직전에 모양·재질이 같은 것끼리 모아 한 번에 그림.
 *  게임 코드의 물체·움직임·충돌은 그대로 두고 화면에 그리는 방법만 바꿈.
 *    BioBatch(renderer, scene, {THREE, min: 3, pad: 8})
 *  묶지 않는 것: 반투명(겹치지 않는 재질은 material.userData.batch = true로 묶을 수 있음), 뼈대 움직임, 셰이더를 고친 재질, renderOrder가 있는 것, userData.noBatch
 */
(function () {
  'use strict';
  if (window.BioBatch) return;
  var OKM = {MeshLambertMaterial: 1, MeshStandardMaterial: 1, MeshPhongMaterial: 1, MeshBasicMaterial: 1, MeshToonMaterial: 1, MeshPhysicalMaterial: 1};
  window.BioBatch = function (renderer, scene, opt) {
    opt = opt || {}; var T = opt.THREE || window.THREE; if (!T || !T.InstancedMesh || renderer.__bioBatch) return null;
    var MIN = opt.min || 3, PAD = opt.pad == null ? 8 : opt.pad, off = false, stamp = 0, ids = 0;
    var buckets = new Map(), grp = new T.Group(), fr = new T.Frustum(), pm = new T.Matrix4(), baseHook = T.Material.prototype.onBeforeCompile;
    grp.matrixAutoUpdate = false; grp.name = 'bioBatch';
    var P = new Float64Array(24);
    // 크기만 다른 같은 모양(상자·공·원통…)은 1 크기로 맞춘 내용이 같으면 한 모양으로 묶고, 크기는 행렬에 담음
    var protos = new Map();
    function shape(g) {
      var r = g.__bb, a = g.attributes; if (r) { if (r.ok && a.position.version !== r.v) r.ok = false; return r; }   // 움직이는 모양은 묶지 않음
      r = {id: 'g' + (++ids), g: g, sx: 1, sy: 1, sz: 1, ok: !!(a && a.position && a.position.array), nn: !!(a && !a.normal) && !(g.morphAttributes && Object.keys(g.morphAttributes).length) && !g.isInstancedBufferGeometry && g.drawRange.start === 0 && g.drawRange.count === Infinity, v: a && a.position ? a.position.version : 0};
      g.__bb = r; if (!r.ok) return r;
      if (!g.boundingSphere) g.computeBoundingSphere(); r.c = g.boundingSphere;
      var p = a.position, n = a.normal, N = p.count; if (!n || N > 3000 || p.isInterleavedBufferAttribute || n.isInterleavedBufferAttribute || a.tangent || a.skinIndex) return r;
      var P1 = p.array, N1 = n.array, s = [0, 0, 0], q, k; for (q = 0; q < N * 3; q++) { k = Math.abs(P1[q]); if (k > s[q % 3]) s[q % 3] = k; }
      for (q = 0; q < 3; q++) if (s[q] < 1e-6) s[q] = 1;
      var P2 = new Float32Array(N * 3), N2 = new Float32Array(N * 3), h = 2166136261, h2 = 5381;
      var mix = function (v) { v |= 0; h = Math.imul(h ^ v, 16777619); h2 = (Math.imul(h2, 33) + v) | 0; };
      for (q = 0; q < N; q++) {
        var x = N1[q * 3] * s[0], y = N1[q * 3 + 1] * s[1], z = N1[q * 3 + 2] * s[2], l = Math.sqrt(x * x + y * y + z * z) || 1; x /= l; y /= l; z /= l;
        N2[q * 3] = x; N2[q * 3 + 1] = y; N2[q * 3 + 2] = z; mix(Math.round(x * 200)); mix(Math.round(y * 200)); mix(Math.round(z * 200));
        for (k = 0; k < 3; k++) { var w = P2[q * 3 + k] = P1[q * 3 + k] / s[k]; mix(Math.round(w * 2000)); }
      }
      var names = Object.keys(a).sort(); names.forEach(function (nm) { if (nm === 'position' || nm === 'normal') return; var A = a[nm].array; for (var e = 0; e < A.length; e++) mix(Math.round(A[e] * 4000)); });
      if (g.index) for (q = 0; q < g.index.count; q++) mix(g.index.array[q]);
      var id = N + ':' + (g.index ? g.index.count : 0) + ':' + names.join() + ':' + h + ':' + h2, pr = protos.get(id);
      if (!pr) {
        pr = new T.BufferGeometry(); names.forEach(function (nm) { pr.setAttribute(nm, nm === 'position' ? new T.BufferAttribute(P2, 3) : nm === 'normal' ? new T.BufferAttribute(N2, 3) : a[nm].clone()); });
        if (g.index) pr.setIndex(g.index.clone()); protos.set(id, pr);
      }
      r.id = id; r.g = pr; r.sx = s[0]; r.sy = s[1]; r.sz = s[2]; return r;
    }
    function lit(m) { return m.emissive && (m.emissive.r || m.emissive.g || m.emissive.b) && m.emissiveIntensity !== 0; }
    // 재질마다 한 프레임에 한 번만 확인: 색만 다른 재질은 같은 묶음
    function matKey(m) {
      if (m.__bs === stamp) return m.__bk; m.__bs = stamp;
      if (!OKM[m.type] || (m.transparent && !(m.userData && m.userData.batch)) || m.visible === false || m.wireframe || (m.onBeforeCompile && m.onBeforeCompile !== baseHook) || (m.clippingPlanes && m.clippingPlanes.length) || m.stencilWrite || m.displacementMap || m.alphaMap) return m.__bk = '';
      if (lit(m) || m.type === 'MeshPhysicalMaterial') return m.__bk = 'u' + m.uuid;
      var u = function (t) { return t ? t.uuid : ''; };
      return m.__bk = [m.type, u(m.map), u(m.normalMap), u(m.bumpMap), u(m.emissiveMap), u(m.roughnessMap), u(m.metalnessMap), u(m.aoMap), u(m.lightMap), u(m.envMap), u(m.gradientMap), u(m.specularMap), m.side, m.shadowSide, m.flatShading, m.vertexColors, m.roughness, m.metalness, m.envMapIntensity, m.shininess, m.specular ? m.specular.getHex() : '', m.alphaTest, m.fog, m.toneMapped, m.depthTest, m.depthWrite, m.depthFunc, m.colorWrite, m.polygonOffset, m.polygonOffsetFactor, m.transparent, m.opacity, m.blending, m.dithering].join('|');
    }
    function bucket(s, k, o, cast) {
      var key = s.id + '#' + k + (cast ? 'c' : '') + (o.receiveShadow ? 'r' : ''), b = buckets.get(key);
      if (!b) { b = {objs: [], n: 0, cap: 0, im: null, s: s, src: o.material, solo: k.charAt(0) === 'u', cast: cast, recv: o.receiveShadow, last: stamp}; buckets.set(key, b); }
      return b;
    }
    function inView(o, s) {
      var c = s.c.center, e = o.matrixWorld.elements, x = c.x, y = c.y, z = c.z,
        wx = e[0] * x + e[4] * y + e[8] * z + e[12], wy = e[1] * x + e[5] * y + e[9] * z + e[13], wz = e[2] * x + e[6] * y + e[10] * z + e[14],
        q = Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])),
        r = -(s.c.radius * q + (o.castShadow ? PAD : 0));
      for (var i = 0; i < 24; i += 4) if (P[i] * wx + P[i + 1] * wy + P[i + 2] * wz + P[i + 3] < r) return false;
      return true;
    }
    var used = [], skip = [], cx = 0, cy = 0, cz = 0;
    function walk(o) {
      if (!o.visible) return;
      if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && !o.isBatchedMesh && o.layers.mask & 1 && !o.renderOrder && !Array.isArray(o.material) && o.material && !o.customDepthMaterial && !o.userData.noBatch && !o.morphTargetInfluences) {
        var k = matKey(o.material);
        if (k) {
          // 거리별 단순 모양: geometry.userData.lod = [[거리, 모양 또는 null(안 그림), 그림자 끄기]] (가까운 것부터)
          var geo = o.geometry, L = geo.userData && geo.userData.lod, cast = o.castShadow;
          if (L) { var e = o.matrixWorld.elements, dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz, d2 = dx * dx + dy * dy + dz * dz; for (var q = 0; q < L.length; q++) if (d2 > L[q][0] * L[q][0]) { geo = L[q][1]; if (L[q][2]) cast = false; } if (!geo) { skip.push(o); geo = o.geometry; k = ''; } }
          o.__bg = geo;
          var s = shape(geo); if (k && s.ok && !(s.nn && o.material.type !== 'MeshBasicMaterial')) { var b = o.__bbk; if (!b || o.__bk !== k || b.s.id !== s.id || b.cast !== cast || b.recv !== o.receiveShadow || b.dead) { b = o.__bbk = bucket(s, k, o, cast); o.__bk = k; } if (b.last !== stamp) { b.last = stamp; b.n = 0; } if (!b.n) used.push(b); b.objs[b.n++] = o; } }
      }
      var ch = o.children; for (var i = 0, n = ch.length; i < n; i++) walk(ch[i]);
    }
    function grow(b, n) {
      var cap = Math.max(16, b.cap); while (cap < n) cap *= 2;
      if (b.im) { b.im.dispose(); } if (!b.mat) { b.mat = b.src.clone(); if (b.mat.color) b.mat.color.setRGB(1, 1, 1); b.mat.name = 'batch'; }
      var im = b.im = new T.InstancedMesh(b.s.g, b.mat, cap); im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(cap * 3), 3);
      im.instanceMatrix.setUsage(T.DynamicDrawUsage); im.instanceColor.setUsage(T.DynamicDrawUsage); im.frustumCulled = false; im.matrixAutoUpdate = false; im.castShadow = b.cast; im.receiveShadow = b.recv; b.cap = cap;
    }
    function gather(cam) {
      stamp++; used.length = 0; skip.length = 0; hid.length = 0; grp.children.length = 0;
      scene.updateMatrixWorld(); if (!cam.parent) cam.updateMatrixWorld();
      pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse.copy(cam.matrixWorld).invert()); fr.setFromProjectionMatrix(pm);
      for (var i = 0; i < 6; i++) { var pl = fr.planes[i]; P[i * 4] = pl.normal.x; P[i * 4 + 1] = pl.normal.y; P[i * 4 + 2] = pl.normal.z; P[i * 4 + 3] = pl.constant; }
      cx = cam.matrixWorld.elements[12]; cy = cam.matrixWorld.elements[13]; cz = cam.matrixWorld.elements[14];
      walk(scene); for (i = 0; i < skip.length; i++) hid.push(skip[i]);
      for (i = 0; i < used.length; i++) {
        var b = used[i]; if (b.n < MIN) continue;
        if (b.n > b.cap) grow(b, b.n);
        var M = b.im.instanceMatrix.array, K = b.im.instanceColor.array, c = 0, dm = false, dk = false;
        for (var j = 0; j < b.n; j++) {
          var o = b.objs[j]; hid.push(o); var s = shape(o.__bg); if (!inView(o, s)) continue;   // 화면 밖은 아예 뺌
          var e = o.matrixWorld.elements, t = c * 16, q, v;
          for (q = 0; q < 16; q++) { v = Math.fround(q < 4 ? e[q] * s.sx : q < 8 ? e[q] * s.sy : q < 12 ? e[q] * s.sz : e[q]); if (M[t + q] !== v) { M[t + q] = v; dm = true; } }
          var col = o.material.color, r = 1, g = 1, l = 1; if (col) { r = Math.fround(col.r); g = Math.fround(col.g); l = Math.fround(col.b); } t = c * 3;
          if (K[t] !== r || K[t + 1] !== g || K[t + 2] !== l) { K[t] = r; K[t + 1] = g; K[t + 2] = l; dk = true; }
          c++;
        }
        b.im.count = c; if (!c) continue;
        if (dm) b.im.instanceMatrix.needsUpdate = true; if (dk) b.im.instanceColor.needsUpdate = true;
        if (b.solo && b.mat.emissive && b.src.emissive) { b.mat.emissive.copy(b.src.emissive); b.mat.emissiveIntensity = b.src.emissiveIntensity; }
        b.im.parent = grp; grp.children.push(b.im);
      }
      if (stamp % 600 === 0 && protos.size > 600) protos.clear();
      if (stamp % 600 === 0) buckets.forEach(function (b, k) { b.objs.length = Math.min(b.objs.length, b.n); if (stamp - b.last > 600) { b.dead = true; if (b.im) { b.im.dispose(); b.mat.dispose(); } buckets.delete(k); } });
    }
    var hid = [], orig = renderer.render;
    renderer.__bioBatch = true;
    renderer.render = function (sc, cam) {
      if (sc !== scene || off) return orig.apply(renderer, arguments);
      try { gather(cam); } catch (e) { off = true; console.warn('묶음 그리기를 끔', e); return orig.apply(renderer, arguments); }
      var i, n = hid.length, au = scene.matrixWorldAutoUpdate, au0 = scene.autoUpdate;
      for (i = 0; i < n; i++) hid[i].layers.mask &= ~1;
      scene.children.push(grp); scene.matrixWorldAutoUpdate = false; if (au === undefined) scene.autoUpdate = false;   // 위치 계산은 이미 했음
      try { orig.apply(renderer, arguments); }
      finally { var k = scene.children.lastIndexOf(grp); if (k >= 0) scene.children.splice(k, 1); scene.matrixWorldAutoUpdate = au; if (au === undefined) scene.autoUpdate = au0; for (i = 0; i < n; i++) hid[i].layers.mask |= 1; }
    };
    return {get stats() { return {objs: hid.length, draws: grp.children.length, buckets: buckets.size}; }, set off(v) { off = !!v; }};
  };
})();
