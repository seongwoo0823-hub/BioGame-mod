// Geometry tools. Everything is authored in "sheet space": the pixels of the reference drawing,
// x from the middle line, y DOWN the sheet, z forward from the ear. commit() turns y up.
export const SOLE = 1348;
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const melt = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * .25; };

// Table of measurements: rows [y, a, b, ...], smooth and monotone between rows. at(column, y)
export function tab(rows) {
  const n = rows.length, c = rows[0].length - 1, y0 = rows[0][0], y1 = rows[n - 1][0], N = Math.ceil(y1 - y0) + 1;
  const out = Array.from({ length: c }, () => new Float32Array(N + 1));
  for (let k = 0; k < c; k++) {
    const s = [], m = [];
    for (let i = 0; i < n - 1; i++) s.push((rows[i + 1][k + 1] - rows[i][k + 1]) / (rows[i + 1][0] - rows[i][0]));
    for (let i = 0; i < n; i++) m.push(i == 0 ? s[0] : i == n - 1 ? s[n - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
    for (let j = 0, i = 0; j <= N; j++) {
      const y = Math.min(y0 + j, y1); while (i < n - 2 && y > rows[i + 1][0]) i++;
      const h = rows[i + 1][0] - rows[i][0], t = (y - rows[i][0]) / h, t2 = t * t, t3 = t2 * t;
      out[k][j] = (2 * t3 - 3 * t2 + 1) * rows[i][k + 1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * rows[i + 1][k + 1] + (t3 - t2) * h * m[i + 1];
    }
  }
  return { y0, y1, at(k, y) { const u = clamp(y - y0, 0, N - .001), i = u | 0, a = out[k]; return a[i] + (a[i + 1] - a[i]) * (u - i); } };
}
export function curve(pts, t) { // Catmull-Rom through points
  const n = pts.length - 1, u = clamp(t) * n, i = Math.min(n - 1, u | 0), f = u - i, p = k => pts[clamp(k, 0, n)];
  const a = p(i - 1), b = p(i), c = p(i + 1), d = p(i + 2);
  return b.map((_, k) => .5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f * f * f));
}
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export function grad(f, p, e = .6) {
  return [(f(p[0] + e, p[1], p[2]) - f(p[0] - e, p[1], p[2])) / (2 * e), (f(p[0], p[1] + e, p[2]) - f(p[0], p[1] - e, p[2])) / (2 * e), (f(p[0], p[1], p[2] + e) - f(p[0], p[1], p[2] - e)) / (2 * e)];
}
export function onto(f, p, lift = 0, times = 4) { // slide a point onto the surface, lift above it
  for (let i = 0; i < times; i++) { const g = grad(f, p), d = f(...p) - lift, l = Math.max(.15, dot(g, g)); let k = -d / l; const s = Math.abs(k) * Math.hypot(...g); if (s > 14) k *= 14 / s; p = add3(p, g, k); }
  return p;
}
export function rayZ(f, dir = 1) { // surface seen from the front (1) or the back (-1)
  return (x, y) => { let z = 170 * dir; for (let i = 0; i < 120; i++) { if (f(x, y, z) <= 0) { let a = z, b = z + 3 * dir; for (let j = 0; j < 9; j++) { const m = (a + b) / 2; f(x, y, m) <= 0 ? a = m : b = m; } return a; } z -= 3 * dir; } return 0; };
}

// Surface nets: turns a signed distance into a smooth mesh.
export function nets(f, lo, hi, h) {
  const n = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[id(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h);
  const C = new Int32Array(V.length).fill(-1), pos = [], nor = [], idx = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], q = new Float32Array(8);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { q[c] = V[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (q[c] < 0) m++; }
    if (!m || m == 8) continue;
    let x = 0, y = 0, z = 0, w = 0;
    for (const [a, b] of E) if (q[a] < 0 != q[b] < 0) { const t = q[a] / (q[a] - q[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); w++; }
    let p = [lo[0] + (i + x / w) * h, lo[1] + (j + y / w) * h, lo[2] + (k + z / w) * h];
    for (let r = 0; r < 2; r++) { const g = grad(f, p, h * .15), l = Math.max(.25, dot(g, g)); let s = -f(...p) / l; const mv = Math.abs(s) * Math.hypot(...g); if (mv > h * .5) s *= h * .5 / mv; p = add3(p, g, s); }
    C[id(i, j, k)] = pos.length / 3; pos.push(...p); nor.push(...unit(grad(f, p, h * .4)));
  }
  const quad = (a, b, c, d) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, k)] < 0;
    if (s != V[id(i + 1, j, k)] < 0) quad(C[id(i, j - 1, k - 1)], C[id(i, j, k - 1)], C[id(i, j, k)], C[id(i, j - 1, k)]);
    if (s != V[id(i, j + 1, k)] < 0) quad(C[id(i - 1, j, k - 1)], C[id(i, j, k - 1)], C[id(i, j, k)], C[id(i - 1, j, k)]);
    if (s != V[id(i, j, k + 1)] < 0) quad(C[id(i - 1, j - 1, k)], C[id(i, j - 1, k)], C[id(i, j, k)], C[id(i - 1, j, k)]);
  }
  return { pos, nor, idx, byNormal: true };
}
// Rings of points joined into a closed skin, capped at both ends.
export function loft(rings, cap = true) {
  const pos = [], idx = [], n = rings[0].length;
  for (const r of rings) for (const p of r) pos.push(...p);
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; idx.push(a, b, b + n, a, b + n, a + n); }
  if (cap) for (const [i, flip] of [[0, 1], [rings.length - 1, 0]]) {
    const c = [0, 0, 0]; for (const p of rings[i]) for (let k = 0; k < 3; k++) c[k] += p[k] / n; const m = pos.length / 3; pos.push(...c);
    for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + (j + 1) % n; flip ? idx.push(m, b, a) : idx.push(m, a, b); }
  }
  return { pos, idx };
}
// A closed profile carried once round something: belts, cuffs, bands. at(angle, [offset, height]) -> point
export function ring(profile, at, n = 48) {
  const R = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; R.push(profile.map(p => at(a, p))); }
  const m = loft([...R, R[0]], false); return m;
}
// Raised convex plate over a surface z(x, y).
export function plate(poly, z, lift, { bevel = .06, dir = 1, sub: ds = 6, dome = 0, base = -2 } = {}) {
  const B = []; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / ds)); for (let k = 0; k < n; k++) B.push([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); });
  const c = [0, 1].map(k => B.reduce((s, p) => s + p[k], 0) / B.length), R = [];
  for (const [s, l] of [[1, base], [1, lift * .6], [1 - bevel, lift], [.75, lift + dome * .5], [.5, lift + dome * .8], [.25, lift + dome]]) R.push(B.map(p => { const x = lerp(c[0], p[0], s), y = lerp(c[1], p[1], s); return [x, y, z(x, y) + l * dir]; }));
  return loft(R);
}
// Band lying on a surface along a path.
export function ribbon(f, path, half, lift, thick = 3, n = 40) {
  const R = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = onto(f, curve(path, t), lift), a = onto(f, curve(path, Math.max(0, t - .02)), lift), b = onto(f, curve(path, Math.min(1, t + .02)), lift);
    const g = unit(grad(f, p)), s = unit(cross(unit(sub(b, a)), g)), top = [], low = [];
    for (let k = 0; k <= 4; k++) { const q = onto(f, add3(p, s, (k / 2 - 1) * half), lift); top.push(add3(q, g, thick)); low.unshift(add3(q, g, -1)); }
    R.push([...top, ...low]);
  }
  return loft(R);
}
// Cloth with two sides. at(u, v) -> point. Returns the outer side, the inner side and the rim.
export function sheet(nu, nv, at, thick) {
  const P = [], N = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(at(i / nu, j / nv));
  const id = (i, j) => j * (nu + 1) + i;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) N.push(unit(cross(sub(P[id(Math.min(nu, i + 1), j)], P[id(Math.max(0, i - 1), j)]), sub(P[id(i, Math.min(nv, j + 1))], P[id(i, Math.max(0, j - 1))]))));
  const O = { pos: [], nor: [], idx: [], uv: [], byNormal: true }, I = { pos: [], nor: [], idx: [], uv: [], byNormal: true }, R = { pos: [], idx: [], nor: [], uv: [], byNormal: true };
  P.forEach((p, k) => { const uv = [(k % (nu + 1)) / nu, ((k / (nu + 1)) | 0) / nv]; O.pos.push(...p); O.nor.push(...N[k]); O.uv.push(...uv); I.pos.push(...add3(p, N[k], -thick)); I.nor.push(...N[k].map(v => -v)); I.uv.push(...uv); });
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = id(i, j), b = id(i + 1, j), c = id(i + 1, j + 1), d = id(i, j + 1); O.idx.push(a, b, c, a, c, d); I.idx.push(a, b, c, a, c, d); }
  const loop = []; for (let i = 0; i < nu; i++) loop.push(id(i, 0)); for (let j = 0; j < nv; j++) loop.push(id(nu, j)); for (let i = nu; i > 0; i--) loop.push(id(i, nv)); for (let j = nv; j > 0; j--) loop.push(id(0, j));
  const mid = P[id(nu >> 1, nv >> 1)];
  loop.forEach((a, k) => { const b = loop[(k + 1) % loop.length], p = P[a], q = P[b], m = R.pos.length / 3; let n = unit(cross(sub(q, p), N[a])); if (dot(n, sub(p, mid)) < 0) n = n.map(v => -v);
    R.pos.push(...p, ...q, ...add3(q, N[b], -thick), ...add3(p, N[a], -thick)); for (let c = 0; c < 4; c++) R.nor.push(...n); R.idx.push(m, m + 1, m + 2, m, m + 2, m + 3); });
  return [O, I, R];
}
export function mirror(m) { const pos = m.pos.slice(), nor = m.nor && m.nor.slice(); for (let i = 0; i < pos.length; i += 3) { pos[i] *= -1; if (nor) nor[i] *= -1; } const idx = m.idx.slice(); for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } return { ...m, pos, nor, idx }; }
export function move(m, fn) { const pos = []; for (let i = 0; i < m.pos.length; i += 3) pos.push(...fn(m.pos[i], m.pos[i + 1], m.pos[i + 2])); return { ...m, pos, nor: null, byNormal: false }; }

export const KIND = { cloth: 0, skin: 1, hair: 2, face: 3, metal: 4, glow: 5, line: 6 };
export class Pile { // collects parts into one skinned geometry
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.uv = []; this.si = []; this.sw = []; this.f = []; }
  add(m, o) {
    const { pos, idx } = m, col = o.color, kind = KIND[o.kind || 'cloth'], tri = idx.length / 3;
    let flip = 0;
    if (!m.byNormal) { let vol = 0; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => pos.slice(idx[t + k] * 3, idx[t + k] * 3 + 3)); vol += dot(a.map((v, i) => v - pos[i]), cross(sub(b, pos.slice(0, 3)), sub(c, pos.slice(0, 3)))); } flip = vol < 0; }
    const F = new Float32Array(tri * 3), order = new Uint32Array(idx.length);
    for (let t = 0; t < tri; t++) {
      let a = idx[t * 3], b = idx[t * 3 + 1], c = idx[t * 3 + 2]; if (flip) [b, c] = [c, b];
      let g = cross([pos[b * 3] - pos[a * 3], pos[b * 3 + 1] - pos[a * 3 + 1], pos[b * 3 + 2] - pos[a * 3 + 2]], [pos[c * 3] - pos[a * 3], pos[c * 3 + 1] - pos[a * 3 + 1], pos[c * 3 + 2] - pos[a * 3 + 2]]);
      if (m.byNormal && dot(g, [m.nor[a * 3] + m.nor[b * 3] + m.nor[c * 3], m.nor[a * 3 + 1] + m.nor[b * 3 + 1] + m.nor[c * 3 + 1], m.nor[a * 3 + 2] + m.nor[b * 3 + 2] + m.nor[c * 3 + 2]]) < 0) { [b, c] = [c, b]; g = g.map(v => -v); }
      order.set([a, b, c], t * 3); F.set(g, t * 3);
    }
    let near; // creased normals
    if (!m.nor) { near = new Map(); const key = i => `${Math.round(pos[i * 3] * 50)},${Math.round(pos[i * 3 + 1] * 50)},${Math.round(pos[i * 3 + 2] * 50)}`; this._k = Array.from({ length: pos.length / 3 }, (_, i) => key(i)); order.forEach((v, i) => { const k = this._k[v], l = near.get(k); l ? l.push((i / 3) | 0) : near.set(k, [(i / 3) | 0]); }); }
    const cos = Math.cos((o.crease ?? 45) * Math.PI / 180), seen = new Map();
    for (let t = 0; t < tri; t++) {
      const g = [F[t * 3], F[t * 3 + 1], F[t * 3 + 2]], gl = Math.hypot(...g); if (gl < 1e-9) continue;
      const lay = o.front ? (g[2] >= 0 ? o.front : o.back) : o.layer, side = o.front ? (g[2] >= 0 ? 0 : 1) : 0;
      for (const k of [0, 2, 1]) {
        const v = order[t * 3 + k], hk = m.nor ? v * 2 + side : -1; if (hk >= 0 && seen.has(hk)) { this.f.push(seen.get(hk)); continue; }
        const x = pos[v * 3], y = pos[v * 3 + 1], z = pos[v * 3 + 2]; let n;
        if (m.nor) n = [m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]];
        else { n = [0, 0, 0]; for (const u of near.get(this._k[v])) { const h = [F[u * 3], F[u * 3 + 1], F[u * 3 + 2]], l = Math.hypot(...h); if (l > 0 && dot(h, g) >= cos * l * gl) n = add3(n, h); } n = unit(n); }
        const i = this.p.length / 3; this.p.push(x, SOLE - y, z); this.n.push(n[0], -n[1], n[2]);
        const c = typeof col == 'function' ? col(x, y, z, side, n) : col; this.c.push(c[0] / 255, c[1] / 255, c[2] / 255);
        const op = typeof o.open == 'function' ? o.open(x, y, z, n) : o.open ?? .5; this.a.push(kind, op, m.sway ? m.sway[v] : 0);
        if (lay) { const q = lay.uv(o.useUV ? m.uv[v * 2] : x, o.useUV ? m.uv[v * 2 + 1] : y); this.uv.push(q[0], q[1]); } else this.uv.push(-9, -9);
        const w = o.w(x, y, z).filter(e => e[1] > .004).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((s, e) => s + e[1], 0);
        for (let j = 0; j < 4; j++) { this.si.push(w[j] ? w[j][0] : 0); this.sw.push(w[j] ? w[j][1] / s : 0); }
        if (hk >= 0) seen.set(hk, i); this.f.push(i);
      }
    }
    return this;
  }
  build(THREE) {
    const g = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), N = this.p.length / 3, m = new Map(), o = new Float32Array(N * 3), K = [];
    for (let i = 0; i < N; i++) { const k = `${Math.round(this.p[i * 3] * 20)},${Math.round(this.p[i * 3 + 1] * 20)},${Math.round(this.p[i * 3 + 2] * 20)}`; K.push(k); let s = m.get(k); if (!s) m.set(k, s = [0, 0, 0]); for (let j = 0; j < 3; j++) s[j] += this.n[i * 3 + j]; }
    for (let i = 0; i < N; i++) { const s = m.get(K[i]), l = Math.hypot(...s); o.set(l > .1 ? s.map(v => v / l) : this.n.slice(i * 3, i * 3 + 3), i * 3); } // one normal per place, so the outline never tears
    g.setAttribute('position', F(this.p, 3)); g.setAttribute('normal', F(this.n, 3)); g.setAttribute('ink', new THREE.BufferAttribute(o, 3)); g.setAttribute('paint', F(this.c, 3)); g.setAttribute('kind', F(this.a, 3)); g.setAttribute('uv', F(this.uv, 2));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(this.si), 4)); g.setAttribute('skinWeight', F(this.sw, 4)); g.setIndex(this.f); return g;
  }
}
