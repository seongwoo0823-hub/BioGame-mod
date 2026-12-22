/* MISFOLD : RESISTANCE — 3D 엔진
   높이 격자 맵을 메시로 만들고(바닥·천장·계단 벽), 문·리프트·유리·스위치를 움직이며,
   충돌·광선(히트스캔)·시야·길찾기(흐름장)·빌보드 스프라이트를 맡는다. */
import * as THREE from 'three';

const LV = window.MF_LEVELS;
const S = LV.S, STEP = LV.STEP, T = LV.T, TEXN = LV.TEX;
const EMISSIVE = { light: 0.85, comp: 0.7, server: 0.7, exit: 0.9, acid: 0.8 };

function canvasTex(cv, repeat) {
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.NearestMipmapLinearFilter;
  if (repeat !== false) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------------------
// 빌보드 스프라이트 묶음 (인스턴스)
// ---------------------------------------------------------------------------
const SPR_VS = `
attribute vec3 iPos; attribute vec2 iSize; attribute vec4 iUV; attribute vec4 iCol;
uniform vec3 uRight; varying vec2 vUv; varying vec4 vCol; varying float vDepth;
void main(){
  vec3 p = iPos + uRight * (position.x * iSize.x) + vec3(0.0, position.y * iSize.y, 0.0);
  vUv = mix(iUV.xy, iUV.zw, uv);
  vCol = iCol;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const SPR_FS = `
uniform sampler2D map; uniform vec3 fogColor; uniform float fogDensity; uniform float uAdd;
varying vec2 vUv; varying vec4 vCol; varying float vDepth;
void main(){
  vec4 c = texture2D(map, vUv);
  if (uAdd < 0.5 && c.a < 0.5) discard;
  vec3 col = c.rgb * vCol.rgb + vec3(vCol.a, vCol.a * 0.15, vCol.a * 0.15) * c.a;
  float f = 1.0 - exp(-fogDensity * fogDensity * vDepth * vDepth);
  if (uAdd > 0.5) { gl_FragColor = vec4(col * c.a * (1.0 - f), c.a); }
  else gl_FragColor = vec4(mix(col, fogColor, f), 1.0);
  #include <colorspace_fragment>
}`;
class SpriteBatch {
  constructor(scene, canvas, max, additive) {
    this.max = max; this.n = 0;
    const g = new THREE.InstancedBufferGeometry();
    const base = new THREE.PlaneGeometry(1, 1); base.translate(0, 0.5, 0);
    g.index = base.index; g.setAttribute('position', base.attributes.position); g.setAttribute('uv', base.attributes.uv);
    this.pos = new Float32Array(max * 3); this.size = new Float32Array(max * 2); this.uv = new Float32Array(max * 4); this.col = new Float32Array(max * 4);
    const mk = (arr, n) => { const a = new THREE.InstancedBufferAttribute(arr, n); a.setUsage(THREE.DynamicDrawUsage); return a; };
    g.setAttribute('iPos', this.aPos = mk(this.pos, 3)); g.setAttribute('iSize', this.aSize = mk(this.size, 2));
    g.setAttribute('iUV', this.aUV = mk(this.uv, 4)); g.setAttribute('iCol', this.aCol = mk(this.col, 4));
    g.instanceCount = 0;
    this.tex = canvasTex(canvas, false); this.tex.magFilter = THREE.NearestFilter; this.tex.minFilter = THREE.LinearMipmapLinearFilter;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: SPR_VS, fragmentShader: SPR_FS,
      uniforms: { map: { value: this.tex }, uRight: { value: new THREE.Vector3(1, 0, 0) }, fogColor: { value: new THREE.Color(0) }, fogDensity: { value: 0.05 }, uAdd: { value: additive ? 1 : 0 } },
      transparent: !!additive, depthWrite: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide
    });
    this.mesh = new THREE.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = additive ? 5 : 1;
    this.geo = g; scene.add(this.mesh);
  }
  begin() { this.n = 0; }
  // x,z = 바닥 가운데, y = 바닥 높이
  add(x, y, z, w, h, fr, r, gg, b, flash, flip) {
    if (this.n >= this.max) return;
    const k = this.n++;
    this.pos[k * 3] = x; this.pos[k * 3 + 1] = y; this.pos[k * 3 + 2] = z;
    this.size[k * 2] = flip ? -w : w; this.size[k * 2 + 1] = h;
    this.uv[k * 4] = fr.u0; this.uv[k * 4 + 1] = fr.v0; this.uv[k * 4 + 2] = fr.u1; this.uv[k * 4 + 3] = fr.v1;
    this.col[k * 4] = r; this.col[k * 4 + 1] = gg; this.col[k * 4 + 2] = b; this.col[k * 4 + 3] = flash || 0;
  }
  end(right, fog) {
    this.geo.instanceCount = this.n;
    this.aPos.needsUpdate = this.aSize.needsUpdate = this.aUV.needsUpdate = this.aCol.needsUpdate = true;
    this.aPos.updateRanges = []; this.mat.uniforms.uRight.value.copy(right);
    if (fog) { this.mat.uniforms.fogColor.value.copy(fog.color); this.mat.uniforms.fogDensity.value = fog.density; }
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); this.tex.dispose(); this.mesh.parent && this.mesh.parent.remove(this.mesh); }
}

// ---------------------------------------------------------------------------
// 세계
// ---------------------------------------------------------------------------
export class World {
  constructor(renderer) {
    this.renderer = renderer;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(74, 16 / 9, 0.05, 140);
    this.scene.add(this.camera);
    this.ambient = new THREE.AmbientLight(0xffffff, 1.0); this.scene.add(this.ambient);
    this.flash = new THREE.SpotLight(0xfff2d8, 0, 26, 0.42, 0.55, 1.4);
    this.flash.position.set(0, 0, 0); this.camera.add(this.flash); this.flash.target.position.set(0, 0, -1); this.camera.add(this.flash.target);
    this.plights = [];
    for (let k = 0; k < 6; k++) { const p = new THREE.PointLight(0xffc070, 0, 10, 1.6); this.scene.add(p); this.plights.push({ l: p, t: 0, dur: 0, peak: 0 }); }
    this.root = null;
  }

  // ---------------- 맵 → 메시 ----------------
  build(L, texCanvases) {
    this.dispose();
    this.L = L; const W = L.W, H = L.H;
    this.root = new THREE.Group(); this.scene.add(this.root);
    // 재질
    this.tex = {}; this.mats = {};
    for (const k in texCanvases) this.tex[k] = canvasTex(texCanvases[k]);
    const texFor = (id) => {
      const n = TEXN[id] || 'wall';
      if (n === 'tank') return this.tex.pillar;
      if (n === 'swoff' || n === 'swon') return this.tex[n];
      return this.tex[n] || this.tex.wall;
    };
    this.texFor = texFor;
    const matFor = (id, ch) => {
      const key = id * 8 + ch;
      if (this.mats[key]) return this.mats[key];
      const n = TEXN[id];
      const m = new THREE.MeshLambertMaterial({ map: texFor(id), vertexColors: true });
      if (EMISSIVE[n]) { m.emissiveMap = texFor(id); m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = EMISSIVE[n]; }
      m.userData.ch = ch; m.userData.emi = EMISSIVE[n] || 0;
      this.mats[key] = m; return m;
    };
    this.matFor = matFor;
    // 고정 높이(움직이는 칸은 가장 낮은 곳 기준)
    const N = W * H;
    this.fl0 = new Float32Array(N); this.fl0.set(L.fl);
    L.movers.forEach((mv) => { for (const i of mv.cells) this.fl0[i] = Math.min(mv.lo, mv.hi) - (mv.kind === 'block' ? 0 : 0.02); });
    const fl0 = this.fl0;
    const open = (i) => L.solid[i] !== 1;
    // 조명 굽기
    const lamps = L.lights.map((l) => ({ x: l.x * S, y: l.h, z: l.y * S, r: l.r || 8, c: new THREE.Color(l.col || '#cfe8ff') }));
    const lampGrid = new Map();
    for (const lp of lamps) { const gx = Math.floor(lp.x / 16), gz = Math.floor(lp.z / 16); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = (gx + a) + ',' + (gz + b); if (!lampGrid.has(k)) lampGrid.set(k, []); lampGrid.get(k).push(lp); } }
    const tmp = [0, 0, 0];
    const lightAt = (x, y, z, base, shade) => {
      let r = base, g = base, b = base;
      const arr = lampGrid.get(Math.floor(x / 16) + ',' + Math.floor(z / 16));
      if (arr) for (const lp of arr) {
        const dx = x - lp.x, dy = y - lp.y, dz = z - lp.z, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > lp.r * lp.r) continue;
        const f = Math.pow(1 - Math.sqrt(d2) / lp.r, 1.6) * 0.75;
        r += lp.c.r * f; g += lp.c.g * f; b += lp.c.b * f;
      }
      const k = shade;
      tmp[0] = Math.min(1.3, r * k); tmp[1] = Math.min(1.3, g * k); tmp[2] = Math.min(1.3, b * k);
      return tmp;
    };
    const lit = (i) => { const v = L.lt[i]; return 0.06 + Math.pow(v, 1.35) * 1.05; };
    // 묶음
    const groups = new Map();
    const grp = (tex, ch) => { const k = tex * 8 + ch; let gp = groups.get(k); if (!gp) { gp = { tex, ch, p: [], u: [], c: [], ix: [] }; groups.set(k, gp); } return gp; };
    const quad = (gp, P, U, base, shade) => {
      const n = gp.p.length / 3;
      for (let k = 0; k < 4; k++) {
        gp.p.push(P[k][0], P[k][1], P[k][2]); gp.u.push(U[k][0], U[k][1]);
        const c = lightAt(P[k][0], P[k][1], P[k][2], base, shade); gp.c.push(c[0], c[1], c[2]);
      }
      gp.ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
    const wallFace = (gp, d, cx, cz, y0, y1, base, shade) => {
      if (y1 - y0 < 0.01) return;
      let A, B;
      const x0 = cx * S, x1 = x0 + S, z0 = cz * S, z1 = z0 + S;
      if (d === 0) { A = [x1, z0]; B = [x1, z1]; } else if (d === 1) { A = [x0, z1]; B = [x0, z0]; }
      else if (d === 2) { A = [x1, z1]; B = [x0, z1]; } else { A = [x0, z0]; B = [x1, z0]; }
      const along = d === 0 ? A[1] : d === 1 ? -A[1] : d === 2 ? -A[0] : A[0];
      const uA = along / S, uB = uA + 1;
      quad(gp, [[A[0], y0, A[1]], [B[0], y0, B[1]], [B[0], y1, B[1]], [A[0], y1, A[1]]], [[uA, y0 / S], [uB, y0 / S], [uB, y1 / S], [uA, y1 / S]], base, shade);
    };
    const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const DSH = [0.78, 0.78, 0.92, 0.92];
    const swFace = new Map(); for (const sw of L.switches) swFace.set(sw.face + ':' + sw.cell, sw);
    for (let cz = 1; cz < H - 1; cz++) for (let cx = 1; cx < W - 1; cx++) {
      const i = cz * W + cx; if (!open(i)) continue;
      const base = lit(i), ch = L.lch[i];
      const f = fl0[i], c = L.ce[i];
      const x0 = cx * S, x1 = x0 + S, z0 = cz * S, z1 = z0 + S;
      if (L.mov[i] < 0) quad(grp(L.ft[i] || T.floor, ch), [[x0, f, z0], [x0, f, z1], [x1, f, z1], [x1, f, z0]], [[x0 / S, z0 / S], [x0 / S, z1 / S], [x1 / S, z1 / S], [x1 / S, z0 / S]], base, 1.0);
      if (!L.sky[i]) quad(grp(L.ct[i] || T.ceil, ch), [[x0, c, z0], [x1, c, z0], [x1, c, z1], [x0, c, z1]], [[x0 / S, z0 / S], [x1 / S, z0 / S], [x1 / S, z1 / S], [x0 / S, z1 / S]], base, 0.72);
      for (let d = 0; d < 4; d++) {
        const n = i + DIRS[d][0] + DIRS[d][1] * W;
        if (!open(n)) { wallFace(grp(L.wt[n] || T.wall, ch), d, cx, cz, f, c, base, DSH[d]); continue; }
        const fn = fl0[n], cn = L.ce[n];
        if (fn > f + 0.001) wallFace(grp(L.st[n] || L.wt[n] || T.trim, ch), d, cx, cz, f, Math.min(fn, c), base, DSH[d]);
        if (cn < c - 0.001 && !(L.sky[i] && L.sky[n])) wallFace(grp(L.door[n] >= 0 ? T.trim : (L.wt[n] || T.wall2), ch), d, cx, cz, Math.max(cn, f), c, base, DSH[d]);
      }
    }
    this.chunks = [];
    for (const gp of groups.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(gp.p, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(gp.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(gp.c, 3));
      g.setIndex(gp.ix); g.computeVertexNormals(); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, matFor(gp.tex, gp.ch));
      this.root.add(m); this.chunks.push(m);
    }
    // 문
    this.doorMeshes = L.doors.map((d, di) => this._doorMesh(d, di));
    // 움직이는 바닥
    this.moverMeshes = L.movers.map((mv) => this._moverMesh(mv));
    // 유리
    this.glassMeshes = L.glass.map((gl) => this._glassMesh(gl));
    // 스위치
    this.switchMeshes = L.switches.map((sw) => this._switchMesh(sw));
    // 하늘
    let hasSky = false; for (let i = 0; i < N; i++) if (L.sky[i]) { hasSky = true; break; }
    if (hasSky && this.tex.sky) {
      const st = this.tex.sky; st.wrapS = THREE.RepeatWrapping; st.repeat.set(3, 1); st.magFilter = THREE.NearestFilter;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(120, 120, 120, 32, 1, true), new THREE.MeshBasicMaterial({ map: st, side: THREE.BackSide, fog: false, depthWrite: false }));
      cyl.renderOrder = -10; this.sky = cyl; this.scene.add(cyl);
    }
    // 동적 높이 반영
    L.movers.forEach((mv) => this._applyMover(mv));
    this.flick = new Float32Array(8).fill(1);
    this.scene.fog = new THREE.FogExp2(0x050607, 0.055);
    this.scene.background = new THREE.Color(0x020203);
    this._flow = null;
  }

  _doorMesh(d) {
    const L = this.L, W = L.W;
    let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
    for (const i of d.cells) { const x = i % W, z = (i / W) | 0; minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
    const T2 = 0.5;
    const sx = d.axis === 'x' ? T2 : (maxx - minx + 1) * S, sz = d.axis === 'z' ? T2 : (maxz - minz + 1) * S;
    const g = new THREE.BoxGeometry(sx, d.h, sz);
    const span = d.axis === 'x' ? (maxz - minz + 1) : (maxx - minx + 1);
    const uv = g.attributes.uv;
    for (let f = 0; f < 6; f++) { const big = d.axis === 'x' ? f < 2 : (f === 4 || f === 5); if (!big) continue; for (let k = 0; k < 4; k++) uv.setX(f * 4 + k, uv.getX(f * 4 + k) * span); for (let k = 0; k < 4; k++) uv.setY(f * 4 + k, uv.getY(f * 4 + k) * d.h / S); }
    const faceTex = d.secret ? (d.tex || T.wall) : d.key ? T['lock' + d.key] : T.door;
    const fm = d.secret ? this.matFor(faceTex, 0) : new THREE.MeshLambertMaterial({ map: d.boss ? this.tex.bossdoor : d.key ? this.tex['lock' + d.key] : this.tex.door });
    const tm = new THREE.MeshLambertMaterial({ map: this.tex.trim });
    const mats = [0, 1, 2, 3, 4, 5].map((f) => ((d.axis === 'x' ? f < 2 : (f === 4 || f === 5)) ? fm : tm));
    const m = new THREE.Mesh(g, mats);
    const cx = (minx + maxx + 1) * S / 2, cz = (minz + maxz + 1) * S / 2;
    m.position.set(cx, d.lo + d.h / 2, cz);
    const li = d.cells[0]; const v = 0.06 + Math.pow(L.lt[li], 1.35) * 1.05 + 0.1;
    if (!d.secret) { fm.color.setScalar(Math.min(1, v + 0.15)); tm.color.setScalar(Math.min(1, v)); }
    m.userData = { cx, cz }; this.root.add(m);
    return m;
  }
  _moverMesh(mv) {
    const L = this.L, W = L.W, set = new Set(mv.cells);
    const p = [], u = [], ix = [], grpSide = [], grpTop = [];
    const base = Math.min(mv.lo, mv.hi) - (mv.kind === 'block' ? 0 : 0.6);
    const pushQ = (P, U, list) => { const n = p.length / 3; for (let k = 0; k < 4; k++) { p.push(...P[k]); u.push(...U[k]); } list.push(n, n + 1, n + 2, n, n + 2, n + 3); };
    for (const i of mv.cells) {
      const cx = i % W, cz = (i / W) | 0, x0 = cx * S, x1 = x0 + S, z0 = cz * S, z1 = z0 + S;
      pushQ([[x0, 1, z0], [x0, 1, z1], [x1, 1, z1], [x1, 1, z0]], [[0, 0], [0, 1], [1, 1], [1, 0]], grpTop);
      const sides = [[1, 0, [x1, z0], [x1, z1]], [-1, 0, [x0, z1], [x0, z0]], [0, 1, [x1, z1], [x0, z1]], [0, -1, [x0, z0], [x1, z0]]];
      for (const [dx, dz, A, B] of sides) {
        const n = i + dx + dz * W; if (set.has(n)) continue;
        // 바깥을 향하는 면: A,B 순서를 뒤집는다
        pushQ([[B[0], 0, B[1]], [A[0], 0, A[1]], [A[0], 1, A[1]], [B[0], 1, B[1]]], [[0, 0], [1, 0], [1, 1], [0, 1]], grpSide);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g.setIndex([...grpTop, ...grpSide]); g.addGroup(0, grpTop.length, 0); g.addGroup(grpTop.length, grpSide.length, 1);
    g.computeVertexNormals();
    const li = mv.cells[0]; const v = Math.min(1, 0.06 + Math.pow(L.lt[li] || 0.4, 1.35) * 1.05 + 0.08);
    const topM = new THREE.MeshLambertMaterial({ map: this.texFor(mv.top || T.lift) }); topM.color.setScalar(v);
    const sideM = new THREE.MeshLambertMaterial({ map: this.texFor(mv.tex || T.trim) }); sideM.color.setScalar(v * 0.85);
    const m = new THREE.Mesh(g, [topM, sideM]);
    m.userData.base = base; this.root.add(m);
    return m;
  }
  _glassMesh(gl) {
    const L = this.L, W = L.W, i = gl.cell, cx = i % W, cz = (i / W) | 0;
    const h = L.ce[i] - L.fl[i];
    let m;
    if (gl.kind === 'grate') {
      m = new THREE.Mesh(new THREE.BoxGeometry(S * 0.98, h, S * 0.98), new THREE.MeshLambertMaterial({ map: this.tex.vent }));
    } else {
      const col = gl.kind === 'pod' ? 0x6aff9a : 0x8ad8ff;
      m = new THREE.Mesh(new THREE.BoxGeometry(S * 0.96, h, S * 0.96), new THREE.MeshLambertMaterial({ color: col, transparent: true, opacity: 0.28, emissive: col, emissiveIntensity: 0.18, depthWrite: false }));
      m.renderOrder = 3;
    }
    m.position.set((cx + 0.5) * S, L.fl[i] + h / 2, (cz + 0.5) * S);
    this.root.add(m); return m;
  }
  _switchMesh(sw) {
    const L = this.L, W = L.W;
    const wx = sw.cell % W, wz = (sw.cell / W) | 0, fx = sw.face % W, fz = (sw.face / W) | 0;
    const dx = fx - wx, dz = fz - wz;
    const g = new THREE.PlaneGeometry(1.0, 1.0);
    const mOff = new THREE.MeshLambertMaterial({ map: this.tex.swoff, emissive: 0xffffff, emissiveMap: this.tex.swoff, emissiveIntensity: 0.35 });
    const m = new THREE.Mesh(g, mOff);
    m.position.set((wx + 0.5) * S + dx * (S / 2 + 0.01), L.fl[sw.face] + 1.3, (wz + 0.5) * S + dz * (S / 2 + 0.01));
    m.rotation.y = Math.atan2(dx, dz);
    m.userData.on = false; this.root.add(m);
    return m;
  }
  setSwitch(k, on) {
    const m = this.switchMeshes[k]; if (!m || m.userData.on === on) return;
    m.userData.on = on; m.material.map = on ? this.tex.swon : this.tex.swoff; m.material.emissiveMap = m.material.map; m.material.needsUpdate = true;
  }
  breakGlass(k) {
    const gl = this.L.glass[k]; if (!gl || gl.hp <= -999) return;
    gl.hp = -999; this.L.solid[gl.cell] = 0;
    const m = this.glassMeshes[k]; if (m) { this.root.remove(m); m.geometry.dispose(); }
    this._flow = null;
  }
  glassAt(i) { if (this.L.solid[i] !== 3) return -1; for (let k = 0; k < this.L.glass.length; k++) if (this.L.glass[k].cell === i) return k; return -1; }

  _applyMover(mv) {
    for (const i of mv.cells) this.L.fl[i] = mv.cur;
  }

  // ---------------- 매 프레임 ----------------
  update(dt, time) {
    const L = this.L; if (!L) return;
    // 문
    L.doors.forEach((d, k) => {
      if (d.state === 'opening') { d.open = Math.min(1, d.open + dt / 0.7); if (d.open >= 1) { d.state = 'open'; d.wait = d.stay === false ? 1e9 : 4.5; } }
      else if (d.state === 'open') { d.wait -= dt; if (d.wait <= 0 && !d.blocked) d.state = 'closing'; }
      else if (d.state === 'closing') { d.open = Math.max(0, d.open - dt / 0.9); if (d.open <= 0) d.state = 'closed'; }
      this.doorMeshes[k].position.y = d.lo + d.h / 2 + d.h * 0.97 * d.open;
    });
    // 움직이는 바닥
    L.movers.forEach((mv, k) => {
      if (mv.kind === 'lift') {
        if (mv.state === 'down') { mv.cur = Math.max(mv.lo, mv.cur - mv.speed * dt); if (mv.cur <= mv.lo) { mv.state = 'wait'; mv.wait = 3; } }
        else if (mv.state === 'wait') { mv.wait -= dt; if (mv.wait <= 0) mv.state = 'up'; }
        else if (mv.state === 'up') { mv.cur = Math.min(mv.hi, mv.cur + mv.speed * dt); if (mv.cur >= mv.hi) mv.state = 'top'; }
      } else if (mv.target !== undefined) {
        const s = Math.sign(mv.target - mv.cur);
        mv.cur += s * mv.speed * dt; if ((s > 0 && mv.cur >= mv.target) || (s < 0 && mv.cur <= mv.target)) { mv.cur = mv.target; mv.target = undefined; this._flow = null; }
      }
      this._applyMover(mv);
      const m = this.moverMeshes[k], b = m.userData.base;
      m.position.y = b; m.scale.y = Math.max(0.01, mv.cur - b);
    });
    // 깜빡이는 조명 채널
    for (let c = 1; c < 8; c++) {
      const t = time * (1 + c * 0.37);
      let v;
      if (c % 3 === 0) v = (Math.sin(t * 2) > 0.2) ? 1 : 0.35;            // 느린 점멸
      else if (c % 3 === 1) v = Math.random() < 0.07 ? 0.25 : 1;          // 불규칙 깜빡임
      else v = 0.7 + 0.3 * Math.sin(t * 6);                              // 맥동
      this.flick[c] = this.flick[c] * 0.6 + v * 0.4;
    }
    for (const k in this.mats) { const m = this.mats[k]; const ch = m.userData.ch; if (ch) { m.color.setScalar(this.flick[ch]); if (m.userData.emi) m.emissiveIntensity = m.userData.emi * this.flick[ch]; } }
    // 순간 조명
    for (const p of this.plights) { if (p.t > 0) { p.t -= dt; p.l.intensity = p.peak * Math.max(0, p.t / p.dur); } else p.l.intensity = 0; }
    if (this.sky) this.sky.position.copy(this.camera.position);
    // 산성 텍스처 흐름
    if (this.tex.acid) this.tex.acid.offset.set(time * 0.05, time * 0.03);
  }
  pulseLight(x, y, z, color, peak, dur, dist) {
    let best = this.plights[0];
    for (const p of this.plights) if (p.t < best.t) best = p;
    best.l.position.set(x, y, z); best.l.color.set(color); best.l.distance = dist || 10;
    best.peak = peak; best.t = best.dur = dur; best.l.intensity = peak;
  }

  // ---------------- 조회 ----------------
  cellOf(x, z) { return Math.floor(z / S) * this.L.W + Math.floor(x / S); }
  inMap(x, z) { return x >= 0 && z >= 0 && x < this.L.W * S && z < this.L.H * S; }
  wall(i) { const s = this.L.solid[i]; return s === 1 || s === 3; }
  floorAt(i) { return this.L.fl[i]; }
  ceilAt(i) {
    const L = this.L, d = L.door[i];
    if (d >= 0) { const D = L.doors[d]; return D.lo + D.h * D.open * 0.97; }
    if (L.sky[i]) return L.ce[i] + 20;
    return L.ce[i];
  }
  // 상자(반지름 r) 아래 가장 높은 바닥 / 가장 낮은 천장
  span(x, z, r) {
    const L = this.L, W = L.W;
    const x0 = Math.floor((x - r) / S), x1 = Math.floor((x + r) / S), z0 = Math.floor((z - r) / S), z1 = Math.floor((z + r) / S);
    let f = -1e9, c = 1e9, haz = 0, cell = -1;
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      const i = cz * W + cx;
      if (this.wall(i)) continue;
      const fi = L.fl[i]; if (fi > f) { f = fi; }
      const ci = this.ceilAt(i); if (ci < c) c = ci;
    }
    cell = this.cellOf(x, z);
    haz = L.haz[cell];
    return { f, c, haz, cell };
  }
  // 위치가 갈 수 있는가 (몸 r, 키 h, 발 y)
  fits(x, z, r, y, h, opt) {
    const L = this.L, W = L.W;
    const x0 = Math.floor((x - r) / S), x1 = Math.floor((x + r) / S), z0 = Math.floor((z - r) / S), z1 = Math.floor((z + r) / S);
    let f = -1e9, c = 1e9;
    for (let cz = z0; cz <= z1; cz++) for (let cx = x0; cx <= x1; cx++) {
      if (cx < 0 || cz < 0 || cx >= W || cz >= L.H) return false;
      const i = cz * W + cx;
      if (this.wall(i)) return false;
      const fi = L.fl[i], ci = this.ceilAt(i);
      if (opt && opt.fly) { if (fi > y + 0.05) return false; if (ci < y + h) return false; }
      else {
        if (fi - y > (opt && opt.step !== undefined ? opt.step : STEP)) return false;
        if (opt && opt.noDrop && y - fi > opt.noDrop && fi < f) { /* 낭떠러지 칸은 아래에서 따로 */ }
      }
      if (fi > f) f = fi; if (ci < c) c = ci;
    }
    if (c - Math.max(f, y) < h) return false;
    if (opt && opt.noDrop && !opt.fly && y - f > opt.noDrop) return false;
    if (opt && opt.avoidHaz) { const i = this.cellOf(x, z); if (L.haz[i] === 1) return false; }
    return true;
  }
  // 축마다 미끄러지며 이동
  slide(e, dx, dz, opt) {
    let moved = false;
    if (dx && this.fits(e.x + dx, e.z, e.r, e.y, e.h, opt)) { e.x += dx; moved = true; }
    else if (dx) { e.hitX = true; }
    if (dz && this.fits(e.x, e.z + dz, e.r, e.y, e.h, opt)) { e.z += dz; moved = true; }
    else if (dz) { e.hitZ = true; }
    return moved;
  }

  // ---------------- 광선 ----------------
  // 반환: {t, x,y,z, nx,ny,nz, kind, cell, idx}
  ray(ox, oy, oz, dx, dy, dz, maxT) {
    const L = this.L, W = L.W;
    let cx = Math.floor(ox / S), cz = Math.floor(oz / S);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx !== 0 ? Math.abs(S / dx) : 1e9, tdz = dz !== 0 ? Math.abs(S / dz) : 1e9;
    let tmx = dx !== 0 ? ((dx > 0 ? (cx + 1) * S - ox : ox - cx * S) / Math.abs(dx)) : 1e9;
    let tmz = dz !== 0 ? ((dz > 0 ? (cz + 1) * S - oz : oz - cz * S) / Math.abs(dz)) : 1e9;
    let t = 0, guard = 0;
    const hit = (tt, kind, nx, ny, nz, cell, idx) => ({ t: tt, x: ox + dx * tt, y: oy + dy * tt, z: oz + dz * tt, nx, ny, nz, kind, cell, idx });
    while (guard++ < 400) {
      const i = cz * W + cx;
      if (cx < 0 || cz < 0 || cx >= W || cz >= L.H) return hit(t, 'wall', 0, 0, 0, -1);
      const tn = Math.min(tmx, tmz, maxT);
      const f = L.fl[i], c = this.ceilAt(i);
      if (dy < 0) { const tf = (f - oy) / dy; if (tf >= t - 1e-6 && tf <= tn) return hit(Math.max(t, tf), L.haz[i] ? 'liquid' : 'floor', 0, 1, 0, i); }
      if (dy > 0) { const tc = (c - oy) / dy; if (tc >= t - 1e-6 && tc <= tn) return hit(Math.max(t, tc), L.door[i] >= 0 ? 'door' : L.sky[i] ? 'sky' : 'ceil', 0, -1, 0, i, L.door[i]); }
      if (tn >= maxT) return null;
      let nx = 0, nz = 0;
      if (tmx < tmz) { t = tmx; tmx += tdx; cx += sx; nx = -sx; } else { t = tmz; tmz += tdz; cz += sz; nz = -sz; }
      const ni = cz * W + cx;
      if (cx < 0 || cz < 0 || cx >= W || cz >= L.H) return hit(t, 'wall', nx, 0, nz, -1);
      const s = L.solid[ni];
      if (s === 1) return hit(t, 'wall', nx, 0, nz, ni);
      if (s === 3) return hit(t, 'glass', nx, 0, nz, ni, this.glassAt(ni));
      const yy = oy + dy * t;
      if (yy < L.fl[ni]) return hit(t, L.mov[ni] >= 0 ? 'mover' : 'step', nx, 0, nz, ni);
      const cc = this.ceilAt(ni);
      if (yy > cc) return hit(t, L.door[ni] >= 0 ? 'door' : 'wall', nx, 0, nz, ni, L.door[ni]);
    }
    return null;
  }
  // 두 점 사이가 트였는가
  los(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    const h = this.ray(ax, ay, az, dx / d, dy / d, dz / d, d);
    return !h || h.t >= d - 0.05;
  }

  // ---------------- 길찾기 흐름장 ----------------
  // 목표 칸에서 BFS. ground: 계단 높이 제한, fly: 높이 무시
  flow(target, fly) {
    const L = this.L, W = L.W, N = W * L.H;
    const key = (fly ? 'f' : 'g');
    if (!this._flow) this._flow = {};
    const F = this._flow[key];
    if (F && F.target === target && F.age < 0.6) return F.d;
    const d = (F && F.d) || new Uint16Array(N);
    d.fill(65535);
    const q = new Int32Array(N); let qh = 0, qt = 0;
    d[target] = 0; q[qt++] = target;
    const nb = [1, -1, W, -W];
    while (qh < qt) {
      const i = q[qh++], di = d[i];
      if (di > 140) continue;
      for (let k = 0; k < 4; k++) {
        const j = i + nb[k];
        if (j < 0 || j >= N || d[j] !== 65535) continue;
        if (L.solid[j] === 1 || L.solid[j] === 3) continue;
        const D = L.door[j] >= 0 ? L.doors[L.door[j]] : null;
        if (D && (D.key || D.secret) && D.open < 0.6) continue;
        if (this.ceilAt(j) - L.fl[j] < 1.0 && !D) continue;
        // j → i 로 움직일 수 있어야 한다 (j 가 몬스터 위치)
        if (!fly) { if (L.fl[i] - L.fl[j] > STEP + 0.01) continue; if (L.fl[j] - L.fl[i] > 3.5) continue; }
        d[j] = di + 1; q[qt++] = j;
      }
    }
    this._flow[key] = { target, d, age: 0 };
    return d;
  }
  tickFlow(dt) { if (this._flow) for (const k in this._flow) this._flow[k].age += dt; }
  invalidateFlow() { this._flow = null; }

  // 소리 퍼짐: 닫힌 문에서 멈춤
  sound(fromCell, maxD) {
    const L = this.L, W = L.W, N = W * L.H;
    const d = new Uint8Array(N); const q = [fromCell]; d[fromCell] = 1;
    const nb = [1, -1, W, -W];
    for (let h = 0; h < q.length; h++) {
      const i = q[h]; if (d[i] > maxD) continue;
      for (const o of nb) {
        const j = i + o; if (d[j] || L.solid[j] === 1) continue;
        if (L.door[j] >= 0 && L.doors[L.door[j]].open < 0.3) continue;
        if (L.mov[j] >= 0 && L.movers[L.mov[j]].kind === 'block' && L.movers[L.mov[j]].cur > L.movers[L.mov[j]].lo + 1) continue;
        d[j] = d[i] + 1; q.push(j);
      }
    }
    return d;
  }

  makeSprites(canvas, max, additive) { const b = new SpriteBatch(this.scene, canvas, max, additive); (this.batches = this.batches || []).push(b); return b; }

  render() { this.renderer.render(this.scene, this.camera); }

  dispose() {
    if (this.root) {
      this.root.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose()); } });
      this.scene.remove(this.root); this.root = null;
    }
    if (this.sky) { this.scene.remove(this.sky); this.sky.geometry.dispose(); this.sky.material.dispose(); this.sky = null; }
    if (this.tex) for (const k in this.tex) this.tex[k].dispose();
    if (this.batches) { this.batches.forEach((b) => b.dispose()); this.batches = []; }
    this.mats = {};
  }
}
export { THREE, SpriteBatch, canvasTex };
