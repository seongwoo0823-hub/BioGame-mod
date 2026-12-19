// 바이오 오빗 물리: 배양 접시 가운데 '핵'으로 끌어당기는 중력 + 원끼리 충돌 + 같은 단계 합치기
//   좌표는 접시 가운데가 (0,0). 화면이 가로/세로로 바뀌어도 접시 기준이라 그대로 유지됨
export const LEVELS = 11;
export const R0 = 18, GROW = 1.22;                 // 1단계 반지름 · 단계마다 커지는 비율
export const radiusOf = lv => R0 * Math.pow(GROW, lv - 1);
export const pointsOf = lv => lv * (lv + 1) / 2;   // 새로 생긴 단계의 점수 (삼각수)
// 질량에 따른 발사 속도 배율: 같은 힘으로 쏘면 가벼운 세포는 멀리, 무거운 세포는 조금만 나감
//   질량 = 반지름² · 속도 ∝ 질량^-0.25 (2단계를 1로 맞춤) → 1단계 1.10 · 3단계 0.90 · 5단계 0.74
export const MASS_K = 0.25;
export const launchK = lv => Math.pow(radiusOf(lv) / radiusOf(2), -2 * MASS_K);

export const CFG = {
  R: 330,            // 경계 고리 반지름 (이 밖에 오래 있으면 게임 오버)
  coreR: 28,         // 가운데 핵 (단단한 고리)
  G: 1300, Rg: 220,  // 중력 세기 · 이 거리 안쪽은 세기가 더 커지지 않음
  gp: 0.7,           // 바깥쪽 중력이 줄어드는 정도 (Rg 밖에서 (Rg/d)^gp) — 접시 밖에서도 꽤 세게 휘어 들어옴
  dampIn: 1.6,       // 접시 안 감쇠 (1초당)
  dampOut: 0.75,     // 접시 밖 감쇠 — 빗나간 세포도 멀리 미끄러지지 않고 천천히 휘어 돌아옴
  rest: 0.12,        // 튕김
  fric: 0.02,        // 마찰 (회전으로 바뀌는 몫) — 크면 더미 속 세포가 계속 빙글빙글 돎
  spinDamp: 6,       // 회전 감쇠 (1초당)
  maxSpin: 2.5,      // 회전 속도 상한 (rad/s)
  orbitDamp: 2.2,    // 접시 안에서 핵 둘레를 도는(접선) 움직임 감쇠 → 더미 전체가 돌지 않게
  orbitFree: [70, 260], // 이 속도 사이에서 접선 감쇠가 점점 약해짐 → 날아든 세포는 나선을 그리며 감겨 들어감
  outLimit: 3,       // 경계 밖 허용 시간(초)
  dt: 1 / 120, iters: 4,
  maxBodies: 70,
};

let nid = 1;
export class World {
  constructor() { this.reset(); }
  reset() {
    this.bodies = []; this.events = []; this.t = 0;
    this.score = 0; this.combo = 0; this.lastMerge = -9; this.made = new Array(LEVELS + 1).fill(0); this.births = 0;
    this.over = false; this.danger = 0;
  }
  add(lv, x, y, vx = 0, vy = 0, launched = false) {
    const r = radiusOf(lv);
    const b = { id: nid++, lv, r, m: r * r, x, y, vx, vy, a: (Math.random() - 0.5) * 0.8, w: 0, born: this.t, armed: !launched, out: 0, dead: false, pop: 0 };
    this.bodies.push(b);
    return b;
  }
  // 중력 가속도 (발사 길잡이에서도 씀)
  gravity(x, y) {
    const d = Math.hypot(x, y) || 1, g = CFG.G * Math.pow(CFG.Rg / Math.max(d, CFG.Rg), CFG.gp);
    return [-x / d * g, -y / d * g, d];
  }
  // 감쇠: 접시 안/밖 + 핵 둘레 접선 감쇠 (빠르게 날아드는 세포는 접선 감쇠를 덜 받음)
  drag(o, d, r, h) {
    const C = CFG, inside = d < C.R + r, k = Math.exp(-(inside ? C.dampIn : C.dampOut) * h);
    o.vx *= k; o.vy *= k;
    if (inside && d > 1) {
      const v = Math.hypot(o.vx, o.vy), [v0, v1] = C.orbitFree;
      const f = v <= v0 ? 1 : v >= v1 ? 0.12 : 1 - 0.88 * (v - v0) / (v1 - v0);
      const tx = -o.y / d, ty = o.x / d, vt = o.vx * tx + o.vy * ty, kt = 1 - Math.exp(-C.orbitDamp * f * h);
      o.vx -= vt * tx * kt; o.vy -= vt * ty * kt;
    }
  }
  step(dt) {
    if (this.over) return;
    const B = this.bodies, C = CFG;
    this.t += dt;
    // 1) 힘 · 움직임
    for (const b of B) {
      const [ax, ay, d] = this.gravity(b.x, b.y);
      b.vx += ax * dt; b.vy += ay * dt;
      this.drag(b, d, b.r, dt); b.w *= Math.exp(-C.spinDamp * dt);
      if (b.w > C.maxSpin) b.w = C.maxSpin; else if (b.w < -C.maxSpin) b.w = -C.maxSpin;
      b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.w * dt;
      if (b.pop > 0) b.pop = Math.max(0, b.pop - dt * 4);
    }
    // 2) 충돌 (여러 번 반복해 쌓인 더미를 안정시킴)
    const merges = [];
    for (let it = 0; it < C.iters; it++) {
      for (const b of B) {   // 핵
        const d = Math.hypot(b.x, b.y) || 0.001, ov = C.coreR + b.r - d;
        if (ov > 0) {
          const nx = b.x / d, ny = b.y / d; b.x += nx * ov; b.y += ny * ov;
          const vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= (1 + C.rest) * vn * nx; b.vy -= (1 + C.rest) * vn * ny; }
        }
      }
      for (let i = 0; i < B.length; i++) {
        const a = B[i]; if (a.dead) continue;
        for (let j = i + 1; j < B.length; j++) {
          const b = B[j]; if (b.dead) continue;
          const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
          if (dx > rr || dx < -rr || dy > rr || dy < -rr) continue;
          const d2 = dx * dx + dy * dy; if (d2 >= rr * rr) continue;
          if (a.lv === b.lv && it === 0) { merges.push([a, b]); continue; }
          const d = Math.sqrt(d2) || 0.001, nx = dx / d, ny = dy / d, ov = rr - d, M = a.m + b.m;
          a.x -= nx * ov * b.m / M; a.y -= ny * ov * b.m / M;
          b.x += nx * ov * a.m / M; b.y += ny * ov * a.m / M;
          const rvx = b.vx - a.vx, rvy = b.vy - a.vy, vn = rvx * nx + rvy * ny;
          if (vn < 0) {
            const jn = -(1 + C.rest) * vn / (1 / a.m + 1 / b.m);
            a.vx -= jn * nx / a.m; a.vy -= jn * ny / a.m; b.vx += jn * nx / b.m; b.vy += jn * ny / b.m;
            // 미끄러지는 몫은 굴러가는 회전으로
            const vt0 = rvx * -ny + rvy * nx, vt = Math.abs(vt0) < 12 ? 0 : vt0;   // 살짝 비비는 건 회전으로 안 바꿈
            a.w += vt * C.fric * b.m / M / a.r * 2.5; b.w += vt * C.fric * a.m / M / b.r * 2.5;
          }
        }
      }
    }
    // 3) 같은 단계 합치기
    for (const [a, b] of merges) {
      if (a.dead || b.dead) continue;
      a.dead = b.dead = true;
      const M = a.m + b.m, x = (a.x * a.m + b.x * b.m) / M, y = (a.y * a.m + b.y * b.m) / M;
      this.combo = this.t - this.lastMerge < 0.7 ? this.combo + 1 : 0; this.lastMerge = this.t;
      const mul = Math.min(3, 1 + 0.5 * this.combo);
      if (a.lv >= LEVELS) {   // 최종 단계 두 개 → 생명 탄생 보너스, 둘 다 사라짐
        const p = Math.round(pointsOf(LEVELS) * 4 * mul); this.score += p; this.births++;
        this.events.push({ type: 'birth', x, y, lv: a.lv, pts: p });
        continue;
      }
      const n = this.add(a.lv + 1, x, y, (a.vx * a.m + b.vx * b.m) / M, (a.vy * a.m + b.vy * b.m) / M);
      n.armed = a.armed || b.armed; n.pop = 1; n.a = (a.a + b.a) / 2;
      const p = Math.round(pointsOf(n.lv) * mul); this.score += p; this.made[n.lv]++;
      this.events.push({ type: 'merge', x, y, lv: n.lv, pts: p, combo: this.combo });
    }
    if (merges.length) this.bodies = B.filter(b => !b.dead);
    // 4) 경계 밖 검사 → 게임 오버
    let danger = 0;
    for (const b of this.bodies) {
      const d = Math.hypot(b.x, b.y);
      if (!b.armed && d < C.R - b.r * 0.5) b.armed = true;   // 한 번이라도 접시 안에 들어온 뒤부터 검사 (빗나간 발사는 봐줌)
      if (b.armed && d > C.R) b.out += dt; else b.out = Math.max(0, b.out - dt * 2);
      danger = Math.max(danger, b.out / C.outLimit);
      if (b.out > C.outLimit) { this.over = true; this.events.push({ type: 'over', x: b.x, y: b.y }); }
    }
    this.danger = danger;
  }
  // 발사한 점이 날아갈 길 (점선 길잡이)
  predict(x, y, vx, vy, n = 10, every = 0.075) {
    const out = [], h = 1 / 120; let t = 0, next = every;
    while (out.length < n && t < 3) {
      const [ax, ay, d] = this.gravity(x, y);
      vx += ax * h; vy += ay * h;
      const o = {x, y, vx, vy}; this.drag(o, d, 0, h); vx = o.vx; vy = o.vy;
      x += vx * h; y += vy * h; t += h;
      if (t >= next) { out.push([x, y]); next += every; }
      if (d < CFG.coreR + 4) break;
    }
    return out;
  }
}
