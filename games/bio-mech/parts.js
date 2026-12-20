/* 바이오 메카 아레나 · 파츠 데이터 + 도트 그림
 * 모든 파츠는 작은 도트 그림을 코드로 그려서(외곽선·명암 포함) 캐시해 두고, 조립할 때 겹쳐 그립니다.
 * 슬롯: core(몸통) head(머리) arm(팔: 왼팔·오른팔) legs(다리) back(등 장비) mod(부품) paint(염색)
 */
(function () {
  'use strict';
  const BM = window.BM = window.BM || {};

  // ---------------------------------------------------------------- 색
  const h2r = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
  const r2h = (r, g, b) => '#' + [r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  function mix(a, b, t) { const A = h2r(a), B = h2r(b); return r2h(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t); }
  function shade(h, k) { return k >= 0 ? mix(h, '#fffdf4', k) : mix(h, '#5a2f6a', -k); }
  function pack(h) { const c = h2r(h); return ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; }
  const PALC = new Map();
  function pal(h) {
    let p = PALC.get(h); if (p) return p;
    p = {o: pack(mix(h, '#4a2350', .68)), d: pack(shade(h, -.24)), b: pack(h), l: pack(shade(h, .3)), h: pack(shade(h, .72)), hex: h};
    PALC.set(h, p); return p;
  }
  BM.mix = mix; BM.shade = shade; BM.pal = pal; BM.pack = pack;

  // ---------------------------------------------------------------- 도트 화가
  class Pt {
    constructor(w, h, ox, oy) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.d = new Uint32Array(w * h); }
    px(x, y, c) { x = Math.floor(x + this.ox); y = Math.floor(y + this.oy); if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return; this.d[y * this.w + x] = c; }
    // inside(x, y): 픽셀 가운데 좌표로 안/밖 판정. 바깥 한 칸에 외곽선, 안쪽은 왼쪽 위 빛 기준 4단 명암
    shape(x0, y0, x1, y1, inside, p, o) {
      o = o || {};
      const lx = o.lx != null ? o.lx : -.55, ly = o.ly != null ? o.ly : -.8;
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(1, (x1 - x0) / 2), hh = Math.max(1, (y1 - y0) / 2);
      const X0 = Math.floor(x0) - 1, X1 = Math.ceil(x1) + 1, Y0 = Math.floor(y0) - 1, Y1 = Math.ceil(y1) + 1;
      const IN = (x, y) => inside(x + .5, y + .5);
      if (!o.noOut) for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        if (IN(x, y)) continue;
        if (IN(x + 1, y) || IN(x - 1, y) || IN(x, y + 1) || IN(x, y - 1)) this.px(x, y, p.o);
      }
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        if (!IN(x, y)) continue;
        if (o.flat) { this.px(x, y, o.flat === 'l' ? p.l : o.flat === 'd' ? p.d : p.b); continue; }
        const nx = (x + .5 - cx) / hw, ny = (y + .5 - cy) / hh;
        const edge = !IN(x + 1, y) || !IN(x - 1, y) || !IN(x, y + 1) || !IN(x, y - 1);
        const t = nx * lx + ny * ly;
        let c = t > .78 ? p.h : t > .18 ? p.l : t > -.5 ? p.b : p.d;
        if (edge && t < -.1) c = p.d;
        this.px(x, y, c);
      }
    }
    blob(cx, cy, rx, ry, p, o) { this.shape(cx - rx, cy - ry, cx + rx, cy + ry, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1, p, o); }
    box(x, y, w, h, p, o) {
      const r = (o && o.r) || 0;
      this.shape(x, y, x + w, y + h, (px, py) => {
        if (px < x || px > x + w || py < y || py > y + h) return false;
        if (!r) return true;
        const qx = Math.min(px - x, x + w - px), qy = Math.min(py - y, y + h - py);
        return !(qx < r && qy < r && (r - qx) ** 2 + (r - qy) ** 2 > r * r);
      }, p, o);
    }
    seg(x1, y1, x2, y2, th, p, o) {
      const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1, R = th / 2;
      this.shape(Math.min(x1, x2) - R, Math.min(y1, y2) - R, Math.max(x1, x2) + R, Math.max(y1, y2) + R, (x, y) => {
        let t = ((x - x1) * dx + (y - y1) * dy) / L2; t = Math.max(0, Math.min(1, t));
        const ex = x1 + dx * t - x, ey = y1 + dy * t - y; return ex * ex + ey * ey <= R * R;
      }, p, o);
    }
    poly(pts, p, o) {
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      pts.forEach(q => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      this.shape(x0, y0, x1, y1, (x, y) => {
        let c = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const a = pts[i], b = pts[j];
          if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
        }
        return c;
      }, p, o);
    }
    line(x1, y1, x2, y2, c) {
      const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1);
      for (let i = 0; i <= n; i++) this.px(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n, c);
    }
    canvas() {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      const g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
      new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return c;
    }
  }
  BM.Pt = Pt;

  // ---------------------------------------------------------------- 파츠 정의
  // 각 draw(P, k): k.M = 염색 주색 팔레트, k.A = 보조색, k.p(hex) = 팔레트, k.mx(hex,t) = 주색과 섞은 팔레트, k.f = 프레임(0~7), k.mv = 움직이는 중
  const P_ = [];
  const add = (slot, list) => list.forEach(d => { d.slot = slot; P_.push(d); });
  const TAU = Math.PI * 2;

  // ---- 몸통 (엉덩이 = 원점, 위로 h)
  add('core', [
    {id: 'membrane', name: '기본 세포막', price: 0, hp: 120, armor: 0, gen: 10, w: 20, h: 18, sw: 7,
      desc: '가볍고 무난한 시작 몸통', bio: '인지질 이중층으로 된 세포막은 안과 밖을 나누는 경계예요.',
      draw(P, k) {
        P.blob(0, -9, 10, 9.5, k.M);
        P.blob(-1, -10, 5.5, 5, k.mx('#ffffff', .3), {noOut: 1});
        P.blob(3, -10, 2.2, 2.2, k.A);
        [[-5, -5], [-2, -14], [5, -4], [-6, -11], [1, -3]].forEach(q => P.px(q[0], q[1], k.A.l));
        P.box(-9, -5, 18, 1.5, k.mx('#20103a', .45), {noOut: 1, flat: 'b'});
      }},
    {id: 'chitin', name: '키틴 외골격', price: 600, hp: 150, armor: 4, gen: 9, w: 30, h: 19, sw: 8,
      desc: '마디로 나뉜 단단한 껍데기 · 장갑 +4', bio: '곤충과 갑각류의 겉껍질은 다당류인 키틴으로 되어 있어요.',
      draw(P, k) {
        const C = k.mx('#8a5a2b', .55);
        P.box(-7, -7, 14, 6.5, C, {r: 2}); P.box(-9, -13.5, 18, 6.5, C, {r: 2}); P.box(-8, -19.5, 16, 6.5, C, {r: 2});
        P.line(-6, -13, 6, -13, k.A.d); P.line(-6, -7, 6, -7, k.A.d);
        P.blob(3, -16, 2, 1.6, k.A);
      }},
    {id: 'cellwall', name: '셀룰로오스 세포벽', price: 450, hp: 170, armor: 3, gen: 8, w: 32, h: 17, sw: 8, kbRes: .5,
      desc: '네모난 식물 세포 · 밀려나기 50% 감소', bio: '식물 세포는 세포막 바깥에 셀룰로오스로 된 단단한 세포벽이 있어요.',
      draw(P, k) {
        P.box(-9, -17, 18, 17, k.p(mix('#6fa83f', k.M.hex, .25)), {r: 1});
        P.box(-7, -15, 14, 13, k.M, {noOut: 1});
        const G = k.p('#3fae4a');
        P.blob(-3, -11, 2.6, 1.5, G); P.blob(3, -6, 2.6, 1.5, G); P.blob(2.5, -12, 2, 1.3, G);
        P.blob(-3, -5, 2.4, 2.4, k.A);
      }},
    {id: 'mito', name: '미토콘드리아 장갑', price: 700, hp: 135, armor: 1, gen: 18, w: 24, h: 15, sw: 8,
      desc: 'ATP 생산 ×1.8 · 무기를 더 자주 쏠 수 있어요', bio: '미토콘드리아는 세포 호흡으로 ATP를 만드는 발전소예요.',
      draw(P, k) {
        const C = k.mx('#e0783a', .5);
        P.blob(0, -8, 11, 7.5, C);
        P.blob(0, -8, 8.3, 4.8, k.p(shade(C.hex, .2)), {noOut: 1});
        for (let x = -7; x <= 7; x++) P.px(x, -8 + ((x + 9) % 4 < 2 ? -2 : 2), C.d);
        P.blob(5, -11, 1.6, 1.6, k.A);
      }},
    {id: 'radio', name: '방산충 가시 골격', price: 1100, hp: 145, armor: 3, gen: 10, w: 28, h: 18, sw: 7, thorns: 6,
      desc: '붙어서 때리는 상대가 가시 피해 6을 받아요', bio: '방산충은 규산으로 된 아름다운 가시 골격을 가진 단세포 생물이에요.',
      draw(P, k) {
        const S = k.p(mix('#e8e0c0', k.A.hex, .3));
        for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .3; P.seg(0, -9, Math.cos(a) * 13, -9 + Math.sin(a) * 12, 1.6, S); }
        P.blob(0, -9, 7.5, 7.5, k.M);
        [[-3, -12], [2, -13], [-4, -7], [3, -6], [0, -9], [4, -10]].forEach(q => P.px(q[0], q[1], k.M.d));
      }},
    {id: 'diatom', name: '규조 유리 껍데기', price: 1300, hp: 160, armor: 7, gen: 9, w: 38, h: 18, sw: 8,
      desc: '유리처럼 단단한 육각 껍데기 · 장갑 +7', bio: '규조류는 이산화 규소(유리 성분)로 된 껍데기를 만드는 조류예요.',
      draw(P, k) {
        const G = k.p(mix('#8fd8e0', k.M.hex, .3));
        P.poly([[-9.5, -9], [-5, -18.5], [5, -18.5], [9.5, -9], [5, 0], [-5, 0]], G);
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; P.line(0, -9, Math.round(Math.cos(a) * 7), Math.round(-9 + Math.sin(a) * 7.5), G.l); }
        [[-4, -14], [4, -14], [-6, -9], [6, -9], [-4, -4], [4, -4]].forEach(q => P.px(q[0], q[1], G.o));
        P.blob(0, -9, 2, 2, k.A);
      }},
    {id: 'muscle', name: '근육 섬유 몸통', price: 1800, hp: 230, armor: 2, gen: 10, w: 40, h: 20, sw: 8,
      desc: '체력이 가장 높은 무거운 몸통', bio: '골격근은 가로무늬가 보이는 긴 근섬유가 다발을 이루고 있어요.',
      draw(P, k) {
        const R = k.mx('#b8303e', .55);
        P.blob(-8, -15, 3.5, 3.5, R); P.blob(8, -15, 3.5, 3.5, R);
        P.box(-8, -20, 16, 20, R, {r: 3});
        for (let y = -18; y < -1; y += 3) P.line(-6, y, 6, y, R.d);
        P.blob(0, -12, 2.2, 2.2, k.A);
      }},
  ]);

  // ---- 머리 (목 = 원점, 얼굴은 오른쪽)
  // 귀여운 얼굴: 반짝이는 눈 두 개 + 분홍 볼
  const EYE = pack('#2a1838'), WHT = pack('#ffffff'), BLUSH = pack('#ff8fb0');
  function eye(P, x, y, big) { const h = big ? 4 : 3; for (let j = 0; j < h; j++) { P.px(x, y + j, EYE); P.px(x + 1, y + j, EYE); } P.px(x, y, WHT); if (big) P.px(x + 1, y + 2, WHT); }
  function face(P, x, y, o) { o = o || {}; eye(P, x, y, o.big); eye(P, x + (o.gap || 4), y, o.big); if (!o.noBlush) { P.px(x - 1, y + (o.big ? 4 : 3), BLUSH); P.px(x - 2, y + (o.big ? 4 : 3), BLUSH); P.px(x + (o.gap || 4) + 2, y + (o.big ? 4 : 3), BLUSH); } if (o.mouth !== 0) { P.px(x + 2, y + (o.big ? 5 : 4), EYE); P.px(x + 3, y + (o.big ? 5 : 4), EYE); } }
  BM.face = face;
  add('head', [
    {id: 'nucleus', name: '핵 컨트롤러', price: 0, hp: 40, w: 4,
      skill: {id: 'regen', name: '재생 신호', cd: 16, desc: '체력 12% 회복'},
      desc: '기본 머리 · E: 재생 신호', bio: '핵에는 DNA가 있어 세포의 모든 활동을 지휘해요.',
      draw(P, k) {
        P.blob(0, -7, 8, 7.5, k.p(mix('#b79af0', k.M.hex, .2)));
        P.blob(-4, -11, 2, 1.6, k.p('#8a6ad0'), {noOut: 1, flat: 'b'});
        face(P, 0, -8);
      }},
    {id: 'stigma', name: '안점 조준기', price: 400, hp: 30, w: 3, spread: .4,
      skill: {id: 'lock', name: '조준 고정', cd: 14, desc: '4초 동안 내 탄이 상대를 따라감'},
      desc: '탄 퍼짐 60% 감소 · E: 조준 고정', bio: '유글레나의 안점은 빛을 느껴 빛 쪽으로 헤엄치게 해요.',
      draw(P, k) {
        P.blob(0, -7, 7.5, 7.5, k.M);
        P.blob(2, -7.5, 4.2, 4.2, k.p('#ffffff'));
        P.blob(3, -7.5, 2.6, 2.8, k.p('#ff4a6a'), {noOut: 1});
        P.px(3, -7, EYE); P.px(2, -9, WHT); P.px(4, -6, WHT);
        P.px(-3, -3, BLUSH); P.px(-4, -3, BLUSH); P.px(6, -3, BLUSH);
      }},
    {id: 'compound', name: '복안 센서', price: 800, hp: 35, w: 5, crit: .12,
      skill: {id: 'scan', name: '약점 스캔', cd: 15, desc: '5초 동안 상대가 받는 피해 +30%'},
      desc: '치명타 12% · E: 약점 스캔', bio: '곤충의 겹눈은 수천 개의 낱눈이 모여 넓게 봐요.',
      draw(P, k) {
        P.blob(0, -6, 7.5, 6.5, k.M);
        const E = k.p('#5a6ad8');
        [[-1.5, -7.5], [4, -7.5]].forEach(([x, y]) => { P.blob(x, y, 3.2, 3.6, E); P.px(x - 1, y - 2, WHT); P.px(x, y - 2, WHT); P.px(x + 1, y + 1, E.h); });
        P.px(1, -2, EYE); P.px(2, -2, EYE); P.px(-5, -3, BLUSH); P.px(7, -3, BLUSH);
      }},
    {id: 'antenna', name: '더듬이 수용체', price: 650, hp: 30, w: 3, dodge: .08,
      skill: {id: 'dodge', name: '회피 반사', cd: 14, desc: '3초 동안 60% 확률로 피함'},
      desc: '회피 8% · E: 회피 반사', bio: '더듬이의 감각 수용체는 냄새와 진동을 느껴요.',
      draw(P, k) {
        P.line(2, -11, 6, -17, k.A.d); P.line(-2, -11, -4, -17, k.A.d);
        P.blob(6, -17.5, 2, 2, k.p('#ffd060')); P.blob(-4, -17.5, 2, 2, k.p('#ffd060'));
        P.blob(0, -6.5, 7, 6.5, k.M);
        face(P, 0, -8);
      }},
    {id: 'ganglion', name: '신경절 두뇌', price: 1200, hp: 38, w: 6, cdm: .85,
      skill: {id: 'over', name: '신경 과부하', cd: 16, desc: '4초 동안 무기 재장전 ×1.8 빠르게'},
      desc: '모든 재사용 대기 -15% · E: 신경 과부하', bio: '신경절은 신경 세포체가 모인 작은 뇌 같은 곳이에요.',
      draw(P, k) {
        P.blob(0, -5.5, 7, 5.5, k.M);
        const N = k.p('#ffa0c8');
        P.blob(-3, -11, 4, 3.2, N); P.blob(2, -12, 4, 3.4, N); P.blob(5, -9.5, 2.6, 2.4, N);
        P.line(0, -14, 0, -10, N.d); P.px(-4, -12, N.h); P.px(2, -14, N.h);
        face(P, 0, -6);
      }},
    {id: 'capsid', name: '캡시드 해킹 헤드', price: 1500, hp: 45, w: 7,
      skill: {id: 'hack', name: '역전사 해킹', cd: 15, desc: '상대 ATP -40, 4초 동안 ATP 회복 멈춤'},
      desc: '튼튼한 정이십면체 머리 · E: 역전사 해킹', bio: '바이러스는 단백질 껍질(캡시드) 안에 유전 물질을 숨기고 있어요.',
      draw(P, k) {
        const C = k.p(mix('#c8b0ff', k.M.hex, .2)), pts = [];
        for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + Math.PI / 6; pts.push([Math.cos(a) * 8, -8 + Math.sin(a) * 8]); }
        P.poly(pts, C);
        P.line(0, -16, 0, -13, C.l); P.line(-7, -12, -4, -10, C.l); P.line(7, -12, 4, -10, C.l);
        face(P, 0, -9);
      }},
  ]);

  // ---- 팔 (어깨 = 원점, 오른쪽으로 뻗음). kind: 무기 동작 · len: 총구 거리
  const shoulder = (P, k) => P.blob(0, 0, 2.6, 2.6, k.M);
  add('arm', [
    {id: 'punch', name: '효소 펀치', price: 0, kind: 'melee', dmg: 13, cd: .45, atp: 0, range: 27, w: 7, hp: 45, len: 13, knock: 70,
      desc: '가까이서 빠르게 때리는 주먹', bio: '효소는 반응을 빠르게 만드는 단백질 촉매예요.',
      draw(P, k) { P.seg(0, 0, 9, 0, 4, k.M); P.blob(12, 0, 4.5, 4, k.p(mix(k.A.hex, '#f0a040', .4))); P.line(14, -2, 14, 2, k.p('#603010').b); shoulder(P, k); }},
    {id: 'gatling', name: '섬모 기관총', price: 0, kind: 'gun', dmg: 3, cd: .11, atp: 1.2, range: 160, w: 9, hp: 40, len: 20, spd: 260, spread: .09,
      desc: '작은 탄을 빠르게 연사', bio: '섬모는 세포 표면의 짧은 털로, 빠르게 움직여 물을 밀어내요.',
      draw(P, k) {
        P.seg(0, 0, 5, 0, 4, k.M); const G = k.p(mix('#8090a0', k.M.hex, .25)), C = k.p('#d8c890');
        P.box(4, -3.5, 9, 7, G, {r: 1}); P.box(13, -3, 8, 1.6, C); P.box(13, -.8, 9, 1.6, C); P.box(13, 1.4, 8, 1.6, C);
        for (let x = 5; x < 13; x += 2) { P.px(x, -5, C.l); P.px(x + 1, 4, C.l); }
        shoulder(P, k);
      }},
    {id: 'spine', name: '성게 가시 산탄', price: 350, kind: 'shot', dmg: 4, n: 5, cd: .85, atp: 7, range: 95, w: 10, hp: 45, len: 16, spd: 230, spread: .55,
      desc: '가시 5개를 부채꼴로 발사', bio: '성게는 탄산 칼슘으로 된 가시로 몸을 지켜요.',
      draw(P, k) {
        P.seg(0, 0, 5, 0, 4, k.M); const S = k.p('#e8d8f0');
        [[18, -6], [19.5, -3], [20.5, 0], [19.5, 3], [18, 6]].forEach(q => P.seg(9, 0, q[0], q[1], 1.4, S));
        P.blob(8.5, 0, 4.2, 4.2, k.p('#5a3a6e')); shoulder(P, k);
      }},
    {id: 'harpoon', name: '자포 작살', price: 500, kind: 'harpoon', dmg: 9, cd: 1.5, atp: 8, range: 150, w: 9, hp: 40, len: 27, spd: 330,
      desc: '맞히면 상대를 내 쪽으로 끌어당겨요', bio: '해파리·히드라의 자포는 독침이 든 실을 순식간에 쏘아요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); P.blob(6.5, 0, 4, 3.2, k.p('#d8e070'));
        P.line(10, 0, 24, 0, k.p('#f0f0d0').b); P.line(10, -1, 23, -1, k.p('#a0a080').b);
        P.poly([[23, -2.5], [28, 0], [23, 2.5]], k.p('#e0e0e8')); P.px(21, -2, k.p('#e0e0e8').l); P.px(21, 2, k.p('#e0e0e8').l);
        shoulder(P, k);
      }},
    {id: 'sprayer', name: '독소 분무기', price: 450, kind: 'spray', dmg: 2, n: 5, cd: .5, atp: 5, range: 62, w: 8, hp: 40, len: 19, poison: 4,
      desc: '짧은 독 안개 · 2초 동안 독 피해', bio: '세균 독소는 숙주 세포를 망가뜨리는 단백질이에요.',
      draw(P, k) {
        P.seg(0, 0, 5, 0, 4, k.M); P.blob(8, -1, 4, 4.6, k.p('#9ad04a'));
        P.box(11.5, -1.2, 6, 2.4, k.p('#3a3a48'), {noOut: 0}); P.poly([[17, -2.5], [20, -3.5], [20, 3.5], [17, 2.5]], k.p('#5a5a68'));
        shoulder(P, k);
      }},
    {id: 'claw', name: '키틴 집게', price: 700, kind: 'melee', dmg: 22, cd: 1.1, atp: 0, range: 29, w: 14, hp: 60, len: 18, stun: .5, knock: 150,
      desc: '느리지만 강한 집게 · 기절 0.5초', bio: '게와 가재의 집게는 단단한 키틴 외골격으로 되어 있어요.',
      draw(P, k) {
        P.seg(0, 0, 7, 0, 5, k.M); const C = k.p(mix('#d0583a', k.M.hex, .2));
        P.poly([[10, -4], [19, -7], [22, -3.5], [14, -1]], C); P.poly([[10, 1.5], [18, 5], [16, 1]], C);
        P.blob(9.5, 0, 4.2, 4.2, C); shoulder(P, k);
      }},
    {id: 'missile', name: '항체 미사일', price: 900, kind: 'missile', dmg: 9, n: 2, cd: 1.4, atp: 10, range: 210, w: 12, hp: 45, len: 16, spd: 150,
      desc: 'Y자 항체 미사일 2발이 따라가요', bio: '항체는 Y자 모양 단백질로, 항원에 딱 맞게 달라붙어요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); const L = k.p(mix('#5a6a90', k.M.hex, .4));
        P.box(3.5, -4.5, 12, 9, L, {r: 1});
        [[-2], [2]].forEach(q => { const y = q[0]; P.px(16, y, k.A.l); P.px(17, y - 1, k.A.l); P.px(17, y + 1, k.A.l); });
        P.line(5, -2, 13, -2, L.d); shoulder(P, k);
      }},
    {id: 'mortar', name: '리소좀 박격포', price: 1000, kind: 'lob', dmg: 16, cd: 1.6, atp: 12, range: 200, w: 14, hp: 45, len: 15, splash: 24,
      desc: '하늘 높이 쏘아 떨어뜨리는 산성탄 · 산 웅덩이', bio: '리소좀은 강한 소화 효소로 낡은 것을 분해하는 소기관이에요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); P.seg(9, -1, 16, -5.5, 5, k.p('#3a3448')); P.blob(7, 0.5, 4.6, 4.6, k.p('#c84a80'));
        P.px(6, -1, k.p('#ffffff').b); shoulder(P, k);
      }},
    {id: 'coil', name: '전기세포 코일', price: 1100, kind: 'zap', dmg: 8, cd: .65, atp: 6, range: 125, w: 11, hp: 40, len: 22, slow: .3,
      desc: '닿는 즉시 번개 · 0.3초 느려짐', bio: '전기뱀장어의 전기 세포는 수천 개가 모여 큰 전압을 만들어요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); P.box(4, -1.5, 16, 3, k.p('#606a88'));
        for (let i = 0; i < 4; i++) P.box(6 + i * 3.6, -3.5, 1.6, 7, k.p('#e8b040'), {noOut: 0});
        P.blob(21, 0, 2.2, 2.2, k.p('#9ff4ff')); shoulder(P, k);
      }},
    {id: 'laser', name: '엽록체 레이저', price: 1400, kind: 'beam', dmg: 26, cd: 1.9, atp: 16, range: 240, w: 13, hp: 40, len: 24, charge: .35,
      desc: '잠깐 모았다가 관통 광선 발사', bio: '엽록체는 빛에너지를 화학 에너지로 바꿔요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); const T = k.p('#3a5c4a');
        P.box(4, -3, 18, 6, T, {r: 1}); P.line(7, -1, 18, -1, T.l);
        P.blob(22.5, 0, 2.4, 3, k.p('#5af078')); P.px(9, 2, k.p('#5af078').b); P.px(12, 2, k.p('#5af078').b);
        shoulder(P, k);
      }},
    {id: 'phage', name: '파지 드론 포드', price: 1600, kind: 'drone', dmg: 7, n: 2, cd: 2.2, atp: 14, range: 230, w: 12, hp: 45, len: 15,
      desc: '상대를 쫓아가 무는 파지 드론 2마리', bio: '박테리오파지는 세균에 DNA를 주입하는 바이러스예요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); const C = k.p('#8a7ac8');
        P.blob(9, 0, 6.2, 4.6, C); P.box(14, -1.5, 3, 3, k.p('#2a2040'));
        P.px(7, -2, C.h); P.px(9, -2, C.h); P.px(8, -1, C.h); shoulder(P, k);
      }},
    {id: 'shield', name: '세포막 방패', price: 600, kind: 'shield', dmg: 0, cd: 2.4, atp: 4, range: 0, w: 12, hp: 80, len: 9, armor: 2,
      desc: '누르면 1.2초 동안 앞쪽 탄을 막아요 · 장갑 +2', bio: '세포막의 막단백질은 드나드는 물질을 골라내요.',
      draw(P, k) {
        P.seg(0, 0, 4, 0, 4, k.M); const S = k.p(mix(k.A.hex, '#80c0ff', .5));
        P.blob(8, 0, 3.2, 8.5, S);
        for (let y = -6; y <= 6; y += 3) P.px(8, y, S.h);
        shoulder(P, k);
      }},
  ]);

  // ---- 다리 (엉덩이 = 원점, 아래로 lh). dash: 대시 기술
  const sw8 = f => Math.sin(f / 8 * TAU);
  add('legs', [
    {id: 'biped', name: '관절 다리', price: 0, spd: 72, load: 60, hp: 60, lh: 13,
      dash: {id: 'dash', name: '대시', desc: '짧고 빠른 돌진'}, desc: '무난한 두 다리', bio: '관절은 뼈와 뼈를 잇고 근육이 당겨 움직여요.',
      draw(P, k) {
        const s = k.mv ? sw8(k.f) : 0;
        P.box(-5, -2, 10, 4, k.M, {r: 1});
        [[-1, k.mx('#000000', .3)], [1, k.M]].forEach(([sg, C]) => {
          const hx = sg * 2, kx = hx + s * sg * 3, fx = hx + s * sg * 5, lift = Math.max(0, -s * sg) * 2;
          P.seg(hx, 0, kx, 6, 4.4, C); P.seg(kx, 6, fx, 10.5 - lift, 4, C);
          P.blob(fx + 1, 11 - lift, 3.4, 2.2, C);
        });
      }},
    {id: 'cilia', name: '섬모 활주판', price: 500, spd: 92, load: 42, hp: 45, lh: 8,
      dash: {id: 'glide', name: '활주', desc: '길게 미끄러지는 대시'}, desc: '빠르지만 무거운 것을 못 들어요', bio: '짚신벌레는 몸 전체의 섬모를 노처럼 저어 헤엄쳐요.',
      draw(P, k) {
        const C = k.A;
        for (let i = -9; i <= 9; i += 2) P.line(i, 5, i + Math.round(Math.sin(k.f * .8 + i) * 1.6), 8.5, C.l);
        P.blob(0, 2.5, 10, 4.5, k.M);
        P.line(-7, 3, 7, 3, k.M.l);
      }},
    {id: 'flagella', name: '편모 추진기', price: 900, spd: 82, load: 48, hp: 50, lh: 12, hover: 1,
      dash: {id: 'thrust', name: '편모 추진', desc: '멀리 날듯이 이동'}, desc: '떠다녀서 땅에서 솟는 공격·웅덩이를 무시', bio: '세균과 정자는 긴 편모를 돌리거나 흔들어 앞으로 나아가요.',
      draw(P, k) {
        const C = k.A;
        for (let i = 0; i < 15; i++) { const y = 5 + Math.sin(i * .55 + k.f * .8) * 2.2; P.px(-8 - i, y, C.b); P.px(-8 - i, y + 1, C.d); }
        P.blob(0, 3.5, 8, 4, k.M); P.box(-3, 6, 6, 2, k.p('#7af0ff'), {noOut: 1, flat: 'l'});
      }},
    {id: 'pseudo', name: '위족 기저부', price: 600, spd: 56, load: 85, hp: 80, lh: 9,
      dash: {id: 'blob', name: '위족 뻗기', desc: '돌진하며 체력 6 회복'}, desc: '느리지만 튼튼하고 많이 실어요', bio: '아메바는 세포질을 흘려 위족(가짜 발)을 뻗으며 움직여요.',
      draw(P, k) {
        const C = k.p(mix('#c8a0c8', k.M.hex, .45)), s = sw8(k.f);
        P.blob(-8 + s, 6.5, 3.4, 2.6, C); P.blob(8 - s, 6.5, 3.4, 2.6, C); P.blob(0, 7.5, 4.5, 2, C);
        P.blob(0, 3.5, 9, 5, C);
        P.px(-3, 2, C.h); P.px(4, 4, C.l);
      }},
    {id: 'hexa', name: '곤충 6족', price: 1100, spd: 75, load: 72, hp: 70, lh: 11,
      dash: {id: 'hop', name: '도약', desc: '뛰어올라 공격을 피하고 착지 충격'}, desc: '여섯 다리 · 뛰어올라 피하기', bio: '곤충은 다리 세 쌍으로 삼각형을 번갈아 디디며 걸어요.',
      draw(P, k) {
        const C = k.p(mix('#6a4a2a', k.M.hex, .35)), s = k.mv ? sw8(k.f) : 0;
        for (let i = 0; i < 3; i++) {
          const bx = -4 + i * 4, ph = i % 2 ? s : -s;
          P.seg(bx, 1, bx + (i - 1) * 6 - 2, 4, 2, k.p(shade(C.hex, -.3)));
          P.seg(bx - 2 + (i - 1) * 6, 4, bx + (i - 1) * 8 - 3 + ph * 2, 10.5, 1.8, k.p(shade(C.hex, -.3)));
        }
        P.blob(0, 1, 6.5, 3, C);
        for (let i = 0; i < 3; i++) {
          const bx = -3 + i * 4, ph = i % 2 ? -s : s;
          P.seg(bx, 2, bx + (i - 1) * 6 + 1, 5, 2, C);
          P.seg(bx + 1 + (i - 1) * 6, 5, bx + (i - 1) * 8 + 2 + ph * 2, 11, 1.8, C);
        }
      }},
    {id: 'tread', name: '미세융모 궤도', price: 1400, spd: 60, load: 120, hp: 100, lh: 9,
      dash: {id: 'ram', name: '돌진', desc: '들이받아 피해 14·밀쳐내기'}, desc: '아주 많이 실을 수 있는 무한궤도', bio: '소장의 미세융모는 표면적을 넓혀 양분을 잘 흡수해요.',
      draw(P, k) {
        const T = k.p('#3a3040');
        for (let x = -9; x <= 9; x += 2) P.line(x, 1, x, -1, k.A.l);
        P.box(-11, 1.5, 22, 7.5, T, {r: 3.5});
        [-7, 0, 7].forEach(x => P.blob(x, 5.2, 2.5, 2.5, k.mx('#888888', .3)));
        for (let x = -9; x <= 9; x += 3) { const o = (k.f % 3); P.px(x + o, 1.6, T.l); P.px(x + 2 - o, 8.6, T.l); }
      }},
    {id: 'tube', name: '관족 무리', price: 1000, spd: 50, load: 100, hp: 90, lh: 10,
      dash: {id: 'anchor', name: '흡착 고정', desc: '2.5초 동안 고정: 받는 피해 -50%, 연사 +30%'}, desc: '느리지만 버티기 최강', bio: '불가사리는 수백 개의 관족에 물을 채워 빨판처럼 붙어요.',
      draw(P, k) {
        const C = k.p(mix('#e08a50', k.M.hex, .35));
        for (let i = -8; i <= 8; i += 2.7) { const x2 = i + Math.sin(k.f * .8 + i) * 1.2; P.seg(i, 4, x2, 9, 2, k.p(shade(C.hex, .2))); P.px(x2, 9.5, C.d); }
        P.blob(0, 2, 9, 4, C);
        P.px(-4, 1, C.h); P.px(3, 2, C.h);
      }},
  ]);

  // ---- 등 장비 (등 쪽 부착점 = 원점, 뒤쪽은 -x). skill: Q 기술
  add('back', [
    {id: 'mitoGen', name: '미토콘드리아 발전기', price: 0, w: 8, hp: 40, genM: 1.4,
      skill: {id: 'atp', name: 'ATP 폭발', cd: 14, desc: 'ATP 60 즉시 충전'}, desc: 'ATP 생산 +40% · Q: ATP 폭발', bio: '세포 호흡의 대부분은 미토콘드리아에서 일어나요.',
      draw(P, k) {
        const C = k.p('#d86a3a'); P.blob(-4, -2, 4.5, 8, C);
        for (let y = -8; y <= 4; y++) P.px(-4 + ((y + 10) % 4 < 2 ? -1.5 : 1.5), y, C.d);
        P.px(-6, -7, C.h);
      }},
    {id: 'solar', name: '엽록체 태양판', price: 600, w: 9, hp: 40, regen: .7,
      skill: {id: 'photo', name: '광합성', cd: 18, desc: '2초 동안 체력 22% 회복'}, desc: '조금씩 체력 회복 · Q: 광합성', bio: '광합성은 빛·물·이산화 탄소로 포도당과 산소를 만들어요.',
      draw(P, k) {
        const G = k.p('#4ab84a'), G2 = k.p('#76d860');
        P.poly([[-1, -1], [-14, -6], [-13, -10], [-1, -4]], G2); P.poly([[-1, -2], [-9, -15], [-5, -17], [0, -6]], G);
        P.line(-2, -3, -12, -8, G2.d); P.line(-1, -4, -7, -15, G.d);
      }},
    {id: 'vacuole', name: '액포 부스터', price: 800, w: 10, hp: 45,
      skill: {id: 'leap', name: '액포 점프', cd: 9, desc: '높이 뛰어 상대 위로 떨어지며 충격파 18'}, desc: 'Q: 하늘로 뛰어올라 내려찍기', bio: '식물 세포의 큰 액포는 물을 채워 세포를 팽팽하게 해요.',
      draw(P, k) {
        const B = k.p('#88c8e8'); P.box(-8, 4, 3, 3, k.p('#3a3448')); P.box(-4, 5, 3, 3, k.p('#3a3448'));
        P.blob(-6.5, -4, 3.2, 5.5, B); P.blob(-2.5, -2, 2.8, 5, B); P.px(-7, -7, B.h); P.px(-3, -5, B.h);
      }},
    {id: 'vesicle', name: '소포 미사일 포드', price: 1200, w: 12, hp: 45,
      skill: {id: 'barrage', name: '소포 폭격', cd: 12, desc: '소포 6개가 하늘에서 상대 주변에 떨어짐'}, desc: 'Q: 하늘에서 떨어지는 폭격', bio: '소포는 막으로 싸인 작은 주머니로 물질을 실어 날라요.',
      draw(P, k) {
        P.box(-8, -9, 6, 15, k.p('#6a5a80'), {r: 1});
        const V = k.p('#f0a0d0'); [-6, -1, 4].forEach(y => P.blob(-10.5, y, 2.6, 2.4, V));
      }},
    {id: 'ribo', name: '리보솜 수리 공장', price: 1000, w: 14, hp: 55,
      skill: {id: 'repair', name: '긴급 수리', cd: 20, desc: '부서진 파츠를 50%로 고치고 체력 10% 회복'}, desc: 'Q: 부서진 팔·다리 복구', bio: '리보솜은 mRNA를 읽어 단백질을 만드는 공장이에요.',
      draw(P, k) {
        P.box(-1.5 - 9, -12, 2.5, 5, k.p('#5a4a40')); P.box(-10, -7, 9, 10, k.p('#7a6a5a'), {r: 1});
        const R = k.p('#d0a860'); P.blob(-5.5, -9, 3.2, 2.2, R); P.blob(-5.5, -11.5, 2.2, 1.6, R);
        P.px(-7, -3, k.A.h); P.px(-4, -3, k.A.h);
      }},
    {id: 'bubble', name: '거품 방패 생성기', price: 750, w: 10, hp: 40,
      skill: {id: 'bubble', name: '거품 보호막', cd: 14, desc: '5초 동안 피해 35 흡수'}, desc: 'Q: 거품 보호막', bio: '세포막처럼 지질 분자는 물속에서 저절로 막을 만들어요.',
      draw(P, k) {
        P.blob(-4, -3, 2, 6.5, k.p('#a0a0c0')); const B = k.p('#b0e8ff');
        P.blob(-9, -9, 3.6, 3.6, B); P.px(-10, -10, B.h); P.blob(-11, -3, 2, 2, B);
      }},
    {id: 'chromato', name: '색소포 위장', price: 900, w: 7, hp: 30,
      skill: {id: 'cloak', name: '위장', cd: 15, desc: '3초 동안 투명 · 유도탄을 따돌림'}, desc: 'Q: 몸 색을 바꿔 숨기', bio: '오징어·문어는 피부의 색소포를 늘였다 줄여 몸 색을 바꿔요.',
      draw(P, k) {
        const cs = ['#e85a5a', '#e8c040', '#50c878', '#5090e8', '#a060e0'];
        cs.forEach((c, i) => P.poly([[-1, -6 + i * 2], [-11 + i, -12 + i * 4], [-9 + i, -9 + i * 4]], k.p(c)));
      }},
    {id: 'root', name: '뿌리 가시', price: 1300, w: 13, hp: 50,
      skill: {id: 'erupt', name: '뿌리 솟구침', cd: 10, desc: '땅에서 가시가 줄지어 솟아 띄워 올림 · 피해 20'}, desc: 'Q: 땅에서 솟구치는 가시', bio: '식물 뿌리는 땅속을 파고들며 물과 무기 양분을 흡수해요.',
      draw(P, k) {
        const R = k.p(mix('#8a6a3a', k.M.hex, .2));
        P.seg(-3, -5, -9, 6, 3, R); P.seg(-5, -3, -13, 2, 2.5, R); P.seg(-2, -1, -6, 9, 2.5, R);
        P.px(-10, 0, R.h); P.px(-7, 3, R.h); P.px(-12, 2, R.l);
      }},
  ]);

  // ---- 부품 (몸통 장식으로 보임)
  add('mod', [
    {id: 'catalyst', name: '효소 촉매 칩', price: 400, w: 2, dmgM: .12, desc: '모든 피해 +12%', bio: '촉매는 활성화 에너지를 낮춰 반응을 빠르게 해요.', col: '#f08a30'},
    {id: 'hsp', name: '열충격 단백질', price: 400, w: 4, armor: 3, desc: '장갑 +3', bio: '열충격 단백질은 열로 망가진 단백질 모양을 되돌려요.', col: '#a0a8b8'},
    {id: 'battery', name: 'ATP 축전지', price: 350, w: 3, atpMax: 35, desc: 'ATP 최대치 +35', bio: 'ATP는 인산 결합에 에너지를 저장하는 세포의 건전지예요.', col: '#f0d040'},
    {id: 'fiber', name: '근섬유 다발', price: 450, w: 2, spdM: .1, desc: '이동 속도 +10%', bio: '근섬유 안의 액틴과 마이오신이 미끄러지며 수축해요.', col: '#e04050'},
    {id: 'antiox', name: '항산화 필터', price: 380, w: 2, partM: .25, desc: '파츠 내구도 +25% · 독 피해 절반', bio: '항산화 물질은 세포를 망가뜨리는 활성 산소를 없애요.', col: '#50d080'},
    {id: 'neuro', name: '신경 가속 칩', price: 600, w: 1, cdm: .88, desc: '모든 재사용 대기 -12%', bio: '말이집이 있는 신경은 신호가 도약하듯 빠르게 전달돼요.', col: '#60a0ff'},
    {id: 'autoph', name: '자가포식 회로', price: 700, w: 2, steal: .06, desc: '준 피해의 6%만큼 체력 회복', bio: '자가포식은 세포가 자기 낡은 부분을 분해해 재활용하는 과정이에요.', col: '#b070e0'},
    {id: 'light', name: '경량 골격', price: 500, w: 0, wM: .85, desc: '전체 무게 -15%', bio: '새의 뼈는 속이 비어 있어 가볍고 튼튼해요.', col: '#f0f0f0'},
  ]);

  // ---- 염색 (생물 염색약 이름)
  add('paint', [
    {id: 'p_blue', name: '메틸렌 블루', price: 0, main: '#6fb6f2', acc: '#dcf2ff', bio: '세포핵을 파랗게 물들이는 염색약'},
    {id: 'p_plain', name: '무염색', price: 0, main: '#e6ddd0', acc: '#fff8ec', bio: '염색하지 않은 세포는 거의 투명해요'},
    {id: 'p_eosin', name: '에오신', price: 80, main: '#ff9abb', acc: '#ffe6f0', bio: '세포질을 분홍색으로 물들여요'},
    {id: 'p_safra', name: '사프라닌', price: 80, main: '#ff9f84', acc: '#ffe4cc', bio: '그람 음성균을 붉게 물들여요'},
    {id: 'p_violet', name: '크리스털 바이올렛', price: 80, main: '#b9a0f4', acc: '#efe6ff', bio: '그람 양성균을 보라색으로 물들여요'},
    {id: 'p_mala', name: '말라카이트 그린', price: 80, main: '#72d9a4', acc: '#ddffea', bio: '세균의 내생 포자를 초록으로 물들여요'},
    {id: 'p_sudan', name: '수단 III', price: 80, main: '#ffc964', acc: '#fff5c8', bio: '지방을 주황색으로 물들여요'},
    {id: 'p_hema', name: '헤마톡실린', price: 80, main: '#8e8ae0', acc: '#dfddff', bio: '핵을 짙은 남보라로 물들여요'},
    {id: 'p_gfp', name: '녹색 형광 단백질', price: 150, main: '#94ee7e', acc: '#f2ffd8', bio: '해파리에서 온 GFP는 빛을 받으면 초록으로 빛나요'},
    {id: 'p_dark', name: '오스뮴 블랙', price: 150, main: '#76769a', acc: '#ffb6cc', bio: '전자 현미경용으로 막을 검게 물들여요'},
  ]);

  const BY = {};
  P_.forEach(d => BY[d.id] = d);
  BM.PARTS = P_; BM.BY = BY;
  BM.SLOTS = [
    {k: 'core', slot: 'core', name: '몸통'}, {k: 'head', slot: 'head', name: '머리'},
    {k: 'armL', slot: 'arm', name: '왼팔'}, {k: 'armR', slot: 'arm', name: '오른팔'},
    {k: 'legs', slot: 'legs', name: '다리'}, {k: 'back', slot: 'back', name: '등 장비'},
    {k: 'mod1', slot: 'mod', name: '부품 1'}, {k: 'mod2', slot: 'mod', name: '부품 2'},
    {k: 'paint', slot: 'paint', name: '염색'},
  ];

  // ---------------------------------------------------------------- 스프라이트 캐시
  const CACHE = new Map();
  // dark: 0 보통 · 1 뒤쪽(조금 어둡게) · 2 부서짐(그을림)
  function kit(paint, dark, f, mv) {
    const T = h => dark === 2 ? mix(h, '#3a3440', .62) : dark === 1 ? shade(h, -.22) : h;
    const main = paint.main, acc = paint.acc;
    return {M: pal(T(main)), A: pal(T(acc)), p: h => pal(T(h)), mx: (h, t) => pal(T(mix(main, h, t))), f: f || 0, mv: !!mv};
  }
  function spr(key, w, h, ox, oy, fn) {
    let c = CACHE.get(key); if (c) return c;
    const P = new Pt(w, h, ox, oy); fn(P);
    c = {c: P.canvas(), ox, oy}; CACHE.set(key, c); return c;
  }
  BM.coreSpr = (d, paint, mods, dark) => spr('c|' + d.id + paint.id + (mods || []).map(m => m.id).join() + dark, 34, 34, 17, 31, P => {
    d.draw(P, kit(paint, dark));
    // 부품은 몸통 위 작은 장치로 보임
    (mods || []).forEach((m, i) => {
      const C = pal(dark === 2 ? mix(m.col, '#3a3440', .6) : m.col), x = i ? -4 : 4, y = -Math.round(d.h * .42);
      if (m.id === 'hsp') P.box(x - 2.5, y - 2, 5, 4, C, {r: 1});
      else if (m.id === 'battery') { P.box(x - 1.5, y - 3, 3, 6, C); P.px(x, y - 4, C.o); }
      else if (m.id === 'fiber') { P.line(-d.sw - 1, -d.h + 5, -d.sw - 1, -4, C.b); P.line(d.sw + 1, -d.h + 5, d.sw + 1, -4, C.b); }
      else if (m.id === 'antiox') P.blob(x, y, 2.4, 2.4, C);
      else if (m.id === 'neuro') { P.line(x, y - 1, x, y - 5, C.o); P.blob(x, y - 6, 1.4, 1.4, C); }
      else if (m.id === 'light') { for (let j = -2; j <= 2; j += 2) P.px(x + j, y, C.b); P.px(x, y - 2, C.b); P.px(x, y + 2, C.b); }
      else if (m.id === 'autoph') { P.blob(x - 1, y, 1.6, 1.6, C); P.blob(x + 1.5, y + 1, 1.3, 1.3, C); }
      else P.poly([[x, y - 3], [x + 2.5, y], [x, y + 3], [x - 2.5, y]], C);
    });
  });
  BM.headSpr = (d, paint, dark) => spr('h|' + d.id + paint.id + dark, 30, 28, 15, 24, P => d.draw(P, kit(paint, dark)));
  BM.armSpr = (d, paint, dark) => spr('a|' + d.id + paint.id + dark, 40, 22, 6, 11, P => d.draw(P, kit(paint, dark)));
  BM.legSpr = (d, paint, f, mv, dark) => spr('l|' + d.id + paint.id + (f & 7) + (mv ? 1 : 0) + dark, 44, 26, 24, 3, P => d.draw(P, kit(paint, dark, f & 7, mv)));
  BM.backSpr = (d, paint, dark) => spr('b|' + d.id + paint.id + dark, 30, 32, 20, 18, P => d.draw(P, kit(paint, dark)));
  // 흰 실루엣 (맞았을 때 번쩍)
  const WH = new WeakMap();
  BM.white = s => {
    let w = WH.get(s.c); if (w) return w;
    const c = document.createElement('canvas'); c.width = s.c.width; c.height = s.c.height;
    const g = c.getContext('2d'); g.drawImage(s.c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    WH.set(s.c, c); return c;
  };

  // ---------------------------------------------------------------- 로봇 그리기 (발 = 원점)
  // o: {aim: 월드 각도, face: 1/-1, f: 걷기 프레임, mv, broken: {armL,...}, ext: {armL, armR}, flash, bob}
  BM.drawMech = function (g, eq, x, y, o) {
    const B = n => eq[n] ? BY[eq[n]] : null;
    const core = B('core'), head = B('head'), legs = B('legs'), back = B('back'), armL = B('armL'), armR = B('armR');
    const paint = B('paint') || BY.p_blue, mods = [B('mod1'), B('mod2')].filter(Boolean);
    const br = o.broken || {}, face = o.face || 1;
    let la = face > 0 ? (o.aim || 0) : Math.PI - (o.aim || 0);
    while (la > Math.PI) la -= TAU; while (la < -Math.PI) la += TAU;
    la = Math.max(-1.25, Math.min(1.25, la));
    const lh = legs.lh, bob = legs.hover ? Math.round(Math.sin((o.t || 0) * 4) * 1.2) : (o.mv && (o.f & 3) === 1 ? -1 : 0);
    const hipY = -lh + bob, ch = core.h;
    const sy = hipY - Math.round(ch * .62);
    g.save(); g.translate(Math.round(x), Math.round(y)); g.scale(face, 1);
    const put = (s, dx, dy, white) => { g.drawImage(s.c, Math.round(dx - s.ox), Math.round(dy - s.oy)); if (white) { g.globalAlpha = white; g.drawImage(BM.white(s), Math.round(dx - s.ox), Math.round(dy - s.oy)); g.globalAlpha = 1; } };
    const arm = (d, k, dx, dy, dark) => {
      if (!d || br[k] === 'gone') return;
      const s = BM.armSpr(d, paint, br[k] ? 2 : dark);
      g.save(); g.translate(Math.round(dx), Math.round(dy)); g.rotate(la);
      g.drawImage(s.c, Math.round(-s.ox + ((o.ext && o.ext[k]) || 0)), -s.oy); g.restore();
    };
    const fl = o.flash || 0;
    arm(armL, 'armL', -2, sy - 1, 1);
    if (back) put(BM.backSpr(back, paint, br.back ? 2 : 0), -Math.round(core.sw * .7), hipY - Math.round(ch * .55));
    put(BM.legSpr(legs, paint, o.f || 0, o.mv, br.legs ? 2 : 0), 0, hipY, fl);
    put(BM.coreSpr(core, paint, mods, 0), 0, hipY, fl);
    if (head) put(BM.headSpr(head, paint, br.head ? 2 : 0), 1, hipY - ch + 2, fl);
    arm(armR, 'armR', 2, sy + 1, 0);
    g.restore();
    return {top: hipY - ch - 10};
  };
  BM.mechHeight = eq => { const c = BY[eq.core], l = BY[eq.legs]; return c.h + l.lh + 10; };
})();
