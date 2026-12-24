/* 비커 감자 탈출기 · 물리 (화면과 상관없는 순수 계산)
 * 몸(비커+사람)과 집게 끝, 두 덩어리를 '모터'로 이어 둠.
 * 집게 끝이 벽에 막히면 모터 힘이 거꾸로 몸을 밀어 올림. 단위: m, 초 */
export const H = 1 / 240;
export const C = {
  g: 11, mt: .1, fmax: 62, gain: 26, vmax: 8.2, air: .06,
  sx: 0, sy: .92,                      // 어깨(집게 회전 중심)
  rmin: .34, rmax: 1.32,
  biteT: 1.6, biteCd: 2.4, biteR: .16, biteF: 95,
};
// 몸 충돌 원 [x, y, r] : 비커 아래·위, 상체, 머리
export const BODY = [[-.2, .165, .165], [.2, .165, .165], [0, .15, .15], [-.23, .52, .135], [.23, .52, .135], [0, .9, .2], [0, 1.24, .17]];
// 집게 갈고리 [자루 방향, 아래 방향, r] : 모서리가 안쪽 빈 곳에 끼면 걸림
export const HOOK = [[-.055, -.075, .03], [-.005, -.07, .032], [.045, -.038, .032], [.062, .015, .03], [.052, .066, .026]];
export const MAT = {
  wood: {mu: 1.5, bm: .55}, book: {mu: 1.6, bm: .6}, metal: {mu: 1.15, bm: .4}, glass: {mu: .42, bm: .12},
  rubber: {mu: 2, bm: .9}, plastic: {mu: 1.1, bm: .4}, sponge: {mu: 1.4, bm: .7, rest: .75},
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export class World {
  constructor(shapes, fields = []) {
    this.open = new Set(); this.fields = fields;
    this.shapes = shapes.map(s => {
      let a = 0; const p = s.poly;
      for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; }
      const pts = a < 0 ? p.slice().reverse() : p, e = [];
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      pts.forEach((u, i) => {
        const w = pts[(i + 1) % pts.length], dx = w[0] - u[0], dy = w[1] - u[1], l = Math.hypot(dx, dy) || 1e-9;
        e.push([u[0], u[1], dx / l, dy / l, l]);
        x0 = Math.min(x0, u[0]); x1 = Math.max(x1, u[0]); y0 = Math.min(y0, u[1]); y1 = Math.max(y1, u[1]);
      });
      return {e, x0, y0, x1, y1, m: MAT[s.mat] || MAT.wood, mat: s.mat, id: s.id, gate: s.gate};
    });
  }
  // 원과 도형의 겹침: cb(nx, ny, 겹친 깊이, 도형)
  hit(x, y, r, cb) {
    for (const s of this.shapes) {
      if (x + r < s.x0 || x - r > s.x1 || y + r < s.y0 || y - r > s.y1 || s.gate && !this.open.has(s.gate)) continue;
      let best = 1e9, bx = 0, by = 0, nx = 0, ny = 0, inside = false;
      for (const [ax, ay, dx, dy, l] of s.e) {
        const t = clamp((x - ax) * dx + (y - ay) * dy, 0, l), px = ax + dx * t, py = ay + dy * t, d = (x - px) ** 2 + (y - py) ** 2;
        if (d < best) { best = d; bx = px; by = py; nx = dy; ny = -dx; }
      }
      // 안쪽 판정 (홀짝)
      for (const [ax, ay, dx, dy, l] of s.e) { const cy = ay + dy * l; if ((ay > y) !== (cy > y) && x < ax + dx * l * (y - ay) / (cy - ay)) inside = !inside; }
      const d = Math.sqrt(best);
      if (inside) cb(nx, ny, r + d, s);
      else if (d < r) { if (d > 1e-6) cb((x - bx) / d, (y - by) / d, r - d, s); else cb(nx, ny, r, s); }
    }
  }
}

export class Sim {
  constructor(world, x = 0, y = .02) {
    this.w = world;
    this.x = x; this.y = y; this.vx = 0; this.vy = 0;
    this.aim = [.7, .35];                                   // 어깨에서 집게 끝까지 원하는 위치
    this.tx = x + .7; this.ty = y + C.sy + .35; this.tvx = 0; this.tvy = 0;
    this.roll = 1;                                          // 1 오른쪽, -1 왼쪽 (갈고리는 늘 아래로 굽음)
    this.bite = 0; this.cd = 0; this.bx = 0; this.by = 0; this.wantBite = false;
    this.ground = 0; this.tipOn = 0; this.ev = []; this.quiet = false;
    this.gn = [0, 1];
  }
  save() { const o = {}; for (const k of ['x', 'y', 'vx', 'vy', 'tx', 'ty', 'tvx', 'tvy', 'roll', 'bite', 'cd', 'bx', 'by', 'wantBite', 'ground', 'tipOn']) o[k] = this[k]; o.aim = this.aim.slice(); return o; }
  load(o) { Object.assign(this, o); this.aim = o.aim.slice(); this.ev.length = 0; }
  setAim(dx, dy) { const l = Math.hypot(dx, dy) || 1e-6, r = clamp(l, C.rmin, C.rmax); this.aim[0] = dx / l * r; this.aim[1] = dy / l * r; }
  hookPts() {
    const rx = this.tx - this.x - C.sx, ry = this.ty - this.y - C.sy, l = Math.hypot(rx, ry) || 1e-6, ux = rx / l, uy = ry / l, k = this.roll;
    return HOOK.map(([a, b, r]) => [ux * a + uy * b * k, uy * a - ux * b * k, r]);
  }
  tryBite() {
    if (this.bite > 0 || this.cd > 0) return false;
    let ok = false;
    for (const [ox, oy, r] of this.hookPts()) this.w.hit(this.tx + ox, this.ty + oy, r + C.biteR * .5, () => { ok = true; });
    if (ok) { this.bite = C.biteT; this.bx = this.tx; this.by = this.ty; if (!this.quiet) this.ev.push(['bite']); }
    return ok;
  }
  release() { if (this.bite > 0) { this.cd = C.biteCd * (1 - this.bite / C.biteT * .6); this.bite = 0; if (!this.quiet) this.ev.push(['unbite']); } }
  step() {
    const h = H, w = this.w;
    if (this.cd > 0) this.cd -= h;
    if (this.wantBite) this.tryBite(); else if (this.bite > 0) this.release();
    if (this.bite > 0) { this.bite -= h; if (this.bite <= 0) { this.bite = 1e-9; this.release(); this.wantBite = false; } }
    this.vy -= C.g * h;
    for (const f of w.fields) if (w.open.has(f.gate) && this.x > f.x && this.x < f.x + f.w && this.y > f.y && this.y < f.y + f.h && this.vy < f.vmax) this.vy += f.ay * h;
    const dr = 1 - C.air * h; this.vx *= dr; this.vy *= dr;
    const pin = this.bite > 0, im = 1, it = pin ? 0 : 1 / C.mt;
    if (pin) { this.tvx = this.tvy = 0; }
    // 갈고리 방향: 조준이 반대쪽으로 넘어가면 자루를 축으로 돌아감
    const want = Math.abs(this.aim[0]) < .06 ? Math.sign(this.roll) : Math.sign(this.aim[0]);
    if (!pin) this.roll = clamp(this.roll + want * h * 9, -1, 1);
    // 접촉 모으기
    const cs = [];
    for (const [ox, oy, r] of BODY) w.hit(this.x + ox, this.y + oy, r, (nx, ny, p, s) => cs.push([0, nx, ny, p, s.m.bm, 0, 0, s.m.rest || 0, s]));
    if (!pin) for (const [ox, oy, r] of this.hookPts()) w.hit(this.tx + ox, this.ty + oy, r, (nx, ny, p, s) => cs.push([1, nx, ny, p, s.m.mu, 0, 0, 0, s]));
    let sp = 0;
    for (const c of cs) {
      const vn = c[0] ? this.tvx * c[1] + this.tvy * c[2] : this.vx * c[1] + this.vy * c[2];
      c[9] = c[7] && vn < -1.5 ? -vn * c[7] : 0;
      if (!this.quiet) { if (vn < -1.2 && (c[0] ? !this.tipOn : !this.ground)) { if (-vn > sp) { sp = -vn; this.ev.push([c[0] ? 'tip' : 'land', -vn, c[8].mat]); } } }
    }
    // 모터
    const ex = this.aim[0] - (this.tx - this.x - C.sx), ey = this.aim[1] - (this.ty - this.y - C.sy);
    let mvx = ex * C.gain, mvy = ey * C.gain; const ml = Math.hypot(mvx, mvy); if (ml > C.vmax) { mvx *= C.vmax / ml; mvy *= C.vmax / ml; }
    const meff = 1 / (im + it), cap = (pin ? C.biteF : C.fmax) * h; let jx = 0, jy = 0;
    for (let k = 0; k < 12; k++) {
      let dx = (mvx - (this.tvx - this.vx)) * meff, dy = (mvy - (this.tvy - this.vy)) * meff;
      let nx = jx + dx, ny = jy + dy; const l = Math.hypot(nx, ny); if (l > cap) { nx *= cap / l; ny *= cap / l; }
      dx = nx - jx; dy = ny - jy; jx = nx; jy = ny;
      this.tvx += dx * it; this.tvy += dy * it; this.vx -= dx * im; this.vy -= dy * im;
      for (const c of cs) {
        const tip = c[0], i = tip ? it : im; let vx = tip ? this.tvx : this.vx, vy = tip ? this.tvy : this.vy;
        const vn = vx * c[1] + vy * c[2]; let d = (c[9] - vn) / i, o = c[5]; c[5] = Math.max(0, o + d); d = c[5] - o;
        vx += c[1] * d * i; vy += c[2] * d * i;
        const tx = -c[2], ty = c[1], vt = vx * tx + vy * ty; let f = -vt / i; o = c[6]; c[6] = clamp(o + f, -c[4] * c[5], c[4] * c[5]); f = c[6] - o;
        vx += tx * f * i; vy += ty * f * i;
        if (tip) { this.tvx = vx; this.tvy = vy; } else { this.vx = vx; this.vy = vy; }
      }
    }
    this.x += this.vx * h; this.y += this.vy * h; this.tx += this.tvx * h; this.ty += this.tvy * h;
    // 겹침 밀어내기
    let g = 0, t = 0; const acc = [[0, 0], [0, 0]];
    for (const c of cs) {
      const p = Math.min(.03, Math.max(0, c[3] - .002) * .35), a = acc[c[0]], done = a[0] * c[1] + a[1] * c[2];
      if (p > done) { a[0] += c[1] * (p - done); a[1] += c[2] * (p - done); }
      if (c[0]) t = 1; else if (c[2] > .45) { g = 1; this.gn[0] = c[1]; this.gn[1] = c[2]; }
    }
    this.x += acc[0][0]; this.y += acc[0][1]; this.tx += acc[1][0]; this.ty += acc[1][1];
    if (pin) { this.tx = this.bx; this.ty = this.by; }
    this.ground = g; this.tipOn = t;
    // 너무 멀어지면 놓침
    const rx = this.tx - this.x - C.sx, ry = this.ty - this.y - C.sy, l = Math.hypot(rx, ry), mx = C.rmax + .12;
    if (l > mx) { const k = (l - mx) / l; if (pin) { this.x += rx * k; this.y += ry * k; const vn = (this.vx * rx + this.vy * ry) / l; if (vn < 0) { this.vx -= vn * rx / l; this.vy -= vn * ry / l; } } else { this.tx -= rx * k; this.ty -= ry * k; } }
  }
}
