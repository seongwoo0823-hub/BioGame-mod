// 생물의 번제 — 아이템 그림을 입체로: 16칸 도안(원·선·네모·점)을 높이 지형으로 바꿔 빛을 비춘 뒤 2배 도트로 굽는다
(function () {
  'use strict';
  const CR = window.CR, rgb = CR.rgb, S = 6, K = 2;     // 한 칸 = 6칸 표본 → 2×2 도트
  class Relief {
    constructor(w, h) { this.w = w; this.h = h; this.W = w * S; this.H = h * S; const n = this.W * this.H; this.z = new Float32Array(n).fill(-1); this.r = new Uint8Array(n * 3); this.fl = new Uint8Array(n); this.dirty = false;
      const g = this; this.c = new Proxy({}, { set(_, i, v) { if (v == null) g.erase(i % w, Math.floor(i / w)); return true; }, get(_, i) { return g.get(i % w, Math.floor(i / w)); } }); }
    erase(x, y) { for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) this.z[(y * S + j) * this.W + x * S + i] = -1; }
    get(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.z[(y * S + S / 2) * this.W + x * S + S / 2] >= 0 ? '#808080' : null; }
    // 모양 하나: f(x,y) → 높이(칸) 또는 -1. 나중에 그린 것이 위에 얹힘
    prim(x0, y0, x1, y1, col, f) {
      if (!col) return; if (this.dirty) this.dome(); const c = rgb(col), W = this.W; let base = 0, n = 0;
      x0 = Math.max(0, Math.floor(x0 * S)); y0 = Math.max(0, Math.floor(y0 * S)); x1 = Math.min(W, Math.ceil(x1 * S)); y1 = Math.min(this.H, Math.ceil(y1 * S));
      const pts = []; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { const h = f((x + .5) / S, (y + .5) / S); if (h >= 0) { const i = y * W + x; pts.push(i, h); if (this.z[i] >= 0) { base += this.z[i]; n++; } } }
      base = n > pts.length * .2 ? base / n * .72 : 0;
      for (let k = 0; k < pts.length; k += 2) { const i = pts[k], h = base + pts[k + 1]; this.z[i] = n ? Math.max(h, Math.min(this.z[i], h + .12)) : h; this.r[i * 3] = c[0]; this.r[i * 3 + 1] = c[1]; this.r[i * 3 + 2] = c[2]; }
    }
    // 점·가는 줄로 채운 면: 한 칸씩 솟지 않고, 모인 모양 전체가 매끈하게 부풀도록 표시만 해 둠
    fill(x, y, w, h, col) {
      if (!col) return; const c = rgb(col), W = this.W, x1 = Math.min(W, (x + w) * S), y1 = Math.min(this.H, (y + h) * S);
      for (let b = Math.max(0, y * S); b < y1; b++) for (let a = Math.max(0, x * S); a < x1; a++) { const i = b * W + a; if (this.z[i] < 0) { this.z[i] = .01; this.fl[i] = 1; this.dirty = true; } this.r[i * 3] = c[0]; this.r[i * 3 + 1] = c[1]; this.r[i * 3 + 2] = c[2]; }
    }
    dome() {
      const W = this.W, H = this.H, z = this.z, d = new Float32Array(W * H), D2 = 1.414, R = 2.4 * S; this.dirty = false;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (z[i] < 0) continue; const g = (a, b) => a < 0 || b < 0 || a >= W ? 0 : d[b * W + a]; d[i] = Math.min(g(x - 1, y) + 1, g(x, y - 1) + 1, g(x - 1, y - 1) + D2, g(x + 1, y - 1) + D2); }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (z[i] < 0) continue; const g = (a, b) => a < 0 || b >= H || a >= W ? 0 : d[b * W + a]; d[i] = Math.min(d[i], g(x + 1, y) + 1, g(x, y + 1) + 1, g(x + 1, y + 1) + D2, g(x - 1, y + 1) + D2); }
      let h = new Float32Array(W * H).fill(-1); for (let i = 0; i < h.length; i++) if (z[i] >= 0) { const q = 1 - Math.min(1, d[i] / R); h[i] = .1 + 1.7 * Math.sqrt(1 - q * q); }
      for (let p = 0; p < 2; p++) { const o = h.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (h[i] < 0) continue; let t = 0, n = 0; for (let b = -3; b <= 3; b += 1) for (let a = -3; a <= 3; a += 1) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= W || v >= H) continue; const q = h[v * W + u]; if (q >= 0) { t += q; n++; } } o[i] = t / n; } h = o; }
      for (let i = 0; i < h.length; i++) if (this.fl[i]) z[i] = h[i];
    }
    set(x, y, col) { this.fill(Math.floor(x), Math.floor(y), 1, 1, col); }
    blob(cx, cy, rx, ry, col, flat) { const m = Math.min(rx, ry); this.prim(cx - rx, cy - ry, cx + rx, cy + ry, col, (a, b) => { const d = Math.pow((a - cx) / rx, 2) + Math.pow((b - cy) / ry, 2); return d > 1 ? -1 : (flat ? .25 : m * .85) * Math.sqrt(1 - d); }); }
    disc(cx, cy, r, col) { cx = Math.floor(cx) + .5; cy = Math.floor(cy) + .5; this.blob(cx, cy, r + .55, r + .55, col); }
    rect(x, y, w, h, col) { x = Math.floor(x); y = Math.floor(y); if (w === 1 || h === 1) return this.fill(x, y, w, h, col); const m = Math.min(w, h); this.prim(x, y, x + w, y + h, col, (a, b) => { const e = Math.min(a - x, b - y, x + w - a, y + h - b), q = Math.min(1, e / Math.min(.9, m / 2)); return .35 + Math.min(1.5, m * .32) * Math.sqrt(1 - (1 - q) * (1 - q)); }); }
    line(x0, y0, x1, y1, col, th) {
      const r = (th || 1) * .5 + .12, X0 = Math.round(x0) + .5, Y0 = Math.round(y0) + .5, dx = Math.round(x1) + .5 - X0, dy = Math.round(y1) + .5 - Y0, L = dx * dx + dy * dy || 1;
      this.prim(Math.min(X0, X0 + dx) - r, Math.min(Y0, Y0 + dy) - r, Math.max(X0, X0 + dx) + r, Math.max(Y0, Y0 + dy) + r, col, (a, b) => { const t = Math.max(0, Math.min(1, ((a - X0) * dx + (b - Y0) * dy) / L)), d = Math.hypot(a - X0 - dx * t, b - Y0 - dy * t) / r; return d > 1 ? -1 : .15 + r * 1.1 * Math.sqrt(1 - d * d); });
    }
    // 물방울: 위가 뾰족하고 아래가 둥근 한 덩어리
    tear(col) {
      const cx = 8, cy = 9.6, R = 4.6; this.prim(3, 1, 13, 15, col, (a, b) => { const y = b < cy ? (cy - b) / 8.2 : 0; if (y > 1) return -1; const w = b < cy ? R * Math.pow(1 - y, .8) * (1 + y * .35) : Math.sqrt(Math.max(0, R * R - (b - cy) * (b - cy))); const q = Math.abs(a - cx) / (w || .01); return q > 1 ? -1 : w * .8 * Math.sqrt(1 - q * q); });
      this.blob(6.2, 9.6, .75, 1.5, CR.shade(col, .75));
    }
    outline() { return this; } volume() { return this; }
    toCanvas() {
      if (this.dirty) this.dome();
      const W = this.W, H = this.H, z = this.z, w = this.w * K, h = this.h * K, q = S / K, out = new Float32Array(w * h * 4), at = (x, y) => x < 0 || y < 0 || x >= W || y >= H ? -.2 : Math.max(-.2, z[y * W + x]);
      const L = [-.46, -.60, .66], Hv = [-.25, -.33, .91];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (z[i] < 0) continue; const e = 2, gx = (at(x - e, y) - at(x + e, y)) * S / (2 * e), gy = (at(x, y - e) - at(x, y + e)) * S / (2 * e), n = Math.hypot(gx, gy, 1.15), nx = gx / n, ny = gy / n, nz = 1.15 / n;
        let s = 1; for (let t = 1; t < 7; t++) { const d = at(Math.round(x + L[0] * t * 3), Math.round(y + L[1] * t * 3)) - z[i] - t * 3 * L[2] / S; if (d > .05) { s = .45; break; } }
        const df = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]) * s, sp = Math.pow(Math.max(0, nx * Hv[0] + ny * Hv[1] + nz * Hv[2]), 26) * s, k = .30 + df * .98, bl = Math.max(0, nx * .5 + ny * .6) * .10, o = (Math.floor(y / q) * w + Math.floor(x / q)) * 4;
        out[o] += this.r[i * 3] * k + sp * 120 + bl * 90; out[o + 1] += this.r[i * 3 + 1] * k + sp * 115 + bl * 70; out[o + 2] += this.r[i * 3 + 2] * (k + .03) + sp * 105 + bl * 120; out[o + 3]++;
      }
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.k = K; const c = cv.getContext('2d'), im = c.createImageData(w, h), D = im.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && out[(y * w + x) * 4 + 3] >= q * q * .45;
      const st = v => Math.max(0, Math.min(255, Math.round(v / 17) * 17));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const o = (y * w + x) * 4;
        if (on(x, y)) { const n = out[o + 3]; D[o] = st(out[o] / n); D[o + 1] = st(out[o + 1] / n); D[o + 2] = st(out[o + 2] / n); D[o + 3] = 255; }
        else for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (on(x + a, y + b)) { const p = ((y + b) * w + x + a) * 4, n = out[p + 3]; D[o] = out[p] / n * .16 + 10; D[o + 1] = out[p + 1] / n * .14 + 4; D[o + 2] = out[p + 2] / n * .18 + 14; D[o + 3] = 255; break; } }
      c.putImageData(im, 0, 0); return cv;
    }
  }
  CR.Relief = Relief;
})();
