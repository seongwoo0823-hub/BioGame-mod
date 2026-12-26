// 조립 도구: 상자·면·원기둥을 재질별로 모아 한 덩어리로 만듦 (그리기 호출을 줄임). 길이는 모두 미터.
import * as THREE from 'three';
const V = new THREE.Vector3(), N = new THREE.Vector3();
export class Kit {
  constructor(M) { this.M = M; this.p = {}; this.m = new THREE.Matrix4(); this.st = []; this.col = []; this.floors = []; this.lamps = []; }
  push(x = 0, y = 0, z = 0, ry = 0) { this.st.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); return this; }
  pop() { this.m = this.st.pop(); return this; }
  part(k) { return this.p[k] || (this.p[k] = { P: [], N: [], U: [], C: [], I: [] }); }
  // 네 꼭짓점은 바깥에서 볼 때 반시계 방향
  quad(k, a, b, c, d, uv, col = 1) {
    const g = this.part(k), i = g.P.length / 3, e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    N.set(e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]).transformDirection(this.m);
    if (!uv) { const l1 = Math.hypot(...e1), l2 = Math.hypot(...e2); uv = [0, 0, l1, 0, l1, l2, 0, l2]; }
    [a, b, c, d].forEach((q, j) => { V.set(q[0], q[1], q[2]).applyMatrix4(this.m); g.P.push(V.x, V.y, V.z); g.N.push(N.x, N.y, N.z); g.U.push(uv[j * 2], uv[j * 2 + 1]); g.C.push(col, col, col); });
    g.I.push(i, i + 1, i + 2, i, i + 2, i + 3); return this;
  }
  // skip: 안 보이는 면을 뺌 (l r d u b f)
  box(k, x0, y0, z0, x1, y1, z1, skip = '', col = 1) {
    if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0]; const s = c => !skip.includes(c);
    if (s('f')) this.quad(k, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [x0, y0, x1, y0, x1, y1, x0, y1], col);
    if (s('b')) this.quad(k, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [-x1, y0, -x0, y0, -x0, y1, -x1, y1], col);
    if (s('r')) this.quad(k, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [-z1, y0, -z0, y0, -z0, y1, -z1, y1], col);
    if (s('l')) this.quad(k, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [z0, y0, z1, y0, z1, y1, z0, y1], col);
    if (s('u')) this.quad(k, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0], col);
    if (s('d')) this.quad(k, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, z0, x1, z0, x1, z1, x0, z1], col); return this;
  }
  geo(k, g, mat, col = 1) { // 다른 도형 붙이기
    const q = this.part(k), i0 = q.P.length / 3, m = mat ? this.m.clone().multiply(mat) : this.m, nm = new THREE.Matrix3().getNormalMatrix(m), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    for (let i = 0; i < p.count; i++) { V.fromBufferAttribute(p, i).applyMatrix4(m); q.P.push(V.x, V.y, V.z); V.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); q.N.push(V.x, V.y, V.z); q.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0); q.C.push(col, col, col); }
    if (g.index) for (let i = 0; i < g.index.count; i++) q.I.push(i0 + g.index.getX(i)); else for (let i = 0; i < p.count; i++) q.I.push(i0 + i); return this;
  }
  cyl(k, x, y0, y1, z, r, r2 = r, seg = 12, cap = true) { const g = new THREE.CylinderGeometry(r2, r, y1 - y0, seg, 1, !cap), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 6.283 * r, u.getY(i) * (y1 - y0)); return this.geo(k, g, new THREE.Matrix4().setPosition(x, (y0 + y1) / 2, z)); }
  // 두 점을 잇는 막대
  rod(k, a, b, r = .03, seg = 6) { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), d = B.clone().sub(A), l = d.length(), g = new THREE.CylinderGeometry(r, r, l, seg, 1, true), m = new THREE.Matrix4().compose(A.add(B).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); return this.geo(k, g, m); }
  // 위에서 본 다각형 기둥 (xz, 위에서 볼 때 바깥이 오른쪽이 되도록 자동 정렬), smooth 면은 둥글게
  poly(k, pts, y0, y1, top, topY = y1, skip) { // skip(p, q): 벽을 비울 변
    let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a > 0) pts = pts.slice().reverse(); let s = 0;
    pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!skip || !skip(p, q)) this.quad(k, [p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]], [s, y0, s + l, y0, s + l, y1, s, y1]); s += l; });
    if (top) { const g = this.part(top), i0 = g.P.length / 3, f = THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []); N.set(0, 1, 0).transformDirection(this.m); for (const p of pts) { V.set(p[0], topY, p[1]).applyMatrix4(this.m); g.P.push(V.x, V.y, V.z); g.N.push(N.x, N.y, N.z); g.U.push(p[0], p[1]); g.C.push(1, 1, 1); }
      for (const t of f) { const [A, B, C] = t.map(i => pts[i]), w = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); g.I.push(i0 + t[0], i0 + t[w > 0 ? 2 : 1], i0 + t[w > 0 ? 1 : 2]); } } return this;
  }
  // 부딪히는 상자 (현재 위치·회전 반영)
  hit(x0, z0, x1, z1, y0 = -5, y1 = 60) { const c = V.set((x0 + x1) / 2, 0, (z0 + z1) / 2).applyMatrix4(this.m), e = this.m.elements; this.col.push({ x: c.x, z: c.z, hx: Math.abs(x1 - x0) / 2, hz: Math.abs(z1 - z0) / 2, c: e[0], s: e[8], y0: y0 + e[13], y1: y1 + e[13] }); return this; }
  build(group, noShadow = []) {
    for (const k in this.p) { const g = this.p[k]; if (!g.I.length) continue; const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(g.P, 3)); b.setAttribute('normal', new THREE.Float32BufferAttribute(g.N, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(g.U, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(g.C, 3)); b.setIndex(g.P.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(g.I, 1) : new THREE.Uint16BufferAttribute(g.I, 1));
      if (!this.M[k]) throw new Error('재질 없음: ' + k); this.M[k].vertexColors = true; const m = new THREE.Mesh(b, this.M[k]); m.castShadow = !noShadow.includes(k); m.receiveShadow = true; m.name = k; group.add(m); } this.p = {};
  }
}
